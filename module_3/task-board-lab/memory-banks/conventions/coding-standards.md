# Coding Standards: Task Board Lab

A comprehensive guide to code organization, naming, patterns, testing, and quality expectations for the Task Board project.

**Primary Source:** [AGENTS.md](../../AGENTS.md) — read that first.  
**Language:** TypeScript + React 18 (strict mode)  
**Key Principle:** Spec-Driven Development — no code without a Story.

---

## 1. Naming Conventions

**Rule:** Be explicit, be consistent, be searchable.

### Components

| Category | Convention | Example | Notes |
|----------|-----------|---------|-------|
| React Component | PascalCase | `TaskCard`, `BoardColumn`, `CreateTaskForm` | One per file, exported as default + named |
| Component Props | `[ComponentName]Props` | `TaskCardProps`, `BoardColumnProps` | Interface in same file as component |
| Internal component | PascalCase | `ColumnHeader`, `TaskActions` | Nested within parent feature folder |

**✅ Good:**
```typescript
interface TaskCardProps {
  taskId: string;
  title: string;
  onDelete: () => void;
}

export const TaskCard = (props: TaskCardProps): JSX.Element => {
  // ...
}
```

**❌ Bad:**
```typescript
// Don't use React.FC
export const TaskCard: React.FC = ({ taskId }) => { }

// Don't omit Props interface
export const TaskCard = (props) => { }

// Don't use default props for components
function TaskCard(props = {}) { }
```

---

### Hooks

| Category | Convention | Example | Notes |
|----------|-----------|---------|-------|
| Custom hook | `use[Name]` camelCase | `useTasks`, `useLocalStorage`, `useBoardState` | Reusable across components |
| Internal hook | Private or `_use[Name]` | `_useKeyboardHandler` (if not exported) | Component-specific helpers |
| Hook parameter | camelCase | `initialTasks`, `storageKey` | Same as regular variables |

**✅ Good:**
```typescript
// Exported custom hook
export const useTasks = (): Task[] => {
  const [tasks, setTasks] = useState<Task[]>([]);
  // ...
  return tasks;
}

// Used in component
const MyComponent = (): JSX.Element => {
  const tasks = useTasks();
}
```

**❌ Bad:**
```typescript
// Don't violate hook rules
export const getTasks = (): Task[] => {
  // Can't call hooks inside if/loop
  if (condition) {
    const [tasks, setTasks] = useState();
  }
}
```

---

### Functions & Methods

| Category | Convention | Example | Notes |
|----------|-----------|---------|-------|
| Pure function | camelCase | `formatTaskTitle`, `validateEmail`, `sortByDueDate` | Utility functions in `utils/` |
| Service method | camelCase | `storageService.saveTask`, `taskService.createTask` | Service layer functions |
| Event handler | `handle[EventName]` | `handleCreateTask`, `handleDragStart`, `handleKeyDown` | Component methods for events |
| Getter | `get[Name]` or plain camelCase | `getTasksForColumn`, `tasks` | Data accessors |
| Setter | `set[Name]` | `setTasks`, `setSelectedTaskId` | State updates (React convention) |
| Validator | `is[Name]` or `validate[Name]` | `isValidEmail`, `validateTaskTitle` | Boolean predicates |

**✅ Good:**
```typescript
// Service function
export const createTask = (title: string): Task => {
  return { id: generateId(), title, status: 'todo' };
}

// Event handler
const handleCreateTask = (title: string): void => {
  const task = createTask(title);
  storageService.saveTask(task);
}

// Validator
const isValidTaskTitle = (title: string): boolean => {
  return title.trim().length > 0 && title.length <= 255;
}
```

---

### Variables & Constants

| Category | Convention | Example | Notes |
|----------|-----------|---------|-------|
| Local variable | camelCase | `currentTask`, `columnId`, `isLoading` | Standard variables |
| Boolean variable | `is[Name]` or `has[Name]` | `isVisible`, `hasError`, `isLoading` | Makes intent clear |
| Array variable | Plural camelCase | `tasks`, `columns`, `selectedIds` | Indicates multiple items |
| Constant (module level) | UPPER_SNAKE_CASE | `MAX_TASK_LENGTH`, `DEFAULT_COLUMN_ID` | Never changes |
| Constant (enum) | PascalCase values | `enum TaskStatus { Todo, InProgress, Done }` | TypeScript enums |

**✅ Good:**
```typescript
const MAX_TASK_TITLE_LENGTH = 255;
const DEFAULT_COLUMN_ORDER = ['todo', 'in-progress', 'done'];

interface TaskState {
  currentTask: Task | null;
  isLoading: boolean;
  hasError: boolean;
  tasks: Task[];
}

const [isVisible, setIsVisible] = useState(false);
```

---

### Types & Interfaces

| Category | Convention | Example | Notes |
|----------|-----------|---------|-------|
| Interface | PascalCase | `Task`, `Column`, `BoardState` | Object shapes, extends |
| Type alias | PascalCase | `TaskStatus`, `ColumnPosition` | Unions, intersections |
| Enum | PascalCase, UPPER_SNAKE_CASE values | `enum Status { TODO, IN_PROGRESS }` | Fixed set of values |
| Generic type param | Single UPPER letter | `<T>`, `<K, V>` | Template types |

**✅ Good:**
```typescript
interface Task {
  id: string;
  title: string;
  columnId: string;
  createdAt: Date;
}

type TaskStatus = 'todo' | 'in-progress' | 'done';

enum TaskPriority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
}

// Generic utility
const filterByProperty = <T, K extends keyof T>(
  items: T[],
  key: K,
  value: T[K]
): T[] => items.filter((item) => item[key] === value);
```

---

### CSS Class Names (CSS Modules)

| Category | Convention | Example | Notes |
|----------|-----------|---------|-------|
| Root component class | camelCase | `.taskCard`, `.boardColumn` | Matches component name (lowercase) |
| Modifier class | `[name]--[modifier]` | `.taskCard--completed`, `.column--active` | BEM-style |
| Nested element | `[name]__[element]` | `.taskCard__title`, `.column__header` | BEM element |
| State class | Kebab-case with prefix | `.is-hidden`, `.has-error` | Utility-style state |

**✅ Good:**
```css
/* TaskCard.module.css */
.taskCard {
  padding: 1rem;
  border: 1px solid #ddd;
  border-radius: 4px;
}

.taskCard--completed {
  opacity: 0.6;
  text-decoration: line-through;
}

.taskCard__title {
  font-weight: 600;
  margin: 0 0 0.5rem 0;
}

.is-dragging {
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
}
```

**✅ Import & Use:**
```typescript
import styles from './TaskCard.module.css';

export const TaskCard = (): JSX.Element => (
  <div className={styles.taskCard}>
    <h3 className={styles.taskCard__title}>Task</h3>
  </div>
);
```

---

## 2. File Structure & Organization

### Directory Layout

```
src/
├── components/                # Reusable, dumb UI components
│   ├── Button/
│   │   ├── index.tsx         # Component definition
│   │   ├── Button.module.css # Styles
│   │   └── Button.test.tsx   # Tests
│   ├── TaskCard/
│   ├── BoardColumn/
│   └── ...
├── features/                  # Feature modules (1:1 with Epics)
│   ├── BoardFoundation/       # Epic: Board Foundation
│   │   ├── index.tsx
│   │   ├── Board.tsx
│   │   ├── BoardContext.tsx
│   │   └── Board.module.css
│   ├── TaskLifecycle/         # Epic: Task Lifecycle
│   │   ├── index.tsx
│   │   ├── CreateTaskForm.tsx
│   │   ├── EditTaskForm.tsx
│   │   └── TaskLifecycle.module.css
│   └── ...
├── hooks/                     # Custom React hooks
│   ├── useTasks.ts
│   ├── useLocalStorage.ts
│   ├── useBoardState.ts
│   └── useKeyboardHandler.ts
├── services/                  # Business logic, no UI
│   ├── storage.ts            # localStorage wrapper (CRITICAL)
│   ├── taskService.ts        # Task CRUD operations
│   ├── boardService.ts       # Board-level operations
│   └── ...
├── types/                     # Shared type definitions
│   └── index.ts              # Re-export all types here
├── utils/                     # Pure utility functions
│   ├── formatters.ts         # Date, string formatting
│   ├── validators.ts         # Input validation
│   ├── generators.ts         # ID generation, etc.
│   └── ...
├── App.tsx                   # Root component
├── App.module.css            # Root styles
├── main.tsx                  # Vite entry point
└── vite-env.d.ts             # Vite type definitions
```

### Component File Organization

**Pattern: One component per folder**

```
src/components/TaskCard/
├── index.tsx                 # Component definition (export default)
├── TaskCard.module.css       # Styles (scoped to this component)
└── TaskCard.test.tsx         # Tests (co-located)
```

**✅ Good `index.tsx`:**
```typescript
import styles from './TaskCard.module.css';
import type { Task } from '@/types';

interface TaskCardProps {
  task: Task;
  onUpdate: (task: Task) => void;
  onDelete: (taskId: string) => void;
}

export const TaskCard = ({
  task,
  onUpdate,
  onDelete,
}: TaskCardProps): JSX.Element => {
  return (
    <div className={styles.taskCard}>
      <h3 className={styles.taskCard__title}>{task.title}</h3>
      <button onClick={() => onDelete(task.id)}>Delete</button>
    </div>
  );
};

export default TaskCard;
```

---

### Feature Organization

**Pattern: One feature folder per Epic**

```
src/features/TaskLifecycle/
├── index.tsx                    # Entry point, re-exports
├── CreateTaskForm.tsx           # Sub-component
├── EditTaskForm.tsx             # Sub-component
├── TaskActions.tsx              # Shared task actions
├── TaskLifecycle.module.css     # Shared styles
└── useTaskForm.ts               # Feature-specific hook
```

**✅ Good `index.tsx`:**
```typescript
// features/TaskLifecycle/index.tsx
export { CreateTaskForm } from './CreateTaskForm';
export { EditTaskForm } from './EditTaskForm';
export { useTaskForm } from './useTaskForm';
```

---

### Services: The Storage Gateway

**CRITICAL: All localStorage access goes through `services/storage.ts`**

```typescript
// src/services/storage.ts

const STORAGE_KEYS = {
  TASKS: 'task-board:tasks',
  COLUMNS: 'task-board:columns',
  BOARD_STATE: 'task-board:state',
} as const;

export const storageService = {
  // Tasks
  getTasks: (): Task[] => {
    const json = localStorage.getItem(STORAGE_KEYS.TASKS);
    return json ? JSON.parse(json) : [];
  },

  saveTasks: (tasks: Task[]): void => {
    localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(tasks));
  },

  // Columns
  getColumns: (): Column[] => {
    const json = localStorage.getItem(STORAGE_KEYS.COLUMNS);
    return json ? JSON.parse(json) : [];
  },

  saveColumns: (columns: Column[]): void => {
    localStorage.setItem(STORAGE_KEYS.COLUMNS, JSON.stringify(columns));
  },

  // Clear all data
  clear: (): void => {
    Object.values(STORAGE_KEYS).forEach((key) => {
      localStorage.removeItem(key);
    });
  },
};
```

**✅ Good: Use the service in components**
```typescript
const MyComponent = (): JSX.Element => {
  const [tasks, setTasks] = useState<Task[]>(() => {
    return storageService.getTasks();
  });

  const handleAddTask = (title: string): void => {
    const newTask = { id: generateId(), title };
    const updated = [...tasks, newTask];
    setTasks(updated);
    storageService.saveTasks(updated);
  };

  return <div>...</div>;
};
```

**❌ Bad: Never call localStorage directly**
```typescript
const MyComponent = (): JSX.Element => {
  const handleAddTask = (title: string): void => {
    const tasks = JSON.parse(localStorage.getItem('tasks') || '[]');
    // ❌ WRONG: Violates storage abstraction
  };
};
```

---

## 3. Code Organization Patterns

### React Component Pattern

**Mandatory structure for all components:**

1. **Imports** (external, then internal)
2. **Type/Interface definitions** (Props, state types)
3. **Component function** (with explicit return type)
4. **Event handlers** (inside component)
5. **Export** (default + named)

**✅ Example:**
```typescript
import { useState } from 'react';
import { storageService } from '@/services/storage';
import type { Task } from '@/types';
import styles from './TaskForm.module.css';

interface TaskFormProps {
  onSubmit: (task: Task) => void;
}

export const TaskForm = ({ onSubmit }: TaskFormProps): JSX.Element => {
  const [title, setTitle] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    setTitle(e.currentTarget.value);
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>): void => {
    e.preventDefault();

    if (!title.trim()) {
      setError('Task title cannot be empty');
      return;
    }

    const newTask: Task = {
      id: generateId(),
      title: title.trim(),
      columnId: 'todo',
      createdAt: new Date(),
    };

    onSubmit(newTask);
    setTitle('');
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <input
        className={styles.input}
        value={title}
        onChange={handleChange}
        placeholder="Enter task..."
      />
      {error && <span className={styles.error}>{error}</span>}
      <button type="submit" className={styles.button}>
        Add Task
      </button>
    </form>
  );
};

export default TaskForm;
```

---

### Service Layer Pattern

**Services are pure functions, no React hooks:**

```typescript
// src/services/taskService.ts

import type { Task } from '@/types';
import { storageService } from './storage';

/**
 * Retrieve all tasks
 */
export const getAllTasks = (): Task[] => {
  return storageService.getTasks();
};

/**
 * Create a new task
 */
export const createTask = (title: string, columnId: string): Task => {
  const task: Task = {
    id: generateId(),
    title,
    columnId,
    createdAt: new Date(),
  };
  
  const tasks = getAllTasks();
  tasks.push(task);
  storageService.saveTasks(tasks);
  
  return task;
};

/**
 * Update an existing task
 */
export const updateTask = (taskId: string, updates: Partial<Task>): Task => {
  const tasks = getAllTasks();
  const index = tasks.findIndex((t) => t.id === taskId);
  
  if (index === -1) {
    throw new Error(`Task ${taskId} not found`);
  }
  
  tasks[index] = { ...tasks[index], ...updates };
  storageService.saveTasks(tasks);
  
  return tasks[index];
};

/**
 * Delete a task by ID
 */
export const deleteTask = (taskId: string): void => {
  const tasks = getAllTasks().filter((t) => t.id !== taskId);
  storageService.saveTasks(tasks);
};
```

---

### Custom Hook Pattern

**Hooks manage state + side side, call services:**

```typescript
// src/hooks/useTasks.ts

import { useEffect, useState } from 'react';
import { taskService } from '@/services/taskService';
import type { Task } from '@/types';

export const useTasks = (): {
  tasks: Task[];
  addTask: (title: string) => void;
  deleteTask: (id: string) => void;
  isLoading: boolean;
} => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Load tasks on mount
  useEffect(() => {
    const loaded = taskService.getAllTasks();
    setTasks(loaded);
    setIsLoading(false);
  }, []);

  const addTask = (title: string): void => {
    const newTask = taskService.createTask(title, 'todo');
    setTasks((prev) => [...prev, newTask]);
  };

  const deleteTask = (id: string): void => {
    taskService.deleteTask(id);
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  return { tasks, addTask, deleteTask, isLoading };
};
```

---

## 4. Comments & Documentation

### JSDoc for Exported Functions

**Required for all exported functions and types:**

```typescript
/**
 * Create a new task and persist to storage
 *
 * @param title - The task title (required, max 255 chars)
 * @param columnId - The column where task will appear
 * @returns The created Task object
 * @throws Error if title is empty or exceeds max length
 *
 * @example
 * const task = createTask('Buy groceries', 'todo');
 */
export const createTask = (
  title: string,
  columnId: string
): Task => {
  // ...
};

/**
 * Represents a task in the board
 *
 * @interface Task
 * @property {string} id - Unique identifier
 * @property {string} title - Task title
 * @property {string} columnId - Associated column (todo, in-progress, done)
 * @property {Date} createdAt - Creation timestamp
 * @property {Date} [updatedAt] - Last update timestamp (optional)
 */
export interface Task {
  id: string;
  title: string;
  columnId: string;
  createdAt: Date;
  updatedAt?: Date;
}
```

---

### Inline Comments (Sparingly)

**Only when the *why* is non-obvious. Never comment *what*.**

**✅ Good:**
```typescript
// Debounce auto-save to avoid excessive localStorage writes
const debouncedSave = debounce(() => {
  storageService.saveTasks(tasks);
}, 1000);

// BCP 47 language tag for date formatting
const formatter = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
});
```

**❌ Bad:**
```typescript
// Increment counter
counter++;

// Check if title is not empty
if (title.trim().length > 0) {
  // ...
}

// Return tasks
return tasks;
```

---

### Component Comments

**Only when component purpose is non-obvious:**

```typescript
/**
 * TaskForm - Controlled form for creating new tasks
 *
 * Handles:
 * - Input validation (non-empty, max length)
 * - Error display
 * - Form submission and reset
 *
 * Props:
 * - onSubmit: Called with new Task when form is submitted
 */
export const TaskForm = ({ onSubmit }: TaskFormProps): JSX.Element => {
  // ...
};
```

---

## 5. Testing Standards

### Test File Placement

```
src/
├── components/TaskCard/
│   ├── index.tsx
│   ├── TaskCard.module.css
│   └── TaskCard.test.tsx        ← Co-located with component
├── services/
│   ├── storage.ts
│   └── storage.test.ts          ← Co-located with service
└── utils/
    ├── validators.ts
    └── validators.test.ts       ← Co-located with util
```

---

### Test Structure & Naming

**Pattern: `describe()` > `it()` with clear context**

```typescript
// TaskCard.test.tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TaskCard } from './index';
import type { Task } from '@/types';

describe('TaskCard', () => {
  const mockTask: Task = {
    id: '1',
    title: 'Sample Task',
    columnId: 'todo',
    createdAt: new Date(),
  };

  it('renders task title', () => {
    render(
      <TaskCard task={mockTask} onUpdate={() => {}} onDelete={() => {}} />
    );
    expect(screen.getByText('Sample Task')).toBeInTheDocument();
  });

  it('calls onDelete when delete button is clicked', async () => {
    const onDelete = vi.fn();
    const user = userEvent.setup();

    render(
      <TaskCard
        task={mockTask}
        onUpdate={() => {}}
        onDelete={onDelete}
      />
    );

    await user.click(screen.getByRole('button', { name: /delete/i }));
    expect(onDelete).toHaveBeenCalledWith(mockTask.id);
  });

  it('applies completed styling when task is completed', () => {
    const completedTask = { ...mockTask, status: 'done' };
    const { container } = render(
      <TaskCard
        task={completedTask}
        onUpdate={() => {}}
        onDelete={() => {}}
      />
    );

    const cardElement = container.querySelector('[class*="taskCard"]');
    expect(cardElement).toHaveClass('taskCard--completed');
  });
});
```

---

### Test Requirements

| Category | Coverage | Notes |
|----------|----------|-------|
| **Services** | 80% minimum | Unit test all functions |
| **Utils** | 80% minimum | Test edge cases, error handling |
| **Components** | All user interactions | Click, input, form submit |
| **Hooks** | 80% minimum | Test state changes, effects |
| **Snapshots** | ❌ None | Don't use snapshot testing |

---

### localStorage Mocking in Tests

**Always mock localStorage — never use real storage:**

```typescript
// Setup before each test
beforeEach(() => {
  // Mock localStorage
  const store: Record<string, string> = {};

  const mockLocalStorage = {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => {
      store[key] = value.toString();
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      Object.keys(store).forEach((key) => delete store[key]);
    },
  };

  Object.defineProperty(window, 'localStorage', {
    value: mockLocalStorage,
  });
});

// Test example
it('persists tasks to localStorage', () => {
  storageService.saveTasks([{ id: '1', title: 'Test' }]);
  expect(localStorage.getItem('task-board:tasks')).toBeDefined();
});
```

---

## 6. Error Handling

### Component Error Handling

**Always provide user feedback for errors:**

```typescript
interface FormState {
  title: string;
  error: string | null;
  isSubmitting: boolean;
}

export const TaskForm = (): JSX.Element => {
  const [state, setState] = useState<FormState>({
    title: '',
    error: null,
    isSubmitting: false,
  });

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    setState((prev) => ({ ...prev, error: null, isSubmitting: true }));

    try {
      if (!state.title.trim()) {
        throw new Error('Task title cannot be empty');
      }

      if (state.title.length > 255) {
        throw new Error('Task title must be 255 characters or less');
      }

      const newTask = taskService.createTask(state.title);
      setState({ title: '', error: null, isSubmitting: false });
      // Success callback
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      setState((prev) => ({
        ...prev,
        error: message,
        isSubmitting: false,
      }));
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <input value={state.title} onChange={handleChange} />
      {state.error && <div className={styles.error}>{state.error}</div>}
      <button disabled={state.isSubmitting}>Submit</button>
    </form>
  );
};
```

---

### Service Error Handling

**Throw descriptive errors for service failures:**

```typescript
export const updateTask = (taskId: string, updates: Partial<Task>): Task => {
  if (!taskId || typeof taskId !== 'string') {
    throw new Error('Invalid taskId: must be a non-empty string');
  }

  const tasks = storageService.getTasks();
  const index = tasks.findIndex((t) => t.id === taskId);

  if (index === -1) {
    throw new Error(`Task not found: ${taskId}`);
  }

  if (updates.title !== undefined && !updates.title.trim()) {
    throw new Error('Task title cannot be empty');
  }

  try {
    tasks[index] = { ...tasks[index], ...updates };
    storageService.saveTasks(tasks);
    return tasks[index];
  } catch (err) {
    throw new Error(
      `Failed to update task: ${err instanceof Error ? err.message : 'Unknown error'}`
    );
  }
};
```

---

## 7. Quality Criteria & Checklist

### Before Submitting Code

**Use this checklist before marking a Story as Done:**

- [ ] **Spec Compliance** — All Acceptance Criteria met
- [ ] **TypeScript** — `npm run lint` passes, no `any` types
- [ ] **Tests** — All tests pass, 80%+ coverage for services/utils
- [ ] **Naming** — Follow naming conventions exactly
- [ ] **File Structure** — Files organized per folder structure
- [ ] **localStorage** — All persistence goes through `storageService`
- [ ] **Components** — Functional only, explicit return types
- [ ] **Comments** — JSDoc on exports, inline comments only for *why*
- [ ] **CSS Modules** — Scoped styles, no global styles
- [ ] **No Dependencies** — No new packages without ADR
- [ ] **Performance** — No unnecessary re-renders, no memory leaks
- [ ] **Accessibility** — Semantic HTML, ARIA labels where needed

---

### Code Review Criteria

| Criterion | What to Check | Pass/Fail |
|-----------|--------------|-----------|
| Matches spec | All ACs implemented | ✅/❌ |
| TypeScript strict | No `any`, all types correct | ✅/❌ |
| Tests passing | `npm run test` passes | ✅/❌ |
| Linting | `npm run lint` passes | ✅/❌ |
| Naming conventions | All names follow standards | ✅/❌ |
| No localStorage directly | Only via `storageService` | ✅/❌ |
| Error handling | User errors caught & displayed | ✅/❌ |
| Documentation | JSDoc on exports | ✅/❌ |
| Single responsibility | Component/function does one thing | ✅/❌ |
| No console logs | Clean console (except errors) | ✅/❌ |

---

### Performance Checklist

- [ ] **Re-renders minimized** — Use `useCallback`, `useMemo` where appropriate
- [ ] **No memory leaks** — Effects properly cleaned up
- [ ] **Bundle size checked** — No unnecessary imports
- [ ] **localStorage efficient** — Bulk operations, not item-by-item
- [ ] **Component props optimized** — Avoid prop drilling, use Context when appropriate

---

### Accessibility Checklist

- [ ] **Semantic HTML** — Use `<button>`, `<input>`, `<form>`, etc.
- [ ] **ARIA labels** — `aria-label` for icons, `aria-describedby` for errors
- [ ] **Keyboard navigation** — Tab order logical, focus visible
- [ ] **Color contrast** — Text meets WCAG AA (4.5:1 minimum)
- [ ] **Alt text** — Images have descriptive alt text (or `aria-hidden` if decorative)

---

## 8. What NOT to Do

### Forbidden Practices

❌ **Never:**

```typescript
// 1. Use any
const handleClick = (e: any) => { }  // ❌ Use React.MouseEvent instead

// 2. Use class components
class MyComponent extends React.Component { }  // ❌ Use functional components

// 3. Call localStorage directly
const data = JSON.parse(localStorage.getItem('key'));  // ❌ Use storageService

// 4. Use React.FC
const Button: React.FC = () => { }  // ❌ Use explicit return type

// 5. Inline styles
<div style={{ color: 'red' }}>  {/* ❌ Use CSS Modules */}

// 6. Create new dependencies
npm install lodash  // ❌ Without ADR justification

// 7. Use Redux/Zustand
import { useRecoil } from 'recoil';  // ❌ Context API only

// 8. Add a backend
app.post('/api/tasks', ...)  // ❌ Client-side only

// 9. Use HTML5 drag attribute directly
<div draggable>  {/* ❌ Use @dnd-kit/core */}

// 10. Global CSS
/* global.css */ .taskCard { }  // ❌ Use CSS Modules only
```

---

## 📚 Related Resources

- **AGENTS.md** — [Primary Configuration](../../AGENTS.md)
- **Architecture** — [System Design](../architecture/overview.md)
- **Domain** — [Business Terms & Rules](../domain/glossary.md)
- **Workflows** — [Development Process](../workflows/development-process.md)

---

**Last Updated:** May 2026  
**Maintained by:** Development Team  
**Enforcement:** Code review + linting + tests
