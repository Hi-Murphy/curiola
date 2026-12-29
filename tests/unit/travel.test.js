import { describe, it, expect } from 'vitest';
import { buildWaterways } from '../../src/island/waterways.js';
import { planTravel, standSpot, dockFor, pointOnPath, flyArc, MAX_TRIP_SECONDS, SHORT_HOP } from '../../src/island/travel.js';
import { SECTIONS, THINGS } from '../../src/content/client.js';

const ways = buildWaterways(SECTIONS.nature.island);
const kinds = (plan) => plan.legs.map((l) => l.type);
const total = (plan) => plan.legs.reduce((sum, l) => sum + l.seconds, 0);

describe('dockFor and standSpot', () => {
  it('uses the dock a thing names', () => {
    expect(dockFor(THINGS.river, ways).id).toBe('river-top');
    expect(dockFor(THINGS.ocean, ways).id).toBe('east');
  });

  it('otherwise picks the nearest dock', () => {
    expect(dockFor(THINGS.volcano, ways).id).toBe('river-top');
    expect(dockFor(THINGS.tree, ways).id).toBe('west');
  });

  it('stands Ola next to a thing, on its stand spot, or on its river pier', () => {
    const tree = standSpot(THINGS.tree, ways);
    expect(Math.hypot(tree.x - THINGS.tree.island.x, tree.z - THINGS.tree.island.z)).toBeCloseTo(0.75);
    expect(tree.y).toBe(0);
    expect(standSpot(THINGS.ocean, ways).toArray()).toEqual([4.15, 0, -3.85]);
    const byRiver = { slug: 'pond', island: { x: 1, z: 3, dock: 'river-mid' } };
    expect(standSpot(byRiver, ways).distanceTo(ways.docks.get('river-mid').stand)).toBeCloseTo(0);
  });
});

describe('planTravel', () => {
  it('sails from the home dock, then flies to the thing', () => {
    const plan = planTravel({ olaAt: { dock: 'home', thing: null }, target: THINGS.volcano, things: THINGS, waterways: ways });
    expect(kinds(plan)).toEqual(['sail', 'fly']);
    expect(plan.dock).toBe('river-top');
    expect(plan.legs[1].to.distanceTo(standSpot(THINGS.volcano, ways))).toBeCloseTo(0);
  });

  it('flies straight to a nearby thing and leaves the boat where it is', () => {
    const plan = planTravel({ olaAt: { dock: 'river-mid', thing: 'mushroom' }, target: THINGS.rock, things: THINGS, waterways: ways });
    expect(kinds(plan)).toEqual(['fly']);
    expect(plan.dock).toBe('river-mid');
    expect(plan.legs[0].from.distanceTo(plan.legs[0].to)).toBeLessThanOrEqual(SHORT_HOP);
  });

  it('flies back to the boat, sails, then flies to a far thing', () => {
    const plan = planTravel({ olaAt: { dock: 'west', thing: 'tree' }, target: THINGS.ocean, things: THINGS, waterways: ways });
    expect(kinds(plan)).toEqual(['fly', 'sail', 'fly']);
    expect(plan.dock).toBe('east');
  });

  it('skips the sail when the thing uses the dock the boat is at', () => {
    const plan = planTravel({ olaAt: { dock: 'river-mid', thing: null }, target: THINGS.rock, things: THINGS, waterways: ways });
    expect(kinds(plan)).toEqual(['fly']);
  });

  it('never takes longer than the trip limit, and the legs add up', () => {
    const plan = planTravel({ olaAt: { dock: 'west', thing: 'cloud' }, target: THINGS.ocean, things: THINGS, waterways: ways });
    expect(plan.seconds).toBeLessThanOrEqual(MAX_TRIP_SECONDS);
    expect(total(plan)).toBeCloseTo(plan.seconds);
  });

  it('has nothing to do when Ola is already there', () => {
    expect(planTravel({ olaAt: { dock: 'river-top', thing: 'volcano' }, target: THINGS.volcano, things: THINGS, waterways: ways })).toBeNull();
  });
});

describe('leg sampling', () => {
  it('walks a path by length and faces along it', () => {
    const path = ways.path('home', 'east');
    expect(pointOnPath(path, 0).position.distanceTo(path[0])).toBeCloseTo(0);
    expect(pointOnPath(path, 1).position.distanceTo(path.at(-1))).toBeCloseTo(0);
    expect(Number.isFinite(pointOnPath(path, 0.5).heading)).toBe(true);
    expect(pointOnPath([path[0]], 0.5).position.distanceTo(path[0])).toBeCloseTo(0);
  });

  it('flies in an arc above both ends', () => {
    const from = standSpot(THINGS.tree, ways);
    const to = standSpot(THINGS.mushroom, ways);
    expect(flyArc(from, to, 0).distanceTo(from)).toBeCloseTo(0);
    expect(flyArc(from, to, 1).distanceTo(to)).toBeCloseTo(0);
    expect(flyArc(from, to, 0.5).y).toBeGreaterThan(Math.max(from.y, to.y) + 0.5);
  });
});
