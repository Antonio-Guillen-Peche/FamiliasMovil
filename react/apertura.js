(() => {
  const html = document.documentElement;
  const inicio = document.getElementById('apertura');
  if (!inicio) return;
  let tema;
  try { tema = localStorage.getItem('familias-movil:1:' + new URL('./', location.href).pathname + (new URLSearchParams(location.search).has('demo') ? ':demo:' : ':grupo:') + (html.dataset.mode === 'admin' ? 'admin:' : 'familias:') + 'tema'); } catch {}
  const sistema = matchMedia('(prefers-color-scheme: dark)');
  const elegido = String(tema || 'auto').toLowerCase();
  function pintar() {
    const fondo = ['claro', 'blanco', 'noche'].includes(elegido)
      ? elegido : sistema.matches ? 'noche' : 'blanco';
    inicio.dataset.aspecto = fondo;
    const meta = document.querySelector('meta[name=theme-color]');
    if (meta) meta.content = fondo === 'noche' ? '#0e151f' : fondo === 'claro' ? '#faf6ef' : '#ffffff';
  }
  pintar();
  sistema.addEventListener('change', pintar);
  inicio.hidden = false;
  let reloj, comienzo, preparada = false;
  const reintento = inicio.querySelector('a');
  const aviso = setTimeout(() => { reintento.hidden = false; }, 10000);
  const cambios = new MutationObserver(comprobar);
  cambios.observe(document.body, { childList: true, subtree: true });
  function terminar() {
    clearTimeout(reloj);
    clearTimeout(aviso);
    cambios.disconnect();
    sistema.removeEventListener('change', pintar);
    document.removeEventListener('visibilitychange', terminar);
    window.removeEventListener('keydown', terminar, true);
    inicio.remove();
  }
  function revelar() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden) return terminar();
    inicio.addEventListener('transitionend', (e) => {
      if (e.target === inicio && e.propertyName === 'opacity') terminar();
    });
    inicio.classList.add('salida');
    reloj = setTimeout(terminar, 390);
  }
  // Esperar al primer contenido de la interfaz, nunca a los datos del usuario.
  function comprobar() {
    if (preparada || !document.querySelector('#root > :not(#reintentar), #reintentar.fallo')) return;
    if (comienzo === undefined && !document.hidden) return;
    preparada = true;
    cambios.disconnect();
    clearTimeout(aviso);
    reintento.hidden = true;
    if (document.hidden) return terminar();
    inicio.addEventListener('click', terminar);
    window.addEventListener('keydown', terminar, true);
    document.addEventListener('visibilitychange', terminar);
    reloj = setTimeout(revelar, Math.max(0, 800 - (performance.now() - comienzo)));
  }
  requestAnimationFrame(() => {
    if (!inicio.isConnected) return;
    comienzo = performance.now();
    inicio.style.setProperty('--alto-inicial', inicio.clientHeight + 'px');
    comprobar();
  });
  comprobar();
})();

(() => {
  if (typeof addEventListener !== 'function') return;
// Con una ventana o un buscador abiertos, la página de detrás no se mueve. El iPhone le pasa
// el gesto cuando lo que se toca no puede desplazarse más en ese sentido.
const CAPAS = 'dialog[open],.pantalla-busqueda,.bq-activa,#misal';
const capaAbierta = nodo => {
  const capas = [...document.querySelectorAll(CAPAS)].filter(c => c.getClientRects().length);
  // La última ventana modal queda por encima de todo lo demás.
  return capas.filter(c => c.matches('dialog')).pop() || capas.find(c => c.contains(nodo));
};
function puedeMoverse(nodo, capa, dx, dy) {
  const vertical = Math.abs(dy) >= Math.abs(dx), d = vertical ? dy : dx;
  for (let n = nodo; n && capa.contains(n); n = n.parentElement) {
    const queda = vertical ? n.scrollHeight - n.clientHeight : n.scrollWidth - n.clientWidth;
    if (queda < 2) continue;
    const e = getComputedStyle(n);
    if (!/auto|scroll/.test(vertical ? e.overflowY : e.overflowX)) continue;
    const s = vertical ? n.scrollTop : n.scrollLeft;
    if (d > 0 ? s > 0 : s < queda - 1) return true;
  }
  return false;
}
let gesto = null;
addEventListener('touchstart', e => {
  const t = e.touches[0], nodo = e.target, capa = e.touches.length === 1 && nodo.closest && capaAbierta(nodo);
  gesto = capa && !nodo.closest('input[type=range]')
    ? { x: t.clientX, y: t.clientY, a: e.timeStamp, nodo, capa, campo: nodo === document.activeElement && nodo.matches('input,textarea') } : null;
}, { capture: true, passive: true });
addEventListener('touchmove', e => {
  if (!gesto) return;
  const t = e.touches[0], dx = t.clientX - gesto.x, dy = t.clientY - gesto.y;
  if (!dx && !dy) return;
  // Mantener pulsado el campo mueve el cursor.
  if (gesto.campo && e.timeStamp - gesto.a > 350 || puedeMoverse(gesto.nodo, gesto.capa, dx, dy)) gesto = null;
  else if (e.cancelable) e.preventDefault();
}, { capture: true, passive: false });
})();
