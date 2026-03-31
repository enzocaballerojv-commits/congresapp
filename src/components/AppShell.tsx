'use client';
import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { Sidebar } from '@/components/Sidebar';
import { Loader2 } from 'lucide-react';

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const isLoginPage = pathname === '/login';

  useEffect(() => {
    if (!loading) {
      if (!user && !isLoginPage) router.replace('/login');
      if (user && isLoginPage) router.replace('/dashboard');
    }
  }, [user, loading, isLoginPage, router]);

  // Loading spinner mientras verifica sesión
  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-500 mx-auto mb-3" />
        <p className="text-sm text-gray-400">Verificando sesión...</p>
      </div>
    </div>
  );

  // Página de login - sin sidebar
  if (isLoginPage) return <>{children}</>;

  // Sin sesión - no mostrar nada (el redirect se encarga)
  if (!user) return null;

  // Con sesión - mostrar layout completo con sidebar
  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <main className="flex-1 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}
