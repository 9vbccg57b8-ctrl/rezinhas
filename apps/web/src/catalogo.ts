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

export const EVENTOS = [
  { id: 'casamento', nome: 'Casamento', disponivel: true },
  { id: 'brit-mila', nome: 'Brit milá', disponivel: false },
  { id: 'bar-mitzva', nome: 'Bar/bat mitzvá', disponivel: false },
  { id: 'outro', nome: 'Outro', disponivel: false },
];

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
