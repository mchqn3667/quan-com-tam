import { useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Check,
  CheckCircle2,
  CloudRain,
  DoorOpen,
  Grid3X3,
  MapPin,
  Megaphone,
  Move,
  RotateCw,
  ShoppingBasket,
  Sparkles,
  Sun,
  Trash2,
  Users,
  X,
  ZapOff,
} from 'lucide-react';
import { SHOP_EXPANSION_TIERS, getExpansionTier } from '../data/expansions';
import { EXPANSION_LEVEL_REQUIREMENTS } from '../data/levels';
import {
  FURNITURE_CATALOG,
  FURNITURE_CATEGORIES,
  FURNITURE_LIST,
  FurnitureCategory,
  getRefundAmount,
  getRotatedDimensions,
} from '../data/furniture';
import { formatVND } from '../data/menu';
import { useGameStore } from '../store/useGameStore';
import { useIsCoarsePointer } from '../utils/device';
import { ChainModal } from './ChainModal';
import { ExpansionModal } from './ExpansionModal';
import { MarketModal } from './MarketModal';
import { MarketingModal } from './MarketingModal';
import { StaffModal } from './StaffModal';

type PrepModalKind = 'expansion' | 'marketing' | 'market' | 'staff' | 'chain' | null;

export function BuildToolbar() {
  const [activeCategory, setActiveCategory] =
    useState<FurnitureCategory>('kitchen_seating');
  const [activeModal, setActiveModal] = useState<PrepModalKind>(null);
  const isCoarsePointer = useIsCoarsePointer();

  const day = useGameStore((s) => s.day);
  const cash = useGameStore((s) => s.cash);
  const ownerLevel = useGameStore((s) => s.ownerLevel);
  const giftInventory = useGameStore((s) => s.giftInventory);
  const expansionLevel = useGameStore((s) => s.expansionLevel);
  const gridWidth = useGameStore((s) => s.gridWidth);
  const gridHeight = useGameStore((s) => s.gridHeight);
  const buildMode = useGameStore((s) => s.buildMode);
  const buildRotation = useGameStore((s) => s.buildRotation);
  const placingFurnitureId = useGameStore((s) => s.placingFurnitureId);
  const selectedFurnitureId = useGameStore((s) => s.selectedFurnitureId);
  const movingFurnitureId = useGameStore((s) => s.movingFurnitureId);
  const buildCursorCell = useGameStore((s) => s.buildCursorCell);
  const furniture = useGameStore((s) => s.furniture);
  const tables = useGameStore((s) => s.tables);
  const grills = useGameStore((s) => s.grills);
  const staff = useGameStore((s) => s.staff);
  const inventory = useGameStore((s) => s.inventory);
  const dailyEvent = useGameStore((s) => s.dailyEvent);
  const hasGenerator = useGameStore((s) => s.hasGenerator);
  const specialComboChance = useGameStore((s) => s.specialComboChance);
  const layoutValidation = useGameStore((s) => s.layoutValidation);
  const shopEffects = useGameStore((s) => s.shopEffects);
  const feedback = useGameStore((s) => s.feedback);

  const toggleBuildMode = useGameStore((s) => s.toggleBuildMode);
  const setPlacingFurniture = useGameStore((s) => s.setPlacingFurniture);
  const startMovingSelectedFurniture = useGameStore(
    (s) => s.startMovingSelectedFurniture,
  );
  const cancelBuildAction = useGameStore((s) => s.cancelBuildAction);
  const rotateBuild = useGameStore((s) => s.rotateBuild);
  const placeBuildCursorFurniture = useGameStore(
    (s) => s.placeBuildCursorFurniture,
  );
  const sellPlacedFurniture = useGameStore((s) => s.sellPlacedFurniture);
  const upgradeShopSize = useGameStore((s) => s.upgradeShopSize);
  const openShopForBusiness = useGameStore((s) => s.openShopForBusiness);

  const currentTierInfo = getExpansionTier(expansionLevel);
  const nextTier =
    SHOP_EXPANSION_TIERS.find((t) => t.level === expansionLevel + 1) ?? null;

  const selectedItem = selectedFurnitureId
    ? furniture.find((f) => f.id === selectedFurnitureId) ?? null
    : null;
  const placingDef = placingFurnitureId
    ? FURNITURE_CATALOG[placingFurnitureId]
    : null;
  const movingItem = movingFurnitureId
    ? furniture.find((f) => f.id === movingFurnitureId) ?? null
    : null;

  const categoryItems = FURNITURE_LIST.filter(
    (item) => item.category === activeCategory,
  );

  const selectedRefund = selectedItem ? getRefundAmount(selectedItem) : 0;
  const isSelectedSellable = Boolean(
    selectedItem &&
      !selectedItem.locked &&
      selectedItem.type !== 'door' &&
      selectedItem.type !== 'takeout_counter',
  );
  const hasLowStock = Object.values(inventory).some((qty) => qty < 8);
  const totalGiftCount = Object.values(giftInventory).reduce(
    (sum, q) => sum + (q ?? 0),
    0,
  );
  const nextTierReqLv = nextTier ? EXPANSION_LEVEL_REQUIREMENTS[nextTier.level] : 1;
  const nextTierLockedByLevel = Boolean(nextTier && ownerLevel < nextTierReqLv);

  return (
    <section
      aria-label="Bảng chuẩn bị buổi sáng và xây dựng quán"
      className="flex h-full flex-col overflow-hidden bg-[#F6F2EA] text-[#231C16]"
    >
      {/* Mobile (< 768px) Horizontal Scrolling Strip + Fixed Right "MỞ QUÁN" CTA */}
      <div className="flex shrink-0 items-center gap-1.5 border-b border-[#D6CCB9] bg-[#EFE9DC] px-2 py-1.5 md:hidden">
        <div
          data-tutorial-target="prep-bar"
          className="flex min-w-0 flex-1 flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5"
        >
          <button
            type="button"
            onClick={toggleBuildMode}
            className={`inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-lg border px-2.5 text-xs font-bold whitespace-nowrap ${
              buildMode
                ? 'border-[#1F5E55] bg-[#1F5E55] text-white'
                : 'border-[#C7BEB0] bg-white text-[#4A4036]'
            }`}
          >
            <Grid3X3 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Xây dựng</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveModal('expansion')}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-lg border border-[#D6CCB9] bg-white px-2.5 text-xs font-bold text-[#231C16] whitespace-nowrap"
          >
            <Building2 className="h-3.5 w-3.5 text-[#C84B24]" aria-hidden="true" />
            <span>Mở rộng</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveModal('market')}
            className={`inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-lg border px-2.5 text-xs font-bold whitespace-nowrap ${
              hasLowStock
                ? 'border-[#FCA5A5] bg-[#FEF2F2] text-[#B91C1C]'
                : 'border-[#D6CCB9] bg-white text-[#231C16]'
            }`}
          >
            <ShoppingBasket className="h-3.5 w-3.5 text-[#1F5E55]" aria-hidden="true" />
            <span>Đi chợ</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveModal('marketing')}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-lg border border-[#D6CCB9] bg-white px-2.5 text-xs font-bold text-[#231C16] whitespace-nowrap"
          >
            <Megaphone className="h-3.5 w-3.5 text-[#D97706]" aria-hidden="true" />
            <span>Quảng cáo</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveModal('staff')}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-lg border border-[#D6CCB9] bg-white px-2.5 text-xs font-bold text-[#231C16] whitespace-nowrap"
          >
            <Users className="h-3.5 w-3.5 text-[#7C3AED]" aria-hidden="true" />
            <span>
              Nhân sự ({staff.length}/{currentTierInfo.maxStaff})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveModal('chain')}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-lg border border-[#D6CCB9] bg-white px-2.5 text-xs font-bold text-[#231C16] whitespace-nowrap"
          >
            <MapPin className="h-3.5 w-3.5 text-[#FB923C]" aria-hidden="true" />
            <span>Chuỗi quán</span>
          </button>
        </div>

        <button
          type="button"
          data-tutorial-target="open-shop"
          onClick={openShopForBusiness}
          className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg px-3.5 text-xs font-extrabold text-white shadow-sm whitespace-nowrap ${
            layoutValidation.valid
              ? 'bg-[#1F5E55] hover:bg-[#164740]'
              : 'bg-[#9CA3AF]'
          }`}
        >
          <DoorOpen className="h-4 w-4" aria-hidden="true" />
          <span>MỞ QUÁN</span>
        </button>
      </div>

      {/* Desktop (>= 768px) Top Morning Prep Header & Build Mode Toggle */}
      <div className="hidden border-b border-[#D6CCB9] bg-[#EFE9DC] px-4 py-3 md:block">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#B45309]">
              Chuẩn bị buổi sáng · 05:30 · Ngày {day}
            </p>
            <h2 className="font-display text-base font-bold text-[#231C16]">
              Quản trị & Bố trí quán
            </h2>
          </div>

          <button
            type="button"
            onClick={toggleBuildMode}
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3 text-xs font-bold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F5E55] ${
              buildMode
                ? 'border-[#1F5E55] bg-[#1F5E55] text-white'
                : 'border-[#C7BEB0] bg-white text-[#4A4036] hover:bg-[#FAF7F2]'
            }`}
            title="Bật hoặc tắt lưới Build Mode (Phím B)"
          >
            <Grid3X3 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{buildMode ? 'Build: BẬT' : 'Build: TẮT'}</span>
          </button>
        </div>

        {/* 4 Phase-3 Management Hub Buttons */}
        <div data-tutorial-target="prep-bar" className="mt-2.5 grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => setActiveModal('expansion')}
            className="flex min-h-[44px] items-center justify-between rounded-lg border border-[#D6CCB9] bg-white px-2.5 text-xs font-bold text-[#231C16] transition-colors hover:border-[#D4841A] hover:bg-[#FFFBEB]"
          >
            <span className="inline-flex items-center gap-1.5">
              <Building2 className="h-3.5 w-3.5 text-[#C84B24]" />
              <span>Mở rộng Quán</span>
            </span>
            <span className="font-mono-num text-[11px] text-[#65594C]">
              Cấp {expansionLevel}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveModal('marketing')}
            className="flex min-h-[44px] items-center justify-between rounded-lg border border-[#D6CCB9] bg-white px-2.5 text-xs font-bold text-[#231C16] transition-colors hover:border-[#D4841A] hover:bg-[#FFFBEB]"
          >
            <span className="inline-flex items-center gap-1.5">
              <Megaphone className="h-3.5 w-3.5 text-[#D97706]" />
              <span>Quảng cáo</span>
            </span>
            <span className="font-mono-num text-[11px] text-[#B45309]">
              ★ {Math.round(specialComboChance * 100)}%
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveModal('market')}
            className="flex min-h-[44px] items-center justify-between rounded-lg border border-[#D6CCB9] bg-white px-2.5 text-xs font-bold text-[#231C16] transition-colors hover:border-[#1F5E55] hover:bg-[#ECFDF5]"
          >
            <span className="inline-flex items-center gap-1.5">
              <ShoppingBasket className="h-3.5 w-3.5 text-[#1F5E55]" />
              <span>Đi chợ sáng</span>
            </span>
            <span
              className={`font-mono-num text-[11px] ${
                hasLowStock ? 'font-extrabold text-[#DC2626]' : 'text-[#1F7A5A]'
              }`}
            >
              {hasLowStock ? 'Sắp hết!' : 'Đủ kho'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveModal('staff')}
            className="flex min-h-[44px] items-center justify-between rounded-lg border border-[#D6CCB9] bg-white px-2.5 text-xs font-bold text-[#231C16] transition-colors hover:border-[#1F5E55] hover:bg-[#ECFDF5]"
          >
            <span className="inline-flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-[#7C3AED]" />
              <span>Nhân sự AI</span>
            </span>
            <span className="font-mono-num text-[11px] text-[#65594C]">
              {staff.length}/{currentTierInfo.maxStaff}
            </span>
          </button>
        </div>

        {/* Shop Capacity & Ambiance Buff Summary */}
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#574C40]">
          <span>
            Bàn:{' '}
            <strong className="font-mono-num text-[#231C16]">
              {tables.length}/{currentTierInfo.maxTables}
            </strong>
          </span>
          <span aria-hidden="true" className="opacity-40">
            ·
          </span>
          <span>
            Vỉ:{' '}
            <strong className="font-mono-num text-[#231C16]">{grills.length}</strong>
          </span>
          <span aria-hidden="true" className="opacity-40">
            ·
          </span>
          <span
            className="inline-flex items-center gap-1 cursor-help"
            title={`Bao gồm +${shopEffects.mascotAmbianceBonus}đ Chứng nhận quán ngon từ Cậu Vàng Béo 50kg`}
          >
            <Sparkles className="h-3.5 w-3.5 text-[#D4841A]" aria-hidden="true" />
            <span>
              Thẩm mỹ:{' '}
              <strong className="font-mono-num text-[#B45309]">
                {shopEffects.ambiancePoints}đ
              </strong>
              <span className="ml-1 text-[10px] font-semibold text-[#78350F]">
                (🐕 +{shopEffects.mascotAmbianceBonus})
              </span>
            </span>
          </span>
        </div>
      </div>

      {/* Scrollable Body: Morning News + Selected Controls + Catalog */}
      <div className="flex-1 space-y-3 overflow-y-auto overflow-x-hidden px-3.5 py-3 sm:px-4">
        {/* Daily Weather & Market News Banner (Day 2+) */}
        <div
          className={`rounded-xl border px-3 py-2.5 text-xs ${
            dailyEvent.tone === 'danger'
              ? 'border-[#FCA5A5] bg-[#FEF2F2] text-[#991B1B]'
              : dailyEvent.tone === 'warning'
                ? 'border-[#FCD34D] bg-[#FFFBEB] text-[#92400E]'
                : 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]'
          }`}
        >
          <div className="flex items-center gap-1.5 font-bold">
            {dailyEvent.id === 'heavy_rain' ? (
              <CloudRain className="h-4 w-4 shrink-0" />
            ) : dailyEvent.id === 'power_outage' ? (
              <ZapOff className="h-4 w-4 shrink-0" />
            ) : (
              <Sun className="h-4 w-4 shrink-0" />
            )}
            <span>Bản tin sáng: {dailyEvent.title}</span>
          </div>
          <p className="mt-0.5 text-[11px] leading-snug opacity-90">
            {dailyEvent.detail}
            {dailyEvent.id === 'power_outage' && hasGenerator && (
              <strong className="ml-1 text-[#15803D]">
                (Đã có Máy phát điện bảo vệ!)
              </strong>
            )}
          </p>
        </div>

        {/* Quick Next Tier Preview */}
        {nextTier && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-[#D6CCB9] bg-white px-3 py-2.5">
            <div className="min-w-0">
              <div className="truncate text-xs font-bold text-[#231C16]">
                {currentTierInfo.shortName}
              </div>
              <p className="truncate text-[11px] text-[#65594C]">
                Tiếp theo: {nextTier.shortName} ({nextTier.maxTables} bàn)
              </p>
            </div>
            {nextTierLockedByLevel ? (
              <span className="shrink-0 rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-2.5 py-1.5 text-[11px] font-bold text-[#991B1B] whitespace-nowrap">
                🔒 Yêu cầu Level {nextTierReqLv}
              </span>
            ) : (
              <button
                type="button"
                onClick={upgradeShopSize}
                disabled={cash < nextTier.upgradeCost}
                className="h-8 shrink-0 rounded-lg bg-[#D4841A] px-2.5 font-mono-num text-[11px] font-bold text-white hover:bg-[#B86E10] disabled:cursor-not-allowed disabled:bg-[#DDD4C4] disabled:text-[#65594C] whitespace-nowrap"
              >
                Mở rộng · {formatVND(nextTier.upgradeCost)}
              </button>
            )}
          </div>
        )}

        {totalGiftCount > 0 && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-[#86EFAC] bg-[#ECFDF5] px-3 py-2 text-xs font-bold text-[#15803D]">
            <span>🎁 Quà tặng Lên cấp / Thành tích: đang có {totalGiftCount} món đặt miễn phí (0đ)!</span>
          </div>
        )}

        {/* Touch & Desktop Floating Build Control Bar (Xoay 90°, Đặt xuống, Bán lại 70%, Hủy chọn) */}
        {buildMode && (placingDef || movingItem || selectedItem) && (
          <div className="sticky top-0 z-10 rounded-xl border-2 border-[#D4841A] bg-[#FFFBEB] p-3 shadow-md">
            <div className="mb-2 flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="truncate text-xs font-extrabold text-[#92400E]">
                  {placingDef
                    ? `Đang đặt: ${placingDef.name} (${formatVND(placingDef.cost)})`
                    : movingItem
                      ? `Đang dời: ${movingItem.label}`
                      : `Đang chọn: ${selectedItem?.label}`}
                </div>
                <p className="text-[11px] text-[#78350F]">
                  {placingDef || movingItem
                    ? isCoarsePointer
                      ? `Chạm/kéo lên sàn hoặc bấm Đặt xuống · Góc xoay ${buildRotation}°`
                      : `Kéo trên sàn hoặc bấm Đặt xuống · Góc xoay ${buildRotation}°`
                    : `Vị trí (${selectedItem?.x}, ${selectedItem?.y}) · Góc ${selectedItem?.rotation}°`}
                </p>
              </div>
              <button
                type="button"
                onClick={cancelBuildAction}
                className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-[#FCD34D] bg-white text-[#78350F] hover:bg-[#FEF3C7]"
                title="Hủy chọn (Esc)"
                aria-label="Hủy chọn"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {selectedItem && !placingDef && !movingItem && (selectedItem.locked || selectedItem.type === 'door') ? (
              <p className="text-[11px] font-medium text-[#78350F]">
                Cửa chính cố định ở mặt tiền, không thể di chuyển, xoay hay bán.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                <button
                  type="button"
                  onClick={rotateBuild}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-lg border border-[#D4841A] bg-white px-2 text-xs font-bold text-[#92400E] hover:bg-[#FEF3C7]"
                >
                  <RotateCw className="h-3.5 w-3.5 shrink-0" />
                  <span>Xoay 90°</span>
                </button>

                {placingDef || movingItem ? (
                  <button
                    type="button"
                    disabled={!buildCursorCell}
                    onClick={() => placeBuildCursorFurniture()}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-lg bg-[#1F5E55] px-2 text-xs font-bold text-white hover:bg-[#164740] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Check className="h-3.5 w-3.5 shrink-0" />
                    <span>Đặt xuống</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => selectedItem && startMovingSelectedFurniture(selectedItem.id)}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-lg bg-[#1F5E55] px-2 text-xs font-bold text-white hover:bg-[#164740]"
                  >
                    <Move className="h-3.5 w-3.5 shrink-0" />
                    <span>Di chuyển</span>
                  </button>
                )}

                {selectedItem && isSelectedSellable ? (
                  <button
                    type="button"
                    onClick={() => sellPlacedFurniture(selectedItem.id)}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-2 text-xs font-bold text-[#B91C1C] hover:bg-[#FEE2E2]"
                    title={`Bán lại hoàn 70% (${formatVND(selectedRefund)})`}
                  >
                    <Trash2 className="h-3.5 w-3.5 shrink-0" />
                    <span>Bán lại (70%)</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled
                    className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-lg border border-[#E5DCCB] bg-[#F7F2E7] px-2 text-xs font-semibold text-[#9C8F80] opacity-60"
                  >
                    <Trash2 className="h-3.5 w-3.5 shrink-0" />
                    <span>Bán lại (70%)</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={cancelBuildAction}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-lg border border-[#D6CCB9] bg-white px-2 text-xs font-semibold text-[#4A4036] hover:bg-[#EAE3D5]"
                >
                  <X className="h-3.5 w-3.5 shrink-0" />
                  <span>Hủy chọn</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* 3 Category Tabs */}
        <div>
          <div
            className="grid grid-cols-3 gap-1 rounded-xl border border-[#D6CCB9] bg-[#EAE3D5] p-1"
            role="tablist"
            aria-label="Danh mục mua sắm nội thất"
          >
            {FURNITURE_CATEGORIES.map((cat) => {
              const active = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveCategory(cat.id)}
                  className={`min-h-[44px] rounded-lg px-2 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#27211D] text-[#F6F1E7] shadow-xs'
                      : 'text-[#574C40] hover:bg-white/60 hover:text-[#231C16]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <p className="mt-1.5 text-[11px] text-[#65594C]">
            {FURNITURE_CATEGORIES.find((c) => c.id === activeCategory)?.subtitle}
          </p>

          {/* Furniture Cards */}
          <div className="mt-2 space-y-2">
            {categoryItems.map((item) => {
              const isSelectedForPlace = placingFurnitureId === item.id;
              const freeQty = giftInventory[item.id] ?? 0;
              const affordable = freeQty > 0 || cash >= item.cost;
              const dims = getRotatedDimensions(item.id, 0);

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setPlacingFurniture(item.id)}
                  className={`flex w-full items-start justify-between gap-3 rounded-xl border p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F5E55] ${
                    isSelectedForPlace
                      ? 'border-[#1F5E55] bg-[#ECFDF5] ring-1 ring-[#1F5E55]'
                      : freeQty > 0
                        ? 'border-[#34D399] bg-[#F0FDF4] hover:bg-[#DCFCE7]'
                        : affordable
                          ? 'border-[#D6CCB9] bg-white hover:border-[#A89B8B] hover:bg-[#FAF7F2]'
                          : 'border-[#E2DACB] bg-[#EFE9DC]/65 opacity-75 hover:opacity-100'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: item.accentColor }}
                        aria-hidden="true"
                      />
                      <span className="text-xs font-bold text-[#231C16]">{item.name}</span>
                      <span className="font-mono-num text-[10px] font-semibold text-[#7A6E61]">
                        {dims.width}×{dims.height}
                        {item.wallAllowed ? ' · Tường/Sàn' : ''}
                      </span>
                    </div>

                    <div className="mt-0.5 text-[11px] font-semibold text-[#1F5E55]">
                      {item.effectSummary}
                    </div>
                    <p className="mt-0.5 text-[11px] leading-snug text-[#65594C]">
                      {item.description}
                    </p>
                  </div>

                  <div className="shrink-0 text-right">
                    {freeQty > 0 ? (
                      <span className="inline-block rounded bg-[#16A34A] px-1.5 py-0.5 font-mono-num text-[11px] font-extrabold text-white whitespace-nowrap">
                        🎁 Miễn phí ×{freeQty}
                      </span>
                    ) : (
                      <span
                        className={`font-mono-num text-xs font-bold whitespace-nowrap ${
                          affordable ? 'text-[#C84B24]' : 'text-[#DC2626]'
                        }`}
                      >
                        {formatVND(item.cost)}
                      </span>
                    )}
                    <div className="mt-1 text-[10px] font-semibold text-[#65594C]">
                      {isSelectedForPlace ? 'Đang chọn' : 'Click đặt'}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Layout Validation Status & Open Shop CTA */}
      <div className="space-y-2 border-t border-[#D6CCB9] bg-[#EFE9DC] px-4 py-3">
        {!layoutValidation.valid ? (
          <div className="flex items-start gap-2 rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-3 py-2 text-xs font-semibold text-[#991B1B]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
            <span>{layoutValidation.reason}</span>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-xs font-semibold text-[#1F7A5A]">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Lối đi thông thoáng tới tất cả bàn ăn & khu bếp ({gridWidth}×{gridHeight}).
            </span>
          </div>
        )}

        {feedback && (
          <p
            role="status"
            aria-live="polite"
            className={`text-xs font-medium leading-snug ${
              feedback.tone === 'success'
                ? 'text-[#1F7A5A]'
                : feedback.tone === 'error'
                  ? 'text-[#DC2626]'
                  : feedback.tone === 'warning'
                    ? 'text-[#B45309]'
                    : 'text-[#65594C]'
            }`}
          >
            {feedback.message}
          </p>
        )}

        <button
          type="button"
          data-tutorial-target="open-shop"
          onClick={openShopForBusiness}
          className={`hidden md:flex h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold text-white transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C84B24] ${
            layoutValidation.valid
              ? 'bg-[#C84B24] hover:bg-[#A63A19]'
              : 'bg-[#9CA3AF] hover:bg-[#6B7280]'
          }`}
        >
          <DoorOpen className="h-4 w-4" aria-hidden="true" />
          <span>Mở Cửa Đón Khách (06:30)</span>
        </button>
      </div>

      {activeModal === 'expansion' && (
        <ExpansionModal onClose={() => setActiveModal(null)} />
      )}
      {activeModal === 'marketing' && (
        <MarketingModal onClose={() => setActiveModal(null)} />
      )}
      {activeModal === 'market' && (
        <MarketModal onClose={() => setActiveModal(null)} />
      )}
      {activeModal === 'staff' && (
        <StaffModal onClose={() => setActiveModal(null)} />
      )}
      {activeModal === 'chain' && (
        <ChainModal onClose={() => setActiveModal(null)} />
      )}
    </section>
  );
}
