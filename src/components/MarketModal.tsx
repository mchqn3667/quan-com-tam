import { ArrowDown, ArrowUp, CupSoda, PackagePlus, ShoppingBasket, Sparkles, X } from 'lucide-react';
import { DRINK_LIST, MARKET_INGREDIENTS, formatVND } from '../data/menu';
import { getDrinkFridgeCapacity, useGameStore } from '../store/useGameStore';
import { BottomSheetModal } from './BottomSheetModal';

interface MarketModalProps {
  onClose: () => void;
}

export function MarketModal({ onClose }: MarketModalProps) {
  const cash = useGameStore((s) => s.cash);
  const inventory = useGameStore((s) => s.inventory);
  const drinkInventory = useGameStore((s) => s.drinkInventory);
  const furniture = useGameStore((s) => s.furniture);
  const marketPrices = useGameStore((s) => s.marketPrices);
  const dailyEvent = useGameStore((s) => s.dailyEvent);
  const tables = useGameStore((s) => s.tables);
  const expansionLevel = useGameStore((s) => s.expansionLevel);

  const buyIngredient = useGameStore((s) => s.buyIngredient);
  const quickRestockRecommended = useGameStore((s) => s.quickRestockRecommended);
  const buyDrink = useGameStore((s) => s.buyDrink);
  const quickRestockDrinks = useGameStore((s) => s.quickRestockDrinks);

  const drinkCapacity = getDrinkFridgeCapacity(furniture);
  const totalDrinks = Object.values(drinkInventory).reduce((s, v) => s + v, 0);

  const recommendedTarget = Math.min(
    60,
    14 + tables.length * 4 + (expansionLevel - 1) * 6,
  );

  return (
    <BottomSheetModal
      ariaLabelledBy="market-modal-title"
      header={
        <div className="flex items-center justify-between gap-3 border-b border-[#D6CCB9] bg-[#231D18] px-4 py-3 text-[#F6F1E7] sm:px-6 sm:py-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <ShoppingBasket className="h-5 w-5 shrink-0 text-[#FCD34D]" aria-hidden="true" />
            <div className="min-w-0">
              <h2 id="market-modal-title" className="font-display text-lg font-bold sm:text-xl">
                Chợ Sáng & Quản lý Tồn kho
              </h2>
              <p className="text-xs text-[#C7BAA5]">
                Giá biến động ±15% mỗi sáng · Hàng tươi cuối ngày hao hụt 50% (Gạo tấm giữ 100%)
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
              aria-label="Đóng cửa sổ Chợ sáng"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      }
      bodyClassName="flex-1 space-y-4 overflow-y-auto overflow-x-hidden p-4 sm:p-6"
      footer={
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={quickRestockRecommended}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#1F5E55] px-4 text-xs font-bold text-white transition-colors hover:bg-[#164740]"
          >
            <Sparkles className="h-4 w-4 shrink-0" />
            <span>Nhập nhanh theo sức chứa</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#C7BEB0] bg-white px-5 text-xs font-bold text-[#231C16] hover:bg-[#FAF7F2]"
          >
            Xong
          </button>
        </div>
      }
    >
      {/* Quick Restock Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D6CCB9] bg-[#EFE9DC] px-4 py-3">
        <div>
          <div className="text-xs font-bold text-[#231C16]">
            Tin chợ hôm nay: {dailyEvent.title}
          </div>
          <p className="text-xs text-[#574C40]">
            Mức tồn kho khuyến nghị cho {tables.length} bàn hiện tại:{' '}
            <strong className="font-mono-num text-[#1F5E55]">
              ~{recommendedTarget} phần/món
            </strong>
          </p>
        </div>
      </div>

          {/* 6 Ingredients Grid */}
          <div className="grid gap-3 md:grid-cols-2">
            {MARKET_INGREDIENTS.map((ing) => {
              const entry = marketPrices[ing.id];
              const stock = inventory[ing.id];
              const isCheaper = entry.deltaPercent < 0;
              const isPricier = entry.deltaPercent > 0;
              const isLow = stock < 8;

              return (
                <div
                  key={ing.id}
                  className={`flex flex-col justify-between rounded-xl border p-4 ${
                    isLow
                      ? 'border-[#FCA5A5] bg-[#FFFDFB]'
                      : 'border-[#D6CCB9] bg-white'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-[#231C16]">
                            {ing.name}
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                              ing.perishable
                                ? 'bg-[#FEF3C7] text-[#92400E]'
                                : 'bg-[#D1FAE5] text-[#065F46]'
                            }`}
                          >
                            {ing.perishable ? 'Hao hụt 50%' : 'Giữ 100%'}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#65594C]">{ing.description}</p>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="font-mono-num text-sm font-bold text-[#231C16]">
                          {formatVND(entry.price)}
                          <span className="text-[11px] font-normal text-[#65594C]">
                            /{ing.unit}
                          </span>
                        </div>
                        <div
                          className={`inline-flex items-center gap-0.5 font-mono-num text-xs font-bold ${
                            isCheaper
                              ? 'text-[#15803D]'
                              : isPricier
                                ? 'text-[#DC2626]'
                                : 'text-[#65594C]'
                          }`}
                        >
                          {isCheaper && <ArrowDown className="h-3 w-3" />}
                          {isPricier && <ArrowUp className="h-3 w-3" />}
                          <span>
                            {entry.deltaPercent > 0
                              ? `+${entry.deltaPercent}%`
                              : `${entry.deltaPercent}%`}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#EAE3D5] pt-2.5">
                    <div className="text-xs">
                      Trong kho:{' '}
                      <strong
                        className={`font-mono-num text-sm ${
                          isLow ? 'text-[#DC2626]' : 'text-[#1F5E55]'
                        }`}
                      >
                        {stock}
                      </strong>{' '}
                      {ing.unit}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => buyIngredient(ing.id, 5)}
                        disabled={cash < entry.price * 5}
                        className="min-h-[44px] rounded-lg border border-[#D6CCB9] bg-[#FAF7F2] px-2.5 font-mono-num text-xs font-bold text-[#231C16] hover:bg-[#EAE3D5] disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        +5 ({formatVND(entry.price * 5)})
                      </button>
                      <button
                        type="button"
                        onClick={() => buyIngredient(ing.id, 20)}
                        disabled={cash < entry.price * 20}
                        className="min-h-[44px] rounded-lg bg-[#C84B24] px-2.5 font-mono-num text-xs font-bold text-white hover:bg-[#A63A19] disabled:cursor-not-allowed disabled:bg-[#D6CCB9] disabled:text-[#65594C]"
                      >
                        +20 ({formatVND(entry.price * 20)})
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Cold Beverages Wholesale Section (100% preserved overnight!) */}
          <div className="mt-5 border-t border-[#E6DEC8] pt-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#BAE6FD] bg-[#F0F9FF] px-3.5 py-2.5">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#0369A1]">
                  <CupSoda className="h-4 w-4" aria-hidden="true" />
                  <span>
                    Nhập Nước Ngọt Tủ Lạnh ({totalDrinks}/{drinkCapacity} chai/ly)
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-[#0C4A6E]">
                  Giữ 100% qua đêm không hư hao · Giao đúng nước khách gọi thưởng{' '}
                  <strong className="text-[#15803D]">+20% Tip Combo</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={quickRestockDrinks}
                disabled={totalDrinks >= drinkCapacity}
                className="flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#0284C7] px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#0369A1] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <PackagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Nhập nhanh Nước ngọt</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {DRINK_LIST.map((drink) => {
                const stock = drinkInventory[drink.id] ?? 0;
                const remainSpace = Math.max(0, drinkCapacity - totalDrinks);

                return (
                  <div
                    key={drink.id}
                    className="flex flex-col justify-between rounded-xl border border-[#BAE6FD] bg-white p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5 text-sm font-bold text-[#231C16]">
                          <span aria-hidden="true">{drink.badgeText}</span>
                          <span>{drink.name}</span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#65594C]">
                          Vốn{' '}
                          <strong className="font-mono-num">
                            {formatVND(drink.wholesaleCost)}
                          </strong>{' '}
                          · Bán{' '}
                          <strong className="font-mono-num text-[#15803D]">
                            {formatVND(drink.price)}
                          </strong>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-mono-num text-xs font-bold text-[#0284C7]">
                          Còn: {stock}
                        </div>
                        <div className="text-[10px] text-[#7A6E61]">Giữ 100%</div>
                      </div>
                    </div>

                    <div className="mt-2.5 flex items-center justify-end gap-1.5 border-t border-[#EAE3D5] pt-2">
                      <button
                        type="button"
                        onClick={() => buyDrink(drink.id, 5)}
                        disabled={cash < drink.wholesaleCost * 5 || remainSpace <= 0}
                        className="min-h-[44px] rounded-lg border border-[#D6CCB9] bg-[#FAF7F2] px-2.5 font-mono-num text-xs font-bold text-[#231C16] hover:bg-[#EAE3D5] disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        +5 ({formatVND(drink.wholesaleCost * 5)})
                      </button>
                      <button
                        type="button"
                        onClick={() => buyDrink(drink.id, 12)}
                        disabled={cash < drink.wholesaleCost * 12 || remainSpace <= 0}
                        className="min-h-[44px] rounded-lg bg-[#0284C7] px-2.5 font-mono-num text-xs font-bold text-white hover:bg-[#0369A1] disabled:cursor-not-allowed disabled:bg-[#D6CCB9] disabled:text-[#65594C]"
                      >
                        +12 ({formatVND(drink.wholesaleCost * 12)})
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
    </BottomSheetModal>
  );
}
