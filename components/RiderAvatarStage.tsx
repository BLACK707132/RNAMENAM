import { useEffect, useRef } from 'react';
import { getHelmet, type HelmetId, type MotocrossHelmet } from '../data/helmets';
import { type TimeOfDay } from '../data/maps';
import { getOutfit, type OutfitId, type RiderOutfit } from '../data/outfits';
import {
  getScooterLight,
  getScooterUnderglowHex,
  type LightId,
  type ScooterPaint,
  type ScooterSpec,
  type UnderglowId,
} from '../data/scooters';
import { ScooterThumb } from './PaintModal';

interface RiderAvatarStageProps {
  outfitId: OutfitId;
  helmetId: HelmetId;
  scooter: ScooterSpec;
  paint?: ScooterPaint;
  lightId?: LightId;
  underglowId?: UnderglowId;
  timeOfDay: TimeOfDay;
  compact?: boolean;
  showcase?: boolean;
  className?: string;
}

function drawRRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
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

function drawCapsule(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  width: number,
  fill: string,
  outline?: string
) {
  if (outline) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = width + 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  ctx.strokeStyle = fill;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawFrontHelmet(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  h: MotocrossHelmet,
  glintPhase: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  const s = r / 18;
  ctx.scale(s, s);

  const style = h.style ?? 'mx_peak';

  if (style === 'horned_mx') {
    for (const dir of [-1, 1]) {
      ctx.fillStyle = h.visor;
      ctx.beginPath();
      ctx.moveTo(dir * 8, -14);
      ctx.quadraticCurveTo(dir * 16, -27, dir * 21, -24);
      ctx.quadraticCurveTo(dir * 15, -15, dir * 13, -9);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = h.stripe;
      ctx.beginPath();
      ctx.moveTo(dir * 9, -15);
      ctx.quadraticCurveTo(dir * 14, -22, dir * 17, -21);
      ctx.quadraticCurveTo(dir * 13, -15, dir * 11, -12);
      ctx.closePath();
      ctx.fill();
    }
  }

  if (style === 'aero_track') {
    for (const dir of [-1, 1]) {
      ctx.fillStyle = h.visor;
      ctx.beginPath();
      ctx.moveTo(dir * 7, -16);
      ctx.lineTo(dir * 14, -21);
      ctx.lineTo(dir * 15, -13);
      ctx.closePath();
      ctx.fill();
    }
  }

  if (style === 'open_ski') {
    ctx.fillStyle = '#11151d';
    drawRRect(ctx, -11, 2, 22, 16, 7);
    ctx.fill();

    ctx.fillStyle = h.shell;
    ctx.beginPath();
    ctx.moveTo(-16.5, 2);
    ctx.bezierCurveTo(-17.5, -13, -8, -19.5, 0, -19.5);
    ctx.bezierCurveTo(8, -19.5, 17.5, -13, 16.5, 2);
    ctx.lineTo(13, 4);
    ctx.lineTo(-13, 4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    if (h.brandDecal === 'nike') {
      ctx.fillStyle = h.stripe;
      ctx.beginPath();
      ctx.moveTo(-7.5, -14.5);
      ctx.quadraticCurveTo(-1.5, -11.5, 7.2, -15.8);
      ctx.quadraticCurveTo(0.2, -12.8, -4.6, -13.8);
      ctx.quadraticCurveTo(-6.4, -14.1, -7.5, -14.5);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = h.stripe;
      ctx.fillRect(-3, -19.2, 2.2, 10);
      ctx.fillRect(0.8, -19.2, 2.2, 10);
    }

    ctx.fillStyle = h.visor;
    ctx.beginPath();
    ctx.moveTo(-13, -9.5);
    ctx.quadraticCurveTo(0, -13, 13, -9.5);
    ctx.lineTo(11, -7);
    ctx.quadraticCurveTo(0, -9.2, -11, -7);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = h.strap;
    ctx.fillRect(-16.8, -6.5, 3.4, 7.5);
    ctx.fillRect(13.4, -6.5, 3.4, 7.5);

    ctx.fillStyle = '#0c1017';
    drawRRect(ctx, -14.2, -8.5, 28.4, 12.2, 4.8);
    ctx.fill();
    ctx.fillStyle = h.goggles;
    drawRRect(ctx, -12.4, -6.8, 24.8, 9.0, 3.8);
    ctx.fill();

    ctx.save();
    drawRRect(ctx, -12.4, -6.8, 24.8, 9.0, 3.8);
    ctx.clip();
    const gx = -18 + glintPhase * 42;
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.moveTo(gx, -8);
    ctx.lineTo(gx + 5.5, -8);
    ctx.lineTo(gx + 1.5, 4);
    ctx.lineTo(gx - 4, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.restore();
    return;
  }

  if (style === 'street_full' || style === 'aero_track') {
    ctx.fillStyle = h.shell;
    ctx.beginPath();
    ctx.moveTo(-16.2, 3);
    ctx.bezierCurveTo(-17.5, -12.5, -8.5, -19.5, 0, -19.5);
    ctx.bezierCurveTo(8.5, -19.5, 17.5, -12.5, 16.2, 3);
    ctx.bezierCurveTo(15.2, 13.5, 9, 17.8, 0, 18.2);
    ctx.bezierCurveTo(-9, 17.8, -15.2, 13.5, -16.2, 3);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.38)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = h.chin;
    ctx.beginPath();
    ctx.moveTo(-14.2, 5.5);
    ctx.quadraticCurveTo(0, 8.5, 14.2, 5.5);
    ctx.bezierCurveTo(13, 14, 7.5, 17.4, 0, 17.8);
    ctx.bezierCurveTo(-7.5, 17.4, -13, 14, -14.2, 5.5);
    ctx.closePath();
    ctx.fill();

    if (h.brandDecal === 'redbull') {
      // Red Bull silver crown panels + yellow sun + red center strip
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.moveTo(-13.5, -9);
      ctx.quadraticCurveTo(-9, -18.5, -2.5, -19);
      ctx.lineTo(-4.5, -9.8);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(13.5, -9);
      ctx.quadraticCurveTo(9, -18.5, 2.5, -19);
      ctx.lineTo(4.5, -9.8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(0, -13.8, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(-2.8, -14.2);
      ctx.lineTo(0, -12.4);
      ctx.lineTo(2.8, -14.2);
      ctx.lineTo(1.2, -15.4);
      ctx.lineTo(0, -14.4);
      ctx.lineTo(-1.2, -15.4);
      ctx.closePath();
      ctx.fill();
    } else if (h.brandDecal === 'nike') {
      ctx.fillStyle = h.stripe;
      ctx.beginPath();
      ctx.moveTo(-7.2, -14.2);
      ctx.quadraticCurveTo(-1.5, -11.2, 7.2, -15.6);
      ctx.quadraticCurveTo(0.2, -12.6, -4.4, -13.6);
      ctx.closePath();
      ctx.fill();
    } else if (h.brandDecal === 'alpinestars') {
      ctx.fillStyle = '#e11d48';
      ctx.fillRect(-3.8, -19, 7.6, 2.8);
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(-3.4, -10.8);
      ctx.lineTo(0, -16.6);
      ctx.lineTo(3.4, -10.8);
      ctx.lineTo(1.5, -10.8);
      ctx.lineTo(0, -13.8);
      ctx.lineTo(-1.5, -10.8);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = h.stripe;
      ctx.beginPath();
      ctx.moveTo(-5.5, -18.8);
      ctx.lineTo(-2.5, -19.2);
      ctx.lineTo(-3.5, -9.2);
      ctx.lineTo(-7.5, -9.5);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(5.5, -18.8);
      ctx.lineTo(2.5, -19.2);
      ctx.lineTo(3.5, -9.2);
      ctx.lineTo(7.5, -9.5);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = '#0a0e14';
    ctx.beginPath();
    ctx.moveTo(-14.2, -7.2);
    ctx.quadraticCurveTo(0, -10.8, 14.2, -7.2);
    ctx.quadraticCurveTo(14.8, 1.5, 11.6, 5.2);
    ctx.quadraticCurveTo(0, 7.8, -11.6, 5.2);
    ctx.quadraticCurveTo(-14.8, 1.5, -14.2, -7.2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = h.visor;
    ctx.beginPath();
    ctx.moveTo(-12.8, -5.8);
    ctx.quadraticCurveTo(0, -9.2, 12.8, -5.8);
    ctx.quadraticCurveTo(13.2, 0.8, 10.5, 4.0);
    ctx.quadraticCurveTo(0, 6.2, -10.5, 4.0);
    ctx.quadraticCurveTo(-13.2, 0.8, -12.8, -5.8);
    ctx.closePath();
    ctx.fill();

    ctx.save();
    ctx.clip();
    const gx = -18 + glintPhase * 42;
    ctx.fillStyle = 'rgba(255,255,255,0.34)';
    ctx.beginPath();
    ctx.moveTo(gx, -10);
    ctx.lineTo(gx + 6, -10);
    ctx.lineTo(gx + 1, 8);
    ctx.lineTo(gx - 5, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#090c11';
    drawRRect(ctx, -4.5, 9.6, 9, 4.2, 1.6);
    ctx.fill();
    ctx.fillStyle = h.goggles;
    ctx.globalAlpha = 0.7;
    ctx.fillRect(-3.2, 11.2, 6.4, 1.2);
    ctx.globalAlpha = 1;

    ctx.restore();
    return;
  }

  // Front-facing MX ('mx_peak' / 'horned_mx')
  ctx.fillStyle = h.shell;
  ctx.beginPath();
  ctx.moveTo(-16, 2);
  ctx.bezierCurveTo(-17.2, -12.5, -8.5, -19, 0, -19);
  ctx.bezierCurveTo(8.5, -19, 17.2, -12.5, 16, 2);
  ctx.lineTo(13.2, 12.5);
  ctx.lineTo(0, 17.8);
  ctx.lineTo(-13.2, 12.5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.38)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = h.stripe;
  ctx.beginPath();
  ctx.moveTo(-15.2, -1);
  ctx.lineTo(-11, -6);
  ctx.lineTo(-10.5, 3);
  ctx.lineTo(-14.5, 5);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(15.2, -1);
  ctx.lineTo(11, -6);
  ctx.lineTo(10.5, 3);
  ctx.lineTo(14.5, 5);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = h.strap;
  ctx.fillRect(-16.2, -5.5, 3.2, 7.2);
  ctx.fillRect(13.0, -5.5, 3.2, 7.2);

  ctx.fillStyle = '#090d14';
  drawRRect(ctx, -13, -8.2, 26, 12.5, 4);
  ctx.fill();

  ctx.fillStyle = '#151b24';
  drawRRect(ctx, -11.8, -6.8, 23.6, 9.6, 3.2);
  ctx.fill();
  ctx.fillStyle = h.goggles;
  drawRRect(ctx, -10.4, -5.5, 20.8, 7.2, 2.5);
  ctx.fill();

  ctx.fillStyle = '#151b24';
  ctx.beginPath();
  ctx.moveTo(-2.8, 2);
  ctx.lineTo(0, -0.5);
  ctx.lineTo(2.8, 2);
  ctx.closePath();
  ctx.fill();

  ctx.save();
  drawRRect(ctx, -10.4, -5.5, 20.8, 7.2, 2.5);
  ctx.clip();
  const gx = -16 + glintPhase * 36;
  ctx.fillStyle = 'rgba(255,255,255,0.48)';
  ctx.beginPath();
  ctx.moveTo(gx, -7);
  ctx.lineTo(gx + 5, -7);
  ctx.lineTo(gx + 1.5, 3);
  ctx.lineTo(gx - 3.5, 3);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = h.chin;
  ctx.beginPath();
  ctx.moveTo(-12.5, 4.8);
  ctx.lineTo(-4.8, 4.2);
  ctx.lineTo(0, 6.2);
  ctx.lineTo(4.8, 4.2);
  ctx.lineTo(12.5, 4.8);
  ctx.lineTo(10.8, 15);
  ctx.lineTo(0, 18.6);
  ctx.lineTo(-10.8, 15);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = '#090c11';
  ctx.beginPath();
  ctx.moveTo(-4.6, 8.2);
  ctx.lineTo(4.6, 8.2);
  ctx.lineTo(3.6, 15.2);
  ctx.lineTo(0, 16.4);
  ctx.lineTo(-3.6, 15.2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = h.stripe;
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(-3.4, 10.6);
  ctx.lineTo(3.4, 10.6);
  ctx.moveTo(-3.0, 12.8);
  ctx.lineTo(3.0, 12.8);
  ctx.stroke();

  ctx.fillStyle = h.visor;
  ctx.beginPath();
  ctx.moveTo(-14.5, -10);
  ctx.quadraticCurveTo(0, -21.5, 14.5, -10);
  ctx.quadraticCurveTo(0, -14.2, -14.5, -10);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1;
  ctx.stroke();

  if (h.brandDecal === 'fox') {
    ctx.fillStyle = h.stripe;
    ctx.beginPath();
    ctx.moveTo(-3.8, -16.8);
    ctx.lineTo(-1.8, -14.8);
    ctx.lineTo(0, -15.4);
    ctx.lineTo(1.8, -14.8);
    ctx.lineTo(3.8, -16.8);
    ctx.lineTo(2.8, -13.0);
    ctx.lineTo(0, -11.4);
    ctx.lineTo(-2.8, -13.0);
    ctx.closePath();
    ctx.fill();
  } else if (h.brandDecal === 'monster') {
    ctx.fillStyle = '#84cc16';
    ctx.fillRect(-3.6, -16.6, 1.3, 4.8);
    ctx.fillRect(-0.65, -17.4, 1.3, 5.6);
    ctx.fillRect(2.3, -16.6, 1.3, 4.8);
  }

  ctx.restore();
}

function drawFrontRiderAvatar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  groundY: number,
  scale: number,
  outfit: RiderOutfit,
  scooterAccent: string,
  helmet: MotocrossHelmet,
  t: number
) {
  ctx.save();
  ctx.translate(cx, groundY);
  ctx.scale(scale, scale);

  const breathe = Math.sin(t * 2.2) * 1.25;
  const sway = Math.sin(t * 1.4) * 1.0;
  const headBob = Math.sin(t * 2.2 + 0.5) * 0.03;
  const glintPhase = (t * 0.55) % 1;

  void scooterAccent;
  const stripeColor = outfit.stripe === 'auto' ? '#ff6a1a' : outfit.stripe;
  const shoeAccent = outfit.shoeAccent === 'auto' ? '#ff6a1a' : outfit.shoeAccent;
  const garment = outfit.garmentStyle ?? 'hoodie';
  const pantsStyle = outfit.pantsStyle ?? 'cargo';
  const shoeStyle = outfit.shoeStyle ?? 'hightop';

  const hipY = -66 + breathe * 0.4;
  const shY = -114 + breathe;
  const shX = sway * 0.6;
  const headY = -140 + breathe;
  const headX = sway * 0.7;

  const lKnee = { x: -12, y: -33 };
  const rKnee = { x: 13, y: -33 };
  const lFoot = { x: -13, y: -5 };
  const rFoot = { x: 14, y: -5 };

  const lElbow = { x: -25 + sway * 0.3, y: -88 + breathe * 0.6 };
  const lHand = { x: -23 + sway * 0.4, y: -62 + breathe * 0.4 };
  const rElbow = { x: 25 + sway * 0.3, y: -88 + breathe * 0.6 };
  const rHand = { x: 24 + sway * 0.4, y: -63 + breathe * 0.4 };

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.44)';
  ctx.beginPath();
  ctx.ellipse(0, 1, 24, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs
  const legW = pantsStyle === 'cargo' ? 15.5 : 13.8;
  drawCapsule(ctx, -9, hipY, lKnee.x, lKnee.y, legW, outfit.pantsBack, outfit.hoodieOutline);
  drawCapsule(ctx, lKnee.x, lKnee.y, lFoot.x, lFoot.y, legW - 1.2, outfit.pants, outfit.hoodieOutline);
  drawCapsule(ctx, 9, hipY, rKnee.x, rKnee.y, legW, outfit.pantsBack, outfit.hoodieOutline);
  drawCapsule(ctx, rKnee.x, rKnee.y, rFoot.x, rFoot.y, legW - 1.2, outfit.pants, outfit.hoodieOutline);

  if (pantsStyle === 'cargo') {
    ctx.fillStyle = outfit.pantsPocket;
    drawRRect(ctx, lKnee.x - 9, lKnee.y - 12, 5, 11, 2);
    ctx.fill();
    drawRRect(ctx, rKnee.x + 4, rKnee.y - 12, 5, 11, 2);
    ctx.fill();
  } else if (pantsStyle === 'track') {
    ctx.strokeStyle = stripeColor;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-14, hipY + 4);
    ctx.lineTo(lFoot.x - 5.5, lFoot.y - 4);
    ctx.moveTo(14, hipY + 4);
    ctx.lineTo(rFoot.x + 5.5, rFoot.y - 4);
    ctx.stroke();
  } else if (pantsStyle === 'mx_pants') {
    ctx.fillStyle = outfit.kneePad;
    drawRRect(ctx, lKnee.x - 5, lKnee.y - 5, 10, 10, 3);
    ctx.fill();
    drawRRect(ctx, rKnee.x - 5, rKnee.y - 5, 10, 10, 3);
    ctx.fill();
  } else if (pantsStyle === 'ripped_jeans') {
    ctx.fillStyle = '#c8a58b';
    ctx.fillRect(lKnee.x - 3.5, lKnee.y - 2, 7, 3.2);
    ctx.fillRect(rKnee.x - 3.5, rKnee.y - 2, 7, 3.2);
  }

  // Shoes
  for (const fx of [lFoot.x, rFoot.x]) {
    const fy = fx === lFoot.x ? lFoot.y : rFoot.y;
    const bootH = shoeStyle === 'mx_boot' ? 14 : 9.5;
    ctx.fillStyle = outfit.shoeUpper;
    drawRRect(ctx, fx - 7.5, fy - bootH + 3, 15, bootH, 4);
    ctx.fill();
    ctx.strokeStyle = outfit.hoodieOutline;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = outfit.shoeSole;
    drawRRect(ctx, fx - 8, fy + 1.5, 16, 4.2, 2);
    ctx.fill();

    ctx.fillStyle = shoeAccent;
    ctx.fillRect(fx - 4, fy - bootH + 5.5, 8, 2);
  }

  if (garment === 'hoodie' || garment === 'stunt_backpack' || garment === 'puffer') {
    ctx.fillStyle = outfit.hood;
    ctx.beginPath();
    ctx.ellipse(shX, shY - 2, 16, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = outfit.hoodieOutline;
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  // Arms
  const armW = garment === 'puffer' ? 13 : 10.8;
  drawCapsule(ctx, shX - 16, shY + 5, lElbow.x, lElbow.y, armW, outfit.sleeve, outfit.hoodieOutline);
  drawCapsule(ctx, lElbow.x, lElbow.y, lHand.x, lHand.y, armW - 1.2, outfit.sleeve, outfit.hoodieOutline);
  drawCapsule(ctx, shX + 16, shY + 5, rElbow.x, rElbow.y, armW, outfit.sleeve, outfit.hoodieOutline);
  drawCapsule(ctx, rElbow.x, rElbow.y, rHand.x, rHand.y, armW - 1.2, outfit.sleeve, outfit.hoodieOutline);

  ctx.fillStyle = outfit.cuff;
  ctx.beginPath();
  ctx.arc(lHand.x, lHand.y, 4.5, 0, Math.PI * 2);
  ctx.arc(rHand.x, rHand.y, 4.5, 0, Math.PI * 2);
  ctx.fill();

  for (const hand of [lHand, rHand]) {
    ctx.fillStyle = outfit.glove;
    ctx.beginPath();
    ctx.arc(hand.x, hand.y + 1.5, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = outfit.gloveKnuckle;
    ctx.fillRect(hand.x - 3.2, hand.y - 0.5, 6.4, 2.2);
  }

  // Torso
  const torsoW = garment === 'puffer' ? 40 : 35;
  const torsoTopY = shY - 1;
  const torsoH = hipY - torsoTopY + 8;

  ctx.fillStyle = outfit.hoodie;
  drawRRect(ctx, shX - torsoW / 2, torsoTopY, torsoW, torsoH, 10);
  ctx.fill();

  ctx.fillStyle = outfit.hoodieShade;
  drawRRect(ctx, shX - torsoW / 2, torsoTopY + 2, 7, torsoH - 4, 4);
  ctx.fill();
  drawRRect(ctx, shX + torsoW / 2 - 7, torsoTopY + 2, 7, torsoH - 4, 4);
  ctx.fill();

  ctx.strokeStyle = outfit.hoodieOutline;
  ctx.lineWidth = 1.6;
  drawRRect(ctx, shX - torsoW / 2, torsoTopY, torsoW, torsoH, 10);
  ctx.stroke();

  if (garment === 'puffer') {
    ctx.strokeStyle = outfit.hoodieShade;
    ctx.lineWidth = 1.6;
    for (let by = torsoTopY + 11; by < torsoTopY + torsoH - 6; by += 11) {
      ctx.beginPath();
      ctx.moveTo(shX - torsoW / 2 + 2, by);
      ctx.lineTo(shX + torsoW / 2 - 2, by);
      ctx.stroke();
    }
    ctx.strokeStyle = outfit.cuff;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(shX, torsoTopY + 2);
    ctx.lineTo(shX, torsoTopY + torsoH - 2);
    ctx.stroke();
  } else if (garment === 'windbreaker' || garment === 'cyber_anorak') {
    ctx.fillStyle = stripeColor;
    ctx.beginPath();
    ctx.moveTo(shX - torsoW / 2 + 2, torsoTopY + 14);
    ctx.lineTo(shX, torsoTopY + 25);
    ctx.lineTo(shX + torsoW / 2 - 2, torsoTopY + 14);
    ctx.lineTo(shX + torsoW / 2 - 2, torsoTopY + 19);
    ctx.lineTo(shX, torsoTopY + 30);
    ctx.lineTo(shX - torsoW / 2 + 2, torsoTopY + 19);
    ctx.closePath();
    ctx.fill();
    if (garment === 'cyber_anorak') {
      ctx.fillStyle = outfit.hoodieShade;
      drawRRect(ctx, shX - 10, torsoTopY + 30, 20, 12, 3);
      ctx.fill();
    }
  } else if (garment === 'tactical_vest') {
    ctx.fillStyle = outfit.hoodieShade;
    drawRRect(ctx, shX - 13.5, torsoTopY + 6, 27, torsoH - 12, 5);
    ctx.fill();
    ctx.strokeStyle = stripeColor;
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.fillStyle = outfit.cuff;
    drawRRect(ctx, shX - 10.5, torsoTopY + 24, 9, 10, 2);
    ctx.fill();
    drawRRect(ctx, shX + 1.5, torsoTopY + 24, 9, 10, 2);
    ctx.fill();
  } else if (garment === 'leather_biker') {
    ctx.fillStyle = stripeColor;
    ctx.beginPath();
    ctx.moveTo(shX - 9, torsoTopY + 3);
    ctx.lineTo(shX - 2, torsoTopY + 14);
    ctx.lineTo(shX - 12, torsoTopY + 14);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(shX - 4, torsoTopY + 5);
    ctx.lineTo(shX + 4, torsoTopY + torsoH - 6);
    ctx.stroke();
    ctx.fillStyle = '#0f1318';
    ctx.fillRect(shX - torsoW / 2 + 1, torsoTopY + torsoH - 8, torsoW - 2, 5);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(shX - 3.5, torsoTopY + torsoH - 8, 7, 5);
  } else if (garment === 'denim_street') {
    ctx.strokeStyle = outfit.hoodieOutline;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(shX, torsoTopY + 4);
    ctx.lineTo(shX, torsoTopY + torsoH - 2);
    ctx.stroke();
    ctx.fillStyle = outfit.hoodieShade;
    drawRRect(ctx, shX - 13, torsoTopY + 12, 9, 9, 2);
    ctx.fill();
    drawRRect(ctx, shX + 4, torsoTopY + 12, 9, 9, 2);
    ctx.fill();
  } else if (garment === 'mx_jersey' || garment === 'race_suit') {
    ctx.fillStyle = stripeColor;
    ctx.fillRect(shX - torsoW / 2 + 2, torsoTopY + 10, torsoW - 4, 5);
    if (outfit.raceNum) {
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 12px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(outfit.raceNum, shX, torsoTopY + 32);
    }
  } else if (garment === 'flame_bomber') {
    ctx.fillStyle = stripeColor;
    ctx.beginPath();
    ctx.moveTo(shX - torsoW / 2 + 2, torsoTopY + torsoH - 2);
    ctx.lineTo(shX - 10, torsoTopY + torsoH - 18);
    ctx.lineTo(shX - 2, torsoTopY + torsoH - 9);
    ctx.lineTo(shX + 5, torsoTopY + torsoH - 20);
    ctx.lineTo(shX + torsoW / 2 - 2, torsoTopY + torsoH - 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = outfit.cuff;
    ctx.fillRect(shX - torsoW / 2 + 1, torsoTopY + torsoH - 5, torsoW - 2, 5);
  } else {
    ctx.fillStyle = stripeColor;
    drawRRect(ctx, shX - 9, torsoTopY + 14, 18, 3.5, 1.5);
    ctx.fill();
    ctx.fillStyle = outfit.hoodieShade;
    drawRRect(ctx, shX - 12, torsoTopY + torsoH - 19, 24, 14, 4);
    ctx.fill();
    ctx.strokeStyle = stripeColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(shX - 4, torsoTopY + 2);
    ctx.lineTo(shX - 4.5, torsoTopY + 12);
    ctx.moveTo(shX + 4, torsoTopY + 2);
    ctx.lineTo(shX + 4.5, torsoTopY + 12);
    ctx.stroke();

    if (garment === 'stunt_backpack') {
      ctx.fillStyle = '#0e1116';
      ctx.fillRect(shX - 13, torsoTopY + 1, 4.5, 28);
      ctx.fillRect(shX + 8.5, torsoTopY + 1, 4.5, 28);
      ctx.fillStyle = stripeColor;
      ctx.fillRect(shX - 9, torsoTopY + 18, 18, 2.5);
    }
  }

  // Front-facing helmet looking straight at viewer
  ctx.save();
  ctx.translate(headX, headY);
  ctx.rotate(headBob);
  drawFrontHelmet(ctx, 0, 0, 17.8, helmet, glintPhase);
  ctx.restore();

  ctx.restore();
}

function drawUpgradedCityBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  timeOfDay: TimeOfDay,
  accentColor: string,
  t: number
) {
  const isNight = timeOfDay === 'night';
  const groundY = Math.round(h * 0.76);

  // Sky + urban light dome
  const sky = ctx.createLinearGradient(0, 0, 0, groundY);
  if (isNight) {
    sky.addColorStop(0, '#040814');
    sky.addColorStop(0.55, '#0b1630');
    sky.addColorStop(1, '#1c2b4a');
  } else {
    sky.addColorStop(0, '#2c689c');
    sky.addColorStop(0.6, '#6ca4cc');
    sky.addColorStop(1, '#bdd8ea');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, groundY);

  if (isNight) {
    // Twinkling stars & crescent moon
    for (let i = 0; i < 24; i++) {
      const sx = ((i * 89 + 23) % Math.max(100, w - 20)) + 10;
      const sy = ((i * 41 + 11) % Math.max(40, groundY * 0.52)) + 6;
      const tw = 0.25 + 0.55 * Math.abs(Math.sin(t * 1.4 + i));
      ctx.fillStyle = `rgba(226, 238, 255, ${tw.toFixed(2)})`;
      ctx.fillRect(sx, sy, 1.8, 1.8);
    }
    const moonX = w * 0.84;
    const moonY = Math.max(18, h * 0.16);
    const moonGlow = ctx.createRadialGradient(moonX, moonY, 2, moonX, moonY, 36);
    moonGlow.addColorStop(0, 'rgba(255, 246, 206, 0.4)');
    moonGlow.addColorStop(1, 'rgba(255, 246, 206, 0)');
    ctx.fillStyle = moonGlow;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff5d4';
    ctx.beginPath();
    ctx.arc(moonX, moonY, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#071024';
    ctx.beginPath();
    ctx.arc(moonX + 3.5, moonY - 1.5, 7.2, 0, Math.PI * 2);
    ctx.fill();

    // Horizon warm city glow
    const dome = ctx.createLinearGradient(0, groundY - 60, 0, groundY);
    dome.addColorStop(0, 'rgba(255,120,55,0)');
    dome.addColorStop(1, 'rgba(255,120,55,0.16)');
    ctx.fillStyle = dome;
    ctx.fillRect(0, groundY - 60, w, 60);
  }

  // Far downtown skyscrapers with spires
  const bScale = Math.max(1, h / 170);
  const farTowers = [
    { x: 14, bw: 44, bh: 92 * bScale, spire: 18, crown: '#38bdf8' },
    { x: 112, bw: 52, bh: 108 * bScale, spire: 26, crown: '#ff6a1a' },
    { x: 224, bw: 48, bh: 88 * bScale, spire: 0, crown: '#a78bfa' },
    { x: 332, bw: 58, bh: 112 * bScale, spire: 24, crown: '#38bdf8' },
    { x: 452, bw: 48, bh: 94 * bScale, spire: 14, crown: '#34d399' },
    { x: 562, bw: 54, bh: 104 * bScale, spire: 22, crown: '#ff6a1a' },
  ];
  for (let i = 0; i < farTowers.length; i++) {
    const tw = farTowers[i];
    if (tw.x > w) break;
    const top = Math.max(12, groundY - tw.bh);
    ctx.fillStyle = isNight ? '#0c1528' : '#587492';
    ctx.fillRect(tw.x, top, tw.bw, groundY - top);
    if (tw.spire > 0) {
      ctx.fillRect(tw.x + tw.bw * 0.48, Math.max(4, top - tw.spire), 2.5, tw.spire);
      if (isNight) {
        const blink = 0.35 + 0.65 * Math.abs(Math.sin(t * 2.4 + i));
        ctx.fillStyle = `rgba(255,70,60,${blink.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(tw.x + tw.bw * 0.48 + 1.2, Math.max(4, top - tw.spire), 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (isNight) {
      ctx.fillStyle = tw.crown;
      ctx.globalAlpha = 0.55;
      ctx.fillRect(tw.x, top, tw.bw, 2);
      ctx.globalAlpha = 1;
    }
  }

  // Foreground modern city blocks + lit storefront awnings
  const buildings = [
    { x: 4, bw: 44, bh: 64 * bScale },
    { x: 54, bw: 38, bh: 48 * bScale },
    { x: 98, bw: 50, bh: 74 * bScale },
    { x: 154, bw: 40, bh: 56 * bScale },
    { x: 202, bw: 56, bh: 68 * bScale },
    { x: 266, bw: 44, bh: 54 * bScale },
    { x: 318, bw: 54, bh: 72 * bScale },
    { x: 380, bw: 48, bh: 58 * bScale },
    { x: 436, bw: 58, bh: 76 * bScale },
    { x: 502, bw: 50, bh: 62 * bScale },
    { x: 560, bw: 60, bh: 70 * bScale },
  ];
  for (let i = 0; i < buildings.length; i++) {
    const b = buildings[i];
    if (b.x > w) break;
    const top = Math.max(14, groundY - b.bh);
    ctx.fillStyle = isNight ? '#111b2f' : '#4a5a70';
    ctx.fillRect(b.x, top, b.bw, groundY - top);
    // Cornice
    ctx.fillStyle = isNight ? '#1b2842' : 'rgba(255,255,255,0.22)';
    ctx.fillRect(b.x - 1, top, b.bw + 2, 3);

    const shopH = Math.min(20, (groundY - top) * 0.25);
    for (let wy = top + 9; wy < groundY - shopH - 8; wy += 10) {
      for (let wx = b.x + 6; wx < b.x + b.bw - 6; wx += 9) {
        const lit = (wx * 7 + wy * 13) % 5 !== 0;
        if (isNight && lit) {
          ctx.fillStyle =
            (wx + wy) % 3 === 0 ? 'rgba(255,214,120,0.72)' : 'rgba(130,205,255,0.48)';
          ctx.fillRect(wx, wy, 4.2, 5.5);
        } else if (!isNight) {
          ctx.fillStyle = 'rgba(219,234,254,0.38)';
          ctx.fillRect(wx, wy, 4.2, 5.5);
        }
      }
    }

    // Ground storefront glow
    const shopY = groundY - shopH;
    const shopAccent = i % 3 === 0 ? '#ff6a1a' : i % 3 === 1 ? '#38bdf8' : '#10b981';
    ctx.fillStyle = isNight ? shopAccent : 'rgba(255,255,255,0.35)';
    ctx.globalAlpha = isNight ? 0.35 : 0.45;
    ctx.fillRect(b.x + 4, shopY + 4, b.bw - 8, shopH - 6);
    ctx.globalAlpha = 1;
  }

  // City boulevard trees
  for (let tx = 38; tx < w - 20; tx += 140) {
    ctx.fillStyle = isNight ? '#2c231e' : '#5b4434';
    ctx.fillRect(tx - 1.5, groundY - 20, 3, 20);
    ctx.fillStyle = isNight ? '#16362e' : '#3a7a56';
    ctx.beginPath();
    ctx.arc(tx, groundY - 26, 11, 0, Math.PI * 2);
    ctx.fill();
  }

  // Curved modern city streetlamps with warm amber pool
  for (let lx = w * 0.16; lx < w; lx += Math.max(150, w * 0.38)) {
    ctx.fillStyle = isNight ? '#263042' : '#4a5568';
    ctx.fillRect(lx, h * 0.1, 3.5, groundY - h * 0.1);
    ctx.beginPath();
    ctx.moveTo(lx + 1.5, h * 0.1);
    ctx.quadraticCurveTo(lx + 10, h * 0.06, lx + 18, h * 0.11);
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = isNight ? '#344156' : '#5a667a';
    ctx.stroke();
    ctx.fillStyle = isNight ? '#ffeba8' : '#e2e8f0';
    ctx.fillRect(lx + 11, h * 0.105, 8, 2.5);
    if (isNight) {
      const glow = ctx.createRadialGradient(
        lx + 15,
        h * 0.11,
        1,
        lx + 15,
        h * 0.32,
        Math.max(46, h * 0.38)
      );
      glow.addColorStop(0, 'rgba(255,212,126,0.42)');
      glow.addColorStop(1, 'rgba(255,212,126,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(lx - 45, 0, 120, groundY);
    }
  }

  // Granite curb + asphalt road
  ctx.fillStyle = isNight ? '#323c4d' : '#b7c2cf';
  ctx.fillRect(0, groundY - 3, w, 3);

  const roadGrad = ctx.createLinearGradient(0, groundY, 0, h);
  roadGrad.addColorStop(0, isNight ? '#1c222e' : '#313946');
  roadGrad.addColorStop(1, isNight ? '#0c1017' : '#1b2029');
  ctx.fillStyle = roadGrad;
  ctx.fillRect(0, groundY, w, h - groundY);

  // Subtle dashed city avenue lane line
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  const laneY = groundY + (h - groundY) * 0.56;
  for (let dx = 14; dx < w; dx += 44) {
    ctx.fillRect(dx, laneY, 22, 2);
  }

  if (isNight) {
    ctx.fillStyle = accentColor;
    ctx.globalAlpha = 0.15;
    ctx.beginPath();
    ctx.ellipse(w * 0.52, groundY + 14, w * 0.28, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

export function RiderAvatarStage({
  outfitId,
  helmetId,
  scooter,
  paint,
  lightId = 'stock',
  underglowId = 'default',
  timeOfDay,
  compact = false,
  showcase = false,
  className = '',
}: RiderAvatarStageProps) {
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const riderCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const lightSpec = getScooterLight(lightId);
  const underglowHex = getScooterUnderglowHex(scooter, underglowId) ?? scooter.accent;

  useEffect(() => {
    const cv = bgCanvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    const render = (nowMs: number) => {
      const rect = cv.getBoundingClientRect();
      const W = Math.max(220, Math.round(rect.width || 300));
      const H = Math.max(96, Math.round(rect.height || 118));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (cv.width !== W * dpr || cv.height !== H * dpr) {
        cv.width = W * dpr;
        cv.height = H * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      drawUpgradedCityBackdrop(ctx, W, H, timeOfDay, scooter.accent, nowMs / 1000);
      if (!reduceMotion) {
        rafId = requestAnimationFrame(render);
      }
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [timeOfDay, scooter.accent]);

  useEffect(() => {
    const cv = riderCanvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const outfit = getOutfit(outfitId);
    const helmet = getHelmet(helmetId);

    let rafId = 0;
    const render = (nowMs: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = 132;
      const H = 198;
      if (cv.width !== W * dpr || cv.height !== H * dpr) {
        cv.width = W * dpr;
        cv.height = H * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      drawFrontRiderAvatar(
        ctx,
        W / 2,
        184,
        1.0,
        outfit,
        scooter.accent,
        helmet,
        reduceMotion ? 0 : nowMs / 1000
      );
      if (!reduceMotion) {
        rafId = requestAnimationFrame(render);
      }
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [outfitId, helmetId, scooter.accent]);

  const containerHeight = showcase
    ? 'flex-1 min-h-[180px] xl:min-h-[240px] rounded-2xl px-6 pb-4'
    : compact
      ? 'h-[104px] rounded-[16px] px-3 pb-2'
      : 'h-[154px] rounded-2xl px-4 pb-2.5';

  const riderSizeClass = showcase
    ? 'w-[164px] h-[246px] lg:w-[196px] lg:h-[294px] shrink-0 -mr-4'
    : compact
      ? 'w-[68px] h-[104px] shrink-0 -mr-2'
      : 'w-[86px] h-[132px] shrink-0 -mr-2';

  const scooterSizeClass = showcase
    ? 'w-[280px] h-[230px] lg:w-[340px] lg:h-[280px] shrink-0 flex items-end justify-center'
    : compact
      ? 'w-[112px] h-[94px] shrink-0 flex items-end justify-center'
      : 'w-[144px] h-[120px] shrink-0 flex items-end justify-center';

  return (
    <div
      className={`relative overflow-hidden border border-white/12 flex items-end justify-center select-none ${containerHeight} ${className}`}
    >
      <canvas ref={bgCanvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />

      {/* Headlight beam & scooter underglow */}
      <div
        className={`absolute rounded-full blur-xl pointer-events-none opacity-65 ${
          showcase ? 'right-16 bottom-16 w-44 h-16' : 'right-8 bottom-8 w-24 h-10'
        }`}
        style={{
          background: `radial-gradient(circle, ${lightSpec.coreHex}, transparent 70%)`,
        }}
      />
      <div
        className={`absolute rounded-full blur-md pointer-events-none opacity-80 ${
          showcase ? 'right-20 bottom-6 w-52 h-4' : 'right-10 bottom-2 w-28 h-3'
        }`}
        style={{ background: underglowHex }}
      />

      {/* Front-facing Rider + Scooter */}
      <div className="relative z-10 flex items-end justify-center gap-1 w-full">
        <canvas ref={riderCanvasRef} className={riderSizeClass} />
        <div className={scooterSizeClass}>
          <ScooterThumb
            scooter={scooter}
            paint={paint}
            className="w-full h-full object-contain drop-shadow-[0_14px_20px_rgba(0,0,0,0.7)]"
          />
        </div>
      </div>
    </div>
  );
}
