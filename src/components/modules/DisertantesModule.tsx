'use client';
import { useState } from 'react';
import { Plus, Users, UserCheck, Clock, XCircle, LayoutGrid, Table2 } from 'lucide-react';
import { useAppStore } from '@/store/app.store';
import { useDisertantes } from '@/hooks/useData';
import { useFilters } from '@/hooks/useFilters';
import { FilterBar, type FilterDef } from '@/components/ui/FilterBar';
import { KanbanBoard } from '@/components/KanbanBoard';
import { Badge, Button, Modal, Input, Select, Textarea, StatCard, EmptyState, Card, Spinner } from '@/components/ui';
import { DISERTANTE_ESTADOS } from '@/lib/utils';
import type { Disertante, EstadoDisertante } from '@/types';

const FILTERS: FilterDef[] = [
  { id: 'estado', label: 'Estado', type: 'select', options: [
    { value: 'invitado', label: 'Invitado' },
    { value: 'pendiente_respuesta', label: 'Pendiente respuesta' },
    { value: 'confirmado', label: 'Confirmado' },
    { value: 'rechazado', label: 'Rechazado' },
  ]},
  { id: 'pais', label: 'País', type: 'text' },
  { id: 'especialidad', label: 'Especialidad', type: 'text' },
  { id: 'becado', label: 'Becado', type: 'select', options: [
    { value: 'true', label: 'Sí' }, { value: 'false', label: 'No' },
  ]},
  { id: 'quien_cubre', label: 'Quién cubre', type: 'select', options: [
    { value: 'JV', label: 'JV' }, { value: 'Sociedad', label: 'Sociedad' }, { value: 'Auspiciante', label: 'Auspiciante' },
  ]},
];

const ESTADO_COLS: { id: EstadoDisertante; label: string; dotColor: string }[] = [
  { id: 'invitado',            label: 'Invitados',           dotColor: 'bg-gray-400' },
  { id: 'pendiente_respuesta', label: 'Pendiente respuesta', dotColor: 'bg-yellow-400' },
  { id: 'confirmado',          label: 'Confirmados',         dotColor: 'bg-green-400' },
  { id: 'rechazado',           label: 'Rechazados',          dotColor: 'bg-red-400' },
];

const EMPTY_FORM = (): Partial<Disertante> => ({
  nombre: '', apellido: '', pais: '', especialidad: '',
  email: '', telefono: '', estado: 'invitado',
  becado: false, quien_cubre: undefined, notas: '',
});

export default function DisertantesModule() {
  const { selectedCongress } = useAppStore();
  const { data, loading, create, update, remove } = useDisertantes(selectedCongress?.id);
  const { activeFilters, search, setSearch, addFilter, removeFilter, clearAll, applyFilters } = useFilters();
  const [view, setView] = useState<'kanban' | 'table'>('kanban');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<Disertante | null>(null);
  const [form, setForm] = useState<Partial<Disertante>>(EMPTY_FORM());
  const [saving, setSaving] = useState(false);

  const openCreate = () => { setEditing(null); setForm(EMPTY_FORM()); setModal(true); };
  const openEdit = (d: Disertante) => { setEditing(d); setForm({ ...d }); setModal(true); };

  const handleSave = async () => {
    if (!selectedCongress || !form.nombre || !form.apellido) return;
    setSaving(true);
    if (editing) await update(editing.id, form as Partial<Disertante>);
    else await create({ ...form, congreso_id: selectedCongress.id } as Omit<Disertante, 'id' | 'created_at' | 'updated_at'>);
    setSaving(false);
    setModal(false);
  };

  const handleMove = async (itemId: string, _from: string, toCol: string) => {
    await update(itemId, { estado: toCol as EstadoDisertante });
  };

  if (!selectedCongress) return <EmptyState icon="🏛️" title="Seleccioná un congreso" />;

  // Apply filters
  const filtered = applyFilters(data, {
    estado: (d, v) => d.estado === v,
    pais: (d, v) => (d.pais || '').toLowerCase().includes(v.toLowerCase()),
    especialidad: (d, v) => (d.especialidad || '').toLowerCase().includes(v.toLowerCase()),
    becado: (d, v) => d.becado === (v === 'true'),
    quien_cubre: (d, v) => d.quien_cubre === v,
  });

  const stats = {
    total: data.length,
    confirmados: data.filter(d => d.estado === 'confirmado').length,
    pendientes: data.filter(d => d.estado === 'pendiente_respuesta').length,
    rechazados: data.filter(d => d.estado === 'rechazado').length,
  };

  const kanbanColumns = ESTADO_COLS.map(col => ({
    id: col.id, label: col.label, color: col.dotColor,
    items: filtered.filter(d => d.estado === col.id).map(d => ({
      id: d.id,
      title: `${d.nombre} ${d.apellido}`,
      subtitle: [d.especialidad, d.pais].filter(Boolean).join(' · '),
      tags: [
        ...(d.becado ? [{ label: 'Becado', color: 'bg-purple-100 text-purple-700' }] : []),
        ...(d.quien_cubre ? [{ label: d.quien_cubre, color: 'bg-gray-100 text-gray-600' }] : []),
      ],
      meta: d.email || undefined,
      onClick: () => openEdit(d),
    })),
  }));

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Disertantes</h1>
          <p className="text-sm text-gray-500 mt-0.5">{selectedCongress.nombre}</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex bg-gray-100 rounded-lg p-1">
            <button onClick={() => setView('kanban')} className={`p-1.5 rounded-md transition-colors ${view === 'kanban' ? 'bg-white shadow-sm' : 'hover:bg-gray-200'}`}><LayoutGrid className="w-4 h-4 text-gray-600" /></button>
            <button onClick={() => setView('table')} className={`p-1.5 rounded-md transition-colors ${view === 'table' ? 'bg-white shadow-sm' : 'hover:bg-gray-200'}`}><Table2 className="w-4 h-4 text-gray-600" /></button>
          </div>
          <Button variant="primary" icon={<Plus className="w-4 h-4" />} onClick={openCreate}>Nuevo disertante</Button>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <StatCard label="Total" value={stats.total} icon={<Users className="w-4 h-4" />} color="indigo" />
        <StatCard label="Confirmados" value={stats.confirmados} icon={<UserCheck className="w-4 h-4" />} color="green" sub="→ logística auto-generada" />
        <StatCard label="Pendientes" value={stats.pendientes} icon={<Clock className="w-4 h-4" />} color="orange" />
        <StatCard label="Rechazados" value={stats.rechazados} icon={<XCircle className="w-4 h-4" />} color="red" />
      </div>

      {/* Filter bar */}
      <div className="bg-white border border-gray-100 rounded-xl px-4 py-2">
        <FilterBar
          filters={FILTERS}
          activeFilters={activeFilters}
          onAddFilter={addFilter}
          onRemoveFilter={removeFilter}
          onClearAll={clearAll}
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Buscar por nombre, email..."
        />
        {(activeFilters.length > 0 || search) && (
          <p className="text-xs text-gray-400 pb-1">{filtered.length} de {data.length} disertantes</p>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Spinner /></div>
      ) : filtered.length === 0 ? (
        <EmptyState icon="👤" title={data.length === 0 ? "Sin disertantes aún" : "Sin resultados"} description={data.length === 0 ? "Agregá el primer disertante." : "Probá con otros filtros."} action={data.length === 0 ? <Button variant="primary" icon={<Plus className="w-4 h-4" />} onClick={openCreate}>Agregar</Button> : undefined} />
      ) : view === 'kanban' ? (
        <KanbanBoard columns={kanbanColumns} onMoveItem={handleMove} />
      ) : (
        <Card>
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>{['Nombre', 'País', 'Especialidad', 'Estado', 'Becado', 'Cubre', ''].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">{h}</th>
              ))}</tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map(d => (
                <tr key={d.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 font-medium text-gray-900">{d.nombre} {d.apellido}</td>
                  <td className="px-4 py-3 text-gray-500">{d.pais || '—'}</td>
                  <td className="px-4 py-3 text-gray-500">{d.especialidad || '—'}</td>
                  <td className="px-4 py-3"><Badge className={DISERTANTE_ESTADOS[d.estado].color}>{DISERTANTE_ESTADOS[d.estado].label}</Badge></td>
                  <td className="px-4 py-3">{d.becado ? <Badge className="bg-purple-100 text-purple-700">Sí</Badge> : <span className="text-gray-400">No</span>}</td>
                  <td className="px-4 py-3 text-gray-500">{d.quien_cubre || '—'}</td>
                  <td className="px-4 py-3"><Button size="sm" variant="ghost" onClick={() => openEdit(d)}>Editar</Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <Modal open={modal} onClose={() => setModal(false)} title={editing ? 'Editar disertante' : 'Nuevo disertante'}>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input label="Nombre *" value={form.nombre || ''} onChange={e => setForm(f => ({ ...f, nombre: e.target.value }))} placeholder="Ej: Jorge" />
            <Input label="Apellido *" value={form.apellido || ''} onChange={e => setForm(f => ({ ...f, apellido: e.target.value }))} placeholder="Ej: Carrasco" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="País" value={form.pais || ''} onChange={e => setForm(f => ({ ...f, pais: e.target.value }))} placeholder="Paraguay" />
            <Input label="Especialidad" value={form.especialidad || ''} onChange={e => setForm(f => ({ ...f, especialidad: e.target.value }))} placeholder="Nutrición" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Email" type="email" value={form.email || ''} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
            <Input label="Teléfono" value={form.telefono || ''} onChange={e => setForm(f => ({ ...f, telefono: e.target.value }))} />
          </div>
          <Select label="Estado" value={form.estado || 'invitado'}
            onChange={e => setForm(f => ({ ...f, estado: e.target.value as EstadoDisertante }))}
            options={Object.entries(DISERTANTE_ESTADOS).map(([v, c]) => ({ value: v, label: c.label }))} />
          {form.estado === 'confirmado' && (
            <div className="bg-indigo-50 border border-indigo-100 rounded-lg p-3 text-xs text-indigo-700">
              ⚡ Al confirmar, se crearán automáticamente las tareas de logística (vuelo, hotel, transporte).
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Select label="Becado" value={form.becado ? 'true' : 'false'}
              onChange={e => setForm(f => ({ ...f, becado: e.target.value === 'true' }))}
              options={[{ value: 'false', label: 'No' }, { value: 'true', label: 'Sí' }]} />
            <Select label="Quién cubre" value={form.quien_cubre || ''}
              onChange={e => setForm(f => ({ ...f, quien_cubre: e.target.value as any || undefined }))}
              options={[{ value: '', label: '—' }, { value: 'JV', label: 'JV' }, { value: 'Sociedad', label: 'Sociedad' }, { value: 'Auspiciante', label: 'Auspiciante' }]} />
          </div>
          <Textarea label="Notas" value={form.notas || ''} onChange={e => setForm(f => ({ ...f, notas: e.target.value }))} />
          <div className="flex justify-between pt-2">
            {editing && <Button variant="danger" size="sm" onClick={async () => { await remove(editing.id); setModal(false); }}>Eliminar</Button>}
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
