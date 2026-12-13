import { describe, expect, it } from 'vitest';
import { mergeForm } from './mergeForm';

const base = {
  title: 'Test form',
  fields: [
    { name: 'quantity', type: 'number', label: 'Quantity', required: true },
    { name: 'notes', type: 'text', label: 'Notes' },
  ],
};

describe('mergeForm', () => {
  it('overrides properties of an existing field', () => {
    const result = mergeForm(base, [{ name: 'quantity', label: 'Units' }]);

    expect(result.fields[0]).toEqual({
      name: 'quantity',
      type: 'number',
      label: 'Units',
      required: true,
    });
  });

  it('adds new fields at the end', () => {
    const result = mergeForm(base, [{ name: 'shift', type: 'select', label: 'Shift' }]);

    expect(result.fields.at(-1)).toEqual({
      name: 'shift',
      type: 'select',
      label: 'Shift',
    });

    expect(result.fields).toHaveLength(3);
  });

  it('removes a hidden field', () => {
    const result = mergeForm(base, [{ name: 'notes', hidden: true }])

    expect(result.fields).toEqual([
      { name: 'quantity', type: 'number', label: 'Quantity', required: true },
    ]);
  });

  it('refuses to hide a required field', () => {
    expect(() => mergeForm(base, [{ name: 'quantity', hidden: true }])).toThrow(
      'Cannot hide required field: quantity',
    );
  });

  it('does not change the base form', () => {
    const before = structuredClone(base);

    mergeForm(base, [
      { name: 'quantity', label: 'Units' },
      { name: 'notes', hidden: true },
      { name: 'shift', type: 'select', label: 'Shift' }
    ]);

    expect(base).toEqual(before)
  });
});