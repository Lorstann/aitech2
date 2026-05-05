import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  if (isLoading) return <div style={{ textAlign: 'center', marginTop: 80 }}>Loading…</div>;
  return user ? <>{children}</> : <Navigate to="/login" replace />;
}
