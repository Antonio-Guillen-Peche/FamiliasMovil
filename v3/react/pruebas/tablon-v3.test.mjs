import assert from 'node:assert/strict';
import test from 'node:test';
import { diasSemana, desplazarDia, filtrarAvisos, ordenarAvisos, proximoEncuentro } from '../app/tablon-v3.js';

const avisos = [
  { id: 'primero', titulo: 'Convivencia de enero', texto: 'Nos vemos en el salón', tipo: 'encuentro', cuando: '2027-01-09T11:30', fecha: 1 },
  { id: 'antiguo', titulo: 'Oración', texto: 'Cambios de horario', fecha: 2, fijado: true },
  { id: 'otro', titulo: 'Charla', texto: '', tipo: 'charla', cuando: '2027-01-08T11:30', fecha: 3 },
];

test('El tablón conserva los avisos antiguos y busca sin exigir tildes', () => {
  assert.deepEqual(filtrarAvisos(avisos, 'aviso', 'oracion').map((aviso) => aviso.id), ['antiguo']);
  assert.deepEqual(filtrarAvisos(avisos, 'encuentro', 'salon').map((aviso) => aviso.id), ['primero']);
  assert.deepEqual(filtrarAvisos(avisos, 'fijados', ''), [avisos[1]]);
  assert.deepEqual(filtrarAvisos(avisos, 'charla', 'no coincide'), []);
});

test('Los avisos fijados van primero y la portada usa el siguiente encuentro', () => {
  assert.deepEqual(ordenarAvisos(avisos).map((aviso) => aviso.id), ['antiguo', 'otro', 'primero']);
  assert.equal(avisos[0].id, 'primero');
  assert.equal(proximoEncuentro(avisos, '2027-01-07'), avisos[0]);
  assert.equal(proximoEncuentro(avisos, '2027-01-09T12:00'), null);
  assert.equal(proximoEncuentro(avisos, '2027-01-10'), null);
});

test('La semana empieza en lunes y mantiene los días al cruzar el año o el cambio de hora', () => {
  assert.deepEqual(diasSemana('2027-01-03'), [
    '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03',
  ]);
  assert.equal(desplazarDia('2027-03-28', 7), '2027-04-04');
  assert.equal(desplazarDia('2027-01-03', -7), '2026-12-27');
});
