'use client';
import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { GripVertical } from 'lucide-react';

interface KanbanColumn {
  id: string;
  label: string;
  color: string;
  items: KanbanItem[];
}

interface KanbanItem {
  id: string;
  title: string;
  subtitle?: string;
  tags?: { label: string; color: string }[];
  meta?: string;
  onClick?: () => void;
}

interface KanbanBoardProps {
  columns: KanbanColumn[];
  onMoveItem?: (itemId: string, fromCol: string, toCol: string) => void;
}

export function KanbanBoard({ columns, onMoveItem }: KanbanBoardProps) {
  const [dragItem, setDragItem] = useState<{ id: string; fromCol: string } | null>(null);
  const [dragOver, setDragOver] = useState<string | null>(null);

  const handleDragStart = (itemId: string, colId: string) => {
    setDragItem({ id: itemId, fromCol: colId });
  };

  const handleDrop = (toCol: string) => {
    if (dragItem && dragItem.fromCol !== toCol) {
      onMoveItem?.(dragItem.id, dragItem.fromCol, toCol);
    }
    setDragItem(null);
    setDragOver(null);
  };

  return (
    <div className="flex gap-4 overflow-x-auto pb-4 min-h-[500px]">
      {columns.map((col) => (
        <div
          key={col.id}
          className={cn(
            'flex-shrink-0 w-64 rounded-xl transition-colors',
            dragOver === col.id ? 'ring-2 ring-indigo-400 ring-offset-1' : ''
          )}
          onDragOver={(e) => { e.preventDefault(); setDragOver(col.id); }}
          onDragLeave={() => setDragOver(null)}
          onDrop={() => handleDrop(col.id)}
        >
          {/* Column header */}
          <div className="flex items-center justify-between px-3 py-2.5 mb-2">
            <div className="flex items-center gap-2">
              <div className={cn('w-2 h-2 rounded-full', col.color)} />
              <span className="text-xs font-semibold text-gray-700 uppercase tracking-wide">{col.label}</span>
            </div>
            <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full font-medium">
              {col.items.length}
            </span>
          </div>

          {/* Cards */}
          <div className="space-y-2 min-h-[200px]">
            {col.items.map((item) => (
              <div
                key={item.id}
                draggable
                onDragStart={() => handleDragStart(item.id, col.id)}
                onClick={item.onClick}
                className={cn(
                  'bg-white border border-gray-100 rounded-lg p-3 cursor-pointer',
                  'hover:shadow-md hover:border-gray-200 transition-all',
                  'active:scale-95',
                  dragItem?.id === item.id ? 'opacity-40' : ''
                )}
              >
                <div className="flex items-start gap-2">
                  <GripVertical className="w-3.5 h-3.5 text-gray-300 mt-0.5 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800 leading-tight truncate">{item.title}</p>
                    {item.subtitle && (
                      <p className="text-xs text-gray-500 mt-0.5 truncate">{item.subtitle}</p>
                    )}
                    {item.tags && item.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {item.tags.map((tag, i) => (
                          <span key={i} className={cn('text-xs px-1.5 py-0.5 rounded-full', tag.color)}>
                            {tag.label}
                          </span>
                        ))}
                      </div>
                    )}
                    {item.meta && (
                      <p className="text-xs text-gray-400 mt-1.5">{item.meta}</p>
                    )}
                  </div>
                </div>
              </div>
            ))}
            {col.items.length === 0 && (
              <div className="border-2 border-dashed border-gray-100 rounded-lg p-4 text-center">
                <p className="text-xs text-gray-300">Sin elementos</p>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
