# AgroBovino - Esquemas Pydantic para Validacion de API REST
# Reglas de Codificacion: PascalCase estricto, sin guiones bajos, sin tildes

from typing import List, Dict, Optional, Any
from pydantic import BaseModel, Field

# ============================================================================
# AUTENTICACION
# ============================================================================

class SolicitudIniciarSesion(BaseModel):
    IdentificadorAcceso: str  # Correo electronico o Nombre de Usuario
    ClaveAcceso: str

class SolicitudRegistro(BaseModel):
    NombreCompleto: str
    NombreUsuario: Optional[str] = None
    CorreoElectronico: str
    ClaveAcceso: str = ""
    RolUsuario: str = "Operador"
    IdSitioPredeterminado: Optional[str] = None

class SolicitudAprobarUsuario(BaseModel):
    IdUsuario: str
    Aprobado: bool = True

class SolicitudActualizarPerfil(BaseModel):
    IdUsuario: str
    NombreCompleto: Optional[str] = None
    NuevaClaveAcceso: Optional[str] = None
    ClaveAccesoActual: Optional[str] = None
    IdSitioPredeterminado: Optional[str] = None

class RespuestaAutenticacion(BaseModel):
    TokenAcceso: str
    TipoToken: str = "Bearer"
    Usuario: Dict[str, Any]

# ============================================================================
# SITIOS U ORGANIZACIONES
# ============================================================================

class EsquemaSitioCrear(BaseModel):
    IdSitio: Optional[str] = None
    NombreSitio: str
    UbicacionGeografica: Optional[str] = ""
    SuperficieHectareas: Optional[float] = 0.0

class RespuestaSitio(BaseModel):
    Mensaje: str
    Sitio: Dict[str, Any]

# ============================================================================
# BOVINOS
# ============================================================================

class EsquemaDatosBiologicos(BaseModel):
    Sexo: str = Field(default="Macho", description="Macho, Hembra, Desconocido")
    FechaNacimiento: str
    EtapaEtaria: Optional[str] = None
    Temperamento: List[str] = Field(default_factory=lambda: ["Docil", "Tranquilo"])

class EsquemaComposicionRaza(BaseModel):
    EsMestizo: bool = False
    RazaEspecifica: Optional[str] = "Angus"
    PorcentajesMestizaje: Optional[Dict[str, float]] = None

class EsquemaEstadoReproductivo(BaseModel):
    EstadoReproductivo: str = "NoHaParido"
    DuracionEmbarazoMeses: Optional[int] = None

class EsquemaEstadoSalud(BaseModel):
    CondicionActual: str = "Vivo"
    CausaMuerte: Optional[str] = None
    FechaMuerte: Optional[str] = None
    PrecioVenta: Optional[float] = None
    FechaVenta: Optional[str] = None
    FechaEsperadaTraslado: Optional[str] = None
    CondicionMedica: str = "Sano"
    TipoEnfermedad: str = "N/A"
    TipoEnfermedadTransmitida: Optional[str] = None
    CondicionFisica: int = 4
    EstadoReproductivo: EsquemaEstadoReproductivo

class EsquemaBovinoCrear(BaseModel):
    IdArete: str
    IdSitio: str
    NombreApodo: Optional[str] = None
    UbicacionCorral: str = "Corral 1"
    PesoActualKilogramos: float = 350.0
    DatosBiologicos: EsquemaDatosBiologicos
    ComposicionRaza: EsquemaComposicionRaza
    EstadoSalud: EsquemaEstadoSalud

class EsquemaBovinoActualizar(BaseModel):
    IdSitio: Optional[str] = None
    NombreApodo: Optional[str] = None
    UbicacionCorral: Optional[str] = None
    PesoActualKilogramos: Optional[float] = None
    DatosBiologicos: Optional[EsquemaDatosBiologicos] = None
    ComposicionRaza: Optional[EsquemaComposicionRaza] = None
    EstadoSalud: Optional[EsquemaEstadoSalud] = None

# ============================================================================
# TRASLADOS Y TRANSACCIONES
# ============================================================================

class EsquemaOperacionTraslado(BaseModel):
    IdArete: str
    IdSitio: str
    Origen: str
    Destino: str
    FechaTraslado: str
    ProveedorTransporte: str = ""
    Destinatario: str = ""
    FechaEntregaEsperada: str = ""

class EsquemaTransaccionComercial(BaseModel):
    IdArete: str
    IdSitio: str
    TipoTransaccion: str  # 'Comprado' | 'Vendido'
    Precio: float
    Fecha: str
    ProveedorOComprador: str = ""

# ============================================================================
# ALIMENTACION
# ============================================================================

class EsquemaRegistroAlimentacion(BaseModel):
    IdAlimento: str
    IdSitio: str
    NombreInsumo: str
    TipoCategoria: str
    StockDisponibleKilogramos: float
    CostoPorKilogramo: float
    RacionDiariaKilogramos: float
    LoteAsignado: str
    CostoDiarioCalculado: Optional[float] = None

class EsquemaConsumoDiario(BaseModel):
    IdAlimento: str
    IdSitio: Optional[str] = None
    CantidadKilogramosConsumida: float
    FechaConsumo: str
    Observaciones: Optional[str] = None

# ============================================================================
# SUPABASE
# ============================================================================

class SolicitudConexionSupabase(BaseModel):
    UrlSupabase: str
    ClaveSupabase: str

# ============================================================================
# ESTADISTICAS
# ============================================================================

class RespuestaResumenEstadistico(BaseModel):
    IdSitio: Optional[str] = None
    TotalBovinos: int
    TotalVivos: int
    TotalEnfermos: int
    TotalGestantes: int
    DistribucionSexo: Dict[str, int]
    DistribucionRazas: Dict[str, int]
    DistribucionEtapas: Dict[str, int]
    CostoTotalAlimentacionDiario: float
