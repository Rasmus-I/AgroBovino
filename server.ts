// AgroBovino - Servidor de Alta Integridad con Base de Datos SQLite Nativa
// Arquitectura Hibrida: Persistencia Local SQLite + Integracion Cloud Supabase PostgreSQL
// Reglas de Codificacion NASA: PascalCase estricto, sin guiones bajos, sin tildes, cero bloat

import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { DatabaseSync } from 'node:sqlite';

const FilenameActual = fileURLToPath(import.meta.url);
const DirectorioActual = path.dirname(FilenameActual);
const RutaBaseDatosSqlite = path.join(DirectorioActual, 'AgroBovinoDatos.db');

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
    FechaRegistro TEXT NOT NULL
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
AsegurarColumna('OperacionesTraslado', 'IdSitio', "TEXT NOT NULL DEFAULT 'SITIO-01'");
AsegurarColumna('TransaccionesComerciales', 'IdSitio', "TEXT NOT NULL DEFAULT 'SITIO-01'");
AsegurarColumna('RegistrosAlimentacion', 'IdSitio', "TEXT NOT NULL DEFAULT 'SITIO-01'");
AsegurarColumna('ConsumosAlimentacion', 'IdSitio', "TEXT NOT NULL DEFAULT 'SITIO-01'");

// Asegurar cuentas iniciales: admin y qkthr como cuentas independientes
try {
  BaseDatos.exec(`
    UPDATE Usuarios 
    SET NombreUsuario = 'admin', 
        CorreoElectronico = 'admin@agrobovino.local',
        NombreCompleto = 'Administrador Principal',
        Activo = 1 
    WHERE IdUsuario = 'USR-ADMIN';
  `);

  // Asegurar que exista la cuenta qkthr como cuenta independiente
  const ConsultaQkthr = BaseDatos.prepare("SELECT IdUsuario FROM Usuarios WHERE LOWER(NombreUsuario) = 'qkthr' OR LOWER(CorreoElectronico) = 'qkthr@agrobovino.local'");
  if (!ConsultaQkthr.get()) {
    const InsertarQkthr = BaseDatos.prepare(`
      INSERT INTO Usuarios (IdUsuario, NombreUsuario, CorreoElectronico, ClaveAcceso, NombreCompleto, RolUsuario, IdSitioPredeterminado, Activo, FechaCreacion)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    InsertarQkthr.run(
      'USR-QKTHR',
      'qkthr',
      'qkthr@agrobovino.local',
      '',
      'Usuario qkthr',
      'Ganadero',
      'SITIO-01',
      1,
      new Date().toISOString()
    );
  }
} catch (ErrorAdminUpdate) {
  console.warn('Aviso de actualizacion de cuentas iniciales:', ErrorAdminUpdate);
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
  // Administrador principal
  InsertarUsuario.run(
    'USR-ADMIN',
    'admin',
    'admin@agrobovino.local',
    '',
    'Administrador Principal',
    'Ganadero',
    'SITIO-01',
    1,
    new Date().toISOString()
  );
  // Cuenta independiente qkthr
  InsertarUsuario.run(
    'USR-QKTHR',
    'qkthr',
    'qkthr@agrobovino.local',
    '',
    'Usuario qkthr',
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

// ----------------- SERVIDOR EXPRESS Y RUTAS API REST -----------------
async function IniciarServidor() {
  const AplicacionServidor = express();
  const Puerto = 3000;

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

    return Respuesta.json({
      Mensaje: 'Sesion iniciada exitosamente',
      Usuario: {
        IdUsuario: Usuario.IdUsuario,
        NombreUsuario: Usuario.NombreUsuario || '',
        CorreoElectronico: Usuario.CorreoElectronico,
        NombreCompleto: Usuario.NombreCompleto,
        RolUsuario: Usuario.RolUsuario,
        IdSitioPredeterminado: Usuario.IdSitioPredeterminado,
        TieneClaveConfigurada: Usuario.ClaveAcceso !== '',
      },
    });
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
    if (IdUsuario === 'USR-ADMIN') {
      return Respuesta.status(400).json({ Mensaje: 'No es posible eliminar al Administrador Principal' });
    }
    const Eliminar = BaseDatos.prepare('DELETE FROM Usuarios WHERE IdUsuario = ?');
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

    const BovinosProcesados = Filas.map(Fila => ({
      IdArete: Fila.IdArete,
      IdSitio: Fila.IdSitio,
      NombreApodo: Fila.NombreApodo,
      UbicacionCorral: Fila.UbicacionCorral,
      PesoActualKilogramos: Number(Fila.PesoActualKilogramos),
      DatosBiologicos: JSON.parse(Fila.DatosBiologicosJson),
      ComposicionRaza: JSON.parse(Fila.ComposicionRazaJson),
      EstadoSalud: JSON.parse(Fila.EstadoSaludJson),
      FechaRegistro: Fila.FechaRegistro,
      ListaTraslados: DeclaracionTraslados.all(Fila.IdArete),
      ListaTransacciones: DeclaracionTransacciones.all(Fila.IdArete),
    }));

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

    return Respuesta.json({
      IdArete: Fila.IdArete,
      IdSitio: Fila.IdSitio,
      NombreApodo: Fila.NombreApodo,
      UbicacionCorral: Fila.UbicacionCorral,
      PesoActualKilogramos: Number(Fila.PesoActualKilogramos),
      DatosBiologicos: JSON.parse(Fila.DatosBiologicosJson),
      ComposicionRaza: JSON.parse(Fila.ComposicionRazaJson),
      EstadoSalud: JSON.parse(Fila.EstadoSaludJson),
      FechaRegistro: Fila.FechaRegistro,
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

    SentenciaInsertar.run(
      NuevoBovino.IdArete,
      IdSitioFinal,
      NuevoBovino.NombreApodo || null,
      NuevoBovino.UbicacionCorral || 'Corral 1',
      Number(NuevoBovino.PesoActualKilogramos) || 350,
      JSON.stringify(NuevoBovino.DatosBiologicos),
      JSON.stringify(NuevoBovino.ComposicionRaza),
      JSON.stringify(NuevoBovino.EstadoSalud),
      NuevoBovino.FechaRegistro || new Date().toISOString().split('T')[0]
    );

    return Respuesta.status(201).json({ Mensaje: 'Bovino guardado satisfactoriamente', IdSitio: IdSitioFinal });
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
      StockDisponibleKilogramos: Number(F.StockDisponibleKilogramos),
      CostoPorKilogramo: Number(F.CostoPorKilogramo),
      RacionDiariaKilogramos: Number(F.RacionDiariaKilogramos),
      LoteAsignado: F.LoteAsignado,
      CostoDiarioCalculado: Number((F.RacionDiariaKilogramos * F.CostoPorKilogramo).toFixed(2)),
    }));

    return Respuesta.json(Resultado);
  });

  AplicacionServidor.post('/api/v1/alimentacion', (Peticion: Request, Respuesta: Response) => {
    const Insumo = Peticion.body;

    const IdSitioFinal = Insumo.IdSitio || 'SITIO-01';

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
      Insumo.IdAlimento,
      IdSitioFinal,
      Insumo.NombreInsumo,
      Insumo.TipoCategoria,
      Number(Insumo.StockDisponibleKilogramos),
      Number(Insumo.CostoPorKilogramo),
      Number(Insumo.RacionDiariaKilogramos),
      Insumo.LoteAsignado
    );

    return Respuesta.status(201).json({ Mensaje: 'Insumo registrado en el sitio', IdSitio: IdSitioFinal });
  });

  AplicacionServidor.post('/api/v1/alimentacion/consumo', (Peticion: Request, Respuesta: Response) => {
    const { IdAlimento, CantidadKilogramosConsumida, Observaciones, IdSitio } = Peticion.body;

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

      const NuevoStock = Number(InsumoActual.StockDisponibleKilogramos) - Number(CantidadKilogramosConsumida);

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
    } catch (ErrorTransaccion) {
      BaseDatos.exec('ROLLBACK;');
      return Respuesta.status(500).json({ Mensaje: 'Error al procesar transaccion en base de datos' });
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

  // ----------------- INTEGRACION DE VITE EN DESARROLLO -----------------
  if (process.env.NODE_ENV !== 'production') {
    const ServidorVite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    AplicacionServidor.use(ServidorVite.middlewares);
  } else {
    AplicacionServidor.use(express.static(path.join(DirectorioActual, 'dist')));
    AplicacionServidor.get('*', (_Peticion: Request, Respuesta: Response) => {
      Respuesta.sendFile(path.join(DirectorioActual, 'dist', 'index.html'));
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
