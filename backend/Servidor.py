# AgroBovino - Servidor de API REST en Python (FastAPI)
# Reglas de Codificacion: PascalCase estricto, sin guiones bajos, sin tildes

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from typing import List, Dict, Optional, Any
import json
import uuid
import hashlib
import requests as HttpCliente

from Modelos import (
    Bovino, DatosBiologicos, ComposicionRaza, EstadoSalud,
    OperacionTraslado, TransaccionComercial, RegistroAlimentacion,
    UsuarioAutenticacion
)
from Esquemas import (
    SolicitudIniciarSesion, SolicitudRegistro, SolicitudActualizarPerfil, SolicitudAprobarUsuario,
    RespuestaAutenticacion,
    EsquemaSitioCrear,
    EsquemaBovinoCrear, EsquemaBovinoActualizar,
    EsquemaOperacionTraslado, EsquemaTransaccionComercial,
    EsquemaRegistroAlimentacion, EsquemaConsumoDiario,
    SolicitudConexionSupabase,
    RespuestaResumenEstadistico
)
from BaseDatos import GestorBaseDatos

Aplicacion = FastAPI(
    title="AgroBovino API REST",
    description="API REST de Manejo de Ganado Bovino — Autenticacion, Sitios, Bovinos, Alimentacion, Traslados, Transacciones y Supabase",
    version="2.0.0"
)

Aplicacion.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

InstanciaBaseDatos = GestorBaseDatos()


# ============================================================================
# UTILIDADES INTERNAS
# ============================================================================

def ConstruirDiccionarioUsuario(Fila) -> Dict[str, Any]:
    """Construye el dict de usuario publico a partir de una fila SQLite."""
    return {
        "IdUsuario": Fila["IdUsuario"],
        "NombreUsuario": Fila["NombreUsuario"] or "",
        "CorreoElectronico": Fila["CorreoElectronico"],
        "NombreCompleto": Fila["NombreCompleto"],
        "RolUsuario": Fila["RolUsuario"],
        "IdSitioPredeterminado": Fila["IdSitioPredeterminado"],
        "TieneClaveConfigurada": bool(Fila["ClaveAcceso"]),
        "Activo": bool(Fila["Activo"]),
        "Aprobado": bool(Fila["Aprobado"]) if "Aprobado" in Fila.keys() else True
    }

def ConstruirDiccionarioBovino(Fila) -> Dict[str, Any]:
    """Deserializa una fila de Bovinos y devuelve un dict completo."""
    return {
        "IdArete": Fila["IdArete"],
        "IdSitio": Fila["IdSitio"],
        "NombreApodo": Fila["NombreApodo"],
        "UbicacionCorral": Fila["UbicacionCorral"],
        "PesoActualKilogramos": Fila["PesoActualKilogramos"],
        "DatosBiologicos": json.loads(Fila["DatosBiologicosJson"] or "{}"),
        "ComposicionRaza": json.loads(Fila["ComposicionRazaJson"] or "{}"),
        "EstadoSalud": json.loads(Fila["EstadoSaludJson"] or "{}"),
        "FechaRegistro": Fila["FechaRegistro"],
        "ListaTraslados": [],
        "ListaTransacciones": []
    }

def GenerarIdCorto() -> str:
    return str(uuid.uuid4()).replace("-", "").upper()[:12]


# ============================================================================
# AUTENTICACION Y CONTROL DE USUARIOS
# ============================================================================

@Aplicacion.post("/api/v1/autenticacion/iniciarsesion")
def IniciarSesion(Solicitud: SolicitudIniciarSesion):
    """Inicia sesion con correo electronico O nombre de usuario y contrasena."""
    with InstanciaBaseDatos.ObtenerConexion() as Conexion:
        Cursor = Conexion.cursor()
        Identificador = Solicitud.IdentificadorAcceso.strip().lower()

        Cursor.execute("""
            SELECT * FROM Usuarios 
            WHERE (LOWER(CorreoElectronico) = ? OR LOWER(COALESCE(NombreUsuario, '')) = ?) 
              AND Activo = 1
        """, (Identificador, Identificador))
        UsuarioFila = Cursor.fetchone()

        if not UsuarioFila:
            raise HTTPException(status_code=401, detail="Usuario o correo no encontrado")

        # Verificar si la cuenta fue aprobada por el administrador
        EstaAprobado = bool(UsuarioFila["Aprobado"]) if "Aprobado" in UsuarioFila.keys() else True
        if not EstaAprobado and UsuarioFila["RolUsuario"] not in ("Administrador", "Ganadero"):
            raise HTTPException(
                status_code=403, 
                detail="Su cuenta esta pendiente de aprobacion por el administrador."
            )

        ClaveAlmacenada = UsuarioFila["ClaveAcceso"] or ""

        # Permite acceso si la clave almacenada esta vacia (admin inicial) y la enviada tambien
        if ClaveAlmacenada != "" and ClaveAlmacenada != Solicitud.ClaveAcceso:
            raise HTTPException(status_code=401, detail="Contrasena incorrecta")

        UsuarioPublico = ConstruirDiccionarioUsuario(UsuarioFila)
        return {
            "TokenAcceso": f"TK-{UsuarioFila['IdUsuario']}-{GenerarIdCorto()}",
            "TipoToken": "Bearer",
            "Usuario": UsuarioPublico
        }


@Aplicacion.post("/api/v1/autenticacion/registro", status_code=201)
def RegistrarOperador(Solicitud: SolicitudRegistro):
    """Registra una cuenta de operador que queda en espera de aprobacion por el administrador."""
    with InstanciaBaseDatos.ObtenerConexion() as Conexion:
        Cursor = Conexion.cursor()

        CorreoLimpio = Solicitud.CorreoElectronico.strip().lower()
        Cursor.execute("SELECT COUNT(*) FROM Usuarios WHERE LOWER(CorreoElectronico) = ?", (CorreoLimpio,))
        if Cursor.fetchone()[0] > 0:
            raise HTTPException(status_code=400, detail="El correo electronico ya esta registrado")

        NombreUsuarioLimpio = Solicitud.NombreUsuario.strip().lower() if Solicitud.NombreUsuario else CorreoLimpio.split("@")[0]
        Cursor.execute("SELECT COUNT(*) FROM Usuarios WHERE LOWER(COALESCE(NombreUsuario, '')) = ?", (NombreUsuarioLimpio,))
        if Cursor.fetchone()[0] > 0:
            raise HTTPException(status_code=400, detail=f"El nombre de usuario '{NombreUsuarioLimpio}' ya esta en uso")

        NuevoId = f"USR-{GenerarIdCorto()}"
        Cursor.execute("""
        INSERT INTO Usuarios (IdUsuario, NombreUsuario, CorreoElectronico, ClaveAcceso, NombreCompleto, RolUsuario, IdSitioPredeterminado, Activo, Aprobado)
        VALUES (?, ?, ?, ?, ?, ?, ?, 1, 0)
        """, (
            NuevoId,
            NombreUsuarioLimpio,
            CorreoLimpio,
            Solicitud.ClaveAcceso or "",
            Solicitud.NombreCompleto,
            Solicitud.RolUsuario or "Operador",
            Solicitud.IdSitioPredeterminado
        ))
        Conexion.commit()

        Cursor.execute("SELECT * FROM Usuarios WHERE IdUsuario = ?", (NuevoId,))
        NuevoFila = Cursor.fetchone()
        UsuarioPublico = ConstruirDiccionarioUsuario(NuevoFila)

        return {
            "Mensaje": "Cuenta registrada. Requiere aprobacion del administrador para iniciar sesion.",
            "RequiereAprobacion": True,
            "Usuario": UsuarioPublico
        }


@Aplicacion.get("/api/v1/autenticacion/usuarios")
def ListarUsuarios():
    """Lista todos los usuarios para administracion y aprobacion."""
    with InstanciaBaseDatos.ObtenerConexion() as Conexion:
        Cursor = Conexion.cursor()
        Cursor.execute("SELECT * FROM Usuarios ORDER BY NombreCompleto ASC")
        return [ConstruirDiccionarioUsuario(Fila) for Fila in Cursor.fetchall()]


@Aplicacion.post("/api/v1/autenticacion/aprobar")
def AprobarUsuario(Solicitud: SolicitudAprobarUsuario):
    """Aprueba o deniega la cuenta de un operador registrado."""
    with InstanciaBaseDatos.ObtenerConexion() as Conexion:
        Cursor = Conexion.cursor()
        Cursor.execute("UPDATE Usuarios SET Aprobado = ? WHERE IdUsuario = ?", (1 if Solicitud.Aprobado else 0, Solicitud.IdUsuario))
        if Cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Usuario no encontrado")
        Conexion.commit()
        return {"Mensaje": f"Usuario {'aprobado' if Solicitud.Aprobado else 'rechazado'} correctamente"}


@Aplicacion.put("/api/v1/autenticacion/perfil")
def ActualizarPerfil(Solicitud: SolicitudActualizarPerfil):
    """Actualiza nombre, clave o sitio predeterminado del usuario."""
    with InstanciaBaseDatos.ObtenerConexion() as Conexion:
        Cursor = Conexion.cursor()
        Cursor.execute("SELECT * FROM Usuarios WHERE IdUsuario = ?", (Solicitud.IdUsuario,))
        UsuarioFila = Cursor.fetchone()

        if not UsuarioFila:
            raise HTTPException(status_code=404, detail="Usuario no encontrado")

        # Verificar clave actual si tiene clave configurada y se quiere cambiar
        ClaveActual = UsuarioFila["ClaveAcceso"] or ""
        if ClaveActual != "" and Solicitud.NuevaClaveAcceso is not None:
            if Solicitud.ClaveAccesoActual != ClaveActual:
                raise HTTPException(status_code=401, detail="Contrasena actual incorrecta")

        NombreActualizado = Solicitud.NombreCompleto or UsuarioFila["NombreCompleto"]
        ClaveActualizada = Solicitud.NuevaClaveAcceso if Solicitud.NuevaClaveAcceso is not None else ClaveActual
        SitioActualizado = Solicitud.IdSitioPredeterminado or UsuarioFila["IdSitioPredeterminado"]

        Cursor.execute("""
        UPDATE Usuarios
        SET NombreCompleto = ?, ClaveAcceso = ?, IdSitioPredeterminado = ?
        WHERE IdUsuario = ?
        """, (NombreActualizado, ClaveActualizada, SitioActualizado, Solicitud.IdUsuario))
        Conexion.commit()

        Cursor.execute("SELECT * FROM Usuarios WHERE IdUsuario = ?", (Solicitud.IdUsuario,))
        UsuarioActualizado = Cursor.fetchone()
        UsuarioPublico = ConstruirDiccionarioUsuario(UsuarioActualizado)

        return {"Mensaje": "Perfil actualizado exitosamente", "Usuario": UsuarioPublico}


# ============================================================================
# SITIOS U ORGANIZACIONES
# ============================================================================

@Aplicacion.get("/api/v1/sitios")
def ListarSitios():
    """Lista todos los sitios registrados con conteo de bovinos."""
    with InstanciaBaseDatos.ObtenerConexion() as Conexion:
        Cursor = Conexion.cursor()
        Cursor.execute("SELECT * FROM Sitios ORDER BY NombreSitio ASC")
        Filas = Cursor.fetchall()
        Resultado = []
        for F in Filas:
            Cursor.execute("SELECT COUNT(*) FROM Bovinos WHERE IdSitio = ?", (F["IdSitio"],))
            TotalBovinos = Cursor.fetchone()[0]
            SitioDict = dict(F)
            SitioDict["TotalBovinos"] = TotalBovinos
            Resultado.append(SitioDict)
        return Resultado


@Aplicacion.post("/api/v1/sitios", status_code=201)
def CrearSitio(Solicitud: EsquemaSitioCrear):
    """Registra un nuevo sitio u organizacion."""
    with InstanciaBaseDatos.ObtenerConexion() as Conexion:
        Cursor = Conexion.cursor()
        IdSitioFinal = Solicitud.IdSitio or f"SITIO-{GenerarIdCorto()}"

        Cursor.execute("SELECT COUNT(*) FROM Sitios WHERE IdSitio = ?", (IdSitioFinal,))
        if Cursor.fetchone()[0] > 0:
            raise HTTPException(status_code=400, detail=f"Ya existe un sitio con Id {IdSitioFinal}")

        Cursor.execute("""
        INSERT INTO Sitios (IdSitio, NombreSitio, UbicacionGeografica, SuperficieHectareas)
        VALUES (?, ?, ?, ?)
        """, (
            IdSitioFinal,
            Solicitud.NombreSitio,
            Solicitud.UbicacionGeografica or "",
            Solicitud.SuperficieHectareas or 0.0
        ))
        Conexion.commit()

        Cursor.execute("SELECT * FROM Sitios WHERE IdSitio = ?", (IdSitioFinal,))
        SitioCreado = dict(Cursor.fetchone())
        SitioCreado["TotalBovinos"] = 0
        return {"Mensaje": "Sitio creado exitosamente", "Sitio": SitioCreado}


@Aplicacion.delete("/api/v1/sitios/{IdSitio}")
def EliminarSitio(IdSitio: str):
    """Elimina un sitio y todos sus bovinos, alimentos, traslados y transacciones en cascada."""
    with InstanciaBaseDatos.ObtenerConexion() as Conexion:
        Cursor = Conexion.cursor()
        Cursor.execute("DELETE FROM Sitios WHERE IdSitio = ?", (IdSitio,))
        if Cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Sitio no encontrado")
        Conexion.commit()
        return {"Mensaje": f"Sitio {IdSitio} eliminado con todos sus datos asociados"}


# ============================================================================
# BOVINOS (PARTICIONADOS ESTRICTAMENTE POR IdSitio)
# ============================================================================

@Aplicacion.get("/api/v1/bovinos")
def ListarBovinos(
    IdSitio: Optional[str] = None,
    Sexo: Optional[str] = None,
    Condicion: Optional[str] = None,
    Busqueda: Optional[str] = None
):
    """Lista bovinos del sitio especificado o consolidado general."""
    with InstanciaBaseDatos.ObtenerConexion() as Conexion:
        Cursor = Conexion.cursor()

        if IdSitio:
            Cursor.execute(
                "SELECT * FROM Bovinos WHERE IdSitio = ? ORDER BY IdArete ASC",
                (IdSitio,)
            )
        else:
            Cursor.execute("SELECT * FROM Bovinos ORDER BY IdArete ASC")

        Filas = Cursor.fetchall()
        Resultado = []

        for Fila in Filas:
            BovinoDict = ConstruirDiccionarioBovino(Fila)

            if Sexo and BovinoDict["DatosBiologicos"].get("Sexo") != Sexo:
                continue
            if Condicion and BovinoDict["EstadoSalud"].get("CondicionActual") != Condicion:
                continue
            if Busqueda:
                Termino = Busqueda.lower()
                AreteCoincide = Termino in BovinoDict["IdArete"].lower()
                ApodoCoincide = Termino in (BovinoDict["NombreApodo"] or "").lower()
                if not (AreteCoincide or ApodoCoincide):
                    continue

            Resultado.append(BovinoDict)

        return Resultado


@Aplicacion.post("/api/v1/bovinos", status_code=201)
def CrearBovino(BovinoEntrada: EsquemaBovinoCrear):
    """Registra un nuevo bovino. Upsert: si ya existe el IdArete, actualiza sus datos."""
    with InstanciaBaseDatos.ObtenerConexion() as Conexion:
        Cursor = Conexion.cursor()

        # Verificar que el sitio existe
        Cursor.execute("SELECT COUNT(*) FROM Sitios WHERE IdSitio = ?", (BovinoEntrada.IdSitio,))
        if Cursor.fetchone()[0] == 0:
            raise HTTPException(status_code=400, detail=f"Sitio {BovinoEntrada.IdSitio} no existe")

        Cursor.execute("SELECT COUNT(*) FROM Bovinos WHERE IdArete = ?", (BovinoEntrada.IdArete,))
        Existe = Cursor.fetchone()[0] > 0

        if Existe:
            Cursor.execute("""
            UPDATE Bovinos
            SET IdSitio = ?, NombreApodo = ?, UbicacionCorral = ?, PesoActualKilogramos = ?,
                DatosBiologicosJson = ?, ComposicionRazaJson = ?, EstadoSaludJson = ?
            WHERE IdArete = ?
            """, (
                BovinoEntrada.IdSitio,
                BovinoEntrada.NombreApodo,
                BovinoEntrada.UbicacionCorral,
                BovinoEntrada.PesoActualKilogramos,
                json.dumps(BovinoEntrada.DatosBiologicos.dict()),
                json.dumps(BovinoEntrada.ComposicionRaza.dict()),
                json.dumps(BovinoEntrada.EstadoSalud.dict()),
                BovinoEntrada.IdArete
            ))
            Conexion.commit()
            return {"Mensaje": "Bovino actualizado exitosamente", "IdArete": BovinoEntrada.IdArete}

        Cursor.execute("""
        INSERT INTO Bovinos
            (IdArete, IdSitio, NombreApodo, UbicacionCorral, PesoActualKilogramos, DatosBiologicosJson, ComposicionRazaJson, EstadoSaludJson, FechaRegistro)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
        """, (
            BovinoEntrada.IdArete,
            BovinoEntrada.IdSitio,
            BovinoEntrada.NombreApodo,
            BovinoEntrada.UbicacionCorral,
            BovinoEntrada.PesoActualKilogramos,
            json.dumps(BovinoEntrada.DatosBiologicos.dict()),
            json.dumps(BovinoEntrada.ComposicionRaza.dict()),
            json.dumps(BovinoEntrada.EstadoSalud.dict())
        ))
        Conexion.commit()
        return {"Mensaje": "Bovino registrado exitosamente", "IdArete": BovinoEntrada.IdArete}


@Aplicacion.get("/api/v1/bovinos/{IdArete}")
def ObtenerBovinoPorId(IdArete: str):
    """Obtiene el expediente completo de un bovino incluyendo traslados y transacciones."""
    with InstanciaBaseDatos.ObtenerConexion() as Conexion:
        Cursor = Conexion.cursor()
        Cursor.execute("SELECT * FROM Bovinos WHERE IdArete = ?", (IdArete,))
        Fila = Cursor.fetchone()
        if not Fila:
            raise HTTPException(status_code=404, detail="Bovino no encontrado")

        BovinoDict = ConstruirDiccionarioBovino(Fila)

        Cursor.execute("SELECT * FROM OperacionesTraslado WHERE IdArete = ?", (IdArete,))
        BovinoDict["ListaTraslados"] = [dict(T) for T in Cursor.fetchall()]

        Cursor.execute("SELECT * FROM TransaccionesComerciales WHERE IdArete = ?", (IdArete,))
        BovinoDict["ListaTransacciones"] = [dict(TR) for TR in Cursor.fetchall()]

        return BovinoDict


@Aplicacion.delete("/api/v1/bovinos/{IdArete}")
def EliminarBovino(IdArete: str):
    with InstanciaBaseDatos.ObtenerConexion() as Conexion:
        Cursor = Conexion.cursor()
        Cursor.execute("DELETE FROM Bovinos WHERE IdArete = ?", (IdArete,))
        if Cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Bovino no encontrado")
        Conexion.commit()
        return {"Mensaje": f"Bovino {IdArete} eliminado satisfactoriamente"}


# ============================================================================
# OPERACIONES DE TRASLADO (PARTICIONADAS POR IdSitio)
# ============================================================================

@Aplicacion.get("/api/v1/traslados")
def ListarTraslados(IdSitio: Optional[str] = None):
    """Lista operaciones de traslado, filtrando por sitio si se indica."""
    with InstanciaBaseDatos.ObtenerConexion() as Conexion:
        Cursor = Conexion.cursor()
        if IdSitio:
            Cursor.execute(
                "SELECT * FROM OperacionesTraslado WHERE IdSitio = ? ORDER BY FechaTraslado DESC",
                (IdSitio,)
            )
        else:
            Cursor.execute("SELECT * FROM OperacionesTraslado ORDER BY FechaTraslado DESC")
        return [dict(F) for F in Cursor.fetchall()]


@Aplicacion.post("/api/v1/traslados", status_code=201)
def RegistrarTraslado(Traslado: EsquemaOperacionTraslado):
    """Registra una operacion de traslado para un bovino."""
    with InstanciaBaseDatos.ObtenerConexion() as Conexion:
        Cursor = Conexion.cursor()

        Cursor.execute("SELECT COUNT(*) FROM Bovinos WHERE IdArete = ?", (Traslado.IdArete,))
        if Cursor.fetchone()[0] == 0:
            raise HTTPException(status_code=404, detail=f"Bovino {Traslado.IdArete} no encontrado")

        Cursor.execute("""
        INSERT INTO OperacionesTraslado
            (IdSitio, IdArete, Origen, Destino, FechaTraslado, ProveedorTransporte, Destinatario, FechaEntregaEsperada)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            Traslado.IdSitio,
            Traslado.IdArete,
            Traslado.Origen,
            Traslado.Destino,
            Traslado.FechaTraslado,
            Traslado.ProveedorTransporte,
            Traslado.Destinatario,
            Traslado.FechaEntregaEsperada
        ))

        # Actualizar ubicacion corral del bovino
        Cursor.execute(
            "UPDATE Bovinos SET UbicacionCorral = ? WHERE IdArete = ?",
            (Traslado.Destino, Traslado.IdArete)
        )
        Conexion.commit()
        return {"Mensaje": "Traslado registrado exitosamente", "IdOperacion": Cursor.lastrowid}


# ============================================================================
# TRANSACCIONES COMERCIALES (PARTICIONADAS POR IdSitio)
# ============================================================================

@Aplicacion.get("/api/v1/transacciones")
def ListarTransacciones(IdSitio: Optional[str] = None):
    """Lista transacciones comerciales, filtrando por sitio si se indica."""
    with InstanciaBaseDatos.ObtenerConexion() as Conexion:
        Cursor = Conexion.cursor()
        if IdSitio:
            Cursor.execute(
                "SELECT * FROM TransaccionesComerciales WHERE IdSitio = ? ORDER BY Fecha DESC",
                (IdSitio,)
            )
        else:
            Cursor.execute("SELECT * FROM TransaccionesComerciales ORDER BY Fecha DESC")
        return [dict(F) for F in Cursor.fetchall()]


@Aplicacion.post("/api/v1/transacciones", status_code=201)
def RegistrarTransaccionComercial(Transaccion: EsquemaTransaccionComercial):
    """Registra una transaccion comercial (compra o venta) para un bovino."""
    with InstanciaBaseDatos.ObtenerConexion() as Conexion:
        Cursor = Conexion.cursor()

        Cursor.execute("SELECT COUNT(*) FROM Bovinos WHERE IdArete = ?", (Transaccion.IdArete,))
        if Cursor.fetchone()[0] == 0:
            raise HTTPException(status_code=404, detail=f"Bovino {Transaccion.IdArete} no encontrado")

        Cursor.execute("""
        INSERT INTO TransaccionesComerciales
            (IdSitio, IdArete, TipoTransaccion, Precio, Fecha, ProveedorOComprador)
        VALUES (?, ?, ?, ?, ?, ?)
        """, (
            Transaccion.IdSitio,
            Transaccion.IdArete,
            Transaccion.TipoTransaccion,
            Transaccion.Precio,
            Transaccion.Fecha,
            Transaccion.ProveedorOComprador
        ))

        # Si es venta, actualizar estado del bovino a Vendido
        if Transaccion.TipoTransaccion == "Vendido":
            Cursor.execute("SELECT EstadoSaludJson FROM Bovinos WHERE IdArete = ?", (Transaccion.IdArete,))
            FilaSalud = Cursor.fetchone()
            if FilaSalud:
                Salud = json.loads(FilaSalud["EstadoSaludJson"] or "{}")
                Salud["CondicionActual"] = "Vendido"
                Salud["PrecioVenta"] = Transaccion.Precio
                Salud["FechaVenta"] = Transaccion.Fecha
                Cursor.execute(
                    "UPDATE Bovinos SET EstadoSaludJson = ? WHERE IdArete = ?",
                    (json.dumps(Salud), Transaccion.IdArete)
                )

        Conexion.commit()
        return {"Mensaje": "Transaccion registrada exitosamente", "IdTransaccion": Cursor.lastrowid}


# ============================================================================
# ALIMENTACION (PARTICIONADA POR IdSitio)
# ============================================================================

@Aplicacion.get("/api/v1/alimentacion")
def ListarInsumosAlimentacion(IdSitio: Optional[str] = None):
    """Lista insumos de alimentacion, filtrando por sitio si se indica."""
    with InstanciaBaseDatos.ObtenerConexion() as Conexion:
        Cursor = Conexion.cursor()
        if IdSitio:
            Cursor.execute(
                "SELECT * FROM RegistrosAlimentacion WHERE IdSitio = ? ORDER BY IdAlimento ASC",
                (IdSitio,)
            )
        else:
            Cursor.execute("SELECT * FROM RegistrosAlimentacion ORDER BY IdAlimento ASC")

        Filas = Cursor.fetchall()
        Resultado = []
        for F in Filas:
            Racion = F["RacionDiariaKilogramos"] or 0.0
            Costo = F["CostoPorKilogramo"] or 0.0
            Item = dict(F)
            Item["CostoDiarioCalculado"] = round(Racion * Costo, 2)
            Resultado.append(Item)
        return Resultado


@Aplicacion.post("/api/v1/alimentacion", status_code=201)
def RegistrarInsumoAlimentacion(Insumo: EsquemaRegistroAlimentacion):
    """Registra o actualiza un insumo de alimentacion para un sitio."""
    with InstanciaBaseDatos.ObtenerConexion() as Conexion:
        Cursor = Conexion.cursor()

        Cursor.execute("SELECT COUNT(*) FROM Sitios WHERE IdSitio = ?", (Insumo.IdSitio,))
        if Cursor.fetchone()[0] == 0:
            raise HTTPException(status_code=400, detail=f"Sitio {Insumo.IdSitio} no existe")

        Cursor.execute("""
        INSERT OR REPLACE INTO RegistrosAlimentacion
            (IdAlimento, IdSitio, NombreInsumo, TipoCategoria, StockDisponibleKilogramos, CostoPorKilogramo, RacionDiariaKilogramos, LoteAsignado)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            Insumo.IdAlimento,
            Insumo.IdSitio,
            Insumo.NombreInsumo,
            Insumo.TipoCategoria,
            Insumo.StockDisponibleKilogramos,
            Insumo.CostoPorKilogramo,
            Insumo.RacionDiariaKilogramos,
            Insumo.LoteAsignado
        ))
        Conexion.commit()
        return {"Mensaje": "Insumo de alimentacion registrado", "IdAlimento": Insumo.IdAlimento}


@Aplicacion.post("/api/v1/alimentacion/consumo")
def RegistrarConsumoDiario(Consumo: EsquemaConsumoDiario):
    """Registra el consumo diario descontando del stock disponible."""
    with InstanciaBaseDatos.ObtenerConexion() as Conexion:
        Cursor = Conexion.cursor()
        Cursor.execute(
            "SELECT StockDisponibleKilogramos, IdSitio FROM RegistrosAlimentacion WHERE IdAlimento = ?",
            (Consumo.IdAlimento,)
        )
        Fila = Cursor.fetchone()
        if not Fila:
            raise HTTPException(status_code=404, detail="Insumo no encontrado")

        StockActual = Fila["StockDisponibleKilogramos"]
        if Consumo.CantidadKilogramosConsumida > StockActual:
            raise HTTPException(status_code=400, detail="Cantidad solicitada supera el stock disponible")

        NuevoStock = StockActual - Consumo.CantidadKilogramosConsumida
        IdSitioInsumo = Consumo.IdSitio or Fila["IdSitio"]

        Cursor.execute(
            "UPDATE RegistrosAlimentacion SET StockDisponibleKilogramos = ? WHERE IdAlimento = ?",
            (NuevoStock, Consumo.IdAlimento)
        )

        Cursor.execute("""
        INSERT INTO ConsumosAlimentacion (IdSitio, IdAlimento, CantidadKilogramosConsumida, FechaConsumo, Observaciones)
        VALUES (?, ?, ?, ?, ?)
        """, (
            IdSitioInsumo,
            Consumo.IdAlimento,
            Consumo.CantidadKilogramosConsumida,
            Consumo.FechaConsumo,
            Consumo.Observaciones or ""
        ))

        Conexion.commit()
        return {"Mensaje": "Consumo registrado", "NuevoStockKilogramos": NuevoStock}


# ============================================================================
# ESTADISTICAS CONSOLIDADAS (FILTRADAS POR SITIO)
# ============================================================================

@Aplicacion.get("/api/v1/estadisticas")
def ObtenerResumenEstadistico(IdSitio: Optional[str] = None):
    """Resumen estadistico del hato. Si se indica IdSitio, filtra por ese sitio."""
    with InstanciaBaseDatos.ObtenerConexion() as Conexion:
        Cursor = Conexion.cursor()

        if IdSitio:
            Cursor.execute("SELECT * FROM Bovinos WHERE IdSitio = ?", (IdSitio,))
        else:
            Cursor.execute("SELECT * FROM Bovinos")
        BovinosFilas = Cursor.fetchall()

        TotalBovinos = len(BovinosFilas)
        TotalVivos = 0
        TotalEnfermos = 0
        TotalGestantes = 0
        DistribucionSexo = {"Macho": 0, "Hembra": 0, "Desconocido": 0}
        DistribucionRazas = {}
        DistribucionEtapas = {}

        for Fila in BovinosFilas:
            Bio = json.loads(Fila["DatosBiologicosJson"] or "{}")
            Raza = json.loads(Fila["ComposicionRazaJson"] or "{}")
            Salud = json.loads(Fila["EstadoSaludJson"] or "{}")

            SexoBov = Bio.get("Sexo", "Desconocido")
            DistribucionSexo[SexoBov] = DistribucionSexo.get(SexoBov, 0) + 1

            Etapa = Bio.get("EtapaEtaria", "SinEtapa")
            DistribucionEtapas[Etapa] = DistribucionEtapas.get(Etapa, 0) + 1

            RazaNombre = Raza.get("RazaEspecifica", "Mestizo")
            DistribucionRazas[RazaNombre] = DistribucionRazas.get(RazaNombre, 0) + 1

            if Salud.get("CondicionActual") == "Vivo":
                TotalVivos += 1
            if Salud.get("CondicionMedica") == "Enfermo":
                TotalEnfermos += 1

            Repro = Salud.get("EstadoReproductivo", {})
            if isinstance(Repro, dict) and Repro.get("EstadoReproductivo") == "Embarazo":
                TotalGestantes += 1

        if IdSitio:
            Cursor.execute(
                "SELECT SUM(RacionDiariaKilogramos * CostoPorKilogramo) FROM RegistrosAlimentacion WHERE IdSitio = ?",
                (IdSitio,)
            )
        else:
            Cursor.execute("SELECT SUM(RacionDiariaKilogramos * CostoPorKilogramo) FROM RegistrosAlimentacion")
        CostoTotalAlimentacion = Cursor.fetchone()[0] or 0.0

        return {
            "IdSitio": IdSitio,
            "TotalBovinos": TotalBovinos,
            "TotalVivos": TotalVivos,
            "TotalEnfermos": TotalEnfermos,
            "TotalGestantes": TotalGestantes,
            "DistribucionSexo": DistribucionSexo,
            "DistribucionRazas": DistribucionRazas,
            "DistribucionEtapas": DistribucionEtapas,
            "CostoTotalAlimentacionDiario": round(float(CostoTotalAlimentacion), 2)
        }


# ============================================================================
# RESPALDO Y EXPORTACION JSON
# ============================================================================

@Aplicacion.get("/api/v1/respaldo/exportar")
def ExportarRespaldoJson():
    """Exporta todos los datos del sistema como JSON estructurado."""
    with InstanciaBaseDatos.ObtenerConexion() as Conexion:
        Cursor = Conexion.cursor()

        Cursor.execute("SELECT * FROM Sitios")
        Sitios = [dict(F) for F in Cursor.fetchall()]

        Cursor.execute("SELECT * FROM Bovinos")
        Bovinos = []
        for F in Cursor.fetchall():
            B = ConstruirDiccionarioBovino(F)
            Bovinos.append(B)

        Cursor.execute("SELECT * FROM RegistrosAlimentacion")
        Alimentos = [dict(F) for F in Cursor.fetchall()]

        Cursor.execute("SELECT * FROM OperacionesTraslado")
        Traslados = [dict(F) for F in Cursor.fetchall()]

        Cursor.execute("SELECT * FROM TransaccionesComerciales")
        Transacciones = [dict(F) for F in Cursor.fetchall()]

        return {
            "FormatoVersion": "AgroBovino-2.0",
            "Sitios": Sitios,
            "Bovinos": Bovinos,
            "Alimentos": Alimentos,
            "OperacionesTraslado": Traslados,
            "TransaccionesComerciales": Transacciones
        }


# ============================================================================
# CONECTOR SUPABASE (PRUEBA Y SINCRONIZACION)
# ============================================================================

@Aplicacion.post("/api/v1/supabase/probar")
def ProbarConexionSupabase(Solicitud: SolicitudConexionSupabase):
    """Prueba la conexion a Supabase haciendo un SELECT en la tabla Sitios."""
    if not Solicitud.UrlSupabase or not Solicitud.ClaveSupabase:
        raise HTTPException(status_code=400, detail="URL y Clave de Supabase son requeridas")
    try:
        UrlConsulta = f"{Solicitud.UrlSupabase.rstrip('/')}/rest/v1/Sitios?select=IdSitio&limit=1"
        Cabeceras = {
            "apikey": Solicitud.ClaveSupabase,
            "Authorization": f"Bearer {Solicitud.ClaveSupabase}"
        }
        Respuesta = HttpCliente.get(UrlConsulta, headers=Cabeceras, timeout=10)
        if Respuesta.status_code == 200:
            return {"Conectado": True, "Mensaje": "Conexion a Supabase exitosa", "CodigoEstado": 200}
        else:
            return {
                "Conectado": False,
                "Mensaje": f"Supabase respondio con estado {Respuesta.status_code}",
                "CodigoEstado": Respuesta.status_code
            }
    except Exception as ErrorConexion:
        return {"Conectado": False, "Mensaje": f"Error de conexion: {str(ErrorConexion)}"}


@Aplicacion.post("/api/v1/supabase/sincronizar")
def SincronizarConSupabase(Solicitud: SolicitudConexionSupabase):
    """Sube los datos locales de Sitios y Bovinos a Supabase via REST API (upsert)."""
    if not Solicitud.UrlSupabase or not Solicitud.ClaveSupabase:
        raise HTTPException(status_code=400, detail="URL y Clave de Supabase son requeridas")

    Cabeceras = {
        "apikey": Solicitud.ClaveSupabase,
        "Authorization": f"Bearer {Solicitud.ClaveSupabase}",
        "Content-Type": "application/json",
        "Prefer": "resolution=merge-duplicates"
    }
    UrlBase = Solicitud.UrlSupabase.rstrip("/")
    Reporte = {"Exitoso": True, "Detalle": {}}

    try:
        with InstanciaBaseDatos.ObtenerConexion() as Conexion:
            Cursor = Conexion.cursor()

            # Sincronizar Sitios
            Cursor.execute("SELECT * FROM Sitios")
            SitiosData = [dict(F) for F in Cursor.fetchall()]
            if SitiosData:
                RespSitios = HttpCliente.post(
                    f"{UrlBase}/rest/v1/Sitios",
                    headers=Cabeceras,
                    json=SitiosData,
                    timeout=15
                )
                Reporte["Detalle"]["Sitios"] = {
                    "Enviados": len(SitiosData),
                    "Estado": RespSitios.status_code
                }

            # Sincronizar Bovinos
            Cursor.execute("SELECT * FROM Bovinos")
            BovinosData = [ConstruirDiccionarioBovino(F) for F in Cursor.fetchall()]
            if BovinosData:
                RespBovinos = HttpCliente.post(
                    f"{UrlBase}/rest/v1/Bovinos",
                    headers=Cabeceras,
                    json=BovinosData,
                    timeout=15
                )
                Reporte["Detalle"]["Bovinos"] = {
                    "Enviados": len(BovinosData),
                    "Estado": RespBovinos.status_code
                }

            # Sincronizar Alimentacion
            Cursor.execute("SELECT * FROM RegistrosAlimentacion")
            AlimentosData = [dict(F) for F in Cursor.fetchall()]
            if AlimentosData:
                RespAlimentos = HttpCliente.post(
                    f"{UrlBase}/rest/v1/RegistrosAlimentacion",
                    headers=Cabeceras,
                    json=AlimentosData,
                    timeout=15
                )
                Reporte["Detalle"]["Alimentos"] = {
                    "Enviados": len(AlimentosData),
                    "Estado": RespAlimentos.status_code
                }

        Reporte["Mensaje"] = "Sincronizacion completada"
        return Reporte

    except Exception as ErrorSync:
        return {
            "Exitoso": False,
            "Mensaje": f"Error durante sincronizacion: {str(ErrorSync)}",
            "Detalle": Reporte.get("Detalle", {})
        }
