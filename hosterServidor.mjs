// AgroBovino - Lanzador del Servidor Web Multiusuario (hosterServidor.mjs)
// Reglas: PascalCase estricto, sin guiones bajos, sin tildes, espanol tecnico

import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { spawn, execSync } from 'child_process';
import http from 'http';

const FilenameActual = fileURLToPath(import.meta.url);
const DirectorioActual = path.dirname(FilenameActual);
const PuertoHoster = 8000;

process.env.PUERTO = String(PuertoHoster);
process.env.PORT = String(PuertoHoster);
process.env.NODE_ENV = 'production';

// 1. Deteccion de interfaces de red (Radmin VPN, LAN y Localhost)
function DetectarInterfaces() {
  const Interfaces = os.networkInterfaces();
  const Resultado = {
    RadminVpn: [],
    RedLocal: [],
    Localhost: `http://localhost:${PuertoHoster}`
  };

  for (const [Nombre, Lista] of Object.entries(Interfaces)) {
    if (!Lista) continue;
    for (const Info of Lista) {
      if (Info.family === 'IPv4' || Info.family === 4) {
        if (Info.internal) continue;
        const Ip = Info.address;
        const NombreLower = Nombre.toLowerCase();

        if (Ip.startsWith('26.') || NombreLower.includes('radmin') || NombreLower.includes('famatech')) {
          Resultado.RadminVpn.push({ Nombre, Ip, Url: `http://${Ip}:${PuertoHoster}` });
        } else if (Ip.startsWith('192.168.') || Ip.startsWith('10.') || Ip.startsWith('172.')) {
          Resultado.RedLocal.push({ Nombre, Ip, Url: `http://${Ip}:${PuertoHoster}` });
        }
      }
    }
  }
  return Resultado;
}

// 2. Limpieza preventiva de puerto 8000 si hubiera un proceso colgado
try {
  if (process.platform === 'win32') {
    const SalidaNetstat = execSync(`netstat -aon | findstr :${PuertoHoster} | findstr LISTENING`, { encoding: 'utf-8', stdio: ['pipe', 'pipe', 'ignore'] });
    const Lineas = SalidaNetstat.trim().split('\n');
    for (const Linea of Lineas) {
      const Partes = Linea.trim().split(/\s+/);
      const Pid = Partes[Partes.length - 1];
      if (Pid && Number(Pid) > 0) {
        try { execSync(`taskkill /f /pid ${Pid}`, { stdio: 'ignore' }); } catch {}
      }
    }
  }
} catch {}

const Red = DetectarInterfaces();

console.clear();
console.log('\x1b[32m%s\x1b[0m', '==============================================================================');
console.log('\x1b[1m\x1b[32m%s\x1b[0m', '   AGROBOVINO - SERVIDOR WEB PARA ALOJAMIENTO MULTIUSUARIO (PUERTO 8000)');
console.log('\x1b[32m%s\x1b[0m', '==============================================================================');
console.log('');
console.log('\x1b[36m[+] ENLACES DE ACCESO PARA USUARIOS:\x1b[0m');
console.log('');

if (Red.RadminVpn.length > 0) {
  for (const Radmin of Red.RadminVpn) {
    console.log('\x1b[1m\x1b[32m  >>> ENLACE RADMIN VPN (RECOMENDADO):\x1b[0m');
    console.log(`      \x1b[1m\x1b[33m${Radmin.Url}\x1b[0m  (IP: ${Radmin.Ip})`);
    console.log('      Comparta este enlace con cualquier dispositivo en su red Radmin VPN.');
    console.log('');
  }
} else {
  console.log('\x1b[33m  [!] Radmin VPN no detectado.\x1b[0m');
  console.log('      Si utiliza Radmin VPN, inicie el programa para generar su IP 26.x.x.x.');
  console.log('');
}

if (Red.RedLocal.length > 0) {
  for (const Lan of Red.RedLocal) {
    console.log(`\x1b[34m  [*] Red Local / Wi-Fi (${Lan.Nombre}):\x1b[0m`);
    console.log(`      \x1b[37m${Lan.Url}\x1b[0m`);
  }
  console.log('');
}

console.log(`\x1b[35m  [*] Acceso Local en este equipo:\x1b[0m`);
console.log(`      ${Red.Localhost}`);
console.log('');
console.log('\x1b[32m%s\x1b[0m', '------------------------------------------------------------------------------');
console.log('  * Los usuarios que no tengan la app de escritorio pueden ingresar desde');
console.log('    su navegador web (PC, Android, iPhone, iPad, Mac) a estos enlaces.');
console.log('  * Cada usuario mantendra su sesion independiente.');
console.log('  * Puede monitorear usuarios conectados desde: Configuracion -> Servidor Web.');
console.log('\x1b[32m%s\x1b[0m', '------------------------------------------------------------------------------');
console.log('\x1b[90mPresione Ctrl+C en esta ventana para apagar el servidor web.\x1b[0m\n');

// 3. Iniciar el servidor
const RutaServidorMjs = path.join(DirectorioActual, 'dist-server', 'server.mjs');
const ProcesoServidor = spawn('node', [RutaServidorMjs], {
  cwd: DirectorioActual,
  env: { ...process.env, PUERTO: String(PuertoHoster), PORT: String(PuertoHoster), NODE_ENV: 'production' },
  stdio: 'inherit'
});

// 4. Abrir automaticamente el navegador tras 1.5 segundos
setTimeout(() => {
  const ComandoAbrir = process.platform === 'win32' ? 'start' : 'open';
  try {
    const UrlAbrir = Red.RadminVpn.length > 0 ? Red.RadminVpn[0].Url : Red.Localhost;
    execSync(`${ComandoAbrir} ${UrlAbrir}`, { stdio: 'ignore' });
  } catch {}
}, 1500);

const ApagadoLimpio = () => {
  console.log('\n[INFO] Apagando servidor web AgroBovino...');
  try {
    if (process.platform === 'win32') {
      execSync(`taskkill /pid ${ProcesoServidor.pid} /t /f`, { stdio: 'ignore' });
    } else {
      ProcesoServidor.kill('SIGTERM');
    }
  } catch {}
  process.exit(0);
};

process.on('SIGINT', ApagadoLimpio);
process.on('SIGTERM', ApagadoLimpio);
