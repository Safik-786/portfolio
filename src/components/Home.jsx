import React, { useState, useEffect } from "react";
import { FaLinkedin, FaGithub, FaInstagram, FaFacebook } from "react-icons/fa";
import { ArrowRight, Sparkles, Download, MessageSquareCode, CheckCircle2 } from "lucide-react";
import { motion } from "framer-motion";
import heroCharacter from "../assets/hero_character.png";

const socialLinks = [
  { icon: <FaLinkedin className="w-5 h-5" />, href: "https://www.linkedin.com/in/mdsafik28/", label: "LinkedIn" },
  { icon: <FaGithub className="w-5 h-5" />, href: "https://github.com/safik-786", label: "GitHub" },
  { icon: <FaInstagram className="w-5 h-5" />, href: "https://www.instagram.com/saffix_28/", label: "Instagram" },
  { icon: <FaFacebook className="w-5 h-5" />, href: "https://www.facebook.com/safikmahammad.mahammad.3/", label: "Facebook" },
];

const phrases = [
  "Full Stack Developer",
  "React & Node.js Specialist",
  "UI/UX Architect",
  "Generative AI Integrator"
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
    <span className="font-bold text-[#0a3d2e] tracking-tight">
      {text}
      <span className="animate-pulse text-amber-600 font-normal ml-0.5">|</span>
    </span>
  );
}

export default function ProfilePage() {
  const handleResumeDownload = () => {
    const link = document.createElement("a");
    link.href = "/resume.pdf";
    link.download = "MD_Safik_CV.pdf";
    link.click();
  };

  return (
    <section id="home" className="relative min-h-[92vh] pt-24 pb-16 flex items-center justify-center overflow-hidden">
      {/* Container simulating the reference hero card */}
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="relative rounded-3xl bg-[#F8E7C9]/95 border-2 border-[#0a3d2e]/15 shadow-[0_20px_50px_rgba(10,61,46,0.08)] overflow-hidden">
          
          {/* Top Yellow/Amber Accent Chevrons (Matching reference) */}
          <div className="absolute top-6 left-12 hidden md:flex items-center gap-1.5 opacity-90 z-20">
            <span className="text-amber-500 font-black text-xl tracking-tighter">‹‹‹‹</span>
          </div>

          {/* Left Vertical Chevron Decor */}
          <div className="absolute left-6 top-1/2 -translate-y-1/2 hidden lg:flex flex-col items-center gap-1 opacity-70 z-20">
            <div className="flex flex-col text-amber-600 font-extrabold text-sm leading-none rotate-90 tracking-tighter">
              <span>‹‹‹</span>
            </div>
          </div>

          {/* Diagonal Corner Brand Accent (Matching reference orange wedge, in premium dark green) */}
          <div
            className="absolute -bottom-24 -right-24 w-96 h-96 pointer-events-none z-0 hidden md:block"
            style={{
              background: "linear-gradient(135deg, transparent 45%, #0a3d2e 45%)",
              opacity: 0.95
            }}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center min-h-[620px] p-6 sm:p-10 lg:p-14 relative z-10">
            
            {/* Left 7 Columns: Text Content matching the reference layout */}
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.7, ease: [0.25, 0.46, 0.45, 0.94] }}
              className="lg:col-span-7 flex flex-col justify-center space-y-6 text-left"
            >
              {/* Top Subtitle */}
              <div className="space-y-1">
                <span className="text-sm font-extrabold tracking-[0.25em] uppercase text-[#0a3d2e]">
                  Great Ideas To
                </span>

                {/* Big Headline with highlighted yellow/amber tag */}
                <h1 className="text-5xl sm:text-6xl md:text-7xl font-black text-[#132a22] tracking-tighter leading-[0.95] uppercase">
                  <span className="inline-block bg-amber-400 text-[#132a22] px-3 py-0.5 rounded-lg mr-3 shadow-xs">
                    GROW
                  </span>
                  <span className="inline-block text-[#0a3d2e]">
                    YOUR
                  </span>
                  <br />
                  <span className="inline-block text-[#132a22] mt-1">
                    PROJECTS<span className="text-amber-500">!</span>
                  </span>
                </h1>
              </div>

              {/* Dynamic Subheading with Typing Effect */}
              <div className="text-xl sm:text-2xl text-[#1e4537] flex items-center gap-2 font-medium">
                <span>I'm MD Safik —</span>
                <TypingEffect />
              </div>

              {/* Paragraph (Styled cleanly like the reference's 2-line intro) */}
              <p className="text-[#3d5a50] text-base sm:text-lg max-w-xl leading-relaxed font-normal">
                Crafting robust web applications, high-converting digital interfaces, and modern scalable solutions that transform ambitious ideas into reality.
              </p>

              {/* Feature Highlights Pills */}
              <div className="flex flex-wrap gap-2.5 pt-1">
                {["MERN Stack", "Next.js", "AI Integrations", "Clean Architecture"].map((item, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-[#0a3d2e]/10 text-[#0a3d2e] border border-[#0a3d2e]/20"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                    {item}
                  </span>
                ))}
              </div>

              {/* CTA Buttons - Matching reference pill button style */}
              <div className="flex flex-wrap items-center gap-4 pt-3">
                <a
                  href="#contact"
                  className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full font-extrabold text-sm uppercase tracking-wider text-[#132a22] bg-amber-400 hover:bg-amber-300 transition-all duration-300 shadow-md hover:shadow-lg hover:-translate-y-0.5 cursor-pointer"
                >
                  <span>Contact Us</span>
                  <ArrowRight className="w-4 h-4" />
                </a>

                <button
                  onClick={handleResumeDownload}
                  className="inline-flex items-center gap-2 px-7 py-3 rounded-full font-bold text-sm text-[#0a3d2e] bg-[#0a3d2e]/10 hover:bg-[#0a3d2e] hover:text-[#F8E7C9] border border-[#0a3d2e]/30 transition-all duration-300 shadow-xs cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Resume</span>
                </button>
              </div>

              {/* Social Links Footer Strip */}
              <div className="flex items-center gap-4 pt-4 border-t border-[#0a3d2e]/15">
                <span className="text-xs font-bold uppercase tracking-wider text-[#3d5a50]">Follow Me:</span>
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

            {/* Right 5 Columns: 3D Character lounging with macbook on flexible bean bag */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2, ease: [0.25, 0.46, 0.45, 0.94] }}
              className="lg:col-span-5 relative flex items-center justify-center"
            >
              {/* "Have an Idea or Project?" Speech Bubble - Exactly like the reference */}
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.5 }}
                className="absolute -top-4 right-8 sm:right-16 z-30"
              >
                <div className="relative bg-white/90 backdrop-blur-md px-5 py-3 rounded-2xl border-2 border-[#0a3d2e] shadow-md text-center">
                  <div className="flex items-center gap-1.5 justify-center mb-0.5">
                    <MessageSquareCode className="w-3.5 h-3.5 text-amber-600" />
                    <span className="text-xs font-black text-[#0a3d2e] tracking-tight">Have an Idea</span>
                  </div>
                  <span className="text-[11px] font-bold text-[#132a22]">or Project?</span>
                  
                  {/* Little speech tail */}
                  <div className="absolute -bottom-2 right-8 w-3 h-3 bg-white border-r-2 border-b-2 border-[#0a3d2e] rotate-45" />
                </div>
              </motion.div>

              {/* Character Cutout Container */}
              <div className="relative w-full max-w-[460px] flex items-center justify-center">
                {/* Subtle soft grounding shadow */}
                <div className="absolute -bottom-2 w-3/4 h-8 bg-[#0a3d2e]/15 rounded-full blur-xl pointer-events-none" />

                <motion.img
                  src={heroCharacter}
                  alt="MD Safik working on Macbook lounging on bean bag"
                  className="w-full h-auto object-contain drop-shadow-xl relative z-10 select-none"
                  whileHover={{ scale: 1.02 }}
                  transition={{ type: "spring", stiffness: 200, damping: 20 }}
                />

                {/* Floating Micro Badge */}
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.7 }}
                  className="absolute bottom-6 left-2 sm:-left-4 z-20 bg-white/95 backdrop-blur-sm border border-[#0a3d2e]/20 px-3.5 py-2 rounded-xl shadow-lg flex items-center gap-2"
                >
                  <div className="w-8 h-8 rounded-lg bg-[#0a3d2e] flex items-center justify-center text-[#F8E7C9]">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-[11px] font-extrabold text-[#0a3d2e]">Available for Work</div>
                    <div className="text-[10px] text-[#3d5a50] font-medium">Remote / Freelance</div>
                  </div>
                </motion.div>
              </div>
            </motion.div>

          </div>
        </div>
      </div>
    </section>
  );
}
