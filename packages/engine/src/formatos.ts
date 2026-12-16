// Formatos de painel. Medidas tiradas dos PDFs do kit (relatorio_sanfonas.md).
// A folha de impressão é a menor folha comum em que a sanfona aberta, com
// sangria, cabe deitada. Medidas de folha: A3 297 × 420 mm, SRA3 320 × 450 mm
// (ISO 217) e folha longa 330 × 660 mm (citada pela gráfica no kit).

export interface Formato {
  id: string;
  rotulo: string;          // texto simples para a pessoa
  painelL: number;         // mm
  painelA: number;         // mm
  sangria: number;         // mm
  margemTexto: number;     // mm, da borda do painel até a caixa de texto
  origem: string;
  produto?: 'sanfona' | 'livreto' | 'cartao';   // padrão: sanfona
}

export const FORMATOS: Formato[] = [
  { id: 'compacta', rotulo: 'Compacta: 6 × 12,5 cm fechada, cabe em qualquer gráfica', painelL: 60, painelA: 125, sangria: 3, margemTexto: 5, origem: 'Nissim & Liat 42cm_v2' },
  { id: 'classica', rotulo: 'Clássica: 7 × 10,5 cm fechada', painelL: 70, painelA: 105, sangria: 3, margemTexto: 5.5, origem: 'Nissim & Liat 49cm_v2 e a primeira versão de 5 painéis' },
  { id: 'livreto', rotulo: 'Livreto: 7 × 10 cm fechado, 4 páginas', painelL: 70, painelA: 100, sangria: 3, margemTexto: 6, origem: 'livretos do brit Kattan (Tally & Joe; Charles & Leah), 7 × 10 cm dobrado ao meio', produto: 'livreto' },
  { id: 'cartao', rotulo: 'Cartão: 14 × 14 cm, frente e verso', painelL: 140, painelA: 140, sangria: 3, margemTexto: 10, origem: 'página do PDF Reza_Brit_Baby_Matalon.pdf (396,75 pt = 140 mm)', produto: 'cartao' },
  { id: 'grande', rotulo: 'Grande: 7 × 13 cm fechada, letra maior, precisa de folha longa', painelL: 70, painelA: 130, sangria: 3, margemTexto: 6, origem: 'Vivian & Max 49x13cm_v3' },
];

export const formatosDo = (produto: 'sanfona' | 'livreto' | 'cartao') => FORMATOS.filter(f => (f.produto ?? 'sanfona') === produto);

export const FOLHAS = [
  { id: 'A3', l: 420, a: 297, rotulo: 'A3 (29,7 × 42 cm)' },
  { id: 'SRA3', l: 450, a: 320, rotulo: 'SRA3 (32 × 45 cm)' },
  { id: 'longa', l: 660, a: 330, rotulo: 'folha longa (33 × 66 cm)' },
];

export const formato = (id: string) => {
  const f = FORMATOS.find(f => f.id === id);
  if (!f) throw new Error(`formato desconhecido: ${id}`);
  return f;
};

export interface Medidas {
  abertaL: number; abertaA: number;      // mm, sem sangria
  comSangriaL: number; comSangriaA: number;
  folha: (typeof FOLHAS)[number] | null; // menor folha em que cabe
  porFolha: number;                      // sanfonas por folha
}

/** Medidas da sanfona aberta e a folha necessária. Deixa 5 mm de pinça em cada lado da folha. */
export function medidas(f: Formato, N: number): Medidas {
  const abertaL = f.painelL * N, abertaA = f.painelA;
  const comSangriaL = abertaL + 2 * f.sangria, comSangriaA = abertaA + 2 * f.sangria;
  const pinca = 5;
  for (const folha of FOLHAS) {
    const uteisL = folha.l - 2 * pinca, uteisA = folha.a - 2 * pinca;
    if (comSangriaL <= uteisL && comSangriaA <= uteisA) {
      const porFolha = Math.floor(uteisA / comSangriaA) * Math.floor(uteisL / comSangriaL);
      return { abertaL, abertaA, comSangriaL, comSangriaA, folha, porFolha };
    }
  }
  return { abertaL, abertaA, comSangriaL, comSangriaA, folha: null, porFolha: 0 };
}
