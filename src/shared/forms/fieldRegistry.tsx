import type { FieldSchema, Option } from './types';
import { useEffect, useState, type ComponentType } from 'react';

export type FieldDefinition = {
  Component: ComponentType<FieldProps>;
  toValue?: (value: string) => unknown;
};

export type FieldProps = {
  field: FieldSchema;
  value: string;
  error?: string;
  onChange: (value: string) => void;
};

function NumberField({ field, value, error, onChange }: FieldProps) {
  return (
    <label>
      <span>{field.label}{field.required && <span aria-hidden="true"> *</span>}</span>
      <input type='number' aria-required={field.required} aria-invalid={Boolean(error)} value={value} onChange={(e) => onChange(e.currentTarget.value)} />
      {error && <p className='error'>{error}</p>}
    </label>
  );
}

function DateField({ field, value, error, onChange }: FieldProps) {
  return (
    <label>
      <span>{field.label}{field.required && <span aria-hidden="true"> *</span>}</span>
      <input type='date' aria-required={field.required} aria-invalid={Boolean(error)} value={value} onChange={(e) => onChange(e.currentTarget.value)} />
      {error && <p className='error'>{error}</p>}
    </label>
  );
}

function SelectField({ field, value, error, onChange }: FieldProps) {
  const [loaded, setLoaded] = useState<Option[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const source = field.optionsFrom;

  useEffect(() => {
    if (!source) return;
    let ignore = false;

    fetch(source.url)
      .then((res) => {
        if (!res.ok) throw new Error(`Could not load options (${res.status}).`);
        return res.json();
      })
      .then((items) => {
        if (ignore) return;
        if (!Array.isArray(items)) throw new Error('Options must be a list.');
        setLoaded(
          items.map((item) => ({
            value: String(item[source.value]),
            label: String(item[source.label]),
          })),
        );
      })
      .catch(() => {
        if (!ignore) setLoadError('Could not load the options.');
      });

    return () => {
      ignore = true;
    };
  }, [source?.url, source?.value, source?.label]);

  const loading = Boolean(source) && loaded === null && !loadError;
  const options = field.options ?? loaded ?? [];
  return (
    <label>
      <span>{field.label}{field.required && <span aria-hidden="true"> *</span>}</span>
      <select value={value} aria-required={field.required} aria-invalid={Boolean(error)} disabled={loading} onChange={(e) => onChange(e.target.value)}>
        {loading && <option value={value}>Loading…</option>}
        {options.map((o) =>
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        )}
      </select>
      {loadError && <p className="error">{loadError}</p>}
      {error && <p className='error'>{error}</p>}
    </label>
  );
}

export const fieldRegistry: Record<string, FieldDefinition> = {
  number: {
    Component: NumberField,
    toValue: (v) => v.trim() === '' ? null : Number(v)
  },
  date: { Component: DateField },
  select: { Component: SelectField },
};

