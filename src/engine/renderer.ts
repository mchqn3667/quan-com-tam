import { ECONOMY_CONFIG, MENU_ITEMS, MenuItemId } from '../data/menu';
import { CustomerEntity, GameStoreState, GrillSlot } from '../store/useGameStore';

export interface HoverTarget {
  kind: 'customer' | 'grill' | 'trash' | null;
  id: string | null;
}

let cachedTileCanvas: HTMLCanvasElement | null = null;
let cachedTileSize = 0;

/** Pre-renders a crisp vintage Saigon patterned cement tile (gạch bông) for 60fps blitting */
function getGachBongTile(tileSize: number): HTMLCanvasElement {
  const rounded = Math.max(32, Math.round(tileSize));
  if (cachedTileCanvas && cachedTileSize === rounded) {
    return cachedTileCanvas;
  }

  const off = document.createElement('canvas');
  off.width = rounded;
  off.height = rounded;
  const ctx = off.getContext('2d');
  if (!ctx) return off;

  const s = rounded;
  const half = s / 2;

  // Warm ivory cement base
  ctx.fillStyle = '#EFE6D5';
  ctx.fillRect(0, 0, s, s);

  // Subtle tile grout border
  ctx.strokeStyle = '#D7C9B1';
  ctx.lineWidth = Math.max(1, s * 0.025);
  ctx.strokeRect(0.5, 0.5, s - 1, s - 1);

  // Inner antique frame
  ctx.strokeStyle = 'rgba(37, 100, 90, 0.16)';
  ctx.lineWidth = Math.max(1, s * 0.02);
  ctx.strokeRect(s * 0.08, s * 0.08, s * 0.84, s * 0.84);

  // Corner quarter-petals (ochre gold)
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

  // Center Saigon jade 4-point star diamond motif
  ctx.fillStyle = 'rgba(31, 94, 85, 0.24)';
  ctx.beginPath();
  ctx.moveTo(half, s * 0.16);
  ctx.quadraticCurveTo(half + s * 0.07, half - s * 0.07, s * 0.84, half);
  ctx.quadraticCurveTo(half + s * 0.07, half + s * 0.07, half, s * 0.84);
  ctx.quadraticCurveTo(half - s * 0.07, half + s * 0.07, s * 0.16, half);
  ctx.quadraticCurveTo(half - s * 0.07, half - s * 0.07, half, s * 0.16);
  ctx.closePath();
  ctx.fill();

  // Center warm dot
  ctx.fillStyle = '#C98A3A';
  ctx.beginPath();
  ctx.arc(half, half, s * 0.065, 0, Math.PI * 2);
  ctx.fill();

  cachedTileCanvas = off;
  cachedTileSize = rounded;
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
  const radius = Math.min(r, w / 2, h / 2);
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

/** Hit-test grid coordinates against seated customers, grills, and trash */
export function hitTestShop(
  state: GameStoreState,
  gridX: number,
  gridY: number,
): HoverTarget {
  // 1. Seated customers (clicking either the customer or their table selects them)
  for (const c of state.customers) {
    if (c.status !== 'seated') continue;
    const dist = Math.hypot(gridX - c.x, gridY - c.y);
    if (dist <= 0.82) {
      return { kind: 'customer', id: c.id };
    }
    const table = state.tables.find((t) => t.id === c.tableId);
    if (
      table &&
      gridX >= table.x - 0.15 &&
      gridX <= table.x + table.width + 0.15 &&
      gridY >= table.y - 0.55 &&
      gridY <= table.y + table.height + 0.45
    ) {
      return { kind: 'customer', id: c.id };
    }
  }

  // 2. Dynamic grills array
  for (const g of state.grills) {
    if (gridX >= g.x && gridX <= g.x + 1 && gridY >= g.y && gridY <= g.y + 1.35) {
      return { kind: 'grill', id: g.id };
    }
  }

  // 3. Trash bin fixture
  const trash = state.fixtures.find((f) => f.type === 'trash');
  if (
    trash &&
    gridX >= trash.x - 0.1 &&
    gridX <= trash.x + trash.width + 0.1 &&
    gridY >= trash.y - 0.1 &&
    gridY <= trash.y + trash.height + 0.2
  ) {
    return { kind: 'trash', id: trash.id };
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

  // Subtle camera shake on burn or wrong dish
  let shakeX = 0;
  let shakeY = 0;
  if (state.cameraShake > 0.1) {
    shakeX = (Math.random() - 0.5) * state.cameraShake;
    shakeY = (Math.random() - 0.5) * state.cameraShake;
  }
  ctx.translate(offsetX + shakeX, offsetY + shakeY);

  // 1. Floor (gạch bông Sài Gòn)
  const tileImg = getGachBongTile(tile);
  for (let gx = 0; gx < cols; gx++) {
    for (let gy = 1; gy < rows; gy++) {
      ctx.drawImage(tileImg, gx * tile, gy * tile, tile, tile);
    }
  }

  // Subtle wood floor trim on left/right/bottom walls
  ctx.fillStyle = '#3B2D23';
  ctx.fillRect(0, tile, tile * 0.12, tile * (rows - 1));
  ctx.fillRect(cols * tile - tile * 0.12, tile, tile * 0.12, tile * (rows - 1));
  ctx.fillRect(0, rows * tile - tile * 0.14, cols * tile, tile * 0.14);

  // 2. Back wall (y = 0 row) with Saigon vintage woodwork & signboard
  drawBackWall(ctx, cols, tile, state);

  // 3. Fixtures from dynamic array (counter, door, trash)
  for (const fixture of state.fixtures) {
    if (fixture.type === 'counter') {
      drawGlassCounter(ctx, fixture.x * tile, fixture.y * tile, fixture.width * tile, fixture.height * tile, tile, state);
    } else if (fixture.type === 'trash') {
      const hasBurnt = state.grills.some((g) => g.status === 'burnt');
      const isHovered = hover.kind === 'trash' && hover.id === fixture.id;
      drawTrashBin(ctx, fixture.x * tile, fixture.y * tile, tile, hasBurnt, isHovered);
    } else if (fixture.type === 'door') {
      drawEntranceDoor(ctx, fixture.x * tile, fixture.y * tile, fixture.width * tile, fixture.height * tile, tile);
    }
  }

  // 4. Charcoal Grill Station (drawn dynamically from state.grills[])
  drawCharcoalGrillStation(ctx, state, tile, hover);

  // 5. Stainless Steel Tables (drawn dynamically from state.tables[])
  for (const table of state.tables) {
    const seatedCust = state.customers.find(
      (c) => c.tableId === table.id && (c.status === 'seated' || c.status === 'eating'),
    );
    const isSelected = Boolean(seatedCust && seatedCust.id === state.selectedCustomerId);
    const isHovered = Boolean(seatedCust && hover.kind === 'customer' && hover.id === seatedCust.id);
    drawStainlessTable(ctx, table, tile, state, seatedCust || null, isSelected, isHovered);
  }

  // 6. Customers (sorted by Y for clean 2D overlap depth)
  const sortedCustomers = [...state.customers].sort((a, b) => a.y - b.y);
  for (const c of sortedCustomers) {
    const isSelected = c.id === state.selectedCustomerId;
    const isHovered = hover.kind === 'customer' && hover.id === c.id;
    drawCustomer(ctx, c, tile, state, isSelected, isHovered);
  }

  // 7. Order speech bubbles & patience bars (drawn on top of characters so never occluded)
  for (const c of sortedCustomers) {
    if (c.status === 'seated') {
      const isSelected = c.id === state.selectedCustomerId;
      drawCustomerOrderBubble(ctx, c, tile, isSelected);
    }
  }

  // 8. Particles (smoke, ember sparks, celebration stars, ash)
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
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(px, py, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 9. Floating Feedback Texts (+52.000đ, Tip x1.2!, Vàng thơm!)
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

  // 10. Subtle Time-of-Day Daylight / Evening Warmth Atmosphere
  drawDaylightTint(ctx, cols * tile, rows * tile, state.gameMinutes);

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

  // Warm Saigon cream plaster wall
  const grad = ctx.createLinearGradient(0, 0, 0, wallH);
  grad.addColorStop(0, '#D9C8A9');
  grad.addColorStop(1, '#CBB591');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, wallW, wallH);

  // Dark teak wooden wainscot strip at base of wall
  ctx.fillStyle = '#533B2C';
  ctx.fillRect(0, wallH - tile * 0.14, wallW, tile * 0.16);

  // Soft cast shadow onto floor
  const shadowGrad = ctx.createLinearGradient(0, wallH, 0, wallH + tile * 0.35);
  shadowGrad.addColorStop(0, 'rgba(35, 24, 16, 0.22)');
  shadowGrad.addColorStop(1, 'rgba(35, 24, 16, 0)');
  ctx.fillStyle = shadowGrad;
  ctx.fillRect(0, wallH, wallW, tile * 0.35);

  // Vintage green Saigon louver windows on left & right wall edges
  const winPositions = [0.35, cols - 1.35];
  for (const wx of winPositions) {
    const x = wx * tile;
    const y = tile * 0.14;
    const w = tile * 0.95;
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
  const signW = tile * 4.4;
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
  ctx.font = `700 ${Math.round(tile * 0.29)}px "Playfair Display", Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('CƠM TẤM SÀI GÒN', wallW / 2, signY + signH / 2 + 1);

  // Warm glowing hanging Edison bulbs
  const bulbXs = [2.2, 5.2, 8.2, 10.2];
  const isEvening = state.gameMinutes >= 17 * 60 + 30;
  const hasLampUpgrade = state.upgrades.includes('golden_cabinet');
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

function drawGlassCounter(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  tile: number,
  state: GameStoreState,
) {
  const pad = tile * 0.08;
  const cx = x + pad;
  const cy = y + pad;
  const cw = w - pad * 2;
  const ch = h - pad * 2;

  // Drop shadow
  ctx.fillStyle = 'rgba(28, 22, 16, 0.18)';
  drawRoundedRect(ctx, cx + 4, cy + 7, cw, ch, 8);
  ctx.fill();

  // Stainless steel lower cabinet body
  drawRoundedRect(ctx, cx, cy, cw, ch, 8);
  const bodyGrad = ctx.createLinearGradient(cx, cy, cx, cy + ch);
  bodyGrad.addColorStop(0, '#E2E6E9');
  bodyGrad.addColorStop(1, '#B8C1C8');
  ctx.fillStyle = bodyGrad;
  ctx.fill();
  ctx.strokeStyle = '#6E7A84';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Glass display case interior
  const gx = cx + tile * 0.14;
  const gy = cy + tile * 0.14;
  const gw = cw - tile * 0.28;
  const gh = ch - tile * 0.42;

  drawRoundedRect(ctx, gx, gy, gw, gh, 5);
  ctx.fillStyle = state.upgrades.includes('golden_cabinet') ? '#FFF5DC' : '#F4F1EA';
  ctx.fill();

  // Food trays inside glass counter: Cơm tấm, Bì, Chả trứng, Ốp la, Mỡ hành & Đồ chua, Canh khổ qua
  const trayW = gw / 4 - 8;
  const trayH = gh - 14;
  const trayY = gy + 7;

  // Tray 1: Steaming white broken rice (Cơm tấm)
  const t1x = gx + 5;
  drawRoundedRect(ctx, t1x, trayY, trayW, trayH, 4);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#D5CFC4';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Rice grain texture dots
  ctx.fillStyle = '#EFE9DD';
  for (let i = 0; i < 12; i++) {
    ctx.fillRect(
      t1x + 6 + ((i * 11) % Math.max(8, trayW - 12)),
      trayY + 6 + ((i * 7) % Math.max(8, trayH - 12)),
      3,
      2,
    );
  }

  // Tray 2: Bì (shredded pork skin) & Chả trứng (steamed egg meatloaf)
  const t2x = t1x + trayW + 7;
  drawRoundedRect(ctx, t2x, trayY, trayW, trayH * 0.46, 4);
  ctx.fillStyle = '#E6B87A';
  ctx.fill();
  drawRoundedRect(ctx, t2x, trayY + trayH * 0.54, trayW, trayH * 0.46, 4);
  ctx.fillStyle = '#EAB338';
  ctx.fill();
  ctx.fillStyle = '#C95A21';
  ctx.fillRect(t2x + 3, trayY + trayH * 0.54 + 2, trayW - 6, 4);

  // Tray 3: Trứng ốp la (sunny-side-up eggs)
  const t3x = t2x + trayW + 7;
  drawRoundedRect(ctx, t3x, trayY, trayW, trayH, 4);
  ctx.fillStyle = '#E8ECEF';
  ctx.fill();
  for (let row = 0; row < 2; row++) {
    const ex = t3x + trayW * 0.5;
    const ey = trayY + trayH * (row === 0 ? 0.3 : 0.72);
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(ex, ey, trayW * 0.34, trayH * 0.17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(ex, ey, trayH * 0.095, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tray 4: Mỡ hành (green), Đồ chua (orange), Canh khổ qua pot
  const t4x = t3x + trayW + 7;
  ctx.fillStyle = '#3A8B45';
  ctx.beginPath();
  ctx.arc(t4x + trayW * 0.28, trayY + trayH * 0.28, trayW * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#E56F34';
  ctx.beginPath();
  ctx.arc(t4x + trayW * 0.74, trayY + trayH * 0.28, trayW * 0.22, 0, Math.PI * 2);
  ctx.fill();
  // Canh khổ qua pot
  ctx.fillStyle = '#94A3B8';
  ctx.beginPath();
  ctx.arc(t4x + trayW * 0.5, trayY + trayH * 0.74, trayW * 0.32, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4B8B5A';
  ctx.beginPath();
  ctx.arc(t4x + trayW * 0.5, trayY + trayH * 0.74, trayW * 0.24, 0, Math.PI * 2);
  ctx.fill();

  // Glass glare diagonal reflection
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

  // Glass frame border
  drawRoundedRect(ctx, gx, gy, gw, gh, 5);
  ctx.strokeStyle = '#7C8A94';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Label along counter bottom edge
  ctx.fillStyle = '#334155';
  ctx.font = `700 ${Math.round(tile * 0.18)}px "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TỦ CƠM KÍNH', cx + cw / 2, cy + ch - tile * 0.14);
}

function drawCharcoalGrillStation(
  ctx: CanvasRenderingContext2D,
  state: GameStoreState,
  tile: number,
  hover: HoverTarget,
) {
  if (state.grills.length === 0) return;

  const minX = Math.min(...state.grills.map((g) => g.x));
  const maxX = Math.max(...state.grills.map((g) => g.x)) + 1;
  const minY = Math.min(...state.grills.map((g) => g.y));

  const sx = minX * tile;
  const sy = minY * tile + tile * 0.08;
  const sw = (maxX - minX) * tile;
  const sh = tile * 1.48;

  // Shadow
  ctx.fillStyle = 'rgba(25, 18, 14, 0.26)';
  drawRoundedRect(ctx, sx + 4, sy + 7, sw, sh, 8);
  ctx.fill();

  // Dark cast-iron grill frame
  drawRoundedRect(ctx, sx, sy, sw, sh, 8);
  ctx.fillStyle = '#2B2420';
  ctx.fill();
  ctx.strokeStyle = '#52453E';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Glowing red charcoal bed pulsing gently
  const glowPulse = 0.78 + 0.22 * Math.sin(state.ambientTime * 4.5);
  const bedPad = tile * 0.1;
  drawRoundedRect(ctx, sx + bedPad, sy + bedPad, sw - bedPad * 2, tile * 0.92, 5);
  const coalGrad = ctx.createLinearGradient(sx, sy, sx, sy + tile);
  coalGrad.addColorStop(0, `rgba(234, 88, 12, ${0.85 * glowPulse})`);
  coalGrad.addColorStop(0.55, `rgba(185, 28, 28, ${0.95 * glowPulse})`);
  coalGrad.addColorStop(1, '#451A14');
  ctx.fillStyle = coalGrad;
  ctx.fill();

  // Metal grill grate bars
  ctx.strokeStyle = 'rgba(28, 25, 23, 0.72)';
  ctx.lineWidth = 2;
  for (let gx = sx + bedPad + 6; gx < sx + sw - bedPad - 4; gx += 10) {
    ctx.beginPath();
    ctx.moveTo(gx, sy + bedPad);
    ctx.lineTo(gx, sy + bedPad + tile * 0.92);
    ctx.stroke();
  }

  const goldenStart = state.upgrades.includes('honey_marinade')
    ? ECONOMY_CONFIG.grillZones.honeyGoldenStart
    : ECONOMY_CONFIG.grillZones.defaultGoldenStart;
  const goldenEnd = state.upgrades.includes('honey_marinade')
    ? ECONOMY_CONFIG.grillZones.honeyGoldenEnd
    : ECONOMY_CONFIG.grillZones.defaultGoldenEnd;

  // Render each grill slot dynamically by its (x, y)
  for (const g of state.grills) {
    const isHovered = hover.kind === 'grill' && hover.id === g.id;
    drawSingleGrillSlot(ctx, g, tile, isHovered, goldenStart, goldenEnd, state.ambientTime);
  }

  // Station title at bottom of grill frame
  ctx.fillStyle = '#F5D0A9';
  ctx.font = `700 ${Math.round(tile * 0.17)}px "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    `BẾP THAN 3 VỈ · KHAY GIỮ NÓNG: ${state.warmingTrayCount}`,
    sx + sw / 2,
    sy + sh - tile * 0.16,
  );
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
  const cy = (g.y + 0.58) * tile;
  const slotX = g.x * tile + tile * 0.12;
  const slotY = g.y * tile + tile * 0.18;
  const slotW = tile * 0.76;
  const slotH = tile * 0.8;

  // Slot hover or state highlight ring
  if (isHovered || g.status === 'golden' || g.status === 'burnt') {
    drawRoundedRect(ctx, slotX, slotY, slotW, slotH, 6);
    if (g.status === 'golden') {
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

  // Hotkey label
  ctx.fillStyle = 'rgba(255, 247, 237, 0.72)';
  ctx.font = `700 ${Math.round(tile * 0.16)}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(g.hotkey, slotX + 4, slotY + 3);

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

  // Draw pork chop with squash-and-stretch pop pulse
  const scale = 1 + g.pulse * 0.16;
  ctx.save();
  ctx.translate(cx, cy - tile * 0.04);
  ctx.scale(scale, scale);

  // Pork chop silhouette
  ctx.beginPath();
  ctx.ellipse(0, 0, tile * 0.28, tile * 0.2, -0.18, 0, Math.PI * 2);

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
    // Caramelized grill char stripes
    ctx.strokeStyle = '#4A1D08';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(i * tile * 0.11 - 5, -tile * 0.11);
      ctx.lineTo(i * tile * 0.11 + 5, tile * 0.11);
      ctx.stroke();
    }
    // Glossy honey highlight
    ctx.fillStyle = 'rgba(254, 240, 138, 0.45)';
    ctx.beginPath();
    ctx.ellipse(-tile * 0.08, -tile * 0.06, tile * 0.09, tile * 0.04, -0.3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Burnt
    ctx.fillStyle = '#26211F';
    ctx.fill();
    ctx.strokeStyle = '#110E0D';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Tiny bone tip
  ctx.fillStyle = g.status === 'burnt' ? '#57534E' : '#F6EFE6';
  ctx.beginPath();
  ctx.arc(tile * 0.22, -tile * 0.06, tile * 0.055, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Crisp 3-zone progress bar right below the chop on Canvas (60fps smooth)
  const barX = g.x * tile + tile * 0.14;
  const barY = g.y * tile + tile * 0.94;
  const barW = tile * 0.72;
  const barH = Math.max(6, tile * 0.11);

  ctx.fillStyle = '#1C1917';
  drawRoundedRect(ctx, barX, barY, barW, barH, 3);
  ctx.fill();

  // Zone background markers (raw | golden | burnt)
  const gStartPx = barW * (goldenStart / 100);
  const gEndPx = barW * (goldenEnd / 100);
  ctx.fillStyle = 'rgba(245, 158, 11, 0.35)';
  ctx.fillRect(barX + gStartPx, barY + 1, gEndPx - gStartPx, barH - 2);
  ctx.fillStyle = 'rgba(239, 68, 68, 0.32)';
  ctx.fillRect(barX + gEndPx, barY + 1, barW - gEndPx, barH - 2);

  // Actual fill
  const fillW = Math.max(2, barW * (Math.min(100, g.progress) / 100));
  ctx.fillStyle =
    g.status === 'golden' ? '#F59E0B' : g.status === 'burnt' ? '#EF4444' : '#FCA5A5';
  drawRoundedRect(ctx, barX, barY, fillW, barH, 3);
  ctx.fill();

  // Action prompt when golden or burnt
  if (g.status === 'golden' || g.status === 'burnt') {
    ctx.fillStyle = g.status === 'golden' ? '#FEF08A' : '#FCA5A5';
    ctx.font = `700 ${Math.round(tile * 0.15)}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(g.status === 'golden' ? 'GẮP!' : 'VỨT!', cx, slotY + tile * 0.19);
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
  const cy = y + tile * 0.55;
  const r = tile * 0.34;

  // Shadow
  ctx.fillStyle = 'rgba(28, 22, 16, 0.2)';
  ctx.beginPath();
  ctx.arc(cx + 3, cy + 5, r, 0, Math.PI * 2);
  ctx.fill();

  // Pulsing red ring if there's burnt pork to dispose
  if (hasBurnt || isHovered) {
    ctx.strokeStyle = hasBurnt ? '#EF4444' : '#94A3B8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Metal bin body
  ctx.fillStyle = isHovered ? '#64748B' : '#475569';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Lid handle
  ctx.fillStyle = '#1E293B';
  drawRoundedRect(ctx, cx - tile * 0.14, cy - tile * 0.04, tile * 0.28, tile * 0.08, 3);
  ctx.fill();

  ctx.fillStyle = '#334155';
  ctx.font = `700 ${Math.round(tile * 0.16)}px "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('THÙNG RÁC', cx, y + tile * 0.96);
}

function drawEntranceDoor(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  tile: number,
) {
  // Warm sunlight cone spilling in from Saigon street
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

  // Welcome doormat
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

  // Vintage green iron sliding door rails on left & right edges
  ctx.fillStyle = '#1F5E55';
  ctx.fillRect(x - 4, y + h - 10, 12, 10);
  ctx.fillRect(x + w - 8, y + h - 10, 12, 10);
}

function drawStainlessTable(
  ctx: CanvasRenderingContext2D,
  table: GameStoreState['tables'][number],
  tile: number,
  state: GameStoreState,
  seatedCust: CustomerEntity | null,
  isSelected: boolean,
  isHovered: boolean,
) {
  const tx = table.x * tile + tile * 0.16;
  const ty = table.y * tile + tile * 0.25;
  const tw = table.width * tile - tile * 0.32;
  const th = tile * 1.25;

  // Two classic Saigon red plastic stools (top & bottom of table)
  const drawStool = (sx: number, sy: number) => {
    ctx.fillStyle = 'rgba(28, 22, 16, 0.16)';
    drawRoundedRect(ctx, sx - tile * 0.22 + 2, sy - tile * 0.18 + 3, tile * 0.44, tile * 0.36, 6);
    ctx.fill();

    drawRoundedRect(ctx, sx - tile * 0.22, sy - tile * 0.18, tile * 0.44, tile * 0.36, 6);
    ctx.fillStyle = '#C83E32';
    ctx.fill();
    ctx.strokeStyle = '#8F261D';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Center stool grip hole
    ctx.fillStyle = '#7F1D1D';
    ctx.beginPath();
    ctx.arc(sx, sy, tile * 0.045, 0, Math.PI * 2);
    ctx.fill();
  };

  drawStool(table.plateX * tile, table.y * tile + tile * 0.15);
  drawStool(table.seatX * tile, table.seatY * tile);

  // Selection halo around table if its customer is selected
  if (isSelected || isHovered) {
    drawRoundedRect(ctx, tx - 5, ty - 5, tw + 10, th + 10, 11);
    ctx.strokeStyle = isSelected ? '#D4841A' : 'rgba(31, 94, 85, 0.7)';
    ctx.lineWidth = isSelected ? 3.5 : 2.2;
    ctx.stroke();
  }

  // Table cast shadow
  ctx.fillStyle = 'rgba(28, 22, 16, 0.18)';
  drawRoundedRect(ctx, tx + 4, ty + 6, tw, th, 8);
  ctx.fill();

  // Brushed stainless steel tabletop
  drawRoundedRect(ctx, tx, ty, tw, th, 8);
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

  // Inner metallic rim highlight
  drawRoundedRect(ctx, tx + 4, ty + 4, tw - 8, th - 8, 5);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Table condiment set (chopstick holder + chili fish sauce bowl)
  const condX = tx + tw - tile * 0.24;
  const condY = ty + tile * 0.24;
  ctx.fillStyle = '#B91C1C';
  ctx.beginPath();
  ctx.arc(condX, condY, tile * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.arc(condX - tile * 0.2, condY + tile * 0.02, tile * 0.07, 0, Math.PI * 2);
  ctx.fill();

  // Iced tea pitcher if iced_tea_fan upgrade owned
  if (state.upgrades.includes('iced_tea_fan')) {
    ctx.fillStyle = '#0D9488';
    ctx.beginPath();
    ctx.arc(tx + tile * 0.22, ty + tile * 0.24, tile * 0.09, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#CCFBF1';
    ctx.beginPath();
    ctx.arc(tx + tile * 0.22, ty + tile * 0.24, tile * 0.05, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle table label
  ctx.fillStyle = '#64748B';
  ctx.font = `600 ${Math.round(tile * 0.16)}px "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillText(table.label, tx + 8, ty + th - 5);

  // If customer is eating, draw their served Cơm Tấm plate right on the table!
  if (seatedCust && seatedCust.status === 'eating' && seatedCust.servedItems) {
    drawServedPlateOnTable(
      ctx,
      table.plateX * tile,
      ty + th * 0.56,
      tile * 0.34,
      seatedCust.servedItems,
    );
  }
}

function drawServedPlateOnTable(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  items: MenuItemId[],
) {
  // White ceramic plate
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Broken rice mound
  ctx.fillStyle = '#FAF6EE';
  ctx.beginPath();
  ctx.arc(cx - r * 0.12, cy + r * 0.08, r * 0.52, 0, Math.PI * 2);
  ctx.fill();

  // Sườn nướng
  if (items.includes('suon')) {
    ctx.fillStyle = '#B94E1E';
    ctx.beginPath();
    ctx.ellipse(cx + r * 0.22, cy - r * 0.1, r * 0.42, r * 0.28, -0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Bì
  if (items.includes('bi')) {
    ctx.fillStyle = '#D9A76A';
    ctx.beginPath();
    ctx.arc(cx - r * 0.35, cy - r * 0.25, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }
  // Chả trứng
  if (items.includes('cha')) {
    ctx.fillStyle = '#E5A93B';
    ctx.fillRect(cx - r * 0.15, cy - r * 0.48, r * 0.32, r * 0.24);
  }
  // Ốp la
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
  // Mỡ hành
  if (items.includes('mohanh')) {
    ctx.fillStyle = '#2E7D32';
    ctx.beginPath();
    ctx.arc(cx - r * 0.12, cy + r * 0.05, r * 0.15, 0, Math.PI * 2);
    ctx.fill();
  }
  // Đồ chua
  if (items.includes('dochua')) {
    ctx.fillStyle = '#EA580C';
    ctx.beginPath();
    ctx.arc(cx + r * 0.42, cy + r * 0.32, r * 0.14, 0, Math.PI * 2);
    ctx.fill();
  }
  // Side bowl of Canh khổ qua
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

function drawCustomer(
  ctx: CanvasRenderingContext2D,
  c: CustomerEntity,
  tile: number,
  state: GameStoreState,
  isSelected: boolean,
  isHovered: boolean,
) {
  const bob = c.status === 'entering' || c.status === 'leaving' ? Math.sin(c.walkPhase) * 2.5 : 0;
  const cx = c.x * tile;
  const cy = c.y * tile + bob;
  const r = tile * 0.3;

  // Selection pulse ring beneath customer
  if (isSelected && c.status === 'seated') {
    const pulse = 1 + 0.08 * Math.sin(state.ambientTime * 7);
    ctx.strokeStyle = '#D4841A';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy + tile * 0.04, r * 1.38 * pulse, 0, Math.PI * 2);
    ctx.stroke();
  } else if (isHovered && c.status === 'seated') {
    ctx.strokeStyle = 'rgba(31, 94, 85, 0.7)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx, cy + tile * 0.04, r * 1.3, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Soft shadow
  ctx.fillStyle = 'rgba(28, 22, 16, 0.22)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + r * 0.85, r * 0.9, r * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();

  // Rounded shoulders (shirt)
  ctx.fillStyle = c.persona.shirtColor;
  ctx.beginPath();
  ctx.ellipse(cx, cy + r * 0.22, r * 1.05, r * 0.72, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = c.persona.accentColor;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Head
  ctx.fillStyle = c.persona.skinColor;
  ctx.beginPath();
  ctx.arc(cx, cy - r * 0.28, r * 0.68, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#6B4E3B';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Hair cap
  ctx.fillStyle = c.persona.hairColor;
  ctx.beginPath();
  ctx.arc(cx, cy - r * 0.36, r * 0.68, Math.PI * 1.05, Math.PI * 1.95);
  ctx.quadraticCurveTo(cx, cy - r * 0.52, cx - r * 0.65, cy - r * 0.36);
  ctx.closePath();
  ctx.fill();

  // Expressive eyes
  ctx.fillStyle = '#231C16';
  ctx.beginPath();
  ctx.arc(cx - r * 0.22, cy - r * 0.16, Math.max(1.5, r * 0.08), 0, Math.PI * 2);
  ctx.arc(cx + r * 0.22, cy - r * 0.16, Math.max(1.5, r * 0.08), 0, Math.PI * 2);
  ctx.fill();

  // Smile or frown mouth
  ctx.strokeStyle = '#5C3A21';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  if (c.angry || c.patienceTier === 'red') {
    ctx.arc(cx, cy + r * 0.05, r * 0.16, Math.PI * 1.15, Math.PI * 1.85);
  } else {
    ctx.arc(cx, cy - r * 0.06, r * 0.16, Math.PI * 0.15, Math.PI * 0.85);
  }
  ctx.stroke();

  // Eating badge
  if (c.status === 'eating') {
    ctx.fillStyle = '#15803D';
    ctx.font = `700 ${Math.round(tile * 0.18)}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('Ngon quá!', cx, cy - r * 1.15);
  }
}

function drawCustomerOrderBubble(
  ctx: CanvasRenderingContext2D,
  c: CustomerEntity,
  tile: number,
  isSelected: boolean,
) {
  const cx = c.x * tile;
  // Place bubble neatly over the table above the seated customer
  const bubbleY = (c.y - 2.38) * tile;

  const displayItems = c.orderItems
    .filter((id) => id !== 'com')
    .map((id) => MENU_ITEMS[id].shortName);
  const line1 = displayItems.slice(0, 3).join(' · ') || 'Cơm tấm';
  const line2 = displayItems.length > 3 ? displayItems.slice(3).join(' · ') : '';

  const bw = tile * 2.35;
  const bh = line2 ? tile * 0.82 : tile * 0.62;
  const bx = cx - bw / 2;
  const by = bubbleY - bh / 2;

  // Bubble shadow
  ctx.fillStyle = 'rgba(28, 22, 16, 0.2)';
  drawRoundedRect(ctx, bx + 2, by + 4, bw, bh, 8);
  ctx.fill();

  // Bubble card background
  drawRoundedRect(ctx, bx, by, bw, bh, 8);
  ctx.fillStyle = isSelected ? '#FFFBEB' : '#FAF6EE';
  ctx.fill();
  ctx.strokeStyle = isSelected
    ? '#D4841A'
    : c.patienceTier === 'red'
      ? '#DC2626'
      : '#8C7A65';
  ctx.lineWidth = isSelected ? 2.6 : 1.8;
  ctx.stroke();

  // Pointer triangle toward customer
  ctx.fillStyle = isSelected ? '#FFFBEB' : '#FAF6EE';
  ctx.beginPath();
  ctx.moveTo(cx - 6, by + bh);
  ctx.lineTo(cx + 6, by + bh);
  ctx.lineTo(cx, by + bh + 7);
  ctx.closePath();
  ctx.fill();

  // Order text
  ctx.fillStyle = '#231C16';
  ctx.font = `700 ${Math.round(tile * 0.175)}px "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (line2) {
    ctx.fillText(line1, cx, by + bh * 0.27);
    ctx.fillStyle = '#574C40';
    ctx.font = `600 ${Math.round(tile * 0.155)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(line2, cx, by + bh * 0.56);
  } else {
    ctx.fillText(line1, cx, by + bh * 0.36);
  }

  // Patience Bar (Green -> Yellow -> Red) with smooth 60fps width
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
) {
  // Morning golden warmth (06:30–08:30), clear midday, warm amber evening (17:30–21:00)
  if (gameMinutes < 8 * 60 + 30) {
    const t = 1 - (gameMinutes - ECONOMY_CONFIG.dayStartMinute) / 120;
    ctx.fillStyle = `rgba(255, 200, 120, ${Math.max(0, t * 0.09)})`;
    ctx.fillRect(0, 0, w, h);
  } else if (gameMinutes >= 17 * 60 + 30) {
    const t = Math.min(1, (gameMinutes - (17 * 60 + 30)) / 210);
    ctx.fillStyle = `rgba(38, 22, 12, ${t * 0.16})`;
    ctx.fillRect(0, 0, w, h);
  }
}
