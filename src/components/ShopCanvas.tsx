import { useEffect, useRef } from 'react';
import { startCanvasEngine } from '../engine/gameLoop';

/**
 * Isolated HTML5 Canvas 2D host component.
 * Never subscribes to Zustand React selectors so React state updates never disturb the 60fps loop.
 */
export function ShopCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const controller = startCanvasEngine(canvas);
    return () => {
      controller.destroy();
    };
  }, []);

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#231D18] p-2 sm:p-3">
      <div className="relative aspect-[12/9] max-h-full w-full max-w-full overflow-hidden rounded-xl border border-[#45392F] bg-[#EFE6D5] shadow-lg">
        <canvas
          ref={canvasRef}
          className="block h-full w-full touch-none select-none"
          aria-label="Mặt bằng quán Cơm Tấm Sài Gòn lưới 12x9"
        />
      </div>
    </div>
  );
}
