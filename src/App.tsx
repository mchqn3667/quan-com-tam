import { useEffect, useState } from 'react';
import { Flame, Utensils } from 'lucide-react';
import { BuildToolbar } from './components/BuildToolbar';
import { DaySummaryModal } from './components/DaySummaryModal';
import { GrillPanel } from './components/GrillPanel';
import { GameOverModal, PauseModal } from './components/PauseAndGameOverModal';
import { PrepStation } from './components/PrepStation';
import { ShopCanvas } from './components/ShopCanvas';
import { TitleScreen } from './components/TitleScreen';
import { TopHud } from './components/TopHud';
import { useGameStore } from './store/useGameStore';
import { loadGameFromStorage } from './utils/saveSystem';

export default function App() {
  const phase = useGameStore((s) => s.phase);
  const grills = useGameStore((s) => s.grills);
  const warmingTrayCount = useGameStore((s) => s.warmingTrayCount);
  const customers = useGameStore((s) => s.customers);
  const [mobileTab, setMobileTab] = useState<'grill' | 'prep'>('grill');

  const goldenCount = grills.filter((g) => g.status === 'golden').length;
  const burntCount = grills.filter((g) => g.status === 'burnt').length;
  const readyPorkBadge = goldenCount + warmingTrayCount;
  const waitingOrdersBadge = customers.filter(
    (c) => c.status === 'seated' && !c.inDelivery,
  ).length;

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
      <div className="h-screen supports-[height:100dvh]:h-dvh w-screen overflow-hidden">
        <TitleScreen />
      </div>
    );
  }

  return (
    <div className="flex h-screen supports-[height:100dvh]:h-dvh w-screen flex-col overflow-hidden bg-[#1C1815]">
      <TopHud />

      {/* Main 2-Zone Split: Cozy Saigon Dynamic Canvas (top on <768px / left on >=768px) + Control Panel */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden md:flex-row">
        <main className="min-h-[38%] flex-1 md:min-h-0">
          <ShopCanvas />
        </main>

        <aside
          aria-label={
            phase === 'MORNING_PREP'
              ? 'Bảng chuẩn bị và nâng cấp mặt bằng'
              : 'Bảng điều khiển bếp và lắp ráp'
          }
          className="flex h-[52%] min-h-0 w-full flex-col overflow-hidden border-t border-[#3A3129] bg-[#F6F2EA] md:h-auto md:w-[390px] md:shrink-0 md:border-t-0 md:border-l lg:w-[410px] xl:w-[430px]"
        >
          {phase === 'MORNING_PREP' ? (
            <BuildToolbar />
          ) : (
            <>
              {/* Mobile (< 768px) Quick-Switch Tabs with Count Badges */}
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
                  className={`flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-3 text-xs font-bold transition-colors ${
                    mobileTab === 'grill'
                      ? 'bg-[#27211D] text-white shadow-xs'
                      : 'border border-[#D6CCB9] bg-white text-[#4A4036]'
                  }`}
                >
                  <Flame
                    className={`h-4 w-4 ${
                      mobileTab === 'grill' ? 'text-[#FB923C]' : 'text-[#C84B24]'
                    }`}
                    aria-hidden="true"
                  />
                  <span>Bếp than</span>
                  <span
                    className={`inline-flex min-w-[22px] items-center justify-center rounded-full px-1.5 py-0.5 font-mono-num text-[11px] font-extrabold ${
                      burntCount > 0
                        ? 'bg-[#DC2626] text-white'
                        : readyPorkBadge > 0
                          ? 'bg-[#D97706] text-white'
                          : mobileTab === 'grill'
                            ? 'bg-[#3A3129] text-[#D6CBB8]'
                            : 'bg-[#EFE9DC] text-[#574C40]'
                    }`}
                    title={`Sườn vàng trên vỉ: ${goldenCount}, Khay giữ nóng: ${warmingTrayCount}`}
                  >
                    {readyPorkBadge}
                  </span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={mobileTab === 'prep'}
                  onClick={() => setMobileTab('prep')}
                  className={`flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-3 text-xs font-bold transition-colors ${
                    mobileTab === 'prep'
                      ? 'bg-[#1F5E55] text-white shadow-xs'
                      : 'border border-[#D6CCB9] bg-white text-[#4A4036]'
                  }`}
                >
                  <Utensils className="h-4 w-4" aria-hidden="true" />
                  <span>Trạm lắp ráp</span>
                  <span
                    className={`inline-flex min-w-[22px] items-center justify-center rounded-full px-1.5 py-0.5 font-mono-num text-[11px] font-extrabold ${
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

              <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden md:flex md:flex-col">
                <div className={mobileTab === 'grill' ? 'block' : 'hidden md:block'}>
                  <GrillPanel />
                </div>
                <div
                  className={
                    mobileTab === 'prep'
                      ? 'flex min-h-full flex-col md:min-h-0 md:flex-1'
                      : 'hidden md:flex md:min-h-0 md:flex-1 md:flex-col'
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
    </div>
  );
}
