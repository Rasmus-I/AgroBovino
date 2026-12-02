// AgroBovino - Modal de Configuracion de Cuenta y Gestion de Aprobaciones
// Reglas de Codificacion NASA: PascalCase estricto, sin guiones bajos, sin tildes, espanol tecnico

import React, { useState, useEffect } from 'react';
import { User, Key, Mail, Shield, Check, X, AlertCircle, CheckCircle2, UserCheck, UserX, Clock, Users } from 'lucide-react';
import { ClienteApiRest } from '../servicios/ClienteApiRest.js';

export function ModalConfiguracionCuenta({
  UsuarioActual,
  AlCerrar,
  AlActualizarUsuario,
  SitiosDisponibles = [],
  PestanaInicial = 'Perfil',
  AlActualizarAprobaciones,
}) {
  const [PestanaActiva, EstablecerPestanaActiva] = useState(PestanaInicial);
  const [NombreCompleto, EstablecerNombreCompleto] = useState(UsuarioActual?.NombreCompleto || '');
  const [NombreUsuario, EstablecerNombreUsuario] = useState(UsuarioActual?.NombreUsuario || '');
  const [ClaveActual, EstablecerClaveActual] = useState('');
  const [NuevaClave, EstablecerNuevaClave] = useState('');
  const [ConfirmarClave, EstablecerConfirmarClave] = useState('');
  const [IdSitioPredeterminado, EstablecerIdSitioPredeterminado] = useState(
    UsuarioActual?.IdSitioPredeterminado || SitiosDisponibles[0]?.IdSitio || 'SITIO-01'
  );
  const [ErrorMensaje, EstablecerErrorMensaje] = useState('');
  const [MensajeExito, EstablecerMensajeExito] = useState('');
  const [Guardando, EstablecerGuardando] = useState(false);

  // Estados para la administracion de operadores
  const [ListaUsuarios, EstablecerListaUsuarios] = useState([]);
  const [CargandoUsuarios, EstablecerCargandoUsuarios] = useState(false);

  const EsGanadero = UsuarioActual?.RolUsuario === 'Ganadero';
  const EsAdministrador = UsuarioActual?.RolUsuario === 'Administrador';
  const PuedeGestionarUsuarios = EsGanadero || EsAdministrador;

  const CargarUsuariosSistema = async () => {
    if (!PuedeGestionarUsuarios) return;
    try {
      EstablecerCargandoUsuarios(true);
      const Usuarios = await ClienteApiRest.ListarUsuarios();
      EstablecerListaUsuarios(Usuarios);
      if (AlActualizarAprobaciones) {
        const Pendientes = Usuarios.filter((U) => Number(U.Activo) === 0).length;
        AlActualizarAprobaciones(Pendientes);
      }
    } catch (ErrorCarga) {
      console.warn('Error al cargar lista de usuarios:', ErrorCarga);
    } finally {
      EstablecerCargandoUsuarios(false);
    }
  };

  useEffect(() => {
    if (PuedeGestionarUsuarios) {
      CargarUsuariosSistema();
    }
  }, [PuedeGestionarUsuarios]);

  const ManejarGuardarPerfil = async (Evento) => {
    Evento.preventDefault();
    EstablecerErrorMensaje('');
    EstablecerMensajeExito('');

    if (NuevaClave && NuevaClave !== ConfirmarClave) {
      EstablecerErrorMensaje('La nueva contrasena y su confirmacion no coinciden');
      return;
    }

    EstablecerGuardando(true);

    try {
      const UsuarioActualizado = await ClienteApiRest.ActualizarPerfil({
        IdUsuario: UsuarioActual.IdUsuario,
        NombreCompleto: NombreCompleto.trim(),
        NombreUsuario: NombreUsuario.trim().toLowerCase(),
        ClaveAccesoActual: ClaveActual,
        NuevaClaveAcceso: NuevaClave || undefined,
        IdSitioPredeterminado,
      });

      EstablecerMensajeExito('Datos de cuenta actualizados correctamente');
      AlActualizarUsuario(UsuarioActualizado);
      setTimeout(() => {
        AlCerrar();
      }, 1000);
    } catch (ErrorAct) {
      EstablecerErrorMensaje(ErrorAct.message || 'Error al actualizar cuenta');
    } finally {
      EstablecerGuardando(false);
    }
  };

  const ManejarAprobarOperador = async (IdUsuario) => {
    EstablecerErrorMensaje('');
    EstablecerMensajeExito('');
    try {
      await ClienteApiRest.AprobarUsuario(IdUsuario, true);
      EstablecerMensajeExito('Operador aprobado y habilitado para iniciar sesion');
      await CargarUsuariosSistema();
    } catch (ErrorAprobacion) {
      EstablecerErrorMensaje(ErrorAprobacion.message || 'Error al aprobar operador');
    }
  };

  const ManejarDesactivarOperador = async (IdUsuario) => {
    EstablecerErrorMensaje('');
    EstablecerMensajeExito('');
    try {
      await ClienteApiRest.AprobarUsuario(IdUsuario, false);
      EstablecerMensajeExito('Acceso de operador revocado');
      await CargarUsuariosSistema();
    } catch (ErrorDesact) {
      EstablecerErrorMensaje(ErrorDesact.message || 'Error al desactivar operador');
    }
  };

  const ManejarEliminarOperador = async (IdUsuario) => {
    if (!window.confirm('Desea eliminar la cuenta de este operador?')) return;
    EstablecerErrorMensaje('');
    EstablecerMensajeExito('');
    try {
      await ClienteApiRest.EliminarUsuario(IdUsuario);
      EstablecerMensajeExito('Cuenta de operador eliminada');
      await CargarUsuariosSistema();
    } catch (ErrorElim) {
      EstablecerErrorMensaje(ErrorElim.message || 'Error al eliminar usuario');
    }
  };

  const ManejarCambiarRol = async (Usuario) => {
    const RolNuevo = Usuario.RolUsuario === 'Administrador' ? 'Operador' : 'Administrador';
    EstablecerErrorMensaje('');
    EstablecerMensajeExito('');
    try {
      await ClienteApiRest.ActualizarRolUsuario(Usuario.IdUsuario, RolNuevo);
      EstablecerMensajeExito(`${Usuario.NombreCompleto} ahora tiene el rol ${RolNuevo}`);
      await CargarUsuariosSistema();
    } catch (ErrorRol) {
      EstablecerErrorMensaje(ErrorRol.message || 'No fue posible cambiar el rol');
    }
  };

  const EsCuentaProtegida = (U) => {
    const Id = (U.IdUsuario || '').toUpperCase();
    const Nombre = (U.NombreUsuario || '').toLowerCase();
    const Correo = (U.CorreoElectronico || '').toLowerCase();
    return Id === 'USR-QKTHR' || Nombre === 'qkthr' || Correo === 'qkthr@finca.com';
  };

  const UsuariosPendientes = ListaUsuarios.filter((U) => Number(U.Activo) === 0 && !EsCuentaProtegida(U));
  const UsuariosActivos = ListaUsuarios.filter((U) => Number(U.Activo) === 1 && !EsCuentaProtegida(U));

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white border border-slate-200 w-full max-w-xl shadow-2xl flex flex-col max-h-[96dvh] sm:max-h-[90vh] rounded-2xl sm:rounded-xl overflow-hidden">
        {/* Cabecera del Modal */}
        <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <Shield className="w-4 h-4 text-emerald-400" />
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider">
                Control de Usuarios y Seguridad
              </h2>
              <p className="text-[10px] text-slate-400">
                {PuedeGestionarUsuarios
                  ? (EsGanadero ? 'Control de administradores y acceso de usuarios' : 'Aprobacion de operadores y credenciales de acceso')
                  : 'Configuracion de cuenta y seguridad de acceso'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={AlCerrar}
            className="text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Pestanas de Seleccion (solo si es Administrador) */}
        {PuedeGestionarUsuarios && (
          <div className="grid grid-cols-2 border-b border-slate-200 bg-slate-100 text-xs font-semibold shrink-0">
            <button
              type="button"
              onClick={() => {
                EstablecerPestanaActiva('Perfil');
                EstablecerErrorMensaje('');
                EstablecerMensajeExito('');
              }}
              className={`py-2.5 px-4 text-center border-b-2 flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                PestanaActiva === 'Perfil'
                  ? 'border-emerald-700 text-emerald-800 bg-white font-bold'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Mi Cuenta y Clave</span>
            </button>
            <button
              type="button"
              onClick={() => {
                EstablecerPestanaActiva('Usuarios');
                EstablecerErrorMensaje('');
                EstablecerMensajeExito('');
              }}
              className={`py-2.5 px-4 text-center border-b-2 flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                PestanaActiva === 'Usuarios'
                  ? 'border-emerald-700 text-emerald-800 bg-white font-bold'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>{EsGanadero ? 'Usuarios y Administradores' : 'Aprobacion de Operadores'}</span>
              {UsuariosPendientes.length > 0 && (
                <span className="px-1.5 py-0.2 bg-amber-500 text-slate-950 rounded-full text-[10px] font-extrabold">
                  {UsuariosPendientes.length}
                </span>
              )}
            </button>
          </div>
        )}

        {/* Mensajes de Alerta */}
        <div className="px-5 pt-4 shrink-0">
          {ErrorMensaje && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{ErrorMensaje}</span>
            </div>
          )}

          {MensajeExito && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{MensajeExito}</span>
            </div>
          )}
        </div>

        {/* Contenido con Scroll */}
        <div className="p-5 overflow-y-auto space-y-4">
          {PestanaActiva === 'Perfil' ? (
            <form onSubmit={ManejarGuardarPerfil} className="space-y-4">
              {!UsuarioActual?.TieneClaveConfigurada && (
                <div className="p-3 bg-amber-50 border border-amber-200 text-amber-800 text-xs rounded">
                  <p className="font-semibold">Atencion: Cuenta sin Contrasena</p>
                  <p className="text-[11px] mt-0.5">
                    Esta utilizando la cuenta de administrador inicial sin clave. Se recomienda establecer una contrasena para proteger el sistema.
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Correo Electronico
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      disabled
                      value={UsuarioActual?.CorreoElectronico || ''}
                      className="w-full pl-9 pr-3 py-2 border border-slate-200 bg-slate-100 text-slate-500 text-xs cursor-not-allowed"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nombre de Usuario
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={NombreUsuario}
                      onChange={(E) => EstablecerNombreUsuario(E.target.value)}
                      placeholder="qkthr o nombre_usuario"
                      className="w-full pl-9 pr-3 py-2 border border-slate-300 text-xs focus:outline-none focus:border-emerald-600 bg-slate-50 focus:bg-white"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nombre Completo del Operador / Administrador
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    required
                    value={NombreCompleto}
                    onChange={(E) => EstablecerNombreCompleto(E.target.value)}
                    className="w-full pl-9 pr-3 py-2 border border-slate-300 text-xs focus:outline-none focus:border-emerald-600 bg-slate-50 focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Sitio / Finca Predeterminada
                </label>
                <select
                  value={IdSitioPredeterminado}
                  onChange={(E) => EstablecerIdSitioPredeterminado(E.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 text-xs focus:outline-none focus:border-emerald-600 bg-slate-50 focus:bg-white cursor-pointer"
                >
                  {SitiosDisponibles.map((Sitio) => (
                    <option key={Sitio.IdSitio} value={Sitio.IdSitio}>
                      {Sitio.NombreSitio} ({Sitio.IdSitio})
                    </option>
                  ))}
                </select>
              </div>

              <div className="border-t border-slate-200 pt-3 space-y-3">
                <h3 className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                  <Key className="w-3.5 h-3.5 text-slate-600" />
                  Actualizacion de Contrasena
                </h3>

                {UsuarioActual?.TieneClaveConfigurada && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Contrasena Actual
                    </label>
                    <input
                      type="password"
                      value={ClaveActual}
                      onChange={(E) => EstablecerClaveActual(E.target.value)}
                      placeholder="Ingrese contrasena actual para verificar"
                      className="w-full px-3 py-2 border border-slate-300 text-xs focus:outline-none focus:border-emerald-600 bg-slate-50 focus:bg-white"
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Nueva Contrasena
                    </label>
                    <input
                      type="password"
                      value={NuevaClave}
                      onChange={(E) => EstablecerNuevaClave(E.target.value)}
                      placeholder="Dejar vacio para no cambiar"
                      className="w-full px-3 py-2 border border-slate-300 text-xs focus:outline-none focus:border-emerald-600 bg-slate-50 focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Confirmar Nueva Contrasena
                    </label>
                    <input
                      type="password"
                      value={ConfirmarClave}
                      onChange={(E) => EstablecerConfirmarClave(E.target.value)}
                      placeholder="Repetir nueva contrasena"
                      className="w-full px-3 py-2 border border-slate-300 text-xs focus:outline-none focus:border-emerald-600 bg-slate-50 focus:bg-white"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={AlCerrar}
                  className="px-3 py-2 border border-slate-300 text-slate-600 hover:bg-slate-100 text-xs font-medium transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={Guardando}
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Check className="w-3.5 h-3.5" />
                  {Guardando ? 'Guardando...' : 'Guardar Cambios'}
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                <div>
                  <h3 className="text-xs font-bold text-slate-800">
                    {EsGanadero ? 'Usuarios y Administradores' : 'Solicitudes de Operadores y Control de Acceso'}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {EsGanadero
                      ? 'Asigne o revoque el rol de Administrador y revise las solicitudes de acceso.'
                      : 'Los operadores auto-registrados requieren autorizacion explicita para acceder.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={CargarUsuariosSistema}
                  className="text-[11px] px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 rounded cursor-pointer"
                >
                  Actualizar Lista
                </button>
              </div>

              {/* Seccion 1: Solicitudes Pendientes */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Clock className="w-4 h-4 text-amber-600" />
                  <span className="text-xs font-bold text-slate-900">
                    Pendientes de Aprobacion ({UsuariosPendientes.length})
                  </span>
                </div>

                {UsuariosPendientes.length === 0 ? (
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded text-center text-slate-500 text-xs">
                    No hay solicitudes pendientes de autorizacion en este momento.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {UsuariosPendientes.map((Usuario) => (
                      <div
                        key={Usuario.IdUsuario}
                        className="p-3 bg-amber-50/70 border border-amber-200 rounded flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs text-slate-900">
                              {Usuario.NombreCompleto}
                            </span>
                            <span className="px-1.5 py-0.2 bg-amber-200 text-amber-900 text-[10px] font-bold rounded">
                              Pendiente
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-600 mt-0.5 space-x-2">
                            <span>Usuario: <strong>{Usuario.NombreUsuario || 'N/A'}</strong></span>
                            <span>&bull;</span>
                            <span>Correo: {Usuario.CorreoElectronico}</span>
                            <span>&bull;</span>
                            <span>Finca: {Usuario.IdSitioPredeterminado || 'General'}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => ManejarAprobarOperador(Usuario.IdUsuario)}
                            className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-semibold flex items-center gap-1 cursor-pointer shadow-xs transition-colors"
                          >
                            <UserCheck className="w-3.5 h-3.5" />
                            <span>Aprobar Acceso</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => ManejarEliminarOperador(Usuario.IdUsuario)}
                            className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded text-xs font-medium flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <UserX className="w-3.5 h-3.5" />
                            <span>Rechazar</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Seccion 2: Cuentas Activas */}
              <div className="pt-3 border-t border-slate-200">
                <div className="flex items-center gap-2 mb-2">
                  <UserCheck className="w-4 h-4 text-emerald-600" />
                  <span className="text-xs font-bold text-slate-900">
                    Cuentas Habilitadas y Activas ({UsuariosActivos.length})
                  </span>
                </div>

                <div className="divide-y divide-slate-100 border border-slate-200 rounded overflow-hidden">
                  {UsuariosActivos.map((Usuario) => (
                    <div
                      key={Usuario.IdUsuario}
                      className="p-2.5 bg-white flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900">
                            {Usuario.NombreCompleto}
                          </span>
                          <span
                            className={`px-1.5 py-0.2 text-[9px] font-bold rounded ${
                              Usuario.RolUsuario === 'Ganadero'
                                ? 'bg-amber-100 text-amber-900'
                                : Usuario.RolUsuario === 'Administrador'
                                  ? 'bg-purple-100 text-purple-900'
                                  : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {Usuario.RolUsuario}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-500 mt-0.5">
                          {Usuario.NombreUsuario ? `@${Usuario.NombreUsuario} • ` : ''}
                          {Usuario.CorreoElectronico} &bull; Finca: {Usuario.IdSitioPredeterminado || 'SITIO-01'}
                        </p>
                      </div>

                      {Usuario.IdUsuario !== 'USR-ADMIN' && Usuario.IdUsuario !== UsuarioActual?.IdUsuario && (
                        <div className="flex items-center gap-1">
                          {EsGanadero && (
                            <button
                              type="button"
                              onClick={() => ManejarCambiarRol(Usuario)}
                              className="px-2 py-1 text-[11px] text-purple-800 hover:bg-purple-50 border border-purple-200 rounded cursor-pointer"
                            >
                              {Usuario.RolUsuario === 'Administrador' ? 'Quitar admin' : 'Hacer administrador'}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => ManejarDesactivarOperador(Usuario.IdUsuario)}
                            title="Suspender acceso temporalmente"
                            className="px-2 py-1 text-[11px] text-amber-700 hover:bg-amber-50 border border-amber-200 rounded cursor-pointer"
                          >
                            Desactivar
                          </button>
                          <button
                            type="button"
                            onClick={() => ManejarEliminarOperador(Usuario.IdUsuario)}
                            title="Eliminar usuario permanentemente"
                            className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
