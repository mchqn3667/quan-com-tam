import { useEffect, useState } from 'react';
import { ArrowRight, ChefHat, CheckCircle2, Sparkles, X } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface TutorialStepMeta {
  step: 1 | 2 | 3 | 4 | 5 | 6;
  title: string;
  body: string;
  hint: string;
  targetKey: string;
  ctaLabel?: string;
}

const TUTORIAL_STEPS: TutorialStepMeta[] = [
  {
    step: 1,
    title: 'Chuẩn bị buổi sáng (05:30)',
    body: 'Chào con! Chú Tư Bếp Trưởng đây. Sáng sớm mình ghé Đi chợ nhập sườn, sắp xếp bàn ghế trong Xây dựng cho thông thoáng rồi bấm MỞ QUÁN để đón khách nha!',
    hint: 'Thao tác: Bấm nút MỞ QUÁN (06:30) để khai trương quán.',
    targetKey: 'open-shop',
  },
  {
    step: 2,
    title: 'Nướng sườn canh lửa than',
    body: 'Lửa than đỏ rồi đó! Chạm vào vỉ trống để đặt miếng sườn lên nướng. Đợi thanh nhiệt chạy vào vùng Vàng thơm (55–85%) rồi chạm gắp liền qua Khay giữ nóng kẻo cháy!',
    hint: 'Thao tác: Đặt sườn và gắp ít nhất 1 miếng vàng thơm vào khay.',
    targetKey: 'grill-panel',
  },
  {
    step: 3,
    title: 'Xem đơn & Lắp ráp dĩa cơm',
    body: 'Khách vào bàn rồi kìa! Con coi kỹ món khách gọi trên thẻ đơn hàng, rồi chạm chọn đúng từng topping ở Trạm lắp dĩa (Cơm, Sườn, Bì, Chả, Ốp la...).',
    hint: 'Thao tác: Chọn khách và bấm đủ nguyên liệu đúng như đơn.',
    targetKey: 'prep-station',
  },
  {
    step: 4,
    title: 'Giao dĩa phục vụ khách',
    body: 'Dĩa cơm trông hết sảy rồi! Giờ con bấm nút GIAO DĨA (hoặc chạm vào bàn của khách đó) để bưng ra thu tiền và nhận thêm tiền Tip.',
    hint: 'Thao tác: Bấm GIAO DĨA để hoàn tất phục vụ.',
    targetKey: 'serve-button',
  },
  {
    step: 5,
    title: 'Dọn dĩa bẩn giữ bàn trống',
    body: 'Nhớ kỹ nè con: khách ăn xong rời đi sẽ để lại dĩa bẩn làm khách mới không ngồi được! Chạm 1 cái lên bàn có chữ DỌN BÀN! (sau này có tiền mình thuê Chạy bàn AI dọn giùm).',
    hint: 'Thao tác: Chạm vào bàn có dĩa bẩn trên sàn hoặc bấm Tiếp theo.',
    targetKey: 'shop-canvas',
  },
  {
    step: 6,
    title: 'Mở rộng & Đế chế Cơm Tấm Sài Gòn',
    body: 'Làm tốt lắm! Chăm trang trí tăng Điểm Thẩm Mỹ, tuyển Nhân sự AI và tích lũy vốn mở rộng qua Bản đồ Chuỗi 4 tuyến đường Sài Gòn (Xóm Chiếu → Nguyễn Trãi → Phan Xích Long → Lê Lợi).',
    hint: 'Sẵn sàng tự tay làm chủ tiệm Cơm Tấm trứ danh!',
    targetKey: 'hud-chain',
    ctaLabel: 'Bắt đầu kinh doanh!',
  },
];

function findVisibleTargetElement(targetKey: string): HTMLElement | null {
  const candidates = Array.from(
    document.querySelectorAll<HTMLElement>(`[data-tutorial-target="${targetKey}"]`),
  );
  return (
    candidates.find((el) => {
      const rects = el.getClientRects();
      if (rects.length === 0) return false;
      const r = el.getBoundingClientRect();
      return r.width > 4 && r.height > 4;
    }) ?? null
  );
}

export function TutorialOverlay() {
  const tutorialActive = useGameStore((s) => s.tutorialActive);
  const tutorialStep = useGameStore((s) => s.tutorialStep);
  const selectedCustomerId = useGameStore((s) => s.selectedCustomerId);
  const customers = useGameStore((s) => s.customers);
  const mobileTab = useGameStore((s) => s.mobileTab);
  const setMobileTab = useGameStore((s) => s.setMobileTab);
  const nextTutorialStep = useGameStore((s) => s.nextTutorialStep);
  const skipTutorial = useGameStore((s) => s.skipTutorial);
  const completeTutorial = useGameStore((s) => s.completeTutorial);

  const [spotlight, setSpotlight] = useState<SpotlightRect | null>(null);

  const meta =
    TUTORIAL_STEPS.find((s) => s.step === tutorialStep) ?? TUTORIAL_STEPS[0];

  // Auto-switch Mobile tab cleanly when reaching Step 2 (Grill) or Steps 3-4 (Prep)
  useEffect(() => {
    if (!tutorialActive) return;
    if (tutorialStep === 2 && mobileTab !== 'grill') {
      setMobileTab('grill');
    } else if ((tutorialStep === 3 || tutorialStep === 4) && mobileTab !== 'prep') {
      setMobileTab('prep');
    }
  }, [tutorialActive, tutorialStep, mobileTab, setMobileTab]);

  // Measure target element bounding rect cleanly (tracks tab switches & window resizes)
  useEffect(() => {
    if (!tutorialActive) {
      setSpotlight(null);
      return;
    }

    const measure = () => {
      const effectiveKey =
        tutorialStep === 3 &&
        customers.some((c) => c.status === 'seated') &&
        !selectedCustomerId
          ? 'order-ticker'
          : meta.targetKey;

      const el =
        findVisibleTargetElement(effectiveKey) ??
        findVisibleTargetElement(meta.targetKey);

      if (!el) {
        setSpotlight(null);
        return;
      }

      const rect = el.getBoundingClientRect();
      setSpotlight({
        top: Math.max(4, rect.top - 4),
        left: Math.max(4, rect.left - 4),
        width: Math.min(window.innerWidth - 8, rect.width + 8),
        height: Math.min(window.innerHeight - 8, rect.height + 8),
      });
    };

    measure();
    const raf = window.requestAnimationFrame(measure);
    const interval = window.setInterval(measure, 300);
    window.addEventListener('resize', measure);

    return () => {
      window.cancelAnimationFrame(raf);
      window.clearInterval(interval);
      window.removeEventListener('resize', measure);
    };
  }, [tutorialActive, tutorialStep, meta.targetKey, mobileTab, selectedCustomerId, customers]);

  if (!tutorialActive) return null;

  // Position dialog card on the opposite half of viewport so it NEVER hides the active target
  const viewportH = typeof window !== 'undefined' ? window.innerHeight : 800;
  const targetCenterY = spotlight
    ? spotlight.top + spotlight.height / 2
    : viewportH * 0.25;
  const placeAtBottom = targetCenterY < viewportH * 0.48;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-40 overflow-hidden"
      aria-live="polite"
    >
      {/* Spotlight Cutout Frame */}
      {spotlight && (
        <div
          className="pointer-events-none fixed rounded-xl border-2 border-[#FCD34D] transition-all duration-200"
          style={{
            top: spotlight.top,
            left: spotlight.left,
            width: spotlight.width,
            height: spotlight.height,
            boxShadow:
              '0 0 0 9999px rgba(15, 11, 8, 0.56), 0 0 18px 2px rgba(252, 211, 77, 0.7)',
          }}
        />
      )}

      {/* Non-occluding Chú Tư Bếp Trưởng Guide Card */}
      <div
        className={`pointer-events-auto fixed inset-x-3 z-50 mx-auto max-w-md transition-all duration-200 md:inset-x-auto md:right-6 md:left-auto ${
          placeAtBottom
            ? 'bottom-[calc(0.85rem+env(safe-area-inset-bottom))]'
            : 'top-14 md:top-16'
        }`}
        role="region"
        aria-label={`Hướng dẫn tân thủ Bước ${meta.step}/6`}
      >
        <div className="rounded-2xl border-2 border-[#D4841A] bg-[#FBF7EE] p-3.5 text-[#231C16] shadow-2xl sm:p-4">
          {/* Header Row: Chef Tư avatar + Step badge + Skip button */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#C84B24] text-white shadow-xs">
                <ChefHat className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="rounded-full bg-[#FEF3C7] px-2 py-0.5 font-mono-num text-[11px] font-extrabold text-[#92400E]">
                    Bước {meta.step}/6
                  </span>
                  <span className="truncate text-xs font-bold text-[#B45309]">
                    Chú Tư Bếp Trưởng
                  </span>
                </div>
                <h3 className="truncate font-display text-sm font-extrabold text-[#231C16]">
                  {meta.title}
                </h3>
              </div>
            </div>

            <button
              type="button"
              onClick={skipTutorial}
              className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-[#65594C] hover:bg-[#EAE3D5] hover:text-[#231C16]"
              title="Bỏ qua hướng dẫn"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Bỏ qua</span>
            </button>
          </div>

          <p className="mt-2 text-xs leading-relaxed text-[#443A31] sm:text-[13px]">
            {meta.body}
          </p>

          <div className="mt-2 flex items-center gap-1.5 rounded-lg bg-[#FFFBEB] px-2.5 py-1.5 text-[11px] font-semibold text-[#92400E]">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#D97706]" aria-hidden="true" />
            <span>{meta.hint}</span>
          </div>

          {/* Progress dots + CTA */}
          <div className="mt-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-1" aria-hidden="true">
              {TUTORIAL_STEPS.map((s) => (
                <span
                  key={s.step}
                  className={`h-1.5 rounded-full transition-all ${
                    s.step === meta.step
                      ? 'w-5 bg-[#C84B24]'
                      : s.step < meta.step
                        ? 'w-2 bg-[#1F5E55]'
                        : 'w-2 bg-[#D6CCB9]'
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={meta.step === 6 ? completeTutorial : nextTutorialStep}
              className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-bold text-white shadow-sm transition-colors ${
                meta.step === 6
                  ? 'bg-[#1F5E55] hover:bg-[#164740]'
                  : 'bg-[#C84B24] hover:bg-[#A63A19]'
              }`}
            >
              {meta.step === 6 ? (
                <>
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>{meta.ctaLabel ?? 'Hoàn tất'}</span>
                </>
              ) : (
                <>
                  <span>Tiếp theo</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
