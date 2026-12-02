// AgroBovino - Proceso Principal de Electron Optimizado (electronPrincipal.cjs)
// Reglas: PascalCase estricto, sin guiones bajos, sin tildes

const { app, BrowserWindow, ipcMain, dialog, Menu } = require('electron');
const path = require('path');
const fs = require('fs');
const http = require('http');
const { spawn, execSync } = require('child_process');

let VentanaPrincipal = null;
let ProcesoServidorNode = null;
let ProcesoServidorPython = null;

// HTML splash ultraliviano para respuesta visual instantanea (<200ms)
const SplashHtml = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: #0f172a;
      color: #f8fafc;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      user-select: none;
      overflow: hidden;
    }
    .caja {
      text-align: center;
      padding: 30px;
    }
    .titulo {
      font-size: 30px;
      font-weight: 700;
      letter-spacing: -0.5px;
      color: #22c55e;
      margin-bottom: 8px;
    }
    .subtitulo {
      font-size: 14px;
      color: #94a3b8;
      margin-bottom: 28px;
    }
    .barra {
      width: 260px;
      height: 4px;
      background: #1e293b;
      border-radius: 9999px;
      overflow: hidden;
      position: relative;
      margin: 0 auto;
    }
    .progreso {
      width: 45%;
      height: 100%;
      background: linear-gradient(90deg, #10b981, #22c55e);
      border-radius: 9999px;
      position: absolute;
      animation: animarProgreso 1.2s infinite ease-in-out;
    }
    @keyframes animarProgreso {
      0% { left: -45%; }
      50% { left: 45%; }
      100% { left: 100%; }
    }
  </style>
</head>
<body>
  <div class="caja">
    <div class="titulo">AgroBovino</div>
    <div class="subtitulo">Iniciando sistema ganadero de alta precision...</div>
    <div class="barra"><div class="progreso"></div></div>
  </div>
</body>
</html>`;

function VerificarPuerto(Puerto) {
  return new Promise((resolve) => {
    const Peticion = http.get(`http://127.0.0.1:${Puerto}/api/v1/sitios`, { timeout: 350 }, (Respuesta) => {
      resolve(true);
    });
    Peticion.on('error', () => resolve(false));
    Peticion.on('timeout', () => {
      Peticion.destroy();
      resolve(false);
    });
  });
}

function IniciarServidoresSegundoPlano() {
  const DirectorioRaiz = __dirname;
  const RutaMjsServidor = path.join(DirectorioRaiz, 'dist-server', 'server.mjs');
  const RutaTsServidor = path.join(DirectorioRaiz, 'server.ts');
  const DirectorioBackend = path.join(DirectorioRaiz, 'backend');

  // 1. Iniciar Servidor Node (priorizar bundle rapido precompilado dist-server/server.mjs)
  VerificarPuerto(3000).then((YaEjecutandose) => {
    if (!YaEjecutandose) {
      if (fs.existsSync(RutaMjsServidor)) {
        ProcesoServidorNode = spawn('node', [RutaMjsServidor], {
          cwd: DirectorioRaiz,
          env: { ...process.env, NODE_ENV: 'production' },
          stdio: 'ignore',
          windowsHide: true
        });
      } else if (fs.existsSync(RutaTsServidor)) {
        const ComandoTsx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
        ProcesoServidorNode = spawn(ComandoTsx, ['tsx', 'server.ts'], {
          cwd: DirectorioRaiz,
          stdio: 'ignore',
          windowsHide: true
        });
      }
    }
  });

  // 2. Iniciar Servidor Python opcional si existe y no esta escuchando el puerto 8000
  if (fs.existsSync(DirectorioBackend)) {
    VerificarPuerto(8000).then((PythonEjecutandose) => {
      if (!PythonEjecutandose) {
        try {
          ProcesoServidorPython = spawn('python', ['-m', 'uvicorn', 'Servidor:Aplicacion', '--host', '127.0.0.1', '--port', '8000'], {
            cwd: DirectorioBackend,
            stdio: 'ignore',
            windowsHide: true
          });
        } catch {}
      }
    });
  }
}

function DetenerServidoresSegundoPlano() {
  if (ProcesoServidorNode) {
    try {
      if (process.platform === 'win32') {
        execSync(`taskkill /pid ${ProcesoServidorNode.pid} /t /f`, { stdio: 'ignore' });
      } else {
        ProcesoServidorNode.kill('SIGTERM');
      }
    } catch {}
    ProcesoServidorNode = null;
  }
  if (ProcesoServidorPython) {
    try {
      if (process.platform === 'win32') {
        execSync(`taskkill /pid ${ProcesoServidorPython.pid} /t /f`, { stdio: 'ignore' });
      } else {
        ProcesoServidorPython.kill('SIGTERM');
      }
    } catch {}
    ProcesoServidorPython = null;
  }
}

function CrearVentanaPrincipal() {
  VentanaPrincipal = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 1024,
    minHeight: 720,
    title: 'AgroBovino - Sistema de Manejo de Ganado Bovino',
    icon: path.join(__dirname, 'AgroBovino.ico'),
    backgroundColor: '#0f172a',
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true
    }
  });

  Menu.setApplicationMenu(null);
  VentanaPrincipal.setMenuBarVisibility(false);

  // Carga inmediata del Splash para retroalimentacion instantanea al usuario
  VentanaPrincipal.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(SplashHtml)}`);
  VentanaPrincipal.once('ready-to-show', () => {
    VentanaPrincipal.show();
  });

  const UrlDesarrollo = process.env.URL_APLICACION || 'http://localhost:3000';

  async function ConectarConServidor(MaxIntentos = 60) {
    for (let Intento = 0; Intento < MaxIntentos; Intento++) {
      if (!VentanaPrincipal || VentanaPrincipal.isDestroyed()) return;
      const Listo = await VerificarPuerto(3000);
      if (Listo) {
        try {
          await VentanaPrincipal.loadURL(UrlDesarrollo);
          return;
        } catch {}
      }
      await new Promise((Resolucion) => setTimeout(Resolucion, 120));
    }

    // Si el servidor HTTP no respondio tras ~7 segundos, cargar la compilacion local estatica
    const RutaArchivoLocal = path.join(__dirname, 'dist', 'index.html');
    if (fs.existsSync(RutaArchivoLocal) && VentanaPrincipal && !VentanaPrincipal.isDestroyed()) {
      VentanaPrincipal.loadFile(RutaArchivoLocal);
    }
  }

  ConectarConServidor();

  VentanaPrincipal.on('closed', () => {
    VentanaPrincipal = null;
  });
}

// ----------------- CONTROLADORES IPC -----------------

ipcMain.on('MinimizarVentana', () => {
  if (VentanaPrincipal) VentanaPrincipal.minimize();
});

ipcMain.on('MaximizarVentana', () => {
  if (VentanaPrincipal) {
    if (VentanaPrincipal.isMaximized()) {
      VentanaPrincipal.unmaximize();
    } else {
      VentanaPrincipal.maximize();
    }
  }
});

ipcMain.on('CerrarVentana', () => {
  if (VentanaPrincipal) VentanaPrincipal.close();
});

ipcMain.handle('GuardarArchivoLocal', async (Evento, { NombreArchivo, Contenido }) => {
  const Resultado = await dialog.showSaveDialog(VentanaPrincipal, {
    title: 'Guardar Respaldo AgroBovino',
    defaultPath: NombreArchivo || 'RespaldoAgroBovino.json',
    filters: [{ name: 'Archivos JSON', extensions: ['json'] }]
  });

  if (!Resultado.canceled && Resultado.filePath) {
    fs.writeFileSync(Resultado.filePath, Contenido, 'utf-8');
    return { Exito: true, Ruta: Resultado.filePath };
  }
  return { Exito: false };
});

ipcMain.handle('LeerArchivoLocal', async () => {
  const Resultado = await dialog.showOpenDialog(VentanaPrincipal, {
    title: 'Seleccionar Archivo de Referencia',
    filters: [{ name: 'Archivos de Datos', extensions: ['json', 'csv', 'txt'] }],
    properties: ['openFile']
  });

  if (!Resultado.canceled && Resultado.filePaths.length > 0) {
    const Contenido = fs.readFileSync(Resultado.filePaths[0], 'utf-8');
    return { Exito: true, Contenido, Ruta: Resultado.filePaths[0] };
  }
  return { Exito: false };
});

// ----------------- CICLO DE VIDA DE LA APLICACION -----------------

app.whenReady().then(() => {
  IniciarServidoresSegundoPlano();
  CrearVentanaPrincipal();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      CrearVentanaPrincipal();
    }
  });
});

app.on('before-quit', () => {
  DetenerServidoresSegundoPlano();
});

app.on('window-all-closed', () => {
  DetenerServidoresSegundoPlano();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
