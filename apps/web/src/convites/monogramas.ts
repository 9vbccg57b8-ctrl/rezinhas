// Catálogo de monogramas: as iniciais desenhadas em vários estilos (barra, entrelaçadas,
// guirlanda, raminho, círculo, losango…). Usa as mesmas letras livres do catálogo de fontes.
import * as A from './arte.ts';
import type { Ctx } from './arte.ts';
import type { Paleta } from './modelos.ts';

export interface EstiloMonograma { id: string; nome: string; letra: string; desenha: (ctx: Ctx, x: number, y: number, t: number, ini: string[], p: Paleta, r: A.Rng) => void }

const txt = (ctx: Ctx, s: string, x: number, y: number, fonte: string, cor: string) => { ctx.save(); ctx.font = fonte; ctx.fillStyle = cor; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(s, x, y); ctx.restore(); };
/** Altura de maiúscula aproximada, para centrar a letra no meio do desenho. */
const base = (t: number, k = 0.35) => t * k;

function grinalda(ctx: Ctx, x: number, y: number, raio: number, p: Paleta, r: A.Rng, aberta = 0.9) {
  for (const lado of [-1, 1]) {
    const a0 = Math.PI / 2 + lado * 0.35; let a = a0; const n = 9;
    for (let i = 0; i < n; i++) {
      a += lado * (Math.PI * aberta) / n; const px = x + Math.cos(a) * raio, py = y + Math.sin(a) * raio;
      const tang = a + lado * Math.PI / 2;
      A.folha(ctx, px, py, tang - lado * 0.6, raio * 0.28, raio * 0.12, p.folhas[i % p.folhas.length], r, false);
      if (i % 2) A.folha(ctx, px, py, tang + lado * 0.6, raio * 0.22, raio * 0.1, p.folhas[(i + 1) % p.folhas.length], r, false);
    }
    ctx.save(); ctx.strokeStyle = A.rgba(A.escurece(p.folhas[0], 0.2), 0.6); ctx.lineWidth = raio * 0.015; ctx.beginPath();
    ctx.arc(x, y, raio, lado > 0 ? a0 : a, lado > 0 ? a : a0); ctx.stroke(); ctx.restore();
  }
  const fl = p.flores[0];
  if (A.luminancia(fl) < 0.85) A.flor(ctx, x, y + raio, raio * 0.12, [fl, A.escurece(fl, 0.25)], r, 'campo');
}

export const MONOGRAMAS: EstiloMonograma[] = [
  { id: 'nenhum', nome: 'Sem monograma', letra: '', desenha: () => {} },
  {
    id: 'barra', nome: 'Com barra', letra: 'Cormorant Garamond', desenha: (ctx, x, y, t, ini, p) => {
      const f = `500 ${t * 0.62}px "Cormorant Garamond"`;
      if (ini.length < 2) { txt(ctx, ini[0] ?? '', x, y + base(t, 0.22), f, p.destaque); return; }
      txt(ctx, ini[0], x - t * 0.22, y + base(t, 0.22), f, p.destaque); txt(ctx, ini[1], x + t * 0.22, y + base(t, 0.22), f, p.destaque);
      ctx.save(); ctx.strokeStyle = p.destaque; ctx.lineWidth = Math.max(1, t * 0.012); ctx.beginPath(); ctx.moveTo(x, y - t * 0.3); ctx.lineTo(x, y + t * 0.32); ctx.stroke(); ctx.restore();
    },
  },
  {
    id: 'entrelacado', nome: 'Entrelaçado', letra: 'Cinzel', desenha: (ctx, x, y, t, ini, p) => {
      const f = `500 ${t * 0.7}px "Cinzel"`;
      if (ini.length < 2) { txt(ctx, ini[0] ?? '', x, y + base(t, 0.25), f, p.destaque); return; }
      ctx.save(); ctx.globalAlpha = 0.95; txt(ctx, ini[0], x - t * 0.14, y + base(t, 0.25), f, p.destaque); ctx.globalAlpha = 0.75; txt(ctx, ini[1], x + t * 0.14, y + base(t, 0.25), f, A.mistura(p.destaque, '#ffffff', 0.15)); ctx.restore();
    },
  },
  {
    id: 'guirlanda', nome: 'Na guirlanda', letra: 'Cormorant Garamond', desenha: (ctx, x, y, t, ini, p, r) => {
      grinalda(ctx, x, y, t * 0.48, p, r);
      const f = `400 ${t * (ini.length > 1 ? 0.36 : 0.46)}px "Cormorant Garamond"`;
      txt(ctx, ini.join(ini.length > 1 ? '' : ''), x, y + base(t, ini.length > 1 ? 0.12 : 0.16), f, p.destaque);
    },
  },
  {
    id: 'ramo', nome: 'Letra com raminho', letra: 'Libre Baskerville', desenha: (ctx, x, y, t, ini, p, r) => {
      const f = `400 ${t * 0.8}px "Libre Baskerville"`;
      txt(ctx, ini[0] ?? '', x, y + base(t, 0.28), f, A.clareia(p.destaque, 0.1));
      A.ramo(ctx, { x: x - t * 0.05, y: y + t * 0.05, ang: -0.6, comp: t * 0.55, curv: 0.3, cores: p.folhas, folha: t * 0.12 }, r);
      if (ini[1]) txt(ctx, ini[1], x + t * 0.38, y + t * 0.34, `400 ${t * 0.3}px "Libre Baskerville"`, p.destaque);
    },
  },
  {
    id: 'circulo', nome: 'No círculo', letra: 'Cormorant Garamond', desenha: (ctx, x, y, t, ini, p) => {
      ctx.save(); ctx.strokeStyle = p.linha; ctx.lineWidth = Math.max(1, t * 0.01); ctx.beginPath(); ctx.arc(x, y, t * 0.46, 0, 7); ctx.stroke();
      ctx.lineWidth = Math.max(0.6, t * 0.005); ctx.beginPath(); ctx.arc(x, y, t * 0.42, 0, 7); ctx.stroke(); ctx.restore();
      for (const a of [-Math.PI / 2, Math.PI / 2]) { ctx.fillStyle = p.linha; ctx.beginPath(); ctx.arc(x + Math.cos(a) * t * 0.46, y + Math.sin(a) * t * 0.46, t * 0.02, 0, 7); ctx.fill(); }
      const f = `italic 400 ${t * (ini.length > 1 ? 0.34 : 0.44)}px "Cormorant Garamond"`;
      txt(ctx, ini.join(ini.length > 1 ? '·' : ''), x, y + base(t, 0.11), f, p.destaque);
    },
  },
  {
    id: 'script', nome: 'Caligrafia', letra: 'Great Vibes', desenha: (ctx, x, y, t, ini, p) => {
      txt(ctx, ini.join(ini.length > 1 ? ' & ' : ''), x, y + base(t, 0.18), `400 ${t * 0.55}px "Great Vibes"`, p.destaque);
    },
  },
  {
    id: 'diagonal', nome: 'Na diagonal', letra: 'Bodoni Moda', desenha: (ctx, x, y, t, ini, p) => {
      const f = `400 ${t * 0.5}px "Bodoni Moda"`;
      if (ini.length < 2) { txt(ctx, ini[0] ?? '', x, y + base(t, 0.18), f, p.destaque); return; }
      txt(ctx, ini[0], x - t * 0.18, y - t * 0.02, f, p.destaque); txt(ctx, ini[1], x + t * 0.18, y + t * 0.36, f, p.destaque);
      ctx.save(); ctx.strokeStyle = p.linha; ctx.lineWidth = Math.max(1, t * 0.008); ctx.beginPath(); ctx.moveTo(x - t * 0.3, y + t * 0.38); ctx.lineTo(x + t * 0.3, y - t * 0.32); ctx.stroke(); ctx.restore();
    },
  },
  {
    id: 'losango', nome: 'No losango', letra: 'Cinzel', desenha: (ctx, x, y, t, ini, p) => {
      ctx.save(); ctx.strokeStyle = p.linha; ctx.lineWidth = Math.max(1, t * 0.009);
      for (const k of [0.48, 0.43]) { ctx.beginPath(); ctx.moveTo(x, y - t * k); ctx.lineTo(x + t * k, y); ctx.lineTo(x, y + t * k); ctx.lineTo(x - t * k, y); ctx.closePath(); ctx.stroke(); }
      ctx.restore();
      txt(ctx, ini.join(''), x, y + base(t, 0.1), `400 ${t * (ini.length > 1 ? 0.26 : 0.34)}px "Cinzel"`, p.destaque);
    },
  },
  {
    id: 'serifa', nome: 'Letra grande', letra: 'Libre Baskerville', desenha: (ctx, x, y, t, ini, p) => {
      txt(ctx, ini[0] ?? '', x, y + base(t, 0.3), `400 ${t * 0.85}px "Libre Baskerville"`, p.destaque);
    },
  },
  {
    id: 'arco', nome: 'Sob o arco', letra: 'Cinzel', desenha: (ctx, x, y, t, ini, p, r) => {
      ctx.save(); ctx.strokeStyle = p.linha; ctx.lineWidth = Math.max(1, t * 0.008); ctx.beginPath(); ctx.moveTo(x - t * 0.34, y + t * 0.4); ctx.lineTo(x - t * 0.34, y - t * 0.08); ctx.arc(x, y - t * 0.08, t * 0.34, Math.PI, 0); ctx.lineTo(x + t * 0.34, y + t * 0.4); ctx.stroke(); ctx.restore();
      A.ramo(ctx, { x: x - t * 0.1, y: y - t * 0.42, ang: Math.PI + 0.3, comp: t * 0.3, curv: -0.4, cores: p.folhas, folha: t * 0.08 }, r);
      A.ramo(ctx, { x: x + t * 0.1, y: y - t * 0.42, ang: -0.3, comp: t * 0.3, curv: 0.4, cores: p.folhas, folha: t * 0.08 }, r);
      txt(ctx, ini.join(''), x, y + base(t, 0.3), `400 ${t * (ini.length > 1 ? 0.28 : 0.36)}px "Cinzel"`, p.destaque);
    },
  },
];
export const monogramaPorId = (id: string) => MONOGRAMAS.find(m => m.id === id) ?? MONOGRAMAS[0];
export const familiasMonograma = () => [...new Set(MONOGRAMAS.map(m => m.letra).filter(Boolean))];
