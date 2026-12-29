import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowDown, ArrowRight, Globe, Sparkles } from 'lucide-react';
import { detailedProjects, getProjectSlug } from '../constants/portfolioData';
import { ProjectVisual } from '../components/ProjectSvgPreview';
import AnimatedCursiveTitle from '../components/AnimatedCursiveTitle';
import '../components/project-views.css';
import projectsHeroCutout from '../assets/projects-hero-cutout.webp';
import castackLogo from '../assets/castack.webp';
import maskImage from '../assets/mask.webp';

const cursiveRoles = [
  'Product Designer',
  'UI/UX Designer',
  'Software Developer',
];

export default function ProjectsPage() {
  const scrollToGallery = () => {
    document.getElementById('projects-gallery')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen pt-20 pb-24 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-16">
        {/* ── Clean Projects Hero Banner with Transparent PNG Cutout ── */}
        <section className="relative rounded-3xl bg-[#F8E7C9]/95 overflow-hidden px-4 sm:px-8 lg:px-12 py-6 lg:py-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-8 items-center">
            {/* Left Copy & Animated Cursive Roles */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.55, ease: 'easeOut' }}
              className="order-2 lg:order-1 lg:col-span-6 space-y-4 lg:space-y-5 text-left"
            >
              

              <AnimatedCursiveTitle
                lead="Thoughtful builds crafted as a"
                roles={cursiveRoles}
              />

              <p className="hidden md:block text-sm sm:text-base text-[#3d5a50] max-w-xl leading-relaxed">
                From sketching wireframe flows to deploying full-stack SaaS, e-commerce, and
                AI voice platforms — explore each product step by step below.
              </p>

              {/* Subtle Role Pills */}
              <div className="flex flex-wrap gap-2 pt-1">
                {cursiveRoles.map((role) => (
                  <span
                    key={role}
                    className="px-3 py-1 rounded-full bg-white/70 border border-[#0a3d2e]/15 text-xs font-medium text-[#0a3d2e]"
                  >
                    {role}
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={scrollToGallery}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#0a3d2e] hover:bg-[#06261d] text-[#F8E7C9] text-xs font-semibold uppercase tracking-wider shadow-md transition-all cursor-pointer"
                >
                  <span>Explore Projects</span>
                  <ArrowDown className="w-4 h-4" />
                </button>
                <Link
                  to="/contact"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-amber-400 hover:bg-amber-300 text-[#132a22] text-xs font-semibold uppercase tracking-wider shadow-sm transition-all"
                >
                  <span>Start a Project</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </motion.div>

            {/* Right Clean Transparent PNG Cutout */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.15, ease: 'easeOut' }}
              className="order-1 lg:order-2 lg:col-span-6 flex items-center justify-center"
            >
              <div className="relative w-full max-w-[560px] flex items-center justify-center">
                <div
                  className="absolute bottom-2 w-4/5 h-8 bg-[#0a3d2e]/15 rounded-full blur-xl pointer-events-none"
                  aria-hidden="true"
                />
                <img
                  src={projectsHeroCutout}
                  alt="MD Safik sketching UI wireframes next to laptop, plant, and code mug"
                  loading="eager"
                  fetchPriority="high"
                  decoding="async"
                  className="relative z-10 w-full h-auto object-contain block select-none drop-shadow-lg"
                />
              </div>
            </motion.div>
          </div>
        </section>

        {/* ── Alternating Left / Right Project Rows ── */}
        <section id="projects-gallery" className="max-w-6xl mx-auto space-y-14 sm:space-y-20">
          {detailedProjects.map((project, index) => {
            const isReversed = index % 2 === 1;
            const slug = getProjectSlug(project.title);

            return (
              <motion.article
                key={project.id}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.45, ease: 'easeOut' }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center rounded-3xl bg-[#fffdf8]/90 border border-[#0a3d2e]/15 p-5 sm:p-8 shadow-sm hover:shadow-md transition-shadow"
              >
                {/* Animated Dashboard Visual */}
                <div
                  className={`lg:col-span-6 ${
                    isReversed ? 'lg:order-2' : 'lg:order-1'
                  }`}
                >
                  <Link
                    to={`/projects/${slug}`}
                    aria-label={`Read more about ${project.title}`}
                    className="block rounded-2xl overflow-hidden border border-[#0a3d2e]/20 shadow-sm hover:border-[#0a3d2e]/45 transition-colors"
                  >
                    <ProjectVisual project={project} />
                  </Link>
                </div>

                {/* Project Content */}
                <div
                  className={`lg:col-span-6 space-y-4 ${
                    isReversed ? 'lg:order-1' : 'lg:order-2'
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-xs font-mono font-semibold text-[#0a3d2e] bg-[#F8E7C9] px-3 py-1 rounded-full border border-[#0a3d2e]/15">
                      0{index + 1} · {project.category}
                    </span>
                    <span className="text-xs font-medium text-[#3d5a50]">
                      {project.year}
                    </span>
                  </div>

                  <div>
                    <h2 className="text-2xl sm:text-3xl font-medium text-[#132a22] tracking-tight">
                      {project.icon} {project.title}
                    </h2>
                    <p className="text-sm font-semibold text-emerald-800 mt-1">
                      {project.subtitle}
                    </p>
                  </div>

                  <p className="text-sm sm:text-base text-[#2a453c] leading-relaxed">
                    {project.description}
                  </p>

                  <div className="flex flex-wrap gap-2 pt-1">
                    {project.tech.slice(0, 5).map((tech) => (
                      <span
                        key={tech}
                        className="px-3 py-1 rounded-full bg-[#0a3d2e]/8 border border-[#0a3d2e]/15 text-xs font-medium text-[#0a3d2e]"
                      >
                        {tech}
                      </span>
                    ))}
                    {project.tech.length > 5 && (
                      <span className="px-3 py-1 rounded-full bg-[#F8E7C9]/70 text-xs text-[#3d5a50]">
                        +{project.tech.length - 5}
                      </span>
                    )}
                  </div>

                  <div className="pt-2">
                    <Link
                      to={`/projects/${slug}`}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#0a3d2e] hover:bg-[#06261d] text-[#F8E7C9] text-xs font-semibold uppercase tracking-wider shadow-sm transition-all hover:gap-3"
                    >
                      <span>Read More</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </section>

        {/* ── Castack Venture Strip ── */}
        <section className="max-w-6xl mx-auto rounded-3xl bg-[#0a3d2e] text-[#F8E7C9] p-8 md:p-10 shadow-lg">
          <div className="flex flex-col md:flex-row items-center gap-8">
            <div className="relative h-[180px] w-[180px] shrink-0">
              <div
                className="h-full w-full"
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

            <div className="flex-1 text-center md:text-left space-y-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-amber-300">
                <Sparkles className="w-3.5 h-3.5" />
                Studio & Venture
              </span>
              <h2 className="text-2xl sm:text-3xl font-medium text-white">
                Building the Future at Castack
              </h2>
              <p className="text-sm sm:text-base text-[#F8E7C9]/85 leading-relaxed max-w-2xl">
                Through Castack.in, I collaborate on scalable SaaS products, web platforms, and
                AI automations built for real business impact.
              </p>
              <a
                href="https://castack.in"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-amber-400 hover:bg-amber-300 text-[#132a22] px-6 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider transition-colors"
              >
                <Globe className="w-4 h-4" />
                <span>Visit Castack.in</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
