export function desplazadorGrupo() {
  return document.querySelector('.zona-principal > .desplazamiento');
}

export function posicionGrupo() {
  return desplazadorGrupo()?.scrollTop ?? window.scrollY;
}

export function desplazarGrupo(y) {
  const zona = desplazadorGrupo();
  if (zona) zona.scrollTop = y;
  else window.scrollTo(0, y);
}

export function ajustarVentanaVisible() {
  const vista = window.visualViewport;
  if (!vista) return;
  const raiz = document.documentElement;
  let alto = Math.floor(vista.height);
  let teclado = false;
  let cuadro = 0;
  let acomodaFoco = false;

  function acomodarCampo() {
    const campo = document.activeElement;
    if (!campo?.matches('input:not([type=hidden]), textarea, [contenteditable=true]')) return;
    const zona = campo.closest('.desplazamiento');
    if (!zona) return;
    const margen = parseFloat(getComputedStyle(zona).scrollPaddingBottom) || 10;
    const caja = zona.getBoundingClientRect();
    const campoCaja = campo.getBoundingClientRect();
    const arriba = caja.top + 10;
    const abajo = caja.bottom - margen;
    if (campoCaja.top < arriba || campoCaja.height > abajo - arriba) {
      zona.scrollTop += campoCaja.top - arriba;
    } else if (campoCaja.bottom > abajo) {
      zona.scrollTop += campoCaja.bottom - abajo;
    }
  }

  function medir() {
    cuadro = 0;
    const nuevoAlto = Math.floor(vista.height);
    if (nuevoAlto <= 0) return;
    const top = Math.max(0, Math.round(vista.offsetTop));
    const inferior = Math.max(0, Math.round(window.innerHeight - vista.height - vista.offsetTop));
    const apareceTeclado = Math.max(window.innerHeight, raiz.clientHeight) - vista.height > 90;
    raiz.style.setProperty('--pantalla-alto', nuevoAlto + 'px');
    raiz.style.setProperty('--pantalla-top', top + 'px');
    raiz.style.setProperty('--pantalla-inferior', inferior + 'px');
    raiz.classList.toggle('teclado-visible', apareceTeclado);
    // Un desplazamiento con el dedo no debe devolver la vista al campo enfocado.
    if (apareceTeclado && (acomodaFoco || !teclado || nuevoAlto < alto - 4)) acomodarCampo();
    acomodaFoco = false;
    alto = nuevoAlto;
    teclado = apareceTeclado;
  }

  function programar() {
    if (!cuadro) cuadro = requestAnimationFrame(medir);
  }
  window.addEventListener('resize', programar, { passive: true });
  window.addEventListener('pageshow', programar);
  vista.addEventListener('resize', programar, { passive: true });
  vista.addEventListener('scroll', programar, { passive: true });
  document.addEventListener('focusin', () => {
    acomodaFoco = true;
    programar();
  });
  medir();
}
