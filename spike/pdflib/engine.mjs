// Spike S2: motor próprio com HarfBuzz (shaping) + pdf-lib (PDF).
// - Quebra de linha só no espaço (U+0020). Nada de hifenização: uma
//   palavra (inclusive as ligadas por maqaf ou hífen) nunca é partida.
// - Hebraico: HarfBuzz em RTL devolve os glifos já em ordem visual e
//   espelha parênteses; as palavras da linha são dispostas da direita
//   para a esquerda.
// - Camada de texto: cada palavra vai num /Span com /ActualText igual ao
//   texto-fonte, para copiar/colar e extrair sem erro de nikud.
// Roda igual no Node e no navegador (só depende de harfbuzzjs e pdf-lib).
import * as hb from 'harfbuzzjs';
import { PDFDocument, PDFName, PDFHexString, PDFOperator, PDFNumber, rgb } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';

export const MM = 72 / 25.4;

export class Fonte {
  constructor(bytes, nome) {
    this.bytes = bytes;
    this.nome = nome;
    this.face = new hb.Face(new hb.Blob(new Uint8Array(bytes).slice()));
    this.font = new hb.Font(this.face);
    this.upem = this.face.upem;
    this.font.setScale(this.upem, this.upem);
    this.cache = new Map();
    const ext = this.font.hExtents();
    this.ascender = ext.ascender / this.upem;
    this.descender = ext.descender / this.upem;
  }
  // Shaping de uma palavra; resultado em unidades de "em" (multiplicar pelo corpo).
  shape(texto, rtl) {
    const k = (rtl ? 'R' : 'L') + texto;
    let r = this.cache.get(k);
    if (r) return r;
    const buf = new hb.Buffer();
    buf.addText(texto);
    buf.setDirection(rtl ? hb.Direction.RTL : hb.Direction.LTR);
    buf.setScript(rtl ? 'Hebr' : 'Latn');
    buf.setLanguage(rtl ? 'he' : 'pt');
    hb.shape(this.font, buf);
    const infos = buf.getGlyphInfos();
    const pos = buf.getGlyphPositions();
    let w = 0;
    const glyphs = infos.map((g, i) => {
      const p = pos[i];
      const o = { g: g.codepoint, cl: g.cluster, x: (w + p.xOffset) / this.upem, y: p.yOffset / this.upem };
      w += p.xAdvance;
      return o;
    });
    r = { glyphs, w: w / this.upem };
    this.cache.set(k, r);
    return r;
  }
  semGlifo(texto) {
    // caracteres sem glifo na fonte (glyph 0 = .notdef)
    return [...texto].filter(ch => ch !== ' ' && !this.font.nominalGlyph(ch.codePointAt(0)));
  }
}

const palavras = p => p.split(' ').filter(w => w.length > 0);
// espaço visual entre palavras: no bloco justificado vira espaço esticado; o espaço duplo do original é guardado como um só

// Diagrama um bloco (título + parágrafos) numa caixa de largura w (pt) com corpo `size`.
export function diagrama({ titulo, paras, fonte, fonteTitulo, size, tituloSize, w, rtl, leading, paraGap, bugPartePalavra = false }) {
  const linhas = [];
  let y = 0;
  const addLinhas = (texto, f, sz, alinhamento, lead) => {
    const ws = palavras(texto).map(t => ({ t, s: f.shape(t, rtl) }));
    const esp = f.shape(' ', rtl).w * sz;
    let atual = [];
    let larg = 0;
    const fecha = (ultima) => {
      if (!atual.length) return;
      y += lead;
      linhas.push({ y, sz, f, palavras: atual, larguraNat: larg, esp, alinhamento: ultima ? (alinhamento === 'justify' ? 'center' : alinhamento) : alinhamento });
      atual = []; larg = 0;
    };
    for (const p of ws) {
      const pw = p.s.w * sz;
      const novo = atual.length ? larg + esp + pw : pw;
      if (novo > w + 1e-6 && atual.length && bugPartePalavra && [...p.t].length > 6) {
        // SÓ PARA TESTE DAS VERIFICAÇÕES: parte a palavra no fim da linha.
        const cps = [...p.t]; const a = cps.slice(0, 3).join(''), b = cps.slice(3).join('');
        atual.push({ t: a, s: f.shape(a, rtl) }); larg += esp + f.shape(a, rtl).w * sz;
        fecha(false); atual = [{ t: b, s: f.shape(b, rtl) }]; larg = f.shape(b, rtl).w * sz;
      } else if (novo > w + 1e-6 && atual.length) { fecha(false); atual = [p]; larg = pw; }
      else { atual.push(p); larg = novo; }
    }
    fecha(true);
  };
  if (titulo) {
    addLinhas(titulo, fonteTitulo, tituloSize, 'center', tituloSize * 1.15);
    y += size * 0.5;
  }
  paras.forEach((p, i) => {
    if (i > 0) y += paraGap * size;
    // "\n" dentro do parágrafo é quebra forçada, como no original
    for (const trecho of p.split('\n')) addLinhas(trecho, fonte, size, 'justify', size * leading);
  });
  // a altura inclui o descendente da última linha
  const altura = y + (linhas.length ? -linhas[linhas.length - 1].f.descender * linhas[linhas.length - 1].sz : 0);
  const largaDemais = linhas.some(l => l.palavras.length === 1 && l.larguraNat > w + 1e-6);
  return { linhas, altura, largaDemais };
}

// Busca o maior corpo (passo 0,1 pt) entre inicio e piso que cabe em h.
export function encaixa(opts, inicio, piso, w, h) {
  let t = Math.round(inicio * 10);
  const pisoT = Math.round(piso * 10);
  let d;
  for (; t >= pisoT; t--) {
    d = diagrama({ ...opts, size: t / 10, w });
    if (d.altura <= h && !d.largaDemais) return { ...d, size: t / 10, cabe: true };
  }
  return { ...d, size: pisoT / 10, cabe: false };
}

// Escreve as linhas na página. (x0, yTopo) = canto superior esquerdo da caixa, em pt.
export function desenha(page, ctx, fontesPdf, d, x0, yTopo, w, rtl, cor = [0.1, 0.1, 0.1]) {
  const ops = [];
  const op = (name, ...args) => ops.push(PDFOperator.of(name, args));
  op('q');
  op('rg', ...cor.map(c => PDFNumber.of(c)));
  for (const l of d.linhas) {
    const key = fontesPdf.get(l.f);
    const n = l.palavras.length;
    let gap = l.esp;
    let inicio;
    if (l.alinhamento === 'justify' && n > 1) { gap = l.esp + (w - l.larguraNat) / (n - 1); inicio = 0; }
    else if (l.alinhamento === 'center') inicio = (w - l.larguraNat) / 2;
    else inicio = rtl ? w - l.larguraNat : 0;
    const base = yTopo - l.y;
    // posição x (borda esquerda) de cada palavra, na ordem lógica
    let cursor = inicio;
    const xs = new Array(n);
    if (rtl) {
      // ordem lógica da direita para a esquerda
      let dir = inicio + l.larguraNat + (l.alinhamento === 'justify' && n > 1 ? (gap - l.esp) * (n - 1) : 0);
      for (let i = 0; i < n; i++) { const pw = l.palavras[i].s.w * l.sz; xs[i] = dir - pw; dir -= pw + gap; }
    } else {
      for (let i = 0; i < n; i++) { xs[i] = cursor; cursor += l.palavras[i].s.w * l.sz + gap; }
    }
    for (let i = 0; i < n; i++) {
      const p = l.palavras[i];
      const texto = p.t + (i < n - 1 ? ' ' : '');
      const props = ctx.obj({ ActualText: PDFHexString.fromText(texto) });
      op('BDC', PDFName.of('Span'), props);
      op('BT');
      op('Tf', key, PDFNumber.of(l.sz));
      for (const g of p.s.glyphs) {
        if (g.g === 0) throw new Error(`A fonte ${l.f.nome} não tem glifo para «${p.t}»`);
        op('Tm', PDFNumber.of(1), PDFNumber.of(0), PDFNumber.of(0), PDFNumber.of(1),
          PDFNumber.of(+(x0 + xs[i] + g.x * l.sz).toFixed(3)), PDFNumber.of(+(base + g.y * l.sz).toFixed(3)));
        op('Tj', PDFHexString.of(g.g.toString(16).padStart(4, '0')));
      }
      op('ET');
      op('EMC');
    }
  }
  op('Q');
  page.pushOperators(...ops);
}

export async function novoDoc() {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  return doc;
}

// Embute a fonte inteira (sem subset): os glifos usados vêm do HarfBuzz,
// não do fontkit, então o subset do pdf-lib não os conheceria.
export async function embute(doc, page, fonte) {
  const pf = await doc.embedFont(fonte.bytes, { subset: false });
  const key = page.node.newFontDictionary(fonte.nome, pf.ref);
  return key;
}
