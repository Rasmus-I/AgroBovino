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
    <div className="min-h-[100dvh] bg-slate-950 sm:bg-[#f3efe6] flex flex-col justify-center items-center px-3 py-6 sm:p-4">
      <div className="w-full max-w-md bg-white border border-slate-200 sm:border-slate-300 shadow-2xl sm:shadow-md rounded-2xl sm:rounded-xl overflow-hidden">
        {/* Cabecera de la Ventana */}
        <div className="bg-slate-900 text-white px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 sm:w-9 sm:h-9 rounded-xl sm:rounded-lg bg-slate-800 flex items-center justify-center overflow-hidden font-extrabold text-white shadow-md ring-2 ring-emerald-500/30 shrink-0">
              <img 
                src="/icon-256.png" 
                alt="AgroBovino Logo" 
                className="w-full h-full object-contain p-0.5" 
                onError={(e) => {
                  e.target.style.display = 'none';
                  if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                }}
              />
              <span className="hidden font-extrabold text-base sm:text-sm text-white">AB</span>
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-wide uppercase text-white">AgroBovino</h1>
              <p className="text-[11px] text-slate-400">Sistema Ganadero de Alta Precisión</p>
            </div>
          </div>
          <span className="text-[10px] px-2.5 py-1 bg-slate-800 text-emerald-400 font-mono border border-slate-700 rounded-full font-semibold">
            Móvil & Web
          </span>
        </div>

        {/* Pestanas de Seleccion de Flujo */}
        <div className="grid grid-cols-2 border-b border-slate-200 bg-slate-50 text-xs font-bold">
          <button
            type="button"
            onClick={() => {
              EstablecerModoPestana('IniciarSesion');
              EstablecerErrorMensaje('');
            }}
            className={`py-3.5 sm:py-3 text-center border-b-2 flex items-center justify-center gap-2 transition-colors cursor-pointer text-xs sm:text-xs ${
              ModoPestana === 'IniciarSesion'
                ? 'border-emerald-600 text-emerald-800 bg-white shadow-xs'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <LogIn className="w-4 h-4 text-emerald-600" />
            <span>Iniciar Sesión</span>
          </button>
          <button
            type="button"
            onClick={() => {
              EstablecerModoPestana('Registro');
              EstablecerErrorMensaje('');
            }}
            className={`py-3.5 sm:py-3 text-center border-b-2 flex items-center justify-center gap-2 transition-colors cursor-pointer text-xs sm:text-xs ${
              ModoPestana === 'Registro'
                ? 'border-emerald-600 text-emerald-800 bg-white shadow-xs'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <UserPlus className="w-4 h-4 text-emerald-600" />
            <span>Auto-Registro</span>
          </button>
        </div>

        {/* Cuerpo del Formulario */}
        <div className="p-4 sm:p-6">
          {ErrorMensaje && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-xs sm:text-xs rounded-xl flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
              <span>{ErrorMensaje}</span>
            </div>
          )}

          {MensajeExito && (
            <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-xs rounded-xl flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
              <span>{MensajeExito}</span>
            </div>
          )}

          {ModoPestana === 'IniciarSesion' ? (
            <form onSubmit={ManejarIniciarSesion} className="space-y-4">
              <div>
                <label className="block text-xs sm:text-[11px] font-bold text-slate-700 mb-1.5">
                  Correo Electrónico o Usuario
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5 sm:top-3" />
                  <input
                    type="text"
                    value={IdentificadorAcceso}
                    onChange={(E) => EstablecerIdentificadorAcceso(E.target.value)}
                    placeholder="usuario@finca.com o admin"
                    autoComplete="username"
                    className="w-full pl-10 pr-3.5 py-3 sm:py-2.5 border border-slate-300 text-base sm:text-xs rounded-xl sm:rounded-lg focus:outline-none focus:border-emerald-600 bg-slate-50 focus:bg-white transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs sm:text-[11px] font-bold text-slate-700 mb-1.5">
                  Contraseña de Acceso
                </label>
                <div className="relative">
                  <Key className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5 sm:top-3" />
                  <input
                    type="password"
                    value={Clave}
                    onChange={(E) => EstablecerClave(E.target.value)}
                    placeholder="Contraseña (en blanco para admin inicial)"
                    autoComplete="current-password"
                    className="w-full pl-10 pr-3.5 py-3 sm:py-2.5 border border-slate-300 text-base sm:text-xs rounded-xl sm:rounded-lg focus:outline-none focus:border-emerald-600 bg-slate-50 focus:bg-white transition"
                  />
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  * Si accede por primera vez como Administrador, no se requiere contraseña.
                </p>
              </div>

              <div>
                <label className="block text-xs sm:text-[11px] font-bold text-slate-700 mb-1.5 flex items-center gap-1">
                  <Building className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Finca / Ubicación a Ingresar</span>
                </label>
                <div className="relative">
                  <Building className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5 sm:top-3" />
                  <select
                    value={IdSitioAsignado}
                    onChange={(E) => EstablecerIdSitioAsignado(E.target.value)}
                    className="w-full pl-10 pr-3.5 py-3 sm:py-2.5 border border-slate-300 text-base sm:text-xs font-bold text-slate-900 bg-slate-50 focus:bg-white focus:outline-none focus:border-emerald-600 rounded-xl sm:rounded-lg cursor-pointer transition"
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

              <div className="pt-2 space-y-3">
                <button
                  type="submit"
                  disabled={Procesando}
                  className="w-full py-3.5 sm:py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm sm:text-xs tracking-wide uppercase transition-all duration-150 flex items-center justify-center gap-2 cursor-pointer shadow-md rounded-xl disabled:opacity-50 active:scale-[0.99]"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{Procesando ? 'Verificando...' : 'Entrar al Sistema'}</span>
                </button>

                <div className="relative my-2">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-slate-200"></div>
                  </div>
                  <div className="relative flex justify-center text-[10px] uppercase">
                    <span className="bg-white px-2 text-slate-400 font-mono">o acceso directo</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={ManejarAccesoAdminDirecto}
                  disabled={Procesando}
                  className="w-full py-3 sm:py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm sm:text-xs tracking-wide transition-all duration-150 flex items-center justify-center gap-2 cursor-pointer border border-slate-700 shadow-sm rounded-xl active:scale-[0.99]"
                >
                  <Shield className="w-4 h-4 text-amber-400" />
                  <span>Entrar como Administrador</span>
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={ManejarRegistroOperador} className="space-y-3.5">
              <div>
                <label className="block text-xs sm:text-[11px] font-bold text-slate-700 mb-1.5">
                  Nombre Completo
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5 sm:top-3" />
                  <input
                    type="text"
                    required
                    value={NombreCompleto}
                    onChange={(E) => EstablecerNombreCompleto(E.target.value)}
                    placeholder="Ej. Juan Pérez Rodríguez"
                    className="w-full pl-10 pr-3.5 py-3 sm:py-2.5 border border-slate-300 text-base sm:text-xs rounded-xl sm:rounded-lg focus:outline-none focus:border-emerald-600 bg-slate-50 focus:bg-white transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs sm:text-[11px] font-bold text-slate-700 mb-1.5">
                  Nombre de Usuario (Opcional)
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5 sm:top-3" />
                  <input
                    type="text"
                    value={NombreUsuario}
                    onChange={(E) => EstablecerNombreUsuario(E.target.value)}
                    placeholder="Ej. juanperez (para login sin correo)"
                    className="w-full pl-10 pr-3.5 py-3 sm:py-2.5 border border-slate-300 text-base sm:text-xs rounded-xl sm:rounded-lg focus:outline-none focus:border-emerald-600 bg-slate-50 focus:bg-white transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs sm:text-[11px] font-bold text-slate-700 mb-1.5">
                  Correo Electrónico
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5 sm:top-3" />
                  <input
                    type="email"
                    required
                    value={Correo}
                    onChange={(E) => EstablecerCorreo(E.target.value)}
                    placeholder="operador@rancho.com"
                    className="w-full pl-10 pr-3.5 py-3 sm:py-2.5 border border-slate-300 text-base sm:text-xs rounded-xl sm:rounded-lg focus:outline-none focus:border-emerald-600 bg-slate-50 focus:bg-white transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs sm:text-[11px] font-bold text-slate-700 mb-1.5">
                  Contraseña Asignada
                </label>
                <div className="relative">
                  <Key className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5 sm:top-3" />
                  <input
                    type="password"
                    required
                    value={Clave}
                    onChange={(E) => EstablecerClave(E.target.value)}
                    placeholder="Mínimo 4 caracteres"
                    className="w-full pl-10 pr-3.5 py-3 sm:py-2.5 border border-slate-300 text-base sm:text-xs rounded-xl sm:rounded-lg focus:outline-none focus:border-emerald-600 bg-slate-50 focus:bg-white transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs sm:text-[11px] font-bold text-slate-700 mb-1.5">
                  Finca u Organización Principal
                </label>
                <div className="relative">
                  <Building className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5 sm:top-3" />
                  <select
                    value={IdSitioAsignado}
                    onChange={(E) => EstablecerIdSitioAsignado(E.target.value)}
                    className="w-full pl-10 pr-3.5 py-3 sm:py-2.5 border border-slate-300 text-base sm:text-xs font-bold text-slate-900 bg-slate-50 focus:bg-white focus:outline-none focus:border-emerald-600 rounded-xl sm:rounded-lg cursor-pointer transition"
                  >
                    {SitiosDisponibles.map((Sitio) => (
                      <option key={Sitio.IdSitio} value={Sitio.IdSitio}>
                        {Sitio.NombreSitio} ({Sitio.IdSitio})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="p-3 bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-[11px] flex items-start gap-2 rounded-xl">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                <span>
                  <strong>Aprobación requerida:</strong> Toda nueva cuenta quedará en espera de autorización por el administrador de la finca antes de permitir el ingreso.
                </span>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={Procesando}
                  className="w-full py-3.5 sm:py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm sm:text-xs tracking-wide uppercase transition-all duration-150 flex items-center justify-center gap-2 cursor-pointer shadow-md rounded-xl disabled:opacity-50 active:scale-[0.99]"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{Procesando ? 'Enviando Solicitud...' : 'Solicitar Registro'}</span>
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Pie de Pagina de Seguridad */}
        <div className="bg-slate-50 px-6 py-3 border-t border-slate-200 text-center">
          <p className="text-[11px] text-slate-400 font-mono">
            AgroBovino Móvil &bull; Persistencia Local y Nube
          </p>
        </div>
      </div>

      {/* Modal: Solicitar al usuario que establezca contrasena de Administrador */}
      {MostrarModalClaveAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-3 sm:p-4 animate-in fade-in duration-150">
          <div className="bg-white border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden animate-in zoom-in-95 duration-150 rounded-2xl max-h-[92dvh] overflow-y-auto">
            {/* Cabecera del Modal */}
            <div className="bg-slate-900 text-white px-5 py-4 flex items-center gap-3 border-b border-slate-800 sticky top-0 z-10">
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-sm tracking-wide text-white">Asignar Contraseña Admin</h3>
                <p className="text-[11px] text-slate-400">Seguridad de la cuenta de Administrador</p>
              </div>
            </div>

            {/* Contenido */}
            <div className="p-4 sm:p-5 space-y-4 text-xs">
              <div className="p-3 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl space-y-1">
                <p className="font-bold flex items-center gap-1.5 text-amber-950">
                  <Shield className="w-4 h-4 text-amber-600 shrink-0" />
                  Cuenta sin contraseña inicial
                </p>
                <p className="text-xs text-amber-800 leading-relaxed">
                  Por seguridad de las operaciones ganaderas y protección de datos en la red, <strong>asigne una contraseña permanente</strong>:
                </p>
              </div>

              {ErrorClaveAdmin && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                  <span>{ErrorClaveAdmin}</span>
                </div>
              )}

              <form onSubmit={ManejarGuardarClaveAdmin} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Nueva Contraseña
                  </label>
                  <div className="relative">
                    <input
                      type={MostrarClavesAdmin ? 'text' : 'password'}
                      autoFocus
                      required
                      value={ClaveAdminNueva}
                      onChange={(E) => EstablecerClaveAdminNueva(E.target.value)}
                      placeholder="Ingrese una contraseña segura"
                      className="w-full pl-3 pr-10 py-3 sm:py-2 border border-slate-300 text-base sm:text-xs rounded-xl sm:rounded-lg focus:outline-none focus:border-emerald-600 bg-slate-50 focus:bg-white transition"
                    />
                    <button
                      type="button"
                      onClick={() => EstablecerMostrarClavesAdmin(!MostrarClavesAdmin)}
                      className="absolute right-3 top-3 sm:top-2 text-slate-400 hover:text-slate-600 cursor-pointer p-1"
                    >
                      {MostrarClavesAdmin ? <EyeOff className="w-5 h-5 sm:w-4 sm:h-4" /> : <Eye className="w-5 h-5 sm:w-4 sm:h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Confirmar Contraseña
                  </label>
                  <div className="relative">
                    <input
                      type={MostrarClavesAdmin ? 'text' : 'password'}
                      required
                      value={ClaveAdminConfirmar}
                      onChange={(E) => EstablecerClaveAdminConfirmar(E.target.value)}
                      placeholder="Repita la contraseña"
                      className="w-full pl-3 pr-10 py-3 sm:py-2 border border-slate-300 text-base sm:text-xs rounded-xl sm:rounded-lg focus:outline-none focus:border-emerald-600 bg-slate-50 focus:bg-white transition"
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Mínimo 3 caracteres. Podrá actualizarla después en Configuración.
                  </p>
                </div>

                <div className="pt-2 space-y-2.5 border-t border-slate-100">
                  <button
                    type="submit"
                    disabled={GuardandoClaveAdmin}
                    className="w-full py-3 sm:py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm sm:text-xs tracking-wide transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-md rounded-xl disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                    <span>{GuardandoClaveAdmin ? 'Guardando...' : 'Establecer Contraseña y Entrar'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={ManejarContinuarSinClaveAdmin}
                    disabled={GuardandoClaveAdmin}
                    className="w-full py-3 sm:py-2 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold border border-slate-300 transition-colors flex items-center justify-center gap-2 cursor-pointer rounded-xl"
                  >
                    <span>Continuar sin contraseña por ahora</span>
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
