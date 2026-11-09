// AgroBovino - Vista de Historial Clinico y Sanitario (React en JavaScript)
// Reglas: PascalCase estricto, sin guiones bajos, sin tildes

import React, { useState } from 'react';
import { HeartPulse, Search, Eye, AlertCircle, CheckCircle, Activity } from 'lucide-react';

export function VistaHistorialClinico({ Bovinos = [], AlSeleccionarBovino }) {
  const [FiltroClinico, EstablecerFiltroClinico] = useState('Todos');
  const [BusquedaTexto, EstablecerBusquedaTexto] = useState('');

  const TotalSanos = Bovinos.filter(B => B.EstadoSalud?.CondicionMedica === 'Sano').length;
  const TotalEnfermos = Bovinos.filter(B => B.EstadoSalud?.CondicionMedica === 'Enfermo').length;
  const TotalRecuperados = Bovinos.filter(B => B.EstadoSalud?.CondicionMedica === 'RecientementeRecuperado').length;
  const TotalGestantes = Bovinos.filter(B => B.EstadoSalud?.EstadoReproductivo?.EstadoReproductivo === 'Embarazo').length;

  const BovinosFiltrados = Bovinos.filter(B => {
    const CondMedica = B.EstadoSalud?.CondicionMedica || 'Sano';
    if (FiltroClinico === 'Enfermos' && CondMedica !== 'Enfermo') return false;
    if (FiltroClinico === 'Sanos' && CondMedica !== 'Sano') return false;
    if (FiltroClinico === 'Gestantes' && B.EstadoSalud?.EstadoReproductivo?.EstadoReproductivo !== 'Embarazo') return false;

    if (BusquedaTexto) {
      const Termino = BusquedaTexto.toLowerCase();
      const Arete = B.IdArete.toLowerCase();
      const Apodo = (B.NombreApodo || '').toLowerCase();
      const Enfermedad = (B.EstadoSalud?.TipoEnfermedad || '').toLowerCase();
      return Arete.includes(Termino) || Apodo.includes(Termino) || Enfermedad.includes(Termino);
    }
    return true;
  });

  return (
    <div className="space-y-4">
      {/* Resumen Clinico de Emergencia y Monitoreo */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-white p-4 rounded border border-slate-200">
        <div>
          <span className="text-xs text-slate-500">Ejemplares Sanos</span>
          <div className="text-2xl font-bold font-mono text-emerald-700 tabular-nums">{TotalSanos}</div>
          <span className="text-[11px] text-slate-400">Condicion Medica Optima</span>
        </div>
        <div>
          <span className="text-xs text-slate-500">Enfermos en Observacion</span>
          <div className="text-2xl font-bold font-mono text-rose-700 tabular-nums">{TotalEnfermos}</div>
          <span className="text-[11px] text-slate-400">Tratamiento Veterinario</span>
        </div>
        <div>
          <span className="text-xs text-slate-500">Recientemente Recuperados</span>
          <div className="text-2xl font-bold font-mono text-indigo-700 tabular-nums">{TotalRecuperados}</div>
          <span className="text-[11px] text-slate-400">Alta Sanitaria y Seguimiento</span>
        </div>
        <div>
          <span className="text-xs text-slate-500">Hembras en Gestacion</span>
          <div className="text-2xl font-bold font-mono text-amber-700 tabular-nums">{TotalGestantes}</div>
          <span className="text-[11px] text-slate-400">Monitoreo Prenatal</span>
        </div>
      </div>

      {/* Filtros Clinicos */}
      <div className="bg-white rounded border border-slate-200 overflow-hidden">
        <div className="p-3 border-b border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={BusquedaTexto}
              onChange={e => EstablecerBusquedaTexto(e.target.value)}
              placeholder="Buscar por arete, enfermedad o diagnostico..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-emerald-600"
            />
          </div>

          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-slate-600 font-medium">Filtrar Estado:</span>
            <button
              onClick={() => EstablecerFiltroClinico('Todos')}
              className={`px-3 py-1 rounded text-xs cursor-pointer font-medium ${
                FiltroClinico === 'Todos' ? 'bg-slate-800 text-white' : 'bg-white border border-slate-300 text-slate-700'
              }`}
            >
              Todos
            </button>
            <button
              onClick={() => EstablecerFiltroClinico('Enfermos')}
              className={`px-3 py-1 rounded text-xs cursor-pointer font-medium ${
                FiltroClinico === 'Enfermos' ? 'bg-rose-700 text-white' : 'bg-white border border-slate-300 text-slate-700'
              }`}
            >
              Enfermos ({TotalEnfermos})
            </button>
            <button
              onClick={() => EstablecerFiltroClinico('Sanos')}
              className={`px-3 py-1 rounded text-xs cursor-pointer font-medium ${
                FiltroClinico === 'Sanos' ? 'bg-emerald-700 text-white' : 'bg-white border border-slate-300 text-slate-700'
              }`}
            >
              Sanos ({TotalSanos})
            </button>
            <button
              onClick={() => EstablecerFiltroClinico('Gestantes')}
              className={`px-3 py-1 rounded text-xs cursor-pointer font-medium ${
                FiltroClinico === 'Gestantes' ? 'bg-amber-700 text-white' : 'bg-white border border-slate-300 text-slate-700'
              }`}
            >
              Gestantes ({TotalGestantes})
            </button>
          </div>
        </div>

        {/* Tabla Clinica */}
        <div className="overflow-x-auto w-full">
          <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-100 text-slate-600 border-b border-slate-200 uppercase text-[11px] font-semibold">
              <th className="py-2.5 px-3">Arete / Identificador</th>
              <th className="py-2.5 px-3">Condicion Vital</th>
              <th className="py-2.5 px-3">Estado Medico</th>
              <th className="py-2.5 px-3">Diagnostico / Enfermedad</th>
              <th className="py-2.5 px-3">Condicion Corporal (BCS)</th>
              <th className="py-2.5 px-3">Fase Reproductiva</th>
              <th className="py-2.5 px-3 text-right">Expediente</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {BovinosFiltrados.map((Bovino, Indice) => {
              const CondMedica = Bovino.EstadoSalud?.CondicionMedica;
              const EsEnfermo = CondMedica === 'Enfermo';

              return (
                <tr 
                  key={Bovino.IdArete} 
                  style={{ backgroundColor: Indice % 2 === 0 ? '#FFFFFF' : '#b3e5fc' }}
                  className="hover:opacity-95 transition-opacity"
                >
                  <td className="py-2.5 px-3">
                    <div className="flex flex-col">
                      <span className="font-mono font-bold text-slate-900 tabular-nums">
                        {Bovino.IdArete}
                      </span>
                      <span className="text-[10px] text-slate-500">
                        {Bovino.NombreApodo || 'Sin apodo'}
                      </span>
                    </div>
                  </td>
                  <td className="py-2.5 px-3">
                    <span className="font-semibold text-slate-800">
                      {Bovino.EstadoSalud?.CondicionActual}
                    </span>
                  </td>
                  <td className="py-2.5 px-3">
                    <span
                      className={`font-semibold ${
                        EsEnfermo ? 'text-rose-700 flex items-center gap-1' : 'text-emerald-700 flex items-center gap-1'
                      }`}
                    >
                      {EsEnfermo ? <AlertCircle className="w-3.5 h-3.5" /> : <CheckCircle className="w-3.5 h-3.5" />}
                      {CondMedica}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-slate-700">
                    {EsEnfermo ? (
                      <span className="font-medium text-rose-800 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                        {Bovino.EstadoSalud?.TipoEnfermedad || 'Diagnostico pendiente'}
                      </span>
                    ) : (
                      <span className="text-slate-400">N/A (Sano)</span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-800 font-medium">
                    Grado {Bovino.EstadoSalud?.CondicionFisica || 4} de 5
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="flex flex-col">
                      <span className="font-medium text-slate-800">
                        {Bovino.EstadoSalud?.EstadoReproductivo?.EstadoReproductivo}
                      </span>
                      {Bovino.EstadoSalud?.EstadoReproductivo?.EstadoReproductivo === 'Embarazo' && (
                        <span className="text-[10px] font-mono text-indigo-700 tabular-nums">
                          {Bovino.EstadoSalud.EstadoReproductivo.DuracionEmbarazoMeses} meses
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <button
                      onClick={() => AlSeleccionarBovino(Bovino)}
                      className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded font-medium text-[11px] transition-colors cursor-pointer"
                    >
                      Ver Ficha
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        </div>
      </div>
    </div>
  );
}
