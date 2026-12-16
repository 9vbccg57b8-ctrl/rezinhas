// Confere o catálogo dos convites digitais: campos de cada tipo, modelos, letras e o בס״ד.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { TIPOS, partesData, horaBonita, inicial } from '../apps/web/src/convites/tipos.ts';
import { MODELOS, TEMAS } from '../apps/web/src/convites/modelos.ts';
import { LETRAS_DESTAQUE, LETRAS_TEXTO } from '../apps/web/src/convites/fontes.ts';
import { MONOGRAMAS } from '../apps/web/src/convites/monogramas.ts';
import { BSD, FORMATOS, valoresPara } from '../apps/web/src/convites/render.ts';

test('בס״ד em Unicode: bet, samekh, gershayim, dalet', () => {
  assert.deepEqual([...BSD].map(c => c.codePointAt(0)), [0x05d1, 0x05e1, 0x05f4, 0x05d3]);
});

test('cada linha de cada tipo usa um campo que existe', () => {
  for (const t of TIPOS) {
    const ids = new Set(t.campos.map(c => c.id));
    assert.equal(ids.size, t.campos.length, `${t.id}: campo repetido`);
    for (const l of t.linhas) for (const c of [l.campo, l.campo2]) if (c) assert.ok(ids.has(c), `${t.id}: campo ${c} não existe`);
    assert.ok(t.linhas.some(l => l.papel === 'destaque' || l.papel === 'mensagem'), `${t.id}: sem destaque`);
  }
});

test('os 10 tipos pedidos estão no catálogo', () => {
  for (const id of ['casamento', 'save-the-date', 'noivado', 'brit', 'kidush', 'bar-mitzva', 'almoco', 'sium', 'agradecimento', 'outro']) assert.ok(TIPOS.find(t => t.id === id), id);
});

test('exemplos fictícios só aparecem na prévia; frases padrão aparecem sempre', () => {
  const t = TIPOS.find(x => x.id === 'casamento');
  const final = valoresPara(t, {}, false), previa = valoresPara(t, {}, true);
  assert.equal(final.noiva, ''); assert.equal(previa.noiva, 'Ana');
  assert.equal(final.frase, 'convidam para o casamento de seus filhos');
  assert.equal(valoresPara(t, { frase: '' }, false).frase, '', 'frase apagada pela pessoa fica apagada');
});

test('modelos: tema, letras e monograma existem', () => {
  const temas = new Set(TEMAS.map(t => t.id)), ld = new Set(LETRAS_DESTAQUE.map(l => l.id)), lt = new Set(LETRAS_TEXTO.map(l => l.id)), mono = new Set(MONOGRAMAS.map(m => m.id));
  const ids = new Set();
  for (const m of MODELOS) {
    assert.ok(!ids.has(m.id), 'modelo repetido ' + m.id); ids.add(m.id);
    assert.ok(temas.has(m.tema), m.id + ' tema'); assert.ok(ld.has(m.letraDestaque), m.id + ' letra ' + m.letraDestaque);
    assert.ok(lt.has(m.letraTexto), m.id + ' texto ' + m.letraTexto); assert.ok(mono.has(m.monograma), m.id + ' monograma');
  }
  for (const t of TEMAS) assert.ok(MODELOS.filter(m => m.tema === t.id).length >= 4, 'tema com poucos modelos: ' + t.id);
});

test('toda letra usada tem o arquivo e a licença em public/fontes', () => {
  const cssF = readFileSync(new URL('../apps/web/public/fontes/fontes.css', import.meta.url), 'utf8');
  const man = JSON.parse(readFileSync(new URL('../apps/web/public/fontes/fontes.json', import.meta.url), 'utf8'));
  const familias = new Set([...LETRAS_DESTAQUE, ...LETRAS_TEXTO].map(l => l.familia).concat(['Frank Ruhl Libre', 'Heebo'], MONOGRAMAS.map(m => m.letra).filter(Boolean)));
  for (const f of familias) {
    assert.ok(cssF.includes(`font-family:'${f}'`), 'sem @font-face: ' + f);
    assert.ok(['OFL-1.1', 'Apache-2.0'].includes(man[f]?.licenca), 'licença: ' + f);
    assert.ok(existsSync(new URL(`../apps/web/public/fontes/${man[f].id}/LICENSE`, import.meta.url)), 'LICENSE: ' + f);
  }
  for (const u of cssF.matchAll(/url\(\.\/([^)]+)\)/g)) assert.ok(existsSync(new URL('../apps/web/public/fontes/' + u[1], import.meta.url)), u[1]);
});

test('datas e horas', () => {
  assert.deepEqual(partesData('2027-03-14'), { dia: 14, mes: 3, ano: 2027, semana: 'domingo', nomeMes: 'março' });
  assert.equal(horaBonita('19:30'), '19h30'); assert.equal(horaBonita('08:00'), '8h');
  assert.equal(inicial('Baby Levy'), 'L'); assert.equal(inicial('Élise'), 'E');
  assert.ok(FORMATOS.every(f => f.W === 1080));
});
