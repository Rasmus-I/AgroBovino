// AgroBovino - Formulario de Alta y Modificacion de Bovino (React en JavaScript)
// Reglas: PascalCase estricto, sin guiones bajos, sin tildes, conmutador Simple/Avanzado ergonomico

import React, { useState } from 'react';
import { X, Check, SlidersHorizontal, Sparkles, CheckCircle2 } from 'lucide-react';
import { SelectorComposicionRaza } from './SelectorComposicionRaza.jsx';
import { RazasPredeterminadas } from '../constantes/CatalogoRazas.js';

export function FormularioBovino({
  AlCerrar,
  AlGuardar,
  SitiosDisponibles = [],
  SitioPredeterminadoId = '',
  BovinoInicial = null,
}) {
  // Conmutador de modo de captura: 'Simple' por defecto (respetando la eleccion del productor)
  const [ModoFormulario, EstablecerModoFormulario] = useState(() => {
    try {
      return localStorage.getItem('agrobovino_modo_formulario') || 'Simple';
    } catch (E) {
      return 'Simple';
    }
  });

  const CambiarModoFormulario = (NuevoModo) => {
    EstablecerModoFormulario(NuevoModo);
    try {
      localStorage.setItem('agrobovino_modo_formulario', NuevoModo);
    } catch (E) {
      // Ignorar restricciones locales de almacenamiento
    }
  };

  const [IdSitioSeleccionado, EstablecerIdSitioSeleccionado] = useState(
    BovinoInicial?.IdSitio ||
    ((SitioPredeterminadoId && SitioPredeterminadoId !== 'TODOS')
      ? SitioPredeterminadoId
      : (SitiosDisponibles[0]?.IdSitio || 'SITIO-01'))
  );

  // 1. Identificadores y Ubicacion
  const [IdArete, EstablecerIdArete] = useState(BovinoInicial?.IdArete || '');
  const [NombreApodo, EstablecerNombreApodo] = useState(BovinoInicial?.NombreApodo || '');
  const [UbicacionCorral, EstablecerUbicacionCorral] = useState(BovinoInicial?.UbicacionCorral || 'Potrero Norte 1');
  const [PesoActualKilogramos, EstablecerPesoActualKilogramos] = useState(BovinoInicial?.PesoActualKilogramos || 420);

  // Procedencia y Origen Geografico del Bovino
  const [OrigenTipo, EstablecerOrigenTipo] = useState(
    BovinoInicial?.OrigenTipo || BovinoInicial?.DatosBiologicos?.OrigenTipo || 'NacidoEnFinca'
  );
  const [OrigenLugar, EstablecerOrigenLugar] = useState(
    BovinoInicial?.OrigenLugar || BovinoInicial?.DatosBiologicos?.OrigenLugar || 'Finca Matriz'
  );
  const [FechaIngresoOProcedencia, EstablecerFechaIngresoOProcedencia] = useState(
    BovinoInicial?.FechaIngresoOProcedencia || 
    BovinoInicial?.DatosBiologicos?.FechaIngresoOProcedencia || 
    new Date().toISOString().split('T')[0]
  );
  const [CostoCompraLempiras, EstablecerCostoCompraLempiras] = useState(
    BovinoInicial?.CostoCompraLempiras || BovinoInicial?.DatosBiologicos?.CostoCompraLempiras || 0
  );

  // 2. Datos Biologicos
  const [Sexo, EstablecerSexo] = useState(BovinoInicial?.DatosBiologicos?.Sexo || 'Hembra');
  const [FechaNacimiento, EstablecerFechaNacimiento] = useState(
    BovinoInicial?.DatosBiologicos?.FechaNacimiento ||
    new Date(Date.now() - 365 * 24 * 3600 * 1000).toISOString().split('T')[0]
  );
  const [EtapaEtaria, EstablecerEtapaEtaria] = useState(BovinoInicial?.DatosBiologicos?.EtapaEtaria || 'Vaca');
  const [EtiquetasTemperamento, EstablecerEtiquetasTemperamento] = useState(
    Array.isArray(BovinoInicial?.DatosBiologicos?.Temperamento)
      ? BovinoInicial.DatosBiologicos.Temperamento.join(', ')
      : 'Mansa, Tranquila, Docil'
  );

  // 3. Composicion Raza
  const [ComposicionRaza, EstablecerComposicionRaza] = useState(() => {
    if (BovinoInicial?.ComposicionRaza) {
      return {
        EsMestizo: Boolean(BovinoInicial.ComposicionRaza.EsMestizo),
        RazaEspecifica: BovinoInicial.ComposicionRaza.RazaEspecifica || 'Angus',
        PorcentajesMestizaje: BovinoInicial.ComposicionRaza.PorcentajesMestizaje || { Angus: 100 },
        EsValido: true,
      };
    }
    return {
      EsMestizo: false,
      RazaEspecifica: 'Angus',
      PorcentajesMestizaje: { Angus: 100 },
      EsValido: true,
    };
  });

  // 4. Estado de Salud y Condicion Vital
  const [CondicionActual, EstablecerCondicionActual] = useState('Vivo');
  const [CausaMuerte, EstablecerCausaMuerte] = useState('');
  const [FechaMuerte, EstablecerFechaMuerte] = useState('');
  const [CondicionMedica, EstablecerCondicionMedica] = useState('Sano');
  const [TipoEnfermedad, EstablecerTipoEnfermedad] = useState('');
  const [CondicionFisica, EstablecerCondicionFisica] = useState(4);

  // 5. Estado Reproductivo
  const [EstadoReproductivo, EstablecerEstadoReproductivo] = useState('Fertil');
  const [DuracionEmbarazoMeses, EstablecerDuracionEmbarazoMeses] = useState(4);

  // Actualizador agil de raza para el modo Simple
  const ManejarCambioRazaSimple = (NuevaRaza) => {
    EstablecerComposicionRaza({
      EsMestizo: false,
      RazaEspecifica: NuevaRaza,
      PorcentajesMestizaje: { [NuevaRaza]: 100 },
      EsValido: true,
    });
  };

  const ManejarEnvio = (e) => {
    e.preventDefault();
    if (!IdArete.trim()) {
      alert('El Identificador / Arete es obligatorio');
      return;
    }

    if (ModoFormulario === 'Avanzado' && ComposicionRaza.EsMestizo) {
      const Suma = Object.values(ComposicionRaza.PorcentajesMestizaje || {}).reduce((A, B) => A + Number(B), 0);
      if (Suma !== 100) {
        alert(`La composición genética mestiza debe sumar exactamente 100% (actualmente suma ${Suma}%). Ajuste los sliders o porcentajes.`);
        return;
      }
    }

    const ArrayTemperamento = EtiquetasTemperamento
      .split(',')
      .map(T => T.trim())
      .filter(Boolean);

    // En modo simple, aplicar valores zootecnicos y clinicos saludables por defecto
    const ComposicionFinal = ModoFormulario === 'Simple'
      ? {
          EsMestizo: false,
          RazaEspecifica: ComposicionRaza.RazaEspecifica || 'Angus',
          PorcentajesMestizaje: { [ComposicionRaza.RazaEspecifica || 'Angus']: 100 },
        }
      : {
          EsMestizo: Boolean(ComposicionRaza.EsMestizo),
          RazaEspecifica: ComposicionRaza.EsMestizo ? 'Mestizo' : (ComposicionRaza.RazaEspecifica || 'Angus'),
          PorcentajesMestizaje: ComposicionRaza.EsMestizo
            ? ComposicionRaza.PorcentajesMestizaje
            : { [ComposicionRaza.RazaEspecifica || 'Angus']: 100 },
        };

    const SaludFinal = ModoFormulario === 'Simple'
      ? {
          CondicionActual: 'Vivo',
          CondicionMedica: 'Sano',
          TipoEnfermedad: 'N/A',
          CondicionFisica: 4,
          EstadoReproductivo: {
            EstadoReproductivo: 'Fertil',
          },
        }
      : {
          CondicionActual,
          CausaMuerte: CondicionActual === 'Muerto' ? CausaMuerte : undefined,
          FechaMuerte: CondicionActual === 'Muerto' ? FechaMuerte : undefined,
          CondicionMedica,
          TipoEnfermedad: CondicionMedica === 'Enfermo' ? TipoEnfermedad : 'N/A',
          CondicionFisica: Number(CondicionFisica),
          EstadoReproductivo: {
            EstadoReproductivo,
            DuracionEmbarazoMeses: EstadoReproductivo === 'Embarazo' ? Number(DuracionEmbarazoMeses) : undefined,
          },
        };

    const DatosBiologicosFinal = ModoFormulario === 'Simple'
      ? {
          Sexo,
          FechaNacimiento: FechaNacimiento || new Date(Date.now() - 365 * 24 * 3600 * 1000).toISOString().split('T')[0],
          EtapaEtaria: Sexo === 'Macho' ? 'Novillo' : 'Vaca',
          Temperamento: ['Tranquilo', 'Docil'],
        }
      : {
          Sexo,
          FechaNacimiento,
          EtapaEtaria,
          Temperamento: ArrayTemperamento.length ? ArrayTemperamento : ['Tranquilo', 'Docil'],
        };

    const CostoCompraFinal = ['Comprado', 'FeriaGanadera', 'TrasladoExterno'].includes(OrigenTipo)
      ? Math.max(0, Number(CostoCompraLempiras) || 0)
      : 0;

    const OrigenLugarFinal = OrigenLugar.trim() || (OrigenTipo === 'NacidoEnFinca' ? 'Finca Matriz' : 'Compra externa');

    const NuevoBovino = {
      IdArete: IdArete.trim().toUpperCase(),
      IdSitio: IdSitioSeleccionado,
      NombreApodo: NombreApodo.trim() || undefined,
      UbicacionCorral,
      PesoActualKilogramos: Number(PesoActualKilogramos),
      FechaRegistro: BovinoInicial?.FechaRegistro || new Date().toISOString().split('T')[0],
      OrigenTipo,
      OrigenLugar: OrigenLugarFinal,
      FechaIngresoOProcedencia: FechaIngresoOProcedencia || new Date().toISOString().split('T')[0],
      CostoCompraLempiras: CostoCompraFinal,
      DatosBiologicos: {
        ...DatosBiologicosFinal,
        OrigenTipo,
        OrigenLugar: OrigenLugarFinal,
        FechaIngresoOProcedencia: FechaIngresoOProcedencia || new Date().toISOString().split('T')[0],
        CostoCompraLempiras: CostoCompraFinal,
      },
      ComposicionRaza: ComposicionFinal,
      EstadoSalud: SaludFinal,
      ListaTraslados: BovinoInicial?.ListaTraslados || [],
      ListaTransacciones: BovinoInicial?.ListaTransacciones || [],
    };

    AlGuardar(NuevoBovino);
  };

  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 z-50">
      <div className="bg-white rounded-2xl sm:rounded-xl border border-slate-300 shadow-2xl max-w-3xl w-full max-h-[96dvh] sm:max-h-[92vh] flex flex-col overflow-hidden text-xs">
        {/* Cabecera Principal */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3 bg-slate-900 text-white shrink-0">
          <div>
            <h2 className="text-sm font-bold text-white">Registrar Nuevo Bovino</h2>
            <p className="text-[11px] text-slate-400">
              {ModoFormulario === 'Simple'
                ? 'Registro ágil en manga: captura de datos esenciales'
                : 'Captura estructurada de las 6 dimensiones clínicas y biológicas'}
            </p>
          </div>
          <button
            onClick={AlCerrar}
            className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            title="Cerrar formulario"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Barra de Conmutador de Modo: Simple vs Avanzado con Insignia Discreta */}
        <div className="bg-slate-100 border-b border-slate-200 px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-slate-700">Modo de Captura:</span>
            
            {/* Control Slider Segmentado */}
            <div 
              role="radiogroup" 
              aria-label="Modo de formulario" 
              className="inline-flex p-0.5 bg-slate-200/90 rounded border border-slate-300"
            >
              <button
                type="button"
                role="radio"
                aria-checked={ModoFormulario === 'Simple'}
                onClick={() => CambiarModoFormulario('Simple')}
                className={`px-3.5 py-1 text-xs font-semibold rounded transition-all cursor-pointer ${
                  ModoFormulario === 'Simple'
                    ? 'bg-white text-emerald-800 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Simple
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={ModoFormulario === 'Avanzado'}
                onClick={() => CambiarModoFormulario('Avanzado')}
                className={`px-3.5 py-1 text-xs font-semibold rounded transition-all cursor-pointer ${
                  ModoFormulario === 'Avanzado'
                    ? 'bg-white text-emerald-800 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Avanzado
              </button>
            </div>
          </div>

          {/* Insignia discreta / hint badge respetuoso con el productor */}
          <div className="text-[11px] text-slate-600 flex items-center gap-2">
            <span 
              className={`w-2 h-2 rounded-full inline-block shrink-0 ${
                ModoFormulario === 'Simple' ? 'bg-emerald-500' : 'bg-blue-600'
              }`}
            />
            <span className="font-medium">
              {ModoFormulario === 'Simple'
                ? '5 datos esenciales de faena. Salud y genealogía sanas por defecto.'
                : 'Ficha completa: composición genética con sliders, sanidad y gestación.'}
            </span>
          </div>
        </div>

        {/* Formulario */}
        <form onSubmit={ManejarEnvio} className="p-6 space-y-4 overflow-y-auto flex-1">
          {ModoFormulario === 'Simple' ? (
            /* =======================================================
               VISTA MODO SIMPLE: 5 DATOS ESENCIALES DE FAENA
               ======================================================= */
            <>
              {/* Bloque 1: Identificacion y Ubicacion */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded space-y-2">
                <span className="font-bold text-slate-800 text-[11px] uppercase tracking-wider block">
                  1. Identificación y Ubicación en Finca
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {SitiosDisponibles.length > 0 && (
                    <div className="col-span-2 sm:col-span-1">
                      <label className="block text-slate-600 text-[11px] font-medium mb-1">Sitio / Finca *</label>
                      <select
                        value={IdSitioSeleccionado}
                        onChange={e => EstablecerIdSitioSeleccionado(e.target.value)}
                        className="w-full p-1.5 border border-slate-300 rounded font-semibold text-slate-900 text-xs bg-white focus:outline-none focus:border-emerald-600 cursor-pointer"
                      >
                        {SitiosDisponibles.map(S => (
                          <option key={S.IdSitio} value={S.IdSitio}>
                            {S.NombreSitio ? S.NombreSitio.split('-')[0].trim() : S.IdSitio}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                  <div>
                    <label className="block text-slate-600 text-[11px] font-medium mb-1">Arete / Chapa *</label>
                    <input
                      type="text"
                      value={IdArete}
                      onChange={e => EstablecerIdArete(e.target.value)}
                      placeholder="BOV-404"
                      required
                      className="w-full p-1.5 border border-slate-300 rounded font-mono font-bold text-slate-900 text-xs uppercase focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 text-[11px] font-medium mb-1">Nombre / Apodo</label>
                    <input
                      type="text"
                      value={NombreApodo}
                      onChange={e => EstablecerNombreApodo(e.target.value)}
                      placeholder="Opcional"
                      className="w-full p-1.5 border border-slate-300 rounded text-slate-900 text-xs focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 text-[11px] font-medium mb-1">Potrero / Corral</label>
                    <input
                      type="text"
                      value={UbicacionCorral}
                      onChange={e => EstablecerUbicacionCorral(e.target.value)}
                      className="w-full p-1.5 border border-slate-300 rounded text-slate-900 text-xs focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 text-[11px] font-medium mb-1">Peso Actual (kg) *</label>
                    <input
                      type="number"
                      min="0"
                      value={PesoActualKilogramos}
                      onKeyDown={e => { if (e.key === '-' || e.key === 'e' || e.key === 'E') e.preventDefault(); }}
                      onChange={e => {
                        const Val = e.target.value;
                        if (Val === '') {
                          EstablecerPesoActualKilogramos('');
                        } else {
                          const Num = parseFloat(Val);
                          EstablecerPesoActualKilogramos(!isNaN(Num) ? Math.max(0, Num) : 0);
                        }
                      }}
                      className="w-full p-1.5 border border-slate-300 rounded font-mono font-bold text-slate-900 text-xs focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                </div>
              </div>

              {/* Bloque: Procedencia y Origen Geografico */}
              <div className="p-3 bg-emerald-50/60 border border-emerald-200 rounded space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-emerald-950 text-[11px] uppercase tracking-wider block">
                    Procedencia y Origen Geográfico (¿De dónde viene el animal?)
                  </span>
                  <span className="text-[10px] font-semibold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded">
                    Rastreo Hondureño
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-700 text-[11px] font-semibold mb-1">Tipo de Origen *</label>
                    <select
                      value={OrigenTipo}
                      onChange={e => {
                        const Tipo = e.target.value;
                        EstablecerOrigenTipo(Tipo);
                        if (Tipo === 'NacidoEnFinca' && (OrigenLugar === 'Compra externa' || !OrigenLugar)) {
                          EstablecerOrigenLugar('Finca Matriz');
                        }
                      }}
                      className="w-full p-1.5 border border-slate-300 rounded font-semibold text-slate-900 text-xs bg-white cursor-pointer focus:outline-none focus:border-emerald-600"
                    >
                      <option value="NacidoEnFinca">Nacido en la Finca (Hato Propio)</option>
                      <option value="Comprado">Comprado a Ganadero / Finca Vecina</option>
                      <option value="FeriaGanadera">Comprado en Subasta / Feria Ganadera</option>
                      <option value="TrasladoExterno">Traslado desde Otra Propiedad</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-700 text-[11px] font-semibold mb-1">
                      {OrigenTipo === 'NacidoEnFinca' ? 'Finca o Potrero de Nacimiento' : 'Lugar, Municipio o Proveedor'}
                    </label>
                    <input
                      type="text"
                      value={OrigenLugar}
                      onChange={e => EstablecerOrigenLugar(e.target.value)}
                      placeholder={OrigenTipo === 'NacidoEnFinca' ? 'Finca Matriz' : 'Ej: Catacamas, Olancho / Feria Juticalpa'}
                      className="w-full p-1.5 border border-slate-300 rounded text-slate-900 text-xs focus:outline-none focus:border-emerald-600 bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 text-[11px] font-semibold mb-1">
                      {OrigenTipo === 'NacidoEnFinca' ? 'Fecha de Nacimiento' : 'Fecha de Entrada al Hato'}
                    </label>
                    <input
                      type="date"
                      value={FechaIngresoOProcedencia}
                      onChange={e => EstablecerFechaIngresoOProcedencia(e.target.value)}
                      className="w-full p-1.5 border border-slate-300 rounded text-slate-900 text-xs focus:outline-none focus:border-emerald-600 bg-white font-mono"
                    />
                  </div>
                </div>

                {['Comprado', 'FeriaGanadera', 'TrasladoExterno'].includes(OrigenTipo) && (
                  <div className="pt-2 border-t border-emerald-200/70 grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                    <div>
                      <label className="block text-emerald-900 text-[11px] font-bold mb-1">
                        Costo de Compra (Lempiras L / Lps.)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={CostoCompraLempiras}
                        onChange={e => EstablecerCostoCompraLempiras(Math.max(0, parseFloat(e.target.value) || 0))}
                        placeholder="Ej: 18500.00"
                        className="w-full p-1.5 border border-emerald-300 rounded font-mono font-bold text-emerald-950 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600 bg-white"
                      />
                    </div>
                    <p className="text-[11px] text-emerald-800 leading-tight">
                      Este monto se registrará automáticamente en el libro de <strong>Finanzas de la Finca</strong> como egreso por compra de ganado.
                    </p>
                  </div>
                )}
              </div>

              {/* Bloque 2: Caracteristicas Basicas del Bovino */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded space-y-2">
                <span className="font-bold text-slate-800 text-[11px] uppercase tracking-wider block">
                  2. Características del Bovino
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-600 text-[11px] font-medium mb-1">Sexo Asignado *</label>
                    <select
                      value={Sexo}
                      onChange={e => {
                        const Val = e.target.value;
                        EstablecerSexo(Val);
                        if (Val === 'Macho') EstablecerEtapaEtaria('Novillo');
                        if (Val === 'Hembra') EstablecerEtapaEtaria('Vaca');
                      }}
                      className="w-full p-1.5 border border-slate-300 rounded bg-white font-semibold text-slate-900 text-xs cursor-pointer focus:outline-none focus:border-emerald-600"
                    >
                      <option value="Macho">Macho</option>
                      <option value="Hembra">Hembra</option>
                      <option value="Desconocido">Desconocido</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-600 text-[11px] font-medium mb-1">Raza Principal *</label>
                    <select
                      value={ComposicionRaza.RazaEspecifica || 'Angus'}
                      onChange={e => ManejarCambioRazaSimple(e.target.value)}
                      className="w-full p-1.5 border border-slate-300 rounded bg-white font-semibold text-slate-900 text-xs cursor-pointer focus:outline-none focus:border-emerald-600"
                    >
                      {RazasPredeterminadas.map(R => (
                        <option key={R.NombreRaza} value={R.NombreRaza}>
                          {R.NombreRaza} ({R.Categoria})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Nota informativa respetuosa y discreta sobre los valores seguros */}
                <div className="mt-2 pt-2 border-t border-slate-200 flex items-start gap-2 text-[11px] text-slate-500">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    El animal se guardará con condición corporal óptima (4/5), estado sanitario sano y fertilidad activa. Si requieres registrar cruces mestizos con porcentajes específicos o diagnósticos clínicos, puedes deslizar a <strong>Avanzado</strong> en cualquier momento.
                  </span>
                </div>
              </div>
            </>
          ) : (
            /* =======================================================
               VISTA MODO AVANZADO: 6 DIMENSIONES CLINICAS Y GENETICAS
               ======================================================= */
            <>
              {/* Seccion 1: Identificador y Finca */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded space-y-2">
                <span className="font-bold text-slate-800 text-[11px] uppercase tracking-wider block">
                  1. Identificacion Fisica, Finca y Ubicacion
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {SitiosDisponibles.length > 0 && (
                    <div className="col-span-2 sm:col-span-1">
                      <label className="block text-slate-600 text-[11px] font-medium mb-1">Sitio / Finca *</label>
                      <select
                        value={IdSitioSeleccionado}
                        onChange={e => EstablecerIdSitioSeleccionado(e.target.value)}
                        className="w-full p-1.5 border border-slate-300 rounded font-semibold text-slate-900 text-xs bg-white focus:outline-none focus:border-emerald-600 cursor-pointer"
                      >
                        {SitiosDisponibles.map(S => (
                          <option key={S.IdSitio} value={S.IdSitio}>
                            {S.NombreSitio ? S.NombreSitio.split('-')[0].trim() : S.IdSitio}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                  <div>
                    <label className="block text-slate-600 text-[11px] font-medium mb-1">Arete / Chapa *</label>
                    <input
                      type="text"
                      value={IdArete}
                      onChange={e => EstablecerIdArete(e.target.value)}
                      placeholder="BOV-404"
                      required
                      className="w-full p-1.5 border border-slate-300 rounded font-mono font-bold text-slate-900 text-xs uppercase"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 text-[11px] font-medium mb-1">Nombre / Apodo</label>
                    <input
                      type="text"
                      value={NombreApodo}
                      onChange={e => EstablecerNombreApodo(e.target.value)}
                      placeholder="Opcional"
                      className="w-full p-1.5 border border-slate-300 rounded text-slate-900 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 text-[11px] font-medium mb-1">Potrero / Corral</label>
                    <input
                      type="text"
                      value={UbicacionCorral}
                      onChange={e => EstablecerUbicacionCorral(e.target.value)}
                      className="w-full p-1.5 border border-slate-300 rounded text-slate-900 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 text-[11px] font-medium mb-1">Peso (kg)</label>
                    <input
                      type="number"
                      min="0"
                      value={PesoActualKilogramos}
                      onKeyDown={e => { if (e.key === '-' || e.key === 'e' || e.key === 'E') e.preventDefault(); }}
                      onChange={e => {
                        const Val = e.target.value;
                        if (Val === '') {
                          EstablecerPesoActualKilogramos('');
                        } else {
                          const Num = parseFloat(Val);
                          EstablecerPesoActualKilogramos(!isNaN(Num) ? Math.max(0, Num) : 0);
                        }
                      }}
                      className="w-full p-1.5 border border-slate-300 rounded font-mono text-slate-900 text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Seccion: Procedencia y Origen Geografico */}
              <div className="p-3 bg-emerald-50/60 border border-emerald-200 rounded space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-emerald-950 text-[11px] uppercase tracking-wider block">
                    2. Procedencia y Origen Geográfico (Trazabilidad)
                  </span>
                  <span className="text-[10px] font-semibold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded">
                    Registro de Ubicación y Compra
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-700 text-[11px] font-semibold mb-1">Tipo de Origen *</label>
                    <select
                      value={OrigenTipo}
                      onChange={e => {
                        const Tipo = e.target.value;
                        EstablecerOrigenTipo(Tipo);
                        if (Tipo === 'NacidoEnFinca' && (OrigenLugar === 'Compra externa' || !OrigenLugar)) {
                          EstablecerOrigenLugar('Finca Matriz');
                        }
                      }}
                      className="w-full p-1.5 border border-slate-300 rounded font-semibold text-slate-900 text-xs bg-white cursor-pointer focus:outline-none focus:border-emerald-600"
                    >
                      <option value="NacidoEnFinca">Nacido en la Finca (Hato Propio)</option>
                      <option value="Comprado">Comprado a Ganadero / Finca Vecina</option>
                      <option value="FeriaGanadera">Comprado en Subasta / Feria Ganadera</option>
                      <option value="TrasladoExterno">Traslado desde Otra Propiedad</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-700 text-[11px] font-semibold mb-1">
                      {OrigenTipo === 'NacidoEnFinca' ? 'Finca o Potrero de Nacimiento' : 'Lugar, Municipio o Proveedor'}
                    </label>
                    <input
                      type="text"
                      value={OrigenLugar}
                      onChange={e => EstablecerOrigenLugar(e.target.value)}
                      placeholder={OrigenTipo === 'NacidoEnFinca' ? 'Finca Matriz' : 'Ej: Catacamas, Olancho / Feria Juticalpa'}
                      className="w-full p-1.5 border border-slate-300 rounded text-slate-900 text-xs focus:outline-none focus:border-emerald-600 bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 text-[11px] font-semibold mb-1">
                      {OrigenTipo === 'NacidoEnFinca' ? 'Fecha de Nacimiento' : 'Fecha de Entrada al Hato'}
                    </label>
                    <input
                      type="date"
                      value={FechaIngresoOProcedencia}
                      onChange={e => EstablecerFechaIngresoOProcedencia(e.target.value)}
                      className="w-full p-1.5 border border-slate-300 rounded text-slate-900 text-xs focus:outline-none focus:border-emerald-600 bg-white font-mono"
                    />
                  </div>
                </div>

                {['Comprado', 'FeriaGanadera', 'TrasladoExterno'].includes(OrigenTipo) && (
                  <div className="pt-2 border-t border-emerald-200/70 grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                    <div>
                      <label className="block text-emerald-900 text-[11px] font-bold mb-1">
                        Costo de Compra (Lempiras L / Lps.)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={CostoCompraLempiras}
                        onChange={e => EstablecerCostoCompraLempiras(Math.max(0, parseFloat(e.target.value) || 0))}
                        placeholder="Ej: 18500.00"
                        className="w-full p-1.5 border border-emerald-300 rounded font-mono font-bold text-emerald-950 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600 bg-white"
                      />
                    </div>
                    <p className="text-[11px] text-emerald-800 leading-tight">
                      Este monto se registrará en el libro de <strong>Finanzas de la Finca</strong> como egreso de inversión por compra de ganado.
                    </p>
                  </div>
                )}
              </div>

              {/* Seccion 3: Datos Biologicos */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded space-y-2">
                <span className="font-bold text-slate-800 text-[11px] uppercase tracking-wider block">
                  3. Datos Biologicos y Temperamento
                </span>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-600 text-[11px] font-medium mb-1">Sexo Asignado</label>
                    <select
                      value={Sexo}
                      onChange={e => {
                        const Val = e.target.value;
                        EstablecerSexo(Val);
                        if (Val === 'Macho') EstablecerEtapaEtaria('Novillo');
                        if (Val === 'Hembra') EstablecerEtapaEtaria('Vaca');
                      }}
                      className="w-full p-1.5 border border-slate-300 rounded bg-white text-xs cursor-pointer"
                    >
                      <option value="Macho">Macho</option>
                      <option value="Hembra">Hembra</option>
                      <option value="Desconocido">Desconocido</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-600 text-[11px] font-medium mb-1">Fecha de Nacimiento</label>
                    <input
                      type="date"
                      value={FechaNacimiento}
                      onChange={e => EstablecerFechaNacimiento(e.target.value)}
                      className="w-full p-1.5 border border-slate-300 rounded bg-white font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 text-[11px] font-medium mb-1">Etapa Etaria</label>
                    <select
                      value={EtapaEtaria}
                      onChange={e => EstablecerEtapaEtaria(e.target.value)}
                      className="w-full p-1.5 border border-slate-300 rounded bg-white text-xs cursor-pointer"
                    >
                      {Sexo === 'Macho' ? (
                        <>
                          <option value="Ternero">Ternero (&lt; 8 meses)</option>
                          <option value="Novillo">Novillo (8 - 24 meses)</option>
                          <option value="Toro">Toro (&gt; 24 meses)</option>
                        </>
                      ) : (
                        <>
                          <option value="Ternera">Ternera (&lt; 8 meses)</option>
                          <option value="Vaquilla">Vaquilla (8 - 24 meses)</option>
                          <option value="Vaca">Vaca (&gt; 24 meses)</option>
                        </>
                      )}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-slate-600 text-[11px] font-medium mb-1">
                    Temperamento (3 a 5 palabras separadas por comas)
                  </label>
                  <input
                    type="text"
                    value={EtiquetasTemperamento}
                    onChange={e => EstablecerEtiquetasTemperamento(e.target.value)}
                    placeholder="Ej. Manso, Docil, Alerta, Lider"
                    className="w-full p-1.5 border border-slate-300 rounded bg-white text-xs"
                  />
                </div>
              </div>

              {/* Seccion 3: Composicion Raza con Sliders y Porcentajes Exactos sobre el 100% */}
              <SelectorComposicionRaza
                Valor={ComposicionRaza}
                AlCambiar={EstablecerComposicionRaza}
              />

              {/* Seccion 4: Salud y Reproduccion */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded space-y-2">
                <span className="font-bold text-slate-800 text-[11px] uppercase tracking-wider block">
                  4. Estado de Salud y Reproduccion
                </span>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-600 text-[11px] font-medium mb-1">Condicion Actual</label>
                    <select
                      value={CondicionActual}
                      onChange={e => EstablecerCondicionActual(e.target.value)}
                      className="w-full p-1.5 border border-slate-300 rounded bg-white text-xs cursor-pointer"
                    >
                      <option value="Vivo">Vivo</option>
                      <option value="Muerto">Muerto</option>
                      <option value="Vendido">Vendido</option>
                      <option value="EnEsperaDeTraslado">En Espera de Traslado</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-600 text-[11px] font-medium mb-1">Condicion Medica</label>
                    <select
                      value={CondicionMedica}
                      onChange={e => EstablecerCondicionMedica(e.target.value)}
                      className="w-full p-1.5 border border-slate-300 rounded bg-white text-xs cursor-pointer"
                    >
                      <option value="Sano">Sano</option>
                      <option value="Enfermo">Enfermo</option>
                      <option value="RecientementeRecuperado">Recientemente Recuperado</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-600 text-[11px] font-medium mb-1">Estado Reproductivo</label>
                    <select
                      value={EstadoReproductivo}
                      onChange={e => EstablecerEstadoReproductivo(e.target.value)}
                      className="w-full p-1.5 border border-slate-300 rounded bg-white text-xs cursor-pointer"
                    >
                      <option value="NoHaParido">No ha parido</option>
                      <option value="Fertil">Fertil</option>
                      <option value="Embarazo">Embarazo (Gestacion)</option>
                      <option value="RecienParido">Recien parido</option>
                      <option value="Infertil">Infertil</option>
                      <option value="Castrado">Castrado</option>
                      <option value="Otro">Otro</option>
                    </select>
                  </div>
                </div>

                {CondicionMedica === 'Enfermo' && (
                  <div>
                    <label className="block text-slate-600 text-[11px] font-medium mb-1">Diagnostico de Enfermedad</label>
                    <input
                      type="text"
                      value={TipoEnfermedad}
                      onChange={e => EstablecerTipoEnfermedad(e.target.value)}
                      placeholder="Ej. Mastitis, Fiebre de Garrapata"
                      className="w-full p-1.5 border border-slate-300 rounded bg-white text-xs"
                    />
                  </div>
                )}

                {EstadoReproductivo === 'Embarazo' && (
                  <div>
                    <label className="block text-slate-600 text-[11px] font-medium mb-1">
                      Duracion de Embarazo (Meses transcurridos)
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="9"
                      value={DuracionEmbarazoMeses}
                      onChange={e => EstablecerDuracionEmbarazoMeses(Number(e.target.value))}
                      className="w-32 p-1.5 border border-slate-300 rounded bg-white font-mono text-xs"
                    />
                  </div>
                )}
              </div>
            </>
          )}

          {/* Pie de Accion */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={AlCerrar}
              className="px-4 py-1.5 rounded border border-slate-300 text-slate-700 hover:bg-slate-100 font-medium text-xs transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Check className="w-4 h-4" />
              Guardar Bovino
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
