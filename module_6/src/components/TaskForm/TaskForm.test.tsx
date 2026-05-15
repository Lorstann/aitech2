import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { setupLocalStorageMock } from '../../test-utils/localStorageMock';
import { getTasks } from '../../services/storage';
import TaskForm from './index';

const onClose = vi.fn();
const onTaskCreated = vi.fn();

const renderForm = () =>
  render(<TaskForm onClose={onClose} onTaskCreated={onTaskCreated} />);

describe('TaskForm', () => {
  beforeEach(() => {
    setupLocalStorageMock();
    vi.clearAllMocks();
  });

  it('should add task card to To Do column when valid title is submitted', async () => {
    renderForm();
    await userEvent.type(screen.getByLabelText(/title/i), 'Write unit tests');
    await userEvent.click(screen.getByRole('button', { name: /submit/i }));
    expect(onTaskCreated).toHaveBeenCalledOnce();
    const [task] = onTaskCreated.mock.calls[0] as [{ title: string; status: string }[]];
    expect(task).toHaveLength(1);
    expect(task[0].status).toBe('todo');
  });

  it('should display both title and tag on new task when tag is provided', async () => {
    renderForm();
    await userEvent.type(screen.getByLabelText(/title/i), 'Fix login bug');
    await userEvent.type(screen.getByLabelText(/tag/i), 'ClientA');
    await userEvent.click(screen.getByRole('button', { name: /submit/i }));
    const [tasks] = onTaskCreated.mock.calls[0] as [{ title: string; tag?: string }[]];
    expect(tasks[0].title).toBe('Fix login bug');
    expect(tasks[0].tag).toBe('ClientA');
  });

  it('should persist new task to localStorage on form submit', async () => {
    renderForm();
    await userEvent.type(screen.getByLabelText(/title/i), 'Persisted task');
    await userEvent.click(screen.getByRole('button', { name: /submit/i }));
    expect(getTasks()).toHaveLength(1);
    expect(getTasks()[0].title).toBe('Persisted task');
  });

  it('should close form without creating task when Cancel is clicked', async () => {
    renderForm();
    await userEvent.type(screen.getByLabelText(/title/i), 'Draft task');
    await userEvent.click(screen.getByRole('button', { name: /cancel/i }));
    expect(onClose).toHaveBeenCalledOnce();
    expect(getTasks()).toHaveLength(0);
  });

  it('should show title error and not submit when title is empty', async () => {
    renderForm();
    await userEvent.click(screen.getByRole('button', { name: /submit/i }));
    expect(screen.getByRole('alert')).toHaveTextContent('Task title is required');
    expect(onTaskCreated).not.toHaveBeenCalled();
  });

  it('should have title input focused on render', () => {
    renderForm();
    expect(screen.getByLabelText(/title/i)).toHaveFocus();
  });
});
