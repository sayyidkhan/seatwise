import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const pages = { home: '', sis: 'sis/', expo: 'expo/', mbs: 'mbs/', star: 'star/', movie: 'movie/', sia: 'sia/' };

export default defineConfig({
  build: {
    rollupOptions: {
      input: Object.fromEntries(Object.entries(pages).map(([name, path]) => [
        name, fileURLToPath(new URL('./' + path + 'index.html', import.meta.url)),
      ])),
    },
  },
});
