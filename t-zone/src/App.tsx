import { Box, Container, useMediaQuery } from '@mui/material'
import { useTheme } from '@mui/material/styles'
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import { Header } from './components/Header'
import { Footer } from './components/Footer'
// import { Hero } from './components/Hero'
import { Home } from './components/mobile/Home'
import { MapPlaceholder } from './components/MapPlaceholder'
// import { Dashboard } from './components/dashboard/Dashboard'
import { Explore } from './components/mobile/Explore'
import { Challenges } from './components/mobile/Challenges'
import { Ranking } from './components/mobile/Ranking'
import { Reports } from './components/mobile/Reports'
import { Profile } from './components/mobile/Profile'
import { Settings } from './components/mobile/Settings'
import { RunHistory } from './components/mobile/RunHistory'
import { Login } from './components/auth/Login'
import { Register } from './components/auth/Register'

function AppShell() {
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('md'), { noSsr: true })
  const location = useLocation()
  const isAuthRoute = location.pathname.startsWith('/login') || location.pathname.startsWith('/register')

  return (
    <Box sx={{ minHeight: '100dvh', bgcolor: 'background.default' }}>
      {!isMobile && !isAuthRoute && <Header />}
      <main>
        <Routes>
          {/* Auth routes visible on all breakpoints */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {isMobile ? (
            // Mobile: keep bottom navigation persistent by routing everything else to Home
            <>
              <Route path="/" element={<Login />} />
              <Route path="*" element={<Home />} />
            </>
          ) : (
            // Desktop: regular multi-page routes with header/footer
            <>
              <Route path="/" element={<Login />} />
              <Route path="/explore" element={<Container maxWidth="lg" sx={{ py: 4 }}><Explore /></Container>} />
              <Route path="/challenges" element={<Challenges />} />
              <Route path="/ranking" element={<Ranking />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/settings" element={<Settings />} />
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
      <AppShell />
    </BrowserRouter>
  )
}


