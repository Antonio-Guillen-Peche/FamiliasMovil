import assert from 'node:assert/strict';
import test, { mock } from 'node:test';
import { actualizar } from '../../sincronizacion.js';

const fallar = () => { throw Error('Un alta no debe leer ni escribir fichas o cuentas.'); };
let grupo;
const escrituras = [];

mock.module('firebase/app', { namedExports: { initializeApp: () => ({}), deleteApp: fallar } });
mock.module('firebase/auth', { namedExports: {
  initializeAuth: () => ({ currentUser: { uid: 'admin-de-prueba' }, authStateReady: async () => {} }),
  getAuth: fallar, indexedDBLocalPersistence: {}, inMemoryPersistence: {},
  signInWithEmailAndPassword: fallar, createUserWithEmailAndPassword: fallar, signOut: fallar, deleteUser: fallar,
} });
mock.module('firebase/firestore/lite', { namedExports: {
  getFirestore: () => ({}), doc: (_, ...ruta) => ruta.join('/'),
  getDoc: async (ruta) => {
    assert.equal(ruta, 'cuentas/admin-de-prueba');
    return { exists: () => true, data: () => ({ id: 'A' }) };
  },
  runTransaction: (_, fn) => fn({
    get: async (ruta) => { assert.equal(ruta, 'grupo/datos'); return { data: () => grupo }; },
    set: (ruta, datos) => { assert.equal(ruta, 'grupo/datos'); escrituras.push(ruta); grupo = datos; },
  }),
  getDocs: fallar, setDoc: fallar, deleteDoc: fallar, collection: fallar, query: fallar, where: fallar, writeBatch: fallar,
} });

globalThis.document = { documentElement: { dataset: { edicion: 'v3', mode: 'admin' } } };
globalThis.location = { href: 'https://familias.example.test/v3/react/admin.html', search: '' };
const { pedirNube } = await import('../app/nube.js');

test('Las tres altas se guardan en la revisión del grupo y conservan los avisos anteriores', async () => {
  const previos = Array.from({ length: 40 }, (_, i) => ({ id: 'a' + i, titulo: 'Aviso ' + i }));
  const original = { familias: [{ id: 'uno', nombre: 'Familia de prueba' }], tablon: previos, charlas: [] };
  grupo = { rev: 1, txt: JSON.stringify(original) };
  escrituras.length = 0;
  const almacen = {
    async leer() {
      const datos = JSON.parse(grupo.txt);
      datos.fichas = { uno: { prueba: true } };
      return { sha: String(grupo.rev), txt: JSON.stringify(datos) };
    },
    escribir(_nombre, txt, sha, _token, _mensaje, opciones) {
      return pedirNube('guardar', { admin: true, txt, sha, soloGrupo: opciones.soloGrupo });
    },
  };
  const aviso = { id: 'nuevo', titulo: 'Aviso de prueba nuevo' };
  const charla = { id: 'charla', titulo: 'Charla de prueba' };
  const familia = { id: 'dos', nombre: 'Otra familia de prueba' };
  for (const editar of [d => d.tablon.unshift(aviso), d => d.charlas.push(charla), d => d.familias.push(familia)]) {
    await actualizar(almacen, 'sesión de prueba', editar, () => {}, null, { soloGrupo: true });
  }
  assert.equal(grupo.rev, 4);
  assert.deepEqual(escrituras, ['grupo/datos', 'grupo/datos', 'grupo/datos']);
  assert.deepEqual(JSON.parse(grupo.txt), {
    familias: [...original.familias, familia], tablon: [aviso, ...previos], charlas: [charla],
  });
});

test('Un alta no sobrescribe una revisión nueva ni puede quitar una familia', async () => {
  grupo = { rev: 8, txt: JSON.stringify({ familias: [{ id: 'uno', nombre: 'Familia de prueba' }] }) };
  escrituras.length = 0;
  const cambio = { admin: true, soloGrupo: true, txt: JSON.stringify({ familias: [] }) };
  assert.deepEqual(await pedirNube('guardar', { ...cambio, sha: '7' }), { choque: true });
  await assert.rejects(pedirNube('guardar', { ...cambio, sha: '8' }), { status: 403 });
  assert.equal(grupo.rev, 8);
  assert.deepEqual(escrituras, []);
});
