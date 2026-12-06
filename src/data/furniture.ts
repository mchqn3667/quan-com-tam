export type FurnitureCategory = 'kitchen_seating' | 'amenities' | 'decor';

export type FurnitureId =
  | 'table_inox'
  | 'table_vintage'
  | 'grill_1'
  | 'grill_3'
  | 'rice_cabinet'
  | 'drink_fridge'
  | 'trash'
  | 'fan'
  | 'ac'
  | 'potted_plant'
  | 'saigon_poster'
  | 'lantern_gold'
  | 'altar_than_tai'
  | 'neon_sign';

export type PlacedItemType = FurnitureId | 'door' | 'takeout_counter';

export type FurnitureRotation = 0 | 90 | 180 | 270;

export interface FurnitureDefinition {
  id: FurnitureId;
  name: string;
  category: FurnitureCategory;
  cost: number;
  baseWidth: number;
  baseHeight: number;
  description: string;
  effectSummary: string;
  ambiancePoints: number;
  patienceBonus: number;
  tipRateBonus: number;
  tableTipBonus: number;
  warmingTrayBonus: number;
  grillSlotCount: number;
  isTable?: boolean;
  wallAllowed?: boolean;
  accentColor: string;
}

export type ShopSizeTier = import('./expansions').ShopExpansionTier;
export { SHOP_EXPANSION_TIERS as SHOP_SIZE_TIERS } from './expansions';

export const FURNITURE_CATEGORIES: {
  id: FurnitureCategory;
  label: string;
  subtitle: string;
}[] = [
  {
    id: 'kitchen_seating',
    label: 'Bàn ghế & Bếp',
    subtitle: 'Tăng chỗ ngồi song song và công suất bếp',
  },
  {
    id: 'amenities',
    label: 'Tiện nghi',
    subtitle: 'Giữ quán mát mẻ, tăng kiên nhẫn thực khách',
  },
  {
    id: 'decor',
    label: 'Trang trí',
    subtitle: 'Tăng Điểm Thẩm Mỹ (mỗi 20đ cộng thêm buff)',
  },
];

export const FURNITURE_CATALOG: Record<FurnitureId, FurnitureDefinition> = {
  table_inox: {
    id: 'table_inox',
    name: 'Bàn inox',
    category: 'kitchen_seating',
    cost: 250_000,
    baseWidth: 2,
    baseHeight: 2,
    description: 'Bộ bàn inox + ghế nhựa đỏ truyền thống giúp phục vụ thêm khách song song.',
    effectSummary: '+1 chỗ ngồi phục vụ song song',
    ambiancePoints: 0,
    patienceBonus: 0,
    tipRateBonus: 0,
    tableTipBonus: 0,
    warmingTrayBonus: 0,
    grillSlotCount: 0,
    isTable: true,
    accentColor: '#94A3B8',
  },
  table_vintage: {
    id: 'table_vintage',
    name: 'Bàn gỗ Sài Gòn xưa',
    category: 'kitchen_seating',
    cost: 650_000,
    baseWidth: 2,
    baseHeight: 2,
    description: 'Bàn gỗ gõ chạm khắc hoài cổ, tạo trải nghiệm sang ấm khiến khách hào phóng hơn.',
    effectSummary: '+1 chỗ ngồi · +15% tip tại bàn',
    ambiancePoints: 0,
    patienceBonus: 0,
    tipRateBonus: 0,
    tableTipBonus: 0.15,
    warmingTrayBonus: 0,
    grillSlotCount: 0,
    isTable: true,
    accentColor: '#92400E',
  },
  grill_1: {
    id: 'grill_1',
    name: 'Bếp đơn',
    category: 'kitchen_seating',
    cost: 300_000,
    baseWidth: 1,
    baseHeight: 1,
    description: 'Lò than đơn nhỏ gọn dễ len vào các góc bếp để tăng tốc nướng sườn.',
    effectSummary: '+1 vỉ nướng sườn',
    ambiancePoints: 0,
    patienceBonus: 0,
    tipRateBonus: 0,
    tableTipBonus: 0,
    warmingTrayBonus: 0,
    grillSlotCount: 1,
    accentColor: '#EA580C',
  },
  grill_3: {
    id: 'grill_3',
    name: 'Bếp 3 vỉ',
    category: 'kitchen_seating',
    cost: 750_000,
    baseWidth: 3,
    baseHeight: 2,
    description: 'Dàn bếp than 3 vỉ công suất lớn phục vụ cao điểm buổi sáng & trưa.',
    effectSummary: '+3 vỉ nướng sườn',
    ambiancePoints: 0,
    patienceBonus: 0,
    tipRateBonus: 0,
    tableTipBonus: 0,
    warmingTrayBonus: 0,
    grillSlotCount: 3,
    accentColor: '#C2410C',
  },
  rice_cabinet: {
    id: 'rice_cabinet',
    name: 'Tủ cơm',
    category: 'kitchen_seating',
    cost: 400_000,
    baseWidth: 2,
    baseHeight: 2,
    description: 'Tủ giữ nóng cơm tấm và sườn nướng bổ sung cho khu bếp bận rộn.',
    effectSummary: '+2 sức chứa khay giữ nóng',
    ambiancePoints: 0,
    patienceBonus: 0,
    tipRateBonus: 0,
    tableTipBonus: 0,
    warmingTrayBonus: 2,
    grillSlotCount: 0,
    accentColor: '#64748B',
  },
  drink_fridge: {
    id: 'drink_fridge',
    name: 'Tủ lạnh nước ngọt',
    category: 'kitchen_seating',
    cost: 450_000,
    baseWidth: 1,
    baseHeight: 1,
    description: 'Tủ mát kính đứng trưng bày Trà đá, Nước suối, Coca, 7Up, Sprite và Sting Dâu.',
    effectSummary: '+30 sức chứa nước · +8 điểm Thẩm Mỹ',
    ambiancePoints: 8,
    patienceBonus: 0,
    tipRateBonus: 0,
    tableTipBonus: 0,
    warmingTrayBonus: 0,
    grillSlotCount: 0,
    accentColor: '#0284C7',
  },
  trash: {
    id: 'trash',
    name: 'Thùng rác',
    category: 'kitchen_seating',
    cost: 100_000,
    baseWidth: 1,
    baseHeight: 1,
    description: 'Đặt gần bếp để bấm dọn nhanh các miếng sườn lỡ tay nướng cháy.',
    effectSummary: 'Dọn nhanh sườn cháy',
    ambiancePoints: 0,
    patienceBonus: 0,
    tipRateBonus: 0,
    tableTipBonus: 0,
    warmingTrayBonus: 0,
    grillSlotCount: 0,
    accentColor: '#475569',
  },
  fan: {
    id: 'fan',
    name: 'Quạt đứng',
    category: 'amenities',
    cost: 220_000,
    baseWidth: 1,
    baseHeight: 1,
    description: 'Thổi gió mát dịu cái nắng trưa Sài Gòn, giúp thực khách đỡ sốt ruột.',
    effectSummary: '+15% kiên nhẫn khách',
    ambiancePoints: 0,
    patienceBonus: 0.15,
    tipRateBonus: 0,
    tableTipBonus: 0,
    warmingTrayBonus: 0,
    grillSlotCount: 0,
    accentColor: '#0D9488',
  },
  ac: {
    id: 'ac',
    name: 'Máy lạnh',
    category: 'amenities',
    cost: 1_500_000,
    baseWidth: 2,
    baseHeight: 1,
    description: 'Điều hòa mát rượi (gắn tường hoặc đặt sàn), giữ khách ngồi ăn thật thoải mái.',
    effectSummary: '+35% kiên nhẫn khách',
    ambiancePoints: 0,
    patienceBonus: 0.35,
    tipRateBonus: 0,
    tableTipBonus: 0,
    warmingTrayBonus: 0,
    grillSlotCount: 0,
    wallAllowed: true,
    accentColor: '#0284C7',
  },
  potted_plant: {
    id: 'potted_plant',
    name: 'Chậu cây xanh',
    category: 'decor',
    cost: 180_000,
    baseWidth: 1,
    baseHeight: 1,
    description: 'Chậu kiểng gốm đất nung xanh mướt mang lại cảm giác gần gũi, dễ chịu.',
    effectSummary: '+5 điểm Thẩm Mỹ',
    ambiancePoints: 5,
    patienceBonus: 0,
    tipRateBonus: 0,
    tableTipBonus: 0,
    warmingTrayBonus: 0,
    grillSlotCount: 0,
    accentColor: '#16A34A',
  },
  saigon_poster: {
    id: 'saigon_poster',
    name: 'Tranh Sài Gòn xưa',
    category: 'decor',
    cost: 350_000,
    baseWidth: 1,
    baseHeight: 1,
    description: 'Tranh ký họa Chợ Bến Thành & gánh cơm tấm (treo tường hoặc giá đứng).',
    effectSummary: '+10 điểm Thẩm Mỹ',
    ambiancePoints: 10,
    patienceBonus: 0,
    tipRateBonus: 0,
    tableTipBonus: 0,
    warmingTrayBonus: 0,
    grillSlotCount: 0,
    wallAllowed: true,
    accentColor: '#B45309',
  },
  lantern_gold: {
    id: 'lantern_gold',
    name: 'Đèn lồng vàng ấm',
    category: 'decor',
    cost: 500_000,
    baseWidth: 1,
    baseHeight: 1,
    description: 'Ánh sáng vàng hổ phách lung linh tô điểm không gian quán chiều tối.',
    effectSummary: '+15 điểm Thẩm Mỹ',
    ambiancePoints: 15,
    patienceBonus: 0,
    tipRateBonus: 0,
    tableTipBonus: 0,
    warmingTrayBonus: 0,
    grillSlotCount: 0,
    wallAllowed: true,
    accentColor: '#D97706',
  },
  altar_than_tai: {
    id: 'altar_than_tai',
    name: 'Bàn thờ Ông Địa - Thần Tài',
    category: 'decor',
    cost: 900_000,
    baseWidth: 1,
    baseHeight: 1,
    description: 'Nét tín ngưỡng thân thương của quán ăn Sài Gòn, cầu buôn may bán đắt.',
    effectSummary: '+25 điểm Thẩm Mỹ · +5% tỉ lệ tip',
    ambiancePoints: 25,
    patienceBonus: 0,
    tipRateBonus: 0.05,
    tableTipBonus: 0,
    warmingTrayBonus: 0,
    grillSlotCount: 0,
    accentColor: '#DC2626',
  },
  neon_sign: {
    id: 'neon_sign',
    name: 'Đèn Neon Cơm Tấm',
    category: 'decor',
    cost: 1_200_000,
    baseWidth: 2,
    baseHeight: 1,
    description: 'Bảng đèn Neon rực rỡ phong cách Sài Gòn Retro (treo tường hoặc trụ đứng).',
    effectSummary: '+35 điểm Thẩm Mỹ',
    ambiancePoints: 35,
    patienceBonus: 0,
    tipRateBonus: 0,
    tableTipBonus: 0,
    warmingTrayBonus: 0,
    grillSlotCount: 0,
    wallAllowed: true,
    accentColor: '#EC4899',
  },
};

export const FURNITURE_LIST: FurnitureDefinition[] = Object.values(FURNITURE_CATALOG);

export const BUILD_REFUND_RATE = 0.7;

export interface PlacedFurnitureItem {
  id: string;
  type: PlacedItemType;
  label: string;
  x: number;
  y: number;
  rotation: FurnitureRotation;
  purchaseCost: number;
  isMainCounter?: boolean;
  locked?: boolean;
}

export const DOG_MASCOT_AMBIANCE_BONUS = 15;

export interface ShopEffectsSummary {
  ambiancePoints: number;
  mascotAmbianceBonus: number;
  ambianceTiers: number;
  ambiancePatienceBonus: number;
  ambianceTipBonus: number;
  ambianceFullToppingBonus: number;
  amenityPatienceBonus: number;
  totalPatienceBonus: number;
  altarTipRateBonus: number;
  extraWarmingTrayCapacity: number;
  extraDrinkCapacity: number;
  tableCount: number;
  grillSlotCount: number;
}

export function getRefundAmount(item: PlacedFurnitureItem): number {
  if (item.locked || item.type === 'door' || item.type === 'takeout_counter') return 0;
  return Math.round(item.purchaseCost * BUILD_REFUND_RATE);
}

export function getItemBaseSize(
  type: PlacedItemType,
  isMainCounter?: boolean,
): { width: number; height: number } {
  if (type === 'door') return { width: 2, height: 1 };
  if (type === 'takeout_counter') return { width: 2, height: 1 };
  if (type === 'rice_cabinet' && isMainCounter) return { width: 4, height: 2 };
  const def = FURNITURE_CATALOG[type];
  return { width: def.baseWidth, height: def.baseHeight };
}

export function getRotatedDimensions(
  type: PlacedItemType,
  rotation: FurnitureRotation,
  isMainCounter?: boolean,
): { width: number; height: number } {
  const base = getItemBaseSize(type, isMainCounter);
  if (rotation === 90 || rotation === 270) {
    return { width: base.height, height: base.width };
  }
  return { width: base.width, height: base.height };
}

/**
 * Returns the seat position (continuous world coords), seat access tile (grid coords),
 * and plate position for any table item given its position and rotation.
 */
export function getTableGeometry(
  x: number,
  y: number,
  rotation: FurnitureRotation,
): {
  width: number;
  height: number;
  seatX: number;
  seatY: number;
  plateX: number;
  plateY: number;
  seatTile: { x: number; y: number };
} {
  const width = 2;
  const height = 2;

  switch (rotation) {
    case 90: // Seat on West side
      return {
        width,
        height,
        seatX: x - 0.15,
        seatY: y + 1.0,
        plateX: x + 0.9,
        plateY: y + 1.0,
        seatTile: { x: x - 1, y: y + 1 },
      };
    case 180: // Seat on North side
      return {
        width,
        height,
        seatX: x + 1.0,
        seatY: y - 0.15,
        plateX: x + 1.0,
        plateY: y + 0.9,
        seatTile: { x: x + 1, y: y - 1 },
      };
    case 270: // Seat on East side
      return {
        width,
        height,
        seatX: x + 2.15,
        seatY: y + 1.0,
        plateX: x + 1.1,
        plateY: y + 1.0,
        seatTile: { x: x + 2, y: y + 1 },
      };
    case 0:
    default: // Seat on South side (matches Phase 1 INITIAL_SHOP_LAYOUT)
      return {
        width,
        height,
        seatX: x + 1.0,
        seatY: y + 2.15,
        plateX: x + 1.0,
        plateY: y + 1.0,
        seatTile: { x: x + 1, y: y + 2 },
      };
  }
}

/**
 * Computes individual 1x1 grill slot coordinates for a grill_1 or grill_3 item.
 * Supports expanded main grill stations (3 -> 4 -> 6 slots) inside the 3x2 / 2x3 footprint.
 */
export function getGrillSlotCoords(
  type: 'grill_1' | 'grill_3',
  x: number,
  y: number,
  rotation: FurnitureRotation,
  slotCount?: number,
): { x: number; y: number }[] {
  if (type === 'grill_1') {
    return [{ x, y }];
  }

  const count = Math.max(3, Math.min(6, slotCount ?? 3));

  let ordered: { x: number; y: number }[];
  switch (rotation) {
    case 90:
      ordered = [
        { x, y },
        { x, y: y + 1 },
        { x, y: y + 2 },
        { x: x + 1, y },
        { x: x + 1, y: y + 1 },
        { x: x + 1, y: y + 2 },
      ];
      break;
    case 180:
      ordered = [
        { x, y: y + 1 },
        { x: x + 1, y: y + 1 },
        { x: x + 2, y: y + 1 },
        { x, y },
        { x: x + 1, y },
        { x: x + 2, y },
      ];
      break;
    case 270:
      ordered = [
        { x: x + 1, y },
        { x: x + 1, y: y + 1 },
        { x: x + 1, y: y + 2 },
        { x, y },
        { x, y: y + 1 },
        { x, y: y + 2 },
      ];
      break;
    case 0:
    default:
      ordered = [
        { x, y },
        { x: x + 1, y },
        { x: x + 2, y },
        { x, y: y + 1 },
        { x: x + 1, y: y + 1 },
        { x: x + 2, y: y + 1 },
      ];
      break;
  }

  return ordered.slice(0, count);
}

/**
 * Back-wall (y === 0) cells occupied by the windows and center wooden signboard.
 */
export function isWallProtectedCell(gridWidth: number, x: number, y: number): boolean {
  if (y !== 0) return false;
  if (x <= 0 || x >= gridWidth - 1) return true;
  const signStart = Math.floor(gridWidth / 2 - 2);
  const signEnd = signStart + 3;
  return x >= signStart && x <= signEnd;
}

/**
 * Computes total Ambiance points and all gameplay buffs from placed furniture.
 * Rule: Every 20 Ambiance points grants +5% patience, +4% tip amount, +3% full-topping order chance.
 */
export function computeShopEffects(items: PlacedFurnitureItem[]): ShopEffectsSummary {
  let ambiancePoints = DOG_MASCOT_AMBIANCE_BONUS;
  let amenityPatienceBonus = 0;
  let altarTipRateBonus = 0;
  let extraWarmingTrayCapacity = 0;
  let extraDrinkCapacity = 0;
  let tableCount = 0;
  let grillSlotCount = 0;

  for (const item of items) {
    if (item.type === 'door' || item.type === 'takeout_counter') continue;
    const def = FURNITURE_CATALOG[item.type];
    ambiancePoints += def.ambiancePoints;
    amenityPatienceBonus += def.patienceBonus;
    altarTipRateBonus += def.tipRateBonus;
    if (item.type === 'rice_cabinet' && !item.isMainCounter) {
      extraWarmingTrayCapacity += def.warmingTrayBonus;
    }
    if (item.type === 'drink_fridge' && item.id !== 'fridge-main') {
      extraDrinkCapacity += 30;
    }
    if (def.isTable) {
      tableCount += 1;
    }
    grillSlotCount += def.grillSlotCount;
  }

  const ambianceTiers = Math.floor(ambiancePoints / 20);
  const ambiancePatienceBonus = ambianceTiers * 0.05;
  const ambianceTipBonus = ambianceTiers * 0.04;
  const ambianceFullToppingBonus = ambianceTiers * 0.03;

  return {
    ambiancePoints,
    mascotAmbianceBonus: DOG_MASCOT_AMBIANCE_BONUS,
    ambianceTiers,
    ambiancePatienceBonus,
    ambianceTipBonus,
    ambianceFullToppingBonus,
    amenityPatienceBonus,
    totalPatienceBonus: amenityPatienceBonus + ambiancePatienceBonus,
    altarTipRateBonus,
    extraWarmingTrayCapacity,
    extraDrinkCapacity,
    tableCount,
    grillSlotCount,
  };
}

export function createInitialPlacedFurniture(): PlacedFurnitureItem[] {
  return [
    {
      id: 'door-main',
      type: 'door',
      label: 'Cửa vào',
      x: 5,
      y: 8,
      rotation: 0,
      purchaseCost: 0,
      locked: true,
    },
    {
      id: 'counter-glass',
      type: 'rice_cabinet',
      label: 'Tủ cơm kính',
      x: 1,
      y: 1,
      rotation: 0,
      purchaseCost: FURNITURE_CATALOG.rice_cabinet.cost,
      isMainCounter: true,
    },
    {
      id: 'fridge-main',
      type: 'drink_fridge',
      label: 'Tủ lạnh nước ngọt',
      x: 5,
      y: 1,
      rotation: 0,
      purchaseCost: FURNITURE_CATALOG.drink_fridge.cost,
    },
    {
      id: 'grill-station-main',
      type: 'grill_3',
      label: 'Bếp than 3 vỉ',
      x: 6,
      y: 1,
      rotation: 0,
      purchaseCost: FURNITURE_CATALOG.grill_3.cost,
    },
    {
      id: 'trash-bin',
      type: 'trash',
      label: 'Thùng rác',
      x: 10,
      y: 1,
      rotation: 0,
      purchaseCost: FURNITURE_CATALOG.trash.cost,
    },
    {
      id: 'table-1',
      type: 'table_inox',
      label: 'Bàn 1',
      x: 1,
      y: 4,
      rotation: 0,
      purchaseCost: FURNITURE_CATALOG.table_inox.cost,
    },
    {
      id: 'table-2',
      type: 'table_inox',
      label: 'Bàn 2',
      x: 5,
      y: 4,
      rotation: 0,
      purchaseCost: FURNITURE_CATALOG.table_inox.cost,
    },
    {
      id: 'table-3',
      type: 'table_inox',
      label: 'Bàn 3',
      x: 9,
      y: 4,
      rotation: 0,
      purchaseCost: FURNITURE_CATALOG.table_inox.cost,
    },
  ];
}
