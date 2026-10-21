// AgroBovino - Puente de Integracion con Electron (JavaScript)
// Reglas: PascalCase estricto, sin guiones bajos, sin tildes

export class PuenteElectron {
  static EsEntornoElectron() {
    return Boolean(typeof window !== 'undefined' && window.ElectronApi && window.ElectronApi.EsElectron);
  }

  static Minimizar() {
    if (this.EsEntornoElectron()) {
      window.ElectronApi.MinimizarVentana();
    }
  }

  static Maximizar() {
    if (this.EsEntornoElectron()) {
      window.ElectronApi.MaximizarVentana();
    }
  }

  static Cerrar() {
    if (this.EsEntornoElectron()) {
      window.ElectronApi.CerrarVentana();
    }
  }

  static async GuardarRespaldo(NombreArchivo, ContenidoString) {
    if (this.EsEntornoElectron()) {
      return await window.ElectronApi.GuardarArchivoLocal(NombreArchivo, ContenidoString);
    }
    // Contingencia estandar para navegador
    const BlobDatos = new Blob([ContenidoString], { type: 'application/json' });
    const EnlaceDescarga = document.createElement('a');
    EnlaceDescarga.href = URL.createObjectURL(BlobDatos);
    EnlaceDescarga.download = NombreArchivo;
    EnlaceDescarga.click();
    return { Exito: true };
  }

  static async LeerArchivo() {
    if (this.EsEntornoElectron()) {
      return await window.ElectronApi.LeerArchivoLocal();
    }
    return { Exito: false, Mensaje: 'Operacion solo disponible en aplicacion de escritorio' };
  }
}
