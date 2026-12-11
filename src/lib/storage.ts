import type { DayRecord, MomentumStore, Pillar, ThemeMode } from './types';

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
    multivitaminDone: false,
    garminWeightSynced: false,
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
      : Math.min(6, Math.floor(pushups / 10));
  const focusBlocks =
    typeof raw.focusBlocks === 'number'
      ? raw.focusBlocks
      : Math.min(4, Math.floor(focusMin / 15));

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
    multivitaminDone: Boolean(raw.multivitaminDone),
    garminWeightSynced: Boolean(raw.garminWeightSynced),
    garminWeightKg:
      typeof raw.garminWeightKg === 'number' && raw.garminWeightKg > 0
        ? raw.garminWeightKg
        : undefined,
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
    lastGarminSyncAt: 0,
    lastGarminWeightId: '',
    theme: 'dark',
    customAction: {
      label: 'Read 10 Pages',
      xp: 25,
      pillar: 'focus',
    },
    simulatorLevel: null,
    sideQuestDeck: {
      queue: [],
      assignments: {},
      cycle: 0,
    },
    soundEnabled: true,
    focusSprintsOpen: true,
    energyFitnessOpen: true,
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
      'minecraft',
      'silver',
      'gold',
      'diamond',
      'obsidian',
    ];
    const theme: ThemeMode = validThemes.includes(raw.theme) ? raw.theme : 'dark';
    const validPillars: Pillar[] = ['finance', 'fitness', 'mindfulness', 'focus'];
    const customPillar: Pillar = validPillars.includes(raw.customAction?.pillar)
      ? raw.customAction.pillar
      : defaults.customAction.pillar;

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
      lastGarminSyncAt:
        typeof raw.lastGarminSyncAt === 'number' &&
        Number.isFinite(raw.lastGarminSyncAt) &&
        raw.lastGarminSyncAt >= 0
          ? raw.lastGarminSyncAt
          : 0,
      lastGarminWeightId:
        typeof raw.lastGarminWeightId === 'string' ? raw.lastGarminWeightId : '',
      theme,
      customAction: {
        label:
          raw.customAction?.label && typeof raw.customAction.label === 'string'
            ? raw.customAction.label
            : defaults.customAction.label,
        xp: 25,
        pillar: customPillar,
      },
      simulatorLevel:
        typeof raw.simulatorLevel === 'number' &&
        raw.simulatorLevel >= 1 &&
        raw.simulatorLevel <= 50
          ? raw.simulatorLevel
          : null,
      sideQuestDeck: {
        queue: Array.isArray(raw.sideQuestDeck?.queue)
          ? Array.from(
              new Set<number>(
                raw.sideQuestDeck.queue.filter(
                  (n: unknown): n is number =>
                    typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < 60
                )
              )
            )
          : [],
        assignments:
          raw.sideQuestDeck?.assignments &&
          typeof raw.sideQuestDeck.assignments === 'object'
            ? Object.fromEntries(
                Object.entries(raw.sideQuestDeck.assignments).filter(
                  (entry): entry is [string, number] =>
                    typeof entry[0] === 'string' &&
                    typeof entry[1] === 'number' &&
                    Number.isInteger(entry[1]) &&
                    entry[1] >= 0 &&
                    entry[1] < 60
                )
              )
            : {},
        cycle:
          typeof raw.sideQuestDeck?.cycle === 'number' && raw.sideQuestDeck.cycle >= 0
            ? raw.sideQuestDeck.cycle
            : 0,
      },
      soundEnabled: typeof raw.soundEnabled === 'boolean' ? raw.soundEnabled : true,
      focusSprintsOpen:
        typeof raw.focusSprintsOpen === 'boolean' ? raw.focusSprintsOpen : true,
      energyFitnessOpen:
        typeof raw.energyFitnessOpen === 'boolean' ? raw.energyFitnessOpen : true,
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
  if (d.multivitaminDone) parts.push('Multivitamin ✓');
  if (d.garminWeightSynced) parts.push('Weigh-in ✓');
  if (d.focusMin > 0) parts.push(`${d.focusMin}m focus`);
  if (d.bossBattleDone) parts.push('Boss Battle ✓');
  if (d.zeroSpendLocked && Number(d.cad || 0) === 0) parts.push('Zero-Spend ✓');
  else if (d.cad > 0) parts.push(`$${Number(d.cad).toFixed(0)} CAD`);
  if (d.sideQuestDone) parts.push('Side-Quest ✓');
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

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

function scheduleTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  peakGain: number,
  type: OscillatorType = 'triangle'
): void {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(peakGain, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.03);
}

/**
 * Crisp synthesized arcade XP chimes scaled by XP tier & rapid-tap combo climb.
 */
export function playXpChime(
  xpAmount: number,
  comboStep = 0,
  isLevelUp = false
): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    if (isLevelUp) {
      const fanfare = [523.25, 659.25, 783.99, 1046.5];
      fanfare.forEach((f, idx) => {
        scheduleTone(ctx, f, idx * 0.085, 0.42, 0.14, 'triangle');
        scheduleTone(ctx, f * 2, idx * 0.085 + 0.01, 0.28, 0.05, 'sine');
      });
      return;
    }

    // Subtle semitone pitch climb for rapid consecutive clicks (max +7 semitones)
    const clampedCombo = Math.max(0, Math.min(7, comboStep));
    const pitchMult = Math.pow(2, clampedCombo / 12);

    if (xpAmount >= 25) {
      // Major bonus: lush ascending 3-note chord + octave sparkle
      const notes = [587.33, 739.99, 880.0, 1174.66];
      notes.forEach((f, idx) => {
        scheduleTone(ctx, f * pitchMult, idx * 0.055, 0.32, idx === 3 ? 0.08 : 0.12, 'triangle');
        if (idx >= 2) {
          scheduleTone(ctx, f * pitchMult * 2, idx * 0.055 + 0.01, 0.22, 0.035, 'sine');
        }
      });
    } else {
      // Standard XP (+10 / +15): bright, crisp 2-note crystal fifth pluck
      scheduleTone(ctx, 587.33 * pitchMult, 0, 0.17, 0.12, 'triangle');
      scheduleTone(ctx, 880.0 * pitchMult, 0.05, 0.24, 0.13, 'sine');
      scheduleTone(ctx, 1760.0 * pitchMult, 0.055, 0.15, 0.04, 'sine');
    }
  } catch {
    // Ignore autoplay errors
  }
}

export function playToggleTick(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    scheduleTone(ctx, 660, 0, 0.09, 0.08, 'sine');
    scheduleTone(ctx, 990, 0.035, 0.11, 0.06, 'sine');
  } catch {
    // Ignore autoplay errors
  }
}

/**
 * Synthesizes a clean bell chime via Web Audio API for Focus Timer & Boss Battle.
 */
export function playBellChime(isBossVictory = false): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const notes = isBossVictory ? [523.25, 659.25, 783.99, 1046.5] : [659.25, 880];
    notes.forEach((freq, idx) => {
      scheduleTone(ctx, freq, idx * 0.14, 0.85, 0.16, 'sine');
    });
  } catch {
    // Audio playback blocked without user gesture
  }
}
