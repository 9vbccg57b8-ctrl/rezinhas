// Catálogo de modelos de convite, agrupados por tema. Cada modelo junta um fundo (cor e textura),
// uma estrutura (onde fica o texto), um enfeite desenhado (flores, folhas, bichinhos…), as cores e
// as letras sugeridas. A pessoa escolhe o tema, vê os modelos daquele tema já com o texto dela, e
// depois pode trocar a letra, o monograma, a cor e o tamanho.
import * as A from './arte.ts';
import type { Ctx, Rng } from './arte.ts';
import { MODELOS_SANFONA } from './molduras-sanfona.ts';

export interface Paleta { fundo: string; papel: string; tinta: string; destaque: string; suave: string; linha: string; flores: string[]; folhas: string[] }
export type Fundo = 'liso' | 'papel' | 'linho' | 'marmore' | 'facetas' | 'aquarela' | 'algodao';
export type Estrutura = 'livre' | 'cartao' | 'arco' | 'oval' | 'dupla' | 'rasgado';
export interface Caixa { x: number; y: number; w: number; h: number }
export interface Cena { W: number; H: number; p: Paleta; r: Rng; area: Caixa; cartao?: Caixa }
type Enfeite = (ctx: Ctx, c: Cena) => void;

export interface Modelo {
  id: string; nome: string; tema: string;
  paleta: Paleta; fundo: Fundo; estrutura: Estrutura;
  /** Desenho atrás do cartão (padrão de fundo) e por cima dele (cantos que invadem o cartão). */
  atras?: Enfeite; frente?: Enfeite;
  letraDestaque: string; letraTexto: string; monograma: string;
  data: 'barras' | 'extenso' | 'tripla' | 'grande';
  /** Texto pequeno em caixa alta espaçada (como nos convites de referência) ou normal. */
  caixaAlta?: boolean;
  /** Margem extra do texto, em fração da largura (para enfeites grandes nas laterais). */
  margem?: number;
  /** Parte de baixo reservada para o desenho (ursinho, selo), em fração da altura. */
  rodape?: number;
  /** Área do texto em frações (molduras que já sabem onde sobra espaço). */
  areaFr?: { x0: number; x1: number; y0: number; y1: number };
  origem?: string;
}
export interface Tema { id: string; nome: string; descricao: string }
export const TEMAS: Tema[] = [
  { id: 'flores', nome: 'Flores', descricao: 'Rosas, peônias, flores do campo' },
  { id: 'folhas', nome: 'Folhas e verde', descricao: 'Eucalipto, oliveira, pomar' },
  { id: 'colorido', nome: 'Colorido', descricao: 'Jardim alegre, aquarela' },
  { id: 'neutro', nome: 'Neutro e clássico', descricao: 'Papel, linho, dourado' },
  { id: 'azul', nome: 'Azul', descricao: 'Flores azuis, hortênsias, céu' },
  { id: 'rosa', nome: 'Rosa', descricao: 'Para menina: delicado e rosado' },
  { id: 'bebe', nome: 'Bichinhos', descricao: 'Ursinho, safári, passarinhos' },
  { id: 'tradicao', nome: 'Tradição', descricao: 'Romãs, oliveira, Jerusalém, papel recortado' },
];

// ---------- enfeites ----------
const min = (c: Cena) => Math.min(c.W, c.H);

/** Buquê de canto: folhas abertas em leque e flores no centro. */
type OpBuque = { flores?: 'rosa' | 'peonia' | 'campo' | 'anemona' | 'margarida' | 'hortensia' | 'nenhuma'; ramo?: A.TipoRamo; n?: number; bagas?: boolean };
function buque(ctx: Ctx, c: Cena, x: number, y: number, ang: number, t: number, o: OpBuque = {}) {
  const { p, r } = c; const n = o.n ?? 7;
  for (let i = 0; i < n; i++) {
    const a = ang + (i / (n - 1) - 0.5) * 1.9 + A.gauss(r) * 0.12;
    A.ramo(ctx, { x, y, ang: a, comp: t * A.entre(r, 0.75, 1.1), curv: A.gauss(r) * 0.7, tipo: o.ramo ?? (i % 3 === 0 ? 'eucalipto' : 'comum'), cores: p.folhas, folha: t * 0.17 }, r);
  }
  if (o.bagas) for (let i = 0; i < 3; i++) A.bagas(ctx, x, y, ang + (i - 1) * 0.6, t * 0.7, p.flores[i % p.flores.length], p.folhas[0], r);
  const tipo = o.flores ?? 'rosa'; if (tipo === 'nenhuma') return;
  const nf = tipo === 'campo' || tipo === 'margarida' ? 5 : 3;
  for (let i = 0; i < nf; i++) {
    const a = ang + (i - (nf - 1) / 2) * 0.55, d = t * (0.18 + 0.2 * (i % 2));
    const fx = x + Math.cos(a) * d, fy = y + Math.sin(a) * d;
    const cor = p.flores[i % p.flores.length];
    if (tipo === 'hortensia') A.hortensia(ctx, fx, fy, t * 0.22, [cor, A.clareia(cor, 0.3), A.escurece(cor, 0.15)], r);
    else A.flor(ctx, fx, fy, t * (tipo === 'campo' || tipo === 'margarida' ? 0.1 : i === 1 ? 0.24 : 0.18), [cor, A.escurece(cor, 0.25)], r, tipo);
  }
}
const cantos = (o: OpBuque, escala = 0.42, quatro = false): Enfeite => (ctx, c) => {
  const t = min(c) * escala * (c.H < c.W * 1.2 ? 0.8 : 1);
  buque(ctx, c, c.W * 0.02, c.H * 0.02, Math.PI / 4, t, o);
  buque(ctx, c, c.W * 0.98, c.H * 0.98, Math.PI * 1.25, t, o);
  if (quatro) { buque(ctx, c, c.W * 0.98, c.H * 0.02, Math.PI * 0.75, t * 0.8, o); buque(ctx, c, c.W * 0.02, c.H * 0.98, -Math.PI / 4, t * 0.8, o); }
};
/** Guirlanda: ramos saindo dos cantos de cima, arqueando, e um raminho embaixo. */
const guirlanda = (o: { flores?: 'rosa' | 'peonia' | 'campo' | 'margarida' | 'anemona' | 'hortensia'; frutas?: 'maca' | 'roma'; ramo?: A.TipoRamo; base?: boolean; abelhas?: boolean }): Enfeite => (ctx, c) => {
  const { W, H, p, r } = c; const t = W * 0.42;
  for (const lado of [1, -1]) {
    const x0 = lado > 0 ? -W * 0.02 : W * 1.02; const ang = lado > 0 ? -0.05 : Math.PI + 0.05;
    for (let k = 0; k < 3; k++) A.ramo(ctx, { x: x0, y: H * (0.03 + k * 0.025), ang: ang + lado * (0.15 + k * 0.25), comp: t * (1 - k * 0.2), curv: lado * (0.7 - k * 0.15), tipo: o.ramo ?? 'comum', cores: p.folhas, folha: W * 0.055, densidade: 1.3 }, r);
    for (let k = 0; k < 2; k++) A.ramo(ctx, { x: x0, y: H * 0.1, ang: lado > 0 ? 1.35 - k * 0.25 : Math.PI - 1.35 + k * 0.25, comp: H * (0.3 - k * 0.08), curv: -lado * 0.5, tipo: o.ramo ?? 'comum', cores: p.folhas, folha: W * 0.055 }, r);
    const nf = 4;
    for (let i = 0; i < nf; i++) {
      const fx = lado > 0 ? W * (0.04 + i * 0.09) : W * (0.96 - i * 0.09); const fy = H * (0.03 + 0.03 * Math.sin(i * 1.3)) + W * 0.03 * i * 0.4;
      const cor = p.flores[i % p.flores.length];
      if (o.frutas) A.fruta(ctx, fx, fy + W * 0.05, W * 0.028, cor, p.folhas[0], r, o.frutas);
      else if (o.flores === 'hortensia') A.hortensia(ctx, fx, fy, W * 0.05, [cor, A.clareia(cor, 0.3)], r);
      else A.flor(ctx, fx, fy, W * (o.flores === 'campo' ? 0.028 : 0.045), [cor, A.escurece(cor, 0.25)], r, o.flores ?? 'rosa');
    }
    for (let i = 0; i < 3; i++) { const fy = H * (0.18 + i * 0.1); const fx = lado > 0 ? W * (0.03 + 0.015 * i) : W * (0.97 - 0.015 * i); const cor = p.flores[(i + 1) % p.flores.length]; if (o.frutas) A.fruta(ctx, fx, fy, W * 0.024, cor, p.folhas[0], r, o.frutas); else A.flor(ctx, fx, fy, W * 0.03, [cor, A.escurece(cor, 0.25)], r, o.flores === 'peonia' || o.flores === 'hortensia' ? 'rosa' : o.flores ?? 'rosa'); }
  }
  if (o.base !== false) {
    for (const lado of [1, -1]) A.ramo(ctx, { x: W / 2, y: H * 0.985, ang: lado > 0 ? -0.15 : Math.PI + 0.15, comp: W * 0.42, curv: -lado * 0.25, tipo: o.ramo ?? 'comum', cores: p.folhas, folha: W * 0.045 }, r);
    if (o.frutas) for (let i = -1; i <= 1; i++) A.fruta(ctx, W / 2 + i * W * 0.06, H * 0.97, W * 0.026, p.flores[(i + 3) % p.flores.length], p.folhas[0], r, o.frutas);
    else A.flor(ctx, W / 2, H * 0.975, W * 0.04, [p.flores[0], A.escurece(p.flores[0], 0.25)], r, o.flores === 'hortensia' ? 'campo' : o.flores ?? 'rosa');
  }
  if (o.abelhas) { A.abelha(ctx, W * 0.3, H * 0.14, W * 0.008); A.abelha(ctx, W * 0.8, H * 0.82, W * 0.008); A.abelha(ctx, W * 0.15, H * 0.62, W * 0.007); }
};
/** Ramos que sobem pelas laterais, com flores (ou hortênsias) espalhadas. */
const laterais = (o: { flores?: 'hortensia' | 'campo' | 'rosa' | 'nenhuma'; ramo?: A.TipoRamo; traco?: boolean }): Enfeite => (ctx, c) => {
  const { W, H, p, r } = c;
  for (const lado of [0, 1]) {
    const x = lado ? W * 0.93 : W * 0.07;
    for (let k = 0; k < 2; k++) {
      const y0 = k ? H * 0.5 : H * 0.99; const ang = k ? -Math.PI / 2 : -Math.PI / 2;
      A.ramo(ctx, { x, y: y0, ang: ang + (lado ? -0.05 : 0.05), comp: H * 0.48, curv: (lado ? 0.2 : -0.2), tipo: o.ramo ?? 'comum', cores: p.folhas, folha: W * 0.05, densidade: 1.5 }, r);
    }
    if (o.flores && o.flores !== 'nenhuma') for (let i = 0; i < 3; i++) {
      const y = H * (0.2 + i * 0.3); const cor = p.flores[i % p.flores.length];
      if (o.flores === 'hortensia') A.hortensia(ctx, x, y, W * 0.05, [cor, A.clareia(cor, 0.35), A.escurece(cor, 0.15)], r);
      else A.flor(ctx, x, y, W * 0.035, [cor, A.escurece(cor, 0.25)], r, o.flores);
    }
  }
};
/** Bolinhas de aquarela espalhadas, mais densas nas bordas. */
const bolinhas = (densidade = 1): Enfeite => (ctx, c) => {
  const { W, H, p, r } = c; const n = Math.round(160 * densidade * H / W);
  for (let i = 0; i < n; i++) {
    const x = r() * W, y = r() * H; const dx = Math.min(x, W - x) / W, dy = Math.min(y, H - y) / H;
    const borda = Math.min(dx * 2.2, dy * 3); if (r() < borda * 2.2) continue;
    A.bolinha(ctx, x, y, W * A.entre(r, 0.008, 0.026), p.flores[Math.floor(r() * p.flores.length)], r, 0.28);
  }
};
const nuvens: Enfeite = (ctx, c) => {
  const { W, H, p, r } = c;
  for (let i = 0; i < 26; i++) { const lado = i % 4; const t = W * A.entre(r, 0.06, 0.1); const x = lado === 0 ? r() * W : lado === 1 ? W - r() * W * 0.06 : lado === 2 ? r() * W : r() * W * 0.06; const y = lado === 0 ? r() * H * 0.06 : lado === 2 ? H - r() * H * 0.05 : r() * H; A.nuvem(ctx, x, y, t, p.papel, r, 0.95); }
  const linha = A.rgba(p.destaque, 0.6);
  const aviao = (x: number, y: number, a: number) => {
    ctx.save(); ctx.setLineDash([W * 0.006, W * 0.008]); ctx.strokeStyle = linha; ctx.lineWidth = W * 0.0018; ctx.beginPath(); ctx.moveTo(x - Math.cos(a) * W * 0.12, y - Math.sin(a) * W * 0.12 + W * 0.03); ctx.quadraticCurveTo(x - Math.cos(a) * W * 0.06, y - W * 0.03, x - Math.cos(a) * W * 0.02, y); ctx.stroke(); ctx.restore();
    A.aviaozinho(ctx, x, y, W * 0.028, a, A.rgba(p.destaque, 0.8));
  };
  aviao(W * 0.88, H * 0.18, -0.4); aviao(W * 0.14, H * 0.5, 0.2); aviao(W * 0.86, H * 0.72, -0.2); aviao(W * 0.16, H * 0.9, -0.3);
};
const listras: Enfeite = (ctx, c) => {
  const { W, H, p, r } = c; const n = 11; const lw = W / n;
  for (let i = 0; i < n; i += 2) { const x = i * lw + lw * 0.5; A.aguada(ctx, [[x, -10], [x + lw * 0.8, -10], [x + lw * 0.8 + A.gauss(r) * 6, H + 10], [x + A.gauss(r) * 6, H + 10]], p.flores[0], r, { camadas: 5, alfa: 0.14, forca: 0.02, borda: 0 }); }
};
const ursinhoBase = (cor?: string): Enfeite => (ctx, c) => { const { W, H, p, r } = c; const cx = c.cartao ? c.cartao.x + c.cartao.w * 0.72 : W * 0.75; const cy = c.cartao ? c.cartao.y + c.cartao.h : H * 0.86; A.ursinho(ctx, cx, cy - W * 0.06, W * 0.1, cor ?? '#e3c9a6', p.flores[0], r); };
const trelica: Enfeite = (ctx, c) => {
  const { W, H, p } = c; const passo = W * 0.06; ctx.save(); ctx.lineCap = 'round';
  for (let k = -H; k < W + H; k += passo) for (const s of [1, -1]) {
    ctx.strokeStyle = A.rgba(p.folhas[0], 0.85); ctx.lineWidth = W * 0.011;
    ctx.beginPath(); if (s > 0) { ctx.moveTo(k, 0); ctx.lineTo(k + H, H); } else { ctx.moveTo(k, H); ctx.lineTo(k + H, 0); } ctx.stroke();
    ctx.strokeStyle = A.rgba(A.clareia(p.folhas[0], 0.5), 0.6); ctx.lineWidth = W * 0.003; ctx.stroke();
  }
  ctx.restore();
};
const facetasFundo: Enfeite = (ctx, c) => A.facetas(ctx, c.W, c.H, c.p.fundo, c.r);
const padraoFloral: Enfeite = (ctx, c) => {
  const { W, H, p, r } = c; const passo = W * 0.3;
  for (let y = -passo * 0.3; y < H + passo; y += passo * 0.8) for (let x = ((y / passo) % 2 ? passo / 2 : 0) - passo * 0.3; x < W + passo; x += passo) {
    for (let k = 0; k < 4; k++) A.ramo(ctx, { x, y, ang: k * 1.6 + r(), comp: passo * 0.45, curv: A.gauss(r) * 0.6, cores: p.folhas, folha: passo * 0.09 }, r);
    A.flor(ctx, x, y, passo * 0.16, [p.flores[0], A.escurece(p.flores[0], 0.3)], r, 'peonia');
    A.bagas(ctx, x + passo * 0.25, y + passo * 0.2, 0.4, passo * 0.3, p.flores[1] ?? p.flores[0], p.folhas[0], r);
    A.flor(ctx, x - passo * 0.3, y + passo * 0.25, passo * 0.06, [p.flores[2] ?? p.flores[0], A.escurece(p.flores[0], 0.2)], r, 'campo');
  }
};
const aguadaCantos: Enfeite = (ctx, c) => {
  const { W, H, p, r } = c;
  A.aguada(ctx, A.circulo(W * 0.92, H * 0.06, W * 0.22, 16), p.flores[1] ?? p.flores[0], r, { camadas: 6, alfa: 0.07, forca: 0.4, borda: 0 });
  A.aguada(ctx, A.circulo(W * 0.05, H * 0.85, W * 0.25, 16), p.flores[1] ?? p.flores[0], r, { camadas: 6, alfa: 0.07, forca: 0.4, borda: 0 });
  for (let i = 0; i < 40; i++) { const x = W * (0.7 + r() * 0.3), y = H * (0.2 + r() * 0.4); ctx.fillStyle = A.rgba(p.flores[0], A.entre(r, 0.3, 0.7)); ctx.beginPath(); ctx.arc(x, y, W * A.entre(r, 0.001, 0.004), 0, 7); ctx.fill(); }
};
const ramoUnico = (o: { tipo?: A.TipoRamo; frutos?: boolean }): Enfeite => (ctx, c) => {
  const { W, H, p, r } = c;
  A.ramo(ctx, { x: W * 0.02, y: H * 0.05, ang: 0.6, comp: W * 0.32, curv: 0.6, tipo: o.tipo ?? 'oliveira', cores: p.folhas, folha: W * 0.08, frutos: o.frutos ? A.escurece(p.folhas[0], 0.3) : undefined }, r);
  A.ramo(ctx, { x: W * 0.98, y: H * 0.95, ang: Math.PI + 0.7, comp: W * 0.38, curv: 0.5, tipo: o.tipo ?? 'oliveira', cores: p.folhas, folha: W * 0.085, frutos: o.frutos ? A.escurece(p.folhas[0], 0.3) : undefined }, r);
  A.ramo(ctx, { x: W * 0.98, y: H * 0.95, ang: -Math.PI / 2 - 0.3, comp: W * 0.3, curv: -0.3, tipo: o.tipo ?? 'oliveira', cores: p.folhas, folha: W * 0.08 }, r);
};
/** Samambaias em relevo subindo pela lateral direita, e selo de cera. */
const samambaiaSelo: Enfeite = (ctx, c) => {
  const { W, H, p, r } = c; const cx = c.cartao ?? { x: 0, y: 0, w: W, h: H };
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.18)'; ctx.shadowBlur = W * 0.004; ctx.shadowOffsetX = W * 0.002; ctx.shadowOffsetY = W * 0.002;
  for (let k = 0; k < 4; k++) A.ramo(ctx, { x: cx.x + cx.w * (0.88 + k * 0.02), y: cx.y + cx.h * (0.98 - k * 0.22), ang: -Math.PI / 2 - 0.15 + A.gauss(r) * 0.1, comp: cx.h * 0.3, curv: -0.3, tipo: 'samambaia', cores: [A.escurece(p.papel, 0.06), A.escurece(p.papel, 0.1)], folha: W * 0.08, densidade: 1.1 }, r);
  for (let k = 0; k < 2; k++) A.ramo(ctx, { x: cx.x + cx.w * 0.08, y: cx.y + cx.h * (0.98 - k * 0.15), ang: -Math.PI / 2 + 0.3, comp: cx.h * 0.2, curv: 0.3, tipo: 'samambaia', cores: [A.escurece(p.papel, 0.06)], folha: W * 0.06 }, r);
  ctx.restore();
  // fita e selo
  const sy = cx.y + cx.h * 0.9, sx = cx.x + cx.w * 0.78;
  ctx.save(); ctx.strokeStyle = A.rgba(p.destaque, 0.9); ctx.lineWidth = W * 0.006;
  for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-10, sy + d * W * 0.01 + W * 0.04); ctx.quadraticCurveTo(W / 2, sy + d * W * 0.012 + W * 0.02, W + 10, sy + d * W * 0.01 - W * 0.06); ctx.stroke(); }
  ctx.restore();
  const raio = W * 0.075; const pts = Array.from({ length: 22 }, (_, i) => { const a = i / 22 * Math.PI * 2; const rr = raio * (1 + A.gauss(r) * 0.05); return [sx + Math.cos(a) * rr, sy + Math.sin(a) * rr] as A.Pt; });
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = W * 0.012; ctx.shadowOffsetY = W * 0.004; ctx.fillStyle = p.destaque; A.caminho(ctx, pts); ctx.fill(); ctx.restore();
  const g = ctx.createRadialGradient(sx - raio * 0.3, sy - raio * 0.3, raio * 0.1, sx, sy, raio); g.addColorStop(0, A.rgba('#ffffff', 0.25)); g.addColorStop(1, A.rgba('#000000', 0.2));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy, raio * 0.95, 0, 7); ctx.fill();
  ctx.strokeStyle = A.rgba(A.escurece(p.destaque, 0.35), 0.7); ctx.lineWidth = W * 0.003; ctx.beginPath(); ctx.arc(sx, sy, raio * 0.72, 0, 7); ctx.stroke();
  A.ramo(ctx, { x: sx, y: sy + raio * 0.5, ang: -Math.PI / 2, comp: raio * 1, curv: 0, tipo: 'comum', cores: [A.escurece(p.destaque, 0.4)], folha: raio * 0.3 }, r);
};
const bichinhos: Enfeite = (ctx, c) => {
  const { W, H, p, r } = c; const t = W * 0.095; const cor = A.escurece(p.folhas[0], 0.05);
  const lugares: Array<[number, number, number]> = [[0.12, 0.08, 0], [0.5, 0.05, 1], [0.88, 0.09, 2], [0.07, 0.35, 3], [0.93, 0.4, 0], [0.08, 0.65, 1], [0.92, 0.68, 2], [0.15, 0.93, 3], [0.55, 0.95, 0], [0.86, 0.93, 1]];
  for (const [x, y, k] of lugares) {
    const px = W * x, py = H * y;
    if (k === 0) A.ursinho(ctx, px, py, t * 0.75, '#d9bf9c', p.flores[0], r);
    else if (k === 1) A.elefante(ctx, px, py, t * 0.8, cor, r);
    else if (k === 2) A.patinho(ctx, px, py, t * 0.7, p.flores[1] ?? '#f2d46b', r);
    else A.ramo(ctx, { x: px, y: py + t * 0.6, ang: -Math.PI / 2, comp: t * 1.6, curv: 0.3, cores: p.folhas, folha: t * 0.35 }, r);
  }
  for (let i = 0; i < 18; i++) { const x = r() * W, y = r() * H; const dx = Math.min(x, W - x) / W, dy = Math.min(y, H - y) / H; if (dx > 0.12 && dy > 0.1) continue; A.estrela(ctx, x, y, W * 0.008, p.flores[0], 5, 0.5); }
};
const passarinhos: Enfeite = (ctx, c) => {
  const { W, H, p, r } = c;
  A.ramo(ctx, { x: -W * 0.02, y: H * 0.12, ang: -0.1, comp: W * 0.6, curv: 0.35, cores: p.folhas, folha: W * 0.06, densidade: 1.2 }, r);
  A.passarinho(ctx, W * 0.33, H * 0.12, W * 0.07, p.flores[0], r, -1);
  A.ramo(ctx, { x: W * 1.02, y: H * 0.9, ang: Math.PI + 0.1, comp: W * 0.55, curv: 0.35, cores: p.folhas, folha: W * 0.06, densidade: 1.2 }, r);
  A.passarinho(ctx, W * 0.7, H * 0.89, W * 0.07, p.flores[1] ?? p.flores[0], r, 1);
  for (let i = 0; i < 4; i++) A.flor(ctx, W * (0.05 + i * 0.08), H * (0.12 + Math.sin(i) * 0.02), W * 0.025, [p.flores[i % p.flores.length], A.escurece(p.flores[0], 0.2)], r, 'campo');
};
const estrelasLua: Enfeite = (ctx, c) => {
  const { W, H, p, r } = c;
  for (let i = 0; i < 40; i++) { const x = r() * W, y = r() * H; const dx = Math.min(x, W - x) / W, dy = Math.min(y, H - y) / H; if (dx > 0.14 && dy > 0.1) continue; A.estrela(ctx, x, y, W * A.entre(r, 0.006, 0.016), p.flores[i % p.flores.length], 5, 0.75); }
  ctx.save(); ctx.fillStyle = A.rgba(p.flores[0], 0.85); ctx.beginPath(); ctx.arc(W * 0.84, H * 0.1, W * 0.06, 0, 7); ctx.fill(); ctx.fillStyle = p.fundo; ctx.beginPath(); ctx.arc(W * 0.87, H * 0.085, W * 0.055, 0, 7); ctx.fill(); ctx.restore();
  A.nuvem(ctx, W * 0.15, H * 0.92, W * 0.12, '#ffffff', r, 0.85); A.nuvem(ctx, W * 0.86, H * 0.95, W * 0.09, '#ffffff', r, 0.85);
};
const ramoBege: Enfeite = (ctx, c) => {
  const { W, H, p, r } = c;
  for (const [x, y, a] of [[W * 0.5, H * 0.035, 0], [W * 0.5, H * 0.965, Math.PI]] as Array<[number, number, number]>) {
    for (const lado of [-1, 1]) A.ramo(ctx, { x, y, ang: a + (lado > 0 ? 0.05 : Math.PI - 0.05), comp: W * 0.3, curv: lado * (a ? -0.3 : 0.3), tipo: 'salgueiro', cores: p.folhas, folha: W * 0.04 }, r);
  }
};

// ---------- paletas ----------
const P = (o: Partial<Paleta> & Pick<Paleta, 'fundo' | 'tinta' | 'flores' | 'folhas'>): Paleta => ({ papel: o.fundo, destaque: o.tinta, suave: A.mistura(o.tinta, o.fundo, 0.35), linha: A.mistura(o.tinta, o.fundo, 0.5), ...o });
const VERDES = ['#7d9a6f', '#9bb08a', '#5f7d57', '#a9b8a0'];
const SALVIA = ['#8aa39a', '#a3b8b0', '#6f8c82'];

export const MODELOS: Modelo[] = [
  // Flores
  { id: 'rosas-cantos', nome: 'Rosas nos cantos', tema: 'flores', paleta: P({ fundo: '#fffaf7', tinta: '#5a4a48', destaque: '#8c5a5e', flores: ['#f1b5bd', '#f6cdd2', '#e4949f'], folhas: VERDES }), fundo: 'papel', estrutura: 'livre', frente: cantos({ flores: 'rosa' }), letraDestaque: 'great-vibes', letraTexto: 'cormorant', monograma: 'guirlanda', data: 'barras', caixaAlta: true },
  { id: 'peonias-guirlanda', nome: 'Guirlanda de peônias', tema: 'flores', paleta: P({ fundo: '#fdf8f4', tinta: '#5c4a4a', destaque: '#9a6670', flores: ['#f3c2c9', '#e9a3af', '#fbe0e3'], folhas: VERDES }), fundo: 'papel', estrutura: 'livre', frente: guirlanda({ flores: 'peonia' }), letraDestaque: 'pinyon', letraTexto: 'cormorant', monograma: 'barra', data: 'extenso', caixaAlta: true, margem: 0.04 },
  { id: 'vintage', nome: 'Vintage floral', tema: 'flores', paleta: P({ fundo: '#d8d1c6', papel: '#f2ede3', tinta: '#5b5340', destaque: '#6b6142', linha: '#b7ad7e', flores: ['#b45a64', '#c98b8f', '#8e6a9a'], folhas: ['#7a8662', '#8d987a', '#5f6d4e'] }), fundo: 'linho', estrutura: 'cartao', atras: padraoFloral, letraDestaque: 'great-vibes', letraTexto: 'marcellus', monograma: 'nenhum', data: 'barras', caixaAlta: true },
  { id: 'anemonas', nome: 'Anêmonas', tema: 'flores', paleta: P({ fundo: '#fbfbf9', tinta: '#2f2f35', destaque: '#2f2f35', flores: ['#ffffff', '#f4f1ec'], folhas: ['#8a9a86', '#a9b5a6', '#6f7f6c'] }), fundo: 'algodao', estrutura: 'livre', frente: cantos({ flores: 'anemona', ramo: 'eucalipto' }, 0.4), letraDestaque: 'mrs-saint', letraTexto: 'montserrat', monograma: 'circulo', data: 'barras', caixaAlta: true },
  { id: 'romas', nome: 'Romãs', tema: 'flores', paleta: P({ fundo: '#fcf8f2', tinta: '#5a3d3a', destaque: '#8e2f3a', flores: ['#b3343c', '#c9505a', '#a02a35'], folhas: ['#6f8a55', '#89a06d', '#5b7446'] }), fundo: 'papel', estrutura: 'livre', frente: guirlanda({ frutas: 'roma' }), letraDestaque: 'alex-brush', letraTexto: 'cormorant', monograma: 'ramo', data: 'barras', caixaAlta: true, margem: 0.04 },
  // Folhas e verde
  { id: 'eucalipto', nome: 'Eucalipto', tema: 'folhas', paleta: P({ fundo: '#fbfaf5', tinta: '#3f4a44', destaque: '#3f5a4c', flores: ['#e9e4d8'], folhas: SALVIA }), fundo: 'papel', estrutura: 'livre', frente: cantos({ flores: 'nenhuma', ramo: 'eucalipto', n: 6 }, 0.48), letraDestaque: 'italianno', letraTexto: 'cormorant', monograma: 'guirlanda', data: 'barras', caixaAlta: true },
  { id: 'oliveira-dourada', nome: 'Oliveira e dourado', tema: 'folhas', paleta: P({ fundo: '#ffffff', tinta: '#4a4a44', destaque: '#a08a4a', linha: '#c9ad62', flores: ['#ffffff'], folhas: ['#7d8f4e', '#97a66a', '#5e6e38'] }), fundo: 'liso', estrutura: 'dupla', frente: ramoUnico({ tipo: 'oliveira', frutos: true }), letraDestaque: 'dancing', letraTexto: 'libre-baskerville', monograma: 'nenhum', data: 'barras', margem: 0.04 },
  { id: 'samambaia-selo', nome: 'Papel artesanal e selo', tema: 'folhas', paleta: P({ fundo: '#2f3a2c', papel: '#efe2d6', tinta: '#7a2b2e', destaque: '#8f2a2e', linha: '#b07a7a', flores: ['#efe2d6'], folhas: ['#e2d3c4'] }), fundo: 'liso', estrutura: 'rasgado', frente: samambaiaSelo, letraDestaque: 'cinzel', letraTexto: 'cinzel', monograma: 'barra', data: 'grande', margem: 0.05, rodape: 0.1 },
  { id: 'pomar', nome: 'Pomar de maçãs', tema: 'folhas', paleta: P({ fundo: '#f7f6ee', tinta: '#4d5a40', destaque: '#5f6e4a', flores: ['#d0453a', '#c8392f', '#e0614f'], folhas: ['#6f9a4f', '#86ad64', '#5a8340'] }), fundo: 'aquarela', estrutura: 'livre', frente: guirlanda({ frutas: 'maca', abelhas: true }), letraDestaque: 'josefin', letraTexto: 'montserrat', monograma: 'nenhum', data: 'barras', caixaAlta: true, margem: 0.04 },
  { id: 'folhagem', nome: 'Folhagem', tema: 'folhas', paleta: P({ fundo: '#fdfcf7', tinta: '#3d4a3a', destaque: '#3d5a3a', flores: ['#f0ede4'], folhas: VERDES }), fundo: 'papel', estrutura: 'livre', frente: laterais({ ramo: 'comum', flores: 'nenhuma' }), letraDestaque: 'great-vibes', letraTexto: 'cormorant', monograma: 'guirlanda', data: 'extenso', caixaAlta: true, margem: 0.08 },
  { id: 'trelica', nome: 'Treliça verde', tema: 'folhas', paleta: P({ fundo: '#f4f2ea', papel: '#eef0ee', tinta: '#7f95c9', destaque: '#7f95c9', flores: ['#ffffff'], folhas: ['#7f9a5a'] }), fundo: 'liso', estrutura: 'cartao', atras: trelica, letraDestaque: 'cormorant-it', letraTexto: 'cormorant', monograma: 'ramo', data: 'tripla' },
  // Colorido
  { id: 'jardim', nome: 'Jardim colorido', tema: 'colorido', paleta: P({ fundo: '#fffdf8', tinta: '#4a4545', destaque: '#c0506a', flores: ['#f28aa0', '#f6c35b', '#8fb2e0', '#f49a6c'], folhas: VERDES }), fundo: 'papel', estrutura: 'livre', frente: guirlanda({ flores: 'campo' }), letraDestaque: 'parisienne', letraTexto: 'quicksand', monograma: 'guirlanda', data: 'barras', caixaAlta: true, margem: 0.04 },
  { id: 'flores-campo', nome: 'Flores do campo', tema: 'colorido', paleta: P({ fundo: '#fdf0f6', papel: '#ffffff', tinta: '#4a4545', destaque: '#c66a8e', suave: '#7a6a70', flores: ['#e35d8f', '#f3a6c3', '#9a7fd1', '#f7c86b'], folhas: ['#8db07a', '#a7c493', '#6f9a5e'] }), fundo: 'liso', estrutura: 'cartao', atras: cantos({ flores: 'campo', ramo: 'comum', bagas: true }, 0.5, true), letraDestaque: 'monsieur', letraTexto: 'montserrat', monograma: 'nenhum', data: 'barras', caixaAlta: true },
  { id: 'terracota', nome: 'Terracota', tema: 'colorido', paleta: P({ fundo: '#fbf4ec', tinta: '#5a3f33', destaque: '#b0583a', flores: ['#e0805a', '#f0b27a', '#c9603e'], folhas: ['#8a9a6a', '#a7b085', '#6f7d52'] }), fundo: 'papel', estrutura: 'livre', frente: cantos({ flores: 'margarida' }, 0.45), letraDestaque: 'sacramento', letraTexto: 'jost', monograma: 'circulo', data: 'barras', caixaAlta: true },
  { id: 'lavanda', nome: 'Lavanda', tema: 'colorido', paleta: P({ fundo: '#faf8fd', tinta: '#4a4458', destaque: '#7a5ea8', flores: ['#a98fd6', '#c7b5ea', '#8d6fc4'], folhas: ['#9aa88f', '#b5c0aa'] }), fundo: 'papel', estrutura: 'livre', frente: laterais({ flores: 'campo', ramo: 'salgueiro' }), letraDestaque: 'allura', letraTexto: 'raleway', monograma: 'guirlanda', data: 'barras', caixaAlta: true, margem: 0.08 },
  { id: 'confete', nome: 'Confete de aquarela', tema: 'colorido', paleta: P({ fundo: '#ffffff', tinta: '#4d4a55', destaque: '#d0607a', flores: ['#f6a5b5', '#f8d27a', '#9ccbe8', '#b8e0c2', '#d5b8ec'], folhas: VERDES }), fundo: 'algodao', estrutura: 'livre', atras: bolinhas(1.1), letraDestaque: 'dancing', letraTexto: 'quicksand', monograma: 'nenhum', data: 'barras', caixaAlta: true },
  // Neutro
  { id: 'papel-algodao', nome: 'Papel de algodão', tema: 'neutro', paleta: P({ fundo: '#f7f4ee', tinta: '#7d946a', destaque: '#7d946a', flores: ['#ffffff'], folhas: VERDES }), fundo: 'algodao', estrutura: 'livre', letraDestaque: 'mrs-saint', letraTexto: 'montserrat', monograma: 'nenhum', data: 'grande', caixaAlta: true },
  { id: 'linha-dourada', nome: 'Linha dourada', tema: 'neutro', paleta: P({ fundo: '#efe9df', tinta: '#a8957a', destaque: '#b39a74', linha: '#c8b291', flores: ['#ffffff'], folhas: ['#c8b291'] }), fundo: 'linho', estrutura: 'dupla', letraDestaque: 'marcellus', letraTexto: 'josefin', monograma: 'entrelacado', data: 'barras', caixaAlta: true },
  { id: 'linho-salvia', nome: 'Linho sálvia', tema: 'neutro', paleta: P({ fundo: '#dfe4da', tinta: '#7d8f7a', destaque: '#6f826c', linha: '#8fa08b', flores: ['#ffffff'], folhas: ['#8fa08b'] }), fundo: 'linho', estrutura: 'livre', letraDestaque: 'quicksand', letraTexto: 'quicksand', monograma: 'nenhum', data: 'barras' },
  { id: 'ramo-bege', nome: 'Ramo bege', tema: 'neutro', paleta: P({ fundo: '#fbf8f1', tinta: '#6d5f4c', destaque: '#8a7552', flores: ['#e9dcc5'], folhas: ['#c7b28f', '#d8c7a8', '#b39c76'] }), fundo: 'papel', estrutura: 'livre', frente: ramoBege, letraDestaque: 'pinyon', letraTexto: 'cormorant', monograma: 'circulo', data: 'tripla', caixaAlta: true },
  { id: 'marmore', nome: 'Mármore', tema: 'neutro', paleta: P({ fundo: '#f6f5f3', tinta: '#4b4b4b', destaque: '#9a8455', linha: '#c2ab76', flores: ['#ffffff'], folhas: ['#c2ab76'] }), fundo: 'marmore', estrutura: 'dupla', letraDestaque: 'bodoni', letraTexto: 'montserrat', monograma: 'losango', data: 'barras', caixaAlta: true },
  { id: 'arco-creme', nome: 'Arco creme', tema: 'neutro', paleta: P({ fundo: '#e6dccb', papel: '#fbf7f0', tinta: '#6b5a45', destaque: '#8a6f4a', flores: ['#efe4d2', '#e3d3b9'], folhas: ['#b8a582', '#cbbb9b'] }), fundo: 'papel', estrutura: 'arco', frente: cantos({ flores: 'margarida', ramo: 'salgueiro' }, 0.3), letraDestaque: 'great-vibes', letraTexto: 'cormorant', monograma: 'guirlanda', data: 'extenso', caixaAlta: true },
  // Azul
  { id: 'flores-azuis', nome: 'Flores azuis', tema: 'azul', paleta: P({ fundo: '#ffffff', tinta: '#2a3550', destaque: '#1f2d4d', flores: ['#5f7fb5', '#8fa8d3', '#3e5f99'], folhas: ['#7a8fa8', '#5d7290', '#9aabc0'] }), fundo: 'algodao', estrutura: 'livre', atras: aguadaCantos, frente: cantos({ flores: 'campo', ramo: 'salgueiro', n: 6 }, 0.4), letraDestaque: 'sacramento', letraTexto: 'montserrat', monograma: 'nenhum', data: 'barras', caixaAlta: true },
  { id: 'hortensias', nome: 'Hortênsias', tema: 'azul', paleta: P({ fundo: '#fbf6ee', tinta: '#1f3366', destaque: '#1f3366', linha: '#1f3366', flores: ['#4f6fae', '#7d97c9', '#3a5594'], folhas: ['#3a5594', '#5a73a8'] }), fundo: 'papel', estrutura: 'dupla', frente: laterais({ flores: 'hortensia', ramo: 'comum' }), letraDestaque: 'great-vibes', letraTexto: 'libre-baskerville', monograma: 'serifa', data: 'extenso', caixaAlta: true, margem: 0.1 },
  { id: 'bolinhas-azuis', nome: 'Bolinhas de aquarela', tema: 'azul', paleta: P({ fundo: '#ffffff', tinta: '#5a5a5a', destaque: '#6a6a6a', flores: ['#9cc3e6', '#b9c9d6', '#e3d3b8', '#a9d3cf'], folhas: VERDES }), fundo: 'algodao', estrutura: 'livre', atras: bolinhas(1), letraDestaque: 'sacramento', letraTexto: 'amatic', monograma: 'nenhum', data: 'extenso' },
  { id: 'listras-ursinho', nome: 'Listras e ursinho', tema: 'azul', paleta: P({ fundo: '#f4f9fd', papel: '#d6e9f7', tinta: '#5a7fa0', destaque: '#2f8fae', linha: '#9ec3df', flores: ['#9ec7e8'], folhas: VERDES }), fundo: 'liso', estrutura: 'cartao', atras: listras, frente: ursinhoBase(), letraDestaque: 'dancing', letraTexto: 'quicksand', monograma: 'nenhum', data: 'barras', rodape: 0.09 },
  { id: 'nuvens', nome: 'Nuvens e aviõezinhos', tema: 'azul', paleta: P({ fundo: '#a9c9ee', papel: '#ffffff', tinta: '#4a5a8a', destaque: '#4a5a8a', linha: '#ffffff', flores: ['#ffffff'], folhas: VERDES }), fundo: 'liso', estrutura: 'livre', atras: nuvens, letraDestaque: 'pacifico', letraTexto: 'amatic', monograma: 'nenhum', data: 'barras', caixaAlta: true, margem: 0.06 },
  { id: 'cristal', nome: 'Cristal', tema: 'azul', paleta: P({ fundo: '#9fd6d2', tinta: '#1f5560', destaque: '#1f5560', flores: ['#ffffff'], folhas: VERDES }), fundo: 'facetas', estrutura: 'livre', letraDestaque: 'quicksand', letraTexto: 'quicksand', monograma: 'nenhum', data: 'barras', caixaAlta: true },
  { id: 'azul-dourado', nome: 'Azul e dourado', tema: 'azul', paleta: P({ fundo: '#fbfaf6', tinta: '#22345e', destaque: '#22345e', linha: '#b89b5e', flores: ['#22345e'], folhas: ['#b89b5e', '#cdb47e'] }), fundo: 'papel', estrutura: 'dupla', frente: ramoBege, letraDestaque: 'pinyon', letraTexto: 'cinzel', monograma: 'guirlanda', data: 'tripla' },
  // Rosa
  { id: 'rosa-campo', nome: 'Florzinhas rosa', tema: 'rosa', paleta: P({ fundo: '#fdeef4', papel: '#ffffff', tinta: '#4a4045', destaque: '#c45c8a', flores: ['#e35d8f', '#f3a6c3', '#c77dc9', '#f7b2c4'], folhas: ['#8db07a', '#a7c493'] }), fundo: 'liso', estrutura: 'cartao', atras: cantos({ flores: 'campo', ramo: 'comum', bagas: true }, 0.5, true), letraDestaque: 'monsieur', letraTexto: 'montserrat', monograma: 'nenhum', data: 'barras', caixaAlta: true },
  { id: 'rosa-bolinhas', nome: 'Bolinhas rosa', tema: 'rosa', paleta: P({ fundo: '#fffafa', tinta: '#6a5058', destaque: '#c46a86', flores: ['#f4b6c6', '#f9d6de', '#e9c9a8', '#f1a3b5'], folhas: VERDES }), fundo: 'algodao', estrutura: 'livre', atras: bolinhas(1), letraDestaque: 'allura', letraTexto: 'quicksand', monograma: 'nenhum', data: 'extenso' },
  { id: 'rosa-peonias', nome: 'Peônias rosa', tema: 'rosa', paleta: P({ fundo: '#fff7f6', tinta: '#6a4a52', destaque: '#b0506e', flores: ['#f3b0bf', '#f8cfd8', '#ea93a8'], folhas: SALVIA }), fundo: 'papel', estrutura: 'livre', frente: cantos({ flores: 'peonia', ramo: 'eucalipto' }, 0.45), letraDestaque: 'great-vibes', letraTexto: 'cormorant', monograma: 'nenhum', data: 'barras', caixaAlta: true },
  { id: 'rosa-ursinho', nome: 'Ursinha', tema: 'rosa', paleta: P({ fundo: '#fff5f7', papel: '#fbe3ea', tinta: '#9a6070', destaque: '#c45c7a', linha: '#f0b8c6', flores: ['#f2a7ba'], folhas: VERDES }), fundo: 'liso', estrutura: 'cartao', atras: listras, frente: ursinhoBase('#ead2bd'), letraDestaque: 'dancing', letraTexto: 'quicksand', monograma: 'nenhum', data: 'barras', rodape: 0.09 },
  // Bichinhos
  { id: 'safari', nome: 'Safári', tema: 'bebe', paleta: P({ fundo: '#e6ebe0', papel: '#fbf9f2', tinta: '#4d5a48', destaque: '#5a6a52', flores: ['#c9d1c0', '#e8d9a6'], folhas: ['#8f9d86', '#a8b49f'] }), fundo: 'liso', estrutura: 'oval', atras: bichinhos, letraDestaque: 'great-vibes', letraTexto: 'quicksand', monograma: 'nenhum', data: 'barras' },
  { id: 'passarinhos', nome: 'Passarinhos', tema: 'bebe', paleta: P({ fundo: '#fbfaf6', tinta: '#4a5560', destaque: '#5a7a9a', flores: ['#8fb2e0', '#f2c46b', '#e8a0b0'], folhas: VERDES }), fundo: 'papel', estrutura: 'livre', frente: passarinhos, letraDestaque: 'allura', letraTexto: 'raleway', monograma: 'nenhum', data: 'barras', caixaAlta: true },
  { id: 'estrelinhas', nome: 'Estrelinhas e lua', tema: 'bebe', paleta: P({ fundo: '#eaf1f8', tinta: '#3f5577', destaque: '#3f5577', flores: ['#e9c46a', '#f2d791', '#c7d6ea'], folhas: VERDES }), fundo: 'aquarela', estrutura: 'livre', atras: estrelasLua, letraDestaque: 'dancing', letraTexto: 'quicksand', monograma: 'nenhum', data: 'barras' },
  { id: 'ursinho-bege', nome: 'Ursinho bege', tema: 'bebe', paleta: P({ fundo: '#faf6ef', papel: '#f2e9dc', tinta: '#7a6650', destaque: '#8f7356', linha: '#d9c7ab', flores: ['#b7d0e3'], folhas: VERDES }), fundo: 'papel', estrutura: 'cartao', atras: bolinhas(0.6), frente: ursinhoBase(), letraDestaque: 'dancing', letraTexto: 'quicksand', monograma: 'nenhum', data: 'barras', rodape: 0.09 },
];

// Estudo de design de 16/12/2026: os modelos de aquarela carregada (buquês grandes nos cantos)
// saíram; ficam os de textura e os que seguem as referências da Tally, depois das molduras finas.
const PESADOS = new Set(['rosas-cantos', 'peonias-guirlanda', 'anemonas', 'romas', 'eucalipto', 'pomar', 'folhagem', 'jardim', 'flores-campo', 'terracota', 'lavanda', 'flores-azuis', 'hortensias', 'rosa-campo', 'rosa-peonias', 'passarinhos']);
MODELOS.splice(0, MODELOS.length, ...MODELOS_SANFONA, ...MODELOS.filter(m => !PESADOS.has(m.id)));
export const modeloPorId = (id: string) => MODELOS.find(m => m.id === id) ?? MODELOS[0];
export const modelosDoTema = (t: string) => MODELOS.filter(m => m.tema === t);
