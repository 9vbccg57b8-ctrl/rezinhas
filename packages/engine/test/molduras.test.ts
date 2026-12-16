import { test } from 'node:test';
import assert from 'node:assert/strict';
import { geraPdf, verifica, MOLDURAS, CATEGORIAS, areaMoldura } from '../src/index.ts';
import { recursos, projetoKit } from './recursos.ts';

const rec = recursos();
const fontes = { hebraico: 'Liberation Serif', corpo: 'Poppins', titulo: 'Poppins', capa: 'Poppins' };

test('todas as molduras têm categoria e área livre de pelo menos 45% do painel', () => {
  for (const m of MOLDURAS) {
    assert.ok(CATEGORIAS.some(c => c.id === m.categoria), m.id);
    const a = areaMoldura(m, 60, 125);
    assert.ok((a.x1 - a.x0) * (a.y1 - a.y0) > 0.45, m.id);
  }
});

for (const m of MOLDURAS) {
  test(`moldura ${m.id}: kit inteiro na compacta cabe e passa nas verificações`, async () => {
    const r = await geraPdf({ ...projetoKit({ formato: 'compacta', tema: 'classico' }), moldura: m.id, fontes }, rec);
    assert.deepEqual((await verifica(r, rec, 'classico')).filter(v => !v.ok && v.n !== 4).map(v => v.titulo), []);
    assert.ok(r.faces.filter(f => f.size != null).every(f => f.cabe), 'alguma reza não cabe');
  });
}

test('moldura no livreto e no cartão do brit', async () => {
  for (const formato of ['livreto', 'cartao']) {
    const p = { ...projetoKit({ formato, tema: 'classico' }), rezas: ['tehilim-6', 'reza-choro'], moldura: 'passarinhos', fontes };
    const r = await geraPdf(p, rec);
    assert.deepEqual((await verifica(r, rec, 'classico')).filter(v => !v.ok).map(v => v.titulo), [], formato);
  }
});
