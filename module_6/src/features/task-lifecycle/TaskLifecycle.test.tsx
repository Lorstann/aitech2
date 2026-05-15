import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { setupLocalStorageMock } from '../../test-utils/localStorageMock';
import { createTestTask } from '../../test-utils/factories';
import { saveTask, getTasks } from '../../services/storage';
import TaskLifecycle from './index';

describe('TaskLifecycle', () => {
  beforeEach(() => {
    setupLocalStorageMock();
    vi.clearAllMocks();
  });

  // ── US4: Inline Edit ────────────────────────────────────────────────────────

  it('should show inline edit form pre-filled with current title and tag when edit button clicked', async () => {
    const task = createTestTask({ title: 'Original title', tag: 'ClientA' });
    saveTask(task);
    render(<TaskLifecycle />);
    await userEvent.click(screen.getByRole('button', { name: /edit/i }));
    expect(screen.getByDisplayValue('Original title')).toBeInTheDocument();
    expect(screen.getByDisplayValue('ClientA')).toBeInTheDocument();
  });

  it('should update card display and localStorage when valid new title is saved', async () => {
    const task = createTestTask({ id: 'e1', title: 'Old title' });
    saveTask(task);
    render(<TaskLifecycle />);
    await userEvent.click(screen.getByRole('button', { name: /edit/i }));
    const input = screen.getByDisplayValue('Old title');
    await userEvent.clear(input);
    await userEvent.type(input, 'Refactor auth module');
    await userEvent.click(screen.getByRole('button', { name: /save/i }));
    expect(screen.getByText('Refactor auth module')).toBeInTheDocument();
    expect(getTasks()[0].title).toBe('Refactor auth module');
  });

  it('should discard changes and show original title when Escape is pressed', async () => {
    const task = createTestTask({ id: 'e2', title: 'Original' });
    saveTask(task);
    render(<TaskLifecycle />);
    await userEvent.click(screen.getByRole('button', { name: /edit/i }));
    await userEvent.clear(screen.getByDisplayValue('Original'));
    await userEvent.type(screen.getByRole('textbox', { name: /title/i }), 'Changed');
    await userEvent.keyboard('{Escape}');
    expect(screen.getByText('Original')).toBeInTheDocument();
    expect(getTasks()[0].title).toBe('Original');
  });

  it('should persist updated title in localStorage after simulated page reload', async () => {
    const task = createTestTask({ id: 'e3', title: 'Before edit' });
    saveTask(task);
    const { unmount } = render(<TaskLifecycle />);
    await userEvent.click(screen.getByRole('button', { name: /edit/i }));
    const input = screen.getByDisplayValue('Before edit');
    await userEvent.clear(input);
    await userEvent.type(input, 'After edit');
    await userEvent.click(screen.getByRole('button', { name: /save/i }));
    unmount();
    // Re-render simulates page reload (state rehydrated from storage)
    render(<TaskLifecycle />);
    expect(screen.getByText('After edit')).toBeInTheDocument();
  });

  it('should show "Task title is required" error and keep form open when title is cleared and Save clicked', async () => {
    const task = createTestTask({ title: 'Has title' });
    saveTask(task);
    render(<TaskLifecycle />);
    await userEvent.click(screen.getByRole('button', { name: /edit/i }));
    await userEvent.clear(screen.getByDisplayValue('Has title'));
    await userEvent.click(screen.getByRole('button', { name: /save/i }));
    expect(screen.getByRole('alert')).toHaveTextContent('Task title is required');
    expect(screen.getByRole('button', { name: /save/i })).toBeInTheDocument();
  });

  // ── US5: Delete with Confirmation ───────────────────────────────────────────

  it('should display exact confirmation text when delete button is clicked', async () => {
    saveTask(createTestTask({ title: 'Doomed task' }));
    render(<TaskLifecycle />);
    await userEvent.click(screen.getByRole('button', { name: /delete/i }));
    expect(
      screen.getByText('Delete this task? This cannot be undone.'),
    ).toBeInTheDocument();
  });

  it('should remove task card and update localStorage when Delete is confirmed', async () => {
    saveTask(createTestTask({ id: 'd1', title: 'Remove me' }));
    render(<TaskLifecycle />);
    // Open confirm dialog via TaskCard's Delete button
    await userEvent.click(screen.getByRole('button', { name: /delete/i }));
    // Confirm via the dialog's Delete button (both exist now; use getByRole inside dialog)
    const dialog = screen.getByRole('dialog');
    const confirmBtn = dialog.querySelector('button[aria-label="Delete"]') as HTMLElement;
    await userEvent.click(confirmBtn);
    expect(screen.queryByText('Remove me')).not.toBeInTheDocument();
    expect(getTasks()).toHaveLength(0);
  });

  it('should keep task unchanged when Cancel is clicked in confirmation dialog', async () => {
    saveTask(createTestTask({ title: 'Keep me' }));
    render(<TaskLifecycle />);
    await userEvent.click(screen.getByRole('button', { name: /delete/i }));
    await userEvent.click(screen.getByRole('button', { name: /cancel/i }));
    expect(screen.getByText('Keep me')).toBeInTheDocument();
    expect(getTasks()).toHaveLength(1);
  });
});
