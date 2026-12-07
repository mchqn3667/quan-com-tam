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
  | 'ban_co'
  | 'lang_dai_hoc'
  | 'hang_xanh'
  | 'phan_xich_long'
  | 'vinh_khanh'
  | 'cho_lon'
  | 'phu_my_hung'
  | 'ben_thanh';

export const STARTER_BRANCH_ID: BranchId = 'ban_co';

export type FloorTheme =
  | 'gach_bong'
  | 'ceramic_modern'
  | 'granite_gold'
  | 'wood_luxury';

export interface BranchDefinition {
  id: BranchId;
  order: number;
  name: string;
  shortPinName: string;
  district: string;
  tagline: string;
  perkBadge: string;
  perkDetail: string;
  signboardTitle: string;
  unlockCost: number;
  minLevel: number;
  minBranchesUnlocked: number;
  minReputation: number;
  minAmbiance?: number;
  baseRent: number;
  priceMultiplier: number;
  trafficMultiplier: number;
  shipperMultiplier: number;
  specialComboBonus: number;
  /** Làng Đại Học: high iced tea & regular combo rate, lunch student rush */
  icedTeaRegularBias?: boolean;
  /** Ngã Tư Hàng Xanh: extra shipper multiplier during peak hours */
  peakShipperBonus?: number;
  /** Phan Xích Long: +20% tip multiplier when branch Ambiance >= 50 */
  highAmbianceTipBonus?: number;
  /** Phố Ốc Vĩnh Khánh: extra dine-in surge 17:30–21:00 */
  eveningPeakTrafficBonus?: number;
  /** Phố Ốc Vĩnh Khánh: higher cold drink order rate */
  drinkOrderChanceBonus?: number;
  /** Chợ Lớn: bonus XP per golden pork picked up */
  goldenPorkXpBonus?: number;
  floorTheme: FloorTheme;
  floorLabel: string;
  mapCoords: { x: number; y: number };
  accentColor: string;
}

export const BRANCH_MANAGER_SALARY = 400_000;

export const BRANCHES: Record<BranchId, BranchDefinition> = {
  ban_co: {
    id: 'ban_co',
    order: 1,
    name: 'Hẻm Nhỏ Quận 3 (Bàn Cờ)',
    shortPinName: 'Q3 Bàn Cờ',
    district: 'Quận 3',
    tagline: 'Khởi điểm ấm cúng',
    perkBadge: 'Thuê rẻ · Ổn định',
    perkDetail: 'Khách quen ghé đều cả ngày, chi phí mặt bằng thấp dễ tích vốn.',
    signboardTitle: 'CƠM TẤM BÀN CỜ · Q3',
    unlockCost: 0,
    minLevel: 1,
    minBranchesUnlocked: 0,
    minReputation: 1.0,
    baseRent: 150_000,
    priceMultiplier: 1.0,
    trafficMultiplier: 1.0,
    shipperMultiplier: 1.0,
    specialComboBonus: 0,
    floorTheme: 'gach_bong',
    floorLabel: 'Gạch bông Sài Gòn xưa',
    mapCoords: { x: 31, y: 45 },
    accentColor: '#C84B24',
  },
  lang_dai_hoc: {
    id: 'lang_dai_hoc',
    order: 2,
    name: 'Làng Đại Học (Thủ Đức)',
    shortPinName: 'Thủ Đức',
    district: 'TP. Thủ Đức',
    tagline: 'Phố Sinh Viên',
    perkBadge: 'Khách +35% · Trà đá',
    perkDetail: 'Đông sinh viên giờ trưa (+35% khách), tỉ lệ gọi Trà đá & Suất thường cao.',
    signboardTitle: 'CƠM TẤM LÀNG ĐẠI HỌC',
    unlockCost: 2_200_000,
    minLevel: 2,
    minBranchesUnlocked: 1,
    minReputation: 3.2,
    baseRent: 260_000,
    priceMultiplier: 1.0,
    trafficMultiplier: 1.35,
    shipperMultiplier: 1.15,
    specialComboBonus: 0,
    icedTeaRegularBias: true,
    floorTheme: 'ceramic_modern',
    floorLabel: 'Gạch men sáng thoáng',
    mapCoords: { x: 84, y: 20 },
    accentColor: '#0284C7',
  },
  hang_xanh: {
    id: 'hang_xanh',
    order: 3,
    name: 'Ngã Tư Hàng Xanh (Bình Thạnh)',
    shortPinName: 'Hàng Xanh',
    district: 'Bình Thạnh',
    tagline: 'Cửa Ngõ Giao Thông',
    perkBadge: 'Shipper bùng nổ',
    perkDetail: 'Nút giao huyết mạch — đơn Shipper công nghệ tăng vọt giờ cao điểm.',
    signboardTitle: 'CƠM TẤM HÀNG XANH',
    unlockCost: 4_200_000,
    minLevel: 3,
    minBranchesUnlocked: 2,
    minReputation: 3.5,
    baseRent: 380_000,
    priceMultiplier: 1.1,
    trafficMultiplier: 1.2,
    shipperMultiplier: 1.85,
    peakShipperBonus: 0.55,
    specialComboBonus: 0.08,
    floorTheme: 'ceramic_modern',
    floorLabel: 'Gạch men hiện đại',
    mapCoords: { x: 64, y: 34 },
    accentColor: '#0D9488',
  },
  phan_xich_long: {
    id: 'phan_xich_long',
    order: 4,
    name: 'Phan Xích Long (Phú Nhuận)',
    shortPinName: 'Phan Xích Long',
    district: 'Phú Nhuận',
    tagline: 'Phố Ẩm Thực',
    perkBadge: 'Tip +20% (Thẩm mỹ ≥50)',
    perkDetail: 'Phố ẩm thực sầm uất — thưởng thêm +20% tiền tip khi Điểm Thẩm Mỹ ≥ 50.',
    signboardTitle: 'CƠM TẤM PHAN XÍCH LONG',
    unlockCost: 6_800_000,
    minLevel: 4,
    minBranchesUnlocked: 3,
    minReputation: 3.8,
    baseRent: 550_000,
    priceMultiplier: 1.15,
    trafficMultiplier: 1.3,
    shipperMultiplier: 1.35,
    specialComboBonus: 0.15,
    highAmbianceTipBonus: 0.2,
    floorTheme: 'granite_gold',
    floorLabel: 'Đá granite vàng ấm',
    mapCoords: { x: 44, y: 22 },
    accentColor: '#D97706',
  },
  vinh_khanh: {
    id: 'vinh_khanh',
    order: 5,
    name: 'Phố Ốc Vĩnh Khánh (Quận 4)',
    shortPinName: 'Vĩnh Khánh',
    district: 'Quận 4',
    tagline: 'Phố Đêm Sôi Động',
    perkBadge: 'Đêm 17:30+ đông · Nước ngọt',
    perkDetail: 'Nhộn nhịp về đêm — cao điểm tối (17:30–21:00) cực đông khách và gọi nhiều nước ngọt.',
    signboardTitle: 'CƠM TẤM VĨNH KHÁNH · Q4',
    unlockCost: 9_500_000,
    minLevel: 5,
    minBranchesUnlocked: 4,
    minReputation: 4.0,
    baseRent: 680_000,
    priceMultiplier: 1.18,
    trafficMultiplier: 1.25,
    shipperMultiplier: 1.3,
    specialComboBonus: 0.18,
    eveningPeakTrafficBonus: 0.65,
    drinkOrderChanceBonus: 0.3,
    floorTheme: 'gach_bong',
    floorLabel: 'Gạch bông phố đêm',
    mapCoords: { x: 53, y: 73 },
    accentColor: '#EA580C',
  },
  cho_lon: {
    id: 'cho_lon',
    order: 6,
    name: 'Chợ Lớn (Quận 5)',
    shortPinName: 'Chợ Lớn',
    district: 'Quận 5',
    tagline: 'Thương Xá Lâu Đời',
    perkBadge: '+7 XP Sườn vàng',
    perkDetail: 'Khách sành ăn lâu năm — thưởng thêm +7 XP mỗi miếng sườn nướng chuẩn vàng.',
    signboardTitle: 'CƠM TẤM CHỢ LỚN · Q5',
    unlockCost: 13_000_000,
    minLevel: 6,
    minBranchesUnlocked: 5,
    minReputation: 4.2,
    baseRent: 850_000,
    priceMultiplier: 1.22,
    trafficMultiplier: 1.4,
    shipperMultiplier: 1.4,
    specialComboBonus: 0.22,
    goldenPorkXpBonus: 7,
    floorTheme: 'granite_gold',
    floorLabel: 'Đá hoa cương cổ điển',
    mapCoords: { x: 16, y: 60 },
    accentColor: '#B91C1C',
  },
  phu_my_hung: {
    id: 'phu_my_hung',
    order: 7,
    name: 'Phú Mỹ Hưng (Quận 7)',
    shortPinName: 'Phú Mỹ Hưng',
    district: 'Quận 7',
    tagline: 'Khu Đô Thị Hiện Đại',
    perkBadge: 'Giá +25% · Thẩm mỹ ≥80',
    perkDetail: 'Khu đô thị cao cấp — giá bán cơ bản +25%, yêu cầu Điểm Thẩm Mỹ ≥ 80 để khai trương.',
    signboardTitle: 'CƠM TẤM PHÚ MỸ HƯNG · Q7',
    unlockCost: 17_500_000,
    minLevel: 7,
    minBranchesUnlocked: 6,
    minReputation: 4.4,
    minAmbiance: 80,
    baseRent: 1_100_000,
    priceMultiplier: 1.25,
    trafficMultiplier: 1.45,
    shipperMultiplier: 1.5,
    specialComboBonus: 0.28,
    floorTheme: 'wood_luxury',
    floorLabel: 'Sàn gỗ đô thị mới',
    mapCoords: { x: 69, y: 84 },
    accentColor: '#2563EB',
  },
  ben_thanh: {
    id: 'ben_thanh',
    order: 8,
    name: 'Chợ Bến Thành (Quận 1)',
    shortPinName: 'Bến Thành',
    district: 'Quận 1',
    tagline: 'Biểu Tượng Trung Tâm',
    perkBadge: 'Đặc Biệt +40% · Giá x1.55',
    perkDetail: 'Trung tâm Quận 1 — du khách & dân văn phòng gọi Suất Đặc Biệt ★ dày đặc, doanh thu cao nhất chuỗi.',
    signboardTitle: 'CƠM TẤM BẾN THÀNH · Q1',
    unlockCost: 24_000_000,
    minLevel: 8,
    minBranchesUnlocked: 7,
    minReputation: 4.6,
    baseRent: 1_500_000,
    priceMultiplier: 1.55,
    trafficMultiplier: 1.75,
    shipperMultiplier: 1.7,
    specialComboBonus: 0.4,
    floorTheme: 'wood_luxury',
    floorLabel: 'Sàn gỗ Flagship Sài Gòn',
    mapCoords: { x: 47, y: 52 },
    accentColor: '#7C3AED',
  },
};

export const BRANCH_LIST: BranchDefinition[] = [
  BRANCHES.ban_co,
  BRANCHES.lang_dai_hoc,
  BRANCHES.hang_xanh,
  BRANCHES.phan_xich_long,
  BRANCHES.vinh_khanh,
  BRANCHES.cho_lon,
  BRANCHES.phu_my_hung,
  BRANCHES.ben_thanh,
];

/** Maps legacy 4-branch save IDs to the expanded 8-branch Saigon map without losing progress */
const LEGACY_BRANCH_ID_MAP: Record<string, BranchId> = {
  xom_chieu: 'ban_co',
  nguyen_trai: 'lang_dai_hoc',
  phan_xich_long: 'phan_xich_long',
  le_loi: 'ben_thanh',
  le_thanh_ton: 'ben_thanh',
};

export function normalizeBranchId(rawId: string): BranchId | null {
  if (rawId in BRANCHES) return rawId as BranchId;
  if (rawId in LEGACY_BRANCH_ID_MAP) return LEGACY_BRANCH_ID_MAP[rawId];
  return null;
}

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
    ban_co: createInitialBranchData('ban_co', true),
    lang_dai_hoc: createInitialBranchData('lang_dai_hoc', false),
    hang_xanh: createInitialBranchData('hang_xanh', false),
    phan_xich_long: createInitialBranchData('phan_xich_long', false),
    vinh_khanh: createInitialBranchData('vinh_khanh', false),
    cho_lon: createInitialBranchData('cho_lon', false),
    phu_my_hung: createInitialBranchData('phu_my_hung', false),
    ben_thanh: createInitialBranchData('ben_thanh', false),
  };
}

export function computeBranchDailyRent(
  branchId: BranchId,
  expansionLevel: ExpansionLevel,
): number {
  const branch = BRANCHES[branchId];
  const tier = getExpansionTier(expansionLevel);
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

  const eveningMult = 1 + (def.eveningPeakTrafficBonus ?? 0) * 0.35;
  const shipperBoost = 1 + Math.max(0, def.shipperMultiplier - 1) * 0.2;
  const baseDishesPerTable = 7.5 + branch.expansionLevel * 1.4;
  const demandScore =
    tables.length *
    baseDishesPerTable *
    (0.75 + def.trafficMultiplier * 0.35) *
    eveningMult *
    shipperBoost *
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

  const drinkExtraAvg = (def.drinkOrderChanceBonus ?? 0) * 8_000;
  const avgBaseOrder = 48_000 + specialComboChance * 26_000 + drinkExtraAvg;
  const avgStreetPrice =
    Math.round((avgBaseOrder * def.priceMultiplier) / 1000) * 1000;
  const revenue = servedCount * avgStreetPrice;

  const highAmbianceBonus =
    def.highAmbianceTipBonus && totalAmbiance >= 50 ? def.highAmbianceTipBonus : 0;
  const tipRate =
    0.1 +
    ambianceTiers * 0.04 +
    effects.altarTipRateBonus +
    vintageRatio * 0.06 +
    highAmbianceBonus +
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
