const ordenEspanol = new Intl.Collator('es', { sensitivity: 'base', numeric: true });
const nuevo = 'nuevo';
const prefijoTema = 'tema:';

export function temasDelCatalogo(obras, normalizar) {
  const temas = new Map();
  for (const obra of obras) {
    if (typeof obra?.tema !== 'string') continue;
    const nombre = obra.tema.trim().replace(/\s+/g, ' ');
    if (!nombre) continue;

    const clave = normalizar(nombre);
    if (!temas.has(clave)) temas.set(clave, nombre);
  }
  return [...temas.values()].sort(ordenEspanol.compare);
}

export function crearCampoTema({ createElement: elemento, useState }, normalizar) {
  return function CampoTema({ temas, inicial, automatico, ocupado }) {
    const [tema, cambiarTema] = useState(inicial);
    const [esNuevo, cambiarModo] = useState(false);
    const clave = normalizar(tema);
    const guardado = temas.find((nombre) => normalizar(nombre) === clave);
    const escribir = esNuevo || Boolean(tema.trim() && !guardado);
    const seleccionado = escribir ? nuevo : guardado ? prefijoTema + guardado : '';

    function elegir(evento) {
      const opcion = evento.currentTarget.value;
      cambiarModo(opcion === nuevo);
      cambiarTema(opcion.startsWith(prefijoTema) ? opcion.slice(prefijoTema.length) : '');
    }

    return elemento('div', { className: 'b-campo-tema' },
      elemento('label', null, 'Tema',
        elemento('select', { value: seleccionado, onChange: elegir, disabled: ocupado },
          elemento('option', { value: '' }, 'Automático · ' + automatico),
          temas.length > 0 && elemento('optgroup', { label: 'Temas guardados' },
            temas.map((nombre) => elemento('option', { key: nombre, value: prefijoTema + nombre }, nombre))),
          elemento('option', { value: nuevo }, 'Nuevo tema…'))),
      escribir
        ? elemento('label', null, 'Nombre del tema',
          elemento('input', {
            type: 'text',
            name: 'tema',
            maxLength: 60,
            required: true,
            pattern: '.*\\S.*',
            value: tema,
            onChange: (evento) => {
              cambiarModo(true);
              cambiarTema(evento.currentTarget.value);
            },
            disabled: ocupado,
          }))
        : elemento('input', { type: 'hidden', name: 'tema', value: tema }));
  };
}
