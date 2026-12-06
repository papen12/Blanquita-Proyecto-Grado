export const AprobarLoteRequest = (observacion) => ({
  Observacion: observacion?.trim() ? observacion.trim() : null
});

export const RechazarLoteRequest = (motivo) => ({
  Motivo: motivo.trim()
});

export const TipoLoteRevisionResponse = (data) => ({
  NombreTipo: data.NombreTipo,
  Cantidad: data.Cantidad
});

export const LoteRevisionResponse = (data) => ({
  IdLote: data.IdLote,
  FechaRecepcion: data.FechaRecepcion,
  NombreProveedor: data.NombreProveedor,
  RegistradoPor: data.RegistradoPor ?? null,
  IdEstadoLote: data.IdEstadoLote,
  NombreEstadoLote: data.NombreEstadoLote,
  RevisadoPor: data.RevisadoPor ?? null,
  FechaRevision: data.FechaRevision ?? null,
  MotivoRevision: data.MotivoRevision ?? null,
  Cantidad: data.Cantidad,
  Tipos: (data.Tipos ?? []).map(TipoLoteRevisionResponse),
  Codigos: data.Codigos ?? []
});

export const UnidadLoteRevisionResponse = (data) => ({
  Grupo: data.Grupo ?? null,
  Codigo: data.Codigo,
  NombreTipo: data.NombreTipo,
  Formato: data.Formato ?? null,
  PesoBrutoKg: data.PesoBrutoKg ?? null,
  PesoNetoKg: data.PesoNetoKg ?? null,
  Gramaje: data.Gramaje ?? null,
  TipoEstado: data.TipoEstado
});

export const DetalleLoteRevisionResponse = (data) => ({
  ...LoteRevisionResponse(data),
  Unidades: (data.Unidades ?? []).map(UnidadLoteRevisionResponse)
});

export const ResultadoRevisionLoteResponse = (data) => ({
  IdLote: data.IdLote,
  IdEstadoLote: data.IdEstadoLote,
  NombreEstadoLote: data.NombreEstadoLote,
  Cantidad: data.Cantidad,
  FechaRevision: data.FechaRevision,
  MotivoRevision: data.MotivoRevision ?? null
});
