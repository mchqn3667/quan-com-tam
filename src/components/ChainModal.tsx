import { useState } from 'react';
import {
  ArrowRightLeft,
  Check,
  ChefHat,
  HelpCircle,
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
import { computeMaxBeautyScore } from '../lib/supabase';
import { useGameStore } from '../store/useGameStore';
import { BottomSheetModal } from './BottomSheetModal';

interface ChainModalProps {
  onClose: () => void;
}

export function ChainModal({ onClose }: ChainModalProps) {
  const phase = useGameStore((s) => s.phase);
  const cash = useGameStore((s) => s.cash);
  const ownerLevel = useGameStore((s) => s.ownerLevel);
  const reputation = useGameStore((s) => s.reputation);
  const ambiancePoints = useGameStore((s) => s.ambiancePoints);
  const activeBranchId = useGameStore((s) => s.activeBranchId);
  const branches = useGameStore((s) => s.branches);

  const unlockBranch = useGameStore((s) => s.unlockBranch);
  const switchActiveBranch = useGameStore((s) => s.switchActiveBranch);
  const toggleBranchManager = useGameStore((s) => s.toggleBranchManager);

  const [focusedBranch, setFocusedBranch] = useState<BranchId>(activeBranchId);
  const [showChainHelp, setShowChainHelp] = useState(false);
  const [openInfoId, setOpenInfoId] = useState<BranchId | null>(null);

  const canManageBranches = phase === 'MORNING_PREP' || phase === 'DAY_SUMMARY';
  const unlockedCount = Object.values(branches).filter((b) => b.unlocked).length;
  const maxBeauty = computeMaxBeautyScore(branches, ambiancePoints);

  return (
    <BottomSheetModal
      maxWidthClass="md:max-w-3xl lg:max-w-4xl xl:max-w-5xl"
      ariaLabelledBy="chain-modal-title"
      header={
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D6CCB9] bg-[#231D18] px-4 py-3 text-[#F6F1E7] sm:px-5">
          <div className="flex items-center gap-2 min-w-0">
            <MapPin className="h-5 w-5 shrink-0 text-[#FCD34D]" aria-hidden="true" />
            <h2 id="chain-modal-title" className="truncate font-display text-base font-bold sm:text-lg">
              Chuỗi Sài Gòn ({unlockedCount}/8)
            </h2>
            <button
              type="button"
              onClick={() => setShowChainHelp((v) => !v)}
              aria-label="Giải thích cơ chế chuỗi"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#4A3F35] bg-[#2F2721] text-[#FCD34D] hover:bg-[#3D332B]"
            >
              <HelpCircle className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3.5">
            <span className="font-mono-num text-xs font-bold text-[#6EE7B7] sm:text-sm">
              {formatVND(cash)}
            </span>
            <span className="inline-flex items-center gap-0.5 font-mono-num text-xs font-bold text-[#FCD34D] sm:text-sm">
              <Star className="h-3.5 w-3.5 fill-[#F59E0B] text-[#F59E0B]" />
              {reputation.toFixed(1)}
            </span>
            <span className="inline-flex items-center gap-0.5 font-mono-num text-xs font-bold text-[#FDE68A] sm:text-sm">
              <Sparkles className="h-3.5 w-3.5 text-[#FBBF24]" />
              {maxBeauty}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#D6CBB8] hover:bg-[#352E28] hover:text-white"
              aria-label="Đóng Bản đồ Chuỗi"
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
          className="flex min-h-[44px] w-full items-center justify-center rounded-xl bg-[#27211D] px-5 text-sm font-bold text-white hover:bg-[#3A3129]"
        >
          Đóng
        </button>
      }
    >
      {showChainHelp && (
        <div className="rounded-xl border border-[#D4841A]/50 bg-[#FFFBEB] px-3.5 py-2.5 text-xs text-[#78350F]">
          Vốn, Danh tiếng sao, Level và Quảng cáo dùng chung cho cả 8 khu vực. Thuê{' '}
          <strong>Quản lý ({formatVND(BRANCH_MANAGER_SALARY)}/ngày)</strong> để quán phụ tự bán thu lời cuối ngày.
        </div>
      )}

      {!canManageBranches && (
        <div className="rounded-xl border border-[#FCD34D] bg-[#FFFBEB] px-3.5 py-2 text-xs font-semibold text-[#92400E]">
          Chỉ mở/chuyển quán lúc 05:30 (Chuẩn bị) hoặc 21:00 (Chốt sổ).
        </div>
      )}

      {/* Stylized 8-District HCMC Map */}
      <div className="relative h-52 w-full overflow-hidden rounded-2xl border border-[#CBB99B] bg-[#EFE5D1] shadow-inner sm:h-60">
        <svg
          viewBox="0 0 800 260"
          className="h-full w-full select-none"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <rect x="0" y="0" width="800" height="260" fill="#EFE5D1" />
          {/* Saigon River & Canals */}
          <path
            d="M 555 0 C 585 65, 495 110, 520 155 C 545 198, 610 218, 695 260 L 800 260 L 800 0 Z"
            fill="#CBE5E8"
            opacity="0.72"
          />
          <path
            d="M 0 185 Q 250 170 430 165 T 800 210 L 800 260 L 0 260 Z"
            fill="#B8DCE0"
            opacity="0.58"
          />
          {/* Arterial routes linking the 8 Saigon districts */}
          <path
            d="M 128 156 L 248 117 L 376 135 L 424 190 L 552 218"
            fill="none"
            stroke="#B45309"
            strokeWidth="2.6"
            strokeDasharray="7 5"
            opacity="0.5"
          />
          <path
            d="M 248 117 L 352 57 L 512 88 L 672 52"
            fill="none"
            stroke="#1F5E55"
            strokeWidth="2.6"
            strokeDasharray="7 5"
            opacity="0.5"
          />
          <text x="642" y="244" fill="#1F5E55" fontSize="12" fontWeight="700" opacity="0.75">
            SÔNG SÀI GÒN
          </text>
          <text x="20" y="28" fill="#65594C" fontSize="11" fontWeight="700" letterSpacing="1.2">
            TP.HCM · 8 KHU VỰC
          </text>
        </svg>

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
              className={`absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-1 rounded-full border px-2 py-1 text-[10px] font-bold shadow-md transition-transform hover:scale-105 sm:px-2.5 sm:text-[11px] ${
                isActive
                  ? 'z-20 border-[#FCD34D] bg-[#C84B24] text-white ring-2 ring-[#FCD34D]/60'
                  : runtime.unlocked
                    ? 'z-10 border-[#1F5E55] bg-white text-[#1F5E55]'
                    : 'border-[#A89B8B] bg-[#E7DFD1]/95 text-[#65594C]'
              } ${isFocused ? 'scale-105 ring-2 ring-[#D4841A]' : ''}`}
            >
              {isActive ? (
                <ChefHat className="h-3 w-3 shrink-0" />
              ) : runtime.unlocked ? (
                <MapPin className="h-3 w-3 shrink-0" />
              ) : (
                <Lock className="h-2.5 w-2.5 shrink-0" />
              )}
              <span className="whitespace-nowrap">{b.shortPinName}</span>
            </button>
          );
        })}
      </div>

      {/* 8 Branch Cards */}
      <div className="grid gap-3 md:grid-cols-2">
        {BRANCH_LIST.map((b) => {
          const runtime = branches[b.id];
          const isActive = activeBranchId === b.id;
          const isFocused = focusedBranch === b.id;
          const tierInfo = getExpansionTier(runtime.expansionLevel);
          const dailyRent = computeBranchDailyRent(b.id, runtime.expansionLevel);
          const tableCount = runtime.furniture.filter(
            (f) => f.type === 'table_inox' || f.type === 'table_vintage',
          ).length;

          const meetsLv = ownerLevel >= b.minLevel;
          const meetsBranches = unlockedCount >= b.minBranchesUnlocked;
          const meetsRep = reputation >= b.minReputation;
          const meetsCash = cash >= b.unlockCost;
          const meetsAmbiance = !b.minAmbiance || maxBeauty >= b.minAmbiance;
          const canUnlockAll =
            canManageBranches &&
            meetsLv &&
            meetsBranches &&
            meetsRep &&
            meetsCash &&
            meetsAmbiance;
          const infoOpen = openInfoId === b.id;

          return (
            <div
              key={b.id}
              onClick={() => setFocusedBranch(b.id)}
              className={`flex flex-col justify-between rounded-2xl border p-3.5 transition-all ${
                isActive
                  ? 'border-[#C84B24] bg-[#FFFDF9] ring-2 ring-[#C84B24]/25'
                  : runtime.unlocked
                    ? isFocused
                      ? 'border-[#1F5E55] bg-white shadow-xs'
                      : 'border-[#D6CCB9] bg-white'
                    : 'border-[#DDD4C4] bg-[#EFE9DC]/75'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono-num text-[10px] font-extrabold text-white"
                        style={{ backgroundColor: b.accentColor }}
                      >
                        {b.order}
                      </span>
                      <h3 className="truncate font-display text-sm font-bold text-[#231C16] sm:text-base">
                        {b.name}
                      </h3>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenInfoId(infoOpen ? null : b.id);
                        }}
                        aria-label={`Chi tiết ${b.name}`}
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[#7A6E61] hover:bg-[#EAE3D5] hover:text-[#231C16]"
                      >
                        <HelpCircle className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="rounded-md bg-[#FEF3C7] px-1.5 py-0.5 font-bold text-[#92400E]">
                        {b.perkBadge}
                      </span>
                      <span className="font-mono-num text-[#65594C]">
                        Thuê {Math.round(dailyRent / 1000)}k/ngày
                      </span>
                    </div>
                  </div>

                  {isActive ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#C84B24] px-2 py-0.5 text-[10px] font-bold text-white">
                      <ChefHat className="h-3 w-3" />
                      Đang đứng
                    </span>
                  ) : runtime.unlocked ? (
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        runtime.hasManager
                          ? 'bg-[#D1FAE5] text-[#065F46]'
                          : 'bg-[#FEF3C7] text-[#92400E]'
                      }`}
                    >
                      {runtime.hasManager ? 'Tự chạy' : 'Nghỉ'}
                    </span>
                  ) : (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#E5DEC9] px-2 py-0.5 text-[10px] font-bold text-[#574C40]">
                      <Lock className="h-2.5 w-2.5" />
                      Khóa
                    </span>
                  )}
                </div>

                {infoOpen && (
                  <p className="mt-2 rounded-lg bg-[#FAF7F2] px-2.5 py-1.5 text-[11px] leading-snug text-[#574C40]">
                    {b.perkDetail} · {b.floorLabel}.
                  </p>
                )}

                {/* Concise Multipliers Row */}
                <div className="mt-2.5 grid grid-cols-3 gap-1.5 rounded-xl border border-[#EAE3D5] bg-[#FAF7F2] px-2 py-1.5 text-center text-[11px]">
                  <div>
                    <span className="text-[#65594C]">Giá </span>
                    <strong className="font-mono-num text-[#1F5E55]">
                      x{b.priceMultiplier.toFixed(2).replace(/\.00$/, '.0').replace(/(\.\d)0$/, '$1')}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[#65594C]">Khách </span>
                    <strong className="font-mono-num text-[#C84B24]">
                      x{b.trafficMultiplier.toFixed(2).replace(/\.00$/, '.0').replace(/(\.\d)0$/, '$1')}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[#65594C]">★ </span>
                    <strong className="font-mono-num text-[#D97706]">
                      +{Math.round(b.specialComboBonus * 100)}%
                    </strong>
                  </div>
                </div>

                {runtime.unlocked && (
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-[#574C40]">
                    <span>Cấp {tierInfo.level}</span>
                    <span>·</span>
                    <span>Bàn: {tableCount}</span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-0.5 text-[#B45309]">
                      <Sparkles className="h-3 w-3" />
                      {runtime.ambiancePoints}
                    </span>
                    <span>·</span>
                    <span>NV: {runtime.staff.length}</span>
                  </div>
                )}
              </div>

              {/* Actions / Progressive Unlock Requirements */}
              <div className="mt-2.5 border-t border-[#EAE3D5] pt-2.5">
                {!runtime.unlocked ? (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1 text-[10px] font-bold font-mono-num">
                      <span
                        className={`rounded px-1.5 py-0.5 ${
                          meetsCash
                            ? 'bg-[#DCFCE7] text-[#15803D]'
                            : 'bg-[#FEE2E2] text-[#B91C1C]'
                        }`}
                      >
                        {formatVND(b.unlockCost)}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 ${
                          meetsLv
                            ? 'bg-[#DCFCE7] text-[#15803D]'
                            : 'bg-[#FEE2E2] text-[#B91C1C]'
                        }`}
                      >
                        LV.{b.minLevel}
                      </span>
                      {b.minBranchesUnlocked > 0 && (
                        <span
                          className={`rounded px-1.5 py-0.5 ${
                            meetsBranches
                              ? 'bg-[#DCFCE7] text-[#15803D]'
                              : 'bg-[#FEE2E2] text-[#B91C1C]'
                          }`}
                        >
                          Chuỗi ≥{b.minBranchesUnlocked}
                        </span>
                      )}
                      <span
                        className={`rounded px-1.5 py-0.5 ${
                          meetsRep
                            ? 'bg-[#FEF3C7] text-[#92400E]'
                            : 'bg-[#FEE2E2] text-[#B91C1C]'
                        }`}
                      >
                        {b.minReputation.toFixed(1)}★
                      </span>
                      {b.minAmbiance && (
                        <span
                          className={`rounded px-1.5 py-0.5 ${
                            meetsAmbiance
                              ? 'bg-[#DCFCE7] text-[#15803D]'
                              : 'bg-[#FEE2E2] text-[#B91C1C]'
                          }`}
                        >
                          ✨≥{b.minAmbiance}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={!canUnlockAll}
                      onClick={(e) => {
                        e.stopPropagation();
                        unlockBranch(b.id);
                      }}
                      className="inline-flex min-h-[40px] items-center gap-1 rounded-lg bg-[#C84B24] px-3 text-xs font-bold text-white hover:bg-[#A63A19] disabled:cursor-not-allowed disabled:bg-[#D6CCB9] disabled:text-[#65594C] whitespace-nowrap"
                    >
                      <span>Khai trương</span>
                    </button>
                  </div>
                ) : isActive ? (
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#1F7A5A]">
                    <Check className="h-4 w-4" />
                    <span>Đang đứng bếp</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={!canManageBranches}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (switchActiveBranch(b.id)) {
                          onClose();
                        }
                      }}
                      className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1 rounded-lg bg-[#1F5E55] px-2.5 text-xs font-bold text-white hover:bg-[#164740] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
                    >
                      <ArrowRightLeft className="h-3.5 w-3.5" />
                      <span>Đứng bếp</span>
                    </button>

                    <button
                      type="button"
                      disabled={!canManageBranches}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleBranchManager(b.id);
                      }}
                      className={`inline-flex min-h-[40px] items-center justify-center gap-1 rounded-lg border px-2.5 text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap ${
                        runtime.hasManager
                          ? 'border-[#DC2626]/40 bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2]'
                          : 'border-[#D4841A] bg-[#FFFBEB] text-[#92400E] hover:bg-[#FEF3C7]'
                      }`}
                    >
                      <UserCheck className="h-3.5 w-3.5" />
                      <span>
                        {runtime.hasManager
                          ? 'Ngừng QL'
                          : `Quản lý (${Math.round(BRANCH_MANAGER_SALARY / 1000)}k)`}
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
