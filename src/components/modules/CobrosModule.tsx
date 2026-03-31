'use client';
import { useState } from 'react';
import { DollarSign, TrendingUp, Clock, CheckCircle } from 'lucide-react';
import { useAppStore } from '@/store/app.store';
import { useCobros } from '@/hooks/useData';
import { useFilters } from '@/hooks/useFilters';
import { FilterBar, type FilterDef } from '@/components/ui/FilterBar';
import { Badge, Button, Modal, Input, Select, Textarea, StatCard, EmptyState, Card, Spinner } from '@/components/ui';
import { COBRO_ESTADOS, formatDate } from '@/lib/utils';
import type { Cobro, EstadoCobro } from '@/types';

const COBROS_FILTERS: FilterDef[] = [
  { id: 'estado', label: 'Estado', type: 'select', options: Object.entries(COBRO_ESTADOS).map(([v,c]) => ({ value: v, label: c.label })) },
  { id: 'monto', label: 'Monto USD', type: 'number_range' },
  { id: 'fecha_pago', label: 'Fecha de pago', type: 'date_range' },
];

export default function CobrosModule() {
  const { selectedCongress } = useAppStore();
  const { data, loading, update } = useCobros(selectedCongress?.id);
  const { activeFilters, search, setSearch, addFilter, removeFilter, clearAll, applyFilters } = useFilters();
  const [editing, setEditing] = useState<Cobro | null>(null);
  const [form, setForm] = useState<Partial<Cobro>>({});
  const [saving, setSaving] = useState(false);


  const openEdit = (c: Cobro) => { setEditing(c); setForm({ ...c }); };

  const handleSave = async () => {
    if (!editing) return;
    setSaving(true);
    await update(editing.id, form as Partial<Cobro>);
    setSaving(false);
    setEditing(null);
  };

  if (!selectedCongress) return <EmptyState icon="🏛️" title="Seleccioná un congreso" />;

  const filtered = applyFilters(data, {
    estado: (c, v) => c.estado === v,
    monto: (c, v) => {
      const [min, max] = v.split('|').map(Number);
      if (min && max) return c.monto_usd >= min && c.monto_usd <= max;
      if (min) return c.monto_usd >= min;
      if (max) return c.monto_usd <= max;
      return true;
    },
    fecha_pago: (c, v) => {
      const [from, to] = v.split('|');
      if (!c.fecha_pago) return false;
      if (from && c.fecha_pago < from) return false;
      if (to && c.fecha_pago > to) return false;
      return true;
    },
  });
  const totalFacturado = data.reduce((s, c) => s + c.monto_usd, 0);
  const totalPagado = data.filter(c => c.estado === 'pagado').reduce((s, c) => s + c.monto_usd, 0);
  const pendiente = data.filter(c => c.estado === 'pendiente').length;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Cobros</h1>
          <p className="text-sm text-gray-500 mt-0.5">Generados automáticamente al seleccionar stand</p>
        </div>

      </div>

      <div className="grid grid-cols-4 gap-4">
        <StatCard label="Total cobros" value={data.length} icon={<DollarSign className="w-4 h-4" />} color="indigo" />
        <StatCard label="Monto total" value={`$${totalFacturado.toLocaleString()}`} icon={<TrendingUp className="w-4 h-4" />} color="blue" sub="USD comprometido" />
        <StatCard label="Monto cobrado" value={`$${totalPagado.toLocaleString()}`} icon={<CheckCircle className="w-4 h-4" />} color="green" sub="USD pagado" />
        <StatCard label="Pendientes" value={pendiente} icon={<Clock className="w-4 h-4" />} color="orange" />
      </div>

      {/* Filter bar */}
      <div className="bg-white border border-gray-100 rounded-xl px-4 py-2">
        <FilterBar
          filters={COBROS_FILTERS}
          activeFilters={activeFilters}
          onAddFilter={addFilter}
          onRemoveFilter={removeFilter}
          onClearAll={clearAll}
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Buscar empresa o concepto..."
        />
        {(activeFilters.length > 0 || search) && (
          <p className="text-xs text-gray-400 pb-1">{filtered.length} de {data.length} cobros</p>
        )}
      </div>

      {/* Progress bar */}
      <Card className="p-5">
        <div className="flex justify-between text-xs text-gray-500 mb-2">
          <span>Progreso de cobros</span>
          <span>{totalFacturado > 0 ? Math.round((totalPagado / totalFacturado) * 100) : 0}% cobrado</span>
        </div>
        <div className="w-full bg-gray-100 rounded-full h-3">
          <div
            className="bg-green-500 h-3 rounded-full transition-all"
            style={{ width: `${totalFacturado > 0 ? (totalPagado / totalFacturado) * 100 : 0}%` }}
          />
        </div>
        <div className="flex justify-between text-xs text-gray-400 mt-1">
          <span>$0</span>
          <span>${totalFacturado.toLocaleString()} USD</span>
        </div>
      </Card>

      {loading ? (
        <div className="flex justify-center py-20"><Spinner /></div>
      ) : data.length === 0 ? (
        <EmptyState icon="💰" title="Sin cobros registrados"
          description="Los cobros se generan automáticamente cuando un auspiciante selecciona su stand." />
      ) : (
        <Card>
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>{['Empresa', 'Concepto', 'Monto (USD)', 'Estado', 'Factura', 'Fecha pago', ''].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">{h}</th>
              ))}</tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map(c => (
                <tr key={c.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 font-medium text-gray-900">{(c.auspiciante as any)?.empresa || '—'}</td>
                  <td className="px-4 py-3 text-gray-600">{c.concepto}</td>
                  <td className="px-4 py-3 font-semibold text-gray-900">${c.monto_usd.toLocaleString()}</td>
                  <td className="px-4 py-3">
                    <Badge className={COBRO_ESTADOS[c.estado].color}>{COBRO_ESTADOS[c.estado].label}</Badge>
                  </td>
                  <td className="px-4 py-3 text-gray-500">{c.numero_factura || '—'}</td>
                  <td className="px-4 py-3 text-gray-500">{formatDate(c.fecha_pago)}</td>
                  <td className="px-4 py-3">
                    <Button size="sm" variant="ghost" onClick={() => openEdit(c)}>Gestionar</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <Modal open={!!editing} onClose={() => setEditing(null)} title="Gestionar cobro">
        {editing && (
          <div className="space-y-4">
            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-sm font-medium text-gray-800">{(editing.auspiciante as any)?.empresa}</p>
              <p className="text-xs text-gray-500">{editing.concepto} — <strong>${editing.monto_usd.toLocaleString()} USD</strong></p>
            </div>
            <Select label="Estado" value={form.estado || editing.estado}
              onChange={e => setForm(f => ({ ...f, estado: e.target.value as EstadoCobro }))}
              options={Object.entries(COBRO_ESTADOS).map(([v, c]) => ({ value: v, label: c.label }))}
            />
            <div className="grid grid-cols-2 gap-3">
              <Input label="Nro. Factura" value={form.numero_factura || ''} onChange={e => setForm(f => ({ ...f, numero_factura: e.target.value }))} />
              <Input label="Fecha factura" type="date" value={form.fecha_factura || ''} onChange={e => setForm(f => ({ ...f, fecha_factura: e.target.value }))} />
            </div>
            <Input label="Fecha de pago" type="date" value={form.fecha_pago || ''} onChange={e => setForm(f => ({ ...f, fecha_pago: e.target.value }))} />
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
