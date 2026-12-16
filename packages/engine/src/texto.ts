// Shaping (HarfBuzz) e diagramação de blocos de texto.
// Regras do Plano 360º: quebra só no espaço (U+0020), nunca hifeniza, nunca
// parte palavra (as ligadas por maqaf ou hífen também não). "\n" dentro de um
// parágrafo é quebra forçada, como no original.
import * as hb from 'harfbuzzjs';

export const MM = 72 / 25.4;

export interface GlifoPos { g: number; cl: number; x: number; y: number } // x, y em "em"
export interface Forma { glyphs: GlifoPos[]; w: number }

export class Fonte {
  readonly bytes: Uint8Array;
  readonly nome: string;
  readonly upem: number;
  readonly ascender: number;
  readonly descender: number;
  readonly font: hb.Font;
  private cache = new Map<string, Forma>();

  constructor(bytes: Uint8Array, nome: string) {
    // cópia própria: o harfbuzzjs lê o buffer inteiro
    this.bytes = new Uint8Array(bytes).slice();
    this.nome = nome;
    const face = new hb.Face(new hb.Blob(this.bytes));
    this.font = new hb.Font(face);
    this.upem = face.upem;
    this.font.setScale(this.upem, this.upem);
    const ext = this.font.hExtents();
    this.ascender = ext.ascender / this.upem;
    this.descender = ext.descender / this.upem;
  }

  shape(texto: string, rtl: boolean): Forma {
    const k = (rtl ? 'R' : 'L') + texto;
    const c = this.cache.get(k);
    if (c) return c;
    const buf = new hb.Buffer();
    buf.addText(texto);
    buf.setDirection(rtl ? hb.Direction.RTL : hb.Direction.LTR);
    buf.setScript(rtl ? 'Hebr' : 'Latn');
    buf.setLanguage(rtl ? 'he' : 'pt');
    hb.shape(this.font, buf);
    const infos = buf.getGlyphInfos();
    const pos = buf.getGlyphPositions();
    let w = 0;
    const glyphs = infos.map((g, i) => {
      const p = pos[i];
      const o = { g: g.codepoint, cl: g.cluster, x: (w + p.xOffset) / this.upem, y: p.yOffset / this.upem };
      w += p.xAdvance;
      return o;
    });
    const r = { glyphs, w: w / this.upem };
    this.cache.set(k, r);
    return r;
  }

  /** Caracteres do texto que a fonte não desenha. */
  semGlifo(texto: string): string[] {
    return [...new Set([...texto].filter(ch => !/\s/.test(ch) && !this.font.nominalGlyph(ch.codePointAt(0)!)))];
  }
}

export const ehHebraico = (s: string) => /[֐-׿]/.test(s);

export interface Palavra { t: string; s: Forma }
export interface Linha {
  y: number; // distância da linha de base até o topo da caixa (pt)
  sz: number;
  f: Fonte;
  palavras: Palavra[];
  larguraNat: number;
  esp: number;
  alinhamento: 'justify' | 'center' | 'left' | 'right';
  rtl: boolean;
  titulo?: boolean;
}
export interface Bloco { linhas: Linha[]; altura: number; largaDemais: boolean }

export interface OpcoesBloco {
  titulo?: string | null;
  paras: string[];
  fonte: Fonte;
  fonteTitulo: Fonte;
  size: number;
  tituloSize: number;
  w: number;
  rtl: boolean;
  leading: number;     // múltiplo do corpo
  paraGap: number;     // múltiplo do corpo entre parágrafos
  alinhamento?: 'justify' | 'center' | 'left' | 'right';
  /** Linha menor logo abaixo do título (ex.: TRADUÇÃO). */
  subtitulo?: string | null;
  subtituloSize?: number;
  /** Espaço depois do título, em múltiplos do corpo (padrão 0,6). */
  depoisTitulo?: number;
}

const palavras = (p: string) => p.split(' ').filter(w => w.length > 0);

export function diagrama(o: OpcoesBloco): Bloco {
  const linhas: Linha[] = [];
  let y = 0;
  const add = (texto: string, f: Fonte, sz: number, alinh: Linha['alinhamento'], lead: number, rtl = o.rtl, titulo = false) => {
    const ws = palavras(texto).map(t => ({ t, s: f.shape(t, rtl) }));
    const esp = f.shape(' ', rtl).w * sz;
    let atual: Palavra[] = [];
    let larg = 0;
    const fecha = (ultima: boolean) => {
      if (!atual.length) return;
      y += lead;
      linhas.push({ y, sz, f, palavras: atual, larguraNat: larg, esp, alinhamento: ultima && alinh === 'justify' ? 'center' : alinh, rtl, titulo });
      atual = []; larg = 0;
    };
    for (const p of ws) {
      const pw = p.s.w * sz;
      const novo = atual.length ? larg + esp + pw : pw;
      if (novo > o.w + 1e-6 && atual.length) { fecha(false); atual = [p]; larg = pw; }
      else { atual.push(p); larg = novo; }
    }
    fecha(true);
  };
  if (o.titulo) {
    // um título sem letras hebraicas (ex.: "TEHILIM 6" na versão em hebraico) é escrito da esquerda para a direita
    for (const t of o.titulo.split('\n')) add(t, o.fonteTitulo, o.tituloSize, 'center', o.tituloSize * 1.2, o.rtl && ehHebraico(t), true);
    if (o.subtitulo) { const ss = o.subtituloSize ?? o.tituloSize * 0.7; add(o.subtitulo, o.fonteTitulo, ss, 'center', ss * 1.5, o.rtl && ehHebraico(o.subtitulo), true); }
    y += o.size * (o.depoisTitulo ?? 0.6);
  }
  o.paras.forEach((p, i) => {
    if (i > 0) y += o.paraGap * o.size;
    for (const trecho of p.split('\n')) add(trecho, o.fonte, o.size, o.alinhamento ?? 'justify', o.size * o.leading);
  });
  const ult = linhas.at(-1);
  const altura = y + (ult ? -ult.f.descender * ult.sz : 0);
  const largaDemais = linhas.some(l => l.palavras.length === 1 && l.larguraNat > o.w + 1e-6);
  return { linhas, altura, largaDemais };
}

export interface Encaixe extends Bloco { size: number; cabe: boolean }

/** Maior corpo, com passo de 0,1 pt, entre `inicio` e `piso`, que cabe em w × h. */
export function encaixa(o: Omit<OpcoesBloco, 'size'>, inicio: number, piso: number, h: number): Encaixe {
  const pisoT = Math.round(piso * 10);
  let d: Bloco | undefined;
  for (let t = Math.round(inicio * 10); t >= pisoT; t--) {
    d = diagrama({ ...o, size: t / 10 });
    if (d.altura <= h && !d.largaDemais) return { ...d, size: t / 10, cabe: true };
  }
  return { ...(d ?? diagrama({ ...o, size: piso })), size: piso, cabe: false };
}
