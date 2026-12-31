type Direction = 'forward' | 'back' | 'tab';
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const raiz = document.documentElement;
let entrada: Animation | undefined;
let enCambio = false;

function interrumpir() {
  entrada?.cancel();
  entrada = undefined;
}
reduced.addEventListener('change', interrumpir);

function pausar() {
  raiz.classList.add('sin-transiciones');
  interrumpir();
}

function reactivar(evento: Event) {
  if (evento.isTrusted && !document.hidden) raiz.classList.remove('sin-transiciones');
}

window.addEventListener('blur', pausar);
window.addEventListener('pagehide', pausar);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pausar();
});
// Se vuelve a dar respuesta visual con la siguiente interacción nueva.
for (const tipo of ['pointerdown', 'keydown', 'click']) {
  window.addEventListener(tipo, reactivar, true);
}

// La vista ya está disponible al empezar la animación. Las barras y los
// controles siguen activos y un segundo toque puede sustituirla al instante.
function mostrar(direction: Direction) {
  interrumpir();
  if (reduced.matches || document.hidden || raiz.classList.contains('sin-transiciones')) return;
  const main = document.querySelector('main');
  if (!main?.animate) return;
  const tab = direction === 'tab';
  const desde = direction === 'back' ? -5 : 5;
  const animacion = main.animate(
    tab
      ? [{ opacity: 0.94 }, { opacity: 1 }]
      : [{ opacity: 0.94, transform: `translateX(${desde}px)` }, { opacity: 1, transform: 'none' }],
    { id: 'entrada-pagina', duration: tab ? 100 : 130, easing: 'cubic-bezier(.22,.75,.22,1)' },
  );
  entrada = animacion;
  animacion.onfinish = () => {
    if (entrada === animacion) entrada = undefined;
  };
}

export function alMostrar(vista: string, anterior: string | undefined) {
  if (enCambio || !anterior || anterior === vista || vista === 'cargando') return;
  mostrar(anterior === 'formulario' ? 'back' : 'tab');
}

export function cambiar(direction: Direction, update: () => void) {
  // Cancelar un formulario puede disparar otra acción dentro del mismo toque.
  if (enCambio) return update();
  enCambio = true;
  try {
    update();
  } finally {
    enCambio = false;
  }
  mostrar(direction);
}
