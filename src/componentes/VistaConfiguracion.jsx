// AgroBovino - Modulo Central de Configuracion del Sistema
// Reglas de Codificacion NASA: PascalCase estricto, sin guiones bajos, sin tildes, espanol tecnico
// Enfoque: Mercado Ganadero de Honduras (Lempiras L / Lps.), RBAC Admin Gate y Supabase

import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  Lock, 
  KeyRound, 
  Coins, 
  Database, 
  FileSpreadsheet, 
  Download, 
  Upload, 
  Cloud, 
  RefreshCw, 
  CheckCircle2, 
  AlertCircle, 
  Copy, 
  Check, 
  Save, 
  Sliders, 
  Building2, 
  Scale, 
  AlertTriangle,
  FileText,
  Server,
  Activity,
  Terminal,
  Layers,
  RefreshCcw,
  Wifi,
  ExternalLink,
  HardDrive,
  Trash2,
  Plus,
  MapPin,
  Radio
} from 'lucide-react';
import { ClienteApiRest, FormatearMoneda } from '../servicios/ClienteApiRest.js';
import { PuenteElectron } from '../servicios/PuenteElectron.js';
import { ServicioExcel } from '../servicios/ServicioExcel.js';
import { ModalImportarExcel } from './ModalImportarExcel.jsx';
import PanelSesionesWeb from './PanelSesionesWeb.jsx';

export function VistaConfiguracion({
  UsuarioActual,
  ConfiguracionActual = {},
  AlActualizarConfiguracion,
  Bovinos = [],
  SitiosDisponibles = [],
  AlEliminarSitio,
  AlAbrirCrearSitio = () => {},
  AlCargarBovinosNuevos,
  AlVolverDashboard = () => {},
}) {
  // Evaluacion de permisos de Administrador
  const EsAdminPorRol = ['Administrador', 'Ganadero'].includes(UsuarioActual?.RolUsuario);
  const [DesbloqueadoTemporal, EstablecerDesbloqueadoTemporal] = useState(false);
  const AccesoConcedido = EsAdminPorRol || DesbloqueadoTemporal;

  // Estados de Desafio de Autenticacion
  const [ClaveDesafio, EstablecerClaveDesafio] = useState('');
  const [ErrorDesafio, EstablecerErrorDesafio] = useState('');
  const [ValidandoDesafio, EstablecerValidandoDesafio] = useState(false);

  // Sub-pestana activa
  const [SubPestanaActiva, EstablecerSubPestanaActiva] = useState('Finanzas'); // 'Finanzas' | 'Supabase' | 'Respaldo'

  // Estados de Configuracion General y Finanzas (Honduras)
  const [SimboloMoneda, EstablecerSimboloMoneda] = useState(ConfiguracionActual?.SimboloMoneda || 'L');
  const [MonedaPersonalizada, EstablecerMonedaPersonalizada] = useState('');
  const [EsMonedaPersonalizada, EstablecerEsMonedaPersonalizada] = useState(false);
  const [NombreMoneda, EstablecerNombreMoneda] = useState(ConfiguracionActual?.NombreMoneda || 'Lempira Hondureño');
  const [NombreFinca, EstablecerNombreFinca] = useState(ConfiguracionActual?.NombreFinca || 'Hacienda Ganadera El Paraíso');
  const [UmbralAlertaStock, EstablecerUmbralAlertaStock] = useState(ConfiguracionActual?.UmbralAlertaStock || '1000');
  const [UnidadPeso, EstablecerUnidadPeso] = useState(ConfiguracionActual?.UnidadPeso || 'kg');
  const [GuardandoAjustes, EstablecerGuardandoAjustes] = useState(false);
  const [MensajeExitoAjustes, EstablecerMensajeExitoAjustes] = useState('');

  // Estados de Integracion Supabase
  const [UrlSupabase, EstablecerUrlSupabase] = useState('');
  const [ClaveSupabase, EstablecerClaveSupabase] = useState('');
  const [EstadoSupabase, EstablecerEstadoSupabase] = useState(null);
  const [ProbandoSupabase, EstablecerProbandoSupabase] = useState(false);
  const [SincronizandoSupabase, EstablecerSincronizandoSupabase] = useState(false);
  const [CopiadoDdl, EstablecerCopiadoDdl] = useState(false);

  // Estados de Integracion PostgreSQL (Cloud & Self-Hosted)
  const [ModoConexionPostgre, EstablecerModoConexionPostgre] = useState('Cadena'); // 'Cadena' | 'Campos'
  const [ConnectionStringPostgre, EstablecerConnectionStringPostgre] = useState('');
  const [HostPostgre, EstablecerHostPostgre] = useState('localhost');
  const [PuertoPostgre, EstablecerPuertoPostgre] = useState('5432');
  const [UsuarioPostgre, EstablecerUsuarioPostgre] = useState('postgres');
  const [ClavePostgre, EstablecerClavePostgre] = useState('');
  const [BaseDatosPostgre, EstablecerBaseDatosPostgre] = useState('agrobovino');
  const [SslPostgre, EstablecerSslPostgre] = useState(true);
  const [TipoProveedorPostgre, EstablecerTipoProveedorPostgre] = useState('Neon');
  
  // Diagnostico y Estado PostgreSQL
  const [EstadoConexionPostgre, EstablecerEstadoConexionPostgre] = useState(null);
  const [ProbandoConexionPostgre, EstablecerProbandoConexionPostgre] = useState(false);
  const [ErrorConexionPostgre, EstablecerErrorConexionPostgre] = useState('');

  // Gestion de Tablas e Inspeccion
  const [TablasPostgre, EstablecerTablasPostgre] = useState([]);
  const [CargandoTablasPostgre, EstablecerCargandoTablasPostgre] = useState(false);
  const [SincronizandoPostgre, EstablecerSincronizandoPostgre] = useState(false);
  const [MensajeSincronizacion, EstablecerMensajeSincronizacion] = useState('');
  const [EsErrorSincronizacion, EstablecerEsErrorSincronizacion] = useState(false);

  // Inspector de Esquema DDL
  const [EsquemaDdlPostgre, EstablecerEsquemaDdlPostgre] = useState('');
  const [MostrarInspectorDdl, EstablecerMostrarInspectorDdl] = useState(false);
  const [CargandoEsquema, EstablecerCargandoEsquema] = useState(false);
  const [AplicandoEsquema, EstablecerAplicandoEsquema] = useState(false);
  const [MensajeEsquema, EstablecerMensajeEsquema] = useState('');
  const [CopiadoEsquemaDdl, EstablecerCopiadoEsquemaDdl] = useState(false);

  // Respaldo Rapido y Restauracion SQL
  const [GenerandoRespaldoSql, EstablecerGenerandoRespaldoSql] = useState(false);
  const [RestaurandoSql, EstablecerRestaurandoSql] = useState(false);
  const [TextoSqlRestaurar, EstablecerTextoSqlRestaurar] = useState('');
  const [MensajeRespaldoPostgre, EstablecerMensajeRespaldoPostgre] = useState('');

  // Estados de Respaldo e Importacion
  const [TextoPegadoJson, EstablecerTextoPegadoJson] = useState('');
  const [MensajeEstadoRespaldo, EstablecerMensajeEstadoRespaldo] = useState(null);
  const [EsErrorRespaldo, EstablecerEsErrorRespaldo] = useState(false);
  const [MostrarModalExcel, EstablecerMostrarModalExcel] = useState(false);
  const [ExportandoExcel, EstablecerExportandoExcel] = useState(false);

  // Cargar configuraciones guardadas
  useEffect(() => {
    if (ConfiguracionActual?.SimboloMoneda) {
      const Simb = ConfiguracionActual.SimboloMoneda;
      if (['L', 'Lps.', 'USD ($)', '$'].includes(Simb)) {
        EstablecerSimboloMoneda(Simb);
        EstablecerEsMonedaPersonalizada(false);
      } else {
        EstablecerSimboloMoneda(Simb);
        EstablecerMonedaPersonalizada(Simb);
        EstablecerEsMonedaPersonalizada(true);
      }
    }
    if (ConfiguracionActual?.NombreFinca) EstablecerNombreFinca(ConfiguracionActual.NombreFinca);
    if (ConfiguracionActual?.UmbralAlertaStock) EstablecerUmbralAlertaStock(ConfiguracionActual.UmbralAlertaStock);
    if (ConfiguracionActual?.UnidadPeso) EstablecerUnidadPeso(ConfiguracionActual.UnidadPeso);

    const ConfigSupabase = ClienteApiRest.ObtenerConfiguracionSupabase();
    if (ConfigSupabase?.UrlSupabase) EstablecerUrlSupabase(ConfigSupabase.UrlSupabase);
    if (ConfigSupabase?.ClaveSupabase) EstablecerClaveSupabase(ConfigSupabase.ClaveSupabase);

    ClienteApiRest.ObtenerConfiguracionPostgres().then(Cfg => {
      if (Cfg) {
        if (Cfg.ConnectionString) EstablecerConnectionStringPostgre(Cfg.ConnectionString);
        if (Cfg.Host) EstablecerHostPostgre(Cfg.Host);
        if (Cfg.Port) EstablecerPuertoPostgre(String(Cfg.Port));
        if (Cfg.User) EstablecerUsuarioPostgre(Cfg.User);
        if (Cfg.Password) EstablecerClavePostgre(Cfg.Password);
        if (Cfg.Database) EstablecerBaseDatosPostgre(Cfg.Database);
        if (Cfg.Ssl !== undefined) EstablecerSslPostgre(Boolean(Cfg.Ssl));
        if (Cfg.ModoConexion) EstablecerModoConexionPostgre(Cfg.ModoConexion);
        if (Cfg.TipoProveedor) EstablecerTipoProveedorPostgre(Cfg.TipoProveedor);
      }
    }).catch(() => {});
  }, [ConfiguracionActual]);

  // Obtener objeto de credenciales actual para las llamadas
  const ObtenerCredencialesPostgreActuales = () => {
    if (ModoConexionPostgre === 'Cadena') {
      return {
        ConnectionString: ConnectionStringPostgre.trim(),
        Ssl: SslPostgre,
        ModoConexion: 'Cadena',
        TipoProveedor: TipoProveedorPostgre,
      };
    }
    return {
      Host: HostPostgre.trim(),
      Port: Number(PuertoPostgre) || 5432,
      User: UsuarioPostgre.trim(),
      Password: ClavePostgre,
      Database: BaseDatosPostgre.trim(),
      Ssl: SslPostgre,
      ModoConexion: 'Campos',
      TipoProveedor: TipoProveedorPostgre,
    };
  };

  // Guardar credenciales PostgreSQL
  const ManejarGuardarCredencialesPostgres = async () => {
    try {
      const Credenciales = ObtenerCredencialesPostgreActuales();
      await ClienteApiRest.GuardarConfiguracionPostgres(Credenciales);
      EstablecerMensajeSincronizacion('Credenciales de conexión PostgreSQL guardadas exitosamente.');
      EstablecerEsErrorSincronizacion(false);
      setTimeout(() => EstablecerMensajeSincronizacion(''), 4000);
    } catch (ErrorGuardar) {
      EstablecerMensajeSincronizacion(`Error al guardar credenciales: ${ErrorGuardar.message}`);
      EstablecerEsErrorSincronizacion(true);
    }
  };

  // Probar conexion en vivo
  const ManejarProbarConexionPostgres = async () => {
    EstablecerProbandoConexionPostgre(true);
    EstablecerErrorConexionPostgre('');
    try {
      const Credenciales = ObtenerCredencialesPostgreActuales();
      const Resultado = await ClienteApiRest.ProbarConexionPostgres(Credenciales);
      EstablecerEstadoConexionPostgre(Resultado);
      await ManejarGuardarCredencialesPostgres();
      // Auto-inspeccionar tablas tras conexion exitosa
      ManejarInspeccionarTablas();
    } catch (ErrorPrueba) {
      EstablecerEstadoConexionPostgre(null);
      EstablecerErrorConexionPostgre(ErrorPrueba.message || 'No se pudo conectar al servidor PostgreSQL');
    } finally {
      EstablecerProbandoConexionPostgre(false);
    }
  };

  // Inspeccionar tablas y conteo de filas
  const ManejarInspeccionarTablas = async () => {
    EstablecerCargandoTablasPostgre(true);
    try {
      const Credenciales = ObtenerCredencialesPostgreActuales();
      const Res = await ClienteApiRest.ObtenerTablasPostgres(Credenciales);
      EstablecerTablasPostgre(Res.Tablas || []);
    } catch (ErrorTablas) {
      console.warn('Error al consultar tablas:', ErrorTablas);
    } finally {
      EstablecerCargandoTablasPostgre(false);
    }
  };

  // Cargar DDL o aplicar esquema en PostgreSQL
  const ManejarCargarEsquemaDdl = async () => {
    EstablecerCargandoEsquema(true);
    try {
      const Credenciales = ObtenerCredencialesPostgreActuales();
      const Res = await ClienteApiRest.ObtenerEsquemaPostgres(Credenciales, false);
      EstablecerEsquemaDdlPostgre(Res.EsquemaDdl || '');
      EstablecerMostrarInspectorDdl(true);
    } catch (ErrorDdl) {
      EstablecerMensajeEsquema(`Error al leer DDL: ${ErrorDdl.message}`);
    } finally {
      EstablecerCargandoEsquema(false);
    }
  };

  const ManejarAplicarEsquemaPostgres = async () => {
    if (!window.confirm('¿Desea crear o verificar las tablas relacionales de AgroBovino en su base de datos PostgreSQL?')) {
      return;
    }
    EstablecerAplicandoEsquema(true);
    EstablecerMensajeEsquema('');
    try {
      const Credenciales = ObtenerCredencialesPostgreActuales();
      const Res = await ClienteApiRest.ObtenerEsquemaPostgres(Credenciales, true);
      EstablecerMensajeEsquema(Res.Mensaje || 'Tablas relacionales creadas exitosamente.');
      await ManejarInspeccionarTablas();
    } catch (ErrorAplicar) {
      EstablecerMensajeEsquema(`Error al aplicar esquema: ${ErrorAplicar.message}`);
    } finally {
      EstablecerAplicandoEsquema(false);
    }
  };

  // Sincronizacion de datos
  const ManejarSincronizarHaciaPostgres = async () => {
    EstablecerSincronizandoPostgre(true);
    EstablecerMensajeSincronizacion('');
    try {
      const Credenciales = ObtenerCredencialesPostgreActuales();
      const Res = await ClienteApiRest.SincronizarPostgres(Credenciales, 'LocalHaciaPostgres');
      EstablecerMensajeSincronizacion(
        `Sincronización completada: ${Res.Detalle?.Bovinos || 0} bovinos con procedencia, ${Res.Detalle?.Finanzas || 0} registros financieros y ${Res.Detalle?.VentaLeche || 0} ventas de leche transferidos a PostgreSQL.`
      );
      EstablecerEsErrorSincronizacion(false);
      await ManejarInspeccionarTablas();
    } catch (ErrorSync) {
      EstablecerMensajeSincronizacion(`Error de sincronización: ${ErrorSync.message}`);
      EstablecerEsErrorSincronizacion(true);
    } finally {
      EstablecerSincronizandoPostgre(false);
    }
  };

  const ManejarSincronizarDesdePostgres = async () => {
    if (!window.confirm('¿Desea importar los datos desde PostgreSQL a la base de datos local SQLite? Los registros existentes se actualizarán con la información remota.')) {
      return;
    }
    EstablecerSincronizandoPostgre(true);
    EstablecerMensajeSincronizacion('');
    try {
      const Credenciales = ObtenerCredencialesPostgreActuales();
      const Res = await ClienteApiRest.SincronizarPostgres(Credenciales, 'PostgresHaciaLocal');
      EstablecerMensajeSincronizacion(
        `Importación completada: ${Res.Detalle?.Bovinos || 0} bovinos y ${Res.Detalle?.Sitios || 0} predios importados a la base de datos local.`
      );
      EstablecerEsErrorSincronizacion(false);
      await ManejarInspeccionarTablas();
    } catch (ErrorSync) {
      EstablecerMensajeSincronizacion(`Error de importación: ${ErrorSync.message}`);
      EstablecerEsErrorSincronizacion(true);
    } finally {
      EstablecerSincronizandoPostgre(false);
    }
  };

  // Descargar archivo SQL exportable
  const ManejarDescargarRespaldoSql = async () => {
    EstablecerGenerandoRespaldoSql(true);
    try {
      const Res = await ClienteApiRest.GenerarRespaldoSqlPostgres();
      const BlobDatos = new Blob([Res.ScriptSql], { type: 'text/sql;charset=utf-8;' });
      const UrlDescarga = URL.createObjectURL(BlobDatos);
      const Enlace = document.createElement('a');
      Enlace.href = UrlDescarga;
      Enlace.download = `Respaldo_AgroBovino_PostgreSQL_${new Date().toISOString().split('T')[0]}.sql`;
      document.body.appendChild(Enlace);
      Enlace.click();
      document.body.removeChild(Enlace);
      URL.revokeObjectURL(UrlDescarga);

      EstablecerMensajeRespaldoPostgre(`Script SQL generado con éxito (${Res.TotalRegistros} registros exportados).`);
      setTimeout(() => EstablecerMensajeRespaldoPostgre(''), 5000);
    } catch (ErrorSql) {
      EstablecerMensajeRespaldoPostgre(`Error al generar script SQL: ${ErrorSql.message}`);
    } finally {
      EstablecerGenerandoRespaldoSql(false);
    }
  };

  // Restaurar script SQL
  const ManejarRestaurarScriptSql = async () => {
    if (!TextoSqlRestaurar.trim()) {
      alert('Por favor pegue las sentencias SQL o cargue un archivo .sql antes de restaurar.');
      return;
    }
    if (!window.confirm('¿Está seguro de ejecutar estas sentencias SQL en la base de datos PostgreSQL conectada?')) {
      return;
    }
    EstablecerRestaurandoSql(true);
    EstablecerMensajeRespaldoPostgre('');
    try {
      const Credenciales = ObtenerCredencialesPostgreActuales();
      const Res = await ClienteApiRest.RestaurarSqlPostgres(Credenciales, TextoSqlRestaurar);
      EstablecerMensajeRespaldoPostgre(Res.Mensaje || 'Script SQL ejecutado con éxito en PostgreSQL.');
      EstablecerTextoSqlRestaurar('');
      await ManejarInspeccionarTablas();
    } catch (ErrorRestaurar) {
      EstablecerMensajeRespaldoPostgre(`Error al restaurar SQL: ${ErrorRestaurar.message}`);
    } finally {
      EstablecerRestaurandoSql(false);
    }
  };

  // Plantillas de proveedores de PostgreSQL
  const ManejarAplicarPlantillaProveedor = (Proveedor) => {
    EstablecerTipoProveedorPostgre(Proveedor);
    if (Proveedor === 'Neon') {
      EstablecerModoConexionPostgre('Cadena');
      EstablecerConnectionStringPostgre('postgresql://neondb_owner:PASSWORD@ep-sample-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require');
      EstablecerSslPostgre(true);
    } else if (Proveedor === 'Supabase') {
      EstablecerModoConexionPostgre('Cadena');
      EstablecerConnectionStringPostgre('postgresql://postgres.PROJECT_ID:PASSWORD@aws-0-us-east-1.pooler.supabase.com:6543/postgres?sslmode=require');
      EstablecerSslPostgre(true);
    } else if (Proveedor === 'CloudSql') {
      EstablecerModoConexionPostgre('Campos');
      EstablecerHostPostgre('35.200.0.1');
      EstablecerPuertoPostgre('5432');
      EstablecerUsuarioPostgre('postgres');
      EstablecerBaseDatosPostgre('agrobovino');
      EstablecerSslPostgre(true);
    } else if (Proveedor === 'Autohospedado') {
      EstablecerModoConexionPostgre('Campos');
      EstablecerHostPostgre('localhost');
      EstablecerPuertoPostgre('5432');
      EstablecerUsuarioPostgre('postgres');
      EstablecerBaseDatosPostgre('agrobovino');
      EstablecerSslPostgre(false);
    }
  };

  // Manejar Desafio de Credenciales Admin
  const ManejarDesbloqueoAdmin = async (E) => {
    E.preventDefault();
    EstablecerErrorDesafio('');
    EstablecerValidandoDesafio(true);

    try {
      await ClienteApiRest.ValidarCredencialesAdmin(ClaveDesafio);
      EstablecerDesbloqueadoTemporal(true);
    } catch (ErrorVal) {
      EstablecerErrorDesafio(ErrorVal.message || 'Contraseña de administrador incorrecta');
    } finally {
      EstablecerValidandoDesafio(false);
    }
  };

  // Manejar seleccion rapida de Moneda para Honduras
  const ManejarSeleccionarMoneda = (Opcion) => {
    if (Opcion === 'Personalizado') {
      EstablecerEsMonedaPersonalizada(true);
      if (MonedaPersonalizada.trim()) {
        EstablecerSimboloMoneda(MonedaPersonalizada.trim());
      }
    } else {
      EstablecerEsMonedaPersonalizada(false);
      EstablecerSimboloMoneda(Opcion);
      if (Opcion === 'L' || Opcion === 'Lps.') {
        EstablecerNombreMoneda('Lempira Hondureño');
      } else if (Opcion === 'USD ($)' || Opcion === '$') {
        EstablecerNombreMoneda('Dólar Estadounidense');
      }
    }
  };

  // Guardar Ajustes Generales y Finanzas
  const ManejarGuardarAjustes = async (E) => {
    if (E) E.preventDefault();
    EstablecerGuardandoAjustes(true);
    EstablecerMensajeExitoAjustes('');

    const SimboloFinal = EsMonedaPersonalizada ? (MonedaPersonalizada.trim() || 'L') : SimboloMoneda;

    const NuevosAjustes = {
      SimboloMoneda: SimboloFinal,
      NombreMoneda: NombreMoneda.trim(),
      NombreFinca: NombreFinca.trim(),
      UmbralAlertaStock: String(Math.max(0, Number(UmbralAlertaStock) || 0)),
      UnidadPeso,
    };

    try {
      const Resultado = await ClienteApiRest.GuardarConfiguracionSistema(NuevosAjustes);
      if (AlActualizarConfiguracion) {
        AlActualizarConfiguracion(Resultado);
      }
      EstablecerMensajeExitoAjustes('Parámetros guardados y moneda aplicada en todo el sistema.');
      setTimeout(() => EstablecerMensajeExitoAjustes(''), 4000);
    } catch (Err) {
      console.error('Error al guardar configuracion:', Err);
    } finally {
      EstablecerGuardandoAjustes(false);
    }
  };

  // Manejadores de Supabase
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
        Mensaje: Resultado.Mensaje || 'Sincronización completada con Supabase',
      });
    } catch (ErrorSync) {
      EstablecerEstadoSupabase({
        Conectado: false,
        Mensaje: ErrorSync.message || 'Error durante la sincronización',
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

CREATE TABLE IF NOT EXISTS Configuracion (
    Clave VARCHAR(64) PRIMARY KEY,
    Valor TEXT NOT NULL,
    FechaActualizacion TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS IndiceBovinosSitio ON Bovinos(IdSitio);
CREATE INDEX IF NOT EXISTS IndiceTrasladosSitio ON OperacionesTraslado(IdSitio);
CREATE INDEX IF NOT EXISTS IndiceAlimentacionSitio ON RegistrosAlimentacion(IdSitio);`;

    navigator.clipboard.writeText(EsquemaSql);
    EstablecerCopiadoDdl(true);
    setTimeout(() => EstablecerCopiadoDdl(false), 2500);
  };

  // Descarga de Respaldo Completo en JSON
  const ManejarDescargarRespaldoJson = () => {
    const Respaldo = {
      FechaExportacion: new Date().toISOString(),
      Configuracion: {
        SimboloMoneda,
        NombreMoneda,
        NombreFinca,
        UmbralAlertaStock,
        UnidadPeso,
      },
      TotalBovinos: Bovinos.length,
      Bovinos,
      Sitios: SitiosDisponibles,
    };

    const BlobDatos = new Blob([JSON.stringify(Respaldo, null, 2)], { type: 'application/json' });
    const UrlDescarga = URL.createObjectURL(BlobDatos);
    const Enlace = document.createElement('a');
    Enlace.href = UrlDescarga;
    Enlace.download = `Respaldo_AgroBovino_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(Enlace);
    Enlace.click();
    document.body.removeChild(Enlace);
    URL.revokeObjectURL(UrlDescarga);

    EstablecerMensajeEstadoRespaldo('Respaldo JSON descargado correctamente en su equipo.');
    EstablecerEsErrorRespaldo(false);
  };

  // Procesar Importacion JSON
  const ProcesarImportacionJson = () => {
    if (!TextoPegadoJson.trim()) {
      EstablecerMensajeEstadoRespaldo('Por favor pegue los datos en formato JSON.');
      EstablecerEsErrorRespaldo(true);
      return;
    }

    try {
      const Objeto = JSON.parse(TextoPegadoJson);
      const Lista = Array.isArray(Objeto) ? Objeto : (Objeto.Bovinos || [Objeto]);

      const BovinosValidados = Lista.map((Item, i) => ({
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
      }));

      if (AlCargarBovinosNuevos) {
        AlCargarBovinosNuevos(BovinosValidados);
      }
      EstablecerMensajeEstadoRespaldo(`Se importaron ${BovinosValidados.length} ejemplares al inventario.`);
      EstablecerEsErrorRespaldo(false);
      EstablecerTextoPegadoJson('');
    } catch {
      EstablecerMensajeEstadoRespaldo('Error al procesar formato JSON. Verifique la estructura.');
      EstablecerEsErrorRespaldo(true);
    }
  };

  // ============================================================================
  // RENDER: COMPUERTA DE AUTORIZACION ADMIN (SI NO TIENE PERMISOS)
  // ============================================================================
  if (!AccesoConcedido) {
    return (
      <div className="max-w-xl mx-auto my-8 p-6 bg-white rounded-xl border border-slate-300 shadow-sm text-slate-800">
        <div className="flex items-center gap-3 border-b border-slate-200 pb-4 mb-5">
          <div className="w-10 h-10 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 tracking-tight">
              Acceso Restringido a Configuración
            </h2>
            <p className="text-xs text-slate-500">
              Módulo protegido para roles de <span className="font-semibold text-slate-700">Administrador</span> o <span className="font-semibold text-slate-700">Ganadero</span>
            </p>
          </div>
        </div>

        <div className="p-3.5 bg-amber-50/70 border border-amber-200 rounded-lg text-xs text-amber-900 mb-5 leading-relaxed flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <p className="font-medium">Sesión actual: <span className="font-bold">{UsuarioActual?.NombreUsuario || 'Operador'}</span> ({UsuarioActual?.RolUsuario || 'Sin privilegios'})</p>
            <p className="text-amber-800 mt-1">
              Para cambiar la moneda nacional (Lempiras), modificar la base de datos Supabase o gestionar respaldos, introduzca la contraseña de una cuenta con rol de Administrador.
            </p>
          </div>
        </div>

        <form onSubmit={ManejarDesbloqueoAdmin} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-slate-500" />
              <span>Contraseña de Administrador</span>
            </label>
            <input
              type="password"
              value={ClaveDesafio}
              onChange={(E) => EstablecerClaveDesafio(E.target.value)}
              placeholder="Ingrese la contraseña de administrador..."
              autoFocus
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1b4332] focus:border-transparent bg-slate-50 focus:bg-white"
            />
          </div>

          {ErrorDesafio && (
            <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{ErrorDesafio}</span>
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={AlVolverDashboard}
              className="px-3.5 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              Volver al Dashboard
            </button>

            <button
              type="submit"
              disabled={ValidandoDesafio}
              className="px-4 py-2 bg-[#1b4332] hover:bg-[#143225] text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{ValidandoDesafio ? 'Verificando...' : 'Desbloquear Configuración'}</span>
            </button>
          </div>
        </form>
      </div>
    );
  }

  // ============================================================================
  // RENDER: PANEL PRINCIPAL DESBLOQUEADO
  // ============================================================================
  return (
    <div className="space-y-5">
      {/* Encabezado del Panel de Configuracion */}
      <div className="bg-white p-5 rounded-xl border border-slate-300 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase bg-emerald-100 text-emerald-800 rounded">
              Honduras • Edición Ganadera
            </span>
            <span className="text-xs font-medium text-slate-500">
              Autenticado como: <strong className="text-slate-800">{UsuarioActual?.NombreUsuario || 'Admin'}</strong>
            </span>
          </div>
          <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Sliders className="w-5 h-5 text-[#1b4332]" />
            <span>Configuración del Sistema y Parámetros Operativos</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Gestione la moneda hondureña (Lempiras), integración con base de datos en la nube y respaldos seguros.
          </p>
        </div>

        {/* Selector de Sub-pestañas */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 border border-slate-200 rounded-lg shrink-0 overflow-x-auto">
          <button
            type="button"
            onClick={() => EstablecerSubPestanaActiva('Finanzas')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
              SubPestanaActiva === 'Finanzas'
                ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Coins className="w-3.5 h-3.5 text-emerald-700" />
            <span>Finanzas y Parámetros</span>
          </button>

          <button
            type="button"
            onClick={() => {
              EstablecerSubPestanaActiva('Postgre');
              if (TablasPostgre.length === 0) {
                ManejarInspeccionarTablas();
              }
            }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
              SubPestanaActiva === 'Postgre'
                ? 'bg-white text-blue-900 shadow-xs border border-blue-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Server className="w-3.5 h-3.5 text-blue-600" />
            <span>Base de Datos PostgreSQL</span>
          </button>

          <button
            type="button"
            onClick={() => EstablecerSubPestanaActiva('Supabase')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
              SubPestanaActiva === 'Supabase'
                ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Database className="w-3.5 h-3.5 text-[#3ecf8e]" />
            <span>Base de Datos Supabase</span>
          </button>

          <button
            type="button"
            onClick={() => EstablecerSubPestanaActiva('Respaldo')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
              SubPestanaActiva === 'Respaldo'
                ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600" />
            <span>Respaldo e Importación</span>
          </button>

          <button
            type="button"
            onClick={() => EstablecerSubPestanaActiva('SesionesWeb')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
              SubPestanaActiva === 'SesionesWeb'
                ? 'bg-white text-emerald-900 shadow-xs border border-emerald-300 font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Radio className="w-3.5 h-3.5 text-emerald-600 animate-pulse" />
            <span>Servidor Web & Radmin</span>
          </button>
        </div>
      </div>

      {/* ============================================================================
          SUB-PESTAÑA 1: FINANZAS, MONEDA DE HONDURAS Y PARAMETROS ZOOTECNICOS
      ============================================================================ */}
      {SubPestanaActiva === 'Finanzas' && (
        <form onSubmit={ManejarGuardarAjustes} className="space-y-4">
          <div className="bg-white p-5 rounded-xl border border-slate-300 shadow-xs space-y-5">
            <div className="border-b border-slate-200 pb-3 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide flex items-center gap-2">
                  <Coins className="w-4 h-4 text-emerald-700" />
                  <span>Moneda del Software (Mercado de Honduras)</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Establezca el símbolo monetario que se visualizará en raciones de alimentación, inventario de insumos y transacciones comerciales de ganado.
                </p>
              </div>

              <span className="text-xs px-2.5 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-md font-semibold">
                Activo: {SimboloMoneda}
              </span>
            </div>

            {/* Opciones Rápidas de Moneda */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                Seleccione la Moneda Operativa
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {/* L (Lempiras) */}
                <button
                  type="button"
                  onClick={() => ManejarSeleccionarMoneda('L')}
                  className={`p-3 rounded-lg border text-left transition-all cursor-pointer flex flex-col justify-between ${
                    !EsMonedaPersonalizada && SimboloMoneda === 'L'
                      ? 'border-emerald-600 bg-emerald-50/70 ring-1 ring-emerald-600 text-emerald-950 font-bold'
                      : 'border-slate-300 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-base font-extrabold font-mono">L</span>
                    <span className="text-[10px] uppercase tracking-wider bg-emerald-200/80 text-emerald-900 px-1.5 py-0.5 rounded font-bold">Oficial HN</span>
                  </div>
                  <span className="text-xs">Lempira Hondureño (L)</span>
                  <span className="text-[11px] text-slate-500 font-mono mt-1">Ej: L 1,250.00</span>
                </button>

                {/* Lps. (Lempiras alternativo) */}
                <button
                  type="button"
                  onClick={() => ManejarSeleccionarMoneda('Lps.')}
                  className={`p-3 rounded-lg border text-left transition-all cursor-pointer flex flex-col justify-between ${
                    !EsMonedaPersonalizada && SimboloMoneda === 'Lps.'
                      ? 'border-emerald-600 bg-emerald-50/70 ring-1 ring-emerald-600 text-emerald-950 font-bold'
                      : 'border-slate-300 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-base font-extrabold font-mono">Lps.</span>
                    <span className="text-[10px] uppercase tracking-wider bg-slate-200 text-slate-800 px-1.5 py-0.5 rounded font-semibold">Abrev.</span>
                  </div>
                  <span className="text-xs">Lempiras (Lps.)</span>
                  <span className="text-[11px] text-slate-500 font-mono mt-1">Ej: Lps. 1,250.00</span>
                </button>

                {/* USD ($) */}
                <button
                  type="button"
                  onClick={() => ManejarSeleccionarMoneda('$')}
                  className={`p-3 rounded-lg border text-left transition-all cursor-pointer flex flex-col justify-between ${
                    !EsMonedaPersonalizada && (SimboloMoneda === '$' || SimboloMoneda === 'USD ($)')
                      ? 'border-emerald-600 bg-emerald-50/70 ring-1 ring-emerald-600 text-emerald-950 font-bold'
                      : 'border-slate-300 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-base font-extrabold font-mono">$</span>
                    <span className="text-[10px] uppercase tracking-wider bg-slate-200 text-slate-800 px-1.5 py-0.5 rounded font-semibold">USD</span>
                  </div>
                  <span className="text-xs">Dólar Estadounidense</span>
                  <span className="text-[11px] text-slate-500 font-mono mt-1">Ej: $ 1,250.00</span>
                </button>

                {/* Personalizada */}
                <button
                  type="button"
                  onClick={() => ManejarSeleccionarMoneda('Personalizado')}
                  className={`p-3 rounded-lg border text-left transition-all cursor-pointer flex flex-col justify-between ${
                    EsMonedaPersonalizada
                      ? 'border-emerald-600 bg-emerald-50/70 ring-1 ring-emerald-600 text-emerald-950 font-bold'
                      : 'border-slate-300 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-base font-extrabold font-mono">Otro</span>
                    <span className="text-[10px] uppercase tracking-wider bg-slate-200 text-slate-800 px-1.5 py-0.5 rounded font-semibold">Manual</span>
                  </div>
                  <span className="text-xs">Símbolo Personalizado</span>
                  <span className="text-[11px] text-slate-500 font-mono mt-1">Definir libremente</span>
                </button>
              </div>

              {/* Input si es personalizada */}
              {EsMonedaPersonalizada && (
                <div className="mt-3 p-3 bg-slate-50 border border-slate-200 rounded-lg max-w-sm">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Escriba el Símbolo o Código Monetario:
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={MonedaPersonalizada}
                      onChange={(E) => {
                        const Val = E.target.value;
                        EstablecerMonedaPersonalizada(Val);
                        EstablecerSimboloMoneda(Val || 'L');
                      }}
                      placeholder="Ej: HNL, €, COP, etc."
                      maxLength={8}
                      className="w-32 px-3 py-1.5 border border-slate-300 rounded font-mono text-xs uppercase bg-white focus:outline-none focus:border-emerald-600 font-bold"
                    />
                    <span className="text-xs text-slate-500 self-center">Máximo 8 caracteres</span>
                  </div>
                </div>
              )}
            </div>

            {/* Vista Previa Contable en Vivo */}
            <div className="p-4 bg-slate-900 text-white rounded-xl space-y-2">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="text-[11px] uppercase tracking-wider text-emerald-400 font-semibold flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5" />
                  <span>Vista Previa de Visualización Financiera</span>
                </span>
                <span className="text-xs font-mono text-slate-400">es-HN</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <div className="bg-slate-800/80 p-2.5 rounded-lg border border-slate-700">
                  <span className="text-[10px] text-slate-400 block uppercase">Costo Insumo (1 kg)</span>
                  <span className="text-sm font-bold font-mono text-emerald-300">
                    {FormatearMoneda(4.50, SimboloMoneda)} / kg
                  </span>
                </div>
                <div className="bg-slate-800/80 p-2.5 rounded-lg border border-slate-700">
                  <span className="text-[10px] text-slate-400 block uppercase">Ración Diaria Lote</span>
                  <span className="text-sm font-bold font-mono text-emerald-300">
                    {FormatearMoneda(50.40, SimboloMoneda)}
                  </span>
                </div>
                <div className="bg-slate-800/80 p-2.5 rounded-lg border border-slate-700">
                  <span className="text-[10px] text-slate-400 block uppercase">Venta Novillo Reproductor</span>
                  <span className="text-sm font-bold font-mono text-emerald-300">
                    {FormatearMoneda(28500.00, SimboloMoneda)}
                  </span>
                </div>
              </div>
            </div>

            {/* Parámetros Operativos de Hacienda */}
            <div className="pt-2 border-t border-slate-200">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide mb-3 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-slate-700" />
                <span>Identidad de la Explotación Ganadera y Alertas</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nombre de la Hacienda / Ganadería
                  </label>
                  <input
                    type="text"
                    value={NombreFinca}
                    onChange={(E) => EstablecerNombreFinca(E.target.value)}
                    placeholder="Hacienda Ganadera..."
                    className="w-full px-3 py-2 border border-slate-300 text-xs rounded bg-slate-50 focus:bg-white focus:outline-none focus:border-emerald-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Umbral Alerta Stock Bajo Insumos (kg)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="50"
                    value={UmbralAlertaStock}
                    onChange={(E) => EstablecerUmbralAlertaStock(Math.max(0, Number(E.target.value) || 0))}
                    className="w-full px-3 py-2 border border-slate-300 text-xs rounded bg-slate-50 focus:bg-white focus:outline-none focus:border-emerald-600 font-mono"
                  />
                  <span className="text-[10px] text-slate-500 mt-0.5 block">Alerta en Dashboard cuando baje de esta cifra</span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                    <Scale className="w-3.5 h-3.5 text-slate-500" />
                    <span>Unidad de Peso Predeterminada</span>
                  </label>
                  <select
                    value={UnidadPeso}
                    onChange={(E) => EstablecerUnidadPeso(E.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 text-xs rounded bg-slate-50 focus:bg-white focus:outline-none focus:border-emerald-600 cursor-pointer"
                  >
                    <option value="kg">Kilogramos (kg) - Sistema Internacional</option>
                    <option value="lb">Libras (lb)</option>
                    <option value="qq">Quintales (qq - 100 lb)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Gestión de Ubicaciones / Fincas (Eliminación solo para Administradores) */}
            <div className="pt-4 border-t border-slate-200 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-emerald-800" />
                    <span>Gestión y Eliminación de Ubicaciones / Fincas</span>
                    <span className="text-[10px] font-bold text-amber-800 bg-amber-100 border border-amber-200 px-2 py-0.5 rounded">
                      Exclusivo Administradores
                    </span>
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Consulte y elimine de forma segura ubicaciones registradas o añada nuevos predios
                  </p>
                </div>

                <button
                  type="button"
                  onClick={AlAbrirCrearSitio}
                  className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer self-start sm:self-auto shadow-2xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Registrar Nueva Ubicación</span>
                </button>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-slate-600 border-b border-slate-200 font-semibold uppercase text-[10px]">
                      <th className="py-2.5 px-3">Código Ubicación</th>
                      <th className="py-2.5 px-3">Nombre de la Finca / Predio</th>
                      <th className="py-2.5 px-3">Ubicación Geográfica</th>
                      <th className="py-2.5 px-3 text-right">Superficie (Ha)</th>
                      <th className="py-2.5 px-3 text-right">Ejemplares</th>
                      <th className="py-2.5 px-3 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-slate-800">
                    {SitiosDisponibles.map((Sitio, Idx) => {
                      const ConteoBovinosSitio = Bovinos.filter(B => B.IdSitio === Sitio.IdSitio).length;
                      return (
                        <tr key={Sitio.IdSitio} className={Idx % 2 === 1 ? 'bg-slate-50/60' : 'bg-white'}>
                          <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                            {Sitio.IdSitio}
                          </td>
                          <td className="py-2.5 px-3 font-semibold text-slate-900">
                            {Sitio.NombreSitio}
                          </td>
                          <td className="py-2.5 px-3 text-slate-600">
                            {Sitio.UbicacionGeografica || 'No especificada'}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                            {Number(Sitio.SuperficieHectareas || 0).toFixed(1)} Ha
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-800 tabular-nums">
                            {ConteoBovinosSitio}
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <button
                              type="button"
                              onClick={async () => {
                                if (window.confirm(`¿Está seguro de ELIMINAR permanentemente la ubicación "${Sitio.NombreSitio}" (${Sitio.IdSitio})?\n\n¡ATENCIÓN! Se eliminarán en cascada los bovinos y registros asociados a este predio.`)) {
                                  if (AlEliminarSitio) {
                                    await AlEliminarSitio(Sitio.IdSitio);
                                    EstablecerMensajeExitoAjustes(`Ubicación "${Sitio.NombreSitio}" eliminada correctamente.`);
                                  }
                                }
                              }}
                              className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                              title="Eliminar esta ubicación (Solo Administrador)"
                            >
                              <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                              <span>Eliminar Ubicación</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {MensajeExitoAjustes && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{MensajeExitoAjustes}</span>
              </div>
            )}

            <div className="flex justify-end pt-3 border-t border-slate-200">
              <button
                type="submit"
                disabled={GuardandoAjustes}
                className="px-5 py-2.5 bg-[#1b4332] hover:bg-[#143225] text-white text-xs font-bold rounded-lg flex items-center gap-2 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{GuardandoAjustes ? 'Guardando Parámetros...' : 'Guardar Parámetros y Moneda'}</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* ============================================================================
          SUB-PESTAÑA: INTEGRACION NATIVA POSTGRESQL (CLOUD Y SELF-HOSTED)
      ============================================================================ */}
      {SubPestanaActiva === 'Postgre' && (
        <div className="space-y-5">
          {/* Tarjeta 1: Credenciales y Conector PostgreSQL */}
          <div className="bg-white p-5 rounded-xl border border-slate-300 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 pb-3 gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-800 flex items-center justify-center font-bold shrink-0">
                  <Server className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide flex items-center gap-2">
                    <span>Base de Datos Relacional PostgreSQL</span>
                    <span className="text-[10px] font-semibold text-blue-800 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded">
                      Cloud & Self-Hosted
                    </span>
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Conexión directa con Neon, Supabase, Google Cloud SQL, AWS RDS o servidores PostgreSQL autohospedados
                  </p>
                </div>
              </div>

              {/* Indicador de Estado en Vivo */}
              <div className="flex items-center gap-2">
                {EstadoConexionPostgre?.Exito ? (
                  <span className="px-2.5 py-1 text-[11px] font-bold bg-emerald-100 text-emerald-800 rounded-lg flex items-center gap-1.5 border border-emerald-200">
                    <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse"></span>
                    <span>Conectado ({EstadoConexionPostgre.LatenciaMs} ms)</span>
                  </span>
                ) : ErrorConexionPostgre ? (
                  <span className="px-2.5 py-1 text-[11px] font-bold bg-rose-100 text-rose-800 rounded-lg flex items-center gap-1.5 border border-rose-200">
                    <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                    <span>Error de Conexión</span>
                  </span>
                ) : (
                  <span className="px-2.5 py-1 text-[11px] font-semibold bg-slate-100 text-slate-600 rounded-lg border border-slate-200">
                    Sin Verificar
                  </span>
                )}
              </div>
            </div>

            {/* Plantillas Rapidas de Proveedores */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1.5">
                Plantillas Rápidas de Configuración:
              </label>
              <div className="flex flex-wrap gap-2">
                {[
                  { Id: 'Neon', Nombre: 'Neon Serverless', Desc: 'Cloud PostgreSQL' },
                  { Id: 'Supabase', Nombre: 'Supabase Pooler', Desc: 'Direct Postgres' },
                  { Id: 'CloudSql', Nombre: 'Google Cloud SQL / RDS', Desc: 'Instancia Gestionada' },
                  { Id: 'Autohospedado', Nombre: 'Servidor Propio / Local', Desc: 'localhost:5432' },
                ].map(P => (
                  <button
                    key={P.Id}
                    type="button"
                    onClick={() => ManejarAplicarPlantillaProveedor(P.Id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer flex items-center gap-1.5 ${
                      TipoProveedorPostgre === P.Id
                        ? 'bg-blue-50 border-blue-300 text-blue-900 shadow-2xs'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span>{P.Nombre}</span>
                    <span className="text-[10px] text-slate-400 font-normal">({P.Desc})</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Selector de Modo de Entrada: Cadena vs Campos */}
            <div className="flex items-center gap-2 pt-2 border-t border-slate-200">
              <span className="text-xs font-semibold text-slate-700">Modo de Configuración:</span>
              <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-xs">
                <button
                  type="button"
                  onClick={() => EstablecerModoConexionPostgre('Cadena')}
                  className={`px-2.5 py-1 rounded font-medium cursor-pointer ${
                    ModoConexionPostgre === 'Cadena' ? 'bg-white text-slate-900 shadow-2xs font-bold' : 'text-slate-600'
                  }`}
                >
                  URI / Connection String
                </button>
                <button
                  type="button"
                  onClick={() => EstablecerModoConexionPostgre('Campos')}
                  className={`px-2.5 py-1 rounded font-medium cursor-pointer ${
                    ModoConexionPostgre === 'Campos' ? 'bg-white text-slate-900 shadow-2xs font-bold' : 'text-slate-600'
                  }`}
                >
                  Parámetros Desglosados
                </button>
              </div>
            </div>

            {/* Formulario de Entrada */}
            {ModoConexionPostgre === 'Cadena' ? (
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Cadena de Conexión PostgreSQL (URI)
                </label>
                <input
                  type="text"
                  value={ConnectionStringPostgre}
                  onChange={e => EstablecerConnectionStringPostgre(e.target.value)}
                  placeholder="postgresql://usuario:contraseña@ep-xyz.us-east-2.aws.neon.tech/neondb?sslmode=require"
                  className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <p className="text-[11px] text-slate-500">
                  Soporta formatos estándar de PostgreSQL como <code className="bg-slate-100 px-1 py-0.5 rounded text-blue-900">postgres://...</code> o <code className="bg-slate-100 px-1 py-0.5 rounded text-blue-900">postgresql://...</code>. Para servicios en la nube, asegúrese de incluir <code className="font-mono text-slate-700">?sslmode=require</code>.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Host / Servidor *</label>
                  <input
                    type="text"
                    value={HostPostgre}
                    onChange={e => EstablecerHostPostgre(e.target.value)}
                    placeholder="localhost o db.ejemplo.com"
                    className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Puerto</label>
                  <input
                    type="number"
                    value={PuertoPostgre}
                    onChange={e => EstablecerPuertoPostgre(e.target.value)}
                    placeholder="5432"
                    className="w-full px-3 py-1.5 text-xs font-mono bg-slate-50 border border-slate-300 rounded text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Base de Datos *</label>
                  <input
                    type="text"
                    value={BaseDatosPostgre}
                    onChange={e => EstablecerBaseDatosPostgre(e.target.value)}
                    placeholder="agrobovino"
                    className="w-full px-3 py-1.5 text-xs font-mono bg-slate-50 border border-slate-300 rounded text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Usuario *</label>
                  <input
                    type="text"
                    value={UsuarioPostgre}
                    onChange={e => EstablecerUsuarioPostgre(e.target.value)}
                    placeholder="postgres"
                    className="w-full px-3 py-1.5 text-xs font-mono bg-slate-50 border border-slate-300 rounded text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Contraseña</label>
                  <input
                    type="password"
                    value={ClavePostgre}
                    onChange={e => EstablecerClavePostgre(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
                  />
                </div>

                <div className="flex items-center pt-5">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={SslPostgre}
                      onChange={e => EstablecerSslPostgre(e.target.checked)}
                      className="w-4 h-4 text-blue-600 rounded border-slate-300"
                    />
                    <span>Habilitar SSL / TLS Seguro</span>
                  </label>
                </div>
              </div>
            )}

            {/* Barra de Acciones de Conexion */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={ManejarProbarConexionPostgres}
                  disabled={ProbandoConexionPostgre}
                  className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold rounded-lg flex items-center gap-2 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Activity className={`w-3.5 h-3.5 ${ProbandoConexionPostgre ? 'animate-spin' : ''}`} />
                  <span>{ProbandoConexionPostgre ? 'Probando Conexión...' : 'Probar Conexión en Vivo'}</span>
                </button>

                <button
                  type="button"
                  onClick={ManejarGuardarCredencialesPostgres}
                  className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg border border-slate-300 flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5 text-slate-600" />
                  <span>Guardar Credenciales</span>
                </button>
              </div>

              <button
                type="button"
                onClick={ManejarInspeccionarTablas}
                disabled={CargandoTablasPostgre}
                className="px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                <RefreshCcw className={`w-3.5 h-3.5 ${CargandoTablasPostgre ? 'animate-spin' : ''}`} />
                <span>Inspeccionar Tablas</span>
              </button>
            </div>

            {/* Mensajes de Diagnostico */}
            {EstadoConexionPostgre?.Exito && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900 space-y-1">
                <div className="flex items-center gap-2 font-bold text-emerald-950">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Conexión exitosa a PostgreSQL</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] pt-1">
                  <div><span className="text-emerald-700">Base de Datos:</span> <strong className="font-mono">{EstadoConexionPostgre.BaseDatos}</strong></div>
                  <div><span className="text-emerald-700">Usuario:</span> <strong className="font-mono">{EstadoConexionPostgre.Usuario}</strong></div>
                  <div><span className="text-emerald-700">Latencia:</span> <strong>{EstadoConexionPostgre.LatenciaMs} ms</strong></div>
                  <div><span className="text-emerald-700">Hora Servidor:</span> <span className="font-mono">{new Date(EstadoConexionPostgre.HoraServidor).toLocaleTimeString()}</span></div>
                </div>
                <p className="text-[10px] text-emerald-800 font-mono truncate pt-1 border-t border-emerald-200/60">
                  {EstadoConexionPostgre.Version}
                </p>
              </div>
            )}

            {ErrorConexionPostgre && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-900 space-y-1">
                <div className="flex items-center gap-2 font-bold text-rose-950">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>Error de conexión con la base de datos PostgreSQL</span>
                </div>
                <p className="text-[11px] text-rose-800 font-mono leading-relaxed">
                  {ErrorConexionPostgre}
                </p>
                <p className="text-[10px] text-rose-700">
                  Verifique que la dirección del host sea accesible, que el usuario y la contraseña sean correctos, y que la lista de IPs permitidas (whitelist) en su proveedor admita conexiones externas.
                </p>
              </div>
            )}

            {MensajeSincronizacion && (
              <div className={`p-3 rounded-lg text-xs flex items-center gap-2 ${
                EsErrorSincronizacion ? 'bg-amber-50 text-amber-900 border border-amber-200' : 'bg-blue-50 text-blue-900 border border-blue-200'
              }`}>
                {EsErrorSincronizacion ? <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" /> : <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />}
                <span>{MensajeSincronizacion}</span>
              </div>
            )}
          </div>

          {/* Tarjeta 2: Gestor y Monitor de Tablas Relacionales */}
          <div className="bg-white p-5 rounded-xl border border-slate-300 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 pb-3 gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-800 flex items-center justify-center font-bold shrink-0">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                    Gestor de Tablas y Sincronización de Datos
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Inspección del estado de las 9 tablas ganaderas en SQLite local vs PostgreSQL remoto
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={ManejarSincronizarHaciaPostgres}
                  disabled={SincronizandoPostgre}
                  className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-lg shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                  title="Copiar datos locales hacia PostgreSQL"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{SincronizandoPostgre ? 'Sincronizando...' : 'Subir Todo a PostgreSQL'}</span>
                </button>

                <button
                  type="button"
                  onClick={ManejarSincronizarDesdePostgres}
                  disabled={SincronizandoPostgre}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg border border-slate-300 flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                  title="Descargar datos de PostgreSQL a SQLite local"
                >
                  <Download className="w-3.5 h-3.5 text-blue-700" />
                  <span>Importar a Local</span>
                </button>
              </div>
            </div>

            {/* Tabla de Monitoreo */}
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100/80 text-slate-600 border-b border-slate-200 font-semibold uppercase text-[10px]">
                    <th className="py-2.5 px-3">Tabla del Sistema</th>
                    <th className="py-2.5 px-3">Entidad Ganadera</th>
                    <th className="py-2.5 px-3">Estado en PostgreSQL</th>
                    <th className="py-2.5 px-3 text-right">Local (SQLite)</th>
                    <th className="py-2.5 px-3 text-right">Remoto (Postgres)</th>
                    <th className="py-2.5 px-3 text-center">Estado Sincronía</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-800">
                  {(TablasPostgre.length > 0 ? TablasPostgre : [
                    { NombreTabla: 'Sitios', ExisteRemoto: false, ConteoLocal: SitiosDisponibles.length || 2, ConteoRemoto: 0, Diferencia: 2 },
                    { NombreTabla: 'Bovinos', ExisteRemoto: false, ConteoLocal: Bovinos.length || 0, ConteoRemoto: 0, Diferencia: Bovinos.length || 0 },
                    { NombreTabla: 'OperacionesTraslado', ExisteRemoto: false, ConteoLocal: 0, ConteoRemoto: 0, Diferencia: 0 },
                    { NombreTabla: 'TransaccionesComerciales', ExisteRemoto: false, ConteoLocal: 0, ConteoRemoto: 0, Diferencia: 0 },
                    { NombreTabla: 'RegistrosAlimentacion', ExisteRemoto: false, ConteoLocal: 0, ConteoRemoto: 0, Diferencia: 0 },
                    { NombreTabla: 'ConsumosAlimentacion', ExisteRemoto: false, ConteoLocal: 0, ConteoRemoto: 0, Diferencia: 0 },
                    { NombreTabla: 'RegistrosFinancierosFinca', ExisteRemoto: false, ConteoLocal: 0, ConteoRemoto: 0, Diferencia: 0 },
                    { NombreTabla: 'RegistrosVentaLeche', ExisteRemoto: false, ConteoLocal: 0, ConteoRemoto: 0, Diferencia: 0 },
                    { NombreTabla: 'Configuracion', ExisteRemoto: false, ConteoLocal: 1, ConteoRemoto: 0, Diferencia: 1 },
                  ]).map((T, Idx) => {
                    const NombresEntidades = {
                      Sitios: 'Predios y Fincas de Explotación',
                      Bovinos: 'Inventario de Ganado con Procedencia y Linaje',
                      OperacionesTraslado: 'Guías y Movimientos de Ganado',
                      TransaccionesComerciales: 'Compras y Ventas de Bovinos',
                      RegistrosAlimentacion: 'Catálogo de Insumos y Bodega',
                      ConsumosAlimentacion: 'Raciones Servidas a Lotes',
                      RegistrosFinancierosFinca: 'Libro Contable Campesino (Ingresos/Egresos)',
                      RegistrosVentaLeche: 'Venta Diaria de Leche en Finca',
                      Configuracion: 'Parámetros del Sistema y Moneda Hondureña',
                    };

                    const EsSincronizado = T.ExisteRemoto && T.ConteoLocal === T.ConteoRemoto;

                    return (
                      <tr key={T.NombreTabla} className={Idx % 2 === 1 ? 'bg-slate-50/50' : 'bg-white'}>
                        <td className="py-2 px-3 font-mono font-bold text-slate-900">
                          {T.NombreTabla}
                        </td>
                        <td className="py-2 px-3 text-[11px] text-slate-600">
                          {NombresEntidades[T.NombreTabla] || 'Datos operativos'}
                        </td>
                        <td className="py-2 px-3">
                          {T.ExisteRemoto ? (
                            <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-100 text-emerald-800 rounded">
                              Tabla Creada
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 text-[10px] font-semibold bg-amber-100 text-amber-800 rounded">
                              Pendiente de Crear
                            </span>
                          )}
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-bold text-slate-900 tabular-nums">
                          {T.ConteoLocal}
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-bold text-slate-900 tabular-nums">
                          {T.ConteoRemoto}
                        </td>
                        <td className="py-2 px-3 text-center">
                          {EsSincronizado ? (
                            <span className="text-emerald-700 font-bold text-[11px] flex items-center justify-center gap-1">
                              <Check className="w-3.5 h-3.5" /> Al Día
                            </span>
                          ) : (
                            <span className="text-amber-700 font-medium text-[11px]">
                              {T.Diferencia > 0 ? `+${T.Diferencia} locales` : `${T.Diferencia} remotos`}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Tarjeta 3: Inspector de Esquema DDL y Generador SQL */}
          <div className="bg-white p-5 rounded-xl border border-slate-300 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 pb-3 gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-purple-100 text-purple-800 flex items-center justify-center font-bold shrink-0">
                  <Terminal className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                    Inspector de Esquema DDL y Generador de Tablas
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Cree las tablas de AgroBovino en su base de datos PostgreSQL con un solo clic o inspeccione el código SQL
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={ManejarAplicarEsquemaPostgres}
                  disabled={AplicandoEsquema}
                  className="px-3.5 py-1.5 bg-purple-700 hover:bg-purple-800 text-white text-xs font-bold rounded-lg shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <HardDrive className="w-3.5 h-3.5" />
                  <span>{AplicandoEsquema ? 'Creando Tablas...' : 'Crear Tablas en PostgreSQL Ahora'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (!MostrarInspectorDdl) {
                      ManejarCargarEsquemaDdl();
                    } else {
                      EstablecerMostrarInspectorDdl(false);
                    }
                  }}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-lg border border-slate-300 transition-colors cursor-pointer"
                >
                  <span>{MostrarInspectorDdl ? 'Ocultar DDL' : 'Ver Código DDL'}</span>
                </button>
              </div>
            </div>

            {MensajeEsquema && (
              <div className="p-3 bg-purple-50 border border-purple-200 rounded-lg text-xs text-purple-900 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-purple-600 shrink-0" />
                <span>{MensajeEsquema}</span>
              </div>
            )}

            {MostrarInspectorDdl && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span className="font-semibold">Script DDL PostgreSQL (9 Tablas con Claves Foráneas e Índices):</span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(EsquemaDdlPostgre);
                      EstablecerCopiadoEsquemaDdl(true);
                      setTimeout(() => EstablecerCopiadoEsquemaDdl(false), 2500);
                    }}
                    className="text-purple-700 hover:text-purple-900 font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    {CopiadoEsquemaDdl ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{CopiadoEsquemaDdl ? 'Copiado!' : 'Copiar DDL'}</span>
                  </button>
                </div>
                <pre className="p-3 bg-slate-900 text-emerald-400 font-mono text-[11px] rounded-lg max-h-64 overflow-y-auto overflow-x-auto leading-relaxed border border-slate-800">
                  {EsquemaDdlPostgre || 'Cargando script DDL de PostgreSQL...'}
                </pre>
              </div>
            )}
          </div>

          {/* Tarjeta 4: Respaldo Rápido y Restauración SQL Directa */}
          <div className="bg-white p-5 rounded-xl border border-slate-300 shadow-xs space-y-4">
            <div className="border-b border-slate-200 pb-3">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-blue-700" />
                <span>Respaldo Rápido y Restauración SQL para PostgreSQL</span>
              </h3>
              <p className="text-[11px] text-slate-500">
                Descargue un volcado .sql estándar para psql/pgAdmin o ejecute sentencias de restauración
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Opcion 1: Descargar .SQL */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3 flex flex-col justify-between">
                <div>
                  <h4 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                    <Download className="w-4 h-4 text-emerald-700" />
                    <span>Descargar Volcado SQL Completo (.sql)</span>
                  </h4>
                  <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                    Exporta la estructura completa y todos los registros del hato, sitios y movimientos en un script SQL ejecutable en cualquier cliente PostgreSQL.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={ManejarDescargarRespaldoSql}
                  disabled={GenerandoRespaldoSql}
                  className="w-full px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-lg shadow-xs flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Download className="w-4 h-4" />
                  <span>{GenerandoRespaldoSql ? 'Generando Script...' : 'Descargar Archivo AgroBovino.sql'}</span>
                </button>
              </div>

              {/* Opcion 2: Restaurar SQL */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3">
                <h4 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                  <Upload className="w-4 h-4 text-blue-700" />
                  <span>Restaurar o Ejecutar Script SQL en PostgreSQL</span>
                </h4>
                <textarea
                  value={TextoSqlRestaurar}
                  onChange={e => EstablecerTextoSqlRestaurar(e.target.value)}
                  placeholder="Pegue aquí el contenido de un script .sql para ejecutarlo en la base de datos PostgreSQL conectada..."
                  rows={3}
                  className="w-full p-2 text-xs font-mono bg-white border border-slate-300 rounded focus:outline-none focus:border-blue-600"
                />
                <button
                  type="button"
                  onClick={ManejarRestaurarScriptSql}
                  disabled={RestaurandoSql || !TextoSqlRestaurar.trim()}
                  className="w-full px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold rounded-lg shadow-xs flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Server className="w-4 h-4" />
                  <span>{RestaurandoSql ? 'Ejecutando SQL...' : 'Ejecutar Script en PostgreSQL'}</span>
                </button>
              </div>
            </div>

            {MensajeRespaldoPostgre && (
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-xs text-blue-900 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
                <span>{MensajeRespaldoPostgre}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================================================================
          SUB-PESTAÑA 2: INTEGRACION SUPABASE DATABASE (POSTGRESQL CLOUD)
      ============================================================================ */}
      {SubPestanaActiva === 'Supabase' && (
        <div className="bg-white p-5 rounded-xl border border-slate-300 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 pb-3 gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded bg-[#3ecf8e] text-slate-900 flex items-center justify-center font-bold">
                <Database className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                  Integración con Supabase Database (PostgreSQL Cloud)
                </h2>
                <p className="text-[11px] text-slate-500">
                  Persistencia remota en la nube sincronizada con la base de datos SQLite local
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={ManejarCopiarDdlSupabase}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-lg border border-slate-300 transition-colors cursor-pointer self-start sm:self-auto"
            >
              {CopiadoDdl ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{CopiadoDdl ? 'Esquema Copiado!' : 'Copiar Esquema DDL SQL'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                URL del Proyecto Supabase (Project URL)
              </label>
              <input
                type="text"
                value={UrlSupabase}
                onChange={(E) => EstablecerUrlSupabase(E.target.value)}
                placeholder="https://xyzcompany.supabase.co"
                className="w-full px-3 py-2 border border-slate-300 text-xs font-mono bg-slate-50 focus:bg-white focus:outline-none focus:border-emerald-600 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Anon Public API Key / Service Key
              </label>
              <input
                type="password"
                value={ClaveSupabase}
                onChange={(E) => EstablecerClaveSupabase(E.target.value)}
                placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6..."
                className="w-full px-3 py-2 border border-slate-300 text-xs font-mono bg-slate-50 focus:bg-white focus:outline-none focus:border-emerald-600 rounded-lg"
              />
            </div>
          </div>

          {EstadoSupabase && (
            <div
              className={`p-3 rounded-lg text-xs flex items-center gap-2 ${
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
              * La sincronización permite consultar o respaldar el censo de ganado e insumos directamente en la nube.
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={ManejarProbarSupabase}
                disabled={ProbandoSupabase}
                className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-white text-xs font-medium rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Cloud className="w-3.5 h-3.5 text-emerald-400" />
                {ProbandoSupabase ? 'Verificando...' : 'Probar Conexión'}
              </button>
              <button
                type="button"
                onClick={ManejarSincronizarSupabase}
                disabled={SincronizandoSupabase}
                className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shadow-xs"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${SincronizandoSupabase ? 'animate-spin' : ''}`} />
                {SincronizandoSupabase ? 'Sincronizando...' : 'Sincronizar Datos'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================================
          SUB-PESTAÑA 3: RESPALDO E IMPORTACION DE DATOS (EXCEL / JSON)
      ============================================================================ */}
      {SubPestanaActiva === 'Respaldo' && (
        <div className="space-y-4">
          {/* Herramientas de Excel (.xlsx) */}
          <div className="bg-white p-5 rounded-xl border border-slate-300 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 pb-3 gap-2">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-emerald-100 text-emerald-800 rounded-lg">
                  <FileSpreadsheet className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-xs font-bold text-slate-900 uppercase">
                    Intercambio y Exportación de Archivos Microsoft Excel (.xlsx)
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Censos ganaderos, reportes de pesaje, historial clínico y alertas oficiales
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
                      EstablecerMensajeEstadoRespaldo(Err.message);
                      EstablecerEsErrorRespaldo(true);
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
                        NombreSitio: NombreFinca || 'Respaldo_Completo_Excel',
                      });
                    } finally {
                      EstablecerExportandoExcel(false);
                    }
                  }}
                  disabled={ExportandoExcel}
                  className="px-3.5 py-1.5 text-xs font-semibold bg-emerald-700 hover:bg-emerald-600 text-white rounded-lg flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>{ExportandoExcel ? 'Exportando...' : 'Exportar Censo a Excel'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => EstablecerMostrarModalExcel(true)}
                  className="px-3.5 py-1.5 text-xs font-semibold bg-[#1b4332] hover:bg-[#143225] text-white rounded-lg flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Importar desde Excel</span>
                </button>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Descargue una copia de la base de datos en formato Excel compatible con hojas de cálculo ganaderas o cargue planillas de pesajes y censos masivos mediante el importador inteligente.
            </p>
          </div>

          {/* Respaldo Completo en Formato JSON */}
          <div className="bg-white p-5 rounded-xl border border-slate-300 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-emerald-700" />
                <h2 className="text-xs font-bold text-slate-900 uppercase">
                  Respaldo Completo del Sistema (JSON)
                </h2>
              </div>
              <button
                type="button"
                onClick={ManejarDescargarRespaldoJson}
                className="px-3.5 py-1.5 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white rounded-lg flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-emerald-400" />
                <span>Descargar Copia de Seguridad JSON</span>
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Restauración o Carga Directa de Catálogo (JSON)
              </label>
              <textarea
                value={TextoPegadoJson}
                onChange={(E) => EstablecerTextoPegadoJson(E.target.value)}
                placeholder="Pegue aquí el texto JSON para procesar ejemplares o restaurar datos..."
                rows={5}
                className="w-full px-3 py-2 border border-slate-300 text-xs font-mono bg-slate-50 focus:bg-white focus:outline-none focus:border-emerald-600 rounded-lg"
              />
            </div>

            {MensajeEstadoRespaldo && (
              <div
                className={`p-3 rounded-lg text-xs flex items-center gap-2 ${
                  EsErrorRespaldo
                    ? 'bg-red-50 text-red-800 border border-red-200'
                    : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                }`}
              >
                {EsErrorRespaldo ? (
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                )}
                <span>{MensajeEstadoRespaldo}</span>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={ProcesarImportacionJson}
                disabled={!TextoPegadoJson.trim()}
                className="px-4 py-2 bg-[#1b4332] hover:bg-[#143225] text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Importar y Procesar JSON</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SUB-PESTAÑA 5: SERVIDOR WEB, RADMIN VPN Y MONITOREO DE SESIONES */}
      {SubPestanaActiva === 'SesionesWeb' && (
        <PanelSesionesWeb UsuarioActual={UsuarioActual} />
      )}

      {/* Modal de Importacion Excel */}
      {MostrarModalExcel && (
        <ModalImportarExcel
          AlCerrar={() => EstablecerMostrarModalExcel(false)}
          AlImportarExitoso={(Nuevos) => {
            if (AlCargarBovinosNuevos) {
              AlCargarBovinosNuevos(Nuevos);
            }
            EstablecerMostrarModalExcel(false);
          }}
          SitiosDisponibles={SitiosDisponibles}
        />
      )}
    </div>
  );
}
