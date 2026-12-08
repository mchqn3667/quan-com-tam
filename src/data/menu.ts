export type MenuItemId =
  | 'com'
  | 'suon'
  | 'bi'
  | 'cha'
  | 'opla'
  | 'mohanh'
  | 'dochua'
  | 'canh';

export type MenuItemCategory = 'base' | 'main' | 'topping' | 'side';

export interface MenuItemDefinition {
  id: MenuItemId;
  name: string;
  shortName: string;
  category: MenuItemCategory;
  /** Ingredient cost in VND. For `suon`, raw pork cost is deducted when placed on the grill. */
  cost: number;
  /** Selling price contribution in VND. */
  price: number;
  /** Whether ingredient cost is paid upfront on the grill rather than at assembly time. */
  paidOnGrill?: boolean;
  /** Visual accent color used on plates and order bubbles. */
  swatch: string;
}

export const MENU_ITEMS: Record<MenuItemId, MenuItemDefinition> = {
  com: {
    id: 'com',
    name: 'Cơm tấm',
    shortName: 'Cơm',
    category: 'base',
    cost: 5_000,
    price: 12_000,
    swatch: '#FAF6EE',
  },
  suon: {
    id: 'suon',
    name: 'Sườn nướng chín',
    shortName: 'Sườn',
    category: 'main',
    cost: 12_000,
    price: 28_000,
    paidOnGrill: true,
    swatch: '#B94E1E',
  },
  bi: {
    id: 'bi',
    name: 'Bì sợi',
    shortName: 'Bì',
    category: 'main',
    cost: 4_000,
    price: 10_000,
    swatch: '#D9A76A',
  },
  cha: {
    id: 'cha',
    name: 'Chả trứng',
    shortName: 'Chả',
    category: 'main',
    cost: 6_000,
    price: 12_000,
    swatch: '#E5A93B',
  },
  opla: {
    id: 'opla',
    name: 'Trứng ốp la',
    shortName: 'Ốp la',
    category: 'main',
    cost: 4_000,
    price: 8_000,
    swatch: '#F4B41A',
  },
  mohanh: {
    id: 'mohanh',
    name: 'Mỡ hành',
    shortName: 'Mỡ hành',
    category: 'topping',
    cost: 1_000,
    price: 0,
    swatch: '#3D8C40',
  },
  dochua: {
    id: 'dochua',
    name: 'Đồ chua',
    shortName: 'Đồ chua',
    category: 'topping',
    cost: 1_000,
    price: 0,
    swatch: '#E8733A',
  },
  canh: {
    id: 'canh',
    name: 'Canh khổ qua',
    shortName: 'Canh',
    category: 'side',
    cost: 5_000,
    price: 12_000,
    swatch: '#4D9162',
  },
};

export type DrinkId =
  | 'tra_da'
  | 'nuoc_suoi'
  | 'coca'
  | 'seven_up'
  | 'sprite'
  | 'sting_dau';

export interface DrinkDefinition {
  id: DrinkId;
  name: string;
  shortName: string;
  price: number;
  wholesaleCost: number;
  swatch: string;
  badgeText: string;
}

export const DRINK_CATALOG: Record<DrinkId, DrinkDefinition> = {
  tra_da: {
    id: 'tra_da',
    name: 'Trà đá',
    shortName: 'Trà đá',
    price: 5_000,
    wholesaleCost: 1_500,
    swatch: '#D97706',
    badgeText: '🧊',
  },
  nuoc_suoi: {
    id: 'nuoc_suoi',
    name: 'Nước suối',
    shortName: 'Suối',
    price: 10_000,
    wholesaleCost: 4_000,
    swatch: '#0284C7',
    badgeText: '💧',
  },
  coca: {
    id: 'coca',
    name: 'Coca-Cola',
    shortName: 'Coca',
    price: 15_000,
    wholesaleCost: 8_000,
    swatch: '#DC2626',
    badgeText: '🥤',
  },
  seven_up: {
    id: 'seven_up',
    name: '7Up',
    shortName: '7Up',
    price: 15_000,
    wholesaleCost: 8_000,
    swatch: '#16A34A',
    badgeText: '🍋',
  },
  sprite: {
    id: 'sprite',
    name: 'Sprite',
    shortName: 'Sprite',
    price: 15_000,
    wholesaleCost: 8_000,
    swatch: '#0D9488',
    badgeText: '🫧',
  },
  sting_dau: {
    id: 'sting_dau',
    name: 'Sting Dâu',
    shortName: 'Sting',
    price: 15_000,
    wholesaleCost: 8_000,
    swatch: '#DB2777',
    badgeText: '🍓',
  },
};

export const DRINK_IDS: DrinkId[] = [
  'tra_da',
  'nuoc_suoi',
  'coca',
  'seven_up',
  'sprite',
  'sting_dau',
];

export const DRINK_LIST: DrinkDefinition[] = DRINK_IDS.map((id) => DRINK_CATALOG[id]);

export type DrinkInventoryMap = Record<DrinkId, number>;

export function getStarterDrinkInventory(): DrinkInventoryMap {
  return {
    tra_da: 12,
    nuoc_suoi: 8,
    coca: 6,
    seven_up: 6,
    sprite: 6,
    sting_dau: 6,
  };
}

export const MAIN_ITEM_IDS: MenuItemId[] = ['suon', 'bi', 'cha', 'opla'];
export const EXTRA_ITEM_IDS: MenuItemId[] = ['mohanh', 'dochua', 'canh'];

/** Core financial and schedule constants */
export const ECONOMY_CONFIG = {
  startingCash: 2_500_000,
  startingReputation: 3.0,
  minReputation: 1.0,
  maxReputation: 5.0,
  dailyRent: 150_000,
  rawPorkCost: MENU_ITEMS.suon.cost,
  baseWarmingTrayCapacity: 4,
  upgradedWarmingTrayCapacity: 6,
  baseDrinkFridgeCapacity: 60,
  goldenTipMultiplier: 1.2,
  baseTipRate: 0.12,
  prepStartMinute: 5 * 60 + 30, // 05:30
  dayStartMinute: 6 * 60 + 30, // 06:30
  dayEndMinute: 21 * 60, // 21:00
  /** 870 game minutes / 228 real seconds (~3.8 real min at 1x) */
  gameMinutesPerRealSec: 870 / 228,
  peakHours: [
    { start: 7 * 60, end: 9 * 60, label: 'Cao điểm sáng (07:00–09:00)' },
    { start: 11 * 60 + 30, end: 13 * 60 + 30, label: 'Cao điểm trưa (11:30–13:30)' },
    { start: 17 * 60 + 30, end: 19 * 60 + 30, label: 'Cao điểm tối (17:30–19:30)' },
  ],
  grillZones: {
    defaultGoldenStart: 55,
    defaultGoldenEnd: 99,
    defaultAboutToBurnStart: 80,
    honeyGoldenStart: 50,
    honeyGoldenEnd: 99,
    honeyAboutToBurnStart: 84,
    baseCookRatePerSec: 7.4,
  },
} as const;

export type UpgradeId =
  | 'charcoal_fan'
  | 'warming_tray'
  | 'honey_marinade'
  | 'iced_tea_fan'
  | 'golden_cabinet';

export interface ShopUpgrade {
  id: UpgradeId;
  name: string;
  description: string;
  cost: number;
  minDay: number;
  minReputation: number;
  effectSummary: string;
}

export const SHOP_UPGRADES: ShopUpgrade[] = [
  {
    id: 'warming_tray',
    name: 'Khay giữ nóng inox lớn',
    description: 'Mở rộng khay đựng sườn chín để tích trữ trước giờ cao điểm sáng và trưa.',
    cost: 350_000,
    minDay: 1,
    minReputation: 3.0,
    effectSummary: 'Sức chứa khay: 4 → 6 miếng',
  },
  {
    id: 'charcoal_fan',
    name: 'Quạt thổi than công nghiệp',
    description: 'Giúp bếp than cháy đều và đỏ hồng, rút ngắn thời gian nướng mỗi miếng sườn.',
    cost: 450_000,
    minDay: 1,
    minReputation: 3.0,
    effectSummary: 'Tốc độ nướng +25%',
  },
  {
    id: 'honey_marinade',
    name: 'Công thức ướp sườn mật ong',
    description: 'Sườn bóng đẹp khó cháy hơn và thực khách sẵn sàng thưởng thêm tiền tip.',
    cost: 600_000,
    minDay: 1,
    minReputation: 3.3,
    effectSummary: 'Vùng vàng thơm 50–88% · Tip +15%',
  },
  {
    id: 'iced_tea_fan',
    name: 'Trà đá miễn phí & Quạt trần',
    description: 'Giữ không khí quán mát mẻ dễ chịu, khách sẵn lòng đợi lâu hơn vào giờ đông.',
    cost: 550_000,
    minDay: 1,
    minReputation: 3.5,
    effectSummary: 'Kiên nhẫn khách +25%',
  },
  {
    id: 'golden_cabinet',
    name: 'Tủ kính đèn vàng thu hút',
    description: 'Hương thơm và ánh đèn ấm áp hút thêm thực khách ghé quán, tăng điểm danh tiếng.',
    cost: 800_000,
    minDay: 2,
    minReputation: 3.8,
    effectSummary: 'Khách vào +20% · Thưởng sao +25%',
  },
];

/** Dynamic grid layout definitions (no hardcoded 0..2 indices in renderer/engine) */
export interface GridFixture {
  id: string;
  type: 'door' | 'counter' | 'trash';
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
}

export interface TableEntity {
  id: string;
  label: string;
  variant?: 'table_inox' | 'table_vintage';
  rotation?: 0 | 90 | 180 | 270;
  hasDirtyDishes?: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
  /** Grid coordinate where the customer sits */
  seatX: number;
  seatY: number;
  /** Grid cell index used by A* and BFS layout validation */
  seatTile?: { x: number; y: number };
  /** Grid coordinate where the served plate rests */
  plateX: number;
  plateY: number;
}

export interface GrillConfig {
  id: string;
  label: string;
  hotkey: string;
  x: number;
  y: number;
}

export interface ShopLayoutConfig {
  gridWidth: number;
  gridHeight: number;
  fixtures: GridFixture[];
  grills: GrillConfig[];
  tables: TableEntity[];
}

export const INITIAL_SHOP_LAYOUT: ShopLayoutConfig = {
  gridWidth: 12,
  gridHeight: 9,
  fixtures: [
    {
      id: 'door-main',
      type: 'door',
      x: 5,
      y: 8,
      width: 2,
      height: 1,
      label: 'Cửa vào',
    },
    {
      id: 'counter-glass',
      type: 'counter',
      x: 1,
      y: 1,
      width: 4,
      height: 2,
      label: 'Tủ cơm kính',
    },
    {
      id: 'trash-bin',
      type: 'trash',
      x: 10,
      y: 1,
      width: 1,
      height: 1,
      label: 'Thùng rác',
    },
  ],
  grills: [
    { id: 'grill-1', label: 'Vỉ 1', hotkey: '1', x: 6, y: 1 },
    { id: 'grill-2', label: 'Vỉ 2', hotkey: '2', x: 7, y: 1 },
    { id: 'grill-3', label: 'Vỉ 3', hotkey: '3', x: 8, y: 1 },
  ],
  tables: [
    {
      id: 'table-1',
      label: 'Bàn 1',
      x: 1,
      y: 4,
      width: 2,
      height: 2,
      seatX: 2.0,
      seatY: 6.15,
      plateX: 2.0,
      plateY: 5.0,
    },
    {
      id: 'table-2',
      label: 'Bàn 2',
      x: 5,
      y: 4,
      width: 2,
      height: 2,
      seatX: 6.0,
      seatY: 6.15,
      plateX: 6.0,
      plateY: 5.0,
    },
    {
      id: 'table-3',
      label: 'Bàn 3',
      x: 9,
      y: 4,
      width: 2,
      height: 2,
      seatX: 10.0,
      seatY: 6.15,
      plateX: 10.0,
      plateY: 5.0,
    },
  ],
};

export function calculateOrderPrice(items: MenuItemId[]): number {
  return items.reduce((sum, id) => sum + MENU_ITEMS[id].price, 0);
}

/** Calculates ingredient cost paid at serving time (excludes raw pork already paid on grill). */
export function calculateAssemblyCost(items: MenuItemId[]): number {
  return items.reduce((sum, id) => {
    const def = MENU_ITEMS[id];
    return sum + (def.paidOnGrill ? 0 : def.cost);
  }, 0);
}

/** Total full ingredient cost of a plate including pork (for transparent UI display). */
export function calculateTotalPlateCost(items: MenuItemId[]): number {
  return items.reduce((sum, id) => sum + MENU_ITEMS[id].cost, 0);
}

export function formatVND(amount: number): string {
  const sign = amount < 0 ? '-' : '';
  const abs = Math.round(Math.abs(amount));
  return `${sign}${abs.toLocaleString('vi-VN')}đ`;
}

export function formatGameTime(totalMinutes: number): string {
  const clamped = Math.max(0, Math.floor(totalMinutes));
  const hours = Math.floor(clamped / 60);
  const mins = clamped % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

export function getActivePeakPeriod(totalMinutes: number): string | null {
  for (const peak of ECONOMY_CONFIG.peakHours) {
    if (totalMinutes >= peak.start && totalMinutes <= peak.end) {
      return peak.label;
    }
  }
  return null;
}

export type CustomerGroup = 'regular' | 'office' | 'shipper' | 'reviewer';

export type CustomerOutfitStyle =
  | 'aodai'
  | 'tshirt'
  | 'nonla'
  | 'shipper'
  | 'reviewer';

export interface CustomerPersona {
  name: string;
  group: CustomerGroup;
  outfitStyle?: CustomerOutfitStyle;
  shirtColor: string;
  hairColor: string;
  skinColor: string;
  accentColor: string;
  roleTag: string;
  saigonLines: string[];
}

export const CUSTOMER_PERSONAS: CustomerPersona[] = [
  {
    name: 'Anh Minh',
    group: 'office',
    outfitStyle: 'tshirt',
    shirtColor: '#BAE6FD',
    hairColor: '#3B2B24',
    skinColor: '#FCE5CD',
    accentColor: '#7DD3FC',
    roleTag: 'Dân văn phòng',
    saigonLines: [
      'Làm lẹ giùm anh sắp vô họp rồi nha!',
      'Cho dĩa sườn bì chả đầy đủ ăn trưa lấy sức!',
      'Nước mắm kẹo với mỡ hành cho đậm đà nghen!',
    ],
  },
  {
    name: 'Chị Thảo',
    group: 'office',
    outfitStyle: 'aodai',
    shirtColor: '#FFFDF7',
    hairColor: '#3A2821',
    skinColor: '#FDE8D4',
    accentColor: '#F9A8D4',
    roleTag: 'Áo dài văn phòng',
    saigonLines: [
      'Sáng nay chị ghé ăn sớm cho kịp giờ làm!',
      'Cho chị thêm chén canh khổ qua cho mát ruột nha!',
      'Sườn ướp mật ong thơm phức từ đầu hẻm luôn á!',
    ],
  },
  {
    name: 'Chú Hùng',
    group: 'regular',
    outfitStyle: 'tshirt',
    shirtColor: '#A7F3D0',
    hairColor: '#5C534E',
    skinColor: '#F6D7B8',
    accentColor: '#6EE7B7',
    roleTag: 'Khách quen',
    saigonLines: [
      'Chú chạy xe từ sáng tới giờ, cho dĩa cơm nóng hổi nha con!',
      'Cơm tấm Sài Gòn ăn hoài không ngán luôn đó!',
      'Cho chú thêm miếng đồ chua giải ngấy nghen!',
    ],
  },
  {
    name: 'Bạn Vy',
    group: 'regular',
    outfitStyle: 'tshirt',
    shirtColor: '#FEF08A',
    hairColor: '#3E2B22',
    skinColor: '#FDE7D2',
    accentColor: '#FDE047',
    roleTag: 'Sinh viên',
    saigonLines: [
      'Cô ơi cho con dĩa cơm tấm sinh viên chất lượng nha!',
      'Quán mình decor dễ thương quá trời luôn!',
      'Sườn vàng thơm cháy cạnh vậy mới đã nè!',
    ],
  },
  {
    name: 'Cô Lan',
    group: 'regular',
    outfitStyle: 'nonla',
    shirtColor: '#F5E1FD',
    hairColor: '#4E443F',
    skinColor: '#F8DCBF',
    accentColor: '#D8B4FE',
    roleTag: 'Khách hẻm quen',
    saigonLines: [
      'Sáng nào cô cũng ghé ủng hộ quán hẻm mình hết á!',
      'Làm vừa ăn thôi con, nhớ chan xíu mỡ hành nghen!',
      'Quán sạch sẽ mát mẻ ngồi ăn thích ghê!',
    ],
  },
  {
    name: 'Tài xế Tuấn',
    group: 'shipper',
    outfitStyle: 'shipper',
    shirtColor: '#86EFAC',
    hairColor: '#352822',
    skinColor: '#F6D8BA',
    accentColor: '#4ADE80',
    roleTag: 'Shipper công nghệ',
    saigonLines: [
      'Đơn app nổ tới tấp, quán ra món lẹ giùm em nha!',
      'Khách đang réo ngoài cổng rồi chị ơi, gói kỹ giùm em!',
      'Em lấy đơn mang đi nhé, cảm ơn quán nhiều!',
    ],
  },
  {
    name: 'Shipper Hoàng',
    group: 'shipper',
    outfitStyle: 'shipper',
    shirtColor: '#FDBA74',
    hairColor: '#382A22',
    skinColor: '#F8DCC0',
    accentColor: '#FB923C',
    roleTag: 'Shipper công nghệ',
    saigonLines: [
      'Mưa gió đơn app nhiều lắm, quán lên hộp nhanh giúp em!',
      'Có đơn Suất Đặc Biệt giao gấp qua Quận 1 nha quán!',
      'Quầy mang đi tiện quá, không phải chen vào trong luôn!',
    ],
  },
  {
    name: 'Food Reviewer Bảo Ngọc',
    group: 'reviewer',
    outfitStyle: 'reviewer',
    shirtColor: '#FBCFE8',
    hairColor: '#3B2322',
    skinColor: '#FEECE0',
    accentColor: '#F472B6',
    roleTag: 'Food Reviewer',
    saigonLines: [
      'Hello mọi người, hôm nay mình review Cơm Tấm Sài Gòn trứ danh đây!',
      'Nghe đồn sườn nướng ở đây 10 điểm không có nhưng, để thử liền!',
      'Quay cận cảnh dĩa cơm tấm full topping lên clip chắc triệu view!',
    ],
  },
];

export const SPECIAL_COMBO_ITEMS: MenuItemId[] = [
  'com',
  'suon',
  'bi',
  'cha',
  'opla',
  'mohanh',
  'dochua',
  'canh',
];

export type IngredientId = 'com' | 'suon' | 'bi' | 'cha' | 'opla' | 'canh_rau';

export interface MarketIngredientDef {
  id: IngredientId;
  name: string;
  unit: string;
  baseCost: number;
  perishable: boolean; // true = 50% spoilage at end of day; false = 100% kept
  description: string;
}

export const MARKET_INGREDIENTS: MarketIngredientDef[] = [
  {
    id: 'com',
    name: 'Gạo tấm',
    unit: 'phần',
    baseCost: 5_000,
    perishable: false,
    description: 'Gạo tấm thơm dẻo, bảo quản khô ráo giữ 100% qua đêm.',
  },
  {
    id: 'suon',
    name: 'Sườn cốt lết',
    unit: 'miếng',
    baseCost: 12_000,
    perishable: true,
    description: 'Thịt heo tươi ướp gia vị (hàng tươi cuối ngày hao hụt 50%).',
  },
  {
    id: 'bi',
    name: 'Bì sợi',
    unit: 'phần',
    baseCost: 4_000,
    perishable: true,
    description: 'Bì heo trộn thính thơm bùi (hàng tươi cuối ngày hao hụt 50%).',
  },
  {
    id: 'cha',
    name: 'Chả trứng',
    unit: 'phần',
    baseCost: 6_000,
    perishable: true,
    description: 'Chả trứng hấp nấm mèo bún tàu (hàng tươi cuối ngày hao hụt 50%).',
  },
  {
    id: 'opla',
    name: 'Trứng gà',
    unit: 'quả',
    baseCost: 4_000,
    perishable: true,
    description: 'Trứng gà tươi chiên ốp la lòng đào (cuối ngày hao hụt 50%).',
  },
  {
    id: 'canh_rau',
    name: 'Canh & Rau',
    unit: 'bộ',
    baseCost: 3_000,
    perishable: true,
    description: 'Khổ qua dồn thịt, mỡ hành & đồ chua (hàng tươi cuối ngày hao hụt 50%).',
  },
];

export type InventoryMap = Record<IngredientId, number>;

export interface MarketPriceEntry {
  price: number;
  deltaPercent: number; // e.g. -15 .. +15 (or +35 during pork surge)
}

export type MarketPriceMap = Record<IngredientId, MarketPriceEntry>;

export function getStarterInventory(): InventoryMap {
  return {
    com: 18,
    suon: 18,
    bi: 14,
    cha: 14,
    opla: 14,
    canh_rau: 18,
  };
}

export function generateMorningMarketPrices(
  porkPriceMultiplier = 1,
): MarketPriceMap {
  const result = {} as MarketPriceMap;
  for (const ing of MARKET_INGREDIENTS) {
    // Fluctuate within [-15%, +15%]
    const randomPct = Math.round((Math.random() * 30 - 15) / 5) * 5;
    let totalMult = 1 + randomPct / 100;
    let effectiveDelta = randomPct;

    if (ing.id === 'suon' && porkPriceMultiplier !== 1) {
      totalMult *= porkPriceMultiplier;
      effectiveDelta = Math.round((totalMult - 1) * 100);
    }

    const price = Math.max(
      1_000,
      Math.round((ing.baseCost * totalMult) / 500) * 500,
    );
    result[ing.id] = {
      price,
      deltaPercent: effectiveDelta,
    };
  }
  return result;
}

export function applyEndOfDaySpoilage(inventory: InventoryMap): {
  nextInventory: InventoryMap;
  spoiledUnits: number;
} {
  const nextInventory = { ...inventory };
  let spoiledUnits = 0;

  for (const ing of MARKET_INGREDIENTS) {
    if (!ing.perishable) {
      // Gạo tấm kept 100%
      continue;
    }
    const current = nextInventory[ing.id];
    const kept = Math.floor(current * 0.5);
    spoiledUnits += current - kept;
    nextInventory[ing.id] = kept;
  }

  return { nextInventory, spoiledUnits };
}

const ORDER_NOTES = {
  withMohanhDochua: 'Cho thêm mỡ hành, đồ chua nha quán!',
  noMohanh: 'Không lấy mỡ hành giúp mình nhé.',
  noDochua: 'Đừng bỏ đồ chua nha.',
  withCanh: 'Thêm chén canh khổ qua cho mát!',
  quick: 'Làm nhanh giúp mình đang vội nha!',
  fullCombo: 'Cho Suất Đặc Biệt Full Topping đầy đủ luôn quán ơi!',
  simple: 'Ăn đơn giản vậy thôi, cảm ơn quán.',
};

export interface RandomOrderOptions {
  drinkChanceBonus?: number;
  icedTeaRegularBias?: boolean;
}

export function generateRandomOrder(
  day: number,
  specialComboChance = 0.15,
  persona?: CustomerPersona,
  options?: RandomOrderOptions,
): {
  items: MenuItemId[];
  drink: DrinkId | null;
  note: string;
  isSpecialCombo: boolean;
} {
  const drinkChance = Math.min(
    0.92,
    0.52 + (options?.drinkChanceBonus ?? 0) + (options?.icedTeaRegularBias ? 0.2 : 0),
  );
  const orderedDrink: DrinkId | null =
    Math.random() < drinkChance
      ? options?.icedTeaRegularBias && Math.random() < 0.55
        ? 'tra_da'
        : DRINK_IDS[Math.floor(Math.random() * DRINK_IDS.length)]
      : null;

  const effectiveSpecialChance = options?.icedTeaRegularBias
    ? specialComboChance * 0.65
    : specialComboChance;

  if (Math.random() < Math.min(0.8, Math.max(0.12, effectiveSpecialChance))) {
    const line =
      persona?.saigonLines[
        Math.floor(Math.random() * persona.saigonLines.length)
      ] ?? ORDER_NOTES.fullCombo;
    return {
      items: [...SPECIAL_COMBO_ITEMS],
      drink: orderedDrink,
      note: line,
      isSpecialCombo: true,
    };
  }

  const items: MenuItemId[] = ['com'];
  const r = Math.random();

  const wantsSuon = r < 0.78;
  if (wantsSuon) {
    items.push('suon');
  }

  const otherMains: MenuItemId[] = ['bi', 'cha', 'opla'];
  const extraMainCount = wantsSuon
    ? Math.random() < (day >= 2 ? 0.65 : 0.48)
      ? Math.random() < 0.32
        ? 2
        : 1
      : 0
    : Math.random() < 0.55
      ? 2
      : 1;

  const shuffled = [...otherMains].sort(() => Math.random() - 0.5);
  for (let i = 0; i < extraMainCount; i++) {
    items.push(shuffled[i]);
  }

  const hasMohanh = Math.random() < 0.75;
  const hasDochua = Math.random() < 0.7;
  const hasCanh = Math.random() < 0.42;

  if (hasMohanh) items.push('mohanh');
  if (hasDochua) items.push('dochua');
  if (hasCanh) items.push('canh');

  let note = ORDER_NOTES.simple;
  if (persona && Math.random() < 0.55) {
    note =
      persona.saigonLines[Math.floor(Math.random() * persona.saigonLines.length)];
  } else if (items.length >= 6) {
    note = ORDER_NOTES.fullCombo;
  } else if (!hasMohanh && hasDochua) {
    note = ORDER_NOTES.noMohanh;
  } else if (hasMohanh && !hasDochua) {
    note = ORDER_NOTES.noDochua;
  } else if (hasCanh) {
    note = ORDER_NOTES.withCanh;
  } else if (hasMohanh && hasDochua) {
    note = ORDER_NOTES.withMohanhDochua;
  } else if (Math.random() < 0.35) {
    note = ORDER_NOTES.quick;
  }

  return {
    items,
    drink: orderedDrink,
    note,
    isSpecialCombo: items.length === SPECIAL_COMBO_ITEMS.length,
  };
}
