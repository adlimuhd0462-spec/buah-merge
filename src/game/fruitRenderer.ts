import { FRUIT_TIERS } from './fruits';

export function drawFruit(
  ctx: CanvasRenderingContext2D,
  tier: number,
  x: number,
  y: number,
  radius: number,
  angle = 0,
  options?: {
    inDanger?: boolean;
    dangerPulse?: number;
    alpha?: number;
    popScale?: number;
    squashOffset?: number;
    squashAngle?: number;
  }
) {
  const def = FRUIT_TIERS[tier];
  if (!def) return;

  const scale = options?.popScale !== undefined ? easeOutBack(options.popScale) : 1;
  const r = Math.max(2, radius * scale);
  const rawSquash = options?.squashOffset ?? 0;
  const s = Math.max(-0.22, Math.min(0.24, rawSquash));

  ctx.save();
  if (options?.alpha !== undefined) {
    ctx.globalAlpha = options.alpha;
  }
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Directional area-preserving squash-and-stretch spring
  if (Math.abs(s) > 0.001) {
    const sqAngle = options?.squashAngle ?? 0;
    ctx.rotate(sqAngle);
    ctx.scale(1 - s, 1 + s);
    ctx.rotate(-sqAngle);
  }

  switch (tier) {
    case 0:
      drawCalamansi(ctx, r, def);
      break;
    case 1:
      drawLongan(ctx, r, def);
      break;
    case 2:
      drawLychee(ctx, r, def);
      break;
    case 3:
      drawRambutan(ctx, r, def);
      break;
    case 4:
      drawMangosteen(ctx, r, def);
      break;
    case 5:
      drawStarfruit(ctx, r, def);
      break;
    case 6:
      drawGuava(ctx, r, def);
      break;
    case 7:
      drawMango(ctx, r, def);
      break;
    case 8:
      drawPapaya(ctx, r, def);
      break;
    case 9:
      drawDurian(ctx, r, def);
      break;
  }

  // Danger overlay pulse when settled above Danger Line
  if (options?.inDanger && options.dangerPulse !== undefined) {
    const pulseAlpha = 0.16 + 0.22 * (0.5 + 0.5 * Math.sin(options.dangerPulse * Math.PI * 2));
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.99, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(239, 68, 68, ${pulseAlpha})`;
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, r * 0.06);
    ctx.strokeStyle = `rgba(239, 68, 68, ${Math.min(0.9, pulseAlpha * 2.2)})`;
    ctx.stroke();
  }

  ctx.restore();
}

function easeOutBack(t: number): number {
  if (t >= 1) return 1;
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function makeSphereGradient(
  ctx: CanvasRenderingContext2D,
  r: number,
  light: string,
  mid: string,
  dark: string
) {
  const grad = ctx.createRadialGradient(-r * 0.32, -r * 0.34, r * 0.08, 0, 0, r * 1.04);
  grad.addColorStop(0, light);
  grad.addColorStop(0.55, mid);
  grad.addColorStop(1, dark);
  return grad;
}

function drawGlossHighlight(ctx: CanvasRenderingContext2D, r: number, opacity = 0.55) {
  ctx.save();
  ctx.rotate(-0.55);
  ctx.beginPath();
  ctx.ellipse(-r * 0.2, -r * 0.48, r * 0.32, r * 0.14, 0, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(255, 255, 255, ${opacity})`;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(r * 0.18, -r * 0.44, r * 0.075, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(255, 255, 255, ${opacity * 0.85})`;
  ctx.fill();
  ctx.restore();
}

// 0: Calamansi (Limau Kasturi) - exact 1:1 radius
function drawCalamansi(ctx: CanvasRenderingContext2D, r: number, def: (typeof FRUIT_TIERS)[0]) {
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = makeSphereGradient(ctx, r, def.baseColor, def.midColor, def.darkColor);
  ctx.fill();
  ctx.lineWidth = Math.max(1.1, r * 0.07);
  ctx.strokeStyle = '#125316';
  ctx.stroke();

  // Citrus peel pores
  ctx.fillStyle = 'rgba(20, 90, 20, 0.25)';
  const pores = [
    [-0.4, 0.2],
    [-0.1, 0.52],
    [0.36, 0.38],
    [0.52, -0.12],
    [0.18, -0.45],
    [-0.48, -0.18],
  ];
  for (const [px, py] of pores) {
    ctx.beginPath();
    ctx.arc(px * r, py * r, Math.max(0.8, r * 0.055), 0, Math.PI * 2);
    ctx.fill();
  }

  // Stem dimple & mini leaf
  ctx.beginPath();
  ctx.arc(0, -r * 0.72, r * 0.14, 0, Math.PI * 2);
  ctx.fillStyle = '#145318';
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(r * 0.22, -r * 0.88, r * 0.24, r * 0.11, -0.4, 0, Math.PI * 2);
  ctx.fillStyle = '#4CCB33';
  ctx.fill();

  drawGlossHighlight(ctx, r, 0.5);
}

// 1: Longan (Mata Kucing) - exact 1:1 radius
function drawLongan(ctx: CanvasRenderingContext2D, r: number, def: (typeof FRUIT_TIERS)[0]) {
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = makeSphereGradient(ctx, r, def.baseColor, def.midColor, def.darkColor);
  ctx.fill();
  ctx.lineWidth = Math.max(1.1, r * 0.065);
  ctx.strokeStyle = '#6B4218';
  ctx.stroke();

  // Subtle leathery shell speckles
  ctx.fillStyle = 'rgba(92, 54, 18, 0.22)';
  const dots = [
    [-0.38, -0.12],
    [0.32, 0.22],
    [-0.14, 0.48],
    [0.44, -0.26],
    [-0.46, 0.32],
    [0.08, -0.32],
  ];
  for (const [dx, dy] of dots) {
    ctx.beginPath();
    ctx.arc(dx * r, dy * r, Math.max(0.8, r * 0.05), 0, Math.PI * 2);
    ctx.fill();
  }

  // Characteristic dark "cat's eye" stem scar
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.68, r * 0.22, r * 0.14, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#532E0E';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(0, -r * 0.68, r * 0.09, 0, Math.PI * 2);
  ctx.fillStyle = '#D9B174';
  ctx.fill();

  drawGlossHighlight(ctx, r, 0.36);
}

// 2: Lychee (Laici) - exact 1:1 radius with subtle surface pebble texture
function drawLychee(ctx: CanvasRenderingContext2D, r: number, def: (typeof FRUIT_TIERS)[0]) {
  ctx.beginPath();
  const lobes = 20;
  for (let i = 0; i <= lobes * 2; i++) {
    const a = (i / (lobes * 2)) * Math.PI * 2;
    const bump = i % 2 === 0 ? r * 1.015 : r * 0.985;
    const px = Math.cos(a) * bump;
    const py = Math.sin(a) * bump;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = makeSphereGradient(ctx, r, def.baseColor, def.midColor, def.darkColor);
  ctx.fill();
  ctx.lineWidth = Math.max(1.1, r * 0.06);
  ctx.strokeStyle = '#7A0D29';
  ctx.stroke();

  // Pebbled diamond tubercles
  const bumps = [
    [-0.42, -0.2],
    [-0.08, -0.34],
    [0.32, -0.26],
    [-0.5, 0.18],
    [-0.16, 0.08],
    [0.24, 0.12],
    [0.54, 0.04],
    [-0.24, 0.48],
    [0.16, 0.52],
    [0.42, 0.42],
  ];
  for (const [bx, by] of bumps) {
    ctx.beginPath();
    ctx.arc(bx * r, by * r, r * 0.11, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 195, 208, 0.28)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx * r + r * 0.02, by * r + r * 0.02, r * 0.075, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(130, 14, 45, 0.22)';
    ctx.fill();
  }

  // Stem cap
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.8, r * 0.22, r * 0.1, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#6A3B1E';
  ctx.fill();

  drawGlossHighlight(ctx, r, 0.45);
}

// 3: Rambutan - core shell matches exact 1:1 hitbox radius; hairs extend slightly outside
function drawRambutan(ctx: CanvasRenderingContext2D, r: number, def: (typeof FRUIT_TIERS)[0]) {
  const coreR = r;

  // Radiating curved hair fringe (rambut) drawn slightly outside coreR
  const hairCount = 24;
  for (let i = 0; i < hairCount; i++) {
    const a = (i / hairCount) * Math.PI * 2;
    const baseDist = coreR * 0.93;
    const tipDist = coreR * (i % 2 === 0 ? 1.15 : 1.09);
    const curl = (i % 2 === 0 ? 1 : -1) * 0.15;

    const x0 = Math.cos(a - 0.08) * baseDist;
    const y0 = Math.sin(a - 0.08) * baseDist;
    const x1 = Math.cos(a + 0.08) * baseDist;
    const y1 = Math.sin(a + 0.08) * baseDist;
    const cx = Math.cos(a + curl * 0.5) * (tipDist * 0.98);
    const cy = Math.sin(a + curl * 0.5) * (tipDist * 0.98);
    const tx = Math.cos(a + curl) * tipDist;
    const ty = Math.sin(a + curl) * tipDist;

    const hairGrad = ctx.createLinearGradient(
      (x0 + x1) * 0.5,
      (y0 + y1) * 0.5,
      tx,
      ty
    );
    hairGrad.addColorStop(0, '#C8171E');
    hairGrad.addColorStop(0.6, '#FF4C3B');
    hairGrad.addColorStop(1, '#AEE339');

    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx, cy, tx, ty);
    ctx.quadraticCurveTo(cx, cy, x1, y1);
    ctx.closePath();
    ctx.fillStyle = hairGrad;
    ctx.fill();
  }

  // Main crimson shell at exact 1:1 hitbox radius
  ctx.beginPath();
  ctx.arc(0, 0, coreR, 0, Math.PI * 2);
  ctx.fillStyle = makeSphereGradient(ctx, coreR, def.baseColor, def.midColor, def.darkColor);
  ctx.fill();
  ctx.lineWidth = Math.max(1.1, r * 0.045);
  ctx.strokeStyle = '#6A070D';
  ctx.stroke();

  // Inner surface hair tufts
  const innerTufts = [
    [-0.35, -0.28],
    [0.28, -0.3],
    [-0.25, 0.3],
    [0.32, 0.25],
    [0.02, 0.04],
  ];
  for (const [tx, ty] of innerTufts) {
    ctx.beginPath();
    ctx.moveTo(tx * coreR, ty * coreR);
    ctx.quadraticCurveTo(
      (tx + 0.14) * coreR,
      (ty - 0.16) * coreR,
      (tx + 0.24) * coreR,
      (ty - 0.08) * coreR
    );
    ctx.lineWidth = Math.max(1.4, r * 0.06);
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#A8E036';
    ctx.stroke();
  }

  drawGlossHighlight(ctx, coreR, 0.42);
}

// 4: Mangosteen (Manggis) - centered exact 1:1 circle with green calyx perched on rim
function drawMangosteen(ctx: CanvasRenderingContext2D, r: number, def: (typeof FRUIT_TIERS)[0]) {
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = makeSphereGradient(ctx, r, def.baseColor, def.midColor, def.darkColor);
  ctx.fill();
  ctx.lineWidth = Math.max(1.3, r * 0.045);
  ctx.strokeStyle = '#200527';
  ctx.stroke();

  // Subtle base calyx blossom mark
  ctx.save();
  ctx.translate(0, r * 0.72);
  ctx.fillStyle = 'rgba(202, 134, 214, 0.35)';
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.ellipse(
      Math.cos(a) * r * 0.09,
      Math.sin(a) * r * 0.05,
      r * 0.07,
      r * 0.035,
      a,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  ctx.restore();

  // Green 4-lobed calyx crown perched cleanly on top rim
  ctx.save();
  ctx.translate(0, -r * 0.8);
  const sepalAngles = [-0.75, -0.25, 0.25, 0.75];
  for (let i = 0; i < sepalAngles.length; i++) {
    ctx.save();
    ctx.rotate(sepalAngles[i]);
    ctx.beginPath();
    ctx.ellipse(0, r * 0.08, r * 0.24, r * 0.13, 0, 0, Math.PI * 2);
    ctx.fillStyle = i % 2 === 0 ? '#4CAF39' : '#65C947';
    ctx.fill();
    ctx.lineWidth = Math.max(1, r * 0.032);
    ctx.strokeStyle = '#215B18';
    ctx.stroke();
    ctx.restore();
  }
  // Woody stem
  ctx.beginPath();
  ctx.roundRect(-r * 0.07, -r * 0.24, r * 0.14, r * 0.22, r * 0.05);
  ctx.fillStyle = '#5B3A1D';
  ctx.fill();
  ctx.restore();

  drawGlossHighlight(ctx, r * 0.96, 0.44);
}

// 5: Starfruit (Belimbing) - 5-ribbed contour hugging exact 1:1 radius
function drawStarfruit(ctx: CanvasRenderingContext2D, r: number, def: (typeof FRUIT_TIERS)[0]) {
  const ribs = 5;
  ctx.beginPath();
  for (let i = 0; i <= 100; i++) {
    const a = (i / 100) * Math.PI * 2 - Math.PI / 2;
    const wave = 0.95 + 0.075 * Math.cos(a * ribs);
    const px = Math.cos(a) * r * wave;
    const py = Math.sin(a) * r * wave;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = makeSphereGradient(ctx, r, def.baseColor, def.midColor, def.darkColor);
  ctx.fill();
  ctx.lineWidth = Math.max(1.3, r * 0.04);
  ctx.strokeStyle = '#8F5300';
  ctx.stroke();

  // Rib creases & ridge accents
  for (let i = 0; i < ribs; i++) {
    const a = (i / ribs) * Math.PI * 2 - Math.PI / 2;
    const valleyA = a + Math.PI / ribs;

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(valleyA) * r * 0.78, Math.sin(valleyA) * r * 0.78);
    ctx.lineWidth = Math.max(1.2, r * 0.038);
    ctx.strokeStyle = 'rgba(150, 82, 0, 0.35)';
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.2);
    ctx.lineTo(Math.cos(a) * r * 0.96, Math.sin(a) * r * 0.96);
    ctx.lineWidth = Math.max(1.5, r * 0.052);
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255, 252, 200, 0.55)';
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.arc(0, 0, r * 0.12, 0, Math.PI * 2);
  ctx.fillStyle = '#996008';
  ctx.fill();

  drawGlossHighlight(ctx, r * 0.92, 0.45);
}

// 6: Guava (Jambu Batu) - exact 1:1 radius
function drawGuava(ctx: CanvasRenderingContext2D, r: number, def: (typeof FRUIT_TIERS)[0]) {
  ctx.beginPath();
  for (let i = 0; i <= 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const bump = 1 + 0.015 * Math.sin(a * 4) + 0.01 * Math.cos(a * 7);
    const px = Math.cos(a) * r * bump;
    const py = Math.sin(a) * r * bump;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = makeSphereGradient(ctx, r, def.baseColor, def.midColor, def.darkColor);
  ctx.fill();

  // Delicate pastel pink cheek blush
  const blush = ctx.createRadialGradient(r * 0.28, r * 0.2, r * 0.05, r * 0.28, r * 0.2, r * 0.55);
  blush.addColorStop(0, 'rgba(255, 165, 190, 0.42)');
  blush.addColorStop(1, 'rgba(255, 165, 190, 0)');
  ctx.fillStyle = blush;
  ctx.fill();

  ctx.lineWidth = Math.max(1.4, r * 0.038);
  ctx.strokeStyle = '#316827';
  ctx.stroke();

  // Stem & tiny tropical leaf sitting outside top rim
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.88);
  ctx.lineTo(r * 0.06, -r * 1.05);
  ctx.lineWidth = Math.max(2, r * 0.06);
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#5D3C1E';
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(r * 0.24, -r * 0.96, r * 0.22, r * 0.095, -0.35, 0, Math.PI * 2);
  ctx.fillStyle = '#4AA33D';
  ctx.fill();

  // Dried calyx crown at bottom
  ctx.beginPath();
  ctx.arc(0, r * 0.88, r * 0.085, 0, Math.PI * 2);
  ctx.fillStyle = '#5B3F21';
  ctx.fill();

  drawGlossHighlight(ctx, r * 0.94, 0.42);
}

// 7: Mango (Mangga Harumanis) - exact 1:1 radius
function drawMango(ctx: CanvasRenderingContext2D, r: number, def: (typeof FRUIT_TIERS)[0]) {
  ctx.beginPath();
  for (let i = 0; i <= 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const bulgeX = 0.995 + 0.02 * Math.sin(a - 0.8);
    const bulgeY = 0.995 + 0.018 * Math.cos(a);
    const px = Math.cos(a) * r * bulgeX;
    const py = Math.sin(a) * r * bulgeY;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();

  const mangoGrad = ctx.createRadialGradient(-r * 0.28, -r * 0.3, r * 0.1, r * 0.1, r * 0.1, r * 1.06);
  mangoGrad.addColorStop(0, def.baseColor);
  mangoGrad.addColorStop(0.58, def.midColor);
  mangoGrad.addColorStop(1, def.darkColor);
  ctx.fillStyle = mangoGrad;
  ctx.fill();

  // Sunset coral-rose shoulder blush
  const blush = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.05, -r * 0.25, -r * 0.25, r * 0.72);
  blush.addColorStop(0, 'rgba(255, 65, 65, 0.42)');
  blush.addColorStop(1, 'rgba(255, 65, 65, 0)');
  ctx.fillStyle = blush;
  ctx.fill();

  ctx.lineWidth = Math.max(1.4, r * 0.035);
  ctx.strokeStyle = '#8F2D00';
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 245, 190, 0.35)';
  const dots = [
    [0.32, -0.22],
    [0.45, 0.12],
    [0.18, 0.44],
    [-0.35, 0.36],
  ];
  for (const [dx, dy] of dots) {
    ctx.beginPath();
    ctx.arc(dx * r, dy * r, r * 0.025, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stem & sleek leaf
  ctx.beginPath();
  ctx.arc(0, -r * 0.88, r * 0.075, 0, Math.PI * 2);
  ctx.fillStyle = '#5E3818';
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(r * 0.25, -r * 0.94, r * 0.25, r * 0.088, -0.28, 0, Math.PI * 2);
  ctx.fillStyle = '#4B9E38';
  ctx.fill();

  drawGlossHighlight(ctx, r * 0.92, 0.48);
}

// 8: Papaya (Betik) - exact 1:1 radius
function drawPapaya(ctx: CanvasRenderingContext2D, r: number, def: (typeof FRUIT_TIERS)[0]) {
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = makeSphereGradient(ctx, r, def.baseColor, def.midColor, def.darkColor);
  ctx.fill();

  const crownTint = ctx.createRadialGradient(0, -r * 0.82, r * 0.05, 0, -r * 0.65, r * 0.62);
  crownTint.addColorStop(0, 'rgba(130, 195, 58, 0.52)');
  crownTint.addColorStop(1, 'rgba(130, 195, 58, 0)');
  ctx.fillStyle = crownTint;
  ctx.fill();

  ctx.lineWidth = Math.max(1.4, r * 0.032);
  ctx.strokeStyle = '#732100';
  ctx.stroke();

  // Longitudinal papaya ribs
  ctx.strokeStyle = 'rgba(130, 42, 0, 0.22)';
  ctx.lineWidth = Math.max(1.2, r * 0.025);
  const ribOffsets = [-0.52, -0.22, 0.22, 0.52];
  for (const offset of ribOffsets) {
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.9);
    ctx.quadraticCurveTo(offset * r * 1.45, 0, 0, r * 0.9);
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.ellipse(0, -r * 0.88, r * 0.14, r * 0.075, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#533516';
  ctx.fill();

  drawGlossHighlight(ctx, r * 0.96, 0.42);
}

// 9: King Durian (Musang King) - core shell matches exact 1:1 hitbox radius; thorns extend slightly outside
function drawDurian(ctx: CanvasRenderingContext2D, r: number, def: (typeof FRUIT_TIERS)[0]) {
  const coreR = r;

  // Perimeter pyramidal thorns drawn slightly outside coreR so shells touch skin-to-skin
  const thornCount = 26;
  for (let i = 0; i < thornCount; i++) {
    const a = (i / thornCount) * Math.PI * 2;
    const spread = ((Math.PI * 2) / thornCount) * 0.55;
    const x0 = Math.cos(a - spread) * coreR * 0.95;
    const y0 = Math.sin(a - spread) * coreR * 0.95;
    const x1 = Math.cos(a + spread) * coreR * 0.95;
    const y1 = Math.sin(a + spread) * coreR * 0.95;
    const tipR = coreR * (i % 2 === 0 ? 1.1 : 1.07);
    const tx = Math.cos(a) * tipR;
    const ty = Math.sin(a) * tipR;

    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(tx, ty);
    ctx.lineTo(x1, y1);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? '#A9B62A' : '#7C8A1D';
    ctx.fill();
    ctx.lineWidth = Math.max(1, r * 0.018);
    ctx.strokeStyle = '#3C4509';
    ctx.stroke();
  }

  // Main golden-green shell at exact 1:1 hitbox radius
  ctx.beginPath();
  ctx.arc(0, 0, coreR, 0, Math.PI * 2);
  ctx.fillStyle = makeSphereGradient(ctx, coreR, def.baseColor, def.midColor, def.darkColor);
  ctx.fill();
  ctx.lineWidth = Math.max(1.4, r * 0.028);
  ctx.strokeStyle = '#3C4509';
  ctx.stroke();

  // Inner diamond thorn facets
  const rings = [
    { dist: 0.34, count: 6, size: 0.14 },
    { dist: 0.66, count: 10, size: 0.12 },
  ];
  for (const ring of rings) {
    for (let i = 0; i < ring.count; i++) {
      const a = (i / ring.count) * Math.PI * 2 + ring.dist;
      const cx = Math.cos(a) * coreR * ring.dist;
      const cy = Math.sin(a) * coreR * ring.dist;
      const s = coreR * ring.size;

      ctx.beginPath();
      ctx.moveTo(cx, cy - s);
      ctx.lineTo(cx + s * 0.85, cy + s * 0.55);
      ctx.lineTo(cx - s * 0.85, cy + s * 0.55);
      ctx.closePath();
      ctx.fillStyle = 'rgba(245, 248, 160, 0.36)';
      ctx.fill();
      ctx.lineWidth = Math.max(0.8, r * 0.015);
      ctx.strokeStyle = 'rgba(58, 68, 8, 0.45)';
      ctx.stroke();
    }
  }

  // Sturdy Musang King woody stem
  ctx.beginPath();
  ctx.roundRect(-r * 0.08, -r * 1.08, r * 0.16, r * 0.2, r * 0.05);
  ctx.fillStyle = '#6A4721';
  ctx.fill();
  ctx.lineWidth = Math.max(1, r * 0.018);
  ctx.strokeStyle = '#3E2810';
  ctx.stroke();

  drawGlossHighlight(ctx, coreR, 0.32);
}
