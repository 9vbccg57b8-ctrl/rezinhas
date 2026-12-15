// Verificação no nível do glifo, para PDFs do motor S2.
// Lê os bytes do PDF (não a memória do motor), separa cada /Span com
// /ActualText, e confere:
//   1. o texto de cada painel, montado a partir dos spans, é idêntico à fonte
//      (normaliza só espaços e a ordem canônica dos sinais);
//   2. a contagem de cada letra e sinal bate;
//   3. nenhuma palavra partida: cada span é uma palavra inteira da fonte e as
//      linhas só mudam entre spans;
//   G. os glifos desenhados são exatamente o shaping (HarfBuzz) do texto do
//      span na fonte embutida: mesmos glyph ids, mesmas posições (±0,01 pt).
//      Isso pega letra trocada, sinal perdido ou sinal fora do lugar mesmo que
//      a camada de texto esteja certa.
import { PDFDocument, PDFName, PDFDict, PDFArray, PDFRawStream, decodePDFRawStream } from 'pdf-lib';
import { Fonte } from '../pdflib/engine.mjs';

export const norm = s => s.normalize('NFD').replace(/⁠/g, '').replace(/\s+/g, ' ').trim();

// --- leitor mínimo de content stream -----------------------------------------
function tokens(src) {
  const out = [];
  let i = 0;
  const n = src.length;
  const ws = c => c === 32 || c === 10 || c === 13 || c === 9 || c === 12 || c === 0;
  const delim = c => '()<>[]{}/%'.includes(String.fromCharCode(c));
  while (i < n) {
    const c = src[i];
    if (ws(c)) { i++; continue; }
    if (c === 37) { while (i < n && src[i] !== 10 && src[i] !== 13) i++; continue; } // %
    if (c === 47) { // /Name
      let j = i + 1; while (j < n && !ws(src[j]) && !delim(src[j])) j++;
      out.push({ t: 'name', v: String.fromCharCode(...src.subarray(i + 1, j)).replace(/#([0-9a-fA-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16))) });
      i = j; continue;
    }
    if (c === 60 && src[i + 1] === 60) { out.push({ t: '<<' }); i += 2; continue; }
    if (c === 62 && src[i + 1] === 62) { out.push({ t: '>>' }); i += 2; continue; }
    if (c === 60) { let j = i + 1; while (src[j] !== 62) j++; out.push({ t: 'hex', v: String.fromCharCode(...src.subarray(i + 1, j)).replace(/\s/g, '') }); i = j + 1; continue; }
    if (c === 91 || c === 93) { out.push({ t: String.fromCharCode(c) }); i++; continue; }
    if (c === 40) { // (string) — o motor não usa, mas aceita
      let j = i + 1, depth = 1; while (j < n && depth) { if (src[j] === 92) j++; else if (src[j] === 40) depth++; else if (src[j] === 41) depth--; j++; }
      out.push({ t: 'str', v: String.fromCharCode(...src.subarray(i + 1, j - 1)) }); i = j; continue;
    }
    let j = i; while (j < n && !ws(src[j]) && !delim(src[j])) j++;
    const w = String.fromCharCode(...src.subarray(i, j));
    if (/^[+-]?(\d+\.?\d*|\.\d+)$/.test(w)) out.push({ t: 'num', v: parseFloat(w) }); else out.push({ t: 'op', v: w });
    i = j;
  }
  return out;
}

const hexUtf16 = h => { const b = h.replace(/^FEFF/i, ''); let s = ''; for (let k = 0; k < b.length; k += 4) s += String.fromCharCode(parseInt(b.slice(k, k + 4), 16)); return s; };

function lerConteudo(doc, page) {
  const c = page.node.Contents();
  const streams = c instanceof PDFArray ? c.asArray().map(r => doc.context.lookup(r)) : [c];
  const partes = streams.map(s => s instanceof PDFRawStream ? decodePDFRawStream(s).decode() : s.getContents());
  const total = new Uint8Array(partes.reduce((a, p) => a + p.length + 1, 0));
  let o = 0; for (const p of partes) { total.set(p, o); o += p.length; total[o++] = 10; }
  return total;
}

export async function lerSpans(pdfBytes) {
  const doc = await PDFDocument.load(pdfBytes);
  return doc.getPages().map(page => {
    const fontes = page.node.Resources().lookup(PDFName.of('Font'), PDFDict);
    const baseFont = nome => fontes.lookup(PDFName.of(nome), PDFDict).get(PDFName.of('BaseFont')).decodeText().replace(/^\//, '');
    const tk = tokens(lerConteudo(doc, page));
    const spans = [];
    let pilha = [], atual = null, font = null, size = 0, tm = [1, 0, 0, 1, 0, 0];
    let soltos = 0;
    for (let i = 0; i < tk.length; i++) {
      const t = tk[i];
      if (t.t !== 'op') { pilha.push(t); continue; }
      switch (t.v) {
        case 'BDC': {
          // /Span << /ActualText <...> >> BDC — a pilha tem name, <<, name, hex, >>
          const at = pilha.findIndex(x => x.t === 'name' && x.v === 'ActualText');
          atual = { text: at >= 0 ? hexUtf16(pilha[at + 1].v) : null, glyphs: [], font: null, size: 0 };
          break;
        }
        case 'EMC': if (atual) spans.push(atual); atual = null; break;
        case 'Tf': font = baseFont(pilha[0].v); size = pilha[1].v; break;
        case 'Tm': tm = pilha.map(x => x.v); break;
        case 'Tj': {
          const hex = pilha[0].v;
          for (let k = 0; k < hex.length; k += 4) {
            const g = { gid: parseInt(hex.slice(k, k + 4), 16), x: tm[4], y: tm[5] };
            if (atual) { atual.glyphs.push(g); atual.font = font; atual.size = size; } else soltos++;
          }
          break;
        }
      }
      pilha = [];
    }
    return { spans, soltos, largura: page.getWidth(), altura: page.getHeight() };
  });
}

// fontesPorNome: { postscriptName: Fonte }
export function confereGlifos(span, fontesPorNome) {
  const ps = Object.keys(fontesPorNome).find(p => span.font.startsWith(p));
  if (!ps) return `fonte desconhecida ${span.font}`;
  const f = fontesPorNome[ps];
  const txt = span.text.replace(/ $/, '');
  const rtl = /[֐-׿]/.test(txt);
  const s = f.shape(txt, rtl);
  if (s.glyphs.length !== span.glyphs.length) return `«${txt}»: ${span.glyphs.length} glifos desenhados, shaping dá ${s.glyphs.length}`;
  const x0 = span.glyphs[0].x - s.glyphs[0].x * span.size;
  const y0 = span.glyphs[0].y - s.glyphs[0].y * span.size;
  for (let k = 0; k < s.glyphs.length; k++) {
    const a = span.glyphs[k], b = s.glyphs[k];
    if (a.gid !== b.g) return `«${txt}»: glifo ${k} é ${a.gid}, devia ser ${b.g}`;
    if (Math.abs(a.x - (x0 + b.x * span.size)) > 0.01 || Math.abs(a.y - (y0 + b.y * span.size)) > 0.01) return `«${txt}»: glifo ${k} fora do lugar`;
  }
  return null;
}

function contagem(s) { const m = new Map(); for (const ch of s) if (ch !== ' ') m.set(ch, (m.get(ch) || 0) + 1); return m; }

// esperado: [{ pagina, painel, id, lang, texto }]; painéis de larguraPt, a partir de offsetPt.
export async function verificaGlifos(pdfBytes, esperado, fontesPorNome, larguraPt, offsetPt = 0) {
  const pags = await lerSpans(pdfBytes);
  const res = [];
  for (const e of esperado) {
    const erros = [];
    const pg = pags[e.pagina];
    const spans = pg.spans.filter(s => s.glyphs.length && Math.floor((Math.min(...s.glyphs.map(g => g.x)) - offsetPt) / larguraPt) === e.painel);
    // linhas por y; dentro da linha, ordem visual (RTL: direita→esquerda)
    const rtl = e.lang === 'he';
    const linhas = [];
    // linha de base do span = valor de y mais frequente (sinais podem ter deslocamento vertical)
    const base = s => { const c = new Map(); for (const g of s.glyphs) c.set(g.y, (c.get(g.y) || 0) + 1); return [...c].sort((a, b) => b[1] - a[1])[0][0]; };
    for (const s of spans) {
      const y = base(s);
      let l = linhas.find(l => Math.abs(l.y - y) < 0.5);
      if (!l) linhas.push(l = { y, spans: [] });
      l.spans.push(s);
    }
    linhas.sort((a, b) => b.y - a.y);
    for (const l of linhas) l.spans.sort((a, b) => {
      const xa = Math.min(...a.glyphs.map(g => g.x)), xb = Math.min(...b.glyphs.map(g => g.x));
      return rtl ? xb - xa : xa - xb;
    });
    const txtLinhas = linhas.map(l => l.spans.map(s => s.text ?? '').join(''));
    const got = norm(txtLinhas.join(' '));
    const exp = norm(e.texto);
    if (got !== exp) {
      let i = 0; while (i < got.length && got[i] === exp[i]) i++;
      erros.push(`1-texto difere na posição ${i}: PDF «${got.slice(Math.max(0, i - 15), i + 15)}» × fonte «${exp.slice(Math.max(0, i - 15), i + 15)}»`);
    }
    const a = contagem(got), b = contagem(exp);
    const dif = [];
    for (const k of new Set([...a.keys(), ...b.keys()])) if ((a.get(k) || 0) !== (b.get(k) || 0)) dif.push(`U+${k.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}:${a.get(k) || 0}/${b.get(k) || 0}`);
    if (dif.length) erros.push('2-caracteres (PDF/fonte): ' + dif.join(' '));
    const palavras = new Set(exp.split(' '));
    const partidas = spans.filter(s => !palavras.has(norm(s.text ?? '')));
    if (partidas.length) erros.push(`3-palavra partida ou alterada: ${partidas.slice(0, 3).map(s => '«' + norm(s.text ?? '') + '»').join(', ')}`);
    const semTexto = spans.filter(s => s.text == null).length;
    if (semTexto) erros.push(`${semTexto} trecho(s) sem camada de texto`);
    const g = spans.map(s => confereGlifos(s, fontesPorNome)).filter(Boolean);
    if (g.length) erros.push(`G-glifos: ${g.length} palavra(s) não batem com o shaping; ex.: ${g[0]}`);
    res.push({ ...e, ok: erros.length === 0, erros, linhas: linhas.length, palavras: spans.length });
  }
  return { res, soltos: pags.reduce((a, p) => a + p.soltos, 0) };
}
