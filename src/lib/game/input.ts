// Shared input state written by keyboard, touch buttons and phone tilt.
export const input = { up: false, down: false, left: false, right: false, boost: false, tilt: null as number | null, tiltOn: false };

const KEYS: Record<string, keyof typeof input> = {
  ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down",
  ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
  Space: "boost", ShiftLeft: "boost", ShiftRight: "boost",
};

export function bindKeyboard() {
  const on = (v: boolean) => (e: KeyboardEvent) => {
    const k = KEYS[e.code]; if (!k) return;
    e.preventDefault(); (input as Record<string, unknown>)[k] = v;
  };
  const d = on(true), u = on(false);
  window.addEventListener("keydown", d); window.addEventListener("keyup", u);
  return () => { window.removeEventListener("keydown", d); window.removeEventListener("keyup", u); };
}

function onOrient(e: DeviceOrientationEvent) {
  const angle = (screen.orientation?.angle ?? 0) as number;
  let v = 0;
  if (angle === 90) v = e.beta ?? 0; else if (angle === 270 || angle === -90) v = -(e.beta ?? 0); else v = e.gamma ?? 0;
  input.tilt = Math.max(-1, Math.min(1, v / 22));
}

export async function enableTilt(): Promise<boolean> {
  const DOE = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> };
  if (typeof DOE.requestPermission === "function") {
    const r = await DOE.requestPermission().catch(() => "denied");
    if (r !== "granted") return false;
  }
  window.addEventListener("deviceorientation", onOrient);
  input.tiltOn = true;
  return true;
}
export function disableTilt() { window.removeEventListener("deviceorientation", onOrient); input.tiltOn = false; input.tilt = null; }
export function resetInput() { input.up = input.down = input.left = input.right = input.boost = false; }
