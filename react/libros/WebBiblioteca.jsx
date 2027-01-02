import React, { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import { normalizar, porTemas } from '../biblioteca/Orden';
import { IconoTema, Visor } from '../biblioteca/Visor';
import { usePortada } from '../biblioteca/portadas';
import {
  album, alfabeto, cargarBiblioteca, cerrarSesion, claveDeCubierta, entrarConFamilias,
  estadoBiblioteca, guardarLibro, iniciarBiblioteca, leerCubierta, leerPdf, suscribir,
} from './libros';
import marcaBerrueco from '../biblioteca/public/marca.svg';
import marcaBerruecoNoche from './berrueco-noche.svg';
import bizum from './bizum.svg';
import { guardarTema, seguirSistema, temaInicial } from './tema';
import './libros.css';

const tiempoParaDios = 'https://antonio-guillen-peche.github.io/esencial-web/';
const aplicacionesHref = '#aplicaciones';
const sinTema = 'Sin clasificar';
const temasDePortada = ['la pregunta', 'conocer la fe', 'empezar a rezar'];
const ilustraciones = import.meta.glob('./ilustraciones/*.webp', { eager: true, query: '?url', import: 'default' });
const cabeceras = import.meta.glob('./cabeceras/*.webp', { eager: true, query: '?url', import: 'default' });
const iconosAplicaciones = import.meta.glob('../biblioteca/public/iconos/*.png', { eager: true, query: '?url', import: 'default' });

let solicitudInstalacion;
window.addEventListener('beforeinstallprompt', (evento) => {
  evento.preventDefault();
  solicitudInstalacion = evento;
});

const coleccionHref = (clave) => '#coleccion=' + encodeURIComponent(clave);
const aplicacionHref = (id) => '#aplicacion=' + encodeURIComponent(id);
const libroHref = (id, coleccion) => '#libro=' + encodeURIComponent(id) +
  (coleccion ? '&coleccion=' + encodeURIComponent(coleccion) : '');
const numeroDeLibros = (total) => total === 1 ? '1 libro' : total + ' libros';
const librosPorPagina = 12;
const filtrosIniciales = { texto: '', tema: '', orden: 'recientes' };

function Boton({ href, secundario, children, className = '', ...atributos }) {
  const clases = ['boton', secundario && 'secundario', className].filter(Boolean).join(' ');
  return href
    ? <a {...atributos} className={clases} href={href}>{children}</a>
    : <button {...atributos} className={clases} type="button">{children}</button>;
}

function AccesoFamilias({ id, entrando, children, secundario }) {
  return (
    <Boton id={id} href="./biblioteca.html" secundario={secundario}
      aria-disabled={entrando || undefined} onClick={(evento) => {
        evento.preventDefault();
        void entrarConFamilias();
      }}>
      {children}
    </Boton>
  );
}

function Cabecera({ sesion, entrando, salir, noche, cambiarTema, enAplicaciones }) {
  const [menuAbierto, abrirMenu] = useState(false);
  const [instalada, marcarInstalada] = useState(() =>
    navigator.standalone || matchMedia('(display-mode: standalone)').matches);
  const controles = useRef(null);
  const menu = useRef(null);
  const botonInstalar = useRef(null);
  const ayudaInstalacion = useRef(null);

  useEffect(() => {
    const alInstalar = () => marcarInstalada(true);
    window.addEventListener('appinstalled', alInstalar);
    return () => window.removeEventListener('appinstalled', alInstalar);
  }, []);

  useEffect(() => {
    if (!menuAbierto) return;

    function cerrarFuera(evento) {
      if (!controles.current?.contains(evento.target)) abrirMenu(false);
    }

    function cerrarConEscape(evento) {
      if (evento.key !== 'Escape') return;
      abrirMenu(false);
      menu.current?.focus();
    }

    function cerrarEnEscritorio() {
      if (!menu.current?.getClientRects().length) abrirMenu(false);
    }

    const cerrarAlNavegar = () => abrirMenu(false);
    document.addEventListener('pointerdown', cerrarFuera);
    document.addEventListener('focusin', cerrarFuera);
    document.addEventListener('keydown', cerrarConEscape);
    window.addEventListener('resize', cerrarEnEscritorio);
    window.addEventListener('hashchange', cerrarAlNavegar);
    return () => {
      document.removeEventListener('pointerdown', cerrarFuera);
      document.removeEventListener('focusin', cerrarFuera);
      document.removeEventListener('keydown', cerrarConEscape);
      window.removeEventListener('resize', cerrarEnEscritorio);
      window.removeEventListener('hashchange', cerrarAlNavegar);
    };
  }, [menuAbierto]);

  async function instalar() {
    abrirMenu(false);
    if (solicitudInstalacion) {
      const solicitud = solicitudInstalacion;
      solicitudInstalacion = undefined;
      try {
        await solicitud.prompt();
        return;
      } catch { /* La guía sigue disponible si el navegador retira el aviso. */ }
    }
    ayudaInstalacion.current.showModal();
  }

  const esIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  return (
    <header className="cabecera">
      <div className="ancho cabecera-interior">
        <a className="marca" href="./" aria-label="Inicio de la Biblioteca, El Berrueco by Godworker">
          <img src={noche ? marcaBerruecoNoche : marcaBerrueco} width="100" height="125" alt="" />
          <span lang="en">by Godworker</span>
        </a>
        <div className="cabecera-controles" ref={controles}>
          <button id="abrir-menu-biblioteca" type="button" ref={menu} className="menu-movil" aria-expanded={menuAbierto}
            aria-controls="navegacion-principal" onClick={() => abrirMenu((abierto) => !abierto)}>
            <span className="menu-icono" aria-hidden="true" />
            Menú
          </button>
          <nav id="navegacion-principal" className={menuAbierto ? 'navegacion abierta' : 'navegacion'} aria-label="Principal">
            <a href="#catalogo" onClick={() => abrirMenu(false)}>Catálogo</a>
            <a href="#colecciones" onClick={() => abrirMenu(false)}>Colecciones</a>
            <a href={aplicacionesHref} aria-current={enAplicaciones ? 'page' : undefined}
              onClick={() => abrirMenu(false)}>Aplicaciones móviles</a>
            <a href="#apoyar" onClick={() => abrirMenu(false)}>Apoyar</a>
            {!instalada && <button className="instalar-biblioteca" type="button" ref={botonInstalar}
              aria-label="Instalar Biblioteca" aria-haspopup="dialog" onClick={instalar}>Instalar</button>}
            {sesion ? <button className="salir" type="button" onClick={() => {
              abrirMenu(false);
              salir();
            }}>Salir</button> : <AccesoFamilias id="entrar" entrando={entrando}>Entrar con Familias</AccesoFamilias>}
          </nav>
          <button type="button" className="tema-web" aria-label="Modo noche" aria-pressed={noche}
            title={noche ? 'Volver al modo normal' : 'Activar modo noche'} onClick={cambiarTema}>
            <IconoTema noche={noche} />
          </button>
        </div>
      </div>
      <dialog className="guia-instalacion" ref={ayudaInstalacion} aria-labelledby="titulo-instalacion"
        aria-describedby="pasos-instalacion" onClose={() => {
          const volver = menu.current?.getClientRects().length ? menu.current : botonInstalar.current;
          volver?.focus({ preventScroll: true });
        }}>
        <h2 id="titulo-instalacion">Instalar Biblioteca</h2>
        <p id="pasos-instalacion">{esIOS
          ? <>En Safari, toca <strong>Compartir</strong> y <strong>Añadir a pantalla de inicio</strong>. Activa <strong>Abrir como app web</strong> y toca <strong>Añadir</strong>.</>
          : <>En el menú del navegador, elige <strong>Instalar aplicación</strong> o <strong>Añadir a pantalla de inicio</strong>.</>}
        </p>
        <button className="boton" type="button" onClick={() => ayudaInstalacion.current.close()}>Entendido</button>
      </dialog>
    </header>
  );
}

function Cubierta({ libro, inmediata = false, ...atributos }) {
  const marco = useRef(null);
  const [imagen, cambiarImagen] = useState(null);
  const { id, clavePublica } = libro;
  const clave = claveDeCubierta(libro);
  const disponible = libro.portada;
  const actual = imagen?.clave === clave && disponible ? imagen : null;
  const src = actual?.url;
  const pendiente = disponible && !actual?.lista && !actual?.fallo;

  useEffect(() => {
    if (!disponible) return;
    let url = '';
    let soltar;
    let observador;
    const cargar = () => {
      soltar = album.pedir(clave, (signal) => leerCubierta({ id, clavePublica }, signal), (blob) => {
        url = URL.createObjectURL(blob);
        cambiarImagen({ clave, url });
      }, () => cambiarImagen({ clave, fallo: true }));
    };
    if (inmediata || !('IntersectionObserver' in window)) {
      cargar();
    } else {
      observador = new IntersectionObserver(([entrada]) => {
        if (!entrada.isIntersecting) return;
        observador.disconnect();
        cargar();
      }, { rootMargin: '250px 0px' });
      observador.observe(marco.current);
    }
    return () => {
      observador?.disconnect();
      soltar?.();
      if (url) URL.revokeObjectURL(url);
    };
  }, [id, clavePublica, clave, disponible, inmediata]);

  return (
    <div className="espacio-cubierta" {...atributos} ref={marco} aria-hidden="true">
      <span className={'cubierta' + (pendiente ? ' cubierta-carga' : src ? '' : ' sin-portada')}>
        {src && <img alt="" decoding="async" src={src}
          onLoad={() => cambiarImagen((previa) => previa?.url === src ? { ...previa, lista: true } : previa)}
          onError={() => cambiarImagen((previa) => previa?.url === src ? { clave, fallo: true } : previa)} />}
      </span>
    </div>
  );
}

function Tarjeta({ libro, coleccion }) {
  return (
    <article className="libro">
      <a className="libro-enlace" href={libroHref(libro.id, coleccion)} aria-label={libro.titulo}>
        <Cubierta libro={libro} />
        <div className="libro-datos">
          <h3>{libro.titulo}</h3>
          <div className="libro-metadatos">
            {!coleccion && libro.tema !== sinTema && <p className="libro-tema">{libro.tema}</p>}
            {!!libro.formatos.length && <p className="libro-formatos">{libro.formatos.join(' · ')}</p>}
          </div>
        </div>
      </a>
    </article>
  );
}

function Busqueda({ texto, cambiar, buscar, coleccion = false }) {
  const etiqueta = coleccion ? 'Buscar en la colección' : 'Buscar libros';
  return (
    <label className="busqueda">
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
        strokeWidth="1.7" aria-hidden="true">
        <circle cx="10.8" cy="10.8" r="6.8" />
        <path d="m16 16 5 5" strokeLinecap="round" />
      </svg>
      <input ref={buscar} id={coleccion ? 'buscar-coleccion' : 'buscar'} type="search" aria-label={etiqueta}
        placeholder={etiqueta} autoComplete="off" value={texto} onChange={(e) => cambiar(e.target.value)} />
    </label>
  );
}

function OrdenLibros({ orden, cambiar, coleccion = false }) {
  return (
    <div className="filtro-lista">
      <select id={coleccion ? 'orden-coleccion' : 'orden'} aria-label="Ordenar libros" value={orden}
        onChange={(e) => cambiar(e.target.value)}>
        <option value="recientes">Más recientes</option>
        <option value="alfabetico">Título de A a Z</option>
      </select>
    </div>
  );
}

function librosFiltrados(libros, filtros) {
  const palabras = normalizar(filtros.texto).split(' ').filter(Boolean);
  const visibles = libros.filter((libro) =>
    (!filtros.tema || normalizar(libro.tema) === filtros.tema) &&
    palabras.every((palabra) => libro.busqueda.includes(palabra)));
  return filtros.orden === 'alfabetico' ? visibles.sort((a, b) => alfabeto.compare(a.titulo, b.titulo)) : visibles;
}

function EstadoCatalogo({ fase, vacio, cargando = 'Cargando los libros…', error = 'Ahora mismo no podemos mostrar el catálogo.' }) {
  if (fase === 'lista' && !vacio) return null;
  const texto = fase === 'error' ? error : fase === 'lista' ? vacio : cargando;
  return (
    <div className="vacio">
      <p role="status">{fase === 'error' && !navigator.onLine ? 'Sin conexión. Conéctate para consultar la Biblioteca.' : texto}</p>
      {fase === 'error' && <button className="enlace" type="button" onClick={cargarBiblioteca}>Reintentar</button>}
    </div>
  );
}

function Estanteria({ libros, coleccion }) {
  return (
    <div className="estanteria">
      {libros.map((libro) => <Tarjeta key={libro.id} libro={libro} coleccion={coleccion} />)}
    </div>
  );
}

function EstanteriaEnCarga() {
  return (
    <div className="estanteria estanteria-carga" aria-hidden="true">
      {[0, 1, 2, 3].map((n) => <div className="libro" key={n}>
        <div className="espacio-cubierta"><span className="cubierta cubierta-carga" /></div>
        <div className="libro-datos"><div className="lineas-carga" /></div>
      </div>)}
    </div>
  );
}

function Catalogo({ libros, fase, colecciones, filtros, cambiar, buscar }) {
  const cargando = fase === 'cargando';
  const tema = colecciones.some((coleccion) => coleccion.clave === filtros.tema) ? filtros.tema : '';
  const visibles = librosFiltrados(libros, { ...filtros, tema });
  const paginas = Math.max(1, Math.ceil(visibles.length / librosPorPagina));
  const pagina = Math.min(filtros.pagina, paginas);
  const desde = (pagina - 1) * librosPorPagina;
  const hasta = Math.min(desde + librosPorPagina, visibles.length);
  const recuento = paginas > 1 ? `${desde + 1}–${hasta} de ${visibles.length} libros` : numeroDeLibros(visibles.length);
  const mensaje = libros.length ? 'No hay libros que coincidan con esos filtros.' : 'Todavía no hay libros publicados.';

  function cambiarPagina(numero) {
    cambiar({ ...filtros, pagina: numero });
  }

  function pasarPagina(numero) {
    cambiarPagina(numero);
    const titulo = document.getElementById('titulo-catalogo');
    titulo?.scrollIntoView();
    titulo?.focus({ preventScroll: true });
  }

  return (
    <section id="catalogo" className="catalogo" aria-labelledby="titulo-catalogo">
      <div className="cabecera-catalogo">
        <div>
          <h2 id="titulo-catalogo" tabIndex={-1}>El catálogo</h2>
          <p id="recuento" className="recuento" role="status">
            {cargando ? 'Cargando los libros…' : fase === 'lista' && recuento}
          </p>
        </div>
        {!!libros.length && <div className="filtros">
          <div className="filtro-lista">
            <select id="tema" aria-label="Tema" value={tema}
              onChange={(e) => cambiar({ ...filtros, tema: e.target.value, pagina: 1 })}>
              <option value="">Todos los temas</option>
              {colecciones.map(({ clave, nombre }) => <option key={clave} value={clave}>{nombre}</option>)}
            </select>
          </div>
          <OrdenLibros orden={filtros.orden} cambiar={(orden) => cambiar({ ...filtros, orden, pagina: 1 })} />
          {paginas > 1 && <div className="filtro-lista">
            <select id="pagina-catalogo" aria-label="Página del catálogo" value={pagina}
              onChange={(e) => cambiarPagina(Number(e.target.value))}>
              {Array.from({ length: paginas }, (_, i) => <option key={i + 1} value={i + 1}>
                Página {i + 1} de {paginas}
              </option>)}
            </select>
          </div>}
        </div>}
      </div>
      {!cargando && <EstadoCatalogo fase={fase} vacio={visibles.length ? '' : mensaje} />}
      {!!(tema || filtros.texto.trim()) && <button className="enlace" type="button" onClick={() => {
        cambiar({ ...filtros, texto: '', tema: '', pagina: 1 });
        buscar.current?.focus();
      }}>Quitar filtros</button>}
      {cargando ? <EstanteriaEnCarga /> : <Estanteria libros={visibles.slice(desde, hasta)} />}
      {paginas > 1 && <nav className="paginacion-catalogo" aria-label="Paginación del catálogo">
        <Boton secundario disabled={pagina === 1} onClick={() => pasarPagina(pagina - 1)}>
          <span aria-hidden="true">←</span> Anterior
        </Boton>
        <Boton secundario disabled={pagina === paginas} onClick={() => pasarPagina(pagina + 1)}>
          Siguiente <span aria-hidden="true">→</span>
        </Boton>
      </nav>}
    </section>
  );
}

function ArteColeccion({ coleccion, cabecera = false }) {
  const archivo = coleccion.clave.replaceAll(' ', '-');
  const src = ilustraciones[`./ilustraciones/${archivo}.webp`];
  const panoramica = cabecera && cabeceras[`./cabeceras/${archivo}.webp`];
  const portada = !src && coleccion.obras.find((obra) => obra.portada);
  if (!src && !portada && cabecera) return null;
  const imagen = src && <img src={src} width="720" height="720" loading={cabecera ? 'eager' : 'lazy'} decoding="async" alt="" />;

  return (
    <div className={'coleccion-ilustracion' + (panoramica ? ' coleccion-panoramica' : '')} aria-hidden="true">
      {panoramica ? <picture>
        <source media="(min-width: 700px)" srcSet={panoramica} />
        {imagen}
      </picture> : imagen || (portada && <Cubierta libro={portada} />)}
    </div>
  );
}

function TarjetaPortada({ href, titulo, detalle, ilustracion, ...atributos }) {
  return (
    <article className="tarjeta-coleccion">
      <a href={href} {...atributos}>
        {ilustracion}
        <div className="tarjeta-coleccion-texto">
          <div>
            <h3>{titulo}</h3>
            {detalle && <p>{detalle}</p>}
          </div>
          <span aria-hidden="true">→</span>
        </div>
      </a>
    </article>
  );
}

function TarjetasColeccion({ colecciones }) {
  return (
    <div className="colecciones-rejilla">
      {colecciones.map((coleccion) => (
        <TarjetaPortada key={coleccion.clave} href={coleccionHref(coleccion.clave)} titulo={coleccion.nombre}
          detalle={numeroDeLibros(coleccion.obras.length)} ilustracion={<ArteColeccion coleccion={coleccion} />} />
      ))}
    </div>
  );
}

function ColeccionesEnCarga() {
  return (
    <div className="colecciones-rejilla" aria-hidden="true">
      {[0, 1, 2].map((n) => <div className="tarjeta-coleccion" key={n}>
        <div className="coleccion-carga">
          <div className="coleccion-ilustracion" />
          <div className="tarjeta-coleccion-texto"><div className="lineas-carga" /></div>
        </div>
      </div>)}
    </div>
  );
}

function Destacado({ libro }) {
  return (
    <aside className="destacado lectura-destacada" aria-labelledby="titulo-destacado">
      <h2 id="titulo-destacado">Lectura destacada</h2>
      <Cubierta libro={libro} inmediata />
      <div className="destacado-texto">
        <p>{[libro.tema !== sinTema ? libro.tema : '', libro.formatos.join(' · ')].filter(Boolean).join(' · ')}</p>
        <h3>{libro.titulo}</h3>
        <Boton href={libroHref(libro.id)} aria-label={'Ver ficha de ' + libro.titulo}>
          Ver ficha <span aria-hidden="true">→</span>
        </Boton>
      </div>
    </aside>
  );
}

function AplicacionDestacada({ aplicacion }) {
  return (
    <aside className="destacado aplicacion-destacada" aria-labelledby="titulo-aplicacion-destacada">
      <h2 id="titulo-aplicacion-destacada">Aplicación destacada</h2>
      <IconoAplicacion aplicacion={aplicacion} />
      <div className="destacado-texto">
        <h3>{aplicacion.titulo}</h3>
        <p>{aplicacion.tema}</p>
        <Boton href={aplicacionHref(aplicacion.id)} className="acceso-aplicacion" draggable={false}
          aria-label={'Ver ficha de ' + aplicacion.titulo}>
          Ver ficha <span aria-hidden="true">→</span>
        </Boton>
      </div>
    </aside>
  );
}

function AplicacionesPortada({ aplicaciones, destacada, fase }) {
  const total = aplicaciones.length;
  const seleccion = total > 3 ? aplicaciones.filter(({ id }) => id !== destacada.id).slice(0, 3) : aplicaciones;

  return (
    <section className="aplicaciones-portada" aria-labelledby="titulo-aplicaciones-portada">
      <div className="cabecera-colecciones">
        <h2 id="titulo-aplicaciones-portada">Aplicaciones móviles</h2>
        {total > 0 && <a className="ver-colecciones" href={aplicacionesHref}
          aria-label={total === 1 ? 'Ver la aplicación publicada' : 'Ver las ' + total + ' aplicaciones'}>
          {total === 1 ? 'Ver la aplicación' : 'Ver las ' + total} <span aria-hidden="true">→</span>
        </a>}
      </div>
      {fase === 'cargando' ? <ColeccionesEnCarga /> : total > 0 ? (
        <div className="colecciones-rejilla">
          {seleccion.map((aplicacion) => (
            <TarjetaPortada key={aplicacion.id} href={aplicacionHref(aplicacion.id)} titulo={aplicacion.titulo} detalle={aplicacion.tema}
              className="acceso-aplicacion" draggable={false} ilustracion={
                <div className="coleccion-ilustracion" aria-hidden="true">
                  <IconoAplicacion aplicacion={aplicacion} />
                </div>
              } />
          ))}
        </div>
      ) : <EstadoCatalogo fase={fase} vacio="Todavía no hay aplicaciones publicadas."
        error="Ahora mismo no podemos mostrar las aplicaciones." />}
    </section>
  );
}

function Inicio({ libros, fase, colecciones, aplicaciones, faseAplicaciones, oculto }) {
  const [filtros, cambiar] = useState({ ...filtrosIniciales, pagina: 1 });
  const [azar] = useState(Math.random);
  const buscar = useRef(null);
  const cargando = fase === 'cargando';
  const buscando = Boolean(filtros.texto.trim());
  const lecturaDestacada = useMemo(() => {
    const conPortada = libros.filter((libro) => libro.portada);
    const candidatos = conPortada.length ? conPortada : libros;
    return candidatos[Math.floor(azar * candidatos.length)];
  }, [libros, azar]);
  const destacado = !buscando && lecturaDestacada;
  const direccionBiblioteca = new URL('./', location.href).href;
  const aplicacionDestacada = !buscando &&
    (aplicaciones.find(({ enlace }) => new URL('./', enlace).href !== direccionBiblioteca) ?? aplicaciones[0]);
  const hayDestacados = cargando || destacado || aplicacionDestacada;
  const sugeridas = [...colecciones].sort((a, b) => {
    const primero = temasDePortada.indexOf(a.clave);
    const segundo = temasDePortada.indexOf(b.clave);
    return (primero < 0 ? temasDePortada.length : primero) - (segundo < 0 ? temasDePortada.length : segundo);
  }).slice(0, 3);

  return (
    <div hidden={oculto}>
      <section className="entrada" id="portada" aria-labelledby="titulo">
        <div>
          <h1 id="titulo">Biblioteca<span aria-hidden="true">.</span></h1>
          <p className="entradilla">Libros de oración, formación cristiana y vida en familia.</p>
        </div>
        {cargando ? <div className="busqueda campo-carga" aria-hidden="true" /> :
          Boolean(libros.length) && <Busqueda texto={filtros.texto} buscar={buscar}
            cambiar={(texto) => cambiar({ ...filtros, texto, pagina: 1 })} />}
      </section>
      <div className={hayDestacados ? 'escaparate con-destacado' : 'escaparate'}>
        {!buscando && <div className="secciones-portada">
          {(cargando || sugeridas.length > 0) && <section className="colecciones-portada" aria-labelledby="titulo-colecciones-portada">
            <div className="cabecera-colecciones">
              <h2 id="titulo-colecciones-portada">Colecciones</h2>
              <a className="ver-colecciones" href="#colecciones" aria-label="Ver todas las colecciones">
                {colecciones.length > 3 ? 'Ver las ' + colecciones.length : 'Ver todas'} <span aria-hidden="true">→</span>
              </a>
            </div>
            {cargando ? <ColeccionesEnCarga /> : <TarjetasColeccion colecciones={sugeridas} />}
          </section>}
          <AplicacionesPortada aplicaciones={aplicaciones} destacada={aplicacionDestacada} fase={faseAplicaciones} />
        </div>}
        {hayDestacados && <div className="destacados-portada">
          {cargando ? <div className="destacado lectura-destacada destacado-carga" aria-hidden="true">
            <div className="destacado-titulo-carga" />
            <div className="espacio-cubierta"><span className="cubierta cubierta-carga" /></div>
            <div className="destacado-texto lineas-carga" />
          </div> : destacado && <Destacado libro={destacado} />}
          {aplicacionDestacada && <AplicacionDestacada aplicacion={aplicacionDestacada} />}
        </div>}
        <Catalogo libros={libros} fase={fase} colecciones={colecciones} filtros={filtros} cambiar={cambiar} buscar={buscar} />
      </div>
    </div>
  );
}

function DirectorioColecciones({ colecciones, fase }) {
  return (
    <section id="pagina-colecciones" className="pagina-colecciones" aria-labelledby="titulo-colecciones">
      <a className="volver" href="#catalogo"><span aria-hidden="true">←</span>Volver al catálogo</a>
      <h1 id="titulo-colecciones" tabIndex={-1}>Colecciones</h1>
      <EstadoCatalogo fase={fase} vacio={colecciones.length ? '' : 'Todavía no hay colecciones publicadas.'} />
      {fase === 'cargando' ? <ColeccionesEnCarga /> :
        colecciones.length > 0 && <TarjetasColeccion colecciones={colecciones} />}
    </section>
  );
}

function IconoAplicacion({ aplicacion }) {
  const { clavePublica, icono, titulo } = aplicacion;
  const { marco, src } = usePortada(album, clavePublica, (signal) => leerCubierta(aplicacion, signal));
  const imagen = src || iconosAplicaciones[`../biblioteca/public/iconos/${icono}.png`];
  return (
    <span ref={marco} className="icono-aplicacion" aria-hidden="true">
      {imagen ? <img src={imagen} alt="" decoding="async" draggable={false} /> :
        Array.from(titulo.trim())[0]?.toLocaleUpperCase('es')}
    </span>
  );
}

function PaginaAplicaciones({ aplicaciones, fase }) {
  return (
    <section className="pagina-aplicaciones" aria-labelledby="titulo-aplicaciones">
      <a className="volver" href="#catalogo"><span aria-hidden="true">←</span>Volver al catálogo</a>
      <h1 id="titulo-aplicaciones" tabIndex={-1}>Aplicaciones móviles</h1>
      <EstadoCatalogo fase={fase} vacio={aplicaciones.length ? '' : 'Todavía no hay aplicaciones publicadas.'}
        cargando="Cargando las aplicaciones…" error="Ahora mismo no podemos mostrar las aplicaciones." />
      {aplicaciones.length > 0 && (
        <ul className="aplicaciones-rejilla" role="list">
          {aplicaciones.map((aplicacion) => (
            <li key={aplicacion.id}>
              <a className="aplicacion-enlace" href={aplicacionHref(aplicacion.id)} draggable={false}
                aria-labelledby={'app-' + aplicacion.id}
                aria-describedby={'tema-app-' + aplicacion.id}>
                <IconoAplicacion aplicacion={aplicacion} />
                <div>
                  <h2 id={'app-' + aplicacion.id}>{aplicacion.titulo}</h2>
                  <p id={'tema-app-' + aplicacion.id}>{aplicacion.tema}</p>
                </div>
                <svg viewBox="0 0 16 16" width="16" height="16" fill="none" aria-hidden="true">
                  <path d="m6 3.5 4.5 4.5L6 12.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function FichaAplicacion({ aplicacion, fase, desdePortada }) {
  const titulo = useRef(null);
  useEffect(() => {
    if (fase === 'cargando') return;
    const enfocar = () => {
      if (document.activeElement === document.body) titulo.current?.focus({ preventScroll: true });
    };
    const html = document.documentElement;
    if (!html.hasAttribute('data-apertura-biblioteca')) return enfocar();
    const apertura = new MutationObserver(() => {
      if (html.hasAttribute('data-apertura-biblioteca')) return;
      apertura.disconnect();
      enfocar();
    });
    apertura.observe(html, { attributeFilter: ['data-apertura-biblioteca'] });
    return () => apertura.disconnect();
  }, [fase]);

  return (
    <section className="ficha ficha-aplicacion" aria-labelledby="titulo-ficha-aplicacion">
      <a className="volver" href={desdePortada ? '#catalogo' : aplicacionesHref}>
        <span aria-hidden="true">←</span>{desdePortada ? 'Volver al catálogo' : 'Volver a las aplicaciones'}
      </a>
      <div className="ficha-interior">
        {aplicacion && <div className="ficha-icono-aplicacion">
          <IconoAplicacion aplicacion={aplicacion} />
        </div>}
        <div className="ficha-texto">
          <h1 id="titulo-ficha-aplicacion" ref={titulo} tabIndex={-1}>{aplicacion?.titulo ?? 'Aplicación'}</h1>
          {aplicacion ? <>
            <p className="rotulo">{aplicacion.tema}</p>
            {aplicacion.descripcion && <p id="ficha-descripcion">{aplicacion.descripcion}</p>}
            <div className="ficha-acceso">
              <Boton href={aplicacion.enlace} className="acceso-aplicacion" draggable={false}>
                Abrir aplicación <span aria-hidden="true">→</span>
              </Boton>
            </div>
          </> : <EstadoCatalogo fase={fase} vacio="Esta aplicación no está disponible."
            cargando="Cargando la ficha…" error="Ahora mismo no podemos mostrar la aplicación." />}
        </div>
      </div>
    </section>
  );
}

function PaginaColeccion({ coleccion, fase, oculta }) {
  const [filtros, cambiar] = useState(filtrosIniciales);
  const buscar = useRef(null);
  const visibles = coleccion ? librosFiltrados(coleccion.obras, filtros) : [];
  const vacio = coleccion ? 'No hay libros que coincidan con esa búsqueda.' : 'Esta colección no está disponible.';

  return (
    <section id="pagina-coleccion" className="pagina-coleccion" aria-labelledby="titulo-coleccion" hidden={oculta}>
      <a className="volver" href="#colecciones"><span aria-hidden="true">←</span>Colecciones</a>
      {coleccion && <ArteColeccion coleccion={coleccion} cabecera />}
      <h1 id="titulo-coleccion" tabIndex={-1}>{coleccion?.nombre ?? 'Colección'}</h1>
      {coleccion && <>
        <p className="recuento" role="status">{numeroDeLibros(visibles.length)}</p>
        <div className="filtros-coleccion">
          <Busqueda texto={filtros.texto} buscar={buscar} coleccion cambiar={(texto) => cambiar({ ...filtros, texto })} />
          <OrdenLibros orden={filtros.orden} coleccion cambiar={(orden) => cambiar({ ...filtros, orden })} />
        </div>
      </>}
      <EstadoCatalogo fase={fase} vacio={visibles.length ? '' : vacio} />
      {Boolean(filtros.texto.trim()) && <button className="enlace" type="button" onClick={() => {
        cambiar({ ...filtros, texto: '' });
        buscar.current?.focus();
      }}>Quitar filtros</button>}
      {visibles.length > 0 && <Estanteria libros={visibles} coleccion={coleccion.clave} />}
    </section>
  );
}

function Ficha({ libro, coleccion, sesion, entrando, noche, cambiarTema }) {
  const seccion = useRef(null);
  const titulo = useRef(null);
  const [descargando, descargar] = useState('');
  const [aviso, avisar] = useState('');
  const [leyendo, abrirVisor] = useState(false);
  const tienePdf = libro.formatos.includes('PDF');

  useEffect(() => {
    seccion.current.scrollIntoView();
    titulo.current.focus({ preventScroll: true });
  }, [libro.id]);

  async function guardar(formato) {
    descargar(formato);
    avisar('');
    try {
      await guardarLibro(libro, formato);
    } catch {
      avisar('No se ha podido descargar el libro. Inténtalo otra vez.');
    } finally {
      descargar('');
    }
  }

  return (
    <section id="ficha" className="ficha" aria-labelledby="titulo-ficha" ref={seccion}>
      <a className="volver" href={coleccion ? coleccionHref(coleccion.clave) : '#catalogo'}>
        <span aria-hidden="true">←</span>{coleccion ? 'Volver a la colección' : 'Volver al catálogo'}
      </a>
      <div className="ficha-interior">
        <Cubierta id="ficha-cubierta" libro={libro} inmediata />
        <div className="ficha-texto">
          {libro.tema !== sinTema && <a className="rotulo" href={coleccionHref(normalizar(libro.tema))}>{libro.tema}</a>}
          <h1 id="titulo-ficha" tabIndex={-1} ref={titulo}>{libro.titulo}</h1>
          <p id="ficha-descripcion">{libro.descripcion}</p>
          <div className="formatos" id="ficha-formatos">
            {sesion && tienePdf && <Boton onClick={() => abrirVisor(true)}>Leer PDF</Boton>}
            {libro.formatos.map((formato) => sesion
              ? <Boton key={formato} secundario={tienePdf} disabled={Boolean(descargando)} onClick={() => void guardar(formato)}>
                  {descargando === formato ? 'Descargando…' : 'Descargar ' + formato}
                </Boton>
              : <span className="formato-etiqueta" key={formato}>{formato}</span>)}
          </div>
          {!sesion && !!libro.formatos.length && (
            <div className="ficha-acceso">
              <AccesoFamilias id="entrar-desde-ficha" entrando={entrando}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                  strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="5" y="10" width="14" height="11" rx="2" />
                  <path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2" />
                </svg>
                Entrar para descargar
              </AccesoFamilias>
              <p>Usa tu cuenta de Familias.</p>
            </div>
          )}
          {sesion && aviso && <p className="aviso" id="ficha-aviso" role="status">{aviso}</p>}
        </div>
      </div>
      {sesion && tienePdf && leyendo && <Visor titulo={libro.titulo} recursos="../biblioteca/admin/"
        permitirPantallaCompleta noche={noche} cambiarTema={cambiarTema}
        obtener={(signal) => leerPdf(libro, signal)} cerrar={() => abrirVisor(false)} />}
    </section>
  );
}

const numeroBizumValido = (numero) => typeof numero === 'string' && /^[67]\d{8}$/.test(numero);

async function leerBizumPublico(signal) {
  const respuesta = await fetch(new URL(tiempoParaDios).pathname, { signal, credentials: 'omit', mode: 'same-origin' });
  if (!respuesta.ok) throw new Error('Bizum no disponible.');
  const pagina = new DOMParser().parseFromString(await respuesta.text(), 'text/html');
  const numero = pagina.querySelector('#apoyar [data-copiar-numero]')?.getAttribute('data-copiar-numero');
  if (!numeroBizumValido(numero)) throw new Error('Bizum no disponible.');
  return numero;
}

function Apoyo({ numero }) {
  const [aviso, avisar] = useState(null);
  const [guiaAbierta, abrirGuia] = useState(false);
  const [consulta, consultar] = useState({ estado: 'cargando' });
  const guia = useRef(null);
  const miembro = numeroBizumValido(numero);
  const telefono = miembro ? numero : consulta.numero;
  const movil = telefono?.match(/.{3}/g).join(' ');
  const puedeCopiar = Boolean(movil && navigator.clipboard?.writeText);

  useEffect(() => {
    if (guiaAbierta) guia.current?.scrollIntoView({ block: 'nearest' });
  }, [guiaAbierta]);

  useEffect(() => {
    if (miembro || !guiaAbierta || consulta.estado !== 'cargando') return;
    const control = new AbortController();
    const plazo = window.setTimeout(() => {
      control.abort();
      consultar({ estado: 'error' });
    }, 6500);

    leerBizumPublico(control.signal).then((numero) => {
      if (!control.signal.aborted) consultar({ estado: 'lista', numero });
    }).catch(() => {
      if (!control.signal.aborted) consultar({ estado: 'error' });
    });

    return () => {
      window.clearTimeout(plazo);
      control.abort();
    };
  }, [miembro, guiaAbierta, consulta.estado]);

  useEffect(() => {
    if (!aviso) return;
    const temporizador = window.setTimeout(() => avisar(null), 2500);
    return () => window.clearTimeout(temporizador);
  }, [aviso]);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(telefono);
      avisar({ mensaje: 'Número copiado' });
    } catch {
      avisar({ mensaje: 'Puedes copiar el número seleccionándolo.' });
    }
  }

  return (
    <>
      <section className="apoyo" id="apoyar" aria-labelledby="titulo-apoyo">
        <div className="apoyo-texto">
          <h2 id="titulo-apoyo">Apoya la biblioteca</h2>
          <p>Tu aportación voluntaria ayuda a mantener la colección y a seguir publicando.</p>
        </div>
        <div className="apoyo-bizum">
          <div className="apoyo-datos" id={miembro ? 'bizum-directo' : undefined}>
            <div className="apoyo-cuenta">
              <img src={bizum} width="76" height="23" alt="Bizum" />
              {miembro && <strong id="movil-bizum">{movil}</strong>}
            </div>
            {miembro
              ? puedeCopiar && <Boton onClick={copiar}>Copiar número</Boton>
              : <Boton aria-controls="guia-bizum" aria-expanded={guiaAbierta}
                  onClick={() => abrirGuia((abierta) => !abierta)}>Cómo aportar</Boton>}
          </div>
          {miembro && <p>En la app de tu banco, abre Bizum y elige «Enviar dinero».</p>}
        </div>
        {!miembro && <div className="apoyo-guia" id="guia-bizum" ref={guia} hidden={!guiaAbierta}>
          <div>
            <h3>Aportar por Bizum</h3>
            <p>En la app de tu banco, abre Bizum y elige «Enviar dinero».</p>
          </div>
          <div className="apoyo-datos" aria-live="polite" aria-busy={consulta.estado === 'cargando'}>
            {consulta.estado === 'cargando' && <p>Cargando el número de Bizum…</p>}
            {consulta.estado === 'error' && <>
              <p>No se ha podido cargar el número.</p>
              <Boton secundario onClick={() => consultar({ estado: 'cargando' })}>Reintentar</Boton>
            </>}
            {movil && <>
              <strong id="movil-bizum">{movil}</strong>
              {puedeCopiar && <Boton onClick={copiar}>Copiar número</Boton>}
            </>}
          </div>
        </div>}
      </section>
      {puedeCopiar && <span className="aviso-bizum" role="status">{aviso?.mensaje}</span>}
    </>
  );
}

function WebBiblioteca() {
  const { libros, aplicaciones, origen, fase, comprobado, sesion, entrando, aviso, bizum: numero } =
    useSyncExternalStore(suscribir, estadoBiblioteca);
  const [hash, navegar] = useState(() => location.hash);
  const [tema, cambiar] = useState(temaInicial);
  const noche = tema === 'noche';
  const argumentos = new URLSearchParams(hash.slice(1));
  const rutaLibro = hash.startsWith('#libro=');
  const rutaColeccion = hash.startsWith('#coleccion=');
  const directorio = hash === '#colecciones';
  const enAplicaciones = hash === aplicacionesHref;
  const rutaAplicacion = hash.startsWith('#aplicacion=');
  const aplicacion = rutaAplicacion ? aplicaciones.find((ficha) => ficha.id === argumentos.get('aplicacion')) : undefined;
  const anteriorAplicacion = rutaAplicacion ? history.state?.biblioteca?.anterior : undefined;
  const aplicacionDesdePortada = anteriorAplicacion === '' || anteriorAplicacion === '#catalogo';
  const faseAplicaciones = origen === 'familias' ? 'error' : fase;
  const idLibro = rutaLibro ? argumentos.get('libro') : '';
  const claveColeccion = normalizar(argumentos.get('coleccion') ?? '');
  const libro = rutaLibro ? libros.find((obra) => obra.id === idLibro) : undefined;
  const colecciones = useMemo(() => porTemas(libros, '*', '').secciones.map((grupo) => ({
    ...grupo,
    clave: normalizar(grupo.nombre),
  })), [libros]);
  const coleccion = colecciones.find((grupo) => grupo.clave === claveColeccion);
  const coleccionDeFicha = libro && coleccion?.obras.includes(libro) ? coleccion : undefined;
  const hashAnterior = useRef('');
  const regresando = useRef(false);

  useEffect(() => {
    const cambiarRuta = () => {
      regresando.current = false;
      navegar(location.hash);
    };
    const restauracion = history.scrollRestoration;
    history.scrollRestoration = 'manual';
    window.addEventListener('hashchange', cambiarRuta);
    window.addEventListener('popstate', cambiarRuta);
    const terminar = iniciarBiblioteca();
    return () => {
      window.removeEventListener('hashchange', cambiarRuta);
      window.removeEventListener('popstate', cambiarRuta);
      history.scrollRestoration = restauracion;
      terminar();
    };
  }, []);

  useEffect(() => {
    const titulo = libro?.titulo || (rutaColeccion && coleccion?.nombre) || aplicacion?.titulo ||
      (directorio && 'Colecciones') || ((enAplicaciones || rutaAplicacion) && 'Aplicaciones móviles');
    document.title = titulo ? titulo + ' · Biblioteca Godworker' : 'Biblioteca · Godworker';
  }, [libro, rutaColeccion, coleccion, directorio, enAplicaciones, rutaAplicacion, aplicacion]);

  useLayoutEffect(() => {
    const previo = hashAnterior.current;
    hashAnterior.current = hash;
    const entrada = history.state?.biblioteca;
    if (Number.isFinite(entrada?.posicion)) {
      const enlace = Array.from(document.querySelectorAll('main a[href^="#"]')).find(
        (a) => a.hash === entrada.enlace && a.getClientRects().length,
      );
      enlace?.focus({ preventScroll: true });
      window.scrollTo(0, entrada.posicion);
      return;
    }
    if (rutaColeccion || directorio || enAplicaciones || rutaAplicacion) {
      const titulo = rutaAplicacion ? 'titulo-ficha-aplicacion' : enAplicaciones ? 'titulo-aplicaciones' :
        directorio ? 'titulo-colecciones' : 'titulo-coleccion';
      window.scrollTo(0, 0);
      document.getElementById(titulo)?.focus({ preventScroll: true });
    } else if (hash === '#catalogo' || hash === '#apoyar') {
      document.getElementById(hash.slice(1))?.scrollIntoView();
      if (hash === '#catalogo') document.getElementById('titulo-catalogo')?.focus({ preventScroll: true });
    } else if (!hash && previo) {
      window.scrollTo(0, 0);
    }
  }, [hash, rutaColeccion, directorio, enAplicaciones, rutaAplicacion]);

  useEffect(() => seguirSistema(cambiar), []);

  // El apartado de aplicaciones usa el mismo catálogo público que los libros.
  useEffect(() => {
    const avisarLista = () => {
      window.dispatchEvent(new Event('biblioteca-preparada'));
    };
    if (fase === 'cargando') return;
    if (enAplicaciones || rutaAplicacion || comprobado) return avisarLista();
    const plazo = window.setTimeout(avisarLista, 900);
    return () => window.clearTimeout(plazo);
  }, [fase, comprobado, enAplicaciones, rutaAplicacion]);

  function navegarPorEnlace(evento) {
    if (evento.defaultPrevented || evento.button !== 0 ||
      evento.altKey || evento.ctrlKey || evento.metaKey || evento.shiftKey) return;
    const enlace = evento.target.closest?.('a[href^="#"]');
    if (!enlace) return;
    const destino = enlace.hash;
    const volver = enlace.classList.contains('volver');
    if (!volver && destino !== '#colecciones' && destino !== aplicacionesHref &&
      !destino.startsWith('#coleccion=') && !destino.startsWith('#libro=') && !destino.startsWith('#aplicacion=')) return;
    evento.preventDefault();
    if (regresando.current || destino === location.hash) return;

    const estado = history.state;
    const entrada = estado?.biblioteca;
    if (volver) {
      const anterior = entrada?.anterior;
      if (history.length > 1 && (anterior === destino || (anterior === '' && destino === '#catalogo'))) {
        regresando.current = true;
        history.back();
        return;
      }
      // Un enlace abierto directamente tiene destino de regreso pero no una visita anterior a la lista.
      history.replaceState({ ...estado, biblioteca: null }, '', destino);
    } else {
      const anterior = location.hash;
      history.replaceState({
        ...estado,
        biblioteca: { ...entrada, posicion: window.scrollY, enlace: destino },
      }, '');
      history.pushState({ biblioteca: { anterior } }, '', destino);
    }
    navegar(destino);
  }

  function salir() {
    cerrarSesion();
    requestAnimationFrame(() => {
      const acceso = document.getElementById(libro ? 'entrar-desde-ficha' : 'entrar');
      (acceso?.getClientRects().length ? acceso : document.getElementById('abrir-menu-biblioteca'))?.focus({ preventScroll: true });
    });
  }

  function cambiarTema() {
    const siguiente = noche ? 'normal' : 'noche';
    guardarTema(siguiente);
    cambiar(siguiente);
  }

  const mensaje = aviso || (rutaLibro && origen && !libro ? 'Este libro ya no está en el catálogo.' : '');

  return (
    <>
      <a className="saltar" href="#contenido" onClick={(evento) => {
        evento.preventDefault();
        document.getElementById('contenido')?.focus();
      }}>Ir al contenido</a>
      <Cabecera sesion={sesion} entrando={entrando} salir={salir} noche={noche} cambiarTema={cambiarTema}
        enAplicaciones={enAplicaciones || rutaAplicacion} />
      <main id="contenido" className="ancho" tabIndex={-1} onClick={navegarPorEnlace}>
        {mensaje && <p className="aviso" role="status">{mensaje}</p>}
        <Inicio libros={libros} fase={fase} colecciones={colecciones} aplicaciones={aplicaciones} faseAplicaciones={faseAplicaciones}
          oculto={Boolean(libro || rutaColeccion || directorio || enAplicaciones || rutaAplicacion)} />
        {directorio && <DirectorioColecciones colecciones={colecciones} fase={fase} />}
        {enAplicaciones && <PaginaAplicaciones aplicaciones={aplicaciones} fase={faseAplicaciones} />}
        {rutaAplicacion && <FichaAplicacion aplicacion={aplicacion} fase={faseAplicaciones} desdePortada={aplicacionDesdePortada} />}
        {(rutaColeccion || coleccionDeFicha) && <PaginaColeccion key={claveColeccion}
          coleccion={coleccion} fase={fase} oculta={!rutaColeccion} />}
        {libro && <Ficha key={libro.id} libro={libro} coleccion={coleccionDeFicha} sesion={sesion} entrando={entrando}
          noche={noche} cambiarTema={cambiarTema} />}
        <Apoyo key={numero} numero={numero} />
      </main>
      <footer className="pie">
        <div className="ancho pie-interior">
          <span>Biblioteca Godworker</span>
          <a href={tiempoParaDios}>Tiempo para Dios</a>
        </div>
      </footer>
    </>
  );
}

createRoot(document.getElementById('raiz')).render(<WebBiblioteca />);

if ('serviceWorker' in navigator) {
  const registrar = () => navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(() => {});
  if (document.readyState === 'complete') registrar();
  else window.addEventListener('load', registrar, { once: true });
}
