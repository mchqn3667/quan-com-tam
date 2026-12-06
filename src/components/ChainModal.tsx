import { useState } from 'react';
import {
  ArrowRightLeft,
  Check,
  ChefHat,
  Lock,
  MapPin,
  Sparkles,
  Star,
  UserCheck,
  X,
} from 'lucide-react';
import {
  BRANCH_LIST,
  BRANCH_MANAGER_SALARY,
  BranchId,
  computeBranchDailyRent,
} from '../data/branches';
import { getExpansionTier } from '../data/expansions';
import { formatVND } from '../data/menu';
import { useGameStore } from '../store/useGameStore';
import { BottomSheetModal } from './BottomSheetModal';

interface ChainModalProps {
  onClose: () => void;
}

export function ChainModal({ onClose }: ChainModalProps) {
  const phase = useGameStore((s) => s.phase);
  const cash = useGameStore((s) => s.cash);
  const reputation = useGameStore((s) => s.reputation);
  const activeBranchId = useGameStore((s) => s.activeBranchId);
  const branches = useGameStore((s) => s.branches);

  const unlockBranch = useGameStore((s) => s.unlockBranch);
  const switchActiveBranch = useGameStore((s) => s.switchActiveBranch);
  const toggleBranchManager = useGameStore((s) => s.toggleBranchManager);

  const [focusedBranch, setFocusedBranch] = useState<BranchId>(activeBranchId);
  const canManageBranches = phase === 'MORNING_PREP' || phase === 'DAY_SUMMARY';

  return (
    <BottomSheetModal
      maxWidthClass="md:max-w-2xl lg:max-w-3xl xl:max-w-5xl"
      ariaLabelledBy="chain-modal-title"
      header={
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D6CCB9] bg-[#231D18] px-4 py-3 text-[#F6F1E7] sm:px-6 sm:py-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <MapPin className="h-5 w-5 shrink-0 text-[#FCD34D]" aria-hidden="true" />
            <div className="min-w-0">
              <h2 id="chain-modal-title" className="font-display text-lg font-bold sm:text-xl">
                Bản Đồ Chuỗi Cơm Tấm Sài Gòn
              </h2>
              <p className="text-xs text-[#C7BAA5]">
                Ngân quỹ chung, danh tiếng thương hiệu và nâng cấp quảng cáo dùng chung cho cả 4 chi nhánh
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-5">
            <div className="text-right">
              <div className="text-[11px] text-[#A89B8B]">Ngân quỹ chung</div>
              <div className="font-mono-num text-sm font-bold text-[#6EE7B7]">
                {formatVND(cash)}
              </div>
            </div>
            <div className="flex items-center gap-1 font-mono-num text-sm font-bold text-[#FCD34D]">
              <Star className="h-4 w-4 fill-[#F59E0B] text-[#F59E0B]" />
              <span>{reputation.toFixed(1)}★</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg p-1.5 text-[#D6CBB8] hover:bg-[#352E28] hover:text-white"
              aria-label="Đóng Bản đồ Chuỗi"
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
          className="flex min-h-[44px] w-full items-center justify-center rounded-xl bg-[#27211D] px-5 text-sm font-bold text-white hover:bg-[#3A3129]"
        >
          Đóng Bản đồ Chuỗi
        </button>
      }
    >
          {!canManageBranches && (
            <div className="rounded-xl border border-[#FCD34D] bg-[#FFFBEB] px-4 py-2.5 text-xs font-semibold text-[#92400E]">
              Quán đang mở cửa phục vụ. Bạn chỉ có thể mở chi nhánh mới, chuyển quán đứng bếp hoặc thuê Quản lý ở pha Chuẩn bị sáng (05:30) hoặc Bảng Chốt Sổ (21:00).
            </div>
          )}

          {/* Stylized Saigon 4-District Map Schematic */}
          <div className="relative h-56 w-full overflow-hidden rounded-2xl border border-[#CBB99B] bg-[#EFE5D1] shadow-inner">
            <svg
              viewBox="0 0 800 260"
              className="h-full w-full select-none"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {/* Soft district zones */}
              <rect x="0" y="0" width="800" height="260" fill="#EFE5D1" />
              {/* Stylized Saigon River winding across East/South */}
              <path
                d="M 520 0 C 560 75, 480 120, 565 170 C 630 210, 675 230, 740 260 L 800 260 L 800 0 Z"
                fill="#CBE5E8"
                opacity="0.7"
              />
              <path
                d="M 0 215 Q 240 190 480 225 T 800 205 L 800 260 L 0 260 Z"
                fill="#B8DCE0"
                opacity="0.65"
              />
              {/* Arterial street routes linking the 4 branches */}
              <path
                d="M 192 192 L 336 140 L 480 78 L 632 130"
                fill="none"
                stroke="#B45309"
                strokeWidth="3"
                strokeDasharray="8 6"
                opacity="0.55"
              />
              <text x="640" y="238" fill="#1F5E55" fontSize="13" fontWeight="700" opacity="0.75">
                SÔNG SÀI GÒN
              </text>
              <text x="24" y="34" fill="#65594C" fontSize="12" fontWeight="700" letterSpacing="1.4">
                BẢN ĐỒ PHỦ SÓNG THƯƠNG HIỆU TP.HCM
              </text>
            </svg>

            {/* Interactive Map Pins */}
            {BRANCH_LIST.map((b) => {
              const runtime = branches[b.id];
              const isActive = activeBranchId === b.id;
              const isFocused = focusedBranch === b.id;

              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setFocusedBranch(b.id)}
                  style={{
                    left: `${b.mapCoords.x}%`,
                    top: `${b.mapCoords.y}%`,
                  }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold shadow-md transition-transform hover:scale-105 ${
                    isActive
                      ? 'border-[#FCD34D] bg-[#C84B24] text-white ring-2 ring-[#FCD34D]/60'
                      : runtime.unlocked
                        ? 'border-[#1F5E55] bg-white text-[#1F5E55]'
                        : 'border-[#A89B8B] bg-[#E7DFD1] text-[#65594C]'
                  } ${isFocused ? 'scale-105' : ''}`}
                >
                  {isActive ? (
                    <ChefHat className="h-3.5 w-3.5 shrink-0" />
                  ) : runtime.unlocked ? (
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 shrink-0" />
                  )}
                  <span className="whitespace-nowrap">{b.name}</span>
                </button>
              );
            })}
          </div>

          {/* 4 Branch Cards */}
          <div className="grid gap-4 md:grid-cols-2">
            {BRANCH_LIST.map((b) => {
              const runtime = branches[b.id];
              const isActive = activeBranchId === b.id;
              const isFocused = focusedBranch === b.id;
              const tierInfo = getExpansionTier(runtime.expansionLevel);
              const dailyRent = computeBranchDailyRent(b.id, runtime.expansionLevel);
              const tableCount = runtime.furniture.filter(
                (f) => f.type === 'table_inox' || f.type === 'table_vintage',
              ).length;
              const meetsRep = reputation >= b.minReputation;
              const meetsCash = cash >= b.unlockCost;

              return (
                <div
                  key={b.id}
                  onClick={() => setFocusedBranch(b.id)}
                  className={`flex flex-col justify-between rounded-2xl border p-4 transition-all ${
                    isActive
                      ? 'border-[#C84B24] bg-[#FFFDF9] ring-2 ring-[#C84B24]/25'
                      : runtime.unlocked
                        ? isFocused
                          ? 'border-[#1F5E55] bg-white shadow-sm'
                          : 'border-[#D6CCB9] bg-white'
                        : 'border-[#DDD4C4] bg-[#EFE9DC]/75'
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className="h-3 w-3 rounded-full"
                            style={{ backgroundColor: b.accentColor }}
                            aria-hidden="true"
                          />
                          <h3 className="font-display text-base font-bold text-[#231C16]">
                            {b.name}
                          </h3>
                        </div>
                        <p className="text-xs font-semibold text-[#65594C]">
                          {b.district} · {b.tagline}
                        </p>
                      </div>

                      {isActive ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#C84B24] px-2.5 py-1 text-[11px] font-bold text-white whitespace-nowrap">
                          <ChefHat className="h-3 w-3" />
                          Đang đứng bếp
                        </span>
                      ) : runtime.unlocked ? (
                        <span
                          className={`rounded-full px-2.5 py-1 text-[11px] font-bold whitespace-nowrap ${
                            runtime.hasManager
                              ? 'bg-[#D1FAE5] text-[#065F46]'
                              : 'bg-[#FEF3C7] text-[#92400E]'
                          }`}
                        >
                          {runtime.hasManager ? 'Tự chạy nền' : 'Chưa có Quản lý'}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#E5DEC9] px-2.5 py-1 text-[11px] font-bold text-[#574C40] whitespace-nowrap">
                          <Lock className="h-3 w-3" />
                          Chưa mở
                        </span>
                      )}
                    </div>

                    {/* Road multipliers */}
                    <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl border border-[#EAE3D5] bg-[#FAF7F2] p-2.5 text-center text-xs">
                      <div>
                        <div className="text-[10px] text-[#65594C]">Giá bán</div>
                        <div className="font-mono-num font-bold text-[#1F5E55]">
                          x{b.priceMultiplier.toFixed(2).replace(/\.00$/, '.0')}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-[#65594C]">Lưu lượng khách</div>
                        <div className="font-mono-num font-bold text-[#C84B24]">
                          x{b.trafficMultiplier.toFixed(2).replace(/\.00$/, '.0')}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-[#65594C]">Suất Đặc Biệt</div>
                        <div className="font-mono-num font-bold text-[#D97706]">
                          +{Math.round(b.specialComboBonus * 100)}%
                        </div>
                      </div>
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-[#574C40]">
                      <span>{b.floorLabel}</span>
                      <span className="font-mono-num font-semibold text-[#231C16]">
                        Thuê: {formatVND(dailyRent)}/ngày
                      </span>
                    </div>

                    {runtime.unlocked && (
                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[#EAE3D5] pt-2 text-[11px] text-[#574C40]">
                        <span>{tierInfo.shortName}</span>
                        <span>·</span>
                        <span>{tableCount} bàn</span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-0.5 font-semibold text-[#B45309]">
                          <Sparkles className="h-3 w-3" />
                          {runtime.ambiancePoints}đ
                        </span>
                        <span>·</span>
                        <span>{runtime.staff.length} nhân viên</span>
                      </div>
                    )}
                  </div>

                  {/* Card Footer Actions */}
                  <div className="mt-3 border-t border-[#EAE3D5] pt-3">
                    {!runtime.unlocked ? (
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs">
                          <span
                            className={`font-mono-num font-bold ${
                              meetsCash ? 'text-[#1F7A5A]' : 'text-[#DC2626]'
                            }`}
                          >
                            {formatVND(b.unlockCost)}
                          </span>
                          <span className="mx-1.5 text-[#A89B8B]">·</span>
                          <span
                            className={`font-mono-num font-bold ${
                              meetsRep ? 'text-[#D97706]' : 'text-[#DC2626]'
                            }`}
                          >
                            Cần ≥ {b.minReputation.toFixed(1)}★
                          </span>
                        </div>

                        <button
                          type="button"
                          disabled={!canManageBranches || !meetsCash || !meetsRep}
                          onClick={(e) => {
                            e.stopPropagation();
                            unlockBranch(b.id);
                          }}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#C84B24] px-3.5 text-xs font-bold text-white hover:bg-[#A63A19] disabled:cursor-not-allowed disabled:bg-[#D6CCB9] disabled:text-[#65594C] whitespace-nowrap"
                        >
                          <span>Khai trương chi nhánh</span>
                        </button>
                      </div>
                    ) : isActive ? (
                      <div className="flex items-center justify-between text-xs font-semibold text-[#1F7A5A]">
                        <span className="inline-flex items-center gap-1.5">
                          <Check className="h-4 w-4" />
                          Bạn đang trực tiếp đứng bếp tại chi nhánh này
                        </span>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={!canManageBranches}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (switchActiveBranch(b.id)) {
                              onClose();
                            }
                          }}
                          className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#1F5E55] px-3 text-xs font-bold text-white hover:bg-[#164740] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
                        >
                          <ArrowRightLeft className="h-3.5 w-3.5" />
                          <span>Chuyển quán đứng bếp</span>
                        </button>

                        <button
                          type="button"
                          disabled={!canManageBranches}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleBranchManager(b.id);
                          }}
                          className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap ${
                            runtime.hasManager
                              ? 'border-[#DC2626]/40 bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2]'
                              : 'border-[#D4841A] bg-[#FFFBEB] text-[#92400E] hover:bg-[#FEF3C7]'
                          }`}
                          title="Quản lý chi nhánh tự vận hành thu lợi nhuận khi bạn đứng bếp ở quán khác"
                        >
                          <UserCheck className="h-3.5 w-3.5" />
                          <span>
                            {runtime.hasManager
                              ? 'Ngừng Quản lý'
                              : `Thuê Quản lý (${formatVND(BRANCH_MANAGER_SALARY).replace('.000đ', 'k')})`}
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
    </BottomSheetModal>
  );
}
