import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, FileSpreadsheet, FileText, Loader2, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { CasillaConfirmacion } from "@/components/Admin/CasillaConfirmacion";
import Header from "@/components/layout/Header";
import { BadgeEstado, contar } from "@/components/Reportes/comunes";
import { TablaFilas, TarjetaSeccion } from "@/components/Reportes/Producto/comunes";
import {
  BotonArchivo,
  COLUMNAS_ITEMS,
  DetalleEstado,
  ESTADOS_SALIDA,
  entero,
  tarjetaItem,
  textoUsuario,
} from "@/components/Reportes/Producto/Salidas";
import { useEjecutar } from "@/hooks/useEjecutar";
import {
  MotivosRechazoSalidaProductoTerminado,
  MotivosAprobacionSalidaProductoTerminado,
} from "@/constants/OperadorConfig";
import { MOTIVO_CANCELACION_MIN, MOTIVO_CANCELACION_MAX } from "@/constants/Values";
import { dateFormatter } from "@/utils/dates";
import { alternarMotivoEnTexto } from "@/utils/handlers";
import { limpiarObservacion } from "@/utils/validators";
import {
  aprobarSalidaProductoTerminado,
  rechazarSalidaProductoTerminado,
} from "@/services/Inventario/Inventario";
import {
  descargarExcelDespacho,
  descargarReporteDespacho,
  verDetalleDespacho,
} from "@/services/Inventario/Reportes";

const ETIQUETA = "text-xs font-bold uppercase tracking-wide text-slate-600";

const ACCIONES_SALIDA = {
  aprobar: {
    titulo: "Aprobar salida",
    opciones: MotivosAprobacionSalidaProductoTerminado,
    etiquetaOpciones: "Observaciones frecuentes",
    etiqueta: "Observación (opcional)",
    placeholder: "Anota algo de la verificación si hace falta",
    obligatorio: false,
    signo: "-",
    casilla: "Apruebo que las cantidades registradas coinciden con lo despachado",
    detalle:
      "La salida quedará aprobada y ya no se podrá rechazar. Una diferencia que aparezca después se corrige con un ajuste.",
    boton: "Aprobar salida",
    claseBoton: "bg-emerald-600 hover:bg-emerald-700",
  },
  rechazar: {
    titulo: "Rechazar salida",
    opciones: MotivosRechazoSalidaProductoTerminado,
    etiquetaOpciones: "Motivos frecuentes",
    etiqueta: "Motivo del rechazo",
    placeholder: "Explica qué estaba mal en la salida",
    obligatorio: true,
    signo: "+",
    casilla: "Devolver estas cantidades al inventario",
    detalle:
      "El registro se rechaza, no el producto: las cantidades vuelven al stock y la salida queda marcada como rechazada en reportes y comprobantes. Después registra la salida correcta si corresponde.",
    boton: "Rechazar salida",
    claseBoton: "bg-red-600 hover:bg-red-700",
  },
};

function DialogoRevisionSalida({ despacho, accion, enviando, onCancelar, onConfirmar }) {
  const [texto, setTexto] = useState("");
  const [confirmado, setConfirmado] = useState(false);
  const config = ACCIONES_SALIDA[accion] ?? ACCIONES_SALIDA.aprobar;
  const abierto = Boolean(despacho && accion);

  useEffect(() => {
    if (abierto) {
      setTexto("");
      setConfirmado(false);
    }
  }, [abierto]);

  const largo = texto.trim().length;
  const seleccionados = config.opciones.filter((m) => texto.includes(m));
  const alternar = (opcion) =>
    setTexto((actual) => {
      const nuevo = alternarMotivoEnTexto(opcion, actual);
      return nuevo.length <= MOTIVO_CANCELACION_MAX ? nuevo : actual;
    });
  const textoValido = config.obligatorio
    ? largo >= MOTIVO_CANCELACION_MIN
    : largo === 0 || largo >= MOTIVO_CANCELACION_MIN;

  return (
    <Dialog open={abierto} onOpenChange={(open) => !open && !enviando && onCancelar()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-lg font-extrabold">{config.titulo}</DialogTitle>
          {despacho && (
            <DialogDescription>
              Salida N° {despacho.IdDespacho} · {dateFormatter(despacho.FechaMovimiento)} ·{" "}
              {entero(despacho.CantidadTotal)} en{" "}
              {contar(despacho.NumeroPresentaciones, "presentación", "presentaciones")}
            </DialogDescription>
          )}
        </DialogHeader>

        {despacho && (
          <div className="max-h-48 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200">
            {despacho.Items.map((m) => (
              <div
                key={m.IdMovimientoProductoTerminado}
                className="flex items-center justify-between gap-3 px-3.5 py-2.5"
              >
                <div className="flex flex-col">
                  <span className="font-mono text-[13.5px] font-extrabold text-c3">
                    {m.CodigoPresentacion}
                  </span>
                  <span className="text-[12px] text-slate-500">{m.NombrePresentacion}</span>
                </div>
                <span className="text-[15px] font-extrabold tabular-nums text-emerald-700">
                  {config.signo}
                  {entero(m.Cantidad)}
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          <Label className={ETIQUETA}>{config.etiquetaOpciones}</Label>
          <ToggleGroup
            type="multiple"
            value={seleccionados}
            className="flex flex-wrap justify-start gap-2"
          >
            {config.opciones.map((opcion) => (
              <ToggleGroupItem
                key={opcion}
                value={opcion}
                onClick={() => alternar(opcion)}
                className="h-auto whitespace-normal rounded-full border-2 border-slate-200 bg-white px-3.5 py-2 text-left text-[12.5px] font-bold text-slate-600 hover:border-slate-300 hover:bg-white hover:text-slate-600 aria-pressed:border-slate-900 aria-pressed:bg-slate-900 aria-pressed:text-white aria-pressed:hover:border-slate-900 aria-pressed:hover:bg-slate-900 aria-pressed:hover:text-white"
              >
                {opcion}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="texto-revision-salida" className={ETIQUETA}>
            {config.etiqueta}
          </Label>
          <Textarea
            id="texto-revision-salida"
            value={texto}
            onChange={(e) => setTexto(limpiarObservacion(e.target.value))}
            placeholder={config.placeholder}
            className="min-h-20"
            maxLength={MOTIVO_CANCELACION_MAX}
          />
          <span className="text-xs text-slate-500">
            {largo}/{MOTIVO_CANCELACION_MAX} · mínimo {MOTIVO_CANCELACION_MIN} caracteres
          </span>
        </div>

        <CasillaConfirmacion marcada={confirmado} onCambio={setConfirmado} titulo={config.casilla}>
          {config.detalle}
        </CasillaConfirmacion>

        <DialogFooter className="gap-2">
          <Button
            variant="ghost"
            onClick={onCancelar}
            disabled={enviando}
            className="h-11 font-bold text-slate-500 hover:text-slate-900"
          >
            Volver
          </Button>
          <Button
            onClick={() => onConfirmar(texto)}
            disabled={enviando || !confirmado || !textoValido}
            className={cn("h-11 gap-2 font-extrabold text-white", config.claseBoton)}
          >
            {enviando ? <Loader2 size={16} className="animate-spin" /> : config.boton}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function useDetalleSalida(idDespacho) {
  const [despacho, setDespacho] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  const recargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      setDespacho(await verDetalleDespacho(idDespacho));
    } catch (e) {
      setError(e.message);
    } finally {
      setCargando(false);
    }
  }, [idDespacho]);

  useEffect(() => {
    recargar();
  }, [recargar]);

  return { despacho, cargando, error, recargar };
}

function Dato({ etiqueta, children }) {
  return (
    <div className="rounded-lg bg-slate-50 px-3 py-2.5">
      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{etiqueta}</div>
      <div className="text-sm font-bold text-slate-900">{children}</div>
    </div>
  );
}

function ResumenSalida({ despacho }) {
  return (
    <TarjetaSeccion
      titulo={`Salida N° ${despacho.IdDespacho}`}
      extra={
        <div className="flex flex-wrap items-center gap-2">
          <BadgeEstado estado={despacho.NombreEstadoSalida} estilos={ESTADOS_SALIDA} />
          <BotonArchivo
            texto="PDF"
            icono={FileText}
            disponible
            exito={`Salida N° ${despacho.IdDespacho} descargada`}
            descargar={() => descargarReporteDespacho(despacho.IdDespacho)}
          />
          <BotonArchivo
            texto="Excel"
            icono={FileSpreadsheet}
            disponible
            exito={`Excel de la salida N° ${despacho.IdDespacho} descargado`}
            descargar={() => descargarExcelDespacho(despacho.IdDespacho)}
          />
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-2 p-5 sm:grid-cols-2 lg:grid-cols-4">
        <Dato etiqueta="Fecha">{dateFormatter(despacho.FechaMovimiento)}</Dato>
        <Dato etiqueta="Registrado por">
          {textoUsuario(despacho)}
          <span className="block text-[12px] font-semibold text-slate-500">
            CI {despacho.Ci} · {despacho.NombreRol}
          </span>
        </Dato>
        <Dato etiqueta="Total">
          <span className={despacho.Rechazada ? "text-slate-400 line-through" : "text-emerald-700"}>
            {entero(despacho.CantidadTotal)}
          </span>{" "}
          en {contar(despacho.NumeroPresentaciones, "presentación", "presentaciones")}
        </Dato>
        <Dato etiqueta="Observación">{despacho.Observacion ?? "-"}</Dato>
      </div>
      <DetalleEstado despacho={despacho} />
    </TarjetaSeccion>
  );
}

function BarraRevision({ enviando, onRechazar, onAprobar }) {
  return (
    <div className="sticky bottom-20 z-10 mt-6 rounded-2xl bg-slate-900 px-5 py-4 shadow-lg md:bottom-4 sm:px-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm font-semibold text-white/80">
          Compara las presentaciones y cantidades con la nota de despacho antes de decidir.
        </span>
        <div className="flex gap-2">
          <Button
            onClick={onRechazar}
            disabled={enviando}
            className="h-11 gap-2 bg-red-600 font-extrabold text-white hover:bg-red-700"
          >
            <XCircle size={16} strokeWidth={2.5} />
            Rechazar
          </Button>
          <Button
            onClick={onAprobar}
            disabled={enviando}
            className="h-11 gap-2 bg-emerald-600 font-extrabold text-white hover:bg-emerald-700"
          >
            <CheckCircle2 size={16} strokeWidth={2.5} />
            Aprobar
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function RevisarSalida({ idDespacho, soloLectura = false }) {
  const prefijo = soloLectura ? "gerente" : "encargado";
  const volver = `/${prefijo}/reportes/producto/salidas`;
  const { despacho, cargando, error, recargar } = useDetalleSalida(idDespacho);
  const [accion, setAccion] = useState(null);
  const { enProceso, ejecutar } = useEjecutar();

  const confirmar = (texto) => {
    ejecutar(
      "revision",
      () =>
        accion === "rechazar"
          ? rechazarSalidaProductoTerminado(idDespacho, texto)
          : aprobarSalidaProductoTerminado(idDespacho, texto),
      (r) =>
        accion === "rechazar"
          ? `Salida N° ${r.IdDespacho} rechazada: ${entero(r.CantidadTotal)} devueltos al inventario`
          : `Salida N° ${r.IdDespacho} aprobada`,
      () => {
        setAccion(null);
        window.location.href = volver;
      },
    );
  };

  return (
    <TooltipProvider>
      <div className="contenido-con-sidebar pt-20 md:pt-0 flex min-h-screen flex-col bg-slate-50 font-sans text-slate-900">
        <Header volver={volver} titulo="Revisión de salida" subtitulo={`Producto terminado · Salida N° ${idDespacho}`} />
        <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-6 pb-28 sm:px-6">
          {cargando && (
            <div className="flex flex-col gap-4">
              <Skeleton className="h-48 w-full rounded-2xl" />
              <Skeleton className="h-72 w-full rounded-2xl" />
            </div>
          )}

          {!cargando && error && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">
              {error}
              <Button
                variant="outline"
                onClick={recargar}
                className="h-9 border-red-300 font-bold text-red-600 hover:bg-red-100"
              >
                Reintentar
              </Button>
            </div>
          )}

          {!cargando && !error && despacho && (
            <div className="flex flex-col gap-6">
              <ResumenSalida despacho={despacho} />

              <TarjetaSeccion
                titulo="Detalle de la salida"
                extra={
                  <span className="text-[12.5px] font-semibold text-slate-500">
                    {contar(despacho.NumeroPresentaciones, "presentación", "presentaciones")}
                  </span>
                }
              >
                <TablaFilas
                  columnas={COLUMNAS_ITEMS}
                  filas={despacho.Items}
                  clave={(m) => m.IdMovimientoProductoTerminado}
                  tarjeta={tarjetaItem}
                />
              </TarjetaSeccion>

              {despacho.Pendiente && !soloLectura && (
                <BarraRevision
                  enviando={enProceso === "revision"}
                  onRechazar={() => setAccion("rechazar")}
                  onAprobar={() => setAccion("aprobar")}
                />
              )}
            </div>
          )}
        </main>
      </div>

      <DialogoRevisionSalida
        despacho={accion ? despacho : null}
        accion={accion}
        enviando={enProceso === "revision"}
        onCancelar={() => setAccion(null)}
        onConfirmar={confirmar}
      />
    </TooltipProvider>
  );
}
