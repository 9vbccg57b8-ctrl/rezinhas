// Verificações 1–3 (e 6 parcial) do Plano 360º sobre um PDF de sanfona.
// Extrai o texto de cada painel com pdf.js, por coordenadas, e compara com
// o texto-fonte. Normalização permitida: só espaços/quebras, ordem canônica
// dos sinais (NFD dos dois lados) e remoção do word joiner U+2060, que é
// inserido pela diagramação.
// Uso: node common/verify.mjs arquivo.pdf [larguraPainelMm=70] [mutacao]
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const he = JSON.parse(readFileSync(join(root, 'input/rezas_hebraico.json'), 'utf8'));
const pt = JSON.parse(readFileSync(join(root, 'input/rezas_portugues.json'), 'utf8'));
const ordem = ['noivos', 'saude', 'segula', 'sustento', 'filhos', 'esposo'];

export const norm = s => s.normalize('NFD').replace(/⁠/g, '').replace(/\s+/g, ' ').trim();
const mm = v => v * 72 / 25.4;

export async function extrairPaineis(pdfBytes, larguraMm = 70, offsetMm = 0) {
  const doc = await getDocument({ data: new Uint8Array(pdfBytes), useSystemFonts: false, disableFontFace: true }).promise;
  const paginas = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const tc = await page.getTextContent({ disableNormalization: true });
    const paineis = {};
    for (const it of tc.items) {
      if (!it.str) continue;
      const x = it.transform[4], y = it.transform[5];
      const cx = x + (it.width || 0) / 2 - mm(offsetMm);
      const idx = Math.floor(cx / mm(larguraMm));
      (paineis[idx] ??= []).push({ x, y: Math.round(y * 2) / 2, w: it.width, str: it.str, dir: it.dir });
    }
    const out = {};
    for (const [idx, items] of Object.entries(paineis)) {
      const linhas = new Map();
      for (const it of items) {
        // agrupa itens da mesma linha (tolerância de 1,5 pt)
        let key = [...linhas.keys()].find(k => Math.abs(k - it.y) < 1.5);
        if (key === undefined) { key = it.y; linhas.set(key, []); }
        linhas.get(key).push(it);
      }
      const ys = [...linhas.keys()].sort((a, b) => b - a);
      out[idx] = ys.map(y => {
        const its = linhas.get(y);
        const rtl = its.some(i => /[֐-׿]/.test(i.str));
        its.sort((a, b) => rtl ? b.x - a.x : a.x - b.x);
        return its.map(i => i.str).join('');
      });
    }
    paginas.push(out);
  }
  return paginas;
}

function contagem(s) { const m = new Map(); for (const ch of s) if (ch !== ' ') m.set(ch, (m.get(ch) || 0) + 1); return m; }

export function conferePainel(linhas, esperado) {
  const erros = [];
  const nl = linhas.map(norm).filter(Boolean);
  const got = nl.join(' ');
  const exp = norm(esperado);
  // 1. texto idêntico
  if (got !== exp) {
    let i = 0; while (i < got.length && got[i] === exp[i]) i++;
    erros.push(`1-texto: difere na posição ${i}: extraído «${got.slice(Math.max(0, i - 20), i + 20)}» × fonte «${exp.slice(Math.max(0, i - 20), i + 20)}»`);
  }
  // 2. conjunto de caracteres
  const a = contagem(got), b = contagem(exp);
  const dif = [];
  for (const k of new Set([...a.keys(), ...b.keys()])) if ((a.get(k) || 0) !== (b.get(k) || 0))
    dif.push(`U+${k.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}:${a.get(k) || 0}/${b.get(k) || 0}`);
  if (dif.length) erros.push('2-caracteres (extraído/fonte): ' + dif.join(' '));
  // 3. todo fim de linha coincide com fim de palavra do texto-fonte
  const palavrasFonte = new Set(exp.split(' '));
  let partidas = 0;
  for (const l of nl) {
    const ws = l.split(' ');
    if (!palavrasFonte.has(ws[0]) || !palavrasFonte.has(ws[ws.length - 1])) partidas++;
  }
  if (partidas) erros.push(`3-palavra partida: ${partidas} linha(s) começam ou terminam fora de palavra`);
  return { ok: erros.length === 0, erros, linhas: nl.length };
}

// Esperado para a sanfona do spike: página 1 = PT, página 2 = HE, painéis 1..6.
export function esperadoSpike() {
  const r = [];
  ordem.forEach((id, j) => {
    r.push({ pagina: 0, painel: j + 1, id, lang: 'pt', texto: [pt[id].title, ...pt[id].paras].join(' ') });
    r.push({ pagina: 1, painel: j + 1, id, lang: 'he', texto: [he[id].title, ...he[id].paras].join(' ') });
  });
  return r;
}

export async function verificaSpike(pdfBytes, larguraMm = 70, offsetMm = 0) {
  const pags = await extrairPaineis(pdfBytes, larguraMm, offsetMm);
  return esperadoSpike().map(e => ({ ...e, ...conferePainel(pags[e.pagina]?.[e.painel] ?? [], e.texto) }));
}

if (process.argv[1] && process.argv[1].endsWith('verify.mjs')) {
  const f = process.argv[2];
  const res = await verificaSpike(readFileSync(f), Number(process.argv[3] || 70), Number(process.argv[4] || 0));
  let ok = true;
  for (const r of res) {
    console.log(`${r.ok ? 'OK ' : 'ERRO'} ${r.lang} ${r.id.padEnd(9)} ${r.linhas} linhas ${r.erros.join(' | ')}`);
    ok &&= r.ok;
  }
  console.log(ok ? 'TODAS AS VERIFICAÇÕES PASSARAM' : 'FALHOU');
  process.exit(ok ? 0 : 1);
}
