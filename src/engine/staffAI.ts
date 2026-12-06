import { DrinkId, MenuItemId } from '../data/menu';
import { GridPoint, PathGrid, buildCustomerWaypoints } from './pathfinding';

export type StaffRole = 'assistant_chef' | 'waiter' | 'janitor';
export type LegacyStaffRole = StaffRole | 'cashier';
export type StaffLevel = 1 | 2 | 3 | 4 | 5;
export type WaiterFsmState = 'IDLE' | 'CLEAN_TABLE' | 'SERVE_ORDER';

export function normalizeStaffRole(role: string): StaffRole {
  if (role === 'cashier' || role === 'janitor') return 'janitor';
  if (role === 'waiter') return 'waiter';
  return 'assistant_chef';
}

export function clampStaffLevel(level: number): StaffLevel {
  const n = Math.round(level);
  if (n <= 1) return 1;
  if (n >= 5) return 5;
  return n as StaffLevel;
}

export interface StaffRoleDefinition {
  role: StaffRole;
  name: string;
  roleBadge: string;
  emoji: string;
  dailySalary: number;
  hireCost: number;
  upgradeCosts: [number, number, number, number]; // Lv1->2, Lv2->3, Lv3->4, Lv4->5
  shortEffect: string;
  description: string;
  shirtColor: string;
  hatColor: string;
}

export const STAFF_CATALOG: Record<StaffRole, StaffRoleDefinition> = {
  assistant_chef: {
    role: 'assistant_chef',
    name: 'Nhân viên Nấu nướng',
    roleBadge: 'Đứng bếp',
    emoji: '🍳',
    dailySalary: 180_000,
    hireCost: 180_000,
    upgradeCosts: [300_000, 550_000, 900_000, 1_400_000],
    shortEffect: 'Tự đặt sườn lên vỉ trống & gắp sườn Vàng thơm vào khay',
    description:
      'Đứng cạnh bếp than, chủ động đặt sườn mới khi vỉ trống và tự gắp sườn đúng vùng Vàng thơm vào khay trước khi cháy (tốc độ tăng theo Lv1→Lv5).',
    shirtColor: '#EA580C',
    hatColor: '#FFFFFF',
  },
  waiter: {
    role: 'waiter',
    name: 'Nhân viên Phục vụ',
    roleBadge: 'Chạy bàn',
    emoji: '🍽️',
    dailySalary: 200_000,
    hireCost: 200_000,
    upgradeCosts: [350_000, 600_000, 950_000, 1_500_000],
    shortEffect: 'Tìm đường A* giao cơm + nước · Lv3+ tự lắp đơn cơ bản',
    description:
      'Dùng thuật toán A* mang dĩa cơm + nước ngọt ra bàn. Từ Lv3 trở lên có thể tự lắp & giao luôn các đơn cơ bản khi rảnh!',
    shirtColor: '#1F5E55',
    hatColor: '#FCD34D',
  },
  janitor: {
    role: 'janitor',
    name: 'Nhân viên Dọn dẹp',
    roleBadge: 'Tạp vụ',
    emoji: '🧹',
    dailySalary: 170_000,
    hireCost: 170_000,
    upgradeCosts: [280_000, 500_000, 820_000, 1_250_000],
    shortEffect: 'Tuần tra A* dọn bàn bẩn siêu tốc & cộng điểm hài lòng',
    description:
      'Chuyên tuần tra mặt bằng bằng A*, ưu tiên xử lý ngay các bàn có dĩa bẩn để giải phóng ghế trống cực nhanh và cộng nhẹ danh tiếng hài lòng.',
    shirtColor: '#0284C7',
    hatColor: '#E0F2FE',
  },
};

export const STAFF_ROLES_LIST: StaffRoleDefinition[] = [
  STAFF_CATALOG.assistant_chef,
  STAFF_CATALOG.waiter,
  STAFF_CATALOG.janitor,
];

export interface ReadyPlateOrder {
  id: string;
  customerId: string;
  items: MenuItemId[];
  drink: DrinkId | null;
  assignedWaiterId: string | null;
}

export interface StaffMemberEntity {
  id: string;
  role: StaffRole;
  name: string;
  level: StaffLevel;
  dailySalary: number;
  // Runtime simulation fields (mutated at 60fps in-place)
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  fsmState: WaiterFsmState;
  cleaningTableId: string | null;
  carryingOrderId: string | null;
  carryingItems: MenuItemId[] | null;
  carryingDrink: DrinkId | null;
  workProgress: number; // 0..1 action progress bar
  path: GridPoint[];
  pathIndex: number;
  actionCooldown: number;
  walkPhase: number;
}

export function getStaffUpgradeCost(member: StaffMemberEntity): number | null {
  if (member.level >= 5) return null;
  const def = STAFF_CATALOG[normalizeStaffRole(member.role)];
  return def.upgradeCosts[member.level - 1] ?? null;
}

export function computeTotalDailyPayroll(staff: StaffMemberEntity[]): number {
  return staff.reduce((sum, s) => sum + s.dailySalary, 0);
}

/**
 * Total table-turnover speed boost from hired Janitors (+8% per level).
 */
export function computeCashierTurnoverMultiplier(staff: StaffMemberEntity[]): number {
  const totalLevels = staff
    .filter((s) => normalizeStaffRole(s.role) === 'janitor')
    .reduce((sum, s) => sum + s.level, 0);
  return 1 + totalLevels * 0.08;
}

/**
 * Positions staff members cleanly near their stations (kitchen, counter, or aisle) on day start.
 */
export function getStaffHomePositions(params: {
  staff: StaffMemberEntity[];
  counterPos: GridPoint;
  grillPos: GridPoint;
  pathGrid: PathGrid;
}): StaffMemberEntity[] {
  const { staff, counterPos, grillPos, pathGrid } = params;

  const findWalkableNear = (tx: number, ty: number): GridPoint => {
    const candidates: GridPoint[] = [
      { x: tx, y: ty },
      { x: tx + 1, y: ty },
      { x: tx - 1, y: ty },
      { x: tx, y: ty + 1 },
      { x: tx + 1, y: ty + 1 },
      { x: tx, y: Math.max(1, ty - 1) },
    ];
    for (const c of candidates) {
      if (
        c.x >= 0 &&
        c.x < pathGrid.width &&
        c.y >= 1 &&
        c.y < pathGrid.height &&
        pathGrid.walkable[c.y]?.[c.x]
      ) {
        return { x: c.x + 0.5, y: c.y + 0.5 };
      }
    }
    return { x: Math.max(0.5, tx + 0.5), y: Math.max(1.5, ty + 0.5) };
  };

  let chefIdx = 0;
  let waiterIdx = 0;
  let janitorIdx = 0;

  return staff.map((s) => {
    const normalizedRole = normalizeStaffRole(s.role);
    let home: GridPoint;
    if (normalizedRole === 'assistant_chef') {
      home = findWalkableNear(grillPos.x + chefIdx, grillPos.y + 2);
      chefIdx += 1;
    } else if (normalizedRole === 'waiter') {
      home = findWalkableNear(counterPos.x + 1 + waiterIdx, counterPos.y + 2);
      waiterIdx += 1;
    } else {
      home = findWalkableNear(counterPos.x + janitorIdx + 2, counterPos.y + 3);
      janitorIdx += 1;
    }

    return {
      ...s,
      role: normalizedRole,
      level: clampStaffLevel(s.level),
      x: home.x,
      y: home.y,
      homeX: home.x,
      homeY: home.y,
      fsmState: 'IDLE',
      cleaningTableId: null,
      carryingOrderId: null,
      carryingItems: null,
      carryingDrink: null,
      workProgress: 0,
      path: [],
      pathIndex: 0,
      actionCooldown: 0.4,
      walkPhase: 0,
    };
  });
}

/**
 * Computes A* waypoints for a Waiter AI transitioning IDLE -> SERVE_ORDER or returning home.
 */
export function buildStaffWaypoints(
  grid: PathGrid,
  from: GridPoint,
  to: GridPoint,
): GridPoint[] {
  const goalTile: GridPoint = {
    x: Math.max(0, Math.min(grid.width - 1, Math.floor(to.x))),
    y: Math.max(1, Math.min(grid.height - 1, Math.floor(to.y))),
  };
  return buildCustomerWaypoints(grid, from, goalTile, to);
}
