// Catálogo de molduras prontas, desenhadas aqui em vetor (desenho próprio, sem arte de terceiros):
// sai nítido em qualquer tamanho, aceita troca de cor e é o mesmo no PDF da gráfica e no convite.
//
// Linguagem visual (estudo de design de 16/12/2026, pedido da Tally: "leve, delicado, traço fino"):
// • traço de bico de pena: contorno de ~0,1 mm sobre uma aguada clara, como nos cadernos de botânica;
// • motivos pequenos (uma flor tem 3–6 mm) e muito papel em branco: o desenho ocupa só a borda;
// • poucas cores por moldura (verde + 1 ou 2 tons), sempre claras;
// • composição variada: canto assimétrico, raminho, coroa, meia-lua, arco, vinhas, friso, espalhado,
//   galho pendente, vinheta, filete, treliça, papel recortado, Jerusalém, buquê, bolinhas e estrelas.
// Unidade dos desenhos: milímetros. Dentro de desenhaMoldura a origem fica no canto de cima à
// esquerda do painel, com y para baixo.
import type { Pincel } from './desenho.ts';
import { hex, type RGB } from './temas.ts';
// sem importar texto.ts: ele carrega o HarfBuzz, que a tela de convites não usa
const MM = 72 / 25.4;

export type Categoria = 'flores' | 'folhas' | 'colorido' | 'neutro' | 'azul' | 'tradicao';
export type Composicao =
  | 'canto' | 'raminho' | 'coroa' | 'meialua' | 'arco' | 'vinhas' | 'friso' | 'espalhado' | 'pendente'
  | 'vinheta' | 'filete' | 'trelica' | 'recorte' | 'jerusalem' | 'buque' | 'pontos' | 'estrelas' | 'lateral';
export type Motivo =
  | 'rosa' | 'peonia' | 'anemona' | 'campo' | 'margarida' | 'hortensia' | 'lavanda' | 'mosquitinho'
  | 'eucalipto' | 'oliveira' | 'samambaia' | 'trigo' | 'roma' | 'limao' | 'folhinhas' | 'passaro' | 'nenhum';
/** aguada = aquarela em dois tons, sem contorno; bico = bico de pena (contorno finíssimo sobre cor clara);
 *  traco = só o contorno; silhueta = só a cor, chapada. */
export type Estilo = 'aguada' | 'bico' | 'traco' | 'silhueta';

export interface Paleta {
  /** Papel (null = branco, sem tinta: melhor na impressão digital). No 'arco' com cartão é a cor de fora do arco. */
  fundo: string | null;
  /** Cartão de dentro do arco (só no 'arco'). */
  cartao?: string;
  texto: string; destaque: string;
  folha: string; folha2: string;
  flor: string; flor2: string; flor3: string; miolo: string;
}

export interface Moldura {
  id: string; nome: string; categoria: Categoria; descricao: string;
  composicao: Composicao; motivo: Motivo; estilo: Estilo;
  paleta: Paleta;
}

export const CATEGORIAS: Array<{ id: Categoria; nome: string; descricao: string }> = [
  { id: 'flores', nome: 'Flores', descricao: 'Rosas, peônias, anêmonas e margaridas, em traço fino' },
  { id: 'folhas', nome: 'Folhas e verde', descricao: 'Eucalipto, oliveira, samambaia e raminhos' },
  { id: 'colorido', nome: 'Colorido', descricao: 'Mais cor, sem pesar' },
  { id: 'neutro', nome: 'Neutro', descricao: 'Bege, dourado e cinza, bem discreto' },
  { id: 'azul', nome: 'Azul', descricao: 'Flores azuis, passarinhos e estrelinhas, para o brit' },
  { id: 'tradicao', nome: 'Tradição', descricao: 'Romãs, oliveira, Jerusalém e papel recortado' },
];

const P = (p: Paleta) => p;
// paletas base
const VERDE = { folha: '#c5d3bf', folha2: '#8ea488' };
export const MOLDURAS: Moldura[] = [
  // ——— flores ———
  { id: 'rosas-blush', nome: 'Rosas', categoria: 'flores', descricao: 'Um ramo de rosinhas entrando pelo canto', composicao: 'canto', motivo: 'rosa', estilo: 'aguada',
    paleta: P({ fundo: null, texto: '#3b3433', destaque: '#b07a82', ...VERDE, flor: '#f1c7c9', flor2: '#f7dcdc', flor3: '#fbecea', miolo: '#c98f96' }) },
  { id: 'peonias', nome: 'Peônias', categoria: 'flores', descricao: 'Raminho pequeno de peônias no alto', composicao: 'raminho', motivo: 'peonia', estilo: 'aguada',
    paleta: P({ fundo: null, texto: '#3d3335', destaque: '#c06a7d', ...VERDE, flor: '#f3c9d1', flor2: '#f8dde2', flor3: '#fcefF1', miolo: '#d4909f' }) },
  { id: 'anemonas', nome: 'Anêmonas', categoria: 'flores', descricao: 'Anêmonas brancas de miolo escuro, em meia-lua', composicao: 'meialua', motivo: 'anemona', estilo: 'aguada',
    paleta: P({ fundo: null, texto: '#2c2a2b', destaque: '#55505a', folha: '#cdd6c8', folha2: '#93a08f', flor: '#fbfaf8', flor2: '#f1eef0', flor3: '#e6e1e8', miolo: '#3c3840' }) },
  { id: 'coroa-rosas', nome: 'Coroa de rosas', categoria: 'flores', descricao: 'Coroinha redonda de folhas e rosas no alto', composicao: 'coroa', motivo: 'rosa', estilo: 'aguada',
    paleta: P({ fundo: null, texto: '#3b3433', destaque: '#b07a82', ...VERDE, flor: '#efc2c4', flor2: '#f6dad8', flor3: '#fbeceb', miolo: '#c98f96' }) },
  { id: 'margaridas', nome: 'Margaridas', categoria: 'flores', descricao: 'Margaridinhas espalhadas pela borda', composicao: 'espalhado', motivo: 'margarida', estilo: 'aguada',
    paleta: P({ fundo: null, texto: '#33302b', destaque: '#a58a4f', ...VERDE, flor: '#ffffff', flor2: '#fdf8ee', flor3: '#f6efe0', miolo: '#ecc768' }) },
  { id: 'buque-campo', nome: 'Buquê do campo', categoria: 'flores', descricao: 'Buquê pequeno amarrado com laço, embaixo', composicao: 'buque', motivo: 'campo', estilo: 'aguada',
    paleta: P({ fundo: null, texto: '#33302b', destaque: '#b07a82', ...VERDE, flor: '#f2c4c8', flor2: '#f6e0b0', flor3: '#d8def2', miolo: '#e2b65c' }) },
  { id: 'pombinhos', nome: 'Pombinhos', categoria: 'flores', descricao: 'Dois passarinhos num raminho florido', composicao: 'raminho', motivo: 'passaro', estilo: 'aguada',
    paleta: P({ fundo: null, texto: '#3b3433', destaque: '#b07a82', ...VERDE, flor: '#f2d3d5', flor2: '#f8e5e5', flor3: '#fdf2f1', miolo: '#d8a657' }) },
  { id: 'arco-florido', nome: 'Arco florido', categoria: 'flores', descricao: 'Arco em linha fina com uma trepadeira subindo', composicao: 'arco', motivo: 'campo', estilo: 'aguada',
    paleta: P({ fundo: null, texto: '#3b3433', destaque: '#c49a9f', ...VERDE, flor: '#f1c7c9', flor2: '#f8e2c4', flor3: '#fbeceb', miolo: '#d7a95a' }) },

  // ——— folhas e verde ———
  { id: 'eucalipto', nome: 'Eucalipto', categoria: 'folhas', descricao: 'Ramo de eucalipto entrando pelo canto', composicao: 'canto', motivo: 'eucalipto', estilo: 'aguada',
    paleta: P({ fundo: null, texto: '#2f3a35', destaque: '#6f8f7d', folha: '#cddbd2', folha2: '#8fa99b', flor: '#8fa99b', flor2: '#cddbd2', flor3: '#e6eee9', miolo: '#8fa99b' }) },
  { id: 'oliveira', nome: 'Oliveira', categoria: 'folhas', descricao: 'Um ramo de oliveira subindo pela lateral', composicao: 'lateral', motivo: 'oliveira', estilo: 'aguada',
    paleta: P({ fundo: null, texto: '#33352a', destaque: '#7a7a4a', folha: '#cdd3b4', folha2: '#8f9a6b', flor: '#6f6a52', flor2: '#8a8668', flor3: '#b9b79c', miolo: '#6f6a52' }) },
  { id: 'samambaia', nome: 'Samambaia', categoria: 'folhas', descricao: 'Meia-lua de samambaia fininha embaixo', composicao: 'meialua', motivo: 'samambaia', estilo: 'aguada',
    paleta: P({ fundo: null, texto: '#263229', destaque: '#5f8a6a', folha: '#c3d6c0', folha2: '#7f9e83', flor: '#7f9e83', flor2: '#c3d6c0', flor3: '#e1ebdf', miolo: '#7f9e83' }) },
  { id: 'coroa-folhas', nome: 'Coroinha', categoria: 'folhas', descricao: 'Coroinha de folhas finas no alto', composicao: 'coroa', motivo: 'folhinhas', estilo: 'aguada',
    paleta: P({ fundo: null, texto: '#263229', destaque: '#4f7a5a', folha: '#c6d8c1', folha2: '#7c9c7f', flor: '#7c9c7f', flor2: '#c6d8c1', flor3: '#e2ece0', miolo: '#7c9c7f' }) },
  { id: 'friso-louro', nome: 'Friso de louro', categoria: 'folhas', descricao: 'Faixa fina de folhinhas em cima e embaixo', composicao: 'friso', motivo: 'folhinhas', estilo: 'aguada',
    paleta: P({ fundo: null, texto: '#263229', destaque: '#6f8f6a', folha: '#cbdac4', folha2: '#86a17f', flor: '#86a17f', flor2: '#cbdac4', flor3: '#e4ede0', miolo: '#86a17f' }) },
  { id: 'trelica-verde', nome: 'Treliça', categoria: 'folhas', descricao: 'Treliça fininha verde em volta, como de jardim', composicao: 'trelica', motivo: 'folhinhas', estilo: 'traco',
    paleta: P({ fundo: null, texto: '#263229', destaque: '#8fae86', folha: '#b9cfb2', folha2: '#8fae86', flor: '#8fae86', flor2: '#b9cfb2', flor3: '#dfe9db', miolo: '#8fae86' }) },
  { id: 'traco-verde', nome: 'Vinhas em traço', categoria: 'folhas', descricao: 'Ramos em linha verde subindo pelas laterais', composicao: 'vinhas', motivo: 'folhinhas', estilo: 'traco',
    paleta: P({ fundo: null, texto: '#263229', destaque: '#6f957a', folha: '#6f957a', folha2: '#6f957a', flor: '#6f957a', flor2: '#6f957a', flor3: '#6f957a', miolo: '#6f957a' }) },
  { id: 'arco-musgo', nome: 'Arco no musgo', categoria: 'folhas', descricao: 'Cartão em arco sobre verde musgo claro', composicao: 'arco', motivo: 'eucalipto', estilo: 'aguada',
    paleta: P({ fundo: '#dfe5d6', cartao: '#fbfaf5', texto: '#2e3326', destaque: '#8e9e72', folha: '#cfd9c2', folha2: '#869672', flor: '#869672', flor2: '#cfd9c2', flor3: '#e6ecdf', miolo: '#869672' }) },

  // ——— colorido ———
  { id: 'jardim', nome: 'Jardim', categoria: 'colorido', descricao: 'Florzinhas coloridas espalhadas pela borda', composicao: 'espalhado', motivo: 'campo', estilo: 'aguada',
    paleta: P({ fundo: null, texto: '#2b2a2a', destaque: '#d9566c', folha: '#c2dbb9', folha2: '#7fa879', flor: '#f6b3bd', flor2: '#f8d98f', flor3: '#b8c9f0', miolo: '#f0b440' }) },
  { id: 'confete', nome: 'Confete', categoria: 'colorido', descricao: 'Bolinhas de aquarela soltas pela borda', composicao: 'pontos', motivo: 'nenhum', estilo: 'silhueta',
    paleta: P({ fundo: null, texto: '#2b2a2a', destaque: '#d9566c', folha: '#bfe1d2', folha2: '#bfe1d2', flor: '#f7c0ca', flor2: '#f9dea5', flor3: '#c3d5f3', miolo: '#cfe9dd' }) },
  { id: 'anemonas-coral', nome: 'Anêmonas coral', categoria: 'colorido', descricao: 'Buquê de anêmonas coral e lilás', composicao: 'buque', motivo: 'anemona', estilo: 'aguada',
    paleta: P({ fundo: null, texto: '#2f2b30', destaque: '#d65f72', folha: '#c6dccd', folha2: '#83ab95', flor: '#f8b9b3', flor2: '#dccaf0', flor3: '#ffd9c4', miolo: '#5a4a5e' }) },
  { id: 'terracota', nome: 'Terracota', categoria: 'colorido', descricao: 'Ramo de florzinhas cor de terra pelo canto', composicao: 'canto', motivo: 'campo', estilo: 'aguada',
    paleta: P({ fundo: null, texto: '#3a2a22', destaque: '#b85e40', folha: '#cfd5b4', folha2: '#959e6c', flor: '#e9a58b', flor2: '#f2c99c', flor3: '#f7e2c8', miolo: '#b56a4a' }) },
  { id: 'lavanda', nome: 'Lavanda', categoria: 'colorido', descricao: 'Raminhos de lavanda amarrados, embaixo', composicao: 'buque', motivo: 'lavanda', estilo: 'aguada',
    paleta: P({ fundo: null, texto: '#2f2a38', destaque: '#8467b8', folha: '#c8d8c4', folha2: '#8aa585', flor: '#c3b1e3', flor2: '#d9cdef', flor3: '#ece5f8', miolo: '#9b84c6' }) },
  { id: 'limoeiro', nome: 'Limoeiro', categoria: 'colorido', descricao: 'Galho com limões pendurados no alto', composicao: 'pendente', motivo: 'limao', estilo: 'aguada',
    paleta: P({ fundo: null, texto: '#2f3326', destaque: '#c09a2a', folha: '#c5d8b5', folha2: '#7f9c6c', flor: '#f7e08a', flor2: '#fbeeb8', flor3: '#ffffff', miolo: '#d9b740' }) },
  { id: 'flores-campo', nome: 'Flores do campo', categoria: 'colorido', descricao: 'Trepadeira de florzinhas pelas laterais', composicao: 'vinhas', motivo: 'campo', estilo: 'aguada',
    paleta: P({ fundo: null, texto: '#33302b', destaque: '#8a6f4e', folha: '#c7d7bd', folha2: '#86a07b', flor: '#f4bcc2', flor2: '#f6dc9c', flor3: '#c6d1f0', miolo: '#e2ad4f' }) },

  // ——— neutro ———
  { id: 'linha-dourada', nome: 'Filete dourado', categoria: 'neutro', descricao: 'Moldura de linha dupla fina com cantos recortados', composicao: 'filete', motivo: 'nenhum', estilo: 'traco',
    paleta: P({ fundo: null, texto: '#2a2622', destaque: '#b39463', folha: '#cdb88f', folha2: '#b39463', flor: '#b39463', flor2: '#cdb88f', flor3: '#e6dcc6', miolo: '#b39463' }) },
  { id: 'ramo-bege', nome: 'Ramo bege', categoria: 'neutro', descricao: 'Raminho de folhas bege no alto', composicao: 'raminho', motivo: 'folhinhas', estilo: 'aguada',
    paleta: P({ fundo: null, texto: '#2f2a24', destaque: '#a6936f', folha: '#e2d8c4', folha2: '#ad9a76', flor: '#ad9a76', flor2: '#e2d8c4', flor3: '#efe9dd', miolo: '#ad9a76' }) },
  { id: 'trigo', nome: 'Trigo', categoria: 'neutro', descricao: 'Espigas de trigo finas pelo canto', composicao: 'canto', motivo: 'trigo', estilo: 'aguada',
    paleta: P({ fundo: null, texto: '#2f2a24', destaque: '#b39463', folha: '#e6d8b8', folha2: '#b8a074', flor: '#e9dbb9', flor2: '#d9c597', flor3: '#f3ead6', miolo: '#b8a074' }) },
  { id: 'mosquitinho', nome: 'Mosquitinho', categoria: 'neutro', descricao: 'Raminhos de mosquitinho, bem levinhos, embaixo', composicao: 'meialua', motivo: 'mosquitinho', estilo: 'aguada',
    paleta: P({ fundo: null, texto: '#2f2b28', destaque: '#9a948a', folha: '#d6dad0', folha2: '#a3a99b', flor: '#ffffff', flor2: '#faf8f4', flor3: '#f3f0ea', miolo: '#a3a99b' }) },
  { id: 'arco-creme', nome: 'Arco creme', categoria: 'neutro', descricao: 'Cartão em arco, creme sobre bege', composicao: 'arco', motivo: 'folhinhas', estilo: 'aguada',
    paleta: P({ fundo: '#efe8dc', cartao: '#fdfbf7', texto: '#2f2a24', destaque: '#b9a27a', folha: '#e0d5bf', folha2: '#a8987a', flor: '#a8987a', flor2: '#e0d5bf', flor3: '#f1ebe0', miolo: '#a8987a' }) },
  { id: 'cinza-suave', nome: 'Cinza suave', categoria: 'neutro', descricao: 'Friso de eucalipto cinza em cima e embaixo', composicao: 'friso', motivo: 'eucalipto', estilo: 'aguada',
    paleta: P({ fundo: null, texto: '#262626', destaque: '#9a9a9a', folha: '#dcdcd7', folha2: '#9d9d96', flor: '#9d9d96', flor2: '#dcdcd7', flor3: '#ececea', miolo: '#9d9d96' }) },

  // ——— azul (brit) ———
  { id: 'flores-azuis', nome: 'Flores azuis', categoria: 'azul', descricao: 'Ramo de florzinhas azuis pelo canto', composicao: 'canto', motivo: 'campo', estilo: 'aguada',
    paleta: P({ fundo: null, texto: '#1f2a33', destaque: '#3f6e8c', folha: '#c9d9cf', folha2: '#86a296', flor: '#a9bfe6', flor2: '#c9d8f1', flor3: '#e4ecf8', miolo: '#efd38a' }) },
  { id: 'passarinhos', nome: 'Passarinhos', categoria: 'azul', descricao: 'Dois passarinhos azuis num raminho', composicao: 'raminho', motivo: 'passaro', estilo: 'aguada',
    paleta: P({ fundo: null, texto: '#1f2a33', destaque: '#4a78a8', folha: '#cddbd3', folha2: '#8aa699', flor: '#b4cbeb', flor2: '#d3e1f4', flor3: '#eaf1fa', miolo: '#e8c15a' }) },
  { id: 'hortensias-traco', nome: 'Hortênsias em traço', categoria: 'azul', descricao: 'Ramos e hortênsias em linha azul subindo pelas laterais', composicao: 'vinhas', motivo: 'hortensia', estilo: 'traco',
    paleta: P({ fundo: null, texto: '#1c2633', destaque: '#46679c', folha: '#46679c', folha2: '#46679c', flor: '#46679c', flor2: '#46679c', flor3: '#46679c', miolo: '#46679c' }) },
  { id: 'bolinhas-azuis', nome: 'Bolinhas azuis', categoria: 'azul', descricao: 'Bolinhas de aquarela azul-claro', composicao: 'pontos', motivo: 'nenhum', estilo: 'silhueta',
    paleta: P({ fundo: null, texto: '#1f2a33', destaque: '#6f93b5', folha: '#cfe0e9', folha2: '#cfe0e9', flor: '#b4cde6', flor2: '#d2e2f2', flor3: '#bcdadf', miolo: '#e3ecf5' }) },
  { id: 'estrelinhas', nome: 'Estrelinhas', categoria: 'azul', descricao: 'Estrelinhas e uma lua fininha, bem delicado', composicao: 'estrelas', motivo: 'nenhum', estilo: 'traco',
    paleta: P({ fundo: null, texto: '#1f2a33', destaque: '#7d9cc4', folha: '#7d9cc4', folha2: '#7d9cc4', flor: '#e3c26e', flor2: '#a9c0de', flor3: '#d7e3f1', miolo: '#e3c26e' }) },
  { id: 'arco-ceu', nome: 'Arco azul-céu', categoria: 'azul', descricao: 'Cartão em arco sobre azul clarinho', composicao: 'arco', motivo: 'campo', estilo: 'aguada',
    paleta: P({ fundo: '#dde8f3', cartao: '#fbfdff', texto: '#1f2a33', destaque: '#86a6c6', folha: '#cddbd3', folha2: '#8aa699', flor: '#b4cbeb', flor2: '#d3e1f4', flor3: '#eaf1fa', miolo: '#e8c15a' }) },
  { id: 'azul-dourado', nome: 'Azul e dourado', categoria: 'azul', descricao: 'Filete azul-marinho com um raminho dourado', composicao: 'vinheta', motivo: 'folhinhas', estilo: 'aguada',
    paleta: P({ fundo: null, texto: '#1c2633', destaque: '#2f4d7a', folha: '#e3d3ad', folha2: '#b39463', flor: '#c2a477', flor2: '#d8c39c', flor3: '#ece0c9', miolo: '#a3844f' }) },
  { id: 'trelica-azul', nome: 'Treliça azul', categoria: 'azul', descricao: 'Treliça fininha azul em volta', composicao: 'trelica', motivo: 'nenhum', estilo: 'traco',
    paleta: P({ fundo: null, texto: '#1f2a33', destaque: '#9db6d6', folha: '#9db6d6', folha2: '#9db6d6', flor: '#9db6d6', flor2: '#c6d6ea', flor3: '#e1eaf5', miolo: '#9db6d6' }) },
  { id: 'coroa-azul', nome: 'Coroa azul', categoria: 'azul', descricao: 'Coroinha de florzinhas azuis no alto', composicao: 'coroa', motivo: 'campo', estilo: 'aguada',
    paleta: P({ fundo: null, texto: '#1f2a33', destaque: '#4a78a8', folha: '#cddbd3', folha2: '#8aa699', flor: '#a9bfe6', flor2: '#c9d8f1', flor3: '#e4ecf8', miolo: '#efd38a' }) },

  // ——— tradição ———
  { id: 'romas', nome: 'Romãs', categoria: 'tradicao', descricao: 'Galho com romãs pequenas penduradas no alto', composicao: 'pendente', motivo: 'roma', estilo: 'aguada',
    paleta: P({ fundo: null, texto: '#3a2b28', destaque: '#9c4a3c', folha: '#c8d6b8', folha2: '#839a6e', flor: '#e7a49a', flor2: '#f0c4b6', flor3: '#f8e2d8', miolo: '#b85b4c' }) },
  { id: 'roma-vinheta', nome: 'Romã', categoria: 'tradicao', descricao: 'Uma romã pequena no alto e filete fino', composicao: 'vinheta', motivo: 'roma', estilo: 'aguada',
    paleta: P({ fundo: null, texto: '#3a2b28', destaque: '#a5675a', folha: '#c8d6b8', folha2: '#839a6e', flor: '#e7a49a', flor2: '#f0c4b6', flor3: '#f8e2d8', miolo: '#b85b4c' }) },
  { id: 'jerusalem', nome: 'Jerusalém', categoria: 'tradicao', descricao: 'Muralhas de Jerusalém em linha fina embaixo', composicao: 'jerusalem', motivo: 'oliveira', estilo: 'traco',
    paleta: P({ fundo: null, texto: '#2f2a24', destaque: '#b39463', folha: '#b39463', folha2: '#b39463', flor: '#b39463', flor2: '#b39463', flor3: '#b39463', miolo: '#b39463' }) },
  { id: 'recorte', nome: 'Papel recortado', categoria: 'tradicao', descricao: 'Borda rendada como papel recortado, com romã', composicao: 'recorte', motivo: 'roma', estilo: 'traco',
    paleta: P({ fundo: null, texto: '#1c2633', destaque: '#46679c', folha: '#46679c', folha2: '#46679c', flor: '#46679c', flor2: '#46679c', flor3: '#46679c', miolo: '#46679c' }) },
  { id: 'coroa-oliveira', nome: 'Coroa de oliveira', categoria: 'tradicao', descricao: 'Coroinha de oliveira com azeitonas no alto', composicao: 'coroa', motivo: 'oliveira', estilo: 'aguada',
    paleta: P({ fundo: null, texto: '#33352a', destaque: '#7a7a4a', folha: '#cdd3b4', folha2: '#8f9a6b', flor: '#6f6a52', flor2: '#8a8668', flor3: '#b9b79c', miolo: '#6f6a52' }) },
];

/** Ids que saíram do catálogo (projetos salvos antes de 16/12/2026) e a moldura que os substitui. */
const ANTIGAS: Record<string, string> = {
  'lirios-veludo': 'arco-florido', folhagem: 'coroa-folhas', aquarela: 'anemonas-coral', 'pombinhos-azuis': 'passarinhos',
};

export const moldura = (id: string) => {
  const m = MOLDURAS.find(m => m.id === id) ?? MOLDURAS.find(m => m.id === ANTIGAS[id]);
  if (!m) throw new Error(`moldura desconhecida: ${id}`);
  return m;
};

// ——— cores ———
type Cores = Record<Exclude<keyof Paleta, 'fundo' | 'cartao'>, RGB> & { fundo: RGB | null; cartao: RGB };
const mistura = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const BRANCO: RGB = [1, 1, 1];

/** Cores da moldura; "destaque" da pessoa troca a cor das flores e dos detalhes. */
export function coresDe(m: Moldura, troca?: { destaque?: string; fundo?: string | null }): Cores {
  const p = m.paleta;
  const c: Cores = {
    fundo: p.fundo ? hex(p.fundo) : null, cartao: hex(p.cartao ?? '#ffffff'),
    texto: hex(p.texto), destaque: hex(p.destaque), folha: hex(p.folha), folha2: hex(p.folha2),
    flor: hex(p.flor), flor2: hex(p.flor2), flor3: hex(p.flor3), miolo: hex(p.miolo),
  };
  if (troca?.destaque) {
    const d = hex(troca.destaque);
    c.destaque = d;
    if (m.estilo === 'traco') { c.folha = d; c.folha2 = d; c.flor = d; c.flor2 = d; c.flor3 = d; c.miolo = d; }
    else {
      c.flor = mistura(d, BRANCO, 0.55); c.flor2 = mistura(d, BRANCO, 0.72); c.flor3 = mistura(d, BRANCO, 0.85);
      if (m.motivo === 'nenhum' || ['eucalipto', 'folhinhas', 'samambaia', 'oliveira'].includes(m.motivo)) { c.folha = mistura(d, BRANCO, 0.6); c.folha2 = d; c.miolo = d; }
    }
  }
  if (troca && 'fundo' in troca) c.fundo = troca.fundo ? hex(troca.fundo) : null;
  return c;
}

// ——— caneta: caminhos em coordenadas locais ———
class Caneta {
  pc: Pincel;
  /** Tamanho, em mm, de uma unidade local (para manter a espessura do traço). */
  s = 1;
  constructor(pc: Pincel) { this.pc = pc; }
  em(tx: number, ty: number, ang: number, s: number, fn: () => void, fx = 1) {
    const c = Math.cos(ang) * s, si = Math.sin(ang) * s;
    this.matriz(c * fx, si * fx, -si, c, tx, ty, fn);
  }
  matriz(a: number, b: number, c: number, d: number, e: number, f: number, fn: () => void) {
    const s0 = this.s;
    this.pc.bruto('q'); this.pc.bruto('cm', a, b, c, d, e, f);
    this.s = s0 * Math.sqrt(Math.abs(a * d - b * c));
    fn();
    this.s = s0; this.pc.bruto('Q');
  }
  m(x: number, y: number) { this.pc.bruto('m', x, y); }
  l(x: number, y: number) { this.pc.bruto('l', x, y); }
  c(a: number, b: number, c: number, d: number, e: number, f: number) { this.pc.bruto('c', a, b, c, d, e, f); }
  fecha() { this.pc.bruto('h'); }
  circ(cx: number, cy: number, r: number, ry = r) {
    const k = 0.5523;
    this.m(cx + r, cy);
    this.c(cx + r, cy + k * ry, cx + k * r, cy + ry, cx, cy + ry); this.c(cx - k * r, cy + ry, cx - r, cy + k * ry, cx - r, cy);
    this.c(cx - r, cy - k * ry, cx - k * r, cy - ry, cx, cy - ry); this.c(cx + k * r, cy - ry, cx + r, cy - k * ry, cx + r, cy);
    this.fecha();
  }
  /** Preenche com `fill` e contorna com `ink` (espessura em mm). Um dos dois pode ser null. */
  pinta(fill: RGB | null, ink: RGB | null, wmm: number, fn: () => void) {
    if (fill) this.pc.bruto('rg', fill[0], fill[1], fill[2]);
    if (ink) { this.pc.bruto('RG', ink[0], ink[1], ink[2]); this.pc.bruto('w', wmm / this.s); this.pc.bruto('J', 1); this.pc.bruto('j', 1); }
    fn();
    this.pc.bruto(fill && ink ? 'B' : fill ? 'f' : ink ? 'S' : 'n');
  }
}

type Pt = [number, number];
/** Ponto e direção numa curva quadrática. */
const quad = (p0: Pt, p1: Pt, p2: Pt, t: number) => {
  const u = 1 - t;
  return {
    x: u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], y: u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1],
    ang: Math.atan2(2 * u * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]), 2 * u * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0])),
  };
};
const curva = (k: Caneta, p0: Pt, p1: Pt, p2: Pt) => {
  k.m(p0[0], p0[1]);
  k.c(p0[0] + (2 / 3) * (p1[0] - p0[0]), p0[1] + (2 / 3) * (p1[1] - p0[1]), p2[0] + (2 / 3) * (p1[0] - p2[0]), p2[1] + (2 / 3) * (p1[1] - p2[1]), p2[0], p2[1]);
};
/** Gerador fixo (sempre o mesmo desenho). */
function sorteio(semente: number) { let s = semente >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const semente = (id: string) => [...id].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);

// ——— estilo de desenho de uma moldura ———
interface Tinta { m: Moldura; c: Cores; u: number; lw: number; papel: RGB }
/** Cor da linha de um elemento: o próprio tom, bem mais escuro (ou o destaque, no traço). */
const tintaDe = (t: Tinta, cor: RGB) => t.m.estilo === 'traco' ? t.c.destaque : mistura(cor, t.c.texto, 0.42);
/** Pinta um elemento no estilo da moldura. Na aguada, `luz` desenha por cima um brilho mais claro (a mesma forma, menor). */
function elem(k: Caneta, t: Tinta, cor: RGB, fn: () => void, peso = 1, luz?: () => void) {
  const e = t.m.estilo;
  if (e === 'silhueta') k.pinta(cor, null, 0, fn);
  else if (e === 'traco') k.pinta(t.papel, t.c.destaque, t.lw * peso, fn);
  else if (e === 'bico') k.pinta(mistura(cor, t.papel, 0.25), tintaDe(t, cor), t.lw * peso * 0.8, fn);
  else {
    // cor quase do papel (flor branca): ganha um contorno finíssimo para não sumir
    const claro = Math.abs(cor[0] - t.papel[0]) + Math.abs(cor[1] - t.papel[1]) + Math.abs(cor[2] - t.papel[2]) < 0.22;
    k.pinta(cor, claro ? mistura(t.c.folha2, t.papel, 0.25) : null, t.lw * 0.55, fn);
    if (luz && !claro) k.pinta(mistura(cor, BRANCO, 0.42), null, 0, luz);
  }
}
/** Só a linha (haste, nervura, detalhe). */
function linha(k: Caneta, t: Tinta, cor: RGB, fn: () => void, peso = 1) {
  k.pinta(null, t.m.estilo === 'traco' ? t.c.destaque : t.m.estilo === 'silhueta' ? cor : tintaDe(t, cor), t.lw * peso, fn);
}
/** Haste que afina até a ponta, como traço de pena (preenchida; no traço, linha simples). */
function haste(k: Caneta, t: Tinta, p0: Pt, p1: Pt, p2: Pt, w0: number, cor = t.c.folha2) {
  if (t.m.estilo === 'traco') { linha(k, t, cor, () => curva(k, p0, p1, p2), 0.9); return; }
  const n = 14, esq: Pt[] = [], dir: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const q = quad(p0, p1, p2, i / n), w = (w0 / 2) * (1 - 0.8 * (i / n)), nx = -Math.sin(q.ang), ny = Math.cos(q.ang);
    esq.push([q.x + nx * w, q.y + ny * w]); dir.push([q.x - nx * w, q.y - ny * w]);
  }
  const tinta = t.m.estilo === 'silhueta' ? cor : mistura(cor, t.c.texto, 0.18);
  k.pinta(tinta, null, 0, () => { k.m(esq[0][0], esq[0][1]); for (const p of esq.slice(1)) k.l(p[0], p[1]); for (const p of dir.reverse()) k.l(p[0], p[1]); k.fecha(); });
}

// ——— motivos: folhas ———
type TipoFolha = 'lanceolada' | 'redonda' | 'oliva' | 'fina' | 'louro';
const folhaDo = (mo: Motivo): TipoFolha =>
  mo === 'eucalipto' ? 'redonda' : mo === 'oliveira' ? 'oliva' : mo === 'folhinhas' ? 'louro' : mo === 'anemona' || mo === 'margarida' || mo === 'campo' || mo === 'mosquitinho' || mo === 'lavanda' ? 'fina' : 'lanceolada';

/** Folha da base (0,0) até a ponta (comp,0) em coordenadas locais. Na aguada, as duas metades têm tons diferentes. */
function folha(k: Caneta, t: Tinta, x: number, y: number, ang: number, comp: number, cor: RGB, tipo: TipoFolha) {
  const e = t.m.estilo, escura = mistura(cor, t.c.folha2, 0.38);
  k.em(x, y, ang, comp, () => {
    if (tipo === 'redonda') {
      // eucalipto: moeda com cabinho, metade de cada tom
      const r = 0.42, cx = 0.56;
      if (e === 'aguada') {
        k.pinta(cor, null, 0, () => k.circ(cx, 0, r));
        k.pinta(escura, null, 0, () => { k.m(cx - r, 0); k.c(cx - r, 0.55 * r, cx - 0.55 * r, r, cx, r); k.c(cx + 0.55 * r, r, cx + r, 0.55 * r, cx + r, 0); k.fecha(); });
      } else elem(k, t, cor, () => k.circ(cx, 0, r), 0.8);
      linha(k, t, t.c.folha2, () => { k.m(0, 0); k.c(0.3, -0.01, 0.6, -0.02, 0.86, 0); }, 0.45);
      return;
    }
    const w = tipo === 'oliva' ? 0.11 : tipo === 'fina' ? 0.15 : tipo === 'louro' ? 0.19 : 0.22;
    // ponta levemente curvada para cima: folha viva, não um losango
    const cima = () => { k.m(0, 0); k.c(0.22, -w * 1.15, 0.62, -w * 1.05, 1, -0.05); k.c(0.7, -0.01, 0.35, 0.01, 0, 0); k.fecha(); };
    const baixo = () => { k.m(0, 0); k.c(0.35, 0.01, 0.7, -0.01, 1, -0.05); k.c(0.66, w * 0.8, 0.26, w * 0.95, 0, 0); k.fecha(); };
    if (e === 'aguada') { k.pinta(cor, null, 0, cima); k.pinta(escura, null, 0, baixo); }
    else elem(k, t, cor, () => { k.m(0, 0); k.c(0.22, -w * 1.15, 0.62, -w * 1.05, 1, -0.05); k.c(0.66, w * 0.8, 0.26, w * 0.95, 0, 0); k.fecha(); }, 0.8);
    if (e !== 'silhueta') linha(k, t, e === 'aguada' ? escura : cor, () => { k.m(0.04, 0); k.c(0.35, 0.0, 0.6, -0.01, 0.82, -0.035); }, 0.4);
  });
}

/** Ramo: haste fina e curva com folhas alternadas (ou aos pares), menores na ponta. */
function ramo(k: Caneta, t: Tinta, p0: Pt, p1: Pt, p2: Pt, n: number, tam: number, o: { tipo?: TipoFolha; pares?: boolean; abre?: number; ini?: number; ponta?: boolean; extra?: (x: number, y: number, ang: number, i: number, lado: number) => void } = {}) {
  const tipo = o.tipo ?? folhaDo(t.m.motivo);
  haste(k, t, p0, p1, p2, t.lw * 2.6);
  const abre = o.abre ?? (tipo === 'redonda' ? 1.15 : tipo === 'oliva' ? 0.5 : 0.62);
  const ini = o.ini ?? 0.12;
  const tons = [t.c.folha, mistura(t.c.folha, t.c.folha2, 0.3), mistura(t.c.folha, BRANCO, 0.25)];
  for (let i = 0; i < n; i++) {
    const tt = ini + ((0.96 - ini) * i) / Math.max(1, n - 1);
    const q = quad(p0, p1, p2, Math.min(tt, 0.97));
    const h = Math.abs(Math.sin((i + 1) * 12.9898 + tam * 7.1)) % 1;
    const s = tam * (1 - 0.42 * tt) * (0.85 + 0.3 * h);
    const lados = o.pares ? [-1, 1] : [i % 2 ? 1 : -1];
    for (const lado of lados) {
      folha(k, t, q.x, q.y, q.ang + lado * (abre + (h - 0.5) * 0.3), s, tons[(i + (lado > 0 ? 1 : 0)) % 3], tipo);
      o.extra?.(q.x, q.y, q.ang, i, lado);
    }
  }
  if (o.ponta !== false) { const f = quad(p0, p1, p2, 1); folha(k, t, p2[0], p2[1], f.ang, tam * 0.5, t.c.folha, tipo); }
}

/** Fronde de samambaia: haste com folíolos finos aos pares, menores na ponta. */
function samambaia(k: Caneta, t: Tinta, p0: Pt, p1: Pt, p2: Pt, tam: number) {
  haste(k, t, p0, p1, p2, t.lw * 2.2);
  const n = 16;
  for (let i = 0; i < n; i++) {
    const tt = 0.06 + (0.92 * i) / (n - 1), q = quad(p0, p1, p2, tt);
    const s = tam * Math.sin(Math.PI * (0.15 + 0.85 * (1 - tt))) * (1 - 0.5 * tt) + tam * 0.15;
    for (const lado of [-1, 1]) folha(k, t, q.x, q.y, q.ang + lado * 1.0, s, i % 2 ? t.c.folha : mistura(t.c.folha, t.c.folha2, 0.25), 'fina');
  }
}

// ——— motivos: flores ———
/** Contorno recortado em n lóbulos (pétalas) em volta de (cx, cy). */
function lobos(k: Caneta, cx: number, cy: number, r: number, n: number, bojo: number, rot: number) {
  const d = (2 * Math.PI) / n;
  const p = (a: number, rr: number): Pt => [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr];
  const a0 = p(rot, r); k.m(a0[0], a0[1]);
  for (let i = 0; i < n; i++) {
    const a = rot + i * d, c1 = p(a + d * 0.1, r * (1 + bojo)), c2 = p(a + d * 0.9, r * (1 + bojo)), e = p(a + d, r);
    k.c(c1[0], c1[1], c2[0], c2[1], e[0], e[1]);
  }
  k.fecha();
}
function petala(k: Caneta, w: number) { k.m(0, 0); k.c(0.25, -w, 0.95, -w, 1, 0); k.c(0.95, w, 0.25, w, 0, 0); k.fecha(); }

const luzPetala = (k: Caneta, w: number) => () => k.em(0.14, 0, 0, 0.66, () => petala(k, w * 0.8));
function rosa(k: Caneta, t: Tinta, x: number, y: number, r: number, cor: RGB, rot: number) {
  const claro = mistura(cor, BRANCO, 0.3), fundo = mistura(cor, t.c.miolo, 0.4);
  for (let i = 0; i < 5; i++) k.em(x, y, rot + (i * 2 * Math.PI) / 5, r * 0.78, () => elem(k, t, cor, () => petala(k, 0.8), 0.8, luzPetala(k, 0.8)));
  for (let i = 0; i < 4; i++) k.em(x, y, rot + 0.7 + (i * Math.PI) / 2, r * 0.5, () => elem(k, t, claro, () => petala(k, 0.75), 0.7, luzPetala(k, 0.75)));
  elem(k, t, fundo, () => k.circ(x, y, r * 0.2), 0.6);
  // dobras das pétalas: arcos finíssimos
  if (t.m.estilo === 'aguada') for (let i = 0; i < 5; i++) k.em(x, y, rot + 0.3 + (i * 2 * Math.PI) / 5, r, () => k.pinta(null, mistura(cor, t.c.miolo, 0.55), t.lw * 0.45, () => { k.m(0.34, -0.22); k.c(0.46, -0.08, 0.46, 0.1, 0.36, 0.22); }));
  if (t.m.estilo !== 'silhueta') linha(k, t, fundo, () => {
    // miolo em espiral
    k.m(x + r * 0.02, y); k.c(x + r * 0.12, y - r * 0.1, x + r * 0.2, y + r * 0.08, x + r * 0.04, y + r * 0.16);
    k.c(x - r * 0.16, y + r * 0.22, x - r * 0.3, y - r * 0.05, x - r * 0.12, y - r * 0.24);
  }, 0.5);
}
function peonia(k: Caneta, t: Tinta, x: number, y: number, r: number, cor: RGB, rot: number) {
  elem(k, t, cor, () => lobos(k, x, y, r * 0.78, 9, 0.2, rot), 0.8, () => lobos(k, x, y - r * 0.04, r * 0.66, 9, 0.2, rot));
  elem(k, t, mistura(cor, BRANCO, 0.25), () => lobos(k, x, y - r * 0.05, r * 0.52, 7, 0.24, rot + 0.3), 0.7, () => lobos(k, x, y - r * 0.08, r * 0.42, 7, 0.24, rot + 0.3));
  elem(k, t, mistura(cor, t.c.miolo, 0.25), () => lobos(k, x, y - r * 0.08, r * 0.26, 5, 0.3, rot + 0.7), 0.6);
  if (t.m.estilo !== 'silhueta') linha(k, t, cor, () => { for (const a of [-0.6, 0, 0.6]) { k.m(x, y + r * 0.05); k.l(x + Math.sin(a) * r * 0.2, y - Math.cos(a) * r * 0.2); } }, 0.45);
}
function anemona(k: Caneta, t: Tinta, x: number, y: number, r: number, cor: RGB, rot: number) {
  for (let i = 0; i < 6; i++) k.em(x, y, rot + (i * Math.PI) / 3, r, () => elem(k, t, cor, () => petala(k, 0.46), 0.7, luzPetala(k, 0.46)));
  k.pinta(t.c.miolo, null, 0, () => k.circ(x, y, r * 0.22));
  if (t.m.estilo !== 'silhueta') {
    k.pinta(t.c.miolo, null, 0, () => { for (let i = 0; i < 14; i++) { const a = rot + (i * Math.PI) / 7; k.circ(x + Math.cos(a) * r * 0.36, y + Math.sin(a) * r * 0.36, r * 0.03); } });
  }
}
function campo(k: Caneta, t: Tinta, x: number, y: number, r: number, cor: RGB, rot: number, n = 5) {
  for (let i = 0; i < n; i++) k.em(x, y, rot + (i * 2 * Math.PI) / n, r, () => elem(k, t, cor, () => petala(k, 0.5), 0.7, luzPetala(k, 0.5)));
  k.pinta(t.m.estilo === 'traco' ? t.c.destaque : t.c.miolo, null, 0, () => k.circ(x, y, Math.max(0.16, r * 0.18)));
}
function margarida(k: Caneta, t: Tinta, x: number, y: number, r: number, cor: RGB, rot: number) {
  for (let i = 0; i < 13; i++) k.em(x, y, rot + (i * 2 * Math.PI) / 13, r, () => elem(k, t, cor, () => petala(k, 0.15), 0.7));
  elem(k, t, t.m.estilo === 'traco' ? t.papel : t.c.miolo, () => k.circ(x, y, r * 0.24), 0.8);
}
function hortensia(k: Caneta, t: Tinta, x: number, y: number, r: number, rot: number) {
  const pos: Pt[] = [[0, 0], [0.55, 0.12], [-0.52, 0.2], [0.12, 0.58], [-0.22, -0.55], [0.45, -0.45], [-0.6, -0.25], [-0.35, 0.55], [0.62, 0.5]];
  const cores = [t.c.flor, t.c.flor2, t.c.flor3];
  pos.forEach(([dx, dy], i) => {
    const fx = x + dx * r, fy = y + dy * r;
    for (let j = 0; j < 4; j++) k.em(fx, fy, rot + dx * 2 + (j * Math.PI) / 2, r * 0.3, () => elem(k, t, cores[i % 3], () => petala(k, 0.55), 0.7));
    k.pinta(t.m.estilo === 'traco' ? t.c.destaque : t.c.miolo, null, 0, () => k.circ(fx, fy, r * 0.045));
  });
}
function botao(k: Caneta, t: Tinta, x: number, y: number, ang: number, s: number, cor: RGB) {
  k.em(x, y, ang, s, () => {
    linha(k, t, t.c.folha2, () => { k.m(-0.7, 0); k.l(0.05, 0); }, 0.8);
    elem(k, t, cor, () => { k.m(0, 0); k.c(0.1, -0.34, 0.78, -0.36, 1, 0); k.c(0.78, 0.36, 0.1, 0.34, 0, 0); k.fecha(); });
    elem(k, t, t.c.folha, () => { k.m(0, 0); k.c(0.12, -0.3, 0.32, -0.28, 0.45, -0.16); k.c(0.3, -0.06, 0.12, 0, 0, 0); k.fecha(); k.m(0, 0); k.c(0.12, 0.3, 0.32, 0.28, 0.45, 0.16); k.c(0.3, 0.06, 0.12, 0, 0, 0); k.fecha(); }, 0.8);
  });
}
/** Raminho de lavanda: haste e botõezinhos ao longo da ponta. */
function lavanda(k: Caneta, t: Tinta, x: number, y: number, ang: number, comp: number) {
  k.em(x, y, ang, comp, () => {
    linha(k, t, t.c.folha2, () => { k.m(0, 0); k.c(0.35, 0.02, 0.7, 0.03, 1, 0); }, 0.9);
    const cores = [t.c.flor, t.c.flor2, mistura(t.c.flor, t.c.miolo, 0.3)];
    for (let i = 0; i < 9; i++) {
      const p = 0.48 + i * 0.058, s = 0.075 * (1 - i * 0.05);
      for (const lado of [-1, 1]) k.em(p, 0, lado * 0.75, s, () => elem(k, t, cores[(i + (lado > 0 ? 1 : 0)) % 3], () => k.circ(0.6, 0, 0.55, 0.36), 0.6));
    }
    k.em(1.0, 0, 0, 0.06, () => elem(k, t, t.c.flor2, () => k.circ(0.5, 0, 0.5, 0.35), 0.6));
  });
}
/** Mosquitinho: hastes muito finas que se dividem, com bolinhas brancas. */
function mosquitinho(k: Caneta, t: Tinta, x: number, y: number, ang: number, comp: number, rnd: () => number) {
  const r = comp * 0.035;
  const galho = (x0: number, y0: number, a: number, L: number, nivel: number) => {
    const x1 = x0 + Math.cos(a) * L, y1 = y0 + Math.sin(a) * L;
    linha(k, t, t.c.folha2, () => { k.m(x0, y0); k.c(x0 + Math.cos(a) * L * 0.5, y0 + Math.sin(a) * L * 0.5, x1 - Math.cos(a + 0.2) * L * 0.3, y1 - Math.sin(a + 0.2) * L * 0.3, x1, y1); }, 0.6);
    if (nivel === 0) { elem(k, t, nivel % 2 ? t.c.flor2 : t.c.flor, () => k.circ(x1, y1, r * (0.8 + rnd() * 0.5)), 0.7); return; }
    const n = nivel === 2 ? 4 : 3;
    for (let i = 0; i < n; i++) galho(x1, y1, a + (i - (n - 1) / 2) * 0.55 + (rnd() - 0.5) * 0.3, L * (0.5 + rnd() * 0.2), nivel - 1);
  };
  galho(x, y, ang, comp * 0.5, 2);
}
/** Espiga de trigo. */
function trigo(k: Caneta, t: Tinta, x: number, y: number, ang: number, comp: number) {
  k.em(x, y, ang, comp, () => {
    linha(k, t, t.c.folha2, () => { k.m(0, 0); k.c(0.4, 0.02, 0.7, 0.01, 1, 0); }, 0.9);
    for (let i = 0; i < 7; i++) {
      const p = 0.5 + i * 0.07, s = 0.085 * (1 - i * 0.04);
      for (const lado of [-1, 1]) {
        k.em(p, 0, lado * 0.5, s, () => {
          elem(k, t, i % 2 ? t.c.flor : t.c.flor2, () => { k.m(0, 0); k.c(0.2, -0.38, 0.8, -0.38, 1, 0); k.c(0.8, 0.38, 0.2, 0.38, 0, 0); k.fecha(); }, 0.6);
          linha(k, t, t.c.folha2, () => { k.m(1, 0); k.l(2.2, 0); }, 0.45);
        });
      }
    }
    k.em(1, 0, 0, 0.08, () => { elem(k, t, t.c.flor, () => { k.m(0, 0); k.c(0.2, -0.38, 0.8, -0.38, 1, 0); k.c(0.8, 0.38, 0.2, 0.38, 0, 0); k.fecha(); }, 0.6); linha(k, t, t.c.folha2, () => { k.m(1, 0); k.l(2.4, 0); }, 0.45); });
  });
}
/** Romã pequena (y para baixo). */
function roma(k: Caneta, t: Tinta, x: number, y: number, r: number, cor: RGB) {
  elem(k, t, cor, () => {
    k.m(0 + x, -0.42 * r + y);
    k.c(x + 0.55 * r, y - 0.5 * r, x + 0.56 * r, y + 0.1 * r, x + 0.38 * r, y + 0.36 * r);
    k.c(x + 0.2 * r, y + 0.56 * r, x - 0.2 * r, y + 0.56 * r, x - 0.38 * r, y + 0.36 * r);
    k.c(x - 0.56 * r, y + 0.1 * r, x - 0.55 * r, y - 0.5 * r, x, y - 0.42 * r);
    k.fecha();
  });
  // coroa de 5 pontas
  elem(k, t, mistura(cor, t.c.miolo, 0.5), () => {
    k.m(x - 0.15 * r, y - 0.4 * r); k.l(x - 0.22 * r, y - 0.62 * r); k.l(x - 0.08 * r, y - 0.52 * r); k.l(x, y - 0.66 * r);
    k.l(x + 0.08 * r, y - 0.52 * r); k.l(x + 0.22 * r, y - 0.62 * r); k.l(x + 0.15 * r, y - 0.4 * r); k.fecha();
  }, 0.7);
  if (t.m.estilo !== 'silhueta') linha(k, t, cor, () => { k.m(x - 0.3 * r, y - 0.12 * r); k.c(x - 0.32 * r, y + 0.08 * r, x - 0.24 * r, y + 0.22 * r, x - 0.12 * r, y + 0.3 * r); }, 0.6);
}
function limao(k: Caneta, t: Tinta, x: number, y: number, r: number, cor: RGB, ang: number) {
  k.em(x, y, ang, r, () => {
    elem(k, t, cor, () => { k.m(-0.62, 0); k.c(-0.55, -0.48, 0.5, -0.5, 0.6, -0.04); k.l(0.68, 0); k.l(0.6, 0.04); k.c(0.5, 0.5, -0.55, 0.48, -0.62, 0); k.fecha(); });
    if (t.m.estilo !== 'silhueta') linha(k, t, cor, () => { k.m(-0.3, -0.2); k.c(-0.1, -0.3, 0.15, -0.3, 0.3, -0.22); }, 0.55);
  });
}
function azeitona(k: Caneta, t: Tinta, x: number, y: number, r: number, ang: number, cor: RGB) {
  k.em(x, y, ang, r, () => elem(k, t, cor, () => k.circ(0, 0, 1, 0.72), 0.8));
}
function passaro(k: Caneta, t: Tinta, x: number, y: number, s: number, cor: RGB, fx: number) {
  // passarinho pousado, de perfil, olhando para a direita (fx = -1 espelha); y para baixo
  const asa = mistura(cor, t.c.texto, 0.14), peito = mistura(cor, BRANCO, 0.5);
  k.em(x, y, 0, s, () => {
    elem(k, t, cor, () => {
      k.m(0.64, -0.24); k.c(0.66, -0.48, 0.5, -0.58, 0.38, -0.56); k.c(0.18, -0.54, 0.05, -0.42, -0.1, -0.33);
      k.c(-0.35, -0.2, -0.6, -0.12, -1.0, -0.1); k.l(-0.97, 0.02); k.c(-0.65, 0.04, -0.45, 0.06, -0.3, 0.1);
      k.c(-0.1, 0.24, 0.25, 0.25, 0.45, 0.08); k.c(0.56, -0.02, 0.62, -0.12, 0.64, -0.24); k.fecha();
    }, 0.8, () => { k.m(0.58, -0.12); k.c(0.5, 0.06, 0.2, 0.2, -0.05, 0.14); k.c(0.15, 0.08, 0.42, 0.0, 0.58, -0.12); k.fecha(); });
    if (t.m.estilo === 'aguada') k.pinta(peito, null, 0, () => { k.m(0.6, -0.14); k.c(0.52, 0.05, 0.22, 0.19, -0.02, 0.15); k.c(0.18, 0.06, 0.45, -0.02, 0.6, -0.14); k.fecha(); });
    elem(k, t, asa, () => { k.m(-0.05, -0.32); k.c(0.18, -0.38, 0.36, -0.2, 0.26, 0.0); k.c(0.05, 0.08, -0.3, 0.02, -0.55, -0.07); k.c(-0.32, -0.13, -0.16, -0.22, -0.05, -0.32); k.fecha(); }, 0.7);
    if (t.m.estilo !== 'silhueta') linha(k, t, asa, () => { k.m(-0.1, -0.12); k.c(0.0, -0.1, 0.1, -0.08, 0.18, -0.05); k.m(-0.25, -0.08); k.c(-0.12, -0.04, 0.0, -0.02, 0.1, 0.0); }, 0.4);
    k.pinta(t.c.miolo, null, 0, () => { k.m(0.63, -0.34); k.l(0.8, -0.29); k.l(0.63, -0.23); k.fecha(); });
    k.pinta(t.c.texto, null, 0, () => k.circ(0.47, -0.39, 0.035));
    linha(k, t, t.c.texto, () => { k.m(0.04, 0.2); k.l(0.02, 0.37); k.m(0.16, 0.19); k.l(0.16, 0.37); }, 0.5);
  }, fx);
}
function estrela(k: Caneta, t: Tinta, x: number, y: number, r: number, cor: RGB, rot = -Math.PI / 2, preenche = false) {
  const fn = () => { for (let i = 0; i < 10; i++) { const a = rot + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; (i ? k.l.bind(k) : k.m.bind(k))(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } k.fecha(); };
  if (preenche) k.pinta(cor, null, 0, fn); else k.pinta(t.papel, cor, t.lw * 0.9, fn);
}
function brilho(k: Caneta, x: number, y: number, r: number, cor: RGB) {
  k.pinta(cor, null, 0, () => { k.m(x, y - r); k.c(x + r * 0.12, y - r * 0.12, x + r * 0.12, y - r * 0.12, x + r, y); k.c(x + r * 0.12, y + r * 0.12, x + r * 0.12, y + r * 0.12, x, y + r); k.c(x - r * 0.12, y + r * 0.12, x - r * 0.12, y + r * 0.12, x - r, y); k.c(x - r * 0.12, y - r * 0.12, x - r * 0.12, y - r * 0.12, x, y - r); k.fecha(); });
}

/** Flor principal do motivo; j varia cor e tipo para não ficar repetitivo. */
function flor(k: Caneta, t: Tinta, x: number, y: number, r: number, j: number) {
  const cores = [t.c.flor, t.c.flor2, t.c.flor3];
  const cor = cores[j % 3];
  switch (t.m.motivo) {
    case 'rosa': rosa(k, t, x, y, r, j % 2 ? t.c.flor2 : t.c.flor, 0.4 + j * 1.3); break;
    case 'peonia': j % 3 === 2 ? campo(k, t, x, y, r * 0.55, t.c.flor2, j) : peonia(k, t, x, y, r, j % 2 ? t.c.flor2 : t.c.flor, j * 0.7); break;
    case 'anemona': anemona(k, t, x, y, r * 0.8, cor, j * 0.5); break;
    case 'margarida': margarida(k, t, x, y, r * 0.85, cor, j * 0.4); break;
    case 'hortensia': hortensia(k, t, x, y, r * 0.9, j); break;
    case 'campo': case 'passaro': case 'limao':
      if (j % 4 === 3) margarida(k, t, x, y, r * 0.7, cor, j); else campo(k, t, x, y, r * 0.78, cor, j * 0.5); break;
    case 'roma': j % 2 ? campo(k, t, x, y, r * 0.55, t.c.flor2, j) : roma(k, t, x, y, r * 1.1, t.c.flor); break;
    case 'oliveira': azeitona(k, t, x, y, r * 0.32, j, t.c.flor); azeitona(k, t, x + r * 0.5, y + r * 0.3, r * 0.27, j + 1, t.c.flor2); break;
    case 'mosquitinho': elem(k, t, t.c.flor, () => { k.circ(x, y, r * 0.18); k.circ(x + r * 0.4, y - r * 0.2, r * 0.15); k.circ(x - r * 0.3, y - r * 0.32, r * 0.14); }, 0.7); break;
    default: k.pinta(t.c.folha2, null, 0, () => k.circ(x, y, Math.max(0.25, r * 0.14)));
  }
}
const temFlor = (mo: Motivo) => !['eucalipto', 'folhinhas', 'samambaia', 'trigo', 'lavanda', 'nenhum'].includes(mo);

/**
 * Arranjo pequeno saindo de (x, y) na direção `ang` (y para baixo), com tamanho e: cada motivo
 * tem o seu jeito (ramo com flores, feixe de espigas, galho com frutas).
 */
function arranjo(k: Caneta, t: Tinta, x: number, y: number, ang: number, e: number, j = 0, completo = true) {
  const mo = t.m.motivo;
  const dir = (a: number, L: number): Pt => [x + Math.cos(a) * L, y + Math.sin(a) * L];
  const meio = (a: number, L: number, curv: number): Pt => [x + Math.cos(a + curv) * L * 0.5, y + Math.sin(a + curv) * L * 0.5];
  if (mo === 'lavanda' || mo === 'trigo') {
    const angs = completo ? [-0.32, -0.1, 0.12, 0.3] : [-0.15, 0.15];
    angs.forEach((d, i) => (mo === 'lavanda' ? lavanda : trigo)(k, t, x, y, ang + d, (17 - Math.abs(d) * 10 - (i % 2) * 2) * e));
    ramo(k, t, [x, y], meio(ang + 0.55, 8 * e, 0.1), dir(ang + 0.55, 8 * e), 4, 2.1 * e, { tipo: 'fina' });
    return;
  }
  if (mo === 'mosquitinho') {
    const rnd = sorteio(31 + j);
    for (const d of completo ? [-0.35, 0, 0.35] : [-0.2, 0.2]) mosquitinho(k, t, x, y, ang + d, 15 * e, rnd);
    ramo(k, t, [x, y], meio(ang + 0.7, 7 * e, 0.1), dir(ang + 0.7, 7 * e), 4, 2 * e, { tipo: 'fina' });
    return;
  }
  if (mo === 'samambaia') {
    samambaia(k, t, [x, y], meio(ang - 0.18, 16 * e, -0.12), dir(ang - 0.18, 16 * e), 2.0 * e);
    if (completo) samambaia(k, t, [x, y], meio(ang + 0.4, 11 * e, 0.1), dir(ang + 0.4, 11 * e), 1.6 * e);
    return;
  }
  const L1 = 15 * e, L2 = 10 * e;
  const fruto = mo === 'oliveira' ? (fx: number, fy: number, a: number, i: number, lado: number) => { if (i % 3 === 1) azeitona(k, t, fx + Math.cos(a - lado * 0.9) * 1.6 * e, fy + Math.sin(a - lado * 0.9) * 1.6 * e, 0.75 * e, a, i % 2 ? t.c.flor : t.c.flor2); } : undefined;
  ramo(k, t, [x, y], meio(ang - 0.12, L1, -0.12), dir(ang - 0.12, L1), mo === 'eucalipto' ? 8 : 9, 2.5 * e, { extra: fruto });
  if (completo) ramo(k, t, [x, y], meio(ang + 0.55, L2, 0.14), dir(ang + 0.55, L2), 6, 2.1 * e, { extra: fruto });
  if (!temFlor(mo) || mo === 'oliveira') return;
  if (mo === 'roma') {
    roma(k, t, x + Math.cos(ang + 0.25) * 3 * e, y + Math.sin(ang + 0.25) * 3 * e + 1.5 * e, 2.3 * e, t.c.flor);
    if (completo) campo(k, t, x + Math.cos(ang - 0.4) * 7 * e, y + Math.sin(ang - 0.4) * 7 * e, 1.1 * e, t.c.flor2, j);
    return;
  }
  if (mo === 'limao') {
    limao(k, t, x + Math.cos(ang + 0.3) * 4 * e, y + Math.sin(ang + 0.3) * 4 * e + 1.2 * e, 2.4 * e, t.c.flor, ang + 1.2);
    campo(k, t, x + Math.cos(ang - 0.3) * 8 * e, y + Math.sin(ang - 0.3) * 8 * e, 1.0 * e, t.c.flor3, j);
    return;
  }
  flor(k, t, x, y, 2.4 * e, j);
  flor(k, t, x + Math.cos(ang + 0.3) * 4.6 * e, y + Math.sin(ang + 0.3) * 4.6 * e, 1.5 * e, j + 1);
  if (completo) {
    flor(k, t, x + Math.cos(ang - 0.25) * 8.2 * e, y + Math.sin(ang - 0.25) * 8.2 * e, 1.0 * e, j + 2);
    botao(k, t, x + Math.cos(ang - 0.12) * 12.5 * e, y + Math.sin(ang - 0.12) * 12.5 * e, ang - 0.25, 1.5 * e, t.c.flor2);
    botao(k, t, x + Math.cos(ang + 0.55) * 9 * e, y + Math.sin(ang + 0.55) * 9 * e, ang + 0.7, 1.3 * e, t.c.flor);
  }
}

// ——— composições ———
/** Tamanho dos motivos: 1 num painel de 4,2 cm; cresce um pouco nos formatos maiores. */
const unidade = (W: number, H: number) => Math.min(2.3, Math.max(1.2, Math.min(W / 42, H / 80)));

/** Faixa de cada lado reservada para o desenho, em mm. */
function reserva(m: Moldura, W: number, H: number, e = 1): { lado: number; topo: number; base: number } {
  const u = unidade(W, H) * e;
  switch (m.composicao) {
    case 'canto': return { lado: 4.5, topo: 9 * u + 2, base: 6 * u + 2 };
    case 'raminho': return { lado: 4.5, topo: (m.motivo === 'passaro' ? 12 : 10) * u + 2.5, base: 4.5 };
    case 'coroa': return { lado: 4.5, topo: 16 * u + 3, base: 4.5 };
    case 'meialua': return { lado: 4.5, topo: 4.5, base: Math.min(W * 0.3, 18 * u) * 0.62 + 4 * u + 2 };
    case 'vinhas': return { lado: 7 * u + 1, topo: 6 * u, base: 6 * u };
    case 'friso': return { lado: 4.5, topo: 7 * u + 2, base: 7 * u + 2 };
    case 'espalhado': return { lado: 6.5 * u + 1, topo: 8 * u + 2, base: 8 * u + 2 };
    case 'pendente': return { lado: 4.5, topo: 13 * u + 2, base: 4.5 };
    case 'vinheta': return { lado: 6, topo: 12 * u + 4, base: 7 };
    case 'filete': return { lado: 6.5, topo: 9 + 2 * u, base: 8 };
    case 'trelica': return { lado: 4.5 * u + 3, topo: 4.5 * u + 4, base: 4.5 * u + 4 };
    case 'recorte': return { lado: 7.5, topo: 11 * u + 4, base: 8.5 };
    case 'jerusalem': return { lado: 4.5, topo: 7 * u + 2, base: 13 * u + 3 };
    case 'buque': return { lado: 4.5, topo: 5, base: 19 * u + 2 };
    case 'pontos': return { lado: 5.5 * u + 1, topo: 7 * u + 2, base: 7 * u + 2 };
    case 'estrelas': return { lado: 5.5 * u + 1, topo: 8 * u + 2, base: 6 * u + 2 };
    case 'lateral': return { lado: 6.5 * u + 1, topo: 5 * u, base: 5 * u };
    case 'arco': {
      // menor (e < 1): borda mais fina e arco mais baixo (elipse), para sobrar espaço
      const ee = 3.5 - (1 - e) * 2.5, r = (W - 2 * ee) / 2, ry = r * e, ri = r - 1.4, hw = ri * (0.86 + (1 - e) * 0.3);
      return { lado: W / 2 - hw + 1, topo: ee + ry - (ry - 1.4) * Math.sqrt(1 - (hw / ri) ** 2) + 2, base: ee + 3.5 };
    }
  }
}

/** Área livre para o texto (frações do painel), como a do convite. */
export function areaMoldura(m: Moldura, Lmm: number, Amm: number, escala = 1) {
  const r = reserva(m, Lmm, Amm, escala);
  return { x0: r.lado / Lmm, x1: 1 - r.lado / Lmm, y0: r.topo / Amm, y1: 1 - r.base / Amm };
}

export type TipoFace = 'reza' | 'capa-monograma' | 'capa-nomes' | 'vazio' | string;

/** Retângulo em linha fina, com os cantos recortados para dentro (raio rc) se pedido. */
function filete(k: Caneta, x0: number, y0: number, x1: number, y1: number, rc = 0) {
  if (rc <= 0) { k.m(x0, y0); k.l(x1, y0); k.l(x1, y1); k.l(x0, y1); k.fecha(); return; }
  const q = 0.5523 * rc;
  k.m(x0 + rc, y0); k.l(x1 - rc, y0); k.c(x1 - rc, y0 + q, x1 - q, y0 + rc, x1, y0 + rc);
  k.l(x1, y1 - rc); k.c(x1 - q, y1 - rc, x1 - rc, y1 - q, x1 - rc, y1);
  k.l(x0 + rc, y1); k.c(x0 + rc, y1 - q, x0 + q, y1 - rc, x0, y1 - rc);
  k.l(x0, y0 + rc); k.c(x0 + q, y0 + rc, x0 + rc, y0 + q, x0 + rc, y0); k.fecha();
}
/** Recorta um segmento de reta ao retângulo (Liang–Barsky). */
function recorta(x0: number, y0: number, x1: number, y1: number, r: [number, number, number, number]): [number, number, number, number] | null {
  let t0 = 0, t1 = 1; const dx = x1 - x0, dy = y1 - y0;
  for (const [p, q] of [[-dx, x0 - r[0]], [dx, r[2] - x0], [-dy, y0 - r[1]], [dy, r[3] - y0]] as Array<[number, number]>) {
    if (p === 0) { if (q < 0) return null; continue; }
    const tt = q / p;
    if (p < 0) { if (tt > t1) return null; if (tt > t0) t0 = tt; } else { if (tt < t0) return null; if (tt < t1) t1 = tt; }
  }
  return [x0 + t0 * dx, y0 + t0 * dy, x0 + t1 * dx, y0 + t1 * dy];
}

/** Silhueta das muralhas de Jerusalém em linha fina (desenho próprio, simplificado). Base em y, largura w. */
function jerusalem(k: Caneta, t: Tinta, cx: number, y: number, w: number, h: number) {
  const x0 = cx - w / 2, X = (f: number) => x0 + f * w, Y = (f: number) => y - f * h;
  const cor = t.c.destaque; t = { ...t, lw: t.lw * 1.25 };
  k.pinta(t.papel, cor, t.lw, () => {
    // muralha com ameias
    k.m(X(0.02), Y(0));
    k.l(X(0.02), Y(0.3));
    for (let f = 0.02; f < 0.3; f += 0.04) { k.l(X(f + 0.01), Y(0.3)); k.l(X(f + 0.01), Y(0.36)); k.l(X(f + 0.03), Y(0.36)); k.l(X(f + 0.03), Y(0.3)); }
    // torre de Davi (citadela) com cúpula pequena
    k.l(X(0.3), Y(0.3)); k.l(X(0.3), Y(0.68)); k.l(X(0.33), Y(0.68)); k.l(X(0.33), Y(0.82));
    k.c(X(0.33), Y(0.92), X(0.39), Y(0.92), X(0.39), Y(0.82));
    k.l(X(0.39), Y(0.68)); k.l(X(0.42), Y(0.68)); k.l(X(0.42), Y(0.36));
    // portão em arco
    k.l(X(0.52), Y(0.36)); k.l(X(0.52), Y(0.42)); k.l(X(0.66), Y(0.42)); k.l(X(0.66), Y(0.36));
    for (let f = 0.66; f < 0.96; f += 0.04) { k.l(X(f + 0.01), Y(0.36)); k.l(X(f + 0.01), Y(0.3)); k.l(X(f + 0.03), Y(0.3)); k.l(X(f + 0.03), Y(0.36)); }
    k.l(X(0.98), Y(0.36)); k.l(X(0.98), Y(0)); k.fecha();
  });
  // porta do portão
  k.pinta(null, cor, t.lw * 0.8, () => { k.m(X(0.555), Y(0)); k.l(X(0.555), Y(0.2)); k.c(X(0.555), Y(0.3), X(0.625), Y(0.3), X(0.625), Y(0.2)); k.l(X(0.625), Y(0)); });
  // cúpula ao fundo e casinhas
  k.pinta(null, cor, t.lw * 0.8, () => {
    k.m(X(0.44), Y(0.42)); k.l(X(0.44), Y(0.5)); k.c(X(0.44), Y(0.5) - w * 0.075, X(0.56), Y(0.5) - w * 0.075, X(0.56), Y(0.5)); k.l(X(0.56), Y(0.42)); k.m(X(0.5), Y(0.5) - w * 0.056); k.l(X(0.5), Y(0.5) - w * 0.072);
    k.m(X(0.7), Y(0.36)); k.l(X(0.7), Y(0.5)); k.l(X(0.78), Y(0.5)); k.l(X(0.78), Y(0.36));
    k.m(X(0.12), Y(0.36)); k.l(X(0.12), Y(0.46)); k.c(X(0.12), Y(0.54), X(0.2), Y(0.54), X(0.2), Y(0.46)); k.l(X(0.2), Y(0.36));
  });
  // janelinhas
  k.pinta(null, cor, t.lw * 0.6, () => { for (const f of [0.345, 0.375]) { k.m(X(f), Y(0.5)); k.l(X(f), Y(0.56)); } });
  // ciprestes
  for (const [f, s] of [[0.24, 1], [0.86, 0.85], [0.91, 0.7]] as Array<[number, number]>) {
    k.pinta(t.papel, cor, t.lw * 0.8, () => { k.m(X(f), Y(0.36)); k.c(X(f) - h * 0.1 * s, Y(0.5), X(f) - h * 0.06 * s, Y(0.36 + 0.5 * s), X(f), Y(0.36 + 0.6 * s)); k.c(X(f) + h * 0.06 * s, Y(0.36 + 0.5 * s), X(f) + h * 0.1 * s, Y(0.5), X(f), Y(0.36)); k.fecha(); });
  }
  // chão
  k.pinta(null, cor, t.lw * 0.8, () => { k.m(cx - w * 0.56, y); k.l(cx + w * 0.56, y); });
}

/** Desenha a moldura num painel. (x, y) = canto inferior esquerdo, em pontos; L, A em pontos. escala < 1 deixa o desenho menor. */
export function desenhaMoldura(pc: Pincel, m: Moldura, c: Cores, x: number, y: number, L: number, A: number, tipo: TipoFace, coroa = false, escala = 1) {
  const k = new Caneta(pc);
  const W = L / MM, H = A / MM;
  const e = escala, u = unidade(W, H) * e;
  const papel = m.composicao === 'arco' && m.paleta.cartao ? c.cartao : c.fundo ?? BRANCO;
  const t: Tinta = { m, c, u, lw: 0.08 * Math.sqrt(unidade(W, H)), papel };
  const rnd = sorteio(semente(m.id));
  pc.salva();
  // origem no canto de cima à esquerda, y para baixo, em mm
  k.matriz(MM, 0, 0, -MM, x, y + A, () => {
    k.s = 1;
    const espelhoX = (fn: () => void) => k.matriz(-1, 0, 0, 1, W, 0, fn);
    const espelhoY = (fn: () => void) => k.matriz(1, 0, 0, -1, 0, H, fn);
    switch (m.composicao) {
      case 'canto': {
        // um ramo que entra pelo canto de cima, assimétrico, e um eco pequeno no canto de baixo
        arranjo(k, t, 3.2 * u, 3.6 * u, 0.12, u * 0.95, 0);
        arranjo(k, t, 3.2 * u, 3.6 * u, Math.PI / 2 - 0.2, u * 0.7, 1, false);
        espelhoX(() => espelhoY(() => arranjo(k, t, 3 * u, 3 * u, 0.25, u * 0.55, 2, false)));
        break;
      }
      case 'raminho': {
        const cx = W / 2, y0 = 5.8 * u;
        if (m.motivo === 'passaro') {
          // galhinho fino na horizontal, com dois passarinhos pousados
          for (const l of [-1, 1]) ramo(k, t, [cx, y0 + 2.2 * u], [cx + l * 8 * u, y0 + 3.2 * u], [cx + l * 15 * u, y0 + 1.4 * u], 8, 2 * u, { tipo: 'fina' });
          passaro(k, t, cx - 5 * u, y0 + 0.2 * u, 3.6 * u, c.flor, 1);
          passaro(k, t, cx + 5 * u, y0 + 0.4 * u, 3.4 * u, c.flor2, -1);
          flor(k, t, cx, y0 + 2.4 * u, 1.1 * u, 1);
          flor(k, t, cx - 11 * u, y0 + 2.6 * u, 0.8 * u, 2);
          flor(k, t, cx + 11.5 * u, y0 + 2.2 * u, 0.8 * u, 0);
        } else {
          espelhoX(() => arranjo(k, t, cx, y0, -0.08, u * 0.78, 1, true));
          arranjo(k, t, cx, y0, -0.08, u * 0.78, 0, true);
          if (temFlor(m.motivo)) flor(k, t, cx, y0, 2.3 * u * 0.85, 0);
        }
        break;
      }
      case 'coroa': {
        // coroinha redonda: dois ramos fazendo o círculo e um laço de flores embaixo
        const R = Math.min(W * 0.2, 7 * u), cx = W / 2, cy = 3 * u + R + 1;
        for (const l of [-1, 1]) {
          const pts: Pt[] = [[cx + l * 0.6, cy + R], [cx + l * R * 1.35, cy + R * 0.25], [cx + l * R * 0.3, cy - R * 0.98]];
          ramo(k, t, pts[0], [cx + l * R * 1.05, cy + R * 1.05], [cx + l * R, cy], 6, 1.9 * u, { abre: 0.55 });
          ramo(k, t, [cx + l * R, cy], [cx + l * R * 0.98, cy - R * 0.95], pts[2], 6, 1.7 * u, { abre: 0.55, ini: 0.05 });
        }
        if (temFlor(m.motivo)) {
          flor(k, t, cx, cy + R, 1.7 * u, 0);
          flor(k, t, cx - 2.8 * u, cy + R - 0.5 * u, 1.05 * u, 1);
          flor(k, t, cx + 2.8 * u, cy + R - 0.4 * u, 1.0 * u, 2);
        } else if (m.motivo === 'oliveira') { flor(k, t, cx - 1, cy + R, 1.9 * u, 0); }
        else k.pinta(c.folha2, null, 0, () => k.circ(cx, cy + R, 0.4 * u));
        break;
      }
      case 'meialua': {
        // meia coroa embaixo, aberta para cima
        const R = Math.min(W * 0.3, 18 * u), cx = W / 2, cy = H - 4 * u - R;
        for (const l of [-1, 1]) {
          const a0 = Math.PI / 2, a1 = Math.PI / 2 + l * 1.25;
          const P0: Pt = [cx + Math.cos(a0) * R + l * 0.5, cy + Math.sin(a0) * R], P2: Pt = [cx + Math.cos(a1) * R, cy + Math.sin(a1) * R];
          const am = (a0 + a1) / 2, P1: Pt = [cx + Math.cos(am) * R * 1.12, cy + Math.sin(am) * R * 1.12];
          if (m.motivo === 'samambaia') samambaia(k, t, P0, P1, P2, 1.9 * u);
          else if (m.motivo === 'mosquitinho') { ramo(k, t, P0, P1, P2, 7, 1.8 * u, { tipo: 'fina' }); for (let i = 0; i < 4; i++) { const q = quad(P0, P1, P2, 0.25 + i * 0.22); mosquitinho(k, t, q.x, q.y, q.ang + (l < 0 ? 0.5 : -0.5), 9 * u * (1 - i * 0.12), rnd); } }
          else ramo(k, t, P0, P1, P2, 9, 2.2 * u);
        }
        if (temFlor(m.motivo)) {
          flor(k, t, cx, cy + R, 2.2 * u, 0);
          flor(k, t, cx - 4 * u, cy + R - 0.6 * u, 1.5 * u, 1);
          flor(k, t, cx + 4.2 * u, cy + R - 0.5 * u, 1.3 * u, 2);
          flor(k, t, cx - 9 * u, cy + R - 2.4 * u, 1.0 * u, 3);
          flor(k, t, cx + 9.5 * u, cy + R - 2.6 * u, 0.9 * u, 4);
        } else k.pinta(c.folha2, null, 0, () => k.circ(cx, cy + R + 0.3, 0.45 * u));
        break;
      }
      case 'arco': {
        const ee = 3.5 - (1 - e) * 2.5, r = (W - 2 * ee) / 2, ry = r * e, kk = 0.5523, ym = ee + ry;
        const arco = (d: number) => {
          const rr = r - d, rv = ry - d, x0 = ee + d, x1 = W - ee - d, yb = H - ee - d;
          k.m(x0, yb); k.l(x1, yb); k.l(x1, ym);
          k.c(x1, ym - rv * kk, W / 2 + rr * kk, ym - rv, W / 2, ym - rv);
          k.c(W / 2 - rr * kk, ym - rv, x0, ym - rv * kk, x0, ym); k.fecha();
        };
        if (m.paleta.cartao) k.pinta(c.cartao, null, 0, () => arco(0));
        k.pinta(null, c.destaque, t.lw * 1.1, () => arco(1.4));
        // trepadeira subindo pela esquerda e um raminho no alto do arco
        const xL = ee + 1.4, yb = H - ee - 1.4;
        ramo(k, t, [xL + 0.2, yb - 2], [xL - 1.6 * u, (yb + ym) / 2], [xL + 0.3, ym + 4], 9, 2 * u, { abre: 0.7 });
        if (temFlor(m.motivo)) { flor(k, t, xL + 0.8 * u, yb - 3 * u, 1.6 * u, 0); flor(k, t, xL + 1.6 * u, yb - 6.5 * u, 1.0 * u, 1); botao(k, t, xL + 0.4, ym + 6, -1.4, 1.3 * u, c.flor2); }
        const yt = ym - ry + 1.4;
        for (const l of [-1, 1]) ramo(k, t, [W / 2, yt], [W / 2 + l * 4 * u * e, yt - 0.6 * u * e], [W / 2 + l * 8 * u * e, yt + 1.2 * u * e], 5, 1.6 * u * e);
        if (temFlor(m.motivo)) flor(k, t, W / 2, yt, 1.4 * u * e, 2); else k.pinta(c.folha2, null, 0, () => k.circ(W / 2, yt, 0.4 * u));
        break;
      }
      case 'vinhas': {
        // trepadeira fina subindo pelas laterais, com flores a cada trecho
        for (const l of [0, 1]) {
          const X = (v: number) => (l ? W - v : v);
          const trechos = Math.max(3, Math.round((H - 8 * u) / (24 * u)));
          const passo = (H - 6 * u) / trechos;
          for (let i = 0; i < trechos; i++) {
            const ya = H - 3 * u - i * passo, yb = ya - passo;
            const desvio = (i + l) % 2 ? 3.6 * u : 1.4 * u;
            ramo(k, t, [X(2.6 * u), ya], [X(2.6 * u + desvio), (ya + yb) / 2], [X(2.6 * u), yb + 1], 6, 2.1 * u, { abre: 0.75, ponta: false });
            if (temFlor(m.motivo)) flor(k, t, X(2.8 * u), yb + 1, (m.motivo === 'hortensia' ? 2.2 : 1.4) * u, i + l);
            else k.pinta(c.folha2, null, 0, () => k.circ(X(2.6 * u), yb + 1, 0.35 * u));
          }
        }
        break;
      }
      case 'friso': {
        // guirlanda fina de folhinhas em cima e embaixo, saindo de um centro pequeno
        const faixa = (yy: number, sobe: number) => {
          const cx = W / 2;
          for (const l of [-1, 1]) {
            const xa = cx + l * 1.6 * u, xb = l < 0 ? 5 : W - 5;
            ramo(k, t, [xa, yy], [(xa + xb) / 2, yy - sobe * 1.1 * u], [xb, yy + sobe * 0.4 * u], Math.max(5, Math.floor(Math.abs(xb - xa) / (2.6 * u))), (m.motivo === 'eucalipto' ? 2.1 : 2.3) * u, { abre: m.motivo === 'eucalipto' ? 1.2 : 0.75 });
          }
          if (temFlor(m.motivo)) flor(k, t, cx, yy, 1.4 * u, 0);
          else { k.pinta(c.destaque, null, 0, () => k.circ(cx, yy, 0.5 * u)); k.pinta(null, c.destaque, t.lw * 0.7, () => k.circ(cx, yy, 1.1 * u)); }
        };
        faixa(4.6 * u, 1); faixa(H - 4.6 * u, -1);
        break;
      }
      case 'espalhado': {
        // motivos pequenos soltos pela borda, mais juntinhos nos cantos (sem tocar no texto)
        const r0 = reserva(m, W, H, e), itens: Pt[] = [];
        const dentro = (px: number, py: number) => px > r0.lado - 1 && px < W - r0.lado + 1 && py > r0.topo - 1 && py < H - r0.base + 1;
        let tent = 0;
        const n = Math.round((W + H) * 0.5 / u);
        while (itens.length < n && tent++ < 4000) {
          const px = 1.5 + rnd() * (W - 3), py = 1.5 + rnd() * (H - 3);
          if (dentro(px, py)) continue;
          const borda = Math.min(px, W - px, py, H - py);
          if (rnd() < borda / (9 * u)) continue;
          if (itens.some(([a, b]) => Math.hypot(a - px, b - py) < 4.2 * u)) continue;
          itens.push([px, py]);
        }
        itens.forEach(([px, py], i) => {
          const kind = i % 5, ang = rnd() * Math.PI * 2;
          if (kind === 0 || kind === 3) { flor(k, t, px, py, (1.3 + rnd() * 0.6) * u, i); folha(k, t, px, py, ang, 2.4 * u, c.folha, folhaDo(m.motivo)); }
          else if (kind === 1) { const a = ang; ramo(k, t, [px, py], [px + Math.cos(a + 0.3) * 2.5 * u, py + Math.sin(a + 0.3) * 2.5 * u], [px + Math.cos(a) * 5 * u, py + Math.sin(a) * 5 * u], 4, 1.6 * u); }
          else if (kind === 2) folha(k, t, px, py, ang, 2.2 * u, c.folha, folhaDo(m.motivo));
          else k.pinta(i % 2 ? c.flor2 : c.miolo, null, 0, () => k.circ(px, py, 0.35 * u));
        });
        break;
      }
      case 'pendente': {
        // galho fino ao longo do topo, com frutas penduradas em alturas diferentes
        const y0 = 2.2 * u;
        ramo(k, t, [-1, y0 + 0.6 * u], [W * 0.5, y0 - 1.4 * u], [W + 1, y0 + 1.4 * u], Math.round(W / (3.2 * u)), 2.3 * u, { ponta: false });
        const pontos = W > 90 ? [0.12, 0.27, 0.43, 0.6, 0.76, 0.9] : [0.16, 0.38, 0.62, 0.84];
        pontos.forEach((f, i) => {
          const q = quad([-1, y0 + 0.6 * u], [W * 0.5, y0 - 1.4 * u], [W + 1, y0 + 1.4 * u], f);
          const queda = (i % 2 ? 4.2 : 6.8) * u - (i === 1 ? 1 : 0) * u;
          linha(k, t, c.folha2, () => { k.m(q.x, q.y); k.c(q.x + 0.4 * u, q.y + queda * 0.4, q.x - 0.3 * u, q.y + queda * 0.7, q.x, q.y + queda); }, 0.75);
          folha(k, t, q.x, q.y + queda * 0.45, i % 2 ? 0.5 : Math.PI - 0.5, 2 * u, c.folha, 'lanceolada');
          const r = (i % 2 ? 1.9 : 2.3) * u;
          if (m.motivo === 'roma') roma(k, t, q.x, q.y + queda + r * 0.5, r, i % 3 === 1 ? c.flor2 : c.flor);
          else if (m.motivo === 'limao') limao(k, t, q.x, q.y + queda + r * 0.55, r * 1.05, i % 3 === 1 ? c.flor2 : c.flor, Math.PI / 2 + (i % 2 ? 0.25 : -0.2));
          else flor(k, t, q.x, q.y + queda + r * 0.4, r * 0.7, i);
        });
        if (m.motivo === 'limao') for (const f of [0.27, 0.73]) { const q = quad([-1, y0 + 0.6 * u], [W * 0.5, y0 - 1.4 * u], [W + 1, y0 + 1.4 * u], f); campo(k, t, q.x, q.y - 0.6 * u, 0.9 * u, c.flor3, f * 9); }
        break;
      }
      case 'vinheta': {
        // filete duplo fininho e uma ilustração pequena no alto
        k.pinta(null, c.destaque, t.lw * 1.2, () => filete(k, 3, 3, W - 3, H - 3));
        k.pinta(null, c.destaque, t.lw * 0.7, () => filete(k, 4.1, 4.1, W - 4.1, H - 4.1));
        const cx = W / 2, cy = 4.1 + 6.5 * u;
        if (m.motivo === 'roma') {
          for (const l of [-1, 1]) ramo(k, t, [cx, cy - 2 * u], [cx + l * 2.5 * u, cy - 3.5 * u], [cx + l * 5.5 * u, cy - 3 * u], 3, 2 * u);
          roma(k, t, cx, cy, 3.4 * u, c.flor);
        } else {
          for (const l of [-1, 1]) ramo(k, t, [cx, cy], [cx + l * 4.5 * u, cy - 1.5 * u], [cx + l * 9 * u, cy + 0.2 * u], 7, 2 * u);
          if (temFlor(m.motivo)) flor(k, t, cx, cy, 1.6 * u, 0); else k.pinta(c.destaque, null, 0, () => k.circ(cx, cy, 0.5 * u));
        }
        k.pinta(c.destaque, null, 0, () => k.circ(W / 2, H - 4.1, 0.45));
        break;
      }
      case 'filete': {
        // linha dupla fina com cantos recortados e pequenos losangos no meio das bordas
        k.pinta(null, c.destaque, t.lw * 1.3, () => filete(k, 3, 3, W - 3, H - 3));
        k.pinta(null, c.destaque, t.lw * 0.7, () => filete(k, 4.4, 4.4, W - 4.4, H - 4.4, 3.2));
        const los = (cx: number, cy: number, r: number) => k.pinta(c.destaque, null, 0, () => { k.m(cx, cy - r); k.l(cx + r * 0.6, cy); k.l(cx, cy + r); k.l(cx - r * 0.6, cy); k.fecha(); });
        for (const [cx, cy] of [[3, 3], [W - 3, 3], [3, H - 3], [W - 3, H - 3]] as Pt[]) k.pinta(c.destaque, null, 0, () => k.circ(cx, cy, 0.45));
        los(W / 2, 3, 1.1); los(W / 2, H - 3, 1.1);
        // pequeno ornamento no alto: dois traços que se abrem, como bico de pena
        const cy = 4.4 + 3 * u;
        k.pinta(null, c.destaque, t.lw * 0.8, () => {
          for (const l of [-1, 1]) { k.m(W / 2 + l * 1.4 * u, cy); k.c(W / 2 + l * 4 * u, cy - 1.4 * u, W / 2 + l * 7 * u, cy + 1 * u, W / 2 + l * 9 * u, cy - 0.3 * u); }
        });
        los(W / 2, cy, 0.9 * u);
        break;
      }
      case 'trelica': {
        // treliça fininha numa faixa em volta (linhas a 45°, recortadas à faixa)
        const b = 4.5 * u, o = 2.2, p = 2.6 * u;
        const faixas: Array<[number, number, number, number]> = [[o, o, W - o, o + b], [o, H - o - b, W - o, H - o], [o, o + b, o + b, H - o - b], [W - o - b, o + b, W - o, H - o - b]];
        k.pinta(null, c.destaque, t.lw * 0.9, () => {
          for (const f of faixas) {
            for (let s = -H; s < W + H; s += p) {
              for (const dir of [1, -1]) {
                const seg = dir > 0 ? recorta(s, 0, s + H, H, f) : recorta(s, H, s + H, 0, f);
                if (seg) { k.m(seg[0], seg[1]); k.l(seg[2], seg[3]); }
              }
            }
          }
        });
        k.pinta(null, c.destaque, t.lw * 1.1, () => { filete(k, o, o, W - o, H - o); filete(k, o + b, o + b, W - o - b, H - o - b); });
        if (m.motivo !== 'nenhum') {
          const cx = W / 2, yy = o + b + 0.2;
          k.pinta(c.fundo ?? BRANCO, null, 0, () => { k.m(cx - 7 * u, o + b - 0.05); k.l(cx + 7 * u, o + b - 0.05); k.l(cx + 7 * u, o + b + 0.05); k.l(cx - 7 * u, o + b + 0.05); k.fecha(); });
          const t2 = { ...t, m: { ...m, estilo: 'aguada' as Estilo } };
          for (const l of [-1, 1]) ramo(k, t2, [cx, yy], [cx + l * 3.5 * u, yy - 1.2 * u], [cx + l * 7 * u, yy + 0.4 * u], 6, 1.8 * u);
          k.pinta(c.folha2, null, 0, () => k.circ(cx, yy, 0.45 * u));
        }
        break;
      }
      case 'recorte': {
        // borda rendada como papel recortado: arcos, furinhos e uma romã no alto
        const o = 2.6, d = 4.2, rr = 1.6;
        k.pinta(null, c.destaque, t.lw * 1.1, () => filete(k, o, o, W - o, H - o));
        k.pinta(null, c.destaque, t.lw * 0.9, () => {
          const lado = (xa: number, ya: number, xb: number, yb: number, nx: number, ny: number) => {
            const L = Math.hypot(xb - xa, yb - ya), n = Math.max(2, Math.round(L / (2 * rr))), dx = (xb - xa) / n, dy = (yb - ya) / n;
            k.m(xa, ya);
            for (let i = 0; i < n; i++) {
              const sx = xa + dx * i, sy = ya + dy * i;
              k.c(sx + dx * 0.05 + nx * rr * 1.3, sy + dy * 0.05 + ny * rr * 1.3, sx + dx * 0.95 + nx * rr * 1.3, sy + dy * 0.95 + ny * rr * 1.3, sx + dx, sy + dy);
            }
          };
          lado(o + d, o + d, W - o - d, o + d, 0, 1); lado(W - o - d, o + d, W - o - d, H - o - d, -1, 0);
          lado(W - o - d, H - o - d, o + d, H - o - d, 0, -1); lado(o + d, H - o - d, o + d, o + d, 1, 0);
          // furinhos
          const furos = (xa: number, ya: number, xb: number, yb: number) => {
            const L = Math.hypot(xb - xa, yb - ya), n = Math.max(2, Math.round(L / (2 * rr)));
            for (let i = 0; i < n; i++) { const f = (i + 0.5) / n; k.circ(xa + (xb - xa) * f, ya + (yb - ya) * f, 0.35); }
          };
          furos(o + d, o + d * 0.55, W - o - d, o + d * 0.55); furos(o + d, H - o - d * 0.55, W - o - d, H - o - d * 0.55);
          furos(o + d * 0.55, o + d, o + d * 0.55, H - o - d); furos(W - o - d * 0.55, o + d, W - o - d * 0.55, H - o - d);
        });
        for (const [cx, cy] of [[o + d, o + d], [W - o - d, o + d], [o + d, H - o - d], [W - o - d, H - o - d]] as Pt[]) estrela(k, t, cx, cy, 1.4, c.destaque, -Math.PI / 2);
        const cx = W / 2, cy = o + d + 5.5 * u;
        for (const l of [-1, 1]) ramo(k, t, [cx, cy - 1.6 * u], [cx + l * 3 * u, cy - 3 * u], [cx + l * 6 * u, cy - 2.2 * u], 4, 1.9 * u);
        roma(k, t, cx, cy, 3 * u, c.flor);
        break;
      }
      case 'jerusalem': {
        const w = Math.min(W - 8, 64 * u), h = 11 * u;
        jerusalem(k, t, W / 2, H - 3.2 * u, w, h);
        // raminho de oliveira bem pequeno no alto
        const cy = 4.5 * u;
        for (const l of [-1, 1]) ramo(k, t, [W / 2, cy], [W / 2 + l * 4 * u, cy - 1.2 * u], [W / 2 + l * 8 * u, cy + 0.3 * u], 6, 1.9 * u, { tipo: 'oliva' });
        azeitona(k, t, W / 2, cy + 0.6 * u, 0.7 * u, 0.4, c.flor);
        break;
      }
      case 'buque': {
        // buquê pequeno, hastes cruzadas e um laço fino
        const cx = W / 2, yb = H - 3.5 * u, yn = yb - 5 * u;
        if (m.motivo === 'lavanda') {
          for (const [d, L] of [[-0.42, 13], [-0.2, 15.5], [0, 16.5], [0.2, 15], [0.42, 12.5]] as Array<[number, number]>) lavanda(k, t, cx + d * 2 * u, yb, -Math.PI / 2 + d, L * u);
        } else {
          // hastes que se juntam no laço e se abrem em leque, com folhas e botões entre as flores
          const hastes: Array<[number, number, string]> = [[-0.66, 8.5, 'f'], [-0.44, 11.5, 'b'], [-0.24, 10.5, 'f'], [-0.02, 13, 'F'], [0.2, 10.8, 'f'], [0.42, 12, 'b'], [0.64, 8.8, 'f']];
          hastes.forEach(([d, L, tipo], i) => {
            const a = -Math.PI / 2 + d, px = cx + Math.cos(a) * L * u, py = yn + 1.5 * u + Math.sin(a) * L * u;
            const p0: Pt = [cx + d * 1.4 * u, yb + 0.5 * u], p1: Pt = [cx + d * 0.4 * u, yn + 0.5 * u];
            haste(k, t, p0, p1, [px, py], t.lw * 2.2);
            if (tipo === 'b') botao(k, t, px, py, a, 1.6 * u, c.flor2);
            else flor(k, t, px, py, (tipo === 'F' ? 2.3 : 1.6) * u, i);
          });
          for (const [l, a, s] of [[-1, -2.2, 3.4], [1, -0.95, 3.2], [-1, -2.75, 2.6], [1, -0.4, 2.5]] as Array<[number, number, number]>) folha(k, t, cx + l * 0.6 * u, yn - 0.5 * u, a, s * u, l < 0 ? c.folha : mistura(c.folha, c.folha2, 0.2), folhaDo(m.motivo));
        }
        // laço
        const lc = mistura(c.destaque, c.fundo ?? BRANCO, 0.25);
        k.pinta(null, lc, t.lw * 0.9, () => {
          k.m(cx, yn + 0.2); k.c(cx - 3 * u, yn - 2.2 * u, cx - 3.4 * u, yn + 1.4 * u, cx, yn + 0.2);
          k.m(cx, yn + 0.2); k.c(cx + 3 * u, yn - 2.2 * u, cx + 3.4 * u, yn + 1.4 * u, cx, yn + 0.2);
          k.m(cx, yn + 0.2); k.c(cx - 0.8 * u, yn + 2 * u, cx - 2.2 * u, yn + 3.4 * u, cx - 2.8 * u, yn + 4.5 * u);
          k.m(cx, yn + 0.2); k.c(cx + 0.9 * u, yn + 2 * u, cx + 1.8 * u, yn + 3.6 * u, cx + 2.6 * u, yn + 4.3 * u);
        });
        break;
      }
      case 'pontos': {
        // bolinhas de aquarela, pequenas e soltas, mais nos cantos
        const r0 = reserva(m, W, H, e), cores = [c.flor, c.flor2, c.flor3, c.miolo];
        const itens: Array<[number, number, number]> = [];
        let tent = 0; const n = Math.round((W + H) * 0.42 / u);
        while (itens.length < n && tent++ < 5000) {
          const px = 1 + rnd() * (W - 2), py = 1 + rnd() * (H - 2);
          if (px > r0.lado - 0.5 && px < W - r0.lado + 0.5 && py > r0.topo - 0.5 && py < H - r0.base + 0.5) continue;
          const borda = Math.min(px, W - px, py, H - py);
          if (rnd() < borda / (7 * u)) continue;
          const canto = Math.min(Math.hypot(px, py), Math.hypot(W - px, py), Math.hypot(px, H - py), Math.hypot(W - px, H - py));
          const r = (0.3 + rnd() * 0.75 + (canto < 16 * u ? rnd() * 0.6 : 0)) * u;
          if (itens.some(([a, b, rr]) => Math.hypot(a - px, b - py) < r + rr + 0.8 * u)) continue;
          itens.push([px, py, r]);
        }
        itens.forEach(([px, py, r], i) => {
          const cor = cores[i % cores.length];
          k.pinta(cor, null, 0, () => k.circ(px, py, r));
          k.pinta(mistura(cor, BRANCO, 0.35), null, 0, () => k.circ(px - r * 0.22, py - r * 0.22, r * 0.55));
        });
        break;
      }
      case 'estrelas': {
        // estrelinhas em traço e brilhos, com uma lua fina num canto
        const r0 = reserva(m, W, H, e), itens: Pt[] = [];
        let tent = 0; const n = Math.round((W + H) * 0.2 / u);
        while (itens.length < n && tent++ < 3000) {
          const px = 2 + rnd() * (W - 4), py = 2 + rnd() * (H - 4);
          if (px > r0.lado - 1 && px < W - r0.lado + 1 && py > r0.topo - 1 && py < H - r0.base + 1) continue;
          if (px > W - 16 * u && py < 14 * u) continue;
          if (rnd() < Math.min(px, W - px, py, H - py) / (8 * u)) continue;
          if (itens.some(([a, b]) => Math.hypot(a - px, b - py) < 5 * u)) continue;
          itens.push([px, py]);
        }
        itens.forEach(([px, py], i) => {
          if (i % 3 === 0) estrela(k, t, px, py, (1 + rnd() * 0.6) * u, c.destaque, -Math.PI / 2 + rnd() * 0.5);
          else if (i % 3 === 1) brilho(k, px, py, (0.8 + rnd() * 0.5) * u, c.flor);
          else k.pinta(c.flor2, null, 0, () => k.circ(px, py, 0.4 * u));
        });
        // lua crescente fina
        const lx = W - 8 * u, ly = 7 * u, R = 3.6 * u;
        k.pinta(mistura(c.flor, BRANCO, 0.35), c.destaque, t.lw, () => {
          k.m(lx + R * 0.2, ly - R); k.c(lx - R * 1.3, ly - R * 0.8, lx - R * 1.3, ly + R * 0.8, lx + R * 0.2, ly + R);
          k.c(lx - R * 0.55, ly + R * 0.45, lx - R * 0.55, ly - R * 0.45, lx + R * 0.2, ly - R); k.fecha();
        });
        break;
      }
      case 'lateral': {
        // um ramo comprido subindo pela esquerda, e um eco pequeno no canto oposto
        const x0 = 3.2 * u;
        ramo(k, t, [x0 + 1, H - 2.5 * u], [x0 + 4.5 * u, H * 0.55], [x0, H * 0.26], Math.round(H / (5.2 * u)), 2.7 * u, {
          extra: m.motivo === 'oliveira' ? (fx, fy, a, i, lado) => { if (i % 3 === 1) azeitona(k, t, fx + Math.cos(a - lado * 1) * 1.7 * u, fy + Math.sin(a - lado * 1) * 1.7 * u, 0.8 * u, a, i % 2 ? c.flor : c.flor2); } : undefined,
        });
        if (temFlor(m.motivo) && m.motivo !== 'oliveira') { flor(k, t, x0 + 2 * u, H * 0.62, 1.8 * u, 0); flor(k, t, x0 + 1.5 * u, H * 0.4, 1.2 * u, 1); }
        espelhoX(() => ramo(k, t, [x0 * 0.6, 3 * u], [x0 + 3 * u, 6 * u], [x0 * 0.8, 13 * u], 5, 2.1 * u, { tipo: folhaDo(m.motivo) }));
        break;
      }
    }
    if (coroa && tipo === 'capa-monograma') {
      // meia coroa fina de folhinhas em volta do monograma
      const R = Math.min(W, H) * 0.3, cx = W / 2, cy = H / 2;
      for (const l of [-1, 1]) ramo(k, t, [cx + l * R * 0.1, cy + R], [cx + l * R * 1.4, cy + R * 0.15], [cx + l * R * 0.45, cy - R * 0.85], 13, 2.1 * u, { abre: 0.55 });
      if (temFlor(m.motivo)) { flor(k, t, cx, cy + R, 1.7 * u, 0); flor(k, t, cx - 3.4 * u, cy + R - 0.4 * u, 1.0 * u, 1); flor(k, t, cx + 3.4 * u, cy + R - 0.4 * u, 1.0 * u, 2); }
      else k.pinta(c.folha2, null, 0, () => k.circ(cx, cy + R, 0.5 * u));
    }
  });
  pc.salva();
}
