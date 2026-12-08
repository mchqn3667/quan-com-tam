import { useEffect, useState } from 'react';
import { Cat, Check, Heart, Lock, Sparkles, Unlock, X } from 'lucide-react';
import {
  CAT_SKIN_CATALOG,
  CAT_SKIN_MAP,
  CatSkinDefinition,
} from '../data/catSkins';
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

type SkinFilterTab = 'all' | 'owned' | 'pastel_fluffy' | 'rare';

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
  const [filterTab, setFilterTab] = useState<SkinFilterTab>('all');
  const [petBubble, setPetBubble] = useState<string | null>(null);

  useEffect(() => {
    if (!petBubble) return;
    const t = window.setTimeout(() => setPetBubble(null), 2400);
    return () => window.clearTimeout(t);
  }, [petBubble]);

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

  const filteredSkins = CAT_SKIN_CATALOG.filter((s) => {
    if (filterTab === 'owned') return unlockedCatSkins.includes(s.id);
    if (filterTab === 'pastel_fluffy') {
      return s.rarity === 'pastel' || s.rarity === 'fluffy';
    }
    if (filterTab === 'rare') return s.rarity === 'rare';
    return true;
  });

  const handleCardClick = (skin: CatSkinDefinition) => {
    const unlocked = unlockedCatSkins.includes(skin.id);
    setPetBubble(null);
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
    if (skin.earStyle === 'curled') traits.push('Tai xoắn');
    if (skin.earStyle === 'fluffy' || skin.earTufts) traits.push('Tai xù');
    if (skin.isFluffyBody || skin.hasFluffyRuff) traits.push('Bông xù');
    if (skin.shortLegs) traits.push('Chân lùn');
    if (skin.earAccessory === 'pink-bow') traits.push('Nơ hồng');
    if (skin.sweaterStyle === 'pink-heart') traits.push('Áo len tim');
    if (skin.collarStyle === 'lucky-bell') traits.push('Chuông vàng');
    if (skin.rightEyeColor) traits.push('Mắt 2 màu');
    if (skin.hasSparkles) traits.push('Lấp lánh');
    return traits;
  };

  return (
    <BottomSheetModal
      zIndexClass={zIndexClass}
      maxWidthClass="md:max-w-2xl xl:max-w-4xl"
      ariaLabelledBy="skin-modal-title"
      header={
        <div className="flex items-center justify-between gap-2 border-b border-[#D6CCB9] bg-[#231D18] px-4 py-3 text-[#F6F1E7] sm:px-5">
          <div className="flex items-center gap-2 min-w-0">
            <Cat className="h-5 w-5 shrink-0 text-[#F9A8D4]" aria-hidden="true" />
            <h2 id="skin-modal-title" className="truncate font-display text-base font-bold sm:text-lg">
              Tủ Đồ Mèo ({unlockedCatSkins.length}/{CAT_SKIN_CATALOG.length})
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
              aria-label="Đóng Tủ Đồ"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      }
      bodyClassName="flex-1 space-y-3.5 overflow-y-auto overflow-x-hidden p-3.5 sm:p-5"
      footer={
        <button
          type="button"
          onClick={onClose}
          className="flex min-h-[44px] w-full items-center justify-center rounded-xl bg-[#27211D] px-5 text-sm font-bold text-[#F6F1E7] hover:bg-[#3A3129]"
        >
          Đóng
        </button>
      }
    >
      {/* Character Target Strip */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => {
            setSelectedTargetId('owner');
            setInspectSkinId(null);
          }}
          className={`flex min-h-[42px] items-center gap-2 rounded-xl border px-2.5 py-1 text-xs font-bold transition-colors ${
            activeTargetId === 'owner'
              ? 'border-[#D4841A] bg-[#FFFBEB] text-[#92400E] ring-1 ring-[#D4841A]'
              : 'border-[#D6CCB9] bg-white text-[#231C16] hover:bg-[#FAF7F2]'
          }`}
        >
          <CatPreviewCanvas
            skinId={ownerCatSkinId}
            roleVariant="owner"
            size={30}
          />
          <span>Mèo Chủ</span>
        </button>

        {staff.map((member) => {
          const def = STAFF_CATALOG[member.role];
          const isActive = activeTargetId === member.id;
          return (
            <button
              key={member.id}
              type="button"
              onClick={() => {
                setSelectedTargetId(member.id);
                setInspectSkinId(null);
              }}
              className={`flex min-h-[42px] items-center gap-2 rounded-xl border px-2.5 py-1 text-xs font-bold transition-colors ${
                isActive
                  ? 'border-[#1F5E55] bg-[#ECFDF5] text-[#065F46] ring-1 ring-[#1F5E55]'
                  : 'border-[#D6CCB9] bg-white text-[#231C16] hover:bg-[#FAF7F2]'
              }`}
            >
              <CatPreviewCanvas
                skinId={member.skinId}
                roleVariant={member.role}
                size={30}
              />
              <span>
                {def.emoji} {member.name}
              </span>
            </button>
          );
        })}
      </div>

      {/* Interactive Pettable Live Preview Box */}
      <div className="flex flex-col items-center gap-3.5 rounded-2xl border border-[#E2DACB] bg-gradient-to-br from-[#FFFDF9] to-[#F7EFE2] p-3.5 sm:flex-row sm:p-4">
        <div className="relative flex flex-col items-center shrink-0">
          {petBubble && (
            <div className="mb-1.5 rounded-full border-2 border-[#43322B] bg-[#FFFDF7] px-3 py-0.5 text-[11px] font-bold text-[#43322B] shadow-xs">
              {petBubble}
            </div>
          )}
          <div className="relative flex items-center justify-center rounded-2xl border border-[#D6CCB9] bg-white p-2 shadow-xs">
            <CatPreviewCanvas
              skinId={previewSkin.id}
              roleVariant={targetRoleVariant}
              size={116}
              animated
              interactivePet
              onPet={(quote) => setPetBubble(quote)}
              expression={isPreviewEquipped ? 'happy' : 'normal'}
            />
            {isPreviewEquipped && (
              <span className="absolute -bottom-2 rounded-full bg-[#1F5E55] px-2.5 py-0.5 text-[10px] font-extrabold text-white shadow-xs whitespace-nowrap">
                Đang mặc · {targetDisplayName}
              </span>
            )}
          </div>
          <span className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-bold text-[#BE185D]">
            <Heart className="h-3 w-3 fill-[#F472B6] text-[#F472B6]" />
            Chạm vào mèo để nựng thử
          </span>
        </div>

        <div className="flex-1 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center gap-1.5 sm:justify-start">
            <h3 className="font-display text-base font-bold text-[#43322B] sm:text-lg">
              {previewSkin.name}
            </h3>
            <span className="rounded-full bg-[#FCE7F3] px-2 py-0.5 text-[11px] font-extrabold text-[#9D174D]">
              “{previewSkin.nickname}”
            </span>
            {previewSkin.cost === 0 ? (
              <span className="rounded bg-[#DCFCE7] px-2 py-0.5 text-[10px] font-extrabold text-[#15803D]">
                Miễn phí
              </span>
            ) : isPreviewUnlocked ? (
              <span className="rounded bg-[#DBEAFE] px-2 py-0.5 text-[10px] font-extrabold text-[#1D4ED8]">
                Đã có
              </span>
            ) : (
              <span className="rounded bg-[#FEF3C7] px-2 py-0.5 font-mono-num text-[11px] font-extrabold text-[#92400E]">
                {formatVND(previewSkin.cost)}
              </span>
            )}
          </div>

          <p className="mt-1 text-xs leading-relaxed text-[#574C40]">
            {previewSkin.bio}
          </p>

          {getSkinTraits(previewSkin).length > 0 && (
            <div className="mt-2 flex flex-wrap justify-center gap-1 sm:justify-start">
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
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#C84B24] px-4 text-xs font-extrabold text-white shadow-xs hover:bg-[#A63A19] disabled:cursor-not-allowed disabled:bg-[#D6CCB9] disabled:text-[#65594C]"
              >
                <Unlock className="h-4 w-4" aria-hidden="true" />
                <span>Mua & Mặc · {formatVND(previewSkin.cost)}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 4 Compact Category Filter Tabs */}
      <div
        role="tablist"
        aria-label="Lọc giống mèo"
        className="grid grid-cols-4 gap-1 rounded-xl border border-[#D6CCB9] bg-[#EFE9DC] p-1"
      >
        {(
          [
            { id: 'all', label: `Tất cả (${CAT_SKIN_CATALOG.length})` },
            { id: 'owned', label: `Đã có (${unlockedCatSkins.length})` },
            { id: 'pastel_fluffy', label: 'Pastel & Xù' },
            { id: 'rare', label: 'Hiếm' },
          ] as const
        ).map((t) => {
          const active = filterTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilterTab(t.id)}
              className={`min-h-[40px] rounded-lg px-2 text-xs font-bold transition-colors ${
                active
                  ? 'bg-[#43322B] text-[#FFFDF7] shadow-xs'
                  : 'text-[#574C40] hover:bg-white/60'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* 20 Cat Breeds Grid */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
        {filteredSkins.map((skin) => {
          const unlocked = unlockedCatSkins.includes(skin.id);
          const equipped = equippedSkinId === skin.id;
          const inspecting = inspectSkinId === skin.id;

          return (
            <button
              key={skin.id}
              type="button"
              onClick={() => handleCardClick(skin)}
              className={`flex flex-col items-center justify-between rounded-xl border p-2.5 text-center transition-colors ${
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
                  size={66}
                />
                {!unlocked && (
                  <span
                    className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#43322B] text-[#FCD34D]"
                    aria-hidden="true"
                  >
                    <Lock className="h-3 w-3" />
                  </span>
                )}
              </div>

              <div className="mt-1.5 w-full min-w-0">
                <div className="truncate text-xs font-bold text-[#43322B]">
                  {skin.name}
                </div>
                <div className="truncate text-[10px] font-semibold text-[#9D174D]">
                  {skin.nickname}
                </div>
              </div>

              <div className="mt-2 w-full">
                {equipped ? (
                  <span className="inline-flex w-full items-center justify-center gap-1 rounded-lg bg-[#1F5E55] px-2 py-1 text-[10px] font-extrabold text-white">
                    <Check className="h-3 w-3" /> Đang mặc
                  </span>
                ) : unlocked ? (
                  <span className="inline-flex w-full items-center justify-center rounded-lg border border-[#1F5E55]/40 bg-[#ECFDF5] px-2 py-1 text-[10px] font-bold text-[#1F5E55]">
                    Mặc ngay
                  </span>
                ) : (
                  <span className="inline-flex w-full items-center justify-center gap-1 rounded-lg bg-[#43322B] px-2 py-1 font-mono-num text-[10px] font-bold text-[#FCD34D]">
                    {formatVND(skin.cost)}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </BottomSheetModal>
  );
}
