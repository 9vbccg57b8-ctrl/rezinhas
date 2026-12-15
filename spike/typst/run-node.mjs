// Compila o template com o mesmo compilador Typst (typst.ts) em Node,
// para medir e verificar fora do navegador. Uso:
//   node typst/run-node.mjs "Frank Ruhl Libre" out/typst_frankruhl.pdf
import { NodeCompiler } from '@myriaddreamin/typst-ts-node-compiler';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const hefont = process.argv[2] ?? 'Frank Ruhl Libre';
const out = process.argv[3] ?? join(root, 'out', 'typst.pdf');

const fontsDir = join(root, 'fonts');
const fontBlobs = readdirSync(fontsDir).filter(f => /\.(ttf|otf)$/.test(f))
  .map(f => readFileSync(join(fontsDir, f)));

const t0 = performance.now();
const compiler = NodeCompiler.create({ workspace: root, fontArgs: [{ fontBlobs }], inputs: { hefont } });
const t1 = performance.now();
const res = compiler.compile({ mainFilePath: join(root, 'typst', 'sanfona.typ') });
const diag = res.takeDiagnostics?.();
if (!res.result) {
  console.error('ERRO', JSON.stringify(diag?.shortDiagnostics ?? diag, null, 2));
  process.exit(1);
}
const pdf = compiler.pdf(res.result);
const t2 = performance.now();
writeFileSync(out, pdf);
let sizes = [];
try { sizes = compiler.query(res.result, { selector: '<corpo>' }).map(m => m.value); } catch (e) { sizes = ['query indisponível: ' + e.message]; }
console.log(JSON.stringify({ hefont, out, initMs: Math.round(t1 - t0), compileMs: Math.round(t2 - t1), sizes }));
