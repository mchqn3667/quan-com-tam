import { FurnitureId } from './furniture';
import { IngredientId } from './menu';

export type DailyQuestMetric =
  | 'plates_served'
  | 'golden_pork'
  | 'drinks_sold'
  | 'tables_cleaned'
  | 'daily_revenue'
  | 'no_burnt_pork'
  | 'special_combos'
  | 'shippers_served';

export interface DailyQuestState {
  id: string;
  metric: DailyQuestMetric;
  title: string;
  description: string;
  target: number;
  progress: number;
  completed: boolean;
  failed: boolean;
  claimed: boolean;
  rewardCash: number;
  rewardXp: number;
}

interface DailyQuestTemplate {
  metric: DailyQuestMetric;
  minOwnerLevel: number;
  build: (ownerLevel: number) => Omit<DailyQuestState, 'id' | 'progress' | 'completed' | 'failed' | 'claimed'>;
}

const DAILY_QUEST_TEMPLATES: DailyQuestTemplate[] = [
  {
    metric: 'plates_served',
    minOwnerLevel: 1,
    build: (lv) => {
      const target = Math.min(24, 8 + lv * 2);
      return {
        metric: 'plates_served',
        title: `Bán ${target} dĩa cơm tấm`,
        description: `Phục vụ đủ ${target} đơn hàng bất kỳ trong ngày hôm nay.`,
        target,
        rewardCash: 100_000 + (lv - 1) * 30_000,
        rewardXp: 45 + (lv - 1) * 10,
      };
    },
  },
  {
    metric: 'golden_pork',
    minOwnerLevel: 1,
    build: (lv) => {
      const target = Math.min(18, 6 + lv * 2);
      return {
        metric: 'golden_pork',
        title: `Nướng ${target} miếng sườn vàng`,
        description: `Gắp đúng vùng Vàng thơm vào khay giữ nóng ${target} lần.`,
        target,
        rewardCash: 120_000 + (lv - 1) * 30_000,
        rewardXp: 50 + (lv - 1) * 10,
      };
    },
  },
  {
    metric: 'drinks_sold',
    minOwnerLevel: 1,
    build: (lv) => {
      const target = Math.min(14, 4 + lv);
      return {
        metric: 'drinks_sold',
        title: `Bán ${target} chai nước giải khát`,
        description: `Giao kèm nước ngọt tủ lạnh cho ${target} thực khách trong ngày.`,
        target,
        rewardCash: 110_000 + (lv - 1) * 25_000,
        rewardXp: 45 + (lv - 1) * 10,
      };
    },
  },
  {
    metric: 'tables_cleaned',
    minOwnerLevel: 1,
    build: (lv) => {
      const target = Math.min(15, 5 + lv);
      return {
        metric: 'tables_cleaned',
        title: `Dọn sạch ${target} bàn ăn`,
        description: `Giữ quán tinh tươm bằng cách dọn ${target} lượt dĩa bẩn (tự bấm hoặc nhân viên).`,
        target,
        rewardCash: 100_000 + (lv - 1) * 20_000,
        rewardXp: 40 + (lv - 1) * 10,
      };
    },
  },
  {
    metric: 'daily_revenue',
    minOwnerLevel: 1,
    build: (lv) => {
      const target = Math.min(2_400_000, 450_000 + (lv - 1) * 250_000);
      return {
        metric: 'daily_revenue',
        title: `Đạt doanh thu ${(target / 1000).toLocaleString('vi-VN')}k`,
        description: `Tổng tiền bán món trong ngày đạt từ ${(target / 1000).toLocaleString('vi-VN')}.000đ.`,
        target,
        rewardCash: Math.min(300_000, 140_000 + (lv - 1) * 35_000),
        rewardXp: 65 + (lv - 1) * 15,
      };
    },
  },
  {
    metric: 'no_burnt_pork',
    minOwnerLevel: 1,
    build: (lv) => ({
      metric: 'no_burnt_pork',
      title: 'Không làm cháy miếng sườn nào',
      description: 'Hoàn thành cả ngày làm việc (tối thiểu 3 đơn) với 0 miếng sườn cháy.',
      target: 1,
      rewardCash: Math.min(300_000, 160_000 + (lv - 1) * 30_000),
      rewardXp: 70 + (lv - 1) * 10,
    }),
  },
  {
    metric: 'special_combos',
    minOwnerLevel: 2,
    build: (lv) => {
      const target = Math.min(8, 2 + Math.floor(lv / 2));
      return {
        metric: 'special_combos',
        title: `Phục vụ ${target} Suất Đặc Biệt`,
        description: `Hoàn thành ${target} dĩa Suất Đặc Biệt Full Topping trong ngày.`,
        target,
        rewardCash: Math.min(300_000, 160_000 + (lv - 1) * 30_000),
        rewardXp: 60 + (lv - 1) * 15,
      };
    },
  },
  {
    metric: 'shippers_served',
    minOwnerLevel: 1,
    build: (lv) => {
      const target = Math.min(8, 2 + lv);
      return {
        metric: 'shippers_served',
        title: `Giao ${target} đơn Shipper`,
        description: `Phục vụ nhanh ${target} tài xế công nghệ mang đi.`,
        target,
        rewardCash: 130_000 + (lv - 1) * 25_000,
        rewardXp: 50 + (lv - 1) * 10,
      };
    },
  },
];

export function rollDailyQuests(day: number, ownerLevel: number): DailyQuestState[] {
  const eligible = DAILY_QUEST_TEMPLATES.filter((t) => ownerLevel >= t.minOwnerLevel);
  const pool = [...eligible];
  const picked: DailyQuestTemplate[] = [];

  while (picked.length < 3 && pool.length > 0) {
    const idx = Math.floor(Math.random() * pool.length);
    picked.push(pool.splice(idx, 1)[0]);
  }

  return picked.map((tpl, idx) => {
    const base = tpl.build(ownerLevel);
    return {
      ...base,
      id: `dq-${day}-${idx + 1}-${tpl.metric}`,
      progress: 0,
      completed: false,
      failed: false,
      claimed: false,
    };
  });
}

export interface CareerStats {
  totalPlatesServed: number;
  totalGoldenPork: number;
  totalDrinksSold: number;
  totalTablesCleaned: number;
  totalSpecialServed: number;
  daysCompleted: number;
  maxCashReached: number;
  maxAmbianceReached: number;
  maxBranchesUnlocked: number;
  hasHiredAllThreeRoles: boolean;
}

export function createInitialCareerStats(): CareerStats {
  return {
    totalPlatesServed: 0,
    totalGoldenPork: 0,
    totalDrinksSold: 0,
    totalTablesCleaned: 0,
    totalSpecialServed: 0,
    daysCompleted: 0,
    maxCashReached: 2_500_000,
    maxAmbianceReached: 8,
    maxBranchesUnlocked: 1,
    hasHiredAllThreeRoles: false,
  };
}

export type AchievementId =
  | 'first_plate'
  | 'plates_100'
  | 'golden_pork_50'
  | 'drinks_50'
  | 'clean_tables_40'
  | 'three_staff_roles'
  | 'ambiance_100'
  | 'millionaire_5m'
  | 'second_branch'
  | 'owner_level_5'
  | 'special_25'
  | 'week_survivor_7';

export interface AchievementDefinition {
  id: AchievementId;
  title: string;
  description: string;
  badge: string;
  target: number;
  getProgress: (ctx: {
    career: CareerStats;
    ownerLevel: number;
  }) => number;
  rewardCash: number;
  rewardXp: number;
  rewardReputation?: number;
  rewardFurniture?: {
    id: FurnitureId;
    name: string;
    quantity: number;
  };
  rewardIngredients?: Partial<Record<IngredientId, number>>;
}

export const ACHIEVEMENT_CATALOG: AchievementDefinition[] = [
  {
    id: 'first_plate',
    title: 'Dĩa Cơm Đầu Tiên',
    description: 'Phục vụ thành công dĩa cơm tấm đầu tiên cho thực khách.',
    badge: '🍛',
    target: 1,
    getProgress: ({ career }) => career.totalPlatesServed,
    rewardCash: 100_000,
    rewardXp: 35,
  },
  {
    id: 'golden_pork_50',
    title: 'Bậc Thầy Canh Lửa',
    description: 'Nướng & gắp vào khay đủ 50 miếng sườn vàng hoàn hảo.',
    badge: '🔥',
    target: 50,
    getProgress: ({ career }) => career.totalGoldenPork,
    rewardCash: 450_000,
    rewardXp: 110,
  },
  {
    id: 'drinks_50',
    title: 'Ông Chủ Tiệm Nước',
    description: 'Phục vụ tổng cộng 50 chai/ly nước ngọt giải khát.',
    badge: '🥤',
    target: 50,
    getProgress: ({ career }) => career.totalDrinksSold,
    rewardCash: 400_000,
    rewardXp: 100,
  },
  {
    id: 'clean_tables_40',
    title: 'Quán Sạch Như Lau',
    description: 'Dọn dẹp sạch sẽ tổng cộng 40 lượt bàn ăn.',
    badge: '🧹',
    target: 40,
    getProgress: ({ career }) => career.totalTablesCleaned,
    rewardCash: 320_000,
    rewardXp: 85,
    rewardReputation: 0.1,
  },
  {
    id: 'three_staff_roles',
    title: 'Sếp Tổng Điều Hành',
    description: 'Cùng lúc sở hữu đủ 3 chức vụ: Nấu nướng, Phục vụ và Dọn dẹp.',
    badge: '👥',
    target: 1,
    getProgress: ({ career }) => (career.hasHiredAllThreeRoles ? 1 : 0),
    rewardCash: 550_000,
    rewardXp: 120,
  },
  {
    id: 'ambiance_100',
    title: 'Không Gian Đẹp',
    description: 'Trang trí một chi nhánh đạt từ 100 Điểm Thẩm Mỹ trở lên.',
    badge: '✨',
    target: 100,
    getProgress: ({ career }) => career.maxAmbianceReached,
    rewardCash: 600_000,
    rewardXp: 130,
    rewardFurniture: {
      id: 'lantern_gold',
      name: 'Đèn lồng vàng ấm',
      quantity: 1,
    },
  },
  {
    id: 'special_25',
    title: 'Nghệ Nhân Full Topping',
    description: 'Phục vụ 25 phần Suất Đặc Biệt đầy đủ món kèm.',
    badge: '⭐',
    target: 25,
    getProgress: ({ career }) => career.totalSpecialServed,
    rewardCash: 700_000,
    rewardXp: 150,
  },
  {
    id: 'plates_100',
    title: 'Quán Quen Phố Thị',
    description: 'Phục vụ thành công cột mốc 100 dĩa cơm tấm toàn chuỗi.',
    badge: '🏪',
    target: 100,
    getProgress: ({ career }) => career.totalPlatesServed,
    rewardCash: 750_000,
    rewardXp: 160,
    rewardReputation: 0.1,
  },
  {
    id: 'millionaire_5m',
    title: 'Triệu Phú Sài Gòn',
    description: 'Tích lũy ngân quỹ chung chạm mốc 5.000.000đ.',
    badge: '💰',
    target: 5_000_000,
    getProgress: ({ career }) => career.maxCashReached,
    rewardCash: 600_000,
    rewardXp: 160,
  },
  {
    id: 'second_branch',
    title: 'Chuỗi Thương Hiệu',
    description: 'Mở khóa thành công chi nhánh Sài Gòn thứ 2.',
    badge: '🗺️',
    target: 2,
    getProgress: ({ career }) => career.maxBranchesUnlocked,
    rewardCash: 1_200_000,
    rewardXp: 200,
    rewardReputation: 0.15,
  },
  {
    id: 'owner_level_5',
    title: 'Vua Cơm Tấm',
    description: 'Nâng cấp Chủ Quán chạm mốc Level 5.',
    badge: '👑',
    target: 5,
    getProgress: ({ ownerLevel }) => ownerLevel,
    rewardCash: 1_500_000,
    rewardXp: 0,
    rewardReputation: 0.2,
    rewardFurniture: {
      id: 'neon_sign',
      name: 'Đèn Neon Cơm Tấm',
      quantity: 1,
    },
  },
  {
    id: 'week_survivor_7',
    title: 'Trụ Hạng 1 Tuần',
    description: 'Kinh doanh bền vững và hoàn thành 7 ngày bán hàng.',
    badge: '📅',
    target: 7,
    getProgress: ({ career }) => career.daysCompleted,
    rewardCash: 800_000,
    rewardXp: 180,
  },
];

export const ACHIEVEMENT_MAP: Record<AchievementId, AchievementDefinition> =
  Object.fromEntries(ACHIEVEMENT_CATALOG.map((a) => [a.id, a])) as Record<
    AchievementId,
    AchievementDefinition
  >;
