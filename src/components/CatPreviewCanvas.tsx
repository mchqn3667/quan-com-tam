import { useEffect, useRef } from 'react';
import type { EquippedCatOutfit } from '../data/catOutfits';
import { CatExpression, drawCuteCat } from '../engine/catRenderer';
import { soundEngine } from '../engine/sound';
import { CAT_PET_LINES, StaffRole } from '../engine/staffAI';

interface PreviewParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  kind: 'heart' | 'petal';
  color: string;
}

interface CatPreviewCanvasProps {
  skinId?: string | null;
  equippedOutfit?: Partial<EquippedCatOutfit> | null;
  roleVariant?: 'owner' | StaffRole | 'preview';
  size?: number;
  animated?: boolean;
  expression?: CatExpression;
  interactivePet?: boolean;
  onPet?: (quote: string) => void;
  className?: string;
}

/**
 * Renders a Chiikawa × Cats & Soup cat using `drawCuteCat`.
 * When `interactivePet` is enabled, tapping/clicking pets the cat with bounce,
 * `love` expression, floating pink hearts/petals, and "Meow~" Web Audio!
 */
export function CatPreviewCanvas({
  skinId = 'orange-tabby',
  equippedOutfit,
  roleVariant = 'preview',
  size = 64,
  animated = false,
  expression = 'normal',
  interactivePet = false,
  onPet,
  className = '',
}: CatPreviewCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const petStateRef = useRef<{
    loveUntil: number;
    bounceStart: number;
    particles: PreviewParticle[];
  }>({
    loveUntil: 0,
    bounceStart: 0,
    particles: [],
  });

  const triggerPreviewPet = () => {
    if (!interactivePet) return;
    const now = performance.now();
    soundEngine.playCatMeow(1.04);
    const burst: PreviewParticle[] = [];
    for (let i = 0; i < 8; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
      const spd = 22 + Math.random() * 26;
      burst.push({
        x: size / 2 + (Math.random() - 0.5) * size * 0.24,
        y: size * 0.44,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 10,
        life: 0,
        maxLife: 0.75 + Math.random() * 0.4,
        size: Math.max(3.5, size * 0.048),
        kind: i % 2 === 0 ? 'heart' : 'petal',
        color: i % 2 === 0 ? '#FF7597' : '#F9A8D4',
      });
    }
    petStateRef.current = {
      loveUntil: now + 2500,
      bounceStart: now,
      particles: [...petStateRef.current.particles, ...burst].slice(-18),
    };
    if (onPet) {
      const quote =
        CAT_PET_LINES[Math.floor(Math.random() * CAT_PET_LINES.length)];
      onPet(quote);
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);

    let lastNow = performance.now();

    const drawFrame = (nowMs: number, tSec: number) => {
      const dt = Math.min(0.05, Math.max(0, (nowMs - lastNow) / 1000));
      lastNow = nowMs;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);

      const ps = petStateRef.current;
      const isInLove = nowMs < ps.loveUntil;
      const bounceElapsed = (nowMs - ps.bounceStart) / 480;
      const petBounce =
        ps.bounceStart > 0 && bounceElapsed < 1 ? Math.max(0, 1 - bounceElapsed) : 0;

      // Soft pastel cream halo (glows warm blush pink when petted!)
      ctx.fillStyle = isInLove ? '#FFF0F5' : '#FAF4E8';
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, size * 0.46, 0, Math.PI * 2);
      ctx.fill();

      drawCuteCat(ctx, {
        cx: size / 2,
        cy: size * 0.64,
        scale: size * 0.255,
        skinId,
        equippedOutfit,
        roleVariant,
        ambientTime: tSec,
        isWalking: false,
        expression: isInLove ? 'love' : expression,
        petBounce,
        showShadow: true,
      });

      // Animate floating hearts & sakura petals inside preview
      if (ps.particles.length > 0) {
        for (let i = ps.particles.length - 1; i >= 0; i--) {
          const p = ps.particles[i];
          p.life += dt;
          if (p.life >= p.maxLife) {
            ps.particles.splice(i, 1);
            continue;
          }
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          const prog = p.life / p.maxLife;
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - prog);
          ctx.translate(p.x, p.y);
          ctx.fillStyle = p.color;
          if (p.kind === 'heart') {
            const s = p.size;
            ctx.beginPath();
            ctx.moveTo(0, s * 0.35);
            ctx.bezierCurveTo(-s * 1.05, -s * 0.4, -s * 0.55, -s * 1.15, 0, -s * 0.38);
            ctx.bezierCurveTo(s * 0.55, -s * 1.15, s * 1.05, -s * 0.4, 0, s * 0.35);
            ctx.closePath();
            ctx.fill();
          } else {
            ctx.rotate(prog * 3);
            ctx.beginPath();
            ctx.ellipse(0, 0, p.size * 0.95, p.size * 0.55, 0.3, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }
    };

    if (!animated && !interactivePet) {
      drawFrame(lastNow, 0.6);
      return;
    }

    let rafId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      drawFrame(now, (now - start) / 1000);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [
    skinId,
    equippedOutfit?.hat,
    equippedOutfit?.outfit,
    equippedOutfit?.accessory,
    roleVariant,
    size,
    animated,
    interactivePet,
    expression,
  ]);

  if (interactivePet) {
    return (
      <canvas
        ref={canvasRef}
        role="button"
        tabIndex={0}
        aria-label="Chạm để vuốt ve thử mèo"
        onClick={triggerPreviewPet}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            triggerPreviewPet();
          }
        }}
        style={{ width: size, height: size }}
        className={`block shrink-0 cursor-pointer select-none transition-transform active:scale-95 ${className}`}
      />
    );
  }

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className={`block shrink-0 ${className}`}
      aria-hidden="true"
    />
  );
}
