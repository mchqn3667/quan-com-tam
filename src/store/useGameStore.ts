import { create } from 'zustand';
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
import { soundEngine } from '../engine/sound';

export type GamePhase = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'DAY_SUMMARY' | 'GAME_OVER';
export type GameSpeed = 1 | 2;
export type GrillStatus = 'empty' | 'raw' | 'golden' | 'burnt';
export type CustomerStatus = 'entering' | 'seated' | 'eating' | 'leaving';
export type PatienceTier = 'green' | 'yellow' | 'red';

export interface GrillSlot {
  id: string;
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

  // Dynamic shop floor layout (grid coords, extensible arrays)
  gridWidth: number;
  gridHeight: number;
  fixtures: GridFixture[];
  tables: TableEntity[];
  grills: GrillSlot[];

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

  // 60fps Engine Tick (mutates continuous properties in-place, calls set() ONLY on discrete transitions)
  stepSimulation: (dt: number) => void;
}

let nextEntityId = 1;
let nextFeedbackId = 1;

function createInitialGrills(): GrillSlot[] {
  return INITIAL_SHOP_LAYOUT.grills.map((g) => ({
    ...g,
    status: 'empty',
    progress: 0,
    pulse: 0,
  }));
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

export function getWarmingTrayCapacity(upgrades: UpgradeId[]): number {
  return upgrades.includes('warming_tray')
    ? ECONOMY_CONFIG.upgradedWarmingTrayCapacity
    : ECONOMY_CONFIG.baseWarmingTrayCapacity;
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

export const useGameStore = create<GameStoreState>((set, get) => ({
  phase: 'TITLE_MENU',
  speed: 1,
  muted: false,

  gridWidth: INITIAL_SHOP_LAYOUT.gridWidth,
  gridHeight: INITIAL_SHOP_LAYOUT.gridHeight,
  fixtures: INITIAL_SHOP_LAYOUT.fixtures.map((f) => ({ ...f })),
  tables: INITIAL_SHOP_LAYOUT.tables.map((t) => ({ ...t })),
  grills: createInitialGrills(),

  day: 1,
  cash: ECONOMY_CONFIG.startingCash,
  reputation: ECONOMY_CONFIG.startingReputation,
  upgrades: [],
  dayStats: createInitialDayStats(ECONOMY_CONFIG.startingCash, ECONOMY_CONFIG.startingReputation),

  gameMinutes: ECONOMY_CONFIG.dayStartMinute,
  displayMinute: ECONOMY_CONFIG.dayStartMinute,
  peakLabel: null,

  warmingTrayCount: 1, // Start with 1 ready pork chop so first morning customer feels crisp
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
    set({
      phase: 'PLAYING',
      speed: 1,
      day: 1,
      cash: ECONOMY_CONFIG.startingCash,
      reputation: ECONOMY_CONFIG.startingReputation,
      upgrades: [],
      dayStats: createInitialDayStats(
        ECONOMY_CONFIG.startingCash,
        ECONOMY_CONFIG.startingReputation,
      ),
      grills: createInitialGrills(),
      gameMinutes: ECONOMY_CONFIG.dayStartMinute,
      displayMinute: ECONOMY_CONFIG.dayStartMinute,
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
        message: 'Mở cửa Ngày 1! Đặt sườn lên vỉ than và đón những vị khách đầu tiên.',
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

    const grill = state.grills[idx];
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
      const maxCap = getWarmingTrayCapacity(state.upgrades);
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

    // Validate pork availability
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

    // Exact set comparison against customer order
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

      // Reduce patience slightly on wrong dish & shake camera lightly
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

    // EXACT MATCH! Calculate revenue, assembly cost, tip, and reputation gain
    const orderPrice = calculateOrderPrice(draft);
    const assemblyCost = calculateAssemblyCost(draft);
    const patienceRatio = customer.patience / customer.maxPatience;

    const speedTipRate =
      patienceRatio >= 0.55 ? 0.15 : patienceRatio >= 0.25 ? 0.1 : 0.05;
    let tipRaw = orderPrice * speedTipRate;
    if (usesPork) {
      tipRaw *= ECONOMY_CONFIG.goldenTipMultiplier; // x1.2 golden pork bonus
    }
    if (state.upgrades.includes('honey_marinade')) {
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
    const table = state.tables.find((t) => t.id === customer.tableId);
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

    // Auto-select next seated waiting customer if available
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
          ? `Giao chuẩn đơn ${customer.persona.name}! Thu ${formatVND(orderPrice)} + Tip vàng thơm x1.2 (${formatVND(tip)}).`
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
    set({
      phase: 'PLAYING',
      day: nextDay,
      grills: createInitialGrills(),
      warmingTrayCount: Math.min(getWarmingTrayCapacity(state.upgrades), 1),
      gameMinutes: ECONOMY_CONFIG.dayStartMinute,
      displayMinute: ECONOMY_CONFIG.dayStartMinute,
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
        message: `Chào buổi sáng Ngày ${nextDay}! Chúc quán buôn may bán đắt.`,
      },
    });
  },

  stepSimulation: (rawDt) => {
    const state = get();
    if (state.phase !== 'PLAYING') return;

    // Hitstop decay for tactile feedback on burns/impacts
    if (state.hitstopTimer > 0) {
      state.hitstopTimer = Math.max(0, state.hitstopTimer - rawDt);
      return;
    }

    const dt = rawDt * state.speed;
    state.ambientTime += rawDt;

    if (state.cameraShake > 0) {
      state.cameraShake = Math.max(0, state.cameraShake - rawDt * 22);
    }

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

    // 2. Update 3 Charcoal Grill Slots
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

      // Ambient grill smoke & ember sparks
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

    // 3. Spawn Customers (double rate during peak hours 07:00-08:30 & 11:30-13:00)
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
        const baseInterval = 11.2 / (repFactor * cabinetFactor * dayFactor);
        const targetInterval = isPeak ? baseInterval * 0.5 : baseInterval;

        if (freeTables.length > 0) {
          const table = freeTables[Math.floor(Math.random() * freeTables.length)];
          const door = state.fixtures.find((f) => f.type === 'door');
          const doorX = door ? door.x + door.width / 2 : state.gridWidth / 2;
          const doorY = door ? door.y + 0.45 : state.gridHeight - 0.5;

          const persona =
            CUSTOMER_PERSONAS[Math.floor(Math.random() * CUSTOMER_PERSONAS.length)];
          const order = generateRandomOrder(state.day);
          const patienceBonus = state.upgrades.includes('iced_tea_fan') ? 1.25 : 1.0;
          // Peak hours are slightly more urgent, generous enough to be fun & fair
          const maxPatience = (isPeak ? 36 : 42) * patienceBonus;

          const newCustomer: CustomerEntity = {
            id: `cust-${nextEntityId++}`,
            persona,
            tableId: table.id,
            status: 'entering',
            x: doorX,
            y: doorY,
            targetX: table.seatX,
            targetY: table.seatY,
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
          state.spawnTimer = Math.max(2.6, targetInterval * (0.82 + Math.random() * 0.36));
        } else {
          state.spawnTimer = 2.0;
        }
      }
    }

    // 4. Update Customers (movement, patience decay, eating, leaving)
    const door = state.fixtures.find((f) => f.type === 'door');
    const exitX = door ? door.x + door.width / 2 : state.gridWidth / 2;
    const exitY = door ? door.y + 0.65 : state.gridHeight - 0.3;

    let customerRemoved = false;
    for (let i = state.customers.length - 1; i >= 0; i--) {
      const c = state.customers[i];

      if (c.status === 'entering') {
        const dx = c.targetX - c.x;
        const dy = c.targetY - c.y;
        const dist = Math.hypot(dx, dy);
        const moveStep = dt * 3.1;
        c.walkPhase += dt * 11;

        if (dist <= moveStep) {
          c.x = c.targetX;
          c.y = c.targetY;
          c.status = 'seated';
          if (!nextSelectedId) {
            nextSelectedId = c.id;
          }
          needsReactSync = true;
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
          nextDayStats.leftCount += 1;
          dayStatsMutated = true;
          nextReputation = Math.max(
            ECONOMY_CONFIG.minReputation,
            Number((nextReputation - 0.2).toFixed(2)),
          );
          if (nextSelectedId === c.id) {
            const another = state.customers.find((other) => other.id !== c.id && other.status === 'seated');
            nextSelectedId = another ? another.id : null;
          }
          soundEngine.playError();
          state.cameraShake = 4.5;
          pushFloatingText(state.floatingTexts, 'Đợi lâu quá!', c.x, c.y - 0.8, '#F87171', '-0.2 ★');
          needsReactSync = true;
        }
      } else if (c.status === 'eating') {
        c.eatTimer -= dt;
        if (c.eatTimer <= 0) {
          c.status = 'leaving';
          c.servedItems = null;
          c.targetX = exitX;
          c.targetY = exitY;
          needsReactSync = true;
        }
      } else if (c.status === 'leaving') {
        const dx = c.targetX - c.x;
        const dy = c.targetY - c.y;
        const dist = Math.hypot(dx, dy);
        const moveStep = dt * 3.4;
        c.walkPhase += dt * 12;

        if (dist <= moveStep) {
          state.customers.splice(i, 1);
          customerRemoved = true;
          needsReactSync = true;
        } else {
          c.x += (dx / dist) * moveStep;
          c.y += (dy / dist) * moveStep;
        }
      }
    }

    // 5. Update Floating Texts & Particles (purely in-place for Canvas 2D)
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

    // 6. Check End of Day (21:00 and all customers gone)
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
