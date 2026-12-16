// Teste ponta a ponta dos convites digitais, com tela de celular: escolhe o tipo, preenche,
// troca de tema e de modelo, ajusta letra, cor e tamanho, e baixa a imagem e o PDF.
// Uso: npx vite build && CHROME=/opt/pw-browsers/chromium node e2e/convites.mjs
import { preview } from 'vite';
import puppeteer from 'puppeteer-core';
import { mkdirSync, mkdtempSync, readdirSync, statSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

const celular = { viewport: { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (Linux; Android 14) Mobile' };
const srv = await preview({ preview: { port: 4174 }, logLevel: 'silent' });
const url = srv.resolvedUrls.local[0];
const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const page = await browser.newPage(); await page.emulate(celular);
const erros = [];
page.on('pageerror', e => erros.push(e.message)); page.on('response', r => r.status() >= 400 && erros.push(r.status() + ' ' + r.url()));
page.on('console', m => m.type() === 'error' && erros.push(m.text()));
mkdirSync('../../out', { recursive: true });
const dl = mkdtempSync(join(tmpdir(), 'convite-'));
const cdp = await page.createCDPSession(); await cdp.send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: dl });
const clica = async (texto, sel = 'button') => { const [b] = await page.$$(`xpath/.//${sel}[contains(., "${texto}")]`); if (!b) throw new Error("não achei: " + texto); await b.evaluate(x => { x.scrollIntoView({ block: "center", inline: "center" }); x.click(); }); };
const espera = ms => new Promise(r => setTimeout(r, ms));
const prontos = () => page.waitForFunction(() => [...document.querySelectorAll('canvas.desenho-convite')].every(c => c.classList.contains('pronto')), { timeout: 120000 });
const shot = n => page.screenshot({ path: `../../out/convite_${n}.png`, fullPage: true });
const valor = (sel, v) => page.$eval(sel, (el, v) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); }, v);
const preenche = async (rotulo, v) => { const [i] = await page.$$(`xpath/.//label[contains(., "${rotulo}")]//input | .//label[contains(., "${rotulo}")]//textarea`); if (!i) throw new Error('campo: ' + rotulo); await i.click({ clickCount: 3 }); await i.type(v); };

await page.goto(url + '#/convite');
await page.waitForSelector('h1'); await shot('1_tipo');
await clica('Casamento');
await page.waitForSelector('input'); await prontos(); await shot('2_texto');
await preenche('Nome da noiva', 'Bianca'); await preenche('Nome do noivo', 'Rafael');
await preenche('Pais da noiva', 'Clara e Paulo Azulay'); await preenche('Pais do noivo', 'Marta e Leon Benchimol');
await valor('input[type=date]', '2027-05-23'); await valor('input[type=time]', '19:00');
await preenche('Local', 'Espaço Jardim das Flores'); await preenche('Endereço', 'Av. das Nações, 900');
await clica('Continuar'); await page.waitForFunction(() => document.querySelector('h1')?.textContent?.includes('visual'));
await prontos(); await shot('3_visual');
await clica('Folhas e verde'); await espera(200); await prontos(); await shot('3b_folhas');
const [eu] = await page.$$('xpath/.//button[@aria-label="Eucalipto"]'); await eu.click();
await clica('Continuar'); await page.waitForFunction(() => document.querySelector('h1')?.textContent?.includes('envie'));
await prontos(); await shot('4_enviar');
await clica('Letra dos nomes'); await espera(300); await clica('Pincel'); await prontos();
await clica('Cor das letras'); await espera(200); await clica('Escolher cor exata', 'label');
const [hex] = await page.$$('xpath/.//input[@aria-label="Código da cor"]'); await hex.type('#7A4F6E'); await prontos();
await clica('Tamanho'); await espera(200); await clica('Quadrado'); await prontos(); await shot('5_ajustado');
await clica('Baixar imagem'); await page.waitForFunction(() => document.querySelector('[role=status]')?.textContent?.includes('baixada'), { timeout: 60000 });
await clica('Baixar PDF'); await page.waitForFunction(() => document.querySelector('[role=status]')?.textContent?.includes('PDF'), { timeout: 60000 });
await espera(1500);
const arqs = readdirSync(dl).map(f => `${f} (${Math.round(statSync(join(dl, f)).size / 1024)} KB)`);
console.log('baixados:', arqs.join(', '), 'em', dl);
console.log(erros.length ? 'ERROS:\n' + erros.join('\n') : 'sem erros');
await browser.close(); await srv.close();
if (erros.length || arqs.length < 2) process.exit(1);
