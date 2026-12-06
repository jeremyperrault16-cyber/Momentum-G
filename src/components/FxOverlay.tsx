import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';

export interface FloatingPop {
  id: number;
  label: string;
  tone?: 'emerald' | 'cyan' | 'warm' | 'purple';
  x: number;
  y: number;
}

export interface SparkBurst {
  id: number;
  x: number;
  y: number;
  count: number;
}

const TONE_COLOR: Record<NonNullable<FloatingPop['tone']>, string> = {
  emerald: 'var(--accent-2)',
  cyan: 'var(--accent)',
  warm: 'var(--warm)',
  purple: 'var(--purple)',
};

const SPARK_COLORS = ['#34d399', '#38bdf8', '#fbbf24', '#a78bfa', '#f8fafc'];

export const FxOverlay: React.FC<{
  pops: FloatingPop[];
  bursts: SparkBurst[];
}> = ({ pops, bursts }) => {
  return (
    <div className="pointer-events-none fixed inset-0 z-[70] overflow-hidden" aria-hidden="true">
      <AnimatePresence>
        {pops.map((p) => (
          <motion.div
            key={p.id}
            initial={{ opacity: 0, y: 8, scale: 0.75 }}
            animate={{ opacity: [0, 1, 1, 0], y: -54, scale: [0.75, 1.08, 1, 0.94] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
            style={{
              left: p.x,
              top: p.y,
              color: TONE_COLOR[p.tone || 'emerald'],
            }}
            className="font-mono-num fixed -translate-x-1/2 whitespace-nowrap text-sm font-extrabold drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]"
          >
            {p.label}
          </motion.div>
        ))}
      </AnimatePresence>

      <AnimatePresence>
        {bursts.map((b) => (
          <div key={b.id} className="fixed" style={{ left: b.x, top: b.y }}>
            {Array.from({ length: b.count }).map((_, i) => {
              const angle = (Math.PI * 2 * i) / b.count + (i % 2 === 0 ? 0.12 : -0.12);
              const dist = 48 + ((i * 29) % 58);
              const dx = Math.cos(angle) * dist;
              const dy = Math.sin(angle) * dist - 12;
              return (
                <motion.span
                  key={i}
                  initial={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                  animate={{ opacity: 0, x: dx, y: dy, scale: 0.2 }}
                  transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
                  style={{ backgroundColor: SPARK_COLORS[i % SPARK_COLORS.length] }}
                  className="absolute h-1.5 w-1.5 rounded-full"
                />
              );
            })}
          </div>
        ))}
      </AnimatePresence>
    </div>
  );
};

export const AnimatedNumber: React.FC<{
  value: number;
  formatter?: (n: number) => string;
  duration?: number;
}> = ({ value, formatter = (n) => Math.round(n).toLocaleString(), duration = 360 }) => {
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const from = prevRef.current;
    const to = value;
    prevRef.current = to;
    if (from === to) {
      setDisplay(to);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(from + (to - from) * eased);
      if (t < 1) raf = requestAnimationFrame(tick);
      else setDisplay(to);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);

  return <>{formatter(display)}</>;
};
