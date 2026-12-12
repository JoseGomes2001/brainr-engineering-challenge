import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { initialValues } from './initialValues';
import type { FieldSchema } from './types';

describe('initialValues', () => {
  beforeEach(() => {
    // Freeze the clock so "today" is always the same date.
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 12, 10, 0));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it('turns a numeric default into text', () => {
    const fields: FieldSchema[] = [{ name: 'quantity', type: 'number', label: 'Quantity', default: 100 }];
    expect(initialValues(fields)).toEqual({ quantity: '100' });
  });

  it('starts a field without a default as empty text', () => {
    const fields: FieldSchema[] = [{ name: 'quantity', type: 'number', label: 'Quantity' }];
    expect(initialValues(fields)).toEqual({ quantity: '' });
  });

  it('replaces "today" with the local date', () => {
    const fields: FieldSchema[] = [{ name: 'inspectionDate', type: 'date', label: 'Inspection date', default: 'today' }];
    expect(initialValues(fields)).toEqual({ inspectionDate: '2026-12-12' });
  });

  it('uses the local date, not UTC, just after midnight', () => {
    vi.stubEnv('TZ', 'Pacific/Auckland');
    vi.useFakeTimers();
    // 00:30 of 12 Dec in Auckland = 11:30 of 11 Dec in UTC
    vi.setSystemTime(new Date('2026-12-11T11:30:00Z'));

    const values = initialValues([
      { name: 'date', type: 'date', label: 'Date', default: 'today' },
    ]);
    expect(values.date).toBe('2026-12-12');
  });
});
