export function textValue(v: unknown, ctx?: any): string {
  const ev = ctx?.e as any;
  const t = ev?.target as any;
  if (t && typeof t.value === 'string') return t.value;
  if (typeof v === 'string') return v;
  if (v === undefined || v === null) return '';
  return String(v);
}

export function toOptionalNumber(v: unknown): number | undefined {
  if (v === undefined || v === null || v === '') return undefined;
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : undefined;
}
