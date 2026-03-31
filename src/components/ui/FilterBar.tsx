'use client';
import { useState, useRef, useEffect } from 'react';
import { Filter, X, ChevronDown, Search } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface FilterDef {
  id: string;
  label: string;
  type: 'select' | 'text' | 'date_range' | 'number_range';
  options?: { value: string; label: string }[];
}

export interface ActiveFilter {
  id: string;
  label: string;
  value: string;
  displayValue: string;
}

interface FilterBarProps {
  filters: FilterDef[];
  activeFilters: ActiveFilter[];
  onAddFilter: (filter: ActiveFilter) => void;
  onRemoveFilter: (id: string) => void;
  onClearAll: () => void;
  searchValue?: string;
  onSearchChange?: (v: string) => void;
  searchPlaceholder?: string;
}

export function FilterBar({
  filters, activeFilters, onAddFilter, onRemoveFilter, onClearAll,
  searchValue, onSearchChange, searchPlaceholder = 'Buscar...'
}: FilterBarProps) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<FilterDef | null>(null);
  const [tempValue, setTempValue] = useState('');
  const [tempValue2, setTempValue2] = useState('');
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
        setSelected(null);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const applyFilter = () => {
    if (!selected || !tempValue) return;
    let displayValue = tempValue;
    if (selected.type === 'select') {
      displayValue = selected.options?.find(o => o.value === tempValue)?.label || tempValue;
    } else if (selected.type === 'date_range' && tempValue2) {
      displayValue = `${tempValue} → ${tempValue2}`;
    } else if (selected.type === 'number_range' && tempValue2) {
      displayValue = `${tempValue} - ${tempValue2}`;
    }
    onAddFilter({
      id: selected.id,
      label: selected.label,
      value: tempValue2 ? `${tempValue}|${tempValue2}` : tempValue,
      displayValue,
    });
    setTempValue('');
    setTempValue2('');
    setSelected(null);
    setOpen(false);
  };

  const availableFilters = filters.filter(f => !activeFilters.find(a => a.id === f.id));

  return (
    <div className="flex flex-wrap items-center gap-2 py-2">
      {/* Search */}
      {onSearchChange && (
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
          <input
            value={searchValue}
            onChange={e => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            className="pl-8 pr-3 py-1.5 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 w-52"
          />
        </div>
      )}

      {/* Active filter tags */}
      {activeFilters.map(f => (
        <div key={f.id} className="flex items-center gap-1 bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs px-2.5 py-1.5 rounded-full font-medium">
          <span className="text-indigo-400">{f.label}:</span>
          <span>{f.displayValue}</span>
          <button onClick={() => onRemoveFilter(f.id)} className="ml-0.5 hover:text-indigo-900 transition-colors">
            <X className="w-3 h-3" />
          </button>
        </div>
      ))}

      {/* Add filter button */}
      {availableFilters.length > 0 && (
        <div className="relative" ref={ref}>
          <button
            onClick={() => { setOpen(!open); setSelected(null); }}
            className={cn(
              'flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-full border transition-colors font-medium',
              open || activeFilters.length > 0
                ? 'border-indigo-300 bg-indigo-50 text-indigo-600'
                : 'border-gray-200 bg-white text-gray-500 hover:border-gray-300 hover:text-gray-700'
            )}
          >
            <Filter className="w-3 h-3" />
            Filtrar
            <ChevronDown className={cn('w-3 h-3 transition-transform', open && 'rotate-180')} />
          </button>

          {open && (
            <div className="absolute top-full left-0 mt-1 w-64 bg-white border border-gray-200 rounded-xl shadow-lg z-30 overflow-hidden">
              {!selected ? (
                <div className="p-1">
                  <p className="text-xs text-gray-400 px-3 py-2 font-medium uppercase tracking-wide">Filtrar por</p>
                  {availableFilters.map(f => (
                    <button key={f.id} onClick={() => { setSelected(f); setTempValue(''); setTempValue2(''); }}
                      className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-lg transition-colors">
                      {f.label}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="p-3 space-y-3">
                  <div className="flex items-center gap-2">
                    <button onClick={() => setSelected(null)} className="text-gray-400 hover:text-gray-600">
                      <X className="w-3.5 h-3.5" />
                    </button>
                    <p className="text-xs font-semibold text-gray-700">{selected.label}</p>
                  </div>

                  {selected.type === 'select' && (
                    <select value={tempValue} onChange={e => setTempValue(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30">
                      <option value="">Seleccionar...</option>
                      {selected.options?.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                  )}

                  {selected.type === 'text' && (
                    <input value={tempValue} onChange={e => setTempValue(e.target.value)}
                      placeholder="Escribir..." onKeyDown={e => e.key === 'Enter' && applyFilter()}
                      className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30" />
                  )}

                  {selected.type === 'date_range' && (
                    <div className="space-y-2">
                      <input type="date" value={tempValue} onChange={e => setTempValue(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30" />
                      <input type="date" value={tempValue2} onChange={e => setTempValue2(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30" />
                    </div>
                  )}

                  {selected.type === 'number_range' && (
                    <div className="grid grid-cols-2 gap-2">
                      <input type="number" value={tempValue} onChange={e => setTempValue(e.target.value)} placeholder="Mín"
                        className="px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30" />
                      <input type="number" value={tempValue2} onChange={e => setTempValue2(e.target.value)} placeholder="Máx"
                        className="px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30" />
                    </div>
                  )}

                  <button onClick={applyFilter} disabled={!tempValue}
                    className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-xs font-medium py-2 rounded-lg transition-colors">
                    Aplicar filtro
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Clear all */}
      {activeFilters.length > 0 && (
        <button onClick={onClearAll} className="text-xs text-gray-400 hover:text-gray-600 transition-colors flex items-center gap-1">
          <X className="w-3 h-3" /> Limpiar todo
        </button>
      )}
    </div>
  );
}
