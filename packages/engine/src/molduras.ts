// Catálogo de molduras prontas, desenhadas aqui em vetor (flores, folhas, ramos,
// romãs, passarinhos). Tudo é desenho próprio, feito com curvas no PDF: não usa
// arte de terceiros, sai nítido em qualquer tamanho e aceita troca de cor.
// Unidade dos desenhos: milímetros, com a origem no canto de baixo à esquerda do painel.
import type { Pincel } from './desenho.ts';
import { hex, type RGB } from './temas.ts';
// sem importar texto.ts: ele carrega o HarfBuzz, que a tela de convites não usa
const MM = 72 / 25.4;

export type Categoria = 'flores' | 'folhas' | 'colorido' | 'neutro' | 'azul';
export type Layout = 'cantos' | 'guirlanda' | 'vinhas' | 'arco' | 'linha' | 'passaros' | 'romas';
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
  { id: 'flores', nome: 'Flores', descricao: 'Rosas, peônias, romãs e flores do campo' },
  { id: 'folhas', nome: 'Folhas e verde', descricao: 'Eucalipto, oliveira e folhagens' },
  { id: 'colorido', nome: 'Colorido', descricao: 'Mais cor, mais alegria' },
  { id: 'neutro', nome: 'Neutro', descricao: 'Bege, dourado e cinza, discreto' },
  { id: 'azul', nome: 'Azul', descricao: 'Flores azuis e passarinhos, para o brit' },
];

const pal = (p: Paleta) => p;
export const MOLDURAS: Moldura[] = [
  // flores
  { id: 'rosas-blush', nome: 'Rosas', categoria: 'flores', descricao: 'Buquês de rosas rosadas nos cantos', layout: 'cantos', flor: 'rosa', folha: 'fina',
    paleta: pal({ fundo: '#fdf8f5', texto: '#3b3433', destaque: '#b07a82', folha: '#9db29a', folha2: '#6f8c6a', flor: '#d99aa0', flor2: '#ebc3c3', flor3: '#f5e0da', miolo: '#b56a74' }) },
  { id: 'peonias', nome: 'Peônias', categoria: 'flores', descricao: 'Peônias cheias, rosa claro', layout: 'cantos', flor: 'peonia', folha: 'fina',
    paleta: pal({ fundo: '#fffafa', texto: '#3d3335', destaque: '#c06a7d', folha: '#a3b89b', folha2: '#6e8a68', flor: '#e7a2b0', flor2: '#f4c8d0', flor3: '#fbe6ea', miolo: '#c26c80' }) },
  { id: 'flores-campo', nome: 'Flores do campo', categoria: 'flores', descricao: 'Guirlanda de florzinhas em cima', layout: 'guirlanda', flor: 'campo', folha: 'fina',
    paleta: pal({ fundo: null, texto: '#33302b', destaque: '#8a6f4e', folha: '#93ab84', folha2: '#5f7d56', flor: '#e7a1a8', flor2: '#f2c66d', flor3: '#a9b8e0', miolo: '#e0a33a' }) },
  { id: 'romas', nome: 'Romãs', categoria: 'flores', descricao: 'Romãs e folhas, símbolo de fartura', layout: 'romas', flor: 'campo', folha: 'fina',
    paleta: pal({ fundo: '#fdf9f3', texto: '#3a2b28', destaque: '#9c4a3c', folha: '#86a175', folha2: '#56734a', flor: '#b8453f', flor2: '#d9765f', flor3: '#f0b49a', miolo: '#8c2f2b' }) },
  { id: 'pombinhos', nome: 'Pombinhos', categoria: 'flores', descricao: 'Dois passarinhos num ramo florido', layout: 'passaros', flor: 'campo', folha: 'fina',
    paleta: pal({ fundo: '#fffaf8', texto: '#3b3433', destaque: '#b07a82', folha: '#a3b89b', folha2: '#6e8a68', flor: '#e3a3ab', flor2: '#f3cfd2', flor3: '#fbeceb', miolo: '#d8a657' }) },
  { id: 'lirios-veludo', nome: 'Arco creme no verde', categoria: 'flores', descricao: 'Cartão em arco sobre verde escuro, como um convite', layout: 'arco', flor: 'campo', folha: 'fina',
    paleta: pal({ fundo: '#203427', cartao: '#f4eee2', texto: '#2e3a2f', destaque: '#b9a27a', folha: '#a4b096', folha2: '#71826a', flor: '#e8dfcc', flor2: '#d6c9ad', flor3: '#efe8da', miolo: '#c4ad7e' }) },
  // folhas e verde
  { id: 'eucalipto', nome: 'Eucalipto', categoria: 'folhas', descricao: 'Ramos de folhas redondas nas laterais', layout: 'vinhas', flor: 'nenhuma', folha: 'redonda',
    paleta: pal({ fundo: null, texto: '#2f3a35', destaque: '#6f8f7d', folha: '#a3b8aa', folha2: '#6f8f7d', flor: '#6f8f7d', flor2: '#a3b8aa', flor3: '#d5e0d8', miolo: '#6f8f7d' }) },
  { id: 'oliveira', nome: 'Oliveira', categoria: 'folhas', descricao: 'Guirlanda de ramos de oliveira', layout: 'guirlanda', flor: 'nenhuma', folha: 'oliva',
    paleta: pal({ fundo: '#fbfaf4', texto: '#33352a', destaque: '#7a7a4a', folha: '#93a065', folha2: '#63703d', flor: '#4d4a3a', flor2: '#6b6a4f', flor3: '#a9a98a', miolo: '#4d4a3a' }) },
  { id: 'folhagem', nome: 'Folhagem', categoria: 'folhas', descricao: 'Folhas verdes nos cantos, sem flores', layout: 'cantos', flor: 'nenhuma', folha: 'fina',
    paleta: pal({ fundo: null, texto: '#263229', destaque: '#3f6b4a', folha: '#7fa274', folha2: '#3f6b4a', flor: '#a9c49b', flor2: '#c9dcbf', flor3: '#e2ecdc', miolo: '#3f6b4a' }) },
  { id: 'arco-musgo', nome: 'Arco no verde musgo', categoria: 'folhas', descricao: 'Cartão em arco sobre verde musgo', layout: 'arco', flor: 'nenhuma', folha: 'oliva',
    paleta: pal({ fundo: '#4a5a3c', cartao: '#f5f1e6', texto: '#2e3326', destaque: '#8e9e72', folha: '#97a77c', folha2: '#5e6e48', flor: '#5e6e48', flor2: '#97a77c', flor3: '#d9dfcc', miolo: '#5e6e48' }) },
  // colorido
  { id: 'jardim', nome: 'Jardim', categoria: 'colorido', descricao: 'Flores vivas em várias cores', layout: 'guirlanda', flor: 'campo', folha: 'fina',
    paleta: pal({ fundo: null, texto: '#2b2a2a', destaque: '#d9566c', folha: '#76a866', folha2: '#3f7a45', flor: '#e8657a', flor2: '#f4b740', flor3: '#6c8fd6', miolo: '#f4b740' }) },
  { id: 'aquarela', nome: 'Aquarela', categoria: 'colorido', descricao: 'Rosas coral, pêssego e lilás', layout: 'cantos', flor: 'rosa', folha: 'fina',
    paleta: pal({ fundo: null, texto: '#2f2b30', destaque: '#d65f72', folha: '#86bba0', folha2: '#4f8a70', flor: '#f08a8a', flor2: '#ffc4a3', flor3: '#c7a6e0', miolo: '#d65f72' }) },
  { id: 'terracota', nome: 'Terracota', categoria: 'colorido', descricao: 'Tons de terra, mostarda e laranja', layout: 'cantos', flor: 'campo', folha: 'fina',
    paleta: pal({ fundo: '#fcf6ef', texto: '#3a2a22', destaque: '#b85e40', folha: '#97a172', folha2: '#64703f', flor: '#d0704f', flor2: '#e6a861', flor3: '#f1cfa3', miolo: '#a14c33' }) },
  { id: 'lavanda', nome: 'Lavanda', categoria: 'colorido', descricao: 'Ramos com florzinhas lilás nas laterais', layout: 'vinhas', flor: 'campo', folha: 'fina',
    paleta: pal({ fundo: '#fcfaff', texto: '#2f2a38', destaque: '#8467b8', folha: '#97b493', folha2: '#5e8259', flor: '#a58ccf', flor2: '#c9b6e8', flor3: '#e9def8', miolo: '#f2c66d' }) },
  // neutro
  { id: 'linha-dourada', nome: 'Linha dourada', categoria: 'neutro', descricao: 'Moldura fina com raminho dourado', layout: 'linha', flor: 'nenhuma', folha: 'fina',
    paleta: pal({ fundo: null, texto: '#2a2622', destaque: '#b08d57', folha: '#c2a477', folha2: '#a3844f', flor: '#b08d57', flor2: '#c2a477', flor3: '#e3d4b8', miolo: '#b08d57' }) },
  { id: 'ramo-bege', nome: 'Ramo bege', categoria: 'neutro', descricao: 'Guirlanda de folhas em bege', layout: 'guirlanda', flor: 'nenhuma', folha: 'fina',
    paleta: pal({ fundo: '#fbf8f2', texto: '#2f2a24', destaque: '#a6936f', folha: '#cbbc9f', folha2: '#a6936f', flor: '#a6936f', flor2: '#cbbc9f', flor3: '#e6ddcc', miolo: '#a6936f' }) },
  { id: 'arco-creme', nome: 'Arco creme', categoria: 'neutro', descricao: 'Cartão em arco, bege sobre bege', layout: 'arco', flor: 'campo', folha: 'fina',
    paleta: pal({ fundo: '#e9e1d3', cartao: '#fdfbf7', texto: '#2f2a24', destaque: '#b9a27a', folha: '#bdb095', folha2: '#988a6c', flor: '#ddd2bc', flor2: '#cbbd9f', flor3: '#efe8dc', miolo: '#b9a27a' }) },
  { id: 'cinza-suave', nome: 'Cinza suave', categoria: 'neutro', descricao: 'Linha cinza e folhinhas, bem discreto', layout: 'linha', flor: 'nenhuma', folha: 'redonda',
    paleta: pal({ fundo: null, texto: '#262626', destaque: '#8f8f8f', folha: '#b0b0aa', folha2: '#85857f', flor: '#a9a9a3', flor2: '#c8c8c3', flor3: '#e4e4e0', miolo: '#85857f' }) },
  // azul (brit)
  { id: 'flores-azuis', nome: 'Flores azuis', categoria: 'azul', descricao: 'Buquês de florzinhas azuis nos cantos', layout: 'cantos', flor: 'campo', folha: 'fina',
    paleta: pal({ fundo: '#fafcff', texto: '#1f2a33', destaque: '#3f6e8c', folha: '#9bb7a8', folha2: '#5f8574', flor: '#5b84c4', flor2: '#9cb9e6', flor3: '#d4e2f6', miolo: '#f2d27a' }) },
  { id: 'passarinhos', nome: 'Passarinhos', categoria: 'azul', descricao: 'Passarinhos azuis num ramo florido', layout: 'passaros', flor: 'campo', folha: 'fina',
    paleta: pal({ fundo: null, texto: '#1f2a33', destaque: '#4a78a8', folha: '#a3bdae', folha2: '#6b8f7b', flor: '#7ea4d8', flor2: '#b9d0ee', flor3: '#e3edf9', miolo: '#e8c15a' }) },
  { id: 'ramos-azuis', nome: 'Ramos azuis', categoria: 'azul', descricao: 'Ramos finos azul-marinho nas laterais', layout: 'vinhas', flor: 'campo', folha: 'fina',
    paleta: pal({ fundo: null, texto: '#1c2633', destaque: '#3d5f8a', folha: '#7f9cc0', folha2: '#3d5f8a', flor: '#9cb9e6', flor2: '#c4d6f0', flor3: '#e6eef9', miolo: '#e8c15a' }) },
  { id: 'arco-ceu', nome: 'Arco azul-céu', categoria: 'azul', descricao: 'Cartão em arco sobre azul clarinho', layout: 'arco', flor: 'campo', folha: 'fina',
    paleta: pal({ fundo: '#c9dcef', cartao: '#fbfdff', texto: '#1f2a33', destaque: '#6f93b5', folha: '#a7bfd3', folha2: '#6f93b5', flor: '#7ea4d8', flor2: '#b9d0ee', flor3: '#e3edf9', miolo: '#e8c15a' }) },
  { id: 'azul-dourado', nome: 'Azul e dourado', categoria: 'azul', descricao: 'Linha azul-marinho e raminho dourado', layout: 'linha', flor: 'nenhuma', folha: 'fina',
    paleta: pal({ fundo: null, texto: '#1c2633', destaque: '#2f4d7a', folha: '#c2a477', folha2: '#a3844f', flor: '#c2a477', flor2: '#d8c39c', flor3: '#ece0c9', miolo: '#a3844f' }) },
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
    c.destaque = d; c.flor = d; c.flor2 = mistura(d, BRANCO, 0.4); c.flor3 = mistura(d, BRANCO, 0.72);
    if (m.flor === 'nenhuma') { c.folha = mistura(d, BRANCO, 0.25); c.folha2 = d; }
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
    this.pc.bruto('q'); this.pc.bruto('cm', c * fx, si * fx, -si, c, tx, ty); fn(); this.pc.bruto('Q');
  }
  m(x: number, y: number) { this.pc.bruto('m', x, y); }
  l(x: number, y: number) { this.pc.bruto('l', x, y); }
  c(a: number, b: number, c: number, d: number, e: number, f: number) { this.pc.bruto('c', a, b, c, d, e, f); }
  circ(cx: number, cy: number, r: number) {
    const k = 0.5523 * r;
    this.m(cx + r, cy);
    this.c(cx + r, cy + k, cx + k, cy + r, cx, cy + r); this.c(cx - k, cy + r, cx - r, cy + k, cx - r, cy);
    this.c(cx - r, cy - k, cx - k, cy - r, cx, cy - r); this.c(cx + k, cy - r, cx + r, cy - k, cx + r, cy);
  }
  cheio(cor: RGB, fn: () => void) { this.pc.cor(cor); fn(); this.pc.bruto('f'); }
  traco(cor: RGB, w: number, fn: () => void) { this.pc.cor(cor); this.pc.bruto('w', w); this.pc.bruto('J', 1); this.pc.bruto('j', 1); fn(); this.pc.bruto('S'); }
}

// ——— motivos ———
/** Folha da base (0,0) até a ponta (comp,0). */
function folha(k: Caneta, x: number, y: number, ang: number, comp: number, cor: RGB, veia: RGB | null, tipo: EstiloFolha) {
  k.em(x, y, ang, comp, () => {
    if (tipo === 'redonda') {
      k.cheio(cor, () => k.circ(0.5, 0, 0.42));
      k.traco(veia ?? cor, 0.05, () => { k.m(0, 0); k.l(0.3, 0); });
    } else {
      const w = tipo === 'oliva' ? 0.17 : 0.3;
      k.cheio(cor, () => { k.m(0, 0); k.c(0.25, w, 0.7, w, 1, 0); k.c(0.7, -w, 0.25, -w, 0, 0); });
      if (veia) k.traco(veia, 0.025, () => { k.m(0.06, 0); k.l(0.8, 0); });
    }
  });
}
function petala(k: Caneta, w: number) { k.m(0, 0); k.c(0.3, w, 0.95, w, 1, 0); k.c(0.95, -w, 0.3, -w, 0, 0); }
function flor5(k: Caneta, x: number, y: number, r: number, cor: RGB, miolo: RGB, n = 5, w = 0.5, rot = 0.3) {
  for (let i = 0; i < n; i++) k.em(x, y, rot + (i * 2 * Math.PI) / n, r, () => k.cheio(cor, () => petala(k, w)));
  k.cheio(miolo, () => k.circ(x, y, r * 0.24));
}
function rosa(k: Caneta, x: number, y: number, r: number, c: Cores, cor: RGB, rot: number) {
  const sombra = mistura(cor, c.miolo, 0.55);
  for (let i = 0; i < 5; i++) k.em(x, y, rot + (i * 2 * Math.PI) / 5, r, () => k.cheio(cor, () => petala(k, 0.72)));
  const claro = mistura(cor, BRANCO, 0.25);
  for (let i = 0; i < 5; i++) k.em(x, y, rot + 0.63 + (i * 2 * Math.PI) / 5, r * 0.68, () => k.cheio(claro, () => petala(k, 0.7)));
  k.cheio(mistura(cor, sombra, 0.4), () => k.circ(x, y, r * 0.36));
  k.em(x, y, rot, r, () => k.traco(sombra, 0.07, () => { k.m(-0.22, 0.05); k.c(-0.2, 0.25, 0.18, 0.28, 0.24, 0.02); k.m(0.12, -0.12); k.c(0.02, -0.24, -0.16, -0.14, -0.1, 0.02); }));
}
function peonia(k: Caneta, x: number, y: number, r: number, c: Cores, rot: number) {
  const camadas: Array<[RGB, number, number]> = [[c.flor, 1, 7], [c.flor2, 0.78, 7], [c.flor3, 0.55, 6], [c.flor2, 0.34, 5]];
  camadas.forEach(([cor, f, n], j) => { for (let i = 0; i < n; i++) k.em(x, y, rot + j * 0.4 + (i * 2 * Math.PI) / n, r * f, () => k.cheio(cor, () => petala(k, 0.62))); });
  k.cheio(c.miolo, () => { for (const [dx, dy] of [[0, 0], [0.09, 0.06], [-0.08, 0.07], [0.02, -0.09]]) k.circ(x + dx * r, y + dy * r, r * 0.05); });
}
function botao(k: Caneta, x: number, y: number, ang: number, s: number, cor: RGB, folhaCor: RGB) {
  k.em(x, y, ang, s, () => {
    k.cheio(cor, () => { k.m(0, 0); k.c(0.15, 0.32, 0.75, 0.38, 1, 0); k.c(0.75, -0.38, 0.15, -0.32, 0, 0); });
    k.cheio(folhaCor, () => { k.m(0, 0); k.c(0.2, 0.3, 0.45, 0.3, 0.55, 0.12); k.c(0.4, 0.08, 0.2, 0.05, 0, 0); k.m(0, 0); k.c(0.2, -0.3, 0.45, -0.3, 0.55, -0.12); k.c(0.4, -0.08, 0.2, -0.05, 0, 0); });
  });
}
function bagas(k: Caneta, x: number, y: number, r: number, cor: RGB) {
  k.cheio(cor, () => { k.circ(x, y, r); k.circ(x + r * 1.9, y + r * 0.6, r * 0.85); k.circ(x + r * 0.4, y + r * 1.9, r * 0.75); });
}
function roma(k: Caneta, x: number, y: number, s: number, c: Cores, ang: number) {
  k.em(x, y, ang, s, () => {
    k.cheio(c.flor, () => k.circ(0, 0, 0.5));
    k.cheio(c.miolo, () => { k.m(-0.17, 0.42); k.l(-0.24, 0.66); k.l(-0.08, 0.55); k.l(0, 0.72); k.l(0.08, 0.55); k.l(0.24, 0.66); k.l(0.17, 0.42); k.c(0.06, 0.48, -0.06, 0.48, -0.17, 0.42); });
    k.cheio(c.flor2, () => { k.m(-0.32, 0.1); k.c(-0.3, 0.3, -0.12, 0.38, 0.02, 0.36); k.c(-0.12, 0.3, -0.24, 0.22, -0.32, 0.1); });
  });
}
function passaro(k: Caneta, x: number, y: number, s: number, cor: RGB, asa: RGB, bico: RGB, olho: RGB, fx: number) {
  k.em(x, y, 0, s, () => {
    k.cheio(cor, () => {
      k.m(0, 0); k.c(0.25, 0.42, 0.85, 0.5, 1.12, 0.32); k.c(1.32, 0.2, 1.36, -0.02, 1.2, -0.1); k.c(0.9, -0.36, 0.3, -0.34, 0, 0);
      k.m(0.05, 0.04); k.l(-0.58, 0.3); k.l(-0.46, 0.05); k.l(-0.6, -0.14); k.l(0.05, -0.06);
    });
    k.cheio(asa, () => { k.m(0.3, 0.12); k.c(0.5, 0.52, 0.86, 0.46, 0.95, 0.18); k.c(0.72, 0.12, 0.48, 0.06, 0.3, 0.12); });
    k.cheio(bico, () => { k.m(1.3, 0.12); k.l(1.5, 0.06); k.l(1.3, -0.02); });
    k.cheio(olho, () => k.circ(1.12, 0.16, 0.05));
  }, fx);
}

/** Ponto e direção numa curva quadrática. */
const quad = (p0: [number, number], p1: [number, number], p2: [number, number], t: number) => {
  const u = 1 - t;
  return {
    x: u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], y: u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1],
    ang: Math.atan2(2 * u * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]), 2 * u * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0])),
  };
};
/** Ramo: haste curva com folhas alternadas, mais finas na ponta. */
function ramo(k: Caneta, m: Moldura, c: Cores, p0: [number, number], p1: [number, number], p2: [number, number], nf: number, tam: number, frutos = false) {
  const len = Math.hypot(p2[0] - p0[0], p2[1] - p0[1]);
  k.traco(c.folha2, Math.max(0.18, tam * 0.06), () => {
    k.m(p0[0], p0[1]);
    k.c(p0[0] + (2 / 3) * (p1[0] - p0[0]), p0[1] + (2 / 3) * (p1[1] - p0[1]), p2[0] + (2 / 3) * (p1[0] - p2[0]), p2[1] + (2 / 3) * (p1[1] - p2[1]), p2[0], p2[1]);
  });
  for (let i = 0; i < nf; i++) {
    const t = 0.12 + (0.86 * i) / Math.max(1, nf - 1);
    const q = quad(p0, p1, p2, Math.min(t, 0.98));
    const lado = i % 2 ? 1 : -1;
    const s = tam * (1 - 0.45 * t);
    const cor = i % 3 === 1 ? c.folha2 : c.folha;
    folha(k, q.x, q.y, q.ang + lado * (m.folha === 'redonda' ? 1.25 : 0.75), s, cor, m.folha === 'fina' ? mistura(cor, BRANCO, 0.35) : null, m.folha);
    if (frutos && i % 2 === 0 && i > 0) k.em(q.x, q.y, q.ang - lado * 0.6, s * 0.75, () => k.cheio(c.flor, () => k.circ(1, 0, 0.2)));
  }
  const fim = quad(p0, p1, p2, 1);
  folha(k, p2[0], p2[1], fim.ang, tam * 0.6, c.folha, null, m.folha);
  void len;
}
/** Flor do estilo da moldura (nada no estilo sem flor). */
function florDe(k: Caneta, m: Moldura, c: Cores, x: number, y: number, r: number, j: number) {
  const cores = [c.flor, c.flor2, c.flor3];
  if (m.flor === 'rosa') rosa(k, x, y, r, c, j % 3 === 0 ? c.flor : j % 3 === 1 ? c.flor2 : mistura(c.flor, c.flor3, 0.5), 0.4 + j);
  else if (m.flor === 'peonia') j % 2 ? rosa(k, x, y, r * 0.8, c, c.flor2, j) : peonia(k, x, y, r, c, j * 0.7);
  else if (m.flor === 'campo') {
    const cor = cores[j % 3];
    if (j % 4 === 3) flor5(k, x, y, r * 0.95, cor, c.miolo, 11, 0.2, j);
    else flor5(k, x, y, r, cor, j % 3 === 2 ? c.flor : c.miolo, 5, 0.55, j * 0.5);
  } else if (m.folha === 'oliva') k.cheio(c.flor, () => { k.circ(x, y, r * 0.32); k.circ(x + r * 0.55, y - r * 0.3, r * 0.27); });
}

/** Buquê com a base em (x, y), abrindo na direção ang. s = tamanho (mm). */
function buque(k: Caneta, m: Moldura, c: Cores, x: number, y: number, ang: number, s: number) {
  const ramos: Array<[number, number, number]> = [[-1.05, 0.95, 0.12], [-0.45, 1.05, -0.1], [0.45, 1.05, 0.1], [1.05, 0.95, -0.12]];
  for (const [da, f, curva] of ramos) {
    const a = ang + da * 0.75, comp = s * f;
    const p2: [number, number] = [x + Math.cos(a) * comp, y + Math.sin(a) * comp];
    const p1: [number, number] = [x + Math.cos(a + curva * 3) * comp * 0.55, y + Math.sin(a + curva * 3) * comp * 0.55];
    ramo(k, m, c, [x, y], p1, p2, 8, s * 0.22, m.folha === 'oliva');
  }
  if (m.flor === 'nenhuma') {
    for (const da of [-0.25, 0.25]) { const a = ang + da; ramo(k, m, c, [x, y], [x + Math.cos(a) * s * 0.3, y + Math.sin(a) * s * 0.3], [x + Math.cos(a) * s * 0.7, y + Math.sin(a) * s * 0.7], 5, s * 0.17); }
    return;
  }
  const flores: Array<[number, number, number]> = [[0, 0.2, 0.2], [0.62, 0.46, 0.14], [-0.6, 0.48, 0.13], [0.2, 0.62, 0.1], [-0.15, 0.78, 0.075]];
  flores.forEach(([da, d, r], j) => {
    const a = ang + da;
    florDe(k, m, c, x + Math.cos(a) * s * d, y + Math.sin(a) * s * d, s * r, j);
  });
  botao(k, x + Math.cos(ang + 0.95) * s * 0.78, y + Math.sin(ang + 0.95) * s * 0.78, ang + 0.95, s * 0.12, c.flor2, c.folha2);
  botao(k, x + Math.cos(ang - 0.95) * s * 0.8, y + Math.sin(ang - 0.95) * s * 0.8, ang - 0.95, s * 0.11, c.flor, c.folha2);
}

/** Guirlanda: dois ramos saindo do centro (cx, cy) para os lados, caindo um pouco, com flores no meio. */
function guirlanda(k: Caneta, m: Moldura, c: Cores, cx: number, cy: number, larg: number, alt: number, flores = true) {
  for (const lado of [-1, 1]) {
    ramo(k, m, c, [cx, cy], [cx + lado * larg * 0.3, cy + alt * 0.45], [cx + lado * larg * 0.5, cy - alt * 0.15], 9, alt * 0.55, m.folha === 'oliva');
    ramo(k, m, c, [cx, cy], [cx + lado * larg * 0.22, cy - alt * 0.25], [cx + lado * larg * 0.36, cy - alt * 0.5], 6, alt * 0.42);
  }
  if (!flores || m.flor === 'nenhuma') { if (m.folha === 'oliva') bagas(k, cx - 0.8, cy - 0.4, alt * 0.09, c.flor); return; }
  florDe(k, m, c, cx, cy, alt * 0.3, 0);
  florDe(k, m, c, cx - alt * 0.5, cy + alt * 0.05, alt * 0.2, 1);
  florDe(k, m, c, cx + alt * 0.5, cy + alt * 0.08, alt * 0.19, 2);
  florDe(k, m, c, cx - alt * 0.9, cy - alt * 0.12, alt * 0.13, 4);
  florDe(k, m, c, cx + alt * 0.92, cy - alt * 0.1, alt * 0.13, 5);
}
function raminho(k: Caneta, m: Moldura, c: Cores, cx: number, cy: number, larg: number, flor = true) {
  for (const lado of [-1, 1]) ramo(k, m, c, [cx, cy], [cx + lado * larg * 0.25, cy + larg * 0.08], [cx + lado * larg * 0.5, cy - larg * 0.02], 5, larg * 0.16);
  if (flor && m.flor !== 'nenhuma') florDe(k, m, c, cx, cy, larg * 0.11, 0);
  else k.cheio(c.destaque, () => k.circ(cx, cy, Math.max(0.5, larg * 0.035)));
}

// ——— composição por layout ———
/** Faixa de cada lado reservada para o desenho, em mm. */
function reserva(m: Moldura, W: number, H: number, e = 1): { lado: number; topo: number; base: number } {
  const s = Math.min(W * 0.46, H * 0.18) * e;
  switch (m.layout) {
    case 'cantos': case 'romas': return { lado: 4.5, topo: s * 0.9 + 2, base: s * 0.9 + 2 };
    case 'guirlanda': return { lado: 4.5, topo: Math.min(H * 0.16, W * 0.3) * e + 3, base: W * 0.12 * e + 3 };
    case 'passaros': return { lado: 4.5, topo: Math.min(H * 0.17, W * 0.32) * e + 3.5, base: W * 0.12 * e + 3 };
    case 'vinhas': return { lado: 8 * e, topo: 6, base: 6 };
    case 'linha': return { lado: 6.5, topo: W * 0.12 * e + 5, base: 7.5 };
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

/** Desenha a moldura num painel. (x, y) = canto inferior esquerdo, em pontos; L, A em pontos. */
/** escala < 1 deixa o desenho menor (mais espaço para rezas longas). */
export function desenhaMoldura(pc: Pincel, m: Moldura, c: Cores, x: number, y: number, L: number, A: number, tipo: TipoFace, coroa = false, escala = 1) {
  const k = new Caneta(pc);
  const e = escala;
  const W = L / MM, H = A / MM;
  pc.salva();
  k.em(x, y, 0, MM, () => {
    const s = Math.min(W * 0.46, H * 0.18) * e;
    switch (m.layout) {
      case 'cantos':
        buque(k, m, c, 1.5, H - 1.5, -Math.PI / 4, s);
        buque(k, m, c, W - 1.5, 1.5, (3 * Math.PI) / 4, s);
        break;
      case 'romas': {
        for (const [bx, by, a] of [[1.5, H - 1.5, -Math.PI / 4], [W - 1.5, 1.5, (3 * Math.PI) / 4]] as const) {
          const mm = { ...m, flor: 'nenhuma' as const };
          buque(k, mm, c, bx, by, a, s);
          roma(k, bx + Math.cos(a) * s * 0.3, by + Math.sin(a) * s * 0.3, s * 0.34, c, 0);
          roma(k, bx + Math.cos(a + 0.7) * s * 0.62, by + Math.sin(a + 0.7) * s * 0.62, s * 0.22, c, 0.3);
          florDe(k, m, c, bx + Math.cos(a - 0.62) * s * 0.6, by + Math.sin(a - 0.62) * s * 0.6, s * 0.1, 1);
        }
        break;
      }
      case 'guirlanda': {
        const alt = Math.min(H * 0.16, W * 0.3) * e;
        guirlanda(k, m, c, W / 2, H - alt * 0.55 - 1.5, W - 6, alt);
        raminho(k, m, c, W / 2, 1.5 + 3 * e, W * 0.4 * e);
        break;
      }
      case 'passaros': {
        const alt = Math.min(H * 0.17, W * 0.32) * e;
        const cy = H - alt * 0.62 - 1.5;
        guirlanda(k, m, c, W / 2, cy, W - 6, alt * 0.85);
        const ave = alt * 0.36;
        const asa = mistura(c.flor, c.texto, 0.25);
        passaro(k, W / 2 - alt * 0.75 - ave * 0.6, cy + alt * 0.4, ave, c.flor, asa, c.miolo, c.texto, 1);
        if (m.id === 'pombinhos' || W > 65) passaro(k, W / 2 + alt * 0.75 + ave * 0.6, cy + alt * 0.4, ave, c.flor2, asa, c.miolo, c.texto, -1);
        raminho(k, m, c, W / 2, 1.5 + 3 * e, W * 0.4 * e);
        break;
      }
      case 'vinhas': {
        for (const lado of [0, 1]) {
          const X = (v: number) => (lado ? W - v : v);
          const n = Math.max(10, Math.round(H / 7));
          ramo(k, m, c, [X(3 * e), 2.5], [X(5.2 * e), H / 2], [X(3 * e), H - 2.5], n, 4.2 * e);
          if (m.flor !== 'nenhuma') [0.22, 0.5, 0.78].forEach((t, j) => { const q = quad([X(3 * e), 2.5], [X(5.2 * e), H / 2], [X(3 * e), H - 2.5], t); florDe(k, m, c, q.x, q.y, 1.9 * e, j + lado); });
        }
        break;
      }
      case 'linha': {
        const esc = escala, e = 3;
        k.traco(c.destaque, 0.3, () => { k.m(e, e); k.l(W - e, e); k.l(W - e, H - e); k.l(e, H - e); k.pc.bruto('h'); });
        k.traco(c.destaque, 0.15, () => { k.m(e + 1.1, e + 1.1); k.l(W - e - 1.1, e + 1.1); k.l(W - e - 1.1, H - e - 1.1); k.l(e + 1.1, H - e - 1.1); k.pc.bruto('h'); });
        raminho(k, m, c, W / 2, H - e - W * 0.07 * esc - 2, W * 0.42 * esc);
        k.cheio(c.destaque, () => k.circ(W / 2, e + 3.2, 0.6));
        break;
      }
      case 'arco': {
        const ee = 3.5 - (1 - e) * 2.5, r = (W - 2 * ee) / 2, ry = r * e, kk = 0.5523, ym = H - ee - ry;
        const arco = (d: number) => {
          const rr = r - d, rv = ry - d, x0 = ee + d, x1 = W - ee - d, yb = ee + d;
          k.m(x0, yb); k.l(x1, yb); k.l(x1, ym);
          k.c(x1, ym + rv * kk, W / 2 + rr * kk, ym + rv, W / 2, ym + rv);
          k.c(W / 2 - rr * kk, ym + rv, x0, ym + rv * kk, x0, ym); k.pc.bruto('h');
        };
        k.cheio(c.cartao, () => arco(0));
        k.traco(c.destaque, 0.25, () => arco(1.4));
        raminho(k, m, c, W / 2, H - ee - 2 - 3 * e, W * 0.36 * e);
        break;
      }
    }
    if (coroa && tipo === 'capa-monograma') {
      // coroa de folhas em volta do monograma
      const R = Math.min(W, H) * 0.36, cx = W / 2, cy = H / 2;
      for (const lado of [-1, 1]) ramo(k, m, c, [cx + lado * R * 0.12, cy - R], [cx + lado * R * 1.45, cy - R * 0.1], [cx + lado * R * 0.35, cy + R * 0.95], 12, R * 0.26, m.folha === 'oliva');
      if (m.flor !== 'nenhuma') { florDe(k, m, c, cx, cy - R, R * 0.17, 0); florDe(k, m, c, cx - R * 0.3, cy - R * 0.92, R * 0.11, 1); florDe(k, m, c, cx + R * 0.3, cy - R * 0.92, R * 0.11, 2); }
    }
  });
  pc.salva();
}
