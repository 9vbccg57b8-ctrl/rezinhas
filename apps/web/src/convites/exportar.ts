// Gera a imagem final (JPG), o PDF e o envio pelo menu de compartilhar do celular (WhatsApp).
import { desenhaConvite, formatoPorId, letrasDoPedido, type Pedido } from './render.ts';
import { garanteLetras } from './fontes.ts';
import { tipoPorId } from './tipos.ts';

export async function preparaLetras(p: Pick<Pedido, 'ajustes'>) {
  const { letras, hebraico, extras } = letrasDoPedido(p.ajustes);
  await garanteLetras(letras, hebraico);
  if (typeof document !== 'undefined') await Promise.all(extras.flatMap(f => [document.fonts.load(`400 40px "${f}"`), document.fonts.load(`italic 400 40px "${f}"`), document.fonts.load(`500 40px "${f}"`)]).map(x => x.catch(() => [])));
}

/** Desenha num canvas novo, na escala pedida (1 = 1080 px de largura). */
export async function desenhaEm(p: Pedido, escala: number, canvas?: HTMLCanvasElement) {
  await preparaLetras(p);
  const f = formatoPorId(p.ajustes.formato);
  const c = canvas ?? document.createElement('canvas');
  c.width = Math.round(f.W * escala); c.height = Math.round(f.H * escala);
  const ctx = c.getContext('2d')!; ctx.clearRect(0, 0, c.width, c.height);
  desenhaConvite(ctx, p, escala);
  return c;
}

const blob = (c: HTMLCanvasElement, tipo: string, q?: number) => new Promise<Blob>((ok, erro) => c.toBlob(b => b ? ok(b) : erro(new Error('Não deu para gerar a imagem.')), tipo, q));

export function nomeArquivo(p: Pedido, ext: string) {
  const t = tipoPorId(p.tipo);
  const quem = Object.values(p.valores).find(v => v && v.trim().length > 1 && v.length < 40) ?? '';
  const slug = (t.nome + ' ' + quem).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50);
  return `convite-${slug || 'rezinhas'}.${ext}`;
}

/** Imagem em alta (2160 px de largura): nítida no WhatsApp em HD, leve o bastante para enviar. */
export async function imagem(p: Pedido): Promise<File> {
  let c: HTMLCanvasElement;
  try { c = await desenhaEm(p, 2); } catch { c = await desenhaEm(p, 1.4); }
  return new File([await blob(c, 'image/jpeg', 0.92)], nomeArquivo(p, 'jpg'), { type: 'image/jpeg' });
}

/** PDF de uma página com a imagem, na largura de 14,8 cm (A5) e a altura do formato escolhido. */
export async function pdf(p: Pedido): Promise<File> {
  const img = await imagem(p); const f = formatoPorId(p.ajustes.formato);
  const { PDFDocument } = await import('pdf-lib');
  const doc = await PDFDocument.create(); doc.setTitle(nomeArquivo(p, 'pdf').replace(/\.pdf$/, '')); doc.setCreator('Rezinhas');
  const jpg = await doc.embedJpg(new Uint8Array(await img.arrayBuffer()));
  const L = 148 / 25.4 * 72, A = L * f.H / f.W;
  doc.addPage([L, A]).drawImage(jpg, { x: 0, y: 0, width: L, height: A });
  const bytes = await doc.save();
  return new File([bytes as BlobPart], nomeArquivo(p, 'pdf'), { type: 'application/pdf' });
}

export async function baixa(f: File) {
  // dentro da página de teste do Claude, o download passa pela capacidade "downloads"
  const cl = (window as unknown as { claude?: { use?: (n: string) => Promise<{ save: (o: { filename: string; data: Blob }) => Promise<unknown> } | null> } }).claude;
  if (cl?.use) { try { const d = await cl.use('downloads'); if (d) { await d.save({ filename: f.name, data: f }); return; } } catch { /* segue no download normal */ } }
  const u = URL.createObjectURL(f); const a = document.createElement('a'); a.href = u; a.download = f.name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 30000);
}

/** Abre o menu de compartilhar do celular com a imagem (lá a pessoa escolhe o WhatsApp). */
export async function compartilha(f: File): Promise<'ok' | 'cancelado' | 'sem-suporte'> {
  const n = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (!n.share || !n.canShare?.({ files: [f] })) return 'sem-suporte';
  try { await n.share({ files: [f] }); return 'ok'; } catch (e) { return (e as Error).name === 'AbortError' ? 'cancelado' : 'sem-suporte'; }
}
