import { normalizar, temaDe } from '../biblioteca/Orden';
import { Portadas } from '../biblioteca/portadas';
import { catalogoPublico } from '../biblioteca/catalogo-publico.js';
import { enlaceDeAplicacion } from './proyeccion.js';

const SESSION = 'biblioteca.web.1.sesion';
const CERRADA = 'biblioteca.web.1.cerrada';
const PRUEBA = 'biblioteca.eb.1.inicio';
const ORIGEN_WEB = 'biblioteca.web.1.acceso';
const VOLVER_LIBRO = 'biblioteca.web.1.libro';
const paseValido = /^[a-f0-9]{64}$/;
const esRutaDeBiblioteca = (hash) => hash === '#colecciones' || hash === '#aplicaciones' ||
  hash?.startsWith('#coleccion=') || hash?.startsWith('#libro=') || hash?.startsWith('#aplicacion=');
export const alfabeto = new Intl.Collator('es', { sensitivity: 'base', numeric: true });

export const album = new Portadas();
let cliente;
let token = '';
let firma;
let carga;
let comprobacion;
let catalogoEnDirecto = false;
let actualizacionesEnDirecto = 0;
let vencimiento;
let descarga;
let estado = { libros: [], aplicaciones: [], origen: '', fase: 'cargando', comprobado: false, sesion: false, entrando: false, aviso: '', bizum: '' };
const cambios = new Set();

export function suscribir(funcion) {
  cambios.add(funcion);
  return () => cambios.delete(funcion);
}

export const estadoBiblioteca = () => estado;

function actualizar(datos) {
  estado = { ...estado, ...datos };
  for (const cambio of cambios) cambio();
}

function servicio() {
  cliente ??= import('../biblioteca/red.js').catch((error) => {
    cliente = null;
    throw error;
  });
  return cliente;
}

function hex(bytes) {
  return Array.from(new Uint8Array(bytes), (n) => n.toString(16).padStart(2, '0')).join('');
}

export async function entrarConFamilias() {
  if (estado.entrando) return;
  actualizar({ entrando: true, aviso: '' });
  try {
    const prueba = hex(crypto.getRandomValues(new Uint8Array(32)));
    const reto = hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(prueba)));
    sessionStorage.setItem(PRUEBA, prueba);
    sessionStorage.setItem(ORIGEN_WEB, prueba);
    sessionStorage.removeItem(CERRADA);
    if (esRutaDeBiblioteca(location.hash)) sessionStorage.setItem(VOLVER_LIBRO, location.hash);
    else sessionStorage.removeItem(VOLVER_LIBRO);
    const acceso = new URL('./biblioteca.html', location.href);
    acceso.hash = reto;
    location.assign(acceso.href);
  } catch {
    actualizar({ entrando: false, aviso: 'No se ha podido abrir el acceso. Inténtalo de nuevo.' });
  }
}

async function recuperarAcceso() {
  const hash = location.hash;
  if (hash.startsWith('#pase=') || hash === '#entrar') {
    const prueba = sessionStorage.getItem(ORIGEN_WEB);
    sessionStorage.removeItem(ORIGEN_WEB);
    if (prueba && prueba === sessionStorage.getItem(PRUEBA)) sessionStorage.removeItem(PRUEBA);
    const volver = sessionStorage.getItem(VOLVER_LIBRO);
    sessionStorage.removeItem(VOLVER_LIBRO);
    history.replaceState(null, '', esRutaDeBiblioteca(volver) ? volver : location.pathname + location.search);
    window.dispatchEvent(new Event('hashchange'));
    if (!prueba || !paseValido.test(prueba) || !paseValido.test(hash.slice(6))) throw new Error('Acceso incompleto.');
    const { solicitud } = await servicio();
    const respuesta = await solicitud('', { accion: 'canjear', pase: hash.slice(6), prueba });
    if (!respuesta.ok) throw new Error('Acceso no disponible.');
    const nuevo = (await respuesta.json()).token;
    if (!paseValido.test(nuevo)) throw new Error('Sesión no disponible.');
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

function cerrar(mensaje) {
  window.clearTimeout(vencimiento);
  token = '';
  descarga?.abort();
  sessionStorage.removeItem(SESSION);
  sessionStorage.setItem(CERRADA, '1');
  if (estado.origen === 'familias') ponerCatalogo([], '', 'cargando');
  actualizar({ sesion: false, bizum: '', aviso: mensaje });
}

export function cerrarSesion() {
  const anterior = token;
  cerrar('Has salido de la biblioteca.');
  void servicio().then(({ solicitud }) => solicitud(anterior, { accion: 'salir' })).catch(() => {});
  if (!estado.origen) void cargarBiblioteca();
}

async function archivo(libro, parte, signal) {
  const actual = token;
  if (!actual) throw new Error('Sesión no disponible.');
  const { solicitud } = await servicio();
  const respuesta = await solicitud(actual, { accion: 'archivo', id: libro.id, parte }, signal);
  if (respuesta.status === 401 && actual === token) {
    cerrar('Tu sesión ha terminado. Vuelve a entrar con Familias.');
    void cargarBiblioteca();
  }
  if (!respuesta.ok || token !== actual) throw new Error('Archivo no disponible.');
  const blob = await respuesta.blob();
  if (signal.aborted || token !== actual || !blob.size) throw new Error('Archivo no disponible.');
  return blob;
}

export function claveDeCubierta(libro) {
  return libro.clavePublica || libro.id + ':' + libro.revision;
}

export async function leerCubierta(libro, signal) {
  if (!libro.clavePublica) return archivo(libro, 'portada', signal);
  const { portadaPublica } = await servicio();
  return portadaPublica(libro.clavePublica, signal);
}

export function leerPdf(libro, signal) {
  return archivo(libro, libro.antiguo ? 'libro' : 'pdf', signal);
}

export async function guardarLibro(libro, formato) {
  if (descarga || !token) return;
  const control = new AbortController();
  descarga = control;
  try {
    const blob = await archivo(libro, libro.antiguo ? 'libro' : formato.toLowerCase(), control.signal);
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement('a');
    enlace.href = url;
    const nombre = libro.titulo.replace(/[\\/:*?"<>|\x00-\x1f]/g, ' ').trim().slice(0, 170) || 'Libro';
    enlace.download = nombre + '.' + formato.toLowerCase();
    document.body.append(enlace);
    enlace.click();
    enlace.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30000);
  } catch (error) {
    if (!control.signal.aborted && token) throw error;
  } finally {
    if (descarga === control) descarga = undefined;
  }
}

function prepararLibro(obra) {
  const { id, titulo, portada, revision } = obra;
  const descripcion = typeof obra.descripcion === 'string' ? obra.descripcion : '';
  const tema = temaDe({ titulo, descripcion, tema: typeof obra.tema === 'string' ? obra.tema : '' });
  const formatos = Array.isArray(obra.formatos) ? obra.formatos.map((entrada) => entrada?.formato) : [obra.formato];
  return {
    id, titulo, portada: Boolean(portada), descripcion, tema, revision: revision ?? '',
    clavePublica: typeof portada === 'string' ? portada : '',
    formatos: [...new Set(formatos.filter((f) => f === 'PDF' || f === 'EPUB'))],
    antiguo: !Array.isArray(obra.formatos),
    busqueda: normalizar([titulo, tema, descripcion].join(' ')),
  };
}

function ponerCatalogo(obras, origen, fase) {
  const libros = obras.filter((obra) =>
    typeof obra?.id === 'string' && typeof obra.titulo === 'string').map(prepararLibro);
  const aplicaciones = [];
  if (origen === 'publico') {
    for (const obra of obras) {
      const ficha = obra?.aplicacion;
      const enlace = enlaceDeAplicacion(ficha?.enlace);
      if (!enlace || typeof ficha.id !== 'string' || typeof ficha.titulo !== 'string') continue;
      const { id, titulo, descripcion = '', tema = '', icono, portada } = ficha;
      aplicaciones.push({ id, titulo, descripcion, tema: temaDe({ titulo, descripcion, tema }),
        enlace, icono, clavePublica: portada || '' });
    }
  }
  const nuevaFirma = JSON.stringify([origen, libros, aplicaciones]);
  if (nuevaFirma === firma && fase === estado.fase) return;
  if (origen !== estado.origen) album.cerrar();
  firma = nuevaFirma;
  album.conservar(new Set([...libros.map(claveDeCubierta), ...aplicaciones.map((app) => app.clavePublica).filter(Boolean)]));
  actualizar({ libros, aplicaciones, origen, fase });
}

async function leerFamilias(solicitud, actual) {
  if (!actual) return null;
  const respuesta = await solicitud(actual);
  if (actual !== token) return null;
  if (respuesta.status === 401) {
    cerrar('Tu sesión ha terminado. Vuelve a entrar con Familias.');
    if (!estado.origen) void cargarBiblioteca();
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
      void cargarBiblioteca();
    },
    Math.min(plazo, 2147483647),
  );
  return datos;
}

function comprobarFamilias(sesion) {
  if (!sesion) return Promise.resolve(null);
  if (comprobacion?.sesion === sesion) return comprobacion.resultado;

  const intento = { sesion };
  comprobacion = intento;
  intento.resultado = servicio()
    .then(({ solicitud }) => leerFamilias(solicitud, sesion))
    .then((datos) => {
      if (sesion !== token || !datos) return null;
      if (!estado.sesion || datos.bizum !== estado.bizum) {
        actualizar({ sesion: true, aviso: '', bizum: datos.bizum });
      }
      return datos;
    })
    .catch(() => {
      if (sesion === token && !estado.sesion) {
        actualizar({ aviso: 'No se ha podido comprobar el acceso de Familias. Inténtalo de nuevo.' });
      }
      return null;
    })
    .finally(() => {
      if (comprobacion === intento) comprobacion = undefined;
    });
  return intento.resultado;
}

async function obtenerBiblioteca() {
  const sesion = token;
  const familias = comprobarFamilias(sesion);
  if (catalogoEnDirecto) return;

  const actualizacion = actualizacionesEnDirecto;
  const admiteResultado = () => !catalogoEnDirecto && actualizacion === actualizacionesEnDirecto;
  try {
    const obras = await catalogoPublico();
    if (admiteResultado()) ponerCatalogo(obras, 'publico', 'lista');
  } catch {
    if (!admiteResultado()) return;
    if (estado.fase !== 'lista') ponerCatalogo([], '', 'error');
    void familias.then((datos) => {
      if (!datos || sesion !== token || !admiteResultado() || estado.origen === 'publico') return;
      const libros = datos.obras.filter((obra) => obra?.tipo === 'libro' && obra.visible !== false);
      ponerCatalogo(libros, 'familias', 'lista');
    });
  }
}

export function cargarBiblioteca() {
  if (carga) return carga;
  if (estado.fase === 'error') actualizar({ fase: 'cargando' });
  carga = obtenerBiblioteca().finally(() => { carga = undefined; });
  return carga;
}

export function iniciarBiblioteca() {
  let escucha;

  function detenerEscucha() {
    const anterior = escucha;
    escucha = undefined;
    catalogoEnDirecto = false;
    anterior?.detener?.();
  }

  function escucharCatalogo() {
    if (escucha) return;
    const intento = {};
    escucha = intento;
    const fallar = () => {
      if (escucha !== intento) return;
      detenerEscucha();
      void cargarBiblioteca();
    };
    void servicio().then(({ escucharCatalogoPublico }) =>
      escucharCatalogoPublico((obras) => {
        if (escucha !== intento) return;
        catalogoEnDirecto = true;
        actualizacionesEnDirecto += 1;
        ponerCatalogo(obras, 'publico', 'lista');
      }, fallar)).then((detener) => {
        if (escucha === intento) intento.detener = detener;
        else detener();
      }).catch(fallar);
  }

  const inicial = cargarBiblioteca();
  escucharCatalogo();
  void recuperarAcceso().then(async (sesion) => {
    if (!sesion) return;
    await inicial;
    token = sesion;
    await cargarBiblioteca();
    await comprobacion?.resultado;
  }).catch(() => actualizar({ aviso: 'Vuelve a entrar con tu cuenta de Familias.' }))
    .finally(() => actualizar({ comprobado: true }));
  const renovarSiVisible = () => {
    if (document.hidden) return;
    escucharCatalogo();
    if (!catalogoEnDirecto || token) void cargarBiblioteca();
  };
  const restaurar = (evento) => {
    // Volver atrás conserva la página tal como estaba; solo se renuevan los datos.
    if (!evento.persisted) return;
    actualizar({ entrando: false });
    detenerEscucha();
    renovarSiVisible();
  };
  const intervalo = window.setInterval(renovarSiVisible, 120000);
  document.addEventListener('visibilitychange', renovarSiVisible);
  window.addEventListener('online', renovarSiVisible);
  window.addEventListener('pageshow', restaurar);
  return () => {
    window.clearInterval(intervalo);
    window.clearTimeout(vencimiento);
    document.removeEventListener('visibilitychange', renovarSiVisible);
    window.removeEventListener('online', renovarSiVisible);
    window.removeEventListener('pageshow', restaurar);
    detenerEscucha();
  };
}
