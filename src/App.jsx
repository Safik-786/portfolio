import React, { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import AdvanceNavbar from './components/AdvanceNavbar'
import ProfilePage from './components/Home'
import { ToastContainer } from 'react-toastify'
import AboutPage from './pages/AboutPage'
import ExperiencePage from './pages/ExperiencePage'
import ProjectsPage from './pages/ProjectsPage'
import ProjectDetailPage from './pages/ProjectDetailPage'
import RoadmapPage from './pages/RoadmapPage'
import ContactPage from './pages/ContactPage'
import GridLayoutWrapper from './components/layoutWrapper/LayoutWrapper'
import bgWatermark from './assets/bg.png'

function ScrollToTop() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname])

  return null
}

function AnimatedRoutes() {
  const location = useLocation()

  return (
    <AnimatePresence mode="wait">
      <motion.main
        key={location.pathname}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
      >
        <Routes location={location}>
          <Route
            path="/"
            element={
              <GridLayoutWrapper dot={true}>
                <ProfilePage />
              </GridLayoutWrapper>
            }
          />
          <Route
            path="/about"
            element={
              <GridLayoutWrapper>
                <AboutPage />
              </GridLayoutWrapper>
            }
          />
          <Route
            path="/skills"
            element={<Navigate to="/experience#skills" replace />}
          />
          <Route
            path="/experience"
            element={
              <GridLayoutWrapper dot={true}>
                <ExperiencePage />
              </GridLayoutWrapper>
            }
          />
          <Route
            path="/projects"
            element={
              <GridLayoutWrapper dot={true}>
                <ProjectsPage />
              </GridLayoutWrapper>
            }
          />
          <Route
            path="/projects/:slug"
            element={
              <GridLayoutWrapper dot={true}>
                <ProjectDetailPage />
              </GridLayoutWrapper>
            }
          />
          <Route
            path="/roadmap"
            element={
              <GridLayoutWrapper dot={true}>
                <RoadmapPage />
              </GridLayoutWrapper>
            }
          />
          <Route
            path="/contact"
            element={
              <GridLayoutWrapper dot={true}>
                <ContactPage />
              </GridLayoutWrapper>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </motion.main>
    </AnimatePresence>
  )
}

function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <div className="relative min-h-screen w-full bg-[#F8E7C9] text-[#132a22] overflow-x-hidden selection:bg-[#0a3d2e] selection:text-[#F8E7C9]">
        {/* Clean Repeating Watermark Background */}
        <div
          className="fixed inset-0 pointer-events-none z-0 opacity-15 mix-blend-multiply"
          style={{
            backgroundImage: `url(${bgWatermark})`,
            backgroundRepeat: 'repeat',
            backgroundPosition: 'top left',
            backgroundSize: '320px auto',
          }}
          aria-hidden="true"
        />

        {/* Main Content Area */}
        <div className="relative z-10">
          <ToastContainer
            position="top-right"
            autoClose={3000}
            hideProgressBar={false}
            newestOnTop={false}
            closeOnClick
            rtl={false}
            pauseOnFocusLoss
            toastStyle={{
              width: "250px",     // custom width
              height: "60px",     // custom height
              fontSize: "12px",
              padding: "0px 20px"
            }}
            draggable
            pauseOnHover
            theme="light"
          />

          <AdvanceNavbar />
          <AnimatedRoutes />
        </div>
      </div>
    </BrowserRouter>
  )
}

export default App
