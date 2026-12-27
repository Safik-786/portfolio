import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Award,
  Briefcase,
  Calendar,
  CheckCircle2,
  Cpu,
  Download,
  ExternalLink,
  MapPin,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { detailedExperiences } from '../constants/portfolioData';
import SkillsPage from './SkillsPage';
import AnimatedCursiveTitle from '../components/AnimatedCursiveTitle';
import experienceHologram from '../assets/experience-hologram.webp';
import stackdotLogo from '../assets/stackdot.png';
import arogyamLogo from '../assets/logo/arogyamgridtech.webp';
import edunetLogo from '../assets/edunet.png';

const experienceRoles = [
  'Full-Stack Developer',
  'Tech Lead',
  'AI & Cloud Architect',
];

const impactMetrics = [
  { metric: '+40%', label: 'UI Responsiveness', context: 'Arogyam Next.js + TanStack Query' },
  { metric: '-60%', label: 'Access Risk Cut', context: 'NextAuth + RBAC / FBAC Guards' },
  { metric: '-70%', label: 'Deploy Effort', context: 'Docker & Nginx CI/CD Pipelines' },
  { metric: '+35%', label: 'API Speedup', context: 'Redis Caching in Monoscrum' },
  { metric: '-30%', label: 'Ticket Resolution', context: 'LangChain + Embeddings Triage' },
];

const CompanyBadge = ({ logoType }) => {
  const src =
    logoType === 'stackdot'
      ? stackdotLogo
      : logoType === 'arogyam'
        ? arogyamLogo
        : logoType === 'edunet'
          ? edunetLogo
          : null;
  if (!src) return <Briefcase className="w-5 h-5 text-[#0a3d2e]" />;
  return <img src={src} alt={logoType} className="w-7 h-7 object-contain" />;
};

export default function ExperiencePage() {
  const [selectedId, setSelectedId] = useState(detailedExperiences[0].id);
  const { hash } = useLocation();
  const activeRole =
    detailedExperiences.find((exp) => exp.id === selectedId) || detailedExperiences[0];

  useEffect(() => {
    if (hash === '#skills') {
      document.getElementById('skills')?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [hash]);

  const scrollToSkills = () => {
    document.getElementById('skills')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleDownloadCV = () => {
    const link = document.createElement('a');
    link.href = '/resume.pdf';
    link.download = 'MD_Safik_CV.pdf';
    link.click();
  };

  return (
    <div className="min-h-screen pt-20 pb-24 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-12">
        {/* ── Clean Hero Banner (No white card; Image Left, Cursive Content Right) ── */}
        <section className="relative rounded-3xl bg-[#F8E7C9]/95 overflow-hidden px-4 sm:px-8 lg:px-12 py-6 lg:py-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Transparent Hologram PNG Cutout */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.65, ease: 'easeOut' }}
              className="lg:col-span-6 flex items-center justify-center"
            >
              <div className="relative w-full max-w-[600px] flex items-center justify-center">
                <div
                  className="absolute bottom-2 w-4/5 h-8 bg-[#0a3d2e]/15 rounded-full blur-xl pointer-events-none"
                  aria-hidden="true"
                />
                <img
                  src={experienceHologram}
                  alt="MD Safik interacting with a Skills and 2+ Years Experience hologram"
                  loading="eager"
                  fetchPriority="high"
                  decoding="async"
                  className="relative z-10 w-full h-auto object-contain block select-none drop-shadow-xl"
                />
              </div>
            </motion.div>

            {/* Right Concise Cursive Content */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.55, delay: 0.1, ease: 'easeOut' }}
              className="lg:col-span-6 space-y-5 text-left"
            >
              <AnimatedCursiveTitle
                lead="2+ Years shipping impact as a"
                roles={experienceRoles}
              />

              <p className="text-sm sm:text-base text-[#3d5a50] max-w-xl leading-relaxed">
                Architecting production SaaS platforms, hardened APIs, and modern AI workflows
                across leadership and full-stack engineering roles.
              </p>

              {/* Subtle Role Pills */}
              <div className="flex flex-wrap gap-2 pt-1">
                {['Full-Stack', 'AI / LLM Apps', 'System Design', 'DevOps & Cloud'].map((tag) => (
                  <span
                    key={tag}
                    className="px-3 py-1 rounded-full bg-white/70 border border-[#0a3d2e]/15 text-xs font-medium text-[#0a3d2e]"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={scrollToSkills}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#0a3d2e] hover:bg-[#06261d] text-[#F8E7C9] text-xs font-semibold uppercase tracking-wider shadow-md transition-all cursor-pointer"
                >
                  <Cpu className="w-4 h-4" />
                  <span>Explore Skills & Radar</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadCV}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-amber-400 hover:bg-amber-300 text-[#132a22] text-xs font-semibold uppercase tracking-wider shadow-sm transition-all cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Download CV</span>
                </button>
              </div>
            </motion.div>
          </div>
        </section>

        {/* ── Sharp 1px Hairline Impact Metric Strip ── */}
        <section className="rounded-3xl bg-[#fffdf8] border-2 border-[#0a3d2e]/20 shadow-sm overflow-hidden">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-[#0a3d2e]/15 bg-[#F8E7C9]/35">
            {impactMetrics.map((item) => (
              <div key={item.label} className="p-5">
                <div className="text-2xl sm:text-3xl font-semibold text-[#0a3d2e] tracking-tight">
                  {item.metric}
                </div>
                <div className="text-xs font-semibold text-[#132a22] mt-1">{item.label}</div>
                <div className="text-[11px] text-[#3d5a50] mt-0.5">{item.context}</div>
              </div>
            ))}
          </div>
        </section>

        {/* ── Master-Detail Architectural Workspace ── */}
        <section className="rounded-3xl bg-[#fffdf8] border-2 border-[#0a3d2e]/20 shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          {/* Left Rail Selector */}
          <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#0a3d2e]/15 bg-[#F8E7C9]/30 p-4 sm:p-6 space-y-2.5">
            <div className="text-[11px] font-mono uppercase tracking-widest text-[#0a3d2e] px-2 pb-2">
              Select Role ({detailedExperiences.length})
            </div>

            {detailedExperiences.map((exp, idx) => {
              const isSelected = exp.id === activeRole.id;
              return (
                <button
                  key={exp.id}
                  type="button"
                  onClick={() => setSelectedId(exp.id)}
                  className={`w-full text-left rounded-2xl p-4 border transition-all cursor-pointer flex items-start gap-3.5 ${
                    isSelected
                      ? 'bg-[#0a3d2e] text-[#F8E7C9] border-[#0a3d2e] shadow-md'
                      : 'bg-white text-[#132a22] border-[#0a3d2e]/15 hover:border-[#0a3d2e]/40'
                  }`}
                >
                  <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center shrink-0 border border-[#0a3d2e]/15">
                    <CompanyBadge logoType={exp.logoType} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[10px] font-mono font-semibold ${
                          isSelected ? 'text-amber-300' : 'text-[#0a3d2e]'
                        }`}
                      >
                        0{idx + 1} · {exp.employmentType}
                      </span>
                      {exp.current && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-500">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                          Live
                        </span>
                      )}
                    </div>
                    <h3
                      className={`text-sm font-semibold mt-1 truncate ${
                        isSelected ? 'text-white' : 'text-[#132a22]'
                      }`}
                    >
                      {exp.role}
                    </h3>
                    <p
                      className={`text-xs truncate ${
                        isSelected ? 'text-[#F8E7C9]/75' : 'text-[#3d5a50]'
                      }`}
                    >
                      {exp.company} · {exp.period}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Role Sheet */}
          <motion.div
            key={activeRole.id}
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.22 }}
            className="lg:col-span-8 p-6 sm:p-10 space-y-8"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#0a3d2e]/15">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-[#F8E7C9]/60 border border-[#0a3d2e]/20 flex items-center justify-center shrink-0">
                  <CompanyBadge logoType={activeRole.logoType} />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-2xl sm:text-3xl font-medium text-[#132a22]">
                      {activeRole.role}
                    </h2>
                    {activeRole.current && (
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-600/30 text-emerald-800 text-xs font-semibold">
                        Active
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-[#3d5a50] mt-1">
                    {activeRole.companyUrl ? (
                      <a
                        href={activeRole.companyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#0a3d2e] hover:underline"
                      >
                        {activeRole.company}
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    ) : (
                      <span className="font-semibold text-[#0a3d2e]">{activeRole.company}</span>
                    )}
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {activeRole.period}
                    </span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {activeRole.location}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-[#F8E7C9]/45 border border-[#0a3d2e]/15 p-5">
              <div className="text-[11px] font-mono uppercase tracking-widest text-[#0a3d2e] mb-1.5">
                Executive Summary
              </div>
              <p className="text-sm sm:text-base text-[#132a22] leading-relaxed">
                {activeRole.summary}
              </p>
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-mono uppercase tracking-widest text-[#0a3d2e] flex items-center gap-2">
                <TrendingUp className="w-4 h-4" />
                Measurable Outcomes
              </h3>
              <div className="grid grid-cols-1 gap-3">
                {activeRole.outcomes.map((outcome, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-3 rounded-xl bg-emerald-50/70 border border-emerald-700/20 p-4"
                  >
                    <Award className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                    <span className="text-sm text-[#132a22] font-medium leading-relaxed">
                      {outcome}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-mono uppercase tracking-widest text-[#0a3d2e] flex items-center gap-2">
                <Sparkles className="w-4 h-4" />
                Responsibilities & Execution
              </h3>
              <ul className="space-y-2.5">
                {activeRole.responsibilities.map((item, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm text-[#2a453c]">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 mt-0.5 shrink-0" />
                    <span className="leading-relaxed">{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-4 border-t border-[#0a3d2e]/15 space-y-2.5">
              <div className="text-[11px] font-mono uppercase tracking-widest text-[#0a3d2e]">
                Stack Deployed
              </div>
              <div className="flex flex-wrap gap-2">
                {activeRole.techStack.map((tech) => (
                  <span
                    key={tech}
                    className="px-3 py-1 rounded-lg bg-[#0a3d2e] text-[#F8E7C9] text-xs font-medium"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          </motion.div>
        </section>

        {/* ── Role Comparison Matrix Table ── */}
        <section className="rounded-3xl bg-[#fffdf8] border-2 border-[#0a3d2e]/20 overflow-hidden shadow-sm">
          <div className="px-6 py-5 border-b border-[#0a3d2e]/15 bg-[#F8E7C9]/45">
            <span className="text-[11px] font-mono uppercase tracking-widest text-[#0a3d2e]">
              At-a-Glance Comparison
            </span>
            <h2 className="text-2xl font-medium text-[#132a22] mt-0.5">
              Role Progression Matrix
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[#0a3d2e]/15 text-[11px] font-mono uppercase tracking-wider text-[#3d5a50] bg-white">
                  <th className="py-3.5 px-5">Role & Company</th>
                  <th className="py-3.5 px-5">Period</th>
                  <th className="py-3.5 px-5">Primary Focus</th>
                  <th className="py-3.5 px-5">Core Stack</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0a3d2e]/10">
                {detailedExperiences.map((exp) => (
                  <tr
                    key={exp.id}
                    onClick={() => setSelectedId(exp.id)}
                    className={`cursor-pointer transition-colors ${
                      exp.id === activeRole.id ? 'bg-[#F8E7C9]/55' : 'hover:bg-[#F8E7C9]/25'
                    }`}
                  >
                    <td className="py-4 px-5 font-semibold text-[#132a22]">
                      {exp.role}{' '}
                      <span className="font-normal text-[#3d5a50]">@ {exp.company}</span>
                    </td>
                    <td className="py-4 px-5 text-[#3d5a50] whitespace-nowrap">{exp.period}</td>
                    <td className="py-4 px-5 text-[#2a453c] max-w-xs">{exp.outcomes[0]}</td>
                    <td className="py-4 px-5">
                      <div className="flex flex-wrap gap-1">
                        {exp.techStack.slice(0, 3).map((t) => (
                          <span
                            key={t}
                            className="px-2 py-0.5 rounded bg-[#0a3d2e]/10 text-[#0a3d2e] text-[11px] font-medium"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* ── Combined Engineering Skills & Tech Radar Section ── */}
        <SkillsPage embedded />
      </div>
    </div>
  );
}
