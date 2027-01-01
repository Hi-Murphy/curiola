import { describe, it, expect } from 'vitest';
import { idlePose, FLY_HEIGHT, swimY } from '../../src/animals/motion.js';
import { SEA_Y } from '../../src/island/shape.js';

describe('idlePose', () => {
  it('lets standing animals breathe and look around, in place', () => {
    const poses = [0, 1, 2, 3, 4, 5, 6, 7].map((t) => idlePose('stand', t, 0.5));
    for (const p of poses) expect([p.dx, p.dy, p.dz]).toEqual([0, 0, 0]);
    expect(new Set(poses.map((p) => p.sy.toFixed(3))).size).toBeGreaterThan(1);
    for (const p of poses) expect(Math.abs(p.yaw)).toBeLessThanOrEqual(0.25);
  });

  it('flies fliers in a circle high over their spot, facing along it', () => {
    for (const t of [0, 1.3, 4]) {
      const p = idlePose('fly', t, 1);
      expect(Math.hypot(p.dx, p.dz)).toBeCloseTo(0.5, 5);
      expect(p.dy).toBeGreaterThan(FLY_HEIGHT - 0.06);
    }
  });

  it('swims swimmers in a loop at the surface', () => {
    const p = idlePose('swim', 2, 0);
    expect(Math.hypot(p.dx, p.dz)).toBeCloseTo(0.4, 5);
    expect(Math.abs(p.dy)).toBeLessThan(0.02);
  });

  it('hops hoppers now and then', () => {
    const heights = Array.from({ length: 50 }, (_, i) => idlePose('hop', i * 0.05, 0).dy);
    expect(Math.max(...heights)).toBeGreaterThan(0.05);
    expect(heights.filter((h) => h === 0).length).toBeGreaterThan(20);
  });

  it('faces fliers and swimmers the way they travel, not sideways', () => {
    for (const moves of ['fly', 'swim']) {
      for (const phase of [0, 1, 2.5, 4, 6]) {
        for (const t of [0, 0.7, 3, 11.2]) {
          const a = idlePose(moves, t, phase);
          const b = idlePose(moves, t + 0.01, phase);
          const len = Math.hypot(b.dx - a.dx, b.dz - a.dz);
          const travel = [(b.dx - a.dx) / len, (b.dz - a.dz) / len];
          const facing = [Math.cos(a.yaw), -Math.sin(a.yaw)];   // bodies face +x; yaw θ points it along (cos θ, −sin θ)
          expect(facing[0] * travel[0] + facing[1] * travel[1], `${moves} t=${t} phase=${phase}`).toBeGreaterThan(0.9);
        }
      }
    }
  });

  it('puts hoppers on the ground with reduced motion, whatever their phase', () => {
    for (const phase of [0, 0.5, 1, 1.6, 2.5, 3.2, 4, 5, 6]) {
      expect(idlePose('hop', 5, phase, { still: true }).dy, `phase=${phase}`).toBe(0);
    }
  });

  it('rests with reduced motion: the same pose at every time', () => {
    for (const moves of ['stand', 'hop', 'fly', 'swim']) {
      expect(idlePose(moves, 3, 1, { still: true }), moves).toEqual(idlePose(moves, 9, 1, { still: true }));
    }
  });
});

describe('swimY', () => {
  it('keeps a swimmer’s back just above the water', () => {
    expect(swimY(0.2)).toBeCloseTo(SEA_Y - 0.06);
  });
});
