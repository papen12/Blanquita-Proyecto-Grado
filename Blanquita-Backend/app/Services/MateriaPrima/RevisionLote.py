from datetime import datetime

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.Constants.Cantidades import LONGITUD_MAXIMA_DESCRIPCION, LONGITUD_MINIMA_DESCRIPCION
from app.Constants.Estados import (
    ESTADO_LOTE_APROBADO,
    ESTADO_LOTE_PENDIENTE,
    ESTADO_LOTE_RECHAZADO,
    ESTADO_MATERIA_PRIMA_EN_ALMACEN,
    ESTADO_MATERIA_PRIMA_PENDIENTE_APROBACION,
    ESTADO_MATERIA_PRIMA_RECHAZADO,
    MOVIMIENTO_MATERIA_PRIMA_APROBACION_LOTE,
    MOVIMIENTO_MATERIA_PRIMA_RECHAZO_LOTE,
)
from app.Models.MateriaPrima.RevisionLote import (
    AprobarLoteRequest,
    ClaseLote,
    DetalleLoteRevisionResponse,
    LoteRevisionResponse,
    RechazarLoteRequest,
    ResultadoRevisionLoteResponse,
    TipoLoteRevisionResponse,
    UnidadLoteRevisionResponse,
)
from app.Repository.MateriaPrima.RevisionLote import RevisionLoteRepository
from app.utils.dates import ZONA_BOLIVIA
from app.utils.validators import REGLA_CARACTERES_OBSERVACION, ValidarTexto

ESTADOS_LOTE_CONSULTABLES = (ESTADO_LOTE_PENDIENTE, ESTADO_LOTE_APROBADO, ESTADO_LOTE_RECHAZADO)

NOMBRE_ESTADO_LOTE = {
    ESTADO_LOTE_APROBADO: "aprobado",
    ESTADO_LOTE_RECHAZADO: "rechazado",
}


class RevisionLoteService:
    def __init__(self, db: Session, clase: ClaseLote):
        self.clase = clase
        self.repository = RevisionLoteRepository(db, clase)

    def ListarLotes(self, id_estado_lote: int) -> list[LoteRevisionResponse]:
        if id_estado_lote not in ESTADOS_LOTE_CONSULTABLES:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail="El estado de lote indicado no existe",
            )

        lotes = self.repository.ListarLotes(id_estado_lote)
        if not lotes:
            return []

        ids_lote = [lote["IdLote"] for lote in lotes]
        tipos: dict[int, list[TipoLoteRevisionResponse]] = {}
        for fila in self.repository.TiposPorLote(ids_lote):
            tipos.setdefault(fila["IdLote"], []).append(
                TipoLoteRevisionResponse(NombreTipo=fila["NombreTipo"], Cantidad=fila["Cantidad"])
            )
        codigos: dict[int, list[str]] = {}
        for fila in self.repository.CodigosPorLote(ids_lote):
            codigos.setdefault(fila["IdLote"], []).append(fila["Codigo"])

        return [
            LoteRevisionResponse(
                **lote,
                Tipos=tipos.get(lote["IdLote"], []),
                Codigos=codigos.get(lote["IdLote"], []),
            )
            for lote in lotes
        ]

    def VerDetalleLote(self, id_lote: int) -> DetalleLoteRevisionResponse:
        lote = self.repository.ObtenerLote(id_lote)
        if lote is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"No existe el lote #{id_lote}",
            )

        unidades = [UnidadLoteRevisionResponse(**fila) for fila in self.repository.UnidadesDelLote(id_lote)]
        tipos = [
            TipoLoteRevisionResponse(NombreTipo=fila["NombreTipo"], Cantidad=fila["Cantidad"])
            for fila in self.repository.TiposPorLote([id_lote])
        ]

        return DetalleLoteRevisionResponse(
            **lote,
            Tipos=tipos,
            Codigos=[unidad.Codigo for unidad in unidades],
            Unidades=unidades,
        )

    def AprobarLote(
        self, id_lote: int, data: AprobarLoteRequest, id_usuario: int
    ) -> ResultadoRevisionLoteResponse:
        observacion = (data.Observacion or "").strip() or None
        if observacion is not None and not ValidarTexto(
            LONGITUD_MINIMA_DESCRIPCION, LONGITUD_MAXIMA_DESCRIPCION, observacion
        ):
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail=f"La observación debe tener entre {LONGITUD_MINIMA_DESCRIPCION} y {LONGITUD_MAXIMA_DESCRIPCION} caracteres, {REGLA_CARACTERES_OBSERVACION}",
            )

        texto = f"Lote #{id_lote} aprobado"
        if observacion:
            texto = f"{texto} · Observación: {observacion}"

        return self._Revisar(
            id_lote,
            id_usuario,
            ESTADO_LOTE_APROBADO,
            ESTADO_MATERIA_PRIMA_EN_ALMACEN,
            MOVIMIENTO_MATERIA_PRIMA_APROBACION_LOTE,
            observacion,
            texto,
        )

    def RechazarLote(
        self, id_lote: int, data: RechazarLoteRequest, id_usuario: int
    ) -> ResultadoRevisionLoteResponse:
        motivo = (data.Motivo or "").strip()
        if not ValidarTexto(LONGITUD_MINIMA_DESCRIPCION, LONGITUD_MAXIMA_DESCRIPCION, motivo):
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail=f"El motivo del rechazo es obligatorio, debe tener entre {LONGITUD_MINIMA_DESCRIPCION} y {LONGITUD_MAXIMA_DESCRIPCION} caracteres, {REGLA_CARACTERES_OBSERVACION}",
            )

        return self._Revisar(
            id_lote,
            id_usuario,
            ESTADO_LOTE_RECHAZADO,
            ESTADO_MATERIA_PRIMA_RECHAZADO,
            MOVIMIENTO_MATERIA_PRIMA_RECHAZO_LOTE,
            motivo,
            f"Lote #{id_lote} rechazado · Motivo: {motivo}",
        )

    def _Revisar(
        self,
        id_lote: int,
        id_usuario: int,
        id_estado_lote: int,
        id_estado_unidad: int,
        id_tipo_movimiento: int,
        motivo: str | None,
        observacion_movimiento: str,
    ) -> ResultadoRevisionLoteResponse:
        lote = self.repository.ObtenerLoteBloqueado(id_lote)
        if lote is None:
            self._Revertir(status.HTTP_404_NOT_FOUND, f"No existe el lote #{id_lote}")

        if lote.IdEstadoLote != ESTADO_LOTE_PENDIENTE:
            self._Revertir(
                status.HTTP_409_CONFLICT,
                f"El lote #{id_lote} ya fue {NOMBRE_ESTADO_LOTE.get(lote.IdEstadoLote, 'revisado')}",
            )

        unidades = self.repository.ObtenerUnidadesBloqueadas(id_lote)
        if not unidades:
            self._Revertir(status.HTTP_404_NOT_FOUND, f"El lote #{id_lote} no tiene unidades registradas")

        if any(unidad.IdEstadoMateriaPrima != ESTADO_MATERIA_PRIMA_PENDIENTE_APROBACION for unidad in unidades):
            self._Revertir(
                status.HTTP_409_CONFLICT,
                f"El lote #{id_lote} tiene unidades que ya no están pendientes de aprobación",
            )

        fecha = datetime.now(ZONA_BOLIVIA)
        lote.IdEstadoLote = id_estado_lote
        lote.IdUsuarioRevision = id_usuario
        lote.FechaRevision = fecha
        lote.MotivoRevision = motivo

        for unidad in unidades:
            unidad.IdEstadoMateriaPrima = id_estado_unidad

        if self.clase == ClaseLote.bobina_servilleta and id_estado_lote == ESTADO_LOTE_RECHAZADO:
            for unidad in self.repository.ObtenerUnidadesServilletaBloqueadas(
                [bobina.IdBobinaServilleta for bobina in unidades]
            ):
                unidad.Rechazada = True

        self.repository.Guardar(
            lote,
            [
                self.repository.CrearMovimiento(unidad, id_tipo_movimiento, id_usuario, observacion_movimiento)
                for unidad in unidades
            ],
        )

        return ResultadoRevisionLoteResponse(
            IdLote=id_lote,
            IdEstadoLote=id_estado_lote,
            NombreEstadoLote=self.repository.NombreEstadoLote(id_estado_lote),
            Cantidad=len(unidades),
            FechaRevision=fecha,
            MotivoRevision=motivo,
        )

    def _Revertir(self, codigo: int, mensaje: str) -> None:
        self.repository.Revertir()
        raise HTTPException(status_code=codigo, detail=mensaje)
