import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  Code2,
  Cpu,
  Download,
  GraduationCap,
  Layers,
  Layout,
  Mail,
  MapPin,
  Monitor,
  Paintbrush,
  Quote,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import safikImage from '../assets/safik_portrait.webp';
import studioArt from '../assets/about-studio-art.webp';

const philosophyTabs = [
  {
    id: 'story',
    label: '01 · My Story',
    icon: Sparkles,
    heading: 'From curious problem-solver to full-stack product architect',
    paragraphs: [
      'My journey began in Bhubaneswar with a deep curiosity for how software turns complex human workflows into effortless digital experiences. Through my B.Tech in Computer Science & Engineering (2020–2024), I paired computer science fundamentals with relentless hands-on building.',
      'Across internships at Edunet Foundation and StackDot — including a unique stint in Technical Sales — I learned not just how to write clean code, but why products succeed: clear user empathy, fast iteration, and reliable infrastructure.',
    ],
    proofLabel: 'Turning Point',
    proofText: 'Leading a 3-intern squad at Arogyam GridTech while shipping full-stack SaaS products at StackDot.',
  },
  {
    id: 'engineering',
    label: '02 · Engineering',
    icon: Code2,
    heading: 'Clean three-layered architecture with measurable performance',
    paragraphs: [
      'I build with maintainability and speed in mind from day one. Whether architecting a Next.js + TanStack Query frontend or a Node.js / NestJS / Python Flask backend, I enforce strict separation of concerns, predictable state management, and resilient error handling.',
      'Performance and security are never afterthoughts: from Redis caching (+35% API speed in Monoscrum) and offline-first Dexie sync (DDocs) to RBAC/FBAC access guards (-60% risk in Arogyam GridTech) and Docker CI/CD pipelines (-70% manual deploys in Willow Sports).',
    ],
    proofLabel: 'Engineering Principle',
    proofText: 'Every architectural choice should show up in real user metrics: latency, reliability, or conversion.',
  },
  {
    id: 'leadership',
    label: '03 · Leadership',
    icon: Users,
    heading: 'Taking products from ambiguous ideas to production ownership',
    paragraphs: [
      'As Tech Lead for Arogyam GridTech, I guided a cross-functional team of 3 interns using Git branching discipline and Jira sprint workflows to ship a HIPAA-conscious elder-care SaaS platform.',
      'On Willow Sports, I owned the entire release lifecycle — Linux servers, Nginx reverse proxies, Docker containers, Stripe & Afterpay payments, Twilio SMS, and GA4/Clarity analytics.',
    ],
    proofLabel: 'Ownership Mindset',
    proofText: 'Design it cleanly, review it thoroughly, ship it safely, and monitor it in production.',
  },
  {
    id: 'ai',
    label: '04 · AI Craft',
    icon: Cpu,
    heading: 'Practical AI integrated seamlessly into everyday products',
    paragraphs: [
      'Rather than bolting on generic chatboxes, I build AI where it removes real friction: an SMS-native family planner powered by Claude AI & Twilio (Mental Load), and a multilingual voice medication caller powered by Sarvam AI & Exotel (Arogyam Call Agent).',
      'I also integrate LangChain pipelines and local transformer embeddings (@xenova/transformers) for document intelligence (DDocs) and automated support triage (QuickDesk).',
    ],
    proofLabel: 'AI Focus',
    proofText: 'Zero-friction interfaces — whether rich web editors, SMS threads, or automated phone calls.',
  },
];

const educationTimeline = [
  {
    code: 'EDU-01',
    period: '2020 – 2024',
    degree: 'B.Tech in Computer Science & Engineering',
    focus: 'DSA · DBMS · OS · Full-Stack Web & System Design',
    highlight: 'Built multiple production apps & completed industry internships alongside coursework.',
  },
  {
    code: 'EDU-02',
    period: '2018 – 2020',
    degree: '+2 Intermediate (Computer Science)',
    focus: 'Programming Foundations · Mathematics · Logic',
    highlight: 'Discovered software engineering and built early programming problem-solving depth.',
  },
  {
    code: 'EDU-03',
    period: '2010 – 2018',
    degree: 'Secondary Schooling',
    focus: 'Science · Mathematics · Analytical Foundations',
    highlight: 'Academic foundation that sparked long-term curiosity for engineering.',
  },
];

const serviceCapabilities = [
  {
    num: '01',
    title: 'Graphic & Brand UI',
    tag: 'Visual Craft',
    icon: Paintbrush,
    desc: 'Cohesive visual identities, editorial layouts, and high-trust product interfaces.',
    deliverables: ['Brand & Visual Systems', 'Marketing Hero Concepts', 'Interactive Prototypes'],
  },
  {
    num: '02',
    title: 'Web Design Systems',
    tag: 'Frontend Architecture',
    icon: Monitor,
    desc: 'Accessible, responsive design systems built in React, Next.js, TypeScript & Tailwind.',
    deliverables: ['Component Libraries', 'Motion & Micro-interactions', 'WCAG & Mobile Polish'],
  },
  {
    num: '03',
    title: 'Software & APIs',
    tag: 'Backend Engineering',
    icon: ShieldCheck,
    desc: 'Three-layered REST & WebSocket APIs, RBAC/FBAC security, Redis & Docker CI/CD.',
    deliverables: ['Node.js / NestJS / Flask', 'PostgreSQL & MongoDB', 'Docker & AWS EC2 Ops'],
  },
  {
    num: '04',
    title: 'AI & SaaS Applications',
    tag: 'Product Delivery',
    icon: Layout,
    desc: 'End-to-end SaaS platforms, LLM document assistants, SMS chatbots & voice AI callers.',
    deliverables: ['LangChain & Claude AI', 'Sarvam Voice & Twilio SMS', 'Stripe & Afterpay Billing'],
  },
];

export default function AboutPage() {
  const [activeTab, setActiveTab] = useState('story');
  const currentTab = philosophyTabs.find((t) => t.id === activeTab) || philosophyTabs[0];
  const ActiveIcon = currentTab.icon;

  const handleDownloadCV = () => {
    const link = document.createElement('a');
    link.href = '/resume.pdf';
    link.download = 'MD_Safik_CV.pdf';
    link.click();
  };

  return (
    <div className="min-h-screen pt-28 pb-24 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-14">
        {/* ── Swiss Editorial Masthead & Asymmetric 3-Column Magazine Spread ── */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="bg-[#fffdf8] border-y-2 border-[#0a3d2e] shadow-sm"
        >
          {/* Newspaper Masthead Strip */}
          <div className="px-6 py-3 border-b border-[#0a3d2e]/20 flex flex-wrap items-center justify-between gap-3 text-[11px] font-mono uppercase tracking-widest text-[#3d5a50]">
            <span>PORTFOLIO DOSSIER · EDITION 2026</span>
            <span className="inline-flex items-center gap-1.5 text-emerald-800 font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
              Open to SDE & Product Consulting
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3 h-3 text-[#0a3d2e]" />
              Bhubaneswar, India
            </span>
          </div>

          {/* 3-Column Editorial Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#0a3d2e]/20">
            {/* Column 1: Index & Credentials (3 cols) */}
            <div className="lg:col-span-3 p-6 sm:p-8 flex flex-col justify-between gap-8 bg-[#F8E7C9]/30">
              <div className="space-y-4">
                <div className="text-[11px] font-mono uppercase tracking-widest text-[#0a3d2e]">
                  Dossier Index
                </div>
                <ul className="space-y-2.5 text-xs font-medium text-[#132a22]">
                  <li className="flex justify-between border-b border-[#0a3d2e]/15 pb-1.5">
                    <span>01 / Editorial Bio</span>
                    <span className="font-mono text-[#0a3d2e]">→</span>
                  </li>
                  <li className="flex justify-between border-b border-[#0a3d2e]/15 pb-1.5">
                    <span>02 / Philosophy</span>
                    <span className="font-mono text-[#0a3d2e]">→</span>
                  </li>
                  <li className="flex justify-between border-b border-[#0a3d2e]/15 pb-1.5">
                    <span>03 / Education Ledger</span>
                    <span className="font-mono text-[#0a3d2e]">→</span>
                  </li>
                  <li className="flex justify-between pb-1">
                    <span>04 / Studio Craft</span>
                    <span className="font-mono text-[#0a3d2e]">→</span>
                  </li>
                </ul>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-4 border-t border-[#0a3d2e]/20">
                <div>
                  <div className="text-2xl font-semibold text-[#0a3d2e]">2+ Yrs</div>
                  <div className="text-[11px] text-[#3d5a50]">Experience</div>
                </div>
                <div>
                  <div className="text-2xl font-semibold text-[#0a3d2e]">8+</div>
                  <div className="text-[11px] text-[#3d5a50]">Shipped Apps</div>
                </div>
                <div>
                  <div className="text-2xl font-semibold text-[#0a3d2e]">4</div>
                  <div className="text-[11px] text-[#3d5a50]">Industry Roles</div>
                </div>
                <div>
                  <div className="text-2xl font-semibold text-[#0a3d2e]">CSE</div>
                  <div className="text-[11px] text-[#3d5a50]">B.Tech Degree</div>
                </div>
              </div>
            </div>

            {/* Column 2: Editorial Headline & Manifesto (5 cols) */}
            <div className="lg:col-span-5 p-6 sm:p-10 flex flex-col justify-between gap-6">
              <div className="space-y-5">
                <span className="inline-block px-3 py-1 bg-amber-400 text-[#132a22] text-xs font-mono font-semibold uppercase tracking-wider">
                  MD Safik · Full Stack & Product Architect
                </span>

                <h1 className="text-4xl sm:text-5xl font-medium text-[#132a22] tracking-tight leading-[1.03]">
                  Designing systems that scale & interfaces people love.
                </h1>

                <p className="text-sm sm:text-base text-[#2a453c] leading-relaxed">
                  I bridge principal-level UI/UX clarity with resilient backend engineering —
                  shipping Next.js SaaS platforms, hardened RBAC architectures, Dockerized cloud
                  deployments, and voice/SMS Generative AI products.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-[#0a3d2e]/15">
                <button
                  type="button"
                  onClick={handleDownloadCV}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0a3d2e] hover:bg-[#06261d] text-[#F8E7C9] text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download CV</span>
                </button>
                <Link
                  to="/contact"
                  className="inline-flex items-center gap-2 px-5 py-2.5 border border-[#0a3d2e] text-[#0a3d2e] hover:bg-[#0a3d2e] hover:text-[#F8E7C9] text-xs font-semibold uppercase tracking-wider transition-colors"
                >
                  <span>Start a Project</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <a
                  href="mailto:ytsafik2@gmail.com"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#3d5a50] hover:text-[#0a3d2e]"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>ytsafik2@gmail.com</span>
                </a>
              </div>
            </div>

            {/* Column 3: Framed Editorial Portrait (4 cols) */}
            <div className="lg:col-span-4 p-6 sm:p-8 flex flex-col justify-between bg-[#0a3d2e] text-[#F8E7C9]">
              <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-widest text-amber-300">
                <span>FIG. 01 · PORTRAIT</span>
                <span>SDE / LEAD</span>
              </div>

              <div className="my-5 relative mx-auto w-56 h-64 border border-white/20 bg-[#F8E7C9]/10 flex items-end justify-center overflow-hidden">
                <img
                  src={safikImage}
                  alt="MD Safik editorial portrait"
                  className="w-full h-full object-contain object-bottom"
                />
              </div>

              <div className="pt-4 border-t border-white/15 flex items-center justify-between text-xs">
                <span>Jr. Web Dev @ StackDot</span>
                <span className="text-amber-300 font-mono">Tech Lead @ Arogyam</span>
              </div>
            </div>
          </div>
        </motion.section>

        {/* ── Editorial Illustration + Philosophy Chapters ── */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Custom Generated Studio Artwork */}
          <div className="lg:col-span-5 bg-[#fffdf8] border border-[#0a3d2e]/25 p-5 flex flex-col justify-between shadow-sm">
            <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-widest text-[#3d5a50] pb-3 border-b border-[#0a3d2e]/15">
              <span>FIG. 02 · WORKSPACE CRAFT</span>
              <span>UI/UX + CODE</span>
            </div>
            <div className="my-4 overflow-hidden border border-[#0a3d2e]/15 bg-[#F8E7C9]">
              <img
                src={studioArt}
                alt="Editorial workspace showing UI wireframes and code blocks"
                className="w-full h-auto object-cover block"
              />
            </div>
            <p className="text-xs text-[#2a453c] leading-relaxed">
              Dual-discipline execution: wireframing clear product flows on the left, shipping
              clean TypeScript, APIs, and AI systems on the right.
            </p>
          </div>

          {/* Interactive Chapters */}
          <div className="lg:col-span-7 bg-[#fffdf8] border border-[#0a3d2e]/25 p-6 sm:p-8 flex flex-col justify-between space-y-6 shadow-sm">
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2 pb-4 border-b border-[#0a3d2e]/15">
                {philosophyTabs.map((tab) => {
                  const active = tab.id === activeTab;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`px-3.5 py-2 text-xs font-mono font-semibold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#0a3d2e] text-[#F8E7C9] border-[#0a3d2e]'
                          : 'bg-[#F8E7C9]/40 text-[#132a22] border-[#0a3d2e]/20 hover:bg-[#F8E7C9]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <motion.div
                key={currentTab.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className="space-y-4"
              >
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#0a3d2e]">
                  <ActiveIcon className="w-4 h-4" />
                  <span>{currentTab.label}</span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-medium text-[#132a22]">
                  {currentTab.heading}
                </h2>
                {currentTab.paragraphs.map((p, i) => (
                  <p key={i} className="text-sm sm:text-base text-[#2a453c] leading-relaxed">
                    {p}
                  </p>
                ))}
              </motion.div>
            </div>

            <div className="bg-[#0a3d2e] text-[#F8E7C9] p-5 flex items-start gap-4">
              <Quote className="w-6 h-6 text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="text-[10px] font-mono uppercase tracking-widest text-amber-300">
                  {currentTab.proofLabel}
                </div>
                <p className="text-sm font-medium text-white leading-relaxed">
                  “{currentTab.proofText}”
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ── Swiss Hairline Education Ledger ── */}
        <section className="bg-[#fffdf8] border border-[#0a3d2e]/25 shadow-sm">
          <div className="px-6 py-5 border-b border-[#0a3d2e]/20 flex flex-wrap items-center justify-between gap-3 bg-[#F8E7C9]/45">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-widest text-[#0a3d2e]">
                03 · Academic Ledger
              </span>
              <h2 className="text-2xl font-medium text-[#132a22]">Education & Foundations</h2>
            </div>
            <Link
              to="/roadmap"
              className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider font-semibold text-[#0a3d2e] hover:underline"
            >
              <span>Inspect Full Roadmap</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-[#0a3d2e]/15">
            {educationTimeline.map((edu) => (
              <div
                key={edu.code}
                className="grid grid-cols-1 md:grid-cols-12 gap-4 p-6 items-center hover:bg-[#F8E7C9]/20 transition-colors"
              >
                <div className="md:col-span-2 flex items-center gap-2 text-xs font-mono text-[#0a3d2e] font-semibold">
                  <GraduationCap className="w-4 h-4" />
                  <span>{edu.period}</span>
                </div>
                <div className="md:col-span-4 text-base font-semibold text-[#132a22]">
                  {edu.degree}
                </div>
                <div className="md:col-span-3 text-xs font-medium text-[#0a3d2e]">{edu.focus}</div>
                <div className="md:col-span-3 text-xs text-[#3d5a50] leading-relaxed">
                  {edu.highlight}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── Numbered Studio Capabilities Grid ── */}
        <section className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#0a3d2e]/20 pb-4">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-widest text-[#0a3d2e]">
                04 · Studio Capabilities
              </span>
              <h2 className="text-3xl font-medium text-[#132a22] mt-1">
                Design & Engineering Deliverables
              </h2>
            </div>
            <Link
              to="/experience#skills"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0a3d2e] text-[#F8E7C9] text-xs font-semibold uppercase tracking-wider hover:bg-[#06261d] transition-colors"
            >
              <Layers className="w-4 h-4" />
              <span>Explore Tech Radar</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 border border-[#0a3d2e]/25 bg-[#fffdf8] divide-y md:divide-y-0 md:divide-x divide-[#0a3d2e]/20">
            {serviceCapabilities.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.num} className="p-6 flex flex-col justify-between space-y-6">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs font-mono text-[#0a3d2e]">
                      <span>{item.num}</span>
                      <Icon className="w-4 h-4" />
                    </div>
                    <h3 className="text-lg font-semibold text-[#132a22]">{item.title}</h3>
                    <p className="text-xs text-[#3d5a50] leading-relaxed">{item.desc}</p>
                  </div>

                  <ul className="space-y-2 pt-4 border-t border-[#0a3d2e]/15">
                    {item.deliverables.map((del) => (
                      <li key={del} className="flex items-center gap-2 text-xs text-[#132a22] font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                        <span>{del}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
