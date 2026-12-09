import React, { useMemo, useState } from 'react';
import { BookOpen, ChevronRight, Lock, Shuffle } from 'lucide-react';
import type { DayRecord, MomentumStore } from '../lib/types';
import { calcDayXPBreakdown, xpForLevel } from '../lib/xpEngine';
import { buildDaySummary } from '../lib/storage';
import type { LifetimeAggregates } from '../lib/roadmapData';

interface JournalViewProps {
  store: MomentumStore;
  activeLevel: number;
  effectiveXp: number;
  aggregates: LifetimeAggregates;
  onOpenDayDetail: (dateKey: string) => void;
}

export const JournalView: React.FC<JournalViewProps> = ({
  store,
  activeLevel,
  effectiveXp,
  aggregates,
  onOpenDayDetail,
}) => {
  const [capsuleIdx, setCapsuleIdx] = useState(0);

  const entries = useMemo(() => {
    return Object.entries(store.days)
      .map(([date, day]) => ({
        date,
        day,
        xp: calcDayXPBreakdown(day, activeLevel, store.goals.cad, store.customAction.pillar)
          .totalXp,
      }))
      .filter((item) => item.xp > 0 || item.day.cad > 0 || item.day.summary)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [store.days, activeLevel, store.goals.cad, store.customAction.pillar]);

  const capsuleList = aggregates.positiveJournalDays;
  const activeCapsule: { date: string; day: DayRecord } | null =
    capsuleList.length > 0 ? capsuleList[capsuleIdx % capsuleList.length] : null;

  return (
    <div className="space-y-6">
      {/* Level 12: Journal History Time Capsule */}
      <section className="space-y-3 border-b border-[var(--border)] pb-6">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[var(--text)]">
              Journal Time Capsule
            </h2>
            <p className="text-xs text-[var(--muted)]">
              Lvl 12 · Rediscover a good day from your archive
            </p>
          </div>
          {activeLevel >= 12 && capsuleList.length > 1 && (
            <button
              type="button"
              onClick={() => {
                const next = Math.floor(Math.random() * capsuleList.length);
                setCapsuleIdx(next === capsuleIdx ? (next + 1) % capsuleList.length : next);
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[var(--surface)] border border-[var(--border-soft)] px-3 text-xs font-semibold text-[var(--text)] hover:bg-[var(--surface-hover)]"
            >
              <Shuffle className="h-3.5 w-3.5" />
              Shuffle
            </button>
          )}
        </div>

        {activeLevel >= 12 ? (
          activeCapsule ? (
            <button
              type="button"
              onClick={() => onOpenDayDetail(activeCapsule.date)}
              className="momentum-surface w-full rounded-2xl p-4 text-left transition-colors hover:bg-[var(--surface-hover)]"
            >
              <div className="font-mono-num flex items-center justify-between text-xs text-[var(--accent)]">
                <span>Memory · {activeCapsule.date}</span>
                <span>Happiness {activeCapsule.day.nightHappy || activeCapsule.day.morningHappy}/10</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text)]">
                {activeCapsule.day.nightGood ||
                  activeCapsule.day.freeJournal ||
                  activeCapsule.day.grats.filter(Boolean).join(' · ')}
              </p>
              <div className="mt-2 text-xs font-semibold text-[var(--muted)]">
                Tap to view full day
              </div>
            </button>
          ) : (
            <div className="momentum-surface rounded-2xl p-4 text-xs text-[var(--muted)]">
              Log a positive Morning, Night, or Journal entry to unlock your first Time Capsule memory.
            </div>
          )
        ) : (
          <div className="momentum-surface flex items-center justify-between gap-3 rounded-2xl px-4 py-3 text-xs text-[var(--muted)]">
            <span>
              Unlocks at Level 12 ({Math.max(0, xpForLevel(12) - effectiveXp).toLocaleString()} XP away).
            </span>
            <Lock className="h-4 w-4 shrink-0" />
          </div>
        )}
      </section>

      {/* Chronological Journal History */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-[var(--text)]">
            <BookOpen className="h-4 w-4 text-[var(--accent)]" />
            Daily Journal
          </h2>
          <span className="font-mono-num text-xs text-[var(--muted)]">
            {entries.length} {entries.length === 1 ? 'day' : 'days'}
          </span>
        </div>

        {entries.length === 0 ? (
          <div className="momentum-surface rounded-2xl p-6 text-center text-sm text-[var(--muted)]">
            No daily logs yet. Complete a Quick XP Action or Check-In on Today to start your journal archive.
          </div>
        ) : (
          <div className="space-y-2.5">
            {entries.map(({ date, day, xp }) => (
              <button
                key={date}
                type="button"
                onClick={() => onOpenDayDetail(date)}
                className="momentum-surface flex w-full items-center justify-between gap-3 rounded-2xl p-4 text-left transition-all hover:bg-[var(--surface-hover)] active:scale-[0.99]"
              >
                <div className="min-w-0 flex-1">
                  <div className="font-mono-num flex items-center gap-2 text-xs">
                    <span className="text-[var(--muted)]">{date}</span>
                    <span aria-hidden="true" className="text-[var(--muted)]">·</span>
                    <span className="font-bold text-[var(--accent-2)]">+{xp} XP</span>
                  </div>
                  <p className="mt-1 truncate text-sm text-[var(--text)]">
                    {day.summary || buildDaySummary(day)}
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-[var(--muted)]" />
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
