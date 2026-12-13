import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { FormRenderer } from './FormRenderer';

describe('FormRenderer', () => {
  it('saves a production order', async () => {
    render(<FormRenderer formId="production-order" />);

    await userEvent.click(await screen.findByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Saved')).toBeInTheDocument();
  });

  it('shows a 422 error under the field it belongs to', async () => {
    render(<FormRenderer formId="production-order" />);

    const quantity = await screen.findByRole('spinbutton', { name: 'Quantity' });
    await userEvent.clear(quantity);
    await userEvent.type(quantity, '6000');
    await userEvent.click(await screen.findByRole('button', { name: 'Save' }));

    const label = quantity.closest('label')!;
    expect(await within(label).findByText('Quantity exceeds the plant capacity (5000).')).toBeInTheDocument();
    expect(quantity).toHaveAttribute('aria-invalid', 'true');
  });

  it('shows a 409 conflict as a form-level error', async () => {
    render(<FormRenderer formId="production-order" />);

    await userEvent.click(await screen.findByRole('button', { name: 'Save' }));
    await screen.findByText('Saved');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    const message = await screen.findByText(/already exists/);
    expect(message).toBeInTheDocument();
    expect(message.closest('label')).toBeNull();
  });

  it('shows an error when the form does not exist', async () => {
    render(<FormRenderer formId="does-not-exist" />);

    expect(await screen.findByText(/Unknown form/)).toBeInTheDocument();
  });

  it('saves a quality inspection', async () => {
    render(<FormRenderer formId="quality-inspection" />);
    await userEvent.click(await screen.findByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Saved')).toBeInTheDocument();
  });

  it('shows the tenant fields', async () => {
    render(<FormRenderer formId="production-order" tenant="fabrica-a" />);
    expect(await screen.findByLabelText('Shift')).toBeInTheDocument();
  });
});