// AgroBovino - Selector y Regulador de Composicion de Raza
// Sliders sincronizados, porcentajes estandarizados sobre el 100%, y catalogo expandible de razas
// Reglas: PascalCase estricto, sin guiones bajos, sin tildes

import React, { useState, useEffect } from 'react';
import { 
  Dna, 
  Plus, 
  Trash2, 
  Sparkles, 
  AlertCircle, 
  CheckCircle2, 
  Sliders, 
  BookOpen, 
  X, 
  Save,
  RotateCcw
} from 'lucide-react';
import { RazasPredeterminadas, ObtenerColorRaza } from '../constantes/CatalogoRazas.js';
import { ClienteApiRest } from '../servicios/ClienteApiRest.js';

export function SelectorComposicionRaza({
  Valor = {
    EsMestizo: false,
    RazaEspecifica: 'Angus',
    PorcentajesMestizaje: { Angus: 100 },
  },
  AlCambiar,
  SoloLectura = false,
}) {
  // Catalogo de razas disponibles (base + personalizadas por usuario)
  const [CatalogoRazas, EstablecerCatalogoRazas] = useState(RazasPredeterminadas);
  const [CargandoCatalogo, EstablecerCargandoCatalogo] = useState(true);

  // Modal para agregar nueva raza al catalogo
  const [MostrarModalNuevaRaza, EstablecerMostrarModalNuevaRaza] = useState(false);
  const [NuevaRazaNombre, EstablecerNuevaRazaNombre] = useState('');
  const [NuevaRazaCategoria, EstablecerNuevaRazaCategoria] = useState('Doble Proposito');
  const [NuevaRazaDescripcion, EstablecerNuevaRazaDescripcion] = useState('');
  const [ErrorNuevaRaza, EstablecerErrorNuevaRaza] = useState('');

  // Modo mestizo o puro
  const [EsMestizo, EstablecerEsMestizo] = useState(Boolean(Valor?.EsMestizo));
  const [RazaPura, EstablecerRazaPura] = useState(Valor?.RazaEspecifica || 'Angus');

  // Lista de items de raza para mestizo: [ { Raza: 'Brahman', Porcentaje: 50 }, ... ]
  const [FilasMestizaje, EstablecerFilasMestizaje] = useState(() => {
    if (Valor?.PorcentajesMestizaje && Object.keys(Valor.PorcentajesMestizaje).length > 0) {
      const Filas = Object.entries(Valor.PorcentajesMestizaje).map(([R, P]) => ({
        Raza: R,
        Porcentaje: Number(P) || 0,
      }));
      return Filas;
    }
    return [
      { Raza: 'Brahman', Porcentaje: 50 },
      { Raza: 'Simmental', Porcentaje: 50 },
    ];
  });

  // Opcion de autobalanceo para 2 razas
  const [AutoBalancearPar, EstablecerAutoBalancearPar] = useState(true);

  // Cargar catalogo desde servidor o local
  useEffect(() => {
    async function CargarRazas() {
      try {
        const Datos = await ClienteApiRest.ListarRazas();
        if (Array.isArray(Datos) && Datos.length > 0) {
          // Fusionar con las predeterminadas evitando duplicados
          const NombresExistentes = new Set(RazasPredeterminadas.map(R => R.NombreRaza.toLowerCase()));
          const Nuevas = Datos.filter(D => !NombresExistentes.has(D.NombreRaza.toLowerCase()));
          EstablecerCatalogoRazas([...RazasPredeterminadas, ...Nuevas]);
        }
      } catch (Err) {
        console.warn('Error al cargar catalogo de razas:', Err);
      } finally {
        EstablecerCargandoCatalogo(false);
      }
    }
    CargarRazas();
  }, []);

  // Calcular la suma total actual de los porcentajes de mestizaje
  const SumaTotal = FilasMestizaje.reduce((Acum, F) => Acum + (Number(F.Porcentaje) || 0), 0);
  const PorcentajeRestante = Math.max(0, 100 - SumaTotal);

  // Notificar al componente padre cuando cambie la configuracion
  const NotificarCambio = (NuevoEsMestizo, NuevaRazaPura, NuevasFilas) => {
    if (!AlCambiar) return;

    if (!NuevoEsMestizo) {
      AlCambiar({
        EsMestizo: false,
        RazaEspecifica: NuevaRazaPura,
        PorcentajesMestizaje: { [NuevaRazaPura]: 100 },
        EsValido: true,
      });
    } else {
      const ObjetoPorcentajes = {};
      NuevasFilas.forEach(F => {
        if (F.Raza && F.Porcentaje > 0) {
          ObjetoPorcentajes[F.Raza] = Number(F.Porcentaje);
        }
      });
      const Suma = NuevasFilas.reduce((Acum, F) => Acum + (Number(F.Porcentaje) || 0), 0);
      AlCambiar({
        EsMestizo: true,
        RazaEspecifica: 'Mestizo',
        PorcentajesMestizaje: ObjetoPorcentajes,
        EsValido: Suma === 100 && NuevasFilas.length > 0,
      });
    }
  };

  // Manejador cambio tipo de linaje (Puro vs Mestizo)
  const ManejarCambioTipo = (NuevoEsMestizo) => {
    EstablecerEsMestizo(NuevoEsMestizo);
    NotificarCambio(NuevoEsMestizo, RazaPura, FilasMestizaje);
  };

  // Manejador cambio de raza pura
  const ManejarCambioRazaPura = (NuevaRaza) => {
    EstablecerRazaPura(NuevaRaza);
    NotificarCambio(false, NuevaRaza, FilasMestizaje);
  };

  // Actualizar porcentaje de una raza en la mezcla
  const ActualizarPorcentajeFila = (Indice, NuevoValorStr) => {
    const ValorNumerico = Math.max(0, Number(NuevoValorStr) || 0);

    // Suma de todas las demas filas excepto la actual
    const SumaOtras = FilasMestizaje.reduce((Acum, F, I) => I === Indice ? Acum : Acum + F.Porcentaje, 0);
    const MaximoPermitido = Math.max(0, 100 - SumaOtras);

    // Si hay exactamente 2 razas y autobalanceo esta activo
    if (FilasMestizaje.length === 2 && AutoBalancearPar) {
      const ValorClamped = Math.min(100, Math.max(0, ValorNumerico));
      const OtroIndice = Indice === 0 ? 1 : 0;
      const NuevasFilas = [...FilasMestizaje];
      NuevasFilas[Indice].Porcentaje = ValorClamped;
      NuevasFilas[OtroIndice].Porcentaje = 100 - ValorClamped;
      EstablecerFilasMestizaje(NuevasFilas);
      NotificarCambio(true, RazaPura, NuevasFilas);
      return;
    }

    // Regla estricta: NO PUEDE PASARSE DEL 100%
    const ValorAjustado = Math.min(MaximoPermitido, ValorNumerico);

    const NuevasFilas = [...FilasMestizaje];
    NuevasFilas[Indice].Porcentaje = ValorAjustado;
    EstablecerFilasMestizaje(NuevasFilas);
    NotificarCambio(true, RazaPura, NuevasFilas);
  };

  // Cambiar nombre de la raza en una fila de mestizaje
  const ActualizarNombreRazaFila = (Indice, NuevoNombre) => {
    const NuevasFilas = [...FilasMestizaje];
    NuevasFilas[Indice].Raza = NuevoNombre;
    EstablecerFilasMestizaje(NuevasFilas);
    NotificarCambio(true, RazaPura, NuevasFilas);
  };

  // Agregar una nueva raza a la mezcla
  const AgregarRazaAMestizaje = () => {
    // Buscar una raza del catalogo que aun no este en la lista
    const NombresUsados = new Set(FilasMestizaje.map(F => F.Raza));
    const Candidata = CatalogoRazas.find(R => !NombresUsados.has(R.NombreRaza))?.NombreRaza || 'Criollo';

    // Asignar el porcentaje restante o 0 si ya esta al 100%
    const PorcentajeParaNueva = PorcentajeRestante > 0 ? PorcentajeRestante : 0;

    const NuevasFilas = [
      ...FilasMestizaje,
      { Raza: Candidata, Porcentaje: PorcentajeParaNueva }
    ];

    EstablecerFilasMestizaje(NuevasFilas);
    NotificarCambio(true, RazaPura, NuevasFilas);
  };

  // Eliminar una raza de la mezcla
  const EliminarRazaDeMestizaje = (Indice) => {
    if (FilasMestizaje.length <= 1) return;
    const NuevasFilas = FilasMestizaje.filter((_, I) => I !== Indice);
    EstablecerFilasMestizaje(NuevasFilas);
    NotificarCambio(true, RazaPura, NuevasFilas);
  };

  // Preset: Repartir en partes iguales
  const RepartirEnPartesIguales = () => {
    const Cantidad = FilasMestizaje.length;
    if (Cantidad === 0) return;
    const Base = Math.floor(100 / Cantidad);
    const Residuo = 100 % Cantidad;

    const NuevasFilas = FilasMestizaje.map((F, I) => ({
      ...F,
      Porcentaje: Base + (I === 0 ? Residuo : 0),
    }));

    EstablecerFilasMestizaje(NuevasFilas);
    NotificarCambio(true, RazaPura, NuevasFilas);
  };

  // Preset: Asignar restante a una fila especifica
  const AsignarRestanteAFila = (Indice) => {
    if (PorcentajeRestante <= 0) return;
    const NuevasFilas = [...FilasMestizaje];
    NuevasFilas[Indice].Porcentaje += PorcentajeRestante;
    EstablecerFilasMestizaje(NuevasFilas);
    NotificarCambio(true, RazaPura, NuevasFilas);
  };

  // Presets geneticos comunes
  const AplicarFormulaGenetica = (Tipo) => {
    if (Tipo === 'F1_50_50') {
      const RazaA = FilasMestizaje[0]?.Raza || 'Brahman';
      const RazaB = FilasMestizaje[1]?.Raza || 'Angus';
      const Nuevas = [
        { Raza: RazaA, Porcentaje: 50 },
        { Raza: RazaB, Porcentaje: 50 },
      ];
      EstablecerFilasMestizaje(Nuevas);
      NotificarCambio(true, RazaPura, Nuevas);
    } else if (Tipo === 'TRES_CUARTOS_75_25') {
      const RazaA = FilasMestizaje[0]?.Raza || 'Angus';
      const RazaB = FilasMestizaje[1]?.Raza || 'Brahman';
      const Nuevas = [
        { Raza: RazaA, Porcentaje: 75 },
        { Raza: RazaB, Porcentaje: 25 },
      ];
      EstablecerFilasMestizaje(Nuevas);
      NotificarCambio(true, RazaPura, Nuevas);
    } else if (Tipo === 'SINTETICA_62_38') {
      const RazaA = FilasMestizaje[0]?.Raza || 'Angus';
      const RazaB = FilasMestizaje[1]?.Raza || 'Brahman';
      const Nuevas = [
        { Raza: RazaA, Porcentaje: 62 },
        { Raza: RazaB, Porcentaje: 38 },
      ];
      EstablecerFilasMestizaje(Nuevas);
      NotificarCambio(true, RazaPura, Nuevas);
    } else if (Tipo === 'TRIHIBRIDO_33') {
      const RazaA = FilasMestizaje[0]?.Raza || 'Brahman';
      const RazaB = FilasMestizaje[1]?.Raza || 'Simmental';
      const RazaC = FilasMestizaje[2]?.Raza || 'Angus';
      const Nuevas = [
        { Raza: RazaA, Porcentaje: 34 },
        { Raza: RazaB, Porcentaje: 33 },
        { Raza: RazaC, Porcentaje: 33 },
      ];
      EstablecerFilasMestizaje(Nuevas);
      NotificarCambio(true, RazaPura, Nuevas);
    }
  };

  // Manejar guardado de nueva raza en el catalogo
  const ManejarGuardarNuevaRaza = async (e) => {
    e.preventDefault();
    if (!NuevaRazaNombre.trim()) {
      EstablecerErrorNuevaRaza('El nombre de la raza es obligatorio');
      return;
    }

    const NombreLimpio = NuevaRazaNombre.trim();
    const YaExiste = CatalogoRazas.some(R => R.NombreRaza.toLowerCase() === NombreLimpio.toLowerCase());
    if (YaExiste) {
      EstablecerErrorNuevaRaza('Esta raza ya se encuentra registrada en el catálogo');
      return;
    }

    const NuevaRazaObj = {
      NombreRaza: NombreLimpio,
      Categoria: NuevaRazaCategoria,
      Descripcion: NuevaRazaDescripcion.trim() || 'Raza ganadera registrada por el usuario',
      EsPersonalizada: 1,
      Color: ObtenerColorRaza(NombreLimpio, CatalogoRazas.length),
    };

    try {
      await ClienteApiRest.GuardarRaza(NuevaRazaObj);
      const CatalogoActualizado = [...CatalogoRazas, NuevaRazaObj];
      EstablecerCatalogoRazas(CatalogoActualizado);

      // Si estabamos en raza pura, seleccionarla
      if (!EsMestizo) {
        ManejarCambioRazaPura(NombreLimpio);
      } else {
        // En mestizo, agregarla a la mezcla o asignarla a la ultima fila
        const NuevasFilas = [...FilasMestizaje];
        if (NuevasFilas.length > 0) {
          NuevasFilas[NuevasFilas.length - 1].Raza = NombreLimpio;
        } else {
          NuevasFilas.push({ Raza: NombreLimpio, Porcentaje: PorcentajeRestante || 50 });
        }
        EstablecerFilasMestizaje(NuevasFilas);
        NotificarCambio(true, RazaPura, NuevasFilas);
      }

      // Limpiar y cerrar modal
      EstablecerNuevaRazaNombre('');
      EstablecerNuevaRazaDescripcion('');
      EstablecerErrorNuevaRaza('');
      EstablecerMostrarModalNuevaRaza(false);
    } catch (Err) {
      EstablecerErrorNuevaRaza('No se pudo guardar la raza. Intente nuevamente.');
    }
  };

  return (
    <div className="space-y-3 bg-white p-4 rounded border border-slate-200">
      {/* Encabezado con Switch de Linaje */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-emerald-50 text-emerald-800 rounded">
            <Dna className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Composición Genética y Linaje de Raza
            </h4>
            <p className="text-[11px] text-slate-500">
              Distribución porcentual exacta sobre el 100% del genoma
            </p>
          </div>
        </div>

        {/* Selector de Linaje: Puro vs Mestizo */}
        <div className="inline-flex items-center p-0.5 bg-slate-100 rounded border border-slate-200 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => ManejarCambioTipo(false)}
            disabled={SoloLectura}
            className={`px-3 py-1 text-xs font-semibold rounded transition-colors ${
              !EsMestizo
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Raza Pura (100%)
          </button>
          <button
            type="button"
            onClick={() => ManejarCambioTipo(true)}
            disabled={SoloLectura}
            className={`px-3 py-1 text-xs font-semibold rounded transition-colors ${
              EsMestizo
                ? 'bg-indigo-700 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Mestizo / Cruce Multiraza
          </button>
        </div>
      </div>

      {/* ================= BARRA DE COMPOSICION GENOMICA (100% DEL ESPACIO) ================= */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-semibold text-slate-700 flex items-center gap-1">
            <Sliders className="w-3.5 h-3.5 text-slate-500" />
            Distribución Visual del Espacio Genético (100%):
          </span>
          <div className="flex items-center gap-1.5 font-mono">
            {EsMestizo ? (
              SumaTotal === 100 ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-50 border border-emerald-300 text-emerald-800 text-[10px] font-bold rounded">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  100% Completo
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-50 border border-amber-300 text-amber-800 text-[10px] font-bold rounded">
                  <AlertCircle className="w-3 h-3 text-amber-600" />
                  Suma: {SumaTotal}% (Faltan {PorcentajeRestante}%)
                </span>
              )
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-50 border border-emerald-300 text-emerald-800 text-[10px] font-bold rounded">
                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                100% Pureza Racial
              </span>
            )}
          </div>
        </div>

        {/* Tira Genomica Proporcional que Ocupa el 100% del Ancho */}
        <div className="w-full h-5 bg-slate-100 rounded overflow-hidden flex border border-slate-300 shadow-inner">
          {!EsMestizo ? (
            <div
              className="h-full flex items-center justify-center text-white text-[10px] font-bold tracking-wider transition-all duration-300"
              style={{
                width: '100%',
                backgroundColor: ObtenerColorRaza(RazaPura, 0),
              }}
            >
              100% {RazaPura}
            </div>
          ) : (
            <>
              {FilasMestizaje.map((F, I) => {
                if (F.Porcentaje <= 0) return null;
                const Color = ObtenerColorRaza(F.Raza, I);
                return (
                  <div
                    key={`${F.Raza}-${I}`}
                    className="h-full flex items-center justify-center text-white text-[10px] font-bold px-1 overflow-hidden transition-all duration-200"
                    style={{
                      width: `${F.Porcentaje}%`,
                      backgroundColor: Color,
                    }}
                    title={`${F.Raza}: ${F.Porcentaje}%`}
                  >
                    {F.Porcentaje >= 12 ? `${F.Raza} ${F.Porcentaje}%` : `${F.Porcentaje}%`}
                  </div>
                );
              })}
              {PorcentajeRestante > 0 && (
                <div
                  className="h-full flex items-center justify-center text-slate-400 bg-slate-200 text-[10px] font-mono font-medium border-l border-dashed border-slate-300"
                  style={{ width: `${PorcentajeRestante}%` }}
                  title={`Sin asignar: ${PorcentajeRestante}%`}
                >
                  {PorcentajeRestante >= 10 ? `Falta ${PorcentajeRestante}%` : ''}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* ================= MODO 1: RAZA PURA (100%) ================= */}
      {!EsMestizo ? (
        <div className="p-3 bg-slate-50 rounded border border-slate-200 space-y-2">
          <div className="flex items-center justify-between">
            <label className="block text-slate-700 text-xs font-semibold">
              Raza Específica del Ejemplar (100% Pureza):
            </label>
            <button
              type="button"
              onClick={() => EstablecerMostrarModalNuevaRaza(true)}
              disabled={SoloLectura}
              className="text-[11px] text-emerald-800 hover:text-emerald-900 font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Añadir otra raza al catálogo</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div className="sm:col-span-2">
              <select
                value={RazaPura}
                onChange={e => ManejarCambioRazaPura(e.target.value)}
                disabled={SoloLectura}
                className="w-full p-2 border border-slate-300 rounded bg-white text-xs font-medium text-slate-800 focus:ring-1 focus:ring-emerald-600"
              >
                {CatalogoRazas.map(R => (
                  <option key={R.NombreRaza} value={R.NombreRaza}>
                    {R.NombreRaza} ({R.Categoria || 'Bovino'}) - {R.Descripcion?.slice(0, 45)}...
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center px-3 bg-white border border-slate-200 rounded text-xs font-mono">
              <span className="text-slate-500 mr-2">Proporción:</span>
              <span className="font-bold text-emerald-800">100.0% Pura Sangre</span>
            </div>
          </div>
        </div>
      ) : (
        /* ================= MODO 2: MESTIZO / CRUCE CON SLIDERS Y % SIN PASAR DE 100% ================= */
        <div className="space-y-3">
          {/* Barra de Herramientas de Mestizaje: Presets y Acciones */}
          <div className="flex flex-wrap items-center justify-between gap-2 p-2 bg-slate-50 rounded border border-slate-200 text-[11px]">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-slate-500 font-medium mr-1">Fórmulas Rápidas:</span>
              <button
                type="button"
                onClick={() => AplicarFormulaGenetica('F1_50_50')}
                disabled={SoloLectura}
                className="px-2 py-0.5 bg-white hover:bg-slate-100 text-slate-700 font-medium rounded border border-slate-300 cursor-pointer shadow-2xs"
              >
                F1 (50 / 50)
              </button>
              <button
                type="button"
                onClick={() => AplicarFormulaGenetica('TRES_CUARTOS_75_25')}
                disabled={SoloLectura}
                className="px-2 py-0.5 bg-white hover:bg-slate-100 text-slate-700 font-medium rounded border border-slate-300 cursor-pointer shadow-2xs"
              >
                3/4 y 1/4 (75 / 25)
              </button>
              <button
                type="button"
                onClick={() => AplicarFormulaGenetica('SINTETICA_62_38')}
                disabled={SoloLectura}
                className="px-2 py-0.5 bg-white hover:bg-slate-100 text-slate-700 font-medium rounded border border-slate-300 cursor-pointer shadow-2xs"
              >
                5/8 y 3/8 (62 / 38)
              </button>
              <button
                type="button"
                onClick={RepartirEnPartesIguales}
                disabled={SoloLectura}
                className="px-2 py-0.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 font-medium rounded border border-indigo-200 cursor-pointer flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3 text-indigo-600" />
                Partes Iguales
              </button>
            </div>

            <div className="flex items-center gap-2">
              {FilasMestizaje.length === 2 && (
                <label className="flex items-center gap-1 text-[11px] text-slate-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={AutoBalancearPar}
                    onChange={e => EstablecerAutoBalancearPar(e.target.checked)}
                    className="rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>Auto-balancear a 100%</span>
                </label>
              )}

              <button
                type="button"
                onClick={() => EstablecerMostrarModalNuevaRaza(true)}
                disabled={SoloLectura}
                className="px-2 py-1 bg-white hover:bg-slate-100 text-emerald-800 font-semibold rounded border border-emerald-300 cursor-pointer flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Nueva Raza</span>
              </button>
            </div>
          </div>

          {/* Lista de Filas de Razas con Sliders y Porcentajes Exactos */}
          <div className="space-y-2">
            {FilasMestizaje.map((Fila, Indice) => {
              const ColorRaza = ObtenerColorRaza(Fila.Raza, Indice);
              const SumaOtras = FilasMestizaje.reduce((Acum, F, I) => I === Indice ? Acum : Acum + F.Porcentaje, 0);
              const MaximoDisponible = Math.max(0, 100 - SumaOtras);

              return (
                <div
                  key={Indice}
                  className="p-3 bg-white rounded border border-slate-200 shadow-2xs space-y-2 transition-all hover:border-slate-300"
                >
                  {/* Fila Principal: Selector de Raza, Slider y Porcentaje Ocupando el Mismo Espacio Armonico */}
                  <div className="grid grid-cols-12 gap-2 items-center">
                    {/* Selector de Raza (Columna 1: 4/12 en movil, 3/12 en escritorio) */}
                    <div className="col-span-12 sm:col-span-4 flex items-center gap-1.5">
                      <span
                        className="w-3 h-3 rounded-full shrink-0 shadow-2xs"
                        style={{ backgroundColor: ColorRaza }}
                      />
                      <select
                        value={Fila.Raza}
                        onChange={e => ActualizarNombreRazaFila(Indice, e.target.value)}
                        disabled={SoloLectura}
                        className="w-full p-1.5 border border-slate-300 rounded bg-white text-xs font-semibold text-slate-800 focus:ring-1 focus:ring-indigo-600"
                      >
                        {CatalogoRazas.map(R => (
                          <option key={R.NombreRaza} value={R.NombreRaza}>
                            {R.NombreRaza} ({R.Categoria || 'Bovino'})
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Slider de Rango (Columna 2: 7/12 en movil, 5/12 en escritorio) */}
                    <div className="col-span-8 sm:col-span-5 flex items-center gap-2">
                      <span className="text-[10px] font-mono text-slate-400 w-5 text-right">0%</span>
                      <input
                        type="range"
                        min="0"
                        max={FilasMestizaje.length === 2 && AutoBalancearPar ? 100 : MaximoDisponible}
                        value={Fila.Porcentaje}
                        onChange={e => ActualizarPorcentajeFila(Indice, e.target.value)}
                        disabled={SoloLectura}
                        style={{ accentColor: ColorRaza }}
                        className="flex-1 h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer"
                        title={`Ajustar porcentaje de ${Fila.Raza} (Máximo permitido: ${FilasMestizaje.length === 2 && AutoBalancearPar ? 100 : MaximoDisponible}%)`}
                      />
                      <span className="text-[10px] font-mono text-slate-400 w-8">
                        {FilasMestizaje.length === 2 && AutoBalancearPar ? '100%' : `${MaximoDisponible}%`}
                      </span>
                    </div>

                    {/* Input Numerico de Porcentaje (Columna 3: 2/12) */}
                    <div className="col-span-3 sm:col-span-2 flex items-center">
                      <div className="relative w-full">
                        <input
                          type="number"
                          min="0"
                          max={FilasMestizaje.length === 2 && AutoBalancearPar ? 100 : MaximoDisponible}
                          value={Fila.Porcentaje}
                          onChange={e => ActualizarPorcentajeFila(Indice, e.target.value)}
                          disabled={SoloLectura}
                          className="w-full p-1.5 pr-5 border border-slate-300 rounded text-right font-mono font-bold text-xs text-slate-900 focus:ring-1 focus:ring-indigo-600"
                        />
                        <span className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-bold pointer-events-none">
                          %
                        </span>
                      </div>
                    </div>

                    {/* Botones de Accion (Columna 4: 1/12) */}
                    <div className="col-span-1 sm:col-span-1 flex items-center justify-end gap-1">
                      {FilasMestizaje.length > 1 && !SoloLectura && (
                        <button
                          type="button"
                          onClick={() => EliminarRazaDeMestizaje(Indice)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors cursor-pointer"
                          title="Eliminar esta raza del cruce"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Informacion de la Raza y Atajo para llenar restante */}
                  <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-100">
                    <span className="truncate max-w-xs">
                      {CatalogoRazas.find(R => R.NombreRaza === Fila.Raza)?.Descripcion || 'Raza seleccionada'}
                    </span>
                    {PorcentajeRestante > 0 && !SoloLectura && (
                      <button
                        type="button"
                        onClick={() => AsignarRestanteAFila(Indice)}
                        className="text-indigo-600 hover:text-indigo-800 font-semibold cursor-pointer shrink-0"
                      >
                        + Sumar restante ({PorcentajeRestante}%)
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Boton para agregar mas razas a la mezcla */}
          {!SoloLectura && (
            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={AgregarRazaAMestizaje}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded border border-slate-300 flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-slate-600" />
                <span>Agregar otra raza a la mezcla</span>
              </button>

              {PorcentajeRestante > 0 && (
                <button
                  type="button"
                  onClick={() => AsignarRestanteAFila(FilasMestizaje.length - 1)}
                  className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold rounded border border-emerald-300 flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Completar automáticamente al 100%</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* ================= MODAL: AÑADIR NUEVA RAZA AL CATALOGO ================= */}
      {MostrarModalNuevaRaza && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 z-60">
          <div className="bg-white rounded-lg border border-slate-300 shadow-2xl max-w-md w-full overflow-hidden text-xs">
            {/* Cabecera */}
            <div className="flex items-center justify-between px-4 py-3 bg-slate-900 text-white">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-emerald-400" />
                <h3 className="font-bold text-xs uppercase tracking-wider">
                  Añadir Nueva Raza al Catálogo
                </h3>
              </div>
              <button
                type="button"
                onClick={() => EstablecerMostrarModalNuevaRaza(false)}
                className="text-slate-400 hover:text-white p-1 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Formulario */}
            <form onSubmit={ManejarGuardarNuevaRaza} className="p-4 space-y-3">
              {ErrorNuevaRaza && (
                <div className="p-2 bg-rose-50 border border-rose-200 text-rose-700 rounded text-[11px] flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{ErrorNuevaRaza}</span>
                </div>
              )}

              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Nombre de la Raza: *
                </label>
                <input
                  type="text"
                  required
                  value={NuevaRazaNombre}
                  onChange={e => EstablecerNuevaRazaNombre(e.target.value)}
                  placeholder="Ej. Blanco Orejinegro, Romosinuano, Senepol..."
                  className="w-full p-2 border border-slate-300 rounded bg-white text-xs font-medium focus:ring-1 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Categoría o Propósito Productivo:
                </label>
                <select
                  value={NuevaRazaCategoria}
                  onChange={e => EstablecerNuevaRazaCategoria(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded bg-white text-xs focus:ring-1 focus:ring-emerald-600"
                >
                  <option value="Carne">Producción de Carne</option>
                  <option value="Leche">Producción de Leche</option>
                  <option value="Doble Proposito">Doble Propósito (Carne y Leche)</option>
                  <option value="Cebu Tropical">Cebú / Trópico Bajo</option>
                  <option value="Sintetica">Raza Sintética Compuesta</option>
                  <option value="Criollo Autoctono">Criollo Autóctono Rústico</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Descripción o Rasgos Genéticos:
                </label>
                <textarea
                  rows={2}
                  value={NuevaRazaDescripcion}
                  onChange={e => EstablecerNuevaRazaDescripcion(e.target.value)}
                  placeholder="Ej. Resistencia a garrapatas, alta ganancia diaria de peso..."
                  className="w-full p-2 border border-slate-300 rounded bg-white text-xs resize-none focus:ring-1 focus:ring-emerald-600"
                />
              </div>

              <div className="p-2.5 bg-slate-50 rounded border border-slate-200 text-[11px] text-slate-600">
                Esta nueva raza se integrará al catálogo del rancho y estará disponible de inmediato en todos los selectores de raza pura y mestizajes.
              </div>

              {/* Botones */}
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => EstablecerMostrarModalNuevaRaza(false)}
                  className="px-3 py-1.5 border border-slate-300 text-slate-700 rounded hover:bg-slate-100 font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded font-semibold flex items-center gap-1.5 shadow-xs"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Guardar e Incorporar</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
