import { normalizeErrors, type SubmitErrors } from './submitErrors';

export type SubmitResult =
  | { ok: true; data: unknown }
  | { ok: false; errors: SubmitErrors };

export async function submitForm(
  endpoint: string,
  values: Record<string, unknown>,
): Promise<SubmitResult> {
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values),
    });

    // Lê o JSON; se não houver ou vier estragado, fica null
    const body = await response.json().catch(() => null);

    if (response.ok) {
      return { ok: true, data: body };
    }
    return { ok: false, errors: normalizeErrors(response.status, body) };
  } catch {
    // Não chegou a haver resposta (sem rede, servidor em baixo...)
    return {
      ok: false,
      errors: { fieldErrors: {}, formErrors: ['Could not reach the server. Please try again.'] },
    };
  }
}