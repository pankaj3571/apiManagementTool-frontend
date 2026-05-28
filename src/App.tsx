import type { ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { RoleRoute } from './components/auth/RoleRoute'
import { CreateAdmin } from './pages/CreateAdmin'
import { Dashboard } from './pages/Dashboard'
import { Login } from './pages/Login'
import { OnboardClient } from './pages/OnboardClient'
import { ClientsDashboard } from './pages/ClientsDashboard'
import { ClientDetail } from './pages/ClientDetail'
import { ProjectDetail } from './pages/ProjectDetail'
import { getAuthUser, isAuthenticated } from './services/auth'
import { getDefaultPath } from './utils/permissions'

function isLoggedIn(): boolean {
  return isAuthenticated()
}

function ProtectedRoute({ children }: { children: ReactNode }) {
  if (!isLoggedIn()) {
    return <Navigate to="/login" replace />
  }
  return children
}

function GuestOnlyRoute({ children }: { children: ReactNode }) {
  if (isLoggedIn()) {
    return <Navigate to={getDefaultPath(getAuthUser())} replace />
  }
  return children
}

function App() {
  const homePath = isLoggedIn() ? getDefaultPath(getAuthUser()) : '/login'

  return (
    <BrowserRouter>
      <Toaster position="top-right" toastOptions={{ duration: 3000 }} />
      <Routes>
        <Route
          path="/login"
          element={
            <GuestOnlyRoute>
              <Login />
            </GuestOnlyRoute>
          }
        />
        <Route
          path="/create-admin"
          element={
            <GuestOnlyRoute>
              <CreateAdmin />
            </GuestOnlyRoute>
          }
        />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <RoleRoute roles={['admin']}>
                <Dashboard />
              </RoleRoute>
            </ProtectedRoute>
          }
        />
        <Route
          path="/clients"
          element={
            <ProtectedRoute>
              <RoleRoute roles={['admin']}>
                <ClientsDashboard />
              </RoleRoute>
            </ProtectedRoute>
          }
        />
        <Route
          path="/clients/:clientId"
          element={
            <ProtectedRoute>
              <RoleRoute roles={['admin', 'client', 'user']} requireClientMatch>
                <ClientDetail />
              </RoleRoute>
            </ProtectedRoute>
          }
        />
        <Route
          path="/clients/:clientId/projects/:projectId"
          element={
            <ProtectedRoute>
              <RoleRoute roles={['admin', 'client', 'user']} requireClientMatch>
                <ProjectDetail />
              </RoleRoute>
            </ProtectedRoute>
          }
        />
        <Route
          path="/clients/create"
          element={
            <ProtectedRoute>
              <RoleRoute roles={['admin']}>
                <OnboardClient />
              </RoleRoute>
            </ProtectedRoute>
          }
        />
        <Route path="/" element={<Navigate to={homePath} replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
