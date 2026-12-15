// B1 — Valida content/rezas/*.json contra o esquema e o hash de cada texto.
// Sai com código 1 se qualquer arquivo falhar (o CI fica vermelho).
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Reza } from './schema.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'content', 'rezas');
let falhas = 0;
for (const f of readdirSync(dir).filter(f => f.endsWith('.json')).sort()) {
  const r = Reza.safeParse(JSON.parse(readFileSync(join(dir, f), 'utf8')));
  if (!r.success) { falhas++; console.error(`ERRO ${f}:\n` + r.error.issues.map(i => `  ${i.path.join('.')}: ${i.message}`).join('\n')); }
  else if (r.data.id + '.json' !== f) { falhas++; console.error(`ERRO ${f}: id "${r.data.id}" não bate com o nome do arquivo`); }
  else console.log(`ok   ${f} (${r.data.versoes.map(v => `${v.idioma}:${v.status}`).join(' ')})`);
}
if (falhas) { console.error(`${falhas} arquivo(s) com erro`); process.exit(1); }
