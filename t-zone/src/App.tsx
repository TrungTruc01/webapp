import { Box, Container, useMediaQuery } from '@mui/material'
import { useTheme } from '@mui/material/styles'
import { BrowserRouter, Routes, Route, useLocation, Navigate } from 'react-router-dom'
import { Header } from './components/Header'
import { Footer } from './components/Footer'
// import { Hero } from './components/Hero'
import { Home } from './components/mobile/Home'
import { MapPlaceholder } from './components/MapPlaceholder'
// import { Dashboard } from './components/dashboard/Dashboard'
import { DesktopLayout } from './components/desktop/DesktopLayout'
import DesktopHome from './components/desktop/pages/Home'
import DesktopRun from './components/desktop/pages/RunActivity'
import DesktopReports from './components/desktop/pages/Reports'
import DesktopNutrition from './components/desktop/pages/Nutrition'
import DesktopMeditation from './components/desktop/pages/Meditation'
import DesktopProfile from './components/desktop/pages/Profile'
import DesktopSettings from './components/desktop/pages/Settings'
import DesktopExercises from './components/desktop/pages/Exercises'
import DesktopGuide from './components/desktop/pages/Guide'
import DesktopSupport from './components/desktop/pages/Support'
import DesktopNotifications from './components/desktop/pages/Notifications'
import { LayoutAdmin } from './components/admin/components/LayoutAdmin'
import AdminDashboard from './components/admin/pages/Dashboard'
import AdminUsers from './components/admin/pages/Users'
import AdminActivities from './components/admin/pages/Activities'
import AdminNutrition from './components/admin/pages/Nutrition'
import AdminMeditation from './components/admin/pages/Meditation'
import AdminReports from './components/admin/pages/Reports'
import AdminSettings from './components/admin/pages/Settings'
import AdminLogin from './components/admin/pages/Login'
// Desktop uses dedicated pages; keep mobile-only components unimported here
import { RunHistory } from './components/mobile/RunHistory'
import { Login } from './components/auth/Login'
import { Register } from './components/auth/Register'
import { ForgotPassword } from './components/auth/ForgotPassword'
import { UserDataProvider } from './services/userData.tsx'
import { useUserData } from './services/userData.tsx'

function AppShell() {
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('md'), { noSsr: true })
  const location = useLocation()
  const isAuthRoute = location.pathname.startsWith('/login') || location.pathname.startsWith('/register')
  const { uid, loading } = useUserData()

  // Redirect unauthenticated users to /login
  if (!loading && !uid && !isAuthRoute) {
    return <Navigate to="/login" replace />
  }
  // Redirect authenticated users away from auth routes
  if (!loading && uid && isAuthRoute) {
    return <Navigate to="/" replace />
  }

  return (
    <Box sx={{ minHeight: '100dvh', bgcolor: 'background.default' }}>
      {!isMobile && !isAuthRoute && <Header />}
      <main>
        <Routes>
          {/* Auth routes visible on all breakpoints */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot" element={<ForgotPassword />} />

          {isMobile ? (
            // Mobile: keep bottom navigation persistent by routing everything else to Home
            <>
              <Route path="/" element={<Home />} />
              <Route path="*" element={<Home />} />
            </>
          ) : (
            // Desktop: new desktop layout with insights
            <>
              <Route element={<DesktopLayout />}>
                <Route path="/" element={<DesktopHome />} />
                <Route path="/exercises" element={<DesktopExercises />} />
                <Route path="/run" element={<DesktopRun />} />
                <Route path="/reports" element={<DesktopReports />} />
                <Route path="/nutrition" element={<DesktopNutrition />} />
                <Route path="/meditation" element={<DesktopMeditation />} />
                <Route path="/notifications" element={<DesktopNotifications />} />
                <Route path="/guide" element={<DesktopGuide />} />
                <Route path="/support" element={<DesktopSupport />} />
                <Route path="/profile" element={<DesktopProfile />} />
                <Route path="/settings" element={<DesktopSettings />} />
                <Route path="/runhistory" element={<RunHistory />} />
                <Route
                  path="/map"
                  element={
                    <Container maxWidth="lg" sx={{ py: 6 }}>
                      <MapPlaceholder />
                    </Container>
                  }
                />
                <Route
                  path="/setup-goals"
                  element={
                    <Container maxWidth="sm" sx={{ py: 10 }}>
                      <div className="tz-card p-6">
                        <h2 className="text-xl font-semibold mb-2">Thiết lập mục tiêu ban đầu</h2>
                        <p className="text-white/70">Trang này sẽ hướng dẫn bạn đặt mục tiêu tập luyện cá nhân.</p>
                      </div>
                    </Container>
                  }
                />
              </Route>

              {/* Admin routes */}
              <Route path="/admin/login" element={<AdminLogin />} />
              <Route element={<LayoutAdmin title="Admin" />}>
                <Route path="/admin" element={<AdminDashboard />} />
                <Route path="/admin/users" element={<AdminUsers />} />
                <Route path="/admin/activities" element={<AdminActivities />} />
                <Route path="/admin/nutrition" element={<AdminNutrition />} />
                <Route path="/admin/meditation" element={<AdminMeditation />} />
                <Route path="/admin/reports" element={<AdminReports />} />
                <Route path="/admin/settings" element={<AdminSettings />} />
              </Route>
            </>
          )}
        </Routes>
      </main>
      {!isMobile && !isAuthRoute && <Footer />}
    </Box>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <UserDataProvider>
        <AppShell />
      </UserDataProvider>
    </BrowserRouter>
  )
}


