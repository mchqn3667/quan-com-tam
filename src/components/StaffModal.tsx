import { useState } from 'react';
import {
  ArrowUpCircle,
  HelpCircle,
  Palette,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { getDefaultSkinForRole } from '../data/catSkins';
import { getExpansionTier } from '../data/expansions';
import { formatVND } from '../data/menu';
import {
  STAFF_CATALOG,
  STAFF_ROLES_LIST,
  StaffRole,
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
  const [openRoleInfo, setOpenRoleInfo] = useState<StaffRole | null>(null);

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
          <div className="flex items-center justify-between gap-2 border-b border-[#D6CCB9] bg-[#231D18] px-4 py-3 text-[#F6F1E7] sm:px-5">
            <div className="flex items-center gap-2 min-w-0">
              <Users className="h-5 w-5 shrink-0 text-[#FCD34D]" aria-hidden="true" />
              <div className="min-w-0">
                <h2 id="staff-modal-title" className="truncate font-display text-base font-bold sm:text-lg">
                  Nhân Sự ({staff.length}/{tierInfo.maxStaff})
                </h2>
                <p className="font-mono-num text-xs text-[#C7BAA5]">
                  Lương: <strong className="text-[#FCD34D]">{formatVND(payroll)}/ngày</strong>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <span className="font-mono-num text-xs font-bold text-[#6EE7B7] sm:text-sm">
                {formatVND(cash)}
              </span>
              <button
                type="button"
                onClick={onClose}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#D6CBB8] hover:bg-[#352E28] hover:text-white"
                aria-label="Đóng Nhân sự"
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
        {/* Left: Recruit 3 Specialist Cats */}
        <div className="space-y-2.5 md:col-span-6">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#65594C]">
            Tuyển Mèo Phụ Việc
          </h3>
          {STAFF_ROLES_LIST.map((def) => {
            const infoOpen = openRoleInfo === def.role;
            return (
              <div
                key={def.role}
                className="rounded-xl border border-[#D6CCB9] bg-white p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CatPreviewCanvas
                      skinId={getDefaultSkinForRole(def.role)}
                      roleVariant={def.role}
                      size={40}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-xs font-bold text-[#231C16] sm:text-sm">
                          {def.emoji} {def.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => setOpenRoleInfo(infoOpen ? null : def.role)}
                          aria-label={`Chi tiết ${def.name}`}
                          className="text-[#7A6E61] hover:text-[#231C16]"
                        >
                          <HelpCircle className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="mt-0.5 text-[11px] font-semibold text-[#1F5E55]">
                        {def.shortEffect} · {Math.round(def.dailySalary / 1000)}k/ngày
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => hireStaff(def.role)}
                    disabled={atLimit}
                    className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-lg bg-[#1F5E55] px-2.5 text-xs font-bold text-white hover:bg-[#164740] disabled:cursor-not-allowed disabled:bg-[#D6CCB9] disabled:text-[#65594C]"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    <span>Tuyển</span>
                  </button>
                </div>

                {infoOpen && (
                  <p className="mt-2 border-t border-[#EAE3D5] pt-1.5 text-[11px] text-[#65594C]">
                    {def.description}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {/* Right: Active Team */}
        <div className="space-y-2.5 md:col-span-6">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#65594C]">
            Đang Làm Việc
          </h3>

          {/* Owner Cat */}
          <div className="flex items-center justify-between gap-2 rounded-xl border border-[#FCD34D] bg-[#FFFBEB] p-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <CatPreviewCanvas
                skinId={ownerCatSkinId}
                roleVariant="owner"
                size={42}
                animated
                expression="happy"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-[#92400E] sm:text-sm">
                    Mèo Chủ Quán
                  </span>
                  <span className="rounded bg-[#D97706] px-1.5 py-0.5 text-[10px] font-bold text-white">
                    0đ
                  </span>
                </div>
                <div className="text-[11px] text-[#78350F]">Đa năng · Tự động</div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSkinTarget('owner')}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-lg border border-[#F59E0B] bg-white px-2.5 text-xs font-bold text-[#92400E] hover:bg-[#FEF3C7]"
            >
              <Palette className="h-3.5 w-3.5 text-[#D97706]" />
              <span>Skin</span>
            </button>
          </div>

          {staff.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#C7BEB0] bg-[#EFE9DC]/60 px-3 py-5 text-center text-xs text-[#65594C]">
              Chưa tuyển nhân viên phụ việc.
            </div>
          ) : (
            <div className="space-y-2">
              {staff.map((member) => {
                const upgradeCost = getStaffUpgradeCost(member);
                const def = STAFF_CATALOG[member.role];
                return (
                  <div
                    key={member.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#D6CCB9] bg-white p-3"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <CatPreviewCanvas
                        skinId={member.skinId}
                        roleVariant={member.role}
                        size={40}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-xs font-bold text-[#231C16] sm:text-sm">
                            {def.emoji} {member.name}
                          </span>
                          <span className="rounded bg-[#FEF3C7] px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-[#92400E] shrink-0">
                            C{member.level}/5
                          </span>
                        </div>
                        <div className="font-mono-num text-[11px] text-[#65594C]">
                          {Math.round(member.dailySalary / 1000)}k/ngày
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setSkinTarget(member.id)}
                        className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-[#E7E0D3] bg-[#FFFBEB] px-2 text-xs font-bold text-[#92400E] hover:border-[#F59E0B]"
                      >
                        <Palette className="h-3.5 w-3.5 text-[#D97706]" />
                        <span>Skin</span>
                      </button>

                      {upgradeCost !== null ? (
                        <button
                          type="button"
                          onClick={() => upgradeStaff(member.id)}
                          disabled={cash < upgradeCost}
                          className="inline-flex min-h-[40px] items-center gap-1 rounded-lg bg-[#D4841A] px-2 font-mono-num text-xs font-bold text-white hover:bg-[#B86E10] disabled:bg-[#D6CCB9] disabled:text-[#65594C]"
                        >
                          <ArrowUpCircle className="h-3.5 w-3.5" />
                          <span>{Math.round(upgradeCost / 1000)}k</span>
                        </button>
                      ) : (
                        <span className="px-1.5 text-[11px] font-bold text-[#1F7A5A]">
                          MAX
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => fireStaff(member.id)}
                        className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2]"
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
