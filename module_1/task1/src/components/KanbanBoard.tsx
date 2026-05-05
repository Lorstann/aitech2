import React, { useState, useEffect } from 'react'
import TaskCard from './TaskCard'
import './KanbanBoard.css'

interface Task {
  id: number
  text: string
  createdAt: string
}

interface ColumnInfo {
  id: string
  title: string
  color: string
}

interface DraggedTaskData {
  task: Task
  sourceColumnId: string
}

const INITIAL_COLUMNS: Record<string, ColumnInfo> = {
  'todo': { id: 'todo', title: '📝 To Do', color: '#FF6B6B' },
  'inprogress': { id: 'inprogress', title: '⚙️ In Progress', color: '#4ECDC4' },
  'done': { id: 'done', title: '✅ Done', color: '#95E1D3' }
}

type TasksState = Record<string, Task[]>

const KanbanBoard: React.FC = () => {
  const [tasks, setTasks] = useState<TasksState>({
    todo: [],
    inprogress: [],
    done: []
  })
  const [newTaskText, setNewTaskText] = useState<string>('')
  const [draggedTask, setDraggedTask] = useState<DraggedTaskData | null>(null)
  const [editingTaskId, setEditingTaskId] = useState<number | null>(null)
  const [editingText, setEditingText] = useState<string>('')

  // Load tasks from localStorage on mount
  useEffect(() => {
    const savedTasks = localStorage.getItem('kanbanTasks')
    if (savedTasks) {
      setTasks(JSON.parse(savedTasks))
    }
  }, [])

  // Save tasks to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem('kanbanTasks', JSON.stringify(tasks))
  }, [tasks])

  const addTask = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (newTaskText.trim() === '') return

    const newTask: Task = {
      id: Date.now(),
      text: newTaskText,
      createdAt: new Date().toLocaleDateString()
    }

    setTasks(prev => ({
      ...prev,
      todo: [...prev.todo, newTask]
    }))

    setNewTaskText('')
  }

  const deleteTask = (columnId: string, taskId: number) => {
    setTasks(prev => ({
      ...prev,
      [columnId]: prev[columnId].filter(task => task.id !== taskId)
    }))
  }

  const updateTask = (columnId: string, taskId: number, newText: string) => {
    setTasks(prev => ({
      ...prev,
      [columnId]: prev[columnId].map(task =>
        task.id === taskId ? { ...task, text: newText } : task
      )
    }))
    setEditingTaskId(null)
  }

  const startEditTask = (task: Task) => {
    setEditingTaskId(task.id)
    setEditingText(task.text)
  }

  const handleDragStart = (e: React.DragEvent<HTMLDivElement>, task: Task, sourceColumnId: string) => {
    setDraggedTask({ task, sourceColumnId })
    e.dataTransfer.effectAllowed = 'move'
  }

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
  }

  const handleDrop = (e: React.DragEvent<HTMLDivElement>, targetColumnId: string) => {
    e.preventDefault()
    
    if (!draggedTask) return

    const { task, sourceColumnId } = draggedTask

    // Remove from source column
    setTasks(prev => ({
      ...prev,
      [sourceColumnId]: prev[sourceColumnId].filter(t => t.id !== task.id)
    }))

    // Add to target column
    setTasks(prev => ({
      ...prev,
      [targetColumnId]: [...prev[targetColumnId], task]
    }))

    setDraggedTask(null)
  }

  const handleDragEnd = () => {
    setDraggedTask(null)
  }

  const clearAllTasks = () => {
    if (window.confirm('Are you sure you want to delete all tasks?')) {
      setTasks({
        todo: [],
        inprogress: [],
        done: []
      })
    }
  }

  return (
    <div className="kanban-board">
      <div className="task-input-section">
        <form onSubmit={addTask} className="add-task-form">
          <input
            type="text"
            value={newTaskText}
            onChange={(e) => setNewTaskText(e.target.value)}
            placeholder="Add a new task..."
            className="task-input"
          />
          <button type="submit" className="add-btn">Add Task</button>
          <button 
            type="button" 
            className="clear-btn"
            onClick={clearAllTasks}
          >
            Clear All
          </button>
        </form>
      </div>

      <div className="columns-container">
        {Object.entries(INITIAL_COLUMNS).map(([columnId, columnInfo]) => (
          <div
            key={columnId}
            className="column"
            onDragOver={handleDragOver}
            onDrop={(e) => handleDrop(e, columnId)}
          >
            <div 
              className="column-header"
              style={{ borderTopColor: columnInfo.color }}
            >
              <h2>{columnInfo.title}</h2>
              <span className="task-count">
                {tasks[columnId]?.length || 0}
              </span>
            </div>

            <div className="tasks-list">
              {tasks[columnId]?.map(task => (
                <TaskCard
                  key={task.id}
                  task={task}
                  columnId={columnId}
                  isEditing={editingTaskId === task.id}
                  editingText={editingText}
                  onDragStart={handleDragStart}
                  onDragEnd={handleDragEnd}
                  onDelete={deleteTask}
                  onEdit={startEditTask}
                  onSaveEdit={(newText) => updateTask(columnId, task.id, newText)}
                  onEditTextChange={setEditingText}
                  onCancelEdit={() => setEditingTaskId(null)}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default KanbanBoard
