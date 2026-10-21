// AgroBovino - Modulo de Traslados y Operaciones Comerciales (React en JavaScript)
// Reglas: PascalCase estricto, sin guiones bajos, sin tildes

import React, { useState } from 'react';
import { ArrowRightLeft, DollarSign, Plus, Truck, ShoppingCart } from 'lucide-react';

export function RegistroOperaciones({
  Bovinos = [],
  AlRegistrarTraslado,
  AlRegistrarTransaccion,
}) {
  const [PestanaInterna, EstablecerPestanaInterna] = useState('Traslados');

  // Formulario de Traslado
  const [MostrarFormTraslado, EstablecerMostrarFormTraslado] = useState(false);
  const [AreteTraslado, EstablecerAreteTraslado] = useState(Bovinos[0]?.IdArete || '');
  const [Origen, EstablecerOrigen] = useState('Corral Principal');
  const [Destino, EstablecerDestino] = useState('Potrero Este 4');
  const [Transportista, EstablecerTransportista] = useState('Transportes Ganaderos');
  const [Destinatario, EstablecerDestinatario] = useState('Rancho Central');

  // Formulario de Transaccion Comercial
  const [MostrarFormComercial, EstablecerMostrarFormComercial] = useState(false);
  const [AreteComercial, EstablecerAreteComercial] = useState(Bovinos[0]?.IdArete || '');
  const [TipoTransaccion, EstablecerTipoTransaccion] = useState('Vendido');
  const [Precio, EstablecerPrecio] = useState(22000);
  const [ProveedorOComprador, EstablecerProveedorOComprador] = useState('Comercializadora Agropecuaria');

  // Compilar todas las operaciones de los bovinos
  const TodosLosTraslados = [];
  const TodasLasTransacciones = [];

  Bovinos.forEach(B => {
    if (B.ListaTraslados) TodosLosTraslados.push(...B.ListaTraslados);
    if (B.ListaTransacciones) TodasLasTransacciones.push(...B.ListaTransacciones);
  });

  const EnviarTraslado = (e) => {
    e.preventDefault();
    if (!AreteTraslado || !Destino) return;

    const FechaHoy = new Date().toISOString().split('T')[0];
    AlRegistrarTraslado({
      IdArete: AreteTraslado,
      Origen,
      Destino,
      FechaTraslado: FechaHoy,
      ProveedorTransporte: Transportista,
      Destinatario,
      FechaEntregaEsperada: FechaHoy,
    });
    EstablecerMostrarFormTraslado(false);
  };

  const EnviarTransaccion = (e) => {
    e.preventDefault();
    if (!AreteComercial) return;

    const FechaHoy = new Date().toISOString().split('T')[0];
    AlRegistrarTransaccion({
      IdArete: AreteComercial,
      TipoTransaccion,
      Precio: Number(Precio),
      Fecha: FechaHoy,
      ProveedorOComprador,
    });
    EstablecerMostrarFormComercial(false);
  };

  return (
    <div className="space-y-4">
      {/* Selector de Sub-Pestaña y Acciones */}
      <div className="flex items-center justify-between bg-white p-3 rounded border border-slate-200">
        <div className="flex items-center gap-2">
          <button
            onClick={() => EstablecerPestanaInterna('Traslados')}
            className={`px-3 py-1.5 rounded text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer ${
              PestanaInterna === 'Traslados'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Truck className="w-3.5 h-3.5" />
            Movimientos y Traslados ({TodosLosTraslados.length})
          </button>
          <button
            onClick={() => EstablecerPestanaInterna('Comercial')}
            className={`px-3 py-1.5 rounded text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer ${
              PestanaInterna === 'Comercial'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            Transacciones Comerciales ({TodasLasTransacciones.length})
          </button>
        </div>

        {PestanaInterna === 'Traslados' ? (
          <button
            onClick={() => EstablecerMostrarFormTraslado(!MostrarFormTraslado)}
            className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded font-semibold text-xs flex items-center gap-1 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Nuevo Traslado
          </button>
        ) : (
          <button
            onClick={() => EstablecerMostrarFormComercial(!MostrarFormComercial)}
            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded font-semibold text-xs flex items-center gap-1 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Nueva Compra / Venta
          </button>
        )}
      </div>

      {/* Formulario de Traslado */}
      {MostrarFormTraslado && (
        <form onSubmit={EnviarTraslado} className="p-4 bg-white border border-indigo-300 rounded space-y-3">
          <h3 className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
            <ArrowRightLeft className="w-4 h-4 text-indigo-600" />
            Generar Operacion de Traslado de Ganado
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            <div>
              <label className="block text-slate-600 text-[11px] mb-1">Ejemplar Bovino:</label>
              <select
                value={AreteTraslado}
                onChange={e => EstablecerAreteTraslado(e.target.value)}
                className="w-full p-1.5 border border-slate-300 rounded text-xs bg-slate-50 font-mono cursor-pointer"
              >
                {Bovinos.map(B => (
                  <option key={B.IdArete} value={B.IdArete}>
                    {B.IdArete} - {B.NombreApodo || B.DatosBiologicos?.EtapaEtaria}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-slate-600 text-[11px] mb-1">Origen:</label>
              <input
                type="text"
                value={Origen}
                onChange={e => EstablecerOrigen(e.target.value)}
                className="w-full p-1.5 border border-slate-300 rounded text-xs"
                required
              />
            </div>
            <div>
              <label className="block text-slate-600 text-[11px] mb-1">Destino:</label>
              <input
                type="text"
                value={Destino}
                onChange={e => EstablecerDestino(e.target.value)}
                className="w-full p-1.5 border border-slate-300 rounded text-xs"
                required
              />
            </div>
            <div>
              <label className="block text-slate-600 text-[11px] mb-1">Transportista:</label>
              <input
                type="text"
                value={Transportista}
                onChange={e => EstablecerTransportista(e.target.value)}
                className="w-full p-1.5 border border-slate-300 rounded text-xs"
                required
              />
            </div>
            <div>
              <label className="block text-slate-600 text-[11px] mb-1">Destinatario:</label>
              <input
                type="text"
                value={Destinatario}
                onChange={e => EstablecerDestinatario(e.target.value)}
                className="w-full p-1.5 border border-slate-300 rounded text-xs"
                required
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => EstablecerMostrarFormTraslado(false)}
              className="px-3 py-1 border border-slate-300 rounded text-xs text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Cancelar
            </button>
            <button type="submit" className="px-4 py-1 bg-indigo-600 text-white rounded text-xs font-semibold cursor-pointer">
              Asentar Traslado
            </button>
          </div>
        </form>
      )}

      {/* Formulario de Transaccion Comercial */}
      {MostrarFormComercial && (
        <form onSubmit={EnviarTransaccion} className="p-4 bg-white border border-emerald-300 rounded space-y-3">
          <h3 className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
            <DollarSign className="w-4 h-4 text-emerald-600" />
            Registrar Transaccion Comercial
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div>
              <label className="block text-slate-600 text-[11px] mb-1">Bovino:</label>
              <select
                value={AreteComercial}
                onChange={e => EstablecerAreteComercial(e.target.value)}
                className="w-full p-1.5 border border-slate-300 rounded text-xs bg-slate-50 font-mono cursor-pointer"
              >
                {Bovinos.map(B => (
                  <option key={B.IdArete} value={B.IdArete}>
                    {B.IdArete} ({B.NombreApodo || B.DatosBiologicos?.EtapaEtaria})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-slate-600 text-[11px] mb-1">Tipo de Operacion:</label>
              <select
                value={TipoTransaccion}
                onChange={e => EstablecerTipoTransaccion(e.target.value)}
                className="w-full p-1.5 border border-slate-300 rounded text-xs bg-slate-50 cursor-pointer"
              >
                <option value="Vendido">Venta de Ejemplar (Ingreso)</option>
                <option value="Comprado">Compra / Adquisicion (Gasto)</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-600 text-[11px] mb-1">Precio Acordado ($):</label>
              <input
                type="number"
                value={Precio}
                onChange={e => EstablecerPrecio(Number(e.target.value))}
                className="w-full p-1.5 border border-slate-300 rounded text-xs font-mono"
                required
              />
            </div>
            <div>
              <label className="block text-slate-600 text-[11px] mb-1">Contraparte (Proveedor/Comprador):</label>
              <input
                type="text"
                value={ProveedorOComprador}
                onChange={e => EstablecerProveedorOComprador(e.target.value)}
                className="w-full p-1.5 border border-slate-300 rounded text-xs"
                required
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => EstablecerMostrarFormComercial(false)}
              className="px-3 py-1 border border-slate-300 rounded text-xs text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Cancelar
            </button>
            <button type="submit" className="px-4 py-1 bg-emerald-600 text-white rounded text-xs font-semibold cursor-pointer">
              Asentar Transaccion
            </button>
          </div>
        </form>
      )}

      {/* Tablas de Operaciones */}
      <div className="bg-white rounded border border-slate-200 overflow-hidden text-xs">
        {PestanaInterna === 'Traslados' ? (
          TodosLosTraslados.length === 0 ? (
            <div className="p-8 text-center text-slate-500">
              No hay traslados registrados en la bitacora de movimientos.
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-100/80 text-slate-600 border-b border-slate-200 font-semibold uppercase text-[11px]">
                  <th className="py-2.5 px-3">Arete</th>
                  <th className="py-2.5 px-3">Origen</th>
                  <th className="py-2.5 px-3">Destino</th>
                  <th className="py-2.5 px-3">Transportista</th>
                  <th className="py-2.5 px-3">Destinatario</th>
                  <th className="py-2.5 px-3 text-right">Fecha Traslado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {TodosLosTraslados.map((T, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3 font-mono font-bold text-slate-900 tabular-nums">{T.IdArete}</td>
                    <td className="py-2.5 px-3 text-slate-800">{T.Origen}</td>
                    <td className="py-2.5 px-3 font-semibold text-indigo-700">{T.Destino}</td>
                    <td className="py-2.5 px-3 text-slate-600">{T.ProveedorTransporte}</td>
                    <td className="py-2.5 px-3 text-slate-600">{T.Destinatario}</td>
                    <td className="py-2.5 px-3 text-right font-mono text-slate-500 tabular-nums">{T.FechaTraslado}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )
        ) : TodasLasTransacciones.length === 0 ? (
          <div className="p-8 text-center text-slate-500">
            No hay transacciones comerciales de compra o venta registradas.
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-100/80 text-slate-600 border-b border-slate-200 font-semibold uppercase text-[11px]">
                <th className="py-2.5 px-3">Arete</th>
                <th className="py-2.5 px-3">Tipo de Transaccion</th>
                <th className="py-2.5 px-3 text-right">Precio Comercial</th>
                <th className="py-2.5 px-3">Cliente / Proveedor</th>
                <th className="py-2.5 px-3 text-right">Fecha de Operacion</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {TodasLasTransacciones.map((Tr, idx) => (
                <tr key={idx} className="hover:bg-slate-50">
                  <td className="py-2.5 px-3 font-mono font-bold text-slate-900 tabular-nums">{Tr.IdArete}</td>
                  <td className="py-2.5 px-3">
                    <span
                      className={`font-semibold ${
                        Tr.TipoTransaccion === 'Vendido' ? 'text-emerald-700' : 'text-blue-700'
                      }`}
                    >
                      {Tr.TipoTransaccion}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900 tabular-nums">
                    ${Tr.Precio.toLocaleString()}
                  </td>
                  <td className="py-2.5 px-3 text-slate-700">{Tr.ProveedorOComprador}</td>
                  <td className="py-2.5 px-3 text-right font-mono text-slate-500 tabular-nums">{Tr.Fecha}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
