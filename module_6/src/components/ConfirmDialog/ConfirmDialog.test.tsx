import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import ConfirmDialog from './index';

const onConfirm = vi.fn();
const onCancel = vi.fn();

const renderDialog = (message = 'Delete this task? This cannot be undone.') =>
  render(
    <ConfirmDialog message={message} onConfirm={onConfirm} onCancel={onCancel} />,
  );

describe('ConfirmDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should display exact message text when rendered', () => {
    renderDialog();
    expect(
      screen.getByText('Delete this task? This cannot be undone.'),
    ).toBeInTheDocument();
  });

  it('should have role="dialog" and aria-modal="true"', () => {
    renderDialog();
    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveAttribute('aria-modal', 'true');
  });

  it('should call onConfirm when Delete button is clicked', async () => {
    renderDialog();
    await userEvent.click(screen.getByRole('button', { name: /^delete$/i }));
    expect(onConfirm).toHaveBeenCalledOnce();
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('should call onCancel when Cancel button is clicked', async () => {
    renderDialog();
    await userEvent.click(screen.getByRole('button', { name: /cancel/i }));
    expect(onCancel).toHaveBeenCalledOnce();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('should call onCancel when Escape is pressed', async () => {
    renderDialog();
    await userEvent.keyboard('{Escape}');
    expect(onCancel).toHaveBeenCalledOnce();
  });
});
