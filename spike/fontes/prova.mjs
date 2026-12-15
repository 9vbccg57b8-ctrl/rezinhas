// S3: prova impressa das fontes hebraicas candidatas (A4, 2 fontes por folha).
// A reza (noivos) vem do JSON do kit, sem alteração. As letras soltas dos pares
// confundíveis são montadas a partir dos pontos de código, não digitadas.
// Uso: node fontes/prova.mjs out/fontes_teste.pdf
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import fontkit from '@pdf-lib/fontkit';
import { Fonte, MM, diagrama, encaixa, desenha, novoDoc } from '../pdflib/engine.mjs';
import { lerSpans, confereGlifos } from '../common/verify-glyphs.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = process.argv[2] ?? join(root, 'out', 'fontes_teste.pdf');
const he = JSON.parse(readFileSync(join(root, 'input/rezas_hebraico.json'), 'utf8'));

export const CANDIDATAS = [
  { cod: 'A', nome: 'Frank Ruhl Libre (Regular)', arq: 'FrankRuhlLibre-Regular.ttf', lic: 'SIL OFL 1.1: pode embutir em PDF' },
  { cod: 'B', nome: 'Frank Ruhl Libre (Medium, mais encorpada)', arq: 'FrankRuhlLibre-Medium.ttf', lic: 'SIL OFL 1.1: pode embutir em PDF' },
  { cod: 'C', nome: 'David Libre (Regular)', arq: 'DavidLibre-Regular.ttf', lic: 'SIL OFL 1.1: pode embutir em PDF' },
  { cod: 'D', nome: 'David Libre (Medium, mais encorpada)', arq: 'DavidLibre-Medium.ttf', lic: 'SIL OFL 1.1: pode embutir em PDF' },
  { cod: 'E', nome: 'Noto Serif Hebrew (Regular)', arq: 'NotoSerifHebrew-Regular.ttf', lic: 'SIL OFL 1.1: pode embutir em PDF' },
  { cod: 'F', nome: 'Noto Serif Hebrew (Medium, mais encorpada)', arq: 'NotoSerifHebrew-Medium.ttf', lic: 'SIL OFL 1.1: pode embutir em PDF' },
  { cod: 'G', nome: 'Frank Ruehl CLM (Culmus), só para comparar', arq: 'FrankRuehlCLM-Medium.otf', lic: 'GPL 2 SEM exceção de embutir: não recomendada' },
  { cod: 'H', nome: 'FreeSerif (a fonte atual), só para comparar', arq: 'FreeSerif.ttf', lic: 'GPL 3 com exceção de embutir' },
];

const cp = (...c) => String.fromCodePoint(...c);
// pares: ק/ב, כ/ב, ה/ח, ו/ז, ס/ם
// rótulo na ordem visual (esquerda → direita), porque o hebraico corre da direita para a esquerda
const PARES = [[0x5e7, 0x5d1, 'beit | kuf'], [0x5db, 0x5d1, 'beit | kaf'], [0x5d4, 0x5d7, 'chet | hei'], [0x5d5, 0x5d6, 'zayin | vav'], [0x5e1, 0x5dd, 'mem final | samech']];

const lat = new Fonte(readFileSync(join(root, 'fonts/CrimsonText-Regular.ttf')), 'Crimson');
const tit = new Fonte(readFileSync(join(root, 'fonts/Cardo-Regular.ttf')), 'Cardo');
const fontes = CANDIDATAS.map(c => ({ ...c, f: new Fonte(readFileSync(join(root, 'fonts', c.arq)), 'H' + c.cod) }));

const doc = await novoDoc();
doc.setTitle('Prova de fontes hebraicas (S3)');
const A4 = [595.28, 841.89];
const M = 15 * MM;
const larg = A4[0] - 2 * M;

async function registra(page, lista) {
  const m = new Map();
  for (const f of lista) {
    if (!f._pdf) f._pdf = await doc.embedFont(f.bytes, { subset: false });
    m.set(f, page.node.newFontDictionary(f.nome, f._pdf.ref));
  }
  return m;
}
const bloco = (texto, f, size, rtl, align = rtl ? 'right' : 'left', leading = 1.3) => {
  const d = diagrama({ titulo: null, paras: [texto], fonte: f, fonteTitulo: f, size, w: larg, rtl, leading, paraGap: 0 });
  if (align !== 'justify') d.linhas.forEach(l => (l.alinhamento = align));
  return d;
};

// --- capa ---
{
  const page = doc.addPage(A4);
  const fm = await registra(page, [lat, tit]);
  let y = A4[1] - M;
  const escreve = (t, f, s, gap = 1.35) => { const d = bloco(t, f, s, false); desenha(page, doc.context, fm, d, M, y, larg, false); y -= d.altura + s * (gap - 1) + 4; };
  escreve('Prova de fontes hebraicas', tit, 20);
  escreve('Como usar: imprima em 100% (sem "ajustar à página"), no papel e na impressora que a gráfica vai usar, se possível. Compare as fontes A a H olhando os pares que se confundem (kuf e beit, kaf e beit, hei e chet, vav e zayin, samech e mem final) e a reza dos noivos em 9,2 pt (tamanho normal da sanfona) e em 7 pt (o menor usado). Depois me diga a letra da fonte escolhida, ou duas, se quiser deixar a pessoa escolher.', lat, 11);
  escreve('A reza é a dos noivos, copiada do arquivo do kit (rezas_hebraico.json, MD5 d7d59c30cd20803e4200cc30153b769a), sem nenhuma alteração. Este texto ainda está pendente da sua revisão, porque foi digitado a partir de foto.', lat, 11);
  escreve('Licenças', tit, 14);
  for (const c of CANDIDATAS) escreve(`${c.cod}. ${c.nome}: ${c.lic}.`, lat, 11, 1.1);
  escreve('Fontes das licenças: Frank Ruhl Libre, David Libre e Noto Serif Hebrew trazem a SIL Open Font License 1.1 no próprio arquivo (github.com/google/fonts, pastas ofl/frankruhllibre, ofl/davidlibre e ofl/notoserifhebrew). Frank Ruehl CLM vem do Culmus 0.140 (sourceforge.net/projects/culmus), e o arquivo LICENSE dá a exceção de embutir só para outras famílias, não para a Frank-Ruehl. FreeSerif é do GNU FreeFont, com a exceção de embutir escrita no arquivo da fonte. As versões Medium de Frank Ruhl Libre e Noto Serif Hebrew foram geradas da fonte variável oficial, o que a OFL permite.', lat, 10);
}

// --- uma metade de folha por fonte ---
const noivos = he.noivos;
const palavras1 = noivos.paras[0].split(' ').slice(0, 7).join(' ');
for (let i = 0; i < fontes.length; i += 2) {
  const page = doc.addPage(A4);
  const par = fontes.slice(i, i + 2);
  const fm = await registra(page, [lat, tit, ...par.map(p => p.f)]);
  par.forEach((c, k) => {
    let y = A4[1] - M - k * (A4[1] - 2 * M) / 2;
    const put = (d, rtl) => { desenha(page, doc.context, fm, d, M, y, larg, rtl); y -= d.altura + 4.5; };
    put(bloco(`${c.cod}. ${c.nome}`, tit, 15, false), false);
    put(bloco(c.lic, lat, 9, false), false);
    // pares em 28 pt e em 9,2 pt
    const linhaPares = PARES.map(([a, b]) => cp(a) + cp(b)).join(' ');
    put(bloco(linhaPares, c.f, 24, true, 'center', 1.15), true);
    put(bloco('Pares, da direita para a esquerda: kuf e beit, kaf e beit, hei e chet, vav e zayin, samech e mem final. Abaixo, os mesmos pares em 9,2 pt.', lat, 8, false, 'center'), false);
    put(bloco(PARES.map(([a, b]) => cp(a) + cp(b)).join(' '), c.f, 9.2, true, 'center'), true);
    // ampliação para conferir o nikud
    put(bloco(palavras1, c.f, 17, true, 'right', 1.45), true);
    // reza dos noivos em 9,2 pt e em 7 pt
    put(bloco('9,2 pt:', lat, 8, false), false);
    const d92 = diagrama({ titulo: noivos.title, paras: noivos.paras, fonte: c.f, fonteTitulo: c.f, size: 9.2, tituloSize: 11, w: larg, rtl: true, leading: 1.4, paraGap: 0.35 });
    put(d92, true);
    put(bloco('7 pt:', lat, 8, false), false);
    const d7 = diagrama({ titulo: null, paras: noivos.paras, fonte: c.f, fonteTitulo: c.f, size: 7, w: larg, rtl: true, leading: 1.4, paraGap: 0.35 });
    put(d7, true);
    c.sobra = y - (k === 0 ? A4[1] / 2 : M);
  });
  // linha de separação
  page.drawLine({ start: { x: M, y: A4[1] / 2 }, end: { x: A4[0] - M, y: A4[1] / 2 }, thickness: 0.3 });
}
const bytes = await doc.save();
writeFileSync(out, bytes);

// conferência glifo a glifo de tudo o que foi desenhado
const porNome = {};
for (const f of [lat, tit, ...fontes.map(c => c.f)]) porNome[fontkit.create(f.bytes).postscriptName] = f;
const pags = await lerSpans(bytes);
let total = 0, erros = [];
for (const p of pags) for (const s of p.spans) { total++; const e = confereGlifos(s, porNome); if (e) erros.push(e); }
console.log(JSON.stringify({ out, paginas: pags.length, palavras: total, errosGlifo: erros.length, exemplo: erros[0], sobras: fontes.map(c => `${c.cod}:${Math.round(c.sobra)}`).join(' ') }));
