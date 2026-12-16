// Gera as miniaturas das molduras (para o site) e uma folha com o catálogo inteiro.
// Uso: node --experimental-strip-types scripts/molduras-catalogo.ts [pasta-saida] [formato]
// Precisa de pdftoppm e convert (ImageMagick).
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { geraPdf, verifica, MOLDURAS, CATEGORIAS } from '../packages/engine/src/index.ts';
import { recursos } from '../packages/engine/test/recursos.ts';

const [saida = 'apps/web/public/molduras', formato = 'compacta'] = process.argv.slice(2);
const so = process.env.SO?.split(',');
const tmp = '/tmp/molduras-tmp';
mkdirSync(saida, { recursive: true }); mkdirSync(tmp, { recursive: true });
const rec = recursos();
const relatorio: any[] = [];
for (const m of MOLDURAS) {
  if (so && !so.includes(m.id)) continue;
  const p: any = {
    rezas: (process.env.REZAS ?? 'noivos').split(','), idiomas: (process.env.IDIOMAS ?? 'pt,he').split(','), montagem: 'A', formato, tema: 'classico', moldura: m.id,
    capa: { evento: 'Casamento', nomes: 'Liat e Nissim', data: '', monograma: { tipo: 'iniciais', texto: 'LN' } },
    fontes: { hebraico: 'Liberation Serif', corpo: 'Poppins', titulo: 'Poppins', capa: 'Poppins' },
  };
  const r = await geraPdf(p, rec);
  const v = await verifica(r, rec, 'classico');
  const pdf = join(tmp, m.id + '.pdf');
  writeFileSync(pdf, r.bytes);
  // painéis 1..3 da frente (capa + primeiras rezas)
  const pt = 72 / 25.4, L = r.formato.painelL * pt, A = r.formato.painelA * pt;
  const dpi = Number(process.env.DPI ?? 110), k = dpi / 72;
  const n = Math.min(3, r.imp.N);
  execFileSync('pdftoppm', ['-png', '-r', String(dpi), '-f', '1', '-l', '1', '-x', String(Math.round(r.origemPt.x * k)), '-y', String(Math.round((r.paginaPt.a - r.origemPt.y - A) * k)), '-W', String(Math.round(n * L * k)), '-H', String(Math.round(A * k)), '-singlefile', pdf, join(tmp, m.id)]);
  // miniatura: só o painel 2 (uma reza), para o cartão de escolha
  execFileSync('convert', [join(tmp, m.id + '.png'), '-crop', `${Math.round(L * k)}x${Math.round(A * k)}+${Math.round(L * k)}+0`, '+repage', '-resize', '200x', '-strip', '-quality', '82', join(saida, m.id + '.jpg')]);
  relatorio.push({ id: m.id, ok: v.every((x: any) => x.ok), tamanhos: r.faces.filter((g: any) => g.size).map((g: any) => g.size), avisos: r.avisos });
}
// folha do catálogo, por categoria
const linhas: string[] = [];
for (const c of CATEGORIAS) {
  const ids = MOLDURAS.filter(m => m.categoria === c.id && (!so || so.includes(m.id))).map(m => m.id);
  if (!ids.length) continue;
  const row = join(tmp, 'cat-' + c.id + '.png');
  execFileSync('convert', [...ids.flatMap(id => ['(', join(tmp, id + '.png'), '-resize', 'x420', '-bordercolor', '#d8d0c4', '-border', '1', '-bordercolor', '#f6f2ec', '-border', '14', '-gravity', 'south', '-splice', '0x30', '-pointsize', '20', '-fill', '#3a332c', '-annotate', '+0+6', MOLDURAS.find(m => m.id === id)!.nome, ')']), '+append', '-gravity', 'northwest', '-background', '#f6f2ec', '-splice', '0x46', '-pointsize', '30', '-fill', '#3a332c', '-annotate', '+16+8', c.nome, row]);
  linhas.push(row);
}
if (linhas.length) execFileSync('convert', [...linhas, '-background', '#f6f2ec', '-gravity', 'northwest', '-append', join(tmp, 'catalogo.png')]);
console.log(JSON.stringify(relatorio));
void rmSync;
