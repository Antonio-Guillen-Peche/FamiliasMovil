const claveTema = 'biblioteca.web.tema';

function leerTema() {
  try {
    const guardado = localStorage.getItem(claveTema) ?? localStorage.getItem('biblioteca.visor.tema');
    return !guardado || guardado === 'noche' ? 'noche' : 'normal';
  } catch {
    return 'noche';
  }
}

function aplicarTema(tema) {
  document.documentElement.dataset.temaBiblioteca = tema;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', tema === 'noche' ? '#151925' : '#f9faff');
  document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', tema === 'noche' ? 'dark' : 'light');
}

export function guardarTema(tema) {
  aplicarTema(tema);
  try { localStorage.setItem(claveTema, tema); } catch { /* El tema funciona durante esta visita. */ }
}

export const temaInicial = leerTema();
if (document.documentElement.dataset.temaBiblioteca !== temaInicial) aplicarTema(temaInicial);

const esIPad = navigator.userAgent.includes('iPad') ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
if (esIPad && (navigator.standalone || matchMedia('(display-mode: standalone)').matches)) {
  document.documentElement.toggleAttribute('data-ipad-biblioteca', true);
}
