# S4 — Decisão do motor de PDF

Data: 15/12/2026. Entradas: os 3 JSON do kit (`spike/input/`, MD5 do hebraico `d7d59c30cd20803e4200cc30153b769a`), sem nenhuma alteração. Formato de teste: sanfona de 7 painéis de 70 × 105 mm, montagem A, na ordem da `Sanfona_Rezas_Nissim_Liat_42cm_v2.pdf` (frente: capa + 6 rezas em PT; verso: capa com nomes + 6 rezas em HE).

## Recomendação

**Motor S2: HarfBuzz (harfbuzzjs) + pdf-lib, com quebra de linha própria.** É o único dos dois que passa nas verificações automáticas do hebraico, e o download é cerca de 14 vezes menor.

## Comparação

| Critério | S1 — Typst (typst.ts) | S2 — HarfBuzz + pdf-lib |
|---|---|---|
| Versão testada | typst.ts 0.7.0 (Typst 0.14.2); conferido também 0.8.0-rc4 (Typst 0.15.1) | harfbuzzjs 1.6.4, pdf-lib 1.17.1, @pdf-lib/fontkit |
| Hebraico na tela/impressão | Correto: nikud, RTL, parênteses espelhados | Correto: nikud, RTL, parênteses espelhados |
| Camada de texto do PDF (copiar, extrair, conferir) | **Errada no hebraico com nikud.** O Typst grava no ToUnicode cada glifo com o cluster inteiro (ex.: o glifo de ל vira "לָּ"), então todo extrator (pdf.js, Poppler, MuPDF) devolve letras e sinais duplicados. Acontece nas duas versões e nas 3 fontes testadas. | Correta: cada palavra vai num `/Span` com `/ActualText` igual à fonte |
| Verificação 1 (texto idêntico) | Impossível pela extração | Passa nos 12 painéis, nas 5 fontes |
| Verificação 2 (conjunto de caracteres) | Impossível pela extração | Passa |
| Verificação 3 (nenhuma palavra partida) | Não quebra palavra hebraica, mas em português **repete o hífen** na linha seguinte ("apressa- / -Te"), regra tipográfica do Typst para `lang: pt`. Dá para evitar, mas é mais uma regra a vigiar | Por construção: quebra só no espaço; maqaf e hífen ficam dentro da palavra, sem precisar de word joiner |
| Verificação extra: glifo a glifo | Não disponível | Os glifos desenhados são comparados com um novo shaping do texto (mesmos glyph ids e posições ±0,01 pt) |
| Testes de mutação | — | 6 de 6 bloqueados nas 5 fontes: letra trocada (ב→כ), sinal apagado, sinal deslocado 0,3 pt, caractere trocado só na camada de texto, palavra dividida, motor com bug que parte palavra |
| Tempo no desktop (Chrome) | ~0,2 s iniciar + ~0,36 s gerar | ~0,27 s gerar |
| Tempo com CPU 4× mais lenta (Android médio) | ~0,6 s + ~1,2 s | ~1,05 s |
| Tempo com CPU 6× mais lenta | ~0,8 s + ~1,8 s | ~1,5 s |
| Download do motor | WASM de 28 MB (10,8 MB com gzip) | JS 1,4 MB (0,56 MB com gzip) + WASM 0,44 MB (0,18 MB com gzip) |
| Temas | Fácil: linguagem de layout completa | Mais trabalho: o motor desenha caixas, molduras e ornamentos (SVG) por código |
| Manutenção e riscos | Depende de corrigirem o ToUnicode no Typst/krilla; projeto ainda em versão 0.x | Código nosso para quebra de linha e justificação; bibliotecas maduras e pequenas |

Os tempos foram medidos no Chrome 158 headless, com a redução de CPU do DevTools, que simula um celular, mas não é um celular real. A medição num Android de verdade fica para a fase de testes (I2). Os arquivos já estavam no computador, então o tempo de download não entrou: com 10,8 MB, o Typst levaria vários segundos a mais no 4G.

## O que o S2 ainda não faz (fica para o motor C1–C7)

1. **Bidi completo.** Hoje cada palavra é tratada como um bloco só de hebraico ou só de latim. Basta para as 6 rezas do kit, que não misturam latim dentro do hebraico. Se um texto misturar, o motor precisa do algoritmo bidi por linha (bidi-js) antes do lançamento.
2. **Subset das fontes.** O PDF embute as fontes inteiras (461 KB). O harfbuzzjs traz o `harfbuzz-subset.wasm`, que corta só os glifos usados.
3. **Justificação melhor.** A quebra é gulosa (primeira linha que cabe). O Knuth-Plass deixa os espaços mais uniformes.
4. **Espaço duplo do original** vira um espaço só na diagramação. As letras não mudam, só a largura visual do espaço.
5. **Quebra forçada:** o `\n` que existe dentro de alguns parágrafos (ex.: "Final.\nAmén" nos noivos em PT) é respeitado como quebra de linha.
6. **Fontes OTF/CFF** (ex.: Frank Ruehl CLM) são embutidas pelo pdf-lib com o tipo de fonte trocado, e o Poppler avisa. Ficamos só com fontes TTF.
7. Sangria, marcas de corte e de dobra, capas e temas são do C4/C5.

## Arquivos

- `spike/typst/` — template e execução do S1. `spike/out/typst_*.pdf` (gerado).
- `spike/pdflib/` — motor S2 (`engine.mjs`), sanfona (`sanfona.mjs`), verificação com mutações (`verify-run.mjs`).
- `spike/common/verify-glyphs.mjs` — leitor do PDF e verificações 1, 2, 3 e glifo a glifo.
- `spike/browser/` — bancada de tempo no Chrome (`node browser/mede.mjs`).
- `spike/fontes/prova.mjs` — S3, prova impressa das fontes (`out/fontes_teste.pdf`).
