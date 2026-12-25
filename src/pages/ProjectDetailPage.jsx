import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Code2,
  Layers,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import {
  detailedProjects,
  findProjectBySlug,
  getProjectSlug,
} from '../constants/portfolioData';
import { ProjectVisual } from '../components/ProjectSvgPreview';
import '../components/project-views.css';

export default function ProjectDetailPage() {
  const { slug } = useParams();
  const project = findProjectBySlug(slug);

  if (!project) {
    return (
      <div className="min-h-screen pt-32 pb-24 px-4 flex items-center justify-center">
        <div className="max-w-md w-full rounded-3xl bg-[#fffdf8] border border-[#0a3d2e]/20 p-8 text-center space-y-4 shadow-sm">
          <h1 className="text-2xl font-medium text-[#132a22]">Project Not Found</h1>
          <p className="text-sm text-[#3d5a50]">
            The project case study you’re looking for doesn’t exist or may have moved.
          </p>
          <Link
            to="/projects"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0a3d2e] text-[#F8E7C9] text-xs font-semibold uppercase tracking-wider"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Projects</span>
          </Link>
        </div>
      </div>
    );
  }

  const currentIdx = detailedProjects.findIndex((p) => p.id === project.id);
  const prevProject =
    detailedProjects[(currentIdx - 1 + detailedProjects.length) % detailedProjects.length];
  const nextProject = detailedProjects[(currentIdx + 1) % detailedProjects.length];

  return (
    <div className="min-h-screen pt-28 pb-24 px-4 sm:px-6 lg:px-8">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="max-w-5xl mx-auto space-y-10"
      >
        {/* Top Back Navigation */}
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <Link
            to="/projects"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#fffdf8] border border-[#0a3d2e]/20 text-xs font-semibold text-[#0a3d2e] hover:bg-[#0a3d2e] hover:text-[#F8E7C9] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to All Projects</span>
          </Link>

          <span className="text-xs font-mono text-[#3d5a50]">
            Project 0{currentIdx + 1} / 0{detailedProjects.length}
          </span>
        </div>

        {/* Hero Summary Header */}
        <section className="rounded-3xl bg-[#fffdf8] border border-[#0a3d2e]/20 p-6 sm:p-10 space-y-6 shadow-sm">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="px-3.5 py-1 rounded-full bg-[#0a3d2e] text-[#F8E7C9] text-xs font-medium">
              {project.category}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/35 text-[#132a22] text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-[#0a3d2e]" />
              {project.impactMetric}
            </span>
            <span className="inline-flex items-center gap-1 text-xs text-[#3d5a50] font-medium">
              <UserCheck className="w-3.5 h-3.5 text-[#0a3d2e]" />
              {project.role}
            </span>
            <span className="inline-flex items-center gap-1 text-xs text-[#3d5a50] font-medium">
              <Calendar className="w-3.5 h-3.5 text-[#0a3d2e]" />
              {project.year}
            </span>
          </div>

          <div>
            <h1 className="text-3xl sm:text-5xl font-medium text-[#132a22] tracking-tight">
              {project.icon} {project.title}
            </h1>
            <p className="text-base sm:text-lg font-semibold text-emerald-800 mt-1.5">
              {project.subtitle}
            </p>
          </div>

          <p className="text-sm sm:text-base text-[#2a453c] leading-relaxed">
            {project.longDescription}
          </p>

          {/* Key Highlights Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            {project.highlights.map((h) => (
              <div
                key={h.label}
                className="rounded-2xl bg-[#F8E7C9]/55 border border-[#0a3d2e]/15 p-4"
              >
                <div className="text-xl font-semibold text-[#0a3d2e]">{h.value}</div>
                <div className="text-xs font-medium text-[#3d5a50] mt-0.5">{h.label}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Animated Interactive Dashboard Showcase */}
        <section className="rounded-3xl overflow-hidden border-2 border-[#0a3d2e]/20 shadow-lg bg-[#0b1914]">
          <div className="px-5 py-3 border-b border-white/10 flex items-center justify-between text-[11px] font-mono text-[#F8E7C9]/75">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-400/80" />
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
              <span className="ml-2">{project.title} · Interactive Product Preview</span>
            </div>
            <span className="text-amber-300">{project.year}</span>
          </div>
          <div className="project-svg-modal">
            <ProjectVisual project={project} />
          </div>
        </section>

        {/* Problem vs Solution */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-3xl bg-[#fffdf8] border border-[#0a3d2e]/20 p-6 sm:p-8 space-y-2.5 shadow-sm">
            <div className="text-xs font-mono font-semibold uppercase tracking-widest text-amber-700">
              01 · Problem Statement
            </div>
            <h2 className="text-xl font-medium text-[#132a22]">The Challenge</h2>
            <p className="text-sm sm:text-base text-[#2a453c] leading-relaxed">
              {project.problem}
            </p>
          </div>

          <div className="rounded-3xl bg-[#fffdf8] border border-[#0a3d2e]/20 p-6 sm:p-8 space-y-2.5 shadow-sm">
            <div className="text-xs font-mono font-semibold uppercase tracking-widest text-emerald-800">
              02 · Engineering Solution
            </div>
            <h2 className="text-xl font-medium text-[#132a22]">How It Was Built</h2>
            <p className="text-sm sm:text-base text-[#2a453c] leading-relaxed">
              {project.solution}
            </p>
          </div>
        </section>

        {/* Key Delivered Features */}
        <section className="rounded-3xl bg-[#fffdf8] border border-[#0a3d2e]/20 p-6 sm:p-8 space-y-5 shadow-sm">
          <h2 className="text-xl font-medium text-[#132a22] flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#0a3d2e]" />
            Key Features & Capabilities
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {project.features.map((feat) => (
              <div
                key={feat}
                className="flex items-start gap-3 rounded-2xl bg-[#F8E7C9]/45 border border-[#0a3d2e]/15 p-4"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-700 mt-0.5 shrink-0" />
                <span className="text-sm font-medium text-[#132a22] leading-relaxed">{feat}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Full Tech Stack */}
        <section className="rounded-3xl bg-[#0a3d2e] text-[#F8E7C9] p-6 sm:p-8 space-y-4">
          <h2 className="text-lg font-medium text-white flex items-center gap-2">
            <Code2 className="w-5 h-5 text-amber-300" />
            Technologies Used
          </h2>
          <div className="flex flex-wrap gap-2.5">
            {project.tech.map((tech) => (
              <span
                key={tech}
                className="px-4 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs sm:text-sm font-medium text-white"
              >
                {tech}
              </span>
            ))}
          </div>
        </section>

        {/* Previous / Next Project Switcher */}
        <nav
          aria-label="More projects"
          className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2"
        >
          <Link
            to={`/projects/${getProjectSlug(prevProject.title)}`}
            className="rounded-2xl bg-[#fffdf8] border border-[#0a3d2e]/20 p-5 hover:border-[#0a3d2e] transition-colors flex items-center gap-4"
          >
            <ArrowLeft className="w-5 h-5 text-[#0a3d2e] shrink-0" />
            <div className="min-w-0">
              <div className="text-[11px] font-mono uppercase text-[#3d5a50]">Previous Project</div>
              <div className="text-base font-semibold text-[#132a22] truncate">
                {prevProject.icon} {prevProject.title}
              </div>
            </div>
          </Link>

          <Link
            to={`/projects/${getProjectSlug(nextProject.title)}`}
            className="rounded-2xl bg-[#fffdf8] border border-[#0a3d2e]/20 p-5 hover:border-[#0a3d2e] transition-colors flex items-center justify-between gap-4 text-right"
          >
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-mono uppercase text-[#3d5a50]">Next Project</div>
              <div className="text-base font-semibold text-[#132a22] truncate">
                {nextProject.icon} {nextProject.title}
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-[#0a3d2e] shrink-0" />
          </Link>
        </nav>
      </motion.div>
    </div>
  );
}
