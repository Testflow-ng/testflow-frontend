import { useEffect, useRef, useState } from 'react';
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';

/**
 * Counts up to `value` the first time it is scrolled into view. Renders a `<b>` so it can
 * sit inside headline markup, and shows the final number straight away under reduced motion.
 */
export function Counter({ value, suffix = '', duration = 1.2, className }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  // No observer (old browser, or a test environment) means the final number shows at once.
  const [seen, setSeen] = useState(() => typeof IntersectionObserver === 'undefined');
  const [shown, setShown] = useState(() => (reduce ? value : 0));

  useEffect(() => {
    const node = ref.current;
    if (!node || seen) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setSeen(true);
          observer.disconnect();
        }
      },
      { rootMargin: '0px 0px -10% 0px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [seen]);

  useEffect(() => {
    if (!seen || reduce) return undefined;
    const controls = animate(0, value, {
      duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setShown(Math.round(v)),
    });
    return () => controls.stop();
  }, [seen, reduce, value, duration]);

  return (
    <b ref={ref} className={className}>
      {shown}
      {suffix}
    </b>
  );
}

/**
 * Thin progress line at the very top of the page. Reads the document scroll, not a
 * section, so it also tells you how long the page is before you start.
 */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.28 });
  const reduce = useReducedMotion();
  if (reduce) return null;
  return <motion.div className="hm-progress" style={{ scaleX }} aria-hidden="true" />;
}

/**
 * Headline reveal: every word rises out of a clipped line, one after another. Words in
 * `accent` parts keep the italic serif treatment. Reduced motion shows the text at once.
 */
export function SplitHeading({ parts, className, delay = 0 }) {
  const reduce = useReducedMotion();
  const words = parts.flatMap((part, partIndex) =>
    part.text
      .split(' ')
      .filter(Boolean)
      .map((word, wordIndex) => ({ word, accent: Boolean(part.accent), key: `${partIndex}-${wordIndex}` })),
  );

  return (
    <span className={className}>
      {words.map(({ word, accent, key }, i) => (
        <span className="hm-word" key={key}>
          <motion.span
            className={accent ? 'hm-word-inner is-accent' : 'hm-word-inner'}
            initial={reduce ? false : { y: '108%', opacity: 0 }}
            animate={{ y: '0%', opacity: 1 }}
            transition={{ duration: 0.85, delay: delay + i * 0.045, ease: [0.16, 1, 0.3, 1] }}
          >
            {word}
          </motion.span>
          {' '}
        </span>
      ))}
    </span>
  );
}

/** Pointer-following pull on a small element (CTAs). Desktop pointers only; no motion when reduced. */
export function Magnetic({ children, strength = 14, className }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const x = useSpring(useMotionValue(0), { stiffness: 220, damping: 18, mass: 0.35 });
  const y = useSpring(useMotionValue(0), { stiffness: 220, damping: 18, mass: 0.35 });

  const onMove = (event) => {
    if (reduce || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = (event.clientX - (rect.left + rect.width / 2)) / rect.width;
    const dy = (event.clientY - (rect.top + rect.height / 2)) / rect.height;
    x.set(dx * strength);
    y.set(dy * strength);
  };
  const onLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      ref={ref}
      className={className}
      style={{ x, y, display: 'inline-flex' }}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
    >
      {children}
    </motion.div>
  );
}

/** A card that leans towards the pointer. Used sparingly: course cards and the dark panel tiles. */
export function Tilt({ children, className, max = 6 }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const rx = useSpring(useMotionValue(0), { stiffness: 180, damping: 16 });
  const ry = useSpring(useMotionValue(0), { stiffness: 180, damping: 16 });

  const onMove = (event) => {
    if (reduce || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width - 0.5;
    const py = (event.clientY - rect.top) / rect.height - 0.5;
    ry.set(px * max * 2);
    rx.set(-py * max * 2);
  };
  const reset = () => {
    rx.set(0);
    ry.set(0);
  };

  return (
    <motion.div
      ref={ref}
      className={className}
      style={{ rotateX: rx, rotateY: ry, transformPerspective: 900 }}
      onPointerMove={onMove}
      onPointerLeave={reset}
    >
      {children}
    </motion.div>
  );
}

/** Depth on scroll: children drift at a different speed than the page. */
export function Parallax({ children, className, distance = 56 }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], [distance, -distance]);
  const smooth = useSpring(y, { stiffness: 90, damping: 26, mass: 0.4 });
  return (
    <motion.div ref={ref} className={className} style={reduce ? undefined : { y: smooth }}>
      {children}
    </motion.div>
  );
}
