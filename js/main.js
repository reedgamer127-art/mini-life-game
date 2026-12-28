import { SoundEngine } from './audio.js?v=3';
import { WorldEngine } from './world.js?v=3';
import { CompanionChat } from './chat.js?v=3';
import { UI } from './ui.js?v=3';
import { runLevel1 } from './levels/level1.js?v=3';
import { runLevel2 } from './levels/level2.js?v=3';
import { runLevel3 } from './levels/level3.js?v=3';
import { runLevel4 } from './levels/level4.js?v=3';

const sound = new SoundEngine();
window.__gameSound = sound;
const container = document.getElementById('game-container');
const world = new WorldEngine(container, sound);

new CompanionChat(() => ({
  chapter: document.getElementById('hud-chapter').textContent,
  target: world.targetLabel
}));

const titleScreen = document.getElementById('title-screen');
const hud = document.getElementById('hud');
const outroScreen = document.getElementById('outro-screen');

document.getElementById('btn-mute').addEventListener('click', (e) => {
  const muted = sound.toggleMute();
  e.target.textContent = muted ? '🔇' : '🔊';
});

function showOutro() {
  hud.classList.add('hidden');
  sound.stopAmbience();
  sound.playChime(523.25);
  outroScreen.classList.remove('hidden');
}

function startFromLevel(levelNum) {
  sound.init();
  titleScreen.classList.add('hidden');
  outroScreen.classList.add('hidden');
  hud.classList.remove('hidden');
  UI.setBudget(null);
  UI.setHandHold(false);

  const startL4 = () => runLevel4(world, sound, showOutro);
  const startL3 = () => runLevel3(world, sound, startL4);
  const startL2 = () => runLevel2(world, sound, startL3);
  const startL1 = () => runLevel1(world, sound, startL2);

  if (levelNum === 1) startL1();
  else if (levelNum === 2) startL2();
  else if (levelNum === 3) startL3();
  else if (levelNum === 4) startL4();
}

document.getElementById('btn-start-game').addEventListener('click', () => startFromLevel(1));

document.querySelectorAll('.btn-chapter').forEach((btn) => {
  btn.addEventListener('click', () => startFromLevel(Number(btn.dataset.level)));
});

document.getElementById('btn-replay').addEventListener('click', () => startFromLevel(1));
