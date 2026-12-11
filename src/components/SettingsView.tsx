import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bell,
  ChevronDown,
  Crown,
  Download,
  Eye,
  EyeOff,
  Gem,
  Lock,
  Moon,
  RefreshCw,
  RotateCcw,
  Sliders,
  Sun,
  Trash2,
  Volume2,
  VolumeX,
  Watch,
} from 'lucide-react';
import {
  THEME_UNLOCK_LEVELS,
  type GarminSyncDebug,
  type MomentumGoals,
  type MomentumStore,
  type ReminderTimes,
  type ThemeMode,
} from '../lib/types';
import { MAX_LEVEL, xpForLevel } from '../lib/xpEngine';
import { ROADMAP_MILESTONES } from '../lib/roadmapData';
import { usePWAInstall } from '../lib/usePWA';
import diamondGemImg from '../assets/images/diamond_gem_icon_1796783672447.jpg';

interface SettingsViewProps {
  store: MomentumStore;
  activeLevel: number;
  realLevel: number;
  realTotalXp: number;
  garminSyncing: boolean;
  garminStatus: { msg: string; error: boolean } | null;
  garminDebug: GarminSyncDebug | null;
  onSetSimulatorLevel: (lvl: number | null) => void;
  onSetTheme: (theme: ThemeMode) => void;
  onToggleSound: () => void;
  onSaveGoals: (goals: MomentumGoals) => void;
  onSaveTimes: (times: ReminderTimes) => void;
  onSaveGarminKey: (key: string) => void;
  onSyncGarmin: (overrideKey?: string) => void;
  onOpenResetModal: () => void;
  onToast: (msg: string) => void;
}

const SIM_PRESETS = [1, 3, 8, 11, 14, 15, 17, 21, 31, 33, 41, 45, 50];
const SIMULATOR_PASSWORD = 'momentum2026';
const MINECRAFT_GRASS_LOGO = '/assets/aistudio/Grass_Block_for_logo_ea80101a.webp';

interface ThemeOptionMeta {
  id: ThemeMode;
  label: string;
  subtitle: string;
  swatch: string;
  borderGlow: string;
  icon: 'moon' | 'sun' | 'metal' | 'minecraft' | 'diamond' | 'crown';
}

const THEME_OPTIONS: ThemeOptionMeta[] = [
  {
    id: 'dark',
    label: 'Dark',
    subtitle: 'Lvl 1',
    swatch: 'linear-gradient(135deg, #0f172a 0%, #38bdf8 55%, #34d399 100%)',
    borderGlow: 'rgba(56, 189, 248, 0.48)',
    icon: 'moon',
  },
  {
    id: 'light',
    label: 'Light',
    subtitle: 'Lvl 1',
    swatch: 'linear-gradient(135deg, #f8fafc 0%, #e0f2fe 55%, #0284c7 100%)',
    borderGlow: 'rgba(2, 132, 199, 0.45)',
    icon: 'sun',
  },
  {
    id: 'bronze',
    label: 'Bronze',
    subtitle: 'Lvl 11',
    swatch: 'linear-gradient(135deg, #4b2310 0%, #d97a3e 42%, #ffdfbe 68%, #9c4a1a 100%)',
    borderGlow: 'rgba(246, 178, 126, 0.65)',
    icon: 'metal',
  },
  {
    id: 'minecraft',
    label: 'Minecraft',
    subtitle: 'Lvl 17',
    swatch: 'linear-gradient(180deg, #5ea832 0%, #4b8a27 42%, #7a5230 48%, #4e351f 100%)',
    borderGlow: 'rgba(128, 255, 32, 0.65)',
    icon: 'minecraft',
  },
  {
    id: 'silver',
    label: 'Silver',
    subtitle: 'Lvl 21',
    swatch: 'linear-gradient(135deg, #283244 0%, #cbd5e1 44%, #ffffff 68%, #64748b 100%)',
    borderGlow: 'rgba(241, 245, 249, 0.65)',
    icon: 'metal',
  },
  {
    id: 'gold',
    label: 'Gold',
    subtitle: 'Lvl 31',
    swatch: 'linear-gradient(135deg, #9a6b08 0%, #facc15 42%, #fffbeb 68%, #ca8a04 100%)',
    borderGlow: 'rgba(254, 240, 138, 0.72)',
    icon: 'metal',
  },
  {
    id: 'diamond',
    label: 'Diamond',
    subtitle: 'Lvl 41',
    swatch: 'linear-gradient(135deg, #ffffff 0%, #bae6fd 44%, #e0e7ff 74%, #38bdf8 100%)',
    borderGlow: 'rgba(56, 189, 248, 0.65)',
    icon: 'diamond',
  },
  {
    id: 'obsidian',
    label: 'Obsidian',
    subtitle: 'Lvl 50',
    swatch: 'linear-gradient(135deg, #040406 0%, #1b1b22 52%, #3a3428 82%, #d4a63a 100%)',
    borderGlow: 'rgba(229, 184, 75, 0.55)',
    icon: 'crown',
  },
];

interface GoalsTextDraft {
  cad: string;
  kg: string;
  burn: string;
  in: string;
  km: string;
  savingsGoalCad: string;
  savingsGoalLabel: string;
}

function goalsToTextDraft(g: MomentumGoals): GoalsTextDraft {
  return {
    cad: String(g.cad),
    kg: String(g.kg),
    burn: String(g.burn),
    in: String(g.in),
    km: String(g.km),
    savingsGoalCad: String(g.savingsGoalCad),
    savingsGoalLabel: g.savingsGoalLabel,
  };
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  store,
  activeLevel,
  realLevel,
  realTotalXp,
  garminSyncing,
  garminStatus,
  garminDebug,
  onSetSimulatorLevel,
  onSetTheme,
  onToggleSound,
  onSaveGoals,
  onSaveTimes,
  onSaveGarminKey,
  onSyncGarmin,
  onOpenResetModal,
  onToast,
}) => {
  const [goalsDraft, setGoalsDraft] = useState<GoalsTextDraft>(() =>
    goalsToTextDraft(store.goals)
  );
  const [timesDraft, setTimesDraft] = useState<ReminderTimes>(store.times);
  const [garminKeyDraft, setGarminKeyDraft] = useState(store.garminKey);
  const [showGarminKey, setShowGarminKey] = useState(false);
  const [showGarminDetails, setShowGarminDetails] = useState(false);
  const [notifStatus, setNotifStatus] = useState(
    'Alerts run while installed as a PWA on mobile or desktop.'
  );
  const [showIOSInstall, setShowIOSInstall] = useState(false);
  const [pendingSimLevel, setPendingSimLevel] = useState<number | null>(null);
  const [simPassword, setSimPassword] = useState('');
  const [simPasswordError, setSimPasswordError] = useState<string | null>(null);

  useEffect(() => {
    setGoalsDraft(goalsToTextDraft(store.goals));
  }, [store.goals]);

  useEffect(() => {
    setGarminKeyDraft(store.garminKey);
  }, [store.garminKey]);

  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const handleSaveGoalsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsePos = (raw: string, fallback: number, min: number) => {
      const n = Number(raw);
      return Number.isFinite(n) && n >= min ? n : fallback;
    };
    const nextGoals: MomentumGoals = {
      cad: Math.round(parsePos(goalsDraft.cad, store.goals.cad, 1)),
      kg: Number(parsePos(goalsDraft.kg, store.goals.kg, 1).toFixed(1)),
      burn: Math.round(parsePos(goalsDraft.burn, store.goals.burn, 1)),
      in: Math.round(parsePos(goalsDraft.in, store.goals.in, 1)),
      km: Number(parsePos(goalsDraft.km, store.goals.km, 1).toFixed(1)),
      savingsGoalCad: Math.round(
        parsePos(goalsDraft.savingsGoalCad, store.goals.savingsGoalCad, 1)
      ),
      savingsGoalLabel: goalsDraft.savingsGoalLabel.trim() || 'Savings Goal',
    };
    setGoalsDraft(goalsToTextDraft(nextGoals));
    onSaveGoals(nextGoals);
  };

  const handleEnableNotifications = async () => {
    onSaveTimes(timesDraft);
    if (!('Notification' in window)) {
      setNotifStatus('Browser notifications are unsupported in this environment.');
      return;
    }
    const perm = await Notification.requestPermission();
    setNotifStatus(
      perm === 'granted' ? 'Alerts enabled for Momentum.' : 'Notification permission denied.'
    );
  };

  const handleTestNotification = () => {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('Momentum', { body: 'Keep stacking daily discipline XP!' });
    } else {
      onToast('Test alert: keep stacking daily XP!');
    }
  };

  const isSimulating = store.simulatorLevel !== null;
  const activeSimSliderVal = pendingSimLevel ?? store.simulatorLevel ?? realLevel;

  const handleStageSimLevel = (targetLvl: number) => {
    setPendingSimLevel(targetLvl);
    setSimPassword('');
    setSimPasswordError(null);
  };

  const handleResetToReal = () => {
    setPendingSimLevel(null);
    setSimPassword('');
    setSimPasswordError(null);
    onSetSimulatorLevel(null);
  };

  const handleConfirmSimPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (pendingSimLevel === null) return;
    if (simPassword.trim() !== SIMULATOR_PASSWORD) {
      setSimPasswordError('Incorrect password. Try again.');
      return;
    }
    const target = pendingSimLevel;
    setPendingSimLevel(null);
    setSimPassword('');
    setSimPasswordError(null);
    onSetSimulatorLevel(target);
  };

  return (
    <div className="space-y-6">
      {/* 1. LEVEL & XP SIMULATOR (Password Protected per Adjustment · Reset Always Unlocked) */}
      <section className="space-y-3 border-b border-[var(--border)] pb-6">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-[var(--text)]">
              <Sliders className="h-4 w-4 text-[var(--accent)]" />
              Level & XP Simulator
            </h2>
            <p className="mt-0.5 text-xs text-[var(--muted)]">
              Preview any level (1–50) and test all {ROADMAP_MILESTONES.length} roadmap unlocks · Password required per adjustment.
            </p>
          </div>
          {isSimulating && (
            <button
              type="button"
              onClick={handleResetToReal}
              className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-xl bg-amber-500/18 px-3 text-xs font-bold text-[var(--warm)] transition-colors hover:bg-amber-500/28 active:scale-95"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset to Real
            </button>
          )}
        </div>

        <div className="momentum-surface space-y-3.5 rounded-2xl p-4">
          <div className="flex items-baseline justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text)]">
              <Lock className="h-3.5 w-3.5 text-[var(--muted)]" />
              {pendingSimLevel !== null
                ? `Selected Level ${pendingSimLevel} (confirm below)`
                : isSimulating
                  ? `Previewing Level ${store.simulatorLevel}`
                  : `Real Level ${realLevel}`}
            </span>
            <span className="font-mono-num text-xs text-[var(--accent)]">
              {pendingSimLevel !== null
                ? `${xpForLevel(pendingSimLevel).toLocaleString()} XP target`
                : isSimulating
                  ? `${xpForLevel(store.simulatorLevel as number).toLocaleString()} XP simulated`
                  : `${realTotalXp.toLocaleString()} real XP`}
            </span>
          </div>

          <input
            type="range"
            min={1}
            max={MAX_LEVEL}
            value={activeSimSliderVal}
            onChange={(e) => handleStageSimLevel(Number(e.target.value))}
            className="w-full accent-[var(--accent)]"
          />

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={handleResetToReal}
              className={`min-h-[36px] rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                !isSimulating && pendingSimLevel === null
                  ? 'bg-[var(--accent-2)] text-[#05111f]'
                  : 'bg-[var(--surface-strong)] text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              Real (Lvl {realLevel})
            </button>
            {SIM_PRESETS.map((lvl) => {
              const isSelected =
                pendingSimLevel !== null ? pendingSimLevel === lvl : store.simulatorLevel === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => handleStageSimLevel(lvl)}
                  className={`font-mono-num min-h-[36px] rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                    isSelected
                      ? 'bg-[var(--accent)] text-[#05111f]'
                      : 'bg-[var(--surface-strong)] text-[var(--muted)] hover:text-[var(--text)]'
                  }`}
                >
                  L{lvl}
                </button>
              );
            })}
          </div>

          <AnimatePresence initial={false}>
            {pendingSimLevel !== null && (
              <motion.form
                key="sim-password-gate"
                onSubmit={handleConfirmSimPassword}
                initial={{ opacity: 0, height: 0, y: -4 }}
                animate={{ opacity: 1, height: 'auto', y: 0 }}
                exit={{ opacity: 0, height: 0, y: -4 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="overflow-hidden"
              >
                <div className="space-y-2.5 rounded-xl border border-[var(--border-soft)] bg-[var(--surface)] p-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[var(--text)]">
                      Enter password to preview Level {pendingSimLevel}
                    </span>
                    <span className="font-mono-num text-[11px] text-[var(--muted)]">
                      {xpForLevel(pendingSimLevel).toLocaleString()} XP
                    </span>
                  </div>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      type="password"
                      autoComplete="off"
                      value={simPassword}
                      onChange={(e) => {
                        setSimPassword(e.target.value);
                        if (simPasswordError) setSimPasswordError(null);
                      }}
                      placeholder="Simulator password"
                      className="momentum-input flex-1 !py-2 !text-xs"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        className="min-h-[40px] flex-1 whitespace-nowrap rounded-xl bg-[var(--accent)] px-4 text-xs font-bold text-[#05111f] transition-transform active:scale-95 sm:flex-none"
                      >
                        Unlock & Apply
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPendingSimLevel(null);
                          setSimPassword('');
                          setSimPasswordError(null);
                        }}
                        className="min-h-[40px] whitespace-nowrap rounded-xl bg-[var(--surface-strong)] px-3 text-xs font-semibold text-[var(--muted)] hover:text-[var(--text)]"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                  {simPasswordError && (
                    <p className="text-xs font-medium text-[var(--rose)]">{simPasswordError}</p>
                  )}
                </div>
              </motion.form>
            )}
          </AnimatePresence>
        </div>
      </section>

      {/* 2. APPEARANCE & UNLOCKABLE METALLIC THEMES */}
      <section className="space-y-3 border-b border-[var(--border)] pb-6">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-base font-bold text-[var(--text)]">Appearance & Themes</h2>
          <span className="font-mono-num text-[11px] text-[var(--muted)]">
            Lvl 11 · 17 · 21 · 31 · 41 · 50
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {THEME_OPTIONS.map((opt) => {
            const reqLevel = THEME_UNLOCK_LEVELS[opt.id];
            const unlocked = activeLevel >= reqLevel;
            const selected = store.theme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                disabled={!unlocked}
                onClick={() => onSetTheme(opt.id)}
                className={`group flex min-h-[62px] items-center gap-3 rounded-2xl border px-3 py-2.5 text-left transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 ${
                  selected
                    ? 'bg-[var(--surface-strong)] text-[var(--text)] shadow-sm'
                    : 'border-[var(--border-soft)] bg-[var(--surface)] text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)]'
                }`}
                style={
                  selected
                    ? {
                        borderColor: opt.borderGlow,
                        boxShadow: `0 0 0 1px ${opt.borderGlow}, 0 8px 22px -12px ${opt.borderGlow}`,
                      }
                    : undefined
                }
              >
                <span
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/15 shadow-inner"
                  style={{ background: opt.swatch }}
                >
                  {!unlocked ? (
                    <Lock className="h-3.5 w-3.5 text-white drop-shadow" />
                  ) : opt.icon === 'moon' ? (
                    <Moon className="h-4 w-4 text-white drop-shadow" />
                  ) : opt.icon === 'sun' ? (
                    <Sun className="h-4 w-4 text-sky-900" />
                  ) : opt.icon === 'minecraft' ? (
                    <img
                      src={MINECRAFT_GRASS_LOGO}
                      alt=""
                      aria-hidden="true"
                      className="minecraft-pixel h-6 w-6 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.55)]"
                    />
                  ) : opt.icon === 'diamond' ? (
                    selected ? (
                      <img
                        src={diamondGemImg}
                        alt=""
                        aria-hidden="true"
                        className="h-6 w-6 object-contain mix-blend-multiply drop-shadow-[0_1px_4px_rgba(14,165,233,0.45)]"
                      />
                    ) : (
                      <Gem className="h-4 w-4 text-sky-900 drop-shadow-sm" />
                    )
                  ) : opt.icon === 'crown' ? (
                    <Crown className="h-4 w-4 text-amber-300 drop-shadow" />
                  ) : (
                    <span className="h-2.5 w-2.5 rounded-full bg-white/85 shadow" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-bold text-[var(--text)]">
                    {opt.label}
                  </div>
                  <div className="font-mono-num text-[10.5px] text-[var(--muted)]">
                    {unlocked ? (selected ? 'Active' : opt.subtitle) : `Unlock ${opt.subtitle}`}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Synthesized XP Sound Effects Toggle */}
        <div className="momentum-surface flex items-center justify-between gap-3 rounded-2xl px-4 py-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[var(--surface-strong)] text-[var(--accent)]">
              {store.soundEnabled ? (
                <Volume2 className="h-4 w-4" />
              ) : (
                <VolumeX className="h-4 w-4 text-[var(--muted)]" />
              )}
            </span>
            <div className="min-w-0">
              <div className="text-xs font-bold text-[var(--text)]">XP Sound Effects</div>
              <div className="text-[11px] text-[var(--muted)]">
                Synthesized chimes & combo tones on XP clicks
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleSound}
            className={`min-h-[38px] shrink-0 rounded-xl px-3.5 text-xs font-bold transition-colors active:scale-95 ${
              store.soundEnabled
                ? 'bg-[var(--accent-2)] text-[#05111f]'
                : 'bg-[var(--surface-strong)] text-[var(--muted)]'
            }`}
          >
            {store.soundEnabled ? 'Sound On' : 'Muted'}
          </button>
        </div>
      </section>

      {/* 3. IN-APP PWA INSTALL */}
      {!isInstalled && (isInstallable || isIOS) && (
        <section className="space-y-3 border-b border-[var(--border)] pb-6">
          <h2 className="flex items-center gap-2 text-base font-bold text-[var(--text)]">
            <Download className="h-4 w-4 text-[var(--accent-2)]" />
            Install Momentum App
          </h2>
          <div className="momentum-surface rounded-2xl p-4">
            <p className="text-xs text-[var(--muted)]">
              Add Momentum to your home screen for offline tracking and full-screen standalone launch.
            </p>
            {isInstallable ? (
              <button
                type="button"
                onClick={install}
                className="mt-3 min-h-[44px] w-full rounded-xl bg-gradient-to-r from-[var(--accent)] to-[var(--accent-2)] text-xs font-bold text-[#05111f]"
              >
                Install Momentum
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setShowIOSInstall((s) => !s)}
                  className="mt-3 min-h-[44px] w-full rounded-xl bg-[var(--surface-strong)] text-xs font-bold text-[var(--text)]"
                >
                  {showIOSInstall ? 'Hide iOS Instructions' : 'Install on iPhone / iPad'}
                </button>
                {showIOSInstall && (
                  <p className="mt-2.5 text-xs leading-relaxed text-[var(--muted)]">
                    1. Tap the <strong>Share</strong> icon in Safari. <br />
                    2. Scroll down and tap <strong>Add to Home Screen</strong>.
                  </p>
                )}
              </>
            )}
          </div>
        </section>
      )}

      {/* 4. METRIC, CAD & SAVINGS GOALS */}
      <form onSubmit={handleSaveGoalsSubmit} className="space-y-3 border-b border-[var(--border)] pb-6">
        <h2 className="text-base font-bold text-[var(--text)]">Metric & CAD Goals</h2>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--muted)]">
              Daily Budget (CAD)
            </label>
            <input
              type="number"
              inputMode="decimal"
              min="1"
              value={goalsDraft.cad}
              onChange={(e) =>
                setGoalsDraft((g) => ({ ...g, cad: e.target.value }))
              }
              className="momentum-input"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--muted)]">
              Body Weight (kg)
            </label>
            <input
              type="number"
              inputMode="decimal"
              step="0.1"
              min="1"
              value={goalsDraft.kg}
              onChange={(e) =>
                setGoalsDraft((g) => ({ ...g, kg: e.target.value }))
              }
              className="momentum-input"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--muted)]">
              Active Burn Goal (kcal)
            </label>
            <input
              type="number"
              inputMode="numeric"
              min="1"
              value={goalsDraft.burn}
              onChange={(e) =>
                setGoalsDraft((g) => ({ ...g, burn: e.target.value }))
              }
              className="momentum-input"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--muted)]">
              Intake Goal (kcal)
            </label>
            <input
              type="number"
              inputMode="numeric"
              min="1"
              value={goalsDraft.in}
              onChange={(e) =>
                setGoalsDraft((g) => ({ ...g, in: e.target.value }))
              }
              className="momentum-input"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--muted)]">
              Weekly Run Goal (km)
            </label>
            <input
              type="number"
              inputMode="decimal"
              step="0.1"
              min="1"
              value={goalsDraft.km}
              onChange={(e) =>
                setGoalsDraft((g) => ({ ...g, km: e.target.value }))
              }
              className="momentum-input"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--muted)]">
              Savings Goal (CAD)
            </label>
            <input
              type="number"
              inputMode="numeric"
              min="1"
              value={goalsDraft.savingsGoalCad}
              onChange={(e) =>
                setGoalsDraft((g) => ({ ...g, savingsGoalCad: e.target.value }))
              }
              className="momentum-input"
            />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--muted)]">
            Lifetime Savings Goal Label (Lvl 40)
          </label>
          <input
            type="text"
            value={goalsDraft.savingsGoalLabel}
            onChange={(e) =>
              setGoalsDraft((g) => ({ ...g, savingsGoalLabel: e.target.value }))
            }
            placeholder="e.g. Banff Ski Trip"
            className="momentum-input"
          />
        </div>
        <button
          type="submit"
          className="min-h-[46px] w-full rounded-xl bg-gradient-to-r from-[var(--accent)] to-[var(--accent-2)] text-sm font-bold text-[#05111f] active:scale-[0.98]"
        >
          Save Goals
        </button>
      </form>

      {/* 5. REMINDERS */}
      <section className="space-y-3 border-b border-[var(--border)] pb-6">
        <h2 className="flex items-center gap-2 text-base font-bold text-[var(--text)]">
          <Bell className="h-4 w-4 text-[var(--accent)]" />
          Reminders
        </h2>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="mb-1 block text-xs text-[var(--muted)]">Morning</label>
            <input
              type="time"
              value={timesDraft.morning}
              onChange={(e) => setTimesDraft((t) => ({ ...t, morning: e.target.value }))}
              className="momentum-input !px-2.5"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[var(--muted)]">Noon</label>
            <input
              type="time"
              value={timesDraft.noon}
              onChange={(e) => setTimesDraft((t) => ({ ...t, noon: e.target.value }))}
              className="momentum-input !px-2.5"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[var(--muted)]">Night</label>
            <input
              type="time"
              value={timesDraft.night}
              onChange={(e) => setTimesDraft((t) => ({ ...t, night: e.target.value }))}
              className="momentum-input !px-2.5"
            />
          </div>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleEnableNotifications}
            className="min-h-[44px] flex-1 rounded-xl bg-[var(--surface-strong)] text-xs font-bold text-[var(--text)]"
          >
            Enable Alerts
          </button>
          <button
            type="button"
            onClick={handleTestNotification}
            className="min-h-[44px] rounded-xl bg-[var(--surface)] border border-[var(--border-soft)] px-4 text-xs font-semibold text-[var(--muted)] hover:text-[var(--text)]"
          >
            Test Alert
          </button>
        </div>
        <p className="text-xs text-[var(--muted)]">{notifStatus}</p>
      </section>

      {/* 6. GARMIN CONNECT SYNC */}
      <section className="space-y-3 border-b border-[var(--border)] pb-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-bold text-[var(--text)]">
            <Watch className="h-4 w-4 text-[var(--accent-2)]" />
            Garmin Connect Sync
          </h2>
          {store.lastGarminSyncAt > 0 && (
            <span className="font-mono-num text-[11px] text-[var(--muted)]">
              Last sync:{' '}
              {new Date(store.lastGarminSyncAt).toLocaleTimeString([], {
                hour: 'numeric',
                minute: '2-digit',
              })}
            </span>
          )}
        </div>
        <p className="text-xs text-[var(--muted)]">
          Auto-syncs every 2 hours when open plus a final 23:59 daily sync to capture Active
          Calories, Total Calories Spent, Calories In, Running km, and weight. Tap Sync Garmin Now
          anytime for an immediate refresh.
        </p>
        <div className="relative">
          <input
            type={showGarminKey ? 'text' : 'password'}
            value={garminKeyDraft}
            onChange={(e) => setGarminKeyDraft(e.target.value)}
            placeholder="Paste raw Garmin Personal API Key"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            className="momentum-input font-mono-num !pr-11"
          />
          <button
            type="button"
            aria-label={showGarminKey ? 'Hide Garmin key' : 'Show Garmin key'}
            onClick={() => setShowGarminKey((s) => !s)}
            className="absolute top-1/2 right-2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-[var(--muted)] hover:text-[var(--text)]"
          >
            {showGarminKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onSaveGarminKey(garminKeyDraft.trim())}
            className="min-h-[44px] flex-1 rounded-xl bg-[var(--surface)] border border-[var(--border-soft)] text-xs font-bold text-[var(--text)]"
          >
            Save Key
          </button>
          <button
            type="button"
            disabled={garminSyncing}
            onClick={() => onSyncGarmin(garminKeyDraft.trim())}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)]/20 text-xs font-bold text-[var(--accent)]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${garminSyncing ? 'animate-spin' : ''}`} />
            Sync Garmin Now
          </button>
        </div>
        {garminStatus && (
          <p
            className="text-xs font-medium"
            style={{ color: garminStatus.error ? 'var(--rose)' : 'var(--accent-2)' }}
          >
            {garminStatus.msg}
          </p>
        )}

        {/* Collapsible Garmin Sync Details (zero secrets exposed) */}
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setShowGarminDetails((s) => !s)}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[var(--surface)] border border-[var(--border-soft)] px-3 text-xs font-semibold text-[var(--muted)] hover:text-[var(--text)]"
          >
            <span>Sync Details</span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${showGarminDetails ? 'rotate-180' : ''}`}
            />
          </button>

          <AnimatePresence initial={false}>
            {showGarminDetails && (
              <motion.div
                key="garmin-sync-details"
                initial={{ opacity: 0, height: 0, y: -4 }}
                animate={{ opacity: 1, height: 'auto', y: 0 }}
                exit={{ opacity: 0, height: 0, y: -4 }}
                transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                className="overflow-hidden"
              >
                <div className="momentum-surface font-mono-num mt-2.5 space-y-2 rounded-2xl p-3.5 text-[11px] text-[var(--muted)]">
                  {garminDebug ? (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-soft)] pb-2 text-[var(--text)]">
                        <span>Date: {garminDebug.date}</span>
                        <span>Synced: {garminDebug.syncedAt}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                        <div>
                          Active kcal:{' '}
                          <span className="text-[var(--text)]">
                            {garminDebug.activeKilocalories ?? '—'}
                          </span>
                        </div>
                        <div>
                          Activity kcal:{' '}
                          <span className="text-[var(--text)]">
                            {garminDebug.activityCaloriesToday ?? '—'}
                          </span>
                        </div>
                        <div>
                          Total / BMR:{' '}
                          <span className="text-[var(--text)]">
                            {garminDebug.totalKilocalories ?? '—'} /{' '}
                            {garminDebug.bmrKilocalories ?? '—'}
                          </span>
                        </div>
                        <div>
                          Food kcal:{' '}
                          <span className="text-[var(--text)]">
                            {garminDebug.foodCalories ?? '—'}
                          </span>
                        </div>
                        <div>
                          Weight:{' '}
                          <span className="text-[var(--text)]">
                            {garminDebug.latestWeightKg != null
                              ? `${garminDebug.latestWeightKg} kg`
                              : '—'}
                          </span>
                        </div>
                        <div>
                          Weight Date:{' '}
                          <span className="text-[var(--text)]">
                            {garminDebug.latestWeightDate ?? '—'} ({garminDebug.weightEntriesFound})
                          </span>
                        </div>
                        <div>
                          Run km today:{' '}
                          <span className="text-[var(--text)]">
                            {garminDebug.runKmToday ?? 0} km
                          </span>
                        </div>
                        <div>
                          7d Runs found:{' '}
                          <span className="text-[var(--text)]">
                            {garminDebug.runActivitiesCount}
                          </span>
                        </div>
                      </div>
                      <div className="border-t border-[var(--border-soft)] pt-2 leading-relaxed">
                        <div>
                          Cal source:{' '}
                          <span className="text-[var(--text)]">{garminDebug.activeCalSource}</span>
                        </div>
                        <div>
                          Weight source:{' '}
                          <span className="text-[var(--text)]">{garminDebug.weightSource}</span>
                        </div>
                        <div>
                          HTTP codes: sum={garminDebug.statusCodes.summary ?? '—'}
                          {garminDebug.statusCodes.legacySummary != null
                            ? `, leg=${garminDebug.statusCodes.legacySummary}`
                            : ''}
                          , wt={garminDebug.statusCodes.weight ?? '—'}, food=
                          {garminDebug.statusCodes.nutrition ?? '—'}, act=
                          {garminDebug.statusCodes.activities ?? '—'}, well=
                          {garminDebug.statusCodes.wellnessActivities ?? '—'}
                        </div>
                        {garminDebug.summaryKeys.length > 0 && (
                          <div className="mt-1 break-all opacity-80">
                            Keys: {garminDebug.summaryKeys.join(', ')}
                          </div>
                        )}
                      </div>
                    </>
                  ) : (
                    <p>Tap Sync Garmin Now to inspect live Garmin endpoint values here.</p>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      {/* 7. RESET DATA */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-base font-bold text-[var(--rose)]">
          <Trash2 className="h-4 w-4" />
          Reset Data
        </h2>
        <p className="text-xs text-[var(--muted)]">
          Wipes all saved XP, streaks, spending logs, and journal entries back to Level 1.
        </p>
        <button
          type="button"
          onClick={onOpenResetModal}
          className="min-h-[46px] w-full rounded-xl border border-rose-400/30 bg-rose-500/12 text-sm font-bold text-[var(--rose)]"
        >
          Reset All Progress...
        </button>
      </section>
    </div>
  );
};
