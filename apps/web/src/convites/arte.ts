// Desenho próprio (sem imagens de terceiros): aquarela, folhas, flores, frutas, bichinhos e texturas.
// Tudo é desenhado com o canvas a partir de uma semente, então o mesmo modelo sai sempre igual,
// em qualquer tamanho (miniatura ou imagem final).

export type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export type Rng = () => number;

export function semente(s: string | number): Rng {
  let h = typeof s === 'number' ? s >>> 0 : [...s].reduce((a, c) => Math.imul(a ^ c.charCodeAt(0), 2654435761) >>> 0, 2166136261);
  return () => { h |= 0; h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const entre = (r: Rng, a: number, b: number) => a + (b - a) * r();
const gauss = (r: Rng) => (r() + r() + r() - 1.5) / 1.5;

type Pt = [number, number];

// ---------- cor ----------
export function rgb(hex: string): [number, number, number] {
  const h = hex.replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
export const rgba = (hex: string, a: number) => { const [r, g, b] = rgb(hex); return `rgba(${r},${g},${b},${a})`; };
export function mistura(a: string, b: string, t: number) {
  const x = rgb(a), y = rgb(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
export const clareia = (c: string, t: number) => mistura(c, '#ffffff', t);
export const escurece = (c: string, t: number) => mistura(c, '#000000', t);
export function luminancia(hex: string) {
  const [r, g, b] = rgb(hex).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export const contraste = (a: string, b: string) => { const [x, y] = [luminancia(a), luminancia(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

// ---------- aquarela ----------
/** Deforma um polígono por deslocamento recursivo dos pontos médios (borda de tinta molhada). */
function deforma(pts: Pt[], r: Rng, prof: number, forca: number): Pt[] {
  let atual = pts;
  for (let k = 0; k < prof; k++) {
    const novo: Pt[] = [];
    for (let i = 0; i < atual.length; i++) {
      const a = atual[i], b = atual[(i + 1) % atual.length];
      const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy);
      const m: Pt = [(a[0] + b[0]) / 2 + gauss(r) * d * forca * -dy / (d || 1), (a[1] + b[1]) / 2 + gauss(r) * d * forca * dx / (d || 1)];
      novo.push(a, m);
    }
    atual = novo;
  }
  return atual;
}
function caminho(ctx: Ctx, pts: Pt[]) {
  // contorno suave: curvas passando pelos pontos médios
  const n = pts.length; ctx.beginPath();
  const m = (i: number): Pt => { const a = pts[i % n], b = pts[(i + 1) % n]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
  const p0 = m(n - 1); ctx.moveTo(p0[0], p0[1]);
  for (let i = 0; i < n; i++) { const c = pts[i], q = m(i); ctx.quadraticCurveTo(c[0], c[1], q[0], q[1]); }
  ctx.closePath();
}

/** Mancha de aquarela: várias camadas transparentes de uma forma deformada, com a borda um pouco mais escura. */
export function aguada(ctx: Ctx, forma: Pt[], cor: string, r: Rng, o: { camadas?: number; alfa?: number; borda?: number; forca?: number } = {}) {
  const camadas = o.camadas ?? 5, alfa = o.alfa ?? 0.16, forca = o.forca ?? 0.35;
  const base = deforma(forma, r, 2, forca);
  ctx.save();
  ctx.fillStyle = rgba(cor, alfa);
  for (let i = 0; i < camadas; i++) { caminho(ctx, deforma(base, r, 2, forca * 0.7)); ctx.fill(); }
  if (o.borda !== 0) { ctx.strokeStyle = rgba(escurece(cor, 0.15), (o.borda ?? 0.18)); ctx.lineWidth = 0.8; caminho(ctx, base); ctx.stroke(); }
  ctx.restore();
}
const circulo = (x: number, y: number, raio: number, n = 18, ry = raio): Pt[] => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * Math.PI * 2) * raio, y + Math.sin(i / n * Math.PI * 2) * ry] as Pt);

export function bolinha(ctx: Ctx, x: number, y: number, raio: number, cor: string, r: Rng, alfa = 0.2) {
  aguada(ctx, circulo(x, y, raio, 16), cor, r, { camadas: 4, alfa, forca: 0.07, borda: 0.22 });
}

// ---------- folhas e ramos ----------
function formaFolha(x: number, y: number, ang: number, comp: number, larg: number, ponta = 0.5): Pt[] {
  const pts: Pt[] = []; const n = 14;
  for (let i = 0; i <= n; i++) { const t = i / n; const w = Math.sin(Math.PI * t ** ponta) * larg / 2; pts.push([t * comp, -w]); }
  for (let i = n - 1; i > 0; i--) { const t = i / n; const w = Math.sin(Math.PI * t ** ponta) * larg / 2; pts.push([t * comp, w]); }
  const c = Math.cos(ang), s = Math.sin(ang);
  return pts.map(([px, py]) => [x + px * c - py * s, y + px * s + py * c]);
}
export function folha(ctx: Ctx, x: number, y: number, ang: number, comp: number, larg: number, cor: string, r: Rng, nervura = true) {
  aguada(ctx, formaFolha(x, y, ang, comp, larg, entre(r, 0.55, 0.8)), cor, r, { camadas: 4, alfa: 0.26, forca: 0.08, borda: 0.25 });
  if (nervura) {
    ctx.save(); ctx.strokeStyle = rgba(escurece(cor, 0.3), 0.35); ctx.lineWidth = Math.max(0.5, larg * 0.04);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(ang) * comp * 0.85, y + Math.sin(ang) * comp * 0.85); ctx.stroke(); ctx.restore();
  }
}
function haste(ctx: Ctx, pts: Pt[], cor: string, larg: number) {
  ctx.save(); ctx.strokeStyle = rgba(cor, 0.75); ctx.lineWidth = larg; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) { const m: Pt = [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2]; ctx.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]); }
  ctx.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]); ctx.stroke(); ctx.restore();
}
/** Pontos de uma curva suave a partir de (x,y), com ângulo inicial e curvatura. */
function curva(x: number, y: number, ang: number, comp: number, curv: number, n = 24): { pts: Pt[]; angs: number[] } {
  const pts: Pt[] = [[x, y]], angs = [ang]; let a = ang, px = x, py = y; const passo = comp / n;
  for (let i = 0; i < n; i++) { a += curv / n; px += Math.cos(a) * passo; py += Math.sin(a) * passo; pts.push([px, py]); angs.push(a); }
  return { pts, angs };
}
export type TipoRamo = 'comum' | 'eucalipto' | 'oliveira' | 'samambaia' | 'salgueiro';
export interface Ramo { x: number; y: number; ang: number; comp: number; curv?: number; tipo?: TipoRamo; cores: string[]; folha?: number; densidade?: number; frutos?: string }
export function ramo(ctx: Ctx, o: Ramo, r: Rng) {
  const tipo = o.tipo ?? 'comum'; const fl = o.folha ?? o.comp * 0.16; const dens = o.densidade ?? 1;
  const { pts, angs } = curva(o.x, o.y, o.ang, o.comp, o.curv ?? 0.5);
  const corHaste = escurece(o.cores[0], 0.25);
  haste(ctx, pts, corHaste, tipo === 'eucalipto' ? fl * 0.06 : fl * 0.07);
  const n = Math.round((tipo === 'samambaia' ? 16 : tipo === 'eucalipto' ? 7 : 9) * dens);
  for (let i = 1; i <= n; i++) {
    const t = i / (n + 1); const k = Math.round(t * (pts.length - 1)); const [px, py] = pts[k]; const a = angs[k];
    const cor = o.cores[Math.floor(r() * o.cores.length)];
    const esc = tipo === 'samambaia' ? (1 - t * 0.7) : (0.7 + 0.3 * Math.sin(Math.PI * t));
    for (const lado of [-1, 1]) {
      if (tipo === 'comum' && (i + (lado > 0 ? 1 : 0)) % 2) continue;
      const abre = tipo === 'salgueiro' ? 0.35 : tipo === 'samambaia' ? 1.2 : tipo === 'oliveira' ? 0.55 : 0.9;
      const ang = a + lado * (abre + gauss(r) * 0.15);
      if (tipo === 'eucalipto') {
        const rr = fl * 0.42 * esc; const cx = px + Math.cos(ang) * rr * 0.9, cy = py + Math.sin(ang) * rr * 0.9;
        aguada(ctx, circulo(cx, cy, rr, 12, rr * 0.9), cor, r, { camadas: 4, alfa: 0.24, forca: 0.06, borda: 0.25 });
      } else {
        const comp = fl * esc * (tipo === 'samambaia' ? 0.7 : tipo === 'salgueiro' ? 1.3 : 1);
        const larg = comp * (tipo === 'oliveira' ? 0.22 : tipo === 'salgueiro' ? 0.2 : tipo === 'samambaia' ? 0.3 : 0.42);
        folha(ctx, px, py, ang, comp, larg, cor, r, tipo !== 'samambaia');
      }
    }
    if (o.frutos && tipo === 'oliveira' && i % 3 === 1) {
      const ang = a + 0.4; const cx = px + Math.cos(ang) * fl * 0.35, cy = py + Math.sin(ang) * fl * 0.35;
      aguada(ctx, circulo(cx, cy, fl * 0.16, 12, fl * 0.22), o.frutos, r, { camadas: 5, alfa: 0.35, forca: 0.05 });
    }
  }
  // folha da ponta
  const [ux, uy] = pts[pts.length - 1];
  if (tipo === 'eucalipto') aguada(ctx, circulo(ux, uy, fl * 0.3, 12), o.cores[0], r, { camadas: 4, alfa: 0.24, forca: 0.06 });
  else folha(ctx, ux, uy, angs[angs.length - 1], fl * (tipo === 'samambaia' ? 0.4 : 0.9), fl * 0.3, o.cores[0], r);
}

// ---------- flores ----------
export function flor(ctx: Ctx, x: number, y: number, raio: number, cores: string[], r: Rng, tipo: 'rosa' | 'peonia' | 'campo' | 'margarida' | 'anemona' = 'rosa') {
  const c0 = cores[0], c1 = cores[1] ?? escurece(c0, 0.2);
  if (tipo === 'campo' || tipo === 'margarida' || tipo === 'anemona') {
    const n = tipo === 'margarida' ? 11 : tipo === 'anemona' ? 6 : 5; const rot = r() * Math.PI;
    for (let i = 0; i < n; i++) {
      const a = rot + i / n * Math.PI * 2;
      const comp = raio * (tipo === 'margarida' ? 1 : 0.95), larg = raio * (tipo === 'margarida' ? 0.32 : tipo === 'anemona' ? 0.85 : 0.75);
      aguada(ctx, formaFolha(x, y, a, comp, larg, 0.9), c0, r, { camadas: 3, alfa: 0.3, forca: 0.07, borda: 0.2 });
    }
    const miolo = tipo === 'anemona' ? '#2f2f3a' : tipo === 'margarida' ? '#e2b93b' : c1;
    aguada(ctx, circulo(x, y, raio * (tipo === 'anemona' ? 0.28 : 0.22), 10), miolo, r, { camadas: 5, alfa: 0.4, forca: 0.1 });
    if (tipo === 'anemona') for (let i = 0; i < 14; i++) { const a = r() * 6.28, d = raio * entre(r, 0.3, 0.42); ctx.fillStyle = rgba('#2f2f3a', 0.5); ctx.beginPath(); ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, raio * 0.03, 0, 7); ctx.fill(); }
    return;
  }
  // rosa e peônia: anéis de pétalas, de fora para dentro, cada vez mais escuros
  const aneis = tipo === 'peonia' ? 4 : 3;
  for (let k = 0; k < aneis; k++) {
    const rr = raio * (1 - k / (aneis + 0.6)); const n = tipo === 'peonia' ? 7 - k : 5; const rot = r() * 6.28;
    const cor = mistura(c0, c1, k / aneis);
    for (let i = 0; i < n; i++) {
      const a = rot + i / n * Math.PI * 2; const px = x + Math.cos(a) * rr * 0.45, py = y + Math.sin(a) * rr * 0.45;
      aguada(ctx, circulo(px, py, rr * 0.55, 10, rr * 0.48), cor, r, { camadas: 2, alfa: 0.28, forca: 0.16, borda: 0.2 });
    }
  }
  // miolo em espiral
  ctx.save(); ctx.strokeStyle = rgba(escurece(c1, 0.1), 0.28); ctx.lineWidth = raio * 0.04; ctx.lineCap = 'round';
  ctx.beginPath(); for (let t = 0; t < 9; t += 0.25) { const rr = raio * 0.04 * t; const px = x + Math.cos(t * 1.6) * rr, py = y + Math.sin(t * 1.6) * rr; t ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke(); ctx.restore();
}
/** Hortênsia: um tufo de florzinhas de 4 pétalas. */
export function hortensia(ctx: Ctx, x: number, y: number, raio: number, cores: string[], r: Rng) {
  aguada(ctx, circulo(x, y, raio, 16), cores[0], r, { camadas: 3, alfa: 0.12, forca: 0.15, borda: 0 });
  const n = Math.round(raio * raio / 60) + 10;
  for (let i = 0; i < n; i++) {
    const a = r() * 6.28, d = Math.sqrt(r()) * raio * 0.9; const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d; const pr = raio * entre(r, 0.13, 0.19);
    const cor = cores[Math.floor(r() * cores.length)]; const rot = r() * 6.28;
    for (let p = 0; p < 4; p++) { const pa = rot + p * Math.PI / 2; aguada(ctx, circulo(px + Math.cos(pa) * pr * 0.55, py + Math.sin(pa) * pr * 0.55, pr * 0.5, 8), cor, r, { camadas: 2, alfa: 0.26, forca: 0.1, borda: 0.2 }); }
    ctx.fillStyle = rgba(escurece(cor, 0.4), 0.5); ctx.beginPath(); ctx.arc(px, py, pr * 0.1, 0, 7); ctx.fill();
  }
}
/** Raminho de frutinhas (bagas). */
export function bagas(ctx: Ctx, x: number, y: number, ang: number, comp: number, cor: string, haste: string, r: Rng) {
  const { pts } = curva(x, y, ang, comp, gauss(r) * 0.8, 10);
  ctx.save(); ctx.strokeStyle = rgba(haste, 0.6); ctx.lineWidth = comp * 0.012; ctx.beginPath(); pts.forEach(([px, py], i) => i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)); ctx.stroke(); ctx.restore();
  for (let i = 3; i < pts.length; i += 1) {
    const [px, py] = pts[i]; const a = r() * 6.28, d = comp * 0.08;
    const bx = px + Math.cos(a) * d, by = py + Math.sin(a) * d;
    ctx.save(); ctx.strokeStyle = rgba(haste, 0.5); ctx.lineWidth = comp * 0.008; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(bx, by); ctx.stroke(); ctx.restore();
    bolinha(ctx, bx, by, comp * entre(r, 0.035, 0.055), cor, r, 0.4);
  }
}
/** Fruta redonda (maçã ou romã) com folhinha. */
export function fruta(ctx: Ctx, x: number, y: number, raio: number, cor: string, folhaCor: string, r: Rng, tipo: 'maca' | 'roma' = 'maca') {
  aguada(ctx, circulo(x, y, raio, 16, raio * 0.95), cor, r, { camadas: 6, alfa: 0.28, forca: 0.05, borda: 0.3 });
  ctx.save(); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.ellipse(x - raio * 0.35, y - raio * 0.35, raio * 0.22, raio * 0.13, -0.7, 0, 7); ctx.fill(); ctx.restore();
  if (tipo === 'roma') {
    ctx.save(); ctx.fillStyle = rgba(escurece(cor, 0.25), 0.8); ctx.beginPath();
    const cx = x, cy = y - raio * 0.95; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.35; ctx.moveTo(cx + Math.cos(a) * raio * 0.12, cy); ctx.lineTo(cx + Math.cos(a) * raio * 0.32, cy - raio * 0.28); ctx.lineTo(cx + Math.cos(a) * raio * 0.05, cy); }
    ctx.fill(); ctx.restore();
  } else {
    ctx.save(); ctx.strokeStyle = rgba('#6b4a2b', 0.8); ctx.lineWidth = raio * 0.08; ctx.beginPath(); ctx.moveTo(x, y - raio * 0.8); ctx.quadraticCurveTo(x + raio * 0.05, y - raio * 1.1, x + raio * 0.15, y - raio * 1.25); ctx.stroke(); ctx.restore();
    folha(ctx, x + raio * 0.1, y - raio * 1.1, -0.5, raio * 0.8, raio * 0.4, folhaCor, r);
  }
}

// ---------- bichinhos e enfeites de bebê ----------
export function ursinho(ctx: Ctx, x: number, y: number, t: number, cor: string, laco: string, r: Rng) {
  const c = (cx: number, cy: number, rr: number, ry = rr, k = cor, a = 0.3) => aguada(ctx, circulo(x + cx * t, y + cy * t, rr * t, 14, ry * t), k, r, { camadas: 5, alfa: a, forca: 0.05, borda: 0.3 });
  c(-0.55, 0.95, 0.32, 0.25); c(0.55, 0.95, 0.32, 0.25); // pés
  c(0, 0.55, 0.62, 0.55); // corpo
  c(-0.62, 0.35, 0.2, 0.3); c(0.62, 0.35, 0.2, 0.3); // braços
  c(-0.42, -0.62, 0.2); c(0.42, -0.62, 0.2); c(-0.42, -0.62, 0.1, 0.1, '#e8a0a0', 0.3); c(0.42, -0.62, 0.1, 0.1, '#e8a0a0', 0.3);
  c(0, -0.25, 0.5, 0.45); // cabeça
  c(0, -0.1, 0.2, 0.15, clareia(cor, 0.5), 0.5); // focinho
  ctx.save(); ctx.fillStyle = 'rgba(50,35,30,0.85)';
  for (const dx of [-0.2, 0.2]) { ctx.beginPath(); ctx.arc(x + dx * t, y - 0.32 * t, 0.045 * t, 0, 7); ctx.fill(); }
  ctx.beginPath(); ctx.ellipse(x, y - 0.15 * t, 0.06 * t, 0.04 * t, 0, 0, 7); ctx.fill(); ctx.restore();
  c(-0.32, -0.15, 0.08, 0.06, '#f0a8a8', 0.3); c(0.32, -0.15, 0.08, 0.06, '#f0a8a8', 0.3);
  // laço
  aguada(ctx, [[x, y + 0.2 * t], [x - 0.35 * t, y + 0.02 * t], [x - 0.38 * t, y + 0.38 * t]], laco, r, { camadas: 4, alfa: 0.35, forca: 0.06 });
  aguada(ctx, [[x, y + 0.2 * t], [x + 0.35 * t, y + 0.02 * t], [x + 0.38 * t, y + 0.38 * t]], laco, r, { camadas: 4, alfa: 0.35, forca: 0.06 });
  c(0, 0.2, 0.07, 0.07, laco, 0.5);
}
export function elefante(ctx: Ctx, x: number, y: number, t: number, cor: string, r: Rng) {
  const c = (cx: number, cy: number, rr: number, ry = rr, k = cor, a = 0.3) => aguada(ctx, circulo(x + cx * t, y + cy * t, rr * t, 14, ry * t), k, r, { camadas: 5, alfa: a, forca: 0.05, borda: 0.3 });
  for (const px of [-0.45, -0.15, 0.2, 0.45]) aguada(ctx, [[x + (px - 0.1) * t, y + 0.2 * t], [x + (px + 0.1) * t, y + 0.2 * t], [x + (px + 0.1) * t, y + 0.62 * t], [x + (px - 0.1) * t, y + 0.62 * t]], cor, r, { camadas: 5, alfa: 0.3, forca: 0.03, borda: 0.3 });
  c(0, 0.1, 0.62, 0.42); c(-0.62, -0.15, 0.38, 0.34); c(-0.38, -0.25, 0.3, 0.36, clareia(cor, 0.25), 0.35);
  ctx.save(); ctx.strokeStyle = rgba(cor, 0.6); ctx.lineWidth = 0.13 * t; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - 0.88 * t, y - 0.05 * t); ctx.quadraticCurveTo(x - 1.05 * t, y + 0.35 * t, x - 0.92 * t, y + 0.5 * t); ctx.stroke();
  ctx.fillStyle = 'rgba(40,40,50,0.8)'; ctx.beginPath(); ctx.arc(x - 0.7 * t, y - 0.22 * t, 0.04 * t, 0, 7); ctx.fill(); ctx.restore();
}
export function patinho(ctx: Ctx, x: number, y: number, t: number, cor: string, r: Rng) {
  const c = (cx: number, cy: number, rr: number, ry = rr, k = cor, a = 0.32) => aguada(ctx, circulo(x + cx * t, y + cy * t, rr * t, 14, ry * t), k, r, { camadas: 5, alfa: a, forca: 0.05, borda: 0.3 });
  c(0.1, 0.25, 0.55, 0.38); c(-0.3, -0.25, 0.3); aguada(ctx, [[x - 0.58 * t, y - 0.27 * t], [x - 0.85 * t, y - 0.2 * t], [x - 0.58 * t, y - 0.12 * t]], '#e89a3c', r, { camadas: 5, alfa: 0.4, forca: 0.04 });
  ctx.save(); ctx.fillStyle = 'rgba(40,40,50,0.8)'; ctx.beginPath(); ctx.arc(x - 0.38 * t, y - 0.3 * t, 0.04 * t, 0, 7); ctx.fill(); ctx.restore();
}
export function nuvem(ctx: Ctx, x: number, y: number, t: number, cor: string, r: Rng, alfa = 0.9) {
  ctx.save(); ctx.fillStyle = rgba(cor, alfa);
  const bolas: Array<[number, number, number]> = [[-0.55, 0.1, 0.3], [-0.2, -0.1, 0.4], [0.25, -0.05, 0.35], [0.6, 0.12, 0.25], [0, 0.15, 0.32]];
  ctx.beginPath(); for (const [bx, by, br] of bolas) { const rr = br * t * entre(r, 0.9, 1.1); ctx.moveTo(x + bx * t + rr, y + by * t); ctx.arc(x + bx * t, y + by * t, rr, 0, 7); } ctx.fill(); ctx.restore();
}
export function aviaozinho(ctx: Ctx, x: number, y: number, t: number, ang: number, cor: string) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.strokeStyle = cor; ctx.lineWidth = t * 0.05; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(t, 0); ctx.lineTo(-t * 0.6, -t * 0.45); ctx.lineTo(-t * 0.2, 0); ctx.lineTo(-t * 0.6, t * 0.35); ctx.closePath(); ctx.moveTo(t, 0); ctx.lineTo(-t * 0.2, 0); ctx.lineTo(-t * 0.35, t * 0.18); ctx.stroke(); ctx.restore();
}
export function estrela(ctx: Ctx, x: number, y: number, raio: number, cor: string, pontas = 5, alfa = 0.8) {
  ctx.save(); ctx.fillStyle = rgba(cor, alfa); ctx.beginPath();
  for (let i = 0; i < pontas * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / pontas; const rr = i % 2 ? raio * 0.45 : raio; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath(); ctx.fill(); ctx.restore();
}
/** Estrela de Davi em traço fino. */
export function magenDavid(ctx: Ctx, x: number, y: number, raio: number, cor: string, linha = 1) {
  ctx.save(); ctx.strokeStyle = cor; ctx.lineWidth = linha;
  for (const g of [0, Math.PI]) { ctx.beginPath(); for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + g + i * Math.PI * 2 / 3; ctx.lineTo(x + Math.cos(a) * raio, y + Math.sin(a) * raio); } ctx.closePath(); ctx.stroke(); }
  ctx.restore();
}
export function abelha(ctx: Ctx, x: number, y: number, t: number) {
  ctx.save(); ctx.fillStyle = 'rgba(230,180,60,0.85)'; ctx.beginPath(); ctx.ellipse(x, y, t, t * 0.65, 0.3, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(60,45,30,0.8)'; ctx.lineWidth = t * 0.25; for (const d of [-0.3, 0.25]) { ctx.beginPath(); ctx.moveTo(x + d * t - t * 0.2, y - t * 0.55); ctx.lineTo(x + d * t + t * 0.2, y + t * 0.55); ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.ellipse(x - t * 0.2, y - t * 0.9, t * 0.45, t * 0.3, -0.5, 0, 7); ctx.ellipse(x + t * 0.35, y - t * 0.8, t * 0.4, t * 0.28, 0.4, 0, 7); ctx.fill(); ctx.restore();
}
export function passarinho(ctx: Ctx, x: number, y: number, t: number, cor: string, r: Rng, vira = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(vira, 1);
  aguada(ctx, circulo(0, 0, t * 0.55, 14, t * 0.4), cor, r, { camadas: 5, alfa: 0.32, forca: 0.05 });
  aguada(ctx, circulo(-t * 0.45, -t * 0.3, t * 0.28, 12), cor, r, { camadas: 5, alfa: 0.32, forca: 0.05 });
  aguada(ctx, [[t * 0.4, -t * 0.1], [t * 1.05, -t * 0.35], [t * 0.95, t * 0.05]], escurece(cor, 0.15), r, { camadas: 4, alfa: 0.35, forca: 0.05 });
  aguada(ctx, [[-t * 0.1, -t * 0.15], [t * 0.35, -t * 0.55], [t * 0.4, -t * 0.05]], escurece(cor, 0.2), r, { camadas: 4, alfa: 0.35, forca: 0.05 });
  ctx.fillStyle = 'rgba(214,150,60,0.9)'; ctx.beginPath(); ctx.moveTo(-t * 0.7, -t * 0.32); ctx.lineTo(-t * 0.92, -t * 0.25); ctx.lineTo(-t * 0.7, -t * 0.2); ctx.fill();
  ctx.fillStyle = 'rgba(30,30,40,0.85)'; ctx.beginPath(); ctx.arc(-t * 0.5, -t * 0.35, t * 0.05, 0, 7); ctx.fill(); ctx.restore();
}

// ---------- texturas de papel ----------
const cacheGrao = new Map<string, CanvasPattern | null>();
function novoCanvas(w: number, h: number): HTMLCanvasElement | OffscreenCanvas {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
}
/** Grão fino de papel (ruído), aplicado por cima de tudo com transparência. */
export function grao(ctx: Ctx, w: number, h: number, forca: number, chave = 'g') {
  let p = cacheGrao.get(chave);
  if (p === undefined) {
    const c = novoCanvas(256, 256); const g = c.getContext('2d') as Ctx; const img = g.createImageData(256, 256); const r = semente(chave);
    for (let i = 0; i < img.data.length; i += 4) { const v = 128 + gauss(r) * 90; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
    g.putImageData(img, 0, 0); p = ctx.createPattern(c as CanvasImageSource, 'repeat'); cacheGrao.set(chave, p);
  }
  if (!p) return;
  ctx.save(); ctx.globalAlpha = forca; ctx.globalCompositeOperation = 'overlay'; ctx.fillStyle = p; ctx.fillRect(0, 0, w, h); ctx.restore();
}
/** Tecido de linho: fios finos nas duas direções. */
export function linho(ctx: Ctx, w: number, h: number, cor: string, r: Rng, passo = 3) {
  ctx.save(); ctx.lineWidth = passo * 0.45;
  for (let y = 0; y < h; y += passo) { ctx.strokeStyle = rgba(r() > 0.5 ? escurece(cor, 0.12) : clareia(cor, 0.25), entre(r, 0.1, 0.3)); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y + gauss(r) * 1.5); ctx.stroke(); }
  for (let x = 0; x < w; x += passo) { ctx.strokeStyle = rgba(r() > 0.5 ? escurece(cor, 0.12) : clareia(cor, 0.25), entre(r, 0.08, 0.22)); ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + gauss(r) * 1.5, h); ctx.stroke(); }
  ctx.restore();
}
/** Facetas geométricas (cristal, "low poly"). */
export function facetas(ctx: Ctx, w: number, h: number, cor: string, r: Rng) {
  const cols = 6, lins = Math.round(cols * h / w); const pts: Pt[][] = [];
  for (let j = 0; j <= lins; j++) { pts.push([]); for (let i = 0; i <= cols; i++) pts[j].push([i / cols * w + (i % cols ? gauss(r) * w / cols * 0.45 : 0), j / lins * h + (j % lins ? gauss(r) * h / lins * 0.45 : 0)]); }
  for (let j = 0; j < lins; j++) for (let i = 0; i < cols; i++) {
    const a = pts[j][i], b = pts[j][i + 1], c = pts[j + 1][i + 1], d = pts[j + 1][i];
    for (const tri of [[a, b, c], [a, c, d]] as Pt[][]) { ctx.fillStyle = mistura(cor, r() > 0.5 ? '#ffffff' : '#000000', entre(r, 0, 0.14)); ctx.beginPath(); tri.forEach(([x, y], k) => k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fill(); ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 1; ctx.stroke(); }
  }
}
/** Aguada leve em manchas grandes, para fundo de aquarela. */
export function manchas(ctx: Ctx, w: number, h: number, cores: string[], r: Rng, n = 6, alfa = 0.07) {
  for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, rr = entre(r, 0.2, 0.45) * w; aguada(ctx, circulo(x, y, rr, 12), cores[i % cores.length], r, { camadas: 4, alfa, forca: 0.3, borda: 0 }); }
}
/** Mármore suave: veios finos. */
export function marmore(ctx: Ctx, w: number, h: number, cor: string, r: Rng) {
  ctx.save();
  for (let k = 0; k < 9; k++) {
    let x = r() * w, y = -20, a = Math.PI / 2 + gauss(r) * 0.8; ctx.strokeStyle = rgba(cor, entre(r, 0.05, 0.16)); ctx.lineWidth = entre(r, 0.5, 2.2);
    ctx.beginPath(); ctx.moveTo(x, y); while (y < h + 20 && x > -50 && x < w + 50) { a += gauss(r) * 0.35; x += Math.cos(a) * 12; y += Math.sin(a) * 12; ctx.lineTo(x, y); } ctx.stroke();
  }
  ctx.restore();
}
/** Borda de papel artesanal (rasgada). */
export function bordaRasgada(x: number, y: number, w: number, h: number, r: Rng, irreg = 2.5): Pt[] {
  const pts: Pt[] = []; const passo = 6;
  for (let i = 0; i <= w; i += passo) pts.push([x + i, y + gauss(r) * irreg]);
  for (let i = 0; i <= h; i += passo) pts.push([x + w + gauss(r) * irreg, y + i]);
  for (let i = w; i >= 0; i -= passo) pts.push([x + i, y + h + gauss(r) * irreg]);
  for (let i = h; i >= 0; i -= passo) pts.push([x + gauss(r) * irreg, y + i]);
  return pts;
}
export { caminho, circulo, curva, entre, gauss };
export type { Pt };
