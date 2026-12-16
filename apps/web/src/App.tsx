import { useEffect, useMemo, useRef, useState } from 'react';
import { FORMATOS, medidas, formato as getFormato, formatosDo } from '@rezinhas/engine/formatos.ts';
import { TEMAS } from '@rezinhas/engine/temas.ts';
import { dataHebraica, dataCivil } from '@rezinhas/engine/datas.ts';
import type { Projeto } from '@rezinhas/engine/pdf.ts';
import { useProjeto, paineis, produtoDe, type EstadoProjeto } from './estado.ts';
import { EVENTOS, rezasDoEvento, nomeNaTela, emRevisao } from './catalogo.ts';
import type { RespostaWorker, PedidoWorker, ImagemRGBA } from './gerador.worker.ts';
import { Previa } from './Previa.tsx';
import { Sanfona3D, PainelAPainel, recortaPaineis, type Paineis } from './Sanfona3D.tsx';
import * as pdfjs from 'pdfjs-dist';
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
const HEX = /^#[0-9a-f]{6}$/i;
const DESCR_TEMA: Record<string, string> = {
  classico: 'Fundo branco, moldura fina e losangos. Sóbrio, combina com quase tudo.',
  delicado: 'Fundo creme, moldura dupla e raminhos. Mais romântico e suave.',
  moderno: 'Fundo branco, sem moldura, só pontinhos. Limpo e minimalista.',
};

export function App() {
  const [rota, setRota] = useState(location.hash);
  useEffect(() => { const f = () => setRota(location.hash); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  if (rota.startsWith('#/ler')) return <Ler />;
  return <Wizard />;
}

function Wizard() {
  const { s, muda, recomeca } = useProjeto();
  const vai = (p: number) => { muda({ passo: Math.max(0, Math.min(PASSOS.length - 1, p)) }); scrollTo(0, 0); };
  const evento = EVENTOS.find(e => e.id === s.evento);
  const podeSeguir = [!evento?.pendentes, s.rezas.length > 0 && s.idiomas.length > 0, true, true, produtoDe(s) === 'cartao' || !!s.nomeImagem || s.capa.nomes.trim().length > 0, true][s.passo];
  const [apagar, setApagar] = useState(false);
  return (
    <div className="app">
      <header>
        <div className="marca">Rezinhas <span className="teste">versão de teste</span></div>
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
        {s.passo > 0 ? <button className="secundario" onClick={() => vai(s.passo - 1)}>Voltar</button> : <button className="secundario" onClick={() => { if (apagar) { recomeca(); setApagar(false); } else { setApagar(true); setTimeout(() => setApagar(false), 4000); } }}>{apagar ? 'Toque de novo para apagar' : 'Recomeçar'}</button>}
        {s.passo < PASSOS.length - 1 && <button className="primario" disabled={!podeSeguir} onClick={() => vai(s.passo + 1)}>Continuar</button>}
      </nav>
    </div>
  );
}

type P = { s: EstadoProjeto; muda: (p: Partial<EstadoProjeto>) => void };

function PassoEvento({ s, muda }: P) {
  const ev = EVENTOS.find(e => e.id === s.evento);
  return (
    <section>
      <h1>Qual é o evento?</h1>
      <div className="opcoes">
        {EVENTOS.map(e => (
          <button key={e.id} className={'opcao' + (s.evento === e.id ? ' marcada' : '')} disabled={!e.disponivel}
            onClick={() => muda({ evento: e.id, rezas: rezasDoEvento(e.id).map(r => r.id), capa: { ...s.capa, evento: e.nome }, ...(e.produtos.includes(produtoDe(s)) ? {} : { formato: e.formatoPadrao, montagem: 'A' as const }) })}>
            <span>{e.nome}{!e.disponivel ? <small>em breve</small> : e.produto && <small>{e.produto}</small>}</span>
          </button>
        ))}
      </div>
      {ev?.pendentes && (
        <div className="aviso" style={{ marginTop: 16 }}>
          <b>As rezas do {ev.nome.toLowerCase()} estão em revisão.</b>
          <ul>{ev.pendentes.map(n => <li key={n}>{n}</li>)}</ul>
          O hebraico está sendo conferido letra por letra. Assim que for aprovado, você monta aqui o {ev.produto}.
        </div>
      )}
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
            <span>{nomeNaTela(r.nome.pt)}</span>
          </label>
        ))}
      </div>
      <h2>Idiomas</h2>
      <div className="opcoes compactas">
        {COMBOS.map(c => <button key={c.id} className={'opcao' + (combo === c.id ? ' marcada' : '')} onClick={() => muda({ idiomas: c.idiomas, montagem: c.idiomas.length === 2 ? s.montagem : 'A' })}>{c.rotulo}</button>)}
      </div>
      {s.idiomas.length === 2 && produtoDe(s) === 'sanfona' && (
        <label className="item">
          <input type="checkbox" checked={s.montagem === 'B'} onChange={e => muda({ montagem: e.target.checked ? 'B' : 'A' })} />
          <span>Tradução bem atrás de cada reza <small>(usa um painel a mais)</small></span>
        </label>
      )}
      <AvisoRevisao s={s} />
      <div className="medidor" aria-live="polite">
        {!N ? 'Escolha pelo menos uma reza.' : produtoDe(s) === 'livreto' ? <>Vai dar um <b>livreto de 4 páginas</b></> : produtoDe(s) === 'cartao' ? <>Vai dar um <b>cartão frente e verso</b></> : <>Vai dar <b>{N} painéis</b>{med && <> · aberta {Math.round(med.abertaL / 10)} cm</>}</>}
      </div>
    </section>
  );
}

const RECOMENDADO = ['compacta', 'livreto'];
const TXT_FORMATO: Record<string, string> = {
  compacta: 'Estreita e alta. Cabe na mão e na bolsa e sai em qualquer gráfica, 2 por folha.',
  classica: 'Mais larga e mais baixa. Fica mais comprida aberta.',
  grande: 'Mais larga e mais alta, com a letra maior. Precisa de folha longa, que nem toda gráfica tem.',
  livreto: 'Uma folha dobrada ao meio: capa, duas páginas por dentro e a contracapa. Pequeno, cabe na mão.',
  cartao: 'Um cartão quadrado, sem dobra: uma reza de cada lado. Mais fácil de imprimir.',
};

function PassoTamanho({ s, muda }: P) {
  const ev = EVENTOS.find(e => e.id === s.evento);
  const lista = (ev?.produtos ?? ['sanfona']).flatMap(pr => formatosDo(pr));
  const projeto = useMemo(() => paraProjeto(s), [s.rezas, s.idiomas, s.montagem, s.tema]);
  const [med, setMed] = useState<RespostaWorker['medicoes'] | null>(null);
  useEffect(() => { let vivo = true; setMed(null); mede(projeto, lista.map(f => f.id)).then(r => vivo && setMed(r.medicoes ?? [])); return () => { vivo = false; }; }, [projeto, s.evento]);
  const nomeId: Record<string, string> = { he: 'hebraico', pt: 'português', es: 'espanhol' };
  const maior = med?.length ? Math.max(...med.map(m => Math.min(...Object.values(m.menor)))) : 0;
  return (
    <section>
      <h1>Qual tamanho?</h1>
      <p className="ajuda">A letra se ajusta sozinha para as rezas caberem. Quanto maior o tamanho, maior a letra.</p>
      <div className="opcoes">
        {lista.map(f => {
          const me = med?.find(x => x.formato === f.id);
          const m = medidas(f, me?.N ?? paineis({ ...s, formato: f.id }) ?? 7);
          const menorPt = me ? Math.min(...Object.values(me.menor)) : 0;
          return (
            <button key={f.id} className={'opcao grande' + (s.formato === f.id ? ' marcada' : '')} onClick={() => muda({ formato: f.id })}>
              <span className="desenho" style={{ width: f.painelL * 0.5, height: f.painelA * 0.5 }} aria-hidden />
              <span>
                {f.rotulo.split(':')[0]}{RECOMENDADO.includes(f.id) && <em className="selo">Recomendado</em>}
                <small>{(f.painelL / 10).toLocaleString('pt-BR')} × {(f.painelA / 10).toLocaleString('pt-BR')} cm{f.produto === 'cartao' ? '' : ` fechad${f.produto === 'livreto' ? 'o' : 'a'} · ${(m.abertaL / 10).toLocaleString('pt-BR')} cm abert${f.produto === 'livreto' ? 'o' : 'a'}`}</small>
                <small>{TXT_FORMATO[f.id]}</small>
                {me && !me.cabe && <small className="erro">As rezas escolhidas não cabem neste tamanho.</small>}
                <small><b>Letra:</b> {me ? Object.entries(me.menor).map(([k, v]) => `${nomeId[k] ?? k} ${v.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} pt`).join(' · ') + (menorPt === maior && med!.length > 1 ? ' (a maior)' : '') : 'calculando…'}</small>
                <small><b>Gráfica:</b> {m.folha ? `${m.folha.id === 'longa' ? 'precisa de folha longa' : 'folha comum'} ${m.folha.rotulo.replace(/^[^(]*/, '')}, ${m.porFolha} por folha` : 'grande demais para as folhas comuns'}</small>
              </span>
            </button>
          );
        })}
      </div>
      <p className="ajuda">{produtoDe(s) === 'sanfona' ? 'Recomendamos a compacta: é o tamanho que já foi impresso e aprovado, e cabe em qualquer gráfica.' : 'Recomendamos o livreto: é o formato que já foi usado em brit milá, com o Tehilim por dentro.'}</p>
    </section>
  );
}

function CampoCor({ rotulo, valor, padrao, muda, presets }: { rotulo: string; valor: string | null; padrao: string; muda: (c: string | null) => void; presets?: string[] }) {
  const [txt, setTxt] = useState(valor ?? '');
  useEffect(() => setTxt(valor ?? ''), [valor]);
  const atual = valor ?? padrao;
  return (
    <div className="campo-cor">
      <h2>{rotulo}</h2>
      <div className="cores">
        {(presets ?? []).map(c => <button key={c} aria-label={`cor ${c}`} className={'cor' + (atual.toLowerCase() === c ? ' marcada' : '')} style={{ background: c }} onClick={() => muda(c)} />)}
        <label className="cor escolher" style={{ background: atual }} aria-label="escolher outra cor">
          <input type="color" value={atual} onChange={e => muda(e.target.value)} />
        </label>
      </div>
      <div className="linha-cor">
        <input className="campo hex" placeholder={`código, ex.: ${padrao}`} value={txt} maxLength={7} spellCheck={false}
          onChange={e => { let v = e.target.value.trim(); if (v && !v.startsWith('#')) v = '#' + v; setTxt(v); if (HEX.test(v)) muda(v.toLowerCase()); }} />
        {valor && <button className="secundario" onClick={() => muda(null)}>Usar a do tema</button>}
      </div>
      {txt && !HEX.test(txt) && <p className="erro">Use o código com 6 letras ou números, como {padrao}.</p>}
    </div>
  );
}

const hexDe = (rgb: [number, number, number] | null) => rgb ? '#' + rgb.map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('') : '#ffffff';
function contraste(a: string, b: string) {
  const lum = (h: string) => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05);
}

function lerImagem(f: File): Promise<{ b64: string; largura: number; altura: number }> {
  return new Promise(async (res, rej) => {
    const b = new Uint8Array(await f.arrayBuffer());
    let bin = ''; for (let i = 0; i < b.length; i += 4096) bin += String.fromCharCode(...b.subarray(i, i + 4096));
    const url = URL.createObjectURL(f); const im = new Image();
    im.onload = () => { res({ b64: btoa(bin), largura: im.naturalWidth, altura: im.naturalHeight }); URL.revokeObjectURL(url); };
    im.onerror = () => { rej(new Error('não consegui abrir a imagem')); URL.revokeObjectURL(url); };
    im.src = url;
  });
}

/** Abre a imagem, reduz para no máximo 2000 px e manda o gerador procurar texto, desenhos e cores. */
async function analisaConvite(f: File): Promise<RespostaWorker> {
  const url = URL.createObjectURL(f);
  try {
    const im = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('não consegui abrir a imagem')); i.src = url; });
    const k = Math.min(1, 2000 / Math.max(im.naturalWidth, im.naturalHeight));
    const w = Math.round(im.naturalWidth * k), h = Math.round(im.naturalHeight * k);
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const cx = cv.getContext('2d')!; cx.drawImage(im, 0, 0, w, h);
    const d = cx.getImageData(0, 0, w, h);
    return await pede({ id: 0, tipo: 'convite', imagem: { w, h, data: d.data } });
  } finally { URL.revokeObjectURL(url); }
}

function paraB64(im: ImagemRGBA, tipo: 'image/jpeg' | 'image/png'): string {
  const cv = document.createElement('canvas'); cv.width = im.w; cv.height = im.h;
  cv.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(im.data), im.w, im.h), 0, 0);
  return cv.toDataURL(tipo, 0.92).split(',')[1];
}

function PassoVisual({ s, muda }: P) {
  const arquivo = useRef<HTMLInputElement>(null);
  const arqFundo = useRef<HTMLInputElement>(null);
  const [erro, setErro] = useState('');
  const [analisando, setAnalisando] = useState(false);
  const tm = TEMAS.find(t => t.id === s.tema)!;
  const sanfona = produtoDe(s) === 'sanfona';
  const sobe = async (f: File) => {
    setErro('');
    if (f.type !== 'image/png') { setErro('Para o monograma, use uma imagem PNG.'); return; }
    if (f.size > 5 * 1024 * 1024) { setErro('A imagem do monograma precisa ter até 5 MB.'); return; }
    const im = await lerImagem(f);
    muda({ monograma: { tipo: 'imagem', pngBase64: im.b64 } });
  };
  const sobeFundo = async (f: File) => {
    setErro('');
    const tipo = f.type === 'image/png' ? 'png' : f.type === 'image/jpeg' ? 'jpg' : null;
    if (!tipo) { setErro('Para o fundo, use uma imagem PNG ou JPG.'); return; }
    if (f.size > 8 * 1024 * 1024) { setErro('A imagem de fundo precisa ter até 8 MB.'); return; }
    try {
      const im = await lerImagem(f);
      setAnalisando(true);
      const r = await analisaConvite(f);
      setAnalisando(false);
      const c = r.ok ? r.convite : undefined;
      if (c && c.linhas >= 2) {
        // é um convite: usa só os desenhos, as cores dele e oferece o nome para a capa
        muda({
          imagemFundo: { ...im, tipo, modo: 'convite', limpaB64: paraB64(c.limpa, 'image/jpeg') },
          convite: { papel: c.papel, corTexto: c.corTexto, candidatos: c.candidatos.map(k => ({ tipo: k.tipo, pngBase64: paraB64(k.imagem, 'image/png') })) },
          ...(c.corTexto ? { destaque: c.corTexto, corTexto: c.corLegivel } : {}),
          corFundo: c.papel, semFundo: false, nomeImagem: null,
        });
      } else muda({ imagemFundo: { ...im, tipo, modo: s.imagemFundo?.modo === 'inteira' ? 'inteira' : 'painel' }, convite: null, nomeImagem: null });
    } catch (e: any) { setAnalisando(false); setErro(e.message); }
  };
  const corTexto = s.corTexto ?? hexDe(tm.texto);
  const corFundo = s.semFundo ? '#ffffff' : s.corFundo ?? hexDe(tm.fundo);
  const baixoContraste = contraste(corTexto, corFundo) < 4.5;
  return (
    <section>
      <h1>Como vai ficar?</h1>
      <h2>Estilo</h2>
      <div className="opcoes">
        {TEMAS.map(t => (
          <button key={t.id} className={'opcao' + (s.tema === t.id ? ' marcada' : '')} onClick={() => muda({ tema: t.id, destaque: null, corTexto: null, corFundo: null })}>
            <MiniTema t={t} />
            <span>{t.nome}<small>{DESCR_TEMA[t.id]}</small></span>
          </button>
        ))}
      </div>
      <PreviaRapida s={s} />
      <CampoCor rotulo="Cor dos detalhes" valor={s.destaque} padrao={hexDe(tm.destaque)} presets={CORES} muda={c => muda({ destaque: c })} />
      <CampoCor rotulo="Cor da letra" valor={s.corTexto} padrao={hexDe(tm.texto)} presets={['#2a2622', '#1f2a33', '#3b3433']} muda={c => muda({ corTexto: c })} />
      <CampoCor rotulo="Cor do fundo" valor={s.semFundo ? null : s.corFundo} padrao={hexDe(tm.fundo)} presets={['#ffffff', '#fbf7f2', '#f4efe6']} muda={c => muda({ corFundo: c, semFundo: false })} />
      <label className="item">
        <input type="checkbox" checked={s.semFundo} onChange={e => muda({ semFundo: e.target.checked })} />
        <span>Sem cor de fundo <small>(melhor para impressão digital)</small></span>
      </label>
      {baixoContraste && <p className="erro">A letra e o fundo estão com pouco contraste. Pode ficar difícil de ler.</p>}

      <h2>Usar o seu convite (opcional)</h2>
      <p className="ajuda">Envie a imagem do convite (PNG ou JPG). Nós tiramos o texto, guardamos os desenhos e encaixamos no tamanho da rezinha, com a reza no espaço livre do meio. Também serve outra arte de fundo.</p>
      {analisando && <p className="ajuda"><b>Lendo o convite…</b> leva alguns segundos.</p>}
      {s.imagemFundo && !analisando ? <>
        {s.imagemFundo.modo === 'convite' && s.imagemFundo.limpaB64 && <div className="convite-previa">
          <img src={'data:image/jpeg;base64,' + s.imagemFundo.limpaB64} alt="Convite sem o texto" />
          <small>Assim ficou o convite sem o texto. Confira se não sobrou nenhuma letra e se nenhum desenho sumiu.</small>
        </div>}
        <div className="opcoes compactas">
          {s.imagemFundo.limpaB64 && <button className={'opcao' + (s.imagemFundo.modo === 'convite' ? ' marcada' : '')} onClick={() => muda({ imagemFundo: { ...s.imagemFundo!, modo: 'convite' } })}><span>Só os desenhos<small>tiramos o texto do convite</small></span></button>}
          <button className={'opcao' + (s.imagemFundo.modo === 'painel' ? ' marcada' : '')} onClick={() => muda({ imagemFundo: { ...s.imagemFundo!, modo: 'painel' } })}><span>Imagem como está<small>em cada {sanfona ? 'painel' : 'página'}</small></span></button>
          {sanfona && <button className={'opcao' + (s.imagemFundo.modo === 'inteira' ? ' marcada' : '')} onClick={() => muda({ imagemFundo: { ...s.imagemFundo!, modo: 'inteira' } })}><span>Na sanfona inteira<small>uma imagem só, aberta</small></span></button>}
        </div>
        {s.convite && s.convite.candidatos.length > 0 && produtoDe(s) !== 'cartao' && <>
          <h2>Da arte do convite para a capa</h2>
          {s.convite.candidatos.map((k, i) => {
            const usadoNome = s.nomeImagem === k.pngBase64;
            const usadoMono = s.monograma.tipo === 'imagem' && s.monograma.pngBase64 === k.pngBase64;
            return (
              <div key={i} className="recorte">
                <img src={'data:image/png;base64,' + k.pngBase64} alt={k.tipo === 'nome' ? 'Nome recortado do convite' : 'Desenho recortado do convite'} />
                <div className="opcoes compactas">
                  <button className={'opcao' + (usadoNome ? ' marcada' : '')} onClick={() => muda({ nomeImagem: usadoNome ? null : k.pngBase64 })}><span>{usadoNome ? 'Na capa ✓' : 'Usar na capa'}<small>no lugar do nome digitado</small></span></button>
                  {sanfona && <button className={'opcao' + (usadoMono ? ' marcada' : '')} onClick={() => muda({ monograma: usadoMono ? { tipo: 'iniciais', texto: '' } : { tipo: 'imagem', pngBase64: k.pngBase64 } })}><span>{usadoMono ? 'Monograma ✓' : 'Usar como monograma'}<small>na capa da frente</small></span></button>}
                </div>
              </div>
            );
          })}
        </>}
        <p className="ajuda">Imagem de {s.imagemFundo.largura} × {s.imagemFundo.altura} pixels. Fica só neste aparelho.</p>
        <div className="opcoes compactas">
          <button className="secundario" onClick={() => arqFundo.current?.click()}>Trocar imagem</button>
          <button className="secundario" onClick={() => muda({ imagemFundo: null, convite: null, nomeImagem: null })}>Tirar imagem</button>
        </div>
      </> : !analisando && <button className="secundario largo" onClick={() => arqFundo.current?.click()}>Enviar convite ou imagem</button>}
      <input ref={arqFundo} type="file" accept="image/png,image/jpeg" hidden onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; f && sobeFundo(f); }} />

      {sanfona && <>
      <h2>Monograma (capa da frente)</h2>
      <div className="opcoes compactas">
        <button className={'opcao' + (s.monograma.tipo === 'iniciais' ? ' marcada' : '')} onClick={() => muda({ monograma: { tipo: 'iniciais', texto: s.monograma.tipo === 'iniciais' ? s.monograma.texto : '' } })}>Iniciais</button>
        <button className={'opcao' + (s.monograma.tipo === 'imagem' ? ' marcada' : '')} onClick={() => arquivo.current?.click()}>Enviar imagem</button>
      </div>
      <input ref={arquivo} type="file" accept="image/png" hidden onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; f && sobe(f); }} />
      {s.monograma.tipo === 'iniciais'
        ? <input className="campo" maxLength={4} placeholder="Ex.: NL" value={s.monograma.texto} onChange={e => muda({ monograma: { tipo: 'iniciais', texto: e.target.value } })} />
        : <p className="ajuda">Imagem enviada. Ela fica só neste aparelho. Use uma imagem sua ou que você tenha permissão de usar.</p>}
      </>}
      {erro && <p className="erro">{erro}</p>}
    </section>
  );
}

/** Desenho pequeno do estilo: moldura, ornamento e fundo de cada tema. */
function MiniTema({ t }: { t: (typeof TEMAS)[number] }) {
  const d = hexDe(t.destaque), f = t.fundo ? hexDe(t.fundo) : '#ffffff';
  return (
    <svg className="mini" viewBox="0 0 48 80" width="48" height="80" aria-hidden>
      <rect x="0.5" y="0.5" width="47" height="79" rx="2" fill={f} stroke="#d8cfc0" />
      {t.moldura !== 'nenhuma' && <rect x="4" y="4" width="40" height="72" fill="none" stroke={d} strokeWidth="0.8" />}
      {t.moldura === 'dupla' && <rect x="6.5" y="6.5" width="35" height="67" fill="none" stroke={d} strokeWidth="0.5" />}
      {[18, 24, 30, 36, 42, 48, 54].map(y => <line key={y} x1="11" x2="37" y1={y} y2={y} stroke={hexDe(t.texto)} strokeWidth="1.4" opacity=".55" />)}
      <rect x="15" y="11" width="18" height="2.4" fill={hexDe(t.texto)} opacity=".8" />
      {t.ornamento === 'losango' && <path d="M24 62 l3 3 -3 3 -3 -3z M16 65 h5 M27 65 h5" stroke={d} fill={d} strokeWidth=".7" />}
      {t.ornamento === 'ramo' && <path d="M16 66 q8 -6 16 0 M20 64 q-2 -3 1 -4 M28 64 q2 -3 -1 -4" stroke={d} fill="none" strokeWidth=".9" />}
      {t.ornamento === 'pontos' && [19, 24, 29].map(x => <circle key={x} cx={x} cy="65" r="1.2" fill={d} />)}
    </svg>
  );
}

/** Prévia real (do próprio PDF) dos 2 primeiros painéis, para ver o efeito do estilo e das cores. */
function PreviaRapida({ s }: { s: EstadoProjeto }) {
  const projeto = useMemo(() => paraProjeto(s), [s.rezas, s.idiomas, s.montagem, s.formato, s.tema, s.destaque, s.corTexto, s.corFundo, s.semFundo, s.monograma, s.imagemFundo, s.nomeImagem]);
  const tela = useRef<HTMLCanvasElement>(null);
  const [estado, setEstado] = useState('Montando a prévia…');
  useEffect(() => {
    let vivo = true;
    const t = setTimeout(async () => {
      setEstado('Montando a prévia…');
      const r = await gera(projeto, 1, false);
      if (!vivo) return;
      if (!r.ok) { setEstado('Não deu para montar a prévia: ' + r.erro); return; }
      const g = r.geometria!;
      const doc = await pdfjs.getDocument({ data: r.pdf!.slice() }).promise;
      const page = await doc.getPage(1);
      const c = tela.current; if (!c || !vivo) return;
      const n = Math.min(3, g.N);
      const larg = Math.min(c.parentElement!.clientWidth, 600) * (window.devicePixelRatio || 1);
      const esc = larg / (n * g.painel.l);
      const vp = page.getViewport({ scale: esc, offsetX: -g.origem.x * esc, offsetY: -(g.pagina.a - g.origem.y - g.painel.a) * esc });
      c.width = Math.round(n * g.painel.l * esc); c.height = Math.round(g.painel.a * esc);
      await page.render({ canvas: c, viewport: vp }).promise;
      await doc.destroy();
      if (vivo) setEstado('');
    }, 350);
    return () => { vivo = false; clearTimeout(t); };
  }, [projeto]);
  return (
    <div className="previa-rapida">
      <canvas ref={tela} style={{ width: '100%', opacity: estado ? 0.4 : 1 }} />
      <small>{estado || 'Assim ficam os primeiros painéis, já com o seu estilo.'}</small>
    </div>
  );
}

function PassoCapas({ s, muda }: P) {
  const c = s.capa;
  const set = (p: Partial<EstadoProjeto['capa']>) => muda({ capa: { ...c, ...p } });
  const heb = c.data ? dataHebraica(c.data, { aNoite: c.aNoite }) : '';
  if (produtoDe(s) === 'cartao') return (
    <section>
      <h1>O que vai na capa?</h1>
      <p className="ajuda">O cartão não tem capa: cada lado leva uma reza. Pode continuar.</p>
    </section>
  );
  return (
    <section>
      <h1>O que vai na capa?</h1>
      <label className="rotulo">Evento<input className="campo" value={c.evento} onChange={e => set({ evento: e.target.value })} /></label>
      {s.nomeImagem ? <div className="recorte">
        <img src={'data:image/png;base64,' + s.nomeImagem} alt="Nome recortado do convite" />
        <small>Na capa vai o nome recortado do convite.</small>
        <button className="secundario" onClick={() => muda({ nomeImagem: null })}>Digitar o nome</button>
      </div>
      : null}
      {s.nomeImagem ? <label className="rotulo">Nome por escrito (opcional, para o arquivo e a página do QR)<input className="campo" placeholder="Ex.: Baby Kattan" value={c.nomes} onChange={e => set({ nomes: e.target.value })} /></label>
      : <label className="rotulo">Nomes<input className="campo" placeholder="Ex.: Nissim e Liat" value={c.nomes} onChange={e => set({ nomes: e.target.value })} /></label>}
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
    cores: { ...(s.destaque ? { destaque: s.destaque } : {}), ...(s.corTexto ? { texto: s.corTexto } : {}), ...(s.semFundo ? { fundo: null } : s.corFundo ? { fundo: s.corFundo } : {}) },
    // no estilo do convite: hebraico firme (Liberation Serif, com te'amim) e tradução em Poppins, como nos livretos feitos à mão
    fontes: s.imagemFundo?.modo === 'convite' ? { hebraico: 'Liberation Serif', corpo: 'Poppins', titulo: 'Poppins', capa: 'Poppins' } : undefined,
    imagemFundo: !s.imagemFundo ? undefined
      : s.imagemFundo.modo === 'convite' && s.imagemFundo.limpaB64 ? { bytes: b64(s.imagemFundo.limpaB64), tipo: 'jpg', modo: 'convite' }
      : { bytes: b64(s.imagemFundo.b64), tipo: s.imagemFundo.tipo, modo: s.imagemFundo.modo === 'convite' ? 'painel' : s.imagemFundo.modo },
    capa: {
      evento: s.capa.evento, nomes: s.capa.nomes || ' ', data: s.capa.data ? dataCivil(s.capa.data) : '',
      dataHebraica: s.capa.data && s.capa.mostrarHebraica ? dataHebraica(s.capa.data, { aNoite: s.capa.aNoite }) : undefined,
      frase: s.capa.frase || undefined,
      monograma: s.monograma.tipo === 'imagem' ? { tipo: 'imagem', png: b64(s.monograma.pngBase64) } : { tipo: 'iniciais', texto: s.monograma.texto || ' ' },
      imagemNome: s.nomeImagem ? b64(s.nomeImagem) : undefined,
    },
    qr: s.qr ? { url: linkLeitura(s), legenda: 'Leia as rezas no celular' } : undefined,
  };
}

let worker: Worker | null = null;
let seq = 0;
function gera(p: Projeto, quantidade: number, conferir = true): Promise<RespostaWorker> {
  return pede({ id: 0, projeto: p, quantidade, conferir });
}
function mede(p: Projeto, formatos: string[]): Promise<RespostaWorker> {
  return pede({ id: 0, tipo: 'medir', projeto: p, formatos });
}
function pede(pedido: PedidoWorker): Promise<RespostaWorker> {
  worker ??= new Worker(new URL('./gerador.worker.ts', import.meta.url), { type: 'module' });
  const id = ++seq;
  return new Promise(res => {
    const f = (e: MessageEvent<RespostaWorker>) => { if (e.data.id === id) { worker!.removeEventListener('message', f); res(e.data); } };
    const falha = (e: ErrorEvent) => { worker!.removeEventListener('error', falha); res({ id, ok: false, erro: e.message || 'o gerador não carregou' }); worker = null; };
    worker!.addEventListener('message', f);
    worker!.addEventListener('error', falha);
    worker!.postMessage({ ...pedido, id });
  });
}

function PassoBaixar({ s, muda }: P) {
  const [r, setR] = useState<RespostaWorker | null>(null);
  const [copiado, setCopiado] = useState(false);
  const [pn, setPn] = useState<Paineis | null>(null);
  const projeto = useMemo(() => paraProjeto(s), [s.rezas, s.idiomas, s.montagem, s.formato, s.tema, s.destaque, s.corTexto, s.corFundo, s.semFundo, s.monograma, s.imagemFundo, s.nomeImagem, s.capa, s.qr]);
  useEffect(() => { let vivo = true; setR(null); setPn(null); gera(projeto, s.quantidade).then(x => { if (!vivo) return; setR(x); if (x.ok) recortaPaineis(x.pdf!, x.geometria!).then(p => vivo && setPn(p)); }); return () => { vivo = false; }; }, [projeto]);
  useEffect(() => { if (r?.ok) gera(projeto, s.quantidade, false).then(x => x.ok && setR(v => v && { ...v, mensagem: x.mensagem })); }, [s.quantidade]);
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
      {!r && <p className="ajuda">Montando o arquivo…</p>}
      {r && !r.ok && <p className="erro">Não deu para montar: {r.erro}</p>}
      {r?.ok && <>
        {pn ? <Sanfona3D p={pn} livreto={produtoDe(s) === 'livreto'} /> : <p className="ajuda">Montando a prévia em 3D…</p>}
        {pn && <details className="abrir"><summary>Ver painel por painel</summary><PainelAPainel p={pn} /></details>}
        <details className="abrir"><summary>Ver o arquivo da gráfica (frente e verso)</summary><Previa pdf={r.pdf!} /></details>
        <ul className="checklist">
          {r.verificacoes!.map(v => <li key={v.n} className={v.ok ? 'ok' : 'falha'}>{v.ok ? '✓' : '✗'} {v.titulo}{v.detalhes.map((d, i) => <small key={i}>{d}</small>)}</li>)}
        </ul>
        {r.avisos?.map((a, i) => <p key={i} className="ajuda">{a}</p>)}
        <AvisoRevisao s={s} />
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


/** Aviso quando alguma reza escolhida ainda não foi revisada. */
function AvisoRevisao({ s }: { s: EstadoProjeto }) {
  const lista = emRevisao(s.rezas, s.idiomas);
  if (!lista.length) return null;
  const nomeId: Record<string, string> = { he: 'hebraico', pt: 'português', es: 'espanhol' };
  return (
    <p className="aviso revisao">
      <b>Texto em revisão:</b> {lista.map(l => `${nomeNaTela(l.nome)} (${nomeId[l.idioma] ?? l.idioma})`).join(', ')}. Ainda está sendo conferido letra por letra. Confira antes de imprimir.
    </p>
  );
}
