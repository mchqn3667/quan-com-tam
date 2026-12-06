import { ExpansionLevel } from './expansions';
import { FurnitureId } from './furniture';
import { IngredientId } from './menu';

export const XP_REWARDS = {
  servePlate: 15,
  serveSpecialOrDrinkBonus: 25,
  goldenPorkPickup: 5,
  cleanTable: 5,
  completeDay: 50,
} as const;

export const EXPANSION_LEVEL_REQUIREMENTS: Record<ExpansionLevel, number> = {
  1: 1,
  2: 2,
  3: 4,
  4: 6,
};

export interface OwnerLevelReward {
  level: number;
  cashBonus: number;
  giftFurniture?: {
    id: FurnitureId;
    name: string;
    quantity: number;
  };
  giftIngredients?: {
    items: Partial<Record<IngredientId, number>>;
    label: string;
  };
  unlockText?: string;
}

/** XP required to advance from `level` -> `level + 1` */
export function getXpRequiredForLevel(level: number): number {
  const safeLv = Math.max(1, Math.floor(level));
  if (safeLv === 1) return 120;
  if (safeLv === 2) return 240;
  if (safeLv === 3) return 380;
  if (safeLv === 4) return 540;
  if (safeLv === 5) return 720;
  return 720 + (safeLv - 5) * 220;
}

export function getRewardForLevel(targetLevel: number): OwnerLevelReward {
  if (targetLevel === 2) {
    return {
      level: 2,
      cashBonus: 300_000,
      unlockText: 'Mở khóa tính năng Mở rộng Quán Cấp 2 (Sân Vỉa Hè 16×11)',
      giftFurniture: {
        id: 'table_inox',
        name: 'Bàn inox 4 chỗ',
        quantity: 1,
      },
    };
  }
  if (targetLevel === 3) {
    return {
      level: 3,
      cashBonus: 500_000,
      giftFurniture: {
        id: 'lantern_gold',
        name: 'Đèn lồng vàng ấm (+15 Thẩm mỹ)',
        quantity: 1,
      },
    };
  }
  if (targetLevel === 4) {
    return {
      level: 4,
      cashBonus: 800_000,
      unlockText: 'Mở khóa Mở rộng Quán Cấp 3 (Quầy Shipper Riêng 20×13)',
      giftFurniture: {
        id: 'saigon_poster',
        name: 'Tranh Sài Gòn xưa (+10 Thẩm mỹ)',
        quantity: 1,
      },
    };
  }

  const cashBonus = 500_000 * (targetLevel - 2);
  if (targetLevel === 5) {
    return {
      level: 5,
      cashBonus,
      giftFurniture: {
        id: 'table_vintage',
        name: 'Bàn gỗ Sài Gòn xưa (+15% tip bàn)',
        quantity: 1,
      },
    };
  }
  if (targetLevel === 6) {
    return {
      level: 6,
      cashBonus,
      unlockText: 'Mở khóa Đại Sảnh Cơm Tấm Sài Gòn (Cấp 4 · 24×15)',
      giftFurniture: {
        id: 'altar_than_tai',
        name: 'Bàn thờ Ông Địa - Thần Tài (+25 Thẩm mỹ · +5% tip)',
        quantity: 1,
      },
    };
  }

  // Level 7+ alternating premium decor or wholesale ingredient bundle
  if (targetLevel % 2 === 1) {
    return {
      level: targetLevel,
      cashBonus,
      giftIngredients: {
        items: { com: 15, suon: 15, bi: 10, cha: 10, opla: 10, canh_rau: 12 },
        label: 'Gói nguyên liệu Đại Tiệc (+15 Gạo & Sườn, +10 Bì/Chả/Trứng, +12 Canh)',
      },
    };
  }

  return {
    level: targetLevel,
    cashBonus,
    giftFurniture: {
      id: 'neon_sign',
      name: 'Đèn Neon Cơm Tấm (+35 Thẩm mỹ)',
      quantity: 1,
    },
  };
}

export function applyOwnerXpGain(
  currentLevel: number,
  currentXp: number,
  gainedXp: number,
): {
  nextLevel: number;
  nextXp: number;
  rewards: OwnerLevelReward[];
} {
  let lv = Math.max(1, Math.floor(currentLevel));
  let xp = Math.max(0, Math.floor(currentXp) + Math.max(0, Math.floor(gainedXp)));
  const rewards: OwnerLevelReward[] = [];

  while (xp >= getXpRequiredForLevel(lv)) {
    xp -= getXpRequiredForLevel(lv);
    lv += 1;
    rewards.push(getRewardForLevel(lv));
  }

  return {
    nextLevel: lv,
    nextXp: xp,
    rewards,
  };
}
