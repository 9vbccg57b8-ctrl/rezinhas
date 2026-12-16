// Catálogo de letras. Todas são de licença livre (SIL OFL 1.1; Satisfy é Apache 2.0), vindas do
// pacote @fontsource de cada família (npm), com o arquivo LICENSE ao lado em public/fontes/<id>/.

export type GrupoLetra = 'caligrafia' | 'classica' | 'moderna' | 'manuscrita';
export interface Letra {
  id: string; familia: string; rotulo: string; grupo: GrupoLetra;
  peso?: number; italico?: boolean;
  /** Corrige o tamanho aparente (algumas caligrafias são bem menores no mesmo corpo). */
  escala?: number;
  /** Sempre em maiúsculas (Cinzel só tem maiúsculas; outras ficam mais elegantes assim). */
  caixaAlta?: boolean;
  espaco?: number;
}

/** Letras para o destaque (nomes dos noivos, Baby…, título). */
export const LETRAS_DESTAQUE: Letra[] = [
  { id: 'great-vibes', familia: 'Great Vibes', rotulo: 'Clássica', grupo: 'caligrafia', escala: 1 },
  { id: 'pinyon', familia: 'Pinyon Script', rotulo: 'Formal', grupo: 'caligrafia', escala: 0.9 },
  { id: 'parisienne', familia: 'Parisienne', rotulo: 'Parisiense', grupo: 'caligrafia', escala: 0.92 },
  { id: 'allura', familia: 'Allura', rotulo: 'Delicada', grupo: 'caligrafia', escala: 1.08 },
  { id: 'alex-brush', familia: 'Alex Brush', rotulo: 'Pincel', grupo: 'caligrafia', escala: 1 },
  { id: 'italianno', familia: 'Italianno', rotulo: 'Italiana fina', grupo: 'caligrafia', escala: 1.25 },
  { id: 'sacramento', familia: 'Sacramento', rotulo: 'Traço único', grupo: 'caligrafia', escala: 1.15 },
  { id: 'mrs-saint', familia: 'Mrs Saint Delafield', rotulo: 'À mão, elegante', grupo: 'caligrafia', escala: 1.12 },
  { id: 'monsieur', familia: 'Monsieur La Doulaise', rotulo: 'Arabescos', grupo: 'caligrafia', escala: 1.05 },
  { id: 'petit', familia: 'Petit Formal Script', rotulo: 'Cartório', grupo: 'caligrafia', escala: 0.78 },
  { id: 'corinthia', familia: 'Corinthia', rotulo: 'Fina e alta', grupo: 'caligrafia', escala: 1.25 },
  { id: 'windsong', familia: 'WindSong', rotulo: 'Vento', grupo: 'caligrafia', escala: 0.8 },
  { id: 'tangerine', familia: 'Tangerine', rotulo: 'Tangerina', grupo: 'caligrafia', escala: 1.35, peso: 700 },
  { id: 'dancing', familia: 'Dancing Script', rotulo: 'Alegre', grupo: 'manuscrita', escala: 0.9 },
  { id: 'satisfy', familia: 'Satisfy', rotulo: 'Retrô', grupo: 'manuscrita', escala: 0.9 },
  { id: 'pacifico', familia: 'Pacifico', rotulo: 'Redonda, de bebê', grupo: 'manuscrita', escala: 0.72 },
  { id: 'caveat', familia: 'Caveat', rotulo: 'Bilhete', grupo: 'manuscrita', escala: 1 },
  { id: 'amatic', familia: 'Amatic SC', rotulo: 'Giz', grupo: 'manuscrita', escala: 1.05, peso: 700 },
  { id: 'cinzel', familia: 'Cinzel', rotulo: 'Romana', grupo: 'classica', escala: 0.62, caixaAlta: true, espaco: 0.12 },
  { id: 'cormorant', familia: 'Cormorant Garamond', rotulo: 'Garamond', grupo: 'classica', escala: 0.82, peso: 400 },
  { id: 'cormorant-it', familia: 'Cormorant Garamond', rotulo: 'Garamond itálica', grupo: 'classica', escala: 0.85, italico: true },
  { id: 'playfair-it', familia: 'Playfair Display', rotulo: 'Revista', grupo: 'classica', escala: 0.72, italico: true },
  { id: 'bodoni', familia: 'Bodoni Moda', rotulo: 'Bodoni', grupo: 'classica', escala: 0.62, caixaAlta: true, espaco: 0.1 },
  { id: 'marcellus', familia: 'Marcellus', rotulo: 'Marcellus', grupo: 'classica', escala: 0.62, caixaAlta: true, espaco: 0.08 },
  { id: 'italiana', familia: 'Italiana', rotulo: 'Fina moderna', grupo: 'moderna', escala: 0.7, caixaAlta: true, espaco: 0.12 },
  { id: 'josefin', familia: 'Josefin Sans', rotulo: 'Geométrica', grupo: 'moderna', escala: 0.6, caixaAlta: true, peso: 300, espaco: 0.14 },
  { id: 'quicksand', familia: 'Quicksand', rotulo: 'Arredondada', grupo: 'moderna', escala: 0.66, peso: 500 },
];

/** Letras para o resto do texto. */
export const LETRAS_TEXTO: Letra[] = [
  { id: 'cormorant', familia: 'Cormorant Garamond', rotulo: 'Garamond', grupo: 'classica', peso: 500, escala: 1.12 },
  { id: 'cinzel', familia: 'Cinzel', rotulo: 'Romana', grupo: 'classica', caixaAlta: true, escala: 0.9 },
  { id: 'marcellus', familia: 'Marcellus', rotulo: 'Marcellus', grupo: 'classica', escala: 1 },
  { id: 'libre-baskerville', familia: 'Libre Baskerville', rotulo: 'Baskerville', grupo: 'classica', escala: 0.88 },
  { id: 'forum', familia: 'Forum', rotulo: 'Fórum', grupo: 'classica', escala: 1.1 },
  { id: 'montserrat', familia: 'Montserrat', rotulo: 'Moderna', grupo: 'moderna', peso: 400, escala: 0.9 },
  { id: 'josefin', familia: 'Josefin Sans', rotulo: 'Geométrica', grupo: 'moderna', peso: 400, escala: 1 },
  { id: 'raleway', familia: 'Raleway', rotulo: 'Raleway', grupo: 'moderna', peso: 400, escala: 0.95 },
  { id: 'jost', familia: 'Jost', rotulo: 'Jost', grupo: 'moderna', peso: 400, escala: 1 },
  { id: 'lato', familia: 'Lato', rotulo: 'Lato', grupo: 'moderna', peso: 400, escala: 0.98 },
  { id: 'quicksand', familia: 'Quicksand', rotulo: 'Arredondada', grupo: 'moderna', peso: 500, escala: 1 },
  { id: 'amatic', familia: 'Amatic SC', rotulo: 'Giz', grupo: 'manuscrita', peso: 700, escala: 1.45 },
];

/** Letra hebraica para o בס״ד, combinando com o texto (serifada ou sem serifa). */
export const hebraicaPara = (l: Letra) => (l.grupo === 'moderna' || l.grupo === 'manuscrita' ? 'Heebo' : 'Frank Ruhl Libre');

export const letraDestaque = (id: string) => LETRAS_DESTAQUE.find(l => l.id === id) ?? LETRAS_DESTAQUE[0];
export const letraTexto = (id: string) => LETRAS_TEXTO.find(l => l.id === id) ?? LETRAS_TEXTO[0];

export function css(l: Letra, tam: number, pesoExtra?: number) {
  return `${l.italico ? 'italic ' : ''}${pesoExtra ?? l.peso ?? 400} ${tam.toFixed(2)}px "${l.familia}"`;
}

let folha: Promise<void> | null = null;
/** Carrega o CSS das fontes uma vez (as fontes em si só baixam quando usadas). */
export function carregaCssFontes(base = './') {
  if (folha) return folha;
  folha = new Promise<void>((ok) => {
    if (typeof document === 'undefined') return ok();
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = base + 'fontes/fontes.css'; l.onload = () => ok(); l.onerror = () => ok(); document.head.appendChild(l);
  });
  return folha;
}
/** Garante que as letras usadas estejam baixadas antes de desenhar no canvas. */
export async function garanteLetras(letras: Letra[], hebraico: string[] = []) {
  await carregaCssFontes();
  if (typeof document === 'undefined' || !document.fonts) return;
  const pedidos = letras.map(l => document.fonts.load(css(l, 40), 'AaÇçãé&0123456789')).concat(hebraico.map(f => document.fonts.load(`400 40px "${f}"`, 'בס״ד')));
  await Promise.all(pedidos.map(p => p.catch(() => [])));
}
