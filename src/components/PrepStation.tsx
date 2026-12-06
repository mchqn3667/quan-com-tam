import { Check, CupSoda, Lock, RotateCcw, Send, Sparkles, Zap } from 'lucide-react';
import { BRANCHES } from '../data/branches';
import {
  DRINK_CATALOG,
  DRINK_IDS,
  DrinkId,
  EXTRA_ITEM_IDS,
  MAIN_ITEM_IDS,
  MENU_ITEMS,
  MenuItemId,
  calculateOrderPrice,
  calculateTotalPlateCost,
  formatVND,
} from '../data/menu';
import { useGameStore } from '../store/useGameStore';
import { PlatePreviewSvg } from './PlatePreviewSvg';

const ALL_PREP_ITEMS: MenuItemId[] = ['com', ...MAIN_ITEM_IDS, ...EXTRA_ITEM_IDS];

export function PrepStation() {
  const activeBranchId = useGameStore((s) => s.activeBranchId);
  const customers = useGameStore((s) => s.customers);
  const tables = useGameStore((s) => s.tables);
  const selectedCustomerId = useGameStore((s) => s.selectedCustomerId);
  const lockedOrderId = useGameStore((s) => s.lockedOrderId);
  const plateDraft = useGameStore((s) => s.plateDraft);
  const drinkDraft = useGameStore((s) => s.drinkDraft);
  const warmingTrayCount = useGameStore((s) => s.warmingTrayCount);
  const inventory = useGameStore((s) => s.inventory);
  const drinkInventory = useGameStore((s) => s.drinkInventory);
  const hasDoubleToppingCabinet = useGameStore((s) => s.hasDoubleToppingCabinet);
  const feedback = useGameStore((s) => s.feedback);

  const selectCustomer = useGameStore((s) => s.selectCustomer);
  const togglePlateItem = useGameStore((s) => s.togglePlateItem);
  const toggleDrinkItem = useGameStore((s) => s.toggleDrinkItem);
  const quickAssembleSelectedOrder = useGameStore(
    (s) => s.quickAssembleSelectedOrder,
  );
  const resetPlateDraft = useGameStore((s) => s.resetPlateDraft);
  const serveSelectedCustomer = useGameStore((s) => s.serveSelectedCustomer);

  const seatedCustomers = customers.filter(
    (c) => c.status === 'seated' && !c.inDelivery,
  );
  const selectedCustomer = seatedCustomers.find((c) => c.id === selectedCustomerId) ?? null;

  const getCustomerLocationLabel = (tableId: string, isTakeout: boolean) =>
    isTakeout ? 'Mang đi' : tables.find((t) => t.id === tableId)?.label ?? 'Bàn';

  const getInventoryCount = (itemId: MenuItemId): number => {
    if (itemId === 'suon') return warmingTrayCount;
    if (itemId === 'com') return inventory.com;
    if (itemId === 'bi') return inventory.bi;
    if (itemId === 'cha') return inventory.cha;
    if (itemId === 'opla') return inventory.opla;
    return inventory.canh_rau;
  };

  const activeBranch = BRANCHES[activeBranchId];
  const basePlatePrice = selectedCustomer
    ? Math.round(
        (calculateOrderPrice(selectedCustomer.orderItems) *
          activeBranch.priceMultiplier) /
          1000,
      ) * 1000
    : 0;
  const orderedDrinkPrice =
    selectedCustomer?.orderedDrink
      ? DRINK_CATALOG[selectedCustomer.orderedDrink].price
      : 0;
  const orderPrice = basePlatePrice + orderedDrinkPrice;
  const orderCost = selectedCustomer
    ? calculateTotalPlateCost(selectedCustomer.orderItems) +
      (selectedCustomer.orderedDrink
        ? DRINK_CATALOG[selectedCustomer.orderedDrink].wholesaleCost
        : 0)
    : 0;
  const totalDrinkStock = Object.values(drinkInventory).reduce((s, v) => s + v, 0);

  const renderDrinkButton = (drinkId: DrinkId) => {
    const def = DRINK_CATALOG[drinkId];
    const isSelected = drinkDraft === drinkId;
    const isWanted = selectedCustomer?.orderedDrink === drinkId;
    const stock = drinkInventory[drinkId] ?? 0;
    const isOut = stock <= 0 && !isSelected;

    return (
      <button
        key={drinkId}
        type="button"
        onClick={() => toggleDrinkItem(drinkId)}
        disabled={!selectedCustomer || isOut}
        className={`flex min-h-[44px] items-center justify-between gap-1 rounded-lg border px-2 py-1.5 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
          isSelected
            ? 'border-[#0284C7] bg-[#0284C7] text-white shadow-xs'
            : isWanted
              ? 'border-[#0EA5E9] bg-[#F0F9FF] text-[#0369A1] ring-1 ring-[#38BDF8]'
              : isOut
                ? 'border-[#E5B8B8] bg-[#FEF2F2] text-[#991B1B]'
                : 'border-[#D6CCB9] bg-white text-[#231C16] hover:bg-[#FAF7F2]'
        }`}
      >
        <div className="flex min-w-0 items-center gap-1">
          <span className="shrink-0 text-xs" aria-hidden="true">
            {def.badgeText}
          </span>
          <span className="truncate text-[11px] font-bold">{def.shortName}</span>
        </div>
        <span
          className={`font-mono-num text-[10px] font-bold whitespace-nowrap shrink-0 ${
            isSelected ? 'text-[#E0F2FE]' : isWanted ? 'text-[#0284C7]' : 'text-[#65594C]'
          }`}
        >
          {isOut ? 'Hết' : stock}
        </span>
      </button>
    );
  };

  const renderToggleButton = (itemId: MenuItemId) => {
    const def = MENU_ITEMS[itemId];
    const isSelected = plateDraft.includes(itemId);
    const isPorkOut = itemId === 'suon' && warmingTrayCount <= 0 && !isSelected;

    return (
      <button
        key={itemId}
        type="button"
        onClick={() => togglePlateItem(itemId)}
        disabled={!selectedCustomer}
        className={`flex min-h-[44px] items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F5E55] disabled:cursor-not-allowed disabled:opacity-45 ${
          isSelected
            ? 'border-[#1F5E55] bg-[#1F5E55] text-white'
            : isPorkOut
              ? 'border-[#E5B8B8] bg-[#FEF2F2] text-[#991B1B] hover:bg-[#FEE2E2]'
              : 'border-[#D6CCB9] bg-white text-[#231C16] hover:border-[#A89B8B] hover:bg-[#FAF7F2]'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/15"
            style={{ backgroundColor: def.swatch }}
            aria-hidden="true"
          />
          <span className="truncate text-xs font-semibold">{def.name}</span>
        </div>

        <span
          className={`font-mono-num text-[11px] font-semibold whitespace-nowrap shrink-0 ${
            isSelected ? 'text-[#D1FAE5]' : isPorkOut ? 'text-[#DC2626]' : 'text-[#65594C]'
          }`}
        >
          {itemId === 'suon'
            ? isPorkOut
              ? 'Hết sườn'
              : `Khay: ${warmingTrayCount}`
            : `Kho:${getInventoryCount(itemId)}`}
        </span>
      </button>
    );
  };

  return (
    <section
      data-tutorial-target="prep-station"
      aria-label="Trạm lắp ráp dĩa cơm"
      className="flex flex-1 flex-col justify-between overflow-y-auto bg-[#F6F2EA] px-3 py-2.5 text-[#231C16] lg:px-3.5 lg:py-2 xl:px-4 xl:py-3"
    >
      <div className="space-y-2.5 sm:space-y-3">
        {/* Header & Quick Seated Customer Switcher */}
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[#231C16]">Trạm lắp ráp dĩa cơm</h2>
          <span className="text-xs text-[#65594C] whitespace-nowrap">
            Khách đang đợi:{' '}
            <strong className="font-mono-num text-[#231C16]">{seatedCustomers.length}</strong>
          </span>
        </div>

        {/* Interactive customer tabs (click either Canvas or here) - Desktop / fallback */}
        {seatedCustomers.length > 0 ? (
          <div
            data-tutorial-target="order-ticker"
            className="hidden flex-wrap gap-1.5 md:flex"
            role="tablist"
            aria-label="Chọn khách đang ngồi"
          >
            {seatedCustomers.map((c) => {
              const active = c.id === selectedCustomerId;
              const isLocked = c.id === lockedOrderId;
              const tierLabel =
                c.patienceTier === 'green'
                  ? 'Thoải mái'
                  : c.patienceTier === 'yellow'
                    ? 'Đợi lâu'
                    : 'Sắp đi';
              const tierTone =
                c.patienceTier === 'green'
                  ? active
                    ? 'text-[#A7F3D0]'
                    : 'text-[#15803D]'
                  : c.patienceTier === 'yellow'
                    ? active
                      ? 'text-[#FDE68A]'
                      : 'text-[#B45309]'
                    : active
                      ? 'text-[#FECACA]'
                      : 'text-[#DC2626]';

              return (
                <button
                  key={c.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => selectCustomer(c.id)}
                  className={`flex min-h-[44px] items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C84B24] ${
                    isLocked
                      ? 'border-[#EA580C] bg-[#27211D] text-white ring-2 ring-[#FDBA74]'
                      : active
                        ? 'border-[#27211D] bg-[#27211D] text-white'
                        : 'border-[#D6CCB9] bg-white text-[#231C16] hover:bg-[#FAF7F2]'
                  }`}
                >
                  {isLocked && (
                    <span className="rounded bg-[#EA580C] px-1 py-0.5 text-[9px] font-extrabold text-white">
                      ĐANG LÀM
                    </span>
                  )}
                  <span>{getCustomerLocationLabel(c.tableId, c.isTakeout)}</span>
                  {c.orderedDrink && (
                    <span title={`Gọi kèm ${DRINK_CATALOG[c.orderedDrink].name}`}>
                      {DRINK_CATALOG[c.orderedDrink].badgeText}
                    </span>
                  )}
                  {c.group === 'reviewer' && (
                    <span className="rounded bg-[#DB2777] px-1 text-[9px] font-bold text-white">
                      ★
                    </span>
                  )}
                  <span aria-hidden="true" className="opacity-45">
                    ·
                  </span>
                  <span className={tierTone}>{tierLabel}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="rounded-lg border border-[#DDD4C4] bg-[#EFE9DC] px-3.5 py-4 text-xs text-[#65594C]">
            Chưa có khách ngồi bàn. Bấm đặt sườn lên bếp than để chuẩn bị sẵn cho giờ cao điểm!
          </div>
        )}

        {/* Selected Customer Order Ticket */}
        {selectedCustomer && (
          <div
            className={`rounded-lg border p-3 ${
              selectedCustomer.id === lockedOrderId
                ? 'border-[#EA580C] bg-[#FFF7ED]'
                : 'border-[#D6CCB9] bg-white'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-[#231C16]">
                  {selectedCustomer.id === lockedOrderId && (
                    <span className="inline-flex items-center gap-0.5 rounded bg-[#EA580C] px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                      <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                      ĐANG LÀM
                    </span>
                  )}
                  <span>
                    {getCustomerLocationLabel(
                      selectedCustomer.tableId,
                      selectedCustomer.isTakeout,
                    )}{' '}
                    · {selectedCustomer.persona.name}
                  </span>
                  <span className="font-normal text-[#65594C]">
                    ({selectedCustomer.persona.roleTag})
                  </span>
                  {selectedCustomer.isSpecialCombo && (
                    <span className="inline-flex items-center gap-0.5 rounded bg-[#D97706] px-1.5 py-0.5 text-[10px] font-bold text-white">
                      <Sparkles className="h-2.5 w-2.5" />
                      Suất Đặc Biệt ★
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-[#65594C]">
                  “{selectedCustomer.orderNote}”
                </p>
              </div>
              <div className="text-right whitespace-nowrap">
                <div className="font-mono-num text-sm font-bold text-[#1F5E55]">
                  {formatVND(orderPrice)}
                </div>
                <div className="font-mono-num text-[11px] text-[#7A6E61]">
                  Vốn ~{formatVND(orderCost)}
                </div>
              </div>
            </div>

            {/* Required items & cold drink inline checklist */}
            <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 border-t border-[#EAE3D5] pt-2 text-xs">
              {selectedCustomer.orderItems.map((id) => {
                const matched = plateDraft.includes(id);
                return (
                  <span
                    key={id}
                    className={`inline-flex items-center gap-1 font-semibold ${
                      matched ? 'text-[#1F7A5A]' : 'text-[#231C16]'
                    }`}
                  >
                    {matched && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                    <span>{MENU_ITEMS[id].shortName}</span>
                  </span>
                );
              })}
              {selectedCustomer.orderedDrink && (
                <span
                  className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-bold ${
                    drinkDraft === selectedCustomer.orderedDrink
                      ? 'bg-[#DCFCE7] text-[#15803D]'
                      : 'bg-[#E0F2FE] text-[#0369A1]'
                  }`}
                >
                  {drinkDraft === selectedCustomer.orderedDrink && (
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {DRINK_CATALOG[selectedCustomer.orderedDrink].badgeText}{' '}
                    {DRINK_CATALOG[selectedCustomer.orderedDrink].name}
                  </span>
                </span>
              )}
            </div>
          </div>
        )}

        {/* Mobile (< 768px) Unified 3-Column Ingredient Grid */}
        <div className="space-y-1.5 md:hidden">
          <div className="grid grid-cols-3 gap-1.5">
            {ALL_PREP_ITEMS.map((id) => renderToggleButton(id))}
            {hasDoubleToppingCabinet && (
              <button
                type="button"
                onClick={quickAssembleSelectedOrder}
                disabled={!selectedCustomer}
                className="flex min-h-[44px] items-center justify-center gap-1 rounded-lg border border-[#1F5E55] bg-[#ECFDF5] px-2 text-xs font-bold text-[#1F5E55] disabled:opacity-45"
              >
                <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Lắp nhanh</span>
              </button>
            )}
          </div>
        </div>

        {/* Desktop (>= 768px) Quick Plate Assembly Controls */}
        <div className="hidden space-y-2.5 md:block">
          {/* Base + Main Dishes */}
          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-[#65594C]">
              <span>Nền & Món mặn</span>
              <span className="font-normal">Bấm để thêm/bỏ</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {renderToggleButton('com')}
              {MAIN_ITEM_IDS.map((id) => renderToggleButton(id))}
            </div>
          </div>

          {/* Toppings & Soup */}
          <div>
            <div className="mb-1.5 text-xs font-semibold text-[#65594C]">
              Tùy chọn & Món kèm
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {EXTRA_ITEM_IDS.map((id) => renderToggleButton(id))}
            </div>
          </div>
        </div>

        {/* DrinkStation (6 Vietnamese Beverages) - Shared across Mobile & Desktop */}
        <div>
          <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-[#0369A1]">
            <span className="inline-flex items-center gap-1">
              <CupSoda className="h-3.5 w-3.5" aria-hidden="true" />
              Nước giải khát tủ lạnh
            </span>
            <span className="font-mono-num text-[11px] text-[#65594C]">
              Còn {totalDrinkStock} · +20% tip combo
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {DRINK_IDS.map((id) => renderDrinkButton(id))}
          </div>
        </div>
      </div>

      {/* Bottom Live Plate Preview & Serve CTA */}
      <div className="sticky bottom-0 z-10 -mx-3 mt-2 space-y-2 border-t border-[#D6CCB9] bg-[#F6F2EA] px-3 py-2 md:static md:mx-0 md:mt-3 md:space-y-2.5 md:bg-transparent md:px-0 md:py-0 md:pt-3">
        {/* Mobile Pinned 70% GIAO DĨA / 30% BỎ DĨA */}
        <div className="flex items-center gap-2 md:hidden">
          <div className="shrink-0 scale-90">
            <PlatePreviewSvg items={plateDraft} />
          </div>
          <div className="flex flex-1 gap-1.5">
            <button
              type="button"
              data-tutorial-target="serve-button"
              onClick={serveSelectedCustomer}
              disabled={!selectedCustomer}
              className="flex min-h-[48px] flex-[7] items-center justify-center gap-1.5 rounded-xl bg-[#C84B24] px-3 text-sm font-extrabold text-white shadow-sm transition-colors active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-[#C7BEB0] disabled:text-[#65594C] whitespace-nowrap"
            >
              <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>GIAO DĨA</span>
            </button>
            <button
              type="button"
              onClick={resetPlateDraft}
              disabled={!selectedCustomer}
              className="flex min-h-[48px] flex-[3] items-center justify-center gap-1 rounded-xl border border-[#D6CCB9] bg-white px-2 text-xs font-bold text-[#4A4036] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>BỎ DĨA</span>
            </button>
          </div>
        </div>

        {/* Desktop Plate Preview & Serve CTA */}
        <div className="hidden items-center gap-3 md:flex">
          <PlatePreviewSvg items={plateDraft} />
          <div className="flex flex-1 flex-col gap-2">
            <button
              type="button"
              data-tutorial-target="serve-button"
              onClick={serveSelectedCustomer}
              disabled={!selectedCustomer}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#C84B24] px-4 text-sm font-bold text-white transition-colors hover:bg-[#A63A19] disabled:cursor-not-allowed disabled:bg-[#C7BEB0] disabled:text-[#65594C] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C84B24]"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>Giao món (Enter)</span>
            </button>

            <div className="flex gap-1.5">
              {hasDoubleToppingCabinet && (
                <button
                  type="button"
                  onClick={quickAssembleSelectedOrder}
                  disabled={!selectedCustomer}
                  className="flex min-h-[44px] flex-1 items-center justify-center gap-1 rounded-lg border border-[#1F5E55] bg-[#ECFDF5] px-2 text-xs font-bold text-[#1F5E55] transition-colors hover:bg-[#D1FAE5] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
                  title="Tủ kính Topping Đôi (+30% tốc độ lắp dĩa)"
                >
                  <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Lắp nhanh</span>
                </button>
              )}
              <button
                type="button"
                onClick={resetPlateDraft}
                disabled={!selectedCustomer}
                className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#D6CCB9] bg-white px-3 text-xs font-semibold text-[#4A4036] transition-colors hover:bg-[#EAE3D5] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F5E55]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Làm lại dĩa</span>
              </button>
            </div>
          </div>
        </div>

        {/* Inline contextual feedback line */}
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
      </div>
    </section>
  );
}
