// Mede S1 e S2 no Chrome headless, sem e com redução de CPU (4× e 6×,
// aproximação de um Android médio, segundo a recomendação do Lighthouse).
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const tipos = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.ttf': 'font/ttf', '.otf': 'font/otf', '.typ': 'text/plain' };
const srv = http.createServer(async (req, res) => {
  try { const p = join(root, decodeURIComponent(req.url.split('?')[0])); const b = await readFile(p); res.writeHead(200, { 'content-type': tipos[extname(p)] ?? 'application/octet-stream' }); res.end(b); }
  catch { res.writeHead(404); res.end(); }
}).listen(0);
const url = `http://127.0.0.1:${srv.address().port}/browser/index.html`;
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const resultados = [];
for (const cpu of [1, 4, 6]) for (const motor of ['S2', 'S1']) for (let rep = 0; rep < 2; rep++) {
  const page = await browser.newPage();
  const erros = []; page.on('pageerror', e => erros.push(e.message)); page.on('console', m => m.type() === 'error' && erros.push(m.text()));
  const cdp = await page.createCDPSession();
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  await page.goto(url);
  await page.waitForFunction(() => document.title === 'pronto', { timeout: 120000 });
  const r = await page.evaluate(m => window['roda' + m]('David Libre'), motor).catch(e => ({ motor, erro: e.message }));
  resultados.push({ cpu: cpu + 'x', rep, ...r, ...(erros.length ? { errosConsole: erros.slice(0, 2) } : {}) });
  console.log(JSON.stringify(resultados.at(-1)));
  await page.close();
}
await browser.close(); srv.close();
