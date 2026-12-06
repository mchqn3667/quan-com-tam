import { Building2, Check, Flame, Lock, ShieldAlert, Sparkles, X, Zap } from 'lucide-react';
import { computeBranchDailyRent } from '../data/branches';
import {
  BACKUP_GENERATOR_UPGRADE,
  DOUBLE_TOPPING_CABINET_UPGRADE,
  GRILL_CAPACITY_TIERS,
  SHOP_EXPANSION_TIERS,
  WARMING_TRAY_TIERS,
} from '../data/expansions';
import {
  EXPANSION_LEVEL_REQUIREMENTS,
  getXpRequiredForLevel,
} from '../data/levels';
import { formatVND } from '../data/menu';
import { useGameStore } from '../store/useGameStore';
import { BottomSheetModal } from './BottomSheetModal';

interface ExpansionModalProps {
  onClose: () => void;
}

export function ExpansionModal({ onClose }: ExpansionModalProps) {
  const activeBranchId = useGameStore((s) => s.activeBranchId);
  const cash = useGameStore((s) => s.cash);
  const ownerLevel = useGameStore((s) => s.ownerLevel);
  const ownerXp = useGameStore((s) => s.ownerXp);
  const expansionLevel = useGameStore((s) => s.expansionLevel);
  const grillLevel = useGameStore((s) => s.grillLevel);
  const warmingTrayLevel = useGameStore((s) => s.warmingTrayLevel);
  const hasDoubleToppingCabinet = useGameStore((s) => s.hasDoubleToppingCabinet);
  const hasGenerator = useGameStore((s) => s.hasGenerator);

  const upgradeShopSize = useGameStore((s) => s.upgradeShopSize);
  const upgradeGrillCapacity = useGameStore((s) => s.upgradeGrillCapacity);
  const upgradeWarmingTrayCapacity = useGameStore((s) => s.upgradeWarmingTrayCapacity);
  const buyDoubleToppingCabinet = useGameStore((s) => s.buyDoubleToppingCabinet);
  const buyBackupGenerator = useGameStore((s) => s.buyBackupGenerator);

  const nextGrill = GRILL_CAPACITY_TIERS.find((t) => t.level === grillLevel + 1);
  const nextTray = WARMING_TRAY_TIERS.find((t) => t.level === warmingTrayLevel + 1);

  return (
    <BottomSheetModal
      ariaLabelledBy="expansion-modal-title"
      header={
        <div className="flex items-center justify-between gap-3 border-b border-[#D6CCB9] bg-[#231D18] px-4 py-3 text-[#F6F1E7] sm:px-6 sm:py-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <Building2 className="h-5 w-5 shrink-0 text-[#FCD34D]" aria-hidden="true" />
            <div className="min-w-0">
              <h2 id="expansion-modal-title" className="font-display text-lg font-bold sm:text-xl">
                Mở rộng Quy mô Quán & Khu Bếp
              </h2>
              <p className="text-xs text-[#C7BAA5]">
                Nâng cấp mặt bằng giữ nguyên toàn bộ bàn ghế, bếp và trang trí đã đặt
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-4 shrink-0">
            <span className="font-mono-num text-sm font-bold text-[#6EE7B7]">
              {formatVND(cash)}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg p-1.5 text-[#D6CBB8] hover:bg-[#352E28] hover:text-white"
              aria-label="Đóng cửa sổ Mở rộng Quán"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      }
      bodyClassName="grid flex-1 gap-6 overflow-y-auto overflow-x-hidden p-4 sm:p-6 md:grid-cols-12"
      footer={
        <button
          type="button"
          onClick={onClose}
          className="flex min-h-[44px] w-full items-center justify-center rounded-xl bg-[#C84B24] px-5 text-sm font-bold text-white hover:bg-[#A63A19]"
        >
          Xong & Đóng
        </button>
      }
    >
          {/* Column 1: 4-Tier Floor Expansion */}
          <div className="space-y-3 md:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#231C16]">
                1. Nâng cấp Mặt bằng 4 Cấp (A* & Lưới Canvas động)
              </h3>
              <div className="flex items-center gap-2 rounded-lg border border-[#FCD34D] bg-[#FFFBEB] px-2.5 py-1 text-xs">
                <span className="font-extrabold text-[#B45309]">LV.{ownerLevel}</span>
                <div className="h-2 w-20 overflow-hidden rounded-full bg-[#E5DEC9]">
                  <div
                    className="h-full bg-[#D97706] transition-all"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.round((ownerXp / getXpRequiredForLevel(ownerLevel)) * 100),
                      )}%`,
                    }}
                  />
                </div>
                <span className="font-mono-num text-[11px] font-semibold text-[#78350F]">
                  {ownerXp}/{getXpRequiredForLevel(ownerLevel)} XP
                </span>
              </div>
            </div>
            <div className="space-y-2.5">
              {SHOP_EXPANSION_TIERS.map((tier) => {
                const isOwned = expansionLevel >= tier.level;
                const isCurrent = expansionLevel === tier.level;
                const isNext = expansionLevel + 1 === tier.level;
                const canAfford = cash >= tier.upgradeCost;
                const requiredLv = EXPANSION_LEVEL_REQUIREMENTS[tier.level];
                const isLevelUnlocked = ownerLevel >= requiredLv;

                return (
                  <div
                    key={tier.level}
                    className={`rounded-xl border p-3.5 ${
                      isCurrent
                        ? 'border-[#1F5E55] bg-[#ECFDF5]'
                        : isOwned
                          ? 'border-[#D6CCB9] bg-[#EFE9DC]/60'
                          : !isLevelUnlocked
                            ? 'border-[#E5DEC9] bg-[#FAF6EE]'
                            : 'border-[#D6CCB9] bg-white'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5 text-sm font-bold text-[#231C16]">
                          <span>{tier.name}</span>
                          {!isOwned && !isLevelUnlocked && (
                            <span className="inline-flex items-center gap-1 rounded bg-[#FEE2E2] px-1.5 py-0.5 text-[10px] font-extrabold text-[#B91C1C]">
                              <Lock className="h-3 w-3" aria-hidden="true" />
                              Yêu cầu Level {requiredLv}
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 flex flex-wrap gap-x-2.5 text-[11px] font-semibold text-[#1F5E55]">
                          <span>Lưới {tier.gridWidth}×{tier.gridHeight}</span>
                          <span>·</span>
                          <span>Tối đa {tier.maxTables} bàn</span>
                          <span>·</span>
                          <span>{tier.maxStaff} nhân viên</span>
                          <span>·</span>
                          <span className="text-[#B45309]">
                            Thuê {formatVND(computeBranchDailyRent(activeBranchId, tier.level))}/ngày
                          </span>
                        </div>
                      </div>

                      {isOwned ? (
                        <span className="inline-flex items-center gap-1 rounded-md bg-[#D1FAE5] px-2.5 py-1 text-xs font-bold text-[#065F46] whitespace-nowrap">
                          <Check className="h-3.5 w-3.5" />
                          <span>{isCurrent ? 'Đang dùng' : 'Đã qua'}</span>
                        </span>
                      ) : !isLevelUnlocked ? (
                        <div className="text-right">
                          <span className="inline-flex items-center gap-1 rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-2.5 py-1.5 text-xs font-bold text-[#991B1B] whitespace-nowrap">
                            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>🔒 Yêu cầu Level {requiredLv}</span>
                          </span>
                          <div className="mt-1 font-mono-num text-[10px] font-semibold text-[#7A6E61]">
                            XP hiện tại: {ownerXp}/{getXpRequiredForLevel(ownerLevel)} (LV.{ownerLevel})
                          </div>
                        </div>
                      ) : isNext ? (
                        <button
                          type="button"
                          onClick={upgradeShopSize}
                          disabled={!canAfford}
                          className="min-h-[44px] rounded-lg bg-[#C84B24] px-3.5 font-mono-num text-xs font-bold text-white transition-colors hover:bg-[#A63A19] disabled:cursor-not-allowed disabled:bg-[#D6CCB9] disabled:text-[#65594C] whitespace-nowrap"
                        >
                          Mở rộng · {formatVND(tier.upgradeCost)}
                        </button>
                      ) : (
                        <span className="font-mono-num text-xs font-bold text-[#7A6E61] whitespace-nowrap">
                          Cần Cấp {tier.level - 1} · {formatVND(tier.upgradeCost)}
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#65594C]">
                      {tier.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Column 2: Kitchen Capacity & Infrastructure */}
          <div className="space-y-3 md:col-span-5">
            <h3 className="text-sm font-bold text-[#231C16]">
              2. Mở rộng Công suất Khu Bếp & Hạ tầng
            </h3>

            {/* Grill Capacity */}
            <div className="rounded-xl border border-[#D6CCB9] bg-white p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#C84B24]">
                <Flame className="h-4 w-4" />
                <span>Dàn Bếp than chính (3 → 4 → 6 vỉ)</span>
              </div>
              <p className="mt-1 text-xs font-semibold text-[#231C16]">
                Hiện tại: {GRILL_CAPACITY_TIERS[grillLevel - 1].name}
              </p>
              {nextGrill ? (
                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[#65594C]">{nextGrill.summary}</span>
                  <button
                    type="button"
                    onClick={upgradeGrillCapacity}
                    disabled={cash < nextGrill.cost}
                    className="min-h-[44px] shrink-0 rounded-lg bg-[#1F5E55] px-3 font-mono-num text-xs font-bold text-white hover:bg-[#164740] disabled:cursor-not-allowed disabled:bg-[#D6CCB9] disabled:text-[#65594C]"
                  >
                    {formatVND(nextGrill.cost)}
                  </button>
                </div>
              ) : (
                <p className="mt-1.5 text-xs font-bold text-[#1F7A5A]">
                  Đã đạt tối đa 6 vỉ trên dàn bếp chính!
                </p>
              )}
            </div>

            {/* Warming Tray Capacity */}
            <div className="rounded-xl border border-[#D6CCB9] bg-white p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#D4841A]">
                <Sparkles className="h-4 w-4" />
                <span>Khay giữ nóng sườn chín (4 → 8 → 12 miếng)</span>
              </div>
              <p className="mt-1 text-xs font-semibold text-[#231C16]">
                Hiện tại: {WARMING_TRAY_TIERS[warmingTrayLevel - 1].name}
              </p>
              {nextTray ? (
                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[#65594C]">{nextTray.summary}</span>
                  <button
                    type="button"
                    onClick={upgradeWarmingTrayCapacity}
                    disabled={cash < nextTray.cost}
                    className="min-h-[44px] shrink-0 rounded-lg bg-[#1F5E55] px-3 font-mono-num text-xs font-bold text-white hover:bg-[#164740] disabled:cursor-not-allowed disabled:bg-[#D6CCB9] disabled:text-[#65594C]"
                  >
                    {formatVND(nextTray.cost)}
                  </button>
                </div>
              ) : (
                <p className="mt-1.5 text-xs font-bold text-[#1F7A5A]">
                  Đã đạt khay giữ nóng công nghiệp tối đa!
                </p>
              )}
            </div>

            {/* Double Topping Cabinet */}
            <div className="rounded-xl border border-[#D6CCB9] bg-white p-3.5">
              <div className="text-xs font-bold text-[#231C16]">
                {DOUBLE_TOPPING_CABINET_UPGRADE.name}
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-[#65594C]">
                {DOUBLE_TOPPING_CABINET_UPGRADE.description}
              </p>
              <div className="mt-2.5 flex justify-end">
                {hasDoubleToppingCabinet ? (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#1F7A5A]">
                    <Check className="h-4 w-4" /> Đã lắp đặt (+30% tốc độ)
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={buyDoubleToppingCabinet}
                    disabled={cash < DOUBLE_TOPPING_CABINET_UPGRADE.cost}
                    className="h-9 rounded-lg bg-[#1F5E55] px-3.5 font-mono-num text-xs font-bold text-white hover:bg-[#164740] disabled:cursor-not-allowed disabled:bg-[#D6CCB9] disabled:text-[#65594C]"
                  >
                    Mua · {formatVND(DOUBLE_TOPPING_CABINET_UPGRADE.cost)}
                  </button>
                )}
              </div>
            </div>

            {/* Backup Generator */}
            <div className="rounded-xl border border-[#D6CCB9] bg-white p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#231C16]">
                <Zap className="h-4 w-4 text-[#D97706]" />
                <span>{BACKUP_GENERATOR_UPGRADE.name}</span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-[#65594C]">
                {BACKUP_GENERATOR_UPGRADE.description}
              </p>
              <div className="mt-2.5 flex justify-end">
                {hasGenerator ? (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#1F7A5A]">
                    <Check className="h-4 w-4" /> Đã trang bị chống cúp điện
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={buyBackupGenerator}
                    disabled={cash < BACKUP_GENERATOR_UPGRADE.cost}
                    className="h-9 rounded-lg bg-[#D4841A] px-3.5 font-mono-num text-xs font-bold text-white hover:bg-[#B86E10] disabled:cursor-not-allowed disabled:bg-[#D6CCB9] disabled:text-[#65594C]"
                  >
                    <span className="inline-flex items-center gap-1">
                      <ShieldAlert className="h-3.5 w-3.5" />
                      Mua · {formatVND(BACKUP_GENERATOR_UPGRADE.cost)}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>
    </BottomSheetModal>
  );
}
