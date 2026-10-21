// AgroBovino - Aplicacion Principal de Escritorio y Gestion Ganadera (React en JavaScript)
// Reglas de Codificacion NASA: PascalCase estricto, sin guiones bajos, sin tildes, cero bloat

import React, { useState, useEffect, useCallback } from 'react';
import { BarraSuperior } from './componentes/BarraSuperior.jsx';
import { ListadoBovinos } from './componentes/ListadoBovinos.jsx';
import { ExpedienteBovino } from './componentes/ExpedienteBovino.jsx';
import { FormularioBovino } from './componentes/FormularioBovino.jsx';
import { ControlAlimentacion } from './componentes/ControlAlimentacion.jsx';
import { Dashboard } from './componentes/Dashboard.jsx';
import { RegistroOperaciones } from './componentes/RegistroOperaciones.jsx';
import { VistaComposicionRaza } from './componentes/VistaComposicionRaza.jsx';
import { VistaHistorialClinico } from './componentes/VistaHistorialClinico.jsx';
import { ImportadorReferencias } from './componentes/ImportadorReferencias.jsx';
import { PantallaInicioSesion } from './componentes/PantallaInicioSesion.jsx';
import { ModalCrearSitio } from './componentes/ModalCrearSitio.jsx';
import { ModalConfiguracionCuenta } from './componentes/ModalConfiguracionCuenta.jsx';
import { ClienteApiRest } from './servicios/ClienteApiRest.js';
import { PuenteElectron } from './servicios/PuenteElectron.js';
import { Truck, Wheat } from 'lucide-react';

export default function App() {
  // 1. Estado de Sesion del Usuario
  const [UsuarioActual, EstablecerUsuarioActual] = useState(() => {
    const Sesion = ClienteApiRest.ObtenerUsuarioSesion();
    if (Sesion && Sesion.IdUsuario === 'USR-ADMIN' && Sesion.NombreUsuario === 'qkthr') {
      Sesion.NombreUsuario = 'admin';
      ClienteApiRest.GuardarUsuarioSesion(Sesion);
    }
    return Sesion;
  });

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

  // 4. Datos del Hato Ganadero
  const [Bovinos, EstablecerBovinos] = useState([]);
  const [Alimentos, EstablecerAlimentos] = useState([]);
  const [BovinoSeleccionado, EstablecerBovinoSeleccionado] = useState(null);
  const [MostrarModalNuevo, EstablecerMostrarModalNuevo] = useState(false);
  const [Cargando, EstablecerCargando] = useState(true);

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

  // Autenticacion del usuario
  const ManejarAutenticacion = (Usuario) => {
    EstablecerUsuarioActual(Usuario);
    if (Usuario.IdSitioPredeterminado) {
      ManejarCambiarSitio(Usuario.IdSitioPredeterminado);
    } else {
      ManejarCambiarSitio('TODOS');
    }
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

  const ManejarRegistrarTraslado = async (Traslado) => {
    const IdSitioFinal = Traslado.IdSitio || (SitioActivoId !== 'TODOS' ? SitioActivoId : (Sitios[0]?.IdSitio || 'SITIO-01'));
    await ClienteApiRest.RegistrarTraslado({
      ...Traslado,
      IdSitio: IdSitioFinal,
    });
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

  return (
    <div className="min-h-screen bg-[#f3efe6] flex flex-col text-slate-900 font-sans">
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

      {/* Barra Superior con Selector de Sitios, Consolidado y Menu de Usuario */}
      <BarraSuperior
        PestanaActiva={PestanaActiva}
        AlCambiarPestana={EstablecerPestanaActiva}
        AlAbrirNuevoBovino={() => EstablecerMostrarModalNuevo(true)}
        AlExportarDatos={ManejarExportarDatos}
        TotalBovinos={Bovinos.length}
        Sitios={Sitios}
        SitioActivoId={SitioActivoId}
        AlCambiarSitio={ManejarCambiarSitio}
        AlAbrirCrearSitio={() => EstablecerMostrarModalCrearSitio(true)}
        UsuarioActual={UsuarioActual}
        AlAbrirConfiguracionCuenta={(Pestana = 'Perfil') => {
          EstablecerPestanaModalCuenta(Pestana);
          EstablecerMostrarModalCuenta(true);
        }}
        AlCerrarSesion={ManejarCerrarSesion}
        ConteoPendientesAprobacion={ConteoPendientesAprobacion}
      />

      {/* Area de Contenido Principal */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 md:p-8 overflow-y-auto space-y-6 transition-all duration-200">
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
                    Insumos={Alimentos}
                    AlRegistrarInsumo={ManejarRegistrarInsumo}
                    AlRegistrarConsumo={ManejarRegistrarConsumo}
                  />
                ) : (
                  <RegistroOperaciones
                    Bovinos={Bovinos}
                    AlRegistrarTraslado={ManejarRegistrarTraslado}
                    AlRegistrarTransaccion={ManejarRegistrarTransaccion}
                  />
                )}
              </div>
            )}

            {/* Pestana 6: Administracion, Respaldo e Integracion Supabase */}
            {PestanaActiva === 'AdministracionRespaldo' && (
              <ImportadorReferencias
                AlCargarBovinosNuevos={ManejarCargarBovinosNuevos}
              />
            )}
          </>
        )}
      </main>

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
