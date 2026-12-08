import { TooltipProvider } from "@/components/ui/tooltip";
import Header from "@/components/layout/Header";
import IngresoReporteBobinaPapel from "@/components/Reportes/PapelBobina/Ingreso";
import LoteReporteServilleta from "@/components/Reportes/BobinaServilleta/Lote";
import IngresoReporteRodela from "@/components/Reportes/Rodela/Ingreso";
import { LotesEmpaque } from "@/components/Reportes/Empaque/Lotes";
import RevisionLotes from "@/components/IngresoLote/RevisionLotes";

const MATERIA_PRIMA = "Almacén · Materia Prima";
const EMPAQUE = "Almacén · Empaque";

const DOMINIOS = {
  "bobina-papel": {
    titulo: MATERIA_PRIMA,
    subtitulo: "Ingresos de bobinas de papel",
    componente: IngresoReporteBobinaPapel,
    revision: { clase: "bobina-papel", nombres: ["bobina", "bobinas"] },
  },
  "bobina-servilleta": {
    titulo: MATERIA_PRIMA,
    subtitulo: "Ingresos de bobinas de servilleta",
    componente: LoteReporteServilleta,
    revision: { clase: "bobina-servilleta", nombres: ["bobina", "bobinas"] },
  },
  rodela: {
    titulo: MATERIA_PRIMA,
    subtitulo: "Ingresos de rodelas",
    componente: IngresoReporteRodela,
    revision: { clase: "rodela", nombres: ["rodela", "rodelas"] },
  },
  "empaque-bobina": {
    titulo: MATERIA_PRIMA,
    subtitulo: "Ingresos de empaques en bobina",
    componente: LotesEmpaque,
    props: { claseFija: "bobina" },
    revision: { clase: "empaque-bobina", nombres: ["empaque", "empaques"] },
  },
  "empaque-bolsa": {
    titulo: EMPAQUE,
    subtitulo: "Ingresos de empaques en bolsa",
    componente: LotesEmpaque,
    props: { claseFija: "bolsa" },
  },
  "empaque-jaba": {
    titulo: EMPAQUE,
    subtitulo: "Ingresos de bolsas de jaba",
    componente: LotesEmpaque,
    props: { claseFija: "jaba" },
  },
};

export default function LotesIngreso({ dominio }) {
  const { titulo, subtitulo, componente: Componente, props, revision } = DOMINIOS[dominio];

  return (
    <TooltipProvider>
      <div className="contenido-con-sidebar pt-20 md:pt-0 flex min-h-screen flex-col bg-slate-50 font-sans text-slate-900">
        <Header volver titulo={titulo} subtitulo={subtitulo} />
        <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-6 sm:px-6">
          {revision && <RevisionLotes {...revision} soloLectura />}
          <Componente {...props} />
        </main>
      </div>
    </TooltipProvider>
  );
}
