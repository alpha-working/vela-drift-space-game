// Vela Drift entry point: mission flow, survey/scan/dock actions, and the loop.

import { DISCOVERIES_TO_WIN, applySurvey, createMission, createWorld, dockAtStation, missionOutcome, nearestSite, pushLog } from './world.js';
import { SURVEY_FUEL, SURVEY_SECONDS, createShip, runScan, shipSpeed, stepShip } from './ship.js';
import { VIEW_H, VIEW_W, createRenderer } from './render.js';
import { consumePresses, createInput } from './input.js';
import { createHud } from './hud.js';
import { playAlarm, playDiscovery, playDock, playScan, playSurvey } from './audio.js';

const canvas = document.getElementById('game');
const els = {
  fuelBar: document.getElementById('fuelBar'),
  hullBar: document.getElementById('hullBar'),
  fuelNum: document.getElementById('fuelNum'),
  hullNum: document.getElementById('hullNum'),
  samplesNum: document.getElementById('samplesNum'),
  chartNum: document.getElementById('chartNum'),
  solNum: document.getElementById('solNum'),
  objective: document.getElementById('objective'),
  log: document.getElementById('log'),
  scanBtn: document.getElementById('scanBtn'),
  actBtn: document.getElementById('actBtn'),
  launchBtn: document.getElementById('launchBtn'),
  restartBtn: document.getElementById('restartBtn'),
  titleOverlay: document.getElementById('titleOverlay'),
  endOverlay: document.getElementById('endOverlay'),
  endTitle: document.getElementById('endTitle'),
  endText: document.getElementById('endText'),
  endStats: document.getElementById('endStats'),
};

let world;
let mission;
let ship;
let waypoint = null;
let alarmAt = -10;

const renderer = createRenderer(canvas);
const input = createInput(canvas, (x, y) => {
  const cam = camera();
  waypoint = { x: x + cam.x, y: y + cam.y };
});
const hud = createHud(els, {
  scan: () => doScan(),
  act: () => doAct(),
  launch: () => startMission(),
  restart: () => reset(),
});

function camera() {
  return {
    x: Math.max(0, Math.min(2600 - VIEW_W, ship.x - VIEW_W / 2)),
    y: Math.max(0, Math.min(1800 - VIEW_H, ship.y - VIEW_H / 2)),
  };
}

function reset() {
  world = createWorld();
  mission = createMission();
  mission.elapsed = 0;
  ship = createShip(world.station.x + 90, world.station.y);
  waypoint = null;
  pushLog(mission, 'Undocked from Vela Station. Chart 5 discoveries.');
  pushLog(mission, 'Scan before you commit fuel to a long leg.');
}

function startMission() {
  if (mission.phase === 'title') mission.phase = 'playing';
}

function doScan() {
  if (mission.phase !== 'playing') return;
  const hits = runScan(world, mission, ship, mission.elapsed);
  renderer.startScanPulse(ship.x, ship.y);
  playScan();
  if (hits.length === 0) pushLog(mission, 'Scan: nothing answers in range.', 'warn');
  else pushLog(mission, `Scan: ${hits.map((s) => s.name).join(', ')} in range.`);
}

function nearStation() {
  return Math.hypot(ship.x - world.station.x, ship.y - world.station.y) < world.station.r + 60;
}

function doAct() {
  if (mission.phase !== 'playing' || mission.survey) return;
  if (nearStation()) {
    dockAtStation(world, mission);
    playDock();
    return;
  }
  const found = nearestSite(world, ship.x, ship.y, 90);
  if (found && !found.site.surveyed) {
    if (mission.fuel < SURVEY_FUEL) {
      pushLog(mission, 'Survey needs 4 fuel. Find a cache or dock.', 'warn');
      return;
    }
    mission.fuel -= SURVEY_FUEL;
    mission.survey = { site: found.site, progress: 0 };
    playSurvey();
    pushLog(mission, `Surveying ${found.site.name}...`);
  }
}

function objectiveTarget() {
  if (mission.discoveries >= DISCOVERIES_TO_WIN) return world.station;
  let best = null;
  let bestD = Infinity;
  for (const s of world.sites) {
    if (s.surveyed) continue;
    const d = Math.hypot(s.x - ship.x, s.y - ship.y);
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return best;
}

function objectiveText() {
  if (mission.phase === 'title') return 'Chart 5 discoveries, then dock at Vela Station.';
  if (mission.discoveries >= DISCOVERIES_TO_WIN) return 'Chart complete. Return and dock at Vela Station.';
  const target = objectiveTarget();
  if (!target) return 'Return to Vela Station.';
  const d = Math.round(Math.hypot(target.x - ship.x, target.y - ship.y));
  return `Nearest uncharted site: ${target.name}, ${d} km. Chart ${mission.discoveries}/${DISCOVERIES_TO_WIN}.`;
}

function actLabel() {
  if (mission.survey) return 'Surveying...';
  if (nearStation()) return 'Dock';
  const found = nearestSite(world, ship.x, ship.y, 90);
  if (found && !found.site.surveyed) return `Survey ${found.site.name}`;
  return 'Survey';
}

function stageScene(name) {
  if (name === 'cover') {
    mission.phase = 'playing';
    for (const id of ['cinder', 'veyra', 'pell']) {
      const site = world.sites.find((s) => s.id === id);
      applySurvey(world, mission, site);
    }
    const crown = world.sites.find((s) => s.id === 'crown');
    crown.scanned = true;
    crown.scanUntil = 999;
    ship.x = crown.x - 300;
    ship.y = crown.y + 150;
    ship.vx = 42;
    ship.vy = -12;
    ship.thrusting = true;
    for (let i = 0; i < 26; i++) {
      ship.trail.push({ x: ship.x - i * 7, y: ship.y + i * 2, life: 0.5 - i * 0.012 });
    }
    mission.fuel = 62;
    mission.hull = 88;
    mission.timeLeft = 151;
    waypoint = { x: crown.x, y: crown.y };
    renderer.startScanPulse(ship.x, ship.y);
  } else if (name === 'survey') {
    mission.phase = 'playing';
    for (const id of ['cinder', 'kestrel']) {
      const site = world.sites.find((s) => s.id === id);
      applySurvey(world, mission, site);
    }
    const pell = world.sites.find((s) => s.id === 'pell');
    pell.scanned = true;
    pell.scanUntil = 999;
    ship.x = pell.x + 86;
    ship.y = pell.y + 40;
    mission.survey = { site: pell, progress: 0.08 };
    mission.fuel = 74;
    mission.timeLeft = 178;
  } else if (name === 'end') {
    mission.phase = 'playing';
    for (const id of ['cinder', 'veyra', 'pell', 'crown', 'ion']) {
      const site = world.sites.find((s) => s.id === id);
      applySurvey(world, mission, site);
    }
    ship.x = world.station.x + 70;
    ship.y = world.station.y;
    mission.fuel = 41;
    mission.hull = 76;
    mission.timeLeft = 96;
    dockAtStation(world, mission);
  }
}

reset();
const scene = new URLSearchParams(window.location.search).get('scene');
if (scene) stageScene(scene);

let last = performance.now();
let acc = 0;
const STEP = 1 / 60;

function frame(nowMs) {
  const dt = Math.min(0.1, (nowMs - last) / 1000);
  last = nowMs;
  acc += dt;
  while (acc >= STEP) {
    acc -= STEP;
    if (mission.phase === 'playing') {
      mission.elapsed += STEP;
      mission.timeLeft -= STEP;
      mission.scanCooldown = Math.max(0, mission.scanCooldown - STEP);
      const presses = consumePresses(input);
      if (presses.scan) doScan();
      if (presses.act) doAct();
      if (scene === 'cover' && waypoint) {
        input.right = waypoint.x > ship.x + 30;
        input.left = waypoint.x < ship.x - 30;
        input.down = waypoint.y > ship.y + 30;
        input.up = waypoint.y < ship.y - 30;
        if (Math.floor(mission.elapsed / 2.4) !== Math.floor((mission.elapsed - STEP) / 2.4)) {
          renderer.startScanPulse(ship.x, ship.y);
        }
      }
      stepShip(ship, world, mission, input, STEP);
      if (mission.survey) {
        const s = mission.survey.site;
        const d = Math.hypot(s.x - ship.x, s.y - ship.y) - s.r;
        if (d > 130) {
          pushLog(mission, `Survey of ${s.name} broken off.`, 'warn');
          mission.survey = null;
        } else {
          mission.survey.progress += STEP / SURVEY_SECONDS;
          if (mission.survey.progress >= 1) {
            const site = mission.survey.site;
            mission.survey = null;
            applySurvey(world, mission, site);
            playDiscovery();
            if (mission.discoveries >= DISCOVERIES_TO_WIN) {
              pushLog(mission, 'Chart complete. Return to Vela Station.', 'discovery');
            }
          }
        }
      }
      if ((mission.hull < 30 || mission.fuel < 20) && mission.elapsed - alarmAt > 6) {
        alarmAt = mission.elapsed;
        playAlarm();
        pushLog(mission, mission.hull < 30 ? 'Warning: hull critical.' : 'Warning: fuel low.', 'warn');
      }
      missionOutcome(mission, shipSpeed(ship));
    }
  }
  renderer.draw({ world, ship, mission, waypoint, objective: objectiveTarget() }, nowMs / 1000, dt);
  hud.update({ mission, objectiveText: objectiveText(), actLabel: actLabel() });
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
