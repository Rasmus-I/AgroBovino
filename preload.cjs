// AgroBovino - Script Preload para Electron
// Reglas: PascalCase estricto, sin guiones bajos, sin tildes

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('ElectronApi', {
  EsElectron: true,
  Plataforma: process.platform,
  MinimizarVentana: () => ipcRenderer.send('MinimizarVentana'),
  MaximizarVentana: () => ipcRenderer.send('MaximizarVentana'),
  CerrarVentana: () => ipcRenderer.send('CerrarVentana'),
  GuardarArchivoLocal: (NombreArchivo, Contenido) => ipcRenderer.invoke('GuardarArchivoLocal', { NombreArchivo, Contenido }),
  LeerArchivoLocal: () => ipcRenderer.invoke('LeerArchivoLocal')
});
