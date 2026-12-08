import { Navigate } from 'react-router-dom'
import { isAuthenticated } from '../utils/auth'

/**
 * PublicOnlyRoute
 * The opposite of ProtectedRoute: for pages like Sign in / Sign up.
 * A user who is already signed in is sent to the dashboard instead.
 */
function PublicOnlyRoute({ children }) {
  if (isAuthenticated()) {
    return <Navigate to="/app" replace />
  }
  return children
}

export default PublicOnlyRoute
