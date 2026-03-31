'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import {
  LayoutDashboard, Users, Briefcase, Truck,
  CheckSquare, Calendar, DollarSign,
  Building2, LogOut, ShieldCheck, FileSpreadsheet
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store/app.store';
import { useCongresos, useSociedades } from '@/hooks/useData';
import { useAuth, PERMISOS } from '@/hooks/useAuth';

const ALL_NAV = [
  { href: '/dashboard',    label: 'Dashboard',    icon: LayoutDashboard, modulo: 'dashboard' },
  { href: '/reuniones',    label: 'Reuniones',    icon: Calendar,        modulo: 'reuniones' },
  { href: '/disertantes',  label: 'Disertantes',  icon: Users,           modulo: 'disertantes' },
  { href: '/logistica',    label: 'Logística',    icon: Truck,           modulo: 'logistica' },
  { href: '/auspiciantes', label: 'Auspiciantes', icon: Briefcase,       modulo: 'auspiciantes' },
  { href: '/cobros',       label: 'Cobros',       icon: DollarSign,      modulo: 'cobros' },
  { href: '/tareas',       label: 'Tareas',       icon: CheckSquare,     modulo: 'tareas' },
  { href: '/excel',        label: 'Excel',        icon: FileSpreadsheet, modulo: 'excel' },
  { href: '/admin',        label: 'Usuarios',     icon: ShieldCheck,     modulo: 'admin' },
];

const ROL_LABELS: Record<string, string> = {
  master: 'Master', asistente: 'Asistente', logistica: 'Logística', sociedad: 'Sociedad',
};
const ROL_COLORS: Record<string, string> = {
  master:    'bg-red-900/40 text-red-300',
  asistente: 'bg-indigo-900/40 text-indigo-300',
  logistica: 'bg-orange-900/40 text-orange-300',
  sociedad:  'bg-green-900/40 text-green-300',
};

export function Sidebar() {
  const pathname = usePathname();
  const { profile, signOut } = useAuth();
  const { selectedCongress, congresos, setSelectedCongress, setCongresos, setSociedades } = useAppStore();
  const { data: congresosData } = useCongresos();
  const { data: sociedadesData } = useSociedades();

  useEffect(() => {
    if (congresosData.length) {
      setCongresos(congresosData);
      if (!selectedCongress) setSelectedCongress(congresosData[0]);
    }
  }, [congresosData]);

  useEffect(() => {
    if (sociedadesData.length) setSociedades(sociedadesData);
  }, [sociedadesData]);

  const navItems = ALL_NAV.filter(item => {
    if (!profile) return false;
    return PERMISOS[profile.rol].modulos.includes(item.modulo);
  });

  return (
    <aside className="w-60 flex-shrink-0 bg-gray-950 text-gray-300 flex flex-col h-screen sticky top-0">
      <div className="px-5 py-5 border-b border-gray-800">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center flex-shrink-0">
            <Building2 className="w-4 h-4 text-white" />
          </div>
          <div>
            <p className="text-white font-semibold text-sm leading-tight">CongresApp</p>
            <p className="text-gray-500 text-xs">Gestión de congresos</p>
          </div>
        </div>
      </div>

      <div className="px-3 py-3 border-b border-gray-800">
        <p className="text-xs text-gray-500 px-2 mb-2 uppercase tracking-wider font-medium">Congreso activo</p>
        <select
          value={selectedCongress?.id || ''}
          onChange={(e) => {
            const c = congresos.find(x => x.id === e.target.value);
            if (c) setSelectedCongress(c);
          }}
          className="w-full bg-gray-800 border border-gray-700 text-gray-200 text-xs rounded-lg px-2.5 py-2 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        >
          {congresos.map(c => (
            <option key={c.id} value={c.id}>{c.nombre}</option>
          ))}
        </select>
        {selectedCongress && (
          <div className="mt-2 px-2">
            <span className={cn('text-xs px-2 py-0.5 rounded-full font-medium', {
              'bg-green-900/50 text-green-400': selectedCongress.estado === 'activo',
              'bg-blue-900/50 text-blue-400': selectedCongress.estado === 'planificacion',
              'bg-gray-800 text-gray-400': selectedCongress.estado === 'finalizado',
            })}>
              {selectedCongress.estado === 'activo' ? '● Activo' :
               selectedCongress.estado === 'planificacion' ? '● Planificación' : '● Finalizado'}
            </span>
          </div>
        )}
      </div>

      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {navItems.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href}
            className={cn(
              'flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors',
              pathname === href || pathname.startsWith(href + '/')
                ? 'bg-indigo-600 text-white font-medium'
                : 'text-gray-400 hover:bg-gray-800 hover:text-gray-200'
            )}
          >
            <Icon className="w-4 h-4 flex-shrink-0" />
            {label}
          </Link>
        ))}
      </nav>

      {profile && (
        <div className="px-4 py-4 border-t border-gray-800">
          <div className="flex items-center gap-2.5 mb-3">
            <div className="w-8 h-8 rounded-full bg-indigo-800 flex items-center justify-center flex-shrink-0">
              <span className="text-xs font-semibold text-indigo-200">{profile.nombre.charAt(0).toUpperCase()}</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-gray-200 truncate">{profile.nombre}</p>
              <span className={cn('text-xs px-1.5 py-0.5 rounded-full font-medium', ROL_COLORS[profile.rol])}>
                {ROL_LABELS[profile.rol]}
              </span>
            </div>
          </div>
          <button onClick={signOut}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs text-gray-500 hover:text-gray-300 hover:bg-gray-800 rounded-lg transition-colors">
            <LogOut className="w-3.5 h-3.5" /> Cerrar sesión
          </button>
        </div>
      )}
    </aside>
  );
}
