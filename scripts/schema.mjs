// B1 — Esquema do conteúdo (Plano 360º, Modelo de dados > Conteúdo).
// O hash trava o texto: qualquer caractere alterado faz a validação falhar.
import { z } from 'zod';
import { createHash } from 'node:crypto';

// Hash canônico de uma versão: SHA-256 do JSON de [titulo, ...paragrafos],
// sobre os pontos de código exatamente como estão (sem normalizar).
export const hashTexto = (titulo, paragrafos) =>
  createHash('sha256').update(JSON.stringify([titulo, ...paragrafos]), 'utf8').digest('hex');

export const Idioma = z.enum(['he', 'pt', 'es', 'en']);
export const Status = z.enum(['rascunho', 'revisado', 'publicado']);
export const Evento = z.enum(['casamento', 'brit-mila', 'bar-mitzva', 'bat-mitzva', 'outro']);

export const VersaoTexto = z.object({
  idioma: Idioma,
  costume: z.enum(['sefaradi', 'ashkenazi', 'geral']),
  titulo: z.string().min(1),
  paragrafos: z.array(z.string().min(1)).min(1),
  fonteDoTexto: z.string().min(1),          // de onde o texto foi copiado
  tradutor: z.string().nullable(),           // null no hebraico original
  licenca: z.string().min(1),
  revisor: z.string().nullable(),
  dataRevisao: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  status: Status,
  nomeDivino: z.string().min(1),             // convenção usada no texto, como está
  avisos: z.array(z.string()).default([]),   // ex.: "digitado a partir de foto"
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
}).strict().superRefine((v, ctx) => {
  if (hashTexto(v.titulo, v.paragrafos) !== v.sha256)
    ctx.addIssue({ code: 'custom', message: 'o hash não bate com o texto: algum caractere mudou' });
  if (v.status !== 'rascunho' && (!v.revisor || !v.dataRevisao))
    ctx.addIssue({ code: 'custom', message: 'status revisado/publicado exige revisor e data' });
});

export const Reza = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  nome: z.object({ pt: z.string(), es: z.string().optional(), en: z.string().optional() }),
  eventos: z.array(Evento).min(1),
  ordemSugerida: z.number().int().positive(),
  origem: z.string().nullable(),
  observacoes: z.array(z.string()).default([]),
  versoes: z.array(VersaoTexto).min(1),
}).strict().superRefine((r, ctx) => {
  const chaves = r.versoes.map(v => v.idioma + '/' + v.costume);
  if (new Set(chaves).size !== chaves.length) ctx.addIssue({ code: 'custom', message: 'versão repetida (idioma/costume)' });
});
