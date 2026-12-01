import * as THREE from "three";
import type { MapDef } from "./maps";

export const SAMPLES = 600;
export type Track = { pts: THREE.Vector3[]; tan: THREE.Vector3[]; side: THREE.Vector3[]; length: number };

export function buildTrack(map: MapDef): Track {
  const curve = new THREE.CatmullRomCurve3(map.points.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, "centripetal");
  const pts: THREE.Vector3[] = [], tan: THREE.Vector3[] = [], side: THREE.Vector3[] = [];
  for (let i = 0; i < SAMPLES; i++) {
    const t = i / SAMPLES;
    pts.push(curve.getPointAt(t));
    const tg = curve.getTangentAt(t).setY(0).normalize();
    tan.push(tg);
    side.push(new THREE.Vector3(-tg.z, 0, tg.x));
  }
  return { pts, tan, side, length: curve.getLength() };
}

/** nearest sample index, searching around a hint for speed */
export function nearestIndex(track: Track, x: number, z: number, hint: number, window = 40): number {
  let best = hint, bd = Infinity;
  for (let k = -window; k <= window; k++) {
    const i = (hint + k + SAMPLES) % SAMPLES;
    const p = track.pts[i]!;
    const d = (p.x - x) ** 2 + (p.z - z) ** 2;
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}

export function ribbon(track: Track, half: number, y: number, uvScale = 1): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  let dist = 0;
  for (let i = 0; i <= SAMPLES; i++) {
    const j = i % SAMPLES;
    const p = track.pts[j]!, s = track.side[j]!;
    if (i > 0) dist += track.pts[j]!.distanceTo(track.pts[(i - 1) % SAMPLES]!);
    pos.push(p.x + s.x * half, y, p.z + s.z * half, p.x - s.x * half, y, p.z - s.z * half);
    uv.push(0, dist / uvScale, 1, dist / uvScale);
    if (i < SAMPLES) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
