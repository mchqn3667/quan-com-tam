import { useEffect, useRef } from 'react';
import { startCanvasEngine } from '../engine/gameLoop';
import { useGameStore } from '../store/useGameStore';
import { useIsCoarsePointer } from '../utils/device';

/**
 * Isolated HTML5 Canvas 2D host component.
 * Subscribes only to discrete shop dimensions and build overlay flags so 60fps simulation never re-renders React.
 */
export function ShopCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const gridWidth = useGameStore((s) => s.gridWidth);
  const gridHeight = useGameStore((s) => s.gridHeight);
  const phase = useGameStore((s) => s.phase);
  const buildMode = useGameStore((s) => s.buildMode);
  const isCoarsePointer = useIsCoarsePointer();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const controller = startCanvasEngine(canvas);
    return () => {
      controller.destroy();
    };
  }, []);

  return (
    <div
      data-tutorial-target="shop-canvas"
      className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#231D18] p-1.5 sm:p-3"
    >
      <div
        className="relative max-h-full w-full max-w-full overflow-hidden rounded-xl border border-[#45392F] bg-[#EFE6D5] shadow-lg"
        style={{ aspectRatio: `${gridWidth} / ${gridHeight}` }}
      >
        <canvas
          ref={canvasRef}
          className="block h-full w-full touch-none select-none"
          aria-label={`Mặt bằng quán Cơm Tấm Sài Gòn lưới ${gridWidth}x${gridHeight}`}
        />

        {phase === 'MORNING_PREP' && buildMode && (
          <div className="pointer-events-none absolute bottom-2 left-1/2 hidden -translate-x-1/2 rounded-full border border-[#45392F]/60 bg-[#1C1815]/85 px-3 py-1 text-[11px] font-medium text-[#F6F1E7] shadow-sm whitespace-nowrap backdrop-blur-xs md:block">
            {isCoarsePointer ? (
              <>
                Lưới {gridWidth}×{gridHeight} · Chạm chọn / Kéo dời trên mặt sàn · Dùng thanh nút Xoay / Đặt xuống
              </>
            ) : (
              <>
                Lưới {gridWidth}×{gridHeight} · Click chọn / Kéo di chuyển ·{' '}
                <span className="font-mono-num font-bold text-[#FCD34D]">R</span> xoay · Chuột phải /{' '}
                <span className="font-mono-num font-bold text-[#FCD34D]">Esc</span> hủy
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
