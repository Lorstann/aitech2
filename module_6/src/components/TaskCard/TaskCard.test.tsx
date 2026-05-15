import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { createTestTask } from '../../test-utils/factories';
import TaskCard from './index';

const onEdit = vi.fn();
const onDelete = vi.fn();

const renderCard = (overrides = {}) =>
  render(
    <TaskCard
      task={createTestTask(overrides)}
      onEdit={onEdit}
      onDelete={onDelete}
    />,
  );

describe('TaskCard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should display title and tag label when task has both', () => {
    renderCard({ title: 'Write tests', tag: 'ClientA' });
    expect(screen.getByText('Write tests')).toBeInTheDocument();
    expect(screen.getByText('ClientA')).toBeInTheDocument();
  });

  it('should not render tag element when task has no tag', () => {
    renderCard({ title: 'No tag task', tag: undefined });
    expect(screen.queryByRole('mark')).not.toBeInTheDocument();
    expect(screen.queryByTestId('tag-label')).not.toBeInTheDocument();
  });

  it('should show edit and delete buttons at all times without hover', () => {
    renderCard();
    expect(screen.getByRole('button', { name: /edit/i })).toBeVisible();
    expect(screen.getByRole('button', { name: /delete/i })).toBeVisible();
  });

  it('should display full 140-character title without truncation or layout overflow', () => {
    const longTitle = 'A'.repeat(140);
    renderCard({ title: longTitle });
    expect(screen.getByText(longTitle)).toBeInTheDocument();
  });

  it('should have role="article" and announce title as accessible name', () => {
    renderCard({ title: 'Accessible task' });
    const article = screen.getByRole('article');
    expect(article).toBeInTheDocument();
    expect(article).toHaveAccessibleName('Accessible task');
  });

  it('should call onEdit callback when edit button is clicked', async () => {
    renderCard();
    await userEvent.click(screen.getByRole('button', { name: /edit/i }));
    expect(onEdit).toHaveBeenCalledOnce();
  });

  it('should call onDelete callback when delete button is clicked', async () => {
    renderCard();
    await userEvent.click(screen.getByRole('button', { name: /delete/i }));
    expect(onDelete).toHaveBeenCalledOnce();
  });
});
