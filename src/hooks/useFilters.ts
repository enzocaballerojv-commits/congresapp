import { useState, useCallback } from 'react';
import type { ActiveFilter } from '@/components/ui/FilterBar';

export function useFilters() {
  const [activeFilters, setActiveFilters] = useState<ActiveFilter[]>([]);
  const [search, setSearch] = useState('');

  const addFilter = useCallback((filter: ActiveFilter) => {
    setActiveFilters(prev => {
      const exists = prev.find(f => f.id === filter.id);
      if (exists) return prev.map(f => f.id === filter.id ? filter : f);
      return [...prev, filter];
    });
  }, []);

  const removeFilter = useCallback((id: string) => {
    setActiveFilters(prev => prev.filter(f => f.id !== id));
  }, []);

  const clearAll = useCallback(() => {
    setActiveFilters([]);
    setSearch('');
  }, []);

  // Generic apply function — works with any array of objects
  const applyFilters = useCallback(<T extends Record<string, any>>(
    data: T[],
    fieldMap: Record<string, (item: T, value: string) => boolean>
  ): T[] => {
    let result = data;

    // Text search across all string fields
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(item =>
        Object.values(item).some(v => typeof v === 'string' && v.toLowerCase().includes(q))
      );
    }

    // Apply each active filter
    activeFilters.forEach(filter => {
      const fn = fieldMap[filter.id];
      if (fn) result = result.filter(item => fn(item, filter.value));
    });

    return result;
  }, [activeFilters, search]);

  return { activeFilters, search, setSearch, addFilter, removeFilter, clearAll, applyFilters };
}
