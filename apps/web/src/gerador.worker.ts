// Gera e confere o PDF fora da tela principal, para o celular não travar.
// O motor é carregado só dentro do handler: o HarfBuzz inicializa com
// top-level await, e uma mensagem que chega antes do handler existir se perde.
import type { Projeto } from '@rezinhas/engine/pdf.ts';
import type { Verificacao } from '@rezinhas/engine/verifica.ts';

export interface PedidoWorker { id: number; projeto: Projeto; quantidade: number }
export interface RespostaWorker {
  id: number;
  ok: boolean;
  erro?: string;
  pdf?: Uint8Array;
  verificacoes?: Verificacao[];
  mensagem?: string;
  N?: number;
  avisos?: string[];
  ms?: number;
}

self.onmessage = async (e: MessageEvent<PedidoWorker>) => {
  const { id, projeto, quantidade } = e.data;
  try {
    const t0 = performance.now();
    const [{ geraPdf, verifica, mensagemGrafica }, { carregaRecursos }] = await Promise.all([import('@rezinhas/engine'), import('./catalogo.ts')]);
    const rec = await carregaRecursos();
    const r = await geraPdf(projeto, rec);
    const verificacoes = await verifica(r, rec, projeto.tema);
    const resp: RespostaWorker = {
      id, ok: true, pdf: r.bytes, verificacoes, mensagem: mensagemGrafica(r, { quantidade }),
      N: r.imp.N, avisos: r.avisos, ms: Math.round(performance.now() - t0),
    };
    (self as any).postMessage(resp, [r.bytes.buffer]);
  } catch (err: any) {
    (self as any).postMessage({ id, ok: false, erro: String(err?.message ?? err) } satisfies RespostaWorker);
  }
};
