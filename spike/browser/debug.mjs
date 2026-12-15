import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { join, extname, dirname } from 'node:path'; import { fileURLToPath } from 'node:url'; import puppeteer from 'puppeteer-core';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const srv = http.createServer(async (req, res) => { try { const p = join(root, decodeURIComponent(req.url.split('?')[0])); const b = await readFile(p); res.writeHead(200, { 'content-type': {'.js':'text/javascript','.wasm':'application/wasm','.html':'text/html'}[extname(p)] ?? 'application/octet-stream' }); res.end(b); } catch { console.log('404', req.url); res.writeHead(404); res.end(); } }).listen(0);
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const page = await browser.newPage(); page.on('pageerror', e => console.log('ERR', e.message)); page.on('console', m => console.log('CON', m.text()));
await page.goto(`http://127.0.0.1:${srv.address().port}/browser/index.html`); await new Promise(r => setTimeout(r, 4000)); console.log(await page.title());
await browser.close(); srv.close();
