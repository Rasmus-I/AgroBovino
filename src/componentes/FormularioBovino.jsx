// AgroBovino - Formulario de Alta y Modificacion de Bovino (React en JavaScript)
// Reglas: PascalCase estricto, sin guiones bajos, sin tildes, campos estructurados del PDF

import React, { useState } from 'react';
import { X, Check } from 'lucide-react';
import { SelectorComposicionRaza } from './SelectorComposicionRaza.jsx';

export function FormularioBovino({
  AlCerrar,
  AlGuardar,
  SitiosDisponibles = [],
  SitioPredeterminadoId = '',
  BovinoInicial = null,
}) {
  const [IdSitioSeleccionado, EstablecerIdSitioSeleccionado] = useState(
    BovinoInicial?.IdSitio ||
    ((SitioPredeterminadoId && SitioPredeterminadoId !== 'TODOS')
      ? SitioPredeterminadoId
      : (SitiosDisponibles[0]?.IdSitio || 'SITIO-01'))
  );

  // 1. Identificadores
  const [IdArete, EstablecerIdArete] = useState(BovinoInicial?.IdArete || '');
  const [NombreApodo, EstablecerNombreApodo] = useState(BovinoInicial?.NombreApodo || '');
  const [UbicacionCorral, EstablecerUbicacionCorral] = useState(BovinoInicial?.UbicacionCorral || 'Potrero Norte 1');
  const [PesoActualKilogramos, EstablecerPesoActualKilogramos] = useState(BovinoInicial?.PesoActualKilogramos || 420);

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

  const ManejarEnvio = (e) => {
    e.preventDefault();
    if (!IdArete.trim()) {
      alert('El Identificador / Arete es obligatorio');
      return;
    }

    const ArrayTemperamento = EtiquetasTemperamento
      .split(',')
      .map(T => T.trim())
      .filter(Boolean);

    if (ComposicionRaza.EsMestizo) {
      const Suma = Object.values(ComposicionRaza.PorcentajesMestizaje || {}).reduce((A, B) => A + Number(B), 0);
      if (Suma !== 100) {
        alert(`La composición genética mestiza debe sumar exactamente 100% (actualmente suma ${Suma}%). Ajuste los sliders o porcentajes.`);
        return;
      }
    }

    const NuevoBovino = {
      IdArete: IdArete.trim().toUpperCase(),
      IdSitio: IdSitioSeleccionado,
      NombreApodo: NombreApodo.trim() || undefined,
      UbicacionCorral,
      PesoActualKilogramos: Number(PesoActualKilogramos),
      FechaRegistro: BovinoInicial?.FechaRegistro || new Date().toISOString().split('T')[0],
      DatosBiologicos: {
        Sexo,
        FechaNacimiento,
        EtapaEtaria,
        Temperamento: ArrayTemperamento.length ? ArrayTemperamento : ['Tranquilo', 'Docil'],
      },
      ComposicionRaza: {
        EsMestizo: Boolean(ComposicionRaza.EsMestizo),
        RazaEspecifica: ComposicionRaza.EsMestizo ? 'Mestizo' : (ComposicionRaza.RazaEspecifica || 'Angus'),
        PorcentajesMestizaje: ComposicionRaza.EsMestizo
          ? ComposicionRaza.PorcentajesMestizaje
          : { [ComposicionRaza.RazaEspecifica || 'Angus']: 100 },
      },
      EstadoSalud: {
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
      },
      ListaTraslados: [],
      ListaTransacciones: [],
    };

    AlGuardar(NuevoBovino);
  };

  return (
    <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded border border-slate-300 shadow-xl max-w-3xl w-full max-h-[92vh] flex flex-col overflow-hidden text-xs">
        {/* Cabecera */}
        <div className="flex items-center justify-between px-6 py-3 bg-slate-900 text-white shrink-0">
          <div>
            <h2 className="text-sm font-bold text-white">Registrar Nuevo Bovino</h2>
            <p className="text-[11px] text-slate-400">
              Captura estructurada de las 6 dimensiones clinicas y biologicas
            </p>
          </div>
          <button
            onClick={AlCerrar}
            className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Formulario */}
        <form onSubmit={ManejarEnvio} className="p-6 space-y-4 overflow-y-auto flex-1">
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
                  value={PesoActualKilogramos}
                  onChange={e => EstablecerPesoActualKilogramos(Number(e.target.value))}
                  className="w-full p-1.5 border border-slate-300 rounded font-mono text-slate-900 text-xs"
                />
              </div>
            </div>
          </div>

          {/* Seccion 2: Datos Biologicos */}
          <div className="p-3 bg-slate-50 border border-slate-200 rounded space-y-2">
            <span className="font-bold text-slate-800 text-[11px] uppercase tracking-wider block">
              2. Datos Biologicos y Temperamento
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
              className="px-5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow flex items-center gap-1.5 transition-colors cursor-pointer"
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
