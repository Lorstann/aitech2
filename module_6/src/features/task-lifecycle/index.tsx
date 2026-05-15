import { useState } from 'react';
import type { Task } from '../../types';
import { getTasks, updateTask, deleteTask } from '../../services/storage';
import { validateTaskInputs } from '../../utils/validateTaskInputs';
import TaskCard from '../../components/TaskCard';
import ConfirmDialog from '../../components/ConfirmDialog';
import styles from './TaskLifecycle.module.css';

/**
 * Feature component that wires TaskCard with inline-edit (US4) and
 * delete-with-confirmation (US5) behaviour.
 */
const TaskLifecycle = (): JSX.Element => {
  const [tasks, setTasks] = useState<Task[]>(() => getTasks());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editTag, setEditTag] = useState('');
  const [editTitleError, setEditTitleError] = useState<string | undefined>();
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);

  const reload = (): void => setTasks(getTasks());

  const handleEditOpen = (task: Task): void => {
    setEditingId(task.id);
    setEditTitle(task.title);
    setEditTag(task.tag ?? '');
    setEditTitleError(undefined);
  };

  const handleEditSave = (task: Task): void => {
    const { titleError } = validateTaskInputs({ title: editTitle, tag: editTag });
    if (titleError) { setEditTitleError(titleError); return; }
    const updated: Task = {
      ...task,
      title: editTitle.trim(),
      tag: editTag.trim() || undefined,
    };
    updateTask(updated);
    setEditingId(null);
    reload();
  };

  const handleEditCancel = (): void => setEditingId(null);

  const handleDeleteConfirm = (): void => {
    if (!deletingTask) return;
    deleteTask(deletingTask.id);
    setDeletingTask(null);
    reload();
  };

  return (
    <div className={styles.list}>
      {tasks.map((task) =>
        editingId === task.id ? (
          <div key={task.id} className={styles.editForm} role="form" aria-label="Edit task">
            <div>
              <label htmlFor={`edit-title-${task.id}`}>Title</label>
              <input
                id={`edit-title-${task.id}`}
                aria-label="Title"
                value={editTitle}
                onChange={(e) => { setEditTitle(e.target.value); setEditTitleError(undefined); }}
                onKeyDown={(e) => { if (e.key === 'Escape') handleEditCancel(); }}
                autoFocus
              />
              {editTitleError && <p role="alert">{editTitleError}</p>}
            </div>
            <div>
              <label htmlFor={`edit-tag-${task.id}`}>Tag</label>
              <input
                id={`edit-tag-${task.id}`}
                aria-label="Tag"
                value={editTag}
                onChange={(e) => setEditTag(e.target.value)}
              />
            </div>
            <button type="button" aria-label="Save" onClick={() => handleEditSave(task)}>Save</button>
            <button type="button" aria-label="Cancel edit" onClick={handleEditCancel}>Cancel</button>
          </div>
        ) : (
          <TaskCard
            key={task.id}
            task={task}
            onEdit={handleEditOpen}
            onDelete={(t) => setDeletingTask(t)}
          />
        ),
      )}

      {deletingTask && (
        <ConfirmDialog
          message="Delete this task? This cannot be undone."
          onConfirm={handleDeleteConfirm}
          onCancel={() => setDeletingTask(null)}
        />
      )}
    </div>
  );
};

export default TaskLifecycle;
