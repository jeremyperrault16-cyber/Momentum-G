import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Award, Sparkles, X } from 'lucide-react';
import type { DayRecord, RoadmapMilestone } from '../lib/types';
import type { LifetimeAggregates } from '../lib/roadmapData';
import { PILLAR_META } from '../lib/xpEngine';

interface SheetProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

const BottomSheet: React.FC<SheetProps> = ({ open, title, onClose, children }) => {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 44, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 32, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 430, damping: 34, mass: 0.75 }}
            className="momentum-card max-h-[86vh] w-full max-w-lg overflow-y-auto rounded-t-3xl p-5 pb-8 shadow-2xl sm:rounded-3xl sm:pb-6"
          >
            <div className="mx-auto mb-3.5 h-1.5 w-10 rounded-full bg-[var(--track)] sm:hidden" />
            <div className="mb-4 flex items-center justify-between gap-2">
              <h3 className="text-base font-extrabold text-[var(--text)]">{title}</h3>
              <motion.button
                type="button"
                whileTap={{ scale: 0.9 }}
                aria-label="Close modal"
                onClick={onClose}
                className="grid h-10 w-10 place-items-center rounded-xl bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--text)]"
              >
                <X className="h-4 w-4" />
              </motion.button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export const HealthModal: React.FC<{
  open: boolean;
  title: string;
  initialBurn: number;
  initialTotalBurn: number;
  initialIn: number;
  initialKm: number;
  initialKg: number;
  onClose: () => void;
  onSave: (vals: {
    burn: number;
    totalBurn: number;
    calIn: number;
    km: number;
    kg: number;
  }) => void;
}> = ({
  open,
  title,
  initialBurn,
  initialTotalBurn,
  initialIn,
  initialKm,
  initialKg,
  onClose,
  onSave,
}) => {
  const [burn, setBurn] = useState(String(initialBurn || ''));
  const [totalBurn, setTotalBurn] = useState(String(initialTotalBurn || ''));
  const [calIn, setCalIn] = useState(String(initialIn || ''));
  const [km, setKm] = useState(String(initialKm || ''));
  const [kg, setKg] = useState(String(initialKg || ''));

  React.useEffect(() => {
    if (open) {
      setBurn(initialBurn ? String(initialBurn) : '');
      setTotalBurn(initialTotalBurn ? String(initialTotalBurn) : '');
      setCalIn(initialIn ? String(initialIn) : '');
      setKm(initialKm ? String(initialKm) : '');
      setKg(initialKg ? String(initialKg) : '');
    }
  }, [open, initialBurn, initialTotalBurn, initialIn, initialKm, initialKg]);

  return (
    <BottomSheet open={open} title={title} onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          onSave({
            burn: burn !== '' ? Math.max(0, Number(burn) || 0) : initialBurn,
            totalBurn:
              totalBurn !== '' ? Math.max(0, Number(totalBurn) || 0) : initialTotalBurn,
            calIn: calIn !== '' ? Math.max(0, Number(calIn) || 0) : initialIn,
            km: km !== '' ? Math.max(0, Number(km) || 0) : initialKm,
            kg: kg !== '' && Number(kg) > 0 ? Number(Number(kg).toFixed(1)) : initialKg,
          });
        }}
      >
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--muted)]">
              Active Burn (kcal)
            </label>
            <input
              type="number"
              value={burn}
              onChange={(e) => setBurn(e.target.value)}
              placeholder="e.g. 600"
              className="momentum-input"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--muted)]">
              Total Spent (kcal)
            </label>
            <input
              type="number"
              value={totalBurn}
              onChange={(e) => setTotalBurn(e.target.value)}
              placeholder="e.g. 2400"
              className="momentum-input"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--muted)]">
              Calories In (kcal)
            </label>
            <input
              type="number"
              value={calIn}
              onChange={(e) => setCalIn(e.target.value)}
              placeholder="e.g. 2100"
              className="momentum-input"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--muted)]">
              Distance (km)
            </label>
            <input
              type="number"
              step="0.1"
              value={km}
              onChange={(e) => setKm(e.target.value)}
              placeholder="e.g. 5.0"
              className="momentum-input"
            />
          </div>
          <div className="col-span-2">
            <label className="mb-1 block text-xs font-medium text-[var(--muted)]">
              Weight (kg)
            </label>
            <input
              type="number"
              step="0.1"
              value={kg}
              onChange={(e) => setKg(e.target.value)}
              placeholder="e.g. 78.0"
              className="momentum-input"
            />
          </div>
        </div>
        <button
          type="submit"
          className="min-h-[48px] w-full rounded-xl bg-gradient-to-r from-[var(--accent)] to-[var(--accent-2)] text-sm font-bold text-[#05111f]"
        >
          Save Values
        </button>
      </form>
    </BottomSheet>
  );
};

export const JournalDetailModal: React.FC<{
  dateKey: string | null;
  day: DayRecord | null;
  xp: number;
  onClose: () => void;
}> = ({ dateKey, day, xp, onClose }) => {
  return (
    <BottomSheet
      open={Boolean(dateKey && day)}
      title={dateKey ? `${dateKey} · +${xp} XP` : 'Entry'}
      onClose={onClose}
    >
      {day && (
        <div className="space-y-3 text-sm">
          {(day.morningBother || day.grats.some(Boolean)) && (
            <div className="momentum-surface rounded-2xl p-3.5">
              <div className="text-xs font-bold text-[var(--accent)]">Morning</div>
              {day.morningBother && (
                <p className="mt-1 whitespace-pre-wrap text-[var(--text)]">
                  {day.morningBother}
                </p>
              )}
              {day.grats.filter(Boolean).length > 0 && (
                <ul className="mt-1.5 list-disc pl-5 text-xs text-[var(--muted)]">
                  {day.grats.filter(Boolean).map((g, i) => (
                    <li key={i}>{g}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {day.noonNote && (
            <div className="momentum-surface rounded-2xl p-3.5">
              <div className="text-xs font-bold text-[var(--accent)]">Noon</div>
              <p className="mt-1 whitespace-pre-wrap text-[var(--text)]">{day.noonNote}</p>
            </div>
          )}

          {(day.nightGood || day.nightBother || day.whyNot) && (
            <div className="momentum-surface space-y-1.5 rounded-2xl p-3.5">
              <div className="text-xs font-bold text-[var(--accent)]">Night</div>
              {day.nightGood && (
                <p className="text-[var(--text)]">
                  <strong>Good:</strong> {day.nightGood}
                </p>
              )}
              {day.nightBother && (
                <p className="text-[var(--text)]">
                  <strong>Bothered:</strong> {day.nightBother}
                </p>
              )}
              {day.whyNot && (
                <p className="text-[var(--muted)]">
                  <strong>Why not:</strong> {day.whyNot}
                </p>
              )}
            </div>
          )}

          {day.freeJournal && day.freeJournal.trim() && (
            <div className="momentum-surface rounded-2xl p-3.5">
              <div className="text-xs font-bold text-[var(--accent)]">Journal</div>
              <p className="mt-1 whitespace-pre-wrap text-[var(--text)]">{day.freeJournal}</p>
            </div>
          )}

          {day.gratitudeLootNote && (
            <div className="momentum-surface rounded-2xl p-3.5">
              <div className="text-xs font-bold text-[var(--warm)]">Gratitude Loot Drop</div>
              <p className="mt-1 text-[var(--text)]">{day.gratitudeLootNote}</p>
            </div>
          )}

          <div className="momentum-surface font-mono-num rounded-2xl p-3.5 text-xs text-[var(--muted)]">
            Push-ups: {day.pushups} · Focus: {day.focusMin}m · Active: {day.calBurn} kcal
            {day.calTotalBurn > 0 ? ` · Total: ${day.calTotalBurn} kcal` : ''} · In: {day.calIn}{' '}
            kcal · Run: {day.km} km · CAD: ${day.cad.toFixed(0)}
          </div>
        </div>
      )}
    </BottomSheet>
  );
};

export const ResetModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
}> = ({ open, onClose, onConfirm }) => {
  const [text, setText] = useState('');
  const valid = text.trim().toUpperCase() === 'RESET';

  React.useEffect(() => {
    if (open) setText('');
  }, [open]);

  return (
    <BottomSheet open={open} title="Type RESET to Erase" onClose={onClose}>
      <p className="mb-3 text-xs text-[var(--muted)]">
        This clears all XP, streaks, spending logs, and journal entries back to Level 1.
      </p>
      <input
        type="text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Type RESET"
        autoComplete="off"
        className="momentum-input"
      />
      <button
        type="button"
        disabled={!valid}
        onClick={() => {
          if (valid) onConfirm();
        }}
        className="mt-3 min-h-[46px] w-full rounded-xl bg-[var(--rose)] text-sm font-bold text-white disabled:opacity-35"
      >
        Confirm Reset
      </button>
    </BottomSheet>
  );
};

export const LevelUpModal: React.FC<{
  level: number | null;
  unlockedItems: RoadmapMilestone[];
  onClose: () => void;
}> = ({ level, unlockedItems, onClose }) => {
  return (
    <BottomSheet
      open={level !== null}
      title={level ? `Level ${level} Reached` : 'Level Up'}
      onClose={onClose}
    >
      <div className="space-y-4 text-center">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-emerald-500/18 text-[var(--accent-2)]">
          <Award className="h-7 w-7" />
        </div>
        <p className="text-sm text-[var(--muted)]">
          Your consistent discipline pushed your lifelong Momentum ring to{' '}
          <strong className="text-[var(--text)]">Level {level}</strong>.
        </p>
        {unlockedItems.length > 0 && (
          <div className="space-y-2 text-left">
            <div className="text-xs font-bold text-[var(--accent)]">New Unlocks</div>
            {unlockedItems.map((item) => (
              <div key={item.level} className="momentum-surface rounded-2xl p-3.5">
                <div className="text-sm font-bold text-[var(--text)]">{item.title}</div>
                <div className="mt-0.5 text-xs text-[var(--muted)]">{item.description}</div>
              </div>
            ))}
          </div>
        )}
        <button
          type="button"
          onClick={onClose}
          className="min-h-[48px] w-full rounded-xl bg-gradient-to-r from-[var(--accent)] to-[var(--accent-2)] text-sm font-bold text-[#05111f]"
        >
          Continue
        </button>
      </div>
    </BottomSheet>
  );
};

export const AnnualWrappedModal: React.FC<{
  open: boolean;
  aggregates: LifetimeAggregates;
  effectiveLevel: number;
  effectiveXp: number;
  onClose: () => void;
}> = ({ open, aggregates, effectiveLevel, effectiveXp, onClose }) => {
  const topPillarEntry = (
    Object.entries(aggregates.pillarTotals) as Array<
      [keyof typeof PILLAR_META, number]
    >
  ).sort((a, b) => b[1] - a[1])[0];

  return (
    <BottomSheet open={open} title="Annual Life Wrapped" onClose={onClose}>
      <div className="space-y-4">
        <div className="rounded-2xl bg-gradient-to-br from-emerald-500/20 via-sky-500/15 to-violet-500/20 border border-[var(--border)] p-5 text-center">
          <Sparkles className="mx-auto h-6 w-6 text-[var(--warm)]" />
          <div className="font-mono-num mt-2 text-3xl font-extrabold text-[var(--text)]">
            {effectiveXp.toLocaleString()} XP
          </div>
          <div className="text-xs font-semibold text-[var(--accent)]">
            Level {effectiveLevel} · {aggregates.totalDaysLogged} Active Days
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 text-center">
          <div className="momentum-surface rounded-2xl p-3">
            <div className="font-mono-num text-lg font-bold text-[var(--text)]">
              {aggregates.totalPushups.toLocaleString()}
            </div>
            <div className="text-[11px] text-[var(--muted)]">Lifetime Push-ups</div>
          </div>
          <div className="momentum-surface rounded-2xl p-3">
            <div className="font-mono-num text-lg font-bold text-[var(--text)]">
              {(aggregates.totalFocusMin / 60).toFixed(1)}h
            </div>
            <div className="text-[11px] text-[var(--muted)]">Deep Focus</div>
          </div>
          <div className="momentum-surface rounded-2xl p-3">
            <div className="font-mono-num text-lg font-bold text-[var(--warm)]">
              ${Math.round(aggregates.estimatedCadSaved).toLocaleString()}
            </div>
            <div className="text-[11px] text-[var(--muted)]">CAD Saved</div>
          </div>
          <div className="momentum-surface rounded-2xl p-3">
            <div className="font-mono-num text-lg font-bold text-[var(--accent-2)]">
              {aggregates.longestStreak}d
            </div>
            <div className="text-[11px] text-[var(--muted)]">Longest Streak</div>
          </div>
        </div>

        <div className="momentum-surface rounded-2xl p-3.5 text-xs text-[var(--muted)]">
          Strongest Discipline Pillar:{' '}
          <strong className="text-[var(--text)]">
            {PILLAR_META[topPillarEntry[0]].label} ({topPillarEntry[1].toLocaleString()} XP)
          </strong>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="min-h-[46px] w-full rounded-xl bg-[var(--surface-strong)] text-xs font-bold text-[var(--text)]"
        >
          Close Wrapped
        </button>
      </div>
    </BottomSheet>
  );
};
