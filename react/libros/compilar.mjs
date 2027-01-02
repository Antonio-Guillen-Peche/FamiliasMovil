import { createHash } from 'node:crypto';
import { copyFile, readFile, readdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build, transformWithEsbuild } from 'vite';

const archivoTema = new URL('./tema.js', import.meta.url);
const tema = await readFile(archivoTema, 'utf8');
const { code } = await transformWithEsbuild(tema, fileURLToPath(archivoTema), {
  format: 'iife',
  minify: true,
  target: 'safari16',
});
const leer = (nombre) => readFile(new URL(nombre, import.meta.url), 'utf8');
const marcaDe = async (nombre) => {
  const svg = await readFile(new URL(nombre, import.meta.url));
  return 'url(data:image/svg+xml;base64,' + svg.toString('base64') + ')';
};
const [control, estilo, noche, normal] = await Promise.all([
  leer('./arranque.js'), leer('./arranque.css'),
  marcaDe('./berrueco-noche.svg'), marcaDe('../biblioteca/public/marca.svg'),
]);
const inicio = code.trim() + '\n' + control.trim();
const permiso = (contenido) => "'sha256-" + createHash('sha256').update(contenido).digest('base64') + "'";
const marcaInicio = '<!-- arranque de Biblioteca -->';
const marcaEstilos = '<!-- estilos de Biblioteca -->';
const politica = "default-src 'self';";
const salida = new URL('../../libros/', import.meta.url);

await build({
  configFile: false,
  root: fileURLToPath(new URL('./', import.meta.url)),
  base: './',
  build: {
    outDir: fileURLToPath(salida),
    emptyOutDir: true,
    assetsDir: '',
    assetsInlineLimit: 0,
    target: ['es2022', 'safari16'],
  },
});

// La fuente ya tiene su nombre definitivo cuando se firma el estilo inicial.
const archivoPortada = new URL('index.html', salida);
const portada = await readFile(archivoPortada, 'utf8');
const fuente = portada.match(/<link rel="preload" href="([^"]+)" as="font"/)?.[1];
const estilosWeb = portada.match(/<link rel="stylesheet"[^>]*>/g);
if (!portada.includes(marcaInicio) || !portada.includes(marcaEstilos) || !portada.includes(politica) ||
    !fuente || !estilosWeb?.length) {
  throw new Error('Falta el punto de entrada de Biblioteca.');
}
const estilosInicio = '@font-face{font-family:Manrope;src:url("' + fuente +
  '") format("woff2");font-weight:200 800;font-display:swap;}\n' +
  ':root{--sello-apertura-noche:' + noche + ';--sello-apertura-normal:' + normal + ';}\n' +
  estilo.trim();
const estilosDiferidos = estilosWeb.map((etiqueta) => etiqueta.replace('<link', '<link data-estilo-biblioteca')).join('\n');
await writeFile(archivoPortada, portada
  .replace(politica, politica + " script-src 'self' " + permiso(inicio) +
    "; style-src 'self' " + permiso(estilosInicio) + ';')
  .replace(marcaInicio, () => '<style>' + estilosInicio + '</style>\n<script>' + inicio + '</script>')
  .replace(/^[ \t]*<link rel="stylesheet"[^>]*>[ \t]*\r?\n/gm, '')
  .replace(marcaEstilos, () => '<template id="estilos-arranque">' + estilosDiferidos +
    '</template>\n<noscript>' + estilosWeb.join('\n') + '</noscript>'), 'utf8');

// Vite acaba de generar la portada y sus recursos públicos. El acceso se añade después.
const recursos = ['./', ...(await readdir(salida)).sort()
  .filter((nombre) => /\.(?:css|js|png|svg|webmanifest|webp|woff2)$/.test(nombre))
  .map((nombre) => './' + nombre)];
const servicioPublico = await leer('../scripts/servicio-biblioteca.js');
const version = createHash('sha256').update(servicioPublico);
for (const recurso of recursos) {
  version.update(recurso).update(await readFile(recurso === './' ? archivoPortada : new URL(recurso, salida)));
}
await writeFile(new URL('sw.js', salida), servicioPublico
  .replace('__PUBLICOS__', JSON.stringify(recursos))
  .replace('__VERSION__', version.digest('hex').slice(0, 16)));

// Reutiliza el acceso que ya compila Familias en el mismo dominio.
const acceso = await readFile(new URL('../biblioteca.html', import.meta.url), 'utf8');
const temaAcceso = `<style>
  .entrada > .instalar { display: none !important; }
  html, body, * { scrollbar-width: none !important; }
  ::-webkit-scrollbar { display: none; }
  html[data-tema-biblioteca="noche"] {
    color-scheme: dark;
    --paper: #151925;
    --card: #212737;
    --ink: #f5f6fc;
    --ink2: #dce2f2;
    --soft: #bac2d5;
    --line: #414b65;
    --line2: #2b3348;
    --red: #f197a4;
    --red-bg: #403039;
    --gold: #a9a0a9;
    --dorado: #f0e9e5;
    --frente: #251e21;
    background: var(--paper);
  }
  html[data-tema-biblioteca="noche"] body[data-view="carga"] { background: var(--paper); }
</style>
<script type="module" src="./tema.js"></script>`;
const entradaWeb = acceso
  .replace(/^[ \t]*<(?:meta name="(?:apple-)?mobile-web-app-[^"]+"|link rel="(?:manifest|apple-touch-icon|apple-touch-startup-image)")[^>]*>\r?\n/gm, '')
  .replace(/(name="viewport"\s+content=")[^"]+/, '$1width=device-width, initial-scale=1')
  .replaceAll('./assets/', '../react/assets/')
  .replace('<title>Entrar en la Biblioteca</title>', '<title>Acceso · Biblioteca Godworker</title>')
  .replace('</head>', temaAcceso + '\n</head>');
if (!entradaWeb.includes('src="../react/assets/main-') || entradaWeb.includes('rel="manifest"')) {
  throw new Error('Revisa la plantilla de acceso de Familias.');
}
await Promise.all([
  writeFile(new URL('biblioteca.html', salida), entradaWeb, 'utf8'),
  copyFile(archivoTema, new URL('tema.js', salida)),
]);

// Las versiones antiguas del panel necesitan la proyección en su transacción.
const admin = new URL('../../biblioteca/admin/', import.meta.url);
const original = 'panel-TDE45LZU.js';
const actualizado = 'panel-catalogo-publico.js';
const plantilla = new URL('index.html', admin);
const html = await readFile(plantilla, 'utf8');
const entrada = html.match(/<script[^>]*src="\.\/(panel-[\w-]+\.js)"/)?.[1];
const errorPanel = 'Revisa la integración con la versión publicada de Administración.';
if (!entrada) throw new Error(errorPanel);
if (/^panel-temas-[a-f0-9]{12}\.js$/.test(entrada)) {
  await import('../scripts/temas-panel.mjs');
} else if (entrada === original || entrada === actualizado) {
  const panel = await readFile(new URL(original, admin), 'utf8');
  const confirmacion = 's.set(l,{txt:o,rev:n.version+1})';
  const leer = 'if(a.accion==="leer")return n;';
  if (panel.split(confirmacion).length !== 2 || panel.split(leer).length !== 2) throw new Error(errorPanel);
  const panelPublico = panel
    .replace(confirmacion, confirmacion + ';s.set(Nt(t,"bibliotecaPublica","catalogo"),proyectarBiblioteca(n,n.version+1))')
    .replace(leer, 'if(a.accion==="leer"){await conciliarBiblioteca(t,Nt,_m).catch(()=>{});return n}');
  await Promise.all([
    copyFile(new URL('./proyeccion.js', import.meta.url), new URL('proyeccion-catalogo.js', admin)),
    writeFile(new URL(actualizado, admin),
      'import {conciliarBiblioteca,proyectarBiblioteca} from "./proyeccion-catalogo.js";\n' + panelPublico, 'utf8'),
    writeFile(plantilla, html.replace('src="./' + original + '"', 'src="./' + actualizado + '"'), 'utf8'),
  ]);
} else {
  const panel = await readFile(new URL(entrada, admin), 'utf8');
  if (!panel.includes('"bibliotecaPublica","catalogo"')) throw new Error(errorPanel);
}

