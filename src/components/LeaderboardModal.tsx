import { useEffect, useMemo, useState } from 'react';
import {
  ChefHat,
  Cloud,
  Crown,
  Flame,
  Medal,
  RefreshCw,
  Sparkles,
  Wallet,
  X,
} from 'lucide-react';
import { formatVND } from '../data/menu';
import {
  buildLeaderboardSnapshot,
  fetchLeaderboardTop50,
  LeaderboardCategory,
  LeaderboardEntry,
} from '../lib/supabase';
import { useGameStore } from '../store/useGameStore';
import { buildSavePayload } from '../utils/saveSystem';
import { BottomSheetModal } from './BottomSheetModal';
import { CatPreviewCanvas } from './CatPreviewCanvas';

interface LeaderboardModalProps {
  onClose: () => void;
  onOpenAuth?: () => void;
}

const LEADERBOARD_TABS: {
  id: LeaderboardCategory;
  title: string;
  shortTitle: string;
  icon: typeof Wallet;
  accent: string;
}[] = [
  {
    id: 'net_worth',
    title: 'Đại Gia Sài Gòn',
    shortTitle: 'Đại Gia',
    icon: Wallet,
    accent: 'text-[#15803D]',
  },
  {
    id: 'chef_level',
    title: 'Vua Bếp Trưởng',
    shortTitle: 'Bếp Trưởng',
    icon: ChefHat,
    accent: 'text-[#D97706]',
  },
  {
    id: 'pork_god',
    title: 'Thánh Nướng Sườn',
    shortTitle: 'Nướng Sườn',
    icon: Flame,
    accent: 'text-[#C84B24]',
  },
  {
    id: 'best_beauty',
    title: 'Quán Đẹp Nhất',
    shortTitle: 'Quán Đẹp',
    icon: Sparkles,
    accent: 'text-[#7C3AED]',
  },
];

function formatScoreByCategory(
  entry: LeaderboardEntry,
  category: LeaderboardCategory,
): string {
  if (category === 'net_worth') return formatVND(entry.net_worth);
  if (category === 'chef_level') return `LV.${entry.level} · ${entry.xp} XP`;
  if (category === 'pork_god') return `${entry.total_plates.toLocaleString('vi-VN')} dĩa`;
  return `✨ ${entry.beauty_score}`;
}

export function LeaderboardModal({ onClose, onOpenAuth }: LeaderboardModalProps) {
  const [category, setCategory] = useState<LeaderboardCategory>('net_worth');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [playerRank, setPlayerRank] = useState<number>(1);
  const [isCloudLive, setIsCloudLive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshTick, setRefreshTick] = useState(0);

  const cloudUser = useGameStore((s) => s.cloudUser);
  const shopName = useGameStore((s) => s.shopName);
  const cash = useGameStore((s) => s.cash);
  const ownerLevel = useGameStore((s) => s.ownerLevel);
  const ownerXp = useGameStore((s) => s.ownerXp);
  const ownerCatSkinId = useGameStore((s) => s.ownerCatSkinId);
  const ownerOutfit = useGameStore((s) => s.ownerOutfit);
  const ambiancePoints = useGameStore((s) => s.ambiancePoints);
  const totalPlates = useGameStore((s) => s.careerStats.totalPlatesServed);

  const localSnapshot = useMemo(() => {
    const payload = buildSavePayload(useGameStore.getState());
    return buildLeaderboardSnapshot(
      payload,
      cloudUser?.id ?? 'guest-local',
      shopName,
    );
  }, [
    cloudUser?.id,
    shopName,
    cash,
    ownerLevel,
    ownerXp,
    ownerCatSkinId,
    ownerOutfit,
    ambiancePoints,
    totalPlates,
    refreshTick,
  ]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchLeaderboardTop50(category, localSnapshot).then((res) => {
      if (!active) return;
      setEntries(res.entries);
      setPlayerRank(res.playerRank);
      setIsCloudLive(res.isCloudLive);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [category, localSnapshot]);

  const topThree = entries.slice(0, 3);
  const restEntries = entries.slice(3, 50);

  return (
    <BottomSheetModal
      maxWidthClass="md:max-w-2xl lg:max-w-3xl"
      ariaLabelledBy="leaderboard-modal-title"
      header={
        <div className="flex items-center justify-between gap-2 border-b border-[#D6CCB9] bg-[#231D18] px-4 py-3 text-[#F6F1E7] sm:px-5">
          <div className="flex items-center gap-2 min-w-0">
            <Medal className="h-5 w-5 shrink-0 text-[#FCD34D]" />
            <h2 id="leaderboard-modal-title" className="truncate font-display text-base font-bold sm:text-lg">
              Bảng Xếp Hạng Top 50
            </h2>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                isCloudLive
                  ? 'bg-[#065F46] text-[#A7F3D0]'
                  : 'bg-[#3A3129] text-[#FDE68A]'
              }`}
            >
              {isCloudLive ? 'Cloud' : 'Offline'}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setRefreshTick((t) => t + 1)}
              aria-label="Làm mới bảng xếp hạng"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#3A3129] bg-[#27211D] text-[#D6CBB8] hover:bg-[#352E28] hover:text-white"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng bảng xếp hạng"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#D6CBB8] hover:bg-[#352E28] hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      }
      bodyClassName="flex-1 space-y-4 overflow-y-auto overflow-x-hidden p-3.5 sm:p-5"
      footer={
        /* Pinned Current Player Rank Bar at Bottom */
        <div className="flex items-center justify-between gap-2 rounded-xl border border-[#D4841A] bg-[#231D18] px-3 py-2 text-[#F6F1E7]">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-8 min-w-[36px] shrink-0 items-center justify-center rounded-lg bg-[#D97706] px-1.5 font-mono-num text-xs font-extrabold text-white">
              #{playerRank}
            </span>
            <CatPreviewCanvas
              skinId={ownerCatSkinId}
              equippedOutfit={ownerOutfit}
              roleVariant="owner"
              size={38}
              expression="happy"
            />
            <div className="min-w-0">
              <div className="truncate text-xs font-extrabold text-[#FEF3C7] sm:text-sm">
                {shopName} <span className="text-[10px] text-[#FBBF24]">(Bạn)</span>
              </div>
              <div className="font-mono-num text-xs font-bold text-[#6EE7B7]">
                {formatScoreByCategory(localSnapshot, category)}
              </div>
            </div>
          </div>

          {!cloudUser && onOpenAuth ? (
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-lg bg-[#0284C7] px-2.5 text-xs font-bold text-white hover:bg-[#0369A1]"
            >
              <Cloud className="h-3.5 w-3.5" />
              <span>Đua Top Cloud</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] shrink-0 rounded-lg bg-[#3A3129] px-3 text-xs font-bold text-[#F6F1E7] hover:bg-[#4A3F35]"
            >
              Đóng
            </button>
          )}
        </div>
      }
    >
      {/* 4 Category Tabs */}
      <div
        role="tablist"
        aria-label="4 hạng mục xếp hạng"
        className="grid grid-cols-2 gap-1.5 rounded-xl border border-[#D6CCB9] bg-[#EFE9DC] p-1 sm:grid-cols-4"
      >
        {LEADERBOARD_TABS.map((t) => {
          const Icon = t.icon;
          const active = category === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setCategory(t.id)}
              className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-bold transition-colors ${
                active
                  ? 'bg-[#27211D] text-[#FCD34D] shadow-xs'
                  : 'text-[#574C40] hover:bg-white/60'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">{t.title}</span>
              <span className="sm:hidden">{t.shortTitle}</span>
            </button>
          );
        })}
      </div>

      {/* Top 1–3 Podium with Chibi Cat Avatars (`drawCuteCat`) */}
      {topThree.length > 0 && (
        <div className="grid grid-cols-3 items-end gap-2 pt-1 sm:gap-3">
          {[topThree[1], topThree[0], topThree[2]].map((item, podiumSlot) => {
            if (!item) {
              return <div key={`empty-${podiumSlot}`} />;
            }
            const actualRank = podiumSlot === 1 ? 1 : podiumSlot === 0 ? 2 : 3;
            const isFirst = actualRank === 1;
            const cardStyle =
              actualRank === 1
                ? 'border-2 border-[#F59E0B] bg-gradient-to-b from-[#FFFBEB] to-[#FEF3C7] pb-3.5 pt-3 shadow-md'
                : actualRank === 2
                  ? 'border border-[#94A3B8] bg-gradient-to-b from-[#F8FAFC] to-[#E2E8F0] py-2.5'
                  : 'border border-[#D97706]/50 bg-gradient-to-b from-[#FFF7ED] to-[#FFEDD5] py-2.5';
            const medalLabel =
              actualRank === 1 ? '🥇 #1' : actualRank === 2 ? '🥈 #2' : '🥉 #3';

            return (
              <div
                key={item.user_id}
                className={`relative flex flex-col items-center rounded-2xl px-2 text-center ${cardStyle} ${
                  item.isLocalPlayer ? 'ring-2 ring-[#C84B24]' : ''
                }`}
              >
                {isFirst && (
                  <Crown className="mb-0.5 h-4 w-4 text-[#D97706]" aria-hidden="true" />
                )}
                <span className="rounded-full bg-[#231D18] px-2 py-0.5 font-mono-num text-[10px] font-extrabold text-[#FCD34D]">
                  {medalLabel}
                </span>

                <div className="my-1">
                  <CatPreviewCanvas
                    skinId={item.cat_skin_id}
                    equippedOutfit={item.isLocalPlayer ? ownerOutfit : item.cat_outfit}
                    roleVariant="owner"
                    size={isFirst ? 56 : 46}
                    animated={isFirst}
                    expression={isFirst ? 'happy' : 'normal'}
                  />
                </div>

                <div className="w-full truncate text-xs font-extrabold text-[#231C16]">
                  {item.shop_name}
                </div>
                <div className="mt-0.5 font-mono-num text-[11px] font-extrabold text-[#C84B24]">
                  {formatScoreByCategory(item, category)}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Ranks #4 – #50 List */}
      <div className="divide-y divide-[#EAE3D5] rounded-2xl border border-[#D6CCB9] bg-white">
        {restEntries.map((entry, idx) => {
          const rank = idx + 4;
          return (
            <div
              key={entry.user_id}
              className={`flex items-center justify-between gap-2.5 px-3 py-2 ${
                entry.isLocalPlayer ? 'bg-[#FFF7ED]' : ''
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-7 shrink-0 font-mono-num text-xs font-extrabold text-[#7A6E61]">
                  #{rank}
                </span>
                <CatPreviewCanvas
                  skinId={entry.cat_skin_id}
                  equippedOutfit={entry.isLocalPlayer ? ownerOutfit : entry.cat_outfit}
                  roleVariant="preview"
                  size={36}
                />
                <div className="min-w-0">
                  <div className="truncate text-xs font-bold text-[#231C16] sm:text-sm">
                    {entry.shop_name}
                    {entry.isLocalPlayer && (
                      <span className="ml-1 rounded bg-[#C84B24] px-1.5 py-0.5 text-[9px] font-extrabold text-white">
                        Bạn
                      </span>
                    )}
                  </div>
                  <div className="font-mono-num text-[10px] text-[#7A6E61]">
                    LV.{entry.level} · {entry.total_plates} dĩa · ✨{entry.beauty_score}
                  </div>
                </div>
              </div>

              <span className="shrink-0 font-mono-num text-xs font-extrabold text-[#1F5E55] sm:text-sm">
                {formatScoreByCategory(entry, category)}
              </span>
            </div>
          );
        })}
      </div>
    </BottomSheetModal>
  );
}
