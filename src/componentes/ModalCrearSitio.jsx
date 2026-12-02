// AgroBovino - Modal de Creacion de Sitio u Organizacion Ganadera
// Reglas de Codificacion NASA: PascalCase estricto, sin guiones bajos, sin tildes, espanol tecnico

import React, { useState } from 'react';
import { Building, MapPin, Maximize2, Tag, X, Check, AlertCircle } from 'lucide-react';
import { ClienteApiRest } from '../servicios/ClienteApiRest.js';

export function ModalCrearSitio({ AlCerrar, AlSitioCreado, Obligatorio = false }) {
  const [NombreSitio, EstablecerNombreSitio] = useState('');
  const [IdSitio, EstablecerIdSitio] = useState('');
  const [UbicacionGeografica, EstablecerUbicacionGeografica] = useState('');
  const [SuperficieHectareas, EstablecerSuperficieHectareas] = useState('');
  const [ErrorMensaje, EstablecerErrorMensaje] = useState('');
  const [Guardando, EstablecerGuardando] = useState(false);

  const ManejarGuardar = async (Evento) => {
    Evento.preventDefault();
    EstablecerErrorMensaje('');

    if (!NombreSitio.trim()) {
      EstablecerErrorMensaje('El nombre de la organizacion o sitio es obligatorio');
      return;
    }

    EstablecerGuardando(true);

    try {
      const CodigoFinal = IdSitio.trim() ? IdSitio.trim().toUpperCase() : `SITIO-${Date.now().toString(36).toUpperCase()}`;
      const Respuesta = await ClienteApiRest.CrearSitio({
        IdSitio: CodigoFinal,
        NombreSitio: NombreSitio.trim(),
        UbicacionGeografica: UbicacionGeografica.trim(),
        SuperficieHectareas: Number(SuperficieHectareas) || 0,
      });

      AlSitioCreado(Respuesta.Sitio || {
        IdSitio: CodigoFinal,
        NombreSitio: NombreSitio.trim(),
      });
    } catch (ErrorCrear) {
      EstablecerErrorMensaje(ErrorCrear.message || 'Error al registrar el sitio');
    } finally {
      EstablecerGuardando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white border border-slate-200 w-full max-w-lg shadow-2xl rounded-2xl sm:rounded-xl overflow-hidden max-h-[94dvh] overflow-y-auto">
        {/* Cabecera del Modal */}
        <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <Building className="w-4 h-4 text-emerald-400" />
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider">
                {Obligatorio ? 'Creacion Obligatoria de Primer Sitio' : 'Nueva Organizacion o Granja (Sitio)'}
              </h2>
              <p className="text-[10px] text-slate-400">
                Gestion de inventario y trazabilidad ganadera
              </p>
            </div>
          </div>
          {!Obligatorio && (
            <button
              type="button"
              onClick={AlCerrar}
              className="text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Contenido del Formulario */}
        <form onSubmit={ManejarGuardar} className="p-5 space-y-4">
          {Obligatorio && (
            <div className="p-3 bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                No se detectaron sitios ni fincas registradas en la base de datos. Para comenzar a operar, debe dar de alta la primera organizacion o granja matriz.
              </span>
            </div>
          )}

          {ErrorMensaje && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{ErrorMensaje}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nombre de la Organizacion, Finca o Granja *
            </label>
            <div className="relative">
              <Building className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                required
                value={NombreSitio}
                onChange={(E) => EstablecerNombreSitio(E.target.value)}
                placeholder="Ej. Rancho Santa Fe - Modulo Norte"
                className="w-full pl-9 pr-3 py-2 border border-slate-300 text-xs focus:outline-none focus:border-emerald-600 bg-slate-50 focus:bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Codigo / Identificador de Sitio (Opcional)
              </label>
              <div className="relative">
                <Tag className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={IdSitio}
                  onChange={(E) => EstablecerIdSitio(E.target.value.toUpperCase())}
                  placeholder="Ej. SITIO-03"
                  className="w-full pl-9 pr-3 py-2 border border-slate-300 text-xs focus:outline-none focus:border-emerald-600 font-mono bg-slate-50 focus:bg-white"
                />
              </div>
              <p className="text-[10px] text-slate-400 mt-1">Si se omite, se generara automaticamente.</p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Superficie Total (Hectareas)
              </label>
              <div className="relative">
                <Maximize2 className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={SuperficieHectareas}
                  onChange={(E) => EstablecerSuperficieHectareas(E.target.value)}
                  placeholder="Ej. 150.5"
                  className="w-full pl-9 pr-3 py-2 border border-slate-300 text-xs focus:outline-none focus:border-emerald-600 bg-slate-50 focus:bg-white"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Ubicacion Geografica / Domicilio Operativo
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={UbicacionGeografica}
                onChange={(E) => EstablecerUbicacionGeografica(E.target.value)}
                placeholder="Ej. Sector El Porvenir, Carretera Km 14, Municipio Centro"
                className="w-full pl-9 pr-3 py-2 border border-slate-300 text-xs focus:outline-none focus:border-emerald-600 bg-slate-50 focus:bg-white"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
            {!Obligatorio && (
              <button
                type="button"
                onClick={AlCerrar}
                className="px-4 py-2 border border-slate-300 text-slate-700 text-xs font-medium hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Cancelar
              </button>
            )}
            <button
              type="submit"
              disabled={Guardando}
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Check className="w-3.5 h-3.5" />
              {Guardando ? 'Registrando...' : 'Registrar Sitio y Habilitar Inventario'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
