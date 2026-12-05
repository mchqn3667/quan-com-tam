import { Play, RotateCcw } from 'lucide-react';
import { formatVND } from '../data/menu';
import { useGameStore } from '../store/useGameStore';

export function PauseModal() {
  const togglePause = useGameStore((s) => s.togglePause);
  const restartGame = useGameStore((s) => s.restartGame);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#171310]/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
    >
      <div className="max-h-[85vh] w-full max-w-md overflow-y-auto overflow-x-hidden rounded-2xl border border-[#4A3F35] bg-[#F6F2EA] p-5 text-[#231C16] shadow-2xl sm:p-6">
        <h2 id="pause-title" className="font-display text-2xl font-bold text-[#231C16]">
          Đang tạm dừng
        </h2>
        <p className="mt-1.5 text-sm text-[#65594C]">
          Bếp than và đồng hồ quán đã dừng lại an toàn. Nhấn Space hoặc nút bên dưới để tiếp tục phục vụ.
        </p>

        <div className="mt-4 space-y-1.5 rounded-xl border border-[#DDD4C4] bg-white p-3.5 text-xs text-[#574C40]">
          <div className="flex justify-between">
            <span>Đặt / Gắp / Vứt sườn vỉ 1–3</span>
            <span className="font-mono-num font-bold text-[#231C16]">Phím 1 · 2 · 3</span>
          </div>
          <div className="flex justify-between">
            <span>Chuyển khách đang đợi</span>
            <span className="font-mono-num font-bold text-[#231C16]">Tab</span>
          </div>
          <div className="flex justify-between">
            <span>Giao dĩa cơm đã lắp ráp</span>
            <span className="font-mono-num font-bold text-[#231C16]">Enter</span>
          </div>
          <div className="flex justify-between">
            <span>Tạm dừng / Tiếp tục</span>
            <span className="font-mono-num font-bold text-[#231C16]">Space / Esc</span>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={togglePause}
            className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#1F5E55] px-4 text-sm font-bold text-white transition-colors hover:bg-[#164740] whitespace-nowrap"
          >
            <Play className="h-4 w-4 fill-current" aria-hidden="true" />
            <span>Tiếp tục bán</span>
          </button>
          <button
            type="button"
            onClick={restartGame}
            className="flex h-11 items-center justify-center gap-2 rounded-xl border border-[#D6CCB9] bg-white px-4 text-sm font-semibold text-[#4A4036] transition-colors hover:bg-[#EAE3D5] whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Chơi lại</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function GameOverModal() {
  const day = useGameStore((s) => s.day);
  const cash = useGameStore((s) => s.cash);
  const reputation = useGameStore((s) => s.reputation);
  const restartGame = useGameStore((s) => s.restartGame);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#171310]/88 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gameover-title"
    >
      <div className="max-h-[85vh] w-full max-w-md overflow-y-auto overflow-x-hidden rounded-2xl border border-[#7F1D1D] bg-[#F6F2EA] p-5 text-[#231C16] shadow-2xl sm:p-6">
        <p className="text-xs font-bold text-[#DC2626]">Hết vốn vận hành</p>
        <h2 id="gameover-title" className="mt-1 font-display text-2xl font-bold text-[#231C16]">
          Quán Tạm Đóng Cửa
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#65594C]">
          Sau khi thanh toán tiền mặt bằng cuối Ngày {day}, ngân quỹ của quán còn{' '}
          <strong className="font-mono-num text-[#DC2626]">{formatVND(cash)}</strong>. Hãy khởi
          nghiệp lại, tránh nướng cháy sườn và tận dụng khung giờ cao điểm để sinh lời nhanh hơn nhé!
        </p>

        <div className="mt-4 flex items-center justify-between rounded-xl border border-[#D6CCB9] bg-white px-4 py-3 text-sm">
          <div>
            <div className="text-xs text-[#65594C]">Số ngày hoạt động</div>
            <div className="font-mono-num text-lg font-bold text-[#231C16]">{day} ngày</div>
          </div>
          <div className="text-right">
            <div className="text-xs text-[#65594C]">Danh tiếng đạt được</div>
            <div className="font-mono-num text-lg font-bold text-[#D4841A]">
              {reputation.toFixed(1)} / 5.0 sao
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={restartGame}
          className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#C84B24] px-5 text-sm font-bold text-white transition-colors hover:bg-[#A63A19] whitespace-nowrap"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span>Chơi lại từ Ngày 1</span>
        </button>
      </div>
    </div>
  );
}
