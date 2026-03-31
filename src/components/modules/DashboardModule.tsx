'use client';
import { Users, Briefcase, CheckSquare, DollarSign, AlertTriangle, Clock, TrendingUp } from 'lucide-react';
import { useAppStore } from '@/store/app.store';
import { useDisertantes, useAuspiciantes, useTareas, useCobros, useLogistica } from '@/hooks/useData';
import { StatCard, Card, Badge, EmptyState, Spinner } from '@/components/ui';
import type { EstadoAuspiciante } from '@/types';
import { DISERTANTE_ESTADOS, AUSPICIANTE_ESTADOS, PRIORIDAD_CONFIG, TAREA_ESTADOS, formatDate, isOverdue } from '@/lib/utils';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { cn } from '@/lib/utils';

const CATEGORIA_COLORS: Record<string, string> = {
  Diamante: '#3b82f6', Oro: '#eab308', Bronce: '#f97316',
};

export default function DashboardModule() {
  const { selectedCongress } = useAppStore();
  const id = selectedCongress?.id;
  const { data: disertantes, loading: loadDis } = useDisertantes(id);
  const { data: auspiciantes, loading: loadAus } = useAuspiciantes(id);
  const { data: tareas, loading: loadTar } = useTareas(id);
  const { data: cobros } = useCobros(id);
  const { data: logistica } = useLogistica(id);

  if (!selectedCongress) return (
    <div className="p-6 flex flex-col items-center justify-center py-32">
      <div className="text-5xl mb-4">🏛️</div>
      <h2 className="text-lg font-semibold text-gray-700 mb-1">Seleccioná un congreso</h2>
      <p className="text-sm text-gray-400">Usá el selector en la barra lateral para comenzar.</p>
    </div>
  );

  if (loadDis || loadAus || loadTar) return (
    <div className="p-6 flex justify-center py-32"><Spinner className="w-8 h-8" /></div>
  );

  // KPIs
  const disConfirmados = disertantes.filter(d => d.estado === 'confirmado').length;
  const disPendientes = disertantes.filter(d => d.estado === 'pendiente_respuesta').length;
  const ausConfirmados = auspiciantes.filter(a => ['confirmado','facturado','pagado'].includes(a.estado)).length;
  const montoTotal = auspiciantes.reduce((s, a) => s + (a.monto_usd || 0), 0);
  const montoCobrado = cobros.filter(c => c.estado === 'pagado').reduce((s, c) => s + c.monto_usd, 0);
  const tareasVencidas = tareas.filter(t => isOverdue(t.fecha_limite) && t.estado !== 'completada' && t.estado !== 'cancelada');
  const tareasCriticas = tareas.filter(t => t.prioridad === 'critica' && t.estado !== 'completada');
  const logPendiente = logistica.filter(l => l.estado === 'pendiente').length;

  // Chart data
  const disChartData = [
    { name: 'Invitados', value: disertantes.filter(d => d.estado === 'invitado').length, color: '#9ca3af' },
    { name: 'Pendientes', value: disPendientes, color: '#f59e0b' },
    { name: 'Confirmados', value: disConfirmados, color: '#22c55e' },
    { name: 'Rechazados', value: disertantes.filter(d => d.estado === 'rechazado').length, color: '#ef4444' },
  ].filter(d => d.value > 0);

  const ausBarData = (['invitacion_enviada','esperando_respuesta','interesado','stand_seleccionado','confirmado','facturado','pagado'] as EstadoAuspiciante[]).map(estado => ({
    name: AUSPICIANTE_ESTADOS[estado].label,
    cantidad: auspiciantes.filter(a => a.estado === estado).length,
  }));

  const alerts = [
    ...tareasVencidas.map(t => ({ type: 'danger' as const, msg: `Tarea vencida: ${t.titulo}`, sub: `Responsable: ${t.responsable || '—'}` })),
    ...tareasCriticas.map(t => ({ type: 'warning' as const, msg: `Tarea crítica: ${t.titulo}`, sub: formatDate(t.fecha_limite) })),
    ...(disPendientes > 0 ? [{ type: 'info' as const, msg: `${disPendientes} disertantes esperan respuesta`, sub: 'Módulo Disertantes' }] : []),
    ...(logPendiente > 0 ? [{ type: 'warning' as const, msg: `${logPendiente} ítems de logística pendientes`, sub: 'Módulo Logística' }] : []),
  ];

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-semibold text-gray-900">{selectedCongress.nombre}</h1>
        <div className="flex items-center gap-2 mt-1">
          <span className={cn('text-xs px-2 py-0.5 rounded-full font-medium', {
            'bg-green-100 text-green-700': selectedCongress.estado === 'activo',
            'bg-blue-100 text-blue-700': selectedCongress.estado === 'planificacion',
            'bg-gray-100 text-gray-600': selectedCongress.estado === 'finalizado',
          })}>
            {selectedCongress.estado === 'activo' ? 'Activo' : selectedCongress.estado === 'planificacion' ? 'Planificación' : 'Finalizado'}
          </span>
          {selectedCongress.ciudad && <span className="text-xs text-gray-400">📍 {selectedCongress.ciudad}</span>}
          {selectedCongress.fecha_inicio && <span className="text-xs text-gray-400">📅 {formatDate(selectedCongress.fecha_inicio)}</span>}
        </div>
      </div>

      {/* Alertas */}
      {alerts.length > 0 && (
        <div className="space-y-2">
          {alerts.map((a, i) => (
            <div key={i} className={cn('flex items-start gap-3 px-4 py-3 rounded-xl text-sm border', {
              'bg-red-50 border-red-100 text-red-700': a.type === 'danger',
              'bg-orange-50 border-orange-100 text-orange-700': a.type === 'warning',
              'bg-blue-50 border-blue-100 text-blue-700': a.type === 'info',
            })}>
              <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <div>
                <span className="font-medium">{a.msg}</span>
                {a.sub && <span className="text-xs ml-2 opacity-70">{a.sub}</span>}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-4 gap-4">
        <StatCard label="Disertantes" value={disertantes.length} sub={`${disConfirmados} confirmados`} icon={<Users className="w-4 h-4" />} color="indigo" />
        <StatCard label="Auspiciantes" value={auspiciantes.length} sub={`${ausConfirmados} cerrados`} icon={<Briefcase className="w-4 h-4" />} color="blue" />
        <StatCard label="Facturado" value={`$${montoTotal.toLocaleString()}`} sub={`$${montoCobrado.toLocaleString()} cobrado`} icon={<DollarSign className="w-4 h-4" />} color="green" />
        <StatCard label="Tareas activas" value={tareas.filter(t => t.estado !== 'completada' && t.estado !== 'cancelada').length} sub={`${tareasVencidas.length} vencidas`} icon={<CheckSquare className="w-4 h-4" />} color={tareasVencidas.length > 0 ? 'red' : 'indigo'} />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-2 gap-6">
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Estado de disertantes</h3>
          {disertantes.length === 0 ? (
            <p className="text-xs text-gray-400 text-center py-8">Sin datos</p>
          ) : (
            <div className="flex items-center gap-4">
              <ResponsiveContainer width={120} height={120}>
                <PieChart>
                  <Pie data={disChartData} cx={55} cy={55} innerRadius={30} outerRadius={55} dataKey="value" paddingAngle={2}>
                    {disChartData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2">
                {disChartData.map(d => (
                  <div key={d.name} className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: d.color }} />
                    <span className="text-xs text-gray-600">{d.name}</span>
                    <span className="text-xs font-semibold text-gray-800 ml-auto">{d.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>

        <Card className="p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Pipeline de auspiciantes</h3>
          {auspiciantes.length === 0 ? (
            <p className="text-xs text-gray-400 text-center py-8">Sin datos</p>
          ) : (
            <ResponsiveContainer width="100%" height={130}>
              <BarChart data={ausBarData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <XAxis dataKey="name" tick={{ fontSize: 9, fill: '#9ca3af' }} />
                <YAxis tick={{ fontSize: 10, fill: '#9ca3af' }} allowDecimals={false} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                <Bar dataKey="cantidad" fill="#6366f1" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>
      </div>

      {/* Two-column bottom */}
      <div className="grid grid-cols-2 gap-6">
        {/* Tareas críticas */}
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-500" /> Tareas prioritarias
          </h3>
          {tareas.filter(t => ['critica','alta'].includes(t.prioridad) && t.estado !== 'completada' && t.estado !== 'cancelada').length === 0 ? (
            <p className="text-xs text-gray-400 py-4 text-center">Sin tareas prioritarias pendientes ✓</p>
          ) : (
            <div className="space-y-2">
              {tareas.filter(t => ['critica','alta'].includes(t.prioridad) && t.estado !== 'completada' && t.estado !== 'cancelada').slice(0, 5).map(t => (
                <div key={t.id} className="flex items-center gap-2.5 py-1.5">
                  <div className={cn('w-2 h-2 rounded-full flex-shrink-0', PRIORIDAD_CONFIG[t.prioridad].dot)} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-gray-700 truncate">{t.titulo}</p>
                    {t.responsable && <p className="text-xs text-gray-400">{t.responsable}</p>}
                  </div>
                  {t.fecha_limite && (
                    <span className={cn('text-xs flex-shrink-0', isOverdue(t.fecha_limite) ? 'text-red-500 font-medium' : 'text-gray-400')}>
                      {formatDate(t.fecha_limite)}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Disertantes sin respuesta */}
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
            <Clock className="w-4 h-4 text-yellow-500" /> Esperando respuesta
          </h3>
          {disertantes.filter(d => d.estado === 'pendiente_respuesta').length === 0 ? (
            <p className="text-xs text-gray-400 py-4 text-center">Todos los disertantes respondieron ✓</p>
          ) : (
            <div className="space-y-2">
              {disertantes.filter(d => d.estado === 'pendiente_respuesta').slice(0, 5).map(d => (
                <div key={d.id} className="flex items-center gap-2.5 py-1.5">
                  <div className="w-7 h-7 rounded-full bg-yellow-100 flex items-center justify-center flex-shrink-0">
                    <span className="text-xs font-semibold text-yellow-700">{d.nombre[0]}{d.apellido[0]}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-gray-700">{d.nombre} {d.apellido}</p>
                    <p className="text-xs text-gray-400">{d.especialidad || d.pais || '—'}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Cobros pendientes */}
      <Card className="p-5">
        <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-green-500" /> Resumen financiero
        </h3>
        <div className="grid grid-cols-4 gap-4">
          {['pendiente','facturado','pagado_parcial','pagado'].map(estado => {
            const cobrosEstado = cobros.filter(c => c.estado === estado);
            const monto = cobrosEstado.reduce((s, c) => s + c.monto_usd, 0);
            const colors: Record<string, string> = { pendiente: 'text-yellow-600', facturado: 'text-blue-600', pagado_parcial: 'text-orange-600', pagado: 'text-green-600' };
            const labels: Record<string, string> = { pendiente: 'Pendiente', facturado: 'Facturado', pagado_parcial: 'Pago parcial', pagado: 'Pagado' };
            return (
              <div key={estado} className="text-center">
                <p className="text-xs text-gray-400 mb-1">{labels[estado]}</p>
                <p className={cn('text-lg font-semibold', colors[estado])}>
                  ${monto.toLocaleString()}
                </p>
                <p className="text-xs text-gray-400">{cobrosEstado.length} cobro{cobrosEstado.length !== 1 ? 's' : ''}</p>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
