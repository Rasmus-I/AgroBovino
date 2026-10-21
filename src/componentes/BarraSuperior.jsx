// AgroBovino - Barra Superior con Selector de Sitios y Control de Usuario
// Inspirado directamente en el esquema de etiquetado del usuario
// Reglas de Codificacion NASA: PascalCase estricto, sin guiones bajos, sin tildes, espanol tecnico

import React, { useState } from 'react';
import { Plus, Download, Building, User, ChevronDown, LogOut, Settings, PlusCircle, Menu as IconoMenu, X as IconoCerrar, ClipboardList, UserPlus, Dna, Stethoscope, Briefcase, Database, LayoutDashboard } from 'lucide-react';

export function BarraSuperior({
  PestanaActiva,
  AlCambiarPestana,
  AlAbrirNuevoBovino,
  AlExportarDatos,
  TotalBovinos = 0,
  Sitios = [],
  SitioActivoId = 'TODOS',
  AlCambiarSitio,
  AlAbrirCrearSitio,
  UsuarioActual = null,
  AlAbrirConfiguracionCuenta,
  AlCerrarSesion,
  ConteoPendientesAprobacion = 0,
}) {
  const [MenuUsuarioAbierto, EstablecerMenuUsuarioAbierto] = useState(false);
  const [MenuHamburguesaAbierto, EstablecerMenuHamburguesaAbierto] = useState(false);

  // Las secciones convertidas en lista desplegable / menu hamburguesa:
  const Pestanas = [
    { Id: 'Dashboard', Etiqueta: 'Dashboard General', Icono: LayoutDashboard, Descripcion: 'Resumen visual de poblacion, salud y reproduccion' },
    { Id: 'ListaBovinos', Etiqueta: 'Lista de Bovinos', Icono: ClipboardList, Descripcion: 'Censo e inventario general del hato' },
    { Id: 'RegistroBovino', Etiqueta: 'Registro de Bovino', Icono: UserPlus, Descripcion: 'Alta rapida y formulario de ficha individual' },
    { Id: 'ComposicionRaza', Etiqueta: 'Composicion de Raza', Icono: Dna, Descripcion: 'Mestizaje, porcentajes y genetica' },
    { Id: 'HistorialClinico', Etiqueta: 'Historial Clinico', Icono: Stethoscope, Descripcion: 'Diagnosticos, tratamientos y estado sanitario' },
    { Id: 'OperacionesManejo', Etiqueta: 'Operaciones y Manejo', Icono: Briefcase, Descripcion: 'Alimentacion, insumos, traslados y ventas' },
    { Id: 'AdministracionRespaldo', Etiqueta: 'Administracion y Respaldo', Icono: Database, Descripcion: 'Sincronizacion Supabase y gestion de usuarios' },
  ];

  const EsConsolidado = SitioActivoId === 'TODOS';
  const SitioActualObj = Sitios.find(S => S.IdSitio === SitioActivoId);

  return (
    <header className="bg-slate-900 border-b border-stone-300 shrink-0 select-none shadow-sm">
      {/* Fila Superior: Marca, Selector de Sitios y Acciones Rapidas */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-4 sm:px-6 py-2.5 bg-slate-950 text-white border-b border-slate-800">
        {/* Zona 1: Marca y Selector de Sitio */}
        <div className="flex items-center gap-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded bg-emerald-600 flex items-center justify-center font-bold text-xs text-white shadow-xs">
              AB
            </div>
            <div className="hidden sm:flex flex-col">
              <span className="text-sm font-bold tracking-tight text-white leading-tight">
                AgroBovino
              </span>
              <span className="text-[10px] text-slate-400 leading-tight">
                Control de Fincas y Trazabilidad
              </span>
            </div>
          </div>

          {/* Selector de Sitio / Granja / Organizacion o Consolidado */}
          <div className="flex items-center gap-1.5 pl-3 border-l border-slate-800">
            <Building className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <div className="relative flex items-center">
              <select
                value={SitioActivoId}
                onChange={(E) => {
                  if (E.target.value === '__NUEVO_SITIO__') {
                    AlAbrirCrearSitio();
                  } else {
                    AlCambiarSitio(E.target.value);
                  }
                }}
                className="bg-slate-900 text-xs font-semibold text-slate-200 border border-slate-700 rounded px-2.5 py-1 pr-6 hover:border-slate-500 focus:outline-none focus:border-emerald-500 cursor-pointer max-w-[240px] truncate"
              >
                <option value="TODOS" className="bg-slate-900 text-emerald-400 font-bold">
                  Todos los Sitios (Consolidado General)
                </option>
                {Sitios.map((Sitio) => (
                  <option key={Sitio.IdSitio} value={Sitio.IdSitio} className="bg-slate-900 text-white">
                    {Sitio.NombreSitio}
                  </option>
                ))}
                <option value="__NUEVO_SITIO__" className="bg-slate-900 text-emerald-400 font-semibold border-t border-slate-700">
                  + Registrar Nuevo Sitio / Finca...
                </option>
              </select>
            </div>
            <button
              type="button"
              onClick={AlAbrirCrearSitio}
              title="Registrar nuevo sitio u organizacion"
              className="p-1 text-slate-400 hover:text-emerald-400 hover:bg-slate-800 rounded transition-colors cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Zona 2: Estadistica de Sitio Activo o Consolidado */}
        <div className="hidden md:flex items-center gap-3 text-[11px] text-slate-400 font-mono">
          <span>
            {EsConsolidado
              ? 'Total Bovinos en Todos los Sitios: '
              : `Bovinos en ${SitioActualObj?.NombreSitio ? SitioActualObj.NombreSitio.split('-')[0].trim() : 'Sitio'}: `}
            <strong className="text-emerald-400 tabular-nums">{TotalBovinos}</strong>
          </span>
        </div>

        {/* Zona 3: Acciones Principales y Usuario */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={AlExportarDatos}
            title="Exportar respaldo de datos"
            className="hidden sm:flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 rounded border border-slate-700 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-slate-400" />
            <span>Exportar Respaldo</span>
          </button>
          <button
            onClick={AlAbrirNuevoBovino}
            className="flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nuevo Bovino</span>
          </button>

          {/* Menu Desplegable de Usuario con Alerta de Aprobaciones */}
          {UsuarioActual && (
            <div className="relative ml-2 pl-2 border-l border-slate-800">
              <button
                type="button"
                onClick={() => EstablecerMenuUsuarioAbierto(!MenuUsuarioAbierto)}
                className="flex items-center gap-1.5 text-xs text-slate-300 hover:text-white bg-slate-800/80 hover:bg-slate-800 px-2.5 py-1 rounded border border-slate-700 transition-colors cursor-pointer"
              >
                <div className="w-4 h-4 rounded-full bg-emerald-700 text-white flex items-center justify-center text-[9px] font-bold">
                  {UsuarioActual.NombreCompleto ? UsuarioActual.NombreCompleto.charAt(0).toUpperCase() : 'U'}
                </div>
                <span className="max-w-[100px] truncate font-medium text-[11px]">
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
                  <div className="absolute right-0 mt-1 w-56 bg-white text-slate-800 border border-slate-300 shadow-lg rounded z-40 py-1 text-xs">
                    <div className="px-3 py-2 border-b border-slate-100 bg-slate-50">
                      <p className="font-semibold text-slate-900 truncate">{UsuarioActual.NombreCompleto}</p>
                      <p className="text-[10px] text-slate-500 truncate">
                        {UsuarioActual.NombreUsuario ? `@${UsuarioActual.NombreUsuario} • ` : ''}
                        {UsuarioActual.CorreoElectronico}
                      </p>
                      <span className="inline-block mt-1 text-[9px] px-1.5 py-0.2 bg-emerald-100 text-emerald-800 rounded font-medium">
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
                        className="w-full px-3 py-2 text-left hover:bg-amber-50 flex items-center justify-between cursor-pointer text-amber-900 font-medium border-b border-slate-100"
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
                      className="w-full px-3 py-2 text-left hover:bg-slate-100 flex items-center gap-2 cursor-pointer text-slate-700"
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
                      className="w-full px-3 py-2 text-left hover:bg-red-50 text-red-600 flex items-center gap-2 border-t border-slate-100 cursor-pointer"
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

      {/* Fila Inferior: Barra con Menu Hamburguesa y Seccion Activa */}
      <div className="bg-[#e4ded2] border-t border-[#d4cdbf] px-4 py-2 flex items-center justify-between text-xs relative">
        <div className="flex items-center gap-3">
          {/* Boton Hamburguesa */}
          <div className="relative">
            <button
              type="button"
              onClick={() => EstablecerMenuHamburguesaAbierto(!MenuHamburguesaAbierto)}
              className="flex items-center gap-2 px-3 py-1.5 bg-[#f8f5ee] hover:bg-white text-slate-900 font-bold rounded border border-[#b8b09f] shadow-xs transition-colors cursor-pointer"
            >
              {MenuHamburguesaAbierto ? (
                <IconoCerrar className="w-4 h-4 text-emerald-700" />
              ) : (
                <IconoMenu className="w-4 h-4 text-emerald-700" />
              )}
              <span>Modulos del Sistema</span>
              <ChevronDown className={`w-3 h-3 text-slate-500 transition-transform ${MenuHamburguesaAbierto ? 'rotate-180' : ''}`} />
            </button>

            {/* Lista Desplegable Hamburguesa */}
            {MenuHamburguesaAbierto && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => EstablecerMenuHamburguesaAbierto(false)}
                />
                <div className="absolute left-0 mt-2 w-72 bg-white rounded-lg shadow-xl border border-slate-300 z-50 py-2 divide-y divide-slate-100 animate-in fade-in zoom-in-95 duration-100">
                  <div className="px-3.5 py-1.5 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                    Modulos de Navegacion
                  </div>
                  <div className="py-1">
                    {Pestanas.map(Pestana => {
                      const EsActiva = PestanaActiva === Pestana.Id;
                      const IconoComponente = Pestana.Icono;

                      return (
                        <button
                          key={Pestana.Id}
                          type="button"
                          onClick={() => {
                            AlCambiarPestana(Pestana.Id);
                            EstablecerMenuHamburguesaAbierto(false);
                          }}
                          className={`w-full px-3.5 py-2.5 text-left flex items-start gap-3 transition-colors cursor-pointer ${
                            EsActiva
                              ? 'bg-emerald-50 text-emerald-950 font-bold border-l-4 border-emerald-600'
                              : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900 border-l-4 border-transparent'
                          }`}
                        >
                          <IconoComponente className={`w-4 h-4 mt-0.5 shrink-0 ${EsActiva ? 'text-emerald-700' : 'text-slate-500'}`} />
                          <div className="flex flex-col">
                            <span className="text-xs leading-snug">{Pestana.Etiqueta}</span>
                            <span className="text-[10px] text-slate-400 font-normal leading-tight">{Pestana.Descripcion}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Indicador de seccion actual */}
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 pl-2 border-l border-[#c4bdae]">
            <span className="text-slate-500 font-normal">Vista activa:</span>
            <span className="px-2.5 py-0.5 bg-[#f8f5ee] border border-[#b8b09f] rounded text-emerald-900 font-bold">
              {Pestanas.find(P => P.Id === PestanaActiva)?.Etiqueta || 'Lista de Bovinos'}
            </span>
          </div>
          {/* Accesos directos rapidos a Dashboard, Inventario y Sanidad */}
          <div className="hidden sm:flex items-center gap-1.5 pl-2 border-l border-[#c4bdae]">
            <button
              type="button"
              onClick={() => AlCambiarPestana('Dashboard')}
              className={`px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                PestanaActiva === 'Dashboard'
                  ? 'bg-[#1b4332] text-white shadow-2xs'
                  : 'bg-[#f8f5ee] hover:bg-white text-slate-700 border border-[#b8b09f]'
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>Dashboard</span>
            </button>
            <button
              type="button"
              onClick={() => AlCambiarPestana('ListaBovinos')}
              className={`px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                PestanaActiva === 'ListaBovinos'
                  ? 'bg-[#1b4332] text-white shadow-2xs'
                  : 'bg-[#f8f5ee] hover:bg-white text-slate-700 border border-[#b8b09f]'
              }`}
            >
              <ClipboardList className="w-3.5 h-3.5" />
              <span>Inventario</span>
            </button>
            <button
              type="button"
              onClick={() => AlCambiarPestana('HistorialClinico')}
              className={`px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                PestanaActiva === 'HistorialClinico'
                  ? 'bg-[#1b4332] text-white shadow-2xs'
                  : 'bg-[#f8f5ee] hover:bg-white text-slate-700 border border-[#b8b09f]'
              }`}
            >
              <Stethoscope className="w-3.5 h-3.5" />
              <span>Sanidad</span>
            </button>
          </div>
        </div>

        {/* Acceso Rapido Adicional en la barra */}
        <span className="text-[11px] text-slate-500 italic hidden md:inline">
          Haz clic en &ldquo;Modulos del Sistema&rdquo; para ver todas las 7 secciones
        </span>
      </div>
    </header>
  );
}
