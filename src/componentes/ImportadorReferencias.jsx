// AgroBovino - Administracion, Respaldo e Integracion Supabase Database
// Reglas de Codificacion NASA: PascalCase estricto, sin guiones bajos, sin tildes, espanol tecnico

import React, { useState, useEffect } from 'react';
import { FileText, Upload, Check, AlertCircle, Copy, Terminal, Database, Cloud, RefreshCw, CheckCircle2, FileSpreadsheet, Download } from 'lucide-react';
import { PuenteElectron } from '../servicios/PuenteElectron.js';
import { ClienteApiRest } from '../servicios/ClienteApiRest.js';
import { ServicioExcel } from '../servicios/ServicioExcel.js';
import { ModalImportarExcel } from './ModalImportarExcel.jsx';

export function ImportadorReferencias({ AlCargarBovinosNuevos, Bovinos = [], SitiosDisponibles = [] }) {
  const [TextoPegado, EstablecerTextoPegado] = useState('');
  const [MensajeEstado, EstablecerMensajeEstado] = useState(null);
  const [EsError, EstablecerEsError] = useState(false);
  const [MostrarModalExcel, EstablecerMostrarModalExcel] = useState(false);
  const [ExportandoExcel, EstablecerExportandoExcel] = useState(false);
  const EsElectron = PuenteElectron.EsEntornoElectron();

  // Estados de Integracion con Supabase
  const [UrlSupabase, EstablecerUrlSupabase] = useState('');
  const [ClaveSupabase, EstablecerClaveSupabase] = useState('');
  const [EstadoSupabase, EstablecerEstadoSupabase] = useState(null); // { Conectado: boolean, Mensaje: string }
  const [ProbandoSupabase, EstablecerProbandoSupabase] = useState(false);
  const [SincronizandoSupabase, EstablecerSincronizandoSupabase] = useState(false);
  const [CopiadoDdl, EstablecerCopiadoDdl] = useState(false);

  useEffect(() => {
    const ConfigGuardada = ClienteApiRest.ObtenerConfiguracionSupabase();
    if (ConfigGuardada?.UrlSupabase) EstablecerUrlSupabase(ConfigGuardada.UrlSupabase);
    if (ConfigGuardada?.ClaveSupabase) EstablecerClaveSupabase(ConfigGuardada.ClaveSupabase);
  }, []);

  const ManejarProbarSupabase = async () => {
    if (!UrlSupabase.trim() || !ClaveSupabase.trim()) {
      EstablecerEstadoSupabase({
        Conectado: false,
        Mensaje: 'Debe ingresar la URL del proyecto y la Anon Key de Supabase',
      });
      return;
    }

    EstablecerProbandoSupabase(true);
    EstablecerEstadoSupabase(null);

    try {
      ClienteApiRest.GuardarConfiguracionSupabase({
        UrlSupabase: UrlSupabase.trim(),
        ClaveSupabase: ClaveSupabase.trim(),
      });

      const Resultado = await ClienteApiRest.ProbarConexionSupabase(UrlSupabase.trim(), ClaveSupabase.trim());
      EstablecerEstadoSupabase(Resultado);
    } catch (ErrorPrueba) {
      EstablecerEstadoSupabase({
        Conectado: false,
        Mensaje: ErrorPrueba.message || 'Error al conectar con Supabase',
      });
    } finally {
      EstablecerProbandoSupabase(false);
    }
  };

  const ManejarSincronizarSupabase = async () => {
    if (!UrlSupabase.trim() || !ClaveSupabase.trim()) {
      EstablecerEstadoSupabase({
        Conectado: false,
        Mensaje: 'Configure la URL y la clave de Supabase antes de sincronizar',
      });
      return;
    }

    EstablecerSincronizandoSupabase(true);
    try {
      const Resultado = await ClienteApiRest.SincronizarConSupabase(UrlSupabase.trim(), ClaveSupabase.trim());
      EstablecerEstadoSupabase({
        Conectado: true,
        Mensaje: Resultado.Mensaje || 'Sincronizacion completada con Supabase',
      });
    } catch (ErrorSync) {
      EstablecerEstadoSupabase({
        Conectado: false,
        Mensaje: ErrorSync.message || 'Error durante la sincronizacion',
      });
    } finally {
      EstablecerSincronizandoSupabase(false);
    }
  };

  const ManejarCopiarDdlSupabase = () => {
    const EsquemaSql = `-- AgroBovino - Esquema DDL para Supabase (PostgreSQL)
CREATE TABLE IF NOT EXISTS Sitios (
    IdSitio VARCHAR(64) PRIMARY KEY,
    NombreSitio VARCHAR(128) NOT NULL,
    UbicacionGeografica VARCHAR(256),
    SuperficieHectareas NUMERIC(8,2) DEFAULT 0.00,
    FechaCreacion TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS Usuarios (
    IdUsuario VARCHAR(64) PRIMARY KEY,
    CorreoElectronico VARCHAR(128) UNIQUE NOT NULL,
    ClaveAcceso VARCHAR(256) NOT NULL DEFAULT '',
    NombreCompleto VARCHAR(128) NOT NULL,
    RolUsuario VARCHAR(64) NOT NULL DEFAULT 'Operador',
    IdSitioPredeterminado VARCHAR(64) REFERENCES Sitios(IdSitio) ON DELETE SET NULL,
    Activo BOOLEAN DEFAULT TRUE,
    FechaCreacion TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS Bovinos (
    IdArete VARCHAR(64) PRIMARY KEY,
    IdSitio VARCHAR(64) NOT NULL REFERENCES Sitios(IdSitio) ON DELETE CASCADE,
    NombreApodo VARCHAR(128),
    UbicacionCorral VARCHAR(128) NOT NULL DEFAULT 'Corral 1',
    PesoActualKilogramos NUMERIC(7,2) NOT NULL DEFAULT 350.00,
    DatosBiologicosJson JSONB NOT NULL,
    ComposicionRazaJson JSONB NOT NULL,
    EstadoSaludJson JSONB NOT NULL,
    FechaRegistro TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS RegistrosAlimentacion (
    IdAlimento VARCHAR(64) PRIMARY KEY,
    IdSitio VARCHAR(64) NOT NULL REFERENCES Sitios(IdSitio) ON DELETE CASCADE,
    NombreInsumo VARCHAR(128) NOT NULL,
    TipoCategoria VARCHAR(64) NOT NULL,
    StockDisponibleKilogramos NUMERIC(10,2) NOT NULL,
    CostoPorKilogramo NUMERIC(8,2) NOT NULL,
    RacionDiariaKilogramos NUMERIC(8,2) NOT NULL,
    LoteAsignado VARCHAR(128) NOT NULL
);

CREATE TABLE IF NOT EXISTS OperacionesTraslado (
    IdOperacion BIGSERIAL PRIMARY KEY,
    IdSitio VARCHAR(64) NOT NULL REFERENCES Sitios(IdSitio) ON DELETE CASCADE,
    IdArete VARCHAR(64) NOT NULL REFERENCES Bovinos(IdArete) ON DELETE CASCADE,
    Origen VARCHAR(128) NOT NULL,
    Destino VARCHAR(128) NOT NULL,
    FechaTraslado DATE NOT NULL,
    ProveedorTransporte VARCHAR(128) NOT NULL DEFAULT '',
    Destinatario VARCHAR(128) NOT NULL DEFAULT '',
    FechaEntregaEsperada DATE NOT NULL DEFAULT CURRENT_DATE
);

CREATE TABLE IF NOT EXISTS TransaccionesComerciales (
    IdTransaccion BIGSERIAL PRIMARY KEY,
    IdSitio VARCHAR(64) NOT NULL REFERENCES Sitios(IdSitio) ON DELETE CASCADE,
    IdArete VARCHAR(64) NOT NULL REFERENCES Bovinos(IdArete) ON DELETE CASCADE,
    TipoTransaccion VARCHAR(32) NOT NULL,
    Precio NUMERIC(12,2) NOT NULL,
    Fecha DATE NOT NULL,
    ProveedorOComprador VARCHAR(128) NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS ConsumosAlimentacion (
    IdConsumo BIGSERIAL PRIMARY KEY,
    IdSitio VARCHAR(64) NOT NULL REFERENCES Sitios(IdSitio) ON DELETE CASCADE,
    IdAlimento VARCHAR(64) NOT NULL REFERENCES RegistrosAlimentacion(IdAlimento) ON DELETE CASCADE,
    CantidadKilogramosConsumida NUMERIC(10,2) NOT NULL,
    FechaConsumo DATE NOT NULL DEFAULT CURRENT_DATE,
    Observaciones TEXT
);

CREATE INDEX IF NOT EXISTS IndiceBovinosSitio ON Bovinos(IdSitio);
CREATE INDEX IF NOT EXISTS IndiceTrasladosSitio ON OperacionesTraslado(IdSitio);
CREATE INDEX IF NOT EXISTS IndiceTrasladosArete ON OperacionesTraslado(IdArete);
CREATE INDEX IF NOT EXISTS IndiceTransaccionesSitio ON TransaccionesComerciales(IdSitio);
CREATE INDEX IF NOT EXISTS IndiceTransaccionesArete ON TransaccionesComerciales(IdArete);
CREATE INDEX IF NOT EXISTS IndiceAlimentacionSitio ON RegistrosAlimentacion(IdSitio);
CREATE INDEX IF NOT EXISTS IndiceConsumosSitio ON ConsumosAlimentacion(IdSitio);`;

    navigator.clipboard.writeText(EsquemaSql);
    EstablecerCopiadoDdl(true);
    setTimeout(() => EstablecerCopiadoDdl(false), 2500);
  };

  const EjemploDatosJson = `[
  {
    "IdArete": "BOV-505",
    "NombreApodo": "Centella",
    "UbicacionCorral": "Potrero Occidental",
    "PesoActualKilogramos": 490,
    "DatosBiologicos": {
      "Sexo": "Hembra",
      "FechaNacimiento": "2023-05-10",
      "EtapaEtaria": "Vaca",
      "Temperamento": ["Docil", "Mansa", "Lider"]
    },
    "ComposicionRaza": {
      "EsMestizo": false,
      "RazaEspecifica": "Charolais",
      "PorcentajesMestizaje": { "Charolais": 100 }
    },
    "EstadoSalud": {
      "CondicionActual": "Vivo",
      "CondicionMedica": "Sano",
      "TipoEnfermedad": "N/A",
      "CondicionFisica": 4,
      "EstadoReproductivo": {
        "EstadoReproductivo": "Fertil"
      }
    }
  }
]`;

  const ProcesarImportacion = () => {
    if (!TextoPegado.trim()) {
      EstablecerMensajeEstado('Por favor pegue los datos de referencia en formato JSON.');
      EstablecerEsError(true);
      return;
    }

    try {
      const Objeto = JSON.parse(TextoPegado);
      const Lista = Array.isArray(Objeto) ? Objeto : [Objeto];

      const BovinosValidados = Lista.map((Item, i) => {
        return {
          IdArete: Item.IdArete || `BOV-REF-${100 + i}`,
          NombreApodo: Item.NombreApodo || undefined,
          UbicacionCorral: Item.UbicacionCorral || 'Corral General',
          PesoActualKilogramos: Number(Item.PesoActualKilogramos) || 400,
          FechaRegistro: new Date().toISOString().split('T')[0],
          DatosBiologicos: {
            Sexo: Item.DatosBiologicos?.Sexo || 'Macho',
            FechaNacimiento: Item.DatosBiologicos?.FechaNacimiento || '2023-01-01',
            EtapaEtaria: Item.DatosBiologicos?.EtapaEtaria || 'Novillo',
            Temperamento: Item.DatosBiologicos?.Temperamento || ['Tranquilo', 'Docil'],
          },
          ComposicionRaza: {
            EsMestizo: Boolean(Item.ComposicionRaza?.EsMestizo),
            RazaEspecifica: Item.ComposicionRaza?.RazaEspecifica || 'Angus',
            PorcentajesMestizaje: Item.ComposicionRaza?.PorcentajesMestizaje || { Angus: 100 },
          },
          EstadoSalud: {
            CondicionActual: Item.EstadoSalud?.CondicionActual || 'Vivo',
            CondicionMedica: Item.EstadoSalud?.CondicionMedica || 'Sano',
            TipoEnfermedad: Item.EstadoSalud?.TipoEnfermedad || 'N/A',
            CondicionFisica: Number(Item.EstadoSalud?.CondicionFisica) || 4,
            EstadoReproductivo: {
              EstadoReproductivo: Item.EstadoSalud?.EstadoReproductivo?.EstadoReproductivo || 'Fertil',
              DuracionEmbarazoMeses: Item.EstadoSalud?.EstadoReproductivo?.DuracionEmbarazoMeses,
            },
          },
          ListaTraslados: Item.ListaTraslados || [],
          ListaTransacciones: Item.ListaTransacciones || [],
        };
      });

      AlCargarBovinosNuevos(BovinosValidados);
      EstablecerMensajeEstado(`Se importaron exitosamente ${BovinosValidados.length} ejemplar(es) al hato.`);
      EstablecerEsError(false);
      EstablecerTextoPegado('');
    } catch {
      EstablecerMensajeEstado('Error al procesar formato JSON. Verifique la sintaxis.');
      EstablecerEsError(true);
    }
  };

  const AbrirArchivoNativo = async () => {
    const Resultado = await PuenteElectron.LeerArchivo();
    if (Resultado.Exito && Resultado.Contenido) {
      EstablecerTextoPegado(Resultado.Contenido);
      EstablecerMensajeEstado(`Archivo cargado desde: ${Resultado.Ruta}`);
      EstablecerEsError(false);
    } else if (Resultado.Mensaje) {
      EstablecerMensajeEstado(Resultado.Mensaje);
      EstablecerEsError(true);
    }
  };

  const CargarPlantillaEjemplo = () => {
    EstablecerTextoPegado(EjemploDatosJson);
    EstablecerMensajeEstado('Plantilla cargada en el editor. Puede modificarla o presionar "Importar y Procesar".');
    EstablecerEsError(false);
  };

  return (
    <div className="space-y-4">
      {/* 1. SECCION DE INTEGRACION CON SUPABASE DATABASE */}
      <div className="bg-white p-5 rounded border border-slate-300 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded bg-[#3ecf8e] text-slate-900 flex items-center justify-center font-bold">
              <Database className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                Integracion con Supabase Database (PostgreSQL Cloud)
              </h2>
              <p className="text-[11px] text-slate-500">
                Persistencia en la nube sincronizada con base de datos SQLite local
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={ManejarCopiarDdlSupabase}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded border border-slate-300 transition-colors cursor-pointer"
          >
            {CopiadoDdl ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{CopiadoDdl ? 'Esquema Copiado!' : 'Copiar Esquema DDL SQL'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              URL del Proyecto Supabase (Project URL)
            </label>
            <input
              type="text"
              value={UrlSupabase}
              onChange={(E) => EstablecerUrlSupabase(E.target.value)}
              placeholder="https://xyzcompany.supabase.co"
              className="w-full px-3 py-2 border border-slate-300 text-xs font-mono bg-slate-50 focus:bg-white focus:outline-none focus:border-emerald-600 rounded"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Anon Public API Key / Service Key
            </label>
            <input
              type="password"
              value={ClaveSupabase}
              onChange={(E) => EstablecerClaveSupabase(E.target.value)}
              placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6..."
              className="w-full px-3 py-2 border border-slate-300 text-xs font-mono bg-slate-50 focus:bg-white focus:outline-none focus:border-emerald-600 rounded"
            />
          </div>
        </div>

        {EstadoSupabase && (
          <div
            className={`p-3 rounded text-xs flex items-center gap-2 ${
              EstadoSupabase.Conectado
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-red-50 text-red-800 border border-red-200'
            }`}
          >
            {EstadoSupabase.Conectado ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
            )}
            <span>{EstadoSupabase.Mensaje}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <p className="text-[11px] text-slate-500">
            * Al configurar Supabase, los datos se sincronizan bidireccionalmente con la base de datos relacional.
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={ManejarProbarSupabase}
              disabled={ProbandoSupabase}
              className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-white text-xs font-medium rounded transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Cloud className="w-3.5 h-3.5 text-emerald-400" />
              {ProbandoSupabase ? 'Verificando...' : 'Probar Conexion'}
            </button>
            <button
              type="button"
              onClick={ManejarSincronizarSupabase}
              disabled={SincronizandoSupabase}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium rounded transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${SincronizandoSupabase ? 'animate-spin' : ''}`} />
              {SincronizandoSupabase ? 'Sincronizando...' : 'Sincronizar Datos'}
            </button>
          </div>
        </div>
      </div>

      {/* 1.5. GESTION DE ARCHIVOS MICROSOFT EXCEL (.XLSX) */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 pb-3 gap-2">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-emerald-100 text-emerald-800 rounded-lg">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-xs font-bold text-slate-900 uppercase">
                Intercambio de Datos con Microsoft Excel (.xlsx)
              </h2>
              <p className="text-[11px] text-slate-500">
                Importacion y exportacion de censos ganaderos, historiales y metricas oficiales
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => {
                try {
                  ServicioExcel.DescargarPlantillaExcel();
                } catch (Err) {
                  EstablecerMensajeEstado(Err.message);
                  EstablecerEsError(true);
                }
              }}
              className="px-3 py-1.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg border border-slate-300 flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-emerald-600" />
              <span>Plantilla Modelo (.xlsx)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                try {
                  EstablecerExportandoExcel(true);
                  ServicioExcel.ExportarDatosExcel({
                    Bovinos,
                    NombreSitio: 'Respaldo_Completo_Excel',
                  });
                } finally {
                  EstablecerExportandoExcel(false);
                }
              }}
              disabled={ExportandoExcel}
              className="px-3 py-1.5 text-xs font-semibold bg-emerald-700 hover:bg-emerald-600 text-white rounded-lg flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>{ExportandoExcel ? 'Exportando...' : 'Exportar Censo (.xlsx)'}</span>
            </button>

            <button
              type="button"
              onClick={() => EstablecerMostrarModalExcel(true)}
              className="px-3 py-1.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Importar desde Excel</span>
            </button>
          </div>
        </div>

        <p className="text-xs text-slate-600 leading-relaxed">
          Permite cargar planillas de campo completas creadas en Excel o exportar el inventario total con todas sus hojas relacionales (Censo Bovino, Historial de Pesos, Alertas Sanitarias y Resumen Ejecutivo).
        </p>
      </div>

      {/* 2. IMPORTADOR DE ARCHIVOS DE REFERENCIA */}
      <div className="bg-white p-5 rounded border border-slate-300 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-emerald-600" />
            <h2 className="text-xs font-bold text-slate-900 uppercase">
              Integrador de Archivos de Referencia y Migracion
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={CargarPlantillaEjemplo}
              className="px-3 py-1 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded border border-slate-300 flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              Cargar Plantilla
            </button>
            {EsElectron && (
              <button
                type="button"
                onClick={AbrirArchivoNativo}
                className="px-3 py-1 text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded border border-emerald-300 flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                Examinar Archivo en Disco
              </button>
            )}
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Pegue el contenido de sus archivos de referencia (JSON o tablas):
          </label>
          <textarea
            rows={8}
            value={TextoPegado}
            onChange={e => EstablecerTextoPegado(e.target.value)}
            placeholder="Pegue aqui los datos de su archivo de referencia..."
            className="w-full p-3 font-mono text-xs border border-slate-300 rounded bg-slate-50 text-slate-900 focus:outline-none focus:border-emerald-600"
          />
        </div>

        {MensajeEstado && (
          <div
            className={`p-2.5 rounded text-xs flex items-center gap-2 ${
              EsError
                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
            }`}
          >
            {EsError ? <AlertCircle className="w-4 h-4 shrink-0" /> : <Check className="w-4 h-4 shrink-0" />}
            <span>{MensajeEstado}</span>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="button"
            onClick={ProcesarImportacion}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded text-xs flex items-center gap-1.5 shadow transition-colors cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            Importar y Procesar en Base de Datos
          </button>
        </div>
      </div>

      {/* 3. ARQUITECTURA DEL SISTEMA Y BACKEND PYTHON/NODE */}
      <div className="bg-slate-900 text-slate-200 p-4 rounded border border-slate-800 space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold text-emerald-400">
          <Terminal className="w-4 h-4" />
          <span>Arquitectura Desacoplada y Esquemas Disponibles</span>
        </div>
        <p className="text-[11px] text-slate-400">
          Tanto el servidor local como los esquemas de nube operan bajo el estandar NASA de alta integridad (PascalCase estricto, sin guiones bajos, sin tildes):
        </p>
        <ul className="list-disc list-inside text-[11px] font-mono text-slate-300 space-y-1">
          <li>/backend/SupabaseEsquema.sql (Script DDL oficial para Supabase PostgreSQL con tablas Sitios, Bovinos, etc.)</li>
          <li>/server.ts (Servidor Express con SQLite nativo de contingencia y conector REST Supabase)</li>
          <li>/backend/Modelos.py (Clases de dominio en Python)</li>
          <li>/backend/Esquemas.py (Validaciones Pydantic)</li>
          <li>/backend/Servidor.py (API REST en FastAPI)</li>
        </ul>
      </div>

      {/* Modal de Importacion de Bovinos desde Excel */}
      {MostrarModalExcel && (
        <ModalImportarExcel
          AlCerrar={() => EstablecerMostrarModalExcel(false)}
          AlCompletarImportacion={(BovinosImportados) => {
            EstablecerMostrarModalExcel(false);
            if (AlCargarBovinosNuevos) AlCargarBovinosNuevos(BovinosImportados);
          }}
          SitiosDisponibles={SitiosDisponibles}
        />
      )}
    </div>
  );
}
