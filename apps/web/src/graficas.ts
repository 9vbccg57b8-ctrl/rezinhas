// Gráficas para o orçamento, informadas pela Tally em 16/12/2026 (prints do WhatsApp).
// A ordem é a da Tally: a AlphaGraphics vai primeiro como "mais utilizada" (nunca escrever "recomendada").
// Só dados comerciais públicos (nome, WhatsApp da empresa, atendente). Nada de dados de clientes.
export interface Grafica {
  id: string;
  nome: string;
  /** Só dígitos, com DDI, para wa.me. */
  whatsapp: string;
  /** Número como a pessoa lê. */
  telefone: string;
  /** Primeiro nome de quem atende, para a saudação. */
  atendente?: string;
  local?: string;
  /** Eventos em que esta gráfica vem primeiro, com o selo "Mais utilizada" (pedido da Tally, 16/12/2026). */
  maisUsadaEm?: string[];
}

export const GRAFICAS: Grafica[] = [
  { id: 'alphagraphics-jardins', nome: 'AlphaGraphics Jardins', whatsapp: '551131460640', telefone: '(11) 3146-0640', atendente: 'Mayara', local: 'Jardins, São Paulo', maisUsadaEm: ['brit-mila'] },
  { id: 'pr-artes-graficas', nome: 'PR Artes Gráficas', whatsapp: '5511983520479', telefone: '(11) 98352-0479', atendente: 'Roberto', local: 'São Paulo', maisUsadaEm: ['casamento'] },
  { id: 'inprima-reboucas', nome: 'InPrima Rebouças', whatsapp: '5511956938672', telefone: '(11) 95693-8672', atendente: 'Samantha', local: 'Av. Rebouças, 2885, São Paulo' },
  { id: 'grafica-2954-6364', nome: 'Gráfica (11) 2954-6364', whatsapp: '551129546364', telefone: '(11) 2954-6364', local: 'São Paulo' },
];

export const SELO = 'Mais utilizada';

/** Lista na ordem do evento: a mais utilizada nele vem primeiro. */
export function graficasDo(evento: string): Grafica[] {
  const primeiro = GRAFICAS.filter(g => g.maisUsadaEm?.includes(evento));
  return [...primeiro, ...GRAFICAS.filter(g => !primeiro.includes(g))];
}

export const PRAZO = 'Prazo até 3 dias úteis';
export const AVISO_GRAFICAS = 'Não é uma recomendação. Sugerimos pedir uma impressão de teste antes de imprimir as demais.';

/** Estimativa da Tally (16/12/2026): cerca de R$ 3,00 por unidade até 75 unidades e R$ 2,70 acima disso. */
export function estimativa(qtd: number): { unidade: number; total: number } {
  const unidade = qtd > 75 ? 2.7 : 3;
  return { unidade, total: Math.round(unidade * qtd * 100) / 100 };
}

export const reais = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
