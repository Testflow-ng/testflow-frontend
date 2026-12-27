import { useEffect, useState } from 'react';
import {
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'framer-motion';

/**
 * Reads the hero's own scroll and returns styles for the console: it starts tilted back
 * like a paper on a desk, then flattens and settles as you scroll. `null` when reduced.
 */
export function useHeroStage(ref) {
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const rotateX = useTransform(scrollYProgress, [0, 0.55], [9, 0]);
  const scale = useTransform(scrollYProgress, [0, 0.55], [0.955, 1]);
  const y = useTransform(scrollYProgress, [0, 0.55], [34, 0]);
  const copyOpacity = useTransform(scrollYProgress, [0, 0.45], [1, 0.55]);
  const copyY = useTransform(scrollYProgress, [0, 0.45], [0, -30]);
  if (reduce) return null;
  return { rotateX, scale, y, copyOpacity, copyY };
}

/** Mouse spotlight for a dark surface: writes --mx/--my for CSS to paint a soft radial. */
export function useSpotlight() {
  const mx = useMotionValue(50);
  const my = useMotionValue(30);
  const background = useMotionTemplate`radial-gradient(420px circle at ${mx}% ${my}%, rgba(214, 232, 124, 0.14), transparent 60%)`;
  const onPointerMove = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    mx.set(((event.clientX - rect.left) / rect.width) * 100);
    my.set(((event.clientY - rect.top) / rect.height) * 100);
  };
  return { background, onPointerMove };
}

/**
 * A live clock for the exam-mock surfaces: counts down a fixed number of seconds and
 * stops at zero. Purely decorative (the faces are `aria-hidden`), so it never announces.
 */
export function useCountdown(seconds) {
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    const id = setInterval(() => setLeft((v) => (v > 0 ? v - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, []);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(Math.floor(left / 60))}:${pad(left % 60)}`;
}
