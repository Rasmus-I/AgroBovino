// AgroBovino - Vista de Composicion de Raza (React en JavaScript)
// Reglas: PascalCase estricto, sin guiones bajos, sin tildes

import React, { useState, useEffect } from 'react';
import { 
  Scale, 
  Search, 
  Eye, 
  Plus, 
  BookOpen, 
  X, 
  Check, 
  Sliders, 
  Sparkles, 
  Dna,
  Save,
  Tag
} from 'lucide-react';
import { RazasPredeterminadas, ObtenerColorRaza } from '../constantes/CatalogoRazas.js';
import { ClienteApiRest } from '../servicios/ClienteApiRest.js';

export function VistaComposicionRaza({ Bovinos = [], AlSeleccionarBovino }) {
  const [FiltroTipo, EstablecerFiltroTipo] = useState('Todos');
  const [BusquedaRaza, EstablecerBusquedaRaza] = useState('');

  // Gestion del catalogo de razas
  const [CatalogoRazas, EstablecerCatalogoRazas] = useState(RazasPredeterminadas);
  const [MostrarModalCatalogo, EstablecerMostrarModalCatalogo] = useState(false);
  const [MostrarFormNuevaRaza, EstablecerMostrarFormNuevaRaza] = useState(false);
  const [NuevaRazaNombre, EstablecerNuevaRazaNombre] = useState('');
  const [NuevaRazaCategoria, EstablecerNuevaRazaCategoria] = useState('Doble Proposito');
  const [NuevaRazaDescripcion, EstablecerNuevaRazaDescripcion] = useState('');
  const [FiltroCategoriaCatalogo, EstablecerFiltroCategoriaCatalogo] = useState('Todos');
  const [BusquedaCatalogo, EstablecerBusquedaCatalogo] = useState('');
  const [MensajeExitoRaza, EstablecerMensajeExitoRaza] = useState('');

  // Cargar catalogo desde servidor/local
  useEffect(() => {
    async function CargarCatalogo() {
      try {
        const Datos = await ClienteApiRest.ListarRazas();
        if (Array.isArray(Datos) && Datos.length > 0) {
          const NombresExistentes = new Set(RazasPredeterminadas.map(R => R.NombreRaza.toLowerCase()));
          const Nuevas = Datos.filter(D => !NombresExistentes.has(D.NombreRaza.toLowerCase()));
          EstablecerCatalogoRazas([...RazasPredeterminadas, ...Nuevas]);
        }
      } catch (Err) {
        console.warn('Error al cargar catalogo:', Err);
      }
    }
    CargarCatalogo();
  }, []);

  const TotalPuros = Bovinos.filter(B => !B.ComposicionRaza?.EsMestizo).length;
  const TotalMestizos = Bovinos.filter(B => B.ComposicionRaza?.EsMestizo).length;

  const ConteoRazas = {};
  Bovinos.forEach(B => {
    if (B.ComposicionRaza?.EsMestizo) {
      ConteoRazas['Mestizos (Cruces)'] = (ConteoRazas['Mestizos (Cruces)'] || 0) + 1;
    } else {
      const Raza = B.ComposicionRaza?.RazaEspecifica || 'Sin clasificar';
      ConteoRazas[Raza] = (ConteoRazas[Raza] || 0) + 1;
    }
  });

  const BovinosFiltrados = Bovinos.filter(B => {
    const EsMestizo = Boolean(B.ComposicionRaza?.EsMestizo);
    if (FiltroTipo === 'Puro' && EsMestizo) return false;
    if (FiltroTipo === 'Mestizo' && !EsMestizo) return false;

    if (BusquedaRaza) {
      const Termino = BusquedaRaza.toLowerCase();
      const RazaTexto = (B.ComposicionRaza?.RazaEspecifica || '').toLowerCase();
      const AreteTexto = B.IdArete.toLowerCase();
      const DesgloseTexto = Object.keys(B.ComposicionRaza?.PorcentajesMestizaje || {}).join(' ').toLowerCase();
      return RazaTexto.includes(Termino) || AreteTexto.includes(Termino) || DesgloseTexto.includes(Termino);
    }
    return true;
  });

  // Guardar nueva raza en catalogo
  const ManejarGuardarRaza = async (e) => {
    e.preventDefault();
    if (!NuevaRazaNombre.trim()) return;

    const NombreLimpio = NuevaRazaNombre.trim();
    const YaExiste = CatalogoRazas.some(R => R.NombreRaza.toLowerCase() === NombreLimpio.toLowerCase());
    if (YaExiste) {
      alert('Esta raza ya existe en el catálogo.');
      return;
    }

    const NuevaRazaObj = {
      NombreRaza: NombreLimpio,
      Categoria: NuevaRazaCategoria,
      Descripcion: NuevaRazaDescripcion.trim() || 'Raza ganadera registrada por el rancho',
      EsPersonalizada: 1,
      Color: ObtenerColorRaza(NombreLimpio, CatalogoRazas.length),
    };

    try {
      await ClienteApiRest.GuardarRaza(NuevaRazaObj);
      EstablecerCatalogoRazas([...CatalogoRazas, NuevaRazaObj]);
      EstablecerMensajeExitoRaza(`¡Raza ${NombreLimpio} añadida con éxito!`);
      EstablecerNuevaRazaNombre('');
      EstablecerNuevaRazaDescripcion('');
      EstablecerMostrarFormNuevaRaza(false);
      setTimeout(() => EstablecerMensajeExitoRaza(''), 4000);
    } catch (Err) {
      alert('Error al guardar raza');
    }
  };

  // Razas filtradas en modal de catalogo
  const RazasCatalogoFiltradas = CatalogoRazas.filter(R => {
    if (FiltroCategoriaCatalogo !== 'Todos' && R.Categoria !== FiltroCategoriaCatalogo) {
      return false;
    }
    if (BusquedaCatalogo) {
      const Termino = BusquedaCatalogo.toLowerCase();
      return R.NombreRaza.toLowerCase().includes(Termino) ||
             (R.Descripcion || '').toLowerCase().includes(Termino) ||
             (R.Categoria || '').toLowerCase().includes(Termino);
    }
    return true;
  });

  return (
    <div className="space-y-4">
      {/* Tarjetas de Resumen de Genetica y Boton de Catalogo */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded border border-slate-200">
        <div>
          <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
            <Dna className="w-4 h-4 text-emerald-700" />
            Monitoreo de Genética y Composición Racial
          </h2>
          <p className="text-xs text-slate-500">
            Control de pureza de sangre, mestizajes con porcentajes sobre 100% y catálogo ampliado de razas
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => EstablecerMostrarModalCatalogo(true)}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
            <span>Catálogo de Razas ({CatalogoRazas.length})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              EstablecerMostrarModalCatalogo(true);
              EstablecerMostrarFormNuevaRaza(true);
            }}
            className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+ Nueva Raza</span>
          </button>
        </div>
      </div>

      {MensajeExitoRaza && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded text-xs font-semibold flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-600" />
          <span>{MensajeExitoRaza}</span>
        </div>
      )}

      {/* Tarjetas de Resumen Numérico */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white p-4 rounded border border-slate-200">
        <div>
          <span className="text-xs text-slate-500 font-medium">Ejemplares Raza Pura</span>
          <div className="text-2xl font-bold font-mono text-emerald-800 tabular-nums">{TotalPuros}</div>
          <span className="text-[11px] text-slate-400">100% Pureza Racial Homogénea</span>
        </div>
        <div>
          <span className="text-xs text-slate-500 font-medium">Ejemplares Mestizos (Cruces)</span>
          <div className="text-2xl font-bold font-mono text-indigo-800 tabular-nums">{TotalMestizos}</div>
          <span className="text-[11px] text-slate-400">Desglose porcentual exacto sobre 100%</span>
        </div>
        <div>
          <span className="text-xs text-slate-500 font-medium">Razas Presentes en el Hato</span>
          <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
            {Object.keys(ConteoRazas).length}
          </div>
          <span className="text-[11px] text-slate-400">De {CatalogoRazas.length} razas registradas en catálogo</span>
        </div>
      </div>

      {/* Grafico de Distribucion de Razas */}
      <div className="bg-white p-4 rounded border border-slate-200 space-y-3">
        <h3 className="text-xs font-bold text-slate-800 uppercase flex items-center gap-1.5 border-b border-slate-100 pb-2">
          <Scale className="w-4 h-4 text-emerald-600" />
          Distribución Racial en el Rancho
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pt-1">
          {Object.entries(ConteoRazas).map(([Raza, Cantidad], Indice) => {
            const Porcentaje = Bovinos.length ? Math.round((Cantidad / Bovinos.length) * 100) : 0;
            const Color = ObtenerColorRaza(Raza, Indice);
            return (
              <div key={Raza} className="p-3 bg-slate-50 rounded border border-slate-200">
                <div className="flex justify-between items-center text-xs mb-1">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: Color }} />
                    <span className="font-semibold text-slate-800">{Raza}</span>
                  </div>
                  <span className="font-mono text-slate-900 font-bold tabular-nums">
                    {Cantidad} ({Porcentaje}%)
                  </span>
                </div>
                <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${Porcentaje}%`, backgroundColor: Color }}
                  ></div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Filtros y Listado Detallado de Composicion Racial */}
      <div className="bg-white rounded border border-slate-200 overflow-hidden">
        <div className="p-3 border-b border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={BusquedaRaza}
              onChange={e => EstablecerBusquedaRaza(e.target.value)}
              placeholder="Filtrar por raza o arete..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-emerald-600"
            />
          </div>

          <div className="flex items-center gap-1 text-xs">
            <span className="text-slate-600 font-medium mr-1">Tipo de Linaje:</span>
            <button
              onClick={() => EstablecerFiltroTipo('Todos')}
              className={`px-3 py-1 rounded text-xs cursor-pointer font-medium ${
                FiltroTipo === 'Todos' ? 'bg-slate-800 text-white' : 'bg-white border border-slate-300 text-slate-700'
              }`}
            >
              Todos
            </button>
            <button
              onClick={() => EstablecerFiltroTipo('Puro')}
              className={`px-3 py-1 rounded text-xs cursor-pointer font-medium ${
                FiltroTipo === 'Puro' ? 'bg-emerald-700 text-white' : 'bg-white border border-slate-300 text-slate-700'
              }`}
            >
              Puro ({TotalPuros})
            </button>
            <button
              onClick={() => EstablecerFiltroTipo('Mestizo')}
              className={`px-3 py-1 rounded text-xs cursor-pointer font-medium ${
                FiltroTipo === 'Mestizo' ? 'bg-indigo-700 text-white' : 'bg-white border border-slate-300 text-slate-700'
              }`}
            >
              Mestizo ({TotalMestizos})
            </button>
          </div>
        </div>

        <div className="overflow-x-auto w-full">
          <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-100 text-slate-600 border-b border-slate-200 uppercase text-[11px] font-semibold">
              <th className="py-2.5 px-3">Arete</th>
              <th className="py-2.5 px-3">Clasificación</th>
              <th className="py-2.5 px-3">Raza Principal</th>
              <th className="py-2.5 px-3 w-1/3">Composición Genómica (100% del Espacio)</th>
              <th className="py-2.5 px-3 text-right">Acción</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {BovinosFiltrados.map((Bovino, Indice) => {
              const EsMestizo = Boolean(Bovino.ComposicionRaza?.EsMestizo);
              const Desglose = Bovino.ComposicionRaza?.PorcentajesMestizaje || {};

              return (
                <tr 
                  key={Bovino.IdArete} 
                  style={{ backgroundColor: Indice % 2 === 0 ? '#FFFFFF' : '#b3e5fc' }}
                  className="hover:opacity-95 transition-opacity"
                >
                  <td className="py-2.5 px-3 font-mono font-bold text-slate-900 tabular-nums">
                    {Bovino.IdArete}
                  </td>
                  <td className="py-2.5 px-3">
                    <span
                      className={`font-semibold ${
                        EsMestizo ? 'text-indigo-700' : 'text-emerald-700'
                      }`}
                    >
                      {EsMestizo ? 'Mestizo (Cruce)' : 'Raza Pura'}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 font-medium text-slate-800">
                    {EsMestizo ? 'Mezcla Multiraza' : Bovino.ComposicionRaza?.RazaEspecifica}
                  </td>
                  <td className="py-2.5 px-3">
                    {/* Barra Visual que Ocupa el Mismo Espacio para Todos los Bovinos */}
                    <div className="space-y-1">
                      <div className="w-full h-3 bg-slate-200 rounded-sm overflow-hidden flex border border-slate-300">
                        {EsMestizo ? (
                          Object.entries(Desglose).map(([Raza, Pje], Idx) => (
                            <div
                              key={Raza}
                              style={{
                                width: `${Math.min(100, Number(Pje))}%`,
                                backgroundColor: ObtenerColorRaza(Raza, Idx),
                              }}
                              className="h-full transition-all"
                              title={`${Raza}: ${Pje}%`}
                            />
                          ))
                        ) : (
                          <div
                            style={{
                              width: '100%',
                              backgroundColor: ObtenerColorRaza(Bovino.ComposicionRaza?.RazaEspecifica || 'Angus', 0),
                            }}
                            className="h-full"
                            title={`100% ${Bovino.ComposicionRaza?.RazaEspecifica || 'Angus'}`}
                          />
                        )}
                      </div>

                      {/* Desglose de Etiquetas con Porcentajes */}
                      <div className="flex flex-wrap gap-1.5 text-[10px] font-mono">
                        {EsMestizo ? (
                          Object.entries(Desglose).map(([Raza, Pje], Idx) => (
                            <span
                              key={Raza}
                              className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded border border-slate-200 bg-white text-slate-700 tabular-nums"
                            >
                              <span
                                className="w-1.5 h-1.5 rounded-full"
                                style={{ backgroundColor: ObtenerColorRaza(Raza, Idx) }}
                              />
                              <span className="font-sans font-medium">{Raza}</span> {Pje}%
                            </span>
                          ))
                        ) : (
                          <span className="text-slate-500 font-mono">
                            100% {Bovino.ComposicionRaza?.RazaEspecifica}
                          </span>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <button
                      onClick={() => AlSeleccionarBovino(Bovino)}
                      className="p-1.5 text-slate-600 hover:text-emerald-800 hover:bg-slate-100 rounded cursor-pointer transition-colors"
                      title="Ver y ajustar expediente del bovino"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        </div>
      </div>

      {/* ================= MODAL DE CATALOGO COMPLETO DE RAZAS ================= */}
      {MostrarModalCatalogo && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg border border-slate-300 shadow-2xl max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden text-xs">
            {/* Cabecera */}
            <div className="flex items-center justify-between px-5 py-3.5 bg-slate-900 text-white shrink-0">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-emerald-400" />
                <h3 className="font-bold text-xs uppercase tracking-wider">
                  Catálogo Ganadero de Razas Bovinas
                </h3>
              </div>
              <button
                type="button"
                onClick={() => EstablecerMostrarModalCatalogo(false)}
                className="text-slate-400 hover:text-white p-1 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Barra de Filtros del Catalogo */}
            <div className="p-3 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row gap-2 items-center justify-between shrink-0">
              <div className="relative w-full sm:w-60">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={BusquedaCatalogo}
                  onChange={e => EstablecerBusquedaCatalogo(e.target.value)}
                  placeholder="Buscar en catálogo..."
                  className="w-full pl-8 pr-2.5 py-1 text-xs bg-white border border-slate-300 rounded focus:ring-1 focus:ring-emerald-600"
                />
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
                <select
                  value={FiltroCategoriaCatalogo}
                  onChange={e => EstablecerFiltroCategoriaCatalogo(e.target.value)}
                  className="p-1 border border-slate-300 rounded bg-white text-xs"
                >
                  <option value="Todos">Todas las Aptitudes</option>
                  <option value="Carne">Producción de Carne</option>
                  <option value="Leche">Producción de Leche</option>
                  <option value="Doble Proposito">Doble Propósito</option>
                  <option value="Cebu Tropical">Cebú / Trópico</option>
                  <option value="Sintetica Carne">Sintéticas</option>
                </select>

                <button
                  type="button"
                  onClick={() => EstablecerMostrarFormNuevaRaza(!MostrarFormNuevaRaza)}
                  className="px-2.5 py-1 bg-emerald-700 hover:bg-emerald-800 text-white rounded font-semibold flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Añadir Raza</span>
                </button>
              </div>
            </div>

            {/* Formulario Desplegable para Agregar Nueva Raza */}
            {MostrarFormNuevaRaza && (
              <form onSubmit={ManejarGuardarRaza} className="p-4 bg-emerald-50/50 border-b border-emerald-200 space-y-2 shrink-0">
                <h4 className="font-bold text-emerald-900 text-xs flex items-center gap-1.5">
                  <Plus className="w-3.5 h-3.5 text-emerald-700" />
                  Registrar Nueva Raza en el Sistema
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Nombre de la Raza *</label>
                    <input
                      type="text"
                      required
                      value={NuevaRazaNombre}
                      onChange={e => EstablecerNuevaRazaNombre(e.target.value)}
                      placeholder="Ej. Blanco Orejinegro"
                      className="w-full p-1.5 border border-slate-300 rounded bg-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Aptitud Productiva</label>
                    <select
                      value={NuevaRazaCategoria}
                      onChange={e => EstablecerNuevaRazaCategoria(e.target.value)}
                      className="w-full p-1.5 border border-slate-300 rounded bg-white text-xs"
                    >
                      <option value="Carne">Carne</option>
                      <option value="Leche">Leche</option>
                      <option value="Doble Proposito">Doble Propósito</option>
                      <option value="Cebu Tropical">Cebú Tropical</option>
                      <option value="Sintetica">Sintética Compuesta</option>
                      <option value="Criollo Autoctono">Criollo Autóctono</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Descripción Breve</label>
                    <input
                      type="text"
                      value={NuevaRazaDescripcion}
                      onChange={e => EstablecerNuevaRazaDescripcion(e.target.value)}
                      placeholder="Rasgos o características"
                      className="w-full p-1.5 border border-slate-300 rounded bg-white text-xs"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => EstablecerMostrarFormNuevaRaza(false)}
                    className="px-2.5 py-1 text-slate-600 hover:text-slate-800"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-1 bg-emerald-700 hover:bg-emerald-800 text-white rounded font-semibold flex items-center gap-1 shadow-2xs"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Guardar Raza</span>
                  </button>
                </div>
              </form>
            )}

            {/* Listado de Razas en Catalogo */}
            <div className="flex-1 overflow-y-auto p-4 divide-y divide-slate-100">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {RazasCatalogoFiltradas.map((Raza, Idx) => {
                  const Color = ObtenerColorRaza(Raza.NombreRaza, Idx);
                  const BovinosDeEstaRaza = Bovinos.filter(B => {
                    if (B.ComposicionRaza?.EsMestizo) {
                      return Boolean(B.ComposicionRaza?.PorcentajesMestizaje?.[Raza.NombreRaza]);
                    }
                    return B.ComposicionRaza?.RazaEspecifica === Raza.NombreRaza;
                  }).length;

                  return (
                    <div
                      key={Raza.NombreRaza}
                      className="p-3 bg-slate-50 hover:bg-slate-100/80 rounded border border-slate-200 transition-colors flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-2">
                            <span className="w-3 h-3 rounded-full" style={{ backgroundColor: Color }} />
                            <span className="font-bold text-slate-900 text-xs">{Raza.NombreRaza}</span>
                          </div>
                          <span className="px-1.5 py-0.5 bg-white border border-slate-200 rounded text-[10px] font-medium text-slate-600">
                            {Raza.Categoria || 'Bovino'}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 leading-relaxed">
                          {Raza.Descripcion || 'Sin descripción disponible'}
                        </p>
                      </div>

                      <div className="mt-2 pt-2 border-t border-slate-200/60 flex items-center justify-between text-[10px] text-slate-400">
                        <span>Presencia en Hato:</span>
                        <span className="font-mono font-bold text-slate-700">
                          {BovinosDeEstaRaza} {BovinosDeEstaRaza === 1 ? 'ejemplar' : 'ejemplares'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Pie del modal */}
            <div className="px-5 py-3 bg-slate-100 border-t border-slate-200 flex justify-between items-center shrink-0">
              <span className="text-[11px] text-slate-500 font-mono">
                {RazasCatalogoFiltradas.length} razas mostradas de {CatalogoRazas.length} totales
              </span>
              <button
                type="button"
                onClick={() => EstablecerMostrarModalCatalogo(false)}
                className="px-4 py-1.5 bg-slate-800 text-white rounded font-medium hover:bg-slate-900"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
