// AgroBovino - Aplicacion Principal de Escritorio y Gestion Ganadera (React en JavaScript)
// Reglas de Codificacion NASA: PascalCase estricto, sin guiones bajos, sin tildes, cero bloat

import React, { useState, useEffect, useCallback } from 'react';
import { BarraSuperior } from './componentes/BarraSuperior.jsx';
import { BarraLateral, ModulosNavegacion } from './componentes/BarraLateral.jsx';
import { ListadoBovinos } from './componentes/ListadoBovinos.jsx';
import { ExpedienteBovino } from './componentes/ExpedienteBovino.jsx';
import { FormularioBovino } from './componentes/FormularioBovino.jsx';
import { ControlAlimentacion } from './componentes/ControlAlimentacion.jsx';
import { Dashboard } from './componentes/Dashboard.jsx';
import { RegistroOperaciones } from './componentes/RegistroOperaciones.jsx';
import { VistaComposicionRaza } from './componentes/VistaComposicionRaza.jsx';
import { VistaHistorialClinico } from './componentes/VistaHistorialClinico.jsx';
import { ImportadorReferencias } from './componentes/ImportadorReferencias.jsx';
import { VistaConfiguracion } from './componentes/VistaConfiguracion.jsx';
import { VistaFinanzasFinca } from './componentes/VistaFinanzasFinca.jsx';
import { PantallaInicioSesion } from './componentes/PantallaInicioSesion.jsx';
import { BarraInferiorMovil } from './componentes/BarraInferiorMovil.jsx';
import { ModalCrearSitio } from './componentes/ModalCrearSitio.jsx';
import { ModalConfiguracionCuenta } from './componentes/ModalConfiguracionCuenta.jsx';
import { ClienteApiRest } from './servicios/ClienteApiRest.js';
import { PuenteElectron } from './servicios/PuenteElectron.js';
import { Truck, Wheat } from 'lucide-react';

export default function App() {
  // 1. Estado de Sesion del Usuario
  const [UsuarioActual, EstablecerUsuarioActual] = useState(null);

  // 2. Estado de Sitios u Organizaciones Ganaderas (Con soporte para vista consolidada TODOS)
  const [Sitios, EstablecerSitios] = useState([]);
  const [SitioActivoId, EstablecerSitioActivoId] = useState(() => ClienteApiRest.ObtenerSitioActivo() || 'TODOS');
  const [MostrarModalCrearSitio, EstablecerMostrarModalCrearSitio] = useState(false);
  const [MostrarModalCuenta, EstablecerMostrarModalCuenta] = useState(false);
  const [PestanaModalCuenta, EstablecerPestanaModalCuenta] = useState('Perfil');
  const [ConteoPendientesAprobacion, EstablecerConteoPendientesAprobacion] = useState(0);

  // 3. Estado de Navegacion (Las 7 secciones del sistema, iniciando en Dashboard)
  const [PestanaActiva, EstablecerPestanaActiva] = useState('Dashboard');
  const [SubPestanaManejo, EstablecerSubPestanaManejo] = useState('Alimentacion');
  const [MenuMovilAbierto, EstablecerMenuMovilAbierto] = useState(false);
  const [SidebarColapsado, EstablecerSidebarColapsado] = useState(false);

  // 4. Datos del Hato Ganadero
  const [Bovinos, EstablecerBovinos] = useState([]);
  const [Alimentos, EstablecerAlimentos] = useState([]);
  const [BovinoSeleccionado, EstablecerBovinoSeleccionado] = useState(null);
  const [MostrarModalNuevo, EstablecerMostrarModalNuevo] = useState(false);
  const [Cargando, EstablecerCargando] = useState(true);

  // 5. Estado de Configuracion Global del Sistema (Honduras: Lempiras por defecto)
  const [ConfiguracionSistema, EstablecerConfiguracionSistema] = useState({
    SimboloMoneda: 'L',
    NombreMoneda: 'Lempira Hondureño',
    UmbralAlertaStock: '1000',
    NombreFinca: 'Hacienda Ganadera El Paraíso',
    UnidadPeso: 'kg',
  });

  useEffect(() => {
    ClienteApiRest.ObtenerConfiguracionSistema().then((Config) => {
      if (Config) {
        EstablecerConfiguracionSistema(Config);
      }
    });
  }, []);

  // Actualizar conteo de solicitudes pendientes para administradores
  const ActualizarConteoPendientes = useCallback(async () => {
    if (['Administrador', 'Ganadero'].includes(UsuarioActual?.RolUsuario)) {
      try {
        const Usuarios = await ClienteApiRest.ListarUsuarios();
        const Pendientes = Usuarios.filter(U => Number(U.Activo) === 0).length;
        EstablecerConteoPendientesAprobacion(Pendientes);
      } catch (ErrorCont) {
        console.warn('Aviso de conteo de operadores:', ErrorCont);
      }
    }
  }, [UsuarioActual]);

  useEffect(() => {
    ActualizarConteoPendientes();
  }, [ActualizarConteoPendientes]);

  // Cargar Sitios Disponibles
  const CargarSitios = useCallback(async () => {
    try {
      const ListaSitios = await ClienteApiRest.ListarSitios();
      EstablecerSitios(ListaSitios);
      return ListaSitios;
    } catch (ErrorSitios) {
      console.error('Error al cargar lista de sitios:', ErrorSitios);
      return [];
    }
  }, []);

  // Cargar Bovinos e Insumos (Por sitio especifico o consolidado TODOS)
  const CargarDatosSitio = useCallback(async (IdSitio) => {
    try {
      EstablecerCargando(true);
      const [ListaBovinos, ListaAlimentos] = await Promise.all([
        ClienteApiRest.ListarBovinos({ IdSitio }),
        ClienteApiRest.ListarInsumosAlimentacion(IdSitio),
      ]);
      EstablecerBovinos(ListaBovinos);
      EstablecerAlimentos(ListaAlimentos);
    } catch (ErrorCarga) {
      console.error('Error al cargar datos del sitio o consolidado:', ErrorCarga);
    } finally {
      EstablecerCargando(false);
    }
  }, []);

  // Inicializacion global
  useEffect(() => {
    const Inicializar = async () => {
      const ListaSitios = await CargarSitios();
      const SitioInicial = ClienteApiRest.ObtenerSitioActivo() || 'TODOS';
      EstablecerSitioActivoId(SitioInicial);
      await CargarDatosSitio(SitioInicial);
    };
    Inicializar();
  }, [CargarSitios, CargarDatosSitio]);

  // Cambio de Sitio o seleccion de Consolidado desde la cabecera
  const ManejarCambiarSitio = async (NuevoSitioId) => {
    EstablecerSitioActivoId(NuevoSitioId);
    ClienteApiRest.EstablecerSitioActivo(NuevoSitioId);
    EstablecerBovinoSeleccionado(null);
    await CargarDatosSitio(NuevoSitioId);
  };

  // Creacion de un nuevo sitio
  const ManejarSitioCreado = async (NuevoSitio) => {
    EstablecerMostrarModalCrearSitio(false);
    const ListaActualizada = await CargarSitios();
    if (NuevoSitio?.IdSitio) {
      await ManejarCambiarSitio(NuevoSitio.IdSitio);
    } else if (ListaActualizada.length > 0) {
      await ManejarCambiarSitio(ListaActualizada[ListaActualizada.length - 1].IdSitio);
    }
  };

  // Eliminación de una ubicación (Solo Administradores)
  const ManejarEliminarSitio = async (IdSitioAEliminar) => {
    try {
      await ClienteApiRest.EliminarSitio(IdSitioAEliminar);
      const ListaActualizada = await CargarSitios();
      if (SitioActivoId === IdSitioAEliminar) {
        const NuevoSitio = ListaActualizada[0]?.IdSitio || 'TODOS';
        await ManejarCambiarSitio(NuevoSitio);
      } else {
        await CargarDatosSitio(SitioActivoId);
      }
    } catch (ErrorElim) {
      console.error('Error al eliminar sitio:', ErrorElim);
    }
  };

  // Autenticacion del usuario (recibe el sitio seleccionado en la pantalla de inicio)
  const ManejarAutenticacion = (Usuario, SitioSeleccionadoId) => {
    EstablecerUsuarioActual(Usuario);
    const SitioAActivar = SitioSeleccionadoId || Usuario.IdSitioPredeterminado || 'TODOS';
    ManejarCambiarSitio(SitioAActivar);
  };

  const ManejarCerrarSesion = () => {
    ClienteApiRest.CerrarSesion();
    EstablecerUsuarioActual(null);
    EstablecerBovinoSeleccionado(null);
  };

  // Operaciones de Bovinos
  const ManejarGuardarNuevoBovino = async (NuevoBovino) => {
    const IdSitioFinal = NuevoBovino.IdSitio || (SitioActivoId !== 'TODOS' ? SitioActivoId : (Sitios[0]?.IdSitio || 'SITIO-01'));
    const BovinoConSitio = {
      ...NuevoBovino,
      IdSitio: IdSitioFinal,
    };
    await ClienteApiRest.CrearBovino(BovinoConSitio);
    EstablecerMostrarModalNuevo(false);
    await CargarDatosSitio(SitioActivoId);
    EstablecerPestanaActiva('ListaBovinos');
  };

  const ManejarActualizarBovino = async (BovinoActualizado) => {
    const IdSitioFinal = BovinoActualizado.IdSitio || (SitioActivoId !== 'TODOS' ? SitioActivoId : (Sitios[0]?.IdSitio || 'SITIO-01'));
    const BovinoConSitio = {
      ...BovinoActualizado,
      IdSitio: IdSitioFinal,
    };
    await ClienteApiRest.CrearBovino(BovinoConSitio);
    EstablecerBovinoSeleccionado(BovinoConSitio);
    await CargarDatosSitio(SitioActivoId);
  };

  const ManejarEliminarBovino = async (IdArete) => {
    await ClienteApiRest.EliminarBovino(IdArete);
    if (BovinoSeleccionado?.IdArete === IdArete) {
      EstablecerBovinoSeleccionado(null);
    }
    await CargarDatosSitio(SitioActivoId);
  };

  // Operaciones de Alimentacion
  const ManejarRegistrarInsumo = async (Insumo) => {
    const IdSitioFinal = Insumo.IdSitio || (SitioActivoId !== 'TODOS' ? SitioActivoId : (Sitios[0]?.IdSitio || 'SITIO-01'));
    await ClienteApiRest.RegistrarInsumoAlimentacion({
      ...Insumo,
      IdSitio: IdSitioFinal,
    });
    await CargarDatosSitio(SitioActivoId);
  };

  const ManejarRegistrarConsumo = async (IdAlimento, Cantidad) => {
    await ClienteApiRest.RegistrarConsumoDiario(IdAlimento, Cantidad, 'Consumo registrado por operador');
    await CargarDatosSitio(SitioActivoId);
  };

  const ManejarEliminarInsumo = async (IdAlimento) => {
    await ClienteApiRest.EliminarInsumoAlimentacion(IdAlimento);
    await CargarDatosSitio(SitioActivoId);
  };

  const ManejarRegistrarTraslado = async (Traslado) => {
    const IdSitioFinal = Traslado.IdSitio || (SitioActivoId !== 'TODOS' ? SitioActivoId : (Sitios[0]?.IdSitio || 'SITIO-01'));
    await ClienteApiRest.RegistrarTraslado({
      ...Traslado,
      IdSitio: IdSitioFinal,
    });
    await CargarDatosSitio(SitioActivoId);
  };

  const ManejarEliminarTraslado = async (IdOperacion, IdArete, TrasladoObj) => {
    await ClienteApiRest.EliminarTraslado(IdOperacion, IdArete, TrasladoObj);
    await CargarDatosSitio(SitioActivoId);
  };

  const ManejarActualizarTraslado = async (TrasladoActualizado) => {
    await ClienteApiRest.ActualizarTraslado(TrasladoActualizado);
    await CargarDatosSitio(SitioActivoId);
  };

  const ManejarRegistrarTransaccion = async (Transaccion) => {
    const IdSitioFinal = Transaccion.IdSitio || (SitioActivoId !== 'TODOS' ? SitioActivoId : (Sitios[0]?.IdSitio || 'SITIO-01'));
    await ClienteApiRest.RegistrarTransaccionComercial({
      ...Transaccion,
      IdSitio: IdSitioFinal,
    });
    await CargarDatosSitio(SitioActivoId);
  };

  const ManejarCargarBovinosNuevos = async (BovinosNuevos) => {
    for (const B of BovinosNuevos) {
      const IdSitioFinal = B.IdSitio || (SitioActivoId !== 'TODOS' ? SitioActivoId : (Sitios[0]?.IdSitio || 'SITIO-01'));
      await ClienteApiRest.CrearBovino({
        ...B,
        IdSitio: IdSitioFinal,
      });
    }
    await CargarDatosSitio(SitioActivoId);
    EstablecerPestanaActiva('ListaBovinos');
  };

  const ManejarExportarDatos = async () => {
    const CopiaSeguridad = await ClienteApiRest.ExportarRespaldoJson();
    const ContenidoTexto = JSON.stringify(CopiaSeguridad, null, 2);
    const NombreArchivo = `RespaldoAgroBovino_${new Date().toISOString().split('T')[0]}.json`;

    await PuenteElectron.GuardarRespaldo(NombreArchivo, ContenidoTexto);
  };

  // Si no hay usuario autenticado, mostrar la pantalla de Login
  if (!UsuarioActual) {
    return (
      <PantallaInicioSesion
        AlAutenticar={ManejarAutenticacion}
        SitiosDisponibles={Sitios}
      />
    );
  }

  // Si no existen sitios registrados, permitir o requerir la creacion del primer sitio
  const RequiereCreacionSitio = Sitios.length === 0;

  const ModuloActualObj = ModulosNavegacion.find(M => M.Id === PestanaActiva);
  const TituloModuloActual = ModuloActualObj ? ModuloActualObj.Etiqueta : 'Dashboard General';

  return (
    <div className="min-h-screen bg-[#f3efe6] flex text-slate-900 font-sans antialiased overflow-hidden">
      {/* Modal Obligatorio o Manual de Creacion de Sitio */}
      {(MostrarModalCrearSitio || RequiereCreacionSitio) && (
        <ModalCrearSitio
          Obligatorio={RequiereCreacionSitio}
          AlCerrar={() => EstablecerMostrarModalCrearSitio(false)}
          AlSitioCreado={ManejarSitioCreado}
        />
      )}

      {/* Modal de Configuracion de Cuenta y Gestion de Aprobaciones */}
      {MostrarModalCuenta && (
        <ModalConfiguracionCuenta
          UsuarioActual={UsuarioActual}
          AlCerrar={() => EstablecerMostrarModalCuenta(false)}
          AlActualizarUsuario={EstablecerUsuarioActual}
          SitiosDisponibles={Sitios}
          PestanaInicial={PestanaModalCuenta}
          AlActualizarAprobaciones={EstablecerConteoPendientesAprobacion}
        />
      )}

      {/* Sidebar Izquierdo:
          - En pantallas >= 768px: Visible por defecto con botones grandes y claros
          - En pantallas < 768px: Oculto como drawer hasta pulsar 'Menu'
      */}
      <BarraLateral
        PestanaActiva={PestanaActiva}
        AlCambiarPestana={EstablecerPestanaActiva}
        TotalBovinos={Bovinos.length}
        Sitios={Sitios}
        SitioActivoId={SitioActivoId}
        AlCambiarSitio={ManejarCambiarSitio}
        AlAbrirCrearSitio={() => EstablecerMostrarModalCrearSitio(true)}
        AbiertoEnMovil={MenuMovilAbierto}
        AlCerrarMovil={() => EstablecerMenuMovilAbierto(false)}
        Colapsado={SidebarColapsado}
        AlToggleColapsar={() => EstablecerSidebarColapsado(P => !P)}
      />

      {/* Contenedor Principal Derecho (Barra Superior + Main Content) */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* Barra Superior Compacta con Control de Usuario y Menu Movil */}
        <BarraSuperior
          AlAbrirNuevoBovino={() => EstablecerMostrarModalNuevo(true)}
          AlExportarDatos={ManejarExportarDatos}
          UsuarioActual={UsuarioActual}
          AlAbrirConfiguracionCuenta={(Pestana = 'Perfil') => {
            EstablecerPestanaModalCuenta(Pestana);
            EstablecerMostrarModalCuenta(true);
          }}
          AlCerrarSesion={ManejarCerrarSesion}
          ConteoPendientesAprobacion={ConteoPendientesAprobacion}
          AlAbrirMenuMovil={() => EstablecerMenuMovilAbierto(true)}
          TituloSeccionActual={TituloModuloActual}
          SidebarColapsado={SidebarColapsado}
          AlToggleSidebar={() => EstablecerSidebarColapsado(P => !P)}
        />

        {/* Area de Contenido Principal con Auto-Scroll y Escala Fluida */}
        <main className="flex-1 min-w-0 w-full overflow-y-auto overflow-x-hidden p-2 sm:p-3 md:p-5 lg:p-6 pb-24 md:pb-6 space-y-3 sm:space-y-4 md:space-y-6 transition-all duration-150">
          <div className="w-full max-w-full min-w-0 mx-auto space-y-3 sm:space-y-4 md:space-y-6">
            {Cargando ? (
              <div className="flex items-center justify-center p-12 text-slate-500 font-medium text-xs">
                Cargando registros ganaderos...
              </div>
            ) : (
              <>
                {/* Pestana 0: Dashboard General Ejecutivo */}
                {PestanaActiva === 'Dashboard' && (
                  <Dashboard
                    Bovinos={Bovinos}
                    AlSeleccionarBovino={EstablecerBovinoSeleccionado}
                    AlNavegarPestana={EstablecerPestanaActiva}
                    AlAbrirNuevoBovino={() => EstablecerMostrarModalNuevo(true)}
                    SitiosDisponibles={Sitios}
                    AlActualizarInventario={() => CargarDatosSitio(SitioActivoId)}
                    SitioActivoNombre={
                      SitioActivoId === 'TODOS'
                        ? 'Todos los Sitios (Consolidado)'
                        : (Sitios.find(S => S.IdSitio === SitioActivoId)?.NombreSitio || 'Sitio Activo')
                    }
                  />
                )}

            {/* Pestana 1: Lista de Bovinos */}
            {PestanaActiva === 'ListaBovinos' && (
              <ListadoBovinos
                Bovinos={Bovinos}
                AlSeleccionarBovino={EstablecerBovinoSeleccionado}
                AlEliminarBovino={ManejarEliminarBovino}
                AlAbrirNuevoBovino={() => EstablecerMostrarModalNuevo(true)}
                SitiosDisponibles={Sitios}
                AlActualizarInventario={() => CargarDatosSitio(SitioActivoId)}
              />
            )}

            {/* Pestana 2: Registro de Bovino */}
            {PestanaActiva === 'RegistroBovino' && (
              <div className="bg-white p-4 rounded border border-slate-200">
                <FormularioBovino
                  AlCerrar={() => EstablecerPestanaActiva('ListaBovinos')}
                  AlGuardar={ManejarGuardarNuevoBovino}
                  SitiosDisponibles={Sitios}
                  SitioPredeterminadoId={SitioActivoId}
                />
              </div>
            )}

            {/* Pestana 3: Composicion de Raza */}
            {PestanaActiva === 'ComposicionRaza' && (
              <VistaComposicionRaza
                Bovinos={Bovinos}
                AlSeleccionarBovino={EstablecerBovinoSeleccionado}
              />
            )}

            {/* Pestana 4: Historial Clinico */}
            {PestanaActiva === 'HistorialClinico' && (
              <VistaHistorialClinico
                Bovinos={Bovinos}
                AlSeleccionarBovino={EstablecerBovinoSeleccionado}
              />
            )}

            {/* Pestana 5: Operaciones y Manejo */}
            {PestanaActiva === 'OperacionesManejo' && (
              <div className="space-y-4">
                {/* Sub-pestanas de Manejo */}
                <div className="flex items-center gap-2 border-b border-stone-300 pb-2">
                  <button
                    onClick={() => EstablecerSubPestanaManejo('Alimentacion')}
                    className={`px-3 py-1.5 rounded text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                      SubPestanaManejo === 'Alimentacion'
                        ? 'bg-[#1b4332] text-white shadow-xs'
                        : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                    }`}
                  >
                    <Wheat className="w-3.5 h-3.5" />
                    <span>Control de Alimentacion y Raciones</span>
                  </button>
                  <button
                    onClick={() => EstablecerSubPestanaManejo('Traslados')}
                    className={`px-3 py-1.5 rounded text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                      SubPestanaManejo === 'Traslados'
                        ? 'bg-[#1b4332] text-white shadow-xs'
                        : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                    }`}
                  >
                    <Truck className="w-3.5 h-3.5" />
                    <span>Traslados y Operaciones Comerciales</span>
                  </button>
                </div>

                {SubPestanaManejo === 'Alimentacion' ? (
                  <ControlAlimentacion
                    Alimentos={Alimentos}
                    Insumos={Alimentos}
                    AlRegistrarInsumo={ManejarRegistrarInsumo}
                    AlRegistrarConsumo={ManejarRegistrarConsumo}
                    AlEliminarInsumo={ManejarEliminarInsumo}
                    UsuarioActual={UsuarioActual}
                    SimboloMoneda={ConfiguracionSistema?.SimboloMoneda || 'L'}
                  />
                ) : (
                  <RegistroOperaciones
                    Bovinos={Bovinos}
                    AlRegistrarTraslado={ManejarRegistrarTraslado}
                    AlRegistrarTransaccion={ManejarRegistrarTransaccion}
                    UsuarioActual={UsuarioActual}
                    AlEliminarTraslado={ManejarEliminarTraslado}
                    AlActualizarTraslado={ManejarActualizarTraslado}
                    SimboloMoneda={ConfiguracionSistema?.SimboloMoneda || 'L'}
                  />
                )}
              </div>
            )}

            {/* Pestana 7: Finanzas de la Finca (Leche, Flujo de Caja, Estimador y Engorde) */}
            {PestanaActiva === 'FinanzasFinca' && (
              <VistaFinanzasFinca
                UsuarioActual={UsuarioActual}
                SitioActivoId={SitioActivoId}
                ConfiguracionSistema={ConfiguracionSistema}
                Bovinos={Bovinos}
              />
            )}

            {/* Pestana 8: Configuracion del Sistema, Moneda Lps, Respaldo y Supabase */}
            {PestanaActiva === 'AdministracionRespaldo' && (
              <VistaConfiguracion
                UsuarioActual={UsuarioActual}
                ConfiguracionActual={ConfiguracionSistema}
                AlActualizarConfiguracion={(NuevaCfg) => EstablecerConfiguracionSistema(NuevaCfg)}
                Bovinos={Bovinos}
                SitiosDisponibles={Sitios}
                AlEliminarSitio={ManejarEliminarSitio}
                AlAbrirCrearSitio={() => EstablecerMostrarModalCrearSitio(true)}
                AlCargarBovinosNuevos={ManejarCargarBovinosNuevos}
                AlVolverDashboard={() => EstablecerPestanaActiva('Dashboard')}
              />
            )}
          </>
        )}
          </div>
        </main>

        {/* Barra de Navegacion Inferior Optimizada para Telefonos Moviles */}
        <BarraInferiorMovil
          PestanaActiva={PestanaActiva}
          AlCambiarPestana={(Pestana) => {
            EstablecerPestanaActiva(Pestana);
            EstablecerMenuMovilAbierto(false);
          }}
          AlAbrirNuevoBovino={() => EstablecerMostrarModalNuevo(true)}
          AlAbrirMenuCompleto={() => EstablecerMenuMovilAbierto(true)}
        />
      </div>

      {/* Modal de Nuevo Bovino Flotante */}
      {MostrarModalNuevo && (
        <FormularioBovino
          AlCerrar={() => EstablecerMostrarModalNuevo(false)}
          AlGuardar={ManejarGuardarNuevoBovino}
          SitiosDisponibles={Sitios}
          SitioPredeterminadoId={SitioActivoId}
        />
      )}

      {/* Modal del Expediente Completo del Bovino */}
      {BovinoSeleccionado && (
        <ExpedienteBovino
          Bovino={BovinoSeleccionado}
          AlCerrar={() => EstablecerBovinoSeleccionado(null)}
          AlActualizarBovino={ManejarActualizarBovino}
        />
      )}
    </div>
  );
}
