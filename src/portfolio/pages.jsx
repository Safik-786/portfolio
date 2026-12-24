import { useState } from 'react'
import { ArrowRight, ArrowUpRight, ArrowLeft, Search, Code2, Database, Workflow, Cloud, GitBranch, ShieldCheck, Layers, GraduationCap } from 'lucide-react'
import { projects, categories, profile, skillGroups } from './data'
import { Section, Reveal, External, Resume, Contact } from './ui'
import { ProjectVisual, HeroDiagram, Architecture } from './visuals'
import { experiences, skills } from '../constants/experience'
import portrait from '../assets/safik.jpg'
import character from '../assets/hero_character.png'
import stackdot from '../assets/logo/stackdot.png'
import arogyam from '../assets/logo/arogyamgridtech.png'
import edunet from '../assets/edunet.png'
import castack from '../assets/castack.jpg'

const logos={ stackdot, arogyam, edunet }
const getLogo=(name)=>skills.find(s=>s.name===name)?.icon
const iconColors={React:'#1784a1','Node.js':'#267a36',TypeScript:'#3178c6',JavaScript:'#9e7611',Python:'#346d9c',MongoDB:'#32874a',PostgreSQL:'#416991',Redis:'#bd493d',Docker:'#228db5'}

function ProjectCard({ project }) {
  return <article className="project-card">
    <a className="project-image-link" href={'/work/'+project.slug} aria-label={'Explore '+project.name}><ProjectVisual project={project}/></a>
    <div className="project-card-body">
      <div className="project-kicker"><span>{project.type}</span><span className="tiny-divider"/><span>{project.label}</span></div>
      <a className="project-title" href={'/work/'+project.slug}><h3>{project.name}</h3><ArrowUpRight size={21}/></a>
      <p>{project.summary}</p>
      <div className="tech-list">{project.tech.slice(0,4).map(t=><span key={t}>{t}</span>)}</div>
    </div>
  </article>
}
function ExperienceTimeline() {
  return <div className="timeline">{experiences.map((role,i)=><Reveal key={role.company+role.period} className="experience-row">
    <div className="experience-date"><span>{role.period}</span>{role.current&&<span className="current-label"><i /> Current</span>}</div>
    <div className="experience-company"><img src={logos[role.logoType]} alt="" loading="lazy" width="46" height="46"/><div><h3>{role.role}</h3>{role.companyUrl?<External href={role.companyUrl}>{role.company} <ArrowUpRight size={13}/></External>:<p>{role.company}</p>}</div></div>
    <ul>{role.responsibilities.map((r,j)=><li key={j}>{r}</li>)}</ul>
    <span className="row-index" aria-hidden="true">0{i+1}</span>
  </Reveal>)}</div>
}
function SkillMatrix() {
  const groupIcons=[Code2, Workflow, Database, Cloud, Layers]
  return <div className="skills-matrix">{skillGroups.map((group,i)=>{ const Icon=groupIcons[i]; return <div className="skill-row" key={group.label}><div className="skill-group"><span className="small-icon"><Icon size={19} strokeWidth={1.6}/></span><div><h3>{group.label}</h3><p>{group.description}</p></div></div><div className="skill-items">{group.items.map(name=>{const Logo=getLogo(name);return <span className="skill-item" key={name}>{Logo&&<Logo aria-hidden="true" style={{color:iconColors[name]||'currentColor'}} size={17}/>} {name}</span>})}</div></div>})}</div>
}
const principles=[{ name:'Interface', icon:Code2, desc:'Build clear, composable user experiences.' },{ name:'Application', icon:GitBranch, desc:'Structure APIs and business logic around real workflows.' },{ name:'Data', icon:Database, desc:'Model data carefully and improve performance with intent.' },{ name:'Delivery', icon:Cloud, desc:'Test, deploy and maintain reliable applications.' }]
function BuildFlow(){
  return <div className="build-flow">{principles.map((p,i)=><Reveal key={p.name} className="flow-stage"><div className="flow-header"><span>0{i+1}</span>{i<principles.length-1&&<ArrowRight size={18}/>}</div><div className="workflow-art"><p.icon size={36} strokeWidth={1.25}/><div className="flow-line"><i/><i/><i/></div></div><h3>{p.name}</h3><p>{p.desc}</p></Reveal>)}</div>
}
export function HomePage() {
  return <>
    <section className="hero" id="home">
      <div className="container hero-grid">
        <div className="hero-copy">
          <div className="hero-identity"><img src={portrait} width="46" height="46" alt="Safik Mahammad"/><div><span>{profile.name}</span><small>{profile.title}</small></div></div>
          <p className="eyebrow hero-eyebrow"><span className="status-dot"/> Software · SaaS · AI</p>
          <h1>Building software<br className="desktop-break"/> that works in<br className="desktop-break"/> the real world<span className="headline-dot">.</span></h1>
          <p className="hero-description">I design and build scalable web applications, SaaS products and AI-powered systems, from interface to infrastructure.</p>
          <div className="hero-actions"><a className="button button-primary" href="#projects">Explore my work <ArrowRight size={17}/></a><Resume/></div>
          <div className="hero-tools"><span>Built with</span>{['React','TypeScript','Node.js','Python'].map(n=>{const Icon=getLogo(n);return <span key={n} className="hero-tool">{Icon&&<Icon size={17} style={{color:iconColors[n]}}/>}{n}</span>})}</div>
        </div>
        <HeroDiagram/>
      </div>
    </section>
    <div className="credibility"><div className="container credibility-inner"><p>Professional experience with</p><div className="brands"><span><img src={stackdot} alt="" loading="lazy"/>StackDot</span><span><img src={arogyam} alt="" loading="lazy"/>Arogyam GridTech</span><span><img src={edunet} alt="" loading="lazy"/>Edunet Foundation</span></div><a href="/work" className="text-link">{projects.length} projects <ArrowUpRight size={15}/></a></div></div>
    <Section id="projects" number="01" label="Selected work" title="Products I've worked on" description="A few projects spanning collaborative software, healthcare and intelligent automation." action={<a className="button button-outline" href="/work">All projects <ArrowRight size={16}/></a>}>
      <div className="project-grid">{projects.filter(p=>p.featured).map(p=><Reveal key={p.slug}><ProjectCard project={p}/></Reveal>)}</div>
    </Section>
    <Section number="02" label="Engineering approach" title="From an idea to a working system" className="workflow-section"><BuildFlow/></Section>
    <Section id="experience" number="03" label="Experience" title="Professional journey" description="The teams and roles that shaped how I build software."><ExperienceTimeline/></Section>
    <Section id="skills" number="04" label="Expertise" title="Tools I work with" description="A full-stack toolkit, organized around the responsibilities of building and shipping software."><SkillMatrix/></Section>
    <Section id="about" number="05" label="About" title="A little about me">
      <div className="about-feature"><div className="about-portrait"><img src={portrait} alt="Safik Mahammad" loading="lazy"/></div><div><h3>Software is a way to solve everyday problems.</h3><p>I'm Safik, a full-stack developer with a computer science background. I enjoy building applications that connect thoughtful interfaces with dependable backend architecture.</p><p>My work spans SaaS products, real-time collaboration, cloud deployment and AI-assisted experiences.</p><a className="text-link" href="/about">More about me <ArrowRight size={16}/></a></div></div>
    </Section>
    <Contact/>
  </>
}
export function WorkPage(){
  const [category,setCategory]=useState('All')
  const [query,setQuery]=useState('')
  const filtered=projects.filter(p=>(category==='All'||p.type===category)&&[p.name,p.label,p.summary,...p.tech].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  return <><section className="page-intro container"><a className="text-link back-link" href="/"><ArrowLeft size={16}/> Home</a><p className="eyebrow"><span>01</span>Portfolio</p><h1>Selected work<span className="headline-dot">.</span></h1><p>Explore software projects across SaaS, automation and commerce.</p></section>
    <section className="container work-list">
      <div className="filter-toolbar"><div className="filter-tabs" aria-label="Filter projects">{categories.map(c=><button key={c} aria-pressed={category===c} onClick={()=>setCategory(c)}>{c}</button>)}</div><div className="search-field"><Search size={17}/><input aria-label="Search projects" placeholder="Search projects" type="search" value={query} onChange={e=>setQuery(e.target.value)}/></div></div>
      <p className="result-count" aria-live="polite">{filtered.length} of {projects.length} projects</p>
      {filtered.length?<div className="project-grid">{filtered.map(p=><ProjectCard key={p.slug} project={p}/>)}</div>:<div className="empty-state"><Search size={28}/><h2>No projects found</h2><p>Try a different search or clear the filters.</p><button className="button button-outline" onClick={()=>{setCategory('All');setQuery('')}}>Clear filters</button></div>}
    </section><Contact/></>
}
export function CaseStudy({project}){
  const index=projects.findIndex(p=>p.slug===project.slug)
  const next=projects[(index+1)%projects.length]
  const prev=projects[(index+projects.length-1)%projects.length]
  return <><div className="container case-intro"><a className="text-link back-link" href="/work"><ArrowLeft size={16}/> All projects</a><p className="eyebrow"><span>{String(index+1).padStart(2,'0')}</span>{project.type} · {project.label}</p><h1>{project.name}<span className="headline-dot">.</span></h1><p>{project.summary}</p><div className="tech-list case-tech">{project.tech.map(t=><span key={t}>{t}</span>)}</div><ProjectVisual project={project}/></div>
    <div className="container case-content">
      <section className="case-section"><p className="eyebrow"><span>01</span>Context</p><div><h2>The problem</h2><p>{project.problem}</p></div></section>
      <section className="case-section"><p className="eyebrow"><span>02</span>Solution</p><div><h2>The solution</h2><p>{project.solution}</p></div></section>
      <section className="case-section architecture-section"><p className="eyebrow"><span>03</span>System</p><div><h2>Technical architecture</h2><p>High-level illustration of the product workflow.</p></div><Architecture nodes={project.architecture} slug={project.slug}/></section>
      <section className="case-section"><p className="eyebrow"><span>04</span>Implementation</p><div><h2>Engineering decisions</h2><div className="decision-list">{project.decisions.map(([title,desc])=><div key={title}><h3>{title}</h3><p>{desc}</p></div>)}</div></div></section>
      <section className="case-section"><p className="eyebrow"><span>05</span>Outcome</p><div><h2>What was delivered</h2><p>{project.outcome}</p></div></section>
      <nav aria-label="More projects" className="case-nav"><a href={'/work/'+prev.slug}><ArrowLeft size={18}/><div><small>Previous project</small>{prev.name}</div></a><a href={'/work/'+next.slug}><div><small>Next project</small>{next.name}</div><ArrowRight size={18}/></a></nav>
    </div><Contact/></>
}
export function AboutPage(){
  return <><section className="container page-intro about-intro"><a className="text-link back-link" href="/"><ArrowLeft size={16}/> Home</a><p className="eyebrow"><span>About</span>Meet the developer</p><h1>Hi, I'm Safik<span className="headline-dot">.</span></h1><div className="about-lead"><div><p>I'm a full-stack software developer with a background in computer science. I work across interfaces, services, data and infrastructure to turn ideas into useful software.</p><p>I enjoy building SaaS systems, collaborating with teams and exploring how AI can improve everyday digital workflows.</p><Resume/></div><div className="about-illustration"><img src={character} alt="Illustration of a developer working on a laptop" loading="lazy"/></div></div></section>
    <Section id="experience" number="01" label="Experience" title="Professional journey"><ExperienceTimeline/></Section>
    <Section number="02" label="Approach" title="How I think about engineering"><div className="principle-grid">{[{ icon:Layers,title:'Maintainability',desc:'Structure code and interfaces so changes stay manageable.'},{icon:ShieldCheck,title:'Reliability',desc:'Consider validation, permissions, errors and edge cases.'},{icon:Workflow,title:'Real workflows',desc:'Focus on what people need to accomplish, not feature count.'},{icon:Code2,title:'Practical learning',desc:'Learn through building, testing and iterating on software.'}].map(p=><div key={p.title}><p.icon size={25} strokeWidth={1.5}/><h3>{p.title}</h3><p>{p.desc}</p></div>)}</div></Section>
    <Section number="03" label="Education" title="Background"><div className="education-card"><span className="small-icon"><GraduationCap size={26}/></span><div><h3>{profile.education}</h3><p>{profile.educationPeriod}</p></div><Resume/></div></Section>
    <Section number="04" label="Other work" title="Castack"><div className="education-card"><img className="castack-logo" src={castack} alt="" loading="lazy"/><div><h3>Building digital solutions at Castack</h3><p>Explore the initiative.</p></div><External className="button button-outline" href="https://castack.in">Visit Castack <ArrowUpRight size={16}/></External></div></Section>
    <Contact/></>
}
export function NotFound(){return <div className="container empty-page"><p className="eyebrow">404</p><h1>Page not found.</h1><p>That page isn't part of this portfolio.</p><a className="button button-primary" href="/">Return home <ArrowRight size={16}/></a></div>}
