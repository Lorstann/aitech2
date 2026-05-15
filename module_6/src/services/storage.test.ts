import { describe, it, expect, beforeEach } from 'vitest';
import { setupLocalStorageMock } from '../test-utils/localStorageMock';
import { createTestTask } from '../test-utils/factories';
import { getTasks, saveTask, updateTask, deleteTask } from './storage';

describe('storage', () => {
  beforeEach(() => {
    setupLocalStorageMock();
  });

  it('should return empty array when no tasks are stored', () => {
    expect(getTasks()).toEqual([]);
  });

  it('should persist a task and return it', () => {
    const task = createTestTask({ title: 'Write tests' });
    saveTask(task);
    expect(getTasks()).toHaveLength(1);
    expect(getTasks()[0].title).toBe('Write tests');
  });

  it('should append multiple tasks', () => {
    saveTask(createTestTask({ id: '1', title: 'First' }));
    saveTask(createTestTask({ id: '2', title: 'Second' }));
    expect(getTasks()).toHaveLength(2);
  });

  it('should update an existing task by id', () => {
    const task = createTestTask({ id: 'abc', title: 'Original' });
    saveTask(task);
    updateTask({ ...task, title: 'Updated' });
    expect(getTasks()[0].title).toBe('Updated');
  });

  it('should not change other tasks when updating one', () => {
    const t1 = createTestTask({ id: '1', title: 'First' });
    const t2 = createTestTask({ id: '2', title: 'Second' });
    saveTask(t1);
    saveTask(t2);
    updateTask({ ...t1, title: 'First (edited)' });
    const tasks = getTasks();
    expect(tasks.find((t) => t.id === '2')?.title).toBe('Second');
  });

  it('should remove a task by id', () => {
    const task = createTestTask({ id: 'del-me' });
    saveTask(task);
    deleteTask('del-me');
    expect(getTasks()).toHaveLength(0);
  });

  it('should not remove other tasks when deleting one', () => {
    saveTask(createTestTask({ id: '1' }));
    saveTask(createTestTask({ id: '2' }));
    deleteTask('1');
    expect(getTasks()).toHaveLength(1);
    expect(getTasks()[0].id).toBe('2');
  });

  it('should return empty array when stored data is invalid JSON', () => {
    localStorage.setItem('task-board:state', 'not-json');
    expect(getTasks()).toEqual([]);
  });
});
