// El esqueleto es HTML fijo y tapa la página hasta que está completa. Así React no lo
// redibuja a medias y cabecera, controles y libros entran a la vez.
// La pantalla de marca solo sale al abrir la web instalada, nunca sobre el esqueleto del navegador.
(() => {
  const html = document.documentElement;
  const por = (id) => document.getElementById(id);
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const instalada = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  const ruta = location.hash;
  const minimoMarca = 800;
  const minimoEsqueleto = 400;
  const esperaImagenes = 1000;
  let comienzo;
  let visto;
  let lista = false;

  html.dataset.aperturaBiblioteca = 'espera';
  html.toggleAttribute('data-marca-biblioteca', Boolean(instalada));
  html.dataset.rutaBiblioteca = ruta.startsWith('#libro=') || ruta.startsWith('#aplicacion=') ? 'ficha' :
    ruta === '#colecciones' || ruta.startsWith('#coleccion=') ? 'coleccion' :
    ruta === '#aplicaciones' ? 'aplicaciones' : 'portada';

  const aviso = setTimeout(mostrarReintento, 10000);
  function mostrarReintento() {
    const enlace = por('reintentar-apertura');
    if (enlace) enlace.hidden = false;
  }

  function retirar(capa, clase) {
    if (!capa) return;
    if (quieto || document.hidden) return capa.remove();
    capa.addEventListener('transitionend', (e) => { if (e.target === capa) capa.remove(); });
    capa.classList.add(clase);
    setTimeout(() => capa.remove(), 450);
  }

  // Los estilos ya están: se ve el esqueleto, o la marca si la web está instalada.
  function conEstilos() {
    if (visto !== undefined || comienzo === undefined ||
        !getComputedStyle(html).getPropertyValue('--papel').trim()) return;
    visto = performance.now();
    clearTimeout(aviso);
    document.removeEventListener('load', alCargar, true);
    delete html.dataset.aperturaBiblioteca;
    const marca = por('apertura-biblioteca');
    if (instalada) {
      const quitar = () => retirar(marca, 'salida');
      marca.addEventListener('click', quitar);
      setTimeout(quitar, Math.max(0, minimoMarca - (visto - comienzo)));
    } else {
      marca.remove();
    }
    if (lista) completar();
  }

  function pendientes() {
    return [...por('raiz').querySelectorAll('.cubierta-carga, img')].some((n) => {
      const r = n.getBoundingClientRect();
      return r.width && r.bottom > 0 && r.top < innerHeight && (n.tagName !== 'IMG' || !n.complete);
    });
  }

  function completar() {
    const limite = performance.now() + esperaImagenes;
    const mirar = () => {
      const ahora = performance.now();
      if (ahora - visto < minimoEsqueleto || (ahora < limite && pendientes())) return setTimeout(mirar, 50);
      retirar(por('esqueleto-biblioteca'), 'salida');
    };
    mirar();
  }

  function alCargar(evento) {
    if (evento.target.matches?.('link[data-estilo-biblioteca]')) conEstilos();
  }
  function alFallar(evento) {
    if (evento.target.matches?.('script[type="module"], link[data-estilo-biblioteca]')) mostrarReintento();
  }

  function primerCuadro(ahora) {
    const estilos = por('estilos-arranque');
    if (!estilos) return requestAnimationFrame(primerCuadro);
    comienzo = ahora;
    const marca = por('apertura-biblioteca');
    marca.style.setProperty('--alto-apertura', marca.clientHeight + 'px');
    const poner = () => {
      document.head.append(estilos.content);
      estilos.remove();
      conEstilos();
    };
    // Con la marca, WebKit debe dibujarla antes de quedarse esperando la hoja de estilos.
    if (instalada) requestAnimationFrame(poner); else poner();
  }

  window.addEventListener('biblioteca-preparada', () => {
    lista = true;
    if (visto !== undefined) completar();
  }, { once: true });
  document.addEventListener('load', alCargar, true);
  document.addEventListener('error', alFallar, true);
  requestAnimationFrame(primerCuadro);
})();
