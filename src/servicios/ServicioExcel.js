// AgroBovino - Servicio de Exportacion e Importacion de Archivos Microsoft Excel (.xlsx)
// Reglas de Codificacion NASA: PascalCase estricto, sin guiones bajos, sin tildes, espanol tecnico

import * as XLSX from 'xlsx';

export const ServicioExcel = {
  /**
   * Exporta el censo bovino, historial de pesos y metricas clave a un archivo Excel (.xlsx) multilibro
   */
  ExportarDatosExcel({
    Bovinos = [],
    HistorialPesos = [],
    NombreSitio = 'Hato Consolidado',
    Metricas = {}
  }) {
    try {
      const Libro = XLSX.utils.book_new();

      // 1. Hoja Censo Bovino Completo
      const FilasCenso = Bovinos.map(B => ({
        'Arete / Chapa': B.IdArete || '',
        'Finca / Sitio': B.IdSitio || '',
        'Nombre o Apodo': B.NombreApodo || '',
        'Ubicacion / Corral': B.UbicacionCorral || '',
        'Peso Actual (kg)': Number(B.PesoActualKilogramos) || 0,
        'Sexo': B.DatosBiologicos?.Sexo || '',
        'Etapa Etaria': B.DatosBiologicos?.EtapaEtaria || '',
        'Fecha Nacimiento': B.DatosBiologicos?.FechaNacimiento || '',
        'Raza Principal': B.ComposicionRaza?.RazaEspecifica || '',
        'Es Mestizo': B.ComposicionRaza?.EsMestizo ? 'Si' : 'No',
        'Condicion Vital': B.EstadoSalud?.CondicionActual || 'Vivo',
        'Estado Medico': B.EstadoSalud?.CondicionMedica || 'Sano',
        'Diagnostico / Enfermedad': B.EstadoSalud?.TipoEnfermedad || 'N/A',
        'Condicion Corporal (BCS 1-5)': B.EstadoSalud?.CondicionFisica || 4,
        'Estado Reproductivo': B.EstadoSalud?.EstadoReproductivo?.EstadoReproductivo || 'No Aplica',
        'Meses Gestacion': B.EstadoSalud?.EstadoReproductivo?.DuracionEmbarazoMeses || 0,
        'Fecha Registro': B.FechaRegistro || '',
      }));

      const HojaCenso = XLSX.utils.json_to_sheet(FilasCenso);
      HojaCenso['!cols'] = [
        { wch: 15 }, // Arete
        { wch: 14 }, // Sitio
        { wch: 18 }, // Nombre
        { wch: 20 }, // Corral
        { wch: 16 }, // Peso
        { wch: 10 }, // Sexo
        { wch: 14 }, // Etapa
        { wch: 16 }, // Nacimiento
        { wch: 16 }, // Raza
        { wch: 12 }, // Mestizo
        { wch: 14 }, // Condicion Vital
        { wch: 14 }, // Estado Medico
        { wch: 24 }, // Diagnostico
        { wch: 16 }, // BCS
        { wch: 20 }, // Reproductivo
        { wch: 16 }, // Meses
        { wch: 14 }, // Registro
      ];
      XLSX.utils.book_append_sheet(Libro, HojaCenso, 'Censo Bovino');

      // 2. Hoja Historial de Pesos Mensual
      if (HistorialPesos && HistorialPesos.length > 0) {
        const FilasPesos = HistorialPesos.map(P => ({
          'Mes Evaluado': P.mes || '',
          'Peso Promedio Machos (kg)': P.Machos || 0,
          'Peso Promedio Hembras (kg)': P.Hembras || 0,
          'Peso Promedio Terneros (kg)': P.Terneros || 0,
        }));
        const HojaPesos = XLSX.utils.json_to_sheet(FilasPesos);
        HojaPesos['!cols'] = [
          { wch: 16 },
          { wch: 28 },
          { wch: 28 },
          { wch: 28 },
        ];
        XLSX.utils.book_append_sheet(Libro, HojaPesos, 'Historial de Pesos');
      }

      // 3. Hoja Alertas Sanitarias Activas
      const AlertasSanitarias = Bovinos.filter(
        B => B.EstadoSalud?.CondicionMedica === 'Enfermo' ||
             (B.EstadoSalud?.CondicionFisica && Number(B.EstadoSalud.CondicionFisica) <= 2)
      );

      if (AlertasSanitarias.length > 0) {
        const FilasAlertas = AlertasSanitarias.map(B => ({
          'Arete': B.IdArete,
          'Nombre': B.NombreApodo || 'Sin apodo',
          'Ubicacion': B.UbicacionCorral || 'No asignada',
          'Diagnostico Medico': B.EstadoSalud?.TipoEnfermedad || 'Enfermo sin diagnostico',
          'Condicion Corporal': `${B.EstadoSalud?.CondicionFisica || 1} / 5`,
          'Accion Requerida': 'Evaluacion veterinaria y aislamiento prioritario',
        }));
        const HojaAlertas = XLSX.utils.json_to_sheet(FilasAlertas);
        HojaAlertas['!cols'] = [
          { wch: 14 },
          { wch: 18 },
          { wch: 20 },
          { wch: 30 },
          { wch: 18 },
          { wch: 45 },
        ];
        XLSX.utils.book_append_sheet(Libro, HojaAlertas, 'Alertas Sanitarias');
      }

      // 4. Hoja Resumen Ejecutivo de Metricas
      const FilasMetricas = [
        { 'Parametro': 'Finca / Sitio Evaluado', 'Valor': NombreSitio, 'Notas': 'Ambito de consulta' },
        { 'Parametro': 'Total Ejemplares Censados', 'Valor': Bovinos.length, 'Notas': 'Registros en base de datos' },
        { 'Parametro': 'Ejemplares Vivos Activos', 'Valor': Metricas.TotalVivos ?? Bovinos.filter(B => B.EstadoSalud?.CondicionActual === 'Vivo').length, 'Notas': 'Hato productivo en finca' },
        { 'Parametro': 'Hembras', 'Valor': Metricas.Hembras ?? 0, 'Notas': 'Cabezas hembras' },
        { 'Parametro': 'Machos', 'Valor': Metricas.Machos ?? 0, 'Notas': 'Cabezas machos' },
        { 'Parametro': 'Biomasa Total Estimada (kg)', 'Valor': Metricas.PesoTotalKg ?? 0, 'Notas': 'Suma total en kilogramos' },
        { 'Parametro': 'Peso Promedio por Cabeza (kg)', 'Valor': Metricas.PesoPromedioKg ?? 0, 'Notas': 'Promedio general del hato vivo' },
        { 'Parametro': 'Tasa de Sanidad Global (%)', 'Valor': `${Metricas.TasaSalud ?? 100}%`, 'Notas': 'Porcentaje de animales sanos' },
        { 'Parametro': 'Alertas Sanitarias Activas', 'Valor': Metricas.TotalEnfermos ?? AlertasSanitarias.length, 'Notas': 'Animales que requieren tratamiento' },
        { 'Parametro': 'Hembras en Gestacion', 'Valor': Metricas.TotalGestantes ?? 0, 'Notas': 'Seguimiento de maternidad' },
        { 'Parametro': 'Fecha de Emision del Reporte', 'Valor': new Date().toLocaleString(), 'Notas': 'Generado por AgroBovino Enterprise' },
      ];
      const HojaMetricas = XLSX.utils.json_to_sheet(FilasMetricas);
      HojaMetricas['!cols'] = [
        { wch: 32 },
        { wch: 24 },
        { wch: 38 },
      ];
      XLSX.utils.book_append_sheet(Libro, HojaMetricas, 'Resumen Ejecutivo');

      // Generar y descargar archivo
      const FechaLimpia = new Date().toISOString().split('T')[0];
      const NombreLimpio = NombreSitio.replace(/[^a-zA-Z0-9]/g, '_');
      const NombreArchivo = `Inventario_Ganadero_${NombreLimpio}_${FechaLimpia}.xlsx`;

      XLSX.writeFile(Libro, NombreArchivo);
      return { Exito: true, NombreArchivo };
    } catch (ErrorExportacion) {
      console.error('Error al exportar archivo Excel:', ErrorExportacion);
      throw new Error(`Fallo al generar archivo Excel: ${ErrorExportacion.message}`);
    }
  },

  /**
   * Genera y descarga una plantilla modelo en Excel (.xlsx) para que el usuario pueda rellenarla
   */
  DescargarPlantillaExcel() {
    try {
      const Libro = XLSX.utils.book_new();

      const FilasEjemplo = [
        {
          'IdArete': 'BOV-501',
          'NombreApodo': 'Esperanza',
          'Sexo': 'Hembra',
          'RazaEspecifica': 'Angus',
          'EtapaEtaria': 'Vaca',
          'UbicacionCorral': 'Potrero 1',
          'PesoActualKilogramos': 490,
          'CondicionActual': 'Vivo',
          'CondicionMedica': 'Sano',
          'TipoEnfermedad': 'N/A',
          'CondicionFisica': 4,
          'EstadoReproductivo': 'Embarazo',
          'DuracionEmbarazoMeses': 6,
          'FechaRegistro': new Date().toISOString().split('T')[0],
        },
        {
          'IdArete': 'BOV-502',
          'NombreApodo': 'Titan',
          'Sexo': 'Macho',
          'RazaEspecifica': 'Brahman',
          'EtapaEtaria': 'Toro',
          'UbicacionCorral': 'Corral Central',
          'PesoActualKilogramos': 720,
          'CondicionActual': 'Vivo',
          'CondicionMedica': 'Sano',
          'TipoEnfermedad': 'N/A',
          'CondicionFisica': 5,
          'EstadoReproductivo': 'NoAplica',
          'DuracionEmbarazoMeses': 0,
          'FechaRegistro': new Date().toISOString().split('T')[0],
        },
        {
          'IdArete': 'BOV-503',
          'NombreApodo': 'Paloma',
          'Sexo': 'Hembra',
          'RazaEspecifica': 'Holstein',
          'EtapaEtaria': 'Novilla',
          'UbicacionCorral': 'Corral Norte',
          'PesoActualKilogramos': 380,
          'CondicionActual': 'Vivo',
          'CondicionMedica': 'Enfermo',
          'TipoEnfermedad': 'Mastitis leve',
          'CondicionFisica': 3,
          'EstadoReproductivo': 'Fertil',
          'DuracionEmbarazoMeses': 0,
          'FechaRegistro': new Date().toISOString().split('T')[0],
        },
      ];

      const HojaPlantilla = XLSX.utils.json_to_sheet(FilasEjemplo);
      HojaPlantilla['!cols'] = [
        { wch: 14 },
        { wch: 18 },
        { wch: 10 },
        { wch: 16 },
        { wch: 14 },
        { wch: 18 },
        { wch: 22 },
        { wch: 16 },
        { wch: 16 },
        { wch: 22 },
        { wch: 16 },
        { wch: 20 },
        { wch: 22 },
        { wch: 16 },
      ];

      XLSX.utils.book_append_sheet(Libro, HojaPlantilla, 'Plantilla Bovinos');

      // Hoja de instrucciones
      const Instrucciones = [
        { 'Campo': 'IdArete', 'Requerido': 'OBLIGATORIO', 'Descripcion': 'Identificador unico de arete o chapa (ej. BOV-101, 8420-A).' },
        { 'Campo': 'NombreApodo', 'Requerido': 'Opcional', 'Descripcion': 'Nombre comun o apodo del ejemplar.' },
        { 'Campo': 'Sexo', 'Requerido': 'Recomendado', 'Descripcion': 'Macho o Hembra.' },
        { 'Campo': 'RazaEspecifica', 'Requerido': 'Recomendado', 'Descripcion': 'Raza (ej. Angus, Brahman, Holstein, Charolais, Simmental).' },
        { 'Campo': 'EtapaEtaria', 'Requerido': 'Opcional', 'Descripcion': 'Toro, Vaca, Novillo, Novilla, Ternero, Ternera.' },
        { 'Campo': 'UbicacionCorral', 'Requerido': 'Recomendado', 'Descripcion': 'Potrero o corral donde reside el animal.' },
        { 'Campo': 'PesoActualKilogramos', 'Requerido': 'Recomendado', 'Descripcion': 'Numero con el peso en kilogramos (ej. 450.5).' },
        { 'Campo': 'CondicionActual', 'Requerido': 'Opcional', 'Descripcion': 'Vivo, Muerto, Vendido, EnEsperaDeTraslado (por defecto Vivo).' },
        { 'Campo': 'CondicionMedica', 'Requerido': 'Opcional', 'Descripcion': 'Sano, Enfermo, RecientementeRecuperado (por defecto Sano).' },
        { 'Campo': 'TipoEnfermedad', 'Requerido': 'Opcional', 'Descripcion': 'Diagnostico si esta enfermo (ej. Mastitis, Pododermatitis).' },
        { 'Campo': 'CondicionFisica', 'Requerido': 'Opcional', 'Descripcion': 'Puntuacion corporal de 1 a 5 (por defecto 4).' },
        { 'Campo': 'EstadoReproductivo', 'Requerido': 'Opcional', 'Descripcion': 'Fertil, Embarazo, EnTratamiento, NoAplica.' },
        { 'Campo': 'DuracionEmbarazoMeses', 'Requerido': 'Opcional', 'Descripcion': 'Meses de gestacion si esta prenada (1 a 9).' },
        { 'Campo': 'FechaRegistro', 'Requerido': 'Opcional', 'Descripcion': 'Formato AAAA-MM-DD (ej. 2026-10-26).' },
      ];

      const HojaGuia = XLSX.utils.json_to_sheet(Instrucciones);
      HojaGuia['!cols'] = [
        { wch: 22 },
        { wch: 14 },
        { wch: 55 },
      ];
      XLSX.utils.book_append_sheet(Libro, HojaGuia, 'Instrucciones y Campos');

      XLSX.writeFile(Libro, 'Plantilla_Importacion_Bovinos_AgroBovino.xlsx');
      return true;
    } catch (ErrorPlantilla) {
      console.error('Error al generar plantilla Excel:', ErrorPlantilla);
      throw new Error(`Fallo al descargar plantilla: ${ErrorPlantilla.message}`);
    }
  },

  /**
   * Lee e interpreta un archivo Excel (.xlsx, .xls) subido por el usuario
   * @param {File} Archivo - Archivo seleccionado en el navegador
   * @returns {Promise<{ Exito: boolean, Bovinos: Array, Errores: Array, Advertencias: Array, TotalFilas: number }>}
   */
  async LeerArchivoExcel(Archivo) {
    return new Promise((Resolver, Rechazar) => {
      const Lector = new FileReader();

      Lector.onload = (Evento) => {
        try {
          const DatosArray = new Uint8Array(Evento.target.result);
          const Libro = XLSX.read(DatosArray, { type: 'array' });

          if (!Libro.SheetNames || Libro.SheetNames.length === 0) {
            return Rechazar(new Error('El archivo Excel no contiene hojas de calculo validas'));
          }

          // Tomar la primera hoja o una llamada 'Censo' o 'Bovinos' si existe
          const NombreHojaObjetivo = Libro.SheetNames.find(
            N => N.toLowerCase().includes('censo') || 
                 N.toLowerCase().includes('bovino') || 
                 N.toLowerCase().includes('plantilla') ||
                 N.toLowerCase().includes('ganado')
          ) || Libro.SheetNames[0];

          const Hoja = Libro.Sheets[NombreHojaObjetivo];
          const FilasRaw = XLSX.utils.sheet_to_json(Hoja, { defval: '' });

          if (!FilasRaw || FilasRaw.length === 0) {
            return Rechazar(new Error(`La hoja "${NombreHojaObjetivo}" esta vacia o no contiene datos tabulares`));
          }

          const BovinosParseados = [];
          const Errores = [];
          const Advertencias = [];

          FilasRaw.forEach((Fila, Indice) => {
            const NumeroFila = Indice + 2; // +1 encabezado, +1 base 1

            // Normalizar claves a minusculas sin espacios para busqueda flexible
            const ClavesFila = Object.keys(Fila);
            const ObtenerValor = (...NombresPosibles) => {
              for (const Posible of NombresPosibles) {
                const ClaveEncontrada = ClavesFila.find(
                  C => C.trim().toLowerCase().replace(/[^a-z0-9]/g, '') === Posible.toLowerCase().replace(/[^a-z0-9]/g, '')
                );
                if (ClaveEncontrada && Fila[ClaveEncontrada] !== undefined && Fila[ClaveEncontrada] !== '') {
                  return Fila[ClaveEncontrada];
                }
              }
              return '';
            };

            // Extraccion de campos clave con tolerancia semantica
            const AreteRaw = ObtenerValor('IdArete', 'Arete', 'Chapa', 'Identificador', 'ID', 'Tag', 'NumeroArete', 'Codigo');
            if (!AreteRaw) {
              Errores.push(`Fila ${NumeroFila}: Falta el campo obligatorio de Arete/Identificador`);
              return;
            }

            const IdArete = AreteRaw.toString().trim();
            const NombreApodo = ObtenerValor('NombreApodo', 'Nombre', 'Apodo', 'Alias') || `Ejemplar ${IdArete}`;
            
            // Sexo
            const SexoRaw = ObtenerValor('Sexo', 'Genero', 'Sex').toString().trim().toLowerCase();
            const Sexo = (SexoRaw.startsWith('m') || SexoRaw === 'toro' || SexoRaw === 'buey') ? 'Macho' : 'Hembra';

            // Raza
            const RazaEspecifica = ObtenerValor('RazaEspecifica', 'RazaPrincipal', 'Raza', 'Breed') || 'Angus';
            const EsMestizoRaw = ObtenerValor('EsMestizo', 'Mestizo', 'Cruza').toString().toLowerCase();
            const EsMestizo = EsMestizoRaw === 'si' || EsMestizoRaw === 'true' || EsMestizoRaw === '1';

            // Etapa
            let EtapaEtaria = ObtenerValor('EtapaEtaria', 'Etapa', 'Categoria') || (Sexo === 'Macho' ? 'Toro' : 'Vaca');

            // Ubicacion y Peso
            const UbicacionCorral = ObtenerValor('UbicacionCorral', 'Ubicacion', 'Corral', 'Potrero', 'Lote') || 'Corral General 1';
            const PesoRaw = ObtenerValor('PesoActualKilogramos', 'PesoActual', 'PesoKg', 'Peso', 'Weight');
            const PesoActualKilogramos = Number(PesoRaw) > 0 ? Number(PesoRaw) : 420;

            // Salud
            const CondicionActual = ObtenerValor('CondicionActual', 'EstadoVital', 'Condicion', 'Estado') || 'Vivo';
            const CondicionMedica = ObtenerValor('CondicionMedica', 'EstadoSalud', 'Salud', 'EstadoMedico') || 'Sano';
            const TipoEnfermedad = ObtenerValor('TipoEnfermedad', 'Enfermedad', 'Diagnostico') || 'N/A';
            const CondicionFisica = Math.max(1, Math.min(5, Number(ObtenerValor('CondicionFisica', 'BCS', 'CondicionCorporal')) || 4));

            // Reproduccion
            let EstadoReproductivo = ObtenerValor('EstadoReproductivo', 'Reproductivo', 'Preñez', 'Gestacion') || (Sexo === 'Hembra' ? 'Fertil' : 'NoAplica');
            const MesesGestacion = Math.max(0, Math.min(9, Number(ObtenerValor('DuracionEmbarazoMeses', 'MesesGestacion', 'MesesEmbarazo', 'Meses')) || 0));
            if (MesesGestacion > 0 && Sexo === 'Hembra') {
              EstadoReproductivo = 'Embarazo';
            }

            const FechaRegistro = ObtenerValor('FechaRegistro', 'FechaAlta', 'Fecha') || new Date().toISOString().split('T')[0];

            BovinosParseados.push({
              IdArete,
              NombreApodo,
              UbicacionCorral,
              PesoActualKilogramos,
              FechaRegistro,
              DatosBiologicos: {
                Sexo,
                FechaNacimiento: ObtenerValor('FechaNacimiento', 'Nacimiento') || '2023-01-01',
                EtapaEtaria,
                Temperamento: ['Docil', 'Manso'],
              },
              ComposicionRaza: {
                EsMestizo,
                RazaEspecifica,
                PorcentajesMestizaje: { [RazaEspecifica]: 100 },
              },
              EstadoSalud: {
                CondicionActual,
                CondicionMedica,
                TipoEnfermedad,
                CondicionFisica,
                EstadoReproductivo: {
                  EstadoReproductivo,
                  DuracionEmbarazoMeses: MesesGestacion,
                },
              },
            });
          });

          if (BovinosParseados.length === 0) {
            return Rechazar(new Error('No se encontro ningun registro de bovino valido en el archivo Excel'));
          }

          Resolver({
            Exito: true,
            HojaProcesada: NombreHojaObjetivo,
            TotalFilas: FilasRaw.length,
            TotalValidos: BovinosParseados.length,
            Bovinos: BovinosParseados,
            Errores,
            Advertencias,
          });
        } catch (ErrorProcesamiento) {
          Rechazar(new Error(`Error al analizar la estructura del archivo Excel: ${ErrorProcesamiento.message}`));
        }
      };

      Lector.onerror = () => Rechazar(new Error('Fallo de lectura del archivo en el sistema local'));
      Lector.readAsArrayBuffer(Archivo);
    });
  },
};
