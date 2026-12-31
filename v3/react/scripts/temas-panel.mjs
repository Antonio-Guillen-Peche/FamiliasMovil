import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

// El repositorio conserva el panel publicado. El campo se mantiene en su propio módulo.
const panel = new URL('../../biblioteca/admin/', import.meta.url);
const original = 'panel-JSFXDR7V.js';
const ruta = (nombre) => new URL(nombre, panel);
const version = (contenido) => createHash('sha256').update(contenido).digest('hex').slice(0, 12);

function reemplazarUnaVez(contenido, anterior, nuevo) {
  if (contenido.split(anterior).length !== 2) throw new Error('Cambió la integración del panel de Biblioteca.');
  return contenido.replace(anterior, nuevo);
}

const [codigo, plantilla, componente, estilos] = await Promise.all([
  readFile(ruta(original), 'utf8'),
  readFile(ruta('index.html'), 'utf8'),
  readFile(ruta('campo-tema.js'), 'utf8'),
  readFile(ruta('campo-tema.css'), 'utf8'),
]);
const temasAnteriores = 'opciones:[...new Set([...YC,...t.obras.map(wl)])].sort((B,G)=>B.localeCompare(G,"es"))';
const campoAnterior = String.raw`(0,A.jsxs)("label",{children:["Tema",(0,A.jsx)("input",{name:"tema","aria-label":"Tema",maxLength:60,list:"temas-biblioteca",defaultValue:t.tema||"",placeholder:"Autom\xE1tico \xB7 "+wl({...t,titulo:_,descripcion:m,tema:""})}),(0,A.jsx)("datalist",{id:"temas-biblioteca",children:e.map(z=>(0,A.jsx)("option",{value:z},z))}),(0,A.jsx)("small",{children:"Elige un tema o escribe uno nuevo. Si lo dejas vac\xEDo, se deduce del t\xEDtulo y la descripci\xF3n."})]})`;
const nuevoCampo = '(0,A.jsx)(CampoTemaBiblioteca,{temas:e,inicial:t.tema||"",automatico:wl({...t,titulo:_,descripcion:m,tema:""}),ocupado:d},t.id)';
const montaje = 'window.top===window.self&&(0,iw.createRoot)';

let actualizado = reemplazarUnaVez(codigo, temasAnteriores, 'opciones:temasDelCatalogo(t.obras,Mn)');
actualizado = reemplazarUnaVez(actualizado, campoAnterior, nuevoCampo);
actualizado = reemplazarUnaVez(actualizado, montaje, 'const CampoTemaBiblioteca=crearCampoTema(K,Mn);\n' + montaje);
actualizado = 'import { crearCampoTema, temasDelCatalogo } from "./campo-tema.js?v=' + version(componente) + '";\n' + actualizado;
const entrada = 'panel-temas-' + version(actualizado) + '.js';
const script = plantilla.match(/<script type="module" src="\.\/panel-(?:JSFXDR7V|temas-[a-f0-9]{12})\.js"><\/script>/)?.[0];
if (!script) throw new Error('No se encuentra la entrada del panel de Biblioteca.');

const enlace = '<link rel="stylesheet" href="./campo-tema.css?v=' + version(estilos) + '">';
const anterior = plantilla.match(/<link rel="stylesheet" href="\.\/campo-tema\.css\?v=[a-f0-9]{12}">/)?.[0];
const estilosSala = '<link rel="stylesheet" href="../sala-v1.css?inicio=2">';
const pagina = reemplazarUnaVez(
  reemplazarUnaVez(plantilla, script, '<script type="module" src="./' + entrada + '"></script>'),
  anterior ?? estilosSala,
  anterior ? enlace : estilosSala + '\n' + enlace,
);

await writeFile(ruta(entrada), actualizado);
await writeFile(ruta('index.html'), pagina);
console.log(entrada);
