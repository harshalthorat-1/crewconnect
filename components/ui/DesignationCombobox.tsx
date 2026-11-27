'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';
import { useCrewConnectStore } from '@/hooks/useCrewConnectStore';
import { DesignationIcon } from '@/components/ui/DesignationIcon';
import { cn } from '@/utils/format';

export function DesignationCombobox({
  value,
  onChange,
  placeholder = 'Select designation...',
  className,
}: {
  value: string;
  onChange: (designationId: string) => void;
  placeholder?: string;
  className?: string;
}) {
  const { state } = useCrewConnectStore();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const selected = useMemo(
    () => state.designations.find((d) => d.id === value),
    [state.designations, value]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.designations.filter((d) => !q || d.name.toLowerCase().includes(q));
  }, [state.designations, query]);

  return (
    <div ref={ref} className={cn('relative', className)}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex h-10 w-full items-center justify-between rounded-lg border border-[#DCE3E8] bg-white px-3 text-left text-sm text-[#101828] transition-colors hover:border-[#B8C4CC] focus:border-[#087A4B] focus:outline-none"
      >
        <span className="flex items-center gap-2 truncate">
          <DesignationIcon
            name={selected?.name ?? 'Electrician'}
            className="h-4 w-4 shrink-0 text-[#475467]"
          />
          <span className={cn('truncate', !selected && 'text-[#667085]')}>
            {selected ? selected.name : placeholder}
          </span>
        </span>
        <ChevronDown className="ml-2 h-4 w-4 shrink-0 text-[#667085]" />
      </button>

      {open && (
        <div className="absolute left-0 z-40 mt-1.5 w-full overflow-hidden rounded-xl border border-[#DCE3E8] bg-white shadow-lg">
          <div className="flex items-center gap-2 border-b border-[#EAECF0] px-3 py-2">
            <Search className="h-3.5 w-3.5 text-[#667085]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search designation..."
              className="w-full bg-transparent text-xs text-[#101828] placeholder:text-[#667085] focus:outline-none"
              autoFocus
            />
          </div>
          <div className="max-h-56 overflow-y-auto p-1.5">
            {filtered.length === 0 ? (
              <p className="px-3 py-3 text-center text-xs text-[#667085]">No matches found</p>
            ) : (
              filtered.map((item) => {
                const isSelected = item.id === value;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onChange(item.id);
                      setOpen(false);
                      setQuery('');
                    }}
                    className={cn(
                      'flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition-colors',
                      isSelected
                        ? 'bg-[#E5F5EC] font-semibold text-[#075C3C]'
                        : 'text-[#344054] hover:bg-[#F7F9F8]'
                    )}
                  >
                    <span className="flex items-center gap-2">
                      <DesignationIcon name={item.name} className="h-3.5 w-3.5 text-[#667085]" />
                      {item.name}
                    </span>
                    {isSelected && <Check className="h-3.5 w-3.5 text-[#087A4B]" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
