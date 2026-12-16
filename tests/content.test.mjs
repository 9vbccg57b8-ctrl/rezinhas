import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { Reza } from '../scripts/schema.mjs';

const arquivos = readdirSync('content/rezas').filter(f => f.endsWith('.json'));
const carrega = f => JSON.parse(readFileSync('content/rezas/' + f, 'utf8'));

test('todos os arquivos de reza passam no esquema', () => {
  for (const f of arquivos) assert.ok(Reza.safeParse(carrega(f)).success, f);
});

test('um caractere alterado em qualquer texto faz a validação falhar', () => {
  for (const f of arquivos) {
    const r = carrega(f);
    for (const [i, v] of r.versoes.entries()) {
      const m = structuredClone(r);
      const p = m.versoes[i].paragrafos[0];
      // apaga o último ponto de código do primeiro parágrafo (pode ser um sinal de nikud)
      m.versoes[i].paragrafos[0] = [...p].slice(0, -1).join('');
      assert.equal(Reza.safeParse(m).success, false, `${f} ${v.idioma}`);
    }
  }
});

test('trocar a ordem canônica dos sinais também falha (o arquivo não é normalizado)', () => {
  const r = carrega('noivos.json');
  const he = r.versoes.find(v => v.idioma === 'he');
  const nfc = he.paragrafos.map(p => p.normalize('NFC'));
  const mudou = nfc.some((p, i) => p !== he.paragrafos[i]);
  if (!mudou) return; // nada a testar se o texto já está em NFC
  he.paragrafos = nfc;
  assert.equal(Reza.safeParse(r).success, false);
});

test('status revisado sem revisor é recusado', () => {
  const r = carrega('segula.json');
  r.versoes[0].status = 'revisado'; r.versoes[0].revisor = null;
  assert.equal(Reza.safeParse(r).success, false);
});
