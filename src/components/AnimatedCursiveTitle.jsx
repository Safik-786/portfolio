import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

/**
 * Renders a clean one-line 3xl font-medium heading with a cycling role highlight.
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
    <h1 className="text-2xl sm:text-3xl font-medium text-[#132a22] tracking-tight leading-snug">
      <span>{lead} </span>
      <span className="relative inline-block">
        <AnimatePresence mode="wait">
          <motion.span
            key={currentRole}
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="inline-block text-[#0a3d2e] underline decoration-amber-400 decoration-2 underline-offset-4"
          >
            {currentRole}
          </motion.span>
        </AnimatePresence>
      </span>
    </h1>
  );
}
