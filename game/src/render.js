// Canvas renderer: layered nebula, parallax stars, planets as places,
// the ship silhouette, scan rings, and objective guidance.

import { WORLD_H, WORLD_W, mulberry32 } from './world.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;

function makeNebula() {
  const c = document.createElement('canvas');
  c.width = WORLD_W;
  c.height = WORLD_H;
  const g = c.getContext('2d');
  const rng = mulberry32(77123);
  g.fillStyle = '#050914';
  g.fillRect(0, 0, WORLD_W, WORLD_H);
  const hues = [222, 262, 318, 199, 172, 38];
  for (let i = 0; i < 46; i++) {
    const x = rng() * WORLD_W;
    const y = rng() * WORLD_H;
    const r = 160 + rng() * 420;
    const hue = hues[Math.floor(rng() * hues.length)];
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, `hsla(${hue}, 72%, 34%, 0.20)`);
    grad.addColorStop(0.55, `hsla(${hue}, 68%, 22%, 0.09)`);
    grad.addColorStop(1, 'hsla(220, 60%, 8%, 0)');
    g.fillStyle = grad;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  return c;
}

function makeStars() {
  const rng = mulberry32(4451);
  const layers = [];
  for (const [count, size, alpha] of [[340, 1, 0.5], [220, 1.6, 0.75], [110, 2.4, 1]]) {
    const stars = [];
    for (let i = 0; i < count; i++) {
      stars.push({ x: rng() * WORLD_W, y: rng() * WORLD_H, s: size * (0.6 + rng() * 0.8), a: alpha * (0.5 + rng() * 0.5), warm: rng() > 0.8 });
    }
    layers.push(stars);
  }
  return layers;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const nebula = makeNebula();
  const starLayers = makeStars();
  let scanPulse = null;

  function camera(ship) {
    return {
      x: Math.max(0, Math.min(WORLD_W - VIEW_W, ship.x - VIEW_W / 2)),
      y: Math.max(0, Math.min(WORLD_H - VIEW_H, ship.y - VIEW_H / 2)),
    };
  }

  function drawPlanet(g, site, t) {
    const { x, y, r, hue } = site;
    const glow = g.createRadialGradient(x, y, r * 0.6, x, y, r * 1.9);
    glow.addColorStop(0, `hsla(${hue}, 85%, 62%, 0.28)`);
    glow.addColorStop(1, `hsla(${hue}, 85%, 62%, 0)`);
    g.fillStyle = glow;
    g.beginPath();
    g.arc(x, y, r * 1.9, 0, Math.PI * 2);
    g.fill();

    if (site.kind === 'ringed') {
      g.save();
      g.translate(x, y);
      g.rotate(-0.32);
      g.strokeStyle = `hsla(${hue}, 70%, 78%, 0.55)`;
      g.lineWidth = r * 0.16;
      g.beginPath();
      g.ellipse(0, 0, r * 1.85, r * 0.52, 0, Math.PI * 0.08, Math.PI * 0.92);
      g.stroke();
      g.restore();
    }

    const body = g.createRadialGradient(x - r * 0.42, y - r * 0.42, r * 0.12, x, y, r * 1.08);
    body.addColorStop(0, `hsl(${hue}, 78%, 74%)`);
    body.addColorStop(0.45, `hsl(${hue}, 66%, 52%)`);
    body.addColorStop(0.82, `hsl(${hue}, 58%, 30%)`);
    body.addColorStop(1, `hsl(${hue}, 52%, 18%)`);
    g.fillStyle = body;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();

    g.save();
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.clip();
    g.fillStyle = `hsla(${hue}, 70%, 84%, 0.16)`;
    for (let i = -2; i <= 2; i++) {
      g.beginPath();
      g.ellipse(x, y + i * r * 0.34 + Math.sin(t * 0.12 + i) * 2, r * 1.05, r * 0.11, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = 'rgba(2, 6, 18, 0.42)';
    g.beginPath();
    g.ellipse(x + r * 0.55, y + r * 0.18, r * 0.78, r * 1.02, 0.5, 0, Math.PI * 2);
    g.fill();
    g.restore();

    if (site.kind === 'ringed') {
      g.save();
      g.translate(x, y);
      g.rotate(-0.32);
      g.strokeStyle = `hsla(${hue}, 74%, 84%, 0.8)`;
      g.lineWidth = r * 0.13;
      g.beginPath();
      g.ellipse(0, 0, r * 1.85, r * 0.52, 0, Math.PI * 1.02, Math.PI * 1.96);
      g.stroke();
      g.restore();
    }
  }

  function drawSite(g, site, t, now) {
    if (site.kind === 'planet' || site.kind === 'ringed' || site.kind === 'nebula') {
      drawPlanet(g, site, t);
    } else if (site.kind === 'ruin') {
      g.save();
      g.translate(site.x, site.y);
      g.fillStyle = '#2a2118';
      g.beginPath();
      g.arc(0, 0, site.r, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = 'hsla(44, 80%, 70%, 0.9)';
      g.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        g.beginPath();
        g.arc(0, 0, site.r * (0.35 + i * 0.24), i * 1.1, i * 1.1 + 3.6);
        g.stroke();
      }
      g.fillStyle = 'hsla(44, 90%, 78%, 0.95)';
      g.beginPath();
      g.arc(0, 0, 5, 0, Math.PI * 2);
      g.fill();
      g.restore();
    } else if (site.kind === 'wreck') {
      g.save();
      g.translate(site.x, site.y);
      g.rotate(0.7);
      g.fillStyle = '#39424e';
      g.beginPath();
      g.moveTo(-34, 8); g.lineTo(10, -10); g.lineTo(36, 4); g.lineTo(8, 16); g.lineTo(-22, 18);
      g.closePath();
      g.fill();
      g.strokeStyle = 'hsla(150, 70%, 72%, 0.85)';
      g.lineWidth = 2;
      g.stroke();
      g.restore();
    } else if (site.kind === 'beacon') {
      const pulse = 0.5 + 0.5 * Math.sin(t * 2.2);
      g.strokeStyle = `hsla(96, 90%, 72%, ${0.35 + pulse * 0.4})`;
      g.lineWidth = 3;
      g.beginPath();
      g.arc(site.x, site.y, site.r * (0.8 + pulse * 0.35), 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = '#dfffc8';
      g.beginPath();
      g.arc(site.x, site.y, 7, 0, Math.PI * 2);
      g.fill();
    }

    const known = site.surveyed || (site.scanned && now < site.scanUntil);
    g.font = '600 15px "Segoe UI", system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillStyle = site.surveyed ? 'rgba(148, 233, 190, 0.95)' : 'rgba(226, 238, 255, 0.92)';
    g.fillText(site.surveyed ? `${site.name} ✓` : site.name, site.x, site.y + site.r + 24);
    if (known && !site.surveyed) {
      g.font = '500 12px "Segoe UI", system-ui, sans-serif';
      g.fillStyle = 'rgba(255, 209, 138, 0.95)';
      const bits = [`${site.samples} samples`];
      if (site.fuelCache) bits.push(`fuel +${site.fuelCache}`);
      g.fillText(bits.join(' · '), site.x, site.y + site.r + 42);
    }
  }

  function drawStation(g, station, t) {
    g.save();
    g.translate(station.x, station.y);
    g.strokeStyle = 'rgba(140, 220, 255, 0.9)';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(0, 0, station.r, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.arc(0, 0, station.r * 0.55, 0, Math.PI * 2);
    g.stroke();
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + t * 0.08;
      g.beginPath();
      g.moveTo(Math.cos(a) * station.r * 0.55, Math.sin(a) * station.r * 0.55);
      g.lineTo(Math.cos(a) * station.r, Math.sin(a) * station.r);
      g.stroke();
    }
    const blink = Math.sin(t * 3) > 0 ? 1 : 0.25;
    g.fillStyle = `rgba(120, 255, 196, ${blink})`;
    g.beginPath();
    g.arc(0, 0, 6, 0, Math.PI * 2);
    g.fill();
    g.restore();
    g.font = '600 15px "Segoe UI", system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillStyle = 'rgba(190, 235, 255, 0.95)';
    g.fillText(station.name, station.x, station.y + station.r + 24);
  }

  function drawShip(g, ship, t) {
    for (const p of ship.trail) {
      g.fillStyle = `rgba(110, 210, 255, ${Math.max(0, p.life) * 0.35})`;
      g.beginPath();
      g.arc(p.x, p.y, 3.2, 0, Math.PI * 2);
      g.fill();
    }
    g.save();
    g.translate(ship.x, ship.y);
    g.rotate(ship.angle);
    g.scale(1.75, 1.75);
    if (ship.thrusting) {
      const flame = 16 + Math.sin(t * 34) * 4 + (ship.boost ? 12 : 0);
      const grad = g.createLinearGradient(-12, 0, -12 - flame, 0);
      grad.addColorStop(0, 'rgba(255, 240, 190, 0.95)');
      grad.addColorStop(0.4, 'rgba(255, 160, 80, 0.8)');
      grad.addColorStop(1, 'rgba(255, 90, 60, 0)');
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(-11, -4.5);
      g.lineTo(-12 - flame, 0);
      g.lineTo(-11, 4.5);
      g.closePath();
      g.fill();
    }
    const hull = g.createLinearGradient(0, -12, 0, 12);
    hull.addColorStop(0, '#eef6ff');
    hull.addColorStop(0.5, '#9fb8cc');
    hull.addColorStop(1, '#5d7488');
    g.fillStyle = hull;
    g.beginPath();
    g.moveTo(20, 0);
    g.lineTo(4, -6);
    g.lineTo(-8, -13);
    g.lineTo(-13, -5);
    g.lineTo(-13, 5);
    g.lineTo(-8, 13);
    g.lineTo(4, 6);
    g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(20, 34, 48, 0.85)';
    g.lineWidth = 1.4;
    g.stroke();
    g.fillStyle = '#ffd166';
    g.beginPath();
    g.moveTo(4, -5); g.lineTo(-6, -11); g.lineTo(-9, -4); g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(4, 5); g.lineTo(-6, 11); g.lineTo(-9, 4); g.closePath();
    g.fill();
    g.fillStyle = '#7ee7ff';
    g.beginPath();
    g.ellipse(7, 0, 5.5, 3.2, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  function drawObjectiveArrow(g, ship, target, cam) {
    if (!target) return;
    const sx = target.x - cam.x;
    const sy = target.y - cam.y;
    if (sx > 40 && sx < VIEW_W - 40 && sy > 40 && sy < VIEW_H - 40) return;
    const cx = VIEW_W / 2;
    const cy = VIEW_H / 2;
    const ang = Math.atan2(sy - cy, sx - cx);
    const ex = cx + Math.cos(ang) * (VIEW_W / 2 - 46);
    const ey = cy + Math.sin(ang) * (VIEW_H / 2 - 46);
    g.save();
    g.translate(ex, ey);
    g.rotate(ang);
    g.fillStyle = 'rgba(255, 209, 102, 0.95)';
    g.beginPath();
    g.moveTo(14, 0); g.lineTo(-8, -8); g.lineTo(-4, 0); g.lineTo(-8, 8);
    g.closePath();
    g.fill();
    g.restore();
  }

  return {
    startScanPulse(x, y) {
      scanPulse = { x, y, r: 10, life: 1 };
    },
    draw(state, t, dt) {
      const { world, ship, mission, waypoint, objective } = state;
      const cam = camera(ship);
      ctx.fillStyle = '#050914';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.drawImage(nebula, cam.x, cam.y, VIEW_W, VIEW_H, 0, 0, VIEW_W, VIEW_H);
      starLayers.forEach((stars, li) => {
        const par = 0.35 + li * 0.22;
        for (const s of stars) {
          const x = s.x - cam.x * par;
          const y = s.y - cam.y * par;
          if (x < -4 || y < -4 || x > VIEW_W + 4 || y > VIEW_H + 4) continue;
          ctx.fillStyle = s.warm ? `rgba(255, 226, 170, ${s.a})` : `rgba(210, 232, 255, ${s.a})`;
          ctx.beginPath();
          ctx.arc(x, y, s.s, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      ctx.save();
      ctx.translate(-cam.x, -cam.y);

      for (const storm of world.storms) {
        ctx.save();
        ctx.translate(storm.x, storm.y);
        ctx.rotate(t * 0.25 * storm.spin);
        ctx.strokeStyle = 'rgba(255, 120, 160, 0.16)';
        ctx.lineWidth = 16;
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.arc(0, 0, storm.r * (0.45 + i * 0.22), i * 2.1, i * 2.1 + 2.4);
          ctx.stroke();
        }
        ctx.restore();
      }

      ctx.fillStyle = '#4a4238';
      for (const rock of world.asteroids) {
        ctx.save();
        ctx.translate(rock.x, rock.y);
        ctx.rotate(rock.rot + t * rock.drift * 0.02);
        ctx.beginPath();
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * Math.PI * 2;
          const rr = rock.r * (0.75 + ((i * 37) % 10) / 28);
          if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
          else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(200, 180, 150, 0.35)';
        ctx.stroke();
        ctx.restore();
      }

      drawStation(ctx, world.station, t);
      for (const site of world.sites) drawSite(ctx, site, t, mission.elapsed);

      if (waypoint) {
        ctx.strokeStyle = 'rgba(255, 209, 102, 0.9)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(waypoint.x, waypoint.y, 12 + Math.sin(t * 4) * 2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(waypoint.x - 18, waypoint.y);
        ctx.lineTo(waypoint.x + 18, waypoint.y);
        ctx.moveTo(waypoint.x, waypoint.y - 18);
        ctx.lineTo(waypoint.x, waypoint.y + 18);
        ctx.stroke();
      }

      if (scanPulse) {
        scanPulse.r += dt * 430;
        scanPulse.life -= dt * 0.5;
        ctx.strokeStyle = `rgba(126, 231, 255, ${Math.max(0, scanPulse.life) * 0.8})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(scanPulse.x, scanPulse.y, scanPulse.r, 0, Math.PI * 2);
        ctx.stroke();
        if (scanPulse.life <= 0) scanPulse = null;
      }

      if (mission.survey) {
        const s = mission.survey.site;
        ctx.strokeStyle = 'rgba(148, 233, 190, 0.95)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r + 16, -Math.PI / 2, -Math.PI / 2 + mission.survey.progress * Math.PI * 2);
        ctx.stroke();
      }

      drawShip(ctx, ship, t);
      ctx.restore();

      drawObjectiveArrow(ctx, ship, objective, cam);

      const vig = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.42, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.95);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(0,0,0,0.38)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    },
  };
}
