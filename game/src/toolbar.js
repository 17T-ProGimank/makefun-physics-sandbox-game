// Spanwright — toolbar: the DOM bar above the canvas. Part buttons, budget,
// score, level tabs and the big PLAY / STOP control, all wired to the game.
// Round 2: the level's challenge also shows as a prominent one-line mission
// label under the toolbar, so the goal is readable at a glance in every shot.
import { COSTS, PART_KEYS, PART_NAMES } from './config.js';
import { LEVELS } from './levels.js';

const KEY_SHORTCUTS = { 1: 'beam', 2: 'block', 3: 'wheel', 4: 'rope', 5: 'balloon', 6: 'thruster', 7: 'ball' };

export function buildToolbar(game, callbacks) {
  const bar = document.getElementById('toolbar');
  bar.innerHTML = '';

  const brand = document.createElement('div');
  brand.className = 'brand';
  brand.innerHTML = '<strong>SPANWRIGHT</strong><span>build it · break it · fly it</span>';
  bar.appendChild(brand);

  const partsBox = document.createElement('div');
  partsBox.className = 'parts';
  for (const key of PART_KEYS) {
    const button = document.createElement('button');
    button.className = 'part';
    button.dataset.part = key;
    button.innerHTML = `<span class="swatch swatch-${key}"></span>${PART_NAMES[key]}<em>${COSTS[key]} pt</em>`;
    button.addEventListener('click', () => callbacks.selectPart(key));
    partsBox.appendChild(button);
  }
  const erase = document.createElement('button');
  erase.className = 'part erase';
  erase.dataset.part = 'erase';
  erase.textContent = '✕ Eraser';
  erase.addEventListener('click', () => callbacks.selectPart('erase'));
  partsBox.appendChild(erase);
  bar.appendChild(partsBox);

  const controls = document.createElement('div');
  controls.className = 'controls';
  const play = document.createElement('button');
  play.id = 'playButton';
  play.className = 'play';
  play.textContent = '▶ TEST IT';
  play.addEventListener('click', callbacks.toggleTest);
  controls.appendChild(play);
  const undo = document.createElement('button');
  undo.className = 'mini';
  undo.textContent = '↩ Undo';
  undo.addEventListener('click', callbacks.undo);
  controls.appendChild(undo);
  const clear = document.createElement('button');
  clear.className = 'mini';
  clear.textContent = 'Clear';
  clear.addEventListener('click', callbacks.clearBuild);
  controls.appendChild(clear);
  const sound = document.createElement('button');
  sound.className = 'mini';
  sound.textContent = '♪ Sound';
  sound.addEventListener('click', callbacks.toggleSound);
  controls.appendChild(sound);
  bar.appendChild(controls);

  const stats = document.createElement('div');
  stats.className = 'stats';
  stats.innerHTML = `
    <div><label>LEVEL</label><strong id="statLevel">—</strong></div>
    <div><label>GOAL</label><strong id="statGoal">—</strong></div>
    <div><label>BUDGET</label><strong id="statBudget">—</strong></div>
    <div><label>SCORE</label><strong id="statScore">0</strong></div>
    <div><label>STARS</label><strong id="statStars">☆☆☆</strong></div>`;
  bar.appendChild(stats);

  const tabs = document.createElement('div');
  tabs.className = 'levels';
  for (const level of LEVELS) {
    const tab = document.createElement('button');
    tab.className = 'level-tab';
    tab.dataset.level = level.id;
    tab.textContent = level.name;
    tab.title = level.short;
    tab.addEventListener('click', () => callbacks.selectLevel(level.id));
    tabs.appendChild(tab);
  }
  document.getElementById('levelTabs').appendChild(tabs);
  return { play };
}

export function refreshToolbar(game) {
  for (const button of document.querySelectorAll('.part')) {
    button.classList.toggle('selected', button.dataset.part === game.selectedPart);
  }
  for (const tab of document.querySelectorAll('.level-tab')) {
    tab.classList.toggle('selected', tab.dataset.level === game.level.id);
  }
  const play = document.getElementById('playButton');
  if (play) play.textContent = game.mode === 'test' ? '■ STOP' : '▶ TEST IT';
  const set = (id, text) => {
    const element = document.getElementById(id);
    if (element) element.textContent = text;
  };
  set('statLevel', game.level.name);
  set('statGoal', game.level.goal);
  set('statBudget', `${game.spent} / ${game.level.budget} pts`);
  set('statScore', String(game.score));
  set('statStars', '★'.repeat(game.stars) + '☆'.repeat(3 - game.stars));
  const mission = document.getElementById('mission');
  if (mission) mission.textContent = `🎯 MISSION — ${game.level.goal}`;
  const hint = document.getElementById('hint');
  if (hint) {
    hint.textContent = game.mode === 'test'
      ? 'Testing… watch it stand, roll, fly — or snap. STOP to rebuild.'
      : `${game.level.short} Drag with the mouse to place beams and ropes; click to drop other parts. Space = test, Z = undo.`;
  }
}

export function keyForPart(event) {
  return KEY_SHORTCUTS[event.key] || null;
}
