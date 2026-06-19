import { Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import { DashboardLayout } from './components/dashboard/DashboardLayout'
import { ProtectedRoute } from './components/auth/ProtectedRoute'
import { PublicOnlyRoute } from './components/auth/PublicOnlyRoute'
import { LandingPage } from './pages/LandingPage'
import { StudioPage } from './pages/StudioPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { SignInPage } from './pages/auth/SignInPage'
import { SignUpPage } from './pages/auth/SignUpPage'
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage'
import { DashboardHomePage } from './pages/dashboard/DashboardHomePage'
import { ChatPage } from './pages/dashboard/ChatPage'
import { GalleryPage } from './pages/dashboard/GalleryPage'
import { BillingPage } from './pages/dashboard/BillingPage'
import { SettingsPage } from './pages/dashboard/SettingsPage'
import { ProfilePage } from './pages/dashboard/ProfilePage'

export default function App() {
  return (
    <Routes>
      {/* Public marketing routes */}
      <Route element={<AppShell />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/studio" element={<StudioPage />} />
        <Route path="/404" element={<NotFoundPage />} />
      </Route>

      {/* Auth routes — redirect to dashboard if already signed in */}
      <Route
        path="/sign-in"
        element={
          <PublicOnlyRoute>
            <SignInPage />
          </PublicOnlyRoute>
        }
      />
      <Route
        path="/sign-up"
        element={
          <PublicOnlyRoute>
            <SignUpPage />
          </PublicOnlyRoute>
        }
      />
      <Route
        path="/forgot-password"
        element={
          <PublicOnlyRoute>
            <ForgotPasswordPage />
          </PublicOnlyRoute>
        }
      />

      {/* Protected dashboard routes */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardHomePage />} />
        <Route path="chat" element={<ChatPage />} />
        <Route path="studio" element={<Navigate to="/dashboard/chat" replace />} />
        <Route path="gallery" element={<GalleryPage />} />
        <Route path="billing" element={<BillingPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/404" replace />} />
    </Routes>
  )
}
