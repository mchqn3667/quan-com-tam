import { useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChefHat,
  Download,
  RotateCcw,
  Settings,
  Upload,
  X,
} from 'lucide-react';
import { BRANCHES } from '../data/branches';
import { formatVND } from '../data/menu';
import { useGameStore } from '../store/useGameStore';
import {
  exportSaveToJsonString,
  loadGameFromStorage,
  parseAndValidateSave,
} from '../utils/saveSystem';
import { BottomSheetModal } from './BottomSheetModal';

interface SettingsModalProps {
  onClose: () => void;
}

export function SettingsModal({ onClose }: SettingsModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [confirmResetStep, setConfirmResetStep] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    tone: 'success' | 'error';
    text: string;
  } | null>(null);

  const day = useGameStore((s) => s.day);
  const cash = useGameStore((s) => s.cash);
  const reputation = useGameStore((s) => s.reputation);
  const activeBranchId = useGameStore((s) => s.activeBranchId);
  const loadFromSave = useGameStore((s) => s.loadFromSave);
  const resetAllSaveData = useGameStore((s) => s.resetAllSaveData);
  const startTutorial = useGameStore((s) => s.startTutorial);

  const existingLocalSave = loadGameFromStorage();

  const handleExportJson = () => {
    const state = useGameStore.getState();
    const jsonString = exportSaveToJsonString(state);
    const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `quan-com-tam-save-day-${state.day}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setStatusMessage({
      tone: 'success',
      text: `Đã xuất file sao lưu quan-com-tam-save-day-${state.day}.json!`,
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const rawText = await file.text();
      const result = parseAndValidateSave(rawText);
      if (!result.ok) {
        setStatusMessage({
          tone: 'error',
          text: `Không thể nạp file: ${result.error}`,
        });
        return;
      }

      loadFromSave(result.data);
      setStatusMessage({
        tone: 'success',
        text: `Đã nạp thành công tiến độ Ngày ${result.data.day} (${BRANCHES[result.data.activeBranchId].name})!`,
      });
    } catch {
      setStatusMessage({
        tone: 'error',
        text: 'Không thể đọc tệp đã chọn. Vui lòng thử lại với tệp .json hợp lệ.',
      });
    }
  };

  const handleConfirmReset = () => {
    resetAllSaveData();
    onClose();
  };

  return (
    <BottomSheetModal
      maxWidthClass="md:max-w-2xl"
      ariaLabel="Cài đặt, Sao lưu & Hướng dẫn"
      header={
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#E5DCCB] bg-[#1C1815] px-4 py-3 text-[#F6F1E7] sm:px-5 sm:py-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <Settings className="h-5 w-5 shrink-0 text-[#FCD34D]" aria-hidden="true" />
            <div className="min-w-0">
              <h2 className="truncate font-display text-lg font-bold text-[#FFF6E0]">
                Cài đặt & Sao lưu Chuỗi
              </h2>
              <p className="truncate text-xs text-[#C7BAA5]">
                Ngày {day} · {BRANCHES[activeBranchId].name} · {formatVND(cash)} ·{' '}
                {reputation.toFixed(1)}★
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cài đặt"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#3A3129] bg-[#27211D] text-[#D6CBB8] transition-colors hover:bg-[#352E28] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      }
      bodyClassName="flex-1 overflow-y-auto overflow-x-hidden bg-[#FBF7EE] p-4 space-y-5 sm:p-6"
      footer={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              startTutorial();
              onClose();
            }}
            className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-[#D4841A] bg-[#FFFBEB] px-3 text-xs font-bold text-[#92400E] hover:bg-[#FEF3C7]"
          >
            <ChefHat className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Xem lại hướng dẫn tân thủ</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[44px] items-center justify-center rounded-xl bg-[#27211D] px-5 text-xs font-bold text-white hover:bg-[#3A3129]"
          >
            Đóng
          </button>
        </div>
      }
    >
          {/* Status Banner */}
          {statusMessage && (
            <div
              className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm font-medium ${
                statusMessage.tone === 'success'
                  ? 'border-[#86EFAC] bg-[#ECFDF5] text-[#065F46]'
                  : 'border-[#FCA5A5] bg-[#FEF2F2] text-[#991B1B]'
              }`}
              role="status"
            >
              {statusMessage.tone === 'success' ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <span>{statusMessage.text}</span>
            </div>
          )}

          {/* Save & Backup Actions */}
          <section className="rounded-xl border border-[#E5DCCB] bg-white/80 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold uppercase tracking-wider text-[#6B5F52]">
                Sao lưu Toàn chuỗi (.json)
              </h3>
              <span className="rounded-full bg-[#F2EBE0] px-2.5 py-0.5 text-[11px] font-semibold text-[#6B5F52]">
                {existingLocalSave
                  ? `Tự động lưu gần nhất: Ngày ${existingLocalSave.day}`
                  : 'Tự động lưu khi chốt sổ / thoát Build Mode'}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={handleExportJson}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#1F5E55] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#174A43] active:scale-[0.99]"
              >
                <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Xuất file sao lưu (.json)</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#D4841A] bg-[#FEF3C7] px-4 py-2.5 text-sm font-bold text-[#92400E] shadow-sm transition-colors hover:bg-[#FDE68A] active:scale-[0.99]"
              >
                <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Nhập file sao lưu (.json)</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>

            {/* 2-step Reset Save Data */}
            <div className="border-t border-[#EAE2D3] pt-3">
              {!confirmResetStep ? (
                <button
                  type="button"
                  onClick={() => setConfirmResetStep(true)}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#FCA5A5] bg-[#FFF5F5] px-4 py-2 text-sm font-bold text-[#B91C1C] transition-colors hover:bg-[#FEE2E2]"
                >
                  <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Xóa dữ liệu & Chơi lại từ đầu</span>
                </button>
              ) : (
                <div className="rounded-xl border border-[#F87171] bg-[#FEF2F2] p-3 space-y-2.5">
                  <div className="flex items-start gap-2 text-xs font-semibold text-[#991B1B]">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
                    <span>
                      Xác nhận xóa toàn bộ dữ liệu đang lưu (tất cả 4 chi nhánh, ngân quỹ,
                      nâng cấp) và khởi nghiệp lại từ Ngày 1? Hành động này không thể hoàn tác.
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmResetStep(false)}
                      className="flex min-h-[44px] items-center justify-center rounded-lg border border-[#D6CBB8] bg-white px-3 text-xs font-bold text-[#443A31] hover:bg-[#F7F2E7]"
                    >
                      Hủy giữ lại
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmReset}
                      className="flex min-h-[44px] items-center justify-center rounded-lg bg-[#DC2626] px-3 text-xs font-bold text-white hover:bg-[#B91C1C]"
                    >
                      Xác nhận xóa vĩnh viễn
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* 3-Step Quick Guide */}
          <section className="rounded-xl border border-[#E5DCCB] bg-white/80 p-4 space-y-3">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-[#D4841A]" aria-hidden="true" />
              <h3 className="text-sm font-bold uppercase tracking-wider text-[#6B5F52]">
                Hướng dẫn nhanh 3 bước cho chủ quán mới
              </h3>
            </div>

            <ol className="space-y-2.5 text-sm leading-relaxed text-[#443A31]">
              <li className="rounded-lg bg-[#F7F2E7] px-3.5 py-2.5">
                <strong className="font-bold text-[#B45309]">
                  1. Chuẩn bị sáng (05:30):
                </strong>{' '}
                Bố trí bàn ghế & trang trí trong <strong>Build Mode</strong> (không để bàn chắn
                lối đi), ghé <strong>Chợ Sáng</strong> mua sườn/trứng/cơm theo giá ngày, tuyển
                Nhân viên AI rồi bấm <strong>Mở cửa quán</strong>.
              </li>
              <li className="rounded-lg bg-[#F7F2E7] px-3.5 py-2.5">
                <strong className="font-bold text-[#1F5E55]">
                  2. Nướng sườn & Lắp dĩa (06:30–21:00):
                </strong>{' '}
                Chạm vỉ bếp để đặt sườn và gắp sườn đúng vùng <strong>Vàng (60–80%)</strong> vào
                khay giữ nóng trước khi cháy khét. Chọn khách hàng → ghép đủ topping → bấm{' '}
                <strong>Giao dĩa cơm</strong>.
              </li>
              <li className="rounded-lg bg-[#F7F2E7] px-3.5 py-2.5">
                <strong className="font-bold text-[#0369A1]">
                  3. Dọn bàn bẩn & Mở rộng chuỗi:
                </strong>{' '}
                Khi khách ăn xong, chạm vào <strong>bàn có dĩa bẩn</strong> (hoặc thuê{' '}
                <strong>Chạy bàn AI</strong> để tự dọn) đón khách tiếp theo. Chuyển tab khác sẽ
                tự tạm dừng chống cháy sườn!
              </li>
            </ol>
          </section>
    </BottomSheetModal>
  );
}
