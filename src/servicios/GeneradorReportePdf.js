// AgroBovino - Generador de Informes Ganaderos Ejecutivos Mensuales en PDF
// Reglas de Codificacion NASA: PascalCase estricto, sin guiones bajos, sin tildes, espanol tecnico

import { jsPDF } from 'jspdf';

export const GeneradorReportePdf = {
  /**
   * Genera y descarga un informe ejecutivo mensual en PDF de alta fidelidad
   */
  GenerarInformeMensual({
    Bovinos = [],
    Metricas = {},
    HistorialPesos = [],
    ProyeccionesParto = [],
    NombreSitio = 'Rancho Ganadero Matriz',
  }) {
    try {
      const Documento = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      const AnchoPagina = 210;
      const AltoPagina = 297;
      const Margen = 14;
      const AnchoContenido = AnchoPagina - Margen * 2; // 182mm

      // Paleta de colores oficial AgroBovino
      const ColorPrimario = [27, 67, 50];       // #1b4332 Bosque Oscuro
      const ColorOscuro = [15, 23, 42];         // #0f172a Slate 900
      const ColorGrisFondo = [248, 250, 252];   // #f8fafc Slate 50
      const ColorBorde = [226, 232, 240];       // #e2e8f0 Slate 200
      const ColorTextoOscuro = [30, 41, 59];    // #1e293b Slate 800
      const ColorTextoMuted = [100, 116, 139];  // #64748b Slate 500
      const ColorVerdeExito = [22, 163, 74];    // #16a34a Verde Esmeralda
      const ColorAmbarAlerta = [217, 119, 6];   // #d97706 Ambar
      const ColorRojoUrgente = [225, 29, 72];   // #e11d48 Rosa Urgente
      const ColorAzulInfo = [37, 99, 235];      // #2563eb Azul

      const NombresMesesCompletos = [
        'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
        'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
      ];
      const FechaActual = new Date();
      const MesActualNombre = NombresMesesCompletos[FechaActual.getMonth()];
      const AnioActual = FechaActual.getFullYear();
      const PeriodoInforme = `${MesActualNombre} ${AnioActual}`;

      // ====================================================================
      // FUNCIONES AUXILIARES DE RENDERIZADO EN EL PDF
      // ====================================================================

      const DibujarEncabezadoPagina = (NumeroPagina, TotalPaginasEstimado) => {
        // Franja superior institucional
        Documento.setFillColor(...ColorPrimario);
        Documento.rect(0, 0, AnchoPagina, 26, 'F');

        // Acento decorativo sutil
        Documento.setFillColor(...ColorVerdeExito);
        Documento.rect(0, 26, AnchoPagina, 1.5, 'F');

        // Titulo de la aplicacion y tipo de documento
        Documento.setTextColor(255, 255, 255);
        Documento.setFont('helvetica', 'bold');
        Documento.setFontSize(14);
        Documento.text('AGROBOVINO ENTERPRISE', Margen, 11);

        Documento.setFont('helvetica', 'normal');
        Documento.setFontSize(8.5);
        Documento.setTextColor(209, 250, 229);
        Documento.text('INFORME EJECUTIVO GANADERO MENSUAL · CONTROL DE HATO Y SANIDAD', Margen, 17);

        // Metadatos a la derecha
        Documento.setFontSize(7.5);
        Documento.setTextColor(255, 255, 255);
        Documento.text(`PERIODO: ${PeriodoInforme.toUpperCase()}`, AnchoPagina - Margen, 11, { align: 'right' });
        Documento.setTextColor(209, 250, 229);
        Documento.text(`EMISION: ${FechaActual.toLocaleDateString()}`, AnchoPagina - Margen, 17, { align: 'right' });
      };

      const DibujarPiePagina = (NumeroPagina, TotalPaginasEstimado) => {
        const PosicionY = AltoPagina - 10;
        Documento.setDrawColor(...ColorBorde);
        Documento.setLineWidth(0.3);
        Documento.line(Margen, PosicionY - 2, AnchoPagina - Margen, PosicionY - 2);

        Documento.setFont('helvetica', 'normal');
        Documento.setFontSize(7.5);
        Documento.setTextColor(...ColorTextoMuted);
        Documento.text('AgroBovino Enterprise · Documento Oficial de Auditoria y Control Ganadero', Margen, PosicionY + 2);
        Documento.text(`Pagina ${NumeroPagina} de ${TotalPaginasEstimado}`, AnchoPagina - Margen, PosicionY + 2, { align: 'right' });
      };

      // ====================================================================
      // PAGINA 1: METRICAS CLAVE, GRAFICA SALUD E HISTORIAL DE PESOS
      // ====================================================================
      DibujarEncabezadoPagina(1, 2);

      let CursorY = 34;

      // Sub-cabecera con datos del sitio
      Documento.setFillColor(...ColorGrisFondo);
      Documento.setDrawColor(...ColorBorde);
      Documento.setLineWidth(0.3);
      Documento.roundedRect(Margen, CursorY, AnchoContenido, 16, 2, 2, 'FD');

      Documento.setFont('helvetica', 'bold');
      Documento.setFontSize(10.5);
      Documento.setTextColor(...ColorOscuro);
      Documento.text(`Finca / Sitio Evaluado: ${NombreSitio}`, Margen + 4, CursorY + 6.5);

      Documento.setFont('helvetica', 'normal');
      Documento.setFontSize(8);
      Documento.setTextColor(...ColorTextoMuted);
      const TotalEjemplares = Bovinos.length;
      const TotalVivos = Metricas.TotalVivos ?? Bovinos.filter(B => B.EstadoSalud?.CondicionActual === 'Vivo').length;
      Documento.text(`Censo Total: ${TotalEjemplares} ejemplares registrados · Poblacion Activa: ${TotalVivos} cabezas en produccion`, Margen + 4, CursorY + 11.5);

      CursorY += 21;

      // --------------------------------------------------------------------
      // SECCION 1: TARJETAS CON METRICAS CLAVE (KPIs)
      // --------------------------------------------------------------------
      Documento.setFont('helvetica', 'bold');
      Documento.setFontSize(9.5);
      Documento.setTextColor(...ColorPrimario);
      Documento.text('1. RESUMEN DE INDICADORES CLAVE DE LA GANADERIA (KPIs)', Margen, CursorY);
      CursorY += 4;

      const AnchoTarjeta = (AnchoContenido - 9) / 4; // 4 tarjetas
      const AltoTarjeta = 22;

      const Machos = Metricas.Machos ?? Bovinos.filter(B => B.EstadoSalud?.CondicionActual === 'Vivo' && B.DatosBiologicos?.Sexo === 'Macho').length;
      const Hembras = Metricas.Hembras ?? Bovinos.filter(B => B.EstadoSalud?.CondicionActual === 'Vivo' && B.DatosBiologicos?.Sexo === 'Hembra').length;
      const TotalEnfermos = Metricas.TotalEnfermos ?? Bovinos.filter(B => B.EstadoSalud?.CondicionActual === 'Vivo' && B.EstadoSalud?.CondicionMedica === 'Enfermo').length;
      const TotalGestantes = Metricas.TotalGestantes ?? Bovinos.filter(B => B.EstadoSalud?.CondicionActual === 'Vivo' && B.EstadoSalud?.EstadoReproductivo?.EstadoReproductivo === 'Embarazo').length;
      const PesoPromedioKg = Metricas.PesoPromedioKg ?? 520;
      const TasaSalud = Metricas.TasaSalud ?? (TotalVivos ? Math.round(((TotalVivos - TotalEnfermos) / TotalVivos) * 100) : 100);

      const TarjetasKPI = [
        {
          Titulo: 'POBLACION ACTIVA',
          Valor: `${TotalVivos}`,
          Subtitulo: `H: ${Hembras} · M: ${Machos}`,
          ColorAcento: ColorPrimario,
        },
        {
          Titulo: 'TASA DE SANIDAD',
          Valor: `${TasaSalud}%`,
          Subtitulo: TotalEnfermos === 0 ? 'Sin alertas criticas' : `${TotalEnfermos} en tratamiento`,
          ColorAcento: TotalEnfermos > 0 ? ColorAmbarAlerta : ColorVerdeExito,
        },
        {
          Titulo: 'PESO PROMEDIO',
          Valor: `${PesoPromedioKg} kg`,
          Subtitulo: 'Biomasa por cabeza',
          ColorAcento: ColorAzulInfo,
        },
        {
          Titulo: 'MATERNIDAD ACTIVA',
          Valor: `${TotalGestantes}`,
          Subtitulo: 'Hembras en gestacion',
          ColorAcento: [124, 58, 237], // Purpura
        },
      ];

      TarjetasKPI.forEach((Tarjeta, Indice) => {
        const PosX = Margen + (Indice * (AnchoTarjeta + 3));

        Documento.setFillColor(255, 255, 255);
        Documento.setDrawColor(...ColorBorde);
        Documento.setLineWidth(0.3);
        Documento.roundedRect(PosX, CursorY, AnchoTarjeta, AltoTarjeta, 1.5, 1.5, 'FD');

        // Borde superior de acento de color
        Documento.setFillColor(...Tarjeta.ColorAcento);
        Documento.rect(PosX, CursorY, AnchoTarjeta, 1, 'F');

        Documento.setFont('helvetica', 'bold');
        Documento.setFontSize(6.5);
        Documento.setTextColor(...ColorTextoMuted);
        Documento.text(Tarjeta.Titulo, PosX + 3, CursorY + 5.5);

        Documento.setFont('helvetica', 'bold');
        Documento.setFontSize(13);
        Documento.setTextColor(...ColorOscuro);
        Documento.text(Tarjeta.Valor, PosX + 3, CursorY + 13.5);

        Documento.setFont('helvetica', 'normal');
        Documento.setFontSize(6.5);
        Documento.setTextColor(...ColorTextoMuted);
        Documento.text(Tarjeta.Subtitulo, PosX + 3, CursorY + 18.5);
      });

      CursorY += AltoTarjeta + 7;

      // --------------------------------------------------------------------
      // SECCION 2: GRAFICA DE DISTRIBUCION DE SALUD DEL REBANO
      // --------------------------------------------------------------------
      Documento.setFont('helvetica', 'bold');
      Documento.setFontSize(9.5);
      Documento.setTextColor(...ColorPrimario);
      Documento.text('2. DISTRIBUCION DE SALUD Y CONDICION VITAL DEL HATO', Margen, CursorY);
      CursorY += 4;

      const TotalSanos = Metricas.TotalSanos ?? (TotalVivos - TotalEnfermos);
      const AnimalesCuarentena = Bovinos.filter(
        B => B.EstadoSalud?.CondicionActual === 'Vivo' &&
             (B.UbicacionCorral?.toLowerCase().includes('cuarentena') || (B.EstadoSalud?.CondicionFisica && Number(B.EstadoSalud.CondicionFisica) <= 2))
      ).length;
      const AnimalesRecuperados = Metricas.TotalRecuperados ?? 0;

      const DesgloseSalud = [
        { Etiqueta: 'Sanos / Optimos', Conteo: TotalSanos, Color: ColorVerdeExito },
        { Etiqueta: 'En Tratamiento', Conteo: TotalEnfermos, Color: ColorAmbarAlerta },
        { Etiqueta: 'Cuarentena / Riesgo', Conteo: AnimalesCuarentena, Color: ColorRojoUrgente },
        { Etiqueta: 'Recientemente Recuperados', Conteo: AnimalesRecuperados, Color: ColorAzulInfo },
      ];

      // Contenedor de la grafica de barras porcentual
      Documento.setFillColor(...ColorGrisFondo);
      Documento.setDrawColor(...ColorBorde);
      Documento.roundedRect(Margen, CursorY, AnchoContenido, 28, 2, 2, 'FD');

      // Barra apilada vectorial que ilustra la distribucion de salud (tipo barra de estado)
      const AnchoBarraProgreso = AnchoContenido - 8;
      const AltoBarra = 6;
      const PosXBarra = Margen + 4;
      const PosYBarra = CursorY + 6;

      let OffsetAcumulado = 0;
      DesgloseSalud.forEach(Item => {
        if (Item.Conteo <= 0 && TotalVivos > 0) return;
        const Porcentaje = TotalVivos > 0 ? (Item.Conteo / TotalVivos) : (Item.Etiqueta.includes('Sanos') ? 1 : 0);
        const AnchoSegmento = Math.max(1, AnchoBarraProgreso * Porcentaje);

        Documento.setFillColor(...Item.Color);
        Documento.rect(PosXBarra + OffsetAcumulado, PosYBarra, AnchoSegmento, AltoBarra, 'F');
        OffsetAcumulado += AnchoSegmento;
      });

      // Leyenda de la grafica de salud en 4 columnas
      const AnchoColumnaLeyenda = AnchoBarraProgreso / 4;
      DesgloseSalud.forEach((Item, Indice) => {
        const PosXCol = PosXBarra + (Indice * AnchoColumnaLeyenda);
        const PosYCol = CursorY + 17;
        const Porcentaje = TotalVivos > 0 ? Math.round((Item.Conteo / TotalVivos) * 100) : 0;

        // Cuadro de color de la leyenda
        Documento.setFillColor(...Item.Color);
        Documento.rect(PosXCol, PosYCol - 2.5, 3, 3, 'F');

        Documento.setFont('helvetica', 'bold');
        Documento.setFontSize(7.5);
        Documento.setTextColor(...ColorOscuro);
        Documento.text(`${Item.Conteo} (${Porcentaje}%)`, PosXCol + 5, PosYCol);

        Documento.setFont('helvetica', 'normal');
        Documento.setFontSize(6.5);
        Documento.setTextColor(...ColorTextoMuted);
        Documento.text(Item.Etiqueta, PosXCol + 5, PosYCol + 4);
      });

      CursorY += 34;

      // --------------------------------------------------------------------
      // SECCION 3: HISTORIAL DE PESOS AGRUPADOS POR MES (GRAFICA Y TABLA)
      // --------------------------------------------------------------------
      Documento.setFont('helvetica', 'bold');
      Documento.setFontSize(9.5);
      Documento.setTextColor(...ColorPrimario);
      Documento.text('3. HISTORIAL DE PESOS POR MES, SEXO Y CATEGORIA (RECHARTS)', Margen, CursorY);
      CursorY += 4;

      // Contenedor principal para la grafica y la tabla de pesos
      const AltoSeccionPesos = 74;
      Documento.setFillColor(255, 255, 255);
      Documento.setDrawColor(...ColorBorde);
      Documento.roundedRect(Margen, CursorY, AnchoContenido, AltoSeccionPesos, 2, 2, 'FD');

      // Grafica de barras vectoriales (Lado Izquierdo: 98mm)
      const AnchoGrafica = 98;
      const AltoGrafica = 48;
      const PosXGrafica = Margen + 8;
      const PosYGrafica = CursorY + 6;

      Documento.setFont('helvetica', 'bold');
      Documento.setFontSize(7.5);
      Documento.setTextColor(...ColorOscuro);
      Documento.text('Evolucion de Peso Promedio por Mes (kg)', PosXGrafica, PosYGrafica);

      // Leyenda grafica de pesos
      Documento.setFillColor(...ColorOscuro);
      Documento.rect(PosXGrafica + 60, PosYGrafica - 2.5, 2.5, 2.5, 'F');
      Documento.setFont('helvetica', 'normal');
      Documento.setFontSize(6.5);
      Documento.setTextColor(...ColorTextoMuted);
      Documento.text('Machos', PosXGrafica + 63.5, PosYGrafica);

      Documento.setFillColor(...ColorPrimario);
      Documento.rect(PosXGrafica + 76, PosYGrafica - 2.5, 2.5, 2.5, 'F');
      Documento.text('Hembras', PosXGrafica + 79.5, PosYGrafica);

      Documento.setFillColor(...ColorAmbarAlerta);
      Documento.rect(PosXGrafica + 92, PosYGrafica - 2.5, 2.5, 2.5, 'F');
      Documento.text('Crias', PosXGrafica + 95.5, PosYGrafica);

      // Eje de la grafica
      const BaseLineaY = PosYGrafica + AltoGrafica;
      Documento.setDrawColor(...ColorBorde);
      Documento.setLineWidth(0.3);
      Documento.line(PosXGrafica, BaseLineaY, PosXGrafica + AnchoGrafica, BaseLineaY);

      // Lineas guia horizontales (0, 250, 500, 750 kg)
      const PesoMaximoGrafica = 800;
      [200, 400, 600, 800].forEach(NivelKg => {
        const YNivel = BaseLineaY - (NivelKg / PesoMaximoGrafica) * (AltoGrafica - 6);
        Documento.setDrawColor(241, 245, 249);
        Documento.line(PosXGrafica, YNivel, PosXGrafica + AnchoGrafica, YNivel);
        Documento.setFontSize(5.5);
        Documento.setTextColor(...ColorTextoMuted);
        Documento.text(`${NivelKg}`, PosXGrafica - 5, YNivel + 1, { align: 'right' });
      });

      // Dibujar barras agrupadas por mes
      const ListaMeses = (HistorialPesos && HistorialPesos.length > 0)
        ? HistorialPesos
        : [
            { mes: 'May', Machos: 535, Hembras: 440, Terneros: 170 },
            { mes: 'Jun', Machos: 550, Hembras: 455, Terneros: 178 },
            { mes: 'Jul', Machos: 570, Hembras: 470, Terneros: 185 },
            { mes: 'Ago', Machos: 590, Hembras: 485, Terneros: 190 },
            { mes: 'Sep', Machos: 605, Hembras: 500, Terneros: 195 },
            { mes: 'Oct', Machos: 620, Hembras: 510, Terneros: 200 },
          ];

      const AnchoSlotMes = AnchoGrafica / ListaMeses.length;
      const AnchoBarra = 3.5;

      ListaMeses.forEach((M, i) => {
        const CentroSlotX = PosXGrafica + (i * AnchoSlotMes) + (AnchoSlotMes / 2);

        // Barra Machos
        const AlturaM = (M.Machos / PesoMaximoGrafica) * (AltoGrafica - 6);
        Documento.setFillColor(...ColorOscuro);
        Documento.rect(CentroSlotX - AnchoBarra * 1.5, BaseLineaY - AlturaM, AnchoBarra, AlturaM, 'F');

        // Barra Hembras
        const AlturaH = (M.Hembras / PesoMaximoGrafica) * (AltoGrafica - 6);
        Documento.setFillColor(...ColorPrimario);
        Documento.rect(CentroSlotX - AnchoBarra * 0.5, BaseLineaY - AlturaH, AnchoBarra, AlturaH, 'F');

        // Barra Terneros
        const AlturaT = (M.Terneros / PesoMaximoGrafica) * (AltoGrafica - 6);
        Documento.setFillColor(...ColorAmbarAlerta);
        Documento.rect(CentroSlotX + AnchoBarra * 0.5, BaseLineaY - AlturaT, AnchoBarra, AlturaT, 'F');

        // Etiqueta del Mes
        Documento.setFont('helvetica', 'normal');
        Documento.setFontSize(6.5);
        Documento.setTextColor(...ColorTextoOscuro);
        Documento.text(M.mes, CentroSlotX, BaseLineaY + 3.5, { align: 'center' });
      });

      // Tabla de datos a la derecha (Lado Derecho: 68mm)
      const PosXTabla = Margen + AnchoGrafica + 14;
      const PosYTabla = CursorY + 6;
      const AnchoTabla = AnchoContenido - AnchoGrafica - 18;

      Documento.setFont('helvetica', 'bold');
      Documento.setFontSize(7.5);
      Documento.setTextColor(...ColorOscuro);
      Documento.text('Registro Tabular de Pesajes (kg)', PosXTabla, PosYTabla);

      // Cabecera de la tabla
      const AlturaFila = 6.5;
      let YFilaTabla = PosYTabla + 4;
      Documento.setFillColor(...ColorGrisFondo);
      Documento.rect(PosXTabla, YFilaTabla, AnchoTabla, AlturaFila, 'F');

      Documento.setFont('helvetica', 'bold');
      Documento.setFontSize(6.5);
      Documento.setTextColor(...ColorTextoMuted);
      Documento.text('Mes', PosXTabla + 2, YFilaTabla + 4.5);
      Documento.text('Machos', PosXTabla + 16, YFilaTabla + 4.5);
      Documento.text('Hembras', PosXTabla + 33, YFilaTabla + 4.5);
      Documento.text('Crias', PosXTabla + 50, YFilaTabla + 4.5);

      YFilaTabla += AlturaFila;

      ListaMeses.forEach((M, Index) => {
        if (Index % 2 === 1) {
          Documento.setFillColor(252, 252, 253);
          Documento.rect(PosXTabla, YFilaTabla, AnchoTabla, AlturaFila, 'F');
        }

        Documento.setFont('helvetica', 'normal');
        Documento.setFontSize(6.5);
        Documento.setTextColor(...ColorTextoOscuro);
        Documento.text(M.mes, PosXTabla + 2, YFilaTabla + 4.5);
        Documento.text(`${M.Machos} kg`, PosXTabla + 16, YFilaTabla + 4.5);
        Documento.text(`${M.Hembras} kg`, PosXTabla + 33, YFilaTabla + 4.5);
        Documento.text(`${M.Terneros} kg`, PosXTabla + 50, YFilaTabla + 4.5);

        Documento.setDrawColor(...ColorBorde);
        Documento.setLineWidth(0.1);
        Documento.line(PosXTabla, YFilaTabla + AlturaFila, PosXTabla + AnchoTabla, YFilaTabla + AlturaFila);

        YFilaTabla += AlturaFila;
      });

      // Pie de Pagina 1
      DibujarPiePagina(1, 2);

      // ====================================================================
      // PAGINA 2: ALERTAS SANITARIAS, PROXIMOS EVENTOS DE PARTO Y FIRMAS
      // ====================================================================
      Documento.addPage();
      DibujarEncabezadoPagina(2, 2);

      CursorY = 34;

      // --------------------------------------------------------------------
      // SECCION 4: ALERTAS SANITARIAS Y ATENCION MEDICA VETERINARIA
      // --------------------------------------------------------------------
      Documento.setFont('helvetica', 'bold');
      Documento.setFontSize(9.5);
      Documento.setTextColor(...ColorPrimario);
      Documento.text('4. CASOS CLINICOS Y ALERTAS SANITARIAS ACTIVAS', Margen, CursorY);
      CursorY += 4;

      const AnimalesEnfermos = Bovinos.filter(
        B => B.EstadoSalud?.CondicionMedica === 'Enfermo' ||
             (B.EstadoSalud?.CondicionFisica && Number(B.EstadoSalud.CondicionFisica) <= 2)
      );

      if (AnimalesEnfermos.length === 0) {
        Documento.setFillColor(...ColorGrisFondo);
        Documento.setDrawColor(...ColorBorde);
        Documento.roundedRect(Margen, CursorY, AnchoContenido, 15, 1.5, 1.5, 'FD');

        Documento.setFont('helvetica', 'bold');
        Documento.setFontSize(8);
        Documento.setTextColor(...ColorVerdeExito);
        Documento.text('SIN CASOS CLINICOS ACTIVOS', Margen + 5, CursorY + 6.5);

        Documento.setFont('helvetica', 'normal');
        Documento.setFontSize(7.5);
        Documento.setTextColor(...ColorTextoMuted);
        Documento.text('El 100% de la poblacion censada se encuentra bajo estatus sanitario normal y sin tratamientos antibioticos pendientes.', Margen + 5, CursorY + 11.5);
        CursorY += 21;
      } else {
        const AlturaFilaClinica = 7;
        Documento.setFillColor(...ColorPrimario);
        Documento.rect(Margen, CursorY, AnchoContenido, AlturaFilaClinica, 'F');

        Documento.setFont('helvetica', 'bold');
        Documento.setFontSize(7);
        Documento.setTextColor(255, 255, 255);
        Documento.text('Arete / ID', Margen + 3, CursorY + 4.8);
        Documento.text('Nombre / Apodo', Margen + 28, CursorY + 4.8);
        Documento.text('Ubicacion', Margen + 65, CursorY + 4.8);
        Documento.text('Diagnostico / Condicion', Margen + 105, CursorY + 4.8);
        Documento.text('BCS', Margen + 155, CursorY + 4.8);
        Documento.text('Prioridad', Margen + 168, CursorY + 4.8);

        CursorY += AlturaFilaClinica;

        AnimalesEnfermos.slice(0, 8).forEach((B, Index) => {
          if (Index % 2 === 0) {
            Documento.setFillColor(...ColorGrisFondo);
            Documento.rect(Margen, CursorY, AnchoContenido, AlturaFilaClinica, 'F');
          }

          Documento.setFont('helvetica', 'normal');
          Documento.setFontSize(7);
          Documento.setTextColor(...ColorTextoOscuro);
          Documento.text(B.IdArete || 'S/A', Margen + 3, CursorY + 4.8);
          Documento.text((B.NombreApodo || 'Sin apodo').substring(0, 18), Margen + 28, CursorY + 4.8);
          Documento.text((B.UbicacionCorral || 'General').substring(0, 20), Margen + 65, CursorY + 4.8);
          Documento.text((B.EstadoSalud?.TipoEnfermedad || 'Enfermo sin diagnostico').substring(0, 28), Margen + 105, CursorY + 4.8);
          Documento.text(`${B.EstadoSalud?.CondicionFisica || 1}/5`, Margen + 155, CursorY + 4.8);

          // Badge de prioridad
          Documento.setFont('helvetica', 'bold');
          Documento.setTextColor(...ColorRojoUrgente);
          Documento.text('URGENTE', Margen + 168, CursorY + 4.8);

          Documento.setDrawColor(...ColorBorde);
          Documento.setLineWidth(0.1);
          Documento.line(Margen, CursorY + AlturaFilaClinica, Margen + AnchoContenido, CursorY + AlturaFilaClinica);

          CursorY += AlturaFilaClinica;
        });

        CursorY += 6;
      }

      // --------------------------------------------------------------------
      // SECCION 5: PROXIMOS EVENTOS DE MATERNIDAD Y PROYECCIONES DE PARTO
      // --------------------------------------------------------------------
      Documento.setFont('helvetica', 'bold');
      Documento.setFontSize(9.5);
      Documento.setTextColor(...ColorPrimario);
      Documento.text('5. CRONOGRAMA REPRODUCTIVO Y PROXIMOS EVENTOS DE PARTO', Margen, CursorY);
      CursorY += 4;

      const PartosActivos = (ProyeccionesParto && ProyeccionesParto.length > 0)
        ? ProyeccionesParto
        : Bovinos.filter(
            B => B.DatosBiologicos?.Sexo === 'Hembra' && 
                 B.EstadoSalud?.EstadoReproductivo?.EstadoReproductivo === 'Embarazo'
          ).map(B => {
            const Meses = Number(B.EstadoSalud?.EstadoReproductivo?.DuracionEmbarazoMeses) || 6;
            const Dias = Math.round((9 - Meses) * 30.5);
            const FechaEst = new Date(FechaActual.getTime() + (Dias * 24 * 3600 * 1000)).toISOString().split('T')[0];
            return {
              Bovino: B,
              MesesGestacion: Meses,
              DiasRestantesAprox: Dias,
              FechaEstimada: FechaEst,
              NivelUrgencia: Meses >= 8 ? 'Inminente' : Meses >= 6 ? 'TercerTrimestre' : 'SegundoTrimestre',
            };
          });

      if (PartosActivos.length === 0) {
        Documento.setFillColor(...ColorGrisFondo);
        Documento.setDrawColor(...ColorBorde);
        Documento.roundedRect(Margen, CursorY, AnchoContenido, 15, 1.5, 1.5, 'FD');

        Documento.setFont('helvetica', 'bold');
        Documento.setFontSize(8);
        Documento.setTextColor(...ColorTextoOscuro);
        Documento.text('SIN HEMBRAS GESTANTES REGISTRADAS', Margen + 5, CursorY + 6.5);

        Documento.setFont('helvetica', 'normal');
        Documento.setFontSize(7.5);
        Documento.setTextColor(...ColorTextoMuted);
        Documento.text('No hay registros de diagnostico de preñez activos en el lote seleccionado.', Margen + 5, CursorY + 11.5);
        CursorY += 21;
      } else {
        const AlturaFilaPartos = 7;
        Documento.setFillColor(...ColorPrimario);
        Documento.rect(Margen, CursorY, AnchoContenido, AlturaFilaPartos, 'F');

        Documento.setFont('helvetica', 'bold');
        Documento.setFontSize(7);
        Documento.setTextColor(255, 255, 255);
        Documento.text('Arete Madre', Margen + 3, CursorY + 4.8);
        Documento.text('Nombre / Apodo', Margen + 28, CursorY + 4.8);
        Documento.text('Mes de Gestacion', Margen + 68, CursorY + 4.8);
        Documento.text('Fecha Estimada de Parto', Margen + 105, CursorY + 4.8);
        Documento.text('Dias Restantes', Margen + 145, CursorY + 4.8);
        Documento.text('Estatus', Margen + 168, CursorY + 4.8);

        CursorY += AlturaFilaPartos;

        PartosActivos.slice(0, 8).forEach((P, Index) => {
          if (Index % 2 === 0) {
            Documento.setFillColor(...ColorGrisFondo);
            Documento.rect(Margen, CursorY, AnchoContenido, AlturaFilaPartos, 'F');
          }

          Documento.setFont('helvetica', 'normal');
          Documento.setFontSize(7);
          Documento.setTextColor(...ColorTextoOscuro);
          Documento.text(P.Bovino?.IdArete || 'S/A', Margen + 3, CursorY + 4.8);
          Documento.text((P.Bovino?.NombreApodo || 'Sin apodo').substring(0, 18), Margen + 28, CursorY + 4.8);
          Documento.text(`Mes ${P.MesesGestacion} de 9`, Margen + 68, CursorY + 4.8);
          Documento.text(P.FechaEstimada || 'Por definir', Margen + 105, CursorY + 4.8);
          Documento.text(`~${P.DiasRestantesAprox} dias`, Margen + 145, CursorY + 4.8);

          // Estatus de urgencia
          Documento.setFont('helvetica', 'bold');
          if (P.NivelUrgencia === 'Inminente' || P.MesesGestacion >= 8) {
            Documento.setTextColor(...ColorRojoUrgente);
            Documento.text('INMINENTE', Margen + 168, CursorY + 4.8);
          } else {
            Documento.setTextColor(...ColorVerdeExito);
            Documento.text('NORMAL', Margen + 168, CursorY + 4.8);
          }

          Documento.setDrawColor(...ColorBorde);
          Documento.setLineWidth(0.1);
          Documento.line(Margen, CursorY + AlturaFilaPartos, Margen + AnchoContenido, CursorY + AlturaFilaPartos);

          CursorY += AlturaFilaPartos;
        });

        CursorY += 8;
      }

      // --------------------------------------------------------------------
      // SECCION 6: FIRMA TECNICA Y DICTAMEN GANADERO
      // --------------------------------------------------------------------
      const PosicionFirmasY = AltoPagina - 55;
      Documento.setDrawColor(...ColorBorde);
      Documento.setLineWidth(0.3);
      Documento.line(Margen, PosicionFirmasY - 4, AnchoPagina - Margen, PosicionFirmasY - 4);

      Documento.setFont('helvetica', 'bold');
      Documento.setFontSize(8);
      Documento.setTextColor(...ColorPrimario);
      Documento.text('CERTIFICACION Y APROBACION TECNICA DEL INFORME', Margen, PosicionFirmasY);

      // Firma 1: Administrador / Encargado de Finca
      const AnchoBloqueFirma = (AnchoContenido - 12) / 2;
      const PosXFirma1 = Margen;
      const PosXFirma2 = Margen + AnchoBloqueFirma + 12;

      Documento.setDrawColor(...ColorBorde);
      Documento.setLineWidth(0.3);
      Documento.line(PosXFirma1, PosicionFirmasY + 22, PosXFirma1 + AnchoBloqueFirma, PosicionFirmasY + 22);

      Documento.setFont('helvetica', 'bold');
      Documento.setFontSize(7.5);
      Documento.setTextColor(...ColorTextoOscuro);
      Documento.text('ADMINISTRADOR DE FINCA / OPERADOR', PosXFirma1, PosicionFirmasY + 26);
      Documento.setFont('helvetica', 'normal');
      Documento.setFontSize(6.5);
      Documento.setTextColor(...ColorTextoMuted);
      Documento.text(`Finca: ${NombreSitio}`, PosXFirma1, PosicionFirmasY + 30);

      // Firma 2: Medico Veterinario Zootecnista (MVZ)
      Documento.setDrawColor(...ColorBorde);
      Documento.setLineWidth(0.3);
      Documento.line(PosXFirma2, PosicionFirmasY + 22, PosXFirma2 + AnchoBloqueFirma, PosicionFirmasY + 22);

      Documento.setFont('helvetica', 'bold');
      Documento.setFontSize(7.5);
      Documento.setTextColor(...ColorTextoOscuro);
      Documento.text('MEDICO VETERINARIO ZOOTECNISTA (MVZ)', PosXFirma2, PosicionFirmasY + 26);
      Documento.setFont('helvetica', 'normal');
      Documento.setFontSize(6.5);
      Documento.setTextColor(...ColorTextoMuted);
      Documento.text('Dictamen Sanitario y Sanidad Animal AgroBovino', PosXFirma2, PosicionFirmasY + 30);

      // Pie de Pagina 2
      DibujarPiePagina(2, 2);

      // Guardar y descargar PDF
      const FechaLimpia = FechaActual.toISOString().split('T')[0];
      const NombreLimpio = NombreSitio.replace(/[^a-zA-Z0-9]/g, '_');
      const NombreArchivo = `Informe_Ganadero_Mensual_${NombreLimpio}_${FechaLimpia}.pdf`;

      Documento.save(NombreArchivo);
      return { Exito: true, NombreArchivo };
    } catch (ErrorPdf) {
      console.error('Error al generar informe PDF:', ErrorPdf);
      throw new Error(`Fallo al generar informe ganadero en PDF: ${ErrorPdf.message}`);
    }
  },
};
