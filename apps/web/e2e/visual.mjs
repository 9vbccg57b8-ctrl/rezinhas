// Testa a prévia do passo Visual com imagens enviadas (fundo e monograma).
// Uso: npx vite build && node e2e/visual.mjs imagem.png [imagem.jpg ...]
import { preview } from 'vite';
import puppeteer from 'puppeteer-core';
const srv = await preview({ preview: { port: 4174 }, logLevel: 'silent' });
const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844 });
const erros = [];
page.on('pageerror', e => erros.push(e.message)); page.on('console', m => m.type() === 'error' && erros.push(m.text()));
await page.goto(srv.resolvedUrls.local[0]);
await page.evaluate(() => { localStorage.clear(); });
await page.reload();
const clica = async t => { const [b] = await page.$$(`xpath/.//button[contains(., "${t}")]`); await b.click(); };
for (let i = 0; i < 3; i++) { await clica('Continuar'); await new Promise(r => setTimeout(r, 300)); }
const espera = async () => {
  await page.waitForFunction(() => !document.querySelector('.previa-rapida small')?.textContent?.includes('Montando'), { timeout: 60000 });
  return page.$eval('.previa-rapida small', e => e.textContent);
};
console.log('sem imagem:', await espera());
for (const t of ['Delicado', 'Moderno', 'Clássico']) { await clica(t); await new Promise(r => setTimeout(r, 500)); console.log(t, await espera()); }
const [fundo, mono] = await page.$$('input[type=file]');
for (const f of process.argv.slice(2)) {
  await fundo.uploadFile(f); await new Promise(r => setTimeout(r, 1500)); console.log('fundo', f, await espera());
}
await mono.uploadFile(process.argv[2]); await new Promise(r => setTimeout(r, 1500)); console.log('mono', await espera());
console.log('erros', erros);
await browser.close(); srv.httpServer.close();
