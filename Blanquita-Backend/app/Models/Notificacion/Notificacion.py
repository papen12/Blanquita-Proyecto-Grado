from datetime import date, datetime, time

from pydantic import BaseModel

from app.Models.AlertaStock.AlertaStock import UmbralStockItem
from app.Models.BobinaPapel.Inicio import (
    PausaAbiertaInicioBobinaPapel,
    PospuestaInicioBobinaPapel,
    ProduccionActivaInicioBobinaPapel,
)
from app.Models.BobinaServilleta.Inicio import (
    PausaAbiertaInicioBobinaServilleta,
    PospuestaInicioBobinaServilleta,
    ProduccionActivaInicioBobinaServilleta,
)
from app.Models.InventarioFinal.Conteo import ResumenConteoProductoTerminadoResponse
from app.Models.InventarioFinal.ProductoFinal import EstadoBloqueoProductoTerminadoResponse


class StockNotificaciones(BaseModel):
    SinStock: list[UmbralStockItem]
    Criticos: list[UmbralStockItem]


class ProduccionBobinaPapelNotificaciones(BaseModel):
    Activas: list[ProduccionActivaInicioBobinaPapel]
    Pausadas: list[PausaAbiertaInicioBobinaPapel]
    Pospuestas: list[PospuestaInicioBobinaPapel]


class ProduccionBobinaServilletaNotificaciones(BaseModel):
    Activas: list[ProduccionActivaInicioBobinaServilleta]
    Pausadas: list[PausaAbiertaInicioBobinaServilleta]
    Pospuestas: list[PospuestaInicioBobinaServilleta]


class LoteNotificacion(BaseModel):
    Clase: str
    NombreClase: str
    IdLote: int
    FechaRecepcion: date
    NombreProveedor: str
    RegistradoPor: str | None = None
    IdEstadoLote: int
    NombreEstadoLote: str
    RevisadoPor: str | None = None
    FechaRevision: datetime | None = None
    MotivoRevision: str | None = None
    Cantidad: int


class SalidaNotificacion(BaseModel):
    IdDespacho: int
    FechaMovimiento: datetime
    RegistradoPor: str
    Observacion: str | None = None
    NumeroPresentaciones: int
    CantidadTotal: int


class ModoConsultaNotificaciones(BaseModel):
    HoraInicio: time
    HoraFin: time


class NotificacionesResponse(BaseModel):
    ModoConsulta: ModoConsultaNotificaciones | None
    Stock: StockNotificaciones | None
    BloqueoProductoTerminado: EstadoBloqueoProductoTerminadoResponse | None
    ConteoProductoTerminado: ResumenConteoProductoTerminadoResponse | None
    HorasAlertaConteo: int
    LotesPendientes: list[LoteNotificacion] | None
    SalidasPendientes: list[SalidaNotificacion] | None
    BobinaPapel: ProduccionBobinaPapelNotificaciones
    BobinaServilleta: ProduccionBobinaServilletaNotificaciones
    HorasAlertaPausa: int
    HorasAlertaProduccionLarga: int
    Atrasadas: int
    Total: int
