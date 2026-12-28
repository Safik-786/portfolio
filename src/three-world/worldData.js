import { detailedProjects, skillCatalog, detailedExperiences, getProjectSlug } from '../constants/portfolioData.js'
import { SiRedux, SiReactquery, SiExpress, SiFastapi, SiMysql, SiNginx, SiGithubactions, SiGit, SiAmazonwebservices } from 'react-icons/si'

export const palette = { porcelain: 0xf8f7f4, champagne: 0xf8e7c9, emerald: 0x064e3b, oak: 0xb58a60, charcoal: 0x242424, stone: 0xd9c9b6, cream: 0xe8d8c3, rust: 0xad6749 }
export const rooms = [
  { id: 'entrance', name: 'Grand Entrance', label: '01', tagline: 'Welcome to my world', description: 'A virtual architectural studio for exploring what I build, what I know and what I dream of.', position: [0, 30], size: [16, 12], accent: '#064e3b', side: 0 },
  { id: 'cafe', name: 'Dream Café', label: '02', tagline: 'Coffee, craft and curiosity', description: 'A future dream café concept: a warm space for coffee, a dedicated reading library, creative work and a cocktail lounge. Not an operating business.', position: [-16, 16], size: [26, 16], accent: '#ad6749', side: -1 },
  { id: 'agency', name: 'IT Agency', label: '03', tagline: 'A studio built for collaboration', description: 'A future software and creative studio with spacious communal tables, individual laptops and dedicated CEO, Manager and HR cabins plus glazed strategy and collaboration rooms in the corner wing.', position: [33, 16], size: [60, 16], accent: '#786747', side: 1 },
  { id: 'projects', name: 'Projects Gallery', label: '04', tagline: 'Selected software engineering work', description: 'Browse the existing portfolio projects, discover their architecture, features and responsibilities.', position: [-12, 0], size: [18, 16], accent: '#064e3b', side: -1 },
  { id: 'products', name: 'Products Gallery', label: '05', tagline: 'Digital product experiences', description: 'A curated selection of product-oriented work from the existing project portfolio.', position: [12, 0], size: [18, 16], accent: '#52654e', side: 1 },
  { id: 'skills', name: 'Skills Lab', label: '06', tagline: 'The technology ecosystem', description: 'Explore the technologies in the existing skills catalogue and related projects, plus career experience.', position: [-12, -16], size: [18, 16], accent: '#395b66', side: -1 },
  { id: 'contact', name: 'Contact Lounge', label: '07', tagline: 'Let’s connect', description: 'A welcoming meeting lounge for professional networking, résumé and classic contact options.', position: [12, -16], size: [18, 16], accent: '#064e3b', side: 1 },
]
export const roomById = Object.fromEntries(rooms.map(room => [room.id, room]))
export const departments = [
  ['Frontend Engineering', 'Frontend architecture, accessible UI, React, Next.js and TypeScript.'],
  ['Backend Engineering', 'API design, Node.js, databases, authenticated services and integrations.'],
  ['AI & Research', 'AI application development, retrieval, agents and evaluation.'],
  ['Product Design', 'User-centered product design, prototypes and usable interactions.'],
  ['DevOps & Infrastructure', 'Containerization, deployment pipelines and scalable infrastructure.'],
]
const projectItem = (p) => ({
  title: p.title, subtitle: p.subtitle, description: p.description,
  details: [p.problem && 'Challenge: '+p.problem, p.solution && 'Approach: '+p.solution, p.role && 'Role: ' + p.role].filter(Boolean),
  tags: p.tech || [], features: p.features || [],
  href: '/projects/' + getProjectSlug(p.title), linkLabel: 'View classic case study',
})
const extendedSkills = [
  { title: 'Redux Toolkit', subtitle: 'Frontend architecture', icon: SiRedux, description: 'Application state management and predictable data flow.' },
  { title: 'TanStack Query', subtitle: 'Frontend architecture', icon: SiReactquery, description: 'Server-state caching, queries and mutations.', tags: ['Monoscrum'] },
  { title: 'Express.js', subtitle: 'Backend & APIs', icon: SiExpress, description: 'Node.js API services and middleware.' },
  { title: 'FastAPI', subtitle: 'Python microservices', icon: SiFastapi, description: 'Python service APIs and face-recognition integration.', tags: ['Monoscrum'] },
  { title: 'MySQL', subtitle: 'Database learning', icon: SiMysql, description: 'Relational data modelling and SQL.' },
  { title: 'LangGraph', subtitle: 'Learning & exploration', description: 'Exploring agent orchestration and stateful workflows alongside existing LangChain experience.' },
  { title: 'RAG', subtitle: 'AI applications', description: 'Retrieval pipelines, document embeddings and contextual generation.' },
  { title: 'LLM Evaluation', subtitle: 'AI applications', description: 'Golden datasets, evaluation pipelines and retrieval quality analysis.' },
  { title: 'AI Agents', subtitle: 'AI applications', description: 'Tool-using AI applications and orchestration.' },
  { title: 'AWS', subtitle: 'Cloud & infrastructure', icon: SiAmazonwebservices, description: 'Cloud infrastructure and deployment workflows.' },
  { title: 'Nginx', subtitle: 'Infrastructure', icon: SiNginx, description: 'Reverse proxies and web service routing.' },
  { title: 'GitHub Actions', subtitle: 'CI/CD', icon: SiGithubactions, description: 'Build, test and deployment workflows.' },
  { title: 'Git', subtitle: 'Engineering workflows', icon: SiGit, description: 'Source control and collaborative development.' },
]
export const roomItems = {
  entrance: [{ title: 'Safik Mahammad', subtitle: 'Full Stack Developer | AI Application Developer', description: 'Welcome to my world. Explore what I build, what I know, and what I dream of.', href: '/', linkLabel: 'View classic portfolio' }],
  cafe: [
    { title: 'Coffee counter', subtitle: 'A future concept', description: 'The dream of creating a refined café for creative conversations and focused work.' },
    { title: 'Notebook', subtitle: 'Personal story', description: 'An invitation to learn about the person behind the projects.', href: '/about', linkLabel: 'Read my story' },
    { title: 'Bookshelf', subtitle: 'Learning philosophy', description: 'A dedicated library and reading lounge, with books, warm lighting, plants and comfortable reading chairs.', href: '/roadmap', linkLabel: 'View roadmap' },
    { title: 'Future ambitions', subtitle: 'What comes next', description: 'Explore the goals and aspirations documented in the existing portfolio.', href: '/roadmap', linkLabel: 'View ambitions' },
    { title: 'Cocktail & mocktail bar', subtitle: 'Future hospitality concept', description: 'A separate reception-style bar with bronze stools, curated glassware, botanical décor and atmospheric lighting.' },
  ],
  agency: [...departments.map(([title, description]) => ({ title, description, subtitle: 'Future collaborative team' })),
    {title:'CEO Cabin',subtitle:'Leadership / future concept',description:'A private executive office with a workstation, display shelves, books, awards, greenery and three visitor seats.'},
    {title:'Manager Cabin',subtitle:'Delivery & coordination / future concept',description:'A dedicated workspace for planning, collaboration and individual conversations, with two guest seats.'},
    {title:'HR Cabin',subtitle:'People & culture / future concept',description:'A warm private office for interviews, onboarding and team support, with two guest seats.'},
    {title:'Strategy Room',subtitle:'Corner meeting cabin',description:'A long premium glass meeting cabin with two conference tables, visitor seating, greenery and a clear northern city/coastal view framed by linen curtains.'},
    {title:'Collaboration Room',subtitle:'Corner training cabin',description:'A separate extended glass meeting cabin with two conference tables, presentation display, comfortable seats and a southern city view.'}],
  projects: detailedProjects.map(projectItem),
  products: detailedProjects.filter(p => /SaaS|Productivity|E-Commerce|AI/i.test(p.category || '')).slice(0, 6).map(projectItem),
  skills: [...skillCatalog.map(s => ({ title: s.name, subtitle: s.category, description: s.summary, tags: s.usedIn || [], icon: s.icon })), ...extendedSkills, { title: 'Career timeline', subtitle: 'Experience', description: 'See my experience and career milestones in the classic portfolio.', details: detailedExperiences.map(e => [e.role, e.company, e.period].filter(Boolean).join(' · ')), href: '/experience', linkLabel: 'Explore experience' }],
  contact: [
    { title: 'Email', description: 'Contact via the email address listed in the existing portfolio.', href: 'mailto:ytsafik2@gmail.com', linkLabel: 'Open email' },
    { title: 'LinkedIn', description: 'Connect professionally.', href: 'https://www.linkedin.com/in/mdsafik28/', linkLabel: 'Open LinkedIn' },
    { title: 'GitHub', description: 'Explore public repositories.', href: 'https://github.com/safik-786', linkLabel: 'Open GitHub' },
    { title: 'Résumé', description: 'Download the résumé bundled with the portfolio.', href: '/resume.pdf', linkLabel: 'Open résumé' },
    { title: 'Contact form', description: 'Use the existing contact page and its contact options.', href: '/contact', linkLabel: 'Open classic contact' },
  ],
}
export const corridor = { position: [0, -1], size: [6, 50] }
export const roomDoor = (r) => r.side ? [r.side*3, r.position[1]] : [0,24]
export const roomSpawn = (r) => ['projects','products','skills','contact'].includes(r.id) ? [r.position[0],r.position[1]+(r.id==='skills'?4:0)] : r.side ? [r.side*4.05, r.position[1]] : [0,28]
export const roomHeading = (r) => ['projects','products','skills','contact'].includes(r.id) ? 0 : r.side ? -r.side*Math.PI/2 : Math.PI
export const roomAt = (x,z) => rooms.find(r => Math.abs(x-r.position[0]) < r.size[0]/2 && Math.abs(z-r.position[1]) < r.size[1]/2)?.id || 'corridor'
