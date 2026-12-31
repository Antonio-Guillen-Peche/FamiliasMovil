import net from 'node:net';
import tls from 'node:tls';
import dgram from 'node:dgram';
import { syncBuiltinESMExports } from 'node:module';

function rechazarConexion() {
  throw new Error('Las pruebas de v3 solo usan respuestas locales o simuladas.');
}

globalThis.fetch = async () => rechazarConexion();
net.Socket.prototype.connect = rechazarConexion;
tls.connect = rechazarConexion;
dgram.createSocket = rechazarConexion;
syncBuiltinESMExports();
