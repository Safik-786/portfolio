import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, ArrowUpRight, Download, Menu, X, Github, Linkedin, Mail } from 'lucide-react'
import { profile } from './data'

export function External({ href, children, className = '', ...props }) {
  return <a href={href} target="_blank" rel="noopener noreferrer" className={className} {...props}>{children}</a>
}

export function Resume({ className = 'button button-outline' }) {
  return <a className={className} href={profile.resume} download="Safik_Mahammad_CV.pdf"><Download size={16} /> Résumé</a>
}

export function Section({ id, number, label, title, description, action, children, className = '' }) {
  return <section id={id} className={'section ' + className}>
    <div className="container">
      <div className="section-heading">
        <div><p className="eyebrow"><span>{number}</span>{label}</p><h2>{title}</h2>{description && <p className="section-description">{description}</p>}</div>
        {action}
      </div>
      {children}
    </div>
  </section>
}

export function Reveal({ children, className = '' }) {
  const reduce = useReducedMotion()
  return <motion.div className={className} initial={reduce ? false : { opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: .08 }} transition={{ duration: .4, ease: [0.22, 1, 0.36, 1] }}>{children}</motion.div>
}

export function Header({ path }) {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    function closeOnEscape(e) { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [])
  const links = [{ href: '/work', label: 'Work', current: path.startsWith('/work') }, { href: '/#experience', label: 'Experience' }, { href: '/about', label: 'About', current: path === '/about' }]
  return <header className="site-header">
    <a className="skip-link" href="#main">Skip to content</a>
    <div className="container nav-inner">
      <a className="wordmark" href="/" aria-label="Safik, homepage"><span className="brand-mark"><i /><i /><i /></span>safik<span className="wordmark-dot">.</span></a>
      <nav className="desktop-nav" aria-label="Main navigation">{links.map(link => <a key={link.href} href={link.href} aria-current={link.current ? 'page' : undefined}>{link.label}</a>)}</nav>
      <div className="nav-actions"><External href={profile.github} className="icon-link nav-github" aria-label="GitHub"><Github size={19} /></External><Resume /><a className="button button-primary desktop-contact" href="/#contact">Contact <ArrowUpRight size={15} /></a><button className="icon-link mobile-toggle" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen(!open)}>{open ? <X size={22} /> : <Menu size={22} />}</button></div>
    </div>
    {open && <nav id="mobile-menu" className="mobile-nav container" aria-label="Mobile navigation">{links.map(link => <a key={link.href} href={link.href} onClick={() => setOpen(false)} aria-current={link.current ? 'page' : undefined}>{link.label}<ArrowRight size={16} /></a>)}<a href="/#contact" onClick={() => setOpen(false)}>Contact<ArrowRight size={16} /></a><External href={profile.github}>GitHub<ArrowUpRight size={16} /></External></nav>}
  </header>
}

export function Contact() {
  return <section id="contact" className="contact-section">
    <div className="container contact-inner">
      <div><p className="eyebrow">Contact</p><h2>Let's build something useful.</h2><p>Interested in working together? Reach me by email or connect on LinkedIn.</p></div>
      <div className="contact-links"><a href={'mailto:' + profile.email} className="contact-link"><Mail size={19} /><span>{profile.email}</span><ArrowUpRight size={19} /></a><External href={profile.linkedin} className="contact-link"><Linkedin size={19} /><span>LinkedIn</span><ArrowUpRight size={19} /></External><External href={profile.github} className="contact-link"><Github size={19} /><span>GitHub</span><ArrowUpRight size={19} /></External></div>
    </div>
  </section>
}
export function Footer() {
  return <footer className="site-footer"><div className="container footer-inner"><span>© {new Date().getFullYear()} Safik Mahammad</span><div><a href="/work">Work</a><a href="/about">About</a><External href={profile.alternate}>3D portfolio <ArrowUpRight size={13}/></External><a href="#main">Back to top ↑</a></div></div></footer>
}
