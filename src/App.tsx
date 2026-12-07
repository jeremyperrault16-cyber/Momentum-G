import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  Bell,
  BookOpen,
  Compass,
  Moon,
  Settings,
  Sparkles,
  Sun,
  TrendingUp,
  Undo2,
  WifiOff,
} from 'lucide-react';
import {
  THEME_UNLOCK_LEVELS,
  type AppView,
  type CustomActionConfig,
  type DayRecord,
  type GarminSyncDebug,
  type MomentumGoals,
  type MomentumStore,
  type ReminderTimes,
  type RoadmapMilestone,
  type ThemeMode,
} from './lib/types';
import {
  ACTION_CAPS,
  calcDayXPBreakdown,
  getEffectiveProgression,
} from './lib/xpEngine';
import {
  ROADMAP_MILESTONES,
  computeLifetimeAggregates,
  getNextUnlock,
} from './lib/roadmapData';
import {
  buildDaySummary,
  createEmptyDay,
  dateOffset,
  loadStore,
  saveStore,
  todayKey,
  triggerHaptic,
} from './lib/storage';
import { useOnlineStatus } from './lib/usePWA';
import { HeroPanel } from './components/HeroPanel';
import { TodayView } from './components/TodayView';
import { RoadmapView } from './components/RoadmapView';
import { TrendsView } from './components/TrendsView';
import { JournalView } from './components/JournalView';
import { SettingsView } from './components/SettingsView';
import { FxOverlay, type FloatingPop, type SparkBurst } from './components/FxOverlay';
import {
  AnnualWrappedModal,
  HealthModal,
  JournalDetailModal,
  LevelUpModal,
  ResetModal,
} from './components/Modals';

const NAV_ITEMS: Array<{ id: AppView; label: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'today', label: 'Today', icon: Sparkles },
  { id: 'roadmap', label: 'Roadmap', icon: Compass },
  { id: 'trends', label: 'Trends', icon: TrendingUp },
  { id: 'journal', label: 'Journal', icon: BookOpen },
  { id: 'settings', label: 'Setup', icon: Settings },
];

const VIEW_INDEX: Record<AppView, number> = {
  today: 0,
  roadmap: 1,
  trends: 2,
  journal: 3,
  settings: 4,
};

const viewSlideVariants = {
  enter: (dir: number) => ({
    opacity: 0,
    x: dir >= 0 ? 22 : -22,
  }),
  center: {
    opacity: 1,
    x: 0,
  },
  exit: (dir: number) => ({
    opacity: 0,
    x: dir >= 0 ? -16 : 16,
  }),
};

const THEME_META_COLORS: Record<ThemeMode, string> = {
  dark: '#080c15',
  light: '#f4f7fc',
  bronze: '#1a100a',
  silver: '#131822',
  gold: '#2b2009',
  diamond: '#0a1628',
  obsidian: '#040406',
};

const MAX_UNDO_HISTORY = 15;

interface UndoSnapshot {
  label: string;
  store: MomentumStore;
}

function cloneStore(s: MomentumStore): MomentumStore {
  return JSON.parse(JSON.stringify(s)) as MomentumStore;
}

export default function App() {
  const [store, setStore] = useState<MomentumStore>(() => loadStore());
  const [view, setView] = useState<AppView>('today');
  const [viewDirection, setViewDirection] = useState<number>(1);
  const [toastState, setToastState] = useState<{ msg: string; undoable: boolean } | null>(null);
  const [undoStack, setUndoStack] = useState<UndoSnapshot[]>([]);
  const [pulseTick, setPulseTick] = useState(0);
  const [pops, setPops] = useState<FloatingPop[]>([]);
  const [bursts, setBursts] = useState<SparkBurst[]>([]);

  // Modals
  const [healthModal, setHealthModal] = useState<{ open: boolean; title: string }>({
    open: false,
    title: 'Log Calories & Distance',
  });
  const [detailDateKey, setDetailDateKey] = useState<string | null>(null);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [wrappedModalOpen, setWrappedModalOpen] = useState(false);
  const [levelUpState, setLevelUpState] = useState<{
    level: number | null;
    items: RoadmapMilestone[];
  }>({ level: null, items: [] });

  // Garmin sync state (manual sync only)
  const [garminSyncing, setGarminSyncing] = useState(false);
  const [garminStatus, setGarminStatus] = useState<{ msg: string; error: boolean } | null>(
    null
  );
  const [garminDebug, setGarminDebug] = useState<GarminSyncDebug | null>(null);

  const isOnline = useOnlineStatus();
  const toastTimer = useRef<number | null>(null);
  const fxCounter = useRef(0);
  const garminSyncingRef = useRef<boolean>(false);
  const storeRef = useRef<MomentumStore>(store);
  storeRef.current = store;
  const undoStackRef = useRef<UndoSnapshot[]>(undoStack);
  undoStackRef.current = undoStack;
  const lastDarkThemeRef = useRef<ThemeMode>(store.theme === 'light' ? 'dark' : store.theme);

  const navigateTo = useCallback(
    (next: AppView) => {
      if (next === view) return;
      setViewDirection(VIEW_INDEX[next] >= VIEW_INDEX[view] ? 1 : -1);
      setView(next);
    },
    [view]
  );

  const spawnPop = useCallback(
    (
      label: string,
      tone: FloatingPop['tone'] = 'emerald',
      e?: React.MouseEvent
    ) => {
      const id = ++fxCounter.current;
      const x = e && e.clientX > 0 ? e.clientX : window.innerWidth / 2;
      const y = e && e.clientY > 0 ? Math.max(64, e.clientY - 12) : 148;
      setPops((prev) => [...prev.slice(-6), { id, label, tone, x, y }]);
      window.setTimeout(() => {
        setPops((prev) => prev.filter((p) => p.id !== id));
      }, 900);
    },
    []
  );

  const spawnBurst = useCallback((count = 16, e?: React.MouseEvent) => {
    const id = ++fxCounter.current;
    const x = e && e.clientX > 0 ? e.clientX : window.innerWidth / 2;
    const y = e && e.clientY > 0 ? e.clientY : 165;
    setBursts((prev) => [...prev.slice(-3), { id, x, y, count }]);
    window.setTimeout(() => {
      setBursts((prev) => prev.filter((b) => b.id !== id));
    }, 820);
  }, []);

  const showToast = useCallback((msg: string, undoable = false) => {
    setToastState({ msg, undoable });
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(
      () => setToastState(null),
      undoable ? 3600 : 2300
    );
  }, []);

  const pushUndoSnapshot = useCallback((label: string) => {
    const snap = cloneStore(storeRef.current);
    setUndoStack((prev) => [...prev.slice(-(MAX_UNDO_HISTORY - 1)), { label, store: snap }]);
  }, []);

  const handleUndo = useCallback(() => {
    const current = undoStackRef.current;
    if (current.length === 0) return;
    const last = current[current.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    setStore(last.store);
    triggerHaptic(10);
    showToast(`Undid: ${last.label}`, false);
  }, [showToast]);

  // Persist store changes
  useEffect(() => {
    saveStore(store);
  }, [store]);

  // Register Service Worker for PWA offline capability
  useEffect(() => {
    if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  }, []);

  // Progression calculations
  const progression = useMemo(() => getEffectiveProgression(store), [store]);
  const { realTotalXp, realLevel, effectiveXp, effectiveLevel, isSimulating, progress } =
    progression;

  // Apply theme (Dark / Light / Unlockable Metallic Themes)
  const resolvedTheme: ThemeMode =
    effectiveLevel >= THEME_UNLOCK_LEVELS[store.theme] ? store.theme : 'dark';

  useEffect(() => {
    if (resolvedTheme !== 'light') {
      lastDarkThemeRef.current = resolvedTheme;
    }
    const root = document.documentElement;
    root.setAttribute('data-theme', resolvedTheme);
    root.classList.toggle('dark', resolvedTheme !== 'light');
    const meta = document.getElementById('metaThemeColor');
    if (meta) {
      meta.setAttribute('content', THEME_META_COLORS[resolvedTheme] || '#080c15');
    }
  }, [resolvedTheme]);

  // Detect real level-up celebrations
  const prevRealLevelRef = useRef(realLevel);
  useEffect(() => {
    if (realLevel > prevRealLevelRef.current) {
      const newlyUnlocked = ROADMAP_MILESTONES.filter(
        (m) => m.level > prevRealLevelRef.current && m.level <= realLevel
      );
      triggerHaptic([18, 45, 28]);
      setPulseTick((t) => t + 1);
      spawnBurst(24);
      setLevelUpState({ level: realLevel, items: newlyUnlocked });
    }
    prevRealLevelRef.current = realLevel;
  }, [realLevel, spawnBurst]);

  const currentKey = todayKey();
  const today: DayRecord = useMemo(
    () => store.days[currentKey] || createEmptyDay(),
    [store.days, currentKey]
  );

  const todayBreakdown = useMemo(
    () =>
      calcDayXPBreakdown(
        today,
        effectiveLevel,
        store.goals.cad,
        store.customAction.xp
      ),
    [today, effectiveLevel, store.goals.cad, store.customAction.xp]
  );

  const aggregates = useMemo(
    () => computeLifetimeAggregates(store, effectiveLevel),
    [store, effectiveLevel]
  );

  const nextUnlock = useMemo(() => getNextUnlock(effectiveLevel), [effectiveLevel]);

  const weeklyKm = useMemo(() => {
    let sum = 0;
    for (let i = 0; i < 7; i++) {
      const d = store.days[dateOffset(-i)];
      if (d) sum += Number(d.km || 0);
    }
    return sum;
  }, [store.days]);

  const spendStreak = useMemo(() => {
    let s = 0;
    const limit = Number(store.goals.cad) || 35;
    for (let i = 0; i < 365; i++) {
      const d = store.days[dateOffset(-i)];
      if (
        d &&
        (d.zeroSpendLocked || (Number(d.cad || 0) > 0 && Number(d.cad) <= limit))
      ) {
        s++;
      } else if (i > 0) {
        break;
      }
    }
    return s;
  }, [store.days, store.goals.cad]);

  const updateToday = useCallback(
    (
      updater: (draft: DayRecord) => void,
      toastMsg?: string,
      pulse = false,
      undoLabel?: string
    ) => {
      const labelToSave = undoLabel ?? toastMsg;
      if (labelToSave) {
        pushUndoSnapshot(labelToSave);
      }
      setStore((prev) => {
        const key = todayKey();
        const existing = prev.days[key]
          ? {
              ...prev.days[key],
              grats: [...prev.days[key].grats],
              plans: prev.days[key].plans.map((p) => ({ ...p })),
            }
          : createEmptyDay();
        updater(existing);
        existing.summary = buildDaySummary(existing);
        return {
          ...prev,
          days: {
            ...prev.days,
            [key]: existing,
          },
        };
      });
      if (pulse) {
        triggerHaptic(12);
        setPulseTick((t) => t + 1);
      }
      if (toastMsg) showToast(toastMsg, Boolean(labelToSave));
    },
    [pushUndoSnapshot, showToast]
  );

  // Capped Action Handlers
  const handleLogPushupSet = (e?: React.MouseEvent) => {
    const sets = today.pushupSets || 0;
    const capped = sets >= ACTION_CAPS.PUSHUP_SETS;
    updateToday(
      (d) => {
        d.pushups = (d.pushups || 0) + 10;
        d.pushupSets = Math.min(ACTION_CAPS.PUSHUP_SETS, (d.pushupSets || 0) + 1);
      },
      capped
        ? `10 Push-ups logged (${today.pushups + 10} total · daily 50 XP cap reached)`
        : `10 Push-ups (${sets + 1}/${ACTION_CAPS.PUSHUP_SETS}) · +10 XP`,
      !capped
    );
    if (!capped) spawnPop('+10 XP', 'emerald', e);
  };

  const handleLogFocusBlock = (e?: React.MouseEvent) => {
    const blocks = today.focusBlocks || 0;
    const capped = blocks >= ACTION_CAPS.FOCUS_BLOCKS;
    updateToday(
      (d) => {
        d.focusMin = (d.focusMin || 0) + 15;
        d.focusBlocks = Math.min(ACTION_CAPS.FOCUS_BLOCKS, (d.focusBlocks || 0) + 1);
      },
      capped
        ? `15m Deep Focus logged (${today.focusMin + 15}m total · daily 50 XP cap reached)`
        : `15m Deep Focus (${blocks + 1}/${ACTION_CAPS.FOCUS_BLOCKS}) · +10 XP`,
      !capped
    );
    if (!capped) spawnPop('+10 XP', 'purple', e);
  };

  const handleDefeatBossBattle = (e?: React.MouseEvent) => {
    if (effectiveLevel < 14) {
      showToast('Boss Battle unlocks at Level 14');
      return;
    }
    if (today.bossBattleDone) {
      showToast('Boss Battle already defeated today (1/1 cap)');
      return;
    }
    updateToday(
      (d) => {
        d.bossBattleDone = true;
        d.focusMin = (d.focusMin || 0) + 45;
      },
      'Boss Battle Defeated · +25 XP',
      true
    );
    spawnPop('+25 XP Boss!', 'cyan', e);
    spawnBurst(18, e);
  };

  const handleClaimZeroSpend = (e?: React.MouseEvent) => {
    if (Number(today.cad || 0) > 0) {
      showToast('Spending already logged today');
      return;
    }
    if (today.zeroSpendLocked) {
      showToast('Zero-Spend Day already claimed (1/1 cap)');
      return;
    }
    updateToday(
      (d) => {
        d.zeroSpendLocked = true;
      },
      'Zero-Spend Day · +65 XP',
      true
    );
    spawnPop('+65 XP', 'warm', e);
    spawnBurst(16, e);
  };

  const handleClaimUnderBudget = (e?: React.MouseEvent) => {
    if (effectiveLevel < 45) {
      showToast('Under-Budget Bonus unlocks at Level 45');
      return;
    }
    if (today.cad > store.goals.cad) {
      showToast(`Over daily $${store.goals.cad} CAD budget`);
      return;
    }
    if (today.underBudgetClaimed) {
      showToast('Under-Budget Bonus already claimed (1/1 cap)');
      return;
    }
    updateToday(
      (d) => {
        d.underBudgetClaimed = true;
      },
      'Under-Budget Day · +30 XP',
      true
    );
    spawnPop('+30 XP', 'warm', e);
    spawnBurst(14, e);
  };

  const handleAddSpend = (amt: number, e?: React.MouseEvent) => {
    updateToday(
      (d) => {
        d.cad = Number((Number(d.cad || 0) + amt).toFixed(2));
        d.zeroSpendLocked = false;
        if (d.cad > store.goals.cad) {
          d.underBudgetClaimed = false;
        }
      },
      `+$${amt.toFixed(0)} CAD logged`,
      false
    );
    spawnPop(`+$${amt.toFixed(0)}`, 'warm', e);
  };

  const handleClaimGratitudeLoot = (note: string, e?: React.MouseEvent) => {
    if (effectiveLevel < 33) return;
    if (today.gratitudeLootDone) return;
    updateToday(
      (d) => {
        d.gratitudeLootDone = true;
        d.gratitudeLootNote = note.trim();
      },
      'Gratitude Loot Drop Opened · +25 XP',
      true
    );
    spawnPop('+25 XP Loot!', 'cyan', e);
    spawnBurst(18, e);
  };

  const cleanGarminKey = (raw: string) =>
    raw
      .trim()
      .replace(/^["'`]+|["'`]+$/g, '')
      .trim()
      .replace(/^authorization\s*:\s*/i, '')
      .trim()
      .replace(/^(?:apikey|bearer)\s+/i, '')
      .trim()
      .replace(/^["'`]+|["'`]+$/g, '')
      .replace(/[\s\u200B-\u200D\uFEFF]+/g, '');

  const handleSyncGarmin = useCallback(
    async (overrideKey?: string) => {
      if (garminSyncingRef.current) return;
      const hasOverride = typeof overrideKey === 'string';
      const key = cleanGarminKey(hasOverride ? overrideKey : store.garminKey || '');
      if (hasOverride && key && key !== store.garminKey) {
        setStore((p) => ({ ...p, garminKey: key }));
      }
      garminSyncingRef.current = true;
      setGarminSyncing(true);
      setGarminStatus({ msg: 'Syncing with Garmin Connect...', error: false });
      try {
        const res = await fetch('/api/garmin', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(key ? { 'x-garmin-key': key } : {}),
          },
          body: JSON.stringify({ date: todayKey(), apiKey: key }),
        });
        if (res.status === 404) {
          setGarminStatus({
            msg: 'Garmin edge function not found on this host — redeploy Netlify with netlify/edge-functions/garmin.js.',
            error: true,
          });
          showToast('Garmin sync function not live yet');
          return;
        }
        const data = await res.json().catch(() => null);
        if (res.ok && data && data.ok) {
          const syncedTime = new Date().toLocaleTimeString([], {
            hour: 'numeric',
            minute: '2-digit',
          });
          if (data.debug && typeof data.debug === 'object') {
            setGarminDebug({
              ...data.debug,
              syncedAt: syncedTime,
            });
          }

          const keyToday = todayKey();
          const prevCalBurn = Number(today.calBurn || 0);
          const nextCalBurn =
            data.calBurn != null && Number(data.calBurn) > 0 ? Number(data.calBurn) : null;
          const nextCalTotalBurn =
            data.calTotalBurn != null && Number(data.calTotalBurn) > 0
              ? Number(data.calTotalBurn)
              : null;
          const nextCalIn =
            data.calIn != null && Number(data.calIn) > 0 ? Number(data.calIn) : null;
          const nextKm = data.km != null && Number(data.km) > 0 ? Number(data.km) : null;
          const nextKg = data.kg != null && Number(data.kg) > 0 ? Number(data.kg) : null;
          const recentRunKm: Record<string, number> =
            data.recentRunKm && typeof data.recentRunKm === 'object' ? data.recentRunKm : {};

          const prevCalXp =
            effectiveLevel >= 15
              ? Math.min(
                  ACTION_CAPS.CALORIE_MAX_XP,
                  Math.round(
                    Math.min(ACTION_CAPS.CALORIE_CAP_KCAL, prevCalBurn) *
                      ACTION_CAPS.CALORIE_RATE
                  )
                )
              : 0;
          const nextCalXp =
            effectiveLevel >= 15 && nextCalBurn !== null
              ? Math.min(
                  ACTION_CAPS.CALORIE_MAX_XP,
                  Math.round(
                    Math.min(ACTION_CAPS.CALORIE_CAP_KCAL, nextCalBurn) *
                      ACTION_CAPS.CALORIE_RATE
                  )
                )
              : prevCalXp;
          const gainedXp = Math.max(0, nextCalXp - prevCalXp);

          const got: string[] = [];
          if (nextCalBurn !== null) got.push(`${nextCalBurn.toLocaleString()} active kcal`);
          if (nextCalTotalBurn !== null)
            got.push(`${nextCalTotalBurn.toLocaleString()} total kcal`);
          if (nextCalIn !== null) got.push(`${nextCalIn.toLocaleString()} kcal in`);
          if (nextKm !== null) got.push(`${nextKm.toFixed(1)} km run`);
          if (nextKg !== null) got.push(`${nextKg.toFixed(1)} kg`);

          const hasAnySyncUpdates =
            nextCalBurn !== null ||
            nextCalTotalBurn !== null ||
            nextCalIn !== null ||
            nextKm !== null ||
            nextKg !== null ||
            Object.keys(recentRunKm).length > 0;

          if (hasAnySyncUpdates) {
            pushUndoSnapshot('Garmin sync');
          }

          setStore((prev) => {
            const nextDays: Record<string, DayRecord> = { ...prev.days };
            const curToday: DayRecord = {
              ...(nextDays[keyToday] || createEmptyDay()),
            };
            if (nextCalBurn !== null) curToday.calBurn = nextCalBurn;
            if (nextCalTotalBurn !== null) curToday.calTotalBurn = nextCalTotalBurn;
            if (nextCalIn !== null) curToday.calIn = nextCalIn;
            if (nextKm !== null) curToday.km = nextKm;
            curToday.summary = buildDaySummary(curToday);
            nextDays[keyToday] = curToday;

            // Backfill recent 7d running km for past days that had lower recorded distance
            for (const [dKey, runVal] of Object.entries(recentRunKm)) {
              if (dKey === keyToday || typeof runVal !== 'number' || runVal <= 0) continue;
              const existing = nextDays[dKey] ? { ...nextDays[dKey] } : createEmptyDay();
              if (runVal > Number(existing.km || 0)) {
                existing.km = runVal;
                existing.summary = buildDaySummary(existing);
                nextDays[dKey] = existing;
              }
            }

            return {
              ...prev,
              days: nextDays,
              goals: nextKg !== null ? { ...prev.goals, kg: nextKg } : prev.goals,
            };
          });

          const xpNote = gainedXp > 0 ? ` · +${gainedXp} XP` : '';
          const summary = got.length
            ? `Garmin synced (${syncedTime}): ${got.join(' · ')}${xpNote}`
            : `Connected to Garmin (${syncedTime}), no metrics found for today yet. Check Sync Details in Setup.`;

          setGarminStatus({ msg: summary, error: false });

          if (gainedXp > 0) {
            triggerHaptic(12);
            setPulseTick((t) => t + 1);
            spawnPop(`+${gainedXp} XP Garmin`, 'warm');
            showToast(`Garmin synced · +${gainedXp} XP`, hasAnySyncUpdates);
          } else {
            showToast(
              got.length ? `Garmin synced: ${got.join(' · ')}` : summary,
              hasAnySyncUpdates
            );
          }
        } else {
          const baseErr =
            data?.error || 'Garmin sync failed. Check your Personal API Key in Setup.';
          const errMsg = data?.detail ? `${baseErr} (${data.detail})` : baseErr;
          setGarminStatus({ msg: errMsg, error: true });
          showToast('Garmin sync failed');
        }
      } catch {
        setGarminStatus({
          msg: 'Could not reach Garmin sync endpoint. Use Edit All for manual logging.',
          error: true,
        });
        showToast('Garmin connection failed');
      } finally {
        garminSyncingRef.current = false;
        setGarminSyncing(false);
      }
    },
    [effectiveLevel, pushUndoSnapshot, showToast, spawnPop, store.garminKey, today.calBurn]
  );

  const todayFormatted = useMemo(
    () =>
      new Date().toLocaleDateString('en-CA', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      }),
    []
  );

  const detailDay = detailDateKey ? store.days[detailDateKey] || null : null;
  const detailXp = detailDay
    ? calcDayXPBreakdown(detailDay, effectiveLevel, store.goals.cad, store.customAction.xp)
        .totalXp
    : 0;

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen pb-24 lg:pb-12">
        <div className="ambient-backdrop" aria-hidden="true">
          <div className="ambient-orb-1" />
          <div className="ambient-orb-2" />
        </div>

        <FxOverlay pops={pops} bursts={bursts} />

        {/* Animated Toast Notification with Inline Undo */}
        <AnimatePresence>
          {toastState && (
            <motion.div
              key="xp-toast"
              role="status"
              initial={{ opacity: 0, y: -24, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -16, scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 460, damping: 30 }}
              className="fixed top-4 left-1/2 z-50 flex max-w-[calc(100vw-24px)] -translate-x-1/2 items-center gap-2.5 rounded-full bg-gradient-to-r from-[var(--accent-2)] to-[var(--accent)] py-2 pr-3 pl-4 text-xs font-extrabold text-[#05111f] shadow-lg"
            >
              <span className="truncate">{toastState.msg}</span>
              {toastState.undoable && undoStack.length > 0 && (
                <button
                  type="button"
                  onClick={handleUndo}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#05111f]/18 px-2.5 py-1 text-[11px] font-extrabold text-[#05111f] transition-colors hover:bg-[#05111f]/28 active:scale-95"
                >
                  <Undo2 className="h-3 w-3" />
                  Undo
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Offline Banner */}
        <AnimatePresence>
          {!isOnline && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              className="fixed right-4 bottom-20 z-40 flex items-center gap-2 rounded-xl bg-amber-500 px-3 py-2 text-xs font-bold text-[#05111f] shadow-lg lg:bottom-4"
            >
              <WifiOff className="h-3.5 w-3.5" />
              Offline Mode
            </motion.div>
          )}
        </AnimatePresence>

        {/* Top Bar (3-zone contract on desktop, clean compact bar on mobile) */}
        <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--glass)] backdrop-blur-md">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6">
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => navigateTo('today')}
              className="font-display inline-flex shrink-0 items-baseline gap-1.5 whitespace-nowrap text-xl font-extrabold tracking-tight text-[var(--text)]"
            >
              <span>Momentum</span>
              <span className="font-mono-num text-[11px] font-medium text-[var(--muted)] opacity-55">
                1.4.1
              </span>
            </motion.button>

            {/* Desktop Navigation Links with Spring Underline */}
            <nav className="hidden items-center gap-6 lg:flex" aria-label="Main navigation">
              {NAV_ITEMS.map((item) => {
                const active = view === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    className={`relative whitespace-nowrap py-4 text-sm font-semibold transition-colors ${
                      active ? 'text-[var(--text)]' : 'text-[var(--muted)] hover:text-[var(--text)]'
                    }`}
                  >
                    {item.label}
                    {active && (
                      <motion.span
                        layoutId="desktopNavUnderline"
                        transition={{ type: 'spring', stiffness: 480, damping: 34 }}
                        className="absolute right-0 bottom-0 left-0 h-0.5 rounded-full bg-[var(--accent-2)]"
                      />
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Compact Action Zone */}
            <div className="flex shrink-0 items-center gap-2">
              <span className="hidden text-xs font-medium text-[var(--muted)] sm:inline lg:hidden">
                {todayFormatted}
              </span>
              <motion.button
                type="button"
                whileTap={undoStack.length > 0 ? { scale: 0.88 } : undefined}
                disabled={undoStack.length === 0}
                onClick={handleUndo}
                aria-label={
                  undoStack.length > 0
                    ? `Undo last action: ${undoStack[undoStack.length - 1].label}`
                    : 'Nothing to undo'
                }
                title={
                  undoStack.length > 0
                    ? `Undo: ${undoStack[undoStack.length - 1].label}`
                    : 'Undo last action'
                }
                className="grid h-10 w-10 place-items-center rounded-xl bg-[var(--surface)] border border-[var(--border-soft)] text-[var(--text)] transition-opacity hover:bg-[var(--surface-hover)] disabled:cursor-not-allowed disabled:opacity-35"
              >
                <Undo2 className="h-4 w-4" />
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.88, rotate: 20 }}
                aria-label="Toggle Light or Dark theme"
                onClick={() => {
                  triggerHaptic(8);
                  setStore((p) => ({
                    ...p,
                    theme:
                      p.theme === 'light'
                        ? effectiveLevel >= THEME_UNLOCK_LEVELS[lastDarkThemeRef.current]
                          ? lastDarkThemeRef.current
                          : 'dark'
                        : 'light',
                  }));
                }}
                className="grid h-10 w-10 place-items-center rounded-xl bg-[var(--surface)] border border-[var(--border-soft)] text-[var(--text)] hover:bg-[var(--surface-hover)]"
              >
                {resolvedTheme === 'light' ? (
                  <Moon className="h-4 w-4" />
                ) : (
                  <Sun className="h-4 w-4" />
                )}
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.9 }}
                aria-label="Open Reminders and Setup"
                onClick={() => navigateTo('settings')}
                className="grid h-10 w-10 place-items-center rounded-xl bg-[var(--surface)] border border-[var(--border-soft)] text-[var(--text)] hover:bg-[var(--surface-hover)] lg:hidden"
              >
                <Bell className="h-4 w-4" />
              </motion.button>
            </div>
          </div>
        </header>

        {/* Main Responsive Container */}
        <main className="relative z-10 mx-auto max-w-6xl px-4 pt-5 sm:px-6 lg:grid lg:grid-cols-[360px_minmax(0,1fr)] lg:items-start lg:gap-8 lg:pt-8">
          {/* Persistent Hero Column */}
          <aside
            className={`${
              view === 'today' ? 'block' : 'hidden lg:block'
            } lg:sticky lg:top-20`}
          >
            <HeroPanel
              progress={progress}
              todayBreakdown={todayBreakdown}
              streak={aggregates.currentStreak}
              weeklyKm={weeklyKm}
              nextUnlock={nextUnlock}
              isSimulating={isSimulating}
              realLevel={realLevel}
              pulseTick={pulseTick}
              activeTheme={resolvedTheme}
              todayActiveCalBurn={today.calBurn}
              onOpenRoadmap={() => navigateTo('roadmap')}
              onExitSimulator={() =>
                setStore((p) => ({ ...p, simulatorLevel: null }))
              }
              onSwitchView={navigateTo}
            />
          </aside>

          {/* Active View Content with Smooth Directional Slide */}
          <div className="min-w-0 overflow-x-clip">
            <AnimatePresence mode="wait" custom={viewDirection} initial={false}>
              <motion.div
                key={view}
                custom={viewDirection}
                variants={viewSlideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.19, ease: [0.16, 1, 0.3, 1] }}
              >
                {view === 'today' && (
                  <TodayView
                    store={store}
                    today={today}
                    todayBreakdown={todayBreakdown}
                    activeLevel={effectiveLevel}
                    effectiveXp={effectiveXp}
                    weeklyKm={weeklyKm}
                    spendStreak={spendStreak}
                    noSpendWeekends={aggregates.noSpendWeekends}
                    garminSyncing={garminSyncing}
                    garminStatus={garminStatus}
                    onLogPushupSet={handleLogPushupSet}
                    onLogFocusBlock={handleLogFocusBlock}
                    onDefeatBossBattle={handleDefeatBossBattle}
                    onUpdateBossTask={(name) =>
                      updateToday((d) => {
                        d.bossTaskName = name;
                      })
                    }
                    onClaimZeroSpend={handleClaimZeroSpend}
                    onClaimUnderBudget={handleClaimUnderBudget}
                    onAddSpend={handleAddSpend}
                    onOpenHealthModal={(title) => setHealthModal({ open: true, title })}
                    onQuickAddKm={(e) => {
                      updateToday(
                        (d) => {
                          d.km = Number((Number(d.km || 0) + 5).toFixed(1));
                        },
                        '+5.0 km run logged'
                      );
                      spawnPop('+5 km', 'cyan', e);
                    }}
                    onQuickAddBurn={(e) => {
                      updateToday(
                        (d) => {
                          d.calBurn = Number(d.calBurn || 0) + 200;
                        },
                        effectiveLevel >= 15
                          ? '+200 active kcal (+8 XP toward 40 XP cap)'
                          : '+200 active kcal logged',
                        effectiveLevel >= 15
                      );
                      spawnPop(effectiveLevel >= 15 ? '+8 XP' : '+200 kcal', 'warm', e);
                    }}
                    onSyncGarmin={() => handleSyncGarmin()}
                    onUpdateToday={(updater, msg, e) => {
                      const earnedXp = Boolean(msg && msg.includes('XP'));
                      updateToday(updater, msg, earnedXp);
                      if (earnedXp && msg) {
                        const match = msg.match(/\+\d+ XP/);
                        if (match) spawnPop(match[0], 'cyan', e);
                        if (msg.includes('All-4')) spawnBurst(18, e);
                      }
                    }}
                    onClaimGratitudeLoot={handleClaimGratitudeLoot}
                    onToggleSideQuest={(e) => {
                      const nextDone = !today.sideQuestDone;
                      updateToday(
                        (d) => {
                          d.sideQuestDone = !d.sideQuestDone;
                        },
                        nextDone ? 'Daily Side-Quest completed!' : 'Side-quest unchecked'
                      );
                      if (nextDone) spawnBurst(12, e);
                    }}
                    onToggleCustomAction={(e) => {
                      const nextDone = !today.customActionDone;
                      updateToday(
                        (d) => {
                          d.customActionDone = !d.customActionDone;
                        },
                        nextDone
                          ? `${store.customAction.label} · +${store.customAction.xp} XP`
                          : 'Custom key unchecked',
                        nextDone
                      );
                      if (nextDone) spawnPop(`+${store.customAction.xp} XP`, 'emerald', e);
                    }}
                    onUpdateCustomActionConfig={(cfg: CustomActionConfig) => {
                      setStore((p) => ({ ...p, customAction: cfg }));
                      showToast('Custom XP key saved');
                    }}
                    onOpenRoadmap={() => navigateTo('roadmap')}
                  />
                )}

                {view === 'roadmap' && (
                  <RoadmapView
                    store={store}
                    activeLevel={effectiveLevel}
                    effectiveXp={effectiveXp}
                    aggregates={aggregates}
                    onSwitchView={navigateTo}
                    onOpenWrappedModal={() => setWrappedModalOpen(true)}
                  />
                )}

                {view === 'trends' && (
                  <TrendsView
                    store={store}
                    activeLevel={effectiveLevel}
                    effectiveXp={effectiveXp}
                    aggregates={aggregates}
                    onOpenRoadmap={() => navigateTo('roadmap')}
                  />
                )}

                {view === 'journal' && (
                  <JournalView
                    store={store}
                    activeLevel={effectiveLevel}
                    effectiveXp={effectiveXp}
                    aggregates={aggregates}
                    onOpenDayDetail={(k) => setDetailDateKey(k)}
                  />
                )}

                {view === 'settings' && (
                  <SettingsView
                    store={store}
                    activeLevel={effectiveLevel}
                    realLevel={realLevel}
                    realTotalXp={realTotalXp}
                    garminSyncing={garminSyncing}
                    garminStatus={garminStatus}
                    garminDebug={garminDebug}
                    onSetSimulatorLevel={(lvl) => {
                      setStore((p) => ({ ...p, simulatorLevel: lvl }));
                      showToast(lvl ? `Previewing Level ${lvl}` : 'Returned to real XP');
                    }}
                    onSetTheme={(theme: ThemeMode) => {
                      setStore((p) => ({ ...p, theme }));
                      showToast(
                        `Theme set to ${theme.charAt(0).toUpperCase() + theme.slice(1)}`
                      );
                    }}
                    onSaveGoals={(goals: MomentumGoals) => {
                      setStore((p) => ({ ...p, goals }));
                      showToast('Goals saved');
                    }}
                    onSaveTimes={(times: ReminderTimes) => {
                      setStore((p) => ({ ...p, times }));
                    }}
                    onSaveGarminKey={(key: string) => {
                      const cleaned = cleanGarminKey(key);
                      setStore((p) => ({ ...p, garminKey: cleaned }));
                      showToast('Garmin key saved');
                    }}
                    onSyncGarmin={handleSyncGarmin}
                    onOpenResetModal={() => setResetModalOpen(true)}
                    onToast={showToast}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>

        {/* Mobile Fixed Frosted Bottom 5-Tab Bar with Spring-Gliding Active Pill */}
        <nav
          aria-label="Mobile navigation"
          className="fixed right-0 bottom-0 left-0 z-40 border-t border-[var(--border)] bg-[var(--glass)] backdrop-blur-md lg:hidden"
        >
          <div className="mx-auto grid h-16 max-w-lg grid-cols-5 items-center px-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = view === item.id;
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={() => {
                    triggerHaptic(8);
                    navigateTo(item.id);
                  }}
                  className={`relative flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-2xl text-[10.5px] font-semibold transition-colors ${
                    active ? 'text-[var(--accent-2)]' : 'text-[var(--muted)]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="mobileNavPill"
                      transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                      className="absolute inset-x-1 inset-y-1 rounded-2xl bg-[var(--surface-strong)]"
                    />
                  )}
                  <motion.span
                    animate={active ? { y: -1.5, scale: 1.08 } : { y: 0, scale: 1 }}
                    transition={{ type: 'spring', stiffness: 480, damping: 28 }}
                    className="relative z-10"
                  >
                    <Icon className="h-5 w-5" />
                  </motion.span>
                  <span className="relative z-10 whitespace-nowrap">{item.label}</span>
                </motion.button>
              );
            })}
          </div>
        </nav>

        {/* Modals */}
        <HealthModal
          open={healthModal.open}
          title={healthModal.title}
          initialBurn={today.calBurn}
          initialTotalBurn={today.calTotalBurn}
          initialIn={today.calIn}
          initialKm={today.km}
          initialKg={store.goals.kg}
          onClose={() => setHealthModal((m) => ({ ...m, open: false }))}
          onSave={({ burn, totalBurn, calIn, km, kg }) => {
            const key = todayKey();
            pushUndoSnapshot('Fitness metrics saved');
            setStore((prev) => {
              const existing = prev.days[key]
                ? {
                    ...prev.days[key],
                    grats: [...prev.days[key].grats],
                    plans: prev.days[key].plans.map((p) => ({ ...p })),
                  }
                : createEmptyDay();
              existing.calBurn = burn;
              existing.calTotalBurn = totalBurn;
              existing.calIn = calIn;
              existing.km = km;
              existing.summary = buildDaySummary(existing);
              return {
                ...prev,
                days: {
                  ...prev.days,
                  [key]: existing,
                },
                goals: kg > 0 ? { ...prev.goals, kg } : prev.goals,
              };
            });
            if (effectiveLevel >= 15 && burn > today.calBurn) {
              triggerHaptic(12);
              setPulseTick((t) => t + 1);
            }
            showToast('Fitness metrics saved', true);
            setHealthModal((m) => ({ ...m, open: false }));
          }}
        />

        <JournalDetailModal
          dateKey={detailDateKey}
          day={detailDay}
          xp={detailXp}
          onClose={() => setDetailDateKey(null)}
        />

        <ResetModal
          open={resetModalOpen}
          onClose={() => setResetModalOpen(false)}
          onConfirm={() => {
            setStore((p) => ({ ...p, days: {}, simulatorLevel: null }));
            setUndoStack([]);
            prevRealLevelRef.current = 1;
            setResetModalOpen(false);
            navigateTo('today');
            showToast('Reset to Level 1');
          }}
        />

        <LevelUpModal
          level={levelUpState.level}
          unlockedItems={levelUpState.items}
          onClose={() => setLevelUpState({ level: null, items: [] })}
        />

        <AnnualWrappedModal
          open={wrappedModalOpen}
          aggregates={aggregates}
          effectiveLevel={effectiveLevel}
          effectiveXp={effectiveXp}
          onClose={() => setWrappedModalOpen(false)}
        />
      </div>
    </MotionConfig>
  );
}
