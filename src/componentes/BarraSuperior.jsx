// AgroBovino - Barra Superior Compacta con Control de Usuario y Menu Movil
// Reglas de Codificacion NASA: PascalCase estricto, sin guiones bajos, sin tildes, espanol tecnico

import React, { useState } from 'react';
import { 
  Download, 
  User, 
  ChevronDown, 
  LogOut, 
  Settings, 
  Menu as IconoMenu,
  PanelLeftOpen,
  PanelLeftClose,
} from 'lucide-react';

export function BarraSuperior({
  AlAbrirNuevoBovino,
  AlExportarDatos,
  UsuarioActual = null,
  AlAbrirConfiguracionCuenta,
  AlCerrarSesion,
  ConteoPendientesAprobacion = 0,
  AlAbrirMenuMovil = () => {},
  TituloSeccionActual = 'Dashboard General',
  SidebarColapsado = false,
  AlToggleSidebar = () => {},
}) {
  const [MenuUsuarioAbierto, EstablecerMenuUsuarioAbierto] = useState(false);

  return (
    <header className="bg-slate-950 border-b border-slate-800 shrink-0 select-none shadow-xs text-white">
      <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-2.5">
        {/* Lado Izquierdo: Boton Hamburguesa (solo visible <768px) + Boton Expandir Sidebar (desktop colapsado) + Titulo de la Seccion */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={AlAbrirMenuMovil}
            className="md:hidden p-2 text-slate-300 hover:text-white bg-slate-850 hover:bg-slate-800 border border-slate-700 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5"
            title="Abrir menu de navegacion"
          >
            <IconoMenu className="w-4 h-4 text-emerald-400" />
            <span className="text-xs font-semibold">Menu</span>
          </button>

          {/* Boton colapsar / expandir sidebar — visible en desktop (>=768px) para cerrar o abrir el panel y expandir los activos */}
          <button
            type="button"
            onClick={AlToggleSidebar}
            title={SidebarColapsado ? 'Expandir panel lateral' : 'Cerrar panel lateral y expandir activos'}
            className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 text-slate-300 hover:text-white bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-lg transition-colors cursor-pointer text-xs font-medium"
          >
            {SidebarColapsado ? (
              <>
                <PanelLeftOpen className="w-4 h-4 text-emerald-400" />
                <span>Expandir Barra</span>
              </>
            ) : (
              <>
                <PanelLeftClose className="w-4 h-4 text-slate-400" />
                <span>Cerrar Barra</span>
              </>
            )}
          </button>

          {/* Titulo / Indicador de Modulo Activo */}
          <div className="flex items-center gap-2">
            <span className="text-xs sm:text-sm font-bold tracking-tight text-slate-100">
              {TituloSeccionActual}
            </span>
          </div>
        </div>

        {/* Lado Derecho: Acciones Rapidas y Menu de Usuario */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={AlExportarDatos}
            title="Exportar respaldo de datos en formato JSON"
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-300 bg-slate-900 hover:bg-slate-800 rounded-lg border border-slate-700 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-slate-400" />
            <span>Exportar</span>
          </button>


          {/* Menu Desplegable de Usuario con Alerta de Aprobaciones */}
          {UsuarioActual && (
            <div className="relative ml-1 sm:ml-2 pl-2 border-l border-slate-800">
              <button
                type="button"
                onClick={() => EstablecerMenuUsuarioAbierto(!MenuUsuarioAbierto)}
                className="flex items-center gap-1.5 text-xs text-slate-300 hover:text-white bg-slate-900 hover:bg-slate-800 px-2.5 py-1.5 rounded-lg border border-slate-700 transition-colors cursor-pointer"
              >
                <div className="w-5 h-5 rounded-full bg-emerald-700 text-white flex items-center justify-center text-[10px] font-bold">
                  {UsuarioActual.NombreCompleto ? UsuarioActual.NombreCompleto.charAt(0).toUpperCase() : 'U'}
                </div>
                <span className="max-w-[120px] truncate font-medium text-xs hidden sm:inline">
                  {UsuarioActual.NombreUsuario || (UsuarioActual.NombreCompleto ? UsuarioActual.NombreCompleto.split(' ')[0] : 'Usuario')}
                </span>
                {['Administrador', 'Ganadero'].includes(UsuarioActual.RolUsuario) && ConteoPendientesAprobacion > 0 && (
                  <span
                    title={`${ConteoPendientesAprobacion} operador(es) pendiente(s) de aprobacion`}
                    className="w-4 h-4 rounded-full bg-amber-500 text-slate-950 font-extrabold text-[10px] flex items-center justify-center animate-pulse"
                  >
                    {ConteoPendientesAprobacion}
                  </span>
                )}
                <ChevronDown className="w-3 h-3 text-slate-400" />
              </button>

              {MenuUsuarioAbierto && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => EstablecerMenuUsuarioAbierto(false)}
                  />
                  <div className="absolute right-0 mt-1.5 w-60 bg-white text-slate-800 border border-slate-300 shadow-xl rounded-xl z-40 py-1 text-xs overflow-hidden">
                    <div className="px-3.5 py-2.5 border-b border-slate-100 bg-slate-50">
                      <p className="font-semibold text-slate-900 truncate">{UsuarioActual.NombreCompleto}</p>
                      <p className="text-[10px] text-slate-500 truncate mt-0.5">
                        {UsuarioActual.NombreUsuario ? `@${UsuarioActual.NombreUsuario} • ` : ''}
                        {UsuarioActual.CorreoElectronico}
                      </p>
                      <span className="inline-block mt-1 text-[9px] px-1.5 py-0.5 bg-emerald-100 text-emerald-800 rounded font-bold">
                        {UsuarioActual.RolUsuario || 'Operador'}
                      </span>
                    </div>

                    {['Administrador', 'Ganadero'].includes(UsuarioActual.RolUsuario) && (
                      <button
                        type="button"
                        onClick={() => {
                          EstablecerMenuUsuarioAbierto(false);
                          AlAbrirConfiguracionCuenta('Usuarios');
                        }}
                        className="w-full px-3.5 py-2 text-left hover:bg-amber-50 flex items-center justify-between cursor-pointer text-amber-900 font-medium border-b border-slate-100"
                      >
                        <div className="flex items-center gap-2">
                          <User className="w-3.5 h-3.5 text-amber-600" />
                          <span>{UsuarioActual.RolUsuario === 'Ganadero' ? 'Usuarios y Administradores' : 'Aprobacion de Operadores'}</span>
                        </div>
                        {ConteoPendientesAprobacion > 0 && (
                          <span className="px-1.5 py-0.2 bg-amber-500 text-slate-950 rounded-full text-[10px] font-bold">
                            {ConteoPendientesAprobacion}
                          </span>
                        )}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        EstablecerMenuUsuarioAbierto(false);
                        AlAbrirConfiguracionCuenta('Perfil');
                      }}
                      className="w-full px-3.5 py-2 text-left hover:bg-slate-100 flex items-center gap-2 cursor-pointer text-slate-700"
                    >
                      <Settings className="w-3.5 h-3.5 text-slate-500" />
                      <span>Configurar Cuenta / Clave</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        EstablecerMenuUsuarioAbierto(false);
                        AlCerrarSesion();
                      }}
                      className="w-full px-3.5 py-2 text-left hover:bg-red-50 text-red-600 flex items-center gap-2 border-t border-slate-100 cursor-pointer font-medium"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Cerrar Sesion</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
