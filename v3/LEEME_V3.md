# Familias y Administración v3

Versión de pruebas 3.0.0-beta.1, basada en el código de FamiliasMovil 2.9.1 (`831e3d1c3578a5f21845185ff7e15d2ca61073c7`).

La carpeta `dist` contiene ambas entradas. Desde un servidor estático con raíz en esa carpeta, abre `/` para Familias o `/admin.html` para Administración. Puedes crear avisos en Administración y consultarlos desde Familias en el mismo navegador. Son datos ficticios guardados en el dispositivo.

Para recompilar desde esta carpeta:

```sh
npm --prefix react ci
npm --prefix react run test:interfaz
node preparar-pruebas.mjs
```

La batería local cubre ambas entradas, la presentación del próximo encuentro, los avisos, agenda, charlas, transporte, los desplegables y el mantenimiento de borradores. La aplicación de pruebas limita sus conexiones a su propio origen.

Antes de validar la v3 quedan por comprobar el teclado y el aspecto en un iPhone físico y el acceso con un servidor de pruebas. Las pruebas heredadas de acceso que esperan el servicio anterior necesitan un simulador del servicio actual.
