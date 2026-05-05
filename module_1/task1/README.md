# 📋 Kanban Board

A full-featured kanban board application built with React. Organize your tasks visually with drag-and-drop functionality, local storage persistence, and task editing.

## ✨ Features

- **Drag & Drop**: Move tasks between To Do, In Progress, and Done columns
- **Add Tasks**: Quickly add new tasks to your board
- **Edit Tasks**: Click the pencil icon to edit any task
- **Delete Tasks**: Remove tasks with the trash icon
- **Local Storage**: Tasks are automatically saved to your browser's local storage
- **Responsive Design**: Works seamlessly on desktop and mobile devices
- **Task Metadata**: Each task shows creation date
- **Task Counter**: See the number of tasks in each column at a glance

## 🚀 Getting Started

### Prerequisites

- Node.js (v14 or higher)
- npm or yarn

### Installation

1. Navigate to the project directory:
```bash
cd task-board
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm start
```

The application will open in your browser at `http://localhost:3000`

## 📖 Usage

1. **Add a Task**: Type in the input field and click "Add Task" or press Enter
2. **Move a Task**: Drag and drop tasks between columns
3. **Edit a Task**: Click the ✏️ icon on any task card
4. **Delete a Task**: Click the 🗑️ icon on any task card
5. **Clear All**: Click the "Clear All" button to remove all tasks (with confirmation)

## 🏗️ Project Structure

```
task-board/
├── public/
│   └── index.html
├── src/
│   ├── components/
│   │   ├── KanbanBoard.js
│   │   ├── KanbanBoard.css
│   │   ├── TaskCard.js
│   │   └── TaskCard.css
│   ├── App.js
│   ├── App.css
│   ├── index.js
│   └── index.css
├── package.json
└── README.md
```

## 🛠️ Available Scripts

### `npm start`
Runs the app in development mode. Open http://localhost:3000 to view it in the browser.

### `npm build`
Builds the app for production to the build folder.

### `npm test`
Launches the test runner in interactive watch mode.

## 💾 Data Persistence

Tasks are automatically saved to your browser's `localStorage` under the key `kanbanTasks`. This means:
- Your tasks persist even after closing the browser
- Each browser/device has its own set of tasks
- Clearing browser data will reset your board

## 🎨 Customization

### Change Column Names and Colors
Edit the `INITIAL_COLUMNS` object in [KanbanBoard.js](src/components/KanbanBoard.js):

```javascript
const INITIAL_COLUMNS = {
  'todo': { id: 'todo', title: '📝 To Do', color: '#FF6B6B' },
  'inprogress': { id: 'inprogress', title: '⚙️ In Progress', color: '#4ECDC4' },
  'done': { id: 'done', title: '✅ Done', color: '#95E1D3' }
};
```

### Customize Styling
Modify the CSS files:
- [App.css](src/App.css) - Overall app styling
- [KanbanBoard.css](src/components/KanbanBoard.css) - Board and columns styling
- [TaskCard.css](src/components/TaskCard.css) - Task card styling

## 📱 Browser Compatibility

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## 📝 License

This project is open source and available for personal and commercial use.

## 🤝 Contributing

Feel free to fork, modify, and improve this kanban board!

---

Happy organizing! 🎯
