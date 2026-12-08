import { useMemo, useState } from 'react';
import {
  Cat,
  Check,
  Coins,
  Flame,
  Gift,
  Heart,
  Package,
  Shield,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { CAT_SKIN_MAP } from '../data/catSkins';
import {
  DailyRewardDefinition,
  MAX_FREEZE_SHIELDS,
  evaluateDailyLoginStatus,
  getDailyRewardForDay,
  getHighestStreakTitle,
  getNextMilestoneInfo,
  getStreakTierVisual,
} from '../data/dailyRewards';
import { formatVND } from '../data/menu';
import { DailyClaimResult, useGameStore } from '../store/useGameStore';
import { BottomSheetModal } from './BottomSheetModal';
import { CatPreviewCanvas } from './CatPreviewCanvas';

interface DailyRewardModalProps {
  onClose: () => void;
}

function renderRewardIcon(def: DailyRewardDefinition, isActive: boolean) {
  const iconClass = isActive ? 'h-5 w-5 text-[#C84B24]' : 'h-4 w-4 text-[#7A6352]';
  if (def.kind === 'weekly_skin') {
    return <Cat className="h-5 w-5 text-[#D97706]" aria-hidden="true" />;
  }
  if (def.kind === 'market_pack' || def.kind === 'mega_pack') {
    return <Package className={iconClass} aria-hidden="true" />;
  }
  if (def.kind === 'cash_xp') {
    return <Sparkles className={iconClass} aria-hidden="true" />;
  }
  return <Coins className={iconClass} aria-hidden="true" />;
}

export function DailyRewardModal({ onClose }: DailyRewardModalProps) {
  const dailyLogin = useGameStore((s) => s.dailyLogin);
  const ownerCatSkinId = useGameStore((s) => s.ownerCatSkinId);
  const ownerOutfit = useGameStore((s) => s.ownerOutfit);
  const claimDailyReward = useGameStore((s) => s.claimDailyReward);

  const [claimResult, setClaimResult] = useState<DailyClaimResult | null>(null);

  const evaluation = useMemo(
    () => evaluateDailyLoginStatus(dailyLogin),
    [dailyLogin],
  );

  const displayStreak = claimResult
    ? claimResult.newStreak
    : evaluation.effectiveStreak;
  const focusDay = evaluation.canClaimToday
    ? evaluation.nextClaimDay
    : Math.max(1, evaluation.effectiveStreak);
  const weekIndex = Math.floor((focusDay - 1) / 7);
  const weekNumber = weekIndex + 1;
  const weekStart = weekIndex * 7 + 1;

  const weekRewards = useMemo(
    () => Array.from({ length: 7 }, (_, i) => getDailyRewardForDay(weekStart + i)),
    [weekStart],
  );

  const multiplier = weekRewards[0]?.multiplier ?? 1;
  const tierVisual = getStreakTierVisual(Math.max(displayStreak, evaluation.canClaimToday ? evaluation.nextClaimDay : displayStreak));
  const nextMilestone = getNextMilestoneInfo(displayStreak);
  const highestTitle = getHighestStreakTitle(dailyLogin.bestStreak);

  // Progress ratio within the current milestone segment
  const milestonePct = Math.min(
    100,
    Math.max(4, Math.round((displayStreak / nextMilestone.targetDay) * 100)),
  );

  const handleClaim = () => {
    const res = claimDailyReward();
    if (res) {
      setClaimResult(res);
    }
  };

  const unlockedSkin = claimResult?.unlockedSkinId
    ? CAT_SKIN_MAP[claimResult.unlockedSkinId]
    : null;

  const showShieldBanner =
    Boolean(claimResult?.shieldSavedStreak) || evaluation.willConsumeShield;
  const rescuedStreakDays =
    claimResult?.shieldSavedStreak ?? evaluation.shieldSavedStreak ?? displayStreak;

  const headerNode = (
    <div className="flex items-center justify-between gap-2 border-b border-[#EADBC8] bg-gradient-to-r from-[#FFF8EE] via-[#FFF3E0] to-[#FCEEE5] px-4 py-3 text-[#43322B]">
      <div className="flex min-w-0 items-center gap-2.5">
        <div className="shrink-0 overflow-hidden rounded-2xl border border-[#EADBC8] bg-[#FFFDF9] p-0.5 shadow-sm">
          <CatPreviewCanvas
            skinId={ownerCatSkinId}
            equippedOutfit={ownerOutfit}
            roleVariant="owner"
            size={52}
            animated
            interactivePet
            expression={claimResult ? 'love' : 'happy'}
          />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <h2 className="font-display text-base font-extrabold text-[#43322B] sm:text-lg">
              Điểm Danh Quán
            </h2>
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono-num text-[11px] font-extrabold ${tierVisual.badgeBg} ${tierVisual.badgeText} ${tierVisual.borderColor}`}
            >
              <Flame
                className="h-3.5 w-3.5"
                style={{ color: tierVisual.flameColor }}
                aria-hidden="true"
              />
              Chuỗi {displayStreak} ngày
              {tierVisual.sparkle && (
                <Sparkles className="h-3 w-3 text-[#D97706]" aria-hidden="true" />
              )}
            </span>
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-[#7A6352]">
            <span className="rounded-md bg-[#FFFDF9] px-1.5 py-0.5 border border-[#EADBC8]">
              Kỷ lục: <strong className="font-mono-num text-[#43322B]">{dailyLogin.bestStreak}</strong>
            </span>
            <span className="inline-flex items-center gap-1 rounded-md bg-[#EEF8FF] px-1.5 py-0.5 border border-[#BAE6FD] text-[#0369A1]">
              <Shield className="h-3 w-3" aria-hidden="true" />
              Khiên: <strong className="font-mono-num">{dailyLogin.freezeShields}/{MAX_FREEZE_SHIELDS}</strong>
            </span>
            <span className="rounded-md bg-[#FFF7ED] px-1.5 py-0.5 border border-[#FED7AA] text-[#C2410C] font-mono-num">
              x{multiplier.toFixed(1)}
            </span>
            {highestTitle && (
              <span className="hidden sm:inline-flex items-center gap-1 rounded-md bg-[#FDF2F8] px-1.5 py-0.5 border border-[#FBCFE8] text-[#BE185D]">
                <Star className="h-3 w-3 fill-[#F472B6] text-[#F472B6]" aria-hidden="true" />
                {highestTitle}
              </span>
            )}
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={onClose}
        aria-label="Đóng điểm danh"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#EADBC8] bg-[#FFFDF9] text-[#6B5447] transition-colors hover:bg-[#FCEEE5] hover:text-[#43322B]"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );

  const footerNode = (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="text-[11px] font-semibold text-[#7A6352]">
        Tổng tích lũy:{' '}
        <strong className="font-mono-num text-[#43322B]">
          {dailyLogin.totalClaimedDays} ngày
        </strong>{' '}
        · Tuần {weekNumber}
      </div>

      {evaluation.canClaimToday ? (
        <button
          type="button"
          onClick={handleClaim}
          className="inline-flex min-h-11 flex-1 sm:flex-none items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#EA580C] to-[#F59E0B] px-5 py-2.5 text-sm font-extrabold text-white shadow-md transition-transform active:scale-95 hover:brightness-105"
        >
          <Gift className="h-4 w-4" aria-hidden="true" />
          Nhận Quà Ngày {evaluation.nextClaimDay}
        </button>
      ) : (
        <div className="flex items-center gap-2">
          <span className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-2 text-xs font-extrabold text-[#047857]">
            <Check className="h-4 w-4" aria-hidden="true" />
            Đã nhận hôm nay · Hẹn ngày mai!
          </span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 rounded-xl border border-[#D6CCB9] bg-[#FFFDF9] px-4 py-2 text-xs font-extrabold text-[#43322B] hover:bg-[#FAF4E8]"
          >
            Vào Quán
          </button>
        </div>
      )}
    </div>
  );

  const day1To6 = weekRewards.slice(0, 6);
  const day7 = weekRewards[6];

  return (
    <BottomSheetModal
      header={headerNode}
      footer={footerNode}
      maxWidthClass="md:max-w-xl"
      bodyClassName="flex-1 overflow-y-auto overflow-x-hidden bg-[#FAF4E8] p-3.5 sm:p-5 space-y-3.5"
      ariaLabel="Điểm danh chuỗi vô tận"
    >
      {/* Shield Rescue Notice */}
      {showShieldBanner && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-[#7DD3FC] bg-[#F0F9FF] px-3.5 py-2.5 text-xs font-bold text-[#0369A1] shadow-sm">
          <Shield className="h-5 w-5 shrink-0 text-[#0284C7]" aria-hidden="true" />
          <span>
            🛡️ Khiên Giữ Chuỗi đã cứu chuỗi{' '}
            <strong className="font-mono-num">{rescuedStreakDays} ngày</strong> của bạn!
          </span>
        </div>
      )}

      {/* Broken Streak Gentle Notice */}
      {evaluation.wasBroken && !claimResult && (
        <div className="rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-2 text-xs font-semibold text-[#92400E]">
          Chuỗi trước vừa tạm ngắt — bắt đầu lại Ngày 1 nhé! Kỷ lục{' '}
          <strong className="font-mono-num">{dailyLogin.bestStreak} ngày</strong> vẫn được giữ nguyên.
        </div>
      )}

      {/* Claim Celebration Card */}
      {claimResult && (
        <div className="relative overflow-hidden rounded-2xl border-2 border-[#FDBA74] bg-gradient-to-br from-[#FFFDF9] via-[#FFF7ED] to-[#FDF2F8] p-3.5 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FEF3C7] text-[#D97706]">
                <Heart className="h-4 w-4 fill-[#F43F5E] text-[#F43F5E]" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs font-extrabold text-[#43322B]">
                  Nhận quà Ngày {claimResult.claimedDay} thành công!
                </p>
                <div className="mt-0.5 flex flex-wrap gap-1.5 text-[11px] font-bold">
                  {claimResult.cashGained > 0 && (
                    <span className="rounded-md bg-[#ECFDF5] px-1.5 py-0.5 font-mono-num text-[#047857]">
                      +{formatVND(claimResult.cashGained)}
                    </span>
                  )}
                  {claimResult.xpGained > 0 && (
                    <span className="rounded-md bg-[#FEF3C7] px-1.5 py-0.5 font-mono-num text-[#B45309]">
                      +{claimResult.xpGained} XP
                    </span>
                  )}
                  {Object.keys(claimResult.ingredientsAdded).length > 0 && (
                    <span className="rounded-md bg-[#FFF7ED] px-1.5 py-0.5 text-[#C2410C]">
                      +Gói nguyên liệu & nước
                    </span>
                  )}
                  {claimResult.shieldGranted && (
                    <span className="rounded-md bg-[#E0F2FE] px-1.5 py-0.5 text-[#0369A1]">
                      +1 🛡️ Khiên
                    </span>
                  )}
                </div>
              </div>
            </div>
            <Sparkles className="h-5 w-5 shrink-0 text-[#F59E0B]" aria-hidden="true" />
          </div>

          {claimResult.milestone && (
            <div className="mt-2.5 rounded-xl border border-[#FBCFE8] bg-[#FDF2F8] px-3 py-1.5 text-[11px] font-extrabold text-[#BE185D]">
              🏆 Mốc {claimResult.milestone.day} ngày · Danh hiệu "{claimResult.milestone.title}"!
            </div>
          )}

          {unlockedSkin && (
            <div className="mt-2.5 flex items-center gap-3 rounded-xl border border-[#FDE68A] bg-[#FFFDF9] p-2.5">
              <CatPreviewCanvas
                skinId={unlockedSkin.id}
                size={54}
                animated
                interactivePet
                expression="love"
              />
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#D97706]">
                  Mở khóa Skin Mèo Mới
                </p>
                <p className="truncate font-display text-sm font-extrabold text-[#43322B]">
                  {unlockedSkin.name} ({unlockedSkin.nickname})
                </p>
                <p className="text-[11px] font-semibold text-[#7A6352]">
                  Vào tủ Skin để mặc cho Mèo Chủ Quán hoặc nhân viên!
                </p>
              </div>
            </div>
          )}

          {claimResult.fallbackUsed && (
            <p className="mt-2 text-[11px] font-semibold text-[#7A6352]">
              Bạn đã sở hữu đủ 20 giống Mèo → quy đổi thành gói thưởng lớn Tiền + XP!
            </p>
          )}
        </div>
      )}

      {/* Current Week Header */}
      <div className="flex items-center justify-between">
        <span className="text-xs font-extrabold uppercase tracking-wide text-[#6B5447]">
          Tuần {weekNumber} · Ngày {weekStart} – {weekStart + 6}
        </span>
        <span className="rounded-full bg-[#FFFDF9] border border-[#EADBC8] px-2.5 py-0.5 font-mono-num text-[11px] font-bold text-[#9A5B25]">
          Hệ số x{multiplier.toFixed(1)}
        </span>
      </div>

      {/* Days 1..6 Compact Grid */}
      <div className="grid grid-cols-3 gap-2">
        {day1To6.map((def) => {
          const isClaimed =
            !evaluation.wasBroken && def.day <= displayStreak;
          const isToday =
            evaluation.canClaimToday && def.day === evaluation.nextClaimDay;

          return (
            <div
              key={def.day}
              className={`relative flex flex-col items-center justify-between rounded-2xl border p-2.5 text-center transition-all ${
                isToday
                  ? 'border-2 border-[#EA580C] bg-[#FFFDF9] shadow-md ring-2 ring-[#FED7AA]'
                  : isClaimed
                    ? 'border-[#A7F3D0] bg-[#ECFDF5]/80 text-[#065F46]'
                    : 'border-[#E5D8C5] bg-[#FFFDF9]/90 text-[#43322B]'
              }`}
            >
              <div className="flex w-full items-center justify-between text-[10px] font-extrabold">
                <span className={isToday ? 'text-[#C2410C]' : 'text-[#8C7362]'}>
                  Ngày {def.day}
                </span>
                {isClaimed ? (
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#10B981] text-white">
                    <Check className="h-2.5 w-2.5" />
                  </span>
                ) : isToday ? (
                  <span className="rounded-full bg-[#EA580C] px-1.5 py-0.5 text-[9px] text-white">
                    Nhận
                  </span>
                ) : null}
              </div>

              <div
                className={`my-2 flex h-9 w-9 items-center justify-center rounded-xl ${
                  isToday
                    ? 'bg-[#FFEDD5]'
                    : isClaimed
                      ? 'bg-[#D1FAE5]'
                      : 'bg-[#FAF4E8]'
                }`}
              >
                {renderRewardIcon(def, isToday)}
              </div>

              <p className="line-clamp-2 text-[11px] font-extrabold leading-tight">
                {def.shortTitle}
              </p>

              {(def.grantsShield || def.milestone) && (
                <div className="mt-1 flex flex-wrap justify-center gap-1">
                  {def.grantsShield && (
                    <span className="rounded bg-[#E0F2FE] px-1 py-0.5 text-[9px] font-extrabold text-[#0369A1]">
                      +🛡️
                    </span>
                  )}
                  {def.milestone && (
                    <span className="rounded bg-[#FDF2F8] px-1 py-0.5 text-[9px] font-extrabold text-[#BE185D]">
                      ★ Mốc
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Day 7 Featured Full-Width Card */}
      {day7 && (() => {
        const isClaimed = !evaluation.wasBroken && day7.day <= displayStreak;
        const isToday =
          evaluation.canClaimToday && day7.day === evaluation.nextClaimDay;

        return (
          <div
            className={`relative flex items-center justify-between gap-3 rounded-2xl border p-3.5 transition-all ${
              isToday
                ? 'border-2 border-[#D97706] bg-gradient-to-r from-[#FFFBEB] via-[#FFF7ED] to-[#FDF2F8] shadow-md ring-2 ring-[#FDE68A]'
                : isClaimed
                  ? 'border-[#A7F3D0] bg-[#ECFDF5]'
                  : 'border-[#F3D5A5] bg-gradient-to-r from-[#FFFDF9] to-[#FFF7ED]'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#FDE68A] bg-[#FEF3C7]">
                <Cat className="h-6 w-6 text-[#D97706]" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono-num text-xs font-extrabold text-[#B45309]">
                    Ngày {day7.day} ★
                  </span>
                  {isToday && (
                    <span className="rounded-full bg-[#EA580C] px-2 py-0.5 text-[10px] font-extrabold text-white">
                      Hôm nay
                    </span>
                  )}
                  {isClaimed && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-[#10B981] px-2 py-0.5 text-[10px] font-extrabold text-white">
                      <Check className="h-3 w-3" /> Đã nhận
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-sm font-extrabold text-[#43322B]">
                  1 Skin Mèo Miễn Phí
                </p>
                <p className="text-[11px] font-semibold text-[#7A6352]">
                  Ưu tiên dòng Pastel / Xù · Đủ 20 skin đổi{' '}
                  <span className="font-mono-num font-bold text-[#047857]">
                    {formatVND(day7.fallbackCash)}
                  </span>{' '}
                  +{' '}
                  <span className="font-mono-num font-bold text-[#B45309]">
                    {day7.fallbackXp} XP
                  </span>
                </p>
              </div>
            </div>

            <div className="flex shrink-0 flex-col items-end gap-1">
              {day7.grantsShield && (
                <span className="rounded-lg border border-[#7DD3FC] bg-[#E0F2FE] px-2 py-0.5 text-[10px] font-extrabold text-[#0369A1]">
                  +1 🛡️ Khiên
                </span>
              )}
              {day7.milestone && (
                <span className="rounded-lg border border-[#FBCFE8] bg-[#FDF2F8] px-2 py-0.5 text-[10px] font-extrabold text-[#BE185D]">
                  +{formatVND(day7.milestone.cash)}
                </span>
              )}
            </div>
          </div>
        );
      })()}

      {/* Next Milestone Progress Bar */}
      <div className="rounded-2xl border border-[#EADBC8] bg-[#FFFDF9] p-3">
        <div className="flex items-center justify-between gap-2 text-xs font-extrabold text-[#43322B]">
          <span>
            Còn <span className="font-mono-num text-[#EA580C]">{nextMilestone.daysRemaining} ngày</span> → Mốc{' '}
            <span className="font-mono-num">{nextMilestone.targetDay} ngày</span>
          </span>
          <span className="font-mono-num text-[11px] text-[#7A6352]">
            {displayStreak}/{nextMilestone.targetDay}
          </span>
        </div>
        <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#EFE5D6]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#FB923C] via-[#F59E0B] to-[#F472B6] transition-all duration-300"
            style={{ width: `${milestonePct}%` }}
          />
        </div>
        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1 text-[11px] font-semibold text-[#7A6352]">
          <span>
            Thưởng mốc: <strong className="font-mono-num text-[#047857]">+{formatVND(nextMilestone.bonus.cash)}</strong> ·{' '}
            <strong className="font-mono-num text-[#B45309]">+{nextMilestone.bonus.xp} XP</strong>
            {nextMilestone.includesShield ? ' · +1 🛡️ Khiên' : ''}
          </span>
          <span className="font-bold text-[#BE185D]">"{nextMilestone.bonus.title}"</span>
        </div>
      </div>
    </BottomSheetModal>
  );
}
