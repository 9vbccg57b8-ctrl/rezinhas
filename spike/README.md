# Spike S1–S4: o hebraico sai 100% certo no PDF?

Resultado e decisão: [decisao_motor.md](decisao_motor.md).

```
npm install
node pdflib/verify-run.mjs out/sanfona_s2.pdf "David Libre"   # S2 + verificações + mutações
node typst/run-node.mjs "David Libre" out/sanfona_typst.pdf    # S1 (Typst)
node common/verify.mjs out/sanfona_typst.pdf                    # extração por pdf.js (falha no Typst)
node fontes/prova.mjs out/fontes_teste.pdf                      # S3, prova de fontes
npx esbuild browser/bench.mjs --bundle --format=esm --minify --outfile=browser/bench.bundle.js --external:module --external:fs --external:path \
  && cp node_modules/harfbuzzjs/dist/harfbuzz.wasm browser/ && node browser/mede.mjs   # tempos no Chrome
```

`input/` são cópias byte a byte dos JSON do kit. `fonts/licencas/` tem as licenças das fontes.
