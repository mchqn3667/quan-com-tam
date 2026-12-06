import { useEffect, useRef } from 'react';
import { CatExpression, drawCuteCat } from '../engine/catRenderer';
import { StaffRole } from '../engine/staffAI';

interface CatPreviewCanvasProps {
  skinId?: string | null;
  roleVariant?: 'owner' | StaffRole | 'preview';
  size?: number;
  animated?: boolean;
  expression?: CatExpression;
  className?: string;
}

/**
 * Renders a Chibi Mochi cat using the exact shared Canvas 2D renderer (`drawCuteCat`).
 * Set `animated` for smooth breathing, blinking and twinkling in live preview banners.
 */
export function CatPreviewCanvas({
  skinId = 'orange-tabby',
  roleVariant = 'preview',
  size = 64,
  animated = false,
  expression = 'normal',
  className = '',
}: CatPreviewCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);

    const drawFrame = (tSec: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);

      // Soft warm cream circular halo behind the chibi cat
      ctx.fillStyle = '#FAF4E8';
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, size * 0.46, 0, Math.PI * 2);
      ctx.fill();

      drawCuteCat(ctx, {
        cx: size / 2,
        cy: size * 0.62,
        scale: size * 0.255,
        skinId,
        roleVariant,
        ambientTime: tSec,
        isWalking: false,
        expression,
        showShadow: true,
      });
    };

    if (!animated) {
      drawFrame(0.6);
      return;
    }

    let rafId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      drawFrame((now - start) / 1000);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [skinId, roleVariant, size, animated, expression]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className={`block shrink-0 ${className}`}
      aria-hidden="true"
    />
  );
}
