import { useState } from 'react';
import { Check, HelpCircle, Megaphone, Sparkles, TrendingUp, X } from 'lucide-react';
import { getExpansionTier } from '../data/expansions';
import { BRAND_UPGRADES, MARKETING_CAMPAIGNS } from '../data/marketing';
import { formatVND } from '../data/menu';
import { useGameStore } from '../store/useGameStore';
import { BottomSheetModal } from './BottomSheetModal';

interface MarketingModalProps {
  onClose: () => void;
}

export function MarketingModal({ onClose }: MarketingModalProps) {
  const [openInfoId, setOpenInfoId] = useState<string | null>(null);

  const cash = useGameStore((s) => s.cash);
  const reputation = useGameStore((s) => s.reputation);
  const expansionLevel = useGameStore((s) => s.expansionLevel);
  const shopEffects = useGameStore((s) => s.shopEffects);
  const activeCampaigns = useGameStore((s) => s.activeCampaigns);
  const brandUpgrades = useGameStore((s) => s.brandUpgrades);
  const marketingEffects = useGameStore((s) => s.marketingEffects);
  const specialComboChance = useGameStore((s) => s.specialComboChance);

  const activateCampaign = useGameStore((s) => s.activateCampaign);
  const buyBrandUpgrade = useGameStore((s) => s.buyBrandUpgrade);

  const tierInfo = getExpansionTier(expansionLevel);
  const repBonus = Math.max(0, (reputation - 3.0) * 0.05);

  return (
    <BottomSheetModal
      ariaLabelledBy="marketing-modal-title"
      header={
        <div className="flex items-center justify-between gap-2 border-b border-[#D6CCB9] bg-[#231D18] px-4 py-3 text-[#F6F1E7] sm:px-5">
          <div className="flex items-center gap-2 min-w-0">
            <Megaphone className="h-5 w-5 shrink-0 text-[#FCD34D]" aria-hidden="true" />
            <h2 id="marketing-modal-title" className="truncate font-display text-base font-bold sm:text-lg">
              Quảng Cáo & Thương Hiệu
            </h2>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span className="font-mono-num text-xs font-bold text-[#6EE7B7] sm:text-sm">
              {formatVND(cash)}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#D6CBB8] hover:bg-[#352E28] hover:text-white"
              aria-label="Đóng Quảng cáo"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      }
      bodyClassName="flex-1 space-y-4 overflow-y-auto overflow-x-hidden p-3.5 sm:p-5"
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
      {/* Special Combo Meter */}
      <div className="rounded-xl border border-[#F59E0B]/50 bg-[#FFFBEB] p-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#92400E] sm:text-sm">
            <Sparkles className="h-4 w-4 text-[#D97706]" />
            Tỉ lệ Suất Đặc Biệt ★
          </span>
          <span className="font-mono-num text-lg font-extrabold text-[#C84B24]">
            {Math.round(specialComboChance * 100)}%
            <span className="ml-1 text-[11px] font-medium text-[#78350F]">/ 80%</span>
          </span>
        </div>
        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#FDE68A]">
          <div
            className="h-full rounded-full bg-[#D97706] transition-all"
            style={{ width: `${Math.min(100, (specialComboChance / 0.8) * 100)}%` }}
          />
        </div>
        <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 font-mono-num text-[11px] text-[#78350F]">
          <span>Gốc 15%</span>
          <span>✨+{Math.round(shopEffects.ambianceFullToppingBonus * 100)}%</span>
          <span>Cấp +{Math.round(tierInfo.specialComboBonus * 100)}%</span>
          <span>QC +{Math.round(marketingEffects.specialComboBonus * 100)}%</span>
          <span>★+{Math.round(repBonus * 100)}%</span>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Campaigns */}
        <div className="space-y-2">
          <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#65594C]">
            <TrendingUp className="h-3.5 w-3.5 text-[#C84B24]" />
            <span>Chiến dịch ngày</span>
          </h3>
          {MARKETING_CAMPAIGNS.map((camp) => {
            const active = activeCampaigns.find(
              (c) => c.id === camp.id && c.remainingDays > 0,
            );
            const affordable = cash >= camp.cost;
            const infoOpen = openInfoId === camp.id;

            return (
              <div
                key={camp.id}
                className={`rounded-xl border p-3 ${
                  active ? 'border-[#1F5E55] bg-[#ECFDF5]' : 'border-[#D6CCB9] bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-xs font-bold text-[#231C16] sm:text-sm">
                        {camp.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => setOpenInfoId(infoOpen ? null : camp.id)}
                        aria-label={`Chi tiết ${camp.name}`}
                        className="text-[#7A6E61] hover:text-[#231C16]"
                      >
                        <HelpCircle className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="text-[11px] font-semibold text-[#1F5E55]">
                      {camp.effectSummary}
                    </div>
                  </div>
                  {active ? (
                    <span className="shrink-0 rounded-md bg-[#D1FAE5] px-2 py-1 font-mono-num text-xs font-bold text-[#065F46]">
                      {active.remainingDays} ngày
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => activateCampaign(camp.id)}
                      disabled={!affordable}
                      className="h-9 shrink-0 rounded-lg bg-[#C84B24] px-2.5 font-mono-num text-xs font-bold text-white hover:bg-[#A63A19] disabled:bg-[#D6CCB9] disabled:text-[#65594C]"
                    >
                      {formatVND(camp.cost)}
                    </button>
                  )}
                </div>
                {infoOpen && (
                  <p className="mt-1.5 border-t border-[#EAE3D5] pt-1 text-[11px] text-[#65594C]">
                    {camp.description}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {/* Permanent Brand Upgrades */}
        <div className="space-y-2">
          <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#65594C]">
            <Sparkles className="h-3.5 w-3.5 text-[#D4841A]" />
            <span>Thương hiệu vĩnh viễn</span>
          </h3>
          {BRAND_UPGRADES.map((up) => {
            const owned = brandUpgrades.includes(up.id);
            const affordable = cash >= up.cost;
            const infoOpen = openInfoId === up.id;

            return (
              <div
                key={up.id}
                className={`rounded-xl border p-3 ${
                  owned ? 'border-[#1F5E55] bg-[#ECFDF5]' : 'border-[#D6CCB9] bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-xs font-bold text-[#231C16] sm:text-sm">
                        {up.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => setOpenInfoId(infoOpen ? null : up.id)}
                        aria-label={`Chi tiết ${up.name}`}
                        className="text-[#7A6E61] hover:text-[#231C16]"
                      >
                        <HelpCircle className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="text-[11px] font-semibold text-[#B45309]">
                      {up.effectSummary}
                    </div>
                  </div>
                  {owned ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#D1FAE5] px-2 py-1 text-xs font-bold text-[#065F46]">
                      <Check className="h-3.5 w-3.5" /> Đã mua
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => buyBrandUpgrade(up.id)}
                      disabled={!affordable}
                      className="h-9 shrink-0 rounded-lg bg-[#1F5E55] px-2.5 font-mono-num text-xs font-bold text-white hover:bg-[#164740] disabled:bg-[#D6CCB9] disabled:text-[#65594C]"
                    >
                      {formatVND(up.cost)}
                    </button>
                  )}
                </div>
                {infoOpen && (
                  <p className="mt-1.5 border-t border-[#EAE3D5] pt-1 text-[11px] text-[#65594C]">
                    {up.description}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </BottomSheetModal>
  );
}
