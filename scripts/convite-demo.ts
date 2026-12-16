// Demonstração: gera o livreto de brit a partir de um convite (imagem), como o site faz.
// Uso: node --experimental-strip-types scripts/convite-demo.ts convite.jpg saida.pdf [formato]
import { writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { deflateSync } from 'node:zlib';
import { aparaBordas, apagaTexto, baseDoConvite, candidatosCapa, corLegivel, recorta, type Imagem } from '../packages/engine/src/convite.ts';
import { geraPdf, verifica, formato as fmtDe } from '../packages/engine/src/index.ts';
import { recursos } from '../packages/engine/test/recursos.ts';

const [arq, saida, formato = 'livreto'] = process.argv.slice(2);
const [w, h] = execFileSync('identify', ['-format', '%w %h', arq]).toString().split(' ').map(Number);
const im: Imagem = aparaBordas({ w, h, data: new Uint8ClampedArray(execFileSync('convert', [arq, '-alpha', 'on', 'rgba:-'], { maxBuffer: 1 << 28 })) });
function png(im: Imagem) {
  const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (b: Buffer) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (t: string, d: Buffer) => { const len = Buffer.alloc(4); len.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(im.w, 0); ihdr.writeUInt32BE(im.h, 4); ihdr[8] = 8; ihdr[9] = 6;
  const raw = Buffer.alloc((im.w * 4 + 1) * im.h);
  for (let y = 0; y < im.h; y++) Buffer.from(im.data.buffer, im.data.byteOffset + y * im.w * 4, im.w * 4).copy(raw, y * (im.w * 4 + 1) + 1);
  return new Uint8Array(Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}
const a = apagaTexto(im);
const cand = candidatosCapa(im, a);
const f = fmtDe(formato);
const { imagem, area } = baseDoConvite(a.limpa, f.painelL, f.painelA, f.sangria, 12);
const nome = cand.find(c => c.tipo === 'nome');
const rec = recursos();
const p: any = {
  rezas: process.env.REZAS ? process.env.REZAS.split(',') : ['tehilim-6', 'reza-choro'], idiomas: ['pt', 'he'], montagem: 'A', formato, tema: 'classico',
  cores: { texto: corLegivel(a.corTexto ?? '#6e6153', a.papel, 9), destaque: a.corTexto ?? '#6e6153', fundo: null },
  capa: { evento: 'Brit milá', nomes: 'Baby Kattan', data: '', monograma: { tipo: 'iniciais', texto: ' ' }, imagemNome: nome ? png(recorta(im, nome.caixa)) : undefined },
  imagemFundo: { bytes: png(imagem), tipo: 'png', modo: 'painel', areaTexto: area },
  fontes: { hebraico: 'Liberation Serif', corpo: 'Poppins', titulo: 'Poppins', capa: 'Poppins' },
};
const r = await geraPdf(p, rec);
writeFileSync(saida, r.bytes);
const v = await verifica(r, rec, 'classico');
console.log(JSON.stringify({ papel: a.papel, letra: a.corTexto, linhasApagadas: a.textoAchado, area, candidatos: cand.map(c => c.tipo), avisos: r.avisos, verificacao: v.filter((x: any) => !x.ok).map((x: any) => x.titulo + x.detalhes.slice(0,2)), tamanhos: r.faces.filter((g: any) => g.size).map((g: any) => g.face.reza + ':' + g.face.idioma + ':' + g.size) }));
