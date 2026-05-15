import { useState, useRef, useEffect } from 'react';
import { validateTaskInputs } from '../../utils/validateTaskInputs';
import { saveTask, getTasks } from '../../services/storage';
import type { Task } from '../../types';
import styles from './TaskForm.module.css';

interface TaskFormProps {
  /** Called when the form should be closed (Cancel or successful submit). */
  onClose: () => void;
  /**
   * Called after a task is created, receiving the current full task list
   * so the parent can refresh its state.
   */
  onTaskCreated: (tasks: Task[]) => void;
}

const TaskForm = ({ onClose, onTaskCreated }: TaskFormProps): JSX.Element => {
  const [title, setTitle] = useState('');
  const [tag, setTag] = useState('');
  const [titleError, setTitleError] = useState<string | undefined>();
  const [tagError, setTagError] = useState<string | undefined>();
  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    titleRef.current?.focus();
  }, []);

  const handleSubmit = (e: React.FormEvent): void => {
    e.preventDefault();
    const errors = validateTaskInputs({ title, tag });
    setTitleError(errors.titleError);
    setTagError(errors.tagError);
    if (errors.titleError || errors.tagError) return;

    const task: Task = {
      id: crypto.randomUUID(),
      title: title.trim(),
      tag: tag.trim() || undefined,
      status: 'todo',
      createdAt: new Date().toISOString(),
    };
    saveTask(task);
    onTaskCreated(getTasks());
    onClose();
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <div className={styles.field}>
        <label htmlFor="task-title" className={styles.label}>
          Title <span aria-hidden="true">*</span>
        </label>
        <input
          id="task-title"
          ref={titleRef}
          type="text"
          className={styles.input}
          value={title}
          aria-describedby={titleError ? 'title-error' : undefined}
          onChange={(e) => {
            setTitle(e.target.value);
            if (titleError) setTitleError(undefined);
          }}
        />
        {titleError && (
          <p id="title-error" role="alert" className={styles.error}>
            {titleError}
          </p>
        )}
      </div>

      <div className={styles.field}>
        <label htmlFor="task-tag" className={styles.label}>
          Project tag
        </label>
        <input
          id="task-tag"
          type="text"
          className={styles.input}
          value={tag}
          aria-describedby={tagError ? 'tag-error' : undefined}
          onChange={(e) => {
            setTag(e.target.value);
            if (tagError) setTagError(undefined);
          }}
        />
        {tagError && (
          <p id="tag-error" role="alert" className={styles.error}>
            {tagError}
          </p>
        )}
      </div>

      <div className={styles.actions}>
        <button type="submit" className={styles.submitBtn} aria-label="Submit">
          Add Task
        </button>
        <button
          type="button"
          className={styles.cancelBtn}
          aria-label="Cancel"
          onClick={onClose}
        >
          Cancel
        </button>
      </div>
    </form>
  );
};

export default TaskForm;
