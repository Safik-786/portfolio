import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { FaLinkedin, FaGithub, FaInstagram, FaFacebook } from "react-icons/fa";
import { ArrowRight, Sparkles, Download, CheckCircle2, ArrowUpRight } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import heroCharacter from "../assets/hero-safik-cutout.webp";
import About from "./About";
import SkillSection from "./Skills";
import Experience from "./Experience";
import Projects from "./Projects";
import Roadmap from "./RoadMap";
import Footer from "./Footer";

const socialLinks = [
  { icon: <FaLinkedin className="w-5 h-5" />, href: "https://www.linkedin.com/in/mdsafik28/", label: "LinkedIn" },
  { icon: <FaGithub className="w-5 h-5" />, href: "https://github.com/safik-786", label: "GitHub" },
  { icon: <FaInstagram className="w-5 h-5" />, href: "https://www.instagram.com/saffix_28/", label: "Instagram" },
  { icon: <FaFacebook className="w-5 h-5" />, href: "https://www.facebook.com/safikmahammad.mahammad.3/", label: "Facebook" },
];

const phrases = [
  "Full Stack Developer",
  "Mobile App Developer",
  "React & Node.js Specialist",
  "UI/UX Architect",
  "Generative AI Integrator",
  "Product Architect",
];

function TypingEffect() {
  const [text, setText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [loopNum, setLoopNum] = useState(0);
  const [typingSpeed, setTypingSpeed] = useState(130);

  useEffect(() => {
    const handleTyping = () => {
      const currentPhrase = phrases[loopNum % phrases.length];

      if (isDeleting) {
        setText(currentPhrase.substring(0, text.length - 1));
        setTypingSpeed(45);
      } else {
        setText(currentPhrase.substring(0, text.length + 1));
        setTypingSpeed(130);
      }

      if (!isDeleting && text === currentPhrase) {
        setTimeout(() => setIsDeleting(true), 1800);
      } else if (isDeleting && text === "") {
        setIsDeleting(false);
        setLoopNum(loopNum + 1);
      }
    };

    const timer = setTimeout(handleTyping, typingSpeed);
    return () => clearTimeout(timer);
  }, [text, isDeleting, loopNum, typingSpeed]);

  return (
    <span className="font-medium text-[#0a3d2e] tracking-tight">
      {text}
      <span className="animate-pulse text-amber-600 font-normal ml-0.5">|</span>
    </span>
  );
}

export default function ProfilePage() {
  const prefersReducedMotion = useReducedMotion();

  const handleResumeDownload = () => {
    const link = document.createElement("a");
    link.href = "/resume.pdf";
    link.download = "MD_Safik_CV.pdf";
    link.click();
  };

  return (
    <>
    <section id="home" className="relative pt-20 pb-8 flex items-center justify-center overflow-hidden">
      {/* Container simulating the reference hero card */}
      <div className="w-full max-w-[2400px] mx-auto px-4 sm:px-6 lg:px-10 relative z-10">
        <div className="relative rounded-3xl bg-[#F8E7C9]/95 overflow-hidden">

          {/* Top Yellow/Amber Accent Chevrons (Matching reference) */}
          <div className="absolute top-4 left-12 hidden md:flex items-center gap-1.5 opacity-90 z-20">
            <span className="text-amber-500 font-medium text-xl tracking-tighter">‹‹‹‹</span>
          </div>

          {/* Left Vertical Chevron Decor */}
          <div className="absolute left-6 top-1/2 -translate-y-1/2 hidden lg:flex flex-col items-center gap-1 opacity-70 z-20">
            <div className="flex flex-col text-amber-600 font-medium text-sm leading-none rotate-90 tracking-tighter">
              <span>‹‹‹</span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center min-h-[500px] px-6 py-8 sm:px-10 sm:py-8 lg:px-14 lg:py-6 relative z-10">

            {/* Left 6 Columns: Text Content matching the reference layout */}
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.7, ease: [0.25, 0.46, 0.45, 0.94] }}
              className="order-2 lg:order-1 lg:col-span-6 flex flex-col justify-center space-y-4 sm:space-y-6 text-left"
            >
              {/* Clean One-Liner Hero Title */}
              <h1 className="font-cursive-lead text-3xl sm:text-4xl lg:text-[2.75rem] font-normal text-[#132a22] leading-[1.35]">
                Great Ideas to{' '}
                <span className="font-cursive-role text-3xl sm:text-4xl text-[#0a3d2e]">
                  Grow Your Projects
                </span>
                <span className="font-cursive-role text-3xl sm:text-4xl text-amber-500">!</span>
              </h1>

              {/* Dynamic Subheading with Typing Effect */}
              <div className="text-xl sm:text-2xl text-[#1e4537] flex flex-wrap sm:flex-nowrap items-center gap-2 font-medium">
                <span>I'm MD Safik —</span>
                <TypingEffect />
              </div>

              {/* Paragraph (Styled cleanly like the reference's 2-line intro) */}
              <p className="hidden md:block text-[#3d5a50] text-base sm:text-lg max-w-xl leading-relaxed font-normal">
                Crafting robust web applications, high-converting digital interfaces, and modern scalable solutions that transform ambitious ideas into reality.
              </p>

              {/* Feature Highlights Pills */}
              <div className="flex flex-wrap gap-2.5 pt-1">
                {["MERN Stack", "Next.js", "AI Integrations", "Clean Architecture"].map((item, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium bg-[#0a3d2e]/10 text-[#0a3d2e] border border-[#0a3d2e]/20"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                    {item}
                  </span>
                ))}
              </div>

              {/* CTA Buttons - Matching reference pill button style */}
              <div className="flex flex-wrap items-center gap-4 pt-3">
                <Link
                  to="/contact"
                  className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full font-medium text-sm uppercase tracking-wider text-[#132a22] bg-amber-400 hover:bg-amber-300 transition-all duration-300 shadow-md hover:shadow-lg hover:-translate-y-0.5 cursor-pointer"
                >
                  <span>Contact Us</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <button
                  onClick={handleResumeDownload}
                  className="inline-flex items-center gap-2 px-7 py-3 rounded-full font-medium text-sm text-[#0a3d2e] bg-[#0a3d2e]/10 hover:bg-[#0a3d2e] hover:text-[#F8E7C9] border border-[#0a3d2e]/30 transition-all duration-300 shadow-xs cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Resume</span>
                </button>
              </div>

              {/* Social Links Footer Strip */}
              <div className="flex items-center gap-4 pt-4 border-t border-[#0a3d2e]/15">
                <span className="text-xs font-medium uppercase tracking-wider text-[#3d5a50]">Follow Me:</span>
                <div className="flex items-center gap-3">
                  {socialLinks.map((item, index) => (
                    <a
                      key={index}
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 rounded-full text-[#0a3d2e] hover:bg-[#0a3d2e] hover:text-[#F8E7C9] transition-all duration-200"
                      aria-label={item.label}
                    >
                      {item.icon}
                    </a>
                  ))}
                </div>
              </div>
            </motion.div>

            {/* Right 6 Columns: Cropped transparent PNG character artwork */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2, ease: [0.25, 0.46, 0.45, 0.94] }}
              className="order-1 lg:order-2 lg:col-span-6 relative flex items-center justify-center"
            >
              {/* Static hero artwork */}
              <div className="relative w-full max-w-[620px] flex flex-col items-center justify-center">
                {/* Animated Scalloped Cloud Thought Bubble (positioned top-right without adding vertical space) */}
                <motion.div
                  initial={{ opacity: 0, y: -10, scale: 0.92 }}
                  animate={
                    prefersReducedMotion
                      ? { opacity: 1, y: 0, scale: 1 }
                      : { opacity: 1, y: [0, -6, 0], scale: 1 }
                  }
                  transition={
                    prefersReducedMotion
                      ? { duration: 0.4 }
                      : {
                          opacity: { duration: 0.5, delay: 0.35 },
                          scale: { duration: 0.5, delay: 0.35 },
                          y: { duration: 3.6, repeat: Infinity, ease: "easeInOut", delay: 0.6 },
                        }
                  }
                  whileHover={prefersReducedMotion ? undefined : { scale: 1.04, y: -4 }}
                  className="relative self-end -mb-4 sm:-mb-8 lg:mb-0 lg:absolute lg:top-0 lg:-right-12 z-20 w-[220px] sm:w-[250px]"
                >
                  <Link
                    to="/contact"
                    aria-label="Have any idea? Just drop me a message."
                    className="group block relative focus-visible:outline-2 focus-visible:outline-[#0a3d2e] rounded-3xl"
                  >
                    <svg
                      viewBox="0 0 360 250"
                      className="w-full h-auto overflow-visible drop-shadow-[0_14px_24px_rgba(10,61,46,0.14)]"
                      aria-hidden="true"
                    >
                      {/* Warm ambient glow behind cloud */}
                      <ellipse cx="188" cy="96" rx="145" ry="74" fill="#fbbf24" opacity="0.14" />

                      {/* Main Cloud Fill + Inner Rim Depth + Bold Forest Outline */}
                      <path
                        d="M 102 152 C 56 154, 24 124, 38 92 C 26 58, 64 28, 104 42 C 122 14, 174 12, 196 36 C 228 12, 284 24, 290 60 C 330 66, 342 106, 316 132 C 324 160, 286 178, 250 166 C 226 184, 178 182, 160 164 C 134 178, 104 168, 102 152 Z"
                        fill="#fffdf8"
                        stroke="#0a3d2e"
                        strokeWidth="6.5"
                        strokeLinejoin="round"
                      />
                      {/* Subtle inner shadow rim matching reference cloud */}
                      <path
                        d="M 104 147 C 62 149, 32 122, 45 92 C 34 62, 69 34, 106 47 C 123 21, 171 19, 194 42 C 224 19, 277 30, 283 63 C 320 69, 331 104, 308 128 C 315 153, 281 170, 248 159 C 225 176, 180 174, 162 157 C 137 170, 108 162, 104 147 Z"
                        fill="none"
                        stroke="#0a3d2e"
                        strokeOpacity="0.14"
                        strokeWidth="4"
                        strokeLinejoin="round"
                      />

                      {/* Descending Oval Thought Trail Dots (angled down-left toward character) */}
                      <motion.g
                        animate={prefersReducedMotion ? undefined : { y: [0, -3, 0] }}
                        transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut", delay: 0.2 }}
                      >
                        <ellipse
                          cx="148"
                          cy="196"
                          rx="20"
                          ry="13"
                          fill="#fffdf8"
                          stroke="#0a3d2e"
                          strokeWidth="5.5"
                        />
                        <ellipse
                          cx="148"
                          cy="196"
                          rx="16"
                          ry="9.5"
                          fill="none"
                          stroke="#0a3d2e"
                          strokeOpacity="0.15"
                          strokeWidth="2.5"
                        />
                      </motion.g>

                      <motion.g
                        animate={prefersReducedMotion ? undefined : { y: [0, -2, 0] }}
                        transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut", delay: 0.45 }}
                      >
                        <ellipse
                          cx="112"
                          cy="227"
                          rx="12.5"
                          ry="8"
                          fill="#fffdf8"
                          stroke="#0a3d2e"
                          strokeWidth="5"
                        />
                      </motion.g>
                    </svg>

                    {/* Crisp Copy Centered Inside Cloud */}
                    <div className="absolute inset-x-0 top-0 h-[72%] flex flex-col items-center justify-center text-center px-8 pointer-events-none">
                      
                      <div className="text-sm sm:text-base font-semibold text-[#132a22] leading-tight">
                        Have any idea?
                      </div>
                      <div className="text-[11px] sm:text-xs font-medium text-[#3d5a50] mt-0.5 inline-flex items-center gap-0.5 group-hover:text-[#0a3d2e] transition-colors">
                        <span>Just drop me a message.</span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-[#0a3d2e] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                      </div>
                    </div>
                  </Link>
                </motion.div>

                <div className="relative w-full flex items-center justify-center">
                  <div className="absolute -bottom-2 w-4/5 h-8 bg-[#0a3d2e]/15 rounded-full blur-xl pointer-events-none" />
                  <img
                    src={heroCharacter}
                    alt="MD Safik working on a MacBook, seated in an orange beanbag with coffee mug and plant"
                    width={880}
                    height={874}
                    loading="eager"
                    fetchPriority="high"
                    decoding="async"
                    className="relative z-10 w-full h-auto object-contain block select-none drop-shadow-xl"
                  />
                </div>

                {/* Floating Micro Badge */}
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.7 }}
                  className="mt-3 z-20 bg-white/95 backdrop-blur-sm border border-[#0a3d2e]/20 px-3.5 py-2 rounded-xl shadow-lg flex items-center gap-2"
                >
                  <div className="w-8 h-8 rounded-lg bg-[#0a3d2e] flex items-center justify-center text-[#F8E7C9]">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-[11px] font-medium text-[#0a3d2e]">Available for Work</div>
                    <div className="text-[10px] text-[#3d5a50] font-medium">Remote / Freelance</div>
                  </div>
                </motion.div>
              </div>
            </motion.div>

          </div>
        </div>
      </div>
    </section>

    {/* Full Portfolio Overview Sections on Home Page */}
    <About embedded />
    <SkillSection embedded />
    <Experience embedded />
    <Projects embedded />
    <Roadmap embedded />
    <Footer embedded />
    </>
  );
}
