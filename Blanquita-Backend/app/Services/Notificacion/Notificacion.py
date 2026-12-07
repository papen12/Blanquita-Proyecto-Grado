from sqlalchemy.orm import Session

from app.Constants.AlertaStock import DOMINIOS_STOCK_NOTIFICACION, NIVEL_STOCK_CRITICO
from app.Constants.Cantidades import (
    HORAS_ALERTA_CONTEO_ABIERTO,
    HORAS_ALERTA_PAUSA_ABIERTA,
    HORAS_ALERTA_PRODUCCION_LARGA,
)
from app.Constants.Estados import ESTADO_LOTE_PENDIENTE
from app.Constants.Horario import HORA_FIN_SOLO_CONSULTA, HORA_INICIO_SOLO_CONSULTA
from app.Constants.Roles import ROL_LIDER_INVENTARIO_PRODUCCION, ROL_GERENTE_GENERAL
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
from app.Models.MateriaPrima.RevisionLote import ClaseLote
from app.Models.Notificacion.Notificacion import (
    LoteNotificacion,
    SalidaNotificacion,
    ModoConsultaNotificaciones,
    NotificacionesResponse,
    ProduccionBobinaPapelNotificaciones,
    ProduccionBobinaServilletaNotificaciones,
    StockNotificaciones,
)
from app.Repository.AlertaStock.AlertaStock import AlertaStockRepository
from app.Repository.BobinaPapel.Inicio import InicioBobinaPapelRepository
from app.Repository.BobinaServilleta.Inicio import InicioBobinaServilletaRepository
from app.Repository.InventarioFinal.Conteo import ConteoProductoTerminadoRepository
from app.Repository.InventarioFinal.ProductoFinal import ProductoFinalRepository
from app.Repository.MateriaPrima.RevisionLote import RevisionLoteRepository
from app.Services.AlertaStock.AlertaStock import _item
from app.Services.InventarioFinal.Conteo import resumen_conteo
from app.Services.InventarioFinal.ProductoFinal import estado_bloqueo
from app.Services.InventarioFinal.Reporte import ReporteProductoTerminadoService
from app.utils.horario import en_modo_consulta
from app.utils.inicio import SemanaInicio, produccion_larga, semana_inicio


NOMBRES_CLASE_LOTE = {
    ClaseLote.bobina_papel: "Bobina papel",
    ClaseLote.bobina_servilleta: "Bobina servilleta",
    ClaseLote.rodela: "Rodela",
    ClaseLote.empaque_bobina: "Empaque en bobina",
}


class NotificacionService:
    def __init__(self, db: Session):
        self.db = db
        self.alertas = AlertaStockRepository(db)
        self.bobina_papel = InicioBobinaPapelRepository(db)
        self.bobina_servilleta = InicioBobinaServilletaRepository(db)
        self.producto_final = ProductoFinalRepository(db)
        self.conteo = ConteoProductoTerminadoRepository(db)

    def _Stock(self) -> StockNotificaciones:
        criticos = [
            _item(fila)
            for dominio in DOMINIOS_STOCK_NOTIFICACION
            for fila in self.alertas.ListarStock(dominio=dominio, solo_alertas=True)
            if fila["NivelStock"] == NIVEL_STOCK_CRITICO
        ]
        return StockNotificaciones(
            SinStock=[alerta for alerta in criticos if alerta.CantidadActual <= 0],
            Criticos=[alerta for alerta in criticos if alerta.CantidadActual > 0],
        )

    def _LotesPendientes(self) -> list[LoteNotificacion]:
        pendientes = []
        for clase, nombre in NOMBRES_CLASE_LOTE.items():
            repositorio = RevisionLoteRepository(self.db, clase)
            extra = {"Clase": clase.value, "NombreClase": nombre}
            pendientes.extend(
                LoteNotificacion(**fila, **extra) for fila in repositorio.ListarLotes(ESTADO_LOTE_PENDIENTE)
            )
        return pendientes

    def _SalidasPendientes(self) -> list[SalidaNotificacion]:
        return [
            SalidaNotificacion(
                IdDespacho=despacho.IdDespacho,
                FechaMovimiento=despacho.FechaMovimiento,
                RegistradoPor=f"{despacho.PrimerNombre} {despacho.ApellidoPaterno}",
                Observacion=despacho.Observacion,
                NumeroPresentaciones=despacho.NumeroPresentaciones,
                CantidadTotal=despacho.CantidadTotal,
            )
            for despacho in ReporteProductoTerminadoService(self.db).ListarPendientes()
        ]

    def Producciones(
        self, semana: SemanaInicio
    ) -> tuple[ProduccionBobinaPapelNotificaciones, ProduccionBobinaServilletaNotificaciones]:
        activas_papel = self.bobina_papel.Activas()
        pausas_papel = self.bobina_papel.PausasPorProduccion(
            [fila["IdProduccionBobinaTubo"] for fila in activas_papel]
        )
        bobina_papel = ProduccionBobinaPapelNotificaciones(
            Activas=[
                ProduccionActivaInicioBobinaPapel(
                    **fila,
                    Atrasada=semana.produccion_atrasada(fila["FechaInicioProduccion"]),
                    Larga=produccion_larga(
                        fila["FechaInicioProduccion"],
                        pausas_papel.get(fila["IdProduccionBobinaTubo"], []),
                        semana.ahora,
                    ),
                )
                for fila in activas_papel
            ],
            Pausadas=[
                PausaAbiertaInicioBobinaPapel(**fila, Atrasada=semana.pausa_atrasada(fila["FechaHoraPausa"]))
                for fila in self.bobina_papel.PausasAbiertas()
            ],
            Pospuestas=[PospuestaInicioBobinaPapel(**fila) for fila in self.bobina_papel.Pospuestas()],
        )
        bobina_servilleta = ProduccionBobinaServilletaNotificaciones(
            Activas=[
                ProduccionActivaInicioBobinaServilleta(
                    **fila, Atrasada=semana.produccion_atrasada(fila["FechaInicioProduccion"])
                )
                for fila in self.bobina_servilleta.Activas()
            ],
            Pausadas=[
                PausaAbiertaInicioBobinaServilleta(
                    **fila, Atrasada=semana.pausa_atrasada(fila["FechaHoraPausa"])
                )
                for fila in self.bobina_servilleta.PausasAbiertas()
            ],
            Pospuestas=[
                PospuestaInicioBobinaServilleta(**fila) for fila in self.bobina_servilleta.Pospuestas()
            ],
        )
        return bobina_papel, bobina_servilleta

    def VerNotificaciones(self, id_rol: int) -> NotificacionesResponse:
        semana = semana_inicio()
        bobina_papel, bobina_servilleta = self.Producciones(semana)
        ve_alertas = id_rol in (ROL_LIDER_INVENTARIO_PRODUCCION, ROL_GERENTE_GENERAL)
        stock = self._Stock() if ve_alertas else None
        lotes = self._LotesPendientes() if ve_alertas else None
        salidas = self._SalidasPendientes() if ve_alertas else None
        bloqueo = estado_bloqueo(self.producto_final.ObtenerBloqueoActivo())
        fila_conteo = self.conteo.ObtenerConteoAbierto()
        conteo = resumen_conteo(fila_conteo) if fila_conteo else None

        producciones = [
            *bobina_papel.Activas,
            *bobina_papel.Pausadas,
            *bobina_servilleta.Activas,
            *bobina_servilleta.Pausadas,
        ]
        pospuestas = len(bobina_papel.Pospuestas) + len(bobina_servilleta.Pospuestas)
        total_stock = len(stock.SinStock) + len(stock.Criticos) if stock else 0
        total_bloqueo = 1 if bloqueo and bloqueo.Bloqueado else 0
        modo_consulta = (
            ModoConsultaNotificaciones(
                HoraInicio=HORA_INICIO_SOLO_CONSULTA, HoraFin=HORA_FIN_SOLO_CONSULTA
            )
            if en_modo_consulta()
            else None
        )

        return NotificacionesResponse(
            ModoConsulta=modo_consulta,
            Stock=stock,
            BloqueoProductoTerminado=bloqueo,
            ConteoProductoTerminado=conteo,
            HorasAlertaConteo=HORAS_ALERTA_CONTEO_ABIERTO,
            LotesPendientes=lotes,
            SalidasPendientes=salidas,
            BobinaPapel=bobina_papel,
            BobinaServilleta=bobina_servilleta,
            HorasAlertaPausa=HORAS_ALERTA_PAUSA_ABIERTA,
            HorasAlertaProduccionLarga=HORAS_ALERTA_PRODUCCION_LARGA,
            Atrasadas=sum(1 for produccion in producciones if produccion.Atrasada),
            Total=(1 if modo_consulta else 0)
            + (1 if conteo else 0)
            + total_stock
            + (len(lotes) if lotes else 0)
            + (len(salidas) if salidas else 0)
            + total_bloqueo
            + len(producciones)
            + pospuestas,
        )
