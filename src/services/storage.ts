import { STORAGE_PREFIX } from '@/constants';
import type { Entity } from '@/types';

/**
 * Repository contract used by every domain service.
 * RestRepository (Spring Boot API) is the active implementation; LocalRepository
 * (localStorage) remains only as the source read by the one-time legacy-data
 * import (see legacyLocalData.ts) — domain services and pages never know which
 * one is active.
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
class NotFoundStorageError extends StorageError {}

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

interface ApiErrorBody {
  message?: string;
}

/** Fired when any API call comes back 401 — AuthProvider listens for this to
 * detect an expired session even mid-use, not just at app load. */
export const UNAUTHORIZED_EVENT = 'orbita:unauthorized';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function readCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

export async function request<R>(path: string, init?: RequestInit): Promise<R> {
  const method = (init?.method ?? 'GET').toUpperCase();
  const headers: Record<string, string> = { 'Content-Type': 'application/json', ...(init?.headers as Record<string, string>) };
  // Cookie-based CSRF (see backend SecurityConfig): the browser can't be
  // tricked into sending this header itself, only same-origin JS that can
  // read the (non-HttpOnly, by design) XSRF-TOKEN cookie can.
  if (MUTATING_METHODS.has(method)) {
    const token = readCookie('XSRF-TOKEN');
    if (token) headers['X-XSRF-TOKEN'] = token;
  }

  let res: Response;
  try {
    res = await fetch(`/api${path}`, { ...init, method, headers, credentials: 'same-origin' });
  } catch {
    throw new StorageError('Could not reach the server. Check your connection and try again.');
  }
  if (res.status === 401) {
    window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT));
    throw new StorageError('Your session has expired. Please sign in again.');
  }
  if (res.status === 403) {
    throw new StorageError('You do not have access to do that.');
  }
  if (res.status === 404) {
    throw new NotFoundStorageError('Not found.');
  }
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as ApiErrorBody | null;
    throw new StorageError(body?.message ?? 'Something went wrong talking to the server.');
  }
  if (res.status === 204) return undefined as R;
  return (await res.json()) as R;
}

/**
 * Talks to the Spring Boot API (see backend/) behind the exact same Repository<T>
 * contract LocalRepository implements — domain services and pages never know
 * which one is active. `resource` is the REST path segment, e.g. "plan-items".
 */
export class RestRepository<T extends Entity> implements Repository<T> {
  constructor(private readonly resource: string) {}

  list() { return request<T[]>(`/${this.resource}`); }

  async get(id: string) {
    try {
      return await request<T>(`/${this.resource}/${id}`);
    } catch (e) {
      if (e instanceof NotFoundStorageError) return undefined;
      throw e;
    }
  }

  create(item: T) {
    return request<T>(`/${this.resource}`, { method: 'POST', body: JSON.stringify(item) });
  }

  createMany(items: T[]) {
    return request<T[]>(`/${this.resource}/batch`, { method: 'POST', body: JSON.stringify(items) });
  }

  update(id: string, patch: Partial<T>) {
    return request<T>(`/${this.resource}/${id}`, { method: 'PATCH', body: JSON.stringify(patch) });
  }

  async remove(id: string) {
    await request<void>(`/${this.resource}/${id}`, { method: 'DELETE' });
  }

  /** No bulk-filter endpoint exists server-side — this mirrors LocalRepository's
   * in-memory filter, just over the network. Collections here are personal-scale. */
  async removeWhere(predicate: (item: T) => boolean) {
    const items = await this.list();
    const matches = items.filter(predicate);
    await Promise.all(matches.map((i) => this.remove(i.id)));
    return matches.length;
  }

  async replaceAll(items: T[]) {
    await request<T[]>(`/${this.resource}`, { method: 'PUT', body: JSON.stringify(items) });
  }
}
