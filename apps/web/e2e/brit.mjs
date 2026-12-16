// Brit milá no celular: livreto e cartão até o download liberado.
// Uso: npx vite build && node e2e/brit.mjs
import { preview } from 'vite';
import puppeteer from 'puppeteer-core';
const srv = await preview({ preview: { port: 4175 }, logLevel: 'silent' });
const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.emulate({ viewport: { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (Linux; Android 14) Mobile' });
const erros = [];
page.on('pageerror', e => erros.push(e.message)); page.on('console', m => m.type() === 'error' && erros.push(m.text()));
await page.goto(srv.resolvedUrls.local[0] + '#/rezas');
await page.evaluate(() => localStorage.clear()); await page.reload();
const clica = async t => { const [b] = await page.$$(`xpath/.//button[contains(., "${t}")]`); if (!b) throw new Error('botão não achado: ' + t); await b.click(); await new Promise(r => setTimeout(r, 300)); };
const shot = n => page.screenshot({ path: `../../out/e2e_brit_${n}.png`, fullPage: true });
const texto = () => page.evaluate(() => document.body.innerText);
const resultado = {};
for (const formato of ['Livreto', 'Cartão']) {
  await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForSelector('h1');
  await clica('Brit milá'); await clica('Continuar');
  if (formato === 'Livreto') await shot('2_rezas');
  await clica('Continuar');
  await page.waitForFunction(() => document.body.innerText.includes('Assim ficam'), { timeout: 60000 });
  if (formato === 'Livreto') await shot('3_estilo');
  await clica('Continuar');
  const [nomes] = await page.$$('xpath/.//label[contains(., "Nomes")]//input'); await nomes.type('Baby Kattan');
  await clica('Continuar');
  await page.waitForSelector('.cena img', { timeout: 120000 });
  if (formato !== 'Livreto') {
    await (await page.$('xpath/.//summary[contains(., "Tamanho")]')).click();
    await page.waitForFunction(() => !document.body.innerText.includes('calculando'), { timeout: 60000 });
    await clica(formato); await new Promise(r => setTimeout(r, 500));
  }
  await page.waitForSelector('.checklist li', { timeout: 120000 });
  await page.waitForSelector('.cena img', { timeout: 60000 }); await new Promise(r => setTimeout(r, 1200));
  await shot('6_' + formato.toLowerCase());
  const t = await texto();
  const [baixar] = await page.$$('xpath/.//button[contains(., "Baixar PDF")]');
  resultado[formato] = { liberado: !(await baixar.evaluate(b => b.disabled)), falhas: await page.$$eval('.checklist li.falha', l => l.map(x => x.textContent)), grafica1: await page.$eval('button.grafica', b => b.textContent.slice(0, 45)), revisao: t.includes('Texto em revisão'), msg: (await page.$eval('.mensagem', e => e.textContent)).split('\n')[0] };
}
console.log(JSON.stringify({ resultado, erros }, null, 1));
await browser.close(); srv.httpServer.close();
process.exit(Object.values(resultado).every(r => r.liberado && r.grafica1.startsWith('Mais utilizadaCotar com AlphaGraphics')) && !erros.length ? 0 : 1);
