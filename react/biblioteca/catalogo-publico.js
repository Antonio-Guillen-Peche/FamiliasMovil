import { configuracion } from '../app/configuracion-firebase.js';

const proyecto = encodeURIComponent(configuracion.projectId);
const direccion = 'https://firestore.googleapis.com/v1/projects/' + proyecto +
  '/databases/(default)/documents/bibliotecaPublica/catalogo';
const plazo = 6500;

export function leerObrasPublicas(texto) {
  const obras = typeof texto === 'string' ? JSON.parse(texto) : null;
  if (!Array.isArray(obras)) throw new Error('El catálogo público no está disponible.');
  return obras;
}

export async function catalogoPublico() {
  const control = new AbortController();
  const reloj = setTimeout(() => control.abort(), plazo);
  try {
    const respuesta = await fetch(direccion, {
      cache: 'no-store',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: control.signal,
    });
    if (!respuesta.ok) throw new Error('El catálogo público no está disponible.');
    const documento = await respuesta.json();
    return leerObrasPublicas(documento.fields?.txt?.stringValue);
  } finally {
    clearTimeout(reloj);
  }
}
