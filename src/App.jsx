import {isAppleMobile} from './three-world/deviceProfile.js'
import { preload } from 'react-dom'
import GameLoadingScreen from './three-world/GameLoadingScreen.jsx'
import React, { lazy, Suspense, useEffect } from 'react'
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

const PortfolioWorld = lazy(() => {
  const world = import('./three-world/PortfolioWorld.jsx')
  // Start the avatar and lighting while the 3D code downloads, only on /3d.
  const options = { as: 'fetch', crossOrigin: 'anonymous' }
  preload(isAppleMobile()?new URL('./three-world/assets/realistic-man-ios.glb', import.meta.url).href:new URL('./three-world/assets/realistic-man.glb', import.meta.url).href, options)
  if(!isAppleMobile())preload(new URL('./three-world/assets/interior.hdr', import.meta.url).href, options)
  return world
})

class WorldErrorBoundary extends React.Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    if (this.state.failed) return <main className="fixed inset-0 flex items-center justify-center bg-[#122a24] text-white"><div className="text-center p-6"><h1 className="text-2xl font-serif">3D studio unavailable</h1><p className="mt-2 text-sm">Your classic portfolio remains available.</p><a className="inline-block mt-4 rounded-lg bg-[#f8e7c9] px-4 py-2 text-[#122a24]" href="/">Return to classic portfolio</a></div></main>
    return this.props.children
  }
}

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

function PortfolioShell() {
  const { pathname } = useLocation()
  if (pathname === '/3d' || pathname.startsWith('/3d/')) {
    return <WorldErrorBoundary><Suspense fallback={<GameLoadingScreen/>}><PortfolioWorld /></Suspense></WorldErrorBoundary>
  }
  return (
    <>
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
    </>
  )
}

function App() {
  return <BrowserRouter><ScrollToTop /><PortfolioShell /></BrowserRouter>
}

export default App
