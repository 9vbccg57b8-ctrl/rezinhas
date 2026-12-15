// C2 — Simulador de dobra da sanfona (zigue-zague).
//
// Convenções:
// - Os painéis são numerados 0..N-1 da esquerda para a direita, olhando a FRENTE.
// - O verso é impresso virando a folha como página de livro (giro no eixo
//   vertical). Por isso a face do verso na posição j (contada da esquerda,
//   olhando o verso) fica atrás do painel N-1-j da frente.
// - Fechada, a sanfona vira uma pilha: painel 0 em cima, painel N-1 embaixo,
//   com orientações alternadas (o painel k mostra a frente para cima quando k
//   tem a mesma paridade do painel 0).

export type Lado = 'frente' | 'verso';
export interface FaceRef { lado: Lado; pos: number } // pos: posição na página impressa, da esquerda

/** Face do verso que fica atrás do painel `painel` da frente. */
export const atras = (N: number, painel: number): number => N - 1 - painel;

export interface Fechada {
  /** Face que fica para cima (a capa que se vê primeiro). */
  topo: FaceRef;
  /** Face que fica para baixo (a outra capa). */
  fundo: FaceRef;
}

/**
 * Faces externas da sanfona fechada.
 * @param comecaPelaFrente true se o painel 0 mostra a frente para cima.
 */
export function fechada(N: number, comecaPelaFrente = true): Fechada {
  if (!Number.isInteger(N) || N < 2) throw new Error('N precisa ser inteiro ≥ 2');
  const frenteParaCima = (k: number) => (k % 2 === 0) === comecaPelaFrente;
  const topo: FaceRef = frenteParaCima(0) ? { lado: 'frente', pos: 0 } : { lado: 'verso', pos: atras(N, 0) };
  const ult = N - 1;
  // o lado de baixo do último painel é o oposto do que está para cima
  const fundo: FaceRef = frenteParaCima(ult) ? { lado: 'verso', pos: atras(N, ult) } : { lado: 'frente', pos: ult };
  return { topo, fundo };
}

/**
 * Ordem de leitura de cada lado quando a pessoa abre a sanfona a partir da
 * capa: é a ordem impressa, da esquerda para a direita, começando na capa.
 * Se a capa estiver na ponta direita da página, a leitura vai da direita
 * para a esquerda.
 */
export function ordemLeitura(N: number, capa: FaceRef): FaceRef[] {
  const idx = [...Array(N).keys()];
  if (capa.pos === 0) return idx.map(pos => ({ lado: capa.lado, pos }));
  if (capa.pos === N - 1) return idx.reverse().map(pos => ({ lado: capa.lado, pos }));
  throw new Error('a capa precisa estar numa ponta da página');
}
