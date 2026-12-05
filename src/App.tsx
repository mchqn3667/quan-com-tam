import { useEffect } from 'react';
import { BuildToolbar } from './components/BuildToolbar';
import { DaySummaryModal } from './components/DaySummaryModal';
import { GrillPanel } from './components/GrillPanel';
import { GameOverModal, PauseModal } from './components/PauseAndGameOverModal';
import { PrepStation } from './components/PrepStation';
import { ShopCanvas } from './components/ShopCanvas';
import { TitleScreen } from './components/TitleScreen';
import { TopHud } from './components/TopHud';
import { useGameStore } from './store/useGameStore';

export default function App() {
  const phase = useGameStore((s) => s.phase);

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
          state.startGame();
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
      <div className="h-screen w-screen overflow-hidden">
        <TitleScreen />
      </div>
    );
  }

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#1C1815]">
      <TopHud />

      {/* Main 2-Zone Split: Cozy Saigon Dynamic Canvas (left) + Build / Operations Panel (right) */}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <main className="min-h-[340px] flex-1 lg:min-h-0">
          <ShopCanvas />
        </main>

        <aside
          aria-label={
            phase === 'MORNING_PREP'
              ? 'Bảng chuẩn bị và nâng cấp mặt bằng'
              : 'Bảng điều khiển bếp và lắp ráp'
          }
          className="flex max-h-[48vh] w-full flex-col border-t border-[#3A3129] bg-[#F6F2EA] lg:max-h-none lg:w-[410px] lg:shrink-0 lg:border-t-0 lg:border-l xl:w-[430px]"
        >
          {phase === 'MORNING_PREP' ? (
            <BuildToolbar />
          ) : (
            <>
              <GrillPanel />
              <PrepStation />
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
