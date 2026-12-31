// Fixture público para probar los controles con identificadores de muestra.
import { DM, DEMO } from './almacen.js';

export async function semillaDemo(cifraFicha, ymd) {
  if (!DEMO) throw new Error('La semilla requiere el modo de pruebas.');
  if (DM.db()['datos.json']) return;

  const hoy = new Date();
  const dia = (delta) => ymd(new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + delta));
  const fecha = hoy.getTime();
  const grupos = ['fa', 'fb', 'fc'];
  const familias = grupos.map((id, i) => ({ id, nombre: 'Familia de prueba ' + (i + 1) }));
  const h = Object.fromEntries([1, 2, 3, 4, 5].map((n) => [n, ['08:45', '17:00']]));

  const datos = {
    v: 1,
    grupo: 'Familias v3 · Pruebas',
    familias,
    tablon: [
      {
        id: 't1', tipo: 'encuentro', titulo: 'Encuentro de prueba',
        texto: 'Aviso de ejemplo para probar el tablón y la confirmación de asistencia.',
        cuando: dia(2) + 'T20:00', lugar: 'Sala de prueba 1', asistencia: true,
        asis: { fb: { a: 1, n: 0 } },
        tareas: [{ t: 'Preparar la sala', f: 'fb' }, { t: 'Organizar el material', f: null }],
        fijado: true, fecha,
      },
      {
        id: 't2', tipo: 'aviso', titulo: 'Horario de prueba',
        texto: 'La sesión de ejemplo empieza a las 11:00.', fijado: false, fecha: fecha - 864e5,
      },
    ],
    encuestas: [
      {
        id: 'e1', preg: '¿Qué horario de prueba preferís?', ops: ['Mañana', 'Tarde'],
        votos: { fb: 0 }, familia: 'fb', autor: 'demo-02', fecha, cerrada: false,
      },
    ],
    intenciones: [
      {
        id: 'i1', texto: 'Intención de prueba', familia: null, autor: 'demo-01', fecha,
        rezan: ['fa'], cumplida: false,
        cadena: { desde: dia(0), dias: 7, turnos: {} },
      },
    ],
    planes: [
      {
        id: 'p1', titulo: 'Plan de prueba', que: 'Actividad para comprobar la inscripción.',
        donde: 'Sala de prueba 2', inicio: dia(3) + 'T17:30', fin: '19:30',
        llevar: 'Material de la actividad', familia: 'fa', autor: 'demo-01',
        apuntados: { fa: 1, fc: 1 }, coches: { fa: 3 }, plazas: 8, fecha,
      },
    ],
    cole: {
      on: true, coles: [{ id: 'a', n: 'Centro de prueba A' }, { id: 'o', n: 'Centro de prueba B' }],
      h, cond: {}, plz: { fa: 4, fb: 4, fc: 5 }, exc: {}, nova: {}, mov: {}, lib: [],
    },
    charlas: [
      {
        id: 'ch1', titulo: 'Charlas de prueba', dia: dia(5), modo: 'sep',
        ses: [
          { g: 'h', tema: 'Sesión de prueba A', hora: '20:30', casa: '', lugar: 'Sala de prueba 1' },
          { g: 'm', tema: 'Sesión de prueba B', hora: '21:00', casa: '', lugar: 'Sala de prueba 2' },
        ],
        asis: {}, familia: null, autor: 'demo-01', fecha,
      },
      {
        id: 'ch2', titulo: 'Charla conjunta de prueba', dia: dia(12), modo: 'jun',
        ses: [{ g: 't', hora: '20:00', casa: '', lugar: 'Sala de prueba 1' }],
        asis: {}, familia: null, autor: 'demo-01', fecha,
      },
    ],
    turnosOr: [
      {
        id: 'or1', titulo: 'Turno de oración de prueba', lugar: 'Sala de prueba 3',
        intencion: 'Intención de prueba', tipo: 'horas', dia: dia(3), desde: '09:00',
        hasta: '14:00', tramo: 60, rep: true, huecos: {}, familia: null, autor: 'demo-01', fecha,
      },
    ],
  };

  const fichas = await Promise.all(grupos.map(async (id, i) => {
    const n = i + 1;
    const registros = [
      { id: 'ejemplo-' + n + '-a', n: 'Registro ' + n + 'A', r: 'p' },
      { id: 'ejemplo-' + n + '-b', n: 'Registro ' + n + 'B', r: 'h', c: i % 2 ? 'o' : 'a' },
    ];
    return [id, await cifraFicha({ m: registros }, 'demo')];
  }));

  datos.fichas = Object.fromEntries(fichas);
  await DM.escribir('acceso.json', JSON.stringify({ v: 1, demo: true }));
  await DM.escribir('datos.json', JSON.stringify(datos));
}
