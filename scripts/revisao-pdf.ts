// B3 — PDF de revisão: cada reza em letra grande, linha a linha, numerada,
// com espaço entre as linhas para marcar. No fim, uma folha de correções.
// Uso: node --experimental-strip-types scripts/revisao-pdf.ts out/revisao.pdf
import { writeFileSync } from 'node:fs';
import { PDFDocument, type PDFName } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { Fonte, MM, diagrama } from '../packages/engine/src/texto.ts';
import { Pincel } from '../packages/engine/src/desenho.ts';
import { recursos } from '../packages/engine/test/recursos.ts';

const out = process.argv[2] ?? 'out/revisao.pdf';
const rec = recursos();
const he = new Fonte(rec.fontes.hebraico, 'Hebraico');
const lat = new Fonte(rec.fontes['Crimson Text'], 'Crimson');
const tit = new Fonte(rec.fontes.Cardo, 'Cardo');
const ORDEM = ['saude', 'noivos', 'segula', 'sustento', 'filhos', 'esposo'];

const doc = await PDFDocument.create();
doc.registerFontkit(fontkit);
doc.setTitle('Revisão das rezas (B3)');
const emb = new Map<Fonte, any>();
for (const f of [he, lat, tit]) emb.set(f, await doc.embedFont(f.bytes, { subset: false }));
const A4: [number, number] = [595.28, 841.89];
const M = 18 * MM, numW = 12 * MM;
const larg = A4[0] - 2 * M - numW;
let page: any, pc: Pincel, y = 0;
const nova = () => {
  if (pc) pc.salva();
  page = doc.addPage(A4);
  const ch = new Map<Fonte, PDFName>();
  for (const [f, e] of emb) ch.set(f, page.node.newFontDictionary(f.nome, e.ref));
  pc = new Pincel(page, doc.context, ch);
  y = A4[1] - M;
};
const escreve = (t: string, f: Fonte, s: number, opts: { rtl?: boolean; cor?: [number, number, number]; x?: number; w?: number } = {}) => {
  const w = opts.w ?? A4[0] - 2 * M;
  const d = diagrama({ titulo: null, paras: [t], fonte: f, fonteTitulo: f, size: s, tituloSize: s, w, rtl: !!opts.rtl, leading: 1.35, paraGap: 0, alinhamento: opts.rtl ? 'right' : 'left' });
  if (y - d.altura < M) nova();
  pc.cor(opts.cor ?? [0.1, 0.1, 0.1]);
  pc.texto(d, opts.x ?? M, y, w, !!opts.rtl);
  y -= d.altura + 4;
};

nova();
escreve('Revisão das rezas', tit, 20);
escreve('Cada linha tem um número na margem. Marque à caneta o que estiver errado e anote na última folha: reza, idioma, número da linha, como está e como deve ficar. Se preferir, mande uma foto da folha marcada. Só as correções aprovadas por você entram no catálogo, cada uma registrada com o seu nome e a data.', lat, 11);
escreve('Prioridade: saúde e noivos em hebraico, que foram digitadas a partir de foto. Os textos estão exatamente como no catálogo (content/rezas), sem nenhuma alteração.', lat, 11);

for (const idioma of ['he', 'pt']) for (const id of ORDEM) {
  const v = rec.catalogo[id].versoes.find(v => v.idioma === idioma)!;
  const rtl = idioma === 'he';
  const f = rtl ? he : lat;
  const sz = rtl ? 17 : 14;
  nova();
  escreve(`${id} · ${idioma === 'he' ? 'hebraico' : 'português'}${(v as any).avisos?.length ? ' · ' + (v as any).avisos[0] : ''}`, lat, 10, { cor: [0.45, 0.35, 0.2] });
  let n = 0;
  for (const [pi, trecho] of [v.titulo, ...v.paragrafos].entries()) {
    const d = diagrama({ titulo: null, paras: [trecho], fonte: f, fonteTitulo: f, size: sz, tituloSize: sz, w: larg, rtl, leading: 2.1, paraGap: 0, alinhamento: rtl ? 'right' : 'left' });
    for (const l of d.linhas) {
      n++;
      const passo = sz * 2.1;
      if (y - passo < M) { nova(); }
      const um = { linhas: [{ ...l, y: passo * 0.75 }], altura: passo, largaDemais: false };
      pc.cor([0.1, 0.1, 0.1]);
      pc.texto(um, rtl ? M : M + numW, y, larg, rtl);
      const num = diagrama({ titulo: null, paras: [String(n)], fonte: lat, fonteTitulo: lat, size: 9, tituloSize: 9, w: numW - 3 * MM, rtl: false, leading: 1, paraGap: 0, alinhamento: rtl ? 'left' : 'right' });
      pc.cor([0.55, 0.55, 0.55]);
      pc.texto({ ...num, linhas: num.linhas.map(x => ({ ...x, y: passo * 0.75 })) }, rtl ? A4[0] - M - numW + 3 * MM : M, y, numW - 3 * MM, false);
      y -= passo;
    }
    if (pi === 0) y -= 6;
  }
}

nova();
escreve('Folha de correções', tit, 18);
const cols = ['Reza', 'Idioma', 'Linha', 'Como está', 'Como deve ficar'];
const xs = [0, 0.14, 0.24, 0.32, 0.66, 1].map(p => M + p * (A4[0] - 2 * M));
escreve(' ', lat, 4);
for (let r = 0; r < 16; r++) {
  const h = 36;
  pc.cor([0.6, 0.6, 0.6]);
  for (let c = 0; c < cols.length; c++) pc.retangulo(xs[c], y - h, xs[c + 1] - xs[c], h, false, 0.4);
  if (r === 0) cols.forEach((t, c) => { const d = diagrama({ titulo: null, paras: [t], fonte: lat, fonteTitulo: lat, size: 10, tituloSize: 10, w: xs[c + 1] - xs[c] - 6, rtl: false, leading: 1.2, paraGap: 0, alinhamento: 'left' }); pc.cor([0.2, 0.2, 0.2]); pc.texto(d, xs[c] + 3, y - 6, xs[c + 1] - xs[c] - 6, false); });
  y -= h;
}
pc.salva();
writeFileSync(out, await doc.save());
console.log('ok', out, doc.getPageCount(), 'páginas');

// confere glifo a glifo tudo o que foi desenhado
import { lerPdf, confereGlifos } from '../packages/engine/src/verifica.ts';
const fk = (await import('@pdf-lib/fontkit')).default;
const porNome = new Map([he, lat, tit].map(f => [fk.create(f.bytes as any).postscriptName as string, f]));
const pags = await lerPdf(await doc.save());
const erros = pags.flatMap(p => p.spans.map(s => confereGlifos(s, porNome)).filter(Boolean));
console.log(erros.length ? `ERRO: ${erros.length} palavra(s) com glifo diferente: ${erros[0]}` : 'glifos conferidos: ok');
if (erros.length) process.exit(1);
