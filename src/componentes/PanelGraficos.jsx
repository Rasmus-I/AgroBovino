// AgroBovino - Panel de Graficos y Representacion Estadistica (React en JavaScript)
// Reglas: PascalCase estricto, sin guiones bajos, sin tildes, requerimiento explicito pagina 2 del PDF

import React from 'react';
import { BarChart3, PieChart, Users, DollarSign } from 'lucide-react';
import { ObtenerColorRaza } from '../constantes/CatalogoRazas.js';

export function PanelGraficos({ Bovinos = [], Alimentos = [] }) {
  const TotalBovinos = Bovinos.length;

  // Calculos de Distribucion de Sexo
  const Machos = Bovinos.filter(B => B.DatosBiologicos?.Sexo === 'Macho').length;
  const Hembras = Bovinos.filter(B => B.DatosBiologicos?.Sexo === 'Hembra').length;
  const Desconocido = TotalBovinos - (Machos + Hembras);

  const PorcentajeMachos = TotalBovinos ? Math.round((Machos / TotalBovinos) * 100) : 0;
  const PorcentajeHembras = TotalBovinos ? Math.round((Hembras / TotalBovinos) * 100) : 0;

  // Calculos de Distribucion de Razas
  const ConteoRazas = {};
  Bovinos.forEach(B => {
    const NombreRaza = B.ComposicionRaza?.EsMestizo
      ? 'Mestizo (Cruce)'
      : B.ComposicionRaza?.RazaEspecifica || 'Desconocida';
    ConteoRazas[NombreRaza] = (ConteoRazas[NombreRaza] || 0) + 1;
  });

  // Calculos de Etapas Etarias
  const ConteoEtapas = {};
  Bovinos.forEach(B => {
    const Etapa = B.DatosBiologicos?.EtapaEtaria || 'Sin Etapa';
    ConteoEtapas[Etapa] = (ConteoEtapas[Etapa] || 0) + 1;
  });

  // Salud y Reproduccion
  const Vivos = Bovinos.filter(B => B.EstadoSalud?.CondicionActual === 'Vivo').length;
  const Enfermos = Bovinos.filter(B => B.EstadoSalud?.CondicionMedica === 'Enfermo').length;
  const Gestantes = Bovinos.filter(
    B => B.EstadoSalud?.EstadoReproductivo?.EstadoReproductivo === 'Embarazo'
  ).length;

  // Costos por Insumo
  const CostoTotalAlimentacion = Alimentos.reduce(
    (Acc, Item) => Acc + Item.RacionDiariaKilogramos * Item.CostoPorKilogramo,
    0
  );

  return (
    <div className="space-y-4">
      {/* Indicadores Clave en la Cabecera */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white p-4 rounded border border-slate-200">
        <div>
          <span className="text-xs text-slate-500">Poblacion Total</span>
          <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums">{TotalBovinos}</div>
          <span className="text-[11px] text-slate-400">{TotalBovinos > 0 ? '100% Censado' : 'Sin datos'}</span>
        </div>
        <div>
          <span className="text-xs text-slate-500">Tasa de Supervivencia</span>
          <div className="text-2xl font-bold font-mono text-emerald-700 tabular-nums">
            {TotalBovinos > 0 ? `${Math.round((Vivos / TotalBovinos) * 100)}%` : '0%'}
          </div>
          <span className="text-[11px] text-slate-400">{Vivos} Ejemplares Vivos</span>
        </div>
        <div>
          <span className="text-xs text-slate-500">Incidencia de Enfermedad</span>
          <div className="text-2xl font-bold font-mono text-amber-700 tabular-nums">
            {TotalBovinos > 0 ? `${Math.round((Enfermos / TotalBovinos) * 100)}%` : '0%'}
          </div>
          <span className="text-[11px] text-slate-400">{Enfermos} en Cuarentena/Tratamiento</span>
        </div>
        <div>
          <span className="text-xs text-slate-500">Hembras Gestantes</span>
          <div className="text-2xl font-bold font-mono text-indigo-700 tabular-nums">
            {Gestantes}
          </div>
          <span className="text-[11px] text-slate-400">Proyeccion de Paricion</span>
        </div>
      </div>

      {/* Grilla de Graficos Visuales */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Grafico 1: Distribucion por Sexo */}
        <div className="bg-white p-4 rounded border border-slate-200 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h3 className="text-xs font-bold text-slate-800 uppercase flex items-center gap-1.5">
              <PieChart className="w-4 h-4 text-emerald-600" />
              Distribucion del Hato por Sexo
            </h3>
            <span className="text-[11px] font-mono text-slate-400 tabular-nums">N = {TotalBovinos}</span>
          </div>

          {TotalBovinos > 0 ? (
            <div className="space-y-2 pt-2">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-700 font-medium">Hembras ({Hembras})</span>
                  <span className="font-mono text-slate-900 font-semibold tabular-nums">{PorcentajeHembras}%</span>
                </div>
                <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden">
                  <div
                    className="bg-indigo-600 h-full rounded-full transition-all duration-300"
                    style={{ width: `${PorcentajeHembras}%` }}
                  ></div>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-700 font-medium">Machos ({Machos})</span>
                  <span className="font-mono text-slate-900 font-semibold tabular-nums">{PorcentajeMachos}%</span>
                </div>
                <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden">
                  <div
                    className="bg-emerald-600 h-full rounded-full transition-all duration-300"
                    style={{ width: `${PorcentajeMachos}%` }}
                  ></div>
                </div>
              </div>

              {Desconocido > 0 && (
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-700 font-medium">Desconocido ({Desconocido})</span>
                    <span className="font-mono text-slate-900 font-semibold tabular-nums">
                      {Math.round((Desconocido / TotalBovinos) * 100)}%
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden">
                    <div
                      className="bg-slate-400 h-full rounded-full transition-all duration-300"
                      style={{ width: `${Math.round((Desconocido / TotalBovinos) * 100)}%` }}
                    ></div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-slate-400 py-6 text-center">Sin ejemplares censados en este sitio.</p>
          )}
        </div>

        {/* Grafico 2: Composicion Racial */}
        <div className="bg-white p-4 rounded border border-slate-200 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h3 className="text-xs font-bold text-slate-800 uppercase flex items-center gap-1.5">
              <BarChart3 className="w-4 h-4 text-emerald-600" />
              Composicion por Razas y Mestizajes
            </h3>
            <span className="text-[11px] font-mono text-slate-400">Genetica Bovina</span>
          </div>

          {Object.entries(ConteoRazas).length > 0 ? (
            <div className="space-y-2 pt-2">
              {Object.entries(ConteoRazas).map(([Raza, Cantidad], Indice) => {
                const Porcentaje = TotalBovinos ? Math.round((Cantidad / TotalBovinos) * 100) : 0;
                const Color = ObtenerColorRaza(Raza, Indice);
                return (
                  <div key={Raza}>
                    <div className="flex justify-between text-xs mb-1">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: Color }} />
                        <span className="text-slate-700 font-medium">{Raza}</span>
                      </div>
                      <span className="font-mono text-slate-900 font-semibold tabular-nums">
                        {Cantidad} ({Porcentaje}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${Porcentaje}%`, backgroundColor: Color }}
                      ></div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-slate-400 py-6 text-center">Sin razas registradas en este sitio.</p>
          )}
        </div>

        {/* Grafico 3: Piramide y Etapas Etarias */}
        <div className="bg-white p-4 rounded border border-slate-200 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h3 className="text-xs font-bold text-slate-800 uppercase flex items-center gap-1.5">
              <Users className="w-4 h-4 text-emerald-600" />
              Etapas Etarias y Madurez del Hato
            </h3>
            <span className="text-[11px] font-mono text-slate-400">Ciclo Productivo</span>
          </div>

          {Object.entries(ConteoEtapas).length > 0 ? (
            <div className="space-y-2 pt-2">
              {Object.entries(ConteoEtapas).map(([Etapa, Cantidad]) => {
                const Porcentaje = TotalBovinos ? Math.round((Cantidad / TotalBovinos) * 100) : 0;
                return (
                  <div key={Etapa}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-700 font-medium">{Etapa}</span>
                      <span className="font-mono text-slate-900 font-semibold tabular-nums">
                        {Cantidad} animales ({Porcentaje}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                      <div
                        className="bg-amber-600 h-full rounded-full transition-all duration-300"
                        style={{ width: `${Porcentaje}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-slate-400 py-6 text-center">Sin etapas etarias registradas.</p>
          )}
        </div>

        {/* Grafico 4: Costos de Alimentacion Diaria por Insumo */}
        <div className="bg-white p-4 rounded border border-slate-200 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h3 className="text-xs font-bold text-slate-800 uppercase flex items-center gap-1.5">
              <DollarSign className="w-4 h-4 text-emerald-600" />
              Gasto Diario en Alimentacion (${CostoTotalAlimentacion.toFixed(2)}/dia)
            </h3>
            <span className="text-[11px] font-mono text-slate-400">Feeding Logs</span>
          </div>

          {Alimentos.length > 0 ? (
            <div className="space-y-2 pt-2">
              {Alimentos.map(Item => {
                const CostoDiario = Item.RacionDiariaKilogramos * Item.CostoPorKilogramo;
                const Proporcion = CostoTotalAlimentacion
                  ? Math.round((CostoDiario / CostoTotalAlimentacion) * 100)
                  : 0;

                return (
                  <div key={Item.IdAlimento}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-700 font-medium">
                        {Item.NombreInsumo} ({Item.TipoCategoria})
                      </span>
                      <span className="font-mono text-emerald-800 font-bold tabular-nums">
                        ${CostoDiario.toFixed(2)} ({Proporcion}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                      <div
                        className="bg-indigo-600 h-full rounded-full transition-all duration-300"
                        style={{ width: `${Proporcion}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-slate-400 py-6 text-center">Sin insumos de alimentación registrados en este sitio.</p>
          )}
        </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
