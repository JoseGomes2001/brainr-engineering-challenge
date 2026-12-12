import type { FieldSchema } from './types';

/** Today's date in the browser's local time zone, as YYYY-MM-DD. */
export function todayLocal(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

export function initialValues(fields: FieldSchema[]): Record<string, string> {
  const values: Record<string, string> = {};
  for (const field of fields) {
    if (field.default === 'today') values[field.name] = todayLocal();
    else values[field.name] = String(field.default ?? '');
  }
  return values;
}
