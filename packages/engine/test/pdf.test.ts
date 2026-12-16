import { test } from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync, mkdirSync } from 'node:fs';
import { PDFDocument, PDFName, PDFArray, decodePDFRawStream } from 'pdf-lib';
import { geraPdf, verifica, mensagemGrafica, folhasNecessarias, FORMATOS, TEMAS, dataHebraica, type Resultado } from '../src/index.ts';
import { recursos, projetoKit, KIT } from './recursos.ts';

const rec = recursos();
const OUT = new URL('../../../out/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const falhas = (vs: Awaited<ReturnType<typeof verifica>>) => vs.filter(v => !v.ok);

for (const fmt of FORMATOS.filter(f => !f.produto || f.produto === 'sanfona')) for (const t of TEMAS) {
  test(`kit Nissim & Liat, formato ${fmt.id}, tema ${t.id}: passa nas 6 verificações`, async () => {
    const r = await geraPdf(projetoKit({ formato: fmt.id, tema: t.id }), rec);
    writeFileSync(`${OUT}kit_${fmt.id}_${t.id}.pdf`, r.bytes);
    const vs = await verifica(r, rec, t.id);
    assert.deepEqual(falhas(vs), []);
    assert.equal(r.imp.N, 7);
  });
}

test('montagem B, só hebraico, 1 reza, QR code e data hebraica', async () => {
  for (const p of [
    projetoKit({ montagem: 'B', idiomas: ['he', 'pt'] }),
    projetoKit({ idiomas: ['he'], rezas: ['noivos', 'saude', 'segula'] }),
    projetoKit({ idiomas: ['es', 'he'], rezas: ['filhos'], formato: 'grande' }),
    projetoKit({ qr: { url: 'https://rezinhas.example/p/abc123', legenda: 'Leia no celular' }, capa: { ...projetoKit().capa, dataHebraica: dataHebraica('2026-12-03') } }),
  ]) {
    const r = await geraPdf(p, rec);
    const vs = await verifica(r, rec, p.tema);
    assert.deepEqual(falhas(vs), [], JSON.stringify(p.idiomas) + p.montagem);
  }
});

test('a data hebraica do kit Vivian & Max bate (04/04/2027 = 26 Adar II 5787)', () => {
  assert.equal(dataHebraica('2027-04-04'), '26 Adar II 5787');
});

// --- testes de mutação: cada um tem de ser bloqueado ---
async function muta(r: Resultado, pagina: number, fn: (t: string) => string): Promise<Uint8Array> {
  const doc = await PDFDocument.load(r.bytes);
  const page = doc.getPages()[pagina];
  const c = page.node.get(PDFName.of('Contents'))!;
  const arr = doc.context.lookup(c);
  const refs = arr instanceof PDFArray ? arr.asArray() : [c];
  for (const ref of refs) {
    const s: any = doc.context.lookup(ref);
    const txt = new TextDecoder('latin1').decode(decodePDFRawStream(s).decode());
    const novo = fn(txt);
    if (novo === txt) continue;
    doc.context.assign(ref as any, doc.context.flateStream(Uint8Array.from(novo, ch => ch.charCodeAt(0))));
    return doc.save();
  }
  throw new Error('mutação sem efeito');
}

test('mutações são bloqueadas', async () => {
  const r = await geraPdf(projetoKit(), rec);
  const he = (await import('../src/texto.ts')).Fonte;
  const f = new he(rec.fontes.hebraico, 'x').font;
  const g = (cp: number) => f.nominalGlyph(cp)!.toString(16).padStart(4, '0');
  const casos: Array<[string, number, (t: string) => string, string]> = [
    ['letra trocada (beit → kaf)', 1, t => t.replace(`<${g(0x5d1)}> Tj`, `<${g(0x5db)}> Tj`), 'G'],
    ['sinal apagado', 1, t => { for (const cp of [0x5bc, 0x5b8, 0x5b7]) { const n = t.replace(new RegExp(`[\\d.]+ [\\d.]+ [\\d.]+ [\\d.]+ [\\d.]+ [\\d.]+ Tm\\n<${g(cp)}> Tj\\n`), ''); if (n !== t) return n; } return t; }, 'G'],
    ['sinal deslocado 0,3 pt', 1, t => t.replace(new RegExp(`(1 0 0 1 )([\\d.]+)( [\\d.]+ Tm\\n<${g(0x5b8)}> Tj)`), (_m, a, x, b) => a + (parseFloat(x) + 0.3).toFixed(3) + b), 'G'],
    ['caractere trocado só na camada de texto', 1, t => t.replace(/ActualText <FEFF05EA/, 'ActualText <FEFF05D8'), '1'],
    ['palavra partida', 1, t => { const m = t.match(/ActualText <FEFF((?:05[0-9A-F]{2}){6,})0020>/)!; return t.replace(m[0], `ActualText <FEFF${m[1].slice(0, 8)}0020${m[1].slice(8)}0020>`); }, '3'],
    ['palavra em português apagada', 0, t => t.replace(/\/Span <<\n\/ActualText <FEFF(?:00(?:[46][1-9A-F]|[57][0-9A]))(?:00(?:[46][1-9A-F]|[57][0-9A])){3,}(?:0020)?>\n>> BDC[\s\S]*?EMC\n/, ''), '1'],
  ];
  for (const [nome, pag, fn, esperado] of casos) {
    const bytes = await muta(r, pag, fn).catch(e => { throw new Error(`${nome}: ${e.message}`); });
    const vs = await verifica(r, rec, 'classico', bytes);
    const f = falhas(vs).map(v => v.n);
    assert.ok(f.length > 0, `não bloqueou: ${nome}`);
    assert.ok(f.includes(esperado), `${nome}: falhou em ${f.join(',')}, esperava ${esperado}`);
  }
});

test('texto do catálogo alterado (hash) é bloqueado', async () => {
  const rec2 = structuredClone(rec);
  const v = rec2.catalogo.noivos.versoes.find(v => v.idioma === 'pt')!;
  v.paragrafos[0] = v.paragrafos[0].replace('Eterno', 'Eterno!');
  const r = await geraPdf(projetoKit(), rec2);
  const vs = await verifica(r, rec2, 'classico');
  assert.ok(falhas(vs).some(v => v.n === '1'));
});

test('capas por dentro são bloqueadas (verificação 5)', async () => {
  const r = await geraPdf(projetoKit(), rec);
  const imp = structuredClone(r.imp);
  [imp.verso[0], imp.verso[3]] = [imp.verso[3], imp.verso[0]];
  const vs = await verifica({ ...r, imp }, rec, 'classico');
  assert.ok(falhas(vs).some(v => v.n === '5'));
});

test('mensagem para a gráfica: 400 unidades no formato grande = 200 folhas 33 × 66 + sobra', async () => {
  const r = await geraPdf(projetoKit({ formato: 'grande' }), rec);
  assert.equal(r.medidas.folha?.id, 'longa');
  assert.equal(r.medidas.porFolha, 2);
  const fo = folhasNecessarias(r, { quantidade: 400 })!;
  assert.equal(fo.base, 200);
  const msg = mensagemGrafica(r, { quantidade: 400 });
  assert.match(msg, /200 folhas \+ 10 de sobra = 210 folhas/);
  assert.match(msg, /49 × 13 cm/);
  for (const fmt of FORMATOS.filter(f => !f.produto)) {
    const m = mensagemGrafica(await geraPdf(projetoKit({ formato: fmt.id }), rec), { quantidade: 100 });
    assert.match(m, /6 dobras/);
  }
});

// PNG RGB simples (gradiente), feito aqui para não depender de arquivo
import { deflateSync } from 'node:zlib';
function pngTeste(w: number, h: number): Uint8Array {
  const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (b: Buffer) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (t: string, d: Buffer) => { const len = Buffer.alloc(4); len.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = y * (w * 3 + 1) + 1 + x * 3; raw[o] = 230; raw[o + 1] = 200 + (x * 40 / w | 0); raw[o + 2] = 210; }
  return new Uint8Array(Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}

test('imagem de fundo (cada painel e sanfona inteira): passa nas verificações e avisa resolução baixa', async () => {
  for (const modo of ['painel', 'inteira'] as const) {
    const r = await geraPdf({ ...projetoKit(), imagemFundo: { bytes: pngTeste(120, 240), tipo: 'png', modo } }, rec);
    writeFileSync(`${OUT}fundo_${modo}.pdf`, r.bytes);
    assert.deepEqual(falhas(await verifica(r, rec, 'classico')), []);
    assert.ok(r.avisos.some(a => a.includes('pouca resolução')), modo);
  }
});

// --- brit milá: livreto (folha dobrada ao meio) e cartão ---
const projetoBrit = (formato: string, idiomas = ['pt', 'he']) => ({
  ...projetoKit(), rezas: ['tehilim-6', 'reza-choro'], idiomas, formato, montagem: 'A' as const,
  capa: { evento: 'Brit milá', nomes: 'Baby Kattan', data: '09.09.2026', monograma: { tipo: 'iniciais' as const, texto: ' ' } },
});
for (const formato of ['livreto', 'cartao']) for (const idiomas of [['pt', 'he'], ['he'], ['pt']]) {
  test(`brit, ${formato}, ${idiomas.join('+')}: passa nas verificações`, async () => {
    const p = projetoBrit(formato, idiomas);
    const r = await geraPdf(p, rec);
    writeFileSync(`${OUT}brit_${formato}_${idiomas.join('')}.pdf`, r.bytes);
    assert.deepEqual(falhas(await verifica(r, rec, p.tema)), []);
    assert.equal(r.imp.N, formato === 'livreto' ? 2 : 1);
    const msg = mensagemGrafica(r, { quantidade: 50 });
    assert.match(msg, formato === 'livreto' ? /livreto/ : /cartão/);
  });
}
test('livreto: capa na metade direita da face de fora, p2 e p3 por dentro', async () => {
  const r = await geraPdf(projetoBrit('livreto'), rec);
  assert.equal(r.imp.frente[1].tipo, 'capa-nomes');
  const f0 = r.imp.frente[0], v0 = r.imp.verso[0], v1 = r.imp.verso[1];
  assert.ok(v0.tipo === 'reza' && v0.reza === 'tehilim-6' && v0.idioma === 'he');
  assert.ok(v1.tipo === 'reza' && v1.reza === 'tehilim-6' && v1.idioma === 'pt');
  assert.ok(f0.tipo === 'reza' && f0.reza === 'reza-choro' && f0.mais?.[0].idioma === 'pt');
});

// --- convite como base: tira o texto, mantém os desenhos, texto da reza dentro da área livre ---
import { apagaTexto, baseDoConvite, candidatosCapa, recorta, type Imagem } from '../src/convite.ts';
function pngRGBA(im: Imagem): Uint8Array {
  const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (b: Buffer) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (t: string, d: Buffer) => { const len = Buffer.alloc(4); len.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(im.w, 0); ihdr.writeUInt32BE(im.h, 4); ihdr[8] = 8; ihdr[9] = 6;
  const raw = Buffer.alloc((im.w * 4 + 1) * im.h);
  for (let y = 0; y < im.h; y++) Buffer.from(im.data.buffer, im.data.byteOffset + y * im.w * 4, im.w * 4).copy(raw, y * (im.w * 4 + 1) + 1);
  return new Uint8Array(Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}
function conviteTeste(): Imagem {
  const w = 600, h = 600, data = new Uint8ClampedArray(w * h * 4);
  const pinta = (x0: number, y0: number, x1: number, y1: number, c: number[]) => {
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * w + x) * 4; data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2]; data[i + 3] = 255; }
  };
  pinta(0, 0, w, h, [245, 241, 232]);
  // "flores" nos quatro cantos, encostando na borda
  for (const [x, y] of [[0, 0], [480, 0], [0, 480], [480, 480]]) pinta(x, y, x + 120, y + 120, [150, 170, 220]);
  // três linhas de "letras" no meio (a do meio maior: o nome)
  const linha = (y: number, alt: number) => { for (let x = 170; x < 430; x += alt * 0.9) pinta(Math.round(x), y, Math.round(x + alt * 0.5), y + alt, [110, 97, 83]); };
  linha(200, 12); linha(270, 36); linha(360, 12);
  return { w, h, data };
}
test('convite: tira o texto, mantém os desenhos e põe a reza dentro da área livre', async () => {
  const im = conviteTeste();
  const a = apagaTexto(im);
  assert.ok(a.textoAchado >= 3, `linhas achadas: ${a.textoAchado}`);
  const px = (x: number, y: number) => Array.from(a.limpa.data.slice((y * im.w + x) * 4, (y * im.w + x) * 4 + 3));
  for (const [x, y] of [[200, 205], [300, 285], [400, 365]]) assert.ok(px(x, y).every((v, k) => Math.abs(v - [245, 241, 232][k]) < 8), `texto ficou em ${x},${y}: ${px(x, y)}`);
  assert.deepEqual(px(30, 30), [150, 170, 220]); // flor do canto continua
  assert.equal(a.papel.slice(0, 2), '#f'); assert.ok(a.corTexto);
  const cand = candidatosCapa(im, a);
  const nome = cand.find(c => c.tipo === 'nome')!;
  assert.ok(nome && nome.caixa.y0 < 270 / 600 && nome.caixa.y1 > 306 / 600, JSON.stringify(cand));
  const { imagem, area } = baseDoConvite(a.limpa, 70, 100, 3, 8);
  assert.equal(imagem.w, 76 * 8); assert.equal(imagem.h, 106 * 8);
  assert.ok(area.x0 > 0.1 || area.y0 > 0.1, JSON.stringify(area)); // fugiu das flores
  const p = { ...projetoBrit('livreto'), imagemFundo: { bytes: pngRGBA(imagem), tipo: 'png' as const, modo: 'painel' as const, areaTexto: area } };
  p.capa = { ...p.capa, imagemNome: pngRGBA(recorta(im, nome.caixa)) };
  const r = await geraPdf(p, rec);
  writeFileSync(`${OUT}convite_livreto.pdf`, r.bytes);
  assert.deepEqual(falhas(await verifica(r, rec, p.tema)), []);
});
