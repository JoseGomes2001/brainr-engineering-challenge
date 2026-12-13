import type { FieldSchema } from './types';

export function toPayload(fields: FieldSchema[], values: Record<string, string>): Record<string, unknown> {
  const payload: Record<string, unknown> = {};
  for (const field of fields) {
    const value = values[field.name] ?? '';
    if (field.type === 'number') {
      payload[field.name] = value.trim() === '' ? null : Number(value);
    } else {
      payload[field.name] = value;
    }
  }
  return payload;
}