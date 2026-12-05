import { useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  DoorOpen,
  Grid3X3,
  Move,
  RotateCw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  FURNITURE_CATALOG,
  FURNITURE_CATEGORIES,
  FURNITURE_LIST,
  FurnitureCategory,
  SHOP_SIZE_TIERS,
  getRefundAmount,
  getRotatedDimensions,
} from '../data/furniture';
import { formatVND } from '../data/menu';
import { useGameStore } from '../store/useGameStore';

export function BuildToolbar() {
  const [activeCategory, setActiveCategory] =
    useState<FurnitureCategory>('kitchen_seating');

  const day = useGameStore((s) => s.day);
  const cash = useGameStore((s) => s.cash);
  const shopTier = useGameStore((s) => s.shopTier);
  const gridWidth = useGameStore((s) => s.gridWidth);
  const gridHeight = useGameStore((s) => s.gridHeight);
  const buildMode = useGameStore((s) => s.buildMode);
  const buildRotation = useGameStore((s) => s.buildRotation);
  const placingFurnitureId = useGameStore((s) => s.placingFurnitureId);
  const selectedFurnitureId = useGameStore((s) => s.selectedFurnitureId);
  const movingFurnitureId = useGameStore((s) => s.movingFurnitureId);
  const furniture = useGameStore((s) => s.furniture);
  const tables = useGameStore((s) => s.tables);
  const grills = useGameStore((s) => s.grills);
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
  const sellPlacedFurniture = useGameStore((s) => s.sellPlacedFurniture);
  const upgradeShopSize = useGameStore((s) => s.upgradeShopSize);
  const openShopForBusiness = useGameStore((s) => s.openShopForBusiness);

  const nextTier = SHOP_SIZE_TIERS[shopTier + 1] ?? null;
  const currentTierInfo = SHOP_SIZE_TIERS[shopTier];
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
    selectedItem && !selectedItem.locked && selectedItem.type !== 'door',
  );

  return (
    <section
      aria-label="Bảng chuẩn bị buổi sáng và xây dựng quán"
      className="flex h-full flex-col overflow-hidden bg-[#F6F2EA] text-[#231C16]"
    >
      {/* Top Morning Prep Header & Build Mode Toggle */}
      <div className="border-b border-[#D6CCB9] bg-[#EFE9DC] px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#B45309]">
              Chuẩn bị buổi sáng · 05:30 · Ngày {day}
            </p>
            <h2 className="font-display text-base font-bold text-[#231C16]">
              Bố trí & Nâng cấp quán
            </h2>
          </div>

          <button
            type="button"
            onClick={toggleBuildMode}
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-bold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F5E55] ${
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

        {/* Shop Capacity & Ambiance Buff Summary */}
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#574C40]">
          <span>
            Bàn: <strong className="font-mono-num text-[#231C16]">{tables.length}</strong>
          </span>
          <span aria-hidden="true" className="opacity-40">
            ·
          </span>
          <span>
            Vỉ nướng:{' '}
            <strong className="font-mono-num text-[#231C16]">{grills.length}</strong>
          </span>
          <span aria-hidden="true" className="opacity-40">
            ·
          </span>
          <span className="inline-flex items-center gap-1">
            <Sparkles className="h-3.5 w-3.5 text-[#D4841A]" aria-hidden="true" />
            <span>
              Thẩm mỹ:{' '}
              <strong className="font-mono-num text-[#B45309]">
                {shopEffects.ambiancePoints}đ
              </strong>
            </span>
          </span>
        </div>

        {(shopEffects.totalPatienceBonus > 0 ||
          shopEffects.ambianceTipBonus > 0 ||
          shopEffects.altarTipRateBonus > 0 ||
          shopEffects.ambianceFullToppingBonus > 0) && (
          <p className="mt-1 text-[11px] font-medium text-[#1F5E55]">
            Hiệu ứng hiện tại: +{Math.round(shopEffects.totalPatienceBonus * 100)}% kiên nhẫn
            {shopEffects.ambianceTipBonus > 0 &&
              ` · +${Math.round(shopEffects.ambianceTipBonus * 100)}% tiền tip`}
            {shopEffects.altarTipRateBonus > 0 &&
              ` · +${Math.round(shopEffects.altarTipRateBonus * 100)}% tỉ lệ tip`}
            {shopEffects.ambianceFullToppingBonus > 0 &&
              ` · +${Math.round(shopEffects.ambianceFullToppingBonus * 100)}% Suất Đặc Biệt`}
          </p>
        )}
      </div>

      {/* Scrollable Body: Shop Expansion + Selected Controls + Catalog */}
      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
        {/* Shop Area Expansion (12x9 -> 16x11 -> 20x13) */}
        <div className="rounded-xl border border-[#D6CCB9] bg-white p-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-[#231C16]">
                {currentTierInfo.name}
              </div>
              <p className="text-[11px] text-[#65594C]">
                {nextTier
                  ? `Mở rộng tiếp: ${nextTier.name}`
                  : 'Đã đạt diện tích tối đa (20×13)'}
              </p>
            </div>

            {nextTier ? (
              <button
                type="button"
                onClick={upgradeShopSize}
                disabled={cash < nextTier.cost}
                className="inline-flex h-9 items-center gap-1 rounded-lg bg-[#D4841A] px-3 font-mono-num text-xs font-bold text-white transition-colors hover:bg-[#B86E10] disabled:cursor-not-allowed disabled:bg-[#DDD4C4] disabled:text-[#65594C] whitespace-nowrap shrink-0"
              >
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Mở rộng · {formatVND(nextTier.cost)}</span>
              </button>
            ) : (
              <span className="rounded-md bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-bold text-[#1F7A5A] whitespace-nowrap">
                Cấp tối đa
              </span>
            )}
          </div>
        </div>

        {/* Active Placing / Moving / Selected Item Inspector */}
        {buildMode && (placingDef || movingItem || selectedItem) && (
          <div className="rounded-xl border border-[#D4841A]/60 bg-[#FFFBEB] p-3">
            {placingDef ? (
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-[#92400E]">
                      Đang đặt: {placingDef.name} ({formatVND(placingDef.cost)})
                    </div>
                    <p className="text-[11px] text-[#78350F]">
                      Click ô xanh trên sàn{placingDef.wallAllowed ? ' hoặc tường' : ''} để
                      đặt · Góc xoay: {buildRotation}°
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={cancelBuildAction}
                    className="rounded-md p-1 text-[#78350F] hover:bg-[#FDE68A]"
                    title="Hủy đặt (Esc)"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={rotateBuild}
                    className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#D4841A] bg-white px-2.5 text-xs font-bold text-[#92400E] hover:bg-[#FEF3C7]"
                  >
                    <RotateCw className="h-3.5 w-3.5" />
                    <span>Xoay (Phím R)</span>
                  </button>
                  <button
                    type="button"
                    onClick={cancelBuildAction}
                    className="inline-flex h-8 items-center justify-center rounded-lg border border-[#D6CCB9] bg-white px-3 text-xs font-semibold text-[#574C40] hover:bg-[#EAE3D5]"
                  >
                    Xong (Esc)
                  </button>
                </div>
              </div>
            ) : movingItem ? (
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-[#1F5E55]">
                      Đang dời: {movingItem.label}
                    </div>
                    <p className="text-[11px] text-[#574C40]">
                      Click ô xanh để đặt lại · Góc xoay: {buildRotation}°
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={cancelBuildAction}
                    className="rounded-md p-1 text-[#574C40] hover:bg-[#EAE3D5]"
                    title="Hủy di chuyển (Esc)"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={rotateBuild}
                  className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-[#1F5E55] bg-white px-2.5 text-xs font-bold text-[#1F5E55] hover:bg-[#ECFDF5]"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                  <span>Xoay (Phím R)</span>
                </button>
              </div>
            ) : (
              selectedItem && (
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-[#231C16]">
                        Đang chọn: {selectedItem.label}
                      </div>
                      <p className="text-[11px] text-[#65594C]">
                        Vị trí ({selectedItem.x}, {selectedItem.y}) · Góc{' '}
                        {selectedItem.rotation}°
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={cancelBuildAction}
                      className="rounded-md p-1 text-[#65594C] hover:bg-[#FDE68A]"
                      title="Bỏ chọn"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  {selectedItem.locked || selectedItem.type === 'door' ? (
                    <p className="text-[11px] font-medium text-[#78350F]">
                      Cửa chính cố định ở mặt tiền, không thể di chuyển hay bán.
                    </p>
                  ) : (
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        onClick={() => startMovingSelectedFurniture(selectedItem.id)}
                        className="inline-flex h-8 items-center justify-center gap-1 rounded-lg bg-[#1F5E55] px-2 text-xs font-bold text-white hover:bg-[#164740]"
                      >
                        <Move className="h-3.5 w-3.5" />
                        <span>Dời</span>
                      </button>
                      <button
                        type="button"
                        onClick={rotateBuild}
                        className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-[#D6CCB9] bg-white px-2 text-xs font-bold text-[#231C16] hover:bg-[#FAF7F2]"
                      >
                        <RotateCw className="h-3.5 w-3.5" />
                        <span>Xoay (R)</span>
                      </button>
                      <button
                        type="button"
                        disabled={!isSelectedSellable}
                        onClick={() => sellPlacedFurniture(selectedItem.id)}
                        className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-2 text-xs font-bold text-[#B91C1C] hover:bg-[#FEE2E2]"
                        title={`Bán lại hoàn 70% (${formatVND(selectedRefund)})`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Bán 70%</span>
                      </button>
                    </div>
                  )}
                </div>
              )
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
                  className={`rounded-lg px-2 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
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
              const affordable = cash >= item.cost;
              const dims = getRotatedDimensions(item.id, 0);

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setPlacingFurniture(item.id)}
                  className={`flex w-full items-start justify-between gap-3 rounded-xl border p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F5E55] ${
                    isSelectedForPlace
                      ? 'border-[#1F5E55] bg-[#ECFDF5] ring-1 ring-[#1F5E55]'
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
                    <span
                      className={`font-mono-num text-xs font-bold whitespace-nowrap ${
                        affordable ? 'text-[#C84B24]' : 'text-[#DC2626]'
                      }`}
                    >
                      {formatVND(item.cost)}
                    </span>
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
            <span>Lối đi thông thoáng tới tất cả bàn ăn & khu bếp ({gridWidth}×{gridHeight}).</span>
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
          onClick={openShopForBusiness}
          className={`flex h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold text-white transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C84B24] ${
            layoutValidation.valid
              ? 'bg-[#C84B24] hover:bg-[#A63A19]'
              : 'bg-[#9CA3AF] hover:bg-[#6B7280]'
          }`}
        >
          <DoorOpen className="h-4 w-4" aria-hidden="true" />
          <span>Mở Cửa Đón Khách (06:30)</span>
        </button>
      </div>
    </section>
  );
}
