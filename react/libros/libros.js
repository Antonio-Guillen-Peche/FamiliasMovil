import { normalizar, temaDe } from '../biblioteca/Orden';
import { Portadas } from '../biblioteca/portadas';

const SESSION = 'biblioteca.web.1.sesion';
const CERRADA = 'biblioteca.web.1.cerrada';
const PRUEBA = 'biblioteca.eb.1.inicio';
const ORIGEN_WEB = 'biblioteca.web.1.acceso';
const VOLVER_LIBRO = 'biblioteca.web.1.libro';
const paseValido = /^[a-f0-9]{64}$/;
const alfabeto = new Intl.Collator('es', { sensitivity: 'base', numeric: true });
const el = (id) => document.getElementById(id);
const catalogo = el('catalogo');
const ficha = el('ficha');
const estanteria = el('estanteria');
const album = new Portadas();
const cubiertas = new Map();
let cliente;
let token = '';
let libros = [];
let firma;
let origen = '';
let abierto = false;
let cargando = false;
let vencimiento;
let descarga;
let fichaActual = '';

const observar = typeof IntersectionObserver === 'undefined' ? null :
  new IntersectionObserver((entradas) => {
    for (const { target, isIntersecting } of entradas) {
      if (!isIntersecting) continue;
      observar.unobserve(target);
      cubiertas.get(target)?.cargar();
    }
  }, { rootMargin: '250px 0px' });

function servicio() {
  cliente ??= import('../biblioteca/red.js').catch((error) => {
    cliente = null;
    throw error;
  });
  return cliente;
}

function estado(id, mensaje = '') {
  const nodo = el(id);
  nodo.textContent = mensaje;
  nodo.hidden = !mensaje;
}

function hex(bytes) {
  return Array.from(new Uint8Array(bytes), (n) => n.toString(16).padStart(2, '0')).join('');
}

async function entrar(evento) {
  evento.preventDefault();
  const boton = evento.currentTarget;
  if (boton.getAttribute('aria-disabled') === 'true') return;
  boton.setAttribute('aria-disabled', 'true');
  estado('aviso');
  try {
    const prueba = hex(crypto.getRandomValues(new Uint8Array(32)));
    const reto = hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(prueba)));
    sessionStorage.setItem(PRUEBA, prueba);
    sessionStorage.setItem(ORIGEN_WEB, prueba);
    sessionStorage.removeItem(CERRADA);
    if (location.hash.startsWith('#libro=')) sessionStorage.setItem(VOLVER_LIBRO, location.hash);
    else sessionStorage.removeItem(VOLVER_LIBRO);
    const acceso = new URL(boton.href);
    acceso.hash = reto;
    location.assign(acceso.href);
  } catch {
    boton.removeAttribute('aria-disabled');
    estado('aviso', 'No se ha podido abrir el acceso. Comprueba la conexión e inténtalo de nuevo.');
  }
}

async function recuperarAcceso() {
  const hash = location.hash;
  if (hash.startsWith('#pase=') || hash === '#entrar') {
    history.replaceState(null, '', location.pathname);
    const prueba = sessionStorage.getItem(ORIGEN_WEB);
    sessionStorage.removeItem(ORIGEN_WEB);
    if (prueba && prueba === sessionStorage.getItem(PRUEBA)) sessionStorage.removeItem(PRUEBA);
    const volver = sessionStorage.getItem(VOLVER_LIBRO);
    sessionStorage.removeItem(VOLVER_LIBRO);
    if (volver?.startsWith('#libro=')) history.replaceState(null, '', volver);
    if (!prueba || !paseValido.test(prueba) || !paseValido.test(hash.slice(6))) throw new Error('Acceso incompleto');
    const { solicitud } = await servicio();
    const respuesta = await solicitud('', { accion: 'canjear', pase: hash.slice(6), prueba });
    if (!respuesta.ok) throw new Error('Acceso no disponible');
    const nuevo = (await respuesta.json()).token;
    if (!paseValido.test(nuevo)) throw new Error('Sesión no disponible');
    sessionStorage.setItem(SESSION, nuevo);
  }
  if (sessionStorage.getItem(CERRADA)) return '';
  const antigua = sessionStorage.getItem(SESSION);
  if (antigua && paseValido.test(antigua)) return antigua;
  if (!(await (await servicio()).sesionGuardada())) return '';
  const nueva = hex(crypto.getRandomValues(new Uint8Array(32)));
  sessionStorage.setItem(SESSION, nueva);
  return nueva;
}

async function archivo(libro, parte, signal) {
  const actual = token;
  if (!actual) throw new Error('Sesión no disponible');
  const { solicitud } = await servicio();
  const respuesta = await solicitud(actual, { accion: 'archivo', id: libro.id, parte }, signal);
  if (respuesta.status === 401 && actual === token) cerrar('Tu sesión ha terminado. Vuelve a entrar con Familias.');
  if (!respuesta.ok || token !== actual) throw new Error('Archivo no disponible');
  const blob = await respuesta.blob();
  if (signal?.aborted || token !== actual || !blob.size) throw new Error('Archivo no disponible');
  return blob;
}

function liberarCubiertas(contenedor) {
  for (const [marco, portada] of cubiertas) {
    if (!contenedor.contains(marco)) continue;
    observar?.unobserve(marco);
    portada.soltar?.();
    if (portada.url) URL.revokeObjectURL(portada.url);
    cubiertas.delete(marco);
  }
}

function claveDeCubierta(libro) {
  return libro.clavePublica || libro.id + ':' + libro.revision;
}

function cubierta(contenedor, libro, diferida = true) {
  const marco = document.createElement('span');
  marco.className = 'cubierta sin-portada';
  marco.setAttribute('aria-hidden', 'true');
  contenedor.replaceChildren(marco);
  if (!libro.portada) return;

  const portada = {
    cargar() {
      portada.soltar = album.pedir(
        claveDeCubierta(libro),
        async (signal) => libro.clavePublica
          ? (await servicio()).portadaPublica(libro.clavePublica, signal)
          : archivo(libro, 'portada', signal),
        (blob) => {
          if (!marco.isConnected) return;
          if (portada.url) URL.revokeObjectURL(portada.url);
          portada.url = URL.createObjectURL(blob);
          const foto = document.createElement('img');
          foto.alt = '';
          foto.decoding = 'async';
          foto.src = portada.url;
          marco.classList.remove('sin-portada');
          marco.replaceChildren(foto);
        },
      );
    },
  };
  cubiertas.set(marco, portada);
  if (diferida && observar) observar.observe(marco);
  else portada.cargar();
}

function prepararLibro(obra) {
  const { id, titulo, portada, revision } = obra;
  const descripcion = typeof obra.descripcion === 'string' ? obra.descripcion : '';
  const tema = temaDe({ titulo, descripcion, tema: typeof obra.tema === 'string' ? obra.tema : '' });
  const formatos = Array.isArray(obra.formatos)
    ? obra.formatos.map((entrada) => entrada?.formato) : [obra.formato];
  return {
    id, titulo, portada: Boolean(portada), descripcion, tema, revision: revision ?? '',
    clavePublica: typeof portada === 'string' ? portada : '',
    formatos: [...new Set(formatos.filter((f) => f === 'PDF' || f === 'EPUB'))],
    antiguo: !Array.isArray(obra.formatos),
    busqueda: normalizar([titulo, tema, descripcion].join(' ')),
  };
}

function montarEstanteria() {
  liberarCubiertas(estanteria);
  estanteria.replaceChildren();
  for (const libro of libros) {
    const tarjeta = el('tarjeta').content.firstElementChild.cloneNode(true);
    const enlace = tarjeta.querySelector('a');
    enlace.href = '#libro=' + encodeURIComponent(libro.id);
    tarjeta.querySelector('h3').textContent = libro.titulo;
    const tema = tarjeta.querySelector('.libro-tema');
    tema.textContent = libro.tema === 'Sin clasificar' ? '' : libro.tema;
    tema.hidden = !tema.textContent;
    const formatos = tarjeta.querySelector('.libro-formatos');
    formatos.textContent = libro.formatos.join(' · ');
    formatos.hidden = !formatos.textContent;
    estanteria.append(tarjeta);
    cubierta(tarjeta.querySelector('.espacio-cubierta'), libro);
    libro.tarjeta = tarjeta;
  }

  const selector = el('tema');
  const anterior = selector.value;
  const temas = [...new Set(libros.map((libro) => libro.tema))].sort(alfabeto.compare);
  selector.replaceChildren(new Option('Todos los temas', ''), ...temas.map((tema) => new Option(tema, tema)));
  selector.value = temas.includes(anterior) ? anterior : '';
  aplicarFiltros();
}

function aplicarFiltros() {
  const terminos = normalizar(el('buscar').value).split(' ').filter(Boolean);
  const tema = el('tema').value;
  const orden = el('orden').value === 'alfabetico'
    ? [...libros].sort((a, b) => alfabeto.compare(a.titulo, b.titulo)) : libros;
  let total = 0;
  for (const libro of orden) {
    libro.tarjeta.hidden = Boolean(tema && tema !== libro.tema) || !terminos.every((t) => libro.busqueda.includes(t));
    if (!libro.tarjeta.hidden) total++;
    estanteria.append(libro.tarjeta);
  }
  el('recuento').textContent = total === 1 ? '1 libro' : total + ' libros';
  el('limpiar').hidden = !(tema || terminos.length);
  estado('vacio', total ? '' : libros.length
    ? 'No hay libros que coincidan con esos filtros.' : 'Todavía no hay libros publicados.');
}

async function guardar(libro, formato, boton) {
  if (descarga) return;
  const control = new AbortController();
  descarga = control;
  const anterior = boton.textContent;
  boton.disabled = true;
  boton.textContent = 'Descargando…';
  estado('ficha-aviso');
  try {
    const blob = await archivo(libro, libro.antiguo ? 'libro' : formato.toLowerCase(), control.signal);
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = (libro.titulo.replace(/[\\/:*?"<>|\x00-\x1f]/g, ' ').trim().slice(0, 170) || 'Libro') + '.' + formato.toLowerCase();
    document.body.append(enlace);
    enlace.click();
    enlace.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30000);
  } catch {
    if (!control.signal.aborted && fichaActual === libro.id && token) {
      estado('ficha-aviso', 'No se ha podido descargar el libro. Inténtalo otra vez.');
    }
  } finally {
    if (descarga === control) descarga = null;
    boton.disabled = false;
    boton.textContent = anterior;
  }
}

function libroDeLaRuta() {
  if (!location.hash.startsWith('#libro=')) return '';
  try { return decodeURIComponent(location.hash.slice(7)); } catch { return ''; }
}

function mostrarRuta() {
  const pedido = libroDeLaRuta();
  const libro = libros.find((entrada) => entrada.id === pedido);
  const anterior = fichaActual;
  fichaActual = libro ? libro.id : '';
  el('portada').hidden = Boolean(libro);
  catalogo.hidden = Boolean(libro);
  ficha.hidden = !libro;
  document.title = libro ? libro.titulo + ' · Biblioteca Godworker' : 'Biblioteca · Godworker';
  if (!libro) {
    liberarCubiertas(ficha);
    el('ficha-cubierta').replaceChildren();
    el('ficha-formatos').replaceChildren();
    el('titulo-ficha').textContent = '';
    el('ficha-tema').textContent = '';
    el('ficha-descripcion').textContent = '';
    estado('ficha-aviso');
    if (pedido && origen) estado('aviso', 'Este libro ya no está en la colección.');
    if (anterior) el('titulo-catalogo').scrollIntoView();
    return;
  }
  liberarCubiertas(ficha);
  estado('ficha-aviso');
  cubierta(el('ficha-cubierta'), libro, false);
  el('titulo-ficha').textContent = libro.titulo;
  el('ficha-tema').textContent = libro.tema === 'Sin clasificar' ? '' : libro.tema;
  el('ficha-descripcion').textContent = libro.descripcion;
  el('ficha-acceso').hidden = abierto || !libro.formatos.length;
  el('entrar-desde-ficha').removeAttribute('aria-disabled');
  el('ficha-formatos').replaceChildren(...libro.formatos.map((formato) => {
    if (!abierto) {
      const etiqueta = document.createElement('span');
      etiqueta.className = 'formato-etiqueta';
      etiqueta.textContent = formato;
      return etiqueta;
    }
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'boton';
    boton.textContent = 'Descargar ' + formato;
    boton.addEventListener('click', () => void guardar(libro, formato, boton));
    return boton;
  }));
  if (anterior !== fichaActual) {
    ficha.scrollIntoView();
    el('titulo-ficha').focus({ preventScroll: true });
  }
}

function mostrarApoyo(numero) {
  const movil = typeof numero === 'string' && /^[67]\d{8}$/.test(numero) ? numero.match(/.{3}/g).join(' ') : '';
  el('movil-bizum').textContent = movil;
  el('bizum-directo').hidden = !movil;
  el('copiar-bizum').hidden = !movil || !navigator.clipboard?.writeText;
  el('guia-bizum').hidden = Boolean(movil);
  el('aviso-bizum').textContent = '';
}

function pintarAcceso() {
  el('acceso').hidden = abierto;
  el('salir').hidden = !abierto;
  el('entrar').removeAttribute('aria-disabled');
}

function ponerCatalogo(obras, fuente) {
  const coleccion = obras.filter((obra) =>
    typeof obra?.id === 'string' && typeof obra.titulo === 'string').map(prepararLibro);
  const nuevaFirma = JSON.stringify([fuente, coleccion]);
  const cambio = nuevaFirma !== firma;
  if (cambio) {
    if (origen !== fuente) {
      liberarCubiertas(estanteria);
      liberarCubiertas(ficha);
      album.cerrar();
    }
    origen = fuente;
    firma = nuevaFirma;
    libros = coleccion;
    album.conservar(new Set(libros.map(claveDeCubierta)));
    montarEstanteria();
  }
  el('filtros').hidden = !libros.length;
  return cambio;
}

function cerrar(mensaje) {
  window.clearTimeout(vencimiento);
  token = '';
  abierto = false;
  descarga?.abort();
  descarga = undefined;
  sessionStorage.removeItem(SESSION);
  sessionStorage.setItem(CERRADA, '1');
  if (origen === 'familias') {
    ponerCatalogo([], '');
    estado('vacio', 'Cargando los libros…');
  }
  pintarAcceso();
  mostrarRuta();
  mostrarApoyo();
  estado('aviso', mensaje);
}

async function leerFamilias(solicitud, actual) {
  if (!actual) return null;
  const respuesta = await solicitud(actual);
  if (actual !== token) return null;
  if (respuesta.status === 401) {
    cerrar('Tu sesión ha terminado. Vuelve a entrar con Familias.');
    return null;
  }
  if (!respuesta.ok) throw new Error('No se pudo verificar el acceso de Familias.');
  const datos = await respuesta.json();
  if (actual !== token) return null;
  const plazo = datos.fin * 1000 - Date.now();
  if (!Array.isArray(datos.obras) || !Number.isSafeInteger(datos.fin) || plazo <= 0) {
    throw new Error('El catálogo no está disponible.');
  }
  window.clearTimeout(vencimiento);
  vencimiento = window.setTimeout(
    () => {
      cerrar('Tu sesión ha terminado. Vuelve a entrar con Familias.');
      void cargar();
    },
    Math.min(plazo, 2147483647),
  );
  return datos;
}

async function cargar() {
  if (cargando) return;
  cargando = true;
  const actual = token;
  const estabaAbierto = abierto;
  el('reintentar').hidden = true;
  try {
    const { catalogoPublico, solicitud } = await servicio();
    const [exterior, familias] = await Promise.allSettled([catalogoPublico(), leerFamilias(solicitud, actual)]);
    const datos = actual === token && familias.status === 'fulfilled' ? familias.value : null;
    if (datos) {
      abierto = true;
      estado('aviso');
      pintarAcceso();
      mostrarApoyo(datos.bizum);
    }
    let cambio;
    if (exterior.status === 'fulfilled') {
      cambio = ponerCatalogo(exterior.value, 'publico');
    } else if (datos) {
      cambio = ponerCatalogo(datos.obras.filter((obra) => obra?.tipo === 'libro' && obra.visible !== false), 'familias');
    } else {
      throw new Error('Catálogo no disponible.');
    }
    if (familias.status === 'rejected' && actual === token) {
      estado('aviso', 'No se ha podido comprobar el acceso de Familias. Inténtalo de nuevo.');
      el('reintentar').hidden = false;
    }
    if (cambio || abierto !== estabaAbierto) mostrarRuta();
  } catch {
    ponerCatalogo([], '');
    el('recuento').textContent = '';
    el('reintentar').hidden = false;
    estado('vacio', 'Ahora mismo no podemos mostrar el catálogo.');
    mostrarRuta();
  } finally {
    cargando = false;
  }
}

el('entrar').addEventListener('click', (evento) => void entrar(evento));
el('entrar-desde-ficha').addEventListener('click', (evento) => void entrar(evento));
el('reintentar').addEventListener('click', () => void cargar());
el('salir').addEventListener('click', () => {
  const anterior = token;
  cerrar('Has salido de la biblioteca.');
  void servicio().then(({ solicitud }) => solicitud(anterior, { accion: 'salir' })).catch(() => {});
  (fichaActual ? el('entrar-desde-ficha') : el('entrar')).focus({ preventScroll: true });
  if (!origen) void cargar();
});
el('buscar').addEventListener('input', aplicarFiltros);
el('tema').addEventListener('change', aplicarFiltros);
el('orden').addEventListener('change', aplicarFiltros);
el('limpiar').addEventListener('click', () => {
  el('tema').value = '';
  el('buscar').value = '';
  aplicarFiltros();
  el('buscar').focus();
});
el('copiar-bizum').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(el('movil-bizum').textContent.replaceAll(' ', ''));
    el('aviso-bizum').textContent = 'Número copiado.';
  } catch {
    el('aviso-bizum').textContent = 'Puedes seleccionar el número y copiarlo.';
  }
});
window.addEventListener('hashchange', mostrarRuta);
window.addEventListener('online', () => void cargar());
window.addEventListener('pageshow', (evento) => {
  if (evento.persisted) location.reload();
});
function renovarSiVisible() {
  if (!document.hidden) void cargar();
}
document.addEventListener('visibilitychange', renovarSiVisible);
window.setInterval(renovarSiVisible, 120000);
const primeraCarga = cargar();
void recuperarAcceso().then(async (sesion) => {
  if (!sesion) return;
  await primeraCarga;
  token = sesion;
  return cargar();
}).catch(() => estado('aviso', 'Vuelve a entrar con tu cuenta de Familias.'));
