import React, { useRef, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, useInView, useMotionValue, useReducedMotion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import maskImage from '../assets/mask.webp';
import { skills } from '../constants/experience';

const TechnicalArsenal = ({ embedded = false }) => {
  const containerRef = useRef(null);
  const inView = useInView(containerRef, { amount: .05 });
  const reduced = useReducedMotion();
  const active = inView && !reduced;
  const [viewportSize, setViewportSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const updateViewportSize = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        setViewportSize({
          width: rect.width,
          height: rect.height
        });
      }
    };

    updateViewportSize();
    window.addEventListener('resize', updateViewportSize);

    return () => {
      window.removeEventListener('resize', updateViewportSize);
    };
  }, []);

  return (
    <div className={`relative w-full max-w-6xl mx-auto ${embedded ? 'py-16' : 'pt-28 pb-16'} px-6`}>
      {/* Background Effects */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <motion.div
          className="absolute top-1/4 left-1/4 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl"
          animate={{
            scale: [1, 1.2, 1],
            opacity: [0.3, 0.5, 0.3],
          }}
          transition={{
            duration: 8,
            repeat: active ? Infinity : 0,
            ease: "easeInOut"
          }}
        />
        <motion.div
          className="absolute bottom-1/4 right-1/4 w-64 h-64 bg-[#0a3d2e]/10 rounded-full blur-3xl"
          animate={{
            scale: [1.2, 1, 1.2],
            opacity: [0.3, 0.5, 0.3],
          }}
          transition={{
            duration: 10,
            repeat: active ? Infinity : 0,
            ease: "easeInOut"
          }}
        />
      </div>

      {/* Header */}
      <motion.div
        initial={{ opacity: 0, x: -50 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6 }}
        className="mb-12 text-center relative z-10"
      >
        <h3 className="text-4xl font-medium text-[#0a3d2e] mb-3">Technical Arsenal</h3>
        <div className="w-24 h-1 bg-gradient-to-r from-[#0a3d2e] to-emerald-600 rounded-full mx-auto"></div>
        <p className="text-[#2a453c] mt-4 font-medium">Watch the tech logos float and interact within their container</p>
        {embedded && (
          <Link
            to="/experience#skills"
            className="inline-flex items-center gap-1.5 mt-4 px-4 py-1.5 rounded-full bg-[#0a3d2e] text-[#F8E7C9] text-xs font-medium hover:bg-[#06261d] transition-colors"
          >
            <span>Explore Full Skills Matrix & Stack Blueprint</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        )}
      </motion.div>

      {/* Floating Logos Container with Fixed Boundaries */}
      <div
        ref={containerRef}
        className="relative w-full h-[600px] rounded-2xl border-2 border-[#0a3d2e]/30 bg-[#F8E7C9]/60 backdrop-blur-xs overflow-hidden shadow-sm"
      >
        {skills.map((skill, index) => (
          <FloatingLogo
            key={`${skill.name}-${index}`}
            skill={skill}
            index={index}
            viewportSize={viewportSize}
            active={active}
          />
        ))}
      </div>
    </div>
  );
};

const FloatingLogo = ({ skill, index, viewportSize, active }) => {
  const IconComponent = skill.icon;
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const velocity = useRef({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const logoRef = useRef(null);
  const LOGO_SIZE = 60;
  useEffect(() => {
    if (viewportSize.width <= 0 || viewportSize.height <= 0) return;
    x.set(Math.random() * Math.max(0, viewportSize.width - LOGO_SIZE));
    y.set(Math.random() * Math.max(0, viewportSize.height - LOGO_SIZE));
    const angle = Math.random() * Math.PI * 2;
    velocity.current = { x: Math.cos(angle) * .65, y: Math.sin(angle) * .65 };
  }, [viewportSize, x, y]);
  // Motion values update transforms without triggering 12 React renders each frame.
  // Offscreen and reduced-motion states stop the physics completely.
  useEffect(() => {
    if (!active || isDragging || !viewportSize.width || !viewportSize.height) return;
    let id;
    const maxX = Math.max(0, viewportSize.width - LOGO_SIZE);
    const maxY = Math.max(0, viewportSize.height - LOGO_SIZE);
    function tick() {
      let nx = x.get() + velocity.current.x;
      let ny = y.get() + velocity.current.y;
      if (nx <= 0 || nx >= maxX) velocity.current.x *= -1;
      if (ny <= 0 || ny >= maxY) velocity.current.y *= -1;
      x.set(Math.max(0, Math.min(maxX, nx)));
      y.set(Math.max(0, Math.min(maxY, ny)));
      id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [active, isDragging, viewportSize, x, y]);
  const handleDragStart = () => setIsDragging(true);
  const handleDragEnd = (_event, info) => {
    x.set(Math.max(0, Math.min(Math.max(0, viewportSize.width - LOGO_SIZE), x.get())));
    y.set(Math.max(0, Math.min(Math.max(0, viewportSize.height - LOGO_SIZE), y.get())));
    velocity.current = { x: Math.max(-4, Math.min(4, info.velocity.x * .075)), y: Math.max(-4, Math.min(4, info.velocity.y * .075)) };
    setIsDragging(false);
  };
  return (
    <motion.div
      ref={logoRef}
      className="absolute cursor-grab active:cursor-grabbing z-20"
      style={{
        x,
        y,
        width: LOGO_SIZE,
        height: LOGO_SIZE
      }}
      drag
      dragConstraints={{
        left: 0,
        right: viewportSize.width - LOGO_SIZE,
        top: 0,
        bottom: viewportSize.height - LOGO_SIZE,
      }}
      dragElastic={0}
      dragMomentum={false}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      whileHover={{ scale: 1.2, zIndex: 30 }}
      whileTap={{ scale: 1.1 }}
      transition={{
        type: "spring",
        stiffness: 300,
        damping: 20
      }}
    >
      {/* Logo Container with Glass Effect */}
      <div className="relative group w-full h-full">
        {/* Glow Effect */}
        <div
          className="absolute inset-0 rounded-2xl blur-xl opacity-0 group-hover:opacity-70 transition-opacity duration-300"
          style={{
            background: skill.color ? `linear-gradient(135deg, ${skill.color.split(' ')[1]}, ${skill.color.split(' ')[3]})` : 'linear-gradient(135deg, #6366f1, #8b5cf6)'
          }}
        />

        {/* Glass Container */}
        <div className={`relative bg-gradient-to-br ${skill.color} p-1 rounded-2xl backdrop-blur-sm w-full h-full shadow-sm`}>
          {/* Main Logo Area */}
          <div
            className="relative bg-[#F8E7C9] rounded-xl w-full h-full flex items-center justify-center border border-[#0a3d2e]/20 group-hover:border-[#0a3d2e]/50 transition-all duration-300"
            style={{
              backgroundImage: `url(${maskImage})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              backgroundBlendMode: 'overlay'
            }}
          >
            {/* Icon */}
            <motion.div
              animate={{
                rotateZ: isDragging ? 0 : [0, 5, -5, 0],
                scale: isDragging ? 1.1 : 1
              }}
              transition={{
                duration: 4,
                repeat: active ? Infinity : 0,
                repeatType: "reverse",
                ease: "easeInOut"
              }}
            >
              <IconComponent
                className={`${skill.iconColor || 'text-white'} w-6 h-6 drop-shadow-2xl`}
              />
            </motion.div>

            {/* Tooltip on Hover */}
            {/* <div className="absolute -bottom-8 left-1/2 transform -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-40">
              <div className="bg-slate-800/90 backdrop-blur-sm text-white text-xs py-1 px-2 rounded-lg whitespace-nowrap border border-white/10">
                {skill.name}
                <div className="text-gray-400 text-xs capitalize">{skill.category}</div>
              </div>
            </div> */}
          </div>
        </div>

        {/* Drag Indicator */}
        <motion.div
          className="absolute -top-1 -right-1  rounded-full opacity-0 group-hover:opacity-100"
          animate={{
            scale: [1, 1.5, 1],
            opacity: [0.7, 1, 0.7],
          }}
          transition={{
            duration: 2,
            repeat: active ? Infinity : 0,
            ease: "easeInOut"
          }}
        />
      </div>

      {/* Motion Trail Effect */}
      {active && !isDragging && (
        <motion.div
          className="absolute inset-0 rounded-xl pointer-events-none"
          style={{
            background: skill.color ? `linear-gradient(135deg, ${skill.color.split(' ')[1]}30, ${skill.color.split(' ')[3]}30)` : 'linear-gradient(135deg, #6366f130, #8b5cf630)'
          }}
          animate={{
            opacity: [0, 0.3, 0],
            scale: [1, 1.2, 1],
          }}
          transition={{
            duration: 2,
            repeat: active ? Infinity : 0,
            delay: index * 0.2,
            ease: "easeOut"
          }}
        />
      )}
    </motion.div>
  );
};

export default TechnicalArsenal;