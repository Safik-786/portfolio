import React, { useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { Calendar, ExternalLink, Zap, CheckCircle2, Sparkles } from 'lucide-react';
import { experiences, skills } from '../constants/experience';
import maskImage from '../assets/mask.png';
import stackdotLogo from '../assets/stackdot.png';
import arogyamLogo from '../assets/logo/arogyamgridtech.png';
import edunetLogo from '../assets/edunet.png';

/* ─── Helpers ───────────────────────────────────────────────── */
const getRoleTag = (role) => {
  if (role.toLowerCase().includes('lead')) return { label: 'Lead', color: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/30' };
  if (role.toLowerCase().includes('intern')) return { label: 'Intern', color: 'text-sky-400 bg-sky-400/10 border-sky-400/30' };
  return { label: 'SDE', color: 'text-violet-400 bg-violet-400/10 border-violet-400/30' };
};

/* ─── Company Logo ──────────────────────────────────────────── */
const CompanyLogo = ({ logoType, size = 'md' }) => {
  const dim = size === 'sm' ? 'w-7 h-7' : 'w-9 h-9';
  const src = logoType === 'stackdot' ? stackdotLogo : logoType === 'arogyam' ? arogyamLogo : logoType === 'edunet' ? edunetLogo : null;
  if (!src) return <span className="text-xl">💼</span>;
  return <img src={src} alt={logoType} className={`${dim} object-contain`} />;
};

/* ─── Experience Card ────────────────────────────────────────── */
const ExperienceCard = ({ experience, index }) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-80px' });
  const tag = getRoleTag(experience.role);

  /* accent color per card */
  const accentMap = {
    'from-violet-500 to-purple-600': { glow: 'rgba(139,92,246,0.25)', bar: 'from-violet-500 to-purple-600', dot: 'bg-violet-500' },
    'from-emerald-500 to-teal-600': { glow: 'rgba(16,185,129,0.25)', bar: 'from-emerald-500 to-teal-500', dot: 'bg-emerald-500' },
    'from-blue-500 to-cyan-600':    { glow: 'rgba(59,130,246,0.25)',  bar: 'from-blue-500 to-cyan-500',    dot: 'bg-blue-500'   },
    'from-orange-500 to-amber-600': { glow: 'rgba(245,158,11,0.25)',  bar: 'from-orange-500 to-amber-500', dot: 'bg-amber-500'  },
  };
  const accent = accentMap[experience.color] || accentMap['from-violet-500 to-purple-600'];

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, x: -30 }}
      animate={isInView ? { opacity: 1, x: 0 } : {}}
      transition={{ duration: 0.55, delay: index * 0.1, ease: [0.25, 0.46, 0.45, 0.94] }}
      className="relative flex gap-5 group"
    >
      {/* ── Timeline dot + connector ── */}
      <div className="flex flex-col items-center flex-shrink-0">
        {/* Dot */}
        <div className="relative z-10 mt-1">
          <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${experience.color} p-0.5 shadow-lg`}
            style={{ boxShadow: `0 0 18px ${accent.glow}` }}>
            <div className="w-full h-full rounded-[10px] bg-[#0d0d14] flex items-center justify-center">
              <CompanyLogo logoType={experience.logoType} size="sm" />
            </div>
          </div>
          {experience.current && (
            <>
              <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-green-400 animate-ping opacity-75" />
              <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-green-400" />
            </>
          )}
        </div>
        {/* Connector line (hidden on last) */}
        {index < experiences.length - 1 && (
          <div className={`w-px flex-1 mt-2 min-h-[24px] bg-gradient-to-b ${accent.bar} opacity-30`} />
        )}
      </div>

      {/* ── Card ── */}
      <div className="flex-1 mb-5">
        <motion.div
          whileHover={{ y: -2 }}
          transition={{ duration: 0.2 }}
          className="relative rounded-2xl overflow-hidden cursor-default"
          style={{ boxShadow: `0 0 0 1px rgba(255,255,255,0.06), 0 4px 24px rgba(0,0,0,0.4)` }}
        >
          {/* Gradient border wrapper */}
          <div className={`absolute inset-0 bg-gradient-to-br ${experience.color} opacity-[0.12] rounded-2xl`} />
          {/* Left accent bar */}
          <div className={`absolute left-0 top-4 bottom-4 w-[3px] rounded-full bg-gradient-to-b ${accent.bar}`} />

          {/* Hover glow */}
          <div
            className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
            style={{ boxShadow: `inset 0 0 60px ${accent.glow}` }}
          />

          {/* Card body */}
          <div
            className="relative bg-[#0d0d14]/95 backdrop-blur-xl rounded-2xl px-6 py-5 border border-white/[0.05]"
            style={{
              backgroundImage: `radial-gradient(circle at 2px 2px, rgba(255,255,255,0.03) 1px, transparent 0)`,
              backgroundSize: '20px 20px',
            }}
          >
            {/* Top row */}
            <div className="flex items-start justify-between gap-4 mb-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2.5 flex-wrap mb-1">
                  <h4 className="text-[1.15rem] font-bold text-white leading-tight tracking-tight">
                    {experience.role}
                  </h4>
                  {/* Role tag */}
                  <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${tag.color}`}>
                    {tag.label}
                  </span>
                  {/* Current badge */}
                  {experience.current && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-green-500/10 border border-green-400/30 text-green-400">
                      <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse inline-block" />
                      Live
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {experience.companyUrl ? (
                    <a
                      href={experience.companyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-sm font-semibold text-purple-300 hover:text-purple-200 transition-colors"
                    >
                      {experience.company}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <span className="text-sm font-semibold text-purple-300">{experience.company}</span>
                  )}
                  <span className="text-gray-600">·</span>
                  <span className="inline-flex items-center gap-1 text-xs text-gray-500">
                    <Calendar className="w-3 h-3" />
                    {experience.period}
                  </span>
                </div>
              </div>
            </div>

            {/* Divider */}
            <div className="h-px bg-gradient-to-r from-white/5 via-white/10 to-white/5 mb-3.5" />

            {/* Responsibilities */}
            <div className="space-y-2">
              {experience.responsibilities.map((resp, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, x: -10 }}
                  animate={isInView ? { opacity: 1, x: 0 } : {}}
                  transition={{ delay: index * 0.1 + idx * 0.07 + 0.2 }}
                  className="flex items-start gap-2.5"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400/70 mt-0.5 flex-shrink-0" />
                  <span className="text-sm text-gray-400 leading-relaxed">{resp}</span>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
};

/* ─── Skill Card ─────────────────────────────────────────────── */
const SkillCard = ({ skill, index }) => {
  const IconComponent = skill.icon;
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true });

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, scale: 0.7, y: 20 }}
      animate={isInView ? { opacity: 1, scale: 1, y: 0 } : {}}
      transition={{ duration: 0.4, delay: index * 0.04, ease: [0.34, 1.56, 0.64, 1] }}
      whileHover={{ y: -6, scale: 1.05 }}
      className="group relative cursor-default"
    >
      {/* Glow */}
      <div
        className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 blur-lg -z-10 scale-110"
        style={{ background: `linear-gradient(135deg, ${skill.color.split(' ')[1]?.replace('from-', '') ?? '#6366f1'}, ${skill.color.split(' ')[3]?.replace('to-', '') ?? '#8b5cf6'})`, opacity: 0 }}
      />

      {/* Border gradient wrapper */}
      <div className={`relative bg-gradient-to-br ${skill.color} p-px rounded-xl`}
        style={{ boxShadow: '0 2px 12px rgba(0,0,0,0.4)' }}>

        <div
          className="relative bg-[#0d0d14] rounded-[11px] p-3.5 flex flex-col items-center justify-center gap-2 border border-white/[0.04] group-hover:bg-slate-800/60 transition-colors duration-300 h-[80px] overflow-hidden"
          style={{
            backgroundImage: `url(${maskImage}), radial-gradient(circle at 2px 2px, rgba(255,255,255,0.02) 1px, transparent 0)`,
            backgroundSize: 'cover, 16px 16px',
            backgroundBlendMode: 'overlay, normal',
          }}
        >
          {/* Inner glow top */}
          <div className="absolute top-0 left-0 right-0 h-1/2 bg-gradient-to-b from-white/[0.05] to-transparent rounded-t-[11px]" />

          {/* Shimmer — inside the card, clipped by overflow-hidden */}
          <motion.div
            className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -skew-x-12 z-20 pointer-events-none"
            initial={{ x: '-100%' }}
            animate={{ x: '200%' }}
            transition={{ duration: 1.6, repeat: Infinity, repeatDelay: 4 + index * 0.3, ease: 'easeInOut' }}
          />

          {/* Icon */}
          <motion.div
            animate={{ rotateY: [0, 360] }}
            transition={{ duration: 4, repeat: Infinity, ease: 'linear', repeatDelay: 3 + index * 0.3 }}
            className="relative z-10"
          >
            <IconComponent className={`${skill.iconColor} w-5 h-5 drop-shadow-lg`} />
          </motion.div>

          {/* Name */}
          <span className="relative z-10 text-[10.5px] font-semibold text-white/80 text-center leading-tight tracking-wide group-hover:text-white transition-colors">
            {skill.name}
          </span>

          {/* Corner accents */}
          <div className="absolute top-1.5 left-1.5 w-1 h-1 bg-white/15 rounded-full" />
          <div className="absolute bottom-1.5 right-1.5 w-1 h-1 bg-white/15 rounded-full" />
        </div>
      </div>
    </motion.div>
  );
};

/* ─── Main ───────────────────────────────────────────────────── */
const Experience = () => {
  return (
    <div id="experience" className="min-h-screen py-20 px-4 overflow-hidden relative">

      {/* Dot-grid background */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(circle, rgba(139,92,246,0.12) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />

      {/* Ambient glows */}
      <div className="absolute top-60 -left-48 w-96 h-96 bg-violet-600/10 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-40 -right-48 w-96 h-96 bg-cyan-600/10 rounded-full blur-[100px] pointer-events-none" />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 relative z-10">

        {/* ── Header ── */}
        <motion.div
          initial={{ opacity: 0, y: -24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
          className="text-center mb-16"
        >
          <motion.div
            className="inline-flex items-center gap-2 bg-violet-500/10 border border-violet-500/20 text-violet-300 text-xs font-semibold px-4 py-1.5 rounded-full mb-5"
            animate={{ opacity: [0.7, 1, 0.7] }}
            transition={{ duration: 2.5, repeat: Infinity }}
          >
            <Sparkles className="w-3 h-3" />
            Career Timeline
          </motion.div>

          <motion.div
            className="inline-block mb-4"
            animate={{ rotate: [0, 8, 0, -8, 0] }}
            transition={{ duration: 5, repeat: Infinity }}
          >
            <Zap className="w-12 h-12 text-yellow-400 mx-auto" />
          </motion.div>
          <h2 className="text-5xl md:text-6xl font-extrabold bg-gradient-to-r from-blue-400 via-violet-400 to-pink-400 bg-clip-text text-transparent mb-3 tracking-tight">
            Experience & Skills
          </h2>
          <p className="text-gray-500 text-base">Building the future, one line of code at a time</p>
        </motion.div>

        {/* ── SECTION 1: Professional Journey ── */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="mb-16"
        >
          <div className="flex items-center gap-3 mb-8">
            <div className="flex-1 h-px bg-gradient-to-r from-transparent via-white/10 to-white/10" />
            <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-widest whitespace-nowrap">Professional Journey</h3>
            <div className="flex-1 h-px bg-gradient-to-l from-transparent via-white/10 to-white/10" />
          </div>

          {/* Timeline */}
          <div className="relative">
            {/* Vertical connector */}
            <div
              className="absolute left-5 top-5 bottom-5 w-px pointer-events-none"
              style={{ background: 'linear-gradient(to bottom, rgba(139,92,246,0.5), rgba(34,211,238,0.3), rgba(75,85,99,0.1))' }}
            />
            <div className="space-y-0">
              {experiences.map((exp, index) => (
                <ExperienceCard key={index} experience={exp} index={index} />
              ))}
            </div>
          </div>
        </motion.div>

        {/* ── SECTION 2: Technical Arsenal ── */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.1 }}
        >
          <div className="flex items-center gap-3 mb-8">
            <div className="flex-1 h-px bg-gradient-to-r from-transparent via-white/10 to-white/10" />
            <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-widest whitespace-nowrap">Technical Arsenal</h3>
            <div className="flex-1 h-px bg-gradient-to-l from-transparent via-white/10 to-white/10" />
          </div>

          {/* Stats strip */}
          <div
            className="flex items-center justify-around mb-8 py-4 px-6 rounded-2xl border border-white/[0.06] bg-white/[0.02]"
            style={{
              backgroundImage: 'radial-gradient(circle at 2px 2px, rgba(255,255,255,0.02) 1px, transparent 0)',
              backgroundSize: '20px 20px',
            }}
          >
            {[
              { value: '12+', label: 'Technologies', color: 'text-cyan-400' },
              { value: '4+',  label: 'Roles',         color: 'text-violet-400' },
              { value: '2+',  label: 'Years',          color: 'text-pink-400' },
              { value: '8+',  label: 'Projects',       color: 'text-emerald-400' },
            ].map((stat, i) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.07 }}
                className="text-center"
              >
                <div className={`text-2xl font-extrabold tracking-tight ${stat.color}`}>{stat.value}</div>
                <div className="text-[11px] text-gray-500 mt-0.5">{stat.label}</div>
              </motion.div>
            ))}
          </div>

          {/* 6 × 2 skill grid */}
          <div className="grid grid-cols-6 gap-3">
            {skills.map((skill, index) => (
              <SkillCard key={skill.name} skill={skill} index={index} />
            ))}
          </div>
        </motion.div>

      </div>
    </div>
  );
};

export default Experience;
