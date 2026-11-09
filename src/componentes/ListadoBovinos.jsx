import React, { useState } from 'react';
import { Search, Filter, Eye, Trash2, Tag, MapPin, FileSpreadsheet, Upload, Plus } from 'lucide-react';
import { ServicioExcel } from '../servicios/ServicioExcel.js';
import { ModalImportarExcel } from './ModalImportarExcel.jsx';

export function ListadoBovinos({
  Bovinos = [],
  AlSeleccionarBovino,
  AlEliminarBovino,
  AlAbrirNuevoBovino,
  SitiosDisponibles = [],
  AlActualizarInventario,
}) {
  const [TextoBusqueda, EstablecerTextoBusqueda] = useState('');
  const [FiltroSexo, EstablecerFiltroSexo] = useState('Todos');
  const [FiltroCondicion, EstablecerFiltroCondicion] = useState('Todos');
  const [MostrarModalExcel, EstablecerMostrarModalExcel] = useState(false);
  const [ExportandoExcel, EstablecerExportandoExcel] = useState(false);

  const BovinosFiltrados = Bovinos.filter(B => {
    const CoincideTexto =
      B.IdArete.toLowerCase().includes(TextoBusqueda.toLowerCase()) ||
      (B.NombreApodo && B.NombreApodo.toLowerCase().includes(TextoBusqueda.toLowerCase())) ||
      (B.OrigenLugar && B.OrigenLugar.toLowerCase().includes(TextoBusqueda.toLowerCase())) ||
      (B.OrigenTipo && B.OrigenTipo.toLowerCase().includes(TextoBusqueda.toLowerCase())) ||
      (B.ComposicionRaza?.RazaEspecifica && B.ComposicionRaza.RazaEspecifica.toLowerCase().includes(TextoBusqueda.toLowerCase()));

    const CoincideSexo = FiltroSexo === 'Todos' || B.DatosBiologicos?.Sexo === FiltroSexo;
    const CoincideCondicion = FiltroCondicion === 'Todos' || B.EstadoSalud?.CondicionActual === FiltroCondicion;

    return CoincideTexto && CoincideSexo && CoincideCondicion;
  });

  const TotalVivos = Bovinos.filter(B => B.EstadoSalud?.CondicionActual === 'Vivo').length;
  const TotalEnfermos = Bovinos.filter(B => B.EstadoSalud?.CondicionMedica === 'Enfermo').length;
  const TotalGestantes = Bovinos.filter(B => B.EstadoSalud?.EstadoReproductivo?.EstadoReproductivo === 'Embarazo').length;

  return (
    <div className="space-y-4">
      {/* Resumen Rapido Superior */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-white p-4 rounded border border-slate-200">
        <div>
          <span className="text-xs text-slate-500">Total Hato Bovino</span>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">{Bovinos.length}</div>
          <span className="text-[11px] text-slate-400">Ejemplares Registrados</span>
        </div>
        <div>
          <span className="text-xs text-slate-500">Ejemplares Vivos</span>
          <div className="text-2xl font-bold font-mono tabular-nums text-emerald-700">{TotalVivos}</div>
          <span className="text-[11px] text-slate-400">En Pastoreo o Corral</span>
        </div>
        <div>
          <span className="text-xs text-slate-500">Enfermos / Tratamiento</span>
          <div className="text-2xl font-bold font-mono tabular-nums text-amber-700">{TotalEnfermos}</div>
          <span className="text-[11px] text-slate-400">Atencion Veterinaria</span>
        </div>
        <div>
          <span className="text-xs text-slate-500">Hembras en Gestacion</span>
          <div className="text-2xl font-bold font-mono tabular-nums text-indigo-700">{TotalGestantes}</div>
          <span className="text-[11px] text-slate-400">Seguimiento Reproductivo</span>
        </div>
      </div>

      {/* Barra de Filtros y Busqueda */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-white p-3 rounded border border-slate-200">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={TextoBusqueda}
            onChange={e => EstablecerTextoBusqueda(e.target.value)}
            placeholder="Buscar por arete, apodo o raza..."
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-600"
          />
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 text-xs text-slate-600">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span>Sexo:</span>
            <select
              value={FiltroSexo}
              onChange={e => EstablecerFiltroSexo(e.target.value)}
              className="py-1 px-2 text-xs bg-slate-50 border border-slate-200 rounded text-slate-800 focus:outline-none cursor-pointer"
            >
              <option value="Todos">Todos</option>
              <option value="Macho">Machos</option>
              <option value="Hembra">Hembras</option>
            </select>
          </div>

          <div className="flex items-center gap-1 text-xs text-slate-600">
            <span>Condicion:</span>
            <select
              value={FiltroCondicion}
              onChange={e => EstablecerFiltroCondicion(e.target.value)}
              className="py-1 px-2 text-xs bg-slate-50 border border-slate-200 rounded text-slate-800 focus:outline-none cursor-pointer"
            >
              <option value="Todos">Todas</option>
              <option value="Vivo">Vivo</option>
              <option value="Muerto">Muerto</option>
              <option value="Vendido">Vendido</option>
              <option value="EnEsperaDeTraslado">En Traslado</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 ml-auto">
            <button
              type="button"
              onClick={() => {
                try {
                  EstablecerExportandoExcel(true);
                  ServicioExcel.ExportarDatosExcel({
                    Bovinos: BovinosFiltrados,
                    NombreSitio: 'Inventario_Filtrado',
                  });
                } finally {
                  EstablecerExportandoExcel(false);
                }
              }}
              disabled={ExportandoExcel}
              className="px-2.5 py-1.5 bg-emerald-700 hover:bg-emerald-600 text-white rounded text-xs font-semibold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer disabled:opacity-60"
              title="Descargar este listado en archivo Excel"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>{ExportandoExcel ? 'Exportando...' : 'Exportar Excel'}</span>
            </button>

            <button
              type="button"
              onClick={() => EstablecerMostrarModalExcel(true)}
              className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 rounded text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Cargar ejemplares desde archivo Excel"
            >
              <Upload className="w-3.5 h-3.5 text-emerald-700" />
              <span>Importar Excel</span>
            </button>

            <button
              type="button"
              onClick={AlAbrirNuevoBovino}
              className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-xs font-semibold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nuevo</span>
            </button>
          </div>
        </div>
      </div>

      {/* Tabla de Hato de Alta Densidad */}
      <div className="bg-white rounded border border-slate-200 overflow-hidden">
        {BovinosFiltrados.length === 0 ? (
          <div className="p-8 text-center">
            <Tag className="w-8 h-8 mx-auto text-slate-300 mb-2" />
            <p className="text-sm font-semibold text-slate-700">No se encontraron bovinos</p>
            <p className="text-xs text-slate-500 mb-4">Verifica los filtros aplicados o registra un nuevo animal.</p>
            <button
              onClick={AlAbrirNuevoBovino}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded transition-colors cursor-pointer"
            >
              Registrar Primer Bovino
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100/80 text-slate-600 border-b border-slate-200 font-semibold uppercase text-[11px]">
                  <th className="py-2.5 px-3">Arete / Chapa</th>
                  <th className="py-2.5 px-3">Datos Biologicos</th>
                  <th className="py-2.5 px-3">Raza y Linaje</th>
                  <th className="py-2.5 px-3">Ubicacion y Peso</th>
                  <th className="py-2.5 px-3">Estado de Salud</th>
                  <th className="py-2.5 px-3">Reproduccion</th>
                  <th className="py-2.5 px-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {BovinosFiltrados.map((Bovino, Indice) => {
                  const EsEnfermo = Bovino.EstadoSalud?.CondicionMedica === 'Enfermo';
                  const EsMuerto = Bovino.EstadoSalud?.CondicionActual === 'Muerto';
                  const EsVendido = Bovino.EstadoSalud?.CondicionActual === 'Vendido';
                  const EsFilaAzul = Indice % 2 === 1;

                  return (
                    <tr
                      key={Bovino.IdArete}
                      style={{ backgroundColor: EsFilaAzul ? '#b3e5fc' : '#FFFFFF' }}
                      className={`transition-colors group cursor-pointer ${
                        EsFilaAzul ? 'hover:bg-[#9fe3fb]' : 'hover:bg-slate-50'
                      }`}
                      onClick={() => AlSeleccionarBovino(Bovino)}
                    >
                      {/* Arete e Identificador */}
                      <td className="py-2.5 px-3">
                        <div className="flex flex-col">
                          <span className="font-mono font-bold text-slate-900 tabular-nums">
                            {Bovino.IdArete}
                          </span>
                          <span className={`text-[11px] ${EsFilaAzul ? 'text-slate-700 font-medium' : 'text-slate-500'}`}>
                            {Bovino.NombreApodo || 'Sin apodo'}
                          </span>
                        </div>
                      </td>

                      {/* Datos Biologicos (Zero-Pill) */}
                      <td className="py-2.5 px-3">
                        <div className="flex flex-col text-[11px] text-slate-700">
                          <div className="flex items-center gap-1 font-semibold text-slate-900">
                            <span>{Bovino.DatosBiologicos?.Sexo}</span>
                            <span aria-hidden="true" className={EsFilaAzul ? 'text-slate-600' : 'text-slate-400'}>·</span>
                            <span>{Bovino.DatosBiologicos?.EtapaEtaria}</span>
                          </div>
                          <span className={`text-[10px] ${EsFilaAzul ? 'text-slate-700' : 'text-slate-500'}`}>
                            Nac: {Bovino.DatosBiologicos?.FechaNacimiento}
                          </span>
                        </div>
                      </td>

                      {/* Composicion Raza */}
                      <td className="py-2.5 px-3">
                        <div className="flex flex-col text-[11px]">
                          <span className="font-semibold text-slate-900">
                            {Bovino.ComposicionRaza?.EsMestizo ? 'Mestizo' : Bovino.ComposicionRaza?.RazaEspecifica}
                          </span>
                          {Bovino.ComposicionRaza?.EsMestizo && (
                            <span className={`text-[10px] ${EsFilaAzul ? 'text-slate-700' : 'text-slate-500'}`}>
                              {Object.entries(Bovino.ComposicionRaza?.PorcentajesMestizaje || {})
                                .map(([R, P]) => `${P}% ${R}`)
                                .join(' / ')}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Ubicacion y Peso */}
                      <td className="py-2.5 px-3">
                        <div className="flex flex-col text-[11px]">
                          <span className="flex items-center gap-1 font-medium text-slate-800">
                            <MapPin className={`w-3 h-3 ${EsFilaAzul ? 'text-slate-600' : 'text-slate-400'}`} />
                            {Bovino.UbicacionCorral}
                          </span>
                          <span className="font-mono text-slate-700 font-semibold tabular-nums text-[10px]">
                            {Bovino.PesoActualKilogramos} kg
                          </span>
                          <span className={`text-[10px] font-medium truncate max-w-[140px] ${
                            Bovino.OrigenTipo === 'NacidoEnFinca' ? 'text-emerald-800' : 'text-blue-800'
                          }`} title={Bovino.OrigenLugar || 'Finca Matriz'}>
                            {Bovino.OrigenTipo === 'NacidoEnFinca' ? 'Nacido en finca' : (Bovino.OrigenLugar || 'Comprado')}
                          </span>
                        </div>
                      </td>

                      {/* Estado de Salud */}
                      <td className="py-2.5 px-3">
                        <div className="flex flex-col text-[11px]">
                          <span
                            className={`font-semibold ${
                              EsMuerto
                                ? 'text-rose-800'
                                : EsVendido
                                ? 'text-slate-700'
                                : EsEnfermo
                                ? 'text-amber-800'
                                : 'text-emerald-800'
                            }`}
                          >
                            {Bovino.EstadoSalud?.CondicionActual}
                            {EsEnfermo && ` (${Bovino.EstadoSalud?.TipoEnfermedad})`}
                          </span>
                          <span className={`text-[10px] ${EsFilaAzul ? 'text-slate-700 font-medium' : 'text-slate-500'}`}>
                            Fisico: BCS {Bovino.EstadoSalud?.CondicionFisica}/5
                          </span>
                        </div>
                      </td>

                      {/* Estado Reproductivo */}
                      <td className="py-2.5 px-3">
                        <div className="flex flex-col text-[11px] text-slate-700">
                          <span className="font-medium">
                            {Bovino.EstadoSalud?.EstadoReproductivo?.EstadoReproductivo}
                          </span>
                          {Bovino.EstadoSalud?.EstadoReproductivo?.EstadoReproductivo === 'Embarazo' && (
                            <span className="text-[10px] text-indigo-600 font-mono tabular-nums">
                              {Bovino.EstadoSalud.EstadoReproductivo.DuracionEmbarazoMeses} meses gestacion
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Acciones */}
                      <td className="py-2.5 px-3 text-right" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => AlSeleccionarBovino(Bovino)}
                            title="Ver expediente completo"
                            className="p-1 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded transition-colors cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              if (confirm(`¿Confirma eliminar el registro del bovino ${Bovino.IdArete}?`)) {
                                AlEliminarBovino(Bovino.IdArete);
                              }
                            }}
                            title="Eliminar bovino"
                            className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal de Importacion de Bovinos desde Excel */}
      {MostrarModalExcel && (
        <ModalImportarExcel
          AlCerrar={() => EstablecerMostrarModalExcel(false)}
          AlCompletarImportacion={() => {
            EstablecerMostrarModalExcel(false);
            if (AlActualizarInventario) AlActualizarInventario();
          }}
          SitiosDisponibles={SitiosDisponibles}
        />
      )}
    </div>
  );
}
