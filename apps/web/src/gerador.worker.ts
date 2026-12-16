// Gera e confere o PDF fora da tela principal, para o celular não travar.
// O motor é carregado só dentro do handler: o HarfBuzz inicializa com
// top-level await, e uma mensagem que chega antes do handler existir se perde.
import type { Projeto } from '@rezinhas/engine/pdf.ts';
import type { Verificacao } from '@rezinhas/engine/verifica.ts';

export interface ImagemRGBA { w: number; h: number; data: Uint8ClampedArray }
export type PedidoWorker =
  | { id: number; tipo?: 'gerar'; projeto: Projeto; quantidade: number; conferir?: boolean }
  | { id: number; tipo: 'medir'; projeto: Projeto; formatos: string[] }
  | { id: number; tipo: 'convite'; imagem: ImagemRGBA };

export interface ResultadoConvite {
  papel: string; corTexto: string | null; corLegivel: string | null; linhas: number;
  limpa: ImagemRGBA;
  candidatos: Array<{ tipo: 'nome' | 'desenho'; imagem: ImagemRGBA }>;
}

export interface Geometria { pagina: { l: number; a: number }; origem: { x: number; y: number }; painel: { l: number; a: number }; N: number }
export interface Medicao { formato: string; menor: Record<string, number>; cabe: boolean; N: number }

export interface RespostaWorker {
  id: number;
  ok: boolean;
  erro?: string;
  pdf?: Uint8Array;
  geometria?: Geometria;
  verificacoes?: Verificacao[];
  mensagem?: string;
  N?: number;
  avisos?: string[];
  medicoes?: Medicao[];
  convite?: ResultadoConvite;
  ms?: number;
}

const MM = 72 / 25.4;

// Base feita do convite: uma por formato (a arte é esticada para o painel daquele formato).
const cacheBase = new Map<string, { bytes: Uint8Array; area: { x0: number; y0: number; x1: number; y1: number } }>();
async function preparaConvite(p: Projeto): Promise<Projeto> {
  const f = p.imagemFundo;
  if (!f || f.modo !== 'convite') return p;
  const [{ baseDoConvite }, { formato }] = await Promise.all([import('@rezinhas/engine/convite.ts'), import('@rezinhas/engine/formatos.ts')]);
  const fm = formato(p.formato);
  const chave = `${p.formato}:${f.bytes.length}:${f.bytes[100]}:${f.bytes[f.bytes.length >> 1]}:${f.bytes[f.bytes.length - 100]}`;
  let b = cacheBase.get(chave);
  if (!b) {
    if (typeof OffscreenCanvas === 'undefined') throw new Error('Este navegador não consegue preparar a moldura do convite. Atualize o navegador ou use “a imagem como está”.');
    const bmp = await createImageBitmap(new Blob([f.bytes as BlobPart], { type: f.tipo === 'png' ? 'image/png' : 'image/jpeg' }));
    const cv = new OffscreenCanvas(bmp.width, bmp.height);
    const cx = cv.getContext('2d')!; cx.drawImage(bmp, 0, 0);
    const d = cx.getImageData(0, 0, bmp.width, bmp.height);
    // 12 px/mm ≈ 300 dpi
    const { imagem, area } = baseDoConvite({ w: d.width, h: d.height, data: d.data }, fm.painelL, fm.painelA, fm.sangria, 12);
    const out = new OffscreenCanvas(imagem.w, imagem.h);
    out.getContext('2d')!.putImageData(new ImageData(imagem.data as any, imagem.w, imagem.h), 0, 0);
    const blob = await out.convertToBlob({ type: 'image/jpeg', quality: 0.92 });
    b = { bytes: new Uint8Array(await blob.arrayBuffer()), area };
    if (cacheBase.size > 8) cacheBase.clear();
    cacheBase.set(chave, b);
  }
  return { ...p, imagemFundo: { bytes: b.bytes, tipo: 'jpg', modo: 'convite', areaTexto: b.area } };
}

self.onmessage = async (e: MessageEvent<PedidoWorker>) => {
  const pedido = e.data;
  const { id } = pedido;
  try {
    const t0 = performance.now();
    if (pedido.tipo === 'convite') {
      const c = await import('@rezinhas/engine/convite.ts');
      const im = c.aparaBordas(pedido.imagem);
      const a = c.apagaTexto(im);
      const candidatos = c.candidatosCapa(im, a).map(k => ({ tipo: k.tipo, imagem: c.recorta(im, k.caixa) }));
      const convite: ResultadoConvite = {
        papel: a.papel, corTexto: a.corTexto, corLegivel: a.corTexto ? c.corLegivel(a.corTexto, a.papel, 9) : null, linhas: a.textoAchado,
        limpa: a.limpa, candidatos,
      };
      (self as any).postMessage({ id, ok: true, convite } satisfies RespostaWorker, [a.limpa.data.buffer, ...candidatos.map(k => k.imagem.data.buffer)]);
      return;
    }
    const [{ geraPdf, verifica, mensagemGrafica }, { carregaRecursos }] = await Promise.all([import('@rezinhas/engine'), import('./catalogo.ts')]);
    const rec = await carregaRecursos();
    if (pedido.tipo === 'medir') {
      const medicoes: Medicao[] = [];
      for (const f of pedido.formatos) {
        const conv = pedido.projeto.imagemFundo?.modo === 'convite' ? await preparaConvite({ ...pedido.projeto, formato: f }) : null;
        const r = await geraPdf({ ...pedido.projeto, formato: f, qr: undefined, imagemFundo: conv?.imagemFundo }, rec);
        const menor: Record<string, number> = {};
        let cabe = true;
        for (const g of r.faces) if (g.face.tipo === 'reza' && g.size) {
          const k = g.face.idioma; menor[k] = Math.min(menor[k] ?? 99, g.size); if (g.cabe === false) cabe = false;
        }
        medicoes.push({ formato: f, menor, cabe, N: r.imp.N });
      }
      (self as any).postMessage({ id, ok: true, medicoes } satisfies RespostaWorker);
      return;
    }
    const r = await geraPdf(await preparaConvite(pedido.projeto), rec);
    const geometria: Geometria = { pagina: r.paginaPt, origem: r.origemPt, painel: { l: r.formato.painelL * MM, a: r.formato.painelA * MM }, N: r.imp.N };
    const verificacoes = pedido.conferir === false ? undefined : await verifica(r, rec, pedido.projeto.tema);
    const resp: RespostaWorker = {
      id, ok: true, pdf: r.bytes, geometria, verificacoes, mensagem: mensagemGrafica(r, { quantidade: pedido.quantidade }),
      N: r.imp.N, avisos: r.avisos, ms: Math.round(performance.now() - t0),
    };
    (self as any).postMessage(resp, [r.bytes.buffer]);
  } catch (err: any) {
    (self as any).postMessage({ id, ok: false, erro: String(err?.message ?? err) } satisfies RespostaWorker);
  }
};
