import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Brain,
  Check,
  ChevronDown,
  Dumbbell,
  Gift,
  Link2,
  Lock,
  Pill,
  Plus,
  Scale,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react';
import type {
  CustomActionConfig,
  DayRecord,
  DayXpBreakdown,
  MomentumStore,
  Pillar,
  ThemeMode,
} from '../lib/types';
import {
  ACTION_CAPS,
  PILLAR_META,
  calcDayXPBreakdown,
  getCheckinLockedToast,
  getCheckinUnlockCaption,
  hasAllFourCheckins,
  isCheckinUnlocked,
  isZeroSpendWindowOpen,
  xpForLevel,
} from '../lib/xpEngine';
import {
  MOODS,
  MORNING_QUOTES,
  dateOffset,
  triggerHaptic,
} from '../lib/storage';
import {
  SIDE_QUEST_COUNT,
  getDailyLootPrompt,
  type SideQuestItem,
} from '../lib/roadmapData';
import { FocusTimers } from './FocusTimers';

const MINECRAFT_PICKAXE_ICON = '/assets/aistudio/Diamond_Pickaxe_for_pushup_logo_e2acc641.webp';
const MINECRAFT_SWORD_ICON = '/assets/aistudio/Diamond_Sword_for_focus_logo_key_30974a3b.webp';
const MINECRAFT_APPLE_ICON = '/assets/aistudio/Golden_Apple_multi_vitamin_ad98e910.webp';

interface TodayViewProps {
  store: MomentumStore;
  activeTheme: ThemeMode;
  today: DayRecord;
  todayDateStr: string;
  nowHour: number;
  todayBreakdown: DayXpBreakdown;
  activeLevel: number;
  effectiveXp: number;
  weeklyKm: number;
  spendStreak: number;
  noSpendWeekends: number;
  dailySideQuest: {
    quest: SideQuestItem;
    positionInCycle: number;
  };
  focusSprintsOpen: boolean;
  energyFitnessOpen: boolean;
  onToggleFocusSprints: () => void;
  onToggleEnergyFitness: () => void;
  onLogPushupSet: (e?: React.MouseEvent) => void;
  onLogMultivitamin: (e?: React.MouseEvent) => void;
  onLogFocusBlock: (e?: React.MouseEvent) => void;
  onDefeatBossBattle: (e?: React.MouseEvent) => void;
  onUpdateBossTask: (name: string) => void;
  onClaimZeroSpend: (e?: React.MouseEvent) => void;
  onClaimUnderBudget: (e?: React.MouseEvent) => void;
  onAddSpend: (amt: number, e?: React.MouseEvent) => void;
  onOpenHealthModal: (title: string) => void;
  onQuickAddKm: (e?: React.MouseEvent) => void;
  onQuickAddBurn: (e?: React.MouseEvent) => void;
  onUpdateToday: (updater: (d: DayRecord) => void, toast?: string, e?: React.MouseEvent) => void;
  onClaimGratitudeLoot: (note: string, e?: React.MouseEvent) => void;
  onToggleSideQuest: (e?: React.MouseEvent) => void;
  onToggleCustomAction: (e?: React.MouseEvent) => void;
  onUpdateCustomActionConfig: (cfg: CustomActionConfig) => void;
  onOpenRoadmap: () => void;
  onToast: (msg: string) => void;
}

type CheckinTab = 'morning' | 'noon' | 'night' | 'journal';

function buildSmoothPath(pts: Array<{ x: number; y: number }>): string {
  if (!pts.length) return '';
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i];
    const p1 = pts[i + 1];
    const cx = ((p0.x + p1.x) / 2).toFixed(1);
    d += ` C ${cx} ${p0.y.toFixed(1)}, ${cx} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  return d;
}

export const TodayView: React.FC<TodayViewProps> = ({
  store,
  activeTheme,
  today,
  todayDateStr,
  nowHour,
  todayBreakdown,
  activeLevel,
  effectiveXp,
  weeklyKm,
  spendStreak,
  noSpendWeekends,
  dailySideQuest,
  focusSprintsOpen,
  energyFitnessOpen,
  onToggleFocusSprints,
  onToggleEnergyFitness,
  onLogPushupSet,
  onLogMultivitamin,
  onLogFocusBlock,
  onDefeatBossBattle,
  onUpdateBossTask,
  onClaimZeroSpend,
  onClaimUnderBudget,
  onAddSpend,
  onOpenHealthModal,
  onQuickAddKm,
  onQuickAddBurn,
  onUpdateToday,
  onClaimGratitudeLoot,
  onToggleSideQuest,
  onToggleCustomAction,
  onUpdateCustomActionConfig,
  onOpenRoadmap,
  onToast,
}) => {
  const isMinecraft = activeTheme === 'minecraft';
  const [activeTab, setActiveTab] = useState<CheckinTab | null>(null);
  const [spendGraphOpen, setSpendGraphOpen] = useState(false);
  const [customCadInput, setCustomCadInput] = useState('');
  const [showCustomCad, setShowCustomCad] = useState(false);
  const [morningQuote, setMorningQuote] = useState('');
  const [lootDraft, setLootDraft] = useState(today.gratitudeLootNote || '');
  const [editingCustomKey, setEditingCustomKey] = useState(false);
  const [customLabelDraft, setCustomLabelDraft] = useState(store.customAction.label);
  const [customPillarDraft, setCustomPillarDraft] = useState<Pillar>(store.customAction.pillar);

  // Close an open check-in tab if midnight rollover locks its window
  useEffect(() => {
    if (activeTab && !isCheckinUnlocked(activeTab, nowHour)) {
      setActiveTab(null);
    }
  }, [activeTab, nowHour]);

  const lootPrompt = useMemo(() => getDailyLootPrompt(todayDateStr), [todayDateStr]);

  // 7-day heatmap data (Level 5)
  const heatmapDays = useMemo(() => {
    const rows: Array<{
      date: string;
      label: string;
      pillars: Record<Pillar, boolean>;
    }> = [];
    for (let i = 6; i >= 0; i--) {
      const k = dateOffset(-i);
      const dt = new Date(k + 'T12:00:00');
      const d = store.days[k];
      const bd = calcDayXPBreakdown(d, activeLevel, store.goals.cad, store.customAction.pillar);
      rows.push({
        date: k,
        label: dt.toLocaleDateString('en-CA', { weekday: 'narrow' }),
        pillars: {
          finance: bd.pillars.finance.earnedXp > 0,
          fitness: bd.pillars.fitness.earnedXp > 0,
          mindfulness: bd.pillars.mindfulness.earnedXp > 0,
          focus: bd.pillars.focus.earnedXp > 0,
        },
      });
    }
    return rows;
  }, [store.days, activeLevel, store.goals.cad, store.customAction.pillar, todayDateStr]);

  // 7-day CAD graph (Level 3)
  const spendChart = useMemo(() => {
    const vals: number[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = store.days[dateOffset(-i)];
      vals.push(d ? Number(d.cad || 0) : 0);
    }
    const maxVal = Math.max(Number(store.goals.cad) || 35, ...vals, 10);
    const w = 360;
    const h = 132;
    const pad = 14;
    const coords = vals.map((v, i) => ({
      x: pad + (i / 6) * (w - pad * 2),
      y: h - pad - (v / maxVal) * (h - pad * 2),
    }));
    const line = buildSmoothPath(coords);
    const area = `${line} L ${coords[coords.length - 1].x.toFixed(1)} ${(h - pad).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(h - pad).toFixed(1)} Z`;
    const sum7 = vals.reduce((a, b) => a + b, 0);
    return { coords, line, area, sum7 };
  }, [store.days, store.goals.cad]);

  const burnGoal = Math.max(1, Number(store.goals.burn || 600));
  const inGoal = Math.max(1, Number(store.goals.in || 2200));
  const kmGoal = Math.max(1, Number(store.goals.km || 30));
  const cadLimit = Math.max(1, Number(store.goals.cad || 35));

  const burnPct = Math.round((Number(today.calBurn || 0) / burnGoal) * 100);
  const inPct = Math.round((Number(today.calIn || 0) / inGoal) * 100);
  const spendPct = Math.round((Number(today.cad || 0) / cadLimit) * 100);

  const pushupAction = todayBreakdown.actions.find((a) => a.id === 'pushups');
  const multivitaminAction = todayBreakdown.actions.find((a) => a.id === 'multivitamin');
  const weightAction = todayBreakdown.actions.find((a) => a.id === 'garminWeight');
  const focusAction = todayBreakdown.actions.find((a) => a.id === 'focus15');
  const calAction = todayBreakdown.actions.find((a) => a.id === 'calories');
  const isWithinBudget = Number(today.cad || 0) <= cadLimit;

  // Discipline Chain (Lvl 28): pushups + focus + any check-in
  const chainSteps = [
    { label: '10 Push-ups', done: (today.pushupSets || 0) >= 1 },
    { label: '15m Focus', done: (today.focusBlocks || 0) >= 1 },
    {
      label: 'Check-In',
      done: Boolean(today.morningDone || today.noonDone || today.nightDone || today.journalDone),
    },
  ];
  const chainCompleteCount = chainSteps.filter((s) => s.done).length;

  const [planDrafts, setPlanDrafts] = useState<string[]>(() =>
    [0, 1, 2, 3, 4].map((i) => today.plans[i]?.text || '')
  );

  const handleSaveMorning = (e?: React.MouseEvent) => {
    const first = !today.morningDone;
    const wasAll4 = hasAllFourCheckins(today);
    const quote = MORNING_QUOTES[Math.floor(Math.random() * MORNING_QUOTES.length)];
    setMorningQuote(quote);
    onUpdateToday(
      (d) => {
        const prevDone: Record<string, boolean> = {};
        (d.plans || []).forEach((p) => {
          prevDone[p.text] = p.done;
        });
        d.plans = planDrafts
          .map((t) => t.trim())
          .filter(Boolean)
          .map((text) => ({ text, done: Boolean(prevDone[text]) }));
        d.morningDone = true;
      },
      first
        ? !wasAll4 &&
          today.noonDone &&
          today.nightDone &&
          today.journalDone &&
          today.freeJournal.trim()
          ? 'Morning saved · +15 XP + 15 XP All-4 Bonus!'
          : 'Morning logged · +15 XP'
        : 'Morning updated',
      e
    );
  };

  return (
    <div className="space-y-6">
      {/* 1. DAILY CHECK-IN (DIRECTLY BELOW DAILY PILLAR CAPS · 15/10/15/10 + 15 BONUS = 65 XP) */}
      <section className="space-y-3 border-b border-[var(--border)] pb-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[var(--text)]">Daily Check-In</h2>
            <div className="font-mono-num text-xs text-[var(--muted)]">
              15/10/15/10 XP + 15 All-4 Bonus ·{' '}
              <span className="text-[var(--accent)]">
                {todayBreakdown.checkinBreakdown.total}/65 XP today
              </span>
            </div>
          </div>
          <span className="text-xs text-[var(--muted)]">
            {activeTab ? 'Tap tab to close' : 'Tap to open'}
          </span>
        </div>

        <div className="grid grid-cols-4 gap-1.5 rounded-2xl bg-[var(--surface)] border border-[var(--border-soft)] p-1.5">
          {(
            [
              { id: 'morning', label: 'Morning', xp: 15, done: today.morningDone },
              { id: 'noon', label: 'Noon', xp: 10, done: today.noonDone },
              { id: 'night', label: 'Night', xp: 15, done: today.nightDone },
              {
                id: 'journal',
                label: 'Journal',
                xp: 10,
                done: today.journalDone && Boolean(today.freeJournal.trim()),
              },
            ] as const
          ).map((t) => {
            const unlocked = isCheckinUnlocked(t.id, nowHour);
            const isOpen = unlocked && activeTab === t.id;
            const lockCaption = getCheckinUnlockCaption(t.id);
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  triggerHaptic(8);
                  if (!unlocked) {
                    onToast(getCheckinLockedToast(t.id));
                    return;
                  }
                  setActiveTab((prev) => (prev === t.id ? null : t.id));
                }}
                className={`relative flex min-h-[52px] flex-col items-center justify-center rounded-xl px-1 py-2 text-center transition-colors ${
                  isOpen
                    ? 'text-[var(--bg)]'
                    : unlocked
                    ? 'text-[var(--muted)] hover:text-[var(--text)]'
                    : 'text-[var(--muted)] opacity-55'
                }`}
              >
                {isOpen && (
                  <motion.span
                    layoutId="checkinActiveTab"
                    transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-[var(--text)] shadow-sm"
                  />
                )}
                <span className="relative z-10 text-xs font-bold leading-tight">{t.label}</span>
                <span
                  className={`font-mono-num relative z-10 mt-0.5 inline-flex items-center gap-0.5 text-[10px] font-semibold ${
                    isOpen
                      ? 'opacity-80'
                      : !unlocked
                      ? 'text-[var(--muted)]'
                      : t.done
                      ? 'text-[var(--accent-2)]'
                      : 'text-[var(--muted)]'
                  }`}
                >
                  {!unlocked ? (
                    <>
                      <Lock className="h-2.5 w-2.5" />
                      {lockCaption}
                    </>
                  ) : t.done ? (
                    'Done ✓'
                  ) : (
                    `+${t.xp} XP`
                  )}
                </span>
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait" initial={false}>
        {activeTab === 'morning' && (
          <motion.div
            key="tab-morning"
            initial={{ opacity: 0, height: 0, y: -8 }}
            animate={{ opacity: 1, height: 'auto', y: 0 }}
            exit={{ opacity: 0, height: 0, y: -8 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            className="overflow-hidden"
          >
          <div className="momentum-surface space-y-3.5 rounded-2xl p-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[var(--muted)]">
                Morning Mood
              </label>
              <div className="grid grid-cols-5 gap-1.5">
                {MOODS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onUpdateToday((d) => { d.morningMood = m.id; })}
                    className={`flex min-h-[52px] flex-col items-center justify-center rounded-xl border text-[11px] transition-all ${
                      today.morningMood === m.id
                        ? 'border-transparent bg-[var(--accent-2)] font-bold text-[#05111f]'
                        : 'border-[var(--border-soft)] bg-[var(--surface)] text-[var(--text)]'
                    }`}
                  >
                    <span className="text-base">{m.emoji}</span>
                    <span>{m.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl bg-[var(--surface)] px-3.5 py-2.5 border border-[var(--border-soft)]">
              <span className="text-xs font-medium text-[var(--muted)]">Happiness</span>
              <input
                type="range"
                min={1}
                max={10}
                value={today.morningHappy}
                onChange={(e) =>
                  onUpdateToday((d) => {
                    d.morningHappy = Number(e.target.value);
                  })
                }
                className="flex-1 accent-[var(--accent-2)]"
              />
              <span className="font-mono-num text-sm font-bold text-[var(--accent-2)]">
                {today.morningHappy}/10
              </span>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[var(--muted)]">
                What is bothering you this morning?
              </label>
              <textarea
                rows={2}
                value={today.morningBother}
                onChange={(e) =>
                  onUpdateToday((d) => {
                    d.morningBother = e.target.value;
                  })
                }
                placeholder="Write it down..."
                className="momentum-input"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[var(--muted)]">
                3 things you are grateful for
              </label>
              {[0, 1, 2].map((idx) => (
                <input
                  key={idx}
                  type="text"
                  value={today.grats[idx] || ''}
                  onChange={(e) =>
                    onUpdateToday((d) => {
                      const next = [...(d.grats || ['', '', ''])];
                      next[idx] = e.target.value;
                      d.grats = next;
                    })
                  }
                  placeholder={`${idx + 1}. Grateful for...`}
                  className="momentum-input"
                />
              ))}
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[var(--muted)]">
                Up to 5 priorities for today
              </label>
              {[0, 1, 2, 3, 4].map((idx) => (
                <input
                  key={idx}
                  type="text"
                  value={planDrafts[idx] || ''}
                  onChange={(e) => {
                    const next = [...planDrafts];
                    next[idx] = e.target.value;
                    setPlanDrafts(next);
                  }}
                  placeholder={`${idx + 1}. ${idx < 3 ? 'Focus item' : 'Optional'}`}
                  className="momentum-input"
                />
              ))}
            </div>

            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={(e) => handleSaveMorning(e)}
              className="min-h-[48px] w-full rounded-xl bg-gradient-to-r from-[var(--accent)] to-[var(--accent-2)] text-sm font-bold text-[#05111f]"
            >
              Save Morning (+15 XP)
            </motion.button>

            {morningQuote && (
              <div className="rounded-xl bg-[var(--purple)]/15 border border-[var(--purple)]/25 px-4 py-3 text-xs text-[var(--text)]">
                {morningQuote}
              </div>
            )}
          </div>
          </motion.div>
        )}

        {activeTab === 'noon' && (
          <motion.div
            key="tab-noon"
            initial={{ opacity: 0, height: 0, y: -8 }}
            animate={{ opacity: 1, height: 'auto', y: 0 }}
            exit={{ opacity: 0, height: 0, y: -8 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            className="overflow-hidden"
          >
          <div className="momentum-surface space-y-3 rounded-2xl p-4">
            <label className="block text-xs font-semibold text-[var(--muted)]">
              Midday Appreciation
            </label>
            <textarea
              rows={3}
              value={today.noonNote}
              onChange={(e) =>
                onUpdateToday((d) => {
                  d.noonNote = e.target.value;
                })
              }
              placeholder="One thing you appreciate right now..."
              className="momentum-input"
            />
            <button
              type="button"
              onClick={(e) => {
                const first = !today.noonDone;
                onUpdateToday(
                  (d) => {
                    d.noonDone = true;
                  },
                  first ? 'Noon pause logged · +10 XP' : 'Noon note saved',
                  e
                );
              }}
              className="min-h-[48px] w-full rounded-xl bg-gradient-to-r from-[var(--accent)] to-[var(--accent-2)] text-sm font-bold text-[#05111f] transition-transform active:scale-[0.98]"
            >
              Save Noon Pause (+10 XP)
            </button>
          </div>
          </motion.div>
        )}

        {activeTab === 'night' && (
          <motion.div
            key="tab-night"
            initial={{ opacity: 0, height: 0, y: -8 }}
            animate={{ opacity: 1, height: 'auto', y: 0 }}
            exit={{ opacity: 0, height: 0, y: -8 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            className="overflow-hidden"
          >
          <div className="momentum-surface space-y-3.5 rounded-2xl p-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[var(--muted)]">
                Evening Mood
              </label>
              <div className="grid grid-cols-5 gap-1.5">
                {MOODS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onUpdateToday((d) => { d.nightMood = m.id; })}
                    className={`flex min-h-[52px] flex-col items-center justify-center rounded-xl border text-[11px] transition-all ${
                      today.nightMood === m.id
                        ? 'border-transparent bg-[var(--accent-2)] font-bold text-[#05111f]'
                        : 'border-[var(--border-soft)] bg-[var(--surface)] text-[var(--text)]'
                    }`}
                  >
                    <span className="text-base">{m.emoji}</span>
                    <span>{m.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl bg-[var(--surface)] px-3.5 py-2.5 border border-[var(--border-soft)]">
              <span className="text-xs font-medium text-[var(--muted)]">Happiness</span>
              <input
                type="range"
                min={1}
                max={10}
                value={today.nightHappy}
                onChange={(e) =>
                  onUpdateToday((d) => {
                    d.nightHappy = Number(e.target.value);
                  })
                }
                className="flex-1 accent-[var(--accent-2)]"
              />
              <span className="font-mono-num text-sm font-bold text-[var(--accent-2)]">
                {today.nightHappy}/10
              </span>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[var(--muted)]">
                What bothered you today?
              </label>
              <textarea
                rows={2}
                value={today.nightBother}
                onChange={(e) =>
                  onUpdateToday((d) => {
                    d.nightBother = e.target.value;
                  })
                }
                placeholder="Let it out..."
                className="momentum-input"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[var(--muted)]">
                What was good today?
              </label>
              <textarea
                rows={2}
                value={today.nightGood}
                onChange={(e) =>
                  onUpdateToday((d) => {
                    d.nightGood = e.target.value;
                  })
                }
                placeholder="Good moments today..."
                className="momentum-input"
              />
            </div>

            {today.plans.length > 0 && (
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-[var(--muted)]">
                  Today's Priorities
                </label>
                {today.plans.map((p, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-2 rounded-xl bg-[var(--surface)] border border-[var(--border-soft)] px-3.5 py-2.5"
                  >
                    <span
                      className={`text-sm ${
                        p.done ? 'text-[var(--muted)] line-through' : 'text-[var(--text)]'
                      }`}
                    >
                      {p.text}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateToday((d) => {
                          if (d.plans[idx]) d.plans[idx].done = !d.plans[idx].done;
                        })
                      }
                      className={`min-h-[36px] shrink-0 rounded-lg px-3 text-xs font-bold ${
                        p.done
                          ? 'bg-[var(--accent-2)] text-[#05111f]'
                          : 'bg-[var(--surface-strong)] text-[var(--text)]'
                      }`}
                    >
                      {p.done ? 'Done ✓' : 'Mark done'}
                    </button>
                  </div>
                ))}
              </div>
            )}

            {today.plans.some((p) => !p.done) && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[var(--muted)]">
                  Why didn't some happen? (No judgment)
                </label>
                <textarea
                  rows={2}
                  value={today.whyNot}
                  onChange={(e) =>
                    onUpdateToday((d) => {
                      d.whyNot = e.target.value;
                    })
                  }
                  placeholder="Optional reflection..."
                  className="momentum-input"
                />
              </div>
            )}

            <button
              type="button"
              onClick={(e) => {
                const first = !today.nightDone;
                onUpdateToday(
                  (d) => {
                    d.nightDone = true;
                  },
                  first ? 'Night check-in saved · +15 XP' : 'Night summary updated',
                  e
                );
              }}
              className="min-h-[48px] w-full rounded-xl bg-gradient-to-r from-[var(--accent)] to-[var(--accent-2)] text-sm font-bold text-[#05111f] transition-transform active:scale-[0.98]"
            >
              Finish Day & Save Summary (+15 XP)
            </button>
          </div>
          </motion.div>
        )}

        {activeTab === 'journal' && (
          <motion.div
            key="tab-journal"
            initial={{ opacity: 0, height: 0, y: -8 }}
            animate={{ opacity: 1, height: 'auto', y: 0 }}
            exit={{ opacity: 0, height: 0, y: -8 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            className="overflow-hidden"
          >
          <div className="momentum-surface space-y-3 rounded-2xl p-4">
            <label className="block text-xs font-semibold text-[var(--muted)]">
              Extra Journal
            </label>
            <textarea
              rows={5}
              value={today.freeJournal}
              onChange={(e) =>
                onUpdateToday((d) => {
                  d.freeJournal = e.target.value;
                })
              }
              placeholder="Anything else you want to write today..."
              className="momentum-input"
            />
            <button
              type="button"
              onClick={(e) => {
                const trimmed = today.freeJournal.trim();
                const first = !today.journalDone && trimmed.length > 0;
                onUpdateToday(
                  (d) => {
                    d.freeJournal = trimmed;
                    d.journalDone = trimmed.length > 0;
                  },
                  first
                    ? 'Journal saved · +10 XP'
                    : trimmed
                    ? 'Journal updated'
                    : 'Write at least one line to earn Journal XP',
                  e
                );
              }}
              className="min-h-[48px] w-full rounded-xl bg-gradient-to-r from-[var(--accent)] to-[var(--accent-2)] text-sm font-bold text-[#05111f] transition-transform active:scale-[0.98]"
            >
              Save Journal (+10 XP)
            </button>
          </div>
          </motion.div>
        )}
        </AnimatePresence>
      </section>

      {/* 2. QUICK XP KEYS (CAPPED DAILY ACTIONS) + LVL 8 DAILY SIDE-QUEST */}
      <section className="space-y-3 border-b border-[var(--border)] pb-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-bold text-[var(--text)]">Quick XP Actions</h2>
          <span className="font-mono-num text-xs text-[var(--muted)]">
            {today.pushups} push-ups · {today.focusMin}m focus
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {/* 10 Push-ups (Lvl 1 | 10 XP x 6 = 60 XP) */}
          <motion.button
            type="button"
            whileHover={{ y: -1.5 }}
            whileTap={{ scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 520, damping: 24 }}
            onClick={(e) => onLogPushupSet(e)}
            className="momentum-surface flex min-h-[58px] items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left transition-colors hover:bg-[var(--surface-hover)]"
          >
            <div className="flex items-center gap-3 min-w-0">
              {isMinecraft ? (
                <span className="minecraft-item-slot grid h-10 w-10 shrink-0 place-items-center rounded-lg">
                  <img
                    src={MINECRAFT_PICKAXE_ICON}
                    alt=""
                    aria-hidden="true"
                    className="minecraft-pixel h-7 w-7 object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)]"
                  />
                </span>
              ) : (
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-500/15 text-[var(--accent-2)]">
                  <Dumbbell className="h-5 w-5" />
                </span>
              )}
              <div className="min-w-0">
                <div className="truncate text-sm font-bold text-[var(--text)]">
                  10 Push-ups
                </div>
                <div className="font-mono-num text-xs text-[var(--muted)]">
                  Fitness · {pushupAction?.uses ?? 0}/{ACTION_CAPS.PUSHUP_SETS} sets ·{' '}
                  {pushupAction?.xpEarned ?? 0}/{ACTION_CAPS.PUSHUP_SETS * ACTION_CAPS.PUSHUP_XP} XP
                </div>
              </div>
            </div>
            <span
              className={`font-mono-num shrink-0 text-xs font-bold ${
                (pushupAction?.uses ?? 0) >= ACTION_CAPS.PUSHUP_SETS
                  ? 'text-[var(--muted)]'
                  : 'text-[var(--accent-2)]'
              }`}
            >
              {(pushupAction?.uses ?? 0) >= ACTION_CAPS.PUSHUP_SETS ? 'Capped' : '+10 XP'}
            </span>
          </motion.button>

          {/* 15m Deep Focus (Lvl 1 | 10 XP x 4 = 40 XP) */}
          <motion.button
            type="button"
            whileHover={{ y: -1.5 }}
            whileTap={{ scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 520, damping: 24 }}
            onClick={(e) => onLogFocusBlock(e)}
            className="momentum-surface flex min-h-[58px] items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left transition-colors hover:bg-[var(--surface-hover)]"
          >
            <div className="flex items-center gap-3 min-w-0">
              {isMinecraft ? (
                <span className="minecraft-item-slot grid h-10 w-10 shrink-0 place-items-center rounded-lg">
                  <img
                    src={MINECRAFT_SWORD_ICON}
                    alt=""
                    aria-hidden="true"
                    className="minecraft-pixel h-7 w-7 object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)]"
                  />
                </span>
              ) : (
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-violet-500/15 text-[var(--purple)]">
                  <Brain className="h-5 w-5" />
                </span>
              )}
              <div className="min-w-0">
                <div className="truncate text-sm font-bold text-[var(--text)]">
                  15m Deep Focus
                </div>
                <div className="font-mono-num text-xs text-[var(--muted)]">
                  Focus · {focusAction?.uses ?? 0}/{ACTION_CAPS.FOCUS_BLOCKS} blocks ·{' '}
                  {focusAction?.xpEarned ?? 0}/{ACTION_CAPS.FOCUS_BLOCKS * ACTION_CAPS.FOCUS_XP} XP
                </div>
              </div>
            </div>
            <span
              className={`font-mono-num shrink-0 text-xs font-bold ${
                (focusAction?.uses ?? 0) >= ACTION_CAPS.FOCUS_BLOCKS
                  ? 'text-[var(--muted)]'
                  : 'text-[var(--purple)]'
              }`}
            >
              {(focusAction?.uses ?? 0) >= ACTION_CAPS.FOCUS_BLOCKS ? 'Capped' : '+10 XP'}
            </span>
          </motion.button>

          {/* Multivitamin Key (Lvl 4 | Fitness | 10 XP x 1 = 10 XP/day) */}
          {activeLevel >= 4 && (
            <motion.button
              type="button"
              whileHover={{ y: -1.5 }}
              whileTap={{ scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 520, damping: 24 }}
              onClick={(e) => onLogMultivitamin(e)}
              className="momentum-surface flex min-h-[58px] items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left transition-colors hover:bg-[var(--surface-hover)] sm:col-span-2"
            >
              <div className="flex items-center gap-3 min-w-0">
                {isMinecraft ? (
                  <span
                    className={`minecraft-item-slot relative grid h-10 w-10 shrink-0 place-items-center rounded-lg ${
                      today.multivitaminDone ? 'ring-1 ring-[#80ff20]/70' : ''
                    }`}
                  >
                    <img
                      src={MINECRAFT_APPLE_ICON}
                      alt=""
                      aria-hidden="true"
                      className="minecraft-pixel h-7 w-7 object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)]"
                    />
                    {today.multivitaminDone && (
                      <span className="absolute -right-1 -bottom-1 grid h-4 w-4 place-items-center rounded-full bg-[#80ff20] text-[#0b1908] shadow">
                        <Check className="h-2.5 w-2.5 stroke-[3]" />
                      </span>
                    )}
                  </span>
                ) : (
                  <span
                    className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl transition-colors ${
                      today.multivitaminDone
                        ? 'bg-[var(--accent-2)] text-[#05111f]'
                        : 'bg-emerald-500/15 text-[var(--accent-2)]'
                    }`}
                  >
                    {today.multivitaminDone ? (
                      <Check className="h-5 w-5" />
                    ) : (
                      <Pill className="h-5 w-5" />
                    )}
                  </span>
                )}
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold text-[var(--text)]">
                    Multivitamin
                  </div>
                  <div className="font-mono-num text-xs text-[var(--muted)]">
                    Fitness · Lvl 4 · {multivitaminAction?.uses ?? 0}/1 ·{' '}
                    {multivitaminAction?.xpEarned ?? 0}/{ACTION_CAPS.MULTIVITAMIN_XP} XP
                  </div>
                </div>
              </div>
              <span
                className={`font-mono-num shrink-0 text-xs font-bold ${
                  today.multivitaminDone ? 'text-[var(--muted)]' : 'text-[var(--accent-2)]'
                }`}
              >
                {today.multivitaminDone ? 'Done ✓' : `+${ACTION_CAPS.MULTIVITAMIN_XP} XP`}
              </span>
            </motion.button>
          )}
        </div>

        {/* Level 8: Mystery Daily Side-Quest directly under Quick XP Actions when unlocked */}
        {activeLevel >= 8 && (
          <div className="momentum-surface flex items-center justify-between gap-3 rounded-2xl p-4">
            <div className="min-w-0">
              <div className="font-mono-num flex flex-wrap items-center gap-x-1.5 text-[11px] font-medium text-[var(--muted)]">
                <span>Lvl 8 · Daily Side-Quest</span>
                <span aria-hidden="true">·</span>
                <span style={{ color: PILLAR_META[dailySideQuest.quest.category].color }}>
                  {dailySideQuest.quest.categoryLabel}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {dailySideQuest.positionInCycle}/{SIDE_QUEST_COUNT}
                </span>
              </div>
              <div className="mt-1 text-sm font-bold text-[var(--text)]">
                {dailySideQuest.quest.text}
              </div>
              <div className="font-mono-num mt-0.5 text-xs text-[var(--muted)]">
                Mindfulness · {today.sideQuestDone ? '15/15 XP earned' : '+15 XP bonus'}
              </div>
            </div>
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={(e) => onToggleSideQuest(e)}
              className={`min-h-[44px] shrink-0 rounded-xl px-3.5 text-xs font-bold transition-colors ${
                today.sideQuestDone
                  ? 'bg-[var(--accent-2)] text-[#05111f]'
                  : 'bg-[var(--surface-strong)] text-[var(--text)] hover:bg-[var(--surface-hover)]'
              }`}
            >
              {today.sideQuestDone ? 'Done ✓' : '+15 XP'}
            </motion.button>
          </div>
        )}

        {/* Level 22 Custom XP Action Builder (Fixed +25 XP · Selectable Pillar) */}
        {activeLevel >= 22 && (
          <div className="momentum-surface rounded-2xl p-3.5">
            {editingCustomKey ? (
              <div className="space-y-2.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--text)]">
                    Edit Custom Habit Key
                  </span>
                  <span className="font-mono-num text-[11px] font-bold text-[var(--accent-2)]">
                    Fixed +25 XP/day
                  </span>
                </div>
                <input
                  type="text"
                  value={customLabelDraft}
                  onChange={(e) => setCustomLabelDraft(e.target.value)}
                  placeholder="Habit name"
                  className="momentum-input !py-2 !text-xs"
                />
                <div className="space-y-1">
                  <div className="text-[11px] font-medium text-[var(--muted)]">
                    Counts toward Pillar Cap
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(['finance', 'fitness', 'mindfulness', 'focus'] as Pillar[]).map((p) => {
                      const active = customPillarDraft === p;
                      return (
                        <button
                          key={p}
                          type="button"
                          onClick={() => {
                            triggerHaptic(6);
                            setCustomPillarDraft(p);
                          }}
                          className={`min-h-[38px] rounded-xl border px-1.5 text-[11px] font-bold transition-colors ${
                            active
                              ? 'border-transparent text-[#05111f]'
                              : 'border-[var(--border-soft)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--text)]'
                          }`}
                          style={active ? { backgroundColor: PILLAR_META[p].color } : undefined}
                        >
                          {p === 'mindfulness' ? 'Mind' : PILLAR_META[p].label}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingCustomKey(false)}
                    className="min-h-[38px] rounded-xl bg-[var(--surface-strong)] px-3 text-xs font-semibold text-[var(--muted)]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateCustomActionConfig({
                        label: customLabelDraft.trim() || 'Custom Habit',
                        xp: ACTION_CAPS.CUSTOM_ACTION_XP,
                        pillar: customPillarDraft,
                      });
                      setEditingCustomKey(false);
                    }}
                    className="min-h-[38px] rounded-xl bg-[var(--accent-2)] px-4 text-xs font-bold text-[#05111f]"
                  >
                    Save Key
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={onToggleCustomAction}
                  className="flex min-h-[44px] flex-1 items-center gap-2.5 text-left"
                >
                  <span
                    className={`grid h-8 w-8 shrink-0 place-items-center rounded-xl ${
                      today.customActionDone
                        ? 'bg-[var(--accent-2)] text-[#05111f]'
                        : 'bg-[var(--surface-strong)]'
                    }`}
                    style={
                      today.customActionDone
                        ? undefined
                        : { color: PILLAR_META[store.customAction.pillar].color }
                    }
                  >
                    {today.customActionDone ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <Sparkles className="h-4 w-4" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-[var(--text)]">
                      {store.customAction.label}
                    </div>
                    <div className="font-mono-num text-xs text-[var(--muted)]">
                      <span style={{ color: PILLAR_META[store.customAction.pillar].color }}>
                        {PILLAR_META[store.customAction.pillar].label}
                      </span>{' '}
                      · Lvl 22 · +{ACTION_CAPS.CUSTOM_ACTION_XP} XP{' '}
                      {today.customActionDone ? '· Done' : '· 0/1'}
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCustomLabelDraft(store.customAction.label);
                    setCustomPillarDraft(store.customAction.pillar);
                    setEditingCustomKey(true);
                  }}
                  className="min-h-[40px] rounded-xl bg-[var(--surface-strong)] px-3 text-xs font-semibold text-[var(--muted)] hover:text-[var(--text)]"
                >
                  Edit
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* 3. FOCUS SPRINTS (COLLAPSIBLE BAR · REMEMBERED STATE) */}
      <section className="space-y-3 border-b border-[var(--border)] pb-6">
        {focusSprintsOpen ? (
          <>
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-base font-bold text-[var(--text)]">Focus Sprints</h2>
                <div className="text-xs text-[var(--muted)]">
                  {activeLevel >= 14 ? '15m Bell & 45m Boss active' : 'Unlockable sprint timers'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(8);
                  onToggleFocusSprints();
                }}
                aria-expanded={true}
                className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl border border-[var(--border-soft)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text)]"
              >
                Close
                <ChevronDown className="h-3.5 w-3.5 rotate-180 transition-transform" />
              </button>
            </div>
            <FocusTimers
              activeLevel={activeLevel}
              totalXp={effectiveXp}
              focusBlocksToday={today.focusBlocks || 0}
              bossBattleDone={today.bossBattleDone}
              bossTaskName={today.bossTaskName}
              onCompleteFocusSprint={onLogFocusBlock}
              onUpdateBossTask={onUpdateBossTask}
              onDefeatBossBattle={onDefeatBossBattle}
            />
          </>
        ) : (
          <motion.button
            type="button"
            whileTap={{ scale: 0.985 }}
            onClick={() => {
              triggerHaptic(8);
              onToggleFocusSprints();
            }}
            aria-expanded={false}
            className="momentum-surface flex min-h-[58px] w-full items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left transition-colors hover:bg-[var(--surface-hover)]"
          >
            <div className="min-w-0">
              <div className="text-sm font-bold text-[var(--text)]">Focus Sprints</div>
              <div className="font-mono-num text-xs text-[var(--muted)]">
                {focusAction?.uses ?? 0}/{ACTION_CAPS.FOCUS_BLOCKS} blocks ·{' '}
                {activeLevel >= 14
                  ? today.bossBattleDone
                    ? 'Boss defeated'
                    : '15m & 45m Boss ready'
                  : '15m Sprint timer'}
              </div>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[var(--accent)]">
              Open
              <ChevronDown className="h-4 w-4" />
            </span>
          </motion.button>
        )}
      </section>

      {/* 4. ENERGY & FITNESS (COLLAPSIBLE · PIES-ONLY WHEN CLOSED, FULL KEYS WHEN OPEN) */}
      <section className="space-y-3 border-b border-[var(--border)] pb-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              triggerHaptic(8);
              onToggleEnergyFitness();
            }}
            aria-expanded={energyFitnessOpen}
            className="group flex min-h-[44px] flex-1 flex-col justify-center rounded-xl py-0.5 text-left transition-opacity active:opacity-80"
          >
            <div className="flex items-center gap-1.5">
              <h2 className="text-base font-bold text-[var(--text)]">Energy & Fitness</h2>
              <ChevronDown
                className={`h-4 w-4 text-[var(--muted)] transition-transform duration-200 group-hover:text-[var(--text)] ${
                  energyFitnessOpen ? 'rotate-180' : ''
                }`}
              />
            </div>
            {energyFitnessOpen && (
              <div className="font-mono-num text-xs text-[var(--muted)]">
                {activeLevel >= 15
                  ? `Active Calorie XP · +${calAction?.xpEarned ?? 0}/40 XP (0.04 XP/kcal)`
                  : `Active Calorie XP (+40/day) unlocks at Level 15`}
              </div>
            )}
          </button>

          {energyFitnessOpen && (
            <button
              type="button"
              onClick={() => onOpenHealthModal('Edit Calories, km & kg')}
              className="inline-flex min-h-[40px] shrink-0 items-center rounded-xl bg-[var(--surface)] border border-[var(--border-soft)] px-3 text-xs font-semibold text-[var(--text)] transition-colors hover:bg-[var(--surface-hover)]"
            >
              Edit All
            </button>
          )}
        </div>

        {/* The 2 Pies — Always visible; tapping while closed expands the full section */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              if (!energyFitnessOpen) {
                triggerHaptic(8);
                onToggleEnergyFitness();
              } else {
                onOpenHealthModal('Log Active Burn');
              }
            }}
            className="momentum-surface flex flex-col items-center rounded-2xl px-3 py-4 text-center transition-all hover:bg-[var(--surface-hover)] active:scale-[0.98]"
          >
            <svg className="h-[82px] w-[82px] -rotate-90 overflow-visible" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="38" fill="none" stroke="var(--track)" strokeWidth="12" />
              <circle
                cx="50"
                cy="50"
                r="38"
                fill="none"
                stroke="var(--warm)"
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray="238.8"
                strokeDashoffset={(238.8 * (1 - Math.min(1, burnPct / 100))).toFixed(2)}
                className="transition-[stroke-dashoffset] duration-700 ease-out"
              />
            </svg>
            <div className="font-mono-num mt-2 text-sm font-bold text-[var(--text)]">
              {burnPct}% Active
            </div>
            <div className="font-mono-num text-xs text-[var(--muted)]">
              {today.calBurn.toLocaleString()} / {burnGoal.toLocaleString()} kcal
            </div>
          </button>

          {(() => {
            const calInVal = Number(today.calIn || 0);
            const totalSpent = Number(today.calTotalBurn || 0);
            const balanceScale = Math.max(calInVal, totalSpent, inGoal, 1);
            const outerRatio = Math.min(1, calInVal / balanceScale);
            const innerRatio = Math.min(1, totalSpent / balanceScale);
            const netKcal = Math.round(calInVal - totalSpent);
            const hasTotalSpent = totalSpent > 0;
            return (
              <button
                type="button"
                onClick={() => {
                  if (!energyFitnessOpen) {
                    triggerHaptic(8);
                    onToggleEnergyFitness();
                  } else {
                    onOpenHealthModal('Calories In & Total Spent');
                  }
                }}
                className="momentum-surface flex flex-col items-center rounded-2xl px-3 py-4 text-center transition-all hover:bg-[var(--surface-hover)] active:scale-[0.98]"
              >
                <svg className="h-[82px] w-[82px] -rotate-90 overflow-visible" viewBox="0 0 100 100">
                  {/* Outer Ring: Calories In */}
                  <circle cx="50" cy="50" r="39" fill="none" stroke="var(--track)" strokeWidth="9.5" />
                  <circle
                    cx="50"
                    cy="50"
                    r="39"
                    fill="none"
                    stroke="var(--accent-2)"
                    strokeWidth="9.5"
                    strokeLinecap="round"
                    strokeDasharray="245.04"
                    strokeDashoffset={(245.04 * (1 - outerRatio)).toFixed(2)}
                    className="transition-[stroke-dashoffset] duration-700 ease-out"
                  />
                  {/* Inner Ring: Total Calories Spent (BMR + Active) */}
                  <circle cx="50" cy="50" r="26" fill="none" stroke="var(--track)" strokeWidth="8.5" />
                  <circle
                    cx="50"
                    cy="50"
                    r="26"
                    fill="none"
                    stroke="var(--accent)"
                    strokeWidth="8.5"
                    strokeLinecap="round"
                    strokeDasharray="163.36"
                    strokeDashoffset={(163.36 * (1 - innerRatio)).toFixed(2)}
                    className="transition-[stroke-dashoffset] duration-700 ease-out"
                  />
                </svg>
                {hasTotalSpent ? (
                  <>
                    <div
                      className="font-mono-num mt-2 text-sm font-bold"
                      style={{ color: netKcal <= 0 ? 'var(--accent-2)' : 'var(--warm)' }}
                    >
                      {netKcal > 0
                        ? `+${netKcal.toLocaleString()} kcal`
                        : `${netKcal.toLocaleString()} kcal`}{' '}
                      <span className="text-[11px] font-semibold opacity-85">
                        {netKcal <= 0 ? 'net' : 'over'}
                      </span>
                    </div>
                    <div className="font-mono-num mt-0.5 flex items-center justify-center gap-1.5 text-[11px] text-[var(--muted)]">
                      <span className="inline-flex items-center gap-1">
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: 'var(--accent-2)' }}
                        />
                        {calInVal.toLocaleString()}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: 'var(--accent)' }}
                        />
                        {totalSpent.toLocaleString()}
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="font-mono-num mt-2 text-sm font-bold text-[var(--text)]">
                      {inPct}% Cal In
                    </div>
                    <div className="font-mono-num text-xs text-[var(--muted)]">
                      {calInVal.toLocaleString()} / {inGoal.toLocaleString()} kcal
                    </div>
                  </>
                )}
              </button>
            );
          })()}
        </div>

        <AnimatePresence initial={false}>
          {energyFitnessOpen && (
            <motion.div
              key="energy-fitness-expanded"
              initial={{ opacity: 0, height: 0, y: -6 }}
              animate={{ opacity: 1, height: 'auto', y: 0 }}
              exit={{ opacity: 0, height: 0, y: -6 }}
              transition={{ type: 'spring', stiffness: 360, damping: 32 }}
              className="space-y-3 overflow-hidden"
            >
              <button
                type="button"
                onClick={() => onOpenHealthModal('Log Distance & Weight')}
                className="momentum-surface w-full rounded-2xl p-3.5 text-left transition-colors hover:bg-[var(--surface-hover)]"
              >
                <div className="font-mono-num mb-2 flex items-center justify-between text-xs font-semibold">
                  <span className="text-[var(--text)]">
                    {today.km.toFixed(1)} km today · {Number(store.goals.kg || 78).toFixed(1)} kg
                  </span>
                  <span className="text-[var(--muted)]">
                    {weeklyKm.toFixed(1)} / {kmGoal} km (7d)
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[var(--track)]">
                  <div
                    className="h-full rounded-full transition-[width] duration-500"
                    style={{
                      width: `${Math.min(100, (weeklyKm / kmGoal) * 100)}%`,
                      background: 'linear-gradient(90deg, #0284c7, var(--accent))',
                    }}
                  />
                </div>
              </button>

              {activeLevel >= 5 && (
                <div className="momentum-surface flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`grid h-8 w-8 shrink-0 place-items-center rounded-xl ${
                        today.garminWeightSynced
                          ? 'bg-[var(--accent-2)] text-[#05111f]'
                          : 'bg-emerald-500/15 text-[var(--accent-2)]'
                      }`}
                    >
                      {today.garminWeightSynced ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        <Scale className="h-4 w-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold text-[var(--text)]">
                        Garmin Weight Sync
                      </div>
                      <div className="font-mono-num truncate text-[11px] text-[var(--muted)]">
                        {today.garminWeightSynced
                          ? `Fitness · Lvl 5 · ${
                              today.garminWeightKg
                                ? `${today.garminWeightKg.toFixed(1)} kg · `
                                : ''
                            }1/1 synced`
                          : 'Fitness · Lvl 5 · Auto +15 XP on new Garmin weigh-in'}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`font-mono-num shrink-0 text-xs font-bold ${
                      today.garminWeightSynced ? 'text-[var(--accent-2)]' : 'text-[var(--muted)]'
                    }`}
                  >
                    {weightAction?.xpEarned ?? 0}/{ACTION_CAPS.GARMIN_WEIGHT_XP} XP
                  </span>
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={onQuickAddKm}
                  className="min-h-[44px] rounded-xl bg-[var(--accent)]/15 px-3.5 text-xs font-bold text-[var(--accent)] transition-transform hover:bg-[var(--accent)]/25 active:scale-95"
                >
                  +5 km Run
                </button>
                <button
                  type="button"
                  onClick={onQuickAddBurn}
                  className="min-h-[44px] rounded-xl bg-[var(--surface)] border border-[var(--border-soft)] px-3.5 text-xs font-bold text-[var(--text)] transition-transform hover:bg-[var(--surface-hover)] active:scale-95"
                >
                  +200 kcal Burn{activeLevel >= 15 ? ' (+8 XP)' : ''}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenHealthModal('Update Body Weight (kg)')}
                  className="min-h-[44px] rounded-xl bg-[var(--surface)] border border-[var(--border-soft)] px-3.5 text-xs font-bold text-[var(--text)] transition-transform hover:bg-[var(--surface-hover)] active:scale-95"
                >
                  Log kg
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* 4. FINANCE & CAD SPENDING (ZERO-SPEND LVL 1, TRACKER LVL 3, UNDER-BUDGET LVL 45) */}
      <section className="space-y-3 border-b border-[var(--border)] pb-6">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-[var(--text)]">
              <Wallet className="h-4 w-4 text-[var(--warm)]" />
              Finance & CAD Spending
            </h2>
            <div className="font-mono-num text-xs text-[var(--muted)]">
              {spendStreak}d discipline streak
              {activeLevel >= 35 ? ` · ${noSpendWeekends} No-Spend Weekends` : ''}
            </div>
          </div>
          {activeLevel >= 3 && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic(8);
                setSpendGraphOpen((o) => !o);
              }}
              className="inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-[var(--surface)] border border-[var(--border-soft)] px-3 text-xs font-semibold text-[var(--muted)] hover:text-[var(--text)]"
            >
              7d Graph
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${spendGraphOpen ? 'rotate-180' : ''}`}
              />
            </button>
          )}
        </div>

        {/* Level 3 Gated Spending Tracker & Graph */}
        {activeLevel >= 3 ? (
          <div className="space-y-3">
            <div className="momentum-surface rounded-2xl p-3.5">
              <div className="font-mono-num mb-2 flex items-center justify-between text-xs">
                <span className="font-semibold text-[var(--text)]">
                  {today.zeroSpendLocked && today.cad === 0
                    ? `Zero-Spend locked · $0 / $${cadLimit} CAD`
                    : `$${today.cad.toFixed(0)} CAD / $${cadLimit} CAD limit`}
                </span>
                <span className="text-[var(--muted)]">
                  {today.zeroSpendLocked && today.cad === 0 ? 'Spendless' : `${spendPct}%`}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-[var(--track)]">
                <div
                  className="h-full rounded-full transition-[width] duration-500"
                  style={{
                    width: `${
                      today.zeroSpendLocked && today.cad === 0
                        ? 100
                        : Math.min(100, spendPct)
                    }%`,
                    background:
                      today.zeroSpendLocked && today.cad === 0
                        ? 'linear-gradient(90deg, #10b981, var(--accent-2))'
                        : today.cad > cadLimit
                        ? 'linear-gradient(90deg, #e11d48, var(--rose))'
                        : 'linear-gradient(90deg, #f59e0b, #fde68a)',
                  }}
                />
              </div>
            </div>

            <AnimatePresence initial={false}>
              {spendGraphOpen && (
                <motion.div
                  key="spend-graph"
                  initial={{ opacity: 0, height: 0, y: -6 }}
                  animate={{ opacity: 1, height: 'auto', y: 0 }}
                  exit={{ opacity: 0, height: 0, y: -6 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                  className="overflow-hidden"
                >
                  <div className="momentum-surface rounded-2xl p-3.5">
                    <svg className="block h-[132px] w-full overflow-visible" viewBox="0 0 360 132">
                      <defs>
                        <linearGradient id="cadSpendGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.32" />
                          <stop offset="100%" stopColor="#fbbf24" stopOpacity="0" />
                        </linearGradient>
                      </defs>
                      <motion.path
                        d={spendChart.area}
                        fill="url(#cadSpendGrad)"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.4 }}
                      />
                      <motion.path
                        d={spendChart.line}
                        fill="none"
                        stroke="var(--warm)"
                        strokeWidth="2.8"
                        strokeLinecap="round"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                      />
                      {spendChart.coords.map((c, idx) => (
                        <motion.circle
                          key={idx}
                          cx={c.x}
                          cy={c.y}
                          r="3.8"
                          fill="var(--warm)"
                          initial={{ scale: 0, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={{ delay: 0.1 + idx * 0.04, type: 'spring', stiffness: 450, damping: 24 }}
                        />
                      ))}
                    </svg>
                    <div className="font-mono-num mt-1 text-xs text-[var(--muted)]">
                      Last 7 days total: ${spendChart.sum7.toFixed(0)} CAD (Avg $
                      {(spendChart.sum7 / 7).toFixed(0)}/day)
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ) : (
          <div className="momentum-surface flex items-center justify-between gap-3 rounded-2xl px-4 py-3">
            <div className="text-xs text-[var(--muted)]">
              <strong className="text-[var(--text)]">CAD Spending Tracker & 7d Graph</strong>{' '}
              unlocks at Level 3 ({Math.max(0, xpForLevel(3) - effectiveXp).toLocaleString()} XP
              away). Zero-Spend Bonus is active below.
            </div>
            <Lock className="h-4 w-4 shrink-0 text-[var(--muted)]" />
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {/* Zero-Spend Bonus — Active at Level 1, strictly between 7:00 PM and 11:59 PM */}
          {(() => {
            const zeroSpendClaimed = today.zeroSpendLocked && today.cad === 0;
            const zeroSpendOpen = isZeroSpendWindowOpen(nowHour);
            return (
              <button
                type="button"
                onClick={onClaimZeroSpend}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 text-xs font-bold transition-transform active:scale-95 ${
                  zeroSpendClaimed
                    ? 'bg-emerald-500/20 text-[var(--accent-2)]'
                    : zeroSpendOpen
                    ? 'bg-amber-500/18 text-[var(--warm)] hover:bg-amber-500/25'
                    : 'bg-[var(--surface)] border border-[var(--border-soft)] text-[var(--muted)] opacity-75'
                }`}
              >
                {!zeroSpendClaimed && !zeroSpendOpen && <Lock className="h-3.5 w-3.5" />}
                {zeroSpendClaimed
                  ? 'Zero-Spend Claimed (+65 XP)'
                  : zeroSpendOpen
                  ? 'Zero-Spend Day (+65 XP)'
                  : 'Zero-Spend · Unlocks 7 PM'}
              </button>
            );
          })()}

          {/* Under-Budget Bonus — Unlocks at Level 45 */}
          {activeLevel >= 45 ? (
            <button
              type="button"
              onClick={onClaimUnderBudget}
              disabled={!isWithinBudget}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold transition-transform active:scale-95 disabled:opacity-40 ${
                today.underBudgetClaimed && isWithinBudget
                  ? 'bg-emerald-500/20 text-[var(--accent-2)]'
                  : 'bg-[var(--surface-strong)] text-[var(--text)] hover:bg-[var(--surface-hover)]'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              {today.underBudgetClaimed && isWithinBudget
                ? 'Under-Budget (+30 XP)'
                : 'Under-Budget (+30 XP)'}
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenRoadmap}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[var(--surface)] border border-[var(--border-soft)] px-3 text-xs font-medium text-[var(--muted)]"
            >
              <Lock className="h-3.5 w-3.5" />
              Under-Budget (+30 XP · Lvl 45)
            </button>
          )}

          {activeLevel >= 3 && (
            <>
              <button
                type="button"
                onClick={(e) => onAddSpend(5, e)}
                className="min-h-[44px] rounded-xl bg-[var(--surface)] border border-[var(--border-soft)] px-3.5 text-xs font-bold text-[var(--text)] hover:bg-[var(--surface-hover)] active:scale-95"
              >
                +$5
              </button>
              <button
                type="button"
                onClick={(e) => onAddSpend(15, e)}
                className="min-h-[44px] rounded-xl bg-[var(--surface)] border border-[var(--border-soft)] px-3.5 text-xs font-bold text-[var(--text)] hover:bg-[var(--surface-hover)] active:scale-95"
              >
                +$15
              </button>
              <button
                type="button"
                onClick={() => setShowCustomCad((s) => !s)}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-[var(--surface)] border border-[var(--border-soft)] px-3 text-xs font-bold text-[var(--text)] hover:bg-[var(--surface-hover)]"
              >
                <Plus className="h-3.5 w-3.5" /> CAD
              </button>
            </>
          )}
        </div>

        <AnimatePresence initial={false}>
          {showCustomCad && activeLevel >= 3 && (
            <motion.form
              key="custom-cad-form"
              initial={{ opacity: 0, height: 0, y: -4 }}
              animate={{ opacity: 1, height: 'auto', y: 0 }}
              exit={{ opacity: 0, height: 0, y: -4 }}
              transition={{ type: 'spring', stiffness: 380, damping: 32 }}
              className="flex items-center gap-2 overflow-hidden"
              onSubmit={(e) => {
                e.preventDefault();
                const val = parseFloat(customCadInput);
                if (!isNaN(val) && val > 0) {
                  onAddSpend(val);
                  setCustomCadInput('');
                  setShowCustomCad(false);
                }
              }}
            >
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={customCadInput}
                onChange={(e) => setCustomCadInput(e.target.value)}
                placeholder="Amount in CAD (e.g. 12.50)"
                className="momentum-input !py-2.5"
              />
              <motion.button
                type="submit"
                whileTap={{ scale: 0.94 }}
                className="min-h-[44px] shrink-0 rounded-xl bg-[var(--warm)] px-4 text-xs font-bold text-[#05111f]"
              >
                Add
              </motion.button>
            </motion.form>
          )}
        </AnimatePresence>
      </section>

      {/* 6. LEVEL 33 GRATITUDE LOOT DROP */}
      {activeLevel >= 33 ? (
        <section className="space-y-3 border-b border-[var(--border)] pb-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-[var(--text)]">
                <Gift className="h-4 w-4 text-[var(--accent)]" />
                Gratitude Loot Drop
              </h2>
              <div className="text-xs text-[var(--muted)]">
                Lvl 33 · {lootPrompt.rarity} · +25 XP/day
              </div>
            </div>
            <span className="font-mono-num text-xs font-bold text-[var(--accent-2)]">
              {today.gratitudeLootDone ? 'Opened (+25 XP)' : '0/1 today'}
            </span>
          </div>
          <div className="momentum-surface space-y-3 rounded-2xl p-4">
            <p className="text-sm font-medium text-[var(--text)]">{lootPrompt.prompt}</p>
            <textarea
              rows={2}
              value={lootDraft}
              onChange={(e) => setLootDraft(e.target.value)}
              placeholder="Write a quick reflection to unlock today's loot chest..."
              className="momentum-input"
            />
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={(e) => onClaimGratitudeLoot(lootDraft, e)}
              disabled={today.gratitudeLootDone}
              className="min-h-[44px] w-full rounded-xl bg-[var(--accent)]/20 text-xs font-bold text-[var(--accent)] transition-colors hover:bg-[var(--accent)]/30 disabled:opacity-50"
            >
              {today.gratitudeLootDone ? 'Loot Chest Claimed (+25 XP)' : 'Open Gratitude Chest (+25 XP)'}
            </motion.button>
          </div>
        </section>
      ) : null}

      {/* 7. UNLOCKED DAILY WIDGETS: LVL 5 HEATMAP, LVL 28 CHAIN */}
      {(activeLevel >= 5 || activeLevel >= 28) && (
        <section className="space-y-4">
          {/* Level 5: Weekly Habit Heatmap */}
          {activeLevel >= 5 && (
            <div className="momentum-surface rounded-2xl p-4">
              <div className="mb-3 flex items-baseline justify-between">
                <h3 className="text-sm font-bold text-[var(--text)]">Weekly Habit Heatmap</h3>
                <span className="text-xs text-[var(--muted)]">Lvl 5 · 7-day pillars</span>
              </div>
              <div className="grid grid-cols-8 items-center gap-1.5 text-center text-[11px]">
                <div />
                {heatmapDays.map((hd) => (
                  <div key={hd.date} className="font-mono-num font-semibold text-[var(--muted)]">
                    {hd.label}
                  </div>
                ))}
                {(['finance', 'fitness', 'mindfulness', 'focus'] as Pillar[]).map((p) => (
                  <React.Fragment key={p}>
                    <div className="truncate text-left text-[11px] font-medium text-[var(--muted)]">
                      {PILLAR_META[p].label.slice(0, 4)}
                    </div>
                    {heatmapDays.map((hd) => (
                      <div
                        key={`${p}-${hd.date}`}
                        title={`${hd.date} · ${PILLAR_META[p].label}`}
                        className="mx-auto h-6 w-6 rounded-md transition-colors"
                        style={{
                          backgroundColor: hd.pillars[p]
                            ? PILLAR_META[p].color
                            : 'var(--track)',
                          opacity: hd.pillars[p] ? 0.9 : 0.65,
                        }}
                      />
                    ))}
                  </React.Fragment>
                ))}
              </div>
            </div>
          )}

          {/* Level 28: Discipline Chain Routine */}
          {activeLevel >= 28 && (
            <div className="momentum-surface rounded-2xl p-4">
              <div className="mb-2.5 flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-sm font-bold text-[var(--text)]">
                  <Link2 className="h-4 w-4 text-[var(--accent-2)]" />
                  Discipline Chain Routine
                </div>
                <span className="font-mono-num text-xs font-semibold text-[var(--accent-2)]">
                  {chainCompleteCount}/3 chained
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {chainSteps.map((st, idx) => (
                  <div
                    key={st.label}
                    className={`rounded-xl border px-2.5 py-2.5 text-center text-xs font-semibold ${
                      st.done
                        ? 'border-emerald-400/35 bg-emerald-500/15 text-[var(--accent-2)]'
                        : 'border-[var(--border-soft)] bg-[var(--surface)] text-[var(--muted)]'
                    }`}
                  >
                    <div className="font-mono-num text-[10px] opacity-75">Step {idx + 1}</div>
                    <div className="mt-0.5 truncate">{st.label}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
