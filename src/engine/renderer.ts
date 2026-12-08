import { BRANCHES, FloorTheme } from '../data/branches';
import {
  FURNITURE_CATALOG,
  FurnitureRotation,
  PlacedFurnitureItem,
  PlacedItemType,
  getRotatedDimensions,
  getTableGeometry,
  isWallProtectedCell,
} from '../data/furniture';
import { DRINK_CATALOG, ECONOMY_CONFIG, MENU_ITEMS, MenuItemId, TableEntity } from '../data/menu';
import { canPlaceFurnitureAt } from './pathfinding';
import { CHIIKAWA_INK, CatExpression, drawCuteCat } from './catRenderer';
import {
  FatDogEntity,
  OwnerCatEntity,
  STAFF_CATALOG,
  StaffMemberEntity,
} from './staffAI';
import { CustomerEntity, GameStoreState, GrillSlot } from '../store/useGameStore';

export interface HoverTarget {
  kind: 'customer' | 'grill' | 'trash' | 'dirty_table' | 'cat' | 'dog' | null;
  id: string | null;
}

export interface BuildHoverState {
  gx: number;
  gy: number;
  hoveredItemId: string | null;
}

let cachedTileCanvas: HTMLCanvasElement | null = null;
let cachedTileSize = 0;
let cachedFloorTheme: FloorTheme | null = null;

/** Pre-renders a crisp branch floor tile for 60fps blitting across all 4 Saigon branch themes */
function getFloorTilePattern(tileSize: number, theme: FloorTheme): HTMLCanvasElement {
  const rounded = Math.max(32, Math.round(tileSize));
  if (cachedTileCanvas && cachedTileSize === rounded && cachedFloorTheme === theme) {
    return cachedTileCanvas;
  }

  const off = document.createElement('canvas');
  off.width = rounded;
  off.height = rounded;
  const ctx = off.getContext('2d');
  if (!ctx) return off;

  const s = rounded;
  const half = s / 2;

  if (theme === 'ceramic_modern') {
    // Đường Nguyễn Trãi: Nền gạch men sáng hiện đại
    ctx.fillStyle = '#F5F7FA';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = Math.max(1, s * 0.03);
    ctx.strokeRect(0.5, 0.5, s - 1, s - 1);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.beginPath();
    ctx.moveTo(s * 0.14, s * 0.14);
    ctx.lineTo(s * 0.44, s * 0.14);
    ctx.lineTo(s * 0.14, s * 0.44);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(14, 165, 233, 0.1)';
    ctx.beginPath();
    ctx.arc(half, half, s * 0.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (theme === 'granite_gold') {
    // Đường Phan Xích Long: Nền đá granite vàng ấm
    ctx.fillStyle = '#EAD7B7';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = '#C4A574';
    ctx.lineWidth = Math.max(1, s * 0.025);
    ctx.strokeRect(0.5, 0.5, s - 1, s - 1);

    // Granite mineral speckles
    const specks = [
      [0.2, 0.25, '#B45309'],
      [0.72, 0.22, '#78350F'],
      [0.35, 0.65, '#FFFBEB'],
      [0.8, 0.72, '#92400E'],
      [0.52, 0.44, '#D97706'],
      [0.18, 0.8, '#92400E'],
    ] as const;
    for (const [px, py, col] of specks) {
      ctx.fillStyle = col;
      ctx.globalAlpha = 0.28;
      ctx.beginPath();
      ctx.arc(s * px, s * py, Math.max(1.2, s * 0.038), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(180, 83, 9, 0.15)';
    ctx.strokeRect(s * 0.1, s * 0.1, s * 0.8, s * 0.8);
  } else if (theme === 'wood_luxury') {
    // Đại Lộ Lê Lợi / Thảo Điền: Nền gỗ sang trọng
    ctx.fillStyle = '#B8895A';
    ctx.fillRect(0, 0, s, s);

    // 3 horizontal hardwood planks per tile with alternating warm walnut tones
    const plankH = s / 3;
    const plankColors = ['#BA8B5B', '#AE7D4E', '#C39464'];
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = plankColors[i];
      ctx.fillRect(0, i * plankH, s, plankH);
      ctx.strokeStyle = '#7C512D';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, i * plankH);
      ctx.lineTo(s, i * plankH);
      ctx.stroke();

      // Subtle wood grain line
      ctx.strokeStyle = 'rgba(92, 56, 28, 0.2)';
      ctx.beginPath();
      ctx.moveTo(s * 0.12, i * plankH + plankH * 0.5);
      ctx.lineTo(s * 0.88, i * plankH + plankH * 0.55);
      ctx.stroke();
    }
  } else {
    // Hẻm Xóm Chiếu: Nền gạch bông Sài Gòn cũ ấm cúng
    ctx.fillStyle = '#EFE6D5';
    ctx.fillRect(0, 0, s, s);

    ctx.strokeStyle = '#D7C9B1';
    ctx.lineWidth = Math.max(1, s * 0.025);
    ctx.strokeRect(0.5, 0.5, s - 1, s - 1);

    ctx.strokeStyle = 'rgba(37, 100, 90, 0.16)';
    ctx.lineWidth = Math.max(1, s * 0.02);
    ctx.strokeRect(s * 0.08, s * 0.08, s * 0.84, s * 0.84);

    ctx.fillStyle = 'rgba(204, 134, 48, 0.24)';
    const corners = [
      [0, 0],
      [s, 0],
      [s, s],
      [0, s],
    ];
    for (const [cx, cy] of corners) {
      ctx.beginPath();
      ctx.arc(cx, cy, s * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = 'rgba(31, 94, 85, 0.24)';
    ctx.beginPath();
    ctx.moveTo(half, s * 0.16);
    ctx.quadraticCurveTo(half + s * 0.07, half - s * 0.07, s * 0.84, half);
    ctx.quadraticCurveTo(half + s * 0.07, half + s * 0.07, half, s * 0.84);
    ctx.quadraticCurveTo(half - s * 0.07, half + s * 0.07, s * 0.16, half);
    ctx.quadraticCurveTo(half - s * 0.07, half - s * 0.07, half, s * 0.16);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#C98A3A';
    ctx.beginPath();
    ctx.arc(half, half, s * 0.065, 0, Math.PI * 2);
    ctx.fill();
  }

  cachedTileCanvas = off;
  cachedTileSize = rounded;
  cachedFloorTheme = theme;
  return off;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

/** Hit-test grid coordinates against placed furniture in Build Mode */
export function hitTestFurniture(
  state: GameStoreState,
  gridX: number,
  gridY: number,
): PlacedFurnitureItem | null {
  for (let i = state.furniture.length - 1; i >= 0; i--) {
    const item = state.furniture[i];
    const { width, height } = getRotatedDimensions(
      item.type,
      item.rotation,
      item.isMainCounter,
    );
    if (
      gridX >= item.x &&
      gridX <= item.x + width &&
      gridY >= item.y &&
      gridY <= item.y + height
    ) {
      return item;
    }
  }
  return null;
}

/** Hit-test grid coordinates against seated customers, grills, and trash during PLAYING */
export function hitTestShop(
  state: GameStoreState,
  gridX: number,
  gridY: number,
  extraHitGrid = 0,
): HoverTarget {
  if (state.phase === 'PLAYING') {
    for (const c of state.customers) {
      if (c.status !== 'seated') continue;
      const dist = Math.hypot(gridX - c.x, gridY - c.y);
      if (dist <= 0.82 + extraHitGrid) {
        return { kind: 'customer', id: c.id };
      }
      const table = state.tables.find((t) => t.id === c.tableId);
      if (
        table &&
        gridX >= table.x - 0.15 - extraHitGrid &&
        gridX <= table.x + table.width + 0.15 + extraHitGrid &&
        gridY >= table.y - 0.35 - extraHitGrid &&
        gridY <= table.y + table.height + 0.35 + extraHitGrid
      ) {
        return { kind: 'customer', id: c.id };
      }
    }

    for (const t of state.tables) {
      if (!t.hasDirtyDishes) continue;
      if (
        gridX >= t.x - 0.12 - extraHitGrid &&
        gridX <= t.x + t.width + 0.12 + extraHitGrid &&
        gridY >= t.y - 0.25 - extraHitGrid &&
        gridY <= t.y + t.height + 0.25 + extraHitGrid
      ) {
        return { kind: 'dirty_table', id: t.id };
      }
    }

    const grillPad = extraHitGrid * 0.6;
    for (const g of state.grills) {
      const hasSlotBelow = state.grills.some(
        (other) => other.id !== g.id && other.x === g.x && other.y === g.y + 1,
      );
      const maxY = hasSlotBelow ? g.y + 1.0 : g.y + 1.28;
      if (
        gridX >= g.x - grillPad &&
        gridX <= g.x + 1 + grillPad &&
        gridY >= g.y - grillPad &&
        gridY <= maxY + grillPad
      ) {
        return { kind: 'grill', id: g.id };
      }
    }

    const trashPad = extraHitGrid * 0.7;
    for (const trash of state.fixtures) {
      if (trash.type !== 'trash') continue;
      if (
        gridX >= trash.x - 0.1 - trashPad &&
        gridX <= trash.x + trash.width + 0.1 + trashPad &&
        gridY >= trash.y - 0.1 - trashPad &&
        gridY <= trash.y + trash.height + 0.2 + trashPad
      ) {
        return { kind: 'trash', id: trash.id };
      }
    }
  }

  // Interactive Chiikawa Cats (Owner Cat + Hired Staff Cats — never blocks customer/table clicks above!)
  const ownerDist = Math.hypot(gridX - state.ownerCat.x, gridY - state.ownerCat.y);
  if (ownerDist <= 0.66 + extraHitGrid) {
    return { kind: 'cat', id: 'owner-cat' };
  }

  const showStaff =
    state.phase === 'PLAYING' ||
    state.phase === 'PAUSED' ||
    (state.phase === 'MORNING_PREP' && !state.buildMode);
  if (showStaff) {
    for (const s of state.staff) {
      const sDist = Math.hypot(gridX - s.x, gridY - s.y);
      if (sDist <= 0.64 + extraHitGrid) {
        return { kind: 'cat', id: s.id };
      }
    }
  }

  // Interactive 50kg Fat Dog mascot ("Cậu Vàng")
  const dogDist = Math.hypot(gridX - state.fatDog.x, gridY - state.fatDog.y);
  if (dogDist <= 0.72 + extraHitGrid) {
    return { kind: 'dog', id: state.fatDog.id };
  }

  return { kind: null, id: null };
}

/** Main 60fps Cozy Saigon Eatery Canvas Renderer */
export function renderShopCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: GameStoreState,
  hover: HoverTarget,
  buildHover: BuildHoverState = { gx: -1, gy: -1, hoveredItemId: null },
) {
  const cols = state.gridWidth;
  const rows = state.gridHeight;
  const tileW = width / cols;
  const tileH = height / rows;
  const tile = Math.min(tileW, tileH);
  const offsetX = (width - tile * cols) / 2;
  const offsetY = (height - tile * rows) / 2;

  ctx.save();
  ctx.clearRect(0, 0, width, height);

  let shakeX = 0;
  let shakeY = 0;
  if (state.cameraShake > 0.1) {
    shakeX = (Math.random() - 0.5) * state.cameraShake;
    shakeY = (Math.random() - 0.5) * state.cameraShake;
  }
  ctx.translate(offsetX + shakeX, offsetY + shakeY);

  // 1. Floor (themed per active Saigon branch)
  const branchDef = BRANCHES[state.activeBranchId];
  const tileImg = getFloorTilePattern(tile, branchDef.floorTheme);
  for (let gx = 0; gx < cols; gx++) {
    for (let gy = 1; gy < rows; gy++) {
      ctx.drawImage(tileImg, gx * tile, gy * tile, tile, tile);
    }
  }

  ctx.fillStyle = '#3B2D23';
  ctx.fillRect(0, tile, tile * 0.12, tile * (rows - 1));
  ctx.fillRect(cols * tile - tile * 0.12, tile, tile * 0.12, tile * (rows - 1));
  ctx.fillRect(0, rows * tile - tile * 0.14, cols * tile, tile * 0.14);

  // 2. Back wall (y = 0 row)
  drawBackWall(ctx, cols, tile, state);

  // 2b. Build Mode faint grid & seat markers
  const isBuildOverlay = state.phase === 'MORNING_PREP' && state.buildMode;
  if (isBuildOverlay) {
    drawBuildModeGrid(ctx, cols, rows, tile, state);
  }

  // 3. Wall-mounted items (y === 0)
  for (const item of state.furniture) {
    if (item.y !== 0) continue;
    drawPlacedItemByType(ctx, item, tile, state, hover, isBuildOverlay);
  }

  // 4. Floor items (non-table fixtures, grills, amenities, decor)
  const tableById = new Map(state.tables.map((t) => [t.id, t]));
  for (const item of state.furniture) {
    if (item.y === 0) continue;
    if (item.type === 'table_inox' || item.type === 'table_vintage') continue;
    if (state.movingFurnitureId === item.id) continue; // Hide original while moving ghost
    drawPlacedItemByType(ctx, item, tile, state, hover, isBuildOverlay);
  }

  // 5. Tables (drawn from state.tables & furniture)
  for (const item of state.furniture) {
    if (item.type !== 'table_inox' && item.type !== 'table_vintage') continue;
    if (state.movingFurnitureId === item.id) continue;
    const table = tableById.get(item.id);
    if (!table) continue;
    const seatedCust = state.customers.find(
      (c) => c.tableId === table.id && (c.status === 'seated' || c.status === 'eating'),
    );
    const isSelected = Boolean(seatedCust && seatedCust.id === state.selectedCustomerId);
    const isHovered = Boolean(
      (seatedCust && hover.kind === 'customer' && hover.id === seatedCust.id) ||
        (table.hasDirtyDishes && hover.kind === 'dirty_table' && hover.id === table.id),
    );
    drawTableItem(ctx, table, tile, state, seatedCust || null, isSelected, isHovered);
  }

  // 6. Build Mode selection & blocked-target highlights
  if (isBuildOverlay) {
    drawBuildSelectionAndWarnings(ctx, tile, state, buildHover);
  }

  // 7. Customers, Owner Cat, 50kg Fat Dog & AI Staff (sorted by Y for clean 2D overlap depth)
  type DepthActor =
    | { kind: 'customer'; y: number; entity: CustomerEntity }
    | { kind: 'staff'; y: number; entity: StaffMemberEntity }
    | { kind: 'ownerCat'; y: number; entity: OwnerCatEntity }
    | { kind: 'fatDog'; y: number; entity: FatDogEntity };

  const actors: DepthActor[] = [
    ...state.customers.map((entity) => ({ kind: 'customer' as const, y: entity.y, entity })),
    { kind: 'ownerCat' as const, y: state.ownerCat.y, entity: state.ownerCat },
    { kind: 'fatDog' as const, y: state.fatDog.y, entity: state.fatDog },
    ...(state.phase === 'PLAYING' ||
    state.phase === 'PAUSED' ||
    (state.phase === 'MORNING_PREP' && !state.buildMode)
      ? state.staff.map((entity) => ({ kind: 'staff' as const, y: entity.y, entity }))
      : []),
  ].sort((a, b) => a.y - b.y);

  for (const actor of actors) {
    if (actor.kind === 'staff') {
      drawStaffMember(
        ctx,
        actor.entity,
        tile,
        state,
        hover.kind === 'cat' && hover.id === actor.entity.id,
      );
    } else if (actor.kind === 'ownerCat') {
      drawOwnerCat(
        ctx,
        actor.entity,
        tile,
        state,
        hover.kind === 'cat' && hover.id === 'owner-cat',
      );
    } else if (actor.kind === 'fatDog') {
      drawFatDogMascot(
        ctx,
        actor.entity,
        tile,
        state,
        hover.kind === 'dog',
      );
    } else {
      const c = actor.entity;
      const isSelected = c.id === state.selectedCustomerId;
      const isHovered = hover.kind === 'customer' && hover.id === c.id;
      drawCustomer(ctx, c, tile, state, isSelected, isHovered);
    }
  }

  // 8. Order speech bubbles & patience bars
  const sortedCustomers = [...state.customers].sort((a, b) => a.y - b.y);
  for (const c of sortedCustomers) {
    if (c.status === 'seated') {
      const isSelected = c.id === state.selectedCustomerId;
      const isLocked = c.id === state.lockedOrderId;
      drawCustomerOrderBubble(ctx, c, tile, isSelected, isLocked);
    }
  }

  // 9. Particles
  for (const p of state.particles) {
    const progress = p.life / p.maxLife;
    const alpha = Math.max(0, p.alpha * (1 - progress));
    ctx.save();
    ctx.globalAlpha = alpha;
    const px = p.x * tile;
    const py = p.y * tile;

    if (p.kind === 'star') {
      ctx.fillStyle = p.color;
      ctx.translate(px, py);
      ctx.rotate(progress * 4);
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
        const rOuter = p.size;
        const rInner = p.size * 0.45;
        ctx.lineTo(Math.cos(a) * rOuter, Math.sin(a) * rOuter);
        ctx.lineTo(Math.cos(a + Math.PI / 5) * rInner, Math.sin(a + Math.PI / 5) * rInner);
      }
      ctx.closePath();
      ctx.fill();
    } else if (p.kind === 'heart') {
      ctx.fillStyle = p.color;
      ctx.translate(px, py);
      const s = p.size * 1.15;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.35);
      ctx.bezierCurveTo(-s * 1.1, -s * 0.45, -s * 0.55, -s * 1.25, 0, -s * 0.4);
      ctx.bezierCurveTo(s * 0.55, -s * 1.25, s * 1.1, -s * 0.45, 0, s * 0.35);
      ctx.closePath();
      ctx.fill();
    } else if (p.kind === 'petal') {
      ctx.fillStyle = p.color;
      ctx.translate(px, py);
      ctx.rotate(progress * 3.4);
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size * 1.05, p.size * 0.58, 0.35, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(px, py, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 10. Floating Feedback Texts
  for (const ft of state.floatingTexts) {
    const t = ft.life / ft.maxLife;
    const alpha = t < 0.7 ? 1 : Math.max(0, (1 - t) / 0.3);
    const px = ft.x * tile;
    const py = ft.y * tile;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.font = `700 ${Math.round(tile * 0.26)}px "Plus Jakarta Sans", sans-serif`;
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(28, 24, 21, 0.85)';
    ctx.strokeText(ft.text, px, py);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, px, py);

    if (ft.subtext) {
      ctx.font = `600 ${Math.round(tile * 0.19)}px "Plus Jakarta Sans", sans-serif`;
      ctx.lineWidth = 3;
      ctx.strokeText(ft.subtext, px, py + tile * 0.26);
      ctx.fillStyle = '#FEF3C7';
      ctx.fillText(ft.subtext, px, py + tile * 0.26);
    }
    ctx.restore();
  }

  // 11. Build Mode Ghost Preview (drawn on top so green/red silhouette is unmistakable)
  if (isBuildOverlay) {
    drawBuildGhostPreview(ctx, tile, state, buildHover);
  }

  // 12. Time-of-Day Daylight / Evening Warmth Atmosphere + Power Outage Tint
  drawDaylightTint(
    ctx,
    cols * tile,
    rows * tile,
    state.gameMinutes,
    state.phase === 'MORNING_PREP',
    state.isPowerOutageActive,
  );

  ctx.restore();
}

function drawBackWall(
  ctx: CanvasRenderingContext2D,
  cols: number,
  tile: number,
  state: GameStoreState,
) {
  const wallH = tile * 0.98;
  const wallW = cols * tile;

  const grad = ctx.createLinearGradient(0, 0, 0, wallH);
  grad.addColorStop(0, '#D9C8A9');
  grad.addColorStop(1, '#CBB591');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, wallW, wallH);

  ctx.fillStyle = '#533B2C';
  ctx.fillRect(0, wallH - tile * 0.14, wallW, tile * 0.16);

  const shadowGrad = ctx.createLinearGradient(0, wallH, 0, wallH + tile * 0.35);
  shadowGrad.addColorStop(0, 'rgba(35, 24, 16, 0.22)');
  shadowGrad.addColorStop(1, 'rgba(35, 24, 16, 0)');
  ctx.fillStyle = shadowGrad;
  ctx.fillRect(0, wallH, wallW, tile * 0.35);

  // Vintage green Saigon louver windows on left & right wall edges
  const winPositions = [0.15, cols - 1.05];
  for (const wx of winPositions) {
    const x = wx * tile;
    const y = tile * 0.14;
    const w = tile * 0.85;
    const h = tile * 0.65;
    drawRoundedRect(ctx, x, y, w, h, 4);
    ctx.fillStyle = '#24584E';
    ctx.fill();
    ctx.strokeStyle = '#183D36';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(235, 224, 198, 0.35)';
    ctx.lineWidth = 1.5;
    for (let i = 1; i <= 4; i++) {
      const ly = y + (h / 5) * i;
      ctx.beginPath();
      ctx.moveTo(x + 4, ly);
      ctx.lineTo(x + w - 4, ly);
      ctx.stroke();
    }
  }

  // Center vintage Saigon wooden signboard
  const signW = tile * 3.8;
  const signH = tile * 0.62;
  const signX = (wallW - signW) / 2;
  const signY = tile * 0.16;

  drawRoundedRect(ctx, signX, signY, signW, signH, 6);
  ctx.fillStyle = '#7E2118';
  ctx.fill();
  ctx.strokeStyle = '#E5B45B';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = '#FDF2D6';
  ctx.font = `700 ${Math.round(tile * 0.23)}px "Playfair Display", Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(BRANCHES[state.activeBranchId].signboardTitle, wallW / 2, signY + signH / 2 + 1);

  // Dynamic Edison bulbs spaced neatly outside signboard and windows
  const isEvening = state.gameMinutes >= 17 * 60 + 30;
  const hasLampUpgrade = state.upgrades.includes('golden_cabinet');
  const signLeft = cols / 2 - 2.1;
  const signRight = cols / 2 + 2.1;
  const bulbXs: number[] = [];
  for (let x = 2.0; x <= cols - 2.0; x += 2.5) {
    if (x > signLeft && x < signRight) continue;
    bulbXs.push(x);
  }
  for (const bx of bulbXs) {
    const px = bx * tile;
    const py = tile * 0.22;
    const glowRadius = tile * (isEvening || hasLampUpgrade ? 0.65 : 0.38);
    const glow = ctx.createRadialGradient(px, py, 2, px, py, glowRadius);
    glow.addColorStop(0, isEvening ? 'rgba(255, 214, 102, 0.55)' : 'rgba(255, 220, 130, 0.28)');
    glow.addColorStop(1, 'rgba(255, 214, 102, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(px, py, glowRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FCD34D';
    ctx.beginPath();
    ctx.arc(px, py, tile * 0.065, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBuildModeGrid(
  ctx: CanvasRenderingContext2D,
  cols: number,
  rows: number,
  tile: number,
  state: GameStoreState,
) {
  ctx.save();
  ctx.strokeStyle = 'rgba(35, 28, 22, 0.14)';
  ctx.lineWidth = 1;

  for (let gx = 0; gx <= cols; gx++) {
    ctx.beginPath();
    ctx.moveTo(gx * tile, tile);
    ctx.lineTo(gx * tile, rows * tile);
    ctx.stroke();
  }
  for (let gy = 1; gy <= rows; gy++) {
    ctx.beginPath();
    ctx.moveTo(0, gy * tile);
    ctx.lineTo(cols * tile, gy * tile);
    ctx.stroke();
  }

  // Highlight wall-mountable slots when holding a wallAllowed item
  const activeType = state.placingFurnitureId
    ? state.placingFurnitureId
    : state.movingFurnitureId
      ? state.furniture.find((f) => f.id === state.movingFurnitureId)?.type ?? null
      : null;

  if (
    activeType &&
    activeType !== 'door' &&
    activeType !== 'takeout_counter' &&
    FURNITURE_CATALOG[activeType].wallAllowed
  ) {
    for (let x = 0; x < cols; x++) {
      if (isWallProtectedCell(cols, x, 0)) continue;
      ctx.fillStyle = 'rgba(212, 132, 26, 0.16)';
      ctx.fillRect(x * tile + 2, 2, tile - 4, tile - 4);
      ctx.strokeStyle = 'rgba(212, 132, 26, 0.45)';
      ctx.setLineDash([3, 3]);
      ctx.strokeRect(x * tile + 2, 2, tile - 4, tile - 4);
      ctx.setLineDash([]);
    }
  }

  // Show gentle seat tile markers for all tables so player avoids blocking seats
  for (const t of state.tables) {
    if (state.movingFurnitureId === t.id) continue;
    const st = t.seatTile ?? { x: Math.floor(t.seatX), y: Math.floor(t.seatY) };
    if (st.x >= 0 && st.x < cols && st.y >= 1 && st.y < rows) {
      ctx.fillStyle = 'rgba(31, 94, 85, 0.12)';
      ctx.fillRect(st.x * tile + 4, st.y * tile + 4, tile - 8, tile - 8);
      ctx.strokeStyle = 'rgba(31, 94, 85, 0.4)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([3, 3]);
      ctx.strokeRect(st.x * tile + 4, st.y * tile + 4, tile - 8, tile - 8);
      ctx.setLineDash([]);
    }
  }

  ctx.restore();
}

function drawBuildSelectionAndWarnings(
  ctx: CanvasRenderingContext2D,
  tile: number,
  state: GameStoreState,
  buildHover: BuildHoverState,
) {
  ctx.save();

  // Blocked targets warning rings from BFS validateLayout
  if (!state.layoutValidation.valid && state.layoutValidation.blockedTargets.length > 0) {
    const pulse = 0.55 + 0.45 * Math.sin(state.ambientTime * 7);
    for (const targetId of state.layoutValidation.blockedTargets) {
      const item = state.furniture.find((f) => f.id === targetId);
      if (!item) continue;
      const { width: w, height: h } = getRotatedDimensions(
        item.type,
        item.rotation,
        item.isMainCounter,
      );
      drawRoundedRect(
        ctx,
        item.x * tile - 3,
        item.y * tile - 3,
        w * tile + 6,
        h * tile + 6,
        8,
      );
      ctx.strokeStyle = `rgba(220, 38, 38, ${pulse})`;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }

  // Hovered item highlight
  if (
    buildHover.hoveredItemId &&
    buildHover.hoveredItemId !== state.selectedFurnitureId &&
    !state.placingFurnitureId &&
    !state.movingFurnitureId
  ) {
    const item = state.furniture.find((f) => f.id === buildHover.hoveredItemId);
    if (item) {
      const { width: w, height: h } = getRotatedDimensions(
        item.type,
        item.rotation,
        item.isMainCounter,
      );
      drawRoundedRect(
        ctx,
        item.x * tile + 2,
        item.y * tile + 2,
        w * tile - 4,
        h * tile - 4,
        7,
      );
      ctx.strokeStyle = 'rgba(31, 94, 85, 0.75)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // Selected item crisp amber brackets
  if (state.selectedFurnitureId && !state.movingFurnitureId) {
    const item = state.furniture.find((f) => f.id === state.selectedFurnitureId);
    if (item) {
      const { width: w, height: h } = getRotatedDimensions(
        item.type,
        item.rotation,
        item.isMainCounter,
      );
      drawRoundedRect(
        ctx,
        item.x * tile - 2,
        item.y * tile - 2,
        w * tile + 4,
        h * tile + 4,
        8,
      );
      ctx.strokeStyle = '#D4841A';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }

  ctx.restore();
}

function drawBuildGhostPreview(
  ctx: CanvasRenderingContext2D,
  tile: number,
  state: GameStoreState,
  buildHover: BuildHoverState,
) {
  const previewGx =
    buildHover.gx >= -1 ? buildHover.gx : (state.buildCursorCell?.gx ?? -99);
  const previewGy =
    buildHover.gy >= -1 ? buildHover.gy : (state.buildCursorCell?.gy ?? -99);
  if (previewGx < -1 || previewGy < -1) return;

  const movingItem = state.movingFurnitureId
    ? state.furniture.find((f) => f.id === state.movingFurnitureId) ?? null
    : null;
  const activeType: PlacedItemType | null = state.placingFurnitureId
    ? state.placingFurnitureId
    : movingItem
      ? movingItem.type
      : null;

  if (!activeType || activeType === 'door') return;

  const def =
    activeType === 'takeout_counter' ? null : FURNITURE_CATALOG[activeType];
  const { width: w, height: h } = getRotatedDimensions(
    activeType,
    state.buildRotation,
    movingItem?.isMainCounter,
  );

  const check = canPlaceFurnitureAt(state.gridWidth, state.gridHeight, state.furniture, {
    id: movingItem?.id,
    type: activeType,
    x: previewGx,
    y: previewGy,
    rotation: state.buildRotation,
    isMainCounter: movingItem?.isMainCounter,
  });

  const affordable = movingItem ? true : def ? state.cash >= def.cost : true;
  const isValid = check.ok && affordable;
  const errorReason = !affordable ? 'Không đủ ngân quỹ' : check.reason;

  const px = previewGx * tile;
  const py = previewGy * tile;
  const pw = w * tile;
  const ph = h * tile;

  ctx.save();

  // Ghost item preview silhouette inside the footprint
  ctx.save();
  ctx.globalAlpha = 0.55;
  const ghostItem: PlacedFurnitureItem = {
    id: 'ghost-preview',
    type: activeType,
    label: movingItem?.label ?? def?.name ?? 'Quầy Mang Đi',
    x: previewGx,
    y: previewGy,
    rotation: state.buildRotation,
    purchaseCost: def?.cost ?? 0,
    isMainCounter: movingItem?.isMainCounter,
  };
  if (def?.isTable) {
    const geom = getTableGeometry(previewGx, previewGy, state.buildRotation);
    drawTableItem(
      ctx,
      {
        id: 'ghost-table',
        label: ghostItem.label,
        variant: activeType as 'table_inox' | 'table_vintage',
        rotation: state.buildRotation,
        x: previewGx,
        y: previewGy,
        width: geom.width,
        height: geom.height,
        seatX: geom.seatX,
        seatY: geom.seatY,
        seatTile: geom.seatTile,
        plateX: geom.plateX,
        plateY: geom.plateY,
      },
      tile,
      state,
      null,
      false,
      false,
    );
  } else {
    drawPlacedItemByType(ctx, ghostItem, tile, state, { kind: null, id: null }, true);
  }
  ctx.restore();

  // Green / Red translucent tint over footprint
  drawRoundedRect(ctx, px + 2, py + 2, pw - 4, ph - 4, 8);
  ctx.fillStyle = isValid ? 'rgba(22, 163, 74, 0.32)' : 'rgba(220, 38, 38, 0.36)';
  ctx.fill();
  ctx.strokeStyle = isValid ? '#15803D' : '#DC2626';
  ctx.lineWidth = 2.6;
  ctx.setLineDash([6, 4]);
  ctx.stroke();
  ctx.setLineDash([]);

  // If table, also preview the active seat tile so rotation R is crystal clear
  if (def?.isTable) {
    const geom = getTableGeometry(previewGx, previewGy, state.buildRotation);
    const sx = geom.seatTile.x * tile;
    const sy = geom.seatTile.y * tile;
    drawRoundedRect(ctx, sx + 4, sy + 4, tile - 8, tile - 8, 6);
    ctx.fillStyle = isValid ? 'rgba(22, 163, 74, 0.25)' : 'rgba(220, 38, 38, 0.25)';
    ctx.fill();
    ctx.strokeStyle = isValid ? '#16A34A' : '#DC2626';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.fillStyle = isValid ? '#14532D' : '#7F1D1D';
    ctx.font = `700 ${Math.round(tile * 0.16)}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GHẾ', sx + tile / 2, sy + tile / 2);
  }

  // Error reason pill if invalid
  if (!isValid && errorReason) {
    ctx.font = `700 ${Math.round(Math.max(11, tile * 0.18))}px "Plus Jakarta Sans", sans-serif`;
    const textW = ctx.measureText(errorReason).width + 16;
    const pillH = Math.max(22, tile * 0.36);
    const pillX = Math.max(
      4,
      Math.min(state.gridWidth * tile - textW - 4, px + pw / 2 - textW / 2),
    );
    const pillY = py > tile * 0.6 ? py - pillH - 6 : py + ph + 6;
    drawRoundedRect(ctx, pillX, pillY, textW, pillH, 6);
    ctx.fillStyle = 'rgba(127, 29, 29, 0.94)';
    ctx.fill();
    ctx.fillStyle = '#FEF2F2';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(errorReason, pillX + textW / 2, pillY + pillH / 2);
  }

  ctx.restore();
}

function drawPlacedItemByType(
  ctx: CanvasRenderingContext2D,
  item: PlacedFurnitureItem,
  tile: number,
  state: GameStoreState,
  hover: HoverTarget,
  _isBuildOverlay: boolean,
) {
  const { width: w, height: h } = getRotatedDimensions(
    item.type,
    item.rotation,
    item.isMainCounter,
  );
  const x = item.x * tile;
  const y = item.y * tile;
  const pxW = w * tile;
  const pxH = h * tile;

  switch (item.type) {
    case 'door':
      drawEntranceDoor(ctx, x, y, pxW, pxH, tile);
      break;
    case 'takeout_counter':
      drawTakeoutCounter(ctx, x, y, pxW, pxH, tile);
      break;
    case 'rice_cabinet':
      if (item.isMainCounter) {
        drawGlassCounter(ctx, x, y, pxW, pxH, tile, state, item.rotation);
      } else {
        drawCompactRiceCabinet(ctx, x, y, pxW, pxH, tile, state);
      }
      break;
    case 'drink_fridge':
      drawDrinkFridge(ctx, x, y, pxW, pxH, tile, state);
      break;
    case 'trash': {
      const hasBurnt = state.grills.some((g) => g.status === 'burnt');
      const isHovered = hover.kind === 'trash' && hover.id === item.id;
      drawTrashBin(ctx, x, y, tile, hasBurnt, isHovered);
      break;
    }
    case 'grill_3':
      drawGrillStation3(ctx, item, tile, state, hover);
      break;
    case 'grill_1':
      drawGrillStation1(ctx, item, tile, state, hover);
      break;
    case 'fan':
      drawStandingFan(ctx, x, y, tile, item.rotation, state.ambientTime, state.isPowerOutageActive);
      break;
    case 'ac':
      drawAirConditioner(ctx, x, y, pxW, pxH, tile, item.y === 0, state.ambientTime, state.isPowerOutageActive);
      break;
    case 'potted_plant':
      drawPottedPlant(ctx, x, y, tile, state.ambientTime, item.x);
      break;
    case 'saigon_poster':
      drawSaigonPoster(ctx, x, y, tile, item.y === 0, item.rotation);
      break;
    case 'lantern_gold':
      drawLanternGold(ctx, x, y, tile, item.y === 0, state.ambientTime);
      break;
    case 'altar_than_tai':
      drawAltarThanTai(ctx, x, y, tile, item.rotation, state.ambientTime);
      break;
    case 'neon_sign':
      drawNeonSign(ctx, x, y, pxW, pxH, tile, item.y === 0, state.ambientTime);
      break;
    default:
      break;
  }
}

function drawGlassCounter(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  tile: number,
  state: GameStoreState,
  rotation: FurnitureRotation,
) {
  const isVertical = rotation === 90 || rotation === 270;
  const pad = tile * 0.08;
  const cx = x + pad;
  const cy = y + pad;
  const cw = w - pad * 2;
  const ch = h - pad * 2;

  ctx.fillStyle = 'rgba(28, 22, 16, 0.18)';
  drawRoundedRect(ctx, cx + 4, cy + 7, cw, ch, 8);
  ctx.fill();

  drawRoundedRect(ctx, cx, cy, cw, ch, 8);
  const bodyGrad = ctx.createLinearGradient(cx, cy, cx, cy + ch);
  bodyGrad.addColorStop(0, '#E2E6E9');
  bodyGrad.addColorStop(1, '#B8C1C8');
  ctx.fillStyle = bodyGrad;
  ctx.fill();
  ctx.strokeStyle = '#6E7A84';
  ctx.lineWidth = 2;
  ctx.stroke();

  const gx = cx + tile * 0.14;
  const gy = cy + tile * 0.14;
  const gw = cw - tile * 0.28;
  const gh = ch - tile * 0.4;

  drawRoundedRect(ctx, gx, gy, gw, gh, 5);
  ctx.fillStyle = state.upgrades.includes('golden_cabinet') ? '#FFF5DC' : '#F4F1EA';
  ctx.fill();

  // Draw 4 trays horizontally or vertically depending on rotation
  for (let i = 0; i < 4; i++) {
    const tx = isVertical ? gx + 5 : gx + 5 + i * ((gw - 10) / 4 + 1.5);
    const ty = isVertical ? gy + 5 + i * ((gh - 10) / 4 + 1.5) : gy + 6;
    const tw = isVertical ? gw - 10 : (gw - 28) / 4;
    const th = isVertical ? (gh - 28) / 4 : gh - 12;

    drawRoundedRect(ctx, tx, ty, tw, th, 4);
    if (i === 0) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = '#D5CFC4';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    } else if (i === 1) {
      ctx.fillStyle = '#E6B87A';
      ctx.fill();
      ctx.fillStyle = '#EAB338';
      ctx.fillRect(tx + 2, ty + th * 0.52, tw - 4, th * 0.45);
    } else if (i === 2) {
      ctx.fillStyle = '#E8ECEF';
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(tx + tw * 0.5, ty + th * 0.5, Math.min(tw, th) * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(tx + tw * 0.5, ty + th * 0.5, Math.min(tw, th) * 0.12, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#4B8B5A';
      ctx.fill();
      ctx.fillStyle = '#E56F34';
      ctx.beginPath();
      ctx.arc(tx + tw * 0.35, ty + th * 0.35, Math.min(tw, th) * 0.18, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Glass glare
  ctx.save();
  drawRoundedRect(ctx, gx, gy, gw, gh, 5);
  ctx.clip();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
  ctx.beginPath();
  ctx.moveTo(gx + gw * 0.15, gy);
  ctx.lineTo(gx + gw * 0.34, gy);
  ctx.lineTo(gx + gw * 0.12, gy + gh);
  ctx.lineTo(gx - gw * 0.05, gy + gh);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  drawRoundedRect(ctx, gx, gy, gw, gh, 5);
  ctx.strokeStyle = '#7C8A94';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.fillStyle = '#334155';
  ctx.font = `700 ${Math.round(tile * 0.17)}px "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    state.hasDoubleToppingCabinet ? 'TỦ KÍNH TOPPING ĐÔI' : 'TỦ CƠM KÍNH',
    cx + cw / 2,
    cy + ch - tile * 0.13,
  );
}

function drawTakeoutCounter(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  tile: number,
) {
  const pad = tile * 0.08;
  const cx = x + pad;
  const cy = y + pad;
  const cw = w - pad * 2;
  const ch = h - pad * 2;

  ctx.fillStyle = 'rgba(28, 22, 16, 0.2)';
  drawRoundedRect(ctx, cx + 3, cy + 5, cw, ch, 7);
  ctx.fill();

  drawRoundedRect(ctx, cx, cy, cw, ch, 7);
  ctx.fillStyle = '#14532D';
  ctx.fill();
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Takeout delivery boxes waiting on shelf
  const boxSize = Math.min(cw, ch) * 0.38;
  ctx.fillStyle = '#FEF3C7';
  drawRoundedRect(ctx, cx + cw * 0.18, cy + ch * 0.2, boxSize, boxSize, 3);
  ctx.fill();
  drawRoundedRect(ctx, cx + cw * 0.62, cy + ch * 0.2, boxSize, boxSize, 3);
  ctx.fill();

  ctx.fillStyle = '#FDE68A';
  ctx.font = `700 ${Math.round(tile * 0.15)}px "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('QUẦY SHIPPER', cx + cw / 2, cy + ch * 0.78);
}

function drawDrinkFridge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  tile: number,
  state: GameStoreState,
) {
  const pad = tile * 0.09;
  const cx = x + pad;
  const cy = y + pad;
  const cw = w - pad * 2;
  const ch = h - pad * 2;

  ctx.fillStyle = 'rgba(28, 22, 16, 0.2)';
  drawRoundedRect(ctx, cx + 2, cy + 4, cw, ch, 7);
  ctx.fill();

  drawRoundedRect(ctx, cx, cy, cw, ch, 7);
  const frameGrad = ctx.createLinearGradient(cx, cy, cx, cy + ch);
  frameGrad.addColorStop(0, '#0284C7');
  frameGrad.addColorStop(1, '#0F172A');
  ctx.fillStyle = frameGrad;
  ctx.fill();
  ctx.strokeStyle = '#7DD3FC';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Chilled glass interior showing colorful Vietnamese beverage cans
  const glassPad = Math.max(3, tile * 0.08);
  drawRoundedRect(
    ctx,
    cx + glassPad,
    cy + glassPad,
    cw - glassPad * 2,
    ch - glassPad * 2 - tile * 0.12,
    4,
  );
  ctx.fillStyle = state.isPowerOutageActive ? '#CBD5E1' : '#E0F2FE';
  ctx.fill();

  const canColors = ['#D97706', '#DC2626', '#16A34A', '#EC4899'];
  const rowCount = 2;
  const colCount = 2;
  for (let r = 0; r < rowCount; r++) {
    for (let c = 0; c < colCount; c++) {
      const canX = cx + glassPad + (c + 0.5) * ((cw - glassPad * 2) / colCount);
      const canY = cy + glassPad + (r + 0.5) * ((ch - glassPad * 2 - tile * 0.14) / rowCount);
      ctx.fillStyle = canColors[(r * 2 + c) % canColors.length];
      drawRoundedRect(ctx, canX - tile * 0.075, canY - tile * 0.09, tile * 0.15, tile * 0.18, 2);
      ctx.fill();
    }
  }

  const totalDrinks = Object.values(state.drinkInventory).reduce((s, v) => s + v, 0);
  ctx.fillStyle = totalDrinks > 0 ? '#E0F2FE' : '#FCA5A5';
  ctx.font = `700 ${Math.round(Math.max(8, tile * 0.14))}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`NƯỚC ${totalDrinks}`, cx + cw / 2, cy + ch - tile * 0.09);
}

function drawCompactRiceCabinet(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  tile: number,
  state: GameStoreState,
) {
  const pad = tile * 0.1;
  const cx = x + pad;
  const cy = y + pad;
  const cw = w - pad * 2;
  const ch = h - pad * 2;

  ctx.fillStyle = 'rgba(28, 22, 16, 0.18)';
  drawRoundedRect(ctx, cx + 3, cy + 5, cw, ch, 8);
  ctx.fill();

  drawRoundedRect(ctx, cx, cy, cw, ch, 8);
  const bodyGrad = ctx.createLinearGradient(cx, cy, cx, cy + ch);
  bodyGrad.addColorStop(0, '#E2E8F0');
  bodyGrad.addColorStop(1, '#CBD5E1');
  ctx.fillStyle = bodyGrad;
  ctx.fill();
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Steaming stainless rice pot + warming pan
  const gx = cx + tile * 0.12;
  const gy = cy + tile * 0.12;
  const gw = cw - tile * 0.24;
  const gh = ch - tile * 0.42;

  drawRoundedRect(ctx, gx, gy, gw, gh, 5);
  ctx.fillStyle = '#FFFDF7';
  ctx.fill();
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Rice pot circle
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.arc(gx + gw * 0.34, gy + gh * 0.5, gh * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Subtle animated steam ring
  const pulse = 0.5 + 0.5 * Math.sin(state.ambientTime * 3);
  ctx.fillStyle = `rgba(255, 255, 255, ${0.4 + pulse * 0.3})`;
  ctx.beginPath();
  ctx.arc(gx + gw * 0.34, gy + gh * 0.5, gh * 0.18, 0, Math.PI * 2);
  ctx.fill();

  // Pork chop tray
  drawRoundedRect(ctx, gx + gw * 0.62, gy + gh * 0.16, gw * 0.3, gh * 0.68, 4);
  ctx.fillStyle = '#FDE68A';
  ctx.fill();
  ctx.fillStyle = '#C9641C';
  ctx.beginPath();
  ctx.ellipse(gx + gw * 0.77, gy + gh * 0.5, gw * 0.1, gh * 0.2, 0.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#334155';
  ctx.font = `700 ${Math.round(tile * 0.16)}px "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TỦ CƠM', cx + cw / 2, cy + ch - tile * 0.14);
}

function drawGrillStation3(
  ctx: CanvasRenderingContext2D,
  item: PlacedFurnitureItem,
  tile: number,
  state: GameStoreState,
  hover: HoverTarget,
) {
  const stationSlots = state.grills.filter((g) => g.furnitureId === item.id);
  const { width: w, height: h } = getRotatedDimensions('grill_3', item.rotation);
  const sx = item.x * tile + tile * 0.04;
  const sy = item.y * tile + tile * 0.06;
  const sw = w * tile - tile * 0.08;
  const sh = h * tile - tile * 0.16;

  ctx.fillStyle = 'rgba(25, 18, 14, 0.26)';
  drawRoundedRect(ctx, sx + 4, sy + 7, sw, sh, 8);
  ctx.fill();

  drawRoundedRect(ctx, sx, sy, sw, sh, 8);
  ctx.fillStyle = '#2B2420';
  ctx.fill();
  ctx.strokeStyle = '#52453E';
  ctx.lineWidth = 2;
  ctx.stroke();

  const glowPulse = 0.78 + 0.22 * Math.sin(state.ambientTime * 4.5);
  const bedPad = tile * 0.1;
  const bedW = sw - bedPad * 2;
  const hasTwoRowSlots = stationSlots.length > 3;
  const bedH = sh - tile * (hasTwoRowSlots ? 0.26 : 0.38);
  drawRoundedRect(ctx, sx + bedPad, sy + bedPad, bedW, bedH, 5);
  const coalGrad = ctx.createLinearGradient(sx, sy, sx, sy + bedH);
  coalGrad.addColorStop(0, `rgba(234, 88, 12, ${0.85 * glowPulse})`);
  coalGrad.addColorStop(0.55, `rgba(185, 28, 28, ${0.95 * glowPulse})`);
  coalGrad.addColorStop(1, '#451A14');
  ctx.fillStyle = coalGrad;
  ctx.fill();

  // Grate bars
  ctx.strokeStyle = 'rgba(28, 25, 23, 0.72)';
  ctx.lineWidth = 2;
  for (let gx = sx + bedPad + 6; gx < sx + sw - bedPad - 4; gx += 10) {
    ctx.beginPath();
    ctx.moveTo(gx, sy + bedPad);
    ctx.lineTo(gx, sy + bedPad + bedH);
    ctx.stroke();
  }

  const goldenStart = state.upgrades.includes('honey_marinade')
    ? ECONOMY_CONFIG.grillZones.honeyGoldenStart
    : ECONOMY_CONFIG.grillZones.defaultGoldenStart;
  const goldenEnd = state.upgrades.includes('honey_marinade')
    ? ECONOMY_CONFIG.grillZones.honeyGoldenEnd
    : ECONOMY_CONFIG.grillZones.defaultGoldenEnd;

  // Render slots belonging to this station (or preview empty hotkeys when in ghost)
  if (stationSlots.length > 0) {
    for (const g of stationSlots) {
      const isHovered = hover.kind === 'grill' && hover.id === g.id;
      drawSingleGrillSlot(ctx, g, tile, isHovered, goldenStart, goldenEnd, state.ambientTime);
    }
  }

  ctx.fillStyle = '#F5D0A9';
  ctx.font = `700 ${Math.round(tile * 0.16)}px "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    stationSlots.length > 3
      ? `ĐẠI BẾP ${stationSlots.length} VỈ`
      : 'BẾP THAN 3 VỈ',
    sx + sw / 2,
    sy + sh - tile * 0.13,
  );
}

function drawGrillStation1(
  ctx: CanvasRenderingContext2D,
  item: PlacedFurnitureItem,
  tile: number,
  state: GameStoreState,
  hover: HoverTarget,
) {
  const slot = state.grills.find((g) => g.furnitureId === item.id);
  const sx = item.x * tile + tile * 0.06;
  const sy = item.y * tile + tile * 0.06;
  const sw = tile * 0.88;
  const sh = tile * 0.88;

  ctx.fillStyle = 'rgba(25, 18, 14, 0.24)';
  drawRoundedRect(ctx, sx + 3, sy + 5, sw, sh, 8);
  ctx.fill();

  drawRoundedRect(ctx, sx, sy, sw, sh, 8);
  ctx.fillStyle = '#2B2420';
  ctx.fill();
  ctx.strokeStyle = '#6B594E';
  ctx.lineWidth = 2;
  ctx.stroke();

  const glowPulse = 0.78 + 0.22 * Math.sin(state.ambientTime * 4.5);
  drawRoundedRect(ctx, sx + 5, sy + 5, sw - 10, sh - 10, 5);
  ctx.fillStyle = `rgba(217, 70, 19, ${0.88 * glowPulse})`;
  ctx.fill();

  if (slot) {
    const goldenStart = state.upgrades.includes('honey_marinade')
      ? ECONOMY_CONFIG.grillZones.honeyGoldenStart
      : ECONOMY_CONFIG.grillZones.defaultGoldenStart;
    const goldenEnd = state.upgrades.includes('honey_marinade')
      ? ECONOMY_CONFIG.grillZones.honeyGoldenEnd
      : ECONOMY_CONFIG.grillZones.defaultGoldenEnd;
    const isHovered = hover.kind === 'grill' && hover.id === slot.id;
    drawSingleGrillSlot(ctx, slot, tile, isHovered, goldenStart, goldenEnd, state.ambientTime);
  }
}

function drawSingleGrillSlot(
  ctx: CanvasRenderingContext2D,
  g: GrillSlot,
  tile: number,
  isHovered: boolean,
  goldenStart: number,
  goldenEnd: number,
  ambientTime: number,
) {
  const cx = (g.x + 0.5) * tile;
  const cy = (g.y + 0.52) * tile;
  const slotX = g.x * tile + tile * 0.1;
  const slotY = g.y * tile + tile * 0.1;
  const slotW = tile * 0.8;
  const slotH = tile * 0.8;

  if (isHovered || g.isAboutToBurn || g.status === 'golden' || g.status === 'burnt') {
    drawRoundedRect(ctx, slotX, slotY, slotW, slotH, 6);
    if (g.isAboutToBurn && g.status !== 'burnt') {
      const pulse = 0.55 + 0.45 * Math.sin(ambientTime * 16);
      ctx.fillStyle = `rgba(234, 88, 12, ${0.16 * pulse})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(239, 68, 68, ${pulse})`;
      ctx.lineWidth = 2.8;
      ctx.stroke();
    } else if (g.status === 'golden') {
      const pulse = 0.65 + 0.35 * Math.sin(ambientTime * 8);
      ctx.strokeStyle = `rgba(252, 211, 77, ${pulse})`;
      ctx.lineWidth = 2.6;
      ctx.stroke();
    } else if (g.status === 'burnt') {
      const pulse = 0.65 + 0.35 * Math.sin(ambientTime * 11);
      ctx.strokeStyle = `rgba(248, 113, 113, ${pulse})`;
      ctx.lineWidth = 2.6;
      ctx.stroke();
    } else if (isHovered) {
      ctx.strokeStyle = 'rgba(255, 245, 225, 0.75)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  ctx.fillStyle = 'rgba(255, 247, 237, 0.78)';
  ctx.font = `700 ${Math.round(tile * 0.16)}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(g.hotkey, slotX + 4, slotY + 2);

  if (g.status === 'empty') {
    if (isHovered) {
      ctx.fillStyle = 'rgba(255, 247, 237, 0.9)';
      ctx.font = `600 ${Math.round(tile * 0.16)}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('+ Sườn', cx, cy);
    }
    return;
  }

  const scale = 1 + g.pulse * 0.16;
  ctx.save();
  ctx.translate(cx, cy - tile * 0.04);
  ctx.scale(scale, scale);

  ctx.beginPath();
  ctx.ellipse(0, 0, tile * 0.27, tile * 0.19, -0.18, 0, Math.PI * 2);

  if (g.status === 'raw') {
    ctx.fillStyle = '#E58A7E';
    ctx.fill();
    ctx.strokeStyle = '#9F3E34';
    ctx.lineWidth = 2;
    ctx.stroke();
  } else if (g.status === 'golden') {
    ctx.fillStyle = '#C9641C';
    ctx.fill();
    ctx.strokeStyle = '#6B2A09';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.strokeStyle = '#4A1D08';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(i * tile * 0.1 - 4, -tile * 0.1);
      ctx.lineTo(i * tile * 0.1 + 4, tile * 0.1);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(254, 240, 138, 0.45)';
    ctx.beginPath();
    ctx.ellipse(-tile * 0.08, -tile * 0.05, tile * 0.08, tile * 0.04, -0.3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#26211F';
    ctx.fill();
    ctx.strokeStyle = '#110E0D';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  ctx.fillStyle = g.status === 'burnt' ? '#57534E' : '#F6EFE6';
  ctx.beginPath();
  ctx.arc(tile * 0.21, -tile * 0.05, tile * 0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const barX = g.x * tile + tile * 0.14;
  const barY = g.y * tile + tile * 0.82;
  const barW = tile * 0.72;
  const barH = Math.max(5, tile * 0.1);

  ctx.fillStyle = '#1C1917';
  drawRoundedRect(ctx, barX, barY, barW, barH, 3);
  ctx.fill();

  const gStartPx = barW * (goldenStart / 100);
  const gEndPx = barW * (goldenEnd / 100);
  ctx.fillStyle = 'rgba(245, 158, 11, 0.35)';
  ctx.fillRect(barX + gStartPx, barY + 1, gEndPx - gStartPx, barH - 2);
  ctx.fillStyle = 'rgba(239, 68, 68, 0.32)';
  ctx.fillRect(barX + gEndPx, barY + 1, barW - gEndPx, barH - 2);

  const fillW = Math.max(2, barW * (Math.min(100, g.progress) / 100));
  ctx.fillStyle =
    g.status === 'burnt'
      ? '#EF4444'
      : g.isAboutToBurn
        ? '#EA580C'
        : g.status === 'golden'
          ? '#F59E0B'
          : '#FCA5A5';
  drawRoundedRect(ctx, barX, barY, fillW, barH, 3);
  ctx.fill();

  if (g.isAboutToBurn && g.status !== 'burnt') {
    const flash = Math.sin(ambientTime * 16) > 0;
    ctx.fillStyle = flash ? '#FEF08A' : '#FCA5A5';
    ctx.font = `700 ${Math.round(tile * 0.13)}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('SẮP CHÁY!', cx, slotY + tile * 0.22);
  } else if (g.status === 'golden' || g.status === 'burnt') {
    ctx.fillStyle = g.status === 'golden' ? '#FEF08A' : '#FCA5A5';
    ctx.font = `700 ${Math.round(tile * 0.14)}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(g.status === 'golden' ? 'GẮP!' : 'VỨT!', cx, slotY + tile * 0.22);
  }
}

function drawTrashBin(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tile: number,
  hasBurnt: boolean,
  isHovered: boolean,
) {
  const cx = x + tile * 0.5;
  const cy = y + tile * 0.52;
  const r = tile * 0.34;

  ctx.fillStyle = 'rgba(28, 22, 16, 0.2)';
  ctx.beginPath();
  ctx.arc(cx + 3, cy + 5, r, 0, Math.PI * 2);
  ctx.fill();

  if (hasBurnt || isHovered) {
    ctx.strokeStyle = hasBurnt ? '#EF4444' : '#94A3B8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = isHovered ? '#64748B' : '#475569';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#1E293B';
  drawRoundedRect(ctx, cx - tile * 0.14, cy - tile * 0.04, tile * 0.28, tile * 0.08, 3);
  ctx.fill();

  ctx.fillStyle = '#334155';
  ctx.font = `700 ${Math.round(tile * 0.15)}px "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('THÙNG RÁC', cx, y + tile * 0.9);
}

function drawEntranceDoor(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  tile: number,
) {
  const sunGrad = ctx.createLinearGradient(x + w / 2, y + h, x + w / 2, y - tile * 0.6);
  sunGrad.addColorStop(0, 'rgba(255, 226, 155, 0.36)');
  sunGrad.addColorStop(1, 'rgba(255, 226, 155, 0)');
  ctx.fillStyle = sunGrad;
  ctx.beginPath();
  ctx.moveTo(x - tile * 0.2, y + h);
  ctx.lineTo(x + w + tile * 0.2, y + h);
  ctx.lineTo(x + w + tile * 0.65, y - tile * 0.55);
  ctx.lineTo(x - tile * 0.65, y - tile * 0.55);
  ctx.closePath();
  ctx.fill();

  const matX = x + tile * 0.16;
  const matY = y + tile * 0.16;
  const matW = w - tile * 0.32;
  const matH = h - tile * 0.3;
  drawRoundedRect(ctx, matX, matY, matW, matH, 5);
  ctx.fillStyle = '#9A3412';
  ctx.fill();
  ctx.strokeStyle = '#FDBA74';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.fillStyle = '#FEF3C7';
  ctx.font = `700 ${Math.round(tile * 0.17)}px "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('CỬA VÀO', x + w / 2, matY + matH / 2);

  ctx.fillStyle = '#1F5E55';
  ctx.fillRect(x - 4, y + h - 10, 12, 10);
  ctx.fillRect(x + w - 8, y + h - 10, 12, 10);
}

function drawTableItem(
  ctx: CanvasRenderingContext2D,
  table: TableEntity,
  tile: number,
  state: GameStoreState,
  seatedCust: CustomerEntity | null,
  isSelected: boolean,
  isHovered: boolean,
) {
  const isVintage = table.variant === 'table_vintage';
  const rot = table.rotation ?? 0;
  const isSideways = rot === 90 || rot === 270;

  const tx = isSideways ? table.x * tile + tile * 0.36 : table.x * tile + tile * 0.16;
  const ty = isSideways ? table.y * tile + tile * 0.16 : table.y * tile + tile * 0.25;
  const tw = isSideways ? tile * 1.25 : table.width * tile - tile * 0.32;
  const th = isSideways ? table.height * tile - tile * 0.32 : tile * 1.25;

  const drawStool = (sx: number, sy: number) => {
    ctx.fillStyle = 'rgba(28, 22, 16, 0.16)';
    drawRoundedRect(ctx, sx - tile * 0.22 + 2, sy - tile * 0.18 + 3, tile * 0.44, tile * 0.36, 6);
    ctx.fill();

    drawRoundedRect(ctx, sx - tile * 0.22, sy - tile * 0.18, tile * 0.44, tile * 0.36, 6);
    ctx.fillStyle = isVintage ? '#78350F' : '#C83E32';
    ctx.fill();
    ctx.strokeStyle = isVintage ? '#451A03' : '#8F261D';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = isVintage ? '#D97706' : '#7F1D1D';
    ctx.beginPath();
    ctx.arc(sx, sy, tile * 0.045, 0, Math.PI * 2);
    ctx.fill();
  };

  // Opposite decorative stool + active customer seat stool
  const oppX =
    rot === 90
      ? (table.x + 1.85) * tile
      : rot === 270
        ? (table.x + 0.15) * tile
        : (table.x + 1.0) * tile;
  const oppY =
    rot === 180
      ? (table.y + 1.85) * tile
      : rot === 0
        ? (table.y + 0.15) * tile
        : (table.y + 1.0) * tile;

  drawStool(oppX, oppY);
  drawStool(table.seatX * tile, table.seatY * tile);

  if (isSelected || isHovered) {
    drawRoundedRect(ctx, tx - 5, ty - 5, tw + 10, th + 10, 11);
    ctx.strokeStyle = isSelected
      ? '#D4841A'
      : table.hasDirtyDishes && !seatedCust
        ? '#0EA5E9'
        : 'rgba(31, 94, 85, 0.7)';
    ctx.lineWidth = isSelected ? 3.5 : 2.6;
    ctx.stroke();
  } else if (table.hasDirtyDishes && !seatedCust) {
    const pulseAlpha = 0.45 + 0.35 * Math.sin(state.ambientTime * 5);
    drawRoundedRect(ctx, tx - 4, ty - 4, tw + 8, th + 8, 10);
    ctx.strokeStyle = `rgba(14, 165, 233, ${pulseAlpha.toFixed(2)})`;
    ctx.lineWidth = 2.2;
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(28, 22, 16, 0.18)';
  drawRoundedRect(ctx, tx + 4, ty + 6, tw, th, 8);
  ctx.fill();

  drawRoundedRect(ctx, tx, ty, tw, th, 8);
  if (isVintage) {
    const woodGrad = ctx.createLinearGradient(tx, ty, tx + tw, ty + th);
    woodGrad.addColorStop(0, '#925128');
    woodGrad.addColorStop(0.5, '#7C3E1B');
    woodGrad.addColorStop(1, '#5D2D12');
    ctx.fillStyle = woodGrad;
    ctx.fill();
    ctx.strokeStyle = '#3F1D0A';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Brass inlay rim
    drawRoundedRect(ctx, tx + 5, ty + 5, tw - 10, th - 10, 5);
    ctx.strokeStyle = 'rgba(245, 196, 105, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  } else {
    const inoxGrad = ctx.createLinearGradient(tx, ty, tx + tw, ty + th);
    inoxGrad.addColorStop(0, '#EDF2F5');
    inoxGrad.addColorStop(0.45, '#D7E0E6');
    inoxGrad.addColorStop(0.6, '#F4F7F9');
    inoxGrad.addColorStop(1, '#BDC9D1');
    ctx.fillStyle = inoxGrad;
    ctx.fill();
    ctx.strokeStyle = '#7E8D97';
    ctx.lineWidth = 2;
    ctx.stroke();

    drawRoundedRect(ctx, tx + 4, ty + 4, tw - 8, th - 8, 5);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  // Authentic Vietnamese eatery side tray along right/top edge (never covers dishes)
  const caddyX = tx + tw - tile * 0.44;
  const caddyY = ty + tile * 0.14;

  // 1) Hộp khăn giấy nhựa (Teal/Cream rounded box with white tissue peeking out)
  drawRoundedRect(ctx, caddyX, caddyY, tile * 0.34, tile * 0.22, 3);
  ctx.fillStyle = isVintage ? '#FEF3C7' : '#0D9488';
  ctx.fill();
  ctx.strokeStyle = isVintage ? '#B45309' : '#115E59';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(
    caddyX + tile * 0.17,
    caddyY + tile * 0.09,
    tile * 0.1,
    tile * 0.06,
    0,
    0,
    Math.PI * 2,
  );
  ctx.fill();

  // 2) Ống đựng đũa gỗ & muỗng nĩa inox dựng đứng
  const cupX = caddyX + tile * 0.04;
  const cupY = caddyY + tile * 0.28;
  ctx.fillStyle = '#0284C7';
  drawRoundedRect(ctx, cupX, cupY, tile * 0.14, tile * 0.2, 3);
  ctx.fill();
  ctx.strokeStyle = '#075985';
  ctx.lineWidth = 1.1;
  ctx.stroke();
  // Chopstick tops (#D97706) + metallic spoon/fork heads (#E2E8F0)
  ctx.strokeStyle = '#92400E';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cupX + tile * 0.04, cupY + tile * 0.02);
  ctx.lineTo(cupX + tile * 0.02, cupY - tile * 0.07);
  ctx.moveTo(cupX + tile * 0.07, cupY + tile * 0.02);
  ctx.lineTo(cupX + tile * 0.06, cupY - tile * 0.07);
  ctx.stroke();
  ctx.fillStyle = '#E2E8F0';
  ctx.beginPath();
  ctx.arc(cupX + tile * 0.11, cupY - tile * 0.04, tile * 0.032, 0, Math.PI * 2);
  ctx.fill();

  // 3) Chai nước mắm tỏi ớt (clear glass bottle with amber sauce & red chili flecks)
  const mắmX = caddyX + tile * 0.25;
  const mắmY = caddyY + tile * 0.34;
  ctx.fillStyle = '#E0F2FE';
  ctx.beginPath();
  ctx.arc(mắmX, mắmY, tile * 0.072, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#9A3412';
  ctx.beginPath();
  ctx.arc(mắmX, mắmY + tile * 0.01, tile * 0.052, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#EF4444';
  ctx.fillRect(mắmX - 1.5, mắmY - 1, 2, 2);
  ctx.fillRect(mắmX + 1.5, mắmY + 1, 2, 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(mắmX, mắmY - tile * 0.02, tile * 0.022, 0, Math.PI * 2);
  ctx.fill();

  // 4) Chai tương ớt nhựa đỏ chóp nhọn
  const chiliX = caddyX + tile * 0.25;
  const chiliY = caddyY + tile * 0.52;
  ctx.fillStyle = '#DC2626';
  ctx.beginPath();
  ctx.arc(chiliX, chiliY, tile * 0.068, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FCA5A5';
  ctx.beginPath();
  ctx.arc(chiliX, chiliY, tile * 0.024, 0, Math.PI * 2);
  ctx.fill();

  if (state.upgrades.includes('iced_tea_fan')) {
    ctx.fillStyle = '#0D9488';
    ctx.beginPath();
    ctx.arc(tx + tile * 0.22, ty + tile * 0.24, tile * 0.085, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#CCFBF1';
    ctx.beginPath();
    ctx.arc(tx + tile * 0.22, ty + tile * 0.24, tile * 0.045, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = isVintage ? '#FDE68A' : '#64748B';
  ctx.font = `600 ${Math.round(tile * 0.15)}px "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillText(isVintage ? `${table.label} ★` : table.label, tx + 7, ty + th - 5);

  if (seatedCust && seatedCust.status === 'eating' && seatedCust.servedItems) {
    const px = table.plateX * tile - tile * 0.08;
    const py = ty + th * 0.56;
    drawServedPlateOnTable(
      ctx,
      px,
      py,
      tile * 0.32,
      seatedCust.servedItems,
    );

    // Chén canh nhỏ bên cạnh dĩa cơm
    const soupX = px - tile * 0.38;
    const soupY = py - tile * 0.26;
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.arc(soupX, soupY, tile * 0.13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#65A30D';
    ctx.beginPath();
    ctx.arc(soupX, soupY, tile * 0.09, 0, Math.PI * 2);
    ctx.fill();

    // Chén nước mắm chấm nhỏ màu cánh gián
    const dipX = px - tile * 0.38;
    const dipY = py + tile * 0.14;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(dipX, dipY, tile * 0.09, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#C2410C';
    ctx.beginPath();
    ctx.arc(dipX, dipY, tile * 0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(dipX - 1, dipY - 1, 2, 2);

    // Chai/ly nước ngọt khách đang uống
    if (seatedCust.servedDrink) {
      const drinkDef = DRINK_CATALOG[seatedCust.servedDrink];
      const dcx = px + tile * 0.34;
      const dcy = py + tile * 0.16;
      drawRoundedRect(ctx, dcx - tile * 0.06, dcy - tile * 0.1, tile * 0.12, tile * 0.2, 3);
      ctx.fillStyle = drinkDef.swatch;
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
  } else if (table.hasDirtyDishes && !seatedCust) {
    const px = table.plateX * tile - tile * 0.06;
    const py = ty + th * 0.54;
    const pr = tile * 0.25;

    // Stacked dirty plates
    ctx.fillStyle = 'rgba(28, 22, 16, 0.2)';
    ctx.beginPath();
    ctx.arc(px + 2, py + 2.5, pr, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#D6D3D1';
    ctx.beginPath();
    ctx.arc(px + 3, py - 2, pr * 0.92, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#E7E5E4';
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#A8A29E';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Sauce stain & leftover pork bone ("xương sườn thừa")
    ctx.fillStyle = '#D97706';
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.arc(px - pr * 0.2, py + pr * 0.1, pr * 0.36, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.strokeStyle = '#F5EFE6';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(px + pr * 0.15, py - pr * 0.08, pr * 0.28, 0.3, 2.2);
    ctx.stroke();

    // Crooked chopsticks & spoon across plate
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px - pr * 0.9, py - pr * 0.45);
    ctx.lineTo(px + pr * 0.85, py + pr * 0.4);
    ctx.moveTo(px - pr * 0.7, py + pr * 0.5);
    ctx.lineTo(px + pr * 0.95, py - pr * 0.25);
    ctx.stroke();

    // Crumpled paper napkins beside dirty plate ("vài cục khăn giấy vo tròn")
    ctx.fillStyle = '#FAFAF9';
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1;
    for (const [ox, oy, nr] of [
      [-pr * 1.15, pr * 0.45, tile * 0.065],
      [-pr * 0.9, -pr * 0.72, tile * 0.052],
    ]) {
      ctx.beginPath();
      ctx.arc(px + ox, py + oy, nr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Floating "DỌN BÀN!" badge above dirty table
    const bobY = Math.sin(state.ambientTime * 5.2) * 2.5;
    const badgeW = Math.max(tile * 1.15, 52);
    const badgeH = Math.max(tile * 0.34, 17);
    const bx = px - badgeW / 2;
    const by = ty - badgeH * 0.42 + bobY;
    drawRoundedRect(ctx, bx, by, badgeW, badgeH, 6);
    ctx.fillStyle = isHovered ? '#0284C7' : '#0369A1';
    ctx.fill();
    ctx.strokeStyle = '#BAE6FD';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 ${Math.round(Math.max(9, tile * 0.16))}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('DỌN BÀN!', bx + badgeW / 2, by + badgeH / 2);
  }
}

function drawStandingFan(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tile: number,
  rotation: FurnitureRotation,
  ambientTime: number,
  isPowerOutage = false,
) {
  const cx = x + tile * 0.5;
  const cy = y + tile * 0.52;

  ctx.fillStyle = 'rgba(28, 22, 16, 0.2)';
  ctx.beginPath();
  ctx.ellipse(cx + 2, cy + tile * 0.24, tile * 0.26, tile * 0.14, 0, 0, Math.PI * 2);
  ctx.fill();

  // Teal base
  ctx.fillStyle = '#0F766E';
  ctx.beginPath();
  ctx.arc(cx, cy + tile * 0.18, tile * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#134E4A';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Wire fan head rotated in direction
  ctx.save();
  ctx.translate(cx, cy - tile * 0.05);
  ctx.rotate((rotation * Math.PI) / 180);

  ctx.fillStyle = isPowerOutage ? '#E2E8F0' : '#ECFEFF';
  ctx.beginPath();
  ctx.arc(0, 0, tile * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = isPowerOutage ? '#DC2626' : '#0D9488';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Spinning blades (stopped during power outage)
  ctx.save();
  ctx.rotate(isPowerOutage ? 0 : ambientTime * 14);
  ctx.fillStyle = isPowerOutage ? '#94A3B8' : '#14B8A6';
  for (let i = 0; i < 3; i++) {
    ctx.rotate((Math.PI * 2) / 3);
    ctx.beginPath();
    ctx.ellipse(tile * 0.11, 0, tile * 0.11, tile * 0.05, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.fillStyle = isPowerOutage ? '#DC2626' : '#0F766E';
  ctx.beginPath();
  ctx.arc(0, 0, tile * 0.06, 0, Math.PI * 2);
  ctx.fill();

  if (!isPowerOutage) {
    const windOffset = (ambientTime * 1.4) % 1;
    ctx.strokeStyle = `rgba(45, 212, 191, ${0.5 * (1 - windOffset)})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, tile * (0.28 + windOffset * 0.18), tile * 0.18, 0.3, Math.PI - 0.3);
    ctx.stroke();
  }

  ctx.restore();
}

function drawAirConditioner(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  tile: number,
  onWall: boolean,
  ambientTime: number,
  isPowerOutage = false,
) {
  const pad = tile * 0.1;
  const ax = x + pad;
  const ay = y + (onWall ? tile * 0.18 : pad);
  const aw = w - pad * 2;
  const ah = onWall ? tile * 0.56 : h - pad * 2;

  ctx.fillStyle = 'rgba(28, 22, 16, 0.2)';
  drawRoundedRect(ctx, ax + 3, ay + 5, aw, ah, 7);
  ctx.fill();

  drawRoundedRect(ctx, ax, ay, aw, ah, 7);
  const grad = ctx.createLinearGradient(ax, ay, ax, ay + ah);
  grad.addColorStop(0, isPowerOutage ? '#E2E8F0' : '#F8FAFC');
  grad.addColorStop(1, '#CBD5E1');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = isPowerOutage ? '#DC2626' : '#64748B';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Vent louvers
  ctx.fillStyle = '#0F172A';
  drawRoundedRect(ctx, ax + 8, ay + ah * 0.58, aw - 16, ah * 0.24, 3);
  ctx.fill();

  // LED status dot & readout
  ctx.fillStyle = isPowerOutage ? '#EF4444' : '#10B981';
  ctx.beginPath();
  ctx.arc(ax + aw - 12, ay + ah * 0.28, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = isPowerOutage ? '#DC2626' : '#0284C7';
  ctx.font = `700 ${Math.round(tile * 0.16)}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(isPowerOutage ? 'OFF' : '24°C', ax + 10, ay + ah * 0.3);

  if (!isPowerOutage) {
    const drift = (ambientTime * 1.2) % 1;
    ctx.strokeStyle = `rgba(56, 189, 248, ${0.45 * (1 - drift)})`;
    ctx.lineWidth = 1.6;
    for (let i = 1; i <= 3; i++) {
      const lx = ax + (aw / 4) * i;
      const ly = ay + ah + 2 + drift * tile * 0.24;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx, ly + tile * 0.14);
      ctx.stroke();
    }
  }
}

function drawPottedPlant(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tile: number,
  ambientTime: number,
  seedX: number,
) {
  const cx = x + tile * 0.5;
  const cy = y + tile * 0.55;

  ctx.fillStyle = 'rgba(28, 22, 16, 0.2)';
  ctx.beginPath();
  ctx.ellipse(cx + 2, cy + tile * 0.22, tile * 0.28, tile * 0.15, 0, 0, Math.PI * 2);
  ctx.fill();

  // Terracotta ceramic pot
  ctx.fillStyle = '#B45309';
  ctx.beginPath();
  ctx.arc(cx, cy + tile * 0.12, tile * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#78350F';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#451A03';
  ctx.beginPath();
  ctx.arc(cx, cy + tile * 0.1, tile * 0.17, 0, Math.PI * 2);
  ctx.fill();

  // Gently swaying tropical leaves
  const sway = Math.sin(ambientTime * 2.1 + seedX) * 0.08;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(sway);
  const leafAngles = [-2.4, -1.6, -0.7, 0.2, 1.1, 2.0];
  for (let i = 0; i < leafAngles.length; i++) {
    ctx.save();
    ctx.rotate(leafAngles[i]);
    ctx.fillStyle = i % 2 === 0 ? '#15803D' : '#22C55E';
    ctx.beginPath();
    ctx.ellipse(tile * 0.18, 0, tile * 0.18, tile * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawSaigonPoster(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tile: number,
  onWall: boolean,
  rotation: FurnitureRotation,
) {
  const cx = x + tile * 0.5;
  const cy = y + tile * 0.5;

  ctx.save();
  ctx.translate(cx, cy);
  if (!onWall) {
    ctx.rotate((rotation * Math.PI) / 180);
  }

  const w = tile * 0.72;
  const h = onWall ? tile * 0.72 : tile * 0.76;
  ctx.fillStyle = 'rgba(28, 22, 16, 0.2)';
  drawRoundedRect(ctx, -w / 2 + 2, -h / 2 + 4, w, h, 5);
  ctx.fill();

  // Wooden vintage frame
  drawRoundedRect(ctx, -w / 2, -h / 2, w, h, 5);
  ctx.fillStyle = '#FEF3C7';
  ctx.fill();
  ctx.strokeStyle = '#78350F';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Retro Saigon sunset & Ben Thanh silhouette motif
  ctx.fillStyle = '#EA580C';
  ctx.beginPath();
  ctx.arc(0, -h * 0.08, w * 0.22, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#1F5E55';
  ctx.fillRect(-w * 0.28, h * 0.06, w * 0.56, h * 0.26);
  ctx.fillStyle = '#D97706';
  ctx.fillRect(-w * 0.08, -h * 0.06, w * 0.16, h * 0.34);

  ctx.restore();
}

function drawLanternGold(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tile: number,
  onWall: boolean,
  ambientTime: number,
) {
  const cx = x + tile * 0.5;
  const cy = y + tile * (onWall ? 0.45 : 0.5);
  const pulse = 0.85 + 0.15 * Math.sin(ambientTime * 3.5);

  // Warm ambient golden glow
  const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, tile * 0.82);
  glow.addColorStop(0, `rgba(251, 191, 36, ${0.42 * pulse})`);
  glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, tile * 0.82, 0, Math.PI * 2);
  ctx.fill();

  if (!onWall) {
    ctx.fillStyle = '#533B2C';
    ctx.beginPath();
    ctx.arc(cx, cy + tile * 0.2, tile * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Silk lantern body
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.ellipse(cx, cy, tile * 0.26, tile * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#B45309';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Inner warm filament highlight
  ctx.fillStyle = '#FEF3C7';
  ctx.beginPath();
  ctx.ellipse(cx, cy, tile * 0.12, tile * 0.14, 0, 0, Math.PI * 2);
  ctx.fill();

  // Top & bottom gold caps
  ctx.fillStyle = '#991B1B';
  ctx.fillRect(cx - tile * 0.11, cy - tile * 0.24, tile * 0.22, tile * 0.06);
  ctx.fillRect(cx - tile * 0.11, cy + tile * 0.18, tile * 0.22, tile * 0.06);
}

function drawAltarThanTai(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tile: number,
  rotation: FurnitureRotation,
  ambientTime: number,
) {
  const cx = x + tile * 0.5;
  const cy = y + tile * 0.52;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((rotation * Math.PI) / 180);

  const s = tile * 0.78;
  ctx.fillStyle = 'rgba(28, 22, 16, 0.24)';
  drawRoundedRect(ctx, -s / 2 + 2, -s / 2 + 4, s, s, 6);
  ctx.fill();

  // Lacquered vermilion & gold wooden shrine
  drawRoundedRect(ctx, -s / 2, -s / 2, s, s, 6);
  ctx.fillStyle = '#991B1B';
  ctx.fill();
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Inner gold shrine halo
  const pulse = 0.65 + 0.35 * Math.sin(ambientTime * 4);
  ctx.fillStyle = `rgba(252, 211, 77, ${0.28 * pulse})`;
  drawRoundedRect(ctx, -s * 0.36, -s * 0.34, s * 0.72, s * 0.52, 4);
  ctx.fill();

  // Two tiny figurines (Ông Địa & Thần Tài)
  ctx.fillStyle = '#FDE68A';
  ctx.beginPath();
  ctx.arc(-s * 0.16, -s * 0.12, s * 0.11, 0, Math.PI * 2);
  ctx.arc(s * 0.16, -s * 0.12, s * 0.11, 0, Math.PI * 2);
  ctx.fill();

  // Incense bowl with glowing ember dot
  ctx.fillStyle = '#D97706';
  ctx.beginPath();
  ctx.arc(0, s * 0.22, s * 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#EF4444';
  ctx.beginPath();
  ctx.arc(0, s * 0.22, s * 0.045, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawNeonSign(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  tile: number,
  onWall: boolean,
  ambientTime: number,
) {
  const pad = tile * 0.1;
  const nx = x + pad;
  const ny = y + (onWall ? tile * 0.16 : pad);
  const nw = w - pad * 2;
  const nh = onWall ? tile * 0.62 : h - pad * 2;
  const isVertical = nw < nh;
  const pulse = 0.8 + 0.2 * Math.sin(ambientTime * 5);

  ctx.save();
  // Outer neon glow
  ctx.shadowColor = '#EC4899';
  ctx.shadowBlur = 12 * pulse;

  drawRoundedRect(ctx, nx, ny, nw, nh, 7);
  ctx.fillStyle = '#1E1B2E';
  ctx.fill();
  ctx.strokeStyle = `rgba(244, 114, 182, ${pulse})`;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.shadowColor = '#22D3EE';
  ctx.shadowBlur = 8 * pulse;
  ctx.fillStyle = '#67E8F9';
  ctx.font = `800 ${Math.round(tile * (isVertical ? 0.18 : 0.22))}px "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(isVertical ? 'NEON' : 'CƠM TẤM', nx + nw / 2, ny + nh / 2);
  ctx.restore();
}

function drawServedPlateOnTable(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  items: MenuItemId[],
) {
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.fillStyle = '#FAF6EE';
  ctx.beginPath();
  ctx.arc(cx - r * 0.12, cy + r * 0.08, r * 0.52, 0, Math.PI * 2);
  ctx.fill();

  if (items.includes('suon')) {
    ctx.fillStyle = '#B94E1E';
    ctx.beginPath();
    ctx.ellipse(cx + r * 0.22, cy - r * 0.1, r * 0.42, r * 0.28, -0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  if (items.includes('bi')) {
    ctx.fillStyle = '#D9A76A';
    ctx.beginPath();
    ctx.arc(cx - r * 0.35, cy - r * 0.25, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }
  if (items.includes('cha')) {
    ctx.fillStyle = '#E5A93B';
    ctx.fillRect(cx - r * 0.15, cy - r * 0.48, r * 0.32, r * 0.24);
  }
  if (items.includes('opla')) {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(cx - r * 0.1, cy + r * 0.3, r * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(cx - r * 0.1, cy + r * 0.3, r * 0.11, 0, Math.PI * 2);
    ctx.fill();
  }
  if (items.includes('mohanh')) {
    ctx.fillStyle = '#2E7D32';
    ctx.beginPath();
    ctx.arc(cx - r * 0.12, cy + r * 0.05, r * 0.15, 0, Math.PI * 2);
    ctx.fill();
  }
  if (items.includes('dochua')) {
    ctx.fillStyle = '#EA580C';
    ctx.beginPath();
    ctx.arc(cx + r * 0.42, cy + r * 0.32, r * 0.14, 0, Math.PI * 2);
    ctx.fill();
  }
  if (items.includes('canh')) {
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.arc(cx + r * 1.25, cy + r * 0.15, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#4D9162';
    ctx.beginPath();
    ctx.arc(cx + r * 1.25, cy + r * 0.15, r * 0.31, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCatSpeechBubble(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topAnchorY: number,
  tile: number,
  text: string,
) {
  ctx.save();
  ctx.font = `700 ${Math.round(Math.max(10, tile * 0.155))}px "Plus Jakarta Sans", sans-serif`;
  const textW = ctx.measureText(text).width;
  const bw = Math.max(tile * 1.9, textW + 18);
  const bh = Math.max(21, tile * 0.4);
  const bx = cx - bw / 2;
  const by = topAnchorY - bh - 7;

  ctx.fillStyle = 'rgba(67, 50, 43, 0.14)';
  drawRoundedRect(ctx, bx + 1.5, by + 2.5, bw, bh, 10);
  ctx.fill();

  drawRoundedRect(ctx, bx, by, bw, bh, 10);
  ctx.fillStyle = '#FFFDF7';
  ctx.fill();
  ctx.strokeStyle = CHIIKAWA_INK;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Pointer tail
  ctx.fillStyle = '#FFFDF7';
  ctx.beginPath();
  ctx.moveTo(cx - 5, by + bh - 1);
  ctx.lineTo(cx + 5, by + bh - 1);
  ctx.lineTo(cx, by + bh + 5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = CHIIKAWA_INK;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(cx - 5, by + bh);
  ctx.lineTo(cx, by + bh + 5);
  ctx.lineTo(cx + 5, by + bh);
  ctx.stroke();

  ctx.fillStyle = CHIIKAWA_INK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, by + bh / 2 + 0.5);
  ctx.restore();
}

function drawOwnerCat(
  ctx: CanvasRenderingContext2D,
  cat: OwnerCatEntity,
  tile: number,
  state: GameStoreState,
  isHovered = false,
) {
  const isWalking = cat.pathIndex < cat.path.length;
  const hasBurnRisk = state.grills.some((g) => g.isAboutToBurn && g.status === 'golden');
  const expression: CatExpression =
    cat.loveTimer > 0
      ? 'love'
      : cat.happyTimer > 0
        ? 'happy'
        : hasBurnRisk || (isWalking && cat.task !== 'PATROL')
          ? 'flustered'
          : cat.idleSleepTimer > 4.2
            ? 'sleepy'
            : 'normal';

  const cx = cat.x * tile;
  const cy = cat.y * tile;
  const r = tile * 0.3;

  if (isHovered) {
    ctx.strokeStyle = '#F9A8D4';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(cx, cy + tile * 0.04, r * 1.25, r * 1.15, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  drawCuteCat(ctx, {
    cx,
    cy,
    scale: r,
    skinId: cat.skinId || state.ownerCatSkinId,
    equippedOutfit: state.ownerOutfit,
    roleVariant: 'owner',
    ambientTime: state.ambientTime,
    walkPhase: cat.walkPhase,
    isWalking,
    expression,
    petBounce: cat.petBounce,
    isCleaning: cat.task === 'CLEAN_TABLE' && cat.actionAnimTimer > 0,
    isGrilling: cat.task === 'TEND_GRILL' && cat.actionAnimTimer > 0,
    carryingItems: cat.task === 'DELIVER_ORDER' ? cat.carryingItems : null,
    carryingDrink: cat.task === 'DELIVER_ORDER' ? cat.carryingDrink : null,
    label:
      cat.task === 'CLEAN_TABLE'
        ? 'Chủ · Dọn'
        : cat.task === 'DELIVER_ORDER'
          ? 'Chủ · Giao'
          : cat.task === 'TEND_GRILL'
            ? 'Chủ · Nướng'
            : 'Mèo Chủ',
    labelColor: '#92400E',
  });

  if (cat.bubbleTimer > 0 && cat.bubbleText) {
    drawCatSpeechBubble(ctx, cx, cy - r * 1.38, tile, cat.bubbleText);
  }
}

function drawStaffMember(
  ctx: CanvasRenderingContext2D,
  s: StaffMemberEntity,
  tile: number,
  state: GameStoreState,
  isHovered = false,
) {
  const isWalking = s.pathIndex < s.path.length;
  const def = STAFF_CATALOG[s.role];
  const hasBurnRisk =
    s.role === 'assistant_chef' &&
    state.grills.some((g) => g.isAboutToBurn && g.status === 'golden');
  const isRushBusy =
    (s.fsmState === 'SERVE_ORDER' && isWalking) ||
    (Boolean(state.peakLabel) && isWalking);

  const expression: CatExpression =
    s.loveTimer > 0
      ? 'love'
      : s.happyTimer > 0
        ? 'happy'
        : hasBurnRisk || isRushBusy
          ? 'flustered'
          : s.idleSleepTimer > 4.2
            ? 'sleepy'
            : 'normal';

  const cx = s.x * tile;
  const cy = s.y * tile;
  const r = tile * 0.285;

  if (isHovered) {
    ctx.strokeStyle = '#F9A8D4';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(cx, cy + tile * 0.04, r * 1.24, r * 1.14, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  drawCuteCat(ctx, {
    cx,
    cy,
    scale: r,
    skinId: s.skinId,
    equippedOutfit: s.outfit,
    roleVariant: s.role,
    ambientTime: state.ambientTime,
    walkPhase: s.walkPhase,
    isWalking,
    expression,
    petBounce: s.petBounce,
    isCleaning: s.fsmState === 'CLEAN_TABLE',
    isGrilling: s.role === 'assistant_chef',
    carryingItems: s.role === 'waiter' && s.fsmState === 'SERVE_ORDER' ? s.carryingItems : null,
    carryingDrink: s.role === 'waiter' && s.fsmState === 'SERVE_ORDER' ? s.carryingDrink : null,
    workProgress: s.workProgress,
    label:
      s.fsmState === 'CLEAN_TABLE'
        ? `${def.roleBadge} · Dọn`
        : `${def.roleBadge} Lv${s.level}`,
    labelColor: s.fsmState === 'CLEAN_TABLE' ? '#0369A1' : CHIIKAWA_INK,
  });

  if (s.bubbleTimer > 0 && s.bubbleText) {
    drawCatSpeechBubble(ctx, cx, cy - r * 1.35, tile, s.bubbleText);
  }
}

function drawFatDogMascot(
  ctx: CanvasRenderingContext2D,
  dog: FatDogEntity,
  tile: number,
  state: GameStoreState,
  isHovered: boolean,
) {
  const isWalking = dog.state === 'WALKING';
  const isPetted = dog.barkTimer > 0;
  const breath = Math.sin(state.ambientTime * 2.3);
  const petHop = isPetted && dog.barkTimer > 2.8 ? Math.sin(((dog.barkTimer - 2.8) / 0.6) * Math.PI) * tile * 0.09 : 0;
  const waddleY = (isWalking ? Math.abs(Math.sin(dog.walkPhase)) * tile * 0.05 : 0) + petHop;
  const waddleTilt = isWalking
    ? Math.sin(dog.walkPhase) * 0.07
    : isPetted
      ? Math.sin(state.ambientTime * 10) * 0.045
      : 0;

  const cx = dog.x * tile;
  const cy = dog.y * tile - waddleY;
  const rx = tile * 0.47;
  const ry = tile * (isWalking ? 0.35 : 0.37 + breath * 0.022);
  const strokeW = Math.max(2.1, Math.min(2.8, tile * 0.055));

  if (isHovered) {
    ctx.strokeStyle = '#F9A8D4';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(cx, cy + tile * 0.05, rx * 1.16, ry * 1.22, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(waddleTilt);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Soft watercolor floor shadow
  ctx.fillStyle = 'rgba(67, 50, 43, 0.17)';
  ctx.beginPath();
  ctx.ellipse(0, ry * 0.76, rx * 1.02, ry * 0.46, 0, 0, Math.PI * 2);
  ctx.fill();

  // Happy wagging chubby tail
  const wag = Math.sin(state.ambientTime * (isPetted ? 13 : isWalking ? 8 : 3.2)) * 0.48;
  ctx.save();
  ctx.translate(-rx * 0.84, ry * 0.05);
  ctx.rotate(wag);
  ctx.strokeStyle = CHIIKAWA_INK;
  ctx.lineWidth = Math.max(4, tile * 0.1) + strokeW * 1.3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-tile * 0.19, -tile * 0.13, -tile * 0.11, -tile * 0.25);
  ctx.stroke();
  ctx.strokeStyle = '#F6CE71';
  ctx.lineWidth = Math.max(3.5, tile * 0.1);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-tile * 0.19, -tile * 0.13, -tile * 0.11, -tile * 0.25);
  ctx.stroke();
  ctx.restore();

  // Ultra-soft golden milk-bread bun body (50kg Chiikawa loaf!)
  const furGrad = ctx.createRadialGradient(-rx * 0.18, -ry * 0.28, 2, 0, 0, rx * 1.12);
  furGrad.addColorStop(0, '#FFF8DC');
  furGrad.addColorStop(0.58, '#F9DB8A');
  furGrad.addColorStop(1, '#ECC060');
  ctx.fillStyle = furGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cream belly + watercolor bottom shade
  ctx.fillStyle = '#FFFDF5';
  ctx.beginPath();
  ctx.ellipse(rx * 0.1, ry * 0.38, rx * 0.56, ry * 0.38, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(67, 50, 43, 0.09)';
  ctx.beginPath();
  ctx.ellipse(0, ry * 0.52, rx * 0.86, ry * 0.26, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = CHIIKAWA_INK;
  ctx.lineWidth = strokeW;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Stubby little bean paws
  const legStep = isWalking ? Math.sin(dog.walkPhase) * tile * 0.05 : 0;
  for (const [lx, ly, off] of [
    [-rx * 0.52, ry * 0.64, legStep],
    [rx * 0.5, ry * 0.64, -legStep],
  ]) {
    ctx.fillStyle = '#FFFDF5';
    ctx.beginPath();
    ctx.ellipse(lx, ly + off, tile * 0.085, tile * 0.058, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = CHIIKAWA_INK;
    ctx.lineWidth = strokeW * 0.78;
    ctx.stroke();
  }

  // Soft seamless mochi dog head
  const hx = rx * 0.5;
  const hy = -ry * 0.14;
  const hr = tile * 0.255;
  const earFlap = isPetted ? Math.sin(state.ambientTime * 14) * 0.22 : 0;

  // Floppy caramel ears (wiggle softly when belly-rubbed!)
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(hx + side * hr * 0.74, hy - hr * 0.14);
    ctx.rotate(side * (0.34 + earFlap));
    ctx.fillStyle = '#D99B4E';
    ctx.beginPath();
    ctx.ellipse(0, hr * 0.08, hr * 0.32, hr * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = CHIIKAWA_INK;
    ctx.lineWidth = strokeW * 0.82;
    ctx.stroke();
    ctx.restore();
  }

  ctx.fillStyle = '#FCE39C';
  ctx.beginPath();
  ctx.ellipse(hx, hy, hr * 1.06, hr * 0.96, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = CHIIKAWA_INK;
  ctx.lineWidth = strokeW * 0.95;
  ctx.stroke();

  // Peach blush ovals + tiny bean eyebrows
  ctx.fillStyle = '#FFA6B8';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(hx + side * hr * 0.56, hy + hr * 0.12, hr * 0.2, hr * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = CHIIKAWA_INK;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(hx + side * hr * 0.34, hy - hr * 0.36, hr * 0.085, hr * 0.055, -side * 0.15, 0, Math.PI * 2);
    ctx.fill();
  }

  // Eyes: happy squinted '^ ◡ ^' when petted, or sweet glossy Chiikawa eyes / relaxed nap
  ctx.strokeStyle = CHIIKAWA_INK;
  ctx.lineWidth = Math.max(1.7, strokeW * 0.78);
  for (const side of [-1, 1]) {
    const ex = hx + side * hr * 0.36;
    const ey = hy - hr * 0.08;
    if (isPetted || !isWalking) {
      ctx.beginPath();
      ctx.arc(ex, ey + hr * 0.06, hr * 0.17, Math.PI + 0.3, -0.3);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#2B1E19';
      ctx.beginPath();
      ctx.arc(ex, ey, hr * 0.13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex - hr * 0.04, ey - hr * 0.04, hr * 0.055, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Cute round nose + '◡' / 'ω' smile + tiny pink tongue
  ctx.fillStyle = CHIIKAWA_INK;
  ctx.beginPath();
  ctx.ellipse(hx + hr * 0.04, hy + hr * 0.15, hr * 0.13, hr * 0.09, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FF8FA3';
  ctx.beginPath();
  ctx.ellipse(hx + hr * 0.04, hy + hr * 0.42, hr * 0.12, hr * 0.17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = CHIIKAWA_INK;
  ctx.lineWidth = Math.max(1.2, strokeW * 0.55);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(hx - hr * 0.07, hy + hr * 0.25, hr * 0.09, 0.1, Math.PI - 0.1);
  ctx.arc(hx + hr * 0.11, hy + hr * 0.25, hr * 0.09, 0.1, Math.PI - 0.1);
  ctx.stroke();

  ctx.restore();

  // Mascot caption below
  ctx.fillStyle = CHIIKAWA_INK;
  ctx.font = `700 ${Math.round(Math.max(9, tile * 0.135))}px "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('Cậu Vàng 50kg', cx, cy + ry * 0.92);

  if (dog.barkTimer > 0 && dog.barkText) {
    drawCatSpeechBubble(ctx, cx, cy - ry, tile, dog.barkText);
  }
}

function drawCustomer(
  ctx: CanvasRenderingContext2D,
  c: CustomerEntity,
  tile: number,
  state: GameStoreState,
  isSelected: boolean,
  isHovered: boolean,
) {
  const isMoving = c.status === 'entering' || c.status === 'leaving';
  const waddleHop = isMoving ? Math.abs(Math.sin(c.walkPhase)) * 2.8 : 0;
  const waddleTilt = isMoving ? Math.sin(c.walkPhase) * 0.08 : 0;
  const cx = c.x * tile;
  const cy = c.y * tile - waddleHop;
  const r = tile * 0.305;
  const strokeW = Math.max(2.0, Math.min(2.6, r * 0.14));
  const outfit = c.persona.outfitStyle ?? (c.group === 'shipper' ? 'shipper' : 'tshirt');

  const isLocked = c.id === state.lockedOrderId;
  if ((isSelected || isLocked) && c.status === 'seated') {
    const pulse = 1 + 0.07 * Math.sin(state.ambientTime * (isLocked ? 10 : 7));
    ctx.strokeStyle = isLocked ? '#EA580C' : '#D4841A';
    ctx.lineWidth = isLocked ? 3.4 : 2.8;
    ctx.beginPath();
    ctx.arc(cx, cy + tile * 0.04, r * 1.38 * pulse, 0, Math.PI * 2);
    ctx.stroke();
  } else if (isHovered && c.status === 'seated') {
    ctx.strokeStyle = 'rgba(31, 94, 85, 0.72)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx, cy + tile * 0.04, r * 1.3, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(67, 50, 43, 0.16)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + r * 0.86, r * 0.9, r * 0.38, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(waddleTilt);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Rounded pastel thermal delivery bag for Shippers
  if (outfit === 'shipper') {
    drawRoundedRect(ctx, -r * 1.12, -r * 0.15, r * 0.56, r * 0.82, 6);
    ctx.fillStyle = c.persona.shirtColor;
    ctx.fill();
    ctx.strokeStyle = CHIIKAWA_INK;
    ctx.lineWidth = strokeW * 0.85;
    ctx.stroke();
  }

  // Plump rounded Chiikawa pastel torso
  ctx.fillStyle = c.persona.shirtColor;
  ctx.beginPath();
  ctx.ellipse(0, r * 0.28, r * 0.96, r * 0.66, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = CHIIKAWA_INK;
  ctx.lineWidth = strokeW;
  ctx.stroke();

  // Saigon Pastel Outfit Details (Áo dài trắng collar/panel, pastel collar, reviewer badge)
  if (outfit === 'aodai') {
    ctx.strokeStyle = c.persona.accentColor;
    ctx.lineWidth = strokeW * 0.7;
    ctx.beginPath();
    ctx.moveTo(-r * 0.24, -r * 0.02);
    ctx.quadraticCurveTo(0, r * 0.14, r * 0.24, -r * 0.02);
    ctx.moveTo(0, r * 0.12);
    ctx.lineTo(r * 0.22, r * 0.82);
    ctx.stroke();
  } else if (c.group === 'office') {
    ctx.fillStyle = '#FFFDF7';
    ctx.beginPath();
    ctx.moveTo(-r * 0.16, -r * 0.02);
    ctx.lineTo(0, r * 0.28);
    ctx.lineTo(r * 0.16, -r * 0.02);
    ctx.closePath();
    ctx.fill();
  }

  // Two stubby round hands
  for (const side of [-1, 1]) {
    ctx.fillStyle = c.persona.skinColor;
    ctx.beginPath();
    ctx.arc(side * r * 0.86, r * 0.34, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = CHIIKAWA_INK;
    ctx.lineWidth = strokeW * 0.78;
    ctx.stroke();
  }

  // Chubby mochi head (wider lower cheeks!)
  const hy = -r * 0.3;
  const hrx = r * 0.78;
  const hry = r * 0.68;
  ctx.fillStyle = c.persona.skinColor;
  ctx.beginPath();
  ctx.ellipse(0, hy, hrx, hry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = CHIIKAWA_INK;
  ctx.lineWidth = strokeW;
  ctx.stroke();

  // Hair / Pastel Rounded Shipper Helmet / Miniature Saigon Nón Lá
  if (outfit === 'shipper') {
    ctx.fillStyle = c.persona.shirtColor;
    ctx.beginPath();
    ctx.arc(0, hy - r * 0.08, hrx * 1.03, Math.PI * 1.03, Math.PI * 1.97);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = CHIIKAWA_INK;
    ctx.lineWidth = strokeW * 0.9;
    ctx.stroke();
  } else {
    ctx.fillStyle = c.persona.hairColor;
    ctx.beginPath();
    ctx.arc(0, hy - r * 0.08, hrx * 1.0, Math.PI * 1.04, Math.PI * 1.96);
    ctx.quadraticCurveTo(0, hy - r * 0.22, -hrx * 0.98, hy - r * 0.08);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = CHIIKAWA_INK;
    ctx.lineWidth = strokeW * 0.85;
    ctx.stroke();

    if (outfit === 'nonla') {
      // Cute miniature conical Nón Lá resting on crown
      ctx.fillStyle = '#F7E6C4';
      ctx.beginPath();
      ctx.moveTo(0, hy - hry * 1.48);
      ctx.lineTo(hrx * 1.12, hy - hry * 0.62);
      ctx.quadraticCurveTo(0, hy - hry * 0.46, -hrx * 1.12, hy - hry * 0.62);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = CHIIKAWA_INK;
      ctx.lineWidth = strokeW * 0.82;
      ctx.stroke();
    }
  }

  // Peach oval blush cheeks (#FFA6B8)
  ctx.fillStyle = '#FFA6B8';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(side * r * 0.44, hy + r * 0.14, r * 0.16, r * 0.095, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Chiikawa Eyes (with white highlights) + Tiny Eyebrows + Mouth
  const isEating = c.status === 'eating';
  const isUpset = c.angry || c.patienceTier === 'red';
  const ey = hy + r * 0.02;
  const exOff = r * 0.26;

  // Tiny eyebrows
  ctx.strokeStyle = CHIIKAWA_INK;
  ctx.lineWidth = Math.max(1.2, strokeW * 0.62);
  for (const side of [-1, 1]) {
    const ex = side * exOff;
    ctx.beginPath();
    if (isUpset) {
      ctx.moveTo(ex - side * r * 0.07, ey - r * 0.2);
      ctx.lineTo(ex + side * r * 0.09, ey - r * 0.13);
    } else {
      ctx.moveTo(ex - r * 0.06, ey - r * 0.18);
      ctx.lineTo(ex + r * 0.06, ey - r * 0.18);
    }
    ctx.stroke();
  }

  // Eyes
  for (const side of [-1, 1]) {
    const ex = side * exOff;
    ctx.fillStyle = '#2B1E19';
    ctx.beginPath();
    ctx.ellipse(ex, ey, r * 0.105, r * (isEating ? 0.13 : 0.12), 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(ex - r * 0.032, ey - r * 0.038, r * (isEating ? 0.052 : 0.042), 0, Math.PI * 2);
    ctx.arc(ex + r * 0.028, ey + r * 0.03, r * 0.024, 0, Math.PI * 2);
    ctx.fill();
  }

  // Mouth: happy open 'ᗜ' + sparkles ✨ when eating delicious com tam!
  ctx.strokeStyle = CHIIKAWA_INK;
  ctx.lineWidth = Math.max(1.3, strokeW * 0.65);
  if (isEating) {
    ctx.fillStyle = '#FB7185';
    ctx.beginPath();
    ctx.arc(0, ey + r * 0.15, r * 0.11, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Twinkling eating sparkles ✨
    const sp = 0.7 + 0.3 * Math.sin(state.ambientTime * 8);
    ctx.fillStyle = '#FBBF24';
    for (const [sx, sy, sr] of [
      [-hrx * 1.15, hy - r * 0.25, r * 0.16 * sp],
      [hrx * 1.15, hy - r * 0.1, r * 0.14 * sp],
    ]) {
      ctx.beginPath();
      ctx.moveTo(sx, sy - sr);
      ctx.quadraticCurveTo(sx + sr * 0.2, sy - sr * 0.2, sx + sr, sy);
      ctx.quadraticCurveTo(sx + sr * 0.2, sy + sr * 0.2, sx, sy + sr);
      ctx.quadraticCurveTo(sx - sr * 0.2, sy + sr * 0.2, sx - sr, sy);
      ctx.quadraticCurveTo(sx - sr * 0.2, sy - sr * 0.2, sx, sy - sr);
      ctx.closePath();
      ctx.fill();
    }
  } else if (isUpset) {
    ctx.beginPath();
    ctx.arc(0, ey + r * 0.22, r * 0.11, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(0, ey + r * 0.12, r * 0.1, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  }

  ctx.restore();

  if (c.group === 'reviewer' && c.status !== 'leaving') {
    ctx.fillStyle = '#EC4899';
    drawRoundedRect(ctx, cx - tile * 0.44, cy - r * 2.08, tile * 0.88, tile * 0.26, 6);
    ctx.fill();
    ctx.strokeStyle = CHIIKAWA_INK;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${Math.round(Math.max(9, tile * 0.125))}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('REVIEWER ★', cx, cy - r * 1.66);
  }

  if (isEating) {
    ctx.fillStyle = '#15803D';
    ctx.font = `700 ${Math.round(tile * 0.17)}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('✨ Ngon xỉu!', cx, cy - r * 1.18);
  }
}

function drawCustomerOrderBubble(
  ctx: CanvasRenderingContext2D,
  c: CustomerEntity,
  tile: number,
  isSelected: boolean,
  isLocked: boolean,
) {
  const cx = c.x * tile;
  const bubbleY = Math.max(tile * 0.82, (c.y - 2.38) * tile);

  const displayItems = c.orderItems
    .filter((id) => id !== 'com')
    .map((id) => MENU_ITEMS[id].shortName);
  const line1 = displayItems.slice(0, 3).join(' · ') || 'Cơm tấm';
  const restItemsText = displayItems.length > 3 ? displayItems.slice(3).join(' · ') : '';
  const drinkDef = c.orderedDrink ? DRINK_CATALOG[c.orderedDrink] : null;
  const drinkLine = drinkDef ? `+ ${drinkDef.badgeText} ${drinkDef.shortName}` : '';
  const line2 = restItemsText && drinkLine ? `${restItemsText} · ${drinkLine}` : restItemsText || drinkLine;

  const hasTopTag = isLocked || c.isSpecialCombo || c.isTakeout || c.inDelivery;
  const bw = tile * (c.isSpecialCombo || drinkLine ? 2.65 : 2.35);
  const bh = (line2 ? tile * 0.86 : tile * 0.62) + (hasTopTag ? tile * 0.27 : 0);
  const bx = Math.max(4, cx - bw / 2);
  const by = bubbleY - bh / 2;

  ctx.fillStyle = 'rgba(28, 22, 16, 0.2)';
  drawRoundedRect(ctx, bx + 2, by + 4, bw, bh, 8);
  ctx.fill();

  drawRoundedRect(ctx, bx, by, bw, bh, 8);
  ctx.fillStyle = isLocked
    ? '#FFF7ED'
    : c.isSpecialCombo
      ? '#FFFBEB'
      : isSelected
        ? '#FFFBEB'
        : '#FAF6EE';
  ctx.fill();
  ctx.strokeStyle = isLocked
    ? '#EA580C'
    : isSelected
      ? '#D4841A'
      : c.isSpecialCombo
        ? '#F59E0B'
        : c.patienceTier === 'red'
          ? '#DC2626'
          : '#8C7A65';
  ctx.lineWidth = isLocked ? 3 : isSelected || c.isSpecialCombo ? 2.5 : 1.8;
  ctx.stroke();

  if (hasTopTag) {
    const tagH = tile * 0.26;
    drawRoundedRect(ctx, bx + 2, by + 2, bw - 4, tagH, 5);
    ctx.fillStyle = c.inDelivery
      ? '#1F5E55'
      : isLocked
        ? '#EA580C'
        : c.isSpecialCombo
          ? '#D97706'
          : '#15803D';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${Math.round(Math.max(9, tile * 0.14))}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      c.inDelivery
        ? 'ĐANG BƯNG MÓN...'
        : isLocked
          ? 'ĐANG LÀM'
          : c.isSpecialCombo
            ? 'Suất Đặc Biệt ★'
            : 'SHIPPER · MANG ĐI',
      bx + bw / 2,
      by + 2 + tagH / 2,
    );
  }

  ctx.fillStyle = isLocked ? '#FFF7ED' : isSelected || c.isSpecialCombo ? '#FFFBEB' : '#FAF6EE';
  ctx.beginPath();
  ctx.moveTo(cx - 6, by + bh);
  ctx.lineTo(cx + 6, by + bh);
  ctx.lineTo(cx, by + bh + 7);
  ctx.closePath();
  ctx.fill();

  const textOffset = hasTopTag ? tile * 0.24 : 0;
  const contentH = bh - textOffset;
  ctx.fillStyle = '#231C16';
  ctx.font = `700 ${Math.round(tile * 0.175)}px "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (line2) {
    ctx.fillText(line1, bx + bw / 2, by + textOffset + contentH * 0.27);
    ctx.fillStyle = drinkLine && !restItemsText ? '#0369A1' : '#574C40';
    ctx.font = `700 ${Math.round(tile * 0.15)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(line2, bx + bw / 2, by + textOffset + contentH * 0.56);
  } else {
    ctx.fillText(line1, bx + bw / 2, by + textOffset + contentH * 0.36);
  }

  const ratio = Math.max(0, Math.min(1, c.patience / c.maxPatience));
  const barX = bx + 8;
  const barW = bw - 16;
  const barH = Math.max(6, tile * 0.1);
  const barY = by + bh - barH - 6;

  ctx.fillStyle = '#E5DEC9';
  drawRoundedRect(ctx, barX, barY, barW, barH, 3);
  ctx.fill();

  const barColor =
    c.patienceTier === 'green'
      ? '#16A34A'
      : c.patienceTier === 'yellow'
        ? '#D97706'
        : '#DC2626';
  ctx.fillStyle = barColor;
  drawRoundedRect(ctx, barX, barY, Math.max(3, barW * ratio), barH, 3);
  ctx.fill();
}

function drawDaylightTint(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  gameMinutes: number,
  isMorningPrep: boolean,
  isPowerOutage = false,
) {
  if (isMorningPrep) {
    ctx.fillStyle = 'rgba(255, 224, 178, 0.06)';
    ctx.fillRect(0, 0, w, h);
    return;
  }

  if (gameMinutes < 8 * 60 + 30) {
    const t = 1 - (gameMinutes - ECONOMY_CONFIG.dayStartMinute) / 120;
    ctx.fillStyle = `rgba(255, 200, 120, ${Math.max(0, t * 0.09)})`;
    ctx.fillRect(0, 0, w, h);
  } else if (gameMinutes >= 17 * 60 + 30) {
    const t = Math.min(1, (gameMinutes - (17 * 60 + 30)) / 210);
    ctx.fillStyle = `rgba(38, 22, 12, ${t * 0.16})`;
    ctx.fillRect(0, 0, w, h);
  }

  if (isPowerOutage) {
    ctx.fillStyle = 'rgba(20, 16, 14, 0.14)';
    ctx.fillRect(0, 0, w, h);
  }
}
