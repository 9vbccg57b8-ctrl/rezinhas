import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fechada, atras, ordemLeitura } from '../src/dobra.ts';
import { impoe, capasPorFora, type Face } from '../src/imposicao.ts';

const KIT = ['noivos', 'saude', 'segula', 'sustento', 'filhos', 'esposo'];
const nome = (f: Face) => f.tipo === 'reza' ? `${f.reza}:${f.idioma}` : f.tipo;

test('reproduz a ordem da sanfona Nissim & Liat 42cm_v2 (montagem A)', () => {
  const imp = impoe({ rezas: KIT, idiomas: ['pt', 'he'], montagem: 'A' });
  assert.equal(imp.N, 7);
  assert.deepEqual(imp.frente.map(nome), ['capa-monograma', ...KIT.map(r => r + ':pt')]);
  assert.deepEqual(imp.verso.map(nome), ['capa-nomes', ...KIT.map(r => r + ':he')]);
  assert.ok(capasPorFora(imp));
  assert.deepEqual(imp.avisos, []);
});

test('reproduz a ordem da sanfona Vivian & Max 49x13cm_v3 (ES na frente, HE no verso)', () => {
  const imp = impoe({ rezas: KIT, idiomas: ['es', 'he'], montagem: 'A' });
  assert.deepEqual(imp.frente.map(nome), ['capa-monograma', ...KIT.map(r => r + ':es')]);
  assert.deepEqual(imp.verso.map(nome), ['capa-nomes', ...KIT.map(r => r + ':he')]);
});

test('simulador: regra derivada, N ímpar deixa frente[0] e verso[0] por fora', () => {
  for (let N = 3; N <= 11; N++) {
    const f = fechada(N);
    assert.deepEqual(f.topo, { lado: 'frente', pos: 0 });
    if (N % 2 === 1) assert.deepEqual(f.fundo, { lado: 'verso', pos: 0 }, `N=${N}`);
    else assert.deepEqual(f.fundo, { lado: 'frente', pos: N - 1 }, `N=${N}`);
  }
});

test('simulador: dobrar começando pelo outro lado inverte as faces de fora', () => {
  for (let N = 3; N <= 11; N++) {
    const f = fechada(N, false);
    assert.equal(f.topo.lado, 'verso');
    assert.equal(f.topo.pos, N - 1);
  }
});

test('atrás: a face do verso j fica atrás da frente N-1-j', () => {
  assert.equal(atras(7, 0), 6);
  assert.equal(atras(7, 6), 0);
  assert.equal(atras(8, 3), 4);
});

test('ordem de leitura a partir da capa', () => {
  assert.deepEqual(ordemLeitura(3, { lado: 'verso', pos: 0 }).map(r => r.pos), [0, 1, 2]);
  assert.deepEqual(ordemLeitura(3, { lado: 'frente', pos: 2 }).map(r => r.pos), [2, 1, 0]);
  assert.throws(() => ordemLeitura(3, { lado: 'frente', pos: 1 }));
});

for (const montagem of ['A', 'B'] as const) for (const idiomas of [['pt', 'he'], ['he']]) {
  if (montagem === 'B' && idiomas.length === 1) continue;
  test(`montagem ${montagem}, ${idiomas.join('+')}: capas por fora e cada reza uma vez por idioma, de 1 a 10 rezas`, () => {
    for (let n = 1; n <= 10; n++) {
      const rezas = Array.from({ length: n }, (_, i) => 'r' + i);
      const imp = impoe({ rezas, idiomas, montagem });
      assert.equal(imp.frente.length, imp.N);
      assert.equal(imp.verso.length, imp.N);
      assert.ok(capasPorFora(imp), `n=${n}`);
      const todas = [...imp.frente, ...imp.verso].filter(f => f.tipo === 'reza').map(nome).sort();
      const esperado = rezas.flatMap(r => idiomas.map(i => `${r}:${i}`)).sort();
      assert.deepEqual(todas, esperado, `n=${n}`);
      if (montagem === 'A') assert.equal(imp.N % 2, 1, 'na montagem A, N é ímpar');
    }
  });
}

test('montagem B: cada tradução fica exatamente atrás da sua reza', () => {
  for (let n = 1; n <= 10; n++) {
    const rezas = Array.from({ length: n }, (_, i) => 'r' + i);
    const imp = impoe({ rezas, idiomas: ['he', 'pt'], montagem: 'B' });
    imp.frente.forEach((f, pos) => {
      if (f.tipo !== 'reza') return;
      const tras = imp.verso[atras(imp.N, pos)];
      assert.equal(tras.tipo, 'reza');
      if (tras.tipo === 'reza') { assert.equal(tras.reza, f.reza); assert.equal(tras.idioma, 'pt'); }
    });
    assert.ok(imp.N > impoe({ rezas, idiomas: ['he', 'pt'], montagem: 'A' }).N - 1, 'B nunca usa menos painéis que A');
  }
});

test('montagem B com as 6 rezas do kit custa 8 painéis em vez de 7', () => {
  const imp = impoe({ rezas: KIT, idiomas: ['he', 'pt'], montagem: 'B' });
  assert.equal(imp.N, 8);
  assert.match(imp.avisos[0], /8 painéis em vez de 7/);
});

test('entradas inválidas', () => {
  assert.throws(() => impoe({ rezas: [], idiomas: ['pt'], montagem: 'A' }));
  assert.throws(() => impoe({ rezas: ['a', 'a'], idiomas: ['pt'], montagem: 'A' }));
  assert.throws(() => impoe({ rezas: ['a'], idiomas: ['pt'], montagem: 'B' }));
  assert.throws(() => fechada(1));
});
