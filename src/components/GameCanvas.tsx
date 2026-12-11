import { useEffect, useRef } from 'react';
import { FRUIT_TIERS } from '../game/fruits';
import { drawFruit } from '../game/fruitRenderer';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  DANGER_LIMIT_SECONDS,
  DANGER_LINE_Y,
  FruitPhysicsWorld,
  MergeEvent,
  SPAWN_Y,
  WALL_THICKNESS,
} from '../game/physics';
import { soundEngine } from '../game/sound';

interface GameCanvasProps {
  gameKey: number;
  currentTier: number;
  isGameOver: boolean;
  hasDroppedOnce: boolean;
  onDropFruit: (x: number) => void;
  onMerge: (event: MergeEvent) => void;
  onGameOver: () => void;
}

const DROP_COOLDOWN_MS = 420;

export function GameCanvas({
  gameKey,
  currentTier,
  isGameOver,
  hasDroppedOnce,
  onDropFruit,
  onMerge,
  onGameOver,
}: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const worldRef = useRef<FruitPhysicsWorld>(new FruitPhysicsWorld());

  const aimXRef = useRef<number>(ARENA_WIDTH / 2);
  const lastDropTimeRef = useRef<number>(0);
  const isPointerDownRef = useRef<boolean>(false);
  const activeTouchIdRef = useRef<number | null>(null);
  const keysPressedRef = useRef<{ left: boolean; right: boolean }>({ left: false, right: false });

  // Latest props synced into refs for RAF loop
  const currentTierRef = useRef(currentTier);
  const isGameOverRef = useRef(isGameOver);
  const hasDroppedOnceRef = useRef(hasDroppedOnce);
  const callbacksRef = useRef({ onDropFruit, onMerge, onGameOver });

  useEffect(() => {
    currentTierRef.current = currentTier;
  }, [currentTier]);

  useEffect(() => {
    isGameOverRef.current = isGameOver;
  }, [isGameOver]);

  useEffect(() => {
    hasDroppedOnceRef.current = hasDroppedOnce;
  }, [hasDroppedOnce]);

  useEffect(() => {
    callbacksRef.current = { onDropFruit, onMerge, onGameOver };
  }, [onDropFruit, onMerge, onGameOver]);

  // Reset physics world when starting a new game
  useEffect(() => {
    worldRef.current.reset();
    aimXRef.current = ARENA_WIDTH / 2;
    lastDropTimeRef.current = 0;
  }, [gameKey]);

  const clampAimX = (rawX: number, tier: number) => {
    const r = FRUIT_TIERS[tier]?.radius ?? 20;
    const minX = WALL_THICKNESS + r + 2;
    const maxX = ARENA_WIDTH - WALL_THICKNESS - r - 2;
    return Math.max(minX, Math.min(maxX, rawX));
  };

  const attemptDrop = () => {
    if (isGameOverRef.current) return;
    const now = performance.now();
    if (now - lastDropTimeRef.current < DROP_COOLDOWN_MS) return;

    soundEngine.unlock();
    const tier = currentTierRef.current;
    const x = clampAimX(aimXRef.current, tier);
    aimXRef.current = x;
    lastDropTimeRef.current = now;

    worldRef.current.spawnFruit(tier, x, SPAWN_Y, false);
    soundEngine.playDrop();
    callbacksRef.current.onDropFruit(x);
  };

  // Keyboard navigation for accessibility & fast play
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isGameOverRef.current) return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        keysPressedRef.current.left = true;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        keysPressedRef.current.right = true;
      } else if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowDown') {
        const activeTag = document.activeElement?.tagName;
        if (activeTag === 'BUTTON' && e.key !== 'ArrowDown') return;
        e.preventDefault();
        attemptDrop();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        keysPressedRef.current.left = false;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        keysPressedRef.current.right = false;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Main animation & physics loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(ARENA_WIDTH * dpr);
    canvas.height = Math.round(ARENA_HEIGHT * dpr);

    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const nowSec = now / 1000;

      // Keyboard aim velocity
      if (!isGameOverRef.current) {
        const moveSpeed = 300;
        if (keysPressedRef.current.left) {
          aimXRef.current = clampAimX(aimXRef.current - moveSpeed * dt, currentTierRef.current);
        }
        if (keysPressedRef.current.right) {
          aimXRef.current = clampAimX(aimXRef.current + moveSpeed * dt, currentTierRef.current);
        }
      }

      // Step physics
      worldRef.current.step(dt, nowSec, {
        onMerge: (ev) => {
          if (ev.isDoubleDurianBonus || ev.isDurianCreation) {
            soundEngine.playDurianFanfare(ev.isDoubleDurianBonus);
          } else {
            soundEngine.playMerge(ev.newTier, ev.comboCount);
          }
          callbacksRef.current.onMerge(ev);
        },
        onThud: (intensity) => {
          soundEngine.playThud(intensity);
        },
        onGameOver: () => {
          soundEngine.playGameOver();
          callbacksRef.current.onGameOver();
        },
      });

      // Render frame
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderArena(
        ctx,
        worldRef.current,
        clampAimX(aimXRef.current, currentTierRef.current),
        currentTierRef.current,
        now - lastDropTimeRef.current >= DROP_COOLDOWN_MS,
        isGameOverRef.current,
        hasDroppedOnceRef.current,
        nowSec
      );

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [gameKey]);

  const clientXToArenaX = (clientX: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return ARENA_WIDTH / 2;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0) return ARENA_WIDTH / 2;
    return ((clientX - rect.left) / rect.width) * ARENA_WIDTH;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isGameOverRef.current) return;
    soundEngine.unlock();
    const x = clampAimX(clientXToArenaX(e.clientX), currentTierRef.current);
    aimXRef.current = x;
    isPointerDownRef.current = true;
    activeTouchIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);

    // Desktop mouse drops cleanly on click; touch aims while dragging and drops on lift
    if (e.pointerType === 'mouse') {
      attemptDrop();
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isGameOverRef.current) return;
    if (e.pointerType === 'touch' && !isPointerDownRef.current) return;
    aimXRef.current = clampAimX(clientXToArenaX(e.clientX), currentTierRef.current);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerId !== activeTouchIdRef.current) return;
    if (e.pointerType !== 'mouse' && isPointerDownRef.current) {
      aimXRef.current = clampAimX(clientXToArenaX(e.clientX), currentTierRef.current);
      attemptDrop();
    }
    isPointerDownRef.current = false;
    activeTouchIdRef.current = null;
  };

  const handlePointerCancel = () => {
    isPointerDownRef.current = false;
    activeTouchIdRef.current = null;
  };

  return (
    <div className="relative mx-auto w-full max-w-[min(420px,calc((100dvh-215px)*0.75))] min-w-[270px] select-none">
      <div className="rounded-[24px] p-2 bg-gradient-to-b from-[#6C4426] to-[#4A2D18] shadow-[0_20px_50px_rgba(0,0,0,0.45)] ring-1 ring-amber-200/15">
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          className="block w-full aspect-[420/560] rounded-[16px] cursor-crosshair touch-none"
          aria-label="Buah Merge fruit drop arena. Move pointer or arrow keys to aim, click or press Space to drop."
        />
      </div>
    </div>
  );
}

function renderArena(
  ctx: CanvasRenderingContext2D,
  world: FruitPhysicsWorld,
  aimX: number,
  currentTier: number,
  canDrop: boolean,
  isGameOver: boolean,
  hasDroppedOnce: boolean,
  nowSec: number
) {
  // 1. Warm cream-bamboo jar background
  const bgGrad = ctx.createLinearGradient(0, 0, 0, ARENA_HEIGHT);
  bgGrad.addColorStop(0, '#FDF8EC');
  bgGrad.addColorStop(0.55, '#F8EED8');
  bgGrad.addColorStop(1, '#EFE0BE');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

  // Subtle vertical bamboo slats
  ctx.strokeStyle = 'rgba(130, 86, 40, 0.055)';
  ctx.lineWidth = 1;
  for (let x = 42; x < ARENA_WIDTH; x += 42) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, ARENA_HEIGHT);
    ctx.stroke();
  }

  // Subtle top sky-header band above Danger Line
  ctx.fillStyle = 'rgba(217, 175, 110, 0.11)';
  ctx.fillRect(WALL_THICKNESS, 0, ARENA_WIDTH - WALL_THICKNESS * 2, DANGER_LINE_Y);

  // 2. Danger Line (dashed) + fair 2.5s warning indicator
  const inWarning = world.dangerTimer > 0.12;
  const dangerRatio = Math.min(1, world.dangerTimer / DANGER_LIMIT_SECONDS);
  const pulse = inWarning ? 0.5 + 0.5 * Math.sin(nowSec * 14) : 0;

  ctx.save();
  ctx.setLineDash([8, 6]);
  ctx.lineWidth = inWarning ? 2.6 : 1.75;
  ctx.strokeStyle = inWarning
    ? `rgba(220, 38, 38, ${0.65 + pulse * 0.35})`
    : 'rgba(146, 84, 24, 0.32)';
  ctx.beginPath();
  ctx.moveTo(WALL_THICKNESS + 4, DANGER_LINE_Y);
  ctx.lineTo(ARENA_WIDTH - WALL_THICKNESS - 4, DANGER_LINE_Y);
  ctx.stroke();
  ctx.restore();

  if (inWarning && !isGameOver) {
    const remaining = Math.max(0, DANGER_LIMIT_SECONDS - world.dangerTimer);
    ctx.save();
    ctx.fillStyle = `rgba(220, 38, 38, ${0.82 + pulse * 0.18})`;
    const pillW = 136;
    const pillH = 22;
    const pillX = ARENA_WIDTH - WALL_THICKNESS - pillW - 8;
    const pillY = DANGER_LINE_Y - pillH - 6;
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, pillH, 6);
    ctx.fill();

    // Progress bar inside warning label
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.beginPath();
    ctx.roundRect(pillX + 2, pillY + pillH - 4, (pillW - 4) * dangerRatio, 2.5, 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 11px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`DANGER · ${remaining.toFixed(1)}s`, pillX + pillW / 2, pillY + pillH / 2 - 1);
    ctx.restore();
  }

  // 3. Aim guide line & held fruit preview
  if (!isGameOver && canDrop) {
    const heldDef = FRUIT_TIERS[currentTier];
    const landingY = computeLandingY(aimX, heldDef.radius, world.bodies);

    // Subtle vertical drop guide
    const lineGrad = ctx.createLinearGradient(aimX, SPAWN_Y + heldDef.radius, aimX, landingY);
    lineGrad.addColorStop(0, 'rgba(92, 58, 33, 0.38)');
    lineGrad.addColorStop(1, 'rgba(92, 58, 33, 0.08)');
    ctx.save();
    ctx.setLineDash([4, 5]);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = lineGrad;
    ctx.beginPath();
    ctx.moveTo(aimX, SPAWN_Y + heldDef.radius + 4);
    ctx.lineTo(aimX, landingY);
    ctx.stroke();
    ctx.restore();

    // Faint landing ring indicator
    ctx.save();
    ctx.beginPath();
    ctx.arc(aimX, landingY, heldDef.radius, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(92, 58, 33, 0.14)';
    ctx.lineWidth = 1.25;
    ctx.stroke();
    ctx.restore();

    // Held fruit hovering smoothly
    const bobOffset = Math.sin(nowSec * 3.5) * 1.5;
    drawFruit(ctx, currentTier, aimX, SPAWN_Y + bobOffset, heldDef.radius, 0);
  }

  // 4. First-time quiet aim hint inside jar
  if (!hasDroppedOnce && !isGameOver) {
    ctx.save();
    ctx.fillStyle = 'rgba(92, 58, 33, 0.56)';
    ctx.font = '600 13px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Move to aim · Click or Space to drop', ARENA_WIDTH / 2, ARENA_HEIGHT * 0.52);
    ctx.restore();
  }

  // 5. Soft contact drop shadows beneath fruits
  for (const b of world.bodies) {
    const scale = Math.min(1, b.popScale);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(
      b.x + 2,
      b.y + b.radius * 0.14,
      b.radius * 0.94 * scale,
      b.radius * 0.94 * scale,
      0,
      0,
      Math.PI * 2
    );
    ctx.fillStyle = 'rgba(72, 42, 14, 0.12)';
    ctx.fill();
    ctx.restore();
  }

  // 6. All active fruit bodies
  for (const b of world.bodies) {
    drawFruit(ctx, b.tier, b.x, b.y, b.radius, b.angle, {
      inDanger: b.inDanger,
      dangerPulse: nowSec * 3.2,
      popScale: b.popScale,
      squashOffset: b.squashOffset,
      squashAngle: b.squashAngle,
    });
  }

  // 7. Juice / sparkle particles & merge rings
  for (const p of world.particles) {
    const t = p.life / p.maxLife;
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.alpha);

    if (p.kind === 'ring') {
      const r = p.size + ((p.ringMaxRadius ?? p.size * 2) - p.size) * (1 - Math.pow(1 - t, 3));
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.lineWidth = Math.max(1.5, (1 - t) * 5);
      ctx.strokeStyle = p.color;
      ctx.stroke();
    } else if (p.kind === 'sparkle') {
      ctx.translate(p.x, p.y);
      ctx.rotate(t * Math.PI * 2);
      const s = p.size * (1 - t * 0.4);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(0, -s * 1.4);
      ctx.lineTo(s * 0.45, -s * 0.45);
      ctx.lineTo(s * 1.4, 0);
      ctx.lineTo(s * 0.45, s * 0.45);
      ctx.lineTo(0, s * 1.4);
      ctx.lineTo(-s * 0.45, s * 0.45);
      ctx.lineTo(-s * 1.4, 0);
      ctx.lineTo(-s * 0.45, -s * 0.45);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (1 - t * 0.45), 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
    }
    ctx.restore();
  }

  // 8. Floating score & combo text popups
  for (const ft of world.floatingTexts) {
    const t = ft.life / ft.maxLife;
    const alpha = t < 0.2 ? t / 0.2 : 1 - Math.pow((t - 0.2) / 0.8, 2);
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.translate(ft.x, ft.y);
    ctx.scale(ft.scale, ft.scale);
    ctx.textAlign = 'center';

    if (ft.subText) {
      ctx.font = '800 12px "Bricolage Grotesque", system-ui, sans-serif';
      ctx.strokeStyle = 'rgba(22, 44, 34, 0.85)';
      ctx.lineWidth = 3.5;
      ctx.strokeText(ft.subText, 0, -16);
      ctx.fillStyle = '#FFE44D';
      ctx.fillText(ft.subText, 0, -16);
    }

    ctx.font = '800 17px "Bricolage Grotesque", system-ui, sans-serif';
    ctx.strokeStyle = 'rgba(22, 44, 34, 0.88)';
    ctx.lineWidth = 4;
    ctx.strokeText(ft.text, 0, 2);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, 0, 2);
    ctx.restore();
  }

  // 9. Celebratory golden glow flash (Durian / Double Durian)
  if (world.celebrationFlash > 0) {
    ctx.save();
    ctx.fillStyle = `rgba(255, 224, 92, ${world.celebrationFlash * 0.22})`;
    ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
    ctx.restore();
  }

  // 10. Sleek glass-lined teak jar rim (backed by 60px Matter.js wall colliders)
  const leftRimGrad = ctx.createLinearGradient(0, 0, WALL_THICKNESS, 0);
  leftRimGrad.addColorStop(0, '#5A381F');
  leftRimGrad.addColorStop(0.7, '#7D5130');
  leftRimGrad.addColorStop(1, 'rgba(255, 250, 240, 0.72)');
  ctx.fillStyle = leftRimGrad;
  ctx.fillRect(0, 0, WALL_THICKNESS, ARENA_HEIGHT);

  const rightRimGrad = ctx.createLinearGradient(ARENA_WIDTH - WALL_THICKNESS, 0, ARENA_WIDTH, 0);
  rightRimGrad.addColorStop(0, 'rgba(255, 250, 240, 0.72)');
  rightRimGrad.addColorStop(0.3, '#7D5130');
  rightRimGrad.addColorStop(1, '#5A381F');
  ctx.fillStyle = rightRimGrad;
  ctx.fillRect(ARENA_WIDTH - WALL_THICKNESS, 0, WALL_THICKNESS, ARENA_HEIGHT);

  const floorGrad = ctx.createLinearGradient(0, ARENA_HEIGHT - WALL_THICKNESS, 0, ARENA_HEIGHT);
  floorGrad.addColorStop(0, 'rgba(255, 250, 240, 0.65)');
  floorGrad.addColorStop(0.28, '#7D5130');
  floorGrad.addColorStop(1, '#4C2E18');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, ARENA_HEIGHT - WALL_THICKNESS, ARENA_WIDTH, WALL_THICKNESS);

  // Crisp inner glass edge highlight
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(WALL_THICKNESS, 0);
  ctx.lineTo(WALL_THICKNESS, ARENA_HEIGHT - WALL_THICKNESS);
  ctx.lineTo(ARENA_WIDTH - WALL_THICKNESS, ARENA_HEIGHT - WALL_THICKNESS);
  ctx.lineTo(ARENA_WIDTH - WALL_THICKNESS, 0);
  ctx.stroke();
}

function computeLandingY(x: number, radius: number, bodies: FruitPhysicsWorld['bodies']): number {
  let lowestY = ARENA_HEIGHT - WALL_THICKNESS - radius;
  for (const b of bodies) {
    const dx = Math.abs(b.x - x);
    const sumR = b.radius + radius;
    if (dx < sumR) {
      const dy = Math.sqrt(sumR * sumR - dx * dx);
      const contactY = b.y - dy;
      if (contactY < lowestY && contactY > SPAWN_Y) {
        lowestY = contactY;
      }
    }
  }
  return lowestY;
}
