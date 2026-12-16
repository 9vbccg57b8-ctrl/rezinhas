// C1 — Imposição: quem fica em cada painel da frente e do verso.
// Função pura: recebe as rezas e idiomas escolhidos e devolve as faces.
import { atras, fechada, type FaceRef } from './dobra.ts';

export type Face =
  | { tipo: 'capa-monograma' }
  | { tipo: 'capa-nomes' }
  | { tipo: 'reza'; reza: string; idioma: string; mais?: Array<{ reza: string; idioma: string }> }
  | { tipo: 'ornamento' };

export type Montagem = 'A' | 'B';

export interface PedidoImposicao {
  rezas: string[];            // ids, na ordem escolhida
  idiomas: string[];          // 1 ou 2 idiomas, ex.: ['pt', 'he']
  montagem: Montagem;
}

export interface Imposicao {
  N: number;                  // painéis por lado
  frente: Face[];             // da esquerda para a direita, olhando a frente
  verso: Face[];              // da esquerda para a direita, olhando o verso
  avisos: string[];
  produto?: 'sanfona' | 'livreto' | 'cartao';
}

const orn = (): Face => ({ tipo: 'ornamento' });

/**
 * Montagem A (capas por fora, a validada no kit): frente = capa monograma +
 * rezas no 1º idioma; verso = capa com nomes + rezas no 2º idioma. Com um
 * idioma só, as rezas continuam na frente e depois no verso. N precisa ser
 * ímpar para as duas capas ficarem por fora; se não for, entra um painel de
 * ornamento no fim.
 *
 * Montagem B (reza atrás da tradução): cada reza no 2º idioma fica atrás da
 * mesma reza no 1º idioma. As capas vão para as faces externas calculadas
 * pelo simulador de dobra, o que custa pelo menos 1 painel a mais.
 */
export function impoe(p: PedidoImposicao): Imposicao {
  if (!p.rezas.length) throw new Error('escolha pelo menos uma reza');
  if (p.idiomas.length < 1 || p.idiomas.length > 2) throw new Error('1 ou 2 idiomas');
  if (new Set(p.rezas).size !== p.rezas.length) throw new Error('reza repetida');
  const avisos: string[] = [];
  const faces = (idioma: string): Face[] => p.rezas.map(reza => ({ tipo: 'reza', reza, idioma }));

  if (p.montagem === 'A') {
    let frente: Face[], verso: Face[];
    if (p.idiomas.length === 2) {
      frente = [{ tipo: 'capa-monograma' }, ...faces(p.idiomas[0])];
      verso = [{ tipo: 'capa-nomes' }, ...faces(p.idiomas[1])];
    } else {
      const todas = faces(p.idiomas[0]);
      const naFrente = Math.ceil((todas.length + 2) / 2) - 1;
      frente = [{ tipo: 'capa-monograma' }, ...todas.slice(0, naFrente)];
      verso = [{ tipo: 'capa-nomes' }, ...todas.slice(naFrente)];
    }
    let N = Math.max(frente.length, verso.length);
    if (N % 2 === 0) { N++; avisos.push('Entrou um painel de ornamento para as duas capas ficarem por fora.'); }
    while (frente.length < N) frente.push(orn());
    while (verso.length < N) verso.push(orn());
    return { N, frente, verso, avisos };
  }

  // Montagem B
  if (p.idiomas.length !== 2) throw new Error('a montagem B precisa de 2 idiomas');
  const n = p.rezas.length;
  let N = n + 2; // capa monograma + n rezas + 1 painel para a capa com nomes
  const f = fechada(N);
  const frente: Face[] = Array.from({ length: N }, orn);
  const verso: Face[] = Array.from({ length: N }, orn);
  const poe = (r: FaceRef, face: Face) => ((r.lado === 'frente' ? frente : verso)[r.pos] = face);
  frente[0] = { tipo: 'capa-monograma' };
  if (f.topo.lado !== 'frente' || f.topo.pos !== 0) throw new Error('simulador: topo inesperado');
  p.rezas.forEach((reza, i) => {
    frente[i + 1] = { tipo: 'reza', reza, idioma: p.idiomas[0] };
    verso[atras(N, i + 1)] = { tipo: 'reza', reza, idioma: p.idiomas[1] };
  });
  // a capa com nomes vai na outra face externa; ela tem de estar livre
  const alvo = (f.fundo.lado === 'frente' ? frente : verso)[f.fundo.pos];
  if (alvo.tipo !== 'ornamento') throw new Error('simulador: face externa ocupada');
  poe(f.fundo, { tipo: 'capa-nomes' });
  avisos.push(`A montagem B usa ${N} painéis em vez de ${montagemA_N(p)}.`);
  return { N, frente, verso, avisos };
}

function montagemA_N(p: PedidoImposicao): number {
  return impoe({ ...p, montagem: 'A' }).N;
}

type Item = { reza: string; idioma: string };
const pagina = (itens: Item[]): Face => itens.length
  ? { tipo: 'reza', reza: itens[0].reza, idioma: itens[0].idioma, ...(itens.length > 1 ? { mais: itens.slice(1) } : {}) }
  : orn();
const itensDe = (p: PedidoImposicao): Item[] => {
  // no livreto e no cartão o hebraico vem antes da tradução
  const idiomas = [...p.idiomas].sort((a, b) => (b === 'he' ? 1 : 0) - (a === 'he' ? 1 : 0));
  return p.rezas.flatMap(reza => idiomas.map(idioma => ({ reza, idioma })));
};

/**
 * Livreto: uma folha dobrada ao meio, 4 páginas (como os livretos do brit Kattan).
 * Face de fora: [p4 contracapa | p1 capa]; face de dentro: [p2 | p3].
 * p2 e p3 recebem um texto cada; o que sobrar vai junto na p4.
 */
export function impoeLivreto(p: PedidoImposicao): Imposicao {
  if (!p.rezas.length) throw new Error('escolha pelo menos uma reza');
  const itens = itensDe(p);
  const frente: Face[] = [pagina(itens.slice(2)), { tipo: 'capa-nomes' }];
  const verso: Face[] = [pagina(itens.slice(0, 1)), pagina(itens.slice(1, 2))];
  return { N: 2, frente, verso, avisos: [], produto: 'livreto' };
}

/** Cartão: um painel, frente e verso. Cada lado leva uma reza com todos os idiomas; com uma reza só, um idioma por lado. */
export function impoeCartao(p: PedidoImposicao): Imposicao {
  if (!p.rezas.length) throw new Error('escolha pelo menos uma reza');
  const itens = itensDe(p);
  let a: Item[], b: Item[];
  if (p.rezas.length === 1) { a = itens.slice(0, 1); b = itens.slice(1); }
  else { a = itens.filter(i => i.reza === p.rezas[0]); b = itens.filter(i => i.reza !== p.rezas[0]); }
  return { N: 1, frente: [pagina(a)], verso: [pagina(b)], avisos: [], produto: 'cartao' };
}

/** Confere, com o simulador, se as duas capas ficam por fora. */
export function capasPorFora(imp: Imposicao): boolean {
  if (imp.produto === 'cartao') return true;
  if (imp.produto === 'livreto') return imp.frente[imp.N - 1]?.tipo === 'capa-nomes';
  const f = fechada(imp.N);
  const face = (r: FaceRef) => (r.lado === 'frente' ? imp.frente : imp.verso)[r.pos];
  const tipos = [face(f.topo).tipo, face(f.fundo).tipo].sort();
  return tipos[0] === 'capa-monograma' && tipos[1] === 'capa-nomes';
}
