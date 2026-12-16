// As 23 molduras do catálogo da sanfona (packages/engine/src/molduras.ts) entram também como
// modelos de convite. Elas são desenhadas com operadores de caminho do PDF; aqui um "pincel de
// canvas" traduz esses operadores para o canvas, sem copiar nem mudar o desenho.
import { MOLDURAS, coresDe, areaMoldura, desenhaMoldura, type Moldura } from '@rezinhas/engine/molduras.ts';
import type { Pincel } from '@rezinhas/engine/desenho.ts';
const MM = 72 / 25.4;
import type { Ctx } from './arte.ts';
import type { Modelo, Paleta } from './modelos.ts';
import * as A from './arte.ts';

type RGB = [number, number, number];
const css = (c: RGB) => `rgb(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)})`;

class PincelCanvas {
  private ctx: Ctx;
  constructor(ctx: Ctx) { this.ctx = ctx; ctx.beginPath(); }
  bruto(op: string, ...v: number[]) {
    const c = this.ctx;
    switch (op) {
      case 'm': c.moveTo(v[0], v[1]); break;
      case 'l': c.lineTo(v[0], v[1]); break;
      case 'c': c.bezierCurveTo(v[0], v[1], v[2], v[3], v[4], v[5]); break;
      case 'h': c.closePath(); break;
      case 'f': case 'f*': c.fill(op === 'f*' ? 'evenodd' : 'nonzero'); c.beginPath(); break;
      case 'S': c.stroke(); c.beginPath(); break;
      case 'B': c.fill(); c.stroke(); c.beginPath(); break;
      case 'n': c.beginPath(); break;
      case 'q': c.save(); break;
      case 'Q': c.restore(); break;
      case 'cm': c.transform(v[0], v[1], v[2], v[3], v[4], v[5]); break;
      case 'w': c.lineWidth = v[0]; break;
      case 'J': c.lineCap = (['butt', 'round', 'square'] as const)[v[0]] ?? 'butt'; break;
      case 'j': c.lineJoin = (['miter', 'round', 'bevel'] as const)[v[0]] ?? 'miter'; break;
      case 're': c.rect(v[0], v[1], v[2], v[3]); break;
    }
  }
  cor(c: RGB) { this.ctx.fillStyle = css(c); this.ctx.strokeStyle = css(c); }
  salva() { /* no canvas o desenho já está feito */ }
}

const TEMA: Record<string, string> = { flores: 'flores', folhas: 'folhas', colorido: 'colorido', neutro: 'neutro', azul: 'azul' };

function paletaDe(m: Moldura): Paleta {
  const p = m.paleta; const fundo = m.layout === 'arco' ? (p.fundo ?? '#ffffff') : (p.fundo ?? '#ffffff');
  const papel = m.layout === 'arco' ? (p.cartao ?? '#ffffff') : fundo;
  return { fundo, papel, tinta: p.texto, destaque: p.destaque, suave: A.mistura(p.texto, papel, 0.35), linha: A.mistura(p.destaque, papel, 0.3), flores: [p.flor, p.flor2, p.flor3], folhas: [p.folha, p.folha2] };
}

/** Desenha a moldura da sanfona ocupando o convite inteiro (o PDF tem y para cima; o canvas, para baixo). */
function desenha(m: Moldura) {
  return (ctx: Ctx, c: { W: number; H: number }) => {
    // as molduras foram pensadas em milímetros para um painel de ~10 cm de largura
    const L = 100 * MM, k = c.W / L;
    ctx.save(); ctx.translate(0, c.H); ctx.scale(k, -k);
    desenhaMoldura(new PincelCanvas(ctx) as unknown as Pincel, m, coresDe(m), 0, 0, L, L * c.H / c.W, 'convite', false, 1);
    ctx.restore();
  };
}

export const MODELOS_SANFONA: Modelo[] = MOLDURAS.map(m => {
  const a = areaMoldura(m, 100, 141);
  return {
    id: 'sanfona-' + m.id, nome: m.nome, tema: TEMA[m.categoria] ?? 'neutro', paleta: paletaDe(m), fundo: 'papel', estrutura: 'livre',
    frente: desenha(m), letraDestaque: 'great-vibes', letraTexto: 'cormorant', monograma: m.flor === 'nenhuma' ? 'circulo' : 'guirlanda', data: 'barras', caixaAlta: true,
    areaFr: { x0: a.x0, x1: a.x1, y0: a.y0, y1: a.y1 }, origem: 'sanfona', arco: m.layout === 'arco',
  } as Modelo;
});
