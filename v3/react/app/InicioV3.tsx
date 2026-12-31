import { useState } from 'react';
import { AvisosAdmin, type AvisoAdmin } from './AvisosAdmin';
import { Hoja } from './Hoja';
import { Icono } from './plantillas';
import { diasSemana, desplazarDia } from './tablon-v3.js';
import { IC } from '../../iconos.js';
import { fechaLarga, parseLocal } from '../../utilidades.js';

type Actividad = {
  id: string;
  hora: string;
  titulo: string;
  detalle: string;
  accion: string;
  tipo?: string;
  dia: string;
};

export type AgendaInicio = {
  hoy: string;
  eventos: Record<string, Actividad[]>;
  trayectos: (dia: string) => Actividad[];
  avisos: number;
};

export type EncuentroInicio = { id: string; titulo: string; fecha: string; lugar: string; pendiente: boolean };

type Pendiente = {
  id: string;
  titulo: string;
  detalle: string;
  fecha: string;
  etiqueta: string;
  accion: string;
  valor?: string;
  tipo: string;
};

export type ResumenAdmin = {
  pendientes: Pendiente[];
  prox: { id: string; dia: string; titulo: string; detalle: string } | null;
};

const diaBreve = new Intl.DateTimeFormat('es-ES', { weekday: 'short' });
const diaLargo = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
const diaDelMes = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric' });
const mes = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' });
const inicial = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const fecha = (s: string) => parseLocal(s + 'T12:00')!;

function Flecha({ hacia = 'derecha' }: { hacia?: 'izquierda' | 'derecha' }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={hacia === 'izquierda' ? 'm15 6-6 6 6 6' : 'm9 6 6 6-6 6'} />
  </svg>;
}

export function InicioFamilias({ agenda, encuentro, elegida, elegir }: {
  agenda: AgendaInicio;
  encuentro: EncuentroInicio | null;
  elegida: string | null;
  elegir: (dia: string) => void;
}) {
  const dia = elegida || agenda.hoy;
  const semana = diasSemana(dia);
  const trayectos = new Map(semana.map((fecha) => [fecha, agenda.trayectos(fecha)]));
  const actividades = (fecha: string) => [...(agenda.eventos[fecha] || []), ...(trayectos.get(fecha) || [])];
  const lista = actividades(dia).sort((a, b) => (a.hora || '99:99').localeCompare(b.hora || '99:99'));

  function verAvisos() {
    const destino = document.getElementById('avisos-inicio-v3');
    destino?.scrollIntoView({ block: 'start' });
    destino?.focus({ preventScroll: true });
  }

  return <section className="inicio-v3 inicio-familias-v3" aria-labelledby="semana-titulo">
    <h1 id="semana-titulo">Mi semana</h1>
    <div className="inicio-v3-mes">
      <p>{inicial(mes.format(fecha(dia)))}</p>
      <div className="inicio-v3-flechas">
        <button type="button" aria-label="Semana anterior" onClick={() => elegir(desplazarDia(dia, -7))}><Flecha hacia="izquierda" /></button>
        <button type="button" aria-label="Semana siguiente" onClick={() => elegir(desplazarDia(dia, 7))}><Flecha /></button>
      </div>
    </div>
    <div className="inicio-v3-dias" role="group" aria-label="Días de la semana">
      {semana.map((key) => {
        const f = fecha(key);
        const hay = actividades(key).length > 0;
        return <button type="button" key={key} aria-pressed={dia === key} aria-current={key === agenda.hoy ? 'date' : undefined}
          aria-label={inicial(diaLargo.format(f)) + (hay ? ', con actividades' : '')} onClick={() => elegir(key)}>
          <span>{diaBreve.format(f).replace('.', '')}</span><b>{f.getDate()}</b><i className={hay ? 'actividad' : ''} aria-hidden="true" />
        </button>;
      })}
    </div>
    {encuentro && <article className="inicio-v3-confirmar">
      <p>{encuentro.pendiente ? 'Pendiente de confirmar' : 'Próximo encuentro'}</p>
      <h2>{encuentro.titulo}</h2>
      <p>{[encuentro.fecha, encuentro.lugar].filter(Boolean).join(' · ')}</p>
      <button className="inicio-v3-accion" type="button" data-a="det" data-t="aviso" data-id={encuentro.id}>
        {encuentro.pendiente ? 'Confirmar asistencia' : 'Ver encuentro'}<Flecha />
      </button>
    </article>}
    <section className="inicio-v3-cronologia" aria-labelledby="inicio-v3-fecha">
      <header className="inicio-v3-rotulo">
        <h2 id="inicio-v3-fecha" aria-live="polite">{inicial(diaDelMes.format(fecha(dia)))}</h2>
        <span>{lista.length} {lista.length === 1 ? 'actividad' : 'actividades'}</span>
      </header>
      {lista.length ? <ol>{lista.map((evento, i) =>
        <li key={evento.id + '-' + i}>
          <button type="button" className={'inicio-v3-cita' + (evento.accion === 'dia' ? ' ag' : '')}
            data-a={evento.accion} data-t={evento.tipo} data-id={evento.id}
            data-d={evento.dia} data-v={evento.accion === 'dia' ? evento.dia : undefined}>
            <span className="inicio-v3-hora">{evento.hora || 'Todo el día'}</span>
            <span className="inicio-v3-punto" aria-hidden="true" />
            <span className="inicio-v3-cita-texto"><b>{evento.titulo}</b>{evento.detalle && <small>{evento.detalle}</small>}</span>
            <Flecha />
          </button>
        </li>)}</ol> : <p className="inicio-v3-vacio">No hay actividades previstas.</p>}
    </section>
    <button className="inicio-v3-atajo" type="button" aria-controls="avisos-inicio-v3" onClick={verAvisos}>
      <span className="inicio-v3-icono"><Icono svg={IC.campana} /></span>
      <span><b>Avisos del grupo</b><small>{agenda.avisos} {agenda.avisos === 1 ? 'aviso' : 'avisos'}</small></span><Flecha />
    </button>
    <button className="inicio-v3-mensual" type="button" data-a="det" data-t="agenda">Abrir el calendario mensual</button>
  </section>;
}

type VistaAdmin = 'pendientes' | 'avisos';
export function InicioAdministracion({ resumen, avisos, vista, elegir }: {
  resumen: ResumenAdmin;
  avisos: AvisoAdmin[];
  vista: VistaAdmin;
  elegir: (vista: VistaAdmin) => void;
}) {
  const [crear, mostrarCrear] = useState(false);
  const [todas, verTodas] = useState(false);
  const { pendientes, prox } = resumen;
  const lista = todas ? pendientes : pendientes.slice(0, 3);
  return <section className="inicio-v3 inicio-admin-v3" aria-labelledby="panel-v3-titulo">
    <h1 id="panel-v3-titulo">Panel del grupo</h1>
    <p className="inicio-v3-fecha-panel">{fechaLarga()}</p>
    <div className="inicio-v3-segmento" role="group" aria-label="Contenido del panel">
      <button type="button" aria-pressed={vista === 'pendientes'} onClick={() => elegir('pendientes')}>
        Pendientes <span>{pendientes.length}</span>
      </button>
      <button type="button" aria-pressed={vista === 'avisos'} onClick={() => elegir('avisos')}>Avisos</button>
    </div>
    <div hidden={vista !== 'pendientes'}>
      {lista.length ? <ul className="inicio-v3-pendientes">
        {lista.map((p) => <li key={p.tipo + p.id + p.fecha}>
          <button type="button" data-a={p.accion} data-t={p.tipo} data-id={p.id} data-v={p.valor}>
            <span className="inicio-v3-icono"><Icono svg={p.tipo === 'charla' ? IC.charla : p.tipo === 'enc' ? IC.enc : IC.cal} /></span>
            <span><b>{p.titulo}</b><small>{p.detalle}</small><span className="inicio-v3-pendiente-accion">{p.etiqueta}</span></span>
            <Flecha />
          </button>
        </li>)}
      </ul> : <p className="inicio-v3-vacio">Todo al día. No hay tareas pendientes.</p>}
      {pendientes.length > 3 && <button className="inicio-v3-mensual" type="button" aria-expanded={todas} onClick={() => verTodas(!todas)}>
        {todas ? 'Ver menos' : 'Ver las ' + (pendientes.length - 3) + ' restantes'}
      </button>}
      {prox && <button className="inicio-v3-atajo inicio-v3-proxima" type="button" data-a="det" data-t="charla" data-id={prox.id} data-d={prox.dia}>
        <span className="inicio-v3-icono"><Icono svg={IC.cal} /></span>
        <span><b>Próxima charla</b><small>{[prox.detalle, prox.titulo].filter(Boolean).join(' · ')}</small></span><Flecha />
      </button>}
    </div>
    <div hidden={vista !== 'avisos'}><AvisosAdmin avisos={avisos} /></div>
    <button className="inicio-v3-crear" type="button" aria-haspopup="dialog" onClick={() => mostrarCrear(true)}>
      <Icono svg={IC.mas} />Crear
    </button>
    <p className="inicio-v3-crear-nota">Aviso, charla o familia</p>
    {crear && <Hoja id="crear-v3" clase="hoja crear-v3-hoja" titulo="Crear" cerrar={() => mostrarCrear(false)}>
      <div className="lista-crear-v3">
        <button type="button" data-a="form" data-v="aviso"><Icono svg={IC.mas} />Nuevo aviso<Flecha /></button>
        <button type="button" data-a="form" data-v="charla"><Icono svg={IC.charla} />Nueva charla<Flecha /></button>
        <button type="button" data-a="nueva-familia"><Icono svg={IC.fams} />Nueva familia<Flecha /></button>
      </div>
    </Hoja>}
  </section>;
}
