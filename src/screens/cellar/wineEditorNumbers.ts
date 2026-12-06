/** Numeric fields accept a decimal comma or point and spaces used for grouping. */
export function parseWineNumber(value: string): number | undefined {
  const normalized = value.trim().replace(/[\s\u00a0\u202f]/g, "");
  if (!/^(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(normalized)) return undefined;
  const parsed = Number(normalized.replace(",", "."));
  return Number.isFinite(parsed) ? parsed : undefined;
}
