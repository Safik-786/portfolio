import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Download, Sparkles, Briefcase, Code2, Globe, Mail, MapPin, Monitor, Paintbrush, Laptop, Layout, ArrowUpRight } from 'lucide-react';
import { FaReact, FaNodeJs, FaPython, FaDocker } from 'react-icons/fa';
import { SiMongodb, SiTypescript, SiNextdotjs, SiTailwindcss } from 'react-icons/si';
import safikImage from '../assets/safik_portrait.webp';

const serviceCards = [
  {
    title: "GRAPHIC DESIGN",
    subtitle: "Brand identity, vector graphics, logos and visual art that capture imagination.",
    icon: <Paintbrush className="w-10 h-10" />,
    accentColor: "border-[#d97706]", // warm amber/orange
    textColor: "text-[#d97706]",
    tag: "UI/UX & Branding"
  },
  {
    title: "WEB DESIGN",
    subtitle: "Modern, high-converting responsive interfaces tailored for optimal user experience.",
    icon: <Monitor className="w-10 h-10" />,
    accentColor: "border-[#0d9488]", // teal/cyan
    textColor: "text-[#0d9488]",
    tag: "Design Systems"
  },
  {
    title: "SOFTWARE",
    subtitle: "Scalable backend APIs, microservices, databases, and clean modular architectures.",
    icon: <Laptop className="w-10 h-10" />,
    accentColor: "border-[#0a3d2e]", // premium dark green / royal
    textColor: "text-[#0a3d2e]",
    tag: "Engineering"
  },
  {
    title: "APPLICATION",
    subtitle: "Dynamic full-stack web applications, SaaS dashboards, and AI-powered platforms.",
    icon: <Layout className="w-10 h-10" />,
    accentColor: "border-[#eab308]", // gold/yellow
    textColor: "text-[#ca8a04]",
    tag: "Production"
  }
];

const latestRoles = [
  {
    role: "Junior Web Developer",
    company: "StackDot Inc.",
    period: "Feb 2025 - Present",
    type: "Full-Time",
    icon: "💼",
    iconBg: "bg-emerald-500/10 text-emerald-700 border-emerald-500/20",
    description: "Developing scalable React & Node.js web platforms, client dashboards, and responsive frontends."
  },
  {
    role: "Full-Stack Intern",
    company: "Edunet Foundation",
    period: "Dec 2023 - Feb 2024",
    type: "Internship",
    icon: "🚀",
    iconBg: "bg-teal-500/10 text-teal-700 border-teal-500/20",
    description: "Built end-to-end full-stack web applications following agile methodologies and best practices."
  }
];

const mainStack = [
  { name: "React", icon: <FaReact className="w-5 h-5 text-sky-600" /> },
  { name: "Next.js", icon: <SiNextdotjs className="w-5 h-5 text-gray-900" /> },
  { name: "Node.js", icon: <FaNodeJs className="w-5 h-5 text-emerald-600" /> },
  { name: "TypeScript", icon: <SiTypescript className="w-5 h-5 text-blue-600" /> },
  { name: "MongoDB", icon: <SiMongodb className="w-5 h-5 text-green-700" /> },
  { name: "Python", icon: <FaPython className="w-5 h-5 text-amber-600" /> },
  { name: "Tailwind", icon: <SiTailwindcss className="w-5 h-5 text-cyan-600" /> },
  { name: "Docker", icon: <FaDocker className="w-5 h-5 text-blue-500" /> },
];

export default function About({ embedded = false }) {
  const handleDownloadCV = () => {
    const link = document.createElement("a");
    link.href = "/resume.pdf";
    link.download = "MD_Safik_CV.pdf";
    link.click();
  };

  return (
    <section id="about" className={`${embedded ? 'py-16' : 'pt-28 pb-20'} px-4 sm:px-6 lg:px-8 relative overflow-hidden`}>
      <div className="max-w-6xl mx-auto">

        {/* Section Heading Label */}
        <div className="text-center mb-12 flex flex-col items-center gap-3">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#0a3d2e]/10 border border-[#0a3d2e]/25 text-[#0a3d2e] text-xs font-medium uppercase tracking-widest shadow-xs">
            <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
            Discover My Story
          </div>
          {embedded && (
            <Link
              to="/about"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0a3d2e] hover:text-emerald-800 underline underline-offset-4"
            >
              <span>Open Detailed About Dossier</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>

        {/* 2-Column Bento Grid Exactly Like Reference */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">

          {/* ────── Left Profile Card (Col 5) ────── */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-5 rounded-3xl bg-[#F8E7C9]/95 border-2 border-[#0a3d2e]/15 p-8 flex flex-col items-center justify-between text-center shadow-[0_15px_35px_rgba(10,61,46,0.06)] relative overflow-hidden"
          >
            {/* Top Badge: Open to Work */}
            <div className="w-full flex justify-between items-center mb-6">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-800 text-xs font-medium">
                <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
                Open to work
              </span>
              <span className="text-xs text-[#3d5a50] font-semibold flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#0a3d2e]" />
                India
              </span>
            </div>

            {/* Blob Image Frame Container — Organic Blob Behind + Pop-out Transparent Cutout */}
            <div className="relative w-[280px] h-[300px] sm:w-[320px] sm:h-[340px] my-1 flex items-center justify-center">
              <svg
                viewBox="0 0 340 360"
                className="w-full h-full overflow-visible drop-shadow-[0_12px_28px_rgba(10,61,46,0.12)]"
                aria-label="MD Safik portrait"
              >
                <defs>
                  {/* Soft Sage/Dark-Green Theme Gradient for the Organic Blob */}
                  <linearGradient id="aboutBlobGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#145a43" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#0a3d2e" stopOpacity="0.34" />
                  </linearGradient>

                  {/* ClipPath: Top half unclipped (head pops out above blob), bottom half clipped to blob contour */}
                  <clipPath id="portraitPopoutClip">
                    <rect x="0" y="-20" width="340" height="225" />
                    <path d="M 185 82 C 254 84, 308 140, 304 212 C 300 284, 240 336, 166 336 C 90 336, 34 278, 36 204 C 38 130, 116 80, 185 82 Z" />
                  </clipPath>
                </defs>

                {/* Subtle Offset Outer Organic Accent Shape */}
                <path
                  d="M 188 76 C 260 80, 314 138, 310 212 C 306 286, 244 340, 168 340 C 88 340, 28 280, 30 202 C 32 124, 114 72, 188 76 Z"
                  fill="#0a3d2e"
                  fillOpacity="0.07"
                />

                {/* Primary Solid Organic Blob Behind Cutout */}
                <path
                  d="M 185 82 C 254 84, 308 140, 304 212 C 300 284, 240 336, 166 336 C 90 336, 34 278, 36 204 C 38 130, 116 80, 185 82 Z"
                  fill="url(#aboutBlobGrad)"
                />

                {/* Transparent PNG Cutout Placed IN FRONT of Blob */}
                <image
                  href={safikImage}
                  x="28"
                  y="18"
                  width="284"
                  height="357"
                  preserveAspectRatio="xMidYMin slice"
                  clipPath="url(#portraitPopoutClip)"
                />
              </svg>
            </div>

            {/* User Identity Details */}
            <div className="mt-6 space-y-1">
              <h3 className="text-2xl font-medium text-[#132a22] tracking-tight">
                MD Safik
              </h3>
              <p className="text-sm font-semibold text-[#0a3d2e]">
                Full Stack Developer & SDE
              </p>
              <div className="flex items-center justify-center gap-1.5 text-xs text-[#3d5a50] pt-1">
                <Mail className="w-3.5 h-3.5 text-[#0a3d2e]" />
                <a href="mailto:ytsafik2@gmail.com" className="hover:underline">
                  ytsafik2@gmail.com
                </a>
              </div>
            </div>

            {/* Download CV Button - Exactly like reference pill button */}
            <div className="w-full pt-8">
              <button
                onClick={handleDownloadCV}
                className="w-full py-3.5 px-6 rounded-2xl bg-[#0a3d2e] hover:bg-[#06261d] text-[#F8E7C9] text-sm font-medium uppercase tracking-wider flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all duration-300 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download CV</span>
              </button>
            </div>
          </motion.div>

          {/* ────── Right Column: 2 Stacked Cards (Col 7) ────── */}
          <div className="lg:col-span-7 flex flex-col gap-6">

            {/* Top Right Card: About Story & Rotating Stamp */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.15 }}
              className="rounded-3xl bg-[#F8E7C9]/95 border-2 border-[#0a3d2e]/15 p-8 shadow-[0_15px_35px_rgba(10,61,46,0.06)] relative overflow-hidden"
            >
              {/* Circular Rotating "BASED IN INDIA • DEVELOPER •" Stamp (Top Right) */}
              <div className="absolute top-6 right-6 hidden sm:block pointer-events-none">
                <div className="relative w-24 h-24 flex items-center justify-center">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 16, repeat: Infinity, ease: "linear" }}
                    className="w-full h-full"
                  >
                    <svg viewBox="0 0 100 100" className="w-full h-full fill-[#0a3d2e]/70">
                      <path
                        id="stampPath"
                        d="M 50, 50 m -36, 0 a 36,36 0 1,1 72,0 a 36,36 0 1,1 -72,0"
                        fill="none"
                      />
                      <text className="text-[10px] uppercase font-medium tracking-[0.2em]">
                        <textPath href="#stampPath">
                          • FULL STACK • BASED IN INDIA •
                        </textPath>
                      </text>
                    </svg>
                  </motion.div>
                  <Globe className="w-5 h-5 text-[#0a3d2e] absolute inset-auto" />
                </div>
              </div>

              {/* Title & Open to Work Tag */}
              <div className="mb-4">
                <h2 className="text-3xl sm:text-4xl font-medium text-[#132a22] tracking-tight">
                  About Me
                </h2>
                <div className="flex items-center gap-2 mt-1 text-emerald-800 text-xs font-medium">
                  <span className="w-2 h-2 rounded-full bg-emerald-600 inline-block" />
                  Available for new opportunities & collaborations
                </div>
              </div>

              {/* Bio Paragraphs */}
              <div className="space-y-4 text-[#2a453c] text-sm sm:text-base leading-relaxed pr-0 sm:pr-20">
                <p>
                  Full Stack Developer with a passion for designing scalable architectures and crafting user-centric digital products that are functional, robust, and visually compelling.
                </p>
                <p>
                  Specialized in modern JavaScript/TypeScript ecosystems (React, Next.js, Node.js) and cloud-ready backends. When I’m not shipping clean code, you’ll find me exploring GenAI automations, diving into system design, or collaborating on innovative open-source ideas.
                </p>
              </div>

              {/* Quick Key Metrics */}
              <div className="grid grid-cols-3 gap-3 pt-6 mt-6 border-t border-[#0a3d2e]/15 text-center">
                <div className="p-3 rounded-2xl bg-[#0a3d2e]/5 border border-[#0a3d2e]/15">
                  <div className="text-2xl font-medium text-[#0a3d2e]">2+</div>
                  <div className="text-[11px] font-semibold text-[#3d5a50]">Years Exp.</div>
                </div>
                <div className="p-3 rounded-2xl bg-[#0a3d2e]/5 border border-[#0a3d2e]/15">
                  <div className="text-2xl font-medium text-[#0a3d2e]">8+</div>
                  <div className="text-[11px] font-semibold text-[#3d5a50]">Projects Built</div>
                </div>
                <div className="p-3 rounded-2xl bg-[#0a3d2e]/5 border border-[#0a3d2e]/15">
                  <div className="text-2xl font-medium text-[#0a3d2e]">100%</div>
                  <div className="text-[11px] font-semibold text-[#3d5a50]">Client Dedication</div>
                </div>
              </div>
            </motion.div>

            {/* Bottom Right Card: Latest Roles & Main Apps / Stack */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.25 }}
              className="rounded-3xl bg-[#F8E7C9]/95 border-2 border-[#0a3d2e]/15 p-8 shadow-[0_15px_35px_rgba(10,61,46,0.06)] space-y-6"
            >
              {/* Latest Roles Sub-section */}
              <div>
                <h4 className="text-xs font-medium uppercase tracking-wider text-[#0a3d2e] mb-4 flex items-center gap-2">
                  <Briefcase className="w-4 h-4" />
                  Latest Roles
                </h4>

                <div className="space-y-3">
                  {latestRoles.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-2xl bg-white/60 border border-[#0a3d2e]/15 flex items-start gap-3.5 hover:bg-white/80 transition-colors"
                    >
                      <div className="w-10 h-10 rounded-xl bg-[#0a3d2e] flex items-center justify-center text-lg shadow-xs flex-shrink-0">
                        <span>{item.icon}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <h5 className="text-sm font-medium text-[#132a22] truncate">
                            {item.role}
                          </h5>
                          <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-[#0a3d2e]/10 text-[#0a3d2e] border border-[#0a3d2e]/20">
                            {item.period}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-[#0a3d2e]">
                          {item.company}
                        </p>
                        <p className="text-xs text-[#3d5a50] mt-1 line-clamp-1">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Main Apps / Tech Stack Sub-section */}
              <div className="pt-4 border-t border-[#0a3d2e]/15">
                <h4 className="text-xs font-medium uppercase tracking-wider text-[#0a3d2e] mb-3 flex items-center gap-2">
                  <Code2 className="w-4 h-4" />
                  Main Technologies & Tools
                </h4>

                <div className="grid grid-cols-4 sm:grid-cols-8 gap-2.5">
                  {mainStack.map((tech, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-2xl bg-white/70 border border-[#0a3d2e]/15 flex flex-col items-center justify-center gap-1.5 hover:scale-105 hover:bg-white transition-all shadow-xs group"
                      title={tech.name}
                    >
                      <div className="transition-transform group-hover:scale-110">
                        {tech.icon}
                      </div>
                      <span className="text-[10px] font-medium text-[#132a22] truncate">
                        {tech.name}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>

          </div>
        </div>

        {/* ────── 4 Cards In One Row (Matching Reference) ────── */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="mt-14"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {serviceCards.map((card, idx) => (
              <motion.div
                key={idx}
                whileHover={{ y: -6 }}
                transition={{ duration: 0.25 }}
                className={`group relative rounded-2xl bg-[#F8E7C9]/95 border-2 border-[#0a3d2e]/15 p-7 flex flex-col justify-between shadow-[0_10px_25px_rgba(10,61,46,0.06)] hover:shadow-xl transition-all duration-300 overflow-hidden border-b-4 ${card.accentColor}`}
              >
                {/* Top: Icon in colored line art style */}
                <div>
                  <div className={`${card.textColor} mb-6 transition-transform duration-300 group-hover:scale-110`}>
                    {card.icon}
                  </div>

                  {/* Title in bold uppercase */}
                  <h3 className="text-xl font-medium text-[#132a22] tracking-tight leading-snug mb-2 uppercase">
                    {card.title}
                  </h3>

                  <p className="text-xs text-[#3d5a50] leading-relaxed mb-6 font-medium">
                    {card.subtitle}
                  </p>
                </div>

                {/* Bottom: "MORE" link with underline & arrow exactly like reference */}
                <div className="pt-4 border-t border-[#0a3d2e]/10 flex items-center justify-between">
                  <Link
                    to="/projects"
                    className="inline-flex items-center gap-1 text-xs font-medium tracking-widest uppercase text-[#132a22] group-hover:text-[#0a3d2e] transition-colors relative"
                  >
                    <span className="underline underline-offset-4 decoration-2 decoration-current">MORE</span>
                    <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                  </Link>

                  <span className="text-[10px] font-medium text-[#0a3d2e]/60 uppercase tracking-wider">
                    {card.tag}
                  </span>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>

      </div>
    </section>
  );
}
