import { create } from 'zustand';
import {
  BRANCHES,
  BRANCH_LIST,
  BRANCH_MANAGER_SALARY,
  BackgroundBranchReport,
  BranchId,
  BranchRuntimeData,
  STARTER_BRANCH_ID,
  computeBackgroundBranchReport,
  computeBranchDailyRent,
  createInitialBranchesMap,
} from '../data/branches';
import {
  BACKUP_GENERATOR_UPGRADE,
  DOUBLE_TOPPING_CABINET_UPGRADE,
  ExpansionLevel,
  GRILL_CAPACITY_TIERS,
  SHOP_EXPANSION_TIERS,
  WARMING_TRAY_TIERS,
  getExpansionTier,
} from '../data/expansions';
import {
  DAILY_EVENTS_CATALOG,
  DailyEventInfo,
  isMinuteInPowerOutage,
  rollDailyEvent,
} from '../data/events';
import {
  BUILD_REFUND_RATE,
  FURNITURE_CATALOG,
  FurnitureId,
  FurnitureRotation,
  PlacedFurnitureItem,
  ShopEffectsSummary,
  computeShopEffects,
  createInitialPlacedFurniture,
  getGrillSlotCoords,
  getRefundAmount,
  getRotatedDimensions,
  getTableGeometry,
} from '../data/furniture';
import {
  CAT_OUTFIT_MAP,
  EquippedCatOutfit,
  FREE_CAT_OUTFIT_IDS,
  OutfitSlot,
  createEmptyEquippedOutfit,
  pickRandomEquippedOutfit,
  sanitizeEquippedOutfit,
} from '../data/catOutfits';
import {
  CAT_SKIN_MAP,
  CatSkinId,
  FREE_CAT_SKIN_IDS,
  getDefaultSkinForRole,
} from '../data/catSkins';
import {
  DailyLoginState,
  DailyMilestoneBonus,
  MAX_FREEZE_SHIELDS,
  createInitialDailyLoginState,
  evaluateDailyLoginStatus,
  getDailyRewardForDay,
  getLocalDateKey,
  pickFreeRewardCatSkin,
} from '../data/dailyRewards';
import {
  ActiveCampaignState,
  BRAND_UPGRADES,
  BrandUpgradeId,
  CampaignId,
  MARKETING_CAMPAIGNS,
  MarketingEffectsSummary,
  calculateSpecialComboChance,
  computeMarketingEffects,
} from '../data/marketing';
import {
  EXPANSION_LEVEL_REQUIREMENTS,
  OwnerLevelReward,
  XP_REWARDS,
  applyOwnerXpGain,
} from '../data/levels';
import {
  ACHIEVEMENT_CATALOG,
  ACHIEVEMENT_MAP,
  AchievementId,
  CareerStats,
  DailyQuestState,
  createInitialCareerStats,
  rollDailyQuests,
} from '../data/questsAndAchievements';
import {
  CUSTOMER_PERSONAS,
  CustomerGroup,
  CustomerPersona,
  DRINK_CATALOG,
  DRINK_IDS,
  DrinkId,
  DrinkInventoryMap,
  ECONOMY_CONFIG,
  GridFixture,
  INITIAL_SHOP_LAYOUT,
  IngredientId,
  InventoryMap,
  MARKET_INGREDIENTS,
  MENU_ITEMS,
  MarketPriceMap,
  MenuItemId,
  SHOP_UPGRADES,
  TableEntity,
  UpgradeId,
  applyEndOfDaySpoilage,
  calculateOrderPrice,
  formatVND,
  generateMorningMarketPrices,
  generateRandomOrder,
  getActivePeakPeriod,
  getStarterDrinkInventory,
  getStarterInventory,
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
import {
  CAT_PET_LINES,
  FAT_DOG_BARK_LINES,
  FatDogEntity,
  LegacyStaffRole,
  OwnerCatEntity,
  OwnerCatTask,
  ReadyPlateOrder,
  STAFF_CATALOG,
  StaffLevel,
  StaffMemberEntity,
  buildStaffWaypoints,
  clampStaffLevel,
  computeCashierTurnoverMultiplier,
  computeTotalDailyPayroll,
  createInitialFatDog,
  createInitialOwnerCat,
  getStaffHomePositions,
  getStaffUpgradeCost,
  normalizeStaffRole,
  pickWalkableSpot,
} from '../engine/staffAI';
import { soundEngine } from '../engine/sound';
import {
  SavePayloadV1,
  buildSavePayload,
  clearGameStorage,
  readStoredTutorialFlag,
  saveGameToStorage,
} from '../utils/saveSystem';
import {
  CloudUserSummary,
  computeMaxBeautyScore,
  upsertCloudProgress,
} from '../lib/supabase';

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
  /** True when pork crosses 80% threshold before charring at 100% */
  isAboutToBurn?: boolean;
  /** 0..100 continuous progress mutated in-place by 60fps loop */
  progress: number;
  /** Visual squash/stretch pop pulse (0..1) mutated by 60fps loop */
  pulse: number;
}

export interface CustomerEntity {
  id: string;
  persona: CustomerPersona;
  group: CustomerGroup;
  tableId: string;
  isTakeout: boolean;
  isSpecialCombo: boolean;
  inDelivery: boolean;
  status: CustomerStatus;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  path: GridPoint[];
  pathIndex: number;
  patience: number;
  maxPatience: number;
  patienceTier: PatienceTier;
  eatTimer: number;
  walkPhase: number;
  orderItems: MenuItemId[];
  orderedDrink: DrinkId | null;
  orderNote: string;
  servedItems: MenuItemId[] | null;
  servedDrink?: DrinkId | null;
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
  kind: 'smoke' | 'spark' | 'star' | 'ash' | 'heart' | 'petal';
}

export interface DayStats {
  revenue: number;
  tips: number;
  ingredientCost: number;
  burntPorkCount: number;
  rentCost: number;
  staffSalaryCost: number;
  spoiledUnits: number;
  servedCount: number;
  leftCount: number;
  perfectCount: number;
  startReputation: number;
  startCash: number;
  branchReports: BackgroundBranchReport[];
}

export interface FeedbackNotice {
  id: number;
  tone: 'success' | 'warning' | 'error' | 'info';
  message: string;
}

export interface DailyClaimResult {
  claimedDay: number;
  weekNumber: number;
  multiplier: number;
  cashGained: number;
  xpGained: number;
  ingredientsAdded: Partial<Record<IngredientId, number>>;
  drinksAdded: Partial<Record<DrinkId, number>>;
  unlockedSkinId: CatSkinId | null;
  fallbackUsed: boolean;
  shieldConsumed: boolean;
  shieldSavedStreak: number | null;
  shieldGranted: boolean;
  milestone: DailyMilestoneBonus | null;
  newStreak: number;
  bestStreak: number;
  freezeShields: number;
}

export interface GameStoreState {
  phase: GamePhase;
  speed: GameSpeed;
  muted: boolean;

  // Phase 4: Multi-Branch Saigon Chain & Cloud Account
  shopName: string;
  cloudUser: CloudUserSummary | null;
  isGuestMode: boolean;
  cloudSyncStatus: 'idle' | 'syncing' | 'synced' | 'error';
  activeBranchId: BranchId;
  branches: Record<BranchId, BranchRuntimeData>;

  // Phase 2 & 3: Shop Scale, Build Mode & Kitchen Capacity
  expansionLevel: ExpansionLevel;
  shopTier: 0 | 1 | 2 | 3;
  gridWidth: number;
  gridHeight: number;
  grillLevel: 1 | 2 | 3;
  warmingTrayLevel: 1 | 2 | 3;
  hasDoubleToppingCabinet: boolean;
  hasGenerator: boolean;
  buildMode: boolean;
  buildRotation: FurnitureRotation;
  placingFurnitureId: FurnitureId | null;
  selectedFurnitureId: string | null;
  movingFurnitureId: string | null;
  buildCursorCell: { gx: number; gy: number } | null;
  mobileTab: 'grill' | 'prep';
  hasCompletedTutorial: boolean;
  tutorialActive: boolean;
  tutorialStep: 1 | 2 | 3 | 4 | 5 | 6;
  tutorialFlags: {
    collectedGolden: boolean;
    assembledPlate: boolean;
    servedCustomer: boolean;
    cleanedDirtyTable: boolean;
  };
  furniture: PlacedFurnitureItem[];
  fixtures: GridFixture[];
  tables: TableEntity[];
  grills: GrillSlot[];
  pathGrid: PathGrid;
  layoutValidation: LayoutValidationResult;
  shopEffects: ShopEffectsSummary;
  ambiancePoints: number;

  // Phase 3: Marketing & Special Combo Rate
  activeCampaigns: ActiveCampaignState[];
  brandUpgrades: BrandUpgradeId[];
  marketingEffects: MarketingEffectsSummary;
  specialComboChance: number;

  // Phase 3: Morning Market & Inventory
  inventory: InventoryMap;
  drinkInventory: DrinkInventoryMap;
  marketPrices: MarketPriceMap;

  // Phase 3: AI Staff, Owner Cat, Fat Dog Mascot & Customer Groups
  staff: StaffMemberEntity[];
  ownerCat: OwnerCatEntity;
  ownerCatSkinId: string;
  unlockedCatSkins: string[];
  ownerOutfit: EquippedCatOutfit;
  unlockedOutfits: string[];
  fatDog: FatDogEntity;
  readyPlates: ReadyPlateOrder[];
  dailyEvent: DailyEventInfo;
  isPowerOutageActive: boolean;
  nextDayReviewerBoost: number;
  reviewersSpawnedInCycle: number;
  reviewerSpawnTimer: number;
  shipperSpawnTimer: number;

  // Economy & progression
  day: number;
  cash: number;
  reputation: number;
  upgrades: UpgradeId[];
  dayStats: DayStats;

  // Owner Level, XP, Gift Inventory, Daily Quests & Career Achievements (Đợt 2)
  ownerLevel: number;
  ownerXp: number;
  pendingLevelUpRewards: OwnerLevelReward[];
  giftInventory: Partial<Record<FurnitureId, number>>;
  dailyQuests: DailyQuestState[];
  burntPorkToday: number;
  careerStats: CareerStats;
  unlockedAchievements: AchievementId[];
  claimedAchievements: AchievementId[];
  dailyLogin: DailyLoginState;
  achievementToasts: {
    id: string;
    achievementId: AchievementId;
    title: string;
    badge: string;
  }[];

  // Clock
  gameMinutes: number;
  displayMinute: number;
  peakLabel: string | null;

  // Kitchen & Prep station
  warmingTrayCount: number;
  selectedCustomerId: string | null;
  lockedOrderId: string | null;
  plateDraft: MenuItemId[];
  drinkDraft: DrinkId | null;
  feedback: FeedbackNotice | null;

  // Dynamic entities & VFX
  customers: CustomerEntity[];
  floatingTexts: FloatingText[];
  particles: Particle[];
  spawnTimer: number;
  ambientTime: number;
  cameraShake: number;
  hitstopTimer: number;

  // Core Actions
  startGame: () => void;
  restartGame: () => void;
  setPhase: (phase: GamePhase) => void;
  togglePause: () => void;
  autoPauseOnBlur: () => void;
  setSpeed: (speed: GameSpeed) => void;
  toggleMute: () => void;

  // Phase 2 Build Mode Actions
  toggleBuildMode: () => void;
  setPlacingFurniture: (furnitureId: FurnitureId | null) => void;
  selectPlacedFurniture: (instanceId: string | null) => void;
  startMovingSelectedFurniture: (instanceId?: string) => void;
  cancelBuildAction: () => void;
  rotateBuild: () => void;
  placeOrMoveFurnitureAt: (gx: number, gy: number) => boolean;
  setBuildCursorCell: (cell: { gx: number; gy: number } | null) => void;
  placeBuildCursorFurniture: () => boolean;
  sellPlacedFurniture: (instanceId: string) => void;
  upgradeShopSize: () => void;
  openShopForBusiness: () => void;
  setMobileTab: (tab: 'grill' | 'prep') => void;

  // Phase 3 Actions: Expansions, Marketing, Market, Staff
  upgradeGrillCapacity: () => void;
  upgradeWarmingTrayCapacity: () => void;
  buyDoubleToppingCabinet: () => void;
  buyBackupGenerator: () => void;
  activateCampaign: (campaignId: CampaignId) => void;
  buyBrandUpgrade: (upgradeId: BrandUpgradeId) => void;
  buyIngredient: (id: IngredientId, quantity: number) => void;
  quickRestockRecommended: () => void;
  buyDrink: (id: DrinkId, quantity: number) => void;
  quickRestockDrinks: () => void;
  hireStaff: (role: LegacyStaffRole) => void;
  fireStaff: (staffId: string) => void;
  upgradeStaff: (staffId: string) => void;

  // Phase 4 Actions: Multi-Branch Chain Management
  unlockBranch: (branchId: BranchId) => boolean;
  switchActiveBranch: (branchId: BranchId) => boolean;
  toggleBranchManager: (branchId: BranchId) => boolean;

  // Kitchen & service interactions
  interactGrill: (grillId: string) => void;
  interactGrillByIndex: (index: number) => void;
  clearAllBurntGrills: () => void;
  fillAllEmptyGrills: () => void;
  collectAllGoldenGrills: () => void;
  cleanTable: (tableId: string) => boolean;
  selectCustomer: (customerId: string | null) => void;
  selectNextWaitingCustomer: () => void;
  togglePlateItem: (itemId: MenuItemId) => void;
  toggleDrinkItem: (drinkId: DrinkId) => void;
  quickAssembleSelectedOrder: () => void;
  resetPlateDraft: () => void;
  serveSelectedCustomer: () => void;

  // Phase 5 Actions: Full Chain Save / Load / Reset & Interactive Tutorial
  loadFromSave: (saveData: SavePayloadV1) => void;
  resetAllSaveData: () => void;
  startTutorial: () => void;
  nextTutorialStep: () => void;
  skipTutorial: () => void;
  completeTutorial: () => void;

  // End-of-day upgrades & progression
  buyUpgrade: (upgradeId: UpgradeId) => void;
  startNextDay: () => void;

  // Level Up, Quests & Achievements Actions
  claimDailyQuest: (questId: string) => void;
  claimAchievement: (achievementId: AchievementId) => void;
  claimDailyReward: (todayOverride?: string) => DailyClaimResult | null;
  dismissLevelUpModal: () => void;
  dismissAchievementToast: (toastId: string) => void;
  petFatDog: () => void;
  petCat: (targetId: 'owner-cat' | string) => void;
  unlockCatSkin: (skinId: string) => boolean;
  equipCatSkin: (targetId: 'owner' | string, skinId: string) => void;
  unlockOutfit: (outfitId: string) => boolean;
  equipOutfit: (
    targetId: 'owner' | string,
    slot: OutfitSlot,
    outfitId: string | null,
  ) => void;
  clearOutfit: (targetId: 'owner' | string) => void;
  randomizeOutfit: (targetId: 'owner' | string) => void;
  setShopName: (name: string) => void;
  setCloudUser: (user: CloudUserSummary | null) => void;
  enterGuestMode: (shopName?: string) => void;
  syncCloudNow: () => Promise<boolean>;

  // 60fps Engine Tick
  stepSimulation: (dt: number) => void;
}

let nextEntityId = 1;
let nextFeedbackId = 1;
let nextToastId = 1;

interface ProgressionSnapshot {
  ownerLevel: number;
  ownerXp: number;
  cash: number;
  inventory: InventoryMap;
  giftInventory: Partial<Record<FurnitureId, number>>;
  dailyQuests: DailyQuestState[];
  burntPorkToday: number;
  careerStats: CareerStats;
  unlockedAchievements: AchievementId[];
  achievementToasts: {
    id: string;
    achievementId: AchievementId;
    title: string;
    badge: string;
  }[];
  pendingLevelUpRewards: OwnerLevelReward[];
}

interface ProgressionDeltaEvent {
  xpGained?: number;
  platesServed?: number;
  goldenPork?: number;
  drinksSold?: number;
  tablesCleaned?: number;
  revenue?: number;
  burntPork?: number;
  specialCombos?: number;
  shippersServed?: number;
  markDayCompleted?: boolean;
  servedTodayTotal?: number;
  currentCash?: number;
  currentAmbiance?: number;
  unlockedBranchesCount?: number;
  hasHiredAllThreeRoles?: boolean;
}

function applyProgressionPatch(
  base: ProgressionSnapshot,
  ev: ProgressionDeltaEvent,
): ProgressionSnapshot & { gainedLevelCount: number } {
  const nextCareer: CareerStats = {
    ...base.careerStats,
    totalPlatesServed: base.careerStats.totalPlatesServed + (ev.platesServed ?? 0),
    totalGoldenPork: base.careerStats.totalGoldenPork + (ev.goldenPork ?? 0),
    totalDrinksSold: base.careerStats.totalDrinksSold + (ev.drinksSold ?? 0),
    totalTablesCleaned: base.careerStats.totalTablesCleaned + (ev.tablesCleaned ?? 0),
    totalSpecialServed: base.careerStats.totalSpecialServed + (ev.specialCombos ?? 0),
    daysCompleted: base.careerStats.daysCompleted + (ev.markDayCompleted ? 1 : 0),
    maxCashReached: Math.max(
      base.careerStats.maxCashReached,
      ev.currentCash ?? base.cash,
    ),
    maxAmbianceReached: Math.max(
      base.careerStats.maxAmbianceReached,
      ev.currentAmbiance ?? base.careerStats.maxAmbianceReached,
    ),
    maxBranchesUnlocked: Math.max(
      base.careerStats.maxBranchesUnlocked,
      ev.unlockedBranchesCount ?? base.careerStats.maxBranchesUnlocked,
    ),
    hasHiredAllThreeRoles:
      base.careerStats.hasHiredAllThreeRoles || Boolean(ev.hasHiredAllThreeRoles),
  };

  const nextBurntToday = base.burntPorkToday + (ev.burntPork ?? 0);

  const nextQuests = base.dailyQuests.map((q) => {
    if (q.claimed) return q;
    if (q.metric === 'no_burnt_pork') {
      if (nextBurntToday > 0) {
        return { ...q, failed: true, completed: false };
      }
      if (ev.markDayCompleted && !q.failed && (ev.servedTodayTotal ?? 0) >= 3) {
        return { ...q, progress: 1, completed: true };
      }
      return q;
    }

    let delta = 0;
    if (q.metric === 'plates_served') delta = ev.platesServed ?? 0;
    else if (q.metric === 'golden_pork') delta = ev.goldenPork ?? 0;
    else if (q.metric === 'drinks_sold') delta = ev.drinksSold ?? 0;
    else if (q.metric === 'tables_cleaned') delta = ev.tablesCleaned ?? 0;
    else if (q.metric === 'daily_revenue') delta = ev.revenue ?? 0;
    else if (q.metric === 'special_combos') delta = ev.specialCombos ?? 0;
    else if (q.metric === 'shippers_served') delta = ev.shippersServed ?? 0;

    if (delta <= 0) return q;
    const nextProg = Math.min(q.target, q.progress + delta);
    return {
      ...q,
      progress: nextProg,
      completed: q.completed || nextProg >= q.target,
    };
  });

  const xpRes = applyOwnerXpGain(base.ownerLevel, base.ownerXp, ev.xpGained ?? 0);
  let nextCash = base.cash;
  let nextInv = base.inventory;
  const nextGifts: Partial<Record<FurnitureId, number>> = { ...base.giftInventory };
  const nextPending = [...base.pendingLevelUpRewards];

  for (const reward of xpRes.rewards) {
    nextCash += reward.cashBonus;
    if (reward.giftFurniture) {
      const fid = reward.giftFurniture.id;
      nextGifts[fid] = (nextGifts[fid] ?? 0) + reward.giftFurniture.quantity;
    }
    if (reward.giftIngredients) {
      nextInv = { ...nextInv };
      for (const [ing, qty] of Object.entries(reward.giftIngredients.items)) {
        const key = ing as IngredientId;
        nextInv[key] = (nextInv[key] ?? 0) + (qty ?? 0);
      }
    }
    nextPending.push(reward);
  }

  nextCareer.maxCashReached = Math.max(nextCareer.maxCashReached, nextCash);

  const nextUnlocked = [...base.unlockedAchievements];
  const nextToasts = [...base.achievementToasts];
  for (const def of ACHIEVEMENT_CATALOG) {
    if (nextUnlocked.includes(def.id)) continue;
    const prog = def.getProgress({
      career: nextCareer,
      ownerLevel: xpRes.nextLevel,
    });
    if (prog >= def.target) {
      nextUnlocked.push(def.id);
      nextToasts.push({
        id: `ach-toast-${nextToastId++}`,
        achievementId: def.id,
        title: def.title,
        badge: def.badge,
      });
    }
  }

  if (xpRes.rewards.length > 0 || nextUnlocked.length > base.unlockedAchievements.length) {
    soundEngine.playUpgradeOrSummary();
  }

  return {
    ownerLevel: xpRes.nextLevel,
    ownerXp: xpRes.nextXp,
    cash: nextCash,
    inventory: nextInv,
    giftInventory: nextGifts,
    dailyQuests: nextQuests,
    burntPorkToday: nextBurntToday,
    careerStats: nextCareer,
    unlockedAchievements: nextUnlocked,
    achievementToasts: nextToasts.slice(-3),
    pendingLevelUpRewards: nextPending,
    gainedLevelCount: xpRes.rewards.length,
  };
}

function deriveShopLayout(
  gridWidth: number,
  gridHeight: number,
  furniture: PlacedFurnitureItem[],
  expansionLevel: ExpansionLevel = 1,
  grillLevel: 1 | 2 | 3 = 1,
) {
  const fixtures: GridFixture[] = [];
  const tables: TableEntity[] = [];
  const grills: GrillSlot[] = [];
  let grillCounter = 0;

  const mainGrillCap =
    GRILL_CAPACITY_TIERS.find((t) => t.level === grillLevel)?.capacity ?? 3;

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
    } else if (item.type === 'takeout_counter') {
      fixtures.push({
        id: item.id,
        type: 'counter',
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
        hasDirtyDishes: false,
      });
    } else if (item.type === 'grill_1' || item.type === 'grill_3') {
      const slotCap =
        item.id === 'grill-station-main' ? mainGrillCap : item.type === 'grill_3' ? 3 : 1;
      const slotCoords = getGrillSlotCoords(
        item.type,
        item.x,
        item.y,
        item.rotation,
        slotCap,
      );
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
          isAboutToBurn: false,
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
  const rawEffects = computeShopEffects(furniture);
  const tierInfo = getExpansionTier(expansionLevel);
  const totalAmbiance = rawEffects.ambiancePoints + tierInfo.ambianceBonus;
  const ambianceTiers = Math.floor(totalAmbiance / 20);
  const shopEffects: ShopEffectsSummary = {
    ...rawEffects,
    ambiancePoints: totalAmbiance,
    ambianceTiers,
    ambiancePatienceBonus: ambianceTiers * 0.05,
    ambianceTipBonus: ambianceTiers * 0.04,
    ambianceFullToppingBonus: ambianceTiers * 0.03,
    totalPatienceBonus: rawEffects.amenityPatienceBonus + ambianceTiers * 0.05,
  };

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

function createInitialDayStats(
  cash: number,
  reputation: number,
  expansionLevel: ExpansionLevel = 1,
  branchId: BranchId = STARTER_BRANCH_ID,
): DayStats {
  return {
    revenue: 0,
    tips: 0,
    ingredientCost: 0,
    burntPorkCount: 0,
    rentCost: computeBranchDailyRent(branchId, expansionLevel),
    staffSalaryCost: 0,
    spoiledUnits: 0,
    servedCount: 0,
    leftCount: 0,
    perfectCount: 0,
    startReputation: reputation,
    startCash: cash,
    branchReports: [],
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
  warmingTrayLevel: 1 | 2 | 3 = 1,
): number {
  const tierBase =
    WARMING_TRAY_TIERS.find((t) => t.level === warmingTrayLevel)?.capacity ??
    ECONOMY_CONFIG.baseWarmingTrayCapacity;
  const upgradeExtra = upgrades.includes('warming_tray') ? 2 : 0;
  const cabinetExtra = furniture ? computeShopEffects(furniture).extraWarmingTrayCapacity : 0;
  return tierBase + upgradeExtra + cabinetExtra;
}

export function getDrinkFridgeCapacity(furniture?: PlacedFurnitureItem[]): number {
  const extra = furniture ? computeShopEffects(furniture).extraDrinkCapacity : 0;
  return ECONOMY_CONFIG.baseDrinkFridgeCapacity + extra;
}

function getPatienceTier(ratio: number): PatienceTier {
  if (ratio >= 0.55) return 'green';
  if (ratio >= 0.25) return 'yellow';
  return 'red';
}

function computeServeRewards(params: {
  state: GameStoreState;
  customer: CustomerEntity;
  draft: MenuItemId[];
  usedDrink: DrinkId | null;
  currentReputation: number;
}) {
  const { state, customer, draft, usedDrink, currentReputation } = params;
  const usesPork = draft.includes('suon');
  const branchDef = BRANCHES[state.activeBranchId];
  const platePrice =
    Math.round((calculateOrderPrice(draft) * branchDef.priceMultiplier) / 1000) * 1000;

  const hasWantedDrink = Boolean(
    customer.orderedDrink && usedDrink && usedDrink === customer.orderedDrink,
  );
  const missingWantedDrink = Boolean(
    customer.orderedDrink && (!usedDrink || usedDrink !== customer.orderedDrink),
  );
  const drinkPrice = hasWantedDrink && usedDrink ? DRINK_CATALOG[usedDrink].price : 0;
  const orderPrice = platePrice + drinkPrice;

  const patienceRatio = customer.patience / customer.maxPatience;
  const table = state.tables.find((t) => t.id === customer.tableId);
  const effects = state.shopEffects;
  const mkt = state.marketingEffects;

  const speedTipRate =
    (patienceRatio >= 0.55 ? 0.15 : patienceRatio >= 0.25 ? 0.1 : 0.05) +
    effects.altarTipRateBonus;
  let tipRaw = orderPrice * speedTipRate;
  if (usesPork) tipRaw *= ECONOMY_CONFIG.goldenTipMultiplier;
  if (hasWantedDrink) tipRaw *= 1.2;
  if (missingWantedDrink) tipRaw *= 0.75;
  if (state.upgrades.includes('honey_marinade')) tipRaw *= 1.15;
  if (effects.ambianceTipBonus > 0) tipRaw *= 1 + effects.ambianceTipBonus;
  if (branchDef.highAmbianceTipBonus && state.ambiancePoints >= 50) {
    tipRaw *= 1 + branchDef.highAmbianceTipBonus;
  }
  if (mkt.tipMultiplierBonus > 0) tipRaw *= 1 + mkt.tipMultiplierBonus;
  if (table?.variant === 'table_vintage') tipRaw *= 1.15;

  const tip = Math.max(
    missingWantedDrink ? 1_000 : usesPork ? 3_000 : 1_000,
    Math.round(tipRaw / 1000) * 1000,
  );

  const repBaseGain =
    customer.group === 'reviewer'
      ? 0.4
      : patienceRatio >= 0.55
        ? 0.14
        : patienceRatio >= 0.25
          ? 0.09
          : 0.05;
  let repGain = state.upgrades.includes('golden_cabinet') ? repBaseGain * 1.25 : repBaseGain;
  if (mkt.reputationGainBonus > 0 && customer.group !== 'reviewer') {
    repGain *= 1 + mkt.reputationGainBonus;
  }
  const nextRep = Math.min(
    ECONOMY_CONFIG.maxReputation,
    Number((currentReputation + repGain).toFixed(2)),
  );

  return {
    orderPrice,
    platePrice,
    drinkPrice,
    tip,
    nextRep,
    usesPork,
    hasWantedDrink,
    missingWantedDrink,
    table,
  };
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
  if (list.length > 26) list.shift();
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

function recomputeSpecialCombo(
  shopEffects: ShopEffectsSummary,
  expansionLevel: ExpansionLevel,
  marketingEffects: MarketingEffectsSummary,
  reputation: number,
  branchId: BranchId = STARTER_BRANCH_ID,
): number {
  const tier = getExpansionTier(expansionLevel);
  const branch = BRANCHES[branchId];
  return calculateSpecialComboChance({
    ambianceFullToppingBonus: shopEffects.ambianceFullToppingBonus,
    expansionSpecialBonus: tier.specialComboBonus + branch.specialComboBonus,
    marketingSpecialBonus: marketingEffects.specialComboBonus,
    reputation,
  });
}

function snapshotActiveBranch(
  state: GameStoreState,
  overrides: Partial<BranchRuntimeData> = {},
): Record<BranchId, BranchRuntimeData> {
  const current = state.branches[state.activeBranchId];
  return {
    ...state.branches,
    [state.activeBranchId]: {
      ...current,
      branchId: state.activeBranchId,
      unlocked: true,
      expansionLevel: state.expansionLevel,
      gridWidth: state.gridWidth,
      gridHeight: state.gridHeight,
      grillLevel: state.grillLevel,
      warmingTrayLevel: state.warmingTrayLevel,
      hasDoubleToppingCabinet: state.hasDoubleToppingCabinet,
      hasGenerator: state.hasGenerator,
      furniture: state.furniture,
      staff: state.staff,
      ambiancePoints: state.ambiancePoints,
      ...overrides,
    },
  };
}

function getTakeoutSpot(
  furniture: PlacedFurnitureItem[],
  pathGrid: PathGrid,
  gridWidth: number,
  gridHeight: number,
  slotIndex: number,
): { spotX: number; spotY: number; spotTile: GridPoint } {
  const takeout = furniture.find((f) => f.type === 'takeout_counter');
  if (takeout) {
    const { width, height } = getRotatedDimensions(
      takeout.type,
      takeout.rotation,
    );
    const candidates: GridPoint[] = [];
    // Collect all walkable 4-adjacent cells around the takeout counter
    for (let dx = 0; dx < width; dx++) {
      candidates.push({ x: takeout.x + dx, y: takeout.y - 1 });
      candidates.push({ x: takeout.x + dx, y: takeout.y + height });
    }
    for (let dy = 0; dy < height; dy++) {
      candidates.push({ x: takeout.x - 1, y: takeout.y + dy });
      candidates.push({ x: takeout.x + width, y: takeout.y + dy });
    }
    const walkable = candidates.filter(
      (c) =>
        c.x >= 0 &&
        c.x < gridWidth &&
        c.y >= 1 &&
        c.y < gridHeight &&
        pathGrid.walkable[c.y]?.[c.x],
    );
    if (walkable.length > 0) {
      const picked = walkable[slotIndex % walkable.length];
      return {
        spotX: picked.x + 0.5,
        spotY: picked.y + 0.5,
        spotTile: picked,
      };
    }
  }
  // Cấp 1-2: Shipper waits politely at front right edge near door without blocking entrance
  const door = furniture.find((f) => f.type === 'door');
  const doorW = door ? getRotatedDimensions('door', door.rotation).width : 2;
  const baseX = door ? Math.min(gridWidth - 2, door.x + doorW) : gridWidth - 2;
  const baseY = gridHeight - 1;
  const tx = Math.min(gridWidth - 1, baseX + (slotIndex % 2));
  return {
    spotX: tx + 0.5,
    spotY: baseY + 0.25,
    spotTile: { x: tx, y: baseY },
  };
}

function getRequiredPlateIngredients(draft: MenuItemId[]): IngredientId[] {
  const list: IngredientId[] = [];
  if (draft.includes('com')) list.push('com');
  if (draft.includes('bi')) list.push('bi');
  if (draft.includes('cha')) list.push('cha');
  if (draft.includes('opla')) list.push('opla');
  if (
    draft.includes('mohanh') ||
    draft.includes('dochua') ||
    draft.includes('canh')
  ) {
    list.push('canh_rau');
  }
  return list;
}

function buildShopMascots(
  fixtures: GridFixture[],
  pathGrid: PathGrid,
  ownerCatSkinId = 'orange-tabby',
) {
  const counter = fixtures.find((f) => f.type === 'counter');
  const door = fixtures.find((f) => f.type === 'door');
  const counterPos: GridPoint = counter
    ? { x: counter.x, y: counter.y }
    : { x: 1, y: 1 };
  const doorPos: GridPoint = door
    ? { x: door.x, y: door.y }
    : { x: Math.floor(pathGrid.width / 2), y: pathGrid.height - 1 };

  return {
    ownerCat: createInitialOwnerCat({ counterPos, pathGrid, skinId: ownerCatSkinId }),
    fatDog: createInitialFatDog({ doorPos, pathGrid }),
  };
}

function directOwnerCat(
  state: GameStoreState,
  task: OwnerCatTask,
  targetPos: GridPoint,
  opts?: {
    carryingItems?: MenuItemId[] | null;
    carryingDrink?: DrinkId | null;
    pendingCleanTableId?: string | null;
    waitTimer?: number;
    happyTimer?: number;
  },
): OwnerCatEntity {
  const path = buildStaffWaypoints(
    state.pathGrid,
    { x: state.ownerCat.x, y: state.ownerCat.y },
    targetPos,
  );
  return {
    ...state.ownerCat,
    task,
    targetX: targetPos.x,
    targetY: targetPos.y,
    path,
    pathIndex: 0,
    waitTimer: opts?.waitTimer ?? 0.65,
    actionAnimTimer: 0.85,
    happyTimer: opts?.happyTimer ?? state.ownerCat.happyTimer,
    carryingItems: opts?.carryingItems ?? null,
    carryingDrink: opts?.carryingDrink ?? null,
    pendingCleanTableId: opts?.pendingCleanTableId ?? null,
  };
}

const initialBranches = createInitialBranchesMap();
const initialFurniture = initialBranches[STARTER_BRANCH_ID].furniture;
const initialDerived = deriveShopLayout(
  INITIAL_SHOP_LAYOUT.gridWidth,
  INITIAL_SHOP_LAYOUT.gridHeight,
  initialFurniture,
  1,
  1,
);
const initialMascots = buildShopMascots(
  initialDerived.fixtures,
  initialDerived.pathGrid,
);
const initialMarketing = computeMarketingEffects([], []);

export const useGameStore = create<GameStoreState>((set, get) => ({
  phase: 'TITLE_MENU',
  speed: 1,
  muted: false,

  shopName: 'Cơm Tấm Sài Gòn',
  cloudUser: null,
  isGuestMode: true,
  cloudSyncStatus: 'idle',
  activeBranchId: STARTER_BRANCH_ID,
  branches: initialBranches,

  expansionLevel: 1,
  shopTier: 0,
  gridWidth: INITIAL_SHOP_LAYOUT.gridWidth,
  gridHeight: INITIAL_SHOP_LAYOUT.gridHeight,
  grillLevel: 1,
  warmingTrayLevel: 1,
  hasDoubleToppingCabinet: false,
  hasGenerator: false,
  buildMode: true,
  buildRotation: 0,
  placingFurnitureId: null,
  selectedFurnitureId: null,
  movingFurnitureId: null,
  buildCursorCell: null,
  mobileTab: 'grill',
  hasCompletedTutorial: false,
  tutorialActive: false,
  tutorialStep: 1,
  tutorialFlags: {
    collectedGolden: false,
    assembledPlate: false,
    servedCustomer: false,
    cleanedDirtyTable: false,
  },
  furniture: initialFurniture,
  ...initialDerived,

  activeCampaigns: [],
  brandUpgrades: [],
  marketingEffects: initialMarketing,
  specialComboChance: recomputeSpecialCombo(
    initialDerived.shopEffects,
    1,
    initialMarketing,
    ECONOMY_CONFIG.startingReputation,
    STARTER_BRANCH_ID,
  ),

  inventory: getStarterInventory(),
  drinkInventory: getStarterDrinkInventory(),
  marketPrices: generateMorningMarketPrices(1.0),

  staff: [],
  ownerCat: initialMascots.ownerCat,
  ownerCatSkinId: 'orange-tabby',
  unlockedCatSkins: [...FREE_CAT_SKIN_IDS],
  ownerOutfit: createEmptyEquippedOutfit(),
  unlockedOutfits: [...FREE_CAT_OUTFIT_IDS],
  fatDog: initialMascots.fatDog,
  readyPlates: [],
  dailyEvent: DAILY_EVENTS_CATALOG.sunny,
  isPowerOutageActive: false,
  nextDayReviewerBoost: 0,
  reviewersSpawnedInCycle: 0,
  reviewerSpawnTimer: 26,
  shipperSpawnTimer: 11,

  day: 1,
  cash: ECONOMY_CONFIG.startingCash,
  reputation: ECONOMY_CONFIG.startingReputation,
  upgrades: [],
  dayStats: createInitialDayStats(
    ECONOMY_CONFIG.startingCash,
    ECONOMY_CONFIG.startingReputation,
    1,
  ),
  ownerLevel: 1,
  ownerXp: 0,
  pendingLevelUpRewards: [],
  giftInventory: {},
  dailyQuests: rollDailyQuests(1, 1),
  burntPorkToday: 0,
  careerStats: createInitialCareerStats(),
  unlockedAchievements: [],
  claimedAchievements: [],
  dailyLogin: createInitialDailyLoginState(),
  achievementToasts: [],

  gameMinutes: ECONOMY_CONFIG.prepStartMinute,
  displayMinute: ECONOMY_CONFIG.prepStartMinute,
  peakLabel: null,

  warmingTrayCount: 1,
  selectedCustomerId: null,
  lockedOrderId: null,
  plateDraft: ['com'],
  drinkDraft: null,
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
    const freshBranches = createInitialBranchesMap();
    const freshFurniture = freshBranches[STARTER_BRANCH_ID].furniture;
    const derived = deriveShopLayout(
      INITIAL_SHOP_LAYOUT.gridWidth,
      INITIAL_SHOP_LAYOUT.gridHeight,
      freshFurniture,
      1,
      1,
    );
    const marketing = computeMarketingEffects([], []);
    const tutorialAlreadyDone = readStoredTutorialFlag();

    set({
      phase: 'MORNING_PREP',
      speed: 1,
      activeBranchId: STARTER_BRANCH_ID,
      branches: freshBranches,
      expansionLevel: 1,
      shopTier: 0,
      gridWidth: INITIAL_SHOP_LAYOUT.gridWidth,
      gridHeight: INITIAL_SHOP_LAYOUT.gridHeight,
      grillLevel: 1,
      warmingTrayLevel: 1,
      hasDoubleToppingCabinet: false,
      hasGenerator: false,
      buildMode: true,
      buildRotation: 0,
      placingFurnitureId: null,
      selectedFurnitureId: null,
      movingFurnitureId: null,
      buildCursorCell: null,
      mobileTab: 'grill',
      hasCompletedTutorial: tutorialAlreadyDone,
      tutorialActive: !tutorialAlreadyDone,
      tutorialStep: 1,
      tutorialFlags: {
        collectedGolden: false,
        assembledPlate: false,
        servedCustomer: false,
        cleanedDirtyTable: false,
      },
      furniture: freshFurniture,
      ...derived,
      activeCampaigns: [],
      brandUpgrades: [],
      marketingEffects: marketing,
      specialComboChance: recomputeSpecialCombo(
        derived.shopEffects,
        1,
        marketing,
        ECONOMY_CONFIG.startingReputation,
        STARTER_BRANCH_ID,
      ),
      inventory: getStarterInventory(),
      drinkInventory: getStarterDrinkInventory(),
      marketPrices: generateMorningMarketPrices(1.0),
      staff: [],
      ownerCatSkinId: 'orange-tabby',
      unlockedCatSkins: [...FREE_CAT_SKIN_IDS],
      ownerOutfit: createEmptyEquippedOutfit(),
      unlockedOutfits: [...FREE_CAT_OUTFIT_IDS],
      ...buildShopMascots(derived.fixtures, derived.pathGrid, 'orange-tabby'),
      readyPlates: [],
      dailyEvent: DAILY_EVENTS_CATALOG.sunny,
      isPowerOutageActive: false,
      nextDayReviewerBoost: 0,
      reviewersSpawnedInCycle: 0,
      reviewerSpawnTimer: 28,
      shipperSpawnTimer: 12,
      day: 1,
      cash: ECONOMY_CONFIG.startingCash,
      reputation: ECONOMY_CONFIG.startingReputation,
      upgrades: [],
      dayStats: createInitialDayStats(
        ECONOMY_CONFIG.startingCash,
        ECONOMY_CONFIG.startingReputation,
        1,
        STARTER_BRANCH_ID,
      ),
      ownerLevel: 1,
      ownerXp: 0,
      pendingLevelUpRewards: [],
      giftInventory: {},
      dailyQuests: rollDailyQuests(1, 1),
      burntPorkToday: 0,
      careerStats: createInitialCareerStats(),
      unlockedAchievements: [],
      claimedAchievements: [],
      dailyLogin: createInitialDailyLoginState(),
      achievementToasts: [],
      gameMinutes: ECONOMY_CONFIG.prepStartMinute,
      displayMinute: ECONOMY_CONFIG.prepStartMinute,
      peakLabel: null,
      warmingTrayCount: 1,
      selectedCustomerId: null,
      lockedOrderId: null,
      plateDraft: ['com'],
      drinkDraft: null,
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
          'Chuẩn bị buổi sáng (05:30)! Bố trí quán, đi chợ, thuê nhân viên hoặc mở cửa lúc 06:30.',
      },
    });
  },

  restartGame: () => {
    get().startGame();
  },

  loadFromSave: (saveData) => {
    const reconstructedBranches = createInitialBranchesMap();
    for (const bId of BRANCH_LIST.map((b) => b.id)) {
      const savedBranch = saveData.branches[bId];
      if (!savedBranch) continue;
      reconstructedBranches[bId] = {
        ...savedBranch,
        branchId: bId,
        furniture: savedBranch.furniture.map((f) => ({ ...f })),
        staff: savedBranch.staff.map((s) => ({
          ...s,
          fsmState: 'IDLE',
          cleaningTableId: null,
          carryingOrderId: null,
          carryingItems: null,
          path: [],
          pathIndex: 0,
        })),
      };
    }

    const activeBranchId = saveData.activeBranchId;
    const targetData = reconstructedBranches[activeBranchId];
    const derived = deriveShopLayout(
      targetData.gridWidth,
      targetData.gridHeight,
      targetData.furniture,
      targetData.expansionLevel,
      targetData.grillLevel,
    );

    const counter = derived.fixtures.find((f) => f.type === 'counter');
    const firstGrill = derived.grills[0];
    const positionedStaff = getStaffHomePositions({
      staff: targetData.staff,
      counterPos: counter ? { x: counter.x, y: counter.y } : { x: 1, y: 1 },
      grillPos: firstGrill ? { x: firstGrill.x, y: firstGrill.y } : { x: 6, y: 1 },
      pathGrid: derived.pathGrid,
    });
    reconstructedBranches[activeBranchId] = {
      ...targetData,
      staff: positionedStaff,
      ambiancePoints: derived.ambiancePoints,
    };

    const marketing = computeMarketingEffects(
      saveData.activeCampaigns,
      saveData.brandUpgrades,
    );
    if (saveData.nextDayReviewerBoost > 0) {
      marketing.customerBonus += saveData.nextDayReviewerBoost;
    }

    const nextSpecialCombo = recomputeSpecialCombo(
      derived.shopEffects,
      targetData.expansionLevel,
      marketing,
      saveData.stars,
      activeBranchId,
    );
    const maxCap = getWarmingTrayCapacity(
      saveData.upgrades,
      targetData.furniture,
      targetData.warmingTrayLevel,
    );
    const dailyEvent =
      DAILY_EVENTS_CATALOG[saveData.dailyEventId] ?? DAILY_EVENTS_CATALOG.sunny;
    const restoredPhase: GamePhase =
      saveData.savedPhase === 'DAY_SUMMARY' ? 'DAY_SUMMARY' : 'MORNING_PREP';
    const restoredDayStats: DayStats =
      restoredPhase === 'DAY_SUMMARY' && saveData.lastDayStats
        ? {
            ...saveData.lastDayStats,
            branchReports: [...(saveData.lastDayStats.branchReports ?? [])],
          }
        : createInitialDayStats(
            saveData.money,
            saveData.stars,
            targetData.expansionLevel,
            activeBranchId,
          );

    soundEngine.playUpgradeOrSummary();
    set({
      phase: restoredPhase,
      speed: 1,
      activeBranchId,
      branches: reconstructedBranches,
      expansionLevel: targetData.expansionLevel,
      shopTier: (targetData.expansionLevel - 1) as 0 | 1 | 2 | 3,
      gridWidth: targetData.gridWidth,
      gridHeight: targetData.gridHeight,
      grillLevel: targetData.grillLevel,
      warmingTrayLevel: targetData.warmingTrayLevel,
      hasDoubleToppingCabinet: targetData.hasDoubleToppingCabinet,
      hasGenerator: targetData.hasGenerator,
      buildMode: restoredPhase === 'MORNING_PREP',
      buildRotation: 0,
      placingFurnitureId: null,
      selectedFurnitureId: null,
      movingFurnitureId: null,
      buildCursorCell: null,
      mobileTab: 'grill',
      hasCompletedTutorial: Boolean(saveData.hasCompletedTutorial),
      tutorialActive: false,
      tutorialStep: 1,
      tutorialFlags: {
        collectedGolden: false,
        assembledPlate: false,
        servedCustomer: false,
        cleanedDirtyTable: false,
      },
      furniture: targetData.furniture.map((f) => ({ ...f })),
      ...derived,
      activeCampaigns: saveData.activeCampaigns.map((c) => ({ ...c })),
      brandUpgrades: [...saveData.brandUpgrades],
      marketingEffects: marketing,
      specialComboChance: nextSpecialCombo,
      inventory: { ...saveData.inventory },
      drinkInventory: { ...(saveData.drinkInventory ?? getStarterDrinkInventory()) },
      marketPrices: { ...saveData.marketPrices },
      staff: positionedStaff,
      ownerCatSkinId: saveData.ownerCatSkinId ?? 'orange-tabby',
      unlockedCatSkins: saveData.unlockedCatSkins
        ? Array.from(new Set([...FREE_CAT_SKIN_IDS, ...saveData.unlockedCatSkins]))
        : [...FREE_CAT_SKIN_IDS],
      unlockedOutfits: saveData.unlockedOutfits
        ? Array.from(new Set([...FREE_CAT_OUTFIT_IDS, ...saveData.unlockedOutfits]))
        : [...FREE_CAT_OUTFIT_IDS],
      ownerOutfit: sanitizeEquippedOutfit(saveData.ownerOutfit),
      ...buildShopMascots(
        derived.fixtures,
        derived.pathGrid,
        saveData.ownerCatSkinId ?? 'orange-tabby',
      ),
      readyPlates: [],
      dailyEvent,
      isPowerOutageActive: false,
      nextDayReviewerBoost: saveData.nextDayReviewerBoost,
      reviewersSpawnedInCycle: saveData.reviewersSpawnedInCycle,
      reviewerSpawnTimer: 24,
      shipperSpawnTimer: 12,
      day: saveData.day,
      shopName: saveData.shopName ?? get().shopName,
      cash: saveData.money,
      reputation: saveData.stars,
      upgrades: [...saveData.upgrades],
      dayStats: restoredDayStats,
      ownerLevel: saveData.ownerLevel ?? 1,
      ownerXp: saveData.ownerXp ?? 0,
      pendingLevelUpRewards: [],
      giftInventory: { ...(saveData.giftInventory ?? {}) },
      dailyQuests:
        saveData.dailyQuests && saveData.dailyQuests.length > 0
          ? saveData.dailyQuests.map((q) => ({ ...q }))
          : rollDailyQuests(saveData.day, saveData.ownerLevel ?? 1),
      burntPorkToday: 0,
      careerStats: saveData.careerStats
        ? { ...saveData.careerStats }
        : createInitialCareerStats(),
      unlockedAchievements: [...(saveData.unlockedAchievements ?? [])],
      claimedAchievements: [...(saveData.claimedAchievements ?? [])],
      dailyLogin: saveData.dailyLogin
        ? {
            ...saveData.dailyLogin,
            claimedMilestones: [...saveData.dailyLogin.claimedMilestones],
          }
        : createInitialDailyLoginState(),
      achievementToasts: [],
      gameMinutes:
        restoredPhase === 'DAY_SUMMARY'
          ? ECONOMY_CONFIG.dayEndMinute
          : ECONOMY_CONFIG.prepStartMinute,
      displayMinute:
        restoredPhase === 'DAY_SUMMARY'
          ? ECONOMY_CONFIG.dayEndMinute
          : ECONOMY_CONFIG.prepStartMinute,
      peakLabel: null,
      warmingTrayCount: Math.min(maxCap, 1),
      selectedCustomerId: null,
      lockedOrderId: null,
      plateDraft: ['com'],
      drinkDraft: null,
      customers: [],
      floatingTexts: [],
      particles: [],
      spawnTimer: 1.5,
      cameraShake: 0,
      hitstopTimer: 0,
      feedback: {
        id: nextFeedbackId++,
        tone: 'success',
        message: `Đã nạp tiến độ Ngày ${saveData.day} (${BRANCHES[activeBranchId].name})!`,
      },
    });
    saveGameToStorage(get());
  },

  resetAllSaveData: () => {
    clearGameStorage();
    get().startGame();
    set({
      hasCompletedTutorial: false,
      tutorialActive: true,
      tutorialStep: 1,
      feedback: {
        id: nextFeedbackId++,
        tone: 'info',
        message: 'Đã xóa toàn bộ dữ liệu cũ và khởi nghiệp lại từ Ngày 1!',
      },
    });
  },

  setMobileTab: (tab) => {
    set({ mobileTab: tab });
  },

  setBuildCursorCell: (cell) => {
    const prev = get().buildCursorCell;
    if (
      prev === cell ||
      (prev && cell && prev.gx === cell.gx && prev.gy === cell.gy)
    ) {
      return;
    }
    set({ buildCursorCell: cell });
  },

  placeBuildCursorFurniture: () => {
    const state = get();
    if (state.phase !== 'MORNING_PREP' || !state.buildMode) return false;
    const cell = state.buildCursorCell;
    if (!cell) return false;
    return get().placeOrMoveFurnitureAt(cell.gx, cell.gy);
  },

  startTutorial: () => {
    const state = get();
    if (state.phase === 'TITLE_MENU') return;
    const initialStep: 1 | 2 | 6 =
      state.phase === 'MORNING_PREP'
        ? 1
        : state.phase === 'DAY_SUMMARY'
          ? 6
          : 2;
    soundEngine.playPop(540);
    set({
      phase: state.phase === 'PAUSED' ? 'PLAYING' : state.phase,
      tutorialActive: true,
      tutorialStep: initialStep,
      mobileTab: initialStep === 2 ? 'grill' : state.mobileTab,
      tutorialFlags: {
        collectedGolden: false,
        assembledPlate: false,
        servedCustomer: false,
        cleanedDirtyTable: false,
      },
    });
  },

  nextTutorialStep: () => {
    const state = get();
    if (!state.tutorialActive) return;
    soundEngine.playPop(560);
    if (state.tutorialStep >= 6) {
      get().completeTutorial();
      return;
    }
    const nextStep = (state.tutorialStep + 1) as 2 | 3 | 4 | 5 | 6;
    set({
      tutorialStep: nextStep,
      mobileTab:
        nextStep === 2 ? 'grill' : nextStep === 3 || nextStep === 4 ? 'prep' : state.mobileTab,
    });
  },

  skipTutorial: () => {
    get().completeTutorial();
  },

  completeTutorial: () => {
    soundEngine.playUpgradeOrSummary();
    set({
      tutorialActive: false,
      hasCompletedTutorial: true,
      tutorialStep: 6,
      feedback: {
        id: nextFeedbackId++,
        tone: 'success',
        message: 'Đã hoàn thành hướng dẫn tân thủ! Chúc quán làm ăn phát tài!',
      },
    });
    saveGameToStorage(get());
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

  // --- Phase 2: Build Mode ---

  toggleBuildMode: () => {
    const state = get();
    if (state.phase !== 'MORNING_PREP') return;
    const nextBuild = !state.buildMode;
    soundEngine.playPop(nextBuild ? 560 : 400);
    set({
      buildMode: nextBuild,
      placingFurnitureId: null,
      movingFurnitureId: null,
      buildCursorCell: null,
      selectedFurnitureId: nextBuild ? state.selectedFurnitureId : null,
    });
    if (!nextBuild) {
      saveGameToStorage(get());
    }
  },

  setPlacingFurniture: (furnitureId) => {
    const state = get();
    if (state.phase !== 'MORNING_PREP') return;
    soundEngine.playPop(furnitureId ? 540 : 380);
    const nextPlacing =
      state.placingFurnitureId === furnitureId ? null : furnitureId;
    set({
      buildMode: true,
      placingFurnitureId: nextPlacing,
      selectedFurnitureId: null,
      movingFurnitureId: null,
      buildCursorCell: nextPlacing
        ? {
            gx: Math.max(1, Math.floor(state.gridWidth / 2) - 1),
            gy: Math.max(2, Math.floor(state.gridHeight / 2)),
          }
        : null,
      buildRotation: 0,
    });
  },

  selectPlacedFurniture: (instanceId) => {
    const state = get();
    if (state.phase !== 'MORNING_PREP' || !state.buildMode) return;
    if (!instanceId) {
      set({ selectedFurnitureId: null, movingFurnitureId: null, buildCursorCell: null });
      return;
    }
    const item = state.furniture.find((f) => f.id === instanceId);
    if (!item) return;
    soundEngine.playPop(480);
    set({
      selectedFurnitureId: item.id,
      placingFurnitureId: null,
      movingFurnitureId: null,
      buildCursorCell: null,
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
      buildCursorCell: { gx: item.x, gy: item.y },
      buildRotation: item.rotation,
      feedback: {
        id: nextFeedbackId++,
        tone: 'info',
        message: `Đang di chuyển ${item.label}. Nhấn R để xoay, chạm ô xanh để đặt.`,
      },
    });
  },

  cancelBuildAction: () => {
    const state = get();
    if (state.phase !== 'MORNING_PREP') return;
    if (state.placingFurnitureId || state.movingFurnitureId) {
      soundEngine.playPop(360);
      set({ placingFurnitureId: null, movingFurnitureId: null, buildCursorCell: null });
    } else if (state.selectedFurnitureId) {
      soundEngine.playPop(340);
      set({ selectedFurnitureId: null, buildCursorCell: null });
    }
  },

  rotateBuild: () => {
    const state = get();
    if (state.phase !== 'MORNING_PREP' || !state.buildMode) return;

    if (state.placingFurnitureId || state.movingFurnitureId) {
      const nextRot = ((state.buildRotation + 90) % 360) as FurnitureRotation;
      soundEngine.playPop(500);
      set({ buildRotation: nextRot });
      return;
    }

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
      const derived = deriveShopLayout(
        state.gridWidth,
        state.gridHeight,
        nextFurniture,
        state.expansionLevel,
        state.grillLevel,
      );
      soundEngine.playPop(520);
      set({
        furniture: nextFurniture,
        buildRotation: nextRot,
        ...derived,
        branches: snapshotActiveBranch(state, {
          furniture: nextFurniture,
          ambiancePoints: derived.ambiancePoints,
        }),
      });
    }
  },

  placeOrMoveFurnitureAt: (gx, gy) => {
    const state = get();
    if (state.phase !== 'MORNING_PREP' || !state.buildMode) return false;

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
      const derived = deriveShopLayout(
        state.gridWidth,
        state.gridHeight,
        nextFurniture,
        state.expansionLevel,
        state.grillLevel,
      );
      soundEngine.playPop(580);
      spawnParticleBurst(state.particles, gx + 0.5, gy + 0.5, 'star', 5, '#6EE7B7');

      set({
        furniture: nextFurniture,
        movingFurnitureId: null,
        selectedFurnitureId: item.id,
        buildCursorCell: null,
        ...derived,
        branches: snapshotActiveBranch(state, {
          furniture: nextFurniture,
          ambiancePoints: derived.ambiancePoints,
        }),
        feedback: {
          id: nextFeedbackId++,
          tone: 'success',
          message: `Đã dời ${item.label} tới ô (${gx}, ${gy}).`,
        },
      });
      return true;
    }

    if (state.placingFurnitureId) {
      const def = FURNITURE_CATALOG[state.placingFurnitureId];
      const tierInfo = getExpansionTier(state.expansionLevel);

      if (def.isTable && state.tables.length >= tierInfo.maxTables) {
        soundEngine.playError();
        set({
          feedback: {
            id: nextFeedbackId++,
            tone: 'warning',
            message: `Đã đạt giới hạn ${tierInfo.maxTables} bàn ở ${tierInfo.shortName}. Hãy Mở rộng Quán để đặt thêm bàn!`,
          },
        });
        return false;
      }

      const freeQty = state.giftInventory[state.placingFurnitureId] ?? 0;
      const effectiveCost = freeQty > 0 ? 0 : def.cost;

      if (effectiveCost > 0 && state.cash < effectiveCost) {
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
        purchaseCost: effectiveCost,
      };

      const nextFurniture = [...state.furniture, newItem];
      const nextGifts = { ...state.giftInventory };
      if (freeQty > 0) {
        if (freeQty <= 1) delete nextGifts[state.placingFurnitureId];
        else nextGifts[state.placingFurnitureId] = freeQty - 1;
      }
      const nextCash = state.cash - effectiveCost;
      const derived = deriveShopLayout(
        state.gridWidth,
        state.gridHeight,
        nextFurniture,
        state.expansionLevel,
        state.grillLevel,
      );
      const nextSpecialCombo = recomputeSpecialCombo(
        derived.shopEffects,
        state.expansionLevel,
        state.marketingEffects,
        state.reputation,
        state.activeBranchId,
      );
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
        freeQty > 0 ? '🎁 Miễn phí!' : `-${formatVND(effectiveCost)}`,
        gx + w / 2,
        gy + 0.2,
        freeQty > 0 ? '#6EE7B7' : '#FDBA74',
        newLabel,
      );

      const prog = applyProgressionPatch(
        {
          ownerLevel: state.ownerLevel,
          ownerXp: state.ownerXp,
          cash: nextCash,
          inventory: state.inventory,
          giftInventory: nextGifts,
          dailyQuests: state.dailyQuests,
          burntPorkToday: state.burntPorkToday,
          careerStats: state.careerStats,
          unlockedAchievements: state.unlockedAchievements,
          achievementToasts: state.achievementToasts,
          pendingLevelUpRewards: state.pendingLevelUpRewards,
        },
        { currentAmbiance: derived.ambiancePoints, currentCash: nextCash },
      );

      const remainingFree = prog.giftInventory[state.placingFurnitureId] ?? 0;
      const canContinueSame = remainingFree > 0 || prog.cash >= def.cost;

      set({
        cash: prog.cash,
        inventory: prog.inventory,
        giftInventory: prog.giftInventory,
        ownerLevel: prog.ownerLevel,
        ownerXp: prog.ownerXp,
        dailyQuests: prog.dailyQuests,
        careerStats: prog.careerStats,
        unlockedAchievements: prog.unlockedAchievements,
        achievementToasts: prog.achievementToasts,
        pendingLevelUpRewards: prog.pendingLevelUpRewards,
        furniture: nextFurniture,
        placingFurnitureId: canContinueSame ? state.placingFurnitureId : null,
        selectedFurnitureId: canContinueSame ? null : newItem.id,
        buildCursorCell: canContinueSame ? state.buildCursorCell : null,
        ...derived,
        branches: snapshotActiveBranch(state, {
          furniture: nextFurniture,
          ambiancePoints: derived.ambiancePoints,
        }),
        specialComboChance: nextSpecialCombo,
        feedback: {
          id: nextFeedbackId++,
          tone: 'success',
          message:
            freeQty > 0
              ? `Đã lắp quà tặng ${newLabel} (0đ)! ${def.effectSummary}`
              : `Đã lắp ${newLabel} (-${formatVND(effectiveCost)}). ${def.effectSummary}`,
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
    if (
      !item ||
      item.locked ||
      item.type === 'door' ||
      item.type === 'takeout_counter'
    ) {
      soundEngine.playError();
      return;
    }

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
    const derived = deriveShopLayout(
      state.gridWidth,
      state.gridHeight,
      nextFurniture,
      state.expansionLevel,
      state.grillLevel,
    );
    const maxCap = getWarmingTrayCapacity(
      state.upgrades,
      nextFurniture,
      state.warmingTrayLevel,
    );
    const nextSpecialCombo = recomputeSpecialCombo(
      derived.shopEffects,
      state.expansionLevel,
      state.marketingEffects,
      state.reputation,
      state.activeBranchId,
    );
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
      branches: snapshotActiveBranch(state, {
        furniture: nextFurniture,
        ambiancePoints: derived.ambiancePoints,
      }),
      specialComboChance: nextSpecialCombo,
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
    const nextTier = SHOP_EXPANSION_TIERS.find(
      (t) => t.level === state.expansionLevel + 1,
    );
    if (!nextTier) return;

    const requiredOwnerLv = EXPANSION_LEVEL_REQUIREMENTS[nextTier.level];
    if (state.ownerLevel < requiredOwnerLv) {
      soundEngine.playError();
      set({
        feedback: {
          id: nextFeedbackId++,
          tone: 'warning',
          message: `Cần đạt Chủ Quán Level ${requiredOwnerLv} để mở khóa ${nextTier.name}!`,
        },
      });
      return;
    }

    if (state.cash < nextTier.upgradeCost) {
      soundEngine.playError();
      set({
        feedback: {
          id: nextFeedbackId++,
          tone: 'error',
          message: `Chưa đủ vốn nâng cấp lên ${nextTier.name} (cần ${formatVND(nextTier.upgradeCost)}).`,
        },
      });
      return;
    }

    const doorCenterX = Math.floor((nextTier.gridWidth - 2) / 2);
    let nextFurniture: PlacedFurnitureItem[] = state.furniture.map((item) =>
      item.type === 'door'
        ? { ...item, x: doorCenterX, y: nextTier.gridHeight - 1 }
        : item,
    );

    // At Level 3+, spawn dedicated Quầy Mang Đi (Takeout Counter) near entrance if not yet placed
    if (
      nextTier.hasTakeoutCounter &&
      !nextFurniture.some((f) => f.type === 'takeout_counter')
    ) {
      const takeoutX = Math.min(nextTier.gridWidth - 3, doorCenterX + 3);
      const takeoutY = nextTier.gridHeight - 2;
      nextFurniture = [
        ...nextFurniture,
        {
          id: 'takeout-counter-main',
          type: 'takeout_counter',
          label: 'Quầy Mang Đi (Shipper)',
          x: takeoutX,
          y: takeoutY,
          rotation: 0,
          purchaseCost: 0,
        },
      ];
    }

    const derived = deriveShopLayout(
      nextTier.gridWidth,
      nextTier.gridHeight,
      nextFurniture,
      nextTier.level,
      state.grillLevel,
    );
    const nextSpecialCombo = recomputeSpecialCombo(
      derived.shopEffects,
      nextTier.level,
      state.marketingEffects,
      state.reputation,
      state.activeBranchId,
    );

    soundEngine.playUpgradeOrSummary();
    spawnParticleBurst(
      state.particles,
      nextTier.gridWidth / 2,
      nextTier.gridHeight / 2,
      'star',
      20,
      '#FCD34D',
    );

    set({
      expansionLevel: nextTier.level,
      shopTier: (nextTier.level - 1) as 0 | 1 | 2 | 3,
      gridWidth: nextTier.gridWidth,
      gridHeight: nextTier.gridHeight,
      cash: state.cash - nextTier.upgradeCost,
      furniture: nextFurniture,
      ...derived,
      ...buildShopMascots(derived.fixtures, derived.pathGrid, state.ownerCatSkinId),
      branches: snapshotActiveBranch(state, {
        expansionLevel: nextTier.level,
        gridWidth: nextTier.gridWidth,
        gridHeight: nextTier.gridHeight,
        furniture: nextFurniture,
        ambiancePoints: derived.ambiancePoints,
      }),
      specialComboChance: nextSpecialCombo,
      dayStats: {
        ...state.dayStats,
        rentCost: computeBranchDailyRent(state.activeBranchId, nextTier.level),
      },
      feedback: {
        id: nextFeedbackId++,
        tone: 'success',
        message: `Đã nâng cấp lên ${nextTier.name}!${nextTier.hasTakeoutCounter ? ' Đã tách riêng Quầy Shipper!' : ''}`,
      },
    });
  },

  // --- Phase 3: Kitchen Expansions, Marketing, Market, Staff ---

  upgradeGrillCapacity: () => {
    const state = get();
    if (state.phase !== 'MORNING_PREP') return;
    const nextTier = GRILL_CAPACITY_TIERS.find(
      (t) => t.level === state.grillLevel + 1,
    );
    if (!nextTier) return;
    if (state.cash < nextTier.cost) {
      soundEngine.playError();
      set({
        feedback: {
          id: nextFeedbackId++,
          tone: 'error',
          message: `Chưa đủ vốn nâng cấp ${nextTier.name} (${formatVND(nextTier.cost)}).`,
        },
      });
      return;
    }

    const derived = deriveShopLayout(
      state.gridWidth,
      state.gridHeight,
      state.furniture,
      state.expansionLevel,
      nextTier.level,
    );
    soundEngine.playUpgradeOrSummary();
    set({
      grillLevel: nextTier.level,
      cash: state.cash - nextTier.cost,
      ...derived,
      branches: snapshotActiveBranch(state, { grillLevel: nextTier.level }),
      feedback: {
        id: nextFeedbackId++,
        tone: 'success',
        message: `Đã nâng cấp ${nextTier.name}! Tổng công suất: ${derived.grills.length} vỉ.`,
      },
    });
  },

  upgradeWarmingTrayCapacity: () => {
    const state = get();
    if (state.phase !== 'MORNING_PREP') return;
    const nextTier = WARMING_TRAY_TIERS.find(
      (t) => t.level === state.warmingTrayLevel + 1,
    );
    if (!nextTier) return;
    if (state.cash < nextTier.cost) {
      soundEngine.playError();
      set({
        feedback: {
          id: nextFeedbackId++,
          tone: 'error',
          message: `Chưa đủ vốn nâng cấp ${nextTier.name} (${formatVND(nextTier.cost)}).`,
        },
      });
      return;
    }
    soundEngine.playUpgradeOrSummary();
    set({
      warmingTrayLevel: nextTier.level,
      cash: state.cash - nextTier.cost,
      branches: snapshotActiveBranch(state, { warmingTrayLevel: nextTier.level }),
      feedback: {
        id: nextFeedbackId++,
        tone: 'success',
        message: `Đã nâng cấp ${nextTier.name}!`,
      },
    });
  },

  buyDoubleToppingCabinet: () => {
    const state = get();
    if (state.phase !== 'MORNING_PREP' || state.hasDoubleToppingCabinet) return;
    if (state.cash < DOUBLE_TOPPING_CABINET_UPGRADE.cost) {
      soundEngine.playError();
      set({
        feedback: {
          id: nextFeedbackId++,
          tone: 'error',
          message: `Chưa đủ vốn mua ${DOUBLE_TOPPING_CABINET_UPGRADE.name}.`,
        },
      });
      return;
    }
    soundEngine.playUpgradeOrSummary();
    set({
      hasDoubleToppingCabinet: true,
      cash: state.cash - DOUBLE_TOPPING_CABINET_UPGRADE.cost,
      branches: snapshotActiveBranch(state, { hasDoubleToppingCabinet: true }),
      feedback: {
        id: nextFeedbackId++,
        tone: 'success',
        message: `Đã lắp ${DOUBLE_TOPPING_CABINET_UPGRADE.name} (+30% tốc độ lắp dĩa & mở khóa Lắp nhanh)!`,
      },
    });
  },

  buyBackupGenerator: () => {
    const state = get();
    if (state.phase !== 'MORNING_PREP' || state.hasGenerator) return;
    if (state.cash < BACKUP_GENERATOR_UPGRADE.cost) {
      soundEngine.playError();
      set({
        feedback: {
          id: nextFeedbackId++,
          tone: 'error',
          message: `Chưa đủ vốn mua ${BACKUP_GENERATOR_UPGRADE.name}.`,
        },
      });
      return;
    }
    soundEngine.playUpgradeOrSummary();
    set({
      hasGenerator: true,
      cash: state.cash - BACKUP_GENERATOR_UPGRADE.cost,
      branches: snapshotActiveBranch(state, { hasGenerator: true }),
      feedback: {
        id: nextFeedbackId++,
        tone: 'success',
        message: `Đã trang bị ${BACKUP_GENERATOR_UPGRADE.name}! Miễn nhiễm sự cố Cúp điện luân phiên.`,
      },
    });
  },

  activateCampaign: (campaignId) => {
    const state = get();
    if (state.phase !== 'MORNING_PREP') return;
    const def = MARKETING_CAMPAIGNS.find((c) => c.id === campaignId);
    if (!def) return;

    const alreadyActive = state.activeCampaigns.some(
      (c) => c.id === campaignId && c.remainingDays > 0,
    );
    if (alreadyActive) {
      soundEngine.playPop(340);
      set({
        feedback: {
          id: nextFeedbackId++,
          tone: 'info',
          message: `Chiến dịch "${def.name}" vẫn đang hoạt động.`,
        },
      });
      return;
    }

    if (state.cash < def.cost) {
      soundEngine.playError();
      set({
        feedback: {
          id: nextFeedbackId++,
          tone: 'error',
          message: `Chưa đủ vốn chạy "${def.name}" (${formatVND(def.cost)}).`,
        },
      });
      return;
    }

    const nextCampaigns: ActiveCampaignState[] = [
      ...state.activeCampaigns.filter((c) => c.id !== campaignId),
      { id: campaignId, remainingDays: def.durationDays },
    ];
    const nextMarketing = computeMarketingEffects(
      nextCampaigns,
      state.brandUpgrades,
    );
    const nextRep = Math.min(
      ECONOMY_CONFIG.maxReputation,
      Number((state.reputation + def.reputationInstantBonus).toFixed(2)),
    );
    const nextSpecialCombo = recomputeSpecialCombo(
      state.shopEffects,
      state.expansionLevel,
      nextMarketing,
      nextRep,
      state.activeBranchId,
    );

    soundEngine.playUpgradeOrSummary();
    set({
      cash: state.cash - def.cost,
      reputation: nextRep,
      activeCampaigns: nextCampaigns,
      marketingEffects: nextMarketing,
      specialComboChance: nextSpecialCombo,
      feedback: {
        id: nextFeedbackId++,
        tone: 'success',
        message: `Đã kích hoạt chiến dịch ${def.name} (${def.effectSummary})!`,
      },
    });
  },

  buyBrandUpgrade: (upgradeId) => {
    const state = get();
    if (state.phase !== 'MORNING_PREP') return;
    if (state.brandUpgrades.includes(upgradeId)) return;
    const def = BRAND_UPGRADES.find((b) => b.id === upgradeId);
    if (!def) return;
    if (state.cash < def.cost) {
      soundEngine.playError();
      set({
        feedback: {
          id: nextFeedbackId++,
          tone: 'error',
          message: `Chưa đủ vốn đầu tư "${def.name}" (${formatVND(def.cost)}).`,
        },
      });
      return;
    }

    const nextBrands = [...state.brandUpgrades, upgradeId];
    const nextMarketing = computeMarketingEffects(
      state.activeCampaigns,
      nextBrands,
    );
    const nextSpecialCombo = recomputeSpecialCombo(
      state.shopEffects,
      state.expansionLevel,
      nextMarketing,
      state.reputation,
      state.activeBranchId,
    );

    soundEngine.playUpgradeOrSummary();
    set({
      cash: state.cash - def.cost,
      brandUpgrades: nextBrands,
      marketingEffects: nextMarketing,
      specialComboChance: nextSpecialCombo,
      feedback: {
        id: nextFeedbackId++,
        tone: 'success',
        message: `Đã đầu tư thương hiệu: ${def.name} (${def.effectSummary})!`,
      },
    });
  },

  buyIngredient: (id, quantity) => {
    const state = get();
    if (state.phase !== 'MORNING_PREP' || quantity <= 0) return;
    const unitPrice = state.marketPrices[id].price;
    const totalCost = unitPrice * quantity;
    if (state.cash < totalCost) {
      soundEngine.playError();
      set({
        feedback: {
          id: nextFeedbackId++,
          tone: 'error',
          message: `Không đủ tiền nhập ${quantity} ${MARKET_INGREDIENTS.find((i) => i.id === id)?.name} (${formatVND(totalCost)}).`,
        },
      });
      return;
    }

    soundEngine.playPop(560);
    set({
      cash: state.cash - totalCost,
      inventory: {
        ...state.inventory,
        [id]: state.inventory[id] + quantity,
      },
      dayStats: {
        ...state.dayStats,
        ingredientCost: state.dayStats.ingredientCost + totalCost,
      },
    });
  },

  quickRestockRecommended: () => {
    const state = get();
    if (state.phase !== 'MORNING_PREP') return;

    const targetQty = Math.min(
      60,
      14 + state.tables.length * 4 + (state.expansionLevel - 1) * 6,
    );
    let remainingCash = state.cash;
    let totalSpent = 0;
    const nextInv = { ...state.inventory };

    for (const ing of MARKET_INGREDIENTS) {
      const needed = Math.max(0, targetQty - nextInv[ing.id]);
      if (needed <= 0) continue;
      const unitPrice = state.marketPrices[ing.id].price;
      const affordableQty = Math.min(needed, Math.floor(remainingCash / unitPrice));
      if (affordableQty <= 0) continue;
      const cost = affordableQty * unitPrice;
      nextInv[ing.id] += affordableQty;
      remainingCash -= cost;
      totalSpent += cost;
    }

    if (totalSpent === 0) {
      soundEngine.playPop(360);
      set({
        feedback: {
          id: nextFeedbackId++,
          tone: 'info',
          message: `Kho nguyên liệu đã đạt mức khuyến nghị (~${targetQty} phần/món) hoặc hết vốn nhập thêm.`,
        },
      });
      return;
    }

    soundEngine.playUpgradeOrSummary();
    set({
      cash: remainingCash,
      inventory: nextInv,
      dayStats: {
        ...state.dayStats,
        ingredientCost: state.dayStats.ingredientCost + totalSpent,
      },
      feedback: {
        id: nextFeedbackId++,
        tone: 'success',
        message: `Đã nhập nhanh nguyên liệu theo sức chứa quán (-${formatVND(totalSpent)}).`,
      },
    });
  },

  buyDrink: (id, quantity) => {
    const state = get();
    if (state.phase !== 'MORNING_PREP' || quantity <= 0) return;
    const def = DRINK_CATALOG[id];
    const maxCap = getDrinkFridgeCapacity(state.furniture);
    const currentTotal = DRINK_IDS.reduce(
      (sum, key) => sum + state.drinkInventory[key],
      0,
    );
    const roomLeft = Math.max(0, maxCap - currentTotal);
    if (roomLeft <= 0) {
      soundEngine.playError();
      set({
        feedback: {
          id: nextFeedbackId++,
          tone: 'warning',
          message: `Tủ lạnh nước ngọt đã đầy (${currentTotal}/${maxCap} chai/ly)! Hãy mua thêm Tủ lạnh trong Build Mode để tăng sức chứa.`,
        },
      });
      return;
    }

    const actualQty = Math.min(quantity, roomLeft);
    const totalCost = def.wholesaleCost * actualQty;
    if (state.cash < totalCost) {
      soundEngine.playError();
      set({
        feedback: {
          id: nextFeedbackId++,
          tone: 'error',
          message: `Không đủ tiền nhập ${actualQty} ${def.name} (${formatVND(totalCost)}).`,
        },
      });
      return;
    }

    soundEngine.playDrinkOpen();
    set({
      cash: state.cash - totalCost,
      drinkInventory: {
        ...state.drinkInventory,
        [id]: state.drinkInventory[id] + actualQty,
      },
      dayStats: {
        ...state.dayStats,
        ingredientCost: state.dayStats.ingredientCost + totalCost,
      },
      feedback: {
        id: nextFeedbackId++,
        tone: 'success',
        message: `Đã nhập ${actualQty} ${def.name} vào tủ lạnh (-${formatVND(totalCost)}).`,
      },
    });
  },

  quickRestockDrinks: () => {
    const state = get();
    if (state.phase !== 'MORNING_PREP') return;
    const maxCap = getDrinkFridgeCapacity(state.furniture);
    const perDrinkTarget = Math.max(8, Math.floor(maxCap / DRINK_IDS.length));
    let currentTotal = DRINK_IDS.reduce(
      (sum, key) => sum + state.drinkInventory[key],
      0,
    );
    let remainingCash = state.cash;
    let totalSpent = 0;
    const nextDrinks = { ...state.drinkInventory };

    for (const dId of DRINK_IDS) {
      if (currentTotal >= maxCap) break;
      const def = DRINK_CATALOG[dId];
      const need = Math.min(
        Math.max(0, perDrinkTarget - nextDrinks[dId]),
        maxCap - currentTotal,
      );
      if (need <= 0) continue;
      const canBuy = Math.min(need, Math.floor(remainingCash / def.wholesaleCost));
      if (canBuy <= 0) continue;
      const cost = canBuy * def.wholesaleCost;
      nextDrinks[dId] += canBuy;
      currentTotal += canBuy;
      remainingCash -= cost;
      totalSpent += cost;
    }

    if (totalSpent === 0) {
      soundEngine.playPop(360);
      set({
        feedback: {
          id: nextFeedbackId++,
          tone: 'info',
          message: `Tủ lạnh nước ngọt đã đủ trữ lượng (${currentTotal}/${maxCap}) hoặc hết vốn nhập thêm.`,
        },
      });
      return;
    }

    soundEngine.playDrinkOpen();
    set({
      cash: remainingCash,
      drinkInventory: nextDrinks,
      dayStats: {
        ...state.dayStats,
        ingredientCost: state.dayStats.ingredientCost + totalSpent,
      },
      feedback: {
        id: nextFeedbackId++,
        tone: 'success',
        message: `Đã nhập đầy tủ nước ngọt (${currentTotal}/${maxCap} chai/ly · -${formatVND(totalSpent)}).`,
      },
    });
  },

  hireStaff: (rawRole) => {
    const state = get();
    if (state.phase !== 'MORNING_PREP') return;
    const role = normalizeStaffRole(rawRole);
    const tierInfo = getExpansionTier(state.expansionLevel);
    if (state.staff.length >= tierInfo.maxStaff) {
      soundEngine.playError();
      set({
        feedback: {
          id: nextFeedbackId++,
          tone: 'warning',
          message: `Đã đủ ${tierInfo.maxStaff} nhân viên tối đa ở ${tierInfo.shortName}. Hãy Mở rộng Quán để tuyển thêm!`,
        },
      });
      return;
    }

    const def = STAFF_CATALOG[role];
    const sameRoleCount = state.staff.filter((s) => s.role === role).length;
    const newMember: StaffMemberEntity = {
      id: `staff-${role}-${nextEntityId++}`,
      role,
      name: `${def.name} #${sameRoleCount + 1}`,
      skinId: getDefaultSkinForRole(role),
      level: 1,
      dailySalary: def.dailySalary,
      x: 2,
      y: 3,
      homeX: 2,
      homeY: 3,
      fsmState: 'IDLE',
      cleaningTableId: null,
      carryingOrderId: null,
      carryingItems: null,
      carryingDrink: null,
      workProgress: 0,
      happyTimer: 0,
      loveTimer: 0,
      petBounce: 0,
      idleSleepTimer: 0,
      bubbleText: null,
      bubbleTimer: 0,
      path: [],
      pathIndex: 0,
      actionCooldown: 0.3,
      walkPhase: 0,
    };

    const counter = state.fixtures.find((f) => f.type === 'counter');
    const firstGrill = state.grills[0];
    const positioned = getStaffHomePositions({
      staff: [...state.staff, newMember],
      counterPos: counter ? { x: counter.x, y: counter.y } : { x: 1, y: 1 },
      grillPos: firstGrill ? { x: firstGrill.x, y: firstGrill.y } : { x: 6, y: 1 },
      pathGrid: state.pathGrid,
    });

    const hasAllThree = (['assistant_chef', 'waiter', 'janitor'] as const).every(
      (r) => positioned.some((s) => normalizeStaffRole(s.role) === r),
    );
    const prog = applyProgressionPatch(
      {
        ownerLevel: state.ownerLevel,
        ownerXp: state.ownerXp,
        cash: state.cash,
        inventory: state.inventory,
        giftInventory: state.giftInventory,
        dailyQuests: state.dailyQuests,
        burntPorkToday: state.burntPorkToday,
        careerStats: state.careerStats,
        unlockedAchievements: state.unlockedAchievements,
        achievementToasts: state.achievementToasts,
        pendingLevelUpRewards: state.pendingLevelUpRewards,
      },
      { hasHiredAllThreeRoles: hasAllThree },
    );

    soundEngine.playUpgradeOrSummary();
    set({
      staff: positioned,
      careerStats: prog.careerStats,
      unlockedAchievements: prog.unlockedAchievements,
      achievementToasts: prog.achievementToasts,
      branches: snapshotActiveBranch(state, { staff: positioned }),
      feedback: {
        id: nextFeedbackId++,
        tone: 'success',
        message: `Đã tuyển ${newMember.name} (Lương ${formatVND(def.dailySalary)}/ngày trừ cuối ngày).`,
      },
    });
  },

  fireStaff: (staffId) => {
    const state = get();
    if (state.phase !== 'MORNING_PREP') return;
    const member = state.staff.find((s) => s.id === staffId);
    if (!member) return;
    soundEngine.playPop(340);
    const nextStaff = state.staff.filter((s) => s.id !== staffId);
    set({
      staff: nextStaff,
      branches: snapshotActiveBranch(state, { staff: nextStaff }),
      feedback: {
        id: nextFeedbackId++,
        tone: 'info',
        message: `Đã cho ${member.name} nghỉ việc.`,
      },
    });
  },

  upgradeStaff: (staffId) => {
    const state = get();
    if (state.phase !== 'MORNING_PREP') return;
    const idx = state.staff.findIndex((s) => s.id === staffId);
    if (idx === -1) return;
    const member = state.staff[idx];
    const cost = getStaffUpgradeCost(member);
    if (cost === null) return;
    if (state.cash < cost) {
      soundEngine.playError();
      set({
        feedback: {
          id: nextFeedbackId++,
          tone: 'error',
          message: `Chưa đủ vốn đào tạo ${member.name} lên Cấp ${member.level + 1} (${formatVND(cost)}).`,
        },
      });
      return;
    }

    const nextStaff = state.staff.map((s, i) =>
      i === idx ? { ...s, level: clampStaffLevel(s.level + 1) as StaffLevel } : s,
    );
    soundEngine.playUpgradeOrSummary();
    set({
      cash: state.cash - cost,
      staff: nextStaff,
      branches: snapshotActiveBranch(state, { staff: nextStaff }),
      feedback: {
        id: nextFeedbackId++,
        tone: 'success',
        message: `Đã nâng cấp ${member.name} lên Cấp ${member.level + 1}!`,
      },
    });
  },

  // --- Phase 4: Multi-Branch Saigon Chain ---

  unlockBranch: (branchId) => {
    const state = get();
    if (state.phase !== 'MORNING_PREP' && state.phase !== 'DAY_SUMMARY') return false;
    const def = BRANCHES[branchId];
    const currentBranch = state.branches[branchId];
    if (!def || !currentBranch || currentBranch.unlocked) return false;

    const savedBranches = snapshotActiveBranch(state);
    const currentUnlockedCount = Object.values(savedBranches).filter((b) => b.unlocked).length;
    const maxBeauty = computeMaxBeautyScore(savedBranches, state.ambiancePoints);

    if (state.ownerLevel < def.minLevel) {
      soundEngine.playError();
      set({
        feedback: {
          id: nextFeedbackId++,
          tone: 'warning',
          message: `Cần đạt LV.${def.minLevel} để mở ${def.name}.`,
        },
      });
      return false;
    }
    if (currentUnlockedCount < def.minBranchesUnlocked) {
      soundEngine.playError();
      set({
        feedback: {
          id: nextFeedbackId++,
          tone: 'warning',
          message: `Cần mở ${def.minBranchesUnlocked} chi nhánh trước khi mở ${def.name}.`,
        },
      });
      return false;
    }
    if (def.minAmbiance && maxBeauty < def.minAmbiance) {
      soundEngine.playError();
      set({
        feedback: {
          id: nextFeedbackId++,
          tone: 'warning',
          message: `Cần đạt Thẩm mỹ ≥ ${def.minAmbiance} để mở ${def.name}.`,
        },
      });
      return false;
    }
    if (state.reputation < def.minReputation) {
      soundEngine.playError();
      set({
        feedback: {
          id: nextFeedbackId++,
          tone: 'warning',
          message: `Cần danh tiếng ≥ ${def.minReputation.toFixed(1)}★ để mở ${def.name}.`,
        },
      });
      return false;
    }
    if (state.cash < def.unlockCost) {
      soundEngine.playError();
      set({
        feedback: {
          id: nextFeedbackId++,
          tone: 'error',
          message: `Chưa đủ vốn mở ${def.name} (${formatVND(def.unlockCost)}).`,
        },
      });
      return false;
    }

    const nextBranches: Record<BranchId, BranchRuntimeData> = {
      ...savedBranches,
      [branchId]: {
        ...savedBranches[branchId],
        unlocked: true,
      },
    };

    const unlockedCount = Object.values(nextBranches).filter((b) => b.unlocked).length;
    const prog = applyProgressionPatch(
      {
        ownerLevel: state.ownerLevel,
        ownerXp: state.ownerXp,
        cash: state.cash - def.unlockCost,
        inventory: state.inventory,
        giftInventory: state.giftInventory,
        dailyQuests: state.dailyQuests,
        burntPorkToday: state.burntPorkToday,
        careerStats: state.careerStats,
        unlockedAchievements: state.unlockedAchievements,
        achievementToasts: state.achievementToasts,
        pendingLevelUpRewards: state.pendingLevelUpRewards,
      },
      { unlockedBranchesCount: unlockedCount },
    );

    soundEngine.playUpgradeOrSummary();
    set({
      cash: prog.cash,
      branches: nextBranches,
      careerStats: prog.careerStats,
      unlockedAchievements: prog.unlockedAchievements,
      achievementToasts: prog.achievementToasts,
      feedback: {
        id: nextFeedbackId++,
        tone: 'success',
        message: `Đã khai trương ${def.name}!`,
      },
    });
    saveGameToStorage(get());
    void get().syncCloudNow();
    return true;
  },

  switchActiveBranch: (branchId) => {
    const state = get();
    if (state.phase !== 'MORNING_PREP' && state.phase !== 'DAY_SUMMARY') return false;
    if (branchId === state.activeBranchId) return true;
    const target = state.branches[branchId];
    if (!target || !target.unlocked) {
      soundEngine.playError();
      return false;
    }

    const savedBranches = snapshotActiveBranch(state);
    const targetData = savedBranches[branchId];
    const derived = deriveShopLayout(
      targetData.gridWidth,
      targetData.gridHeight,
      targetData.furniture,
      targetData.expansionLevel,
      targetData.grillLevel,
    );

    const counter = derived.fixtures.find((f) => f.type === 'counter');
    const firstGrill = derived.grills[0];
    const positionedStaff = getStaffHomePositions({
      staff: targetData.staff,
      counterPos: counter ? { x: counter.x, y: counter.y } : { x: 1, y: 1 },
      grillPos: firstGrill ? { x: firstGrill.x, y: firstGrill.y } : { x: 6, y: 1 },
      pathGrid: derived.pathGrid,
    });
    const nextBranches: Record<BranchId, BranchRuntimeData> = {
      ...savedBranches,
      [branchId]: {
        ...targetData,
        staff: positionedStaff,
        ambiancePoints: derived.ambiancePoints,
      },
    };

    const nextSpecialCombo = recomputeSpecialCombo(
      derived.shopEffects,
      targetData.expansionLevel,
      state.marketingEffects,
      state.reputation,
      branchId,
    );
    const maxCap = getWarmingTrayCapacity(
      state.upgrades,
      targetData.furniture,
      targetData.warmingTrayLevel,
    );

    soundEngine.playPop(580);
    set({
      activeBranchId: branchId,
      branches: nextBranches,
      expansionLevel: targetData.expansionLevel,
      shopTier: (targetData.expansionLevel - 1) as 0 | 1 | 2 | 3,
      gridWidth: targetData.gridWidth,
      gridHeight: targetData.gridHeight,
      grillLevel: targetData.grillLevel,
      warmingTrayLevel: targetData.warmingTrayLevel,
      hasDoubleToppingCabinet: targetData.hasDoubleToppingCabinet,
      hasGenerator: targetData.hasGenerator,
      furniture: targetData.furniture,
      staff: positionedStaff,
      ...derived,
      ...buildShopMascots(derived.fixtures, derived.pathGrid, state.ownerCatSkinId),
      warmingTrayCount: Math.min(maxCap, 1),
      placingFurnitureId: null,
      selectedFurnitureId: null,
      movingFurnitureId: null,
      specialComboChance: nextSpecialCombo,
      dayStats: {
        ...state.dayStats,
        rentCost: computeBranchDailyRent(branchId, targetData.expansionLevel),
      },
      feedback: {
        id: nextFeedbackId++,
        tone: 'info',
        message: `Đã chuyển sang điều hành chi nhánh ${BRANCHES[branchId].name} (${BRANCHES[branchId].district}).`,
      },
    });
    return true;
  },

  toggleBranchManager: (branchId) => {
    const state = get();
    if (state.phase !== 'MORNING_PREP' && state.phase !== 'DAY_SUMMARY') return false;
    const savedBranches = snapshotActiveBranch(state);
    const target = savedBranches[branchId];
    if (!target || !target.unlocked) return false;

    const nextHasManager = !target.hasManager;
    soundEngine.playPop(nextHasManager ? 560 : 380);
    set({
      branches: {
        ...savedBranches,
        [branchId]: {
          ...target,
          hasManager: nextHasManager,
        },
      },
      feedback: {
        id: nextFeedbackId++,
        tone: nextHasManager ? 'success' : 'info',
        message: nextHasManager
          ? `Đã thuê Quản lý cho ${BRANCHES[branchId].name} (${formatVND(BRANCH_MANAGER_SALARY)}/ngày). Chi nhánh sẽ tự chạy nền khi bạn đứng bếp quán khác!`
          : `Đã ngừng thuê Quản lý tại ${BRANCHES[branchId].name}.`,
      },
    });
    return true;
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

    const counter = state.fixtures.find((f) => f.type === 'counter');
    const firstGrill = state.grills[0];
    const positionedStaff = getStaffHomePositions({
      staff: state.staff,
      counterPos: counter ? { x: counter.x, y: counter.y } : { x: 1, y: 1 },
      grillPos: firstGrill ? { x: firstGrill.x, y: firstGrill.y } : { x: 6, y: 1 },
      pathGrid: state.pathGrid,
    });

    const cleanTables = state.tables.map((t) =>
      t.hasDirtyDishes ? { ...t, hasDirtyDishes: false } : t,
    );

    const nextTutorialStep =
      state.tutorialActive && state.tutorialStep === 1 ? 2 : state.tutorialStep;

    soundEngine.playDoorBell();
    set({
      phase: 'PLAYING',
      buildMode: false,
      placingFurnitureId: null,
      selectedFurnitureId: null,
      movingFurnitureId: null,
      buildCursorCell: null,
      layoutValidation: validation,
      tables: cleanTables,
      staff: positionedStaff,
      ...buildShopMascots(state.fixtures, state.pathGrid, state.ownerCatSkinId),
      readyPlates: [],
      tutorialStep: nextTutorialStep,
      mobileTab:
        state.tutorialActive && state.tutorialStep === 1 ? 'grill' : state.mobileTab,
      gameMinutes: ECONOMY_CONFIG.dayStartMinute,
      displayMinute: ECONOMY_CONFIG.dayStartMinute,
      peakLabel: null,
      spawnTimer: state.tutorialActive ? 0.4 : 1.2,
      shipperSpawnTimer: 9,
      reviewerSpawnTimer: 20 + Math.random() * 14,
      feedback: {
        id: nextFeedbackId++,
        tone: 'success',
        message: `Mở cửa Ngày ${state.day} lúc 06:30! (${state.dailyEvent.title})`,
      },
    });
    saveGameToStorage(get());
  },

  // --- Kitchen & Service Interactions ---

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
      const hasStock = state.inventory.suon > 0;
      const emergencyCost = Math.round((state.marketPrices.suon.price * 1.35) / 500) * 500;
      if (!hasStock && state.cash < emergencyCost) {
        soundEngine.playError();
        set({
          feedback: {
            id: nextFeedbackId++,
            tone: 'error',
            message: `Kho hết sườn và không đủ tiền mua gấp (${formatVND(emergencyCost)}).`,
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
        hasStock ? '-1 Sườn kho' : `-${formatVND(emergencyCost)}`,
        target.x + 0.5,
        target.y + 0.2,
        hasStock ? '#FDE68A' : '#FCA5A5',
        hasStock ? 'Đặt sườn' : 'Mua gấp (+35%)',
      );

      const ownerAtGrill = directOwnerCat(
        state,
        'TEND_GRILL',
        { x: target.x + 0.5, y: target.y + 1.2 },
      );

      set({
        grills: nextGrills,
        ownerCat: ownerAtGrill,
        cash: hasStock ? state.cash : state.cash - emergencyCost,
        inventory: hasStock
          ? { ...state.inventory, suon: state.inventory.suon - 1 }
          : state.inventory,
        dayStats: hasStock
          ? state.dayStats
          : {
              ...state.dayStats,
              ingredientCost: state.dayStats.ingredientCost + emergencyCost,
            },
        feedback: {
          id: nextFeedbackId++,
          tone: hasStock ? 'info' : 'warning',
          message: hasStock
            ? `Đang nướng sườn trên ${target.label} (còn ${state.inventory.suon - 1} miếng trong kho).`
            : `Kho hết sườn! Đã mua gấp 1 miếng (${formatVND(emergencyCost)}).`,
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
      const maxCap = getWarmingTrayCapacity(
        state.upgrades,
        state.furniture,
        state.warmingTrayLevel,
      );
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
      target.isAboutToBurn = false;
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

      const prog = applyProgressionPatch(
        {
          ownerLevel: state.ownerLevel,
          ownerXp: state.ownerXp,
          cash: state.cash,
          inventory: state.inventory,
          giftInventory: state.giftInventory,
          dailyQuests: state.dailyQuests,
          burntPorkToday: state.burntPorkToday,
          careerStats: state.careerStats,
          unlockedAchievements: state.unlockedAchievements,
          achievementToasts: state.achievementToasts,
          pendingLevelUpRewards: state.pendingLevelUpRewards,
        },
        {
          xpGained:
            XP_REWARDS.goldenPorkPickup +
            (BRANCHES[state.activeBranchId].goldenPorkXpBonus ?? 0),
          goldenPork: 1,
        },
      );

      const ownerCollectGrill = directOwnerCat(
        state,
        'TEND_GRILL',
        { x: target.x + 0.5, y: target.y + 1.2 },
        { happyTimer: 1.5 },
      );

      const shouldAdvanceTutorial = state.tutorialActive && state.tutorialStep === 2;
      set({
        grills: nextGrills,
        ownerCat: ownerCollectGrill,
        warmingTrayCount: state.warmingTrayCount + 1,
        cash: prog.cash,
        inventory: prog.inventory,
        giftInventory: prog.giftInventory,
        ownerLevel: prog.ownerLevel,
        ownerXp: prog.ownerXp,
        dailyQuests: prog.dailyQuests,
        careerStats: prog.careerStats,
        unlockedAchievements: prog.unlockedAchievements,
        achievementToasts: prog.achievementToasts,
        pendingLevelUpRewards: prog.pendingLevelUpRewards,
        tutorialFlags: { ...state.tutorialFlags, collectedGolden: true },
        tutorialStep: shouldAdvanceTutorial ? 3 : state.tutorialStep,
        mobileTab: shouldAdvanceTutorial ? 'prep' : state.mobileTab,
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
      target.isAboutToBurn = false;
      target.progress = 0;
      target.pulse = 1;
      soundEngine.playTrash();

      const trash = state.fixtures.find((f) => f.type === 'trash');
      const tx = trash ? trash.x + 0.5 : target.x + 0.5;
      const ty = trash ? trash.y + 0.5 : target.y + 0.5;
      spawnParticleBurst(state.particles, tx, ty, 'ash', 10, '#57534E');
      pushFloatingText(state.floatingTexts, 'Vứt sườn cháy', tx, ty - 0.2, '#FCA5A5');

      const ownerTrashGrill = directOwnerCat(
        state,
        'TEND_GRILL',
        { x: tx, y: ty + 0.6 },
      );

      set({
        grills: nextGrills,
        ownerCat: ownerTrashGrill,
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
      g.status === 'burnt'
        ? { ...g, status: 'empty' as GrillStatus, isAboutToBurn: false, progress: 0, pulse: 1 }
        : g,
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
    const firstGrill = state.grills[0];
    set({
      grills: nextGrills,
      ownerCat: directOwnerCat(state, 'TEND_GRILL', {
        x: trash ? trash.x + 0.5 : (firstGrill?.x ?? 5) + 0.5,
        y: trash ? trash.y + 1.1 : (firstGrill?.y ?? 1) + 1.2,
      }),
      feedback: {
        id: nextFeedbackId++,
        tone: 'info',
        message: `Đã vứt ${burntCount} miếng sườn cháy vào thùng rác.`,
      },
    });
  },

  fillAllEmptyGrills: () => {
    const state = get();
    if (state.phase !== 'PLAYING') return;
    const emptyIndices: number[] = [];
    state.grills.forEach((g, idx) => {
      if (g.status === 'empty') emptyIndices.push(idx);
    });
    if (emptyIndices.length === 0) return;

    const nextGrills = state.grills.map((g) => ({ ...g }));
    let stockSuon = state.inventory.suon;
    let nextCash = state.cash;
    let emergencySpend = 0;
    let placedCount = 0;
    const emergencyCost =
      Math.round((state.marketPrices.suon.price * 1.35) / 500) * 500;

    for (const idx of emptyIndices) {
      const target = nextGrills[idx];
      if (stockSuon > 0) {
        stockSuon -= 1;
      } else if (nextCash >= emergencyCost) {
        nextCash -= emergencyCost;
        emergencySpend += emergencyCost;
      } else {
        break;
      }

      target.status = 'raw';
      target.progress = 0;
      target.pulse = 1;
      placedCount += 1;
      spawnParticleBurst(
        state.particles,
        target.x + 0.5,
        target.y + 0.5,
        'smoke',
        5,
        '#F5EFE6',
      );
    }

    if (placedCount === 0) {
      soundEngine.playError();
      set({
        feedback: {
          id: nextFeedbackId++,
          tone: 'error',
          message: `Kho hết sườn và không đủ tiền mua gấp (${formatVND(emergencyCost)}).`,
        },
      });
      return;
    }

    const gAnchor = state.grills[emptyIndices[0]] ?? state.grills[0];
    soundEngine.playSizzle('normal');
    set({
      grills: nextGrills,
      ownerCat: gAnchor
        ? directOwnerCat(state, 'TEND_GRILL', { x: gAnchor.x + 0.5, y: gAnchor.y + 1.2 })
        : state.ownerCat,
      cash: nextCash,
      inventory: { ...state.inventory, suon: stockSuon },
      dayStats:
        emergencySpend > 0
          ? {
              ...state.dayStats,
              ingredientCost: state.dayStats.ingredientCost + emergencySpend,
            }
          : state.dayStats,
      feedback: {
        id: nextFeedbackId++,
        tone: emergencySpend > 0 ? 'warning' : 'info',
        message:
          emergencySpend > 0
            ? `Đã đặt ${placedCount} miếng sườn lên vỉ trống (mua gấp hết ${formatVND(emergencySpend)}).`
            : `Đã đặt sườn đầy ${placedCount} vỉ trống (còn ${stockSuon} miếng trong kho).`,
      },
    });
  },

  collectAllGoldenGrills: () => {
    const state = get();
    if (state.phase !== 'PLAYING') return;
    const goldenIndices: number[] = [];
    state.grills.forEach((g, idx) => {
      if (g.status === 'golden') goldenIndices.push(idx);
    });
    if (goldenIndices.length === 0) return;

    const maxCap = getWarmingTrayCapacity(
      state.upgrades,
      state.furniture,
      state.warmingTrayLevel,
    );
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

    const nextGrills = state.grills.map((g) => ({ ...g }));
    let nextTray = state.warmingTrayCount;
    let collected = 0;

    for (const idx of goldenIndices) {
      if (nextTray >= maxCap) break;
      const target = nextGrills[idx];
      target.status = 'empty';
      target.isAboutToBurn = false;
      target.progress = 0;
      target.pulse = 1;
      nextTray += 1;
      collected += 1;
      spawnParticleBurst(
        state.particles,
        target.x + 0.5,
        target.y + 0.5,
        'star',
        7,
        '#F59E0B',
      );
      pushFloatingText(
        state.floatingTexts,
        'Vàng thơm!',
        target.x + 0.5,
        target.y + 0.2,
        '#FCD34D',
        '+1 Khay',
      );
    }

    if (collected === 0) return;
    soundEngine.playPickUpPork();
    const prog = applyProgressionPatch(
      {
        ownerLevel: state.ownerLevel,
        ownerXp: state.ownerXp,
        cash: state.cash,
        inventory: state.inventory,
        giftInventory: state.giftInventory,
        dailyQuests: state.dailyQuests,
        burntPorkToday: state.burntPorkToday,
        careerStats: state.careerStats,
        unlockedAchievements: state.unlockedAchievements,
        achievementToasts: state.achievementToasts,
        pendingLevelUpRewards: state.pendingLevelUpRewards,
      },
      {
        xpGained:
          (XP_REWARDS.goldenPorkPickup +
            (BRANCHES[state.activeBranchId].goldenPorkXpBonus ?? 0)) *
          collected,
        goldenPork: collected,
      },
    );

    const gAnchor = state.grills[goldenIndices[0]] ?? state.grills[0];
    const shouldAdvanceTutorial = state.tutorialActive && state.tutorialStep === 2;
    set({
      grills: nextGrills,
      ownerCat: gAnchor
        ? directOwnerCat(
            state,
            'TEND_GRILL',
            { x: gAnchor.x + 0.5, y: gAnchor.y + 1.2 },
            { happyTimer: 1.5 },
          )
        : state.ownerCat,
      warmingTrayCount: nextTray,
      cash: prog.cash,
      inventory: prog.inventory,
      giftInventory: prog.giftInventory,
      ownerLevel: prog.ownerLevel,
      ownerXp: prog.ownerXp,
      dailyQuests: prog.dailyQuests,
      careerStats: prog.careerStats,
      unlockedAchievements: prog.unlockedAchievements,
      achievementToasts: prog.achievementToasts,
      pendingLevelUpRewards: prog.pendingLevelUpRewards,
      tutorialFlags: { ...state.tutorialFlags, collectedGolden: true },
      tutorialStep: shouldAdvanceTutorial ? 3 : state.tutorialStep,
      mobileTab: shouldAdvanceTutorial ? 'prep' : state.mobileTab,
      feedback: {
        id: nextFeedbackId++,
        tone: 'success',
        message: `Đã gắp nhanh ${collected} miếng sườn vàng vào khay (${nextTray}/${maxCap}).`,
      },
    });
  },

  cleanTable: (tableId) => {
    const state = get();
    if (state.phase !== 'PLAYING') return false;
    const tableIdx = state.tables.findIndex((t) => t.id === tableId);
    if (tableIdx === -1) return false;
    const table = state.tables[tableIdx];
    if (!table.hasDirtyDishes) return false;

    const nextTables = state.tables.map((t, i) =>
      i === tableIdx ? { ...t, hasDirtyDishes: false } : t,
    );
    const nextStaff = state.staff.map((member) =>
      member.role === 'waiter' &&
      member.fsmState === 'CLEAN_TABLE' &&
      member.cleaningTableId === tableId
        ? {
            ...member,
            fsmState: 'IDLE' as const,
            cleaningTableId: null,
            path: [],
            pathIndex: 0,
          }
        : member,
    );

    soundEngine.playCleanTable();
    spawnParticleBurst(state.particles, table.plateX, table.plateY, 'star', 8, '#38BDF8');
    pushFloatingText(
      state.floatingTexts,
      'Dọn sạch sẽ!',
      table.plateX,
      table.plateY - 0.35,
      '#38BDF8',
    );

    const prog = applyProgressionPatch(
      {
        ownerLevel: state.ownerLevel,
        ownerXp: state.ownerXp,
        cash: state.cash,
        inventory: state.inventory,
        giftInventory: state.giftInventory,
        dailyQuests: state.dailyQuests,
        burntPorkToday: state.burntPorkToday,
        careerStats: state.careerStats,
        unlockedAchievements: state.unlockedAchievements,
        achievementToasts: state.achievementToasts,
        pendingLevelUpRewards: state.pendingLevelUpRewards,
      },
      { xpGained: XP_REWARDS.cleanTable, tablesCleaned: 1 },
    );

    const shouldAdvanceTutorial = state.tutorialActive && state.tutorialStep === 5;
    set({
      tables: nextTables,
      staff: nextStaff,
      ownerCat: directOwnerCat(
        state,
        'CLEAN_TABLE',
        { x: table.seatX, y: table.seatY },
        { pendingCleanTableId: table.id, happyTimer: 1.5 },
      ),
      cash: prog.cash,
      inventory: prog.inventory,
      giftInventory: prog.giftInventory,
      ownerLevel: prog.ownerLevel,
      ownerXp: prog.ownerXp,
      dailyQuests: prog.dailyQuests,
      careerStats: prog.careerStats,
      unlockedAchievements: prog.unlockedAchievements,
      achievementToasts: prog.achievementToasts,
      pendingLevelUpRewards: prog.pendingLevelUpRewards,
      tutorialFlags: { ...state.tutorialFlags, cleanedDirtyTable: true },
      tutorialStep: shouldAdvanceTutorial ? 6 : state.tutorialStep,
      feedback: {
        id: nextFeedbackId++,
        tone: 'success',
        message: `Đã dọn dĩa bẩn ở ${table.label}, sẵn sàng đón khách mới!`,
      },
    });
    return true;
  },

  selectCustomer: (customerId) => {
    const state = get();
    if (!customerId) {
      set({
        selectedCustomerId: null,
        lockedOrderId: null,
        plateDraft: ['com'],
        drinkDraft: null,
      });
      return;
    }
    const customer = state.customers.find(
      (c) => c.id === customerId && c.status === 'seated' && !c.inDelivery,
    );
    if (!customer) return;

    soundEngine.playPop(540);
    set({
      selectedCustomerId: customer.id,
      lockedOrderId: customer.id,
      plateDraft: ['com'],
      drinkDraft: null,
    });
  },

  selectNextWaitingCustomer: () => {
    const state = get();
    const seated = state.customers.filter((c) => c.status === 'seated' && !c.inDelivery);
    if (seated.length === 0) {
      set({
        selectedCustomerId: null,
        lockedOrderId: null,
        plateDraft: ['com'],
        drinkDraft: null,
      });
      return;
    }
    const currentIdx = seated.findIndex((c) => c.id === state.selectedCustomerId);
    const nextCustomer = seated[(currentIdx + 1) % seated.length];
    soundEngine.playPop(540);
    set({
      selectedCustomerId: nextCustomer.id,
      lockedOrderId: nextCustomer.id,
      plateDraft: ['com'],
      drinkDraft: null,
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
          message: 'Hãy bấm chọn một vị khách đang đợi trước khi lắp ráp dĩa cơm.',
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
          message: 'Khay giữ nóng đang hết sườn! Nướng vàng thơm rồi gắp ra khay trước.',
        },
      });
      return;
    }

    soundEngine.playPop(exists ? 390 : 580);
    const nextDraft = exists
      ? state.plateDraft.filter((id) => id !== itemId)
      : [...state.plateDraft, itemId];

    const selectedCust = state.customers.find(
      (c) => c.id === state.selectedCustomerId && c.status === 'seated',
    );
    const plateMatchesOrder = Boolean(
      selectedCust &&
        selectedCust.orderItems.length === nextDraft.length &&
        selectedCust.orderItems.every((id) => nextDraft.includes(id)) &&
        (!selectedCust.orderedDrink || state.drinkDraft === selectedCust.orderedDrink),
    );
    const shouldAdvanceTutorial =
      state.tutorialActive && state.tutorialStep === 3 && plateMatchesOrder;

    const counterPos = state.fixtures.find((f) => f.type === 'counter');
    set({
      lockedOrderId: state.selectedCustomerId,
      plateDraft: nextDraft,
      ownerCat: directOwnerCat(state, 'PREP_COUNTER', {
        x: (counterPos?.x ?? 1) + 1.2,
        y: (counterPos?.y ?? 1) + 2.2,
      }),
      tutorialFlags: plateMatchesOrder
        ? { ...state.tutorialFlags, assembledPlate: true }
        : state.tutorialFlags,
      tutorialStep: shouldAdvanceTutorial ? 4 : state.tutorialStep,
      mobileTab: shouldAdvanceTutorial ? 'prep' : state.mobileTab,
    });
  },

  toggleDrinkItem: (drinkId) => {
    const state = get();
    if (state.phase !== 'PLAYING') return;
    if (!state.selectedCustomerId) {
      soundEngine.playPop(300);
      set({
        feedback: {
          id: nextFeedbackId++,
          tone: 'info',
          message: 'Hãy chọn khách đang đợi trước khi lấy nước ngọt.',
        },
      });
      return;
    }

    const isDeselecting = state.drinkDraft === drinkId;
    if (!isDeselecting && state.drinkInventory[drinkId] <= 0) {
      soundEngine.playError();
      set({
        feedback: {
          id: nextFeedbackId++,
          tone: 'warning',
          message: `Tủ lạnh đã hết ${DRINK_CATALOG[drinkId].name}! Vẫn có thể giao cơm nhưng mất phần tiền nước.`,
        },
      });
      return;
    }

    if (isDeselecting) {
      soundEngine.playPop(360);
    } else {
      soundEngine.playDrinkOpen();
    }

    const nextDrink = isDeselecting ? null : drinkId;
    const selectedCust = state.customers.find(
      (c) => c.id === state.selectedCustomerId && c.status === 'seated',
    );
    const orderMatches = Boolean(
      selectedCust &&
        selectedCust.orderItems.length === state.plateDraft.length &&
        selectedCust.orderItems.every((id) => state.plateDraft.includes(id)) &&
        (!selectedCust.orderedDrink || nextDrink === selectedCust.orderedDrink),
    );
    const shouldAdvanceTutorial =
      state.tutorialActive && state.tutorialStep === 3 && orderMatches;

    const counterPos = state.fixtures.find((f) => f.type === 'counter');
    set({
      lockedOrderId: state.selectedCustomerId,
      drinkDraft: nextDrink,
      ownerCat: directOwnerCat(state, 'PREP_COUNTER', {
        x: (counterPos?.x ?? 1) + 1.2,
        y: (counterPos?.y ?? 1) + 2.2,
      }),
      tutorialFlags: orderMatches
        ? { ...state.tutorialFlags, assembledPlate: true }
        : state.tutorialFlags,
      tutorialStep: shouldAdvanceTutorial ? 4 : state.tutorialStep,
    });
  },

  quickAssembleSelectedOrder: () => {
    const state = get();
    if (state.phase !== 'PLAYING' || !state.hasDoubleToppingCabinet) return;
    if (!state.selectedCustomerId) return;
    const customer = state.customers.find(
      (c) => c.id === state.selectedCustomerId && c.status === 'seated' && !c.inDelivery,
    );
    if (!customer) return;

    if (customer.orderItems.includes('suon') && state.warmingTrayCount <= 0) {
      soundEngine.playError();
      set({
        feedback: {
          id: nextFeedbackId++,
          tone: 'warning',
          message: 'Khay giữ nóng đang hết sườn chín để lắp nhanh đơn này!',
        },
      });
      return;
    }

    const autoDrink =
      customer.orderedDrink && state.drinkInventory[customer.orderedDrink] > 0
        ? customer.orderedDrink
        : null;

    if (autoDrink) {
      soundEngine.playDrinkOpen();
    } else {
      soundEngine.playPop(640);
    }
    const counterPos = state.fixtures.find((f) => f.type === 'counter');
    const shouldAdvanceTutorial = state.tutorialActive && state.tutorialStep === 3;
    set({
      lockedOrderId: customer.id,
      plateDraft: [...customer.orderItems],
      drinkDraft: autoDrink,
      ownerCat: directOwnerCat(state, 'PREP_COUNTER', {
        x: (counterPos?.x ?? 1) + 1.2,
        y: (counterPos?.y ?? 1) + 2.2,
      }),
      tutorialFlags: { ...state.tutorialFlags, assembledPlate: true },
      tutorialStep: shouldAdvanceTutorial ? 4 : state.tutorialStep,
      feedback: {
        id: nextFeedbackId++,
        tone: 'info',
        message: 'Tủ kính Topping Đôi đã lắp nhanh đúng món! Bấm Giao dĩa ngay.',
      },
    });
  },

  resetPlateDraft: () => {
    soundEngine.playPop(340);
    set({
      plateDraft: ['com'],
      drinkDraft: null,
      lockedOrderId: null,
      selectedCustomerId: null,
      feedback: {
        id: nextFeedbackId++,
        tone: 'info',
        message: 'Đã bỏ dĩa và mở khóa chọn đơn.',
      },
    });
  },

  serveSelectedCustomer: () => {
    const state = get();
    if (state.phase !== 'PLAYING') return;
    if (!state.selectedCustomerId) return;

    const custIndex = state.customers.findIndex(
      (c) => c.id === state.selectedCustomerId && c.status === 'seated' && !c.inDelivery,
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

      const repPenalty = customer.group === 'reviewer' ? 0.5 : 0.06;
      const nextRep = Math.max(
        ECONOMY_CONFIG.minReputation,
        Number((state.reputation - repPenalty).toFixed(2)),
      );

      set({
        reputation: nextRep,
        customers: [...state.customers],
        feedback: {
          id: nextFeedbackId++,
          tone: 'error',
          message:
            customer.group === 'reviewer'
              ? `Làm sai món của Food Reviewer (-0.5★)! ${parts.join(' · ')}`
              : `Chưa đúng đơn của ${customer.persona.name}! ${parts.join(' · ')}`,
        },
      });
      return;
    }

    // Deduct inventory at prep/counter (or emergency rush restock if an ingredient hit 0)
    const reqIngredients = getRequiredPlateIngredients(draft);
    const nextInv = { ...state.inventory };
    let emergencySpend = 0;
    for (const ingId of reqIngredients) {
      if (nextInv[ingId] > 0) {
        nextInv[ingId] -= 1;
      } else {
        const rushPrice =
          Math.round((state.marketPrices[ingId].price * 1.35) / 500) * 500;
        if (state.cash - emergencySpend < rushPrice) {
          soundEngine.playError();
          set({
            feedback: {
              id: nextFeedbackId++,
              tone: 'error',
              message: `Kho đã hết ${MARKET_INGREDIENTS.find((m) => m.id === ingId)?.name} và không đủ tiền mua gấp!`,
            },
          });
          return;
        }
        emergencySpend += rushPrice;
      }
    }

    // Deduct drink stock only if player selected a drink and fridge has it
    const rawDrink = state.drinkDraft;
    const usedDrink: DrinkId | null =
      rawDrink && state.drinkInventory[rawDrink] > 0 ? rawDrink : null;
    const nextDrinks =
      usedDrink !== null
        ? {
            ...state.drinkInventory,
            [usedDrink]: Math.max(0, state.drinkInventory[usedDrink] - 1),
          }
        : state.drinkInventory;

    // Check if an IDLE Waiter AI can carry the assembled plate via A* to the table/takeout
    const idleWaiterIdx = state.staff.findIndex(
      (s) => s.role === 'waiter' && s.fsmState === 'IDLE',
    );

    if (idleWaiterIdx !== -1) {
      const nextCustomers = state.customers.map((c, idx) =>
        idx === custIndex ? { ...c, inDelivery: true } : c,
      );
      const waiter = state.staff[idleWaiterIdx];
      const deliveryPath = buildStaffWaypoints(
        state.pathGrid,
        { x: waiter.x, y: waiter.y },
        { x: customer.x, y: customer.y },
      );

      const nextStaff = state.staff.map((s, idx) =>
        idx === idleWaiterIdx
          ? {
              ...s,
              fsmState: 'SERVE_ORDER' as const,
              cleaningTableId: null,
              carryingOrderId: customer.id,
              carryingItems: [...draft],
              carryingDrink: usedDrink,
              workProgress: 0,
              path: deliveryPath,
              pathIndex: 0,
            }
          : s,
      );

      const nextWaiting = nextCustomers.find(
        (c) => c.status === 'seated' && !c.inDelivery,
      );

      const shouldAdvanceTutorial = state.tutorialActive && state.tutorialStep === 4;
      soundEngine.playPop(620);
      set({
        cash: state.cash - emergencySpend,
        inventory: nextInv,
        drinkInventory: nextDrinks,
        warmingTrayCount: usesPork ? state.warmingTrayCount - 1 : state.warmingTrayCount,
        customers: nextCustomers,
        staff: nextStaff,
        selectedCustomerId: nextWaiting ? nextWaiting.id : null,
        lockedOrderId: null,
        plateDraft: ['com'],
        drinkDraft: null,
        tutorialFlags: { ...state.tutorialFlags, servedCustomer: true },
        tutorialStep: shouldAdvanceTutorial ? 5 : state.tutorialStep,
        dayStats:
          emergencySpend > 0
            ? {
                ...state.dayStats,
                ingredientCost: state.dayStats.ingredientCost + emergencySpend,
              }
            : state.dayStats,
        feedback: {
          id: nextFeedbackId++,
          tone: 'info',
          message: `${waiter.name} đang bưng dĩa tới cho ${customer.persona.name}!`,
        },
      });
      return;
    }

    const cleaningWaiter = state.staff.find(
      (s) => s.role === 'waiter' && s.fsmState === 'CLEAN_TABLE',
    );
    if (cleaningWaiter) {
      const nextCustomers = state.customers.map((c, idx) =>
        idx === custIndex ? { ...c, inDelivery: true } : c,
      );
      const nextWaiting = nextCustomers.find(
        (c) => c.status === 'seated' && !c.inDelivery,
      );
      const nextReadyPlates: ReadyPlateOrder[] = [
        ...state.readyPlates,
        {
          id: `plate-${nextEntityId++}`,
          customerId: customer.id,
          items: [...draft],
          drink: usedDrink,
          assignedWaiterId: null,
        },
      ];

      soundEngine.playPop(580);
      set({
        cash: state.cash - emergencySpend,
        inventory: nextInv,
        drinkInventory: nextDrinks,
        warmingTrayCount: usesPork ? state.warmingTrayCount - 1 : state.warmingTrayCount,
        customers: nextCustomers,
        readyPlates: nextReadyPlates,
        selectedCustomerId: nextWaiting ? nextWaiting.id : null,
        lockedOrderId: null,
        plateDraft: ['com'],
        drinkDraft: null,
        dayStats:
          emergencySpend > 0
            ? {
                ...state.dayStats,
                ingredientCost: state.dayStats.ingredientCost + emergencySpend,
              }
            : state.dayStats,
        feedback: {
          id: nextFeedbackId++,
          tone: 'info',
          message: `${cleaningWaiter.name} đang dọn dĩa bẩn, xong sẽ bưng ngay cho ${customer.persona.name}!`,
        },
      });
      return;
    }

    // Instant manual delivery when no idle Waiter AI is available
    const rewards = computeServeRewards({
      state,
      customer,
      draft,
      usedDrink,
      currentReputation: state.reputation,
    });
    const { orderPrice, tip, nextRep, hasWantedDrink, missingWantedDrink, table } =
      rewards;

    const nextCustomers = state.customers.map((c, idx) =>
      idx === custIndex
        ? {
            ...c,
            status: (c.isTakeout ? 'leaving' : 'eating') as CustomerStatus,
            eatTimer: c.isTakeout ? 0 : state.tutorialActive && state.day === 1 ? 1.5 : 4.5,
            servedItems: [...draft],
            servedDrink: hasWantedDrink ? usedDrink : null,
            path: c.isTakeout
              ? buildCustomerWaypoints(
                  state.pathGrid,
                  { x: c.x, y: c.y },
                  {
                    x: Math.floor(
                      (state.fixtures.find((f) => f.type === 'door')?.x ??
                        state.gridWidth / 2),
                    ),
                    y: Math.min(
                      state.gridHeight - 1,
                      Math.floor(
                        state.fixtures.find((f) => f.type === 'door')?.y ??
                          state.gridHeight - 1,
                      ),
                    ),
                  },
                  {
                    x:
                      (state.fixtures.find((f) => f.type === 'door')?.x ??
                        state.gridWidth / 2 - 1) + 1,
                    y:
                      (state.fixtures.find((f) => f.type === 'door')?.y ??
                        state.gridHeight - 1) + 0.65,
                  },
                )
              : c.path,
            pathIndex: 0,
          }
        : c,
    );

    soundEngine.playServeSuccess(usesPork);
    const fx = table ? table.plateX : customer.x;
    const fy = table ? table.plateY : customer.y;

    spawnParticleBurst(
      state.particles,
      fx,
      fy,
      'star',
      customer.group === 'reviewer' ? 16 : usesPork ? 12 : 8,
      customer.group === 'reviewer' ? '#F472B6' : '#34D399',
    );
    pushFloatingText(
      state.floatingTexts,
      `+${formatVND(orderPrice + tip)}`,
      fx,
      fy - 0.5,
      '#6EE7B7',
      customer.group === 'reviewer'
        ? 'Review 5★! +0.4★ (+30% khách mai)'
        : hasWantedDrink
          ? `Combo Nước +20% Tip (+${formatVND(tip)})`
          : missingWantedDrink
            ? `Thiếu nước (-tip) · +${formatVND(tip)}`
            : usesPork
              ? `Tip x1.2 (+${formatVND(tip)})`
              : `Tip +${formatVND(tip)}`,
    );

    const nextWaiting = nextCustomers.find(
      (c) => c.status === 'seated' && !c.inDelivery,
    );
    const nextSpecialCombo = recomputeSpecialCombo(
      state.shopEffects,
      state.expansionLevel,
      state.marketingEffects,
      nextRep,
      state.activeBranchId,
    );

    const earnedCash = state.cash + orderPrice + tip - emergencySpend;
    const xpEarned =
      customer.isSpecialCombo || hasWantedDrink
        ? XP_REWARDS.serveSpecialOrDrinkBonus
        : XP_REWARDS.servePlate;
    const prog = applyProgressionPatch(
      {
        ownerLevel: state.ownerLevel,
        ownerXp: state.ownerXp,
        cash: earnedCash,
        inventory: nextInv,
        giftInventory: state.giftInventory,
        dailyQuests: state.dailyQuests,
        burntPorkToday: state.burntPorkToday,
        careerStats: state.careerStats,
        unlockedAchievements: state.unlockedAchievements,
        achievementToasts: state.achievementToasts,
        pendingLevelUpRewards: state.pendingLevelUpRewards,
      },
      {
        xpGained: xpEarned,
        platesServed: 1,
        drinksSold: hasWantedDrink ? 1 : 0,
        specialCombos: customer.isSpecialCombo ? 1 : 0,
        shippersServed: customer.group === 'shipper' ? 1 : 0,
        revenue: orderPrice,
        currentCash: earnedCash,
      },
    );

    const shouldAdvanceTutorial = state.tutorialActive && state.tutorialStep === 4;
    set({
      cash: prog.cash,
      reputation: nextRep,
      ownerCat: directOwnerCat(
        state,
        'DELIVER_ORDER',
        { x: customer.x, y: customer.y },
        {
          carryingItems: [...draft],
          carryingDrink: usedDrink,
          waitTimer: 0.75,
          happyTimer: 1.6,
        },
      ),
      inventory: prog.inventory,
      drinkInventory: nextDrinks,
      giftInventory: prog.giftInventory,
      ownerLevel: prog.ownerLevel,
      ownerXp: prog.ownerXp,
      dailyQuests: prog.dailyQuests,
      careerStats: prog.careerStats,
      unlockedAchievements: prog.unlockedAchievements,
      achievementToasts: prog.achievementToasts,
      pendingLevelUpRewards: prog.pendingLevelUpRewards,
      warmingTrayCount: usesPork ? state.warmingTrayCount - 1 : state.warmingTrayCount,
      customers: nextCustomers,
      selectedCustomerId: nextWaiting ? nextWaiting.id : null,
      lockedOrderId: null,
      plateDraft: ['com'],
      drinkDraft: null,
      specialComboChance: nextSpecialCombo,
      nextDayReviewerBoost:
        customer.group === 'reviewer' ? 0.3 : state.nextDayReviewerBoost,
      tutorialFlags: { ...state.tutorialFlags, servedCustomer: true },
      tutorialStep: shouldAdvanceTutorial ? 5 : state.tutorialStep,
      dayStats: {
        ...state.dayStats,
        revenue: state.dayStats.revenue + orderPrice,
        tips: state.dayStats.tips + tip,
        ingredientCost: state.dayStats.ingredientCost + emergencySpend,
        servedCount: state.dayStats.servedCount + 1,
        perfectCount: state.dayStats.perfectCount + 1,
      },
      feedback: {
        id: nextFeedbackId++,
        tone: missingWantedDrink ? 'warning' : 'success',
        message:
          customer.group === 'reviewer'
            ? `Phục vụ chuẩn Food Reviewer! +0.4★ danh tiếng & +30% khách ngày mai!`
            : missingWantedDrink && customer.orderedDrink
              ? `Đã giao cơm cho ${customer.persona.name}, nhưng thiếu ${DRINK_CATALOG[customer.orderedDrink].name} nên giảm nhẹ tip!`
              : `Giao chuẩn đơn ${customer.persona.name}! Thu ${formatVND(orderPrice)} + Tip ${formatVND(tip)}.`,
      },
    });
  },

  claimDailyQuest: (questId) => {
    const state = get();
    const quest = state.dailyQuests.find((q) => q.id === questId);
    if (!quest || !quest.completed || quest.claimed || quest.failed) return;

    const nextQuests = state.dailyQuests.map((q) =>
      q.id === questId ? { ...q, claimed: true } : q,
    );
    const prog = applyProgressionPatch(
      {
        ownerLevel: state.ownerLevel,
        ownerXp: state.ownerXp,
        cash: state.cash + quest.rewardCash,
        inventory: state.inventory,
        giftInventory: state.giftInventory,
        dailyQuests: nextQuests,
        burntPorkToday: state.burntPorkToday,
        careerStats: state.careerStats,
        unlockedAchievements: state.unlockedAchievements,
        achievementToasts: state.achievementToasts,
        pendingLevelUpRewards: state.pendingLevelUpRewards,
      },
      {
        xpGained: quest.rewardXp,
        currentCash: state.cash + quest.rewardCash,
      },
    );

    soundEngine.playUpgradeOrSummary();
    set({
      cash: prog.cash,
      inventory: prog.inventory,
      giftInventory: prog.giftInventory,
      ownerLevel: prog.ownerLevel,
      ownerXp: prog.ownerXp,
      dailyQuests: prog.dailyQuests,
      careerStats: prog.careerStats,
      unlockedAchievements: prog.unlockedAchievements,
      achievementToasts: prog.achievementToasts,
      pendingLevelUpRewards: prog.pendingLevelUpRewards,
      feedback: {
        id: nextFeedbackId++,
        tone: 'success',
        message: `Hoàn thành nhiệm vụ "${quest.title}": +${formatVND(quest.rewardCash)} & +${quest.rewardXp} XP!`,
      },
    });
    saveGameToStorage(get());
  },

  claimAchievement: (achievementId) => {
    const state = get();
    if (!state.unlockedAchievements.includes(achievementId)) return;
    if (state.claimedAchievements.includes(achievementId)) return;
    const def = ACHIEVEMENT_MAP[achievementId];
    if (!def) return;

    const nextClaimed = [...state.claimedAchievements, achievementId];
    const nextGifts = { ...state.giftInventory };
    if (def.rewardFurniture) {
      const fid = def.rewardFurniture.id;
      nextGifts[fid] = (nextGifts[fid] ?? 0) + def.rewardFurniture.quantity;
    }

    const nextRep = def.rewardReputation
      ? Math.min(
          ECONOMY_CONFIG.maxReputation,
          Number((state.reputation + def.rewardReputation).toFixed(2)),
        )
      : state.reputation;

    const prog = applyProgressionPatch(
      {
        ownerLevel: state.ownerLevel,
        ownerXp: state.ownerXp,
        cash: state.cash + def.rewardCash,
        inventory: state.inventory,
        giftInventory: nextGifts,
        dailyQuests: state.dailyQuests,
        burntPorkToday: state.burntPorkToday,
        careerStats: state.careerStats,
        unlockedAchievements: state.unlockedAchievements,
        achievementToasts: state.achievementToasts,
        pendingLevelUpRewards: state.pendingLevelUpRewards,
      },
      {
        xpGained: def.rewardXp,
        currentCash: state.cash + def.rewardCash,
      },
    );

    soundEngine.playUpgradeOrSummary();
    set({
      cash: prog.cash,
      reputation: nextRep,
      inventory: prog.inventory,
      giftInventory: prog.giftInventory,
      ownerLevel: prog.ownerLevel,
      ownerXp: prog.ownerXp,
      dailyQuests: prog.dailyQuests,
      careerStats: prog.careerStats,
      unlockedAchievements: prog.unlockedAchievements,
      claimedAchievements: nextClaimed,
      achievementToasts: prog.achievementToasts,
      pendingLevelUpRewards: prog.pendingLevelUpRewards,
      feedback: {
        id: nextFeedbackId++,
        tone: 'success',
        message: `Nhận thành tích "${def.title}": +${formatVND(def.rewardCash)}${def.rewardXp > 0 ? ` · +${def.rewardXp} XP` : ''}${def.rewardFurniture ? ` · Tặng ${def.rewardFurniture.name}` : ''}!`,
      },
    });
    saveGameToStorage(get());
  },

  claimDailyReward: (todayOverride) => {
    const state = get();
    const todayKey = todayOverride ?? getLocalDateKey();
    const evaluation = evaluateDailyLoginStatus(state.dailyLogin, todayKey);
    if (!evaluation.canClaimToday) return null;

    const claimedDay = evaluation.nextClaimDay;
    const reward = getDailyRewardForDay(claimedDay);

    let nextShields = state.dailyLogin.freezeShields;
    if (evaluation.willConsumeShield) {
      nextShields = Math.max(0, nextShields - 1);
    }
    let shieldGranted = false;
    if (reward.grantsShield && nextShields < MAX_FREEZE_SHIELDS) {
      nextShields = Math.min(MAX_FREEZE_SHIELDS, nextShields + 1);
      shieldGranted = true;
    }

    let cashGained = reward.cash;
    let xpGained = reward.xp;
    let unlockedSkinId: CatSkinId | null = null;
    let fallbackUsed = false;
    const nextUnlockedSkins = [...state.unlockedCatSkins];

    if (reward.isWeeklySkinReward) {
      const picked = pickFreeRewardCatSkin(nextUnlockedSkins);
      if (picked) {
        unlockedSkinId = picked;
        nextUnlockedSkins.push(picked);
      } else {
        fallbackUsed = true;
        cashGained += reward.fallbackCash;
        xpGained += reward.fallbackXp;
      }
    }

    let grantedMilestone: DailyMilestoneBonus | null = null;
    const nextClaimedMilestones = [...state.dailyLogin.claimedMilestones];
    if (reward.milestone && !nextClaimedMilestones.includes(reward.milestone.day)) {
      grantedMilestone = reward.milestone;
      cashGained += reward.milestone.cash;
      xpGained += reward.milestone.xp;
      nextClaimedMilestones.push(reward.milestone.day);
      nextClaimedMilestones.sort((a, b) => a - b);
    }

    const nextInventory: InventoryMap = { ...state.inventory };
    const ingredientsAdded: Partial<Record<IngredientId, number>> = {};
    if (reward.ingredients) {
      for (const [k, qty] of Object.entries(reward.ingredients)) {
        const id = k as IngredientId;
        const add = qty ?? 0;
        if (add > 0) {
          nextInventory[id] = (nextInventory[id] ?? 0) + add;
          ingredientsAdded[id] = add;
        }
      }
    }

    const nextDrinkInventory: DrinkInventoryMap = { ...state.drinkInventory };
    const drinksAdded: Partial<Record<DrinkId, number>> = {};
    if (reward.drinks) {
      for (const [k, qty] of Object.entries(reward.drinks)) {
        const id = k as DrinkId;
        const add = qty ?? 0;
        if (add > 0) {
          nextDrinkInventory[id] = (nextDrinkInventory[id] ?? 0) + add;
          drinksAdded[id] = add;
        }
      }
    }

    const prog = applyProgressionPatch(
      {
        ownerLevel: state.ownerLevel,
        ownerXp: state.ownerXp,
        cash: state.cash + cashGained,
        inventory: nextInventory,
        giftInventory: state.giftInventory,
        dailyQuests: state.dailyQuests,
        burntPorkToday: state.burntPorkToday,
        careerStats: state.careerStats,
        unlockedAchievements: state.unlockedAchievements,
        achievementToasts: state.achievementToasts,
        pendingLevelUpRewards: state.pendingLevelUpRewards,
      },
      {
        xpGained,
        currentCash: state.cash + cashGained,
      },
    );

    const nextDailyLogin: DailyLoginState = {
      currentStreak: claimedDay,
      bestStreak: Math.max(state.dailyLogin.bestStreak, claimedDay),
      totalClaimedDays: state.dailyLogin.totalClaimedDays + 1,
      lastClaimDate: todayKey,
      freezeShields: nextShields,
      claimedMilestones: nextClaimedMilestones,
    };

    const skinName = unlockedSkinId ? CAT_SKIN_MAP[unlockedSkinId]?.name : null;
    const rewardParts: string[] = [];
    if (cashGained > 0) rewardParts.push(`+${formatVND(cashGained)}`);
    if (xpGained > 0) rewardParts.push(`+${xpGained} XP`);
    if (skinName) rewardParts.push(`Mèo ${skinName}`);
    if (Object.keys(ingredientsAdded).length > 0) rewardParts.push('Gói nguyên liệu');
    if (shieldGranted) rewardParts.push('+1 🛡️ Khiên');

    const shieldPrefix = evaluation.shieldSavedStreak
      ? `🛡️ Khiên cứu chuỗi ${evaluation.shieldSavedStreak} ngày! `
      : '';

    soundEngine.playUpgradeOrSummary();
    set({
      cash: prog.cash,
      inventory: prog.inventory,
      drinkInventory: nextDrinkInventory,
      giftInventory: prog.giftInventory,
      ownerLevel: prog.ownerLevel,
      ownerXp: prog.ownerXp,
      dailyQuests: prog.dailyQuests,
      careerStats: prog.careerStats,
      unlockedAchievements: prog.unlockedAchievements,
      achievementToasts: prog.achievementToasts,
      pendingLevelUpRewards: prog.pendingLevelUpRewards,
      unlockedCatSkins: nextUnlockedSkins,
      dailyLogin: nextDailyLogin,
      feedback: {
        id: nextFeedbackId++,
        tone: 'success',
        message: `${shieldPrefix}Điểm danh Ngày ${claimedDay}: ${rewardParts.join(' · ')}!`,
      },
    });

    saveGameToStorage(get());
    void get().syncCloudNow();

    return {
      claimedDay,
      weekNumber: reward.weekNumber,
      multiplier: reward.multiplier,
      cashGained,
      xpGained,
      ingredientsAdded,
      drinksAdded,
      unlockedSkinId,
      fallbackUsed,
      shieldConsumed: evaluation.willConsumeShield,
      shieldSavedStreak: evaluation.shieldSavedStreak,
      shieldGranted,
      milestone: grantedMilestone,
      newStreak: nextDailyLogin.currentStreak,
      bestStreak: nextDailyLogin.bestStreak,
      freezeShields: nextDailyLogin.freezeShields,
    };
  },

  dismissLevelUpModal: () => {
    set({ pendingLevelUpRewards: [] });
  },

  dismissAchievementToast: (toastId) => {
    set((state) => ({
      achievementToasts: state.achievementToasts.filter((t) => t.id !== toastId),
    }));
  },

  petFatDog: () => {
    const state = get();
    soundEngine.playDogBark();
    const quote =
      FAT_DOG_BARK_LINES[Math.floor(Math.random() * FAT_DOG_BARK_LINES.length)];
    spawnParticleBurst(
      state.particles,
      state.fatDog.x,
      state.fatDog.y - 0.35,
      'heart',
      7,
      '#FB7185',
    );
    pushFloatingText(
      state.floatingTexts,
      '❤️ Gâu gâu!',
      state.fatDog.x,
      state.fatDog.y - 0.55,
      '#FB7185',
      quote,
    );
    set({
      fatDog: {
        ...state.fatDog,
        barkTimer: 3.4,
        barkText: quote,
      },
    });
  },

  petCat: (targetId) => {
    const state = get();
    const quote =
      CAT_PET_LINES[Math.floor(Math.random() * CAT_PET_LINES.length)];

    if (targetId === 'owner-cat') {
      soundEngine.playCatMeow(1.0);
      spawnParticleBurst(
        state.particles,
        state.ownerCat.x,
        state.ownerCat.y - 0.35,
        'heart',
        6,
        '#FF7597',
      );
      spawnParticleBurst(
        state.particles,
        state.ownerCat.x,
        state.ownerCat.y - 0.3,
        'petal',
        5,
        '#FBCFE8',
      );
      set({
        ownerCat: {
          ...state.ownerCat,
          loveTimer: 2.5,
          petBounce: 1.0,
          idleSleepTimer: 0,
          bubbleText: quote,
          bubbleTimer: 2.6,
        },
      });
      return;
    }

    const idx = state.staff.findIndex((s) => s.id === targetId);
    if (idx === -1) return;
    const target = state.staff[idx];
    soundEngine.playCatMeow(1.08 + (idx % 3) * 0.05);
    spawnParticleBurst(
      state.particles,
      target.x,
      target.y - 0.35,
      'heart',
      6,
      '#FF7597',
    );
    spawnParticleBurst(
      state.particles,
      target.x,
      target.y - 0.3,
      'petal',
      5,
      '#FBCFE8',
    );
    const nextStaff = state.staff.map((m, i) =>
      i === idx
        ? {
            ...m,
            loveTimer: 2.5,
            petBounce: 1.0,
            idleSleepTimer: 0,
            bubbleText: quote,
            bubbleTimer: 2.6,
          }
        : m,
    );
    set({ staff: nextStaff });
  },

  unlockCatSkin: (skinId) => {
    const state = get();
    if (!(skinId in CAT_SKIN_MAP)) return false;
    const def = CAT_SKIN_MAP[skinId as keyof typeof CAT_SKIN_MAP];
    if (state.unlockedCatSkins.includes(skinId)) return true;

    if (state.cash < def.cost) {
      soundEngine.playError();
      set({
        feedback: {
          id: nextFeedbackId++,
          tone: 'error',
          message: `Chưa đủ vốn mở khóa skin ${def.name} (cần ${formatVND(def.cost)}).`,
        },
      });
      return false;
    }

    soundEngine.playUpgradeOrSummary();
    set({
      cash: state.cash - def.cost,
      unlockedCatSkins: [...state.unlockedCatSkins, skinId],
      feedback: {
        id: nextFeedbackId++,
        tone: 'success',
        message: `Đã mở khóa vĩnh viễn skin ${def.name}!`,
      },
    });
    saveGameToStorage(get());
    void get().syncCloudNow();
    return true;
  },

  equipCatSkin: (targetId, skinId) => {
    const state = get();
    if (!(skinId in CAT_SKIN_MAP)) return;
    if (!state.unlockedCatSkins.includes(skinId)) {
      soundEngine.playError();
      return;
    }

    const def = CAT_SKIN_MAP[skinId as keyof typeof CAT_SKIN_MAP];
    soundEngine.playPop(620);

    if (targetId === 'owner') {
      set({
        ownerCatSkinId: skinId,
        ownerCat: {
          ...state.ownerCat,
          skinId,
          happyTimer: 1.4,
        },
        feedback: {
          id: nextFeedbackId++,
          tone: 'success',
          message: `Mèo Chủ Quán đã thay ngoại trang: ${def.name}!`,
        },
      });
      saveGameToStorage(get());
      void get().syncCloudNow();
      return;
    }

    const exists = state.staff.some((s) => s.id === targetId);
    if (!exists) return;
    const nextStaff = state.staff.map((s) =>
      s.id === targetId ? { ...s, skinId, happyTimer: 1.4 } : s,
    );
    set({
      staff: nextStaff,
      branches: snapshotActiveBranch(state, { staff: nextStaff }),
      feedback: {
        id: nextFeedbackId++,
        tone: 'success',
        message: `Đã đổi ngoại trang nhân viên thành ${def.name}!`,
      },
    });
    saveGameToStorage(get());
    void get().syncCloudNow();
  },

  unlockOutfit: (outfitId) => {
    const state = get();
    const def = CAT_OUTFIT_MAP[outfitId];
    if (!def) return false;
    if (state.unlockedOutfits.includes(outfitId)) return true;

    if (state.cash < def.price) {
      soundEngine.playError();
      set({
        feedback: {
          id: nextFeedbackId++,
          tone: 'error',
          message: `Chưa đủ vốn mua ${def.name} (cần ${formatVND(def.price)}).`,
        },
      });
      return false;
    }

    soundEngine.playUpgradeOrSummary();
    set({
      cash: state.cash - def.price,
      unlockedOutfits: [...state.unlockedOutfits, outfitId],
      feedback: {
        id: nextFeedbackId++,
        tone: 'success',
        message: `Đã mở khóa ${def.emoji} ${def.name}!`,
      },
    });
    saveGameToStorage(get());
    void get().syncCloudNow();
    return true;
  },

  equipOutfit: (targetId, slot, outfitId) => {
    const state = get();
    if (outfitId !== null) {
      const def = CAT_OUTFIT_MAP[outfitId];
      if (!def || def.slot !== slot) return;
      if (!state.unlockedOutfits.includes(outfitId)) {
        soundEngine.playError();
        return;
      }
    }

    soundEngine.playPop(660);

    if (targetId === 'owner') {
      const nextOwnerOutfit: EquippedCatOutfit = {
        ...state.ownerOutfit,
        [slot]: outfitId,
      };
      set({
        ownerOutfit: nextOwnerOutfit,
        ownerCat: {
          ...state.ownerCat,
          happyTimer: 1.4,
        },
      });
      saveGameToStorage(get());
      void get().syncCloudNow();
      return;
    }

    const exists = state.staff.some((s) => s.id === targetId);
    if (!exists) return;
    const nextStaff = state.staff.map((s) =>
      s.id === targetId
        ? {
            ...s,
            outfit: {
              ...(s.outfit ?? createEmptyEquippedOutfit()),
              [slot]: outfitId,
            },
            happyTimer: 1.4,
          }
        : s,
    );
    set({
      staff: nextStaff,
      branches: snapshotActiveBranch(state, { staff: nextStaff }),
    });
    saveGameToStorage(get());
    void get().syncCloudNow();
  },

  clearOutfit: (targetId) => {
    const state = get();
    const empty = createEmptyEquippedOutfit();
    soundEngine.playPop(500);

    if (targetId === 'owner') {
      set({ ownerOutfit: empty });
      saveGameToStorage(get());
      void get().syncCloudNow();
      return;
    }

    const exists = state.staff.some((s) => s.id === targetId);
    if (!exists) return;
    const nextStaff = state.staff.map((s) =>
      s.id === targetId ? { ...s, outfit: empty } : s,
    );
    set({
      staff: nextStaff,
      branches: snapshotActiveBranch(state, { staff: nextStaff }),
    });
    saveGameToStorage(get());
    void get().syncCloudNow();
  },

  randomizeOutfit: (targetId) => {
    const state = get();
    const picked = pickRandomEquippedOutfit(state.unlockedOutfits);
    soundEngine.playPop(720);

    if (targetId === 'owner') {
      set({
        ownerOutfit: picked,
        ownerCat: { ...state.ownerCat, happyTimer: 1.6 },
      });
      saveGameToStorage(get());
      void get().syncCloudNow();
      return;
    }

    const exists = state.staff.some((s) => s.id === targetId);
    if (!exists) return;
    const nextStaff = state.staff.map((s) =>
      s.id === targetId ? { ...s, outfit: picked, happyTimer: 1.6 } : s,
    );
    set({
      staff: nextStaff,
      branches: snapshotActiveBranch(state, { staff: nextStaff }),
    });
    saveGameToStorage(get());
    void get().syncCloudNow();
  },

  setShopName: (name) => {
    const clean = name.trim().slice(0, 40) || 'Cơm Tấm Sài Gòn';
    const currentUser = get().cloudUser;
    set({
      shopName: clean,
      cloudUser: currentUser ? { ...currentUser, shopName: clean } : null,
    });
    saveGameToStorage(get());
    void get().syncCloudNow();
  },

  setCloudUser: (user) => {
    if (!user) {
      set({ cloudUser: null, isGuestMode: true, cloudSyncStatus: 'idle' });
      return;
    }
    const clean = user.shopName.trim().slice(0, 40) || get().shopName;
    set({
      cloudUser: { ...user, shopName: clean },
      shopName: clean,
      isGuestMode: false,
      cloudSyncStatus: 'synced',
    });
    saveGameToStorage(get());
  },

  enterGuestMode: (shopName) => {
    const clean = (shopName ?? get().shopName).trim().slice(0, 40) || 'Quán Khách Sài Gòn';
    set({
      isGuestMode: true,
      shopName: clean,
    });
    saveGameToStorage(get());
  },

  syncCloudNow: async () => {
    const state = get();
    if (!state.cloudUser) return false;
    set({ cloudSyncStatus: 'syncing' });
    const payload = buildSavePayload(get());
    const res = await upsertCloudProgress(state.cloudUser, payload);
    set({ cloudSyncStatus: res.ok ? 'synced' : 'error' });
    return res.ok;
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

    const nextEvent = rollDailyEvent(nextDay);
    const nextPrices = generateMorningMarketPrices(nextEvent.porkPriceMultiplier);

    // Decrement daily campaign durations
    const nextCampaigns = state.activeCampaigns
      .map((c) => ({ ...c, remainingDays: c.remainingDays - 1 }))
      .filter((c) => c.remainingDays > 0);
    const nextMarketing = computeMarketingEffects(nextCampaigns, state.brandUpgrades);

    // Apply reviewer boost for today (then reset nextDayReviewerBoost)
    const reviewerCarryBoost = state.nextDayReviewerBoost;
    if (reviewerCarryBoost > 0) {
      nextMarketing.customerBonus += reviewerCarryBoost;
    }

    const resetGrills = state.grills.map((g) => ({
      ...g,
      status: 'empty' as GrillStatus,
      isAboutToBurn: false,
      progress: 0,
      pulse: 0,
    }));
    const maxCap = getWarmingTrayCapacity(
      state.upgrades,
      state.furniture,
      state.warmingTrayLevel,
    );
    const nextSpecialCombo = recomputeSpecialCombo(
      state.shopEffects,
      state.expansionLevel,
      nextMarketing,
      state.reputation,
      state.activeBranchId,
    );

    const counter = state.fixtures.find((f) => f.type === 'counter');
    const firstGrill = resetGrills[0];
    const resetStaff = getStaffHomePositions({
      staff: state.staff,
      counterPos: counter ? { x: counter.x, y: counter.y } : { x: 1, y: 1 },
      grillPos: firstGrill ? { x: firstGrill.x, y: firstGrill.y } : { x: 6, y: 1 },
      pathGrid: state.pathGrid,
    });

    set({
      phase: 'MORNING_PREP',
      buildMode: true,
      buildRotation: 0,
      placingFurnitureId: null,
      selectedFurnitureId: null,
      movingFurnitureId: null,
      day: nextDay,
      grills: resetGrills,
      tables: state.tables.map((t) =>
        t.hasDirtyDishes ? { ...t, hasDirtyDishes: false } : t,
      ),
      staff: resetStaff,
      ...buildShopMascots(state.fixtures, state.pathGrid, state.ownerCatSkinId),
      readyPlates: [],
      warmingTrayCount: Math.min(maxCap, 1),
      activeCampaigns: nextCampaigns,
      marketingEffects: nextMarketing,
      specialComboChance: nextSpecialCombo,
      dailyEvent: nextEvent,
      isPowerOutageActive: false,
      marketPrices: nextPrices,
      nextDayReviewerBoost: 0,
      reviewersSpawnedInCycle: nextDay % 2 === 1 ? 0 : state.reviewersSpawnedInCycle,
      gameMinutes: ECONOMY_CONFIG.prepStartMinute,
      displayMinute: ECONOMY_CONFIG.prepStartMinute,
      peakLabel: null,
      customers: [],
      floatingTexts: [],
      particles: [],
      selectedCustomerId: null,
      lockedOrderId: null,
      plateDraft: ['com'],
      drinkDraft: null,
      spawnTimer: 1.5,
      cameraShake: 0,
      hitstopTimer: 0,
      dailyQuests: rollDailyQuests(nextDay, state.ownerLevel),
      burntPorkToday: 0,
      dayStats: createInitialDayStats(
        state.cash,
        state.reputation,
        state.expansionLevel,
        state.activeBranchId,
      ),
      feedback: {
        id: nextFeedbackId++,
        tone: nextEvent.tone === 'danger' ? 'warning' : 'info',
        message: `Ngày ${nextDay} (05:30) · ${nextEvent.title}: ${nextEvent.headline}`,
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

    // Animate Owner Cat (always active A* patrolling & reacting) & 50kg Fat Dog Mascot
    {
      const cat = state.ownerCat;
      if (cat.actionAnimTimer > 0) {
        cat.actionAnimTimer = Math.max(0, cat.actionAnimTimer - rawDt);
      }
      if (cat.happyTimer > 0) {
        cat.happyTimer = Math.max(0, cat.happyTimer - rawDt);
      }
      if (cat.loveTimer > 0) {
        cat.loveTimer = Math.max(0, cat.loveTimer - rawDt);
      }
      if (cat.petBounce > 0) {
        cat.petBounce = Math.max(0, cat.petBounce - rawDt * 2.1);
      }
      if (cat.bubbleTimer > 0) {
        cat.bubbleTimer = Math.max(0, cat.bubbleTimer - rawDt);
        if (cat.bubbleTimer <= 0) {
          cat.bubbleText = null;
        }
      }
      const hasWaitingCustomers = state.customers.some(
        (c) => c.status === 'seated' && !c.inDelivery,
      );
      if (
        !hasWaitingCustomers &&
        cat.task === 'PATROL' &&
        cat.pathIndex >= cat.path.length &&
        cat.loveTimer <= 0 &&
        cat.happyTimer <= 0
      ) {
        cat.idleSleepTimer += rawDt;
      } else {
        cat.idleSleepTimer = 0;
      }

      for (const sm of state.staff) {
        if (sm.loveTimer > 0) {
          sm.loveTimer = Math.max(0, sm.loveTimer - rawDt);
        }
        if (sm.petBounce > 0) {
          sm.petBounce = Math.max(0, sm.petBounce - rawDt * 2.1);
        }
        if (sm.bubbleTimer > 0) {
          sm.bubbleTimer = Math.max(0, sm.bubbleTimer - rawDt);
          if (sm.bubbleTimer <= 0) {
            sm.bubbleText = null;
          }
        }
        const staffIdle =
          sm.fsmState === 'IDLE' &&
          sm.pathIndex >= sm.path.length &&
          !hasWaitingCustomers &&
          sm.loveTimer <= 0 &&
          sm.happyTimer <= 0;
        if (staffIdle) {
          sm.idleSleepTimer += rawDt;
        } else {
          sm.idleSleepTimer = 0;
        }
      }
      const catTarget = cat.path[cat.pathIndex];
      if (catTarget) {
        const dx = catTarget.x - cat.x;
        const dy = catTarget.y - cat.y;
        const dist = Math.hypot(dx, dy);
        const speedMult = cat.task === 'PATROL' ? 1.85 : 3.9;
        const step = rawDt * speedMult;
        cat.walkPhase += rawDt * (cat.task === 'PATROL' ? 9 : 15);
        if (dist <= step) {
          cat.x = catTarget.x;
          cat.y = catTarget.y;
          cat.pathIndex += 1;
        } else {
          cat.x += (dx / dist) * step;
          cat.y += (dy / dist) * step;
        }
      } else {
        if (cat.carryingItems || cat.carryingDrink) {
          cat.carryingItems = null;
          cat.carryingDrink = null;
        }
        cat.waitTimer -= rawDt;
        if (cat.waitTimer <= 0) {
          const counter = state.fixtures.find((f) => f.type === 'counter');
          const firstGrill = state.grills[0];
          const door = state.fixtures.find((f) => f.type === 'door');
          const patrolPool: GridPoint[] = [
            { x: cat.homeX, y: cat.homeY },
            counter
              ? { x: Math.floor(counter.x + 1), y: Math.min(state.gridHeight - 1, Math.floor(counter.y + 2)) }
              : { x: 2, y: 3 },
            firstGrill
              ? { x: Math.floor(firstGrill.x), y: Math.min(state.gridHeight - 1, Math.floor(firstGrill.y + 2)) }
              : { x: 6, y: 3 },
            door
              ? { x: Math.floor(door.x), y: Math.max(2, Math.floor(door.y - 1)) }
              : { x: Math.floor(state.gridWidth / 2), y: state.gridHeight - 2 },
            ...state.tables.map((t) => ({
              x: Math.floor(t.seatX),
              y: Math.floor(t.seatY),
            })),
          ];
          const nextPt = pickWalkableSpot(
            state.pathGrid,
            [patrolPool[Math.floor(Math.random() * patrolPool.length)]],
          );
          cat.task = 'PATROL';
          cat.targetX = nextPt.x;
          cat.targetY = nextPt.y;
          cat.path = buildStaffWaypoints(
            state.pathGrid,
            { x: cat.x, y: cat.y },
            nextPt,
          );
          cat.pathIndex = 0;
          cat.waitTimer = 1.0 + Math.random() * 1.4;
        }
      }

      const dog = state.fatDog;
      if (dog.barkTimer > 0) {
        dog.barkTimer = Math.max(0, dog.barkTimer - rawDt);
        if (dog.barkTimer <= 0) {
          dog.barkText = null;
        }
      }
      if (dog.state === 'LYING') {
        dog.idleTimer -= rawDt;
        if (dog.idleTimer <= 0) {
          const nextSpot = pickWalkableSpot(state.pathGrid);
          const dogPath = buildStaffWaypoints(
            state.pathGrid,
            { x: dog.x, y: dog.y },
            nextSpot,
          );
          dog.targetX = nextSpot.x;
          dog.targetY = nextSpot.y;
          dog.path = dogPath;
          dog.pathIndex = 0;
          dog.state = 'WALKING';
        }
      } else {
        const waypoint = dog.path[dog.pathIndex];
        if (waypoint) {
          const dx = waypoint.x - dog.x;
          const dy = waypoint.y - dog.y;
          const dist = Math.hypot(dx, dy);
          const waddle = rawDt * 1.25;
          dog.walkPhase += rawDt * 8;
          if (dist <= waddle) {
            dog.x = waypoint.x;
            dog.y = waypoint.y;
            dog.pathIndex += 1;
          } else {
            dog.x += (dx / dist) * waddle;
            dog.y += (dy / dist) * waddle;
          }
        } else {
          dog.state = 'LYING';
          dog.idleTimer = 25 + Math.random() * 15;
        }
      }
    }

    if (state.phase !== 'PLAYING') return;

    const dt = rawDt * state.speed;
    let needsReactSync = false;
    let tablesMutated = false;
    let readyPlatesMutated = false;
    let nextSelectedId = state.selectedCustomerId;
    let nextLockedId = state.lockedOrderId;
    let resetDraftOnLeave = false;
    let leaveFeedbackMsg: string | null = null;
    let nextReputation = state.reputation;
    let dayStatsMutated = false;
    const nextDayStats = { ...state.dayStats };
    let cashDelta = 0;
    let nextReviewerBoost = state.nextDayReviewerBoost;
    let nextTrayCount = state.warmingTrayCount;
    let nextInventory = state.inventory;
    let inventoryMutated = false;
    let nextDrinkInventory = state.drinkInventory;
    let drinkInventoryMutated = false;
    let simXp = 0;
    let simPlates = 0;
    let simGolden = 0;
    let simDrinks = 0;
    let simCleaned = 0;
    let simRevenue = 0;
    let simBurnt = 0;
    let simSpecial = 0;
    let simShippers = 0;

    // 1. Advance Game Clock & check Power Outage window
    if (state.gameMinutes < ECONOMY_CONFIG.dayEndMinute) {
      state.gameMinutes = Math.min(
        ECONOMY_CONFIG.dayEndMinute,
        state.gameMinutes + dt * ECONOMY_CONFIG.gameMinutesPerRealSec,
      );
      const roundedMin = Math.floor(state.gameMinutes);
      if (roundedMin !== state.displayMinute) {
        state.displayMinute = roundedMin;
        state.peakLabel = getActivePeakPeriod(roundedMin);
        const outageNow = isMinuteInPowerOutage(
          state.dailyEvent,
          roundedMin,
          state.hasGenerator,
        );
        if (outageNow !== state.isPowerOutageActive) {
          state.isPowerOutageActive = outageNow;
          pushFloatingText(
            state.floatingTexts,
            outageNow ? 'Mất điện!' : 'Có điện lại!',
            state.gridWidth / 2,
            state.gridHeight / 2,
            outageNow ? '#F87171' : '#6EE7B7',
            outageNow ? 'Quạt/Máy lạnh tạm ngưng' : 'Quạt/Máy lạnh chạy lại',
          );
        }
        needsReactSync = true;
      }
    }

    // 2. Update Charcoal Grill Slots + About-To-Burn Warning (80-99%) + Staff AI
    const goldenWindow = getGoldenWindow(state.upgrades);
    const aboutToBurnThreshold = state.upgrades.includes('honey_marinade')
      ? ECONOMY_CONFIG.grillZones.honeyAboutToBurnStart
      : ECONOMY_CONFIG.grillZones.defaultAboutToBurnStart;
    const isTutorialProtection = state.tutorialActive && state.day === 1;
    let tutorialStepOverride = state.tutorialStep;
    const cookRate =
      ECONOMY_CONFIG.grillZones.baseCookRatePerSec *
      (state.upgrades.includes('charcoal_fan') ? 1.25 : 1.0);

    for (let i = 0; i < state.grills.length; i++) {
      const grill = state.grills[i];
      if (grill.pulse > 0) {
        grill.pulse = Math.max(0, grill.pulse - rawDt * 4.5);
      }
      if (grill.status === 'empty') {
        grill.isAboutToBurn = false;
        continue;
      }

      const smokeFrequency =
        grill.status === 'burnt' ? 11 : grill.isAboutToBurn ? 9.5 : 4.2;
      if (Math.random() < rawDt * smokeFrequency) {
        const smokeColor =
          grill.status === 'burnt'
            ? '#3F3A36'
            : grill.isAboutToBurn
              ? Math.random() < 0.55
                ? '#EA580C'
                : '#57534E'
              : '#F3ECE2';
        spawnParticleBurst(
          state.particles,
          grill.x + 0.5,
          grill.y + 0.4,
          'smoke',
          grill.isAboutToBurn ? 2 : 1,
          smokeColor,
        );
      }
      if (Math.random() < rawDt * (grill.isAboutToBurn ? 4.5 : 2.5)) {
        spawnParticleBurst(state.particles, grill.x + 0.5, grill.y + 0.6, 'spark', 1, '#FB923C');
      }

      if (grill.progress < 100) {
        if (isTutorialProtection && grill.progress >= goldenWindow.start) {
          grill.progress = Math.min(
            aboutToBurnThreshold - 2,
            grill.progress + dt * cookRate * 0.25,
          );
        } else {
          grill.progress = Math.min(100, grill.progress + dt * cookRate);
        }
      }

      const prevStatus = grill.status;
      const prevAboutToBurn = Boolean(grill.isAboutToBurn);
      if (grill.progress >= 100) {
        grill.status = 'burnt';
        grill.isAboutToBurn = false;
      } else if (grill.progress >= goldenWindow.start) {
        grill.status = 'golden';
        grill.isAboutToBurn = grill.progress >= aboutToBurnThreshold;
      } else {
        grill.status = 'raw';
        grill.isAboutToBurn = false;
      }

      if (grill.isAboutToBurn && !prevAboutToBurn) {
        grill.pulse = 1;
        needsReactSync = true;
        soundEngine.playAboutToBurnWarning();
        pushFloatingText(
          state.floatingTexts,
          '🔥 Sắp cháy!',
          grill.x + 0.5,
          grill.y + 0.05,
          '#FB923C',
        );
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
          simBurnt += 1;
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

    // 2b. Staff AI Tick: Assistant Chef + A* Waiter FSM
    const maxTrayCap = getWarmingTrayCapacity(
      state.upgrades,
      state.furniture,
      state.warmingTrayLevel,
    );
    const door = state.fixtures.find((f) => f.type === 'door');
    const doorX = door ? door.x + door.width / 2 : state.gridWidth / 2;
    const doorY = door ? door.y + 0.45 : state.gridHeight - 0.5;
    const exitX = door ? door.x + door.width / 2 : state.gridWidth / 2;
    const exitY = door ? door.y + 0.65 : state.gridHeight - 0.3;
    const exitTile: GridPoint = {
      x: Math.floor(exitX),
      y: Math.min(state.gridHeight - 1, Math.floor(exitY)),
    };

    const hasJanitor = state.staff.some(
      (s) => normalizeStaffRole(s.role) === 'janitor',
    );

    const moveStaffAlongPath = (
      member: StaffMemberEntity,
      stepSpeed: number,
      animRate: number,
    ): boolean => {
      const wp = member.path[member.pathIndex];
      if (!wp) {
        member.workProgress = 0;
        return true;
      }
      const dx = wp.x - member.x;
      const dy = wp.y - member.y;
      const dist = Math.hypot(dx, dy);
      member.walkPhase += dt * animRate;
      if (dist <= stepSpeed) {
        member.x = wp.x;
        member.y = wp.y;
        member.pathIndex += 1;
      } else {
        member.x += (dx / dist) * stepSpeed;
        member.y += (dy / dist) * stepSpeed;
      }
      member.workProgress =
        member.path.length > 0
          ? Math.min(1, member.pathIndex / member.path.length)
          : 0;
      return false;
    };

    for (const member of state.staff) {
      if (member.happyTimer > 0) {
        member.happyTimer = Math.max(0, member.happyTimer - dt);
      }
      const role = normalizeStaffRole(member.role);

      if (role === 'assistant_chef') {
        const chefCycle = Math.max(0.32, 1.35 - (member.level - 1) * 0.24);
        member.actionCooldown -= dt;
        member.workProgress = Math.max(
          0,
          Math.min(1, 1 - member.actionCooldown / chefCycle),
        );
        if (member.actionCooldown > 0) continue;
        member.actionCooldown = chefCycle;
        member.workProgress = 0;

        // Prioritize picking chops that are about to burn, then golden sweet-spot chops
        const minPick = member.level >= 3 ? 58 : member.level >= 2 ? 62 : 65;
        const goldenSlot =
          state.grills.find((g) => g.isAboutToBurn && g.status === 'golden') ??
          state.grills.find((g) => g.status === 'golden' && g.progress >= minPick);

        if (goldenSlot && nextTrayCount < maxTrayCap) {
          goldenSlot.status = 'empty';
          goldenSlot.isAboutToBurn = false;
          goldenSlot.progress = 0;
          goldenSlot.pulse = 1;
          nextTrayCount += 1;
          simXp += XP_REWARDS.goldenPorkPickup;
          simGolden += 1;
          member.happyTimer = 1.5;
          soundEngine.playPickUpPork();
          spawnParticleBurst(
            state.particles,
            goldenSlot.x + 0.5,
            goldenSlot.y + 0.5,
            'star',
            6,
            '#FCD34D',
          );
          pushFloatingText(
            state.floatingTexts,
            'Đầu bếp gắp!',
            goldenSlot.x + 0.5,
            goldenSlot.y + 0.1,
            '#FDE68A',
          );
          needsReactSync = true;
          continue;
        }

        // Place new raw pork onto empty grill if inventory.suon > 0
        const emptySlot = state.grills.find((g) => g.status === 'empty');
        if (emptySlot && nextInventory.suon > 0) {
          if (!inventoryMutated) {
            nextInventory = { ...nextInventory };
            inventoryMutated = true;
          }
          nextInventory.suon -= 1;
          emptySlot.status = 'raw';
          emptySlot.isAboutToBurn = false;
          emptySlot.progress = 0;
          emptySlot.pulse = 1;
          soundEngine.playSizzle('normal');
          spawnParticleBurst(
            state.particles,
            emptySlot.x + 0.5,
            emptySlot.y + 0.5,
            'smoke',
            4,
            '#F5EFE6',
          );
          needsReactSync = true;
        }
      } else if (role === 'janitor') {
        const janitorSpeed = dt * (4.4 + (member.level - 1) * 0.8);

        if (member.fsmState === 'CLEAN_TABLE') {
          if (moveStaffAlongPath(member, janitorSpeed, 14)) {
            const targetTable = state.tables.find((t) => t.id === member.cleaningTableId);
            if (targetTable && targetTable.hasDirtyDishes) {
              targetTable.hasDirtyDishes = false;
              tablesMutated = true;
              simXp += XP_REWARDS.cleanTable;
              simCleaned += 1;
              member.happyTimer = 1.5;
              const repBonus = 0.03 + (member.level - 1) * 0.01;
              nextReputation = Math.min(
                ECONOMY_CONFIG.maxReputation,
                Number((nextReputation + repBonus).toFixed(2)),
              );
              if (isTutorialProtection && tutorialStepOverride === 5) {
                tutorialStepOverride = 6;
              }
              soundEngine.playCleanTable();
              spawnParticleBurst(
                state.particles,
                targetTable.plateX,
                targetTable.plateY,
                'star',
                9,
                '#38BDF8',
              );
              pushFloatingText(
                state.floatingTexts,
                `Dọn sạch! +${repBonus.toFixed(2)}★`,
                targetTable.plateX,
                targetTable.plateY - 0.35,
                '#38BDF8',
              );
            }
            member.fsmState = 'IDLE';
            member.cleaningTableId = null;
            member.workProgress = 0;
            member.path = buildStaffWaypoints(
              state.pathGrid,
              { x: member.x, y: member.y },
              { x: member.homeX, y: member.homeY },
            );
            member.pathIndex = 0;
            needsReactSync = true;
          }
        } else {
          const claimedTableIds = new Set(
            state.staff
              .filter(
                (s) => s.fsmState === 'CLEAN_TABLE' && s.cleaningTableId,
              )
              .map((s) => s.cleaningTableId as string),
          );
          const dirtyTable = state.tables.find(
            (t) => t.hasDirtyDishes && !claimedTableIds.has(t.id),
          );
          if (dirtyTable) {
            member.fsmState = 'CLEAN_TABLE';
            member.cleaningTableId = dirtyTable.id;
            member.carryingOrderId = null;
            member.carryingItems = null;
            member.carryingDrink = null;
            member.workProgress = 0;
            member.path = buildStaffWaypoints(
              state.pathGrid,
              { x: member.x, y: member.y },
              { x: dirtyTable.seatX, y: dirtyTable.seatY },
            );
            member.pathIndex = 0;
            needsReactSync = true;
            continue;
          }

          moveStaffAlongPath(member, janitorSpeed * 0.85, 10);
        }
      } else {
        // role === 'waiter'
        const waiterSpeed = dt * (4.1 + (member.level - 1) * 0.72);

        const assignQueuedPlateOrHome = () => {
          const nextPlateIdx = state.readyPlates.findIndex((p) =>
            state.customers.some((c) => c.id === p.customerId && c.status === 'seated'),
          );
          if (nextPlateIdx !== -1) {
            const nextPlate = state.readyPlates[nextPlateIdx];
            const nextCust = state.customers.find((c) => c.id === nextPlate.customerId)!;
            state.readyPlates.splice(nextPlateIdx, 1);
            readyPlatesMutated = true;
            member.fsmState = 'SERVE_ORDER';
            member.cleaningTableId = null;
            member.carryingOrderId = nextPlate.customerId;
            member.carryingItems = [...nextPlate.items];
            member.carryingDrink = nextPlate.drink ?? null;
            member.workProgress = 0;
            member.path = buildStaffWaypoints(
              state.pathGrid,
              { x: member.x, y: member.y },
              { x: nextCust.x, y: nextCust.y },
            );
            member.pathIndex = 0;
            return;
          }
          member.fsmState = 'IDLE';
          member.cleaningTableId = null;
          member.carryingOrderId = null;
          member.carryingItems = null;
          member.carryingDrink = null;
          member.workProgress = 0;
          member.path = buildStaffWaypoints(
            state.pathGrid,
            { x: member.x, y: member.y },
            { x: member.homeX, y: member.homeY },
          );
          member.pathIndex = 0;
        };

        if (member.fsmState === 'SERVE_ORDER') {
          if (moveStaffAlongPath(member, waiterSpeed, 13)) {
            const custIdx = state.customers.findIndex(
              (c) => c.id === member.carryingOrderId,
            );
            if (custIdx !== -1 && member.carryingItems) {
              const cust = state.customers[custIdx];
              const draft = member.carryingItems;
              const usedDrink = member.carryingDrink ?? null;
              const rewards = computeServeRewards({
                state,
                customer: cust,
                draft,
                usedDrink,
                currentReputation: nextReputation,
              });
              const {
                orderPrice,
                tip,
                nextRep,
                usesPork,
                hasWantedDrink,
                missingWantedDrink,
                table,
              } = rewards;
              nextReputation = nextRep;
              if (cust.group === 'reviewer') {
                nextReviewerBoost = 0.3;
              }

              cust.status = cust.isTakeout ? 'leaving' : 'eating';
              cust.eatTimer = cust.isTakeout ? 0 : isTutorialProtection ? 1.5 : 4.5;
              cust.servedItems = [...draft];
              cust.servedDrink = hasWantedDrink ? usedDrink : null;
              cust.inDelivery = false;
              if (cust.isTakeout) {
                cust.path = buildCustomerWaypoints(
                  state.pathGrid,
                  { x: cust.x, y: cust.y },
                  exitTile,
                  { x: exitX, y: exitY },
                );
                cust.pathIndex = 0;
              }

              soundEngine.playServeSuccess(usesPork);
              const fx = table ? table.plateX : cust.x;
              const fy = table ? table.plateY : cust.y;
              spawnParticleBurst(state.particles, fx, fy, 'star', 10, '#34D399');
              pushFloatingText(
                state.floatingTexts,
                `+${formatVND(orderPrice + tip)}`,
                fx,
                fy - 0.5,
                '#6EE7B7',
                cust.group === 'reviewer'
                  ? 'Review 5★! +0.4★'
                  : hasWantedDrink
                    ? `Combo Nước · Tip +${formatVND(tip)}`
                    : missingWantedDrink
                      ? `Thiếu nước · Tip +${formatVND(tip)}`
                      : `Phục vụ giao · Tip +${formatVND(tip)}`,
              );

              cashDelta += orderPrice + tip;
              nextDayStats.revenue += orderPrice;
              nextDayStats.tips += tip;
              nextDayStats.servedCount += 1;
              nextDayStats.perfectCount += 1;
              simXp +=
                cust.isSpecialCombo || hasWantedDrink
                  ? XP_REWARDS.serveSpecialOrDrinkBonus
                  : XP_REWARDS.servePlate;
              simPlates += 1;
              if (hasWantedDrink) simDrinks += 1;
              if (cust.isSpecialCombo) simSpecial += 1;
              if (cust.group === 'shipper') simShippers += 1;
              simRevenue += orderPrice;
              member.happyTimer = 1.5;
              dayStatsMutated = true;
            }

            assignQueuedPlateOrHome();
            needsReactSync = true;
          }
        } else if (member.fsmState === 'CLEAN_TABLE') {
          if (moveStaffAlongPath(member, waiterSpeed, 12.5)) {
            const targetTable = state.tables.find((t) => t.id === member.cleaningTableId);
            if (targetTable && targetTable.hasDirtyDishes) {
              targetTable.hasDirtyDishes = false;
              tablesMutated = true;
              simXp += XP_REWARDS.cleanTable;
              simCleaned += 1;
              member.happyTimer = 1.5;
              if (isTutorialProtection && tutorialStepOverride === 5) {
                tutorialStepOverride = 6;
              }
              soundEngine.playCleanTable();
              spawnParticleBurst(
                state.particles,
                targetTable.plateX,
                targetTable.plateY,
                'star',
                8,
                '#38BDF8',
              );
              pushFloatingText(
                state.floatingTexts,
                'Dọn sạch sẽ!',
                targetTable.plateX,
                targetTable.plateY - 0.35,
                '#38BDF8',
              );
            }
            assignQueuedPlateOrHome();
            needsReactSync = true;
          }
        } else {
          // IDLE: Priority 1 = readyPlates
          const nextPlateIdx = state.readyPlates.findIndex((p) =>
            state.customers.some((c) => c.id === p.customerId && c.status === 'seated'),
          );
          if (nextPlateIdx !== -1) {
            assignQueuedPlateOrHome();
            needsReactSync = true;
            continue;
          }

          // Priority 2 (if Lv3+): Auto-assemble & deliver basic orders when stock & warming tray allow
          if (member.level >= 3) {
            const autoCycle = Math.max(0.6, 2.2 - (member.level - 3) * 0.5);
            member.actionCooldown -= dt;
            if (member.actionCooldown <= 0) {
              member.actionCooldown = autoCycle;
              const autoTarget = state.customers.find((c) => {
                if (c.status !== 'seated' || c.inDelivery || c.isSpecialCombo) return false;
                if (c.id === nextLockedId) return false; // Never steal customer player is actively assembling!
                if (c.orderItems.length > 5) return false;
                if (c.orderItems.includes('suon') && nextTrayCount <= 0) return false;
                const req = getRequiredPlateIngredients(c.orderItems);
                return req.every((ing) => nextInventory[ing] > 0);
              });

              if (autoTarget) {
                const req = getRequiredPlateIngredients(autoTarget.orderItems);
                if (!inventoryMutated) {
                  nextInventory = { ...nextInventory };
                  inventoryMutated = true;
                }
                for (const ing of req) nextInventory[ing] -= 1;
                if (autoTarget.orderItems.includes('suon')) nextTrayCount -= 1;

                let autoDrink: DrinkId | null = null;
                if (autoTarget.orderedDrink && nextDrinkInventory[autoTarget.orderedDrink] > 0) {
                  if (!drinkInventoryMutated) {
                    nextDrinkInventory = { ...nextDrinkInventory };
                    drinkInventoryMutated = true;
                  }
                  nextDrinkInventory[autoTarget.orderedDrink] -= 1;
                  autoDrink = autoTarget.orderedDrink;
                }

                autoTarget.inDelivery = true;
                member.fsmState = 'SERVE_ORDER';
                member.cleaningTableId = null;
                member.carryingOrderId = autoTarget.id;
                member.carryingItems = [...autoTarget.orderItems];
                member.carryingDrink = autoDrink;
                member.workProgress = 0;
                member.path = buildStaffWaypoints(
                  state.pathGrid,
                  { x: member.x, y: member.y },
                  { x: autoTarget.x, y: autoTarget.y },
                );
                member.pathIndex = 0;
                needsReactSync = true;
                continue;
              }
            }
          }

          // Fallback cleaning only if no Janitor is hired
          if (!hasJanitor) {
            const claimedTableIds = new Set(
              state.staff
                .filter((s) => s.fsmState === 'CLEAN_TABLE' && s.cleaningTableId)
                .map((s) => s.cleaningTableId as string),
            );
            const dirtyTable = state.tables.find(
              (t) => t.hasDirtyDishes && !claimedTableIds.has(t.id),
            );
            if (dirtyTable) {
              member.fsmState = 'CLEAN_TABLE';
              member.cleaningTableId = dirtyTable.id;
              member.carryingOrderId = null;
              member.carryingItems = null;
              member.carryingDrink = null;
              member.workProgress = 0;
              member.path = buildStaffWaypoints(
                state.pathGrid,
                { x: member.x, y: member.y },
                { x: dirtyTable.seatX, y: dirtyTable.seatY },
              );
              member.pathIndex = 0;
              needsReactSync = true;
              continue;
            }
          }

          moveStaffAlongPath(member, waiterSpeed, 11);
        }
      }
    }

    // 3. Spawn Customers (Dine-in Regular/Office, Shipper, & Food Reviewer)
    const isOpen = state.gameMinutes < ECONOMY_CONFIG.dayEndMinute;
    const isPeak = getActivePeakPeriod(state.gameMinutes) !== null;
    const tierInfo = getExpansionTier(state.expansionLevel);
    const mkt = state.marketingEffects;

    // Calculate effective patience multiplier (fans/AC disabled during power outage!)
    const activeAmenityBonus = state.isPowerOutageActive
      ? 0
      : state.shopEffects.amenityPatienceBonus;
    const patienceMultiplier =
      1 +
      activeAmenityBonus +
      state.shopEffects.ambiancePatienceBonus +
      mkt.patienceBonus +
      (state.upgrades.includes('iced_tea_fan') ? 0.25 : 0);

    if (isOpen) {
      const repFactor = 1 + (nextReputation - 3.0) * 0.12;
      const cabinetFactor = state.upgrades.includes('golden_cabinet') ? 1.2 : 1.0;
      const dayFactor = 1 + Math.min(0.45, (state.day - 1) * 0.1);
      const tableScaleFactor =
        state.tables.length > 3
          ? 1 + Math.min(0.55, (state.tables.length - 3) * 0.12)
          : 1.0;
      const expansionTraffic = 1 + tierInfo.walkInBonus;
      const marketingTraffic = 1 + mkt.customerBonus;
      const branchDef = BRANCHES[state.activeBranchId];
      const isEveningRush = state.gameMinutes >= 17 * 60 + 30;
      const eveningMult =
        isEveningRush && branchDef.eveningPeakTrafficBonus
          ? 1 + branchDef.eveningPeakTrafficBonus
          : 1;
      const dineInTraffic =
        state.dailyEvent.dineInTrafficMultiplier *
        branchDef.trafficMultiplier *
        eveningMult;
      const branchOrderOpts = {
        drinkChanceBonus: branchDef.drinkOrderChanceBonus,
        icedTeaRegularBias: branchDef.icedTeaRegularBias,
      };

      // 3a. Dine-in customers
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        const occupiedTableIds = new Set(
          state.customers
            .filter((c) => !c.isTakeout && c.status !== 'leaving')
            .map((c) => c.tableId),
        );
        const freeTables = state.tables.filter(
          (t) => !occupiedTableIds.has(t.id) && !t.hasDirtyDishes,
        );

        const baseInterval =
          7.0 /
          (repFactor *
            cabinetFactor *
            dayFactor *
            tableScaleFactor *
            expansionTraffic *
            marketingTraffic *
            dineInTraffic);
        const targetInterval = isPeak ? baseInterval * 0.5 : baseInterval;

        if (freeTables.length > 0) {
          const table = freeTables[Math.floor(Math.random() * freeTables.length)];
          const dineInPool = CUSTOMER_PERSONAS.filter(
            (p) => p.group === 'regular' || p.group === 'office',
          );
          const persona =
            dineInPool[Math.floor(Math.random() * dineInPool.length)];
          const order = generateRandomOrder(
            state.day,
            state.specialComboChance,
            persona,
            branchOrderOpts,
          );
          const maxPatience = (isPeak ? 55 : 64) * patienceMultiplier;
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

          state.customers.push({
            id: `cust-${nextEntityId++}`,
            persona,
            group: persona.group,
            tableId: table.id,
            isTakeout: false,
            isSpecialCombo: order.isSpecialCombo,
            inDelivery: false,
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
            orderedDrink: order.drink,
            orderNote: order.note,
            servedItems: null,
            servedDrink: null,
            angry: false,
          });
          soundEngine.playDoorBell();
          needsReactSync = true;
          state.spawnTimer = Math.max(
            1.4,
            targetInterval * (0.82 + Math.random() * 0.36),
          );
        } else {
          state.spawnTimer = 1.4;
        }
      }

      // 3b. Shipper Công Nghệ (does not consume dining tables!)
      const shipperBranchMult =
        branchDef.shipperMultiplier +
        (isPeak ? (branchDef.peakShipperBonus ?? 0) : 0);
      state.shipperSpawnTimer -=
        dt * state.dailyEvent.shipperTrafficMultiplier * shipperBranchMult;
      if (state.shipperSpawnTimer <= 0) {
        const activeShippers = state.customers.filter(
          (c) => c.isTakeout && c.status !== 'leaving',
        );
        const maxShippers = tierInfo.hasTakeoutCounter ? 3 : 2;
        if (activeShippers.length < maxShippers) {
          const shipperPool = CUSTOMER_PERSONAS.filter(
            (p) => p.group === 'shipper',
          );
          const persona =
            shipperPool[Math.floor(Math.random() * shipperPool.length)];
          const spot = getTakeoutSpot(
            state.furniture,
            state.pathGrid,
            state.gridWidth,
            state.gridHeight,
            activeShippers.length,
          );
          const order = generateRandomOrder(
            state.day,
            state.specialComboChance,
            persona,
            branchOrderOpts,
          );
          const maxPatience = 57 * patienceMultiplier;
          const entryPath = buildCustomerWaypoints(
            state.pathGrid,
            { x: doorX, y: doorY },
            spot.spotTile,
            { x: spot.spotX, y: spot.spotY },
          );

          state.customers.push({
            id: `shipper-${nextEntityId++}`,
            persona,
            group: 'shipper',
            tableId: 'takeout',
            isTakeout: true,
            isSpecialCombo: order.isSpecialCombo,
            inDelivery: false,
            status: 'entering',
            x: doorX,
            y: doorY,
            targetX: spot.spotX,
            targetY: spot.spotY,
            path: entryPath,
            pathIndex: 0,
            patience: maxPatience,
            maxPatience,
            patienceTier: 'green',
            eatTimer: 0,
            walkPhase: Math.random() * Math.PI * 2,
            orderItems: order.items,
            orderedDrink: order.drink,
            orderNote: order.note,
            servedItems: null,
            servedDrink: null,
            angry: false,
          });
          soundEngine.playDoorBell();
          needsReactSync = true;
        }
        state.shipperSpawnTimer = Math.max(
          5.0,
          (11.2 - Math.min(3.5, state.day * 0.6)) / (1 + mkt.customerBonus * 0.5),
        );
      }

      // 3c. Food Reviewer (1–2 times per 2 days)
      if (state.reviewersSpawnedInCycle < 2) {
        state.reviewerSpawnTimer -= dt;
        if (state.reviewerSpawnTimer <= 0) {
          const occupiedTableIds = new Set(
            state.customers
              .filter((c) => !c.isTakeout && c.status !== 'leaving')
              .map((c) => c.tableId),
          );
          const freeTables = state.tables.filter(
            (t) => !occupiedTableIds.has(t.id) && !t.hasDirtyDishes,
          );
          const hasReviewerNow = state.customers.some(
            (c) => c.group === 'reviewer' && c.status !== 'leaving',
          );
          if (freeTables.length > 0 && !hasReviewerNow) {
            const table = freeTables[0];
            const persona =
              CUSTOMER_PERSONAS.find((p) => p.group === 'reviewer') ??
              CUSTOMER_PERSONAS[0];
            const order = generateRandomOrder(
              state.day,
              Math.max(0.5, state.specialComboChance),
              persona,
            );
            const maxPatience = 66 * patienceMultiplier;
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

            state.customers.push({
              id: `reviewer-${nextEntityId++}`,
              persona,
              group: 'reviewer',
              tableId: table.id,
              isTakeout: false,
              isSpecialCombo: order.isSpecialCombo,
              inDelivery: false,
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
              orderedDrink: order.drink,
              orderNote: order.note,
              servedItems: null,
              servedDrink: null,
              angry: false,
            });
            state.reviewersSpawnedInCycle += 1;
            soundEngine.playDoorBell();
            pushFloatingText(
              state.floatingTexts,
              'Food Reviewer tới!',
              doorX,
              doorY - 0.5,
              '#F472B6',
              'Cẩn thận đơn này!',
            );
            needsReactSync = true;
          }
          state.reviewerSpawnTimer = 55 + Math.random() * 25;
        }
      }
    }

    // 4. Update Customers (A* movement, patience decay, eating with Cashier speed, leaving)
    const cashierSpeedMult = computeCashierTurnoverMultiplier(state.staff);
    let customerRemoved = false;

    for (let i = state.customers.length - 1; i >= 0; i--) {
      const c = state.customers[i];

      if (c.status === 'entering') {
        const waypoint = c.path[c.pathIndex] ?? { x: c.targetX, y: c.targetY };
        const dx = waypoint.x - c.x;
        const dy = waypoint.y - c.y;
        const dist = Math.hypot(dx, dy);
        const moveStep = dt * (c.isTakeout ? 3.5 : 3.1);
        c.walkPhase += dt * 11;

        if (dist <= moveStep) {
          c.x = waypoint.x;
          c.y = waypoint.y;
          c.pathIndex += 1;
          if (c.pathIndex >= c.path.length) {
            c.x = c.targetX;
            c.y = c.targetY;
            c.status = 'seated';
            // Never auto-switch away from an active locked order
            if (!nextSelectedId && !nextLockedId) {
              nextSelectedId = c.id;
            }
            needsReactSync = true;
          }
        } else {
          c.x += (dx / dist) * moveStep;
          c.y += (dy / dist) * moveStep;
        }
      } else if (c.status === 'seated') {
        if (!c.inDelivery) {
          const decayRate = c.group === 'shipper' ? 1.4 : 1.0;
          const decayMult = isTutorialProtection ? 0.25 : 1.0;
          const minPatience = isTutorialProtection ? c.maxPatience * 0.28 : 0;
          c.patience = Math.max(minPatience, c.patience - dt * decayRate * decayMult);
        }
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
          const stalePlateIdx = state.readyPlates.findIndex((p) => p.customerId === c.id);
          if (stalePlateIdx !== -1) {
            state.readyPlates.splice(stalePlateIdx, 1);
            readyPlatesMutated = true;
          }
          const repLoss = c.group === 'reviewer' ? 0.5 : 0.2;
          nextReputation = Math.max(
            ECONOMY_CONFIG.minReputation,
            Number((nextReputation - repLoss).toFixed(2)),
          );
          if (nextLockedId === c.id) {
            nextLockedId = null;
            resetDraftOnLeave = true;
            const tableObj = state.tables.find((t) => t.id === c.tableId);
            leaveFeedbackMsg = c.isTakeout
              ? `Đơn ${c.persona.name} đã rời đi!`
              : `Khách ${tableObj?.label ?? c.tableId} đã rời đi!`;
          }
          if (nextSelectedId === c.id) {
            if (!nextLockedId) {
              const another = state.customers.find(
                (other) => other.id !== c.id && other.status === 'seated' && !other.inDelivery,
              );
              nextSelectedId = another ? another.id : null;
            } else {
              nextSelectedId = nextLockedId;
            }
          }
          soundEngine.playError();
          state.cameraShake = 4.5;
          pushFloatingText(
            state.floatingTexts,
            nextLockedId === null && leaveFeedbackMsg ? leaveFeedbackMsg : 'Đợi lâu quá!',
            c.x,
            c.y - 0.8,
            '#F87171',
            `-${repLoss.toFixed(1)} ★`,
          );
          needsReactSync = true;
        }
      } else if (c.status === 'eating') {
        c.eatTimer -= dt * cashierSpeedMult;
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
          if (!c.isTakeout) {
            const finishedTable = state.tables.find((t) => t.id === c.tableId);
            if (finishedTable) {
              finishedTable.hasDirtyDishes = true;
              tablesMutated = true;
            }
          }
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
      const rentCost = computeBranchDailyRent(
        state.activeBranchId,
        state.expansionLevel,
      );
      const staffSalaryCost = computeTotalDailyPayroll(state.staff);
      const updatedBranches = snapshotActiveBranch(state);

      const branchReports: BackgroundBranchReport[] = BRANCH_LIST.filter(
        (b) => b.id !== state.activeBranchId && updatedBranches[b.id].unlocked,
      ).map((b) =>
        computeBackgroundBranchReport({
          branch: updatedBranches[b.id],
          reputation: nextReputation,
          marketingEffects: state.marketingEffects,
          dailyEvent: state.dailyEvent,
        }),
      );

      const backgroundNetDelta = branchReports.reduce(
        (sum, r) => sum + r.netProfit,
        0,
      );
      const cashAfterExpenses =
        state.cash + cashDelta - rentCost - staffSalaryCost + backgroundNetDelta;
      const { nextInventory: spoiledInv, spoiledUnits } = applyEndOfDaySpoilage(
        nextInventory,
      );

      nextDayStats.rentCost = rentCost;
      nextDayStats.staffSalaryCost = staffSalaryCost;
      nextDayStats.spoiledUnits = spoiledUnits;
      nextDayStats.branchReports = branchReports;

      const dayProg = applyProgressionPatch(
        {
          ownerLevel: state.ownerLevel,
          ownerXp: state.ownerXp,
          cash: cashAfterExpenses,
          inventory: spoiledInv,
          giftInventory: state.giftInventory,
          dailyQuests: state.dailyQuests,
          burntPorkToday: state.burntPorkToday,
          careerStats: state.careerStats,
          unlockedAchievements: state.unlockedAchievements,
          achievementToasts: state.achievementToasts,
          pendingLevelUpRewards: state.pendingLevelUpRewards,
        },
        {
          xpGained: simXp + XP_REWARDS.completeDay,
          platesServed: simPlates,
          goldenPork: simGolden,
          drinksSold: simDrinks,
          tablesCleaned: simCleaned,
          revenue: simRevenue,
          burntPork: simBurnt,
          specialCombos: simSpecial,
          shippersServed: simShippers,
          markDayCompleted: true,
          servedTodayTotal: nextDayStats.servedCount,
          currentCash: cashAfterExpenses,
        },
      );

      soundEngine.playUpgradeOrSummary();
      set({
        phase: 'DAY_SUMMARY',
        cash: dayProg.cash,
        reputation: nextReputation,
        branches: updatedBranches,
        inventory: dayProg.inventory,
        giftInventory: dayProg.giftInventory,
        ownerLevel: dayProg.ownerLevel,
        ownerXp: dayProg.ownerXp,
        dailyQuests: dayProg.dailyQuests,
        burntPorkToday: dayProg.burntPorkToday,
        careerStats: dayProg.careerStats,
        unlockedAchievements: dayProg.unlockedAchievements,
        achievementToasts: dayProg.achievementToasts,
        pendingLevelUpRewards: dayProg.pendingLevelUpRewards,
        drinkInventory: drinkInventoryMutated ? nextDrinkInventory : state.drinkInventory,
        warmingTrayCount: nextTrayCount,
        displayMinute: ECONOMY_CONFIG.dayEndMinute,
        peakLabel: null,
        isPowerOutageActive: false,
        selectedCustomerId: null,
        lockedOrderId: null,
        plateDraft: ['com'],
        drinkDraft: null,
        tables: state.tables.map((t) =>
          t.hasDirtyDishes ? { ...t, hasDirtyDishes: false } : t,
        ),
        customers: [],
        readyPlates: [],
        dayStats: nextDayStats,
        nextDayReviewerBoost: nextReviewerBoost,
      });
      saveGameToStorage(get());
      void get().syncCloudNow();
      return;
    }

    const hasProgDelta =
      simXp > 0 ||
      simPlates > 0 ||
      simGolden > 0 ||
      simDrinks > 0 ||
      simCleaned > 0 ||
      simRevenue > 0 ||
      simBurnt > 0 ||
      simSpecial > 0 ||
      simShippers > 0;

    if (
      needsReactSync ||
      cashDelta !== 0 ||
      inventoryMutated ||
      drinkInventoryMutated ||
      tablesMutated ||
      readyPlatesMutated ||
      resetDraftOnLeave ||
      hasProgDelta ||
      nextLockedId !== state.lockedOrderId ||
      tutorialStepOverride !== state.tutorialStep
    ) {
      const tickProg = hasProgDelta
        ? applyProgressionPatch(
            {
              ownerLevel: state.ownerLevel,
              ownerXp: state.ownerXp,
              cash: state.cash + cashDelta,
              inventory: nextInventory,
              giftInventory: state.giftInventory,
              dailyQuests: state.dailyQuests,
              burntPorkToday: state.burntPorkToday,
              careerStats: state.careerStats,
              unlockedAchievements: state.unlockedAchievements,
              achievementToasts: state.achievementToasts,
              pendingLevelUpRewards: state.pendingLevelUpRewards,
            },
            {
              xpGained: simXp,
              platesServed: simPlates,
              goldenPork: simGolden,
              drinksSold: simDrinks,
              tablesCleaned: simCleaned,
              revenue: simRevenue,
              burntPork: simBurnt,
              specialCombos: simSpecial,
              shippersServed: simShippers,
              currentCash: state.cash + cashDelta,
            },
          )
        : null;

      set({
        cash: tickProg ? tickProg.cash : state.cash + cashDelta,
        displayMinute: state.displayMinute,
        peakLabel: state.peakLabel,
        isPowerOutageActive: state.isPowerOutageActive,
        reputation: nextReputation,
        warmingTrayCount: nextTrayCount,
        inventory: tickProg
          ? tickProg.inventory
          : inventoryMutated
            ? nextInventory
            : state.inventory,
        drinkInventory: drinkInventoryMutated ? nextDrinkInventory : state.drinkInventory,
        ownerLevel: tickProg ? tickProg.ownerLevel : state.ownerLevel,
        ownerXp: tickProg ? tickProg.ownerXp : state.ownerXp,
        giftInventory: tickProg ? tickProg.giftInventory : state.giftInventory,
        dailyQuests: tickProg ? tickProg.dailyQuests : state.dailyQuests,
        burntPorkToday: tickProg ? tickProg.burntPorkToday : state.burntPorkToday,
        careerStats: tickProg ? tickProg.careerStats : state.careerStats,
        unlockedAchievements: tickProg
          ? tickProg.unlockedAchievements
          : state.unlockedAchievements,
        achievementToasts: tickProg
          ? tickProg.achievementToasts
          : state.achievementToasts,
        pendingLevelUpRewards: tickProg
          ? tickProg.pendingLevelUpRewards
          : state.pendingLevelUpRewards,
        selectedCustomerId: nextSelectedId,
        lockedOrderId: nextLockedId,
        plateDraft:
          resetDraftOnLeave || (!nextLockedId && nextSelectedId !== state.selectedCustomerId)
            ? ['com']
            : state.plateDraft,
        drinkDraft:
          resetDraftOnLeave || (!nextLockedId && nextSelectedId !== state.selectedCustomerId)
            ? null
            : state.drinkDraft,
        feedback: leaveFeedbackMsg
          ? { id: nextFeedbackId++, tone: 'warning', message: leaveFeedbackMsg }
          : state.feedback,
        grills: state.grills.map((g) => ({ ...g })),
        tables: tablesMutated ? state.tables.map((t) => ({ ...t })) : state.tables,
        staff: state.staff.map((s) => ({ ...s })),
        customers: customerRemoved ? [...state.customers] : [...state.customers],
        readyPlates: readyPlatesMutated ? [...state.readyPlates] : state.readyPlates,
        dayStats: dayStatsMutated ? nextDayStats : state.dayStats,
        nextDayReviewerBoost: nextReviewerBoost,
        tutorialStep: tutorialStepOverride,
      });
    }
  },
}));

useGameStore.subscribe((state, prevState) => {
  if (state.ownerLevel > prevState.ownerLevel) {
    saveGameToStorage(state);
    if (state.cloudUser) {
      void state.syncCloudNow();
    }
  }
});
