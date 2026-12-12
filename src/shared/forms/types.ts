export type Option = { value: string; label: string };
export type OptionsFrom = { url: string; value: string; label: string };

export type FieldSchema = {
  name: string;
  type: string;
  label: string;
  default?: string | number;
  options?: Option[];
  optionsFrom?: OptionsFrom
};

export type FormSchema = {
  id: string;
  title: string;
  submitTo: string;
  fields: FieldSchema[];
};