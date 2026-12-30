import { lazy, Suspense, useEffect } from 'react'
import { Routes, Route, useNavigate } from 'react-router-dom'
import DashboardLayout from './layouts/Dashboardlayout'
import ProtectedRoute from './components/protectedRoute'
import PublicOnlyRoute from './components/PublicOnlyRoute'
import NotFound from './pages/NotFound'
import Login from './pages/login'
import Signup from './pages/Signup'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'
import Landing from './pages/Landing'
import Dashboard from './pages/Dashboard'
import Projects from './pages/Projects'
import ProjectDetails from './pages/ProjectDetails'
import Deployments from './pages/deployments'
import DeploymentDetails from './pages/DeploymentDetails'
import Logs from './pages/Logs'
import Settings from './pages/Settings'

const Monitoring = lazy(() => import('./pages/monitoring'))

function App() {
  const navigate = useNavigate()

  // If the API says the session has expired (401), send the user to sign in again
  useEffect(() => {
    const redirectToLogin = () => navigate('/login', { replace: true })
    window.addEventListener('deployhub:unauthorized', redirectToLogin)
    return () => window.removeEventListener('deployhub:unauthorized', redirectToLogin)
  }, [navigate])

  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-text-secondary">Loading DeployHub...</div>}>
    <Routes>
      {/* Public home page - the first thing a visitor sees */}
      <Route path="/" element={<Landing />} />
      {/* Signed-in users skip these and go straight to the dashboard */}
      <Route path="/login" element={<PublicOnlyRoute><Login /></PublicOnlyRoute>} />
      <Route path="/signup" element={<PublicOnlyRoute><Signup /></PublicOnlyRoute>} />

      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      {/* Protected routes - user must be logged in to access these */}
      <Route
        path="/app"
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="projects" element={<Projects />} />
        <Route path="projects/:projectId" element={<ProjectDetails />} />
        <Route path="deployments" element={<Deployments />} />
        <Route path="deployments/:deploymentId" element={<DeploymentDetails />} />
        <Route path="logs" element={<Logs />} />
        <Route path="monitoring" element={<Monitoring />} />
        <Route path="settings" element={<Settings />} />
      </Route>

      {/* Any other URL - show a friendly 404 instead of a blank page */}
      <Route path="*" element={<NotFound />} />
    </Routes>
    </Suspense>
  )
}

export default App
