// Validate the source calendar day before allowing an explicit offset to shift it.
export function metricDay(value) {
  if (typeof value !== 'string') return null;
  const input = value.trim();
  const match = /^(\d{4}-\d{2}-\d{2})(?:T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,9})?)?(?:Z|[+-](?:(?:0\d|1[0-3]):[0-5]\d|14:00)))?$/.exec(input);
  if (!match) return null;
  const date = new Date(match[1] + 'T00:00:00Z');
  if (!Number.isFinite(+date) || date.toISOString().slice(0, 10) !== match[1]) return null;
  const instant = new Date(input);
  if (!Number.isFinite(+instant) || instant.getUTCFullYear() < 0 || instant.getUTCFullYear() > 9999) return null;
  return instant.toISOString().slice(0, 10);
}
