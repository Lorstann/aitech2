import type { Task, BoardState } from '../types';

/** Creates a valid Task with safe defaults. Override any field as needed. */
export const createTestTask = (overrides: Partial<Task> = {}): Task => ({
  id: `test-task-${Math.random().toString(36).slice(2)}`,
  title: 'Test task',
  status: 'todo',
  createdAt: '2026-01-01T00:00:00.000Z',
  ...overrides,
});

/** Creates a valid BoardState with the given number of empty columns. */
export const createTestBoard = (tasks: Task[] = []): BoardState => ({
  tasks,
});
