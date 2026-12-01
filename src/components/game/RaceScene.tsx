import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, Sparkles } from "@react-three/drei";
import * as THREE from "three";
import type { MapDef, Difficulty } from "@/lib/game/maps";
import { CAR_COLORS } from "@/lib/game/maps";
import { buildTrack, nearestIndex, ribbon, SAMPLES, type Track } from "@/lib/game/track";
import { stepCar, MAX_SPEED, type CarState } from "@/lib/game/physics";
import { input } from "@/lib/game/input";
import { setEngine } from "@/lib/game/engineSound";
import { Car } from "./Car";

export type Hud = {
  phase: "countdown" | "racing" | "finished"; countdown: number; speed: number; lap: number; laps: number;
  position: number; racers: number; timeMs: number; nitro: number; offroad: boolean;
};

function canvasTex(draw: (c: CanvasRenderingContext2D, s: number) => void, size = 512, repeat: [number, number] = [1, 1]) {
  const cv = document.createElement("canvas"); cv.width = cv.height = size;
  draw(cv.getContext("2d")!, size);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function World({ map, track }: { map: MapDef; track: Track }) {
  const half = map.width / 2;
  const roadGeo = useMemo(() => ribbon(track, half, 0.03, 20), [track, half]);
  const curbGeo = useMemo(() => ribbon(track, half + 1.2, 0.02, 4), [track, half]);
  const roadTex = useMemo(() => canvasTex((c, s) => {
    c.fillStyle = map.road; c.fillRect(0, 0, s, s);
    for (let i = 0; i < 5000; i++) { c.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`; c.fillRect(Math.random() * s, Math.random() * s, 2, 2); }
    c.fillStyle = "rgba(255,255,255,0.85)"; c.fillRect(s / 2 - 5, 0, 10, s * 0.5);
    c.fillRect(14, 0, 8, s); c.fillRect(s - 22, 0, 8, s);
  }), [map]);
  const curbTex = useMemo(() => canvasTex((c, s) => {
    c.fillStyle = map.curbA; c.fillRect(0, 0, s, s / 2); c.fillStyle = map.curbB; c.fillRect(0, s / 2, s, s / 2);
  }, 64), [map]);
  const groundTex = useMemo(() => canvasTex((c, s) => {
    c.fillStyle = map.ground; c.fillRect(0, 0, s, s);
    for (let i = 0; i < 400; i++) { c.fillStyle = map.groundAlt; c.globalAlpha = Math.random() * 0.6; const r = Math.random() * 30 + 4; c.beginPath(); c.arc(Math.random() * s, Math.random() * s, r, 0, 7); c.fill(); }
    c.globalAlpha = 1;
  }, 512, [40, 40]), [map]);

  // scenery positions away from the road
  const props = useMemo(() => {
    const out: { x: number; z: number; s: number; r: number }[] = [];
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < SAMPLES; i += 3) {
      for (const dir of [1, -1]) {
        if (rnd() < 0.35) continue;
        const p = track.pts[i]!, sd = track.side[i]!; const off = half + 6 + rnd() * 45;
        const x = p.x + sd.x * off * dir + (rnd() - 0.5) * 6, z = p.z + sd.z * off * dir + (rnd() - 0.5) * 6;
        let ok = true;
        for (let j = 0; j < SAMPLES; j += 4) { const q = track.pts[j]!; if ((q.x - x) ** 2 + (q.z - z) ** 2 < (half + 5) ** 2) { ok = false; break; } }
        if (ok) out.push({ x, z, s: 0.7 + rnd() * 0.9, r: rnd() * 6.28 });
      }
    }
    return out;
  }, [track, half]);

  const trunkRef = useRef<THREE.InstancedMesh>(null), topRef = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    props.forEach((p, i) => {
      const tall = map.scenery === "palm" ? 7 : map.scenery === "cactus" ? 3.5 : map.scenery === "rock" ? 0.01 : 2.5;
      q.setFromEuler(e.set(0, p.r, 0));
      m.compose(new THREE.Vector3(p.x, tall * p.s / 2, p.z), q, new THREE.Vector3(p.s, p.s * tall, p.s));
      trunkRef.current?.setMatrixAt(i, m);
      const topY = map.scenery === "rock" ? 1.2 * p.s : tall * p.s + (map.scenery === "pine" ? 2.5 : 1.5) * p.s;
      const sc = map.scenery === "rock" ? 2.6 : map.scenery === "cactus" ? 0.8 : 2.2;
      m.compose(new THREE.Vector3(p.x, topY, p.z), q, new THREE.Vector3(p.s * sc, p.s * sc * (map.scenery === "pine" ? 1.8 : map.scenery === "palm" ? 0.35 : 1), p.s * sc));
      topRef.current?.setMatrixAt(i, m);
    });
    if (trunkRef.current) trunkRef.current.instanceMatrix.needsUpdate = true;
    if (topRef.current) topRef.current.instanceMatrix.needsUpdate = true;
  }, [props, map]);

  const mountains = useMemo(() => Array.from({ length: 28 }, (_, i) => {
    const a = (i / 28) * Math.PI * 2, r = 480 + (i % 3) * 40;
    return { x: Math.cos(a) * r + 20, z: Math.sin(a) * r + 70, h: 80 + ((i * 37) % 90), w: 70 + ((i * 53) % 60) };
  }), []);

  const start = track.pts[0]!, st = track.tan[0]!;
  const startTex = useMemo(() => canvasTex((c, s) => {
    const n = 8; for (let y = 0; y < 2; y++) for (let x = 0; x < n; x++) { c.fillStyle = (x + y) % 2 ? "#111" : "#fff"; c.fillRect(x * s / n, y * s / 2, s / n, s / 2); }
  }, 256), []);

  return (
    <>
      <color attach="background" args={[map.sky]} />
      <fog attach="fog" args={[map.fog, map.fogNear, map.fogFar]} />
      <hemisphereLight args={[map.sky, map.ground, map.ambient]} />
      <directionalLight position={[120, 160, 60]} intensity={map.sunIntensity} color={map.sun} />
      <Environment resolution={128}>
        <Lightformer intensity={2} position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[12, 12, 1]} />
        <Lightformer intensity={1.2} color={map.sun} position={[-6, 2, 0]} rotation-y={Math.PI / 2} scale={[20, 2, 1]} />
        <Lightformer intensity={1} color={map.curbA} position={[6, 2, 0]} rotation-y={-Math.PI / 2} scale={[20, 2, 1]} />
      </Environment>
      <mesh rotation-x={-Math.PI / 2} position={[20, 0, 70]}>
        <planeGeometry args={[1400, 1400]} />
        <meshStandardMaterial map={groundTex} roughness={1} />
      </mesh>
      <mesh geometry={curbGeo}><meshStandardMaterial map={curbTex} roughness={0.6} side={THREE.DoubleSide} /></mesh>
      <mesh geometry={roadGeo}><meshStandardMaterial map={roadTex} roughness={map.id === "snow" ? 0.35 : 0.85} metalness={map.id === "coast" ? 0.2 : 0} side={THREE.DoubleSide} /></mesh>
      <mesh position={[start.x, 0.05, start.z]} rotation={[-Math.PI / 2, 0, -Math.atan2(st.x, st.z)]}>
        <planeGeometry args={[map.width, 2.5]} /><meshStandardMaterial map={startTex} />
      </mesh>
      {/* start gantry */}
      <group position={[start.x, 0, start.z]} rotation={[0, Math.atan2(st.x, st.z), 0]}>
        <mesh position={[half + 1.5, 4, 0]}><boxGeometry args={[0.6, 8, 0.6]} /><meshStandardMaterial color="#222" /></mesh>
        <mesh position={[-half - 1.5, 4, 0]}><boxGeometry args={[0.6, 8, 0.6]} /><meshStandardMaterial color="#222" /></mesh>
        <mesh position={[0, 8, 0]}><boxGeometry args={[map.width + 4, 1.4, 0.5]} /><meshStandardMaterial color={map.curbA} emissive={map.curbA} emissiveIntensity={0.6} /></mesh>
      </group>
      <instancedMesh ref={trunkRef} args={[undefined, undefined, props.length]} frustumCulled={false}>
        {map.scenery === "cactus" ? <capsuleGeometry args={[0.5, 0.8, 4, 8]} /> : <cylinderGeometry args={[0.18, 0.3, 1, 6]} />}
        <meshStandardMaterial color={map.sceneryTrunk} emissive={map.scenery === "rock" ? map.sceneryTrunk : "#000"} emissiveIntensity={map.scenery === "rock" ? 2 : 0} />
      </instancedMesh>
      <instancedMesh ref={topRef} args={[undefined, undefined, props.length]} frustumCulled={false}>
        {map.scenery === "pine" ? <coneGeometry args={[1, 1.6, 7]} /> : map.scenery === "rock" ? <dodecahedronGeometry args={[1, 0]} /> : map.scenery === "cactus" ? <sphereGeometry args={[0.6, 8, 6]} /> : <icosahedronGeometry args={[1, 1]} />}
        <meshStandardMaterial color={map.sceneryColor} roughness={0.9} flatShading />
      </instancedMesh>
      {mountains.map((m, i) => (
        <mesh key={i} position={[m.x, m.h / 2 - 2, m.z]}>
          <coneGeometry args={[m.w, m.h, 6]} />
          <meshStandardMaterial color={map.id === "snow" ? "#c9d8e6" : map.id === "volcano" ? "#241614" : map.id === "canyon" ? "#a0522d" : "#3a4a5e"} flatShading
            emissive={map.id === "volcano" ? "#ff3d00" : "#000"} emissiveIntensity={map.id === "volcano" ? 0.08 : 0} />
        </mesh>
      ))}
      {map.id === "coast" && <mesh position={[-200, 160, -300]}><sphereGeometry args={[22, 24, 16]} /><meshBasicMaterial color="#f4f1dc" fog={false} /></mesh>}
      {map.id === "canyon" && <mesh position={[250, 120, -350]}><sphereGeometry args={[30, 24, 16]} /><meshBasicMaterial color="#fff3c4" fog={false} /></mesh>}
    </>
  );
}

type Ai = { prog: number; speed: number; lane: number; color: string; x: number; z: number; heading: number };

export function RaceScene({ map, diff, color, hud, onFinish }: {
  map: MapDef; diff: Difficulty; color: string; hud: React.MutableRefObject<Hud>; onFinish: (timeMs: number, pos: number) => void;
}) {
  const track = useMemo(() => buildTrack(map), [map]);
  const curvature = useMemo(() => track.tan.map((t, i) => {
    const n = track.tan[(i + 15) % SAMPLES]!; return Math.min(1, Math.acos(Math.max(-1, Math.min(1, t.dot(n)))) * 1.6);
  }), [track]);
  const { camera, gl } = useThree();
  const playerRef = useRef<THREE.Group>(null);
  const aiRefs = useRef<(THREE.Group | null)[]>([]);
  const racers = diff.aiCount + 1;
  const gridSlot = Math.floor(racers / 2);

  const sim = useMemo(() => {
    const placeAt = (prog: number, lane: number) => {
      const i = ((Math.round(prog) % SAMPLES) + SAMPLES) % SAMPLES;
      const p = track.pts[i]!, s = track.side[i]!, t = track.tan[i]!;
      return { x: p.x + s.x * lane, z: p.z + s.z * lane, heading: Math.atan2(t.x, t.z) };
    };
    const ais: Ai[] = [];
    let slot = 0;
    for (let k = 0; k < racers; k++) {
      const prog = -4 - k * 5, lane = (k % 2 ? -1 : 1) * map.width * 0.22;
      if (k === gridSlot) { slot = k; continue; }
      const pl = placeAt(prog, lane);
      const others = CAR_COLORS.filter((c) => c !== color);
      ais.push({ prog, lane, speed: 0, color: others[ais.length % others.length]!, ...pl });
    }
    const pProg = -4 - slot * 5, pLane = (slot % 2 ? -1 : 1) * map.width * 0.22;
    const pl = placeAt(pProg, pLane);
    const car: CarState = { x: pl.x, z: pl.z, heading: pl.heading, speed: 0, steer: 0 };
    return { ais, car, prog: pProg, idx: ((Math.round(pProg) % SAMPLES) + SAMPLES) % SAMPLES, t: -3, nitro: 1, done: false, finishTime: 0 };
  }, [track, racers, gridSlot, map.width, color]);

  const camPos = useRef(new THREE.Vector3(sim.car.x, 6, sim.car.z - 12));
  const look = useRef(new THREE.Vector3());

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const s = sim; const c = s.car; const half = map.width / 2;
    s.t += dt;
    const racing = s.t >= 0 && !s.done;

    // input
    let steer = (input.left ? 1 : 0) - (input.right ? 1 : 0);
    if (input.tiltOn && input.tilt !== null && Math.abs(input.tilt) > 0.05) steer = -input.tilt;
    const boosting = input.boost && s.nitro > 0.02 && racing;
    s.nitro = Math.max(0, Math.min(1, s.nitro + (boosting ? -0.35 : 0.08) * dt));

    // player
    const newIdx = nearestIndex(track, c.x, c.z, s.idx);
    const p = track.pts[newIdx]!, sd = track.side[newIdx]!;
    const lat = (c.x - p.x) * sd.x + (c.z - p.z) * sd.z;
    const offroad = Math.abs(lat) > half + 1.2;
    if (racing) stepCar(c, { throttle: input.up ? 1 : 0, brake: input.down ? 1 : 0, steer, boost: boosting }, offroad, dt);
    else if (s.done) { c.speed *= Math.exp(-1.5 * dt); stepCar(c, { throttle: 0, brake: 0, steer: 0, boost: false }, offroad, dt); }
    // soft wall
    const wall = half + 14;
    if (Math.abs(lat) > wall) { const push = Math.abs(lat) - wall; c.x -= sd.x * Math.sign(lat) * push; c.z -= sd.z * Math.sign(lat) * push; c.speed *= 0.96; }
    let d = newIdx - s.idx; if (d > SAMPLES / 2) d -= SAMPLES; if (d < -SAMPLES / 2) d += SAMPLES;
    s.prog += d; s.idx = newIdx;

    // AI
    for (const a of s.ais) {
      const i = ((Math.floor(a.prog) % SAMPLES) + SAMPLES) % SAMPLES;
      const target = racing || s.done ? MAX_SPEED * diff.aiSpeed * (1 - curvature[(i + 10) % SAMPLES]! * 0.45) * (0.96 + ((a.lane * 13) % 1 + 1) * 0.02) : 0;
      a.speed += (target - a.speed) * Math.min(1, dt * 0.9);
      a.prog += (a.speed * dt) / (track.length / SAMPLES);
      const j = ((Math.floor(a.prog) % SAMPLES) + SAMPLES) % SAMPLES, j2 = (j + 1) % SAMPLES, f = a.prog - Math.floor(a.prog);
      const pa = track.pts[j]!, pb = track.pts[j2]!, ss = track.side[j]!, tt = track.tan[j]!;
      const lane = a.lane + Math.sin(a.prog * 0.02 + a.lane) * 1.5;
      a.x = pa.x + (pb.x - pa.x) * f + ss.x * lane; a.z = pa.z + (pb.z - pa.z) * f + ss.z * lane;
      const hd = Math.atan2(tt.x, tt.z); let dh = hd - a.heading; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); a.heading += dh * Math.min(1, dt * 6);
      // bump
      const dx = c.x - a.x, dz = c.z - a.z, dist = Math.hypot(dx, dz);
      if (dist < 2.6 && dist > 0.01) { const k = (2.6 - dist) / dist; c.x += dx * k * 0.7; c.z += dz * k * 0.7; c.speed *= 0.985; a.speed *= 0.99; }
    }

    // finish
    if (racing && s.prog >= diff.laps * SAMPLES) {
      s.done = true; s.finishTime = s.t * 1000;
      const pos = 1 + s.ais.filter((a) => a.prog > s.prog).length;
      onFinish(s.finishTime, pos);
    }

    // apply to meshes
    const pg = playerRef.current;
    if (pg) { pg.position.set(c.x, 0, c.z); pg.rotation.set(0, c.heading, -c.steer * Math.min(1, c.speed / MAX_SPEED) * 0.06); }
    s.ais.forEach((a, k) => { const g = aiRefs.current[k]; if (g) { g.position.set(a.x, 0, a.z); g.rotation.set(0, a.heading, 0); } });

    // camera
    const fx = Math.sin(c.heading), fz = Math.cos(c.heading);
    const back = 9 + Math.min(4, c.speed / 20);
    camPos.current.lerp(new THREE.Vector3(c.x - fx * back, 3.6 + c.speed / 40, c.z - fz * back), 1 - Math.exp(-6 * dt));
    camera.position.copy(camPos.current);
    look.current.set(c.x + fx * 6, 1.2, c.z + fz * 6);
    camera.lookAt(look.current);
    const cam = camera as THREE.PerspectiveCamera;
    cam.fov = 62 + Math.min(18, Math.max(0, c.speed) / MAX_SPEED * 14 + (boosting ? 6 : 0)); cam.updateProjectionMatrix();

    setEngine(c.speed / MAX_SPEED);

    const h = hud.current;
    h.phase = s.done ? "finished" : s.t < 0 ? "countdown" : "racing";
    h.countdown = Math.ceil(-s.t);
    h.speed = Math.round(Math.abs(c.speed) * 3.6);
    h.lap = Math.max(1, Math.min(diff.laps, Math.floor(s.prog / SAMPLES) + 1));
    h.laps = diff.laps; h.racers = racers;
    h.position = s.done ? h.position : 1 + s.ais.filter((a) => a.prog > s.prog).length;
    h.timeMs = s.done ? s.finishTime : Math.max(0, s.t * 1000);
    h.nitro = s.nitro; h.offroad = offroad;

    const el = gl.domElement.parentElement?.parentElement;
    if (el && !el.dataset["sceneReady"]) el.dataset["sceneReady"] = "1";
  });

  return (
    <>
      <World map={map} track={track} />
      <Car ref={playerRef} color={color} />
      {sim.ais.map((a, k) => <Car key={k} ref={(g) => { aiRefs.current[k] = g; }} color={a.color} />)}
      {(map.id === "sakura" || map.id === "snow" || map.id === "volcano") && (
        <PlayerParticles target={playerRef} color={map.id === "sakura" ? "#ffc0d9" : map.id === "snow" ? "#ffffff" : "#ff7a2a"} />
      )}
    </>
  );
}

function PlayerParticles({ target, color }: { target: React.RefObject<THREE.Group | null>; color: string }) {
  const g = useRef<THREE.Group>(null);
  useFrame(() => { if (g.current && target.current) g.current.position.copy(target.current.position); });
  return <group ref={g}><Sparkles count={160} scale={[60, 20, 60]} position={[0, 8, 0]} size={6} speed={0.6} color={color} opacity={0.9} /></group>;
}
