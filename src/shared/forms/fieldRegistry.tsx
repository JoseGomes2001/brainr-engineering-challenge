import type { FieldSchema, Option } from './types';
import { useEffect, useState, type ComponentType } from 'react';

export type FieldProps = {
  field: FieldSchema;
  value: string;
  error?: string;
  onChange: (value: string) => void;
};

function NumberField({ field, value, error, onChange }: FieldProps) {
  return (
    <label>
      {field.label}
      <input type='number' value={value} onChange={(e) => onChange(e.currentTarget.value)} />
      {error && <p className='error'>{error}</p>}
    </label>
  );
}

function DateField({ field, value, error, onChange }: FieldProps) {
  return (
    <label>
      {field.label}
      <input type='date' value={value} onChange={(e) => onChange(e.currentTarget.value)} />
      {error && <p className='error'>{error}</p>}
    </label>
  );
}

function SelectField({ field, value, error, onChange }: FieldProps) {
  const [loaded, setLoaded] = useState<Option[]>([]);
  const source = field.optionsFrom;

  useEffect(() => {
    if (!source) return;
    let ignore = false;

    fetch(source.url)
      .then((res) => res.json())
      .then((items: Record<string, unknown>[]) => {
        if (ignore) return;
        setLoaded(
          items.map((item) => ({
            value: String(item[source.value]),
            label: String(item[source.label]),
          })),
        );
      });

    return () => {
      ignore = true;
    };
  }, [source?.url, source?.value, source?.label]);

  const options = field.options ?? loaded;

  return (
    <label>
      {field.label}
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) =>
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        )}
      </select>
      {error && <p className='error'>{error}</p>}
    </label>
  );
}

export const fieldRegistry: Record<string, ComponentType<FieldProps>> = {
  number: NumberField,
  date: DateField,
  select: SelectField,
};

