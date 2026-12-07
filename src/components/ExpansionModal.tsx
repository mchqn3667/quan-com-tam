import { useState } from 'react';
import {
  Building2,
  Check,
  Flame,
  HelpCircle,
  Lock,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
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
  const [openInfoKey, setOpenInfoKey] = useState<string | null>(null);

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
        <div className="flex items-center justify-between gap-2 border-b border-[#D6CCB9] bg-[#231D18] px-4 py-3 text-[#F6F1E7] sm:px-5">
          <div className="flex items-center gap-2 min-w-0">
            <Building2 className="h-5 w-5 shrink-0 text-[#FCD34D]" aria-hidden="true" />
            <h2 id="expansion-modal-title" className="truncate font-display text-base font-bold sm:text-lg">
              Mở Rộng Quán & Bếp
            </h2>
            <span className="rounded bg-[#D97706] px-1.5 py-0.5 font-mono-num text-[11px] font-extrabold text-white">
              LV.{ownerLevel}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span className="font-mono-num text-xs font-bold text-[#6EE7B7] sm:text-sm">
              {formatVND(cash)}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#D6CBB8] hover:bg-[#352E28] hover:text-white"
              aria-label="Đóng Mở rộng"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      }
      bodyClassName="grid flex-1 gap-4 overflow-y-auto overflow-x-hidden p-3.5 sm:p-5 md:grid-cols-12"
      footer={
        <button
          type="button"
          onClick={onClose}
          className="flex min-h-[44px] w-full items-center justify-center rounded-xl bg-[#C84B24] px-5 text-sm font-bold text-white hover:bg-[#A63A19]"
        >
          Xong
        </button>
      }
    >
      {/* Column 1: 4-Tier Floor Expansion */}
      <div className="space-y-2.5 md:col-span-7">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#65594C]">
            Mặt Bằng 4 Cấp
          </h3>
          <span className="font-mono-num text-xs font-semibold text-[#78350F]">
            {ownerXp}/{getXpRequiredForLevel(ownerLevel)} XP
          </span>
        </div>

        <div className="space-y-2">
          {SHOP_EXPANSION_TIERS.map((tier) => {
            const isOwned = expansionLevel >= tier.level;
            const isCurrent = expansionLevel === tier.level;
            const isNext = expansionLevel + 1 === tier.level;
            const canAfford = cash >= tier.upgradeCost;
            const requiredLv = EXPANSION_LEVEL_REQUIREMENTS[tier.level];
            const isLevelUnlocked = ownerLevel >= requiredLv;
            const infoKey = `tier-${tier.level}`;
            const infoOpen = openInfoKey === infoKey;

            return (
              <div
                key={tier.level}
                className={`rounded-xl border p-3 ${
                  isCurrent
                    ? 'border-[#1F5E55] bg-[#ECFDF5]'
                    : isOwned
                      ? 'border-[#D6CCB9] bg-[#EFE9DC]/60'
                      : 'border-[#D6CCB9] bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#231C16] sm:text-sm">
                      <span className="truncate">{tier.shortName}</span>
                      <button
                        type="button"
                        onClick={() => setOpenInfoKey(infoOpen ? null : infoKey)}
                        aria-label={`Chi tiết ${tier.name}`}
                        className="text-[#7A6E61] hover:text-[#231C16]"
                      >
                        <HelpCircle className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="mt-0.5 flex flex-wrap gap-x-2 font-mono-num text-[11px] font-semibold text-[#1F5E55]">
                      <span>{tier.gridWidth}×{tier.gridHeight}</span>
                      <span>·</span>
                      <span>Bàn ≤{tier.maxTables}</span>
                      <span>·</span>
                      <span>NV ≤{tier.maxStaff}</span>
                      <span>·</span>
                      <span className="text-[#B45309]">
                        {Math.round(computeBranchDailyRent(activeBranchId, tier.level) / 1000)}k/ngày
                      </span>
                    </div>
                  </div>

                  {isOwned ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#D1FAE5] px-2 py-1 text-xs font-bold text-[#065F46]">
                      <Check className="h-3.5 w-3.5" />
                      <span>{isCurrent ? 'Đang dùng' : 'Đã mở'}</span>
                    </span>
                  ) : !isLevelUnlocked ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-2.5 py-1.5 font-mono-num text-xs font-bold text-[#991B1B]">
                      <Lock className="h-3.5 w-3.5" />
                      <span>LV.{requiredLv}</span>
                    </span>
                  ) : isNext ? (
                    <button
                      type="button"
                      onClick={upgradeShopSize}
                      disabled={!canAfford}
                      className="min-h-[40px] shrink-0 rounded-lg bg-[#C84B24] px-3 font-mono-num text-xs font-bold text-white hover:bg-[#A63A19] disabled:bg-[#D6CCB9] disabled:text-[#65594C]"
                    >
                      {formatVND(tier.upgradeCost)}
                    </button>
                  ) : (
                    <span className="shrink-0 font-mono-num text-xs font-bold text-[#7A6E61]">
                      {formatVND(tier.upgradeCost)}
                    </span>
                  )}
                </div>

                {infoOpen && (
                  <p className="mt-1.5 border-t border-[#EAE3D5] pt-1 text-[11px] text-[#65594C]">
                    {tier.description}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Column 2: Kitchen & Infrastructure */}
      <div className="space-y-2.5 md:col-span-5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#65594C]">
          Công Suất Bếp
        </h3>

        {/* Grill Capacity */}
        <div className="rounded-xl border border-[#D6CCB9] bg-white p-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#C84B24]">
                <Flame className="h-3.5 w-3.5" />
                <span>Bếp chính: {GRILL_CAPACITY_TIERS[grillLevel - 1].capacity} vỉ</span>
              </div>
              {nextGrill && (
                <div className="mt-0.5 text-[11px] text-[#65594C]">{nextGrill.summary}</div>
              )}
            </div>
            {nextGrill ? (
              <button
                type="button"
                onClick={upgradeGrillCapacity}
                disabled={cash < nextGrill.cost}
                className="min-h-[40px] shrink-0 rounded-lg bg-[#1F5E55] px-2.5 font-mono-num text-xs font-bold text-white hover:bg-[#164740] disabled:bg-[#D6CCB9] disabled:text-[#65594C]"
              >
                {formatVND(nextGrill.cost)}
              </button>
            ) : (
              <span className="text-xs font-bold text-[#1F7A5A]">Tối đa</span>
            )}
          </div>
        </div>

        {/* Warming Tray */}
        <div className="rounded-xl border border-[#D6CCB9] bg-white p-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#D4841A]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Khay nóng: {WARMING_TRAY_TIERS[warmingTrayLevel - 1].capacity} miếng</span>
              </div>
              {nextTray && (
                <div className="mt-0.5 text-[11px] text-[#65594C]">{nextTray.summary}</div>
              )}
            </div>
            {nextTray ? (
              <button
                type="button"
                onClick={upgradeWarmingTrayCapacity}
                disabled={cash < nextTray.cost}
                className="min-h-[40px] shrink-0 rounded-lg bg-[#1F5E55] px-2.5 font-mono-num text-xs font-bold text-white hover:bg-[#164740] disabled:bg-[#D6CCB9] disabled:text-[#65594C]"
              >
                {formatVND(nextTray.cost)}
              </button>
            ) : (
              <span className="text-xs font-bold text-[#1F7A5A]">Tối đa</span>
            )}
          </div>
        </div>

        {/* Double Topping Cabinet */}
        <div className="rounded-xl border border-[#D6CCB9] bg-white p-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-[#231C16]">
                {DOUBLE_TOPPING_CABINET_UPGRADE.name}
              </div>
              <div className="text-[11px] text-[#1F5E55]">Mở nút Lắp nhanh (+30%)</div>
            </div>
            {hasDoubleToppingCabinet ? (
              <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-[#1F7A5A]">
                <Check className="h-3.5 w-3.5" /> Đã lắp
              </span>
            ) : (
              <button
                type="button"
                onClick={buyDoubleToppingCabinet}
                disabled={cash < DOUBLE_TOPPING_CABINET_UPGRADE.cost}
                className="min-h-[40px] shrink-0 rounded-lg bg-[#1F5E55] px-2.5 font-mono-num text-xs font-bold text-white hover:bg-[#164740] disabled:bg-[#D6CCB9] disabled:text-[#65594C]"
              >
                {formatVND(DOUBLE_TOPPING_CABINET_UPGRADE.cost)}
              </button>
            )}
          </div>
        </div>

        {/* Backup Generator */}
        <div className="rounded-xl border border-[#D6CCB9] bg-white p-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-1 text-xs font-bold text-[#231C16]">
                <Zap className="h-3.5 w-3.5 text-[#D97706]" />
                <span>{BACKUP_GENERATOR_UPGRADE.name}</span>
              </div>
              <div className="text-[11px] text-[#65594C]">Chống sự cố cúp điện</div>
            </div>
            {hasGenerator ? (
              <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-[#1F7A5A]">
                <Check className="h-3.5 w-3.5" /> Đã có
              </span>
            ) : (
              <button
                type="button"
                onClick={buyBackupGenerator}
                disabled={cash < BACKUP_GENERATOR_UPGRADE.cost}
                className="min-h-[40px] shrink-0 rounded-lg bg-[#D4841A] px-2.5 font-mono-num text-xs font-bold text-white hover:bg-[#B86E10] disabled:bg-[#D6CCB9] disabled:text-[#65594C]"
              >
                {formatVND(BACKUP_GENERATOR_UPGRADE.cost)}
              </button>
            )}
          </div>
        </div>
      </div>
    </BottomSheetModal>
  );
}
