// AgroBovino - Modulo de Traslados y Operaciones Comerciales (React en JavaScript)
// Reglas: PascalCase estricto, sin guiones bajos, sin tildes

import React, { useState } from 'react';
import { ArrowRightLeft, DollarSign, Plus, Truck, ShoppingCart, Edit3, Trash2, X, Check, ShieldAlert } from 'lucide-react';

export function RegistroOperaciones({
  Bovinos = [],
  AlRegistrarTraslado,
  AlRegistrarTransaccion,
  UsuarioActual = null,
  AlEliminarTraslado,
  AlActualizarTraslado,
  SimboloMoneda = 'L',
}) {
  const EsAdministrador = UsuarioActual?.RolUsuario === 'Administrador';

  const [PestanaInterna, EstablecerPestanaInterna] = useState('Traslados');

  // Formulario de Traslado
  const [MostrarFormTraslado, EstablecerMostrarFormTraslado] = useState(false);
  const [AreteTraslado, EstablecerAreteTraslado] = useState(Bovinos[0]?.IdArete || '');
  const [Origen, EstablecerOrigen] = useState('Corral Principal');
  const [Destino, EstablecerDestino] = useState('Potrero Este 4');
  const [Transportista, EstablecerTransportista] = useState('Transportes Ganaderos');
  const [Destinatario, EstablecerDestinatario] = useState('Rancho Central');

  // Estado para Edicion de Traslado (Solo Administrador)
  const [TrasladoEnEdicion, EstablecerTrasladoEnEdicion] = useState(null);
  const [OrigenEdicion, EstablecerOrigenEdicion] = useState('');
  const [DestinoEdicion, EstablecerDestinoEdicion] = useState('');
  const [TransportistaEdicion, EstablecerTransportistaEdicion] = useState('');
  const [DestinatarioEdicion, EstablecerDestinatarioEdicion] = useState('');
  const [FechaEdicion, EstablecerFechaEdicion] = useState('');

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
    if (B.ListaTraslados) {
      B.ListaTraslados.forEach(T => {
        TodosLosTraslados.push({
          ...T,
          IdArete: T.IdArete || B.IdArete,
        });
      });
    }
    if (B.ListaTransacciones) {
      B.ListaTransacciones.forEach(Tr => {
        TodasLasTransacciones.push({
          ...Tr,
          IdArete: Tr.IdArete || B.IdArete,
        });
      });
    }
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

  const AbrirEdicionTraslado = (T) => {
    if (!EsAdministrador) return;
    EstablecerTrasladoEnEdicion(T);
    EstablecerOrigenEdicion(T.Origen || '');
    EstablecerDestinoEdicion(T.Destino || '');
    EstablecerTransportistaEdicion(T.ProveedorTransporte || '');
    EstablecerDestinatarioEdicion(T.Destinatario || '');
    EstablecerFechaEdicion(T.FechaTraslado || new Date().toISOString().split('T')[0]);
  };

  const GuardarEdicionTraslado = (e) => {
    e.preventDefault();
    if (!TrasladoEnEdicion || !OrigenEdicion || !DestinoEdicion) return;

    if (AlActualizarTraslado) {
      AlActualizarTraslado({
        IdOperacion: TrasladoEnEdicion.IdOperacion,
        IdArete: TrasladoEnEdicion.IdArete,
        Origen: OrigenEdicion,
        Destino: DestinoEdicion,
        ProveedorTransporte: TransportistaEdicion,
        Destinatario: DestinatarioEdicion,
        FechaTraslado: FechaEdicion,
        OrigenAnterior: TrasladoEnEdicion.Origen,
        DestinoAnterior: TrasladoEnEdicion.Destino,
        FechaAnterior: TrasladoEnEdicion.FechaTraslado,
      });
    }
    EstablecerTrasladoEnEdicion(null);
  };

  const ManejarDescartarTraslado = (T) => {
    if (!EsAdministrador) return;
    if (window.confirm(`¿Está seguro de descartar este registro de traslado del bovino ${T.IdArete}?`)) {
      if (AlEliminarTraslado) {
        AlEliminarTraslado(T.IdOperacion, T.IdArete, T);
      }
    }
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

      {/* Formulario de Alta de Traslado */}
      {MostrarFormTraslado && (
        <form onSubmit={EnviarTraslado} className="p-4 bg-white border border-indigo-300 rounded space-y-3">
          <h3 className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
            <ArrowRightLeft className="w-4 h-4 text-indigo-600" />
            Generar Operación de Traslado de Ganado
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

      {/* Modal / Formulario para Edicion de Traslado (Solo Administrador) */}
      {TrasladoEnEdicion && EsAdministrador && (
        <form onSubmit={GuardarEdicionTraslado} className="p-4 bg-amber-50/80 border border-amber-300 rounded shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
              <Edit3 className="w-4 h-4 text-amber-700" />
              Editar Registro de Traslado — Bovino <span className="font-mono text-amber-900 font-extrabold">{TrasladoEnEdicion.IdArete}</span>
            </h3>
            <span className="text-[10px] bg-amber-200/70 text-amber-900 px-2 py-0.5 rounded font-bold">
              Privilegio de Administrador
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            <div>
              <label className="block text-slate-700 text-[11px] font-medium mb-1">Origen:</label>
              <input
                type="text"
                value={OrigenEdicion}
                onChange={e => EstablecerOrigenEdicion(e.target.value)}
                className="w-full p-1.5 border border-slate-300 rounded text-xs bg-white"
                required
              />
            </div>
            <div>
              <label className="block text-slate-700 text-[11px] font-medium mb-1">Destino:</label>
              <input
                type="text"
                value={DestinoEdicion}
                onChange={e => EstablecerDestinoEdicion(e.target.value)}
                className="w-full p-1.5 border border-slate-300 rounded text-xs bg-white"
                required
              />
            </div>
            <div>
              <label className="block text-slate-700 text-[11px] font-medium mb-1">Transportista:</label>
              <input
                type="text"
                value={TransportistaEdicion}
                onChange={e => EstablecerTransportistaEdicion(e.target.value)}
                className="w-full p-1.5 border border-slate-300 rounded text-xs bg-white"
                required
              />
            </div>
            <div>
              <label className="block text-slate-700 text-[11px] font-medium mb-1">Destinatario:</label>
              <input
                type="text"
                value={DestinatarioEdicion}
                onChange={e => EstablecerDestinatarioEdicion(e.target.value)}
                className="w-full p-1.5 border border-slate-300 rounded text-xs bg-white"
                required
              />
            </div>
            <div>
              <label className="block text-slate-700 text-[11px] font-medium mb-1">Fecha de Traslado:</label>
              <input
                type="date"
                value={FechaEdicion}
                onChange={e => EstablecerFechaEdicion(e.target.value)}
                className="w-full p-1.5 border border-slate-300 rounded text-xs font-mono bg-white"
                required
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => EstablecerTrasladoEnEdicion(null)}
              className="px-3 py-1 border border-slate-300 rounded text-xs text-slate-700 hover:bg-white cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-1 bg-amber-700 hover:bg-amber-600 text-white font-semibold rounded text-xs flex items-center gap-1 cursor-pointer shadow-2xs"
            >
              <Check className="w-3.5 h-3.5" /> Guardar Cambios
            </button>
          </div>
        </form>
      )}

      {/* Formulario de Transaccion Comercial */}
      {MostrarFormComercial && (
        <form onSubmit={EnviarTransaccion} className="p-4 bg-white border border-emerald-300 rounded space-y-3">
          <h3 className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
            <DollarSign className="w-4 h-4 text-emerald-600" />
            Registrar Transacción Comercial
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-slate-600 text-[11px] mb-1">Ejemplar Bovino:</label>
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
              <label className="block text-slate-600 text-[11px] mb-1">Tipo de Operación:</label>
              <select
                value={TipoTransaccion}
                onChange={e => EstablecerTipoTransaccion(e.target.value)}
                className="w-full p-1.5 border border-slate-300 rounded text-xs bg-slate-50 cursor-pointer"
              >
                <option value="Vendido">Venta de Ejemplar (Ingreso)</option>
                <option value="Comprado">Compra / Adquisición (Gasto)</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-600 text-[11px] mb-1">Precio Acordado ({SimboloMoneda}):</label>
              <input
                type="number"
                min="0"
                value={Precio}
                onKeyDown={e => { if (e.key === '-' || e.key === 'e' || e.key === 'E') e.preventDefault(); }}
                onChange={e => {
                  const Val = e.target.value;
                  if (Val === '') {
                    EstablecerPrecio('');
                  } else {
                    const Num = parseFloat(Val);
                    EstablecerPrecio(!isNaN(Num) ? Math.max(0, Num) : 0);
                  }
                }}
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
              Asentar Transacción
            </button>
          </div>
        </form>
      )}

      {/* Tablas de Operaciones */}
      <div className="bg-white rounded border border-slate-200 overflow-hidden text-xs">
        {PestanaInterna === 'Traslados' ? (
          TodosLosTraslados.length === 0 ? (
            <div className="p-8 text-center text-slate-500">
              No hay traslados registrados en la bitácora de movimientos.
            </div>
          ) : (
            <div className="overflow-x-auto w-full">
              <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-100/80 text-slate-600 border-b border-slate-200 font-semibold uppercase text-[11px]">
                  <th className="py-2.5 px-3">Arete</th>
                  <th className="py-2.5 px-3">Origen</th>
                  <th className="py-2.5 px-3">Destino</th>
                  <th className="py-2.5 px-3">Transportista</th>
                  <th className="py-2.5 px-3">Destinatario</th>
                  <th className="py-2.5 px-3 text-right">Fecha Traslado</th>
                  {EsAdministrador && (
                    <th className="py-2.5 px-3 text-right">Acciones</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {TodosLosTraslados.map((T, idx) => {
                  const EsFilaAzul = idx % 2 === 1;
                  return (
                    <tr
                      key={T.IdOperacion || idx}
                      style={{ backgroundColor: EsFilaAzul ? '#b3e5fc' : '#FFFFFF' }}
                      className={`transition-colors ${EsFilaAzul ? 'hover:bg-[#9fe3fb]' : 'hover:bg-slate-50'}`}
                    >
                      <td className="py-2.5 px-3 font-mono font-bold text-slate-900 tabular-nums">{T.IdArete}</td>
                      <td className="py-2.5 px-3 text-slate-800">{T.Origen}</td>
                      <td className="py-2.5 px-3 font-semibold text-indigo-800">{T.Destino}</td>
                      <td className="py-2.5 px-3 text-slate-700">{T.ProveedorTransporte}</td>
                      <td className="py-2.5 px-3 text-slate-700">{T.Destinatario}</td>
                      <td className="py-2.5 px-3 text-right font-mono text-slate-700 font-medium tabular-nums">{T.FechaTraslado}</td>
                      {EsAdministrador && (
                        <td className="py-2.5 px-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => AbrirEdicionTraslado(T)}
                              className="p-1.5 rounded bg-white/80 hover:bg-amber-100 text-amber-800 border border-slate-300 transition-colors cursor-pointer"
                              title="Editar traslado (Administrador)"
                            >
                              <Edit3 className="w-3.5 h-3.5 text-amber-700" />
                            </button>
                            <button
                              type="button"
                              onClick={() => ManejarDescartarTraslado(T)}
                              className="p-1.5 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition-colors cursor-pointer"
                              title="Descartar / Eliminar traslado (Administrador)"
                            >
                              <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>
          )
        ) : TodasLasTransacciones.length === 0 ? (
          <div className="p-8 text-center text-slate-500">
            No hay transacciones comerciales de compra o venta registradas.
          </div>
        ) : (
          <div className="overflow-x-auto w-full">
            <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-100/80 text-slate-600 border-b border-slate-200 font-semibold uppercase text-[11px]">
                <th className="py-2.5 px-3">Arete</th>
                <th className="py-2.5 px-3">Tipo de Transacción</th>
                <th className="py-2.5 px-3 text-right">Precio Comercial</th>
                <th className="py-2.5 px-3">Cliente / Proveedor</th>
                <th className="py-2.5 px-3 text-right">Fecha de Operación</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {TodasLasTransacciones.map((Tr, idx) => {
                const EsFilaAzul = idx % 2 === 1;
                return (
                  <tr
                    key={idx}
                    style={{ backgroundColor: EsFilaAzul ? '#b3e5fc' : '#FFFFFF' }}
                    className={`transition-colors ${EsFilaAzul ? 'hover:bg-[#9fe3fb]' : 'hover:bg-slate-50'}`}
                  >
                    <td className="py-2.5 px-3 font-mono font-bold text-slate-900 tabular-nums">{Tr.IdArete}</td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`font-semibold ${
                          Tr.TipoTransaccion === 'Vendido' ? 'text-emerald-800' : 'text-blue-800'
                        }`}
                      >
                        {Tr.TipoTransaccion}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900 tabular-nums">
                      {SimboloMoneda} {Tr.Precio.toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3 text-slate-800 font-medium">{Tr.ProveedorOComprador}</td>
                    <td className="py-2.5 px-3 text-right font-mono text-slate-700 font-medium tabular-nums">{Tr.Fecha}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
        )}
      </div>
    </div>
  );
}
