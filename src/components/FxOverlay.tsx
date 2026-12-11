import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { ThemeMode } from '../lib/types';

export type FxTone = 'emerald' | 'cyan' | 'warm' | 'purple';

const DIAMOND_XP_BUBBLE = '/assets/aistudio/Diamond_xp_bubble_d30d8cd3.png';

const DIAMOND_SPARK_PALETTE = ['#38bdf8', '#0284c7', '#bae6fd', '#818cf8', '#ffffff'];
const OBSIDIAN_SPARK_PALETTE = ['#fef08a', '#f3d27a', '#d4a63a', '#f59e0b', '#fffbeb'];
const MINECRAFT_SPARK_PALETTE = ['#80ff20', '#4de8e0', '#facc15', '#22c55e', '#d9f99d'];

const StarSparkSvg: React.FC<{ color: string; size?: number }> = ({ color, size = 14 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    style={{ filter: `drop-shadow(0 0 5px ${color})` }}
  >
    <path
      d="M12 0.8L14.4 9.6L23.2 12L14.4 14.4L12 23.2L9.6 14.4L0.8 12L9.6 9.6L12 0.8Z"
      fill={color}
    />
    <circle cx="12" cy="12" r="2.2" fill="#ffffff" />
  </svg>
);

const MinecraftXpOrbSvg: React.FC<{ size?: number; warm?: boolean }> = ({
  size = 16,
  warm = false,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 20 20"
    fill="none"
    aria-hidden="true"
    style={{
      filter: warm
        ? 'drop-shadow(0 0 6px rgba(250, 204, 21, 0.85))'
        : 'drop-shadow(0 0 6px rgba(128, 255, 32, 0.88))',
    }}
  >
    <circle
      cx="10"
      cy="10"
      r="7.6"
      fill={warm ? '#fde047' : '#80ff20'}
      stroke={warm ? '#713f12' : '#14532d'}
      strokeWidth="1.6"
    />
    <circle cx="10" cy="10" r="4.6" fill={warm ? '#fef9c3' : '#d9f99d'} opacity="0.85" />
    <rect x="6.5" y="6.2" width="2.8" height="2.8" fill="#ffffff" />
  </svg>
);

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

const RIPPLE_STAR_CORNERS = [
  { x: -1, y: -1 },
  { x: 1, y: -1 },
  { x: 1, y: 1 },
  { x: -1, y: 1 },
];

export const FxOverlay: React.FC<{
  pops: FloatingPop[];
  bursts: SparkBurst[];
  ripples: ShockwaveRipple[];
  orbs: FlyingOrb[];
  activeTheme?: ThemeMode;
}> = ({ pops, bursts, ripples, orbs, activeTheme }) => {
  const isDiamond = activeTheme === 'diamond';
  const isObsidian = activeTheme === 'obsidian';
  const isMinecraft = activeTheme === 'minecraft';

  return (
    <div
      className="pointer-events-none fixed inset-0 z-[70] overflow-hidden"
      aria-hidden="true"
    >
      {/* Expanding Click-Origin Shockwave Ripples */}
      <AnimatePresence>
        {ripples.map((r) => {
          const color = isDiamond
            ? '#38bdf8'
            : isObsidian
            ? '#f3d27a'
            : isMinecraft
            ? '#80ff20'
            : TONE_COLOR[r.tone || 'emerald'];
          const maxScale = r.major ? 2.8 : 2.1;
          return (
            <div key={r.id} className="fixed" style={{ left: r.x, top: r.y }}>
              <motion.span
                initial={{ opacity: 0.92, scale: 0.25 }}
                animate={{ opacity: 0, scale: maxScale }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.52, ease: [0.16, 1, 0.3, 1] }}
                style={{
                  borderColor: color,
                  boxShadow: isDiamond
                    ? '0 0 18px rgba(56, 189, 248, 0.65), inset 0 0 10px rgba(255, 255, 255, 0.85)'
                    : isObsidian
                    ? '0 0 20px rgba(229, 184, 75, 0.72), inset 0 0 10px rgba(254, 240, 176, 0.55)'
                    : isMinecraft
                    ? '0 0 18px rgba(128, 255, 32, 0.72), inset 0 0 10px rgba(77, 232, 224, 0.45)'
                    : `0 0 18px ${color}`,
                }}
                className="absolute -top-7 -left-7 h-14 w-14 rounded-full border-2"
              />
              {(r.major || isDiamond || isObsidian || isMinecraft) && (
                <motion.span
                  initial={{ opacity: 0.8, scale: 0.2 }}
                  animate={{ opacity: 0, scale: maxScale * (r.major ? 1.28 : 1.12) }}
                  exit={{ opacity: 0 }}
                  transition={{
                    duration: 0.64,
                    delay: 0.05,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  style={{
                    borderColor: isDiamond
                      ? '#bae6fd'
                      : isObsidian
                      ? '#fef08a'
                      : isMinecraft
                      ? '#4de8e0'
                      : color,
                  }}
                  className="absolute -top-7 -left-7 h-14 w-14 rounded-full border"
                />
              )}
              {(isDiamond || isObsidian) &&
                RIPPLE_STAR_CORNERS.map((dir, cIdx) => {
                  const spread = r.major ? 54 : 38;
                  return (
                    <motion.span
                      key={`rip-star-${cIdx}`}
                      initial={{ opacity: 0, x: 0, y: 0, scale: 0.35, rotate: 0 }}
                      animate={{
                        opacity: [0, 1, 0],
                        x: dir.x * spread,
                        y: dir.y * spread,
                        scale: [0.5, 1.15, 0.25],
                        rotate: 90,
                      }}
                      transition={{
                        duration: 0.56,
                        delay: cIdx * 0.025,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      className="absolute -top-1.5 -left-1.5"
                    >
                      <StarSparkSvg
                        color={
                          isObsidian
                            ? cIdx % 2 === 0
                              ? '#fef08a'
                              : '#d4a63a'
                            : cIdx % 2 === 0
                            ? '#38bdf8'
                            : '#7dd3fc'
                        }
                        size={r.major ? 14 : 11}
                      />
                    </motion.span>
                  );
                })}
              {isMinecraft &&
                RIPPLE_STAR_CORNERS.map((dir, cIdx) => {
                  const spread = r.major ? 50 : 34;
                  const pxColor = cIdx % 2 === 0 ? '#80ff20' : '#4de8e0';
                  return (
                    <motion.span
                      key={`mc-rip-px-${cIdx}`}
                      initial={{ opacity: 0, x: 0, y: 0, scale: 0.5 }}
                      animate={{
                        opacity: [0, 1, 0],
                        x: dir.x * spread,
                        y: dir.y * spread,
                        scale: [0.6, 1.15, 0.3],
                      }}
                      transition={{
                        duration: 0.52,
                        delay: cIdx * 0.025,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      style={{
                        backgroundColor: pxColor,
                        boxShadow: `0 0 8px ${pxColor}`,
                      }}
                      className="absolute -top-1 -left-1 h-2 w-2 rounded-[1px]"
                    />
                  );
                })}
            </div>
          );
        })}
      </AnimatePresence>

      {/* Flying XP Orbs Racing to the Hero Ring */}
      <AnimatePresence>
        {orbs.map((o, idx) => {
          const color = TONE_COLOR[o.tone || 'emerald'];
          if (isDiamond) {
            return (
              <motion.div
                key={o.id}
                initial={{
                  opacity: 0,
                  x: o.startX,
                  y: o.startY,
                  scale: 0.45,
                  rotate: -25,
                }}
                animate={{
                  opacity: [0, 1, 1, 0.95, 0],
                  x: [o.startX, o.midX, o.endX],
                  y: [o.startY, o.midY, o.endY],
                  scale: [0.5, 1.15, 0.95, 0.35],
                  rotate: [0, idx % 2 === 0 ? 140 : -140, idx % 2 === 0 ? 260 : -260],
                }}
                exit={{ opacity: 0 }}
                transition={{
                  duration: 0.48,
                  delay: o.delay,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="fixed top-0 left-0 -mt-2.5 -ml-2.5 flex h-5 w-5 items-center justify-center"
              >
                <img
                  src={DIAMOND_XP_BUBBLE}
                  alt=""
                  className="h-5 w-5 rounded-full object-contain"
                  style={{
                    filter:
                      'drop-shadow(0 0 8px rgba(56, 189, 248, 0.85)) drop-shadow(0 0 2px #ffffff)',
                  }}
                />
              </motion.div>
            );
          }

          if (isObsidian) {
            return (
              <motion.div
                key={o.id}
                initial={{
                  opacity: 0,
                  x: o.startX,
                  y: o.startY,
                  scale: 0.45,
                  rotate: 0,
                }}
                animate={{
                  opacity: [0, 1, 1, 0.95, 0],
                  x: [o.startX, o.midX, o.endX],
                  y: [o.startY, o.midY, o.endY],
                  scale: [0.55, 1.2, 0.95, 0.3],
                  rotate: [0, idx % 2 === 0 ? 150 : -150, idx % 2 === 0 ? 270 : -270],
                }}
                exit={{ opacity: 0 }}
                transition={{
                  duration: 0.48,
                  delay: o.delay,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="fixed top-0 left-0 -mt-2 -ml-2 flex h-4 w-4 items-center justify-center"
              >
                <StarSparkSvg color={idx % 2 === 0 ? '#fef08a' : '#f3d27a'} size={15} />
              </motion.div>
            );
          }

          if (isMinecraft) {
            return (
              <motion.div
                key={o.id}
                initial={{
                  opacity: 0,
                  x: o.startX,
                  y: o.startY,
                  scale: 0.45,
                }}
                animate={{
                  opacity: [0, 1, 1, 0.95, 0],
                  x: [o.startX, o.midX, o.endX],
                  y: [o.startY, o.midY, o.endY],
                  scale: [0.6, 1.2, 0.95, 0.35],
                }}
                exit={{ opacity: 0 }}
                transition={{
                  duration: 0.48,
                  delay: o.delay,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="fixed top-0 left-0 -mt-2 -ml-2 flex h-4 w-4 items-center justify-center"
              >
                <MinecraftXpOrbSvg size={16} warm={idx % 3 === 1} />
              </motion.div>
            );
          }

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
          const palette = isDiamond
            ? DIAMOND_SPARK_PALETTE
            : isObsidian
            ? OBSIDIAN_SPARK_PALETTE
            : isMinecraft
            ? MINECRAFT_SPARK_PALETTE
            : TONE_SPARK_PALETTE[b.tone || 'emerald'];
          return (
            <div key={b.id} className="fixed" style={{ left: b.x, top: b.y }}>
              {Array.from({ length: b.count }).map((_, i) => {
                const angle =
                  (Math.PI * 2 * i) / b.count + (i % 2 === 0 ? 0.14 : -0.14);
                const baseDist = b.major ? 64 : 46;
                const dist = baseDist + ((i * 31) % (b.major ? 84 : 58));
                const dx = Math.cos(angle) * dist;
                const dy = Math.sin(angle) * dist - (b.major ? 20 : 12);
                const color = palette[i % palette.length];

                if (isDiamond) {
                  // Mix crisp Diamond XP Bubbles, SVG 4-point sparkles, and crystal shards
                  if (i % 5 === 0) {
                    const bubbleSize = b.major ? 18 : 15;
                    return (
                      <motion.img
                        key={i}
                        src={DIAMOND_XP_BUBBLE}
                        alt=""
                        initial={{
                          opacity: 1,
                          x: 0,
                          y: 0,
                          scale: 0.45,
                          rotate: 0,
                        }}
                        animate={{
                          opacity: [0.95, 1, 0],
                          x: dx * 0.92,
                          y: dy * 0.92,
                          scale: [0.6, 1.1, 0.25],
                          rotate: i % 2 === 0 ? 180 : -180,
                        }}
                        transition={{
                          duration: b.major ? 0.82 : 0.66,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        style={{
                          width: bubbleSize,
                          height: bubbleSize,
                          marginLeft: -bubbleSize / 2,
                          marginTop: -bubbleSize / 2,
                          filter: 'drop-shadow(0 0 6px rgba(56, 189, 248, 0.7))',
                        }}
                        className="absolute top-0 left-0 rounded-full object-contain"
                      />
                    );
                  }

                  if (i % 2 === 1) {
                    const starSize = i % 3 === 0 ? 15 : 11;
                    return (
                      <motion.span
                        key={i}
                        initial={{
                          opacity: 1,
                          x: 0,
                          y: 0,
                          scale: 0.4,
                          rotate: 0,
                        }}
                        animate={{
                          opacity: [1, 1, 0],
                          x: dx,
                          y: dy,
                          scale: [0.55, 1.25, 0.2],
                          rotate: i % 4 === 1 ? 115 : -115,
                        }}
                        transition={{
                          duration: b.major ? 0.8 : 0.64,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        style={{
                          marginLeft: -starSize / 2,
                          marginTop: -starSize / 2,
                        }}
                        className="absolute top-0 left-0"
                      >
                        <StarSparkSvg color={color} size={starSize} />
                      </motion.span>
                    );
                  }

                  return (
                    <motion.span
                      key={i}
                      initial={{
                        opacity: 1,
                        x: 0,
                        y: 0,
                        scale: 1.15,
                        rotate: 45,
                      }}
                      animate={{
                        opacity: [1, 1, 0],
                        x: dx,
                        y: dy,
                        scale: 0.15,
                        rotate: 185,
                      }}
                      transition={{
                        duration: b.major ? 0.78 : 0.62,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      style={{
                        backgroundColor: color,
                        boxShadow: `0 0 9px ${color}, 0 0 3px #ffffff`,
                      }}
                      className="absolute -top-1 -left-1 h-2 w-2 rounded-[2px]"
                    />
                  );
                }

                if (isObsidian && i % 2 === 1) {
                  const starSize = i % 3 === 0 ? 15 : 11;
                  return (
                    <motion.span
                      key={i}
                      initial={{
                        opacity: 1,
                        x: 0,
                        y: 0,
                        scale: 0.4,
                        rotate: 0,
                      }}
                      animate={{
                        opacity: [1, 1, 0],
                        x: dx,
                        y: dy,
                        scale: [0.55, 1.22, 0.2],
                        rotate: i % 4 === 1 ? 115 : -115,
                      }}
                      transition={{
                        duration: b.major ? 0.8 : 0.64,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      style={{
                        marginLeft: -starSize / 2,
                        marginTop: -starSize / 2,
                      }}
                      className="absolute top-0 left-0"
                    >
                      <StarSparkSvg color={color} size={starSize} />
                    </motion.span>
                  );
                }

                if (isMinecraft) {
                  if (i % 5 === 0) {
                    const orbSize = b.major ? 16 : 13;
                    return (
                      <motion.span
                        key={i}
                        initial={{ opacity: 1, x: 0, y: 0, scale: 0.45 }}
                        animate={{
                          opacity: [1, 1, 0],
                          x: dx * 0.9,
                          y: dy * 0.9,
                          scale: [0.6, 1.12, 0.25],
                        }}
                        transition={{
                          duration: b.major ? 0.78 : 0.64,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        style={{
                          marginLeft: -orbSize / 2,
                          marginTop: -orbSize / 2,
                        }}
                        className="absolute top-0 left-0"
                      >
                        <MinecraftXpOrbSvg size={orbSize} warm={i % 2 === 1} />
                      </motion.span>
                    );
                  }
                  return (
                    <motion.span
                      key={i}
                      initial={{ opacity: 1, x: 0, y: 0, scale: 1.15 }}
                      animate={{
                        opacity: [1, 1, 0],
                        x: dx,
                        y: dy,
                        scale: 0.2,
                      }}
                      transition={{
                        duration: b.major ? 0.74 : 0.6,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      style={{
                        backgroundColor: color,
                        boxShadow: `0 0 8px ${color}`,
                      }}
                      className="absolute -top-1 -left-1 h-2 w-2 rounded-[1px]"
                    />
                  );
                }

                const isDiamondShard = i % 3 === 0 || isObsidian;
                return (
                  <motion.span
                    key={i}
                    initial={{
                      opacity: 1,
                      x: 0,
                      y: 0,
                      scale: isDiamondShard ? 1.15 : 1,
                      rotate: isDiamondShard ? 45 : 0,
                    }}
                    animate={{
                      opacity: [1, 1, 0],
                      x: dx,
                      y: dy,
                      scale: 0.15,
                      rotate: isDiamondShard ? 165 : 0,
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
                      isDiamondShard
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
          const color = isDiamond
            ? '#0369a1'
            : isObsidian
            ? '#f7d982'
            : isMinecraft
            ? '#80ff20'
            : TONE_COLOR[p.tone || 'emerald'];
          return (
            <motion.div
              key={p.id}
              initial={{ opacity: 0, y: 10, scale: 0.55 }}
              animate={{
                opacity: [0, 1, 1, 0],
                y: p.major ? -74 : -60,
                scale: p.major ? [0.55, 1.32, 1.08, 0.96] : [0.55, 1.18, 1.0, 0.92],
              }}
              exit={{ opacity: 0 }}
              transition={{ duration: p.major ? 0.95 : 0.82, ease: [0.16, 1, 0.3, 1] }}
              style={{
                left: p.x,
                top: p.y,
                color,
                textShadow: isDiamond
                  ? '0 0 10px rgba(255, 255, 255, 0.98), 0 0 18px rgba(56, 189, 248, 0.65)'
                  : isObsidian
                  ? '0 2px 12px rgba(0, 0, 0, 0.95), 0 0 18px rgba(229, 184, 75, 0.78)'
                  : isMinecraft
                  ? '2px 2px 0 rgba(12, 24, 6, 0.96), 0 0 14px rgba(128, 255, 32, 0.72)'
                  : `0 0 18px ${color}, 0 2px 10px rgba(0, 0, 0, 0.6)`,
              }}
              className={`font-mono-num fixed inline-flex -translate-x-1/2 items-center gap-1 whitespace-nowrap font-extrabold tracking-tight ${
                p.major ? 'text-lg' : 'text-base'
              }`}
            >
              {isDiamond && (
                <img
                  src={DIAMOND_XP_BUBBLE}
                  alt=""
                  className={p.major ? 'h-5 w-5 object-contain' : 'h-4 w-4 object-contain'}
                  style={{ filter: 'drop-shadow(0 0 6px rgba(56, 189, 248, 0.85))' }}
                />
              )}
              {isObsidian && <StarSparkSvg color="#fef08a" size={p.major ? 14 : 11} />}
              {isMinecraft && <MinecraftXpOrbSvg size={p.major ? 17 : 14} />}
              <span>{p.label}</span>
              {isDiamond && <StarSparkSvg color="#38bdf8" size={p.major ? 14 : 11} />}
              {isObsidian && <StarSparkSvg color="#d4a63a" size={p.major ? 13 : 10} />}
              {isMinecraft && <MinecraftXpOrbSvg size={p.major ? 14 : 12} warm />}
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
