import { useEffect, useState } from 'react';
import {
  Cat,
  Check,
  Dices,
  Heart,
  Lock,
  RotateCcw,
  Sparkles,
  Unlock,
  X,
} from 'lucide-react';
import {
  CAT_OUTFIT_CATALOG,
  CAT_OUTFIT_MAP,
  CatOutfitItem,
  EquippedCatOutfit,
  OutfitSlot,
  createEmptyEquippedOutfit,
  hasAnyEquippedOutfit,
} from '../data/catOutfits';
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

type MainWardrobeTab = 'skins' | 'outfits';
type SkinFilterTab = 'all' | 'owned' | 'pastel_fluffy' | 'rare';

const SLOT_LABELS: Record<OutfitSlot, string> = {
  hat: 'Mũ',
  outfit: 'Áo',
  accessory: 'Phụ kiện',
};

export function SkinModal({
  onClose,
  initialTargetId = 'owner',
  zIndexClass = 'z-50',
}: SkinModalProps) {
  const cash = useGameStore((s) => s.cash);
  const ownerCatSkinId = useGameStore((s) => s.ownerCatSkinId);
  const unlockedCatSkins = useGameStore((s) => s.unlockedCatSkins);
  const ownerOutfit = useGameStore((s) => s.ownerOutfit);
  const unlockedOutfits = useGameStore((s) => s.unlockedOutfits);
  const staff = useGameStore((s) => s.staff);

  const unlockCatSkin = useGameStore((s) => s.unlockCatSkin);
  const equipCatSkin = useGameStore((s) => s.equipCatSkin);
  const unlockOutfit = useGameStore((s) => s.unlockOutfit);
  const equipOutfit = useGameStore((s) => s.equipOutfit);
  const clearOutfit = useGameStore((s) => s.clearOutfit);
  const randomizeOutfit = useGameStore((s) => s.randomizeOutfit);

  const [mainTab, setMainTab] = useState<MainWardrobeTab>('skins');
  const [selectedTargetId, setSelectedTargetId] = useState<'owner' | string>(
    initialTargetId,
  );
  const [inspectSkinId, setInspectSkinId] = useState<string | null>(null);
  const [inspectOutfitId, setInspectOutfitId] = useState<string | null>(null);
  const [filterTab, setFilterTab] = useState<SkinFilterTab>('all');
  const [slotTab, setSlotTab] = useState<OutfitSlot>('hat');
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
  const equippedOutfit: EquippedCatOutfit = selectedStaff
    ? selectedStaff.outfit ?? createEmptyEquippedOutfit()
    : ownerOutfit;
  const targetRoleVariant = selectedStaff ? selectedStaff.role : 'owner';
  const targetDisplayName = selectedStaff
    ? `${STAFF_CATALOG[selectedStaff.role].emoji} ${selectedStaff.name}`
    : 'Mèo Chủ Quán';

  const previewSkinId = inspectSkinId ?? equippedSkinId;
  const previewSkin: CatSkinDefinition =
    CAT_SKIN_MAP[previewSkinId as keyof typeof CAT_SKIN_MAP] ??
    CAT_SKIN_CATALOG[0];
  const isPreviewSkinUnlocked = unlockedCatSkins.includes(previewSkin.id);
  const isPreviewSkinEquipped = equippedSkinId === previewSkin.id;

  const inspectOutfit: CatOutfitItem | null = inspectOutfitId
    ? CAT_OUTFIT_MAP[inspectOutfitId] ?? null
    : null;
  const isInspectOutfitUnlocked = inspectOutfit
    ? unlockedOutfits.includes(inspectOutfit.id)
    : true;

  // Live preview overlays any inspected (try-on) outfit item onto the cat's equipped outfit
  const livePreviewOutfit: EquippedCatOutfit = inspectOutfit
    ? { ...equippedOutfit, [inspectOutfit.slot]: inspectOutfit.id }
    : equippedOutfit;

  const filteredSkins = CAT_SKIN_CATALOG.filter((s) => {
    if (filterTab === 'owned') return unlockedCatSkins.includes(s.id);
    if (filterTab === 'pastel_fluffy') {
      return s.rarity === 'pastel' || s.rarity === 'fluffy';
    }
    if (filterTab === 'rare') return s.rarity === 'rare';
    return true;
  });

  const filteredOutfits = CAT_OUTFIT_CATALOG.filter((item) => item.slot === slotTab);

  const handleSkinCardClick = (skin: CatSkinDefinition) => {
    const unlocked = unlockedCatSkins.includes(skin.id);
    setPetBubble(null);
    setInspectOutfitId(null);
    if (unlocked) {
      equipCatSkin(activeTargetId, skin.id);
      setInspectSkinId(null);
    } else {
      setInspectSkinId(skin.id);
    }
  };

  const handleOutfitCardClick = (item: CatOutfitItem) => {
    const unlocked = unlockedOutfits.includes(item.id);
    setPetBubble(null);
    setInspectSkinId(null);
    if (unlocked) {
      const alreadyWearing = equippedOutfit[item.slot] === item.id;
      equipOutfit(activeTargetId, item.slot, alreadyWearing ? null : item.id);
      setInspectOutfitId(null);
    } else {
      setInspectOutfitId(item.id);
    }
  };

  const handleConfirmPurchaseSkin = () => {
    if (isPreviewSkinUnlocked) {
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

  const handleConfirmPurchaseOutfit = () => {
    if (!inspectOutfit) return;
    if (isInspectOutfitUnlocked) {
      equipOutfit(activeTargetId, inspectOutfit.slot, inspectOutfit.id);
      setInspectOutfitId(null);
      return;
    }
    const ok = unlockOutfit(inspectOutfit.id);
    if (ok) {
      equipOutfit(activeTargetId, inspectOutfit.slot, inspectOutfit.id);
      setInspectOutfitId(null);
    }
  };

  const getSkinTraits = (skin: CatSkinDefinition): string[] => {
    const traits: string[] = [];
    if (skin.earStyle === 'folded') traits.push('Tai cụp');
    if (skin.earStyle === 'curled') traits.push('Tai xoắn');
    if (skin.earStyle === 'fluffy' || skin.earTufts) traits.push('Tai xù');
    if (skin.isFluffyBody || skin.hasFluffyRuff) traits.push('Bông xù');
    if (skin.shortLegs) traits.push('Chân lùn');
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
              Tủ Đồ Mèo
            </h2>
            <span className="hidden rounded-full bg-[#3A3129] px-2 py-0.5 font-mono-num text-[10px] font-bold text-[#FDE68A] sm:inline">
              {unlockedCatSkins.length}/{CAT_SKIN_CATALOG.length} · {unlockedOutfits.length}/{CAT_OUTFIT_CATALOG.length}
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
              aria-label="Đóng Tủ Đồ"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      }
      bodyClassName="flex-1 space-y-3 overflow-y-auto overflow-x-hidden p-3.5 sm:p-5"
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
            setInspectOutfitId(null);
          }}
          className={`flex min-h-[42px] items-center gap-2 rounded-xl border px-2.5 py-1 text-xs font-bold transition-colors ${
            activeTargetId === 'owner'
              ? 'border-[#D4841A] bg-[#FFFBEB] text-[#92400E] ring-1 ring-[#D4841A]'
              : 'border-[#D6CCB9] bg-white text-[#231C16] hover:bg-[#FAF7F2]'
          }`}
        >
          <CatPreviewCanvas
            skinId={ownerCatSkinId}
            equippedOutfit={ownerOutfit}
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
                setInspectOutfitId(null);
              }}
              className={`flex min-h-[42px] items-center gap-2 rounded-xl border px-2.5 py-1 text-xs font-bold transition-colors ${
                isActive
                  ? 'border-[#1F5E55] bg-[#ECFDF5] text-[#065F46] ring-1 ring-[#1F5E55]'
                  : 'border-[#D6CCB9] bg-white text-[#231C16] hover:bg-[#FAF7F2]'
              }`}
            >
              <CatPreviewCanvas
                skinId={member.skinId}
                equippedOutfit={member.outfit}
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
              equippedOutfit={livePreviewOutfit}
              roleVariant={targetRoleVariant}
              size={116}
              animated
              interactivePet
              onPet={(quote) => setPetBubble(quote)}
              expression={inspectOutfit || !isPreviewSkinEquipped ? 'normal' : 'happy'}
            />
            <span className="absolute -bottom-2 rounded-full bg-[#1F5E55] px-2.5 py-0.5 text-[10px] font-extrabold text-white shadow-xs whitespace-nowrap">
              {inspectOutfit || inspectSkinId ? 'Thử đồ' : targetDisplayName}
            </span>
          </div>
          <span className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-bold text-[#BE185D]">
            <Heart className="h-3 w-3 fill-[#F472B6] text-[#F472B6]" />
            Chạm mèo để nựng
          </span>
        </div>

        {/* Right Info / Purchase Panel */}
        <div className="flex-1 text-center sm:text-left">
          {inspectOutfit ? (
            <>
              <div className="flex flex-wrap items-center justify-center gap-1.5 sm:justify-start">
                <h3 className="font-display text-base font-bold text-[#43322B] sm:text-lg">
                  {inspectOutfit.emoji} {inspectOutfit.name}
                </h3>
                <span className="rounded-full bg-[#FCE7F3] px-2 py-0.5 text-[10px] font-extrabold text-[#9D174D]">
                  {SLOT_LABELS[inspectOutfit.slot]}
                </span>
                <span className="rounded bg-[#FEF3C7] px-2 py-0.5 font-mono-num text-[11px] font-extrabold text-[#92400E]">
                  {inspectOutfit.price === 0 ? 'Miễn phí' : formatVND(inspectOutfit.price)}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#574C40]">
                {inspectOutfit.description}
              </p>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                <button
                  type="button"
                  onClick={handleConfirmPurchaseOutfit}
                  disabled={!isInspectOutfitUnlocked && cash < inspectOutfit.price}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#C84B24] px-4 text-xs font-extrabold text-white shadow-xs hover:bg-[#A63A19] disabled:cursor-not-allowed disabled:bg-[#D6CCB9] disabled:text-[#65594C]"
                >
                  <Unlock className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {isInspectOutfitUnlocked
                      ? 'Mặc ngay'
                      : `Mua & Mặc · ${formatVND(inspectOutfit.price)}`}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setInspectOutfitId(null)}
                  className="min-h-[42px] rounded-xl border border-[#D6CCB9] bg-white px-3 text-xs font-bold text-[#574C40] hover:bg-[#FAF7F2]"
                >
                  Hủy thử
                </button>
              </div>
            </>
          ) : (
            <>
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
                ) : isPreviewSkinUnlocked ? (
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

              {/* Currently Worn 3-Slot Pills */}
              <div className="mt-2 flex flex-wrap justify-center gap-1 sm:justify-start">
                {(['hat', 'outfit', 'accessory'] as OutfitSlot[]).map((slot) => {
                  const wornId = equippedOutfit[slot];
                  const wornItem = wornId ? CAT_OUTFIT_MAP[wornId] : null;
                  return wornItem ? (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => equipOutfit(activeTargetId, slot, null)}
                      title={`Tháo ${wornItem.name}`}
                      className="inline-flex items-center gap-1 rounded-full border border-[#F9A8D4] bg-[#FDF2F8] px-2 py-0.5 text-[10px] font-bold text-[#9D174D] hover:bg-[#FCE7F3]"
                    >
                      <span>
                        {wornItem.emoji} {wornItem.name}
                      </span>
                      <X className="h-2.5 w-2.5" />
                    </button>
                  ) : null;
                })}
                {!hasAnyEquippedOutfit(equippedOutfit) &&
                  getSkinTraits(previewSkin).map((tr) => (
                    <span
                      key={tr}
                      className="inline-flex items-center gap-1 rounded-md border border-[#FCD34D] bg-[#FFFBEB] px-2 py-0.5 text-[10px] font-bold text-[#B45309]"
                    >
                      <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                      {tr}
                    </span>
                  ))}
              </div>

              {!isPreviewSkinUnlocked && (
                <div className="mt-3">
                  <button
                    type="button"
                    onClick={handleConfirmPurchaseSkin}
                    disabled={cash < previewSkin.cost}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#C84B24] px-4 text-xs font-extrabold text-white shadow-xs hover:bg-[#A63A19] disabled:cursor-not-allowed disabled:bg-[#D6CCB9] disabled:text-[#65594C]"
                  >
                    <Unlock className="h-4 w-4" aria-hidden="true" />
                    <span>Mua & Mặc · {formatVND(previewSkin.cost)}</span>
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* 2 Main Wardrobe Tabs: Giống Mèo (20) / Trang Phục (18) */}
      <div
        role="tablist"
        aria-label="Ngăn tủ đồ"
        className="grid grid-cols-2 gap-1.5 rounded-xl border border-[#D6CCB9] bg-[#E8DFD0] p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mainTab === 'skins'}
          onClick={() => {
            setMainTab('skins');
            setInspectOutfitId(null);
          }}
          className={`min-h-[42px] rounded-lg px-3 text-xs font-extrabold transition-colors sm:text-sm ${
            mainTab === 'skins'
              ? 'bg-[#43322B] text-[#FFFDF7] shadow-xs'
              : 'text-[#574C40] hover:bg-white/70'
          }`}
        >
          🐱 Giống Mèo ({CAT_SKIN_CATALOG.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mainTab === 'outfits'}
          onClick={() => {
            setMainTab('outfits');
            setInspectSkinId(null);
          }}
          className={`min-h-[42px] rounded-lg px-3 text-xs font-extrabold transition-colors sm:text-sm ${
            mainTab === 'outfits'
              ? 'bg-[#43322B] text-[#FFFDF7] shadow-xs'
              : 'text-[#574C40] hover:bg-white/70'
          }`}
        >
          🎀 Trang Phục ({CAT_OUTFIT_CATALOG.length})
        </button>
      </div>

      {mainTab === 'skins' ? (
        <>
          {/* 4 Compact Cat Breed Filter Tabs */}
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
                  className={`min-h-[38px] rounded-lg px-2 text-xs font-bold transition-colors ${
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
                  onClick={() => handleSkinCardClick(skin)}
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
        </>
      ) : (
        <>
          {/* Slot Sub-Filter + Clear / Randomize Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              role="tablist"
              aria-label="Nhóm trang phục"
              className="grid flex-1 grid-cols-3 gap-1 rounded-xl border border-[#D6CCB9] bg-[#EFE9DC] p-1"
            >
              {(
                [
                  { id: 'hat', label: 'Mũ (7)' },
                  { id: 'outfit', label: 'Áo (6)' },
                  { id: 'accessory', label: 'Phụ kiện (5)' },
                ] as const
              ).map((s) => {
                const active = slotTab === s.id;
                const hasWorn = Boolean(equippedOutfit[s.id]);
                return (
                  <button
                    key={s.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSlotTab(s.id)}
                    className={`relative min-h-[38px] rounded-lg px-2 text-xs font-bold transition-colors ${
                      active
                        ? 'bg-[#43322B] text-[#FFFDF7] shadow-xs'
                        : 'text-[#574C40] hover:bg-white/60'
                    }`}
                  >
                    {s.label}
                    {hasWorn && (
                      <span
                        className="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-[#34D399] align-middle"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  clearOutfit(activeTargetId);
                  setInspectOutfitId(null);
                }}
                disabled={!hasAnyEquippedOutfit(equippedOutfit)}
                className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[#D6CCB9] bg-white px-2.5 text-xs font-bold text-[#574C40] hover:bg-[#FAF7F2] disabled:opacity-45"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Tháo hết</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  randomizeOutfit(activeTargetId);
                  setInspectOutfitId(null);
                }}
                className="inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-gradient-to-r from-[#EC4899] to-[#F59E0B] px-3 text-xs font-extrabold text-white shadow-xs hover:brightness-105"
              >
                <Dices className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Ngẫu nhiên 🎲</span>
              </button>
            </div>
          </div>

          {/* Outfit Items Grid */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
            {filteredOutfits.map((item) => {
              const unlocked = unlockedOutfits.includes(item.id);
              const equipped = equippedOutfit[item.slot] === item.id;
              const inspecting = inspectOutfitId === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleOutfitCardClick(item)}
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
                      skinId={equippedSkinId}
                      equippedOutfit={{ [item.slot]: item.id }}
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
                      {item.emoji} {item.name}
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
                        {formatVND(item.price)}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </>
      )}
    </BottomSheetModal>
  );
}
