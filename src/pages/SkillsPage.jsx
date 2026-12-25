import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  Layers,
  Search,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { architectureLayers, skillCatalog } from '../constants/portfolioData';

const categories = [
  'All',
  'Frontend & UI',
  'Backend & APIs',
  'AI & Voice',
  'Databases & Cache',
  'DevOps & Cloud',
];

const radarAxes = [
  { label: 'Frontend', score: 94, angle: -90 },
  { label: 'Backend', score: 88, angle: -18 },
  { label: 'AI & Voice', score: 88, angle: 54 },
  { label: 'DevOps', score: 85, angle: 126 },
  { label: 'Databases', score: 87, angle: 198 },
];

function CapabilityRadar() {
  const cx = 130;
  const cy = 125;
  const maxR = 82;

  const toXY = (angleDeg, pct) => {
    const rad = (angleDeg * Math.PI) / 180;
    const r = (pct / 100) * maxR;
    return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
  };

  const rings = [25, 50, 75, 100];
  const polygonPoints = radarAxes
    .map((a) => toXY(a.angle, a.score).map((n) => n.toFixed(1)).join(','))
    .join(' ');

  return (
    <svg viewBox="0 0 260 250" className="w-full max-w-[260px] mx-auto" aria-label="Capability radar chart">
      {rings.map((ring) => {
        const pts = radarAxes
          .map((a) => toXY(a.angle, ring).map((n) => n.toFixed(1)).join(','))
          .join(' ');
        return (
          <polygon
            key={ring}
            points={pts}
            fill="none"
            stroke="rgba(248,231,201,0.16)"
            strokeWidth="1"
          />
        );
      })}
      {radarAxes.map((a) => {
        const [x2, y2] = toXY(a.angle, 100);
        const [lx, ly] = toXY(a.angle, 120);
        return (
          <g key={a.label}>
            <line
              x1={cx}
              y1={cy}
              x2={x2}
              y2={y2}
              stroke="rgba(248,231,201,0.18)"
              strokeWidth="1"
            />
            <text
              x={lx}
              y={ly + 3}
              textAnchor="middle"
              fill="#F8E7C9"
              fontSize="10"
              fontWeight="600"
            >
              {a.label}
            </text>
          </g>
        );
      })}
      <polygon
        points={polygonPoints}
        fill="rgba(251,191,36,0.28)"
        stroke="#fbbf24"
        strokeWidth="2"
      />
      {radarAxes.map((a) => {
        const [px, py] = toXY(a.angle, a.score);
        return <circle key={a.label} cx={px} cy={py} r="4" fill="#fbbf24" />;
      })}
    </svg>
  );
}

export default function SkillsPage({ embedded = false }) {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSkillName, setActiveSkillName] = useState(skillCatalog[0].name);

  const filteredSkills = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return skillCatalog.filter((skill) => {
      const catMatch = selectedCategory === 'All' || skill.category === selectedCategory;
      const qMatch =
        !q ||
        skill.name.toLowerCase().includes(q) ||
        skill.summary.toLowerCase().includes(q) ||
        skill.usedIn.some((proj) => proj.toLowerCase().includes(q));
      return catMatch && qMatch;
    });
  }, [selectedCategory, searchQuery]);

  const activeSkill =
    skillCatalog.find((s) => s.name === activeSkillName) ||
    filteredSkills[0] ||
    skillCatalog[0];
  const ActiveSkillIcon = activeSkill.icon;

  return (
    <div id="skills" className={embedded ? 'pt-6' : 'min-h-screen pt-28 pb-24 px-4 sm:px-6 lg:px-8'}>
      <div className={embedded ? 'space-y-12' : 'max-w-7xl mx-auto space-y-12'}>
        {/* ── Dark Command Dashboard Hero ── */}
        <section className="rounded-3xl bg-[#071f17] text-[#F8E7C9] p-6 sm:p-10 shadow-2xl border border-[#145a43]/50 relative overflow-hidden">
          <div
            className="absolute inset-0 opacity-15 pointer-events-none"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(248,231,201,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(248,231,201,0.12) 1px, transparent 1px)',
              backgroundSize: '36px 36px',
            }}
          />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-5">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-amber-400/15 border border-amber-400/35 text-amber-300 text-xs font-mono uppercase tracking-wider">
                <Terminal className="w-3.5 h-3.5" />
                tech_radar.config — production stack
              </div>

              <h1 className="text-4xl sm:text-5xl font-medium text-white tracking-tight">
                Engineering Stack & Capability Matrix
              </h1>

              <p className="text-sm sm:text-base text-[#F8E7C9]/80 max-w-2xl leading-relaxed">
                A command-center view of the frameworks, databases, AI pipelines, and cloud tools
                behind my shipped SaaS, e-commerce, and voice automation products.
              </p>

              {/* Terminal-style KPIs */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                {[
                  { val: `${skillCatalog.length}`, label: 'Core Technologies' },
                  { val: '94%', label: 'Frontend Peak' },
                  { val: '4 Tiers', label: 'Full-Stack Depth' },
                  { val: '8+ Apps', label: 'Shipped in Prod' },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="rounded-2xl bg-white/5 border border-white/10 px-4 py-3"
                  >
                    <div className="text-xl font-mono font-semibold text-amber-300">{kpi.val}</div>
                    <div className="text-[11px] text-[#F8E7C9]/70 mt-0.5">{kpi.label}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-4 rounded-2xl bg-white/5 border border-white/10 p-5">
              <div className="text-[11px] font-mono uppercase tracking-widest text-emerald-300 text-center mb-2">
                Domain Balance Radar
              </div>
              <CapabilityRadar />
            </div>
          </div>

          {/* Command Filter Bar */}
          <div className="relative z-10 mt-8 pt-6 border-t border-white/10 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer border ${
                    selectedCategory === cat
                      ? 'bg-amber-400 text-[#132a22] border-amber-400'
                      : 'bg-white/5 text-[#F8E7C9] border-white/15 hover:bg-white/15'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="relative w-full lg:w-72">
              <Search className="w-4 h-4 text-[#F8E7C9]/60 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter tech or project..."
                className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white/10 border border-white/20 text-xs text-white placeholder:text-[#F8E7C9]/50 focus:outline-none focus:border-amber-400"
              />
            </div>
          </div>
        </section>

        {/* ── Interactive Matrix + Live Skill Inspector ── */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8">
            {filteredSkills.length === 0 ? (
              <div className="rounded-3xl bg-white/80 border border-[#0a3d2e]/15 p-12 text-center space-y-3">
                <p className="text-base font-medium text-[#132a22]">
                  No technologies matched “{searchQuery}”.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('All');
                    setSearchQuery('');
                  }}
                  className="px-4 py-2 rounded-full bg-[#0a3d2e] text-[#F8E7C9] text-xs font-medium cursor-pointer"
                >
                  Reset Filter
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {filteredSkills.map((skill, idx) => {
                  const Icon = skill.icon;
                  const isSelected = activeSkill.name === skill.name;
                  const segments = Math.round(skill.level / 10);
                  return (
                    <motion.button
                      key={skill.name}
                      type="button"
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.025 }}
                      onClick={() => setActiveSkillName(skill.name)}
                      className={`text-left rounded-2xl p-5 border-2 transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#071f17] text-[#F8E7C9] border-amber-400 shadow-lg'
                          : 'bg-[#fffdf8] text-[#132a22] border-[#0a3d2e]/15 hover:border-[#0a3d2e]/40'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                              isSelected ? 'bg-[#F8E7C9]' : 'bg-[#0a3d2e]/10'
                            }`}
                          >
                            <Icon className={`w-5 h-5 ${skill.accent}`} />
                          </div>
                          <div>
                            <h3
                              className={`text-base font-semibold ${
                                isSelected ? 'text-white' : 'text-[#132a22]'
                              }`}
                            >
                              {skill.name}
                            </h3>
                            <span
                              className={`text-[11px] font-mono ${
                                isSelected ? 'text-amber-300' : 'text-[#3d5a50]'
                              }`}
                            >
                              {skill.category} · {skill.years}
                            </span>
                          </div>
                        </div>
                        <span
                          className={`text-xs font-mono font-semibold px-2.5 py-1 rounded-full ${
                            isSelected
                              ? 'bg-amber-400 text-[#132a22]'
                              : 'bg-[#0a3d2e]/10 text-[#0a3d2e]'
                          }`}
                        >
                          {skill.level}%
                        </span>
                      </div>

                      {/* 10-segment digital meter */}
                      <div className="grid grid-cols-10 gap-1 mb-3">
                        {Array.from({ length: 10 }).map((_, segIdx) => (
                          <span
                            key={segIdx}
                            className={`h-1.5 rounded-full ${
                              segIdx < segments
                                ? isSelected
                                  ? 'bg-amber-400'
                                  : 'bg-[#0a3d2e]'
                                : isSelected
                                  ? 'bg-white/15'
                                  : 'bg-[#0a3d2e]/15'
                            }`}
                          />
                        ))}
                      </div>

                      <p
                        className={`text-xs line-clamp-2 leading-relaxed ${
                          isSelected ? 'text-[#F8E7C9]/80' : 'text-[#2a453c]'
                        }`}
                      >
                        {skill.summary}
                      </p>
                    </motion.button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Sticky Inspector Panel */}
          <aside className="lg:col-span-4 lg:sticky lg:top-28 rounded-3xl bg-[#071f17] text-[#F8E7C9] p-7 border border-[#145a43]/50 shadow-xl space-y-6">
            <div className="flex items-center justify-between font-mono text-[11px]">
              <span className="text-amber-300 uppercase tracking-widest flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5" />
                Runtime Inspector
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-white">
                {activeSkill.years}
              </span>
            </div>

            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-[#F8E7C9] flex items-center justify-center shadow-sm">
                <ActiveSkillIcon className={`w-7 h-7 ${activeSkill.accent}`} />
              </div>
              <div>
                <h2 className="text-2xl font-medium text-white">{activeSkill.name}</h2>
                <p className="text-xs text-emerald-300 font-mono">{activeSkill.category}</p>
              </div>
            </div>

            <div className="rounded-2xl bg-black/30 border border-white/10 p-4 font-mono text-xs space-y-1.5">
              <div className="text-[#F8E7C9]/60">// Production confidence</div>
              <div className="text-amber-300">
                proficiency: <span className="text-white">{activeSkill.level}%</span>
              </div>
              <div className="text-emerald-300">
                deployments: <span className="text-white">{activeSkill.usedIn.length} products</span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs uppercase tracking-wider text-[#F8E7C9]/70 font-semibold">
                Engineering Usage
              </div>
              <p className="text-sm text-white/90 leading-relaxed">{activeSkill.summary}</p>
            </div>

            <div className="space-y-2.5">
              <div className="text-xs uppercase tracking-wider text-[#F8E7C9]/70 font-semibold">
                Shipped In
              </div>
              <div className="flex flex-wrap gap-2">
                {activeSkill.usedIn.map((proj) => (
                  <span
                    key={proj}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs text-white font-medium"
                  >
                    <CheckCircle2 className="w-3 h-3 text-amber-300" />
                    {proj}
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-white/10">
              <Link
                to="/projects"
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-full bg-amber-400 hover:bg-amber-300 text-[#132a22] text-xs font-semibold uppercase tracking-wider transition-colors"
              >
                <span>Open Matching Case Studies</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </aside>
        </section>

        {/* ── 4-Layer Architecture Pipeline ── */}
        <section className="rounded-3xl bg-[#fffdf8] border-2 border-[#0a3d2e]/15 p-6 sm:p-10 space-y-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-[#0a3d2e]">
                <Layers className="w-3.5 h-3.5" />
                End-to-End Pipeline
              </span>
              <h2 className="text-3xl font-medium text-[#132a22] mt-1">
                4-Tier Production System Architecture
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#3d5a50]">
              <Sparkles className="w-3.5 h-3.5 text-[#0a3d2e]" />
              Client → API & Auth → AI & Voice → Persistence & Cloud
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {architectureLayers.map((tier, idx) => (
              <div
                key={tier.layer}
                className="rounded-2xl border border-[#0a3d2e]/20 bg-[#F8E7C9]/45 p-5 flex flex-col justify-between space-y-4 relative"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono font-semibold text-[#0a3d2e]">
                      TIER 0{idx + 1}
                    </span>
                    <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-[#0a3d2e] text-[#F8E7C9]">
                      {tier.badge}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-[#132a22]">
                    {tier.layer.replace(/^\d+\s*·\s*/, '')}
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {tier.items.map((item) => (
                      <span
                        key={item}
                        className="px-2.5 py-1 rounded-md bg-white border border-[#0a3d2e]/15 text-[11px] font-medium text-[#132a22]"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
                <p className="text-[11px] text-[#2a453c] font-medium pt-3 border-t border-[#0a3d2e]/10">
                  {tier.outcome}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
