from fastapi import HTTPException, status
from sqlalchemy import exists, func, select
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from sqlalchemy.orm import Session, aliased

from app.Constants.Estados import ESTADO_LOTE_PENDIENTE
from app.Models.MateriaPrima.RevisionLote import ClaseLote
from app.Repository.Consultas import nombre_operador
from app.Repository.DbCaller import DbCaller
from app.Schemas.BobinaPapel import BobinaPapel, LoteBobina, MovimientoBobina, TipoBobina
from app.Schemas.BobinaServilleta import (
    BobinaServilleta,
    FormatoSubBobina,
    LoteBobinaServilleta,
    MovimientoBobinaServilleta,
    TipoBobinaServilleta,
    UnidadBobinaServilleta,
)
from app.Schemas.Empaque import Empaque, LoteEmpaque, MovimientoEmpaque, TipoEmpaque
from app.Schemas.MateriaPrima import EstadoLote, EstadoMateriaPrima
from app.Schemas.Proveedor import Proveedor
from app.Schemas.Rodela import LoteRodela, MovimientoRodela, Rodela, TipoRodela
from app.Schemas.Usuario import Usuario

LIMITE_LOTES_REVISADOS = 100

TABLAS_LOTE = {
    ClaseLote.bobina_papel: {
        "lote": LoteBobina,
        "id_lote": LoteBobina.IdLoteBobina,
        "unidad": BobinaPapel,
        "id_unidad": "IdBobinaPapel",
        "lote_unidad": BobinaPapel.IdLoteBobina,
        "tipo_unidad": BobinaPapel.IdTipoBobina,
        "id_tipo": TipoBobina.IdTipoBobina,
        "nombre_tipo": TipoBobina.NombreTipoBobina,
        "codigo": BobinaPapel.CodigoBobina,
        "movimiento": MovimientoBobina,
    },
    ClaseLote.bobina_servilleta: {
        "lote": LoteBobinaServilleta,
        "id_lote": LoteBobinaServilleta.IdLoteBobinaServilleta,
        "unidad": BobinaServilleta,
        "id_unidad": "IdBobinaServilleta",
        "lote_unidad": BobinaServilleta.IdLoteBobinaServilleta,
        "tipo_unidad": BobinaServilleta.IdTipoBobinaServilleta,
        "id_tipo": TipoBobinaServilleta.IdTipoBobinaServilleta,
        "nombre_tipo": TipoBobinaServilleta.NombreTipoBobinaServilleta,
        "codigo": UnidadBobinaServilleta.CodigoBobina,
        "movimiento": MovimientoBobinaServilleta,
    },
    ClaseLote.rodela: {
        "lote": LoteRodela,
        "id_lote": LoteRodela.IdLoteRodela,
        "unidad": Rodela,
        "id_unidad": "IdRodela",
        "lote_unidad": Rodela.IdLoteRodela,
        "tipo_unidad": Rodela.IdTipoRodela,
        "id_tipo": TipoRodela.IdTipoRodela,
        "nombre_tipo": TipoRodela.NombreTipoRodela,
        "codigo": Rodela.CodigoRodela,
        "movimiento": MovimientoRodela,
    },
    ClaseLote.empaque_bobina: {
        "lote": LoteEmpaque,
        "id_lote": LoteEmpaque.IdLoteEmpaque,
        "unidad": Empaque,
        "id_unidad": "IdEmpaque",
        "lote_unidad": Empaque.IdLoteEmpaque,
        "tipo_unidad": Empaque.IdTipoEmpaque,
        "id_tipo": TipoEmpaque.IdTipoEmpaque,
        "nombre_tipo": TipoEmpaque.NombreTipoEmpaque,
        "codigo": Empaque.CodigoEmpaque,
        "movimiento": MovimientoEmpaque,
    },
}


class RevisionLoteRepository:
    def __init__(self, db: Session, clase: ClaseLote):
        self.db = db
        self.caller = DbCaller(db)
        self.clase = clase
        self.tablas = TABLAS_LOTE[clase]

    def _ConsultaLotes(self):
        lote = self.tablas["lote"]
        id_lote = self.tablas["id_lote"]
        lote_unidad = self.tablas["lote_unidad"]
        registrador = aliased(Usuario)
        revisor = aliased(Usuario)
        cantidad = (
            select(func.count())
            .select_from(self.tablas["unidad"])
            .where(lote_unidad == id_lote)
            .correlate(lote)
            .scalar_subquery()
        )

        return (
            select(
                id_lote.label("IdLote"),
                lote.FechaRecepcion,
                Proveedor.NombreProveedor,
                nombre_operador(registrador).label("RegistradoPor"),
                lote.IdEstadoLote,
                EstadoLote.NombreEstadoLote,
                nombre_operador(revisor).label("RevisadoPor"),
                lote.FechaRevision,
                lote.MotivoRevision,
                cantidad.label("Cantidad"),
            )
            .join(Proveedor, Proveedor.IdProveedor == lote.IdProveedor)
            .join(EstadoLote, EstadoLote.IdEstadoLote == lote.IdEstadoLote)
            .outerjoin(registrador, registrador.IdUsuario == lote.IdUsuario)
            .outerjoin(revisor, revisor.IdUsuario == lote.IdUsuarioRevision)
            .where(exists().where(lote_unidad == id_lote))
        )

    def ListarLotes(self, id_estado_lote: int) -> list[dict]:
        lote = self.tablas["lote"]
        id_lote = self.tablas["id_lote"]
        consulta = self._ConsultaLotes().where(lote.IdEstadoLote == id_estado_lote)

        if id_estado_lote == ESTADO_LOTE_PENDIENTE:
            consulta = consulta.order_by(id_lote)
        else:
            consulta = consulta.order_by(lote.FechaRevision.desc().nulls_last(), id_lote.desc()).limit(
                LIMITE_LOTES_REVISADOS
            )

        return self.caller.Consultar(consulta)

    def ObtenerLote(self, id_lote: int) -> dict | None:
        filas = self.caller.Consultar(self._ConsultaLotes().where(self.tablas["id_lote"] == id_lote))
        return filas[0] if filas else None

    def UnidadesDelLote(self, id_lote: int) -> list[dict]:
        unidad = self.tablas["unidad"]
        estado = EstadoMateriaPrima.TipoEstado.label("TipoEstado")
        tipo = self.tablas["nombre_tipo"].label("NombreTipo")

        if self.clase == ClaseLote.bobina_papel:
            columnas = (
                BobinaPapel.CodigoBobina.label("Codigo"),
                tipo,
                BobinaPapel.PesoBrutoKg,
                BobinaPapel.PesoNetoKg,
                BobinaPapel.Gramaje,
                estado,
            )
            orden = (BobinaPapel.IdBobinaPapel,)
        elif self.clase == ClaseLote.bobina_servilleta:
            columnas = (
                BobinaServilleta.IdBobinaServilleta.label("Grupo"),
                UnidadBobinaServilleta.CodigoBobina.label("Codigo"),
                tipo,
                FormatoSubBobina.DescripcionFormato.label("Formato"),
                UnidadBobinaServilleta.PesoBrutoKg,
                UnidadBobinaServilleta.GramajeGr.label("Gramaje"),
                estado,
            )
            orden = (BobinaServilleta.IdBobinaServilleta, UnidadBobinaServilleta.IdUnidadBobinaServilleta)
        elif self.clase == ClaseLote.rodela:
            columnas = (Rodela.CodigoRodela.label("Codigo"), tipo, estado)
            orden = (Rodela.IdRodela,)
        else:
            columnas = (
                Empaque.CodigoEmpaque.label("Codigo"),
                tipo,
                Empaque.PesoKg.label("PesoBrutoKg"),
                estado,
            )
            orden = (Empaque.IdEmpaque,)

        consulta = (
            select(*columnas)
            .select_from(unidad)
            .join(self.tablas["id_tipo"].class_, self.tablas["id_tipo"] == self.tablas["tipo_unidad"])
            .join(EstadoMateriaPrima, EstadoMateriaPrima.IdEstadoMateriaPrima == unidad.IdEstadoMateriaPrima)
        )
        if self.clase == ClaseLote.bobina_servilleta:
            consulta = consulta.join(
                UnidadBobinaServilleta,
                UnidadBobinaServilleta.IdBobinaServilleta == BobinaServilleta.IdBobinaServilleta,
            ).join(
                FormatoSubBobina,
                FormatoSubBobina.IdFormatoSubBobina == UnidadBobinaServilleta.IdFormatoSubBobina,
            )

        return self.caller.Consultar(consulta.where(self.tablas["lote_unidad"] == id_lote).order_by(*orden))

    def TiposPorLote(self, ids_lote: list[int]) -> list[dict]:
        lote_unidad = self.tablas["lote_unidad"]
        nombre_tipo = self.tablas["nombre_tipo"]
        consulta = (
            select(
                lote_unidad.label("IdLote"),
                nombre_tipo.label("NombreTipo"),
                func.count().label("Cantidad"),
            )
            .select_from(self.tablas["unidad"])
            .join(self.tablas["id_tipo"].class_, self.tablas["id_tipo"] == self.tablas["tipo_unidad"])
            .where(lote_unidad.in_(ids_lote))
            .group_by(lote_unidad, nombre_tipo)
            .order_by(nombre_tipo)
        )
        return self.caller.Consultar(consulta)

    def CodigosPorLote(self, ids_lote: list[int]) -> list[dict]:
        lote_unidad = self.tablas["lote_unidad"]
        codigo = self.tablas["codigo"]
        consulta = select(lote_unidad.label("IdLote"), codigo.label("Codigo"))
        if self.clase == ClaseLote.bobina_servilleta:
            consulta = consulta.join(
                BobinaServilleta,
                BobinaServilleta.IdBobinaServilleta == UnidadBobinaServilleta.IdBobinaServilleta,
            )
        consulta = consulta.where(lote_unidad.in_(ids_lote)).order_by(codigo)
        return self.caller.Consultar(consulta)

    def ObtenerLoteBloqueado(self, id_lote: int):
        try:
            return self.db.scalars(
                select(self.tablas["lote"]).where(self.tablas["id_lote"] == id_lote).with_for_update()
            ).first()
        except SQLAlchemyError:
            self.db.rollback()
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Error al obtener el lote",
            )

    def ObtenerUnidadesBloqueadas(self, id_lote: int) -> list:
        unidad = self.tablas["unidad"]
        try:
            return list(
                self.db.scalars(
                    select(unidad)
                    .where(self.tablas["lote_unidad"] == id_lote)
                    .order_by(getattr(unidad, self.tablas["id_unidad"]))
                    .with_for_update()
                ).all()
            )
        except SQLAlchemyError:
            self.db.rollback()
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Error al obtener las unidades del lote",
            )

    def ObtenerUnidadesServilletaBloqueadas(self, ids_bobina: list[int]) -> list[UnidadBobinaServilleta]:
        try:
            return list(
                self.db.scalars(
                    select(UnidadBobinaServilleta)
                    .where(UnidadBobinaServilleta.IdBobinaServilleta.in_(ids_bobina))
                    .with_for_update()
                ).all()
            )
        except SQLAlchemyError:
            self.db.rollback()
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Error al obtener las unidades de las bobinas servilleta",
            )

    def NombreEstadoLote(self, id_estado_lote: int) -> str:
        filas = self.caller.Consultar(
            select(EstadoLote.NombreEstadoLote).where(EstadoLote.IdEstadoLote == id_estado_lote)
        )
        return filas[0]["NombreEstadoLote"] if filas else ""

    def CrearMovimiento(self, unidad, id_tipo_movimiento: int, id_usuario: int, observacion: str):
        campo = self.tablas["id_unidad"]
        return self.tablas["movimiento"](
            **{campo: getattr(unidad, campo)},
            IdTipoMovimiento=id_tipo_movimiento,
            IdUsuario=id_usuario,
            Observacion=observacion,
        )

    def Guardar(self, lote, movimientos: list) -> None:
        try:
            self.db.add_all(movimientos)
            self.db.commit()
            self.db.refresh(lote)
        except IntegrityError:
            self.db.rollback()
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Otro registro ya usa alguno de los códigos de este lote",
            )
        except SQLAlchemyError:
            self.db.rollback()
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="No se pudo guardar la revisión del lote",
            )

    def Revertir(self) -> None:
        self.db.rollback()
