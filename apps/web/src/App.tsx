import { useEffect, useMemo, useRef, useState } from 'react';
import { FORMATOS, medidas, formato as getFormato } from '@rezinhas/engine/formatos.ts';
import { TEMAS } from '@rezinhas/engine/temas.ts';
import { dataHebraica, dataCivil } from '@rezinhas/engine/datas.ts';
import type { Projeto } from '@rezinhas/engine/pdf.ts';
import { useProjeto, paineis, type EstadoProjeto } from './estado.ts';
import { EVENTOS, rezasDoEvento } from './catalogo.ts';
import type { RespostaWorker } from './gerador.worker.ts';
import { Previa } from './Previa.tsx';
import { Ler } from './Ler.tsx';

const PASSOS = ['Evento', 'Rezas', 'Tamanho', 'Visual', 'Capas', 'Baixar'];
const COMBOS: Array<{ id: string; rotulo: string; idiomas: string[] }> = [
  { id: 'he+pt', rotulo: 'Hebraico e português', idiomas: ['pt', 'he'] },
  { id: 'he+es', rotulo: 'Hebraico e espanhol', idiomas: ['es', 'he'] },
  { id: 'he', rotulo: 'Só hebraico', idiomas: ['he'] },
  { id: 'pt', rotulo: 'Só português', idiomas: ['pt'] },
  { id: 'es', rotulo: 'Só espanhol', idiomas: ['es'] },
];
const CORES = ['#9c7a3c', '#b07a82', '#3f6e8c', '#5c7a4f', '#7a4f6e', '#2a2622'];

export function App() {
  const [rota, setRota] = useState(location.hash);
  useEffect(() => { const f = () => setRota(location.hash); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  if (rota.startsWith('#/ler')) return <Ler />;
  return <Wizard />;
}

function Wizard() {
  const { s, muda, recomeca } = useProjeto();
  const vai = (p: number) => { muda({ passo: Math.max(0, Math.min(PASSOS.length - 1, p)) }); scrollTo(0, 0); };
  const podeSeguir = [true, s.rezas.length > 0 && s.idiomas.length > 0, true, true, s.capa.nomes.trim().length > 0, true][s.passo];
  return (
    <div className="app">
      <header>
        <div className="marca">Rezinhas</div>
        <ol className="progresso" aria-label="Passos">
          {PASSOS.map((p, i) => <li key={p} className={i === s.passo ? 'atual' : i < s.passo ? 'feito' : ''} aria-current={i === s.passo ? 'step' : undefined}>{p}</li>)}
        </ol>
      </header>
      <main>
        {s.passo === 0 && <PassoEvento s={s} muda={muda} />}
        {s.passo === 1 && <PassoRezas s={s} muda={muda} />}
        {s.passo === 2 && <PassoTamanho s={s} muda={muda} />}
        {s.passo === 3 && <PassoVisual s={s} muda={muda} />}
        {s.passo === 4 && <PassoCapas s={s} muda={muda} />}
        {s.passo === 5 && <PassoBaixar s={s} muda={muda} />}
      </main>
      <nav className="rodape">
        {s.passo > 0 ? <button className="secundario" onClick={() => vai(s.passo - 1)}>Voltar</button> : <button className="secundario" onClick={() => confirm('Começar um projeto novo? O atual será apagado deste aparelho.') && recomeca()}>Recomeçar</button>}
        {s.passo < PASSOS.length - 1 && <button className="primario" disabled={!podeSeguir} onClick={() => vai(s.passo + 1)}>Continuar</button>}
      </nav>
    </div>
  );
}

type P = { s: EstadoProjeto; muda: (p: Partial<EstadoProjeto>) => void };

function PassoEvento({ s, muda }: P) {
  return (
    <section>
      <h1>Qual é o evento?</h1>
      <div className="opcoes">
        {EVENTOS.map(e => (
          <button key={e.id} className={'opcao' + (s.evento === e.id ? ' marcada' : '')} disabled={!e.disponivel}
            onClick={() => muda({ evento: e.id, rezas: rezasDoEvento(e.id).map(r => r.id), capa: { ...s.capa, evento: e.nome } })}>
            {e.nome}{!e.disponivel && <small>em breve</small>}
          </button>
        ))}
      </div>
    </section>
  );
}

function PassoRezas({ s, muda }: P) {
  const N = paineis(s);
  const combo = COMBOS.find(c => c.idiomas.join() === s.idiomas.join())?.id;
  const fmt = getFormato(s.formato);
  const med = N ? medidas(fmt, N) : null;
  const lista = rezasDoEvento(s.evento);
  const alterna = (id: string) => {
    const novas = s.rezas.includes(id) ? s.rezas.filter(r => r !== id) : [...s.rezas, id];
    muda({ rezas: lista.map(r => r.id).filter(r => novas.includes(r)) });
  };
  return (
    <section>
      <h1>Quais rezas e idiomas?</h1>
      <p className="ajuda">Já vem com a seleção sugerida. Toque para tirar ou pôr.</p>
      <div className="lista">
        {lista.map(r => (
          <label key={r.id} className="item">
            <input type="checkbox" checked={s.rezas.includes(r.id)} onChange={() => alterna(r.id)} />
            <span>{r.nome.pt}</span>
          </label>
        ))}
      </div>
      <h2>Idiomas</h2>
      <div className="opcoes compactas">
        {COMBOS.map(c => <button key={c.id} className={'opcao' + (combo === c.id ? ' marcada' : '')} onClick={() => muda({ idiomas: c.idiomas, montagem: c.idiomas.length === 2 ? s.montagem : 'A' })}>{c.rotulo}</button>)}
      </div>
      {s.idiomas.length === 2 && (
        <label className="item">
          <input type="checkbox" checked={s.montagem === 'B'} onChange={e => muda({ montagem: e.target.checked ? 'B' : 'A' })} />
          <span>Tradução bem atrás de cada reza <small>(usa um painel a mais)</small></span>
        </label>
      )}
      <div className="medidor" aria-live="polite">
        {N ? <>Vai dar <b>{N} painéis</b>{med && <> · aberta {Math.round(med.abertaL / 10)} cm</>}</> : 'Escolha pelo menos uma reza.'}
      </div>
    </section>
  );
}

function PassoTamanho({ s, muda }: P) {
  const N = paineis(s) ?? 7;
  return (
    <section>
      <h1>Qual tamanho?</h1>
      <div className="opcoes">
        {FORMATOS.map(f => {
          const m = medidas(f, N);
          return (
            <button key={f.id} className={'opcao grande' + (s.formato === f.id ? ' marcada' : '')} onClick={() => muda({ formato: f.id })}>
              <span className="desenho" style={{ width: f.painelL * 0.5, height: f.painelA * 0.5 }} aria-hidden />
              <span>{f.rotulo.split(':')[0]}<small>{(f.painelL / 10).toLocaleString('pt-BR')} × {(f.painelA / 10).toLocaleString('pt-BR')} cm fechada · {m.folha ? (m.folha.id === 'longa' ? 'precisa de folha longa' : 'cabe em qualquer gráfica') : 'grande demais para as folhas comuns'}</small></span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function PassoVisual({ s, muda }: P) {
  const arquivo = useRef<HTMLInputElement>(null);
  const sobe = async (f: File) => {
    if (f.type !== 'image/png') { alert('Use uma imagem PNG.'); return; }
    if (f.size > 5 * 1024 * 1024) { alert('A imagem precisa ter até 5 MB.'); return; }
    const b = new Uint8Array(await f.arrayBuffer());
    let bin = ''; for (const x of b) bin += String.fromCharCode(x);
    muda({ monograma: { tipo: 'imagem', pngBase64: btoa(bin) } });
  };
  return (
    <section>
      <h1>Como vai ficar?</h1>
      <h2>Tema</h2>
      <div className="opcoes compactas">
        {TEMAS.map(t => <button key={t.id} className={'opcao' + (s.tema === t.id ? ' marcada' : '')} onClick={() => muda({ tema: t.id, destaque: null })}>{t.nome}</button>)}
      </div>
      <h2>Cor dos detalhes</h2>
      <div className="cores">
        {CORES.map(c => <button key={c} aria-label={`cor ${c}`} className={'cor' + (s.destaque === c ? ' marcada' : '')} style={{ background: c }} onClick={() => muda({ destaque: c })} />)}
      </div>
      <label className="item">
        <input type="checkbox" checked={s.semFundo} onChange={e => muda({ semFundo: e.target.checked })} />
        <span>Sem cor de fundo <small>(melhor para impressão digital)</small></span>
      </label>
      <h2>Monograma (capa da frente)</h2>
      <div className="opcoes compactas">
        <button className={'opcao' + (s.monograma.tipo === 'iniciais' ? ' marcada' : '')} onClick={() => muda({ monograma: { tipo: 'iniciais', texto: s.monograma.tipo === 'iniciais' ? s.monograma.texto : '' } })}>Iniciais</button>
        <button className={'opcao' + (s.monograma.tipo === 'imagem' ? ' marcada' : '')} onClick={() => arquivo.current?.click()}>Enviar imagem</button>
      </div>
      <input ref={arquivo} type="file" accept="image/png" hidden onChange={e => e.target.files?.[0] && sobe(e.target.files[0])} />
      {s.monograma.tipo === 'iniciais'
        ? <input className="campo" maxLength={4} placeholder="Ex.: NL" value={s.monograma.texto} onChange={e => muda({ monograma: { tipo: 'iniciais', texto: e.target.value } })} />
        : <p className="ajuda">Imagem enviada. Ela fica só neste aparelho. Use uma imagem sua ou que você tenha permissão de usar.</p>}
    </section>
  );
}

function PassoCapas({ s, muda }: P) {
  const c = s.capa;
  const set = (p: Partial<EstadoProjeto['capa']>) => muda({ capa: { ...c, ...p } });
  const heb = c.data ? dataHebraica(c.data, { aNoite: c.aNoite }) : '';
  return (
    <section>
      <h1>O que vai na capa?</h1>
      <label className="rotulo">Evento<input className="campo" value={c.evento} onChange={e => set({ evento: e.target.value })} /></label>
      <label className="rotulo">Nomes<input className="campo" placeholder="Ex.: Nissim e Liat" value={c.nomes} onChange={e => set({ nomes: e.target.value })} /></label>
      <label className="rotulo">Data<input className="campo" type="date" value={c.data} onChange={e => set({ data: e.target.value })} /></label>
      {c.data && <>
        <label className="item"><input type="checkbox" checked={c.aNoite} onChange={e => set({ aNoite: e.target.checked })} /><span>O evento é à noite <small>(o dia judaico começa ao anoitecer)</small></span></label>
        <label className="item"><input type="checkbox" checked={c.mostrarHebraica} onChange={e => set({ mostrarHebraica: e.target.checked })} /><span>Mostrar a data hebraica: <b>{heb}</b></span></label>
      </>}
      <label className="rotulo">Frase (opcional)<input className="campo" maxLength={60} value={c.frase} onChange={e => set({ frase: e.target.value })} /></label>
      <label className="item">
        <input type="checkbox" checked={s.qr} onChange={e => muda({ qr: e.target.checked })} />
        <span>QR code na capa <small>(o convidado lê no celular e vê as rezas)</small></span>
      </label>
    </section>
  );
}

function b64(s: string) { const bin = atob(s); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }

export function linkLeitura(s: EstadoProjeto): string {
  const q = new URLSearchParams({ r: s.rezas.join(','), i: s.idiomas.join(','), t: s.capa.nomes });
  return `${location.origin}${location.pathname}#/ler?${q}`;
}

export function paraProjeto(s: EstadoProjeto): Projeto {
  return {
    rezas: s.rezas, idiomas: s.idiomas, montagem: s.idiomas.length === 2 ? s.montagem : 'A', formato: s.formato, tema: s.tema,
    cores: { ...(s.destaque ? { destaque: s.destaque } : {}), ...(s.semFundo ? { fundo: null } : {}) },
    capa: {
      evento: s.capa.evento, nomes: s.capa.nomes || ' ', data: s.capa.data ? dataCivil(s.capa.data) : '',
      dataHebraica: s.capa.data && s.capa.mostrarHebraica ? dataHebraica(s.capa.data, { aNoite: s.capa.aNoite }) : undefined,
      frase: s.capa.frase || undefined,
      monograma: s.monograma.tipo === 'imagem' ? { tipo: 'imagem', png: b64(s.monograma.pngBase64) } : { tipo: 'iniciais', texto: s.monograma.texto || ' ' },
    },
    qr: s.qr ? { url: linkLeitura(s), legenda: 'Leia as rezas no celular' } : undefined,
  };
}

let worker: Worker | null = null;
let seq = 0;
function gera(p: Projeto, quantidade: number): Promise<RespostaWorker> {
  worker ??= new Worker(new URL('./gerador.worker.ts', import.meta.url), { type: 'module' });
  const id = ++seq;
  return new Promise(res => {
    const f = (e: MessageEvent<RespostaWorker>) => { if (e.data.id === id) { worker!.removeEventListener('message', f); res(e.data); } };
    const falha = (e: ErrorEvent) => { worker!.removeEventListener('error', falha); res({ id, ok: false, erro: e.message || 'o gerador não carregou' }); worker = null; };
    worker!.addEventListener('message', f);
    worker!.addEventListener('error', falha);
    worker!.postMessage({ id, projeto: p, quantidade });
  });
}

function PassoBaixar({ s, muda }: P) {
  const [r, setR] = useState<RespostaWorker | null>(null);
  const [copiado, setCopiado] = useState(false);
  const projeto = useMemo(() => paraProjeto(s), [s.rezas, s.idiomas, s.montagem, s.formato, s.tema, s.destaque, s.semFundo, s.monograma, s.capa, s.qr]);
  useEffect(() => { let vivo = true; setR(null); gera(projeto, s.quantidade).then(x => vivo && setR(x)); return () => { vivo = false; }; }, [projeto, s.quantidade]);
  const aprovado = r?.ok && r.verificacoes?.every(v => v.ok);
  const baixa = async () => {
    const nome = `sanfona-rezas-${(s.capa.nomes || 'projeto').normalize('NFD').replace(/[^\w]+/g, '-').toLowerCase()}.pdf`;
    const blob = new Blob([r!.pdf! as BlobPart], { type: 'application/pdf' });
    // Dentro da página de teste do Claude, o download passa pela capacidade "downloads".
    const cl = (window as any).claude;
    if (cl?.use) {
      try {
        const d = await cl.use('downloads');
        if (d) { await d.save({ filename: nome, data: blob }); return; }
      } catch { /* cai no download normal */ }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = nome;
    a.click(); setTimeout(() => URL.revokeObjectURL(url), 5000);
  };
  return (
    <section>
      <h1>Confira e baixe</h1>
      {!r && <p className="ajuda">Montando a sanfona…</p>}
      {r && !r.ok && <p className="erro">Não deu para montar: {r.erro}</p>}
      {r?.ok && <>
        <Previa pdf={r.pdf!} />
        <ul className="checklist">
          {r.verificacoes!.map(v => <li key={v.n} className={v.ok ? 'ok' : 'falha'}>{v.ok ? '✓' : '✗'} {v.titulo}{v.detalhes.map((d, i) => <small key={i}>{d}</small>)}</li>)}
        </ul>
        {r.avisos?.map((a, i) => <p key={i} className="ajuda">{a}</p>)}
        <p className="aviso">Confira os nomes e as datas antes de imprimir, e peça à gráfica uma prova impressa e dobrada.</p>
        <button className="primario largo" disabled={!aprovado} onClick={baixa}>Baixar PDF para a gráfica</button>
        {!aprovado && <p className="erro">O download fica bloqueado enquanto alguma conferência falhar.</p>}
        <h2>Mensagem para a gráfica</h2>
        <label className="rotulo">Quantidade<input className="campo" type="number" min={1} value={s.quantidade} onChange={e => muda({ quantidade: Math.max(1, Number(e.target.value) || 1) })} /></label>
        <pre className="mensagem">{r.mensagem}</pre>
        <button className="secundario largo" onClick={async () => { try { await navigator.clipboard.writeText(r.mensagem!); } catch { return; } setCopiado(true); setTimeout(() => setCopiado(false), 2000); }}>{copiado ? 'Copiada!' : 'Copiar mensagem'}</button>
        {s.qr && <p className="ajuda">O QR code abre: <a href={linkLeitura(s)} target="_blank" rel="noreferrer">a página das rezas</a>.</p>}
      </>}
    </section>
  );
}

