// AgroBovino - Expediente Detallado del Bovino (React en JavaScript)
// Reglas: PascalCase estricto, sin guiones bajos, sin tildes, apego estricto al PDF

import React, { useState } from 'react';
import { X, Calendar, MapPin, Scale, HeartPulse, ArrowRightLeft, DollarSign, Plus, Edit3, Check, RotateCcw, Compass, Coins, Building } from 'lucide-react';
import { SelectorComposicionRaza } from './SelectorComposicionRaza.jsx';
import { FormatearMoneda } from '../servicios/ClienteApiRest.js';

export function ExpedienteBovino({
  Bovino,
  AlCerrar,
  AlActualizarBovino,
}) {
  const [ModoEdicionSalud, EstablecerModoEdicionSalud] = useState(false);
  const [NuevaCondicionMedica, EstablecerNuevaCondicionMedica] = useState(Bovino.EstadoSalud?.CondicionMedica || 'Sano');
  const [NuevoTipoEnfermedad, EstablecerNuevoTipoEnfermedad] = useState(Bovino.EstadoSalud?.TipoEnfermedad || 'N/A');

  // Modo edicion de raza y genetica
  const [ModoEdicionRaza, EstablecerModoEdicionRaza] = useState(false);
  const [ComposicionRazaEdicion, EstablecerComposicionRazaEdicion] = useState(() => ({
    EsMestizo: Boolean(Bovino.ComposicionRaza?.EsMestizo),
    RazaEspecifica: Bovino.ComposicionRaza?.RazaEspecifica || 'Angus',
    PorcentajesMestizaje: Bovino.ComposicionRaza?.PorcentajesMestizaje || { [Bovino.ComposicionRaza?.RazaEspecifica || 'Angus']: 100 },
    EsValido: true,
  }));

  // Formulario de nuevo traslado
  const [MostrarFormTraslado, EstablecerMostrarFormTraslado] = useState(false);
  const [OrigenTraslado, EstablecerOrigenTraslado] = useState(Bovino.UbicacionCorral || 'Corral Principal');
  const [DestinoTraslado, EstablecerDestinoTraslado] = useState('');
  const [Transportista, EstablecerTransportista] = useState('Transportes Ganaderos');

  // Formulario de venta comercial
  const [MostrarFormVenta, EstablecerMostrarFormVenta] = useState(false);
  const [PrecioVenta, EstablecerPrecioVenta] = useState(25000);
  const [Comprador, EstablecerComprador] = useState('Frigorifico Regional');

  const GuardarSalud = () => {
    const Copia = JSON.parse(JSON.stringify(Bovino));
    Copia.EstadoSalud.CondicionMedica = NuevaCondicionMedica;
    Copia.EstadoSalud.TipoEnfermedad = NuevaCondicionMedica === 'Enfermo' ? NuevoTipoEnfermedad : 'N/A';
    AlActualizarBovino(Copia);
    EstablecerModoEdicionSalud(false);
  };

  const GuardarComposicionRaza = () => {
    if (ComposicionRazaEdicion.EsMestizo) {
      const Suma = Object.values(ComposicionRazaEdicion.PorcentajesMestizaje || {}).reduce((A, B) => A + Number(B), 0);
      if (Suma !== 100) {
        alert(`La composición genética mestiza debe sumar exactamente 100% (actualmente suma ${Suma}%)`);
        return;
      }
    }

    const Copia = JSON.parse(JSON.stringify(Bovino));
    Copia.ComposicionRaza = {
      EsMestizo: Boolean(ComposicionRazaEdicion.EsMestizo),
      RazaEspecifica: ComposicionRazaEdicion.EsMestizo ? 'Mestizo' : (ComposicionRazaEdicion.RazaEspecifica || 'Angus'),
      PorcentajesMestizaje: ComposicionRazaEdicion.EsMestizo
        ? ComposicionRazaEdicion.PorcentajesMestizaje
        : { [ComposicionRazaEdicion.RazaEspecifica || 'Angus']: 100 },
    };
    AlActualizarBovino(Copia);
    EstablecerModoEdicionRaza(false);
  };

  const AgregarTraslado = (e) => {
    e.preventDefault();
    if (!DestinoTraslado) return;

    const Copia = JSON.parse(JSON.stringify(Bovino));
    const FechaHoy = new Date().toISOString().split('T')[0];
    const NuevoTraslado = {
      IdArete: Bovino.IdArete,
      Origen: OrigenTraslado,
      Destino: DestinoTraslado,
      FechaTraslado: FechaHoy,
      ProveedorTransporte: Transportista,
      Destinatario: 'Rancho Destino',
      FechaEntregaEsperada: FechaHoy,
    };

    Copia.UbicacionCorral = DestinoTraslado;
    Copia.ListaTraslados = Copia.ListaTraslados || [];
    Copia.ListaTraslados.push(NuevoTraslado);

    AlActualizarBovino(Copia);
    EstablecerMostrarFormTraslado(false);
    EstablecerDestinoTraslado('');
  };

  const AgregarVenta = (e) => {
    e.preventDefault();
    const Copia = JSON.parse(JSON.stringify(Bovino));
    const FechaHoy = new Date().toISOString().split('T')[0];

    const NuevaTransaccion = {
      IdArete: Bovino.IdArete,
      TipoTransaccion: 'Vendido',
      Precio: Number(PrecioVenta),
      Fecha: FechaHoy,
      ProveedorOComprador: Comprador,
    };

    Copia.EstadoSalud.CondicionActual = 'Vendido';
    Copia.EstadoSalud.PrecioVenta = Number(PrecioVenta);
    Copia.EstadoSalud.FechaVenta = FechaHoy;
    Copia.ListaTransacciones = Copia.ListaTransacciones || [];
    Copia.ListaTransacciones.push(NuevaTransaccion);

    AlActualizarBovino(Copia);
    EstablecerMostrarFormVenta(false);
  };

  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 z-50">
      <div className="bg-white rounded-2xl sm:rounded-xl border border-slate-300 shadow-2xl max-w-4xl w-full max-h-[96dvh] sm:max-h-[92vh] flex flex-col overflow-hidden text-xs">
        {/* Cabecera del Expediente */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 bg-slate-900 text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="font-mono text-base font-bold bg-emerald-600 px-2 py-0.5 rounded text-white tabular-nums">
              {Bovino.IdArete}
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">
                {Bovino.NombreApodo ? Bovino.NombreApodo : 'Ejemplar sin Apodo'}
              </h2>
              <div className="flex items-center gap-2 text-slate-400 text-[11px] flex-wrap">
                <span>{Bovino.DatosBiologicos?.Sexo}</span>
                <span aria-hidden="true">·</span>
                <span>{Bovino.DatosBiologicos?.EtapaEtaria}</span>
                <span aria-hidden="true">·</span>
                <span>{Bovino.ComposicionRaza?.EsMestizo ? 'Mestizo' : Bovino.ComposicionRaza?.RazaEspecifica}</span>
                <span aria-hidden="true">·</span>
                <span className="text-emerald-400 font-semibold flex items-center gap-1">
                  <MapPin className="w-3 h-3" />
                  {Bovino.OrigenTipo === 'NacidoEnFinca' ? 'Nacido en Finca' : `Origen: ${Bovino.OrigenLugar || 'Compra externa'}`}
                </span>
              </div>
            </div>
          </div>
          <button
            onClick={AlCerrar}
            className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Cuerpo del Expediente en Secciones del PDF */}
        <div className="p-6 space-y-5 overflow-y-auto flex-1">
          {/* Seccion 1: Identificador y Datos Biologicos */}
          <div className="border border-slate-200 rounded p-4 bg-slate-50/50">
            <h3 className="font-bold text-slate-800 uppercase tracking-wider text-[11px] mb-3 flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-emerald-600" />
              1. Identificador y Datos Biologicos
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <span className="text-slate-500 text-[11px]">Identificador Fisico:</span>
                <p className="font-mono font-bold text-slate-900 tabular-nums">{Bovino.IdArete}</p>
              </div>
              <div>
                <span className="text-slate-500 text-[11px]">Sexo Asignado:</span>
                <p className="font-semibold text-slate-900">{Bovino.DatosBiologicos?.Sexo}</p>
              </div>
              <div>
                <span className="text-slate-500 text-[11px]">Fecha de Nacimiento:</span>
                <p className="font-mono text-slate-900 tabular-nums">{Bovino.DatosBiologicos?.FechaNacimiento}</p>
              </div>
              <div>
                <span className="text-slate-500 text-[11px]">Etapa Etaria:</span>
                <p className="font-semibold text-slate-900">{Bovino.DatosBiologicos?.EtapaEtaria}</p>
              </div>
            </div>

            {/* Temperamento (Tags sin píldoras invasivas) */}
            <div className="mt-3 pt-3 border-t border-slate-200">
              <span className="text-slate-500 text-[11px]">Temperamento y Conducta (3 a 5 palabras):</span>
              <div className="flex flex-wrap gap-2 mt-1">
                {Bovino.DatosBiologicos?.Temperamento?.map((Palabra, i) => (
                  <span
                    key={i}
                    className="text-[11px] font-medium text-slate-700 bg-white border border-slate-300 px-2 py-0.5 rounded"
                  >
                    {Palabra}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Seccion: Procedencia, Origen y Ubicacion Geografica */}
          <div className="border border-emerald-200 rounded p-4 bg-emerald-50/40">
            <h3 className="font-bold text-emerald-950 uppercase tracking-wider text-[11px] mb-3 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Compass className="w-4 h-4 text-emerald-700" />
                Procedencia Geográfica y Ubicación en Finca
              </span>
              <span className="text-[10px] font-semibold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded">
                Trazabilidad Oficial
              </span>
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <span className="text-slate-500 text-[11px]">Tipo de Origen:</span>
                <p className="font-semibold text-slate-900">
                  {Bovino.OrigenTipo === 'NacidoEnFinca' ? 'Nacido en Finca (Hato Propio)' : 
                   Bovino.OrigenTipo === 'Comprado' ? 'Comprado a Productor' :
                   Bovino.OrigenTipo === 'FeriaGanadera' ? 'Subasta / Feria Ganadera' :
                   Bovino.OrigenTipo === 'TrasladoExterno' ? 'Traslado Externo' : (Bovino.OrigenTipo || 'Hato Local')}
                </p>
              </div>
              <div>
                <span className="text-slate-500 text-[11px]">Lugar / Finca de Procedencia:</span>
                <p className="font-semibold text-emerald-900">{Bovino.OrigenLugar || 'Finca Matriz'}</p>
              </div>
              <div>
                <span className="text-slate-500 text-[11px]">Fecha de Ingreso / Origen:</span>
                <p className="font-mono text-slate-900 tabular-nums">
                  {Bovino.FechaIngresoOProcedencia || Bovino.FechaRegistro || 'No especificada'}
                </p>
              </div>
              <div>
                <span className="text-slate-500 text-[11px]">Costo de Adquisición:</span>
                <p className="font-mono font-bold text-slate-900 tabular-nums">
                  {Number(Bovino.CostoCompraLempiras) > 0 
                    ? FormatearMoneda(Bovino.CostoCompraLempiras, 'L')
                    : 'Nacimiento en hato (L 0.00)'}
                </p>
              </div>
            </div>

            <div className="mt-3 pt-3 border-t border-emerald-200/60 flex items-center justify-between text-[11px] flex-wrap gap-2">
              <div className="flex items-center gap-2 text-slate-700">
                <MapPin className="w-3.5 h-3.5 text-emerald-700" />
                <span>Ubicación actual: <strong>{Bovino.UbicacionCorral || 'Potrero 1'}</strong></span>
                <span className="text-slate-400">·</span>
                <span>Predio: <strong>{Bovino.IdSitio || 'SITIO-01'}</strong></span>
              </div>
              <span className="text-emerald-800 font-medium">Registrado el {Bovino.FechaRegistro}</span>
            </div>
          </div>

          {/* Seccion 2: Composicion Genetica (Raza) */}
          <div className="border border-slate-200 rounded p-4 bg-slate-50/50 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-800 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                <Scale className="w-4 h-4 text-emerald-600" />
                2. Composicion Genetica y Linaje
              </h3>
              {!ModoEdicionRaza ? (
                <button
                  type="button"
                  onClick={() => {
                    EstablecerComposicionRazaEdicion({
                      EsMestizo: Boolean(Bovino.ComposicionRaza?.EsMestizo),
                      RazaEspecifica: Bovino.ComposicionRaza?.RazaEspecifica || 'Angus',
                      PorcentajesMestizaje: Bovino.ComposicionRaza?.PorcentajesMestizaje || { [Bovino.ComposicionRaza?.RazaEspecifica || 'Angus']: 100 },
                      EsValido: true,
                    });
                    EstablecerModoEdicionRaza(true);
                  }}
                  className="text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Ajustar Raza y Porcentajes</span>
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => EstablecerModoEdicionRaza(false)}
                    className="text-[11px] text-slate-500 hover:text-slate-700 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={GuardarComposicionRaza}
                    className="px-2.5 py-1 bg-emerald-700 hover:bg-emerald-800 text-white rounded text-[11px] font-semibold flex items-center gap-1 cursor-pointer shadow-xs"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Guardar Cambios</span>
                  </button>
                </div>
              )}
            </div>

            {ModoEdicionRaza ? (
              <SelectorComposicionRaza
                Valor={ComposicionRazaEdicion}
                AlCambiar={EstablecerComposicionRazaEdicion}
              />
            ) : (
              <>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <div>
                    <span className="text-slate-500 text-[11px]">Tipo de Linaje:</span>
                    <p className="font-semibold text-slate-900">
                      {Bovino.ComposicionRaza?.EsMestizo ? 'Mestizo (Cruce)' : 'Raza Pura'}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500 text-[11px]">Raza Principal:</span>
                    <p className="font-semibold text-slate-900">
                      {Bovino.ComposicionRaza?.EsMestizo ? 'Mezcla de Razas' : Bovino.ComposicionRaza?.RazaEspecifica}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500 text-[11px]">Peso y Ubicacion:</span>
                    <p className="font-mono text-slate-900 tabular-nums">
                      {Bovino.PesoActualKilogramos} kg · {Bovino.UbicacionCorral}
                    </p>
                  </div>
                </div>

                {Bovino.ComposicionRaza?.EsMestizo && Bovino.ComposicionRaza?.PorcentajesMestizaje && (
                  <div className="mt-3 pt-3 border-t border-slate-200">
                    <span className="text-slate-500 text-[11px]">Desglose de Mestizaje:</span>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-1.5">
                      {Object.entries(Bovino.ComposicionRaza.PorcentajesMestizaje).map(([Raza, Pje]) => (
                        <div key={Raza} className="bg-white p-2 rounded border border-slate-200">
                          <div className="flex justify-between font-mono text-[11px]">
                            <span className="text-slate-700 font-medium">{Raza}</span>
                            <span className="text-emerald-700 font-bold tabular-nums">{Pje}%</span>
                          </div>
                          <div className="w-full bg-slate-200 h-1.5 rounded-full mt-1 overflow-hidden">
                            <div
                              className="bg-emerald-600 h-full rounded-full"
                              style={{ width: `${Math.min(100, Number(Pje))}%` }}
                            ></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Seccion 3: Estado de Salud y Reproductivo */}
          <div className="border border-slate-200 rounded p-4 bg-slate-50/50">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-slate-800 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                <HeartPulse className="w-4 h-4 text-rose-600" />
                3. Estado de Salud y Reproduccion
              </h3>
              <button
                onClick={() => EstablecerModoEdicionSalud(!ModoEdicionSalud)}
                className="text-[11px] font-medium text-emerald-700 hover:underline cursor-pointer"
              >
                {ModoEdicionSalud ? 'Cancelar' : 'Actualizar Diagnostico'}
              </button>
            </div>

            {ModoEdicionSalud ? (
              <div className="p-3 bg-white border border-emerald-300 rounded space-y-3 mb-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-600 text-[11px] font-medium mb-1">
                      Condicion Medica:
                    </label>
                    <select
                      value={NuevaCondicionMedica}
                      onChange={e => EstablecerNuevaCondicionMedica(e.target.value)}
                      className="w-full p-1.5 border border-slate-300 rounded text-xs bg-slate-50 cursor-pointer"
                    >
                      <option value="Sano">Sano</option>
                      <option value="Enfermo">Enfermo</option>
                      <option value="RecientementeRecuperado">Recientemente Recuperado</option>
                    </select>
                  </div>
                  {NuevaCondicionMedica === 'Enfermo' && (
                    <div>
                      <label className="block text-slate-600 text-[11px] font-medium mb-1">
                        Tipo de Enfermedad / Diagnostico:
                      </label>
                      <input
                        type="text"
                        value={NuevoTipoEnfermedad}
                        onChange={e => EstablecerNuevoTipoEnfermedad(e.target.value)}
                        placeholder="Ej. Mastitis, Neumonia, Fiebre..."
                        className="w-full p-1.5 border border-slate-300 rounded text-xs"
                      />
                    </div>
                  )}
                </div>
                <button
                  onClick={GuardarSalud}
                  className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded text-xs cursor-pointer"
                >
                  Guardar Cambios Medicos
                </button>
              </div>
            ) : null}

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <span className="text-slate-500 text-[11px]">Condicion Actual:</span>
                <p className="font-semibold text-slate-900">{Bovino.EstadoSalud?.CondicionActual}</p>
                {Bovino.EstadoSalud?.CondicionActual === 'Muerto' && (
                  <p className="text-[10px] text-rose-600">
                    Causa: {Bovino.EstadoSalud.CausaMuerte} ({Bovino.EstadoSalud.FechaMuerte})
                  </p>
                )}
                {Bovino.EstadoSalud?.CondicionActual === 'Vendido' && (
                  <p className="text-[10px] text-slate-600 font-mono tabular-nums">
                    Vendido: ${Bovino.EstadoSalud.PrecioVenta} ({Bovino.EstadoSalud.FechaVenta})
                  </p>
                )}
              </div>
              <div>
                <span className="text-slate-500 text-[11px]">Condicion Medica:</span>
                <p
                  className={`font-semibold ${
                    Bovino.EstadoSalud?.CondicionMedica === 'Enfermo'
                      ? 'text-rose-700'
                      : 'text-emerald-700'
                  }`}
                >
                  {Bovino.EstadoSalud?.CondicionMedica}
                  {Bovino.EstadoSalud?.CondicionMedica === 'Enfermo' && ` - ${Bovino.EstadoSalud.TipoEnfermedad}`}
                </p>
              </div>
              <div>
                <span className="text-slate-500 text-[11px]">Condicion Fisica (BCS):</span>
                <p className="font-mono font-semibold text-slate-900 tabular-nums">
                  Grado {Bovino.EstadoSalud?.CondicionFisica} de 5
                </p>
              </div>
              <div>
                <span className="text-slate-500 text-[11px]">Estado Reproductivo:</span>
                <p className="font-semibold text-slate-900">
                  {Bovino.EstadoSalud?.EstadoReproductivo?.EstadoReproductivo}
                </p>
                {Bovino.EstadoSalud?.EstadoReproductivo?.EstadoReproductivo === 'Embarazo' && (
                  <p className="text-[10px] text-indigo-700 font-mono tabular-nums">
                    Duracion: {Bovino.EstadoSalud.EstadoReproductivo.DuracionEmbarazoMeses} meses
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Seccion 4: Operaciones, Traslados y Comercio */}
          <div className="border border-slate-200 rounded p-4 bg-slate-50/50">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-slate-800 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                <ArrowRightLeft className="w-4 h-4 text-indigo-600" />
                4. Traslados y Operaciones Comerciales
              </h3>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => EstablecerMostrarFormTraslado(!MostrarFormTraslado)}
                  className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-100 flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Registrar Traslado
                </button>
                {Bovino.EstadoSalud?.CondicionActual === 'Vivo' && (
                  <button
                    onClick={() => EstablecerMostrarFormVenta(!MostrarFormVenta)}
                    className="px-2.5 py-1 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-300 rounded hover:bg-emerald-100 flex items-center gap-1 cursor-pointer"
                  >
                    <DollarSign className="w-3.5 h-3.5" /> Registrar Venta
                  </button>
                )}
              </div>
            </div>

            {/* Formulario Desplegable de Traslado */}
            {MostrarFormTraslado && (
              <form onSubmit={AgregarTraslado} className="p-3 bg-white border border-indigo-200 rounded space-y-3 mb-3">
                <h4 className="font-semibold text-slate-800 text-[11px]">Nuevo Traslado de Ubicacion</h4>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-slate-600 text-[10px]">Origen:</label>
                    <input
                      type="text"
                      value={OrigenTraslado}
                      onChange={e => EstablecerOrigenTraslado(e.target.value)}
                      className="w-full p-1 border border-slate-300 rounded text-xs"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 text-[10px]">Destino:</label>
                    <input
                      type="text"
                      value={DestinoTraslado}
                      onChange={e => EstablecerDestinoTraslado(e.target.value)}
                      placeholder="Ej. Potrero Sur 2, Rancho Secundario"
                      className="w-full p-1 border border-slate-300 rounded text-xs"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 text-[10px]">Transportista:</label>
                    <input
                      type="text"
                      value={Transportista}
                      onChange={e => EstablecerTransportista(e.target.value)}
                      className="w-full p-1 border border-slate-300 rounded text-xs"
                    />
                  </div>
                </div>
                <button type="submit" className="px-3 py-1 bg-indigo-600 text-white rounded font-medium text-xs cursor-pointer">
                  Confirmar Traslado
                </button>
              </form>
            )}

            {/* Formulario Desplegable de Venta */}
            {MostrarFormVenta && (
              <form onSubmit={AgregarVenta} className="p-3 bg-white border border-emerald-300 rounded space-y-3 mb-3">
                <h4 className="font-semibold text-slate-800 text-[11px]">Registrar Venta Comercial del Bovino</h4>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-slate-600 text-[10px]">Precio de Venta ($):</label>
                    <input
                      type="number"
                      value={PrecioVenta}
                      onChange={e => EstablecerPrecioVenta(Number(e.target.value))}
                      className="w-full p-1 border border-slate-300 rounded text-xs font-mono"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 text-[10px]">Comprador / Destinatario:</label>
                    <input
                      type="text"
                      value={Comprador}
                      onChange={e => EstablecerComprador(e.target.value)}
                      className="w-full p-1 border border-slate-300 rounded text-xs"
                      required
                    />
                  </div>
                </div>
                <button type="submit" className="px-3 py-1 bg-emerald-600 text-white rounded font-medium text-xs cursor-pointer">
                  Confirmar Venta y Asentar Salida
                </button>
              </form>
            )}

            {/* Listas de Traslados y Transacciones */}
            <div className="space-y-2">
              <span className="text-slate-500 text-[11px] font-medium">Historial de Movimientos:</span>
              {(!Bovino.ListaTraslados || Bovino.ListaTraslados.length === 0) &&
              (!Bovino.ListaTransacciones || Bovino.ListaTransacciones.length === 0) ? (
                <p className="text-slate-400 text-[11px] italic">Sin traslados ni transacciones registradas.</p>
              ) : (
                <div className="space-y-1.5">
                  {Bovino.ListaTraslados?.map((T, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-2 bg-white rounded border border-slate-200 text-[11px]"
                    >
                      <div className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-indigo-600" />
                        <span>
                          <strong className="text-slate-800">{T.Origen}</strong> &rarr;{' '}
                          <strong className="text-slate-800">{T.Destino}</strong>
                        </span>
                        <span className="text-slate-400 text-[10px]">({T.ProveedorTransporte})</span>
                      </div>
                      <span className="font-mono text-slate-500 tabular-nums">{T.FechaTraslado}</span>
                    </div>
                  ))}

                  {Bovino.ListaTransacciones?.map((Tr, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-2 bg-white rounded border border-slate-200 text-[11px]"
                    >
                      <div className="flex items-center gap-2">
                        <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="font-semibold text-slate-800">
                          {Tr.TipoTransaccion}: ${Tr.Precio}
                        </span>
                        <span className="text-slate-500">({Tr.ProveedorOComprador})</span>
                      </div>
                      <span className="font-mono text-slate-500 tabular-nums">{Tr.Fecha}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Pie del Expediente */}
        <div className="px-6 py-3 bg-slate-100 border-t border-slate-200 flex justify-end shrink-0">
          <button
            onClick={AlCerrar}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-white font-medium rounded text-xs transition-colors cursor-pointer"
          >
            Cerrar Expediente
          </button>
        </div>
      </div>
    </div>
  );
}
