import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

// El repositorio conserva el panel publicado. Sus campos nuevos tienen módulos propios.
const panel = new URL('../../biblioteca/admin/', import.meta.url);
const original = 'panel-JSFXDR7V.js';
const ruta = (nombre) => new URL(nombre, panel);
const version = (contenido) => createHash('sha256').update(contenido).digest('hex').slice(0, 12);

function reemplazarUnaVez(contenido, anterior, nuevo) {
  if (contenido.split(anterior).length !== 2) throw new Error('Cambió la integración del panel de Biblioteca.');
  return contenido.replace(anterior, nuevo);
}

const [codigo, plantilla, componente, estilos, publicacion, proyeccion] = await Promise.all([
  readFile(ruta(original), 'utf8'),
  readFile(ruta('index.html'), 'utf8'),
  readFile(ruta('campo-tema.js'), 'utf8'),
  readFile(ruta('campo-tema.css'), 'utf8'),
  readFile(ruta('campo-publicacion.js'), 'utf8'),
  readFile(new URL('../libros/proyeccion.js', import.meta.url), 'utf8'),
]);
const temasAnteriores = 'opciones:[...new Set([...YC,...t.obras.map(wl)])].sort((B,G)=>B.localeCompare(G,"es"))';
const campoAnterior = String.raw`(0,A.jsxs)("label",{children:["Tema",(0,A.jsx)("input",{name:"tema","aria-label":"Tema",maxLength:60,list:"temas-biblioteca",defaultValue:t.tema||"",placeholder:"Autom\xE1tico \xB7 "+wl({...t,titulo:_,descripcion:m,tema:""})}),(0,A.jsx)("datalist",{id:"temas-biblioteca",children:e.map(z=>(0,A.jsx)("option",{value:z},z))}),(0,A.jsx)("small",{children:"Elige un tema o escribe uno nuevo. Si lo dejas vac\xEDo, se deduce del t\xEDtulo y la descripci\xF3n."})]})`;
const nuevoCampo = '(0,A.jsx)(CampoTemaBiblioteca,{temas:e,inicial:t.tema||"",automatico:wl({...t,titulo:_,descripcion:m,tema:""}),ocupado:d},t.id)';
const montaje = 'window.top===window.self&&(0,iw.createRoot)';
const visibilidadAnterior = String.raw`(0,A.jsxs)("label",{className:"t-check",children:[(0,A.jsx)("input",{type:"checkbox",name:"visible",defaultChecked:t.visible}),"Visible para las familias"]}),(0,A.jsx)("small",{children:"Si la dejas desmarcada, solo t\xFA ver\xE1s esta ficha en el panel."})`;
const campoPublicacion = '(0,A.jsx)(CampoPublicacionBiblioteca,{visible:t.visible,publica:t.publica,ocupado:d},t.id)';
const moduloProyeccion = 'proyeccion-catalogo-' + version(proyeccion) + '.js';

let actualizado = reemplazarUnaVez(codigo, temasAnteriores, 'opciones:temasDelCatalogo(t.obras,Mn)');
actualizado = reemplazarUnaVez(actualizado, campoAnterior, nuevoCampo);
actualizado = reemplazarUnaVez(actualizado, visibilidadAnterior,
  't.tipo==="app"?' + campoPublicacion + ':(0,A.jsxs)(K.Fragment,{children:[' + visibilidadAnterior + ']})');
actualizado = reemplazarUnaVez(actualizado, 'visible:he.has("visible"),enlace:',
  'visible:he.has("visible"),publica:he.has("publica"),enlace:');
actualizado = reemplazarUnaVez(actualizado, '};typeof s.tema==',
  '};if(l.tipo==="app")l.publica=l.visible&&s.publica===!0;typeof s.tema==');
actualizado = reemplazarUnaVez(actualizado, 'children:G.visible?"Visible":"Oculto"',
  'children:G.visible?(G.tipo==="app"?(aplicacionPublicada(G)?"Familias y web":"Solo Familias"):"Visible"):"Oculto"');
actualizado = reemplazarUnaVez(actualizado, String.raw`B.visible?"Publicaci\xF3n disponible para las familias.":"Ficha guardada y oculta."`,
  String.raw`B.visible?(aplicacionPublicada(B)?"Aplicaci\xF3n publicada en la Biblioteca web y en Familias.":"Publicaci\xF3n disponible para las familias."):"Ficha guardada y oculta."`);
actualizado = reemplazarUnaVez(actualizado, 'await CC(t,gt,Df)', 'await conciliarBiblioteca(t,gt,Df)');
actualizado = reemplazarUnaVez(actualizado, 'qg(r,r.version+1)', 'proyectarBiblioteca(r,r.version+1)');

const inicioProyeccion = actualizado.indexOf('var xC=["PDF","EPUB"],JD=');
const inicioLector = actualizado.indexOf('var EC=Nr(di,"biblioteca-lector")');
const proyeccionAnterior = actualizado.slice(inicioProyeccion, inicioLector);
if (inicioProyeccion < 0 || !proyeccionAnterior.includes('function qg(') || !proyeccionAnterior.includes('async function CC(')) {
  throw new Error('Cambió la proyección del panel de Biblioteca.');
}
actualizado = reemplazarUnaVez(actualizado, proyeccionAnterior, '');
actualizado = reemplazarUnaVez(actualizado, montaje,
  'const CampoTemaBiblioteca=crearCampoTema(K,Mn),CampoPublicacionBiblioteca=crearCampoPublicacion(K);\n' + montaje);
actualizado = [
  'import { crearCampoTema, temasDelCatalogo } from "./campo-tema.js?v=' + version(componente) + '";',
  'import { crearCampoPublicacion } from "./campo-publicacion.js?v=' + version(publicacion) + '";',
  'import { aplicacionPublicada, conciliarBiblioteca, proyectarBiblioteca } from "./' + moduloProyeccion + '";',
  actualizado,
].join('\n');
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
await writeFile(ruta(moduloProyeccion), proyeccion);
await writeFile(ruta('index.html'), pagina);
console.log(entrada);
