import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { AuthProvider, useAuth } from './lib/auth'
import { StoreProvider } from './lib/store'
import Landing from './pages/Landing'
import Auth from './pages/Auth'
import Reset from './pages/Reset'
import Shell from './components/Shell'
import Overview from './pages/Overview'
import Eligibility from './pages/Eligibility'
import PriorAuth from './pages/PriorAuth'
import Denials from './pages/Denials'
import ReviewQueue from './pages/ReviewQueue'
import AuditLog from './pages/AuditLog'
import SettingsPage from './pages/SettingsPage'

function Protected({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <div style={{ display: 'grid', placeItems: 'center', height: '100vh' }}><Loader2 className="spin" /></div>
  return user ? children : <Navigate to="/login" replace />
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <StoreProvider>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Auth mode="login" />} />
            <Route path="/signup" element={<Auth mode="signup" />} />
            <Route path="/reset" element={<Reset />} />
            <Route path="/app" element={<Protected><Shell /></Protected>}>
              <Route index element={<Overview />} />
              <Route path="eligibility" element={<Eligibility />} />
              <Route path="prior-auth" element={<PriorAuth />} />
              <Route path="denials" element={<Denials />} />
              <Route path="review" element={<ReviewQueue />} />
              <Route path="audit" element={<AuditLog />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </StoreProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
