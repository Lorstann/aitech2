import TaskLifecycle from './features/task-lifecycle';
import styles from './App.module.css';

const App = (): JSX.Element => (
  <div className={styles.board}>
    <h1 className={styles.heading}>Task Board</h1>
    <section className={styles.column} aria-label="To Do">
      <h2 className={styles.columnTitle}>To Do</h2>
      <TaskLifecycle />
    </section>
  </div>
);

export default App;
