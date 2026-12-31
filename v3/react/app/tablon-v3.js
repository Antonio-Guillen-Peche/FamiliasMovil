import { parseLocal, ymd } from '../../utilidades.js';

export function desplazarDia(fecha, dias) {
  const dia = parseLocal(fecha + 'T12:00');
  dia.setDate(dia.getDate() + dias);
  return ymd(dia);
}

export function diasSemana(fecha) {
  const d = parseLocal(fecha + 'T12:00');
  const lunes = desplazarDia(fecha, -((d.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => desplazarDia(lunes, i));
}

function claveBusqueda(texto = '') {
  return texto.toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
}

export function ordenarAvisos(avisos = []) {
  return (avisos || []).slice().sort((a, b) => Number(Boolean(b.fijado)) - Number(Boolean(a.fijado)) || b.fecha - a.fecha);
}

export function filtrarAvisos(avisos, filtro, consulta) {
  const clave = claveBusqueda(consulta);
  return avisos.filter((aviso) => {
    const tipo = aviso.tipo || 'aviso';
    const coincide = filtro === 'todos' || filtro === tipo || (filtro === 'fijados' && aviso.fijado);
    return coincide && claveBusqueda([aviso.titulo, aviso.texto].join(' ')).includes(clave);
  });
}

export function proximoEncuentro(avisos = [], desde) {
  return (avisos || []).reduce((proximo, aviso) => {
    if (aviso.tipo !== 'encuentro' || !aviso.cuando) return proximo;
    const limite = aviso.cuando.includes('T') ? desde : desde.slice(0, 10);
    if (aviso.cuando < limite) return proximo;
    return !proximo || aviso.cuando < proximo.cuando ? aviso : proximo;
  }, null);
}
