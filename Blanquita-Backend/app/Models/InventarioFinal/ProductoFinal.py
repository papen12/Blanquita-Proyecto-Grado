from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field

from app.Models.AlertaStock.AlertaStock import NivelStockResponse


class IngresoProductoTerminadoItem(BaseModel):
    IdPresentacion: int
    Cantidad: int
    Observacion: str | None = None


class IngresoProductoTerminadoRequest(BaseModel):
    Presentaciones: list[IngresoProductoTerminadoItem]


class IngresoProductoTerminadoResponse(BaseModel):
    IdPresentacion: int
    CodigoPresentacion: str
    NombreProducto: str
    CantidadIngresada: int
    CantidadActual: int



class SalidaProductoTerminadoItem(BaseModel):
    IdPresentacion: int = Field(..., gt=0)
    Cantidad: int


class SalidaProductoTerminadoRequest(BaseModel):
    Observacion: str
    Presentaciones: list[SalidaProductoTerminadoItem]


class SalidaProductoTerminadoItemResponse(BaseModel):
    IdMovimientoProductoTerminado: int
    IdPresentacion: int
    CodigoPresentacion: str
    NombreProducto: str
    CantidadSalida: int
    CantidadActual: int


class SalidaProductoTerminadoResponse(BaseModel):
    IdDespacho: int
    FechaMovimiento: datetime
    Observacion: str
    CantidadTotal: int
    Presentaciones: list[SalidaProductoTerminadoItemResponse]


class RechazarSalidaProductoTerminadoRequest(BaseModel):
    Motivo: str


class AprobarSalidaProductoTerminadoRequest(BaseModel):
    Observacion: Optional[str] = None


class ResultadoRevisionSalidaResponse(BaseModel):
    IdDespacho: int
    IdEstadoSalida: int
    NombreEstadoSalida: str
    FechaRevision: datetime
    ObservacionRevision: Optional[str] = None
    CantidadTotal: int


class RechazoSalidaItemResponse(BaseModel):
    IdPresentacion: int
    CodigoPresentacion: str
    NombreProducto: str
    CantidadDevuelta: int
    CantidadActual: int


class RechazarSalidaProductoTerminadoResponse(BaseModel):
    IdDespacho: int
    FechaRechazo: datetime
    MotivoRechazo: str
    CantidadTotal: int
    Presentaciones: list[RechazoSalidaItemResponse]



class CorreccionProductoTerminadoRequest(BaseModel):
    IdPresentacion: int
    Cantidad: int
    Observacion: str


class CorreccionProductoTerminadoResponse(BaseModel):
    IdPresentacion: int
    CodigoPresentacion: str
    NombreProducto: str
    NombreTipoMovimientoInventario: str
    CantidadAplicada: int
    CantidadActual: int



class VerInventarioProductoTerminadoRequest(BaseModel):
    IdProducto: int | None = None


class VerInventarioProductoTerminadoResponse(NivelStockResponse):
    IdPresentacion: int
    CodigoPresentacion: str
    NombreProducto: str
    TipoContenedor: str
    CantidadRollosUnidades: int | None
    CantidadPorUnidadTerminada: int | None
    CantidadActual: int
    Activo: bool


class BloqueoProductoTerminadoRequest(BaseModel):
    Motivo: str
    BloqueaIngreso: bool = False
    BloqueaCorreccion: bool = False
    BloqueaSalida: bool = False


class EstadoBloqueoProductoTerminadoResponse(BaseModel):
    Bloqueado: bool
    IdBloqueoProductoTerminado: int | None = None
    IdConteoProductoTerminado: int | None = None
    UsuarioBloqueo: str | None = None
    FechaHoraBloqueo: datetime | None = None
    MotivoBloqueo: str | None = None
    BloqueaIngreso: bool = False
    BloqueaCorreccion: bool = False
    BloqueaSalida: bool = False


class ProductoResponse(BaseModel):
    IdProducto: int
    NombreProducto: str
    IdTipoBobina: int | None
    IdTipoBobinaServilleta: int | None
    Activo: bool