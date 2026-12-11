export type Pillar = 'finance' | 'fitness' | 'mindfulness' | 'focus';

export type UnlockType =
  | 'Core Feature'
  | 'New Feature'
  | 'Existing Feature'
  | 'Fun Info Segment';

export type AppView = 'today' | 'roadmap' | 'trends' | 'journal' | 'settings';

export type ThemeMode =
  | 'dark'
  | 'light'
  | 'bronze'
  | 'minecraft'
  | 'silver'
  | 'gold'
  | 'diamond'
  | 'obsidian';

export const THEME_UNLOCK_LEVELS: Record<ThemeMode, number> = {
  dark: 1,
  light: 1,
  bronze: 11,
  minecraft: 17,
  silver: 21,
  gold: 31,
  diamond: 41,
  obsidian: 50,
};

export interface PlanItem {
  text: string;
  done: boolean;
}

export interface DayRecord {
  // Check-ins (Mindfulness: 15 / 10 / 15 / 10 + 15 all-4 bonus = 65 XP)
  morningMood: number;
  morningHappy: number;
  morningBother: string;
  grats: string[];
  plans: PlanItem[];
  morningDone: boolean;
  noonDone: boolean;
  noonNote: string;
  nightMood: number;
  nightHappy: number;
  nightBother: string;
  nightGood: string;
  whyNot: string;
  nightDone: boolean;
  freeJournal: string;
  journalDone: boolean;

  // Capped Core Actions
  pushupSets: number; // 0..6 (10 push-ups each = 10 XP, max 60 XP)
  pushups: number; // total reps logged today (can exceed 60 reps, XP caps at 6 sets)
  focusBlocks: number; // 0..4 (15m each = 10 XP, max 40 XP)
  focusMin: number; // total focus minutes today
  bossBattleDone: boolean; // Lvl 14 (+25 XP, cap 1)
  bossTaskName: string;
  zeroSpendLocked: boolean; // Lvl 1 (+65 XP, cap 1, requires cad === 0 & 19:00-23:59 window)
  underBudgetClaimed: boolean; // Lvl 45 (+30 XP, cap 1, requires cad <= goal.cad)
  gratitudeLootDone: boolean; // Lvl 33 (+25 XP, cap 1)
  gratitudeLootNote: string;

  // Fitness & Finance Telemetry
  calBurn: number; // Active Calories: Lvl 15 awards 0.04 XP/kcal up to 1,000 kcal = 40 XP
  calTotalBurn: number; // Total Daily Calories Spent (BMR + active, from Garmin totalKilocalories)
  calIn: number;
  km: number;
  cad: number;

  // Unlocked Feature Interactions
  multivitaminDone: boolean; // Lvl 4 (Fitness, +10 XP/day, cap 1)
  garminWeightSynced: boolean; // Lvl 5 (Fitness, +15 XP/day, cap 1)
  garminWeightKg?: number; // Weight recorded when Garmin weigh-in synced today
  sideQuestDone: boolean; // Lvl 8 (+15 XP)
  customActionDone: boolean; // Lvl 22 (fixed +25 XP/day toward chosen pillar)
  chainCompleted: boolean; // Lvl 28 (Push-ups + Focus + Check-in chain)

  // Compatibility & display
  summary: string;
  legacyXp?: number;
}

export interface MomentumGoals {
  cad: number;
  burn: number;
  in: number;
  km: number;
  kg: number;
  savingsGoalCad: number;
  savingsGoalLabel: string;
}

export interface ReminderTimes {
  morning: string;
  noon: string;
  night: string;
}

export interface CustomActionConfig {
  label: string;
  xp: number; // Fixed at 25 XP/day
  pillar: Pillar;
}

export interface SideQuestDeckState {
  queue: number[];
  assignments: Record<string, number>;
  cycle: number;
}

export interface MomentumStore {
  version: number;
  days: Record<string, DayRecord>;
  goals: MomentumGoals;
  times: ReminderTimes;
  garminKey: string;
  lastGarminSyncAt: number;
  lastGarminWeightId: string;
  theme: ThemeMode;
  customAction: CustomActionConfig;
  simulatorLevel: number | null;
  sideQuestDeck: SideQuestDeckState;
  soundEnabled: boolean;
  focusSprintsOpen: boolean;
  energyFitnessOpen: boolean;
}

export interface ActionProgress {
  id:
    | 'pushups'
    | 'multivitamin'
    | 'garminWeight'
    | 'focus15'
    | 'bossBattle'
    | 'sideQuest'
    | 'customAction'
    | 'zeroSpend'
    | 'checkins'
    | 'calories'
    | 'gratitudeLoot'
    | 'underBudget';
  label: string;
  pillar: Pillar;
  unlockLevel: number;
  unlocked: boolean;
  uses: number;
  cap: number;
  xpEarned: number;
  maxXp: number;
  unitLabel: string;
}

export interface PillarBreakdown {
  pillar: Pillar;
  label: string;
  earnedXp: number;
  activeMaxXp: number;
  fullMaxXp: number;
  startingMaxXp: number;
}

export interface DayXpBreakdown {
  coreXp: number;
  bonusXp: number;
  totalXp: number;
  maxCoreDailyXp: number;
  actions: ActionProgress[];
  pillars: Record<Pillar, PillarBreakdown>;
  checkinBreakdown: {
    morning: number;
    noon: number;
    night: number;
    journal: number;
    allFourBonus: number;
    total: number;
  };
  allFourPillarsHit: boolean;
}

export interface LevelProgress {
  level: number;
  totalXp: number;
  currentLevelXp: number;
  nextLevelXp: number;
  inLevelXp: number;
  levelSpan: number;
  progressRatio: number;
  xpToNext: number;
  isMaxLevel: boolean;
}

export interface RoadmapMilestone {
  level: number;
  xpRequired: number;
  type: UnlockType;
  title: string;
  description: string;
  pillar?: Pillar;
  dailyXpBoost?: number;
  viewTarget?: AppView;
  funStatKey?: string;
}

export interface GarminSyncDebug {
  date: string;
  syncedAt: string;
  statusCodes: {
    summary: number | null;
    legacySummary: number | null;
    weight: number | null;
    nutrition: number | null;
    activities: number | null;
    wellnessActivities: number | null;
  };
  activeCalSource: string;
  activeKilocalories: number | null;
  totalKilocalories: number | null;
  bmrKilocalories: number | null;
  activityCaloriesToday: number | null;
  summaryDate: string | null;
  summaryKeys: string[];
  latestWeightKg: number | null;
  latestWeightDate: string | null;
  weightEntriesFound: number;
  weightSource: string;
  foodCalories: number | null;
  runKmToday: number | null;
  runActivitiesCount: number;
}
