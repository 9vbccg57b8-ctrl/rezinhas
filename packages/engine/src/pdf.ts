// C3–C5 — Gera o PDF da sanfona para a gráfica: 2 páginas (frente e verso),
// sangria de 3 mm, marcas de corte nos cantos e marcas de dobra no topo e na
// base de cada vinco, fora da área final. Roda igual no Node e no navegador.
import { PDFDocument, pushGraphicsState, popGraphicsState, rectangle, clip, endPath, type PDFName, type PDFImage, type PDFPage } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import qrcode from 'qrcode-generator';
import { Fonte, MM, diagrama, ehHebraico, type Bloco } from './texto.ts';
import { Pincel } from './desenho.ts';
import { impoe, impoeLivreto, impoeCartao, type Face, type Imposicao, type Montagem } from './imposicao.ts';
import { formato, medidas, type Formato, type Medidas } from './formatos.ts';
import { tema as getTema, hex, type Tema, type RGB } from './temas.ts';
import { moldura as getMoldura, coresDe, areaMoldura, desenhaMoldura } from './molduras.ts';

export const MARCAS_MM = 9;            // espaço para as marcas fora da sangria
export const PISO_PT = 6.0;
// Espaçamentos, do mais leve ao do kit. alvo: menor corpo aceitável para ficar nesse nível.
// Entrelinha aberta (como nos livretos feitos à mão: hebraico ~1,6, português ~1,5) e pouco espaço extra entre parágrafos.
const NIVEIS = [
  { leadHe: 1.62, lead: 1.52, gap: 0.35, margem: 1.5, alinhamento: 'center' as const, alvo: 7.4 },
  { leadHe: 1.52, lead: 1.42, gap: 0.3, margem: 0.75, alinhamento: 'center' as const, alvo: 6.8 },
  { leadHe: 1.42, lead: 1.3, gap: 0.25, margem: 0, alinhamento: 'center' as const, alvo: 0 },
];
export const ALERTA_PT = 6.5;
// Tamanho máximo do corpo: textos curtos crescem até aqui; os longos diminuem até caber (nunca abaixo do PISO).
const INICIO_PT: Record<string, number> = { he: 15, pt: 10.5, es: 10.5, en: 10.5 };

export interface VersaoCatalogo { idioma: string; titulo: string; paragrafos: string[]; sha256: string; status: string }
export interface RezaCatalogo { id: string; versoes: VersaoCatalogo[] }

export interface Projeto {
  rezas: string[];
  idiomas: string[];                // [frente, verso]; 1 ou 2
  montagem: Montagem;
  formato: string;
  tema: string;
  produto?: 'sanfona' | 'livreto' | 'cartao';   // padrão: o do formato
  cores?: { texto?: string; destaque?: string; fundo?: string | null };
  /** Troca fontes do tema (nomes em Recursos.fontes), ex.: no estilo do convite. */
  fontes?: Partial<Tema['fontes']>;
  capa: {
    evento: string;
    nomes: string;
    data: string;
    dataHebraica?: string;
    frase?: string;
    monograma: { tipo: 'iniciais'; texto: string } | { tipo: 'imagem'; png: Uint8Array };
    /** Nome recortado do convite (PNG transparente), no lugar do nome digitado na capa. */
    imagemNome?: Uint8Array;
  };
  qr?: { url: string; legenda?: string };
  /** Moldura pronta do catálogo (molduras.ts). Desliga a moldura e o ornamento do tema; as cores vêm dela. */
  moldura?: string;
  /** Imagem de fundo ou moldura da pessoa. 'painel': repete em cada painel; 'inteira': uma imagem em toda a sanfona aberta. */
  imagemFundo?: {
    bytes: Uint8Array; tipo: 'png' | 'jpg'; modo: 'painel' | 'inteira' | 'convite'; // 'convite': já vem do tamanho do painel (com sangria)
    /** Base feita de um convite: a área livre de desenho (frações do painel) onde o texto vai. Desliga a moldura e o ornamento do tema. */
    areaTexto?: { x0: number; y0: number; x1: number; y1: number };
  };
}

export const DPI_MINIMO = 200;
/** Fonte usada no hebraico com te'amim quando a do tema não tem esses sinais (Liberation Serif 2.1, SIL OFL 1.1). */
export const FONTE_TEAMIM = 'Liberation Serif';

/** Desenha a imagem cobrindo o retângulo (corta o que sobra, sem deformar). Devolve a resolução efetiva em dpi. */
function cobre(page: PDFPage, img: PDFImage, x: number, y: number, w: number, h: number, corte = { x, w }): number {
  const esc = Math.max(w / img.width, h / img.height);
  const iw = img.width * esc, ih = img.height * esc;
  page.pushOperators(pushGraphicsState(), rectangle(corte.x, y, corte.w, h), clip(), endPath());
  page.drawImage(img, { x: x + (w - iw) / 2, y: y + (h - ih) / 2, width: iw, height: ih });
  page.pushOperators(popGraphicsState());
  return img.width / (iw / 72);
}

export interface Recursos {
  catalogo: Record<string, RezaCatalogo>;
  fontes: Record<string, Uint8Array>;   // nome → bytes; precisa de 'hebraico' e das fontes do tema
}

export interface FaceGerada {
  lado: 'frente' | 'verso'; pos: number; face: Face;
  size?: number; cabe?: boolean; alerta?: boolean;
  esperado?: string;                    // texto do catálogo, para a verificação
  /** Título como foi mostrado, por texto da página (null = não mostrado); a verificação confere com ele. Só muda no estilo do convite. */
  titulos?: Array<string | null>;
}

export interface Resultado {
  bytes: Uint8Array;
  imp: Imposicao;
  formato: Formato;
  medidas: Medidas;
  faces: FaceGerada[];
  paginaPt: { l: number; a: number };
  origemPt: { x: number; y: number };   // canto inferior esquerdo da área final
  avisos: string[];
  ms: number;
  /** Nomes (em Recursos.fontes) das fontes embutidas, para a verificação reler os glifos. */
  fontesNomes: string[];
}

export function versaoDe(cat: Recursos['catalogo'], reza: string, idioma: string): VersaoCatalogo {
  const r = cat[reza];
  if (!r) throw new Error(`reza desconhecida: ${reza}`);
  const v = r.versoes.find(v => v.idioma === idioma);
  if (!v) throw new Error(`a reza ${reza} não tem versão em ${idioma}`);
  return v;
}

export async function geraPdf(p: Projeto, rec: Recursos): Promise<Resultado> {
  if (!p.moldura) return geraNaEscala(p, rec, 1);
  // Moldura pronta: se alguma reza ficar apertada, o desenho diminui (igual em todas as páginas) antes de a letra diminuir.
  let melhor: { r: Resultado; nota: number } | null = null;
  for (const e of [1, 0.78, 0.6]) {
    const r = await geraNaEscala(p, rec, e);
    const rezas = r.faces.filter(f => f.size != null);
    const nota = rezas.every(f => f.cabe) ? Math.min(...rezas.map(f => f.size!)) : 0;
    if (!melhor || nota > melhor.nota + 0.05) melhor = { r, nota };
    if (nota >= ALERTA_PT) break;
  }
  return melhor!.r;
}

async function geraNaEscala(p: Projeto, rec: Recursos, escala: number): Promise<Resultado> {
  const t0 = performance.now();
  const fmt = formato(p.formato);
  const base = getTema(p.tema);
  const mold = p.moldura ? getMoldura(p.moldura) : null;
  const cm = mold ? coresDe(mold, { destaque: p.cores?.destaque, ...(p.cores && 'fundo' in p.cores ? { fundo: p.cores.fundo ?? null } : {}) }) : null;
  const tm: Tema = {
    ...base,
    texto: p.cores?.texto ? hex(p.cores.texto) : cm ? cm.texto : base.texto,
    destaque: cm ? cm.destaque : p.cores?.destaque ? hex(p.cores.destaque) : base.destaque,
    fundo: cm ? cm.fundo : p.cores && 'fundo' in p.cores ? (p.cores.fundo ? hex(p.cores.fundo) : null) : base.fundo,
  };
  const produto = p.produto ?? fmt.produto ?? 'sanfona';
  if ((fmt.produto ?? 'sanfona') !== produto) throw new Error(`o formato ${fmt.id} não é de ${produto}`);
  const pedido = { rezas: p.rezas, idiomas: p.idiomas, montagem: p.montagem };
  const imp = produto === 'livreto' ? impoeLivreto(pedido) : produto === 'cartao' ? impoeCartao(pedido) : impoe(pedido);
  const N = imp.N;
  const med = medidas(fmt, N);
  const avisos = [...imp.avisos];

  const F = (nome: string) => { const b = rec.fontes[nome]; if (!b) throw new Error(`fonte ausente: ${nome}`); return b; };
  const nomesFontes = { ...tm.fontes, ...(p.fontes ?? {}) };
  const fontes: Record<'he' | 'corpo' | 'titulo' | 'capa', Fonte> & { teamim?: Fonte; estreita?: Fonte } = {
    he: new Fonte(F(nomesFontes.hebraico), 'Hebraico'),
    corpo: new Fonte(F(nomesFontes.corpo), 'Corpo'),
    titulo: new Fonte(F(nomesFontes.titulo), 'Titulo'),
    capa: new Fonte(F(nomesFontes.capa), 'Capa'),
  };
  // para hebraico com te'amim quando a fonte escolhida não tem: uma serifada firme e legível
  if (rec.fontes[FONTE_TEAMIM]) fontes.teamim = new Fonte(rec.fontes[FONTE_TEAMIM], 'Teamim');
  if (nomesFontes.corpo !== tm.fontes.corpo) fontes.estreita = new Fonte(F(tm.fontes.corpo), 'Estreita');

  const L = fmt.painelL * MM, A = fmt.painelA * MM, S = fmt.sangria * MM, M = MARCAS_MM * MM;
  const pagL = N * L + 2 * (S + M), pagA = A + 2 * (S + M);
  const ox = S + M, oy = S + M;

  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  doc.setTitle(`Sanfona de rezas: ${p.capa.nomes}`);
  doc.setCreator('Rezinhas');
  doc.setProducer('Rezinhas (harfbuzzjs + pdf-lib)');
  const embutidas = new Map<Fonte, any>();
  for (const f of Object.values(fontes)) embutidas.set(f, await doc.embedFont(f.bytes, { subset: false }));
  let img: PDFImage | null = null;
  if (p.capa.monograma.tipo === 'imagem') img = await doc.embedPng(p.capa.monograma.png);
  let fundoImg: PDFImage | null = null;
  const nomeImg = p.capa.imagemNome ? await doc.embedPng(p.capa.imagemNome) : null;
  const areaConvite = p.imagemFundo?.areaTexto;
  // moldura do catálogo: área livre conhecida, texto no estilo do convite (títulos discretos, fontes firmes)
  const area = areaConvite ?? (mold ? areaMoldura(mold, fmt.painelL, fmt.painelA, escala) : undefined);
  const convite = !!area;
  if (p.imagemFundo) fundoImg = p.imagemFundo.tipo === 'png' ? await doc.embedPng(p.imagemFundo.bytes) : await doc.embedJpg(p.imagemFundo.bytes);
  let dpiFundo = Infinity;

  const faces: FaceGerada[] = [];
  const lados: Array<['frente' | 'verso', Face[]]> = [['frente', imp.frente], ['verso', imp.verso]];
  for (const [lado, lista] of lados) {
    const page = doc.addPage([pagL, pagA]);
    page.setTrimBox(ox, oy, N * L, A);
    page.setBleedBox(ox - S, oy - S, N * L + 2 * S, A + 2 * S);
    const chaves = new Map<Fonte, PDFName>();
    for (const [f, e] of embutidas) chaves.set(f, page.node.newFontDictionary(f.nome, e.ref));
    const pc = new Pincel(page, doc.context, chaves);

    // fundo, estendido até a sangria
    if (tm.fundo) { pc.cor(tm.fundo); pc.retangulo(ox - S, oy - S, N * L + 2 * S, A + 2 * S, true); }
    pc.salva(false);
    if (fundoImg) {
      if (p.imagemFundo!.modo === 'inteira') {
        dpiFundo = Math.min(dpiFundo, cobre(page, fundoImg, ox - S, oy - S, N * L + 2 * S, A + 2 * S));
      } else {
        for (let i = 0; i < N; i++) {
          // nas bordas de fora vai até a sangria; nas dobras para exatamente no vinco
          const x0 = ox + i * L - (i === 0 ? S : 0), x1 = ox + (i + 1) * L + (i === N - 1 ? S : 0);
          dpiFundo = Math.min(dpiFundo, cobre(page, fundoImg, ox + i * L - S, oy - S, L + 2 * S, A + 2 * S, { x: x0, w: x1 - x0 }));
        }
      }
    }

    lista.forEach((face, pos) => {
      const x = ox + pos * L;
      const g: FaceGerada = { lado, pos, face };
      const mt = fmt.margemTexto * MM;
      // com base de convite, o texto fica dentro da área sem desenho
      // na largura, no máximo 9% de cada lado: como nos feitos à mão, a coluna pode encostar de leve nas folhas para a letra crescer
      // (na moldura do catálogo a faixa do desenho é exata: o texto não entra nela)
      const mH = Math.max(mt, area ? (areaConvite ? Math.min(0.09, Math.max(area.x0, 1 - area.x1)) : Math.max(area.x0, 1 - area.x1)) * L : 0);
      let mVt = Math.max(mt, area ? area.y0 * A : 0), mVb = Math.max(mt, area ? (1 - area.y1) * A : 0);
      const mV = Math.max(mVt, mVb);
      // moldura
      if (tm.moldura !== 'nenhuma' && !convite) {
        pc.cor(tm.destaque);
        const r = 3 * MM;
        pc.retangulo(x + r, oy + r, L - 2 * r, A - 2 * r, false, 0.35);
        if (tm.moldura === 'dupla') pc.retangulo(x + r + 1.6, oy + r + 1.6, L - 2 * r - 3.2, A - 2 * r - 3.2, false, 0.2);
      }
      if (mold && cm) desenhaMoldura(pc, mold, cm, x, oy, L, A, face.tipo, p.capa.monograma.tipo === 'iniciais' && !!p.capa.monograma.texto.trim(), escala);
      if (face.tipo === 'reza') {
        const lista = [{ reza: face.reza, idioma: face.idioma }, ...(face.mais ?? [])];
        const rodape = convite && nomeImg ? 5 * MM : 0; // nome do convite, pequeno, no pé da página (como nos feitos à mão)
        const espOrn = convite ? rodape : 5 * MM; // espaço do ornamento embaixo
        const sep = 4 * MM;    // entre dois textos na mesma página
        const blocos0 = lista.map(it => {
          const v = versaoDe(rec.catalogo, it.reza, it.idioma);
          const rtl = it.idioma === 'he';
          // o hebraico usa a fonte do tema; se ela não tiver algum sinal (ex.: te'amim), usa a primeira que tiver todos
          let corpo = rtl ? fontes.he : fontes.corpo;
          if (rtl) {
            const txt = [v.titulo, ...v.paragrafos].join(' ');
            const alt = [fontes.he, fontes.teamim, fontes.titulo, fontes.capa, fontes.corpo].find(f => f && !f.semGlifo(txt).length);
            if (!alt) throw new Error(`nenhuma fonte tem todos os sinais da reza ${it.reza} (${it.idioma}): ${fontes.he.semGlifo(txt).map((c: string) => 'U+' + c.codePointAt(0)!.toString(16).toUpperCase()).join(', ')}`);
            if (alt !== fontes.he) {
              const nome = alt === fontes.teamim ? FONTE_TEAMIM : nomesFontes[(['titulo', 'capa', 'corpo'] as const).find(k => fontes[k] === alt)!];
              avisos.push(`A reza ${it.reza} (hebraico) usa a fonte ${nome}, porque a fonte hebraica escolhida não tem todos os sinais (te'amim).`);
            }
            corpo = alt;
          }
          // título sem letra hebraica (ex.: "TEHILIM 6") vai na fonte de título, como o da tradução
          const titLatino = rtl && v.titulo && !ehHebraico(v.titulo) && !fontes.titulo.semGlifo(v.titulo).length;
          // estilo do convite (como nos feitos à mão, aprovado pela Tally em 16/12/2026): "TEHILIM 6 – TRADUÇÃO"
          // vira título + subtítulo, e a tradução logo abaixo do hebraico da mesma reza não repete o título
          let titulo: string | null = v.titulo, sub: string | null = null;
          if (convite && titulo) {
            const k = lista.findIndex(o => o === it);
            if (k > 0 && lista[k - 1].reza === it.reza) titulo = null;
            else { const m = /^(.+?) [–-] (.+)$/.exec(titulo); if (m) { titulo = m[1]; sub = m[2]; } }
          }
          return { it, v, rtl, corpo, tit: rtl && !titLatino ? corpo : fontes.titulo, titulo, sub };
        });
        let blocos = blocos0;
        const ini = (b: (typeof blocos)[number]) => INICIO_PT[b.it.idioma] ?? 7.5;
        // Leitura leve: texto centralizado, entrelinha aberta, espaço entre parágrafos e margem maior.
        // Se um texto longo ficar pequeno demais assim, aperta o espaçamento (até o do kit) antes de diminuir a letra.
        type Ajuste = { es: Array<{ d: Bloco; size: number }>; cabe: boolean; menor: number; maior: number; m: number; mv: number; caixaW: number; caixaH: number };
        const ajusta = (blocos: typeof blocos0): Ajuste => {
        let melhor: Ajuste | null = null;
        for (const nv of NIVEIS) {
          const extra = convite ? Math.min(nv.margem, 0.5) * MM : nv.margem * MM; // no convite a área livre já dá o respiro
          const m = mH + extra, mv = mVt + extra, mb = mVb + extra;
          const caixaW = L - 2 * m, caixaH = A - mv - mb - espOrn - sep * (lista.length - 1);
          let es: Array<{ d: Bloco; size: number }> = [];
          let cabe = false;
          for (let k = 100; k >= 30; k--) {
            es = blocos.map(b => {
              const size = Math.max(PISO_PT, Math.round(ini(b) * k) / 100);
              const base = (b.rtl ? 12.5 : 8.8) * (lista.length > 1 ? 0.65 : 1);
              // no convite o título é discreto, como nos feitos à mão: pouco maior que o texto, na cor dos detalhes
              const tituloSize = convite ? Math.min(9, Math.max(7, size * (b.rtl ? 0.95 : 1.15))) : Math.max(base * Math.min(1, size / 7.5), size * 1.2);
              const d = diagrama({ titulo: b.titulo, subtitulo: b.sub, subtituloSize: Math.max(PISO_PT * 0.85, tituloSize * 0.62), paras: b.v.paragrafos, fonte: b.corpo, fonteTitulo: b.tit, size, tituloSize, w: caixaW, rtl: b.rtl, leading: b.rtl ? nv.leadHe : nv.lead, paraGap: b.rtl && convite ? nv.gap * 0.4 : nv.gap, alinhamento: nv.alinhamento, depoisTitulo: convite ? 1.1 : 0.6 });
              return { d, size };
            });
            if (es.reduce((a, e) => a + e.d.altura, 0) <= caixaH && !es.some(e => e.d.largaDemais)) { cabe = true; break; }
            if (es.every(e => e.size <= PISO_PT)) break;
          }
          const menor = Math.min(...es.map(e => e.size));
          const maior = Math.max(...es.map(e => e.size));
          const r = { es, cabe, menor, maior, m, mv, caixaW, caixaH };
          // fica com o espaçamento mais aberto que já dá uma letra boa; senão, o que deixar a letra maior
          // (com hebraico e tradução juntos, a tradução pode estar no mínimo e o hebraico ainda crescer)
          if (!melhor || (cabe && (!melhor.cabe || menor > melhor.menor + 0.5 || (menor >= melhor.menor && maior > melhor.maior + 0.5)))) melhor = r;
          if (cabe && menor >= (convite ? 6.3 : nv.alvo)) { melhor = r; break; }
        }
        return melhor!;
        };
        let melhor = ajusta(blocos);
        // no estilo do convite, uma tradução longa que não cabe na fonte do convite (larga) usa a do tema, mais estreita
        if (!melhor.cabe && fontes.estreita) {
          const b2 = blocos.map(b => b.rtl ? b : { ...b, corpo: fontes.estreita!, tit: fontes.estreita! });
          const m2 = ajusta(b2);
          if (m2.cabe || m2.menor > melhor.menor) { melhor = m2; blocos = b2; }
        }
        // último recurso no convite: o texto sobe ou desce sobre parte do desenho de cima/baixo (só na altura)
        if (!melhor.cabe && convite && areaConvite) {
          const t0 = mVt, b0 = mVb;
          for (const f of [0.6, 0.3]) {
            mVt = Math.max(mt, t0 * f); mVb = Math.max(mt, b0 * f);
            const m3 = ajusta(blocos);
            if (m3.cabe) { melhor = m3; avisos.push(`${lista.map(it => `A reza ${it.reza} (${it.idioma})`).join(' e ')} passa por cima de parte do desenho do convite para caber. Confira se continua legível, ou escolha um tamanho maior.`); break; }
          }
          if (!melhor.cabe) { mVt = t0; mVb = b0; }
        }
        const { es, cabe, menor, m, mv, caixaW, caixaH } = melhor;
        g.size = menor; g.cabe = cabe; g.alerta = menor < ALERTA_PT;
        g.esperado = blocos.map(b => [b.titulo, b.sub, ...b.v.paragrafos].filter(t => t != null).join(' ')).join(' ');
        if (convite) g.titulos = blocos.map(b => [b.titulo, b.sub].filter(t => t != null).join(' ') || null);
        const totalH = es.reduce((a, e) => a + e.d.altura, 0) + sep * (es.length - 1);
        // o texto (ou o conjunto de textos) fica centrado na altura, com o respiro igual em cima e embaixo
        const folga = Math.max(0, (caixaH + sep * (es.length - 1) - totalH) / 2);
        let yTopo = oy + A - mv - folga;
        es.forEach((e, i) => {
          pc.cor(tm.texto);
          pc.texto(e.d, x + m, yTopo, caixaW, blocos[i].rtl, convite ? { titulo: tm.texto, texto: tm.texto } : undefined);
          yTopo -= e.d.altura + sep;
          if (i < es.length - 1) { pc.cor(tm.destaque); pc.linha(x + L / 2 - 8 * MM, yTopo + sep / 2, x + L / 2 + 8 * MM, yTopo + sep / 2, 0.4); }
        });
        pc.cor(tm.destaque);
        if (!convite) pc.ornamento(tm.ornamento, x + L / 2, oy + mt + espOrn / 2 - 1, 18 * MM);
        else if (rodape && nomeImg) {
          pc.salva();
          const h = 3.6 * MM, w = Math.min(L * 0.32, nomeImg.width * h / nomeImg.height), hh = w * nomeImg.height / nomeImg.width;
          page.drawImage(nomeImg, { x: x + (L - w) / 2, y: oy + mVb - 1 * MM, width: w, height: hh });
        }
        if (!cabe) avisos.push(`${lista.map(it => `A reza ${it.reza} (${it.idioma})`).join(' e ')} não cabe${lista.length > 1 ? 'm' : ''} nem com ${PISO_PT} pt.${convite ? (mold ? ' Com esta moldura sobra menos espaço: escolha um tamanho maior (ex.: Grande) ou uma moldura mais leve.' : ' Com a moldura deste convite sobra menos espaço: escolha um tamanho maior (ex.: Grande).') : ''}`);
      } else if (face.tipo === 'capa-monograma') {
        pc.cor(tm.destaque);
        const mono = p.capa.monograma;
        if (img) {
          pc.salva();
          const maxW = L * 0.6, maxH = A * 0.45;
          const esc = Math.min(maxW / img.width, maxH / img.height);
          page.drawImage(img, { x: x + (L - img.width * esc) / 2, y: oy + (A - img.height * esc) / 2, width: img.width * esc, height: img.height * esc });
        } else {
          const ini = mono.tipo === 'iniciais' ? mono.texto : '';
          const d = linhaUnica(ini, fontes.capa, 40, L - 2 * mt);
          pc.texto(d, x + mt, oy + A / 2 + d.altura / 2, L - 2 * mt, ehHebraico(ini));
        }
        if (!convite) pc.ornamento(tm.ornamento, x + L / 2, oy + A * 0.25, 22 * MM);
      } else if (face.tipo === 'capa-nomes') {
        capaNomes(pc, p, fontes.capa, tm, x, oy, L, A, mH, mV, page, nomeImg);
      } else if (!convite) {
        pc.cor(tm.destaque);
        pc.ornamento(tm.ornamento, x + L / 2, oy + A / 2, 26 * MM);
      }
      faces.push(g);
    });

    // marcas de corte (cantos) e de dobra (topo e base de cada vinco), fora da sangria
    pc.registro();
    const off = S + 1 * MM, len = M - 2 * MM;
    for (const [cx, cy, sx, sy] of [[ox, oy, -1, -1], [ox + N * L, oy, 1, -1], [ox, oy + A, -1, 1], [ox + N * L, oy + A, 1, 1]] as const) {
      pc.linha(cx + sx * off, cy, cx + sx * (off + len), cy);
      pc.linha(cx, cy + sy * off, cx, cy + sy * (off + len));
    }
    for (let j = 1; j < N; j++) {
      const cx = ox + j * L;
      pc.linha(cx, oy - off, cx, oy - off - len * 0.7);
      pc.linha(cx, oy + A + off, cx, oy + A + off + len * 0.7);
    }
    pc.salva();
  }
  if (fundoImg && dpiFundo < DPI_MINIMO) avisos.push(`A imagem de fundo tem pouca resolução (${Math.round(dpiFundo)} dpi no tamanho final; o ideal é 300). Pode sair borrada.`);
  const bytes = await doc.save();
  return { bytes, imp, formato: fmt, medidas: med, faces, paginaPt: { l: pagL, a: pagA }, origemPt: { x: ox, y: oy }, avisos, ms: Math.round(performance.now() - t0), fontesNomes: [...new Set([...Object.values(nomesFontes), ...(fontes.teamim ? [FONTE_TEAMIM] : []), ...(fontes.estreita ? [tm.fontes.corpo] : [])])] };
}

function linhaUnica(t: string, f: Fonte, size: number, w: number): Bloco {
  // diminui até caber numa linha (nomes longos)
  let s = size;
  const rtl = ehHebraico(t);
  for (; s > 6; s -= 0.5) {
    const d = diagrama({ titulo: null, paras: [t], fonte: f, fonteTitulo: f, size: s, tituloSize: s, w, rtl, leading: 1.15, paraGap: 0, alinhamento: 'center' });
    if (d.linhas.length <= Math.max(1, t.split('\n').length)) return d;
  }
  return diagrama({ titulo: null, paras: [t], fonte: f, fonteTitulo: f, size: s, tituloSize: s, w, rtl, leading: 1.15, paraGap: 0, alinhamento: 'center' });
}

function capaNomes(pc: Pincel, p: Projeto, f: Fonte, tm: Tema, x: number, oy: number, L: number, A: number, mt: number, mv: number, page: PDFPage, nomeImg: PDFImage | null) {
  const w = L - 2 * mt;
  const partes: Array<{ t: string; size: number; cor: RGB; gap: number; img?: { w: number; h: number } }> = [];
  if (p.capa.evento) partes.push({ t: p.capa.evento, size: 14, cor: tm.destaque, gap: 3 * MM });
  if (nomeImg) {
    // o nome recortado do convite ocupa até a largura útil e até 30% da altura
    const esc = Math.min(w / nomeImg.width, (A * 0.3) / nomeImg.height);
    partes.push({ t: '', size: 0, cor: tm.texto, gap: 3 * MM, img: { w: nomeImg.width * esc, h: nomeImg.height * esc } });
  } else partes.push({ t: p.capa.nomes, size: 22, cor: tm.texto, gap: 3 * MM });
  if (p.capa.data) partes.push({ t: p.capa.data, size: 9.5, cor: tm.texto, gap: 1.5 * MM });
  if (p.capa.dataHebraica) partes.push({ t: p.capa.dataHebraica, size: 9.5, cor: tm.texto, gap: 1.5 * MM });
  if (p.capa.frase) partes.push({ t: p.capa.frase, size: 9, cor: tm.destaque, gap: 0 });
  const blocos = partes.map(pt => ({ ...pt, d: pt.img ? null : linhaUnica(pt.t, f, pt.size, w) }));
  const alt = (b: (typeof blocos)[number]) => b.img ? b.img.h : b.d!.altura;
  const qrMm = p.qr ? 17 : 0;
  const total = blocos.reduce((a, b) => a + alt(b) + b.gap, 0);
  const areaTopo = oy + A - mv, areaBase = oy + mv + (qrMm ? (qrMm + 6) * MM : 0);
  let y = (areaTopo + areaBase) / 2 + total / 2;
  for (const b of blocos) {
    if (b.img) {
      pc.salva();
      page.drawImage(nomeImg!, { x: x + (L - b.img.w) / 2, y: y - b.img.h, width: b.img.w, height: b.img.h });
    } else {
      pc.cor(b.cor);
      pc.texto(b.d!, x + mt, y, w, ehHebraico(b.t));
    }
    y -= alt(b) + b.gap;
  }
  if (p.qr) {
    const q = qrcode(0, 'M');
    q.addData(p.qr.url);
    q.make();
    const k = q.getModuleCount();
    const lado = qrMm * MM, cel = lado / k;
    const qx = x + (L - lado) / 2, qy = oy + mv + 3.5 * MM;
    pc.cor([1, 1, 1]); pc.retangulo(qx - 2 * cel, qy - 2 * cel, lado + 4 * cel, lado + 4 * cel, true);
    pc.cor(tm.texto);
    for (let r = 0; r < k; r++) for (let c = 0; c < k; c++) if (q.isDark(r, c)) pc.retangulo(qx + c * cel, qy + lado - (r + 1) * cel, cel + 0.05, cel + 0.05, true, 0);
    if (p.qr.legenda) { const d = linhaUnica(p.qr.legenda, f, 6.5, w); pc.texto(d, x + mt, qy - 1 * MM, w, ehHebraico(p.qr.legenda)); }
  }
}
