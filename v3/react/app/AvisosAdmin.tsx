import { useId, useRef, useState } from 'react';
import { filtrarAvisos } from './tablon-v3.js';

export type AvisoAdmin = {
  id: string;
  titulo: string;
  texto: string;
  tipo: string;
  subtitulo: string;
  fijado: boolean;
};

const filtros = [
  ['todos', 'Todos'], ['aviso', 'Avisos'], ['encuentro', 'Encuentros'], ['fijados', 'Fijados'],
];

export function AvisosAdmin({ avisos }: { avisos: AvisoAdmin[] }) {
  const [consulta, buscar] = useState('');
  const [filtro, elegir] = useState('todos');
  const titulo = useId();
  const busqueda = useId();
  const entrada = useRef<HTMLInputElement>(null);
  const visibles: AvisoAdmin[] = filtrarAvisos(avisos, filtro, consulta);
  const categorias = avisos.some((aviso) => aviso.tipo === 'charla') ? [...filtros, ['charla', 'Charlas']] : filtros;

  return (
    <section className="avisos-v3" aria-labelledby={titulo}>
      <header className="avisos-v3-cabecera">
        <h2 className="lh" id={titulo}>Avisos publicados</h2>
        <span role="status">{visibles.length} {visibles.length === 1 ? 'resultado' : 'resultados'}</span>
      </header>
      {avisos.length ? (
        <>
          <label className="avisos-v3-etiqueta" htmlFor={busqueda}>Buscar avisos</label>
          <div className="avisos-v3-busqueda">
            <input id={busqueda} ref={entrada} type="search" value={consulta}
              placeholder="Buscar por título o contenido" onChange={(e) => buscar(e.currentTarget.value)} />
            {consulta && (
              <button type="button" aria-label="Borrar búsqueda" onClick={() => { buscar(''); entrada.current?.focus(); }}>Borrar</button>
            )}
          </div>
          <div className="avisos-v3-filtros" role="group" aria-label="Filtrar avisos">
            {categorias.map(([id, etiqueta]) => (
              <button key={id} type="button" aria-pressed={id === filtro} onClick={() => elegir(id)}>{etiqueta}</button>
            ))}
          </div>
          {visibles.length ? (
            <div className="list">
              {visibles.map((aviso) => (
                <button key={aviso.id} className="row rowb" type="button" data-a="det" data-t="aviso" data-id={aviso.id}>
                  <span className="t">{aviso.titulo}<small>{aviso.subtitulo}</small></span>
                  <span className="ch" aria-hidden="true"/>
                </button>
              ))}
            </div>
          ) : <p className="empty">Ningún aviso coincide con la búsqueda y el filtro.</p>}
        </>
      ) : <p className="empty">Todavía no hay avisos publicados.</p>}
    </section>
  );
}
