import type { SubmitErrors } from '../api/submitErrors';
import { submitForm } from '../api/submitForm';
import { fieldRegistry } from './fieldRegistry';
import { initialValues } from './initialValues';
import { toPayload } from './toPayload';
import type { FormSchema } from './types';
import { useEffect, useState } from 'react';

type FormRendererProps = {
  formId: string;
  tenant?: string;
};

export function FormRenderer({ formId, tenant }: FormRendererProps) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [schema, setSchema] = useState<FormSchema | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [errors, setErrors] = useState<SubmitErrors>({ fieldErrors: {}, formErrors: [] });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const params = new URLSearchParams({ id: formId });
  if (tenant) params.set('tenant', tenant);

  useEffect(() => {
    let ignore = false;
    fetch(`/api/forms?${params}`)
      .then(async (res) => {
        if (!res.ok) {
          const body = await res.json().catch(() => null);
          throw new Error(body?.message ?? `Could not load the form (${res.status}).`);
        }
        return res.json();
      })
      .then((data: FormSchema) => {
        if (ignore) return;
        setSchema(data);
        setValues(initialValues(data.fields));
      })
      .catch((err) => { if (!ignore) setLoadError(err instanceof Error ? err.message : 'Could not load the form.') });
    return () => { ignore = true; };
  }, [formId, tenant]);

  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!schema) return;

    setSaving(true);
    setSaved(false);
    setErrors({ fieldErrors: {}, formErrors: [] });

    const result = await submitForm(schema.submitTo, toPayload(schema.fields, values));

    if (result.ok) {
      setSaved(true);
    } else {
      setErrors(result.errors);
    }
    setSaving(false);
  }

  if (loadError) return <p className="message">{loadError}</p>;
  if (!schema) return <p className="message">Loading…</p>;
  return (
    <form className="card" onSubmit={handleSubmit}>
      <h2>{schema.title}</h2>

      {schema.fields.map((field) => {
        const Field = fieldRegistry[field.type]?.Component;
        if (!Field) {
          return <p key={field.name} className="error">Unknown field type: {field.type}</p>;
        }
        return (
          <Field
            key={field.name}
            field={field}
            value={values[field.name] ?? ''}
            onChange={(v) => setValues((prev) => ({ ...prev, [field.name]: v }))}
            error={errors.fieldErrors[field.name]}
          />
        );
      })}


      {errors.formErrors.map((message) => (
        <p key={message} className="error">{message}</p>
      ))}
      <button type="submit" disabled={saving}>
        {saving ? 'Saving…' : 'Save'}
      </button>
      {saved && <p className="message">Saved</p>}
    </form>
  );
}