'use client';
import { useState, useEffect, useCallback } from 'react';
import { Plus, Shield, User, Trash2, RefreshCw, Copy, Check } from 'lucide-react';
import { useAuth, type Rol } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';
import { Button, Card, Modal, Input, Select, Badge, EmptyState, Spinner } from '@/components/ui';
import toast from 'react-hot-toast';

interface UserProfile {
  id: string;
  email: string;
  nombre: string;
  rol: Rol;
  activo: boolean;
  created_at: string;
}

const ROL_CONFIG: Record<Rol, { label: string; color: string; desc: string }> = {
  master:    { label: 'Master',    color: 'bg-red-100 text-red-700',     desc: 'Acceso total al sistema' },
  asistente: { label: 'Asistente', color: 'bg-indigo-100 text-indigo-700', desc: 'Edita todo excepto cobros/finanzas' },
  logistica: { label: 'Logística', color: 'bg-orange-100 text-orange-700', desc: 'Solo gestión de logística y tareas' },
  sociedad:  { label: 'Sociedad',  color: 'bg-green-100 text-green-700',  desc: 'Solo lectura: disertantes y auspiciantes' },
};

const MODULOS_POR_ROL: Record<Rol, string[]> = {
  master:    ['Dashboard', 'Reuniones', 'Disertantes', 'Logística', 'Auspiciantes', 'Cobros', 'Tareas', 'Admin'],
  asistente: ['Dashboard', 'Reuniones', 'Disertantes', 'Logística', 'Auspiciantes', 'Tareas'],
  logistica: ['Dashboard', 'Disertantes', 'Logística', 'Tareas'],
  sociedad:  ['Dashboard (lectura)', 'Disertantes (lectura)', 'Auspiciantes (lectura)'],
};

export default function AdminPage() {
  const { profile: myProfile, isMaster } = useAuth();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ nombre: '', email: '', rol: 'asistente' as Rol, password: '' });
  const [saving, setSaving] = useState(false);
  const [inviteLink, setInviteLink] = useState('');
  const [copied, setCopied] = useState(false);
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('user_profiles').select('*').order('created_at');
    setUsers((data || []) as UserProfile[]);
    setLoading(false);
  }, []);

  useEffect(() => { loadUsers(); }, [loadUsers]);

  const handleCreateUser = async () => {
    if (!form.email || !form.nombre || !form.password) {
      toast.error('Completá todos los campos');
      return;
    }
    setSaving(true);
    try {
      // Crear usuario en Supabase Auth usando Admin API via edge function
      // Por ahora usamos signUp y luego actualizamos el perfil
      const { data, error } = await supabase.auth.admin?.createUser({
        email: form.email,
        password: form.password,
        email_confirm: true,
        user_metadata: { nombre: form.nombre, rol: form.rol },
      }) || {};

      if (error) {
        // Fallback: invitar por email
        const { error: inviteError } = await supabase.auth.admin?.inviteUserByEmail(form.email, {
          data: { nombre: form.nombre, rol: form.rol }
        }) || {};
        if (inviteError) throw new Error(inviteError.message);
        toast.success(`Invitación enviada a ${form.email}`);
      } else {
        toast.success(`Usuario ${form.nombre} creado exitosamente`);
      }

      // Actualizar el rol en user_profiles si ya existe
      await supabase.from('user_profiles')
        .update({ rol: form.rol, nombre: form.nombre })
        .eq('email', form.email);

      await loadUsers();
      setModal(false);
      setForm({ nombre: '', email: '', rol: 'asistente', password: '' });
    } catch (err: any) {
      toast.error(err.message || 'Error al crear usuario');
    }
    setSaving(false);
  };

  const handleUpdateRol = async (userId: string, newRol: Rol) => {
    const { error } = await supabase
      .from('user_profiles')
      .update({ rol: newRol })
      .eq('id', userId);
    if (error) toast.error('Error al actualizar rol');
    else { toast.success('Rol actualizado'); loadUsers(); }
  };

  const handleToggleActivo = async (user: UserProfile) => {
    if (user.id === myProfile?.id) { toast.error('No podés desactivar tu propia cuenta'); return; }
    const { error } = await supabase
      .from('user_profiles')
      .update({ activo: !user.activo })
      .eq('id', user.id);
    if (error) toast.error('Error');
    else { toast.success(user.activo ? 'Usuario desactivado' : 'Usuario activado'); loadUsers(); }
  };

  const generateInviteLink = async () => {
    if (!form.email) { toast.error('Ingresá el email primero'); return; }
    setSaving(true);
    const { data, error } = await supabase.auth.admin?.generateLink({
      type: 'invite',
      email: form.email,
      options: { data: { nombre: form.nombre, rol: form.rol } }
    }) || {};
    if (error || !data) {
      toast.error('No se pudo generar el link. Usá el método de contraseña.');
    } else {
      setInviteLink(data.properties?.action_link || '');
      toast.success('Link generado');
    }
    setSaving(false);
  };

  const copyLink = () => {
    navigator.clipboard.writeText(inviteLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!isMaster) return (
    <div className="p-6">
      <EmptyState icon="🔒" title="Acceso denegado" description="Solo el Master puede gestionar usuarios." />
    </div>
  );

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Administración de usuarios</h1>
          <p className="text-sm text-gray-500 mt-0.5">Gestioná el acceso y los permisos del equipo</p>
        </div>
        <Button variant="primary" icon={<Plus className="w-4 h-4" />} onClick={() => { setInviteLink(''); setModal(true); }}>
          Agregar usuario
        </Button>
      </div>

      {/* Referencia de roles */}
      <div className="grid grid-cols-4 gap-4">
        {(Object.entries(ROL_CONFIG) as [Rol, typeof ROL_CONFIG[Rol]][]).map(([rol, cfg]) => (
          <Card key={rol} className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <Badge className={cfg.color}>{cfg.label}</Badge>
            </div>
            <p className="text-xs text-gray-500 mb-3">{cfg.desc}</p>
            <div className="space-y-1">
              {MODULOS_POR_ROL[rol].map(m => (
                <div key={m} className="flex items-center gap-1.5">
                  <div className="w-1.5 h-1.5 rounded-full bg-gray-300 flex-shrink-0" />
                  <span className="text-xs text-gray-600">{m}</span>
                </div>
              ))}
            </div>
          </Card>
        ))}
      </div>

      {/* Lista de usuarios */}
      <Card>
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-gray-700">Usuarios del sistema ({users.length})</h2>
          <button onClick={loadUsers} className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors">
            <RefreshCw className="w-4 h-4 text-gray-400" />
          </button>
        </div>
        {loading ? (
          <div className="flex justify-center py-12"><Spinner /></div>
        ) : users.length === 0 ? (
          <EmptyState icon="👥" title="Sin usuarios" description="Agregá el primer miembro del equipo." />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                {['Usuario', 'Email', 'Rol', 'Estado', 'Acciones'].map(h => (
                  <th key={h} className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {users.map(u => (
                <tr key={u.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0">
                        <span className="text-xs font-semibold text-indigo-700">
                          {u.nombre.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{u.nombre}</p>
                        {u.id === myProfile?.id && <span className="text-xs text-indigo-500">(vos)</span>}
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-gray-500">{u.email}</td>
                  <td className="px-5 py-3.5">
                    {u.id === myProfile?.id ? (
                      <Badge className={ROL_CONFIG[u.rol].color}>{ROL_CONFIG[u.rol].label}</Badge>
                    ) : (
                      <select
                        value={u.rol}
                        onChange={e => handleUpdateRol(u.id, e.target.value as Rol)}
                        className="text-xs border border-gray-200 rounded-lg px-2 py-1 bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      >
                        {Object.entries(ROL_CONFIG).map(([r, c]) => (
                          <option key={r} value={r}>{c.label}</option>
                        ))}
                      </select>
                    )}
                  </td>
                  <td className="px-5 py-3.5">
                    <Badge className={u.activo ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}>
                      {u.activo ? 'Activo' : 'Inactivo'}
                    </Badge>
                  </td>
                  <td className="px-5 py-3.5">
                    {u.id !== myProfile?.id && (
                      <Button
                        size="sm"
                        variant={u.activo ? 'secondary' : 'ghost'}
                        onClick={() => handleToggleActivo(u)}
                      >
                        {u.activo ? 'Desactivar' : 'Activar'}
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      {/* Modal agregar usuario */}
      <Modal open={modal} onClose={() => { setModal(false); setInviteLink(''); }} title="Agregar usuario" width="max-w-lg">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input label="Nombre *" value={form.nombre} onChange={e => setForm(f => ({ ...f, nombre: e.target.value }))} placeholder="Ej: Shirley" />
            <Input label="Email *" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="shirley@empresa.com" />
          </div>

          <Select label="Rol *" value={form.rol}
            onChange={e => setForm(f => ({ ...f, rol: e.target.value as Rol }))}
            options={Object.entries(ROL_CONFIG).map(([v, c]) => ({ value: v, label: `${c.label} — ${c.desc}` }))}
          />

          {/* Módulos que va a tener */}
          <div className="bg-gray-50 rounded-xl p-3">
            <p className="text-xs font-medium text-gray-600 mb-2">Este usuario va a tener acceso a:</p>
            <div className="flex flex-wrap gap-1.5">
              {MODULOS_POR_ROL[form.rol].map(m => (
                <span key={m} className="text-xs bg-white border border-gray-200 text-gray-600 px-2 py-1 rounded-lg">{m}</span>
              ))}
            </div>
          </div>

          {/* Opción 1: Contraseña */}
          <div className="border border-gray-200 rounded-xl p-4">
            <p className="text-xs font-semibold text-gray-700 mb-3">Opción A — Crear con contraseña</p>
            <Input label="Contraseña inicial" type="password" value={form.password}
              onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
              placeholder="Mínimo 6 caracteres" />
            <Button variant="primary" className="mt-3 w-full" loading={saving} onClick={handleCreateUser}>
              Crear usuario
            </Button>
          </div>

          {/* Opción 2: Link de invitación */}
          <div className="border border-gray-200 rounded-xl p-4">
            <p className="text-xs font-semibold text-gray-700 mb-3">Opción B — Enviar link de invitación</p>
            <p className="text-xs text-gray-500 mb-3">El usuario recibirá un email para crear su propia contraseña.</p>
            {!inviteLink ? (
              <Button variant="secondary" className="w-full" loading={saving} onClick={generateInviteLink}>
                Generar link de invitación
              </Button>
            ) : (
              <div className="space-y-2">
                <div className="bg-gray-50 rounded-lg p-2.5 text-xs text-gray-600 break-all font-mono">
                  {inviteLink.substring(0, 60)}...
                </div>
                <button onClick={copyLink} className="w-full flex items-center justify-center gap-2 py-2 text-sm border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                  {copied ? <><Check className="w-4 h-4 text-green-500" /> Copiado!</> : <><Copy className="w-4 h-4" /> Copiar link</>}
                </button>
              </div>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
}
