// Tipos de convite: os campos que a pessoa preenche e a ordem em que aparecem no convite.
// Cada tipo foi pensado a partir dos convites de referência: quem convida, a frase, o destaque
// (nomes ou "Baby ..."), a data e o lugar. Todos os textos de exemplo são fictícios.

/** Papel de cada linha no convite. O papel decide a letra, o tamanho e o espaço em volta. */
export type Papel =
  | 'bsd'        // בס״ד, pequeno no canto
  | 'monograma'
  | 'colunas'    // dois nomes lado a lado (pais do noivo | pais da noiva; avós)
  | 'convidam'   // frase curta em caixa alta espaçada
  | 'frase'      // frase em texto corrido
  | 'titulo'     // nome do evento (Kidush de Shabat, Bar Mitzvá)
  | 'destaque'   // nomes dos noivos, Baby ..., nome do homenageado
  | 'destaque2'  // segunda linha do destaque, menor (nome da massechet)
  | 'data'
  | 'info'       // local, endereço
  | 'detalhe'    // horários, observações, traje
  | 'mensagem'   // texto longo do agradecimento
  | 'assinatura'
  | 'divisor';

export type TipoCampo = 'texto' | 'area' | 'data' | 'hora';
export interface Campo {
  id: string; rotulo: string; tipo: TipoCampo; exemplo: string; ajuda?: string;
  /** Campo que a pessoa raramente muda: fica em "Mais opções". */
  extra?: boolean;
  /** O exemplo já é o texto padrão (frases do convite), e não um nome fictício. */
  padrao?: boolean;
}
export interface Linha { papel: Papel; campo?: string; campo2?: string; texto?: (v: Valores) => string; opcional?: boolean }
export type Valores = Record<string, string>;

export interface TipoConvite {
  id: string; nome: string; icone: string; descricao: string;
  campos: Campo[];
  linhas: Linha[];
  /** Iniciais do monograma, a partir dos campos. */
  iniciais: (v: Valores) => string[];
  temaSugerido: string;
  monograma: boolean;
}

const DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export function partesData(iso: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); if (!m) return null;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return { dia: +m[3], mes: +m[2], ano: +m[1], semana: DIAS[d.getUTCDay()], nomeMes: MESES[+m[2] - 1] };
}
export const horaBonita = (h: string) => { const m = /^(\d{1,2}):(\d{2})$/.exec(h || ''); if (!m) return h || ''; return m[2] === '00' ? `${+m[1]}h` : `${+m[1]}h${m[2]}`; };

/** Iniciais: primeira letra de cada nome, sem acento. */
export const inicial = (s: string) => (s || '').trim().replace(/^(baby|bebê)\s+/i, '').normalize('NFD').replace(/[̀-ͯ]/g, '').charAt(0).toUpperCase();
const sobrenome = (s: string) => { const p = (s || '').trim().split(/\s+/); return p[p.length - 1] || ''; };

const CAMPO_DATA: Campo = { id: 'data', rotulo: 'Data', tipo: 'data', exemplo: '2027-03-14' };
const CAMPO_HORA: Campo = { id: 'hora', rotulo: 'Horário', tipo: 'hora', exemplo: '19:30' };
const CAMPO_LOCAL: Campo = { id: 'local', rotulo: 'Local', tipo: 'texto', exemplo: 'Salão de festas', ajuda: 'Nome do salão ou da sinagoga' };
const CAMPO_END: Campo = { id: 'endereco', rotulo: 'Endereço', tipo: 'texto', exemplo: 'Rua das Acácias, 120' };

export const TIPOS: TipoConvite[] = [
  {
    id: 'casamento', nome: 'Casamento', icone: '💍', descricao: 'Pais dos noivos, nomes, data e local', temaSugerido: 'flores', monograma: true,
    campos: [
      { id: 'noiva', rotulo: 'Nome da noiva', tipo: 'texto', exemplo: 'Ana' },
      { id: 'noivo', rotulo: 'Nome do noivo', tipo: 'texto', exemplo: 'Daniel' },
      { id: 'pais1', rotulo: 'Pais da noiva', tipo: 'texto', exemplo: 'Sara e David Levy' },
      { id: 'pais2', rotulo: 'Pais do noivo', tipo: 'texto', exemplo: 'Rute e Marcos Cohen' },
      { id: 'frase', rotulo: 'Frase do convite', tipo: 'area', exemplo: 'convidam para o casamento de seus filhos', padrao: true, extra: true },
      CAMPO_DATA, CAMPO_HORA, { ...CAMPO_LOCAL, exemplo: 'Salão de festas Jardim' }, CAMPO_END,
      { id: 'obs', rotulo: 'Observação', tipo: 'texto', exemplo: 'Chupá pontualmente às 19h30', ajuda: 'Traje, horário da chupá, recepção', extra: true },
    ],
    linhas: [
      { papel: 'bsd' }, { papel: 'monograma', opcional: true }, { papel: 'colunas', campo: 'pais1', campo2: 'pais2' }, { papel: 'convidam', campo: 'frase' },
      { papel: 'destaque', texto: v => juntaNomes(v.noiva, v.noivo) }, { papel: 'data' }, { papel: 'info', campo: 'local' }, { papel: 'info', campo: 'endereco' }, { papel: 'detalhe', campo: 'obs' },
    ],
    iniciais: v => [inicial(v.noiva), inicial(v.noivo)],
  },
  {
    id: 'save-the-date', nome: 'Save the date', icone: '📅', descricao: 'Reserve a data, antes do convite', temaSugerido: 'neutro', monograma: true,
    campos: [
      { id: 'noiva', rotulo: 'Nome da noiva', tipo: 'texto', exemplo: 'Ana' },
      { id: 'noivo', rotulo: 'Nome do noivo', tipo: 'texto', exemplo: 'Daniel' },
      { id: 'titulo', rotulo: 'Título', tipo: 'texto', exemplo: 'Save the date', padrao: true, extra: true },
      CAMPO_DATA,
      { id: 'cidade', rotulo: 'Cidade', tipo: 'texto', exemplo: 'São Paulo' },
      { id: 'obs', rotulo: 'Frase final', tipo: 'texto', exemplo: 'Convite a seguir', padrao: true, extra: true },
    ],
    linhas: [
      { papel: 'bsd' }, { papel: 'monograma', opcional: true }, { papel: 'titulo', campo: 'titulo' }, { papel: 'destaque', texto: v => juntaNomes(v.noiva, v.noivo) },
      { papel: 'data' }, { papel: 'info', campo: 'cidade' }, { papel: 'detalhe', campo: 'obs' },
    ],
    iniciais: v => [inicial(v.noiva), inicial(v.noivo)],
  },
  {
    id: 'noivado', nome: 'Noivado', icone: '🥂', descricao: 'As famílias convidam para o noivado', temaSugerido: 'azul', monograma: true,
    campos: [
      { id: 'abertura', rotulo: 'Abertura', tipo: 'texto', exemplo: 'Com alegria e gratidão a Hashem', padrao: true, extra: true },
      { id: 'familias', rotulo: 'Quem convida', tipo: 'area', exemplo: 'As famílias Levy e Cohen têm o prazer de convidar para o noivado de seus queridos filhos' },
      { id: 'noiva', rotulo: 'Nome da noiva', tipo: 'texto', exemplo: 'Ana' },
      { id: 'noivo', rotulo: 'Nome do noivo', tipo: 'texto', exemplo: 'Daniel' },
      CAMPO_DATA, { ...CAMPO_HORA, exemplo: '20:00' }, CAMPO_LOCAL, CAMPO_END,
    ],
    linhas: [
      { papel: 'bsd' }, { papel: 'monograma', opcional: true }, { papel: 'convidam', campo: 'abertura' }, { papel: 'frase', campo: 'familias' },
      { papel: 'destaque', texto: v => juntaNomes(v.noiva, v.noivo) }, { papel: 'data' }, { papel: 'info', campo: 'local' }, { papel: 'info', campo: 'endereco' },
    ],
    iniciais: v => [inicial(v.noiva), inicial(v.noivo)],
  },
  {
    id: 'brit', nome: 'Brit milá', icone: '👶', descricao: 'Avós, pais e o Baby', temaSugerido: 'azul', monograma: true,
    campos: [
      { id: 'avos1', rotulo: 'Avós (um lado)', tipo: 'texto', exemplo: 'Sara e David Levy' },
      { id: 'avos2', rotulo: 'Avós (outro lado)', tipo: 'texto', exemplo: 'Rute e Marcos Cohen' },
      { id: 'pais', rotulo: 'Pais', tipo: 'texto', exemplo: 'Ana e Daniel Levy' },
      { id: 'frase', rotulo: 'Frase', tipo: 'area', exemplo: 'comunicam com alegria o Brit Milá do seu querido filho e neto', padrao: true, extra: true },
      { id: 'bebe', rotulo: 'Destaque', tipo: 'texto', exemplo: 'Baby Levy', ajuda: 'Normalmente "Baby" e o sobrenome' },
      { ...CAMPO_DATA, exemplo: '2027-03-09' }, { ...CAMPO_HORA, exemplo: '08:15' }, { ...CAMPO_LOCAL, exemplo: 'Sinagoga Beit Shalom' }, CAMPO_END,
      { id: 'obs', rotulo: 'Observação', tipo: 'texto', exemplo: 'Café da manhã no local', extra: true },
    ],
    linhas: [
      { papel: 'bsd' }, { papel: 'monograma', opcional: true }, { papel: 'colunas', campo: 'avos1', campo2: 'avos2' }, { papel: 'convidam', campo: 'pais' }, { papel: 'frase', campo: 'frase' },
      { papel: 'destaque', campo: 'bebe' }, { papel: 'data' }, { papel: 'info', campo: 'local' }, { papel: 'info', campo: 'endereco' }, { papel: 'detalhe', campo: 'obs' },
    ],
    iniciais: v => [inicial(sobrenome(v.bebe) || v.pais)],
  },
  {
    id: 'kidush', nome: 'Kidush da menina', icone: '🎀', descricao: 'Kidush de Shabat pelo nascimento', temaSugerido: 'colorido', monograma: false,
    campos: [
      { id: 'frase', rotulo: 'Frase', tipo: 'area', exemplo: 'Com alegria e gratidão a Hashem pelo nascimento da nossa querida filha e neta, convidamos para o', padrao: true },
      { id: 'titulo', rotulo: 'Título', tipo: 'texto', exemplo: 'Kidush de Shabat', padrao: true, extra: true },
      { id: 'bebe', rotulo: 'Nome da menina', tipo: 'texto', exemplo: 'Sofia Rachel' },
      { id: 'shabat', rotulo: 'Shabat e data', tipo: 'texto', exemplo: 'Shabat Parashat Vayikra | 20 de março', ajuda: 'Escreva a parashá e a data como quiser' },
      { id: 'horarios', rotulo: 'Horários', tipo: 'texto', exemplo: 'Shacharit 8h45 | Kidush 11h' },
      { ...CAMPO_LOCAL, exemplo: 'Sinagoga Beit Shalom' }, CAMPO_END,
      { id: 'familias', rotulo: 'Assinatura', tipo: 'texto', exemplo: 'Famílias Levy e Cohen' },
    ],
    linhas: [
      { papel: 'bsd' }, { papel: 'monograma', opcional: true }, { papel: 'frase', campo: 'frase' }, { papel: 'titulo', campo: 'titulo' }, { papel: 'destaque', campo: 'bebe' },
      { papel: 'data', campo: 'shabat' }, { papel: 'detalhe', campo: 'horarios' }, { papel: 'info', campo: 'local' }, { papel: 'info', campo: 'endereco' }, { papel: 'assinatura', campo: 'familias' },
    ],
    iniciais: v => [inicial(v.bebe)],
  },
  {
    id: 'bar-mitzva', nome: 'Bar/Bat mitzvá', icone: '📜', descricao: 'Os pais convidam para o bar ou bat mitzvá', temaSugerido: 'neutro', monograma: true,
    campos: [
      { id: 'pais', rotulo: 'Pais', tipo: 'texto', exemplo: 'Ana e Daniel' },
      { id: 'convidam', rotulo: 'Verbo', tipo: 'texto', exemplo: 'convidam para o', padrao: true, extra: true },
      { id: 'titulo', rotulo: 'Título', tipo: 'texto', exemplo: 'Bar Mitzvá', padrao: true, ajuda: 'Troque para "Bat Mitzvá" se for menina' },
      { id: 'nome', rotulo: 'Nome', tipo: 'texto', exemplo: 'Gabriel Levy' },
      { ...CAMPO_DATA, exemplo: '2027-02-08' }, { ...CAMPO_HORA, exemplo: '07:30' }, { ...CAMPO_LOCAL, exemplo: 'Sinagoga Beit Shalom' }, CAMPO_END,
      { id: 'obs', rotulo: 'Observação', tipo: 'texto', exemplo: 'Café da manhã em seguida', extra: true },
    ],
    linhas: [
      { papel: 'bsd' }, { papel: 'monograma', opcional: true }, { papel: 'convidam', campo: 'pais' }, { papel: 'convidam', campo: 'convidam' }, { papel: 'titulo', campo: 'titulo' }, { papel: 'destaque', campo: 'nome' },
      { papel: 'data' }, { papel: 'info', campo: 'local' }, { papel: 'info', campo: 'endereco' }, { papel: 'detalhe', campo: 'obs' },
    ],
    iniciais: v => { const p = (v.nome || '').trim().split(/\s+/); return p.length > 1 ? [inicial(p[0]), inicial(p[p.length - 1])] : [inicial(p[0])]; },
  },
  {
    id: 'almoco', nome: 'Almoço ou jantar', icone: '🍽️', descricao: 'Almoço de Shabat, jantar, recepção', temaSugerido: 'folhas', monograma: false,
    campos: [
      { id: 'anfitrioes', rotulo: 'Quem convida', tipo: 'texto', exemplo: 'Famílias Levy & Cohen' },
      { id: 'convidam', rotulo: 'Verbo', tipo: 'texto', exemplo: 'convidam para o', padrao: true, extra: true },
      { id: 'titulo', rotulo: 'Título', tipo: 'texto', exemplo: 'Almoço de Shabat', padrao: true },
      { id: 'homenageados', rotulo: 'Em honra de', tipo: 'texto', exemplo: 'Ana & Daniel', ajuda: 'Pode deixar em branco' },
      { ...CAMPO_DATA, exemplo: '2027-03-20' }, { id: 'quando', rotulo: 'Horário', tipo: 'texto', exemplo: 'Após a reza da Sinagoga Beit Shalom', ajuda: 'Um horário ou "após a reza"' },
      CAMPO_END, { ...CAMPO_LOCAL, exemplo: 'Salão de festas', extra: true },
    ],
    linhas: [
      { papel: 'bsd' }, { papel: 'monograma', opcional: true }, { papel: 'convidam', campo: 'anfitrioes' }, { papel: 'convidam', campo: 'convidam' }, { papel: 'titulo', campo: 'titulo' },
      { papel: 'destaque', campo: 'homenageados' }, { papel: 'data' }, { papel: 'detalhe', campo: 'quando' }, { papel: 'divisor' }, { papel: 'info', campo: 'endereco' }, { papel: 'info', campo: 'local' },
    ],
    iniciais: v => (v.homenageados || '').split(/\s*(?:&|\be\b)\s*/).filter(Boolean).slice(0, 2).map(inicial),
  },
  {
    id: 'sium', nome: 'Sium massechet', icone: '📖', descricao: 'Conclusão de um tratado do Talmud', temaSugerido: 'neutro', monograma: false,
    campos: [
      { id: 'anfitrioes', rotulo: 'Quem convida', tipo: 'area', exemplo: 'Daniel Levy e Marcos Cohen convidam para' },
      { id: 'titulo', rotulo: 'Título', tipo: 'texto', exemplo: 'Sium Massechet', padrao: true, extra: true },
      { id: 'massechet', rotulo: 'Massechet', tipo: 'texto', exemplo: 'Berachot' },
      { id: 'homenagem', rotulo: 'Homenagem', tipo: 'texto', exemplo: 'Em homenagem a Yossef ben Sara', ajuda: 'Lehilui nishmat, refuá shlemá…' },
      { ...CAMPO_DATA, exemplo: '2027-06-25' }, { ...CAMPO_HORA, exemplo: '20:30' }, CAMPO_END,
    ],
    linhas: [
      { papel: 'bsd' }, { papel: 'convidam', campo: 'anfitrioes' }, { papel: 'destaque', campo: 'titulo' }, { papel: 'destaque2', campo: 'massechet' },
      { papel: 'detalhe', campo: 'homenagem' }, { papel: 'data' }, { papel: 'info', campo: 'endereco' },
    ],
    iniciais: v => [inicial(v.massechet)],
  },
  {
    id: 'agradecimento', nome: 'Agradecimento', icone: '💌', descricao: 'Obrigado pelo presente ou pela presença', temaSugerido: 'neutro', monograma: true,
    campos: [
      { id: 'saudacao', rotulo: 'Para quem', tipo: 'texto', exemplo: 'Queridos Sara e David:' },
      { id: 'mensagem', rotulo: 'Mensagem', tipo: 'area', exemplo: 'Muito obrigado por todo o carinho e pelo presente lindo! Ficamos muito felizes com a presença de vocês.' },
      { id: 'assinatura', rotulo: 'Assinatura', tipo: 'texto', exemplo: 'Ana & Daniel' },
    ],
    linhas: [
      { papel: 'bsd' }, { papel: 'monograma', opcional: true }, { papel: 'mensagem', campo: 'saudacao' }, { papel: 'mensagem', campo: 'mensagem' }, { papel: 'divisor' }, { papel: 'assinatura', campo: 'assinatura' },
    ],
    iniciais: v => (v.assinatura || '').split(/\s*(?:&|\be\b)\s*/).filter(Boolean).slice(0, 2).map(inicial),
  },
  {
    id: 'outro', nome: 'Outro evento', icone: '✨', descricao: 'Pidion haben, aniversário, chá…', temaSugerido: 'folhas', monograma: false,
    campos: [
      { id: 'anfitrioes', rotulo: 'Quem convida', tipo: 'texto', exemplo: 'Família Levy convida para o' },
      { id: 'titulo', rotulo: 'Evento', tipo: 'texto', exemplo: 'Pidion Haben' },
      { id: 'nome', rotulo: 'Destaque', tipo: 'texto', exemplo: 'Gabriel Levy' },
      CAMPO_DATA, CAMPO_HORA, CAMPO_LOCAL, CAMPO_END,
      { id: 'obs', rotulo: 'Observação', tipo: 'texto', exemplo: '', extra: true },
    ],
    linhas: [
      { papel: 'bsd' }, { papel: 'monograma', opcional: true }, { papel: 'convidam', campo: 'anfitrioes' }, { papel: 'titulo', campo: 'titulo' }, { papel: 'destaque', campo: 'nome' },
      { papel: 'data' }, { papel: 'info', campo: 'local' }, { papel: 'info', campo: 'endereco' }, { papel: 'detalhe', campo: 'obs' },
    ],
    iniciais: v => [inicial(v.nome)],
  },
];

export function juntaNomes(a = '', b = '', conector = '&') {
  a = a.trim(); b = b.trim(); return a && b ? `${a} ${conector} ${b}` : a || b;
}
export const tipoPorId = (id: string) => TIPOS.find(t => t.id === id) ?? TIPOS[0];
export const valoresExemplo = (t: TipoConvite): Valores => Object.fromEntries(t.campos.map(c => [c.id, c.exemplo]));
