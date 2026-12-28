import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import { normalizar } from '../biblioteca/Orden';
import { IconoTema, Visor } from '../biblioteca/Visor';
import {
  album, alfabeto, cargarBiblioteca, cerrarSesion, claveDeCubierta, entrarConFamilias,
  estadoBiblioteca, guardarLibro, iniciarBiblioteca, leerCubierta, leerPdf, suscribir,
} from './libros';
import marca from './godworker.svg';
import bizum from './bizum.svg';
import foto from './mesa-de-lectura.webp';
import { guardarTema, temaInicial } from './tema';
import './libros.css';

const tiempoParaDios = 'https://antonio-guillen-peche.github.io/esencial-web/';
const sinTema = 'Sin clasificar';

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

function Cabecera({ sesion, salir, noche, cambiarTema }) {
  const [menuAbierto, abrirMenu] = useState(false);
  const controles = useRef(null);
  const menu = useRef(null);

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
    document.addEventListener('keydown', cerrarConEscape);
    window.addEventListener('resize', cerrarEnEscritorio);
    window.addEventListener('hashchange', cerrarAlNavegar);
    return () => {
      document.removeEventListener('pointerdown', cerrarFuera);
      document.removeEventListener('keydown', cerrarConEscape);
      window.removeEventListener('resize', cerrarEnEscritorio);
      window.removeEventListener('hashchange', cerrarAlNavegar);
    };
  }, [menuAbierto]);

  return (
    <header className="cabecera">
      <div className="ancho cabecera-interior">
        <a className="marca" href="./" aria-label="Biblioteca Godworker, inicio">
          <img src={marca} width="38" height="38" alt="" />
          <span className="marca-texto">Godworker<small lang="en">Growing in Faith</small></span>
        </a>
        <div className="cabecera-controles" ref={controles} onBlur={(evento) => {
          if (!evento.currentTarget.contains(evento.relatedTarget)) abrirMenu(false);
        }}>
          <button type="button" ref={menu} className="menu-movil" aria-expanded={menuAbierto}
            aria-controls="navegacion-principal" onClick={() => abrirMenu((abierto) => !abierto)}>
            <span className="menu-icono" aria-hidden="true" />
            Menú
          </button>
          <nav id="navegacion-principal" className={menuAbierto ? 'navegacion abierta' : 'navegacion'} aria-label="Principal">
            <a href="#catalogo" onClick={() => abrirMenu(false)}>Catálogo</a>
            <a href="#apoyar" className="nav-apoyo" onClick={() => abrirMenu(false)}>Apoyar</a>
            {sesion && <button className="salir" type="button" onClick={() => {
              abrirMenu(false);
              salir();
            }}>Salir</button>}
          </nav>
          <button type="button" className="tema-web" aria-label="Modo noche" aria-pressed={noche}
            title={noche ? 'Volver al modo normal' : 'Activar modo noche'} onClick={cambiarTema}>
            <IconoTema noche={noche} />
          </button>
        </div>
      </div>
    </header>
  );
}

function Portada({ sesion, entrando, oculta }) {
  return (
    <section className="entrada" id="portada" aria-labelledby="titulo" hidden={oculta}>
      <div className="presentacion">
        <h1 id="titulo">Biblioteca<span aria-hidden="true">.</span></h1>
        <p className="entradilla">Libros de oración, formación cristiana y vida en familia.</p>
        <div className="entrada-acciones">
          <Boton href="#catalogo">Ver catálogo<span className="flecha" aria-hidden="true">↓</span></Boton>
          {!sesion && <AccesoFamilias id="entrar" entrando={entrando} secundario>Entrar con Familias</AccesoFamilias>}
        </div>
      </div>
      <img className="foto-portada" src={foto} alt="" width="1440" height="720" fetchPriority="high" />
    </section>
  );
}

function Cubierta({ libro, inmediata = false, ...atributos }) {
  const marco = useRef(null);
  const [imagen, cambiarImagen] = useState(null);
  const { id, clavePublica } = libro;
  const clave = claveDeCubierta(libro);
  const disponible = libro.portada;
  const src = imagen?.clave === clave && disponible ? imagen.url : '';

  useEffect(() => {
    if (!disponible) return;
    let url = '';
    let soltar;
    let observador;
    const cargar = () => {
      soltar = album.pedir(clave, (signal) => leerCubierta({ id, clavePublica }, signal), (blob) => {
        url = URL.createObjectURL(blob);
        cambiarImagen({ clave, url });
      });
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
      <span className={'cubierta' + (src ? '' : ' sin-portada')}>
        {src && <img alt="" decoding="async" src={src} />}
      </span>
    </div>
  );
}

function Tarjeta({ libro }) {
  const titulo = 'titulo-' + libro.id;
  return (
    <article className="libro">
      <a className="libro-enlace" href={'#libro=' + encodeURIComponent(libro.id)} aria-labelledby={titulo}>
        <Cubierta libro={libro} />
        <div className="libro-datos">
          <h3 id={titulo}>{libro.titulo}</h3>
          <div className="libro-metadatos">
            {libro.tema !== sinTema && <p className="libro-tema">{libro.tema}</p>}
            {!!libro.formatos.length && <p className="libro-formatos">{libro.formatos.join(' · ')}</p>}
          </div>
        </div>
      </a>
    </article>
  );
}

function Filtros({ temas, filtros, cambiar, buscar }) {
  return (
    <div className="filtros">
      <label className="busqueda">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
          strokeWidth="1.7" aria-hidden="true">
          <circle cx="10.8" cy="10.8" r="6.8" />
          <path d="m16 16 5 5" strokeLinecap="round" />
        </svg>
        <input ref={buscar} id="buscar" type="search" aria-label="Buscar libros"
          placeholder="Buscar por título o tema" autoComplete="off" value={filtros.texto}
          onChange={(e) => cambiar({ ...filtros, texto: e.target.value })} />
      </label>
      <div className="filtro-lista">
        <select id="tema" aria-label="Tema" value={filtros.tema}
          onChange={(e) => cambiar({ ...filtros, tema: e.target.value })}>
          <option value="">Todos los temas</option>
          {temas.map((tema) => <option key={tema}>{tema}</option>)}
        </select>
      </div>
      <div className="filtro-lista">
        <select id="orden" aria-label="Ordenar libros" value={filtros.orden}
          onChange={(e) => cambiar({ ...filtros, orden: e.target.value })}>
          <option value="recientes">Más recientes</option>
          <option value="alfabetico">Título de A a Z</option>
        </select>
      </div>
    </div>
  );
}

function Catalogo({ libros, fase, oculto }) {
  const [filtros, cambiar] = useState({ texto: '', tema: '', orden: 'recientes' });
  const buscar = useRef(null);
  const temas = useMemo(() => [...new Set(libros.map((libro) => libro.tema))].sort(alfabeto.compare), [libros]);
  const tema = temas.includes(filtros.tema) ? filtros.tema : '';
  const terminos = normalizar(filtros.texto).split(' ').filter(Boolean);
  const visibles = libros.filter((libro) =>
    (!tema || libro.tema === tema) && terminos.every((palabra) => libro.busqueda.includes(palabra)));
  if (filtros.orden === 'alfabetico') visibles.sort((a, b) => alfabeto.compare(a.titulo, b.titulo));
  const sinResultados = fase === 'lista' && !visibles.length;
  const mensajes = {
    cargando: 'Cargando los libros…',
    error: 'Ahora mismo no podemos mostrar el catálogo.',
    lista: libros.length ? 'No hay libros que coincidan con esos filtros.' : 'Todavía no hay libros publicados.',
  };

  return (
    <section id="catalogo" className="catalogo" aria-labelledby="titulo-catalogo" hidden={oculto}>
      <div className="cabecera-catalogo">
        <div>
          <h2 id="titulo-catalogo">El catálogo</h2>
          <p id="recuento" role="status">{fase === 'lista' && (visibles.length === 1 ? '1 libro' : visibles.length + ' libros')}</p>
        </div>
        {!!libros.length && <Filtros temas={temas} filtros={{ ...filtros, tema }} cambiar={cambiar} buscar={buscar} />}
      </div>
      {(fase !== 'lista' || sinResultados) && <p className="vacio" id="vacio" role="status">{mensajes[fase]}</p>}
      {fase === 'error' && <button className="enlace" type="button" onClick={cargarBiblioteca}>Reintentar</button>}
      {!!(tema || terminos.length) && <button className="enlace" type="button" onClick={() => {
        cambiar({ ...filtros, texto: '', tema: '' });
        buscar.current?.focus();
      }}>Quitar filtros</button>}
      <div className="estanteria" id="estanteria">
        {visibles.map((libro) => <Tarjeta key={libro.id} libro={libro} />)}
      </div>
    </section>
  );
}

function Ficha({ libro, sesion, entrando, noche, cambiarTema }) {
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
      <a className="volver" href="#catalogo"><span aria-hidden="true">←</span>Volver al catálogo</a>
      <div className="ficha-interior">
        <Cubierta id="ficha-cubierta" libro={libro} inmediata />
        <div className="ficha-texto">
          {libro.tema !== sinTema && <p className="rotulo">{libro.tema}</p>}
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

function Apoyo({ numero }) {
  const [aviso, avisar] = useState(null);
  const movil = typeof numero === 'string' && /^[67]\d{8}$/.test(numero) ? numero.match(/.{3}/g).join(' ') : '';
  const puedeCopiar = Boolean(movil && navigator.clipboard?.writeText);

  useEffect(() => {
    if (!aviso) return;
    const temporizador = window.setTimeout(() => avisar(null), 2500);
    return () => window.clearTimeout(temporizador);
  }, [aviso]);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(numero);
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
          <div className="apoyo-datos" id={movil ? 'bizum-directo' : undefined}>
            <div className="apoyo-cuenta">
              <img src={bizum} width="76" height="23" alt="Bizum" />
              {movil && <strong id="movil-bizum">{movil}</strong>}
            </div>
            {movil
              ? puedeCopiar && <Boton onClick={copiar}>Copiar número</Boton>
              : <Boton href={tiempoParaDios + '#apoyar'}>Cómo aportar</Boton>}
          </div>
          {movil && <p>En la app de tu banco, abre Bizum y elige «Enviar dinero».</p>}
        </div>
      </section>
      {puedeCopiar && <span className="aviso-bizum" role="status">{aviso?.mensaje}</span>}
    </>
  );
}

function obraEnLaRuta() {
  if (!location.hash.startsWith('#libro=')) return '';
  try { return decodeURIComponent(location.hash.slice(7)); } catch { return ''; }
}

function WebBiblioteca() {
  const { libros, origen, fase, sesion, entrando, aviso, bizum: numero } =
    useSyncExternalStore(suscribir, estadoBiblioteca);
  const [ruta, navegar] = useState(obraEnLaRuta);
  const [tema, cambiar] = useState(temaInicial);
  const noche = tema === 'noche';
  const libro = libros.find((obra) => obra.id === ruta);
  const estabaEnFicha = useRef(false);

  useEffect(() => {
    const cambiarRuta = () => navegar(obraEnLaRuta());
    window.addEventListener('hashchange', cambiarRuta);
    const terminar = iniciarBiblioteca();
    return () => {
      window.removeEventListener('hashchange', cambiarRuta);
      terminar();
    };
  }, []);

  useEffect(() => {
    document.title = libro ? libro.titulo + ' · Biblioteca Godworker' : 'Biblioteca · Godworker';
    if (!libro && estabaEnFicha.current) {
      document.getElementById(location.hash === '#apoyar' ? 'apoyar' : 'titulo-catalogo').scrollIntoView();
    }
    estabaEnFicha.current = Boolean(libro);
  }, [libro]);

  function salir() {
    cerrarSesion();
    requestAnimationFrame(() => document.getElementById(libro ? 'entrar-desde-ficha' : 'entrar')?.focus({ preventScroll: true }));
  }

  function cambiarTema() {
    const siguiente = noche ? 'normal' : 'noche';
    guardarTema(siguiente);
    cambiar(siguiente);
  }

  const mensaje = aviso || (ruta && origen && !libro ? 'Este libro ya no está en la colección.' : '');

  return (
    <>
      <a className="saltar" href="#contenido">Ir al contenido</a>
      <Cabecera sesion={sesion} salir={salir} noche={noche} cambiarTema={cambiarTema} />
      <main id="contenido" className="ancho">
        <Portada sesion={sesion} entrando={entrando} oculta={Boolean(libro)} />
        {mensaje && <p className="aviso" role="status">{mensaje}</p>}
        <Catalogo libros={libros} fase={fase} oculto={Boolean(libro)} />
        {libro && <Ficha key={libro.id} libro={libro} sesion={sesion} entrando={entrando}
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
