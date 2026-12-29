// Where the leaf boat can go: a ring of sea around the island plus the river, joined at
// the river mouth. Docks sit on one of them. path() finds the shortest way by water.
import * as THREE from 'three';
import { islandRadius, coastRing, riverCurve, SEA_Y, RIVER_Y } from './shape.js';

const COAST_SAMPLES = 72;
const RIVER_SAMPLES = 40;
const TURN = Math.PI * 2;

export function buildWaterways(layout) {
  const nodes = [];
  const edges = [];
  const add = (point) => {
    nodes.push(point);
    edges.push([]);
    return nodes.length - 1;
  };
  const link = (a, b) => {
    const cost = nodes[a].distanceTo(nodes[b]);
    edges[a].push({ to: b, cost });
    edges[b].push({ to: a, cost });
  };

  for (let k = 0; k < COAST_SAMPLES; k++) add(coastRing((k / COAST_SAMPLES) * TURN));
  for (let k = 0; k < COAST_SAMPLES; k++) link(k, (k + 1) % COAST_SAMPLES);

  const river = riverCurve(layout.river);
  const riverStart = nodes.length;
  for (let i = 0; i <= RIVER_SAMPLES; i++) add(river.getPointAt(i / RIVER_SAMPLES));
  for (let i = 0; i < RIVER_SAMPLES; i++) link(riverStart + i, riverStart + i + 1);
  let mouthLink = 0;
  for (let k = 1; k < COAST_SAMPLES; k++) {
    if (nodes[k].distanceTo(nodes[riverStart]) < nodes[mouthLink].distanceTo(nodes[riverStart])) mouthLink = k;
  }
  link(riverStart, mouthLink);

  const docks = new Map();
  for (const d of layout.docks) {
    if (d.coast !== undefined) {
      const theta = THREE.MathUtils.degToRad(d.coast);
      const node = ((Math.round((((theta % TURN) + TURN) % TURN) / TURN * COAST_SAMPLES) % COAST_SAMPLES) + COAST_SAMPLES) % COAST_SAMPLES;
      const outward = new THREE.Vector3(Math.cos(theta), 0, Math.sin(theta));
      const start = outward.clone().multiplyScalar(islandRadius(theta) - 0.15).setY(SEA_Y + 0.09);
      const boat = nodes[node].clone();
      // the pier stops short of the parked boat; Ola waits just back from its tip
      const length = Math.max(0.3, Math.hypot(boat.x - start.x, boat.z - start.z) - 0.35);
      docks.set(d.id, {
        id: d.id,
        home: Boolean(d.home),
        water: 'sea',
        node,
        boat,
        pier: { start, heading: theta, length },
        stand: start.clone().addScaledVector(outward, length - 0.12).setY(SEA_Y + 0.12),
      });
    } else {
      const index = Math.round(d.river * RIVER_SAMPLES);
      const t = index / RIVER_SAMPLES;
      const center = river.getPointAt(t);
      const tangent = river.getTangentAt(t);
      const side = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
      const start = center.clone().addScaledVector(side, 0.6).setY(RIVER_Y + 0.04);
      docks.set(d.id, {
        id: d.id,
        home: Boolean(d.home),
        water: 'river',
        node: riverStart + index,
        boat: center.clone(),
        pier: { start, heading: Math.atan2(-side.z, -side.x), length: 0.38 },
        stand: center.clone().addScaledVector(side, 0.4).setY(RIVER_Y + 0.06),
      });
    }
  }

  /** Shortest water path between two docks, as points from boat spot to boat spot. */
  function path(fromId, toId) {
    const from = docks.get(fromId).node;
    const to = docks.get(toId).node;
    const dist = nodes.map(() => Infinity);
    const prev = nodes.map(() => -1);
    const done = nodes.map(() => false);
    dist[from] = 0;
    for (;;) {
      let u = -1;
      for (let i = 0; i < nodes.length; i++) if (!done[i] && dist[i] < Infinity && (u === -1 || dist[i] < dist[u])) u = i;
      if (u === -1 || u === to) break;
      done[u] = true;
      for (const { to: v, cost } of edges[u]) {
        if (dist[u] + cost < dist[v]) {
          dist[v] = dist[u] + cost;
          prev[v] = u;
        }
      }
    }
    const points = [];
    for (let v = to; v !== -1; v = prev[v]) points.unshift(nodes[v].clone());
    return points;
  }

  return { docks, river, path, home: [...docks.values()].find((d) => d.home) };
}
