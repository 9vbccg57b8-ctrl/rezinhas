import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';

// O fontkit decodifica tabelas grandes com String.fromCharCode.apply(String, bytes) ao carregar.
// Com dezenas de milhares de argumentos, isso estoura a pilha em navegadores com pilha pequena
// (erro "Maximum call stack size exceeded"). Troca por uma versão em blocos.
function fontkitSemEstouro(): Plugin {
  const busca = 'JSON.parse(String.fromCharCode.apply(String, pako.inflate(';
  const ajuda = 'var __rzTexto = function (b) { var s = ""; for (var i = 0; i < b.length; i += 4096) s += String.fromCharCode.apply(String, b.subarray(i, i + 4096)); return s; };\n';
  return {
    name: 'fontkit-sem-estouro', enforce: 'pre',
    transform(code, id) {
      if (!id.includes('@pdf-lib/fontkit') || !code.includes(busca)) return;
      return ajuda + code.split(busca).join('JSON.parse(__rzTexto(pako.inflate(');
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [fontkitSemEstouro(), react()],
  optimizeDeps: { exclude: ['harfbuzzjs'] },
  build: { target: 'es2022' },
  worker: { format: 'es', plugins: () => [fontkitSemEstouro()] },
  server: { fs: { allow: ['../..'] } },
});
