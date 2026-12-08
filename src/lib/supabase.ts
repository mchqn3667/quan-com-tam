import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { BRANCHES, BranchId, BranchRuntimeData } from '../data/branches';
import type { EquippedCatOutfit } from '../data/catOutfits';
import {
  BACKUP_GENERATOR_UPGRADE,
  DOUBLE_TOPPING_CABINET_UPGRADE,
  GRILL_CAPACITY_TIERS,
  SHOP_EXPANSION_TIERS,
  WARMING_TRAY_TIERS,
} from '../data/expansions';
import { FURNITURE_CATALOG, FurnitureId } from '../data/furniture';
import { BRAND_UPGRADES, BrandUpgradeId } from '../data/marketing';
import { SHOP_UPGRADES, UpgradeId } from '../data/menu';
import { parseAndValidateSave, SavePayloadV1 } from '../utils/saveSystem';

/**
 * Supabase PostgreSQL Schema Reference (run in Supabase SQL Editor):
 *
 * create table if not exists public.player_saves (
 *   user_id uuid primary key references auth.users(id) on delete cascade,
 *   shop_name text not null default 'Cơm Tấm Sài Gòn',
 *   save_data jsonb not null,
 *   updated_at timestamptz not null default now()
 * );
 * alter table public.player_saves enable row level security;
 * create policy "Owner read/write player_saves" on public.player_saves
 *   for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
 *
 * create table if not exists public.leaderboard (
 *   user_id uuid primary key references auth.users(id) on delete cascade,
 *   shop_name text not null default 'Cơm Tấm Sài Gòn',
 *   cat_skin_id text not null default 'orange-tabby',
 *   net_worth bigint not null default 0,
 *   money bigint not null default 0,
 *   level integer not null default 1,
 *   xp integer not null default 0,
 *   total_plates integer not null default 0,
 *   beauty_score integer not null default 0,
 *   updated_at timestamptz not null default now()
 * );
 * alter table public.leaderboard enable row level security;
 * create policy "Public read leaderboard" on public.leaderboard for select using (true);
 * create policy "Owner write leaderboard" on public.leaderboard
 *   for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
 */

const viteEnv = (
  import.meta as unknown as { env?: Record<string, string | undefined> }
)?.env;
const nodeEnv =
  typeof process !== 'undefined' && process.env ? process.env : undefined;

const rawSupabaseUrl = (
  viteEnv?.VITE_SUPABASE_URL ??
  nodeEnv?.VITE_SUPABASE_URL ??
  ''
).trim();
const rawSupabaseAnonKey = (
  viteEnv?.VITE_SUPABASE_ANON_KEY ??
  nodeEnv?.VITE_SUPABASE_ANON_KEY ??
  ''
).trim();

export const isSupabaseConfigured =
  /^https?:\/\/.+/i.test(rawSupabaseUrl) &&
  !rawSupabaseUrl.includes('MY_SUPABASE_URL') &&
  rawSupabaseAnonKey.length > 15 &&
  !rawSupabaseAnonKey.includes('MY_SUPABASE_ANON_KEY');

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawSupabaseUrl, rawSupabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : null;

export interface CloudUserSummary {
  id: string;
  email: string;
  shopName: string;
}

export type LeaderboardCategory =
  | 'net_worth'
  | 'chef_level'
  | 'pork_god'
  | 'best_beauty';

export interface LeaderboardEntry {
  user_id: string;
  shop_name: string;
  cat_skin_id: string;
  cat_outfit?: Partial<EquippedCatOutfit> | null;
  net_worth: number;
  money: number;
  level: number;
  xp: number;
  total_plates: number;
  beauty_score: number;
  updated_at?: string;
  isLocalPlayer?: boolean;
}

/**
 * Total Net Worth = Current cash + unlocked branch investments + floor/kitchen expansions
 * + placed purchasable furniture across all unlocked branches + permanent brand/shop upgrades.
 */
export function computeTotalNetWorth(input: {
  money: number;
  branches: Record<BranchId, BranchRuntimeData>;
  upgrades?: UpgradeId[];
  brandUpgrades?: BrandUpgradeId[];
}): number {
  let total = Math.max(0, Math.round(input.money));

  for (const branch of Object.values(input.branches)) {
    if (!branch?.unlocked) continue;
    const branchDef = BRANCHES[branch.branchId];
    if (branchDef) {
      total += branchDef.unlockCost;
    }

    for (const tier of SHOP_EXPANSION_TIERS) {
      if (tier.level > 1 && tier.level <= branch.expansionLevel) {
        total += tier.upgradeCost;
      }
    }

    for (const gTier of GRILL_CAPACITY_TIERS) {
      if (gTier.level > 1 && gTier.level <= branch.grillLevel) {
        total += gTier.cost;
      }
    }

    for (const wTier of WARMING_TRAY_TIERS) {
      if (wTier.level > 1 && wTier.level <= branch.warmingTrayLevel) {
        total += wTier.cost;
      }
    }

    if (branch.hasDoubleToppingCabinet) {
      total += DOUBLE_TOPPING_CABINET_UPGRADE.cost;
    }
    if (branch.hasGenerator) {
      total += BACKUP_GENERATOR_UPGRADE.cost;
    }

    for (const item of branch.furniture) {
      if (item.locked || !(item.type in FURNITURE_CATALOG)) continue;
      const def = FURNITURE_CATALOG[item.type as FurnitureId];
      if (def && def.cost > 0) {
        total += def.cost;
      }
    }
  }

  for (const uId of input.upgrades ?? []) {
    const uDef = SHOP_UPGRADES.find((u) => u.id === uId);
    if (uDef) total += uDef.cost;
  }

  for (const bId of input.brandUpgrades ?? []) {
    const bDef = BRAND_UPGRADES.find((b) => b.id === bId);
    if (bDef) total += bDef.cost;
  }

  return total;
}

export function computeMaxBeautyScore(
  branches: Record<BranchId, BranchRuntimeData>,
  activeAmbiance = 0,
): number {
  let best = activeAmbiance;
  for (const b of Object.values(branches)) {
    if (b?.unlocked && b.ambiancePoints > best) {
      best = b.ambiancePoints;
    }
  }
  return Math.max(0, Math.round(best));
}

export function buildLeaderboardSnapshot(
  payload: SavePayloadV1,
  userId = 'guest-local',
  shopNameOverride?: string,
): LeaderboardEntry {
  const shopName =
    (shopNameOverride ?? payload.shopName ?? 'Quán Khách Sài Gòn').trim() ||
    'Quán Khách Sài Gòn';
  const netWorth = computeTotalNetWorth({
    money: payload.money,
    branches: payload.branches,
    upgrades: payload.upgrades,
    brandUpgrades: payload.brandUpgrades,
  });
  const beautyScore = computeMaxBeautyScore(
    payload.branches,
    payload.branches[payload.activeBranchId]?.ambiancePoints ?? 0,
  );

  return {
    user_id: userId,
    shop_name: shopName,
    cat_skin_id: payload.ownerCatSkinId ?? 'orange-tabby',
    cat_outfit: payload.ownerOutfit ?? null,
    net_worth: netWorth,
    money: Math.max(0, Math.round(payload.money)),
    level: payload.ownerLevel ?? 1,
    xp: payload.ownerXp ?? 0,
    total_plates: payload.careerStats?.totalPlatesServed ?? 0,
    beauty_score: beautyScore,
    updated_at: payload.savedAt,
  };
}

function isFreshStarterPayload(p: SavePayloadV1): boolean {
  const unlockedCount = Object.values(p.branches).filter((b) => b.unlocked).length;
  return (
    p.day <= 1 &&
    (p.ownerLevel ?? 1) <= 1 &&
    (p.ownerXp ?? 0) === 0 &&
    (p.careerStats?.totalPlatesServed ?? 0) === 0 &&
    unlockedCount <= 1
  );
}

export function pickNewestSave(
  localSave: SavePayloadV1,
  cloudSave: SavePayloadV1 | null,
): 'local' | 'cloud' {
  if (!cloudSave) return 'local';
  const localFresh = isFreshStarterPayload(localSave);
  const cloudFresh = isFreshStarterPayload(cloudSave);
  if (localFresh && !cloudFresh) return 'cloud';
  if (!localFresh && cloudFresh) return 'local';

  const localTs = Date.parse(localSave.savedAt) || 0;
  const cloudTs = Date.parse(cloudSave.savedAt) || 0;
  if (Math.abs(cloudTs - localTs) > 3_000) {
    return cloudTs > localTs ? 'cloud' : 'local';
  }

  const localPlates = localSave.careerStats?.totalPlatesServed ?? 0;
  const cloudPlates = cloudSave.careerStats?.totalPlatesServed ?? 0;
  if (cloudSave.day !== localSave.day) {
    return cloudSave.day > localSave.day ? 'cloud' : 'local';
  }
  if ((cloudSave.ownerLevel ?? 1) !== (localSave.ownerLevel ?? 1)) {
    return (cloudSave.ownerLevel ?? 1) > (localSave.ownerLevel ?? 1)
      ? 'cloud'
      : 'local';
  }
  return cloudPlates > localPlates ? 'cloud' : 'local';
}

export async function fetchCloudSave(userId: string): Promise<{
  save: SavePayloadV1 | null;
  shopName: string | null;
  error?: string;
}> {
  if (!supabase) {
    return { save: null, shopName: null };
  }
  try {
    const { data, error } = await supabase
      .from('player_saves')
      .select('shop_name, save_data, updated_at')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) {
      return { save: null, shopName: null, error: error.message };
    }
    if (!data || !data.save_data) {
      return { save: null, shopName: null };
    }

    const rawJson =
      typeof data.save_data === 'string'
        ? data.save_data
        : JSON.stringify(data.save_data);
    const parsed = parseAndValidateSave(rawJson);
    if (!parsed.ok) {
      return { save: null, shopName: data.shop_name ?? null, error: parsed.error };
    }
    if (data.shop_name && !parsed.data.shopName) {
      parsed.data.shopName = data.shop_name;
    }
    return {
      save: parsed.data,
      shopName: data.shop_name ?? parsed.data.shopName ?? null,
    };
  } catch (err) {
    return {
      save: null,
      shopName: null,
      error: err instanceof Error ? err.message : 'Lỗi kết nối Cloud',
    };
  }
}

export async function upsertCloudProgress(
  user: CloudUserSummary,
  payload: SavePayloadV1,
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) {
    return { ok: false, error: 'Chế độ Khách Offline' };
  }
  try {
    const nowIso = new Date().toISOString();
    const cleanName =
      (user.shopName || payload.shopName || 'Cơm Tấm Sài Gòn').trim().slice(0, 40);
    const enrichedPayload: SavePayloadV1 = {
      ...payload,
      shopName: cleanName,
      savedAt: nowIso,
    };

    const { error: saveErr } = await supabase.from('player_saves').upsert(
      {
        user_id: user.id,
        shop_name: cleanName,
        save_data: enrichedPayload,
        updated_at: nowIso,
      },
      { onConflict: 'user_id' },
    );

    const lbEntry = buildLeaderboardSnapshot(enrichedPayload, user.id, cleanName);
    const { error: lbErr } = await supabase.from('leaderboard').upsert(
      {
        user_id: lbEntry.user_id,
        shop_name: lbEntry.shop_name,
        cat_skin_id: lbEntry.cat_skin_id,
        net_worth: lbEntry.net_worth,
        money: lbEntry.money,
        level: lbEntry.level,
        xp: lbEntry.xp,
        total_plates: lbEntry.total_plates,
        beauty_score: lbEntry.beauty_score,
        updated_at: nowIso,
      },
      { onConflict: 'user_id' },
    );

    if (saveErr || lbErr) {
      return { ok: false, error: saveErr?.message ?? lbErr?.message };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Không thể đồng bộ Cloud',
    };
  }
}

/** Realistic Saigon NPC rivals shown when playing in Offline Guest Mode or before Cloud has players */
const OFFLINE_SAIGON_RIVALS: LeaderboardEntry[] = [
  {
    user_id: 'npc-ben-thanh',
    shop_name: 'Cơm Tấm Ba Ghiền Sài Gòn',
    cat_skin_id: 'odd-eye-angora',
    net_worth: 48_500_000,
    money: 16_200_000,
    level: 9,
    xp: 640,
    total_plates: 620,
    beauty_score: 215,
  },
  {
    user_id: 'npc-phu-my-hung',
    shop_name: 'Tiệm Sườn Mật Ong Q7',
    cat_skin_id: 'ragdoll',
    net_worth: 31_400_000,
    money: 9_800_000,
    level: 7,
    xp: 410,
    total_plates: 445,
    beauty_score: 185,
  },
  {
    user_id: 'npc-cho-lon',
    shop_name: 'Cơm Tấm Chợ Lớn Gia Truyền',
    cat_skin_id: 'munchkin',
    net_worth: 21_900_000,
    money: 7_400_000,
    level: 6,
    xp: 520,
    total_plates: 390,
    beauty_score: 145,
  },
  {
    user_id: 'npc-vinh-khanh',
    shop_name: 'Quán Đêm Vĩnh Khánh Q4',
    cat_skin_id: 'bombay',
    net_worth: 14_600_000,
    money: 5_100_000,
    level: 5,
    xp: 290,
    total_plates: 275,
    beauty_score: 120,
  },
  {
    user_id: 'npc-phan-xich-long',
    shop_name: 'Bếp Than Phan Xích Long',
    cat_skin_id: 'russian-blue',
    net_worth: 10_200_000,
    money: 4_300_000,
    level: 4,
    xp: 310,
    total_plates: 195,
    beauty_score: 132,
  },
  {
    user_id: 'npc-hang-xanh',
    shop_name: 'Cơm Tấm Hàng Xanh Tốc Hành',
    cat_skin_id: 'siamese',
    net_worth: 6_800_000,
    money: 3_150_000,
    level: 3,
    xp: 180,
    total_plates: 135,
    beauty_score: 78,
  },
  {
    user_id: 'npc-thu-duc',
    shop_name: 'Quán Sinh Viên Thủ Đức',
    cat_skin_id: 'scottish-fold',
    net_worth: 4_100_000,
    money: 2_650_000,
    level: 2,
    xp: 140,
    total_plates: 68,
    beauty_score: 48,
  },
  {
    user_id: 'npc-ban-co',
    shop_name: 'Hẻm Nhỏ Bàn Cờ Q3',
    cat_skin_id: 'calico',
    net_worth: 2_750_000,
    money: 2_550_000,
    level: 1,
    xp: 65,
    total_plates: 18,
    beauty_score: 26,
  },
];

export function sortLeaderboardEntries(
  entries: LeaderboardEntry[],
  category: LeaderboardCategory,
): LeaderboardEntry[] {
  return [...entries].sort((a, b) => {
    if (category === 'net_worth') return b.net_worth - a.net_worth;
    if (category === 'chef_level') {
      if (b.level !== a.level) return b.level - a.level;
      return b.xp - a.xp;
    }
    if (category === 'pork_god') return b.total_plates - a.total_plates;
    return b.beauty_score - a.beauty_score;
  });
}

export async function fetchLeaderboardTop50(
  category: LeaderboardCategory,
  localPlayerEntry: LeaderboardEntry,
): Promise<{
  entries: LeaderboardEntry[];
  playerRank: number;
  isCloudLive: boolean;
}> {
  if (supabase) {
    try {
      let query = supabase.from('leaderboard').select('*');
      if (category === 'net_worth') {
        query = query.order('net_worth', { ascending: false });
      } else if (category === 'chef_level') {
        query = query
          .order('level', { ascending: false })
          .order('xp', { ascending: false });
      } else if (category === 'pork_god') {
        query = query.order('total_plates', { ascending: false });
      } else {
        query = query.order('beauty_score', { ascending: false });
      }

      const { data, error } = await query.limit(50);
      if (!error && Array.isArray(data) && data.length > 0) {
        const mapped: LeaderboardEntry[] = data.map((row: Record<string, unknown>) => {
          const id = String(row.user_id ?? '');
          const isMe = id === localPlayerEntry.user_id;
          return {
            user_id: id,
            shop_name: String(row.shop_name ?? 'Cơm Tấm Sài Gòn'),
            cat_skin_id: String(row.cat_skin_id ?? 'orange-tabby'),
            net_worth: Number(row.net_worth ?? row.money ?? 0),
            money: Number(row.money ?? row.net_worth ?? 0),
            level: Number(row.level ?? 1),
            xp: Number(row.xp ?? 0),
            total_plates: Number(row.total_plates ?? 0),
            beauty_score: Number(row.beauty_score ?? 0),
            updated_at: typeof row.updated_at === 'string' ? row.updated_at : undefined,
            isLocalPlayer: isMe,
          };
        });

        let idx = mapped.findIndex((e) => e.user_id === localPlayerEntry.user_id);
        let rank = idx >= 0 ? idx + 1 : mapped.length + 1;

        if (idx === -1) {
          // Compute exact position relative to fetched rows if guest or outside Top 50
          const merged = sortLeaderboardEntries(
            [...mapped, { ...localPlayerEntry, isLocalPlayer: true }],
            category,
          );
          const pos = merged.findIndex((e) => e.isLocalPlayer);
          rank = pos >= 0 ? pos + 1 : mapped.length + 1;
        }

        return {
          entries: mapped,
          playerRank: rank,
          isCloudLive: true,
        };
      }
    } catch {
      // Fallback gracefully to offline rival showcase below
    }
  }

  const combined = sortLeaderboardEntries(
    [
      ...OFFLINE_SAIGON_RIVALS.filter((r) => r.user_id !== localPlayerEntry.user_id),
      { ...localPlayerEntry, isLocalPlayer: true },
    ],
    category,
  ).slice(0, 50);

  const playerIdx = combined.findIndex((e) => e.isLocalPlayer);
  return {
    entries: combined,
    playerRank: playerIdx >= 0 ? playerIdx + 1 : combined.length,
    isCloudLive: false,
  };
}
