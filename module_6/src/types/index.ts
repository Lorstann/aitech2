/** Status values a task can hold. */
export type TaskStatus = 'todo' | 'inProgress' | 'done';

/** Core task entity — stored in localStorage. */
export interface Task {
  id: string;
  title: string;
  status: TaskStatus;
  createdAt: string;
  tag?: string;
}

/** Root state shape persisted to localStorage. */
export interface BoardState {
  tasks: Task[];
}
