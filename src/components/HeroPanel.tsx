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
import diamondBrilliantImg from '../assets/images/diamond_logo_emblem_1796783658679.jpg';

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

const RING_RADIUS = 84;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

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
    glow: 'radial-gradient(circle, rgba(56, 189, 248, 0.30) 0%, transparent 72%)',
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
  const dashOffset = RING_CIRCUMFERENCE * (1 - progress.progressRatio);
  const customRing = THEME_RING_STOPS[activeTheme];
  const calAction = todayBreakdown.actions.find((a) => a.id === 'calories');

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

          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span
              className="flex items-center gap-1 text-[11px] font-semibold tracking-wide"
              style={{ color: isLegend ? 'var(--warm)' : 'var(--accent-2)' }}
            >
              {activeTheme === 'diamond' ? (
                <>
                  <img
                    src={diamondBrilliantImg}
                    alt=""
                    aria-hidden="true"
                    className="h-4 w-4 rounded-full object-cover mix-blend-multiply drop-shadow-[0_1px_4px_rgba(14,165,233,0.4)]"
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
            >
              {progress.level}
            </motion.span>
            <span className="font-mono-num mt-0.5 text-xs font-medium text-[var(--muted)]">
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

        {/* Next-Unlock Banner under Ring */}
        {nextUnlock ? (
          <motion.button
            type="button"
            whileHover={{ y: -1.5 }}
            whileTap={{ scale: 0.985 }}
            transition={{ type: 'spring', stiffness: 460, damping: 28 }}
            onClick={onOpenRoadmap}
            className="momentum-surface group mt-3 flex w-full flex-col gap-2 rounded-2xl px-4 py-3 text-left transition-colors hover:bg-[var(--surface-hover)]"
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
            className="momentum-surface mt-3 flex w-full items-center justify-between rounded-2xl px-4 py-3 text-left transition-colors hover:bg-[var(--surface-hover)]"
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
        <div className="momentum-surface mt-3 w-full rounded-2xl p-3.5">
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
