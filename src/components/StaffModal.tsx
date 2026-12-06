import { useState } from 'react';
import { ArrowUpCircle, Palette, Trash2, UserPlus, Users, X } from 'lucide-react';
import { getDefaultSkinForRole } from '../data/catSkins';
import { getExpansionTier } from '../data/expansions';
import { formatVND } from '../data/menu';
import {
  STAFF_CATALOG,
  STAFF_ROLES_LIST,
  computeTotalDailyPayroll,
  getStaffUpgradeCost,
} from '../engine/staffAI';
import { useGameStore } from '../store/useGameStore';
import { BottomSheetModal } from './BottomSheetModal';
import { CatPreviewCanvas } from './CatPreviewCanvas';
import { SkinModal } from './SkinModal';

interface StaffModalProps {
  onClose: () => void;
}

export function StaffModal({ onClose }: StaffModalProps) {
  const [skinTarget, setSkinTarget] = useState<string | null>(null);

  const cash = useGameStore((s) => s.cash);
  const staff = useGameStore((s) => s.staff);
  const expansionLevel = useGameStore((s) => s.expansionLevel);
  const ownerCatSkinId = useGameStore((s) => s.ownerCatSkinId);

  const hireStaff = useGameStore((s) => s.hireStaff);
  const fireStaff = useGameStore((s) => s.fireStaff);
  const upgradeStaff = useGameStore((s) => s.upgradeStaff);

  const tierInfo = getExpansionTier(expansionLevel);
  const payroll = computeTotalDailyPayroll(staff);
  const atLimit = staff.length >= tierInfo.maxStaff;

  return (
    <>
      <BottomSheetModal
      ariaLabelledBy="staff-modal-title"
      header={
        <div className="flex items-center justify-between gap-3 border-b border-[#D6CCB9] bg-[#231D18] px-4 py-3 text-[#F6F1E7] sm:px-6 sm:py-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <Users className="h-5 w-5 shrink-0 text-[#FCD34D]" aria-hidden="true" />
            <div className="min-w-0">
              <h2 id="staff-modal-title" className="font-display text-lg font-bold sm:text-xl">
                Quản lý Nhân sự AI ({staff.length}/{tierInfo.maxStaff})
              </h2>
              <p className="text-xs text-[#C7BAA5]">
                Lương nhân viên được khấu trừ cuối ngày khi chốt sổ · Tổng lương:{' '}
                <strong className="font-mono-num text-[#FCD34D]">
                  {formatVND(payroll)}/ngày
                </strong>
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
              aria-label="Đóng cửa sổ Nhân sự"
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
          {/* Hire 3 Roles */}
          <div className="space-y-3 md:col-span-6">
            <h3 className="text-sm font-bold text-[#231C16]">
              Tuyển dụng 3 vị trí Mèo chuyên môn
            </h3>
            {STAFF_ROLES_LIST.map((def) => (
              <div
                key={def.role}
                className="rounded-xl border border-[#D6CCB9] bg-white p-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <CatPreviewCanvas
                      skinId={getDefaultSkinForRole(def.role)}
                      roleVariant={def.role}
                      size={42}
                    />
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-bold text-[#231C16]">
                          {def.emoji} {def.name}
                        </span>
                        <span className="rounded bg-[#EFE9DC] px-1.5 py-0.5 text-[10px] font-bold text-[#574C40]">
                          {def.roleBadge}
                        </span>
                      </div>
                      <div className="mt-0.5 text-xs font-semibold text-[#1F5E55]">
                        {def.shortEffect}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => hireStaff(def.role)}
                    disabled={atLimit}
                    className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-lg bg-[#1F5E55] px-3 text-xs font-bold text-white hover:bg-[#164740] disabled:cursor-not-allowed disabled:bg-[#D6CCB9] disabled:text-[#65594C] whitespace-nowrap"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    <span>Tuyển ({formatVND(def.dailySalary)}/ngày)</span>
                  </button>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#65594C]">
                  {def.description}
                </p>
              </div>
            ))}
          </div>

          {/* Current Team List */}
          <div className="space-y-3 md:col-span-6">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#231C16]">
                Đội ngũ đang làm việc
              </h3>
              <span className="text-xs text-[#65594C]">
                Giới hạn {tierInfo.shortName}: {staff.length}/{tierInfo.maxStaff}
              </span>
            </div>

            {/* Always-active Owner Cat Card */}
            <div className="flex items-center justify-between gap-2.5 rounded-xl border border-[#FCD34D] bg-[#FFFBEB] p-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <CatPreviewCanvas
                  skinId={ownerCatSkinId}
                  roleVariant="owner"
                  size={44}
                  animated
                  expression="happy"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-sm font-bold text-[#92400E]">Mèo Chủ Quán</span>
                    <span className="rounded bg-[#D97706] px-1.5 py-0.5 text-[10px] font-bold text-white">
                      Mặc định · 0đ
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#78350F]">
                    Luôn trực tiếp phụ bếp, bưng món & tuần tra quán tự động
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSkinTarget('owner')}
                className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-lg border border-[#F59E0B] bg-white px-2.5 text-xs font-bold text-[#92400E] hover:bg-[#FEF3C7] whitespace-nowrap"
                title="Đổi Skin cho Mèo Chủ Quán"
              >
                <Palette className="h-3.5 w-3.5 text-[#D97706]" />
                <span>Đổi Skin</span>
              </button>
            </div>

            {staff.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#C7BEB0] bg-[#EFE9DC]/60 px-4 py-6 text-center text-xs text-[#65594C]">
                Chưa tuyển thêm nhân viên mèo nào. Bạn có thể tuyển Mèo Nấu nướng 🍳, Phục vụ 🍽️ hoặc Dọn dẹp 🧹 để tự động hóa quán!
              </div>
            ) : (
              <div className="space-y-2.5">
                {staff.map((member) => {
                  const upgradeCost = getStaffUpgradeCost(member);
                  const def = STAFF_CATALOG[member.role];
                  return (
                    <div
                      key={member.id}
                      className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[#D6CCB9] bg-white p-3.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <CatPreviewCanvas
                          skinId={member.skinId}
                          roleVariant={member.role}
                          size={42}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-sm font-bold text-[#231C16]">
                              {def.emoji} {member.name}
                            </span>
                            <span className="rounded bg-[#FEF3C7] px-1.5 py-0.5 font-mono-num text-[11px] font-bold text-[#92400E] shrink-0">
                              Cấp {member.level}/5
                            </span>
                          </div>
                          <div className="mt-0.5 font-mono-num text-xs text-[#65594C]">
                            {def.roleBadge} · Lương: {formatVND(member.dailySalary)}/ngày
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => setSkinTarget(member.id)}
                          className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-[#E7E0D3] bg-[#FFFBEB] px-2.5 text-xs font-bold text-[#92400E] hover:border-[#F59E0B] hover:bg-[#FEF3C7] whitespace-nowrap"
                          title={`Đổi Skin cho ${member.name}`}
                        >
                          <Palette className="h-3.5 w-3.5 text-[#D97706]" />
                          <span>Đổi Skin</span>
                        </button>
                        {upgradeCost !== null ? (
                          <button
                            type="button"
                            onClick={() => upgradeStaff(member.id)}
                            disabled={cash < upgradeCost}
                            className="inline-flex min-h-[44px] items-center gap-1 rounded-lg bg-[#D4841A] px-2.5 font-mono-num text-xs font-bold text-white hover:bg-[#B86E10] disabled:cursor-not-allowed disabled:bg-[#D6CCB9] disabled:text-[#65594C] whitespace-nowrap"
                            title="Nâng cấp tốc độ làm việc"
                          >
                            <ArrowUpCircle className="h-3.5 w-3.5" />
                            <span>Cấp {member.level + 1} · {formatVND(upgradeCost)}</span>
                          </button>
                        ) : (
                          <span className="px-2 text-xs font-bold text-[#1F7A5A]">
                            Tối đa
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() => fireStaff(member.id)}
                          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2]"
                          title={`Sa thải ${member.name}`}
                          aria-label={`Sa thải ${member.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
    </BottomSheetModal>
    {skinTarget && (
      <SkinModal
        initialTargetId={skinTarget}
        zIndexClass="z-[55]"
        onClose={() => setSkinTarget(null)}
      />
    )}
    </>
  );
}
