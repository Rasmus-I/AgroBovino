// AgroBovino - Pantalla de Inicio de Sesion y Auto-Registro de Operadores
// Reglas de Codificacion NASA: PascalCase estricto, sin guiones bajos, sin tildes, espanol tecnico

import React, { useState, useEffect } from 'react';
import { 
  Shield, 
  Key, 
  Mail, 
  User, 
  Building, 
  LogIn, 
  UserPlus, 
  AlertCircle, 
  CheckCircle2, 
  KeyRound, 
  Eye, 
  EyeOff 
} from 'lucide-react';
import { ClienteApiRest } from '../servicios/ClienteApiRest.js';

export function PantallaInicioSesion({ AlAutenticar, SitiosDisponibles = [] }) {
  const [ModoPestana, EstablecerModoPestana] = useState('IniciarSesion'); // 'IniciarSesion' | 'Registro'
  const [IdentificadorAcceso, EstablecerIdentificadorAcceso] = useState(''); // Correo o Usuario
  const [Clave, EstablecerClave] = useState('');
  const [NombreCompleto, EstablecerNombreCompleto] = useState('');
  const [NombreUsuario, EstablecerNombreUsuario] = useState('');
  const [Correo, EstablecerCorreo] = useState('');
  const [IdSitioAsignado, EstablecerIdSitioAsignado] = useState(SitiosDisponibles[0]?.IdSitio || 'SITIO-01');
  const [ErrorMensaje, EstablecerErrorMensaje] = useState('');
  const [MensajeExito, EstablecerMensajeExito] = useState('');
  const [Procesando, EstablecerProcesando] = useState(false);

  // Estados para modal de solicitud de contrasena al Administrador
  const [MostrarModalClaveAdmin, EstablecerMostrarModalClaveAdmin] = useState(false);
  const [UsuarioAdminPendiente, EstablecerUsuarioAdminPendiente] = useState(null);
  const [ClaveAdminNueva, EstablecerClaveAdminNueva] = useState('');
  const [ClaveAdminConfirmar, EstablecerClaveAdminConfirmar] = useState('');
  const [MostrarClavesAdmin, EstablecerMostrarClavesAdmin] = useState(false);
  const [ErrorClaveAdmin, EstablecerErrorClaveAdmin] = useState('');
  const [GuardandoClaveAdmin, EstablecerGuardandoClaveAdmin] = useState(false);

  useEffect(() => {
    if (SitiosDisponibles.length > 0 && !IdSitioAsignado) {
      EstablecerIdSitioAsignado(SitiosDisponibles[0].IdSitio);
    }
  }, [SitiosDisponibles, IdSitioAsignado]);

  const ManejarIniciarSesion = async (Evento) => {
    if (Evento) Evento.preventDefault();
    EstablecerErrorMensaje('');
    EstablecerProcesando(true);

    try {
      const TerminoFinal = IdentificadorAcceso.trim() || 'admin@finca.com';
      const Usuario = await ClienteApiRest.IniciarSesion(TerminoFinal, Clave);

      // Si es la cuenta Administrador y por defecto no tiene contrasena configurada,
      // pedirle al usuario que asigne una contrasena:
      if (['Administrador', 'Ganadero'].includes(Usuario.RolUsuario) && !Usuario.TieneClaveConfigurada) {
        EstablecerUsuarioAdminPendiente(Usuario);
        EstablecerClaveAdminNueva('');
        EstablecerClaveAdminConfirmar('');
        EstablecerErrorClaveAdmin('');
        EstablecerMostrarModalClaveAdmin(true);
        return;
      }

      AlAutenticar(Usuario, IdSitioAsignado);
    } catch (ErrorInicio) {
      EstablecerErrorMensaje(ErrorInicio.message || 'Error al iniciar sesion');
    } finally {
      EstablecerProcesando(false);
    }
  };

  // Flujo: Entrar como Administrador (admin@finca.com, por default sin contrasena, pide asignar una)
  const ManejarAccesoAdminDirecto = async () => {
    EstablecerErrorMensaje('');
    EstablecerProcesando(true);

    try {
      // 1. Si el usuario ya escribio una clave en el formulario, intentar con esa clave
      const ClaveEscrita = Clave.trim();
      if (ClaveEscrita) {
        const Usuario = await ClienteApiRest.IniciarSesion('admin@finca.com', ClaveEscrita);
        AlAutenticar(Usuario, IdSitioAsignado);
        return;
      }

      // 2. Intentar ingresar con la cuenta por defecto (sin contrasena)
      let UsuarioAdmin;
      try {
        UsuarioAdmin = await ClienteApiRest.IniciarSesion('admin@finca.com', '');
      } catch (ErrorClave) {
        if (ErrorClave.message?.toLowerCase().includes('contrasena incorrecta')) {
          EstablecerErrorMensaje('La cuenta de Administrador ya tiene una contrasena asignada. Por favor ingrese su contrasena en el campo correspondiente.');
          EstablecerIdentificadorAcceso('admin@finca.com');
          return;
        }
        throw ErrorClave;
      }

      // 3. Si la cuenta por default no tiene contrasena, pedirle al usuario que le ponga una:
      if (!UsuarioAdmin.TieneClaveConfigurada) {
        EstablecerUsuarioAdminPendiente(UsuarioAdmin);
        EstablecerClaveAdminNueva('');
        EstablecerClaveAdminConfirmar('');
        EstablecerErrorClaveAdmin('');
        EstablecerMostrarModalClaveAdmin(true);
      } else {
        AlAutenticar(UsuarioAdmin, IdSitioAsignado);
      }
    } catch (ErrorAdmin) {
      EstablecerErrorMensaje(ErrorAdmin.message || 'No fue posible ingresar como Administrador');
    } finally {
      EstablecerProcesando(false);
    }
  };

  // Guardar la nueva contrasena definida por el usuario y acceder
  const ManejarGuardarClaveAdmin = async (Evento) => {
    if (Evento) Evento.preventDefault();
    EstablecerErrorClaveAdmin('');

    if (!ClaveAdminNueva.trim()) {
      EstablecerErrorClaveAdmin('Por favor ingrese una contrasena para la cuenta de Administrador');
      return;
    }

    if (ClaveAdminNueva.length < 3) {
      EstablecerErrorClaveAdmin('La contrasena debe tener al menos 3 caracteres');
      return;
    }

    if (ClaveAdminNueva !== ClaveAdminConfirmar) {
      EstablecerErrorClaveAdmin('Las contrasenas no coinciden');
      return;
    }

    EstablecerGuardandoClaveAdmin(true);
    try {
      const UsuarioActualizado = await ClienteApiRest.ActualizarPerfil({
        IdUsuario: UsuarioAdminPendiente?.IdUsuario || 'USR-ADMIN',
        NuevaClaveAcceso: ClaveAdminNueva,
        ClaveAccesoActual: '',
      });

      EstablecerMostrarModalClaveAdmin(false);
      AlAutenticar({
        ...UsuarioAdminPendiente,
        ...UsuarioActualizado,
        TieneClaveConfigurada: true,
      }, IdSitioAsignado);
    } catch (ErrorGuardar) {
      EstablecerErrorClaveAdmin(ErrorGuardar.message || 'Error al guardar la nueva contrasena');
    } finally {
      EstablecerGuardandoClaveAdmin(false);
    }
  };

  // Omitir por ahora y entrar con la configuracion por defecto (sin contrasena)
  const ManejarContinuarSinClaveAdmin = () => {
    EstablecerMostrarModalClaveAdmin(false);
    if (UsuarioAdminPendiente) {
      AlAutenticar(UsuarioAdminPendiente, IdSitioAsignado);
    }
  };

  const ManejarRegistroOperador = async (Evento) => {
    Evento.preventDefault();
    EstablecerErrorMensaje('');
    EstablecerMensajeExito('');

    if (!NombreCompleto.trim() || !Correo.trim()) {
      EstablecerErrorMensaje('Nombre completo y correo electronico son requeridos');
      return;
    }

    EstablecerProcesando(true);

    try {
      const Respuesta = await ClienteApiRest.RegistrarOperador({
        NombreCompleto: NombreCompleto.trim(),
        NombreUsuario: NombreUsuario.trim() || Correo.trim().split('@')[0],
        CorreoElectronico: Correo.trim(),
        ClaveAcceso: Clave,
        IdSitioPredeterminado: IdSitioAsignado,
      });

      EstablecerMensajeExito(
        Respuesta.Mensaje ||
        'Solicitud enviada exitosamente. Su cuenta requiere aprobacion del administrador para poder iniciar sesion.'
      );
      // Limpiar formulario y cambiar a pestana de login tras unos segundos
      setTimeout(() => {
        EstablecerModoPestana('IniciarSesion');
        EstablecerIdentificadorAcceso(NombreUsuario.trim() || Correo.trim());
        EstablecerClave('');
      }, 3500);
    } catch (ErrorReg) {
      EstablecerErrorMensaje(ErrorReg.message || 'Error al registrar operador');
    } finally {
      EstablecerProcesando(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f3efe6] flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md bg-white border border-slate-300 shadow-md">
        {/* Cabecera de la Ventana */}
        <div className="bg-[#1e293b] text-white px-5 py-4 border-b border-slate-700 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded bg-emerald-600 flex items-center justify-center font-bold text-white shadow-sm">
              AB
            </div>
            <div>
              <h1 className="text-sm font-semibold tracking-wide uppercase">AgroBovino Desktop</h1>
              <p className="text-[11px] text-slate-400">Sistema de Manejo y Trazabilidad Bovina</p>
            </div>
          </div>
          <span className="text-[10px] px-2 py-0.5 bg-slate-800 text-slate-300 font-mono border border-slate-700">
            v2.4
          </span>
        </div>

        {/* Pestanas de Seleccion de Flujo */}
        <div className="grid grid-cols-2 border-b border-slate-200 bg-slate-50 text-xs font-semibold">
          <button
            type="button"
            onClick={() => {
              EstablecerModoPestana('IniciarSesion');
              EstablecerErrorMensaje('');
            }}
            className={`py-3 text-center border-b-2 flex items-center justify-center gap-1.5 transition-colors ${
              ModoPestana === 'IniciarSesion'
                ? 'border-emerald-700 text-emerald-800 bg-white'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <LogIn className="w-3.5 h-3.5" />
            Iniciar Sesion
          </button>
          <button
            type="button"
            onClick={() => {
              EstablecerModoPestana('Registro');
              EstablecerErrorMensaje('');
            }}
            className={`py-3 text-center border-b-2 flex items-center justify-center gap-1.5 transition-colors ${
              ModoPestana === 'Registro'
                ? 'border-emerald-700 text-emerald-800 bg-white'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            Auto-Registro Operador
          </button>
        </div>

        {/* Cuerpo del Formulario */}
        <div className="p-6">
          {ErrorMensaje && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{ErrorMensaje}</span>
            </div>
          )}

          {MensajeExito && (
            <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{MensajeExito}</span>
            </div>
          )}

          {ModoPestana === 'IniciarSesion' ? (
            <form onSubmit={ManejarIniciarSesion} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Correo Electronico o Nombre de Usuario
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={IdentificadorAcceso}
                    onChange={(E) => EstablecerIdentificadorAcceso(E.target.value)}
                    placeholder="usuario@finca.com"
                    className="w-full pl-9 pr-3 py-2 border border-slate-300 text-xs focus:outline-none focus:border-emerald-600 bg-slate-50 focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Contrasena de Acceso
                </label>
                <div className="relative">
                  <Key className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="password"
                    value={Clave}
                    onChange={(E) => EstablecerClave(E.target.value)}
                    placeholder="Contrasena (en blanco para administrador inicial)"
                    className="w-full pl-9 pr-3 py-2 border border-slate-300 text-xs focus:outline-none focus:border-emerald-600 bg-slate-50 focus:bg-white"
                  />
                </div>
                <p className="text-[10px] text-slate-500 mt-1">
                  * Si accede por primera vez como Administrador, no se requiere contrasena.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                  <Building className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Finca / Ubicación a Ingresar</span>
                </label>
                <div className="relative">
                  <Building className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <select
                    value={IdSitioAsignado}
                    onChange={(E) => EstablecerIdSitioAsignado(E.target.value)}
                    className="w-full pl-9 pr-3 py-2 border border-slate-300 text-xs font-bold text-slate-900 bg-slate-50 focus:bg-white focus:outline-none focus:border-emerald-600 rounded cursor-pointer"
                  >
                    <option value="TODOS" className="text-emerald-700 font-bold">
                      Todas las Fincas (Consolidado General)
                    </option>
                    {SitiosDisponibles.map((Sitio) => (
                      <option key={Sitio.IdSitio} value={Sitio.IdSitio}>
                        {Sitio.NombreSitio} ({Sitio.IdSitio})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="pt-2 space-y-2">
                <button
                  type="submit"
                  disabled={Procesando}
                  className="w-full py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 text-white font-medium text-xs tracking-wide uppercase transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-sm disabled:opacity-50"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  {Procesando ? 'Verificando...' : 'Entrar al Sistema'}
                </button>

                <div className="relative my-3">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-slate-200"></div>
                  </div>
                  <div className="relative flex justify-center text-[10px] uppercase">
                    <span className="bg-white px-2 text-slate-400 font-mono">o acceso rapido</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={ManejarAccesoAdminDirecto}
                  disabled={Procesando}
                  className="w-full py-2.5 px-4 bg-slate-800 hover:bg-slate-900 text-white font-medium text-xs tracking-wide transition-all duration-150 flex items-center justify-center gap-2 cursor-pointer border border-slate-700 shadow-sm active:translate-y-px rounded"
                >
                  <Shield className="w-3.5 h-3.5 text-amber-400" />
                  <span>Entrar como Administrador</span>
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={ManejarRegistroOperador} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nombre Completo
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    required
                    value={NombreCompleto}
                    onChange={(E) => EstablecerNombreCompleto(E.target.value)}
                    placeholder="Ej. Juan Perez Rodriguez"
                    className="w-full pl-9 pr-3 py-2 border border-slate-300 text-xs focus:outline-none focus:border-emerald-600 bg-slate-50 focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nombre de Usuario (Opcional)
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={NombreUsuario}
                    onChange={(E) => EstablecerNombreUsuario(E.target.value)}
                    placeholder="Ej. juanperez (para iniciar sesion sin correo)"
                    className="w-full pl-9 pr-3 py-2 border border-slate-300 text-xs focus:outline-none focus:border-emerald-600 bg-slate-50 focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Correo Electronico
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="email"
                    required
                    value={Correo}
                    onChange={(E) => EstablecerCorreo(E.target.value)}
                    placeholder="operador@rancho.com"
                    className="w-full pl-9 pr-3 py-2 border border-slate-300 text-xs focus:outline-none focus:border-emerald-600 bg-slate-50 focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Contrasena Asignada
                </label>
                <div className="relative">
                  <Key className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="password"
                    required
                    value={Clave}
                    onChange={(E) => EstablecerClave(E.target.value)}
                    placeholder="Minimo 4 caracteres"
                    className="w-full pl-9 pr-3 py-2 border border-slate-300 text-xs focus:outline-none focus:border-emerald-600 bg-slate-50 focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Sitio u Organizacion Principal
                </label>
                <div className="relative">
                  <Building className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <select
                    value={IdSitioAsignado}
                    onChange={(E) => EstablecerIdSitioAsignado(E.target.value)}
                    className="w-full pl-9 pr-3 py-2 border border-slate-300 text-xs focus:outline-none focus:border-emerald-600 bg-slate-50 focus:bg-white"
                  >
                    {SitiosDisponibles.map((Sitio) => (
                      <option key={Sitio.IdSitio} value={Sitio.IdSitio}>
                        {Sitio.NombreSitio} ({Sitio.IdSitio})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="p-2.5 bg-amber-50 border border-amber-200 text-amber-800 text-[11px] flex items-start gap-1.5 rounded">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-700" />
                <span>
                  <strong>Aprobacion requerida:</strong> Toda nueva cuenta de operador quedara pendiente de autorizacion por parte de un administrador antes de permitir el ingreso.
                </span>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={Procesando}
                  className="w-full py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 text-white font-medium text-xs tracking-wide uppercase transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-sm disabled:opacity-50"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  {Procesando ? 'Enviando Solicitud...' : 'Solicitar Registro de Operador'}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Pie de Pagina de Seguridad */}
        <div className="bg-slate-50 px-6 py-3 border-t border-slate-200 text-center">
          <p className="text-[10px] text-slate-400 font-mono">
            AgroBovino &bull; Persistencia Supabase / SQLite
          </p>
        </div>
      </div>

      {/* Modal: Solicitar al usuario que establezca contrasena de Administrador */}
      {MostrarModalClaveAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white border border-slate-300 shadow-2xl max-w-md w-full overflow-hidden animate-in zoom-in-95 duration-150 rounded">
            {/* Cabecera del Modal */}
            <div className="bg-[#1e293b] text-white px-5 py-4 flex items-center gap-3 border-b border-slate-700">
              <div className="w-9 h-9 rounded bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold text-sm tracking-wide">Asignar Contrasena de Administrador</h3>
                <p className="text-[11px] text-slate-400">Seguridad de cuenta de Administrador</p>
              </div>
            </div>

            {/* Contenido */}
            <div className="p-5 space-y-4 text-xs">
              <div className="p-3 bg-amber-50 border border-amber-200 text-amber-900 rounded space-y-1">
                <p className="font-semibold flex items-center gap-1.5 text-amber-950">
                  <Shield className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  Cuenta sin contrasena por defecto
                </p>
                <p className="text-[11px] text-amber-800 leading-relaxed">
                  Por defecto, la cuenta de Administrador no cuenta con contrasena. Por seguridad de las operaciones ganaderas y proteccion de datos, <strong>por favor asigne una contrasena</strong> a esta cuenta:
                </p>
              </div>

              {ErrorClaveAdmin && (
                <div className="p-2.5 bg-red-50 border border-red-200 text-red-700 rounded flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                  <span>{ErrorClaveAdmin}</span>
                </div>
              )}

              <form onSubmit={ManejarGuardarClaveAdmin} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nueva Contrasena de Administrador
                  </label>
                  <div className="relative">
                    <input
                      type={MostrarClavesAdmin ? 'text' : 'password'}
                      autoFocus
                      required
                      value={ClaveAdminNueva}
                      onChange={(E) => EstablecerClaveAdminNueva(E.target.value)}
                      placeholder="Ingrese una contrasena segura"
                      className="w-full pl-3 pr-10 py-2 border border-slate-300 text-xs focus:outline-none focus:border-emerald-600 bg-slate-50 focus:bg-white rounded"
                    />
                    <button
                      type="button"
                      onClick={() => EstablecerMostrarClavesAdmin(!MostrarClavesAdmin)}
                      className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {MostrarClavesAdmin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Confirmar Nueva Contrasena
                  </label>
                  <div className="relative">
                    <input
                      type={MostrarClavesAdmin ? 'text' : 'password'}
                      required
                      value={ClaveAdminConfirmar}
                      onChange={(E) => EstablecerClaveAdminConfirmar(E.target.value)}
                      placeholder="Repita la contrasena"
                      className="w-full pl-3 pr-10 py-2 border border-slate-300 text-xs focus:outline-none focus:border-emerald-600 bg-slate-50 focus:bg-white rounded"
                    />
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1">
                    Minimo 3 caracteres. Tambien podra actualizarla desde "Configurar Cuenta".
                  </p>
                </div>

                <div className="pt-2 space-y-2 border-t border-slate-100">
                  <button
                    type="submit"
                    disabled={GuardandoClaveAdmin}
                    className="w-full py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs tracking-wide transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-sm rounded disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                    <span>{GuardandoClaveAdmin ? 'Guardando...' : 'Establecer Contrasena y Entrar'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={ManejarContinuarSinClaveAdmin}
                    disabled={GuardandoClaveAdmin}
                    className="w-full py-2 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium border border-slate-300 transition-colors flex items-center justify-center gap-2 cursor-pointer rounded"
                  >
                    <span>Continuar sin contrasena por ahora</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
