import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function DashboardPage() {
  const { user, logout } = useAuth();

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <h1 style={styles.title}>Welcome 👋</h1>
        <p style={{ color: '#374151', marginBottom: '8px' }}>
          Signed in as <strong>{user?.email}</strong>
        </p>
        <p style={{ color: '#6b7280', fontSize: '0.9rem', marginBottom: '32px' }}>
          Account created: {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'}
        </p>
        <button onClick={logout} style={styles.button}>
          Sign Out
        </button>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: '#f3f4f6',
  },
  card: {
    background: '#fff',
    borderRadius: '12px',
    padding: '48px 40px',
    width: '100%',
    maxWidth: '420px',
    boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
    textAlign: 'center',
  },
  title: { color: '#111827', marginBottom: '16px', fontSize: '2rem' },
  button: {
    padding: '12px 32px',
    background: '#ef4444',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    fontSize: '1rem',
    fontWeight: 600,
    cursor: 'pointer',
  },
};
