import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, formatDistanceToNow, isPast, isToday, isTomorrow } from 'date-fns';
import { es } from 'date-fns/locale';
import type {
  EstadoDisertante, EstadoAuspiciante, EstadoLogistica,
  EstadoTarea, PrioridadTarea, EstadoCobro, CategoriaAuspiciante
} from '@/types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date?: string | null): string {
  if (!date) return '—';
  return format(new Date(date), "d MMM yyyy", { locale: es });
}

export function formatDateRelative(date?: string | null): string {
  if (!date) return '—';
  const d = new Date(date);
  if (isToday(d)) return 'Hoy';
  if (isTomorrow(d)) return 'Mañana';
  return formatDistanceToNow(d, { addSuffix: true, locale: es });
}

export function isOverdue(date?: string | null): boolean {
  if (!date) return false;
  return isPast(new Date(date)) && !isToday(new Date(date));
}

// Labels y colores de estados
export const DISERTANTE_ESTADOS: Record<EstadoDisertante, { label: string; color: string }> = {
  invitado:           { label: 'Invitado',           color: 'bg-gray-100 text-gray-700' },
  pendiente_respuesta:{ label: 'Pendiente respuesta', color: 'bg-yellow-100 text-yellow-800' },
  confirmado:         { label: 'Confirmado',          color: 'bg-green-100 text-green-800' },
  rechazado:          { label: 'Rechazado',           color: 'bg-red-100 text-red-700' },
};

export const AUSPICIANTE_ESTADOS: Record<EstadoAuspiciante, { label: string; color: string; step: number }> = {
  invitacion_enviada:  { label: 'Invitación enviada',   color: 'bg-gray-100 text-gray-700',    step: 1 },
  esperando_respuesta: { label: 'Esperando respuesta',  color: 'bg-blue-100 text-blue-800',    step: 2 },
  interesado:          { label: 'Interesado',           color: 'bg-indigo-100 text-indigo-800', step: 3 },
  stand_seleccionado:  { label: 'Stand seleccionado',   color: 'bg-purple-100 text-purple-800', step: 4 },
  confirmado:          { label: 'Confirmado',           color: 'bg-green-100 text-green-800',   step: 5 },
  facturado:           { label: 'Facturado',            color: 'bg-orange-100 text-orange-800', step: 6 },
  pagado:              { label: 'Pagado',               color: 'bg-emerald-100 text-emerald-800',step: 7 },
};

export const LOGISTICA_ESTADOS: Record<EstadoLogistica, { label: string; color: string }> = {
  pendiente:   { label: 'Pendiente',   color: 'bg-yellow-100 text-yellow-800' },
  en_gestion:  { label: 'En gestión',  color: 'bg-blue-100 text-blue-800' },
  confirmado:  { label: 'Confirmado',  color: 'bg-green-100 text-green-800' },
  cancelado:   { label: 'Cancelado',   color: 'bg-red-100 text-red-700' },
};

export const TAREA_ESTADOS: Record<EstadoTarea, { label: string; color: string }> = {
  pendiente:   { label: 'Pendiente',   color: 'bg-yellow-100 text-yellow-800' },
  en_progreso: { label: 'En progreso', color: 'bg-blue-100 text-blue-800' },
  completada:  { label: 'Completada',  color: 'bg-green-100 text-green-800' },
  cancelada:   { label: 'Cancelada',   color: 'bg-gray-100 text-gray-500' },
};

export const PRIORIDAD_CONFIG: Record<PrioridadTarea, { label: string; color: string; dot: string }> = {
  baja:    { label: 'Baja',    color: 'text-gray-500',  dot: 'bg-gray-400' },
  media:   { label: 'Media',   color: 'text-blue-600',  dot: 'bg-blue-500' },
  alta:    { label: 'Alta',    color: 'text-orange-600',dot: 'bg-orange-500' },
  critica: { label: 'Crítica', color: 'text-red-600',   dot: 'bg-red-500' },
};

export const COBRO_ESTADOS: Record<EstadoCobro, { label: string; color: string }> = {
  pendiente:      { label: 'Pendiente',      color: 'bg-yellow-100 text-yellow-800' },
  facturado:      { label: 'Facturado',      color: 'bg-blue-100 text-blue-800' },
  pagado_parcial: { label: 'Pago parcial',   color: 'bg-orange-100 text-orange-800' },
  pagado:         { label: 'Pagado',         color: 'bg-green-100 text-green-800' },
};

export const CATEGORIA_CONFIG: Record<CategoriaAuspiciante, { color: string; bg: string }> = {
  Diamante: { color: 'text-blue-800',   bg: 'bg-blue-100' },
  Oro:      { color: 'text-yellow-800', bg: 'bg-yellow-100' },
  Bronce:   { color: 'text-orange-800', bg: 'bg-orange-100' },
};

export const LOGISTICA_TIPO_ICON: Record<string, string> = {
  vuelo:      '✈️',
  hotel:      '🏨',
  transporte: '🚗',
  otro:       '📦',
};
