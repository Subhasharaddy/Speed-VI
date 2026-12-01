let ctx: AudioContext | null = null, osc: OscillatorNode | null = null, osc2: OscillatorNode | null = null, gain: GainNode | null = null;
export function startEngine() {
  if (ctx) return;
  ctx = new AudioContext();
  gain = ctx.createGain(); gain.gain.value = 0.04;
  const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 900;
  osc = ctx.createOscillator(); osc.type = "sawtooth"; osc.frequency.value = 50;
  osc2 = ctx.createOscillator(); osc2.type = "square"; osc2.frequency.value = 25;
  osc.connect(f); osc2.connect(f); f.connect(gain); gain.connect(ctx.destination);
  osc.start(); osc2.start();
}
export function setEngine(speedRatio: number) {
  if (!ctx || !osc || !osc2) return;
  const fr = 45 + Math.abs(speedRatio) * 160;
  osc.frequency.setTargetAtTime(fr, ctx.currentTime, 0.05);
  osc2.frequency.setTargetAtTime(fr / 2, ctx.currentTime, 0.05);
}
export function stopEngine() { ctx?.close(); ctx = osc = osc2 = gain = null; }
