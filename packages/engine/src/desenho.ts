// Escrita de baixo nível no PDF: texto (glifo a glifo, com /ActualText por
// palavra), linhas, retângulos e ornamentos geométricos.
import { PDFName, PDFHexString, PDFOperator, PDFNumber, type PDFPage, type PDFContext } from 'pdf-lib';
import type { Bloco, Fonte } from './texto.ts';
import type { RGB } from './temas.ts';

type Op = PDFOperator;
const n = (v: number) => PDFNumber.of(+v.toFixed(3));

export class Pincel {
  private ops: Op[] = [];
  private page: PDFPage;
  private ctx: PDFContext;
  private chaves: Map<Fonte, PDFName>;
  constructor(page: PDFPage, ctx: PDFContext, chaves: Map<Fonte, PDFName>) { this.page = page; this.ctx = ctx; this.chaves = chaves; }
  private op(nome: string, ...args: any[]) { this.ops.push(PDFOperator.of(nome as any, args)); }

  /** Operador de caminho cru (m, l, c, h, f, S, q, Q, cm, w, J, j…), para os desenhos das molduras. */
  bruto(nome: string, ...v: number[]) { this.op(nome, ...v.map(n)); }
  cor(c: RGB) { this.op('rg', n(c[0]), n(c[1]), n(c[2])); this.op('RG', n(c[0]), n(c[1]), n(c[2])); }
  /** Cor de registro (100% nas 4 chapas) para marcas de corte e dobra. */
  registro() { this.op('k', n(1), n(1), n(1), n(1)); this.op('K', n(1), n(1), n(1), n(1)); }

  retangulo(x: number, y: number, w: number, h: number, preenche: boolean, espessura = 0.4) {
    this.op('w', n(espessura));
    this.op('re', n(x), n(y), n(w), n(h));
    this.op(preenche ? 'f' : 'S');
  }
  linha(x1: number, y1: number, x2: number, y2: number, espessura = 0.25) {
    this.op('w', n(espessura));
    this.op('m', n(x1), n(y1));
    this.op('l', n(x2), n(y2));
    this.op('S');
  }
  /** Losango preenchido centrado em (cx, cy). */
  losango(cx: number, cy: number, r: number) {
    this.op('m', n(cx), n(cy + r)); this.op('l', n(cx + r), n(cy)); this.op('l', n(cx), n(cy - r)); this.op('l', n(cx - r), n(cy)); this.op('h'); this.op('f');
  }
  circulo(cx: number, cy: number, r: number, preenche = true) {
    const k = 0.5523 * r;
    this.op('m', n(cx + r), n(cy));
    this.op('c', n(cx + r), n(cy + k), n(cx + k), n(cy + r), n(cx), n(cy + r));
    this.op('c', n(cx - k), n(cy + r), n(cx - r), n(cy + k), n(cx - r), n(cy));
    this.op('c', n(cx - r), n(cy - k), n(cx - k), n(cy - r), n(cx), n(cy - r));
    this.op('c', n(cx + k), n(cy - r), n(cx + r), n(cy - k), n(cx + r), n(cy));
    this.op(preenche ? 'f' : 'S');
  }
  /** Ornamento horizontal centrado em (cx, cy), com largura total w. */
  ornamento(tipo: 'losango' | 'ramo' | 'pontos', cx: number, cy: number, w: number) {
    if (tipo === 'losango') {
      this.linha(cx - w / 2, cy, cx - 3, cy, 0.4); this.linha(cx + 3, cy, cx + w / 2, cy, 0.4); this.losango(cx, cy, 1.8);
    } else if (tipo === 'pontos') {
      for (const d of [-6, 0, 6]) this.circulo(cx + d, cy, d === 0 ? 1.3 : 0.8);
    } else {
      // ramo: haste com folhas em elipse alternadas
      this.linha(cx - w / 2, cy, cx + w / 2, cy, 0.35);
      const passos = 4;
      for (let i = 1; i <= passos; i++) {
        for (const lado of [-1, 1]) {
          const x = cx + lado * (i * w / 2 / (passos + 1));
          const s = i % 2 ? 1 : -1;
          this.op('m', n(x), n(cy));
          this.op('c', n(x - lado * 1.2), n(cy + s * 2.2), n(x - lado * 3.2), n(cy + s * 2.2), n(x - lado * 3.6), n(cy + s * 0.6));
          this.op('c', n(x - lado * 2.4), n(cy + s * 0.9), n(x - lado * 1), n(cy + s * 0.6), n(x), n(cy));
          this.op('f');
        }
      }
      this.circulo(cx, cy, 1.1);
    }
  }

  /** Desenha um bloco diagramado. (x0, yTopo) = canto superior esquerdo da caixa. */
  texto(d: Bloco, x0: number, yTopo: number, w: number, _rtl?: boolean, cores?: { titulo: RGB; texto: RGB }) {
    let corAtual: boolean | null = null;
    for (const l of d.linhas) {
      if (cores && corAtual !== !!l.titulo) { corAtual = !!l.titulo; this.cor(l.titulo ? cores.titulo : cores.texto); }
      const rtl = l.rtl;
      const key = this.chaves.get(l.f);
      if (!key) throw new Error(`fonte não registrada: ${l.f.nome}`);
      const qtd = l.palavras.length;
      const justif = l.alinhamento === 'justify' && qtd > 1;
      const gap = justif ? l.esp + (w - l.larguraNat) / (qtd - 1) : l.esp;
      const total = justif ? w : l.larguraNat;
      const inicio = justif ? 0
        : l.alinhamento === 'center' ? (w - l.larguraNat) / 2
        : l.alinhamento === 'right' || (rtl && l.alinhamento !== 'left') ? w - l.larguraNat : 0;
      const base = yTopo - l.y;
      const xs: number[] = [];
      if (rtl) { let dir = inicio + total; for (const p of l.palavras) { const pw = p.s.w * l.sz; xs.push(dir - pw); dir -= pw + gap; } }
      else { let c = inicio; for (const p of l.palavras) { xs.push(c); c += p.s.w * l.sz + gap; } }
      l.palavras.forEach((p, i) => {
        const txt = p.t + (i < qtd - 1 ? ' ' : '');
        this.op('BDC', PDFName.of('Span'), this.ctx.obj({ ActualText: PDFHexString.fromText(txt) }));
        this.op('BT');
        this.op('Tf', key, n(l.sz));
        for (const g of p.s.glyphs) {
          if (g.g === 0) throw new Error(`A fonte ${l.f.nome} não tem glifo para «${p.t}»`);
          this.op('Tm', n(1), n(0), n(0), n(1), n(x0 + xs[i] + g.x * l.sz), n(base + g.y * l.sz));
          this.op('Tj', PDFHexString.of(g.g.toString(16).padStart(4, '0')));
        }
        this.op('ET');
        this.op('EMC');
      });
    }
  }

  salva(q = true) {
    if (!this.ops.length) return;
    // Em blocos: um texto desenhado letra por letra gera dezenas de milhares de operadores,
    // e passar todos de uma vez como argumentos estoura a pilha em alguns navegadores.
    const todos = q ? [PDFOperator.of('q' as any), ...this.ops, PDFOperator.of('Q' as any)] : this.ops;
    for (let i = 0; i < todos.length; i += 2000) this.page.pushOperators(...todos.slice(i, i + 2000));
    this.ops = [];
  }
}
