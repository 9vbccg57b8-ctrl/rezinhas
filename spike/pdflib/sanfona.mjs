// Monta a sanfona do spike (7 painéis de 70 × 105 mm, montagem A, ordem do
// kit 42cm_v2) com o motor HarfBuzz + pdf-lib. Função pura sobre bytes, para
// rodar igual no Node e no navegador.
import { Fonte, MM, diagrama, encaixa, desenha, novoDoc } from './engine.mjs';

export const ORDEM = ['noivos', 'saude', 'segula', 'sustento', 'filhos', 'esposo'];

export async function geraSanfona({ he, pt, fontes, heNome, bugPartePalavra = false, capa = { mono: 'NL', evento: 'Casamento', nomes: 'Nissim e Liat', data: '03.12.2026' } }) {
  const t0 = performance.now();
  const W = 70 * MM, H = 105 * MM, pad = 5.5 * MM, N = 7;
  const F = {
    he: new Fonte(fontes[heNome], heNome),
    pt: new Fonte(fontes['Crimson Text'], 'CrimsonText'),
    tit: new Fonte(fontes['Cardo'], 'Cardo'),
  };
  const faltando = [...new Set(Object.values(he).flatMap(r => [r.title, ...r.paras]).flatMap(s => F.he.semGlifo(s)))];
  if (faltando.length) throw new Error(`A fonte ${heNome} não tem: ${faltando.map(c => 'U+' + c.codePointAt(0).toString(16)).join(' ')}`);

  const doc = await novoDoc();
  doc.setTitle('Sanfona de rezas (spike S2)');
  doc.setProducer('rezinhas spike S2 (harfbuzzjs + pdf-lib)');
  const pags = [doc.addPage([N * W, H]), doc.addPage([N * W, H])];
  const refs = new Map();
  for (const f of Object.values(F)) refs.set(f, await doc.embedFont(f.bytes, { subset: false }));
  const fontesPagina = pags.map(p => {
    const m = new Map();
    for (const [f, pf] of refs) m.set(f, p.node.newFontDictionary(f.nome, pf.ref));
    return m;
  });

  const tamanhos = [];
  const linhasPorPainel = [];
  const caixa = (W - 2 * pad);
  const altura = H - 2 * pad;
  const lados = [
    { pag: 0, lang: 'pt', rtl: false, dados: pt, f: F.pt, inicio: 7.5, leading: 1.24, tituloSize: 8.5 },
    { pag: 1, lang: 'he', rtl: true, dados: he, f: F.he, inicio: 9.2, leading: 1.4, tituloSize: 13 },
  ];
  for (const lado of lados) {
    ORDEM.forEach((id, j) => {
      const r = lado.dados[id];
      const opts = { titulo: r.title, paras: r.paras, fonte: lado.f, fonteTitulo: lado.rtl ? F.he : F.tit, tituloSize: lado.tituloSize, rtl: lado.rtl, leading: lado.leading, paraGap: 0.35, bugPartePalavra };
      const d = encaixa(opts, lado.inicio, 6.0, caixa, altura);
      tamanhos.push({ id, lang: lado.lang, size: d.size, cabe: d.cabe });
      const x0 = (j + 1) * W + pad;
      desenha(pags[lado.pag], doc.context, fontesPagina[lado.pag], d, x0, H - pad, caixa, lado.rtl);
      linhasPorPainel.push({ pag: lado.pag, painel: j + 1, id, lang: lado.lang, linhas: d.linhas.map(l => l.palavras.map(p => p.t).join(' ')) });
    });
  }
  // capas
  const centro = (pagIdx, x, linhas) => {
    let total = linhas.reduce((a, l) => a + l.size * l.lead, 0);
    let y = H / 2 + total / 2;
    for (const l of linhas) {
      const d = diagrama({ titulo: null, paras: [l.t], fonte: F.tit, fonteTitulo: F.tit, size: l.size, w: W - 2 * pad, rtl: false, leading: l.lead, paraGap: 0 });
      d.linhas.forEach(li => (li.alinhamento = 'center'));
      desenha(pags[pagIdx], doc.context, fontesPagina[pagIdx], d, x + pad, y, W - 2 * pad, false);
      y -= l.size * l.lead;
    }
  };
  centro(0, 0, [{ t: capa.mono, size: 40, lead: 1.1 }]);
  centro(1, 0, [{ t: capa.evento, size: 15, lead: 1.5 }, { t: capa.nomes, size: 22, lead: 1.4 }, { t: capa.data, size: 9.5, lead: 1.5 }]);
  // linhas finas de dobra (só no spike, para conferência visual)
  for (const p of pags) for (let j = 1; j < N; j++) p.drawLine({ start: { x: j * W, y: 0 }, end: { x: j * W, y: 6 }, thickness: 0.3 });

  const bytes = await doc.save();
  return { bytes, tamanhos, linhasPorPainel, ms: Math.round(performance.now() - t0) };
}
