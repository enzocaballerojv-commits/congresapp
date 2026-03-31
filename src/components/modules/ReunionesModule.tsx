'use client';
import { useState } from 'react';
import { Plus, Calendar, MessageSquare, CheckSquare, ChevronDown, ChevronRight } from 'lucide-react';
import { useAppStore } from '@/store/app.store';
import { useReuniones } from '@/hooks/useData';
import { Button, Modal, Input, Textarea, EmptyState, Card, Spinner, Badge } from '@/components/ui';
import { formatDate } from '@/lib/utils';
import type { Reunion, ReunionComentario } from '@/types';
import { cn } from '@/lib/utils';

export default function ReunionesModule() {
  const { selectedCongress } = useAppStore();
  const { data, loading, create, addComentario, updateComentario } = useReuniones(selectedCongress?.id);
  const [openReunion, setOpenReunion] = useState<string | null>(null);
  const [modalReunion, setModalReunion] = useState(false);
  const [formReunion, setFormReunion] = useState<Partial<Reunion>>({});
  const [comentarioTexto, setComentarioTexto] = useState('');
  const [comentarioAutor, setComentarioAutor] = useState('');
  const [esTarea, setEsTarea] = useState(false);
  const [tareaAsignada, setTareaAsignada] = useState('');
  const [saving, setSaving] = useState(false);
  const [savingComentario, setSavingComentario] = useState(false);

  const handleCreateReunion = async () => {
    if (!selectedCongress || !formReunion.titulo || !formReunion.fecha) return;
    setSaving(true);
    await create({ ...formReunion, congreso_id: selectedCongress.id } as Omit<Reunion, 'id' | 'created_at'>);
    setSaving(false);
    setModalReunion(false);
    setFormReunion({});
  };

  const handleAddComentario = async (reunionId: string) => {
    if (!comentarioTexto.trim() || !comentarioAutor.trim()) return;
    setSavingComentario(true);
    await addComentario({
      reunion_id: reunionId,
      autor: comentarioAutor,
      contenido: comentarioTexto,
      es_tarea: esTarea,
      tarea_asignada_a: esTarea ? tareaAsignada : undefined,
      tarea_estado: 'pendiente',
    });
    setComentarioTexto('');
    setEsTarea(false);
    setTareaAsignada('');
    setSavingComentario(false);
  };

  const toggleTareaEstado = async (c: ReunionComentario) => {
    const next = c.tarea_estado === 'completada' ? 'pendiente' : 'completada';
    await updateComentario(c.id, { tarea_estado: next });
  };

  if (!selectedCongress) return <EmptyState icon="🏛️" title="Seleccioná un congreso" />;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Reuniones</h1>
          <p className="text-sm text-gray-500 mt-0.5">Registro de actas y tareas del congreso</p>
        </div>
        <Button variant="primary" icon={<Plus className="w-4 h-4" />} onClick={() => setModalReunion(true)}>
          Nueva reunión
        </Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Spinner /></div>
      ) : data.length === 0 ? (
        <EmptyState icon="📋" title="Sin reuniones" description="Registrá las reuniones del congreso para llevar un historial de actas y tareas." action={<Button variant="primary" icon={<Plus className="w-4 h-4" />} onClick={() => setModalReunion(true)}>Nueva reunión</Button>} />
      ) : (
        <div className="space-y-3">
          {data.map(reunion => {
            const isOpen = openReunion === reunion.id;
            const tareas = (reunion.comentarios || []).filter(c => c.es_tarea);
            const comentarios = reunion.comentarios || [];
            return (
              <Card key={reunion.id} className="overflow-hidden">
                {/* Header */}
                <button
                  onClick={() => setOpenReunion(isOpen ? null : reunion.id)}
                  className="w-full flex items-center gap-4 px-5 py-4 hover:bg-gray-50 transition-colors text-left"
                >
                  <div className="p-2 bg-indigo-50 rounded-lg flex-shrink-0">
                    <Calendar className="w-4 h-4 text-indigo-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-gray-900">{reunion.titulo}</p>
                      {tareas.length > 0 && (
                        <Badge className="bg-orange-100 text-orange-700">{tareas.filter(t => t.tarea_estado !== 'completada').length} tareas</Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-3 mt-0.5">
                      <span className="text-xs text-gray-500">📅 {formatDate(reunion.fecha)}</span>
                      {reunion.lugar && <span className="text-xs text-gray-500">📍 {reunion.lugar}</span>}
                      {reunion.tema && <span className="text-xs text-gray-400 truncate">{reunion.tema}</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0">
                    <span className="text-xs text-gray-400 flex items-center gap-1">
                      <MessageSquare className="w-3.5 h-3.5" /> {comentarios.length}
                    </span>
                    {isOpen ? <ChevronDown className="w-4 h-4 text-gray-400" /> : <ChevronRight className="w-4 h-4 text-gray-400" />}
                  </div>
                </button>

                {/* Expanded */}
                {isOpen && (
                  <div className="border-t border-gray-100">
                    {/* Comment log */}
                    <div className="px-5 py-4 space-y-3 max-h-80 overflow-y-auto">
                      {comentarios.length === 0 && (
                        <p className="text-xs text-gray-400 text-center py-4">Sin comentarios aún. Registrá el primer punto del acta.</p>
                      )}
                      {comentarios.map(c => (
                        <div key={c.id} className={cn(
                          'rounded-lg p-3 text-sm',
                          c.es_tarea ? 'bg-orange-50 border border-orange-100' : 'bg-gray-50'
                        )}>
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <span className="text-xs font-semibold text-gray-700">{c.autor}</span>
                                <span className="text-xs text-gray-400">{new Date(c.created_at).toLocaleString('es-PY', { dateStyle: 'short', timeStyle: 'short' })}</span>
                                {c.es_tarea && (
                                  <Badge className={c.tarea_estado === 'completada' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}>
                                    {c.tarea_estado === 'completada' ? '✓ Completada' : '⬜ Tarea'}
                                  </Badge>
                                )}
                              </div>
                              <p className={cn('text-gray-700', c.es_tarea && c.tarea_estado === 'completada' && 'line-through text-gray-400')}>
                                {c.contenido}
                              </p>
                              {c.es_tarea && c.tarea_asignada_a && (
                                <p className="text-xs text-orange-600 mt-1">→ Asignada a: {c.tarea_asignada_a}</p>
                              )}
                            </div>
                            {c.es_tarea && (
                              <button onClick={() => toggleTareaEstado(c)} className="flex-shrink-0 p-1 hover:bg-orange-100 rounded transition-colors">
                                <CheckSquare className={cn('w-4 h-4', c.tarea_estado === 'completada' ? 'text-green-500' : 'text-gray-400')} />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Add comment form */}
                    <div className="border-t border-gray-100 px-5 py-4 bg-gray-50/50">
                      <p className="text-xs font-medium text-gray-600 mb-3">Agregar al acta</p>
                      <div className="grid grid-cols-3 gap-2 mb-2">
                        <input
                          placeholder="Tu nombre"
                          value={comentarioAutor}
                          onChange={e => setComentarioAutor(e.target.value)}
                          className="col-span-1 px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                        />
                        <textarea
                          placeholder="Comentario o punto del acta..."
                          value={comentarioTexto}
                          onChange={e => setComentarioTexto(e.target.value)}
                          rows={1}
                          className="col-span-2 px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 resize-none"
                        />
                      </div>
                      <div className="flex items-center gap-3">
                        <label className="flex items-center gap-1.5 text-xs text-gray-600 cursor-pointer select-none">
                          <input type="checkbox" checked={esTarea} onChange={e => setEsTarea(e.target.checked)} className="rounded" />
                          Es tarea
                        </label>
                        {esTarea && (
                          <input
                            placeholder="Asignar a..."
                            value={tareaAsignada}
                            onChange={e => setTareaAsignada(e.target.value)}
                            className="flex-1 px-3 py-1.5 text-xs border border-gray-200 rounded-lg bg-white focus:outline-none"
                          />
                        )}
                        <Button size="sm" variant="primary" loading={savingComentario} onClick={() => handleAddComentario(reunion.id)} className="ml-auto">
                          Registrar
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <Modal open={modalReunion} onClose={() => setModalReunion(false)} title="Nueva reunión">
        <div className="space-y-4">
          <Input label="Título *" value={formReunion.titulo || ''} onChange={e => setFormReunion(f => ({ ...f, titulo: e.target.value }))} placeholder="Ej: Reunión de coordinación #3" />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Fecha *" type="date" value={formReunion.fecha || ''} onChange={e => setFormReunion(f => ({ ...f, fecha: e.target.value }))} />
            <Input label="Lugar" value={formReunion.lugar || ''} onChange={e => setFormReunion(f => ({ ...f, lugar: e.target.value }))} placeholder="Sala, Zoom, etc." />
          </div>
          <Textarea label="Tema / agenda" value={formReunion.tema || ''} onChange={e => setFormReunion(f => ({ ...f, tema: e.target.value }))} placeholder="Temas a tratar..." />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalReunion(false)}>Cancelar</Button>
            <Button variant="primary" loading={saving} onClick={handleCreateReunion}>Crear reunión</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
