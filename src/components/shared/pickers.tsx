import { useState } from 'react';
import { X } from 'lucide-react';
import { CATEGORIES, PRIORITIES, categoryMeta } from '@/constants';
import type { CategoryId, Priority } from '@/types';
import { Segmented, Select } from '@/components/ui/Field';
import { Badge } from '@/components/ui/Misc';

export function CategorySelect({ value, onChange, id }: { value: CategoryId; onChange: (c: CategoryId) => void; id?: string }) {
  return (
    <Select id={id} value={value} onChange={(e) => onChange(e.target.value as CategoryId)}>
      {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
    </Select>
  );
}

export function PriorityPicker({ value, onChange }: { value: Priority; onChange: (p: Priority) => void }) {
  return <Segmented value={value} onChange={onChange} className="w-full" options={PRIORITIES.map((p) => ({ value: p.id, label: p.label }))} />;
}

export function CategoryBadge({ id }: { id: CategoryId }) {
  const c = categoryMeta(id);
  return <Badge color={c.color}>{c.label}</Badge>;
}

export function PriorityBadge({ p }: { p: Priority }) {
  if (p === 'HIGH') return <Badge color="#EF6464">High</Badge>;
  if (p === 'MEDIUM') return <Badge color="#D49A1A">Medium</Badge>;
  return <Badge>Low</Badge>;
}

export function TagInput({ value, onChange, id }: { value: string[]; onChange: (t: string[]) => void; id?: string }) {
  const [draft, setDraft] = useState('');
  const commit = () => {
    const parts = draft.split(',').map((s) => s.trim().toLowerCase().replace(/^#/, '')).filter(Boolean);
    if (parts.length) onChange(Array.from(new Set([...value, ...parts])));
    setDraft('');
  };
  return (
    <div className="input flex min-h-[42px] flex-wrap items-center gap-1.5 py-1.5">
      {value.map((t) => (
        <span key={t} className="inline-flex items-center gap-1 rounded-md bg-primary-soft px-2 py-0.5 text-xs font-medium text-primary dark:text-[rgb(196,180,255)]">
          #{t}
          <button type="button" aria-label={`Remove tag ${t}`} onClick={() => onChange(value.filter((x) => x !== t))}><X className="size-3" /></button>
        </span>
      ))}
      <input id={id} value={draft} onChange={(e) => setDraft(e.target.value)} onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); commit(); }
          if (e.key === 'Backspace' && !draft && value.length) onChange(value.slice(0, -1));
        }}
        placeholder={value.length ? '' : 'Add tags, press Enter'} className="min-w-[120px] flex-1 bg-transparent text-sm outline-none placeholder:text-muted/80" />
    </div>
  );
}
