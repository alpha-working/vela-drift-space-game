// HUD: resource readouts, mission log, objective line, and action buttons.

import { DISCOVERIES_TO_WIN } from './world.js';

export function createHud(els, actions) {
  els.scanBtn.addEventListener('click', () => actions.scan());
  els.actBtn.addEventListener('click', () => actions.act());
  els.launchBtn.addEventListener('click', () => actions.launch());
  els.restartBtn.addEventListener('click', () => actions.restart());

  let lastLogKey = '';

  function bar(el, value) {
    el.style.width = `${Math.max(0, Math.min(100, value))}%`;
    el.classList.toggle('low', value < 28);
  }

  return {
    update(state) {
      const { mission, objectiveText, actLabel } = state;
      els.fuelNum.textContent = Math.round(mission.fuel);
      els.hullNum.textContent = Math.round(mission.hull);
      els.samplesNum.textContent = mission.samples;
      els.chartNum.textContent = `${mission.discoveries}/${DISCOVERIES_TO_WIN}`;
      const sols = Math.max(0, mission.timeLeft / 20);
      els.solNum.textContent = sols.toFixed(1);
      bar(els.fuelBar, mission.fuel);
      bar(els.hullBar, mission.hull);
      els.objective.textContent = objectiveText;
      els.actBtn.textContent = actLabel;
      els.actBtn.disabled = !actLabel.startsWith('Survey') && !actLabel.startsWith('Dock');
      els.scanBtn.disabled = mission.scanCooldown > 0 || mission.fuel < 2;
      els.scanBtn.textContent = mission.scanCooldown > 0 ? `SCAN ${mission.scanCooldown.toFixed(0)}` : 'SCAN';

      const key = mission.log.map((e) => e.text).join('|');
      if (key !== lastLogKey) {
        lastLogKey = key;
        els.log.innerHTML = mission.log
          .map((e) => `<div class="log-line ${e.tone}">${e.text}</div>`)
          .join('');
      }

      els.titleOverlay.classList.toggle('show', mission.phase === 'title');
      const ended = mission.phase === 'won' || mission.phase === 'lost';
      els.endOverlay.classList.toggle('show', ended);
      if (ended) {
        els.endTitle.textContent = mission.phase === 'won' ? 'CHART COMPLETE' : 'MISSION LOST';
        els.endText.textContent = mission.result || '';
        els.endStats.textContent = `Discoveries ${mission.discoveries} · Samples ${mission.samples} · Hull ${Math.round(mission.hull)}`;
      }
    },
  };
}
