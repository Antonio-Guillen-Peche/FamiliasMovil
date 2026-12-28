import { fileURLToPath } from 'node:url';
import { build } from 'vite';

await build({
  configFile: false,
  root: fileURLToPath(new URL('./', import.meta.url)),
  base: './',
  build: {
    outDir: fileURLToPath(new URL('../../libros/', import.meta.url)),
    emptyOutDir: true,
    assetsDir: '',
    assetsInlineLimit: 0,
    target: ['es2022', 'safari16'],
  },
});
