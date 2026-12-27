
import castackLogo from '../assets/castack.webp'
import maskImage from '../assets/mask.webp'
import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { ProjectVisual } from './ProjectSvgPreview';
import './project-views.css';
import {
  ExternalLink,
  Github,
  X,
  Code2,
  Layers,
  Rocket,
  Sparkles,
  Building2,
  ArrowRight,
  Globe,
  LayoutGrid,
  PanelsTopLeft
} from 'lucide-react';
import Roadmap from './RoadMap';

const Projects = ({ embedded = false }) => {
  const [selectedProject, setSelectedProject] = useState(null);
  const [offset, setOffset] = useState(0);
  const [view, setView] = useState('rounded');
  const prefersReducedMotion = useReducedMotion();
  useEffect(() => {
    if (view !== 'rounded' || selectedProject || prefersReducedMotion) return;
    const timer = setInterval(() => setOffset(p => (p + 1) % 8), 4000);
    return () => clearInterval(timer);
  }, [view, selectedProject, prefersReducedMotion]);

  const projects = [
    {
      id: 1,
      title: "DDocs",
      subtitle: "AI-Powered Collaborative Document Editor",
      description: "Offline-first document editor with real-time collaboration, AI content editing, and intelligent task generation.",
      longDescription: "Built an AI-powered document editor with offline-first support, seamless online synchronization, and real-time collaboration using Dexie, Socket.IO, and TipTap. Integrated AI-assisted content editing, contextual document chat, and intelligent task generation using LangChain and LLM APIs — boosting document productivity by 30% and enhancing team collaboration.",
      tech: ["Next.js", "React", "TipTap", "LangChain", "Socket.IO", "Dexie", "Prisma", "NextAuth"],
      gradient: "from-violet-600 via-purple-600 to-indigo-600",
      icon: "📝",
      image: "https://images.unsplash.com/photo-1555421689-491a97ff2040?w=800&q=80",
      links: { code: true },
      features: [
        "Offline-first with seamless online sync via Dexie",
        "Real-time collaboration powered by Socket.IO",
        "Rich text editing with TipTap editor",
        "AI-assisted content editing & rewriting",
        "Contextual document chat with LLM APIs",
        "Intelligent task generation via LangChain"
      ]
    },
    {
      id: 2,
      title: "Jobil",
      subtitle: "Automated Job Discovery & Email Outreach",
      description: "Intelligent job discovery platform with CRM-style email campaigns, engagement tracking, and automated career-page monitoring.",
      longDescription: "Built an intelligent job discovery and outreach platform with CRM-style email campaigns and engagement tracking including open rates and follow-up sequences. Implemented automated career-page monitoring via cron jobs to detect real-time job postings, significantly improving job discovery efficiency and outreach effectiveness.",
      tech: ["MongoDB", "Express", "React", "Node.js", "Node-Cron", "Nodemailer", "CRM"],
      gradient: "from-emerald-600 via-teal-600 to-cyan-600",
      icon: "💼",
      image: "https://images.unsplash.com/photo-1586281380349-632531db7ed4?w=800&q=80",
      links: {},
      features: [
        "Automated career-page monitoring via cron jobs",
        "Real-time job posting detection",
        "CRM-style email campaign management",
        "Engagement tracking (open rates, clicks)",
        "Automated follow-up email sequences",
        "Job discovery analytics dashboard"
      ]
    },
    {
      id: 3,
      title: "Arogyam GridTech",
      subtitle: "Elder-Care SaaS Platform",
      description: "HIPAA-compliant elder-care SaaS platform with RBAC, scalable architecture, and a three-layered API structure.",
      longDescription: "Led a cross-functional team of 3 interns to design and deliver a fully functional SaaS-based elder care platform in the healthcare domain, ensuring HIPAA-compliant data handling and secure patient workflows. Engineered a scalable architecture using Next.js, Tailwind CSS, and TanStack Query with a three-layered API structure, improving UI responsiveness by 40%. Implemented RBAC, FBAC, and NextAuth-based authentication, reducing unauthorized access risks by 60%.",
      tech: ["Next.js", "Tailwind CSS", "TanStack Query", "NextAuth", "RBAC", "Jira"],
      gradient: "from-blue-600 via-sky-500 to-cyan-500",
      icon: "🏥",
      image: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800&q=80",
      links: { live: true },
      features: [
        "HIPAA-compliant data handling & patient workflows",
        "RBAC & FBAC for secure access control",
        "Three-layered API structure for scalability",
        "NextAuth-based authentication (60% risk reduction)",
        "TanStack Query for optimized data fetching",
        "Team leadership of 3 interns via Git & Jira"
      ]
    },
    {
      id: 4,
      title: "Willow Sports",
      subtitle: "Cricket E-Commerce Platform",
      description: "End-to-end Australia-based cricket e-commerce with Docker CI/CD, Stripe, Afterpay, Twilio, and GA4 integrations.",
      longDescription: "Owned end-to-end development and deployment of an Australia-based e-commerce platform, managing production infrastructure using Docker and Linux environments with full release ownership. Designed and implemented CI/CD pipelines reducing manual deployment effort by 70%. Integrated Stripe, Afterpay, Twilio, Brevo, Google Analytics (GA4), and Microsoft Clarity for payments, SMS notifications, and SEO performance.",
      tech: ["MongoDB", "Express", "React", "Node.js", "Docker", "Nginx", "Stripe", "Afterpay", "Twilio", "GA4"],
      gradient: "from-orange-500 via-amber-500 to-yellow-500",
      icon: "🏏",
      image: "https://images.unsplash.com/photo-1531415074968-036ba1b575da?w=800&q=80",
      links: { live: true },
      features: [
        "End-to-end production deployment with Docker & Nginx",
        "CI/CD pipelines reducing deployment effort by 70%",
        "Stripe & Afterpay payment gateway integration",
        "Twilio SMS notifications & Brevo email marketing",
        "Google Analytics GA4 & Microsoft Clarity tracking",
        "Full Linux production infrastructure ownership"
      ]
    },
    {
      id: 5,
      title: "Monoscrum",
      subtitle: "AI-Powered Task Management System",
      description: "High-performance MERN task management platform with Redis caching, WebSockets, Kanban, and AI features.",
      longDescription: "Built a high-performance AI-powered task management platform using the MERN stack; leveraged TanStack Query and Redis caching to improve API response times and data efficiency by 35%. Implemented scalable modules including Kanban Scrum boards, rich-text editing, and real-time collaboration features using WebSockets, improving team productivity and workflow visibility by 25%.",
      tech: ["MongoDB", "Express", "React", "Node.js", "TanStack Query", "Redis", "WebSockets", "Kanban"],
      gradient: "from-purple-600 via-fuchsia-600 to-pink-600",
      icon: "🤖",
      image: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=800&q=80",
      links: {},
      features: [
        "AI-powered task management & automation",
        "Redis caching for 35% faster API response times",
        "Kanban Scrum boards with drag-and-drop",
        "Real-time collaboration via WebSockets",
        "Rich-text task editing",
        "Team productivity analytics (25% improvement)"
      ]
    },
    {
      id: 6,
      title: "QuickDesk",
      subtitle: "AI-Powered Ticket Management System",
      description: "Intelligent ticket management with semantic search, AI classification, and automated response generation.",
      longDescription: "Built an AI-powered ticket management platform with intelligent ticket classification, semantic search, and automated response generation using LangChain, LLM APIs, and local embeddings via @xenova/transformers. Developed a scalable React + NestJS architecture with AI-assisted workflow automation, reducing ticket resolution time by approximately 30% and improving support team productivity.",
      tech: ["React", "NestJS", "LangChain", "LLM APIs", "@xenova/transformers", "Generative AI"],
      gradient: "from-rose-600 via-red-600 to-orange-600",
      icon: "🎫",
      image: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&q=80",
      links: { code: true },
      features: [
        "Intelligent ticket classification via LangChain",
        "Semantic search with local embeddings (@xenova/transformers)",
        "Automated AI response generation",
        "Scalable React + NestJS architecture",
        "AI-assisted workflow automation",
        "30% reduction in ticket resolution time"
      ]
    },
    {
      id: 7,
      title: "Mental Load",
      subtitle: "AI-Powered Family Management Platform",
      description: "US-based AI platform that manages family calendars, daily tasks, and schedules entirely via SMS — powered by Claude AI, Twilio, and Stripe.",
      longDescription: "Mental Load is a US-based AI platform designed to eliminate the invisible cognitive burden of family organization. Families manage their entire calendar, daily tasks, and schedules through a natural SMS chatbot — no app required. Claude AI powers the intelligent planning engine, understanding family context and automating reminders, scheduling conflicts, and follow-ups. Twilio handles all SMS delivery and bidirectional chat, while Stripe manages subscription billing. The system proactively sends smart reminders, auto-resolves scheduling clashes, and keeps every family member in sync — all through a simple text message.",
      tech: ["Next.js", "React", "Claude AI", "Twilio SMS", "Stripe", "Node.js", "PostgreSQL", "Prisma"],
      gradient: "from-sky-500 via-blue-600 to-indigo-600",
      icon: "🧠",
      image: "https://images.unsplash.com/photo-1609557927087-f9cf8e88de18?w=800&q=80",
      links: {},
      features: [
        "SMS-first interface — manage family life entirely via text, no app needed",
        "Claude AI chatbot for intelligent family calendar & task planning",
        "Automated calendar scheduling with conflict detection & resolution",
        "Twilio-powered SMS reminders, follow-ups & bidirectional chat",
        "Stripe subscription billing with family plan tiers",
        "Multi-member family sync — each member gets personalized SMS updates",
        "Proactive AI suggestions for meal planning, chores & appointments",
        "US-market focused with timezone-aware smart notification engine"
      ]
    },
    {
      id: 8,
      title: "Arogyam Call Agent",
      subtitle: "AI Voice Calling System for Elder Care",
      description: "Automated AI voice agent that calls elders & patients at medication time using Exotel + Sarvam AI, integrated with the Arogyam GridTech platform.",
      longDescription: "Arogyam Call Agent is an intelligent voice automation system built to solve medication non-adherence in elder care. When a patient's medication time is reached, the system automatically triggers an outbound voice call via Exotel's telephony API. Sarvam AI powers the voice interaction — speaking in natural language (including regional Indian languages) to confirm medication intake, answer basic health queries, and escalate to caregivers if no response is received. Fully integrated with the Arogyam GridTech SaaS platform, it reads scheduled medication data in real-time and logs call outcomes back to the patient record. Containerized with Docker and deployed on AWS EC2 for high availability.",
      tech: ["Python", "Flask", "Exotel", "Sarvam AI", "Docker", "AWS EC2", "REST APIs", "PostgreSQL"],
      gradient: "from-green-500 via-emerald-600 to-teal-700",
      icon: "📞",
      image: "https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=800&q=80",
      links: {},
      features: [
        "Automated outbound voice calls triggered on medication schedule",
        "Sarvam AI voice agent with natural language & regional language support",
        "Exotel telephony integration for reliable call delivery across India",
        "Real-time sync with Arogyam GridTech patient & medication data",
        "Caregiver escalation flow if patient is unreachable or unresponsive",
        "Call outcome logging (answered, missed, confirmed) to patient records",
        "Containerized Flask service deployed on AWS EC2 with Docker",
        "High-availability architecture with retry logic & call scheduling queue"
      ]
    }
  ];

  return (
    <div id='projects' className={`${embedded ? 'py-16' : 'min-h-screen'} relative overflow-hidden`}>
      {/* Static ambient background — no scroll listeners */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 right-10 w-72 h-72 bg-purple-500/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-20 left-10 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
      </div>

      <motion.div
        className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 ${embedded ? 'py-4' : 'pt-28 pb-16'}`}
      >
        {/* Header Section */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] }}
          className="text-center mb-16"
        >
          <div className="inline-block mb-4">
            <Rocket className="w-12 h-12 text-[#0a3d2e]" />
          </div>
          <h1 className="text-2xl md:text-3xl pb-5 font-medium bg-gradient-to-r from-[#0a3d2e] via-emerald-800 to-[#145a43] bg-clip-text text-transparent mb-4">
            Featured Projects
          </h1>
          <p className="text-[#3d5a50] text-lg font-medium max-w-2xl mx-auto">
            Crafting innovative solutions that make a difference
          </p>
          {embedded && (
            <Link
              to="/projects"
              className="inline-flex items-center gap-1.5 mt-4 px-4 py-1.5 rounded-full bg-[#0a3d2e] text-[#F8E7C9] text-xs font-medium hover:bg-[#06261d] transition-colors"
            >
              <span>Open Full Case Studies & Architecture</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </motion.div>

        {/* Project view switch */}
        <div className="flex justify-center -mt-8 mb-8">
          <div className="project-view-switch" role="group" aria-label="Project view">
            <button type="button" aria-pressed={view === 'rounded'} onClick={() => setView('rounded')}><LayoutGrid size={16} strokeWidth={1.7}/> Rounded view</button>
            <button type="button" aria-pressed={view === 'svg'} onClick={() => setView('svg')}><PanelsTopLeft size={16} strokeWidth={1.7}/> SVG view</button>
          </div>
        </div>
        {view === 'rounded' ? (
          <>
            <AnimatedGrid projects={projects} offset={offset} onCardClick={setSelectedProject}/>
            <div className="project-rounded-mobile">
              {projects.map(project => <button type="button" key={project.id} onClick={() => setSelectedProject(project)} aria-label={'View details for ' + project.title} className="group text-left w-full h-[370px] focus-visible:outline-2 focus-visible:outline-[#0a3d2e] rounded-2xl"><ProjectCard project={project}/></button>)}
            </div>
          </>
        ) : <SvgGrid projects={projects} onCardClick={setSelectedProject}/>}


        {/* Co-Founder Section */}
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="relative"
        >
          <div className="absolute inset-0 bg-gradient-to-r from-emerald-600/10 via-[#0a3d2e]/10 to-teal-600/10 rounded-3xl blur-2xl" />
          <div className="relative bg-[#F8E7C9]/90 backdrop-blur-xl rounded-3xl p-8 md:p-12 border border-[#0a3d2e]/20 shadow-md">
            <div className="flex flex-col md:flex-row items-center gap-8">
              <motion.div
                whileHover={{ scale: 1.02 }}
                transition={{ type: "spring", stiffness: 300 }}
                className="flex-shrink-0"
              >
                <div className="relative flex items-center justify-center">
                  {/* Glowing outer gradient */}
                  <div className="absolute inset-0 bg-gradient-to-r from-emerald-600 to-[#0a3d2e] rounded-full blur-2xl opacity-30 animate-pulse" />

                  {/* Circular gradient border */}
                  <div className="relative h-[250px] w-[250px]">
                    {/* Masked logo */}
                    <div
                      className="h-full w-full bg-center bg-cover transition-transform duration-700 hover:scale-105"
                      style={{
                        WebkitMaskImage: `url(${maskImage})`,
                        maskImage: `url(${maskImage})`,
                        WebkitMaskRepeat: 'no-repeat',
                        maskRepeat: 'no-repeat',
                        backgroundColor: '#000000',
                        WebkitMaskSize: 'contain',
                        maskSize: 'contain',
                        WebkitMaskPosition: 'center',
                        maskPosition: 'center',
                        backgroundImage: `url(${castackLogo})`,
                        backgroundPosition: 'center',
                        backgroundRepeat: 'no-repeat',
                        backgroundSize: '60%',
                      }}
                    />
                  </div>
                </div>

              </motion.div>

              <div className="flex-1 text-center md:text-left">
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.2 }}
                >
                  <h2 className="text-3xl md:text-4xl font-medium text-[#0a3d2e] mb-3">
                    Building the Future at Castack
                  </h2>
                  <p className="text-[#2a453c] text-lg mb-6 leading-relaxed">
                    As a part of Castack.in, I'm passionate about creating innovative solutions
                    that empower businesses and individuals to achieve their goals.
                  </p>
                  <motion.a
                    href="https://castack.in"
                    target="_blank"
                    rel="noopener noreferrer"
                    whileHover={{ scale: 1.05, x: 5 }}
                    whileTap={{ scale: 0.95 }}
                    className="inline-flex items-center gap-2 bg-[#0a3d2e] text-[#F8E7C9] px-6 py-3 rounded-xl font-medium shadow-md hover:shadow-lg transition-all"
                  >
                    <Globe className="w-5 h-5" />
                    Visit Castack.in
                    <ArrowRight className="w-5 h-5" />
                  </motion.a>
                </motion.div>
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>

      {/* Project Detail Modal */}
      <ProjectModal
        project={selectedProject}
        view={view}
        onClose={() => setSelectedProject(null)}
      />
      {/* <Roadmap /> */}
    </div>
  );
};

/* ─── Clockwise carousel grid ─────────────────────────────── */
// Border cells in clockwise order (inside a 3×3 grid indexed 0-8)
const CW = [0, 1, 2, 5, 8, 7, 6, 3];
const GAP = 20;

const AnimatedGrid = ({ projects, offset, onCardClick }) => {
  const containerRef = useRef(null);
  const [cellW, setCellW] = useState(0);
  const CELL_H = 370;

  useEffect(() => {
    const update = () => {
      if (!containerRef.current) return;
      setCellW(Math.floor((containerRef.current.offsetWidth - GAP * 2) / 3));
    };
    update();
    const ro = new ResizeObserver(update);
    if (containerRef.current) ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  const pos = (gridIdx) => ({
    x: (gridIdx % 3) * (cellW + GAP),
    y: Math.floor(gridIdx / 3) * (CELL_H + GAP),
  });

  const containerH = CELL_H * 3 + GAP * 2;

  return (
    <div ref={containerRef} className="project-rounded-desktop relative w-full mb-20" style={{ height: containerH }}>
      {/* 8 animated cards */}
      {cellW > 0 && projects.map((project, i) => {
        const gridIdx = CW[(i + offset) % 8];
        const { x, y } = pos(gridIdx);
        return (
          <motion.button
            type="button"
            aria-label={'View details for ' + project.title}
            key={project.id}
            animate={{ x, y }}
            initial={false}
            transition={{ type: 'spring', stiffness: 220, damping: 30, mass: 0.8 }}
            className="absolute group cursor-pointer text-left rounded-2xl focus-visible:outline-2 focus-visible:outline-[#0a3d2e]"
            style={{ width: cellW, height: CELL_H, willChange: 'transform' }}
            whileHover={{ scale: 1.02, zIndex: 10 }}
            onClick={() => onCardClick(project)}
          >
            <ProjectCard project={project} />
          </motion.button>
        );
      })}

      {/* Center cell — decorative */}
      {cellW > 0 && (
        <div
          className="absolute flex items-center justify-center rounded-2xl border border-dashed border-[#0a3d2e]/30 bg-[#0a3d2e]/[0.05]"
          style={{ left: cellW + GAP, top: CELL_H + GAP, width: cellW, height: CELL_H }}
        >
          <div className="text-center px-4">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
              className="w-14 h-14 mx-auto mb-4 rounded-full border border-[#0a3d2e]/30 flex items-center justify-center"
            >
              <Sparkles className="w-5 h-5 text-[#0a3d2e]" />
            </motion.div>
            <div className="text-4xl font-medium text-[#0a3d2e] mb-1">8+</div>
            <div className="text-xs text-[#3d5a50] tracking-widest uppercase font-semibold">Projects</div>
          </div>
        </div>
      )}
    </div>
  );
};

/* ─── Project card (pure display) ───────────────────────────── */
const ProjectCard = ({ project }) => (
  <div className="relative h-full">
    {/* Glow */}
    <div className={`absolute inset-0 bg-gradient-to-r ${project.gradient} rounded-2xl blur-xl opacity-0 group-hover:opacity-20 transition-opacity duration-300 pointer-events-none`} />
    {/* Border */}
    <div className={`relative bg-gradient-to-br ${project.gradient} p-0.5 rounded-2xl h-full shadow-sm`}>
      <div className="bg-[#F8E7C9] rounded-2xl overflow-hidden h-full flex flex-col border border-[#0a3d2e]/10">
        {/* Image */}
        <div className="relative h-40 overflow-hidden flex-shrink-0">
          <img
            src={project.image}
            alt={project.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#F8E7C9] via-transparent to-transparent" />
          <div className="absolute top-3 right-3 text-3xl select-none">{project.icon}</div>
        </div>
        {/* Content */}
        <div className="p-4 flex-1 flex flex-col">
          <h3 className="text-base font-medium text-[#0a3d2e] mb-0.5 group-hover:text-emerald-700 transition-all duration-300 truncate">
            {project.title}
          </h3>
          <p className="text-[11px] text-emerald-800 font-semibold mb-2 truncate">{project.subtitle}</p>
          <p className="text-[#2a453c] text-xs mb-3 flex-1 line-clamp-3 leading-relaxed">{project.description}</p>
          {/* Tech badges */}
          <div className="flex flex-wrap gap-1.5 mb-3">
            {project.tech.slice(0, 3).map((tech, i) => (
              <span key={i} className="text-[10px] bg-[#0a3d2e]/10 text-[#0a3d2e] px-2 py-0.5 rounded-full border border-[#0a3d2e]/20 font-medium">{tech}</span>
            ))}
            {project.tech.length > 3 && (
              <span className="text-[10px] bg-[#0a3d2e]/5 text-[#3d5a50] px-2 py-0.5 rounded-full border border-[#0a3d2e]/15">+{project.tech.length - 3}</span>
            )}
          </div>
          {/* CTA */}
          <div className="flex items-center gap-1.5 text-[#0a3d2e] text-xs font-medium group-hover:gap-2.5 transition-all duration-200">
            <span>View Details</span>
            <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform duration-200" />
          </div>
        </div>
      </div>
    </div>
  </div>
);

const SvgGrid = ({ projects, onCardClick }) => (
  <div className="project-svg-grid" aria-label="Illustrated project gallery">
    {projects.map(project => (
      <button key={project.id} type="button" className="project-svg-card" aria-label={'View details for ' + project.title} onClick={() => onCardClick(project)}>
        <ProjectVisual project={project} />
        <div className="project-svg-details">
          <h3 className="project-svg-heading">{project.title}</h3>
          <p className="project-svg-subtitle">{project.subtitle}</p>
          <p className="project-svg-description">{project.description}</p>
          <div className="project-svg-stack">{project.tech.slice(0, 4).map(tech => <span key={tech}>{tech}</span>)}{project.tech.length > 4 && <span>+{project.tech.length - 4}</span>}</div>
          <span className="project-svg-cta">View Details <ArrowRight size={14}/></span>
        </div>
      </button>
    ))}
  </div>
);

const ProjectModal = ({ project, view, onClose }) => {
  const dialogRef = useRef(null);
  // Preserve the user's previous focus and body scrolling state.
  useEffect(() => {
    if (!project) return;
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusable = () => [...(dialogRef.current?.querySelectorAll('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])') || [])];
    focusable()[0]?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab') {
        const targets = focusable();
        const first = targets[0];
        const last = targets[targets.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKey);
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, [project, onClose]);

  if (!project) return null;

  return createPortal(
    <AnimatePresence>
      <motion.div
        key="modal-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="fixed inset-0 bg-[#0a3d2e]/60 backdrop-blur-sm flex items-center justify-center p-4"
        style={{ zIndex: 9999 }}
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.92, opacity: 0, y: 30 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.92, opacity: 0, y: 30 }}
          transition={{ type: 'spring', damping: 28, stiffness: 300 }}
          className="bg-[#F8E7C9] rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto relative border border-[#0a3d2e]/20 shadow-2xl"
          style={{ zIndex: 10000 }}
          onClick={(e) => e.stopPropagation()}
          ref={dialogRef} role="dialog"
          aria-modal="true"
          aria-labelledby="project-detail-heading"
        >
          {/* Close Button */}
          <button
            onClick={onClose}
            type="button"
            aria-label="Close project details"
            className="absolute top-4 right-4 z-10 bg-[#0a3d2e] hover:bg-[#06261d] text-[#F8E7C9] p-2 rounded-full transition-colors shadow-md"
          >
            <X className="w-6 h-6" />
          </button>

          {/* Use the selected preview style in the existing details modal. */}
          {view === 'svg' ? <div className="project-svg-modal"><ProjectVisual project={project}/><div className="px-8 pt-6"><h2 id="project-detail-heading" className="text-3xl font-medium text-[#0a3d2e]">{project.title}</h2><p className="text-emerald-800 font-medium mt-1">{project.subtitle}</p></div></div> : <div className="relative h-64 md:h-80 overflow-hidden rounded-t-3xl">
            <img
              src={project.image}
              alt={project.title}
              className="w-full h-full object-cover"
            />
            <div className={`absolute inset-0 bg-gradient-to-t from-[#F8E7C9] via-[#F8E7C9]/60 to-transparent`} />

            <div className="absolute bottom-6 left-6 right-6">
              <div className="flex items-center gap-4 mb-3">
                <motion.div
                  // animate={{ rotate: [0, 360] }}
                  animate={{
                    rotate: [0, 5, 0, -5, 0],
                    scale: [1, 1.1, 1]
                  }}
                  transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                  className="text-6xl"
                >
                  {project.icon}
                </motion.div>
                <div>
                  <h2 id="project-detail-heading" className="text-4xl font-medium text-[#0a3d2e] mb-1">{project.title}</h2>
                  <p className="text-emerald-800 font-semibold">{project.subtitle}</p>
                </div>
              </div>
            </div>
          </div>}

          {/* Content */}
          <div className="p-8">
            <p className="text-[#2a453c] text-lg mb-6 leading-relaxed">
              {project.longDescription}
            </p>

            {/* Tech Stack */}
            <div className="mb-8">
              <h3 className="text-xl font-medium text-[#0a3d2e] mb-4 flex items-center gap-2">
                <Code2 className="w-5 h-5 text-[#0a3d2e]" />
                Tech Stack
              </h3>
              <div className="flex flex-wrap gap-3">
                {project.tech.map((tech, i) => (
                  <motion.span
                    key={i}
                    initial={{ opacity: 0, scale: 0 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.05 }}
                    className={`bg-gradient-to-r ${project.gradient} text-white px-4 py-2 rounded-lg font-semibold text-sm shadow-md`}
                  >
                    {tech}
                  </motion.span>
                ))}
              </div>
            </div>

            {/* Features */}
            <div>
              <h3 className="text-xl font-medium text-[#0a3d2e] mb-4 flex items-center gap-2">
                <Layers className="w-5 h-5 text-[#0a3d2e]" />
                Key Features
              </h3>
              <div className="grid md:grid-cols-2 gap-4">
                {project.features.map((feature, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className="flex items-start gap-3 bg-[#0a3d2e]/10 p-4 rounded-lg border border-[#0a3d2e]/20"
                  >
                    <div className="w-2 h-2 rounded-full bg-[#0a3d2e] mt-1.5 flex-shrink-0" />
                    <span className="text-[#132a22] font-medium">{feature}</span>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>,
    document.body
  );
};

export default Projects;