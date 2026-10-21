# AgroBovino - Modulo de Base de Datos Local y Conector Supabase
# Reglas: PascalCase estricto, sin guiones bajos, sin tildes

import sqlite3
import json
import os
from typing import List, Dict, Optional, Any

RutaBaseDatos = os.path.join(os.path.dirname(os.path.dirname(__file__)), "AgroBovinoDatos.db")

class GestorBaseDatos:
    """Administrador de persistencia relacional local y compatibilidad Supabase"""
    def __init__(self, RutaArchivo: str = RutaBaseDatos):
        self.RutaArchivo = RutaArchivo
        self.InicializarTablas()

    def ObtenerConexion(self):
        Conexion = sqlite3.connect(self.RutaArchivo)
        Conexion.row_factory = sqlite3.Row
        return Conexion

    def InicializarTablas(self) -> None:
        with self.ObtenerConexion() as Conexion:
            Cursor = Conexion.cursor()

            # Tabla Sitios
            Cursor.execute("""
            CREATE TABLE IF NOT EXISTS Sitios (
                IdSitio TEXT PRIMARY KEY,
                NombreSitio TEXT NOT NULL,
                UbicacionGeografica TEXT DEFAULT '',
                SuperficieHectareas REAL DEFAULT 0.0,
                FechaCreacion TEXT DEFAULT (datetime('now'))
            )
            """)

            # Tabla Usuarios — identificador por Correo o NombreUsuario, y aprobacion administrativa
            Cursor.execute("""
            CREATE TABLE IF NOT EXISTS Usuarios (
                IdUsuario TEXT PRIMARY KEY,
                NombreUsuario TEXT UNIQUE,
                CorreoElectronico TEXT UNIQUE NOT NULL,
                ClaveAcceso TEXT NOT NULL DEFAULT '',
                NombreCompleto TEXT NOT NULL,
                RolUsuario TEXT NOT NULL DEFAULT 'Operador',
                IdSitioPredeterminado TEXT REFERENCES Sitios(IdSitio),
                Activo INTEGER DEFAULT 1,
                Aprobado INTEGER DEFAULT 1
            )
            """)

            # Migraciones de columnas si la base de datos ya existia
            try:
                Cursor.execute("ALTER TABLE Usuarios ADD COLUMN NombreUsuario TEXT")
            except Exception:
                pass

            try:
                Cursor.execute("ALTER TABLE Usuarios ADD COLUMN Aprobado INTEGER DEFAULT 1")
            except Exception:
                pass

            # Tabla Bovinos con IdSitio obligatorio
            Cursor.execute("""
            CREATE TABLE IF NOT EXISTS Bovinos (
                IdArete TEXT PRIMARY KEY,
                IdSitio TEXT NOT NULL REFERENCES Sitios(IdSitio) ON DELETE CASCADE,
                NombreApodo TEXT,
                UbicacionCorral TEXT DEFAULT 'Corral 1',
                PesoActualKilogramos REAL DEFAULT 350.0,
                DatosBiologicosJson TEXT,
                ComposicionRazaJson TEXT,
                EstadoSaludJson TEXT,
                FechaRegistro TEXT DEFAULT (datetime('now'))
            )
            """)

            # Tabla Traslados con IdSitio obligatorio
            Cursor.execute("""
            CREATE TABLE IF NOT EXISTS OperacionesTraslado (
                IdOperacion INTEGER PRIMARY KEY AUTOINCREMENT,
                IdSitio TEXT NOT NULL REFERENCES Sitios(IdSitio) ON DELETE CASCADE,
                IdArete TEXT NOT NULL REFERENCES Bovinos(IdArete) ON DELETE CASCADE,
                Origen TEXT NOT NULL DEFAULT '',
                Destino TEXT NOT NULL DEFAULT '',
                FechaTraslado TEXT NOT NULL DEFAULT (date('now')),
                ProveedorTransporte TEXT DEFAULT '',
                Destinatario TEXT DEFAULT '',
                FechaEntregaEsperada TEXT DEFAULT ''
            )
            """)

            # Tabla Transacciones Comerciales con IdSitio obligatorio
            Cursor.execute("""
            CREATE TABLE IF NOT EXISTS TransaccionesComerciales (
                IdTransaccion INTEGER PRIMARY KEY AUTOINCREMENT,
                IdSitio TEXT NOT NULL REFERENCES Sitios(IdSitio) ON DELETE CASCADE,
                IdArete TEXT NOT NULL REFERENCES Bovinos(IdArete) ON DELETE CASCADE,
                TipoTransaccion TEXT NOT NULL DEFAULT 'Comprado',
                Precio REAL NOT NULL DEFAULT 0.0,
                Fecha TEXT NOT NULL DEFAULT (date('now')),
                ProveedorOComprador TEXT DEFAULT ''
            )
            """)

            # Tabla Registros de Alimentacion con IdSitio obligatorio
            Cursor.execute("""
            CREATE TABLE IF NOT EXISTS RegistrosAlimentacion (
                IdAlimento TEXT PRIMARY KEY,
                IdSitio TEXT NOT NULL REFERENCES Sitios(IdSitio) ON DELETE CASCADE,
                NombreInsumo TEXT NOT NULL,
                TipoCategoria TEXT NOT NULL DEFAULT 'Forraje',
                StockDisponibleKilogramos REAL DEFAULT 0.0,
                CostoPorKilogramo REAL DEFAULT 0.0,
                RacionDiariaKilogramos REAL DEFAULT 0.0,
                LoteAsignado TEXT DEFAULT ''
            )
            """)

            # Tabla Consumos Diarios con IdSitio obligatorio
            Cursor.execute("""
            CREATE TABLE IF NOT EXISTS ConsumosAlimentacion (
                IdConsumo INTEGER PRIMARY KEY AUTOINCREMENT,
                IdSitio TEXT NOT NULL REFERENCES Sitios(IdSitio) ON DELETE CASCADE,
                IdAlimento TEXT NOT NULL REFERENCES RegistrosAlimentacion(IdAlimento) ON DELETE CASCADE,
                CantidadKilogramosConsumida REAL NOT NULL DEFAULT 0.0,
                FechaConsumo TEXT NOT NULL DEFAULT (date('now')),
                Observaciones TEXT DEFAULT ''
            )
            """)

            # Indices de rendimiento
            Cursor.execute("CREATE INDEX IF NOT EXISTS IndiceBovinosSitio ON Bovinos(IdSitio)")
            Cursor.execute("CREATE INDEX IF NOT EXISTS IndiceTrasladosSitio ON OperacionesTraslado(IdSitio)")
            Cursor.execute("CREATE INDEX IF NOT EXISTS IndiceTransaccionesSitio ON TransaccionesComerciales(IdSitio)")
            Cursor.execute("CREATE INDEX IF NOT EXISTS IndiceAlimentacionSitio ON RegistrosAlimentacion(IdSitio)")

            Conexion.commit()

            # Poblar datos iniciales de prueba si la tabla Sitios esta vacia
            Cursor.execute("SELECT COUNT(*) FROM Sitios")
            CantidadSitios = Cursor.fetchone()[0]
            if CantidadSitios == 0:
                self.SembrarDatosIniciales(Cursor)
                Conexion.commit()

    def SembrarDatosIniciales(self, Cursor) -> None:
        # Sitios de demostración
        Cursor.execute("""
        INSERT OR IGNORE INTO Sitios (IdSitio, NombreSitio, UbicacionGeografica, SuperficieHectareas)
        VALUES ('SITIO-01', 'Rancho Santa Fe - Matriz', 'Zona Valle Central, Sector 4', 240.5)
        """)
        Cursor.execute("""
        INSERT OR IGNORE INTO Sitios (IdSitio, NombreSitio, UbicacionGeografica, SuperficieHectareas)
        VALUES ('SITIO-02', 'Hacienda San Jose - Engorde', 'Zona Altiplano Norte, Km 18', 180.0)
        """)

        # Cuenta Ganadero inicial: controla la asignacion de administradores
        Cursor.execute("""
        INSERT OR IGNORE INTO Usuarios (IdUsuario, NombreUsuario, CorreoElectronico, ClaveAcceso, NombreCompleto, RolUsuario, IdSitioPredeterminado, Activo, Aprobado)
        VALUES ('USR-ADMIN', 'qkthr', 'admin@agrobovino.local', '', 'Administrador Principal', 'Ganadero', 'SITIO-01', 1, 1)
        """)

        # Alimentos demo por sitio
        InsumosIniciales = [
            ("ALM-01", "SITIO-01", "Heno de Alfalfa Premium", "Forraje", 12500.0, 4.50, 12.0, "Lote General 1"),
            ("ALM-02", "SITIO-01", "Ensilado de Maiz", "Forraje", 28000.0, 2.80, 18.0, "Lote Vacas Productoras"),
            ("ALM-03", "SITIO-01", "Concentrado Proteico 18%", "Concentrado", 6400.0, 9.20, 4.5, "Lote Terneros"),
            ("ALM-05", "SITIO-02", "Pasto Guinea Seco", "Forraje", 8500.0, 3.20, 10.0, "Lote Engorde Norte"),
        ]
        for Insumo in InsumosIniciales:
            Cursor.execute("""
            INSERT OR IGNORE INTO RegistrosAlimentacion
                (IdAlimento, IdSitio, NombreInsumo, TipoCategoria, StockDisponibleKilogramos, CostoPorKilogramo, RacionDiariaKilogramos, LoteAsignado)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """, Insumo)

        # Bovinos iniciales representativos
        Bovino1Bio = json.dumps({
            "Sexo": "Hembra",
            "FechaNacimiento": "2023-03-15",
            "EtapaEtaria": "Vaca",
            "Temperamento": ["Tranquila", "Docil", "Mansa"]
        })
        Bovino1Raza = json.dumps({
            "EsMestizo": False,
            "RazaEspecifica": "Angus",
            "PorcentajesMestizaje": {"Angus": 100.0}
        })
        Bovino1Salud = json.dumps({
            "CondicionActual": "Vivo",
            "CausaMuerte": None,
            "FechaMuerte": None,
            "PrecioVenta": None,
            "FechaVenta": None,
            "FechaEsperadaTraslado": None,
            "CondicionMedica": "Sano",
            "TipoEnfermedad": "N/A",
            "TipoEnfermedadTransmitida": None,
            "CondicionFisica": 4,
            "EstadoReproductivo": {
                "EstadoReproductivo": "Embarazo",
                "DuracionEmbarazoMeses": 6
            }
        })
        Cursor.execute("""
        INSERT OR IGNORE INTO Bovinos
            (IdArete, IdSitio, NombreApodo, UbicacionCorral, PesoActualKilogramos, DatosBiologicosJson, ComposicionRazaJson, EstadoSaludJson, FechaRegistro)
        VALUES ('BOV-101', 'SITIO-01', 'La Consentida', 'Potrero Norte 3', 520.0, ?, ?, ?, '2023-04-01')
        """, (Bovino1Bio, Bovino1Raza, Bovino1Salud))

        Bovino2Bio = json.dumps({
            "Sexo": "Macho",
            "FechaNacimiento": "2022-08-10",
            "EtapaEtaria": "Toro",
            "Temperamento": ["Lider", "Vigilante", "Imponente"]
        })
        Bovino2Raza = json.dumps({
            "EsMestizo": True,
            "RazaEspecifica": "Mestizo",
            "PorcentajesMestizaje": {"Brahman": 50.0, "Simmental": 50.0}
        })
        Bovino2Salud = json.dumps({
            "CondicionActual": "Vivo",
            "CausaMuerte": None,
            "FechaMuerte": None,
            "PrecioVenta": None,
            "FechaVenta": None,
            "FechaEsperadaTraslado": None,
            "CondicionMedica": "Sano",
            "TipoEnfermedad": "N/A",
            "TipoEnfermedadTransmitida": None,
            "CondicionFisica": 5,
            "EstadoReproductivo": {
                "EstadoReproductivo": "Fertil",
                "DuracionEmbarazoMeses": None
            }
        })
        Cursor.execute("""
        INSERT OR IGNORE INTO Bovinos
            (IdArete, IdSitio, NombreApodo, UbicacionCorral, PesoActualKilogramos, DatosBiologicosJson, ComposicionRazaJson, EstadoSaludJson, FechaRegistro)
        VALUES ('BOV-202', 'SITIO-01', 'General', 'Corral Reproduccion 1', 780.0, ?, ?, ?, '2022-09-01')
        """, (Bovino2Bio, Bovino2Raza, Bovino2Salud))

        Bovino3Bio = json.dumps({
            "Sexo": "Macho",
            "FechaNacimiento": "2024-01-20",
            "EtapaEtaria": "Novillo",
            "Temperamento": ["Curioso", "Energetico"]
        })
        Bovino3Raza = json.dumps({
            "EsMestizo": False,
            "RazaEspecifica": "Hereford",
            "PorcentajesMestizaje": {"Hereford": 100.0}
        })
        Bovino3Salud = json.dumps({
            "CondicionActual": "Vivo",
            "CausaMuerte": None,
            "FechaMuerte": None,
            "PrecioVenta": None,
            "FechaVenta": None,
            "FechaEsperadaTraslado": None,
            "CondicionMedica": "Enfermo",
            "TipoEnfermedad": "Neumonia Bovina Leve",
            "TipoEnfermedadTransmitida": None,
            "CondicionFisica": 3,
            "EstadoReproductivo": {
                "EstadoReproductivo": "Fertil",
                "DuracionEmbarazoMeses": None
            }
        })
        Cursor.execute("""
        INSERT OR IGNORE INTO Bovinos
            (IdArete, IdSitio, NombreApodo, UbicacionCorral, PesoActualKilogramos, DatosBiologicosJson, ComposicionRazaJson, EstadoSaludJson, FechaRegistro)
        VALUES ('BOV-303', 'SITIO-01', 'Lucero', 'Corral Cuarentena', 310.0, ?, ?, ?, '2024-02-12')
        """, (Bovino3Bio, Bovino3Raza, Bovino3Salud))

        Bovino4Bio = json.dumps({
            "Sexo": "Macho",
            "FechaNacimiento": "2023-01-10",
            "EtapaEtaria": "Novillo",
            "Temperamento": ["Agil", "Alerta"]
        })
        Bovino4Raza = json.dumps({
            "EsMestizo": False,
            "RazaEspecifica": "Charolais",
            "PorcentajesMestizaje": {"Charolais": 100.0}
        })
        Bovino4Salud = json.dumps({
            "CondicionActual": "Vivo",
            "CausaMuerte": None,
            "FechaMuerte": None,
            "PrecioVenta": None,
            "FechaVenta": None,
            "FechaEsperadaTraslado": None,
            "CondicionMedica": "Sano",
            "TipoEnfermedad": "N/A",
            "TipoEnfermedadTransmitida": None,
            "CondicionFisica": 5,
            "EstadoReproductivo": {
                "EstadoReproductivo": "Fertil",
                "DuracionEmbarazoMeses": None
            }
        })
        Cursor.execute("""
        INSERT OR IGNORE INTO Bovinos
            (IdArete, IdSitio, NombreApodo, UbicacionCorral, PesoActualKilogramos, DatosBiologicosJson, ComposicionRazaJson, EstadoSaludJson, FechaRegistro)
        VALUES ('BOV-404', 'SITIO-02', 'Relampago', 'Lote Engorde A', 640.0, ?, ?, ?, '2023-02-01')
        """, (Bovino4Bio, Bovino4Raza, Bovino4Salud))
