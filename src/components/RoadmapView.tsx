import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight, CheckCircle2, Crown, Lock, Sparkles } from 'lucide-react';
import type { AppView, MomentumStore, Pillar } from '../lib/types';
import {
  FULL_MAX_DAILY_XP,
  PILLAR_META,
  STARTING_MAX_DAILY_XP,
  getMaxDailyXp,
} from '../lib/xpEngine';
import {
  ROADMAP_MILESTONES,
  getFunStatDisplay,
  type LifetimeAggregates,
} from '../lib/roadmapData';

interface RoadmapViewProps {
  store: MomentumStore;
  activeLevel: number;
  effectiveXp: number;
  aggregates: LifetimeAggregates;
  onSwitchView: (view: AppView) => void;
  onOpenWrappedModal: () => void;
}

type FilterKey = 'all' | 'unlocked' | 'locked' | 'fun' | 'features';

export const RoadmapView: React.FC<RoadmapViewProps> = ({
  store,
  activeLevel,
  effectiveXp,
  aggregates,
  onSwitchView,
  onOpenWrappedModal,
}) => {
  const [filter, setFilter] = useState<FilterKey>('all');

  const unlockedCount = useMemo(
    () => ROADMAP_MILESTONES.filter((m) => activeLevel >= m.level).length,
    [activeLevel]
  );

  const filtered = useMemo(() => {
    return ROADMAP_MILESTONES.filter((m) => {
      const isUnlocked = activeLevel >= m.level;
      if (filter === 'unlocked') return isUnlocked;
      if (filter === 'locked') return !isUnlocked;
      if (filter === 'fun') return m.type === 'Fun Info Segment';
      if (filter === 'features') return m.type !== 'Fun Info Segment';
      return true;
    });
  }, [activeLevel, filter]);

  const activeMaxDaily = getMaxDailyXp(activeLevel);
  const pillarsOrder: Pillar[] = ['finance', 'fitness', 'mindfulness', 'focus'];

  const customPillar = store.customAction.pillar;

  const dailyXpBoosts = [
    { level: 4, label: 'Multivitamin Key (Fitness)', boost: 10 },
    { level: 5, label: 'Garmin Weight Sync (Fitness)', boost: 15 },
    { level: 8, label: 'Mystery Daily Side-Quest', boost: 15 },
    { level: 14, label: 'Boss Battle Focus Sprint', boost: 25 },
    { level: 15, label: 'Active Calories XP (0.04/kcal)', boost: 40 },
    { level: 22, label: `Custom Habit Key (${PILLAR_META[customPillar].label})`, boost: 25 },
    { level: 33, label: 'Gratitude Loot Drop', boost: 25 },
    { level: 45, label: 'Under-Budget Day Bonus', boost: 30 },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Daily XP Economy Summary */}
      <section className="space-y-4 border-b border-[var(--border)] pb-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-[var(--text)]">
              Unlock Roadmap
            </h2>
            <p className="mt-0.5 text-xs text-[var(--muted)]">
              Progressive 15,000 XP curve · {unlockedCount} of {ROADMAP_MILESTONES.length} unlocked
            </p>
          </div>
          <span className="font-mono-num text-xs font-semibold text-[var(--accent-2)]">
            Active Cap: {activeMaxDaily} / {FULL_MAX_DAILY_XP} XP/day
          </span>
        </div>

        {/* Two-Tier Daily XP Progression Card */}
        <div className="momentum-surface space-y-4 rounded-2xl p-4">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div>
              <div className="font-mono-num text-base font-bold text-[var(--text)]">
                {STARTING_MAX_DAILY_XP} XP
              </div>
              <div className="text-[11px] text-[var(--muted)]">Starting (Lvl 1)</div>
            </div>
            <div>
              <div className="font-mono-num text-base font-bold text-[var(--accent)]">
                +{activeMaxDaily - STARTING_MAX_DAILY_XP} / +{FULL_MAX_DAILY_XP - STARTING_MAX_DAILY_XP}
              </div>
              <div className="text-[11px] text-[var(--muted)]">Bonus Unlocked</div>
            </div>
            <div>
              <div className="font-mono-num text-base font-bold text-[var(--accent-2)]">
                {FULL_MAX_DAILY_XP} XP
              </div>
              <div className="text-[11px] text-[var(--muted)]">Full Max (Lvl 45)</div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 border-t border-[var(--border-soft)] pt-3 sm:grid-cols-4">
            {pillarsOrder.map((p) => {
              const meta = PILLAR_META[p];
              const hasCustomKey = p === customPillar;
              const fullMax = meta.fullMax + (hasCustomKey ? 25 : 0);
              let currentCap = meta.startingMax;
              const upcoming: string[] = [];

              if (p === 'fitness') {
                if (activeLevel >= 4) currentCap += 10;
                else upcoming.push('+10 L4');
                if (activeLevel >= 5) currentCap += 15;
                else upcoming.push('+15 L5');
                if (activeLevel >= 15) currentCap += 40;
                else upcoming.push('+40 L15');
                if (hasCustomKey) {
                  if (activeLevel >= 22) currentCap += 25;
                  else upcoming.push('+25 L22');
                }
              } else if (p === 'mindfulness') {
                if (activeLevel >= 8) currentCap += 15;
                else upcoming.push('+15 L8');
                if (hasCustomKey) {
                  if (activeLevel >= 22) currentCap += 25;
                  else upcoming.push('+25 L22');
                }
                if (activeLevel >= 33) currentCap += 25;
                else upcoming.push('+25 L33');
              } else {
                const bonusUnlocked = activeLevel >= meta.unlockLevel;
                if (bonusUnlocked) currentCap += meta.unlockBonus;
                else upcoming.push(`+${meta.unlockBonus} L${meta.unlockLevel}`);
                if (hasCustomKey) {
                  if (activeLevel >= 22) currentCap += 25;
                  else upcoming.push('+25 L22');
                }
              }

              const statusLabel =
                upcoming.length === 0 ? 'Full tier active' : upcoming.join(' · ');

              return (
                <div key={p} className="space-y-0.5">
                  <div className="text-xs font-semibold text-[var(--text)]">{meta.label}</div>
                  <div className="font-mono-num text-xs" style={{ color: meta.color }}>
                    {currentCap} / {fullMax} XP
                  </div>
                  <div className="text-[10.5px] text-[var(--muted)]">{statusLabel}</div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-1.5 border-t border-[var(--border-soft)] pt-3 sm:grid-cols-2">
            {dailyXpBoosts.map((b) => {
              const unlocked = activeLevel >= b.level;
              return (
                <div
                  key={b.level}
                  className="flex items-center justify-between gap-2 text-xs"
                >
                  <span
                    className={`truncate ${
                      unlocked ? 'font-medium text-[var(--text)]' : 'text-[var(--muted)]'
                    }`}
                  >
                    Lvl {b.level} · {b.label}
                  </span>
                  <span
                    className={`font-mono-num shrink-0 font-semibold ${
                      unlocked ? 'text-[var(--accent-2)]' : 'text-[var(--muted)]'
                    }`}
                  >
                    +{b.boost} XP/d
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Interactive Filter Tabs */}
        <div className="flex flex-wrap gap-1.5 rounded-2xl bg-[var(--surface)] border border-[var(--border-soft)] p-1.5">
          {(
            [
              { id: 'all', label: `All (${ROADMAP_MILESTONES.length})` },
              { id: 'unlocked', label: `Unlocked (${unlockedCount})` },
              {
                id: 'locked',
                label: `Locked (${ROADMAP_MILESTONES.length - unlockedCount})`,
              },
              { id: 'fun', label: 'Fun Stats' },
              { id: 'features', label: 'Features' },
            ] as const
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`relative min-h-[38px] flex-1 whitespace-nowrap rounded-xl px-3 text-xs font-semibold transition-colors ${
                  active ? 'text-[var(--bg)]' : 'text-[var(--muted)] hover:text-[var(--text)]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="roadmapFilterPill"
                    transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-[var(--text)]"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Milestone List */}
      <section className="space-y-3">
        {filtered.map((m, idx) => {
          const unlocked = activeLevel >= m.level;
          const xpRemaining = Math.max(0, m.xpRequired - effectiveXp);
          const pct = Math.min(
            100,
            m.xpRequired === 0 ? 100 : Math.round((effectiveXp / m.xpRequired) * 100)
          );
          const funStat =
            unlocked && m.funStatKey
              ? getFunStatDisplay(m.funStatKey, aggregates, store)
              : null;

          return (
            <motion.article
              key={m.level}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: unlocked ? 1 : 0.85, y: 0 }}
              transition={{
                duration: 0.22,
                delay: Math.min(idx * 0.025, 0.2),
                ease: [0.16, 1, 0.3, 1],
              }}
              className={`rounded-2xl border p-4 transition-colors ${
                unlocked
                  ? 'border-[var(--border)] bg-[var(--surface)]'
                  : 'border-[var(--border-soft)] bg-transparent'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="font-mono-num flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[var(--muted)]">
                    <span
                      className={`font-bold ${
                        unlocked ? 'text-[var(--accent-2)]' : 'text-[var(--muted)]'
                      }`}
                    >
                      Level {m.level}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{m.xpRequired.toLocaleString()} XP</span>
                    <span aria-hidden="true">·</span>
                    <span>{m.type}</span>
                    {m.dailyXpBoost && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[var(--warm)]">
                          +{m.dailyXpBoost} XP/day
                        </span>
                      </>
                    )}
                  </div>

                  <h3 className="mt-1 text-sm font-bold text-[var(--text)]">
                    {m.title}
                  </h3>
                  <p className="mt-0.5 text-xs leading-relaxed text-[var(--muted)]">
                    {m.description}
                  </p>
                </div>

                <div className="shrink-0 pt-0.5">
                  {unlocked ? (
                    m.level === 50 ? (
                      <Crown className="h-5 w-5 text-[var(--warm)]" />
                    ) : (
                      <CheckCircle2 className="h-5 w-5 text-[var(--accent-2)]" />
                    )
                  ) : (
                    <Lock className="h-4 w-4 text-[var(--muted)]" />
                  )}
                </div>
              </div>

              {/* Live Fun Stat Readout when Unlocked */}
              {funStat && (
                <div className="mt-3 rounded-xl bg-[var(--bg-soft)] border border-[var(--border-soft)] px-3.5 py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-mono-num text-sm font-bold text-[var(--accent)]">
                      {funStat.headline}
                    </div>
                    {m.funStatKey === 'annualWrapped' && (
                      <button
                        type="button"
                        onClick={onOpenWrappedModal}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-[var(--accent)]/15 px-2.5 text-xs font-bold text-[var(--accent)] hover:bg-[var(--accent)]/25"
                      >
                        <Sparkles className="h-3.5 w-3.5" /> Open Wrapped
                      </button>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--muted)]">{funStat.detail}</p>
                </div>
              )}

              {/* Action link or Lock Progress */}
              {unlocked && m.viewTarget ? (
                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    onClick={() => onSwitchView(m.viewTarget as AppView)}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-[var(--surface-strong)] px-3 text-xs font-semibold text-[var(--text)] hover:bg-[var(--surface-hover)]"
                  >
                    Open feature
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : !unlocked ? (
                <div className="mt-3 space-y-1.5">
                  <div className="font-mono-num flex items-center justify-between text-[11px] text-[var(--muted)]">
                    <span>{xpRemaining.toLocaleString()} XP needed</span>
                    <span>{pct}%</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-[var(--track)]">
                    <div
                      className="h-full rounded-full bg-[var(--muted)]/55"
                      style={{ width: `${Math.max(2, pct)}%` }}
                    />
                  </div>
                </div>
              ) : null}
            </motion.article>
          );
        })}
      </section>
    </div>
  );
};
