// Conserva el último cambio recibido mientras el grupo está guardando o editando.
export function crearActualizacionGrupo({ conectar, disponible, versionActual, leer }) {
  let token = null;
  let cancelar;
  let ciclo = 0;
  let pendiente = null;
  let leyendo = false;

  function detener() {
    ciclo++;
    token = null;
    pendiente = null;
    cancelar?.();
    cancelar = undefined;
  }

  async function reanudar() {
    if (!token || pendiente === null || leyendo || !disponible()) return;
    const objetivo = pendiente;
    const sesion = ciclo;
    pendiente = null;
    if (objetivo === versionActual()) return;
    leyendo = true;
    try {
      const aplicado = await leer();
      if (!aplicado && ciclo === sesion && pendiente === null && !disponible()) pendiente = objetivo;
    } finally {
      leyendo = false;
      if (pendiente !== objetivo) void reanudar();
    }
  }

  function iniciar(credencial) {
    if (credencial === token) return;
    detener();
    if (!credencial) return;
    token = credencial;
    const sesion = ciclo;
    const recibir = (revision) => {
      if (sesion !== ciclo || revision === versionActual()) return;
      pendiente = revision;
      void reanudar();
    };
    const fallo = () => { if (sesion === ciclo) detener(); };
    Promise.resolve().then(() => {
      if (sesion === ciclo) return conectar(credencial, recibir, fallo);
    }).then((soltar) => {
      if (sesion === ciclo) cancelar = soltar;
      else soltar?.();
    }, fallo);
  }

  return { iniciar, detener, reanudar };
}
