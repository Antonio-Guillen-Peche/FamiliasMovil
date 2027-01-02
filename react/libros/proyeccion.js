const formatos = ['PDF', 'EPUB'];
const idValido = /^[a-z0-9-]{1,60}$/;
const claveValida = /^[a-zA-Z0-9_-]{1,80}$/;

export function enlaceDeAplicacion(enlace) {
  if (typeof enlace !== 'string') return '';
  try {
    const url = new URL(enlace);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
  } catch {
    return '';
  }
}

export function aplicacionPublicada(ficha) {
  return ficha?.tipo === 'app' && ficha.visible === true && ficha.publica === true;
}

export function proyectarBiblioteca({ obras }, rev) {
  if (!Array.isArray(obras) || !Number.isSafeInteger(rev) || rev < 0) {
    throw new Error('El catálogo de Biblioteca no es válido.');
  }
  const archivos = new Set(obras.flatMap((ficha) => [
    ficha?.archivo,
    ...formatos.map((formato) => ficha?.ediciones?.[formato]?.archivo),
  ]));
  const publicadas = obras.filter((ficha) =>
    ficha?.visible === true && typeof ficha.id === 'string' &&
    idValido.test(ficha.id) && typeof ficha.titulo === 'string' && ficha.titulo.trim());
  const portadaDe = (ficha) => typeof ficha.imagen === 'string' && claveValida.test(ficha.imagen) &&
    !archivos.has(ficha.imagen) ? ficha.imagen : '';
  const libros = publicadas.filter((ficha) => ficha.tipo === 'libro').map((ficha) => ({
    id: ficha.id,
    titulo: ficha.titulo,
    descripcion: typeof ficha.descripcion === 'string' ? ficha.descripcion : '',
    tema: typeof ficha.tema === 'string' ? ficha.tema : '',
    portada: portadaDe(ficha),
    revision: Number.isSafeInteger(ficha.revision) ? ficha.revision : 0,
    formatos: formatos
      .filter((formato) => ficha.ediciones?.[formato]?.archivo ||
        (!ficha.ediciones && ficha.formato === formato && ficha.archivo))
      .map((formato) => ({ formato })),
  }));
  const aplicaciones = [];
  for (const ficha of publicadas) {
    if (!aplicacionPublicada(ficha)) continue;
    const enlace = enlaceDeAplicacion(ficha.enlace);
    if (!enlace) continue;
    aplicaciones.push({
      id: ficha.id,
      titulo: ficha.titulo,
      descripcion: typeof ficha.descripcion === 'string' ? ficha.descripcion : '',
      tema: typeof ficha.tema === 'string' ? ficha.tema : '',
      enlace,
      icono: typeof ficha.icono === 'string' && claveValida.test(ficha.icono) ? ficha.icono : '',
      portada: portadaDe(ficha),
    });
  }
  return {
    rev,
    // Las versiones previas del lector identifican los libros por id y título en el primer nivel.
    txt: JSON.stringify([...libros, ...aplicaciones.map((aplicacion) => ({ aplicacion }))]),
    portadas: [...new Set([...libros, ...aplicaciones].map((ficha) => ficha.portada).filter(Boolean))].join(','),
  };
}

export async function conciliarBiblioteca(db, documento, transaccion) {
  const fondo = documento(db, 'biblioteca', 'catalogo');
  const catalogo = documento(db, 'bibliotecaPublica', 'catalogo');
  await transaccion(db, async (t) => {
    const [privado, publico] = await Promise.all([t.get(fondo), t.get(catalogo)]);
    if (!privado.exists()) return;
    const { txt, rev } = privado.data();
    const proyectado = proyectarBiblioteca(JSON.parse(txt), rev);
    const anterior = publico.data();
    if (anterior?.rev === rev && anterior.txt === proyectado.txt && anterior.portadas === proyectado.portadas) return;
    t.set(catalogo, proyectado);
  });
}
