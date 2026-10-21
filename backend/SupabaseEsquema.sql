-- AgroBovino - Esquema DDL Oficial para Supabase (PostgreSQL)
-- Reglas de Codificacion NASA: PascalCase estricto, sin guiones bajos, sin tildes, espanol tecnico

-- ============================================================================
-- 1. TABLA DE SITIOS U ORGANIZACIONES (GRANJAS / FINCAS PRODUCTIVAS)
-- ============================================================================
CREATE TABLE IF NOT EXISTS Sitios (
    IdSitio VARCHAR(64) PRIMARY KEY,
    NombreSitio VARCHAR(128) NOT NULL,
    UbicacionGeografica VARCHAR(256),
    SuperficieHectareas NUMERIC(8,2) DEFAULT 0.00,
    FechaCreacion TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================================
-- 2. TABLA DE USUARIOS DEL SISTEMA Y CONTROL DE ROLES (RBAC)
-- ============================================================================
CREATE TABLE IF NOT EXISTS Usuarios (
    IdUsuario VARCHAR(64) PRIMARY KEY,
    NombreUsuario VARCHAR(64) UNIQUE,
    CorreoElectronico VARCHAR(128) UNIQUE NOT NULL,
    ClaveAcceso VARCHAR(256) NOT NULL DEFAULT '',
    NombreCompleto VARCHAR(128) NOT NULL,
    RolUsuario VARCHAR(64) NOT NULL DEFAULT 'Operador', -- 'Administrador', 'Operador'
    IdSitioPredeterminado VARCHAR(64) REFERENCES Sitios(IdSitio) ON DELETE SET NULL,
    Activo BOOLEAN DEFAULT FALSE, -- Auto-registro requiere aprobacion del administrador
    FechaCreacion TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================================
-- 3. TABLA PRINCIPAL DE BOVINOS (POR SITIO O CONSOLIDADO)
-- ============================================================================
CREATE TABLE IF NOT EXISTS Bovinos (
    IdArete VARCHAR(64) PRIMARY KEY,
    IdSitio VARCHAR(64) NOT NULL REFERENCES Sitios(IdSitio) ON DELETE CASCADE,
    NombreApodo VARCHAR(128),
    UbicacionCorral VARCHAR(128) NOT NULL DEFAULT 'Corral 1',
    PesoActualKilogramos NUMERIC(7,2) NOT NULL DEFAULT 350.00,
    DatosBiologicosJson JSONB NOT NULL,
    ComposicionRazaJson JSONB NOT NULL,
    EstadoSaludJson JSONB NOT NULL,
    FechaRegistro TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================================
-- 4. TABLA DE OPERACIONES DE TRASLADO
-- ============================================================================
CREATE TABLE IF NOT EXISTS OperacionesTraslado (
    IdOperacion BIGSERIAL PRIMARY KEY,
    IdSitio VARCHAR(64) NOT NULL REFERENCES Sitios(IdSitio) ON DELETE CASCADE,
    IdArete VARCHAR(64) NOT NULL REFERENCES Bovinos(IdArete) ON DELETE CASCADE,
    Origen VARCHAR(128) NOT NULL,
    Destino VARCHAR(128) NOT NULL,
    FechaTraslado DATE NOT NULL,
    ProveedorTransporte VARCHAR(128) NOT NULL,
    Destinatario VARCHAR(128) NOT NULL,
    FechaEntregaEsperada DATE NOT NULL
);

-- ============================================================================
-- 5. TABLA DE TRANSACCIONES COMERCIALES
-- ============================================================================
CREATE TABLE IF NOT EXISTS TransaccionesComerciales (
    IdTransaccion BIGSERIAL PRIMARY KEY,
    IdSitio VARCHAR(64) NOT NULL REFERENCES Sitios(IdSitio) ON DELETE CASCADE,
    IdArete VARCHAR(64) NOT NULL REFERENCES Bovinos(IdArete) ON DELETE CASCADE,
    TipoTransaccion VARCHAR(32) NOT NULL, -- 'Comprado' o 'Vendido'
    Precio NUMERIC(12,2) NOT NULL,
    Fecha DATE NOT NULL,
    ProveedorOComprador VARCHAR(128) NOT NULL
);

-- ============================================================================
-- 6. TABLA DE REGISTROS DE ALIMENTACION (FEEDING LOGS POR SITIO)
-- ============================================================================
CREATE TABLE IF NOT EXISTS RegistrosAlimentacion (
    IdAlimento VARCHAR(64) PRIMARY KEY,
    IdSitio VARCHAR(64) NOT NULL REFERENCES Sitios(IdSitio) ON DELETE CASCADE,
    NombreInsumo VARCHAR(128) NOT NULL,
    TipoCategoria VARCHAR(64) NOT NULL, -- 'Forraje', 'Concentrado', 'Mineral', 'Suplemento'
    StockDisponibleKilogramos NUMERIC(10,2) NOT NULL,
    CostoPorKilogramo NUMERIC(8,2) NOT NULL,
    RacionDiariaKilogramos NUMERIC(8,2) NOT NULL,
    LoteAsignado VARCHAR(128) NOT NULL
);

-- ============================================================================
-- 7. TABLA DE CONSUMOS DIARIOS DE ALIMENTACION
-- ============================================================================
CREATE TABLE IF NOT EXISTS ConsumosAlimentacion (
    IdConsumo BIGSERIAL PRIMARY KEY,
    IdSitio VARCHAR(64) NOT NULL REFERENCES Sitios(IdSitio) ON DELETE CASCADE,
    IdAlimento VARCHAR(64) NOT NULL REFERENCES RegistrosAlimentacion(IdAlimento) ON DELETE CASCADE,
    CantidadKilogramosConsumida NUMERIC(10,2) NOT NULL,
    FechaConsumo DATE NOT NULL DEFAULT CURRENT_DATE,
    Observaciones TEXT
);

-- ============================================================================
-- INDICES PARA OPTIMIZACION DE CONSULTAS Y FILTRADO POR SITIO
-- ============================================================================
CREATE INDEX IF NOT EXISTS IndiceBovinosSitio ON Bovinos(IdSitio);
CREATE INDEX IF NOT EXISTS IndiceBovinosUbicacion ON Bovinos(UbicacionCorral);
CREATE INDEX IF NOT EXISTS IndiceTrasladosSitio ON OperacionesTraslado(IdSitio);
CREATE INDEX IF NOT EXISTS IndiceTrasladosArete ON OperacionesTraslado(IdArete);
CREATE INDEX IF NOT EXISTS IndiceTransaccionesSitio ON TransaccionesComerciales(IdSitio);
CREATE INDEX IF NOT EXISTS IndiceTransaccionesArete ON TransaccionesComerciales(IdArete);
CREATE INDEX IF NOT EXISTS IndiceAlimentacionSitio ON RegistrosAlimentacion(IdSitio);
CREATE INDEX IF NOT EXISTS IndiceConsumosSitio ON ConsumosAlimentacion(IdSitio);

-- ============================================================================
-- DATOS SEMILLA PARA PRIMERA INICIALIZACION EN SUPABASE
-- ============================================================================
INSERT INTO Sitios (IdSitio, NombreSitio, UbicacionGeografica, SuperficieHectareas)
VALUES 
    ('SITIO-01', 'Rancho Santa Fe - Matriz', 'Zona Valle Central, Sector 4', 240.50),
    ('SITIO-02', 'Hacienda San Jose - Engorde', 'Zona Altiplano Norte, Km 18', 180.00)
ON CONFLICT (IdSitio) DO NOTHING;

INSERT INTO Usuarios (IdUsuario, CorreoElectronico, ClaveAcceso, NombreCompleto, RolUsuario, IdSitioPredeterminado)
VALUES 
    ('USR-ADMIN', 'admin@agrobovino.local', '', 'Administrador Principal', 'Administrador', 'SITIO-01'),
    ('USR-OPERADOR', 'operador@agrobovino.local', 'operador123', 'Operador de Campo 1', 'Operador', 'SITIO-01')
ON CONFLICT (IdUsuario) DO NOTHING;
