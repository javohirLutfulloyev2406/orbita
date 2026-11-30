import type { InboxItem, InboxTarget } from '@/types';
import { nowIso, uid } from '@/utils/id';
import { repos } from './repositories';

export type InboxInput = Pick<InboxItem, 'title' | 'description' | 'type'>;

export const inboxService = {
  list: () => repos.inbox.list(),
  create: (input: InboxInput) =>
    repos.inbox.create({ ...input, title: input.title.trim(), id: uid(), createdAt: nowIso(), processed: false, processedAs: null }),
  update: (id: string, patch: Partial<InboxInput>) => repos.inbox.update(id, patch),
  /** Mark sorted. `as` records what it became; null means handled without converting. */
  markProcessed: (id: string, as: InboxTarget | null) => repos.inbox.update(id, { processed: true, processedAs: as }),
  restore: (id: string) => repos.inbox.update(id, { processed: false, processedAs: null }),
  remove: (id: string) => repos.inbox.remove(id),
  clearProcessed: () => repos.inbox.removeWhere((i) => i.processed),
};
