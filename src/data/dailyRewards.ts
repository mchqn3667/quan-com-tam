import { CAT_SKIN_CATALOG, CatSkinId } from './catSkins';
import { DRINK_IDS, DrinkId, IngredientId } from './menu';

export interface DailyLoginState {
  currentStreak: number;
  bestStreak: number;
  totalClaimedDays: number;
  lastClaimDate: string | null; // 'YYYY-MM-DD' local date
  freezeShields: number; // 0..2
  claimedMilestones: number[];
}

export interface DailyMilestoneBonus {
  day: number;
  cash: number;
  xp: number;
  title: string;
}

export interface DailyRewardDefinition {
  day: number;
  weekNumber: number; // 1-based
  weekIndex: number; // 0-based
  dayInWeek: number; // 1..7
  multiplier: number;
  kind: 'cash' | 'market_pack' | 'cash_xp' | 'mega_pack' | 'weekly_skin';
  shortTitle: string;
  cash: number;
  xp: number;
  ingredients?: Partial<Record<IngredientId, number>>;
  drinks?: Partial<Record<DrinkId, number>>;
  isWeeklySkinReward: boolean;
  fallbackCash: number;
  fallbackXp: number;
  grantsShield: boolean;
  milestone: DailyMilestoneBonus | null;
}

export interface DailyLoginEvaluation {
  todayKey: string;
  canClaimToday: boolean;
  effectiveStreak: number;
  nextClaimDay: number;
  willConsumeShield: boolean;
  shieldSavedStreak: number | null;
  wasBroken: boolean;
}

export interface StreakTierVisual {
  label: string;
  badgeBg: string;
  badgeText: string;
  borderColor: string;
  flameColor: string;
  sparkle: boolean;
}

export const MAX_FREEZE_SHIELDS = 2;

export function createInitialDailyLoginState(): DailyLoginState {
  return {
    currentStreak: 0,
    bestStreak: 0,
    totalClaimedDays: 0,
    lastClaimDate: null,
    freezeShields: 0,
    claimedMilestones: [],
  };
}

/** Local calendar date key in 'YYYY-MM-DD' format */
export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isValidDateKey(val: unknown): val is string {
  return typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val);
}

/** Whole calendar days between two 'YYYY-MM-DD' keys (DST-safe via UTC midnight) */
export function getLocalDaysBetween(fromKey: string, toKey: string): number {
  const [fy, fm, fd] = fromKey.split('-').map(Number);
  const [ty, tm, td] = toKey.split('-').map(Number);
  const fromUtc = Date.UTC(fy, fm - 1, fd);
  const toUtc = Date.UTC(ty, tm - 1, td);
  return Math.round((toUtc - fromUtc) / 86_400_000);
}

export function evaluateDailyLoginStatus(
  state: DailyLoginState,
  todayKey: string = getLocalDateKey(),
): DailyLoginEvaluation {
  if (!state.lastClaimDate || !isValidDateKey(state.lastClaimDate)) {
    return {
      todayKey,
      canClaimToday: true,
      effectiveStreak: 0,
      nextClaimDay: 1,
      willConsumeShield: false,
      shieldSavedStreak: null,
      wasBroken: false,
    };
  }

  const diff = getLocalDaysBetween(state.lastClaimDate, todayKey);
  if (diff <= 0) {
    return {
      todayKey,
      canClaimToday: false,
      effectiveStreak: state.currentStreak,
      nextClaimDay: state.currentStreak + 1,
      willConsumeShield: false,
      shieldSavedStreak: null,
      wasBroken: false,
    };
  }

  if (diff === 1) {
    return {
      todayKey,
      canClaimToday: true,
      effectiveStreak: state.currentStreak,
      nextClaimDay: state.currentStreak + 1,
      willConsumeShield: false,
      shieldSavedStreak: null,
      wasBroken: false,
    };
  }

  if (diff === 2 && state.freezeShields > 0 && state.currentStreak > 0) {
    return {
      todayKey,
      canClaimToday: true,
      effectiveStreak: state.currentStreak,
      nextClaimDay: state.currentStreak + 1,
      willConsumeShield: true,
      shieldSavedStreak: state.currentStreak,
      wasBroken: false,
    };
  }

  return {
    todayKey,
    canClaimToday: true,
    effectiveStreak: 0,
    nextClaimDay: 1,
    willConsumeShield: false,
    shieldSavedStreak: null,
    wasBroken: state.currentStreak > 0,
  };
}

const FIXED_MILESTONES: Record<number, DailyMilestoneBonus> = {
  14: { day: 14, cash: 800_000, xp: 300, title: 'Chủ Quán Chăm Chỉ' },
  30: { day: 30, cash: 1_500_000, xp: 500, title: 'Bếp Than Bền Bỉ' },
  60: { day: 60, cash: 2_500_000, xp: 800, title: 'Cao Thủ Canh Lửa' },
  100: { day: 100, cash: 4_000_000, xp: 1200, title: 'Bếp Lửa Bất Diệt' },
  180: { day: 180, cash: 6_000_000, xp: 1800, title: 'Tượng Đài Cơm Tấm' },
  365: { day: 365, cash: 12_000_000, xp: 3000, title: 'Huyền Thoại Sài Gòn' },
};

const FIXED_MILESTONE_DAYS = [14, 30, 60, 100, 180, 365];

export function getMilestoneBonus(day: number): DailyMilestoneBonus | null {
  if (day in FIXED_MILESTONES) {
    return FIXED_MILESTONES[day];
  }
  if (day > 365 && (day - 365) % 100 === 0) {
    return {
      day,
      cash: 8_000_000,
      xp: 2000,
      title: `Huyền Thoại ${day} Ngày`,
    };
  }
  return null;
}

export function getNextMilestoneInfo(currentStreak: number): {
  targetDay: number;
  daysRemaining: number;
  includesShield: boolean;
  bonus: DailyMilestoneBonus;
} {
  let targetDay = 14;
  const foundFixed = FIXED_MILESTONE_DAYS.find((m) => m > currentStreak);
  if (foundFixed !== undefined) {
    targetDay = foundFixed;
  } else {
    const stepsAbove365 = Math.floor((currentStreak - 365) / 100) + 1;
    targetDay = 365 + stepsAbove365 * 100;
  }
  const bonus = getMilestoneBonus(targetDay) ?? FIXED_MILESTONES[14];
  return {
    targetDay,
    daysRemaining: Math.max(1, targetDay - currentStreak),
    includesShield: targetDay % 14 === 0,
    bonus,
  };
}

export function getHighestStreakTitle(bestStreak: number): string | null {
  if (bestStreak < 14) return null;
  if (bestStreak >= 365) {
    const extra = Math.floor((bestStreak - 365) / 100);
    return extra > 0
      ? `Huyền Thoại ${365 + extra * 100} Ngày`
      : FIXED_MILESTONES[365].title;
  }
  for (let i = FIXED_MILESTONE_DAYS.length - 1; i >= 0; i--) {
    const d = FIXED_MILESTONE_DAYS[i];
    if (bestStreak >= d) return FIXED_MILESTONES[d].title;
  }
  return null;
}

function roundTo10k(amount: number): number {
  return Math.round(amount / 10_000) * 10_000;
}

function distributeDrinks(totalCount: number): Partial<Record<DrinkId, number>> {
  const result: Partial<Record<DrinkId, number>> = {};
  const base = Math.floor(totalCount / DRINK_IDS.length);
  let rem = totalCount % DRINK_IDS.length;
  for (const id of DRINK_IDS) {
    result[id] = base + (rem > 0 ? 1 : 0);
    if (rem > 0) rem -= 1;
  }
  return result;
}

/**
 * Generates endless daily rewards for any positive streak day (1..infinity).
 */
export function getDailyRewardForDay(day: number): DailyRewardDefinition {
  const safeDay = Math.max(1, Math.floor(day));
  const weekIndex = Math.floor((safeDay - 1) / 7);
  const weekNumber = weekIndex + 1;
  const dayInWeek = ((safeDay - 1) % 7) + 1;
  const multiplier = Number(Math.min(2.5, 1 + weekIndex * 0.1).toFixed(2));
  const grantsShield = safeDay % 14 === 0;
  const milestone = getMilestoneBonus(safeDay);

  if (dayInWeek === 1) {
    const cash = roundTo10k(150_000 * multiplier);
    return {
      day: safeDay,
      weekNumber,
      weekIndex,
      dayInWeek,
      multiplier,
      kind: 'cash',
      shortTitle: `${Math.round(cash / 1000)}k`,
      cash,
      xp: 0,
      isWeeklySkinReward: false,
      fallbackCash: 0,
      fallbackXp: 0,
      grantsShield,
      milestone,
    };
  }

  if (dayInWeek === 2) {
    const suonQty = 15 + Math.min(15, weekIndex * 2);
    const sideQty = 10 + Math.min(10, weekIndex);
    return {
      day: safeDay,
      weekNumber,
      weekIndex,
      dayInWeek,
      multiplier,
      kind: 'market_pack',
      shortTitle: 'Chợ Sáng',
      cash: 0,
      xp: 0,
      ingredients: {
        suon: suonQty,
        bi: sideQty,
        cha: sideQty,
        opla: sideQty,
      },
      drinks: distributeDrinks(sideQty),
      isWeeklySkinReward: false,
      fallbackCash: 0,
      fallbackXp: 0,
      grantsShield,
      milestone,
    };
  }

  if (dayInWeek === 3) {
    const cash = roundTo10k(250_000 * multiplier);
    const xp = Math.round(150 * multiplier);
    return {
      day: safeDay,
      weekNumber,
      weekIndex,
      dayInWeek,
      multiplier,
      kind: 'cash_xp',
      shortTitle: `${Math.round(cash / 1000)}k + ${xp}XP`,
      cash,
      xp,
      isWeeklySkinReward: false,
      fallbackCash: 0,
      fallbackXp: 0,
      grantsShield,
      milestone,
    };
  }

  if (dayInWeek === 4) {
    const cash = roundTo10k(400_000 * multiplier);
    return {
      day: safeDay,
      weekNumber,
      weekIndex,
      dayInWeek,
      multiplier,
      kind: 'cash',
      shortTitle: `${Math.round(cash / 1000)}k`,
      cash,
      xp: 0,
      isWeeklySkinReward: false,
      fallbackCash: 0,
      fallbackXp: 0,
      grantsShield,
      milestone,
    };
  }

  if (dayInWeek === 5) {
    const suonQty = 25 + Math.min(20, weekIndex * 3);
    const sideQty = 15 + Math.min(12, weekIndex * 2);
    const xp = Math.round(250 * multiplier);
    return {
      day: safeDay,
      weekNumber,
      weekIndex,
      dayInWeek,
      multiplier,
      kind: 'mega_pack',
      shortTitle: `Kho Đầy + ${xp}XP`,
      cash: 0,
      xp,
      ingredients: {
        com: sideQty,
        suon: suonQty,
        bi: sideQty,
        cha: sideQty,
        opla: sideQty,
        canh_rau: sideQty,
      },
      drinks: distributeDrinks(sideQty),
      isWeeklySkinReward: false,
      fallbackCash: 0,
      fallbackXp: 0,
      grantsShield,
      milestone,
    };
  }

  if (dayInWeek === 6) {
    const cash = roundTo10k(650_000 * multiplier);
    return {
      day: safeDay,
      weekNumber,
      weekIndex,
      dayInWeek,
      multiplier,
      kind: 'cash',
      shortTitle: `${Math.round(cash / 1000)}k`,
      cash,
      xp: 0,
      isWeeklySkinReward: false,
      fallbackCash: 0,
      fallbackXp: 0,
      grantsShield,
      milestone,
    };
  }

  // Day 7 (Weekly Milestone ★ — Days 7, 14, 21, 28...)
  return {
    day: safeDay,
    weekNumber,
    weekIndex,
    dayInWeek: 7,
    multiplier,
    kind: 'weekly_skin',
    shortTitle: 'Skin Mèo ★',
    cash: 0,
    xp: 0,
    isWeeklySkinReward: true,
    fallbackCash: roundTo10k(1_200_000 * multiplier),
    fallbackXp: Math.round(500 * multiplier),
    grantsShield,
    milestone,
  };
}

/**
 * Picks an unowned Cat Skin for Day 7 weekly rewards, prioritizing 'pastel' and 'fluffy' breeds.
 */
export function pickFreeRewardCatSkin(unlockedSkins: string[]): CatSkinId | null {
  const locked = CAT_SKIN_CATALOG.filter((s) => !unlockedSkins.includes(s.id));
  if (locked.length === 0) return null;

  const preferred = locked.filter(
    (s) => s.rarity === 'pastel' || s.rarity === 'fluffy',
  );
  const pool = preferred.length > 0 ? preferred : locked;
  return pool[0].id;
}

export function getStreakTierVisual(streak: number): StreakTierVisual {
  if (streak >= 100) {
    return {
      label: 'Vàng Kim',
      badgeBg: 'bg-gradient-to-r from-[#FEF08A] via-[#FDE047] to-[#FBBF24]',
      badgeText: 'text-[#713F12]',
      borderColor: 'border-[#CA8A04]',
      flameColor: '#CA8A04',
      sparkle: true,
    };
  }
  if (streak >= 30) {
    return {
      label: 'Tím Huyền',
      badgeBg: 'bg-[#EDE9FE]',
      badgeText: 'text-[#6D28D9]',
      borderColor: 'border-[#8B5CF6]',
      flameColor: '#7C3AED',
      sparkle: false,
    };
  }
  if (streak >= 14) {
    return {
      label: 'Xanh Ngọc',
      badgeBg: 'bg-[#CCFBF1]',
      badgeText: 'text-[#0F766E]',
      borderColor: 'border-[#14B8A6]',
      flameColor: '#0D9488',
      sparkle: false,
    };
  }
  if (streak >= 7) {
    return {
      label: 'Hồng Phấn',
      badgeBg: 'bg-[#FCE7F3]',
      badgeText: 'text-[#BE185D]',
      borderColor: 'border-[#F472B6]',
      flameColor: '#DB2777',
      sparkle: false,
    };
  }
  return {
    label: 'Lửa Ấm',
    badgeBg: 'bg-[#FFEDD5]',
    badgeText: 'text-[#C2410C]',
    borderColor: 'border-[#FB923C]',
    flameColor: '#EA580C',
    sparkle: false,
  };
}
