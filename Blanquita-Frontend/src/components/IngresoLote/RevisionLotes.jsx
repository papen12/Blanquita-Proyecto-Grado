import { useCallback, useEffect, useState } from "react";
import { ClipboardCheck, Eye, Loader2, SearchCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { CasillaConfirmacion } from "@/components/Admin/CasillaConfirmacion";
import { BadgeEstado, ESTADOS_LOTE, contar } from "@/components/Reportes/comunes";
import { MOTIVO_CANCELACION_MIN, MOTIVO_CANCELACION_MAX } from "@/constants/Values";
import { ESTADO_LOTE_PENDIENTE, ESTADO_LOTE_RECHAZADO } from "@/constants/Estados";
import { MotivosAprobacionLote, MotivosRechazoLote } from "@/constants/OperadorConfig";
import { alternarMotivoEnTexto } from "@/utils/handlers";
import { dateFormatter, dateOnlyFormatter } from "@/utils/dates";
import { limpiarObservacion } from "@/utils/validators";
import { listarLotesPorEstado } from "@/services/MateriaPrima/RevisionLote";

const ETIQUETA = "text-xs font-bold uppercase tracking-wide text-slate-600";

export const CLASES_LOTE = {
  "bobina-papel": {
    nombre: "Bobina papel",
    nombres: ["bobina", "bobinas"],
    rutaIngreso: "bobina-papel/ingreso",
  },
  "bobina-servilleta": {
    nombre: "Bobina servilleta",
    nombres: ["bobina", "bobinas"],
    rutaIngreso: "bobina-servilleta/ingreso",
  },
  rodela: {
    nombre: "Rodela",
    nombres: ["rodela", "rodelas"],
    rutaIngreso: "rodela/ingreso",
  },
  "empaque-bobina": {
    nombre: "Empaque en bobina",
    nombres: ["empaque", "empaques"],
    rutaIngreso: "empaque/bobina-ingreso",
  },
};

export const rutaRevisionLote = (prefijo, clase, idLote) => `/${prefijo}/lotes/${clase}/${idLote}`;

const VISTAS = [
  { id: ESTADO_LOTE_PENDIENTE, texto: "Pendientes" },
  { id: ESTADO_LOTE_RECHAZADO, texto: "Rechazados" },
];

const ACCIONES = {
  aprobar: {
    titulo: "Aprobar lote",
    etiqueta: "Detalle de la observación (opcional)",
    placeholder: "Ej. Se revisaron los códigos contra la nota de remisión",
    casilla: "Revisé el lote y es correcto",
    detalle:
      "Las unidades pasarán a En almacén y quedarán disponibles para producción. Esta acción no se puede deshacer.",
    boton: "Aprobar lote",
    claseBoton: "bg-emerald-600 hover:bg-emerald-700",
    obligatorio: false,
    opciones: MotivosAprobacionLote,
  },
  rechazar: {
    titulo: "Rechazar lote",
    etiqueta: "Detalle del rechazo",
    placeholder: "Ej. Se registró como Higiénico y es Toalla",
    casilla: "Confirmo que el lote se registró mal",
    detalle:
      "Las unidades saldrán del inventario y sus códigos quedarán libres para registrarlos de nuevo en un lote correcto. Esta acción no se puede deshacer.",
    boton: "Rechazar lote",
    claseBoton: "bg-red-600 hover:bg-red-700",
    obligatorio: true,
    opciones: MotivosRechazoLote,
  },
};

function useLotes(clase, idEstadoLote) {
  const [lotes, setLotes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  const recargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      setLotes(await listarLotesPorEstado(clase, idEstadoLote));
    } catch (e) {
      setError(e.message);
    } finally {
      setCargando(false);
    }
  }, [clase, idEstadoLote]);

  useEffect(() => {
    recargar();
  }, [recargar]);

  return { lotes, cargando, error, recargar };
}

export function DialogoRevision({ lote, accion, nombres, enviando, onCancelar, onConfirmar }) {
  const [texto, setTexto] = useState("");
  const [confirmado, setConfirmado] = useState(false);
  const config = ACCIONES[accion] ?? ACCIONES.aprobar;
  const abierto = Boolean(lote && accion);

  useEffect(() => {
    if (abierto) {
      setTexto("");
      setConfirmado(false);
    }
  }, [abierto]);

  const largo = texto.trim().length;
  const seleccionados = config.opciones.filter((motivo) => texto.includes(motivo));
  const alternar = (motivo) =>
    setTexto((actual) => {
      const nuevo = alternarMotivoEnTexto(motivo, actual);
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
          {lote && (
            <DialogDescription>
              Lote #{lote.IdLote} · {lote.NombreProveedor} ·{" "}
              {contar(lote.Cantidad, ...nombres)}
            </DialogDescription>
          )}
        </DialogHeader>

        <div className="flex flex-col gap-1.5">
          <Label className={ETIQUETA}>
            {config.obligatorio ? "Motivos frecuentes" : "Observaciones frecuentes"}
          </Label>
          <ToggleGroup
            type="multiple"
            value={seleccionados}
            className="flex flex-wrap justify-start gap-2"
          >
            {config.opciones.map((motivo) => (
              <ToggleGroupItem
                key={motivo}
                value={motivo}
                onClick={() => alternar(motivo)}
                className="h-auto whitespace-normal rounded-full border-2 border-slate-200 bg-white px-3.5 py-2 text-left text-[12.5px] font-bold text-slate-600 hover:border-slate-300 hover:bg-white hover:text-slate-600 aria-pressed:border-slate-900 aria-pressed:bg-slate-900 aria-pressed:text-white aria-pressed:hover:border-slate-900 aria-pressed:hover:bg-slate-900 aria-pressed:hover:text-white"
              >
                {motivo}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="texto-revision-lote" className={ETIQUETA}>
            {config.etiqueta}
          </Label>
          <Textarea
            id="texto-revision-lote"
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

function Dato({ etiqueta, children }) {
  return (
    <span>
      <strong className="text-slate-500">{etiqueta}:</strong> {children}
    </span>
  );
}

function TarjetaLote({ lote, nombres, acciones }) {
  const rechazado = lote.IdEstadoLote === ESTADO_LOTE_RECHAZADO;

  return (
    <article className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-[15px] font-extrabold text-slate-900">Lote #{lote.IdLote}</span>
          <BadgeEstado estado={lote.NombreEstadoLote} estilos={ESTADOS_LOTE} />
          <span className="text-[13px] font-semibold text-slate-500">
            {contar(lote.Cantidad, ...nombres)}
          </span>
        </div>
        {acciones}
      </div>

      <div className="flex flex-wrap gap-x-5 gap-y-1 text-[12.5px] text-slate-600">
        <Dato etiqueta="Recepción">{dateOnlyFormatter(lote.FechaRecepcion)}</Dato>
        <Dato etiqueta="Proveedor">{lote.NombreProveedor}</Dato>
        {lote.RegistradoPor && <Dato etiqueta="Registrado por">{lote.RegistradoPor}</Dato>}
        {rechazado && lote.RevisadoPor && (
          <Dato etiqueta="Rechazado por">
            {lote.RevisadoPor}
            {lote.FechaRevision ? ` · ${dateFormatter(lote.FechaRevision)}` : ""}
          </Dato>
        )}
      </div>

      {rechazado && lote.MotivoRevision && (
        <div className="rounded-lg bg-red-50 px-3 py-2 text-[12.5px] font-semibold text-red-700">
          Motivo: {lote.MotivoRevision}
        </div>
      )}

      <div className="flex flex-wrap gap-1.5">
        {lote.Tipos.map((tipo) => (
          <span
            key={tipo.NombreTipo}
            className="rounded-full bg-white px-2.5 py-1 text-[12px] font-bold text-slate-700 ring-1 ring-slate-200"
          >
            {tipo.NombreTipo} · {tipo.Cantidad}
          </span>
        ))}
      </div>

      {lote.Codigos.length > 0 && (
        <div className="max-h-28 overflow-y-auto rounded-lg bg-white p-2 ring-1 ring-slate-200 [scrollbar-width:thin]">
          <div className="flex flex-wrap gap-1.5">
            {lote.Codigos.map((codigo, i) => (
              <span
                key={`${i}-${codigo}`}
                className="rounded-md bg-slate-50 px-2 py-1 font-mono text-[12px] font-bold text-c3"
              >
                {codigo}
              </span>
            ))}
          </div>
        </div>
      )}
    </article>
  );
}

export default function RevisionLotes({ clase, nombres, soloLectura = false }) {
  const [vista, setVista] = useState(ESTADO_LOTE_PENDIENTE);
  const { lotes, cargando, error, recargar } = useLotes(clase, vista);
  const pendientes = vista === ESTADO_LOTE_PENDIENTE;
  const prefijo = soloLectura ? "gerente" : "encargado";

  return (
    <section className="mb-6 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-c1/15">
            <ClipboardCheck size={20} strokeWidth={2.5} className="text-c3" />
          </div>
          <div className="flex flex-col">
            <span className="text-base font-extrabold text-slate-900">Revisión de lotes</span>
            <span className="text-sm text-slate-500">
              {soloLectura
                ? "Lotes a la espera de la revisión del líder y lotes rechazados."
                : "Revisa cada lote completo antes de aprobarlo o rechazarlo."}
            </span>
          </div>
        </div>
        <div className="flex rounded-lg bg-slate-100 p-1">
          {VISTAS.map(({ id, texto }) => (
            <button
              key={id}
              type="button"
              onClick={() => setVista(id)}
              className={cn(
                "rounded-md px-3.5 py-1.5 text-[13px] font-bold transition-colors",
                vista === id ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700",
              )}
            >
              {texto}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-3 p-5">
        {cargando &&
          [0, 1].map((i) => <Skeleton key={i} className="h-32 w-full rounded-xl" />)}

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

        {!cargando && !error && lotes.length === 0 && (
          <div className="rounded-xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-400">
            {pendientes ? "No hay lotes pendientes de aprobación." : "No hay lotes rechazados."}
          </div>
        )}

        {!cargando &&
          !error &&
          lotes.map((lote) => {
            const revisar = pendientes && !soloLectura;
            const Icono = revisar ? SearchCheck : Eye;
            return (
              <TarjetaLote
                key={lote.IdLote}
                lote={lote}
                nombres={nombres}
                acciones={
                  <a
                    href={rutaRevisionLote(prefijo, clase, lote.IdLote)}
                    className={cn(
                      "inline-flex h-10 items-center gap-1.5 rounded-lg px-4 text-sm font-bold transition-colors",
                      revisar
                        ? "bg-gradient-to-r from-c3 to-c4 text-white hover:opacity-90"
                        : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50",
                    )}
                  >
                    <Icono size={16} strokeWidth={2.5} />
                    {revisar ? "Revisar" : "Ver lote"}
                  </a>
                }
              />
            );
          })}
      </div>
    </section>
  );
}
