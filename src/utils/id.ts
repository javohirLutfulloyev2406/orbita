// crypto.randomUUID() only exists in secure contexts (HTTPS, or localhost) —
// this deployment is plain HTTP on a bare IP, so that branch is never
// available there, and the old fallback produced a non-UUID string the
// backend's UUID-typed id columns reject outright. crypto.getRandomValues(),
// unlike randomUUID(), works in every context, so build a v4 UUID from it by
// hand; Math.random() is a last-resort fallback for the (now hypothetical)
// case neither exists, but it must still produce valid UUID shape.
export const uid = (): string => {
  const c: Crypto | undefined = typeof crypto !== 'undefined' ? crypto : undefined;
  if (c?.randomUUID) return c.randomUUID();
  const bytes: Uint8Array = c?.getRandomValues
    ? c.getRandomValues(new Uint8Array(16))
    : Uint8Array.from({ length: 16 }, () => Math.floor(Math.random() * 256));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b: number) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
};
export const nowIso = () => new Date().toISOString();
