import React, { useEffect, useRef, useState } from 'react';
import { Bell, CheckCircle2, Lock, Pause, Play, RotateCcw, Swords } from 'lucide-react';
import { playBellChime, triggerHaptic } from '../lib/storage';
import { ACTION_CAPS, xpForLevel } from '../lib/xpEngine';

interface FocusTimersProps {
  activeLevel: number;
  totalXp: number;
  focusBlocksToday: number;
  bossBattleDone: boolean;
  bossTaskName: string;
  onCompleteFocusSprint: () => void;
  onUpdateBossTask: (name: string) => void;
  onDefeatBossBattle: () => void;
}

const FOCUS_DURATION_SEC = 15 * 60;
const BOSS_DURATION_SEC = 45 * 60;

function formatClock(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const FocusTimers: React.FC<FocusTimersProps> = ({
  activeLevel,
  totalXp,
  focusBlocksToday,
  bossBattleDone,
  bossTaskName,
  onCompleteFocusSprint,
  onUpdateBossTask,
  onDefeatBossBattle,
}) => {
  // Level 2: 15m Focus Timer
  const [focusRemaining, setFocusRemaining] = useState(FOCUS_DURATION_SEC);
  const [focusRunning, setFocusRunning] = useState(false);
  const focusEndAt = useRef<number | null>(null);

  // Level 14: 45m Boss Battle Timer
  const [bossRemaining, setBossRemaining] = useState(BOSS_DURATION_SEC);
  const [bossRunning, setBossRunning] = useState(false);
  const bossEndAt = useRef<number | null>(null);

  useEffect(() => {
    if (!focusRunning) return;
    focusEndAt.current = Date.now() + focusRemaining * 1000;
    const id = window.setInterval(() => {
      if (!focusEndAt.current) return;
      const left = Math.max(0, Math.ceil((focusEndAt.current - Date.now()) / 1000));
      setFocusRemaining(left);
      if (left <= 0) {
        setFocusRunning(false);
        focusEndAt.current = null;
        playBellChime(false);
        triggerHaptic([20, 40, 20]);
        onCompleteFocusSprint();
        setFocusRemaining(FOCUS_DURATION_SEC);
      }
    }, 500);
    return () => window.clearInterval(id);
  }, [focusRunning]);

  useEffect(() => {
    if (!bossRunning) return;
    bossEndAt.current = Date.now() + bossRemaining * 1000;
    const id = window.setInterval(() => {
      if (!bossEndAt.current) return;
      const left = Math.max(0, Math.ceil((bossEndAt.current - Date.now()) / 1000));
      setBossRemaining(left);
      if (left <= 0) {
        setBossRunning(false);
        bossEndAt.current = null;
        playBellChime(true);
        triggerHaptic([30, 50, 30]);
        onDefeatBossBattle();
        setBossRemaining(BOSS_DURATION_SEC);
      }
    }, 500);
    return () => window.clearInterval(id);
  }, [bossRunning]);

  const focusUnlocked = activeLevel >= 2;
  const bossUnlocked = activeLevel >= 14;
  const focusPct = Math.round(
    ((FOCUS_DURATION_SEC - focusRemaining) / FOCUS_DURATION_SEC) * 100
  );
  const bossPct = Math.round(
    ((BOSS_DURATION_SEC - bossRemaining) / BOSS_DURATION_SEC) * 100
  );

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {/* Level 2: Daily Focus Timer & Bell */}
      <div className="momentum-surface rounded-2xl p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 text-sm font-bold text-[var(--text)]">
              <Bell className="h-4 w-4 text-[var(--purple)]" />
              Focus Timer & Bell
            </div>
            <div className="mt-0.5 text-xs text-[var(--muted)]">
              Lvl 2 · 15m sprint · {focusBlocksToday}/{ACTION_CAPS.FOCUS_BLOCKS} today
            </div>
          </div>
          {!focusUnlocked && <Lock className="h-4 w-4 shrink-0 text-[var(--muted)]" />}
        </div>

        {focusUnlocked ? (
          <div className="mt-3.5 space-y-3">
            <div className="flex items-baseline justify-between">
              <span className="font-mono-num text-3xl font-bold tracking-tight text-[var(--text)]">
                {formatClock(focusRemaining)}
              </span>
              <span className="font-mono-num text-xs text-[var(--muted)]">
                {focusBlocksToday >= ACTION_CAPS.FOCUS_BLOCKS
                  ? `${ACTION_CAPS.FOCUS_BLOCKS * ACTION_CAPS.FOCUS_XP}/${ACTION_CAPS.FOCUS_BLOCKS * ACTION_CAPS.FOCUS_XP} XP cap reached`
                  : '+10 XP on bell'}
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-[var(--track)]">
              <div
                className="h-full rounded-full bg-[var(--purple)] transition-[width] duration-300"
                style={{ width: `${focusPct}%` }}
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(8);
                  setFocusRunning((r) => !r);
                }}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--purple)]/20 px-3 text-xs font-bold text-[var(--purple)] transition-transform hover:bg-[var(--purple)]/30 active:scale-95"
              >
                {focusRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {focusRunning ? 'Pause' : 'Start 15m'}
              </button>
              <button
                type="button"
                aria-label="Reset focus timer"
                onClick={() => {
                  setFocusRunning(false);
                  setFocusRemaining(FOCUS_DURATION_SEC);
                }}
                className="grid min-h-[44px] min-w-[44px] place-items-center rounded-xl bg-[var(--surface-strong)] text-[var(--muted)] transition-colors hover:text-[var(--text)]"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setFocusRunning(false);
                  setFocusRemaining(FOCUS_DURATION_SEC);
                  playBellChime(false);
                  onCompleteFocusSprint();
                }}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[var(--surface-strong)] px-3 text-xs font-semibold text-[var(--text)] transition-transform hover:bg-[var(--surface-hover)] active:scale-95"
              >
                Log Done
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-3 text-xs text-[var(--muted)]">
            Unlocks at Level 2 ({Math.max(0, xpForLevel(2) - totalXp).toLocaleString()} XP away).
          </div>
        )}
      </div>

      {/* Level 14: Boss Battle Focus Sprint */}
      <div className="momentum-surface rounded-2xl p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 text-sm font-bold text-[var(--text)]">
              <Swords className="h-4 w-4 text-[var(--accent)]" />
              Boss Battle Sprint
            </div>
            <div className="mt-0.5 text-xs text-[var(--muted)]">
              Lvl 14 · 45m task · +25 XP/day
            </div>
          </div>
          {!bossUnlocked ? (
            <Lock className="h-4 w-4 shrink-0 text-[var(--muted)]" />
          ) : bossBattleDone ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--accent-2)]" />
          ) : null}
        </div>

        {bossUnlocked ? (
          <div className="mt-3 space-y-2.5">
            <input
              type="text"
              value={bossTaskName}
              onChange={(e) => onUpdateBossTask(e.target.value)}
              placeholder="Name today's 45m Boss Task..."
              className="momentum-input !py-2 !text-xs"
            />
            <div className="flex items-baseline justify-between">
              <span className="font-mono-num text-2xl font-bold tracking-tight text-[var(--text)]">
                {formatClock(bossRemaining)}
              </span>
              <span className="font-mono-num text-xs font-semibold text-[var(--accent-2)]">
                {bossBattleDone ? 'Defeated (+25 XP)' : '0/1 today'}
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-[var(--track)]">
              <div
                className="h-full rounded-full bg-[var(--accent)] transition-[width] duration-300"
                style={{ width: `${bossBattleDone ? 100 : bossPct}%` }}
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(10);
                  setBossRunning((r) => !r);
                }}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)]/20 px-3 text-xs font-bold text-[var(--accent)] transition-transform hover:bg-[var(--accent)]/30 active:scale-95"
              >
                {bossRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {bossRunning ? 'Pause' : 'Start 45m'}
              </button>
              <button
                type="button"
                disabled={bossBattleDone}
                onClick={() => {
                  setBossRunning(false);
                  setBossRemaining(BOSS_DURATION_SEC);
                  playBellChime(true);
                  onDefeatBossBattle();
                }}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[var(--surface-strong)] px-3 text-xs font-semibold text-[var(--text)] transition-transform hover:bg-[var(--surface-hover)] active:scale-95 disabled:opacity-45"
              >
                {bossBattleDone ? 'Claimed' : 'Defeat (+25)'}
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-3 text-xs text-[var(--muted)]">
            Unlocks at Level 14 ({Math.max(0, xpForLevel(14) - totalXp).toLocaleString()} XP away). Adds +25 XP/day to Focus.
          </div>
        )}
      </div>
    </div>
  );
};
