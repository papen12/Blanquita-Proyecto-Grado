export const IngresoProductoTerminadoItem = ({
  IdPresentacion,
  Cantidad,
  Observacion = null,
}) => ({
  IdPresentacion,
  Cantidad,
  Observacion,
});

export const IngresoProductoTerminadoRequest = ({ Presentaciones = [] }) => ({
  Presentaciones: Presentaciones.map((item) => IngresoProductoTerminadoItem(item)),
});

export const IngresoProductoTerminadoResponse = ({
  IdPresentacion,
  CodigoPresentacion,
  NombreProducto,
  CantidadIngresada,
  CantidadActual,
}) => ({
  IdPresentacion,
  CodigoPresentacion,
  NombreProducto,
  CantidadIngresada,
  CantidadActual,
});

export const IngresoProductoTerminadoResponseList = (jsonList) =>
  (jsonList ?? []).map((item) => IngresoProductoTerminadoResponse(item));

export const SalidaProductoTerminadoItem = ({ IdPresentacion, Cantidad }) => ({
  IdPresentacion,
  Cantidad,
});

export const SalidaProductoTerminadoRequest = ({ Observacion, Presentaciones = [] }) => ({
  Observacion,
  Presentaciones: Presentaciones.map((item) => SalidaProductoTerminadoItem(item)),
});

export const SalidaProductoTerminadoItemResponse = ({
  IdMovimientoProductoTerminado,
  IdPresentacion,
  CodigoPresentacion,
  NombreProducto,
  CantidadSalida,
  CantidadActual,
}) => ({
  IdMovimientoProductoTerminado,
  IdPresentacion,
  CodigoPresentacion,
  NombreProducto,
  CantidadSalida,
  CantidadActual,
});

export const SalidaProductoTerminadoResponse = ({
  IdDespacho,
  FechaMovimiento,
  Observacion,
  CantidadTotal,
  Presentaciones,
}) => ({
  IdDespacho,
  FechaMovimiento,
  Observacion,
  CantidadTotal,
  Presentaciones: (Presentaciones ?? []).map((item) => SalidaProductoTerminadoItemResponse(item)),
});

export const RechazarSalidaProductoTerminadoRequest = (motivo) => ({
  Motivo: motivo.trim(),
});

export const AprobarSalidaProductoTerminadoRequest = (observacion) => ({
  Observacion: observacion?.trim() ? observacion.trim() : null,
});

export const ResultadoRevisionSalidaResponse = (data) => ({
  IdDespacho: data.IdDespacho,
  IdEstadoSalida: data.IdEstadoSalida,
  NombreEstadoSalida: data.NombreEstadoSalida,
  FechaRevision: data.FechaRevision,
  ObservacionRevision: data.ObservacionRevision ?? null,
  CantidadTotal: data.CantidadTotal,
});

export const RechazoSalidaItemResponse = (data) => ({
  IdPresentacion: data.IdPresentacion,
  CodigoPresentacion: data.CodigoPresentacion,
  NombreProducto: data.NombreProducto,
  CantidadDevuelta: data.CantidadDevuelta,
  CantidadActual: data.CantidadActual,
});

export const RechazarSalidaProductoTerminadoResponse = (data) => ({
  IdDespacho: data.IdDespacho,
  FechaRechazo: data.FechaRechazo,
  MotivoRechazo: data.MotivoRechazo,
  CantidadTotal: data.CantidadTotal,
  Presentaciones: (data.Presentaciones ?? []).map(RechazoSalidaItemResponse),
});

export const CorreccionProductoTerminadoRequest = ({
  IdPresentacion,
  Cantidad,
  Observacion,
}) => ({
  IdPresentacion,
  Cantidad,
  Observacion,
});

export const CorreccionProductoTerminadoResponse = ({
  IdPresentacion,
  CodigoPresentacion,
  NombreProducto,
  NombreTipoMovimientoInventario,
  CantidadAplicada,
  CantidadActual,
}) => ({
  IdPresentacion,
  CodigoPresentacion,
  NombreProducto,
  NombreTipoMovimientoInventario,
  CantidadAplicada,
  CantidadActual,
});

export const VerInventarioProductoTerminadoRequest = ({ IdProducto = null } = {}) => ({
  IdProducto,
});

export const VerInventarioProductoTerminadoResponse = ({
  IdPresentacion,
  CodigoPresentacion,
  NombreProducto,
  TipoContenedor,
  CantidadRollosUnidades,
  CantidadPorUnidadTerminada,
  CantidadActual,
  Activo,
  StockMinimo = null,
  StockPreventivo = null,
  NivelStock = null,
}) => ({
  IdPresentacion,
  CodigoPresentacion,
  NombreProducto,
  TipoContenedor,
  CantidadRollosUnidades,
  CantidadPorUnidadTerminada,
  CantidadActual,
  Activo,
  StockMinimo,
  StockPreventivo,
  NivelStock,
});

export const VerInventarioProductoTerminadoResponseList = (jsonList) =>
  (jsonList ?? []).map((item) => VerInventarioProductoTerminadoResponse(item));

export const BloqueoProductoTerminadoRequest = ({
  Motivo,
  BloqueaIngreso = false,
  BloqueaCorreccion = false,
  BloqueaSalida = false,
}) => ({
  Motivo,
  BloqueaIngreso,
  BloqueaCorreccion,
  BloqueaSalida,
});

export const EstadoBloqueoProductoTerminadoResponse = (data) => ({
  Bloqueado: Boolean(data?.Bloqueado),
  IdBloqueoProductoTerminado: data?.IdBloqueoProductoTerminado ?? null,
  IdConteoProductoTerminado: data?.IdConteoProductoTerminado ?? null,
  UsuarioBloqueo: data?.UsuarioBloqueo ?? null,
  FechaHoraBloqueo: data?.FechaHoraBloqueo ?? null,
  MotivoBloqueo: data?.MotivoBloqueo ?? null,
  BloqueaIngreso: Boolean(data?.BloqueaIngreso),
  BloqueaCorreccion: Boolean(data?.BloqueaCorreccion),
  BloqueaSalida: Boolean(data?.BloqueaSalida),
});

export const ProductoResponse = ({
  IdProducto,
  NombreProducto,
  IdTipoBobina,
  IdTipoBobinaServilleta,
  Activo,
}) => ({
  IdProducto,
  NombreProducto,
  IdTipoBobina,
  IdTipoBobinaServilleta,
  Activo,
});