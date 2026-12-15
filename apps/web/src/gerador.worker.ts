// Gera e confere o PDF fora da tela principal, para o celular não travar.
// O motor é carregado só dentro do handler: o HarfBuzz inicializa com
// top-level await, e uma mensagem que chega antes do handler existir se perde.
import type { Projeto } from '@rezinhas/engine/pdf.ts';
import type { Verificacao } from '@rezinhas/engine/verifica.ts';

export type PedidoWorker =
  | { id: number; tipo?: 'gerar'; projeto: Projeto; quantidade: number; conferir?: boolean }
  | { id: number; tipo: 'medir'; projeto: Projeto; formatos: string[] };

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
  ms?: number;
}

const MM = 72 / 25.4;

self.onmessage = async (e: MessageEvent<PedidoWorker>) => {
  const pedido = e.data;
  const { id } = pedido;
  try {
    const t0 = performance.now();
    const [{ geraPdf, verifica, mensagemGrafica }, { carregaRecursos }] = await Promise.all([import('@rezinhas/engine'), import('./catalogo.ts')]);
    const rec = await carregaRecursos();
    if (pedido.tipo === 'medir') {
      const medicoes: Medicao[] = [];
      for (const f of pedido.formatos) {
        const r = await geraPdf({ ...pedido.projeto, formato: f, qr: undefined, imagemFundo: undefined }, rec);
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
    const r = await geraPdf(pedido.projeto, rec);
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
