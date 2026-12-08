export const ResumenProduccionDiariaRequest = (filtros = {}) => ({
  FechaInicio: filtros.FechaInicio ?? null,
  FechaFin: filtros.FechaFin ?? null,
  IdsProducto: filtros.IdsProducto ?? null,
  IdTurno: filtros.IdTurno || null
});

export const ProduccionPresentacionResponse = (data) => ({
  IdPresentacion: data.IdPresentacion,
  CodigoPresentacion: data.CodigoPresentacion,
  NombrePresentacion: data.NombrePresentacion,
  Entradas: data.Entradas,
  Aumentos: data.Aumentos,
  Descuentos: data.Descuentos,
  Correcciones: data.Correcciones,
  Total: data.Total,
  NumeroRegistros: data.NumeroRegistros
});

export const ProduccionLineaResponse = (data) => ({
  IdProducto: data.IdProducto,
  NombreProducto: data.NombreProducto,
  Unidad: data.Unidad,
  Entradas: data.Entradas,
  Correcciones: data.Correcciones,
  Total: data.Total,
  NumeroRegistros: data.NumeroRegistros,
  DiasConProduccion: data.DiasConProduccion,
  PromedioPorDia: data.PromedioPorDia ?? null,
  Presentaciones: (data.Presentaciones ?? []).map(ProduccionPresentacionResponse)
});

export const ProduccionDiaResponse = (data) => ({
  Fecha: data.Fecha,
  TotalesPorLinea: data.TotalesPorLinea ?? {}
});

export const ResumenProduccionDiariaResponse = (data) => ({
  PeriodoInicio: data.PeriodoInicio,
  PeriodoFin: data.PeriodoFin,
  DiasPeriodo: data.DiasPeriodo,
  DiasConProduccion: data.DiasConProduccion,
  TodasLasLineas: data.TodasLasLineas,
  NombreTurno: data.NombreTurno ?? null,
  Lineas: (data.Lineas ?? []).map(ProduccionLineaResponse),
  ProduccionPorDia: (data.ProduccionPorDia ?? []).map(ProduccionDiaResponse)
});

export const ResumenInventarioRequest = (filtros = {}) => ({
  IdsProducto: filtros.IdsProducto ?? null
});

export const InventarioPresentacionResponse = (data) => ({
  IdPresentacion: data.IdPresentacion,
  CodigoPresentacion: data.CodigoPresentacion,
  NombrePresentacion: data.NombrePresentacion,
  TipoContenedor: data.TipoContenedor,
  CantidadRollosUnidades: data.CantidadRollosUnidades ?? null,
  CantidadPorUnidadTerminada: data.CantidadPorUnidadTerminada ?? null,
  CantidadActual: data.CantidadActual,
  FechaUltimoMovimiento: data.FechaUltimoMovimiento ?? null
});

export const InventarioLineaResponse = (data) => ({
  IdProducto: data.IdProducto,
  NombreProducto: data.NombreProducto,
  Unidad: data.Unidad,
  Total: data.Total,
  Presentaciones: (data.Presentaciones ?? []).map(InventarioPresentacionResponse)
});

export const ResumenInventarioResponse = (data) => ({
  FechaGeneracion: data.FechaGeneracion,
  TodasLasLineas: data.TodasLasLineas,
  Lineas: (data.Lineas ?? []).map(InventarioLineaResponse)
});

export const ResumenSalidasRequest = (filtros = {}) => ({
  FechaInicio: filtros.FechaInicio ?? null,
  FechaFin: filtros.FechaFin ?? null,
  IdsProducto: filtros.IdsProducto ?? null
});

export const SalidaLineaResponse = (data) => ({
  IdProducto: data.IdProducto,
  NombreProducto: data.NombreProducto,
  Unidad: data.Unidad,
  CantidadSalida: data.CantidadSalida,
  NumeroSalidas: data.NumeroSalidas
});

export const SalidaPresentacionResponse = (data) => ({
  IdProducto: data.IdProducto,
  NombreProducto: data.NombreProducto,
  Unidad: data.Unidad,
  IdPresentacion: data.IdPresentacion,
  CodigoPresentacion: data.CodigoPresentacion,
  NombrePresentacion: data.NombrePresentacion,
  CantidadSalida: data.CantidadSalida,
  NumeroSalidas: data.NumeroSalidas,
  CantidadActual: data.CantidadActual
});

export const MovimientoSalidaResponse = (data) => ({
  IdMovimientoProductoTerminado: data.IdMovimientoProductoTerminado,
  FechaMovimiento: data.FechaMovimiento,
  IdProducto: data.IdProducto,
  NombreProducto: data.NombreProducto,
  IdPresentacion: data.IdPresentacion,
  CodigoPresentacion: data.CodigoPresentacion,
  NombrePresentacion: data.NombrePresentacion,
  Unidad: data.Unidad,
  Cantidad: data.Cantidad,
  Observacion: data.Observacion ?? null,
  Ci: data.Ci,
  PrimerNombre: data.PrimerNombre,
  ApellidoPaterno: data.ApellidoPaterno,
  NombreRol: data.NombreRol,
  Rechazada: Boolean(data.Rechazada),
  FechaRechazo: data.FechaRechazo ?? null,
  MotivoRechazo: data.MotivoRechazo ?? null,
  RechazadoPor: data.RechazadoPor ?? null
});

export const DespachoSalidaResponse = (data) => ({
  IdDespacho: data.IdDespacho,
  FechaMovimiento: data.FechaMovimiento,
  Observacion: data.Observacion ?? null,
  Ci: data.Ci,
  PrimerNombre: data.PrimerNombre,
  ApellidoPaterno: data.ApellidoPaterno,
  NombreRol: data.NombreRol,
  NumeroPresentaciones: data.NumeroPresentaciones,
  CantidadTotal: data.CantidadTotal,
  Rechazada: Boolean(data.Rechazada),
  FechaRechazo: data.FechaRechazo ?? null,
  MotivoRechazo: data.MotivoRechazo ?? null,
  RechazadoPor: data.RechazadoPor ?? null,
  IdEstadoSalida: data.IdEstadoSalida,
  NombreEstadoSalida: data.NombreEstadoSalida,
  RevisadoPor: data.RevisadoPor ?? null,
  FechaRevision: data.FechaRevision ?? null,
  ObservacionRevision: data.ObservacionRevision ?? null,
  Pendiente: Boolean(data.Pendiente),
  Items: (data.Items ?? []).map(MovimientoSalidaResponse)
});

export const ResumenSalidasResponse = (data) => ({
  PeriodoInicio: data.PeriodoInicio,
  PeriodoFin: data.PeriodoFin,
  TodasLasLineas: data.TodasLasLineas,
  NombresLineas: data.NombresLineas ?? [],
  NumeroSalidas: data.NumeroSalidas,
  NumeroRechazadas: data.NumeroRechazadas ?? 0,
  NumeroPendientes: data.NumeroPendientes ?? 0,
  Lineas: (data.Lineas ?? []).map(SalidaLineaResponse),
  Presentaciones: (data.Presentaciones ?? []).map(SalidaPresentacionResponse),
  Movimientos: (data.Movimientos ?? []).map(MovimientoSalidaResponse),
  Despachos: (data.Despachos ?? []).map(DespachoSalidaResponse)
});
