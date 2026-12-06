import { getCatSkin } from '../data/catSkins';
import { DRINK_CATALOG, MenuItemId } from '../data/menu';
import type { StaffRole } from './staffAI';

export type CatExpression = 'normal' | 'happy' | 'focused';

export interface DrawCuteCatOptions {
  /** Center X in canvas pixels */
  cx: number;
  /** Center/feet anchor Y in canvas pixels */
  cy: number;
  /** Character radius/scale factor in pixels (e.g. tile * 0.34 or previewSize * 0.25) */
  scale: number;
  skinId?: string | null;
  roleVariant?: 'owner' | StaffRole | 'preview';
  ambientTime: number;
  walkPhase?: number;
  isWalking?: boolean;
  expression?: CatExpression;
  /** Optional role work animations */
  isGrilling?: boolean;
  isCleaning?: boolean;
  carryingItems?: MenuItemId[] | null;
  carryingDrink?: string | null;
  /** Optional progress bar (0..1) and bottom name label */
  workProgress?: number;
  label?: string;
  labelColor?: string;
  showShadow?: boolean;
}

const OUTLINE_BROWN = '#4A3525';

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawMiniSparkle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x + r * 0.18, y - r * 0.18, x + r, y);
  ctx.quadraticCurveTo(x + r * 0.18, y + r * 0.18, x, y + r);
  ctx.quadraticCurveTo(x - r * 0.18, y + r * 0.18, x - r, y);
  ctx.quadraticCurveTo(x - r * 0.18, y - r * 0.18, x, y - r);
  ctx.closePath();
  ctx.fill();
}

function drawMiniCarriedPlate(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  pr: number,
  items: MenuItemId[],
) {
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(px, py, pr, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = OUTLINE_BROWN;
  ctx.lineWidth = Math.max(1.2, pr * 0.12);
  ctx.stroke();

  ctx.fillStyle = '#FAF6EE';
  ctx.beginPath();
  ctx.arc(px - pr * 0.1, py + pr * 0.08, pr * 0.5, 0, Math.PI * 2);
  ctx.fill();

  if (items.includes('suon')) {
    ctx.fillStyle = '#B94E1E';
    ctx.beginPath();
    ctx.ellipse(px + pr * 0.22, py - pr * 0.1, pr * 0.4, pr * 0.25, -0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  if (items.includes('opla')) {
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(px - pr * 0.1, py + pr * 0.28, pr * 0.16, 0, Math.PI * 2);
    ctx.fill();
  }
  if (items.includes('bi')) {
    ctx.fillStyle = '#D9A76A';
    ctx.beginPath();
    ctx.arc(px - pr * 0.34, py - pr * 0.24, pr * 0.18, 0, Math.PI * 2);
    ctx.fill();
  }
  if (items.includes('cha')) {
    ctx.fillStyle = '#E5A93B';
    ctx.fillRect(px - pr * 0.14, py - pr * 0.44, pr * 0.28, pr * 0.2);
  }
}

/**
 * Shared Chibi Mochi Cat Renderer (Cats & Soup / Sanrio style).
 * Used identically on both the 60fps shop Canvas and animated UI preview canvases.
 */
export function drawCuteCat(
  ctx: CanvasRenderingContext2D,
  opts: DrawCuteCatOptions,
) {
  const {
    cx,
    cy,
    scale: r,
    skinId,
    roleVariant = 'preview',
    ambientTime,
    walkPhase = 0,
    isWalking = false,
    expression = 'normal',
    isGrilling = false,
    isCleaning = false,
    carryingItems = null,
    carryingDrink = null,
    workProgress = 0,
    label,
    labelColor = '#4A3525',
    showShadow = true,
  } = opts;

  const skin = getCatSkin(skinId);
  const strokeW = Math.max(1.8, Math.min(2.6, r * 0.13));
  const phaseMult = skin.bounceSpeedMult ?? 1;
  const effWalk = walkPhase * phaseMult;

  // Squash & Stretch idle breathing + energetic bouncy hop when walking
  const idleBreath = Math.sin(ambientTime * 3.1 + r * 0.1);
  const hopY = isWalking ? Math.abs(Math.sin(effWalk)) * r * 0.28 : 0;
  const tiltRad = isWalking ? Math.sin(effWalk) * (Math.PI / 45) : 0; // ~ ±4° tilt
  const squashX = isWalking ? 1 + Math.cos(effWalk * 2) * 0.035 : 1 + idleBreath * 0.025;
  const squashY = isWalking ? 1 - Math.cos(effWalk * 2) * 0.035 : 1 - idleBreath * 0.025;

  const baseAnchorY = cy - hopY;

  if (showShadow) {
    ctx.fillStyle = 'rgba(74, 53, 37, 0.2)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + r * 0.96, r * (isWalking ? 0.85 : 0.98), r * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.translate(cx, baseAnchorY);
  ctx.rotate(tiltRad);
  ctx.scale(squashX, squashY);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Trailing dust-paw motes when sprinting fast on Canvas
  if (isWalking && roleVariant !== 'preview') {
    const puffAlpha = 0.28 + 0.18 * Math.sin(effWalk * 2);
    ctx.fillStyle = `rgba(255, 248, 235, ${puffAlpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(-r * 0.85, r * 0.85, r * 0.16, 0, Math.PI * 2);
    ctx.arc(-r * 1.15, r * 0.78, r * 0.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // 1) Expressive Curving Cat Tail
  const tailWave = Math.sin(ambientTime * (isWalking ? 9 : 4.2) + effWalk) * 0.38;
  ctx.save();
  ctx.translate(-r * 0.62, r * 0.54);
  ctx.rotate(tailWave);
  ctx.strokeStyle = OUTLINE_BROWN;
  ctx.lineWidth = (skin.slenderTail ? r * 0.24 : r * 0.34) + strokeW * 1.25;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-r * 0.66, -r * 0.24, -r * 0.48, -r * 0.8);
  ctx.stroke();

  ctx.strokeStyle = skin.pointColor ?? skin.furColor;
  ctx.lineWidth = skin.slenderTail ? r * 0.24 : r * 0.34;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-r * 0.66, -r * 0.24, -r * 0.48, -r * 0.8);
  ctx.stroke();
  ctx.restore();

  // 2) Small Round Chibi Body + Short Nub Paws
  const bodyRx = r * 0.78;
  const bodyRy = skin.shortLegs ? r * 0.64 : r * 0.68;
  const bodyY = r * 0.36;

  // Short nub feet ("nub paws", ultra short for Munchkin)
  const pawStep = isWalking ? Math.sin(effWalk) * r * 0.16 : 0;
  const pawRy = skin.shortLegs ? r * 0.15 : r * 0.22;
  const pawY = skin.shortLegs ? r * 0.85 : r * 0.86;
  const pawColor = skin.pointColor ?? (skin.pattern === 'tuxedo' ? '#FFFFFF' : skin.furColor);
  for (const [px, off] of [
    [-r * 0.36, pawStep],
    [r * 0.36, -pawStep],
  ]) {
    ctx.fillStyle = pawColor;
    ctx.beginPath();
    ctx.ellipse(px, pawY + off, r * 0.22, pawRy, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = OUTLINE_BROWN;
    ctx.lineWidth = strokeW * 0.88;
    ctx.stroke();
  }

  // Round mochi torso
  ctx.fillStyle = skin.furColor;
  ctx.beginPath();
  ctx.ellipse(0, bodyY, bodyRx, bodyRy, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = OUTLINE_BROWN;
  ctx.lineWidth = strokeW;
  ctx.stroke();

  // Back/belly breed patterns
  if (skin.pattern === 'cow') {
    ctx.fillStyle = skin.secondaryColor;
    ctx.beginPath();
    ctx.ellipse(-r * 0.36, bodyY + r * 0.08, r * 0.28, r * 0.24, -0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (skin.pattern === 'calico') {
    ctx.fillStyle = skin.secondaryColor;
    ctx.beginPath();
    ctx.arc(-r * 0.34, bodyY + r * 0.08, r * 0.26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = skin.pointColor ?? '#4A3525';
    ctx.beginPath();
    ctx.arc(r * 0.38, bodyY + r * 0.18, r * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft cream/white belly patch
  ctx.fillStyle = skin.bellyColor;
  ctx.beginPath();
  ctx.ellipse(0, bodyY + r * 0.12, r * 0.44, r * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();

  // Role torso uniform (Apron / Chef Scarf / Waiter Bow Tie / Khăn Rằn)
  if (roleVariant === 'assistant_chef') {
    ctx.fillStyle = '#57534E';
    roundRectPath(ctx, -r * 0.52, bodyY - r * 0.22, r * 1.04, r * 0.68, 4);
    ctx.fill();
    ctx.strokeStyle = OUTLINE_BROWN;
    ctx.lineWidth = strokeW * 0.75;
    ctx.stroke();
  }

  // Fluffy Chest Ruff (Ragdoll & Odd-Eye Angora)
  if (skin.hasFluffyRuff) {
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = OUTLINE_BROWN;
    ctx.lineWidth = strokeW * 0.8;
    for (const [fx, fy, fr] of [
      [-r * 0.42, r * 0.02, r * 0.24],
      [0, r * 0.08, r * 0.28],
      [r * 0.42, r * 0.02, r * 0.24],
    ]) {
      ctx.beginPath();
      ctx.arc(fx, fy, fr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // Smooth over inner strokes inside ruff
    ctx.beginPath();
    ctx.ellipse(0, r * 0.02, r * 0.55, r * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Neck accessories (neatly tucked under chin, never hiding face!)
  if (roleVariant === 'owner') {
    ctx.fillStyle = '#DC2626';
    roundRectPath(ctx, -r * 0.48, -r * 0.05, r * 0.96, r * 0.21, 3);
    ctx.fill();
    ctx.strokeStyle = OUTLINE_BROWN;
    ctx.lineWidth = strokeW * 0.7;
    ctx.stroke();
  } else if (roleVariant === 'waiter') {
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.moveTo(0, r * 0.06);
    ctx.lineTo(-r * 0.25, -r * 0.05);
    ctx.lineTo(-r * 0.25, r * 0.17);
    ctx.closePath();
    ctx.moveTo(0, r * 0.06);
    ctx.lineTo(r * 0.25, -r * 0.05);
    ctx.lineTo(r * 0.25, r * 0.17);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = OUTLINE_BROWN;
    ctx.lineWidth = strokeW * 0.65;
    ctx.stroke();
  } else if (roleVariant === 'janitor') {
    // Khăn rằn Nam Bộ checkered neck bandana
    roundRectPath(ctx, -r * 0.5, -r * 0.06, r * 1.0, r * 0.22, 3);
    ctx.fillStyle = '#29221C';
    ctx.fill();
    ctx.fillStyle = '#FAF6EE';
    for (let k = -2; k <= 2; k += 2) {
      ctx.fillRect(k * r * 0.15 - r * 0.05, -r * 0.03, r * 0.11, r * 0.16);
    }
    ctx.strokeStyle = OUTLINE_BROWN;
    ctx.lineWidth = strokeW * 0.65;
    ctx.stroke();
  }

  // 3) Plump Chibi Mochi Head (`headWidth > headHeight` bao silhouette + chubby cheeks)
  const headY = -r * 0.44;
  const headRx = r * 0.96 * skin.cheeksScale;
  const headRy = r * 0.74;

  // Draw Ears BEFORE Head (unless folded ears overlap gently on top)
  const drawNormalOrFluffyEars = () => {
    const leftEarColor =
      skin.pattern === 'calico'
        ? skin.secondaryColor
        : skin.pointColor ?? skin.furColor;
    const rightEarColor =
      skin.pattern === 'calico'
        ? skin.pointColor ?? skin.furColor
        : skin.pattern === 'cow'
          ? skin.secondaryColor
          : skin.pointColor ?? skin.furColor;

    for (const [side, eColor] of [
      [-1, leftEarColor],
      [1, rightEarColor],
    ] as const) {
      ctx.fillStyle = eColor;
      ctx.beginPath();
      ctx.moveTo(side * r * 0.34, headY - headRy * 0.62);
      ctx.quadraticCurveTo(
        side * r * 0.86,
        headY - headRy * 1.24,
        side * r * 0.88,
        headY - headRy * 0.16,
      );
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = OUTLINE_BROWN;
      ctx.lineWidth = strokeW * 0.95;
      ctx.stroke();

      // Fluffy tip tufts for Ragdoll & Angora
      if (skin.earStyle === 'fluffy') {
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(side * r * 0.68, headY - headRy * 0.72, r * 0.13, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#FBCFE8';
        ctx.beginPath();
        ctx.moveTo(side * r * 0.46, headY - headRy * 0.58);
        ctx.quadraticCurveTo(
          side * r * 0.76,
          headY - headRy * 0.96,
          side * r * 0.76,
          headY - headRy * 0.28,
        );
        ctx.closePath();
        ctx.fill();
      }
    }
  };

  if (skin.earStyle !== 'folded') {
    drawNormalOrFluffyEars();
  }

  // Chubby bao-bun head contour (slightly wider lower cheeks!)
  ctx.fillStyle = skin.furColor;
  ctx.beginPath();
  ctx.moveTo(0, headY - headRy);
  ctx.bezierCurveTo(
    headRx * 0.75,
    headY - headRy,
    headRx * 1.04,
    headY - headRy * 0.2,
    headRx * 0.96,
    headY + headRy * 0.4,
  );
  ctx.bezierCurveTo(
    headRx * 0.88,
    headY + headRy * 0.98,
    headRx * 0.35,
    headY + headRy,
    0,
    headY + headRy,
  );
  ctx.bezierCurveTo(
    -headRx * 0.35,
    headY + headRy,
    -headRx * 0.88,
    headY + headRy * 0.98,
    -headRx * 0.96,
    headY + headRy * 0.4,
  );
  ctx.bezierCurveTo(
    -headRx * 1.04,
    headY - headRy * 0.2,
    -headRx * 0.75,
    headY - headRy,
    0,
    headY - headRy,
  );
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = OUTLINE_BROWN;
  ctx.lineWidth = strokeW;
  ctx.stroke();

  // Head Breed Markings (NEVER generic solid fill!)
  if (skin.pattern === 'tabby') {
    // Classic M forehead stripe
    ctx.strokeStyle = skin.stripeColor ?? '#B8541A';
    ctx.lineWidth = Math.max(1.5, strokeW * 0.78);
    ctx.beginPath();
    ctx.moveTo(-r * 0.24, headY - headRy * 0.56);
    ctx.lineTo(-r * 0.12, headY - headRy * 0.82);
    ctx.lineTo(0, headY - headRy * 0.62);
    ctx.lineTo(r * 0.12, headY - headRy * 0.82);
    ctx.lineTo(r * 0.24, headY - headRy * 0.56);
    ctx.stroke();
  } else if (skin.pattern === 'calico') {
    ctx.fillStyle = skin.secondaryColor;
    ctx.beginPath();
    ctx.ellipse(-r * 0.55, headY - headRy * 0.36, r * 0.34, r * 0.26, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = skin.pointColor ?? '#4A3525';
    ctx.beginPath();
    ctx.ellipse(r * 0.56, headY - headRy * 0.42, r * 0.28, r * 0.22, 0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (skin.pattern === 'tuxedo') {
    // Inverted white 'V' mask across muzzle & cheeks
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(0, headY - r * 0.16);
    ctx.lineTo(r * 0.68, headY + headRy * 0.86);
    ctx.quadraticCurveTo(0, headY + headRy * 1.02, -r * 0.68, headY + headRy * 0.86);
    ctx.closePath();
    ctx.fill();
  } else if (skin.pattern === 'cow') {
    // Asymmetric eye spot + top blotch
    ctx.fillStyle = skin.secondaryColor;
    ctx.beginPath();
    ctx.ellipse(-r * 0.42, headY - r * 0.04, r * 0.3, r * 0.24, -0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (skin.pattern === 'siamese') {
    // Warm chocolate point oval mask around nose/eyes
    ctx.fillStyle = skin.pointColor ?? '#5C3A28';
    ctx.beginPath();
    ctx.ellipse(0, headY + r * 0.06, r * 0.52, r * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (skin.pattern === 'ragdoll') {
    // Smoky gray mask framing white inverted V muzzle
    ctx.fillStyle = skin.pointColor ?? '#6E6765';
    ctx.beginPath();
    ctx.ellipse(-r * 0.48, headY - r * 0.12, r * 0.36, r * 0.28, -0.2, 0, Math.PI * 2);
    ctx.ellipse(r * 0.48, headY - r * 0.12, r * 0.36, r * 0.28, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Folded Ears drawn gently overlapping upper side temples (Scottish Fold)
  if (skin.earStyle === 'folded') {
    for (const side of [-1, 1]) {
      ctx.fillStyle = skin.furColor;
      ctx.beginPath();
      ctx.moveTo(side * r * 0.42, headY - headRy * 0.85);
      ctx.quadraticCurveTo(
        side * r * 1.05,
        headY - headRy * 0.8,
        side * r * 0.94,
        headY - headRy * 0.08,
      );
      ctx.quadraticCurveTo(
        side * r * 0.62,
        headY - headRy * 0.26,
        side * r * 0.42,
        headY - headRy * 0.85,
      );
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = OUTLINE_BROWN;
      ctx.lineWidth = strokeW * 0.92;
      ctx.stroke();
    }
  }

  // 4) Sparkly Chibi Eyes (with Dual White Highlights, Auto-Blink & Action Expressions)
  const eyeY = headY + r * 0.02;
  const eyeX = r * 0.36;
  const eyeR = r * 0.165;
  const blinkPhase = (ambientTime + (roleVariant === 'owner' ? 0.4 : 1.5)) % 3.4;
  const isBlinking = blinkPhase > 3.25;

  const isDarkFace =
    skin.id === 'bombay' || skin.id === 'siamese' || skin.id === 'tuxedo';

  if (expression === 'happy') {
    // Joyful curved '^ ^' eyes!
    ctx.strokeStyle = skin.id === 'bombay' ? '#FACC15' : isDarkFace ? '#FFFFFF' : OUTLINE_BROWN;
    ctx.lineWidth = Math.max(1.8, strokeW * 0.95);
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(side * eyeX, eyeY + eyeR * 0.35, eyeR * 0.9, Math.PI + 0.35, -0.35);
      ctx.stroke();
    }
  } else if (isBlinking) {
    ctx.strokeStyle = isDarkFace ? '#FDE68A' : OUTLINE_BROWN;
    ctx.lineWidth = Math.max(1.6, strokeW * 0.85);
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * eyeX - eyeR * 0.85, eyeY);
      ctx.quadraticCurveTo(side * eyeX, eyeY + eyeR * 0.35, side * eyeX + eyeR * 0.85, eyeY);
      ctx.stroke();
    }
  } else {
    const leftEyeCol = skin.eyeColor;
    const rightEyeCol = skin.rightEyeColor ?? skin.eyeColor;

    for (const [side, col] of [
      [-1, leftEyeCol],
      [1, rightEyeCol],
    ] as const) {
      const ex = side * eyeX;
      // Outer colored iris + dark pupil depth
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(ex, eyeY, eyeR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#1C1410';
      ctx.beginPath();
      ctx.arc(ex, eyeY, eyeR * 0.66, 0, Math.PI * 2);
      ctx.fill();

      // Two sparkling white highlights (large top-left + small bottom-right)
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex - eyeR * 0.34, eyeY - eyeR * 0.34, eyeR * 0.35, 0, Math.PI * 2);
      ctx.arc(ex + eyeR * 0.32, eyeY + eyeR * 0.32, eyeR * 0.17, 0, Math.PI * 2);
      ctx.fill();

      // Slight focused brow slant when rushing
      if (expression === 'focused') {
        ctx.strokeStyle = OUTLINE_BROWN;
        ctx.lineWidth = strokeW * 0.7;
        ctx.beginPath();
        ctx.moveTo(ex - side * eyeR, eyeY - eyeR * 1.15);
        ctx.lineTo(ex + side * eyeR * 0.7, eyeY - eyeR * 0.8);
        ctx.stroke();
      }
    }
  }

  // 5) Pastel Pink Blush Ovals right under eyes
  ctx.fillStyle = 'rgba(255, 138, 152, 0.55)';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(side * (eyeX + r * 0.16), eyeY + r * 0.22, r * 0.19, r * 0.105, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tiny Pink Triangle Nose + Cute 'ω' (:3) Mouth
  const noseY = headY + r * 0.2;
  ctx.fillStyle = '#FF8FA3';
  ctx.beginPath();
  ctx.moveTo(0, noseY + r * 0.06);
  ctx.lineTo(-r * 0.075, noseY - r * 0.04);
  ctx.lineTo(r * 0.075, noseY - r * 0.04);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = skin.id === 'bombay' || skin.id === 'siamese' ? '#FCE7F3' : OUTLINE_BROWN;
  ctx.lineWidth = Math.max(1.3, strokeW * 0.7);
  ctx.beginPath();
  ctx.arc(-r * 0.095, noseY + r * 0.1, r * 0.095, 0.1, Math.PI - 0.1);
  ctx.arc(r * 0.095, noseY + r * 0.1, r * 0.095, 0.1, Math.PI - 0.1);
  ctx.stroke();

  // Two short neat whiskers per side
  ctx.strokeStyle = skin.id === 'bombay' ? '#9CA3AF' : '#8A6F5A';
  ctx.lineWidth = Math.max(1.0, r * 0.055);
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * r * 0.62, headY + r * 0.14);
    ctx.lineTo(side * r * 0.94, headY + r * 0.07);
    ctx.moveTo(side * r * 0.62, headY + r * 0.26);
    ctx.lineTo(side * r * 0.94, headY + r * 0.3);
    ctx.stroke();
  }

  // 6) Compact Role Headwear (neatly positioned between ears so ears stay 100% visible!)
  if (roleVariant === 'owner') {
    ctx.save();
    ctx.translate(r * 0.06, headY - headRy * 1.15);
    ctx.rotate(0.14); // Jaunty tilt between the two ears
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = OUTLINE_BROWN;
    ctx.lineWidth = strokeW * 0.72;
    roundRectPath(ctx, -r * 0.3, -r * 0.18, r * 0.6, r * 0.42, 4);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-r * 0.16, -r * 0.16, r * 0.15, Math.PI, 0);
    ctx.arc(0, -r * 0.2, r * 0.18, Math.PI, 0);
    ctx.arc(r * 0.16, -r * 0.16, r * 0.15, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (roleVariant === 'assistant_chef') {
    roundRectPath(ctx, -r * 0.46, headY - headRy * 0.94, r * 0.92, r * 0.18, 3);
    ctx.fillStyle = '#EA580C';
    ctx.fill();
    ctx.strokeStyle = OUTLINE_BROWN;
    ctx.lineWidth = strokeW * 0.65;
    ctx.stroke();
  }

  // 7) Carried Plate / Drink / Tongs / Cleaning Cloth
  if (carryingItems) {
    drawMiniCarriedPlate(ctx, r * 0.92, bodyY - r * 0.08, r * 0.56, carryingItems);
    if (carryingDrink) {
      const drinkSwatch =
        carryingDrink in DRINK_CATALOG
          ? DRINK_CATALOG[carryingDrink as keyof typeof DRINK_CATALOG].swatch
          : '#0EA5E9';
      roundRectPath(ctx, -r * 1.05, bodyY - r * 0.22, r * 0.34, r * 0.5, 3);
      ctx.fillStyle = drinkSwatch;
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  } else if (isCleaning) {
    roundRectPath(ctx, r * 0.66, bodyY - r * 0.15, r * 0.52, r * 0.36, 3);
    ctx.fillStyle = '#38BDF8';
    ctx.fill();
    ctx.strokeStyle = '#0284C7';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  } else if (isGrilling || roleVariant === 'assistant_chef') {
    const swing = isGrilling ? Math.sin(ambientTime * 14) * 0.42 : 0;
    ctx.save();
    ctx.translate(r * 0.76, bodyY - r * 0.05);
    ctx.rotate(swing);
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = Math.max(1.8, r * 0.11);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(r * 0.38, -r * 0.36);
    ctx.stroke();
    ctx.restore();
  }

  // Twinkling sparkles for Odd-Eye Angora OR Happy Expression
  if (skin.hasSparkles || expression === 'happy') {
    const sp = 0.65 + 0.35 * Math.sin(ambientTime * 6);
    drawMiniSparkle(ctx, -r * 1.08, headY - r * 0.5, r * 0.2 * sp, '#FCD34D');
    drawMiniSparkle(ctx, r * 1.06, headY - r * 0.32, r * 0.16 * sp, '#FDE68A');
  }

  ctx.restore();

  // Action progress bar & name tag (un-rotated cleanly beneath cat!)
  if (workProgress > 0 && workProgress < 1) {
    const barW = r * 2.4;
    const barH = Math.max(4, r * 0.26);
    const barX = cx - barW / 2;
    const barY = cy + r * 0.98 - hopY;
    ctx.fillStyle = 'rgba(74, 53, 37, 0.72)';
    roundRectPath(ctx, barX, barY, barW, barH, 2);
    ctx.fill();
    ctx.fillStyle = isCleaning ? '#38BDF8' : '#34D399';
    roundRectPath(ctx, barX, barY, Math.max(2, barW * workProgress), barH, 2);
    ctx.fill();
  }

  if (label) {
    ctx.fillStyle = labelColor;
    ctx.font = `700 ${Math.round(Math.max(9, r * 0.48))}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(label, cx, cy + r * 1.1 - hopY);
  }
}
