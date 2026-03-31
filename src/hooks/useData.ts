'use client';
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import type {
  Congreso, Sociedad, Disertante, Auspiciante,
  Logistica, Tarea, Reunion, ReunionComentario, Cobro
} from '@/types';
import toast from 'react-hot-toast';

// ─── CONGRESOS ────────────────────────────────────────────
export function useCongresos() {
  const [data, setData] = useState<Congreso[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    setLoading(true);
    const { data: rows, error } = await supabase
      .from('congresos')
      .select('*, sociedad:sociedades(*)')
      .order('fecha_inicio', { ascending: false });
    if (error) toast.error('Error cargando congresos');
    else setData(rows as Congreso[]);
    setLoading(false);
  }, []);

  useEffect(() => { fetch(); }, [fetch]);
  return { data, loading, refetch: fetch };
}

export function useSociedades() {
  const [data, setData] = useState<Sociedad[]>([]);
  useEffect(() => {
    supabase.from('sociedades').select('*').order('nombre')
      .then(({ data: rows }) => setData(rows || []));
  }, []);
  return { data };
}

// ─── DISERTANTES ─────────────────────────────────────────
export function useDisertantes(congresoId?: string) {
  const [data, setData] = useState<Disertante[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    if (!congresoId) { setData([]); setLoading(false); return; }
    setLoading(true);
    const { data: rows, error } = await supabase
      .from('disertantes')
      .select('*')
      .eq('congreso_id', congresoId)
      .order('apellido');
    if (error) toast.error('Error cargando disertantes');
    else setData(rows as Disertante[]);
    setLoading(false);
  }, [congresoId]);

  useEffect(() => { fetch(); }, [fetch]);

  const update = async (id: string, updates: Partial<Disertante>) => {
    const { error } = await supabase.from('disertantes').update(updates).eq('id', id);
    if (error) { toast.error('Error al actualizar'); return false; }
    toast.success('Disertante actualizado');
    await fetch();
    return true;
  };

  const create = async (row: Omit<Disertante, 'id' | 'created_at' | 'updated_at'>) => {
    const { error } = await supabase.from('disertantes').insert(row);
    if (error) { toast.error('Error al crear disertante'); return false; }
    toast.success('Disertante agregado');
    await fetch();
    return true;
  };

  const remove = async (id: string) => {
    const { error } = await supabase.from('disertantes').delete().eq('id', id);
    if (error) { toast.error('Error al eliminar'); return false; }
    toast.success('Eliminado');
    await fetch();
    return true;
  };

  return { data, loading, refetch: fetch, update, create, remove };
}

// ─── LOGÍSTICA ───────────────────────────────────────────
export function useLogistica(congresoId?: string) {
  const [data, setData] = useState<Logistica[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    if (!congresoId) { setData([]); setLoading(false); return; }
    setLoading(true);
    const { data: rows } = await supabase
      .from('logistica')
      .select('*, disertante:disertantes(nombre, apellido)')
      .eq('congreso_id', congresoId)
      .order('created_at', { ascending: false });
    setData((rows || []) as Logistica[]);
    setLoading(false);
  }, [congresoId]);

  useEffect(() => { fetch(); }, [fetch]);

  const update = async (id: string, updates: Partial<Logistica>) => {
    const { error } = await supabase.from('logistica').update(updates).eq('id', id);
    if (error) { toast.error('Error al actualizar logística'); return false; }
    toast.success('Logística actualizada');
    await fetch();
    return true;
  };

  return { data, loading, refetch: fetch, update };
}

// ─── AUSPICIANTES ─────────────────────────────────────────
export function useAuspiciantes(congresoId?: string) {
  const [data, setData] = useState<Auspiciante[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    if (!congresoId) { setData([]); setLoading(false); return; }
    setLoading(true);
    const { data: rows } = await supabase
      .from('auspiciantes')
      .select('*')
      .eq('congreso_id', congresoId)
      .order('empresa');
    setData((rows || []) as Auspiciante[]);
    setLoading(false);
  }, [congresoId]);

  useEffect(() => { fetch(); }, [fetch]);

  const update = async (id: string, updates: Partial<Auspiciante>) => {
    const { error } = await supabase.from('auspiciantes').update(updates).eq('id', id);
    if (error) { toast.error('Error al actualizar'); return false; }
    toast.success('Auspiciante actualizado');
    await fetch();
    return true;
  };

  const create = async (row: Omit<Auspiciante, 'id' | 'created_at' | 'updated_at'>) => {
    const { error } = await supabase.from('auspiciantes').insert(row);
    if (error) { toast.error('Error al crear auspiciante'); return false; }
    toast.success('Auspiciante agregado');
    await fetch();
    return true;
  };

  const remove = async (id: string) => {
    const { error } = await supabase.from('auspiciantes').delete().eq('id', id);
    if (error) { toast.error('Error al eliminar'); return false; }
    toast.success('Eliminado');
    await fetch();
    return true;
  };

  return { data, loading, refetch: fetch, update, create, remove };
}

// ─── COBROS ──────────────────────────────────────────────
export function useCobros(congresoId?: string) {
  const [data, setData] = useState<Cobro[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    if (!congresoId) { setData([]); setLoading(false); return; }
    setLoading(true);
    const { data: rows } = await supabase
      .from('cobros')
      .select('*, auspiciante:auspiciantes(empresa, categoria)')
      .eq('congreso_id', congresoId)
      .order('created_at', { ascending: false });
    setData((rows || []) as Cobro[]);
    setLoading(false);
  }, [congresoId]);

  useEffect(() => { fetch(); }, [fetch]);

  const update = async (id: string, updates: Partial<Cobro>) => {
    const { error } = await supabase.from('cobros').update(updates).eq('id', id);
    if (error) { toast.error('Error al actualizar cobro'); return false; }
    toast.success('Cobro actualizado');
    await fetch();
    return true;
  };

  return { data, loading, refetch: fetch, update };
}

// ─── TAREAS ───────────────────────────────────────────────
export function useTareas(congresoId?: string) {
  const [data, setData] = useState<Tarea[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    if (!congresoId) { setData([]); setLoading(false); return; }
    setLoading(true);
    const { data: rows } = await supabase
      .from('tareas')
      .select('*')
      .eq('congreso_id', congresoId)
      .order('prioridad', { ascending: false })
      .order('fecha_limite', { ascending: true });
    setData((rows || []) as Tarea[]);
    setLoading(false);
  }, [congresoId]);

  useEffect(() => { fetch(); }, [fetch]);

  const update = async (id: string, updates: Partial<Tarea>) => {
    const { error } = await supabase.from('tareas').update(updates).eq('id', id);
    if (error) { toast.error('Error al actualizar tarea'); return false; }
    await fetch();
    return true;
  };

  const create = async (row: Omit<Tarea, 'id' | 'created_at' | 'updated_at'>) => {
    const { error } = await supabase.from('tareas').insert(row);
    if (error) { toast.error('Error al crear tarea'); return false; }
    toast.success('Tarea creada');
    await fetch();
    return true;
  };

  const remove = async (id: string) => {
    const { error } = await supabase.from('tareas').delete().eq('id', id);
    if (error) { toast.error('Error'); return false; }
    await fetch();
    return true;
  };

  return { data, loading, refetch: fetch, update, create, remove };
}

// ─── REUNIONES ────────────────────────────────────────────
export function useReuniones(congresoId?: string) {
  const [data, setData] = useState<Reunion[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    if (!congresoId) { setData([]); setLoading(false); return; }
    setLoading(true);
    const { data: rows } = await supabase
      .from('reuniones')
      .select('*, comentarios:reunion_comentarios(*)')
      .eq('congreso_id', congresoId)
      .order('fecha', { ascending: false });
    setData((rows || []) as Reunion[]);
    setLoading(false);
  }, [congresoId]);

  useEffect(() => { fetch(); }, [fetch]);

  const create = async (row: Omit<Reunion, 'id' | 'created_at'>) => {
    const { error } = await supabase.from('reuniones').insert(row);
    if (error) { toast.error('Error al crear reunión'); return false; }
    toast.success('Reunión creada');
    await fetch();
    return true;
  };

  const addComentario = async (comentario: Omit<ReunionComentario, 'id' | 'created_at'>) => {
    const { error } = await supabase.from('reunion_comentarios').insert(comentario);
    if (error) { toast.error('Error al guardar comentario'); return false; }
    await fetch();
    return true;
  };

  const updateComentario = async (id: string, updates: Partial<ReunionComentario>) => {
    const { error } = await supabase.from('reunion_comentarios').update(updates).eq('id', id);
    if (error) { toast.error('Error'); return false; }
    await fetch();
    return true;
  };

  return { data, loading, refetch: fetch, create, addComentario, updateComentario };
}
