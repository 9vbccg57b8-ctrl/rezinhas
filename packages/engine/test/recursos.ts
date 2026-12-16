import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Recursos, Projeto } from '../src/index.ts';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const fontesDir = join(raiz, 'packages', 'engine', 'assets', 'fonts');
export const HEBRAICA_PADRAO = 'DavidLibre-Regular.ttf'; // até a escolha pela prova impressa (S3)

export function recursos(hebraica = HEBRAICA_PADRAO): Recursos {
  const catalogo: Recursos['catalogo'] = {};
  for (const f of readdirSync(join(raiz, 'content', 'rezas'))) { const r = JSON.parse(readFileSync(join(raiz, 'content', 'rezas', f), 'utf8')); catalogo[r.id] = r; }
  const ler = (f: string) => new Uint8Array(readFileSync(join(fontesDir, f)));
  return { catalogo, fontes: { hebraico: ler(hebraica), 'Crimson Text': ler('CrimsonText-Regular.ttf'), Cardo: ler('Cardo-Regular.ttf'), 'Liberation Serif': ler('LiberationSerif-Regular.ttf'), Poppins: ler('Poppins-Regular.ttf') } };
}

export const KIT = ['noivos', 'saude', 'segula', 'sustento', 'filhos', 'esposo'];
export const projetoKit = (extra: Partial<Projeto> = {}): Projeto => ({
  rezas: KIT, idiomas: ['pt', 'he'], montagem: 'A', formato: 'compacta', tema: 'classico',
  capa: { evento: 'Casamento', nomes: 'Nissim e Liat', data: '03.12.2026', monograma: { tipo: 'iniciais', texto: 'NL' } },
  ...extra,
});
