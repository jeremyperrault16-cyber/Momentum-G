import type { DayRecord, MomentumStore, Pillar, RoadmapMilestone } from './types';
import { calcDayXPBreakdown, xpForLevel } from './xpEngine';
import { dateOffset } from './storage';

export const ROADMAP_MILESTONES: RoadmapMilestone[] = [
  {
    level: 1,
    xpRequired: xpForLevel(1),
    type: 'Core Feature',
    title: 'Main XP Ring & Quick Keys',
    description: 'Life scoreboard & 1-tap capped daily XP across 4 pillars.',
    viewTarget: 'today',
  },
  {
    level: 2,
    xpRequired: xpForLevel(2),
    type: 'New Feature',
    title: 'Daily Focus Timer & Bell',
    description: '15m distraction-free sprint timer with audio chime.',
    pillar: 'focus',
    viewTarget: 'today',
  },
  {
    level: 3,
    xpRequired: xpForLevel(3),
    type: 'Existing Feature',
    title: 'CAD Spending Tracker & Graph',
    description: '7-day spend bar, quick CAD logging, and trend graph.',
    pillar: 'finance',
    viewTarget: 'today',
  },
  {
    level: 4,
    xpRequired: xpForLevel(4),
    type: 'Fun Info Segment',
    title: 'Fun Stat: Lifetime Push-Up Equivalents',
    description: 'Translates total push-ups lifted into real-world objects like a Honda Civic.',
    pillar: 'fitness',
    funStatKey: 'pushupsWeight',
  },
  {
    level: 5,
    xpRequired: xpForLevel(5),
    type: 'New Feature',
    title: 'Weekly Habit Heatmap',
    description: '7-day consistency grid across Finance, Fitness, Mindfulness, and Focus.',
    viewTarget: 'today',
  },
  {
    level: 6,
    xpRequired: xpForLevel(6),
    type: 'Existing Feature',
    title: 'Trends Tab (7d & 30d Charts)',
    description: 'Visual proof of growth across XP, CAD, push-ups, happiness, and distance.',
    viewTarget: 'trends',
  },
  {
    level: 7,
    xpRequired: xpForLevel(7),
    type: 'Fun Info Segment',
    title: 'Fun Stat: Deep Focus Hours = Books',
    description: 'Converts deep focus minutes into full books read and skill chapters.',
    pillar: 'focus',
    funStatKey: 'focusBooks',
  },
  {
    level: 8,
    xpRequired: xpForLevel(8),
    type: 'New Feature',
    title: 'Mystery Daily Side-Quest',
    description: 'Random daily micro-challenge card for extra momentum and fun.',
    viewTarget: 'today',
  },
  {
    level: 10,
    xpRequired: xpForLevel(10),
    type: 'Fun Info Segment',
    title: 'Fun Stat: CAD Saved vs. Coffee/Trips',
    description: 'Shows what your Zero-Spend and restrained days have paid for.',
    pillar: 'finance',
    funStatKey: 'cadSaved',
  },
  {
    level: 11,
    xpRequired: xpForLevel(11),
    type: 'New Feature',
    title: 'Bronze Metallic Theme',
    description: 'Unlocks the dark-luxury Burnished Bronze & Copper theme in Setup.',
    viewTarget: 'settings',
  },
  {
    level: 12,
    xpRequired: xpForLevel(12),
    type: 'Fun Info Segment',
    title: 'Journal History Time Capsule',
    description: 'Resurfaces a random good past journal day and mood memory.',
    pillar: 'mindfulness',
    viewTarget: 'journal',
    funStatKey: 'timeCapsule',
  },
  {
    level: 14,
    xpRequired: xpForLevel(14),
    type: 'New Feature',
    title: 'Boss Battle Focus Sprint',
    description: 'Defeat a 45m Boss Task distraction-free for +25 XP/day.',
    pillar: 'focus',
    dailyXpBoost: 25,
    viewTarget: 'today',
  },
  {
    level: 15,
    xpRequired: xpForLevel(15),
    type: 'Fun Info Segment',
    title: 'Fun Stat: Running Distance Map + Calorie XP',
    description: 'Maps total km across Canada and unlocks 0.04 XP per active calorie burned (up to 1,000 kcal = +40 XP/day).',
    pillar: 'fitness',
    dailyXpBoost: 40,
    funStatKey: 'canadaRun',
  },
  {
    level: 16,
    xpRequired: xpForLevel(16),
    type: 'Fun Info Segment',
    title: 'Fun Stat: Calorie Burn = Pizza Slices',
    description: 'Converts lifetime burned calories into pizza slices and fun equivalents.',
    pillar: 'fitness',
    funStatKey: 'pizzaBurn',
  },
  {
    level: 18,
    xpRequired: xpForLevel(18),
    type: 'New Feature',
    title: 'Category Mastery Badges',
    description: 'Tiered Bronze, Silver, and Gold discipline crests across all 4 pillars.',
    viewTarget: 'trends',
  },
  {
    level: 20,
    xpRequired: xpForLevel(20),
    type: 'Fun Info Segment',
    title: 'Personal Records Hall of Fame',
    description: 'Best XP day, longest streak, top week, and lifetime peak metrics.',
    funStatKey: 'hallOfFame',
  },
  {
    level: 21,
    xpRequired: xpForLevel(21),
    type: 'New Feature',
    title: 'Silver Metallic Theme',
    description: 'Unlocks the dark-luxury Brushed Titanium & Sterling Silver theme in Setup.',
    viewTarget: 'settings',
  },
  {
    level: 22,
    xpRequired: xpForLevel(22),
    type: 'New Feature',
    title: 'Custom XP Action Builder',
    description: 'Create 1 personalized daily habit key (max 25 XP per day).',
    viewTarget: 'today',
  },
  {
    level: 24,
    xpRequired: xpForLevel(24),
    type: 'Fun Info Segment',
    title: 'Annual Life Wrapped Report',
    description: 'Interactive yearly discipline recap with top pillar and milestones.',
    funStatKey: 'annualWrapped',
  },
  {
    level: 26,
    xpRequired: xpForLevel(26),
    type: 'Fun Info Segment',
    title: 'Momentum Legend Badge & Aura',
    description: 'Unlocks the golden Hero XP Ring gradient and Momentum Legend title.',
    viewTarget: 'today',
  },
  {
    level: 28,
    xpRequired: xpForLevel(28),
    type: 'New Feature',
    title: 'Discipline Chain Routine',
    description: 'Chain push-ups, deep focus, and a check-in into one daily combo routine.',
    viewTarget: 'today',
  },
  {
    level: 30,
    xpRequired: xpForLevel(30),
    type: 'New Feature',
    title: 'Monthly Discipline Scorecards',
    description: '30-day category breakdown, consistency grades, and active day counts.',
    viewTarget: 'trends',
  },
  {
    level: 31,
    xpRequired: xpForLevel(31),
    type: 'New Feature',
    title: 'Gold Sovereign Theme',
    description: 'Unlocks the dark-luxury 24k Gold & Velvet Charcoal theme in Setup.',
    viewTarget: 'settings',
  },
  {
    level: 32,
    xpRequired: xpForLevel(32),
    type: 'Fun Info Segment',
    title: 'Fun Stat: Deep Focus = Skill Hours',
    description: 'Converts lifetime focus hours into skill mastery milestones.',
    pillar: 'focus',
    funStatKey: 'skillHours',
  },
  {
    level: 33,
    xpRequired: xpForLevel(33),
    type: 'New Feature',
    title: 'Gratitude Loot Drop',
    description: 'Open a daily gratitude & mood reflection loot chest for +25 XP/day.',
    pillar: 'mindfulness',
    dailyXpBoost: 25,
    viewTarget: 'today',
  },
  {
    level: 35,
    xpRequired: xpForLevel(35),
    type: 'New Feature',
    title: 'No-Spend Weekend Challenges',
    description: 'Tracks Sat-Sun $0 spend weekend streaks and weekend mastery.',
    pillar: 'finance',
    viewTarget: 'today',
  },
  {
    level: 37,
    xpRequired: xpForLevel(37),
    type: 'Fun Info Segment',
    title: 'Fun Stat: Total Push-Ups = Skyscrapers',
    description: 'Stacks vertical push-up travel against the CN Tower and Burj Khalifa.',
    pillar: 'fitness',
    funStatKey: 'skyscrapers',
  },
  {
    level: 38,
    xpRequired: xpForLevel(38),
    type: 'New Feature',
    title: 'Weekly XP Forecast & Pacer',
    description: 'Projects week-end XP, daily pace, and estimated days to Level 50.',
    viewTarget: 'trends',
  },
  {
    level: 40,
    xpRequired: xpForLevel(40),
    type: 'Fun Info Segment',
    title: 'Fun Stat: Lifetime Savings Goal',
    description: 'Maps Zero-Spend & under-budget savings toward your major CAD goal.',
    pillar: 'finance',
    funStatKey: 'savingsGoal',
  },
  {
    level: 41,
    xpRequired: xpForLevel(41),
    type: 'New Feature',
    title: 'Diamond Prism Theme',
    description: 'Unlocks the dark-luxury Crystalline Diamond & Sapphire-Onyx theme in Setup.',
    viewTarget: 'settings',
  },
  {
    level: 42,
    xpRequired: xpForLevel(42),
    type: 'New Feature',
    title: 'Category Balance Radar Chart',
    description: '4-axis radar visualization of your Finance, Fitness, Mindfulness & Focus balance.',
    viewTarget: 'trends',
  },
  {
    level: 44,
    xpRequired: xpForLevel(44),
    type: 'New Feature',
    title: 'Habit Combo Multiplier Tracker',
    description: 'Tracks Perfect Days where all four discipline pillars earn XP together.',
    viewTarget: 'trends',
  },
  {
    level: 45,
    xpRequired: xpForLevel(45),
    type: 'New Feature',
    title: 'Under-Budget Day Bonus',
    description: 'Claim +30 XP/day for staying within your daily CAD budget (unlocks 350 XP/day max).',
    pillar: 'finance',
    dailyXpBoost: 30,
    viewTarget: 'today',
  },
  {
    level: 47,
    xpRequired: xpForLevel(47),
    type: 'Fun Info Segment',
    title: 'Fun Stat: Lifetime Focus = University Degrees',
    description: 'Measures total deep focus hours against university courses and degree credits.',
    pillar: 'focus',
    funStatKey: 'universityDegrees',
  },
  {
    level: 48,
    xpRequired: xpForLevel(48),
    type: 'Fun Info Segment',
    title: 'Fun Stat: Global Elevation Climbed',
    description: 'Maps lifetime run distance and workouts against iconic mountain peaks.',
    pillar: 'fitness',
    funStatKey: 'elevation',
  },
  {
    level: 50,
    xpRequired: xpForLevel(50),
    type: 'Fun Info Segment',
    title: 'Hall of Momentum: Century Club',
    description: 'Permanent Obsidian & Gold theme unlock and Founder Crest on your Hero Ring.',
    viewTarget: 'settings',
  },
];

export const SIDE_QUESTS = [
  {
    title: 'Hydration Reset',
    detail: 'Drink a full glass of water before checking your phone again.',
  },
  {
    title: 'Two-Minute Clear',
    detail: 'Clear one cluttered surface on your desk or kitchen counter.',
  },
  {
    title: 'Posture Check',
    detail: 'Stand tall, roll your shoulders back, and hold a 60-second stretch.',
  },
  {
    title: 'Zero-Tab Sprint',
    detail: 'Close every unused browser tab before starting your next task.',
  },
  {
    title: 'Reach Out',
    detail: 'Send one genuine thank-you or check-in message to someone you appreciate.',
  },
  {
    title: 'Sunlight Step',
    detail: 'Step outside for 5 minutes of daylight without headphones.',
  },
  {
    title: 'Tomorrow Prep',
    detail: 'Lay out your workout clothes or top priority note for tomorrow morning.',
  },
];

export const GRATITUDE_LOOT_PROMPTS = [
  {
    rarity: 'Rare Drop',
    prompt: 'Name one tiny inconvenience that actually protected or taught you something today.',
  },
  {
    rarity: 'Epic Reflection',
    prompt: 'Who quietly made your week easier, and what specifically did they do?',
  },
  {
    rarity: 'Golden Memory',
    prompt: 'What skill or habit do you have now that your past self would be proud of?',
  },
  {
    rarity: 'Mythic Insight',
    prompt: 'What simple moment today felt completely peaceful, even for 30 seconds?',
  },
  {
    rarity: 'Rare Drop',
    prompt: 'What piece of your daily environment are you most thankful to have right now?',
  },
];

export function getDailySideQuest(dateKey: string) {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) % 997;
  }
  return SIDE_QUESTS[hash % SIDE_QUESTS.length];
}

export function getDailyLootPrompt(dateKey: string) {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 37 + dateKey.charCodeAt(i)) % 997;
  }
  return GRATITUDE_LOOT_PROMPTS[hash % GRATITUDE_LOOT_PROMPTS.length];
}

export function getNextUnlock(currentLevel: number): RoadmapMilestone | null {
  return ROADMAP_MILESTONES.find((m) => m.level > currentLevel) ?? null;
}

export interface LifetimeAggregates {
  totalDaysLogged: number;
  totalPushups: number;
  totalFocusMin: number;
  totalKm: number;
  totalCalBurn: number;
  zeroSpendDays: number;
  underBudgetDays: number;
  estimatedCadSaved: number;
  bestDayXp: number;
  bestDayDate: string;
  bestPushupsDay: number;
  bestFocusDayMin: number;
  bestWeekXp: number;
  longestStreak: number;
  currentStreak: number;
  perfectFourPillarDays: number;
  noSpendWeekends: number;
  pillarTotals: Record<Pillar, number>;
  avg7dXp: number;
  last30dPillarActiveDays: Record<Pillar, number>;
  positiveJournalDays: Array<{ date: string; day: DayRecord }>;
}

export function computeLifetimeAggregates(
  store: MomentumStore,
  activeLevel: number
): LifetimeAggregates {
  const entries = Object.entries(store.days).sort((a, b) => a[0].localeCompare(b[0]));
  const limit = Math.max(1, Number(store.goals.cad || 35));

  let totalDaysLogged = 0;
  let totalPushups = 0;
  let totalFocusMin = 0;
  let totalKm = 0;
  let totalCalBurn = 0;
  let zeroSpendDays = 0;
  let underBudgetDays = 0;
  let estimatedCadSaved = 0;
  let bestDayXp = 0;
  let bestDayDate = '';
  let bestPushupsDay = 0;
  let bestFocusDayMin = 0;
  let perfectFourPillarDays = 0;

  const pillarTotals: Record<Pillar, number> = {
    finance: 0,
    fitness: 0,
    mindfulness: 0,
    focus: 0,
  };

  const positiveJournalDays: Array<{ date: string; day: DayRecord }> = [];
  const dayXpMap: Record<string, number> = {};

  for (const [date, d] of entries) {
    const bd = calcDayXPBreakdown(d, activeLevel, limit, store.customAction.xp);
    dayXpMap[date] = bd.totalXp;

    if (bd.totalXp > 0 || d.cad > 0 || d.km > 0 || d.calBurn > 0) {
      totalDaysLogged++;
    }
    const reps = Number(d.pushups || (d.pushupSets || 0) * 10);
    const focusM = Number(d.focusMin || (d.focusBlocks || 0) * 15);
    totalPushups += reps;
    totalFocusMin += focusM;
    totalKm += Number(d.km || 0);
    totalCalBurn += Number(d.calBurn || 0);

    if (d.zeroSpendLocked && Number(d.cad || 0) === 0) {
      zeroSpendDays++;
      estimatedCadSaved += limit;
    } else if (Number(d.cad || 0) > 0 && Number(d.cad) <= limit) {
      underBudgetDays++;
      estimatedCadSaved += Math.max(0, limit - Number(d.cad));
    }

    if (bd.totalXp > bestDayXp) {
      bestDayXp = bd.totalXp;
      bestDayDate = date;
    }
    if (reps > bestPushupsDay) bestPushupsDay = reps;
    if (focusM > bestFocusDayMin) bestFocusDayMin = focusM;
    if (bd.allFourPillarsHit) perfectFourPillarDays++;

    pillarTotals.finance += bd.pillars.finance.earnedXp;
    pillarTotals.fitness += bd.pillars.fitness.earnedXp;
    pillarTotals.mindfulness += bd.pillars.mindfulness.earnedXp;
    pillarTotals.focus += bd.pillars.focus.earnedXp;

    const avgMood = ((d.morningMood || 3) + (d.nightMood || 3)) / 2;
    const hasNotes = Boolean(
      (d.nightGood && d.nightGood.trim()) ||
        (d.freeJournal && d.freeJournal.trim()) ||
        (d.grats && d.grats.some((g) => g.trim()))
    );
    if (hasNotes && (avgMood >= 3.5 || (d.nightHappy || 0) >= 7)) {
      positiveJournalDays.push({ date, day: d });
    }
  }

  // Current streak
  let currentStreak = 0;
  for (let i = 0; i < 365; i++) {
    const k = dateOffset(-i);
    if ((dayXpMap[k] || 0) > 0) {
      currentStreak++;
    } else if (i > 0) {
      break;
    }
  }

  // Longest streak & best 7-day window
  let longestStreak = currentStreak;
  let running = 0;
  const activeDates = Object.keys(dayXpMap)
    .filter((k) => dayXpMap[k] > 0)
    .sort();
  for (let i = 0; i < activeDates.length; i++) {
    if (i === 0) {
      running = 1;
    } else {
      const prev = new Date(activeDates[i - 1] + 'T12:00:00');
      const curr = new Date(activeDates[i] + 'T12:00:00');
      const diffDays = Math.round((curr.getTime() - prev.getTime()) / 86400000);
      running = diffDays === 1 ? running + 1 : 1;
    }
    if (running > longestStreak) longestStreak = running;
  }

  let bestWeekXp = 0;
  let sum7d = 0;
  for (let i = 0; i < 7; i++) {
    sum7d += dayXpMap[dateOffset(-i)] || 0;
  }
  bestWeekXp = sum7d;
  for (const [date] of entries) {
    let win = 0;
    const base = new Date(date + 'T12:00:00');
    for (let j = 0; j < 7; j++) {
      const d2 = new Date(base);
      d2.setDate(d2.getDate() - j);
      win += dayXpMap[d2.toISOString().slice(0, 10)] || 0;
    }
    if (win > bestWeekXp) bestWeekXp = win;
  }

  // Last 30 days pillar active counts & No-Spend weekends
  const last30dPillarActiveDays: Record<Pillar, number> = {
    finance: 0,
    fitness: 0,
    mindfulness: 0,
    focus: 0,
  };
  let noSpendWeekends = 0;
  const checkedSundays = new Set<string>();

  for (let i = 0; i < 30; i++) {
    const key = dateOffset(-i);
    const d = store.days[key];
    if (d) {
      const bd = calcDayXPBreakdown(d, activeLevel, limit, store.customAction.xp);
      (['finance', 'fitness', 'mindfulness', 'focus'] as Pillar[]).forEach((p) => {
        if (bd.pillars[p].earnedXp > 0) last30dPillarActiveDays[p]++;
      });
    }
  }

  // Count completed Sat+Sun zero-spend pairs across all history
  for (const [date, d] of entries) {
    const dt = new Date(date + 'T12:00:00');
    if (dt.getDay() === 0 && !checkedSundays.has(date)) {
      checkedSundays.add(date);
      const satDate = new Date(dt);
      satDate.setDate(satDate.getDate() - 1);
      const satKey = satDate.toISOString().slice(0, 10);
      const sat = store.days[satKey];
      const sunZero = d.zeroSpendLocked && Number(d.cad || 0) === 0;
      const satZero = sat && sat.zeroSpendLocked && Number(sat.cad || 0) === 0;
      if (sunZero && satZero) noSpendWeekends++;
    }
  }

  return {
    totalDaysLogged,
    totalPushups,
    totalFocusMin,
    totalKm,
    totalCalBurn,
    zeroSpendDays,
    underBudgetDays,
    estimatedCadSaved,
    bestDayXp,
    bestDayDate,
    bestPushupsDay,
    bestFocusDayMin,
    bestWeekXp,
    longestStreak,
    currentStreak,
    perfectFourPillarDays,
    noSpendWeekends,
    pillarTotals,
    avg7dXp: sum7d / 7,
    last30dPillarActiveDays,
    positiveJournalDays,
  };
}

export function getFunStatDisplay(
  funStatKey: string,
  agg: LifetimeAggregates,
  store: MomentumStore
): { headline: string; detail: string } {
  const userKg = Number(store.goals.kg || 78);
  switch (funStatKey) {
    case 'pushupsWeight': {
      const kgLifted = Math.round(agg.totalPushups * userKg * 0.64);
      const civics = (kgLifted / 1300).toFixed(2);
      const pianos = (kgLifted / 480).toFixed(1);
      return {
        headline: `${kgLifted.toLocaleString()} kg lifted`,
        detail:
          kgLifted >= 1300
            ? `Equivalent to lifting ${civics} Honda Civics (${agg.totalPushups.toLocaleString()} total push-ups).`
            : `${pianos} grand pianos lifted so far — ${Math.max(0, 1300 - kgLifted).toLocaleString()} kg to lift a Honda Civic!`,
      };
    }
    case 'focusBooks': {
      const hours = agg.totalFocusMin / 60;
      const books = (hours / 6).toFixed(1);
      return {
        headline: `${books} books worth of focus`,
        detail: `${hours.toFixed(1)} deep focus hours logged (1 average book ≈ 6 focused hours).`,
      };
    }
    case 'cadSaved': {
      const lattes = Math.floor(agg.estimatedCadSaved / 6);
      const trips = (agg.estimatedCadSaved / 250).toFixed(1);
      return {
        headline: `$${Math.round(agg.estimatedCadSaved).toLocaleString()} CAD saved`,
        detail: `Equals ${lattes} café lattes or ${trips} weekend getaways from ${agg.zeroSpendDays} Zero-Spend days.`,
      };
    }
    case 'canadaRun': {
      const stops = [
        { name: 'Vancouver', km: 0 },
        { name: 'Whistler', km: 120 },
        { name: 'Banff', km: 850 },
        { name: 'Calgary', km: 975 },
        { name: 'Winnipeg', km: 2300 },
        { name: 'Toronto', km: 4400 },
        { name: 'Montreal', km: 4950 },
        { name: 'Halifax', km: 6200 },
        { name: "St. John's", km: 7400 },
      ];
      const nextStop = stops.find((s) => s.km > agg.totalKm) || stops[stops.length - 1];
      const pctCanada = Math.min(100, (agg.totalKm / 7400) * 100).toFixed(1);
      return {
        headline: `${agg.totalKm.toFixed(1)} km across Canada`,
        detail: `${pctCanada}% of the Trans-Canada route — ${Math.max(0, nextStop.km - agg.totalKm).toFixed(0)} km to ${nextStop.name}.`,
      };
    }
    case 'pizzaBurn': {
      const slices = Math.floor(agg.totalCalBurn / 285);
      const marathons = (agg.totalCalBurn / 2600).toFixed(1);
      return {
        headline: `${slices.toLocaleString()} pizza slices burned`,
        detail: `${agg.totalCalBurn.toLocaleString()} kcal lifetime burn (${marathons} marathon equivalents).`,
      };
    }
    case 'hallOfFame': {
      return {
        headline: `Best Day: +${agg.bestDayXp} XP`,
        detail: `Longest streak: ${agg.longestStreak}d · Top week: ${agg.bestWeekXp.toLocaleString()} XP · Best push-ups day: ${agg.bestPushupsDay}.`,
      };
    }
    case 'skillHours': {
      const hrs = agg.totalFocusMin / 60;
      const stage =
        hrs >= 1000
          ? 'Mastery Tier'
          : hrs >= 100
          ? 'Proficient Tier'
          : hrs >= 20
          ? 'Competent Tier (20h rule passed)'
          : `${Math.max(0, 20 - hrs).toFixed(1)}h to First Skill (20h rule)`;
      return {
        headline: `${hrs.toFixed(1)} skill hours`,
        detail: `${stage} · ${agg.totalFocusMin.toLocaleString()} total deep focus minutes.`,
      };
    }
    case 'skyscrapers': {
      const meters = agg.totalPushups * 0.45;
      const cnTowers = (meters / 553).toFixed(2);
      return {
        headline: `${meters.toFixed(0)} m vertical reps`,
        detail: `Stacked push-up displacement equals ${cnTowers}× the CN Tower (553 m).`,
      };
    }
    case 'savingsGoal': {
      const target = Math.max(1, store.goals.savingsGoalCad || 1500);
      const pct = Math.min(100, Math.round((agg.estimatedCadSaved / target) * 100));
      return {
        headline: `${pct}% toward ${store.goals.savingsGoalLabel || 'Savings Goal'}`,
        detail: `$${Math.round(agg.estimatedCadSaved).toLocaleString()} / $${target.toLocaleString()} CAD saved.`,
      };
    }
    case 'universityDegrees': {
      const hrs = agg.totalFocusMin / 60;
      const courses = (hrs / 45).toFixed(2);
      return {
        headline: `${courses} university courses`,
        detail: `${hrs.toFixed(1)} focus hours logged (45h = 1 full 3-credit course).`,
      };
    }
    case 'elevation': {
      const elevM = Math.round(agg.totalKm * 12 + agg.totalPushups * 0.45);
      const everestPct = Math.min(100, (elevM / 8849) * 100).toFixed(1);
      return {
        headline: `${elevM.toLocaleString()} m climbed`,
        detail: `${everestPct}% of Mount Everest (8,849 m) combined run grade & vertical reps.`,
      };
    }
    case 'timeCapsule': {
      return {
        headline: `${agg.positiveJournalDays.length} happy days archived`,
        detail:
          agg.positiveJournalDays.length > 0
            ? 'Open the Journal tab to pull a random Time Capsule reflection.'
            : 'Log a Morning, Night, or Journal note to build your Time Capsule.',
      };
    }
    case 'annualWrapped': {
      return {
        headline: `${agg.totalDaysLogged} active days this year`,
        detail: 'Tap to open your interactive Annual Life Wrapped summary.',
      };
    }
    default:
      return { headline: 'Unlocked', detail: 'Active in your Momentum workspace.' };
  }
}
