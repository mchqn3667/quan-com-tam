import { MenuItemId } from '../data/menu';
import { GridPoint, PathGrid, buildCustomerWaypoints } from './pathfinding';

export type StaffRole = 'assistant_chef' | 'waiter' | 'cashier';
export type WaiterFsmState = 'IDLE' | 'CLEAN_TABLE' | 'SERVE_ORDER';

export interface StaffRoleDefinition {
  role: StaffRole;
  name: string;
  dailySalary: number;
  hireCost: number;
  upgradeCosts: [number, number]; // [Lv1->Lv2, Lv2->Lv3]
  shortEffect: string;
  description: string;
  shirtColor: string;
  hatColor: string;
}

export const STAFF_CATALOG: Record<StaffRole, StaffRoleDefinition> = {
  assistant_chef: {
    role: 'assistant_chef',
    name: 'Phụ bếp',
    dailySalary: 180_000,
    hireCost: 180_000,
    upgradeCosts: [350_000, 700_000],
    shortEffect: 'Tự gắp sườn Vàng thơm (65–75%) & đặt sườn mới',
    description:
      'Đứng cạnh bếp than, tự động gắp sườn chín vào khay giữ nóng chống cháy và đặt sườn mới khi vỉ trống.',
    shirtColor: '#EA580C',
    hatColor: '#FFFFFF',
  },
  waiter: {
    role: 'waiter',
    name: 'Chạy bàn',
    dailySalary: 200_000,
    hireCost: 200_000,
    upgradeCosts: [400_000, 800_000],
    shortEffect: 'Tự chạy A* bưng dĩa cơm đã lắp sẵn ra bàn',
    description:
      'Vận hành máy trạng thái IDLE -> SERVE_ORDER di chuyển bằng A* để giao dĩa cơm từ quầy tới khách.',
    shirtColor: '#1F5E55',
    hatColor: '#FCD34D',
  },
  cashier: {
    role: 'cashier',
    name: 'Thu ngân',
    dailySalary: 220_000,
    hireCost: 220_000,
    upgradeCosts: [450_000, 900_000],
    shortEffect: 'Tính tiền nhanh (+10% tốc độ quay vòng bàn / cấp)',
    description:
      'Trực tại quầy kính để thu tiền tự động ngay khi khách ăn xong, giúp bàn trống nhanh hơn.',
    shirtColor: '#7C3AED',
    hatColor: '#FDE68A',
  },
};

export const STAFF_ROLES_LIST: StaffRoleDefinition[] = [
  STAFF_CATALOG.assistant_chef,
  STAFF_CATALOG.waiter,
  STAFF_CATALOG.cashier,
];

export interface ReadyPlateOrder {
  id: string;
  customerId: string;
  items: MenuItemId[];
  assignedWaiterId: string | null;
}

export interface StaffMemberEntity {
  id: string;
  role: StaffRole;
  name: string;
  level: 1 | 2 | 3;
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
  path: GridPoint[];
  pathIndex: number;
  actionCooldown: number;
  walkPhase: number;
}

export function getStaffUpgradeCost(member: StaffMemberEntity): number | null {
  if (member.level >= 3) return null;
  const def = STAFF_CATALOG[member.role];
  return def.upgradeCosts[member.level - 1];
}

export function computeTotalDailyPayroll(staff: StaffMemberEntity[]): number {
  return staff.reduce((sum, s) => sum + s.dailySalary, 0);
}

/**
 * Total table-turnover speed boost from hired Cashiers (+10% per cashier level).
 */
export function computeCashierTurnoverMultiplier(staff: StaffMemberEntity[]): number {
  const totalLevels = staff
    .filter((s) => s.role === 'cashier')
    .reduce((sum, s) => sum + s.level, 0);
  return 1 + totalLevels * 0.1;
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
  let cashierIdx = 0;

  return staff.map((s) => {
    let home: GridPoint;
    if (s.role === 'assistant_chef') {
      home = findWalkableNear(grillPos.x + chefIdx, grillPos.y + 2);
      chefIdx += 1;
    } else if (s.role === 'waiter') {
      home = findWalkableNear(counterPos.x + 1 + waiterIdx, counterPos.y + 2);
      waiterIdx += 1;
    } else {
      home = findWalkableNear(counterPos.x + cashierIdx, counterPos.y + 2);
      cashierIdx += 1;
    }

    return {
      ...s,
      x: home.x,
      y: home.y,
      homeX: home.x,
      homeY: home.y,
      fsmState: 'IDLE',
      cleaningTableId: null,
      carryingOrderId: null,
      carryingItems: null,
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
