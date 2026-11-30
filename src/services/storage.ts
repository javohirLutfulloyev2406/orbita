import { STORAGE_PREFIX } from '@/constants';
import type { Entity } from '@/types';

/**
 * Repository contract used by every domain service.
 * The MVP implementation is LocalRepository (localStorage). A future RestRepository
 * can implement the same interface against the Spring Boot API without touching pages.
 */
export interface Repository<T extends Entity> {
  list(): Promise<T[]>;
  get(id: string): Promise<T | undefined>;
  create(item: T): Promise<T>;
  createMany(items: T[]): Promise<T[]>;
  update(id: string, patch: Partial<T>): Promise<T>;
  remove(id: string): Promise<void>;
  removeWhere(predicate: (item: T) => boolean): Promise<number>;
  replaceAll(items: T[]): Promise<void>;
}

export class StorageError extends Error {}

function read<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function write<T>(key: string, items: T[]): void {
  try {
    localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(items));
  } catch (e) {
    const quota = e instanceof DOMException && (e.name === 'QuotaExceededError' || e.code === 22);
    throw new StorageError(
      quota
        ? 'Browser storage is full. Remove large images from memories or export and clear old data.'
        : 'Could not save to browser storage.',
    );
  }
}

export class LocalRepository<T extends Entity> implements Repository<T> {
  constructor(private readonly key: string) {}

  async list() { return read<T>(this.key); }
  async get(id: string) { return read<T>(this.key).find((i) => i.id === id); }
  async create(item: T) {
    const items = read<T>(this.key);
    items.push(item);
    write(this.key, items);
    return item;
  }
  async createMany(newItems: T[]) {
    write(this.key, [...read<T>(this.key), ...newItems]);
    return newItems;
  }
  async update(id: string, patch: Partial<T>) {
    const items = read<T>(this.key);
    const idx = items.findIndex((i) => i.id === id);
    if (idx === -1) throw new StorageError('That item no longer exists.');
    const next = { ...items[idx], ...patch, id } as T;
    items[idx] = next;
    write(this.key, items);
    return next;
  }
  async remove(id: string) { write(this.key, read<T>(this.key).filter((i) => i.id !== id)); }
  async removeWhere(predicate: (item: T) => boolean) {
    const items = read<T>(this.key);
    const kept = items.filter((i) => !predicate(i));
    write(this.key, kept);
    return items.length - kept.length;
  }
  async replaceAll(items: T[]) { write(this.key, items); }
}

/** Collection keys — one per entity type. */
export const COLLECTIONS = [
  'tasks', 'planItems', 'goals', 'milestones', 'habits', 'habitLogs',
  'journal', 'reflections', 'activities', 'inbox',
] as const;
export type CollectionKey = (typeof COLLECTIONS)[number];
