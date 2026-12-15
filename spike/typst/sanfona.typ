// Spike S1: sanfona de 7 painéis (70 × 105 mm) gerada pelo Typst.
// O texto das rezas vem dos JSON do kit, sem alteração. O word joiner
// (U+2060) é inserido só aqui, na diagramação, nunca no texto-fonte.

#let he = json("/input/rezas_hebraico.json")
#let pt = json("/input/rezas_portugues.json")
#let ordem = ("noivos", "saude", "segula", "sustento", "filhos", "esposo")

#let hefont = sys.inputs.at("hefont", default: "Frank Ruhl Libre")
#let latfont = "Crimson Text"
#let titfont = "Cardo"

#let W = 70mm
#let H = 105mm
#let pad = 5.5mm
#let N = 7

#set page(width: N * W, height: H, margin: 0mm)
#set text(hyphenate: false, font: latfont)
#set smartquote(enabled: false)

// Cola o maqaf e o hífen entre palavras hebraicas à palavra seguinte/anterior.
#let cola(s) = s.replace("\u{05BE}", "\u{05BE}\u{2060}").replace("-", "\u{2060}-\u{2060}")

#let corpo-he(r, size) = {
  set text(font: hefont, lang: "he", dir: rtl, size: size, hyphenate: false)
  set par(justify: true, leading: 0.62em, spacing: 0.7em)
  align(center, text(size: 13pt, r.title))
  v(1.2mm)
  for p in r.paras { par(cola(p)) }
}

#let corpo-pt(r, size) = {
  set text(font: latfont, lang: "pt", size: size, hyphenate: false)
  set par(justify: true, leading: 0.5em, spacing: 0.6em)
  align(center, text(font: titfont, size: 8.5pt, r.title))
  v(1.2mm)
  for p in r.paras { par(cola(p)) }
}

// Busca o maior corpo (passo 0,1 pt) que cabe na caixa útil.
#let encaixa(id, lang, f, inicio, piso) = layout(caixa => {
  let w = caixa.width
  let h = caixa.height
  let t = int(inicio * 10)
  while t > int(piso * 10) {
    let m = measure(block(width: w, f(t / 10 * 1pt)))
    if m.height <= h { break }
    t -= 1
  }
  [#metadata((id: id, lang: lang, size: t / 10)) <corpo>]
  f(t / 10 * 1pt)
})

#let painel(conteudo) = box(width: W, height: H, inset: pad, clip: true,
  stroke: (right: 0.2pt + luma(200)), conteudo)

#let capa-mono = painel(align(center + horizon, text(font: titfont, size: 40pt, "NL")))
#let capa-nomes = painel(align(center + horizon, {
  set text(font: titfont)
  text(size: 15pt, "Casamento"); linebreak(); v(2mm)
  text(size: 22pt, "Nissim e Liat"); linebreak(); v(2mm)
  text(size: 9.5pt, tracking: 2.6pt, "03.12.2026")
}))

// Frente: capa monograma + PT. Verso: capa nomes + HE (ordem do kit, 42cm_v2).
#stack(dir: ltr, capa-mono, ..ordem.map(id =>
  painel(encaixa(id, "pt", s => corpo-pt(pt.at(id), s), 7.5, 6.0))))
#pagebreak()
#stack(dir: ltr, capa-nomes, ..ordem.map(id =>
  painel(encaixa(id, "he", s => corpo-he(he.at(id), s), 9.2, 6.0))))
