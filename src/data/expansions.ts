export type ExpansionLevel = 1 | 2 | 3 | 4;

export interface ShopExpansionTier {
  level: ExpansionLevel;
  name: string;
  shortName: string;
  gridWidth: number;
  gridHeight: number;
  upgradeCost: number;
  dailyRent: number;
  maxTables: number;
  maxStaff: number;
  walkInBonus: number;
  ambianceBonus: number;
  specialComboBonus: number;
  hasTakeoutCounter: boolean;
  description: string;
}

export const SHOP_EXPANSION_TIERS: ShopExpansionTier[] = [
  {
    level: 1,
    name: 'Cấp 1 — Quán Hẻm Khởi Nghiệp',
    shortName: 'Quán Hẻm (12×9)',
    gridWidth: 12,
    gridHeight: 9,
    upgradeCost: 0,
    dailyRent: 150_000,
    maxTables: 4,
    maxStaff: 2,
    walkInBonus: 0,
    ambianceBonus: 0,
    specialComboBonus: 0,
    hasTakeoutCounter: false,
    description: 'Mặt bằng hẻm Sài Gòn ấm cúng ban đầu (tối đa 4 bàn, 2 nhân viên).',
  },
  {
    level: 2,
    name: 'Cấp 2 — Mở Rộng Sân Vỉa Hè',
    shortName: 'Sân Vỉa Hè (16×11)',
    gridWidth: 16,
    gridHeight: 11,
    upgradeCost: 1_800_000,
    dailyRent: 250_000,
    maxTables: 7,
    maxStaff: 4,
    walkInBonus: 0.15,
    ambianceBonus: 0,
    specialComboBonus: 0,
    hasTakeoutCounter: false,
    description: 'Nới thêm khu vỉa hè phía trước (+15% khách vãng lai, tối đa 7 bàn, 4 nhân viên).',
  },
  {
    level: 3,
    name: 'Cấp 3 — Quán Khang Trang & Quầy Shipper Riêng',
    shortName: 'Quán Khang Trang (20×13)',
    gridWidth: 20,
    gridHeight: 13,
    upgradeCost: 4_200_000,
    dailyRent: 450_000,
    maxTables: 10,
    maxStaff: 6,
    walkInBonus: 0.25,
    ambianceBonus: 0,
    specialComboBonus: 0,
    hasTakeoutCounter: true,
    description:
      'Tách riêng Quầy Mang Đi cho Shipper ở góc cửa để không chắn lối đi (tối đa 10 bàn, 6 nhân viên).',
  },
  {
    level: 4,
    name: 'Cấp 4 — Đại Sảnh Cơm Tấm Sài Gòn',
    shortName: 'Đại Sảnh (24×15)',
    gridWidth: 24,
    gridHeight: 15,
    upgradeCost: 8_500_000,
    dailyRent: 750_000,
    maxTables: 14,
    maxStaff: 8,
    walkInBonus: 0.35,
    ambianceBonus: 25,
    specialComboBonus: 0.15,
    hasTakeoutCounter: true,
    description:
      'Không gian tối đa, +25 Điểm Thẩm Mỹ & +15% tỉ lệ Suất Đặc Biệt (tối đa 14 bàn, 8 nhân viên).',
  },
];

export interface KitchenCapacityTier {
  level: 1 | 2 | 3;
  name: string;
  capacity: number;
  cost: number;
  summary: string;
}

export const GRILL_CAPACITY_TIERS: KitchenCapacityTier[] = [
  {
    level: 1,
    name: 'Bếp than cơ bản (3 vỉ)',
    capacity: 3,
    cost: 0,
    summary: '3 vỉ nướng song song trên dàn bếp chính',
  },
  {
    level: 2,
    name: 'Bếp than mở rộng (4 vỉ)',
    capacity: 4,
    cost: 600_000,
    summary: 'Nâng dàn bếp chính lên 4 vỉ nướng song song',
  },
  {
    level: 3,
    name: 'Đại bếp than 6 vỉ',
    capacity: 6,
    cost: 1_400_000,
    summary: 'Nâng dàn bếp chính lên 6 vỉ nướng song song',
  },
];

export const WARMING_TRAY_TIERS: KitchenCapacityTier[] = [
  {
    level: 1,
    name: 'Khay giữ nóng tiêu chuẩn (4 miếng)',
    capacity: 4,
    cost: 0,
    summary: 'Chứa tối đa 4 miếng sườn chín',
  },
  {
    level: 2,
    name: 'Khay giữ nóng đôi (8 miếng)',
    capacity: 8,
    cost: 500_000,
    summary: 'Mở rộng khay chính lên 8 miếng sườn chín',
  },
  {
    level: 3,
    name: 'Tủ giữ nóng công nghiệp (12 miếng)',
    capacity: 12,
    cost: 1_100_000,
    summary: 'Mở rộng khay chính lên 12 miếng sườn chín',
  },
];

export const DOUBLE_TOPPING_CABINET_UPGRADE = {
  id: 'double_topping_cabinet',
  name: 'Tủ kính Topping Đôi',
  cost: 1_200_000,
  speedBonus: 0.3,
  description:
    'Phân chia khay Bì, Chả, Ốp la, Mỡ hành khoa học giúp tăng +30% tốc độ lắp dĩa (hỗ trợ Lắp nhanh theo đơn).',
} as const;

export const BACKUP_GENERATOR_UPGRADE = {
  id: 'backup_generator',
  name: 'Máy phát điện dự phòng',
  cost: 1_800_000,
  description:
    'Tự động cấp điện cho Quạt đứng và Máy lạnh khi xảy ra biến cố Cúp điện luân phiên (từ Ngày 5).',
} as const;

export function getExpansionTier(level: ExpansionLevel): ShopExpansionTier {
  return (
    SHOP_EXPANSION_TIERS.find((t) => t.level === level) ??
    SHOP_EXPANSION_TIERS[0]
  );
}
