// D1 — Prévia 2D: desenha as 2 páginas do próprio PDF com pdf.js.
import { useEffect, useRef, useState } from 'react';
import * as pdfjs from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

export function Previa({ pdf }: { pdf: Uint8Array }) {
  const [lado, setLado] = useState(0);
  const tela = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let cancel = false;
    (async () => {
      const doc = await pdfjs.getDocument({ data: pdf.slice() }).promise;
      const page = await doc.getPage(lado + 1);
      const c = tela.current;
      if (!c || cancel) return;
      const largura = Math.min(c.parentElement!.clientWidth, 1200);
      const v0 = page.getViewport({ scale: 1 });
      const esc = (largura / v0.width) * (window.devicePixelRatio || 1) * 2;
      const vp = page.getViewport({ scale: esc });
      c.width = vp.width; c.height = vp.height;
      c.style.width = '100%';
      await page.render({ canvas: c, viewport: vp }).promise;
    })();
    return () => { cancel = true; };
  }, [pdf, lado]);
  return (
    <div className="previa">
      <div className="abas">
        <button className={lado === 0 ? 'marcada' : ''} onClick={() => setLado(0)}>Frente</button>
        <button className={lado === 1 ? 'marcada' : ''} onClick={() => setLado(1)}>Verso</button>
      </div>
      <div className="rolagem"><canvas ref={tela} /></div>
      <p className="ajuda">Arraste para os lados para ver todos os painéis.</p>
    </div>
  );
}
