import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';

/** Em teste, troca src/firebase.ts por um módulo vazio: o pacote sai sem nenhum acesso ao banco real. */
const isolaTeste = (): Plugin => {
  const producao = /AMBIENTE = 'producao'/.test(readFileSync(new URL('./src/config.ts', import.meta.url), 'utf8'));
  return {
    name: 'isola-teste', enforce: 'pre',
    resolveId: id => !producao && /\/firebase$/.test(id) ? '\0sem-banco' : null,
    load: id => id === '\0sem-banco' ? 'export {}' : null
  };
};

export default defineConfig({
  plugins: [isolaTeste()],
  server: {
    // O AI Studio desliga o HMR pela variável DISABLE_HMR.
    hmr: process.env.DISABLE_HMR !== 'true',
    watch: process.env.DISABLE_HMR === 'true' ? null : {}
  }
});
