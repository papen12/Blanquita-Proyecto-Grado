from fastapi import APIRouter, BackgroundTasks, Depends, Query
from sqlalchemy.orm import Session

from app.Auth.Dependencies import require_role
from app.Config.supabase import get_db
from app.Constants.Estados import ESTADO_LOTE_PENDIENTE
from app.Constants.Roles import ROL_GERENTE_GENERAL, ROL_LIDER_INVENTARIO_PRODUCCION
from app.Models.MateriaPrima.RevisionLote import (
    AprobarLoteRequest,
    ClaseLote,
    DetalleLoteRevisionResponse,
    LoteRevisionResponse,
    RechazarLoteRequest,
    ResultadoRevisionLoteResponse,
)
from app.Services.MateriaPrima.RevisionLote import RevisionLoteService
from app.Services.Notificacion.Avisos import (
    RUTA_INVENTARIO_BOBINA_PAPEL,
    RUTA_INVENTARIO_BOBINA_SERVILLETA,
    RUTA_INVENTARIO_EMPAQUE_BOBINA,
    RUTA_INVENTARIO_RODELA,
    aviso_revision_lote,
)
from app.Services.Notificacion.Push import avisar_push

AVISO_CLASE = {
    ClaseLote.bobina_papel: ("bobina papel", RUTA_INVENTARIO_BOBINA_PAPEL),
    ClaseLote.bobina_servilleta: ("bobina servilleta", RUTA_INVENTARIO_BOBINA_SERVILLETA),
    ClaseLote.rodela: ("rodela", RUTA_INVENTARIO_RODELA),
    ClaseLote.empaque_bobina: ("empaque en bobina", RUTA_INVENTARIO_EMPAQUE_BOBINA),
}


def revision_lote_service(clase: ClaseLote, db: Session = Depends(get_db)) -> RevisionLoteService:
    return RevisionLoteService(db, clase)


def _avisar(tareas: BackgroundTasks, clase: ClaseLote, resultado: ResultadoRevisionLoteResponse, id_usuario: int) -> None:
    materia, ruta = AVISO_CLASE[clase]
    avisar_push(
        tareas,
        aviso_revision_lote(
            materia,
            resultado.IdLote,
            resultado.NombreEstadoLote,
            resultado.Cantidad,
            resultado.MotivoRevision,
            ruta,
        ),
        id_usuario,
    )


RevisionLoteRouter = APIRouter(prefix="/lotes", tags=["Materia Prima - Revisión de lotes"])


@RevisionLoteRouter.get(
    "/{clase}",
    response_model=list[LoteRevisionResponse],
    status_code=200,
)
def ListarLotesPorEstado(
    clase: ClaseLote,
    IdEstadoLote: int = Query(ESTADO_LOTE_PENDIENTE),
    usuario_actual: dict = Depends(require_role([ROL_LIDER_INVENTARIO_PRODUCCION, ROL_GERENTE_GENERAL])),
    service: RevisionLoteService = Depends(revision_lote_service),
):
    return service.ListarLotes(IdEstadoLote)


@RevisionLoteRouter.get(
    "/{clase}/{id_lote}",
    response_model=DetalleLoteRevisionResponse,
    status_code=200,
)
def VerDetalleLote(
    clase: ClaseLote,
    id_lote: int,
    usuario_actual: dict = Depends(require_role([ROL_LIDER_INVENTARIO_PRODUCCION, ROL_GERENTE_GENERAL])),
    service: RevisionLoteService = Depends(revision_lote_service),
):
    return service.VerDetalleLote(id_lote)


@RevisionLoteRouter.post(
    "/{clase}/{id_lote}/aprobar",
    response_model=ResultadoRevisionLoteResponse,
    status_code=200,
)
def AprobarLote(
    clase: ClaseLote,
    id_lote: int,
    data: AprobarLoteRequest,
    tareas: BackgroundTasks,
    usuario_actual: dict = Depends(require_role([ROL_LIDER_INVENTARIO_PRODUCCION])),
    service: RevisionLoteService = Depends(revision_lote_service),
):
    resultado = service.AprobarLote(id_lote, data, usuario_actual["IdUsuario"])
    _avisar(tareas, clase, resultado, usuario_actual["IdUsuario"])
    return resultado


@RevisionLoteRouter.post(
    "/{clase}/{id_lote}/rechazar",
    response_model=ResultadoRevisionLoteResponse,
    status_code=200,
)
def RechazarLote(
    clase: ClaseLote,
    id_lote: int,
    data: RechazarLoteRequest,
    tareas: BackgroundTasks,
    usuario_actual: dict = Depends(require_role([ROL_LIDER_INVENTARIO_PRODUCCION])),
    service: RevisionLoteService = Depends(revision_lote_service),
):
    resultado = service.RechazarLote(id_lote, data, usuario_actual["IdUsuario"])
    _avisar(tareas, clase, resultado, usuario_actual["IdUsuario"])
    return resultado
