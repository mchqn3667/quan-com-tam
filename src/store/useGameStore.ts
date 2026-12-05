import { create } from 'zustand';
import {
  BUILD_REFUND_RATE,
  FURNITURE_CATALOG,
  FurnitureId,
  FurnitureRotation,
  PlacedFurnitureItem,
  SHOP_SIZE_TIERS,
  ShopEffectsSummary,
  computeShopEffects,
  createInitialPlacedFurniture,
  getGrillSlotCoords,
  getRefundAmount,
  getRotatedDimensions,
  getTableGeometry,
} from '../data/furniture';
import {
  CUSTOMER_PERSONAS,
  CustomerPersona,
  ECONOMY_CONFIG,
  GridFixture,
  INITIAL_SHOP_LAYOUT,
  MENU_ITEMS,
  MenuItemId,
  SHOP_UPGRADES,
  TableEntity,
  UpgradeId,
  calculateAssemblyCost,
  calculateOrderPrice,
  formatVND,
  generateRandomOrder,
  getActivePeakPeriod,
} from '../data/menu';
import {
  GridPoint,
  LayoutValidationResult,
  PathGrid,
  buildCustomerWaypoints,
  buildPathGrid,
  canPlaceFurnitureAt,
  validateLayout,
} from '../engine/pathfinding';
import { soundEngine } from '../engine/sound';

export type GamePhase =
  | 'TITLE_MENU'
  | 'MORNING_PREP'
  | 'PLAYING'
  | 'PAUSED'
  | 'DAY_SUMMARY'
  | 'GAME_OVER';
export type GameSpeed = 1 | 2;
export type GrillStatus = 'empty' | 'raw' | 'golden' | 'burnt';
export type CustomerStatus = 'entering' | 'seated' | 'eating' | 'leaving';
export type PatienceTier = 'green' | 'yellow' | 'red';

export interface GrillSlot {
  id: string;
  furnitureId: string;
  label: string;
  hotkey: string;
  x: number;
  y: number;
  status: GrillStatus;
  /** 0..100 continuous progress mutated in-place by 60fps loop */
  progress: number;
  /** Visual squash/stretch pop pulse (0..1) mutated by 60fps loop */
  pulse: number;
}

export interface CustomerEntity {
  id: string;
  persona: CustomerPersona;
  tableId: string;
  status: CustomerStatus;
  /** Continuous grid coordinates mutated in-place at 60fps */
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  /** A* 4-way path waypoints in world grid space */
  path: GridPoint[];
  pathIndex: number;
  /** Continuous patience 0..100 mutated in-place at 60fps */
  patience: number;
  maxPatience: number;
  patienceTier: PatienceTier;
  /** Continuous eat timer in seconds */
  eatTimer: number;
  /** Subtle bobbing animation phase */
  walkPhase: number;
  orderItems: MenuItemId[];
  orderNote: string;
  servedItems: MenuItemId[] | null;
  angry: boolean;
}

export interface FloatingText {
  id: number;
  text: string;
  subtext?: string;
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
  kind: 'smoke' | 'spark' | 'star' | 'ash';
}

export interface DayStats {
  revenue: number;
  tips: number;
  ingredientCost: number;
  burntPorkCount: number;
  rentCost: number;
  servedCount: number;
  leftCount: number;
  perfectCount: number;
  startReputation: number;
  startCash: number;
}

export interface FeedbackNotice {
  id: number;
  tone: 'success' | 'warning' | 'error' | 'info';
  message: string;
}

export interface GameStoreState {
  // Core state machine
  phase: GamePhase;
  speed: GameSpeed;
  muted: boolean;

  // Dynamic shop floor layout & Build Mode (Phase 2)
  shopTier: 0 | 1 | 2;
  gridWidth: number;
  gridHeight: number;
  buildMode: boolean;
  buildRotation: FurnitureRotation;
  placingFurnitureId: FurnitureId | null;
  selectedFurnitureId: string | null;
  movingFurnitureId: string | null;
  furniture: PlacedFurnitureItem[];
  fixtures: GridFixture[];
  tables: TableEntity[];
  grills: GrillSlot[];
  pathGrid: PathGrid;
  layoutValidation: LayoutValidationResult;
  shopEffects: ShopEffectsSummary;
  ambiancePoints: number;

  // Economy & progression
  day: number;
  cash: number;
  reputation: number;
  upgrades: UpgradeId[];
  dayStats: DayStats;

  // Clock (continuous gameMinutes mutated in-place, displayMinute triggers React HUD sync)
  gameMinutes: number;
  displayMinute: number;
  peakLabel: string | null;

  // Kitchen & Prep station
  warmingTrayCount: number;
  selectedCustomerId: string | null;
  plateDraft: MenuItemId[];
  feedback: FeedbackNotice | null;

  // Dynamic entities & VFX (read directly at 60fps by Canvas renderer)
  customers: CustomerEntity[];
  floatingTexts: FloatingText[];
  particles: Particle[];
  spawnTimer: number;
  ambientTime: number;
  cameraShake: number;
  hitstopTimer: number;

  // Actions
  startGame: () => void;
  restartGame: () => void;
  setPhase: (phase: GamePhase) => void;
  togglePause: () => void;
  autoPauseOnBlur: () => void;
  setSpeed: (speed: GameSpeed) => void;
  toggleMute: () => void;

  // Phase 2: Morning Prep & Build Mode actions
  toggleBuildMode: () => void;
  setPlacingFurniture: (furnitureId: FurnitureId | null) => void;
  selectPlacedFurniture: (instanceId: string | null) => void;
  startMovingSelectedFurniture: (instanceId?: string) => void;
  cancelBuildAction: () => void;
  rotateBuild: () => void;
  placeOrMoveFurnitureAt: (gx: number, gy: number) => boolean;
  sellPlacedFurniture: (instanceId: string) => void;
  upgradeShopSize: () => void;
  openShopForBusiness: () => void;

  // Kitchen & service interactions
  interactGrill: (grillId: string) => void;
  interactGrillByIndex: (index: number) => void;
  clearAllBurntGrills: () => void;
  selectCustomer: (customerId: string | null) => void;
  selectNextWaitingCustomer: () => void;
  togglePlateItem: (itemId: MenuItemId) => void;
  resetPlateDraft: () => void;
  serveSelectedCustomer: () => void;

  // End-of-day upgrades & progression
  buyUpgrade: (upgradeId: UpgradeId) => void;
  startNextDay: () => void;

  // 60fps Engine Tick
  stepSimulation: (dt: number) => void;
}

let nextEntityId = 1;
let nextFeedbackId = 1;

function deriveShopLayout(
  gridWidth: number,
  gridHeight: number,
  furniture: PlacedFurnitureItem[],
) {
  const fixtures: GridFixture[] = [];
  const tables: TableEntity[] = [];
  const grills: GrillSlot[] = [];
  let grillCounter = 0;

  for (const item of furniture) {
    const { width, height } = getRotatedDimensions(
      item.type,
      item.rotation,
      item.isMainCounter,
    );

    if (item.type === 'door') {
      fixtures.push({
        id: item.id,
        type: 'door',
        x: item.x,
        y: item.y,
        width,
        height,
        label: item.label,
      });
    } else if (item.type === 'rice_cabinet') {
      fixtures.push({
        id: item.id,
        type: 'counter',
        x: item.x,
        y: item.y,
        width,
        height,
        label: item.label,
      });
    } else if (item.type === 'trash') {
      fixtures.push({
        id: item.id,
        type: 'trash',
        x: item.x,
        y: item.y,
        width,
        height,
        label: item.label,
      });
    } else if (item.type === 'table_inox' || item.type === 'table_vintage') {
      const geom = getTableGeometry(item.x, item.y, item.rotation);
      tables.push({
        id: item.id,
        label: item.label,
        variant: item.type,
        rotation: item.rotation,
        x: item.x,
        y: item.y,
        width: geom.width,
        height: geom.height,
        seatX: geom.seatX,
        seatY: geom.seatY,
        seatTile: geom.seatTile,
        plateX: geom.plateX,
        plateY: geom.plateY,
      });
    } else if (item.type === 'grill_1' || item.type === 'grill_3') {
      const slotCoords = getGrillSlotCoords(item.type, item.x, item.y, item.rotation);
      for (let i = 0; i < slotCoords.length; i++) {
        grillCounter += 1;
        const hotkey =
          grillCounter <= 9 ? String(grillCounter) : grillCounter === 10 ? '0' : '•';
        grills.push({
          id: `${item.id}-slot-${i + 1}`,
          furnitureId: item.id,
          label: `Vỉ ${grillCounter}`,
          hotkey,
          x: slotCoords[i].x,
          y: slotCoords[i].y,
          status: 'empty',
          progress: 0,
          pulse: 0,
        });
      }
    }
  }

  const door = fixtures.find((f) => f.type === 'door');
  const doorPos: GridPoint = door
    ? { x: door.x, y: door.y }
    : { x: Math.floor(gridWidth / 2), y: gridHeight - 1 };

  const pathGrid = buildPathGrid(gridWidth, gridHeight, furniture);
  const layoutValidation = validateLayout(pathGrid, doorPos, furniture);
  const shopEffects = computeShopEffects(furniture);

  return {
    fixtures,
    tables,
    grills,
    pathGrid,
    layoutValidation,
    shopEffects,
    ambiancePoints: shopEffects.ambiancePoints,
  };
}

function createInitialDayStats(cash: number, reputation: number): DayStats {
  return {
    revenue: 0,
    tips: 0,
    ingredientCost: 0,
    burntPorkCount: 0,
    rentCost: ECONOMY_CONFIG.dailyRent,
    servedCount: 0,
    leftCount: 0,
    perfectCount: 0,
    startReputation: reputation,
    startCash: cash,
  };
}

function getGoldenWindow(upgrades: UpgradeId[]): { start: number; end: number } {
  if (upgrades.includes('honey_marinade')) {
    return {
      start: ECONOMY_CONFIG.grillZones.honeyGoldenStart,
      end: ECONOMY_CONFIG.grillZones.honeyGoldenEnd,
    };
  }
  return {
    start: ECONOMY_CONFIG.grillZones.defaultGoldenStart,
    end: ECONOMY_CONFIG.grillZones.defaultGoldenEnd,
  };
}

export function getWarmingTrayCapacity(
  upgrades: UpgradeId[],
  furniture?: PlacedFurnitureItem[],
): number {
  const base = upgrades.includes('warming_tray')
    ? ECONOMY_CONFIG.upgradedWarmingTrayCapacity
    : ECONOMY_CONFIG.baseWarmingTrayCapacity;
  const extra = furniture ? computeShopEffects(furniture).extraWarmingTrayCapacity : 0;
  return base + extra;
}

function getPatienceTier(ratio: number): PatienceTier {
  if (ratio >= 0.55) return 'green';
  if (ratio >= 0.25) return 'yellow';
  return 'red';
}

function pushFloatingText(
  list: FloatingText[],
  text: string,
  x: number,
  y: number,
  color: string,
  subtext?: string,
) {
  list.push({
    id: nextEntityId++,
    text,
    subtext,
    x,
    y,
    vy: -0.65,
    life: 0,
    maxLife: 1.55,
    color,
  });
  if (list.length > 24) list.shift();
}

function spawnParticleBurst(
  list: Particle[],
  x: number,
  y: number,
  kind: Particle['kind'],
  count: number,
  color: string,
) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = kind === 'smoke' ? 0.25 + Math.random() * 0.35 : 0.7 + Math.random() * 1.4;
    list.push({
      x: x + (Math.random() - 0.5) * 0.35,
      y: y + (Math.random() - 0.5) * 0.25,
      vx: kind === 'smoke' ? (Math.random() - 0.5) * 0.25 : Math.cos(angle) * speed,
      vy: kind === 'smoke' ? -(0.45 + Math.random() * 0.4) : Math.sin(angle) * speed - 0.4,
      size: kind === 'smoke' ? 6 + Math.random() * 7 : 3 + Math.random() * 3.5,
      alpha: kind === 'smoke' ? 0.5 : 0.95,
      life: 0,
      maxLife: kind === 'smoke' ? 1.1 + Math.random() * 0.7 : 0.45 + Math.random() * 0.35,
      color,
      kind,
    });
  }
  if (list.length > 140) {
    list.splice(0, list.length - 140);
  }
}

const initialFurniture = createInitialPlacedFurniture();
const initialDerived = deriveShopLayout(
  INITIAL_SHOP_LAYOUT.gridWidth,
  INITIAL_SHOP_LAYOUT.gridHeight,
  initialFurniture,
);

export const useGameStore = create<GameStoreState>((set, get) => ({
  phase: 'TITLE_MENU',
  speed: 1,
  muted: false,

  shopTier: 0,
  gridWidth: INITIAL_SHOP_LAYOUT.gridWidth,
  gridHeight: INITIAL_SHOP_LAYOUT.gridHeight,
  buildMode: true,
  buildRotation: 0,
  placingFurnitureId: null,
  selectedFurnitureId: null,
  movingFurnitureId: null,
  furniture: initialFurniture,
  ...initialDerived,

  day: 1,
  cash: ECONOMY_CONFIG.startingCash,
  reputation: ECONOMY_CONFIG.startingReputation,
  upgrades: [],
  dayStats: createInitialDayStats(ECONOMY_CONFIG.startingCash, ECONOMY_CONFIG.startingReputation),

  gameMinutes: ECONOMY_CONFIG.prepStartMinute,
  displayMinute: ECONOMY_CONFIG.prepStartMinute,
  peakLabel: null,

  warmingTrayCount: 1,
  selectedCustomerId: null,
  plateDraft: ['com'],
  feedback: null,

  customers: [],
  floatingTexts: [],
  particles: [],
  spawnTimer: 1.6,
  ambientTime: 0,
  cameraShake: 0,
  hitstopTimer: 0,

  startGame: () => {
    soundEngine.playUpgradeOrSummary();
    const freshFurniture = createInitialPlacedFurniture();
    const derived = deriveShopLayout(
      INITIAL_SHOP_LAYOUT.gridWidth,
      INITIAL_SHOP_LAYOUT.gridHeight,
      freshFurniture,
    );

    set({
      phase: 'MORNING_PREP',
      speed: 1,
      shopTier: 0,
      gridWidth: INITIAL_SHOP_LAYOUT.gridWidth,
      gridHeight: INITIAL_SHOP_LAYOUT.gridHeight,
      buildMode: true,
      buildRotation: 0,
      placingFurnitureId: null,
      selectedFurnitureId: null,
      movingFurnitureId: null,
      furniture: freshFurniture,
      ...derived,
      day: 1,
      cash: ECONOMY_CONFIG.startingCash,
      reputation: ECONOMY_CONFIG.startingReputation,
      upgrades: [],
      dayStats: createInitialDayStats(
        ECONOMY_CONFIG.startingCash,
        ECONOMY_CONFIG.startingReputation,
      ),
      gameMinutes: ECONOMY_CONFIG.prepStartMinute,
      displayMinute: ECONOMY_CONFIG.prepStartMinute,
      peakLabel: null,
      warmingTrayCount: 1,
      selectedCustomerId: null,
      plateDraft: ['com'],
      customers: [],
      floatingTexts: [],
      particles: [],
      spawnTimer: 1.4,
      cameraShake: 0,
      hitstopTimer: 0,
      feedback: {
        id: nextFeedbackId++,
        tone: 'info',
        message:
          'Chuẩn bị buổi sáng (05:30)! Sắp xếp bàn ghế, trang trí quán rồi bấm Mở cửa lúc 06:30.',
      },
    });
  },

  restartGame: () => {
    get().startGame();
  },

  setPhase: (phase) => set({ phase }),

  togglePause: () => {
    const { phase } = get();
    if (phase === 'PLAYING') {
      soundEngine.playPop(340);
      set({ phase: 'PAUSED' });
    } else if (phase === 'PAUSED') {
      soundEngine.playPop(520);
      set({ phase: 'PLAYING' });
    }
  },

  autoPauseOnBlur: () => {
    if (get().phase === 'PLAYING') {
      set({ phase: 'PAUSED' });
    }
  },

  setSpeed: (speed) => {
    soundEngine.playPop(speed === 2 ? 620 : 440);
    set((s) => ({
      speed,
      phase: s.phase === 'PAUSED' ? 'PLAYING' : s.phase,
    }));
  },

  toggleMute: () => {
    const nextMuted = !get().muted;
    soundEngine.setMuted(nextMuted);
    if (!nextMuted) soundEngine.playPop(520);
    set({ muted: nextMuted });
  },

  // --- Phase 2: Build Mode & Shop Expansion ---

  toggleBuildMode: () => {
    const state = get();
    if (state.phase !== 'MORNING_PREP') return;
    const nextBuild = !state.buildMode;
    soundEngine.playPop(nextBuild ? 560 : 400);
    set({
      buildMode: nextBuild,
      placingFurnitureId: null,
      movingFurnitureId: null,
      selectedFurnitureId: nextBuild ? state.selectedFurnitureId : null,
    });
  },

  setPlacingFurniture: (furnitureId) => {
    const state = get();
    if (state.phase !== 'MORNING_PREP') return;
    soundEngine.playPop(furnitureId ? 540 : 380);
    set({
      buildMode: true,
      placingFurnitureId:
        state.placingFurnitureId === furnitureId ? null : furnitureId,
      selectedFurnitureId: null,
      movingFurnitureId: null,
      buildRotation: 0,
    });
  },

  selectPlacedFurniture: (instanceId) => {
    const state = get();
    if (state.phase !== 'MORNING_PREP' || !state.buildMode) return;
    if (!instanceId) {
      set({ selectedFurnitureId: null, movingFurnitureId: null });
      return;
    }
    const item = state.furniture.find((f) => f.id === instanceId);
    if (!item) return;
    soundEngine.playPop(480);
    set({
      selectedFurnitureId: item.id,
      placingFurnitureId: null,
      movingFurnitureId: null,
      buildRotation: item.rotation,
    });
  },

  startMovingSelectedFurniture: (instanceId) => {
    const state = get();
    if (state.phase !== 'MORNING_PREP') return;
    const targetId = instanceId ?? state.selectedFurnitureId;
    if (!targetId) return;
    const item = state.furniture.find((f) => f.id === targetId);
    if (!item || item.locked || item.type === 'door') {
      soundEngine.playError();
      set({
        feedback: {
          id: nextFeedbackId++,
          tone: 'warning',
          message: 'Cửa chính cố định ở mặt tiền, không thể di chuyển.',
        },
      });
      return;
    }
    soundEngine.playPop(540);
    set({
      buildMode: true,
      movingFurnitureId: item.id,
      selectedFurnitureId: item.id,
      placingFurnitureId: null,
      buildRotation: item.rotation,
      feedback: {
        id: nextFeedbackId++,
        tone: 'info',
        message: `Đang di chuyển ${item.label}. Nhấn R để xoay, click ô xanh để đặt.`,
      },
    });
  },

  cancelBuildAction: () => {
    const state = get();
    if (state.phase !== 'MORNING_PREP') return;
    if (state.placingFurnitureId || state.movingFurnitureId) {
      soundEngine.playPop(360);
      set({ placingFurnitureId: null, movingFurnitureId: null });
    } else if (state.selectedFurnitureId) {
      soundEngine.playPop(340);
      set({ selectedFurnitureId: null });
    }
  },

  rotateBuild: () => {
    const state = get();
    if (state.phase !== 'MORNING_PREP' || !state.buildMode) return;

    // 1. Rotating ghost while placing or moving
    if (state.placingFurnitureId || state.movingFurnitureId) {
      const nextRot = ((state.buildRotation + 90) % 360) as FurnitureRotation;
      soundEngine.playPop(500);
      set({ buildRotation: nextRot });
      return;
    }

    // 2. Rotating already selected item in-place
    if (state.selectedFurnitureId) {
      const idx = state.furniture.findIndex((f) => f.id === state.selectedFurnitureId);
      if (idx === -1) return;
      const item = state.furniture[idx];
      if (item.locked || item.type === 'door') {
        soundEngine.playError();
        return;
      }

      const nextRot = ((item.rotation + 90) % 360) as FurnitureRotation;
      const check = canPlaceFurnitureAt(
        state.gridWidth,
        state.gridHeight,
        state.furniture,
        {
          id: item.id,
          type: item.type,
          x: item.x,
          y: item.y,
          rotation: nextRot,
          isMainCounter: item.isMainCounter,
        },
      );

      if (!check.ok) {
        soundEngine.playError();
        set({
          feedback: {
            id: nextFeedbackId++,
            tone: 'warning',
            message: `Không thể xoay ${item.label} tại chỗ: ${check.reason}`,
          },
        });
        return;
      }

      const nextFurniture = state.furniture.map((f, i) =>
        i === idx ? { ...f, rotation: nextRot } : f,
      );
      const derived = deriveShopLayout(state.gridWidth, state.gridHeight, nextFurniture);
      soundEngine.playPop(520);
      set({
        furniture: nextFurniture,
        buildRotation: nextRot,
        ...derived,
      });
    }
  },

  placeOrMoveFurnitureAt: (gx, gy) => {
    const state = get();
    if (state.phase !== 'MORNING_PREP' || !state.buildMode) return false;

    // Case A: Moving existing item
    if (state.movingFurnitureId) {
      const idx = state.furniture.findIndex((f) => f.id === state.movingFurnitureId);
      if (idx === -1) return false;
      const item = state.furniture[idx];

      const check = canPlaceFurnitureAt(
        state.gridWidth,
        state.gridHeight,
        state.furniture,
        {
          id: item.id,
          type: item.type,
          x: gx,
          y: gy,
          rotation: state.buildRotation,
          isMainCounter: item.isMainCounter,
        },
      );

      if (!check.ok) {
        soundEngine.playError();
        set({
          feedback: {
            id: nextFeedbackId++,
            tone: 'error',
            message: check.reason ?? 'Vị trí không hợp lệ!',
          },
        });
        return false;
      }

      const nextFurniture = state.furniture.map((f, i) =>
        i === idx ? { ...f, x: gx, y: gy, rotation: state.buildRotation } : f,
      );
      const derived = deriveShopLayout(state.gridWidth, state.gridHeight, nextFurniture);
      soundEngine.playPop(580);
      spawnParticleBurst(state.particles, gx + 0.5, gy + 0.5, 'star', 5, '#6EE7B7');

      set({
        furniture: nextFurniture,
        movingFurnitureId: null,
        selectedFurnitureId: item.id,
        ...derived,
        feedback: {
          id: nextFeedbackId++,
          tone: 'success',
          message: `Đã dời ${item.label} tới ô (${gx}, ${gy}).`,
        },
      });
      return true;
    }

    // Case B: Buying and placing new catalog item
    if (state.placingFurnitureId) {
      const def = FURNITURE_CATALOG[state.placingFurnitureId];
      if (state.cash < def.cost) {
        soundEngine.playError();
        set({
          feedback: {
            id: nextFeedbackId++,
            tone: 'error',
            message: `Không đủ ngân quỹ mua ${def.name} (${formatVND(def.cost)}).`,
          },
        });
        return false;
      }

      const check = canPlaceFurnitureAt(
        state.gridWidth,
        state.gridHeight,
        state.furniture,
        {
          type: state.placingFurnitureId,
          x: gx,
          y: gy,
          rotation: state.buildRotation,
        },
      );

      if (!check.ok) {
        soundEngine.playError();
        set({
          feedback: {
            id: nextFeedbackId++,
            tone: 'error',
            message: check.reason ?? 'Không thể đặt vật phẩm ở đây!',
          },
        });
        return false;
      }

      // Compute clean readable label (e.g. "Bàn 4" for tables)
      const tableCount = state.furniture.filter(
        (f) => f.type === 'table_inox' || f.type === 'table_vintage',
      ).length;
      const newLabel = def.isTable ? `Bàn ${tableCount + 1}` : def.name;
      const newItem: PlacedFurnitureItem = {
        id: `item-${state.placingFurnitureId}-${nextEntityId++}`,
        type: state.placingFurnitureId,
        label: newLabel,
        x: gx,
        y: gy,
        rotation: state.buildRotation,
        purchaseCost: def.cost,
      };

      const nextFurniture = [...state.furniture, newItem];
      const nextCash = state.cash - def.cost;
      const derived = deriveShopLayout(state.gridWidth, state.gridHeight, nextFurniture);
      const { width: w, height: h } = getRotatedDimensions(
        newItem.type,
        newItem.rotation,
      );

      soundEngine.playPop(620);
      spawnParticleBurst(
        state.particles,
        gx + w / 2,
        gy + h / 2,
        'star',
        7,
        '#FCD34D',
      );
      pushFloatingText(
        state.floatingTexts,
        `-${formatVND(def.cost)}`,
        gx + w / 2,
        gy + 0.2,
        '#FDBA74',
        newLabel,
      );

      set({
        cash: nextCash,
        furniture: nextFurniture,
        // Keep placing active if still affordable so placing multiple items is effortless
        placingFurnitureId: nextCash >= def.cost ? state.placingFurnitureId : null,
        selectedFurnitureId: nextCash >= def.cost ? null : newItem.id,
        ...derived,
        feedback: {
          id: nextFeedbackId++,
          tone: 'success',
          message: `Đã lắp ${newLabel} (-${formatVND(def.cost)}). ${def.effectSummary}`,
        },
      });
      return true;
    }

    return false;
  },

  sellPlacedFurniture: (instanceId) => {
    const state = get();
    if (state.phase !== 'MORNING_PREP') return;
    const item = state.furniture.find((f) => f.id === instanceId);
    if (!item || item.locked || item.type === 'door') {
      soundEngine.playError();
      return;
    }

    // Protect essential minimums so player cannot accidentally delete their only kitchen or table
    if (item.type === 'table_inox' || item.type === 'table_vintage') {
      const tableCount = state.furniture.filter(
        (f) => f.type === 'table_inox' || f.type === 'table_vintage',
      ).length;
      if (tableCount <= 1) {
        soundEngine.playError();
        set({
          feedback: {
            id: nextFeedbackId++,
            tone: 'warning',
            message: 'Cần giữ lại ít nhất 1 bàn ăn để đón khách!',
          },
        });
        return;
      }
    } else if (item.type === 'grill_1' || item.type === 'grill_3') {
      const grillCount = state.furniture.filter(
        (f) => f.type === 'grill_1' || f.type === 'grill_3',
      ).length;
      if (grillCount <= 1) {
        soundEngine.playError();
        set({
          feedback: {
            id: nextFeedbackId++,
            tone: 'warning',
            message: 'Cần giữ lại ít nhất 1 bếp than nướng sườn!',
          },
        });
        return;
      }
    } else if (item.type === 'rice_cabinet') {
      const cabinetCount = state.furniture.filter(
        (f) => f.type === 'rice_cabinet',
      ).length;
      if (cabinetCount <= 1) {
        soundEngine.playError();
        set({
          feedback: {
            id: nextFeedbackId++,
            tone: 'warning',
            message: 'Cần giữ lại ít nhất 1 tủ cơm để phục vụ!',
          },
        });
        return;
      }
    }

    const refund = getRefundAmount(item);
    const nextFurniture = state.furniture.filter((f) => f.id !== instanceId);
    const derived = deriveShopLayout(state.gridWidth, state.gridHeight, nextFurniture);
    const maxCap = getWarmingTrayCapacity(state.upgrades, nextFurniture);
    const { width: w, height: h } = getRotatedDimensions(
      item.type,
      item.rotation,
      item.isMainCounter,
    );

    soundEngine.playPickUpPork();
    spawnParticleBurst(
      state.particles,
      item.x + w / 2,
      item.y + h / 2,
      'star',
      6,
      '#6EE7B7',
    );
    pushFloatingText(
      state.floatingTexts,
      `+${formatVND(refund)}`,
      item.x + w / 2,
      item.y + 0.2,
      '#6EE7B7',
      `Hoàn ${Math.round(BUILD_REFUND_RATE * 100)}%`,
    );

    set({
      cash: state.cash + refund,
      furniture: nextFurniture,
      warmingTrayCount: Math.min(state.warmingTrayCount, maxCap),
      selectedFurnitureId:
        state.selectedFurnitureId === instanceId ? null : state.selectedFurnitureId,
      movingFurnitureId:
        state.movingFurnitureId === instanceId ? null : state.movingFurnitureId,
      ...derived,
      feedback: {
        id: nextFeedbackId++,
        tone: 'info',
        message: `Đã bán ${item.label}, hoàn 70% giá (+${formatVND(refund)}).`,
      },
    });
  },

  upgradeShopSize: () => {
    const state = get();
    if (state.phase !== 'MORNING_PREP') return;
    const nextTier = SHOP_SIZE_TIERS[state.shopTier + 1];
    if (!nextTier) return;

    if (state.cash < nextTier.cost) {
      soundEngine.playError();
      set({
        feedback: {
          id: nextFeedbackId++,
          tone: 'error',
          message: `Chưa đủ vốn mở rộng lên ${nextTier.name} (cần ${formatVND(nextTier.cost)}).`,
        },
      });
      return;
    }

    // Move entrance door to center of the new bottom wall row
    const doorCenterX = Math.floor((nextTier.gridWidth - 2) / 2);
    const nextFurniture = state.furniture.map((item) =>
      item.type === 'door'
        ? { ...item, x: doorCenterX, y: nextTier.gridHeight - 1 }
        : item,
    );
    const derived = deriveShopLayout(
      nextTier.gridWidth,
      nextTier.gridHeight,
      nextFurniture,
    );

    soundEngine.playUpgradeOrSummary();
    spawnParticleBurst(
      state.particles,
      nextTier.gridWidth / 2,
      nextTier.gridHeight / 2,
      'star',
      18,
      '#FCD34D',
    );

    set({
      shopTier: nextTier.level,
      gridWidth: nextTier.gridWidth,
      gridHeight: nextTier.gridHeight,
      cash: state.cash - nextTier.cost,
      furniture: nextFurniture,
      ...derived,
      feedback: {
        id: nextFeedbackId++,
        tone: 'success',
        message: `Đã mở rộng quán lên ${nextTier.name}! Thêm diện tích sắp xếp bàn ghế.`,
      },
    });
  },

  openShopForBusiness: () => {
    const state = get();
    if (state.phase !== 'MORNING_PREP') return;

    const door = state.fixtures.find((f) => f.type === 'door');
    const doorPos: GridPoint = door
      ? { x: door.x, y: door.y }
      : { x: Math.floor(state.gridWidth / 2), y: state.gridHeight - 1 };

    const validation = validateLayout(state.pathGrid, doorPos, state.furniture);
    if (!validation.valid) {
      soundEngine.playError();
      set({
        buildMode: true,
        layoutValidation: validation,
        cameraShake: 4.5,
        feedback: {
          id: nextFeedbackId++,
          tone: 'error',
          message: `Không thể mở cửa: ${validation.reason}`,
        },
      });
      return;
    }

    soundEngine.playDoorBell();
    set({
      phase: 'PLAYING',
      buildMode: false,
      placingFurnitureId: null,
      selectedFurnitureId: null,
      movingFurnitureId: null,
      layoutValidation: validation,
      gameMinutes: ECONOMY_CONFIG.dayStartMinute,
      displayMinute: ECONOMY_CONFIG.dayStartMinute,
      peakLabel: null,
      spawnTimer: 1.3,
      feedback: {
        id: nextFeedbackId++,
        tone: 'success',
        message: `Mở cửa Ngày ${state.day} lúc 06:30! Bắt đầu nướng sườn đón khách.`,
      },
    });
  },

  // --- Kitchen & Service Interactions (Phase 1 mechanics preserved) ---

  interactGrillByIndex: (index) => {
    const grill = get().grills[index];
    if (grill) {
      get().interactGrill(grill.id);
    }
  },

  interactGrill: (grillId) => {
    const state = get();
    if (state.phase !== 'PLAYING') return;
    const idx = state.grills.findIndex((g) => g.id === grillId);
    if (idx === -1) return;

    const nextGrills = state.grills.map((g, i) => (i === idx ? { ...g } : g));
    const target = nextGrills[idx];

    if (target.status === 'empty') {
      const porkCost = ECONOMY_CONFIG.rawPorkCost;
      if (state.cash < porkCost) {
        soundEngine.playError();
        set({
          feedback: {
            id: nextFeedbackId++,
            tone: 'error',
            message: `Không đủ tiền mua sườn tươi (${formatVND(porkCost)}).`,
          },
        });
        return;
      }

      target.status = 'raw';
      target.progress = 0;
      target.pulse = 1;
      soundEngine.playSizzle('normal');
      spawnParticleBurst(state.particles, target.x + 0.5, target.y + 0.5, 'smoke', 6, '#F5EFE6');
      pushFloatingText(
        state.floatingTexts,
        `-${formatVND(porkCost)}`,
        target.x + 0.5,
        target.y + 0.2,
        '#FDBA74',
        'Đặt sườn',
      );

      set({
        grills: nextGrills,
        cash: state.cash - porkCost,
        dayStats: {
          ...state.dayStats,
          ingredientCost: state.dayStats.ingredientCost + porkCost,
        },
        feedback: {
          id: nextFeedbackId++,
          tone: 'info',
          message: `Đang nướng sườn trên ${target.label}. Chờ vàng thơm để gắp ra khay!`,
        },
      });
      return;
    }

    if (target.status === 'raw') {
      soundEngine.playPop(300);
      set({
        feedback: {
          id: nextFeedbackId++,
          tone: 'warning',
          message: `${target.label} còn sống (${Math.round(target.progress)}%), hãy đợi vào vùng Vàng thơm!`,
        },
      });
      return;
    }

    if (target.status === 'golden') {
      const maxCap = getWarmingTrayCapacity(state.upgrades, state.furniture);
      if (state.warmingTrayCount >= maxCap) {
        soundEngine.playError();
        set({
          feedback: {
            id: nextFeedbackId++,
            tone: 'warning',
            message: `Khay giữ nóng đã đầy (${maxCap}/${maxCap} miếng)! Hãy giao bớt sườn cho khách.`,
          },
        });
        return;
      }

      target.status = 'empty';
      target.progress = 0;
      target.pulse = 1;
      soundEngine.playPickUpPork();
      spawnParticleBurst(state.particles, target.x + 0.5, target.y + 0.5, 'star', 8, '#F59E0B');
      pushFloatingText(
        state.floatingTexts,
        'Vàng thơm!',
        target.x + 0.5,
        target.y + 0.2,
        '#FCD34D',
        '+1 Khay giữ nóng',
      );

      set({
        grills: nextGrills,
        warmingTrayCount: state.warmingTrayCount + 1,
        feedback: {
          id: nextFeedbackId++,
          tone: 'success',
          message: `Đã gắp sườn vàng thơm vào khay giữ nóng (${state.warmingTrayCount + 1}/${maxCap}).`,
        },
      });
      return;
    }

    if (target.status === 'burnt') {
      target.status = 'empty';
      target.progress = 0;
      target.pulse = 1;
      soundEngine.playTrash();

      const trash = state.fixtures.find((f) => f.type === 'trash');
      const tx = trash ? trash.x + 0.5 : target.x + 0.5;
      const ty = trash ? trash.y + 0.5 : target.y + 0.5;
      spawnParticleBurst(state.particles, tx, ty, 'ash', 10, '#57534E');
      pushFloatingText(state.floatingTexts, 'Vứt sườn cháy', tx, ty - 0.2, '#FCA5A5');

      set({
        grills: nextGrills,
        feedback: {
          id: nextFeedbackId++,
          tone: 'warning',
          message: `Đã vứt miếng sườn cháy từ ${target.label} vào thùng rác.`,
        },
      });
    }
  },

  clearAllBurntGrills: () => {
    const state = get();
    if (state.phase !== 'PLAYING') return;
    const burntCount = state.grills.filter((g) => g.status === 'burnt').length;
    if (burntCount === 0) return;

    const nextGrills = state.grills.map((g) =>
      g.status === 'burnt' ? { ...g, status: 'empty' as GrillStatus, progress: 0, pulse: 1 } : g,
    );
    soundEngine.playTrash();
    const trash = state.fixtures.find((f) => f.type === 'trash');
    if (trash) {
      spawnParticleBurst(state.particles, trash.x + 0.5, trash.y + 0.5, 'ash', 12, '#57534E');
      pushFloatingText(
        state.floatingTexts,
        `Dọn ${burntCount} miếng cháy`,
        trash.x + 0.5,
        trash.y - 0.1,
        '#FCA5A5',
      );
    }
    set({
      grills: nextGrills,
      feedback: {
        id: nextFeedbackId++,
        tone: 'info',
        message: `Đã vứt ${burntCount} miếng sườn cháy vào thùng rác.`,
      },
    });
  },

  selectCustomer: (customerId) => {
    const state = get();
    if (!customerId) {
      set({ selectedCustomerId: null, plateDraft: ['com'] });
      return;
    }
    const customer = state.customers.find((c) => c.id === customerId && c.status === 'seated');
    if (!customer) return;

    soundEngine.playPop(540);
    set({
      selectedCustomerId: customer.id,
      plateDraft: ['com'],
    });
  },

  selectNextWaitingCustomer: () => {
    const state = get();
    const seated = state.customers.filter((c) => c.status === 'seated');
    if (seated.length === 0) {
      set({ selectedCustomerId: null, plateDraft: ['com'] });
      return;
    }
    const currentIdx = seated.findIndex((c) => c.id === state.selectedCustomerId);
    const nextCustomer = seated[(currentIdx + 1) % seated.length];
    soundEngine.playPop(540);
    set({
      selectedCustomerId: nextCustomer.id,
      plateDraft: ['com'],
    });
  },

  togglePlateItem: (itemId) => {
    const state = get();
    if (state.phase !== 'PLAYING') return;
    if (!state.selectedCustomerId) {
      soundEngine.playPop(300);
      set({
        feedback: {
          id: nextFeedbackId++,
          tone: 'info',
          message: 'Hãy bấm chọn một vị khách đang ngồi bàn trước khi lắp ráp dĩa cơm.',
        },
      });
      return;
    }

    const exists = state.plateDraft.includes(itemId);
    if (!exists && itemId === 'suon' && state.warmingTrayCount <= 0) {
      soundEngine.playError();
      set({
        feedback: {
          id: nextFeedbackId++,
          tone: 'warning',
          message: 'Khay giữ nóng đang hết sườn! Nướng vàng thơm (55–85%) rồi gắp ra khay trước.',
        },
      });
      return;
    }

    soundEngine.playPop(exists ? 390 : 580);
    const nextDraft = exists
      ? state.plateDraft.filter((id) => id !== itemId)
      : [...state.plateDraft, itemId];

    set({ plateDraft: nextDraft });
  },

  resetPlateDraft: () => {
    soundEngine.playPop(340);
    set({ plateDraft: ['com'] });
  },

  serveSelectedCustomer: () => {
    const state = get();
    if (state.phase !== 'PLAYING') return;
    if (!state.selectedCustomerId) return;

    const custIndex = state.customers.findIndex(
      (c) => c.id === state.selectedCustomerId && c.status === 'seated',
    );
    if (custIndex === -1) {
      set({ selectedCustomerId: null, plateDraft: ['com'] });
      return;
    }

    const customer = state.customers[custIndex];
    const draft = state.plateDraft;

    const usesPork = draft.includes('suon');
    if (usesPork && state.warmingTrayCount <= 0) {
      soundEngine.playError();
      set({
        feedback: {
          id: nextFeedbackId++,
          tone: 'error',
          message: 'Khay giữ nóng đã hết sườn nướng chín! Hãy gắp thêm sườn trước khi giao.',
        },
      });
      return;
    }

    const requiredSet = new Set(customer.orderItems);
    const draftSet = new Set(draft);
    const missing = customer.orderItems.filter((id) => !draftSet.has(id));
    const extra = draft.filter((id) => !requiredSet.has(id));

    if (missing.length > 0 || extra.length > 0) {
      soundEngine.playError();
      const parts: string[] = [];
      if (missing.length > 0) {
        parts.push(`Thiếu: ${missing.map((id) => MENU_ITEMS[id].shortName).join(', ')}`);
      }
      if (extra.length > 0) {
        parts.push(`Thừa: ${extra.map((id) => MENU_ITEMS[id].shortName).join(', ')}`);
      }

      customer.patience = Math.max(8, customer.patience - 16);
      customer.patienceTier = getPatienceTier(customer.patience / customer.maxPatience);
      state.cameraShake = 5;
      pushFloatingText(state.floatingTexts, 'Sai món!', customer.x, customer.y - 0.8, '#F87171');

      const nextRep = Math.max(
        ECONOMY_CONFIG.minReputation,
        Number((state.reputation - 0.06).toFixed(2)),
      );

      set({
        reputation: nextRep,
        customers: [...state.customers],
        feedback: {
          id: nextFeedbackId++,
          tone: 'error',
          message: `Chưa đúng đơn của ${customer.persona.name}! ${parts.join(' · ')}`,
        },
      });
      return;
    }

    // EXACT MATCH! Calculate revenue, assembly cost, tip (with Phase 2 table & ambiance bonuses)
    const orderPrice = calculateOrderPrice(draft);
    const assemblyCost = calculateAssemblyCost(draft);
    const patienceRatio = customer.patience / customer.maxPatience;
    const table = state.tables.find((t) => t.id === customer.tableId);
    const effects = state.shopEffects;

    const speedTipRate =
      (patienceRatio >= 0.55 ? 0.15 : patienceRatio >= 0.25 ? 0.1 : 0.05) +
      effects.altarTipRateBonus;
    let tipRaw = orderPrice * speedTipRate;
    if (usesPork) {
      tipRaw *= ECONOMY_CONFIG.goldenTipMultiplier;
    }
    if (state.upgrades.includes('honey_marinade')) {
      tipRaw *= 1.15;
    }
    if (effects.ambianceTipBonus > 0) {
      tipRaw *= 1 + effects.ambianceTipBonus;
    }
    if (table?.variant === 'table_vintage') {
      tipRaw *= 1.15;
    }
    const tip = Math.max(usesPork ? 3_000 : 1_000, Math.round(tipRaw / 1000) * 1000);

    const repBaseGain = patienceRatio >= 0.55 ? 0.14 : patienceRatio >= 0.25 ? 0.09 : 0.05;
    const repGain = state.upgrades.includes('golden_cabinet')
      ? repBaseGain * 1.25
      : repBaseGain;
    const nextRep = Math.min(
      ECONOMY_CONFIG.maxReputation,
      Number((state.reputation + repGain).toFixed(2)),
    );

    const nextCustomers = state.customers.map((c, idx) =>
      idx === custIndex
        ? {
            ...c,
            status: 'eating' as CustomerStatus,
            eatTimer: 4.5,
            servedItems: [...draft],
          }
        : c,
    );

    soundEngine.playServeSuccess(usesPork);
    const fx = table ? table.plateX : customer.x;
    const fy = table ? table.plateY : customer.y;

    spawnParticleBurst(state.particles, fx, fy, 'star', usesPork ? 12 : 8, '#34D399');
    pushFloatingText(
      state.floatingTexts,
      `+${formatVND(orderPrice + tip)}`,
      fx,
      fy - 0.5,
      '#6EE7B7',
      usesPork ? `Tip x1.2 (+${formatVND(tip)})` : `Tip +${formatVND(tip)}`,
    );

    const nextWaiting = nextCustomers.find((c) => c.status === 'seated');

    set({
      cash: state.cash + orderPrice + tip - assemblyCost,
      reputation: nextRep,
      warmingTrayCount: usesPork ? state.warmingTrayCount - 1 : state.warmingTrayCount,
      customers: nextCustomers,
      selectedCustomerId: nextWaiting ? nextWaiting.id : null,
      plateDraft: ['com'],
      dayStats: {
        ...state.dayStats,
        revenue: state.dayStats.revenue + orderPrice,
        tips: state.dayStats.tips + tip,
        ingredientCost: state.dayStats.ingredientCost + assemblyCost,
        servedCount: state.dayStats.servedCount + 1,
        perfectCount: state.dayStats.perfectCount + 1,
      },
      feedback: {
        id: nextFeedbackId++,
        tone: 'success',
        message: usesPork
          ? `Giao chuẩn đơn ${customer.persona.name}! Thu ${formatVND(orderPrice)} + Tip vàng thơm (${formatVND(tip)}).`
          : `Giao chuẩn đơn ${customer.persona.name}! Thu ${formatVND(orderPrice)} + Tip ${formatVND(tip)}.`,
      },
    });
  },

  buyUpgrade: (upgradeId) => {
    const state = get();
    const upgrade = SHOP_UPGRADES.find((u) => u.id === upgradeId);
    if (!upgrade) return;
    if (state.upgrades.includes(upgradeId)) return;
    if (state.cash < upgrade.cost) return;
    if (state.day < upgrade.minDay || state.reputation < upgrade.minReputation) return;

    soundEngine.playUpgradeOrSummary();
    set({
      cash: state.cash - upgrade.cost,
      upgrades: [...state.upgrades, upgradeId],
      feedback: {
        id: nextFeedbackId++,
        tone: 'success',
        message: `Đã nâng cấp: ${upgrade.name}!`,
      },
    });
  },

  startNextDay: () => {
    const state = get();
    if (state.cash < 0) {
      set({ phase: 'GAME_OVER' });
      return;
    }

    const nextDay = state.day + 1;
    soundEngine.playUpgradeOrSummary();

    const resetGrills = state.grills.map((g) => ({
      ...g,
      status: 'empty' as GrillStatus,
      progress: 0,
      pulse: 0,
    }));
    const maxCap = getWarmingTrayCapacity(state.upgrades, state.furniture);

    set({
      phase: 'MORNING_PREP',
      buildMode: true,
      buildRotation: 0,
      placingFurnitureId: null,
      selectedFurnitureId: null,
      movingFurnitureId: null,
      day: nextDay,
      grills: resetGrills,
      warmingTrayCount: Math.min(maxCap, 1),
      gameMinutes: ECONOMY_CONFIG.prepStartMinute,
      displayMinute: ECONOMY_CONFIG.prepStartMinute,
      peakLabel: null,
      customers: [],
      floatingTexts: [],
      particles: [],
      selectedCustomerId: null,
      plateDraft: ['com'],
      spawnTimer: 1.5,
      cameraShake: 0,
      hitstopTimer: 0,
      dayStats: createInitialDayStats(state.cash, state.reputation),
      feedback: {
        id: nextFeedbackId++,
        tone: 'info',
        message: `Chuẩn bị buổi sáng Ngày ${nextDay} (05:30). Mua sắm, trang trí hoặc mở cửa đón khách!`,
      },
    });
  },

  stepSimulation: (rawDt) => {
    const state = get();
    if (state.phase !== 'PLAYING' && state.phase !== 'MORNING_PREP') return;

    if (state.hitstopTimer > 0) {
      state.hitstopTimer = Math.max(0, state.hitstopTimer - rawDt);
      return;
    }

    state.ambientTime += rawDt;
    if (state.cameraShake > 0) {
      state.cameraShake = Math.max(0, state.cameraShake - rawDt * 22);
    }

    // Update Floating Texts & Particles even during MORNING_PREP for build polish
    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      const ft = state.floatingTexts[i];
      ft.life += rawDt;
      ft.y += ft.vy * rawDt;
      if (ft.life >= ft.maxLife) {
        state.floatingTexts.splice(i, 1);
      }
    }

    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.life += rawDt;
      p.x += p.vx * rawDt;
      p.y += p.vy * rawDt;
      if (p.kind === 'smoke') {
        p.size += rawDt * 4.5;
      }
      if (p.life >= p.maxLife) {
        state.particles.splice(i, 1);
      }
    }

    if (state.phase !== 'PLAYING') return;

    const dt = rawDt * state.speed;
    let needsReactSync = false;
    let nextSelectedId = state.selectedCustomerId;
    let nextReputation = state.reputation;
    let dayStatsMutated = false;
    const nextDayStats = { ...state.dayStats };

    // 1. Advance Game Clock (06:30 -> 21:00)
    if (state.gameMinutes < ECONOMY_CONFIG.dayEndMinute) {
      state.gameMinutes = Math.min(
        ECONOMY_CONFIG.dayEndMinute,
        state.gameMinutes + dt * ECONOMY_CONFIG.gameMinutesPerRealSec,
      );
      const roundedMin = Math.floor(state.gameMinutes);
      if (roundedMin !== state.displayMinute) {
        state.displayMinute = roundedMin;
        state.peakLabel = getActivePeakPeriod(roundedMin);
        needsReactSync = true;
      }
    }

    // 2. Update Dynamic Charcoal Grill Slots
    const goldenWindow = getGoldenWindow(state.upgrades);
    const cookRate =
      ECONOMY_CONFIG.grillZones.baseCookRatePerSec *
      (state.upgrades.includes('charcoal_fan') ? 1.25 : 1.0);

    for (let i = 0; i < state.grills.length; i++) {
      const grill = state.grills[i];
      if (grill.pulse > 0) {
        grill.pulse = Math.max(0, grill.pulse - rawDt * 4.5);
      }
      if (grill.status === 'empty') continue;

      if (Math.random() < rawDt * (grill.status === 'burnt' ? 11 : 4.2)) {
        spawnParticleBurst(
          state.particles,
          grill.x + 0.5,
          grill.y + 0.4,
          'smoke',
          1,
          grill.status === 'burnt' ? '#3F3A36' : '#F3ECE2',
        );
      }
      if (Math.random() < rawDt * 2.5) {
        spawnParticleBurst(state.particles, grill.x + 0.5, grill.y + 0.6, 'spark', 1, '#FB923C');
      }

      if (grill.progress < 100) {
        grill.progress = Math.min(100, grill.progress + dt * cookRate);
      }

      const prevStatus = grill.status;
      if (grill.progress > goldenWindow.end) {
        grill.status = 'burnt';
      } else if (grill.progress >= goldenWindow.start) {
        grill.status = 'golden';
      } else {
        grill.status = 'raw';
      }

      if (grill.status !== prevStatus) {
        grill.pulse = 1;
        needsReactSync = true;
        if (grill.status === 'golden') {
          soundEngine.playGoldenReady();
          pushFloatingText(
            state.floatingTexts,
            'Vàng thơm!',
            grill.x + 0.5,
            grill.y + 0.1,
            '#FCD34D',
          );
        } else if (grill.status === 'burnt') {
          soundEngine.playBurnWarning();
          state.cameraShake = 6;
          state.hitstopTimer = 0.04;
          nextDayStats.burntPorkCount += 1;
          dayStatsMutated = true;
          pushFloatingText(
            state.floatingTexts,
            'Cháy khét!',
            grill.x + 0.5,
            grill.y + 0.1,
            '#F87171',
          );
        }
      }
    }

    // 3. Spawn Customers (with A* 4-way pathfinding + Phase 2 patience & Full-Topping bonuses)
    const door = state.fixtures.find((f) => f.type === 'door');
    const doorX = door ? door.x + door.width / 2 : state.gridWidth / 2;
    const doorY = door ? door.y + 0.45 : state.gridHeight - 0.5;
    const exitX = door ? door.x + door.width / 2 : state.gridWidth / 2;
    const exitY = door ? door.y + 0.65 : state.gridHeight - 0.3;
    const exitTile: GridPoint = {
      x: Math.floor(exitX),
      y: Math.min(state.gridHeight - 1, Math.floor(exitY)),
    };

    const isOpen = state.gameMinutes < ECONOMY_CONFIG.dayEndMinute;
    if (isOpen) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        const occupiedTableIds = new Set(
          state.customers.filter((c) => c.status !== 'leaving').map((c) => c.tableId),
        );
        const freeTables = state.tables.filter((t) => !occupiedTableIds.has(t.id));

        const isPeak = getActivePeakPeriod(state.gameMinutes) !== null;
        const repFactor = 1 + (state.reputation - 3.0) * 0.12;
        const cabinetFactor = state.upgrades.includes('golden_cabinet') ? 1.2 : 1.0;
        const dayFactor = 1 + Math.min(0.45, (state.day - 1) * 0.1);
        const tableScaleFactor =
          state.tables.length > 3
            ? 1 + Math.min(0.55, (state.tables.length - 3) * 0.12)
            : 1.0;
        const baseInterval =
          11.2 / (repFactor * cabinetFactor * dayFactor * tableScaleFactor);
        const targetInterval = isPeak ? baseInterval * 0.5 : baseInterval;

        if (freeTables.length > 0) {
          const table = freeTables[Math.floor(Math.random() * freeTables.length)];
          const persona =
            CUSTOMER_PERSONAS[Math.floor(Math.random() * CUSTOMER_PERSONAS.length)];
          const order = generateRandomOrder(
            state.day,
            state.shopEffects.ambianceFullToppingBonus,
          );
          const patienceMultiplier =
            1 +
            state.shopEffects.totalPatienceBonus +
            (state.upgrades.includes('iced_tea_fan') ? 0.25 : 0);
          const maxPatience = (isPeak ? 36 : 42) * patienceMultiplier;

          const seatTile = table.seatTile ?? {
            x: Math.floor(table.seatX),
            y: Math.floor(table.seatY),
          };
          const entryPath = buildCustomerWaypoints(
            state.pathGrid,
            { x: doorX, y: doorY },
            seatTile,
            { x: table.seatX, y: table.seatY },
          );

          const newCustomer: CustomerEntity = {
            id: `cust-${nextEntityId++}`,
            persona,
            tableId: table.id,
            status: 'entering',
            x: doorX,
            y: doorY,
            targetX: table.seatX,
            targetY: table.seatY,
            path: entryPath,
            pathIndex: 0,
            patience: maxPatience,
            maxPatience,
            patienceTier: 'green',
            eatTimer: 0,
            walkPhase: Math.random() * Math.PI * 2,
            orderItems: order.items,
            orderNote: order.note,
            servedItems: null,
            angry: false,
          };

          state.customers.push(newCustomer);
          soundEngine.playDoorBell();
          needsReactSync = true;
          state.spawnTimer = Math.max(2.2, targetInterval * (0.82 + Math.random() * 0.36));
        } else {
          state.spawnTimer = 2.0;
        }
      }
    }

    // 4. Update Customers (4-way A* path following, patience decay, eating, leaving)
    let customerRemoved = false;
    for (let i = state.customers.length - 1; i >= 0; i--) {
      const c = state.customers[i];

      if (c.status === 'entering') {
        const waypoint = c.path[c.pathIndex] ?? { x: c.targetX, y: c.targetY };
        const dx = waypoint.x - c.x;
        const dy = waypoint.y - c.y;
        const dist = Math.hypot(dx, dy);
        const moveStep = dt * 3.1;
        c.walkPhase += dt * 11;

        if (dist <= moveStep) {
          c.x = waypoint.x;
          c.y = waypoint.y;
          c.pathIndex += 1;
          if (c.pathIndex >= c.path.length) {
            c.x = c.targetX;
            c.y = c.targetY;
            c.status = 'seated';
            if (!nextSelectedId) {
              nextSelectedId = c.id;
            }
            needsReactSync = true;
          }
        } else {
          c.x += (dx / dist) * moveStep;
          c.y += (dy / dist) * moveStep;
        }
      } else if (c.status === 'seated') {
        c.patience = Math.max(0, c.patience - dt);
        const tier = getPatienceTier(c.patience / c.maxPatience);
        if (tier !== c.patienceTier) {
          c.patienceTier = tier;
          needsReactSync = true;
        }

        if (c.patience <= 0) {
          c.status = 'leaving';
          c.angry = true;
          c.targetX = exitX;
          c.targetY = exitY;
          c.path = buildCustomerWaypoints(
            state.pathGrid,
            { x: c.x, y: c.y },
            exitTile,
            { x: exitX, y: exitY },
          );
          c.pathIndex = 0;

          nextDayStats.leftCount += 1;
          dayStatsMutated = true;
          nextReputation = Math.max(
            ECONOMY_CONFIG.minReputation,
            Number((nextReputation - 0.2).toFixed(2)),
          );
          if (nextSelectedId === c.id) {
            const another = state.customers.find(
              (other) => other.id !== c.id && other.status === 'seated',
            );
            nextSelectedId = another ? another.id : null;
          }
          soundEngine.playError();
          state.cameraShake = 4.5;
          pushFloatingText(
            state.floatingTexts,
            'Đợi lâu quá!',
            c.x,
            c.y - 0.8,
            '#F87171',
            '-0.2 ★',
          );
          needsReactSync = true;
        }
      } else if (c.status === 'eating') {
        c.eatTimer -= dt;
        if (c.eatTimer <= 0) {
          c.status = 'leaving';
          c.servedItems = null;
          c.targetX = exitX;
          c.targetY = exitY;
          c.path = buildCustomerWaypoints(
            state.pathGrid,
            { x: c.x, y: c.y },
            exitTile,
            { x: exitX, y: exitY },
          );
          c.pathIndex = 0;
          needsReactSync = true;
        }
      } else if (c.status === 'leaving') {
        const waypoint = c.path[c.pathIndex] ?? { x: c.targetX, y: c.targetY };
        const dx = waypoint.x - c.x;
        const dy = waypoint.y - c.y;
        const dist = Math.hypot(dx, dy);
        const moveStep = dt * 3.4;
        c.walkPhase += dt * 12;

        if (dist <= moveStep) {
          c.x = waypoint.x;
          c.y = waypoint.y;
          c.pathIndex += 1;
          if (c.pathIndex >= c.path.length) {
            state.customers.splice(i, 1);
            customerRemoved = true;
            needsReactSync = true;
          }
        } else {
          c.x += (dx / dist) * moveStep;
          c.y += (dy / dist) * moveStep;
        }
      }
    }

    // 5. Check End of Day (21:00 and all customers gone)
    if (state.gameMinutes >= ECONOMY_CONFIG.dayEndMinute && state.customers.length === 0) {
      const cashAfterRent = state.cash - ECONOMY_CONFIG.dailyRent;
      soundEngine.playUpgradeOrSummary();
      set({
        phase: 'DAY_SUMMARY',
        cash: cashAfterRent,
        reputation: nextReputation,
        displayMinute: ECONOMY_CONFIG.dayEndMinute,
        peakLabel: null,
        selectedCustomerId: null,
        customers: [],
        dayStats: nextDayStats,
      });
      return;
    }

    // Trigger minimal React sync ONLY when discrete UI state changed
    if (needsReactSync) {
      set({
        displayMinute: state.displayMinute,
        peakLabel: state.peakLabel,
        reputation: nextReputation,
        selectedCustomerId: nextSelectedId,
        plateDraft: nextSelectedId !== state.selectedCustomerId ? ['com'] : state.plateDraft,
        grills: state.grills.map((g) => ({ ...g })),
        customers: customerRemoved ? [...state.customers] : [...state.customers],
        dayStats: dayStatsMutated ? nextDayStats : state.dayStats,
      });
    }
  },
}));
