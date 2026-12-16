/**
 * Transforma a arte de um convite em base para a rezinha, sem redesenhar nada:
 *  1. estima o papel (fundo) ponto a ponto e acha a "tinta" (tudo que difere do papel);
 *  2. separa as linhas de texto dos desenhos (texto = manchas baixas e largas, longe das bordas);
 *  3. apaga o texto, preenchendo com o papel estimado;
 *  4. estica a arte para o formato do painel repetindo a faixa com menos desenho;
 *  5. acha a área livre para o texto da reza e as cores do convite.
 * Funções puras sobre RGBA, para rodar no navegador (canvas) e nos testes (node).
 */

export interface Imagem { w: number; h: number; data: Uint8ClampedArray }
export interface Retangulo { x0: number; y0: number; x1: number; y1: number } // frações 0–1

const nova = (w: number, h: number): Imagem => ({ w, h, data: new Uint8ClampedArray(w * h * 4) });
const hex = (r: number, g: number, b: number) => '#' + [r, g, b].map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');

/** Reduz por média de blocos (fator inteiro). */
export function reduz(im: Imagem, f: number): Imagem {
  const w = Math.max(1, Math.floor(im.w / f)), h = Math.max(1, Math.floor(im.h / f));
  const o = nova(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let r = 0, g = 0, b = 0, n = 0;
    for (let yy = y * f; yy < (y + 1) * f && yy < im.h; yy++) for (let xx = x * f; xx < (x + 1) * f && xx < im.w; xx++) {
      const i = (yy * im.w + xx) * 4; r += im.data[i]; g += im.data[i + 1]; b += im.data[i + 2]; n++;
    }
    const j = (y * w + x) * 4; o.data[j] = r / n; o.data[j + 1] = g / n; o.data[j + 2] = b / n; o.data[j + 3] = 255;
  }
  return o;
}

/** Amostra bilinear de uma grade de cores (gw×gh, 3 canais) em (u,v) de 0–1. */
function bilinear(grade: Float32Array, gw: number, gh: number, u: number, v: number, out: number[]) {
  const x = Math.max(0, Math.min(gw - 1, u * gw - 0.5)), y = Math.max(0, Math.min(gh - 1, v * gh - 0.5));
  const x0 = Math.floor(x), y0 = Math.floor(y), x1 = Math.min(gw - 1, x0 + 1), y1 = Math.min(gh - 1, y0 + 1);
  const fx = x - x0, fy = y - y0;
  for (let c = 0; c < 3; c++) {
    const a = grade[(y0 * gw + x0) * 3 + c], b = grade[(y0 * gw + x1) * 3 + c];
    const d = grade[(y1 * gw + x0) * 3 + c], e = grade[(y1 * gw + x1) * 3 + c];
    out[c] = (a * (1 - fx) + b * fx) * (1 - fy) + (d * (1 - fx) + e * fx) * fy;
  }
}

/**
 * Papel estimado: em células de ~3% da imagem, a cor mediana dos pontos mais claros;
 * células sem papel (cobertas de desenho) herdam das vizinhas. Devolve uma grade suave.
 */
export function estimaPapel(im: Imagem, excluir?: Uint8Array) {
  const cel = Math.max(8, Math.round(Math.min(im.w, im.h) / 32));
  const gw = Math.ceil(im.w / cel), gh = Math.ceil(im.h / cel);
  // cor global do papel: a cor mais comum no miolo do convite (onde fica o texto). Olhar só o meio
  // evita tomar por papel um fundo de fora (ex.: veludo escuro em volta de um cartão claro).
  const hist = new Map<number, number>();
  for (let y = Math.floor(im.h * 0.25); y < Math.ceil(im.h * 0.75); y += 2) for (let x = Math.floor(im.w * 0.25); x < Math.ceil(im.w * 0.75); x += 2) {
    const i = (y * im.w + x) * 4;
    const r = im.data[i] >> 3, g = im.data[i + 1] >> 3, b = im.data[i + 2] >> 3;
    const k = (r << 10) | (g << 5) | b; hist.set(k, (hist.get(k) ?? 0) + 1);
  }
  let moda = 0, max = -1;
  for (const [k, n] of hist) if (n > max) { max = n; moda = k; }
  const papel = [((moda >> 10) & 31) * 8 + 4, ((moda >> 5) & 31) * 8 + 4, (moda & 31) * 8 + 4];
  const grade = new Float32Array(gw * gh * 3), ok = new Uint8Array(gw * gh);
  const lim = 40 * 40;
  for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) {
    const rs: number[] = [], gs: number[] = [], bs: number[] = [];
    for (let y = gy * cel; y < Math.min(im.h, (gy + 1) * cel); y += 2) for (let x = gx * cel; x < Math.min(im.w, (gx + 1) * cel); x += 2) {
      if (excluir && excluir[y * im.w + x]) continue;
      const i = (y * im.w + x) * 4;
      const dr = im.data[i] - papel[0], dg = im.data[i + 1] - papel[1], db = im.data[i + 2] - papel[2];
      if (dr * dr + dg * dg + db * db < lim) { rs.push(im.data[i]); gs.push(im.data[i + 1]); bs.push(im.data[i + 2]); }
    }
    const tot = Math.ceil(cel / 2) ** 2;
    if (rs.length > tot * (excluir ? 0.12 : 0.25)) {
      const med = (a: number[]) => { a.sort((p, q) => p - q); return a[a.length >> 1]; };
      const j = (gy * gw + gx) * 3; grade[j] = med(rs); grade[j + 1] = med(gs); grade[j + 2] = med(bs); ok[gy * gw + gx] = 1;
    }
  }
  // preenche as células sem papel pela média das vizinhas, em ondas
  for (let volta = 0; volta < gw + gh; volta++) {
    let faltou = false;
    const novoOk = ok.slice();
    for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) {
      if (ok[gy * gw + gx]) continue;
      let s = [0, 0, 0], n = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const x = gx + dx, y = gy + dy;
        if (x < 0 || y < 0 || x >= gw || y >= gh || !ok[y * gw + x]) continue;
        for (let c = 0; c < 3; c++) s[c] += grade[(y * gw + x) * 3 + c]; n++;
      }
      if (n) { for (let c = 0; c < 3; c++) grade[(gy * gw + gx) * 3 + c] = s[c] / n; novoOk[gy * gw + gx] = 1; } else faltou = true;
    }
    ok.set(novoOk);
    if (!faltou) break;
  }
  for (let i = 0; i < gw * gh; i++) if (!ok[i]) { grade[i * 3] = papel[0]; grade[i * 3 + 1] = papel[1]; grade[i * 3 + 2] = papel[2]; }
  // suaviza a grade (3 passadas de caixa 3×3)
  for (let p = 0; p < 3; p++) {
    const g2 = grade.slice();
    for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) for (let c = 0; c < 3; c++) {
      let s = 0, n = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const x = gx + dx, y = gy + dy; if (x < 0 || y < 0 || x >= gw || y >= gh) continue;
        s += g2[(y * gw + x) * 3 + c]; n++;
      }
      grade[(gy * gw + gx) * 3 + c] = s / n;
    }
  }
  return { grade, gw, gh, papel };
}

/** Papel estimado em duas passadas: a segunda ignora tudo que a primeira viu como tinta (e a sombra em volta). */
export function papelLimpo(im: Imagem) {
  const p1 = estimaPapel(im);
  const t = tinta(im, p1, 14);
  const r = Math.max(2, Math.round(Math.min(im.w, im.h) / 250));
  return estimaPapel(im, dilata(t, im.w, im.h, r, r));
}

/** Máscara de tinta: distância de cor ao papel local acima do limiar. */
export function tinta(im: Imagem, pap: ReturnType<typeof estimaPapel>, limiar = 30): Uint8Array {
  const m = new Uint8Array(im.w * im.h), c = [0, 0, 0];
  for (let y = 0; y < im.h; y++) for (let x = 0; x < im.w; x++) {
    bilinear(pap.grade, pap.gw, pap.gh, (x + 0.5) / im.w, (y + 0.5) / im.h, c);
    const i = (y * im.w + x) * 4;
    const dr = im.data[i] - c[0], dg = im.data[i + 1] - c[1], db = im.data[i + 2] - c[2];
    if (dr * dr + dg * dg + db * db > limiar * limiar) m[y * im.w + x] = 1;
  }
  return m;
}

/** Dilatação retangular separável (raios rx, ry). */
function dilata(m: Uint8Array, w: number, h: number, rx: number, ry: number): Uint8Array {
  const a = new Uint8Array(w * h), b = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    let ultimo = -1e9;
    for (let x = 0; x < w; x++) { if (m[y * w + x]) ultimo = x; if (x - ultimo <= rx) a[y * w + x] = 1; }
    ultimo = 1e9;
    for (let x = w - 1; x >= 0; x--) { if (m[y * w + x]) ultimo = x; if (ultimo - x <= rx) a[y * w + x] = 1; }
  }
  for (let x = 0; x < w; x++) {
    let ultimo = -1e9;
    for (let y = 0; y < h; y++) { if (a[y * w + x]) ultimo = y; if (y - ultimo <= ry) b[y * w + x] = 1; }
    ultimo = 1e9;
    for (let y = h - 1; y >= 0; y--) { if (a[y * w + x]) ultimo = y; if (ultimo - y <= ry) b[y * w + x] = 1; }
  }
  return b;
}

interface Mancha { x0: number; y0: number; x1: number; y1: number; n: number; rotulo: number }

/** Componentes conexos (4-vizinhança) com caixa e tamanho. */
function componentes(m: Uint8Array, w: number, h: number) {
  const rot = new Int32Array(w * h).fill(-1);
  const manchas: Mancha[] = [];
  const pilha: number[] = [];
  for (let i = 0; i < w * h; i++) {
    if (!m[i] || rot[i] >= 0) continue;
    const k = manchas.length, mc: Mancha = { x0: w, y0: h, x1: 0, y1: 0, n: 0, rotulo: k };
    pilha.push(i); rot[i] = k;
    while (pilha.length) {
      const p = pilha.pop()!, x = p % w, y = (p / w) | 0;
      mc.n++; if (x < mc.x0) mc.x0 = x; if (x > mc.x1) mc.x1 = x; if (y < mc.y0) mc.y0 = y; if (y > mc.y1) mc.y1 = y;
      const viz = [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, y > 0 ? p - w : -1, y < h - 1 ? p + w : -1];
      for (const q of viz) if (q >= 0 && m[q] && rot[q] < 0) { rot[q] = k; pilha.push(q); }
    }
    manchas.push(mc);
  }
  return { rot, manchas };
}

export interface Analise {
  papel: string;           // cor do papel (hex)
  corTexto: string | null; // cor média da letra do convite (hex)
  textoAchado: number;     // quantas linhas de texto foram apagadas
  limpa: Imagem;           // convite sem o texto
  mascaraTexto: Uint8Array;
  /** Só as letras (sem a folga em volta), para achar as linhas. */
  mascaraFina: Uint8Array;
}

/**
 * Acha e apaga as linhas de texto. Trabalha numa cópia reduzida (~600 px) para achar as
 * manchas e aplica na resolução cheia.
 */
/**
 * Corta faixas finas na borda que não combinam com o resto (ex.: uma coluna de pixels
 * verdes que veio no PNG de um convite). Olha até 1,5% de cada lado.
 */
export function aparaBordas(im: Imagem): Imagem {
  const media = (vertical: boolean, k: number) => {
    let r = 0, g = 0, b = 0; const n = vertical ? im.h : im.w;
    for (let t = 0; t < n; t++) { const i = (vertical ? t * im.w + k : k * im.w + t) * 4; r += im.data[i]; g += im.data[i + 1]; b += im.data[i + 2]; }
    return [r / n, g / n, b / n];
  };
  const dist = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const corte = (vertical: boolean, de: number, passo: number, n: number) => {
    const max = Math.max(2, Math.round(n * 0.015));
    const ref = media(vertical, de + passo * (max + 2));
    let k = 0;
    for (let t = 0; t < max; t++) if (dist(media(vertical, de + passo * t), ref) > 30) k = t + 1;
    return k;
  };
  const l = corte(true, 0, 1, im.w), r = corte(true, im.w - 1, -1, im.w);
  const t = corte(false, 0, 1, im.h), b = corte(false, im.h - 1, -1, im.h);
  if (!l && !r && !t && !b) return im;
  const w = im.w - l - r, h = im.h - t - b, o = nova(w, h);
  for (let y = 0; y < h; y++) o.data.set(im.data.subarray(((y + t) * im.w + l) * 4, ((y + t) * im.w + l + w) * 4), y * w * 4);
  return o;
}

/** Contraste WCAG entre duas cores hex. */
export function contraste(a: string, b: string) {
  const lum = (h: string) => {
    const v = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(c => c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
  };
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

/** A cor da letra do convite, escurecida até ler bem sobre o papel (contraste 7:1), mantendo o tom. */
export function corLegivel(letra: string, papel: string, alvo = 7) {
  const c = [1, 3, 5].map(i => parseInt(letra.slice(i, i + 2), 16));
  for (let k = 0; k <= 1.0001; k += 0.02) {
    const h = hex(c[0] * (1 - k), c[1] * (1 - k), c[2] * (1 - k));
    if (contraste(h, papel) >= alvo) return h;
  }
  return '#000000';
}

export function apagaTexto(im: Imagem): Analise {
  const pap = papelLimpo(im);
  const f = Math.max(1, Math.round(Math.max(im.w, im.h) / 600));
  const pq = f > 1 ? reduz(im, f) : im;
  const papPq = papelLimpo(pq);
  const tq = tinta(pq, papPq);
  const W = pq.w, H = pq.h;
  // junta letras numa linha: dilata bem na horizontal, pouco na vertical
  const linhas = dilata(tq, W, H, Math.round(W * 0.018), Math.max(1, Math.round(H * 0.004)));
  const { rot, manchas } = componentes(linhas, W, H);
  const borda = Math.round(Math.min(W, H) * 0.012);
  const ehTexto = new Uint8Array(manchas.length);
  let achados = 0;
  for (const mc of manchas) {
    const bw = mc.x1 - mc.x0 + 1, bh = mc.y1 - mc.y0 + 1;
    const tocaBorda = mc.x0 <= borda || mc.y0 <= borda || mc.x1 >= W - 1 - borda || mc.y1 >= H - 1 - borda;
    if (tocaBorda || bh > H * 0.14 || bh < H * 0.006) continue;
    if (bw / bh < 2.2) continue;
    // tinta real dentro da mancha: texto é "ralo" e uniforme; desenho é denso e colorido
    let n = 0, sat = 0;
    for (let y = mc.y0; y <= mc.y1; y++) for (let x = mc.x0; x <= mc.x1; x++) {
      const p = y * W + x; if (rot[p] !== mc.rotulo || !tq[p]) continue;
      const i = p * 4, r = pq.data[i], g = pq.data[i + 1], b = pq.data[i + 2];
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      sat += mx ? (mx - mn) / mx : 0; n++;
    }
    const densidade = n / (bw * bh);
    if (densidade > 0.55) continue;
    if (n && sat / n > 0.55) continue; // muito colorido (maçã, flor) não é letra
    ehTexto[mc.rotulo] = 1; achados++;
  }
  // máscara na resolução cheia: tinta dentro das manchas de texto, um pouco alargada
  const tFull = tinta(im, pap, 22);
  const mt = new Uint8Array(im.w * im.h);
  for (let y = 0; y < im.h; y++) for (let x = 0; x < im.w; x++) {
    const xq = Math.min(W - 1, (x / f) | 0), yq = Math.min(H - 1, (y / f) | 0);
    const r = rot[yq * W + xq];
    if (r >= 0 && ehTexto[r] && tFull[y * im.w + x]) mt[y * im.w + x] = 1;
  }
  // segunda passada: letras soltas (ex.: um "&" grande) ou um nome encostado num desenho. No miolo do convite,
  // fora das manchas que tocam a borda, apaga também os pontos da mesma cor da letra (e só eles).
  {
    let r0 = 0, g0 = 0, b0 = 0, n0 = 0;
    // cor "firme" da letra: os pontos de texto mais distantes do papel
    const c = [0, 0, 0];
    for (let p = 0; p < im.w * im.h; p += 3) if (mt[p]) {
      const x = p % im.w, y = (p / im.w) | 0;
      bilinear(pap.grade, pap.gw, pap.gh, (x + 0.5) / im.w, (y + 0.5) / im.h, c);
      const i = p * 4, d = Math.hypot(im.data[i] - c[0], im.data[i + 1] - c[1], im.data[i + 2] - c[2]);
      if (d > 60) { r0 += im.data[i]; g0 += im.data[i + 1]; b0 += im.data[i + 2]; n0++; }
    }
    if (n0 > 50 && achados >= 2) {
      r0 /= n0; g0 /= n0; b0 /= n0;
      const tocaBordaR = new Uint8Array(manchas.length);
      for (const mc of manchas) tocaBordaR[mc.rotulo] = +(mc.x0 <= borda || mc.y0 <= borda || mc.x1 >= W - 1 - borda || mc.y1 >= H - 1 - borda);
      // só perto das linhas de texto achadas (na altura delas e um pouco acima/abaixo)
      let ty0 = H, ty1 = 0, tx0 = W, tx1 = 0;
      for (const mc of manchas) if (ehTexto[mc.rotulo]) { ty0 = Math.min(ty0, mc.y0); ty1 = Math.max(ty1, mc.y1); tx0 = Math.min(tx0, mc.x0); tx1 = Math.max(tx1, mc.x1); }
      for (let y = 0; y < im.h; y++) for (let x = 0; x < im.w; x++) {
        const p = y * im.w + x; if (mt[p] || !tFull[p]) continue;
        const xq = Math.min(W - 1, (x / f) | 0), yq = Math.min(H - 1, (y / f) | 0);
        const r = rot[yq * W + xq];
        if (r < 0 || tocaBordaR[r] || xq < tx0 || xq > tx1 || yq < ty0 - H * 0.08 || yq > ty1 + H * 0.08) continue;
        const i = p * 4;
        bilinear(pap.grade, pap.gw, pap.gh, (x + 0.5) / im.w, (y + 0.5) / im.h, c);
        // tinta de verdade (longe do papel), e da cor da letra
        if (Math.hypot(im.data[i] - c[0], im.data[i + 1] - c[1], im.data[i + 2] - c[2]) > 45 && Math.hypot(im.data[i] - r0, im.data[i + 1] - g0, im.data[i + 2] - b0) < 48) mt[p] = 1;
      }
    }
  }
  const raio = Math.max(3, Math.round(Math.min(im.w, im.h) / 160));
  const mtD = dilata(mt, im.w, im.h, raio, raio);
  // cor da letra: média da tinta "firme" do texto
  let cr = 0, cg = 0, cb = 0, cn = 0;
  for (let p = 0; p < im.w * im.h; p++) if (mt[p]) { const i = p * 4; cr += im.data[i]; cg += im.data[i + 1]; cb += im.data[i + 2]; cn++; }
  const limpa = preenche(im, mtD);
  // a tinta média inclui as bordas suavizadas das letras; puxa para o tom mais firme
  const corTexto = cn > 50 ? hex(cr / cn, cg / cn, cb / cn) : null;
  return { papel: hex(pap.papel[0], pap.papel[1], pap.papel[2]), corTexto, textoAchado: achados, limpa, mascaraTexto: mtD, mascaraFina: mt };
}

/**
 * Preenche a máscara com o papel de verdade em volta: em cada coluna e em cada linha,
 * interpola entre os pontos sem máscara logo antes e logo depois (média de 3 pontos), e
 * combina as duas direções dando mais peso à que tem o vão mais curto. Mantém o tom exato
 * do papel daquele lugar (sem "fantasma" de bloco).
 */
export function preenche(im: Imagem, m: Uint8Array): Imagem {
  const { w, h } = im;
  const o = { w, h, data: new Uint8ClampedArray(im.data) };
  const acc = new Float32Array(w * h * 3), peso = new Float32Array(w * h);
  const media = (x: number, y: number, dx: number, dy: number, out: number[]) => {
    let n = 0; out[0] = out[1] = out[2] = 0;
    for (let k = 0; k < 3; k++) {
      const xx = x + dx * k, yy = y + dy * k;
      if (xx < 0 || yy < 0 || xx >= w || yy >= h || m[yy * w + xx]) break;
      const i = (yy * w + xx) * 4; out[0] += im.data[i]; out[1] += im.data[i + 1]; out[2] += im.data[i + 2]; n++;
    }
    if (n) { out[0] /= n; out[1] /= n; out[2] /= n; }
    return n > 0;
  };
  const a = [0, 0, 0], b = [0, 0, 0];
  const passa = (vertical: boolean) => {
    const L = vertical ? w : h, C = vertical ? h : w;
    for (let l = 0; l < L; l++) {
      let c = 0;
      while (c < C) {
        const idx = (cc: number) => vertical ? cc * w + l : l * w + cc;
        if (!m[idx(c)]) { c++; continue; }
        const c0 = c; while (c < C && m[idx(c)]) c++;
        const c1 = c; // vão [c0, c1)
        const temA = c0 > 0 && (vertical ? media(l, c0 - 1, 0, -1, a) : media(c0 - 1, l, -1, 0, a));
        const temB = c1 < C && (vertical ? media(l, c1, 0, 1, b) : media(c1, l, 1, 0, b));
        if (!temA && !temB) continue;
        if (!temA) a.splice(0, 3, ...b); if (!temB) b.splice(0, 3, ...a);
        const vao = c1 - c0, pw = 1 / (vao * vao);
        for (let k = c0; k < c1; k++) {
          const t = (k - c0 + 0.5) / vao, p = idx(k);
          for (let q = 0; q < 3; q++) acc[p * 3 + q] += (a[q] * (1 - t) + b[q] * t) * pw;
          peso[p] += pw;
        }
      }
    }
  };
  passa(true); passa(false);
  // textura do papel: um quadrado sem tinta nem máscara, ladrilhado espelhado (só o "grão",
  // a variação em volta da média do quadrado)
  const grao = amostraGrao(im, m);
  for (let p = 0; p < w * h; p++) {
    if (!m[p] || !peso[p]) continue;
    const x = p % w, y = (p / w) | 0;
    let g = [0, 0, 0];
    if (grao) {
      const T = grao.t, px = Math.floor(x / T) % 2 ? T - 1 - (x % T) : x % T, py = Math.floor(y / T) % 2 ? T - 1 - (y % T) : y % T;
      const j = (py * T + px) * 3; g = [grao.d[j], grao.d[j + 1], grao.d[j + 2]];
    }
    for (let q = 0; q < 3; q++) o.data[p * 4 + q] = acc[p * 3 + q] / peso[p] + g[q];
  }
  return o;
}

/** Procura um quadrado de papel liso (sem tinta e fora da máscara) e devolve só o grão dele. */
function amostraGrao(im: Imagem, m: Uint8Array) {
  const pap = estimaPapel(im);
  let T = 0, melhor = null as [number, number] | null;
  // do mais exigente (longe do texto apagado e de qualquer desenho) ao menos exigente
  for (const [div, fr, lim] of [[10, 3, 14], [14, 6, 18], [18, 0, 18]] as const) {
    T = Math.max(32, Math.round(Math.min(im.w, im.h) / div));
    const r = fr ? Math.round(T / fr) : 0;
    const t = r ? dilata(tinta(im, pap, lim), im.w, im.h, r, r) : tinta(im, pap, lim);
    const longe = r ? dilata(m, im.w, im.h, r, r) : m;
    let menor = Infinity;
    const passo = Math.max(8, Math.round(T / 3));
    for (let y0 = 0; y0 + T <= im.h; y0 += passo) for (let x0 = 0; x0 + T <= im.w; x0 += passo) {
      let ruim = 0, s = 0, s2 = 0;
      for (let y = y0; y < y0 + T; y += 2) for (let x = x0; x < x0 + T; x += 2) {
        const p = y * im.w + x; if (t[p] || longe[p]) ruim++;
        const l = im.data[p * 4] + im.data[p * 4 + 1] + im.data[p * 4 + 2]; s += l; s2 += l * l;
      }
      if (ruim) continue;
      const n = (T / 2) ** 2, v = s2 / n - (s / n) ** 2;
      const dc = Math.hypot(x0 + T / 2 - im.w / 2, y0 + T / 2 - im.h / 2) / im.w;
      const nota = v + dc * 5;
      if (nota < menor) { menor = nota; melhor = [x0, y0]; }
    }
    if (melhor) break;
  }
  if (!melhor) return null;
  const [x0, y0] = melhor, d = new Float32Array(T * T * 3), med = [0, 0, 0];
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) for (let q = 0; q < 3; q++) med[q] += im.data[((y0 + y) * im.w + x0 + x) * 4 + q] / (T * T);
  // só o grão fino: tira a média local (caixa de 9 px), senão as manchas grandes do papel viram listras ao ladrilhar
  void med;
  const R = 4;
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) for (let q = 0; q < 3; q++) {
    let sm = 0, n = 0;
    for (let dy = -R; dy <= R; dy += 2) for (let dx = -R; dx <= R; dx += 2) {
      const yy = Math.min(T - 1, Math.max(0, y + dy)), xx = Math.min(T - 1, Math.max(0, x + dx));
      sm += im.data[((y0 + yy) * im.w + x0 + xx) * 4 + q]; n++;
    }
    d[(y * T + x) * 3 + q] = (im.data[((y0 + y) * im.w + x0 + x) * 4 + q] - sm / n) * 0.8;
  }
  return { t: T, d };
}

/** Soma de tinta por linha (ou coluna) da imagem limpa. */
function perfil(m: Uint8Array, w: number, h: number, porLinha: boolean) {
  const n = porLinha ? h : w, out = new Float64Array(n);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m[y * w + x]) out[porLinha ? y : x]++;
  return out;
}

const transpoe = (im: Imagem): Imagem => {
  const o = nova(im.h, im.w);
  for (let y = 0; y < im.h; y++) for (let x = 0; x < im.w; x++) {
    const i = (y * im.w + x) * 4, j = (x * im.h + y) * 4;
    o.data[j] = im.data[i]; o.data[j + 1] = im.data[i + 1]; o.data[j + 2] = im.data[i + 2]; o.data[j + 3] = im.data[i + 3];
  }
  return o;
};

/** Redimensiona (bilinear). */
export function redimensiona(im: Imagem, w: number, h: number): Imagem {
  const o = nova(w, h);
  for (let y = 0; y < h; y++) {
    const sy = Math.max(0, Math.min(im.h - 1, (y + 0.5) * im.h / h - 0.5)), y0 = Math.floor(sy), y1 = Math.min(im.h - 1, y0 + 1), fy = sy - y0;
    for (let x = 0; x < w; x++) {
      const sx = Math.max(0, Math.min(im.w - 1, (x + 0.5) * im.w / w - 0.5)), x0 = Math.floor(sx), x1 = Math.min(im.w - 1, x0 + 1), fx = sx - x0;
      for (let c = 0; c < 4; c++) {
        const a = im.data[(y0 * im.w + x0) * 4 + c], b = im.data[(y0 * im.w + x1) * 4 + c];
        const d = im.data[(y1 * im.w + x0) * 4 + c], e = im.data[(y1 * im.w + x1) * 4 + c];
        o.data[(y * w + x) * 4 + c] = (a * (1 - fx) + b * fx) * (1 - fy) + (d * (1 - fx) + e * fx) * fy;
      }
    }
  }
  return o;
}

/**
 * Estica na vertical até a altura pedida sem deformar: mantém o topo e a base como estão e
 * repete (espelhando a cada vez) a faixa do meio com menos desenho, com transição suave.
 */
function esticaVertical(im: Imagem, hAlvo: number, m: Uint8Array): Imagem {
  if (hAlvo <= im.h) return im;
  const prof = perfil(m, im.w, im.h, true);
  const banda = Math.max(8, Math.round(im.h * 0.22));
  let melhor = Math.round(im.h * 0.39), menor = Infinity;
  for (let y0 = Math.round(im.h * 0.28); y0 + banda <= Math.round(im.h * 0.72); y0++) {
    let s = 0; for (let y = y0; y < y0 + banda; y++) s += prof[y];
    if (s < menor) { menor = s; melhor = y0; }
  }
  const y0 = melhor, y1 = melhor + banda;
  const o = nova(im.w, hAlvo);
  const copiaLinha = (src: number, dst: number, peso = 1) => {
    const a = src * im.w * 4, b = dst * im.w * 4;
    for (let k = 0; k < im.w * 4; k++) o.data[b + k] = peso === 1 ? im.data[a + k] : o.data[b + k] * (1 - peso) + im.data[a + k] * peso;
  };
  // topo
  for (let y = 0; y < y1; y++) copiaLinha(y, y);
  // base, alinhada ao fim
  const base = im.h - y1, inicioBase = hAlvo - base;
  // meio: repetições espelhadas da faixa [y0,y1)
  const fade = Math.min(Math.round(banda * 0.3), 60);
  let dst = y1, ida = false;
  const fimMeio = Math.min(hAlvo, inicioBase + fade);
  while (dst < fimMeio) {
    for (let k = 0; k < banda && dst < fimMeio; k++, dst++) copiaLinha(ida ? y0 + k : y1 - 1 - k, dst);
    ida = !ida;
  }
  for (let y = y1; y < im.h; y++) {
    const d = inicioBase + (y - y1);
    const t = y - y1;
    copiaLinha(y, d, d < y1 ? 1 : (t < fade ? (t + 1) / (fade + 1) : 1));
  }
  return o;
}

/**
 * Gera a base de um painel (largura × altura em pixels, já com a sangria) a partir do convite
 * limpo. Encaixa pela largura e estica na altura (ou o contrário, para painéis deitados).
 */
/**
 * Convite que é um cartão claro sobre outro fundo (ex.: veludo escuro em volta): corta para o
 * cartão, deixando uma faixa do fundo, para o miolo (onde vai a reza) ocupar o painel.
 */
export function recortaCartao(im: Imagem): Imagem {
  const pq = reduz(im, Math.max(1, Math.round(Math.max(im.w, im.h) / 300)));
  const papel = estimaPapel(pq).papel;
  const W = pq.w, H = pq.h, m = new Uint8Array(W * H);
  for (let p = 0; p < W * H; p++) {
    const i = p * 4;
    if (Math.hypot(pq.data[i] - papel[0], pq.data[i + 1] - papel[1], pq.data[i + 2] - papel[2]) < 40) m[p] = 1;
  }
  // a mancha de papel que contém o centro
  const { rot, manchas } = componentes(m, W, H);
  const r = rot[(H >> 1) * W + (W >> 1)];
  if (r < 0) return im;
  const mc = manchas[r];
  const bw = mc.x1 - mc.x0 + 1, bh = mc.y1 - mc.y0 + 1;
  if (bw * bh > W * H * 0.8) return im; // o papel já vai até a borda: nada a cortar
  const fol = 0.035;
  const x0 = Math.max(0, Math.round((mc.x0 / W - fol) * im.w)), x1 = Math.min(im.w, Math.round(((mc.x1 + 1) / W + fol) * im.w));
  const y0 = Math.max(0, Math.round((mc.y0 / H - fol) * im.h)), y1 = Math.min(im.h, Math.round(((mc.y1 + 1) / H + fol) * im.h));
  const o = nova(x1 - x0, y1 - y0);
  for (let y = 0; y < o.h; y++) o.data.set(im.data.subarray(((y + y0) * im.w + x0) * 4, ((y + y0) * im.w + x1) * 4), y * o.w * 4);
  return o;
}

export function basePainel(limpa0: Imagem, wAlvo: number, hAlvo: number): Imagem {
  const limpa = recortaCartao(limpa0);
  const pap = estimaPapel(limpa);
  const ar = limpa.w / limpa.h, arAlvo = wAlvo / hAlvo;
  if (Math.abs(ar - arAlvo) < 0.02) return redimensiona(limpa, wAlvo, hAlvo);
  if (arAlvo < ar) {
    // painel mais alto que o convite: escala pela largura e estica a altura
    const hEsc = Math.round(limpa.h * wAlvo / limpa.w);
    const esc = redimensiona(limpa, wAlvo, hEsc);
    return esticaVertical(esc, hAlvo, tinta(esc, papelLimpo(esc)));
  }
  // painel mais largo: mesma coisa, transposto
  const t = transpoe(limpa);
  const wEsc = Math.round(t.h * hAlvo / t.w);
  const esc = redimensiona(t, hAlvo, wEsc);
  void pap;
  return transpoe(esticaVertical(esc, wAlvo, tinta(esc, papelLimpo(esc))));
}

/**
 * Maior retângulo central (margens simétricas) com quase nenhum desenho: onde o texto da
 * reza pode ir sem encostar nas flores. Devolve frações da imagem.
 */
export function areaLivre(im: Imagem): Retangulo {
  const pq = reduz(im, Math.max(1, Math.round(Math.max(im.w, im.h) / 400)));
  const m = tinta(pq, papelLimpo(pq), 42); // relevo claro (ex.: flores em alto-relevo) não impede o texto por cima
  const W = pq.w, H = pq.h;
  const ii = new Float64Array((W + 1) * (H + 1));
  for (let y = 0; y < H; y++) { let s = 0; for (let x = 0; x < W; x++) { s += m[y * W + x]; ii[(y + 1) * (W + 1) + x + 1] = ii[y * (W + 1) + x + 1] + s; } }
  const soma = (x0: number, y0: number, x1: number, y1: number) => ii[y1 * (W + 1) + x1] - ii[y0 * (W + 1) + x1] - ii[y1 * (W + 1) + x0] + ii[y0 * (W + 1) + x0];
  let melhor: Retangulo = { x0: 0.12, y0: 0.12, x1: 0.88, y1: 0.88 }, area = -1;
  // margens iguais dos lados; em cima e embaixo podem ser diferentes (ex.: flores só no alto)
  for (let mx = 0.04; mx <= 0.4; mx += 0.01) for (let my = 0.04; my <= 0.4; my += 0.01) for (let mb = 0.04; mb <= 0.4; mb += 0.02) {
    const x0 = Math.round(W * mx), x1 = Math.round(W * (1 - mx)), y0 = Math.round(H * my), y1 = Math.round(H * (1 - mb));
    // nota: área, mas largura acima de 72% não vale mais (texto em coluna; altura ajuda mais)
    const a = (x1 - x0) * (y1 - y0), nota = Math.min(x1 - x0, W * 0.72) * (y1 - y0);
    if (nota <= area) continue;
    const dentro = soma(x0, y0, x1, y1);
    // e cada faixa da borda do retângulo também precisa estar limpa (senão um desenho no canto passa
    // despercebido num retângulo grande)
    const fh = Math.max(2, Math.round((y1 - y0) * 0.06)), fw = Math.max(2, Math.round((x1 - x0) * 0.08));
    const faixas = [soma(x0, y0, x1, y0 + fh) / ((x1 - x0) * fh), soma(x0, y1 - fh, x1, y1) / ((x1 - x0) * fh),
      soma(x0, y0, x0 + fw, y1) / (fw * (y1 - y0)), soma(x1 - fw, y0, x1, y1) / (fw * (y1 - y0))];
    if (faixas.some(f => f > 0.006)) continue;
    if (dentro <= a * 0.003) { area = nota; melhor = { x0: mx, y0: my, x1: 1 - mx, y1: 1 - mb }; }
  }
  return melhor;
}

/** Recorte com o papel virando transparente (para monograma ou nome da capa). */
export function recorta(im: Imagem, r: Retangulo): Imagem {
  const x0 = Math.round(r.x0 * im.w), y0 = Math.round(r.y0 * im.h), x1 = Math.round(r.x1 * im.w), y1 = Math.round(r.y1 * im.h);
  const pap = estimaPapel(im);
  const o = nova(x1 - x0, y1 - y0), c = [0, 0, 0];
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const i = (y * im.w + x) * 4, j = ((y - y0) * o.w + (x - x0)) * 4;
    bilinear(pap.grade, pap.gw, pap.gh, (x + 0.5) / im.w, (y + 0.5) / im.h, c);
    const d = Math.hypot(im.data[i] - c[0], im.data[i + 1] - c[1], im.data[i + 2] - c[2]);
    // 0 até 12 de distância = papel; 12–60 transição; acima = tinta
    const a = Math.max(0, Math.min(1, (d - 12) / 48));
    // devolve a cor "sem o papel" (desfaz a mistura com o fundo) para não ficar halo
    for (let k = 0; k < 3; k++) o.data[j + k] = a > 0.02 ? Math.max(0, Math.min(255, c[k] + (im.data[i + k] - c[k]) / Math.max(a, 0.35))) : 0;
    o.data[j + 3] = Math.round(a * 255);
  }
  return o;
}

/**
 * Base pronta para um painel: a arte inteira cabe no refile (L × A mm), e a sangria (S mm)
 * é feita repetindo a borda (assim nada importante é cortado). Devolve a imagem do tamanho
 * do painel com sangria e a área livre para o texto, em frações do refile.
 */
export function baseDoConvite(limpa: Imagem, L: number, A: number, S: number, pxmm = 12) {
  const w = Math.round(L * pxmm), h = Math.round(A * pxmm), s = Math.round(S * pxmm);
  const b = basePainel(limpa, w, h);
  const area = areaLivre(b);
  const o = nova(w + 2 * s, h + 2 * s);
  for (let y = 0; y < o.h; y++) {
    const sy = Math.max(0, Math.min(h - 1, y - s));
    for (let x = 0; x < o.w; x++) {
      const sx = Math.max(0, Math.min(w - 1, x - s));
      const i = (sy * w + sx) * 4, j = (y * o.w + x) * 4;
      o.data[j] = b.data[i]; o.data[j + 1] = b.data[i + 1]; o.data[j + 2] = b.data[i + 2]; o.data[j + 3] = 255;
    }
  }
  return { imagem: o, area };
}

export interface Candidato { tipo: 'nome' | 'desenho'; caixa: Retangulo }

/**
 * Sugestões de recorte para a capa: a linha de texto mais alta (em geral o nome, como
 * "Baby Kattan") e o maior desenho solto perto do centro (em geral o monograma).
 */
export function candidatosCapa(im: Imagem, a: Analise): Candidato[] {
  const f = Math.max(1, Math.round(Math.max(im.w, im.h) / 600));
  const pq = f > 1 ? reduz(im, f) : im;
  const W = pq.w, H = pq.h;
  const tq = tinta(pq, papelLimpo(pq));
  const { rot, manchas } = componentes(dilata(tq, W, H, Math.round(W * 0.018), Math.max(1, Math.round(H * 0.004))), W, H);
  // texto: manchas cuja área cai na máscara de texto
  const mtq = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (a.mascaraTexto[Math.min(im.h - 1, y * f) * im.w + Math.min(im.w - 1, x * f)]) mtq[y * W + x] = 1;
  // letras sem folga, reduzidas (qualquer ponto de letra no bloco conta)
  const fina = new Uint8Array(W * H);
  for (let y = 0; y < im.h; y++) for (let x = 0; x < im.w; x++) if (a.mascaraFina[y * im.w + x]) fina[Math.min(H - 1, (y / f) | 0) * W + Math.min(W - 1, (x / f) | 0)] = 1;
  const borda = Math.round(Math.min(W, H) * 0.012);
  const out: Candidato[] = [];
  let nome: Mancha | null = null, desenho: Mancha | null = null;
  const textos: Mancha[] = [];
  for (const mc of manchas) {
    const bw = mc.x1 - mc.x0 + 1, bh = mc.y1 - mc.y0 + 1;
    const cx = (mc.x0 + mc.x1) / 2 / W, cy = (mc.y0 + mc.y1) / 2 / H;
    let tx = 0, n = 0;
    for (let y = mc.y0; y <= mc.y1; y += 2) for (let x = mc.x0; x <= mc.x1; x += 2) { if (rot[y * W + x] !== mc.rotulo || !tq[y * W + x]) continue; n++; if (mtq[y * W + x]) tx++; }
    const ehTexto = n > 0 && tx > n * 0.5;
    if (ehTexto) continue;
    const tocaBorda = mc.x0 <= borda || mc.y0 <= borda || mc.x1 >= W - 1 - borda || mc.y1 >= H - 1 - borda;
    if (tocaBorda || Math.abs(cx - 0.5) > 0.2 || cy < 0.1 || cy > 0.9 || bw < W * 0.08 || bh < H * 0.08) continue;
    if (!desenho || bw * bh > (desenho.x1 - desenho.x0) * (desenho.y1 - desenho.y0)) desenho = mc;
  }
  // linhas de texto: direto da máscara do texto apagado (não pega desenho encostado, como flores em cima do nome)
  {
    const lt = componentes(dilata(fina, W, H, Math.round(W * 0.018), 0), W, H);
    for (const mc of lt.manchas) if (mc.n > 20) textos.push({ ...mc });
  }
  // junta pedaços da mesma linha (palavras grandes ficam separadas pela dilatação)
  for (let mudou = true; mudou;) {
    mudou = false;
    for (let i = 0; i < textos.length && !mudou; i++) for (let j = i + 1; j < textos.length && !mudou; j++) {
      const a1 = textos[i], b1 = textos[j];
      const ha = a1.y1 - a1.y0 + 1, hb = b1.y1 - b1.y0 + 1;
      const sobre = Math.min(a1.y1, b1.y1) - Math.max(a1.y0, b1.y0);
      const vao = Math.max(a1.x0, b1.x0) - Math.min(a1.x1, b1.x1);
      if (sobre > 0.6 * Math.min(ha, hb) && Math.abs(ha - hb) < 0.35 * Math.max(ha, hb) && vao < 1.2 * Math.max(ha, hb)) {
        textos[i] = { ...a1, x0: Math.min(a1.x0, b1.x0), y0: Math.min(a1.y0, b1.y0), x1: Math.max(a1.x1, b1.x1), y1: Math.max(a1.y1, b1.y1), n: a1.n + b1.n };
        textos.splice(j, 1); mudou = true;
      }
    }
  }
  for (const t of textos) if (!nome || t.y1 - t.y0 > nome.y1 - nome.y0) nome = t;
  // nomes em duas ou mais linhas grandes (ex.: "Michelle / & / Rafael"): junta as linhas de altura parecida logo acima e abaixo
  if (nome) {
    const hN = nome.y1 - nome.y0 + 1;
    for (let mudou = true; mudou;) {
      mudou = false;
      for (const t of textos) {
        if (t === nome) continue;
        const ht = t.y1 - t.y0 + 1;
        const vao = Math.max(t.y0 - nome.y1, nome.y0 - t.y1);
        if (ht >= hN * 0.6 && vao >= 0 && vao < hN * 1.6 && !(t.x0 >= nome.x0 && t.x1 <= nome.x1 && t.y0 >= nome.y0 && t.y1 <= nome.y1)) {
          nome = { ...nome, x0: Math.min(nome.x0, t.x0), y0: Math.min(nome.y0, t.y0), x1: Math.max(nome.x1, t.x1), y1: Math.max(nome.y1, t.y1) };
          mudou = true;
        }
      }
    }
  }
  const caixa = (mc: Mancha, folga: number): Retangulo => ({
    x0: Math.max(0, mc.x0 / W - folga), y0: Math.max(0, mc.y0 / H - folga), x1: Math.min(1, (mc.x1 + 1) / W + folga), y1: Math.min(1, (mc.y1 + 1) / H + folga),
  });
  if (nome) out.push({ tipo: 'nome', caixa: caixa(nome, 0.01) });
  if (desenho) out.push({ tipo: 'desenho', caixa: caixa(desenho, 0.01) });
  return out;
}
