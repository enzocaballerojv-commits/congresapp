'use client';
import { useState } from 'react';
import { Truck, Plane, Hotel, Car, Package } from 'lucide-react';
import { useAppStore } from '@/store/app.store';
import { useLogistica } from '@/hooks/useData';
import { useFilters } from '@/hooks/useFilters';
import { FilterBar, type FilterDef } from '@/components/ui/FilterBar';
import { Badge, Button, Modal, Input, Select, Textarea, StatCard, EmptyState, Card, Spinner } from '@/components/ui';
import { LOGISTICA_ESTADOS, LOGISTICA_TIPO_ICON, formatDate } from '@/lib/utils';
import type { Logistica, EstadoLogistica, TipoLogistica } from '@/types';
import { cn } from '@/lib/utils';

const TIPO_ICONS: Record<TipoLogistica, React.ReactNode> = {
  vuelo:      <Plane className="w-4 h-4" />,
  hotel:      <Hotel className="w-4 h-4" />,
  transporte: <Car className="w-4 h-4" />,
  otro:       <Package className="w-4 h-4" />,
};

const TIPO_COLORS: Record<TipoLogistica, string> = {
  vuelo:      'bg-blue-50 text-blue-600',
  hotel:      'bg-purple-50 text-purple-600',
  transporte: 'bg-orange-50 text-orange-600',
  otro:       'bg-gray-50 text-gray-600',
};

const LOG_FILTERS: FilterDef[] = [
  { id: 'tipo', label: 'Tipo', type: 'select', options: [
    { value: 'vuelo', label: 'Vuelo' }, { value: 'hotel', label: 'Hotel' },
    { value: 'transporte', label: 'Transporte' }, { value: 'otro', label: 'Otro' },
  ]},
  { id: 'estado', label: 'Estado', type: 'select', options: Object.entries(LOGISTICA_ESTADOS).map(([v,c]) => ({ value: v, label: c.label })) },
  { id: 'responsable', label: 'Responsable', type: 'text' },
  { id: 'fecha', label: 'Fecha requerida', type: 'date_range' },
];

export default function LogisticaModule() {
  const { selectedCongress } = useAppStore();
  const { data, loading, update } = useLogistica(selectedCongress?.id);
  const { activeFilters, search, setSearch, addFilter, removeFilter, clearAll, applyFilters } = useFilters();
  const [editing, setEditing] = useState<Logistica | null>(null);
  const [form, setForm] = useState<Partial<Logistica>>({});
  const [saving, setSaving] = useState(false);


  const openEdit = (l: Logistica) => { setEditing(l); setForm({ ...l }); };

  const handleSave = async () => {
    if (!editing) return;
    setSaving(true);
    await update(editing.id, form as Partial<Logistica>);
    setSaving(false);
    setEditing(null);
  };

  if (!selectedCongress) return <EmptyState icon="🏛️" title="Seleccioná un congreso" />;

  const filtered = applyFilters(data, {
    tipo: (l, v) => l.tipo === v,
    estado: (l, v) => l.estado === v,
    responsable: (l, v) => (l.responsable || '').toLowerCase().includes(v.toLowerCase()),
    fecha: (l, v) => {
      const [from, to] = v.split('|');
      if (!l.fecha_requerida) return false;
      if (from && l.fecha_requerida < from) return false;
      if (to && l.fecha_requerida > to) return false;
      return true;
    },
  });

  const stats = {
    total: data.length,
    pendiente: data.filter(l => l.estado === 'pendiente').length,
    en_gestion: data.filter(l => l.estado === 'en_gestion').length,
    confirmado: data.filter(l => l.estado === 'confirmado').length,
  };

  // Group by disertante
  const byDisertante: Record<string, Logistica[]> = {};
  filtered.forEach(l => {
    const key = l.disertante_id;
    if (!byDisertante[key]) byDisertante[key] = [];
    byDisertante[key].push(l);
  });

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Logística</h1>
          <p className="text-sm text-gray-500 mt-0.5">Generada automáticamente al confirmar disertantes</p>
        </div>
        <div className="flex items-center gap-2">

  
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <StatCard label="Total" value={stats.total} icon={<Truck className="w-4 h-4" />} color="indigo" />
        <StatCard label="Pendiente" value={stats.pendiente} icon={<Truck className="w-4 h-4" />} color="orange" />
        <StatCard label="En gestión" value={stats.en_gestion} icon={<Truck className="w-4 h-4" />} color="blue" />
        <StatCard label="Confirmado" value={stats.confirmado} icon={<Truck className="w-4 h-4" />} color="green" />
      </div>

      {/* Filter bar */}
      <div className="bg-white border border-gray-100 rounded-xl px-4 py-2">
        <FilterBar
          filters={LOG_FILTERS}
          activeFilters={activeFilters}
          onAddFilter={addFilter}
          onRemoveFilter={removeFilter}
          onClearAll={clearAll}
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Buscar disertante, proveedor..."
        />
        {(activeFilters.length > 0 || search) && (
          <p className="text-xs text-gray-400 pb-1">{filtered.length} de {data.length} ítems</p>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Spinner /></div>
      ) : data.length === 0 ? (
        <EmptyState icon="✈️" title="Sin logística registrada"
          description="La logística se genera automáticamente cuando un disertante pasa a estado Confirmado." />
      ) : (
        <div className="space-y-4">
          {Object.entries(byDisertante).map(([disId, items]) => {
            const dis = items[0]?.disertante;
            const disNombre = dis ? `${(dis as any).nombre} ${(dis as any).apellido}` : 'Disertante';
            return (
              <Card key={disId}>
                <div className="px-5 py-3 border-b border-gray-50 bg-gray-50/50 rounded-t-xl">
                  <p className="text-sm font-semibold text-gray-800">👤 {disNombre}</p>
                </div>
                <div className="divide-y divide-gray-50">
                  {items.map(l => (
                    <div key={l.id} className="flex items-center gap-4 px-5 py-3.5 hover:bg-gray-50 transition-colors group">
                      <div className={cn('p-2 rounded-lg flex-shrink-0', TIPO_COLORS[l.tipo])}>
                        {TIPO_ICONS[l.tipo]}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium text-gray-800 capitalize">{l.tipo}</p>
                          <Badge className={LOGISTICA_ESTADOS[l.estado].color}>{LOGISTICA_ESTADOS[l.estado].label}</Badge>
                        </div>
                        <p className="text-xs text-gray-500 mt-0.5">{l.descripcion || '—'}</p>
                        <div className="flex items-center gap-3 mt-1">
                          {l.proveedor && <span className="text-xs text-gray-400">🏢 {l.proveedor}</span>}
                          {l.responsable && <span className="text-xs text-gray-400">👤 {l.responsable}</span>}
                          {l.fecha_requerida && <span className="text-xs text-gray-400">📅 {formatDate(l.fecha_requerida)}</span>}
                          {l.costo_estimado && <span className="text-xs text-gray-400">💲 ${l.costo_estimado.toLocaleString()}</span>}
                        </div>
                      </div>
                      <button onClick={() => openEdit(l)} className="opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button size="sm" variant="ghost">Gestionar</Button>
                      </button>
                    </div>
                  ))}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal open={!!editing} onClose={() => setEditing(null)} title="Gestionar logística">
        {editing && (
          <div className="space-y-4">
            <div className="bg-gray-50 rounded-lg p-3 text-sm text-gray-600">
              <span className="font-medium capitalize">{editing.tipo}</span> — {(editing.disertante as any)?.nombre} {(editing.disertante as any)?.apellido}
            </div>
            <Select label="Estado" value={form.estado || editing.estado}
              onChange={e => setForm(f => ({ ...f, estado: e.target.value as EstadoLogistica }))}
              options={Object.entries(LOGISTICA_ESTADOS).map(([v, c]) => ({ value: v, label: c.label }))}
            />
            <div className="grid grid-cols-2 gap-3">
              <Input label="Proveedor" value={form.proveedor || ''} onChange={e => setForm(f => ({ ...f, proveedor: e.target.value }))} placeholder="Ej: Latam, NH Hotel..." />
              <Input label="Responsable" value={form.responsable || ''} onChange={e => setForm(f => ({ ...f, responsable: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input label="Fecha requerida" type="date" value={form.fecha_requerida || ''} onChange={e => setForm(f => ({ ...f, fecha_requerida: e.target.value }))} />
              <Input label="Costo estimado (USD)" type="number" value={form.costo_estimado || ''} onChange={e => setForm(f => ({ ...f, costo_estimado: +e.target.value }))} />
            </div>
            <Textarea label="Notas" value={form.notas || ''} onChange={e => setForm(f => ({ ...f, notas: e.target.value }))} />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => setEditing(null)}>Cancelar</Button>
              <Button variant="primary" loading={saving} onClick={handleSave}>Guardar</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
