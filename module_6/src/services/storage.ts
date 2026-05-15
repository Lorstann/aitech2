import type { Task, BoardState } from '../types';

/** Storage key — the single source of truth for all board data. */
const BOARD_KEY = 'task-board:state';

/** Read the full board state from localStorage. Returns empty board on miss or parse error. */
export const getBoard = (): BoardState => {
  const raw = localStorage.getItem(BOARD_KEY);
  if (!raw) return { tasks: [] };
  try {
    return JSON.parse(raw) as BoardState;
  } catch {
    return { tasks: [] };
  }
};

/** Persist the full board state to localStorage. */
const saveBoard = (state: BoardState): void => {
  localStorage.setItem(BOARD_KEY, JSON.stringify(state));
};

/** Read all tasks. */
export const getTasks = (): Task[] => getBoard().tasks;

/** Append a new task. */
export const saveTask = (task: Task): void => {
  const state = getBoard();
  saveBoard({ ...state, tasks: [...state.tasks, task] });
};

/** Replace a task (matched by id). No-op if id not found. */
export const updateTask = (updated: Task): void => {
  const state = getBoard();
  saveBoard({
    ...state,
    tasks: state.tasks.map((t) => (t.id === updated.id ? updated : t)),
  });
};

/** Remove a task by id. No-op if id not found. */
export const deleteTask = (id: string): void => {
  const state = getBoard();
  saveBoard({ ...state, tasks: state.tasks.filter((t) => t.id !== id) });
};
