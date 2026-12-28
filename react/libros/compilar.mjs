import { readFile, writeFile } from 'node:fs/promises';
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

// Reutiliza el acceso que ya compila Familias en el mismo dominio.
const acceso = await readFile(new URL('../biblioteca.html', import.meta.url), 'utf8');
const entradaWeb = acceso
  .replace(/^[ \t]*<(?:meta name="(?:apple-)?mobile-web-app-[^"]+"|link rel="(?:manifest|apple-touch-icon|apple-touch-startup-image)")[^>]*>\r?\n/gm, '')
  .replace(/(name="viewport"\s+content=")[^"]+/, '$1width=device-width, initial-scale=1')
  .replaceAll('./assets/', '../react/assets/')
  .replace('<title>Entrar en la Biblioteca</title>', '<title>Acceso · Biblioteca Godworker</title>')
  .replace('</head>', '<style>.entrada > .instalar{display:none!important}</style>\n</head>');
if (!entradaWeb.includes('src="../react/assets/main-') || entradaWeb.includes('rel="manifest"')) {
  throw new Error('Revisa la plantilla de acceso de Familias.');
}
await writeFile(new URL('../../libros/biblioteca.html', import.meta.url), entradaWeb, 'utf8');
