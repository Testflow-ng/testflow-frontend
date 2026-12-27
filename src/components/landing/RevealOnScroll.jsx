import { useEffect, useRef, useState } from 'react';
import { cn } from '../../utils/cn.js';

/**
 * Fades and lifts its children the first time they scroll into view. The transition
 * itself lives in CSS (`.tf-reveal`), so `prefers-reduced-motion` disables it without
 * JavaScript having to know. `delay` staggers siblings in milliseconds.
 */
function RevealOnScroll({ as: Tag = 'div', delay = 0, className, children, ...rest }) {
  const ref = useRef(null);
  // No observer (old browser, or a test environment) means the content is visible straight away.
  const [shown, setShown] = useState(() => typeof IntersectionObserver === 'undefined');

  useEffect(() => {
    const node = ref.current;
    if (!node || shown) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          observer.disconnect();
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.06 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [shown]);

  return (
    <Tag ref={ref} className={cn('tf-reveal', shown && 'is-in', className)} style={{ '--d': `${delay}ms` }} {...rest}>
      {children}
    </Tag>
  );
}

export default RevealOnScroll;
