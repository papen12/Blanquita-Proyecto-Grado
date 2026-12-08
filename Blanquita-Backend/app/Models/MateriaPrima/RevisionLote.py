from datetime import date, datetime
from decimal import Decimal
from enum import Enum
from typing import Optional

from pydantic import BaseModel


class ClaseLote(str, Enum):
    bobina_papel = "bobina-papel"
    bobina_servilleta = "bobina-servilleta"
    rodela = "rodela"
    empaque_bobina = "empaque-bobina"


class AprobarLoteRequest(BaseModel):
    Observacion: Optional[str] = None


class RechazarLoteRequest(BaseModel):
    Motivo: str


class TipoLoteRevisionResponse(BaseModel):
    NombreTipo: str
    Cantidad: int


class LoteRevisionResponse(BaseModel):
    IdLote: int
    FechaRecepcion: date
    NombreProveedor: str
    RegistradoPor: Optional[str] = None
    IdEstadoLote: int
    NombreEstadoLote: str
    RevisadoPor: Optional[str] = None
    FechaRevision: Optional[datetime] = None
    MotivoRevision: Optional[str] = None
    Cantidad: int
    Tipos: list[TipoLoteRevisionResponse]
    Codigos: list[str]


class UnidadLoteRevisionResponse(BaseModel):
    Grupo: Optional[int] = None
    Codigo: str
    NombreTipo: str
    Formato: Optional[str] = None
    PesoBrutoKg: Optional[Decimal] = None
    PesoNetoKg: Optional[Decimal] = None
    Gramaje: Optional[Decimal] = None
    TipoEstado: str


class DetalleLoteRevisionResponse(LoteRevisionResponse):
    Unidades: list[UnidadLoteRevisionResponse]


class ResultadoRevisionLoteResponse(BaseModel):
    IdLote: int
    IdEstadoLote: int
    NombreEstadoLote: str
    Cantidad: int
    FechaRevision: datetime
    MotivoRevision: Optional[str] = None
