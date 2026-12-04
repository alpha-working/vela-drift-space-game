// Vela Drift world model: the chart, its sites, and the mission rules.
// Pure state and transitions only; rendering and input live elsewhere.

export const WORLD_W = 2600;
export const WORLD_H = 1800;
export const MISSION_SECONDS = 240;
export const DISCOVERIES_TO_WIN = 5;

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SITE_BLUEPRINTS = [
  { id: 'cinder', name: 'Cinder Reach', kind: 'planet', x: 640, y: 520, r: 54, hue: 18, samples: 2, fuelCache: 0, note: 'Basalt plains still warm from a young crust.' },
  { id: 'veyra', name: 'Veyra Shoals', kind: 'planet', x: 980, y: 1180, r: 62, hue: 199, samples: 2, fuelCache: 30, note: 'Ice shelves over a black, slow ocean.' },
  { id: 'crown', name: 'Hollow Crown', kind: 'ringed', x: 1420, y: 640, r: 72, hue: 262, samples: 3, fuelCache: 0, note: 'A ringed giant with a hollow echo in its bands.' },
  { id: 'pell', name: 'Pell Archive', kind: 'ruin', x: 1180, y: 300, r: 40, hue: 44, samples: 3, fuelCache: 0, beacon: true, note: 'Stone vaults older than the chart itself.' },
  { id: 'sable', name: 'Sable Drift', kind: 'nebula', x: 1780, y: 1120, r: 58, hue: 318, samples: 2, fuelCache: 0, note: 'Dark dust that drinks starlight and hull paint.' },
  { id: 'auric', name: 'Auric Deep', kind: 'planet', x: 2160, y: 460, r: 84, hue: 38, samples: 4, fuelCache: 0, note: 'A gold giant; its storms spell slow letters.' },
  { id: 'kestrel', name: 'Kestrel Wreck', kind: 'wreck', x: 760, y: 1460, r: 34, hue: 150, samples: 1, fuelCache: 45, note: 'A survey ship that never filed its last chart.' },
  { id: 'ion', name: 'Ion Garden', kind: 'planet', x: 1960, y: 1500, r: 56, hue: 172, samples: 3, fuelCache: 0, note: 'Crystal forests chiming in charged wind.' },
  { id: 'lantern', name: 'Far Lantern', kind: 'beacon', x: 2380, y: 980, r: 44, hue: 96, samples: 5, fuelCache: 20, note: 'The far light every chart leaves blank.' },
];

export function createWorld(seed = 20261204) {
  const rng = mulberry32(seed);
  const sites = SITE_BLUEPRINTS.map((s) => ({
    ...s,
    x: s.x + Math.round((rng() - 0.5) * 40),
    y: s.y + Math.round((rng() - 0.5) * 40),
    surveyed: false,
    scanned: false,
    scanUntil: 0,
  }));
  const storms = [
    { x: 1560, y: 900, r: 190, spin: 1 },
    { x: 2080, y: 760, r: 150, spin: -1 },
  ];
  const asteroids = [];
  for (let i = 0; i < 26; i++) {
    asteroids.push({
      x: 420 + rng() * 2050,
      y: 140 + rng() * 1520,
      r: 10 + rng() * 16,
      rot: rng() * Math.PI * 2,
      drift: (rng() - 0.5) * 6,
    });
  }
  return {
    station: { x: 300, y: 900, r: 46, name: 'Vela Station' },
    sites,
    storms,
    asteroids,
    beaconLit: false,
  };
}

export function createMission() {
  return {
    phase: 'title',
    timeLeft: MISSION_SECONDS,
    fuel: 100,
    hull: 100,
    samples: 0,
    discoveries: 0,
    log: [],
    scanCooldown: 0,
    survey: null,
    result: null,
  };
}

export function pushLog(mission, text, tone = 'info') {
  mission.log.push({ text, tone });
  if (mission.log.length > 9) mission.log.shift();
}

export function nearestSite(world, x, y, maxDist = Infinity) {
  let best = null;
  let bestD = maxDist;
  for (const s of world.sites) {
    const d = Math.hypot(s.x - x, s.y - y) - s.r;
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return best ? { site: best, dist: bestD } : null;
}

export function applySurvey(world, mission, site) {
  site.surveyed = true;
  mission.discoveries += 1;
  mission.samples += site.samples;
  const found = [`${site.name}: +${site.samples} samples`];
  if (site.fuelCache > 0) {
    mission.fuel = Math.min(100, mission.fuel + site.fuelCache);
    found.push(`fuel cache +${site.fuelCache}`);
  }
  if (site.beacon) {
    world.beaconLit = true;
    found.push('beacon lit: Far Lantern marked');
  }
  pushLog(mission, found.join(' · '), 'discovery');
  return found;
}

export function dockAtStation(world, mission) {
  mission.fuel = 100;
  let repaired = 0;
  while (mission.hull < 100 && mission.samples > 0) {
    mission.samples -= 1;
    repaired = Math.min(25, 100 - mission.hull);
    mission.hull += repaired;
  }
  if (mission.discoveries >= DISCOVERIES_TO_WIN) {
    mission.phase = 'won';
    mission.result = 'Chart complete. The Vela Drift is yours.';
    pushLog(mission, 'Docked. Chart accepted by Vela Station.', 'discovery');
  } else {
    pushLog(mission, `Docked: fuel full${repaired ? `, hull +${repaired}` : ''}. Chart ${mission.discoveries}/${DISCOVERIES_TO_WIN}.`, 'info');
  }
}

export function missionOutcome(mission, shipSpeed) {
  if (mission.phase === 'won' || mission.phase === 'lost') return mission.phase;
  if (mission.hull <= 0) {
    mission.phase = 'lost';
    mission.result = 'Hull breached. The drift keeps its secrets.';
  } else if (mission.timeLeft <= 0) {
    mission.phase = 'lost';
    mission.result = 'The sol window closed with the chart unfinished.';
  } else if (mission.fuel <= 0 && shipSpeed < 6) {
    mission.phase = 'lost';
    mission.result = 'Adrift on an empty tank, chart in hand.';
  }
  return mission.phase;
}
