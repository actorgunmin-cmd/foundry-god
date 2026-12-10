import { hash2 } from './archLayout.js';
import { ARCH_STATE } from './archBus.js';

function noise(t, seed) {
  const i = Math.floor(t), f = t - i;
  const blend = f * f * f * (f * (6 * f - 15) + 10);
  return hash2(i, seed) * (1 - blend) + hash2(i + 1, seed) * blend;
}

export function updateWind(t) {
  const wind = ARCH_STATE.sim.wind;
  wind.dirRad = (noise(t / 60, 11) - 0.5) * 2 * Math.PI;
  wind.speed = 0.15 + 0.7 * noise(t / 60, 12) + 0.15 * noise(t / 12, 13);
  wind.gust = noise(t / 7, 14) * wind.speed;
}
