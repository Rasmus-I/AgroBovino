// AgroBovino - Servidor de Alta Integridad con Base de Datos SQLite Nativa
// Arquitectura Hibrida: Persistencia Local SQLite + Integracion Cloud Supabase PostgreSQL
// Reglas de Codificacion NASA: PascalCase estricto, sin guiones bajos, sin tildes, cero bloat

import express, { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { DatabaseSync } from 'node:sqlite';
import pg from 'pg';
import os from 'os';
import {
  SitioDemostrativo,
  BovinosDemostrativos,
  AlimentosDemostrativos,
  FinanzasDemostrativas,
  VentasLecheDemostrativas,
} from './src/constantes/DatosFincaDemostrativa.js';

const FilenameActual = fileURLToPath(import.meta.url);
const DirectorioActual = path.dirname(FilenameActual);
const DirectorioBase = DirectorioActual.endsWith('dist-server') ? path.join(DirectorioActual, '..') : DirectorioActual;
const DirectorioDatos = process.env.DIRECTORIO_DATOS || DirectorioBase;
const RutaBaseDatosSqlite = path.join(DirectorioDatos, 'AgroBovinoDatos.db');

// ----------------- INICIALIZACION DE SQLITE NATIVA (CERO DEPENDENCIAS EXTERNAS) -----------------
const BaseDatos = new DatabaseSync(RutaBaseDatosSqlite);

// Habilitar modo WAL (Write-Ahead Logging) y claves foraneas
BaseDatos.exec('PRAGMA journal_mode = WAL;');
BaseDatos.exec('PRAGMA foreign_keys = ON;');

// 1. Creacion o Actualizacion de Tablas Relacionales
BaseDatos.exec(`
  CREATE TABLE IF NOT EXISTS Sitios (
    IdSitio TEXT PRIMARY KEY,
    NombreSitio TEXT NOT NULL,
    UbicacionGeografica TEXT,
    SuperficieHectareas REAL DEFAULT 0.0,
    FechaCreacion TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS Usuarios (
    IdUsuario TEXT PRIMARY KEY,
    NombreUsuario TEXT UNIQUE,
    CorreoElectronico TEXT UNIQUE NOT NULL,
    ClaveAcceso TEXT NOT NULL DEFAULT '',
    NombreCompleto TEXT NOT NULL,
    RolUsuario TEXT NOT NULL DEFAULT 'Operador',
    IdSitioPredeterminado TEXT,
    Activo INTEGER DEFAULT 0,
    FechaCreacion TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS Bovinos (
    IdArete TEXT PRIMARY KEY,
    IdSitio TEXT NOT NULL DEFAULT 'SITIO-01',
    NombreApodo TEXT,
    UbicacionCorral TEXT NOT NULL,
    PesoActualKilogramos REAL NOT NULL,
    DatosBiologicosJson TEXT NOT NULL,
    ComposicionRazaJson TEXT NOT NULL,
    EstadoSaludJson TEXT NOT NULL,
    FechaRegistro TEXT NOT NULL,
    OrigenTipo TEXT NOT NULL DEFAULT 'NacidoEnFinca',
    OrigenLugar TEXT NOT NULL DEFAULT 'Finca Matriz',
    FechaIngresoOProcedencia TEXT NOT NULL DEFAULT '',
    CostoCompraLempiras REAL DEFAULT 0.0
  );

  CREATE TABLE IF NOT EXISTS OperacionesTraslado (
    IdOperacion INTEGER PRIMARY KEY AUTOINCREMENT,
    IdSitio TEXT NOT NULL DEFAULT 'SITIO-01',
    IdArete TEXT NOT NULL,
    Origen TEXT NOT NULL,
    Destino TEXT NOT NULL,
    FechaTraslado TEXT NOT NULL,
    ProveedorTransporte TEXT NOT NULL,
    Destinatario TEXT NOT NULL,
    FechaEntregaEsperada TEXT NOT NULL,
    FOREIGN KEY (IdArete) REFERENCES Bovinos (IdArete) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS TransaccionesComerciales (
    IdTransaccion INTEGER PRIMARY KEY AUTOINCREMENT,
    IdSitio TEXT NOT NULL DEFAULT 'SITIO-01',
    IdArete TEXT NOT NULL,
    TipoTransaccion TEXT NOT NULL,
    Precio REAL NOT NULL,
    Fecha TEXT NOT NULL,
    ProveedorOComprador TEXT NOT NULL,
    FOREIGN KEY (IdArete) REFERENCES Bovinos (IdArete) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS RegistrosAlimentacion (
    IdAlimento TEXT PRIMARY KEY,
    IdSitio TEXT NOT NULL DEFAULT 'SITIO-01',
    NombreInsumo TEXT NOT NULL,
    TipoCategoria TEXT NOT NULL,
    StockDisponibleKilogramos REAL NOT NULL,
    CostoPorKilogramo REAL NOT NULL,
    RacionDiariaKilogramos REAL NOT NULL,
    LoteAsignado TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS ConsumosAlimentacion (
    IdConsumo INTEGER PRIMARY KEY AUTOINCREMENT,
    IdSitio TEXT NOT NULL DEFAULT 'SITIO-01',
    IdAlimento TEXT NOT NULL,
    CantidadKilogramosConsumida REAL NOT NULL,
    FechaConsumo TEXT NOT NULL,
    Observaciones TEXT,
    FOREIGN KEY (IdAlimento) REFERENCES RegistrosAlimentacion (IdAlimento) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS RazasCatalogo (
    NombreRaza TEXT PRIMARY KEY,
    Descripcion TEXT,
    Categoria TEXT,
    EsPersonalizada INTEGER DEFAULT 0,
    FechaCreacion TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS Configuracion (
    Clave TEXT PRIMARY KEY,
    Valor TEXT NOT NULL,
    FechaActualizacion TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS RegistrosFinancierosFinca (
    IdFinanza TEXT PRIMARY KEY,
    IdSitio TEXT NOT NULL DEFAULT 'SITIO-01',
    Tipo TEXT NOT NULL,
    Categoria TEXT NOT NULL,
    Descripcion TEXT NOT NULL,
    Monto REAL NOT NULL,
    Fecha TEXT NOT NULL,
    Referencia TEXT
  );

  CREATE TABLE IF NOT EXISTS RegistrosVentaLeche (
    IdLeche TEXT PRIMARY KEY,
    IdSitio TEXT NOT NULL DEFAULT 'SITIO-01',
    Fecha TEXT NOT NULL,
    LitrosVendidos REAL NOT NULL,
    PrecioPorLitro REAL NOT NULL,
    TotalLempiras REAL NOT NULL,
    Comprador TEXT NOT NULL,
    Observaciones TEXT
  );

  CREATE TABLE IF NOT EXISTS SesionesActivas (
    IdSesion TEXT PRIMARY KEY,
    IdUsuario TEXT NOT NULL,
    NombreUsuario TEXT NOT NULL,
    NombreCompleto TEXT NOT NULL,
    RolUsuario TEXT NOT NULL,
    DireccionIp TEXT NOT NULL,
    EsRadminVpn INTEGER DEFAULT 0,
    Dispositivo TEXT NOT NULL,
    FechaInicio TEXT NOT NULL,
    UltimaActividad TEXT NOT NULL,
    Activa INTEGER DEFAULT 1,
    FOREIGN KEY (IdUsuario) REFERENCES Usuarios (IdUsuario) ON DELETE CASCADE
  );
`);

// Migracion segura: verificar si IdSitio existe en tablas existentes
function AsegurarColumna(NombreTabla: string, NombreColumna: string, DefinicionTipo: string) {
  try {
    const Columnas = BaseDatos.prepare(`PRAGMA table_info(${NombreTabla})`).all() as any[];
    const Existe = Columnas.some(C => C.name === NombreColumna);
    if (!Existe) {
      BaseDatos.exec(`ALTER TABLE ${NombreTabla} ADD COLUMN ${NombreColumna} ${DefinicionTipo};`);
    }
  } catch (ErrorMigracion) {
    console.warn(`Aviso de verificacion de columna ${NombreColumna} en ${NombreTabla}:`, ErrorMigracion);
  }
}

AsegurarColumna('Usuarios', 'NombreUsuario', "TEXT");
AsegurarColumna('Usuarios', 'FechaCreacion', "TEXT");
AsegurarColumna('Bovinos', 'IdSitio', "TEXT NOT NULL DEFAULT 'SITIO-01'");
AsegurarColumna('Bovinos', 'OrigenTipo', "TEXT NOT NULL DEFAULT 'NacidoEnFinca'");
AsegurarColumna('Bovinos', 'OrigenLugar', "TEXT NOT NULL DEFAULT 'Finca Matriz'");
AsegurarColumna('Bovinos', 'FechaIngresoOProcedencia', "TEXT NOT NULL DEFAULT ''");
AsegurarColumna('Bovinos', 'CostoCompraLempiras', "REAL DEFAULT 0.0");
AsegurarColumna('OperacionesTraslado', 'IdSitio', "TEXT NOT NULL DEFAULT 'SITIO-01'");
AsegurarColumna('TransaccionesComerciales', 'IdSitio', "TEXT NOT NULL DEFAULT 'SITIO-01'");
AsegurarColumna('RegistrosAlimentacion', 'IdSitio', "TEXT NOT NULL DEFAULT 'SITIO-01'");
AsegurarColumna('ConsumosAlimentacion', 'IdSitio', "TEXT NOT NULL DEFAULT 'SITIO-01'");

// Asegurar las cuentas base del sistema: admin@finca.com (Administrador) y qkthr@finca.com (QKTHR)
try {
  // 1. Asegurar cuenta Administrador principal (sin clave por defecto para forzar configuracion)
  const ConsultaAdmin = BaseDatos.prepare('SELECT * FROM Usuarios WHERE IdUsuario = ? OR LOWER(CorreoElectronico) = ?');
  const AdminExistente = ConsultaAdmin.get('USR-ADMIN', 'admin@finca.com') as any;

  if (AdminExistente) {
    BaseDatos.prepare(`
      UPDATE Usuarios 
      SET NombreUsuario = 'admin', 
          CorreoElectronico = 'admin@finca.com', 
          NombreCompleto = 'Administrador Principal', 
          RolUsuario = 'Administrador', 
          ClaveAcceso = '', 
          Activo = 1 
      WHERE IdUsuario = ?
    `).run(AdminExistente.IdUsuario);
  } else {
    BaseDatos.prepare(`
      INSERT INTO Usuarios (IdUsuario, NombreUsuario, CorreoElectronico, ClaveAcceso, NombreCompleto, RolUsuario, IdSitioPredeterminado, Activo, FechaCreacion)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run('USR-ADMIN', 'admin', 'admin@finca.com', '', 'Administrador Principal', 'Administrador', 'SITIO-01', 1, new Date().toISOString());
  }

  // 2. Asegurar cuenta QKTHR separada
  const ConsultaQkthr = BaseDatos.prepare('SELECT * FROM Usuarios WHERE IdUsuario = ? OR LOWER(CorreoElectronico) = ? OR LOWER(NombreUsuario) = ?');
  const QkthrExistente = ConsultaQkthr.get('USR-QKTHR', 'qkthr@finca.com', 'qkthr') as any;

  if (QkthrExistente) {
    BaseDatos.prepare(`
      UPDATE Usuarios 
      SET NombreUsuario = 'qkthr', 
          CorreoElectronico = 'qkthr@finca.com', 
          NombreCompleto = 'QKTHR Ganadero', 
          RolUsuario = 'Ganadero', 
          Activo = 1 
      WHERE IdUsuario = ?
    `).run(QkthrExistente.IdUsuario);
  } else {
    BaseDatos.prepare(`
      INSERT INTO Usuarios (IdUsuario, NombreUsuario, CorreoElectronico, ClaveAcceso, NombreCompleto, RolUsuario, IdSitioPredeterminado, Activo, FechaCreacion)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run('USR-QKTHR', 'qkthr', 'qkthr@finca.com', '', 'QKTHR Ganadero', 'Ganadero', 'SITIO-01', 1, new Date().toISOString());
  }
} catch (ErrorAsegurarUsuarios) {
  console.warn('Aviso al configurar cuentas iniciales:', ErrorAsegurarUsuarios);
}

// Indices para optimizacion de consultas
BaseDatos.exec(`
  CREATE INDEX IF NOT EXISTS IndiceBovinosSitio ON Bovinos(IdSitio);
  CREATE INDEX IF NOT EXISTS IndiceBovinosUbicacion ON Bovinos(UbicacionCorral);
  CREATE INDEX IF NOT EXISTS IndiceAlimentacionSitio ON RegistrosAlimentacion(IdSitio);
  CREATE INDEX IF NOT EXISTS IndiceTrasladosSitio ON OperacionesTraslado(IdSitio);
  CREATE INDEX IF NOT EXISTS IndiceTransaccionesSitio ON TransaccionesComerciales(IdSitio);
  CREATE UNIQUE INDEX IF NOT EXISTS IndiceUsuariosNombre ON Usuarios(NombreUsuario);
`);

// Sembrado Inicial de Sitios
const ConsultaSitios = BaseDatos.prepare('SELECT COUNT(*) as Conteo FROM Sitios');
const ConteoSitios = (ConsultaSitios.get() as { Conteo: number }).Conteo;

if (ConteoSitios === 0) {
  const InsertarSitio = BaseDatos.prepare(`
    INSERT INTO Sitios (IdSitio, NombreSitio, UbicacionGeografica, SuperficieHectareas, FechaCreacion)
    VALUES (?, ?, ?, ?, ?)
  `);
  InsertarSitio.run('SITIO-01', 'Rancho Santa Fe - Matriz', 'Zona Valle Central, Sector 4', 240.5, '2023-01-01');
  InsertarSitio.run('SITIO-02', 'Hacienda San Jose - Engorde', 'Zona Altiplano Norte, Km 18', 180.0, '2023-03-15');
}

// Sembrado Inicial: el Ganadero controla la asignacion de administradores
const ConsultaUsuarios = BaseDatos.prepare('SELECT COUNT(*) as Conteo FROM Usuarios');
const ConteoUsuarios = (ConsultaUsuarios.get() as { Conteo: number }).Conteo;

if (ConteoUsuarios === 0) {
  const InsertarUsuario = BaseDatos.prepare(`
    INSERT INTO Usuarios (IdUsuario, NombreUsuario, CorreoElectronico, ClaveAcceso, NombreCompleto, RolUsuario, IdSitioPredeterminado, Activo, FechaCreacion)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  // Ganadero predeterminado sin contrasena para primer acceso
  InsertarUsuario.run(
    'USR-ADMIN',
    'qkthr',
    'admin@agrobovino.local',
    '',
    'Administrador Principal',
    'Ganadero',
    'SITIO-01',
    1,
    new Date().toISOString()
  );
}

// Sembrado de Datos de Bovinos y Alimentos para SITIO-01 si esta vacio
const ConsultaConteoBovinos = BaseDatos.prepare('SELECT COUNT(*) as Conteo FROM Bovinos');
const ResultadoConteo = ConsultaConteoBovinos.get() as { Conteo: number };

if (ResultadoConteo.Conteo === 0) {
  BaseDatos.exec('BEGIN TRANSACTION;');

  const InsertarAlimento = BaseDatos.prepare(`
    INSERT INTO RegistrosAlimentacion (IdAlimento, IdSitio, NombreInsumo, TipoCategoria, StockDisponibleKilogramos, CostoPorKilogramo, RacionDiariaKilogramos, LoteAsignado)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  InsertarAlimento.run('ALM-01', 'SITIO-01', 'Heno de Alfalfa Premium', 'Forraje', 12500.0, 4.5, 12.0, 'Lote General 1');
  InsertarAlimento.run('ALM-02', 'SITIO-01', 'Ensilado de Maiz', 'Forraje', 28000.0, 2.8, 18.0, 'Lote Vacas Productoras');
  InsertarAlimento.run('ALM-03', 'SITIO-01', 'Concentrado Proteico 18%', 'Concentrado', 6400.0, 9.2, 4.5, 'Lote Terneros Crecimiento');
  InsertarAlimento.run('ALM-04', 'SITIO-01', 'Sales Minerales Bovinas', 'Mineral', 1200.0, 18.5, 0.15, 'Todos los Lotes');
  InsertarAlimento.run('ALM-05', 'SITIO-02', 'Pasto Guinea Seco', 'Forraje', 8500.0, 3.2, 10.0, 'Lote Engorde Norte');

  const InsertarBovino = BaseDatos.prepare(`
    INSERT INTO Bovinos (IdArete, IdSitio, NombreApodo, UbicacionCorral, PesoActualKilogramos, DatosBiologicosJson, ComposicionRazaJson, EstadoSaludJson, FechaRegistro)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  InsertarBovino.run(
    'BOV-101',
    'SITIO-01',
    'La Consentida',
    'Potrero Norte 3',
    520.0,
    JSON.stringify({
      Sexo: 'Hembra',
      FechaNacimiento: '2023-03-15',
      EtapaEtaria: 'Vaca',
      Temperamento: ['Tranquila', 'Docil', 'Mansa'],
    }),
    JSON.stringify({
      EsMestizo: false,
      RazaEspecifica: 'Angus',
      PorcentajesMestizaje: { Angus: 100 },
    }),
    JSON.stringify({
      CondicionActual: 'Vivo',
      CondicionMedica: 'Sano',
      TipoEnfermedad: 'N/A',
      CondicionFisica: 4,
      EstadoReproductivo: {
        EstadoReproductivo: 'Embarazo',
        DuracionEmbarazoMeses: 6,
      },
    }),
    '2023-04-01'
  );

  InsertarBovino.run(
    'BOV-202',
    'SITIO-01',
    'General',
    'Corral Reproduccion 1',
    780.0,
    JSON.stringify({
      Sexo: 'Macho',
      FechaNacimiento: '2022-08-10',
      EtapaEtaria: 'Toro',
      Temperamento: ['Lider', 'Vigilante', 'Imponente'],
    }),
    JSON.stringify({
      EsMestizo: true,
      RazaEspecifica: 'Mestizo',
      PorcentajesMestizaje: { Brahman: 50, Simmental: 50 },
    }),
    JSON.stringify({
      CondicionActual: 'Vivo',
      CondicionMedica: 'Sano',
      TipoEnfermedad: 'N/A',
      CondicionFisica: 5,
      EstadoReproductivo: {
        EstadoReproductivo: 'Fertil',
      },
    }),
    '2022-09-01'
  );

  InsertarBovino.run(
    'BOV-303',
    'SITIO-01',
    'Lucero',
    'Corral Cuarentena',
    310.0,
    JSON.stringify({
      Sexo: 'Macho',
      FechaNacimiento: '2024-01-20',
      EtapaEtaria: 'Novillo',
      Temperamento: ['Curioso', 'Energetico'],
    }),
    JSON.stringify({
      EsMestizo: false,
      RazaEspecifica: 'Hereford',
      PorcentajesMestizaje: { Hereford: 100 },
    }),
    JSON.stringify({
      CondicionActual: 'Vivo',
      CondicionMedica: 'Enfermo',
      TipoEnfermedad: 'Neumonia Bovina Leve',
      CondicionFisica: 3,
      EstadoReproductivo: {
        EstadoReproductivo: 'Fertil',
      },
    }),
    '2024-02-12'
  );

  // Bovino de prueba asignado estrictamente a SITIO-02
  InsertarBovino.run(
    'BOV-404',
    'SITIO-02',
    'Relampago',
    'Lote Engorde A',
    640.0,
    JSON.stringify({
      Sexo: 'Macho',
      FechaNacimiento: '2023-01-10',
      EtapaEtaria: 'Novillo',
      Temperamento: ['Agil', 'Alerta'],
    }),
    JSON.stringify({
      EsMestizo: false,
      RazaEspecifica: 'Charolais',
      PorcentajesMestizaje: { Charolais: 100 },
    }),
    JSON.stringify({
      CondicionActual: 'Vivo',
      CondicionMedica: 'Sano',
      TipoEnfermedad: 'N/A',
      CondicionFisica: 5,
      EstadoReproductivo: {
        EstadoReproductivo: 'Fertil',
      },
    }),
    '2023-02-01'
  );

  BaseDatos.exec('COMMIT;');
}

// Sembrado de Razas en Catalogo
try {
  const ConsultaRazas = BaseDatos.prepare('SELECT COUNT(*) as Conteo FROM RazasCatalogo');
  const ConteoRazas = (ConsultaRazas.get() as { Conteo: number }).Conteo;

  if (ConteoRazas === 0) {
    const InsertarRaza = BaseDatos.prepare(`
      INSERT OR IGNORE INTO RazasCatalogo (NombreRaza, Descripcion, Categoria, EsPersonalizada, FechaCreacion)
      VALUES (?, ?, ?, ?, ?)
    `);
    const RazasBase = [
      ['Angus', 'Excelente marmoleo, precocidad y fertilidad sin cuernos.', 'Carne', 0],
      ['Brahman', 'Gran resistencia al calor, parasitos y condiciones rusticas.', 'Cebu Tropical', 0],
      ['Hereford', 'Docilidad, gran conversion alimenticia y adaptabilidad climatica.', 'Carne', 0],
      ['Holstein', 'Raza lechera lider a nivel mundial en volumen de produccion.', 'Leche', 0],
      ['Simmental', 'Alto rendimiento tanto en produccion lactea como en carne magra.', 'Doble Proposito', 0],
      ['Charolais', 'Gran musculatura, rápido crecimiento y excelente rendimiento en canal.', 'Carne', 0],
      ['Gyr', 'Cebuino de alta produccion lechera adaptado al tropico calido.', 'Cebu Lechero', 0],
      ['Nelore', 'Extrema rusticidad, longevidad y eficiencia en pasturas pobres.', 'Cebu Carne', 0],
      ['Criollo', 'Patrimonio genetico rustico, adaptado a cualquier terreno y clima.', 'Doble Proposito', 0],
      ['Brangus', 'Cruce estabilizado (3/8 Brahman + 5/8 Angus) de alta calidad.', 'Sintetica Carne', 0],
      ['Braford', 'Cruce estabilizado (3/8 Brahman + 5/8 Hereford) de gran fertilidad.', 'Sintetica Carne', 0],
      ['Senepol', 'Bos taurus de pelo corto (gen slick), manso y muy tierno.', 'Carne Tropical', 0],
      ['Jersey', 'Alta concentracion de grasa y proteina butiromica en leche.', 'Leche', 0],
      ['Pardo Suizo', 'Optima relacion solida en leche y buena conformacion corporal.', 'Doble Proposito', 0],
      ['Limousin', 'Carne magra de muy bajo contenido de grasa y excelente rendimiento.', 'Carne', 0],
      ['Wagyu', 'Insuperable infiltracion de grasa intramuscular (Kobe/marmoleo).', 'Carne Gourmet', 0],
      ['Girolando', 'Sintetica lechera tropical (5/8 Holstein + 3/8 Gyr).', 'Sintetica Leche', 0],
      ['Beefmaster', 'Creada bajo 6 principios de adaptabilidad y carne.', 'Compuesta Carne', 0],
      ['Santa Gertrudis', '5/8 Shorthorn + 3/8 Brahman, resistente y adaptable.', 'Compuesta Carne', 0],
      ['Sardo Negro', 'Cebu mexicano blanco con manchas negras, rústico y lechero.', 'Cebu Doble Proposito', 0],
      ['Guzera', 'Raza milenaria de imponente cornamenta, doble aptitud y rusticidad.', 'Cebu Doble Proposito', 0],
      ['Blanco Orejinegro', 'Criollo colombiano tolerante a ectoparasitos.', 'Criollo Autoctono', 0],
      ['Normando', 'Francia: Leche con caseina kappa BB ideal para quesos finos.', 'Doble Proposito', 0],
      ['Montbeliarde', 'Alta fertilidad, salud de ubre y conversion forrajera.', 'Doble Proposito', 0],
      ['Romosinuano', 'Criollo topo de excelente calidad de carne en pasturas tropicales.', 'Criollo Carne', 0],
      ['Azul Belga', 'Hipertrofia muscular natural, rendimiento en canal superior al 70%.', 'Carne Doble Musculo', 0],
    ];

    const FechaHoy = new Date().toISOString().split('T')[0];
    for (const [Nombre, Desc, Cat, Esp] of RazasBase) {
      InsertarRaza.run(Nombre, Desc, Cat, Esp, FechaHoy);
    }
  }
} catch (ErrorRazas) {
  console.warn('Aviso de sembrado de razas:', ErrorRazas);
}

// Sembrado Inicial de Configuracion del Sistema (Honduras por defecto)
try {
  const InsertarConfig = BaseDatos.prepare(`
    INSERT OR IGNORE INTO Configuracion (Clave, Valor, FechaActualizacion)
    VALUES (?, ?, ?)
  `);
  const FechaHoyIso = new Date().toISOString();
  InsertarConfig.run('SimboloMoneda', 'L', FechaHoyIso);
  InsertarConfig.run('NombreMoneda', 'Lempira Hondureño', FechaHoyIso);
  InsertarConfig.run('UmbralAlertaStock', '1000', FechaHoyIso);
  InsertarConfig.run('NombreFinca', 'Hacienda Ganadera El Paraíso', FechaHoyIso);
  InsertarConfig.run('UnidadPeso', 'kg', FechaHoyIso);
} catch (ErrorCfg) {
  console.warn('Aviso de sembrado de configuracion:', ErrorCfg);
}

// Sembrado Inicial de Finanzas de la Finca y Venta de Leche
try {
  const ConteoFinanzas = (BaseDatos.prepare('SELECT COUNT(*) as Conteo FROM RegistrosFinancierosFinca').get() as { Conteo: number }).Conteo;
  if (ConteoFinanzas === 0) {
    const InsertarFinanza = BaseDatos.prepare(`
      INSERT INTO RegistrosFinancierosFinca (IdFinanza, IdSitio, Tipo, Categoria, Descripcion, Monto, Fecha, Referencia)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const HoyStr = new Date().toISOString().split('T')[0];
    const AyerStr = new Date(Date.now() - 86400000 * 2).toISOString().split('T')[0];
    const SemanaStr = new Date(Date.now() - 86400000 * 5).toISOString().split('T')[0];

    // Ingresos iniciales
    InsertarFinanza.run('FIN-01', 'SITIO-01', 'Ingreso', 'VentaLeche', 'Venta quincenal de leche a quesería local', 12450.00, HoyStr, 'Recibo Quesera #104');
    InsertarFinanza.run('FIN-02', 'SITIO-01', 'Ingreso', 'VentaGanado', 'Venta de novillo mestizo en báscula (410 kg)', 18860.00, AyerStr, 'Guía de Traslado #88');
    
    // Egresos iniciales
    InsertarFinanza.run('FIN-03', 'SITIO-01', 'Egreso', 'Alimentacion', '2 sacos de sal mineralizada 8% fósforo', 1300.00, SemanaStr, 'Agropecuaria Valle');
    InsertarFinanza.run('FIN-04', 'SITIO-01', 'Egreso', 'Sanidad', 'Frasco de desparasitante oral y vitaminas ADE', 750.00, AyerStr, 'Farmacia Veterinaria');
    InsertarFinanza.run('FIN-05', 'SITIO-01', 'Egreso', 'ManoDeObra', 'Jornales de limpieza de potreros y picado de pasto', 2500.00, HoyStr, 'Planilla de campo');
    InsertarFinanza.run('FIN-06', 'SITIO-01', 'Egreso', 'Mantenimiento', 'Rollos de alambre de púas y grapas para cercas', 1850.00, SemanaStr, 'Ferretería Rural');
  }

  const ConteoLeche = (BaseDatos.prepare('SELECT COUNT(*) as Conteo FROM RegistrosVentaLeche').get() as { Conteo: number }).Conteo;
  if (ConteoLeche === 0) {
    const InsertarLeche = BaseDatos.prepare(`
      INSERT INTO RegistrosVentaLeche (IdLeche, IdSitio, Fecha, LitrosVendidos, PrecioPorLitro, TotalLempiras, Comprador, Observaciones)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const HoyStr = new Date().toISOString().split('T')[0];
    const AyerStr = new Date(Date.now() - 86400000).toISOString().split('T')[0];
    const AntierStr = new Date(Date.now() - 86400000 * 2).toISOString().split('T')[0];
    const Hace3DiasStr = new Date(Date.now() - 86400000 * 3).toISOString().split('T')[0];

    InsertarLeche.run('LCH-01', 'SITIO-01', Hace3DiasStr, 145.0, 13.50, 1957.50, 'Camión Recolector Lacthosa', 'Ordeño matutino completo');
    InsertarLeche.run('LCH-02', 'SITIO-01', AntierStr, 152.0, 13.50, 2052.00, 'Camión Recolector Lacthosa', 'Leche de primera calidad');
    InsertarLeche.run('LCH-03', 'SITIO-01', AyerStr, 148.5, 13.50, 2004.75, 'Camión Recolector Lacthosa', 'Densidad óptima');
    InsertarLeche.run('LCH-04', 'SITIO-01', HoyStr, 155.0, 13.50, 2092.50, 'Quesería Don Ramón', 'Entrega directa de fin de semana');
  }
} catch (ErrorFinanzasSeed) {
  console.warn('Aviso de sembrado de finanzas de finca:', ErrorFinanzasSeed);
}

// ----------------- SEMBRADO AUTOMATICO DE FINCA DEMOSTRATIVA (SITIO-03) -----------------
try {
  // 1. Asegurar registro del Sitio Demostrativo
  const ConsultaFincaDemo = BaseDatos.prepare('SELECT IdSitio FROM Sitios WHERE IdSitio = ?');
  const FincaDemoExistente = ConsultaFincaDemo.get(SitioDemostrativo.IdSitio);

  if (!FincaDemoExistente) {
    BaseDatos.prepare(`
      INSERT INTO Sitios (IdSitio, NombreSitio, UbicacionGeografica, SuperficieHectareas, FechaCreacion)
      VALUES (?, ?, ?, ?, ?)
    `).run(
      SitioDemostrativo.IdSitio,
      SitioDemostrativo.NombreSitio,
      SitioDemostrativo.UbicacionGeografica,
      SitioDemostrativo.SuperficieHectareas,
      SitioDemostrativo.FechaCreacion
    );
  }

  // 2. Asegurar insercion de los 32 Bovinos Demostrativos
  BaseDatos.exec('BEGIN TRANSACTION;');

  const InsertarBovinoDemo = BaseDatos.prepare(`
    INSERT OR IGNORE INTO Bovinos (
      IdArete, IdSitio, NombreApodo, UbicacionCorral, PesoActualKilogramos, 
      DatosBiologicosJson, ComposicionRazaJson, EstadoSaludJson, FechaRegistro,
      OrigenTipo, OrigenLugar, FechaIngresoOProcedencia, CostoCompraLempiras
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const B of BovinosDemostrativos) {
    InsertarBovinoDemo.run(
      B.IdArete,
      B.IdSitio,
      B.NombreApodo,
      B.UbicacionCorral,
      B.PesoActualKilogramos,
      JSON.stringify(B.DatosBiologicos),
      JSON.stringify(B.ComposicionRaza),
      JSON.stringify(B.EstadoSalud),
      B.FechaRegistro,
      B.OrigenTipo || 'NacidoEnFinca',
      B.OrigenLugar || 'Rancho San Francisco',
      B.FechaIngresoOProcedencia || B.FechaRegistro,
      B.CostoCompraLempiras || 0.0
    );
  }

  // 3. Asegurar Alimentos de la Finca Demostrativa
  const InsertarAlimentoDemo = BaseDatos.prepare(`
    INSERT OR IGNORE INTO RegistrosAlimentacion (
      IdAlimento, IdSitio, NombreInsumo, TipoCategoria, StockDisponibleKilogramos, CostoPorKilogramo, RacionDiariaKilogramos, LoteAsignado
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const A of AlimentosDemostrativos) {
    InsertarAlimentoDemo.run(
      A.IdAlimento,
      A.IdSitio,
      A.NombreInsumo,
      A.TipoCategoria,
      A.StockDisponibleKilogramos,
      A.CostoPorKilogramo,
      A.RacionDiariaKilogramos,
      A.LoteAsignado
    );
  }

  // 4. Asegurar Finanzas de la Finca Demostrativa
  const InsertarFinanzaDemo = BaseDatos.prepare(`
    INSERT OR IGNORE INTO RegistrosFinancierosFinca (
      IdFinanza, IdSitio, Tipo, Categoria, Descripcion, Monto, Fecha, Referencia
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const F of FinanzasDemostrativas) {
    InsertarFinanzaDemo.run(
      F.IdFinanza,
      F.IdSitio,
      F.Tipo,
      F.Categoria,
      F.Descripcion,
      F.Monto,
      F.Fecha,
      F.Referencia
    );
  }

  // 5. Asegurar Ventas de Leche de la Finca Demostrativa
  const InsertarLecheDemo = BaseDatos.prepare(`
    INSERT OR IGNORE INTO RegistrosVentaLeche (
      IdLeche, IdSitio, Fecha, LitrosVendidos, PrecioPorLitro, TotalLempiras, Comprador, Observaciones
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const L of VentasLecheDemostrativas) {
    InsertarLecheDemo.run(
      L.IdLeche,
      L.IdSitio,
      L.Fecha,
      L.LitrosVendidos,
      L.PrecioPorLitro,
      L.TotalLempiras,
      L.Comprador,
      L.Observaciones
    );
  }

  BaseDatos.exec('COMMIT;');
  console.log(`[Sembrado] Finca Demostrativa lista con ${BovinosDemostrativos.length} bovinos.`);
} catch (ErrorSembradoDemo) {
  try { BaseDatos.exec('ROLLBACK;'); } catch {}
  console.warn('Aviso de sembrado de finca demostrativa:', ErrorSembradoDemo);
}

// ----------------- SERVIDOR EXPRESS Y RUTAS API REST -----------------
function ExtraerDireccionIp(Peticion: Request): { Ip: string; EsRadminVpn: boolean } {
  let Ip = (Peticion.headers['x-forwarded-for'] || Peticion.socket.remoteAddress || '').toString();
  if (Ip.includes(',')) {
    Ip = Ip.split(',')[0].trim();
  }
  if (Ip.startsWith('::ffff:')) {
    Ip = Ip.replace('::ffff:', '');
  }
  if (Ip === '::1' || Ip === '127.0.0.1') {
    return { Ip: '127.0.0.1 (Localhost)', EsRadminVpn: false };
  }
  const EsRadmin = Ip.startsWith('26.');
  return { Ip: Ip || 'Desconocida', EsRadminVpn: EsRadmin };
}

function ExtraerDispositivo(UserAgent: string | undefined): string {
  const Ua = (UserAgent || '').toLowerCase();
  let So = 'Web';
  if (Ua.includes('windows')) So = 'Windows';
  else if (Ua.includes('android')) So = 'Android';
  else if (Ua.includes('iphone') || Ua.includes('ipad')) So = 'iOS (Apple)';
  else if (Ua.includes('macintosh') || Ua.includes('mac os')) So = 'macOS';
  else if (Ua.includes('linux')) So = 'Linux';

  let Navegador = 'Navegador';
  if (Ua.includes('edg')) Navegador = 'Edge';
  else if (Ua.includes('chrome')) Navegador = 'Chrome';
  else if (Ua.includes('firefox')) Navegador = 'Firefox';
  else if (Ua.includes('safari') && !Ua.includes('chrome')) Navegador = 'Safari';

  return `${Navegador} (${So})`;
}

function ObtenerEnlacesRedServidor(PuertoServidor: number) {
  const Interfaces = os.networkInterfaces();
  const Enlaces: any = {
    Puerto: PuertoServidor,
    Localhost: `http://localhost:${PuertoServidor}`,
    RadminVpn: [] as Array<{ Interfaz: string; Ip: string; Url: string }>,
    RedLocal: [] as Array<{ Interfaz: string; Ip: string; Url: string }>,
    Otras: [] as Array<{ Interfaz: string; Ip: string; Url: string }>
  };

  for (const [NombreInterfaz, ListaIps] of Object.entries(Interfaces)) {
    if (!ListaIps) continue;
    for (const IpInfo of ListaIps) {
      if (IpInfo.family === 'IPv4' || (IpInfo as any).family === 4) {
        if (IpInfo.internal) continue;

        const Ip = IpInfo.address;
        const NombreLower = NombreInterfaz.toLowerCase();
        const ObjetoEnlace = {
          Interfaz: NombreInterfaz,
          Ip: Ip,
          Url: `http://${Ip}:${PuertoServidor}`
        };

        if (Ip.startsWith('26.') || NombreLower.includes('radmin') || NombreLower.includes('famatech')) {
          Enlaces.RadminVpn.push(ObjetoEnlace);
        } else if (Ip.startsWith('192.168.') || Ip.startsWith('10.') || Ip.startsWith('172.')) {
          Enlaces.RedLocal.push(ObjetoEnlace);
        } else {
          Enlaces.Otras.push(ObjetoEnlace);
        }
      }
    }
  }
  return Enlaces;
}

async function IniciarServidor() {
  const AplicacionServidor = express();
  const Puerto = Number(process.env.PORT || process.env.PUERTO || 3000);

  AplicacionServidor.use(express.json({ limit: '10mb' }));

  // ============================================================================
  // 1. ENDPOINTS DE AUTENTICACION Y CONTROL DE USUARIOS
  // ============================================================================

  // Inicio de Sesion: Permite ingresar con Correo Electronico O Nombre de Usuario
  AplicacionServidor.post('/api/v1/autenticacion/iniciarsesion', (Peticion: Request, Respuesta: Response) => {
    const { CorreoElectronico, NombreUsuario, IdentificadorAcceso, ClaveAcceso } = Peticion.body;
    const Identificador = (IdentificadorAcceso || NombreUsuario || CorreoElectronico || '').toString().trim();

    if (!Identificador) {
      return Respuesta.status(400).json({ Mensaje: 'Correo electronico o nombre de usuario requerido' });
    }

    const TerminoLimpio = Identificador.toLowerCase();
    const Consulta = BaseDatos.prepare(`
      SELECT * FROM Usuarios 
      WHERE LOWER(CorreoElectronico) = ? OR LOWER(NombreUsuario) = ?
    `);
    const Usuario = Consulta.get(TerminoLimpio, TerminoLimpio) as any;

    if (!Usuario) {
      return Respuesta.status(401).json({ Mensaje: 'Usuario o correo electronico no encontrado' });
    }

    // Verificar si la cuenta ha sido aprobada por el administrador (Activo = 1)
    if (Usuario.Activo !== 1) {
      return Respuesta.status(403).json({
        Mensaje: 'Su cuenta esta pendiente de aprobacion por el administrador. Por favor comuniquese con el administrador para autorizar su acceso.',
        PendienteAprobacion: true,
      });
    }

    // Si la clave en base de datos esta vacia (admin inicial por defecto), se permite acceso directo
    const ClaveEsperada = Usuario.ClaveAcceso || '';
    const ClaveProporcionada = ClaveAcceso || '';

    if (ClaveEsperada !== '' && ClaveEsperada !== ClaveProporcionada) {
      return Respuesta.status(401).json({ Mensaje: 'Contrasena incorrecta' });
    }

    // Registrar sesion activa en base de datos para monitoreo de administracion
    const { Ip: DireccionIp, EsRadminVpn } = ExtraerDireccionIp(Peticion);
    const Dispositivo = ExtraerDispositivo(Peticion.headers['user-agent']);
    const IdSesion = `SES-${Date.now()}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    const FechaActual = new Date().toISOString().replace('T', ' ').substring(0, 19);

    try {
      const InsertarSesion = BaseDatos.prepare(`
        INSERT INTO SesionesActivas (
          IdSesion, IdUsuario, NombreUsuario, NombreCompleto, RolUsuario,
          DireccionIp, EsRadminVpn, Dispositivo, FechaInicio, UltimaActividad, Activa
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
      `);
      InsertarSesion.run(
        IdSesion,
        Usuario.IdUsuario,
        Usuario.NombreUsuario || '',
        Usuario.NombreCompleto || '',
        Usuario.RolUsuario || 'Operador',
        DireccionIp,
        EsRadminVpn ? 1 : 0,
        Dispositivo,
        FechaActual,
        FechaActual
      );
    } catch (ErrorGuardarSesion) {
      console.warn('Aviso al registrar sesion activa:', ErrorGuardarSesion);
    }

    return Respuesta.json({
      Mensaje: 'Sesion iniciada exitosamente',
      TokenSesion: IdSesion,
      Usuario: {
        IdUsuario: Usuario.IdUsuario,
        NombreUsuario: Usuario.NombreUsuario || '',
        CorreoElectronico: Usuario.CorreoElectronico,
        NombreCompleto: Usuario.NombreCompleto,
        RolUsuario: Usuario.RolUsuario,
        IdSitioPredeterminado: Usuario.IdSitioPredeterminado,
        TieneClaveConfigurada: Usuario.ClaveAcceso !== '',
        TokenSesion: IdSesion,
      },
    });
  });

  // Cerrar sesion voluntariamente
  AplicacionServidor.post('/api/v1/autenticacion/cerrarsesion', (Peticion: Request, Respuesta: Response) => {
    const { TokenSesion } = Peticion.body || {};
    if (TokenSesion) {
      try {
        const Actualizar = BaseDatos.prepare('UPDATE SesionesActivas SET Activa = 0 WHERE IdSesion = ?');
        Actualizar.run(TokenSesion);
      } catch {}
    }
    return Respuesta.json({ Exito: true, Mensaje: 'Sesion cerrada exitosamente' });
  });

  // Listar sesiones activas en tiempo real para el panel de administracion
  AplicacionServidor.get('/api/v1/admin/sesiones-activas', (_Peticion: Request, Respuesta: Response) => {
    try {
      const Consulta = BaseDatos.prepare(`
        SELECT * FROM SesionesActivas
        WHERE Activa = 1
        ORDER BY UltimaActividad DESC
      `);
      const Sesiones = Consulta.all() as any[];
      return Respuesta.json(Sesiones);
    } catch (ErrorSesiones: any) {
      return Respuesta.status(500).json({ Mensaje: ErrorSesiones.message });
    }
  });

  // Desconectar o expulsar una sesion desde el panel de administracion
  AplicacionServidor.delete('/api/v1/admin/sesiones/:IdSesion', (Peticion: Request, Respuesta: Response) => {
    const { IdSesion } = Peticion.params;
    try {
      const Actualizar = BaseDatos.prepare('UPDATE SesionesActivas SET Activa = 0 WHERE IdSesion = ?');
      Actualizar.run(IdSesion);
      return Respuesta.json({ Exito: true, Mensaje: 'Sesion desconectada correctamente' });
    } catch (ErrorCerrar: any) {
      return Respuesta.status(500).json({ Mensaje: ErrorCerrar.message });
    }
  });

  // Detectar enlaces de red del servidor (Radmin VPN, LAN y Localhost)
  AplicacionServidor.get('/api/v1/admin/red-servidor', (_Peticion: Request, Respuesta: Response) => {
    try {
      const Enlaces = ObtenerEnlacesRedServidor(Puerto);
      return Respuesta.json(Enlaces);
    } catch (ErrorRed: any) {
      return Respuesta.status(500).json({ Mensaje: ErrorRed.message });
    }
  });

  // Auto-Registro de Operadores (Requiere aprobacion previa del administrador: Activo = 0)
  AplicacionServidor.post('/api/v1/autenticacion/registro', (Peticion: Request, Respuesta: Response) => {
    const { CorreoElectronico, NombreUsuario, ClaveAcceso, NombreCompleto, IdSitioPredeterminado } = Peticion.body;

    if (!CorreoElectronico || !NombreCompleto) {
      return Respuesta.status(400).json({ Mensaje: 'Correo electronico y nombre completo son obligatorios' });
    }

    const CorreoLimpio = CorreoElectronico.trim().toLowerCase();
    const UsuarioLimpio = (NombreUsuario && NombreUsuario.trim()) ? NombreUsuario.trim().toLowerCase() : CorreoLimpio.split('@')[0];

    const ConsultaExisteCorreo = BaseDatos.prepare('SELECT IdUsuario FROM Usuarios WHERE LOWER(CorreoElectronico) = ?');
    if (ConsultaExisteCorreo.get(CorreoLimpio)) {
      return Respuesta.status(409).json({ Mensaje: 'Ya existe un usuario registrado con este correo electronico' });
    }

    const ConsultaExisteUsuario = BaseDatos.prepare('SELECT IdUsuario FROM Usuarios WHERE LOWER(NombreUsuario) = ?');
    if (ConsultaExisteUsuario.get(UsuarioLimpio)) {
      return Respuesta.status(409).json({ Mensaje: 'El nombre de usuario ya esta en uso. Por favor elija otro.' });
    }

    try {
      const NuevoIdUsuario = `USR-${Date.now().toString(36).toUpperCase()}`;
      const Sentencia = BaseDatos.prepare(`
        INSERT INTO Usuarios (IdUsuario, NombreUsuario, CorreoElectronico, ClaveAcceso, NombreCompleto, RolUsuario, IdSitioPredeterminado, Activo, FechaCreacion)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      // Guardar con Activo = 0 (Requiere aprobacion del administrador)
      Sentencia.run(
        NuevoIdUsuario,
        UsuarioLimpio,
        CorreoLimpio,
        ClaveAcceso || '',
        NombreCompleto.trim(),
        'Operador',
        IdSitioPredeterminado || 'SITIO-01',
        0,
        new Date().toISOString()
      );

      return Respuesta.status(201).json({
        Mensaje: 'Operador registrado correctamente. Su cuenta requiere aprobacion del administrador antes de iniciar sesion.',
        RequiereAprobacion: true,
        Usuario: {
          IdUsuario: NuevoIdUsuario,
          NombreUsuario: UsuarioLimpio,
          CorreoElectronico: CorreoLimpio,
          NombreCompleto: NombreCompleto.trim(),
          RolUsuario: 'Operador',
          IdSitioPredeterminado: IdSitioPredeterminado || 'SITIO-01',
          Activo: 0,
          TieneClaveConfigurada: Boolean(ClaveAcceso && ClaveAcceso.length > 0),
        },
      });
    } catch (ErrorReg: any) {
      console.error('Error al registrar usuario en base de datos:', ErrorReg);
      return Respuesta.status(500).json({
        Mensaje: `Error al procesar el registro: ${ErrorReg?.message || 'Fallo interno'}`,
      });
    }
  });

  // Listado de Usuarios y Solicitudes de Aprobacion
  const ManejadorListarUsuarios = (_Peticion: Request, Respuesta: Response) => {
    const Consulta = BaseDatos.prepare(`
      SELECT IdUsuario, NombreUsuario, CorreoElectronico, NombreCompleto, RolUsuario, IdSitioPredeterminado, Activo, FechaCreacion
      FROM Usuarios
      WHERE IdUsuario <> 'USR-QKTHR' AND LOWER(COALESCE(NombreUsuario, '')) <> 'qkthr' AND LOWER(CorreoElectronico) <> 'qkthr@finca.com'
      ORDER BY Activo ASC, FechaCreacion DESC
    `);
    const Usuarios = Consulta.all() as any[];
    return Respuesta.json(Usuarios);
  };
  AplicacionServidor.get('/api/v1/autenticacion/usuarios', ManejadorListarUsuarios);
  AplicacionServidor.get('/api/v1/usuarios', ManejadorListarUsuarios);

  // Aprobacion o Rechazo de Usuario por Administrador
  AplicacionServidor.post('/api/v1/autenticacion/aprobar', (Peticion: Request, Respuesta: Response) => {
    const { IdUsuario, Aprobado } = Peticion.body;
    if (!IdUsuario) {
      return Respuesta.status(400).json({ Mensaje: 'IdUsuario es requerido' });
    }
    const NuevoActivo = Aprobado === false ? 0 : 1;
    const Actualizar = BaseDatos.prepare('UPDATE Usuarios SET Activo = ? WHERE IdUsuario = ?');
    const Resultado = Actualizar.run(NuevoActivo, IdUsuario);
    if (Resultado.changes === 0) {
      return Respuesta.status(404).json({ Mensaje: 'Usuario no encontrado' });
    }
    return Respuesta.json({ Mensaje: `Usuario ${NuevoActivo === 1 ? 'aprobado y activado' : 'desactivado'}` });
  });

  // El Ganadero asigna o revoca el rol de Administrador.
  AplicacionServidor.put('/api/v1/autenticacion/rol', (Peticion: Request, Respuesta: Response) => {
    const { IdUsuario, RolUsuario } = Peticion.body;
    if (!IdUsuario || !['Administrador', 'Operador'].includes(RolUsuario)) {
      return Respuesta.status(400).json({ Mensaje: 'Usuario o rol no valido' });
    }
    const Actualizar = BaseDatos.prepare(`
      UPDATE Usuarios SET RolUsuario = ? WHERE IdUsuario = ? AND IdUsuario <> 'USR-ADMIN'
    `);
    const Resultado = Actualizar.run(RolUsuario, IdUsuario);
    if (Resultado.changes === 0) {
      return Respuesta.status(404).json({ Mensaje: 'Usuario no encontrado o protegido' });
    }
    return Respuesta.json({ Mensaje: `Rol actualizado a ${RolUsuario}` });
  });

  AplicacionServidor.put('/api/v1/usuarios/:IdUsuario/aprobar', (Peticion: Request, Respuesta: Response) => {
    const { IdUsuario } = Peticion.params;
    const Actualizar = BaseDatos.prepare('UPDATE Usuarios SET Activo = 1 WHERE IdUsuario = ?');
    const Resultado = Actualizar.run(IdUsuario);
    if (Resultado.changes === 0) {
      return Respuesta.status(404).json({ Mensaje: 'Usuario no encontrado' });
    }
    return Respuesta.json({ Mensaje: 'Usuario aprobado exitosamente' });
  });

  AplicacionServidor.delete('/api/v1/usuarios/:IdUsuario', (Peticion: Request, Respuesta: Response) => {
    const { IdUsuario } = Peticion.params;
    if (IdUsuario === 'USR-ADMIN' || IdUsuario === 'USR-QKTHR') {
      return Respuesta.status(400).json({ Mensaje: 'No es posible eliminar una cuenta protegida del sistema' });
    }
    const Eliminar = BaseDatos.prepare(`
      DELETE FROM Usuarios 
      WHERE IdUsuario = ? AND IdUsuario <> 'USR-QKTHR' AND LOWER(COALESCE(NombreUsuario, '')) <> 'qkthr' AND LOWER(CorreoElectronico) <> 'qkthr@finca.com'
    `);
    const Resultado = Eliminar.run(IdUsuario);
    if (Resultado.changes === 0) {
      return Respuesta.status(404).json({ Mensaje: 'Usuario no encontrado' });
    }
    return Respuesta.json({ Mensaje: 'Usuario eliminado correctamente' });
  });

  // Actualizar Perfil y Clave del Usuario
  AplicacionServidor.put('/api/v1/autenticacion/perfil', (Peticion: Request, Respuesta: Response) => {
    const { IdUsuario, NombreCompleto, NombreUsuario, ClaveAccesoActual, NuevaClaveAcceso, IdSitioPredeterminado } = Peticion.body;

    if (!IdUsuario) {
      return Respuesta.status(400).json({ Mensaje: 'IdUsuario es obligatorio' });
    }

    const Consulta = BaseDatos.prepare('SELECT * FROM Usuarios WHERE IdUsuario = ?');
    const Usuario = Consulta.get(IdUsuario) as any;

    if (!Usuario) {
      return Respuesta.status(404).json({ Mensaje: 'Usuario no encontrado' });
    }

    // Validar clave actual si ya tenia una configurada
    if (Usuario.ClaveAcceso && Usuario.ClaveAcceso !== '' && Usuario.ClaveAcceso !== ClaveAccesoActual) {
      return Respuesta.status(401).json({ Mensaje: 'La contrasena actual es incorrecta' });
    }

    const ClaveFinal = NuevaClaveAcceso !== undefined && NuevaClaveAcceso !== null ? NuevaClaveAcceso : Usuario.ClaveAcceso;
    const NombreFinal = NombreCompleto ? NombreCompleto.trim() : Usuario.NombreCompleto;
    const UsuarioFinal = NombreUsuario ? NombreUsuario.trim().toLowerCase() : (Usuario.NombreUsuario || '');
    const SitioFinal = IdSitioPredeterminado || Usuario.IdSitioPredeterminado;

    const Actualizar = BaseDatos.prepare(`
      UPDATE Usuarios 
      SET NombreCompleto = ?, NombreUsuario = ?, ClaveAcceso = ?, IdSitioPredeterminado = ?
      WHERE IdUsuario = ?
    `);

    Actualizar.run(NombreFinal, UsuarioFinal, ClaveFinal, SitioFinal, IdUsuario);

    return Respuesta.json({
      Mensaje: 'Perfil actualizado exitosamente',
      Usuario: {
        IdUsuario: Usuario.IdUsuario,
        NombreUsuario: UsuarioFinal,
        CorreoElectronico: Usuario.CorreoElectronico,
        NombreCompleto: NombreFinal,
        RolUsuario: Usuario.RolUsuario,
        IdSitioPredeterminado: SitioFinal,
        TieneClaveConfigurada: ClaveFinal !== '',
      },
    });
  });

  // Validacion de Desafio para Acceso Administrativo (Admin Gate)
  AplicacionServidor.post('/api/v1/autenticacion/validar-admin', (Peticion: Request, Respuesta: Response) => {
    const { ClaveAcceso } = Peticion.body;
    if (typeof ClaveAcceso !== 'string') {
      return Respuesta.status(400).json({ Valido: false, Mensaje: 'Contraseña requerida' });
    }

    try {
      const Declaracion = BaseDatos.prepare(`
        SELECT IdUsuario, NombreUsuario, NombreCompleto, RolUsuario, ClaveAcceso, Activo 
        FROM Usuarios 
        WHERE RolUsuario IN ('Administrador', 'Ganadero') AND Activo = 1
      `);
      const UsuariosAdmin = Declaracion.all() as any[];

      const ClaveProporcionada = ClaveAcceso.trim();
      const UsuarioValido = UsuariosAdmin.find(U => {
        const ClaveEsperada = (U.ClaveAcceso || '').trim();
        if (ClaveEsperada === '' && ClaveProporcionada === '') return true;
        return ClaveEsperada === ClaveProporcionada;
      });

      if (UsuarioValido) {
        return Respuesta.json({
          Valido: true,
          Mensaje: 'Autorizacion concedida',
          Usuario: {
            IdUsuario: UsuarioValido.IdUsuario,
            NombreUsuario: UsuarioValido.NombreUsuario,
            RolUsuario: UsuarioValido.RolUsuario,
          },
        });
      }

      return Respuesta.status(401).json({
        Valido: false,
        Mensaje: 'Contraseña de administrador incorrecta',
      });
    } catch (ErrorValidacion: any) {
      return Respuesta.status(500).json({ Valido: false, Mensaje: 'Error al verificar credenciales', Error: ErrorValidacion.message });
    }
  });

  // ============================================================================
  // CONFIGURACION GLOBAL DEL SISTEMA (HONDURAS / FINANZAS / PARAMETROS)
  // ============================================================================

  // Obtener configuracion global
  AplicacionServidor.get('/api/v1/configuracion', (_Peticion: Request, Respuesta: Response) => {
    try {
      const Declaracion = BaseDatos.prepare('SELECT Clave, Valor FROM Configuracion');
      const Filas = Declaracion.all() as any[];
      const ConfiguracionObj: Record<string, string> = {
        SimboloMoneda: 'L',
        NombreMoneda: 'Lempira Hondureño',
        UmbralAlertaStock: '1000',
        NombreFinca: 'Hacienda Ganadera El Paraíso',
        UnidadPeso: 'kg',
      };
      for (const Fila of Filas) {
        ConfiguracionObj[Fila.Clave] = Fila.Valor;
      }
      return Respuesta.json(ConfiguracionObj);
    } catch (ErrorCfg: any) {
      return Respuesta.status(500).json({ Mensaje: 'Error al obtener configuracion', Error: ErrorCfg.message });
    }
  });

  // Actualizar parametros de configuracion global
  AplicacionServidor.put('/api/v1/configuracion', (Peticion: Request, Respuesta: Response) => {
    try {
      const NuevosAjustes = Peticion.body;
      if (!NuevosAjustes || typeof NuevosAjustes !== 'object') {
        return Respuesta.status(400).json({ Mensaje: 'Datos de configuracion no validos' });
      }

      const GuardarDeclaracion = BaseDatos.prepare(`
        INSERT INTO Configuracion (Clave, Valor, FechaActualizacion)
        VALUES (?, ?, ?)
        ON CONFLICT(Clave) DO UPDATE SET Valor = excluded.Valor, FechaActualizacion = excluded.FechaActualizacion
      `);

      const FechaActualizacion = new Date().toISOString();
      for (const [Clave, Valor] of Object.entries(NuevosAjustes)) {
        if (Valor !== undefined && Valor !== null) {
          GuardarDeclaracion.run(Clave, String(Valor), FechaActualizacion);
        }
      }

      const Declaracion = BaseDatos.prepare('SELECT Clave, Valor FROM Configuracion');
      const Filas = Declaracion.all() as any[];
      const ConfiguracionActualizada: Record<string, string> = {};
      for (const Fila of Filas) {
        ConfiguracionActualizada[Fila.Clave] = Fila.Valor;
      }

      return Respuesta.json({
        Mensaje: 'Configuracion actualizada exitosamente',
        Configuracion: ConfiguracionActualizada,
      });
    } catch (ErrorCfg: any) {
      return Respuesta.status(500).json({ Mensaje: 'Error al guardar configuracion', Error: ErrorCfg.message });
    }
  });

  // ============================================================================
  // FINANZAS DE LA FINCA Y VENTA DE LECHE (ECONOMIA DEL PEQUEÑO GANADERO)
  // ============================================================================

  // Listar movimientos de ingresos y egresos
  AplicacionServidor.get('/api/v1/finanzas-finca', (Peticion: Request, Respuesta: Response) => {
    try {
      const { IdSitio } = Peticion.query;
      let Filas = [];
      if (IdSitio && IdSitio !== 'TODOS') {
        const Declaracion = BaseDatos.prepare('SELECT * FROM RegistrosFinancierosFinca WHERE IdSitio = ? ORDER BY Fecha DESC, IdFinanza DESC');
        Filas = Declaracion.all(String(IdSitio)) as any[];
      } else {
        const Declaracion = BaseDatos.prepare('SELECT * FROM RegistrosFinancierosFinca ORDER BY Fecha DESC, IdFinanza DESC');
        Filas = Declaracion.all() as any[];
      }
      return Respuesta.json(Filas);
    } catch (ErrorFin: any) {
      return Respuesta.status(500).json({ Mensaje: 'Error al listar finanzas', Error: ErrorFin.message });
    }
  });

  // Registrar nuevo movimiento financiero (Ingreso o Egreso)
  AplicacionServidor.post('/api/v1/finanzas-finca', (Peticion: Request, Respuesta: Response) => {
    try {
      const { IdFinanza, IdSitio, Tipo, Categoria, Descripcion, Monto, Fecha, Referencia } = Peticion.body;
      if (!Tipo || !Categoria || !Descripcion || Monto === undefined) {
        return Respuesta.status(400).json({ Mensaje: 'Tipo, Categoria, Descripcion y Monto son requeridos' });
      }

      const IdFinal = (IdFinanza && String(IdFinanza).trim()) || `FIN-${Date.now().toString(36).toUpperCase()}`;
      const SitioFinal = IdSitio || 'SITIO-01';
      const FechaFinal = Fecha || new Date().toISOString().split('T')[0];
      const MontoFinal = Math.max(0, Number(Monto) || 0);

      const Insertar = BaseDatos.prepare(`
        INSERT INTO RegistrosFinancierosFinca (IdFinanza, IdSitio, Tipo, Categoria, Descripcion, Monto, Fecha, Referencia)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(IdFinanza) DO UPDATE SET
          Tipo = excluded.Tipo,
          Categoria = excluded.Categoria,
          Descripcion = excluded.Descripcion,
          Monto = excluded.Monto,
          Fecha = excluded.Fecha,
          Referencia = excluded.Referencia
      `);

      Insertar.run(IdFinal, SitioFinal, Tipo, Categoria, Descripcion.trim(), MontoFinal, FechaFinal, Referencia || '');

      return Respuesta.status(201).json({
        Mensaje: 'Movimiento financiero guardado exitosamente',
        Registro: {
          IdFinanza: IdFinal,
          IdSitio: SitioFinal,
          Tipo,
          Categoria,
          Descripcion: Descripcion.trim(),
          Monto: MontoFinal,
          Fecha: FechaFinal,
          Referencia: Referencia || '',
        },
      });
    } catch (ErrorFin: any) {
      return Respuesta.status(500).json({ Mensaje: 'Error al registrar movimiento financiero', Error: ErrorFin.message });
    }
  });

  // Eliminar movimiento financiero
  AplicacionServidor.delete('/api/v1/finanzas-finca/:IdFinanza', (Peticion: Request, Respuesta: Response) => {
    try {
      const { IdFinanza } = Peticion.params;
      const Eliminar = BaseDatos.prepare('DELETE FROM RegistrosFinancierosFinca WHERE IdFinanza = ?');
      const Resultado = Eliminar.run(IdFinanza);
      if (Resultado.changes === 0) {
        return Respuesta.status(404).json({ Mensaje: 'Movimiento financiero no encontrado' });
      }
      return Respuesta.json({ Mensaje: 'Movimiento financiero eliminado exitosamente' });
    } catch (ErrorFin: any) {
      return Respuesta.status(500).json({ Mensaje: 'Error al eliminar movimiento', Error: ErrorFin.message });
    }
  });

  // Listar registros de venta de leche
  AplicacionServidor.get('/api/v1/leche-finca', (Peticion: Request, Respuesta: Response) => {
    try {
      const { IdSitio } = Peticion.query;
      let Filas = [];
      if (IdSitio && IdSitio !== 'TODOS') {
        const Declaracion = BaseDatos.prepare('SELECT * FROM RegistrosVentaLeche WHERE IdSitio = ? ORDER BY Fecha DESC, IdLeche DESC');
        Filas = Declaracion.all(String(IdSitio)) as any[];
      } else {
        const Declaracion = BaseDatos.prepare('SELECT * FROM RegistrosVentaLeche ORDER BY Fecha DESC, IdLeche DESC');
        Filas = Declaracion.all() as any[];
      }
      return Respuesta.json(Filas);
    } catch (ErrorLeche: any) {
      return Respuesta.status(500).json({ Mensaje: 'Error al listar ventas de leche', Error: ErrorLeche.message });
    }
  });

  // Registrar venta de leche
  AplicacionServidor.post('/api/v1/leche-finca', (Peticion: Request, Respuesta: Response) => {
    try {
      const { IdLeche, IdSitio, Fecha, LitrosVendidos, PrecioPorLitro, TotalLempiras, Comprador, Observaciones } = Peticion.body;
      if (!LitrosVendidos || !PrecioPorLitro) {
        return Respuesta.status(400).json({ Mensaje: 'Litros y Precio por litro son requeridos' });
      }

      const IdFinal = (IdLeche && String(IdLeche).trim()) || `LCH-${Date.now().toString(36).toUpperCase()}`;
      const SitioFinal = IdSitio || 'SITIO-01';
      const FechaFinal = Fecha || new Date().toISOString().split('T')[0];
      const LitrosNum = Math.max(0, Number(LitrosVendidos) || 0);
      const PrecioNum = Math.max(0, Number(PrecioPorLitro) || 0);
      const TotalCalculado = TotalLempiras !== undefined ? Number(TotalLempiras) : Number((LitrosNum * PrecioNum).toFixed(2));
      const CompradorFinal = (Comprador && Comprador.trim()) || 'Quesería / Camión';

      const Insertar = BaseDatos.prepare(`
        INSERT INTO RegistrosVentaLeche (IdLeche, IdSitio, Fecha, LitrosVendidos, PrecioPorLitro, TotalLempiras, Comprador, Observaciones)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(IdLeche) DO UPDATE SET
          Fecha = excluded.Fecha,
          LitrosVendidos = excluded.LitrosVendidos,
          PrecioPorLitro = excluded.PrecioPorLitro,
          TotalLempiras = excluded.TotalLempiras,
          Comprador = excluded.Comprador,
          Observaciones = excluded.Observaciones
      `);

      Insertar.run(IdFinal, SitioFinal, FechaFinal, LitrosNum, PrecioNum, TotalCalculado, CompradorFinal, Observaciones || '');

      // Además, asentar automáticamente el ingreso en RegistrosFinancierosFinca para mantener el libro contable sincronizado
      try {
        const InsertarIngresoAuto = BaseDatos.prepare(`
          INSERT INTO RegistrosFinancierosFinca (IdFinanza, IdSitio, Tipo, Categoria, Descripcion, Monto, Fecha, Referencia)
          VALUES (?, ?, 'Ingreso', 'VentaLeche', ?, ?, ?, ?)
          ON CONFLICT(IdFinanza) DO UPDATE SET Monto = excluded.Monto, Fecha = excluded.Fecha
        `);
        InsertarIngresoAuto.run(
          `FIN-LCH-${IdFinal}`,
          SitioFinal,
          `Venta de leche: ${LitrosNum} L a ${CompradorFinal}`,
          TotalCalculado,
          FechaFinal,
          `Registro Leche ${IdFinal}`
        );
      } catch (ErrAuto) {
        console.warn('Aviso de asiento contable de leche:', ErrAuto);
      }

      return Respuesta.status(201).json({
        Mensaje: 'Venta de leche registrada y asentada en ingresos',
        Registro: {
          IdLeche: IdFinal,
          IdSitio: SitioFinal,
          Fecha: FechaFinal,
          LitrosVendidos: LitrosNum,
          PrecioPorLitro: PrecioNum,
          TotalLempiras: TotalCalculado,
          Comprador: CompradorFinal,
          Observaciones: Observaciones || '',
        },
      });
    } catch (ErrorLeche: any) {
      return Respuesta.status(500).json({ Mensaje: 'Error al registrar venta de leche', Error: ErrorLeche.message });
    }
  });

  // Eliminar registro de venta de leche
  AplicacionServidor.delete('/api/v1/leche-finca/:IdLeche', (Peticion: Request, Respuesta: Response) => {
    try {
      const { IdLeche } = Peticion.params;
      const Eliminar = BaseDatos.prepare('DELETE FROM RegistrosVentaLeche WHERE IdLeche = ?');
      const Resultado = Eliminar.run(IdLeche);
      
      // Eliminar también el asiento automático si existe
      try {
        BaseDatos.prepare('DELETE FROM RegistrosFinancierosFinca WHERE IdFinanza = ?').run(`FIN-LCH-${IdLeche}`);
      } catch {}

      if (Resultado.changes === 0) {
        return Respuesta.status(404).json({ Mensaje: 'Registro de leche no encontrado' });
      }
      return Respuesta.json({ Mensaje: 'Registro de leche eliminado exitosamente' });
    } catch (ErrorLeche: any) {
      return Respuesta.status(500).json({ Mensaje: 'Error al eliminar registro de leche', Error: ErrorLeche.message });
    }
  });

  // ============================================================================
  // 2. GESTION DE SITIOS U ORGANIZACIONES (FINCAS / GRANJAS)
  // ============================================================================

  // Listar todos los sitios
  AplicacionServidor.get('/api/v1/sitios', (_Peticion: Request, Respuesta: Response) => {
    const Declaracion = BaseDatos.prepare('SELECT * FROM Sitios ORDER BY NombreSitio ASC');
    const Filas = Declaracion.all() as any[];

    // Incluir conteo de ganado por sitio
    const ConteoDeclaracion = BaseDatos.prepare('SELECT COUNT(*) as Conteo FROM Bovinos WHERE IdSitio = ?');

    const SitiosConConteo = Filas.map(F => {
      const ResultadoConteoBovinos = ConteoDeclaracion.get(F.IdSitio) as { Conteo: number };
      return {
        IdSitio: F.IdSitio,
        NombreSitio: F.NombreSitio,
        UbicacionGeografica: F.UbicacionGeografica,
        SuperficieHectareas: Number(F.SuperficieHectareas),
        FechaCreacion: F.FechaCreacion,
        TotalBovinos: ResultadoConteoBovinos?.Conteo || 0,
      };
    });

    return Respuesta.json(SitiosConConteo);
  });

  // Crear un nuevo sitio
  AplicacionServidor.post('/api/v1/sitios', (Peticion: Request, Respuesta: Response) => {
    const { IdSitio, NombreSitio, UbicacionGeografica, SuperficieHectareas } = Peticion.body;

    if (!NombreSitio) {
      return Respuesta.status(400).json({ Mensaje: 'Nombre del sitio es obligatorio' });
    }

    const IdFinal = IdSitio ? IdSitio.trim().toUpperCase() : `SITIO-${Date.now().toString(36).toUpperCase()}`;

    const Sentencia = BaseDatos.prepare(`
      INSERT INTO Sitios (IdSitio, NombreSitio, UbicacionGeografica, SuperficieHectareas, FechaCreacion)
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(IdSitio) DO UPDATE SET
        NombreSitio = excluded.NombreSitio,
        UbicacionGeografica = excluded.UbicacionGeografica,
        SuperficieHectareas = excluded.SuperficieHectareas
    `);

    Sentencia.run(
      IdFinal,
      NombreSitio.trim(),
      UbicacionGeografica || 'Ubicacion pendiente',
      Number(SuperficieHectareas) || 0,
      new Date().toISOString().split('T')[0]
    );

    return Respuesta.status(201).json({
      Mensaje: 'Sitio registrado correctamente',
      Sitio: {
        IdSitio: IdFinal,
        NombreSitio: NombreSitio.trim(),
        UbicacionGeografica: UbicacionGeografica || '',
        SuperficieHectareas: Number(SuperficieHectareas) || 0,
      },
    });
  });

  // Eliminar un sitio y sus datos en cascada
  AplicacionServidor.delete('/api/v1/sitios/:IdSitio', (Peticion: Request, Respuesta: Response) => {
    const { IdSitio } = Peticion.params;

    BaseDatos.exec('BEGIN TRANSACTION;');
    try {
      BaseDatos.prepare('DELETE FROM Bovinos WHERE IdSitio = ?').run(IdSitio);
      BaseDatos.prepare('DELETE FROM RegistrosAlimentacion WHERE IdSitio = ?').run(IdSitio);
      BaseDatos.prepare('DELETE FROM OperacionesTraslado WHERE IdSitio = ?').run(IdSitio);
      BaseDatos.prepare('DELETE FROM TransaccionesComerciales WHERE IdSitio = ?').run(IdSitio);
      const Resultado = BaseDatos.prepare('DELETE FROM Sitios WHERE IdSitio = ?').run(IdSitio);

      BaseDatos.exec('COMMIT;');
      if (Resultado.changes === 0) {
        return Respuesta.status(404).json({ Mensaje: 'Sitio no encontrado' });
      }
      return Respuesta.json({ Mensaje: `Sitio ${IdSitio} y sus registros eliminados` });
    } catch (ErrorEliminar) {
      BaseDatos.exec('ROLLBACK;');
      return Respuesta.status(500).json({ Mensaje: 'Error al eliminar sitio' });
    }
  });

  // ============================================================================
  // 3. BOVINOS (GESTION POR SITIO O CONSOLIDADO GLOBAL)
  // ============================================================================
  AplicacionServidor.get('/api/v1/bovinos', (Peticion: Request, Respuesta: Response) => {
    const { IdSitio, Sexo, Condicion, Busqueda } = Peticion.query;

    let ConsultaSql = 'SELECT * FROM Bovinos';
    const Parametros: any[] = [];

    if (IdSitio && typeof IdSitio === 'string' && IdSitio !== 'TODOS' && IdSitio !== 'ALL') {
      ConsultaSql += ' WHERE IdSitio = ?';
      Parametros.push(IdSitio);
    }

    ConsultaSql += ' ORDER BY IdArete ASC';

    const Declaracion = BaseDatos.prepare(ConsultaSql);
    const Filas = (Parametros.length > 0 ? Declaracion.all(...Parametros) : Declaracion.all()) as any[];

    const DeclaracionTraslados = BaseDatos.prepare('SELECT * FROM OperacionesTraslado WHERE IdArete = ?');
    const DeclaracionTransacciones = BaseDatos.prepare('SELECT * FROM TransaccionesComerciales WHERE IdArete = ?');

    const BovinosProcesados = Filas.map(Fila => {
      const Biologicos = JSON.parse(Fila.DatosBiologicosJson || '{}');
      return {
        IdArete: Fila.IdArete,
        IdSitio: Fila.IdSitio,
        NombreApodo: Fila.NombreApodo,
        UbicacionCorral: Fila.UbicacionCorral,
        PesoActualKilogramos: Number(Fila.PesoActualKilogramos),
        DatosBiologicos: Biologicos,
        ComposicionRaza: JSON.parse(Fila.ComposicionRazaJson || '{}'),
        EstadoSalud: JSON.parse(Fila.EstadoSaludJson || '{}'),
        FechaRegistro: Fila.FechaRegistro,
        OrigenTipo: Fila.OrigenTipo || Biologicos.OrigenTipo || 'NacidoEnFinca',
        OrigenLugar: Fila.OrigenLugar || Biologicos.OrigenLugar || 'Finca Matriz',
        FechaIngresoOProcedencia: Fila.FechaIngresoOProcedencia || Biologicos.FechaIngresoOProcedencia || Fila.FechaRegistro,
        CostoCompraLempiras: Number(Fila.CostoCompraLempiras || Biologicos.CostoCompraLempiras || 0),
        ListaTraslados: DeclaracionTraslados.all(Fila.IdArete),
        ListaTransacciones: DeclaracionTransacciones.all(Fila.IdArete),
      };
    });

    let ResultadoFiltrado = BovinosProcesados;

    if (Sexo && typeof Sexo === 'string') {
      ResultadoFiltrado = ResultadoFiltrado.filter(B => B.DatosBiologicos.Sexo === Sexo);
    }
    if (Condicion && typeof Condicion === 'string') {
      ResultadoFiltrado = ResultadoFiltrado.filter(B => B.EstadoSalud.CondicionActual === Condicion);
    }
    if (Busqueda && typeof Busqueda === 'string') {
      const Termino = Busqueda.toLowerCase();
      ResultadoFiltrado = ResultadoFiltrado.filter(
        B =>
          B.IdArete.toLowerCase().includes(Termino) ||
          (B.NombreApodo && B.NombreApodo.toLowerCase().includes(Termino)) ||
          (B.OrigenLugar && B.OrigenLugar.toLowerCase().includes(Termino)) ||
          (B.OrigenTipo && B.OrigenTipo.toLowerCase().includes(Termino)) ||
          (B.ComposicionRaza.RazaEspecifica && B.ComposicionRaza.RazaEspecifica.toLowerCase().includes(Termino))
      );
    }

    return Respuesta.json(ResultadoFiltrado);
  });

  AplicacionServidor.get('/api/v1/bovinos/:IdArete', (Peticion: Request, Respuesta: Response) => {
    const Declaracion = BaseDatos.prepare('SELECT * FROM Bovinos WHERE IdArete = ?');
    const Fila = Declaracion.get(Peticion.params.IdArete) as any;

    if (!Fila) {
      return Respuesta.status(404).json({ Mensaje: 'Bovino no encontrado en la base de datos' });
    }

    const DeclaracionTraslados = BaseDatos.prepare('SELECT * FROM OperacionesTraslado WHERE IdArete = ?');
    const DeclaracionTransacciones = BaseDatos.prepare('SELECT * FROM TransaccionesComerciales WHERE IdArete = ?');
    const Biologicos = JSON.parse(Fila.DatosBiologicosJson || '{}');

    return Respuesta.json({
      IdArete: Fila.IdArete,
      IdSitio: Fila.IdSitio,
      NombreApodo: Fila.NombreApodo,
      UbicacionCorral: Fila.UbicacionCorral,
      PesoActualKilogramos: Number(Fila.PesoActualKilogramos),
      DatosBiologicos: Biologicos,
      ComposicionRaza: JSON.parse(Fila.ComposicionRazaJson || '{}'),
      EstadoSalud: JSON.parse(Fila.EstadoSaludJson || '{}'),
      FechaRegistro: Fila.FechaRegistro,
      OrigenTipo: Fila.OrigenTipo || Biologicos.OrigenTipo || 'NacidoEnFinca',
      OrigenLugar: Fila.OrigenLugar || Biologicos.OrigenLugar || 'Finca Matriz',
      FechaIngresoOProcedencia: Fila.FechaIngresoOProcedencia || Biologicos.FechaIngresoOProcedencia || Fila.FechaRegistro,
      CostoCompraLempiras: Number(Fila.CostoCompraLempiras || Biologicos.CostoCompraLempiras || 0),
      ListaTraslados: DeclaracionTraslados.all(Fila.IdArete),
      ListaTransacciones: DeclaracionTransacciones.all(Fila.IdArete),
    });
  });

  AplicacionServidor.post('/api/v1/bovinos', (Peticion: Request, Respuesta: Response) => {
    const NuevoBovino = Peticion.body;

    if (!NuevoBovino.IdArete) {
      return Respuesta.status(400).json({ Mensaje: 'IdArete es obligatorio' });
    }

    const IdSitioFinal = NuevoBovino.IdSitio || 'SITIO-01';
    const OrigenTipoFinal = NuevoBovino.OrigenTipo || NuevoBovino.DatosBiologicos?.OrigenTipo || 'NacidoEnFinca';
    const OrigenLugarFinal = NuevoBovino.OrigenLugar || NuevoBovino.DatosBiologicos?.OrigenLugar || 'Finca Matriz';
    const FechaIngresoFinal = NuevoBovino.FechaIngresoOProcedencia || NuevoBovino.DatosBiologicos?.FechaIngresoOProcedencia || NuevoBovino.FechaRegistro || new Date().toISOString().split('T')[0];
    const CostoCompraFinal = Math.max(0, Number(NuevoBovino.CostoCompraLempiras || NuevoBovino.DatosBiologicos?.CostoCompraLempiras || 0));

    const SentenciaInsertar = BaseDatos.prepare(`
      INSERT INTO Bovinos (
        IdArete, IdSitio, NombreApodo, UbicacionCorral, PesoActualKilogramos, 
        DatosBiologicosJson, ComposicionRazaJson, EstadoSaludJson, FechaRegistro,
        OrigenTipo, OrigenLugar, FechaIngresoOProcedencia, CostoCompraLempiras
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(IdArete) DO UPDATE SET
        IdSitio = excluded.IdSitio,
        NombreApodo = excluded.NombreApodo,
        UbicacionCorral = excluded.UbicacionCorral,
        PesoActualKilogramos = excluded.PesoActualKilogramos,
        DatosBiologicosJson = excluded.DatosBiologicosJson,
        ComposicionRazaJson = excluded.ComposicionRazaJson,
        EstadoSaludJson = excluded.EstadoSaludJson,
        OrigenTipo = excluded.OrigenTipo,
        OrigenLugar = excluded.OrigenLugar,
        FechaIngresoOProcedencia = excluded.FechaIngresoOProcedencia,
        CostoCompraLempiras = excluded.CostoCompraLempiras
    `);

    SentenciaInsertar.run(
      NuevoBovino.IdArete,
      IdSitioFinal,
      NuevoBovino.NombreApodo || null,
      NuevoBovino.UbicacionCorral || 'Corral 1',
      Number(NuevoBovino.PesoActualKilogramos) || 350,
      JSON.stringify(NuevoBovino.DatosBiologicos || {}),
      JSON.stringify(NuevoBovino.ComposicionRaza || {}),
      JSON.stringify(NuevoBovino.EstadoSalud || {}),
      NuevoBovino.FechaRegistro || new Date().toISOString().split('T')[0],
      OrigenTipoFinal,
      OrigenLugarFinal,
      FechaIngresoFinal,
      CostoCompraFinal
    );

    // Integracion Financiera Automatica: Si es comprado con costo > 0, registrar en libro de finanzas si no existe
    if (CostoCompraFinal > 0 && ['Comprado', 'FeriaGanadera', 'TrasladoExterno'].includes(OrigenTipoFinal)) {
      try {
        const IdFinanzaCompra = `FIN-CMP-${NuevoBovino.IdArete.toString().replace(/[^a-zA-Z0-9]/g, '')}`;
        const SentenciaFinanza = BaseDatos.prepare(`
          INSERT INTO RegistrosFinancierosFinca (IdFinanza, IdSitio, Tipo, Categoria, Descripcion, Monto, Fecha, Referencia)
          VALUES (?, ?, 'Egreso', 'CompraGanado', ?, ?, ?, ?)
          ON CONFLICT(IdFinanza) DO UPDATE SET
            Monto = excluded.Monto,
            Fecha = excluded.Fecha,
            Descripcion = excluded.Descripcion
        `);
        SentenciaFinanza.run(
          IdFinanzaCompra,
          IdSitioFinal,
          `Compra de bovino ${NuevoBovino.IdArete} (${OrigenLugarFinal})`,
          CostoCompraFinal,
          FechaIngresoFinal,
          `Arete: ${NuevoBovino.IdArete}`
        );
      } catch (ErrorFinCompra) {
        console.warn('Aviso al auto-registrar egreso financiero por compra:', ErrorFinCompra);
      }
    }

    return Respuesta.status(201).json({ 
      Mensaje: 'Bovino guardado satisfactoriamente con procedencia', 
      IdSitio: IdSitioFinal,
      OrigenTipo: OrigenTipoFinal,
      OrigenLugar: OrigenLugarFinal 
    });
  });

  // Importacion masiva de bovinos en lote (Excel / Backup)
  AplicacionServidor.post('/api/v1/bovinos/lote', (Peticion: Request, Respuesta: Response) => {
    const { Bovinos: ListaBovinos, IdSitioPredeterminado } = Peticion.body;

    if (!Array.isArray(ListaBovinos) || ListaBovinos.length === 0) {
      return Respuesta.status(400).json({ Mensaje: 'Lista de bovinos vacia o no valida para importacion' });
    }

    const SentenciaInsertar = BaseDatos.prepare(`
      INSERT INTO Bovinos (IdArete, IdSitio, NombreApodo, UbicacionCorral, PesoActualKilogramos, DatosBiologicosJson, ComposicionRazaJson, EstadoSaludJson, FechaRegistro)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(IdArete) DO UPDATE SET
        IdSitio = excluded.IdSitio,
        NombreApodo = excluded.NombreApodo,
        UbicacionCorral = excluded.UbicacionCorral,
        PesoActualKilogramos = excluded.PesoActualKilogramos,
        DatosBiologicosJson = excluded.DatosBiologicosJson,
        ComposicionRazaJson = excluded.ComposicionRazaJson,
        EstadoSaludJson = excluded.EstadoSaludJson
    `);

    let Insertados = 0;
    BaseDatos.exec('BEGIN TRANSACTION;');
    try {
      for (const Bovino of ListaBovinos) {
        if (!Bovino.IdArete) continue;
        const IdSitioFinal = Bovino.IdSitio || IdSitioPredeterminado || 'SITIO-01';

        const DatosBiologicosFinal = Bovino.DatosBiologicos || {
          Sexo: Bovino.Sexo || 'Hembra',
          FechaNacimiento: Bovino.FechaNacimiento || '2023-01-01',
          EtapaEtaria: Bovino.EtapaEtaria || 'Vaca',
          Temperamento: ['Docil'],
        };

        const ComposicionRazaFinal = Bovino.ComposicionRaza || {
          EsMestizo: Boolean(Bovino.EsMestizo),
          RazaEspecifica: Bovino.RazaEspecifica || 'Angus',
          PorcentajesMestizaje: Bovino.PorcentajesMestizaje || { [Bovino.RazaEspecifica || 'Angus']: 100 },
        };

        const EstadoSaludFinal = Bovino.EstadoSalud || {
          CondicionActual: Bovino.CondicionActual || 'Vivo',
          CondicionMedica: Bovino.CondicionMedica || 'Sano',
          TipoEnfermedad: Bovino.TipoEnfermedad || 'N/A',
          CondicionFisica: Number(Bovino.CondicionFisica) || 4,
          EstadoReproductivo: Bovino.EstadoReproductivo || {
            EstadoReproductivo: Bovino.Sexo === 'Macho' ? 'NoAplica' : 'Fertil',
          },
        };

        SentenciaInsertar.run(
          Bovino.IdArete.toString().trim(),
          IdSitioFinal,
          Bovino.NombreApodo || null,
          Bovino.UbicacionCorral || 'Corral 1',
          Number(Bovino.PesoActualKilogramos) || 350,
          JSON.stringify(DatosBiologicosFinal),
          JSON.stringify(ComposicionRazaFinal),
          JSON.stringify(EstadoSaludFinal),
          Bovino.FechaRegistro || new Date().toISOString().split('T')[0]
        );
        Insertados++;
      }
      BaseDatos.exec('COMMIT;');
      return Respuesta.status(201).json({
        Mensaje: `${Insertados} bovino(s) procesados e importados satisfactoriamente`,
        TotalProcesados: Insertados,
      });
    } catch (ErrorLote: any) {
      BaseDatos.exec('ROLLBACK;');
      console.error('Error al importar lote de bovinos:', ErrorLote);
      return Respuesta.status(500).json({ Mensaje: `Fallo al importar lote: ${ErrorLote?.message || 'Error interno'}` });
    }
  });

  AplicacionServidor.delete('/api/v1/bovinos/:IdArete', (Peticion: Request, Respuesta: Response) => {
    const Sentencia = BaseDatos.prepare('DELETE FROM Bovinos WHERE IdArete = ?');
    const Resultado = Sentencia.run(Peticion.params.IdArete);

    if (Resultado.changes === 0) {
      return Respuesta.status(404).json({ Mensaje: 'Bovino no encontrado' });
    }
    return Respuesta.json({ Mensaje: `Bovino ${Peticion.params.IdArete} eliminado` });
  });

  // ============================================================================
  // 3.5. CATALOGO DE RAZAS Y GENETICA
  // ============================================================================
  AplicacionServidor.get('/api/v1/razas', (_Peticion: Request, Respuesta: Response) => {
    try {
      const Razas = BaseDatos.prepare('SELECT * FROM RazasCatalogo ORDER BY NombreRaza ASC').all();
      return Respuesta.json(Razas);
    } catch (ErrorConsulta) {
      console.error('Error al listar razas:', ErrorConsulta);
      return Respuesta.status(500).json({ Mensaje: 'Error al consultar catalogo de razas' });
    }
  });

  AplicacionServidor.post('/api/v1/razas', (Peticion: Request, Respuesta: Response) => {
    try {
      const { NombreRaza, Descripcion, Categoria } = Peticion.body;
      if (!NombreRaza || !NombreRaza.trim()) {
        return Respuesta.status(400).json({ Mensaje: 'El nombre de la raza es obligatorio' });
      }
      const NombreLimpio = NombreRaza.trim();
      const Sentencia = BaseDatos.prepare(`
        INSERT INTO RazasCatalogo (NombreRaza, Descripcion, Categoria, EsPersonalizada, FechaCreacion)
        VALUES (?, ?, ?, 1, ?)
        ON CONFLICT(NombreRaza) DO UPDATE SET
          Descripcion = excluded.Descripcion,
          Categoria = excluded.Categoria
      `);
      Sentencia.run(
        NombreLimpio,
        Descripcion?.trim() || 'Raza registrada por el usuario',
        Categoria?.trim() || 'General',
        new Date().toISOString().split('T')[0]
      );
      return Respuesta.status(201).json({ Mensaje: `Raza ${NombreLimpio} guardada en el catálogo`, NombreRaza: NombreLimpio });
    } catch (ErrorGuardar) {
      console.error('Error al guardar raza:', ErrorGuardar);
      return Respuesta.status(500).json({ Mensaje: 'Error al registrar raza en el catálogo' });
    }
  });

  AplicacionServidor.delete('/api/v1/razas/:NombreRaza', (Peticion: Request, Respuesta: Response) => {
    try {
      const Sentencia = BaseDatos.prepare('DELETE FROM RazasCatalogo WHERE NombreRaza = ? AND EsPersonalizada = 1');
      const Resultado = Sentencia.run(Peticion.params.NombreRaza);
      if (Resultado.changes === 0) {
        return Respuesta.status(404).json({ Mensaje: 'Raza predeterminada o no encontrada' });
      }
      return Respuesta.json({ Mensaje: `Raza ${Peticion.params.NombreRaza} eliminada del catálogo` });
    } catch (ErrorEliminar) {
      console.error('Error al eliminar raza:', ErrorEliminar);
      return Respuesta.status(500).json({ Mensaje: 'Error al eliminar raza' });
    }
  });

  // ============================================================================
  // 4. ALIMENTACION (GESTION DE INSUMOS POR SITIO O CONSOLIDADO)
  // ============================================================================
  AplicacionServidor.get('/api/v1/alimentacion', (Peticion: Request, Respuesta: Response) => {
    try {
      const { IdSitio } = Peticion.query;

      let Consulta = 'SELECT * FROM RegistrosAlimentacion';
      const Parametros: any[] = [];

      if (IdSitio && typeof IdSitio === 'string' && IdSitio !== 'TODOS' && IdSitio !== 'ALL') {
        Consulta += ' WHERE IdSitio = ?';
        Parametros.push(IdSitio);
      }
      Consulta += ' ORDER BY IdAlimento ASC';

      const Declaracion = BaseDatos.prepare(Consulta);
      const Filas = (Parametros.length > 0 ? Declaracion.all(...Parametros) : Declaracion.all()) as any[];

      const Resultado = Filas.map(F => ({
        IdAlimento: F.IdAlimento,
        IdSitio: F.IdSitio,
        NombreInsumo: F.NombreInsumo,
        TipoCategoria: F.TipoCategoria,
        StockDisponibleKilogramos: Number(F.StockDisponibleKilogramos) || 0,
        CostoPorKilogramo: Number(F.CostoPorKilogramo) || 0,
        RacionDiariaKilogramos: Number(F.RacionDiariaKilogramos) || 0,
        LoteAsignado: F.LoteAsignado || 'Lote General 1',
        CostoDiarioCalculado: Number(((Number(F.RacionDiariaKilogramos) || 0) * (Number(F.CostoPorKilogramo) || 0)).toFixed(2)),
      }));

      return Respuesta.json(Resultado);
    } catch (ErrorGet: any) {
      console.error('Error al consultar alimentacion:', ErrorGet);
      return Respuesta.status(500).json({ Mensaje: `Error al consultar alimentacion: ${ErrorGet?.message || 'Fallo servidor'}` });
    }
  });

  AplicacionServidor.post('/api/v1/alimentacion', (Peticion: Request, Respuesta: Response) => {
    try {
      const Insumo = Peticion.body || {};
      const IdAlimentoFinal = (Insumo.IdAlimento && typeof Insumo.IdAlimento === 'string' && Insumo.IdAlimento.trim())
        ? Insumo.IdAlimento.trim().toUpperCase()
        : `ALM-${Date.now().toString(36).toUpperCase()}`;

      const IdSitioFinal = (Insumo.IdSitio && Insumo.IdSitio !== 'TODOS') ? Insumo.IdSitio : 'SITIO-01';
      const NombreFinal = (Insumo.NombreInsumo && typeof Insumo.NombreInsumo === 'string') ? Insumo.NombreInsumo.trim() : 'Insumo Sin Nombre';
      const TipoCategoriaFinal = Insumo.TipoCategoria || 'Forraje';
      const StockFinal = Math.max(0, Number(Insumo.StockDisponibleKilogramos) || 0);
      const CostoFinal = Math.max(0, Number(Insumo.CostoPorKilogramo) || 0);
      const RacionFinal = Math.max(0, Number(Insumo.RacionDiariaKilogramos) || 0);
      const LoteFinal = (Insumo.LoteAsignado && typeof Insumo.LoteAsignado === 'string') ? Insumo.LoteAsignado.trim() : 'Lote General 1';

      const Sentencia = BaseDatos.prepare(`
        INSERT INTO RegistrosAlimentacion (IdAlimento, IdSitio, NombreInsumo, TipoCategoria, StockDisponibleKilogramos, CostoPorKilogramo, RacionDiariaKilogramos, LoteAsignado)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(IdAlimento) DO UPDATE SET
          IdSitio = excluded.IdSitio,
          NombreInsumo = excluded.NombreInsumo,
          TipoCategoria = excluded.TipoCategoria,
          StockDisponibleKilogramos = excluded.StockDisponibleKilogramos,
          CostoPorKilogramo = excluded.CostoPorKilogramo,
          RacionDiariaKilogramos = excluded.RacionDiariaKilogramos,
          LoteAsignado = excluded.LoteAsignado
      `);

      Sentencia.run(
        IdAlimentoFinal,
        IdSitioFinal,
        NombreFinal,
        TipoCategoriaFinal,
        StockFinal,
        CostoFinal,
        RacionFinal,
        LoteFinal
      );

      return Respuesta.status(201).json({
        Mensaje: 'Insumo registrado en el sitio',
        IdAlimento: IdAlimentoFinal,
        IdSitio: IdSitioFinal
      });
    } catch (ErrorPost: any) {
      console.error('Error al registrar insumo:', ErrorPost);
      return Respuesta.status(500).json({ Mensaje: `Error al registrar insumo: ${ErrorPost?.message || 'Fallo servidor'}` });
    }
  });

  AplicacionServidor.post('/api/v1/alimentacion/consumo', (Peticion: Request, Respuesta: Response) => {
    const { IdAlimento, CantidadKilogramosConsumida, Observaciones, IdSitio } = Peticion.body || {};

    if (!IdAlimento) {
      return Respuesta.status(400).json({ Mensaje: 'IdAlimento es obligatorio' });
    }

    BaseDatos.exec('BEGIN TRANSACTION;');
    try {
      const ConsultaStock = BaseDatos.prepare('SELECT StockDisponibleKilogramos, IdSitio FROM RegistrosAlimentacion WHERE IdAlimento = ?');
      const InsumoActual = ConsultaStock.get(IdAlimento) as any;

      if (!InsumoActual) {
        BaseDatos.exec('ROLLBACK;');
        return Respuesta.status(404).json({ Mensaje: 'Insumo no encontrado' });
      }

      if (Number(CantidadKilogramosConsumida) > Number(InsumoActual.StockDisponibleKilogramos)) {
        BaseDatos.exec('ROLLBACK;');
        return Respuesta.status(400).json({ Mensaje: 'Cantidad solicitada supera el stock en bodega' });
      }

      const NuevoStock = Math.max(0, Number(InsumoActual.StockDisponibleKilogramos) - Number(CantidadKilogramosConsumida));

      const ActualizarStock = BaseDatos.prepare('UPDATE RegistrosAlimentacion SET StockDisponibleKilogramos = ? WHERE IdAlimento = ?');
      ActualizarStock.run(NuevoStock, IdAlimento);

      const RegistrarHistorial = BaseDatos.prepare(`
        INSERT INTO ConsumosAlimentacion (IdSitio, IdAlimento, CantidadKilogramosConsumida, FechaConsumo, Observaciones)
        VALUES (?, ?, ?, ?, ?)
      `);
      RegistrarHistorial.run(
        IdSitio || InsumoActual.IdSitio || 'SITIO-01',
        IdAlimento,
        Number(CantidadKilogramosConsumida),
        new Date().toISOString().split('T')[0],
        Observaciones || null
      );

      BaseDatos.exec('COMMIT;');
      return Respuesta.json({ Mensaje: 'Consumo registrado exitosamente', NuevoStockKilogramos: NuevoStock });
    } catch (ErrorTransaccion: any) {
      BaseDatos.exec('ROLLBACK;');
      return Respuesta.status(500).json({ Mensaje: `Error al procesar transaccion: ${ErrorTransaccion?.message || 'Fallo servidor'}` });
    }
  });

  AplicacionServidor.delete('/api/v1/alimentacion/:IdAlimento', (Peticion: Request, Respuesta: Response) => {
    try {
      const { IdAlimento } = Peticion.params;
      const Sentencia = BaseDatos.prepare('DELETE FROM RegistrosAlimentacion WHERE IdAlimento = ?');
      const Resultado = Sentencia.run(IdAlimento);
      if (Resultado.changes === 0) {
        return Respuesta.status(404).json({ Mensaje: 'Insumo no encontrado' });
      }
      return Respuesta.json({ Mensaje: `Insumo ${IdAlimento} eliminado satisfactoriamente` });
    } catch (ErrorEliminar: any) {
      console.error('Error al eliminar insumo:', ErrorEliminar);
      return Respuesta.status(500).json({ Mensaje: `Error al eliminar insumo: ${ErrorEliminar?.message || 'Fallo servidor'}` });
    }
  });

  // ============================================================================
  // 5. TRASLADOS Y TRANSACCIONES
  // ============================================================================
  AplicacionServidor.post('/api/v1/traslados', (Peticion: Request, Respuesta: Response) => {
    const Traslado = Peticion.body;
    const IdSitioFinal = Traslado.IdSitio || 'SITIO-01';

    BaseDatos.exec('BEGIN TRANSACTION;');
    try {
      const InsertarTraslado = BaseDatos.prepare(`
        INSERT INTO OperacionesTraslado (IdSitio, IdArete, Origen, Destino, FechaTraslado, ProveedorTransporte, Destinatario, FechaEntregaEsperada)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);
      InsertarTraslado.run(
        IdSitioFinal,
        Traslado.IdArete,
        Traslado.Origen,
        Traslado.Destino,
        Traslado.FechaTraslado,
        Traslado.ProveedorTransporte,
        Traslado.Destinatario,
        Traslado.FechaEntregaEsperada
      );

      const ActualizarCorralBovino = BaseDatos.prepare('UPDATE Bovinos SET UbicacionCorral = ? WHERE IdArete = ?');
      ActualizarCorralBovino.run(Traslado.Destino, Traslado.IdArete);

      BaseDatos.exec('COMMIT;');
      return Respuesta.status(201).json({ Mensaje: 'Traslado registrado satisfactoriamente' });
    } catch (ErrorTraslado) {
      BaseDatos.exec('ROLLBACK;');
      return Respuesta.status(500).json({ Mensaje: 'Error al registrar traslado' });
    }
  });

  AplicacionServidor.put('/api/v1/traslados', (Peticion: Request, Respuesta: Response) => {
    const { IdOperacion, IdArete, Origen, Destino, FechaTraslado, ProveedorTransporte, Destinatario, OrigenAnterior, DestinoAnterior, FechaAnterior } = Peticion.body;

    try {
      if (IdOperacion) {
        const Sentencia = BaseDatos.prepare(`
          UPDATE OperacionesTraslado 
          SET Origen = ?, Destino = ?, FechaTraslado = ?, ProveedorTransporte = ?, Destinatario = ?
          WHERE IdOperacion = ?
        `);
        Sentencia.run(Origen, Destino, FechaTraslado, ProveedorTransporte, Destinatario, IdOperacion);
      } else {
        const Sentencia = BaseDatos.prepare(`
          UPDATE OperacionesTraslado 
          SET Origen = ?, Destino = ?, FechaTraslado = ?, ProveedorTransporte = ?, Destinatario = ?
          WHERE IdArete = ? AND Origen = ? AND Destino = ? AND FechaTraslado = ?
        `);
        Sentencia.run(Origen, Destino, FechaTraslado, ProveedorTransporte, Destinatario, IdArete, OrigenAnterior || Origen, DestinoAnterior || Destino, FechaAnterior || FechaTraslado);
      }
      return Respuesta.json({ Mensaje: 'Traslado actualizado satisfactoriamente' });
    } catch (Error: any) {
      console.error('Error al actualizar traslado:', Error);
      return Respuesta.status(500).json({ Mensaje: 'Error al actualizar traslado' });
    }
  });

  AplicacionServidor.delete('/api/v1/traslados/:IdOperacion', (Peticion: Request, Respuesta: Response) => {
    const { IdOperacion } = Peticion.params;
    try {
      const Sentencia = BaseDatos.prepare('DELETE FROM OperacionesTraslado WHERE IdOperacion = ?');
      const Resultado = Sentencia.run(IdOperacion);
      if (Resultado.changes === 0) {
        return Respuesta.status(404).json({ Mensaje: 'Traslado no encontrado' });
      }
      return Respuesta.json({ Mensaje: 'Traslado descartado satisfactoriamente' });
    } catch (Error: any) {
      console.error('Error al descartar traslado:', Error);
      return Respuesta.status(500).json({ Mensaje: 'Error al descartar traslado' });
    }
  });

  AplicacionServidor.post('/api/v1/traslados/descartar', (Peticion: Request, Respuesta: Response) => {
    const { IdOperacion, IdArete, Origen, Destino, FechaTraslado } = Peticion.body;
    try {
      if (IdOperacion) {
        const Sentencia = BaseDatos.prepare('DELETE FROM OperacionesTraslado WHERE IdOperacion = ?');
        Sentencia.run(IdOperacion);
      } else if (IdArete) {
        const Sentencia = BaseDatos.prepare('DELETE FROM OperacionesTraslado WHERE IdArete = ? AND Origen = ? AND Destino = ? AND FechaTraslado = ?');
        Sentencia.run(IdArete, Origen, Destino, FechaTraslado);
      }
      return Respuesta.json({ Mensaje: 'Traslado descartado satisfactoriamente' });
    } catch (Error: any) {
      console.error('Error al descartar traslado:', Error);
      return Respuesta.status(500).json({ Mensaje: 'Error al descartar traslado' });
    }
  });

  AplicacionServidor.post('/api/v1/transacciones', (Peticion: Request, Respuesta: Response) => {
    const Transaccion = Peticion.body;
    const IdSitioFinal = Transaccion.IdSitio || 'SITIO-01';

    BaseDatos.exec('BEGIN TRANSACTION;');
    try {
      const InsertarTx = BaseDatos.prepare(`
        INSERT INTO TransaccionesComerciales (IdSitio, IdArete, TipoTransaccion, Precio, Fecha, ProveedorOComprador)
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      InsertarTx.run(
        IdSitioFinal,
        Transaccion.IdArete,
        Transaccion.TipoTransaccion,
        Number(Transaccion.Precio),
        Transaccion.Fecha,
        Transaccion.ProveedorOComprador
      );

      if (Transaccion.TipoTransaccion === 'Vendido') {
        const ConsultaBovino = BaseDatos.prepare('SELECT EstadoSaludJson FROM Bovinos WHERE IdArete = ?');
        const BovinoFila = ConsultaBovino.get(Transaccion.IdArete) as any;
        if (BovinoFila) {
          const EstadoSaludObj = JSON.parse(BovinoFila.EstadoSaludJson);
          EstadoSaludObj.CondicionActual = 'Vendido';
          EstadoSaludObj.PrecioVenta = Number(Transaccion.Precio);
          EstadoSaludObj.FechaVenta = Transaccion.Fecha;

          const ActualizarSalud = BaseDatos.prepare('UPDATE Bovinos SET EstadoSaludJson = ? WHERE IdArete = ?');
          ActualizarSalud.run(JSON.stringify(EstadoSaludObj), Transaccion.IdArete);
        }
      }

      BaseDatos.exec('COMMIT;');
      return Respuesta.status(201).json({ Mensaje: 'Transaccion registrada satisfactoriamente' });
    } catch (ErrorTx) {
      BaseDatos.exec('ROLLBACK;');
      return Respuesta.status(500).json({ Mensaje: 'Error al registrar transaccion' });
    }
  });

  // ============================================================================
  // 6. ESTADISTICAS Y METRICAS POR SITIO O CONSOLIDADAS
  // ============================================================================
  AplicacionServidor.get('/api/v1/estadisticas', (Peticion: Request, Respuesta: Response) => {
    const { IdSitio } = Peticion.query;

    let ConsultaBovinos = 'SELECT * FROM Bovinos';
    let ConsultaAlimentos = 'SELECT SUM(RacionDiariaKilogramos * CostoPorKilogramo) as CostoTotal FROM RegistrosAlimentacion';
    const Parametros: any[] = [];

    if (IdSitio && typeof IdSitio === 'string' && IdSitio !== 'TODOS' && IdSitio !== 'ALL') {
      ConsultaBovinos += ' WHERE IdSitio = ?';
      ConsultaAlimentos += ' WHERE IdSitio = ?';
      Parametros.push(IdSitio);
    }

    const BovinosFilas = (Parametros.length > 0 ? BaseDatos.prepare(ConsultaBovinos).all(...Parametros) : BaseDatos.prepare(ConsultaBovinos).all()) as any[];
    const TotalBovinos = BovinosFilas.length;

    let TotalVivos = 0;
    let TotalEnfermos = 0;
    let TotalGestantes = 0;

    const DistribucionSexo: Record<string, number> = { Macho: 0, Hembra: 0, Desconocido: 0 };
    const DistribucionRazas: Record<string, number> = {};
    const DistribucionEtapas: Record<string, number> = {};

    for (const Fila of BovinosFilas) {
      const Bio = JSON.parse(Fila.DatosBiologicosJson);
      const Raza = JSON.parse(Fila.ComposicionRazaJson);
      const Salud = JSON.parse(Fila.EstadoSaludJson);

      const Sexo = Bio.Sexo || 'Desconocido';
      DistribucionSexo[Sexo] = (DistribucionSexo[Sexo] || 0) + 1;

      const Etapa = Bio.EtapaEtaria || 'SinEtapa';
      DistribucionEtapas[Etapa] = (DistribucionEtapas[Etapa] || 0) + 1;

      const RazaNombre = Raza.EsMestizo ? 'Mestizo' : (Raza.RazaEspecifica || 'Desconocida');
      DistribucionRazas[RazaNombre] = (DistribucionRazas[RazaNombre] || 0) + 1;

      if (Salud.CondicionActual === 'Vivo') TotalVivos++;
      if (Salud.CondicionMedica === 'Enfermo') TotalEnfermos++;
      if (Salud.EstadoReproductivo?.EstadoReproductivo === 'Embarazo') TotalGestantes++;
    }

    const DeclaracionCosto = BaseDatos.prepare(ConsultaAlimentos);
    const ResultadoCosto = (Parametros.length > 0 ? DeclaracionCosto.get(...Parametros) : DeclaracionCosto.get()) as any;
    const CostoTotalAlimentacionDiario = Number(ResultadoCosto?.CostoTotal || 0);

    return Respuesta.json({
      IdSitio: IdSitio || 'Todos',
      TotalBovinos,
      TotalVivos,
      TotalEnfermos,
      TotalGestantes,
      DistribucionSexo,
      DistribucionRazas,
      DistribucionEtapas,
      CostoTotalAlimentacionDiario: Number(CostoTotalAlimentacionDiario.toFixed(2)),
    });
  });

  // ============================================================================
  // 7. RESPALDO JSON EXPORTACION E IMPORTACION
  // ============================================================================
  AplicacionServidor.get('/api/v1/respaldo/exportar', (_Peticion: Request, Respuesta: Response) => {
    const FilasSitios = BaseDatos.prepare('SELECT * FROM Sitios').all();
    const FilasBovinos = BaseDatos.prepare('SELECT * FROM Bovinos').all() as any[];
    const FilasTraslados = BaseDatos.prepare('SELECT * FROM OperacionesTraslado').all();
    const FilasTransacciones = BaseDatos.prepare('SELECT * FROM TransaccionesComerciales').all();
    const FilasAlimentos = BaseDatos.prepare('SELECT * FROM RegistrosAlimentacion').all();

    const RespaldoJson = {
      FechaExportacion: new Date().toISOString(),
      MotorPrimario: 'SQLite (AgroBovinoDatos.db) + Esquema Supabase',
      FormatoRespaldo: 'JSON Estructurado',
      Sitios: FilasSitios,
      Bovinos: FilasBovinos.map(F => ({
        IdArete: F.IdArete,
        IdSitio: F.IdSitio,
        NombreApodo: F.NombreApodo,
        UbicacionCorral: F.UbicacionCorral,
        PesoActualKilogramos: Number(F.PesoActualKilogramos),
        DatosBiologicos: JSON.parse(F.DatosBiologicosJson),
        ComposicionRaza: JSON.parse(F.ComposicionRazaJson),
        EstadoSalud: JSON.parse(F.EstadoSaludJson),
        FechaRegistro: F.FechaRegistro,
      })),
      OperacionesTraslado: FilasTraslados,
      TransaccionesComerciales: FilasTransacciones,
      RegistrosAlimentacion: FilasAlimentos,
    };

    Respuesta.setHeader('Content-Disposition', `attachment; filename=RespaldoAgroBovino_${new Date().toISOString().split('T')[0]}.json`);
    Respuesta.setHeader('Content-Type', 'application/json');
    return Respuesta.json(RespaldoJson);
  });

  // ============================================================================
  // 8. INTEGRACION Y CONECTOR CON SUPABASE DATABASE
  // ============================================================================

  // Probar conectividad con Supabase
  AplicacionServidor.post('/api/v1/supabase/probar', async (Peticion: Request, Respuesta: Response) => {
    const { UrlSupabase, ClaveSupabase } = Peticion.body;

    if (!UrlSupabase || !ClaveSupabase) {
      return Respuesta.status(400).json({
        Conectado: false,
        Mensaje: 'Se requiere la URL del proyecto y la Anon Key de Supabase',
      });
    }

    try {
      const UrlLimpia = UrlSupabase.trim().replace(/\/$/, '');
      const UrlPrueba = `${UrlLimpia}/rest/v1/`;

      const RespuestaPrueba = await fetch(UrlPrueba, {
        method: 'GET',
        headers: {
          apikey: ClaveSupabase.trim(),
          Authorization: `Bearer ${ClaveSupabase.trim()}`,
        },
      });

      if (RespuestaPrueba.ok || RespuestaPrueba.status === 200 || RespuestaPrueba.status === 404) {
        return Respuesta.json({
          Conectado: true,
          Mensaje: 'Conexion exitosa con el servicio de base de datos de Supabase',
          CodigoEstado: RespuestaPrueba.status,
        });
      } else {
        return Respuesta.status(400).json({
          Conectado: false,
          Mensaje: `Supabase respondio con codigo ${RespuestaPrueba.status}: ${RespuestaPrueba.statusText}`,
        });
      }
    } catch (ErrorConexion: any) {
      return Respuesta.status(500).json({
        Conectado: false,
        Mensaje: `Error al conectar con Supabase: ${ErrorConexion?.message || 'Host inalcanzable'}`,
      });
    }
  });

  // Sincronizar datos locales hacia Supabase
  AplicacionServidor.post('/api/v1/supabase/sincronizar', async (Peticion: Request, Respuesta: Response) => {
    const { UrlSupabase, ClaveSupabase } = Peticion.body;

    if (!UrlSupabase || !ClaveSupabase) {
      return Respuesta.status(400).json({ Mensaje: 'Credenciales de Supabase no suministradas' });
    }

    try {
      const UrlLimpia = UrlSupabase.trim().replace(/\/$/, '');

      // Obtener datos locales
      const SitiosFilas = BaseDatos.prepare('SELECT * FROM Sitios').all() as any[];
      const BovinosFilas = BaseDatos.prepare('SELECT * FROM Bovinos').all() as any[];
      const AlimentosFilas = BaseDatos.prepare('SELECT * FROM RegistrosAlimentacion').all() as any[];

      // Formatear bovinos para Supabase JSONB
      const BovinosParaSupabase = BovinosFilas.map(B => ({
        IdArete: B.IdArete,
        IdSitio: B.IdSitio,
        NombreApodo: B.NombreApodo,
        UbicacionCorral: B.UbicacionCorral,
        PesoActualKilogramos: Number(B.PesoActualKilogramos),
        DatosBiologicosJson: JSON.parse(B.DatosBiologicosJson),
        ComposicionRazaJson: JSON.parse(B.ComposicionRazaJson),
        EstadoSaludJson: JSON.parse(B.EstadoSaludJson),
        FechaRegistro: B.FechaRegistro,
      }));

      // Upsert de Sitios
      if (SitiosFilas.length > 0) {
        await fetch(`${UrlLimpia}/rest/v1/Sitios`, {
          method: 'POST',
          headers: {
            apikey: ClaveSupabase.trim(),
            Authorization: `Bearer ${ClaveSupabase.trim()}`,
            'Content-Type': 'application/json',
            Prefer: 'resolution=merge-duplicates',
          },
          body: JSON.stringify(SitiosFilas),
        });
      }

      // Upsert de Bovinos
      if (BovinosParaSupabase.length > 0) {
        await fetch(`${UrlLimpia}/rest/v1/Bovinos`, {
          method: 'POST',
          headers: {
            apikey: ClaveSupabase.trim(),
            Authorization: `Bearer ${ClaveSupabase.trim()}`,
            'Content-Type': 'application/json',
            Prefer: 'resolution=merge-duplicates',
          },
          body: JSON.stringify(BovinosParaSupabase),
        });
      }

      // Upsert de Alimentos
      if (AlimentosFilas.length > 0) {
        await fetch(`${UrlLimpia}/rest/v1/RegistrosAlimentacion`, {
          method: 'POST',
          headers: {
            apikey: ClaveSupabase.trim(),
            Authorization: `Bearer ${ClaveSupabase.trim()}`,
            'Content-Type': 'application/json',
            Prefer: 'resolution=merge-duplicates',
          },
          body: JSON.stringify(AlimentosFilas),
        });
      }

      return Respuesta.json({
        Mensaje: 'Sincronizacion completada con Supabase',
        Detalle: {
          SitiosSincronizados: SitiosFilas.length,
          BovinosSincronizados: BovinosFilas.length,
          AlimentosSincronizados: AlimentosFilas.length,
        },
      });
    } catch (ErrorSync: any) {
      return Respuesta.status(500).json({
        Mensaje: `Error durante la sincronizacion: ${ErrorSync?.message || 'Fallo de red'}`,
      });
    }
  });

  // ============================================================================
  // INTEGRACION NATIVA POSTGRESQL (SERVIDORES NUBE Y AUTOHOSPEDADOS)
  // ============================================================================

  // Constructor seguro de cliente PostgreSQL
  function CrearClientePostgre(ConfiguracionPostgre: any) {
    const { ConnectionString, Host, Port, User, Password, Database: NombreBd, Ssl } = ConfiguracionPostgre || {};

    if (ConnectionString && String(ConnectionString).trim()) {
      const Cadena = String(ConnectionString).trim();
      const RequiereSsl = Cadena.includes('sslmode=require') || Cadena.includes('ssl=true') || Ssl;
      return new pg.Client({
        connectionString: Cadena,
        ssl: RequiereSsl ? { rejectUnauthorized: false } : undefined,
        connectionTimeoutMillis: 7000,
      });
    }

    const UsarSsl = Boolean(Ssl) || ['neon.tech', 'supabase.co', 'aws.com', 'render.com'].some(D => (Host || '').includes(D));
    return new pg.Client({
      host: Host || 'localhost',
      port: Number(Port) || 5432,
      user: User || 'postgres',
      password: Password || '',
      database: NombreBd || 'postgres',
      ssl: UsarSsl ? { rejectUnauthorized: false } : undefined,
      connectionTimeoutMillis: 7000,
    });
  }

  // Esquema DDL Oficial para PostgreSQL
  const EsquemaDdlPostgres = `
-- AgroBovino - Esquema Relacional de Alta Integridad para PostgreSQL
-- Compatible con PostgreSQL 12+, Supabase, Neon, AWS RDS y servidores propios

CREATE TABLE IF NOT EXISTS Sitios (
    IdSitio VARCHAR(64) PRIMARY KEY,
    NombreSitio VARCHAR(128) NOT NULL,
    UbicacionGeografica VARCHAR(255) DEFAULT 'Ubicación pendiente',
    SuperficieHectareas NUMERIC(10,2) DEFAULT 0.00,
    FechaCreacion DATE NOT NULL DEFAULT CURRENT_DATE
);

CREATE TABLE IF NOT EXISTS Bovinos (
    IdArete VARCHAR(64) PRIMARY KEY,
    IdSitio VARCHAR(64) NOT NULL REFERENCES Sitios(IdSitio) ON DELETE CASCADE,
    NombreApodo VARCHAR(128),
    UbicacionCorral VARCHAR(128) NOT NULL DEFAULT 'Potrero 1',
    PesoActualKilogramos NUMERIC(7,2) NOT NULL DEFAULT 350.00,
    DatosBiologicosJson JSONB NOT NULL DEFAULT '{}'::jsonb,
    ComposicionRazaJson JSONB NOT NULL DEFAULT '{}'::jsonb,
    EstadoSaludJson JSONB NOT NULL DEFAULT '{}'::jsonb,
    FechaRegistro DATE NOT NULL DEFAULT CURRENT_DATE,
    OrigenTipo VARCHAR(64) NOT NULL DEFAULT 'NacidoEnFinca',
    OrigenLugar VARCHAR(255) NOT NULL DEFAULT 'Finca Matriz',
    FechaIngresoOProcedencia DATE NOT NULL DEFAULT CURRENT_DATE,
    CostoCompraLempiras NUMERIC(12,2) DEFAULT 0.00
);

CREATE TABLE IF NOT EXISTS OperacionesTraslado (
    IdOperacion BIGSERIAL PRIMARY KEY,
    IdSitio VARCHAR(64) NOT NULL REFERENCES Sitios(IdSitio) ON DELETE CASCADE,
    IdArete VARCHAR(64) NOT NULL REFERENCES Bovinos(IdArete) ON DELETE CASCADE,
    Origen VARCHAR(128) NOT NULL,
    Destino VARCHAR(128) NOT NULL,
    FechaTraslado DATE NOT NULL,
    ProveedorTransporte VARCHAR(128) NOT NULL DEFAULT '',
    Destinatario VARCHAR(128) NOT NULL DEFAULT '',
    FechaEntregaEsperada DATE NOT NULL DEFAULT CURRENT_DATE
);

CREATE TABLE IF NOT EXISTS TransaccionesComerciales (
    IdTransaccion BIGSERIAL PRIMARY KEY,
    IdSitio VARCHAR(64) NOT NULL REFERENCES Sitios(IdSitio) ON DELETE CASCADE,
    IdArete VARCHAR(64) NOT NULL REFERENCES Bovinos(IdArete) ON DELETE CASCADE,
    TipoTransaccion VARCHAR(32) NOT NULL,
    Precio NUMERIC(12,2) NOT NULL,
    Fecha DATE NOT NULL,
    ProveedorOComprador VARCHAR(128) NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS RegistrosAlimentacion (
    IdAlimento VARCHAR(64) PRIMARY KEY,
    IdSitio VARCHAR(64) NOT NULL REFERENCES Sitios(IdSitio) ON DELETE CASCADE,
    NombreInsumo VARCHAR(128) NOT NULL,
    TipoCategoria VARCHAR(64) NOT NULL,
    StockDisponibleKilogramos NUMERIC(10,2) NOT NULL,
    CostoPorKilogramo NUMERIC(8,2) NOT NULL,
    RacionDiariaKilogramos NUMERIC(8,2) NOT NULL,
    LoteAsignado VARCHAR(128) NOT NULL
);

CREATE TABLE IF NOT EXISTS ConsumosAlimentacion (
    IdConsumo BIGSERIAL PRIMARY KEY,
    IdSitio VARCHAR(64) NOT NULL REFERENCES Sitios(IdSitio) ON DELETE CASCADE,
    IdAlimento VARCHAR(64) NOT NULL REFERENCES RegistrosAlimentacion(IdAlimento) ON DELETE CASCADE,
    CantidadKilogramosConsumida NUMERIC(10,2) NOT NULL,
    FechaConsumo DATE NOT NULL DEFAULT CURRENT_DATE,
    Observaciones TEXT
);

CREATE TABLE IF NOT EXISTS RegistrosFinancierosFinca (
    IdFinanza VARCHAR(64) PRIMARY KEY,
    IdSitio VARCHAR(64) NOT NULL REFERENCES Sitios(IdSitio) ON DELETE CASCADE,
    Tipo VARCHAR(32) NOT NULL,
    Categoria VARCHAR(64) NOT NULL,
    Descripcion VARCHAR(255) NOT NULL,
    Monto NUMERIC(12,2) NOT NULL,
    Fecha DATE NOT NULL,
    Referencia VARCHAR(128)
);

CREATE TABLE IF NOT EXISTS RegistrosVentaLeche (
    IdLeche VARCHAR(64) PRIMARY KEY,
    IdSitio VARCHAR(64) NOT NULL REFERENCES Sitios(IdSitio) ON DELETE CASCADE,
    Fecha DATE NOT NULL,
    LitrosVendidos NUMERIC(10,2) NOT NULL,
    PrecioPorLitro NUMERIC(8,2) NOT NULL,
    TotalLempiras NUMERIC(12,2) NOT NULL,
    Comprador VARCHAR(128) NOT NULL,
    Observaciones TEXT
);

CREATE TABLE IF NOT EXISTS Configuracion (
    Clave VARCHAR(64) PRIMARY KEY,
    Valor TEXT NOT NULL,
    FechaActualizacion TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS IndiceBovinosSitio ON Bovinos(IdSitio);
CREATE INDEX IF NOT EXISTS IndiceBovinosOrigen ON Bovinos(OrigenTipo, OrigenLugar);
CREATE INDEX IF NOT EXISTS IndiceTrasladosSitio ON OperacionesTraslado(IdSitio);
CREATE INDEX IF NOT EXISTS IndiceFinanzasSitio ON RegistrosFinancierosFinca(IdSitio);
`;

  // 1. Obtener configuracion guardada de PostgreSQL
  AplicacionServidor.get('/api/v1/postgres/configuracion', (_Peticion: Request, Respuesta: Response) => {
    try {
      const Declaracion = BaseDatos.prepare("SELECT Valor FROM Configuracion WHERE Clave = 'ConfiguracionPostgre'");
      const Fila = Declaracion.get() as any;
      if (Fila && Fila.Valor) {
        return Respuesta.json(JSON.parse(Fila.Valor));
      }
      return Respuesta.json({
        ConnectionString: '',
        Host: 'localhost',
        Port: '5432',
        User: 'postgres',
        Password: '',
        Database: 'agrobovino',
        Ssl: true,
      });
    } catch {
      return Respuesta.json({});
    }
  });

  // 2. Guardar configuracion de conexion PostgreSQL
  AplicacionServidor.post('/api/v1/postgres/configuracion', (Peticion: Request, Respuesta: Response) => {
    try {
      const ConfiguracionRecibida = Peticion.body || {};
      const ValorJson = JSON.stringify(ConfiguracionRecibida);
      const Sentencia = BaseDatos.prepare(`
        INSERT INTO Configuracion (Clave, Valor, FechaActualizacion)
        VALUES ('ConfiguracionPostgre', ?, ?)
        ON CONFLICT(Clave) DO UPDATE SET Valor = excluded.Valor, FechaActualizacion = excluded.FechaActualizacion
      `);
      Sentencia.run(ValorJson, new Date().toISOString());
      return Respuesta.json({ Mensaje: 'Configuracion de PostgreSQL guardada exitosamente' });
    } catch (ErrorGuardar: any) {
      return Respuesta.status(500).json({ Mensaje: 'Error al guardar configuracion', Error: ErrorGuardar.message });
    }
  });

  // 3. Probar conexion y obtener version/latencia
  AplicacionServidor.post('/api/v1/postgres/test', async (Peticion: Request, Respuesta: Response) => {
    const Cliente = CrearClientePostgre(Peticion.body);
    const InicioTiempo = Date.now();
    try {
      await Cliente.connect();
      const Consulta = await Cliente.query(`
        SELECT 
          version() AS version_completa,
          current_database() AS nombre_bd,
          current_user AS usuario_actual,
          NOW() AS hora_servidor;
      `);
      const LatenciaMs = Date.now() - InicioTiempo;
      await Cliente.end();

      const Fila = Consulta.rows[0] || {};
      return Respuesta.json({
        Exito: true,
        Mensaje: 'Conexion exitosa con base de datos PostgreSQL',
        Version: Fila.version_completa || 'PostgreSQL desconocido',
        BaseDatos: Fila.nombre_bd || 'Desconocida',
        Usuario: Fila.usuario_actual || 'Desconocido',
        HoraServidor: Fila.hora_servidor || new Date().toISOString(),
        LatenciaMs,
      });
    } catch (ErrorConexion: any) {
      try { await Cliente.end(); } catch {}
      return Respuesta.status(400).json({
        Exito: false,
        Mensaje: `No se pudo conectar a PostgreSQL: ${ErrorConexion.message || 'Error de socket o credenciales inválidas'}`,
        CodigoError: ErrorConexion.code || 'ERR_CONEXION',
      });
    }
  });

  // 4. Listar tablas y conteo de registros (Local vs Remoto)
  AplicacionServidor.post('/api/v1/postgres/tablas', async (Peticion: Request, Respuesta: Response) => {
    const Cliente = CrearClientePostgre(Peticion.body);
    try {
      await Cliente.connect();

      // Consultar tablas existentes en esquema public
      const TablasRemotasRes = await Cliente.query(`
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_type = 'BASE TABLE';
      `);
      const TablasEnPostgres = new Set(TablasRemotasRes.rows.map(R => R.table_name.toLowerCase()));

      const TablasMonitoreadas = [
        'Sitios',
        'Bovinos',
        'OperacionesTraslado',
        'TransaccionesComerciales',
        'RegistrosAlimentacion',
        'ConsumosAlimentacion',
        'RegistrosFinancierosFinca',
        'RegistrosVentaLeche',
        'Configuracion'
      ];

      const ResumenTablas = [];

      for (const NombreTabla of TablasMonitoreadas) {
        // Conteo local en SQLite
        let ConteoLocal = 0;
        try {
          const ConteoLocalRes = BaseDatos.prepare(`SELECT COUNT(*) as Conteo FROM ${NombreTabla}`).get() as any;
          ConteoLocal = ConteoLocalRes?.Conteo || 0;
        } catch {
          ConteoLocal = 0;
        }

        // Conteo remoto en PostgreSQL
        let ConteoRemoto = 0;
        const ExisteRemoto = TablasEnPostgres.has(NombreTabla.toLowerCase());

        if (ExisteRemoto) {
          try {
            const ConteoRemotoRes = await Cliente.query(`SELECT COUNT(*) as conteo FROM "${NombreTabla}";`);
            ConteoRemoto = Number(ConteoRemotoRes.rows[0]?.conteo || 0);
          } catch {
            ConteoRemoto = 0;
          }
        }

        ResumenTablas.push({
          NombreTabla,
          ExisteRemoto,
          ConteoLocal,
          ConteoRemoto,
          Diferencia: ConteoLocal - ConteoRemoto,
        });
      }

      await Cliente.end();
      return Respuesta.json({ Exito: true, Tablas: ResumenTablas });
    } catch (ErrorTablas: any) {
      try { await Cliente.end(); } catch {}
      return Respuesta.status(500).json({
        Exito: false,
        Mensaje: `Error al inspeccionar tablas: ${ErrorTablas.message}`,
      });
    }
  });

  // 5. Esquema DDL e instalacion en PostgreSQL
  AplicacionServidor.post('/api/v1/postgres/esquema', async (Peticion: Request, Respuesta: Response) => {
    const { AplicarEsquema, ...Credenciales } = Peticion.body || {};

    if (!AplicarEsquema) {
      return Respuesta.json({
        Exito: true,
        EsquemaDdl: EsquemaDdlPostgres.trim(),
      });
    }

    const Cliente = CrearClientePostgre(Credenciales);
    try {
      await Cliente.connect();
      await Cliente.query(EsquemaDdlPostgres);
      await Cliente.end();
      return Respuesta.json({
        Exito: true,
        Mensaje: 'Esquema y tablas relacionales de AgroBovino creados exitosamente en PostgreSQL',
      });
    } catch (ErrorDdl: any) {
      try { await Cliente.end(); } catch {}
      return Respuesta.status(500).json({
        Exito: false,
        Mensaje: `Error al aplicar DDL en PostgreSQL: ${ErrorDdl.message}`,
      });
    }
  });

  // 6. Sincronizacion Bidireccional (Local <-> PostgreSQL)
  AplicacionServidor.post('/api/v1/postgres/sincronizar', async (Peticion: Request, Respuesta: Response) => {
    const { Direccion = 'LocalHaciaPostgres', ...Credenciales } = Peticion.body || {};
    const Cliente = CrearClientePostgre(Credenciales);

    try {
      await Cliente.connect();

      // Asegurar que las tablas existan antes de sincronizar
      await Cliente.query(EsquemaDdlPostgres);

      if (Direccion === 'LocalHaciaPostgres') {
        // 1. Sincronizar Sitios
        const SitiosLocales = BaseDatos.prepare('SELECT * FROM Sitios').all() as any[];
        for (const Sitio of SitiosLocales) {
          await Cliente.query(`
            INSERT INTO Sitios (IdSitio, NombreSitio, UbicacionGeografica, SuperficieHectareas, FechaCreacion)
            VALUES ($1, $2, $3, $4, $5)
            ON CONFLICT (IdSitio) DO UPDATE SET
              NombreSitio = EXCLUDED.NombreSitio,
              UbicacionGeografica = EXCLUDED.UbicacionGeografica,
              SuperficieHectareas = EXCLUDED.SuperficieHectareas;
          `, [Sitio.IdSitio, Sitio.NombreSitio, Sitio.UbicacionGeografica || '', Number(Sitio.SuperficieHectareas) || 0, Sitio.FechaCreacion]);
        }

        // 2. Sincronizar Bovinos
        const BovinosLocales = BaseDatos.prepare('SELECT * FROM Bovinos').all() as any[];
        for (const Bov of BovinosLocales) {
          const BiologicosJson = Bov.DatosBiologicosJson || '{}';
          const RazaJson = Bov.ComposicionRazaJson || '{}';
          const SaludJson = Bov.EstadoSaludJson || '{}';
          await Cliente.query(`
            INSERT INTO Bovinos (
              IdArete, IdSitio, NombreApodo, UbicacionCorral, PesoActualKilogramos, 
              DatosBiologicosJson, ComposicionRazaJson, EstadoSaludJson, FechaRegistro,
              OrigenTipo, OrigenLugar, FechaIngresoOProcedencia, CostoCompraLempiras
            )
            VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7::jsonb, $8::jsonb, $9, $10, $11, $12, $13)
            ON CONFLICT (IdArete) DO UPDATE SET
              IdSitio = EXCLUDED.IdSitio,
              NombreApodo = EXCLUDED.NombreApodo,
              UbicacionCorral = EXCLUDED.UbicacionCorral,
              PesoActualKilogramos = EXCLUDED.PesoActualKilogramos,
              DatosBiologicosJson = EXCLUDED.DatosBiologicosJson,
              ComposicionRazaJson = EXCLUDED.ComposicionRazaJson,
              EstadoSaludJson = EXCLUDED.EstadoSaludJson,
              OrigenTipo = EXCLUDED.OrigenTipo,
              OrigenLugar = EXCLUDED.OrigenLugar,
              FechaIngresoOProcedencia = EXCLUDED.FechaIngresoOProcedencia,
              CostoCompraLempiras = EXCLUDED.CostoCompraLempiras;
          `, [
            Bov.IdArete,
            Bov.IdSitio || 'SITIO-01',
            Bov.NombreApodo || null,
            Bov.UbicacionCorral || 'Potrero 1',
            Number(Bov.PesoActualKilogramos) || 350,
            BiologicosJson,
            RazaJson,
            SaludJson,
            Bov.FechaRegistro || new Date().toISOString().split('T')[0],
            Bov.OrigenTipo || 'NacidoEnFinca',
            Bov.OrigenLugar || 'Finca Matriz',
            Bov.FechaIngresoOProcedencia || Bov.FechaRegistro || new Date().toISOString().split('T')[0],
            Number(Bov.CostoCompraLempiras) || 0
          ]);
        }

        // 3. Sincronizar Finanzas de la Finca
        const FinanzasLocales = BaseDatos.prepare('SELECT * FROM RegistrosFinancierosFinca').all() as any[];
        for (const Fin of FinanzasLocales) {
          await Cliente.query(`
            INSERT INTO RegistrosFinancierosFinca (IdFinanza, IdSitio, Tipo, Categoria, Descripcion, Monto, Fecha, Referencia)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            ON CONFLICT (IdFinanza) DO UPDATE SET
              Tipo = EXCLUDED.Tipo,
              Categoria = EXCLUDED.Categoria,
              Descripcion = EXCLUDED.Descripcion,
              Monto = EXCLUDED.Monto,
              Fecha = EXCLUDED.Fecha,
              Referencia = EXCLUDED.Referencia;
          `, [Fin.IdFinanza, Fin.IdSitio || 'SITIO-01', Fin.Tipo, Fin.Categoria, Fin.Descripcion, Number(Fin.Monto) || 0, Fin.Fecha, Fin.Referencia || '']);
        }

        // 4. Sincronizar Venta de Leche
        const LecheLocales = BaseDatos.prepare('SELECT * FROM RegistrosVentaLeche').all() as any[];
        for (const Leche of LecheLocales) {
          await Cliente.query(`
            INSERT INTO RegistrosVentaLeche (IdLeche, IdSitio, Fecha, LitrosVendidos, PrecioPorLitro, TotalLempiras, Comprador, Observaciones)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            ON CONFLICT (IdLeche) DO UPDATE SET
              Fecha = EXCLUDED.Fecha,
              LitrosVendidos = EXCLUDED.LitrosVendidos,
              PrecioPorLitro = EXCLUDED.PrecioPorLitro,
              TotalLempiras = EXCLUDED.TotalLempiras,
              Comprador = EXCLUDED.Comprador,
              Observaciones = EXCLUDED.Observaciones;
          `, [Leche.IdLeche, Leche.IdSitio || 'SITIO-01', Leche.Fecha, Number(Leche.LitrosVendidos) || 0, Number(Leche.PrecioPorLitro) || 0, Number(Leche.TotalLempiras) || 0, Leche.Comprador || '', Leche.Observaciones || '']);
        }

        await Cliente.end();
        return Respuesta.json({
          Exito: true,
          Mensaje: 'Datos locales sincronizados exitosamente a PostgreSQL',
          Detalle: {
            Sitios: SitiosLocales.length,
            Bovinos: BovinosLocales.length,
            Finanzas: FinanzasLocales.length,
            VentaLeche: LecheLocales.length,
          },
        });
      } else {
        // PostgresHaciaLocal
        const SitiosRemotos = await Cliente.query('SELECT * FROM Sitios');
        const InsertarSitio = BaseDatos.prepare(`
          INSERT INTO Sitios (IdSitio, NombreSitio, UbicacionGeografica, SuperficieHectareas, FechaCreacion)
          VALUES (?, ?, ?, ?, ?)
          ON CONFLICT(IdSitio) DO UPDATE SET
            NombreSitio = excluded.NombreSitio,
            UbicacionGeografica = excluded.UbicacionGeografica,
            SuperficieHectareas = excluded.SuperficieHectareas
        `);
        for (const S of SitiosRemotos.rows) {
          InsertarSitio.run(S.idsitio || S.IdSitio, S.nombresitio || S.NombreSitio, S.ubicaciongeografica || S.UbicacionGeografica || '', Number(S.superficiehectareas || S.SuperficieHectareas) || 0, S.fechacreacion || S.FechaCreacion || new Date().toISOString().split('T')[0]);
        }

        const BovinosRemotos = await Cliente.query('SELECT * FROM Bovinos');
        const InsertarBovino = BaseDatos.prepare(`
          INSERT INTO Bovinos (
            IdArete, IdSitio, NombreApodo, UbicacionCorral, PesoActualKilogramos, 
            DatosBiologicosJson, ComposicionRazaJson, EstadoSaludJson, FechaRegistro,
            OrigenTipo, OrigenLugar, FechaIngresoOProcedencia, CostoCompraLempiras
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(IdArete) DO UPDATE SET
            IdSitio = excluded.IdSitio,
            NombreApodo = excluded.NombreApodo,
            UbicacionCorral = excluded.UbicacionCorral,
            PesoActualKilogramos = excluded.PesoActualKilogramos,
            DatosBiologicosJson = excluded.DatosBiologicosJson,
            ComposicionRazaJson = excluded.ComposicionRazaJson,
            EstadoSaludJson = excluded.EstadoSaludJson,
            OrigenTipo = excluded.OrigenTipo,
            OrigenLugar = excluded.OrigenLugar,
            FechaIngresoOProcedencia = excluded.FechaIngresoOProcedencia,
            CostoCompraLempiras = excluded.CostoCompraLempiras
        `);
        for (const B of BovinosRemotos.rows) {
          const Arete = B.idarete || B.IdArete;
          const Sitio = B.idsitio || B.IdSitio || 'SITIO-01';
          const Apodo = B.nombreapodo || B.NombreApodo || null;
          const Corral = B.ubicacioncorral || B.UbicacionCorral || 'Potrero 1';
          const Peso = Number(B.pesoactualkilogramos || B.PesoActualKilogramos) || 350;
          const Bio = typeof B.datosbiologicosjson === 'object' ? JSON.stringify(B.datosbiologicosjson) : (B.datosbiologicosjson || '{}');
          const Raza = typeof B.composicionrazajson === 'object' ? JSON.stringify(B.composicionrazajson) : (B.composicionrazajson || '{}');
          const Salud = typeof B.estadosaludjson === 'object' ? JSON.stringify(B.estadosaludjson) : (B.estadosaludjson || '{}');
          const FechaReg = B.fecharegistro || B.FechaRegistro || new Date().toISOString().split('T')[0];
          const TipoOri = B.origentipo || B.OrigenTipo || 'NacidoEnFinca';
          const LugarOri = B.origenlugar || B.OrigenLugar || 'Finca Matriz';
          const FechaOri = B.fechaingresooprocedencia || B.FechaIngresoOProcedencia || FechaReg;
          const Costo = Number(B.costocompralempiras || B.CostoCompraLempiras) || 0;

          InsertarBovino.run(Arete, Sitio, Apodo, Corral, Peso, Bio, Raza, Salud, FechaReg, TipoOri, LugarOri, FechaOri, Costo);
        }

        await Cliente.end();
        return Respuesta.json({
          Exito: true,
          Mensaje: 'Datos de PostgreSQL importados a base de datos local exitosamente',
          Detalle: {
            Sitios: SitiosRemotos.rows.length,
            Bovinos: BovinosRemotos.rows.length,
          },
        });
      }
    } catch (ErrorSync: any) {
      try { await Cliente.end(); } catch {}
      return Respuesta.status(500).json({
        Exito: false,
        Mensaje: `Error en la sincronizacion con PostgreSQL: ${ErrorSync.message}`,
      });
    }
  });

  // 7. Generar Respaldo SQL completo para PostgreSQL
  AplicacionServidor.post('/api/v1/postgres/respaldo-sql', (_Peticion: Request, Respuesta: Response) => {
    try {
      const SitiosFilas = BaseDatos.prepare('SELECT * FROM Sitios').all() as any[];
      const BovinosFilas = BaseDatos.prepare('SELECT * FROM Bovinos').all() as any[];
      const FinanzasFilas = BaseDatos.prepare('SELECT * FROM RegistrosFinancierosFinca').all() as any[];
      const LecheFilas = BaseDatos.prepare('SELECT * FROM RegistrosVentaLeche').all() as any[];

      let ScriptSql = `-- AgroBovino - Volcado de Respaldo para PostgreSQL\n`;
      ScriptSql += `-- Fecha de Generacion: ${new Date().toISOString()}\n\n`;
      ScriptSql += EsquemaDdlPostgres.trim() + '\n\n';

      // Insertar Sitios
      if (SitiosFilas.length > 0) {
        ScriptSql += `-- 1. Insercion de Sitios\n`;
        for (const S of SitiosFilas) {
          const Nombre = S.NombreSitio.replace(/'/g, "''");
          const Ubic = (S.UbicacionGeografica || '').replace(/'/g, "''");
          ScriptSql += `INSERT INTO Sitios (IdSitio, NombreSitio, UbicacionGeografica, SuperficieHectareas, FechaCreacion) VALUES ('${S.IdSitio}', '${Nombre}', '${Ubic}', ${Number(S.SuperficieHectareas) || 0}, '${S.FechaCreacion}') ON CONFLICT (IdSitio) DO NOTHING;\n`;
        }
        ScriptSql += '\n';
      }

      // Insertar Bovinos
      if (BovinosFilas.length > 0) {
        ScriptSql += `-- 2. Insercion de Bovinos con Procedencia\n`;
        for (const B of BovinosFilas) {
          const Apodo = B.NombreApodo ? `'${B.NombreApodo.replace(/'/g, "''")}'` : 'NULL';
          const Corral = (B.UbicacionCorral || 'Potrero 1').replace(/'/g, "''");
          const Bio = (B.DatosBiologicosJson || '{}').replace(/'/g, "''");
          const Raza = (B.ComposicionRazaJson || '{}').replace(/'/g, "''");
          const Salud = (B.EstadoSaludJson || '{}').replace(/'/g, "''");
          const TipoOri = (B.OrigenTipo || 'NacidoEnFinca').replace(/'/g, "''");
          const LugarOri = (B.OrigenLugar || 'Finca Matriz').replace(/'/g, "''");
          const FechaOri = B.FechaIngresoOProcedencia || B.FechaRegistro || new Date().toISOString().split('T')[0];
          const Costo = Number(B.CostoCompraLempiras) || 0;

          ScriptSql += `INSERT INTO Bovinos (IdArete, IdSitio, NombreApodo, UbicacionCorral, PesoActualKilogramos, DatosBiologicosJson, ComposicionRazaJson, EstadoSaludJson, FechaRegistro, OrigenTipo, OrigenLugar, FechaIngresoOProcedencia, CostoCompraLempiras) VALUES ('${B.IdArete}', '${B.IdSitio || 'SITIO-01'}', ${Apodo}, '${Corral}', ${Number(B.PesoActualKilogramos) || 350}, '${Bio}'::jsonb, '${Raza}'::jsonb, '${Salud}'::jsonb, '${B.FechaRegistro}', '${TipoOri}', '${LugarOri}', '${FechaOri}', ${Costo}) ON CONFLICT (IdArete) DO NOTHING;\n`;
        }
        ScriptSql += '\n';
      }

      // Insertar Finanzas
      if (FinanzasFilas.length > 0) {
        ScriptSql += `-- 3. Insercion de Finanzas Ganaderas\n`;
        for (const F of FinanzasFilas) {
          const Desc = F.Descripcion.replace(/'/g, "''");
          const Ref = (F.Referencia || '').replace(/'/g, "''");
          ScriptSql += `INSERT INTO RegistrosFinancierosFinca (IdFinanza, IdSitio, Tipo, Categoria, Descripcion, Monto, Fecha, Referencia) VALUES ('${F.IdFinanza}', '${F.IdSitio || 'SITIO-01'}', '${F.Tipo}', '${F.Categoria}', '${Desc}', ${Number(F.Monto) || 0}, '${F.Fecha}', '${Ref}') ON CONFLICT (IdFinanza) DO NOTHING;\n`;
        }
        ScriptSql += '\n';
      }

      const TotalRegistros = SitiosFilas.length + BovinosFilas.length + FinanzasFilas.length + LecheFilas.length;

      return Respuesta.json({
        Exito: true,
        ScriptSql,
        TotalRegistros,
        Fecha: new Date().toISOString(),
      });
    } catch (ErrorRespaldo: any) {
      return Respuesta.status(500).json({ Exito: false, Mensaje: `Error al generar respaldo SQL: ${ErrorRespaldo.message}` });
    }
  });

  // 8. Restaurar Script SQL en PostgreSQL
  AplicacionServidor.post('/api/v1/postgres/restaurar-sql', async (Peticion: Request, Respuesta: Response) => {
    const { ScriptSql, ...Credenciales } = Peticion.body || {};

    if (!ScriptSql || !String(ScriptSql).trim()) {
      return Respuesta.status(400).json({ Exito: false, Mensaje: 'El contenido del Script SQL no puede estar vacio' });
    }

    const Cliente = CrearClientePostgre(Credenciales);
    try {
      await Cliente.connect();
      await Cliente.query(String(ScriptSql));
      await Cliente.end();

      return Respuesta.json({
        Exito: true,
        Mensaje: 'Script SQL ejecutado y restaurado exitosamente en PostgreSQL',
      });
    } catch (ErrorRestaurar: any) {
      try { await Cliente.end(); } catch {}
      return Respuesta.status(500).json({
        Exito: false,
        Mensaje: `Error al ejecutar script SQL en PostgreSQL: ${ErrorRestaurar.message}`,
      });
    }
  });

  // Servir favicon e icono oficial tanto en desarrollo como en produccion
  AplicacionServidor.get(['/favicon.ico', '/AgroBovino.ico'], (_Peticion: Request, Respuesta: Response) => {
    const RutaIcoPublic = path.join(DirectorioBase, 'public', 'favicon.ico');
    const RutaIcoDist = path.join(DirectorioBase, 'dist', 'favicon.ico');
    const RutaIcoRaiz = path.join(DirectorioBase, 'AgroBovino.ico');
    const RutaFinal = fs.existsSync(RutaIcoPublic) 
      ? RutaIcoPublic 
      : (fs.existsSync(RutaIcoDist) ? RutaIcoDist : RutaIcoRaiz);
    Respuesta.sendFile(RutaFinal);
  });

  // ----------------- INTEGRACION DE VITE EN DESARROLLO -----------------
  if (process.env.NODE_ENV !== 'production') {
    const ServidorVite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    AplicacionServidor.use(ServidorVite.middlewares);
  } else {
    AplicacionServidor.use(express.static(path.join(DirectorioBase, 'dist')));
    AplicacionServidor.get('*', (_Peticion: Request, Respuesta: Response) => {
      Respuesta.sendFile(path.join(DirectorioBase, 'dist', 'index.html'));
    });
  }

  const ServidorHttp = AplicacionServidor.listen(Puerto, '0.0.0.0', () => {
    console.log(`Servidor AgroBovino ejecutandose con motor SQLite nativo en el puerto ${Puerto}`);
  });

  ServidorHttp.on('error', (ErrorServidor: any) => {
    if (ErrorServidor?.code === 'EADDRINUSE') {
      console.warn(`Puerto ${Puerto} ocupado temporalmente. El proceso dev reiniciara en breve.`);
    } else {
      console.error('Error en Servidor HTTP AgroBovino:', ErrorServidor);
    }
  });

  const CerrarLimpio = () => {
    try {
      BaseDatos.close();
    } catch {}
    process.exit(0);
  };

  process.on('SIGTERM', CerrarLimpio);
  process.on('SIGINT', CerrarLimpio);
}

IniciarServidor().catch(ErrorFatal => {
  console.error('Error al arrancar servidor AgroBovino:', ErrorFatal);
});
