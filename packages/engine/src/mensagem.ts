// C7 — Mensagem pronta para mandar à gráfica pelo WhatsApp.
import type { Resultado } from './pdf.ts';

const cm = (mm: number) => (mm / 10).toLocaleString('pt-BR', { maximumFractionDigits: 1 });

export interface PedidoGrafica { quantidade: number; sobraPct?: number }

export function folhasNecessarias(r: Resultado, q: PedidoGrafica) {
  if (!r.medidas.folha || r.medidas.porFolha < 1) return null;
  const base = Math.ceil(q.quantidade / r.medidas.porFolha);
  const sobra = Math.ceil(base * (q.sobraPct ?? 5) / 100);
  return { base, sobra, total: base + sobra };
}

export function mensagemGrafica(r: Resultado, q: PedidoGrafica): string {
  const m = r.medidas, N = r.imp.N, f = r.formato;
  const folhas = folhasNecessarias(r, q);
  const produto = r.imp.produto ?? 'sanfona';
  const folhaTxt = m.folha
    ? `• Cabem ${m.porFolha} por folha ${m.folha.rotulo}. Para ${q.quantidade} unidades: ${folhas!.base} folhas + ${folhas!.sobra} de sobra = ${folhas!.total} folhas`
    : `• A peça aberta tem ${cm(m.comSangriaL)} cm com sangria e não cabe nas folhas comuns (até 66 cm). Vocês têm folha maior?`;
  const fim = ['', 'Antes da tiragem, peço por favor uma prova impressa' + (produto === 'cartao' ? '.' : ' e dobrada.'), 'Se a impressão for digital e houver fundo claro, me avisem se pode ficar granulado.', '', 'Qual o valor e o prazo? Obrigado!'];
  if (produto !== 'sanfona') {
    const livreto = produto === 'livreto';
    return [
      `Olá! Gostaria de um orçamento para imprimir ${livreto ? 'um livreto de rezas (folha dobrada ao meio, 4 páginas)' : 'um cartão de rezas, frente e verso'}.`,
      '',
      `• Quantidade: ${q.quantidade} unidades`,
      livreto ? `• Fechado: ${cm(f.painelL)} × ${cm(f.painelA)} cm · aberto: ${cm(m.abertaL)} × ${cm(m.abertaA)} cm` : `• Tamanho: ${cm(f.painelL)} × ${cm(f.painelA)} cm`,
      `• Arquivo com sangria de ${f.sangria} mm (${cm(m.comSangriaL)} × ${cm(m.comSangriaA)} cm) e marcas de corte${livreto ? ' e de dobra' : ''}`,
      '• Impressão frente e verso, 4 cores. O verso vira como página de livro (pela lateral).',
      ...(livreto ? ['• Vinco na dobra do meio, antes de dobrar', '• Dobra: a capa fica na metade direita da página 1 do arquivo; dobrar ao meio com a capa por fora.'] : []),
      '• Papel: sugestão de 180 a 250 g fosco (aceito a sua indicação)',
      folhaTxt,
      ...fim,
    ].join('\n');
  }
  const linhas = [
    'Olá! Gostaria de um orçamento para imprimir uma sanfona de rezas.',
    '',
    `• Quantidade: ${q.quantidade} unidades`,
    `• Fechada: ${cm(f.painelL)} × ${cm(f.painelA)} cm`,
    `• Aberta: ${cm(m.abertaL)} × ${cm(m.abertaA)} cm (${N} painéis, ${N - 1} dobras em sanfona/zigue-zague)`,
    `• Arquivo com sangria de ${f.sangria} mm (${cm(m.comSangriaL)} × ${cm(m.comSangriaA)} cm), marcas de corte e marcas de dobra`,
    '• Impressão frente e verso, 4 cores. O verso vira como página de livro (pela lateral).',
    '• Vinco em todas as dobras, antes de dobrar',
    '• Papel: sugestão de 180 a 250 g fosco (aceito a sua indicação)',
    folhaTxt,
    `• Dobra: o primeiro painel da frente (monograma) e o primeiro painel do verso (nomes) ficam por fora quando fechada. Dobrar em zigue-zague a partir do monograma.`,
    '',
    'Antes da tiragem, peço por favor uma prova impressa e dobrada.',
    'Se a impressão for digital e houver fundo claro, me avisem se pode ficar granulado.',
    '',
    'Qual o valor e o prazo? Obrigado!',
  ];
  return linhas.filter((l, i, a) => !(l === '' && a[i - 1] === '')).join('\n');
}
