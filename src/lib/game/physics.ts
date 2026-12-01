// Pure car handling rules — no React/three.
export const MAX_SPEED = 62; // m/s (~223 km/h)
export const ACCEL = 26;
export const BRAKE = 45;
export const DRAG = 0.35;
export const OFFROAD_DRAG = 2.2;
export const TURN = 2.1;
export const BOOST_MULT = 1.25;

export type CarState = { x: number; z: number; heading: number; speed: number; steer: number };
export type Input = { throttle: number; brake: number; steer: number; boost: boolean };

export function stepCar(c: CarState, inp: Input, offroad: boolean, dt: number) {
  const max = MAX_SPEED * (inp.boost ? BOOST_MULT : 1) * (offroad ? 0.45 : 1);
  if (inp.throttle > 0) c.speed += ACCEL * inp.throttle * dt * (inp.boost ? 1.5 : 1);
  if (inp.brake > 0) c.speed -= (c.speed > 0 ? BRAKE : ACCEL * 0.6) * inp.brake * dt;
  c.speed *= Math.exp(-(offroad ? OFFROAD_DRAG : DRAG) * dt * (inp.throttle > 0 ? 0.3 : 1));
  if (c.speed > max) c.speed = Math.max(max, c.speed - 40 * dt);
  if (c.speed < -15) c.speed = -15;
  c.steer += (inp.steer - c.steer) * Math.min(1, dt * 8);
  const grip = Math.min(1, Math.abs(c.speed) / 8);
  c.heading -= c.steer * TURN * grip * dt * Math.sign(c.speed || 1) * (1 - Math.min(0.45, Math.abs(c.speed) / MAX_SPEED * 0.45));
  c.x += Math.sin(c.heading) * c.speed * dt;
  c.z += Math.cos(c.heading) * c.speed * dt;
}
