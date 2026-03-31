// ============================================================
// TIPOS GLOBALES - CongresApp
// ============================================================

export type EstadoCongreso = 'planificacion' | 'activo' | 'finalizado' | 'cancelado';
export type EstadoDisertante = 'invitado' | 'pendiente_respuesta' | 'confirmado' | 'rechazado';
export type EstadoLogistica = 'pendiente' | 'en_gestion' | 'confirmado' | 'cancelado';
export type TipoLogistica = 'vuelo' | 'hotel' | 'transporte' | 'otro';
export type EstadoAuspiciante =
  | 'invitacion_enviada' | 'esperando_respuesta' | 'interesado'
  | 'stand_seleccionado' | 'confirmado' | 'facturado' | 'pagado';
export type CategoriaAuspiciante = 'Diamante' | 'Oro' | 'Bronce';
export type EstadoCobro = 'pendiente' | 'facturado' | 'pagado_parcial' | 'pagado';
export type EstadoTarea = 'pendiente' | 'en_progreso' | 'completada' | 'cancelada';
export type PrioridadTarea = 'baja' | 'media' | 'alta' | 'critica';
export type OrigenTarea = 'reunion' | 'disertante' | 'auspiciante' | 'manual';
export type QuienCubre = 'JV' | 'Sociedad' | 'Auspiciante';

export interface Sociedad {
  id: string;
  nombre: string;
  descripcion?: string;
  logo_url?: string;
  created_at: string;
}

export interface Congreso {
  id: string;
  sociedad_id: string;
  nombre: string;
  fecha_inicio?: string;
  fecha_fin?: string;
  lugar?: string;
  ciudad?: string;
  pais: string;
  estado: EstadoCongreso;
  presupuesto_usd: number;
  created_at: string;
  updated_at: string;
  sociedad?: Sociedad;
}

export interface Reunion {
  id: string;
  congreso_id: string;
  titulo: string;
  fecha: string;
  tema?: string;
  lugar?: string;
  created_at: string;
  comentarios?: ReunionComentario[];
}

export interface ReunionComentario {
  id: string;
  reunion_id: string;
  autor: string;
  contenido: string;
  es_tarea: boolean;
  tarea_asignada_a?: string;
  tarea_estado: 'pendiente' | 'en_progreso' | 'completada';
  created_at: string;
}

export interface Disertante {
  id: string;
  congreso_id: string;
  nombre: string;
  apellido: string;
  pais?: string;
  especialidad?: string;
  email?: string;
  telefono?: string;
  foto_url?: string;
  cv_url?: string;
  estado: EstadoDisertante;
  becado: boolean;
  quien_cubre?: QuienCubre;
  notas?: string;
  created_at: string;
  updated_at: string;
  logistica?: Logistica[];
}

export interface Logistica {
  id: string;
  disertante_id: string;
  congreso_id: string;
  tipo: TipoLogistica;
  descripcion?: string;
  proveedor?: string;
  responsable?: string;
  estado: EstadoLogistica;
  fecha_requerida?: string;
  costo_estimado?: number;
  notas?: string;
  created_at: string;
  updated_at: string;
  disertante?: Disertante;
}

export interface Auspiciante {
  id: string;
  congreso_id: string;
  empresa: string;
  tipo?: 'Médico' | 'No médico';
  categoria?: CategoriaAuspiciante;
  encargado_nombre?: string;
  encargado_email?: string;
  encargado_telefono?: string;
  estado: EstadoAuspiciante;
  nro_stand?: number;
  monto_usd?: number;
  monto_simposio_usd?: number;
  tiene_simposio: boolean;
  becas_cantidad: number;
  notas?: string;
  created_at: string;
  updated_at: string;
  cobros?: Cobro[];
}

export interface Cobro {
  id: string;
  auspiciante_id: string;
  congreso_id: string;
  concepto: string;
  monto_usd: number;
  estado: EstadoCobro;
  fecha_factura?: string;
  fecha_pago?: string;
  numero_factura?: string;
  notas?: string;
  created_at: string;
  auspiciante?: Auspiciante;
}

export interface Tarea {
  id: string;
  congreso_id: string;
  titulo: string;
  descripcion?: string;
  responsable?: string;
  estado: EstadoTarea;
  prioridad: PrioridadTarea;
  fecha_limite?: string;
  origen?: OrigenTarea;
  origen_id?: string;
  created_at: string;
  updated_at: string;
}

// Tipos para formularios
export type NuevoDisertante = Omit<Disertante, 'id' | 'created_at' | 'updated_at' | 'logistica'>;
export type NuevoAuspiciante = Omit<Auspiciante, 'id' | 'created_at' | 'updated_at' | 'cobros'>;
export type NuevaTarea = Omit<Tarea, 'id' | 'created_at' | 'updated_at'>;
export type NuevaReunion = Omit<Reunion, 'id' | 'created_at' | 'comentarios'>;
