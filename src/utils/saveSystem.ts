import {
  BRANCH_LIST,
  BranchId,
  BranchRuntimeData,
  STARTER_BRANCH_ID,
  createInitialBranchData,
  normalizeBranchId,
} from '../data/branches';
import {
  DailyLoginState,
  MAX_FREEZE_SHIELDS,
  createInitialDailyLoginState,
  isValidDateKey,
} from '../data/dailyRewards';
import { DAILY_EVENTS_CATALOG, DailyEventId } from '../data/events';
import { ActiveCampaignState, BrandUpgradeId } from '../data/marketing';
import {
  DRINK_IDS,
  DrinkInventoryMap,
  ECONOMY_CONFIG,
  IngredientId,
  InventoryMap,
  MARKET_INGREDIENTS,
  MarketPriceMap,
  UpgradeId,
  generateMorningMarketPrices,
  getStarterDrinkInventory,
  getStarterInventory,
} from '../data/menu';
import { clampStaffLevel, normalizeStaffRole } from '../engine/staffAI';
import {
  CAT_OUTFIT_MAP,
  EquippedCatOutfit,
  FREE_CAT_OUTFIT_IDS,
  createEmptyEquippedOutfit,
  sanitizeEquippedOutfit,
} from '../data/catOutfits';
import {
  CAT_SKIN_MAP,
  FREE_CAT_SKIN_IDS,
  getDefaultSkinForRole,
} from '../data/catSkins';
import {
  AchievementId,
  ACHIEVEMENT_MAP,
  CareerStats,
  DailyQuestState,
  createInitialCareerStats,
  rollDailyQuests,
} from '../data/questsAndAchievements';
import { FurnitureId } from '../data/furniture';
import type { DayStats, GameStoreState } from '../store/useGameStore';

export const SAVE_STORAGE_KEY = 'quan_com_tam_save_v1';
export const SAVE_VERSION = 1;

export interface SavePayloadV1 {
  saveVersion: 1;
  savedAt: string;
  savedPhase: 'MORNING_PREP' | 'DAY_SUMMARY';
  shopName?: string;
  hasCompletedTutorial?: boolean;
  day: number;
  money: number;
  stars: number;
  ownerLevel?: number;
  ownerXp?: number;
  giftInventory?: Partial<Record<FurnitureId, number>>;
  dailyQuests?: DailyQuestState[];
  careerStats?: CareerStats;
  unlockedAchievements?: AchievementId[];
  claimedAchievements?: AchievementId[];
  unlockedCatSkins?: string[];
  ownerCatSkinId?: string;
  unlockedOutfits?: string[];
  ownerOutfit?: EquippedCatOutfit;
  dailyLogin?: DailyLoginState;
  activeBranchId: BranchId;
  branches: Record<BranchId, BranchRuntimeData>;
  upgrades: UpgradeId[];
  activeCampaigns: ActiveCampaignState[];
  brandUpgrades: BrandUpgradeId[];
  inventory: InventoryMap;
  drinkInventory?: DrinkInventoryMap;
  marketPrices: MarketPriceMap;
  dailyEventId: DailyEventId;
  nextDayReviewerBoost: number;
  reviewersSpawnedInCycle: number;
  lastDayStats?: DayStats;
}

const VALID_BRANCH_IDS = new Set<BranchId>(BRANCH_LIST.map((b) => b.id));
const VALID_INGREDIENTS: IngredientId[] = MARKET_INGREDIENTS.map((i) => i.id);

export function buildSavePayload(state: GameStoreState): SavePayloadV1 {
  const currentBranchSnap: BranchRuntimeData = {
    ...state.branches[state.activeBranchId],
    branchId: state.activeBranchId,
    unlocked: true,
    expansionLevel: state.expansionLevel,
    gridWidth: state.gridWidth,
    gridHeight: state.gridHeight,
    grillLevel: state.grillLevel,
    warmingTrayLevel: state.warmingTrayLevel,
    hasDoubleToppingCabinet: state.hasDoubleToppingCabinet,
    hasGenerator: state.hasGenerator,
    furniture: state.furniture.map((f) => ({ ...f })),
    staff: state.staff.map((s) => ({
      ...s,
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
    })),
    ambiancePoints: state.ambiancePoints,
  };

  const branches = {
    ...state.branches,
    [state.activeBranchId]: currentBranchSnap,
  };

  return {
    saveVersion: SAVE_VERSION,
    savedAt: new Date().toISOString(),
    savedPhase: state.phase === 'DAY_SUMMARY' ? 'DAY_SUMMARY' : 'MORNING_PREP',
    shopName: state.shopName,
    hasCompletedTutorial: state.hasCompletedTutorial,
    day: state.day,
    money: state.cash,
    stars: state.reputation,
    ownerLevel: state.ownerLevel,
    ownerXp: state.ownerXp,
    giftInventory: { ...state.giftInventory },
    dailyQuests: state.dailyQuests.map((q) => ({ ...q })),
    careerStats: { ...state.careerStats },
    unlockedAchievements: [...state.unlockedAchievements],
    claimedAchievements: [...state.claimedAchievements],
    unlockedCatSkins: [...state.unlockedCatSkins],
    ownerCatSkinId: state.ownerCatSkinId,
    unlockedOutfits: [...state.unlockedOutfits],
    ownerOutfit: { ...state.ownerOutfit },
    dailyLogin: {
      ...state.dailyLogin,
      claimedMilestones: [...state.dailyLogin.claimedMilestones],
    },
    activeBranchId: state.activeBranchId,
    branches,
    upgrades: [...state.upgrades],
    activeCampaigns: state.activeCampaigns.map((c) => ({ ...c })),
    brandUpgrades: [...state.brandUpgrades],
    inventory: { ...state.inventory },
    drinkInventory: { ...state.drinkInventory },
    marketPrices: { ...state.marketPrices },
    dailyEventId: state.dailyEvent.id,
    nextDayReviewerBoost: state.nextDayReviewerBoost,
    reviewersSpawnedInCycle: state.reviewersSpawnedInCycle,
    lastDayStats: state.phase === 'DAY_SUMMARY' ? { ...state.dayStats } : undefined,
  };
}

export function exportSaveToJsonString(state: GameStoreState): string {
  return JSON.stringify(buildSavePayload(state), null, 2);
}

export function parseAndValidateSave(
  rawText: string,
): { ok: true; data: SavePayloadV1 } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'File JSON không hợp lệ hoặc bị lỗi cú pháp.' };
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return { ok: false, error: 'Cấu trúc file lưu không phải đối tượng JSON hợp lệ.' };
  }

  const obj = parsed as Record<string, unknown>;
  if (obj.saveVersion !== SAVE_VERSION) {
    return {
      ok: false,
      error: `Phiên bản file lưu không tương thích (cần saveVersion: ${SAVE_VERSION}).`,
    };
  }

  if (typeof obj.day !== 'number' || !Number.isInteger(obj.day) || obj.day < 1) {
    return { ok: false, error: 'Dữ liệu ngày (day) không hợp lệ.' };
  }

  if (typeof obj.money !== 'number' || !Number.isFinite(obj.money)) {
    return { ok: false, error: 'Dữ liệu ngân quỹ (money) không hợp lệ.' };
  }

  if (
    typeof obj.stars !== 'number' ||
    !Number.isFinite(obj.stars) ||
    obj.stars < ECONOMY_CONFIG.minReputation ||
    obj.stars > ECONOMY_CONFIG.maxReputation
  ) {
    return { ok: false, error: 'Dữ liệu danh tiếng sao (stars) không hợp lệ.' };
  }

  const normalizedActiveBranch =
    typeof obj.activeBranchId === 'string'
      ? normalizeBranchId(obj.activeBranchId)
      : null;
  if (!normalizedActiveBranch || !VALID_BRANCH_IDS.has(normalizedActiveBranch)) {
    return { ok: false, error: 'Mã chi nhánh đang hoạt động (activeBranchId) không hợp lệ.' };
  }

  if (typeof obj.branches !== 'object' || obj.branches === null) {
    return { ok: false, error: 'Thiếu dữ liệu hệ thống chi nhánh (branches).' };
  }

  const rawBranchesInput = obj.branches as Record<string, unknown>;
  const rawBranches: Record<string, unknown> = {};
  for (const [rawKey, rawVal] of Object.entries(rawBranchesInput)) {
    const mappedKey = normalizeBranchId(rawKey);
    if (!mappedKey) continue;
    const existing = rawBranches[mappedKey] as Record<string, unknown> | undefined;
    const incomingUnlocked =
      typeof rawVal === 'object' &&
      rawVal !== null &&
      Boolean((rawVal as Record<string, unknown>).unlocked);
    if (!existing || (!existing.unlocked && incomingUnlocked)) {
      rawBranches[mappedKey] = rawVal;
    }
  }

  const sanitizedBranches = {} as Record<BranchId, BranchRuntimeData>;

  for (const branchDef of BRANCH_LIST) {
    const bRaw = rawBranches[branchDef.id];
    if (bRaw === undefined) {
      sanitizedBranches[branchDef.id] = createInitialBranchData(
        branchDef.id,
        branchDef.id === STARTER_BRANCH_ID,
      );
      continue;
    }

    if (typeof bRaw !== 'object' || bRaw === null) {
      return {
        ok: false,
        error: `Dữ liệu chi nhánh "${branchDef.name}" bị hỏng.`,
      };
    }

    const bObj = bRaw as Record<string, unknown>;
    if (
      !Array.isArray(bObj.furniture) ||
      !Array.isArray(bObj.staff) ||
      typeof bObj.gridWidth !== 'number' ||
      typeof bObj.gridHeight !== 'number' ||
      typeof bObj.expansionLevel !== 'number'
    ) {
      return {
        ok: false,
        error: `Cấu trúc nội thất hoặc nhân sự của chi nhánh "${branchDef.name}" bị thiếu.`,
      };
    }

    // Ensure essential furniture array entries look like valid items
    const validFurniture = bObj.furniture.every(
      (f) =>
        typeof f === 'object' &&
        f !== null &&
        typeof (f as Record<string, unknown>).id === 'string' &&
        typeof (f as Record<string, unknown>).type === 'string' &&
        typeof (f as Record<string, unknown>).x === 'number' &&
        typeof (f as Record<string, unknown>).y === 'number',
    );
    if (!validFurniture) {
      return {
        ok: false,
        error: `Danh sách vật phẩm ở chi nhánh "${branchDef.name}" không hợp lệ.`,
      };
    }

    sanitizedBranches[branchDef.id] = {
      ...(bObj as unknown as BranchRuntimeData),
      branchId: branchDef.id,
      unlocked: Boolean(bObj.unlocked),
      hasManager: Boolean(bObj.hasManager),
      staff: (bObj.staff as Record<string, unknown>[]).map((s) => {
        const normRole = normalizeStaffRole(String(s.role ?? 'assistant_chef'));
        const rawSkin = typeof s.skinId === 'string' && s.skinId in CAT_SKIN_MAP
          ? s.skinId
          : getDefaultSkinForRole(normRole);
        return {
          ...(s as unknown as BranchRuntimeData['staff'][number]),
          role: normRole,
          skinId: rawSkin,
          outfit: s.outfit ? sanitizeEquippedOutfit(s.outfit) : createEmptyEquippedOutfit(),
          level: clampStaffLevel(Number(s.level ?? 1)),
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
        };
      }),
    };
  }

  const activeBranchId = normalizedActiveBranch;
  if (!sanitizedBranches[activeBranchId].unlocked) {
    return {
      ok: false,
      error: 'Chi nhánh đang chọn chưa được mở khóa trong file lưu.',
    };
  }

  // Validate inventory
  const defaultInv = getStarterInventory();
  const invObj =
    typeof obj.inventory === 'object' && obj.inventory !== null
      ? (obj.inventory as Record<string, unknown>)
      : null;
  if (!invObj) {
    return { ok: false, error: 'Thiếu dữ liệu tồn kho nguyên liệu (inventory).' };
  }
  const sanitizedInv = { ...defaultInv };
  for (const ingId of VALID_INGREDIENTS) {
    const val = invObj[ingId];
    if (typeof val !== 'number' || !Number.isFinite(val) || val < 0) {
      return { ok: false, error: `Số lượng kho của "${ingId}" không hợp lệ.` };
    }
    sanitizedInv[ingId] = Math.floor(val);
  }

  // Sanitize drink inventory (backward compatible with older saves without drinkInventory)
  const sanitizedDrinkInv = getStarterDrinkInventory();
  if (typeof obj.drinkInventory === 'object' && obj.drinkInventory !== null) {
    const rawDrink = obj.drinkInventory as Record<string, unknown>;
    for (const dId of DRINK_IDS) {
      const val = rawDrink[dId];
      if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
        sanitizedDrinkInv[dId] = Math.floor(val);
      }
    }
  }

  const dailyEventId: DailyEventId =
    typeof obj.dailyEventId === 'string' &&
    obj.dailyEventId in DAILY_EVENTS_CATALOG
      ? (obj.dailyEventId as DailyEventId)
      : 'sunny';

  const marketPrices =
    typeof obj.marketPrices === 'object' && obj.marketPrices !== null
      ? (obj.marketPrices as MarketPriceMap)
      : generateMorningMarketPrices(
          DAILY_EVENTS_CATALOG[dailyEventId].porkPriceMultiplier,
        );

  const savedPhase =
    obj.savedPhase === 'DAY_SUMMARY' ? 'DAY_SUMMARY' : 'MORNING_PREP';

  const savedOwnerLevel =
    typeof obj.ownerLevel === 'number' && Number.isFinite(obj.ownerLevel) && obj.ownerLevel >= 1
      ? Math.floor(obj.ownerLevel)
      : 1;
  const savedOwnerXp =
    typeof obj.ownerXp === 'number' && Number.isFinite(obj.ownerXp) && obj.ownerXp >= 0
      ? Math.floor(obj.ownerXp)
      : 0;

  const giftInventory: Partial<Record<FurnitureId, number>> = {};
  if (typeof obj.giftInventory === 'object' && obj.giftInventory !== null) {
    for (const [k, v] of Object.entries(obj.giftInventory as Record<string, unknown>)) {
      if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
        giftInventory[k as FurnitureId] = Math.floor(v);
      }
    }
  }

  const defaultCareer = createInitialCareerStats();
  const rawCareer =
    typeof obj.careerStats === 'object' && obj.careerStats !== null
      ? (obj.careerStats as Record<string, unknown>)
      : null;
  const careerStats: CareerStats = {
    totalPlatesServed:
      typeof rawCareer?.totalPlatesServed === 'number'
        ? Math.max(0, Math.floor(rawCareer.totalPlatesServed))
        : defaultCareer.totalPlatesServed,
    totalGoldenPork:
      typeof rawCareer?.totalGoldenPork === 'number'
        ? Math.max(0, Math.floor(rawCareer.totalGoldenPork))
        : defaultCareer.totalGoldenPork,
    totalDrinksSold:
      typeof rawCareer?.totalDrinksSold === 'number'
        ? Math.max(0, Math.floor(rawCareer.totalDrinksSold))
        : defaultCareer.totalDrinksSold,
    totalTablesCleaned:
      typeof rawCareer?.totalTablesCleaned === 'number'
        ? Math.max(0, Math.floor(rawCareer.totalTablesCleaned))
        : defaultCareer.totalTablesCleaned,
    totalSpecialServed:
      typeof rawCareer?.totalSpecialServed === 'number'
        ? Math.max(0, Math.floor(rawCareer.totalSpecialServed))
        : defaultCareer.totalSpecialServed,
    daysCompleted:
      typeof rawCareer?.daysCompleted === 'number'
        ? Math.max(0, Math.floor(rawCareer.daysCompleted))
        : Math.max(0, obj.day - 1),
    maxCashReached:
      typeof rawCareer?.maxCashReached === 'number'
        ? Math.max(obj.money, rawCareer.maxCashReached)
        : Math.max(defaultCareer.maxCashReached, obj.money),
    maxAmbianceReached:
      typeof rawCareer?.maxAmbianceReached === 'number'
        ? Math.max(0, Math.floor(rawCareer.maxAmbianceReached))
        : defaultCareer.maxAmbianceReached,
    maxBranchesUnlocked:
      typeof rawCareer?.maxBranchesUnlocked === 'number'
        ? Math.max(1, Math.floor(rawCareer.maxBranchesUnlocked))
        : Object.values(sanitizedBranches).filter((b) => b.unlocked).length,
    hasHiredAllThreeRoles: Boolean(rawCareer?.hasHiredAllThreeRoles),
  };

  const unlockedAchievements: AchievementId[] = Array.isArray(obj.unlockedAchievements)
    ? (obj.unlockedAchievements.filter(
        (id): id is AchievementId => typeof id === 'string' && id in ACHIEVEMENT_MAP,
      ) as AchievementId[])
    : [];
  const claimedAchievements: AchievementId[] = Array.isArray(obj.claimedAchievements)
    ? (obj.claimedAchievements.filter(
        (id): id is AchievementId => typeof id === 'string' && id in ACHIEVEMENT_MAP,
      ) as AchievementId[])
    : [];

  const dailyQuests: DailyQuestState[] =
    Array.isArray(obj.dailyQuests) && obj.dailyQuests.length > 0
      ? (obj.dailyQuests as DailyQuestState[])
      : rollDailyQuests(obj.day, savedOwnerLevel);

  const rawUnlockedSkins = Array.isArray(obj.unlockedCatSkins)
    ? (obj.unlockedCatSkins.filter(
        (id): id is string => typeof id === 'string' && id in CAT_SKIN_MAP,
      ) as string[])
    : [];
  const unlockedCatSkins = Array.from(
    new Set([...FREE_CAT_SKIN_IDS, ...rawUnlockedSkins]),
  );
  const ownerCatSkinId =
    typeof obj.ownerCatSkinId === 'string' && obj.ownerCatSkinId in CAT_SKIN_MAP
      ? obj.ownerCatSkinId
      : 'orange-tabby';

  const rawUnlockedOutfits = Array.isArray(obj.unlockedOutfits)
    ? (obj.unlockedOutfits.filter(
        (id): id is string => typeof id === 'string' && id in CAT_OUTFIT_MAP,
      ) as string[])
    : [];
  const unlockedOutfits = Array.from(
    new Set([...FREE_CAT_OUTFIT_IDS, ...rawUnlockedOutfits]),
  );
  const unlockedOutfitSet = new Set(unlockedOutfits);
  const ownerOutfit = sanitizeEquippedOutfit(obj.ownerOutfit, unlockedOutfitSet);

  const defaultDaily = createInitialDailyLoginState();
  const rawDaily =
    typeof obj.dailyLogin === 'object' && obj.dailyLogin !== null
      ? (obj.dailyLogin as Record<string, unknown>)
      : null;
  const dailyLogin: DailyLoginState = rawDaily
    ? {
        currentStreak:
          typeof rawDaily.currentStreak === 'number' && Number.isFinite(rawDaily.currentStreak)
            ? Math.max(0, Math.floor(rawDaily.currentStreak))
            : defaultDaily.currentStreak,
        bestStreak:
          typeof rawDaily.bestStreak === 'number' && Number.isFinite(rawDaily.bestStreak)
            ? Math.max(0, Math.floor(rawDaily.bestStreak))
            : defaultDaily.bestStreak,
        totalClaimedDays:
          typeof rawDaily.totalClaimedDays === 'number' && Number.isFinite(rawDaily.totalClaimedDays)
            ? Math.max(0, Math.floor(rawDaily.totalClaimedDays))
            : defaultDaily.totalClaimedDays,
        lastClaimDate: isValidDateKey(rawDaily.lastClaimDate)
          ? rawDaily.lastClaimDate
          : null,
        freezeShields:
          typeof rawDaily.freezeShields === 'number' && Number.isFinite(rawDaily.freezeShields)
            ? Math.max(0, Math.min(MAX_FREEZE_SHIELDS, Math.floor(rawDaily.freezeShields)))
            : 0,
        claimedMilestones: Array.isArray(rawDaily.claimedMilestones)
          ? Array.from(
              new Set(
                rawDaily.claimedMilestones.filter(
                  (n): n is number => typeof n === 'number' && Number.isInteger(n) && n > 0,
                ),
              ),
            )
          : [],
      }
    : defaultDaily;

  return {
    ok: true,
    data: {
      saveVersion: SAVE_VERSION,
      savedAt:
        typeof obj.savedAt === 'string' ? obj.savedAt : new Date().toISOString(),
      savedPhase,
      shopName:
        typeof obj.shopName === 'string' && obj.shopName.trim().length > 0
          ? obj.shopName.trim().slice(0, 40)
          : undefined,
      hasCompletedTutorial:
        typeof obj.hasCompletedTutorial === 'boolean'
          ? obj.hasCompletedTutorial
          : true,
      day: obj.day,
      money: obj.money,
      stars: obj.stars,
      ownerLevel: savedOwnerLevel,
      ownerXp: savedOwnerXp,
      giftInventory,
      dailyQuests,
      careerStats,
      unlockedAchievements,
      claimedAchievements,
      unlockedCatSkins,
      ownerCatSkinId,
      unlockedOutfits,
      ownerOutfit,
      dailyLogin,
      activeBranchId,
      branches: sanitizedBranches,
      upgrades: Array.isArray(obj.upgrades) ? (obj.upgrades as UpgradeId[]) : [],
      activeCampaigns: Array.isArray(obj.activeCampaigns)
        ? (obj.activeCampaigns as ActiveCampaignState[])
        : [],
      brandUpgrades: Array.isArray(obj.brandUpgrades)
        ? (obj.brandUpgrades as BrandUpgradeId[])
        : [],
      inventory: sanitizedInv,
      drinkInventory: sanitizedDrinkInv,
      marketPrices,
      dailyEventId,
      nextDayReviewerBoost:
        typeof obj.nextDayReviewerBoost === 'number'
          ? obj.nextDayReviewerBoost
          : 0,
      reviewersSpawnedInCycle:
        typeof obj.reviewersSpawnedInCycle === 'number'
          ? obj.reviewersSpawnedInCycle
          : 0,
      lastDayStats:
        typeof obj.lastDayStats === 'object' && obj.lastDayStats !== null
          ? (obj.lastDayStats as DayStats)
          : undefined,
    },
  };
}

function getSafeStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function saveGameToStorage(state: GameStoreState): boolean {
  const storage = getSafeStorage();
  if (!storage) return false;
  try {
    const json = exportSaveToJsonString(state);
    storage.setItem(SAVE_STORAGE_KEY, json);
    return true;
  } catch {
    return false;
  }
}

export function loadGameFromStorage(): SavePayloadV1 | null {
  const storage = getSafeStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const res = parseAndValidateSave(raw);
    return res.ok ? res.data : null;
  } catch {
    return null;
  }
}

export function readStoredTutorialFlag(): boolean {
  return Boolean(loadGameFromStorage()?.hasCompletedTutorial);
}

export function clearGameStorage(): void {
  const storage = getSafeStorage();
  if (!storage) return;
  try {
    storage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // Ignore storage restriction
  }
}
