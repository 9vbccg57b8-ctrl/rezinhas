// Uso: node pdflib/run-node.mjs "David Libre" out/pdflib_david.pdf
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { geraSanfona } from './sanfona.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const arquivos = {
  'Frank Ruhl Libre': 'FrankRuhlLibre-Regular.ttf', 'David Libre': 'DavidLibre-Regular.ttf',
  'Noto Serif Hebrew': 'NotoSerifHebrew-Regular.ttf', 'Frank Ruehl CLM': 'FrankRuehlCLM-Medium.otf',
  'FreeSerif': 'FreeSerif.ttf', 'Crimson Text': 'CrimsonText-Regular.ttf', 'Cardo': 'Cardo-Regular.ttf',
};
const fontes = Object.fromEntries(Object.entries(arquivos).map(([k, f]) => [k, readFileSync(join(root, 'fonts', f))]));
const heNome = process.argv[2] ?? 'David Libre';
const out = process.argv[3] ?? join(root, 'out', 'pdflib.pdf');
const he = JSON.parse(readFileSync(join(root, 'input/rezas_hebraico.json'), 'utf8'));
const pt = JSON.parse(readFileSync(join(root, 'input/rezas_portugues.json'), 'utf8'));
const r = await geraSanfona({ he, pt, fontes, heNome });
writeFileSync(out, r.bytes);
console.log(JSON.stringify({ heNome, out, ms: r.ms, kb: Math.round(r.bytes.length / 1024), tamanhos: r.tamanhos.map(t => `${t.lang}:${t.id}=${t.size}${t.cabe ? '' : '!'}`).join(' ') }));
