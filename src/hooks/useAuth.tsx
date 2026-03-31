'use client';
import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import type { User, Session } from '@supabase/supabase-js';

export type Rol = 'master' | 'asistente' | 'sociedad' | 'logistica';

export interface UserProfile {
  id: string;
  email: string;
  nombre: string;
  rol: Rol;
  activo: boolean;
}

// Permisos por módulo y rol
export const PERMISOS: Record<Rol, {
  modulos: string[];
  puedeEditar: string[];
  puedeVer: string[];
}> = {
  master: {
    modulos: ['dashboard','reuniones','disertantes','logistica','auspiciantes','cobros','tareas','admin','excel'],
    puedeEditar: ['dashboard','reuniones','disertantes','logistica','auspiciantes','cobros','tareas','admin','excel'],
    puedeVer: ['dashboard','reuniones','disertantes','logistica','auspiciantes','cobros','tareas','admin','excel'],
  },
  asistente: {
    modulos: ['dashboard','reuniones','disertantes','logistica','auspiciantes','tareas','excel'],
    puedeEditar: ['reuniones','disertantes','logistica','auspiciantes','tareas','excel'],
    puedeVer: ['dashboard','reuniones','disertantes','logistica','auspiciantes','tareas','excel'],
  },
  logistica: {
    modulos: ['dashboard','disertantes','logistica','tareas'],
    puedeEditar: ['logistica','tareas'],
    puedeVer: ['dashboard','disertantes','logistica','tareas'],
  },
  sociedad: {
    modulos: ['dashboard','disertantes','auspiciantes','excel'],
    puedeEditar: [],
    puedeVer: ['dashboard','disertantes','auspiciantes','excel'],
  },
};

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  session: Session | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  canView: (modulo: string) => boolean;
  canEdit: (modulo: string) => boolean;
  isMaster: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async (userId: string) => {
    const { data } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', userId)
      .single();
    if (data) setProfile(data as UserProfile);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) loadProfile(session.user.id);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) loadProfile(session.user.id);
      else setProfile(null);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, [loadProfile]);

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: error.message };
    return { error: null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setProfile(null);
  };

  const canView = (modulo: string) => {
    if (!profile) return false;
    return PERMISOS[profile.rol].puedeVer.includes(modulo);
  };

  const canEdit = (modulo: string) => {
    if (!profile) return false;
    return PERMISOS[profile.rol].puedeEditar.includes(modulo);
  };

  return (
    <AuthContext.Provider value={{
      user, profile, session, loading,
      signIn, signOut, canView, canEdit,
      isMaster: profile?.rol === 'master',
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
