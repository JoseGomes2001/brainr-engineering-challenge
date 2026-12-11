import { describe, expect, it } from 'vitest';
import { normalizeErrors } from './submitErrors';

describe('normalizeErrors', () => {
    it('maps production-order field errors (422)', () => {
        const body = {
            errors: [
                { field: 'quantity', code: 'MAX_CAPACITY', message: 'Quantity exceeds the plant capacity (5000).' },
            ],
        };

        expect(normalizeErrors(422, body)).toEqual({
            fieldErrors: { quantity: 'Quantity exceeds the plant capacity (5000).' },
            formErrors: [],
        });
    });

    it('maps several production-order field errors at once', () => {
        const body = {
            errors: [
                { field: 'quantity', code: 'MAX_CAPACITY', message: 'Quantity exceeds the plant capacity (5000).' },
                { field: 'productionDate', code: 'DATE_IN_PAST', message: 'Production date cannot be in the past.' },
            ],
        };

        expect(normalizeErrors(422, body)).toEqual({
            fieldErrors: {
                quantity: 'Quantity exceeds the plant capacity (5000).',
                productionDate: 'Production date cannot be in the past.',
            },
            formErrors: [],
        });
    });

    it('maps a production-order conflict to a form error (409)', () => {
        const body = {
            errors: [
                { field: null, code: 'DUPLICATE_ORDER', message: 'Production order PO-00001 already exists.' },
            ],
        };

        expect(normalizeErrors(409, body)).toEqual({
            fieldErrors: {},
            formErrors: ['Production order PO-00001 already exists.'],
        });
    });

    it('maps quality-inspection field errors without the generic message (400)', () => {
        const body = {
            message: 'Validation failed',
            fieldErrors: { inspectionDate: 'Inspection date cannot be in the future.' },
        };

        expect(normalizeErrors(400, body)).toEqual({
            fieldErrors: { inspectionDate: 'Inspection date cannot be in the future.' },
            formErrors: [],
        });
    });

    it('maps a quality-inspection conflict to a form error (409)', () => {
        const body = { message: 'Product PRD-B already has an inspection (APPROVED) registered on 2026-12-11.' };

        expect(normalizeErrors(409, body)).toEqual({
            fieldErrors: {},
            formErrors: ['Product PRD-B already has an inspection (APPROVED) registered on 2026-12-11.'],
        });
    });

    it('falls back to a generic error when the body is unknown', () => {
        expect(normalizeErrors(502, null)).toEqual({
            fieldErrors: {},
            formErrors: ['Unexpected error (502).'],
        });
    });

    it('ignores error items without a message', () => {
        const body = {
            errors: [
                { field: null, code: 'DUPLICATE_ORDER' },
            ],
        };

        expect(normalizeErrors(409, body)).toEqual({
            fieldErrors: {},
            formErrors: ['Unexpected error (409).']
        });
    });

    it('keeps the first message when a field has several errors', () => {
        const body = {
            errors: [
                { field: 'quantity', code: 'A', message: 'First message' },
                { field: 'quantity', code: 'B', message: 'Second message' },
            ],
        };

        expect(normalizeErrors(422, body).fieldErrors.quantity).toBe('First message');
    });
});