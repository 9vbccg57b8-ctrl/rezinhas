// Página pública que o QR code abre: as rezas escolhidas, para ler no celular.
// Tudo vem do endereço (rezas, idiomas, nomes) e do catálogo publicado com o
// site, então não guarda nada no servidor e não expira.
import { CATALOGO, IDIOMAS, URL_FONTES } from './catalogo.ts';

const estilo = `@font-face { font-family: 'RezaHebraico'; src: url('${URL_FONTES.hebraico}') format('truetype'); font-display: swap; }`;

// Palavras com maqaf ou hífen não podem quebrar no fim da linha.
function Paragrafo({ texto }: { texto: string }) {
  return <p>{texto.split('\n').map((linha, i) => (
    <span key={i}>{i > 0 && <br />}{linha.split(' ').map((w, j) => <span key={j}>{j > 0 && ' '}{/[־-]/.test(w) ? <span className="inteira">{w}</span> : w}</span>)}</span>
  ))}</p>;
}

export function Ler() {
  const q = new URLSearchParams(location.hash.split('?')[1] ?? '');
  const rezas = (q.get('r') ?? '').split(',').filter(id => CATALOGO[id]);
  const idiomas = (q.get('i') ?? 'he').split(',').filter(i => IDIOMAS[i]);
  const ordem = [...idiomas].sort((a, b) => (a === 'he' ? -1 : b === 'he' ? 1 : 0));
  const titulo = q.get('t') ?? '';
  return (
    <div className="ler">
      <style>{estilo}</style>
      {titulo && <h1>{titulo}</h1>}
      {!rezas.length && <p>Nenhuma reza neste link.</p>}
      {rezas.map(id => (
        <article key={id}>
          {ordem.map(i => {
            const v = CATALOGO[id].versoes.find(v => v.idioma === i);
            if (!v) return null;
            const he = i === 'he';
            return (
              <div key={i} className={he ? 'he' : 'lat'} dir={he ? 'rtl' : 'ltr'} lang={i}>
                <h2>{v.titulo}</h2>
                {v.paragrafos.map((p, k) => <Paragrafo key={k} texto={p} />)}
              </div>
            );
          })}
        </article>
      ))}
      <footer><a href={location.pathname}>Monte a sanfona de rezas do seu evento</a></footer>
    </div>
  );
}
