import type { FieldSchema } from './types';
import { fieldRegistry } from './fieldRegistry';


export function toPayload(fields: FieldSchema[], values: Record<string, string>): Record<string, unknown> {
  const payload: Record<string, unknown> = {};
  for (const field of fields) {
    const value = values[field.name] ?? '';
    const toValue = fieldRegistry[field.type]?.toValue;
    payload[field.name] = toValue ? toValue(value) : value;
  }
  return payload;
}