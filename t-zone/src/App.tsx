import { Box, Container, useMediaQuery } from '@mui/material'
import { useTheme } from '@mui/material/styles'
import { BrowserRouter, Routes, Route, useLocation, Navigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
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
import AdminExercises from './components/admin/pages/Exercises'
import AdminNutrition from './components/admin/pages/Nutrition'
import AdminMeditation from './components/admin/pages/Meditation'
import AdminChallenges from './components/admin/pages/Challenges'
import AdminAchievements from './components/admin/pages/Achievements'
import AdminRanking from './components/admin/pages/Ranking'
import AdminGuide from './components/admin/pages/Guide'
import AdminNotifications from './components/admin/pages/Notifications'
import AdminSupport from './components/admin/pages/Support'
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
import { MobileFirebaseProvider } from './components/MobileFirebaseIntegration'
import GlobalAIChat from './components/GlobalAIChat'
import { MessagingInitializer } from './components/MessagingInitializer'
import AIBackground from './components/AIBackground'
import AICompanion from './components/AICompanion'
import SurveyDemo from './components/survey/SurveyDemo'
import SurveyTestPage from './components/survey/SurveyTestPage'
import SurveyIntegrationTest from './components/survey/SurveyIntegrationTest'
import Intro from './components/Intro'
import { applyUserPreferences, type UserPreferences } from './utils/applyUserPreferences'
import { ServiceWorkerInit } from './components/ServiceWorkerInit'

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
            <Route path="/admin/nutrition" element={<AdminNutrition />} />
            <Route path="/admin/meditation" element={<AdminMeditation />} />
            <Route path="/admin/challenges" element={<AdminChallenges />} />
            <Route path="/admin/achievements" element={<AdminAchievements />} />
            <Route path="/admin/ranking" element={<AdminRanking />} />
            <Route path="/admin/guide" element={<AdminGuide />} />
            <Route path="/admin/notifications" element={<AdminNotifications />} />
            <Route path="/admin/support" element={<AdminSupport />} />
            <Route path="/admin/reports" element={<AdminReports />} />
            <Route path="/admin/settings" element={<AdminSettings />} />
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


