import { describe, expect, it } from 'vitest';
import { toPayload } from './toPayload';
import type { FieldSchema } from './types';

describe('toPayload', () => {

  it('turns the text of a number field into a number', () => {
    const fields: FieldSchema[] = [{ name: 'quantity', type: 'number', label: 'Quantity' }];
    const values = { quantity: '100' };

    expect(toPayload(fields, values)).toEqual({ quantity: 100 });
  });

  it('turns an empty number field into null', () => {
    const fields: FieldSchema[] = [{ name: 'quantity', type: 'number', label: 'Quantity' }];
    const values = { quantity: '' };

    expect(toPayload(fields, values)).toEqual({ quantity: null });
  });

  it('keeps decimals in a number field', () => {
    const fields: FieldSchema[] = [{ name: 'quantity', type: 'number', label: 'Quantity' }];
    const values = { quantity: '100.2' };

    expect(toPayload(fields, values)).toEqual({ quantity: 100.2 });
  });

  it('keeps non-number fields as text', () => {
    const fields: FieldSchema[] = [{ name: 'productionDate', type: 'date', label: 'Date' }];
    const values = { productionDate: '2026-12-12' };

    expect(toPayload(fields, values)).toEqual({ productionDate: '2026-12-12' });
  });
});
