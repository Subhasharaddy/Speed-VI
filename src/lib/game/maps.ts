export type MapDef = {
  id: string; name: string; tagline: string;
  points: [number, number][]; // closed loop control points (x,z)
  width: number;
  sky: string; fog: string; fogNear: number; fogFar: number;
  ground: string; groundAlt: string; road: string; curbA: string; curbB: string;
  sun: string; sunIntensity: number; ambient: number;
  scenery: "sakura" | "cactus" | "pine" | "rock" | "palm";
  sceneryColor: string; sceneryTrunk: string;
};

export const MAPS: MapDef[] = [
  { id: "sakura", name: "Sakura Pass", tagline: "Dusk drift through cherry blossoms",
    points: [[0,0],[80,-20],[150,10],[170,90],[110,150],[30,130],[-40,170],[-120,120],[-130,30],[-70,-30]],
    width: 16, sky: "#f4a06b", fog: "#e7907a", fogNear: 60, fogFar: 420,
    ground: "#3d5a3a", groundAlt: "#4b6a44", road: "#2b2b33", curbA: "#e23b3b", curbB: "#f4f4f4",
    sun: "#ffd0a0", sunIntensity: 2.2, ambient: 0.6, scenery: "sakura", sceneryColor: "#f5a9c8", sceneryTrunk: "#5a3a2a" },
  { id: "canyon", name: "Red Canyon", tagline: "Blazing desert straights",
    points: [[0,0],[120,0],[200,60],[180,160],[80,180],[40,110],[-30,180],[-140,150],[-160,40],[-90,-40]],
    width: 18, sky: "#f6c27a", fog: "#e9b47c", fogNear: 80, fogFar: 520,
    ground: "#c2703f", groundAlt: "#d28652", road: "#3a3030", curbA: "#f2c230", curbB: "#222222",
    sun: "#fff0c8", sunIntensity: 2.8, ambient: 0.7, scenery: "cactus", sceneryColor: "#4f8a3a", sceneryTrunk: "#4f8a3a" },
  { id: "snow", name: "Frost Peak", tagline: "Icy hairpins under the aurora",
    points: [[0,0],[70,-50],[140,-20],[130,60],[60,80],[90,150],[10,190],[-80,150],[-60,70],[-120,20],[-70,-50]],
    width: 15, sky: "#9fc4e8", fog: "#cfe0ef", fogNear: 50, fogFar: 380,
    ground: "#e8f0f6", groundAlt: "#d6e4ef", road: "#3b4250", curbA: "#2f7de1", curbB: "#ffffff",
    sun: "#ffffff", sunIntensity: 2.0, ambient: 0.8, scenery: "pine", sceneryColor: "#2f5d4a", sceneryTrunk: "#4a3426" },
  { id: "volcano", name: "Magma Ring", tagline: "Lava glow and black basalt",
    points: [[0,0],[90,-30],[160,30],[150,120],[70,160],[-20,130],[-100,170],[-170,90],[-130,0],[-60,-50]],
    width: 17, sky: "#3a1a1a", fog: "#4a1f18", fogNear: 40, fogFar: 340,
    ground: "#1e1a1a", groundAlt: "#2c2220", road: "#151417", curbA: "#ff5a1f", curbB: "#2a2a2a",
    sun: "#ff9b5a", sunIntensity: 1.8, ambient: 0.45, scenery: "rock", sceneryColor: "#3a302c", sceneryTrunk: "#ff5a1f" },
  { id: "coast", name: "Moonlit Coast", tagline: "Night run along the palm shore",
    points: [[0,0],[100,-40],[190,-10],[210,80],[150,140],[60,110],[0,170],[-90,160],[-150,80],[-110,-10]],
    width: 17, sky: "#1d2a52", fog: "#24345e", fogNear: 50, fogFar: 400,
    ground: "#d9c48f", groundAlt: "#c8b27c", road: "#24242c", curbA: "#ffffff", curbB: "#e33b6b",
    sun: "#b9c8ff", sunIntensity: 1.4, ambient: 0.55, scenery: "palm", sceneryColor: "#2f7a4a", sceneryTrunk: "#7a5a3a" },
];

export type Difficulty = { id: string; name: string; aiSpeed: number; aiCount: number; laps: number };
export const DIFFICULTIES: Difficulty[] = [
  { id: "rookie", name: "Rookie", aiSpeed: 0.72, aiCount: 3, laps: 2 },
  { id: "pro", name: "Pro", aiSpeed: 0.86, aiCount: 4, laps: 3 },
  { id: "expert", name: "Expert", aiSpeed: 0.97, aiCount: 5, laps: 3 },
  { id: "legend", name: "Legend", aiSpeed: 1.06, aiCount: 6, laps: 4 },
];

export const CAR_COLORS = ["#e0262b", "#f2b01e", "#1e88e5", "#f5f5f5", "#22b573", "#141414"];

export const getMap = (id: string) => MAPS.find((m) => m.id === id) ?? MAPS[0]!;
export const getDifficulty = (id: string) => DIFFICULTIES.find((d) => d.id === id) ?? DIFFICULTIES[1]!;
