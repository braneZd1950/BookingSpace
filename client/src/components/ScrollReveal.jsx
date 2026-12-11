import { useEffect, useRef, useState } from 'react';
import './ScrollReveal.scss';

/**
 * Fades a block in while it sits in view and back out when it leaves.
 * Transform is not applied on the observed node — that used to fight
 * IntersectionObserver (layout/intersection feedback → tab freeze after HMR).
 */
export default function ScrollReveal({
  as: Tag = 'section',
  className = '',
  children,
  ...rest
}) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setVisible(true);
      return undefined;
    }

    let frame = 0;
    let last = null;

    const observer = new IntersectionObserver(
      ([entry]) => {
        const next = entry.isIntersecting;
        if (next === last) return;
        last = next;
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => setVisible(next));
      },
      { root: null, rootMargin: '0px 0px -12% 0px', threshold: 0.12 },
    );

    observer.observe(node);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);

  const classes = ['home-reveal', visible ? 'is-in' : '', className].filter(Boolean).join(' ');

  return (
    <Tag ref={ref} className={classes} {...rest}>
      {children}
    </Tag>
  );
}
