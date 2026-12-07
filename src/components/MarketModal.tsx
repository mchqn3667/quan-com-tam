import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CupSoda,
  HelpCircle,
  PackagePlus,
  ShoppingBasket,
  Sparkles,
  X,
} from 'lucide-react';
import { DRINK_LIST, MARKET_INGREDIENTS, formatVND } from '../data/menu';
import { getDrinkFridgeCapacity, useGameStore } from '../store/useGameStore';
import { BottomSheetModal } from './BottomSheetModal';

interface MarketModalProps {
  onClose: () => void;
}

export function MarketModal({ onClose }: MarketModalProps) {
  const [showHelp, setShowHelp] = useState(false);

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
        <div className="flex items-center justify-between gap-2 border-b border-[#D6CCB9] bg-[#231D18] px-4 py-3 text-[#F6F1E7] sm:px-5">
          <div className="flex items-center gap-2 min-w-0">
            <ShoppingBasket className="h-5 w-5 shrink-0 text-[#FCD34D]" aria-hidden="true" />
            <h2 id="market-modal-title" className="truncate font-display text-base font-bold sm:text-lg">
              Chợ Sáng
            </h2>
            <button
              type="button"
              onClick={() => setShowHelp((v) => !v)}
              aria-label="Quy tắc bảo quản"
              className="flex h-7 w-7 items-center justify-center rounded-full border border-[#4A3F35] bg-[#2F2721] text-[#FCD34D]"
            >
              <HelpCircle className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span className="font-mono-num text-xs font-bold text-[#6EE7B7] sm:text-sm">
              {formatVND(cash)}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#D6CBB8] hover:bg-[#352E28] hover:text-white"
              aria-label="Đóng Chợ sáng"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      }
      bodyClassName="flex-1 space-y-3.5 overflow-y-auto overflow-x-hidden p-3.5 sm:p-5"
      footer={
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={quickRestockRecommended}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#1F5E55] px-4 text-xs font-bold text-white hover:bg-[#164740]"
          >
            <Sparkles className="h-4 w-4 shrink-0" />
            <span>Nhập đủ (~{recommendedTarget}/món)</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#C7BEB0] bg-white px-5 text-xs font-bold text-[#231C16]"
          >
            Xong
          </button>
        </div>
      }
    >
      {showHelp && (
        <div className="rounded-xl border border-[#D6CCB9] bg-[#FFFBEB] px-3 py-2 text-xs text-[#78350F]">
          {dailyEvent.title} · Giá chợ biến động ±15%/ngày. Gạo & Nước ngọt giữ 100% qua đêm; thực phẩm tươi hao hụt 50% cuối ngày.
        </div>
      )}

      {/* 6 Ingredients Grid */}
      <div className="grid gap-2.5 md:grid-cols-2">
        {MARKET_INGREDIENTS.map((ing) => {
          const entry = marketPrices[ing.id];
          const stock = inventory[ing.id];
          const isCheaper = entry.deltaPercent < 0;
          const isPricier = entry.deltaPercent > 0;
          const isLow = stock < 8;

          return (
            <div
              key={ing.id}
              className={`flex flex-col justify-between rounded-xl border p-3 ${
                isLow ? 'border-[#FCA5A5] bg-[#FFFDFB]' : 'border-[#D6CCB9] bg-white'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="truncate text-xs font-bold text-[#231C16] sm:text-sm">
                    {ing.name}
                  </span>
                  <span
                    className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                      ing.perishable
                        ? 'bg-[#FEF3C7] text-[#92400E]'
                        : 'bg-[#D1FAE5] text-[#065F46]'
                    }`}
                  >
                    {ing.perishable ? '-50%' : '100%'}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="font-mono-num text-xs font-bold text-[#231C16]">
                    {formatVND(entry.price)}
                  </span>
                  <span
                    className={`inline-flex items-center font-mono-num text-[11px] font-bold ${
                      isCheaper
                        ? 'text-[#15803D]'
                        : isPricier
                          ? 'text-[#DC2626]'
                          : 'text-[#65594C]'
                    }`}
                  >
                    {isCheaper && <ArrowDown className="h-3 w-3" />}
                    {isPricier && <ArrowUp className="h-3 w-3" />}
                    {entry.deltaPercent > 0 ? `+${entry.deltaPercent}%` : `${entry.deltaPercent}%`}
                  </span>
                </div>
              </div>

              <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#EAE3D5] pt-2">
                <span className="text-xs text-[#65594C]">
                  Kho:{' '}
                  <strong
                    className={`font-mono-num text-sm ${
                      isLow ? 'text-[#DC2626]' : 'text-[#1F5E55]'
                    }`}
                  >
                    {stock}
                  </strong>
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => buyIngredient(ing.id, 5)}
                    disabled={cash < entry.price * 5}
                    className="min-h-[38px] rounded-lg border border-[#D6CCB9] bg-[#FAF7F2] px-2.5 font-mono-num text-xs font-bold text-[#231C16] hover:bg-[#EAE3D5] disabled:opacity-45"
                  >
                    +5 ({Math.round((entry.price * 5) / 1000)}k)
                  </button>
                  <button
                    type="button"
                    onClick={() => buyIngredient(ing.id, 20)}
                    disabled={cash < entry.price * 20}
                    className="min-h-[38px] rounded-lg bg-[#C84B24] px-2.5 font-mono-num text-xs font-bold text-white hover:bg-[#A63A19] disabled:bg-[#D6CCB9] disabled:text-[#65594C]"
                  >
                    +20 ({Math.round((entry.price * 20) / 1000)}k)
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Cold Beverages */}
      <div className="border-t border-[#E6DEC8] pt-3.5">
        <div className="mb-2.5 flex items-center justify-between gap-2 rounded-xl border border-[#BAE6FD] bg-[#F0F9FF] px-3 py-2">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#0369A1]">
            <CupSoda className="h-4 w-4" aria-hidden="true" />
            <span>
              Tủ Nước ({totalDrinks}/{drinkCapacity})
            </span>
          </div>
          <button
            type="button"
            onClick={quickRestockDrinks}
            disabled={totalDrinks >= drinkCapacity}
            className="flex min-h-[36px] items-center gap-1 rounded-lg bg-[#0284C7] px-2.5 text-xs font-bold text-white hover:bg-[#0369A1] disabled:opacity-45"
          >
            <PackagePlus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Nhập đầy</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {DRINK_LIST.map((drink) => {
            const stock = drinkInventory[drink.id] ?? 0;
            const remainSpace = Math.max(0, drinkCapacity - totalDrinks);

            return (
              <div
                key={drink.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-[#BAE6FD] bg-white p-2.5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1 text-xs font-bold text-[#231C16]">
                    <span>{drink.badgeText}</span>
                    <span className="truncate">{drink.shortName}</span>
                    <span className="font-mono-num text-[#0284C7]">({stock})</span>
                  </div>
                  <div className="font-mono-num text-[11px] text-[#65594C]">
                    Vốn {Math.round(drink.wholesaleCost / 1000)}k · Bán{' '}
                    <strong className="text-[#15803D]">{Math.round(drink.price / 1000)}k</strong>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => buyDrink(drink.id, 5)}
                    disabled={cash < drink.wholesaleCost * 5 || remainSpace <= 0}
                    className="min-h-[38px] rounded-lg border border-[#D6CCB9] bg-[#FAF7F2] px-2 font-mono-num text-xs font-bold text-[#231C16] disabled:opacity-45"
                  >
                    +5
                  </button>
                  <button
                    type="button"
                    onClick={() => buyDrink(drink.id, 12)}
                    disabled={cash < drink.wholesaleCost * 12 || remainSpace <= 0}
                    className="min-h-[38px] rounded-lg bg-[#0284C7] px-2 font-mono-num text-xs font-bold text-white disabled:bg-[#D6CCB9] disabled:text-[#65594C]"
                  >
                    +12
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
