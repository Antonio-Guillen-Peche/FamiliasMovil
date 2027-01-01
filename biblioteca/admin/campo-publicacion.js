export function crearCampoPublicacion({ createElement: elemento, useState }) {
  return function CampoPublicacion({ visible, publica, ocupado }) {
    const [paraFamilias, cambiarFamilias] = useState(Boolean(visible));
    const [paraWeb, cambiarWeb] = useState(publica === true && Boolean(visible));

    function cambiarVisibilidad(evento) {
      const marcada = evento.currentTarget.checked;
      cambiarFamilias(marcada);
      if (!marcada) cambiarWeb(false);
    }

    return elemento('div', null,
      elemento('label', { className: 't-check' },
        elemento('input', {
          type: 'checkbox', name: 'visible', checked: paraFamilias,
          onChange: cambiarVisibilidad, disabled: ocupado,
        }),
        'Visible para las familias'),
      elemento('label', { className: 't-check' },
        elemento('input', {
          type: 'checkbox', name: 'publica', checked: paraWeb, disabled: ocupado || !paraFamilias,
          onChange: (evento) => cambiarWeb(evento.currentTarget.checked),
          'aria-describedby': 'ayuda-publicacion-app',
        }),
        'Publicar también en la Biblioteca web'),
      elemento('small', { id: 'ayuda-publicacion-app' },
        'Al publicar en la web, cualquiera podrá abrir el enlace.'));
  };
}
