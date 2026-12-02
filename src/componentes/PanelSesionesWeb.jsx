// AgroBovino - Panel de Administracion de Servidor Web y Sesiones Multiusuario
// Reglas: PascalCase estricto, sin guiones bajos, sin tildes, espanol tecnico

import React, { useState, useEffect } from 'react';
import { 
  Globe, 
  Wifi, 
  ShieldCheck, 
  Users, 
  RefreshCw, 
  Copy, 
  Check, 
  LogOut, 
  Monitor, 
  Smartphone, 
  Laptop, 
  Radio, 
  ExternalLink,
  UserCheck,
  UserX,
  AlertCircle
} from 'lucide-react';
import { ClienteApiRest } from '../servicios/ClienteApiRest';

export default function PanelSesionesWeb({ UsuarioActual }) {
  const [RedServidor, EstablecerRedServidor] = useState(null);
  const [SesionesActivas, EstablecerSesionesActivas] = useState([]);
  const [UsuariosRegistrados, EstablecerUsuariosRegistrados] = useState([]);
  const [Cargando, EstablecerCargando] = useState(true);
  const [EnlaceCopiado, EstablecerEnlaceCopiado] = useState('');
  const [MensajeAccion, EstablecerMensajeAccion] = useState('');
  const [ProcesandoDesconexion, EstablecerProcesandoDesconexion] = useState(null);

  const CargarDatos = async () => {
    try {
      const [Red, Sesiones, Usuarios] = await Promise.all([
        ClienteApiRest.ObtenerRedServidor(),
        ClienteApiRest.ObtenerSesionesActivas(),
        ClienteApiRest.ObtenerUsuarios().catch(() => [])
      ]);
      EstablecerRedServidor(Red);
      EstablecerSesionesActivas(Sesiones);
      EstablecerUsuariosRegistrados(Usuarios);
    } catch (ErrorCarga) {
      console.warn('Error al cargar datos de administracion web:', ErrorCarga);
    } finally {
      EstablecerCargando(false);
    }
  };

  useEffect(() => {
    CargarDatos();
    const Intervalo = setInterval(CargarDatos, 6000);
    return () => clearInterval(Intervalo);
  }, []);

  const CopiarAlPortapapeles = (Texto, Clave) => {
    navigator.clipboard.writeText(Texto);
    EstablecerEnlaceCopiado(Clave);
    setTimeout(() => EstablecerEnlaceCopiado(''), 2500);
  };

  const ManejarDesconectarSesion = async (IdSesion, NombreUsuario) => {
    if (!window.confirm(`¿Desea cerrar y desconectar la sesion de ${NombreUsuario}?`)) return;
    EstablecerProcesandoDesconexion(IdSesion);
    try {
      await ClienteApiRest.DesconectarSesion(IdSesion);
      EstablecerMensajeAccion(`Sesion de ${NombreUsuario} desconectada correctamente.`);
      setTimeout(() => EstablecerMensajeAccion(''), 4000);
      await CargarDatos();
    } catch (ErrorDesconexion) {
      alert(`Error al desconectar: ${ErrorDesconexion.message}`);
    } finally {
      EstablecerProcesandoDesconexion(null);
    }
  };

  const ManejarAprobarUsuario = async (IdUsuario, Nombre) => {
    try {
      await ClienteApiRest.AprobarUsuario(IdUsuario);
      EstablecerMensajeAccion(`Usuario ${Nombre} aprobado exitosamente.`);
      setTimeout(() => EstablecerMensajeAccion(''), 4000);
      await CargarDatos();
    } catch (ErrorAprobar) {
      alert(`Error al aprobar: ${ErrorAprobar.message}`);
    }
  };

  return (
    <div className="space-y-6">
      {/* ENCABEZADO PRINCIPAL */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 text-white shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-lg text-emerald-400">
              <Radio className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
                Servidor Web y Sesiones Multiusuario
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-medium">
                  Puerto {RedServidor?.Puerto || 8000}
                </span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Comparta los enlaces de acceso con otros dispositivos en su red o mediante Radmin VPN para sesiones simultáneas independientes.
              </p>
            </div>
          </div>
          <button
            onClick={CargarDatos}
            disabled={Cargando}
            className="self-start md:self-auto inline-flex items-center space-x-2 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg border border-slate-700 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${Cargando ? 'animate-spin text-emerald-400' : ''}`} />
            <span>Actualizar</span>
          </button>
        </div>

        {MensajeAccion && (
          <div className="mt-4 p-3 bg-emerald-950/80 border border-emerald-500/40 rounded-lg text-emerald-300 text-xs flex items-center space-x-2">
            <Check className="w-4 h-4 text-emerald-400" />
            <span>{MensajeAccion}</span>
          </div>
        )}
      </div>

      {/* TARJETAS DE CONECTIVIDAD Y RED */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* RADMIN VPN */}
        <div className="bg-white border-2 border-emerald-500/30 rounded-xl p-5 shadow-sm hover:border-emerald-500 transition">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              Radmin VPN (Recomendado)
            </span>
            <span className="px-2 py-0.5 text-[11px] font-bold rounded bg-emerald-100 text-emerald-800">
              {RedServidor?.RadminVpn?.length > 0 ? 'Conectado' : 'No Detectado'}
            </span>
          </div>
          {RedServidor?.RadminVpn?.length > 0 ? (
            RedServidor.RadminVpn.map((Item, Idx) => (
              <div key={Idx} className="space-y-3">
                <div>
                  <div className="text-xs text-slate-500 font-medium">IP Radmin VPN:</div>
                  <div className="text-sm font-mono font-bold text-slate-800">{Item.Ip}</div>
                </div>
                <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200 flex items-center justify-between">
                  <span className="font-mono text-xs text-emerald-700 font-semibold truncate mr-2">
                    {Item.Url}
                  </span>
                  <button
                    onClick={() => CopiarAlPortapapeles(Item.Url, `radmin-${Idx}`)}
                    className="inline-flex items-center space-x-1 px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded transition"
                  >
                    {EnlaceCopiado === `radmin-${Idx}` ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{EnlaceCopiado === `radmin-${Idx}` ? 'Copiado' : 'Copiar'}</span>
                  </button>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Comparta este enlace con cualquier colega o dispositivo conectado a su red virtual de Radmin VPN.
                </p>
              </div>
            ))
          ) : (
            <div className="space-y-2">
              <p className="text-xs text-slate-600">
                Si utiliza Radmin VPN para interconectar computadoras fuera de su red física, asegúrese de que el programa Radmin VPN esté encendido en este equipo.
              </p>
            </div>
          )}
        </div>

        {/* RED LOCAL (LAN / WI-FI) */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm hover:border-slate-300 transition">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <Wifi className="w-4 h-4 text-slate-600" />
              Red Local (Wi-Fi / Ethernet)
            </span>
            <span className="px-2 py-0.5 text-[11px] font-bold rounded bg-slate-100 text-slate-800">
              LAN
            </span>
          </div>
          {RedServidor?.RedLocal?.length > 0 ? (
            <div className="space-y-3">
              {RedServidor.RedLocal.slice(0, 1).map((Item, Idx) => (
                <div key={Idx} className="space-y-3">
                  <div>
                    <div className="text-xs text-slate-500 font-medium">{Item.Interfaz}:</div>
                    <div className="text-sm font-mono font-bold text-slate-800">{Item.Ip}</div>
                  </div>
                  <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200 flex items-center justify-between">
                    <span className="font-mono text-xs text-slate-800 font-semibold truncate mr-2">
                      {Item.Url}
                    </span>
                    <button
                      onClick={() => CopiarAlPortapapeles(Item.Url, `lan-${Idx}`)}
                      className="inline-flex items-center space-x-1 px-2.5 py-1 bg-slate-700 hover:bg-slate-800 text-white text-xs font-semibold rounded transition"
                    >
                      {EnlaceCopiado === `lan-${Idx}` ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{EnlaceCopiado === `lan-${Idx}` ? 'Copiado' : 'Copiar'}</span>
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Disponible para computadoras, teléfonos celulares y tabletas conectadas a la misma red Wi-Fi de la finca u oficina.
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500">No se detectó interfaz Ethernet o Wi-Fi activa.</p>
          )}
        </div>

        {/* ACCESO LOCAL / HOST */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm hover:border-slate-300 transition">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <Laptop className="w-4 h-4 text-slate-600" />
              Acceso en este Equipo
            </span>
            <span className="px-2 py-0.5 text-[11px] font-bold rounded bg-slate-100 text-slate-800">
              Localhost
            </span>
          </div>
          <div className="space-y-3">
            <div>
              <div className="text-xs text-slate-500 font-medium">Navegador Local:</div>
              <div className="text-sm font-mono font-bold text-slate-800">{RedServidor?.Localhost || 'http://localhost:8000'}</div>
            </div>
            <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200 flex items-center justify-between">
              <span className="font-mono text-xs text-slate-800 font-semibold truncate mr-2">
                {RedServidor?.Localhost || 'http://localhost:8000'}
              </span>
              <a
                href={RedServidor?.Localhost || 'http://localhost:8000'}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center space-x-1 px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded transition"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Abrir</span>
              </a>
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Enlace directo para operar el sistema desde el navegador web de este mismo computador de forma simultánea.
            </p>
          </div>
        </div>
      </div>

      {/* MONITOR DE SESIONES ACTIVAS EN TIEMPO REAL */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <Users className="w-5 h-5 text-emerald-600" />
            <h3 className="font-bold text-slate-800 text-sm">
              Usuarios Conectados en Tiempo Real
            </h3>
            <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-emerald-100 text-emerald-800">
              {SesionesActivas.length} {SesionesActivas.length === 1 ? 'sesión activa' : 'sesiones activas'}
            </span>
          </div>
          <div className="text-xs text-slate-500">
            Actualización automática cada 6 segundos
          </div>
        </div>

        {SesionesActivas.length === 0 ? (
          <div className="p-8 text-center text-slate-500">
            <Users className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-medium">No hay otras sesiones web activas en este momento.</p>
            <p className="text-xs text-slate-400 mt-1">
              Cuando otros usuarios ingresen con su enlace de Radmin VPN o red local, aparecerán registrados aquí de forma instantánea.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-slate-700 font-bold uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Usuario</th>
                  <th className="py-3 px-4">Rol</th>
                  <th className="py-3 px-4">Dirección IP</th>
                  <th className="py-3 px-4">Dispositivo / Navegador</th>
                  <th className="py-3 px-4">Hora de Entrada</th>
                  <th className="py-3 px-4 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {SesionesActivas.map((Sesion) => (
                  <tr key={Sesion.IdSesion} className="hover:bg-slate-50/80 transition">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{Sesion.NombreCompleto || Sesion.NombreUsuario}</div>
                      <div className="text-slate-400 font-mono text-[11px]">@{Sesion.NombreUsuario}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold ${
                        Sesion.RolUsuario === 'Administrador' ? 'bg-purple-100 text-purple-800' :
                        Sesion.RolUsuario === 'Ganadero' ? 'bg-emerald-100 text-emerald-800' :
                        'bg-slate-100 text-slate-700'
                      }`}>
                        {Sesion.RolUsuario}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-mono text-slate-800 font-medium flex items-center gap-1.5">
                        {Sesion.DireccionIp}
                        {Boolean(Sesion.EsRadminVpn) && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-sans font-bold text-[10px]">
                            Radmin VPN
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {Sesion.Dispositivo}
                    </td>
                    <td className="py-3 px-4 text-slate-500 font-mono">
                      {Sesion.FechaInicio}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => ManejarDesconectarSesion(Sesion.IdSesion, Sesion.NombreUsuario)}
                        disabled={ProcesandoDesconexion === Sesion.IdSesion}
                        className="inline-flex items-center space-x-1 px-2.5 py-1 bg-red-50 hover:bg-red-100 text-red-700 font-medium rounded border border-red-200 transition"
                        title="Desconectar y expulsar esta sesion remota"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Desconectar</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* USUARIOS REGISTRADOS Y APROBACIONES */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-emerald-600" />
              Gestión de Cuentas y Aprobaciones
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Los nuevos operadores que se registren mediante el enlace web requieren su aprobación para poder acceder a los datos de la finca.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {UsuariosRegistrados.map((Usuario) => (
            <div key={Usuario.IdUsuario} className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between">
              <div>
                <div className="font-semibold text-xs text-slate-800">{Usuario.NombreCompleto || Usuario.NombreUsuario}</div>
                <div className="text-[11px] text-slate-500">@{Usuario.NombreUsuario} • {Usuario.RolUsuario}</div>
                <div className="text-[11px] font-mono text-slate-400">{Usuario.CorreoElectronico}</div>
              </div>
              <div>
                {Usuario.Activo === 1 ? (
                  <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded">
                    Activo
                  </span>
                ) : (
                  <button
                    onClick={() => ManejarAprobarUsuario(Usuario.IdUsuario, Usuario.NombreUsuario)}
                    className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold rounded transition"
                  >
                    Aprobar
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
