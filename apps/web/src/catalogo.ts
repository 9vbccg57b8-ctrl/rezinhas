// Conteúdo e fontes, publicados junto com o site (arquivos estáticos).
import type { RezaCatalogo, Recursos } from '@rezinhas/engine/pdf.ts';
import urlHebraica from '../../../packages/engine/assets/fonts/DavidLibre-Regular.ttf?url';
import urlCorpo from '../../../packages/engine/assets/fonts/CrimsonText-Regular.ttf?url';
import urlTitulo from '../../../packages/engine/assets/fonts/Cardo-Regular.ttf?url';

export interface RezaCompleta extends RezaCatalogo {
  nome: { pt: string; es?: string };
  eventos: string[];
  ordemSugerida: number;
  versoes: Array<RezaCatalogo['versoes'][number] & { avisos?: string[] }>;
}

const arquivos = import.meta.glob('../../../content/rezas/*.json', { eager: true, import: 'default' }) as Record<string, RezaCompleta>;
export const CATALOGO: Record<string, RezaCompleta> = Object.fromEntries(Object.values(arquivos).map(r => [r.id, r]));
export const rezasDoEvento = (evento: string) => Object.values(CATALOGO).filter(r => r.eventos.includes(evento)).sort((a, b) => a.ordemSugerida - b.ordemSugerida);

export const URL_FONTES = { hebraico: urlHebraica, 'Crimson Text': urlCorpo, Cardo: urlTitulo };

export interface Evento { id: string; nome: string; disponivel: boolean; produto?: string; pendentes?: string[] }
export const EVENTOS: Evento[] = [
  { id: 'casamento', nome: 'Casamento', disponivel: true, produto: 'sanfona' },
  // As rezas do brit (tehilim-6 e reza-choro) estão em revisão do hebraico e entram quando os JSON forem aprovados.
  { id: 'brit-mila', nome: 'Brit milá', disponivel: true, produto: 'livreto ou cartão', pendentes: ['Tehilim 6 (Salmo 6)', 'Reza do choro (Yehi Ratson)'] },
  { id: 'bar-mitzva', nome: 'Bar/bat mitzvá', disponivel: false },
  { id: 'outro', nome: 'Outro', disponivel: false },
];

/** Nome da reza na tela, sempre no mesmo padrão (só a primeira letra maiúscula). Não muda o texto que vai no PDF. */
export const nomeNaTela = (n: string) => { const m = n.trim().toLocaleLowerCase('pt-BR'); return m.charAt(0).toLocaleUpperCase('pt-BR') + m.slice(1); };

export const IDIOMAS: Record<string, string> = { he: 'Hebraico', pt: 'Português', es: 'Espanhol' };

let cache: Promise<Recursos> | null = null;
export function carregaRecursos(): Promise<Recursos> {
  cache ??= (async () => {
    const fontes: Recursos['fontes'] = {};
    await Promise.all(Object.entries(URL_FONTES).map(async ([k, u]) => { fontes[k] = new Uint8Array(await (await fetch(u)).arrayBuffer()); }));
    return { catalogo: CATALOGO, fontes };
  })();
  return cache;
}
