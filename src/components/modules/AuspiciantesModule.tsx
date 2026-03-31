'use client';
import { useState } from 'react';
import { Plus, Briefcase, LayoutGrid, Table2, DollarSign } from 'lucide-react';
import { useAppStore } from '@/store/app.store';
import { useAuspiciantes } from '@/hooks/useData';
import { useFilters } from '@/hooks/useFilters';
import { FilterBar, type FilterDef } from '@/components/ui/FilterBar';
import { KanbanBoard } from '@/components/KanbanBoard';
import { Badge, Button, Modal, Input, Select, Textarea, StatCard, EmptyState, Card, Spinner } from '@/components/ui';
import { AUSPICIANTE_ESTADOS, CATEGORIA_CONFIG } from '@/lib/utils';
import type { Auspiciante, EstadoAuspiciante, CategoriaAuspiciante } from '@/types';

const FILTERS: FilterDef[] = [
  { id: 'estado', label: 'Estado', type: 'select', options: Object.entries(AUSPICIANTE_ESTADOS).map(([v, c]) => ({ value: v, label: c.label })) },
  { id: 'categoria', label: 'Categoría', type: 'select', options: [
    { value: 'Diamante', label: 'Diamante' }, { value: 'Oro', label: 'Oro' }, { value: 'Bronce', label: 'Bronce' },
  ]},
  { id: 'tipo', label: 'Tipo', type: 'select', options: [
    { value: 'Médico', label: 'Médico' }, { value: 'No médico', label: 'No médico' },
  ]},
  { id: 'simposio', label: 'Simposio', type: 'select', options: [
    { value: 'true', label: 'Con simposio' }, { value: 'false', label: 'Sin simposio' },
  ]},
  { id: 'monto', label: 'Monto USD', type: 'number_range' },
];

const PIPELINE_COLS: { id: EstadoAuspiciante; label: string; dotColor: string }[] = [
  { id: 'invitacion_enviada',  label: 'Invitación enviada',  dotColor: 'bg-gray-400' },
  { id: 'esperando_respuesta', label: 'Esp. respuesta',      dotColor: 'bg-yellow-400' },
  { id: 'interesado',          label: 'Interesado',          dotColor: 'bg-blue-400' },
  { id: 'stand_seleccionado',  label: 'Stand seleccionado',  dotColor: 'bg-purple-400' },
  { id: 'confirmado',          label: 'Confirmado',          dotColor: 'bg-green-400' },
  { id: 'facturado',           label: 'Facturado',           dotColor: 'bg-orange-400' },
  { id: 'pagado',              label: 'Pagado',              dotColor: 'bg-emerald-400' },
];

const EMPTY_FORM = (): Partial<Auspiciante> => ({
  empresa: '', tipo: 'Médico', categoria: undefined, encargado_nombre: '',
  encargado_email: '', encargado_telefono: '', estado: 'invitacion_enviada',
  nro_stand: undefined, monto_usd: undefined, tiene_simposio: false, becas_cantidad: 0, notas: '',
});

export default function AuspiciantesModule() {
  const { selectedCongress } = useAppStore();
  const { data, loading, create, update, remove } = useAuspiciantes(selectedCongress?.id);
  const { activeFilters, search, setSearch, addFilter, removeFilter, clearAll, applyFilters } = useFilters();
  const [view, setView] = useState<'kanban' | 'table'>('kanban');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<Auspiciante | null>(null);
  const [form, setForm] = useState<Partial<Auspiciante>>(EMPTY_FORM());
  const [saving, setSaving] = useState(false);

  const openCreate = () => { setEditing(null); setForm(EMPTY_FORM()); setModal(true); };
  const openEdit = (a: Auspiciante) => { setEditing(a); setForm({ ...a }); setModal(true); };

  const handleSave = async () => {
    if (!selectedCongress || !form.empresa) return;
    setSaving(true);
    if (editing) await update(editing.id, form as Partial<Auspiciante>);
    else await create({ ...form, congreso_id: selectedCongress.id } as Omit<Auspiciante, 'id' | 'created_at' | 'updated_at'>);
    setSaving(false);
    setModal(false);
  };

  const handleMove = async (itemId: string, _from: string, toCol: string) => {
    await update(itemId, { estado: toCol as EstadoAuspiciante });
  };

  if (!selectedCongress) return <EmptyState icon="🏛️" title="Seleccioná un congreso" />;

  const filtered = applyFilters(data, {
    estado: (a, v) => a.estado === v,
    categoria: (a, v) => a.categoria === v,
    tipo: (a, v) => a.tipo === v,
    simposio: (a, v) => a.tiene_simposio === (v === 'true'),
    monto: (a, v) => {
      const [min, max] = v.split('|').map(Number);
      const m = a.monto_usd || 0;
      if (min && max) return m >= min && m <= max;
      if (min) return m >= min;
      if (max) return m <= max;
      return true;
    },
  });

  const confirmed = data.filter(a => ['confirmado','facturado','pagado'].includes(a.estado));
  const totalMonto = confirmed.reduce((s, a) => s + (a.monto_usd || 0), 0);
  const pagados = data.filter(a => a.estado === 'pagado');

  const kanbanColumns = PIPELINE_COLS.map(col => ({
    id: col.id, label: col.label, color: col.dotColor,
    items: filtered.filter(a => a.estado === col.id).map(a => ({
      id: a.id,
      title: a.empresa,
      subtitle: [a.encargado_nombre, a.categoria].filter(Boolean).join(' · '),
      tags: [
        ...(a.categoria ? [{ label: a.categoria, color: a.categoria === 'Diamante' ? 'bg-blue-100 text-blue-700' : a.categoria === 'Oro' ? 'bg-yellow-100 text-yellow-700' : 'bg-orange-100 text-orange-700' }] : []),
        ...(a.nro_stand ? [{ label: `Stand #${a.nro_stand}`, color: 'bg-gray-100 text-gray-600' }] : []),
      ],
      meta: a.monto_usd ? `$${a.monto_usd.toLocaleString()} USD` : undefined,
      onClick: () => openEdit(a),
    })),
  }));

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Auspiciantes</h1>
          <p className="text-sm text-gray-500 mt-0.5">{selectedCongress.nombre}</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex bg-gray-100 rounded-lg p-1">
            <button onClick={() => setView('kanban')} className={`p-1.5 rounded-md transition-colors ${view === 'kanban' ? 'bg-white shadow-sm' : 'hover:bg-gray-200'}`}><LayoutGrid className="w-4 h-4 text-gray-600" /></button>
            <button onClick={() => setView('table')} className={`p-1.5 rounded-md transition-colors ${view === 'table' ? 'bg-white shadow-sm' : 'hover:bg-gray-200'}`}><Table2 className="w-4 h-4 text-gray-600" /></button>
          </div>
          <Button variant="primary" icon={<Plus className="w-4 h-4" />} onClick={openCreate}>Nuevo auspiciante</Button>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <StatCard label="Total" value={data.length} icon={<Briefcase className="w-4 h-4" />} color="indigo" />
        <StatCard label="Confirmados" value={confirmed.length} icon={<Briefcase className="w-4 h-4" />} color="green" />
        <StatCard label="Monto comprometido" value={`$${totalMonto.toLocaleString()}`} icon={<DollarSign className="w-4 h-4" />} color="blue" sub="USD" />
        <StatCard label="Pagados" value={pagados.length} icon={<DollarSign className="w-4 h-4" />} color="green" />
      </div>

      {/* Pipeline steps */}
      <div className="flex items-center gap-0 overflow-x-auto">
        {PIPELINE_COLS.map((col, i) => {
          const count = data.filter(a => a.estado === col.id).length;
          return (
            <div key={col.id} className="flex items-center">
              <div className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-full ${count > 0 ? 'bg-indigo-100 text-indigo-700' : 'bg-gray-100 text-gray-400'}`}>
                <span>{count}</span><span>{col.label}</span>
              </div>
              {i < PIPELINE_COLS.length - 1 && <div className="w-4 h-0.5 bg-gray-200 mx-0.5" />}
            </div>
          );
        })}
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
          searchPlaceholder="Buscar empresa o encargado..."
        />
        {(activeFilters.length > 0 || search) && (
          <p className="text-xs text-gray-400 pb-1">{filtered.length} de {data.length} auspiciantes</p>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Spinner /></div>
      ) : filtered.length === 0 ? (
        <EmptyState icon="🤝" title={data.length === 0 ? "Sin auspiciantes" : "Sin resultados"} description={data.length === 0 ? "Agregá el primer auspiciante." : "Probá con otros filtros."} action={data.length === 0 ? <Button variant="primary" icon={<Plus className="w-4 h-4" />} onClick={openCreate}>Agregar</Button> : undefined} />
      ) : view === 'kanban' ? (
        <KanbanBoard columns={kanbanColumns} onMoveItem={handleMove} />
      ) : (
        <Card>
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>{['Empresa', 'Encargado', 'Categoría', 'Stand', 'Monto', 'Estado', ''].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">{h}</th>
              ))}</tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map(a => (
                <tr key={a.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 font-medium text-gray-900">{a.empresa}</td>
                  <td className="px-4 py-3 text-gray-500">{a.encargado_nombre || '—'}</td>
                  <td className="px-4 py-3">{a.categoria ? <Badge className={`${CATEGORIA_CONFIG[a.categoria].bg} ${CATEGORIA_CONFIG[a.categoria].color}`}>{a.categoria}</Badge> : <span className="text-gray-400">—</span>}</td>
                  <td className="px-4 py-3 text-gray-500">{a.nro_stand ? `#${a.nro_stand}` : '—'}</td>
                  <td className="px-4 py-3 font-medium">{a.monto_usd ? `$${a.monto_usd.toLocaleString()}` : '—'}</td>
                  <td className="px-4 py-3"><Badge className={AUSPICIANTE_ESTADOS[a.estado].color}>{AUSPICIANTE_ESTADOS[a.estado].label}</Badge></td>
                  <td className="px-4 py-3"><Button size="sm" variant="ghost" onClick={() => openEdit(a)}>Editar</Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <Modal open={modal} onClose={() => setModal(false)} title={editing ? 'Editar auspiciante' : 'Nuevo auspiciante'} width="max-w-2xl">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input label="Empresa *" value={form.empresa || ''} onChange={e => setForm(f => ({ ...f, empresa: e.target.value }))} />
            <Select label="Tipo" value={form.tipo || 'Médico'} onChange={e => setForm(f => ({ ...f, tipo: e.target.value as any }))} options={[{ value: 'Médico', label: 'Médico' }, { value: 'No médico', label: 'No médico' }]} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Input label="Encargado" value={form.encargado_nombre || ''} onChange={e => setForm(f => ({ ...f, encargado_nombre: e.target.value }))} />
            <Input label="Email" type="email" value={form.encargado_email || ''} onChange={e => setForm(f => ({ ...f, encargado_email: e.target.value }))} />
            <Input label="Teléfono" value={form.encargado_telefono || ''} onChange={e => setForm(f => ({ ...f, encargado_telefono: e.target.value }))} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Select label="Categoría" value={form.categoria || ''} onChange={e => setForm(f => ({ ...f, categoria: e.target.value as CategoriaAuspiciante || undefined }))} options={[{ value: '', label: '—' }, { value: 'Diamante', label: 'Diamante' }, { value: 'Oro', label: 'Oro' }, { value: 'Bronce', label: 'Bronce' }]} />
            <Input label="Nro. Stand" type="number" value={form.nro_stand || ''} onChange={e => setForm(f => ({ ...f, nro_stand: +e.target.value || undefined }))} />
            <Input label="Monto (USD)" type="number" value={form.monto_usd || ''} onChange={e => setForm(f => ({ ...f, monto_usd: +e.target.value || undefined }))} />
          </div>
          <Select label="Estado del pipeline" value={form.estado || 'invitacion_enviada'} onChange={e => setForm(f => ({ ...f, estado: e.target.value as EstadoAuspiciante }))} options={Object.entries(AUSPICIANTE_ESTADOS).map(([v, c]) => ({ value: v, label: c.label }))} />
          {form.estado === 'stand_seleccionado' && (
            <div className="bg-indigo-50 border border-indigo-100 rounded-lg p-3 text-xs text-indigo-700">
              ⚡ Al guardar se creará automáticamente un registro de cobro y una tarea de seguimiento.
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Select label="Simposio" value={form.tiene_simposio ? 'true' : 'false'} onChange={e => setForm(f => ({ ...f, tiene_simposio: e.target.value === 'true' }))} options={[{ value: 'false', label: 'No' }, { value: 'true', label: 'Sí' }]} />
            <Input label="Cantidad de becas" type="number" value={form.becas_cantidad || 0} onChange={e => setForm(f => ({ ...f, becas_cantidad: +e.target.value }))} />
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
