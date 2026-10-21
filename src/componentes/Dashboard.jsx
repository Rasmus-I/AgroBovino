// AgroBovino - Dashboard Ejecutivo Integral (React en JavaScript)
// Resumen visual de poblacion total, atencion medica y eventos reproductivos
// Reglas: PascalCase estricto, sin guiones bajos, sin tildes, espanol tecnico

import React, { useState } from 'react';
import { 
  Users, 
  HeartPulse, 
  Baby, 
  Scale, 
  AlertTriangle, 
  Calendar, 
  Clock, 
  CheckCircle2, 
  Activity, 
  MapPin, 
  ArrowRight, 
  Plus, 
  ClipboardList, 
  Stethoscope, 
  ShieldCheck, 
  Sparkles,
  TrendingUp,
  AlertCircle
} from 'lucide-react';
import { ObtenerColorRaza } from '../constantes/CatalogoRazas.js';

export function Dashboard({ 
  Bovinos = [], 
  AlSeleccionarBovino, 
  AlNavegarPestana, 
  AlAbrirNuevoBovino,
  SitioActivoNombre = 'Todos los Sitios'
}) {
  const [FiltroPoblacion, EstablecerFiltroPoblacion] = useState('Todos');
  const [FiltroMesesGestacion, EstablecerFiltroMesesGestacion] = useState('Todos');

  // ============================================================================
  // 1. CALCULOS DE POBLACION TOTAL
  // ============================================================================
  const TotalBovinos = Bovinos.length;
  const Vivos = Bovinos.filter(B => B.EstadoSalud?.CondicionActual === 'Vivo');
  const TotalVivos = Vivos.length;
  const TotalMuertos = Bovinos.filter(B => B.EstadoSalud?.CondicionActual === 'Muerto').length;
  const TotalVendidos = Bovinos.filter(B => B.EstadoSalud?.CondicionActual === 'Vendido').length;
  const TotalTraslado = Bovinos.filter(B => B.EstadoSalud?.CondicionActual === 'EnEsperaDeTraslado').length;

  const Machos = Vivos.filter(B => B.DatosBiologicos?.Sexo === 'Macho').length;
  const Hembras = Vivos.filter(B => B.DatosBiologicos?.Sexo === 'Hembra').length;
  const PorcentajeMachos = TotalVivos ? Math.round((Machos / TotalVivos) * 100) : 0;
  const PorcentajeHembras = TotalVivos ? Math.round((Hembras / TotalVivos) * 100) : 0;

  // Biomasa total y peso promedio
  const PesoTotalKg = Vivos.reduce((Acum, B) => Acum + (Number(B.PesoActualKilogramos) || 0), 0);
  const PesoPromedioKg = TotalVivos ? Math.round(PesoTotalKg / TotalVivos) : 0;

  // Distribucion por Etapa Etaria
  const Etapas = {};
  Vivos.forEach(B => {
    const Etapa = B.DatosBiologicos?.EtapaEtaria || 'Sin Clasificar';
    Etapas[Etapa] = (Etapas[Etapa] || 0) + 1;
  });

  // Distribucion por Corrales / Ubicacion
  const Corrales = {};
  Vivos.forEach(B => {
    const Corral = B.UbicacionCorral || 'General';
    Corrales[Corral] = (Corrales[Corral] || 0) + 1;
  });

  // ============================================================================
  // 2. CALCULOS DE ANIMALES EN TRATAMIENTO MEDICO
  // ============================================================================
  const AnimalesEnfermos = Vivos.filter(B => B.EstadoSalud?.CondicionMedica === 'Enfermo');
  const TotalEnfermos = AnimalesEnfermos.length;
  const AnimalesSanos = Vivos.filter(B => B.EstadoSalud?.CondicionMedica === 'Sano');
  const TotalSanos = AnimalesSanos.length;
  const AnimalesRecuperados = Vivos.filter(B => B.EstadoSalud?.CondicionMedica === 'RecientementeRecuperado');
  const TotalRecuperados = AnimalesRecuperados.length;

  const TasaSalud = TotalVivos ? Math.round((TotalSanos / TotalVivos) * 100) : 100;

  // Agrupar patologias frecuentes
  const Patologias = {};
  AnimalesEnfermos.forEach(B => {
    const Tipo = B.EstadoSalud?.TipoEnfermedad || 'Enfermedad no especificada';
    Patologias[Tipo] = (Patologias[Tipo] || 0) + 1;
  });

  // ============================================================================
  // 3. CALCULOS DE EVENTOS REPRODUCTIVOS Y MATERNIDAD
  // ============================================================================
  // En bovinos, la gestacion promedio dura aproximadamente 9 meses (280 - 285 dias)
  const HembrasGestantes = Vivos.filter(
    B => B.DatosBiologicos?.Sexo === 'Hembra' && 
         B.EstadoSalud?.EstadoReproductivo?.EstadoReproductivo === 'Embarazo'
  );
  const TotalGestantes = HembrasGestantes.length;

  const HembrasFertiles = Vivos.filter(
    B => B.DatosBiologicos?.Sexo === 'Hembra' && 
         B.EstadoSalud?.EstadoReproductivo?.EstadoReproductivo === 'Fertil'
  );
  const TotalFertiles = HembrasFertiles.length;

  // Calcular proyecciones de parto para cada gestante
  const ProyeccionesParto = HembrasGestantes.map(B => {
    const MesesGestacion = Math.max(1, Math.min(9, Number(B.EstadoSalud?.EstadoReproductivo?.DuracionEmbarazoMeses) || 1));
    const MesesRestantes = Math.max(0, 9 - MesesGestacion);
    const DiasRestantesAprox = Math.round(MesesRestantes * 30.5);

    // Fecha estimada calculada
    const FechaActual = new Date();
    const FechaEstimada = new Date(FechaActual.getTime() + (DiasRestantesAprox * 24 * 3600 * 1000));
    const FechaFormateada = FechaEstimada.toISOString().split('T')[0];

    // Nivel de urgencia
    let NivelUrgencia = 'Bajo';
    let EtiquetaTrimestre = 'Primer Trimestre (Confirmación)';
    let ColorBadge = 'bg-emerald-100 text-emerald-800 border-emerald-300';

    if (MesesGestacion >= 8) {
      NivelUrgencia = 'Inminente';
      EtiquetaTrimestre = 'Parto Inminente (Mes 8-9)';
      ColorBadge = 'bg-rose-100 text-rose-800 border-rose-300 animate-pulse';
    } else if (MesesGestacion >= 6) {
      NivelUrgencia = 'TercerTrimestre';
      EtiquetaTrimestre = 'Tercer Trimestre (Pre-parto)';
      ColorBadge = 'bg-amber-100 text-amber-800 border-amber-300';
    } else if (MesesGestacion >= 4) {
      NivelUrgencia = 'SegundoTrimestre';
      EtiquetaTrimestre = 'Segundo Trimestre (Crecimiento)';
      ColorBadge = 'bg-blue-100 text-blue-800 border-blue-300';
    }

    return {
      Bovino: B,
      MesesGestacion,
      MesesRestantes,
      DiasRestantesAprox,
      FechaEstimada: FechaFormateada,
      NivelUrgencia,
      EtiquetaTrimestre,
      ColorBadge,
      PorcentajeProgreso: Math.round((MesesGestacion / 9) * 100),
    };
  }).sort((A, B) => A.DiasRestantesAprox - B.DiasRestantesAprox);

  // Filtrar proyecciones segun selector de meses
  const ProyeccionesFiltradas = ProyeccionesParto.filter(P => {
    if (FiltroMesesGestacion === 'Inminentes') return P.MesesGestacion >= 8;
    if (FiltroMesesGestacion === 'Avanzados') return P.MesesGestacion >= 6 && P.MesesGestacion < 8;
    if (FiltroMesesGestacion === 'Tempranos') return P.MesesGestacion < 6;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* ==================================================================== */}
      {/* CABECERA DEL DASHBOARD Y ACCIONES RAPIDAS                            */}
      {/* ==================================================================== */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-[#1b4332] text-white p-5 rounded-lg shadow-sm border border-slate-700 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              Panel Ejecutivo
            </span>
            <span className="text-xs text-slate-300 font-medium">
              &bull; Finca / Sitio: <strong className="text-white">{SitioActivoNombre}</strong>
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
            Dashboard General del Hato Bovino
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl mt-0.5">
            Monitoreo en tiempo real de población censada, alertas sanitarias de animales en tratamiento y cronograma de pariciones.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-stretch md:self-auto shrink-0">
          <button
            type="button"
            onClick={AlAbrirNuevoBovino}
            className="flex-1 md:flex-none px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Registrar Bovino</span>
          </button>
          <button
            type="button"
            onClick={() => AlNavegarPestana && AlNavegarPestana('ListaBovinos')}
            className="flex-1 md:flex-none px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 rounded text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <ClipboardList className="w-3.5 h-3.5 text-slate-400" />
            <span>Ver Inventario</span>
          </button>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* SECCION 1: RESUMEN VISUAL DE LA POBLACION BOVINA TOTAL              */}
      {/* ==================================================================== */}
      <div className="space-y-3">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-slate-800 text-white rounded">
              <Users className="w-4 h-4 text-emerald-400" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                1. Población Bovina Total y Demografía
              </h2>
              <p className="text-[11px] text-slate-500">
                Inventario consolidado, biomasa activa y desglose por sexo y etapas etarias
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => AlNavegarPestana && AlNavegarPestana('ListaBovinos')}
            className="text-xs font-semibold text-emerald-800 hover:text-emerald-950 flex items-center gap-1 cursor-pointer"
          >
            <span>Ver lista completa ({TotalBovinos})</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Tarjetas KPI de Poblacion */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Tarjeta 1: Total Censados */}
          <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-2xs">
            <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              Población Total del Hato
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-3xl font-extrabold font-mono text-slate-900 tabular-nums">
                {TotalVivos}
              </span>
              <span className="text-xs font-semibold text-emerald-700">
                ejemplares vivos
              </span>
            </div>
            <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
              <span>Vendidos: <strong className="text-slate-600">{TotalVendidos}</strong></span>
              <span>Bajas: <strong className="text-slate-600">{TotalMuertos}</strong></span>
              <span>Traslado: <strong className="text-slate-600">{TotalTraslado}</strong></span>
            </div>
          </div>

          {/* Tarjeta 2: Distribucion Sexo */}
          <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-2xs">
            <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              Composición por Sexo
            </span>
            <div className="flex items-baseline justify-between mt-1 font-mono">
              <div>
                <span className="text-xl font-bold text-indigo-800">{Hembras}</span>
                <span className="text-[10px] text-slate-400 ml-1">Hembras ({PorcentajeHembras}%)</span>
              </div>
              <div>
                <span className="text-xl font-bold text-amber-800">{Machos}</span>
                <span className="text-[10px] text-slate-400 ml-1">Machos ({PorcentajeMachos}%)</span>
              </div>
            </div>
            {/* Barra visual de sexo */}
            <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden flex mt-2 border border-slate-200">
              <div 
                style={{ width: `${PorcentajeHembras}%` }} 
                className="bg-indigo-600 h-full transition-all duration-300" 
                title={`Hembras: ${PorcentajeHembras}%`}
              />
              <div 
                style={{ width: `${PorcentajeMachos}%` }} 
                className="bg-amber-600 h-full transition-all duration-300" 
                title={`Machos: ${PorcentajeMachos}%`}
              />
            </div>
          </div>

          {/* Tarjeta 3: Biomasa Total */}
          <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-2xs">
            <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              Biomasa y Peso en Pie
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-extrabold font-mono text-emerald-800 tabular-nums">
                {(PesoTotalKg / 1000).toFixed(1)}
              </span>
              <span className="text-xs font-semibold text-slate-700">
                Toneladas Totales
              </span>
            </div>
            <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
              <span>Peso Promedio:</span>
              <span className="font-mono font-bold text-slate-800">{PesoPromedioKg} kg / cabeza</span>
            </div>
          </div>

          {/* Tarjeta 4: Salud General del Hato */}
          <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-2xs">
            <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              Índice Sanitario General
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className={`text-3xl font-extrabold font-mono tabular-nums ${TotalEnfermos > 0 ? 'text-amber-600' : 'text-emerald-700'}`}>
                {TasaSalud}%
              </span>
              <span className="text-xs font-semibold text-slate-500">
                en condición óptima
              </span>
            </div>
            <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
              <span className="text-emerald-700 font-medium">Sanos: {TotalSanos}</span>
              <span className={`font-semibold ${TotalEnfermos > 0 ? 'text-rose-600' : 'text-slate-400'}`}>
                Enfermos: {TotalEnfermos}
              </span>
            </div>
          </div>
        </div>

        {/* Graficos y Distribuciones Secundarias */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* Distribucion por Etapas Etarias */}
          <div className="bg-white p-4 rounded-lg border border-slate-200 space-y-2">
            <h3 className="text-xs font-bold text-slate-800 uppercase flex items-center gap-1.5 pb-1 border-b border-slate-100">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-700" />
              Estructura por Etapas Etarias
            </h3>
            <div className="space-y-2 pt-1">
              {Object.entries(Etapas).map(([Etapa, Cantidad]) => {
                const Pje = TotalVivos ? Math.round((Cantidad / TotalVivos) * 100) : 0;
                return (
                  <div key={Etapa}>
                    <div className="flex justify-between items-center text-xs mb-0.5">
                      <span className="font-medium text-slate-700">{Etapa}</span>
                      <span className="font-mono text-slate-900 font-bold">{Cantidad} ({Pje}%)</span>
                    </div>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div 
                        className="bg-emerald-700 h-full rounded-full transition-all" 
                        style={{ width: `${Pje}%` }} 
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Ocupacion por Potreros / Corrales */}
          <div className="bg-white p-4 rounded-lg border border-slate-200 space-y-2">
            <h3 className="text-xs font-bold text-slate-800 uppercase flex items-center gap-1.5 pb-1 border-b border-slate-100">
              <MapPin className="w-3.5 h-3.5 text-emerald-700" />
              Ocupación por Potreros y Corrales
            </h3>
            <div className="space-y-2 pt-1 max-h-44 overflow-y-auto pr-1">
              {Object.entries(Corrales).map(([Corral, Cantidad]) => {
                const Pje = TotalVivos ? Math.round((Cantidad / TotalVivos) * 100) : 0;
                return (
                  <div key={Corral}>
                    <div className="flex justify-between items-center text-xs mb-0.5">
                      <span className="font-medium text-slate-700 truncate max-w-[200px]">{Corral}</span>
                      <span className="font-mono text-slate-900 font-bold">{Cantidad} ({Pje}%)</span>
                    </div>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div 
                        className="bg-slate-700 h-full rounded-full transition-all" 
                        style={{ width: `${Pje}%` }} 
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* SECCION 2: ANIMALES EN TRATAMIENTO MEDICO Y ALERTAS SANITARIAS       */}
      {/* ==================================================================== */}
      <div className="space-y-3">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
          <div className="flex items-center gap-2">
            <div className={`p-1.5 text-white rounded ${TotalEnfermos > 0 ? 'bg-rose-700' : 'bg-emerald-700'}`}>
              <HeartPulse className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                  2. Animales en Tratamiento Médico y Cuarentena
                </h2>
                {TotalEnfermos > 0 ? (
                  <span className="px-2 py-0.5 bg-rose-100 text-rose-800 border border-rose-300 rounded text-[10px] font-bold animate-pulse">
                    {TotalEnfermos} caso(s) activo(s)
                  </span>
                ) : (
                  <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 border border-emerald-300 rounded text-[10px] font-bold">
                    0 Enfermos &bull; Hato Saludable
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500">
                Monitoreo de patologías, condición corporal y seguimiento veterinario individual
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => AlNavegarPestana && AlNavegarPestana('HistorialClinico')}
            className="text-xs font-semibold text-rose-800 hover:text-rose-950 flex items-center gap-1 cursor-pointer"
          >
            <span>Ver historial clínico</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {TotalEnfermos === 0 ? (
          <div className="p-6 bg-emerald-50/60 border border-emerald-200 rounded-lg text-center flex flex-col items-center justify-center space-y-2">
            <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-emerald-900 text-sm">
              Excelente Estado Sanitario General
            </h3>
            <p className="text-xs text-emerald-700 max-w-md">
              No se registran bovinos en tratamiento veterinario ni en cuarentena en este momento. Todos los animales activos tienen estatus médico normal.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Banner de alerta rapida */}
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 text-rose-800 font-medium">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>
                  Atención prioritaria: Hay <strong>{TotalEnfermos} ejemplares</strong> diagnosticados que requieren administración de medicamentos y observación.
                </span>
              </div>
              <span className="text-[11px] font-mono font-bold text-rose-700 bg-white px-2 py-0.5 rounded border border-rose-200">
                Tasa de Afección: {TotalVivos ? ((TotalEnfermos / TotalVivos) * 100).toFixed(1) : 0}%
              </span>
            </div>

            {/* Listado de Tarjetas de Animales en Tratamiento */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {AnimalesEnfermos.map(Bovino => (
                <div
                  key={Bovino.IdArete}
                  className="bg-white p-3.5 rounded-lg border border-rose-200 shadow-2xs hover:border-rose-400 transition-colors flex flex-col justify-between space-y-2.5"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-slate-900 text-sm">
                            {Bovino.IdArete}
                          </span>
                          {Bovino.NombreApodo && (
                            <span className="text-xs text-slate-500 font-medium">
                              &ldquo;{Bovino.NombreApodo}&rdquo;
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-slate-400">
                          {Bovino.DatosBiologicos?.Sexo} &bull; {Bovino.DatosBiologicos?.EtapaEtaria || 'Bovino'}
                        </span>
                      </div>
                      <span className="px-2 py-0.5 bg-rose-100 text-rose-800 border border-rose-300 rounded font-semibold text-[10px]">
                        En Tratamiento
                      </span>
                    </div>

                    <div className="p-2 bg-rose-50/70 rounded border border-rose-100 text-xs">
                      <span className="text-[10px] uppercase font-bold text-rose-600 block">
                        Diagnóstico / Patología:
                      </span>
                      <p className="font-semibold text-rose-950 mt-0.5">
                        {Bovino.EstadoSalud?.TipoEnfermedad || 'Diagnóstico pendiente'}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
                      <div>
                        <span className="text-slate-400 block text-[10px]">Ubicación:</span>
                        <span className="font-medium text-slate-700 truncate block">
                          {Bovino.UbicacionCorral || 'Corral Clínico'}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px]">Condición Física:</span>
                        <span className="font-mono font-bold text-slate-800">
                          {Bovino.EstadoSalud?.CondicionFisica || 3} / 5
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-[10px] text-slate-400 font-mono">
                      Peso: {Bovino.PesoActualKilogramos} kg
                    </span>
                    <button
                      type="button"
                      onClick={() => AlSeleccionarBovino && AlSeleccionarBovino(Bovino)}
                      className="px-2.5 py-1 bg-slate-800 hover:bg-slate-900 text-white rounded text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                    >
                      <Stethoscope className="w-3 h-3 text-emerald-400" />
                      <span>Ver Expediente</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ==================================================================== */}
      {/* SECCION 3: PROXIMOS EVENTOS REPRODUCTIVOS Y MATERNIDAD               */}
      {/* ==================================================================== */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-2">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-indigo-700 text-white rounded">
              <Baby className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                  3. Próximos Eventos Reproductivos y Gestación
                </h2>
                <span className="px-2 py-0.5 bg-indigo-100 text-indigo-800 border border-indigo-300 rounded text-[10px] font-bold">
                  {TotalGestantes} hembra(s) gestante(s)
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Cronograma de nacimientos proyectados, seguimiento prenatal y alertas de parición inminente
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 self-start sm:self-auto">
            <span className="text-[11px] text-slate-500 font-medium mr-1">Filtrar:</span>
            <button
              type="button"
              onClick={() => EstablecerFiltroMesesGestacion('Todos')}
              className={`px-2 py-0.5 rounded text-[11px] font-medium cursor-pointer ${
                FiltroMesesGestacion === 'Todos' ? 'bg-slate-800 text-white' : 'bg-white border border-slate-300 text-slate-700'
              }`}
            >
              Todos ({TotalGestantes})
            </button>
            <button
              type="button"
              onClick={() => EstablecerFiltroMesesGestacion('Inminentes')}
              className={`px-2 py-0.5 rounded text-[11px] font-medium cursor-pointer ${
                FiltroMesesGestacion === 'Inminentes' ? 'bg-rose-700 text-white' : 'bg-white border border-slate-300 text-slate-700'
              }`}
            >
              Inminentes (Mes 8-9)
            </button>
            <button
              type="button"
              onClick={() => EstablecerFiltroMesesGestacion('Avanzados')}
              className={`px-2 py-0.5 rounded text-[11px] font-medium cursor-pointer ${
                FiltroMesesGestacion === 'Avanzados' ? 'bg-amber-700 text-white' : 'bg-white border border-slate-300 text-slate-700'
              }`}
            >
              Mes 6-7
            </button>
          </div>
        </div>

        {TotalGestantes === 0 ? (
          <div className="p-6 bg-slate-50 border border-slate-200 rounded-lg text-center flex flex-col items-center justify-center space-y-2">
            <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
              <Baby className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-800 text-sm">
              Sin Hembras en Gestación Registradas
            </h3>
            <p className="text-xs text-slate-500 max-w-md">
              Actualmente no hay vacas registradas con estado reproductivo de embarazo. Se cuenta con {TotalFertiles} hembras fértiles disponibles para inseminación o monta natural.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Tarjetas de Proyeccion de Nacimientos */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {ProyeccionesFiltradas.map(P => (
                <div
                  key={P.Bovino.IdArete}
                  className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-2xs hover:border-slate-400 transition-colors flex flex-col justify-between space-y-3"
                >
                  <div className="space-y-2">
                    {/* Fila Superior: Arete, Urgencia y Trimestre */}
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-slate-900 text-sm">
                            {P.Bovino.IdArete}
                          </span>
                          {P.Bovino.NombreApodo && (
                            <span className="text-xs text-slate-600 font-semibold">
                              &ldquo;{P.Bovino.NombreApodo}&rdquo;
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-slate-400">
                          {P.Bovino.ComposicionRaza?.EsMestizo ? 'Mestiza' : P.Bovino.ComposicionRaza?.RazaEspecifica} &bull; {P.Bovino.UbicacionCorral}
                        </span>
                      </div>

                      <span className={`px-2 py-0.5 rounded font-bold text-[10px] border ${P.ColorBadge}`}>
                        {P.MesesGestacion}/9 meses
                      </span>
                    </div>

                    {/* Barra de progreso gestacional (ocupa el 100% del contenedor) */}
                    <div className="space-y-1">
                      <div className="flex justify-between items-center text-[10px] font-mono text-slate-500">
                        <span>Progreso de Gestación:</span>
                        <strong className="text-slate-800">{P.PorcentajeProgreso}%</strong>
                      </div>
                      <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden border border-slate-200">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            P.MesesGestacion >= 8 ? 'bg-rose-600' : P.MesesGestacion >= 6 ? 'bg-amber-600' : 'bg-emerald-600'
                          }`}
                          style={{ width: `${P.PorcentajeProgreso}%` }}
                        />
                      </div>
                    </div>

                    {/* Proyeccion Estimada de Parto */}
                    <div className="p-2.5 bg-slate-50 rounded border border-slate-200 space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500 flex items-center gap-1 text-[11px]">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          Fecha Estimada de Parto:
                        </span>
                        <strong className="font-mono text-slate-900">{P.FechaEstimada}</strong>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500 flex items-center gap-1 text-[11px]">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          Tiempo Restante Aprox.:
                        </span>
                        <span className="font-mono font-bold text-indigo-700">
                          {P.DiasRestantesAprox <= 30 ? (
                            <span className="text-rose-700 font-extrabold">¡Menos de {P.DiasRestantesAprox} días!</span>
                          ) : (
                            `~${P.MesesRestantes} meses (${P.DiasRestantesAprox} días)`
                          )}
                        </span>
                      </div>
                    </div>

                    {/* Alerta zootecnica recomendada segun trimestre */}
                    <div className="text-[11px] text-slate-600 bg-amber-50/50 p-2 rounded border border-amber-200/60 flex items-start gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                      <div>
                        <strong className="font-semibold text-slate-800 block text-[10px] uppercase">
                          {P.EtiquetaTrimestre}
                        </strong>
                        <span className="text-[10px] leading-tight text-slate-600">
                          {P.MesesGestacion >= 8 
                            ? 'Trasladar urgentemente a corral de maternidad limpio con forraje suave y vigilar señales de parto.'
                            : P.MesesGestacion >= 6
                            ? 'Suspender ordeño (periodo de secado), aplicar terapia antimastítica y reforzar suplementación mineral.'
                            : 'Monitorear condición corporal y asegurar pastoreo de buena calidad nutricional.'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Accion Rapida */}
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-[10px] text-slate-400 font-mono">
                      Peso Madre: {P.Bovino.PesoActualKilogramos} kg
                    </span>
                    <button
                      type="button"
                      onClick={() => AlSeleccionarBovino && AlSeleccionarBovino(P.Bovino)}
                      className="px-2.5 py-1 bg-indigo-700 hover:bg-indigo-800 text-white rounded text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                    >
                      <Baby className="w-3 h-3" />
                      <span>Ver Ficha Materna</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
