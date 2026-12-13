export type Field = { name: string; hidden?: boolean;[key: string]: unknown; required?: boolean; };
export type Form = { fields: Field[];[key: string]: unknown };


export function mergeForm(base: Form, overrides: Field[]): Form {
  const merged = base.fields.map((field) => {
    const override = overrides.find((o) => o.name === field.name);
    if (!override) return field;
    if (field.required && override.hidden) {
      throw new Error(`Cannot hide required field: ${field.name}`);
    }
    return { ...field, ...override };
  });

  const added = overrides.filter((o) => !base.fields.some((f) => f.name === o.name));
  return { ...base, fields: [...merged, ...added].filter((f) => !f.hidden) };
}