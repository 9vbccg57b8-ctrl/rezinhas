// C4 — Temas. Ornamentos são desenhos geométricos próprios (sem arte de terceiros).
// Cores em RGB 0–1. "fundo: null" = sem fundo (recomendado na impressão digital).

export type RGB = [number, number, number];
export const hex = (h: string): RGB => {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(h);
  if (!m) throw new Error(`cor inválida: ${h}`);
  return [parseInt(m[1], 16) / 255, parseInt(m[2], 16) / 255, parseInt(m[3], 16) / 255];
};

export interface Tema {
  id: string;
  nome: string;
  fundo: RGB | null;
  texto: RGB;
  destaque: RGB;
  moldura: 'nenhuma' | 'fina' | 'dupla';
  ornamento: 'losango' | 'ramo' | 'pontos';
  fontes: { hebraico: string; corpo: string; titulo: string; capa: string };
}

export const TEMAS: Tema[] = [
  { id: 'classico', nome: 'Clássico', fundo: null, texto: hex('#2a2622'), destaque: hex('#9c7a3c'), moldura: 'fina', ornamento: 'losango', fontes: { hebraico: 'hebraico', corpo: 'Crimson Text', titulo: 'Cardo', capa: 'Cardo' } },
  { id: 'delicado', nome: 'Delicado', fundo: hex('#fbf7f2'), texto: hex('#3b3433'), destaque: hex('#b07a82'), moldura: 'dupla', ornamento: 'ramo', fontes: { hebraico: 'hebraico', corpo: 'Crimson Text', titulo: 'Cardo', capa: 'Cardo' } },
  { id: 'moderno', nome: 'Moderno', fundo: null, texto: hex('#1f2a33'), destaque: hex('#3f6e8c'), moldura: 'nenhuma', ornamento: 'pontos', fontes: { hebraico: 'hebraico', corpo: 'Crimson Text', titulo: 'Cardo', capa: 'Cardo' } },
];

export const tema = (id: string) => {
  const t = TEMAS.find(t => t.id === id);
  if (!t) throw new Error(`tema desconhecido: ${id}`);
  return t;
};
