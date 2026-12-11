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
  Volume2,
  VolumeX,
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
  type Pillar,
  type ReminderTimes,
  type RoadmapMilestone,
  type ThemeMode,
} from './lib/types';
import {
  ACTION_CAPS,
  calcDayXPBreakdown,
  getEffectiveProgression,
  isZeroSpendWindowOpen,
} from './lib/xpEngine';
import {
  ROADMAP_MILESTONES,
  computeLifetimeAggregates,
  ensureDailySideQuest,
  getNextUnlock,
} from './lib/roadmapData';
import {
  buildDaySummary,
  createEmptyDay,
  dateOffset,
  loadStore,
  playToggleTick,
  playXpChime,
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
import {
  FxOverlay,
  type FloatingPop,
  type FlyingOrb,
  type FxTone,
  type ShockwaveRipple,
  type SparkBurst,
} from './components/FxOverlay';
import {
  AnnualWrappedModal,
  HealthModal,
  JournalDetailModal,
  LevelUpModal,
  ResetModal,
} from './components/Modals';
import diamondGemImg from './assets/images/diamond_gem_icon_1796783672447.jpg';

const OBSIDIAN_LOGO_IMG = '/assets/aistudio/Obsidian_Logo_907b3827.png';
const OBSIDIAN_BG_IMG = '/assets/aistudio/Background_Obsidian_213e5fd8.jpg';
const MINECRAFT_LOGO_IMG = '/assets/aistudio/Grass_Block_for_logo_ea80101a.webp';
const MINECRAFT_BG_DESKTOP = '/assets/aistudio/Minecraft_background_22accffc.jpeg';
const MINECRAFT_BG_MOBILE = '/assets/aistudio/Minecraft_background_phone_mode_da1bf1fc.jpeg';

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
  minecraft: '#121613',
  silver: '#131822',
  gold: '#2b2009',
  diamond: '#f1f7fd',
  obsidian: '#040406',
};

const METALLIC_EDITION_LABELS: Partial<Record<ThemeMode, string>> = {
  bronze: 'Bronze',
  minecraft: 'Minecraft',
  silver: 'Silver',
  gold: 'Gold',
  diamond: 'Diamond',
  obsidian: 'Obsidian',
};

const MAX_UNDO_HISTORY = 15;
const GARMIN_AUTO_SYNC_MS = 2 * 60 * 60 * 1000;
const GARMIN_AUTO_RETRY_COOLDOWN_MS = 10 * 60 * 1000;

const PILLAR_TO_FX_TONE: Record<Pillar, FxTone> = {
  finance: 'warm',
  fitness: 'emerald',
  mindfulness: 'cyan',
  focus: 'purple',
};

interface UndoSnapshot {
  label: string;
  store: MomentumStore;
}

function cloneStore(s: MomentumStore): MomentumStore {
  return JSON.parse(JSON.stringify(s)) as MomentumStore;
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

type ModalKind = 'health' | 'detail' | 'reset' | 'wrapped' | 'levelup';

interface MomentumHistoryState {
  momentumApp: true;
  view: AppView;
  modal: ModalKind | null;
  depth: number;
}

export default function App() {
  const [store, setStore] = useState<MomentumStore>(() => loadStore());
  const [currentKey, setCurrentKey] = useState<string>(() => todayKey());
  const [nowHour, setNowHour] = useState<number>(() => new Date().getHours());
  const [view, setView] = useState<AppView>('today');
  const [viewDirection, setViewDirection] = useState<number>(1);
  const [toastState, setToastState] = useState<{ msg: string; undoable: boolean } | null>(null);
  const [undoStack, setUndoStack] = useState<UndoSnapshot[]>([]);
  const [pulseTick, setPulseTick] = useState(0);
  const [pops, setPops] = useState<FloatingPop[]>([]);
  const [bursts, setBursts] = useState<SparkBurst[]>([]);
  const [ripples, setRipples] = useState<ShockwaveRipple[]>([]);
  const [orbs, setOrbs] = useState<FlyingOrb[]>([]);
  const [boostedPillar, setBoostedPillar] = useState<{ pillar: Pillar; tick: number } | null>(
    null
  );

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

  // Garmin sync state (auto every 2h + 23:59 daily + manual trigger in Setup)
  const [garminSyncing, setGarminSyncing] = useState(false);
  const [garminStatus, setGarminStatus] = useState<{ msg: string; error: boolean } | null>(
    null
  );
  const [garminDebug, setGarminDebug] = useState<GarminSyncDebug | null>(null);

  const isOnline = useOnlineStatus();
  const toastTimer = useRef<number | null>(null);
  const pillarBoostTimer = useRef<number | null>(null);
  const fxCounter = useRef(0);
  const comboRef = useRef<{ count: number; lastAt: number }>({ count: 0, lastAt: 0 });
  const garminSyncingRef = useRef<boolean>(false);
  const lastAutoGarminAttemptRef = useRef<number>(0);
  const last2359SyncDateRef = useRef<string>('');
  const storeRef = useRef<MomentumStore>(store);
  storeRef.current = store;
  const undoStackRef = useRef<UndoSnapshot[]>(undoStack);
  undoStackRef.current = undoStack;
  const lastDarkThemeRef = useRef<ThemeMode>(store.theme === 'light' ? 'dark' : store.theme);
  const viewRef = useRef<AppView>(view);
  viewRef.current = view;
  const hasOpenModalRef = useRef<boolean>(false);
  hasOpenModalRef.current =
    healthModal.open ||
    detailDateKey !== null ||
    resetModalOpen ||
    wrappedModalOpen ||
    levelUpState.level !== null;
  const ignoringPopRef = useRef<boolean>(false);
  const tabDepthRef = useRef<number>(0);

  const closeAllModalsOnly = useCallback(() => {
    setHealthModal((m) => (m.open ? { ...m, open: false } : m));
    setDetailDateKey(null);
    setResetModalOpen(false);
    setWrappedModalOpen(false);
    setLevelUpState((s) => (s.level !== null ? { level: null, items: [] } : s));
  }, []);

  const pushModalHistory = useCallback((modal: ModalKind) => {
    try {
      const state: MomentumHistoryState = {
        momentumApp: true,
        view: viewRef.current,
        modal,
        depth: tabDepthRef.current,
      };
      window.history.pushState(state, '', `#${viewRef.current}`);
    } catch {
      // ignore in restricted history environments
    }
  }, []);

  const popModalHistoryIfPresent = useCallback(() => {
    try {
      const st = window.history.state as MomentumHistoryState | null;
      if (st?.momentumApp && st.modal) {
        ignoringPopRef.current = true;
        window.history.back();
      }
    } catch {
      // ignore
    }
  }, []);

  // Anchor Today at history base [0] so pressing Back on Today ALWAYS exits cleanly
  useEffect(() => {
    try {
      tabDepthRef.current = 0;
      const homeState: MomentumHistoryState = {
        momentumApp: true,
        view: 'today',
        modal: null,
        depth: 0,
      };
      window.history.replaceState(homeState, '', '#today');
    } catch {
      // ignore
    }

    const onPopState = (event: PopStateEvent) => {
      if (ignoringPopRef.current) {
        ignoringPopRef.current = false;
        return;
      }

      const st = event.state as MomentumHistoryState | null;

      // Close any open modal first before navigating tabs
      if (hasOpenModalRef.current && (!st || !st.modal)) {
        closeAllModalsOnly();
        return;
      }

      if (st?.momentumApp && st.view) {
        tabDepthRef.current =
          typeof st.depth === 'number'
            ? Math.max(0, st.depth)
            : st.view === 'today'
              ? 0
              : Math.max(0, tabDepthRef.current - 1);
        if (st.view !== viewRef.current) {
          setViewDirection(VIEW_INDEX[st.view] >= VIEW_INDEX[viewRef.current] ? 1 : -1);
          setView(st.view);
        }
        return;
      }

      // Safety fallback: ensure Today is always at base [0] before exiting
      if (viewRef.current !== 'today') {
        tabDepthRef.current = 0;
        setViewDirection(-1);
        setView('today');
        try {
          const homeState: MomentumHistoryState = {
            momentumApp: true,
            view: 'today',
            modal: null,
            depth: 0,
          };
          window.history.replaceState(homeState, '', '#today');
        } catch {
          // ignore
        }
      }
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [closeAllModalsOnly]);

  // Keep local date key & hour clock synced (midnight rollover + time-gated check-ins / 7 PM zero-spend)
  useEffect(() => {
    const syncClock = () => {
      const nextKey = todayKey();
      const nextHour = new Date().getHours();
      setCurrentKey((prev) => (prev === nextKey ? prev : nextKey));
      setNowHour((prev) => (prev === nextHour ? prev : nextHour));
    };

    const now = new Date();
    const nextMidnight = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 1,
      0,
      0,
      1,
      0
    );
    const delay = Math.max(1000, nextMidnight.getTime() - now.getTime());
    const midnightTimer = window.setTimeout(syncClock, delay);
    const clockInterval = window.setInterval(syncClock, 30 * 1000);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') syncClock();
    };
    window.addEventListener('focus', syncClock);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.clearTimeout(midnightTimer);
      window.clearInterval(clockInterval);
      window.removeEventListener('focus', syncClock);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [currentKey]);

  const navigateTo = useCallback((next: AppView) => {
    if (next === viewRef.current) return;
    if (next === 'today') {
      setViewDirection(-1);
      setView('today');
      try {
        if (tabDepthRef.current > 0) {
          const stepsBack = tabDepthRef.current;
          tabDepthRef.current = 0;
          ignoringPopRef.current = true;
          window.history.go(-stepsBack);
        } else {
          const homeState: MomentumHistoryState = {
            momentumApp: true,
            view: 'today',
            modal: null,
            depth: 0,
          };
          window.history.replaceState(homeState, '', '#today');
        }
      } catch {
        // ignore
      }
      return;
    }

    setViewDirection(VIEW_INDEX[next] >= VIEW_INDEX[viewRef.current] ? 1 : -1);
    setView(next);
    try {
      tabDepthRef.current += 1;
      const nextState: MomentumHistoryState = {
        momentumApp: true,
        view: next,
        modal: null,
        depth: tabDepthRef.current,
      };
      window.history.pushState(nextState, '', `#${next}`);
    } catch {
      // ignore
    }
  }, []);

  const spawnPop = useCallback(
    (
      label: string,
      tone: FxTone = 'emerald',
      e?: React.MouseEvent,
      major = false
    ) => {
      const id = ++fxCounter.current;
      const x = e && e.clientX > 0 ? e.clientX : window.innerWidth / 2;
      const y = e && e.clientY > 0 ? Math.max(64, e.clientY - 12) : 148;
      setPops((prev) => [...prev.slice(-6), { id, label, tone, x, y, major }]);
      window.setTimeout(() => {
        setPops((prev) => prev.filter((p) => p.id !== id));
      }, major ? 1000 : 880);
    },
    []
  );

  const spawnBurst = useCallback(
    (
      count = 16,
      e?: React.MouseEvent,
      tone: FxTone = 'emerald',
      major = false
    ) => {
      const id = ++fxCounter.current;
      const x = e && e.clientX > 0 ? e.clientX : window.innerWidth / 2;
      const y = e && e.clientY > 0 ? e.clientY : 165;
      setBursts((prev) => [...prev.slice(-4), { id, x, y, count, tone, major }]);
      window.setTimeout(() => {
        setBursts((prev) => prev.filter((b) => b.id !== id));
      }, major ? 860 : 720);
    },
    []
  );

  const spawnRipple = useCallback(
    (tone: FxTone = 'emerald', e?: React.MouseEvent, major = false) => {
      const id = ++fxCounter.current;
      const x = e && e.clientX > 0 ? e.clientX : window.innerWidth / 2;
      const y = e && e.clientY > 0 ? e.clientY : 165;
      setRipples((prev) => [...prev.slice(-5), { id, x, y, tone, major }]);
      window.setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 720);
    },
    []
  );

  const spawnOrbs = useCallback(
    (count = 3, tone: FxTone = 'emerald', e?: React.MouseEvent) => {
      const startX = e && e.clientX > 0 ? e.clientX : window.innerWidth / 2;
      const startY = e && e.clientY > 0 ? e.clientY : window.innerHeight * 0.45;
      const ringEl = document.querySelector('[data-hero-ring="true"]');
      const rect = ringEl?.getBoundingClientRect();
      const ringVisible =
        Boolean(rect) &&
        (rect as DOMRect).width > 0 &&
        (rect as DOMRect).bottom > 0 &&
        (rect as DOMRect).top < window.innerHeight;
      const endX = ringVisible && rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
      const endY = ringVisible && rect ? rect.top + rect.height / 2 : 34;

      const batch: FlyingOrb[] = Array.from({ length: count }).map((_, i) => {
        const spread = (i - (count - 1) / 2) * 44;
        const midX = (startX + endX) / 2 + spread;
        const midY = Math.min(startY, endY) - 42 - Math.abs(spread) * 0.25;
        return {
          id: ++fxCounter.current,
          startX,
          startY,
          midX,
          midY,
          endX,
          endY,
          delay: i * 0.045,
          tone,
        };
      });

      const batchIds = new Set(batch.map((o) => o.id));
      setOrbs((prev) => [...prev.slice(-14), ...batch]);
      window.setTimeout(() => {
        setOrbs((prev) => prev.filter((o) => !batchIds.has(o.id)));
      }, 720);
    },
    []
  );

  const triggerXpReward = useCallback(
    ({
      xp,
      label,
      pillar,
      tone,
      e,
    }: {
      xp: number;
      label?: string;
      pillar: Pillar;
      tone: FxTone;
      e?: React.MouseEvent;
    }) => {
      const major = xp >= 25;
      const now = Date.now();
      if (now - comboRef.current.lastAt < 3000) {
        comboRef.current.count = Math.min(7, comboRef.current.count + 1);
      } else {
        comboRef.current.count = 0;
      }
      comboRef.current.lastAt = now;

      if (storeRef.current.soundEnabled) {
        playXpChime(xp, comboRef.current.count, false);
      }

      triggerHaptic(major ? [14, 24, 18] : 12);

      const boostTick = ++fxCounter.current;
      setBoostedPillar({ pillar, tick: boostTick });
      if (pillarBoostTimer.current) window.clearTimeout(pillarBoostTimer.current);
      pillarBoostTimer.current = window.setTimeout(() => {
        setBoostedPillar((curr) => (curr && curr.tick === boostTick ? null : curr));
      }, 900);

      const popLabel = label || `+${xp} XP`;
      if (prefersReducedMotion()) {
        spawnPop(popLabel, tone, e, false);
        setPulseTick((t) => t + 1);
        return;
      }

      const isDiamondTheme = storeRef.current.theme === 'diamond';
      const isObsidianTheme = storeRef.current.theme === 'obsidian';
      const isMinecraftTheme = storeRef.current.theme === 'minecraft';
      const isLuxeTheme = isDiamondTheme || isObsidianTheme || isMinecraftTheme;
      spawnPop(popLabel, tone, e, major);
      spawnRipple(tone, e, major);
      spawnBurst(
        isLuxeTheme ? (major ? 28 : 18) : major ? 24 : 14,
        e,
        tone,
        major
      );
      spawnOrbs(
        isLuxeTheme ? (major ? 6 : 4) : major ? 5 : 3,
        tone,
        e
      );

      window.setTimeout(() => {
        setPulseTick((t) => t + 1);
      }, 340);
    },
    [spawnBurst, spawnOrbs, spawnPop, spawnRipple]
  );

  const showToast = useCallback((msg: string, undoable = false) => {
    setToastState({ msg, undoable });
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(
      () => setToastState(null),
      undoable ? 3600 : 2300
    );
  }, []);

  const handleToggleSound = useCallback(() => {
    const nextEnabled = !storeRef.current.soundEnabled;
    setStore((p) => ({ ...p, soundEnabled: nextEnabled }));
    triggerHaptic(8);
    if (nextEnabled) {
      playToggleTick();
    }
    showToast(nextEnabled ? 'XP sounds on' : 'XP sounds muted', false);
  }, [showToast]);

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
    root.classList.toggle('dark', resolvedTheme !== 'light' && resolvedTheme !== 'diamond');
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
      if (storeRef.current.soundEnabled) {
        playXpChime(100, 0, true);
      }
      setPulseTick((t) => t + 1);
      if (!prefersReducedMotion()) {
        spawnRipple('warm', undefined, true);
        spawnBurst(32, undefined, 'warm', true);
      }
      pushModalHistory('levelup');
      setLevelUpState({ level: realLevel, items: newlyUnlocked });
    }
    prevRealLevelRef.current = realLevel;
  }, [pushModalHistory, realLevel, spawnBurst, spawnRipple]);

  const today: DayRecord = useMemo(
    () => store.days[currentKey] || createEmptyDay(),
    [store.days, currentKey]
  );

  // Non-repeating 60-quest Side-Quest deck: deal & persist 1 unique quest per day at Level 8+
  const dailySideQuestResult = useMemo(
    () => ensureDailySideQuest(store.sideQuestDeck, currentKey),
    [store.sideQuestDeck, currentKey]
  );

  useEffect(() => {
    if (effectiveLevel >= 8 && dailySideQuestResult.changed) {
      setStore((prev) => {
        const res = ensureDailySideQuest(prev.sideQuestDeck, currentKey);
        if (!res.changed) return prev;
        return { ...prev, sideQuestDeck: res.deck };
      });
    }
  }, [effectiveLevel, dailySideQuestResult.changed, currentKey]);

  const todayBreakdown = useMemo(
    () =>
      calcDayXPBreakdown(
        today,
        effectiveLevel,
        store.goals.cad,
        store.customAction.pillar
      ),
    [today, effectiveLevel, store.goals.cad, store.customAction.pillar]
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
  }, [store.days, currentKey]);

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
  }, [store.days, store.goals.cad, currentKey]);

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
      const key = todayKey();
      if (key !== currentKey) {
        setCurrentKey(key);
      }
      setStore((prev) => {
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
    [currentKey, pushUndoSnapshot, showToast]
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
        ? `10 Push-ups logged (${today.pushups + 10} total · daily 60 XP cap reached)`
        : `10 Push-ups (${sets + 1}/${ACTION_CAPS.PUSHUP_SETS}) · +10 XP`,
      false
    );
    if (!capped) {
      triggerXpReward({ xp: 10, pillar: 'fitness', tone: 'emerald', e });
    } else {
      triggerHaptic(8);
      spawnPop('+10 reps', 'emerald', e);
      if (!prefersReducedMotion()) spawnRipple('emerald', e, false);
    }
  };

  const handleLogMultivitamin = (e?: React.MouseEvent) => {
    if (effectiveLevel < 4) {
      showToast('Multivitamin Key unlocks at Level 4');
      return;
    }
    if (today.multivitaminDone) {
      triggerHaptic(8);
      showToast('Multivitamin already logged today (1/1 cap)');
      return;
    }
    updateToday(
      (d) => {
        d.multivitaminDone = true;
      },
      `Multivitamin logged · +${ACTION_CAPS.MULTIVITAMIN_XP} XP`,
      false
    );
    triggerXpReward({
      xp: ACTION_CAPS.MULTIVITAMIN_XP,
      pillar: 'fitness',
      tone: 'emerald',
      e,
    });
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
        ? `15m Deep Focus logged (${today.focusMin + 15}m total · daily 40 XP cap reached)`
        : `15m Deep Focus (${blocks + 1}/${ACTION_CAPS.FOCUS_BLOCKS}) · +10 XP`,
      false
    );
    if (!capped) {
      triggerXpReward({ xp: 10, pillar: 'focus', tone: 'purple', e });
    } else {
      triggerHaptic(8);
      spawnPop('+15m', 'purple', e);
      if (!prefersReducedMotion()) spawnRipple('purple', e, false);
    }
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
      false
    );
    triggerXpReward({
      xp: 25,
      label: '+25 XP Boss!',
      pillar: 'focus',
      tone: 'purple',
      e,
    });
  };

  const handleClaimZeroSpend = (e?: React.MouseEvent) => {
    if (today.zeroSpendLocked && Number(today.cad || 0) === 0) {
      showToast('Zero-Spend Day already claimed (1/1 cap)');
      return;
    }
    if (!isZeroSpendWindowOpen(new Date().getHours())) {
      triggerHaptic(8);
      showToast('Zero-Spend Day unlocks between 7:00 PM and 11:59 PM');
      return;
    }
    if (Number(today.cad || 0) > 0) {
      showToast('Spending already logged today');
      return;
    }
    updateToday(
      (d) => {
        d.zeroSpendLocked = true;
      },
      'Zero-Spend Day · +65 XP',
      false
    );
    triggerXpReward({ xp: 65, pillar: 'finance', tone: 'warm', e });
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
      false
    );
    triggerXpReward({ xp: 30, pillar: 'finance', tone: 'warm', e });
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
    triggerHaptic(8);
    spawnPop(`+$${amt.toFixed(0)}`, 'warm', e);
    if (!prefersReducedMotion()) spawnRipple('warm', e, false);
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
      false
    );
    triggerXpReward({
      xp: 25,
      label: '+25 XP Loot!',
      pillar: 'mindfulness',
      tone: 'cyan',
      e,
    });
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
    async (overrideKey?: string, silent = false) => {
      if (garminSyncingRef.current) return;
      const hasOverride = typeof overrideKey === 'string';
      const key = cleanGarminKey(hasOverride ? overrideKey : storeRef.current.garminKey || '');
      if (silent && !key) return;
      if (hasOverride && key && key !== storeRef.current.garminKey) {
        setStore((p) => ({ ...p, garminKey: key }));
      }
      garminSyncingRef.current = true;
      setGarminSyncing(true);
      if (!silent) {
        setGarminStatus({ msg: 'Syncing with Garmin Connect...', error: false });
      }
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
          if (!silent) showToast('Garmin sync function not live yet');
          return;
        }
        const data = await res.json().catch(() => null);
        if (res.ok && data && data.ok) {
          const syncedAtMs = Date.now();
          const syncedTime = new Date(syncedAtMs).toLocaleTimeString([], {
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
          const prevDay = storeRef.current.days[keyToday];
          const prevCalBurn = Number(prevDay?.calBurn || 0);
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
          const weightDate: string | null =
            typeof data.weightDate === 'string' && data.weightDate
              ? data.weightDate.slice(0, 10)
              : typeof data.debug?.latestWeightDate === 'string' && data.debug.latestWeightDate
              ? data.debug.latestWeightDate.slice(0, 10)
              : null;
          const weightSource = String(
            data.weightSource ?? data.debug?.weightSource ?? ''
          );
          const rawWeightSampleId =
            data.weightSampleId ?? data.debug?.latestWeightSampleId ?? null;
          const weightSampleId = rawWeightSampleId
            ? String(rawWeightSampleId)
            : weightDate && nextKg !== null
            ? `${weightDate}:${nextKg.toFixed(1)}`
            : '';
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
          const calXpGained = Math.max(0, nextCalXp - prevCalXp);

          // Level 5 Garmin Weight Sync XP (+15 XP/day, strict 1/day cap, real weigh-ins only)
          const isRealWeighIn =
            nextKg !== null &&
            weightSource !== 'userprofile.settings' &&
            weightSource !== 'totalAverage' &&
            weightSource !== 'none';
          const prevWeightId = storeRef.current.lastGarminWeightId || '';
          const isUnseenSample = Boolean(weightSampleId) && weightSampleId !== prevWeightId;
          const yesterdayKey = dateOffset(-1);
          const tomorrowKey = dateOffset(1);
          const isTodayWeighIn = weightDate === keyToday;
          const isAdjacentNewWeighIn =
            (weightDate === yesterdayKey || weightDate === tomorrowKey) &&
            Boolean(prevWeightId) &&
            isUnseenSample;
          const isNewWeighInToday =
            isRealWeighIn &&
            (isTodayWeighIn || isAdjacentNewWeighIn) &&
            (!prevWeightId || isUnseenSample);
          const shouldAwardWeightXp =
            effectiveLevel >= 5 &&
            !prevDay?.garminWeightSynced &&
            isNewWeighInToday;
          const weightXpGained = shouldAwardWeightXp ? ACTION_CAPS.GARMIN_WEIGHT_XP : 0;
          const shouldPersistWeightBaseline =
            isRealWeighIn &&
            Boolean(weightSampleId) &&
            (shouldAwardWeightXp || !isTodayWeighIn);

          const gainedXp = calXpGained + weightXpGained;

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
            shouldAwardWeightXp ||
            Object.keys(recentRunKm).length > 0;

          if (hasAnySyncUpdates && !silent) {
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
            if (shouldAwardWeightXp && nextKg !== null) {
              curToday.garminWeightSynced = true;
              curToday.garminWeightKg = nextKg;
            }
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
              lastGarminSyncAt: syncedAtMs,
              lastGarminWeightId: shouldPersistWeightBaseline
                ? weightSampleId
                : prev.lastGarminWeightId,
              days: nextDays,
              goals: nextKg !== null ? { ...prev.goals, kg: nextKg } : prev.goals,
            };
          });

          const xpNote =
            weightXpGained > 0 && calXpGained > 0
              ? ` · +${gainedXp} XP (incl. +${weightXpGained} Weight)`
              : weightXpGained > 0
              ? ` · +${weightXpGained} XP Weight`
              : gainedXp > 0
              ? ` · +${gainedXp} XP`
              : '';
          const prefix = silent ? 'Auto-synced' : 'Garmin synced';
          const summary = got.length
            ? `${prefix} (${syncedTime}): ${got.join(' · ')}${xpNote}`
            : `Connected to Garmin (${syncedTime}), no metrics found for today yet. Check Sync Details in Setup.`;

          setGarminStatus({ msg: summary, error: false });

          if (gainedXp > 0) {
            triggerXpReward({
              xp: gainedXp,
              label:
                weightXpGained > 0 && calXpGained === 0
                  ? `+${weightXpGained} XP Weight`
                  : `+${gainedXp} XP Garmin`,
              pillar: 'fitness',
              tone: 'emerald',
            });
            showToast(
              weightXpGained > 0 && calXpGained === 0
                ? `Garmin weight synced · +${weightXpGained} XP`
                : `Garmin synced · +${gainedXp} XP`,
              hasAnySyncUpdates && !silent
            );
          } else if (!silent) {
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
          if (!silent) showToast('Garmin sync failed');
        }
      } catch {
        setGarminStatus({
          msg: 'Could not reach Garmin sync endpoint. Use Edit All for manual logging.',
          error: true,
        });
        if (!silent) showToast('Garmin connection failed');
      } finally {
        garminSyncingRef.current = false;
        setGarminSyncing(false);
      }
    },
    [effectiveLevel, pushUndoSnapshot, showToast, triggerXpReward]
  );

  // Automatic Garmin sync: every 2 hours (on open/foreground/while open) + final 23:59 daily sync
  useEffect(() => {
    const key = cleanGarminKey(store.garminKey || '');
    if (!key) return;

    const maybeRunDueAutoSync = () => {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      if (garminSyncingRef.current) return;
      const nowMs = Date.now();
      if (nowMs - lastAutoGarminAttemptRef.current < GARMIN_AUTO_RETRY_COOLDOWN_MS) return;
      const elapsed = nowMs - (storeRef.current.lastGarminSyncAt || 0);
      if (elapsed >= GARMIN_AUTO_SYNC_MS) {
        lastAutoGarminAttemptRef.current = nowMs;
        void handleSyncGarmin(undefined, true);
      }
    };

    // Initial check shortly after open
    const bootTimer = window.setTimeout(maybeRunDueAutoSync, 1200);

    // Schedule next 2-hour sync while app stays open
    const nextTwoHourDelay = Math.max(
      5000,
      (store.lastGarminSyncAt || 0) + GARMIN_AUTO_SYNC_MS - Date.now()
    );
    const twoHourTimer = window.setTimeout(maybeRunDueAutoSync, nextTwoHourDelay);

    // Schedule final end-of-day sync at 23:59 local time while app is open
    const now = new Date();
    const target2359 = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      23,
      59,
      0,
      0
    );
    const endOfDayCutoff = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      23,
      59,
      55,
      0
    );
    const alreadySyncedAt2359Today =
      last2359SyncDateRef.current === currentKey ||
      (store.lastGarminSyncAt || 0) >= target2359.getTime();

    let endOfDayTimer: number | null = null;
    if (!alreadySyncedAt2359Today && now.getTime() < endOfDayCutoff.getTime()) {
      const delay2359 = Math.max(1000, target2359.getTime() - now.getTime());
      endOfDayTimer = window.setTimeout(() => {
        if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
        const todayStr = todayKey();
        if (last2359SyncDateRef.current === todayStr) return;
        last2359SyncDateRef.current = todayStr;
        lastAutoGarminAttemptRef.current = Date.now();
        void handleSyncGarmin(undefined, true);
      }, delay2359);
    }

    const onVisibility = () => {
      if (document.visibilityState === 'visible') maybeRunDueAutoSync();
    };
    window.addEventListener('focus', maybeRunDueAutoSync);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.clearTimeout(bootTimer);
      window.clearTimeout(twoHourTimer);
      if (endOfDayTimer !== null) window.clearTimeout(endOfDayTimer);
      window.removeEventListener('focus', maybeRunDueAutoSync);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [store.garminKey, store.lastGarminSyncAt, currentKey, handleSyncGarmin]);

  const todayFormatted = useMemo(() => {
    const [y, m, d] = currentKey.split('-').map(Number);
    return new Date(y, (m || 1) - 1, d || 1).toLocaleDateString('en-CA', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  }, [currentKey]);

  const detailDay = detailDateKey ? store.days[detailDateKey] || null : null;
  const detailXp = detailDay
    ? calcDayXPBreakdown(detailDay, effectiveLevel, store.goals.cad, store.customAction.pillar)
        .totalXp
    : 0;

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen pb-24 lg:pb-12">
        <div className="ambient-backdrop" aria-hidden="true">
          {resolvedTheme === 'obsidian' && (
            <>
              <div
                className="absolute inset-0 bg-cover bg-center bg-no-repeat"
                style={{
                  backgroundImage: `url(${OBSIDIAN_BG_IMG})`,
                  opacity: 0.52,
                }}
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'radial-gradient(ellipse at 50% 18%, rgba(229, 184, 75, 0.08) 0%, rgba(4, 4, 6, 0.56) 52%, rgba(3, 3, 5, 0.88) 100%)',
                }}
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(4, 4, 6, 0.45) 0%, rgba(4, 4, 6, 0.25) 36%, rgba(4, 4, 6, 0.72) 100%)',
                }}
              />
            </>
          )}
          {resolvedTheme === 'minecraft' && (
            <>
              {/* Phone / portrait cave cross-section backdrop */}
              <div
                className="minecraft-pixel absolute inset-0 bg-cover bg-top bg-no-repeat lg:hidden"
                style={{
                  backgroundImage: `url(${MINECRAFT_BG_MOBILE})`,
                  opacity: 0.88,
                }}
              />
              {/* Desktop / wide cave cross-section backdrop */}
              <div
                className="minecraft-pixel absolute inset-0 hidden bg-cover bg-top bg-no-repeat lg:block"
                style={{
                  backgroundImage: `url(${MINECRAFT_BG_DESKTOP})`,
                  opacity: 0.88,
                }}
              />
              {/* Light cave scrim keeping artwork vivid while preserving card contrast */}
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'radial-gradient(ellipse at 50% 24%, rgba(10, 14, 11, 0.10) 0%, rgba(10, 14, 11, 0.24) 60%, rgba(10, 14, 11, 0.48) 100%)',
                }}
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(10, 14, 11, 0.22) 0%, rgba(10, 14, 11, 0.16) 40%, rgba(10, 14, 11, 0.42) 100%)',
                }}
              />
            </>
          )}
          <div className="ambient-orb-1" />
          <div className="ambient-orb-2" />
        </div>

        <FxOverlay
          pops={pops}
          bursts={bursts}
          ripples={ripples}
          orbs={orbs}
          activeTheme={resolvedTheme}
        />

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
        <header className="diamond-glass-bar obsidian-glass-bar minecraft-glass-bar sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--glass)] backdrop-blur-md">
          {resolvedTheme === 'obsidian' && (
            <div
              aria-hidden="true"
              className="obsidian-gold-rule pointer-events-none absolute right-0 bottom-0 left-0 h-[1px]"
            />
          )}
          {resolvedTheme === 'minecraft' && (
            <div
              aria-hidden="true"
              className="minecraft-grass-rule pointer-events-none absolute right-0 bottom-0 left-0 h-[2px]"
            />
          )}
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6">
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => navigateTo('today')}
              className="font-display inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-xl font-extrabold tracking-tight text-[var(--text)]"
            >
              {resolvedTheme === 'diamond' && (
                <span className="relative inline-flex shrink-0 items-center justify-center">
                  <img
                    src={diamondGemImg}
                    alt=""
                    aria-hidden="true"
                    className="h-6 w-6 shrink-0 object-contain mix-blend-multiply drop-shadow-[0_1px_6px_rgba(14,165,233,0.45)]"
                  />
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                    className="diamond-twinkle pointer-events-none absolute -top-1 -right-1 h-2.5 w-2.5"
                    style={{ '--twinkle-delay': '0.5s', '--twinkle-dur': '2.8s' } as React.CSSProperties}
                  >
                    <path
                      d="M12 0.8L14.4 9.6L23.2 12L14.4 14.4L12 23.2L9.6 14.4L0.8 12L9.6 9.6L12 0.8Z"
                      fill="#38bdf8"
                    />
                    <circle cx="12" cy="12" r="2.2" fill="#ffffff" />
                  </svg>
                </span>
              )}
              {resolvedTheme === 'obsidian' && (
                <span
                  className="relative inline-flex h-7 w-7 shrink-0 items-center justify-center"
                  style={{
                    filter:
                      'drop-shadow(0 0 5px rgba(243, 210, 122, 0.55)) drop-shadow(0 1px 3px rgba(0, 0, 0, 0.85))',
                  }}
                >
                  <img
                    src={OBSIDIAN_LOGO_IMG}
                    alt=""
                    aria-hidden="true"
                    className="obsidian-logo-crystal h-7 w-7 shrink-0 object-contain"
                  />
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                    className="diamond-twinkle pointer-events-none absolute -top-0.5 right-0 h-2.5 w-2.5"
                    style={{ '--twinkle-delay': '0.4s', '--twinkle-dur': '3.0s' } as React.CSSProperties}
                  >
                    <path
                      d="M12 0.8L14.4 9.6L23.2 12L14.4 14.4L12 23.2L9.6 14.4L0.8 12L9.6 9.6L12 0.8Z"
                      fill="#fef08a"
                    />
                    <circle cx="12" cy="12" r="2.2" fill="#ffffff" />
                  </svg>
                </span>
              )}
              {resolvedTheme === 'minecraft' && (
                <span className="relative inline-flex h-7 w-7 shrink-0 items-center justify-center">
                  <img
                    src={MINECRAFT_LOGO_IMG}
                    alt=""
                    aria-hidden="true"
                    className="minecraft-pixel h-7 w-7 shrink-0 object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.78)]"
                  />
                </span>
              )}
              <span>Momentum</span>
              {METALLIC_EDITION_LABELS[resolvedTheme] ? (
                <span
                  className="font-display self-baseline text-xs font-bold tracking-wide"
                  style={{
                    color:
                      resolvedTheme === 'minecraft' ? 'var(--accent-2)' : 'var(--accent)',
                  }}
                >
                  {METALLIC_EDITION_LABELS[resolvedTheme]}
                </span>
              ) : (
                <span className="font-mono-num self-baseline text-[11px] font-medium text-[var(--muted)] opacity-55">
                  1.10
                </span>
              )}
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
                whileTap={{ scale: 0.88 }}
                aria-label={store.soundEnabled ? 'Mute XP sound effects' : 'Enable XP sound effects'}
                title={store.soundEnabled ? 'XP sounds on' : 'XP sounds muted'}
                onClick={handleToggleSound}
                className={`grid h-10 w-10 place-items-center rounded-xl border border-[var(--border-soft)] bg-[var(--surface)] transition-colors hover:bg-[var(--surface-hover)] ${
                  store.soundEnabled ? 'text-[var(--text)]' : 'text-[var(--muted)] opacity-60'
                }`}
              >
                {store.soundEnabled ? (
                  <Volume2 className="h-4 w-4" />
                ) : (
                  <VolumeX className="h-4 w-4" />
                )}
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
              boostedPillar={boostedPillar}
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
                    activeTheme={resolvedTheme}
                    today={today}
                    todayDateStr={currentKey}
                    nowHour={nowHour}
                    todayBreakdown={todayBreakdown}
                    activeLevel={effectiveLevel}
                    effectiveXp={effectiveXp}
                    weeklyKm={weeklyKm}
                    spendStreak={spendStreak}
                    noSpendWeekends={aggregates.noSpendWeekends}
                    dailySideQuest={{
                      quest: dailySideQuestResult.quest,
                      positionInCycle: dailySideQuestResult.positionInCycle,
                    }}
                    focusSprintsOpen={store.focusSprintsOpen}
                    energyFitnessOpen={store.energyFitnessOpen}
                    onToggleFocusSprints={() =>
                      setStore((p) => ({ ...p, focusSprintsOpen: !p.focusSprintsOpen }))
                    }
                    onToggleEnergyFitness={() =>
                      setStore((p) => ({ ...p, energyFitnessOpen: !p.energyFitnessOpen }))
                    }
                    onLogPushupSet={handleLogPushupSet}
                    onLogMultivitamin={handleLogMultivitamin}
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
                    onOpenHealthModal={(title) => {
                      pushModalHistory('health');
                      setHealthModal({ open: true, title });
                    }}
                    onQuickAddKm={(e) => {
                      updateToday(
                        (d) => {
                          d.km = Number((Number(d.km || 0) + 5).toFixed(1));
                        },
                        '+5.0 km run logged'
                      );
                      triggerHaptic(8);
                      spawnPop('+5 km', 'cyan', e);
                      if (!prefersReducedMotion()) spawnRipple('cyan', e, false);
                    }}
                    onQuickAddBurn={(e) => {
                      const prevBurn = Number(today.calBurn || 0);
                      const nextBurn = prevBurn + 200;
                      const prevCalXp =
                        effectiveLevel >= 15
                          ? Math.min(
                              ACTION_CAPS.CALORIE_MAX_XP,
                              Math.round(
                                Math.min(ACTION_CAPS.CALORIE_CAP_KCAL, prevBurn) *
                                  ACTION_CAPS.CALORIE_RATE
                              )
                            )
                          : 0;
                      const nextCalXp =
                        effectiveLevel >= 15
                          ? Math.min(
                              ACTION_CAPS.CALORIE_MAX_XP,
                              Math.round(
                                Math.min(ACTION_CAPS.CALORIE_CAP_KCAL, nextBurn) *
                                  ACTION_CAPS.CALORIE_RATE
                              )
                            )
                          : 0;
                      const deltaXp = Math.max(0, nextCalXp - prevCalXp);
                      updateToday(
                        (d) => {
                          d.calBurn = Number(d.calBurn || 0) + 200;
                        },
                        effectiveLevel >= 15
                          ? deltaXp > 0
                            ? `+200 active kcal (+${deltaXp} XP toward 40 XP cap)`
                            : '+200 active kcal logged (40 XP daily cap reached)'
                          : '+200 active kcal logged',
                        false
                      );
                      if (deltaXp > 0) {
                        triggerXpReward({
                          xp: deltaXp,
                          label: `+${deltaXp} XP`,
                          pillar: 'fitness',
                          tone: 'emerald',
                          e,
                        });
                      } else {
                        triggerHaptic(8);
                        spawnPop('+200 kcal', 'warm', e);
                        if (!prefersReducedMotion()) spawnRipple('warm', e, false);
                      }
                    }}
                    onUpdateToday={(updater, msg, e) => {
                      const earnedXp = Boolean(msg && msg.includes('XP'));
                      updateToday(updater, msg, false);
                      if (earnedXp && msg) {
                        const match = msg.match(/\+(\d+) XP/);
                        const parsedXp = match ? Number(match[1]) : 10;
                        const isAllFour = msg.includes('All-4');
                        triggerXpReward({
                          xp: isAllFour ? Math.max(25, parsedXp) : parsedXp,
                          label: isAllFour
                            ? `${match ? match[0] : '+25 XP'} All-4!`
                            : match
                              ? match[0]
                              : '+10 XP',
                          pillar: 'mindfulness',
                          tone: 'cyan',
                          e,
                        });
                      }
                    }}
                    onClaimGratitudeLoot={handleClaimGratitudeLoot}
                    onToggleSideQuest={(e) => {
                      const nextDone = !today.sideQuestDone;
                      updateToday(
                        (d) => {
                          d.sideQuestDone = !d.sideQuestDone;
                        },
                        nextDone
                          ? 'Daily Side-Quest completed · +15 XP'
                          : 'Side-quest unchecked',
                        false
                      );
                      if (nextDone) {
                        triggerXpReward({
                          xp: 15,
                          pillar: 'mindfulness',
                          tone: 'cyan',
                          e,
                        });
                      }
                    }}
                    onToggleCustomAction={(e) => {
                      const nextDone = !today.customActionDone;
                      const chosenPillar = store.customAction.pillar;
                      updateToday(
                        (d) => {
                          d.customActionDone = !d.customActionDone;
                        },
                        nextDone
                          ? `${store.customAction.label} · +${ACTION_CAPS.CUSTOM_ACTION_XP} XP`
                          : 'Custom key unchecked',
                        false
                      );
                      if (nextDone) {
                        triggerXpReward({
                          xp: ACTION_CAPS.CUSTOM_ACTION_XP,
                          pillar: chosenPillar,
                          tone: PILLAR_TO_FX_TONE[chosenPillar],
                          e,
                        });
                      }
                    }}
                    onUpdateCustomActionConfig={(cfg: CustomActionConfig) => {
                      setStore((p) => ({
                        ...p,
                        customAction: { ...cfg, xp: ACTION_CAPS.CUSTOM_ACTION_XP },
                      }));
                      showToast('Custom XP key saved');
                    }}
                    onOpenRoadmap={() => navigateTo('roadmap')}
                    onToast={(msg) => showToast(msg)}
                  />
                )}

                {view === 'roadmap' && (
                  <RoadmapView
                    store={store}
                    activeLevel={effectiveLevel}
                    effectiveXp={effectiveXp}
                    aggregates={aggregates}
                    onSwitchView={navigateTo}
                    onOpenWrappedModal={() => {
                      pushModalHistory('wrapped');
                      setWrappedModalOpen(true);
                    }}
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
                    onOpenDayDetail={(k) => {
                      pushModalHistory('detail');
                      setDetailDateKey(k);
                    }}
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
                    onToggleSound={handleToggleSound}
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
                    onOpenResetModal={() => {
                      pushModalHistory('reset');
                      setResetModalOpen(true);
                    }}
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
          className="diamond-glass-bar obsidian-glass-bar minecraft-glass-bar fixed right-0 bottom-0 left-0 z-40 border-t border-[var(--border)] bg-[var(--glass)] backdrop-blur-md lg:hidden"
        >
          {resolvedTheme === 'obsidian' && (
            <div
              aria-hidden="true"
              className="obsidian-gold-rule pointer-events-none absolute top-0 right-0 left-0 h-[1px]"
            />
          )}
          {resolvedTheme === 'minecraft' && (
            <div
              aria-hidden="true"
              className="minecraft-grass-rule pointer-events-none absolute top-0 right-0 left-0 h-[2px]"
            />
          )}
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
          onClose={() => {
            setHealthModal((m) => ({ ...m, open: false }));
            popModalHistoryIfPresent();
          }}
          onSave={({ burn, totalBurn, calIn, km, kg }) => {
            const key = todayKey();
            if (key !== currentKey) {
              setCurrentKey(key);
            }
            const prevBurn = Number(today.calBurn || 0);
            const prevCalXp =
              effectiveLevel >= 15
                ? Math.min(
                    ACTION_CAPS.CALORIE_MAX_XP,
                    Math.round(
                      Math.min(ACTION_CAPS.CALORIE_CAP_KCAL, prevBurn) *
                        ACTION_CAPS.CALORIE_RATE
                    )
                  )
                : 0;
            const nextCalXp =
              effectiveLevel >= 15
                ? Math.min(
                    ACTION_CAPS.CALORIE_MAX_XP,
                    Math.round(
                      Math.min(ACTION_CAPS.CALORIE_CAP_KCAL, burn) *
                        ACTION_CAPS.CALORIE_RATE
                    )
                  )
                : 0;
            const gainedXp = Math.max(0, nextCalXp - prevCalXp);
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
            if (gainedXp > 0) {
              triggerXpReward({
                xp: gainedXp,
                label: `+${gainedXp} XP`,
                pillar: 'fitness',
                tone: 'emerald',
              });
              showToast(`Fitness metrics saved · +${gainedXp} XP`, true);
            } else {
              showToast('Fitness metrics saved', true);
            }
            setHealthModal((m) => ({ ...m, open: false }));
            popModalHistoryIfPresent();
          }}
        />

        <JournalDetailModal
          dateKey={detailDateKey}
          day={detailDay}
          xp={detailXp}
          onClose={() => {
            setDetailDateKey(null);
            popModalHistoryIfPresent();
          }}
        />

        <ResetModal
          open={resetModalOpen}
          onClose={() => {
            setResetModalOpen(false);
            popModalHistoryIfPresent();
          }}
          onConfirm={() => {
            setStore((p) => ({
              ...p,
              days: {},
              simulatorLevel: null,
              lastGarminWeightId: '',
              sideQuestDeck: { queue: [], assignments: {}, cycle: 0 },
            }));
            setUndoStack([]);
            prevRealLevelRef.current = 1;
            setResetModalOpen(false);
            setViewDirection(-1);
            setView('today');
            try {
              const st = window.history.state as MomentumHistoryState | null;
              const modalExtra = st?.momentumApp && st.modal ? 1 : 0;
              const stepsBack = tabDepthRef.current + modalExtra;
              tabDepthRef.current = 0;
              if (stepsBack > 0) {
                ignoringPopRef.current = true;
                window.history.go(-stepsBack);
              } else {
                const homeState: MomentumHistoryState = {
                  momentumApp: true,
                  view: 'today',
                  modal: null,
                  depth: 0,
                };
                window.history.replaceState(homeState, '', '#today');
              }
            } catch {
              // ignore
            }
            showToast('Reset to Level 1');
          }}
        />

        <LevelUpModal
          level={levelUpState.level}
          unlockedItems={levelUpState.items}
          onClose={() => {
            setLevelUpState({ level: null, items: [] });
            popModalHistoryIfPresent();
          }}
        />

        <AnnualWrappedModal
          open={wrappedModalOpen}
          aggregates={aggregates}
          effectiveLevel={effectiveLevel}
          effectiveXp={effectiveXp}
          onClose={() => {
            setWrappedModalOpen(false);
            popModalHistoryIfPresent();
          }}
        />
      </div>
    </MotionConfig>
  );
}
