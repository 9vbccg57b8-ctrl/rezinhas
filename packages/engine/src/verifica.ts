// C6 — As 6 verificações antes do download (Plano 360º), lendo os bytes do PDF.
//  1. texto idêntico ao catálogo (normaliza só espaços e a ordem canônica dos sinais)
//  2. contagem de cada letra e sinal
//  3. nenhuma palavra partida (cada trecho é uma palavra inteira; linhas só mudam entre palavras)
//  4. corpo acima do piso (6,0 pt)
//  5. dobra e capas (simulador)
//  6. arquivo de gráfica: tamanho da página, 2 páginas, fontes embutidas
//  G. glifo a glifo: o que está desenhado é o shaping do texto, na fonte embutida
import { PDFDocument, PDFName, PDFDict, PDFArray, PDFRawStream, decodePDFRawStream, PDFStream } from 'pdf-lib';
import { Fonte, MM, ehHebraico } from './texto.ts';
import { capasPorFora } from './imposicao.ts';
import { PISO_PT, MARCAS_MM, versaoDe, type Resultado, type Recursos } from './pdf.ts';
import { tema as getTema } from './temas.ts';

// Só espaço comum, tabulação e quebra de linha viram um espaço: outros espaços do texto (ex.: U+2009 antes do paseq) são conferidos como caracteres.
export const norm = (s: string) => s.normalize('NFD').replace(/⁠/g, '').replace(/[ \t\n\r]+/g, ' ').trim();

interface Glifo { gid: number; x: number; y: number }
export interface Span { text: string | null; font: string; size: number; glyphs: Glifo[] }

function tokens(src: Uint8Array) {
  const out: Array<{ t: string; v?: any }> = [];
  let i = 0;
  const n = src.length;
  const ws = (c: number) => c === 32 || c === 10 || c === 13 || c === 9 || c === 12 || c === 0;
  const delim = (c: number) => '()<>[]{}/%'.includes(String.fromCharCode(c));
  const str = (a: number, b: number) => { let s = ''; for (let k = a; k < b; k++) s += String.fromCharCode(src[k]); return s; };
  while (i < n) {
    const c = src[i];
    if (ws(c)) { i++; continue; }
    if (c === 37) { while (i < n && src[i] !== 10 && src[i] !== 13) i++; continue; }
    if (c === 47) { let j = i + 1; while (j < n && !ws(src[j]) && !delim(src[j])) j++; out.push({ t: 'name', v: str(i + 1, j).replace(/#([0-9a-fA-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16))) }); i = j; continue; }
    if (c === 60 && src[i + 1] === 60) { out.push({ t: '<<' }); i += 2; continue; }
    if (c === 62 && src[i + 1] === 62) { out.push({ t: '>>' }); i += 2; continue; }
    if (c === 60) { let j = i + 1; while (src[j] !== 62) j++; out.push({ t: 'hex', v: str(i + 1, j).replace(/\s/g, '') }); i = j + 1; continue; }
    if (c === 91 || c === 93) { out.push({ t: String.fromCharCode(c) }); i++; continue; }
    if (c === 40) { let j = i + 1, d = 1; while (j < n && d) { if (src[j] === 92) j++; else if (src[j] === 40) d++; else if (src[j] === 41) d--; j++; } out.push({ t: 'str', v: str(i + 1, j - 1) }); i = j; continue; }
    let j = i; while (j < n && !ws(src[j]) && !delim(src[j])) j++;
    const w = str(i, j);
    out.push(/^[+-]?(\d+\.?\d*|\.\d+)$/.test(w) ? { t: 'num', v: parseFloat(w) } : { t: 'op', v: w });
    i = j;
  }
  return out;
}
const hexUtf16 = (h: string) => { const b = h.replace(/^FEFF/i, ''); let s = ''; for (let k = 0; k < b.length; k += 4) s += String.fromCharCode(parseInt(b.slice(k, k + 4), 16)); return s; };

export interface PaginaLida { spans: Span[]; soltos: number; l: number; a: number; fontesSemArquivo: string[] }

export async function lerPdf(bytes: Uint8Array): Promise<PaginaLida[]> {
  const doc = await PDFDocument.load(bytes);
  return doc.getPages().map(page => {
    const fd = page.node.Resources()!.lookup(PDFName.of('Font'), PDFDict);
    const nomeFonte = (k: string) => (fd.lookup(PDFName.of(k), PDFDict).get(PDFName.of('BaseFont')) as PDFName).decodeText().replace(/^\//, '');
    const fontesSemArquivo: string[] = [];
    for (const [k] of fd.entries()) {
      const f = fd.lookup(k, PDFDict);
      const desc = (f.lookup(PDFName.of('DescendantFonts'), PDFArray)?.lookup(0, PDFDict)) ?? f;
      const fdesc = desc.lookup(PDFName.of('FontDescriptor'), PDFDict);
      const temArquivo = ['FontFile', 'FontFile2', 'FontFile3'].some(n => fdesc?.get(PDFName.of(n)));
      if (!temArquivo) fontesSemArquivo.push(nomeFonte(k.decodeText().replace(/^\//, '')));
    }
    const c = page.node.Contents();
    const streams = c instanceof PDFArray ? c.asArray().map(r => doc.context.lookup(r)) : [c];
    const partes = streams.map(s => s instanceof PDFRawStream ? decodePDFRawStream(s).decode() : (s as PDFStream).getContents());
    const total = new Uint8Array(partes.reduce((a, p) => a + p.length + 1, 0));
    let o = 0; for (const p of partes) { total.set(p, o); o += p.length; total[o++] = 10; }
    const tk = tokens(total);
    const spans: Span[] = [];
    let pilha: any[] = [], atual: Span | null = null, font = '', size = 0, tm = [1, 0, 0, 1, 0, 0], soltos = 0;
    for (const t of tk) {
      if (t.t !== 'op') { pilha.push(t); continue; }
      if (t.v === 'BDC') { const at = pilha.findIndex(x => x.t === 'name' && x.v === 'ActualText'); atual = { text: at >= 0 ? hexUtf16(pilha[at + 1].v) : null, glyphs: [], font: '', size: 0 }; }
      else if (t.v === 'EMC') { if (atual) spans.push(atual); atual = null; }
      else if (t.v === 'Tf') { font = nomeFonte(pilha[0].v); size = pilha[1].v; }
      else if (t.v === 'Tm') tm = pilha.map(x => x.v);
      else if (t.v === 'Tj' || t.v === 'TJ') {
        const hex: string = pilha.find(x => x.t === 'hex')?.v ?? '';
        for (let k = 0; k < hex.length; k += 4) {
          const g = { gid: parseInt(hex.slice(k, k + 4), 16), x: tm[4], y: tm[5] };
          if (atual) { atual.glyphs.push(g); atual.font = font; atual.size = size; } else soltos++;
        }
      }
      pilha = [];
    }
    const { width, height } = page.getSize();
    return { spans, soltos, l: width, a: height, fontesSemArquivo };
  });
}

export function confereGlifos(span: Span, porNome: Map<string, Fonte>): string | null {
  const f = [...porNome].find(([ps]) => span.font.startsWith(ps))?.[1];
  if (!f) return `fonte desconhecida ${span.font}`;
  const txt = (span.text ?? '').replace(/ $/, '');
  const s = f.shape(txt, /[֐-׿]/.test(txt));
  if (s.glyphs.length !== span.glyphs.length) return `«${txt}»: ${span.glyphs.length} glifos no PDF, o texto pede ${s.glyphs.length}`;
  const x0 = span.glyphs[0].x - s.glyphs[0].x * span.size, y0 = span.glyphs[0].y - s.glyphs[0].y * span.size;
  for (let k = 0; k < s.glyphs.length; k++) {
    const a = span.glyphs[k], b = s.glyphs[k];
    if (a.gid !== b.g) return `«${txt}»: letra ou sinal diferente no glifo ${k + 1}`;
    if (Math.abs(a.x - (x0 + b.x * span.size)) > 0.01 || Math.abs(a.y - (y0 + b.y * span.size)) > 0.01) return `«${txt}»: sinal fora do lugar no glifo ${k + 1}`;
  }
  return null;
}

const contagem = (s: string) => { const m = new Map<string, number>(); for (const ch of s) if (ch !== ' ') m.set(ch, (m.get(ch) || 0) + 1); return m; };
const baseDoSpan = (s: Span) => { const c = new Map<number, number>(); for (const g of s.glyphs) c.set(g.y, (c.get(g.y) || 0) + 1); return [...c].sort((a, b) => b[1] - a[1])[0][0]; };

async function sha256(s: string): Promise<string> {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('');
}

export interface Verificacao { n: string; ok: boolean; titulo: string; detalhes: string[] }

/** Roda as 6 verificações (mais a glifo a glifo) sobre os bytes de `r.bytes`. */
export async function verifica(r: Resultado, rec: Recursos, temaId: string, bytes: Uint8Array = r.bytes): Promise<Verificacao[]> {
  const pags = await lerPdf(bytes);
  const tm = getTema(temaId);
  const porNome = new Map<string, Fonte>();
  for (const nome of new Set(r.fontesNomes ?? Object.values(tm.fontes))) {
    const b = rec.fontes[nome];
    const ps = (await import('@pdf-lib/fontkit')).default.create(b as any).postscriptName as string;
    porNome.set(ps, new Fonte(b, nome));
  }
  const L = r.formato.painelL * MM;
  const v1: string[] = [], v2: string[] = [], v3: string[] = [], vg: string[] = [];

  for (const fg of r.faces.filter(f => f.face.tipo === 'reza')) {
    const pg = pags[fg.lado === 'frente' ? 0 : 1];
    if (!pg) { v1.push('página faltando'); continue; }
    const itens = fg.face.tipo === 'reza' ? [{ reza: fg.face.reza, idioma: fg.face.idioma }, ...(fg.face.mais ?? [])] : [];
    const rotulo = itens.map(i => `${i.reza} (${i.idioma})`).join(' + ');
    // a direção é decidida por linha (ver abaixo): num mesmo painel pode haver hebraico e tradução
    const spans = pg.spans.filter(s => s.glyphs.length && Math.floor((Math.min(...s.glyphs.map(g => g.x)) - r.origemPt.x) / L) === fg.pos);
    const linhas: Array<{ y: number; spans: Span[] }> = [];
    for (const s of spans) { const y = baseDoSpan(s); let l = linhas.find(l => Math.abs(l.y - y) < 0.5); if (!l) linhas.push(l = { y, spans: [] }); l.spans.push(s); }
    linhas.sort((a, b) => b.y - a.y);
    // a direção vale por linha: num bloco hebraico, um título só com letras latinas é lido da esquerda para a direita
    for (const l of linhas) { const r = l.spans.some(sp => ehHebraico(sp.text ?? '')); l.spans.sort((a, b) => { const xa = Math.min(...a.glyphs.map(g => g.x)), xb = Math.min(...b.glyphs.map(g => g.x)); return r ? xb - xa : xa - xb; }); }
    const got = norm(linhas.map(l => l.spans.map(s => s.text ?? '').join('')).join(' '));
    if (fg.face.tipo !== 'reza') continue;
    const vers = itens.map(i => versaoDe(rec.catalogo, i.reza, i.idioma));
    for (const [k, ver] of vers.entries()) {
      const h = await sha256(JSON.stringify([ver.titulo, ...ver.paragrafos]));
      if (h !== ver.sha256) v1.push(`${itens[k].reza} (${itens[k].idioma}): o texto do catálogo não bate com o hash revisado`);
    }
    // o título pode ter sido mostrado de outro jeito (estilo do convite); os parágrafos, nunca
    const exp = norm(vers.map((ver, k) => [fg.titulos ? fg.titulos[k] : ver.titulo, ...ver.paragrafos].filter(t => t != null).join(' ')).join(' '));
    if (got !== exp) { let i = 0; while (i < got.length && got[i] === exp[i]) i++; v1.push(`${rotulo}: o PDF diz «${got.slice(Math.max(0, i - 12), i + 12)}», o catálogo diz «${exp.slice(Math.max(0, i - 12), i + 12)}»`); }
    const a = contagem(got), b = contagem(exp);
    const dif = [...new Set([...a.keys(), ...b.keys()])].filter(k => (a.get(k) || 0) !== (b.get(k) || 0));
    if (dif.length) v2.push(`${rotulo}: ${dif.length} caractere(s) com contagem diferente (${dif.slice(0, 4).map(k => 'U+' + k.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')).join(', ')})`);
    const palavras = new Set(exp.split(' '));
    const ruins = spans.filter(s => !palavras.has(norm(s.text ?? '')));
    if (ruins.length) v3.push(`${rotulo}: ${ruins.length} trecho(s) não são palavras inteiras do catálogo, ex.: «${norm(ruins[0].text ?? '')}»`);
  }
  for (const [i, pg] of pags.entries()) for (const s of pg.spans) { const e = confereGlifos(s, porNome); if (e) vg.push(`página ${i + 1}: ${e}`); }
  const soltos = pags.reduce((a, p) => a + p.soltos, 0);
  if (soltos) v3.push(`${soltos} glifo(s) sem camada de texto`);

  const v4 = r.faces.filter(f => f.size !== undefined && (!f.cabe || f.size < PISO_PT)).map(f => f.face.tipo === 'reza' ? `${f.face.reza} (${f.face.idioma}): não cabe nem com ${PISO_PT} pt` : '');
  const v5 = capasPorFora(r.imp) ? [] : ['Fechada, as duas capas não ficam por fora.'];
  const v6: string[] = [];
  if (pags.length !== 2) v6.push(`o PDF tem ${pags.length} páginas, devia ter 2`);
  const espL = (r.medidas.comSangriaL + 2 * MARCAS_MM) * MM, espA = (r.medidas.comSangriaA + 2 * MARCAS_MM) * MM;
  for (const [i, pg] of pags.entries()) {
    if (Math.abs(pg.l - espL) > 0.5 || Math.abs(pg.a - espA) > 0.5) v6.push(`página ${i + 1} mede ${(pg.l / MM).toFixed(1)} × ${(pg.a / MM).toFixed(1)} mm, devia medir ${(espL / MM).toFixed(1)} × ${(espA / MM).toFixed(1)} mm`);
    if (pg.fontesSemArquivo.length) v6.push(`página ${i + 1}: fonte não embutida (${pg.fontesSemArquivo.join(', ')})`);
  }
  const alertas = r.faces.filter(f => f.alerta && f.cabe).map(f => f.face.tipo === 'reza' ? `${f.face.reza} (${f.face.idioma}) ficou com ${f.size} pt` : '');
  return [
    { n: '1', ok: !v1.length, titulo: 'Texto idêntico ao catálogo', detalhes: v1 },
    { n: '2', ok: !v2.length, titulo: 'Nenhuma letra ou sinal a mais ou a menos', detalhes: v2 },
    { n: '3', ok: !v3.length, titulo: 'Nenhuma palavra partida', detalhes: v3 },
    { n: 'G', ok: !vg.length, titulo: 'Letras e sinais desenhados no lugar certo', detalhes: vg.slice(0, 5) },
    { n: '4', ok: !v4.length, titulo: 'Letra no tamanho mínimo ou maior', detalhes: [...v4, ...alertas.map(a => 'Atenção: ' + a)] },
    { n: '5', ok: !v5.length, titulo: 'Capas por fora quando fechada', detalhes: v5 },
    { n: '6', ok: !v6.length, titulo: 'Arquivo pronto para a gráfica', detalhes: v6 },
  ];
}
