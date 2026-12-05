import { DailyEventInfo } from './events';
import {
  ExpansionLevel,
  GRILL_CAPACITY_TIERS,
  getExpansionTier,
} from './expansions';
import {
  PlacedFurnitureItem,
  computeShopEffects,
  createInitialPlacedFurniture,
} from './furniture';
import {
  MarketingEffectsSummary,
  calculateSpecialComboChance,
} from './marketing';
import {
  StaffMemberEntity,
  computeTotalDailyPayroll,
} from '../engine/staffAI';

export type BranchId =
  | 'xom_chieu'
  | 'nguyen_trai'
  | 'phan_xich_long'
  | 'le_loi';

export type FloorTheme =
  | 'gach_bong'
  | 'ceramic_modern'
  | 'granite_gold'
  | 'wood_luxury';

export interface BranchDefinition {
  id: BranchId;
  name: string;
  district: string;
  tagline: string;
  signboardTitle: string;
  unlockCost: number;
  minReputation: number;
  baseRent: number;
  priceMultiplier: number;
  trafficMultiplier: number;
  shipperMultiplier: number;
  specialComboBonus: number;
  floorTheme: FloorTheme;
  floorLabel: string;
  mapCoords: { x: number; y: number }; // Normalized percentage coords for Saigon stylized map
  accentColor: string;
}

export const BRANCH_MANAGER_SALARY = 400_000;

export const BRANCHES: Record<BranchId, BranchDefinition> = {
  xom_chieu: {
    id: 'xom_chieu',
    name: 'Hẻm Xóm Chiếu',
    district: 'Quận 4',
    tagline: 'Quán Khởi Nghiệp',
    signboardTitle: 'CƠM TẤM XÓM CHIẾU · Q4',
    unlockCost: 0,
    minReputation: 1.0,
    baseRent: 150_000,
    priceMultiplier: 1.0,
    trafficMultiplier: 1.0,
    shipperMultiplier: 1.0,
    specialComboBonus: 0,
    floorTheme: 'gach_bong',
    floorLabel: 'Nền gạch bông Sài Gòn cũ ấm cúng',
    mapCoords: { x: 24, y: 74 },
    accentColor: '#C84B24',
  },
  nguyen_trai: {
    id: 'nguyen_trai',
    name: 'Đường Nguyễn Trãi',
    district: 'Quận 1 – Quận 5',
    tagline: 'Phố Mua Sắm & Văn Phòng',
    signboardTitle: 'CƠM TẤM NGUYỄN TRÃI',
    unlockCost: 4_500_000,
    minReputation: 3.7,
    baseRent: 450_000,
    priceMultiplier: 1.25,
    trafficMultiplier: 1.35,
    shipperMultiplier: 1.35,
    specialComboBonus: 0.15,
    floorTheme: 'ceramic_modern',
    floorLabel: 'Nền gạch men sáng hiện đại',
    mapCoords: { x: 42, y: 54 },
    accentColor: '#0284C7',
  },
  phan_xich_long: {
    id: 'phan_xich_long',
    name: 'Đường Phan Xích Long',
    district: 'Phú Nhuận',
    tagline: 'Thiên Đường Ẩm Thực',
    signboardTitle: 'CƠM TẤM PHAN XÍCH LONG',
    unlockCost: 10_000_000,
    minReputation: 4.2,
    baseRent: 850_000,
    priceMultiplier: 1.45,
    trafficMultiplier: 1.6,
    shipperMultiplier: 1.6,
    specialComboBonus: 0.25,
    floorTheme: 'granite_gold',
    floorLabel: 'Nền đá granite vàng ấm',
    mapCoords: { x: 60, y: 30 },
    accentColor: '#D97706',
  },
  le_loi: {
    id: 'le_loi',
    name: 'Đại Lộ Lê Lợi / Thảo Điền',
    district: 'Flagship Sài Gòn',
    tagline: 'Cơm Tấm Chuẩn Cao Cấp',
    signboardTitle: 'CƠM TẤM FLAGSHIP SÀI GÒN',
    unlockCost: 22_000_000,
    minReputation: 4.6,
    baseRent: 1_500_000,
    priceMultiplier: 1.75,
    trafficMultiplier: 1.8,
    shipperMultiplier: 1.8,
    specialComboBonus: 0.4,
    floorTheme: 'wood_luxury',
    floorLabel: 'Nền gỗ sang trọng',
    mapCoords: { x: 79, y: 50 },
    accentColor: '#7C3AED',
  },
};

export const BRANCH_LIST: BranchDefinition[] = [
  BRANCHES.xom_chieu,
  BRANCHES.nguyen_trai,
  BRANCHES.phan_xich_long,
  BRANCHES.le_loi,
];

export interface BranchRuntimeData {
  branchId: BranchId;
  unlocked: boolean;
  hasManager: boolean;
  expansionLevel: ExpansionLevel;
  gridWidth: number;
  gridHeight: number;
  grillLevel: 1 | 2 | 3;
  warmingTrayLevel: 1 | 2 | 3;
  hasDoubleToppingCabinet: boolean;
  hasGenerator: boolean;
  furniture: PlacedFurnitureItem[];
  staff: StaffMemberEntity[];
  ambiancePoints: number;
}

export interface BackgroundBranchReport {
  branchId: BranchId;
  branchName: string;
  district: string;
  hasManager: boolean;
  servedCount: number;
  revenue: number;
  tips: number;
  ingredientCost: number;
  rentCost: number;
  staffSalaryCost: number;
  managerSalaryCost: number;
  netProfit: number;
}

export function createInitialBranchData(
  branchId: BranchId,
  unlocked: boolean,
): BranchRuntimeData {
  const furniture = createInitialPlacedFurniture();
  const tier = getExpansionTier(1);
  return {
    branchId,
    unlocked,
    hasManager: false,
    expansionLevel: 1,
    gridWidth: tier.gridWidth,
    gridHeight: tier.gridHeight,
    grillLevel: 1,
    warmingTrayLevel: 1,
    hasDoubleToppingCabinet: false,
    hasGenerator: false,
    furniture,
    staff: [],
    ambiancePoints: computeShopEffects(furniture).ambiancePoints,
  };
}

export function createInitialBranchesMap(): Record<BranchId, BranchRuntimeData> {
  return {
    xom_chieu: createInitialBranchData('xom_chieu', true),
    nguyen_trai: createInitialBranchData('nguyen_trai', false),
    phan_xich_long: createInitialBranchData('phan_xich_long', false),
    le_loi: createInitialBranchData('le_loi', false),
  };
}

export function computeBranchDailyRent(
  branchId: BranchId,
  expansionLevel: ExpansionLevel,
): number {
  const branch = BRANCHES[branchId];
  const tier = getExpansionTier(expansionLevel);
  // Base rent comes from branch street + incremental expansion overhead beyond Level 1 (150k)
  return branch.baseRent + (tier.dailyRent - 150_000);
}

/**
 * Calculates passive end-of-day revenue, costs & net profit for an unlocked inactive branch.
 * Requires `hasManager === true` to generate sales; otherwise stays closed and incurs rent/payroll only.
 */
export function computeBackgroundBranchReport(params: {
  branch: BranchRuntimeData;
  reputation: number;
  marketingEffects: MarketingEffectsSummary;
  dailyEvent: DailyEventInfo;
}): BackgroundBranchReport {
  const { branch, reputation, marketingEffects, dailyEvent } = params;
  const def = BRANCHES[branch.branchId];
  const tier = getExpansionTier(branch.expansionLevel);
  const effects = computeShopEffects(branch.furniture);
  const totalAmbiance = effects.ambiancePoints + tier.ambianceBonus;
  const ambianceTiers = Math.floor(totalAmbiance / 20);
  const rentCost = computeBranchDailyRent(branch.branchId, branch.expansionLevel);
  const staffSalaryCost = computeTotalDailyPayroll(branch.staff);

  if (!branch.hasManager) {
    return {
      branchId: branch.branchId,
      branchName: def.name,
      district: def.district,
      hasManager: false,
      servedCount: 0,
      revenue: 0,
      tips: 0,
      ingredientCost: 0,
      rentCost,
      staffSalaryCost,
      managerSalaryCost: 0,
      netProfit: -(rentCost + staffSalaryCost),
    };
  }

  const tables = branch.furniture.filter(
    (f) => f.type === 'table_inox' || f.type === 'table_vintage',
  );
  const vintageCount = branch.furniture.filter(
    (f) => f.type === 'table_vintage',
  ).length;
  const vintageRatio = tables.length > 0 ? vintageCount / tables.length : 0;

  const mainGrillCap =
    GRILL_CAPACITY_TIERS.find((t) => t.level === branch.grillLevel)?.capacity ?? 3;
  const extraGrills = branch.furniture.reduce((sum, f) => {
    if (f.id === 'grill-station-main') return sum;
    if (f.type === 'grill_3') return sum + 3;
    if (f.type === 'grill_1') return sum + 1;
    return sum;
  }, 0);
  const totalGrillSlots = mainGrillCap + extraGrills;

  const staffPower = branch.staff.reduce((sum, s) => sum + s.level, 0);
  const specialComboChance = calculateSpecialComboChance({
    ambianceFullToppingBonus: ambianceTiers * 0.03,
    expansionSpecialBonus: tier.specialComboBonus + def.specialComboBonus,
    marketingSpecialBonus: marketingEffects.specialComboBonus,
    reputation,
  });

  const baseDishesPerTable = 7.5 + branch.expansionLevel * 1.4;
  const demandScore =
    tables.length *
    baseDishesPerTable *
    (0.75 + def.trafficMultiplier * 0.35) *
    (1 + tier.walkInBonus) *
    (1 + ambianceTiers * 0.04) *
    (1 + staffPower * 0.07) *
    (1 + marketingEffects.customerBonus * 0.5) *
    (0.85 + (reputation - 3.0) * 0.1) *
    (dailyEvent.dineInTrafficMultiplier * 0.7 + dailyEvent.shipperTrafficMultiplier * 0.3);

  const kitchenCapacityCap = totalGrillSlots * 14 + branch.staff.length * 4;
  const servedCount = Math.max(
    6,
    Math.round(Math.min(demandScore, kitchenCapacityCap)),
  );

  const avgBaseOrder = 48_000 + specialComboChance * 26_000;
  const avgStreetPrice =
    Math.round((avgBaseOrder * def.priceMultiplier) / 1000) * 1000;
  const revenue = servedCount * avgStreetPrice;

  const tipRate =
    0.1 +
    ambianceTiers * 0.04 +
    effects.altarTipRateBonus +
    vintageRatio * 0.06 +
    marketingEffects.tipMultiplierBonus * 0.5;
  const tips = Math.round((revenue * tipRate) / 1000) * 1000;
  const ingredientCost =
    Math.round((revenue * (0.35 / def.priceMultiplier)) / 1000) * 1000;
  const managerSalaryCost = BRANCH_MANAGER_SALARY;

  const netProfit =
    revenue + tips - ingredientCost - rentCost - staffSalaryCost - managerSalaryCost;

  return {
    branchId: branch.branchId,
    branchName: def.name,
    district: def.district,
    hasManager: true,
    servedCount,
    revenue,
    tips,
    ingredientCost,
    rentCost,
    staffSalaryCost,
    managerSalaryCost,
    netProfit,
  };
}
