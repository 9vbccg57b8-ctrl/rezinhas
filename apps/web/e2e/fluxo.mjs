// Teste ponta a ponta no Chrome com tela de celular: percorre os 6 passos,
// espera as verificações e confere se o download foi liberado.
// Uso: npx vite build && node e2e/fluxo.mjs
import { preview } from 'vite';
import puppeteer from 'puppeteer-core';

const celular = { viewport: { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (Linux; Android 14) Mobile' };
const srv = await preview({ preview: { port: 4173 }, logLevel: 'silent' });
const url = srv.resolvedUrls.local[0];
const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.emulate(celular);
const erros = [];
page.on('pageerror', e => erros.push(e.message)); page.on('response', r => r.status() >= 400 && erros.push(r.status() + ' ' + r.url()));
page.on('console', m => m.type() === 'error' && erros.push(m.text()));
page.on('workercreated', w => w.on('console', m => erros.push('worker: ' + m.text())));
const cdp = await page.createCDPSession();
await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.CPU ?? 4) });
await page.goto(url + '#/rezas');
const clica = async texto => {
  const [b] = await page.$$(`xpath/.//button[contains(., "${texto}")]`);
  if (!b) throw new Error('botão não achado: ' + texto);
  await b.click();
};
const shot = n => page.screenshot({ path: `../../out/e2e_${n}.png`, fullPage: true });

await page.waitForSelector('h1'); await shot('1_evento');
await clica('Casamento'); await clica('Continuar');
await page.waitForFunction(() => document.querySelector('h1')?.textContent?.includes('rezas'));
await shot('2_rezas');
const medidor = await page.$eval('.medidor', e => e.textContent);
await clica('Continuar'); await page.waitForFunction(() => document.body.innerText.includes('Assim ficam'), { timeout: 60000 }); await shot('3_estilo');
if (process.env.MOLDURA) { await clica(process.env.MOLDURA_CAT ?? 'Flores'); await clica(process.env.MOLDURA); await new Promise(r => setTimeout(r, 1500)); await shot('3b_estilo'); }
await clica('Continuar');
await page.type('input[placeholder="Ex.: NL"]', 'NL');
const campos = await page.$$('section .campo');
await campos[1].type('Nissim e Liat');
await campos[2].evaluate(e => {
  const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  set.call(e, '2026-12-03');
  e.dispatchEvent(new Event('input', { bubbles: true }));
});
await page.waitForFunction(() => document.body.innerText.includes('Mostrar a data hebraica'));
const [qr] = await page.$$('xpath/.//label[contains(., "QR code")]//input');
await qr.click();
await shot('5_capas');
const t0 = Date.now();
await clica('Continuar');
await page.waitForSelector('.checklist', { timeout: 120000 }).catch(async e => { console.log('ERROS', erros, (await page.evaluate(() => document.body.innerText)).slice(0, 800)); await shot('erro'); throw e; });
const ms = Date.now() - t0;
await page.waitForSelector('.cena img', { timeout: 60000 }); await new Promise(r => setTimeout(r, 1500));
await shot('6_baixar');
await page.screenshot({ path: '../../out/e2e_6b_3d.png' });
const deslize = async v => page.$eval('.deslize', (e, v) => { const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(e, String(v)); e.dispatchEvent(new Event('input', { bubbles: true })); }, v);
await deslize(0.97); await new Promise(r => setTimeout(r, 600)); await (await page.$('.cena')).screenshot({ path: '../../out/e2e_6c_fechada.png' });
await clica('Virar'); await new Promise(r => setTimeout(r, 600)); await (await page.$('.cena')).screenshot({ path: '../../out/e2e_6d_fechada_verso.png' });
await deslize(0); await new Promise(r => setTimeout(r, 600)); await (await page.$('.cena')).screenshot({ path: '../../out/e2e_6e_aberta_verso.png' });
await clica('Endireitar');
const lista = await page.$$eval('.checklist li', ls => ls.map(l => [l.className, l.textContent]));
const liberado = await page.$eval('button.grafica', b => !b.disabled);
const msg = await page.$eval('.mensagem', e => e.textContent);

// gráficas: o 1º toque abre o WhatsApp da gráfica com a mensagem; depois aparece o botão do PDF
await page.evaluate(() => { window.__abriu = []; window.open = u => { window.__abriu.push(u); return null; }; });
await page.click('button.grafica');
await page.waitForSelector('.passo-pdf');
const abriu = await page.evaluate(() => window.__abriu[0] ?? '');
const selo1 = await page.$eval('button.grafica', b => b.textContent);
const whatsOk = abriu.startsWith('https://wa.me/5511983520479?text=') && decodeURIComponent(abriu).includes('Olá, Roberto!') && selo1.startsWith('Mais utilizadaCotar com PR');
await (await page.$('.graficas')).evaluate(e => { e.scrollIntoView({ block: 'start' }); scrollBy(0, -300); });
await page.screenshot({ path: '../../out/e2e_6f_graficas.png' });

// página que o QR code abre
const link = await page.$eval('.ajuda a[href*="#/ler"]', a => a.href);
const p2 = await browser.newPage();
await p2.emulate(celular);
await p2.goto(link);
await p2.waitForSelector('.ler article');
await p2.screenshot({ path: '../../out/e2e_7_ler.png' });
const artigos = await p2.$$eval('.ler article', a => a.length);

console.log(JSON.stringify({ medidor, msAteVerificar: ms, lista, liberado, whatsOk, artigos, msg: msg.split('\n').slice(0, 4), erros }, null, 1));
await browser.close();
await srv.close();
process.exit(liberado && whatsOk && lista.every(([c]) => c === 'ok') && artigos === 6 && !erros.length ? 0 : 1);
