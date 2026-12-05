import { useGameStore } from '../store/useGameStore';
import { HoverTarget, hitTestShop, renderShopCanvas } from './renderer';

export interface CanvasEngineController {
  destroy: () => void;
}

/**
 * Mounts an isolated 60fps requestAnimationFrame loop onto the provided <canvas>.
 * Reads directly from `useGameStore.getState()` so React NEVER re-renders at 60fps.
 */
export function startCanvasEngine(canvas: HTMLCanvasElement): CanvasEngineController {
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { destroy: () => {} };
  }

  let rafId = 0;
  let lastTimestamp = performance.now();
  let destroyed = false;
  let hoverTarget: HoverTarget = { kind: null, id: null };

  let logicalWidth = 960;
  let logicalHeight = 720;

  const resizeCanvas = () => {
    const parent = canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    logicalWidth = rect.width;
    logicalHeight = rect.height;

    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const getGridCoords = (clientX: number, clientY: number): { gx: number; gy: number } => {
    const rect = canvas.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    const state = useGameStore.getState();
    const tile = Math.min(logicalWidth / state.gridWidth, logicalHeight / state.gridHeight);
    const offsetX = (logicalWidth - tile * state.gridWidth) / 2;
    const offsetY = (logicalHeight - tile * state.gridHeight) / 2;
    return {
      gx: (px - offsetX) / tile,
      gy: (py - offsetY) / tile,
    };
  };

  const onPointerMove = (e: PointerEvent) => {
    const state = useGameStore.getState();
    if (state.phase !== 'PLAYING') {
      hoverTarget = { kind: null, id: null };
      canvas.style.cursor = 'default';
      return;
    }
    const { gx, gy } = getGridCoords(e.clientX, e.clientY);
    hoverTarget = hitTestShop(state, gx, gy);
    canvas.style.cursor = hoverTarget.kind ? 'pointer' : 'default';
  };

  const onPointerLeave = () => {
    hoverTarget = { kind: null, id: null };
    canvas.style.cursor = 'default';
  };

  const onPointerDown = (e: PointerEvent) => {
    const state = useGameStore.getState();
    if (state.phase !== 'PLAYING') return;
    const { gx, gy } = getGridCoords(e.clientX, e.clientY);
    const hit = hitTestShop(state, gx, gy);

    if (hit.kind === 'customer' && hit.id) {
      state.selectCustomer(hit.id);
    } else if (hit.kind === 'grill' && hit.id) {
      state.interactGrill(hit.id);
    } else if (hit.kind === 'trash') {
      state.clearAllBurntGrills();
    }
  };

  resizeCanvas();
  const resizeObserver = new ResizeObserver(resizeCanvas);
  if (canvas.parentElement) {
    resizeObserver.observe(canvas.parentElement);
  }
  window.addEventListener('resize', resizeCanvas);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerleave', onPointerLeave);
  canvas.addEventListener('pointerdown', onPointerDown);

  const tick = (now: number) => {
    if (destroyed) return;
    // Clamp dt to 50ms max so tab switches never cause simulation spikes
    const rawDt = Math.min(0.05, Math.max(0, (now - lastTimestamp) / 1000));
    lastTimestamp = now;

    const state = useGameStore.getState();
    if (state.phase === 'PLAYING') {
      state.stepSimulation(rawDt);
    }

    renderShopCanvas(ctx, logicalWidth, logicalHeight, useGameStore.getState(), hoverTarget);
    rafId = requestAnimationFrame(tick);
  };

  rafId = requestAnimationFrame(tick);

  return {
    destroy: () => {
      destroyed = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener('resize', resizeCanvas);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('pointerdown', onPointerDown);
    },
  };
}
