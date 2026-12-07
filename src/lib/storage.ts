import type { DayRecord, MomentumStore, ThemeMode } from './types';

export const STORE_KEY = 'momentum_v13_store';

export const MOODS = [
  { id: 1, emoji: '😣', label: 'Rough' },
  { id: 2, emoji: '😕', label: 'Low' },
  { id: 3, emoji: '😐', label: 'Okay' },
  { id: 4, emoji: '🙂', label: 'Good' },
  { id: 5, emoji: '😄', label: 'Great' },
] as const;

export const MORNING_QUOTES = [
  'Small daily steps stack into big lifelong momentum.',
  "You showed up today—that's what builds real consistency.",
  'Keep it simple: log what matters and move forward.',
  'Discipline is choosing what you want most over what you want now.',
];

export function dateOffset(days = 0): string {
  const dt = new Date();
  dt.setHours(12, 0, 0, 0);
  dt.setDate(dt.getDate() + days);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function todayKey(): string {
  return dateOffset(0);
}

export function createEmptyDay(): DayRecord {
  return {
    morningMood: 4,
    morningHappy: 7,
    morningBother: '',
    grats: ['', '', ''],
    plans: [],
    morningDone: false,
    noonDone: false,
    noonNote: '',
    nightMood: 4,
    nightHappy: 7,
    nightBother: '',
    nightGood: '',
    whyNot: '',
    nightDone: false,
    freeJournal: '',
    journalDone: false,
    pushupSets: 0,
    pushups: 0,
    focusBlocks: 0,
    focusMin: 0,
    bossBattleDone: false,
    bossTaskName: '',
    zeroSpendLocked: false,
    underBudgetClaimed: false,
    gratitudeLootDone: false,
    gratitudeLootNote: '',
    calBurn: 0,
    calTotalBurn: 0,
    calIn: 0,
    km: 0,
    cad: 0,
    sideQuestDone: false,
    customActionDone: false,
    chainCompleted: false,
    summary: '',
    legacyXp: 0,
  };
}

function normalizeDay(raw: Partial<DayRecord> | undefined): DayRecord {
  const base = createEmptyDay();
  if (!raw || typeof raw !== 'object') return base;
  const pushups = Number(raw.pushups || 0);
  const focusMin = Number(raw.focusMin || 0);
  const pushupSets =
    typeof raw.pushupSets === 'number'
      ? raw.pushupSets
      : Math.min(5, Math.floor(pushups / 10));
  const focusBlocks =
    typeof raw.focusBlocks === 'number'
      ? raw.focusBlocks
      : Math.min(5, Math.floor(focusMin / 15));

  return {
    ...base,
    ...raw,
    grats: Array.isArray(raw.grats)
      ? [raw.grats[0] || '', raw.grats[1] || '', raw.grats[2] || '']
      : ['', '', ''],
    plans: Array.isArray(raw.plans) ? raw.plans : [],
    pushups,
    pushupSets,
    focusMin,
    focusBlocks,
    calBurn: Number(raw.calBurn || 0),
    calTotalBurn: Number(raw.calTotalBurn || 0),
    calIn: Number(raw.calIn || 0),
    km: Number(raw.km || 0),
    cad: Number(raw.cad || 0),
    legacyXp: Number(raw.legacyXp || 0),
  };
}

export function createDefaultStore(): MomentumStore {
  return {
    version: 14,
    days: {},
    goals: {
      cad: 35,
      burn: 600,
      in: 2200,
      km: 30,
      kg: 78,
      savingsGoalCad: 1500,
      savingsGoalLabel: 'Weekend Trip',
    },
    times: {
      morning: '07:30',
      noon: '12:00',
      night: '21:00',
    },
    garminKey: '',
    theme: 'dark',
    customAction: {
      label: 'Read 10 Pages',
      xp: 15,
    },
    simulatorLevel: null,
  };
}

export function loadStore(): MomentumStore {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
    const defaults = createDefaultStore();
    const migratedDays: Record<string, DayRecord> = {};
    if (raw.days && typeof raw.days === 'object') {
      for (const [k, v] of Object.entries(raw.days)) {
        migratedDays[k] = normalizeDay(v as Partial<DayRecord>);
      }
    }
    const validThemes: ThemeMode[] = [
      'dark',
      'light',
      'bronze',
      'silver',
      'gold',
      'diamond',
      'obsidian',
    ];
    const theme: ThemeMode = validThemes.includes(raw.theme) ? raw.theme : 'dark';

    return {
      version: 14,
      days: migratedDays,
      goals: {
        ...defaults.goals,
        ...(raw.goals || {}),
      },
      times: {
        ...defaults.times,
        ...(raw.times || {}),
      },
      garminKey: typeof raw.garminKey === 'string' ? raw.garminKey : '',
      theme,
      customAction: {
        label:
          raw.customAction?.label && typeof raw.customAction.label === 'string'
            ? raw.customAction.label
            : defaults.customAction.label,
        xp: Math.min(
          25,
          Math.max(1, Number(raw.customAction?.xp ?? defaults.customAction.xp))
        ),
      },
      simulatorLevel:
        typeof raw.simulatorLevel === 'number' &&
        raw.simulatorLevel >= 1 &&
        raw.simulatorLevel <= 50
          ? raw.simulatorLevel
          : null,
    };
  } catch {
    return createDefaultStore();
  }
}

export function saveStore(store: MomentumStore): void {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(store));
  } catch {
    // Ignore quota errors in restricted iframe modes
  }
}

export function buildDaySummary(d: DayRecord): string {
  const parts: string[] = [];
  if (d.nightDone) parts.push('Day wrapped');
  else if (d.morningDone) parts.push('Morning logged');
  if (d.pushups > 0) parts.push(`${d.pushups} push-ups`);
  if (d.focusMin > 0) parts.push(`${d.focusMin}m focus`);
  if (d.bossBattleDone) parts.push('Boss Battle ✓');
  if (d.zeroSpendLocked && Number(d.cad || 0) === 0) parts.push('Zero-Spend ✓');
  else if (d.cad > 0) parts.push(`$${Number(d.cad).toFixed(0)} CAD`);
  if (d.gratitudeLootDone) parts.push('Loot Drop ✓');
  if (d.freeJournal && d.freeJournal.trim()) parts.push('Journal note');
  return parts.join(' · ') || 'Activity logged';
}

export function triggerHaptic(pattern: number | number[] = 10): void {
  try {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore unsupported devices
  }
}

/**
 * Synthesizes a clean bell chime via Web Audio API for Focus Timer & Boss Battle.
 */
export function playBellChime(isBossVictory = false): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = isBossVictory ? [523.25, 659.25, 783.99, 1046.5] : [659.25, 880];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.14);
      gain.gain.setValueAtTime(0.001, ctx.currentTime + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + idx * 0.14 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + idx * 0.14 + 0.85);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.14);
      osc.stop(ctx.currentTime + idx * 0.14 + 0.9);
    });
  } catch {
    // Audio playback blocked without user gesture
  }
}
