// Catálogo de molduras prontas, desenhadas aqui em vetor: raminhos finos, flores
// pequenas, romãs, passarinhos, bolinhas e traço de linha. Tudo é desenho próprio,
// feito com curvas no PDF: não usa arte de terceiros, sai nítido em qualquer tamanho
// e aceita troca de cor. Estilo leve (pedido da Tally, 16/12/2026): motivos pequenos
// e delicados, traço fino, flores só nos cantos ou em cima e muito espaço em branco.
// Unidade dos desenhos: milímetros, com a origem no canto de baixo à esquerda do painel.
import type { Pincel } from './desenho.ts';
import { hex, type RGB } from './temas.ts';
// sem importar texto.ts: ele carrega o HarfBuzz, que a tela de convites não usa
const MM = 72 / 25.4;

export type Categoria = 'flores' | 'folhas' | 'colorido' | 'neutro' | 'azul';
export type Layout = 'cantos' | 'topo' | 'passaros' | 'romas' | 'pontos' | 'contorno' | 'arco' | 'linha';
export type EstiloFlor = 'rosa' | 'peonia' | 'campo' | 'nenhuma';
export type EstiloFolha = 'fina' | 'redonda' | 'oliva';

export interface Paleta {
  /** Papel (null = branco, sem tinta: melhor na impressão digital). No 'arco' é a cor de fora do arco. */
  fundo: string | null;
  /** Cartão de dentro do arco (só no layout 'arco'). */
  cartao?: string;
  texto: string; destaque: string;
  folha: string; folha2: string;
  flor: string; flor2: string; flor3: string; miolo: string;
}

export interface Moldura {
  id: string; nome: string; categoria: Categoria; descricao: string;
  layout: Layout; flor: EstiloFlor; folha: EstiloFolha;
  paleta: Paleta;
}

export const CATEGORIAS: Array<{ id: Categoria; nome: string; descricao: string }> = [
  { id: 'flores', nome: 'Flores', descricao: 'Rosas, flores do campo, romãs e passarinhos' },
  { id: 'folhas', nome: 'Folhas e verde', descricao: 'Eucalipto, oliveira e raminhos finos' },
  { id: 'colorido', nome: 'Colorido', descricao: 'Mais cor, sem pesar' },
  { id: 'neutro', nome: 'Neutro', descricao: 'Bege, dourado e cinza, bem discreto' },
  { id: 'azul', nome: 'Azul', descricao: 'Flores azuis, bolinhas e passarinhos, para o brit' },
];

const pal = (p: Paleta) => p;
export const MOLDURAS: Moldura[] = [
  // flores
  { id: 'rosas-blush', nome: 'Rosas', categoria: 'flores', descricao: 'Raminho de rosinhas em dois cantos', layout: 'cantos', flor: 'rosa', folha: 'fina',
    paleta: pal({ fundo: null, texto: '#3b3433', destaque: '#b07a82', folha: '#a9bba6', folha2: '#7f9a7a', flor: '#e3aab0', flor2: '#f0c9c9', flor3: '#f7e3de', miolo: '#c07f88' }) },
  { id: 'flores-campo', nome: 'Flores do campo', categoria: 'flores', descricao: 'Florzinhas delicadas só em cima', layout: 'topo', flor: 'campo', folha: 'fina',
    paleta: pal({ fundo: null, texto: '#33302b', destaque: '#8a6f4e', folha: '#a3b795', folha2: '#7a9470', flor: '#eab0b6', flor2: '#f3d38f', flor3: '#b9c5e6', miolo: '#e2ad4f' }) },
  { id: 'peonias', nome: 'Peônias', categoria: 'flores', descricao: 'Uma peônia pequena em dois cantos', layout: 'cantos', flor: 'peonia', folha: 'fina',
    paleta: pal({ fundo: null, texto: '#3d3335', destaque: '#c06a7d', folha: '#b0c2a8', folha2: '#83a07b', flor: '#ecb3bf', flor2: '#f5ced5', flor3: '#fbe8ec', miolo: '#c98093' }) },
  { id: 'romas', nome: 'Romãs', categoria: 'flores', descricao: 'Galhinho com romãs pequenas em cima', layout: 'romas', flor: 'campo', folha: 'fina',
    paleta: pal({ fundo: '#fdfbf6', texto: '#3a2b28', destaque: '#9c4a3c', folha: '#9fb48c', folha2: '#6f8a60', flor: '#c4574f', flor2: '#df8a75', flor3: '#f1c3ae', miolo: '#9a3b34' }) },
  { id: 'pombinhos', nome: 'Pombinhos', categoria: 'flores', descricao: 'Dois passarinhos num raminho em cima', layout: 'passaros', flor: 'campo', folha: 'fina',
    paleta: pal({ fundo: null, texto: '#3b3433', destaque: '#b07a82', folha: '#b0c2a8', folha2: '#83a07b', flor: '#e8b1b8', flor2: '#f4d5d7', flor3: '#fbecec', miolo: '#d8a657' }) },
  { id: 'lirios-veludo', nome: 'Arco no verde', categoria: 'flores', descricao: 'Cartão em arco sobre verde escuro, como um convite', layout: 'arco', flor: 'campo', folha: 'fina',
    paleta: pal({ fundo: '#203427', cartao: '#f4eee2', texto: '#2e3a2f', destaque: '#b9a27a', folha: '#a4b096', folha2: '#7d8d74', flor: '#e3d9c4', flor2: '#d6c9ad', flor3: '#efe8da', miolo: '#c4ad7e' }) },
  // folhas e verde
  { id: 'eucalipto', nome: 'Eucalipto', categoria: 'folhas', descricao: 'Raminho de eucalipto em dois cantos', layout: 'cantos', flor: 'nenhuma', folha: 'redonda',
    paleta: pal({ fundo: null, texto: '#2f3a35', destaque: '#6f8f7d', folha: '#b3c6b8', folha2: '#86a294', flor: '#86a294', flor2: '#b3c6b8', flor3: '#dbe5de', miolo: '#86a294' }) },
  { id: 'oliveira', nome: 'Oliveira', categoria: 'folhas', descricao: 'Ramo de oliveira com azeitonas em dois cantos', layout: 'cantos', flor: 'nenhuma', folha: 'oliva',
    paleta: pal({ fundo: null, texto: '#33352a', destaque: '#7a7a4a', folha: '#a6b27e', folha2: '#7d8a55', flor: '#5d5a45', flor2: '#7a7860', flor3: '#b0b092', miolo: '#5d5a45' }) },
  { id: 'folhagem', nome: 'Folhinhas', categoria: 'folhas', descricao: 'Folhinhas finas em cima, sem flores', layout: 'topo', flor: 'nenhuma', folha: 'fina',
    paleta: pal({ fundo: null, texto: '#263229', destaque: '#4f7a5a', folha: '#9dbb92', folha2: '#628a68', flor: '#628a68', flor2: '#9dbb92', flor3: '#d3e2cc', miolo: '#628a68' }) },
  { id: 'traco-verde', nome: 'Traço verde', categoria: 'folhas', descricao: 'Ramos em linha fina nas laterais', layout: 'contorno', flor: 'campo', folha: 'fina',
    paleta: pal({ fundo: null, texto: '#263229', destaque: '#5f8a6a', folha: '#5f8a6a', folha2: '#5f8a6a', flor: '#5f8a6a', flor2: '#5f8a6a', flor3: '#5f8a6a', miolo: '#5f8a6a' }) },
  { id: 'arco-musgo', nome: 'Arco no musgo', categoria: 'folhas', descricao: 'Cartão em arco sobre verde musgo', layout: 'arco', flor: 'nenhuma', folha: 'oliva',
    paleta: pal({ fundo: '#4a5a3c', cartao: '#f5f1e6', texto: '#2e3326', destaque: '#8e9e72', folha: '#a3b18a', folha2: '#768660', flor: '#768660', flor2: '#a3b18a', flor3: '#d9dfcc', miolo: '#768660' }) },
  // colorido
  { id: 'jardim', nome: 'Jardim', categoria: 'colorido', descricao: 'Florzinhas coloridas em cima', layout: 'topo', flor: 'campo', folha: 'fina',
    paleta: pal({ fundo: null, texto: '#2b2a2a', destaque: '#d9566c', folha: '#93bb85', folha2: '#5f9461', flor: '#ef8a9a', flor2: '#f6c860', flor3: '#8aa6e0', miolo: '#f0b440' }) },
  { id: 'aquarela', nome: 'Aquarela', categoria: 'colorido', descricao: 'Rosinhas coral e lilás em dois cantos', layout: 'cantos', flor: 'rosa', folha: 'fina',
    paleta: pal({ fundo: null, texto: '#2f2b30', destaque: '#d65f72', folha: '#a2c9b3', folha2: '#6fa38a', flor: '#f4a2a0', flor2: '#ffd0b6', flor3: '#d8bfea', miolo: '#de7b8a' }) },
  { id: 'terracota', nome: 'Terracota', categoria: 'colorido', descricao: 'Florzinhas cor de terra em dois cantos', layout: 'cantos', flor: 'campo', folha: 'fina',
    paleta: pal({ fundo: null, texto: '#3a2a22', destaque: '#b85e40', folha: '#aab48a', folha2: '#7e8a58', flor: '#d9866a', flor2: '#ebb57a', flor3: '#f3d7b5', miolo: '#a8573c' }) },
  { id: 'lavanda', nome: 'Lavanda', categoria: 'colorido', descricao: 'Florzinhas lilás em cima', layout: 'topo', flor: 'campo', folha: 'fina',
    paleta: pal({ fundo: null, texto: '#2f2a38', destaque: '#8467b8', folha: '#a9c2a5', folha2: '#779a72', flor: '#b39dd8', flor2: '#d3c4ee', flor3: '#ece4f8', miolo: '#f0c86e' }) },
  { id: 'confete', nome: 'Confete', categoria: 'colorido', descricao: 'Bolinhas coloridas nas bordas', layout: 'pontos', flor: 'campo', folha: 'fina',
    paleta: pal({ fundo: null, texto: '#2b2a2a', destaque: '#d9566c', folha: '#a7d3c0', folha2: '#a7d3c0', flor: '#f4a6b4', flor2: '#f7d48a', flor3: '#a9c3ef', miolo: '#b9e0cf' }) },
  // neutro
  { id: 'linha-dourada', nome: 'Linha dourada', categoria: 'neutro', descricao: 'Moldura fina com raminho dourado', layout: 'linha', flor: 'nenhuma', folha: 'fina',
    paleta: pal({ fundo: null, texto: '#2a2622', destaque: '#b08d57', folha: '#c9ae82', folha2: '#a88b58', flor: '#b08d57', flor2: '#c2a477', flor3: '#e3d4b8', miolo: '#b08d57' }) },
  { id: 'ramo-bege', nome: 'Ramo bege', categoria: 'neutro', descricao: 'Raminho bege só em cima', layout: 'topo', flor: 'nenhuma', folha: 'fina',
    paleta: pal({ fundo: null, texto: '#2f2a24', destaque: '#a6936f', folha: '#d2c4a8', folha2: '#ad9a76', flor: '#ad9a76', flor2: '#d2c4a8', flor3: '#e6ddcc', miolo: '#ad9a76' }) },
  { id: 'arco-creme', nome: 'Arco creme', categoria: 'neutro', descricao: 'Cartão em arco, bege sobre bege', layout: 'arco', flor: 'campo', folha: 'fina',
    paleta: pal({ fundo: '#e9e1d3', cartao: '#fdfbf7', texto: '#2f2a24', destaque: '#b9a27a', folha: '#c4b79c', folha2: '#a09274', flor: '#ddd2bc', flor2: '#cbbd9f', flor3: '#efe8dc', miolo: '#b9a27a' }) },
  { id: 'cinza-suave', nome: 'Cinza suave', categoria: 'neutro', descricao: 'Linha cinza e folhinhas redondas', layout: 'linha', flor: 'nenhuma', folha: 'redonda',
    paleta: pal({ fundo: null, texto: '#262626', destaque: '#9a9a9a', folha: '#bdbdb7', folha2: '#94948e', flor: '#a9a9a3', flor2: '#c8c8c3', flor3: '#e4e4e0', miolo: '#94948e' }) },
  // azul (brit)
  { id: 'flores-azuis', nome: 'Flores azuis', categoria: 'azul', descricao: 'Florzinhas azuis em dois cantos', layout: 'cantos', flor: 'campo', folha: 'fina',
    paleta: pal({ fundo: null, texto: '#1f2a33', destaque: '#3f6e8c', folha: '#abc3b6', folha2: '#79998a', flor: '#7898cf', flor2: '#a9c2ea', flor3: '#d9e5f6', miolo: '#f0d58a' }) },
  { id: 'passarinhos', nome: 'Passarinhos', categoria: 'azul', descricao: 'Passarinho azul num raminho em cima', layout: 'passaros', flor: 'campo', folha: 'fina',
    paleta: pal({ fundo: null, texto: '#1f2a33', destaque: '#4a78a8', folha: '#b0c7ba', folha2: '#7f9e8d', flor: '#8fb0de', flor2: '#c2d6f0', flor3: '#e6eef9', miolo: '#e8c15a' }) },
  { id: 'hortensias-traco', nome: 'Hortênsias em traço', categoria: 'azul', descricao: 'Ramos e hortênsias em linha azul fina', layout: 'contorno', flor: 'campo', folha: 'fina',
    paleta: pal({ fundo: null, texto: '#1c2633', destaque: '#3f5f97', folha: '#3f5f97', folha2: '#3f5f97', flor: '#3f5f97', flor2: '#3f5f97', flor3: '#3f5f97', miolo: '#3f5f97' }) },
  { id: 'bolinhas-azuis', nome: 'Bolinhas azuis', categoria: 'azul', descricao: 'Bolinhas azul-claro nas bordas', layout: 'pontos', flor: 'campo', folha: 'fina',
    paleta: pal({ fundo: null, texto: '#1f2a33', destaque: '#6f93b5', folha: '#c4d9e4', folha2: '#c4d9e4', flor: '#9fbfe0', flor2: '#c6dbef', flor3: '#a9d0d6', miolo: '#dfe9f4' }) },
  { id: 'arco-ceu', nome: 'Arco azul-céu', categoria: 'azul', descricao: 'Cartão em arco sobre azul clarinho', layout: 'arco', flor: 'campo', folha: 'fina',
    paleta: pal({ fundo: '#c9dcef', cartao: '#fbfdff', texto: '#1f2a33', destaque: '#6f93b5', folha: '#afc5d7', folha2: '#7f9fbd', flor: '#8fb0de', flor2: '#c2d6f0', flor3: '#e6eef9', miolo: '#e8c15a' }) },
  { id: 'azul-dourado', nome: 'Azul e dourado', categoria: 'azul', descricao: 'Linha azul-marinho e raminho dourado', layout: 'linha', flor: 'nenhuma', folha: 'fina',
    paleta: pal({ fundo: null, texto: '#1c2633', destaque: '#2f4d7a', folha: '#c9ae82', folha2: '#a88b58', flor: '#c2a477', flor2: '#d8c39c', flor3: '#ece0c9', miolo: '#a3844f' }) },
];

export const moldura = (id: string) => {
  const m = MOLDURAS.find(m => m.id === id);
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
    c.destaque = d; c.flor = mistura(d, BRANCO, 0.15); c.flor2 = mistura(d, BRANCO, 0.45); c.flor3 = mistura(d, BRANCO, 0.72);
    if (m.flor === 'nenhuma' || m.layout === 'contorno') { c.folha = m.layout === 'contorno' ? d : mistura(d, BRANCO, 0.35); c.folha2 = d; c.miolo = d; }
  }
  if (troca && 'fundo' in troca) c.fundo = troca.fundo ? hex(troca.fundo) : null;
  return c;
}

// ——— caneta: caminhos em coordenadas locais ———
class Caneta {
  pc: Pincel;
  constructor(pc: Pincel) { this.pc = pc; }
  em(tx: number, ty: number, ang: number, s: number, fn: () => void, fx = 1) {
    const c = Math.cos(ang) * s, si = Math.sin(ang) * s;
    this.matriz(c * fx, si * fx, -si, c, tx, ty, fn);
  }
  matriz(a: number, b: number, c: number, d: number, e: number, f: number, fn: () => void) {
    this.pc.bruto('q'); this.pc.bruto('cm', a, b, c, d, e, f); fn(); this.pc.bruto('Q');
  }
  m(x: number, y: number) { this.pc.bruto('m', x, y); }
  l(x: number, y: number) { this.pc.bruto('l', x, y); }
  c(a: number, b: number, c: number, d: number, e: number, f: number) { this.pc.bruto('c', a, b, c, d, e, f); }
  fecha() { this.pc.bruto('h'); }
  circ(cx: number, cy: number, r: number) {
    const k = 0.5523 * r;
    this.m(cx + r, cy);
    this.c(cx + r, cy + k, cx + k, cy + r, cx, cy + r); this.c(cx - k, cy + r, cx - r, cy + k, cx - r, cy);
    this.c(cx - r, cy - k, cx - k, cy - r, cx, cy - r); this.c(cx + k, cy - r, cx + r, cy - k, cx + r, cy);
  }
  cheio(cor: RGB, fn: () => void) { this.pc.cor(cor); fn(); this.pc.bruto('f'); }
  traco(cor: RGB, w: number, fn: () => void) { this.pc.cor(cor); this.pc.bruto('w', w); this.pc.bruto('J', 1); this.pc.bruto('j', 1); fn(); this.pc.bruto('S'); }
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

// ——— motivos (pequenos e finos) ———
const traco = (m: Moldura) => m.layout === 'contorno';
const HASTE = 0.14;   // mm: haste bem fina, como desenho a bico de pena
const LINHA = 0.16;   // mm: contorno do traço de linha

/** Folha da base (0,0) até a ponta (comp,0). */
function folha(k: Caneta, m: Moldura, x: number, y: number, ang: number, comp: number, cor: RGB) {
  k.em(x, y, ang, comp, () => {
    if (m.folha === 'redonda') {
      const f = () => k.circ(0.5, 0, 0.4);
      if (traco(m)) k.traco(cor, LINHA / comp, f); else k.cheio(cor, f);
      return;
    }
    const w = m.folha === 'oliva' ? 0.15 : 0.22;
    const f = () => { k.m(0, 0); k.c(0.28, w, 0.72, w, 1, 0); k.c(0.72, -w, 0.28, -w, 0, 0); };
    if (traco(m)) k.traco(cor, LINHA / comp, () => { f(); k.m(0.08, 0); k.l(0.75, 0); });
    else k.cheio(cor, f);
  });
}
function petala(k: Caneta, w: number) { k.m(0, 0); k.c(0.3, w, 0.95, w, 1, 0); k.c(0.95, -w, 0.3, -w, 0, 0); }
function flor5(k: Caneta, m: Moldura, x: number, y: number, r: number, cor: RGB, miolo: RGB, n = 5, w = 0.5, rot = 0.3) {
  for (let i = 0; i < n; i++) k.em(x, y, rot + (i * 2 * Math.PI) / n, r, () => traco(m) ? k.traco(cor, LINHA / r, () => petala(k, w)) : k.cheio(cor, () => petala(k, w)));
  k.cheio(miolo, () => k.circ(x, y, Math.max(0.25, r * 0.2)));
}
function rosa(k: Caneta, x: number, y: number, r: number, c: Cores, cor: RGB, rot: number) {
  const sombra = mistura(cor, c.miolo, 0.45), claro = mistura(cor, BRANCO, 0.35);
  for (let i = 0; i < 5; i++) k.em(x, y, rot + (i * 2 * Math.PI) / 5, r, () => k.cheio(cor, () => petala(k, 0.7)));
  for (let i = 0; i < 5; i++) k.em(x, y, rot + 0.63 + (i * 2 * Math.PI) / 5, r * 0.62, () => k.cheio(claro, () => petala(k, 0.7)));
  k.em(x, y, rot, r, () => k.traco(sombra, 0.05, () => { k.m(-0.2, 0.04); k.c(-0.18, 0.22, 0.16, 0.25, 0.22, 0.02); k.m(0.1, -0.1); k.c(0.02, -0.2, -0.14, -0.12, -0.08, 0.02); }));
}
function peonia(k: Caneta, x: number, y: number, r: number, c: Cores, rot: number) {
  const camadas: Array<[RGB, number, number]> = [[c.flor, 1, 7], [c.flor2, 0.75, 7], [c.flor3, 0.5, 6]];
  camadas.forEach(([cor, f, n], j) => { for (let i = 0; i < n; i++) k.em(x, y, rot + j * 0.4 + (i * 2 * Math.PI) / n, r * f, () => k.cheio(cor, () => petala(k, 0.6))); });
  k.cheio(c.miolo, () => { for (const [dx, dy] of [[0, 0], [0.1, 0.06], [-0.08, 0.07]]) k.circ(x + dx * r, y + dy * r, r * 0.05); });
}
/** Hortênsia em traço: florzinhas de 4 pétalas formando uma bola. */
function hortensia(k: Caneta, m: Moldura, x: number, y: number, r: number, cor: RGB) {
  const pos: Pt[] = [[0, 0], [0.6, 0.15], [-0.55, 0.22], [0.1, 0.62], [-0.25, -0.58], [0.45, -0.48], [-0.62, -0.3]];
  for (const [dx, dy] of pos) flor5(k, m, x + dx * r, y + dy * r, r * 0.34, cor, cor, 4, 0.5, dx * 3);
}
function botao(k: Caneta, m: Moldura, x: number, y: number, ang: number, s: number, cor: RGB, folhaCor: RGB) {
  k.em(x, y, ang, s, () => {
    const b = () => { k.m(0, 0); k.c(0.15, 0.3, 0.75, 0.34, 1, 0); k.c(0.75, -0.34, 0.15, -0.3, 0, 0); };
    if (traco(m)) k.traco(cor, LINHA / s, b); else k.cheio(cor, b);
    k.traco(folhaCor, HASTE / s, () => { k.m(-0.6, 0); k.l(0.05, 0); });
  });
}
function roma(k: Caneta, x: number, y: number, s: number, c: Cores) {
  k.em(x, y, 0, s, () => {
    k.cheio(c.flor, () => k.circ(0, 0, 0.5));
    k.cheio(c.miolo, () => { k.m(-0.15, 0.43); k.l(-0.2, 0.62); k.l(-0.07, 0.53); k.l(0, 0.67); k.l(0.07, 0.53); k.l(0.2, 0.62); k.l(0.15, 0.43); k.c(0.05, 0.47, -0.05, 0.47, -0.15, 0.43); });
    k.cheio(c.flor3, () => { k.m(-0.3, 0.12); k.c(-0.28, 0.28, -0.12, 0.36, 0.0, 0.34); k.c(-0.12, 0.28, -0.22, 0.2, -0.3, 0.12); });
  });
}
function passaro(k: Caneta, x: number, y: number, s: number, cor: RGB, asa: RGB, bico: RGB, olho: RGB, fx: number) {
  k.em(x, y, 0, s, () => {
    k.cheio(cor, () => {
      k.m(0, 0); k.c(0.25, 0.42, 0.85, 0.5, 1.12, 0.32); k.c(1.32, 0.2, 1.36, -0.02, 1.2, -0.1); k.c(0.9, -0.36, 0.3, -0.34, 0, 0);
      k.m(0.05, 0.04); k.l(-0.58, 0.3); k.l(-0.46, 0.05); k.l(-0.6, -0.14); k.l(0.05, -0.06);
    });
    k.cheio(asa, () => { k.m(0.3, 0.12); k.c(0.5, 0.5, 0.86, 0.44, 0.95, 0.18); k.c(0.72, 0.12, 0.48, 0.06, 0.3, 0.12); });
    k.cheio(bico, () => { k.m(1.3, 0.12); k.l(1.48, 0.06); k.l(1.3, -0.02); });
    k.cheio(olho, () => k.circ(1.12, 0.16, 0.045));
  }, fx);
}

/** Ramo: haste fina e curva com folhinhas alternadas, menores na ponta. */
function ramo(k: Caneta, m: Moldura, c: Cores, p0: Pt, p1: Pt, p2: Pt, nf: number, tam: number, frutos = false) {
  k.traco(c.folha2, traco(m) ? LINHA : HASTE, () => curva(k, p0, p1, p2));
  for (let i = 0; i < nf; i++) {
    const t = 0.14 + (0.84 * i) / Math.max(1, nf - 1);
    const q = quad(p0, p1, p2, Math.min(t, 0.97));
    const lado = i % 2 ? 1 : -1;
    const s = tam * (1 - 0.4 * t);
    const tons = [c.folha, c.folha2, mistura(c.folha, BRANCO, 0.35)];
    folha(k, m, q.x, q.y, q.ang + lado * (m.folha === 'redonda' ? 1.2 : 0.62), s, traco(m) ? c.folha : tons[i % 3]);
    if (frutos && i % 3 === 1) k.em(q.x, q.y, q.ang - lado * 0.9, s * 0.55, () => k.cheio(c.flor, () => k.circ(1, 0, 0.28)));
  }
  const fim = quad(p0, p1, p2, 1);
  folha(k, m, p2[0], p2[1], fim.ang, tam * 0.55, c.folha);
}
/** Flor do estilo da moldura (nada no estilo sem flor; azeitonas na oliveira). */
function florDe(k: Caneta, m: Moldura, c: Cores, x: number, y: number, r: number, j: number) {
  const cores = [c.flor, c.flor2, c.flor3];
  if (m.layout === 'contorno') { if (j % 2 === 0) hortensia(k, m, x, y, r * 1.2, c.flor); else flor5(k, m, x, y, r * 0.8, c.flor, c.flor, 5, 0.5, j); }
  else if (m.flor === 'rosa') rosa(k, x, y, r, c, j % 3 === 0 ? c.flor : j % 3 === 1 ? c.flor2 : mistura(c.flor, c.flor3, 0.5), 0.4 + j);
  else if (m.flor === 'peonia') j % 2 ? flor5(k, m, x, y, r * 0.6, c.flor2, c.miolo) : peonia(k, x, y, r, c, j * 0.7);
  else if (m.flor === 'campo') {
    const cor = cores[j % 3];
    if (j % 4 === 3) flor5(k, m, x, y, r * 0.9, cor, c.miolo, 10, 0.18, j);
    else flor5(k, m, x, y, r, cor, c.miolo, 5, 0.52, j * 0.5);
  } else if (m.folha === 'oliva') k.cheio(c.flor, () => { k.circ(x, y, r * 0.3); k.circ(x + r * 0.5, y - r * 0.32, r * 0.25); });
}

// ——— composições ———
/**
 * Raminho de canto, desenhado no canto de cima à esquerda (x para a direita, y para baixo,
 * em mm, origem no canto). Um galho corre rente ao topo, outro desce rente à lateral,
 * e as flores ficam juntinhas no canto.
 */
function ramalhete(k: Caneta, m: Moldura, c: Cores, u: number) {
  const P = (x: number, y: number): Pt => [x * u, y * u];
  ramo(k, m, c, P(1, 4), P(13, 0.4), P(27, 3.2), 11, 2.7 * u, m.folha === 'oliva');
  ramo(k, m, c, P(2.5, 3), P(0.6, 16), P(2.4, 28), 10, 2.5 * u, m.folha === 'oliva');
  ramo(k, m, c, P(2.5, 4), P(6.5, 7), P(9.5, 10), 4, 2 * u);
  if (m.flor === 'nenhuma') { if (m.folha === 'oliva') { florDe(k, m, c, 5 * u, 5 * u, 2.4 * u, 0); florDe(k, m, c, 14 * u, 2.6 * u, 1.8 * u, 0); } return; }
  florDe(k, m, c, 4.6 * u, 5.2 * u, 2.5 * u, 0);
  florDe(k, m, c, 9.6 * u, 2.8 * u, 1.6 * u, 1);
  florDe(k, m, c, 2.6 * u, 10.5 * u, 1.4 * u, 2);
  botao(k, m, 15.5 * u, 2.4 * u, -0.2, 1.6 * u, c.flor2, c.folha2);
  botao(k, m, 2.1 * u, 15.5 * u, 1.5, 1.5 * u, c.flor, c.folha2);
  florDe(k, m, c, 19.5 * u, 2.6 * u, 0.9 * u, 3);
}
/** Desenha fn no canto pedido, espelhando o desenho do canto de cima à esquerda. */
function noCanto(k: Caneta, W: number, H: number, canto: 'te' | 'td' | 'be' | 'bd', fn: () => void) {
  if (canto === 'te') k.matriz(1, 0, 0, -1, 0, H, fn);
  else if (canto === 'td') k.matriz(-1, 0, 0, -1, W, H, fn);
  else if (canto === 'be') k.matriz(1, 0, 0, 1, 0, 0, fn);
  else k.matriz(-1, 0, 0, 1, W, 0, fn);
}
/** Raminho de cima, no centro: dois galhos finos para os lados e florzinhas no meio. y para baixo a partir do topo. */
function raminhoTopo(k: Caneta, m: Moldura, c: Cores, W: number, u: number, flores = true) {
  const cx = W / 2, y0 = 5.5 * u, larg = Math.min(W * 0.36, 26 * u);
  for (const l of [-1, 1]) {
    ramo(k, m, c, [cx, y0], [cx + l * larg * 0.45, y0 - 3.2 * u], [cx + l * larg, y0 - 0.6 * u], 10, 2.4 * u, m.folha === 'oliva');
    ramo(k, m, c, [cx, y0], [cx + l * larg * 0.3, y0 + 1.2 * u], [cx + l * larg * 0.55, y0 + 2.4 * u], 5, 1.9 * u);
  }
  if (!flores || m.flor === 'nenhuma') { if (m.folha === 'oliva') florDe(k, m, c, cx, y0, 2.2 * u, 0); else k.cheio(c.folha2, () => k.circ(cx, y0, 0.45 * u)); return; }
  florDe(k, m, c, cx, y0, 2.3 * u, 0);
  florDe(k, m, c, cx - 4.4 * u, y0 - 1.4 * u, 1.5 * u, 1);
  florDe(k, m, c, cx + 4.5 * u, y0 - 1.1 * u, 1.4 * u, 2);
  florDe(k, m, c, cx - 8.5 * u, y0 - 2.1 * u, 0.85 * u, 3);
  florDe(k, m, c, cx + 8.8 * u, y0 - 1.9 * u, 0.85 * u, 5);
}
/** Detalhe mínimo embaixo, no centro: duas folhinhas e um ponto. y para cima a partir da base. */
function pezinho(k: Caneta, m: Moldura, c: Cores, W: number, u: number) {
  const cx = W / 2, y = 3.2 * u;
  for (const l of [-1, 1]) ramo(k, m, c, [cx + l * 0.8 * u, y], [cx + l * 3 * u, y + 0.6 * u], [cx + l * 5.5 * u, y + 0.2 * u], 3, 1.6 * u);
  k.cheio(c.destaque, () => k.circ(cx, y, 0.4 * u));
}
/** Gerador fixo (sempre o mesmo desenho). */
function sorteio(semente: number) { let s = semente >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// ——— composição por layout ———
/** Tamanho dos motivos: 1 num painel de 6 cm; cresce um pouco nos formatos maiores. */
const unidade = (W: number, H: number) => Math.min(2, Math.max(1.05, Math.min(W / 48, H / 92)));

/** Faixa de cada lado reservada para o desenho, em mm. */
function reserva(m: Moldura, W: number, H: number, e = 1): { lado: number; topo: number; base: number } {
  const u = unidade(W, H) * e;
  switch (m.layout) {
    case 'cantos': return { lado: 4.5, topo: 9 * u + 2, base: 9 * u + 2 };
    case 'topo': return { lado: 4.5, topo: 10 * u + 2.5, base: 5.5 * u + 2 };
    case 'passaros': return { lado: 4.5, topo: 11.5 * u + 2.5, base: 5.5 * u + 2 };
    case 'romas': return { lado: 4.5, topo: 11 * u + 2.5, base: 5.5 * u + 2 };
    case 'pontos': return { lado: 6 * u + 1, topo: 8 * u + 2, base: 8 * u + 2 };
    case 'contorno': return { lado: 7.5 * u + 0.5, topo: 6, base: 6 };
    case 'linha': return { lado: 6, topo: 9 * u + 4, base: 7 };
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

/** Desenha a moldura num painel. (x, y) = canto inferior esquerdo, em pontos; L, A em pontos. escala < 1 deixa o desenho menor. */
export function desenhaMoldura(pc: Pincel, m: Moldura, c: Cores, x: number, y: number, L: number, A: number, tipo: TipoFace, coroa = false, escala = 1) {
  const k = new Caneta(pc);
  const W = L / MM, H = A / MM;
  const e = escala, u = unidade(W, H) * e;
  pc.salva();
  k.em(x, y, 0, MM, () => {
    const topo = (fn: () => void) => k.matriz(1, 0, 0, -1, 0, H, fn);   // y para baixo a partir do topo
    switch (m.layout) {
      case 'cantos':
        noCanto(k, W, H, 'te', () => ramalhete(k, m, c, u));
        noCanto(k, W, H, 'bd', () => ramalhete(k, m, c, u));
        break;
      case 'topo':
        topo(() => raminhoTopo(k, m, c, W, u));
        pezinho(k, m, c, W, u);
        break;
      case 'passaros': {
        topo(() => raminhoTopo(k, m, c, W, u));
        const ave = 3.4 * u, asa = mistura(c.flor, c.texto, 0.2), yb = H - 4.6 * u;
        passaro(k, W / 2 - 9.5 * u, yb, ave, c.flor, asa, c.miolo, c.texto, 1);
        if (m.id === 'pombinhos' || W > 90) passaro(k, W / 2 + 9.5 * u, yb, ave, c.flor2, asa, c.miolo, c.texto, -1);
        pezinho(k, m, c, W, u);
        break;
      }
      case 'romas':
        // galhinho fino ao longo do topo, com romãs pequenas penduradas (como o convite do Baby Kattan)
        topo(() => {
          for (const l of [-1, 1]) {
            const x0 = l < 0 ? 0.5 : W - 0.5, xm = W / 2 + l * W * 0.08;
            ramo(k, m, c, [x0, 2.2 * u], [W / 2 + l * W * 0.25, 0.2 * u], [xm, 3.6 * u], 13, 2.4 * u);
            ramo(k, m, c, [x0, 2.4 * u], [l < 0 ? 2.2 : W - 2.2, 9 * u], [l < 0 ? 1.2 : W - 1.2, 16 * u], 7, 2.1 * u);
          }
          const romas: Array<[number, number, number]> = [[0.17, 5.2, 2.1], [0.36, 3.9, 1.6], [0.6, 4.4, 1.8], [0.82, 5.4, 1.5], [0.5, 2.8, 1.1]];
          for (const [fx, fy, r] of romas) {
            k.traco(c.folha2, HASTE, () => { k.m(W * fx, fy * u - r * u * 0.9); k.l(W * fx, 1.6 * u); });
            k.matriz(1, 0, 0, -1, W * fx, fy * u, () => roma(k, 0, 0, r * u, c));
          }
        });
        pezinho(k, m, c, W, u);
        break;
      case 'pontos': {
        // bolinhas soltas nas bordas, maiores nos cantos, como aquarela
        const rnd = sorteio(7 + m.id.length), cores = [c.flor, c.flor2, c.flor3, c.miolo];
        const n = Math.round((W + H) * 0.32);
        for (let i = 0; i < n; i++) {
          const lado = i % 4, t = rnd();
          const prof = rnd() ** 1.6 * 6 * u;
          const px = lado === 0 ? prof : lado === 1 ? W - prof : t * W, py = lado === 2 ? prof : lado === 3 ? H - prof : t * H;
          const canto = Math.min(Math.hypot(px, py), Math.hypot(W - px, py), Math.hypot(px, H - py), Math.hypot(W - px, H - py));
          const r = (0.35 + rnd() * 1.1 + (canto < 18 ? rnd() * 1.1 : 0)) * u;
          const cor = mistura(cores[Math.floor(rnd() * cores.length)], BRANCO, rnd() * 0.35);
          k.cheio(cor, () => k.circ(Math.min(W - r, Math.max(r, px)), Math.min(H - r, Math.max(r, py)), r));
        }
        break;
      }
      case 'contorno':
        // ramos em linha fina subindo pelas laterais, com hortênsias em traço embaixo e em cima
        for (const l of [0, 1]) {
          const X = (v: number) => (l ? W - v : v);
          const meio = H / 2;
          ramo(k, m, c, [X(2.6 * u), 6 * u], [X(6.4 * u), meio * 0.5], [X(2.8 * u), meio - 3], 8, 2.9 * u);
          ramo(k, m, c, [X(2.8 * u), meio + 3], [X(6.4 * u), meio * 1.5], [X(2.6 * u), H - 6 * u], 8, 2.9 * u);
          florDe(k, m, c, X(3.4 * u), 3.6 * u, 2.4 * u, 0);
          florDe(k, m, c, X(3.4 * u), H - 3.6 * u, 2.4 * u, 0);
          florDe(k, m, c, X(3.4 * u), meio, 1.3 * u, 1);
        }
        break;
      case 'linha': {
        const b = 3;
        k.traco(c.destaque, 0.22, () => { k.m(b, b); k.l(W - b, b); k.l(W - b, H - b); k.l(b, H - b); k.fecha(); });
        k.traco(c.destaque, 0.1, () => { k.m(b + 1, b + 1); k.l(W - b - 1, b + 1); k.l(W - b - 1, H - b - 1); k.l(b + 1, H - b - 1); k.fecha(); });
        topo(() => k.matriz(1, 0, 0, 1, 0, 2.4, () => raminhoTopo(k, { ...m, flor: 'nenhuma' }, c, W, u * 0.85, false)));
        k.cheio(c.destaque, () => k.circ(W / 2, b + 2.6, 0.5));
        break;
      }
      case 'arco': {
        const ee = 3.5 - (1 - e) * 2.5, r = (W - 2 * ee) / 2, ry = r * e, kk = 0.5523, ym = H - ee - ry;
        const arco = (d: number) => {
          const rr = r - d, rv = ry - d, x0 = ee + d, x1 = W - ee - d, yb = ee + d;
          k.m(x0, yb); k.l(x1, yb); k.l(x1, ym);
          k.c(x1, ym + rv * kk, W / 2 + rr * kk, ym + rv, W / 2, ym + rv);
          k.c(W / 2 - rr * kk, ym + rv, x0, ym + rv * kk, x0, ym); k.fecha();
        };
        k.cheio(c.cartao, () => arco(0));
        k.traco(c.destaque, 0.18, () => arco(1.4));
        topo(() => k.matriz(1, 0, 0, 1, 0, ee + 0.8, () => raminhoTopo(k, m, c, W, u * 0.62)));
        break;
      }
    }
    if (coroa && tipo === 'capa-monograma') {
      // meia coroa fina de folhinhas em volta do monograma
      const R = Math.min(W, H) * 0.3, cx = W / 2, cy = H / 2;
      for (const l of [-1, 1]) ramo(k, m, c, [cx + l * R * 0.1, cy - R], [cx + l * R * 1.4, cy - R * 0.15], [cx + l * R * 0.45, cy + R * 0.85], 13, 2.3 * u, m.folha === 'oliva');
      if (m.flor !== 'nenhuma') { florDe(k, m, c, cx, cy - R, 1.8 * u, 0); florDe(k, m, c, cx - 3.6 * u, cy - R + 0.4 * u, 1.1 * u, 1); florDe(k, m, c, cx + 3.6 * u, cy - R + 0.4 * u, 1.1 * u, 2); }
      else k.cheio(c.folha2, () => k.circ(cx, cy - R, 0.5 * u));
    }
  });
  pc.salva();
}
