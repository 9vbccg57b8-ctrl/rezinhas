// Gráficas para o orçamento. PROVISÓRIO: nomes e números ainda não existem (pendência aberta).
// Valor médio e prazo informados pela Tally em 16/12/2026.
export interface Grafica { id: string; nome: string; whatsapp: string | null; preco: string; prazo: string }
export const GRAFICAS: Grafica[] = [1, 2, 3].map(n => ({
  id: 'grafica-' + n, nome: `Gráfica ${n}`, whatsapp: null,
  preco: 'Valor médio R$ 3,00 por unidade', prazo: 'Prazo até 3 dias úteis',
}));
