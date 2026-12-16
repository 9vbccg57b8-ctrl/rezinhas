// Estado do projeto, salvo sozinho no aparelho a cada mudança.
import { useEffect, useReducer } from 'react';
import { impoe, impoeLivreto, impoeCartao, type Montagem } from '@rezinhas/engine/imposicao.ts';
import { formato as getFormato } from '@rezinhas/engine/formatos.ts';
import { rezasDoEvento } from './catalogo.ts';

export interface EstadoProjeto {
  versao: 1;
  passo: number;
  evento: string;
  rezas: string[];
  idiomas: string[];     // [frente, verso]
  montagem: Montagem;
  formato: string;
  tema: string;
  /** Grupo escolhido no passo do estilo: uma categoria de molduras, 'simples' (os temas) ou 'convite' (a arte da pessoa). */
  categoria: string;
  /** Moldura pronta (molduras.ts), usada quando a categoria é de molduras. */
  moldura: string | null;
  /** Mostra os campos de cor exata (código). */
  corExata: boolean;
  destaque: string | null;
  corTexto: string | null;
  corFundo: string | null;     // null = a do tema
  semFundo: boolean;
  imagemFundo: {
    b64: string; tipo: 'png' | 'jpg'; modo: 'painel' | 'inteira' | 'convite'; largura: number; altura: number;
    /** Convite sem o texto (JPG), usado no modo 'convite'. */
    limpaB64?: string;
  } | null;
  /** O que foi achado no convite: cores e recortes para a capa. */
  convite: { papel: string; corTexto: string | null; candidatos: Array<{ tipo: 'nome' | 'desenho'; pngBase64: string }> } | null;
  /** Nome recortado do convite (PNG) no lugar do nome digitado, na capa. */
  nomeImagem: string | null;
  monograma: { tipo: 'iniciais'; texto: string } | { tipo: 'imagem'; pngBase64: string };
  capa: { evento: string; nomes: string; data: string; aNoite: boolean; mostrarHebraica: boolean; frase: string };
  qr: boolean;
  quantidade: number;
}

const CHAVE = 'rezinhas:projeto';

export const inicial = (): EstadoProjeto => ({
  versao: 1, passo: 0, evento: 'casamento',
  rezas: rezasDoEvento('casamento').map(r => r.id),
  idiomas: ['pt', 'he'], montagem: 'A', formato: 'compacta', tema: 'classico', categoria: 'flores', moldura: 'rosas-blush', corExata: false,
  destaque: null, corTexto: null, corFundo: null, semFundo: false, imagemFundo: null, convite: null, nomeImagem: null,
  monograma: { tipo: 'iniciais', texto: '' },
  capa: { evento: 'Casamento', nomes: '', data: '', aNoite: false, mostrarHebraica: true, frase: '' },
  qr: false, quantidade: 100,
});

function carrega(): EstadoProjeto {
  try {
    const s = JSON.parse(localStorage.getItem(CHAVE) ?? 'null');
    if (s?.versao === 1) { const e = { ...inicial(), ...s }; return { ...e, passo: Math.min(e.passo, 4) }; }
  } catch { /* projeto salvo corrompido: começa de novo */ }
  return inicial();
}

type Acao = { tipo: 'muda'; parcial: Partial<EstadoProjeto> } | { tipo: 'recomeca' };

function reduz(s: EstadoProjeto, a: Acao): EstadoProjeto {
  if (a.tipo === 'recomeca') return inicial();
  return { ...s, ...a.parcial };
}

export function useProjeto() {
  const [s, d] = useReducer(reduz, undefined, carrega);
  useEffect(() => { try { localStorage.setItem(CHAVE, JSON.stringify(s)); } catch { /* sem espaço: segue sem salvar */ } }, [s]);
  return { s, muda: (parcial: Partial<EstadoProjeto>) => d({ tipo: 'muda', parcial }), recomeca: () => d({ tipo: 'recomeca' }) };
}

/** Painéis por lado, para o medidor do passo 2. */
export function paineis(s: EstadoProjeto): number | null {
  if (!s.rezas.length || !s.idiomas.length) return null;
  try {
    const pedido = { rezas: s.rezas, idiomas: s.idiomas, montagem: s.idiomas.length === 2 ? s.montagem : 'A' as Montagem };
    const pr = produtoDe(s);
    return (pr === 'livreto' ? impoeLivreto(pedido) : pr === 'cartao' ? impoeCartao(pedido) : impoe(pedido)).N;
  } catch { return null; }
}

export function produtoDe(s: EstadoProjeto): 'sanfona' | 'livreto' | 'cartao' {
  try { return getFormato(s.formato).produto ?? 'sanfona'; } catch { return 'sanfona'; }
}

/** Categorias de moldura (as que não são 'simples' nem 'convite'). */
export const usaMoldura = (s: EstadoProjeto) => s.categoria !== 'simples' && s.categoria !== 'convite' && !!s.moldura;
export const usaConvite = (s: EstadoProjeto) => s.categoria === 'convite' && !!s.imagemFundo;
