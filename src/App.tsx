import { useEffect } from 'react';
import { Flame, Trophy, Utensils, X } from 'lucide-react';
import { BuildToolbar } from './components/BuildToolbar';
import { DaySummaryModal } from './components/DaySummaryModal';
import { GrillPanel } from './components/GrillPanel';
import { LevelUpModal } from './components/LevelUpModal';
import { GameOverModal, PauseModal } from './components/PauseAndGameOverModal';
import { PrepStation } from './components/PrepStation';
import { ShopCanvas } from './components/ShopCanvas';
import { TitleScreen } from './components/TitleScreen';
import { TopHud } from './components/TopHud';
import { TutorialOverlay } from './components/TutorialOverlay';
import { DRINK_CATALOG, MENU_ITEMS } from './data/menu';
import {
  fetchCloudSave,
  pickNewestSave,
  supabase,
  upsertCloudProgress,
} from './lib/supabase';
import { useGameStore } from './store/useGameStore';
import { buildSavePayload, loadGameFromStorage } from './utils/saveSystem';

export default function App() {
  const phase = useGameStore((s) => s.phase);
  const grills = useGameStore((s) => s.grills);
  const warmingTrayCount = useGameStore((s) => s.warmingTrayCount);
  const customers = useGameStore((s) => s.customers);
  const tables = useGameStore((s) => s.tables);
  const selectedCustomerId = useGameStore((s) => s.selectedCustomerId);
  const lockedOrderId = useGameStore((s) => s.lockedOrderId);
  const selectCustomer = useGameStore((s) => s.selectCustomer);
  const mobileTab = useGameStore((s) => s.mobileTab);
  const setMobileTab = useGameStore((s) => s.setMobileTab);
  const achievementToasts = useGameStore((s) => s.achievementToasts);
  const dismissAchievementToast = useGameStore((s) => s.dismissAchievementToast);

  useEffect(() => {
    if (!supabase) return;
    let mounted = true;
    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        const user = data.session?.user;
        if (!mounted || !user) return;
        const metaName =
          typeof user.user_metadata?.shop_name === 'string'
            ? user.user_metadata.shop_name
            : undefined;
        const cloudRes = await fetchCloudSave(user.id);
        if (!mounted) return;
        const st = useGameStore.getState();
        const localPayload = loadGameFromStorage() ?? buildSavePayload(st);
        const winner = pickNewestSave(localPayload, cloudRes.save);
        const finalName =
          (winner === 'cloud'
            ? cloudRes.shopName ?? metaName ?? st.shopName
            : st.shopName || cloudRes.shopName || metaName) || 'Cơm Tấm Sài Gòn';
        const summary = {
          id: user.id,
          email: user.email ?? '',
          shopName: finalName,
        };
        st.setCloudUser(summary);
        if (winner === 'cloud' && cloudRes.save && st.phase !== 'TITLE_MENU') {
          st.loadFromSave({ ...cloudRes.save, shopName: finalName });
        } else {
          await upsertCloudProgress(summary, localPayload);
        }
      })
      .catch(() => {
        // Stay gracefully in Offline Guest Mode
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (achievementToasts.length === 0) return;
    const latest = achievementToasts[achievementToasts.length - 1];
    const timer = window.setTimeout(() => {
      dismissAchievementToast(latest.id);
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [achievementToasts, dismissAchievementToast]);

  const goldenCount = grills.filter((g) => g.status === 'golden').length;
  const aboutToBurnCount = grills.filter(
    (g) => g.isAboutToBurn && g.status !== 'empty' && g.status !== 'burnt',
  ).length;
  const burntCount = grills.filter((g) => g.status === 'burnt').length;
  const readyPorkBadge = goldenCount + warmingTrayCount;
  const seatedCustomers = customers.filter(
    (c) => c.status === 'seated' && !c.inDelivery,
  );
  const waitingOrdersBadge = seatedCustomers.length;

  // Global keyboard shortcuts & automatic pause when switching browser tabs (`visibilitychange`)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        useGameStore.getState().autoPauseOnBlur();
      }
    };

    const handleWindowBlur = () => {
      useGameStore.getState().autoPauseOnBlur();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }

      const state = useGameStore.getState();

      if (state.phase === 'TITLE_MENU') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          const saved = loadGameFromStorage();
          if (saved) {
            state.loadFromSave(saved);
          } else {
            state.startGame();
          }
        }
        return;
      }

      if (state.phase === 'MORNING_PREP') {
        if (e.key === 'r' || e.key === 'R') {
          e.preventDefault();
          state.rotateBuild();
        } else if (e.key === 'b' || e.key === 'B') {
          e.preventDefault();
          state.toggleBuildMode();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          state.cancelBuildAction();
        } else if (e.key === 'Delete' || e.key === 'Backspace') {
          if (state.selectedFurnitureId && !state.movingFurnitureId) {
            e.preventDefault();
            state.sellPlacedFurniture(state.selectedFurnitureId);
          }
        }
        return;
      }

      if (state.phase === 'PAUSED') {
        if (e.key === ' ' || e.key === 'Escape') {
          e.preventDefault();
          state.togglePause();
        }
        return;
      }

      if (state.phase !== 'PLAYING') return;

      if (/^[0-9]$/.test(e.key)) {
        const idx = e.key === '0' ? 9 : Number(e.key) - 1;
        if (idx < state.grills.length) {
          e.preventDefault();
          state.interactGrillByIndex(idx);
        }
      } else if (e.key === ' ') {
        e.preventDefault();
        state.togglePause();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        state.togglePause();
      } else if (e.key === 'Tab') {
        e.preventDefault();
        state.selectNextWaitingCustomer();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        state.serveSelectedCustomer();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  if (phase === 'TITLE_MENU') {
    return (
      <div className="h-[100dvh] w-screen overflow-hidden select-none pb-[env(safe-area-inset-bottom)]">
        <TitleScreen />
      </div>
    );
  }

  return (
    <div className="flex h-[100dvh] w-screen flex-col overflow-hidden bg-[#1C1815] select-none pb-[env(safe-area-inset-bottom)]">
      <TopHud />

      {/* 3-Tier Layout: Mobile (<768px 42/58 tabs) · iPad Portrait (768-1023px 50/50 2-col) · iPad Landscape (1024-1279px 60/40) · Desktop (>=1280px) */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden lg:flex-row">
        <main className="h-[42%] min-h-0 w-full md:h-[50%] lg:h-auto lg:flex-[3] xl:flex-1">
          <ShopCanvas />
        </main>

        <aside
          aria-label={
            phase === 'MORNING_PREP'
              ? 'Bảng chuẩn bị và nâng cấp mặt bằng'
              : 'Bảng điều khiển bếp và lắp ráp'
          }
          className="flex h-[58%] min-h-0 w-full flex-col overflow-hidden border-t border-[#3A3129] bg-[#F6F2EA] md:h-[50%] lg:h-auto lg:flex-[2] lg:min-w-[380px] lg:max-w-[460px] lg:border-t-0 lg:border-l xl:w-[430px] xl:flex-none"
        >
          {phase === 'MORNING_PREP' ? (
            <BuildToolbar />
          ) : (
            <>
              {/* Mobile (< 768px) Pinned Horizontal Order Ticker right at Canvas / Kitchen border */}
              <div
                data-tutorial-target="order-ticker"
                className="flex h-14 shrink-0 items-center gap-1.5 overflow-x-auto border-b border-[#3A3129] bg-[#231D18] px-2 py-1.5 md:hidden"
                aria-label="Dải đơn hàng đang chờ"
              >
                {seatedCustomers.length === 0 ? (
                  <div className="flex w-full items-center justify-center text-xs font-medium text-[#C7BAA5]">
                    Chưa có khách · Nướng sẵn sườn!
                  </div>
                ) : (
                  seatedCustomers.map((c) => {
                    const isSelected = c.id === selectedCustomerId;
                    const isLocked = c.id === lockedOrderId;
                    const loc = c.isTakeout
                      ? 'Shipper'
                      : tables.find((t) => t.id === c.tableId)?.label ?? 'Bàn';
                    const ratio = Math.max(0, Math.min(1, c.patience / c.maxPatience));
                    const barColor =
                      c.patienceTier === 'green'
                        ? 'bg-[#22C55E]'
                        : c.patienceTier === 'yellow'
                          ? 'bg-[#F59E0B]'
                          : 'bg-[#EF4444]';

                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => selectCustomer(c.id)}
                        className={`flex h-11 min-w-[154px] shrink-0 flex-col justify-between rounded-lg border px-2 py-1 text-left transition-colors ${
                          isLocked
                            ? 'border-[#EA580C] bg-[#3B2316] text-white ring-1 ring-[#FB923C]'
                            : isSelected
                              ? 'border-[#FCD34D] bg-[#3A3129] text-white'
                              : 'border-[#4A3F35] bg-[#1C1815] text-[#E7DEC9]'
                        }`}
                      >
                        <div className="flex w-full items-center justify-between gap-1 text-[10px] font-bold">
                          <span className="inline-flex items-center gap-1 truncate text-[#FCD34D]">
                            {isLocked && (
                              <span className="rounded bg-[#EA580C] px-1 text-[8px] font-extrabold text-white">
                                KHÓA
                              </span>
                            )}
                            <span>{loc}</span>
                          </span>
                          <span className="truncate text-[#C7BAA5]">
                            {c.orderItems.map((id) => MENU_ITEMS[id].shortName).join('+')}
                            {c.orderedDrink
                              ? `+${DRINK_CATALOG[c.orderedDrink].badgeText}`
                              : ''}
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#3A3129]">
                          <div
                            className={`h-full transition-all ${barColor}`}
                            style={{ width: `${Math.round(ratio * 100)}%` }}
                          />
                        </div>
                      </button>
                    );
                  })
                )}
              </div>

              {/* Mobile (< 768px) Quick-Switch Tabs (min-h-[48px]) */}
              <div
                className="grid shrink-0 grid-cols-2 gap-1.5 border-b border-[#D6CCB9] bg-[#EFE9DC] p-1.5 md:hidden"
                role="tablist"
                aria-label="Chuyển nhanh Bếp than và Trạm lắp ráp"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mobileTab === 'grill'}
                  onClick={() => setMobileTab('grill')}
                  className={`flex min-h-[48px] items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-bold transition-colors ${
                    mobileTab !== 'grill' && aboutToBurnCount > 0
                      ? 'border-2 border-[#EF4444] bg-[#FEF2F2] text-[#DC2626] animate-pulse'
                      : mobileTab === 'grill'
                        ? 'bg-[#27211D] text-white shadow-xs'
                        : 'border border-[#D6CCB9] bg-white text-[#4A4036]'
                  }`}
                >
                  <Flame
                    className={`h-4 w-4 shrink-0 ${
                      mobileTab !== 'grill' && aboutToBurnCount > 0
                        ? 'text-[#DC2626]'
                        : mobileTab === 'grill'
                          ? 'text-[#FB923C]'
                          : 'text-[#C84B24]'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="truncate">
                    {mobileTab !== 'grill' && aboutToBurnCount > 0
                      ? `⚠️ ${aboutToBurnCount} cháy!`
                      : 'Bếp Than'}
                  </span>
                  <span
                    className={`inline-flex min-w-[22px] shrink-0 items-center justify-center rounded-full px-1.5 py-0.5 font-mono-num text-[11px] font-extrabold ${
                      aboutToBurnCount > 0 || burntCount > 0
                        ? 'bg-[#DC2626] text-white'
                        : readyPorkBadge > 0
                          ? 'bg-[#D97706] text-white'
                          : mobileTab === 'grill'
                            ? 'bg-[#3A3129] text-[#D6CBB8]'
                            : 'bg-[#EFE9DC] text-[#574C40]'
                    }`}
                    title={`Sườn vàng trên vỉ: ${goldenCount}, Sắp cháy: ${aboutToBurnCount}, Khay giữ nóng: ${warmingTrayCount}`}
                  >
                    {aboutToBurnCount > 0 && mobileTab !== 'grill' ? aboutToBurnCount : readyPorkBadge}
                  </span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={mobileTab === 'prep'}
                  onClick={() => setMobileTab('prep')}
                  className={`flex min-h-[48px] items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-bold transition-colors ${
                    mobileTab === 'prep'
                      ? 'bg-[#1F5E55] text-white shadow-xs'
                      : 'border border-[#D6CCB9] bg-white text-[#4A4036]'
                  }`}
                >
                  <Utensils className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">Lắp Dĩa</span>
                  <span
                    className={`inline-flex min-w-[22px] shrink-0 items-center justify-center rounded-full px-1.5 py-0.5 font-mono-num text-[11px] font-extrabold ${
                      waitingOrdersBadge > 0
                        ? mobileTab === 'prep'
                          ? 'bg-[#FCD34D] text-[#1C1815]'
                          : 'bg-[#C84B24] text-white'
                        : mobileTab === 'prep'
                          ? 'bg-[#174A43] text-[#A7F3D0]'
                          : 'bg-[#EFE9DC] text-[#574C40]'
                    }`}
                  >
                    {waitingOrdersBadge}
                  </span>
                </button>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden md:grid md:grid-cols-12 md:divide-x md:divide-[#D6CCB9] md:overflow-hidden lg:flex lg:flex-col lg:divide-x-0 lg:overflow-y-auto">
                <div
                  className={
                    mobileTab === 'grill'
                      ? 'block md:col-span-5 md:overflow-y-auto lg:block lg:overflow-visible'
                      : 'hidden md:col-span-5 md:block md:overflow-y-auto lg:block lg:overflow-visible'
                  }
                >
                  <GrillPanel />
                </div>
                <div
                  className={
                    mobileTab === 'prep'
                      ? 'flex min-h-full flex-col md:col-span-7 md:min-h-0 md:overflow-y-auto lg:min-h-0 lg:flex-1 lg:overflow-visible'
                      : 'hidden md:col-span-7 md:flex md:min-h-0 md:flex-col md:overflow-y-auto lg:flex lg:min-h-0 lg:flex-1 lg:flex-col lg:overflow-visible'
                  }
                >
                  <PrepStation />
                </div>
              </div>
            </>
          )}
        </aside>
      </div>

      {phase === 'PAUSED' && <PauseModal />}
      {phase === 'DAY_SUMMARY' && <DaySummaryModal />}
      {phase === 'GAME_OVER' && <GameOverModal />}
      <LevelUpModal />
      <TutorialOverlay />

      {/* Compact Non-Blocking Achievement Toasts at Top Corner */}
      {achievementToasts.length > 0 && (
        <div
          aria-live="polite"
          className="pointer-events-none fixed top-12 right-3 z-40 flex max-w-[300px] flex-col gap-1.5 md:top-16 md:right-4"
        >
          {achievementToasts.map((toast) => (
            <div
              key={toast.id}
              className="pointer-events-auto flex items-center justify-between gap-2 rounded-xl border border-[#FCD34D] bg-[#231D18]/95 px-3 py-2 text-xs text-[#F6F1E7] shadow-lg backdrop-blur-xs"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Trophy className="h-4 w-4 shrink-0 text-[#FCD34D]" aria-hidden="true" />
                <span className="truncate font-bold">
                  {toast.badge} {toast.title}
                </span>
              </div>
              <button
                type="button"
                onClick={() => dismissAchievementToast(toast.id)}
                className="shrink-0 rounded p-0.5 text-[#C7BAA5] hover:text-white"
                aria-label="Đóng thông báo thành tích"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
