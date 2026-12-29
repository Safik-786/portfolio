import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  Download,
  GraduationCap,
  Mail,
  MapPin,
} from 'lucide-react';
import AnimatedCursiveTitle from '../components/AnimatedCursiveTitle';
import aboutHeroCutout from '../assets/about-hero-cutout.png';

const aboutRoles = [
  'Full-Stack Builder',
  'Product Thinker',
  'AI Engineer',
];

const focusPillars = [
  {
    title: 'Full-Stack Craft',
    desc: 'Clean React, Next.js, Node.js, and Flask architectures built for clarity and speed.',
  },
  {
    title: 'Security & Reliability',
    desc: 'RBAC/FBAC access control, Redis caching, and automated Docker CI/CD deployments.',
  },
  {
    title: 'Practical AI',
    desc: 'LangChain assistants, Claude AI SMS workflows, and multilingual Sarvam AI voice agents.',
  },
];

const educationHistory = [
  {
    period: '2020 – 2024',
    degree: 'B.Tech in Computer Science & Engineering',
    focus: 'DSA, DBMS, Operating Systems & Full-Stack System Design',
  },
  {
    period: '2018 – 2020',
    degree: '+2 Intermediate (Computer Science)',
    focus: 'Programming Foundations, Mathematics & Logic',
  },
  {
    period: '2010 – 2018',
    degree: 'Secondary Schooling',
    focus: 'Science, Mathematics & Analytical Foundations',
  },
];

export default function AboutPage() {
  const handleDownloadCV = () => {
    const link = document.createElement('a');
    link.href = '/resume.pdf';
    link.download = 'MD_Safik_CV.pdf';
    link.click();
  };

  return (
    <div className="min-h-screen pt-20 pb-24 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-16">
        {/* ── Clean About Hero Banner (Minimal Cursive Left, Cutout Image Right) ── */}
        <section className="relative rounded-3xl bg-[#F8E7C9]/95 overflow-hidden px-4 sm:px-8 lg:px-12 py-6 lg:py-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Minimal Cursive Content */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.55, ease: 'easeOut' }}
              className="lg:col-span-6 space-y-5 text-left"
            >
              <AnimatedCursiveTitle
                lead="Get to know MD Safik — a"
                roles={aboutRoles}
              />

              <p className="text-sm sm:text-base text-[#3d5a50] max-w-xl leading-relaxed">
                Computer Science engineer from Bhubaneswar crafting calm, scalable web
                applications, thoughtful interfaces, and practical AI products.
              </p>

              <div className="flex flex-wrap gap-2 pt-1">
                {['Bhubaneswar, India', 'B.Tech CSE', '2+ Yrs Experience', 'Open to Work'].map(
                  (item) => (
                    <span
                      key={item}
                      className="px-3 py-1 rounded-full bg-white/70 border border-[#0a3d2e]/15 text-xs font-medium text-[#0a3d2e]"
                    >
                      {item}
                    </span>
                  )
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleDownloadCV}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#0a3d2e] hover:bg-[#06261d] text-[#F8E7C9] text-xs font-semibold uppercase tracking-wider shadow-md transition-all cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Download CV</span>
                </button>
                <Link
                  to="/contact"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-amber-400 hover:bg-amber-300 text-[#132a22] text-xs font-semibold uppercase tracking-wider shadow-sm transition-all"
                >
                  <span>Contact Me</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </motion.div>

            {/* Right Clean Transparent Cutout Image */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.15, ease: 'easeOut' }}
              className="lg:col-span-6 flex items-center justify-center"
            >
              <div className="relative w-full max-w-[580px] flex items-center justify-center">
                <div
                  className="absolute bottom-2 w-4/5 h-8 bg-[#0a3d2e]/15 rounded-full blur-xl pointer-events-none"
                  aria-hidden="true"
                />
                <img
                  src={aboutHeroCutout}
                  alt="MD Safik seated in an orange beanbag holding a code mug beside a potted plant and laptop"
                  loading="eager"
                  fetchPriority="high"
                  decoding="async"
                  className="relative z-10 w-full h-auto object-contain block select-none drop-shadow-xl"
                />
              </div>
            </motion.div>
          </div>
        </section>

        {/* ── Concise Story & Engineering Focus ── */}
        <section className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 rounded-3xl bg-[#fffdf8]/90 border border-[#0a3d2e]/15 p-7 sm:p-10 flex flex-col justify-between gap-6 shadow-sm">
            <div className="space-y-4">
              <h2 className="text-2xl sm:text-3xl font-medium text-[#132a22] tracking-tight">
                My Journey
              </h2>
              <p className="text-sm sm:text-base text-[#2a453c] leading-relaxed">
                My path started in Bhubaneswar with a curiosity for how software turns complex
                workflows into simple digital tools. Alongside my B.Tech in Computer Science &amp;
                Engineering (2020–2024), I gained hands-on industry experience across full-stack
                internships at Edunet Foundation and StackDot.
              </p>
              <p className="text-sm sm:text-base text-[#2a453c] leading-relaxed">
                Today I build production web applications at StackDot and led a 3-intern team at
                Arogyam GridTech — shipping everything from HIPAA-conscious healthcare SaaS and
                e-commerce CI/CD pipelines to automated SMS and voice AI products.
              </p>
            </div>

            <div className="pt-4 border-t border-[#0a3d2e]/10 flex flex-wrap items-center gap-5 text-xs font-medium text-[#3d5a50]">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#0a3d2e]" />
                Bhubaneswar, India
              </span>
              <a
                href="mailto:ytsafik2@gmail.com"
                className="inline-flex items-center gap-1.5 hover:text-[#0a3d2e] transition-colors"
              >
                <Mail className="w-3.5 h-3.5 text-[#0a3d2e]" />
                ytsafik2@gmail.com
              </a>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-3xl bg-[#0a3d2e] text-[#F8E7C9] p-7 sm:p-10 flex flex-col justify-between gap-6 shadow-md">
            <div className="space-y-5">
              <h2 className="text-2xl font-medium text-white tracking-tight">
                What I Focus On
              </h2>

              <ul className="space-y-4">
                {focusPillars.map((pillar) => (
                  <li key={pillar.title} className="flex items-start gap-3">
                    <CheckCircle2 className="w-4 h-4 text-amber-400 mt-1 shrink-0" />
                    <div>
                      <div className="text-sm font-semibold text-white">{pillar.title}</div>
                      <p className="text-xs text-[#F8E7C9]/80 leading-relaxed mt-0.5">
                        {pillar.desc}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-4 border-t border-white/15 flex flex-wrap items-center gap-4 text-xs font-semibold">
              <Link
                to="/experience"
                className="inline-flex items-center gap-1.5 text-amber-300 hover:underline"
              >
                <span>Experience &amp; Skills</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                to="/projects"
                className="inline-flex items-center gap-1.5 text-[#F8E7C9] hover:text-white hover:underline"
              >
                <span>View Projects</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </section>

        {/* ── Clean Education List ── */}
        <section className="max-w-6xl mx-auto rounded-3xl bg-[#fffdf8]/90 border border-[#0a3d2e]/15 p-7 sm:p-10 shadow-sm space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <GraduationCap className="w-5 h-5 text-[#0a3d2e]" />
              <h2 className="text-2xl font-medium text-[#132a22] tracking-tight">
                Education
              </h2>
            </div>
            <Link
              to="/roadmap"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0a3d2e] hover:underline"
            >
              <span>Full Roadmap</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-[#0a3d2e]/10">
            {educationHistory.map((edu) => (
              <div
                key={edu.degree}
                className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-6"
              >
                <div>
                  <h3 className="text-base font-medium text-[#132a22]">{edu.degree}</h3>
                  <p className="text-xs sm:text-sm text-[#3d5a50] mt-0.5">{edu.focus}</p>
                </div>
                <span className="text-xs font-medium text-[#0a3d2e] shrink-0">
                  {edu.period}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
