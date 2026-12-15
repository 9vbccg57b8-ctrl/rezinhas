// Gera a sanfona S2, roda as verificações no nível do glifo e os testes de
// mutação (cada mutação precisa ser BLOQUEADA). Uso:
//   node pdflib/verify-run.mjs [arquivo.pdf] ["David Libre"]
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import fontkit from '@pdf-lib/fontkit';
import { Fonte, MM } from './engine.mjs';
import { geraSanfona } from './sanfona.mjs';
import { verificaGlifos } from '../common/verify-glyphs.mjs';
import { esperadoSpike } from '../common/verify.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const heNome = process.argv[3] ?? 'David Libre';
const arquivos = { 'Frank Ruhl Libre': 'FrankRuhlLibre-Regular.ttf', 'David Libre': 'DavidLibre-Regular.ttf', 'Noto Serif Hebrew': 'NotoSerifHebrew-Regular.ttf', 'Frank Ruehl CLM': 'FrankRuehlCLM-Medium.otf', 'FreeSerif': 'FreeSerif.ttf', 'Crimson Text': 'CrimsonText-Regular.ttf', 'Cardo': 'Cardo-Regular.ttf' };
const fontes = Object.fromEntries(Object.entries(arquivos).map(([k, f]) => [k, readFileSync(join(root, 'fonts', f))]));
const porNome = Object.fromEntries(Object.values(fontes).map(b => [fontkit.create(b).postscriptName, new Fonte(b, 'v')]));
const he = JSON.parse(readFileSync(join(root, 'input/rezas_hebraico.json'), 'utf8'));
const pt = JSON.parse(readFileSync(join(root, 'input/rezas_portugues.json'), 'utf8'));
const W = 70 * MM;

async function roda(bytes, rotulo) {
  const { res, soltos } = await verificaGlifos(bytes, esperadoSpike(), porNome, W);
  const falhas = res.filter(r => !r.ok);
  return { rotulo, ok: falhas.length === 0 && soltos === 0, falhas, res, soltos };
}

const out = process.argv[2] ?? join(root, 'out', 'pdflib_verificado.pdf');
const g = await geraSanfona({ he, pt, fontes, heNome });
writeFileSync(out, g.bytes);
const base = await roda(g.bytes, 'original');
for (const r of base.res) console.log(`${r.ok ? 'OK  ' : 'ERRO'} ${r.lang} ${r.id.padEnd(9)} ${String(r.linhas).padStart(2)} linhas ${String(r.palavras).padStart(3)} palavras ${r.erros.join(' | ')}`);
console.log(base.ok ? '>> ORIGINAL: todas as verificações passaram' : '>> ORIGINAL: FALHOU');

// --- mutações: alteram os bytes do conteúdo e precisam ser bloqueadas ---
import { PDFDocument, PDFName, PDFRawStream, decodePDFRawStream, PDFContentStream } from 'pdf-lib';
async function mutaConteudo(bytes, pagina, fn) {
  const doc = await PDFDocument.load(bytes);
  const page = doc.getPages()[pagina];
  const c = page.node.get(PDFName.of('Contents'));
  const arr = doc.context.lookup(c);
  const refs = arr.asArray ? arr.asArray() : [c];
  for (const ref of refs) {
    const s = doc.context.lookup(ref);
    const txt = new TextDecoder('latin1').decode(decodePDFRawStream(s).decode());
    const novo = fn(txt);
    if (novo === txt) continue;
    doc.context.assign(ref, doc.context.flateStream(Uint8Array.from(novo, ch => ch.charCodeAt(0))));
    return doc.save();
  }
  throw new Error('mutação não alterou nada');
}
const mutacoes = [
  ['troca uma letra (ב por כ, glifo)', 1, t => { const gb = porNome[fontkit.create(fontes[heNome]).postscriptName].font.nominalGlyph(0x5d1); const gk = porNome[fontkit.create(fontes[heNome]).postscriptName].font.nominalGlyph(0x5db); const h = gb.toString(16).padStart(4, '0'); const i = t.indexOf(`<${h}> Tj`); return t.slice(0, i) + `<${gk.toString(16).padStart(4, '0')}> Tj` + t.slice(i + h.length + 5); }],
  ['apaga um sinal (dagesh, qamats, patach ou shva)', 1, t => { const f = porNome[fontkit.create(fontes[heNome]).postscriptName].font; for (const cp of [0x5bc, 0x5b8, 0x5b7, 0x5b0]) { const h = f.nominalGlyph(cp).toString(16).padStart(4, '0'); const n = t.replace(new RegExp(`1 0 0 1 [\\d.]+ [\\d.]+ Tm\\n<${h}> Tj\\n`), ''); if (n !== t) return n; } return t; }],
  ['desloca um sinal 0,3 pt', 1, t => t.replace(/(1 0 0 1 )([\d.]+)( [\d.]+ Tm\n<0[0-9a-f]{3}> Tj\n1 0 0 1 [\d.]+ [\d.]+ Tm\n<0[0-9a-f]{3}> Tj)/, (m, a, x, b) => a + (parseFloat(x) + 0.3).toFixed(3) + b)],
  ['troca um caractere só na camada de texto', 1, t => t.replace(/ActualText <FEFF05EA/, 'ActualText <FEFF05D8')],
  ['parte uma palavra em duas linhas (texto dividido)', 1, t => { const m = t.match(/ActualText <FEFF((?:05[0-9A-F]{2}){6,})0020>/); const h = m[1]; const meio = h.slice(0, 8); return t.replace(m[0], `ActualText <FEFF${meio}0020${h.slice(8)}0020>`); }],
];
let todasBloqueadas = true;
for (const [nome, pag, fn] of mutacoes) {
  const r = await roda(await mutaConteudo(g.bytes, pag, fn), nome);
  const bloqueada = !r.ok;
  todasBloqueadas &&= bloqueada;
  console.log(`${bloqueada ? 'BLOQUEADA' : 'PASSOU (ruim!)'}: ${nome} → ${r.falhas[0]?.erros[0]?.slice(0, 140) ?? ''}`);
}
// partir palavra de verdade: motor com bug proposital
const gBug = await geraSanfona({ he, pt, fontes, heNome, bugPartePalavra: true });
const rBug = await roda(gBug.bytes, 'motor partindo palavra');
todasBloqueadas &&= !rBug.ok;
console.log(`${!rBug.ok ? 'BLOQUEADA' : 'PASSOU (ruim!)'}: motor com bug que parte palavra no fim da linha → ${rBug.falhas[0]?.erros[0]?.slice(0, 140) ?? ''}`);
console.log(todasBloqueadas ? '>> MUTAÇÕES: todas bloqueadas' : '>> MUTAÇÕES: alguma passou');
process.exit(base.ok && todasBloqueadas ? 0 : 1);
