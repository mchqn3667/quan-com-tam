import { Award, Gift, Sparkles, Unlock, X } from 'lucide-react';
import { formatVND } from '../data/menu';
import { useGameStore } from '../store/useGameStore';
import { BottomSheetModal } from './BottomSheetModal';

export function LevelUpModal() {
  const pendingLevelUpRewards = useGameStore((s) => s.pendingLevelUpRewards);
  const ownerLevel = useGameStore((s) => s.ownerLevel);
  const dismissLevelUpModal = useGameStore((s) => s.dismissLevelUpModal);

  if (pendingLevelUpRewards.length === 0) return null;

  const latestReward = pendingLevelUpRewards[pendingLevelUpRewards.length - 1];

  return (
    <BottomSheetModal
      zIndexClass="z-[60]"
      maxWidthClass="md:max-w-lg"
      ariaLabelledBy="level-up-modal-title"
      header={
        <div className="flex items-center justify-between gap-3 border-b border-[#D6CCB9] bg-gradient-to-r from-[#27211D] via-[#3A2818] to-[#27211D] px-4 py-3.5 text-[#F6F1E7] sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D97706] text-white shadow-sm">
              <Award className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="level-up-modal-title" className="font-display text-lg font-bold text-[#FCD34D] sm:text-xl">
                Thăng Cấp Chủ Quán · LV.{latestReward.level}
              </h2>
              <p className="text-xs text-[#E7DEC9]">
                Uy tín & kinh nghiệm điều hành quán Cơm Tấm Sài Gòn ngày càng vững mạnh!
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={dismissLevelUpModal}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg p-1.5 text-[#D6CBB8] hover:bg-[#352E28] hover:text-white"
            aria-label="Đóng thông báo lên cấp"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      }
      bodyClassName="space-y-3 overflow-y-auto overflow-x-hidden p-4 sm:p-5"
      footer={
        <button
          type="button"
          onClick={dismissLevelUpModal}
          className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#C84B24] px-5 text-sm font-extrabold text-white shadow-sm hover:bg-[#A63A19]"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          <span>Tuyệt vời! Tiếp tục kinh doanh (LV.{ownerLevel})</span>
        </button>
      }
    >
      {pendingLevelUpRewards.map((reward) => (
        <div
          key={reward.level}
          className="rounded-xl border border-[#FCD34D] bg-[#FFFBEB] p-3.5 shadow-xs"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#D97706] px-2.5 py-1 text-xs font-extrabold text-white">
              Chạm mốc Level {reward.level}
            </span>
            <span className="font-mono-num text-sm font-extrabold text-[#15803D]">
              +{formatVND(reward.cashBonus)}
            </span>
          </div>

          <div className="mt-2.5 space-y-1.5 text-xs text-[#4A4036]">
            {reward.unlockText && (
              <div className="flex items-start gap-2 rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] px-2.5 py-2 font-bold text-[#1D4ED8]">
                <Unlock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{reward.unlockText}</span>
              </div>
            )}

            {reward.giftFurniture && (
              <div className="flex items-start gap-2 rounded-lg border border-[#86EFAC] bg-[#ECFDF5] px-2.5 py-2 font-bold text-[#15803D]">
                <Gift className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  Tặng miễn phí {reward.giftFurniture.quantity}× {reward.giftFurniture.name} (đặt 0đ trong Build Mode buổi sáng!)
                </span>
              </div>
            )}

            {reward.giftIngredients && (
              <div className="flex items-start gap-2 rounded-lg border border-[#FDE68A] bg-white px-2.5 py-2 font-semibold text-[#92400E]">
                <Gift className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{reward.giftIngredients.label}</span>
              </div>
            )}
          </div>
        </div>
      ))}
    </BottomSheetModal>
  );
}
