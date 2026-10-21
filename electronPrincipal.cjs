// AgroBovino - Proceso Principal de Electron (electronPrincipal.cjs)
// Reglas: PascalCase estricto, sin guiones bajos, sin tildes

const { app, BrowserWindow, ipcMain, dialog, Menu } = require('electron');
const path = require('path');
const fs = require('fs');

let VentanaPrincipal = null;

function CrearVentanaPrincipal() {
  VentanaPrincipal = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 1024,
    minHeight: 720,
    title: 'AgroBovino - Sistema de Manejo de Ganado Bovino (Electron)',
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

  // Ocultar y remover completamente la barra superior de menu nativa (Archivo, Ver)
  Menu.setApplicationMenu(null);
  VentanaPrincipal.setMenuBarVisibility(false);

  const UrlDesarrollo = process.env.URL_APLICACION || 'http://localhost:3000';

  async function CargarAplicacion(IntentosRestantes = 10) {
    try {
      await VentanaPrincipal.loadURL(UrlDesarrollo);
    } catch (ErrorCarga) {
      if (IntentosRestantes > 0) {
        setTimeout(() => CargarAplicacion(IntentosRestantes - 1), 1000);
      } else {
        const RutaArchivoLocal = path.join(__dirname, 'dist', 'index.html');
        if (fs.existsSync(RutaArchivoLocal)) {
          VentanaPrincipal.loadFile(RutaArchivoLocal);
        }
      }
    }
  }

  CargarAplicacion();

  VentanaPrincipal.once('ready-to-show', () => {
    VentanaPrincipal.show();
  });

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

app.whenReady().then(() => {
  CrearVentanaPrincipal();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      CrearVentanaPrincipal();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
