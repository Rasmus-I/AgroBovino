// AgroBovino - Catalogo Estandar de Razas Bovinas y Utilidades de Genetica
// Reglas: PascalCase estricto, sin guiones bajos, sin tildes

export const RazasPredeterminadas = [
  { NombreRaza: 'Angus', Categoria: 'Carne', Descripcion: 'Excelente marmoleo, precocidad y fertilidad sin cuernos.', Color: '#1e293b' },
  { NombreRaza: 'Brahman', Categoria: 'Cebu Tropical', Descripcion: 'Gran resistencia al calor, parasitos y condiciones rusticas.', Color: '#b45309' },
  { NombreRaza: 'Hereford', Categoria: 'Carne', Descripcion: 'Docilidad, gran conversion alimenticia y adaptabilidad climatica.', Color: '#b91c1c' },
  { NombreRaza: 'Holstein', Categoria: 'Leche', Descripcion: 'Raza lechera lider a nivel mundial en volumen de produccion.', Color: '#0f766e' },
  { NombreRaza: 'Simmental', Categoria: 'Doble Proposito', Descripcion: 'Alto rendimiento tanto en produccion lactea como en carne magra.', Color: '#c2410c' },
  { NombreRaza: 'Charolais', Categoria: 'Carne', Descripcion: 'Gran musculatura, rápido crecimiento y excelente rendimiento en canal.', Color: '#d97706' },
  { NombreRaza: 'Gyr', Categoria: 'Cebu Lechero', Descripcion: 'Cebuino de alta produccion lechera adaptado al tropico calido.', Color: '#4338ca' },
  { NombreRaza: 'Nelore', Categoria: 'Cebu Carne', Descripcion: 'Extrema rusticidad, longevidad y eficiencia en pasturas pobres.', Color: '#475569' },
  { NombreRaza: 'Criollo', Categoria: 'Doble Proposito', Descripcion: 'Patrimonio genetico rustico, adaptado a cualquier terreno y clima.', Color: '#047857' },
  { NombreRaza: 'Brangus', Categoria: 'Sintetica Carne', Descripcion: 'Cruce estabilizado (3/8 Brahman + 5/8 Angus) de alta calidad.', Color: '#334155' },
  { NombreRaza: 'Braford', Categoria: 'Sintetica Carne', Descripcion: 'Cruce estabilizado (3/8 Brahman + 5/8 Hereford) de gran fertilidad.', Color: '#991b1b' },
  { NombreRaza: 'Senepol', Categoria: 'Carne Tropical', Descripcion: 'Bos taurus de pelo corto (gen slick), manso y muy tierno.', Color: '#a16207' },
  { NombreRaza: 'Jersey', Categoria: 'Leche Especializada', Descripcion: 'Alta concentracion de grasa y proteina butiromica en leche.', Color: '#ca8a04' },
  { NombreRaza: 'Pardo Suizo', Categoria: 'Doble Proposito', Descripcion: 'Optima relacion solida en leche y buena conformacion corporal.', Color: '#78350f' },
  { NombreRaza: 'Limousin', Categoria: 'Carne', Descripcion: 'Carne magra de muy bajo contenido de grasa y excelente rendimiento.', Color: '#ea580c' },
  { NombreRaza: 'Wagyu', Categoria: 'Carne Gourmet', Descripcion: 'Insuperable infiltracion de grasa intramuscular (Kobe/marmoleo).', Color: '#881337' },
  { NombreRaza: 'Girolando', Categoria: 'Sintetica Leche', Descripcion: 'Sintetica lechera tropical (5/8 Holstein + 3/8 Gyr).', Color: '#2563eb' },
  { NombreRaza: 'Beefmaster', Categoria: 'Compuesta Carne', Descripcion: 'Creada bajo 6 principios: peso, conformacion, fertilidad, docilidad, rustico, leche.', Color: '#7c2d12' },
  { NombreRaza: 'Santa Gertrudis', Categoria: 'Compuesta Carne', Descripcion: '5/8 Shorthorn + 3/8 Brahman, resistente y adaptable a sequias.', Color: '#9f1239' },
  { NombreRaza: 'Sardo Negro', Categoria: 'Cebu Doble Proposito', Descripcion: 'Cebu mexicano blanco con manchas negras, rústico y lechero.', Color: '#374151' },
  { NombreRaza: 'Guzera', Categoria: 'Cebu Doble Proposito', Descripcion: 'Raza milenaria de imponente cornamenta, doble aptitud y rusticidad.', Color: '#4b5563' },
  { NombreRaza: 'Blanco Orejinegro', Categoria: 'Criollo Autoctono', Descripcion: 'Criollo colombiano tolerante a ectoparasitos y forrajes toscos.', Color: '#15803d' },
  { NombreRaza: 'Normando', Categoria: 'Doble Proposito', Descripcion: 'Francia: Leche con caseina kappa BB ideal para quesos finos y buena carne.', Color: '#0d9488' },
  { NombreRaza: 'Montbeliarde', Categoria: 'Doble Proposito', Descripcion: 'Alta fertilidad, salud de ubre y conversion forrajera excelente.', Color: '#e11d48' },
  { NombreRaza: 'Romosinuano', Categoria: 'Criollo Carne', Descripcion: 'Criollo topo de excelente calidad de carne en pasturas tropicales.', Color: '#059669' },
  { NombreRaza: 'Azul Belga', Categoria: 'Carne Doble Musculo', Descripcion: 'Hipertrofia muscular natural, rendimiento en canal superior al 70%.', Color: '#1d4ed8' },
];

export const ColoresPaletaAuxiliar = [
  '#059669', '#6366f1', '#f59e0b', '#ec4899', '#06b6d4', 
  '#8b5cf6', '#10b981', '#f97316', '#3b82f6', '#14b8a6', 
  '#84cc16', '#a855f7', '#0284c7', '#d946ef', '#64748b'
];

export function ObtenerColorRaza(NombreRaza, Indice = 0) {
  const Encontrada = RazasPredeterminadas.find(R => R.NombreRaza.toLowerCase() === (NombreRaza || '').toLowerCase());
  if (Encontrada?.Color) return Encontrada.Color;
  return ColoresPaletaAuxiliar[Indice % ColoresPaletaAuxiliar.length];
}
