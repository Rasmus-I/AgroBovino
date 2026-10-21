# AgroBovino - Sistema de Manejo de Ganado Bovino
# Modelos del Dominio en Espanol segun Especificaciones de Arquitectura
# Reglas de Codificacion: PascalCase estricto, sin guiones bajos, sin tildes

from datetime import datetime, date
from typing import List, Dict, Optional, Any

class DatosBiologicos:
    """Clase para registrar datos biologicos, sexo, edad y temperamento"""
    def __init__(self, Sexo: str = "Desconocido", FechaNacimiento: Optional[str] = None, Temperamento: Optional[List[str]] = None):
        self.Sexo = Sexo
        self.FechaNacimiento = FechaNacimiento or datetime.now().strftime("%Y-%m-%d")
        self.Temperamento = Temperamento or ["Tranquilo", "Docil", "Saludable"]
        self.EtapaEtaria = self.CalcularEtapaEtaria()

    def DesignarSexo(self, NuevoSexo: str) -> None:
        OpcionesValidas = ["Macho", "Hembra", "Desconocido"]
        if NuevoSexo in OpcionesValidas:
            self.Sexo = NuevoSexo
            self.EtapaEtaria = self.CalcularEtapaEtaria()
        else:
            raise ValueError(f"Sexo no valido. Debe ser uno de: {OpcionesValidas}")

    def CalcularEtapaEtaria(self) -> str:
        try:
            FechaNac = datetime.strptime(self.FechaNacimiento, "%Y-%m-%d").date()
            DiasVida = (date.today() - FechaNac).days
            MesesVida = DiasVida // 30
        except Exception:
            MesesVida = 12

        if self.Sexo == "Macho":
            if MesesVida < 8:
                return "Ternero"
            elif MesesVida < 24:
                return "Novillo"
            else:
                return "Toro"
        elif self.Sexo == "Hembra":
            if MesesVida < 8:
                return "Ternera"
            elif MesesVida < 24:
                return "Vaquilla"
            else:
                return "Vaca"
        else:
            if MesesVida < 8:
                return "Cria"
            else:
                return "BovinoJoven"

    def AsignarTemperamento(self, ListaEtiquetas: List[str]) -> None:
        if 1 <= len(ListaEtiquetas) <= 5:
            self.Temperamento = ListaEtiquetas
        else:
            raise ValueError("El temperamento debe contener entre 1 y 5 etiquetas descriptivas")

    def ObtenerDiccionario(self) -> Dict[str, Any]:
        return {
            "Sexo": self.Sexo,
            "FechaNacimiento": self.FechaNacimiento,
            "EtapaEtaria": self.EtapaEtaria,
            "Temperamento": self.Temperamento
        }


class ComposicionRaza:
    """Clase para gestionar la pureza o porcentaje de mestizaje de razas"""
    def __init__(self, EsMestizo: bool = False, RazaEspecifica: Optional[str] = "Angus", PorcentajesMestizaje: Optional[Dict[str, float]] = None):
        self.EsMestizo = EsMestizo
        self.RazaEspecifica = RazaEspecifica if not EsMestizo else "Mestizo"
        self.PorcentajesMestizaje = PorcentajesMestizaje or ({"Angus": 50.0, "Brahman": 50.0} if EsMestizo else {self.RazaEspecifica: 100.0})

    def DesignarRaza(self, EsMestizo: bool, RazaEspecifica: Optional[str] = None) -> None:
        self.EsMestizo = EsMestizo
        if not EsMestizo and RazaEspecifica:
            self.RazaEspecifica = RazaEspecifica
            self.PorcentajesMestizaje = {RazaEspecifica: 100.0}
        elif EsMestizo:
            self.RazaEspecifica = "Mestizo"

    def PorcentajeRaza(self, DistribucionRazas: Dict[str, float]) -> bool:
        SumaTotal = sum(DistribucionRazas.values())
        if abs(SumaTotal - 100.0) < 0.01:
            self.PorcentajesMestizaje = DistribucionRazas
            self.EsMestizo = True
            self.RazaEspecifica = "Mestizo"
            return True
        else:
            raise ValueError(f"La suma de porcentajes de mestizaje debe ser 100%. Total actual: {SumaTotal}")

    def ObtenerDiccionario(self) -> Dict[str, Any]:
        return {
            "EsMestizo": self.EsMestizo,
            "RazaEspecifica": self.RazaEspecifica,
            "PorcentajesMestizaje": self.PorcentajesMestizaje
        }


class EstadoReproductivo:
    """Clase para control del estado reproductivo de machos y hembras"""
    def __init__(self, EstadoReproductivoValor: str = "NoHaParido", DuracionEmbarazoMeses: Optional[int] = None):
        self.EstadoReproductivo = EstadoReproductivoValor
        self.DuracionEmbarazoMeses = DuracionEmbarazoMeses

    def CambiarEstadoReproductivo(self, NuevoEstado: str, DuracionMeses: Optional[int] = None) -> None:
        EstadosValidos = ["NoHaParido", "Embarazo", "RecienParido", "Infertil", "Fertil", "Castrado", "Otro"]
        if NuevoEstado in EstadosValidos:
            self.EstadoReproductivo = NuevoEstado
            self.DuracionEmbarazoMeses = DuracionMeses if NuevoEstado == "Embarazo" else None
        else:
            raise ValueError(f"Estado reproductivo invalido. Opciones: {EstadosValidos}")

    def ObtenerDiccionario(self) -> Dict[str, Any]:
        return {
            "EstadoReproductivo": self.EstadoReproductivo,
            "DuracionEmbarazoMeses": self.DuracionEmbarazoMeses
        }


class EstadoSalud:
    """Clase para condicion vital, diagnosticos medicos y defuncion"""
    def __init__(self, CondicionActual: str = "Vivo", CondicionMedica: str = "Sano", CondicionFisica: int = 4):
        self.CondicionActual = CondicionActual
        self.CausaMuerte = None
        self.FechaMuerte = None
        self.PrecioVenta = None
        self.FechaVenta = None
        self.FechaEsperadaTraslado = None

        self.CondicionMedica = CondicionMedica
        self.TipoEnfermedad = "N/A"
        self.TipoEnfermedadTransmitida = None
        self.CondicionFisica = CondicionFisica
        self.EstadoReproductivo = EstadoReproductivo()

    def GenerarCondicionMedica(self, CondicionM: str, Enfermedad: str = "N/A", EnfermedadPrevia: Optional[str] = None) -> None:
        CondicionesValidas = ["Sano", "Enfermo", "RecientementeRecuperado"]
        if CondicionM in CondicionesValidas:
            self.CondicionMedica = CondicionM
            self.TipoEnfermedad = Enfermedad if CondicionM == "Enfermo" else "N/A"
            self.TipoEnfermedadTransmitida = EnfermedadPrevia if CondicionM == "RecientementeRecuperado" else None
        else:
            raise ValueError(f"Condicion medica invalida. Opciones: {CondicionesValidas}")

    def RegistrarMuerte(self, Causa: str, Fecha: str) -> None:
        self.CondicionActual = "Muerto"
        self.CausaMuerte = Causa
        self.FechaMuerte = Fecha

    def RegistrarVenta(self, Precio: float, Fecha: str) -> None:
        self.CondicionActual = "Vendido"
        self.PrecioVenta = Precio
        self.FechaVenta = Fecha

    def RegistrarEsperaTraslado(self, FechaEsperada: str) -> None:
        self.CondicionActual = "EnEsperaDeTraslado"
        self.FechaEsperadaTraslado = FechaEsperada

    def ObtenerDiccionario(self) -> Dict[str, Any]:
        return {
            "CondicionActual": self.CondicionActual,
            "CausaMuerte": self.CausaMuerte,
            "FechaMuerte": self.FechaMuerte,
            "PrecioVenta": self.PrecioVenta,
            "FechaVenta": self.FechaVenta,
            "FechaEsperadaTraslado": self.FechaEsperadaTraslado,
            "CondicionMedica": self.CondicionMedica,
            "TipoEnfermedad": self.TipoEnfermedad,
            "TipoEnfermedadTransmitida": self.TipoEnfermedadTransmitida,
            "CondicionFisica": self.CondicionFisica,
            "EstadoReproductivo": self.EstadoReproductivo.ObtenerDiccionario()
        }


class OperacionTraslado:
    """Clase para registro de movimientos logisticos y traslados"""
    def __init__(self, Origen: str, Destino: str, FechaTraslado: str, ProveedorTransporte: str, Destinatario: str, FechaEntregaEsperada: str):
        self.Origen = Origen
        self.Destino = Destino
        self.FechaTraslado = FechaTraslado
        self.ProveedorTransporte = ProveedorTransporte
        self.Destinatario = Destinatario
        self.FechaEntregaEsperada = FechaEntregaEsperada

    @classmethod
    def TrasladosGeneracion(cls, Origen: str, Destino: str, Fecha: str, Transportista: str = "Transportes del Norte", Destinatario: str = "Rancho Central", FechaEntrega: Optional[str] = None):
        return cls(
            Origen=Origen,
            Destino=Destino,
            FechaTraslado=Fecha,
            ProveedorTransporte=Transportista,
            Destinatario=Destinatario,
            FechaEntregaEsperada=FechaEntrega or Fecha
        )

    def ObtenerDiccionario(self) -> Dict[str, Any]:
        return {
            "Origen": self.Origen,
            "Destino": self.Destino,
            "FechaTraslado": self.FechaTraslado,
            "ProveedorTransporte": self.ProveedorTransporte,
            "Destinatario": self.Destinatario,
            "FechaEntregaEsperada": self.FechaEntregaEsperada
        }


class TransaccionComercial:
    """Clase para registro financiero de compras o ventas de animales"""
    def __init__(self, TipoTransaccion: str, Precio: float, Fecha: str, ProveedorOComprador: str):
        self.TipoTransaccion = TipoTransaccion
        self.Precio = Precio
        self.Fecha = Fecha
        self.ProveedorOComprador = ProveedorOComprador

    @classmethod
    def TrasladosComercial(cls, Tipo: str, Precio: float, Fecha: str, ProveedorOComprador: str):
        if Tipo not in ["Comprado", "Vendido"]:
            raise ValueError("TipoTransaccion debe ser 'Comprado' o 'Vendido'")
        return cls(TipoTransaccion=Tipo, Precio=Precio, Fecha=Fecha, ProveedorOComprador=ProveedorOComprador)

    def ObtenerDiccionario(self) -> Dict[str, Any]:
        return {
            "TipoTransaccion": self.TipoTransaccion,
            "Precio": self.Precio,
            "Fecha": self.Fecha,
            "ProveedorOComprador": self.ProveedorOComprador
        }


class RegistroAlimentacion:
    """Clase para Feeding Logs: insumos, inventario, costos y asignacion de raciones"""
    def __init__(self, IdAlimento: str, NombreInsumo: str, TipoCategoria: str, StockDisponibleKilogramos: float, CostoPorKilogramo: float, RacionDiariaKilogramos: float, LoteAsignado: str):
        self.IdAlimento = IdAlimento
        self.NombreInsumo = NombreInsumo
        self.TipoCategoria = TipoCategoria
        self.StockDisponibleKilogramos = StockDisponibleKilogramos
        self.CostoPorKilogramo = CostoPorKilogramo
        self.RacionDiariaKilogramos = RacionDiariaKilogramos
        self.LoteAsignado = LoteAsignado

    def RegistrarConsumoDiario(self, CantidadKilogramos: float) -> float:
        if CantidadKilogramos > self.StockDisponibleKilogramos:
            raise ValueError("Consumo diario supera el stock disponible en bodega")
        self.StockDisponibleKilogramos -= CantidadKilogramos
        return self.StockDisponibleKilogramos

    def CalcularCostoDiario(self) -> float:
        return self.RacionDiariaKilogramos * self.CostoPorKilogramo

    def ObtenerDiccionario(self) -> Dict[str, Any]:
        return {
            "IdAlimento": self.IdAlimento,
            "NombreInsumo": self.NombreInsumo,
            "TipoCategoria": self.TipoCategoria,
            "StockDisponibleKilogramos": self.StockDisponibleKilogramos,
            "CostoPorKilogramo": self.CostoPorKilogramo,
            "RacionDiariaKilogramos": self.RacionDiariaKilogramos,
            "LoteAsignado": self.LoteAsignado,
            "CostoDiarioCalculado": self.CalcularCostoDiario()
        }


class Bovino:
    """Clase Maestra Central que articula las dimensiones del hato bovino"""
    def __init__(self, IdArete: str, NombreApodo: Optional[str] = None):
        self.IdArete = IdArete
        self.NombreApodo = NombreApodo or ""
        self.DatosBiologicos = DatosBiologicos()
        self.ComposicionRaza = ComposicionRaza()
        self.EstadoSalud = EstadoSalud()
        self.ListaTraslados: List[OperacionTraslado] = []
        self.ListaTransacciones: List[TransaccionComercial] = []
        self.UbicacionCorral: str = "Corral General 1"
        self.PesoActualKilogramos: float = 350.0

    def ObtenerFichaCompleta(self) -> Dict[str, Any]:
        return {
            "IdArete": self.IdArete,
            "NombreApodo": self.NombreApodo,
            "UbicacionCorral": self.UbicacionCorral,
            "PesoActualKilogramos": self.PesoActualKilogramos,
            "DatosBiologicos": self.DatosBiologicos.ObtenerDiccionario(),
            "ComposicionRaza": self.ComposicionRaza.ObtenerDiccionario(),
            "EstadoSalud": self.EstadoSalud.ObtenerDiccionario(),
            "ListaTraslados": [Traslado.ObtenerDiccionario() for Traslado in self.ListaTraslados],
            "ListaTransacciones": [Transaccion.ObtenerDiccionario() for Transaccion in self.ListaTransacciones]
        }

    def AgregarOperacionTraslado(self, Traslado: OperacionTraslado) -> None:
        self.ListaTraslados.append(Traslado)
        self.UbicacionCorral = Traslado.Destino

    def AgregarTransaccionComercial(self, Transaccion: TransaccionComercial) -> None:
        self.ListaTransacciones.append(Transaccion)
        if Transaccion.TipoTransaccion == "Vendido":
            self.EstadoSalud.RegistrarVenta(Transaccion.Precio, Transaccion.Fecha)


class UsuarioAutenticacion:
    """Clase para el modulo de autenticacion local y Supabase"""
    def __init__(self, IdUsuario: str, CorreoElectronico: str, NombreCompleto: str, RolUsuario: str = "Mayoral"):
        self.IdUsuario = IdUsuario
        self.CorreoElectronico = CorreoElectronico
        self.NombreCompleto = NombreCompleto
        self.RolUsuario = RolUsuario
        self.Activo = True

    def ObtenerDiccionario(self) -> Dict[str, Any]:
        return {
            "IdUsuario": self.IdUsuario,
            "CorreoElectronico": self.CorreoElectronico,
            "NombreCompleto": self.NombreCompleto,
            "RolUsuario": self.RolUsuario,
            "Activo": self.Activo
        }
