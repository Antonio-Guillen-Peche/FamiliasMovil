const claveTema = 'biblioteca.web.tema';

const sistema = matchMedia('(prefers-color-scheme: dark)');
const temaSistema = () => sistema.matches ? 'noche' : 'normal';

// Sin una elección propia, la web sigue el modo claro u oscuro del dispositivo.
function temaElegido() {
  try {
    const guardado = localStorage.getItem(claveTema) ?? localStorage.getItem('biblioteca.visor.tema');
    return !guardado || guardado === 'auto' ? '' : guardado === 'noche' ? 'noche' : 'normal';
  } catch {
    return '';
  }
}
const leerTema = () => temaElegido() || temaSistema();

function aplicarTema(tema) {
  document.documentElement.dataset.temaBiblioteca = tema;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', tema === 'noche' ? '#151925' : '#f9faff');
  document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', tema === 'noche' ? 'dark' : 'light');
}

export function guardarTema(tema) {
  aplicarTema(tema);
  // Elegir el mismo modo que tiene el dispositivo devuelve la web a automático.
  try { localStorage.setItem(claveTema, tema === temaSistema() ? 'auto' : tema); } catch { /* El tema funciona durante esta visita. */ }
}

// Al salir, iOS fotografía la página en claro y en oscuro para el selector de aplicaciones.
// Solo cuenta el modo que queda fijo con la página a la vista, y se aplica sin transiciones.
export function seguirSistema(alCambiar) {
  let anterior = temaSistema();
  let espera;
  function revisar() {
    clearTimeout(espera);
    if (document.hidden) return;
    espera = setTimeout(() => {
      const actual = temaSistema();
      if (document.hidden || actual === anterior) return;
      anterior = actual;
      if (temaElegido()) return;
      document.documentElement.toggleAttribute('data-sin-transiciones', true);
      aplicarTema(actual);
      alCambiar(actual);
      requestAnimationFrame(() => requestAnimationFrame(() =>
        document.documentElement.removeAttribute('data-sin-transiciones')));
    }, 120);
  }
  sistema.addEventListener('change', revisar);
  document.addEventListener('visibilitychange', revisar);
  return () => {
    clearTimeout(espera);
    sistema.removeEventListener('change', revisar);
    document.removeEventListener('visibilitychange', revisar);
  };
}

export const temaInicial = leerTema();
if (document.documentElement.dataset.temaBiblioteca !== temaInicial) aplicarTema(temaInicial);

const esIPad = navigator.userAgent.includes('iPad') ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
if (esIPad && (navigator.standalone || matchMedia('(display-mode: standalone)').matches)) {
  document.documentElement.toggleAttribute('data-ipad-biblioteca', true);
}
