import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Compass,
  GitCommitHorizontal,
  MapPin,
  Sparkles,
  Target,
} from 'lucide-react';
import { futureGoals, roadmapEras } from '../constants/portfolioData';
import EditorialHero from '../components/EditorialHero';
import roadmapHero from '../assets/roadmap-hero-cutout.webp';

export default function RoadmapPage() {
  const [activeIndex, setActiveIndex] = useState(roadmapEras.length - 1);
  const currentEra = roadmapEras[activeIndex];
  const progressPct = ((activeIndex + 1) / roadmapEras.length) * 100;

  return (
    <div className="min-h-screen pt-20 pb-24 px-4 sm:px-6 lg:px-8 lg:pt-28">
      <div className="max-w-7xl mx-auto space-y-12">
        <EditorialHero eyebrow="My journey · 2020 to now" lead="Every milestone shapes" accent="what’s next."
          description="From the first line of code to building real products, explore the progress behind each chapter."
          image={roadmapHero} alt="Safik planning his next steps with an open notebook and architectural models">
          <button type="button" onClick={()=>document.getElementById('roadmap-milestones')?.scrollIntoView({behavior:'smooth'})}
            className="inline-flex items-center gap-2 rounded-full bg-[#0a3d2e] px-6 py-3 text-xs font-semibold uppercase tracking-wider text-[#F8E7C9] shadow-md transition-colors hover:bg-[#06261d]">
            Explore my roadmap <ArrowRight className="h-4 w-4"/>
          </button>
        </EditorialHero>
        {/* ── Metro Track Milestone Scrubber ── */}
        <section id="roadmap-milestones" className="scroll-mt-24 rounded-3xl bg-[#F8E7C9]/60 border border-[#0a3d2e]/20 p-6 sm:p-10 shadow-sm space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <span className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-[#0a3d2e]">
                <Compass className="w-3.5 h-3.5" />
                My milestones · v1.0 → v6.0
              </span>
              <h2 className="font-cursive-lead text-3xl sm:text-4xl font-normal text-[#132a22]">The chapters so far</h2>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setActiveIndex((prev) => Math.max(0, prev - 1))}
                disabled={activeIndex === 0}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#0a3d2e]/25 bg-[#F8E7C9]/50 text-xs font-semibold text-[#0a3d2e] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed hover:bg-[#F8E7C9] transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Previous</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveIndex((prev) => Math.min(roadmapEras.length - 1, prev + 1))}
                disabled={activeIndex === roadmapEras.length - 1}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0a3d2e] text-xs font-semibold text-[#F8E7C9] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed hover:bg-[#06261d] transition-colors"
              >
                <span>Next Era</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Metro Rail Track */}
          <div className="relative pt-2">
            <div className="hidden lg:block absolute left-8 right-8 top-8 h-1 bg-[#0a3d2e]/15 rounded-full">
              <motion.div
                animate={{ width: `${Math.max(5, progressPct - 4)}%` }}
                transition={{ duration: 0.35, ease: 'easeOut' }}
                className="h-full rounded-full bg-gradient-to-r from-[#0a3d2e] to-amber-500"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 relative z-10">
              {roadmapEras.map((era, idx) => {
                const isActive = idx === activeIndex;
                const isPast = idx < activeIndex;
                return (
                  <button
                    key={era.id}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    className="text-left group cursor-pointer flex flex-col items-start lg:items-center lg:text-center"
                  >
                    <div
                      className={`w-10 h-10 rounded-full border-2 flex items-center justify-center text-xs font-mono font-semibold mb-2.5 transition-all ${
                        isActive
                          ? 'bg-amber-400 border-[#0a3d2e] text-[#132a22] scale-110 shadow-md'
                          : isPast
                            ? 'bg-[#0a3d2e] border-[#0a3d2e] text-[#F8E7C9]'
                            : 'bg-white border-[#0a3d2e]/25 text-[#3d5a50] group-hover:border-[#0a3d2e]'
                      }`}
                    >
                      v{era.id}
                    </div>
                    <div
                      className={`text-xs font-semibold ${
                        isActive ? 'text-[#0a3d2e]' : 'text-[#132a22]'
                      }`}
                    >
                      {era.shortLabel}
                    </div>
                    <div className="text-[10px] text-[#3d5a50] mt-0.5">{era.year}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── Release Note Spotlight Entry ── */}
        <motion.section
          key={currentEra.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="rounded-3xl bg-[#0a3d2e] text-[#F8E7C9] p-6 sm:p-10 shadow-xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
        >
          <div className="lg:col-span-8 space-y-5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-amber-400 text-[#132a22] text-xs font-mono font-semibold">
                <GitCommitHorizontal className="w-3.5 h-3.5" />
                Release v{currentEra.id}.0
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-white/10 text-xs font-medium text-white">
                <Calendar className="w-3.5 h-3.5 text-amber-300" />
                {currentEra.year}
              </span>
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-md bg-white/10 text-xs text-[#F8E7C9]/85">
                <MapPin className="w-3.5 h-3.5 text-amber-300" />
                {currentEra.location}
              </span>
              {currentEra.current && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-md bg-emerald-400/20 border border-emerald-400/40 text-emerald-300 text-xs font-semibold">
                  <Sparkles className="w-3 h-3" />
                  Latest Release
                </span>
              )}
            </div>

            <div>
              <h2 className="text-3xl sm:text-4xl font-medium text-white">{currentEra.title}</h2>
              <p className="text-sm sm:text-base font-medium text-amber-300 mt-1">
                {currentEra.subtitle}
              </p>
            </div>

            <p className="text-sm sm:text-base text-[#F8E7C9]/90 leading-relaxed">
              {currentEra.description}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              {currentEra.achievements.map((ach) => (
                <div
                  key={ach}
                  className="flex items-start gap-2.5 rounded-xl bg-white/10 border border-white/10 p-3.5"
                >
                  <CheckCircle2 className="w-4 h-4 text-amber-300 mt-0.5 shrink-0" />
                  <span className="text-xs sm:text-sm text-white font-medium">{ach}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4 rounded-2xl bg-white/10 border border-white/15 p-6 space-y-5">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-widest text-amber-300">
                Mindset Upgrade
              </div>
              <div className="text-lg font-medium text-white mt-1.5">
                “{currentEra.mindset}”
              </div>
            </div>

            <div className="pt-4 border-t border-white/15 space-y-2.5">
              <div className="text-[11px] font-mono uppercase tracking-widest text-[#F8E7C9]/75">
                Skills Unlocked
              </div>
              <div className="flex flex-wrap gap-2">
                {currentEra.skillsUnlocked.map((skill) => (
                  <span
                    key={skill}
                    className="px-3 py-1 rounded-full bg-[#F8E7C9] text-[#132a22] text-xs font-semibold"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-white/15 flex items-center justify-between text-xs">
              <span className="text-[#F8E7C9]/70">
                Era {activeIndex + 1} / {roadmapEras.length}
              </span>
              <Link to="/experience" className="text-amber-300 hover:underline font-semibold">
                Role Ledger →
              </Link>
            </div>
          </div>
        </motion.section>

        {/* ── 3-Column Horizon Kanban Board ("Shipping Now / 2026 / Vision") ── */}
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-widest text-[#0a3d2e]">
                <Target className="w-3.5 h-3.5" />
                Product Horizon Kanban
              </span>
              <h2 className="text-3xl font-medium text-[#132a22] mt-1">
                What I’m Shipping & Scaling Next
              </h2>
            </div>
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0a3d2e] hover:bg-[#06261d] text-[#F8E7C9] text-xs font-semibold uppercase tracking-wider self-start sm:self-auto transition-colors"
            >
              <span>Collaborate on 2026 Builds</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                col: 'Now · Shipping',
                accent: 'bg-emerald-600',
                items: [
                  {
                    title: 'SaaS Feature Ownership @ StackDot',
                    desc: 'Shipping full-stack React, Next.js, Node & Django production modules.',
                  },
                  {
                    title: 'Arogyam GridTech & Call Agent',
                    desc: 'Scaling HIPAA-ready elder care & Sarvam AI automated voice outreach.',
                  },
                ],
              },
              {
                col: 'Next · 2026 Focus',
                accent: 'bg-amber-500',
                items: futureGoals.slice(0, 2),
              },
              {
                col: 'Horizon · 2026–2027',
                accent: 'bg-[#0a3d2e]',
                items: futureGoals.slice(2, 4),
              },
            ].map((lane) => (
              <div
                key={lane.col}
                className="rounded-3xl bg-[#fffdf8] border-2 border-[#0a3d2e]/15 p-5 space-y-4"
              >
                <div className="flex items-center gap-2 pb-3 border-b border-[#0a3d2e]/10">
                  <span className={`w-2.5 h-2.5 rounded-full ${lane.accent}`} />
                  <h3 className="text-xs font-mono font-semibold uppercase tracking-wider text-[#132a22]">
                    {lane.col}
                  </h3>
                </div>

                <div className="space-y-3">
                  {lane.items.map((item) => (
                    <div
                      key={item.title}
                      className="rounded-2xl bg-[#F8E7C9]/45 border border-[#0a3d2e]/15 p-4 space-y-1.5"
                    >
                      {item.horizon && (
                        <span className="inline-block text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-[#0a3d2e]/10 text-[#0a3d2e]">
                          {item.horizon}
                        </span>
                      )}
                      <h4 className="text-sm font-semibold text-[#132a22]">{item.title}</h4>
                      <p className="text-xs text-[#3d5a50] leading-relaxed">{item.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
