import { useEffect, useRef } from 'react';
import {
  useLowPowerMode,
  usePageVisible,
  usePrefersReducedMotion,
} from '@/hooks/use-performance-guards';

export function SpiderCursor() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isPageVisible = usePageVisible();
  const prefersReducedMotion = usePrefersReducedMotion();
  const lowPower = useLowPowerMode();

  const shouldDisable = prefersReducedMotion || lowPower;

  useEffect(() => {
    if (shouldDisable) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let rafId = 0;
    let active = isPageVisible;

    const { sin, cos, PI, hypot, min, max } = Math;

    function rnd(scale = 1, offset = 0) {
      return Math.random() * scale + offset;
    }

    function many<T>(count: number, factory: (index: number) => T): T[] {
      return Array.from({ length: count }, (_, index) => factory(index));
    }

    function lerp(start: number, end: number, amount: number) {
      return start + (end - start) * amount;
    }

    function noise(xVal: number, yVal: number, tVal = 101) {
      const w0 = sin(0.3 * xVal + 1.4 * tVal + 2.0 + 2.5 * sin(0.4 * yVal - 1.3 * tVal + 1.0));
      const w1 = sin(0.2 * yVal + 1.5 * tVal + 2.8 + 2.3 * sin(0.5 * xVal - 1.2 * tVal + 0.5));
      return w0 + w1;
    }

    function drawCircle(cx: number, cy: number, radius: number) {
      ctx!.beginPath();
      ctx!.ellipse(cx, cy, radius, radius, 0, 0, PI * 2);
      ctx!.fill();
    }

    function drawLine(x0: number, y0: number, x1: number, y1: number) {
      ctx!.beginPath();
      ctx!.moveTo(x0, y0);
      const segments = 20;
      for (let step = 1; step <= segments; step++) {
        const ratio = step / segments;
        const px = lerp(x0, x1, ratio);
        const py = lerp(y0, y1, ratio);
        const jitter = noise(px / 5 + x0, py / 5 + y0) * 2;
        ctx!.lineTo(px + jitter, py + jitter);
      }
      ctx!.stroke();
    }

    function spawn() {
      const pts = many(160, () => ({
        x: rnd(window.innerWidth),
        y: rnd(window.innerHeight),
        len: 0,
        r: 0,
      }));

      const ringPts = many(9, (index) => ({
        x: cos((index / 9) * PI * 2),
        y: sin((index / 9) * PI * 2),
      }));

      const seed = rnd(100);
      let targetX = rnd(window.innerWidth);
      let targetY = rnd(window.innerHeight);
      let posX = rnd(window.innerWidth);
      let posY = rnd(window.innerHeight);
      const walkRadius = 50;
      const bodyRadius = window.innerWidth / rnd(100, 150);

      function paintPoint(point: { x: number; y: number; len: number; r: number }) {
        if (!point.len) {
          drawCircle(point.x, point.y, point.r);
          return;
        }
        const blend = point.len * point.len;
        for (const offset of ringPts) {
          drawLine(
            lerp(posX + offset.x * bodyRadius, point.x, blend),
            lerp(posY + offset.y * bodyRadius, point.y, blend),
            posX + offset.x * bodyRadius,
            posY + offset.y * bodyRadius,
          );
        }
        drawCircle(point.x, point.y, point.r);
      }

      return {
        follow(nextX: number, nextY: number) {
          targetX = nextX;
          targetY = nextY;
        },
        tick(seconds: number) {
          const fx = targetX + cos(seconds * 0.5 + seed) * walkRadius;
          const fy = targetY + sin(seconds * 0.5 + seed) * walkRadius;

          posX += min(window.innerWidth / 100, (fx - posX) / 10);
          posY += min(window.innerWidth / 100, (fy - posY) / 10);

          let legCount = 0;
          for (const point of pts) {
            const dx = point.x - posX;
            const dy = point.y - posY;
            const dist = hypot(dx, dy) || 1;
            let radius = min(2, window.innerWidth / dist / 5);
            const attached = dist < window.innerWidth / 10 && legCount++ < 8;
            if (attached) radius *= 1.5;
            point.r = radius;
            point.len = max(0, min(point.len + (attached ? 0.1 : -0.1), 1));
            paintPoint(point);
          }
        },
      };
    }

    const spiders = many(2, spawn);

    const handlePointerMove = (event: PointerEvent) => {
      for (const spider of spiders) {
        spider.follow(event.clientX, event.clientY);
      }
    };

    const animate = (timestamp: number) => {
      if (!active) return;
      if (width !== window.innerWidth) width = canvas.width = window.innerWidth;
      if (height !== window.innerHeight) height = canvas.height = window.innerHeight;
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = 'rgba(221, 214, 254, 0.55)';
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.35)';
      const seconds = timestamp / 1000;
      for (const spider of spiders) {
        spider.tick(seconds);
      }
      rafId = requestAnimationFrame(animate);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    if (active) {
      rafId = requestAnimationFrame(animate);
    }

    return () => {
      active = false;
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
    };
  }, [shouldDisable, isPageVisible]);

  if (shouldDisable) return null;

  return (
    <div className="fixed inset-0 z-[1] pointer-events-none overflow-hidden m-0 w-full h-full">
      <canvas ref={canvasRef} className="block w-full h-full pointer-events-none" />
    </div>
  );
}
