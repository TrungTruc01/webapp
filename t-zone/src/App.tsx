import { Box, Container, useMediaQuery } from '@mui/material'
import { useTheme } from '@mui/material/styles'
import { BrowserRouter, Routes, Route, useLocation, Navigate } from 'react-router-dom'
import { useEffect, useState, lazy, Suspense } from 'react'
import { Header } from './components/Header'
import { Footer } from './components/Footer'
import { UserDataProvider } from './services/userData.tsx'
import { useUserData } from './services/userData.tsx'
import { MobileFirebaseProvider } from './components/MobileFirebaseIntegration'
import { MessagingInitializer } from './components/MessagingInitializer'
import { applyUserPreferences, type UserPreferences } from './utils/applyUserPreferences'
import { ServiceWorkerInit } from './components/ServiceWorkerInit'

// Lazy load components for better code splitting
const Home = lazy(() => import('./components/mobile/Home').then(m => ({ default: m.Home })))
const MapPlaceholder = lazy(() => import('./components/MapPlaceholder').then(m => ({ default: m.MapPlaceholder })))
const DesktopLayout = lazy(() => import('./components/desktop/DesktopLayout').then(m => ({ default: m.DesktopLayout })))
const DesktopHome = lazy(() => import('./components/desktop/pages/Home'))
const DesktopRun = lazy(() => import('./components/desktop/pages/RunActivity'))
const DesktopReports = lazy(() => import('./components/desktop/pages/Reports'))
const DesktopNutrition = lazy(() => import('./components/desktop/pages/Nutrition'))
const DesktopMeditation = lazy(() => import('./components/desktop/pages/Meditation'))
const DesktopProfile = lazy(() => import('./components/desktop/pages/Profile'))
const DesktopSettings = lazy(() => import('./components/desktop/pages/Settings'))
const DesktopExercises = lazy(() => import('./components/desktop/pages/Exercises'))
const DesktopGuide = lazy(() => import('./components/desktop/pages/Guide'))
const DesktopSupport = lazy(() => import('./components/desktop/pages/Support'))
const DesktopNotifications = lazy(() => import('./components/desktop/pages/Notifications'))
const LayoutAdmin = lazy(() => import('./components/admin/components/LayoutAdmin').then(m => ({ default: m.LayoutAdmin })))
const AdminDashboard = lazy(() => import('./components/admin/pages/Dashboard'))
const AdminUsers = lazy(() => import('./components/admin/pages/Users'))
const AdminActivities = lazy(() => import('./components/admin/pages/Activities'))
const AdminExercises = lazy(() => import('./components/admin/pages/Exercises'))
const AdminMeditation = lazy(() => import('./components/admin/pages/Meditation'))
const AdminChallenges = lazy(() => import('./components/admin/pages/Challenges'))
const AdminAchievements = lazy(() => import('./components/admin/pages/Achievements'))
const AdminRanking = lazy(() => import('./components/admin/pages/Ranking'))
const AdminNotifications = lazy(() => import('./components/admin/pages/Notifications'))
const AdminSupport = lazy(() => import('./components/admin/pages/Support'))
const AdminReports = lazy(() => import('./components/admin/pages/Reports'))
const AdminLogin = lazy(() => import('./components/admin/pages/Login'))
const RunHistory = lazy(() => import('./components/mobile/RunHistory').then(m => ({ default: m.RunHistory })))
const Login = lazy(() => import('./components/auth/Login').then(m => ({ default: m.Login })))
const Register = lazy(() => import('./components/auth/Register').then(m => ({ default: m.Register })))
const ForgotPassword = lazy(() => import('./components/auth/ForgotPassword').then(m => ({ default: m.ForgotPassword })))
const GlobalAIChat = lazy(() => import('./components/GlobalAIChat'))
const AIBackground = lazy(() => import('./components/AIBackground'))
const AICompanion = lazy(() => import('./components/AICompanion'))
const SurveyDemo = lazy(() => import('./components/survey/SurveyDemo'))
const SurveyTestPage = lazy(() => import('./components/survey/SurveyTestPage'))
const SurveyIntegrationTest = lazy(() => import('./components/survey/SurveyIntegrationTest'))
const Intro = lazy(() => import('./components/Intro'))

// Loading fallback component
const LoadingFallback = () => (
  <Box display="flex" justifyContent="center" alignItems="center" minHeight="100vh">
    <Box>Đang tải...</Box>
  </Box>
)

const MAIN_USER_TABS: Array<{ path: string; context: string }> = [
  { path: '/', context: 'Trang chủ - tổng quan cá nhân' },
  { path: '/explore', context: 'Luyện tập - bài tập hiện tại' },
  { path: '/challenges', context: 'Thử thách - nhiệm vụ và sự kiện' },
  { path: '/reports', context: 'Báo cáo - số liệu thống kê' },
  { path: '/profile', context: 'Cá nhân - hồ sơ người dùng' },
]

function AppShell() {
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('md'), { noSsr: true })
  const location = useLocation()
  const isAuthRoute = location.pathname.startsWith('/login') || location.pathname.startsWith('/register') || location.pathname.startsWith('/forgot-password')
  const isAdminRoute = location.pathname.startsWith('/admin')
  const isAdminLogin = location.pathname === '/admin/login'
  const { uid, loading, data } = useUserData()
  const userRole = data?.role || 'user'
  const [showIntro, setShowIntro] = useState(false)

  const activeMainTab = MAIN_USER_TABS.find(tab => {
    if (tab.path === '/') {
      return location.pathname === '/'
    }
    return location.pathname === tab.path || location.pathname.startsWith(`${tab.path}/`)
  })

  useEffect(() => {
    try {
      const seen = localStorage.getItem('tz-intro-seen')
      setShowIntro(!seen)
    } catch {
      setShowIntro(false)
    }
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      const stored = localStorage.getItem('tz-preferences')
      if (stored) {
        const prefs = JSON.parse(stored) as UserPreferences
        applyUserPreferences(prefs)
      } else {
        applyUserPreferences()
      }
    } catch {
      applyUserPreferences()
    }
  }, [])

  useEffect(() => {
    if (!data?.preferences) return
    applyUserPreferences(data.preferences as UserPreferences)
  }, [data?.preferences])

  // Debug logging
  if (uid && data) {
    console.log('🔍 Debug - User Role:', userRole, 'Path:', location.pathname, 'Data:', data)
  }

  // Redirect unauthenticated users to /login (except admin login)
  if (!loading && !uid && !isAuthRoute && !isAdminLogin) {
    return <Navigate to="/login" replace />
  }
  
  // Redirect authenticated users based on role
  if (!loading && uid && data && !isAdminLogin) {
    // If admin accessing non-admin routes (except auth), redirect to admin dashboard
    if (userRole === 'admin' && !isAdminRoute && !isAuthRoute) {
      console.log('🔄 Redirecting admin to /admin')
      return <Navigate to="/admin" replace />
    }
    // If regular user trying to access admin routes, redirect to home
    if (userRole !== 'admin' && isAdminRoute) {
      console.log('🔄 Redirecting user to /')
      return <Navigate to="/" replace />
    }
    // Redirect authenticated users away from general auth routes
    if (isAuthRoute) {
      console.log('🔄 Redirecting authenticated user to', userRole === 'admin' ? '/admin' : '/')
      return <Navigate to={userRole === 'admin' ? '/admin' : '/'} replace />
    }
  }

  return (
    <Box sx={{ minHeight: '100dvh', bgcolor: 'background.default' }}>
      <Suspense fallback={<LoadingFallback />}>
        {showIntro ? <Intro onFinish={() => setShowIntro(false)} /> : null}
        {/* Initialize Firebase Cloud Messaging for authenticated users */}
        {uid && <MessagingInitializer />}
        {!isMobile && !isAuthRoute && !isAdminRoute && <Header />}
        <main>
          <Routes>
            {/* Auth routes visible on all breakpoints */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />

          {/* Admin routes - available on all devices */}
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route element={<LayoutAdmin title="Admin" />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/users" element={<AdminUsers />} />
            <Route path="/admin/exercises" element={<AdminExercises />} />
            <Route path="/admin/activities" element={<AdminActivities />} />
            <Route path="/admin/meditation" element={<AdminMeditation />} />
            <Route path="/admin/challenges" element={<AdminChallenges />} />
            <Route path="/admin/achievements" element={<AdminAchievements />} />
            <Route path="/admin/ranking" element={<AdminRanking />} />
            <Route path="/admin/notifications" element={<AdminNotifications />} />
            <Route path="/admin/support" element={<AdminSupport />} />
            <Route path="/admin/reports" element={<AdminReports />} />
          </Route>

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
                <Route
                  path="/survey"
                  element={<SurveyDemo />}
                />
                <Route
                  path="/survey-test"
                  element={<SurveyTestPage />}
                />
                <Route
                  path="/survey-integration-test"
                  element={<SurveyIntegrationTest />}
                />
              </Route>
            </>
          )}
        </Routes>
      </main>
      {!isMobile && !isAuthRoute && !isAdminRoute && <Footer />}
      {/* Background AI connection across all routes */}
      <AIBackground />
      {/* Global AI Companion bubble */}
      {!isAuthRoute && !isAdminRoute ? <AICompanion /> : null}
      {/* Floating AI chat: chỉ hiện ở 5 tab chính và ưu tiên dữ liệu theo tab */}
      {!isAuthRoute && !isAdminRoute && activeMainTab ? (
        <GlobalAIChat activeContext={activeMainTab.context} />
      ) : null}
      </Suspense>
    </Box>
  )
}

export default function App() {
  return (
    <BrowserRouter future={{ v7_relativeSplatPath: true }}>
      <UserDataProvider>
        <ServiceWorkerInit />
        <MobileFirebaseProvider>
          <AppShell />
        </MobileFirebaseProvider>
      </UserDataProvider>
    </BrowserRouter>
  )
}


