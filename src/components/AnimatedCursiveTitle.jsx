import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

/**
 * Renders a cursive hero heading with a cycling role highlight.
 */
export default function AnimatedCursiveTitle({ lead, roles }) {
  const [roleIndex, setRoleIndex] = useState(0);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const timer = setInterval(() => {
      setRoleIndex((prev) => (prev + 1) % roles.length);
    }, 2600);
    return () => clearInterval(timer);
  }, [roles.length]);

  const currentRole = roles[roleIndex];

  return (
    <h1 className="font-cursive-lead text-3xl sm:text-4xl lg:text-[2.75rem] font-normal text-[#132a22] leading-[1.35]">
      <span>{lead} </span>
      <span className="relative inline-block">
        <AnimatePresence mode="wait">
          <motion.span
            key={currentRole}
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="font-cursive-role inline-block text-3xl sm:text-4xl text-[#0a3d2e] underline decoration-amber-400 decoration-2 underline-offset-8"
          >
            {currentRole}
          </motion.span>
        </AnimatePresence>
      </span>
    </h1>
  );
}
