// AgroBovino - Modal de Importacion de Bovinos desde Microsoft Excel (.xlsx)
// Reglas de Codificacion NASA: PascalCase estricto, sin guiones bajos, sin tildes, espanol tecnico

import React, { useState, useRef } from 'react';
import { 
  X as IconoCerrar, 
  Upload, 
  FileSpreadsheet, 
  Download, 
  CheckCircle2, 
  AlertCircle, 
  ArrowRight, 
  RotateCcw,
  Building,
  Check
} from 'lucide-react';
import { ServicioExcel } from '../servicios/ServicioExcel.js';
import { ClienteApiRest } from '../servicios/ClienteApiRest.js';

export function ModalImportarExcel({
  AlCerrar,
  AlCompletarImportacion,
  SitiosDisponibles = [],
  SitioPredeterminadoId = 'SITIO-01',
}) {
  const EntradaArchivoRef = useRef(null);

  const [ArchivoSeleccionado, EstablecerArchivoSeleccionado] = useState(null);
  const [EstaArrastrando, EstablecerEstaArrastrando] = useState(false);
  const [CargandoArchivo, EstablecerCargandoArchivo] = useState(false);
  const [ProcesandoImportacion, EstablecerProcesandoImportacion] = useState(false);
  const [ErrorGeneral, EstablecerErrorGeneral] = useState(null);
  const [ResultadoLectura, EstablecerResultadoLectura] = useState(null);
  const [MensajeExito, EstablecerMensajeExito] = useState(null);

  // Sitio asignado a los animales importados
  const [IdSitioDestino, EstablecerIdSitioDestino] = useState(() => {
    if (SitioPredeterminadoId && SitioPredeterminadoId !== 'TODOS') {
      return SitioPredeterminadoId;
    }
    return SitiosDisponibles[0]?.IdSitio || 'SITIO-01';
  });

  const ManejarSeleccionArchivo = async (Archivo) => {
    if (!Archivo) return;
    if (!Archivo.name.match(/\.(xlsx|xls|csv)$/i)) {
      EstablecerErrorGeneral('Por favor selecciona un archivo de Microsoft Excel valido (.xlsx o .xls)');
      return;
    }

    EstablecerErrorGeneral(null);
    EstablecerMensajeExito(null);
    EstablecerArchivoSeleccionado(Archivo);
    EstablecerCargandoArchivo(true);

    try {
      const Resultado = await ServicioExcel.LeerArchivoExcel(Archivo);
      EstablecerResultadoLectura(Resultado);
    } catch (ErrorLectura) {
      console.error('Error al procesar archivo Excel:', ErrorLectura);
      EstablecerErrorGeneral(ErrorLectura.message || 'Error al leer el archivo Excel');
      EstablecerResultadoLectura(null);
    } finally {
      EstablecerCargandoArchivo(false);
    }
  };

  const ManejarSoltarArchivo = (Evento) => {
    Evento.preventDefault();
    EstablecerEstaArrastrando(false);
    if (Evento.dataTransfer?.files && Evento.dataTransfer.files.length > 0) {
      ManejarSeleccionArchivo(Evento.dataTransfer.files[0]);
    }
  };

  const ManejarDescargarPlantilla = () => {
    try {
      ServicioExcel.DescargarPlantillaExcel();
    } catch (ErrorPlantilla) {
      EstablecerErrorGeneral(ErrorPlantilla.message);
    }
  };

  const ManejarEjecutarImportacion = async () => {
    if (!ResultadoLectura || !ResultadoLectura.Bovinos || ResultadoLectura.Bovinos.length === 0) {
      EstablecerErrorGeneral('No hay registros validos listos para importar');
      return;
    }

    EstablecerProcesandoImportacion(true);
    EstablecerErrorGeneral(null);

    try {
      // Asignar el sitio seleccionado a cada bovino del lote
      const BovinosConSitio = ResultadoLectura.Bovinos.map(B => ({
        ...B,
        IdSitio: IdSitioDestino,
      }));

      // Insercion atomica en lote en SQLite nativo
      const Respuesta = await ClienteApiRest.CrearBovinosLote(BovinosConSitio, IdSitioDestino);

      EstablecerMensajeExito(Respuesta.Mensaje || `${BovinosConSitio.length} bovino(s) importados satisfactoriamente`);

      // Notificar al componente padre para recargar inventario
      if (AlCompletarImportacion) {
        setTimeout(() => {
          AlCompletarImportacion(BovinosConSitio);
        }, 1200);
      }
    } catch (ErrorLote) {
      console.error('Fallo al ejecutar importacion en base de datos:', ErrorLote);
      EstablecerErrorGeneral(ErrorLote.message || 'Error al persistir registros en base de datos');
    } finally {
      EstablecerProcesandoImportacion(false);
    }
  };

  const ManejarReiniciar = () => {
    EstablecerArchivoSeleccionado(null);
    EstablecerResultadoLectura(null);
    EstablecerErrorGeneral(null);
    EstablecerMensajeExito(null);
    if (EntradaArchivoRef.current) EntradaArchivoRef.current.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto animate-fade-in">
      <div className="bg-white w-full max-w-4xl rounded-xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col my-auto max-h-[90vh]">
        {/* Cabecera del Modal */}
        <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-emerald-600/30 text-emerald-400 border border-emerald-500/40 rounded-lg">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
                Importar Bovinos desde Microsoft Excel
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-emerald-900/60 text-emerald-300 border border-emerald-700/50">
                  .xlsx / .xls
                </span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Carga masiva atomica de ejemplares con auto-deteccion de columnas y validacion
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={AlCerrar}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            aria-label="Cerrar modal"
          >
            <IconoCerrar className="w-5 h-5" />
          </button>
        </div>

        {/* Contenido Principal */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {/* Mensajes de Alerta y Notificacion */}
          {ErrorGeneral && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-lg text-rose-800 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
              <div>
                <strong className="font-semibold">Atencion en la importacion:</strong>
                <p className="mt-0.5">{ErrorGeneral}</p>
              </div>
            </div>
          )}

          {MensajeExito && (
            <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-xs flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
              <div>
                <strong className="font-semibold">Operacion exitosa:</strong>
                <p className="mt-0.5">{MensajeExito}</p>
                <p className="text-[11px] text-emerald-700 mt-1">Cerrando ventana y actualizando el inventario...</p>
              </div>
            </div>
          )}

          {/* PASO 1: SELECCION DE ARCHIVO EXCEL (Si aun no se ha cargado) */}
          {!ResultadoLectura && !MensajeExito && (
            <div className="space-y-4">
              {/* Zona Drag & Drop */}
              <div
                onDragOver={(e) => { e.preventDefault(); EstablecerEstaArrastrando(true); }}
                onDragLeave={() => EstablecerEstaArrastrando(false)}
                onDrop={ManejarSoltarArchivo}
                onClick={() => EntradaArchivoRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
                  EstaArrastrando
                    ? 'border-emerald-600 bg-emerald-50/50'
                    : 'border-slate-300 hover:border-emerald-500 hover:bg-slate-50/60 bg-white'
                }`}
              >
                <input
                  ref={EntradaArchivoRef}
                  type="file"
                  accept=".xlsx, .xls, .csv"
                  onChange={(e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      ManejarSeleccionArchivo(e.target.files[0]);
                    }
                  }}
                  className="hidden"
                />

                <div className="flex flex-col items-center justify-center">
                  <div className="w-12 h-12 mb-3 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
                    <Upload className="w-6 h-6" />
                  </div>

                  <p className="text-sm font-bold text-slate-800">
                    {CargandoArchivo ? 'Analizando estructura del archivo...' : 'Arrastra tu archivo Excel aqui o haz clic para examinar'}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Formatos admitidos: <span className="font-mono text-slate-700">.xlsx, .xls, .csv</span>
                  </p>
                  <span className="mt-3 px-3 py-1 bg-slate-100 text-slate-700 rounded-md text-xs font-medium hover:bg-slate-200 transition-colors">
                    Examinar archivos locales
                  </span>
                </div>
              </div>

              {/* Barra de Descarga de Plantilla Modelo */}
              <div className="bg-slate-50 border border-slate-200/90 rounded-lg p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <FileSpreadsheet className="w-4 h-4 text-emerald-700 shrink-0" />
                  <div>
                    <h3 className="text-xs font-semibold text-slate-800">¿No tienes el formato preparado?</h3>
                    <p className="text-[11px] text-slate-500">
                      Descarga nuestra plantilla oficial con encabezados estructurados y filas de ejemplo.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={ManejarDescargarPlantilla}
                  className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Descargar Plantilla (.xlsx)</span>
                </button>
              </div>
            </div>
          )}

          {/* PASO 2: VISTA PREVIA Y VALIDACION DE DATOS PARSEADOS */}
          {ResultadoLectura && !MensajeExito && (
            <div className="space-y-4">
              {/* Barra de Resumen de Lectura y Selector de Finca Destino */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-slate-50 p-3.5 rounded-lg border border-slate-200">
                <div>
                  <span className="text-[11px] text-slate-500 font-medium">Archivo Analizado:</span>
                  <div className="text-xs font-bold text-slate-800 truncate" title={ArchivoSeleccionado?.name}>
                    {ArchivoSeleccionado?.name}
                  </div>
                  <span className="text-[10px] text-slate-400">
                    Hoja: {ResultadoLectura.HojaProcesada} · {(ArchivoSeleccionado?.size / 1024).toFixed(1)} KB
                  </span>
                </div>

                <div>
                  <span className="text-[11px] text-slate-500 font-medium">Registros Listos:</span>
                  <div className="text-sm font-bold font-mono text-emerald-700 tabular-nums">
                    {ResultadoLectura.TotalValidos} ejemplares
                  </div>
                  <span className="text-[10px] text-slate-500">
                    {ResultadoLectura.Errores?.length > 0 ? `${ResultadoLectura.Errores.length} fila(s) omitidas` : '100% registros validos'}
                  </span>
                </div>

                <div>
                  <label className="text-[11px] text-slate-500 font-medium block mb-1">
                    Asignar a Finca / Sitio:
                  </label>
                  <div className="flex items-center gap-1.5">
                    <Building className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <select
                      value={IdSitioDestino}
                      onChange={(e) => EstablecerIdSitioDestino(e.target.value)}
                      className="w-full py-1 px-2 text-xs bg-white border border-slate-300 rounded text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-600"
                    >
                      {SitiosDisponibles.map(S => (
                        <option key={S.IdSitio} value={S.IdSitio}>
                          {S.NombreSitio} ({S.IdSitio})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Errores de lectura si los hay */}
              {ResultadoLectura.Errores?.length > 0 && (
                <div className="p-2.5 bg-amber-50 border border-amber-200 rounded text-[11px] text-amber-800 max-h-24 overflow-y-auto">
                  <p className="font-semibold mb-1">Avisos de validacion en filas:</p>
                  <ul className="list-disc list-inside space-y-0.5">
                    {ResultadoLectura.Errores.slice(0, 5).map((Err, i) => (
                      <li key={i}>{Err}</li>
                    ))}
                    {ResultadoLectura.Errores.length > 5 && (
                      <li className="font-medium">... y {ResultadoLectura.Errores.length - 5} advertencia(s) mas.</li>
                    )}
                  </ul>
                </div>
              )}

              {/* Tabla de Vista Previa de Ejemplares a Importar */}
              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <div className="bg-slate-100/90 px-3.5 py-2 border-b border-slate-200 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700">
                    Vista Previa de Ejemplares ({ResultadoLectura.Bovinos.length})
                  </span>
                  <span className="text-[10px] text-slate-500">
                    Mostrando primeras {Math.min(15, ResultadoLectura.Bovinos.length)} filas
                  </span>
                </div>

                <div className="max-h-60 overflow-y-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 text-slate-600 border-b border-slate-200 font-semibold text-[10px] uppercase">
                        <th className="py-2 px-3">Arete</th>
                        <th className="py-2 px-3">Nombre / Apodo</th>
                        <th className="py-2 px-3">Sexo / Etapa</th>
                        <th className="py-2 px-3">Raza</th>
                        <th className="py-2 px-3">Corral</th>
                        <th className="py-2 px-3 text-right">Peso (kg)</th>
                        <th className="py-2 px-3">Estado Medico</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {ResultadoLectura.Bovinos.slice(0, 15).map((B, idx) => {
                        const EsFilaAzul = idx % 2 === 1;
                        return (
                          <tr
                            key={idx}
                            style={{ backgroundColor: EsFilaAzul ? '#b3e5fc' : '#FFFFFF' }}
                            className={`transition-colors ${EsFilaAzul ? 'hover:bg-[#9fe3fb]' : 'hover:bg-slate-50'}`}
                          >
                            <td className="py-2 px-3 font-mono font-bold text-emerald-800">{B.IdArete}</td>
                            <td className="py-2 px-3 font-medium text-slate-900">{B.NombreApodo}</td>
                            <td className="py-2 px-3 text-slate-800">
                              {B.DatosBiologicos?.Sexo} · {B.DatosBiologicos?.EtapaEtaria}
                            </td>
                            <td className="py-2 px-3 text-slate-800 font-medium">{B.ComposicionRaza?.RazaEspecifica}</td>
                            <td className="py-2 px-3 text-slate-700">{B.UbicacionCorral}</td>
                            <td className="py-2 px-3 text-right font-mono font-bold text-slate-900 tabular-nums">
                              {B.PesoActualKilogramos} kg
                            </td>
                            <td className="py-2 px-3">
                              <span className={`text-[10px] font-semibold ${
                                B.EstadoSalud?.CondicionMedica === 'Enfermo' ? 'text-rose-800' : 'text-emerald-800'
                              }`}>
                                {B.EstadoSalud?.CondicionMedica || 'Sano'}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Pie del Modal con Botones de Accion */}
        <div className="bg-slate-50 px-5 py-3 border-t border-slate-200 flex items-center justify-between shrink-0">
          <div>
            {ResultadoLectura && !MensajeExito && (
              <button
                type="button"
                onClick={ManejarReiniciar}
                disabled={ProcesandoImportacion}
                className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900 flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Elegir otro archivo</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={AlCerrar}
              disabled={ProcesandoImportacion}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors cursor-pointer"
            >
              {MensajeExito ? 'Finalizar' : 'Cancelar'}
            </button>

            {ResultadoLectura && !MensajeExito && (
              <button
                type="button"
                onClick={ManejarEjecutarImportacion}
                disabled={ProcesandoImportacion}
                className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg flex items-center gap-2 shadow-sm transition-colors cursor-pointer disabled:opacity-50"
              >
                {ProcesandoImportacion ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                    <span>Procesando e Importando...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Confirmar e Importar {ResultadoLectura.TotalValidos} Bovinos</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
