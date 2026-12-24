import { useEffect } from 'react'
import { Header, Footer } from './portfolio/ui'
import { HomePage, WorkPage, CaseStudy, AboutPage, NotFound } from './portfolio/pages'
import { projects } from './portfolio/data'

function App() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/'
  const project = path.startsWith('/work/') ? projects.find(p => path === '/work/' + p.slug) : null
  const title = path === '/' ? 'Full-stack software developer' : path === '/work' ? 'Selected work' : path === '/about' ? 'About' : project ? project.name : 'Page not found'
  useEffect(() => {
    document.title = 'Safik Mahammad | ' + title
    const description = document.querySelector('meta[name="description"]')
    if (description) description.content = project?.summary || 'Safik Mahammad — full-stack software developer building scalable SaaS products and AI-powered systems.'
  }, [title, project])
  return <><Header path={path}/><main id="main">{path === '/' ? <HomePage/> : path === '/work' ? <WorkPage/> : path === '/about' ? <AboutPage/> : project ? <CaseStudy project={project}/> : <NotFound/>}</main><Footer/></>
}
export default App
