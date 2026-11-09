// AgroBovino - Modulo de Alimentacion y Raciones (React en JavaScript)
// Reglas: PascalCase estricto, sin guiones bajos, sin tildes

import React, { useState } from 'react';
import { Wheat, Plus, Package, AlertTriangle, Check, Trash2 } from 'lucide-react';

export function ControlAlimentacion({
  Alimentos: AlimentosProp,
  Insumos: InsumosProp,
  AlRegistrarInsumo,
  AlRegistrarConsumo,
  AlEliminarInsumo,
  UsuarioActual,
  SimboloMoneda = 'L',
}) {
  const EsAdministrador = !UsuarioActual || ['Administrador', 'Ganadero'].includes(UsuarioActual?.RolUsuario);
  const Alimentos = (Array.isArray(AlimentosProp) && AlimentosProp.length > 0)
    ? AlimentosProp
    : (Array.isArray(InsumosProp) ? InsumosProp : (Array.isArray(AlimentosProp) ? AlimentosProp : []));

  const [MostrarFormInsumo, EstablecerMostrarFormInsumo] = useState(false);
  const [IdAlimento, EstablecerIdAlimento] = useState('');
  const [NombreInsumo, EstablecerNombreInsumo] = useState('');
  const [TipoCategoria, EstablecerTipoCategoria] = useState('Forraje');
  const [StockKilogramos, EstablecerStockKilogramos] = useState(5000);
  const [CostoPorKg, EstablecerCostoPorKg] = useState(3.5);
  const [RacionDiaria, EstablecerRacionDiaria] = useState(10);
  const [LoteAsignado, EstablecerLoteAsignado] = useState('Lote General 1');

  // Estado para registrar consumo rápido
  const [InsumoSeleccionadoParaConsumo, EstablecerInsumoParaConsumo] = useState(null);
  const [CantidadConsumo, EstablecerCantidadConsumo] = useState(50);

  const TotalStock = Alimentos.reduce((Acc, Item) => Acc + Number(Item.StockDisponibleKilogramos || 0), 0);
  const CostoDiarioTotal = Alimentos.reduce(
    (Acc, Item) => Acc + (Number(Item.RacionDiariaKilogramos || 0) * Number(Item.CostoPorKilogramo || 0)),
    0
  );

  const GuardarNuevoInsumo = async (e) => {
    e.preventDefault();
    if (!NombreInsumo || !NombreInsumo.trim()) {
      alert('Por favor, ingrese el nombre del insumo de alimentación');
      return;
    }

    const GeneradorId = (IdAlimento && typeof IdAlimento === 'string' && IdAlimento.trim())
      ? IdAlimento.trim().toUpperCase()
      : `ALM-${Date.now().toString(36).toUpperCase()}`;

    const StockFinal = Math.max(0, Number(StockKilogramos) || 0);
    const CostoFinal = Math.max(0, Number(CostoPorKg) || 0);
    const RacionFinal = Math.max(0, Number(RacionDiaria) || 0);

    const NuevoInsumo = {
      IdAlimento: GeneradorId,
      NombreInsumo: NombreInsumo.trim(),
      TipoCategoria: TipoCategoria || 'Forraje',
      StockDisponibleKilogramos: StockFinal,
      CostoPorKilogramo: CostoFinal,
      RacionDiariaKilogramos: RacionFinal,
      LoteAsignado: (LoteAsignado && LoteAsignado.trim()) ? LoteAsignado.trim() : 'Lote General 1',
      CostoDiarioCalculado: Number((RacionFinal * CostoFinal).toFixed(2)),
    };

    try {
      if (AlRegistrarInsumo) {
        await AlRegistrarInsumo(NuevoInsumo);
      }
      EstablecerMostrarFormInsumo(false);
      EstablecerNombreInsumo('');
      EstablecerIdAlimento('');
      EstablecerTipoCategoria('Forraje');
      EstablecerStockKilogramos(5000);
      EstablecerCostoPorKg(3.5);
      EstablecerRacionDiaria(10);
      EstablecerLoteAsignado('Lote General 1');
    } catch (Err) {
      console.error('Error al guardar el insumo:', Err);
      alert('Error al registrar el insumo de alimentación.');
    }
  };

  const ConfirmarConsumo = (e) => {
    e.preventDefault();
    const CantidadFinal = Math.max(0, Number(CantidadConsumo) || 0);
    if (!InsumoSeleccionadoParaConsumo || CantidadFinal <= 0) return;

    AlRegistrarConsumo(InsumoSeleccionadoParaConsumo, CantidadFinal);
    EstablecerInsumoParaConsumo(null);
    EstablecerCantidadConsumo(50);
  };

  return (
    <div className="space-y-4">
      {/* Resumen de Insumos y Costos */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-white p-4 rounded border border-slate-200">
        <div>
          <span className="text-xs text-slate-500">Insumos Registrados</span>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">{Alimentos.length}</div>
          <span className="text-[11px] text-slate-400">Dietas y Suplementos</span>
        </div>
        <div>
          <span className="text-xs text-slate-500">Stock Total en Bodega</span>
          <div className="text-2xl font-bold font-mono tabular-nums text-emerald-700">
            {TotalStock.toLocaleString()} kg
          </div>
          <span className="text-[11px] text-slate-400">Forrajes, Concentrados y Sales</span>
        </div>
        <div>
          <span className="text-xs text-slate-500">Costo Diario de Racion Hato</span>
          <div className="text-2xl font-bold font-mono tabular-nums text-indigo-700">
            {SimboloMoneda} {CostoDiarioTotal.toFixed(2)}
          </div>
          <span className="text-[11px] text-slate-400">Gasto Operativo Estimado / Dia</span>
        </div>
      </div>

      {/* Barra de Acciones */}
      <div className="flex items-center justify-between bg-white p-3 rounded border border-slate-200">
        <div className="flex items-center gap-2">
          <Wheat className="w-4 h-4 text-emerald-600" />
          <span className="text-xs font-bold text-slate-800">
            Control de Dietas, Formulacion y Consumo de Piensos
          </span>
        </div>
        <button
          onClick={() => EstablecerMostrarFormInsumo(!MostrarFormInsumo)}
          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded font-semibold text-xs flex items-center gap-1 transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Nuevo Insumo Alimenticio
        </button>
      </div>

      {/* Formulario de Alta de Insumo */}
      {MostrarFormInsumo && (
        <form onSubmit={GuardarNuevoInsumo} className="p-4 bg-white border border-emerald-300 rounded shadow-sm space-y-3">
          <h3 className="font-bold text-slate-800 text-xs">Registrar Insumo de Alimentacion en Bodega</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div>
              <label className="block text-slate-600 text-[11px] mb-1">Nombre del Alimento:</label>
              <input
                type="text"
                value={NombreInsumo}
                onChange={e => EstablecerNombreInsumo(e.target.value)}
                placeholder="Ej. Silo de Sorgo"
                className="w-full p-1.5 border border-slate-300 rounded text-xs"
                required
              />
            </div>
            <div>
              <label className="block text-slate-600 text-[11px] mb-1">Categoria:</label>
              <select
                value={TipoCategoria}
                onChange={e => EstablecerTipoCategoria(e.target.value)}
                className="w-full p-1.5 border border-slate-300 rounded text-xs bg-slate-50 cursor-pointer"
              >
                <option value="Forraje">Forraje (Heno, Silo, Pasto)</option>
                <option value="Concentrado">Concentrado Granulado</option>
                <option value="Mineral">Sales Minerales / Premezcla</option>
                <option value="Suplemento">Suplemento Liquido / Melaza</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-600 text-[11px] mb-1">Stock Inicial (kg):</label>
              <input
                type="number"
                min="0"
                value={StockKilogramos}
                onKeyDown={e => { if (e.key === '-' || e.key === 'e' || e.key === 'E') e.preventDefault(); }}
                onChange={e => {
                  const Val = e.target.value;
                  if (Val === '') {
                    EstablecerStockKilogramos('');
                  } else {
                    const Num = parseFloat(Val);
                    EstablecerStockKilogramos(!isNaN(Num) ? Math.max(0, Num) : 0);
                  }
                }}
                className="w-full p-1.5 border border-slate-300 rounded text-xs font-mono"
                required
              />
            </div>
            <div>
              <label className="block text-slate-600 text-[11px] mb-1">Costo por kg ($):</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={CostoPorKg}
                onKeyDown={e => { if (e.key === '-' || e.key === 'e' || e.key === 'E') e.preventDefault(); }}
                onChange={e => {
                  const Val = e.target.value;
                  if (Val === '') {
                    EstablecerCostoPorKg('');
                  } else {
                    const Num = parseFloat(Val);
                    EstablecerCostoPorKg(!isNaN(Num) ? Math.max(0, Num) : 0);
                  }
                }}
                className="w-full p-1.5 border border-slate-300 rounded text-xs font-mono"
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-600 text-[11px] mb-1">Racion Diaria Estimada (kg/animal o lote):</label>
              <input
                type="number"
                step="0.1"
                min="0"
                value={RacionDiaria}
                onKeyDown={e => { if (e.key === '-' || e.key === 'e' || e.key === 'E') e.preventDefault(); }}
                onChange={e => {
                  const Val = e.target.value;
                  if (Val === '') {
                    EstablecerRacionDiaria('');
                  } else {
                    const Num = parseFloat(Val);
                    EstablecerRacionDiaria(!isNaN(Num) ? Math.max(0, Num) : 0);
                  }
                }}
                className="w-full p-1.5 border border-slate-300 rounded text-xs font-mono"
                required
              />
            </div>
            <div>
              <label className="block text-slate-600 text-[11px] mb-1">Lote o Corral Destino:</label>
              <input
                type="text"
                value={LoteAsignado}
                onChange={e => EstablecerLoteAsignado(e.target.value)}
                placeholder="Ej. Lote Terneros A, Vacas Ordeño"
                className="w-full p-1.5 border border-slate-300 rounded text-xs"
                required
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => EstablecerMostrarFormInsumo(false)}
              className="px-3 py-1 border border-slate-300 rounded text-xs text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Cancelar
            </button>
            <button type="submit" className="px-4 py-1 bg-emerald-600 text-white rounded text-xs font-semibold cursor-pointer">
              Guardar Insumo
            </button>
          </div>
        </form>
      )}

      {/* Modal Desplegable de Consumo */}
      {InsumoSeleccionadoParaConsumo && (
        <form onSubmit={ConfirmarConsumo} className="p-4 bg-amber-50/70 border border-amber-300 rounded space-y-3">
          <div className="flex items-center gap-2 text-amber-800 font-bold text-xs">
            <Package className="w-4 h-4" />
            <span>Registrar Salida de Bodega / Consumo Diario para: {InsumoSeleccionadoParaConsumo}</span>
          </div>
          <div className="flex items-center gap-3">
            <div>
              <label className="block text-slate-700 text-[11px] mb-1">Kilogramos Servidos al Ganado:</label>
              <input
                type="number"
                min="0"
                value={CantidadConsumo}
                onKeyDown={e => { if (e.key === '-' || e.key === 'e' || e.key === 'E') e.preventDefault(); }}
                onChange={e => {
                  const Val = e.target.value;
                  if (Val === '') {
                    EstablecerCantidadConsumo('');
                  } else {
                    const Num = parseFloat(Val);
                    EstablecerCantidadConsumo(!isNaN(Num) ? Math.max(0, Num) : 0);
                  }
                }}
                className="p-1.5 border border-slate-300 rounded font-mono text-xs w-36 bg-white"
                required
              />
            </div>
            <button
              type="submit"
              className="mt-4 px-4 py-1.5 bg-amber-600 hover:bg-amber-500 text-white font-semibold rounded text-xs flex items-center gap-1 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" /> Confirmar Descuento de Stock
            </button>
            <button
              type="button"
              onClick={() => EstablecerInsumoParaConsumo(null)}
              className="mt-4 px-3 py-1.5 border border-slate-300 rounded text-xs text-slate-700 hover:bg-white cursor-pointer"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {/* Tabla de Raciones y Stock */}
      <div className="bg-white rounded border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto w-full">
          <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-100/80 text-slate-600 border-b border-slate-200 font-semibold uppercase text-[11px]">
              <th className="py-2.5 px-3">Identificador</th>
              <th className="py-2.5 px-3">Insumo / Alimento</th>
              <th className="py-2.5 px-3">Categoria</th>
              <th className="py-2.5 px-3 text-right">Stock Disponible</th>
              <th className="py-2.5 px-3 text-right">Costo / kg</th>
              <th className="py-2.5 px-3 text-right">Racion Asignada</th>
              <th className="py-2.5 px-3">Lote Destino</th>
              <th className="py-2.5 px-3 text-right">Costo Diario</th>
              <th className="py-2.5 px-3 text-right">Accion</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {Alimentos.map((Item, Indice) => {
              const StockBajo = Item.StockDisponibleKilogramos < 1500;
              const CostoDiario = Number((Item.RacionDiariaKilogramos * Item.CostoPorKilogramo).toFixed(2));
              const EsFilaAzul = Indice % 2 === 1;

              return (
                <tr
                  key={Item.IdAlimento}
                  style={{ backgroundColor: EsFilaAzul ? '#b3e5fc' : '#FFFFFF' }}
                  className={`transition-colors ${EsFilaAzul ? 'hover:bg-[#9fe3fb]' : 'hover:bg-slate-50'}`}
                >
                  <td className="py-2.5 px-3 font-mono font-bold text-slate-900 tabular-nums">
                    {Item.IdAlimento}
                  </td>
                  <td className="py-2.5 px-3 font-medium text-slate-800">
                    {Item.NombreInsumo}
                  </td>
                  <td className="py-2.5 px-3 text-slate-600">
                    {Item.TipoCategoria}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums">
                    <span className={StockBajo ? 'text-amber-700 flex items-center justify-end gap-1' : 'text-slate-800'}>
                      {StockBajo && <AlertTriangle className="w-3 h-3 text-amber-600" />}
                      {Item.StockDisponibleKilogramos.toLocaleString()} kg
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-slate-600 tabular-nums">
                    {SimboloMoneda} {Item.CostoPorKilogramo.toFixed(2)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-medium text-slate-800 tabular-nums">
                    {Item.RacionDiariaKilogramos} kg/dia
                  </td>
                  <td className="py-2.5 px-3 text-slate-600">
                    {Item.LoteAsignado}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-700 tabular-nums">
                    {SimboloMoneda} {CostoDiario.toFixed(2)}
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => EstablecerInsumoParaConsumo(Item.IdAlimento)}
                        className="px-2 py-1 text-[11px] font-medium text-indigo-700 hover:text-indigo-900 hover:bg-indigo-50 border border-indigo-200 rounded transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Registrar Consumo
                      </button>
                      {AlEliminarInsumo && EsAdministrador && (
                        <button
                          onClick={async () => {
                            if (window.confirm(`¿Desea eliminar / descartar el insumo "${Item.NombreInsumo}" (${Item.IdAlimento})?`)) {
                              await AlEliminarInsumo(Item.IdAlimento);
                            }
                          }}
                          className="px-2 py-1 text-[11px] font-medium text-rose-700 hover:text-white hover:bg-rose-600 border border-rose-200 rounded transition-colors flex items-center gap-1 whitespace-nowrap cursor-pointer"
                          title="Eliminar o descartar insumo de alimentación"
                        >
                          <Trash2 className="w-3 h-3 text-rose-600 hover:text-white" />
                          <span>Descartar</span>
                        </button>
                      )}
                    </div>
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
