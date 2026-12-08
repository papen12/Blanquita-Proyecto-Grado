import {
  AprobarLoteRequest,
  DetalleLoteRevisionResponse,
  LoteRevisionResponse,
  RechazarLoteRequest,
  ResultadoRevisionLoteResponse
} from "@/models/MateriaPrima/RevisionLote";
import { pedirJson } from "@/utils/api";

const BASE_URL = "/api/lotes";

export async function listarLotesPorEstado(clase, idEstadoLote) {
  const data = await pedirJson(`${BASE_URL}/${clase}?IdEstadoLote=${idEstadoLote}`);
  return data.map(LoteRevisionResponse);
}

export async function verDetalleLote(clase, idLote) {
  const data = await pedirJson(`${BASE_URL}/${clase}/${idLote}`);
  return DetalleLoteRevisionResponse(data);
}

export async function aprobarLote(clase, idLote, observacion) {
  const data = await pedirJson(`${BASE_URL}/${clase}/${idLote}/aprobar`, {
    method: "POST",
    body: AprobarLoteRequest(observacion)
  });
  return ResultadoRevisionLoteResponse(data);
}

export async function rechazarLote(clase, idLote, motivo) {
  const data = await pedirJson(`${BASE_URL}/${clase}/${idLote}/rechazar`, {
    method: "POST",
    body: RechazarLoteRequest(motivo)
  });
  return ResultadoRevisionLoteResponse(data);
}
