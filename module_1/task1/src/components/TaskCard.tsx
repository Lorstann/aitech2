import React from 'react'
import './TaskCard.css'

interface Task {
  id: number
  text: string
  createdAt: string
}

interface TaskCardProps {
  task: Task
  columnId: string
  isEditing: boolean
  editingText: string
  onDragStart: (e: React.DragEvent<HTMLDivElement>, task: Task, columnId: string) => void
  onDragEnd: () => void
  onDelete: (columnId: string, taskId: number) => void
  onEdit: (task: Task) => void
  onSaveEdit: (newText: string) => void
  onEditTextChange: (newText: string) => void
  onCancelEdit: () => void
}

const TaskCard: React.FC<TaskCardProps> = ({
  task,
  columnId,
  isEditing,
  editingText,
  onDragStart,
  onDragEnd,
  onDelete,
  onEdit,
  onSaveEdit,
  onEditTextChange,
  onCancelEdit
}) => {
  const handleSaveEdit = () => {
    if (editingText.trim()) {
      onSaveEdit(editingText)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter') {
      handleSaveEdit()
    } else if (e.key === 'Escape') {
      onCancelEdit()
    }
  }

  return (
    <div
      className="task-card"
      draggable={!isEditing}
      onDragStart={(e) => onDragStart(e, task, columnId)}
      onDragEnd={onDragEnd}
    >
      {isEditing ? (
        <div className="edit-mode">
          <textarea
            value={editingText}
            onChange={(e) => onEditTextChange(e.target.value)}
            onKeyDown={handleKeyDown}
            className="edit-input"
            autoFocus
          />
          <div className="edit-buttons">
            <button 
              onClick={handleSaveEdit}
              className="save-btn"
            >
              Save
            </button>
            <button 
              onClick={onCancelEdit}
              className="cancel-btn"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="view-mode">
          <p className="task-text">{task.text}</p>
          <div className="task-meta">
            <span className="task-date">{task.createdAt}</span>
          </div>
          <div className="task-actions">
            <button 
              onClick={() => onEdit(task)}
              className="edit-icon"
              title="Edit task"
            >
              ✏️
            </button>
            <button 
              onClick={() => onDelete(columnId, task.id)}
              className="delete-icon"
              title="Delete task"
            >
              🗑️
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default TaskCard
