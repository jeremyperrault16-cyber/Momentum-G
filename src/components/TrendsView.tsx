import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Award, Compass, Flame, Lock, TrendingUp } from 'lucide-react';
import type { MomentumStore, Pillar } from '../lib/types';
import {
  MAX_XP,
  PILLAR_META,
  calcDayXPBreakdown,
  getLevelProgress,
  xpForLevel,
} from '../lib/xpEngine';
import { dateOffset } from '../lib/storage';
import type { LifetimeAggregates } from '../lib/roadmapData';

interface TrendsViewProps {
  store: MomentumStore;
  activeLevel: number;
  effectiveXp: number;
  aggregates: LifetimeAggregates;
  onOpenRoadmap: () => void;
}

type TrendMetric = 'xp' | 'cad' | 'pushups' | 'happiness' | 'km';

function smoothSvgPath(pts: Array<{ x: number; y: number }>): string {
  if (!pts.length) return '';
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
  let p = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const cx = ((a.x + b.x) / 2).toFixed(1);
    p += ` C ${cx} ${a.y.toFixed(1)}, ${cx} ${b.y.toFixed(1)}, ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
  }
  return p;
}

function letterGrade(activeDaysOf30: number): string {
  const ratio = activeDaysOf30 / 30;
  if (ratio >= 0.85) return 'A+';
  if (ratio >= 0.7) return 'A';
  if (ratio >= 0.5) return 'B';
  if (ratio >= 0.25) return 'C';
  return 'D';
}

export const TrendsView: React.FC<TrendsViewProps> = ({
  store,
  activeLevel,
  effectiveXp,
  aggregates,
  onOpenRoadmap,
}) => {
  const [daysRange, setDaysRange] = useState<7 | 30>(7);
  const [metric, setMetric] = useState<TrendMetric>('xp');

  const chart = useMemo(() => {
    const vals: number[] = [];
    for (let i = daysRange - 1; i >= 0; i--) {
      const rec = store.days[dateOffset(-i)];
      let v = 0;
      if (rec) {
        if (metric === 'xp') {
          v = calcDayXPBreakdown(
            rec,
            activeLevel,
            store.goals.cad,
            store.customAction.pillar
          ).totalXp;
        } else if (metric === 'cad') {
          v = Number(rec.cad || 0);
        } else if (metric === 'pushups') {
          v = Number(rec.pushups || 0);
        } else if (metric === 'happiness') {
          v = (Number(rec.morningHappy || 7) + Number(rec.nightHappy || 7)) / 2;
        } else if (metric === 'km') {
          v = Number(rec.km || 0);
        }
      }
      vals.push(v);
    }
    const floorMax =
      metric === 'happiness'
        ? 10
        : metric === 'km'
        ? 10
        : metric === 'cad'
        ? store.goals.cad || 35
        : metric === 'pushups'
        ? 60
        : 230;
    const maxVal = Math.max(floorMax, ...vals, 1);
    const w = 360;
    const h = 152;
    const pad = 16;
    const coords = vals.map((v, i) => ({
      x: pad + (i / Math.max(1, vals.length - 1)) * (w - pad * 2),
      y: h - pad - (v / maxVal) * (h - pad * 2),
    }));
    const line = smoothSvgPath(coords);
    const area = `${line} L ${coords[coords.length - 1].x.toFixed(1)} ${(h - pad).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(h - pad).toFixed(1)} Z`;
    const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
    const colorMap: Record<TrendMetric, string> = {
      xp: 'var(--accent-2)',
      cad: 'var(--warm)',
      pushups: 'var(--purple)',
      happiness: 'var(--rose)',
      km: 'var(--accent)',
    };
    return { coords, line, area, avg, color: colorMap[metric] };
  }, [store.days, store.goals.cad, store.customAction.pillar, activeLevel, daysRange, metric]);

  // Gate entire Trends tab at Level 6 (1,091 XP) per user decision
  if (activeLevel < 6) {
    const xpNeeded = Math.max(0, xpForLevel(6) - effectiveXp);
    const pct = Math.min(100, Math.round((effectiveXp / xpForLevel(6)) * 100));
    return (
      <section className="momentum-surface space-y-4 rounded-2xl p-6 text-center">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[var(--surface-strong)] text-[var(--muted)]">
          <Lock className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-lg font-extrabold text-[var(--text)]">
            Trends Unlocks at Level 6
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
            Reach 1,091 XP to unlock 7-day & 30-day growth charts, followed by Mastery Badges
            (Lvl 18), Monthly Scorecards (Lvl 30), Weekly Forecast (Lvl 38), and the 4-Pillar
            Radar Chart (Lvl 42).
          </p>
        </div>
        <div className="mx-auto max-w-xs space-y-1.5">
          <div className="font-mono-num flex justify-between text-xs text-[var(--muted)]">
            <span>{xpNeeded.toLocaleString()} XP remaining</span>
            <span>{pct}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-[var(--track)]">
            <div
              className="h-full rounded-full bg-[var(--accent)]"
              style={{ width: `${Math.max(4, pct)}%` }}
            />
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenRoadmap}
          className="min-h-[44px] rounded-xl bg-[var(--surface-strong)] px-4 text-xs font-bold text-[var(--text)] hover:bg-[var(--surface-hover)]"
        >
          View Full Unlock Roadmap
        </button>
      </section>
    );
  }

  const pillars: Pillar[] = ['finance', 'fitness', 'mindfulness', 'focus'];
  const progress = getLevelProgress(effectiveXp);

  // Level 42 Radar chart geometry (4 axes: top Finance, right Fitness, bottom Mindfulness, left Focus)
  const maxPillarTotal = Math.max(
    100,
    ...pillars.map((p) => aggregates.pillarTotals[p])
  );
  const radarNorm = {
    finance: Math.max(0.15, aggregates.pillarTotals.finance / maxPillarTotal),
    fitness: Math.max(0.15, aggregates.pillarTotals.fitness / maxPillarTotal),
    mindfulness: Math.max(0.15, aggregates.pillarTotals.mindfulness / maxPillarTotal),
    focus: Math.max(0.15, aggregates.pillarTotals.focus / maxPillarTotal),
  };
  const cx = 110;
  const cy = 110;
  const maxR = 76;
  const radarPoints = [
    `${cx},${(cy - maxR * radarNorm.finance).toFixed(1)}`,
    `${(cx + maxR * radarNorm.fitness).toFixed(1)},${cy}`,
    `${cx},${(cy + maxR * radarNorm.mindfulness).toFixed(1)}`,
    `${(cx - maxR * radarNorm.focus).toFixed(1)},${cy}`,
  ].join(' ');

  const paceDaily = Math.max(aggregates.avg7dXp, 1);
  const daysToNextLevel = progress.isMaxLevel
    ? 0
    : Math.ceil(progress.xpToNext / paceDaily);
  const daysTo50 =
    effectiveXp >= MAX_XP ? 0 : Math.ceil((MAX_XP - effectiveXp) / paceDaily);

  return (
    <div className="space-y-6">
      {/* Level 6: 7d & 30d Trends Chart */}
      <section className="space-y-3 border-b border-[var(--border)] pb-6">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-[var(--text)]">Trends</h2>
            <p className="text-xs text-[var(--muted)]">Lvl 6 · 7d & 30d growth proof</p>
          </div>
          <div className="flex gap-1 rounded-xl bg-[var(--surface)] border border-[var(--border-soft)] p-1">
            {([7, 30] as const).map((r) => {
              const active = daysRange === r;
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => setDaysRange(r)}
                  className={`relative min-h-[36px] rounded-lg px-3 text-xs font-bold transition-colors ${
                    active ? 'text-[#05111f]' : 'text-[var(--muted)] hover:text-[var(--text)]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="trendsRangePill"
                      transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-[var(--accent-2)]"
                    />
                  )}
                  <span className="relative z-10">{r}d</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'xp', label: 'Daily XP' },
              { id: 'cad', label: 'CAD Spent' },
              { id: 'pushups', label: 'Push-ups' },
              { id: 'happiness', label: 'Happiness' },
              { id: 'km', label: 'Distance (km)' },
            ] as const
          ).map((m) => {
            const active = metric === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setMetric(m.id)}
                className={`relative min-h-[38px] rounded-xl px-3 text-xs font-semibold transition-colors ${
                  active
                    ? 'text-[var(--bg)]'
                    : 'bg-[var(--surface)] border border-[var(--border-soft)] text-[var(--muted)] hover:text-[var(--text)]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="trendsMetricPill"
                    transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-[var(--text)]"
                  />
                )}
                <span className="relative z-10">{m.label}</span>
              </button>
            );
          })}
        </div>

        <div className="momentum-surface rounded-2xl p-4">
          <svg
            key={`${metric}-${daysRange}`}
            className="block h-[152px] w-full overflow-visible"
            viewBox="0 0 360 152"
          >
            <defs>
              <linearGradient id="trendGradFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={chart.color} stopOpacity="0.3" />
                <stop offset="100%" stopColor={chart.color} stopOpacity="0" />
              </linearGradient>
            </defs>
            <motion.path
              d={chart.area}
              fill="url(#trendGradFill)"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.45 }}
            />
            <motion.path
              d={chart.line}
              fill="none"
              stroke={chart.color}
              strokeWidth="3"
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.62, ease: [0.16, 1, 0.3, 1] }}
            />
            {daysRange === 7
              ? chart.coords.map((c, idx) => (
                  <motion.circle
                    key={idx}
                    cx={c.x}
                    cy={c.y}
                    r="4"
                    fill={chart.color}
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: 0.1 + idx * 0.04, type: 'spring', stiffness: 460, damping: 24 }}
                  />
                ))
              : chart.coords.length > 0 && (
                  <motion.circle
                    cx={chart.coords[chart.coords.length - 1].x}
                    cy={chart.coords[chart.coords.length - 1].y}
                    r="4.5"
                    fill={chart.color}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.35, type: 'spring', stiffness: 460, damping: 24 }}
                  />
                )}
          </svg>
          <div className="font-mono-num mt-2 flex justify-between text-xs text-[var(--muted)]">
            <span>{daysRange} days ago</span>
            <span>Avg: {chart.avg.toFixed(1)}</span>
            <span>Today</span>
          </div>
        </div>
      </section>

      {/* Level 18: Category Mastery Badges */}
      <section className="space-y-3 border-b border-[var(--border)] pb-6">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-base font-bold text-[var(--text)]">
            <Award className="h-4 w-4 text-[var(--warm)]" />
            Category Mastery Badges
          </h3>
          <span className="text-xs text-[var(--muted)]">Lvl 18</span>
        </div>
        {activeLevel >= 18 ? (
          <div className="grid grid-cols-2 gap-2.5">
            {pillars.map((p) => {
              const xp = aggregates.pillarTotals[p];
              const tier =
                xp >= 2500
                  ? 'Gold Crest'
                  : xp >= 1000
                  ? 'Silver Crest'
                  : xp >= 250
                  ? 'Bronze Crest'
                  : 'Initiate';
              const nextGoal = xp >= 2500 ? 2500 : xp >= 1000 ? 2500 : xp >= 250 ? 1000 : 250;
              return (
                <div key={p} className="momentum-surface rounded-2xl p-3.5">
                  <div className="text-xs font-semibold text-[var(--muted)]">
                    {PILLAR_META[p].label}
                  </div>
                  <div
                    className="mt-0.5 text-sm font-bold"
                    style={{ color: PILLAR_META[p].color }}
                  >
                    {tier}
                  </div>
                  <div className="font-mono-num mt-1 text-xs text-[var(--muted)]">
                    {xp.toLocaleString()} / {nextGoal.toLocaleString()} XP
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-xs text-[var(--muted)]">
            Locked — unlocks at Level 18 ({Math.max(0, xpForLevel(18) - effectiveXp).toLocaleString()} XP away).
          </p>
        )}
      </section>

      {/* Level 30: Monthly Discipline Scorecards */}
      {activeLevel >= 30 && (
        <section className="space-y-3 border-b border-[var(--border)] pb-6">
          <div className="flex items-baseline justify-between">
            <h3 className="text-base font-bold text-[var(--text)]">
              Monthly Discipline Scorecards
            </h3>
            <span className="text-xs text-[var(--muted)]">Lvl 30 · Last 30 days</span>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {pillars.map((p) => {
              const activeDays = aggregates.last30dPillarActiveDays[p];
              return (
                <div key={p} className="momentum-surface rounded-2xl p-3.5 text-center">
                  <div className="text-xs text-[var(--muted)]">{PILLAR_META[p].label}</div>
                  <div
                    className="font-display mt-1 text-2xl font-extrabold"
                    style={{ color: PILLAR_META[p].color }}
                  >
                    {letterGrade(activeDays)}
                  </div>
                  <div className="font-mono-num mt-0.5 text-[11px] text-[var(--muted)]">
                    {activeDays}/30 days
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Level 38: Weekly XP Forecast & Pacer */}
      {activeLevel >= 38 && (
        <section className="space-y-3 border-b border-[var(--border)] pb-6">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-base font-bold text-[var(--text)]">
              <TrendingUp className="h-4 w-4 text-[var(--accent-2)]" />
              Weekly XP Forecast & Pacer
            </h3>
            <span className="text-xs text-[var(--muted)]">Lvl 38</span>
          </div>
          <div className="momentum-surface grid grid-cols-3 gap-2 rounded-2xl p-4 text-center">
            <div>
              <div className="font-mono-num text-base font-bold text-[var(--text)]">
                {Math.round(aggregates.avg7dXp * 7).toLocaleString()} XP
              </div>
              <div className="text-[11px] text-[var(--muted)]">Projected 7d</div>
            </div>
            <div>
              <div className="font-mono-num text-base font-bold text-[var(--accent)]">
                {aggregates.avg7dXp > 0 ? `${daysToNextLevel}d` : '—'}
              </div>
              <div className="text-[11px] text-[var(--muted)]">Next Level ETA</div>
            </div>
            <div>
              <div className="font-mono-num text-base font-bold text-[var(--accent-2)]">
                {effectiveXp >= MAX_XP ? 'Reached' : aggregates.avg7dXp > 0 ? `${daysTo50}d` : '—'}
              </div>
              <div className="text-[11px] text-[var(--muted)]">Lvl 50 ETA</div>
            </div>
          </div>
        </section>
      )}

      {/* Level 42: Category Balance Radar Chart & Level 44: Habit Combo Multiplier */}
      {(activeLevel >= 42 || activeLevel >= 44) && (
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {activeLevel >= 42 && (
            <div className="momentum-surface flex flex-col items-center rounded-2xl p-4">
              <div className="mb-2 flex w-full items-center justify-between">
                <h3 className="flex items-center gap-1.5 text-sm font-bold text-[var(--text)]">
                  <Compass className="h-4 w-4 text-[var(--accent)]" />
                  4-Pillar Balance Radar
                </h3>
                <span className="text-xs text-[var(--muted)]">Lvl 42</span>
              </div>
              <svg className="h-[210px] w-[210px]" viewBox="0 0 220 220">
                {[0.25, 0.5, 0.75, 1].map((scale) => (
                  <polygon
                    key={scale}
                    points={`${cx},${cy - maxR * scale} ${cx + maxR * scale},${cy} ${cx},${cy + maxR * scale} ${cx - maxR * scale},${cy}`}
                    fill="none"
                    stroke="var(--track)"
                    strokeWidth="1"
                  />
                ))}
                <line x1={cx} y1={cy - maxR} x2={cx} y2={cy + maxR} stroke="var(--track)" />
                <line x1={cx - maxR} y1={cy} x2={cx + maxR} y2={cy} stroke="var(--track)" />
                <polygon
                  points={radarPoints}
                  fill="rgba(56, 189, 248, 0.24)"
                  stroke="var(--accent)"
                  strokeWidth="2.5"
                />
                <text x={cx} y={20} textAnchor="middle" fontSize="11" fill="var(--warm)" fontWeight="700">
                  Finance
                </text>
                <text x={cx + maxR + 8} y={cy + 4} textAnchor="start" fontSize="11" fill="var(--accent-2)" fontWeight="700">
                  Fitness
                </text>
                <text x={cx} y={208} textAnchor="middle" fontSize="11" fill="var(--accent)" fontWeight="700">
                  Mind
                </text>
                <text x={cx - maxR - 8} y={cy + 4} textAnchor="end" fontSize="11" fill="var(--purple)" fontWeight="700">
                  Focus
                </text>
              </svg>
            </div>
          )}

          {activeLevel >= 44 && (
            <div className="momentum-surface flex flex-col justify-between rounded-2xl p-4">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="flex items-center gap-1.5 text-sm font-bold text-[var(--text)]">
                    <Flame className="h-4 w-4 text-[var(--warm)]" />
                    Habit Combo Multiplier
                  </h3>
                  <span className="text-xs text-[var(--muted)]">Lvl 44</span>
                </div>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  Counts Perfect Days where Finance, Fitness, Mindfulness, and Focus all earned XP together.
                </p>
              </div>
              <div className="my-4 text-center">
                <div className="font-mono-num text-4xl font-extrabold text-[var(--accent-2)]">
                  {aggregates.perfectFourPillarDays}
                </div>
                <div className="mt-1 text-xs font-medium text-[var(--muted)]">
                  4-Pillar Perfect Days
                </div>
              </div>
              <div className="font-mono-num text-center text-xs text-[var(--accent)]">
                Current Combo Multiplier: {(1 + Math.min(2, aggregates.perfectFourPillarDays * 0.05)).toFixed(2)}×
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
