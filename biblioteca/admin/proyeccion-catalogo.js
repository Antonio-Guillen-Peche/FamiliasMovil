const formatos = ['PDF', 'EPUB'];
const idValido = /^[a-z0-9-]{1,60}$/;
const claveValida = /^[a-zA-Z0-9_-]{1,80}$/;

export function proyectarBiblioteca({ obras }, rev) {
  if (!Array.isArray(obras) || !Number.isSafeInteger(rev) || rev < 0) {
    throw new Error('El catálogo de Biblioteca no es válido.');
  }
  const archivos = new Set(obras.flatMap((ficha) => [
    ficha?.archivo,
    ...formatos.map((formato) => ficha?.ediciones?.[formato]?.archivo),
  ]));
  const publicadas = obras.filter((ficha) =>
    ficha?.tipo === 'libro' && ficha.visible === true && typeof ficha.id === 'string' &&
    idValido.test(ficha.id) && typeof ficha.titulo === 'string' && ficha.titulo.trim());
  const fichas = publicadas.map((ficha) => ({
    id: ficha.id,
    titulo: ficha.titulo,
    descripcion: typeof ficha.descripcion === 'string' ? ficha.descripcion : '',
    tema: typeof ficha.tema === 'string' ? ficha.tema : '',
    portada: typeof ficha.imagen === 'string' && claveValida.test(ficha.imagen) && !archivos.has(ficha.imagen)
      ? ficha.imagen : '',
    revision: Number.isSafeInteger(ficha.revision) ? ficha.revision : 0,
    formatos: formatos
      .filter((formato) => ficha.ediciones?.[formato]?.archivo ||
        (!ficha.ediciones && ficha.formato === formato && ficha.archivo))
      .map((formato) => ({ formato })),
  }));
  return {
    rev,
    txt: JSON.stringify(fichas),
    portadas: [...new Set(fichas.map((ficha) => ficha.portada).filter(Boolean))].join(','),
  };
}

export async function conciliarBiblioteca(db, documento, transaccion) {
  const fondo = documento(db, 'biblioteca', 'catalogo');
  const catalogo = documento(db, 'bibliotecaPublica', 'catalogo');
  await transaccion(db, async (t) => {
    const [privado, publico] = await Promise.all([t.get(fondo), t.get(catalogo)]);
    if (!privado.exists() || privado.data().rev === publico.data()?.rev) return;
    t.set(catalogo, proyectarBiblioteca(JSON.parse(privado.data().txt), privado.data().rev));
  });
}
