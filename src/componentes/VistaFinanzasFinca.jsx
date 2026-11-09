// AgroBovino - Modulo de Finanzas de la Finca para Pequeños Productores Ganaderos
// Reglas de Codificacion NASA: PascalCase estricto, sin guiones bajos, sin tildes, espanol tecnico
// Enfoque: Pequeñas fincas en Honduras, moneda en Lempiras (L), terminologia campesina clara (Ingresos, Egresos, Margen)

import React, { useState, useEffect, useMemo } from 'react';
import {
  CircleDollarSign,
  TrendingUp,
  TrendingDown,
  Scale,
  Milk,
  Calculator,
  Plus,
  Trash2,
  Calendar,
  AlertCircle,
  CheckCircle2,
  Receipt,
  ArrowUpRight,
  ArrowDownRight,
  HelpCircle,
  Truck,
  Sparkles,
  RefreshCw,
  Wallet,
} from 'lucide-react';
import { ClienteApiRest, FormatearMoneda } from '../servicios/ClienteApiRest.js';

export function VistaFinanzasFinca({
  UsuarioActual,
  SitioActivoId = 'TODOS',
  ConfiguracionSistema = {},
  Bovinos = [],
}) {
  const SimboloMoneda = ConfiguracionSistema?.SimboloMoneda || 'L';

  // Sub-pestana activa
  const [SubPestana, EstablecerSubPestana] = useState('Leche'); // 'Leche' | 'Libro' | 'Estimador' | 'Engorde'

  // Estados de datos
  const [Movimientos, EstablecerMovimientos] = useState([]);
  const [VentasLeche, EstablecerVentasLeche] = useState([]);
  const [Cargando, EstablecerCargando] = useState(true);
  const [MensajeNotificacion, EstablecerMensajeNotificacion] = useState(null);

  // Estados de Modales / Formularios Rapidos
  const [MostrarFormGasto, EstablecerMostrarFormGasto] = useState(false);
  const [MostrarFormIngreso, EstablecerMostrarFormIngreso] = useState(false);
  const [MostrarFormLeche, EstablecerMostrarFormLeche] = useState(false);

  // Formulario Venta de Leche
  const [FechaLeche, EstablecerFechaLeche] = useState(new Date().toISOString().split('T')[0]);
  const [LitrosLeche, EstablecerLitrosLeche] = useState(150);
  const [PrecioLitroLeche, EstablecerPrecioLitroLeche] = useState(13.50);
  const [CompradorLeche, EstablecerCompradorLeche] = useState('Camión Recolector / Lacthosa');
  const [ObservacionLeche, EstablecerObservacionLeche] = useState('');

  // Formulario Ingreso/Gasto General
  const [TipoMovimiento, EstablecerTipoMovimiento] = useState('Egreso'); // 'Ingreso' | 'Egreso'
  const [CategoriaMovimiento, EstablecerCategoriaMovimiento] = useState('Alimentacion');
  const [DescripcionMovimiento, EstablecerDescripcionMovimiento] = useState('');
  const [MontoMovimiento, EstablecerMontoMovimiento] = useState('');
  const [FechaMovimiento, EstablecerFechaMovimiento] = useState(new Date().toISOString().split('T')[0]);
  const [ReferenciaMovimiento, EstablecerReferenciaMovimiento] = useState('');

  // ============================================================================
  // ESTADOS DEL ESTIMADOR DE GANADO EN PIE (BASCULA / MANGA)
  // ============================================================================
  const [BovinoSeleccionadoEstimador, EstablecerBovinoSeleccionadoEstimador] = useState('');
  const [UnidadPesoEstimador, EstablecerUnidadPesoEstimador] = useState('kg'); // 'kg' | 'lb'
  const [PesoEntradaEstimador, EstablecerPesoEntradaEstimador] = useState(420);
  const [PrecioPorUnidadEstimador, EstablecerPrecioPorUnidadEstimador] = useState(48.00); // L / kg en pie
  const [RendimientoCanalEstimado, EstablecerRendimientoCanalEstimado] = useState(52); // 52% promedio canal

  // ============================================================================
  // ESTADOS DE LA CALCULADORA DE COSTO DE ENGORDE
  // ============================================================================
  const [BovinoSeleccionadoEngorde, EstablecerBovinoSeleccionadoEngorde] = useState('');
  const [PesoInicialEngorde, EstablecerPesoInicialEngorde] = useState(240); // kg al destete
  const [PesoFinalEngorde, EstablecerPesoFinalEngorde] = useState(450); // kg de venta
  const [GananciaDiariaGramos, EstablecerGananciaDiariaGramos] = useState(750); // 750 g/dia
  const [CostoDiarioAlimento, EstablecerCostoDiarioAlimento] = useState(25.00); // Lempiras/dia
  const [CostoSanidadTotal, EstablecerCostoSanidadTotal] = useState(650.00); // Vacunas y desparasitante
  const [CostoCompraTernero, EstablecerCostoCompraTernero] = useState(11500.00); // Valor del ternero
  const [PrecioVentaEsperadoPorKg, EstablecerPrecioVentaEsperadoPorKg] = useState(48.00); // L / kg en pie

  // Carga inicial de datos
  const CargarDatos = async () => {
    try {
      EstablecerCargando(true);
      const [ListaMovimientos, ListaLeche] = await Promise.all([
        ClienteApiRest.ListarFinanzasFinca(SitioActivoId),
        ClienteApiRest.ListarVentasLeche(SitioActivoId),
      ]);
      EstablecerMovimientos(Array.isArray(ListaMovimientos) ? ListaMovimientos : []);
      EstablecerVentasLeche(Array.isArray(ListaLeche) ? ListaLeche : []);
    } catch (Err) {
      console.warn('Error al cargar datos financieros:', Err);
    } finally {
      EstablecerCargando(false);
    }
  };

  useEffect(() => {
    CargarDatos();
  }, [SitioActivoId]);

  // Actualizar peso en el estimador cuando el usuario selecciona un bovino del hato
  useEffect(() => {
    if (BovinoSeleccionadoEstimador) {
      const Encontrado = Bovinos.find(B => B.IdArete === BovinoSeleccionadoEstimador);
      if (Encontrado && Encontrado.PesoActualKilogramos) {
        if (UnidadPesoEstimador === 'kg') {
          EstablecerPesoEntradaEstimador(Encontrado.PesoActualKilogramos);
        } else {
          EstablecerPesoEntradaEstimador(Math.round(Encontrado.PesoActualKilogramos * 2.20462));
        }
      }
    }
  }, [BovinoSeleccionadoEstimador, UnidadPesoEstimador, Bovinos]);

  // Actualizar peso en la calculadora de engorde cuando el usuario selecciona un bovino
  useEffect(() => {
    if (BovinoSeleccionadoEngorde) {
      const Encontrado = Bovinos.find(B => B.IdArete === BovinoSeleccionadoEngorde);
      if (Encontrado && Encontrado.PesoActualKilogramos) {
        EstablecerPesoInicialEngorde(Encontrado.PesoActualKilogramos);
      }
    }
  }, [BovinoSeleccionadoEngorde, Bovinos]);

  // ============================================================================
  // CALCULOS GENERALES DE INGRESOS, EGRESOS Y MARGEN
  // ============================================================================
  const { TotalIngresos, TotalEgresos, MargenNeto, PorcentajeMargen } = useMemo(() => {
    let Ing = 0;
    let Egr = 0;
    for (const M of Movimientos) {
      const Monto = Number(M.Monto) || 0;
      if (M.Tipo === 'Ingreso') {
        Ing += Monto;
      } else {
        Egr += Monto;
      }
    }
    const Neto = Ing - Egr;
    const Pct = Ing > 0 ? ((Neto / Ing) * 100) : 0;
    return {
      TotalIngresos: Ing,
      TotalEgresos: Egr,
      MargenNeto: Neto,
      PorcentajeMargen: Pct,
    };
  }, [Movimientos]);

  // Resumen de Leche
  const { TotalLitrosLeche, TotalDineroLeche, PromedioLitrosDiarios } = useMemo(() => {
    let Litros = 0;
    let Dinero = 0;
    for (const L of VentasLeche) {
      Litros += Number(L.LitrosVendidos) || 0;
      Dinero += Number(L.TotalLempiras) || 0;
    }
    const Conteo = VentasLeche.length || 1;
    return {
      TotalLitrosLeche: Litros,
      TotalDineroLeche: Dinero,
      PromedioLitrosDiarios: (Litros / Conteo).toFixed(1),
    };
  }, [VentasLeche]);

  // ============================================================================
  // CALCULOS ESTIMADOR DE GANADO EN PIE
  // ============================================================================
  const CalculosEstimador = useMemo(() => {
    const PesoKg = UnidadPesoEstimador === 'kg'
      ? Number(PesoEntradaEstimador) || 0
      : (Number(PesoEntradaEstimador) || 0) / 2.20462;
    const PesoLb = PesoKg * 2.20462;
    const PrecioKg = UnidadPesoEstimador === 'kg'
      ? Number(PrecioPorUnidadEstimador) || 0
      : (Number(PrecioPorUnidadEstimador) || 0) * 2.20462;

    const ValorTotal = PesoKg * PrecioKg;
    const Rendimiento = (Number(RendimientoCanalEstimado) || 52) / 100;
    const KilosCanal = PesoKg * Rendimiento;
    const LibrasCanal = KilosCanal * 2.20462;
    const PrecioCanalPorKg = KilosCanal > 0 ? (ValorTotal / KilosCanal) : 0;

    return {
      PesoKg: PesoKg.toFixed(1),
      PesoLb: PesoLb.toFixed(1),
      ValorTotal: ValorTotal,
      KilosCanal: KilosCanal.toFixed(1),
      LibrasCanal: LibrasCanal.toFixed(1),
      PrecioCanalPorKg: PrecioCanalPorKg.toFixed(2),
    };
  }, [PesoEntradaEstimador, UnidadPesoEstimador, PrecioPorUnidadEstimador, RendimientoCanalEstimado]);

  // ============================================================================
  // CALCULOS CALCULADORA DE ENGORDE
  // ============================================================================
  const CalculosEngorde = useMemo(() => {
    const Inicial = Math.max(0, Number(PesoInicialEngorde) || 0);
    const Final = Math.max(Inicial, Number(PesoFinalEngorde) || 0);
    const KilosGanar = Final - Inicial;
    const GananciaDiariaKg = (Number(GananciaDiariaGramos) || 750) / 1000;
    const DiasNecesarios = GananciaDiariaKg > 0 ? Math.ceil(KilosGanar / GananciaDiariaKg) : 0;

    const CostoAlimentoCiclo = DiasNecesarios * (Number(CostoDiarioAlimento) || 0);
    const CostoSanidad = Number(CostoSanidadTotal) || 0;
    const CostoTotalEngorde = CostoAlimentoCiclo + CostoSanidad;

    const ValorTernero = Number(CostoCompraTernero) || 0;
    const CostoTotalInvertido = ValorTernero + CostoTotalEngorde;

    const CostoPorKiloGanado = KilosGanar > 0 ? (CostoTotalEngorde / KilosGanar) : 0;
    const PrecioEquilibrioPorKg = Final > 0 ? (CostoTotalInvertido / Final) : 0;

    const IngresoVentaProyectado = Final * (Number(PrecioVentaEsperadoPorKg) || 0);
    const GananciaNetaProyectada = IngresoVentaProyectado - CostoTotalInvertido;
    const MargenGananciaPct = CostoTotalInvertido > 0 ? ((GananciaNetaProyectada / CostoTotalInvertido) * 100) : 0;

    return {
      KilosGanar,
      DiasNecesarios,
      CostoTotalEngorde,
      CostoTotalInvertido,
      CostoPorKiloGanado: CostoPorKiloGanado.toFixed(2),
      PrecioEquilibrioPorKg: PrecioEquilibrioPorKg.toFixed(2),
      IngresoVentaProyectado,
      GananciaNetaProyectada,
      MargenGananciaPct: MargenGananciaPct.toFixed(1),
    };
  }, [
    PesoInicialEngorde,
    PesoFinalEngorde,
    GananciaDiariaGramos,
    CostoDiarioAlimento,
    CostoSanidadTotal,
    CostoCompraTernero,
    PrecioVentaEsperadoPorKg,
  ]);

  // ============================================================================
  // MANEJADORES DE ACCION
  // ============================================================================

  // Guardar Venta de Leche
  const ManejarGuardarVentaLeche = async (E) => {
    E.preventDefault();
    if (!LitrosLeche || !PrecioLitroLeche) return;

    const Total = Number((Number(LitrosLeche) * Number(PrecioLitroLeche)).toFixed(2));
    const NuevoRegistro = {
      IdSitio: SitioActivoId !== 'TODOS' ? SitioActivoId : 'SITIO-01',
      Fecha: FechaLeche,
      LitrosVendidos: Number(LitrosLeche),
      PrecioPorLitro: Number(PrecioLitroLeche),
      TotalLempiras: Total,
      Comprador: CompradorLeche.trim(),
      Observaciones: ObservacionLeche.trim(),
    };

    try {
      await ClienteApiRest.RegistrarVentaLeche(NuevoRegistro);
      EstablecerMostrarFormLeche(false);
      EstablecerObservacionLeche('');
      EstablecerMensajeNotificacion('Venta de leche registrada y sumada a los ingresos del mes.');
      setTimeout(() => EstablecerMensajeNotificacion(null), 3500);
      await CargarDatos();
    } catch (Err) {
      console.error('Error al guardar leche:', Err);
    }
  };

  // Eliminar Venta de Leche
  const ManejarEliminarLeche = async (IdLeche) => {
    if (window.confirm('¿Desea descartar este registro de venta de leche?')) {
      await ClienteApiRest.EliminarVentaLeche(IdLeche);
      await CargarDatos();
    }
  };

  // Guardar Ingreso o Egreso General
  const ManejarGuardarMovimiento = async (E) => {
    E.preventDefault();
    if (!DescripcionMovimiento.trim() || !MontoMovimiento) return;

    const NuevoMov = {
      IdSitio: SitioActivoId !== 'TODOS' ? SitioActivoId : 'SITIO-01',
      Tipo: TipoMovimiento,
      Categoria: CategoriaMovimiento,
      Descripcion: DescripcionMovimiento.trim(),
      Monto: Math.max(0, Number(MontoMovimiento) || 0),
      Fecha: FechaMovimiento,
      Referencia: ReferenciaMovimiento.trim(),
    };

    try {
      await ClienteApiRest.RegistrarFinanzaFinca(NuevoMov);
      EstablecerMostrarFormGasto(false);
      EstablecerMostrarFormIngreso(false);
      EstablecerDescripcionMovimiento('');
      EstablecerMontoMovimiento('');
      EstablecerReferenciaMovimiento('');
      EstablecerMensajeNotificacion(`${TipoMovimiento} registrado exitosamente.`);
      setTimeout(() => EstablecerMensajeNotificacion(null), 3500);
      await CargarDatos();
    } catch (Err) {
      console.error('Error al guardar movimiento:', Err);
    }
  };

  // Eliminar Movimiento General
  const ManejarEliminarMovimiento = async (IdFinanza) => {
    if (window.confirm('¿Desea eliminar este asiento financiero?')) {
      await ClienteApiRest.EliminarFinanzaFinca(IdFinanza);
      await CargarDatos();
    }
  };

  return (
    <div className="space-y-5">
      {/* ============================================================================
          1. CABECERA: SALUD FINANCIERA DE LA FINCA (EN LEMPIRAS)
      ============================================================================ */}
      <div className="bg-white p-5 rounded-xl border border-slate-300 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-200 pb-3">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-900 rounded">
                Economía Rural • Pequeña Finca
              </span>
              <span className="text-xs text-slate-500 font-medium">
                Moneda Activa: <strong className="text-slate-800">{SimboloMoneda}</strong> (Honduras)
              </span>
            </div>
            <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <CircleDollarSign className="w-5 h-5 text-[#1b4332]" />
              <span>Finanzas de la Finca: Ingresos, Egresos y Margen</span>
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Control práctico del dinero de la explotación ganadera sin tecnicismos corporativos.
            </p>
          </div>

          {/* Botones de Accion Rapida de Campo (1 Toque) */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => EstablecerMostrarFormLeche(true)}
              className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
            >
              <Milk className="w-3.5 h-3.5" />
              <span>+ Venta de Leche</span>
            </button>

            <button
              type="button"
              onClick={() => {
                EstablecerTipoMovimiento('Egreso');
                EstablecerCategoriaMovimiento('Alimentacion');
                EstablecerMostrarFormGasto(true);
              }}
              className="px-3 py-1.5 bg-rose-700 hover:bg-rose-600 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
            >
              <ArrowDownRight className="w-3.5 h-3.5" />
              <span>+ Gasto de Finca</span>
            </button>

            <button
              type="button"
              onClick={() => {
                EstablecerTipoMovimiento('Ingreso');
                EstablecerCategoriaMovimiento('VentaGanado');
                EstablecerMostrarFormIngreso(true);
              }}
              className="px-3 py-1.5 bg-blue-700 hover:bg-blue-600 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
            >
              <ArrowUpRight className="w-3.5 h-3.5" />
              <span>+ Venta de Ganado / Extra</span>
            </button>
          </div>
        </div>

        {/* Tarjetas Principales de Balance (Ingresos, Egresos, Margen) */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          {/* Ingresos */}
          <div className="p-3.5 bg-emerald-50/70 border border-emerald-200 rounded-xl">
            <div className="flex items-center justify-between text-emerald-800 text-xs font-bold uppercase tracking-wider mb-1">
              <span>Total Ingresos</span>
              <TrendingUp className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-xl font-extrabold font-mono text-emerald-950">
              {FormatearMoneda(TotalIngresos, SimboloMoneda)}
            </div>
            <span className="text-[11px] text-emerald-700 mt-1 block">Leche, animales y subproductos</span>
          </div>

          {/* Egresos */}
          <div className="p-3.5 bg-rose-50/70 border border-rose-200 rounded-xl">
            <div className="flex items-center justify-between text-rose-800 text-xs font-bold uppercase tracking-wider mb-1">
              <span>Total Egresos</span>
              <TrendingDown className="w-4 h-4 text-rose-600" />
            </div>
            <div className="text-xl font-extrabold font-mono text-rose-950">
              {FormatearMoneda(TotalEgresos, SimboloMoneda)}
            </div>
            <span className="text-[11px] text-rose-700 mt-1 block">Sales, forraje, sanidad y jornales</span>
          </div>

          {/* Margen Neto */}
          <div className={`p-3.5 rounded-xl border ${
            MargenNeto >= 0
              ? 'bg-slate-900 text-white border-slate-800'
              : 'bg-amber-50 text-amber-900 border-amber-300'
          }`}>
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider mb-1">
              <span className={MargenNeto >= 0 ? 'text-emerald-400' : 'text-amber-700'}>Margen Neto</span>
              <Wallet className="w-4 h-4 text-emerald-400" />
            </div>
            <div className={`text-xl font-extrabold font-mono ${MargenNeto >= 0 ? 'text-emerald-300' : 'text-amber-900'}`}>
              {FormatearMoneda(MargenNeto, SimboloMoneda)}
            </div>
            <span className={`text-[11px] mt-1 block ${MargenNeto >= 0 ? 'text-slate-400' : 'text-amber-800'}`}>
              Dinero limpio disponible en finca
            </span>
          </div>

          {/* % de Margen Operativo */}
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
            <div className="flex items-center justify-between text-slate-700 text-xs font-bold uppercase tracking-wider mb-1">
              <span>Rendimiento</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-200 font-mono">Margen %</span>
            </div>
            <div className="text-xl font-extrabold font-mono text-slate-900">
              {PorcentajeMargen.toFixed(1)}%
            </div>
            <span className="text-[11px] text-slate-500 mt-1 block">
              {PorcentajeMargen >= 30 ? 'Rentabilidad saludable' : 'Cuidado con gastos de insumos'}
            </span>
          </div>
        </div>

        {/* Notificaciones de exito */}
        {MensajeNotificacion && (
          <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{MensajeNotificacion}</span>
          </div>
        )}
      </div>

      {/* ============================================================================
          2. NAVEGADOR DE HERRAMIENTAS PRACTICAS
      ============================================================================ */}
      <div className="flex items-center gap-1.5 p-1 bg-white border border-slate-200 rounded-xl shadow-2xs overflow-x-auto">
        <button
          type="button"
          onClick={() => EstablecerSubPestana('Leche')}
          className={`px-3.5 py-2 text-xs font-semibold rounded-lg flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
            SubPestana === 'Leche'
              ? 'bg-[#1b4332] text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Milk className="w-4 h-4" />
          <span>Venta Diaria de Leche</span>
          <span className="px-1.5 py-0.2 bg-white/20 rounded text-[10px] font-mono">{VentasLeche.length}</span>
        </button>

        <button
          type="button"
          onClick={() => EstablecerSubPestana('Libro')}
          className={`px-3.5 py-2 text-xs font-semibold rounded-lg flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
            SubPestana === 'Libro'
              ? 'bg-[#1b4332] text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Receipt className="w-4 h-4" />
          <span>Libro de Ingresos y Egresos</span>
          <span className="px-1.5 py-0.2 bg-white/20 rounded text-[10px] font-mono">{Movimientos.length}</span>
        </button>

        <button
          type="button"
          onClick={() => EstablecerSubPestana('Estimador')}
          className={`px-3.5 py-2 text-xs font-semibold rounded-lg flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
            SubPestana === 'Estimador'
              ? 'bg-[#1b4332] text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Scale className="w-4 h-4" />
          <span>Estimador de Ganado en Pie</span>
        </button>

        <button
          type="button"
          onClick={() => EstablecerSubPestana('Engorde')}
          className={`px-3.5 py-2 text-xs font-semibold rounded-lg flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
            SubPestana === 'Engorde'
              ? 'bg-[#1b4332] text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Calculator className="w-4 h-4" />
          <span>Calculadora de Engorde por Animal</span>
        </button>
      </div>

      {/* ============================================================================
          HERRAMIENTA 1: VENTA DIARIA DE LECHE (LECHERIA DE PEQUEÑA FINCA)
      ============================================================================ */}
      {SubPestana === 'Leche' && (
        <div className="space-y-4">
          {/* Tarjetas resumen de leche */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-4 bg-white rounded-xl border border-slate-300 shadow-2xs">
              <span className="text-xs text-slate-500 font-medium">Litros Totales Registrados</span>
              <div className="text-2xl font-extrabold font-mono text-slate-900 mt-0.5">
                {TotalLitrosLeche.toLocaleString()} L
              </div>
              <span className="text-[11px] text-slate-400">Producción acumulada</span>
            </div>

            <div className="p-4 bg-white rounded-xl border border-slate-300 shadow-2xs">
              <span className="text-xs text-slate-500 font-medium">Ingreso Acumulado por Leche</span>
              <div className="text-2xl font-extrabold font-mono text-emerald-800 mt-0.5">
                {FormatearMoneda(TotalDineroLeche, SimboloMoneda)}
              </div>
              <span className="text-[11px] text-emerald-700">Flujo de efectivo lechero</span>
            </div>

            <div className="p-4 bg-white rounded-xl border border-slate-300 shadow-2xs">
              <span className="text-xs text-slate-500 font-medium">Promedio Diario Entregado</span>
              <div className="text-2xl font-extrabold font-mono text-indigo-900 mt-0.5">
                {PromedioLitrosDiarios} L / día
              </div>
              <span className="text-[11px] text-indigo-700">Rendimiento promedio de ordeño</span>
            </div>
          </div>

          {/* Formulario Rapido de Registro de Leche */}
          {MostrarFormLeche && (
            <form onSubmit={ManejarGuardarVentaLeche} className="p-4 bg-emerald-50/70 border border-emerald-300 rounded-xl space-y-3 shadow-xs">
              <div className="flex items-center justify-between border-b border-emerald-200 pb-2">
                <span className="text-xs font-bold text-emerald-950 uppercase flex items-center gap-1.5">
                  <Milk className="w-4 h-4 text-emerald-700" />
                  <span>Registrar Entrega / Venta de Leche</span>
                </span>
                <span className="text-xs font-mono text-emerald-800 font-bold">
                  Total a cobrar: {FormatearMoneda(Number(LitrosLeche || 0) * Number(PrecioLitroLeche || 0), SimboloMoneda)}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Fecha de Ordeño/Entrega:</label>
                  <input
                    type="date"
                    value={FechaLeche}
                    onChange={(E) => EstablecerFechaLeche(E.target.value)}
                    required
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Litros Vendidos (L):</label>
                  <input
                    type="number"
                    step="0.5"
                    min="1"
                    value={LitrosLeche}
                    onChange={(E) => EstablecerLitrosLeche(E.target.value)}
                    required
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Precio por Litro ({SimboloMoneda}):</label>
                  <input
                    type="number"
                    step="0.25"
                    min="0"
                    value={PrecioLitroLeche}
                    onChange={(E) => EstablecerPrecioLitroLeche(E.target.value)}
                    required
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Comprador / Quesería:</label>
                  <input
                    type="text"
                    value={CompradorLeche}
                    onChange={(E) => EstablecerCompradorLeche(E.target.value)}
                    placeholder="Ej. Lacthosa, Quesera Don Juan"
                    required
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Observaciones (Opcional):</label>
                <input
                  type="text"
                  value={ObservacionLeche}
                  onChange={(E) => EstablecerObservacionLeche(E.target.value)}
                  placeholder="Ej. Ordeño con 14 vacas paridas, excelente grasa..."
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => EstablecerMostrarFormLeche(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold rounded-lg shadow-xs cursor-pointer"
                >
                  Guardar Venta de Leche
                </button>
              </div>
            </form>
          )}

          {/* Tabla de registros de leche */}
          <div className="bg-white rounded-xl border border-slate-300 shadow-xs overflow-hidden">
            <div className="p-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                Historial de Entregas de Leche
              </span>
              <button
                type="button"
                onClick={() => EstablecerMostrarFormLeche(!MostrarFormLeche)}
                className="text-xs font-semibold text-emerald-800 hover:text-emerald-950 flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nueva Entrada</span>
              </button>
            </div>

            {VentasLeche.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-xs">
                No hay entregas de leche registradas aún. Presione "+ Venta de Leche" para anotar su primera entrega.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100/80 text-slate-600 font-semibold uppercase text-[11px] border-b border-slate-200">
                      <th className="py-2.5 px-3">Fecha</th>
                      <th className="py-2.5 px-3 text-right">Litros (L)</th>
                      <th className="py-2.5 px-3 text-right">Precio / L</th>
                      <th className="py-2.5 px-3 text-right">Total a Cobrar</th>
                      <th className="py-2.5 px-3">Comprador</th>
                      <th className="py-2.5 px-3">Notas</th>
                      <th className="py-2.5 px-3 text-right">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {VentasLeche.map((Item, i) => (
                      <tr key={Item.IdLeche || i} className="hover:bg-slate-50 transition-colors">
                        <td className="py-2.5 px-3 font-mono font-medium text-slate-800">{Item.Fecha}</td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">{Item.LitrosVendidos} L</td>
                        <td className="py-2.5 px-3 text-right font-mono text-slate-600">{SimboloMoneda} {Number(Item.PrecioPorLitro).toFixed(2)}</td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-800">
                          {FormatearMoneda(Item.TotalLempiras, SimboloMoneda)}
                        </td>
                        <td className="py-2.5 px-3 font-medium text-slate-700">{Item.Comprador}</td>
                        <td className="py-2.5 px-3 text-slate-500 text-[11px]">{Item.Observaciones || '-'}</td>
                        <td className="py-2.5 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => ManejarEliminarLeche(Item.IdLeche)}
                            className="text-rose-600 hover:text-rose-800 p-1 rounded hover:bg-rose-50 cursor-pointer"
                            title="Descartar apunte"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================================================================
          HERRAMIENTA 2: LIBRO DE INGRESOS Y EGRESOS DE CAMPO
      ============================================================================ */}
      {SubPestana === 'Libro' && (
        <div className="space-y-4">
          {/* Formulario Desplegable para Gasto o Ingreso General */}
          {(MostrarFormGasto || MostrarFormIngreso) && (
            <form onSubmit={ManejarGuardarMovimiento} className="p-4 bg-white border border-slate-300 rounded-xl space-y-3 shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <span className="text-xs font-bold text-slate-900 uppercase flex items-center gap-1.5">
                  {TipoMovimiento === 'Ingreso' ? (
                    <ArrowUpRight className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <ArrowDownRight className="w-4 h-4 text-rose-600" />
                  )}
                  <span>Registrar {TipoMovimiento === 'Ingreso' ? 'Ingreso de Campo' : 'Gasto Operativo'}</span>
                </span>
                <span className="text-xs text-slate-500">
                  {TipoMovimiento === 'Ingreso' ? 'Entrada de dinero' : 'Salida de dinero de la finca'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Tipo de Movimiento:</label>
                  <select
                    value={TipoMovimiento}
                    onChange={(E) => EstablecerTipoMovimiento(E.target.value)}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs bg-slate-50 cursor-pointer"
                  >
                    <option value="Ingreso">Ingreso (Venta, Cobro)</option>
                    <option value="Egreso">Egreso (Gasto, Compra)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Categoría de Campo:</label>
                  <select
                    value={CategoriaMovimiento}
                    onChange={(E) => EstablecerCategoriaMovimiento(E.target.value)}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs bg-slate-50 cursor-pointer"
                  >
                    {TipoMovimiento === 'Egreso' ? (
                      <>
                        <option value="Alimentacion">Alimentación / Sal Mineral / Forraje</option>
                        <option value="Sanidad">Sanidad (Vacunas, Desparasitantes)</option>
                        <option value="ManoDeObra">Jornales y Mano de Obra</option>
                        <option value="Mantenimiento">Mantenimiento de Cercas y Pastos</option>
                        <option value="Combustible">Combustible y Fletes</option>
                        <option value="Otros">Otros Gastos Varios</option>
                      </>
                    ) : (
                      <>
                        <option value="VentaLeche">Venta de Leche</option>
                        <option value="VentaGanado">Venta de Ganado (Novillos, Terneros)</option>
                        <option value="Subproductos">Queso, Mantequilla o Cuero</option>
                        <option value="Servicios">Alquiler de Semental / Pastaje</option>
                        <option value="Otros">Otros Ingresos</option>
                      </>
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Monto ({SimboloMoneda}):</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={MontoMovimiento}
                    onChange={(E) => EstablecerMontoMovimiento(E.target.value)}
                    placeholder="0.00"
                    required
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Fecha:</label>
                  <input
                    type="date"
                    value={FechaMovimiento}
                    onChange={(E) => EstablecerFechaMovimiento(E.target.value)}
                    required
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Descripción del Movimiento:</label>
                  <input
                    type="text"
                    value={DescripcionMovimiento}
                    onChange={(E) => EstablecerDescripcionMovimiento(E.target.value)}
                    placeholder="Ej. Compra de 2 sacos de sal mineral con fósforo..."
                    required
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Referencia o Proveedor (Opcional):</label>
                  <input
                    type="text"
                    value={ReferenciaMovimiento}
                    onChange={(E) => EstablecerReferenciaMovimiento(E.target.value)}
                    placeholder="Ej. Factura #442, Agropecuaria El Ganadero..."
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    EstablecerMostrarFormGasto(false);
                    EstablecerMostrarFormIngreso(false);
                  }}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className={`px-4 py-1.5 text-white text-xs font-bold rounded-lg shadow-xs cursor-pointer ${
                    TipoMovimiento === 'Ingreso' ? 'bg-emerald-700 hover:bg-emerald-600' : 'bg-rose-700 hover:bg-rose-600'
                  }`}
                >
                  Guardar {TipoMovimiento}
                </button>
              </div>
            </form>
          )}

          {/* Tabla de Movimientos del Libro Contable */}
          <div className="bg-white rounded-xl border border-slate-300 shadow-xs overflow-hidden">
            <div className="p-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                Libro de Asientos: Entradas y Salidas
              </span>
              <span className="text-[11px] text-slate-500 font-mono">
                {Movimientos.length} movimiento(s)
              </span>
            </div>

            {Movimientos.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-xs">
                No hay movimientos registrados. Use los botones superiores para asentar ingresos o gastos de la finca.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100/80 text-slate-600 font-semibold uppercase text-[11px] border-b border-slate-200">
                      <th className="py-2.5 px-3">Fecha</th>
                      <th className="py-2.5 px-3">Tipo</th>
                      <th className="py-2.5 px-3">Categoría</th>
                      <th className="py-2.5 px-3">Descripción</th>
                      <th className="py-2.5 px-3">Referencia</th>
                      <th className="py-2.5 px-3 text-right">Monto</th>
                      <th className="py-2.5 px-3 text-right">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {Movimientos.map((M) => {
                      const EsIngreso = M.Tipo === 'Ingreso';
                      return (
                        <tr key={M.IdFinanza} className="hover:bg-slate-50 transition-colors">
                          <td className="py-2.5 px-3 font-mono text-slate-700">{M.Fecha}</td>
                          <td className="py-2.5 px-3">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                EsIngreso ? 'bg-emerald-100 text-emerald-900' : 'bg-rose-100 text-rose-900'
                              }`}
                            >
                              {M.Tipo}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-slate-600 font-medium">{M.Categoria}</td>
                          <td className="py-2.5 px-3 font-semibold text-slate-900">{M.Descripcion}</td>
                          <td className="py-2.5 px-3 text-slate-500 text-[11px] font-mono">{M.Referencia || '-'}</td>
                          <td className={`py-2.5 px-3 text-right font-mono font-bold tabular-nums ${
                            EsIngreso ? 'text-emerald-800' : 'text-rose-800'
                          }`}>
                            {EsIngreso ? '+' : '-'} {FormatearMoneda(M.Monto, SimboloMoneda)}
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <button
                              type="button"
                              onClick={() => ManejarEliminarMovimiento(M.IdFinanza)}
                              className="text-rose-600 hover:text-rose-800 p-1 rounded hover:bg-rose-50 cursor-pointer"
                              title="Eliminar asiento"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================================================================
          HERRAMIENTA 3: ESTIMADOR RAPIDO DE GANADO EN PIE (BASCULA / MANGA)
      ============================================================================ */}
      {SubPestana === 'Estimador' && (
        <div className="bg-white p-5 rounded-xl border border-slate-300 shadow-xs space-y-5">
          <div className="border-b border-slate-200 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide flex items-center gap-2">
                <Scale className="w-4 h-4 text-[#1b4332]" />
                <span>Estimador Rápido de Ganado en Pie (Báscula de Finca)</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Para cerrar tratos con compradores en corral o calcular el valor exacto de un animal antes del pesaje.
              </p>
            </div>
            <span className="text-xs px-2.5 py-1 bg-emerald-50 text-emerald-900 border border-emerald-200 rounded-md font-semibold self-start sm:self-auto">
              Cálculo Inmediato en {SimboloMoneda}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Controles de entrada de datos */}
            <div className="space-y-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wider block border-b border-slate-200 pb-2">
                1. Datos del Animal en Báscula
              </span>

              {/* Selector de animal del hato o entrada manual */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Cargar Animal del Inventario (Opcional):
                </label>
                <select
                  value={BovinoSeleccionadoEstimador}
                  onChange={(E) => EstablecerBovinoSeleccionadoEstimador(E.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded text-xs bg-white cursor-pointer"
                >
                  <option value="">-- Ingresar peso manual --</option>
                  {Bovinos.map(B => (
                    <option key={B.IdArete} value={B.IdArete}>
                      {B.IdArete} - {B.NombreApodo || B.ComposicionRaza?.RazaEspecifica || 'Bovino'} ({B.PesoActualKilogramos} kg)
                    </option>
                  ))}
                </select>
              </div>

              {/* Peso y Unidad */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Peso en Báscula:
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={PesoEntradaEstimador}
                    onChange={(E) => EstablecerPesoEntradaEstimador(Math.max(1, Number(E.target.value) || 0))}
                    className="w-full px-3 py-2 border border-slate-300 rounded text-sm font-mono font-bold bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Unidad de Peso:
                  </label>
                  <div className="flex rounded border border-slate-300 bg-white p-0.5">
                    <button
                      type="button"
                      onClick={() => EstablecerUnidadPesoEstimador('kg')}
                      className={`flex-1 py-1 text-xs font-bold rounded cursor-pointer ${
                        UnidadPesoEstimador === 'kg' ? 'bg-[#1b4332] text-white' : 'text-slate-600'
                      }`}
                    >
                      Kilos (kg)
                    </button>
                    <button
                      type="button"
                      onClick={() => EstablecerUnidadPesoEstimador('lb')}
                      className={`flex-1 py-1 text-xs font-bold rounded cursor-pointer ${
                        UnidadPesoEstimador === 'lb' ? 'bg-[#1b4332] text-white' : 'text-slate-600'
                      }`}
                    >
                      Libras (lb)
                    </button>
                  </div>
                </div>
              </div>

              {/* Precio en Pie pactado */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Precio Pactado en Pie ({SimboloMoneda} por {UnidadPesoEstimador}):
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={PrecioPorUnidadEstimador}
                    onChange={(E) => EstablecerPrecioPorUnidadEstimador(Math.max(0, Number(E.target.value) || 0))}
                    className="w-full px-3 py-2 border border-slate-300 rounded text-sm font-mono font-bold bg-white text-emerald-950"
                  />
                </div>
                <div className="flex gap-1.5 mt-2">
                  <span className="text-[10px] text-slate-500 self-center">Precios de referencia HN:</span>
                  {[42, 45, 48, 52].map(P => (
                    <button
                      key={P}
                      type="button"
                      onClick={() => EstablecerPrecioPorUnidadEstimador(P)}
                      className="text-[10px] px-2 py-0.5 bg-slate-200 hover:bg-slate-300 rounded font-mono font-semibold cursor-pointer"
                    >
                      {SimboloMoneda} {P}
                    </button>
                  ))}
                </div>
              </div>

              {/* Rendimiento en canal estimado */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center justify-between">
                  <span>Rendimiento en Canal Estimado (%):</span>
                  <span className="font-mono text-emerald-800 font-bold">{RendimientoCanalEstimado}%</span>
                </label>
                <input
                  type="range"
                  min="45"
                  max="60"
                  step="1"
                  value={RendimientoCanalEstimado}
                  onChange={(E) => EstablecerRendimientoCanalEstimado(Number(E.target.value))}
                  className="w-full accent-emerald-700 cursor-pointer"
                />
                <span className="text-[10px] text-slate-500 block">Promedio razas de carne/mestizas: 50% a 54%</span>
              </div>
            </div>

            {/* Resultados y Proyección Financiera */}
            <div className="space-y-4">
              <div className="p-5 bg-slate-900 text-white rounded-xl shadow-xs space-y-4">
                <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider block border-b border-slate-800 pb-2">
                  2. Valor Total del Animal
                </span>

                <div>
                  <span className="text-xs text-slate-400 block uppercase tracking-wide">Valor a Cobrar en Báscula</span>
                  <div className="text-3xl font-extrabold font-mono text-emerald-300 mt-1">
                    {FormatearMoneda(CalculosEstimador.ValorTotal, SimboloMoneda)}
                  </div>
                  <span className="text-xs text-slate-400 mt-1 block">
                    Por {CalculosEstimador.PesoKg} kg ({CalculosEstimador.PesoLb} lb) de peso vivo
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-800 text-xs">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase">Carne en Canal Estimada</span>
                    <span className="font-mono font-bold text-base text-white">
                      {CalculosEstimador.KilosCanal} kg ({CalculosEstimador.LibrasCanal} lb)
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase">Precio Equivalente Canal</span>
                    <span className="font-mono font-bold text-base text-emerald-400">
                      {SimboloMoneda} {CalculosEstimador.PrecioCanalPorKg} / kg
                    </span>
                  </div>
                </div>
              </div>

              {/* Tarjeta explicativa para el trato con el carnicero o intermediario */}
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-950 space-y-1.5 leading-relaxed">
                <p className="font-bold flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-emerald-700" />
                  <span>Consejo para el Trato de Manga:</span>
                </p>
                <p>
                  Si el carnicero ofrece comprar al gancho (en canal), un precio inferior a <strong className="font-mono">{SimboloMoneda} {CalculosEstimador.PrecioCanalPorKg}/kg</strong> representaría una pérdida en comparación con venderlo en pie al precio pactado.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================================
          HERRAMIENTA 4: CALCULADORA DE COSTO DE ENGORDE POR ANIMAL
      ============================================================================ */}
      {SubPestana === 'Engorde' && (
        <div className="bg-white p-5 rounded-xl border border-slate-300 shadow-xs space-y-5">
          <div className="border-b border-slate-200 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide flex items-center gap-2">
                <Calculator className="w-4 h-4 text-[#1b4332]" />
                <span>Calculadora de Costo de Engorde y Margen Proyectado</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Simule cuánto cuesta engordar un ternero o novillo para conocer el precio mínimo de venta antes de sacarlo al mercado.
              </p>
            </div>
            <span className="text-xs px-2.5 py-1 bg-indigo-50 text-indigo-900 border border-indigo-200 rounded-md font-semibold self-start sm:self-auto">
              Proyección Zootécnica
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Entradas de Datos del Lote / Animal */}
            <div className="space-y-3.5 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wider block border-b border-slate-200 pb-2">
                1. Parámetros del Ciclo de Engorde
              </span>

              {/* Selector de animal */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Cargar Animal del Hato:
                </label>
                <select
                  value={BovinoSeleccionadoEngorde}
                  onChange={(E) => EstablecerBovinoSeleccionadoEngorde(E.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs bg-white cursor-pointer"
                >
                  <option value="">-- Ingresar datos manualmente --</option>
                  {Bovinos.map(B => (
                    <option key={B.IdArete} value={B.IdArete}>
                      {B.IdArete} - {B.NombreApodo || B.ComposicionRaza?.RazaEspecifica || 'Bovino'} (Peso actual: {B.PesoActualKilogramos} kg)
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Peso Inicial (kg):
                  </label>
                  <input
                    type="number"
                    min="50"
                    step="5"
                    value={PesoInicialEngorde}
                    onChange={(E) => EstablecerPesoInicialEngorde(Math.max(0, Number(E.target.value) || 0))}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs font-mono font-bold bg-white"
                  />
                  <span className="text-[10px] text-slate-500">Destete / Ingreso</span>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Peso Final Deseado (kg):
                  </label>
                  <input
                    type="number"
                    min="100"
                    step="5"
                    value={PesoFinalEngorde}
                    onChange={(E) => EstablecerPesoFinalEngorde(Math.max(0, Number(E.target.value) || 0))}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs font-mono font-bold bg-white"
                  />
                  <span className="text-[10px] text-slate-500">Peso meta a matadero</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Ganancia Diaria (g/día):
                  </label>
                  <input
                    type="number"
                    min="100"
                    step="50"
                    value={GananciaDiariaGramos}
                    onChange={(E) => EstablecerGananciaDiariaGramos(Math.max(100, Number(E.target.value) || 0))}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs font-mono font-bold bg-white"
                  />
                  <span className="text-[10px] text-slate-500">Pasto + sal: 600-850g</span>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Costo Diario Alimento ({SimboloMoneda}):
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={CostoDiarioAlimento}
                    onChange={(E) => EstablecerCostoDiarioAlimento(Math.max(0, Number(E.target.value) || 0))}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs font-mono font-bold bg-white"
                  />
                  <span className="text-[10px] text-slate-500">Forraje + suplementación</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Valor Ternero Inicial ({SimboloMoneda}):
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="500"
                    value={CostoCompraTernero}
                    onChange={(E) => EstablecerCostoCompraTernero(Math.max(0, Number(E.target.value) || 0))}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs font-mono font-bold bg-white"
                  />
                  <span className="text-[10px] text-slate-500">Costo de compra o cría</span>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Sanidad y Vacunas ({SimboloMoneda}):
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="50"
                    value={CostoSanidadTotal}
                    onChange={(E) => EstablecerCostoSanidadTotal(Math.max(0, Number(E.target.value) || 0))}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs font-mono font-bold bg-white"
                  />
                  <span className="text-[10px] text-slate-500">Vitaminas y parásitos</span>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Precio de Venta Esperado ({SimboloMoneda} por kg en pie):
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={PrecioVentaEsperadoPorKg}
                  onChange={(E) => EstablecerPrecioVentaEsperadoPorKg(Math.max(0, Number(E.target.value) || 0))}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs font-mono font-bold bg-white text-emerald-950"
                />
              </div>
            </div>

            {/* Resultados del Modelo Económico de Engorde */}
            <div className="space-y-4">
              <div className="p-5 bg-slate-900 text-white rounded-xl shadow-xs space-y-4">
                <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider block border-b border-slate-800 pb-2">
                  2. Resultados y Ganancia Estimada
                </span>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase">Días en Potrero/Engorde</span>
                    <span className="font-mono font-bold text-xl text-white">
                      {CalculosEngorde.DiasNecesarios} días
                    </span>
                    <span className="text-[10px] text-slate-400 block">{(CalculosEngorde.DiasNecesarios / 30).toFixed(1)} meses aprox.</span>
                  </div>

                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase">Kilos a Ganar</span>
                    <span className="font-mono font-bold text-xl text-emerald-400">
                      +{CalculosEngorde.KilosGanar} kg
                    </span>
                    <span className="text-[10px] text-slate-400 block">De {PesoInicialEngorde} a {PesoFinalEngorde} kg</span>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-800 space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">Costo Total del Engorde (Comida + Sanidad):</span>
                    <span className="font-mono font-bold text-white">
                      {FormatearMoneda(CalculosEngorde.CostoTotalEngorde, SimboloMoneda)}
                    </span>
                  </div>

                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">Inversión Total en el Animal (Ternero + Engorde):</span>
                    <span className="font-mono font-bold text-white">
                      {FormatearMoneda(CalculosEngorde.CostoTotalInvertido, SimboloMoneda)}
                    </span>
                  </div>

                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">Costo por Kilo Ganado:</span>
                    <span className="font-mono font-bold text-emerald-400">
                      {SimboloMoneda} {CalculosEngorde.CostoPorKiloGanado} / kg
                    </span>
                  </div>

                  <div className="flex justify-between text-xs bg-slate-800/80 p-2 rounded border border-slate-700">
                    <span className="text-amber-300 font-semibold">Precio Mínimo de Venta (Equilibrio):</span>
                    <span className="font-mono font-bold text-amber-300">
                      {SimboloMoneda} {CalculosEngorde.PrecioEquilibrioPorKg} / kg
                    </span>
                  </div>
                </div>

                {/* Ganancia Neta Proyectada */}
                <div className="pt-3 border-t border-slate-800">
                  <span className="text-xs text-slate-400 block uppercase">Ganancia Neta Proyectada</span>
                  <div className={`text-2xl font-extrabold font-mono mt-1 ${
                    CalculosEngorde.GananciaNetaProyectada >= 0 ? 'text-emerald-300' : 'text-rose-400'
                  }`}>
                    {FormatearMoneda(CalculosEngorde.GananciaNetaProyectada, SimboloMoneda)}
                  </div>
                  <span className="text-[11px] text-slate-400 mt-0.5 block">
                    Margen de retorno: <strong className="text-white">{CalculosEngorde.MargenGananciaPct}%</strong> sobre la inversión
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
