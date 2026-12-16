// Convite como base no celular: envia o convite, usa só os desenhos e o nome recortado na capa.
// Uso: npx vite build && node e2e/convite.mjs convite.png [prefixo]
import { preview } from 'vite';
import puppeteer from 'puppeteer-core';
const [arq, pref = 'convite'] = process.argv.slice(2);
const srv = await preview({ preview: { port: 4176 }, logLevel: 'silent' });
const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.emulate({ viewport: { width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (Linux; Android 14) Mobile' });
if (process.env.CPU) await page.emulateCPUThrottling(4);
const erros = [];
page.on('pageerror', e => erros.push(e.message)); page.on('console', m => m.type() === 'error' && erros.push(m.text()));
await page.goto(srv.resolvedUrls.local[0] + '#/rezas');
await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForSelector('h1');
const clica = async t => { const [b] = await page.$$(`xpath/.//button[contains(., "${t}")]`); if (!b) throw new Error('botão não achado: ' + t); await b.click(); await new Promise(r => setTimeout(r, 300)); };
const shot = n => page.screenshot({ path: `../../out/e2e_${pref}_${n}.png`, fullPage: true });
const casamento = process.env.EVENTO === 'casamento';
await clica(casamento ? 'Casamento' : 'Brit milá'); await clica('Continuar'); await clica('Continuar');
await clica('Meu convite');
const [fundo] = await page.$$('input[type=file]');
const t0 = Date.now();
await fundo.uploadFile(arq);
await page.waitForFunction(() => document.body.innerText.includes('Trocar imagem'), { timeout: 120000 });
const msAnalise = Date.now() - t0;
const ehConvite = !!(await page.$('.convite-previa'));
if (ehConvite) await clica(casamento ? 'Usar como monograma' : 'Usar na capa');
await new Promise(r => setTimeout(r, 4000));
await shot('4_visual');
await clica('Continuar');
if (casamento) { const [nomes] = await page.$$('xpath/.//label[contains(., "Nomes")]//input'); await nomes.type('Michelle e Rafael'); }
await shot('5_capa'); await clica('Continuar');
await page.waitForSelector('.cena img', { timeout: 180000 });
if (process.env.TAMANHO) {
  await (await page.$('xpath/.//summary[contains(., "Tamanho")]')).click();
  await page.waitForFunction(() => !document.body.innerText.includes('calculando'), { timeout: 60000 });
  await clica(process.env.TAMANHO); await new Promise(r => setTimeout(r, 500));
  await page.waitForSelector('.cena img', { timeout: 180000 });
}
await page.waitForSelector('.checklist li', { timeout: 180000 }); await new Promise(r => setTimeout(r, 1200));
await shot('6_baixar');
const [baixar] = await page.$$('xpath/.//button[contains(., "Baixar PDF")]');
const liberado = !(await baixar.evaluate(b => b.disabled));
const falhas = await page.$$eval('.checklist li.falha', l => l.map(x => x.textContent));
console.log(JSON.stringify({ msAnalise, ehConvite, liberado, falhas, erros }, null, 1));
await browser.close(); srv.httpServer.close();
process.exit(ehConvite && liberado && !erros.length ? 0 : 1);
