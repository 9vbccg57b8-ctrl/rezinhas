// D2 — A sanfona em 3D, feita com as imagens do próprio PDF (não é um desenho à parte).
import type React from 'react';
// Cada painel é recortado da área final das 2 páginas. Atrás do painel i da frente
// fica o painel N-1-i do verso (o verso vira como página de livro).
import { useEffect, useRef, useState } from 'react';
import * as pdfjs from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { Geometria } from './gerador.worker.ts';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

export interface Paineis { frente: string[]; verso: string[]; razao: number }

/** Recorta os painéis (frente e verso, da esquerda para a direita como impressos). */
export async function recortaPaineis(pdf: Uint8Array, g: Geometria, alturaPx = 900): Promise<Paineis> {
  const doc = await pdfjs.getDocument({ data: pdf.slice() }).promise;
  const esc = alturaPx / g.painel.a;
  const lados: string[][] = [];
  for (const n of [1, 2]) {
    const page = await doc.getPage(n);
    const vp = page.getViewport({ scale: esc });
    const c = document.createElement('canvas');
    c.width = Math.ceil(vp.width); c.height = Math.ceil(vp.height);
    await page.render({ canvas: c, viewport: vp }).promise;
    const topo = (g.pagina.a - g.origem.y - g.painel.a) * esc;
    const lista: string[] = [];
    for (let i = 0; i < g.N; i++) {
      const p = document.createElement('canvas');
      p.width = Math.round(g.painel.l * esc); p.height = Math.round(g.painel.a * esc);
      p.getContext('2d')!.drawImage(c, (g.origem.x + i * g.painel.l) * esc, topo, p.width, p.height, 0, 0, p.width, p.height);
      lista.push(p.toDataURL('image/jpeg', 0.88));
    }
    lados.push(lista);
  }
  await doc.destroy();
  return { frente: lados[0], verso: lados[1], razao: g.painel.l / g.painel.a };
}

/** `livreto`: começa mostrando o lado de dentro (páginas 2 e 3); fechado, mostra a capa. */
export function Sanfona3D({ p, livreto = false }: { p: Paineis; livreto?: boolean }) {
  const N = p.frente.length;
  const y0 = livreto ? 180 : 0;
  const [dobra, setDobra] = useState(N > 1 ? 0.35 : 0);     // 0 = aberta, 1 = fechada
  const [giro, setGiro] = useState({ x: -12, y: y0 });
  const caixa = useRef<HTMLDivElement>(null);
  const [larg, setLarg] = useState(340);
  useEffect(() => {
    const el = caixa.current; if (!el) return;
    const ro = new ResizeObserver(() => setLarg(el.clientWidth)); ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // tamanho do painel na tela: a sanfona aberta cabe na largura
  const abertura = Math.max(0.25, Math.cos((dobra * 172 * Math.PI) / 360));
  const w = Math.min(130, (larg * 0.92) / Math.max(1, N * abertura));
  const h = w / p.razao;
  const ang = dobra * 172; // não chega a 180 para as faces não se sobreporem

  // centro da cadeia no plano xz, para ela não fugir da tela ao dobrar
  let x = 0, z = 0, th = 0, minX = 0, maxX = 0, minZ = 0, maxZ = 0;
  for (let i = 0; i < N; i++) {
    if (i > 0) th += (i % 2 ? 1 : -1) * ang;
    x += w * Math.cos((th * Math.PI) / 180); z -= w * Math.sin((th * Math.PI) / 180);
    minX = Math.min(minX, x); maxX = Math.max(maxX, x); minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
  }
  const cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2;

  const arrasto = useRef<{ x: number; y: number; g: { x: number; y: number } } | null>(null);
  const painel = (i: number): React.ReactElement | null => i >= N ? null : (
    <div className="pn" style={{ width: w, height: h, transform: i === 0 ? undefined : `translateX(${w}px) rotateY(${(i % 2 ? 1 : -1) * ang}deg)` }}>
      <img className="face" src={p.frente[i]} alt={`Painel ${i + 1}, frente`} draggable={false} />
      <img className="face costas" src={p.verso[N - 1 - i]} alt={`Painel ${i + 1}, verso`} draggable={false} />
      {painel(i + 1)}
    </div>
  );
  return (
    <div className="tres-d">
      <div ref={caixa} className="cena" style={{ height: h + 60 }}
        onPointerDown={e => { arrasto.current = { x: e.clientX, y: e.clientY, g: giro }; (e.target as Element).setPointerCapture?.(e.pointerId); }}
        onPointerMove={e => { const a = arrasto.current; if (!a) return; setGiro({ x: Math.max(-60, Math.min(60, a.g.x - (e.clientY - a.y) * 0.4)), y: a.g.y + (e.clientX - a.x) * 0.5 }); }}
        onPointerUp={() => { arrasto.current = null; }} onPointerCancel={() => { arrasto.current = null; }}>
        <div className="mundo" style={{ transform: `translateZ(-${w}px) rotateX(${giro.x}deg) rotateY(${giro.y}deg) translate3d(${-cx}px, ${-h / 2}px, ${-cz}px)` }}>
          {painel(0)}
        </div>
      </div>
      {N > 1 && <label className="rotulo">Abrir e fechar
        <input className="deslize" type="range" min={0} max={1} step={0.01} value={dobra} onChange={e => setDobra(+e.target.value)} />
      </label>}
      <div className="opcoes compactas">
        <button className="secundario" onClick={() => setGiro(g => ({ x: g.x, y: Math.round(g.y / 180) * 180 + 180 }))}>Virar</button>
        <button className="secundario" onClick={() => { setGiro({ x: -12, y: y0 }); setDobra(N > 1 ? 0.35 : 0); }}>Endireitar</button>
      </div>
      <p className="ajuda">Arraste com o dedo para girar. Use “Virar” para ver o outro lado{N > 1 ? ' e a barra para dobrar' : ''}.</p>
    </div>
  );
}

/** Painel por painel: a frente e o que fica atrás dele. */
export function PainelAPainel({ p }: { p: Paineis }) {
  const N = p.frente.length;
  return (
    <div className="pap">
      {p.frente.map((f, i) => (
        <figure key={i}>
          <figcaption>Painel {i + 1}</figcaption>
          <div className="par">
            <div><img src={f} alt={`Painel ${i + 1}, frente`} /><small>frente</small></div>
            <div><img src={p.verso[N - 1 - i]} alt={`Painel ${i + 1}, verso`} /><small>atrás dele</small></div>
          </div>
        </figure>
      ))}
    </div>
  );
}
