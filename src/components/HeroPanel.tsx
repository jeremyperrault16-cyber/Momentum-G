import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Crown, Flame, Footprints, RotateCcw, Sparkles, Zap } from 'lucide-react';
import type {
  AppView,
  DayXpBreakdown,
  LevelProgress,
  Pillar,
  RoadmapMilestone,
  ThemeMode,
} from '../lib/types';
import { MAX_XP, PILLAR_META } from '../lib/xpEngine';
import { ROADMAP_MILESTONES } from '../lib/roadmapData';
import { AnimatedNumber } from './FxOverlay';
const DIAMOND_KEY_BG = '/assets/aistudio/Diamond_key_24be29f1.jpg';
const DIAMOND_RING_FILLER = '/assets/aistudio/Diamond_ring_filler_8947a9f1.jpg';
const DIAMOND_XP_BUBBLE = '/assets/aistudio/Diamond_xp_bubble_d30d8cd3.png';
const OBSIDIAN_KEY_BG = '/assets/aistudio/obsidian_3_keys_2c1488f5.jpg';
const OBSIDIAN_RING_INNER = '/assets/aistudio/Obsidian_inside_the_ring_21da47a1.jpg';

const DiamondStarSvg: React.FC<{
  className?: string;
  style?: React.CSSProperties;
  color?: string;
}> = ({ className = 'h-3.5 w-3.5', style, color = '#ffffff' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    className={className}
    style={style}
  >
    <path
      d="M12 0.8L14.4 9.6L23.2 12L14.4 14.4L12 23.2L9.6 14.4L0.8 12L9.6 9.6L12 0.8Z"
      fill={color}
    />
    <circle cx="12" cy="12" r="2.2" fill="#ffffff" />
  </svg>
);

const AMBIENT_RING_SPARKLES: Array<{
  top: string;
  left: string;
  size: string;
  delay: string;
  dur: string;
  color: string;
}> = [
  { top: '-6px', left: '54%', size: 'h-4 w-4', delay: '0s', dur: '2.9s', color: '#38bdf8' },
  { top: '16%', left: '92%', size: 'h-3 w-3', delay: '0.8s', dur: '3.4s', color: '#bae6fd' },
  { top: '76%', left: '90%', size: 'h-3.5 w-3.5', delay: '1.5s', dur: '3.1s', color: '#0284c7' },
  { top: '94%', left: '38%', size: 'h-3 w-3', delay: '2.1s', dur: '3.6s', color: '#818cf8' },
  { top: '68%', left: '-4px', size: 'h-4 w-4', delay: '0.4s', dur: '3.0s', color: '#38bdf8' },
  { top: '14%', left: '4%', size: 'h-3 w-3', delay: '1.2s', dur: '3.3s', color: '#e0f2fe' },
];

const AMBIENT_OBSIDIAN_SPARKLES: Array<{
  top: string;
  left: string;
  size: string;
  delay: string;
  dur: string;
  color: string;
}> = [
  { top: '-6px', left: '53%', size: 'h-3.5 w-3.5', delay: '0.2s', dur: '3.2s', color: '#fef08a' },
  { top: '18%', left: '94%', size: 'h-2.5 w-2.5', delay: '1.1s', dur: '3.6s', color: '#e5b84b' },
  { top: '78%', left: '91%', size: 'h-3 w-3', delay: '1.9s', dur: '3.3s', color: '#fde68a' },
  { top: '94%', left: '42%', size: 'h-2.5 w-2.5', delay: '2.4s', dur: '3.8s', color: '#d4a63a' },
  { top: '66%', left: '-4px', size: 'h-3.5 w-3.5', delay: '0.7s', dur: '3.1s', color: '#fef08a' },
  { top: '15%', left: '3%', size: 'h-2.5 w-2.5', delay: '1.6s', dur: '3.5s', color: '#f3d27a' },
];

const RING_RADIUS = 84;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const OBSIDIAN_BEZEL_TICKS = Array.from({ length: 24 }, (_, i) => {
  const angleDeg = i * 15;
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  const isCardinal = i % 6 === 0;
  const isMajor = i % 3 === 0;
  const rInner = RING_RADIUS + 8.5;
  const rOuter = RING_RADIUS + (isCardinal ? 13.5 : isMajor ? 11.8 : 10.4);
  return {
    i,
    isCardinal,
    isMajor,
    x1: 100 + rInner * Math.cos(rad),
    y1: 100 + rInner * Math.sin(rad),
    x2: 100 + rOuter * Math.cos(rad),
    y2: 100 + rOuter * Math.sin(rad),
    cx: 100 + (RING_RADIUS + 11.5) * Math.cos(rad),
    cy: 100 + (RING_RADIUS + 11.5) * Math.sin(rad),
  };
});

const PULSE_STAR_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

interface HeroPanelProps {
  progress: LevelProgress;
  todayBreakdown: DayXpBreakdown;
  streak: number;
  weeklyKm: number;
  nextUnlock: RoadmapMilestone | null;
  isSimulating: boolean;
  realLevel: number;
  pulseTick: number;
  boostedPillar: { pillar: Pillar; tick: number } | null;
  activeTheme: ThemeMode;
  todayActiveCalBurn: number;
  onOpenRoadmap: () => void;
  onExitSimulator: () => void;
  onSwitchView: (view: AppView) => void;
}

const THEME_RING_STOPS: Partial<
  Record<ThemeMode, { stops: [string, string, string]; glow: string }>
> = {
  bronze: {
    stops: ['#ffe2c6', '#e68c4c', '#9c4c1b'],
    glow: 'radial-gradient(circle, rgba(242, 156, 94, 0.42) 0%, transparent 72%)',
  },
  silver: {
    stops: ['#ffffff', '#cbd5e1', '#64748b'],
    glow: 'radial-gradient(circle, rgba(241, 245, 249, 0.38) 0%, transparent 72%)',
  },
  gold: {
    stops: ['#fffbeb', '#fde047', '#ca8a04'],
    glow: 'radial-gradient(circle, rgba(253, 224, 71, 0.46) 0%, transparent 72%)',
  },
  diamond: {
    stops: ['#0284c7', '#22d3ee', '#7c3aed'],
    glow: 'radial-gradient(circle, rgba(56, 189, 248, 0.34) 0%, transparent 72%)',
  },
  obsidian: {
    stops: ['#fde68a', '#d4a63a', '#78350f'],
    glow: 'radial-gradient(circle, rgba(229, 184, 75, 0.28) 0%, transparent 72%)',
  },
};

export const HeroPanel: React.FC<HeroPanelProps> = ({
  progress,
  todayBreakdown,
  streak,
  weeklyKm,
  nextUnlock,
  isSimulating,
  realLevel,
  pulseTick,
  boostedPillar,
  activeTheme,
  todayActiveCalBurn,
  onOpenRoadmap,
  onExitSimulator,
}) => {
  const isLegend = progress.level >= 26;
  const isCentury = progress.level >= 50;
  const isDiamond = activeTheme === 'diamond';
  const isObsidian = activeTheme === 'obsidian';
  const dashOffset = RING_CIRCUMFERENCE * (1 - progress.progressRatio);
  const customRing = THEME_RING_STOPS[activeTheme];
  const calAction = todayBreakdown.actions.find((a) => a.id === 'calories');

  // Tip coordinates on the unrotated 200x200 ring (starts at 12 o'clock, clockwise)
  const tipAngle = -Math.PI / 2 + progress.progressRatio * Math.PI * 2;
  const tipX = 100 + RING_RADIUS * Math.cos(tipAngle);
  const tipY = 100 + RING_RADIUS * Math.sin(tipAngle);

  const nextUnlockXpRemaining = nextUnlock
    ? Math.max(0, nextUnlock.xpRequired - progress.totalXp)
    : 0;
  const nextUnlockRatio = nextUnlock
    ? Math.min(1, Math.max(0, progress.totalXp / Math.max(1, nextUnlock.xpRequired)))
    : 1;

  const pillarsOrder: Pillar[] = ['finance', 'fitness', 'mindfulness', 'focus'];

  return (
    <section className="flex flex-col gap-5 pb-6 lg:pb-0">
      {isSimulating && (
        <motion.div
          initial={{ opacity: 0, y: -8, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 460, damping: 32 }}
          className="flex items-center justify-between gap-3 rounded-2xl border border-amber-400/30 bg-amber-500/10 px-4 py-2.5 text-xs"
        >
          <div className="min-w-0">
            <span className="font-semibold text-[var(--warm)]">
              Simulator Preview · Level {progress.level}
            </span>
            <span className="ml-2 text-[var(--muted)]">
              Real progress: Lvl {realLevel}
            </span>
          </div>
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={onExitSimulator}
            className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl bg-[var(--surface-strong)] px-3 py-1.5 font-semibold text-[var(--text)] hover:bg-[var(--surface-hover)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Real XP
          </motion.button>
        </motion.div>
      )}

      {/* Main XP Ring */}
      <div className="flex flex-col items-center">
        <motion.div
          data-hero-ring="true"
          key={`ring-${pulseTick}`}
          initial={pulseTick > 0 ? { scale: 1 } : false}
          animate={pulseTick > 0 ? { scale: [1, 1.075, 0.985, 1] } : { scale: 1 }}
          transition={{ duration: 0.44, ease: [0.34, 1.56, 0.64, 1] }}
          className="relative grid h-[200px] w-[200px] place-items-center"
        >
          {pulseTick > 0 && (
            <>
              <motion.div
                key={`flare-${pulseTick}`}
                aria-hidden="true"
                initial={{ opacity: 0.85, scale: 0.82 }}
                animate={{ opacity: 0, scale: 1.32 }}
                transition={{ duration: 0.56, ease: [0.16, 1, 0.3, 1] }}
                className="pointer-events-none absolute inset-1 rounded-full border-2"
                style={{
                  borderColor: customRing ? customRing.stops[1] : 'var(--accent-2)',
                  boxShadow: `0 0 28px ${customRing ? customRing.stops[1] : 'var(--accent-2)'}`,
                }}
              />
              {(isDiamond || isObsidian) && (
                <>
                  <motion.div
                    key={`luxe-flare-outer-${pulseTick}`}
                    aria-hidden="true"
                    initial={{ opacity: 0.78, scale: 0.88 }}
                    animate={{ opacity: 0, scale: 1.44 }}
                    transition={{ duration: 0.68, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
                    className={`pointer-events-none absolute inset-0 rounded-full border ${
                      isObsidian ? 'border-amber-300/85' : 'border-sky-300/90'
                    }`}
                    style={{
                      boxShadow: isObsidian
                        ? '0 0 26px rgba(229, 184, 75, 0.58)'
                        : '0 0 24px rgba(56, 189, 248, 0.55)',
                    }}
                  />
                  {PULSE_STAR_ANGLES.map((deg, idx) => {
                    const rad = (deg * Math.PI) / 180;
                    const startR = 86;
                    const endR = idx % 2 === 0 ? 116 : 108;
                    return (
                      <motion.span
                        key={`ring-star-${pulseTick}-${deg}`}
                        aria-hidden="true"
                        initial={{
                          opacity: 0,
                          x: Math.cos(rad) * startR,
                          y: Math.sin(rad) * startR,
                          scale: 0.4,
                          rotate: 0,
                        }}
                        animate={{
                          opacity: [0, 1, 1, 0],
                          x: Math.cos(rad) * endR,
                          y: Math.sin(rad) * endR,
                          scale: [0.5, 1.25, 0.3],
                          rotate: 75,
                        }}
                        transition={{
                          duration: 0.62,
                          delay: (idx % 4) * 0.03,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        className="pointer-events-none absolute top-1/2 left-1/2 -mt-2 -ml-2"
                      >
                        <DiamondStarSvg
                          className={idx % 2 === 0 ? 'h-4 w-4' : 'h-3 w-3'}
                          color={
                            isObsidian
                              ? idx % 2 === 0
                                ? '#fef08a'
                                : '#d4a63a'
                              : idx % 2 === 0
                              ? '#38bdf8'
                              : '#7dd3fc'
                          }
                        />
                      </motion.span>
                    );
                  })}
                </>
              )}
            </>
          )}

          <div
            aria-hidden="true"
            className="animate-ring-breathe pointer-events-none absolute inset-4 rounded-full"
            style={{
              background: customRing
                ? customRing.glow
                : isLegend
                ? 'radial-gradient(circle, rgba(251, 191, 36, 0.3) 0%, transparent 72%)'
                : 'radial-gradient(circle, var(--ring-glow) 0%, transparent 72%)',
            }}
          />

          {/* Ambient twinkling SVG sparkles around the ring (Diamond / Obsidian) */}
          {isDiamond &&
            AMBIENT_RING_SPARKLES.map((sp, i) => (
              <span
                key={`amb-sp-${i}`}
                aria-hidden="true"
                className="diamond-twinkle pointer-events-none absolute z-10"
                style={
                  {
                    top: sp.top,
                    left: sp.left,
                    '--twinkle-delay': sp.delay,
                    '--twinkle-dur': sp.dur,
                    filter: 'drop-shadow(0 0 4px rgba(56, 189, 248, 0.65))',
                  } as React.CSSProperties
                }
              >
                <DiamondStarSvg className={sp.size} color={sp.color} />
              </span>
            ))}

          {isObsidian &&
            AMBIENT_OBSIDIAN_SPARKLES.map((sp, i) => (
              <span
                key={`obs-sp-${i}`}
                aria-hidden="true"
                className="diamond-twinkle pointer-events-none absolute z-10"
                style={
                  {
                    top: sp.top,
                    left: sp.left,
                    '--twinkle-delay': sp.delay,
                    '--twinkle-dur': sp.dur,
                    filter: 'drop-shadow(0 0 5px rgba(229, 184, 75, 0.72))',
                  } as React.CSSProperties
                }
              >
                <DiamondStarSvg className={sp.size} color={sp.color} />
              </span>
            ))}

          {isDiamond ? (
            <svg
              className="h-full w-full overflow-visible"
              viewBox="0 0 200 200"
              aria-label={`Level ${progress.level} diamond progress ring`}
            >
              <defs>
                <pattern
                  id="diamondRingFillerPattern"
                  patternUnits="userSpaceOnUse"
                  width="200"
                  height="200"
                  patternTransform="rotate(90 100 100)"
                >
                  <image
                    href={DIAMOND_RING_FILLER}
                    x="0"
                    y="0"
                    width="200"
                    height="200"
                    preserveAspectRatio="xMidYMid slice"
                  />
                </pattern>
                <linearGradient id="diamondRingGloss" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
                  <stop offset="38%" stopColor="#bae6fd" stopOpacity="0.28" />
                  <stop offset="68%" stopColor="#ffffff" stopOpacity="0.72" />
                  <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.35" />
                </linearGradient>
                <linearGradient id="diamondRimGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#e0f2fe" />
                  <stop offset="50%" stopColor="#38bdf8" />
                  <stop offset="100%" stopColor="#7c3aed" />
                </linearGradient>
              </defs>

              {/* Frosted crystal ring track & fine beveled borders */}
              <circle
                cx="100"
                cy="100"
                r={RING_RADIUS}
                fill="none"
                stroke="rgba(186, 230, 253, 0.34)"
                strokeWidth="13"
              />
              <circle
                cx="100"
                cy="100"
                r={RING_RADIUS + 7}
                fill="none"
                stroke="rgba(56, 189, 248, 0.28)"
                strokeWidth="0.9"
              />
              <circle
                cx="100"
                cy="100"
                r={RING_RADIUS - 7}
                fill="none"
                stroke="rgba(56, 189, 248, 0.24)"
                strokeWidth="0.9"
              />

              {/* Subtle outer luminous aura under the diamond arc */}
              <motion.circle
                cx="100"
                cy="100"
                r={RING_RADIUS}
                fill="none"
                stroke="url(#diamondRimGrad)"
                strokeOpacity="0.36"
                strokeWidth="16"
                strokeLinecap="round"
                strokeDasharray={RING_CIRCUMFERENCE}
                transform="rotate(-90 100 100)"
                initial={false}
                animate={{ strokeDashoffset: dashOffset }}
                transition={{ type: 'spring', stiffness: 120, damping: 22 }}
              />

              {/* Primary faceted blue-diamond filler stroke */}
              <motion.circle
                cx="100"
                cy="100"
                r={RING_RADIUS}
                fill="none"
                stroke="url(#diamondRingFillerPattern)"
                strokeWidth="13.5"
                strokeLinecap="round"
                strokeDasharray={RING_CIRCUMFERENCE}
                transform="rotate(-90 100 100)"
                initial={false}
                animate={{ strokeDashoffset: dashOffset }}
                transition={{ type: 'spring', stiffness: 120, damping: 22 }}
              />

              {/* Crisp specular highlight glint tracing the faceted arc */}
              <motion.circle
                cx="100"
                cy="100"
                r={RING_RADIUS}
                fill="none"
                stroke="url(#diamondRingGloss)"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeDasharray={RING_CIRCUMFERENCE}
                transform="rotate(-90 100 100)"
                initial={false}
                animate={{ strokeDashoffset: dashOffset }}
                transition={{ type: 'spring', stiffness: 120, damping: 22 }}
              />

              {/* Gleaming 4-point SVG star perched on the leading tip of the XP progress */}
              {progress.progressRatio > 0.01 && (
                <g transform={`translate(${tipX}, ${tipY})`}>
                  <circle r="8.5" fill="rgba(56, 189, 248, 0.28)" />
                  <g className="diamond-tip-star">
                    <path
                      d="M0 -8.5L2.1 -2.1L8.5 0L2.1 2.1L0 8.5L-2.1 2.1L-8.5 0L-2.1 -2.1Z"
                      fill="#ffffff"
                      stroke="#38bdf8"
                      strokeWidth="0.7"
                    />
                    <circle r="1.8" fill="#ffffff" />
                  </g>
                </g>
              )}
            </svg>
          ) : isObsidian ? (
            <svg
              className="h-full w-full overflow-visible"
              viewBox="0 0 200 200"
              aria-label={`Level ${progress.level} obsidian gold progress ring`}
            >
              <defs>
                <clipPath id="obsidianRingInnerClip">
                  <circle cx="100" cy="100" r={RING_RADIUS - 7} />
                </clipPath>
                <radialGradient id="obsidianInnerScrim" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#040406" stopOpacity="0.64" />
                  <stop offset="56%" stopColor="#050508" stopOpacity="0.34" />
                  <stop offset="86%" stopColor="#070506" stopOpacity="0.52" />
                  <stop offset="100%" stopColor="#030305" stopOpacity="0.82" />
                </radialGradient>
                <linearGradient id="obsidianGoldRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#fff7d6" />
                  <stop offset="32%" stopColor="#f3d27a" />
                  <stop offset="68%" stopColor="#d4a63a" />
                  <stop offset="100%" stopColor="#8c5a12" />
                </linearGradient>
                <linearGradient id="obsidianGoldBezel" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#fef08a" stopOpacity="0.82" />
                  <stop offset="50%" stopColor="#c9952a" stopOpacity="0.44" />
                  <stop offset="100%" stopColor="#fef08a" stopOpacity="0.72" />
                </linearGradient>
                <linearGradient id="obsidianRingSpecular" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.88" />
                  <stop offset="45%" stopColor="#fef08a" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#f3d27a" stopOpacity="0.12" />
                </linearGradient>
              </defs>

              {/* Outer horology gold bezel hairline & precision ticks */}
              <circle
                cx="100"
                cy="100"
                r={RING_RADIUS + 8}
                fill="none"
                stroke="url(#obsidianGoldBezel)"
                strokeWidth="0.85"
              />
              {OBSIDIAN_BEZEL_TICKS.map((t) =>
                t.isCardinal ? (
                  <g key={t.i} transform={`translate(${t.cx}, ${t.cy}) rotate(45)`}>
                    <rect
                      x="-2.1"
                      y="-2.1"
                      width="4.2"
                      height="4.2"
                      fill="#f3d27a"
                      stroke="#fff7d6"
                      strokeWidth="0.45"
                    />
                  </g>
                ) : (
                  <line
                    key={t.i}
                    x1={t.x1}
                    y1={t.y1}
                    x2={t.x2}
                    y2={t.y2}
                    stroke={t.isMajor ? '#f3d27a' : '#d4a63a'}
                    strokeOpacity={t.isMajor ? 0.68 : 0.34}
                    strokeWidth={t.isMajor ? 1.15 : 0.75}
                    strokeLinecap="round"
                  />
                )
              )}

              {/* Clipped volcanic obsidian & molten-gold veins inside the ring */}
              <g clipPath="url(#obsidianRingInnerClip)">
                <image
                  href={OBSIDIAN_RING_INNER}
                  x={100 - (RING_RADIUS - 7)}
                  y={100 - (RING_RADIUS - 7)}
                  width={(RING_RADIUS - 7) * 2}
                  height={(RING_RADIUS - 7) * 2}
                  preserveAspectRatio="xMidYMid slice"
                />
                <circle
                  cx="100"
                  cy="100"
                  r={RING_RADIUS - 7}
                  fill="url(#obsidianInnerScrim)"
                />
              </g>

              {/* Fine engraved inner antique-gold bezel framing the stone */}
              <circle
                cx="100"
                cy="100"
                r={RING_RADIUS - 7}
                fill="none"
                stroke="url(#obsidianGoldBezel)"
                strokeWidth="1.25"
              />
              <circle
                cx="100"
                cy="100"
                r={RING_RADIUS - 10.5}
                fill="none"
                stroke="rgba(243, 210, 122, 0.22)"
                strokeWidth="0.6"
                strokeDasharray="2 3"
              />

              {/* Dark volcanic track behind the gold progress arc */}
              <circle
                cx="100"
                cy="100"
                r={RING_RADIUS}
                fill="none"
                stroke="rgba(229, 184, 75, 0.14)"
                strokeWidth="12"
              />

              {/* Warm golden aura under the gold arc */}
              <motion.circle
                cx="100"
                cy="100"
                r={RING_RADIUS}
                fill="none"
                stroke="url(#obsidianGoldRingGrad)"
                strokeOpacity="0.32"
                strokeWidth="15.5"
                strokeLinecap="round"
                strokeDasharray={RING_CIRCUMFERENCE}
                transform="rotate(-90 100 100)"
                initial={false}
                animate={{ strokeDashoffset: dashOffset }}
                transition={{ type: 'spring', stiffness: 120, damping: 22 }}
              />

              {/* Primary molten gold progress ring */}
              <motion.circle
                cx="100"
                cy="100"
                r={RING_RADIUS}
                fill="none"
                stroke="url(#obsidianGoldRingGrad)"
                strokeWidth="11.5"
                strokeLinecap="round"
                strokeDasharray={RING_CIRCUMFERENCE}
                transform="rotate(-90 100 100)"
                initial={false}
                animate={{ strokeDashoffset: dashOffset }}
                transition={{ type: 'spring', stiffness: 120, damping: 22 }}
              />

              {/* Specular champagne highlight along the gold ring */}
              <motion.circle
                cx="100"
                cy="100"
                r={RING_RADIUS}
                fill="none"
                stroke="url(#obsidianRingSpecular)"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeDasharray={RING_CIRCUMFERENCE}
                transform="rotate(-90 100 100)"
                initial={false}
                animate={{ strokeDashoffset: dashOffset }}
                transition={{ type: 'spring', stiffness: 120, damping: 22 }}
              />

              {/* Gleaming 4-point gold star at the leading edge of XP progress */}
              {progress.progressRatio > 0.01 && (
                <g transform={`translate(${tipX}, ${tipY})`}>
                  <circle r="8.5" fill="rgba(229, 184, 75, 0.30)" />
                  <g className="diamond-tip-star">
                    <path
                      d="M0 -8L2 -2L8 0L2 2L0 8L-2 2L-8 0L-2 -2Z"
                      fill="#fffbeb"
                      stroke="#d4a63a"
                      strokeWidth="0.65"
                    />
                    <circle r="1.7" fill="#ffffff" />
                  </g>
                </g>
              )}
            </svg>
          ) : (
            <svg
              className="h-full w-full -rotate-90 overflow-visible"
              viewBox="0 0 200 200"
              aria-label={`Level ${progress.level} progress ring`}
            >
              <defs>
                <linearGradient id="momentumRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  {customRing ? (
                    <>
                      <stop offset="0%" stopColor={customRing.stops[0]} />
                      <stop offset="50%" stopColor={customRing.stops[1]} />
                      <stop offset="100%" stopColor={customRing.stops[2]} />
                    </>
                  ) : isLegend ? (
                    <>
                      <stop offset="0%" stopColor="#fde68a" />
                      <stop offset="50%" stopColor="#fbbf24" />
                      <stop offset="100%" stopColor="#d97706" />
                    </>
                  ) : (
                    <>
                      <stop offset="0%" stopColor="var(--accent-2)" />
                      <stop offset="55%" stopColor="#22d3ee" />
                      <stop offset="100%" stopColor="var(--accent)" />
                    </>
                  )}
                </linearGradient>
              </defs>
              <circle
                cx="100"
                cy="100"
                r={RING_RADIUS}
                fill="none"
                stroke="var(--track)"
                strokeWidth="11"
              />
              <motion.circle
                cx="100"
                cy="100"
                r={RING_RADIUS}
                fill="none"
                stroke="url(#momentumRingGrad)"
                strokeWidth="11.5"
                strokeLinecap="round"
                strokeDasharray={RING_CIRCUMFERENCE}
                initial={false}
                animate={{ strokeDashoffset: dashOffset }}
                transition={{ type: 'spring', stiffness: 120, damping: 22 }}
              />
            </svg>
          )}

          <div
            className="absolute inset-0 flex flex-col items-center justify-center text-center"
            style={
              isObsidian
                ? { textShadow: '0 2px 12px rgba(0, 0, 0, 0.92), 0 0 22px rgba(0, 0, 0, 0.78)' }
                : undefined
            }
          >
            <span
              className="flex items-center gap-1 text-[11px] font-semibold tracking-wide"
              style={{
                color: isObsidian
                  ? '#f3d27a'
                  : isLegend
                  ? 'var(--warm)'
                  : 'var(--accent-2)',
              }}
            >
              {isDiamond ? (
                <>
                  <img
                    src={DIAMOND_XP_BUBBLE}
                    alt=""
                    aria-hidden="true"
                    className="h-4 w-4 rounded-full object-contain drop-shadow-[0_1px_5px_rgba(14,165,233,0.45)]"
                  />
                  {isCentury
                    ? 'Century Club'
                    : isLegend
                      ? 'Momentum Legend'
                      : 'Lifelong Level'}
                </>
              ) : isCentury ? (
                <>
                  <Crown className="h-3.5 w-3.5" /> Century Club
                </>
              ) : isLegend ? (
                <>
                  <Sparkles className="h-3.5 w-3.5" /> Momentum Legend
                </>
              ) : (
                'Lifelong Level'
              )}
            </span>
            <motion.span
              key={`lvl-${progress.level}`}
              initial={{ scale: 0.86, opacity: 0.7 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 460, damping: 24 }}
              className="font-display font-mono-num text-[48px] font-extrabold leading-[1.04] tracking-tight text-[var(--text)]"
              style={
                isObsidian
                  ? {
                      color: '#fffcf4',
                      textShadow:
                        '0 2px 14px rgba(0, 0, 0, 0.95), 0 0 18px rgba(229, 184, 75, 0.32)',
                    }
                  : undefined
              }
            >
              {progress.level}
            </motion.span>
            <span
              className={`font-mono-num mt-0.5 text-xs font-medium ${
                isObsidian ? 'text-[#e7dec9]' : 'text-[var(--muted)]'
              }`}
            >
              {progress.isMaxLevel ? (
                '15,000 XP · Max'
              ) : (
                <>
                  <AnimatedNumber value={progress.inLevelXp} /> /{' '}
                  {progress.levelSpan.toLocaleString()} XP
                </>
              )}
            </span>
            <span
              className="font-mono-num mt-0.5 text-[11px] font-semibold"
              style={{ color: isLegend ? 'var(--warm)' : 'var(--accent)' }}
            >
              <AnimatedNumber value={progress.totalXp} /> / {MAX_XP.toLocaleString()} XP
            </span>
          </div>
        </motion.div>

        {/* Core 3 KPI Strip */}
        {isDiamond ? (
          <div className="mt-5 grid w-full grid-cols-3 gap-2.5">
            {/* Key 1: Streak */}
            <motion.div
              whileHover={{ y: -2 }}
              transition={{ type: 'spring', stiffness: 450, damping: 28 }}
              className="diamond-kpi-key rounded-2xl px-2.5 py-3 text-center"
              style={{ '--sheen-delay': '0s' } as React.CSSProperties}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-cover bg-no-repeat"
                style={{
                  backgroundImage: `url(${DIAMOND_KEY_BG})`,
                  backgroundPosition: '18% 24%',
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'radial-gradient(ellipse at 50% 50%, rgba(255, 255, 255, 0.88) 0%, rgba(246, 251, 255, 0.72) 56%, rgba(224, 242, 254, 0.34) 100%)',
                }}
              />
              <span
                aria-hidden="true"
                className="diamond-twinkle pointer-events-none absolute top-1 right-1.5 z-10"
                style={{ '--twinkle-delay': '0.3s', '--twinkle-dur': '3.0s' } as React.CSSProperties}
              >
                <DiamondStarSvg className="h-3 w-3" color="#38bdf8" />
              </span>
              <div className="relative z-10 flex items-center justify-center gap-1 text-[var(--warm)]">
                <Flame className="h-3.5 w-3.5 drop-shadow-[0_1px_2px_rgba(255,255,255,0.9)]" />
                <span
                  className="font-mono-num text-base font-extrabold text-[#07172b]"
                  style={{ textShadow: '0 1px 6px rgba(255, 255, 255, 0.95)' }}
                >
                  {streak}d
                </span>
              </div>
              <div
                className="relative z-10 mt-0.5 text-[11px] font-bold text-[#274463]"
                style={{ textShadow: '0 1px 4px rgba(255, 255, 255, 0.95)' }}
              >
                Streak
              </div>
            </motion.div>

            {/* Key 2: Daily XP / Max */}
            <motion.div
              key={`kpi-xp-${pulseTick}`}
              initial={pulseTick > 0 ? { scale: 1.08 } : false}
              animate={{ scale: 1 }}
              whileHover={{ y: -2 }}
              transition={{ type: 'spring', stiffness: 450, damping: 24 }}
              className="diamond-kpi-key rounded-2xl px-2.5 py-3 text-center"
              style={{ '--sheen-delay': '1.6s' } as React.CSSProperties}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-cover bg-no-repeat"
                style={{
                  backgroundImage: `url(${DIAMOND_KEY_BG})`,
                  backgroundPosition: '54% 50%',
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'radial-gradient(ellipse at 50% 50%, rgba(255, 255, 255, 0.88) 0%, rgba(246, 251, 255, 0.72) 56%, rgba(224, 242, 254, 0.34) 100%)',
                }}
              />
              {pulseTick > 0 && (
                <span
                  key={`kpi-pulse-sheen-${pulseTick}`}
                  aria-hidden="true"
                  className="diamond-pulse-sheen pointer-events-none absolute inset-y-0 left-0 z-10 w-2/3"
                />
              )}
              <span
                aria-hidden="true"
                className="diamond-twinkle pointer-events-none absolute top-1 left-1.5 z-10"
                style={{ '--twinkle-delay': '1.1s', '--twinkle-dur': '2.7s' } as React.CSSProperties}
              >
                <DiamondStarSvg className="h-3 w-3" color="#0284c7" />
              </span>
              <span
                aria-hidden="true"
                className="diamond-twinkle pointer-events-none absolute right-1.5 bottom-1 z-10"
                style={{ '--twinkle-delay': '2.0s', '--twinkle-dur': '3.4s' } as React.CSSProperties}
              >
                <DiamondStarSvg className="h-2.5 w-2.5" color="#7dd3fc" />
              </span>
              <div className="relative z-10 flex items-center justify-center gap-1 text-[#0284c7]">
                <Zap className="h-3.5 w-3.5 drop-shadow-[0_1px_2px_rgba(255,255,255,0.9)]" />
                <span
                  className="font-mono-num text-base font-extrabold text-[#0369a1]"
                  style={{ textShadow: '0 1px 6px rgba(255, 255, 255, 0.96)' }}
                >
                  +<AnimatedNumber value={todayBreakdown.coreXp} />
                </span>
              </div>
              <div
                className="font-mono-num relative z-10 mt-0.5 text-[11px] font-bold text-[#274463]"
                style={{ textShadow: '0 1px 4px rgba(255, 255, 255, 0.95)' }}
              >
                of {todayBreakdown.maxCoreDailyXp} max
              </div>
            </motion.div>

            {/* Key 3: 7d km */}
            <motion.div
              whileHover={{ y: -2 }}
              transition={{ type: 'spring', stiffness: 450, damping: 28 }}
              className="diamond-kpi-key rounded-2xl px-2.5 py-3 text-center"
              style={{ '--sheen-delay': '3.2s' } as React.CSSProperties}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-cover bg-no-repeat"
                style={{
                  backgroundImage: `url(${DIAMOND_KEY_BG})`,
                  backgroundPosition: '82% 76%',
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'radial-gradient(ellipse at 50% 50%, rgba(255, 255, 255, 0.88) 0%, rgba(246, 251, 255, 0.72) 56%, rgba(224, 242, 254, 0.34) 100%)',
                }}
              />
              <span
                aria-hidden="true"
                className="diamond-twinkle pointer-events-none absolute right-1.5 bottom-1 z-10"
                style={{ '--twinkle-delay': '1.7s', '--twinkle-dur': '3.2s' } as React.CSSProperties}
              >
                <DiamondStarSvg className="h-3 w-3" color="#38bdf8" />
              </span>
              <div className="relative z-10 flex items-center justify-center gap-1 text-[var(--accent)]">
                <Footprints className="h-3.5 w-3.5 drop-shadow-[0_1px_2px_rgba(255,255,255,0.9)]" />
                <span
                  className="font-mono-num text-base font-extrabold text-[#07172b]"
                  style={{ textShadow: '0 1px 6px rgba(255, 255, 255, 0.95)' }}
                >
                  <AnimatedNumber value={weeklyKm} formatter={(n) => n.toFixed(1)} />
                </span>
              </div>
              <div
                className="relative z-10 mt-0.5 text-[11px] font-bold text-[#274463]"
                style={{ textShadow: '0 1px 4px rgba(255, 255, 255, 0.95)' }}
              >
                7d km
              </div>
            </motion.div>
          </div>
        ) : isObsidian ? (
          <div className="mt-5 grid w-full grid-cols-3 gap-2.5">
            {/* Key 1: Streak (Obsidian Shard + Thin Gold Border) */}
            <motion.div
              whileHover={{ y: -2 }}
              transition={{ type: 'spring', stiffness: 450, damping: 28 }}
              className="obsidian-kpi-key rounded-2xl px-2.5 py-3 text-center"
              style={{ '--sheen-delay': '0s' } as React.CSSProperties}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-cover bg-no-repeat opacity-90"
                style={{
                  backgroundImage: `url(${OBSIDIAN_KEY_BG})`,
                  backgroundPosition: '14% 22%',
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'radial-gradient(ellipse at 50% 50%, rgba(6, 6, 9, 0.74) 0%, rgba(7, 7, 10, 0.48) 62%, rgba(16, 12, 6, 0.34) 100%)',
                }}
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1.5 left-1.5 h-1.5 w-1.5 border-t border-l border-[#f3d27a]/65"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-1.5 bottom-1.5 h-1.5 w-1.5 border-r border-b border-[#f3d27a]/65"
              />
              <div className="relative z-10 flex items-center justify-center gap-1 text-[#f3d27a]">
                <Flame className="h-3.5 w-3.5 drop-shadow-[0_1px_6px_rgba(229,184,75,0.55)]" />
                <span
                  className="font-mono-num text-base font-extrabold text-[#fffaf0]"
                  style={{ textShadow: '0 2px 10px rgba(0, 0, 0, 0.92)' }}
                >
                  {streak}d
                </span>
              </div>
              <div
                className="relative z-10 mt-0.5 text-[11px] font-semibold text-[#d9cba8]"
                style={{ textShadow: '0 1px 6px rgba(0, 0, 0, 0.9)' }}
              >
                Streak
              </div>
            </motion.div>

            {/* Key 2: Daily XP / Max (Obsidian Shard + Thin Gold Border + Pulse Sweep) */}
            <motion.div
              key={`kpi-xp-${pulseTick}`}
              initial={pulseTick > 0 ? { scale: 1.08 } : false}
              animate={{ scale: 1 }}
              whileHover={{ y: -2 }}
              transition={{ type: 'spring', stiffness: 450, damping: 24 }}
              className="obsidian-kpi-key rounded-2xl px-2.5 py-3 text-center"
              style={{ '--sheen-delay': '1.8s' } as React.CSSProperties}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-cover bg-no-repeat opacity-90"
                style={{
                  backgroundImage: `url(${OBSIDIAN_KEY_BG})`,
                  backgroundPosition: '52% 48%',
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'radial-gradient(ellipse at 50% 50%, rgba(6, 6, 9, 0.74) 0%, rgba(7, 7, 10, 0.48) 62%, rgba(22, 16, 6, 0.34) 100%)',
                }}
              />
              {pulseTick > 0 && (
                <span
                  key={`obs-kpi-pulse-sheen-${pulseTick}`}
                  aria-hidden="true"
                  className="obsidian-pulse-sheen pointer-events-none absolute inset-y-0 left-0 z-10 w-2/3"
                />
              )}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1.5 left-1.5 h-1.5 w-1.5 border-t border-l border-[#fef08a]/75"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-1.5 bottom-1.5 h-1.5 w-1.5 border-r border-b border-[#fef08a]/75"
              />
              <span
                aria-hidden="true"
                className="diamond-twinkle pointer-events-none absolute top-1 right-1.5 z-10"
                style={{ '--twinkle-delay': '0.9s', '--twinkle-dur': '3.0s' } as React.CSSProperties}
              >
                <DiamondStarSvg className="h-2.5 w-2.5" color="#fef08a" />
              </span>
              <div className="relative z-10 flex items-center justify-center gap-1 text-[#fef08a]">
                <Zap className="h-3.5 w-3.5 drop-shadow-[0_1px_6px_rgba(229,184,75,0.65)]" />
                <span
                  className="font-mono-num text-base font-extrabold text-[#f7d982]"
                  style={{
                    textShadow:
                      '0 2px 10px rgba(0, 0, 0, 0.95), 0 0 12px rgba(229, 184, 75, 0.35)',
                  }}
                >
                  +<AnimatedNumber value={todayBreakdown.coreXp} />
                </span>
              </div>
              <div
                className="font-mono-num relative z-10 mt-0.5 text-[11px] font-semibold text-[#d9cba8]"
                style={{ textShadow: '0 1px 6px rgba(0, 0, 0, 0.9)' }}
              >
                of {todayBreakdown.maxCoreDailyXp} max
              </div>
            </motion.div>

            {/* Key 3: 7d km (Obsidian Shard + Thin Gold Border) */}
            <motion.div
              whileHover={{ y: -2 }}
              transition={{ type: 'spring', stiffness: 450, damping: 28 }}
              className="obsidian-kpi-key rounded-2xl px-2.5 py-3 text-center"
              style={{ '--sheen-delay': '3.6s' } as React.CSSProperties}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-cover bg-no-repeat opacity-90"
                style={{
                  backgroundImage: `url(${OBSIDIAN_KEY_BG})`,
                  backgroundPosition: '86% 78%',
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'radial-gradient(ellipse at 50% 50%, rgba(6, 6, 9, 0.74) 0%, rgba(7, 7, 10, 0.48) 62%, rgba(16, 12, 6, 0.34) 100%)',
                }}
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1.5 left-1.5 h-1.5 w-1.5 border-t border-l border-[#f3d27a]/65"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-1.5 bottom-1.5 h-1.5 w-1.5 border-r border-b border-[#f3d27a]/65"
              />
              <div className="relative z-10 flex items-center justify-center gap-1 text-[#f3d27a]">
                <Footprints className="h-3.5 w-3.5 drop-shadow-[0_1px_6px_rgba(229,184,75,0.55)]" />
                <span
                  className="font-mono-num text-base font-extrabold text-[#fffaf0]"
                  style={{ textShadow: '0 2px 10px rgba(0, 0, 0, 0.92)' }}
                >
                  <AnimatedNumber value={weeklyKm} formatter={(n) => n.toFixed(1)} />
                </span>
              </div>
              <div
                className="relative z-10 mt-0.5 text-[11px] font-semibold text-[#d9cba8]"
                style={{ textShadow: '0 1px 6px rgba(0, 0, 0, 0.9)' }}
              >
                7d km
              </div>
            </motion.div>
          </div>
        ) : (
          <div className="mt-5 grid w-full grid-cols-3 gap-2.5">
            <motion.div
              whileHover={{ y: -2 }}
              transition={{ type: 'spring', stiffness: 450, damping: 28 }}
              className="momentum-surface rounded-2xl px-2.5 py-3 text-center"
            >
              <div className="flex items-center justify-center gap-1 text-[var(--warm)]">
                <Flame className="h-3.5 w-3.5" />
                <span className="font-mono-num text-base font-bold text-[var(--text)]">
                  {streak}d
                </span>
              </div>
              <div className="mt-0.5 text-[11px] font-medium text-[var(--muted)]">Streak</div>
            </motion.div>

            <motion.div
              key={`kpi-xp-${pulseTick}`}
              initial={pulseTick > 0 ? { scale: 1.08 } : false}
              animate={{ scale: 1 }}
              whileHover={{ y: -2 }}
              transition={{ type: 'spring', stiffness: 450, damping: 24 }}
              className="momentum-surface rounded-2xl px-2.5 py-3 text-center"
            >
              <div className="flex items-center justify-center gap-1 text-[var(--accent-2)]">
                <Zap className="h-3.5 w-3.5" />
                <span className="font-mono-num text-base font-bold text-[var(--accent-2)]">
                  +<AnimatedNumber value={todayBreakdown.coreXp} />
                </span>
              </div>
              <div className="font-mono-num mt-0.5 text-[11px] font-medium text-[var(--muted)]">
                of {todayBreakdown.maxCoreDailyXp} max
              </div>
            </motion.div>

            <motion.div
              whileHover={{ y: -2 }}
              transition={{ type: 'spring', stiffness: 450, damping: 28 }}
              className="momentum-surface rounded-2xl px-2.5 py-3 text-center"
            >
              <div className="flex items-center justify-center gap-1 text-[var(--accent)]">
                <Footprints className="h-3.5 w-3.5" />
                <span className="font-mono-num text-base font-bold text-[var(--text)]">
                  <AnimatedNumber value={weeklyKm} formatter={(n) => n.toFixed(1)} />
                </span>
              </div>
              <div className="mt-0.5 text-[11px] font-medium text-[var(--muted)]">7d km</div>
            </motion.div>
          </div>
        )}

        {/* Next-Unlock Banner under Ring */}
        {nextUnlock ? (
          <motion.button
            type="button"
            whileHover={{ y: -1.5 }}
            whileTap={{ scale: 0.985 }}
            transition={{ type: 'spring', stiffness: 460, damping: 28 }}
            onClick={onOpenRoadmap}
            className={`momentum-surface group mt-3 flex w-full flex-col gap-2 rounded-2xl px-4 py-3 text-left transition-colors hover:bg-[var(--surface-hover)] ${
              isObsidian ? 'obsidian-gold-card' : ''
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[11px] font-medium text-[var(--muted)]">
                  Next Unlock · Level {nextUnlock.level} · {nextUnlock.type}
                </div>
                <div className="mt-0.5 truncate text-sm font-semibold text-[var(--text)]">
                  {nextUnlock.title}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1 text-xs font-semibold text-[var(--accent)]">
                <span className="font-mono-num">
                  <AnimatedNumber value={nextUnlockXpRemaining} /> XP
                </span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
              </div>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--track)]">
              <motion.div
                className="h-full rounded-full"
                initial={false}
                animate={{ width: `${Math.max(4, Math.round(nextUnlockRatio * 100))}%` }}
                transition={{ type: 'spring', stiffness: 160, damping: 24 }}
                style={{
                  background: 'linear-gradient(90deg, var(--accent-2), var(--accent))',
                }}
              />
            </div>
          </motion.button>
        ) : (
          <motion.button
            type="button"
            whileHover={{ y: -1.5 }}
            whileTap={{ scale: 0.985 }}
            onClick={onOpenRoadmap}
            className={`momentum-surface mt-3 flex w-full items-center justify-between rounded-2xl px-4 py-3 text-left transition-colors hover:bg-[var(--surface-hover)] ${
              isObsidian ? 'obsidian-gold-card' : ''
            }`}
          >
            <div>
              <div className="text-[11px] font-semibold text-[var(--warm)]">
                Level 50 · Hall of Momentum
              </div>
              <div className="text-sm font-semibold text-[var(--text)]">
                All {ROADMAP_MILESTONES.length} Roadmap Unlocks Complete
              </div>
            </div>
            <Crown className="h-5 w-5 shrink-0 text-[var(--warm)]" />
          </motion.button>
        )}

        {/* Daily 4-Pillar Cap Meter */}
        <div
          className={`momentum-surface mt-3 w-full rounded-2xl p-3.5 ${
            isObsidian ? 'obsidian-gold-card' : ''
          }`}
        >
          <div className="mb-2.5 flex items-center justify-between text-xs">
            <span className="font-semibold text-[var(--text)]">Daily Pillar Caps</span>
            <span className="font-mono-num text-[var(--muted)]">
              <AnimatedNumber value={todayBreakdown.coreXp} /> / {todayBreakdown.maxCoreDailyXp} XP
              {todayBreakdown.bonusXp > 0 ? ` (+${todayBreakdown.bonusXp} bonus)` : ''}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {pillarsOrder.map((p) => {
              const info = todayBreakdown.pillars[p];
              const pct = Math.min(
                100,
                Math.round((info.earnedXp / Math.max(1, info.activeMaxXp)) * 100)
              );
              const isBoosted = boostedPillar?.pillar === p;
              return (
                <div key={p} className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-medium text-[var(--text)]">{info.label}</span>
                    <motion.span
                      key={isBoosted ? `${p}-${boostedPillar.tick}` : p}
                      initial={isBoosted ? { scale: 1.25 } : false}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', stiffness: 460, damping: 20 }}
                      className="font-mono-num"
                      style={{ color: isBoosted ? PILLAR_META[p].color : 'var(--muted)' }}
                    >
                      {info.earnedXp}/{info.activeMaxXp}
                    </motion.span>
                  </div>
                  <div className="relative h-1.5 overflow-hidden rounded-full bg-[var(--track)]">
                    <motion.div
                      className="relative h-full overflow-hidden rounded-full"
                      initial={false}
                      animate={{ width: `${pct}%` }}
                      transition={{ type: 'spring', stiffness: 180, damping: 22 }}
                      style={{
                        backgroundColor: PILLAR_META[p].color,
                        boxShadow: isBoosted
                          ? `0 0 12px ${PILLAR_META[p].color}`
                          : undefined,
                      }}
                    >
                      {isBoosted && (
                        <span
                          key={`shimmer-${boostedPillar.tick}`}
                          className="animate-pillar-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/85 to-transparent"
                        />
                      )}
                    </motion.div>
                  </div>
                  {p === 'fitness' && todayActiveCalBurn > 0 && (
                    <div className="font-mono-num truncate text-[10px] text-[var(--muted)]">
                      {progress.level >= 15
                        ? `${todayActiveCalBurn.toLocaleString()} active kcal · +${calAction?.xpEarned ?? 0} XP`
                        : `${todayActiveCalBurn.toLocaleString()} active kcal · XP at Lvl 15`}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
