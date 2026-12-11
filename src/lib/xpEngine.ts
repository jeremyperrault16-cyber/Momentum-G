import type {
  ActionProgress,
  DayRecord,
  DayXpBreakdown,
  LevelProgress,
  MomentumStore,
  Pillar,
  PillarBreakdown,
} from './types';

export const MAX_LEVEL = 50;
export const MAX_XP = 15000;
export const STARTING_MAX_DAILY_XP = 230;
export const FULL_MAX_DAILY_XP = 415;

export const ACTION_CAPS = {
  PUSHUP_SETS: 6, // 6 x 10 XP = 60 XP
  PUSHUP_XP: 10,
  MULTIVITAMIN_XP: 10, // Lvl 4 (642 XP), Fitness, cap 1
  GARMIN_WEIGHT_XP: 15, // Lvl 5 (864 XP), Fitness, cap 1
  FOCUS_BLOCKS: 4, // 4 x 10 XP = 40 XP
  FOCUS_XP: 10,
  BOSS_BATTLE_XP: 25, // Lvl 14, cap 1
  SIDE_QUEST_XP: 15, // Lvl 8, cap 1
  CUSTOM_ACTION_XP: 25, // Lvl 22, cap 1 (fixed +25 XP toward chosen pillar)
  ZERO_SPEND_XP: 65, // Lvl 1, cap 1 (available 19:00-23:59)
  CHECKIN_MORNING_XP: 15,
  CHECKIN_NOON_XP: 10,
  CHECKIN_NIGHT_XP: 15,
  CHECKIN_JOURNAL_XP: 10,
  CHECKIN_ALL4_BONUS_XP: 15, // Total = 65 XP
  CALORIE_RATE: 0.04, // Lvl 15, cap 1,000 active kcal = 40 XP
  CALORIE_CAP_KCAL: 1000,
  CALORIE_MAX_XP: 40,
  GRATITUDE_LOOT_XP: 25, // Lvl 33, cap 1
  UNDER_BUDGET_XP: 30, // Lvl 45, cap 1
} as const;

export type CheckinWindowTab = 'morning' | 'noon' | 'night' | 'journal';

export function isCheckinUnlocked(tab: CheckinWindowTab, localHour: number): boolean {
  if (tab === 'morning') return localHour >= 4;
  if (tab === 'noon') return localHour >= 12;
  if (tab === 'night') return localHour >= 18;
  return true;
}

export function getCheckinUnlockCaption(tab: CheckinWindowTab): string {
  if (tab === 'morning') return '4 AM';
  if (tab === 'noon') return '12 PM';
  if (tab === 'night') return '6 PM';
  return '';
}

export function getCheckinLockedToast(tab: CheckinWindowTab): string {
  if (tab === 'morning') return 'Morning check-in unlocks at 4:00 AM';
  if (tab === 'noon') return 'Noon check-in unlocks at 12:00 PM';
  if (tab === 'night') return 'Night check-in unlocks at 6:00 PM';
  return '';
}

export function isZeroSpendWindowOpen(localHour: number): boolean {
  return localHour >= 19 && localHour <= 23;
}

export const PILLAR_META: Record<
  Pillar,
  {
    label: string;
    startingMax: number;
    fullMax: number;
    unlockLevel: number;
    unlockBonus: number;
    color: string;
  }
> = {
  finance: {
    label: 'Finance',
    startingMax: 65,
    fullMax: 95,
    unlockLevel: 45,
    unlockBonus: 30,
    color: 'var(--warm)',
  },
  fitness: {
    label: 'Fitness',
    startingMax: 60,
    fullMax: 125,
    unlockLevel: 4,
    unlockBonus: 65,
    color: 'var(--accent-2)',
  },
  mindfulness: {
    label: 'Mindfulness',
    startingMax: 65,
    fullMax: 105,
    unlockLevel: 8,
    unlockBonus: 40,
    color: 'var(--accent)',
  },
  focus: {
    label: 'Focus',
    startingMax: 40,
    fullMax: 65,
    unlockLevel: 14,
    unlockBonus: 25,
    color: 'var(--purple)',
  },
};

/**
 * Progressive Leveling Formula (Levels 1-50, 0 to 15,000 XP):
 * Level 1 = 0 XP, Level 2 = 210 XP, Level 14 = 3,044 XP, Level 15 = 3,306 XP,
 * Level 33 = 8,708 XP, Level 45 = 13,029 XP, Level 50 = 15,000 XP.
 */
export function xpForLevel(level: number): number {
  const clamped = Math.max(1, Math.min(MAX_LEVEL, Math.floor(level)));
  return Math.round(
    ((15000 - 4704) / 49) * (clamped - 1) + 2 * (clamped - 1) * (clamped - 2)
  );
}

/**
 * Highest level (1-50) where totalXp >= xpForLevel(level).
 */
export function calcLevel(totalXp: number): number {
  const safeXp = Math.max(0, totalXp);
  let level = 1;
  for (let l = 1; l <= MAX_LEVEL; l++) {
    if (safeXp >= xpForLevel(l)) {
      level = l;
    } else {
      break;
    }
  }
  return level;
}

export function getLevelProgress(totalXp: number): LevelProgress {
  const safeXp = Math.max(0, Math.round(totalXp));
  const level = calcLevel(safeXp);
  const currentLevelXp = xpForLevel(level);
  const isMaxLevel = level >= MAX_LEVEL;
  const nextLevelXp = isMaxLevel ? MAX_XP : xpForLevel(level + 1);
  const levelSpan = Math.max(1, nextLevelXp - currentLevelXp);
  const inLevelXp = isMaxLevel
    ? levelSpan
    : Math.max(0, safeXp - currentLevelXp);
  const progressRatio = isMaxLevel
    ? 1
    : Math.min(1, Math.max(0, inLevelXp / levelSpan));
  const xpToNext = isMaxLevel ? 0 : Math.max(0, nextLevelXp - safeXp);

  return {
    level,
    totalXp: safeXp,
    currentLevelXp,
    nextLevelXp,
    inLevelXp,
    levelSpan,
    progressRatio,
    xpToNext,
    isMaxLevel,
  };
}

export function getMaxDailyXp(level: number): number {
  let max = STARTING_MAX_DAILY_XP;
  if (level >= 4) max += ACTION_CAPS.MULTIVITAMIN_XP; // +10
  if (level >= 5) max += ACTION_CAPS.GARMIN_WEIGHT_XP; // +15
  if (level >= 8) max += ACTION_CAPS.SIDE_QUEST_XP; // +15
  if (level >= 14) max += ACTION_CAPS.BOSS_BATTLE_XP; // +25
  if (level >= 15) max += ACTION_CAPS.CALORIE_MAX_XP; // +40
  if (level >= 22) max += ACTION_CAPS.CUSTOM_ACTION_XP; // +25
  if (level >= 33) max += ACTION_CAPS.GRATITUDE_LOOT_XP; // +25
  if (level >= 45) max += ACTION_CAPS.UNDER_BUDGET_XP; // +30
  return max;
}

export function hasAllFourCheckins(d: DayRecord): boolean {
  return Boolean(
    d.morningDone &&
      d.noonDone &&
      d.nightDone &&
      d.journalDone &&
      d.freeJournal &&
      d.freeJournal.trim().length > 0
  );
}

export function calcDayXPBreakdown(
  d: DayRecord | undefined,
  activeLevel: number,
  dailyCadLimit: number,
  customActionPillar: Pillar = 'focus'
): DayXpBreakdown {
  const maxCoreDailyXp = getMaxDailyXp(activeLevel);

  const emptyPillars: Record<Pillar, PillarBreakdown> = {
    finance: {
      pillar: 'finance',
      label: 'Finance',
      earnedXp: 0,
      activeMaxXp: 65 + (activeLevel >= 45 ? 30 : 0),
      fullMaxXp: 95,
      startingMaxXp: 65,
    },
    fitness: {
      pillar: 'fitness',
      label: 'Fitness',
      earnedXp: 0,
      activeMaxXp:
        60 +
        (activeLevel >= 4 ? ACTION_CAPS.MULTIVITAMIN_XP : 0) +
        (activeLevel >= 5 ? ACTION_CAPS.GARMIN_WEIGHT_XP : 0) +
        (activeLevel >= 15 ? ACTION_CAPS.CALORIE_MAX_XP : 0),
      fullMaxXp: 125,
      startingMaxXp: 60,
    },
    mindfulness: {
      pillar: 'mindfulness',
      label: 'Mindfulness',
      earnedXp: 0,
      activeMaxXp: 65 + (activeLevel >= 8 ? 15 : 0) + (activeLevel >= 33 ? 25 : 0),
      fullMaxXp: 105,
      startingMaxXp: 65,
    },
    focus: {
      pillar: 'focus',
      label: 'Focus',
      earnedXp: 0,
      activeMaxXp: 40 + (activeLevel >= 14 ? 25 : 0),
      fullMaxXp: 65,
      startingMaxXp: 40,
    },
  };

  // Apply Level 22 Custom Key (+25 XP fixed) to the user's selected pillar cap
  emptyPillars[customActionPillar].fullMaxXp += ACTION_CAPS.CUSTOM_ACTION_XP;
  if (activeLevel >= 22) {
    emptyPillars[customActionPillar].activeMaxXp += ACTION_CAPS.CUSTOM_ACTION_XP;
  }

  if (!d) {
    return {
      coreXp: 0,
      bonusXp: 0,
      totalXp: 0,
      maxCoreDailyXp,
      actions: [],
      pillars: emptyPillars,
      checkinBreakdown: {
        morning: 0,
        noon: 0,
        night: 0,
        journal: 0,
        allFourBonus: 0,
        total: 0,
      },
      allFourPillarsHit: false,
    };
  }

  // 1. 10 Push-ups (Lvl 1 | Fitness | 10 XP x cap 6 = 60 XP)
  const pushupUses = Math.min(
    ACTION_CAPS.PUSHUP_SETS,
    Math.max(0, Math.floor(d.pushupSets ?? Math.floor((d.pushups || 0) / 10)))
  );
  const pushupXp = pushupUses * ACTION_CAPS.PUSHUP_XP;

  // 1b. Multivitamin Key (Lvl 4 | Fitness | 10 XP x cap 1 = 10 XP)
  const multivitaminUnlocked = activeLevel >= 4;
  const multivitaminUses = multivitaminUnlocked && d.multivitaminDone ? 1 : 0;
  const multivitaminXp = multivitaminUses * ACTION_CAPS.MULTIVITAMIN_XP;

  // 1c. Garmin Weight Sync (Lvl 5 | Fitness | 15 XP x cap 1 = 15 XP)
  const garminWeightUnlocked = activeLevel >= 5;
  const garminWeightUses = garminWeightUnlocked && d.garminWeightSynced ? 1 : 0;
  const garminWeightXp = garminWeightUses * ACTION_CAPS.GARMIN_WEIGHT_XP;

  // 2. 15m Deep Focus (Lvl 1 | Focus | 10 XP x cap 5 = 50 XP)
  const focusUses = Math.min(
    ACTION_CAPS.FOCUS_BLOCKS,
    Math.max(0, Math.floor(d.focusBlocks ?? Math.floor((d.focusMin || 0) / 15)))
  );
  const focusXp = focusUses * ACTION_CAPS.FOCUS_XP;

  // 3. Boss Battle Focus Sprint (Lvl 14 | Focus | 25 XP x cap 1 = 25 XP)
  const bossUnlocked = activeLevel >= 14;
  const bossUses = bossUnlocked && d.bossBattleDone ? 1 : 0;
  const bossXp = bossUses * ACTION_CAPS.BOSS_BATTLE_XP;

  // 3b. Mystery Daily Side-Quest (Lvl 8 | Mindfulness | 15 XP x cap 1 = 15 XP)
  const sideQuestUnlocked = activeLevel >= 8;
  const sideQuestUses = sideQuestUnlocked && d.sideQuestDone ? 1 : 0;
  const sideQuestXp = sideQuestUses * ACTION_CAPS.SIDE_QUEST_XP;

  // 4. Zero-Spend Day Bonus (Lvl 1 | Finance | 65 XP x cap 1 = 65 XP)
  const zeroSpendUses = d.zeroSpendLocked && Number(d.cad || 0) === 0 ? 1 : 0;
  const zeroSpendXp = zeroSpendUses * ACTION_CAPS.ZERO_SPEND_XP;

  // 5. All 4 Check-Ins (Lvl 1 | Mindfulness | 15/10/15/10 + 15 bonus = 65 XP)
  const mXp = d.morningDone ? ACTION_CAPS.CHECKIN_MORNING_XP : 0;
  const nXp = d.noonDone ? ACTION_CAPS.CHECKIN_NOON_XP : 0;
  const eXp = d.nightDone ? ACTION_CAPS.CHECKIN_NIGHT_XP : 0;
  const jXp =
    d.journalDone && d.freeJournal && d.freeJournal.trim().length > 0
      ? ACTION_CAPS.CHECKIN_JOURNAL_XP
      : 0;
  const all4Bonus = hasAllFourCheckins(d) ? ACTION_CAPS.CHECKIN_ALL4_BONUS_XP : 0;
  const checkinTotal = mXp + nXp + eXp + jXp + all4Bonus;
  const checkinsCompletedCount =
    (mXp > 0 ? 1 : 0) + (nXp > 0 ? 1 : 0) + (eXp > 0 ? 1 : 0) + (jXp > 0 ? 1 : 0);

  // 6. xp per active calories spent (Lvl 15 | Fitness | 0.04 XP/kcal, cap 1,000 kcal = 40 XP)
  const calUnlocked = activeLevel >= 15;
  const calUses = Math.min(
    ACTION_CAPS.CALORIE_CAP_KCAL,
    Math.max(0, Math.round(Number(d.calBurn || 0)))
  );
  const calXp = calUnlocked
    ? Math.min(
        ACTION_CAPS.CALORIE_MAX_XP,
        Math.round(calUses * ACTION_CAPS.CALORIE_RATE)
      )
    : 0;

  // 7. Gratitude Loot Drop (Lvl 33 | Mindfulness | 25 XP x cap 1 = 25 XP)
  const lootUnlocked = activeLevel >= 33;
  const lootUses = lootUnlocked && d.gratitudeLootDone ? 1 : 0;
  const lootXp = lootUses * ACTION_CAPS.GRATITUDE_LOOT_XP;

  // 8. Under-Budget Day Bonus (Lvl 45 | Finance | 30 XP x cap 1 = 30 XP)
  const underBudgetUnlocked = activeLevel >= 45;
  const isWithinBudget = Number(d.cad || 0) <= Math.max(1, dailyCadLimit);
  const underBudgetUses =
    underBudgetUnlocked && d.underBudgetClaimed && isWithinBudget ? 1 : 0;
  const underBudgetXp = underBudgetUses * ACTION_CAPS.UNDER_BUDGET_XP;

  // 9. Custom Habit Key (Lvl 22 | User-selected Pillar | Fixed +25 XP x cap 1 = 25 XP)
  const customUnlocked = activeLevel >= 22;
  const customUses = customUnlocked && d.customActionDone ? 1 : 0;
  const customXp = customUses * ACTION_CAPS.CUSTOM_ACTION_XP;
  const legacyXp = Math.max(0, Math.round(Number(d.legacyXp || 0)));

  const coreXp =
    pushupXp +
    multivitaminXp +
    garminWeightXp +
    focusXp +
    bossXp +
    sideQuestXp +
    customXp +
    zeroSpendXp +
    checkinTotal +
    calXp +
    lootXp +
    underBudgetXp;
  const bonusXp = legacyXp;

  emptyPillars.fitness.earnedXp = pushupXp + multivitaminXp + garminWeightXp + calXp;
  emptyPillars.focus.earnedXp = focusXp + bossXp;
  emptyPillars.finance.earnedXp = zeroSpendXp + underBudgetXp;
  emptyPillars.mindfulness.earnedXp = checkinTotal + sideQuestXp + lootXp;
  emptyPillars[customActionPillar].earnedXp += customXp;

  const actions: ActionProgress[] = [
    {
      id: 'pushups',
      label: '10 Push-ups',
      pillar: 'fitness',
      unlockLevel: 1,
      unlocked: true,
      uses: pushupUses,
      cap: ACTION_CAPS.PUSHUP_SETS,
      xpEarned: pushupXp,
      maxXp: ACTION_CAPS.PUSHUP_SETS * ACTION_CAPS.PUSHUP_XP,
      unitLabel: `${pushupUses}/${ACTION_CAPS.PUSHUP_SETS}`,
    },
    {
      id: 'multivitamin',
      label: 'Multivitamin',
      pillar: 'fitness',
      unlockLevel: 4,
      unlocked: multivitaminUnlocked,
      uses: multivitaminUses,
      cap: 1,
      xpEarned: multivitaminXp,
      maxXp: ACTION_CAPS.MULTIVITAMIN_XP,
      unitLabel: `${multivitaminUses}/1`,
    },
    {
      id: 'garminWeight',
      label: 'Garmin Weight Sync',
      pillar: 'fitness',
      unlockLevel: 5,
      unlocked: garminWeightUnlocked,
      uses: garminWeightUses,
      cap: 1,
      xpEarned: garminWeightXp,
      maxXp: ACTION_CAPS.GARMIN_WEIGHT_XP,
      unitLabel: `${garminWeightUses}/1`,
    },
    {
      id: 'focus15',
      label: '15m Deep Focus',
      pillar: 'focus',
      unlockLevel: 1,
      unlocked: true,
      uses: focusUses,
      cap: ACTION_CAPS.FOCUS_BLOCKS,
      xpEarned: focusXp,
      maxXp: ACTION_CAPS.FOCUS_BLOCKS * ACTION_CAPS.FOCUS_XP,
      unitLabel: `${focusUses}/${ACTION_CAPS.FOCUS_BLOCKS}`,
    },
    {
      id: 'zeroSpend',
      label: 'Zero-Spend Day Bonus',
      pillar: 'finance',
      unlockLevel: 1,
      unlocked: true,
      uses: zeroSpendUses,
      cap: 1,
      xpEarned: zeroSpendXp,
      maxXp: 65,
      unitLabel: `${zeroSpendUses}/1`,
    },
    {
      id: 'checkins',
      label: 'All 4 Check-Ins (M/N/N/J)',
      pillar: 'mindfulness',
      unlockLevel: 1,
      unlocked: true,
      uses: checkinsCompletedCount,
      cap: 4,
      xpEarned: checkinTotal,
      maxXp: 65,
      unitLabel: `${checkinsCompletedCount}/4`,
    },
    {
      id: 'sideQuest',
      label: 'Mystery Daily Side-Quest',
      pillar: 'mindfulness',
      unlockLevel: 8,
      unlocked: sideQuestUnlocked,
      uses: sideQuestUses,
      cap: 1,
      xpEarned: sideQuestXp,
      maxXp: 15,
      unitLabel: `${sideQuestUses}/1`,
    },
    {
      id: 'bossBattle',
      label: 'Boss Battle Focus Sprint',
      pillar: 'focus',
      unlockLevel: 14,
      unlocked: bossUnlocked,
      uses: bossUses,
      cap: 1,
      xpEarned: bossXp,
      maxXp: 25,
      unitLabel: `${bossUses}/1`,
    },
    {
      id: 'calories',
      label: 'Active Calories XP',
      pillar: 'fitness',
      unlockLevel: 15,
      unlocked: calUnlocked,
      uses: calUses,
      cap: ACTION_CAPS.CALORIE_CAP_KCAL,
      xpEarned: calXp,
      maxXp: 40,
      unitLabel: `${calUses.toLocaleString()}/1,000 kcal`,
    },
    {
      id: 'customAction',
      label: 'Custom Habit Key',
      pillar: customActionPillar,
      unlockLevel: 22,
      unlocked: customUnlocked,
      uses: customUses,
      cap: 1,
      xpEarned: customXp,
      maxXp: ACTION_CAPS.CUSTOM_ACTION_XP,
      unitLabel: `${customUses}/1`,
    },
    {
      id: 'gratitudeLoot',
      label: 'Gratitude Loot Drop',
      pillar: 'mindfulness',
      unlockLevel: 33,
      unlocked: lootUnlocked,
      uses: lootUses,
      cap: 1,
      xpEarned: lootXp,
      maxXp: 25,
      unitLabel: `${lootUses}/1`,
    },
    {
      id: 'underBudget',
      label: 'Under-Budget Day Bonus',
      pillar: 'finance',
      unlockLevel: 45,
      unlocked: underBudgetUnlocked,
      uses: underBudgetUses,
      cap: 1,
      xpEarned: underBudgetXp,
      maxXp: 30,
      unitLabel: `${underBudgetUses}/1`,
    },
  ];

  const allFourPillarsHit =
    emptyPillars.fitness.earnedXp > 0 &&
    emptyPillars.focus.earnedXp > 0 &&
    emptyPillars.finance.earnedXp > 0 &&
    emptyPillars.mindfulness.earnedXp > 0;

  return {
    coreXp,
    bonusXp,
    totalXp: coreXp + bonusXp,
    maxCoreDailyXp,
    actions,
    pillars: emptyPillars,
    checkinBreakdown: {
      morning: mXp,
      noon: nXp,
      night: eXp,
      journal: jXp,
      allFourBonus: all4Bonus,
      total: checkinTotal,
    },
    allFourPillarsHit,
  };
}

/**
 * Computes real lifetime XP using a stable fixed-point pass so unlocked daily
 * actions (Lvl 14, 15, 22, 33, 45) activate automatically once earned.
 */
export function calcRealLifetimeStats(store: MomentumStore): {
  realTotalXp: number;
  realLevel: number;
} {
  let level = 1;
  let total = 0;
  for (let pass = 0; pass < 4; pass++) {
    total = Object.values(store.days).reduce(
      (sum, day) =>
        sum +
        calcDayXPBreakdown(day, level, store.goals.cad, store.customAction.pillar)
          .totalXp,
      0
    );
    const nextLevel = calcLevel(total);
    if (nextLevel === level) break;
    level = nextLevel;
  }
  return { realTotalXp: total, realLevel: level };
}

/**
 * Resolves effective XP and level, honoring the non-destructive Setup Simulator
 * when active.
 */
export function getEffectiveProgression(store: MomentumStore): {
  realTotalXp: number;
  realLevel: number;
  effectiveXp: number;
  effectiveLevel: number;
  isSimulating: boolean;
  progress: LevelProgress;
} {
  const { realTotalXp, realLevel } = calcRealLifetimeStats(store);
  const isSimulating =
    store.simulatorLevel !== null &&
    store.simulatorLevel >= 1 &&
    store.simulatorLevel <= MAX_LEVEL;
  const effectiveXp = isSimulating
    ? xpForLevel(store.simulatorLevel as number)
    : realTotalXp;
  const effectiveLevel = isSimulating
    ? (store.simulatorLevel as number)
    : realLevel;

  return {
    realTotalXp,
    realLevel,
    effectiveXp,
    effectiveLevel,
    isSimulating,
    progress: getLevelProgress(effectiveXp),
  };
}
