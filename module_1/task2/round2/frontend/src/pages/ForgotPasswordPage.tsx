import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link } from 'react-router-dom';
import { authService } from '../services/api';

const schema = z.object({
  email: z.string().email('Invalid email address'),
});

type FormData = z.infer<typeof schema>;

export function ForgotPasswordPage() {
  const [submitted, setSubmitted] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: FormData) => {
    try {
      await authService.forgotPassword(data.email);
      setSubmitted(true);
    } catch {
      setError('root', { message: 'Something went wrong. Please try again.' });
    }
  };

  if (submitted) {
    return (
      <div style={styles.container}>
        <div style={styles.card}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '3rem', marginBottom: '16px' }}>📧</div>
            <h2 style={{ color: '#111827', marginBottom: '12px' }}>Check your email</h2>
            <p style={{ color: '#6b7280', marginBottom: '24px' }}>
              If that email is registered, we've sent a password reset link.
            </p>
            <Link to="/login" style={styles.link}>
              Back to Sign In
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <h1 style={styles.title}>Forgot Password</h1>
        <p style={{ color: '#6b7280', textAlign: 'center', marginBottom: '24px' }}>
          Enter your email and we'll send you a reset link.
        </p>
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <div style={styles.field}>
            <label style={styles.label}>Email</label>
            <input
              {...register('email')}
              type="email"
              placeholder="you@example.com"
              style={styles.input}
              autoComplete="email"
            />
            {errors.email && <p style={styles.error}>{errors.email.message}</p>}
          </div>

          {errors.root && <p style={styles.rootError}>{errors.root.message}</p>}

          <button type="submit" disabled={isSubmitting} style={styles.button}>
            {isSubmitting ? 'Sending…' : 'Send Reset Link'}
          </button>
        </form>

        <p style={styles.footer}>
          <Link to="/login" style={styles.link}>
            ← Back to Sign In
          </Link>
        </p>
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
    padding: '16px',
  },
  card: {
    background: '#fff',
    borderRadius: '12px',
    padding: '40px',
    width: '100%',
    maxWidth: '420px',
    boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
  },
  title: { textAlign: 'center', marginBottom: '8px', color: '#111827', fontSize: '1.75rem' },
  field: { marginBottom: '16px' },
  label: { display: 'block', marginBottom: '6px', fontWeight: 500, color: '#374151' },
  input: {
    width: '100%',
    padding: '10px 12px',
    borderRadius: '8px',
    border: '1px solid #d1d5db',
    fontSize: '1rem',
    boxSizing: 'border-box',
    outline: 'none',
  },
  error: { color: '#ef4444', fontSize: '0.85rem', marginTop: '4px' },
  rootError: {
    color: '#ef4444',
    background: '#fef2f2',
    padding: '10px',
    borderRadius: '8px',
    marginBottom: '12px',
    textAlign: 'center',
  },
  button: {
    width: '100%',
    padding: '12px',
    background: '#4f46e5',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    fontSize: '1rem',
    fontWeight: 600,
    cursor: 'pointer',
    marginTop: '8px',
  },
  footer: { textAlign: 'center', marginTop: '20px', color: '#6b7280' },
  link: { color: '#4f46e5', textDecoration: 'none', fontWeight: 500 },
};
