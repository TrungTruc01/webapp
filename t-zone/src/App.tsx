import { Box, Container, useMediaQuery } from '@mui/material'
import { useTheme } from '@mui/material/styles'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Header } from './components/Header'
import { Footer } from './components/Footer'
import { Hero } from './components/Hero'
import { Home } from './components/mobile/Home'
import { MapPlaceholder } from './components/MapPlaceholder'
import { Dashboard } from './components/dashboard/Dashboard'
import { Explore } from './components/mobile/Explore'
import { Challenges } from './components/mobile/Challenges'
import { Ranking } from './components/mobile/Ranking'
import { Reports } from './components/mobile/Reports'
import { Profile } from './components/mobile/Profile'
import { Settings } from './components/mobile/Settings'
import { RunHistory } from './components/mobile/RunHistory'

export default function App() {
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('md'), { noSsr: true })

  return (
    <BrowserRouter>
      <Box sx={{ minHeight: '100dvh', bgcolor: 'background.default' }}>
        {isMobile ? (
          <Home />
        ) : (
          <>
            <Header />
            <main>
              <Routes>
                <Route
                  path="/"
                  element={
                    <>
                      <Hero />
                      <Dashboard />
                    </>
                  }
                />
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
              </Routes>
            </main>
            <Footer />
          </>
        )}
      </Box>
    </BrowserRouter>
  )
}


