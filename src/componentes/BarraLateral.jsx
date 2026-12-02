// AgroBovino - Barra Lateral Navegacion (Sidebar)
// Reglas de Codificacion NASA: PascalCase estricto, sin guiones bajos, sin tildes, espanol tecnico

import React from 'react';
import { 
  LayoutDashboard, 
  ClipboardList, 
  UserPlus, 
  Dna, 
  Stethoscope, 
  Briefcase, 
  CircleDollarSign,
  Database,
  Settings,
  Building,
  PlusCircle,
  X as IconoCerrar,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';

export const ModulosNavegacion = [
  { 
    Id: 'Dashboard', 
    Etiqueta: 'Dashboard General', 
    Icono: LayoutDashboard, 
    Descripcion: 'Resumen visual de hato y alertas' 
  },
  { 
    Id: 'ListaBovinos', 
    Etiqueta: 'Lista de Bovinos', 
    Icono: ClipboardList, 
    Descripcion: 'Censo e inventario de ejemplares' 
  },
  { 
    Id: 'RegistroBovino', 
    Etiqueta: 'Registro de Bovino', 
    Icono: UserPlus, 
    Descripcion: 'Alta rapida y formulario individual' 
  },
  { 
    Id: 'ComposicionRaza', 
    Etiqueta: 'Composicion de Raza', 
    Icono: Dna, 
    Descripcion: 'Mestizaje, fenotipo y genetica' 
  },
  { 
    Id: 'HistorialClinico', 
    Etiqueta: 'Historial Clinico', 
    Icono: Stethoscope, 
    Descripcion: 'Tratamientos, diagnosticos y sanidad' 
  },
  { 
    Id: 'OperacionesManejo', 
    Etiqueta: 'Operaciones y Manejo', 
    Icono: Briefcase, 
    Descripcion: 'Alimentacion, traslados y ventas' 
  },
  { 
    Id: 'FinanzasFinca', 
    Etiqueta: 'Finanzas de la Finca', 
    Icono: CircleDollarSign, 
    Descripcion: 'Leche, ingresos, egresos y engorde' 
  },
  { 
    Id: 'AdministracionRespaldo', 
    Etiqueta: 'Configuración del Sistema', 
    Icono: Settings, 
    Descripcion: 'PostgreSQL, Moneda y Respaldo' 
  },
];

export function BarraLateral({
  PestanaActiva,
  AlCambiarPestana,
  TotalBovinos = 0,
  Sitios = [],
  SitioActivoId = 'TODOS',
  AlCambiarSitio,
  AlAbrirCrearSitio,
  AbiertoEnMovil = false,
  AlCerrarMovil = () => {},
  Colapsado = false,
  AlToggleColapsar = () => {},
}) {
  const EsConsolidado = SitioActivoId === 'TODOS';
  const SitioActualObj = Sitios.find(S => S.IdSitio === SitioActivoId);

  return (
    <>
      {/* Telon de fondo en dispositivos moviles (<768px) */}
      {AbiertoEnMovil && (
        <div 
          className="fixed inset-0 z-40 bg-black/60 md:hidden backdrop-blur-xs transition-opacity"
          onClick={AlCerrarMovil}
        />
      )}

      {/* Contenedor Lateral:
          - En pantallas >= 768px (md:): Sidebar estatico con animacion de colapso.
          - En pantallas < 768px: Drawer deslizante que entra al presionar el boton de hamburguesa.
      */}
      <aside 
        className={`
          fixed md:static inset-y-0 left-0 z-50
          bg-slate-900 border-r border-slate-800 text-white flex flex-col shrink-0 shadow-2xl md:shadow-none
          transition-all duration-200 ease-in-out overflow-hidden
          pt-[max(env(safe-area-inset-top),0rem)] pb-[max(env(safe-area-inset-bottom),0rem)]
          ${AbiertoEnMovil ? 'translate-x-0 w-80 max-w-[88vw]' : '-translate-x-full md:translate-x-0'}
          ${Colapsado ? 'md:w-16' : 'md:w-72 lg:w-80'}
        `}
      >
        {/* Encabezado del Sidebar */}
        <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className={`flex items-center gap-3 overflow-hidden transition-all duration-200 ${Colapsado ? 'md:opacity-0 md:w-0' : 'opacity-100'}`}>
            <div className="w-9 h-9 rounded-xl bg-slate-800 flex items-center justify-center overflow-hidden shadow-md ring-2 ring-emerald-500/30 shrink-0">
              <img 
                src="/icon-256.png" 
                alt="AgroBovino" 
                className="w-full h-full object-contain p-0.5" 
                onError={(e) => {
                  e.target.style.display = 'none';
                  if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                }}
              />
              <span className="hidden font-extrabold text-sm text-white">AB</span>
            </div>
            <div className="min-w-0">
              <h1 className="text-sm font-extrabold tracking-tight text-white leading-tight whitespace-nowrap">
                AgroBovino
              </h1>
              <p className="text-[10px] text-slate-400 font-medium leading-tight whitespace-nowrap">
                Control de Fincas y Trazabilidad
              </p>
            </div>
          </div>

          {/* Icono visible en modo colapsado desktop */}
          {Colapsado && (
            <div className="hidden md:flex w-9 h-9 rounded-xl bg-slate-800 items-center justify-center overflow-hidden shadow-sm ring-2 ring-emerald-500/30 shrink-0 mx-auto">
              <img 
                src="/icon-256.png" 
                alt="AgroBovino" 
                className="w-full h-full object-contain p-0.5" 
                onError={(e) => {
                  e.target.style.display = 'none';
                  if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                }}
              />
              <span className="hidden font-bold text-sm text-white">AB</span>
            </div>
          )}

          {/* Boton para cerrar en pantallas pequenas */}
          <button
            type="button"
            onClick={AlCerrarMovil}
            className="md:hidden p-2 text-slate-400 hover:text-white bg-slate-800/80 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer shrink-0 min-h-[40px] min-w-[40px] flex items-center justify-center"
            title="Cerrar menú"
          >
            <IconoCerrar className="w-5 h-5 text-slate-200" />
          </button>

          {/* Boton colapsar/expandir en desktop */}
          <button
            type="button"
            onClick={AlToggleColapsar}
            title={Colapsado ? 'Expandir panel' : 'Colapsar panel'}
            className={`hidden md:flex p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer shrink-0 ${Colapsado ? 'mx-auto' : ''}`}
          >
            {Colapsado
              ? <PanelLeftOpen className="w-4 h-4" />
              : <PanelLeftClose className="w-4 h-4" />
            }
          </button>
        </div>

        {/* Tarjeta de Sitio / Ubicacion Actual — Fija (Solo seleccionable en la pantalla de inicio) */}
        <div className={`transition-all duration-200 overflow-hidden ${Colapsado ? 'md:max-h-0 md:opacity-0 md:py-0' : 'max-h-40 opacity-100'}`}>
          <div className="p-3.5 mx-3 mt-3 bg-slate-950/70 border border-slate-800 rounded-xl space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-slate-400 font-medium">
              <span className="flex items-center gap-1.5 text-emerald-400 font-semibold uppercase tracking-wider text-[10px]">
                <Building className="w-3.5 h-3.5" />
                Finca / Ubicación Activa:
              </span>
            </div>

            <div className="px-2.5 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs font-bold text-white truncate flex items-center justify-between">
              <span className="truncate">
                {SitioActivoId === 'TODOS'
                  ? 'Todas las Fincas (Consolidado)'
                  : (SitioActualObj?.NombreSitio || SitioActivoId)}
              </span>
            </div>

            <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-900 font-mono">
              <span>Censo Bovino:</span>
              <span className="font-bold text-emerald-400">{TotalBovinos} ejemplares</span>
            </div>
          </div>
        </div>

        {/* Lista de Botones de Navegacion */}
        <div className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
          {!Colapsado && (
            <div className="px-2 pb-1 text-[10px] font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap">
              Modulos del Sistema
            </div>
          )}

          {ModulosNavegacion.map((Modulo) => {
            const EsActivo = PestanaActiva === Modulo.Id;
            const Icono = Modulo.Icono;

            return (
              <button
                key={Modulo.Id}
                type="button"
                onClick={() => {
                  AlCambiarPestana(Modulo.Id);
                  AlCerrarMovil();
                }}
                title={Colapsado ? Modulo.Etiqueta : undefined}
                className={`w-full rounded-xl text-left flex items-start gap-3 transition-all cursor-pointer min-h-[46px]
                  ${Colapsado ? 'md:justify-center md:p-2.5' : 'p-3'}
                  ${EsActivo
                    ? 'bg-emerald-600 text-white font-bold shadow-sm shadow-emerald-950/40 ring-1 ring-emerald-400/40'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                  }`}
              >
                <div className={`p-1.5 rounded-lg shrink-0 ${Colapsado ? '' : 'mt-0.5'} ${
                  EsActivo ? 'bg-emerald-700 text-white' : 'bg-slate-800 text-slate-400'
                }`}>
                  <Icono className="w-4 h-4" />
                </div>
                {!Colapsado && (
                  <div className="flex flex-col min-w-0">
                    <span className="text-xs font-semibold leading-tight truncate">
                      {Modulo.Etiqueta}
                    </span>
                    <span className={`text-[10px] leading-tight mt-0.5 truncate ${
                      EsActivo ? 'text-emerald-100 font-normal' : 'text-slate-400'
                    }`}>
                      {Modulo.Descripcion}
                    </span>
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Pie de Pagina del Sidebar — oculto cuando colapsado */}
        {!Colapsado && (
          <div className="p-3 border-t border-slate-800 bg-slate-950/60 text-center shrink-0">
            <p className="text-[10px] text-slate-500 font-mono whitespace-nowrap">
              AgroBovino &bull; v2.4 Desktop / Web
            </p>
          </div>
        )}
      </aside>
    </>
  );
}
