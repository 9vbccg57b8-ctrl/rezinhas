// Data hebraica pela API Intl do próprio navegador (calendário "hebrew" do
// ICU), sem biblioteca extra. O dia judaico começa ao anoitecer: se o evento
// for à noite, usa-se o dia seguinte.

export function dataHebraica(iso: string, opcoes: { aNoite?: boolean; idioma?: 'he' | 'pt' | 'en' } = {}): string {
  const [a, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(a, m - 1, d + (opcoes.aNoite ? 1 : 0), 12));
  const loc = { he: 'he-u-ca-hebrew', pt: 'en-u-ca-hebrew', en: 'en-u-ca-hebrew' }[opcoes.idioma ?? 'pt'];
  return new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(dt);
}

export function dataCivil(iso: string): string {
  const [a, m, d] = iso.split('-');
  return `${d}.${m}.${a}`;
}
