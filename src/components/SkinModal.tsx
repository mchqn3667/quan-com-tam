import { useState } from 'react';
import { Cat, Check, Lock, Sparkles, Unlock, X } from 'lucide-react';
import { CAT_SKIN_CATALOG, CAT_SKIN_MAP, CatSkinDefinition } from '../data/catSkins';
import { formatVND } from '../data/menu';
import { STAFF_CATALOG } from '../engine/staffAI';
import { useGameStore } from '../store/useGameStore';
import { BottomSheetModal } from './BottomSheetModal';
import { CatPreviewCanvas } from './CatPreviewCanvas';

interface SkinModalProps {
  onClose: () => void;
  initialTargetId?: 'owner' | string;
  zIndexClass?: string;
}

export function SkinModal({
  onClose,
  initialTargetId = 'owner',
  zIndexClass = 'z-50',
}: SkinModalProps) {
  const cash = useGameStore((s) => s.cash);
  const ownerCatSkinId = useGameStore((s) => s.ownerCatSkinId);
  const unlockedCatSkins = useGameStore((s) => s.unlockedCatSkins);
  const staff = useGameStore((s) => s.staff);

  const unlockCatSkin = useGameStore((s) => s.unlockCatSkin);
  const equipCatSkin = useGameStore((s) => s.equipCatSkin);

  const [selectedTargetId, setSelectedTargetId] = useState<'owner' | string>(
    initialTargetId,
  );
  const [inspectSkinId, setInspectSkinId] = useState<string | null>(null);

  const selectedStaff =
    selectedTargetId !== 'owner'
      ? staff.find((s) => s.id === selectedTargetId) ?? null
      : null;

  const activeTargetId: 'owner' | string = selectedStaff ? selectedStaff.id : 'owner';
  const equippedSkinId = selectedStaff ? selectedStaff.skinId : ownerCatSkinId;
  const targetRoleVariant = selectedStaff ? selectedStaff.role : 'owner';
  const targetDisplayName = selectedStaff
    ? `${STAFF_CATALOG[selectedStaff.role].emoji} ${selectedStaff.name}`
    : 'Mèo Chủ Quán';

  const previewSkinId = inspectSkinId ?? equippedSkinId;
  const previewSkin: CatSkinDefinition =
    CAT_SKIN_MAP[previewSkinId as keyof typeof CAT_SKIN_MAP] ??
    CAT_SKIN_CATALOG[0];
  const isPreviewUnlocked = unlockedCatSkins.includes(previewSkin.id);
  const isPreviewEquipped = equippedSkinId === previewSkin.id;

  const handleCardClick = (skin: CatSkinDefinition) => {
    const unlocked = unlockedCatSkins.includes(skin.id);
    if (unlocked) {
      equipCatSkin(activeTargetId, skin.id);
      setInspectSkinId(null);
    } else {
      setInspectSkinId(skin.id);
    }
  };

  const handleConfirmPurchaseAndEquip = () => {
    if (isPreviewUnlocked) {
      equipCatSkin(activeTargetId, previewSkin.id);
      setInspectSkinId(null);
      return;
    }
    const ok = unlockCatSkin(previewSkin.id);
    if (ok) {
      equipCatSkin(activeTargetId, previewSkin.id);
      setInspectSkinId(null);
    }
  };

  const getSkinTraits = (skin: CatSkinDefinition): string[] => {
    const traits: string[] = [];
    if (skin.earStyle === 'folded') traits.push('Tai cụp');
    if (skin.earStyle === 'fluffy') traits.push('Tai lông xù');
    if (skin.hasFluffyRuff) traits.push('Cổ xù bồng bềnh');
    if (skin.shortLegs) traits.push('Chân siêu ngắn');
    if (skin.rightEyeColor) traits.push('Mắt 2 màu');
    if (skin.hasSparkles) traits.push('Ánh sao lấp lánh');
    return traits;
  };

  return (
    <BottomSheetModal
      zIndexClass={zIndexClass}
      maxWidthClass="md:max-w-2xl xl:max-w-4xl"
      ariaLabelledBy="skin-modal-title"
      header={
        <div className="flex items-center justify-between gap-3 border-b border-[#D6CCB9] bg-[#231D18] px-4 py-3 text-[#F6F1E7] sm:px-6 sm:py-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <Cat className="h-5 w-5 shrink-0 text-[#FCD34D]" aria-hidden="true" />
            <div className="min-w-0">
              <h2 id="skin-modal-title" className="font-display text-lg font-bold sm:text-xl">
                Tủ Đồ & Đổi Skin Mèo ({unlockedCatSkins.length}/{CAT_SKIN_CATALOG.length})
              </h2>
              <p className="text-xs text-[#C7BAA5]">
                12 giống mèo Chibi Mochi phong cách Cats & Soup cho Mèo Chủ Quán và Đội ngũ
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
              aria-label="Đóng Tủ Đồ Skin Mèo"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      }
      bodyClassName="flex-1 space-y-4 overflow-y-auto overflow-x-hidden p-4 sm:p-5"
      footer={
        <button
          type="button"
          onClick={onClose}
          className="flex min-h-[44px] w-full items-center justify-center rounded-xl bg-[#27211D] px-5 text-sm font-bold text-[#F6F1E7] hover:bg-[#3A3129]"
        >
          Xong & Quay lại quán
        </button>
      }
    >
      {/* Top Character Selector Strip */}
      <div>
        <div className="mb-1.5 text-xs font-bold text-[#574C40]">
          1. Chọn nhân vật để thay ngoại trang:
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => {
              setSelectedTargetId('owner');
              setInspectSkinId(null);
            }}
            className={`flex min-h-[44px] items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors ${
              activeTargetId === 'owner'
                ? 'border-[#D4841A] bg-[#FFFBEB] text-[#92400E] ring-1 ring-[#D4841A]'
                : 'border-[#D6CCB9] bg-white text-[#231C16] hover:bg-[#FAF7F2]'
            }`}
          >
            <CatPreviewCanvas
              skinId={ownerCatSkinId}
              roleVariant="owner"
              size={30}
              animated={false}
            />
            <div className="text-left">
              <div>Mèo Chủ Quán</div>
              <div className="text-[10px] font-semibold text-[#7A6E61]">
                {(CAT_SKIN_MAP[ownerCatSkinId as keyof typeof CAT_SKIN_MAP] ?? CAT_SKIN_CATALOG[0]).name}
              </div>
            </div>
          </button>

          {staff.map((member) => {
            const def = STAFF_CATALOG[member.role];
            const skinDef =
              CAT_SKIN_MAP[member.skinId as keyof typeof CAT_SKIN_MAP] ??
              CAT_SKIN_CATALOG[0];
            const isActive = activeTargetId === member.id;

            return (
              <button
                key={member.id}
                type="button"
                onClick={() => {
                  setSelectedTargetId(member.id);
                  setInspectSkinId(null);
                }}
                className={`flex min-h-[44px] items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors ${
                  isActive
                    ? 'border-[#1F5E55] bg-[#ECFDF5] text-[#065F46] ring-1 ring-[#1F5E55]'
                    : 'border-[#D6CCB9] bg-white text-[#231C16] hover:bg-[#FAF7F2]'
                }`}
              >
                <CatPreviewCanvas
                  skinId={member.skinId}
                  roleVariant={member.role}
                  size={30}
                  animated={false}
                />
                <div className="text-left">
                  <div>
                    {def.emoji} {member.name}
                  </div>
                  <div className="text-[10px] font-semibold text-[#7A6E61]">
                    {skinDef.name}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Animated Chibi Mochi Preview Box */}
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-[#E2DACB] bg-gradient-to-br from-[#FFFDF7] to-[#F4EBDC] p-4 sm:flex-row">
        <div className="relative flex shrink-0 items-center justify-center rounded-2xl border border-[#D6CCB9] bg-white p-2 shadow-xs">
          <CatPreviewCanvas
            skinId={previewSkin.id}
            roleVariant={targetRoleVariant}
            size={112}
            animated={true}
            expression={isPreviewEquipped ? 'happy' : 'normal'}
          />
          {isPreviewEquipped && (
            <span className="absolute -bottom-2 rounded-full bg-[#1F5E55] px-2.5 py-0.5 text-[10px] font-extrabold text-white shadow-xs">
              Đang mặc · {targetDisplayName}
            </span>
          )}
        </div>

        <div className="flex-1 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            <h3 className="font-display text-base font-bold text-[#231C16] sm:text-lg">
              {previewSkin.name}
            </h3>
            <span className="rounded bg-[#EFE9DC] px-2 py-0.5 text-[11px] font-bold text-[#574C40]">
              {previewSkin.breedSubtitle}
            </span>
            {previewSkin.cost === 0 ? (
              <span className="rounded bg-[#DCFCE7] px-2 py-0.5 text-[11px] font-extrabold text-[#15803D]">
                Miễn phí
              </span>
            ) : isPreviewUnlocked ? (
              <span className="rounded bg-[#DBEAFE] px-2 py-0.5 text-[11px] font-extrabold text-[#1D4ED8]">
                Đã sở hữu
              </span>
            ) : (
              <span className="rounded bg-[#FEF3C7] px-2 py-0.5 font-mono-num text-[11px] font-extrabold text-[#92400E]">
                {formatVND(previewSkin.cost)}
              </span>
            )}
          </div>

          <p className="mt-1 text-xs leading-relaxed text-[#574C40]">
            {previewSkin.description}
          </p>

          {getSkinTraits(previewSkin).length > 0 && (
            <div className="mt-2 flex flex-wrap justify-center gap-1.5 sm:justify-start">
              {getSkinTraits(previewSkin).map((tr) => (
                <span
                  key={tr}
                  className="inline-flex items-center gap-1 rounded-md border border-[#FCD34D] bg-[#FFFBEB] px-2 py-0.5 text-[10px] font-bold text-[#B45309]"
                >
                  <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                  {tr}
                </span>
              ))}
            </div>
          )}

          {!isPreviewUnlocked && (
            <div className="mt-3">
              <button
                type="button"
                onClick={handleConfirmPurchaseAndEquip}
                disabled={cash < previewSkin.cost}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#C84B24] px-4 text-xs font-extrabold text-white shadow-sm hover:bg-[#A63A19] disabled:cursor-not-allowed disabled:bg-[#D6CCB9] disabled:text-[#65594C]"
              >
                <Unlock className="h-4 w-4" aria-hidden="true" />
                <span>
                  Xác nhận mua & mặc ngay · {formatVND(previewSkin.cost)}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 12 Cat Breeds Grid */}
      <div>
        <div className="mb-2 flex items-center justify-between text-xs font-bold text-[#574C40]">
          <span>2. Bộ sưu tập 12 giống mèo ({CAT_SKIN_CATALOG.length} giống):</span>
          <span className="font-normal text-[#7A6E61]">
            Bấm giống đã mở để mặc ngay · Bấm giống khóa để xem thử & mua
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
          {CAT_SKIN_CATALOG.map((skin) => {
            const unlocked = unlockedCatSkins.includes(skin.id);
            const equipped = equippedSkinId === skin.id;
            const inspecting = inspectSkinId === skin.id;

            return (
              <button
                key={skin.id}
                type="button"
                onClick={() => handleCardClick(skin)}
                className={`flex flex-col items-center justify-between rounded-xl border p-2.5 text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F5E55] ${
                  equipped
                    ? 'border-2 border-[#1F5E55] bg-[#ECFDF5] shadow-xs'
                    : inspecting
                      ? 'border-2 border-[#D4841A] bg-[#FFFBEB]'
                      : unlocked
                        ? 'border-[#D6CCB9] bg-white hover:border-[#A89B8B] hover:bg-[#FAF7F2]'
                        : 'border-[#E2DACB] bg-[#FAF6EE]/90 hover:border-[#D4841A]'
                }`}
              >
                <div className="relative">
                  <CatPreviewCanvas
                    skinId={skin.id}
                    roleVariant="preview"
                    size={64}
                    animated={false}
                  />
                  {!unlocked && (
                    <span
                      className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#27211D]/85 text-[#FCD34D]"
                      aria-hidden="true"
                    >
                      <Lock className="h-3 w-3" />
                    </span>
                  )}
                </div>

                <div className="mt-1.5 w-full min-w-0">
                  <div className="truncate text-xs font-bold text-[#231C16]">
                    {skin.name}
                  </div>
                  <div className="truncate text-[10px] text-[#7A6E61]">
                    {skin.breedSubtitle}
                  </div>
                </div>

                <div className="mt-2 w-full">
                  {equipped ? (
                    <span className="inline-flex w-full items-center justify-center gap-1 rounded-lg bg-[#1F5E55] px-2 py-1 text-[10px] font-extrabold text-white">
                      <Check className="h-3 w-3" /> Đang mặc
                    </span>
                  ) : unlocked ? (
                    <span className="inline-flex w-full items-center justify-center rounded-lg border border-[#1F5E55]/40 bg-[#ECFDF5] px-2 py-1 text-[10px] font-bold text-[#1F5E55]">
                      Chọn ngay
                    </span>
                  ) : (
                    <span className="inline-flex w-full items-center justify-center gap-1 rounded-lg bg-[#27211D] px-2 py-1 font-mono-num text-[10px] font-bold text-[#FCD34D]">
                      🔒 {formatVND(skin.cost)}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </BottomSheetModal>
  );
}
