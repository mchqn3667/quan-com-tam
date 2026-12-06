import { Check, Megaphone, Sparkles, TrendingUp, X } from 'lucide-react';
import { getExpansionTier } from '../data/expansions';
import { BRAND_UPGRADES, MARKETING_CAMPAIGNS } from '../data/marketing';
import { formatVND } from '../data/menu';
import { useGameStore } from '../store/useGameStore';
import { BottomSheetModal } from './BottomSheetModal';

interface MarketingModalProps {
  onClose: () => void;
}

export function MarketingModal({ onClose }: MarketingModalProps) {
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
        <div className="flex items-center justify-between gap-3 border-b border-[#D6CCB9] bg-[#231D18] px-4 py-3 text-[#F6F1E7] sm:px-6 sm:py-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <Megaphone className="h-5 w-5 shrink-0 text-[#FCD34D]" aria-hidden="true" />
            <div className="min-w-0">
              <h2 id="marketing-modal-title" className="font-display text-lg font-bold sm:text-xl">
                Quảng cáo & Thương hiệu Quán
              </h2>
              <p className="text-xs text-[#C7BAA5]">
                Thu hút lượng khách vãng lai và đẩy mạnh tỉ lệ gọi Suất Đặc Biệt ★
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
              aria-label="Đóng cửa sổ Quảng cáo"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      }
      bodyClassName="flex-1 space-y-5 overflow-y-auto overflow-x-hidden p-4 sm:p-6"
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
          {/* Dynamic Special Combo Rate Meter */}
          <div className="rounded-xl border border-[#F59E0B]/50 bg-[#FFFBEB] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-[#D97706]" />
                <span className="text-sm font-bold text-[#92400E]">
                  Tỉ lệ khách gọi Suất Đặc Biệt (Full Topping)
                </span>
              </div>
              <span className="font-mono-num text-xl font-extrabold text-[#C84B24]">
                {Math.round(specialComboChance * 100)}%
                <span className="ml-1 text-xs font-medium text-[#78350F]">/ tối đa 80%</span>
              </span>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#FDE68A]">
              <div
                className="h-full rounded-full bg-[#D97706] transition-all"
                style={{ width: `${Math.min(100, (specialComboChance / 0.8) * 100)}%` }}
              />
            </div>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-medium text-[#78350F]">
              <span>Mặc định: 15%</span>
              <span>Thẩm mỹ: +{Math.round(shopEffects.ambianceFullToppingBonus * 100)}%</span>
              <span>Quy mô: +{Math.round(tierInfo.specialComboBonus * 100)}%</span>
              <span>Quảng cáo: +{Math.round(marketingEffects.specialComboBonus * 100)}%</span>
              <span>Danh tiếng sao: +{Math.round(repBonus * 100)}%</span>
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {/* Short-term Campaigns */}
            <div className="space-y-2.5">
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-[#231C16]">
                <TrendingUp className="h-4 w-4 text-[#C84B24]" />
                <span>1. Chiến dịch ngắn hạn (theo ngày)</span>
              </h3>
              {MARKETING_CAMPAIGNS.map((camp) => {
                const active = activeCampaigns.find(
                  (c) => c.id === camp.id && c.remainingDays > 0,
                );
                const affordable = cash >= camp.cost;

                return (
                  <div
                    key={camp.id}
                    className={`rounded-xl border p-3.5 ${
                      active
                        ? 'border-[#1F5E55] bg-[#ECFDF5]'
                        : 'border-[#D6CCB9] bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-[#231C16]">{camp.name}</div>
                        <div className="text-xs font-semibold text-[#1F5E55]">
                          {camp.effectSummary}
                        </div>
                      </div>
                      {active ? (
                        <span className="rounded-md bg-[#D1FAE5] px-2.5 py-1 font-mono-num text-xs font-bold text-[#065F46] whitespace-nowrap">
                          Còn {active.remainingDays} ngày
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => activateCampaign(camp.id)}
                          disabled={!affordable}
                          className="h-9 shrink-0 rounded-lg bg-[#C84B24] px-3 font-mono-num text-xs font-bold text-white hover:bg-[#A63A19] disabled:cursor-not-allowed disabled:bg-[#D6CCB9] disabled:text-[#65594C] whitespace-nowrap"
                        >
                          Chạy · {formatVND(camp.cost)}
                        </button>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#65594C]">
                      {camp.description}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Permanent Brand Upgrades */}
            <div className="space-y-2.5">
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-[#231C16]">
                <Sparkles className="h-4 w-4 text-[#D4841A]" />
                <span>2. Nâng cấp thương hiệu vĩnh viễn</span>
              </h3>
              {BRAND_UPGRADES.map((up) => {
                const owned = brandUpgrades.includes(up.id);
                const affordable = cash >= up.cost;

                return (
                  <div
                    key={up.id}
                    className={`rounded-xl border p-3.5 ${
                      owned
                        ? 'border-[#1F5E55] bg-[#ECFDF5]'
                        : 'border-[#D6CCB9] bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-[#231C16]">{up.name}</div>
                        <div className="text-xs font-semibold text-[#B45309]">
                          {up.effectSummary}
                        </div>
                      </div>
                      {owned ? (
                        <span className="inline-flex items-center gap-1 rounded-md bg-[#D1FAE5] px-2.5 py-1 text-xs font-bold text-[#065F46] whitespace-nowrap">
                          <Check className="h-3.5 w-3.5" /> Đã sở hữu
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => buyBrandUpgrade(up.id)}
                          disabled={!affordable}
                          className="h-9 shrink-0 rounded-lg bg-[#1F5E55] px-3 font-mono-num text-xs font-bold text-white hover:bg-[#164740] disabled:cursor-not-allowed disabled:bg-[#D6CCB9] disabled:text-[#65594C] whitespace-nowrap"
                        >
                          Mua · {formatVND(up.cost)}
                        </button>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#65594C]">
                      {up.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
    </BottomSheetModal>
  );
}
