import { useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChefHat,
  Cloud,
  Download,
  HelpCircle,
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
  onOpenAuth?: () => void;
}

export function SettingsModal({ onClose, onOpenAuth }: SettingsModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [confirmResetStep, setConfirmResetStep] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    tone: 'success' | 'error';
    text: string;
  } | null>(null);

  const day = useGameStore((s) => s.day);
  const shopName = useGameStore((s) => s.shopName);
  const cloudUser = useGameStore((s) => s.cloudUser);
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
      text: `Đã xuất file Ngày ${state.day} (.json)!`,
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
          text: `Lỗi file: ${result.error}`,
        });
        return;
      }

      loadFromSave(result.data);
      setStatusMessage({
        tone: 'success',
        text: `Đã nạp Ngày ${result.data.day} (${BRANCHES[result.data.activeBranchId].shortPinName})!`,
      });
    } catch {
      setStatusMessage({
        tone: 'error',
        text: 'Tệp .json không hợp lệ.',
      });
    }
  };

  const handleConfirmReset = () => {
    resetAllSaveData();
    onClose();
  };

  return (
    <BottomSheetModal
      maxWidthClass="md:max-w-xl"
      ariaLabel="Cài đặt & Sao lưu"
      header={
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#E5DCCB] bg-[#1C1815] px-4 py-3 text-[#F6F1E7]">
          <div className="flex items-center gap-2 min-w-0">
            <Settings className="h-5 w-5 shrink-0 text-[#FCD34D]" aria-hidden="true" />
            <div className="min-w-0">
              <h2 className="truncate font-display text-base font-bold text-[#FFF6E0] sm:text-lg">
                Cài đặt · {shopName}
              </h2>
              <p className="truncate font-mono-num text-xs text-[#C7BAA5]">
                Ngày {day} · {BRANCHES[activeBranchId].shortPinName} · {formatVND(cash)} ·{' '}
                {reputation.toFixed(1)}★
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cài đặt"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#3A3129] bg-[#27211D] text-[#D6CBB8] hover:bg-[#352E28] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      }
      bodyClassName="flex-1 overflow-y-auto overflow-x-hidden bg-[#FBF7EE] p-4 space-y-3.5 sm:p-5"
      footer={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              startTutorial();
              onClose();
            }}
            className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#D4841A] bg-[#FFFBEB] px-3 text-xs font-bold text-[#92400E] hover:bg-[#FEF3C7]"
          >
            <ChefHat className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Hướng dẫn tương tác</span>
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
      {statusMessage && (
        <div
          className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${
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

      {/* Cloud Account Quick Row */}
      {onOpenAuth && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-[#BAE6FD] bg-[#F0F9FF] p-3.5">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#0369A1]">
              <Cloud className="h-4 w-4 shrink-0" />
              <span>{cloudUser ? 'Đã kết nối Cloud' : 'Chế độ Khách'}</span>
            </div>
            <div className="truncate text-xs text-[#0C4A6E]">
              {cloudUser ? cloudUser.email : 'Đăng nhập để lưu Cloud & đua Top 50'}
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenAuth}
            className="min-h-[40px] shrink-0 rounded-lg bg-[#0284C7] px-3 text-xs font-bold text-white hover:bg-[#0369A1]"
          >
            {cloudUser ? 'Tài khoản' : 'Đăng nhập'}
          </button>
        </div>
      )}

      {/* Local JSON Backup & Reset */}
      <section className="rounded-xl border border-[#E5DCCB] bg-white p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#6B5F52]">
            Sao lưu File (.json)
          </h3>
          {existingLocalSave && (
            <span className="rounded-full bg-[#F2EBE0] px-2 py-0.5 font-mono-num text-[11px] font-semibold text-[#6B5F52]">
              Lưu: Ngày {existingLocalSave.day}
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleExportJson}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#1F5E55] px-3 text-xs font-bold text-white hover:bg-[#174A43]"
          >
            <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Xuất .json</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#D4841A] bg-[#FEF3C7] px-3 text-xs font-bold text-[#92400E] hover:bg-[#FDE68A]"
          >
            <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Nhập .json</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        <div className="border-t border-[#EAE2D3] pt-2.5">
          {!confirmResetStep ? (
            <button
              type="button"
              onClick={() => setConfirmResetStep(true)}
              className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#FCA5A5] bg-[#FFF5F5] px-3 text-xs font-bold text-[#B91C1C] hover:bg-[#FEE2E2]"
            >
              <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Chơi lại từ đầu</span>
            </button>
          ) : (
            <div className="rounded-xl border border-[#F87171] bg-[#FEF2F2] p-3 space-y-2">
              <p className="text-xs font-semibold text-[#991B1B]">
                Xóa toàn bộ tiến trình (8 chi nhánh, vốn, skin đã mua) và về Ngày 1?
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmResetStep(false)}
                  className="min-h-[40px] rounded-lg border border-[#D6CBB8] bg-white px-3 text-xs font-bold text-[#443A31]"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={handleConfirmReset}
                  className="min-h-[40px] rounded-lg bg-[#DC2626] px-3 text-xs font-bold text-white hover:bg-[#B91C1C]"
                >
                  Xóa hết
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Collapsible Quick Guide behind ? Toggle */}
      <section className="rounded-xl border border-[#E5DCCB] bg-white p-3.5">
        <button
          type="button"
          onClick={() => setShowGuide((v) => !v)}
          className="flex w-full items-center justify-between text-xs font-bold text-[#443A31]"
        >
          <span className="inline-flex items-center gap-1.5">
            <BookOpen className="h-4 w-4 text-[#D4841A]" />
            <span>Mẹo chơi nhanh (3 bước)</span>
          </span>
          <HelpCircle className="h-4 w-4 text-[#7A6E61]" />
        </button>

        {showGuide && (
          <ol className="mt-2.5 space-y-1.5 text-xs text-[#574C40]">
            <li className="rounded-lg bg-[#F7F2E7] px-3 py-2">
              <strong className="text-[#B45309]">1. 05:30:</strong> Bố trí bàn ghế, đi Chợ Sáng, thuê Mèo phụ việc → bấm <strong>Mở quán</strong>.
            </li>
            <li className="rounded-lg bg-[#F7F2E7] px-3 py-2">
              <strong className="text-[#1F5E55]">2. Nướng & Giao:</strong> Gắp sườn vùng <strong>Vàng</strong> vào khay → chọn món & nước → bấm <strong>Giao</strong>.
            </li>
            <li className="rounded-lg bg-[#F7F2E7] px-3 py-2">
              <strong className="text-[#0369A1]">3. Dọn bàn & Chuỗi:</strong> Chạm bàn dơ để dọn, lên Level để mở đủ <strong>8 khu vực Sài Gòn</strong>.
            </li>
          </ol>
        )}
      </section>
    </BottomSheetModal>
  );
}
