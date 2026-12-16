// Convites digitais para o WhatsApp: escolher o tipo, escrever, escolher o visual, ajustar e enviar.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { TIPOS, tipoPorId, type Valores, type Campo } from './tipos.ts';
import { TEMAS, MODELOS, modelosDoTema, modeloPorId } from './modelos.ts';
import { FORMATOS, formatoPorId, valoresPara, BSD, paletaFinal, type Ajustes, type Pedido } from './render.ts';
import { LETRAS_DESTAQUE, LETRAS_TEXTO, carregaCssFontes, letraDestaque, letraTexto, type Letra } from './fontes.ts';
import { MONOGRAMAS } from './monogramas.ts';
import { desenhaEm, imagem, pdf, baixa, compartilha } from './exportar.ts';
import './convites.css';

const CHAVE = 'rezinhas-convite-v1';
const PASSOS = ['Tipo', 'Texto', 'Visual', 'Enviar'];
interface Estado { passo: number; tipo: string; valores: Record<string, Valores>; ajustes: Ajustes; tema: string }
const inicial = (): Estado => ({ passo: 0, tipo: 'casamento', valores: {}, ajustes: { modelo: 'sanfona-rosas-blush', formato: 'a5' }, tema: 'flores' });

function useEstado() {
  const [s, set] = useState<Estado>(() => { try { const x = JSON.parse(localStorage.getItem(CHAVE) ?? ''); return { ...inicial(), ...x }; } catch { return inicial(); } });
  useEffect(() => { try { localStorage.setItem(CHAVE, JSON.stringify(s)); } catch { /* sem espaço: segue sem salvar */ } }, [s]);
  return { s, muda: (p: Partial<Estado>) => set(a => ({ ...a, ...p })), aj: (p: Partial<Ajustes>) => set(a => ({ ...a, ajustes: { ...a.ajustes, ...p } })), zera: () => set(inicial()) };
}

// desenha uma miniatura por vez, para o celular não travar
let fila: Promise<unknown> = Promise.resolve();
function Desenho({ pedido, largura, className, onClick, rotulo }: { pedido: Pedido; largura: number; className?: string; onClick?: () => void; rotulo?: string }) {
  const ref = useRef<HTMLCanvasElement>(null); const chave = JSON.stringify(pedido) + largura;
  const [pronto, setPronto] = useState(false);
  useEffect(() => {
    let vivo = true; setPronto(false);
    const dpr = Math.min(3, window.devicePixelRatio || 1); const esc = Math.min(1.5, largura * dpr / 1080);
    fila = fila.then(() => vivo && ref.current ? desenhaEm(pedido, esc, ref.current).then(() => vivo && setPronto(true)) : null).catch(() => {});
    return () => { vivo = false; };
  }, [chave]); // eslint-disable-line react-hooks/exhaustive-deps
  const f = formatoPorId(pedido.ajustes.formato);
  const c = <canvas ref={ref} className={'desenho-convite' + (pronto ? ' pronto' : '')} style={{ width: largura, height: largura * f.H / f.W }} aria-label={rotulo} />;
  return onClick ? <button type="button" className={className} onClick={onClick} aria-label={rotulo}>{c}</button> : <div className={className}>{c}</div>;
}

export function Convites() {
  const { s, muda, aj, zera } = useEstado();
  useEffect(() => { carregaCssFontes(); }, []);
  const tipo = tipoPorId(s.tipo); const v = s.valores[s.tipo] ?? {};
  const vai = (p: number) => { muda({ passo: Math.max(0, Math.min(PASSOS.length - 1, p)) }); scrollTo(0, 0); };
  const [apagar, setApagar] = useState(false);
  return (
    <div className="app convites">
      <header>
        <div className="topo"><a className="voltar-inicio" href="#/" onClick={() => scrollTo(0, 0)} aria-label="Voltar para a tela inicial">← Início</a><div className="marca">Rezinhas · Convites <span className="teste">versão de teste</span></div></div>
        <ol className="progresso" aria-label="Passos">
          {PASSOS.map((p, i) => <li key={p} className={i === s.passo ? 'atual' : i < s.passo ? 'feito' : ''} aria-current={i === s.passo ? 'step' : undefined} onClick={() => i < s.passo && vai(i)}>{p}</li>)}
        </ol>
      </header>
      <main>
        {s.passo === 0 && <PassoTipo s={s} escolhe={id => { const t = tipoPorId(id); const ms = modelosDoTema(t.temaSugerido); const mudaModelo = s.tipo !== id; muda({ tipo: id, passo: 1, tema: mudaModelo ? t.temaSugerido : s.tema, ajustes: mudaModelo ? { ...s.ajustes, modelo: ms[0].id, monograma: undefined, iniciais: undefined } : s.ajustes }); scrollTo(0, 0); }} />}
        {s.passo === 1 && <PassoTexto s={s} v={v} muda={x => muda({ valores: { ...s.valores, [s.tipo]: { ...v, ...x } } })} aj={aj} />}
        {s.passo === 2 && <PassoVisual s={s} v={v} muda={muda} aj={aj} />}
        {s.passo === 3 && <PassoEnviar s={s} v={v} aj={aj} vai={vai} />}
      </main>
      <nav className="rodape">
        {s.passo > 0 ? <button className="secundario" onClick={() => vai(s.passo - 1)}>Voltar</button>
          : <button className="secundario" onClick={() => { if (apagar) { zera(); setApagar(false); } else { setApagar(true); setTimeout(() => setApagar(false), 4000); } }}>{apagar ? 'Toque de novo para apagar' : 'Recomeçar'}</button>}
        {s.passo > 0 && s.passo < PASSOS.length - 1 && <button className="primario" onClick={() => vai(s.passo + 1)}>Continuar</button>}
        {s.passo === 0 && <span />}
      </nav>
      {tipo && null}
    </div>
  );
}

function PassoTipo({ s, escolhe }: { s: Estado; escolhe: (id: string) => void }) {
  return (
    <section>
      <h1>O que você vai convidar?</h1>
      <p className="ajuda">O convite sai como imagem para mandar no WhatsApp, e também em PDF.</p>
      <div className="tipos">
        {TIPOS.map(t => (
          <button key={t.id} className={'tipo' + (s.tipo === t.id && s.valores[t.id] ? ' marcada' : '')} onClick={() => escolhe(t.id)}>
            <span className="icone" aria-hidden>{t.icone}</span><b>{t.nome}</b><small>{t.descricao}</small>
          </button>
        ))}
      </div>
    </section>
  );
}

function CampoForm({ c, valor, muda }: { c: Campo; valor: string; muda: (x: string) => void }) {
  const id = 'c-' + c.id;
  return (
    <label className="rotulo" htmlFor={id}>{c.rotulo}
      {c.tipo === 'area'
        ? <textarea id={id} className="campo" rows={3} value={valor} placeholder={c.exemplo} onChange={e => muda(e.target.value)} />
        : <input id={id} className="campo" type={c.tipo === 'data' ? 'date' : c.tipo === 'hora' ? 'time' : 'text'} value={valor} placeholder={c.tipo === 'texto' ? 'Ex.: ' + c.exemplo : undefined} onChange={e => muda(e.target.value)} autoComplete="off" />}
      {c.ajuda && <small className="dica">{c.ajuda}</small>}
    </label>
  );
}

function PassoTexto({ s, v, muda, aj }: { s: Estado; v: Valores; muda: (x: Valores) => void; aj: (p: Partial<Ajustes>) => void }) {
  const t = tipoPorId(s.tipo); const [mais, setMais] = useState(false);
  const valor = (c: Campo) => v[c.id] ?? (c.padrao ? c.exemplo : '');
  const pedido: Pedido = { tipo: s.tipo, valores: v, ajustes: s.ajustes, completar: true };
  const extras = t.campos.filter(c => c.extra);
  return (
    <section>
      <h1>{t.icone} {t.nome}</h1>
      <p className="ajuda">Escreva só o que quiser no convite. O que ficar em branco não aparece.</p>
      <div className="previa-mini"><Desenho pedido={pedido} largura={112} rotulo="Prévia do convite" /><small>Prévia. Os campos em branco aparecem com um exemplo até você preencher.</small></div>
      {t.campos.filter(c => !c.extra).map(c => <CampoForm key={c.id} c={c} valor={valor(c)} muda={x => muda({ [c.id]: x })} />)}
      <label className="item"><input type="checkbox" checked={s.ajustes.bsd !== false} onChange={e => aj({ bsd: e.target.checked })} /><span>Colocar <span lang="he" dir="rtl">{BSD}</span> no alto</span></label>
      {extras.length > 0 && <button className="secundario largo" onClick={() => setMais(!mais)} aria-expanded={mais}>{mais ? 'Menos opções' : 'Mudar as frases do convite'}</button>}
      {mais && extras.map(c => <CampoForm key={c.id} c={c} valor={valor(c)} muda={x => muda({ [c.id]: x })} />)}
    </section>
  );
}

function PassoVisual({ s, v, muda, aj }: { s: Estado; v: Valores; muda: (p: Partial<Estado>) => void; aj: (p: Partial<Ajustes>) => void }) {
  const lista = modelosDoTema(s.tema);
  const largura = Math.min(250, Math.floor((Math.min(innerWidth, 560) - 16 * 2 - 12) / 2));
  return (
    <section>
      <h1>Escolha o visual</h1>
      <p className="ajuda">Primeiro o tema, depois o modelo. Letra, cor e tamanho você ajusta no próximo passo.</p>
      <div className="temas" role="tablist">
        {TEMAS.map(t => <button key={t.id} role="tab" aria-selected={s.tema === t.id} className={'chip' + (s.tema === t.id ? ' marcada' : '')} onClick={() => muda({ tema: t.id })}>{t.nome}</button>)}
      </div>
      <p className="ajuda pequena">{TEMAS.find(t => t.id === s.tema)?.descricao}</p>
      <div className="grade-modelos">
        {lista.map(m => (
          <div key={m.id} className={'modelo' + (s.ajustes.modelo === m.id ? ' marcada' : '')}>
            <Desenho pedido={{ tipo: s.tipo, valores: v, completar: true, ajustes: { ...s.ajustes, modelo: m.id, letraDestaque: undefined, letraTexto: undefined, monograma: undefined, cor: undefined, data: undefined } }} largura={largura}
              onClick={() => { aj({ modelo: m.id, letraDestaque: undefined, letraTexto: undefined, monograma: undefined, cor: undefined, data: undefined }); }} rotulo={m.nome} />
            <span>{m.nome}{m.origem === 'sanfona' && <small className="igual">igual à sanfona</small>}</span>
          </div>
        ))}
      </div>
      <p className="ajuda pequena">{MODELOS.length} modelos em {TEMAS.length} temas, todos desenhados aqui, sem imagens de terceiros.</p>
    </section>
  );
}

function Painel({ titulo, valor, children, aberto, abre }: { titulo: string; valor: string; children: ReactNode; aberto: boolean; abre: () => void }) {
  return (
    <div className={'painel' + (aberto ? ' aberto' : '')}>
      <button className="painel-topo" onClick={abre} aria-expanded={aberto}><span>{titulo}</span><small>{valor}</small><span aria-hidden>{aberto ? '–' : '+'}</span></button>
      {aberto && <div className="painel-corpo">{children}</div>}
    </div>
  );
}

const amostraNome = (v: Valores, t: ReturnType<typeof tipoPorId>) => { const l = t.linhas.find(x => x.papel === 'destaque'); const vv = valoresPara(t, v, true); return (l?.texto ? l.texto(vv) : vv[l?.campo ?? ''] ?? '') || 'Ana & Daniel'; };

function PassoEnviar({ s, v, aj, vai }: { s: Estado; v: Valores; aj: (p: Partial<Ajustes>) => void; vai: (p: number) => void }) {
  const t = tipoPorId(s.tipo); const m = modeloPorId(s.ajustes.modelo);
  const [aberto, setAberto] = useState<string>('');
  const [msg, setMsg] = useState(''); const [ocupado, setOcupado] = useState('');
  const pedido: Pedido = { tipo: s.tipo, valores: v, ajustes: s.ajustes };
  const vv = valoresPara(t, v, false);
  const faltam = t.campos.filter(c => !c.extra && !vv[c.id] && c.exemplo && !['obs', 'homenageados', 'homenagem'].includes(c.id)).map(c => c.rotulo.toLowerCase());
  const ld = letraDestaque(s.ajustes.letraDestaque ?? m.letraDestaque), lt = letraTexto(s.ajustes.letraTexto ?? m.letraTexto);
  const mono = MONOGRAMAS.find(x => x.id === (s.ajustes.monograma ?? (t.monograma ? m.monograma : 'nenhum'))) ?? MONOGRAMAS[0];
  const p = paletaFinal(m, s.ajustes.cor);
  const nome = amostraNome(v, t);
  const larg = Math.min(innerWidth - 32, 420);
  const abre = (id: string) => setAberto(aberto === id ? '' : id);
  const usaData = t.linhas.some(l => l.papel === 'data' && !l.campo);

  async function acao(qual: 'whats' | 'img' | 'pdf') {
    setOcupado(qual); setMsg('');
    try {
      if (qual === 'pdf') { await baixa(await pdf(pedido)); setMsg('PDF baixado.'); return; }
      const f = await imagem(pedido);
      if (qual === 'whats') {
        const r = await compartilha(f);
        if (r === 'sem-suporte') { await baixa(f); setMsg('Este aparelho não abre o menu de compartilhar daqui. A imagem foi baixada: no WhatsApp, toque no clipe (ou no +) e escolha a imagem.'); }
        else if (r === 'ok') setMsg('Pronto! Escolha a conversa no WhatsApp.');
      } else { await baixa(f); setMsg('Imagem baixada. Ela fica na galeria ou em Downloads.'); }
    } catch (e) { setMsg('Não deu certo: ' + (e as Error).message); } finally { setOcupado(''); }
  }

  const CORES = [...new Set([m.paleta.destaque, m.paleta.tinta, '#a08a4a', '#1f3366', '#5f7d57', '#b0506e', '#7a5ea8', '#2a2622'])];
  return (
    <section>
      <h1>Ajuste e envie</h1>
      <Desenho pedido={pedido} largura={larg} className="previa-grande" rotulo="Seu convite" />
      {faltam.length > 0 && <div className="aviso">Ainda está em branco: {faltam.join(', ')}. <button className="link" onClick={() => vai(1)}>Preencher</button></div>}

      <div className="paineis">
        <Painel titulo="Letra dos nomes" valor={ld.rotulo} aberto={aberto === 'ld'} abre={() => abre('ld')}>
          {(['caligrafia', 'manuscrita', 'classica', 'moderna'] as const).map(g => (
            <div key={g}><h3>{{ caligrafia: 'Caligrafia', manuscrita: 'Escrita à mão', classica: 'Clássica', moderna: 'Moderna' }[g]}</h3>
              <div className="letras">{LETRAS_DESTAQUE.filter(l => l.grupo === g).map(l => <BotaoLetra key={l.id} l={l} texto={nome} marcada={l.id === ld.id} onClick={() => aj({ letraDestaque: l.id })} tam={26} />)}</div></div>
          ))}
        </Painel>
        <Painel titulo="Letra do texto" valor={lt.rotulo} aberto={aberto === 'lt'} abre={() => abre('lt')}>
          <div className="letras">{LETRAS_TEXTO.map(l => <BotaoLetra key={l.id} l={l} texto={l.caixaAlta || m.caixaAlta ? 'CONVIDAM PARA' : 'convidam para'} marcada={l.id === lt.id} onClick={() => aj({ letraTexto: l.id })} tam={16} />)}</div>
        </Painel>
        {t.linhas.some(l => l.papel === 'monograma') && (
          <Painel titulo="Monograma" valor={mono.nome} aberto={aberto === 'mono'} abre={() => abre('mono')}>
            <div className="monos">{MONOGRAMAS.map(x => (
              <div key={x.id} className={'mono' + (x.id === mono.id ? ' marcada' : '')}>
                {x.id === 'nenhum' ? <button className="sem" onClick={() => aj({ monograma: 'nenhum' })}>Sem</button>
                  : <MiniMono pedido={pedido} estilo={x.id} onClick={() => aj({ monograma: x.id })} />}
                <span>{x.nome}</span>
              </div>))}</div>
            <label className="rotulo">Iniciais <small>(vazio: tiradas dos nomes)</small>
              <input className="campo" maxLength={2} value={s.ajustes.iniciais ?? ''} placeholder={t.iniciais(valoresPara(t, v, true)).join('')} onChange={e => aj({ iniciais: e.target.value.toUpperCase() })} /></label>
          </Painel>
        )}
        <Painel titulo="Cor das letras" valor={s.ajustes.cor ? s.ajustes.cor.toUpperCase() : 'a do modelo'} aberto={aberto === 'cor'} abre={() => abre('cor')}>
          <div className="cores">
            <button className={'cor' + (!s.ajustes.cor ? ' marcada' : '')} style={{ background: m.paleta.destaque }} onClick={() => aj({ cor: undefined })} aria-label="Cor do modelo" />
            {CORES.slice(1).map(c => <button key={c} className={'cor' + (s.ajustes.cor === c ? ' marcada' : '')} style={{ background: c }} onClick={() => aj({ cor: c })} aria-label={'Cor ' + c} />)}
          </div>
          <CorExata cor={s.ajustes.cor} muda={c => aj({ cor: c })} />
          {s.ajustes.cor && contrasteBaixo(p.tinta, m.paleta.papel) && <p className="aviso">Essa cor fica clara demais neste fundo e pode ficar difícil de ler.</p>}
        </Painel>
        {usaData && (
          <Painel titulo="Jeito da data" valor={{ barras: '14.03 | domingo', extenso: 'Por extenso', tripla: 'Dia em destaque', grande: 'Grande' }[s.ajustes.data ?? m.data]} aberto={aberto === 'data'} abre={() => abre('data')}>
            <div className="opcoes compactas">{([['barras', '14.03 | domingo | 19h30'], ['extenso', 'Domingo, 14 de março'], ['tripla', 'domingo  14  março'], ['grande', '14/3 - 19:30']] as const).map(([id, r]) => <button key={id} className={'opcao' + ((s.ajustes.data ?? m.data) === id ? ' marcada' : '')} onClick={() => aj({ data: id })}>{r}</button>)}</div>
          </Painel>
        )}
        <Painel titulo="Tamanho" valor={formatoPorId(s.ajustes.formato).nome} aberto={aberto === 'tam'} abre={() => abre('tam')}>
          <div className="formatos">{FORMATOS.map(f => (
            <button key={f.id} className={'opcao' + (s.ajustes.formato === f.id ? ' marcada' : '')} onClick={() => aj({ formato: f.id })}>
              <span className="ret" style={{ width: 30, height: 30 * f.H / f.W }} aria-hidden /><span>{f.nome}<small>{f.descricao}</small></span>
            </button>))}</div>
        </Painel>
      </div>

      <div className="enviar">
        <button className="primario largo whats" disabled={!!ocupado} onClick={() => acao('whats')}>{ocupado === 'whats' ? 'Preparando…' : 'Enviar no WhatsApp'}</button>
        <div className="dois">
          <button className="secundario" disabled={!!ocupado} onClick={() => acao('img')}>{ocupado === 'img' ? 'Preparando…' : 'Baixar imagem'}</button>
          <button className="secundario" disabled={!!ocupado} onClick={() => acao('pdf')}>{ocupado === 'pdf' ? 'Preparando…' : 'Baixar PDF'}</button>
        </div>
        {msg && <p className="ajuda" role="status">{msg}</p>}
        <p className="ajuda pequena">A imagem sai com 2160 px de largura. No WhatsApp, mande em HD para ficar nítida.</p>
      </div>
    </section>
  );
}

const contrasteBaixo = (a: string, b: string) => { const l = (h: string) => { const [r, g, bb] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(x => x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * bb; }; const [x, y] = [l(a), l(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) < 3; };

function BotaoLetra({ l, texto, marcada, onClick, tam }: { l: Letra; texto: string; marcada: boolean; onClick: () => void; tam: number }) {
  return (
    <button className={'letra' + (marcada ? ' marcada' : '')} onClick={onClick}>
      <span style={{ fontFamily: `"${l.familia}"`, fontWeight: l.peso ?? 400, fontStyle: l.italico ? 'italic' : 'normal', fontSize: tam * (l.escala ?? 1), letterSpacing: l.espaco ? l.espaco + 'em' : undefined, textTransform: l.caixaAlta ? 'uppercase' : undefined }}>{texto}</span>
      <small>{l.rotulo}</small>
    </button>
  );
}

function MiniMono({ pedido, estilo, onClick }: { pedido: Pedido; estilo: string; onClick: () => void }) {
  // mostra o monograma desenhado no próprio papel do modelo
  const p: Pedido = useMemo(() => ({ tipo: 'agradecimento', valores: { saudacao: '', mensagem: '', assinatura: '' }, ajustes: { ...pedido.ajustes, monograma: estilo, formato: 'quadrado', bsd: false, iniciais: pedido.ajustes.iniciais || tipoPorId(pedido.tipo).iniciais(valoresPara(tipoPorId(pedido.tipo), pedido.valores, true)).join('') } }), [pedido, estilo]);
  return <Desenho pedido={p} largura={72} onClick={onClick} rotulo={'Monograma ' + estilo} />;
}

function CorExata({ cor, muda }: { cor?: string; muda: (c?: string) => void }) {
  const [ligado, setLigado] = useState(!!cor && !['#a08a4a', '#1f3366', '#5f7d57', '#b0506e', '#7a5ea8', '#2a2622'].includes(cor));
  const [txt, setTxt] = useState(cor ?? '');
  return (
    <div className="cor-exata">
      <label className="item"><input type="checkbox" checked={ligado} onChange={e => setLigado(e.target.checked)} /><span>Escolher cor exata</span></label>
      {ligado && (
        <div className="linha-cor">
          <input type="color" value={/^#[0-9a-f]{6}$/i.test(txt) ? txt : '#8a6a2f'} onChange={e => { setTxt(e.target.value); muda(e.target.value); }} aria-label="Escolher a cor" />
          <input className="campo" value={txt} placeholder="#8A6A2F" maxLength={7} onChange={e => { let x = e.target.value.trim(); if (x && !x.startsWith('#')) x = '#' + x; setTxt(x); if (/^#[0-9a-f]{6}$/i.test(x)) muda(x.toLowerCase()); }} aria-label="Código da cor" />
        </div>
      )}
      {ligado && <small className="dica">Cole o código da cor (ex.: #8A6A2F) ou toque no quadrado para escolher.</small>}
    </div>
  );
}
