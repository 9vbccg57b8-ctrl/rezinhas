// Monta o convite: fundo, estrutura, enfeites e o texto encaixado sozinho na área livre.
// O texto nunca é partido no meio de uma palavra; se não couber, a letra diminui.
import * as A from './arte.ts';
import type { Ctx } from './arte.ts';
import { MODELOS, modeloPorId, type Caixa, type Cena, type Modelo, type Paleta } from './modelos.ts';
import { letraDestaque, letraTexto, css, hebraicaPara, type Letra } from './fontes.ts';
import { monogramaPorId } from './monogramas.ts';
import { tipoPorId, partesData, horaBonita, type TipoConvite, type Valores, type Papel } from './tipos.ts';

export interface Formato { id: string; nome: string; descricao: string; W: number; H: number }
export const FORMATOS: Formato[] = [
  { id: 'a5', nome: 'Convite', descricao: 'Em pé, como um convite de papel', W: 1080, H: 1527 },
  { id: 'retrato', nome: 'Vertical', descricao: 'Um pouco mais baixo', W: 1080, H: 1350 },
  { id: 'quadrado', nome: 'Quadrado', descricao: 'Fica inteiro na conversa', W: 1080, H: 1080 },
  { id: 'story', nome: 'Tela cheia', descricao: 'Ocupa a tela do celular (status)', W: 1080, H: 1920 },
];
export const formatoPorId = (id: string) => FORMATOS.find(f => f.id === id) ?? FORMATOS[0];

export interface Ajustes {
  modelo: string; formato: string;
  letraDestaque?: string; letraTexto?: string; monograma?: string;
  /** Cor das letras (hex). Vazio: a do modelo. */
  cor?: string;
  data?: Modelo['data'];
  bsd?: boolean;
  iniciais?: string;
}
export interface Pedido { tipo: string; valores: Valores; ajustes: Ajustes; /** Campos vazios aparecem com o exemplo (só na prévia). */ completar?: boolean }

export const BSD = 'בס״ד'; // בס״ד (bet, samekh, gershayim, dalet)

export function paletaFinal(m: Modelo, cor?: string): Paleta {
  if (!cor || !/^#[0-9a-f]{6}$/i.test(cor)) return m.paleta;
  return { ...m.paleta, destaque: cor, tinta: A.escurece(cor, 0.12), suave: A.mistura(cor, m.paleta.papel, 0.3), linha: A.mistura(cor, m.paleta.papel, 0.4) };
}

// ---------- fundo e estrutura ----------
function desenhaFundo(ctx: Ctx, m: Modelo, W: number, H: number, r: A.Rng) {
  const p = m.paleta;
  ctx.fillStyle = p.fundo; ctx.fillRect(0, 0, W, H);
  if (m.fundo === 'linho') A.linho(ctx, W, H, p.fundo, r, 3.2);
  if (m.fundo === 'marmore') A.marmore(ctx, W, H, '#8c8c8c', r);
  if (m.fundo === 'facetas') A.facetas(ctx, W, H, p.fundo, r);
  if (m.fundo === 'aquarela') A.manchas(ctx, W, H, [A.clareia(p.folhas[0], 0.4), A.clareia(p.flores[0], 0.5)], r, 6, 0.022);
  if (m.fundo === 'papel' || m.fundo === 'algodao') A.manchas(ctx, W, H, [A.escurece(p.fundo, 0.04)], r, 4, 0.02);
}
function retCurvo(ctx: Ctx, c: Caixa, raio: number) { ctx.beginPath(); ctx.roundRect(c.x, c.y, c.w, c.h, raio); }

function estrutura(ctx: Ctx, m: Modelo, W: number, H: number, r: A.Rng, desenhar: boolean): { area: Caixa; cartao?: Caixa; canto: Caixa } {
  const p = m.paleta; const mg = m.margem ?? 0;
  const sobra = Math.max(0, (H - W * 1.42) / 2); // tela cheia: ar extra em cima e embaixo
  if (m.areaFr) {
    const f = m.areaFr; const ax = W * Math.max(f.x0, 0.1), ay = H * Math.max(f.y0, 0.08);
    return { area: { x: ax, y: ay, w: W - 2 * ax, h: H * Math.min(f.y1, 0.92) - ay }, canto: { x: W * 0.05, y: H * 0.04, w: W * 0.9, h: H * 0.92 } };
  }
  if (m.estrutura === 'livre') {
    const tem = !!m.frente; const largo = H < W * 1.2; const ax = W * (0.14 + mg + (tem && largo ? 0.06 : 0)), ay = H * (tem ? (largo ? 0.15 : 0.13) : 0.09) + sobra * 0.3;
    return { area: { x: ax, y: ay, w: W - 2 * ax, h: H - 2 * ay }, canto: { x: W * 0.05, y: H * 0.04, w: W * 0.9, h: H * 0.92 } };
  }
  const ix = W * 0.09, iy = Math.max(W * 0.09, H * 0.065) + sobra * 0.2;
  const cartao = { x: ix, y: iy, w: W - 2 * ix, h: H - 2 * iy };
  if (m.estrutura === 'dupla') {
    const c1 = { x: W * 0.055, y: W * 0.055, w: W * 0.89, h: H - W * 0.11 };
    if (desenhar) {
      ctx.save(); ctx.strokeStyle = p.linha; ctx.lineWidth = W * 0.0035; ctx.strokeRect(c1.x, c1.y, c1.w, c1.h);
      ctx.lineWidth = W * 0.0012; ctx.strokeRect(c1.x + W * 0.012, c1.y + W * 0.012, c1.w - W * 0.024, c1.h - W * 0.024); ctx.restore();
    }
    const ax = W * (0.15 + mg), ay = H * 0.1 + sobra * 0.3;
    return { area: { x: ax, y: ay, w: W - 2 * ax, h: H - 2 * ay }, canto: { x: c1.x + W * 0.02, y: c1.y + W * 0.015, w: c1.w - W * 0.04, h: c1.h } };
  }
  if (desenhar) {
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.16)'; ctx.shadowBlur = W * 0.02; ctx.shadowOffsetY = W * 0.006; ctx.fillStyle = p.papel;
    if (m.estrutura === 'arco') { ctx.beginPath(); const rr = cartao.w / 2; ctx.moveTo(cartao.x, cartao.y + cartao.h); ctx.lineTo(cartao.x, cartao.y + rr); ctx.arc(cartao.x + rr, cartao.y + rr, rr, Math.PI, 0); ctx.lineTo(cartao.x + cartao.w, cartao.y + cartao.h); ctx.closePath(); ctx.fill(); }
    else if (m.estrutura === 'oval') { retCurvo(ctx, cartao, cartao.w * 0.22); ctx.fill(); }
    else if (m.estrutura === 'rasgado') { A.caminho(ctx, A.bordaRasgada(cartao.x, cartao.y, cartao.w, cartao.h, r, W * 0.0025)); ctx.fill(); }
    else { ctx.fillRect(cartao.x, cartao.y, cartao.w, cartao.h); }
    ctx.restore();
    if (m.estrutura === 'cartao' && A.contraste(p.linha, p.papel) > 1.15) { ctx.save(); ctx.strokeStyle = A.rgba(p.linha, 0.8); ctx.lineWidth = W * 0.0018; ctx.strokeRect(cartao.x + W * 0.015, cartao.y + W * 0.015, cartao.w - W * 0.03, cartao.h - W * 0.03); ctx.restore(); }
    if (m.estrutura === 'rasgado' || m.estrutura === 'cartao') A.grao(ctx, W, H, 0.05, 'cartao');
  }
  const px = cartao.w * (m.estrutura === 'oval' ? 0.11 : 0.08) + W * mg;
  const topo = m.estrutura === 'arco' ? cartao.w * 0.3 : cartao.h * (m.estrutura === 'oval' ? 0.08 : 0.06);
  return { cartao, area: { x: cartao.x + px, y: cartao.y + topo, w: cartao.w - 2 * px, h: cartao.h - topo - cartao.h * 0.06 }, canto: cartao };
}

// ---------- texto ----------
interface Estilo { letra: Letra; tam: number; cor: string; caixa: boolean; espaco: number; entre: number; italico?: boolean }
interface Bloco { papel: Papel; antes: number; altura: number; desenha: (ctx: Ctx, cx: number, y: number) => void }

const caixaAlta = (s: string) => s.toLocaleUpperCase('pt-BR');
function fonte(e: Estilo) { return css(e.italico ? { ...e.letra, italico: true } : e.letra, e.tam); }
function largura(ctx: Ctx, s: string, e: Estilo) {
  ctx.font = fonte(e); const t = e.caixa ? caixaAlta(s) : s;
  return ctx.measureText(t).width + Math.max(0, [...t].length - 1) * e.espaco * e.tam;
}
function escreve(ctx: Ctx, s: string, cx: number, y: number, e: Estilo, alinha: 'center' | 'left' | 'right' = 'center') {
  ctx.font = fonte(e); ctx.fillStyle = e.cor; ctx.textBaseline = 'alphabetic';
  const t = e.caixa ? caixaAlta(s) : s;
  if (!e.espaco) { ctx.textAlign = alinha; ctx.fillText(t, cx, y); return; }
  const w = largura(ctx, s, e); let x = alinha === 'center' ? cx - w / 2 : alinha === 'right' ? cx - w : cx;
  ctx.textAlign = 'left';
  for (const ch of t) { ctx.fillText(ch, x, y); x += ctx.measureText(ch).width + e.espaco * e.tam; }
}
/** Quebra em linhas só nos espaços (nunca no meio da palavra). Respeita as quebras que a pessoa digitou. */
function quebra(ctx: Ctx, s: string, e: Estilo, max: number): string[] {
  const linhas: string[] = [];
  for (const par of s.split(/\n/)) {
    const pal = par.split(/\s+/).filter(Boolean); let atual = '';
    for (const p of pal) { const t = atual ? atual + ' ' + p : p; if (!atual || largura(ctx, t, e) <= max) atual = t; else { linhas.push(atual); atual = p; } }
    if (atual) linhas.push(atual);
  }
  return linhas;
}
/** Bloco de linhas centralizadas; se uma palavra sozinha passa da largura, a letra do bloco diminui. */
function blocoTexto(ctx: Ctx, papel: Papel, antes: number, s: string, e0: Estilo, max: number): Bloco {
  let e = e0; let linhas = quebra(ctx, s, e, max);
  const maior = Math.max(...linhas.map(l => largura(ctx, l, e)));
  if (maior > max) { e = { ...e, tam: e.tam * max / maior }; linhas = quebra(ctx, s, e, max); }
  const lh = e.tam * e.entre;
  return { papel, antes, altura: lh * linhas.length, desenha: (c, cx, y) => linhas.forEach((l, i) => escreve(c, l, cx, y + lh * i + e.tam * 0.8 + (lh - e.tam) / 2, e)) };
}

function linhaDivisor(ctx: Ctx, cx: number, y: number, w: number, cor: string, t: number) {
  ctx.save(); ctx.strokeStyle = cor; ctx.lineWidth = Math.max(1, t * 0.06);
  ctx.beginPath(); ctx.moveTo(cx - w / 2, y); ctx.lineTo(cx - t * 0.5, y); ctx.moveTo(cx + t * 0.5, y); ctx.lineTo(cx + w / 2, y); ctx.stroke();
  ctx.fillStyle = cor; ctx.beginPath(); ctx.moveTo(cx, y - t * 0.3); ctx.lineTo(cx + t * 0.3, y); ctx.lineTo(cx, y + t * 0.3); ctx.lineTo(cx - t * 0.3, y); ctx.closePath(); ctx.fill(); ctx.restore();
}

function montaBlocos(ctx: Ctx, tipo: TipoConvite, v: Valores, aj: Ajustes, m: Modelo, p: Paleta, area: Caixa, k: number, r: A.Rng, bsdNoFluxo: boolean): Bloco[] {
  const u = area.w / 30 * k; const Aw = area.w;
  const lt = letraTexto(aj.letraTexto ?? m.letraTexto), ld = letraDestaque(aj.letraDestaque ?? m.letraDestaque);
  const caps = !!m.caixaAlta || !!lt.caixaAlta; const escT = lt.escala ?? 1, escD = ld.escala ?? 1;
  const base = (tam: number, o: Partial<Estilo> = {}): Estilo => ({ letra: lt, tam: tam * escT, cor: p.tinta, caixa: caps, espaco: caps ? 0.14 : 0.02, entre: 1.45, ...o });
  const dest = (tam: number, o: Partial<Estilo> = {}): Estilo => ({ letra: ld, tam: tam * escD, cor: p.destaque, caixa: !!ld.caixaAlta, espaco: ld.espaco ?? 0, entre: ld.caixaAlta ? 1.25 : 1.15, ...o });
  const scriptD = ld.grupo === 'caligrafia' || ld.grupo === 'manuscrita';
  const blocos: Bloco[] = []; let infos = 0;
  const val = (campo?: string) => (campo ? (v[campo] ?? '') : '').trim();

  for (const L of tipo.linhas) {
    const s = L.texto ? L.texto(v).trim() : val(L.campo);
    switch (L.papel) {
      case 'bsd': {
        if (aj.bsd === false || !bsdNoFluxo) break;
        const fam = hebraicaPara(lt); const t = u * 0.85;
        blocos.push({ papel: 'bsd', antes: 0, altura: t * 1.2, desenha: (c, cx, y) => { c.save(); c.font = `400 ${t}px "${fam}"`; c.fillStyle = p.tinta; c.textAlign = 'center'; c.direction = 'rtl'; c.fillText(BSD, cx, y + t); c.restore(); } });
        break;
      }
      case 'monograma': {
        const est = monogramaPorId(aj.monograma ?? (tipo.monograma ? m.monograma : 'nenhum'));
        if (est.id === 'nenhum') break;
        const ini = (aj.iniciais?.trim() ? [...aj.iniciais.replace(/[^\p{L}]/gu, '')].slice(0, 2) : tipo.iniciais(v)).filter(Boolean);
        if (!ini.length) break;
        const t = u * 5.2; const rr = A.semente('mono' + m.id);
        blocos.push({ papel: 'monograma', antes: 0.5 * u, altura: t, desenha: (c, cx, y) => est.desenha(c, cx, y + t / 2, t, ini, p, rr) });
        break;
      }
      case 'colunas': {
        const a = val(L.campo), b = val(L.campo2); if (!a && !b) break;
        const e = base(u * 0.8, { espaco: caps ? 0.1 : 0.02, entre: 1.35 });
        if (!a || !b) { blocos.push(blocoTexto(ctx, 'colunas', 1.0 * u, a || b, e, Aw * 0.9)); break; }
        const colW = Aw * 0.46; const wmax = Math.max(largura(ctx, a, e), largura(ctx, b, e));
        if (wmax > colW && colW / wmax >= 0.72) e.tam *= colW / wmax;
        const la = quebra(ctx, a, e, colW), lb = quebra(ctx, b, e, colW);
        if (Math.max(la.length, lb.length) > 2) { blocos.push(blocoTexto(ctx, 'colunas', 1.0 * u, a, e, Aw * 0.9)); blocos.push(blocoTexto(ctx, 'colunas', 0.5 * u, b, e, Aw * 0.9)); break; }
        const n = Math.max(la.length, lb.length); const lh = e.tam * e.entre;
        blocos.push({ papel: 'colunas', antes: 0.8 * u, altura: lh * n, desenha: (c, cx, y) => {
          const off = (lh * n - lh * la.length) / 2, offb = (lh * n - lh * lb.length) / 2;
          la.forEach((l, i) => escreve(c, l, cx - Aw * 0.25, y + off + lh * i + e.tam * 0.8 + (lh - e.tam) / 2, e));
          lb.forEach((l, i) => escreve(c, l, cx + Aw * 0.25, y + offb + lh * i + e.tam * 0.8 + (lh - e.tam) / 2, e));
          c.save(); c.strokeStyle = A.rgba(p.linha, 0.8); c.lineWidth = Math.max(1, u * 0.05); c.beginPath(); c.moveTo(cx, y + lh * 0.15); c.lineTo(cx, y + lh * n - lh * 0.15); c.stroke(); c.restore();
        } });
        break;
      }
      case 'convidam': if (s) blocos.push(blocoTexto(ctx, 'convidam', 1.0 * u, s, base(u * 0.84, { caixa: caps, espaco: caps ? 0.16 : 0.03 }), Aw * 0.92)); break;
      case 'frase': if (s) blocos.push(blocoTexto(ctx, 'frase', 0.7 * u, s, base(u * 0.95, { caixa: false, espaco: 0.01, entre: 1.45 }), Aw * 0.86)); break;
      case 'titulo': if (s) blocos.push(blocoTexto(ctx, 'titulo', 1.2 * u, s, base(u * 1.45, { cor: p.destaque, caixa: true, espaco: 0.2 }), Aw)); break;
      case 'destaque': case 'destaque2': {
        if (!s) break;
        const tam = (L.papel === 'destaque' ? 4.6 : 2.7) * u; const e = dest(tam);
        // nomes compridos: o "&" vai para uma linha própria, menor
        const partes = s.split(/\s+(&|e)\s+/); const w1 = largura(ctx, s, e);
        if (w1 > Aw * 0.98 && (Aw * 0.98 / w1 >= 0.7 || partes.length !== 3)) {
          // cabe numa linha só diminuindo um pouco: prefere assim
          const e1 = { ...e, tam: e.tam * Math.max(0.7, Aw * 0.98 / w1) };
          blocos.push(blocoTexto(ctx, L.papel, (L.papel === 'destaque' ? 1.1 : 0.1) * u, s, e1, Aw));
        } else if (L.papel === 'destaque' && partes.length === 3 && w1 > Aw * 0.98) {
          const [x1, con, x2] = partes; const ec = { ...e, tam: e.tam * 0.55 };
          const b1 = blocoTexto(ctx, 'destaque', 0, x1, e, Aw), b2 = blocoTexto(ctx, 'destaque', 0, x2, e, Aw); const hc = ec.tam * 1.0;
          blocos.push({ papel: 'destaque', antes: 1.1 * u, altura: b1.altura + hc + b2.altura, desenha: (c, cx, y) => { b1.desenha(c, cx, y); escreve(c, con, cx, y + b1.altura + hc * 0.78, ec); b2.desenha(c, cx, y + b1.altura + hc); } });
        } else blocos.push(blocoTexto(ctx, L.papel, (L.papel === 'destaque' ? 1.1 : 0.1) * u, s, e, Aw));
        break;
      }
      case 'data': {
        const est = aj.data ?? m.data;
        if (L.campo) { if (s) blocos.push(blocoTexto(ctx, 'data', 1.2 * u, s, base(u * 1.0, { espaco: caps ? 0.12 : 0.02 }), Aw)); break; }
        const d = partesData(v.data); const h = horaBonita(v.hora ?? '');
        if (!d) { if (h) blocos.push(blocoTexto(ctx, 'data', 1.2 * u, h, base(u * 1.0), Aw)); break; }
        const dd = String(d.dia).padStart(2, '0'), mm = String(d.mes).padStart(2, '0');
        if (est === 'barras') {
          const s2 = [`${dd}.${mm}`, d.semana, h].filter(Boolean).join('  |  ');
          blocos.push(blocoTexto(ctx, 'data', 1.3 * u, s2, base(u * 0.9, { espaco: caps ? 0.14 : 0.04, cor: p.tinta, letra: { ...lt, peso: lt.peso === 300 ? 400 : (lt.peso ?? 400) + (lt.grupo === 'moderna' ? 100 : 0) } }), Aw));
        } else if (est === 'extenso') {
          const sem = d.semana.charAt(0).toUpperCase() + d.semana.slice(1);
          blocos.push(blocoTexto(ctx, 'data', 1.3 * u, `${sem}, ${d.dia} de ${d.nomeMes} de ${d.ano}${h ? `\nàs ${h}` : ''}`, base(u * 1.05, { espaco: caps ? 0.1 : 0.02 }), Aw));
        } else if (est === 'grande') {
          const e = base(u * 2.3, { cor: p.destaque, caixa: false, espaco: 0.1, letra: { ...lt, peso: 500 } });
          blocos.push(blocoTexto(ctx, 'data', 1.4 * u, `${d.dia}/${d.mes}${h ? `  -  ${h.replace('h', ':').replace(/:$/, ':00')}` : ''}`, e, Aw));
        } else {
          const lado = base(u * 0.95, { caixa: true, espaco: 0.18 }); const num = scriptD ? dest(u * 3.4, { caixa: false, espaco: 0 }) : base(u * 3.0, { cor: p.destaque, caixa: false, espaco: 0 });
          const wl = Aw * 0.28; const hh = num.tam * 1.1; const eh = base(u * 0.9, { caixa: caps, espaco: 0.1 });
          blocos.push({ papel: 'data', antes: 1.3 * u, altura: hh + (h ? eh.tam * 2 : 0), desenha: (c, cx, y) => {
            const meio = y + hh * 0.55;
            for (const [s3, x] of [[d.semana, cx - Aw * 0.29], [d.nomeMes, cx + Aw * 0.29]] as Array<[string, number]>) {
              const e = largura(c, s3, lado) > wl ? { ...lado, tam: lado.tam * wl / largura(c, s3, lado) } : lado;
              escreve(c, s3, x, meio + e.tam * 0.35, e);
              c.save(); c.strokeStyle = A.rgba(p.linha, 0.9); c.lineWidth = Math.max(1, u * 0.05); for (const dy of [-1, 1]) { c.beginPath(); c.moveTo(x - wl / 2, meio + dy * lado.tam * 0.95); c.lineTo(x + wl / 2, meio + dy * lado.tam * 0.95); c.stroke(); } c.restore();
            }
            escreve(c, String(d.dia), cx, meio + num.tam * 0.35, num);
            if (h) escreve(c, h, cx, y + hh + eh.tam * 1.4, eh);
          } });
        }
        break;
      }
      case 'info': if (s) { blocos.push(blocoTexto(ctx, 'info', (infos ? 0.35 : 1.2) * u, s, base(u * 0.86, { espaco: caps ? 0.1 : 0.02 }), Aw)); infos++; } break;
      case 'detalhe': if (s) blocos.push(blocoTexto(ctx, 'detalhe', 0.9 * u, s, base(u * 0.74, { cor: p.suave, espaco: caps ? 0.1 : 0.02, italico: !caps && lt.grupo === 'classica' }), Aw * 0.9)); break;
      case 'mensagem': if (s) blocos.push(blocoTexto(ctx, 'mensagem', 0.9 * u, s, scriptD ? dest(u * 1.9, { cor: p.tinta, entre: 1.35 }) : base(u * 1.35, { caixa: false, espaco: 0.01, entre: 1.5 }), Aw * 0.95)); break;
      case 'assinatura': if (s) blocos.push(blocoTexto(ctx, 'assinatura', 1.1 * u, s, base(u * 1.0, { cor: p.destaque, caixa: true, espaco: 0.16 }), Aw)); break;
      case 'divisor': blocos.push({ papel: 'divisor', antes: 1.0 * u, altura: u * 0.8, desenha: (c, cx, y) => linhaDivisor(c, cx, y + u * 0.4, Aw * 0.28, A.rgba(p.linha, 0.9), u * 0.45) }); break;
    }
  }
  // divisor sem nada depois não faz sentido
  while (blocos.length && blocos[blocos.length - 1].papel === 'divisor') blocos.pop();
  return blocos;
}

/** Valores com os exemplos no lugar dos campos vazios (só para a prévia), e os textos padrão. */
export function valoresPara(tipo: TipoConvite, v: Valores, completar: boolean): Valores {
  const o: Valores = {};
  for (const c of tipo.campos) { const x = (v[c.id] ?? '').trim(); o[c.id] = x || (completar || (c.padrao && v[c.id] === undefined) ? c.exemplo : ''); }
  return o;
}

export function desenhaConvite(ctx: Ctx, pedido: Pedido, escala = 1) {
  const tipo = tipoPorId(pedido.tipo); const aj = pedido.ajustes; const m0 = modeloPorId(aj.modelo);
  const f = formatoPorId(aj.formato); const { W, H } = f;
  const p = paletaFinal(m0, aj.cor); const m: Modelo = { ...m0, paleta: p };
  const v = valoresPara(tipo, pedido.valores, !!pedido.completar);
  ctx.save(); ctx.scale(escala, escala);
  const r = A.semente(m.id + f.id);
  // as cores dos enfeites continuam as do modelo; só as letras mudam de cor
  const mArte: Modelo = { ...m, paleta: { ...m0.paleta, papel: p.papel } };
  desenhaFundo(ctx, mArte, W, H, r);
  const pre = estrutura(ctx, mArte, W, H, r, false);
  const cena: Cena = { W, H, p: mArte.paleta, r, area: pre.area, cartao: pre.cartao };
  m.atras?.(ctx, cena);
  const est = estrutura(ctx, mArte, W, H, r, true); const canto = est.canto;
  const area = { ...est.area, h: est.area.h - H * (m.rodape ?? 0) };
  m.frente?.(ctx, { ...cena, r: A.semente(m.id + 'frente') });
  if (m.fundo === 'papel' || m.fundo === 'algodao' || m.fundo === 'aquarela') A.grao(ctx, W, H, m.fundo === 'algodao' ? 0.09 : 0.06);

  // בס״ד: no canto de cima à direita quando há cartão ou moldura; no alto do texto quando é livre
  const bsdNoFluxo = m.estrutura === 'livre';
  if (aj.bsd !== false && !bsdNoFluxo) {
    const lt = letraTexto(aj.letraTexto ?? m.letraTexto); const t = W * 0.024;
    ctx.save(); ctx.font = `400 ${t}px "${hebraicaPara(lt)}"`; ctx.fillStyle = p.tinta; ctx.textAlign = 'right'; ctx.direction = 'rtl';
    // com direction rtl, textAlign 'right' alinha pelo início da linha (lado direito)
    ctx.fillText(BSD, canto.x + canto.w - W * 0.035, canto.y + W * 0.05); ctx.restore();
  }

  // encaixe: começa um pouco maior e diminui até caber; depois espalha o espaço que sobrar
  let k = 1.75, blocos: Bloco[] = [], total = 0;
  for (let i = 0; i < 30; i++) {
    blocos = montaBlocos(ctx, tipo, v, aj, m, p, area, k, A.semente('t'), bsdNoFluxo);
    total = blocos.reduce((a, b, j) => a + b.altura + (j ? b.antes : 0), 0);
    if (total <= area.h * 0.84 || k < 0.4) break;
    k *= 0.96;
  }
  const gaps = blocos.slice(1).reduce((a, b) => a + b.antes, 0);
  const folga = area.h * 0.9 - total; const fator = gaps > 0 ? Math.min(1.9, 1 + Math.max(0, folga * 0.6) / gaps) : 1;
  const totalFinal = total + gaps * (fator - 1);
  let y = area.y + (area.h - totalFinal) / 2; const cx = area.x + area.w / 2;
  blocos.forEach((b, j) => { if (j) y += b.antes * fator; b.desenha(ctx, cx, y); y += b.altura; });
  ctx.restore();
  return { W, H };
}

/** Todas as letras que um pedido usa (para baixar antes de desenhar). */
export function letrasDoPedido(aj: Ajustes): { letras: Letra[]; hebraico: string[]; extras: string[] } {
  const m = modeloPorId(aj.modelo); const lt = letraTexto(aj.letraTexto ?? m.letraTexto);
  const mono = monogramaPorId(aj.monograma ?? m.monograma);
  return { letras: [lt, { ...lt, peso: 500 }, letraDestaque(aj.letraDestaque ?? m.letraDestaque)], hebraico: [hebraicaPara(lt)], extras: mono.letra ? [mono.letra] : [] };
}
export { MODELOS };
