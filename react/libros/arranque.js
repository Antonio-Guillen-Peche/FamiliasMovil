(() => {
  const html = document.documentElement;
  const movimiento = matchMedia('(prefers-reduced-motion: reduce)');
  const capa = () => document.getElementById('apertura-biblioteca');
  const raiz = () => document.getElementById('raiz');
  const reintento = () => document.getElementById('reintentar-apertura');
  const minimo = 800;
  let comienzo;
  let preparada = false;
  let visible = false;
  let saliendo = false;
  let reloj;
  let cuadro;

  html.dataset.aperturaBiblioteca = 'espera';

  function mostrarReintento() {
    const enlace = reintento();
    if (!enlace?.hidden) return;
    enlace.hidden = false;
    enlace.addEventListener('click', (evento) => {
      evento.preventDefault();
      location.reload();
    }, { once: true });
  }
  const aviso = setTimeout(mostrarReintento, 10000);

  function terminar(animarCabecera = false) {
    clearTimeout(reloj);
    clearTimeout(aviso);
    cancelAnimationFrame(cuadro);
    window.removeEventListener('biblioteca-preparada', lista);
    window.removeEventListener('keydown', adelantar, true);
    document.removeEventListener('load', comprobarEstilo, true);
    document.removeEventListener('error', falloDeCarga, true);
    document.removeEventListener('visibilitychange', alOcultar);
    capa()?.remove();
    const contenido = raiz();
    if (contenido) contenido.inert = false;
    if (animarCabecera && !document.hidden) {
      html.dataset.aperturaBiblioteca = 'entrada';
      setTimeout(() => delete html.dataset.aperturaBiblioteca, 190);
    } else {
      delete html.dataset.aperturaBiblioteca;
    }
  }

  function revelar() {
    if (saliendo) return;
    if (movimiento.matches || document.hidden) return terminar();
    saliendo = true;
    clearTimeout(reloj);
    const portada = capa();
    portada.addEventListener('transitionend', (evento) => {
      if (evento.target === portada && evento.propertyName === 'opacity') terminar(true);
    });
    html.dataset.aperturaBiblioteca = 'salida';
    reloj = setTimeout(() => terminar(true), 390);
  }

  function adelantar(evento) {
    if (evento.altKey || evento.ctrlKey || evento.metaKey || evento.repeat) return;
    evento.preventDefault();
    evento.stopPropagation();
    revelar();
  }

  function alOcultar() {
    if (document.hidden && visible) terminar();
  }

  function comprobar() {
    if (visible || !preparada || comienzo === undefined ||
        !getComputedStyle(html).getPropertyValue('--papel').trim()) return;
    visible = true;
    clearTimeout(aviso);
    const enlace = reintento();
    if (enlace) enlace.hidden = true;
    if (document.hidden) return terminar();
    capa().addEventListener('click', adelantar);
    window.addEventListener('keydown', adelantar, true);
    reloj = setTimeout(revelar, Math.max(0, minimo - (performance.now() - comienzo)));
  }

  function lista() {
    preparada = true;
    comprobar();
  }

  function comprobarEstilo(evento) {
    if (evento.target.matches?.('link[data-estilo-biblioteca]')) comprobar();
  }

  function falloDeCarga(evento) {
    if (evento.target.matches?.('script[type="module"], link[data-estilo-biblioteca]')) mostrarReintento();
  }

  function primerCuadro(ahora) {
    const portada = capa();
    const contenido = raiz();
    const estilos = document.getElementById('estilos-arranque');
    if (!portada || !contenido || !estilos) {
      cuadro = requestAnimationFrame(primerCuadro);
      return;
    }
    comienzo = ahora;
    portada.style.setProperty('--alto-apertura', portada.clientHeight + 'px');
    contenido.inert = true;
    // WebKit puede esperar una hoja del documento antes de dibujar el primer fotograma.
    cuadro = requestAnimationFrame(() => {
      document.head.append(estilos.content);
      estilos.remove();
      comprobar();
    });
  }

  window.addEventListener('biblioteca-preparada', lista, { once: true });
  document.addEventListener('load', comprobarEstilo, true);
  document.addEventListener('error', falloDeCarga, true);
  document.addEventListener('visibilitychange', alOcultar);
  cuadro = requestAnimationFrame(primerCuadro);
})();
