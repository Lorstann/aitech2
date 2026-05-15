import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Navigate, Route, BrowserRouter as Router, Routes } from 'react-router-dom'
import { useAuthStore } from './stores/authStore'
import type { AuthUser } from './stores/authStore'
import AppShell from './components/layout/AppShell'

// Lazy-imported pages
import Login from './pages/auth/Login'
import Register from './pages/auth/Register'
import SubmitterDashboard from './pages/submitter/Dashboard'
import IdeaForm from './pages/submitter/IdeaForm'
import DraftEdit from './pages/submitter/DraftEdit'
import SubmitterIdeaDetail from './pages/submitter/IdeaDetail'
import EvaluatorDashboard from './pages/evaluator/Dashboard'
import EvaluatorIdeaDetail from './pages/evaluator/IdeaDetail'
import AdminUsers from './pages/admin/Users'
import AdminMetrics from './pages/admin/Metrics'

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
})

interface ProtectedRouteProps {
  children: React.ReactNode
  allowedRoles: AuthUser['role'][]
}

function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { user, accessToken } = useAuthStore()

  if (!accessToken || !user) {
    return <Navigate to="/login" replace />
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to="/403" replace />
  }

  return <AppShell>{children}</AppShell>
}

function ForbiddenPage() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-red-600">403</h1>
        <p className="mt-2 text-gray-600">You do not have permission to access this page.</p>
      </div>
    </div>
  )
}

function RootRedirect() {
  const { user, accessToken } = useAuthStore()
  if (!accessToken || !user) return <Navigate to="/login" replace />
  if (user.role === 'admin') return <Navigate to="/evaluator" replace />
  return <Navigate to="/submitter" replace />
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Router>
        <Routes>
          {/* Public */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/403" element={<ForbiddenPage />} />
          <Route path="/" element={<RootRedirect />} />

          {/* Submitter routes */}
          <Route
            path="/submitter"
            element={
              <ProtectedRoute allowedRoles={['submitter']}>
                <SubmitterDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/submitter/ideas/new"
            element={
              <ProtectedRoute allowedRoles={['submitter']}>
                <IdeaForm />
              </ProtectedRoute>
            }
          />
          <Route
            path="/submitter/ideas/:id"
            element={
              <ProtectedRoute allowedRoles={['submitter']}>
                <SubmitterIdeaDetail />
              </ProtectedRoute>
            }
          />
          <Route
            path="/submitter/drafts/:id/edit"
            element={
              <ProtectedRoute allowedRoles={['submitter']}>
                <DraftEdit />
              </ProtectedRoute>
            }
          />

          {/* Evaluator/Admin routes */}
          <Route
            path="/evaluator"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <EvaluatorDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/evaluator/ideas/:id"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <EvaluatorIdeaDetail />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminUsers />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/metrics"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminMetrics />
              </ProtectedRoute>
            }
          />
        </Routes>
      </Router>
    </QueryClientProvider>
  )
}
