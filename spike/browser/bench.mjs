// Bancada do navegador: mede S1 (Typst WASM) e S2 (HarfBuzz + pdf-lib) na mesma página.
import { createTypstCompiler } from '@myriaddreamin/typst.ts/compiler';
import { loadFonts, disableDefaultFontAssets } from '@myriaddreamin/typst.ts/options.init';
import { geraSanfona } from '../pdflib/sanfona.mjs';

const get = async u => new Uint8Array(await (await fetch(u)).arrayBuffer());
const ARQ = { 'Frank Ruhl Libre': 'FrankRuhlLibre-Regular.ttf', 'David Libre': 'DavidLibre-Regular.ttf', 'Crimson Text': 'CrimsonText-Regular.ttf', 'Cardo': 'Cardo-Regular.ttf' };

window.rodaS2 = async (heNome) => {
  const t0 = performance.now();
  const fontes = {};
  for (const [k, f] of Object.entries(ARQ)) fontes[k] = await get('../fonts/' + f);
  const he = await (await fetch('../input/rezas_hebraico.json')).json();
  const pt = await (await fetch('../input/rezas_portugues.json')).json();
  const t1 = performance.now();
  const r = await geraSanfona({ he, pt, fontes, heNome });
  const t2 = performance.now();
  window.ultimoPdf = r.bytes;
  return { motor: 'S2', heNome, carregarMs: Math.round(t1 - t0), gerarMs: Math.round(t2 - t1), kb: Math.round(r.bytes.length / 1024) };
};

window.rodaS1 = async (heNome) => {
  const t0 = performance.now();
  const fontBytes = await Promise.all(Object.values(ARQ).map(f => get('../fonts/' + f)));
  const c = createTypstCompiler();
  await c.init({ getModule: () => '../node_modules/@myriaddreamin/typst-ts-web-compiler/pkg/typst_ts_web_compiler_bg.wasm', beforeBuild: [disableDefaultFontAssets(), loadFonts(fontBytes)] });
  c.addSource('/typst/sanfona.typ', await (await fetch('../typst/sanfona.typ')).text());
  c.mapShadow('/input/rezas_hebraico.json', await get('../input/rezas_hebraico.json'));
  c.mapShadow('/input/rezas_portugues.json', await get('../input/rezas_portugues.json'));
  const t1 = performance.now();
  const r = await c.compile({ mainFilePath: '/typst/sanfona.typ', format: 'pdf', inputs: { hefont: heNome }, diagnostics: 'full' });
  const t2 = performance.now();
  if (!r.result) return { motor: 'S1', erro: JSON.stringify(r.diagnostics).slice(0, 500) };
  return { motor: 'S1', heNome, carregarMs: Math.round(t1 - t0), gerarMs: Math.round(t2 - t1), kb: Math.round(r.result.length / 1024) };
};
document.title = 'pronto';
