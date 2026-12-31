export type BossId = 'lisifu' | 'xiaohan';

export type BuffType = 'none' | 'fire' | 'ice';

export type GameMode =
  | 'full_raid'
  | 'drill_scream'
  | 'drill_moon'
  | 'drill_star'
  | 'drill_orb'
  | 'drill_poem'
  | 'xh_full_raid'
  | 'xh_drill_sandstorm'
  | 'xh_drill_slash'
  | 'xh_drill_boulder'
  | 'xh_drill_share'
  | 'xh_drill_chain'
  | 'xh_drill_arrow';

export type MechanicId =
  | 'idle'
  | 'ice_dance'
  | 'firefly_pickup'
  | 'scream'
  | 'screen_manipulate'
  | 'dual_pickup'
  | 'moon_wave'
  | 'candle_verify'
  | 'star_wave_1'
  | 'fan_wave'
  | 'star_wave_2'
  | 'orb_block_all'
  | 'orb_block_correct'
  | 'sleeve_dance'
  | 'poem_pickup'
  | 'poem_verify'
  | 'xh_arrow_rain'
  | 'xh_sandstorm'
  | 'xh_frenzy_slash'
  | 'xh_bathfire'
  | 'xh_apocalypse'
  | 'xh_boulder'
  | 'xh_share'
  | 'xh_chain'
  | 'xh_rainbow_arrow';

export interface CandleState {
  id: number; // 0..5 (0,1,2 = Right side; 3,4,5 = Left side)
  label: string; // e.g. "右1", "左1"
  side: 'right' | 'left';
  row: 0 | 1 | 2; // 0 = nearest painting screen (north), 2 = furthest (south)
  x: number;
  z: number;
  lit: boolean;
  targetLit: boolean;
  showCheck: boolean; // whether ✓/✗ is currently displayed
  hasVines: boolean;
  vineHp: number; // 0..100
  poemChar: string | null; // character granted when lit during poem phase
  poemClaimed: boolean;
}

export interface StarMark {
  targetId: string; // 'player' or ai id
  element: 'fire' | 'ice';
  radius: number;
}

export interface FanAttack {
  candleId: number;
  element: 'fire' | 'ice';
  angle: number;
}

export interface OrbLine {
  candleId: number;
  element: 'fire' | 'ice';
  blockedBy: string | null;
  mode: 'block_all' | 'block_correct';
}

export interface PickupCircle {
  id: string;
  element: 'fire' | 'ice';
  x: number;
  z: number;
  radius: number;
}

export interface PoemSlot {
  char: string;
  line: 0 | 1; // 0 = 天階夜色涼如水, 1 = 臥看牽牛織女星
  index: number; // 0..6
  x: number;
  z: number;
  isBlank: boolean;
  occupiedBy: string | null;
}

export interface PartyMemberState {
  id: string;
  name: string;
  role: 'T' | 'DPS' | 'H';
  isPlayer: boolean;
  hp: number;
  maxHp: number;
  buff: BuffType;
  poemChar: string | null;
  x: number;
  y: number;
  z: number;
  yaw: number;
  parrying: boolean;
  dashing: boolean;
  shielding?: boolean; // 蕭翰專屬技【御】
  mounted?: boolean;   // 蕭翰專屬技【疾】騎馬
}

export interface MistakeRecord {
  phase: string;
  reason: string;
  tip: string;
}

export interface OffscreenWrongMarker {
  candleId: number;
  screenX: number; // 0..1 viewport fraction
  screenY: number; // 0..1 viewport fraction
  angleDeg: number; // arrow pointing direction in degrees
}

export interface RaidSnapshot {
  bossId: BossId;
  bossName: string;
  running: boolean;
  paused: boolean;
  ended: boolean;
  victory: boolean;
  endReason: string;
  mode: GameMode;
  coachingEnabled: boolean;
  muted: boolean;

  chapterIndex: number;
  chapterTotal: number;
  chapterTitle: string;

  bossHp: number;
  bossMaxHp: number;
  bossShield: number;
  bossMaxShield: number;
  bossX: number;
  bossZ: number;

  raidHp: number;
  raidMaxHp: number;

  mechanicId: MechanicId;
  mechanicName: string;
  mechanicPrompt: string;
  mechanicSubPrompt: string;
  mechanicAccent: 'neutral' | 'fire' | 'ice' | 'danger' | 'gold';
  castProgress: number; // 0..1
  castRemaining: number; // seconds
  coachHint: string;

  candles: CandleState[];
  offscreenWrongs: OffscreenWrongMarker[];
  pickups: PickupCircle[];
  party: PartyMemberState[];
  player: PartyMemberState;

  interactHint: string | null;
  playerStarElement: 'none' | 'fire' | 'ice';
  dashCooldown: number;
  parryCooldown: number;
  attackCooldown: number;
  specialHoldProgress: number; // 0..1 while holding G to mount (疾)
  yuCooldown: number;          // 【御】cooldown
  jiCooldown: number;          // 【疾】cooldown
  yuRemaining: number;         // 【御】remaining shield duration
  yuDuration: number;          // 【御】max shield duration
  yuActive: boolean;
  jiActive: boolean;
  chainBroken?: boolean;
  bouldersRemaining?: number;
  arrowBlockProgress?: number; // 0..1 sustained front-facing 【御】 block progress in 長虹貫日

  overheadCamera: boolean;
  pointerLocked: boolean;
  mistakes: MistakeRecord[];
  perfectCount: number;
  elapsedTime: number;
}
