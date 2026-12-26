import { Navigate, Route, Routes } from 'react-router-dom'
import { ProtectedRoute } from '../components/common/ProtectedRoute'
import { ENABLE_AI_HUB } from '../utils/constants'
import HomePage from '../pages/HomePage'
import ExplorePage from '../pages/ExplorePage'
import PropertyDetailsPage from '../pages/PropertyDetailsPage'
import AuthPage from '../pages/AuthPage'
import ListingFormPage from '../pages/ListingFormPage'
import DashboardPage from '../pages/DashboardPage'
import SavedPage from '../pages/SavedPage'
import AIHubPage from '../pages/AIHubPage'
import NotFoundPage from '../pages/NotFoundPage'

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/properties" element={<ExplorePage />} />
      <Route path="/explore" element={<Navigate to="/properties" replace />} />

      <Route
        path="/properties/new"
        element={
          <ProtectedRoute>
            <ListingFormPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/properties/:id/edit"
        element={
          <ProtectedRoute>
            <ListingFormPage />
          </ProtectedRoute>
        }
      />
      <Route path="/properties/:id" element={<PropertyDetailsPage />} />
      <Route path="/property/:id" element={<PropertyDetailsPage />} />

      <Route
        path="/listing"
        element={
          <ProtectedRoute>
            <ListingFormPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/listing/:id"
        element={
          <ProtectedRoute>
            <ListingFormPage />
          </ProtectedRoute>
        }
      />

      <Route path="/saved" element={<SavedPage />} />
      {ENABLE_AI_HUB && <Route path="/ai" element={<AIHubPage />} />}

      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/register" element={<AuthPage mode="register" />} />
      <Route path="/forgot-password" element={<AuthPage mode="forgot" />} />
      <Route path="/reset-password" element={<AuthPage mode="reset" />} />
      <Route path="/forgot" element={<Navigate to="/forgot-password" replace />} />
      <Route path="/reset" element={<Navigate to="/reset-password" replace />} />

      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <DashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/dashboard/:tab"
        element={
          <ProtectedRoute>
            <DashboardPage />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}

export default AppRoutes
