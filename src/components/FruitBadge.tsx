import { useEffect, useRef } from 'react';
import { drawFruit } from '../game/fruitRenderer';

interface FruitBadgeProps {
  tier: number;
  size: number;
  className?: string;
}

export function FruitBadge({ tier, size, className = '' }: FruitBadgeProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    const radius = size * 0.4;
    drawFruit(ctx, tier, size / 2, size / 2 + size * 0.03, radius, 0);
  }, [tier, size]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className={`block shrink-0 ${className}`}
      aria-hidden="true"
    />
  );
}
