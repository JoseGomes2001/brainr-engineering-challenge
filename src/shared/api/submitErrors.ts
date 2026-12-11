export type SubmitErrors = {
    fieldErrors: Record<string, string>;
    formErrors: string[];
};

function isObject(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function normalizeErrors(status: number, body: unknown): SubmitErrors {
    if (!isObject(body)) return { fieldErrors: {}, formErrors: [`Unexpected error (${status}).`] };

    const result: SubmitErrors = { fieldErrors: {}, formErrors: [] };

    // Formato A (production-orders): { errors: [{ field, code, message }] }
    if (Array.isArray(body.errors)) {
        for (const error of body.errors) {
            if (!isObject(error) || typeof error.message !== 'string') continue;

            if (typeof error.field === 'string') {
                result.fieldErrors[error.field] ??= error.message;
            } else {
                result.formErrors.push(error.message);
            }
        }
    }

    // Formato B (quality-inspections): { message, fieldErrors: { campo: msg } }
    if (isObject(body.fieldErrors)) {
        for (const [field, message] of Object.entries(body.fieldErrors)) {
            if (typeof message === 'string') {
                result.fieldErrors[field] = message;
            }
        }
    }

    // Só { message } (409 das inspeções, 404, 500)
    const noFieldErrors = Object.keys(result.fieldErrors).length === 0;

    if (typeof body.message === 'string' && noFieldErrors) {
        result.formErrors.push(body.message);
    }

    // Não percebemos o body
    if (Object.keys(result.fieldErrors).length === 0 && result.formErrors.length === 0) {
        result.formErrors.push(`Unexpected error (${status}).`);
    }

    return result;
}