// Desenha as molduras em SVG (para o estudo de design e para conferir o desenho sem gerar PDF).
// Uso: node --experimental-strip-types scripts/molduras-svg.ts [pasta-saida] [largura-mm] [altura-mm]
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { MOLDURAS, coresDe, desenhaMoldura, type Moldura } from '../packages/engine/src/molduras.ts';

type M6 = [number, number, number, number, number, number];
const mul = (a: M6, b: M6): M6 => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
const css = (c: number[]) => `rgb(${c.map(v => Math.round(v * 255)).join(',')})`;
const f = (v: number) => +v.toFixed(2);

/** Pincel que escreve SVG (coordenadas do PDF, y para cima). */
export class PincelSvg {
  partes: string[] = [];
  private ctm: M6 = [1, 0, 0, 1, 0, 0];
  private pilha: Array<{ ctm: M6; fill: string; stroke: string; w: number; cap: string; join: string }> = [];
  private d: string[] = [];
  private fill = 'black'; private stroke = 'black'; private w = 1; private cap = 'butt'; private join = 'miter';
  private pt(x: number, y: number) { const m = this.ctm; return `${f(m[0] * x + m[2] * y + m[4])} ${f(m[1] * x + m[3] * y + m[5])}`; }
  private escala() { const m = this.ctm; return Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])); }
  private emite(fill: boolean, stroke: boolean) {
    if (this.d.length) this.partes.push(`<path d="${this.d.join('')}" fill="${fill ? this.fill : 'none'}"${stroke ? ` stroke="${this.stroke}" stroke-width="${f(this.w * this.escala())}" stroke-linecap="${this.cap}" stroke-linejoin="${this.join}"` : ''}/>`);
    this.d = [];
  }
  bruto(op: string, ...v: number[]) {
    switch (op) {
      case 'm': this.d.push(`M${this.pt(v[0], v[1])}`); break;
      case 'l': this.d.push(`L${this.pt(v[0], v[1])}`); break;
      case 'c': this.d.push(`C${this.pt(v[0], v[1])} ${this.pt(v[2], v[3])} ${this.pt(v[4], v[5])}`); break;
      case 'h': this.d.push('Z'); break;
      case 're': this.d.push(`M${this.pt(v[0], v[1])}L${this.pt(v[0] + v[2], v[1])}L${this.pt(v[0] + v[2], v[1] + v[3])}L${this.pt(v[0], v[1] + v[3])}Z`); break;
      case 'f': case 'f*': this.emite(true, false); break;
      case 'S': this.emite(false, true); break;
      case 'B': this.emite(true, true); break;
      case 'n': this.d = []; break;
      case 'q': this.pilha.push({ ctm: this.ctm, fill: this.fill, stroke: this.stroke, w: this.w, cap: this.cap, join: this.join }); break;
      case 'Q': { const s = this.pilha.pop()!; Object.assign(this, s); break; }
      case 'cm': this.ctm = mul(this.ctm, v as M6); break;
      case 'w': this.w = v[0]; break;
      case 'J': this.cap = ['butt', 'round', 'square'][v[0]]; break;
      case 'j': this.join = ['miter', 'round', 'bevel'][v[0]]; break;
      case 'rg': this.fill = css(v); break;
      case 'RG': this.stroke = css(v); break;
    }
  }
  cor(c: number[]) { this.fill = css(c); this.stroke = css(c); }
  salva() {}
}

const MM = 72 / 25.4;
export function svgDe(m: Moldura, Wmm: number, Hmm: number, px = 240) {
  const pc = new PincelSvg(), c = coresDe(m), L = Wmm * MM, A = Hmm * MM;
  desenhaMoldura(pc as any, m, c, 0, 0, L, A, 'reza');
  const fundo = m.paleta.fundo ?? '#ffffff';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f(L)} ${f(A)}" width="${px}" height="${Math.round(px * A / L)}"><rect width="100%" height="100%" fill="${fundo}"/><g transform="matrix(1 0 0 -1 0 ${f(A)})">${pc.partes.join('')}</g></svg>`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [saida = '/tmp/molduras-svg', W = '60', H = '125'] = process.argv.slice(2);
  mkdirSync(saida, { recursive: true });
  for (const m of MOLDURAS) writeFileSync(join(saida, m.id + '.svg'), svgDe(m, +W, +H));
  console.log(MOLDURAS.length, 'svg em', saida);
}
