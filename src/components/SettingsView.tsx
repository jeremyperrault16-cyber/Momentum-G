import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bell,
  ChevronDown,
  Crown,
  Download,
  Eye,
  EyeOff,
  Lock,
  Moon,
  RefreshCw,
  RotateCcw,
  Sliders,
  Sun,
  Trash2,
  Watch,
} from 'lucide-react';
import type {
  GarminSyncDebug,
  MomentumGoals,
  MomentumStore,
  ReminderTimes,
  ThemeMode,
} from '../lib/types';
import { MAX_LEVEL, xpForLevel } from '../lib/xpEngine';
import { usePWAInstall } from '../lib/usePWA';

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
  onSaveGoals: (goals: MomentumGoals) => void;
  onSaveTimes: (times: ReminderTimes) => void;
  onSaveGarminKey: (key: string) => void;
  onSyncGarmin: (overrideKey?: string) => void;
  onOpenResetModal: () => void;
  onToast: (msg: string) => void;
}

const SIM_PRESETS = [1, 2, 3, 6, 14, 15, 22, 26, 33, 42, 45, 50];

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
  const sliderVal = store.simulatorLevel ?? realLevel;

  return (
    <div className="space-y-6">
      {/* 1. LEVEL & XP SIMULATOR (Confirmed Phase 1 Feature) */}
      <section className="space-y-3 border-b border-[var(--border)] pb-6">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-[var(--text)]">
              <Sliders className="h-4 w-4 text-[var(--accent)]" />
              Level & XP Simulator
            </h2>
            <p className="mt-0.5 text-xs text-[var(--muted)]">
              Preview any level (1–50) and test all 32 roadmap unlocks without altering your real logs.
            </p>
          </div>
          {isSimulating && (
            <button
              type="button"
              onClick={() => onSetSimulatorLevel(null)}
              className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-xl bg-amber-500/18 px-3 text-xs font-bold text-[var(--warm)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset to Real
            </button>
          )}
        </div>

        <div className="momentum-surface space-y-3.5 rounded-2xl p-4">
          <div className="flex items-baseline justify-between">
            <span className="text-xs font-semibold text-[var(--text)]">
              {isSimulating ? `Previewing Level ${sliderVal}` : `Real Level ${realLevel}`}
            </span>
            <span className="font-mono-num text-xs text-[var(--accent)]">
              {isSimulating
                ? `${xpForLevel(sliderVal).toLocaleString()} XP simulated`
                : `${realTotalXp.toLocaleString()} real XP`}
            </span>
          </div>

          <input
            type="range"
            min={1}
            max={MAX_LEVEL}
            value={sliderVal}
            onChange={(e) => onSetSimulatorLevel(Number(e.target.value))}
            className="w-full accent-[var(--accent)]"
          />

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => onSetSimulatorLevel(null)}
              className={`min-h-[36px] rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                !isSimulating
                  ? 'bg-[var(--accent-2)] text-[#05111f]'
                  : 'bg-[var(--surface-strong)] text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              Real (Lvl {realLevel})
            </button>
            {SIM_PRESETS.map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => onSetSimulatorLevel(lvl)}
                className={`font-mono-num min-h-[36px] rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                  store.simulatorLevel === lvl
                    ? 'bg-[var(--accent)] text-[#05111f]'
                    : 'bg-[var(--surface-strong)] text-[var(--muted)] hover:text-[var(--text)]'
                }`}
              >
                L{lvl}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 2. APPEARANCE & LEVEL 50 CENTURY CLUB OBSIDIAN THEME */}
      <section className="space-y-3 border-b border-[var(--border)] pb-6">
        <h2 className="text-base font-bold text-[var(--text)]">Appearance & Theme</h2>
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => onSetTheme('dark')}
            className={`flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-2xl border text-xs font-semibold transition-colors ${
              store.theme === 'dark'
                ? 'border-[var(--accent)] bg-[var(--surface-strong)] text-[var(--text)]'
                : 'border-[var(--border-soft)] bg-[var(--surface)] text-[var(--muted)]'
            }`}
          >
            <Moon className="h-4 w-4" />
            Dark
          </button>

          <button
            type="button"
            onClick={() => onSetTheme('light')}
            className={`flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-2xl border text-xs font-semibold transition-colors ${
              store.theme === 'light'
                ? 'border-[var(--accent)] bg-[var(--surface-strong)] text-[var(--text)]'
                : 'border-[var(--border-soft)] bg-[var(--surface)] text-[var(--muted)]'
            }`}
          >
            <Sun className="h-4 w-4" />
            Light
          </button>

          <button
            type="button"
            disabled={activeLevel < 50}
            onClick={() => onSetTheme('obsidian')}
            className={`flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-2xl border text-xs font-semibold transition-colors disabled:opacity-45 ${
              store.theme === 'obsidian'
                ? 'border-[var(--warm)] bg-amber-500/15 text-[var(--warm)]'
                : 'border-[var(--border-soft)] bg-[var(--surface)] text-[var(--muted)]'
            }`}
          >
            {activeLevel >= 50 ? <Crown className="h-4 w-4 text-[var(--warm)]" /> : <Lock className="h-4 w-4" />}
            {activeLevel >= 50 ? 'Obsidian' : 'Lvl 50'}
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
        <h2 className="flex items-center gap-2 text-base font-bold text-[var(--text)]">
          <Watch className="h-4 w-4 text-[var(--accent-2)]" />
          Garmin Connect Sync
        </h2>
        <p className="text-xs text-[var(--muted)]">
          Manual sync only — tap Sync Garmin Now (or Garmin Sync on Today) to pull Active Calories,
          Calories In, Running km, and your latest weight.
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
