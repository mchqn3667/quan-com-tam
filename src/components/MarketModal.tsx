import { ArrowDown, ArrowUp, ShoppingBasket, Sparkles, X } from 'lucide-react';
import { MARKET_INGREDIENTS, formatVND } from '../data/menu';
import { useGameStore } from '../store/useGameStore';

interface MarketModalProps {
  onClose: () => void;
}

export function MarketModal({ onClose }: MarketModalProps) {
  const cash = useGameStore((s) => s.cash);
  const inventory = useGameStore((s) => s.inventory);
  const marketPrices = useGameStore((s) => s.marketPrices);
  const dailyEvent = useGameStore((s) => s.dailyEvent);
  const tables = useGameStore((s) => s.tables);
  const expansionLevel = useGameStore((s) => s.expansionLevel);

  const buyIngredient = useGameStore((s) => s.buyIngredient);
  const quickRestockRecommended = useGameStore((s) => s.quickRestockRecommended);

  const recommendedTarget = Math.min(
    60,
    14 + tables.length * 4 + (expansionLevel - 1) * 6,
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#171310]/82 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="market-modal-title"
    >
      <div className="flex max-h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#4A3F35] bg-[#F6F2EA] text-[#231C16] shadow-2xl">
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

        <div className="space-y-4 overflow-y-auto overflow-x-hidden p-4 sm:p-6">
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

            <button
              type="button"
              onClick={quickRestockRecommended}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#1F5E55] px-4 text-xs font-bold text-white transition-colors hover:bg-[#164740] whitespace-nowrap"
            >
              <Sparkles className="h-4 w-4" />
              <span>Nhập nhanh theo sức chứa quán</span>
            </button>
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
                        className="h-8 rounded-lg border border-[#D6CCB9] bg-[#FAF7F2] px-2.5 font-mono-num text-xs font-bold text-[#231C16] hover:bg-[#EAE3D5] disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        +5 ({formatVND(entry.price * 5)})
                      </button>
                      <button
                        type="button"
                        onClick={() => buyIngredient(ing.id, 20)}
                        disabled={cash < entry.price * 20}
                        className="h-8 rounded-lg bg-[#C84B24] px-2.5 font-mono-num text-xs font-bold text-white hover:bg-[#A63A19] disabled:cursor-not-allowed disabled:bg-[#D6CCB9] disabled:text-[#65594C]"
                      >
                        +20 ({formatVND(entry.price * 20)})
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
