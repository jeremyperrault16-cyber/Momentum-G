import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';

export type FxTone = 'emerald' | 'cyan' | 'warm' | 'purple';

export interface FloatingPop {
  id: number;
  label: string;
  tone?: FxTone;
  x: number;
  y: number;
  major?: boolean;
}

export interface SparkBurst {
  id: number;
  x: number;
  y: number;
  count: number;
  tone?: FxTone;
  major?: boolean;
}

export interface ShockwaveRipple {
  id: number;
  x: number;
  y: number;
  tone?: FxTone;
  major?: boolean;
}

export interface FlyingOrb {
  id: number;
  startX: number;
  startY: number;
  midX: number;
  midY: number;
  endX: number;
  endY: number;
  delay: number;
  tone?: FxTone;
}

const TONE_COLOR: Record<FxTone, string> = {
  emerald: 'var(--accent-2)',
  cyan: 'var(--accent)',
  warm: 'var(--warm)',
  purple: 'var(--purple)',
};

const TONE_SPARK_PALETTE: Record<FxTone, string[]> = {
  emerald: ['var(--accent-2)', '#6ee7b7', 'var(--accent)', '#ffffff'],
  cyan: ['var(--accent)', '#bae6fd', 'var(--accent-2)', '#ffffff'],
  warm: ['var(--warm)', '#fef08a', '#fb923c', '#ffffff'],
  purple: ['var(--purple)', '#ddd6fe', 'var(--accent)', '#ffffff'],
};

export const FxOverlay: React.FC<{
  pops: FloatingPop[];
  bursts: SparkBurst[];
  ripples: ShockwaveRipple[];
  orbs: FlyingOrb[];
}> = ({ pops, bursts, ripples, orbs }) => {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-[70] overflow-hidden"
      aria-hidden="true"
    >
      {/* Expanding Click-Origin Shockwave Ripples */}
      <AnimatePresence>
        {ripples.map((r) => {
          const color = TONE_COLOR[r.tone || 'emerald'];
          const maxScale = r.major ? 2.8 : 2.1;
          return (
            <div
              key={r.id}
              className="fixed"
              style={{ left: r.x, top: r.y }}
            >
              <motion.span
                initial={{ opacity: 0.9, scale: 0.25 }}
                animate={{ opacity: 0, scale: maxScale }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.52, ease: [0.16, 1, 0.3, 1] }}
                style={{
                  borderColor: color,
                  boxShadow: `0 0 18px ${color}`,
                }}
                className="absolute -top-7 -left-7 h-14 w-14 rounded-full border-2"
              />
              {r.major && (
                <motion.span
                  initial={{ opacity: 0.75, scale: 0.2 }}
                  animate={{ opacity: 0, scale: maxScale * 1.25 }}
                  exit={{ opacity: 0 }}
                  transition={{
                    duration: 0.64,
                    delay: 0.06,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  style={{ borderColor: color }}
                  className="absolute -top-7 -left-7 h-14 w-14 rounded-full border"
                />
              )}
            </div>
          );
        })}
      </AnimatePresence>

      {/* Flying XP Orbs Racing to the Hero Ring */}
      <AnimatePresence>
        {orbs.map((o) => {
          const color = TONE_COLOR[o.tone || 'emerald'];
          return (
            <motion.span
              key={o.id}
              initial={{
                opacity: 0,
                x: o.startX,
                y: o.startY,
                scale: 0.5,
              }}
              animate={{
                opacity: [0, 1, 1, 0.9, 0],
                x: [o.startX, o.midX, o.endX],
                y: [o.startY, o.midY, o.endY],
                scale: [0.6, 1.25, 0.85, 0.3],
              }}
              exit={{ opacity: 0 }}
              transition={{
                duration: 0.44,
                delay: o.delay,
                ease: [0.22, 1, 0.36, 1],
              }}
              style={{
                backgroundColor: color,
                boxShadow: `0 0 14px ${color}, 0 0 4px #ffffff`,
              }}
              className="fixed top-0 left-0 -mt-1.5 -ml-1.5 h-3 w-3 rounded-full"
            />
          );
        })}
      </AnimatePresence>

      {/* Multi-Shape Radial Spark & Diamond Shards */}
      <AnimatePresence>
        {bursts.map((b) => {
          const palette = TONE_SPARK_PALETTE[b.tone || 'emerald'];
          return (
            <div key={b.id} className="fixed" style={{ left: b.x, top: b.y }}>
              {Array.from({ length: b.count }).map((_, i) => {
                const angle =
                  (Math.PI * 2 * i) / b.count + (i % 2 === 0 ? 0.14 : -0.14);
                const baseDist = b.major ? 62 : 44;
                const dist = baseDist + ((i * 31) % (b.major ? 78 : 54));
                const dx = Math.cos(angle) * dist;
                const dy = Math.sin(angle) * dist - (b.major ? 18 : 10);
                const isDiamond = i % 3 === 0;
                const color = palette[i % palette.length];
                return (
                  <motion.span
                    key={i}
                    initial={{
                      opacity: 1,
                      x: 0,
                      y: 0,
                      scale: isDiamond ? 1.15 : 1,
                      rotate: isDiamond ? 45 : 0,
                    }}
                    animate={{
                      opacity: [1, 1, 0],
                      x: dx,
                      y: dy,
                      scale: 0.15,
                      rotate: isDiamond ? 165 : 0,
                    }}
                    transition={{
                      duration: b.major ? 0.78 : 0.62,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    style={{
                      backgroundColor: color,
                      boxShadow: `0 0 8px ${color}`,
                    }}
                    className={
                      isDiamond
                        ? 'absolute -top-1 -left-1 h-2 w-2 rounded-[2px]'
                        : 'absolute -top-1 -left-1 h-1.5 w-1.5 rounded-full'
                    }
                  />
                );
              })}
            </div>
          );
        })}
      </AnimatePresence>

      {/* Elevated Spring-Bounce Floating +XP Pop */}
      <AnimatePresence>
        {pops.map((p) => {
          const color = TONE_COLOR[p.tone || 'emerald'];
          return (
            <motion.div
              key={p.id}
              initial={{ opacity: 0, y: 10, scale: 0.55 }}
              animate={{
                opacity: [0, 1, 1, 0],
                y: p.major ? -72 : -58,
                scale: p.major ? [0.55, 1.32, 1.08, 0.96] : [0.55, 1.18, 1.0, 0.92],
              }}
              exit={{ opacity: 0 }}
              transition={{ duration: p.major ? 0.95 : 0.82, ease: [0.16, 1, 0.3, 1] }}
              style={{
                left: p.x,
                top: p.y,
                color,
                textShadow: `0 0 18px ${color}, 0 2px 10px rgba(0, 0, 0, 0.6)`,
              }}
              className={`font-mono-num fixed -translate-x-1/2 whitespace-nowrap font-extrabold tracking-tight ${
                p.major ? 'text-lg' : 'text-base'
              }`}
            >
              {p.label}
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};

export const AnimatedNumber: React.FC<{
  value: number;
  formatter?: (n: number) => string;
  duration?: number;
}> = ({
  value,
  formatter = (n) => Math.round(n).toLocaleString(),
  duration = 380,
}) => {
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
