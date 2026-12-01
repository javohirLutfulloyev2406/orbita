import { useRef, useState, type FormEvent } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Field, Input, Segmented } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Overlay';
import { CategorySelect, TagInput } from '@/components/shared/pickers';
import { useData } from '@/store/DataProvider';
import { useUI } from '@/app/providers/UIProvider';
import { useTranslation } from '@/i18n/useTranslation';
import type { JournalFormOpts } from '@/app/providers/formsContext';
import type { JournalType } from '@/types';
import { today } from '@/utils/date';
import { compressImage } from '@/utils/image';

export function JournalForm({ entry, type: initialType, date, prefill, onSaved, onClose }: JournalFormOpts & { onClose: () => void }) {
  const { actions } = useData();
  const { toast } = useUI();
  const { t } = useTranslation();
  const [type, setType] = useState<JournalType>(entry?.type ?? initialType ?? 'DAILY');
  const [title, setTitle] = useState(entry?.title ?? prefill?.title ?? '');
  const [content, setContent] = useState(entry?.content ?? prefill?.content ?? '');
  const [entryDate, setEntryDate] = useState(entry?.date ?? date ?? today());
  const [tags, setTags] = useState<string[]>(entry?.tags ?? []);
  const [category, setCategory] = useState(entry?.category ?? prefill?.category ?? 'personal');
  const [image, setImage] = useState<string | null>(entry?.image ?? null);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() && !content.trim()) { setError(t('reflect.journal.form.errors.empty')); return; }
    const input = { type, title: title.trim() || content.trim().split('\n')[0].slice(0, 60), content, date: entryDate, tags, category, image: type === 'MEMORY' ? image : null };
    if (entry) await actions.updateEntry(entry.id, input); else await actions.createEntry(input);
    toast(entry ? t('reflect.journal.toast.entrySaved') : type === 'MEMORY' ? t('reflect.journal.toast.memorySaved') : t('reflect.journal.toast.journalSaved'));
    onSaved?.();
    onClose();
  };

  const onFile = async (f?: File) => {
    if (!f) return;
    try { setImage(await compressImage(f)); } catch (err) { toast(err instanceof Error ? err.message : t('reflect.journal.form.imageError'), 'error'); }
  };

  return (
    <Modal open onClose={onClose} title={entry ? t('reflect.journal.form.editTitle') : type === 'MEMORY' ? t('reflect.journal.form.newMemoryTitle') : t('reflect.journal.form.newEntryTitle')} size="lg"
      footer={<><Button variant="secondary" onClick={onClose}>{t('common.actions.cancel')}</Button><Button type="submit" form="journal-form">{entry ? t('reflect.journal.form.saveEntry') : t('reflect.journal.form.save')}</Button></>}>
      <form id="journal-form" onSubmit={submit} className="space-y-4">
        {!entry && (
          <Segmented value={type} onChange={setType} className="w-full" options={[{ value: 'DAILY', label: t('reflect.journal.form.typeDaily') }, { value: 'MEMORY', label: t('reflect.journal.form.typeMemory') }]} />
        )}
        <input data-autofocus aria-label={t('reflect.journal.form.titleAria')} placeholder={type === 'MEMORY' ? t('reflect.journal.form.titlePlaceholderMemory') : t('reflect.journal.form.titlePlaceholderDaily')} value={title}
          onChange={(e) => { setTitle(e.target.value); setError(''); }}
          className="w-full bg-transparent text-2xl font-semibold tracking-tight outline-none placeholder:text-muted/60" />
        <textarea aria-label={t('reflect.journal.form.contentAria')} value={content} onChange={(e) => { setContent(e.target.value); setError(''); }}
          placeholder={type === 'MEMORY' ? t('reflect.journal.form.contentPlaceholderMemory') : t('reflect.journal.form.contentPlaceholderDaily')}
          className="min-h-[220px] w-full resize-y bg-transparent text-[15px] leading-7 outline-none placeholder:text-muted/60 sm:min-h-[280px]" />
        {error && <p className="text-xs text-danger">{error}</p>}

        {type === 'MEMORY' && (
          <div>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
            {image ? (
              <div className="relative overflow-hidden rounded-2xl">
                <img src={image} alt={t('reflect.journal.form.memoryImageAlt')} className="max-h-64 w-full object-cover" />
                <Button size="sm" variant="secondary" className="absolute right-2 top-2" onClick={() => setImage(null)}><Trash2 />{t('common.actions.remove')}</Button>
              </div>
            ) : (
              <Button variant="secondary" onClick={() => fileRef.current?.click()}><ImagePlus />{t('reflect.journal.form.addPhoto')}</Button>
            )}
          </div>
        )}

        <div className="grid gap-4 border-t border-line pt-4 sm:grid-cols-3">
          <Field label={t('reflect.journal.form.date')} htmlFor="j-date"><Input id="j-date" type="date" value={entryDate} onChange={(e) => setEntryDate(e.target.value)} /></Field>
          <Field label={t('reflect.journal.form.category')} htmlFor="j-cat"><CategorySelect id="j-cat" value={category} onChange={setCategory} /></Field>
          <Field label={t('reflect.journal.form.tags')} htmlFor="j-tags"><TagInput id="j-tags" value={tags} onChange={setTags} /></Field>
        </div>
      </form>
    </Modal>
  );
}
