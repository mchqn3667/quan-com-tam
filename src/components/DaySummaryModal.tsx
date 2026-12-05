import { useState } from 'react';
import { ArrowRight, Check, Lock, MapPin, Sparkles, Star } from 'lucide-react';
import { BRANCHES } from '../data/branches';
import { SHOP_UPGRADES, formatVND } from '../data/menu';
import { useGameStore } from '../store/useGameStore';
import { ChainModal } from './ChainModal';

export function DaySummaryModal() {
  const [chainOpen, setChainOpen] = useState(false);
  const day = useGameStore((s) => s.day);
  const cash = useGameStore((s) => s.cash);
  const reputation = useGameStore((s) => s.reputation);
  const activeBranchId = useGameStore((s) => s.activeBranchId);
  const dayStats = useGameStore((s) => s.dayStats);
  const upgrades = useGameStore((s) => s.upgrades);
  const buyUpgrade = useGameStore((s) => s.buyUpgrade);
  const startNextDay = useGameStore((s) => s.startNextDay);

  const activeBranch = BRANCHES[activeBranchId];
  const netProfit =
    dayStats.revenue +
    dayStats.tips -
    dayStats.ingredientCost -
    dayStats.rentCost -
    dayStats.staffSalaryCost;
  const backgroundNetProfit = dayStats.branchReports.reduce(
    (sum, r) => sum + r.netProfit,
    0,
  );
  const chainNetProfit = netProfit + backgroundNetProfit;
  const repDelta = Number((reputation - dayStats.startReputation).toFixed(2));
  const isBankrupt = cash < 0;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#171310]/85 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="day-summary-title"
    >
      <div className="flex max-h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#4A3F35] bg-[#F6F2EA] text-[#231C16] shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D6CCB9] bg-[#231D18] px-4 py-3 text-[#F6F1E7] sm:px-6 sm:py-4">
          <div>
            <p className="text-xs font-semibold text-[#FCD34D]">Chốt sổ lúc 21:00</p>
            <h2 id="day-summary-title" className="font-display text-xl font-bold sm:text-2xl">
              Tổng Kết Ngày {day}
            </h2>
          </div>

          <div className="flex items-center gap-4 text-sm whitespace-nowrap sm:gap-6">
            <div>
              <div className="text-xs text-[#A89B8B]">Số dư hiện tại</div>
              <div
                className={`font-mono-num text-base font-bold sm:text-lg ${
                  isBankrupt ? 'text-[#F87171]' : 'text-[#6EE7B7]'
                }`}
              >
                {formatVND(cash)}
              </div>
            </div>
            <div className="h-8 w-px bg-[#3D342C]" aria-hidden="true" />
            <div>
              <div className="text-xs text-[#A89B8B]">Danh tiếng</div>
              <div className="flex items-center gap-1 font-mono-num text-base font-bold text-[#FEF3C7] sm:text-lg">
                <Star className="h-4 w-4 fill-[#F59E0B] text-[#F59E0B]" aria-hidden="true" />
                <span>{reputation.toFixed(1)}</span>
                <span
                  className={`ml-1 text-xs ${
                    repDelta >= 0 ? 'text-[#6EE7B7]' : 'text-[#F87171]'
                  }`}
                >
                  ({repDelta >= 0 ? `+${repDelta.toFixed(2)}` : repDelta.toFixed(2)})
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Main 2-Column Body: Accounting Ledger + Shop Upgrades */}
        <div className="grid flex-1 gap-6 overflow-y-auto overflow-x-hidden p-4 sm:p-6 md:grid-cols-12">
          {/* Left Column: Financial & Customer Ledger */}
          <div className="space-y-4 md:col-span-5">
            <h3 className="text-sm font-bold text-[#231C16]">
              Chi nhánh đứng bếp: {activeBranch.name}
            </h3>

            <dl className="divide-y divide-[#E4DCCD] rounded-xl border border-[#D6CCB9] bg-white px-4 py-1 text-sm">
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#65594C]">Doanh thu bán món</dt>
                <dd className="font-mono-num font-semibold text-[#1F7A5A]">
                  +{formatVND(dayStats.revenue)}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#65594C]">Tiền tip (gồm thưởng x1.2)</dt>
                <dd className="font-mono-num font-semibold text-[#D4841A]">
                  +{formatVND(dayStats.tips)}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#65594C]">
                  Chi phí nguyên liệu
                  {dayStats.burntPorkCount > 0 && (
                    <span className="block text-[11px] text-[#DC2626]">
                      (Cháy {dayStats.burntPorkCount} miếng sườn)
                    </span>
                  )}
                </dt>
                <dd className="font-mono-num font-semibold text-[#C84B24]">
                  -{formatVND(dayStats.ingredientCost)}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#65594C]">Tiền thuê mặt bằng</dt>
                <dd className="font-mono-num font-semibold text-[#C84B24]">
                  -{formatVND(dayStats.rentCost)}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#65594C]">Lương nhân sự AI</dt>
                <dd className="font-mono-num font-semibold text-[#C84B24]">
                  -{formatVND(dayStats.staffSalaryCost)}
                </dd>
              </div>
              {dayStats.spoiledUnits > 0 && (
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-[#92400E]">Hao hụt nguyên liệu tươi (50%)</dt>
                  <dd className="font-mono-num text-xs font-bold text-[#B45309]">
                    -{dayStats.spoiledUnits} phần
                  </dd>
                </div>
              )}
              <div className="flex items-center justify-between py-3">
                <dt className="font-bold text-[#231C16]">Lợi nhuận ròng ngày {day}</dt>
                <dd
                  className={`font-mono-num text-base font-bold ${
                    netProfit >= 0 ? 'text-[#1F7A5A]' : 'text-[#DC2626]'
                  }`}
                >
                  {netProfit >= 0 ? `+${formatVND(netProfit)}` : formatVND(netProfit)}
                </dd>
              </div>
            </dl>

            {/* Customer Service Recap */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-[#D6CCB9] bg-white px-4 py-3">
                <div className="text-xs text-[#65594C]">Khách đã phục vụ</div>
                <div className="mt-1 font-mono-num text-2xl font-bold text-[#1F5E55]">
                  {dayStats.servedCount}
                </div>
              </div>
              <div className="rounded-xl border border-[#D6CCB9] bg-white px-4 py-3">
                <div className="text-xs text-[#65594C]">Khách bỏ đi</div>
                <div
                  className={`mt-1 font-mono-num text-2xl font-bold ${
                    dayStats.leftCount > 0 ? 'text-[#DC2626]' : 'text-[#231C16]'
                  }`}
                >
                  {dayStats.leftCount}
                </div>
              </div>
            </div>

            {dayStats.branchReports.length > 0 && (
              <div className="space-y-2 rounded-xl border border-[#D6CCB9] bg-white p-3.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#1F5E55]">
                    Báo cáo Các Chi Nhánh Khác
                  </h4>
                  <span
                    className={`font-mono-num text-xs font-bold ${
                      chainNetProfit >= 0 ? 'text-[#1F7A5A]' : 'text-[#DC2626]'
                    }`}
                  >
                    Chuỗi: {chainNetProfit >= 0 ? `+${formatVND(chainNetProfit)}` : formatVND(chainNetProfit)}
                  </span>
                </div>

                <div className="divide-y divide-[#EAE3D5] text-xs">
                  {dayStats.branchReports.map((rep) => {
                    const totalOpCost =
                      rep.ingredientCost +
                      rep.rentCost +
                      rep.staffSalaryCost +
                      rep.managerSalaryCost;
                    const totalInflow = rep.revenue + rep.tips;

                    return (
                      <div key={rep.branchId} className="py-2 first:pt-1 last:pb-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#231C16]">
                            {rep.branchName}
                          </span>
                          <span
                            className={`font-mono-num font-bold ${
                              rep.netProfit >= 0 ? 'text-[#1F7A5A]' : 'text-[#DC2626]'
                            }`}
                          >
                            {rep.netProfit >= 0
                              ? `+${formatVND(rep.netProfit)}`
                              : formatVND(rep.netProfit)}
                          </span>
                        </div>
                        <div className="mt-0.5 flex flex-wrap justify-between gap-x-2 text-[11px] text-[#65594C]">
                          <span>
                            {rep.hasManager
                              ? `${rep.servedCount} suất · Thu ${formatVND(totalInflow)}`
                              : 'Chưa thuê Quản lý (Nghỉ bán)'}
                          </span>
                          <span>Chi phí: -{formatVND(totalOpCost)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {isBankrupt && (
              <p className="rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-semibold text-[#991B1B]">
                Số dư sau tiền mặt bằng đã âm. Quán không đủ vốn để tiếp tục mở cửa vào ngày mai.
              </p>
            )}
          </div>

          {/* Right Column: Shop Upgrades unlocked by cash & reputation/day */}
          <div className="space-y-3 md:col-span-7">
            <div className="flex items-baseline justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-[#D4841A]" aria-hidden="true" />
                <h3 className="text-sm font-bold text-[#231C16]">Nâng cấp quán</h3>
              </div>
              <span className="text-xs text-[#65594C]">
                Đã mở {upgrades.length}/{SHOP_UPGRADES.length}
              </span>
            </div>

            <div className="space-y-2.5">
              {SHOP_UPGRADES.map((up) => {
                const owned = upgrades.includes(up.id);
                const meetsDay = day >= up.minDay;
                const meetsRep = reputation >= up.minReputation;
                const meetsCash = cash >= up.cost;
                const unlocked = meetsDay && meetsRep;
                const canBuy = !owned && unlocked && meetsCash && !isBankrupt;

                let lockReason = '';
                if (!meetsDay) lockReason = `Mở từ Ngày ${up.minDay}`;
                else if (!meetsRep) lockReason = `Cần ≥ ${up.minReputation.toFixed(1)} sao`;
                else if (!meetsCash) lockReason = 'Chưa đủ vốn';

                return (
                  <div
                    key={up.id}
                    className={`flex flex-col justify-between gap-3 rounded-xl border p-3.5 sm:flex-row sm:items-center ${
                      owned
                        ? 'border-[#A7F3D0] bg-[#ECFDF5]'
                        : unlocked
                          ? 'border-[#D6CCB9] bg-white'
                          : 'border-[#E2DACB] bg-[#EFE9DC]/70'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="text-sm font-bold text-[#231C16]">{up.name}</span>
                        <span aria-hidden="true" className="text-[#A89B8B]">
                          ·
                        </span>
                        <span className="text-xs font-semibold text-[#1F5E55]">
                          {up.effectSummary}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#65594C]">
                        {up.description}
                      </p>
                    </div>

                    <div className="shrink-0">
                      {owned ? (
                        <span className="inline-flex h-9 items-center gap-1.5 px-3 text-xs font-bold text-[#1F7A5A] whitespace-nowrap">
                          <Check className="h-4 w-4" aria-hidden="true" />
                          <span>Đã nâng cấp</span>
                        </span>
                      ) : canBuy ? (
                        <button
                          type="button"
                          onClick={() => buyUpgrade(up.id)}
                          className="inline-flex h-10 items-center justify-center rounded-lg bg-[#1F5E55] px-4 font-mono-num text-xs font-bold text-white transition-colors hover:bg-[#164740] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F5E55]"
                        >
                          Mua · {formatVND(up.cost)}
                        </button>
                      ) : (
                        <div className="flex flex-col items-end text-right">
                          <span className="inline-flex items-center gap-1 font-mono-num text-xs font-bold text-[#65594C] whitespace-nowrap">
                            {!unlocked && <Lock className="h-3.5 w-3.5" aria-hidden="true" />}
                            <span>{formatVND(up.cost)}</span>
                          </span>
                          <span className="text-[11px] font-medium text-[#9A6B2F] whitespace-nowrap">
                            {lockReason}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer CTA */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#D6CCB9] bg-[#EFE9DC] px-6 py-4">
          <button
            type="button"
            onClick={() => setChainOpen(true)}
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#1F5E55] bg-white px-4 text-sm font-bold text-[#1F5E55] transition-colors hover:bg-[#ECFDF5] whitespace-nowrap shrink-0"
          >
            <MapPin className="h-4 w-4" aria-hidden="true" />
            <span>Bản đồ Chuỗi</span>
          </button>

          <button
            type="button"
            onClick={startNextDay}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#C84B24] px-6 text-sm font-bold text-white transition-colors hover:bg-[#A63A19] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C84B24]"
          >
            <span>{isBankrupt ? 'Xem kết quả' : `Sang ngày mới (Ngày ${day + 1})`}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {chainOpen && <ChainModal onClose={() => setChainOpen(false)} />}
    </div>
  );
}
