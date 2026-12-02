// AgroBovino - Barra de Navegacion Inferior para Dispositivos Moviles (BarraInferiorMovil.jsx)
// Reglas: PascalCase estricto, sin guiones bajos, sin tildes, espanol tecnico

import React from 'react';
import { 
  LayoutDashboard, 
  ClipboardList, 
  Plus, 
  Briefcase, 
  Menu as IconoMenu 
} from 'lucide-react';

export function BarraInferiorMovil({
  PestanaActiva,
  AlCambiarPestana,
  AlAbrirNuevoBovino,
  AlAbrirMenuCompleto
}) {
  const Botones = [
    {
      Id: 'Dashboard',
      Etiqueta: 'Inicio',
      Icono: LayoutDashboard,
      Accion: () => AlCambiarPestana('Dashboard')
    },
    {
      Id: 'ListaBovinos',
      Etiqueta: 'Hato',
      Icono: ClipboardList,
      Accion: () => AlCambiarPestana('ListaBovinos')
    },
    {
      Id: 'Nuevo',
      Etiqueta: 'Registrar',
      Icono: Plus,
      EsBotonDestacado: true,
      Accion: AlAbrirNuevoBovino
    },
    {
      Id: 'OperacionesManejo',
      Etiqueta: 'Manejo',
      Icono: Briefcase,
      Accion: () => AlCambiarPestana('OperacionesManejo')
    },
    {
      Id: 'Menu',
      Etiqueta: 'Más',
      Icono: IconoMenu,
      Accion: AlAbrirMenuCompleto
    }
  ];

  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-slate-950/95 backdrop-blur-md border-t border-slate-800 text-white px-2 py-1.5 shadow-2xl pb-[max(env(safe-area-inset-bottom),0.35rem)]">
      <div className="flex items-center justify-around max-w-lg mx-auto">
        {Botones.map((Boton) => {
          const EsActivo = PestanaActiva === Boton.Id;
          const Icono = Boton.Icono;

          if (Boton.EsBotonDestacado) {
            return (
              <button
                key={Boton.Id}
                type="button"
                onClick={Boton.Accion}
                className="flex flex-col items-center justify-center -mt-5 group cursor-pointer focus:outline-none"
              >
                <div className="w-12 h-12 rounded-full bg-emerald-600 group-hover:bg-emerald-500 group-active:scale-95 text-white flex items-center justify-center shadow-lg shadow-emerald-950/60 border-2 border-slate-950 transition-all">
                  <Icono className="w-6 h-6 stroke-[2.5]" />
                </div>
                <span className="text-[10px] font-bold text-emerald-400 mt-1">
                  {Boton.Etiqueta}
                </span>
              </button>
            );
          }

          return (
            <button
              key={Boton.Id}
              type="button"
              onClick={Boton.Accion}
              className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-lg transition-colors cursor-pointer min-w-[56px] ${
                EsActivo 
                  ? 'text-emerald-400 font-bold' 
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icono className={`w-5 h-5 mb-0.5 ${EsActivo ? 'text-emerald-400' : 'text-slate-400'}`} />
              <span className={`text-[10px] leading-tight ${EsActivo ? 'text-emerald-400' : 'text-slate-400'}`}>
                {Boton.Etiqueta}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
