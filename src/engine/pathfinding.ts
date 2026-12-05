import {
  FURNITURE_CATALOG,
  FurnitureRotation,
  PlacedFurnitureItem,
  PlacedItemType,
  getRotatedDimensions,
  getTableGeometry,
  isWallProtectedCell,
} from '../data/furniture';

export interface GridPoint {
  x: number;
  y: number;
}

export interface PathGrid {
  width: number;
  height: number;
  /** walkable[y][x] === true means customers can traverse cell (x, y) */
  walkable: boolean[][];
}

export interface PlacementCheckResult {
  ok: boolean;
  reason: string | null;
}

export interface LayoutValidationResult {
  valid: boolean;
  reason: string | null;
  reachableTiles: Set<string>;
  blockedTargets: string[];
}

const DIRS_4: readonly GridPoint[] = [
  { x: 0, y: -1 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
];

export function tileKey(x: number, y: number): string {
  return `${x},${y}`;
}

function clampInt(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.floor(val)));
}

/**
 * Builds a dynamic 2D walkability grid from shop dimensions and placed furniture.
 * Row y === 0 is always back wall (unwalkable); door cells remain walkable.
 */
export function buildPathGrid(
  width: number,
  height: number,
  items: PlacedFurnitureItem[],
): PathGrid {
  const walkable: boolean[][] = Array.from({ length: height }, (_, y) =>
    Array.from({ length: width }, () => y >= 1),
  );

  for (const item of items) {
    if (item.type === 'door') continue;
    if (item.y === 0) continue; // Back-wall mounted decor does not obstruct floor tiles

    const { width: iw, height: ih } = getRotatedDimensions(
      item.type,
      item.rotation,
      item.isMainCounter,
    );

    for (let cy = item.y; cy < item.y + ih; cy++) {
      if (cy < 0 || cy >= height) continue;
      for (let cx = item.x; cx < item.x + iw; cx++) {
        if (cx < 0 || cx >= width) continue;
        walkable[cy][cx] = false;
      }
    }
  }

  // Explicitly ensure door tiles remain walkable
  for (const item of items) {
    if (item.type !== 'door') continue;
    const { width: dw, height: dh } = getRotatedDimensions('door', item.rotation);
    for (let cy = item.y; cy < item.y + dh; cy++) {
      if (cy < 1 || cy >= height) continue;
      for (let cx = item.x; cx < item.x + dw; cx++) {
        if (cx < 0 || cx >= width) continue;
        walkable[cy][cx] = true;
      }
    }
  }

  return { width, height, walkable };
}

/**
 * Checks whether a candidate furniture item can be placed or moved to (x, y, rotation)
 * without out-of-bounds, overlaps, wall restrictions, or trapped table seats.
 */
export function canPlaceFurnitureAt(
  gridWidth: number,
  gridHeight: number,
  items: PlacedFurnitureItem[],
  candidate: {
    id?: string;
    type: PlacedItemType;
    x: number;
    y: number;
    rotation: FurnitureRotation;
    isMainCounter?: boolean;
  },
): PlacementCheckResult {
  if (candidate.type === 'door') {
    return { ok: false, reason: 'Không thể di chuyển cửa chính' };
  }

  const def =
    candidate.type === 'takeout_counter' ? null : FURNITURE_CATALOG[candidate.type];
  const { width, height } = getRotatedDimensions(
    candidate.type,
    candidate.rotation,
    candidate.isMainCounter,
  );

  if (
    candidate.x < 0 ||
    candidate.y < 0 ||
    candidate.x + width > gridWidth ||
    candidate.y + height > gridHeight
  ) {
    return { ok: false, reason: 'Ngoài phạm vi mặt bằng' };
  }

  // Wall row rules (y === 0)
  if (candidate.y === 0) {
    if (!def?.wallAllowed) {
      return { ok: false, reason: 'Vật phẩm này phải đặt dưới sàn' };
    }
    if (height > 1) {
      return { ok: false, reason: 'Nhấn R xoay ngang để gắn tường' };
    }
    for (let cx = candidate.x; cx < candidate.x + width; cx++) {
      if (isWallProtectedCell(gridWidth, cx, 0)) {
        return { ok: false, reason: 'Trùng biển hiệu hoặc cửa sổ' };
      }
    }
  }

  // Rectangle collision against other placed items
  for (const other of items) {
    if (candidate.id && other.id === candidate.id) continue;
    const { width: ow, height: oh } = getRotatedDimensions(
      other.type,
      other.rotation,
      other.isMainCounter,
    );

    const overlapsX = candidate.x < other.x + ow && candidate.x + width > other.x;
    const overlapsY = candidate.y < other.y + oh && candidate.y + height > other.y;
    if (overlapsX && overlapsY) {
      return { ok: false, reason: `Trùng vị trí ${other.label}` };
    }
  }

  // Table seat access tile must be on walkable floor and unobstructed
  if (def?.isTable) {
    const geom = getTableGeometry(candidate.x, candidate.y, candidate.rotation);
    const sx = geom.seatTile.x;
    const sy = geom.seatTile.y;

    if (sx < 0 || sx >= gridWidth || sy < 1 || sy >= gridHeight) {
      return { ok: false, reason: 'Ghế ngồi bị kẹt mép tường — nhấn R để xoay' };
    }

    for (const other of items) {
      if (candidate.id && other.id === candidate.id) continue;
      if (other.y === 0 && other.type !== 'door') continue;
      const { width: ow, height: oh } = getRotatedDimensions(
        other.type,
        other.rotation,
        other.isMainCounter,
      );
      if (sx >= other.x && sx < other.x + ow && sy >= other.y && sy < other.y + oh) {
        return {
          ok: false,
          reason: `Ghế ngồi đè lên ${other.label} — nhấn R để xoay`,
        };
      }
    }
  } else if (candidate.y >= 1) {
    // Non-table floor items cannot cover any existing table's seat tile
    for (const other of items) {
      if (candidate.id && other.id === candidate.id) continue;
      if (other.type !== 'table_inox' && other.type !== 'table_vintage') continue;
      const geom = getTableGeometry(other.x, other.y, other.rotation);
      const sx = geom.seatTile.x;
      const sy = geom.seatTile.y;
      if (
        sx >= candidate.x &&
        sx < candidate.x + width &&
        sy >= candidate.y &&
        sy < candidate.y + height
      ) {
        return { ok: false, reason: `Chắn ghế ngồi của ${other.label}` };
      }
    }
  }

  return { ok: true, reason: null };
}

/**
 * 4-direction A* pathfinding on dynamic shop grid (Manhattan heuristic).
 * Returns a sequence of grid tiles from `start` to `goal`, or `[]` if unreachable.
 */
export function findPathAStar(
  grid: PathGrid,
  start: GridPoint,
  goal: GridPoint,
): GridPoint[] {
  const sx = clampInt(start.x, 0, grid.width - 1);
  const sy = clampInt(start.y, 0, grid.height - 1);
  const gx = clampInt(goal.x, 0, grid.width - 1);
  const gy = clampInt(goal.y, 0, grid.height - 1);

  if (!grid.walkable[gy]?.[gx]) {
    return [];
  }

  // Fallback if start tile happens to sit slightly inside edge
  let actualStart: GridPoint = { x: sx, y: sy };
  if (!grid.walkable[sy]?.[sx]) {
    const fallback = DIRS_4.map((d) => ({ x: sx + d.x, y: sy + d.y })).find(
      (p) =>
        p.x >= 0 &&
        p.x < grid.width &&
        p.y >= 1 &&
        p.y < grid.height &&
        grid.walkable[p.y][p.x],
    );
    if (!fallback) return [];
    actualStart = fallback;
  }

  if (actualStart.x === gx && actualStart.y === gy) {
    return [actualStart];
  }

  const startKey = tileKey(actualStart.x, actualStart.y);
  const goalKey = tileKey(gx, gy);

  interface AStarNode {
    x: number;
    y: number;
    g: number;
    f: number;
    dirIndex: number;
  }

  const open: AStarNode[] = [
    {
      x: actualStart.x,
      y: actualStart.y,
      g: 0,
      f: Math.abs(actualStart.x - gx) + Math.abs(actualStart.y - gy),
      dirIndex: -1,
    },
  ];
  const bestG = new Map<string, number>([[startKey, 0]]);
  const cameFrom = new Map<string, GridPoint>();
  const closed = new Set<string>();

  while (open.length > 0) {
    let bestIdx = 0;
    for (let i = 1; i < open.length; i++) {
      if (open[i].f < open[bestIdx].f) {
        bestIdx = i;
      }
    }
    const current = open.splice(bestIdx, 1)[0];
    const currKey = tileKey(current.x, current.y);

    if (currKey === goalKey) {
      const path: GridPoint[] = [];
      let trace: GridPoint | undefined = { x: gx, y: gy };
      while (trace) {
        path.push(trace);
        trace = cameFrom.get(tileKey(trace.x, trace.y));
      }
      path.reverse();
      return path;
    }

    if (closed.has(currKey)) continue;
    closed.add(currKey);

    for (let dIdx = 0; dIdx < DIRS_4.length; dIdx++) {
      const d = DIRS_4[dIdx];
      const nx = current.x + d.x;
      const ny = current.y + d.y;
      if (nx < 0 || nx >= grid.width || ny < 1 || ny >= grid.height) continue;
      if (!grid.walkable[ny][nx]) continue;

      const nKey = tileKey(nx, ny);
      if (closed.has(nKey)) continue;

      // Tiny turn cost keeps customer paths straight along aisles instead of zig-zagging
      const turnPenalty =
        current.dirIndex !== -1 && current.dirIndex !== dIdx ? 0.001 : 0;
      const tentativeG = current.g + 1 + turnPenalty;
      const prevBest = bestG.get(nKey);
      if (prevBest === undefined || tentativeG < prevBest) {
        bestG.set(nKey, tentativeG);
        cameFrom.set(nKey, { x: current.x, y: current.y });
        const h = Math.abs(nx - gx) + Math.abs(ny - gy);
        open.push({
          x: nx,
          y: ny,
          g: tentativeG,
          f: tentativeG + h,
          dirIndex: dIdx,
        });
      }
    }
  }

  return [];
}

/**
 * Converts a 4-way grid tile path into collinear-simplified world-coordinate waypoints
 * ending smoothly at `exactGoalWorld`.
 */
export function buildCustomerWaypoints(
  grid: PathGrid,
  startWorld: GridPoint,
  goalTile: GridPoint,
  exactGoalWorld: GridPoint,
): GridPoint[] {
  const startTile: GridPoint = {
    x: clampInt(startWorld.x, 0, grid.width - 1),
    y: clampInt(startWorld.y, 1, grid.height - 1),
  };

  const cells = findPathAStar(grid, startTile, goalTile);
  if (cells.length === 0) {
    return [{ x: exactGoalWorld.x, y: exactGoalWorld.y }];
  }

  // Keep only turning points (collinear points removed) so motion stays strictly orthogonal
  const simplified: GridPoint[] = [];
  for (let i = 0; i < cells.length; i++) {
    if (i === 0 || i === cells.length - 1) {
      simplified.push(cells[i]);
      continue;
    }
    const prev = cells[i - 1];
    const curr = cells[i];
    const next = cells[i + 1];
    const dx1 = curr.x - prev.x;
    const dy1 = curr.y - prev.y;
    const dx2 = next.x - curr.x;
    const dy2 = next.y - curr.y;
    if (dx1 !== dx2 || dy1 !== dy2) {
      simplified.push(curr);
    }
  }

  const waypoints: GridPoint[] = simplified
    .slice(1) // Skip start cell center so customer moves directly forward from spawn/seat
    .map((cell) => ({ x: cell.x + 0.5, y: cell.y + 0.5 }));

  if (waypoints.length === 0) {
    waypoints.push({ x: exactGoalWorld.x, y: exactGoalWorld.y });
  } else {
    waypoints[waypoints.length - 1] = {
      x: exactGoalWorld.x,
      y: exactGoalWorld.y,
    };
  }

  return waypoints;
}

/**
 * Validates the shop layout using 4-way BFS starting from `doorPos`.
 * Blocks opening the shop if furniture cuts off paths to ANY dining table or kitchen station.
 */
export function validateLayout(
  grid: { width: number; height: number } | PathGrid,
  doorPos: GridPoint,
  items: PlacedFurnitureItem[],
): LayoutValidationResult {
  const pathGrid: PathGrid =
    'walkable' in grid ? grid : buildPathGrid(grid.width, grid.height, items);

  const tables = items.filter(
    (item) => item.type === 'table_inox' || item.type === 'table_vintage',
  );
  const kitchenStations = items.filter(
    (item) =>
      item.type === 'grill_1' ||
      item.type === 'grill_3' ||
      item.type === 'rice_cabinet' ||
      item.type === 'takeout_counter',
  );
  const grills = items.filter(
    (item) => item.type === 'grill_1' || item.type === 'grill_3',
  );
  const riceCabinets = items.filter((item) => item.type === 'rice_cabinet');

  if (tables.length === 0) {
    return {
      valid: false,
      reason: 'Quán cần có ít nhất 1 bàn ăn để đón khách!',
      reachableTiles: new Set(),
      blockedTargets: [],
    };
  }
  if (grills.length === 0) {
    return {
      valid: false,
      reason: 'Quán cần có ít nhất 1 bếp nướng sườn!',
      reachableTiles: new Set(),
      blockedTargets: [],
    };
  }
  if (riceCabinets.length === 0) {
    return {
      valid: false,
      reason: 'Quán cần có ít nhất 1 tủ cơm để phục vụ!',
      reachableTiles: new Set(),
      blockedTargets: [],
    };
  }

  const startX = clampInt(doorPos.x, 0, pathGrid.width - 1);
  const startY = clampInt(doorPos.y, 1, pathGrid.height - 1);

  if (!pathGrid.walkable[startY]?.[startX]) {
    return {
      valid: false,
      reason: 'Cửa vào đang bị vật phẩm chặn kín!',
      reachableTiles: new Set(),
      blockedTargets: ['door-main'],
    };
  }

  // 4-direction BFS from doorPos
  const reachableTiles = new Set<string>([tileKey(startX, startY)]);
  const queue: GridPoint[] = [{ x: startX, y: startY }];
  let head = 0;

  while (head < queue.length) {
    const curr = queue[head++];
    for (const d of DIRS_4) {
      const nx = curr.x + d.x;
      const ny = curr.y + d.y;
      if (nx < 0 || nx >= pathGrid.width || ny < 1 || ny >= pathGrid.height) continue;
      if (!pathGrid.walkable[ny][nx]) continue;
      const key = tileKey(nx, ny);
      if (reachableTiles.has(key)) continue;
      reachableTiles.add(key);
      queue.push({ x: nx, y: ny });
    }
  }

  const blockedTargets: string[] = [];
  let firstBlockedReason: string | null = null;

  // 1. Check reachability to every dining table seat
  for (const table of tables) {
    const geom = getTableGeometry(table.x, table.y, table.rotation);
    const sx = geom.seatTile.x;
    const sy = geom.seatTile.y;

    const inBounds =
      sx >= 0 && sx < pathGrid.width && sy >= 1 && sy < pathGrid.height;
    const seatWalkable = inBounds && pathGrid.walkable[sy][sx];
    const seatReachable = seatWalkable && reachableTiles.has(tileKey(sx, sy));

    if (!seatReachable) {
      blockedTargets.push(table.id);
      if (!firstBlockedReason) {
        firstBlockedReason = `Đồ đạc đang bịt kín lối đi từ cửa tới ${table.label}!`;
      }
    }
  }

  // 2. Check reachability to every kitchen station (must have at least 1 reachable 4-adjacent floor tile)
  for (const station of kitchenStations) {
    const { width: sw, height: sh } = getRotatedDimensions(
      station.type,
      station.rotation,
      station.isMainCounter,
    );

    let hasAccess = false;
    for (let sy = station.y; sy < station.y + sh && !hasAccess; sy++) {
      for (let sx = station.x; sx < station.x + sw && !hasAccess; sx++) {
        for (const d of DIRS_4) {
          const ax = sx + d.x;
          const ay = sy + d.y;
          if (ax < 0 || ax >= pathGrid.width || ay < 1 || ay >= pathGrid.height) {
            continue;
          }
          if (reachableTiles.has(tileKey(ax, ay))) {
            hasAccess = true;
            break;
          }
        }
      }
    }

    if (!hasAccess) {
      blockedTargets.push(station.id);
      if (!firstBlockedReason) {
        firstBlockedReason = `Đồ đạc đang bịt kín lối đi vào khu bếp (${station.label})!`;
      }
    }
  }

  return {
    valid: blockedTargets.length === 0,
    reason: firstBlockedReason,
    reachableTiles,
    blockedTargets,
  };
}
