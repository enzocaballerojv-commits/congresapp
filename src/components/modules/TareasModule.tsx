'use client';
import { useState } from 'react';
import { Plus, CheckSquare, Clock, AlertTriangle, LayoutGrid, List } from 'lucide-react';
import { useAppStore } from '@/store/app.store';
import { useTareas } from '@/hooks/useData';
import { KanbanBoard } from '@/components/KanbanBoard';
import { Badge, Button, Modal, Input, Select, Textarea, StatCard, EmptyState, Card, Spinner } from '@/components/ui';
import { TAREA_ESTADOS, PRIORIDAD_CONFIG, formatDate, isOverdue } from '@/lib/utils';
import type { Tarea, EstadoTarea, PrioridadTarea } from '@/types';
import { cn } from '@/lib/utils';

const KANBAN_COLS: { id: EstadoTarea; label: string; dotColor: string }[] = [
  { id: 'pendiente',   label: 'Pendiente',   dotColor: 'bg-yellow-400' },
  { id: 'en_progreso', label: 'En progreso', dotColor: 'bg-blue-400' },
  { id: 'completada',  label: 'Completada',  dotColor: 'bg-green-400' },
  { id: 'cancelada',   label: 'Cancelada',   dotColor: 'bg-gray-400' },
];

const EMPTY_FORM = (): Partial<Tarea> => ({
  titulo: '', descripcion: '', responsable: '',
  estado: 'pendiente', prioridad: 'media', fecha_limite: '', origen: 'manual',
});

export default function TareasModule() {
  const { selectedCongress } = useAppStore();
  const { data, loading, create, update, remove } = useTareas(selectedCongress?.id);
  const [view, setView] = useState<'kanban' | 'list'>('list');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<Tarea | null>(null);
  const [form, setForm] = useState<Partial<Tarea>>(EMPTY_FORM());
  const [saving, setSaving] = useState(false);
  const [filterPrioridad, setFilterPrioridad] = useState('');

  const openCreate = () => { setEditing(null); setForm(EMPTY_FORM()); setModal(true); };
  const openEdit = (t: Tarea) => { setEditing(t); setForm({ ...t }); setModal(true); };

  const handleSave = async () => {
    if (!selectedCongress || !form.titulo) return;
    setSaving(true);
    if (editing) {
      await update(editing.id, form as Partial<Tarea>);
    } else {
      await create({ ...form, congreso_id: selectedCongress.id } as Omit<Tarea, 'id' | 'created_at' | 'updated_at'>);
    }
    setSaving(false);
    setModal(false);
  };

  const handleMove = async (itemId: string, _from: string, toCol: string) => {
    await update(itemId, { estado: toCol as EstadoTarea });
  };

  const quickComplete = async (t: Tarea) => {
    await update(t.id, { estado: t.estado === 'completada' ? 'pendiente' : 'completada' });
  };

  if (!selectedCongress) return <EmptyState icon="🏛️" title="Seleccioná un congreso" />;

  const filtered = filterPrioridad ? data.filter(t => t.prioridad === filterPrioridad) : data;
  const overdue = data.filter(t => isOverdue(t.fecha_limite) && t.estado !== 'completada' && t.estado !== 'cancelada');
  const criticas = data.filter(t => t.prioridad === 'critica' && t.estado !== 'completada');
  const completadas = data.filter(t => t.estado === 'completada');

  const kanbanColumns = KANBAN_COLS.map(col => ({
    id: col.id,
    label: col.label,
    color: col.dotColor,
    items: filtered.filter(t => t.estado === col.id).map(t => ({
      id: t.id,
      title: t.titulo,
      subtitle: t.responsable || undefined,
      tags: [
        { label: PRIORIDAD_CONFIG[t.prioridad].label, color: t.prioridad === 'critica' ? 'bg-red-100 text-red-700' : t.prioridad === 'alta' ? 'bg-orange-100 text-orange-700' : 'bg-gray-100 text-gray-600' },
        ...(t.origen !== 'manual' ? [{ label: t.origen || '', color: 'bg-indigo-100 text-indigo-600' }] : []),
      ],
      meta: t.fecha_limite ? `Límite: ${formatDate(t.fecha_limite)}` : undefined,
      onClick: () => openEdit(t),
    })),
  }));

  const groupedByPriority: Record<PrioridadTarea, Tarea[]> = {
    critica: [], alta: [], media: [], baja: [],
  };
  filtered.filter(t => t.estado !== 'completada' && t.estado !== 'cancelada')
    .forEach(t => groupedByPriority[t.prioridad].push(t));

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Tareas</h1>
          <p className="text-sm text-gray-500 mt-0.5">{selectedCongress.nombre}</p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={filterPrioridad}
            onChange={e => setFilterPrioridad(e.target.value)}
            className="text-sm border border-gray-200 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
          >
            <option value="">Todas las prioridades</option>
            <option value="critica">Crítica</option>
            <option value="alta">Alta</option>
            <option value="media">Media</option>
            <option value="baja">Baja</option>
          </select>
          <div className="flex bg-gray-100 rounded-lg p-1">
            <button onClick={() => setView('list')} className={`p-1.5 rounded-md transition-colors ${view === 'list' ? 'bg-white shadow-sm' : 'hover:bg-gray-200'}`}>
              <List className="w-4 h-4 text-gray-600" />
            </button>
            <button onClick={() => setView('kanban')} className={`p-1.5 rounded-md transition-colors ${view === 'kanban' ? 'bg-white shadow-sm' : 'hover:bg-gray-200'}`}>
              <LayoutGrid className="w-4 h-4 text-gray-600" />
            </button>
          </div>
          <Button variant="primary" icon={<Plus className="w-4 h-4" />} onClick={openCreate}>
            Nueva tarea
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <StatCard label="Total activas" value={data.filter(t => t.estado !== 'completada' && t.estado !== 'cancelada').length} icon={<CheckSquare className="w-4 h-4" />} color="indigo" />
        <StatCard label="Críticas" value={criticas.length} icon={<AlertTriangle className="w-4 h-4" />} color="red" />
        <StatCard label="Vencidas" value={overdue.length} icon={<Clock className="w-4 h-4" />} color="orange" />
        <StatCard label="Completadas" value={completadas.length} icon={<CheckSquare className="w-4 h-4" />} color="green" />
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Spinner /></div>
      ) : filtered.length === 0 ? (
        <EmptyState icon="✅" title="Sin tareas" description="Las tareas se generan automáticamente o podés crearlas manualmente." action={<Button variant="primary" icon={<Plus className="w-4 h-4" />} onClick={openCreate}>Nueva tarea</Button>} />
      ) : view === 'kanban' ? (
        <KanbanBoard columns={kanbanColumns} onMoveItem={handleMove} />
      ) : (
        <div className="space-y-4">
          {(['critica', 'alta', 'media', 'baja'] as PrioridadTarea[]).map(p => {
            const tasks = groupedByPriority[p];
            if (!tasks.length) return null;
            return (
              <div key={p}>
                <div className="flex items-center gap-2 mb-2">
                  <div className={cn('w-2.5 h-2.5 rounded-full', PRIORIDAD_CONFIG[p].dot)} />
                  <h3 className={cn('text-xs font-semibold uppercase tracking-wide', PRIORIDAD_CONFIG[p].color)}>
                    {PRIORIDAD_CONFIG[p].label} ({tasks.length})
                  </h3>
                </div>
                <Card>
                  <div className="divide-y divide-gray-50">
                    {tasks.map(t => (
                      <div key={t.id} className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors group">
                        <button
                          onClick={() => quickComplete(t)}
                          className={cn(
                            'w-5 h-5 rounded-full border-2 flex-shrink-0 transition-colors',
                            t.estado === 'completada' ? 'border-green-500 bg-green-500' : 'border-gray-300 hover:border-green-400'
                          )}
                        >
                          {t.estado === 'completada' && <span className="text-white text-xs flex items-center justify-center w-full h-full">✓</span>}
                        </button>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className={cn('text-sm font-medium', t.estado === 'completada' ? 'line-through text-gray-400' : 'text-gray-800')}>
                              {t.titulo}
                            </p>
                            <Badge className={TAREA_ESTADOS[t.estado].color}>{TAREA_ESTADOS[t.estado].label}</Badge>
                            {t.origen && t.origen !== 'manual' && (
                              <Badge className="bg-indigo-50 text-indigo-600">{t.origen}</Badge>
                            )}
                          </div>
                          {t.descripcion && <p className="text-xs text-gray-400 mt-0.5">{t.descripcion}</p>}
                          <div className="flex items-center gap-3 mt-1">
                            {t.responsable && <span className="text-xs text-gray-500">👤 {t.responsable}</span>}
                            {t.fecha_limite && (
                              <span className={cn('text-xs', isOverdue(t.fecha_limite) ? 'text-red-500 font-medium' : 'text-gray-400')}>
                                📅 {formatDate(t.fecha_limite)} {isOverdue(t.fecha_limite) && '⚠ Vencida'}
                              </span>
                            )}
                          </div>
                        </div>
                        <button onClick={() => openEdit(t)} className="opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button size="sm" variant="ghost">Editar</Button>
                        </button>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            );
          })}
          {completadas.length > 0 && (
            <details className="group">
              <summary className="cursor-pointer text-xs text-gray-400 font-medium uppercase tracking-wide hover:text-gray-600 flex items-center gap-2 select-none">
                <span>Completadas ({completadas.length})</span>
              </summary>
              <Card className="mt-2">
                <div className="divide-y divide-gray-50">
                  {completadas.map(t => (
                    <div key={t.id} className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50">
                      <div className="w-5 h-5 rounded-full border-2 border-green-500 bg-green-500 flex items-center justify-center flex-shrink-0">
                        <span className="text-white text-xs">✓</span>
                      </div>
                      <p className="text-sm text-gray-400 line-through flex-1">{t.titulo}</p>
                      <Button size="sm" variant="ghost" onClick={() => openEdit(t)}>Editar</Button>
                    </div>
                  ))}
                </div>
              </Card>
            </details>
          )}
        </div>
      )}

      <Modal open={modal} onClose={() => setModal(false)} title={editing ? 'Editar tarea' : 'Nueva tarea'}>
        <div className="space-y-4">
          <Input label="Título *" value={form.titulo || ''} onChange={e => setForm(f => ({ ...f, titulo: e.target.value }))} placeholder="Ej: Confirmar hotel para Dr. Carrasco" />
          <Textarea label="Descripción" value={form.descripcion || ''} onChange={e => setForm(f => ({ ...f, descripcion: e.target.value }))} />
          <div className="grid grid-cols-2 gap-3">
            <Select label="Estado" value={form.estado || 'pendiente'}
              onChange={e => setForm(f => ({ ...f, estado: e.target.value as EstadoTarea }))}
              options={Object.entries(TAREA_ESTADOS).map(([v, c]) => ({ value: v, label: c.label }))}
            />
            <Select label="Prioridad" value={form.prioridad || 'media'}
              onChange={e => setForm(f => ({ ...f, prioridad: e.target.value as PrioridadTarea }))}
              options={Object.entries(PRIORIDAD_CONFIG).map(([v, c]) => ({ value: v, label: c.label }))}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Responsable" value={form.responsable || ''} onChange={e => setForm(f => ({ ...f, responsable: e.target.value }))} placeholder="Nombre del responsable" />
            <Input label="Fecha límite" type="date" value={form.fecha_limite || ''} onChange={e => setForm(f => ({ ...f, fecha_limite: e.target.value }))} />
          </div>
          <div className="flex justify-between pt-2">
            {editing && (
              <Button variant="danger" size="sm" onClick={async () => { await remove(editing.id); setModal(false); }}>Eliminar</Button>
            )}
            <div className="flex gap-2 ml-auto">
              <Button variant="secondary" onClick={() => setModal(false)}>Cancelar</Button>
              <Button variant="primary" loading={saving} onClick={handleSave}>Guardar</Button>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
