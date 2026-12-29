import './style.css';
import { BossId, GameMode } from './types';
import { RaidEngine } from './game/raidEngine';
import { RaidHud } from './ui/hud';
import { getLang } from './i18n';

// Sync initial document lang & title for ?lang=en or saved preference
if (getLang() === 'en') {
  document.documentElement.lang = 'en';
  document.title = "Gilded Wolf | Gilded Lament & Xiao Han — Hero's Realm Raid Trainer";
}

const canvasContainer = document.getElementById('canvas-container')!;
const hudRoot = document.getElementById('hud-root')!;

let engine!: RaidEngine;
let hud!: RaidHud;
let currentMode: GameMode = 'full_raid';

hud = new RaidHud(hudRoot, {
  onSelectBoss: (boss: BossId) => engine.setBoss(boss),
  onStartMode: (mode) => engine.startMode(mode),
  onResume: () => engine.setPaused(false),
  onRestart: () => {
    engine.setPaused(false);
    engine.startMode(currentMode);
  },
  onReturnToMenu: () => engine.returnToMenu(),
  onToggleCoaching: (enabled) => engine.setCoachingEnabled(enabled),
  onToggleMute: () => engine.toggleMute(),
  onLockPointer: () => engine.requestPointerLock(),
  onSetPaused: (paused) => engine.setPaused(paused),
});

engine = new RaidEngine(canvasContainer, {
  onSnapshot: (snap) => {
    currentMode = snap.mode;
    hud.update(snap);
  },
  onToast: (toast) => hud.pushToast(toast),
  onToggleCheatSheet: () => hud.toggleCheatSheet(),
  onToggleMenu: () => hud.toggleMenu(),
  onToggleRadar: () => hud.toggleRadar(),
});

// Support direct shareable drill/boss/tab URLs like ?boss=xiaohan&tab=guide or ?mode=xh_drill_slash
const params = new URLSearchParams(window.location.search);
const urlBoss = params.get('boss') as BossId | null;
const urlMode = params.get('mode') as GameMode | null;
const urlTab = params.get('tab');
const validModes: GameMode[] = [
  'full_raid',
  'drill_scream',
  'drill_moon',
  'drill_star',
  'drill_orb',
  'drill_poem',
  'xh_full_raid',
  'xh_drill_sandstorm',
  'xh_drill_slash',
  'xh_drill_boulder',
  'xh_drill_share',
  'xh_drill_chain',
  'xh_drill_arrow',
];

if (urlBoss === 'xiaohan' || urlBoss === 'lisifu') {
  hud.selectBoss(urlBoss);
}

if (urlMode && validModes.includes(urlMode)) {
  hud.closeModals();
  engine.startMode(urlMode);
} else if (urlTab === 'guide' || urlTab === 'leader' || urlTab === 'play') {
  hud.openTab(urlTab);
}

