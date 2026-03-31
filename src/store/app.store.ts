import { create } from 'zustand';
import type { Congreso, Sociedad } from '@/types';

interface AppState {
  selectedCongressId: string | null;
  selectedCongress: Congreso | null;
  congresos: Congreso[];
  sociedades: Sociedad[];
  sidebarOpen: boolean;

  setSelectedCongress: (congreso: Congreso | null) => void;
  setCongresos: (congresos: Congreso[]) => void;
  setSociedades: (sociedades: Sociedad[]) => void;
  toggleSidebar: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  selectedCongressId: null,
  selectedCongress: null,
  congresos: [],
  sociedades: [],
  sidebarOpen: true,

  setSelectedCongress: (congreso) => set({
    selectedCongress: congreso,
    selectedCongressId: congreso?.id ?? null,
  }),

  setCongresos: (congresos) => set({ congresos }),
  setSociedades: (sociedades) => set({ sociedades }),
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
}));
