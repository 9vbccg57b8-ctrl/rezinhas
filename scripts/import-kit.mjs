// B2 — Importa as rezas do kit para content/rezas/*.json sem tocar no texto.
// Copia os parágrafos como estão (sem normalizar Unicode), grava o hash e
// confere, relendo o arquivo gravado, ponto de código por ponto de código.
// Os metadados vêm do relatorio_sanfonas.md do kit (15/12/2026).
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { hashTexto, Reza } from './schema.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const orig = f => join(root, 'content', 'fontes-originais', f);
const ler = f => { const b = readFileSync(orig(f)); return { json: JSON.parse(b.toString('utf8')), md5: createHash('md5').update(b).digest('hex') }; };
const HE = ler('rezas_hebraico.json'), PT = ler('rezas_portugues.json'), ES = ler('rezas_espanhol_vivian_max.json');

const ORDEM = ['noivos', 'saude', 'segula', 'sustento', 'filhos', 'esposo'];
const DA_TALLY = ['esposo', 'filhos', 'sustento', 'segula'];
const LIC_TRAD = 'tradução da Tally ou autorizada por ela (Plano 360º, Decisões já tomadas)';

function versao(idioma, id, src, extra) {
  const r = src.json[id];
  const v = {
    idioma, costume: 'geral', titulo: r.title, paragrafos: [...r.paras],
    revisor: null, dataRevisao: null, status: 'rascunho', nomeDivino: 'como está no original', avisos: [],
    ...extra,
  };
  v.sha256 = hashTexto(v.titulo, v.paragrafos);
  return v;
}

const rezas = ORDEM.map((id, i) => {
  const he = DA_TALLY.includes(id)
    ? { fonteDoTexto: `PDF da Tally (sanfona_rezas_taly_final_1.pdf e _2.pdf), extraído no chat do kit; rezas_hebraico.json MD5 ${HE.md5}`, tradutor: null, licenca: 'texto litúrgico; arquivo fornecido pela Tally', avisos: ['No chat do kit foram juntadas palavras partidas, a partícula "et" com hífen e a abreviação do nome divino ficaram sem espaço depois, dois sinais reposicionados como impressos e parênteses na ordem lógica, a pedido da Tally. Livro de origem não encontrado.'] }
    : { fonteDoTexto: `digitado a partir de fotos dos cartões enviadas pela Tally (chat do kit); rezas_hebraico.json MD5 ${HE.md5}`, tradutor: null, licenca: 'texto litúrgico; cartões fornecidos pela Tally', avisos: ['Digitado a partir de foto: precisa da revisão da Tally (pendência aberta).'] };
  const pt = DA_TALLY.includes(id)
    ? { fonteDoTexto: `PDF da Tally (sanfona_rezas_taly_final), extraído com pdftotext; rezas_portugues.json MD5 ${PT.md5}`, tradutor: 'não registrado', licenca: LIC_TRAD, avisos: ['Erros do original mantidos (ex.: "conhcer", "coroados , aprovados").'] }
    : { fonteDoTexto: `digitado a partir de fotos dos cartões, mantendo a grafia do cartão; rezas_portugues.json MD5 ${PT.md5}`, tradutor: 'não registrado', licenca: LIC_TRAD, avisos: ['Digitado a partir de foto.'] };
  const avisosES = {
    noivos: ['Texto de d4a3f3ac-attachment.txt ("Plegaria del público por los novios"); "D\'os" trocado por "Dios" no chat do kit; correções "vida"→"vid", "Tu"→"Tú", "alegria"→"alegría".'],
    saude: [],
    segula: ['Título corrigido no chat do kit: "Segula Para El Exito"→"Segulá Para El Éxito".'],
    sustento: ['O último parágrafo ("Y ustedes, almas santas y puras...") foi traduzido do hebraico por IA no chat do kit: precisa de revisão.', 'Correções ortográficas feitas no chat do kit (ver relatório B4).'],
    filhos: ['O 2º e o 3º parágrafos foram traduzidos do hebraico por IA no chat do kit: precisam de revisão.'],
    esposo: ['Versão livre do Word, não literal.', 'Correções ortográficas feitas no chat do kit (ver relatório B4).'],
  }[id];
  const es = { fonteDoTexto: `Rezos_Para_La_Boda_-_Final.docx (Vivian & Max), com quebras de linha juntadas; rezas_espanhol_vivian_max.json MD5 ${ES.md5}`, tradutor: 'não registrado', licenca: LIC_TRAD, avisos: ['Sem revisor de espanhol (pendência aberta).', ...avisosES] };
  return {
    id,
    nome: { pt: PT.json[id].title, es: ES.json[id].title },
    eventos: ['casamento'],
    ordemSugerida: i + 1,
    origem: null,
    observacoes: [],
    versoes: [versao('he', id, HE, he), versao('pt', id, PT, pt), versao('es', id, ES, es)],
  };
});

// grava, relê e compara ponto de código por ponto de código
const cps = s => [...s].map(c => c.codePointAt(0));
const igual = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
const linhas = ['# Relatório de importação (B2)', '', `Gerado por scripts/import-kit.mjs. Originais em content/fontes-originais/ (MD5: he ${HE.md5}, pt ${PT.md5}, es ${ES.md5}).`, '', '| Reza | Idioma | Parágrafos | Pontos de código | Diferenças | SHA-256 |', '|---|---|---|---|---|---|'];
let dif = 0;
for (const r of rezas) {
  Reza.parse(r);
  const f = join(root, 'content', 'rezas', r.id + '.json');
  writeFileSync(f, JSON.stringify(r, null, 2) + '\n');
  const relido = JSON.parse(readFileSync(f, 'utf8'));
  for (const v of relido.versoes) {
    const src = { he: HE, pt: PT, es: ES }[v.idioma].json[r.id];
    const a = [v.titulo, ...v.paragrafos].map(cps), b = [src.title, ...src.paras].map(cps);
    const d = a.length !== b.length ? 1 : a.filter((x, i) => !igual(x, b[i])).length;
    dif += d;
    linhas.push(`| ${r.id} | ${v.idioma} | ${v.paragrafos.length} | ${a.flat().length} | ${d} | \`${v.sha256.slice(0, 16)}…\` |`);
  }
}
linhas.push('', dif === 0 ? '**Resultado: diferença zero em todos os textos.**' : `**Resultado: ${dif} diferença(s). Importação recusada.**`);
writeFileSync(join(root, 'content', 'relatorio_importacao.md'), linhas.join('\n') + '\n');
console.log(linhas.at(-1));
process.exit(dif ? 1 : 0);
