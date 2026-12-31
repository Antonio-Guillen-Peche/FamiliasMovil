import assert from 'node:assert/strict';
import test from 'node:test';
import { crearActualizacionGrupo } from '../app/actualizacion-grupo.js';

const turno = () => new Promise(setImmediate);

test('Los cambios se leen al llegar y se agrupan mientras hay un borrador', async () => {
  let version = '1';
  let publicada = version;
  let editando = false;
  let recibir;
  const lecturas = [];
  const actualizacion = crearActualizacionGrupo({
    conectar(_token, revision) { recibir = revision; return () => {}; },
    disponible: () => !editando,
    versionActual: () => version,
    async leer() { version = publicada; lecturas.push(version); return true; },
  });
  actualizacion.iniciar('familia');
  await turno();
  recibir('1');
  recibir(publicada = '2');
  await turno();
  assert.deepEqual(lecturas, ['2']);
  editando = true;
  recibir(publicada = '3');
  recibir(publicada = '4');
  await turno();
  assert.deepEqual(lecturas, ['2']);
  editando = false;
  await actualizacion.reanudar();
  assert.deepEqual(lecturas, ['2', '4']);
});

test('Un formulario abierto durante la lectura conserva el cambio pendiente', async () => {
  let recibir;
  let terminarLectura;
  let editando = false;
  let lecturas = 0;
  const actualizacion = crearActualizacionGrupo({
    conectar(_token, revision) { recibir = revision; return () => {}; },
    disponible: () => !editando,
    versionActual: () => '1',
    leer() {
      lecturas++;
      return lecturas === 1 ? new Promise((resolver) => { terminarLectura = resolver; }) : Promise.resolve(true);
    },
  });
  actualizacion.iniciar('familia');
  await turno();
  recibir('2');
  editando = true;
  terminarLectura(false);
  await turno();
  assert.equal(lecturas, 1);
  editando = false;
  await actualizacion.reanudar();
  assert.equal(lecturas, 2);
});

test('Cambiar la sesión suelta las escuchas anteriores aunque tarden en abrirse', async () => {
  let abrir;
  let anterior;
  let vigente;
  const canceladas = [];
  const lecturas = [];
  const actualizacion = crearActualizacionGrupo({
    conectar(token, recibir) {
      const cancelar = () => canceladas.push(token);
      if (token === 'anterior') {
        anterior = recibir;
        return new Promise((resolver) => { abrir = () => resolver(cancelar); });
      }
      vigente = recibir;
      return cancelar;
    },
    disponible: () => true,
    versionActual: () => '1',
    async leer() { lecturas.push('actualizada'); return true; },
  });
  actualizacion.iniciar('anterior');
  await turno();
  actualizacion.iniciar('vigente');
  abrir();
  await turno();
  anterior('2');
  await turno();
  assert.deepEqual(lecturas, []);
  vigente('2');
  await turno();
  assert.deepEqual(lecturas, ['actualizada']);
  actualizacion.detener();
  assert.deepEqual(canceladas, ['anterior', 'vigente']);
});
