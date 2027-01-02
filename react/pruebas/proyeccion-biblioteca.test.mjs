import assert from 'node:assert/strict';
import test from 'node:test';
import { conciliarBiblioteca, proyectarBiblioteca } from '../libros/proyeccion.js';

const libro = {
  id: 'libro-de-prueba', tipo: 'libro', titulo: 'Libro de prueba', visible: true,
  ediciones: { PDF: { archivo: 'pdf-privado' } }, imagen: 'cubierta-libro',
};
const app = {
  id: 'app-de-prueba', tipo: 'app', titulo: 'Aplicación de prueba', visible: true,
  enlace: 'https://example.org/app/', imagen: 'icono-app', icono: 'misal', tema: 'Liturgia',
};

test('el catálogo público incluye el tema solo de las aplicaciones publicadas en la web', () => {
  const soloFamilias = { ...app, id: 'solo-familias', imagen: 'icono-privado' };
  const oculta = { ...app, id: 'oculta', visible: false, publica: true, imagen: 'icono-oculto' };
  const enlaceInvalido = { ...app, id: 'invalida', publica: true, enlace: 'javascript:alert(1)' };
  const credencialesEnEnlace = { ...app, id: 'enlace-privado', publica: true, enlace: 'https://usuario@example.org/' };
  const fondo = { obras: [soloFamilias, oculta, enlaceInvalido, credencialesEnEnlace, libro, { ...app, publica: true }] };
  const publico = proyectarBiblioteca(fondo, 7);
  const fichas = JSON.parse(publico.txt);
  const librosParaElLectorAnterior = fichas.filter((ficha) => typeof ficha.id === 'string' && typeof ficha.titulo === 'string');

  assert.deepEqual(librosParaElLectorAnterior, JSON.parse(proyectarBiblioteca({ obras: [libro] }, 7).txt));
  assert.deepEqual(fichas[1].aplicacion, {
    id: app.id, titulo: app.titulo, descripcion: '', tema: app.tema, enlace: app.enlace, icono: app.icono, portada: app.imagen,
  });
  assert.equal(fichas.length, 2);
  assert.equal(publico.portadas, 'cubierta-libro,icono-app');
  assert.ok(!publico.txt.includes('pdf-privado'));
});

test('retirar la publicación quita la ficha y su imagen en la misma proyección', () => {
  const fondo = { obras: [libro, { ...app, publica: false }] };
  const publico = proyectarBiblioteca(fondo, 8);
  assert.deepEqual(publico, proyectarBiblioteca({ obras: [libro] }, 8));

  const iconoInvalido = { ...app, publica: true, imagen: 'pdf-privado' };
  const conAplicacion = proyectarBiblioteca({ obras: [libro, iconoInvalido] }, 8);
  assert.equal(JSON.parse(conAplicacion.txt)[1].aplicacion.portada, '');
  assert.equal(conAplicacion.portadas, 'cubierta-libro');
});

test('el panel recupera el tema de una aplicación ya publicada aunque la revisión coincida', async () => {
  const privado = { rev: 9, txt: JSON.stringify({ obras: [libro, { ...app, publica: true }] }) };
  let publico = proyectarBiblioteca({ obras: [libro, { ...app, tema: undefined, publica: true }] }, privado.rev);
  let escrituras = 0;
  const documento = (_db, coleccion) => coleccion;
  const transaccion = (_db, operar) => operar({
    get: async (ruta) => ({ exists: () => true, data: () => ruta === 'biblioteca' ? privado : publico }),
    set: (ruta, dato) => {
      assert.equal(ruta, 'bibliotecaPublica');
      publico = dato;
      escrituras += 1;
    },
  });

  await conciliarBiblioteca(null, documento, transaccion);
  assert.equal(JSON.parse(publico.txt)[1].aplicacion.tema, app.tema);
  await conciliarBiblioteca(null, documento, transaccion);
  assert.equal(escrituras, 1);
});
