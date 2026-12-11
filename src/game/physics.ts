import Matter from 'matter-js';
import { DURIAN_DOUBLE_MERGE_BONUS, FRUIT_TIERS } from './fruits';

export const ARENA_WIDTH = 420;
export const ARENA_HEIGHT = 560;
export const WALL_THICKNESS = 12; // Visible glass/wood rim thickness
export const COLLIDER_WALL_THICKNESS = 60; // Thick Matter.js static colliders to prevent tunneling
export const DANGER_LINE_Y = 98;
export const SPAWN_Y = 44;
export const DANGER_LIMIT_SECONDS = 5.0;

const FIXED_TIMESTEP_MS = 1000 / 60;
const COMBO_WINDOW = 1.15;

export interface FruitRenderState {
  id: number;
  tier: number;
  x: number;
  y: number;
  radius: number;
  angle: number;
  popScale: number;
  squashOffset: number; // Positive = wider & shorter, negative = narrower & taller
  squashAngle: number;  // Angle of impact axis for directional squash
  inDanger: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  kind: 'juice' | 'sparkle' | 'ring';
  ringMaxRadius?: number;
}

export interface FloatingText {
  id: number;
  x: number;
  y: number;
  vy: number;
  text: string;
  subText?: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface MergeEvent {
  x: number;
  y: number;
  newTier: number;
  pointsAwarded: number;
  comboCount: number;
  isDurianCreation: boolean;
  isDoubleDurianBonus: boolean;
}

export interface PhysicsCallbacks {
  onMerge: (event: MergeEvent) => void;
  onThud: (intensity: number) => void;
  onGameOver: () => void;
}

interface FruitBodyMeta {
  body: Matter.Body;
  tier: number;
  radius: number;
  age: number;
  hasCollided: boolean;
  popScale: number;
  squashOffset: number;
  squashVelocity: number;
  squashAngle: number;
  merged: boolean;
  inDanger: boolean;
}

export class FruitPhysicsWorld {
  private engine: Matter.Engine;
  private fruitMap = new Map<number, FruitBodyMeta>();
  private accumulatorMs = 0;

  bodies: FruitRenderState[] = [];
  particles: Particle[] = [];
  floatingTexts: FloatingText[] = [];
  nextTextId = 1;

  dangerTimer = 0;
  isGameOver = false;
  comboCount = 0;
  comboWindowTimer = 0;
  celebrationFlash = 0;

  private lastThudTime = 0;
  private pendingMerges: Array<{ a: FruitBodyMeta; b: FruitBodyMeta }> = [];
  private activeCallbacks: PhysicsCallbacks | null = null;
  private activeNowSec = 0;

  constructor() {
    this.engine = this.createEngine();
    this.buildWalls();
    this.attachCollisionListeners();
  }

  private createEngine(): Matter.Engine {
    const engine = Matter.Engine.create({
      positionIterations: 10,
      velocityIterations: 8,
      constraintIterations: 4,
    });
    engine.gravity.x = 0;
    engine.gravity.y = 1.65;
    engine.gravity.scale = 0.001;
    return engine;
  }

  private buildWalls() {
    const wallOpts: Matter.IChamferableBodyDefinition = {
      isStatic: true,
      friction: 0.02,
      frictionStatic: 0.05,
      restitution: 0.35,
      label: 'wall',
    };

    const halfCol = COLLIDER_WALL_THICKNESS / 2;
    const wallHeight = ARENA_HEIGHT + 240;

    // Left 60px thick collider aligned cleanly to inner x = WALL_THICKNESS
    const leftWall = Matter.Bodies.rectangle(
      WALL_THICKNESS - halfCol,
      ARENA_HEIGHT / 2 - 80,
      COLLIDER_WALL_THICKNESS,
      wallHeight,
      wallOpts
    );

    // Right 60px thick collider aligned cleanly to inner x = ARENA_WIDTH - WALL_THICKNESS
    const rightWall = Matter.Bodies.rectangle(
      ARENA_WIDTH - WALL_THICKNESS + halfCol,
      ARENA_HEIGHT / 2 - 80,
      COLLIDER_WALL_THICKNESS,
      wallHeight,
      wallOpts
    );

    // Bottom 60px thick floor collider aligned cleanly to inner y = ARENA_HEIGHT - WALL_THICKNESS
    const floor = Matter.Bodies.rectangle(
      ARENA_WIDTH / 2,
      ARENA_HEIGHT - WALL_THICKNESS + halfCol,
      ARENA_WIDTH + COLLIDER_WALL_THICKNESS * 2,
      COLLIDER_WALL_THICKNESS,
      wallOpts
    );

    Matter.Composite.add(this.engine.world, [leftWall, rightWall, floor]);
  }

  private attachCollisionListeners() {
    const handlePairs = (pairs: Matter.Pair[]) => {
      for (const pair of pairs) {
        const metaA = this.fruitMap.get(pair.bodyA.id);
        const metaB = this.fruitMap.get(pair.bodyB.id);

        if (metaA && metaB) {
          if (metaA.merged || metaB.merged) continue;

          if (metaA.tier === metaB.tier) {
            metaA.merged = true;
            metaB.merged = true;
            this.pendingMerges.push({ a: metaA, b: metaB });
            continue;
          }

          metaA.hasCollided = true;
          metaB.hasCollided = true;

          const relVx = metaB.body.velocity.x - metaA.body.velocity.x;
          const relVy = metaB.body.velocity.y - metaA.body.velocity.y;
          const impactSpeed = Math.hypot(relVx, relVy);

          if (impactSpeed > 1.8) {
            const impactAngle = Math.atan2(
              metaB.body.position.y - metaA.body.position.y,
              metaB.body.position.x - metaA.body.position.x
            );
            this.triggerSquash(metaA, impactSpeed, impactAngle);
            this.triggerSquash(metaB, impactSpeed, impactAngle);
            this.maybeEmitThud(impactSpeed);
          }
        } else if (metaA || metaB) {
          const fruitMeta = metaA ?? metaB!;
          fruitMeta.hasCollided = true;

          const speed = Math.hypot(fruitMeta.body.velocity.x, fruitMeta.body.velocity.y);
          if (speed > 2.2) {
            const wall = metaA ? pair.bodyB : pair.bodyA;
            const isFloor = wall.position.y > ARENA_HEIGHT - WALL_THICKNESS;
            const impactAngle = isFloor ? Math.PI / 2 : 0;
            this.triggerSquash(fruitMeta, speed, impactAngle);
            this.maybeEmitThud(speed);
          }
        }
      }
    };

    Matter.Events.on(this.engine, 'collisionStart', (event) => {
      handlePairs(event.pairs);
    });

    Matter.Events.on(this.engine, 'collisionActive', (event) => {
      // Catch identical fruits that settle into contact without triggering collisionStart
      for (const pair of event.pairs) {
        const metaA = this.fruitMap.get(pair.bodyA.id);
        const metaB = this.fruitMap.get(pair.bodyB.id);
        if (metaA && metaB && !metaA.merged && !metaB.merged && metaA.tier === metaB.tier) {
          metaA.merged = true;
          metaB.merged = true;
          this.pendingMerges.push({ a: metaA, b: metaB });
        }
      }
    });
  }

  private triggerSquash(meta: FruitBodyMeta, impactSpeed: number, worldImpactAngle: number) {
    // Only trigger noticeable squash if not already squashing strongly
    const strength = Math.min(0.18, Math.max(0.03, (impactSpeed - 1.8) * 0.015));
    if (strength > Math.abs(meta.squashOffset) * 0.65) {
      meta.squashOffset = Math.max(meta.squashOffset, strength);
      meta.squashVelocity = strength * 4.5;
      meta.squashAngle = worldImpactAngle - meta.body.angle;
    }
  }

  private maybeEmitThud(impactSpeed: number) {
    if (!this.activeCallbacks) return;
    if (impactSpeed < 2.2) return;
    if (this.activeNowSec - this.lastThudTime < 0.065) return;
    this.lastThudTime = this.activeNowSec;
    const intensity = Math.min(1, (impactSpeed - 2.2) / 11);
    this.activeCallbacks.onThud(intensity);
  }

  reset() {
    Matter.World.clear(this.engine.world, false);
    Matter.Engine.clear(this.engine);
    this.engine = this.createEngine();
    this.buildWalls();
    this.attachCollisionListeners();

    this.fruitMap.clear();
    this.bodies = [];
    this.particles = [];
    this.floatingTexts = [];
    this.pendingMerges = [];
    this.accumulatorMs = 0;
    this.nextTextId = 1;
    this.dangerTimer = 0;
    this.isGameOver = false;
    this.comboCount = 0;
    this.comboWindowTimer = 0;
    this.celebrationFlash = 0;
    this.lastThudTime = 0;
  }

  spawnFruit(tier: number, x: number, y: number, isMergedSpawn = false): FruitRenderState {
    const def = FRUIT_TIERS[tier];
    const minX = WALL_THICKNESS + def.radius + 0.5;
    const maxX = ARENA_WIDTH - WALL_THICKNESS - def.radius - 0.5;
    const clampedX = Math.max(minX, Math.min(maxX, x));
    const maxY = ARENA_HEIGHT - WALL_THICKNESS - def.radius - 0.5;
    const clampedY = Math.min(maxY, y);

    const body = Matter.Bodies.circle(clampedX, clampedY, def.radius, {
      friction: 0.02,
      frictionStatic: 0.05,
      frictionAir: 0.015,
      restitution: 0.35,
      density: 0.001 + tier * 0.0004,
      slop: 0.02,
      label: `fruit_${tier}`,
    });

    if (isMergedSpawn) {
      Matter.Body.setAngle(body, (Math.random() - 0.5) * 0.45);
      Matter.Body.setAngularVelocity(body, (Math.random() - 0.5) * 0.04);
    } else {
      Matter.Body.setAngle(body, (Math.random() - 0.5) * 0.18);
      Matter.Body.setVelocity(body, { x: 0, y: 1.4 });
    }

    const meta: FruitBodyMeta = {
      body,
      tier,
      radius: def.radius,
      age: 0,
      hasCollided: isMergedSpawn,
      popScale: isMergedSpawn ? 0.52 : 0.94,
      squashOffset: isMergedSpawn ? 0.22 : 0.05,
      squashVelocity: isMergedSpawn ? 2.8 : 0,
      squashAngle: Math.PI / 2 - body.angle,
      merged: false,
      inDanger: false,
    };

    this.fruitMap.set(body.id, meta);
    Matter.Composite.add(this.engine.world, body);
    this.syncRenderBodies();

    return this.bodies[this.bodies.length - 1];
  }

  spawnBurst(
    x: number,
    y: number,
    colors: string[],
    baseRadius: number,
    isGrand = false
  ) {
    const count = isGrand ? 60 : Math.min(28, 12 + Math.floor(baseRadius * 0.22));
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const speed = (isGrand ? 175 : 100) + Math.random() * (isGrand ? 340 : 195);
      const isSparkle = i % 3 === 0 || isGrand;
      this.particles.push({
        x: x + Math.cos(angle) * (baseRadius * 0.25),
        y: y + Math.sin(angle) * (baseRadius * 0.25),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (isGrand ? 95 : 42),
        size: isSparkle ? 3.5 + Math.random() * 4.5 : 3 + Math.random() * 4,
        color: colors[i % colors.length],
        alpha: 1,
        life: 0,
        maxLife: (isGrand ? 0.85 : 0.45) + Math.random() * 0.3,
        kind: isSparkle ? 'sparkle' : 'juice',
      });
    }

    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      size: baseRadius * 0.72,
      color: colors[0],
      alpha: 0.75,
      life: 0,
      maxLife: isGrand ? 0.75 : 0.38,
      kind: 'ring',
      ringMaxRadius: baseRadius * (isGrand ? 2.8 : 1.75),
    });
  }

  addFloatingText(x: number, y: number, text: string, color: string, subText?: string, scale = 1) {
    const clampedX = Math.max(60, Math.min(ARENA_WIDTH - 60, x));
    const clampedY = Math.max(60, y);
    this.floatingTexts.push({
      id: this.nextTextId++,
      x: clampedX,
      y: clampedY,
      vy: -48,
      text,
      subText,
      color,
      life: 0,
      maxLife: subText ? 1.35 : 0.95,
      scale,
    });
  }

  step(dt: number, nowSec: number, callbacks: PhysicsCallbacks) {
    if (this.isGameOver) return;

    this.activeCallbacks = callbacks;
    this.activeNowSec = nowSec;

    const clampedDt = Math.min(dt, 0.05);
    this.accumulatorMs += clampedDt * 1000;

    if (this.comboWindowTimer > 0) {
      this.comboWindowTimer -= clampedDt;
      if (this.comboWindowTimer <= 0) {
        this.comboCount = 0;
      }
    }

    if (this.celebrationFlash > 0) {
      this.celebrationFlash = Math.max(0, this.celebrationFlash - clampedDt * 1.4);
    }

    // Fixed 60Hz Matter.Engine.update steps for consistent, snappy gravity and settling
    let subSteps = 0;
    while (this.accumulatorMs >= FIXED_TIMESTEP_MS && subSteps < 3) {
      this.accumulatorMs -= FIXED_TIMESTEP_MS;
      subSteps++;

      // Gentle angular & micro-settle damping so fruits roll naturally then settle calmly
      for (const meta of this.fruitMap.values()) {
        const av = meta.body.angularVelocity;
        if (Math.abs(av) > 0.0001) {
          const decayed = av * 0.955;
          Matter.Body.setAngularVelocity(
            meta.body,
            Math.abs(decayed) < 0.0012 ? 0 : decayed
          );
        }

        if (meta.hasCollided) {
          const vx = meta.body.velocity.x;
          const vy = meta.body.velocity.y;
          const speed = Math.hypot(vx, vy);
          if (speed > 0 && speed < 0.09) {
            Matter.Body.setVelocity(meta.body, { x: vx * 0.9, y: vy * 0.9 });
          }
        }
      }

      Matter.Engine.update(this.engine, FIXED_TIMESTEP_MS);
      this.processPendingMerges(callbacks);
    }

    // Update visual spring animations (pop-in & squash-and-stretch)
    const springStiffness = 280;
    const springDamping = 16;

    for (const meta of this.fruitMap.values()) {
      meta.age += clampedDt;
      if (meta.popScale < 1) {
        meta.popScale = Math.min(1, meta.popScale + clampedDt * 5.8);
      }

      // Damped harmonic spring for squashOffset -> 0
      if (Math.abs(meta.squashOffset) > 0.0005 || Math.abs(meta.squashVelocity) > 0.0005) {
        const springForce = -springStiffness * meta.squashOffset - springDamping * meta.squashVelocity;
        meta.squashVelocity += springForce * clampedDt;
        meta.squashOffset += meta.squashVelocity * clampedDt;
      } else {
        meta.squashOffset = 0;
        meta.squashVelocity = 0;
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += clampedDt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      const t = p.life / p.maxLife;
      if (p.kind === 'ring') {
        p.alpha = (1 - t) * 0.7;
      } else {
        p.vy += 460 * clampedDt;
        p.vx *= 0.97;
        p.x += p.vx * clampedDt;
        p.y += p.vy * clampedDt;
        p.alpha = 1 - t * t;
      }
    }

    // Update floating texts
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life += clampedDt;
      if (ft.life >= ft.maxLife) {
        this.floatingTexts.splice(i, 1);
        continue;
      }
      ft.y += ft.vy * clampedDt;
      ft.vy *= 0.94;
    }

    // Fair Game Over check: settled fruit above Danger Line for > 5.0s
    let anyInDanger = false;
    for (const meta of this.fruitMap.values()) {
      const speed = Math.hypot(meta.body.velocity.x, meta.body.velocity.y);
      const isSettled = (meta.hasCollided && (speed < 2.2 || meta.age > 1.0)) || meta.age > 1.35;
      const crossesDanger = meta.body.position.y - meta.radius < DANGER_LINE_Y;
      if (isSettled && crossesDanger) {
        meta.inDanger = true;
        anyInDanger = true;
      } else {
        meta.inDanger = false;
      }
    }

    if (anyInDanger) {
      this.dangerTimer += clampedDt;
      if (this.dangerTimer >= DANGER_LIMIT_SECONDS) {
        this.isGameOver = true;
        callbacks.onGameOver();
      }
    } else {
      this.dangerTimer = Math.max(0, this.dangerTimer - clampedDt * 2.5);
    }

    this.syncRenderBodies();
  }

  private processPendingMerges(callbacks: PhysicsCallbacks) {
    if (this.pendingMerges.length === 0) return;

    const merges = this.pendingMerges.splice(0, this.pendingMerges.length);

    for (const { a, b } of merges) {
      if (!this.fruitMap.has(a.body.id) || !this.fruitMap.has(b.body.id)) continue;

      const mx = (a.body.position.x + b.body.position.x) * 0.5;
      const my = (a.body.position.y + b.body.position.y) * 0.5;
      const tier = a.tier;

      // Remove merged fruits from Matter world
      this.fruitMap.delete(a.body.id);
      this.fruitMap.delete(b.body.id);
      Matter.Composite.remove(this.engine.world, a.body);
      Matter.Composite.remove(this.engine.world, b.body);

      this.comboCount += 1;
      this.comboWindowTimer = COMBO_WINDOW;
      const comboBonusMultiplier = this.comboCount > 1 ? 1 + (this.comboCount - 1) * 0.25 : 1;

      if (tier === FRUIT_TIERS.length - 1) {
        // Double King Durian celebration bonus!
        const pointsAwarded = Math.round(DURIAN_DOUBLE_MERGE_BONUS * comboBonusMultiplier);
        this.celebrationFlash = 1;
        this.spawnBurst(mx, my, FRUIT_TIERS[9].particleColors, 96, true);
        this.addFloatingText(
          mx,
          my - 12,
          `+${pointsAwarded}`,
          '#FFE44D',
          'MUSANG KING BONUS!',
          1.35
        );

        this.applyMergeShockwave(mx, my, FRUIT_TIERS[9].radius * 1.8, 0.022);

        callbacks.onMerge({
          x: mx,
          y: my,
          newTier: 9,
          pointsAwarded,
          comboCount: this.comboCount,
          isDurianCreation: false,
          isDoubleDurianBonus: true,
        });
      } else {
        const nextTier = tier + 1;
        const nextDef = FRUIT_TIERS[nextTier];
        const isDurianCreation = nextTier === FRUIT_TIERS.length - 1;
        const pointsAwarded = Math.round(nextDef.points * comboBonusMultiplier);

        const spawned = this.spawnFruit(nextTier, mx, my, true);

        // Outward radial impulse to nearby fruits within 1.8 * newRadius (excluding newly spawned fruit)
        this.applyMergeShockwave(mx, my, nextDef.radius * 1.8, 0.013, spawned.id);

        this.spawnBurst(mx, my, nextDef.particleColors, nextDef.radius, isDurianCreation);

        if (isDurianCreation) {
          this.celebrationFlash = 0.7;
          this.addFloatingText(
            mx,
            my - 14,
            `+${pointsAwarded}`,
            '#F3F79E',
            'KING DURIAN!',
            1.25
          );
        } else {
          const comboLabel = this.comboCount >= 2 ? `COMBO x${this.comboCount}` : undefined;
          this.addFloatingText(
            mx,
            my - 8,
            `+${pointsAwarded}`,
            nextDef.highlightColor,
            comboLabel,
            this.comboCount >= 2 ? 1.12 : 1
          );
        }

        callbacks.onMerge({
          x: mx,
          y: my,
          newTier: nextTier,
          pointsAwarded,
          comboCount: this.comboCount,
          isDurianCreation,
          isDoubleDurianBonus: false,
        });
      }
    }
  }

  private applyMergeShockwave(
    originX: number,
    originY: number,
    shockRadius: number,
    baseAccel: number,
    excludeBodyId?: number
  ) {
    for (const meta of this.fruitMap.values()) {
      if (excludeBodyId !== undefined && meta.body.id === excludeBodyId) continue;
      const dx = meta.body.position.x - originX;
      const dy = meta.body.position.y - originY;
      const dist = Math.hypot(dx, dy);
      if (dist < 0.001 || dist >= shockRadius) continue;

      const falloff = 1 - dist / shockRadius;
      const nx = dx / dist;
      const ny = dy / dist;
      const forceMag = baseAccel * meta.body.mass * falloff;

      Matter.Body.applyForce(meta.body, meta.body.position, {
        x: nx * forceMag,
        y: (ny - 0.16) * forceMag,
      });

      this.triggerSquash(meta, 3.2 * falloff + 1.8, Math.atan2(dy, dx));
    }
  }

  private syncRenderBodies() {
    this.bodies = Array.from(this.fruitMap.values()).map((meta) => ({
      id: meta.body.id,
      tier: meta.tier,
      x: meta.body.position.x,
      y: meta.body.position.y,
      radius: meta.radius,
      angle: meta.body.angle,
      popScale: meta.popScale,
      squashOffset: meta.squashOffset,
      squashAngle: meta.squashAngle,
      inDanger: meta.inDanger,
    }));
  }
}
