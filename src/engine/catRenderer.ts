import { EquippedCatOutfit, hasAnyEquippedOutfit } from '../data/catOutfits';
import { getCatSkin } from '../data/catSkins';
import { DRINK_CATALOG, MenuItemId } from '../data/menu';
import type { StaffRole } from './staffAI';

export type CatExpression =
  | 'normal'
  | 'happy'
  | 'flustered'
  | 'love'
  | 'sleepy'
  | 'focused';

export interface DrawCuteCatOptions {
  /** Center X in canvas pixels */
  cx: number;
  /** Feet / lower center anchor Y in canvas pixels */
  cy: number;
  /** Base radius/scale factor in pixels */
  scale: number;
  skinId?: string | null;
  equippedOutfit?: Partial<EquippedCatOutfit> | null;
  roleVariant?: 'owner' | StaffRole | 'preview';
  ambientTime: number;
  walkPhase?: number;
  isWalking?: boolean;
  expression?: CatExpression;
  /** 0..1 elastic bounce impulse when petted */
  petBounce?: number;
  isGrilling?: boolean;
  isCleaning?: boolean;
  carryingItems?: MenuItemId[] | null;
  carryingDrink?: string | null;
  workProgress?: number;
  label?: string;
  labelColor?: string;
  showShadow?: boolean;
}

export const CHIIKAWA_INK = '#43322B';
const BLUSH_PEACH = '#FFA6B8';
const BLUSH_HATCH = '#E16B84';
const TOE_BEAN_PINK = '#FF9EB5';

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
  ctx.quadraticCurveTo(x + r * 0.2, y - r * 0.2, x + r, y);
  ctx.quadraticCurveTo(x + r * 0.2, y + r * 0.2, x, y + r);
  ctx.quadraticCurveTo(x - r * 0.2, y + r * 0.2, x - r, y);
  ctx.quadraticCurveTo(x - r * 0.2, y - r * 0.2, x, y - r);
  ctx.closePath();
  ctx.fill();
}

function drawMiniHeart(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  color: string,
) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.36);
  ctx.bezierCurveTo(x - s * 1.05, y - s * 0.35, x - s * 0.55, y - s * 1.15, x, y - s * 0.38);
  ctx.bezierCurveTo(x + s * 0.55, y - s * 1.15, x + s * 1.05, y - s * 0.35, x, y + s * 0.36);
  ctx.closePath();
  ctx.fill();
}

function drawMiniFlower(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
) {
  ctx.fillStyle = '#FBCFE8';
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r * 0.52, y + Math.sin(a) * r * 0.52, r * 0.44, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#FDE047';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.3, 0, Math.PI * 2);
  ctx.fill();
}

function drawBackOutfitAccessory(
  ctx: CanvasRenderingContext2D,
  accessoryId: string | null | undefined,
  r: number,
  bellyW: number,
  strokeW: number,
  ambientTime: number,
) {
  if (accessoryId !== 'acc-angel-wings') return;
  const flap = Math.sin(ambientTime * 6.5) * 0.14;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * bellyW * 0.86, r * 0.05);
    ctx.rotate(side * (-0.25 + flap));
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = CHIIKAWA_INK;
    ctx.lineWidth = Math.max(1.2, strokeW * 0.72);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(
      side * r * 0.48,
      -r * 0.36,
      side * r * 0.62,
      -r * 0.04,
      side * r * 0.34,
      r * 0.12,
    );
    ctx.quadraticCurveTo(side * r * 0.44, r * 0.28, side * r * 0.16, r * 0.24);
    ctx.quadraticCurveTo(side * r * 0.06, r * 0.34, 0, r * 0.18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawClippedBodyOutfit(
  ctx: CanvasRenderingContext2D,
  outfitId: string | null | undefined,
  r: number,
  bellyW: number,
  bottomY: number,
  strokeW: number,
) {
  if (!outfitId) return;
  const topClothY = r * 0.04;
  const clothH = bottomY - topClothY + r * 0.1;

  if (outfitId === 'outfit-apron-heart') {
    ctx.fillStyle = '#FFFDF7';
    roundRectPath(ctx, -bellyW * 0.72, topClothY + r * 0.06, bellyW * 1.44, clothH, r * 0.22);
    ctx.fill();
    ctx.strokeStyle = '#FDA4AF';
    ctx.lineWidth = Math.max(1.6, strokeW * 0.9);
    ctx.stroke();
    ctx.strokeStyle = '#FDA4AF';
    ctx.lineWidth = Math.max(1.8, strokeW * 0.85);
    ctx.beginPath();
    ctx.moveTo(-bellyW * 1.05, r * 0.28);
    ctx.lineTo(-bellyW * 0.7, r * 0.28);
    ctx.moveTo(bellyW * 0.7, r * 0.28);
    ctx.lineTo(bellyW * 1.05, r * 0.28);
    ctx.stroke();
    drawMiniHeart(ctx, 0, r * 0.42, r * 0.17, '#FB7185');
  } else if (outfitId === 'outfit-ba-ba') {
    ctx.fillStyle = '#C7E8C9';
    ctx.fillRect(-bellyW * 1.2, topClothY, bellyW * 2.4, clothH);
    ctx.strokeStyle = '#5F8D64';
    ctx.lineWidth = Math.max(1.2, strokeW * 0.65);
    ctx.beginPath();
    ctx.moveTo(0, topClothY);
    ctx.lineTo(0, bottomY);
    ctx.stroke();
    ctx.fillStyle = '#FFFDF9';
    for (const by of [r * 0.18, r * 0.34, r * 0.5]) {
      ctx.beginPath();
      ctx.arc(0, by, r * 0.042, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#B5DFB8';
    ctx.strokeStyle = CHIIKAWA_INK;
    ctx.lineWidth = Math.max(1.0, strokeW * 0.52);
    for (const side of [-1, 1]) {
      roundRectPath(ctx, side * r * 0.34 - r * 0.15, r * 0.44, r * 0.3, r * 0.22, 3);
      ctx.fill();
      ctx.stroke();
    }
  } else if (outfitId === 'outfit-overalls') {
    ctx.fillStyle = '#93C5FD';
    ctx.fillRect(-bellyW * 1.2, r * 0.22, bellyW * 2.4, bottomY - r * 0.14);
    ctx.fillRect(-r * 0.46, topClothY, r * 0.18, r * 0.24);
    ctx.fillRect(r * 0.28, topClothY, r * 0.18, r * 0.24);
    roundRectPath(ctx, -r * 0.46, r * 0.16, r * 0.92, r * 0.34, 4);
    ctx.fill();
    ctx.strokeStyle = CHIIKAWA_INK;
    ctx.lineWidth = Math.max(1.1, strokeW * 0.58);
    ctx.stroke();
    ctx.fillStyle = '#FDE047';
    for (const bx of [-r * 0.37, r * 0.37]) {
      ctx.beginPath();
      ctx.arc(bx, r * 0.23, r * 0.055, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (outfitId === 'outfit-strawberry-knit') {
    ctx.fillStyle = '#FBCFE8';
    ctx.fillRect(-bellyW * 1.2, topClothY, bellyW * 2.4, clothH);
    ctx.fillStyle = '#F9A8D4';
    ctx.fillRect(-bellyW * 1.0, topClothY, bellyW * 2.0, r * 0.13);
    ctx.fillStyle = '#F43F5E';
    ctx.beginPath();
    ctx.moveTo(0, r * 0.56);
    ctx.bezierCurveTo(-r * 0.2, r * 0.42, -r * 0.14, r * 0.26, 0, r * 0.28);
    ctx.bezierCurveTo(r * 0.14, r * 0.26, r * 0.2, r * 0.42, 0, r * 0.56);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#4ADE80';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.27, r * 0.11, r * 0.045, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFDF9';
    for (const [sx, sy] of [[-0.04, 0.38], [0.04, 0.38], [0, 0.46]]) {
      ctx.beginPath();
      ctx.arc(sx * r, sy * r, r * 0.018, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (outfitId === 'outfit-duck-raincoat') {
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(-bellyW * 1.2, topClothY, bellyW * 2.4, clothH);
    ctx.fillStyle = '#FDBA74';
    ctx.fillRect(-r * 0.05, topClothY, r * 0.1, clothH);
    ctx.fillStyle = '#FB923C';
    ctx.strokeStyle = CHIIKAWA_INK;
    ctx.lineWidth = Math.max(1.0, strokeW * 0.5);
    for (const by of [r * 0.22, r * 0.42, r * 0.6]) {
      ctx.beginPath();
      ctx.arc(0, by, r * 0.055, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (outfitId === 'outfit-ao-dai') {
    ctx.fillStyle = '#F9A8D4';
    ctx.fillRect(-bellyW * 1.2, topClothY, bellyW * 2.4, clothH);
    ctx.fillStyle = '#F472B6';
    roundRectPath(ctx, -r * 0.34, topClothY - r * 0.02, r * 0.68, r * 0.14, 4);
    ctx.fill();
    ctx.strokeStyle = CHIIKAWA_INK;
    ctx.lineWidth = Math.max(1.0, strokeW * 0.52);
    ctx.stroke();
    ctx.strokeStyle = '#DB2777';
    ctx.beginPath();
    ctx.moveTo(r * 0.22, topClothY + r * 0.1);
    ctx.quadraticCurveTo(r * 0.46, r * 0.34, r * 0.42, bottomY);
    ctx.stroke();
    for (const [fx, fy] of [[-r * 0.26, r * 0.34], [r * 0.12, r * 0.5], [-r * 0.12, r * 0.62]]) {
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.arc(fx, fy, r * 0.068, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(fx, fy, r * 0.025, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.strokeStyle = CHIIKAWA_INK;
  ctx.lineWidth = Math.max(1.2, strokeW * 0.65);
  ctx.beginPath();
  ctx.moveTo(-bellyW * 0.92, topClothY + r * 0.04);
  ctx.quadraticCurveTo(0, topClothY + r * 0.13, bellyW * 0.92, topClothY + r * 0.04);
  ctx.stroke();
}

function drawFrontOutfitAccessory(
  ctx: CanvasRenderingContext2D,
  accessoryId: string | null | undefined,
  r: number,
  eyeX: number,
  eyeY: number,
  eyeRx: number,
  bellyW: number,
  strokeW: number,
) {
  if (!accessoryId || accessoryId === 'acc-angel-wings') return;

  if (accessoryId === 'acc-glasses') {
    const lensR = Math.max(eyeRx * 1.48, r * 0.21);
    ctx.fillStyle = 'rgba(224, 242, 254, 0.28)';
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = Math.max(1.3, strokeW * 0.65);
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(side * eyeX, eyeY, lensR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-eyeX + lensR, eyeY - r * 0.02);
    ctx.quadraticCurveTo(0, eyeY - r * 0.07, eyeX - lensR, eyeY - r * 0.02);
    ctx.stroke();
  } else if (accessoryId === 'acc-khan-ran') {
    roundRectPath(ctx, -r * 0.54, r * 0.02, r * 1.08, r * 0.2, 5);
    ctx.fillStyle = '#FDE68A';
    ctx.fill();
    ctx.fillStyle = '#9A6B4C';
    for (let k = -2; k <= 2; k += 2) {
      ctx.fillRect(k * r * 0.16 - r * 0.05, r * 0.04, r * 0.1, r * 0.16);
    }
    ctx.strokeStyle = CHIIKAWA_INK;
    ctx.lineWidth = Math.max(1.2, strokeW * 0.65);
    ctx.stroke();
    roundRectPath(ctx, r * 0.22, r * 0.16, r * 0.2, r * 0.28, 3);
    ctx.fillStyle = '#FDE68A';
    ctx.fill();
    ctx.stroke();
  } else if (accessoryId === 'acc-bowtie') {
    ctx.fillStyle = '#FB7185';
    ctx.strokeStyle = CHIIKAWA_INK;
    ctx.lineWidth = Math.max(1.2, strokeW * 0.62);
    ctx.beginPath();
    ctx.moveTo(0, r * 0.12);
    ctx.lineTo(-r * 0.26, r * 0.01);
    ctx.lineTo(-r * 0.26, r * 0.23);
    ctx.closePath();
    ctx.moveTo(0, r * 0.12);
    ctx.lineTo(r * 0.26, r * 0.01);
    ctx.lineTo(r * 0.26, r * 0.23);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFE4E6';
    ctx.beginPath();
    ctx.arc(0, r * 0.12, r * 0.065, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (accessoryId === 'acc-pork-bag') {
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = Math.max(1.6, strokeW * 0.8);
    ctx.beginPath();
    ctx.moveTo(-bellyW * 0.62, r * 0.04);
    ctx.quadraticCurveTo(0, r * 0.34, bellyW * 0.56, r * 0.5);
    ctx.stroke();
    ctx.save();
    ctx.translate(bellyW * 0.52, r * 0.5);
    ctx.rotate(0.2);
    ctx.fillStyle = '#D97706';
    ctx.strokeStyle = CHIIKAWA_INK;
    ctx.lineWidth = Math.max(1.2, strokeW * 0.64);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.24, r * 0.17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFDF9';
    ctx.beginPath();
    ctx.arc(-r * 0.18, -r * 0.05, r * 0.055, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#7C2D12';
    ctx.lineWidth = Math.max(1.0, strokeW * 0.48);
    ctx.beginPath();
    ctx.moveTo(-r * 0.04, -r * 0.09);
    ctx.lineTo(r * 0.04, r * 0.09);
    ctx.moveTo(r * 0.08, -r * 0.08);
    ctx.lineTo(r * 0.14, r * 0.06);
    ctx.stroke();
    ctx.restore();
  }
}

function drawCustomCatHat(
  ctx: CanvasRenderingContext2D,
  hatId: string,
  r: number,
  topY: number,
  crownW: number,
  strokeW: number,
  ambientTime: number,
  effWalk: number,
) {
  ctx.save();
  ctx.strokeStyle = CHIIKAWA_INK;
  ctx.lineWidth = Math.max(1.2, strokeW * 0.72);

  if (hatId === 'hat-sprout') {
    const sway = Math.sin(ambientTime * 5.5 + effWalk) * 0.16;
    ctx.translate(0, topY + r * 0.04);
    ctx.rotate(sway);
    ctx.strokeStyle = '#15803D';
    ctx.lineWidth = Math.max(1.6, strokeW * 0.8);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(0, -r * 0.18, 0, -r * 0.26);
    ctx.stroke();
    ctx.strokeStyle = CHIIKAWA_INK;
    ctx.lineWidth = Math.max(1.1, strokeW * 0.62);
    ctx.fillStyle = '#4ADE80';
    ctx.beginPath();
    ctx.ellipse(-r * 0.14, -r * 0.28, r * 0.15, r * 0.085, -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#86EFAC';
    ctx.beginPath();
    ctx.ellipse(r * 0.14, -r * 0.28, r * 0.15, r * 0.085, 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (hatId === 'hat-bow') {
    ctx.translate(crownW * 0.56, topY + r * 0.14);
    ctx.rotate(0.24);
    ctx.fillStyle = '#FDA4AF';
    ctx.beginPath();
    ctx.ellipse(-r * 0.16, 0, r * 0.16, r * 0.11, -0.2, 0, Math.PI * 2);
    ctx.ellipse(r * 0.16, 0, r * 0.16, r * 0.11, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FB7185';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.07, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (hatId === 'hat-non-la') {
    ctx.translate(r * 0.04, topY + r * 0.04);
    ctx.rotate(0.12);
    ctx.strokeStyle = '#F472B6';
    ctx.lineWidth = Math.max(1.3, strokeW * 0.65);
    ctx.beginPath();
    ctx.moveTo(-r * 0.28, r * 0.05);
    ctx.quadraticCurveTo(-r * 0.34, r * 0.22, -r * 0.2, r * 0.28);
    ctx.stroke();
    ctx.fillStyle = '#FDE68A';
    ctx.strokeStyle = CHIIKAWA_INK;
    ctx.lineWidth = Math.max(1.2, strokeW * 0.72);
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.44);
    ctx.lineTo(r * 0.62, r * 0.08);
    ctx.quadraticCurveTo(0, r * 0.16, -r * 0.62, r * 0.08);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = Math.max(0.9, strokeW * 0.42);
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.4);
    ctx.lineTo(-r * 0.26, r * 0.09);
    ctx.moveTo(0, -r * 0.4);
    ctx.lineTo(r * 0.26, r * 0.09);
    ctx.stroke();
  } else if (hatId === 'hat-chef') {
    ctx.translate(r * 0.04, topY - r * 0.04);
    ctx.rotate(0.1);
    ctx.fillStyle = '#FFFDF9';
    roundRectPath(ctx, -r * 0.3, -r * 0.14, r * 0.6, r * 0.34, 4);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-r * 0.16, -r * 0.16, r * 0.15, Math.PI, 0);
    ctx.arc(0, -r * 0.21, r * 0.18, Math.PI, 0);
    ctx.arc(r * 0.16, -r * 0.16, r * 0.15, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
  } else if (hatId === 'hat-beret') {
    ctx.translate(-r * 0.04, topY + r * 0.02);
    ctx.rotate(-0.14);
    ctx.fillStyle = '#E7C8A6';
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.08, r * 0.48, r * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#9A6B4C';
    ctx.lineWidth = Math.max(1.6, strokeW * 0.8);
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.28);
    ctx.lineTo(r * 0.05, -r * 0.38);
    ctx.stroke();
  } else if (hatId === 'hat-frog') {
    ctx.translate(0, topY + r * 0.08);
    ctx.fillStyle = '#A7F3D0';
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.02, r * 0.56, r * 0.24, 0, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#A7F3D0';
      ctx.beginPath();
      ctx.arc(side * r * 0.24, -r * 0.24, r * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(side * r * 0.24, -r * 0.24, r * 0.085, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = CHIIKAWA_INK;
      ctx.beginPath();
      ctx.arc(side * r * 0.24, -r * 0.24, r * 0.042, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (hatId === 'hat-crown') {
    ctx.translate(0, topY + r * 0.04);
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.moveTo(-r * 0.3, 0);
    ctx.lineTo(-r * 0.34, -r * 0.3);
    ctx.lineTo(-r * 0.12, -r * 0.16);
    ctx.lineTo(0, -r * 0.38);
    ctx.lineTo(r * 0.12, -r * 0.16);
    ctx.lineTo(r * 0.34, -r * 0.3);
    ctx.lineTo(r * 0.3, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FB7185';
    ctx.beginPath();
    ctx.arc(0, -r * 0.12, r * 0.055, 0, Math.PI * 2);
    ctx.fill();
    const sp = 0.65 + 0.35 * Math.sin(ambientTime * 6);
    drawMiniSparkle(ctx, r * 0.38, -r * 0.34, r * 0.12 * sp, '#FDE047');
  }

  ctx.restore();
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
  ctx.strokeStyle = CHIIKAWA_INK;
  ctx.lineWidth = Math.max(1.3, pr * 0.13);
  ctx.stroke();

  ctx.fillStyle = '#FAF6EE';
  ctx.beginPath();
  ctx.arc(px - pr * 0.08, py + pr * 0.06, pr * 0.52, 0, Math.PI * 2);
  ctx.fill();

  if (items.includes('suon')) {
    ctx.fillStyle = '#C65D2E';
    ctx.beginPath();
    ctx.ellipse(px + pr * 0.2, py - pr * 0.08, pr * 0.4, pr * 0.25, -0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  if (items.includes('opla')) {
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(px - pr * 0.1, py + pr * 0.26, pr * 0.17, 0, Math.PI * 2);
    ctx.fill();
  }
  if (items.includes('bi')) {
    ctx.fillStyle = '#DEB078';
    ctx.beginPath();
    ctx.arc(px - pr * 0.32, py - pr * 0.22, pr * 0.18, 0, Math.PI * 2);
    ctx.fill();
  }
  if (items.includes('cha')) {
    ctx.fillStyle = '#EAB34B';
    ctx.fillRect(px - pr * 0.14, py - pr * 0.44, pr * 0.28, pr * 0.2);
  }
}

/**
 * Traces the signature unified Chiikawa "Squishy Daifuku Bean" silhouette:
 * seamless head-to-belly contour with no neck constriction, chubby lower cheeks,
 * and plump rounded bottom.
 */
function traceDaifukuBeanPath(
  ctx: CanvasRenderingContext2D,
  topY: number,
  bottomY: number,
  crownW: number,
  cheekW: number,
  bellyW: number,
  isFluffy: boolean,
) {
  const midCheekY = topY + (bottomY - topY) * 0.44;
  const waistY = topY + (bottomY - topY) * 0.62;
  const hipY = topY + (bottomY - topY) * 0.8;

  ctx.beginPath();
  ctx.moveTo(0, topY);
  // Top crown -> right chubby cheek
  ctx.bezierCurveTo(
    crownW * 0.78,
    topY,
    cheekW * 1.03,
    topY + (midCheekY - topY) * 0.46,
    cheekW,
    midCheekY,
  );
  if (isFluffy) {
    // Soft cloud tuft along cheek & hip
    ctx.quadraticCurveTo(cheekW * 1.08, waistY - (bottomY - topY) * 0.04, bellyW * 0.96, waistY);
    ctx.quadraticCurveTo(bellyW * 1.08, hipY - (bottomY - topY) * 0.03, bellyW * 0.98, hipY);
  } else {
    // Seamless squishy daifuku flow into belly
    ctx.bezierCurveTo(
      cheekW * 0.96,
      waistY - (bottomY - topY) * 0.04,
      bellyW * 1.02,
      waistY + (bottomY - topY) * 0.05,
      bellyW,
      hipY,
    );
  }
  // Right hip -> plump bottom center
  ctx.bezierCurveTo(bellyW * 0.95, bottomY, bellyW * 0.44, bottomY, 0, bottomY);
  // Bottom center -> left hip
  ctx.bezierCurveTo(-bellyW * 0.44, bottomY, -bellyW * 0.95, bottomY, -bellyW, hipY);

  if (isFluffy) {
    ctx.quadraticCurveTo(-bellyW * 1.08, hipY - (bottomY - topY) * 0.03, -bellyW * 0.96, waistY);
    ctx.quadraticCurveTo(-cheekW * 1.08, waistY - (bottomY - topY) * 0.04, -cheekW, midCheekY);
  } else {
    ctx.bezierCurveTo(
      -bellyW * 1.02,
      waistY + (bottomY - topY) * 0.05,
      -cheekW * 0.96,
      waistY - (bottomY - topY) * 0.04,
      -cheekW,
      midCheekY,
    );
  }
  // Left chubby cheek -> top crown
  ctx.bezierCurveTo(
    -cheekW * 1.03,
    topY + (midCheekY - topY) * 0.46,
    -crownW * 0.78,
    topY,
    0,
    topY,
  );
  ctx.closePath();
}

/**
 * Shared "70% Chiikawa × 30% Cats & Soup" Cat Renderer.
 * Used identically across the 60fps ShopCanvas, SkinModal live preview, StaffModal, and Leaderboard.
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
    equippedOutfit,
    roleVariant = 'preview',
    ambientTime,
    walkPhase = 0,
    isWalking = false,
    expression: rawExpr = 'normal',
    petBounce = 0,
    isGrilling = false,
    isCleaning = false,
    carryingItems = null,
    carryingDrink = null,
    workProgress = 0,
    label,
    labelColor = CHIIKAWA_INK,
    showShadow = true,
  } = opts;

  const expr = rawExpr === 'focused' ? 'flustered' : rawExpr;
  const skin = getCatSkin(skinId);
  // Comic ink stroke width (2.4px – 2.8px at standard game/preview scale, scales gracefully for tiny badges)
  const strokeW = Math.max(1.85, Math.min(2.85, r * 0.145));
  const phaseMult = skin.bounceSpeedMult ?? 1;
  const effWalk = walkPhase * phaseMult;

  // Elastic squash & stretch + ±6° Chiikawa waddle + petting bounce
  const idleBreath = Math.sin(ambientTime * (expr === 'sleepy' ? 1.8 : 2.9) + r * 0.09);
  const petHop = petBounce > 0 ? Math.sin(petBounce * Math.PI) * r * 0.42 : 0;
  const walkHop = isWalking ? Math.abs(Math.sin(effWalk)) * r * 0.25 : 0;
  const hopY = walkHop + petHop;

  // ±6° waddle when walking, gentle nod when sleepy, cheerful wiggle when in love
  const waddleRad = isWalking
    ? Math.sin(effWalk) * (Math.PI / 30)
    : expr === 'love'
      ? Math.sin(ambientTime * 12) * 0.07
      : expr === 'sleepy'
        ? Math.sin(ambientTime * 1.6) * 0.045
        : 0;

  const bounceSquash = petBounce > 0 ? Math.cos(petBounce * Math.PI * 2) * 0.07 * petBounce : 0;
  const squashX =
    (isWalking ? 1 + Math.cos(effWalk * 2) * 0.045 : 1 + idleBreath * 0.024) + bounceSquash;
  const squashY =
    (isWalking ? 1 - Math.cos(effWalk * 2) * 0.045 : 1 - idleBreath * 0.024) - bounceSquash;

  const baseAnchorY = cy - hopY;

  if (showShadow) {
    ctx.fillStyle = 'rgba(67, 50, 43, 0.17)';
    ctx.beginPath();
    ctx.ellipse(
      cx,
      cy + r * 0.92,
      r * (isWalking || petHop > 0 ? 0.82 : 0.96),
      r * 0.32,
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }

  ctx.save();
  ctx.translate(cx, baseAnchorY);
  ctx.rotate(waddleRad);
  ctx.scale(squashX, squashY);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Trailing dust puffs when waddling fast on Canvas
  if (isWalking && roleVariant !== 'preview') {
    const puffAlpha = 0.28 + 0.16 * Math.sin(effWalk * 2);
    ctx.fillStyle = `rgba(255, 249, 238, ${puffAlpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(-r * 0.82, r * 0.82, r * 0.15, 0, Math.PI * 2);
    ctx.arc(-r * 1.08, r * 0.75, r * 0.09, 0, Math.PI * 2);
    ctx.fill();
  }

  // Unified Daifuku Bean Dimensions
  const topY = -r * 1.12;
  const bottomY = skin.shortLegs ? r * 0.72 : r * 0.78;
  const crownW = r * 0.88;
  const cheekW = r * 1.02 * skin.cheeksScale;
  const bellyW = r * 0.9;

  // 1) Back Angel Wings (if equipped) & Soft Rounded Cat Tail wagging behind back
  drawBackOutfitAccessory(ctx, equippedOutfit?.accessory, r, bellyW, strokeW, ambientTime);
  const tailSpeed = expr === 'love' || expr === 'happy' ? 11 : isWalking ? 8.5 : 3.6;
  const tailWave = Math.sin(ambientTime * tailSpeed + effWalk) * 0.36;
  ctx.save();
  ctx.translate(-bellyW * 0.68, bottomY - r * 0.25);
  ctx.rotate(tailWave);
  const tailThick = skin.slenderTail ? r * 0.23 : r * 0.32;
  ctx.strokeStyle = CHIIKAWA_INK;
  ctx.lineWidth = tailThick + strokeW * 1.5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-r * 0.62, -r * 0.2, -r * 0.44, -r * 0.74);
  ctx.stroke();

  ctx.strokeStyle =
    skin.pattern === 'maneki'
      ? skin.secondaryColor
      : skin.pointColor ?? skin.furColor;
  ctx.lineWidth = tailThick;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-r * 0.62, -r * 0.2, -r * 0.44, -r * 0.74);
  ctx.stroke();
  ctx.restore();

  // 2) Stubby Nub Feet (tiny waddling bean legs)
  const legStep = isWalking ? Math.sin(effWalk) * r * 0.14 : 0;
  const footRy = skin.shortLegs ? r * 0.14 : r * 0.19;
  const footY = bottomY + (skin.shortLegs ? r * 0.06 : r * 0.09);
  const footColor =
    skin.pattern === 'tuxedo'
      ? '#FFFDF9'
      : skin.pointColor && skin.pattern === 'siamese'
        ? skin.pointColor
        : skin.furColor;

  for (const [fx, off] of [
    [-r * 0.34, legStep],
    [r * 0.34, -legStep],
  ]) {
    ctx.fillStyle = footColor;
    ctx.beginPath();
    ctx.ellipse(fx, footY + off, r * 0.19, footRy, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = CHIIKAWA_INK;
    ctx.lineWidth = strokeW * 0.92;
    ctx.stroke();
  }

  // 3) Soft Rounded Ears with Subtle Random Ear Twitch (drawn behind crown except folded)
  const twitchSeed = Math.sin(ambientTime * 2.7 + (skin.cost % 7));
  const earTwitch = twitchSeed > 0.94 ? Math.sin(ambientTime * 38) * 0.12 : 0;

  if (skin.earStyle !== 'folded') {
    const earScale = skin.bigEars ? 1.22 : 1.0;
    const leftEarCol =
      skin.pattern === 'calico' || skin.pattern === 'maneki'
        ? skin.secondaryColor
        : skin.pattern === 'bicolor-cap'
          ? skin.secondaryColor
          : skin.pointColor ?? skin.furColor;
    const rightEarCol =
      skin.pattern === 'calico' || skin.pattern === 'maneki'
        ? skin.pointColor ?? skin.furColor
        : skin.pattern === 'cow' || skin.pattern === 'bicolor-cap'
          ? skin.secondaryColor
          : skin.pointColor ?? skin.furColor;

    for (const [side, eColor] of [
      [-1, leftEarCol],
      [1, rightEarCol],
    ] as const) {
      ctx.save();
      ctx.translate(side * crownW * 0.56, topY + r * 0.24);
      ctx.rotate(side * (0.12 + (side === 1 ? earTwitch : 0)));

      ctx.fillStyle = eColor;
      ctx.beginPath();
      if (skin.earStyle === 'curled') {
        // American Curl: tips curve backward playfully!
        ctx.moveTo(-side * r * 0.24, r * 0.08);
        ctx.bezierCurveTo(
          side * r * 0.06,
          -r * 0.52 * earScale,
          side * r * 0.54,
          -r * 0.58 * earScale,
          side * r * 0.44,
          -r * 0.3 * earScale,
        );
        ctx.quadraticCurveTo(side * r * 0.32, -r * 0.02, side * r * 0.26, r * 0.28);
      } else {
        // Soft rounded Chiikawa × Cats & Soup ear (blunt cozy tip, never sharp!)
        ctx.moveTo(-side * r * 0.24, r * 0.08);
        ctx.bezierCurveTo(
          -side * r * 0.04,
          -r * 0.48 * earScale,
          side * r * 0.34,
          -r * 0.48 * earScale,
          side * r * 0.34 * earScale,
          r * 0.26,
        );
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = CHIIKAWA_INK;
      ctx.lineWidth = strokeW * 0.96;
      ctx.stroke();

      // Inner pink ear cushion
      ctx.fillStyle = '#FAD2DC';
      ctx.beginPath();
      ctx.ellipse(side * r * 0.08, -r * 0.05 * earScale, r * 0.13 * earScale, r * 0.17 * earScale, side * 0.2, 0, Math.PI * 2);
      ctx.fill();

      // Fluffy ear inner puff or Maine Coon lynx ear-tip tufts
      if (skin.earStyle === 'fluffy') {
        ctx.fillStyle = skin.bellyColor;
        ctx.beginPath();
        ctx.arc(side * r * 0.08, r * 0.06, r * 0.12, 0, Math.PI * 2);
        ctx.fill();
      }
      if (skin.earTufts) {
        ctx.strokeStyle = CHIIKAWA_INK;
        ctx.lineWidth = strokeW * 0.72;
        ctx.beginPath();
        ctx.moveTo(side * r * 0.14, -r * 0.38);
        ctx.lineTo(side * r * 0.22, -r * 0.54);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // 4) Unified Squishy Daifuku Bean Body + Breed Markings + Cats & Soup Watercolor Wash
  traceDaifukuBeanPath(ctx, topY, bottomY, crownW, cheekW, bellyW, Boolean(skin.isFluffyBody));
  ctx.fillStyle = skin.furColor;
  ctx.fill();

  // Clip inside unified bean silhouette so markings, sweater & watercolor wash stay 100% seamless!
  ctx.save();
  traceDaifukuBeanPath(ctx, topY, bottomY, crownW, cheekW, bellyW, Boolean(skin.isFluffyBody));
  ctx.clip();

  // Soft cream belly oval
  ctx.fillStyle = skin.bellyColor;
  ctx.beginPath();
  ctx.ellipse(0, r * 0.34, bellyW * 0.62, r * 0.44, 0, 0, Math.PI * 2);
  ctx.fill();

  // Breed-specific coat patterns
  const faceCenterY = -r * 0.34;
  if (skin.pattern === 'bicolor-cap') {
    // Mèo Bánh Flan: sweet caramel glaze cap across top of head!
    ctx.fillStyle = skin.secondaryColor;
    ctx.beginPath();
    ctx.ellipse(0, topY + r * 0.16, crownW * 0.98, r * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (skin.pattern === 'calico' || skin.pattern === 'maneki') {
    ctx.fillStyle = skin.secondaryColor;
    ctx.beginPath();
    ctx.ellipse(-cheekW * 0.66, topY + r * 0.3, r * 0.42, r * 0.32, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = skin.pointColor ?? '#6D4F42';
    ctx.beginPath();
    ctx.ellipse(cheekW * 0.68, topY + r * 0.28, r * 0.36, r * 0.28, 0.35, 0, Math.PI * 2);
    ctx.arc(bellyW * 0.55, r * 0.36, r * 0.24, 0, Math.PI * 2);
    ctx.fill();
  } else if (skin.pattern === 'tuxedo') {
    // White inverted V mask + bib seamlessly flowing down
    ctx.fillStyle = '#FFFDF9';
    ctx.beginPath();
    ctx.moveTo(0, faceCenterY - r * 0.18);
    ctx.lineTo(cheekW * 0.78, r * 0.12);
    ctx.lineTo(bellyW * 0.7, bottomY);
    ctx.lineTo(-bellyW * 0.7, bottomY);
    ctx.lineTo(-cheekW * 0.78, r * 0.12);
    ctx.closePath();
    ctx.fill();
  } else if (skin.pattern === 'cow') {
    ctx.fillStyle = skin.secondaryColor;
    ctx.beginPath();
    ctx.ellipse(-r * 0.44, faceCenterY - r * 0.06, r * 0.3, r * 0.25, -0.2, 0, Math.PI * 2);
    ctx.ellipse(bellyW * 0.52, r * 0.32, r * 0.3, r * 0.24, 0.25, 0, Math.PI * 2);
    ctx.fill();
  } else if (skin.pattern === 'siamese') {
    ctx.fillStyle = skin.pointColor ?? '#75513E';
    ctx.beginPath();
    ctx.ellipse(0, faceCenterY + r * 0.06, r * 0.5, r * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (skin.pattern === 'ragdoll') {
    ctx.fillStyle = skin.pointColor ?? '#8B807D';
    ctx.beginPath();
    ctx.ellipse(-r * 0.52, faceCenterY - r * 0.1, r * 0.38, r * 0.3, -0.2, 0, Math.PI * 2);
    ctx.ellipse(r * 0.52, faceCenterY - r * 0.1, r * 0.38, r * 0.3, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  if (skin.pattern === 'tabby') {
    ctx.strokeStyle = skin.stripeColor ?? '#CC7333';
    ctx.lineWidth = Math.max(1.4, strokeW * 0.72);
    ctx.beginPath();
    ctx.moveTo(-r * 0.22, topY + r * 0.34);
    ctx.lineTo(-r * 0.11, topY + r * 0.16);
    ctx.lineTo(0, topY + r * 0.3);
    ctx.lineTo(r * 0.11, topY + r * 0.16);
    ctx.lineTo(r * 0.22, topY + r * 0.34);
    ctx.stroke();
  }

  // Cozy Sphynx Pink-Cream Heart Turtleneck Sweater (skipped when custom outfit is equipped)
  const hasCustomOutfit = hasAnyEquippedOutfit(equippedOutfit);
  if (equippedOutfit?.outfit) {
    drawClippedBodyOutfit(ctx, equippedOutfit.outfit, r, bellyW, bottomY, strokeW);
  } else if (skin.sweaterStyle === 'pink-heart') {
    ctx.fillStyle = '#FCE7F3';
    ctx.fillRect(-bellyW * 1.2, r * 0.02, bellyW * 2.4, bottomY - r * 0.02 + 4);
    // Turtleneck rib band
    ctx.fillStyle = '#F9A8D4';
    ctx.fillRect(-bellyW * 0.9, r * 0.0, bellyW * 1.8, r * 0.14);
    ctx.strokeStyle = CHIIKAWA_INK;
    ctx.lineWidth = strokeW * 0.65;
    ctx.beginPath();
    ctx.moveTo(-bellyW * 0.95, r * 0.14);
    ctx.lineTo(bellyW * 0.95, r * 0.14);
    ctx.stroke();
    // Little embroidered heart on chest
    drawMiniHeart(ctx, 0, r * 0.44, r * 0.19, '#EC4899');
  }

  // Cats & Soup Warm Cream Crown Highlight + Soft Under-Belly Watercolor Shadow
  ctx.fillStyle = 'rgba(255, 252, 244, 0.42)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.12, topY + r * 0.18, crownW * 0.55, r * 0.16, -0.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(67, 50, 43, 0.09)';
  ctx.beginPath();
  ctx.ellipse(0, bottomY + r * 0.04, bellyW * 1.04, r * 0.32, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore(); // End Daifuku body clip

  // Stroke the crisp outer Chiikawa comic ink outline (#43322B)
  traceDaifukuBeanPath(ctx, topY, bottomY, crownW, cheekW, bellyW, Boolean(skin.isFluffyBody));
  ctx.strokeStyle = CHIIKAWA_INK;
  ctx.lineWidth = strokeW;
  ctx.stroke();

  // Folded Ears (Scottish Fold) resting softly on upper temples
  if (skin.earStyle === 'folded') {
    for (const side of [-1, 1]) {
      ctx.fillStyle = skin.furColor;
      ctx.beginPath();
      ctx.moveTo(side * crownW * 0.42, topY + r * 0.08);
      ctx.quadraticCurveTo(
        side * crownW * 1.06,
        topY + r * 0.1,
        side * cheekW * 0.92,
        topY + r * 0.54,
      );
      ctx.quadraticCurveTo(
        side * crownW * 0.62,
        topY + r * 0.4,
        side * crownW * 0.42,
        topY + r * 0.08,
      );
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = CHIIKAWA_INK;
      ctx.lineWidth = strokeW * 0.9;
      ctx.stroke();
    }
  }

  // Fluffy Chest Ruff (Ragdoll, Persian, Maine Coon, Angora)
  if (skin.hasFluffyRuff && skin.sweaterStyle !== 'pink-heart') {
    const ruffCol = skin.id === 'maine-coon' ? '#FFF6E8' : '#FFFFFF';
    ctx.fillStyle = ruffCol;
    ctx.strokeStyle = CHIIKAWA_INK;
    ctx.lineWidth = strokeW * 0.72;
    for (const [fx, fy, fr] of [
      [-r * 0.36, r * 0.12, r * 0.2],
      [0, r * 0.18, r * 0.24],
      [r * 0.36, r * 0.12, r * 0.2],
    ]) {
      ctx.beginPath();
      ctx.arc(fx, fy, fr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.ellipse(0, r * 0.11, r * 0.46, r * 0.15, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pastel Role Accessories & Maneki Lucky Collar (tucked neatly below face)
  if (!hasCustomOutfit) {
    if (skin.collarStyle === 'lucky-bell') {
      roundRectPath(ctx, -r * 0.52, r * 0.04, r * 1.04, r * 0.16, 4);
      ctx.fillStyle = '#E11D48';
      ctx.fill();
      ctx.strokeStyle = CHIIKAWA_INK;
      ctx.lineWidth = strokeW * 0.65;
      ctx.stroke();
      // Golden bell
      ctx.fillStyle = '#FBBF24';
      ctx.beginPath();
      ctx.arc(0, r * 0.2, r * 0.13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (roleVariant === 'assistant_chef') {
      // Pastel cream-apricot bib apron embroidered with a tiny pink heart
      roundRectPath(ctx, -r * 0.48, r * 0.08, r * 0.96, r * 0.54, 6);
      ctx.fillStyle = '#FFF3DF';
      ctx.fill();
      ctx.strokeStyle = CHIIKAWA_INK;
      ctx.lineWidth = strokeW * 0.7;
      ctx.stroke();
      drawMiniHeart(ctx, 0, r * 0.35, r * 0.15, '#F472B6');
    } else if (roleVariant === 'waiter') {
      // Strawberry-red ribbon bow tie
      ctx.fillStyle = '#E15B64';
      ctx.beginPath();
      ctx.moveTo(0, r * 0.11);
      ctx.lineTo(-r * 0.24, r * 0.01);
      ctx.lineTo(-r * 0.24, r * 0.21);
      ctx.closePath();
      ctx.moveTo(0, r * 0.11);
      ctx.lineTo(r * 0.24, r * 0.01);
      ctx.lineTo(r * 0.24, r * 0.21);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = CHIIKAWA_INK;
      ctx.lineWidth = strokeW * 0.62;
      ctx.stroke();
    } else if (roleVariant === 'janitor') {
      // Muted pastel Southern khăn rằn kerchief
      roundRectPath(ctx, -r * 0.48, r * 0.03, r * 0.96, r * 0.18, 4);
      ctx.fillStyle = '#8FA6B8';
      ctx.fill();
      ctx.fillStyle = '#FFFDF9';
      for (let k = -2; k <= 2; k += 2) {
        ctx.fillRect(k * r * 0.14 - r * 0.045, r * 0.05, r * 0.09, r * 0.14);
      }
      ctx.strokeStyle = CHIIKAWA_INK;
      ctx.lineWidth = strokeW * 0.62;
      ctx.stroke();
    } else if (roleVariant === 'owner') {
      // Soft strawberry-coral mini kerchief collar
      roundRectPath(ctx, -r * 0.44, r * 0.04, r * 0.88, r * 0.15, 4);
      ctx.fillStyle = '#F26B5B';
      ctx.fill();
      ctx.strokeStyle = CHIIKAWA_INK;
      ctx.lineWidth = strokeW * 0.65;
      ctx.stroke();
    }
  }

  // Fluffy Persian Pink Ear Bow (skip if a custom hat is worn so they don't overlap)
  if (skin.earAccessory === 'pink-bow' && !equippedOutfit?.hat) {
    ctx.save();
    ctx.translate(crownW * 0.56, topY + r * 0.16);
    ctx.rotate(0.22);
    ctx.fillStyle = '#F9A8D4';
    ctx.beginPath();
    ctx.ellipse(-r * 0.14, 0, r * 0.14, r * 0.1, -0.2, 0, Math.PI * 2);
    ctx.ellipse(r * 0.14, 0, r * 0.14, r * 0.1, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = CHIIKAWA_INK;
    ctx.lineWidth = strokeW * 0.6;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 5) Expressive Chiikawa Face (low wide-set vertical oval eyes, tiny brows, peach blush + ///)
  const eyeY = -r * 0.31;
  const eyeX = r * 0.38;
  const eyeRx = r * 0.135;
  const eyeRy = r * 0.165;
  const blinkPhase = (ambientTime + (roleVariant === 'owner' ? 0.35 : 1.4)) % 3.6;
  const isBlinking = blinkPhase > 3.46;
  const isDarkFace = skin.id === 'bombay' || skin.id === 'siamese';
  const featureInk = isDarkFace ? '#FFF8EE' : CHIIKAWA_INK;

  // Peach Oval Blush right outside eyes + Chiikawa '///' blush hatches when happy/love!
  const blushAlpha = expr === 'love' ? 0.85 : expr === 'happy' ? 0.72 : 0.58;
  ctx.fillStyle = BLUSH_PEACH;
  ctx.save();
  ctx.globalAlpha *= blushAlpha;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(
      side * (eyeX + r * 0.22),
      eyeY + r * 0.17,
      r * 0.2,
      r * 0.115,
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  ctx.restore();

  if (expr === 'happy' || expr === 'love') {
    ctx.strokeStyle = BLUSH_HATCH;
    ctx.lineWidth = Math.max(1.0, r * 0.048);
    for (const side of [-1, 1]) {
      const bx = side * (eyeX + r * 0.22);
      const by = eyeY + r * 0.17;
      for (const k of [-1, 0, 1]) {
        ctx.beginPath();
        ctx.moveTo(bx + k * r * 0.06 - r * 0.025, by + r * 0.045);
        ctx.lineTo(bx + k * r * 0.06 + r * 0.025, by - r * 0.045);
        ctx.stroke();
      }
    }
  }

  // Tiny Expressive Chiikawa Eyebrows right above eyes
  ctx.strokeStyle = featureInk;
  ctx.lineWidth = Math.max(1.3, strokeW * 0.68);
  for (const side of [-1, 1]) {
    const ex = side * eyeX;
    const browY = eyeY - eyeRy * 1.42;
    ctx.beginPath();
    if (expr === 'flustered') {
      // Worried cute inner-raised brows (´ • ω • `)
      ctx.moveTo(ex - side * r * 0.08, browY - r * 0.05);
      ctx.lineTo(ex + side * r * 0.11, browY + r * 0.04);
    } else if (expr === 'love') {
      // Softly arched pleading brows
      ctx.arc(ex, browY + r * 0.05, r * 0.11, Math.PI + 0.4, -0.4);
    } else if (expr === 'sleepy') {
      ctx.moveTo(ex - r * 0.08, browY + r * 0.03);
      ctx.lineTo(ex + r * 0.08, browY + r * 0.03);
    } else {
      // Tiny short bean-brow ticks
      ctx.moveTo(ex - r * 0.065, browY);
      ctx.lineTo(ex + r * 0.065, browY - side * r * 0.01);
    }
    ctx.stroke();
  }

  // Eyes by 5 Emotional States
  if (expr === 'happy' || (expr === 'love' && petBounce > 0.6)) {
    // Joyful curved '^ ^' or '> <' eyes!
    ctx.strokeStyle = skin.id === 'bombay' ? '#FDE68A' : featureInk;
    ctx.lineWidth = Math.max(1.8, strokeW * 0.92);
    for (const side of [-1, 1]) {
      const ex = side * eyeX;
      ctx.beginPath();
      if (expr === 'love') {
        // Squeeze '> <'
        ctx.moveTo(ex + side * eyeRx * 0.75, eyeY - eyeRy * 0.55);
        ctx.lineTo(ex - side * eyeRx * 0.55, eyeY);
        ctx.lineTo(ex + side * eyeRx * 0.75, eyeY + eyeRy * 0.55);
      } else {
        ctx.arc(ex, eyeY + eyeRy * 0.3, eyeRx * 1.05, Math.PI + 0.3, -0.3);
      }
      ctx.stroke();
    }
  } else if (expr === 'sleepy' || isBlinking) {
    // Half-lidded droopy sleepy eyes or gentle blink
    ctx.strokeStyle = featureInk;
    ctx.lineWidth = Math.max(1.6, strokeW * 0.84);
    for (const side of [-1, 1]) {
      const ex = side * eyeX;
      ctx.beginPath();
      ctx.moveTo(ex - eyeRx * 0.95, eyeY + r * 0.01);
      ctx.quadraticCurveTo(ex, eyeY + eyeRy * 0.35, ex + eyeRx * 0.95, eyeY + r * 0.01);
      ctx.stroke();
    }
  } else {
    // Vertical oval deep Chiikawa eyes with 2 large glossy white highlights (+ teary shimmer in 'love')
    const leftIris = skin.eyeColor;
    const rightIris = skin.rightEyeColor ?? skin.eyeColor;
    for (const [side, irisCol] of [
      [-1, leftIris],
      [1, rightIris],
    ] as const) {
      const ex = side * eyeX;
      const scaleLove = expr === 'love' ? 1.14 : 1.0;
      ctx.fillStyle = '#2B1E19';
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, eyeRx * scaleLove, eyeRy * scaleLove, 0, 0, Math.PI * 2);
      ctx.fill();

      // Warm lower iris crescent glow (shows breed eye color / heterochromia subtly!)
      ctx.fillStyle = irisCol;
      ctx.beginPath();
      ctx.ellipse(
        ex,
        eyeY + eyeRy * 0.36 * scaleLove,
        eyeRx * 0.68 * scaleLove,
        eyeRy * 0.38 * scaleLove,
        0,
        0,
        Math.PI * 2,
      );
      ctx.fill();

      // 2 Big Glossy White Highlights
      const quiver = expr === 'love' ? Math.sin(ambientTime * 22) * r * 0.012 : 0;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(
        ex - eyeRx * 0.32 + quiver,
        eyeY - eyeRy * 0.34,
        eyeRx * (expr === 'love' ? 0.48 : 0.42),
        0,
        Math.PI * 2,
      );
      ctx.arc(
        ex + eyeRx * 0.3 - quiver,
        eyeY + eyeRy * 0.24,
        eyeRx * (expr === 'love' ? 0.28 : 0.22),
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
  }

  // Tiny Pink Nose + Expressive Chiikawa Mouth ('ω', open 'D' ᗜ, or sleepy 'o')
  const noseY = eyeY + r * 0.14;
  ctx.fillStyle = '#FF8FA3';
  ctx.beginPath();
  ctx.ellipse(0, noseY, r * 0.055, r * 0.04, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = featureInk;
  ctx.lineWidth = Math.max(1.3, strokeW * 0.68);
  if (expr === 'happy') {
    // Cheerful tiny open 'D' (ᗜ) smile!
    ctx.fillStyle = '#FB7185';
    ctx.beginPath();
    ctx.arc(0, noseY + r * 0.07, r * 0.12, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (expr === 'sleepy') {
    ctx.beginPath();
    ctx.arc(0, noseY + r * 0.1, r * 0.055, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    // Delicate small 'ω' (:3) mouth (slightly wavy when flustered)
    const mouthW = expr === 'flustered' ? r * 0.078 : r * 0.088;
    const jitterY = expr === 'flustered' ? Math.sin(ambientTime * 24) * r * 0.01 : 0;
    ctx.beginPath();
    ctx.arc(-mouthW, noseY + r * 0.08 + jitterY, mouthW, 0.08, Math.PI - 0.08);
    ctx.arc(mouthW, noseY + r * 0.08 - jitterY, mouthW, 0.08, Math.PI - 0.08);
    ctx.stroke();
  }

  // Short minimal cheek whiskers
  ctx.strokeStyle = isDarkFace ? '#B8A99A' : '#7D6354';
  ctx.lineWidth = Math.max(0.95, r * 0.048);
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * cheekW * 0.72, eyeY + r * 0.12);
    ctx.lineTo(side * cheekW * 0.96, eyeY + r * 0.07);
    ctx.moveTo(side * cheekW * 0.72, eyeY + r * 0.23);
    ctx.lineTo(side * cheekW * 0.96, eyeY + r * 0.26);
    ctx.stroke();
  }

  // 6) Stubby Nub Arms (raised cheering with Pink Toe Beans on happy/love, hugging tray, or swinging!)
  const armsRaised = expr === 'happy' || expr === 'love';
  const armCol =
    skin.sweaterStyle === 'pink-heart'
      ? '#FCE7F3'
      : skin.pattern === 'tuxedo'
        ? '#FFFDF9'
        : skin.furColor;

  if (armsRaised && !carryingItems) {
    const wave = Math.sin(ambientTime * 11) * 0.16;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * bellyW * 0.78, r * 0.1);
      ctx.rotate(side * (-0.75 + wave));
      ctx.fillStyle = armCol;
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.16, r * 0.16, r * 0.24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = CHIIKAWA_INK;
      ctx.lineWidth = strokeW * 0.85;
      ctx.stroke();

      // Tiny Pink Toe Beans on raised inner paw!
      ctx.fillStyle = TOE_BEAN_PINK;
      ctx.beginPath();
      ctx.arc(0, -r * 0.2, r * 0.055, 0, Math.PI * 2);
      ctx.arc(-r * 0.055, -r * 0.28, r * 0.028, 0, Math.PI * 2);
      ctx.arc(0, -r * 0.3, r * 0.028, 0, Math.PI * 2);
      ctx.arc(r * 0.055, -r * 0.28, r * 0.028, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else {
    const swing = isWalking ? Math.sin(effWalk) * 0.25 : 0;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * bellyW * 0.82, r * 0.24);
      ctx.rotate(carryingItems ? side * -0.45 : side * (0.28 + swing));
      ctx.fillStyle = armCol;
      ctx.beginPath();
      ctx.ellipse(0, r * 0.12, r * 0.15, r * 0.21, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = CHIIKAWA_INK;
      ctx.lineWidth = strokeW * 0.85;
      ctx.stroke();
      ctx.restore();
    }
  }

  // 6.5) Front Accessories (glasses over eyes, khăn rằn / bowtie / crossbody pork bag)
  drawFrontOutfitAccessory(
    ctx,
    equippedOutfit?.accessory,
    r,
    eyeX,
    eyeY,
    eyeRx,
    bellyW,
    strokeW,
  );

  // 7) Custom Hat OR Default Pastel Role Headwear (tilted neatly between ears)
  if (equippedOutfit?.hat) {
    drawCustomCatHat(
      ctx,
      equippedOutfit.hat,
      r,
      topY,
      crownW,
      strokeW,
      ambientTime,
      effWalk,
    );
  } else if (!hasCustomOutfit && roleVariant === 'owner') {
    ctx.save();
    ctx.translate(r * 0.06, topY - r * 0.04);
    ctx.rotate(0.14);
    ctx.fillStyle = '#FFFDF9';
    ctx.strokeStyle = CHIIKAWA_INK;
    ctx.lineWidth = strokeW * 0.72;
    roundRectPath(ctx, -r * 0.26, -r * 0.14, r * 0.52, r * 0.34, 4);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-r * 0.14, -r * 0.14, r * 0.13, Math.PI, 0);
    ctx.arc(0, -r * 0.18, r * 0.16, Math.PI, 0);
    ctx.arc(r * 0.14, -r * 0.14, r * 0.13, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (!hasCustomOutfit && roleVariant === 'assistant_chef') {
    roundRectPath(ctx, -r * 0.38, topY + r * 0.05, r * 0.76, r * 0.14, 4);
    ctx.fillStyle = '#FDBA74';
    ctx.fill();
    ctx.strokeStyle = CHIIKAWA_INK;
    ctx.lineWidth = strokeW * 0.62;
    ctx.stroke();
  }

  // 8) Carried Plate / Cold Drink / Tongs / Cleaning Cloth
  if (carryingItems) {
    drawMiniCarriedPlate(ctx, r * 0.86, r * 0.26, r * 0.54, carryingItems);
    if (carryingDrink) {
      const drinkSwatch =
        carryingDrink in DRINK_CATALOG
          ? DRINK_CATALOG[carryingDrink as keyof typeof DRINK_CATALOG].swatch
          : '#38BDF8';
      roundRectPath(ctx, -r * 1.02, r * 0.1, r * 0.32, r * 0.46, 3);
      ctx.fillStyle = drinkSwatch;
      ctx.fill();
      ctx.strokeStyle = CHIIKAWA_INK;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  } else if (isCleaning) {
    roundRectPath(ctx, r * 0.64, r * 0.22, r * 0.48, r * 0.32, 4);
    ctx.fillStyle = '#7DD3FC';
    ctx.fill();
    ctx.strokeStyle = CHIIKAWA_INK;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  } else if (isGrilling || roleVariant === 'assistant_chef') {
    const tongSwing = isGrilling ? Math.sin(ambientTime * 14) * 0.38 : 0;
    ctx.save();
    ctx.translate(r * 0.76, r * 0.28);
    ctx.rotate(tongSwing);
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = Math.max(1.7, r * 0.1);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(r * 0.34, -r * 0.34);
    ctx.stroke();
    ctx.restore();
  }

  // 9) Chiikawa Emotional Emotes (💧 Flustered Sweat Drop, 💕 Love Hearts, ✨🌸 Happy Sparkles, zZz Sleepy)
  if (expr === 'flustered') {
    const dropBob = Math.abs(Math.sin(ambientTime * 9)) * r * 0.12;
    const dx = cheekW * 0.88;
    const dy = topY + r * 0.34 + dropBob;
    ctx.fillStyle = '#7DD3FC';
    ctx.strokeStyle = CHIIKAWA_INK;
    ctx.lineWidth = Math.max(1.1, strokeW * 0.55);
    ctx.beginPath();
    ctx.moveTo(dx, dy - r * 0.18);
    ctx.bezierCurveTo(dx + r * 0.16, dy + r * 0.02, dx + r * 0.12, dy + r * 0.18, dx, dy + r * 0.18);
    ctx.bezierCurveTo(dx - r * 0.12, dy + r * 0.18, dx - r * 0.16, dy + r * 0.02, dx, dy - r * 0.18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (expr === 'love') {
    const floatA = (ambientTime * 1.4) % 1;
    const floatB = (ambientTime * 1.4 + 0.5) % 1;
    drawMiniHeart(ctx, -r * 1.05, topY + r * 0.2 - floatA * r * 0.35, r * 0.24, '#FF7597');
    drawMiniHeart(ctx, r * 1.08, topY + r * 0.35 - floatB * r * 0.35, r * 0.2, '#FB7185');
    drawMiniFlower(ctx, r * 0.85, topY - r * 0.12, r * 0.16);
  } else if (expr === 'happy') {
    const sp = 0.72 + 0.28 * Math.sin(ambientTime * 6.5);
    drawMiniSparkle(ctx, -r * 1.08, topY + r * 0.2, r * 0.2 * sp, '#FBBF24');
    drawMiniFlower(ctx, r * 1.05, topY + r * 0.26, r * 0.19 * sp);
  } else if (expr === 'sleepy') {
    const zFloat = (ambientTime * 0.7) % 1;
    ctx.fillStyle = '#7D6354';
    ctx.font = `800 ${Math.round(Math.max(8, r * 0.34))}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('zZz', cheekW * 0.78, topY + r * 0.1 - zFloat * r * 0.22);
  }

  if (skin.hasSparkles && expr !== 'sleepy') {
    const sp = 0.65 + 0.35 * Math.sin(ambientTime * 5.5);
    drawMiniSparkle(ctx, -r * 1.05, topY + r * 0.02, r * 0.17 * sp, '#FCD34D');
    drawMiniSparkle(ctx, r * 1.04, topY + r * 0.5, r * 0.14 * sp, '#FDE68A');
  }

  ctx.restore();

  // Action progress bar & name tag beneath cat
  if (workProgress > 0 && workProgress < 1) {
    const barW = r * 2.3;
    const barH = Math.max(4, r * 0.24);
    const barX = cx - barW / 2;
    const barY = cy + r * 0.96 - hopY;
    ctx.fillStyle = 'rgba(67, 50, 43, 0.75)';
    roundRectPath(ctx, barX, barY, barW, barH, 2);
    ctx.fill();
    ctx.fillStyle = isCleaning ? '#38BDF8' : '#34D399';
    roundRectPath(ctx, barX, barY, Math.max(2, barW * workProgress), barH, 2);
    ctx.fill();
  }

  if (label) {
    ctx.fillStyle = labelColor;
    ctx.font = `700 ${Math.round(Math.max(9, r * 0.46))}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(label, cx, cy + r * 1.08 - hopY);
  }
}
