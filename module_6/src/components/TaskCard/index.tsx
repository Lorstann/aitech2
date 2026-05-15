import type { Task } from '../../types';
import { getTagColour } from '../../utils/tagColour';
import styles from './TaskCard.module.css';

interface TaskCardProps {
  task: Task;
  /** Called when the user clicks the Edit button. */
  onEdit: (task: Task) => void;
  /** Called when the user clicks the Delete button. */
  onDelete: (task: Task) => void;
}

const TaskCard = ({ task, onEdit, onDelete }: TaskCardProps): JSX.Element => {
  const colour = task.tag ? getTagColour(task.tag) : null;

  return (
    <article
      className={styles.card}
      aria-label={task.title}
    >
      <p className={styles.title}>{task.title}</p>

      {colour && task.tag && (
        <span
          className={styles.tagLabel}
          data-testid="tag-label"
          style={{ backgroundColor: colour.background, color: colour.text }}
        >
          {task.tag}
        </span>
      )}

      <div className={styles.actions}>
        <button
          type="button"
          className={styles.editBtn}
          aria-label="Edit"
          onClick={() => onEdit(task)}
        >
          Edit
        </button>
        <button
          type="button"
          className={styles.deleteBtn}
          aria-label="Delete"
          onClick={() => onDelete(task)}
        >
          Delete
        </button>
      </div>
    </article>
  );
};

export default TaskCard;
