import { useCallback, useEffect, useMemo, useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { TooltipProvider } from "@/components/ui/tooltip";
import Header from "@/components/layout/Header";
import { TablaFilas, TarjetaSeccion } from "@/components/Reportes/Producto/comunes";
import { BadgeEstado, DERECHA, ESTADOS_LOTE, contar } from "@/components/Reportes/comunes";
import { CLASES_LOTE, DialogoRevision } from "@/components/IngresoLote/RevisionLotes";
import { ESTADO_LOTE_PENDIENTE, ESTADO_LOTE_RECHAZADO } from "@/constants/Estados";
import { useEjecutar } from "@/hooks/useEjecutar";
import { dateFormatter, dateOnlyFormatter } from "@/utils/dates";
import { formatearNumero } from "@/utils/numeros";
import {
  aprobarLote,
  rechazarLote,
  verDetalleLote,
} from "@/services/MateriaPrima/RevisionLote";

const kilos = (valor) => formatearNumero(valor, { vacio: "-" });

const COLUMNA_CODIGO = {
  titulo: "Código",
  clase: "font-mono font-bold text-c3",
  valor: (u) => u.Codigo,
};
const COLUMNA_TIPO = { titulo: "Tipo", clase: "font-semibold text-slate-900", valor: (u) => u.NombreTipo };
const COLUMNA_ESTADO = { titulo: "Estado", valor: (u) => <BadgeEstado estado={u.TipoEstado} /> };
const columnaPeso = (titulo) => ({ titulo, ...DERECHA, valor: (u) => kilos(u.PesoBrutoKg) });
const COLUMNA_GRAMAJE = { titulo: "Gramaje (g/m²)", ...DERECHA, valor: (u) => kilos(u.Gramaje) };

const COLUMNAS = {
  "bobina-papel": [
    COLUMNA_CODIGO,
    COLUMNA_TIPO,
    columnaPeso("Peso bruto (kg)"),
    { titulo: "Peso neto (kg)", ...DERECHA, valor: (u) => kilos(u.PesoNetoKg) },
    COLUMNA_GRAMAJE,
    COLUMNA_ESTADO,
  ],
  "bobina-servilleta": [
    { titulo: "Bobina", clase: "font-bold text-slate-900", valor: (u) => `#${u.Numero}` },
    COLUMNA_CODIGO,
    COLUMNA_TIPO,
    { titulo: "Formato", valor: (u) => u.Formato },
    columnaPeso("Peso bruto (kg)"),
    COLUMNA_GRAMAJE,
    COLUMNA_ESTADO,
  ],
  rodela: [COLUMNA_CODIGO, COLUMNA_TIPO, COLUMNA_ESTADO],
  "empaque-bobina": [COLUMNA_CODIGO, COLUMNA_TIPO, columnaPeso("Peso (kg)"), COLUMNA_ESTADO],
};

const CON_PESO = new Set(["bobina-papel", "bobina-servilleta", "empaque-bobina"]);

function detalleTarjeta(clase, u) {
  const partes = [u.NombreTipo];
  if (u.Formato) partes.push(u.Formato);
  if (CON_PESO.has(clase)) partes.push(`${kilos(u.PesoBrutoKg)} kg`);
  if (u.PesoNetoKg != null) partes.push(`neto ${kilos(u.PesoNetoKg)} kg`);
  if (u.Gramaje != null) partes.push(`${kilos(u.Gramaje)} g/m²`);
  return partes.join(" · ");
}

function useDetalleLote(clase, idLote) {
  const [lote, setLote] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  const recargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      setLote(await verDetalleLote(clase, idLote));
    } catch (e) {
      setError(e.message);
    } finally {
      setCargando(false);
    }
  }, [clase, idLote]);

  useEffect(() => {
    recargar();
  }, [recargar]);

  return { lote, cargando, error, recargar };
}

function Dato({ etiqueta, valor }) {
  return (
    <div className="rounded-lg bg-slate-50 px-3 py-2.5">
      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{etiqueta}</div>
      <div className="text-sm font-bold text-slate-900">{valor}</div>
    </div>
  );
}

function ResumenLote({ lote, config, clase }) {
  const pesoTotal = CON_PESO.has(clase)
    ? lote.Unidades.reduce((total, u) => total + Number(u.PesoBrutoKg ?? 0), 0)
    : null;
  const revisado = lote.IdEstadoLote !== ESTADO_LOTE_PENDIENTE;
  const rechazado = lote.IdEstadoLote === ESTADO_LOTE_RECHAZADO;

  return (
    <TarjetaSeccion
      titulo={`Lote #${lote.IdLote} · ${config.nombre}`}
      extra={<BadgeEstado estado={lote.NombreEstadoLote} estilos={ESTADOS_LOTE} />}
    >
      <div className="flex flex-col gap-4 p-5">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <Dato etiqueta="Proveedor" valor={lote.NombreProveedor} />
          <Dato etiqueta="Recepción" valor={dateOnlyFormatter(lote.FechaRecepcion)} />
          <Dato etiqueta="Registrado por" valor={lote.RegistradoPor ?? "-"} />
          <Dato
            etiqueta="Cantidad"
            valor={`${contar(lote.Cantidad, ...config.nombres)}${
              pesoTotal != null ? ` · ${kilos(pesoTotal)} kg` : ""
            }`}
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {lote.Tipos.map((tipo) => (
            <span
              key={tipo.NombreTipo}
              className="rounded-full bg-slate-50 px-2.5 py-1 text-[12px] font-bold text-slate-700 ring-1 ring-slate-200"
            >
              {tipo.NombreTipo} · {tipo.Cantidad}
            </span>
          ))}
        </div>

        {revisado && (lote.RevisadoPor || lote.MotivoRevision) && (
          <div
            className={
              rechazado
                ? "rounded-xl bg-red-50 px-4 py-3 text-[13px] text-red-700"
                : "rounded-xl bg-emerald-50 px-4 py-3 text-[13px] text-emerald-800"
            }
          >
            {lote.RevisadoPor && (
              <div className="font-bold">
                {rechazado ? "Rechazado" : "Aprobado"} por {lote.RevisadoPor}
                {lote.FechaRevision ? ` · ${dateFormatter(lote.FechaRevision)}` : ""}
              </div>
            )}
            {lote.MotivoRevision && (
              <div>
                {rechazado ? "Motivo" : "Observación"}: {lote.MotivoRevision}
              </div>
            )}
          </div>
        )}
      </div>
    </TarjetaSeccion>
  );
}

function BarraRevision({ enviando, onRechazar, onAprobar }) {
  return (
    <div className="sticky bottom-20 z-10 mt-6 rounded-2xl bg-slate-900 px-5 py-4 shadow-lg md:bottom-4 sm:px-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm font-semibold text-white/80">
          Compara los códigos con la nota de remisión antes de decidir.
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

export default function RevisarLote({ clase, idLote, soloLectura = false }) {
  const config = CLASES_LOTE[clase];
  const prefijo = soloLectura ? "gerente" : "encargado";
  const volver = `/${prefijo}/${config.rutaIngreso}#lotes`;
  const { lote, cargando, error, recargar } = useDetalleLote(clase, idLote);
  const [accion, setAccion] = useState(null);
  const { enProceso, ejecutar } = useEjecutar();

  const unidades = useMemo(() => {
    if (!lote) return [];
    const numeros = new Map();
    return lote.Unidades.map((u, i) => {
      if (u.Grupo != null && !numeros.has(u.Grupo)) numeros.set(u.Grupo, numeros.size + 1);
      return { ...u, Numero: u.Grupo != null ? numeros.get(u.Grupo) : null, Clave: `${i}-${u.Codigo}` };
    });
  }, [lote]);

  const confirmar = (texto) => {
    ejecutar(
      "revision",
      () =>
        accion === "rechazar"
          ? rechazarLote(clase, idLote, texto)
          : aprobarLote(clase, idLote, texto),
      (r) => `Lote #${r.IdLote} ${r.NombreEstadoLote.toLowerCase()}`,
      () => {
        setAccion(null);
        window.location.href = volver;
      },
    );
  };

  const pendiente = lote?.IdEstadoLote === ESTADO_LOTE_PENDIENTE;

  return (
    <TooltipProvider>
      <div className="contenido-con-sidebar pt-20 md:pt-0 flex min-h-screen flex-col bg-slate-50 font-sans text-slate-900">
        <Header
          volver={volver}
          titulo="Revisión de lote"
          subtitulo={`${config.nombre} · Lote #${idLote}`}
        />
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

          {!cargando && !error && lote && (
            <div className="flex flex-col gap-6">
              <ResumenLote lote={lote} config={config} clase={clase} />

              <TarjetaSeccion
                titulo="Detalle del lote"
                extra={
                  <span className="text-[12.5px] font-semibold text-slate-500">
                    {contar(unidades.length, "código", "códigos")}
                  </span>
                }
              >
                <TablaFilas
                  columnas={COLUMNAS[clase]}
                  filas={unidades}
                  clave={(u) => u.Clave}
                  tarjeta={(u) => (
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                      <div className="flex min-w-0 flex-col gap-0.5">
                        <span className="truncate font-mono text-[15px] font-extrabold text-c3">
                          {u.Numero ? `#${u.Numero} · ` : ""}
                          {u.Codigo}
                        </span>
                        <span className="text-[12.5px] text-slate-500">{detalleTarjeta(clase, u)}</span>
                      </div>
                      <BadgeEstado estado={u.TipoEstado} className="shrink-0" />
                    </div>
                  )}
                />
              </TarjetaSeccion>

              {pendiente && !soloLectura && (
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

      <DialogoRevision
        lote={accion ? lote : null}
        accion={accion}
        nombres={config.nombres}
        enviando={enProceso === "revision"}
        onCancelar={() => setAccion(null)}
        onConfirmar={confirmar}
      />
    </TooltipProvider>
  );
}
