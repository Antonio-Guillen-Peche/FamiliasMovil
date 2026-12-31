# Familias y Administración v3

Versión de pruebas 3.0.0-beta.2, basada en FamiliasMovil 2.9.1 (`831e3d1c3578a5f21845185ff7e15d2ca61073c7`).

La carpeta `dist` contiene ambas entradas. Desde un servidor estático con raíz en esa carpeta, abre `/` para Familias o `/admin.html` para Administración. Las dos usan la base de datos de Familias y las cuentas del grupo. Firestore avisa del cambio y la aplicación recarga la versión que puede ver la cuenta activa. Si hay un formulario abierto, el cambio se aplica al cerrarlo. Las sesiones de la v3 se guardan por separado para cada aplicación.

Añade `?demo` a cada dirección para hacer pruebas con datos ficticios. Puedes crear avisos en Administración y verlos aparecer en Familias en el mismo navegador. En este modo los avisos se guardan en el dispositivo.

Para recompilar desde esta carpeta:

```sh
npm --prefix react ci
npm --prefix react run test:interfaz
node preparar-pruebas.mjs
```

La batería local cubre ambas entradas, la agenda semanal, los avisos, charlas, transporte, los desplegables y el mantenimiento de borradores. Las pruebas heredadas de acceso al servicio anterior necesitan un simulador del servicio actual.
