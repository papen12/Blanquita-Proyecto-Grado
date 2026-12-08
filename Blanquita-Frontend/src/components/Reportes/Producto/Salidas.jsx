import { useEffect, useState } from "react";
import { startOfMonth, startOfWeek } from "date-fns";
import { ClipboardCheck, Eye, FileText, FileSpreadsheet, Loader2, SearchCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { TooltipProvider } from "@/components/ui/tooltip";
import DoubleDatePicker from "@/components/layout/dates/DoubleDatePicker";
import Header from "@/components/layout/Header";
import { PaginaReporte } from "@/components/Reportes/PaginaReporte";
import {
  TarjetaFiltros,
  CampoFiltro,
  FiltroTipos,
  BadgeEstado,
  DERECHA,
  contar,
} from "@/components/Reportes/comunes";
import {
  TarjetaSeccion,
  EsqueletoCarga,
  ErrorCarga,
  TablaFilas,
  TarjetaFila,
} from "@/components/Reportes/Producto/comunes";
import { LINEA_PRODUCTO } from "@/components/Reportes/Producto/filtros";
import { useReporte } from "@/hooks/useReporte";
import { useDescarga } from "@/hooks/useDescarga";
import { useDiasDestacados } from "@/hooks/useDiasDestacados";
import { PILDORA_FILTRO } from "@/constants/Acentos";
import { aFechaISO, dateFormatter } from "@/utils/dates";
import { formatearNumero } from "@/utils/numeros";
import { EsEncargado, rutaDeRol } from "@/utils/validators";
import {
  verResumenSalidas,
  listarSalidasPendientes,
  descargarReporteSalidas,
  descargarExcelSalidas,
  descargarReporteDespacho,
  descargarExcelDespacho,
} from "@/services/Inventario/Reportes";

const ATAJOS = [
  { valor: "hoy", texto: "Hoy", rango: (hoy) => ({ from: hoy, to: hoy }) },
  {
    valor: "semana",
    texto: "Esta semana",
    rango: (hoy) => ({ from: startOfWeek(hoy, { weekStartsOn: 1 }), to: hoy }),
  },
  { valor: "mes", texto: "Este mes", rango: (hoy) => ({ from: startOfMonth(hoy), to: hoy }) },
];

const mismoRango = (rango, otro) =>
  aFechaISO(rango?.from) === aFechaISO(otro.from) && aFechaISO(rango?.to) === aFechaISO(otro.to);

const consultarResumen = (parametros) =>
  parametros.FechaInicio && parametros.FechaFin
    ? verResumenSalidas(parametros)
    : Promise.resolve(null);

export const entero = (valor) => formatearNumero(valor, { decimales: 0 });

export const ESTADOS_SALIDA = {
  Pendiente: "border-amber-300 bg-amber-50 text-amber-700",
  Aprobada: "border-emerald-300 bg-emerald-50 text-emerald-700",
  Rechazada: "border-red-300 bg-red-50 text-red-600",
};


export const textoUsuario = (m) => `${m.PrimerNombre} ${m.ApellidoPaterno}`;

const COLUMNAS_LINEAS = [
  { titulo: "Línea", clase: "font-bold text-slate-900", valor: (l) => l.NombreProducto },
  { titulo: "Unidad", valor: (l) => l.Unidad },
  { titulo: "Cantidad salida", ...DERECHA, valor: (l) => entero(l.CantidadSalida) },
  { titulo: "Salidas", ...DERECHA, valor: (l) => l.NumeroSalidas },
];

const COLUMNAS_PRESENTACIONES = [
  { titulo: "Código", clase: "font-mono font-bold text-c3", valor: (p) => p.CodigoPresentacion },
  { titulo: "Producto", clase: "font-bold text-slate-900", valor: (p) => p.NombrePresentacion },
  { titulo: "Cantidad salida", ...DERECHA, valor: (p) => entero(p.CantidadSalida) },
  { titulo: "Salidas", ...DERECHA, valor: (p) => p.NumeroSalidas },
  { titulo: "Stock actual", ...DERECHA, valor: (p) => entero(p.CantidadActual) },
];

const claseCantidad = (m) =>
  m.Rechazada ? "font-bold text-slate-400 line-through" : "font-bold text-emerald-700";

export const COLUMNAS_ITEMS = [
  { titulo: "Código", clase: "font-mono font-bold text-c3", valor: (m) => m.CodigoPresentacion },
  { titulo: "Producto", clase: "font-bold text-slate-900", valor: (m) => m.NombrePresentacion },
  { titulo: "Unidad", valor: (m) => m.Unidad },
  {
    titulo: "Cantidad",
    ...DERECHA,
    valor: (m) => <span className={claseCantidad(m)}>{entero(m.Cantidad)}</span>,
  },
];

function tarjetaLinea(l) {
  return (
    <TarjetaFila nombre={l.NombreProducto} detalle={contar(l.NumeroSalidas, "salida", "salidas")}>
      <strong className="text-emerald-700">{entero(l.CantidadSalida)}</strong>{" "}
      <span className="text-slate-500">{l.Unidad}</span>
    </TarjetaFila>
  );
}

function tarjetaPresentacion(p) {
  return (
    <TarjetaFila
      nombre={`${p.CodigoPresentacion} · ${p.NombrePresentacion}`}
      detalle={`${contar(p.NumeroSalidas, "salida", "salidas")} · stock actual ${entero(p.CantidadActual)}`}
    >
      <strong className="text-emerald-700">{entero(p.CantidadSalida)}</strong>
    </TarjetaFila>
  );
}

export function tarjetaItem(m) {
  return (
    <TarjetaFila nombre={`${m.CodigoPresentacion} · ${m.NombrePresentacion}`} detalle={m.Unidad}>
      <strong className={claseCantidad(m)}>{entero(m.Cantidad)}</strong>
    </TarjetaFila>
  );
}

export function BotonArchivo({ texto, icono: Icono, disponible, descargar, exito }) {
  const { descargando, iniciar } = useDescarga(descargar, exito);

  return (
    <Button
      onClick={iniciar}
      disabled={!disponible || descargando}
      className="h-9 gap-1.5 bg-gradient-to-r from-c3 to-c4 font-bold text-white hover:opacity-90"
    >
      {descargando ? (
        <Loader2 size={15} className="animate-spin" />
      ) : (
        <Icono size={15} strokeWidth={2.5} />
      )}
      {texto}
    </Button>
  );
}

export const rutaRevisionSalida = (idRol, idDespacho) =>
  rutaDeRol(idRol, `reportes/producto/salida/${idDespacho}`);

export function DetalleEstado({ despacho }) {
  if (despacho.Rechazada) {
    return (
      <div className="border-b border-red-100 bg-red-50 px-5 py-3 text-[12.5px] text-red-700">
        <strong>Rechazada</strong>
        {despacho.FechaRechazo ? ` el ${dateFormatter(despacho.FechaRechazo)}` : ""}
        {despacho.RechazadoPor ? ` por ${despacho.RechazadoPor}` : ""}
        {despacho.MotivoRechazo ? `. Motivo: ${despacho.MotivoRechazo}` : ""}
      </div>
    );
  }
  if (despacho.Pendiente) {
    return (
      <div className="border-b border-amber-100 bg-amber-50 px-5 py-3 text-[12.5px] text-amber-800">
        <strong>Pendiente de aprobación.</strong> Compara las cantidades con la nota de despacho o
        la carga y apruébala, o recházala si estaba mal registrada.
      </div>
    );
  }
  if (!despacho.RevisadoPor) return null;
  return (
    <div className="border-b border-emerald-100 bg-emerald-50 px-5 py-3 text-[12.5px] text-emerald-800">
      <strong>Aprobada</strong>
      {despacho.FechaRevision ? ` el ${dateFormatter(despacho.FechaRevision)}` : ""} por{" "}
      {despacho.RevisadoPor}
      {despacho.ObservacionRevision ? `. Observación: ${despacho.ObservacionRevision}` : ""}
    </div>
  );
}

function TarjetaDespacho({ despacho, idRol }) {
  const revisar = EsEncargado(idRol) && despacho.Pendiente;
  const Icono = revisar ? SearchCheck : Eye;

  return (
    <TarjetaSeccion
      titulo={
        <span className="flex flex-wrap items-center gap-2">
          Salida N° {despacho.IdDespacho}
          <BadgeEstado estado={despacho.NombreEstadoSalida} estilos={ESTADOS_SALIDA} />
        </span>
      }
      className={cn(despacho.Rechazada && "opacity-80")}
      extra={
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={rutaRevisionSalida(idRol, despacho.IdDespacho)}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-lg px-4 text-sm font-bold transition-colors",
              revisar
                ? "bg-gradient-to-r from-c3 to-c4 text-white hover:opacity-90"
                : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50",
            )}
          >
            <Icono size={15} strokeWidth={2.5} />
            {revisar ? "Revisar" : "Ver salida"}
          </a>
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
      <div className="flex flex-wrap gap-x-6 gap-y-1 border-b border-slate-100 px-5 py-3 text-[12.5px] text-slate-600">
        <span>
          <strong className="text-slate-500">Fecha:</strong> {dateFormatter(despacho.FechaMovimiento)}
        </span>
        <span>
          <strong className="text-slate-500">Registrado por:</strong> {textoUsuario(despacho)} · CI{" "}
          {despacho.Ci} · {despacho.NombreRol}
        </span>
        <span>
          <strong className="text-slate-500">Observación:</strong> {despacho.Observacion ?? "-"}
        </span>
        <span>
          <strong className="text-slate-500">Total:</strong>{" "}
          <strong className={despacho.Rechazada ? "text-slate-400 line-through" : "text-emerald-700"}>
            {entero(despacho.CantidadTotal)}
          </strong>{" "}
          en {contar(despacho.NumeroPresentaciones, "presentación", "presentaciones")}
        </span>
      </div>
      <DetalleEstado despacho={despacho} />
      <TablaFilas
        columnas={COLUMNAS_ITEMS}
        filas={despacho.Items}
        clave={(m) => m.IdMovimientoProductoTerminado}
        tarjeta={tarjetaItem}
      />
    </TarjetaSeccion>
  );
}

function useSalidasPendientes() {
  const [despachos, setDespachos] = useState([]);
  const [error, setError] = useState(null);

  const recargar = async () => {
    setError(null);
    try {
      setDespachos(await listarSalidasPendientes());
    } catch (e) {
      setError(e.message);
    }
  };

  useEffect(() => {
    recargar();
  }, []);

  return { despachos, error, recargar };
}

function SeccionPendientes({ pendientes, idRol }) {
  const { despachos, error, recargar } = pendientes;

  if (error) {
    return (
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">
        {error}
        <Button
          variant="outline"
          onClick={recargar}
          className="h-9 border-red-300 font-bold text-red-600 hover:bg-red-100"
        >
          Reintentar
        </Button>
      </div>
    );
  }

  if (despachos.length === 0) return null;

  return (
    <section id="pendientes" className="mb-6 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 px-1">
        <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
          <ClipboardCheck size={18} strokeWidth={2.5} className="text-amber-600" />
          Salidas pendientes de aprobación
        </h2>
        <span className="text-[12.5px] font-semibold text-amber-700">
          {contar(despachos.length, "salida pendiente", "salidas pendientes")}
        </span>
      </div>
      {despachos.map((despacho) => (
        <TarjetaDespacho key={despacho.IdDespacho} despacho={despacho} idRol={idRol} />
      ))}
    </section>
  );
}

function ResultadosSalidas({ reporte, idRol }) {
  const { catalogo: resumen, cargando, error, recargar } = reporte;

  if (cargando || error) {
    return (
      <TarjetaSeccion titulo="Resumen por línea" className="mt-6">
        {cargando ? <EsqueletoCarga /> : <ErrorCarga error={error} recargar={recargar} />}
      </TarjetaSeccion>
    );
  }

  if (!resumen) {
    return (
      <TarjetaSeccion titulo="Resumen por línea" className="mt-6">
        <div className="p-10 text-center text-sm text-slate-400">
          Elegí una fecha de inicio y una de fin para ver las salidas.
        </div>
      </TarjetaSeccion>
    );
  }

  if (resumen.Movimientos.length === 0) {
    return (
      <TarjetaSeccion titulo="Resumen por línea" className="mt-6">
        <div className="p-10 text-center text-sm text-slate-400">
          No se registraron salidas en el período y las líneas elegidas.
        </div>
      </TarjetaSeccion>
    );
  }

  return (
    <div className="mt-6 flex flex-col gap-4">
      <TarjetaSeccion titulo="Resumen por línea">
        <TablaFilas
          columnas={COLUMNAS_LINEAS}
          filas={resumen.Lineas}
          clave={(l) => l.IdProducto}
          tarjeta={tarjetaLinea}
        />
      </TarjetaSeccion>

      <TarjetaSeccion titulo="Resumen por presentación">
        <TablaFilas
          columnas={COLUMNAS_PRESENTACIONES}
          filas={resumen.Presentaciones}
          clave={(p) => p.IdPresentacion}
          tarjeta={tarjetaPresentacion}
        />
      </TarjetaSeccion>

      <div className="flex flex-wrap items-center justify-between gap-3 px-1 pt-2">
        <h2 className="text-base font-extrabold text-slate-900">Salidas registradas</h2>
        <span className="text-[12.5px] font-semibold text-slate-500">
          {contar(resumen.NumeroSalidas, "salida", "salidas")}
          {resumen.NumeroPendientes > 0 && ` · ${resumen.NumeroPendientes} pendientes de aprobación`}
          {resumen.NumeroRechazadas > 0 &&
            ` · ${contar(resumen.NumeroRechazadas, "rechazada", "rechazadas")}, no suman en los totales`}
        </span>
      </div>

      {resumen.Despachos.map((despacho) => (
        <TarjetaDespacho key={despacho.IdDespacho} despacho={despacho} idRol={idRol} />
      ))}
    </div>
  );
}

function PaginaProducto({ usuario, subtitulo, contador, children }) {
  return (
    <TooltipProvider>
      <div className="contenido-con-sidebar pt-20 md:pt-0 flex min-h-screen flex-col bg-slate-50 font-sans text-slate-900">
        <Header
          volver={rutaDeRol(usuario?.IdRol, "producto/movimientos")}
          titulo="Producto terminado"
          subtitulo={subtitulo}
          contador={contador}
        />
        <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-6 sm:px-6">{children}</main>
      </div>
    </TooltipProvider>
  );
}

export default function SalidasReporteProducto({ usuario, origen = "reportes", contenedor }) {
  const reporte = useReporte(consultarResumen, {
    Rango: ATAJOS[0].rango(new Date()),
    [LINEA_PRODUCTO.campo]: [],
  });
  const { filtros, catalogo: resumen } = reporte;
  const { Rango } = filtros;
  const lineas = filtros[LINEA_PRODUCTO.campo];
  const destacados = useDiasDestacados(
    (FechaInicio, FechaFin) =>
      verResumenSalidas({ FechaInicio, FechaFin }).then((r) => r.Despachos),
    (despacho) => ({
      fecha: despacho.FechaMovimiento,
      texto: `Salida N° ${despacho.IdDespacho} · ${entero(despacho.CantidadTotal)} · ${despacho.NombreEstadoSalida.toLowerCase()}`,
    }),
  );

  const pendientes = useSalidasPendientes();
  const idRol = usuario?.IdRol;

  const rangoCompleto = Boolean(Rango?.from && Rango?.to);
  const haySalidas = rangoCompleto && Boolean(resumen?.Movimientos.length);
  const hoy = new Date();
  const atajoActivo = ATAJOS.find((atajo) => mismoRango(Rango, atajo.rango(hoy)))?.valor;

  const parametros = () => ({
    FechaInicio: aFechaISO(Rango.from),
    FechaFin: aFechaISO(Rango.to),
    IdsProducto: lineas.length ? lineas : null,
  });

  const contador = resumen
    ? { valor: resumen.NumeroSalidas, singular: "salida", plural: "salidas" }
    : null;

  const Contenedor = contenedor ?? (origen === "producto" ? PaginaProducto : PaginaReporte);

  return (
    <Contenedor
      usuario={usuario}
      titulo="Reportes · Productos"
      subtitulo="Salidas de inventario"
      contador={contador}
    >
      <SeccionPendientes pendientes={pendientes} idRol={idRol} />

      <TarjetaFiltros
        reporte={{ ...reporte, hayFiltros: atajoActivo !== "hoy" || lineas.length > 0 }}
        informe={
          <div className="flex flex-wrap items-center gap-2">
            <BotonArchivo
              texto="PDF"
              icono={FileText}
              disponible={haySalidas}
              exito="Reporte de salidas descargado"
              descargar={() => descargarReporteSalidas(parametros())}
            />
            <BotonArchivo
              texto="Excel"
              icono={FileSpreadsheet}
              disponible={haySalidas}
              exito="Excel de salidas descargado"
              descargar={() => descargarExcelSalidas(parametros())}
            />
          </div>
        }
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <DoubleDatePicker
            id="rango-salidas-producto"
            label="Fecha de salida"
            value={Rango}
            onChange={(valor) => reporte.cambiar("Rango", valor)}
            diasDestacados={destacados.dias}
            onRangoVisibleChange={destacados.cargar}
          />
          <CampoFiltro etiqueta="Atajos">
            <ToggleGroup
              value={atajoActivo ? [atajoActivo] : []}
              className="flex flex-wrap justify-start gap-2"
            >
              {ATAJOS.map((atajo) => (
                <ToggleGroupItem
                  key={atajo.valor}
                  value={atajo.valor}
                  onClick={() => reporte.cambiar("Rango", atajo.rango(new Date()))}
                  className={PILDORA_FILTRO}
                >
                  {atajo.texto}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </CampoFiltro>
        </div>

        <FiltroTipos reporte={reporte} tipo={LINEA_PRODUCTO} />
      </TarjetaFiltros>

      <ResultadosSalidas reporte={reporte} idRol={idRol} />
    </Contenedor>
  );
}
