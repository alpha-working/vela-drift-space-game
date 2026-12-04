// Ship flight model: thrust, drift, storm push, and asteroid contact.
// Pure math over plain state so the smoke test can fly it headlessly.

import { WORLD_H, WORLD_W } from './world.js';

export const THRUST_ACCEL = 138;
export const BOOST_MULT = 1.7;
export const FUEL_PER_SECOND = 3.1;
export const SURVEY_SECONDS = 2.4;
export const SURVEY_FUEL = 3;
export const SCAN_FUEL = 2;
export const SCAN_RANGE = 540;

export function createShip(x, y) {
  return { x, y, vx: 0, vy: 0, angle: 0, thrusting: false, boost: false, trail: [] };
}

export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

export function stepShip(ship, world, mission, input, dt) {
  const ax = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const ay = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const mag = Math.hypot(ax, ay);
  ship.thrusting = mag > 0 && mission.fuel > 0;
  ship.boost = ship.thrusting && input.boost;
  if (ship.thrusting) {
    const accel = THRUST_ACCEL * (ship.boost ? BOOST_MULT : 1);
    ship.vx += (ax / mag) * accel * dt;
    ship.vy += (ay / mag) * accel * dt;
    ship.angle = Math.atan2(ay, ax);
    mission.fuel = Math.max(0, mission.fuel - FUEL_PER_SECOND * (ship.boost ? 1.9 : 1) * dt);
  }
  if (shipSpeed(ship) > 4) ship.angle = Math.atan2(ship.vy, ship.vx);

  for (const storm of world.storms) {
    const dx = ship.x - storm.x;
    const dy = ship.y - storm.y;
    const d = Math.hypot(dx, dy);
    if (d < storm.r && d > 1) {
      const swirl = 46 * (1 - d / storm.r);
      ship.vx += (-dy / d) * swirl * storm.spin * dt;
      ship.vy += (dx / d) * swirl * storm.spin * dt;
      mission.hull = Math.max(0, mission.hull - 3.2 * dt);
    }
  }

  const drag = Math.pow(0.66, dt);
  ship.vx *= drag;
  ship.vy *= drag;
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(24, Math.min(WORLD_W - 24, ship.x));
  ship.y = Math.max(24, Math.min(WORLD_H - 24, ship.y));

  for (const rock of world.asteroids) {
    const dx = ship.x - rock.x;
    const dy = ship.y - rock.y;
    const d = Math.hypot(dx, dy);
    const min = rock.r + 12;
    if (d < min && d > 0.01) {
      ship.x = rock.x + (dx / d) * min;
      ship.y = rock.y + (dy / d) * min;
      const impact = shipSpeed(ship);
      ship.vx = (dx / d) * impact * 0.45;
      ship.vy = (dy / d) * impact * 0.45;
      if (impact > 60) mission.hull = Math.max(0, mission.hull - (impact - 60) * 0.08);
    }
  }

  ship.trail.push({ x: ship.x, y: ship.y, life: ship.thrusting ? 0.5 : 0.22 });
  if (ship.trail.length > 42) ship.trail.shift();
  for (const p of ship.trail) p.life -= dt;
  ship.trail = ship.trail.filter((p) => p.life > 0);
}

export function runScan(world, mission, ship, now) {
  if (mission.scanCooldown > 0 || mission.fuel < SCAN_FUEL) return [];
  mission.fuel -= SCAN_FUEL;
  mission.scanCooldown = 3;
  const hits = [];
  for (const site of world.sites) {
    const d = Math.hypot(site.x - ship.x, site.y - ship.y);
    if (d <= SCAN_RANGE + site.r) {
      site.scanned = true;
      site.scanUntil = now + 20;
      hits.push(site);
    }
  }
  return hits;
}
