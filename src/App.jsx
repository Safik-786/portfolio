import React from 'react'
import AdvanceNavbar from './components/AdvanceNavbar'
import ProfilePage from './components/Home'
import Footer from './components/Footer'
import { ToastContainer } from 'react-toastify'
import About from './components/About'
import Experience from './components/Experience'
import Projects from './components/Projects'
import Roadmap from './components/RoadMap'
import GridLayoutWrapper from './components/layoutWrapper/LayoutWrapper'
import SkillSection from './components/Skills'
import bgWatermark from './assets/bg.png'

function App() {
  return (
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
        <div id="home">
          <GridLayoutWrapper dot={true}>
            <ProfilePage />
          </GridLayoutWrapper>
        </div>
        <div id="about">
          <GridLayoutWrapper>
            <About />
          </GridLayoutWrapper>
        </div>
        <GridLayoutWrapper dot={true}>
          <SkillSection />
        </GridLayoutWrapper>
        <div id="experience">
          <GridLayoutWrapper dot={true}>
            <Experience />
          </GridLayoutWrapper>
        </div>
        <div id="projects">
          <GridLayoutWrapper dot={true}>
            <Projects />
          </GridLayoutWrapper>
        </div>
        <div id="roadmap">
          <GridLayoutWrapper dot={true}>
            <Roadmap />
          </GridLayoutWrapper>
        </div>
        <div id="contact">
          <GridLayoutWrapper dot={true}>
            <Footer />
          </GridLayoutWrapper>
        </div>
      </div>
    </div>
  )
}

export default App
