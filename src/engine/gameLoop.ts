import { getRotatedDimensions } from '../data/furniture';
import { useGameStore } from '../store/useGameStore';
import { isCoarsePointerDevice } from '../utils/device';
import {
  BuildHoverState,
  HoverTarget,
  hitTestFurniture,
  hitTestShop,
  renderShopCanvas,
} from './renderer';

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
  let buildHover: BuildHoverState = { gx: -1, gy: -1, hoveredItemId: null };

  let dragCandidate: {
    id: string;
    startClientX: number;
    startClientY: number;
  } | null = null;
  let didDragMove = false;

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
    const px = ((clientX - rect.left) / Math.max(1, rect.width)) * logicalWidth;
    const py = ((clientY - rect.top) / Math.max(1, rect.height)) * logicalHeight;
    const state = useGameStore.getState();
    const tile = Math.min(logicalWidth / state.gridWidth, logicalHeight / state.gridHeight);
    const offsetX = (logicalWidth - tile * state.gridWidth) / 2;
    const offsetY = (logicalHeight - tile * state.gridHeight) / 2;
    return {
      gx: (px - offsetX) / tile,
      gy: (py - offsetY) / tile,
    };
  };

  const getEffectiveClientPoint = (
    e: PointerEvent,
    isBuildDraggingOrPlacing: boolean,
  ) => {
    const isTouchLike =
      e.pointerType === 'touch' ||
      e.pointerType === 'pen' ||
      isCoarsePointerDevice();
    return {
      clientX: e.clientX,
      // Shift Build Mode ghost preview 38px above finger on Phone & iPad touchscreens
      clientY: isTouchLike && isBuildDraggingOrPlacing ? e.clientY - 38 : e.clientY,
    };
  };

  const getMobileHitPaddingGrid = (e: PointerEvent): number => {
    const isTouchOrTablet =
      e.pointerType === 'touch' ||
      e.pointerType === 'pen' ||
      isCoarsePointerDevice() ||
      window.innerWidth < 1280;
    if (!isTouchOrTablet) return 0;
    const state = useGameStore.getState();
    const tile = Math.max(
      16,
      Math.min(logicalWidth / state.gridWidth, logicalHeight / state.gridHeight),
    );
    return 16 / tile;
  };

  const getPlacementCell = (gx: number, gy: number) => {
    const state = useGameStore.getState();
    const activeType = state.placingFurnitureId
      ? state.placingFurnitureId
      : state.movingFurnitureId
        ? state.furniture.find((f) => f.id === state.movingFurnitureId)?.type ?? null
        : null;
    const activeItem = state.movingFurnitureId
      ? state.furniture.find((f) => f.id === state.movingFurnitureId)
      : null;

    if (!activeType) {
      return { cx: Math.floor(gx), cy: Math.floor(gy) };
    }

    const { width, height } = getRotatedDimensions(
      activeType,
      state.buildRotation,
      activeItem?.isMainCounter,
    );
    // Offset slightly for multi-tile items so cursor sits comfortably near footprint center
    const cx = Math.floor(gx - (width - 1) * 0.35);
    const cy = Math.floor(gy - (height - 1) * 0.35);
    return { cx, cy };
  };

  const onPointerMove = (e: PointerEvent) => {
    const state = useGameStore.getState();

    if (state.phase === 'MORNING_PREP' && state.buildMode) {
      hoverTarget = { kind: null, id: null };

      // Initiate drag-to-move if pointer moved past threshold while pressing an existing item
      if (dragCandidate && !didDragMove && !state.movingFurnitureId && !state.placingFurnitureId) {
        const distPx = Math.hypot(
          e.clientX - dragCandidate.startClientX,
          e.clientY - dragCandidate.startClientY,
        );
        if (distPx > 8) {
          didDragMove = true;
          state.startMovingSelectedFurniture(dragCandidate.id);
        }
      }

      const latest = useGameStore.getState();
      const isActivePlaceOrMove = Boolean(
        latest.placingFurnitureId || latest.movingFurnitureId,
      );
      const eff = getEffectiveClientPoint(e, isActivePlaceOrMove);
      const { gx, gy } = getGridCoords(eff.clientX, eff.clientY);
      const { cx, cy } = getPlacementCell(gx, gy);
      const hitItem = !isActivePlaceOrMove ? hitTestFurniture(latest, gx, gy) : null;

      buildHover = {
        gx: cx,
        gy: cy,
        hoveredItemId: hitItem ? hitItem.id : null,
      };
      if (isActivePlaceOrMove) {
        latest.setBuildCursorCell({ gx: cx, gy: cy });
      }

      if (latest.movingFurnitureId) {
        canvas.style.cursor = 'grabbing';
      } else if (latest.placingFurnitureId) {
        canvas.style.cursor = 'crosshair';
      } else if (hitItem && !hitItem.locked) {
        canvas.style.cursor = 'grab';
      } else if (hitItem) {
        canvas.style.cursor = 'pointer';
      } else {
        canvas.style.cursor = 'default';
      }
      return;
    }

    buildHover = { gx: -1, gy: -1, hoveredItemId: null };
    const canInteractShop =
      state.phase === 'PLAYING' ||
      (state.phase === 'MORNING_PREP' && !state.buildMode);
    if (!canInteractShop) {
      hoverTarget = { kind: null, id: null };
      canvas.style.cursor = 'default';
      return;
    }

    const { gx, gy } = getGridCoords(e.clientX, e.clientY);
    hoverTarget = hitTestShop(state, gx, gy, getMobileHitPaddingGrid(e));
    canvas.style.cursor = hoverTarget.kind ? 'pointer' : 'default';
  };

  const onPointerLeave = () => {
    hoverTarget = { kind: null, id: null };
    buildHover = { gx: -1, gy: -1, hoveredItemId: null };
    dragCandidate = null;
    didDragMove = false;
    canvas.style.cursor = 'default';
  };

  const onPointerDown = (e: PointerEvent) => {
    const state = useGameStore.getState();

    if (state.phase === 'MORNING_PREP' && state.buildMode) {
      if (e.button === 2) {
        e.preventDefault();
        dragCandidate = null;
        didDragMove = false;
        state.cancelBuildAction();
        return;
      }
      if (e.button !== 0 && e.pointerType !== 'touch') return;

      const isActivePlaceOrMove = Boolean(
        state.placingFurnitureId || state.movingFurnitureId,
      );
      const eff = getEffectiveClientPoint(e, isActivePlaceOrMove);
      const { gx, gy } = getGridCoords(eff.clientX, eff.clientY);

      if (isActivePlaceOrMove) {
        const { cx, cy } = getPlacementCell(gx, gy);
        const isTouchLike =
          e.pointerType === 'touch' ||
          e.pointerType === 'pen' ||
          isCoarsePointerDevice();
        if (isTouchLike) {
          state.setBuildCursorCell({ gx: cx, gy: cy });
          buildHover = { gx: cx, gy: cy, hoveredItemId: null };
          dragCandidate = {
            id: state.movingFurnitureId ?? state.placingFurnitureId ?? 'place',
            startClientX: e.clientX,
            startClientY: e.clientY,
          };
          didDragMove = false;
        } else {
          state.placeOrMoveFurnitureAt(cx, cy);
          dragCandidate = null;
          didDragMove = false;
        }
        return;
      }

      const hitItem = hitTestFurniture(state, gx, gy);
      if (hitItem) {
        state.selectPlacedFurniture(hitItem.id);
        if (!hitItem.locked && hitItem.type !== 'door') {
          dragCandidate = {
            id: hitItem.id,
            startClientX: e.clientX,
            startClientY: e.clientY,
          };
          didDragMove = false;
        }
      } else {
        state.selectPlacedFurniture(null);
      }
      return;
    }

    const canInteractShop =
      state.phase === 'PLAYING' ||
      (state.phase === 'MORNING_PREP' && !state.buildMode);
    if (!canInteractShop) return;
    const { gx, gy } = getGridCoords(e.clientX, e.clientY);
    const hit = hitTestShop(state, gx, gy, getMobileHitPaddingGrid(e));

    if (state.phase === 'MORNING_PREP') {
      if (hit.kind === 'cat' && hit.id) {
        state.petCat(hit.id);
      } else if (hit.kind === 'dog') {
        state.petFatDog();
      }
      return;
    }

    if (hit.kind === 'customer' && hit.id) {
      if (
        state.tutorialActive &&
        state.tutorialStep === 4 &&
        state.selectedCustomerId === hit.id
      ) {
        state.serveSelectedCustomer();
      } else {
        state.selectCustomer(hit.id);
      }
    } else if (hit.kind === 'dirty_table' && hit.id) {
      state.cleanTable(hit.id);
    } else if (hit.kind === 'grill' && hit.id) {
      state.interactGrill(hit.id);
    } else if (hit.kind === 'trash') {
      state.clearAllBurntGrills();
    } else if (hit.kind === 'cat' && hit.id) {
      state.petCat(hit.id);
    } else if (hit.kind === 'dog') {
      state.petFatDog();
    }
  };

  const onPointerUp = (e: PointerEvent) => {
    const state = useGameStore.getState();
    if (state.phase === 'MORNING_PREP' && state.buildMode) {
      const isTouchLike =
        e.pointerType === 'touch' ||
        e.pointerType === 'pen' ||
        isCoarsePointerDevice();
      if (didDragMove && state.movingFurnitureId) {
        const eff = getEffectiveClientPoint(e, true);
        const { gx, gy } = getGridCoords(eff.clientX, eff.clientY);
        const { cx, cy } = getPlacementCell(gx, gy);
        state.placeOrMoveFurnitureAt(cx, cy);
      } else if (
        isTouchLike &&
        didDragMove &&
        state.placingFurnitureId
      ) {
        const eff = getEffectiveClientPoint(e, true);
        const { gx, gy } = getGridCoords(eff.clientX, eff.clientY);
        const { cx, cy } = getPlacementCell(gx, gy);
        state.placeOrMoveFurnitureAt(cx, cy);
      }
    }
    dragCandidate = null;
    didDragMove = false;
  };

  const onContextMenu = (e: MouseEvent) => {
    const state = useGameStore.getState();
    if (state.phase === 'MORNING_PREP' && state.buildMode) {
      e.preventDefault();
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
  window.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('contextmenu', onContextMenu);

  const tick = (now: number) => {
    if (destroyed) return;
    // Clamp dt to 50ms max so tab switches never cause simulation spikes
    const rawDt = Math.min(0.05, Math.max(0, (now - lastTimestamp) / 1000));
    lastTimestamp = now;

    const state = useGameStore.getState();
    if (state.phase === 'PLAYING' || state.phase === 'MORNING_PREP') {
      state.stepSimulation(rawDt);
    }

    renderShopCanvas(
      ctx,
      logicalWidth,
      logicalHeight,
      useGameStore.getState(),
      hoverTarget,
      buildHover,
    );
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
      window.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('contextmenu', onContextMenu);
    },
  };
}
