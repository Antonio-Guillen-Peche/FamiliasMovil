import { cp, mkdir, readdir, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const raiz = new URL('./', import.meta.url);
const salida = new URL('./dist/', raiz);
await rm(salida, { force: true, recursive: true });
await mkdir(salida, { recursive: true });

await cp(new URL('./react/dist/', raiz), new URL('./react/', salida), {
  recursive: true,
  force: true,
});

const ficheros = await readdir(raiz, { withFileTypes: true });
for (const fichero of ficheros) {
  if (!fichero.isFile() || !/\.(?:png|svg|html|js|css|woff2|webmanifest)$/.test(fichero.name)) continue;
  await cp(new URL(fichero.name, raiz), new URL(fichero.name, salida));
}

console.log(fileURLToPath(salida));
