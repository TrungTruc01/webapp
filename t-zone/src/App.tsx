import { Box, Container, useMediaQuery } from '@mui/material'
import { useTheme } from '@mui/material/styles'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Header } from './components/Header'
import { Footer } from './components/Footer'
import { Hero } from './components/Hero'
import { MobileHome } from './components/mobile/MobileHome'
import { MapPlaceholder } from './components/MapPlaceholder'
import { Dashboard } from './components/dashboard/Dashboard'

export default function App() {
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('md'), { noSsr: true })

  return (
    <BrowserRouter>
      <Box sx={{ minHeight: '100dvh', bgcolor: 'background.default' }}>
        {isMobile ? (
          <MobileHome />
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


