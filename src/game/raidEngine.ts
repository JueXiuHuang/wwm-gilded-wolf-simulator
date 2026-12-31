import * as THREE from 'three';
import {
  BossId,
  BuffType,
  CandleState,
  FanAttack,
  GameMode,
  MechanicId,
  MistakeRecord,
  OffscreenWrongMarker,
  OrbLine,
  PartyMemberState,
  PickupCircle,
  PoemSlot,
  RaidSnapshot,
  StarMark,
} from '../types';
import { AI_PROFILES, ARENA_RADIUS, CANDLE_LAYOUT, POEM_PAIRS } from './constants';
import { ArenaScene } from './arena';
import { BossVisual, CharacterVisual } from './characters';
import { VfxManager } from './vfx';
import {
  ArrowLane,
  BoulderVisual,
  ShareCircle,
  XiaoHanArena,
  XiaoHanBossVisual,
  XiaoHanVfx,
} from './xiaohanScene';
import { PlayerController } from './playerController';
import { AiManager } from './aiManager';
import { sound } from '../audio';
import { getLang, onLangChange, t } from '../i18n';
import { trEngine } from './enEngineStrings';

export interface ToastMessage {
  text: string;
  tone: 'info' | 'good' | 'warn' | 'bad';
}

interface TimelineStep {
  chapterIndex: number;
  chapterTitle: string;
  mechanicId: MechanicId;
  name: string;
  prompt: string;
  subPrompt: string;
  accent: 'neutral' | 'fire' | 'ice' | 'danger' | 'gold';
  duration: number;
  coachHint: string;
  onStart: () => void;
  onTick?: (dt: number, progress: number) => void;
  onResolve: () => void;
}

export class RaidEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;

  private arena: ArenaScene;
  private bossVis: BossVisual;
  private vfx: VfxManager;
  private xhArena: XiaoHanArena;
  private xhBossVis: XiaoHanBossVisual;
  private xhVfx: XiaoHanVfx;
  private hemiLight: THREE.HemisphereLight;
  private mainDirLight: THREE.DirectionalLight;
  private charVisuals = new Map<string, CharacterVisual>();
  private controller: PlayerController;
  private aiManager = new AiManager();

  private activeBoss: BossId = 'lisifu';
  private xhBoulders: BoulderVisual[] = [];
  private xhShareCircles: ShareCircle[] = [];
  private xhArrowLanes: ArrowLane[] = [];
  private xhChainPartnerId: string | null = null;
  private xhChainBroken = false;
  private xhFireBurnCooldown = 0;
  private xhBathFireSafeGap = 14;
  private xhSandstormPullWarned = false;
  private xhArrowBlockedDuration = 0;
  private xhArrowPlayerSuccess = false;
  private xhArrowBackWarnCooldown = 0;
  private xhArrowTickTimer = 0;
  private xhChainTickCooldown = 0;
  private lastCountdownSec = 99;
  private xhPlayerMarkedForArrowRain = false;
  private sleeveVineTimer = 0;
  private sleeveShieldBrokenNotified = false;

  private bossX = 0;
  private bossZ = 0;
  private bossTargetX = 0;
  private bossTargetZ = 0;
  private bossHp = 10000;
  private bossMaxHp = 10000;
  private bossShield = 0;
  private bossMaxShield = 1100;

  private raidHp = 100;
  private raidMaxHp = 100;

  private candles: CandleState[] = [];
  private party: PartyMemberState[] = [];
  private player!: PartyMemberState;

  private pickups: PickupCircle[] = [];
  private starMarks: StarMark[] = [];
  private fanAttacks: FanAttack[] = [];
  private orbLines: OrbLine[] = [];
  private poemSlots: PoemSlot[] = [];
  private activePoemPair: readonly [string, string] = POEM_PAIRS[0];

  private mode: GameMode = 'full_raid';
  private running = false;
  private paused = false;
  private ended = false;
  private victory = false;
  private endReason = '';
  public coachingEnabled = true;

  private timeline: TimelineStep[] = [];
  private stepIdx = -1;
  private stepElapsed = 0;
  private totalChapters = 5;
  private currentStep: TimelineStep | null = null;
  private poemHoldCompleteTimer = 0;

  private mistakes: MistakeRecord[] = [];
  private perfectCount = 0;
  private elapsedTime = 0;
  private screenMode: 'candles' | 'poem' | 'idle' = 'idle';

  private rafId = 0;
  private lastFrameTime = 0;

  private onSnapshot: (snap: RaidSnapshot) => void;
  private onToast: (toast: ToastMessage) => void;
  private onToggleCheatSheet: () => void;
  private onToggleMenu: () => void;
  private onToggleRadar: () => void;

  constructor(
    container: HTMLElement,
    callbacks: {
      onSnapshot: (snap: RaidSnapshot) => void;
      onToast: (toast: ToastMessage) => void;
      onToggleCheatSheet: () => void;
      onToggleMenu: () => void;
      onToggleRadar: () => void;
    }
  ) {
    this.container = container;
    this.onSnapshot = callbacks.onSnapshot;
    this.onToast = callbacks.onToast;
    this.onToggleCheatSheet = callbacks.onToggleCheatSheet;
    this.onToggleMenu = callbacks.onToggleMenu;
    this.onToggleRadar = callbacks.onToggleRadar;

    // Three.js Renderer
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    container.appendChild(this.renderer.domElement);

    // Scene & Fog
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x051019);
    this.scene.fog = new THREE.FogExp2(0x061522, 0.0175);

    // Camera (wide 60° FOV for clear arena awareness)
    this.camera = new THREE.PerspectiveCamera(
      60,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.2,
      180
    );

    // Lights
    this.hemiLight = new THREE.HemisphereLight(0x88d4f2, 0x0c2130, 0.95);
    this.scene.add(this.hemiLight);

    this.mainDirLight = new THREE.DirectionalLight(0xcbefff, 1.35);
    this.mainDirLight.position.set(12, 28, -22);
    this.scene.add(this.mainDirLight);

    const rimDir = new THREE.DirectionalLight(0x3ba8cc, 0.6);
    rimDir.position.set(-18, 12, 18);
    this.scene.add(rimDir);

    // Boss 1 World Objects (離思賦)
    this.arena = new ArenaScene();
    this.scene.add(this.arena.group);

    this.bossVis = new BossVisual();
    this.scene.add(this.bossVis.group);

    this.vfx = new VfxManager();
    this.scene.add(this.vfx.group);

    // Boss 2 World Objects (蕭翰)
    this.xhArena = new XiaoHanArena();
    this.xhArena.group.visible = false;
    this.scene.add(this.xhArena.group);

    this.xhBossVis = new XiaoHanBossVisual();
    this.xhBossVis.group.visible = false;
    this.scene.add(this.xhBossVis.group);

    this.xhVfx = new XiaoHanVfx();
    this.xhVfx.group.visible = false;
    this.scene.add(this.xhVfx.group);

    this.initEntities();

    this.controller = new PlayerController(this.renderer.domElement, {
      onInteract: () => this.handlePlayerInteract(),
      onAttack: () => this.handlePlayerAttack(),
      onParry: () => this.handlePlayerParry(),
      onSpecialYu: () => this.handleSpecialYu(),
      onSpecialJi: () => this.handleSpecialJi(),
      onJumpSplash: (x, z) =>
        this.vfx.spawnShockwave(x, z, this.activeBoss === 'xiaohan' ? 0xff9b38 : 0x8beeff, 2.2, 0.35),
      onToggleCheatSheet: () => this.onToggleCheatSheet(),
      onToggleCoachingHotkey: () => {
        this.setCoachingEnabled(!this.coachingEnabled);
        this.onToast({
          text: t(
            `口訣提示已${this.coachingEnabled ? '開啟' : '關閉'}（按 H 隨時切換）`,
            `Coach hints ${this.coachingEnabled ? 'ON' : 'OFF'} (Press H to toggle)`
          ),
          tone: 'info',
        });
      },
      onToggleRadarHotkey: () => this.onToggleRadar(),
      onRestart: () => {
        if (this.running || this.ended) {
          this.startMode(this.mode);
        }
      },
      onToggleMenu: () => this.onToggleMenu(),
    });

    window.addEventListener('resize', () => this.handleResize());
    onLangChange(() => this.emitSnapshot());

    this.lastFrameTime = performance.now();
    this.emitSnapshot();
    this.loop(this.lastFrameTime);
  }

  private initEntities() {
    // 6 Candles
    this.candles = CANDLE_LAYOUT.map((c) => ({
      ...c,
      lit: true,
      targetLit: true,
      showCheck: false,
      hasVines: false,
      vineHp: 0,
      poemChar: null,
      poemClaimed: false,
    }));

    // Party: Player + 9 AI
    this.party = [];
    this.charVisuals.forEach((v) => this.scene.remove(v.group));
    this.charVisuals.clear();

    this.player = {
      id: 'player',
      name: '少俠（你）',
      role: 'DPS',
      isPlayer: true,
      hp: 100,
      maxHp: 100,
      buff: 'none',
      poemChar: null,
      x: 0,
      y: 0,
      z: 14.5,
      yaw: Math.PI,
      parrying: false,
      dashing: false,
    };
    this.party.push(this.player);

    const playerVis = new CharacterVisual(true, this.player.name, {
      robeColor: 0xcfe4f0,
      accentColor: 0x3b7899,
      weapon: 'spear',
    });
    this.charVisuals.set(this.player.id, playerVis);
    this.scene.add(playerVis.group);

    AI_PROFILES.forEach((p, idx) => {
      const angle = (idx / AI_PROFILES.length) * Math.PI * 2;
      const ai: PartyMemberState = {
        id: `ai_${idx}`,
        name: p.name,
        role: p.role,
        isPlayer: false,
        hp: 100,
        maxHp: 100,
        buff: 'none',
        poemChar: null,
        x: Math.cos(angle) * 6.5,
        y: 0,
        z: this.bossZ + Math.sin(angle) * 6.5,
        yaw: 0,
        parrying: false,
        dashing: false,
      };
      this.party.push(ai);
      const vis = new CharacterVisual(false, ai.name, {
        robeColor: p.color,
        accentColor: p.accentColor,
        weapon: p.weapon,
        hat: p.hat,
      });
      this.charVisuals.set(ai.id, vis);
      this.scene.add(vis.group);
    });

    this.aiManager.init(this.party);
  }

  public setBoss(bossId: BossId) {
    if (this.activeBoss === bossId && !this.running) return;
    this.activeBoss = bossId;
    const isXh = bossId === 'xiaohan';

    this.arena.group.visible = !isXh;
    this.bossVis.group.visible = !isXh;
    this.vfx.clearAllMechanics();
    this.vfx.group.visible = true;

    this.xhArena.group.visible = isXh;
    this.xhBossVis.group.visible = isXh;
    this.xhVfx.group.visible = isXh;

    this.controller.specialGMode = isXh;

    if (isXh) {
      // Warm smoky amber-dusk desert atmosphere matching source 2 & source 3!
      this.scene.background = new THREE.Color(0x3a2014);
      this.scene.fog = new THREE.FogExp2(0x4a2818, 0.0115);
      this.hemiLight.color.setHex(0xffc994);
      this.hemiLight.groundColor.setHex(0x472312);
      this.mainDirLight.color.setHex(0xffd6a6);
    } else {
      this.scene.background = new THREE.Color(0x051019);
      this.scene.fog = new THREE.FogExp2(0x061522, 0.0175);
      this.hemiLight.color.setHex(0x88d4f2);
      this.hemiLight.groundColor.setHex(0x0c2130);
      this.mainDirLight.color.setHex(0xcbefff);
    }

    if (this.running || this.ended) {
      this.returnToMenu();
    } else {
      this.emitSnapshot();
    }
  }

  public startMode(mode: GameMode) {
    sound.unlock();
    const isXhMode = mode.startsWith('xh_');
    this.setBoss(isXhMode ? 'xiaohan' : 'lisifu');

    this.mode = mode;
    this.running = true;
    this.paused = false;
    this.ended = false;
    this.victory = false;
    this.endReason = '';
    this.bossHp = this.bossMaxHp;
    this.bossShield = 0;
    this.bossX = 0;
    this.bossZ = 0;
    this.bossTargetX = 0;
    this.bossTargetZ = 0;
    this.raidHp = this.raidMaxHp;
    this.mistakes = [];
    this.perfectCount = 0;
    this.elapsedTime = 0;
    this.screenMode = 'idle';
    this.poemHoldCompleteTimer = 0;

    // Reset Xiao Han transient state
    this.xhBoulders = [];
    this.xhShareCircles = [];
    this.xhArrowLanes = [];
    this.xhChainPartnerId = null;
    this.xhChainBroken = false;
    this.xhFireBurnCooldown = 0;
    this.xhArrowBlockedDuration = 0;
    this.xhArrowPlayerSuccess = false;
    this.xhPlayerMarkedForArrowRain = false;
    this.xhVfx.clearAll();

    // Reset entities
    this.player.x = 0;
    this.player.y = 0;
    this.player.z = 14.5;
    this.player.yaw = Math.PI;
    this.player.buff = 'none';
    this.player.poemChar = null;
    this.player.parrying = false;
    this.player.shielding = false;
    this.player.mounted = false;
    this.controller.resetCamera();
    this.controller.specialGMode = isXhMode;
    this.controller.setActive(true);
    this.controller.requestPointerLock();

    this.party.forEach((m, idx) => {
      m.hp = 100;
      m.buff = 'none';
      m.poemChar = null;
      m.parrying = false;
      m.shielding = false;
      m.mounted = false;
      if (!m.isPlayer) {
        const a = (idx / 9) * Math.PI * 2;
        m.x = Math.cos(a) * 6.5;
        m.z = this.bossZ + Math.sin(a) * 6.5;
      }
    });

    this.candles.forEach((c) => {
      c.lit = true;
      c.targetLit = true;
      c.showCheck = false;
      c.hasVines = false;
      c.vineHp = 0;
      c.poemChar = null;
      c.poemClaimed = false;
    });

    this.vfx.clearAllMechanics();
    this.aiManager.resetLocks();
    this.pickups = [];
    this.starMarks = [];
    this.fanAttacks = [];
    this.orbLines = [];
    this.poemSlots = [];

    this.timeline = isXhMode ? this.buildXiaoHanTimeline(mode) : this.buildTimeline(mode);
    this.totalChapters = mode === 'full_raid' ? 5 : mode === 'xh_full_raid' ? 6 : 1;
    this.stepIdx = -1;
    this.advanceStep();
    this.emitSnapshot();
  }

  public setPaused(p: boolean) {
    this.paused = p;
    this.controller.setActive(this.running && !this.paused && !this.ended);
    this.emitSnapshot();
  }

  public returnToMenu() {
    this.running = false;
    this.paused = false;
    this.ended = false;
    this.victory = false;
    this.endReason = '';
    this.currentStep = null;
    this.vfx.clearAllMechanics();
    this.xhVfx.clearAll();
    this.controller.speedMultiplier = 1;
    this.controller.setActive(false);
    this.emitSnapshot();
  }

  public setCoachingEnabled(enabled: boolean) {
    this.coachingEnabled = enabled;
    this.emitSnapshot();
  }

  public toggleMute(): boolean {
    sound.muted = !sound.muted;
    this.emitSnapshot();
    return sound.muted;
  }

  public requestPointerLock() {
    this.controller.requestPointerLock();
  }

  private clearAllBuffs() {
    for (const m of this.party) {
      m.buff = 'none';
    }
  }

  private damageRaid(amount: number, phase: string, reason: string, tip: string) {
    this.raidHp = Math.max(0, this.raidHp - amount);
    this.party.forEach((m) => {
      m.hp = Math.max(0, Math.round(this.raidHp));
    });
    this.mistakes.push({ phase, reason, tip });
    sound.playErrorBoom();
    this.vfx.spawnShockwave(this.bossX, this.bossZ, 0xff4242, 24, 0.75);
    this.onToast({ text: `${reason}（團隊血量 -${amount}%）`, tone: 'bad' });

    if (this.raidHp <= 0 && !this.ended) {
      this.finishRaid(false, `${phase}：${reason}`);
    }
  }

  private damageBoss(amount: number) {
    this.bossHp = Math.max(0, this.bossHp - amount);
  }

  private finishRaid(victory: boolean, reason: string) {
    this.ended = true;
    this.victory = victory;
    this.endReason = reason;
    this.running = false;
    this.controller.speedMultiplier = 1;
    this.controller.setActive(false);
    this.vfx.clearAllMechanics();
    this.xhVfx.clearAll();
    if (victory) {
      this.bossHp = 0;
      sound.playSuccess();
    } else {
      sound.playErrorBoom();
    }
    this.emitSnapshot();
  }

  // ==================== BOSS 2 (蕭翰) TIMELINE BUILDER ====================

  private buildXiaoHanTimeline(mode: GameMode): TimelineStep[] {
    const steps: TimelineStep[] = [];

    const addXhCh1 = (chapterIndex: number) => {
      const ch = '階段一・箭雨與沙暴';
      steps.push(
        {
          chapterIndex,
          chapterTitle: ch,
          mechanicId: 'xh_arrow_rain',
          name: '箭雨',
          prompt: '引導箭雨放場邊！',
          subPrompt: '被點名隊員請移至場地最外緣，倒數結束將留下燃燒火池',
          accent: 'fire',
          duration: 5.5,
          coachHint: '腳下有黃圈時請立刻往場地最外圈邊緣移動，避免火池留在場中央干擾大團走位。',
          onStart: () => {
            this.bossTargetX = 0;
            this.bossTargetZ = 0;
            this.xhVfx.clearTransient();
            this.xhShareCircles = [];
            this.xhPlayerMarkedForArrowRain = true;
            const cPlayer = this.xhVfx.createShareCircle('player', this.player.x, this.player.z, 4.2, false);
            const ai0 = this.party[1];
            const cAi = this.xhVfx.createShareCircle(ai0.id, ai0.x, ai0.z, 4.2, false);
            this.xhShareCircles = [cPlayer, cAi];
            sound.playWarning();
          },
          onTick: (_dt, p) => {
            for (const sc of this.xhShareCircles) {
              const m = this.party.find((u) => u.id === sc.targetId);
              if (m) {
                sc.x = m.x;
                sc.z = m.z;
                sc.mesh.position.set(m.x, 0.11, m.z);
              }
              sc.fill.scale.setScalar(Math.max(0.1, p));
            }
          },
          onResolve: () => {
            const pDist = Math.hypot(this.player.x, this.player.z);
            for (const sc of this.xhShareCircles) {
              this.xhVfx.spawnArrowRainVolley(sc.x, sc.z, 4.2);
              this.xhVfx.addFirePool(sc.x, sc.z, 4.2);
              this.vfx.spawnShockwave(sc.x, sc.z, 0xff6e2b, 5.2, 0.5);
            }
            this.xhShareCircles = [];
            this.xhPlayerMarkedForArrowRain = false;
            this.xhVfx.clearTransient();
            if (pDist >= 11.2) {
              this.perfectCount++;
              sound.playPhaseClear();
              this.onToast({ text: '箭雨放火位置漂亮！場中空間保持淨空！', tone: 'good' });
            } else {
              this.damageRaid(
                18,
                '箭雨',
                '將箭雨火池放置在場地中央，壓縮團隊走位空間！',
                '被箭雨黃圈點名時請立刻移動至場地最外緣再落地放火。'
              );
            }
          },
        },
        {
          chapterIndex,
          chapterTitle: ch,
          mechanicId: 'xh_sandstorm',
          name: '沙暴',
          prompt: '使用【御】抵抗沙暴吸引！',
          subPrompt: '先跑出大黃圈，再點按 G 開【御】原地舉盾抗牽引',
          accent: 'danger',
          duration: 7.0,
          coachHint: '先靠奔跑或 Shift 閃避離開大黃圈，出圈後「點按 G」原地舉盾【御】（持續 4 秒）抵擋沙暴牽引！',
          onStart: () => {
            this.bossTargetX = 0;
            this.bossTargetZ = 0;
            this.xhSandstormPullWarned = false;
            this.xhVfx.showCentralGoldCircle(0, 0, 12.0, true);
            sound.playWarning();
          },
          onTick: (dt, p) => {
            this.xhVfx.updateCentralGoldCircle(p, this.elapsedTime);
            // Authentic real-game Sandstorm (source 2 & 3):
            // Gentle escalating pull mid-cast (outrunnable / Shift-dodgeable), then strong final yank blocked 100% by 【御】!
            if (p >= 0.55 && !this.xhSandstormPullWarned) {
              this.xhSandstormPullWarned = true;
              sound.playWarning();
              if (!this.player.shielding) {
                this.onToast({
                  text: '沙暴強力牽引將至！出圈後立刻點按 G 開【御】穩住身形！',
                  tone: 'warn',
                });
              }
            }
            if (!this.player.shielding) {
              const dx = -this.player.x;
              const dz = -this.player.z;
              const d = Math.hypot(dx, dz);
              if (d > 1.2) {
                const pullSpeed = p >= 0.78 ? 18.5 : p >= 0.35 ? 3.5 : 0;
                if (pullSpeed > 0) {
                  this.player.x += (dx / d) * pullSpeed * dt;
                  this.player.z += (dz / d) * pullSpeed * dt;
                }
              }
            }
          },
          onResolve: () => {
            const dist = Math.hypot(this.player.x, this.player.z);
            this.xhVfx.clearTransient();
            this.vfx.spawnShockwave(0, 0, 0xffb84d, 13.5, 0.65);
            if (dist >= 11.6) {
              this.perfectCount++;
              this.damageBoss(1500);
              sound.playPhaseClear();
              this.onToast({ text: '完美應對【沙暴】！穩穩出圈扛過牽引！', tone: 'good' });
            } else {
              this.damageRaid(
                45,
                '沙暴',
                '未能離開沙暴大黃圈（或未開【御】被拉回圈內），承受高額重擊！',
                '沙暴展開時迅速出黃圈，並點按 G 開【御】舉盾即可完全免疫吸力。'
              );
            }
          },
        }
      );
    };

    const addXhCh2 = (chapterIndex: number) => {
      const ch = '階段二・狂煞滅斬 → 浴火行 → 毀天滅地';
      const slashCenterZ = -7.5;
      const slashRadius = 22.0;
      const bathBossZ = -11.5;

      steps.push(
        {
          chapterIndex,
          chapterTitle: ch,
          mechanicId: 'xh_frenzy_slash',
          name: '狂煞滅斬',
          prompt: '遠離！躲避傷害！',
          subPrompt: '退至南側中路金圈外避開左右火海，金圈炸完前不可衝去王身後',
          accent: 'danger',
          duration: 8.5,
          coachHint: '先跑到南側金圈外最遠處的正中央空地，避開左右火海並撐完超大金圈，炸完再立刻上馬！',
          onStart: () => {
            this.bossTargetX = 0;
            this.bossTargetZ = slashCenterZ;
            this.xhBathFireSafeGap = 13.5;
            this.xhVfx.showFrenzySlashArena(0, slashCenterZ, slashRadius);
            sound.playWarning();
          },
          onTick: (dt, p) => {
            this.xhBathFireSafeGap = this.xhVfx.updateFrenzySlashProgress(p);
            if (!this.player.mounted && Math.abs(this.player.x) > this.xhBathFireSafeGap) {
              this.xhFireBurnCooldown -= dt;
              if (this.xhFireBurnCooldown <= 0) {
                this.xhFireBurnCooldown = 0.95;
                this.raidHp = Math.max(10, this.raidHp - 6);
                sound.playErrorBoom();
                this.onToast({
                  text: '站在側前方被蔓延火海灼燒！請靠向正前方中路中央！',
                  tone: 'warn',
                });
              }
            }
          },
          onResolve: () => {
            const distFromSlash = Math.hypot(this.player.x, this.player.z - slashCenterZ);
            this.xhVfx.clearTransient();
            this.vfx.spawnShockwave(0, slashCenterZ, 0xffb338, slashRadius, 0.7);
            if (distFromSlash >= slashRadius - 0.45) {
              this.perfectCount++;
              this.damageBoss(1000);
              sound.playPhaseClear();
              this.onToast({
                text: '成功躲過【狂煞滅斬】超大金圈！緊接【浴火行】立刻長按 G 上馬繞背！',
                tone: 'good',
              });
            } else {
              this.damageRaid(
                55,
                '狂煞滅斬',
                '未撤出蕭翰超大金圈範圍（或過早衝向王身後），承受滅斬重擊！',
                '狂煞滅斬時須先退到蕭翰正前方最遠處（南側中路月牙區）躲完大金圈，炸完接浴火行再上馬繞背。'
              );
            }
          },
        },
        {
          chapterIndex,
          chapterTitle: ch,
          mechanicId: 'xh_bathfire',
          name: '浴火行',
          prompt: '使用【疾】穿過火海！',
          subPrompt: '長按 G 喚馬穿火越過金黃分界線，抵達北側蕭翰身後無火區',
          accent: 'fire',
          duration: 7.0,
          coachHint: '狂煞滅斬已結束！現在「長按 G【疾】」上馬穿火衝過金黃分界線，抵達北側蕭翰身後無火安全區！',
          onStart: () => {
            this.bossTargetX = 0;
            this.bossTargetZ = bathBossZ;
            this.xhBathFireSafeGap = 3.6;
            this.xhVfx.showBathFireArena(bathBossZ);
            sound.playWarning();
          },
          onTick: (dt, p) => {
            this.xhBathFireSafeGap = this.xhVfx.updateBathFireProgress(p);
            if (
              !this.player.mounted &&
              this.player.z > bathBossZ &&
              Math.abs(this.player.x) > this.xhBathFireSafeGap
            ) {
              this.xhFireBurnCooldown -= dt;
              if (this.xhFireBurnCooldown <= 0) {
                this.xhFireBurnCooldown = 0.85;
                this.raidHp = Math.max(10, this.raidHp - 7);
                sound.playErrorBoom();
                this.onToast({
                  text: '火海已吞沒前方！快長按 G【疾】上馬免火傷衝到王身後！',
                  tone: 'warn',
                });
              }
            }
          },
          onResolve: () => {
            this.xhVfx.clearTransient();
            this.vfx.spawnShockwave(0, 4, 0xff6a24, 24, 0.7);
            if (this.player.z <= bathBossZ + 0.35) {
              this.perfectCount++;
              this.damageBoss(1000);
              sound.playPhaseClear();
              this.onToast({
                text: '完美通過【浴火行】抵達蕭翰身後！立刻左鍵集火破盾！',
                tone: 'good',
              });
            } else {
              this.damageRaid(
                55,
                '浴火行',
                '未於倒數結束前穿火抵達蕭翰身後安全區，遭前方火海重創！',
                '狂煞滅斬結束瞬間立即長按 G（≥0.25 秒）上馬【疾】，免疫火海高速衝至蕭翰背後。'
              );
            }
          },
        },
        {
          chapterIndex,
          chapterTitle: ch,
          mechanicId: 'xh_apocalypse',
          name: '毀天滅地',
          prompt: '打破護盾！',
          subPrompt: '貼近蕭翰按住左鍵集火，倒數歸零前擊破紅金護盾',
          accent: 'gold',
          duration: 12.0,
          coachHint: '快貼近蕭翰按住滑鼠左鍵全力輸出，倒數歸零前打掉血條上的護盾即可過關！',
          onStart: () => {
            this.bossTargetX = 0;
            this.bossTargetZ = bathBossZ;
            this.bossMaxShield = 1100;
            this.bossShield = 1100;
            sound.playWarning();
          },
          onTick: () => {
            if (this.bossShield <= 0 && this.currentStep) {
              this.stepElapsed = Math.max(this.stepElapsed, this.currentStep.duration - 0.35);
            }
          },
          onResolve: () => {
            if (this.bossShield <= 0) {
              this.perfectCount++;
              this.damageBoss(1800);
              sound.playPhaseClear();
              this.onToast({ text: '成功擊破【毀天滅地】金錢鎖護盾！', tone: 'good' });
            } else {
              this.bossShield = 0;
              this.damageRaid(
                100,
                '毀天滅地',
                '未能在時限內擊破蕭翰護盾，毀天滅地觸發團滅！',
                '繞至蕭翰身後立刻按左鍵（或 F）集火破盾。'
              );
            }
          },
        }
      );
    };

    const addXhCh3 = (chapterIndex: number) => {
      const ch = '階段三・爆岩衝擊';
      steps.push({
        chapterIndex,
        chapterTitle: ch,
        mechanicId: 'xh_boulder',
        name: '爆岩衝擊',
        prompt: '使用【疾】撞飛滾石！',
        subPrompt: '長按 G 騎馬把滾石撞偏出場外，並停留在中央大金圈外圍',
        accent: 'fire',
        duration: 11.5,
        coachHint: '長按 G【疾】上馬衝撞滾石把牠撞飛出場外，撞完順勢停在中央大金圈外圍！',
        onStart: () => {
          this.bossTargetX = 0;
          this.bossTargetZ = 0;
          this.xhVfx.clearTransient();
          this.xhVfx.showCentralGoldCircle(0, 0, 13.5, false);
          this.xhBoulders = [
            this.xhVfx.createBoulder(0, -17.5, -13.5, 0, 0),
            this.xhVfx.createBoulder(1, 17.5, -13.5, 0, 0),
            this.xhVfx.createBoulder(2, -17.5, 13.5, 0, 0),
            this.xhVfx.createBoulder(3, 17.5, 13.5, 0, 0),
          ];
          sound.playWarning();
        },
        onTick: (dt, p) => {
          this.xhVfx.updateCentralGoldCircle(p, this.elapsedTime);
          for (const b of this.xhBoulders) {
            if (b.deflected) {
              // Knocked-out boulder flies outward off the arena (real-game deflection!)
              b.badgeSprite.visible = false;
              b.x += b.vx * dt;
              b.z += b.vz * dt;
              b.mesh.position.set(b.x, 1.85, b.z);
              const rockMesh = b.mesh.children[0];
              if (rockMesh) {
                rockMesh.rotation.x += dt * 7.5;
                rockMesh.rotation.z += dt * 6.0;
              }
              if (Math.hypot(b.x, b.z) > ARENA_RADIUS + 5.5) {
                b.mesh.visible = false;
              }
              continue;
            }
            if (!b.alive) continue;
            b.x += b.vx * dt;
            b.z += b.vz * dt;
            b.mesh.position.set(b.x, 1.5, b.z);
            const rockMesh = b.mesh.children[0];
            if (rockMesh) {
              rockMesh.rotation.x += dt * 2.8;
              rockMesh.rotation.z += dt * 1.9;
            }
            this.xhVfx.updateBoulderBadge(b, this.player.x, this.player.z, getLang() === 'en' ? 'm' : '米');

            const knockOut = (fromX: number, fromZ: number) => {
              b.alive = false;
              b.deflected = true;
              b.laneMesh.visible = false;
              // Deflect outward away from arena center / rider impact direction
              let ox = b.x - fromX;
              let oz = b.z - fromZ;
              // Ensure outward radial component so it exits the arena cleanly
              const radLen = Math.max(0.1, Math.hypot(b.x, b.z));
              ox = ox * 0.45 + (b.x / radLen) * 1.2;
              oz = oz * 0.45 + (b.z / radLen) * 1.2;
              const oLen = Math.max(0.1, Math.hypot(ox, oz));
              b.vx = (ox / oLen) * 28.0;
              b.vz = (oz / oLen) * 28.0;
            };

            // Player mounted deflection
            if (this.player.mounted && Math.hypot(this.player.x - b.x, this.player.z - b.z) < 3.4) {
              knockOut(this.player.x, this.player.z);
              sound.playPhaseClear();
              this.vfx.spawnShockwave(b.x, b.z, 0xffa63b, 5.5, 0.5);
              this.onToast({ text: '成功將滾石撞飛出場外！記得停在中央大金圈外！', tone: 'good' });
              continue;
            }
            // AI mounted deflection
            for (const m of this.party) {
              if (m.isPlayer || !m.mounted) continue;
              if (Math.hypot(m.x - b.x, m.z - b.z) < 2.6) {
                knockOut(m.x, m.z);
                this.vfx.spawnShockwave(b.x, b.z, 0xffa63b, 4.5, 0.45);
                break;
              }
            }
          }
        },
        onResolve: () => {
          const remaining = this.xhBoulders.filter((b) => b.alive).length;
          const dist = Math.hypot(this.player.x, this.player.z);
          this.xhBoulders = [];
          this.xhVfx.clearTransient();
          this.vfx.spawnShockwave(0, 0, 0xffb338, 15, 0.7);

          if (dist < 13.2) {
            this.damageRaid(
              55,
              '爆岩衝擊',
              '倒數結束時仍停留在中央超大金圈內，遭重擊秒殺！',
              '長按 G【疾】把滾石撞飛出場外後，務必停留在中央大金圈外圍安全區。'
            );
          } else if (remaining > 0) {
            this.damageRaid(
              remaining * 28,
              '爆岩衝擊',
              `尚有 ${remaining} 顆滾石未被撞出場外，引發全場震盪高傷！`,
              '長按 G 上馬直接撞擊場邊滾石即可將其撞偏出場外。'
            );
          } else {
            this.perfectCount++;
            this.damageBoss(1600);
            sound.playPhaseClear();
            this.onToast({ text: '完美應對【爆岩衝擊】！滾石全數撞出場外且安全出圈！', tone: 'good' });
          }
        },
      });
    };

    const addXhCh4 = (chapterIndex: number) => {
      const ch = '階段四・雙組分攤';
      steps.push({
        chapterIndex,
        chapterTitle: ch,
        mechanicId: 'xh_share',
        name: '分攤',
        prompt: '使用【御】分攤傷害！',
        subPrompt: '雙金圈分開站位，站入左圈或右圈並點按 G【御】舉盾',
        accent: 'gold',
        duration: 8.0,
        coachHint: '快跑進左側或右側任一個金色圓圈內，倒數結束前「點按 G」開【御】舉起金盾！',
        onStart: () => {
          this.bossTargetX = 0;
          this.bossTargetZ = -4.5;
          this.xhVfx.clearTransient();
          this.xhShareCircles = [
            this.xhVfx.createShareCircle('ai_0', -9.5, 4.5, 5.2),
            this.xhVfx.createShareCircle('ai_5', 9.5, 4.5, 5.2),
          ];
          sound.playWarning();
        },
        onTick: (_dt, p) => {
          for (const sc of this.xhShareCircles) {
            sc.fill.scale.setScalar(Math.max(0.1, p));
          }
        },
        onResolve: () => {
          const inCircle = this.xhShareCircles.some(
            (sc) => Math.hypot(this.player.x - sc.x, this.player.z - sc.z) <= sc.radius + 0.35
          );
          for (const sc of this.xhShareCircles) {
            this.vfx.spawnShockwave(sc.x, sc.z, 0xffd154, 6.2, 0.55);
          }
          this.xhShareCircles = [];
          this.xhVfx.clearTransient();

          if (inCircle && this.player.shielding) {
            this.perfectCount++;
            this.damageBoss(1500);
            sound.playPhaseClear();
            this.onToast({ text: '完美【分攤】！開御舉盾穩穩接下傷害！', tone: 'good' });
          } else if (inCircle) {
            this.damageRaid(
              35,
              '分攤',
              '已進分攤金圈但未點按 G 開啟【御】舉盾，承受高額傷害！',
              '進入分攤金圈後，務必點按 G 展開【御】金盾分擔傷害。'
            );
          } else {
            this.damageRaid(
              40,
              '分攤',
              '未進入任一分攤金圈協助隊友分傷！',
              '分攤倒數時請進左圈或右圈並點按 G 開【御】。'
            );
          }
        },
      });
    };

    const addXhCh5 = (chapterIndex: number) => {
      const ch = '階段五・鎖魂斷鏈';
      steps.push({
        chapterIndex,
        chapterTitle: ch,
        mechanicId: 'xh_chain',
        name: '鎖魂',
        prompt: '使用【疾】扯斷鐵鏈！',
        subPrompt: '長按 G 騎馬朝隊友反方向衝至場邊拉斷鐵鏈，並撤出中央大金圈',
        accent: 'danger',
        duration: 11.0,
        coachHint: '看到身上的紅金鎖鏈了嗎？快「長按 G」上馬往鎖鏈隊友的反方向場邊狂奔，拉斷鎖鏈並出金圈！',
        onStart: () => {
          this.bossTargetX = 0;
          this.bossTargetZ = 0;
          this.xhVfx.clearTransient();
          this.xhVfx.showCentralGoldCircle(0, 0, 14.5, false);
          this.xhChainPartnerId = 'ai_1';
          this.xhChainBroken = false;
          this.xhChainTickCooldown = 1.6;
          // Position partner close enough so chain starts intact
          const partner = this.party.find((m) => m.id === 'ai_1');
          if (partner) {
            partner.x = THREE.MathUtils.clamp(this.player.x - 4.5, -12, 12);
            partner.z = THREE.MathUtils.clamp(this.player.z - 2.5, -12, 12);
          }
          this.xhVfx.showChainLine();
          sound.playWarning();
        },
        onTick: (dt, p) => {
          this.xhVfx.updateCentralGoldCircle(p, this.elapsedTime);
          this.controller.speedMultiplier = this.xhChainBroken ? 1 : 0.28;
          if (!this.xhChainBroken) {
            this.xhChainTickCooldown -= dt;
            if (this.xhChainTickCooldown <= 0) {
              this.xhChainTickCooldown = 1.6;
              this.raidHp = Math.max(10, this.raidHp - 2);
            }
          }
          const partner = this.party.find((m) => m.id === this.xhChainPartnerId);
          if (partner) {
            const dist = Math.hypot(this.player.x - partner.x, this.player.z - partner.z);
            if (!this.xhChainBroken && dist >= 19.0) {
              this.xhChainBroken = true;
              this.controller.speedMultiplier = 1;
              sound.playChainSnap();
              this.vfx.spawnShockwave(this.player.x, this.player.z, 0xffd154, 5.0, 0.45);
              this.onToast({ text: '赤金鎖鏈已拉斷！確保停在中央大金圈外！', tone: 'good' });
            }
            this.xhVfx.updateChainLine(
              this.player.x,
              this.player.z,
              partner.x,
              partner.z,
              this.xhChainBroken
            );
          }
        },
        onResolve: () => {
          this.controller.speedMultiplier = 1;
          const distCenter = Math.hypot(this.player.x, this.player.z);
          this.xhChainPartnerId = null;
          this.xhVfx.clearTransient();
          this.vfx.spawnShockwave(0, 0, 0xffb338, 16, 0.7);

          if (!this.xhChainBroken) {
            this.damageRaid(
              60,
              '鎖魂',
              '倒數結束前未拉斷赤金鎖鏈，遭鎖魂反噬秒殺！',
              '被鎖魂時切勿徒步走位，立刻長按 G【疾】上馬往反方向衝至場邊即可輕鬆拉斷。'
            );
          } else if (distCenter < 14.2) {
            this.damageRaid(
              50,
              '鎖魂',
              '鎖鏈雖已拉斷但仍位於中央超大金圈內！',
              '拉斷鎖鏈後請順勢停在場邊外緣，等待中央金圈爆發結束。'
            );
          } else {
            this.perfectCount++;
            this.damageBoss(1700);
            sound.playPhaseClear();
            this.onToast({ text: '完美應對【鎖魂】！迅速斷鏈並安全出圈！', tone: 'good' });
          }
        },
      });
    };

    const addXhCh6 = (chapterIndex: number) => {
      const ch = '階段六・長虹貫日';
      steps.push({
        chapterIndex,
        chapterTitle: ch,
        mechanicId: 'xh_rainbow_arrow',
        name: '長虹貫日',
        prompt: '使用【御】抵擋箭矢！',
        subPrompt: '站入正南紅道並「面朝南方弓箭手」點按 G【御】撐 2.8 秒，再回中破盾',
        accent: 'danger',
        duration: 16.0,
        coachHint: '站到正南紅光箭道上，鏡頭面向南方弓箭手「點按 G【御】」撐過 2.8 秒擋箭，完成後按 Shift 收盾衝回場中破盾！',
        onStart: () => {
          this.bossTargetX = 0;
          this.bossTargetZ = 0;
          this.bossMaxShield = 1000;
          this.bossShield = 1000;
          this.xhVfx.clearTransient();
          this.xhArrowLanes = this.xhVfx.createArrowLanes(0, 0);
          this.xhArrowBlockedDuration = 0;
          this.xhArrowPlayerSuccess = false;
          this.xhArrowBackWarnCooldown = 0;
          this.xhArrowTickTimer = 0;
          sound.playWarning();
        },
        onTick: (dt) => {
          this.xhArrowBackWarnCooldown = Math.max(0, this.xhArrowBackWarnCooldown - dt);
          // Check each lane for a shielding blocker facing the archer & physically truncate beam right at their 【御】 shield!
          for (const lane of this.xhArrowLanes) {
            if (lane.id === 1 && this.xhArrowPlayerSuccess) {
              lane.blockedBy = 'player';
              lane.uniforms.uBlocked.value = 1;
              lane.uniforms.uCutoff.value = 0.48;
              lane.impactMesh.visible = true;
              lane.impactMesh.position.set(0, 1.45, 10.5);
              continue;
            }
            let blocker: PartyMemberState | null = null;
            for (const m of this.party) {
              if (!m.shielding) continue;
              const inLane =
                lane.archerX === 0
                  ? Math.sign(m.z) === Math.sign(lane.archerZ) &&
                    Math.abs(m.x) < 2.3 &&
                    Math.abs(m.z) > 2.2 &&
                    Math.abs(m.z) < 20.5
                  : Math.sign(m.x) === Math.sign(lane.archerX) &&
                    Math.abs(m.z) < 2.3 &&
                    Math.abs(m.x) > 2.2 &&
                    Math.abs(m.x) < 20.5;
              if (!inLane) continue;

              // Real-game 【御】 blocks archer arrows from the FRONT only!
              const toArcherX = lane.archerX - m.x;
              const toArcherZ = lane.archerZ - m.z;
              const toLen = Math.max(0.1, Math.hypot(toArcherX, toArcherZ));
              const facingDot =
                Math.sin(m.yaw) * (toArcherX / toLen) + Math.cos(m.yaw) * (toArcherZ / toLen);
              if (facingDot < 0.35) {
                if (m.isPlayer && lane.id === 1 && this.xhArrowBackWarnCooldown <= 0) {
                  this.xhArrowBackWarnCooldown = 1.8;
                  this.onToast({
                    text: '【御】必須「正面朝向南方弓箭手」舉盾才能擋箭！請按 Shift 轉身面向南邊再舉盾！',
                    tone: 'warn',
                  });
                }
                continue;
              }
              blocker = m;
              break;
            }
            lane.blockedBy = blocker ? blocker.id : null;
            if (blocker) {
              const totalLen = Math.hypot(lane.archerX, lane.archerZ);
              const distFromArcher = Math.hypot(blocker.x - lane.archerX, blocker.z - lane.archerZ);
              lane.uniforms.uBlocked.value = 1;
              lane.uniforms.uCutoff.value = THREE.MathUtils.clamp(distFromArcher / totalLen, 0.08, 0.95);
              lane.impactMesh.visible = true;
              lane.impactMesh.position.set(blocker.x, 1.45, blocker.z);
              lane.impactMesh.scale.setScalar(0.9 + Math.sin(this.elapsedTime * 16 + lane.id) * 0.18);
            } else {
              lane.uniforms.uBlocked.value = 0;
              lane.uniforms.uCutoff.value = 1.0;
              lane.impactMesh.visible = false;
            }
          }

          // South lane (id === 1) player sustained front-facing block confirmation (2.8s)
          const southLane = this.xhArrowLanes[1];
          if (southLane && southLane.blockedBy === 'player' && !this.xhArrowPlayerSuccess) {
            this.xhArrowBlockedDuration += dt;
            this.xhArrowTickTimer += dt;
            if (this.xhArrowTickTimer >= 0.45) {
              this.xhArrowTickTimer = 0;
              sound.playShieldTick();
            }
            if (this.xhArrowBlockedDuration >= 2.8) {
              this.xhArrowPlayerSuccess = true;
              sound.playPhaseClear();
              this.vfx.spawnShockwave(this.player.x, this.player.z, 0x42e8a8, 5.2, 0.5);
              this.onToast({
                text: '正南箭道正面擋箭完成！按 Shift 收盾衝回場中左鍵破盾！',
                tone: 'good',
              });
            }
          }

          if (this.xhArrowPlayerSuccess && this.bossShield <= 0 && this.currentStep) {
            this.stepElapsed = Math.max(this.stepElapsed, this.currentStep.duration - 0.35);
          }
        },
        onResolve: () => {
          this.xhArrowLanes = [];
          this.xhVfx.clearTransient();
          this.vfx.spawnShockwave(0, 0, 0xff7b29, 20, 0.7);

          if (!this.xhArrowPlayerSuccess) {
            this.bossShield = 0;
            this.damageRaid(
              60,
              '長虹貫日',
              '正南紅光箭道無人點按 G【御】攔截，箭矢貫穿全場！',
              '長虹貫日時立刻站入無人紅光箭道點按 G【御】舉盾擋箭。'
            );
          } else if (this.bossShield > 0) {
            this.bossShield = 0;
            this.damageRaid(
              100,
              '長虹貫日',
              '未能在時限內擊破蕭翰護盾，長虹貫日觸發團滅！',
              '擋箭完成後立刻衝回場中央按滑鼠左鍵全力集火打破護盾。'
            );
          } else {
            this.perfectCount++;
            this.damageBoss(2200);
            sound.playPhaseClear();
            this.onToast({ text: '完美應對【長虹貫日】！四方擋箭與破盾一氣呵成！', tone: 'good' });
          }
        },
      });
    };

    switch (mode) {
      case 'xh_drill_sandstorm':
        addXhCh1(1);
        break;
      case 'xh_drill_slash':
        addXhCh2(1);
        break;
      case 'xh_drill_boulder':
        addXhCh3(1);
        break;
      case 'xh_drill_share':
        addXhCh4(1);
        break;
      case 'xh_drill_chain':
        addXhCh5(1);
        break;
      case 'xh_drill_arrow':
        addXhCh6(1);
        break;
      case 'xh_full_raid':
      default:
        addXhCh1(1);
        addXhCh2(2);
        addXhCh3(3);
        addXhCh4(4);
        addXhCh5(5);
        addXhCh6(6);
        break;
    }

    return steps;
  }

  // ==================== TIMELINE BUILDER ====================

  private buildTimeline(mode: GameMode): TimelineStep[] {
    const steps: TimelineStep[] = [];
    const addChapter1 = (chapterIndex: number) => {
      const ch = '階段一・冰舞與尖嘯';
      steps.push(
        {
          chapterIndex,
          chapterTitle: ch,
          mechanicId: 'ice_dance',
          name: '冰舞',
          prompt: '離思賦熄滅全場 6 座燭台',
          subPrompt: '準備前往場地正中央獲取螢火',
          accent: 'ice',
          duration: 2.6,
          coachHint: '開場全場熄火，請先向場中央靠攏，準備進入即將出現的螢火金圈。',
          onStart: () => {
            this.screenMode = 'idle';
            this.vfx.clearAllMechanics();
            this.clearAllBuffs();
            this.candles.forEach((c) => {
              c.showCheck = false;
              c.hasVines = false;
              c.poemChar = null;
            });
            sound.playWarning();
          },
          onResolve: () => {
            this.candles.forEach((c) => {
              c.lit = false;
            });
            this.vfx.spawnShockwave(this.bossX, this.bossZ, 0x5beaff, 24, 0.8);
            sound.playExtinguish();
            this.onToast({ text: '全場 6 座燭台已熄滅！', tone: 'info' });
          },
        },
        {
          chapterIndex,
          chapterTitle: ch,
          mechanicId: 'firefly_pickup',
          name: '螢火',
          prompt: '進入光圈獲取螢火狀態！',
          subPrompt: '倒數結束時位於圈內即可獲得螢火（可用 1 次）',
          accent: 'fire',
          duration: 6.0,
          coachHint: '請進入場地正中央的螢火金圈，倒數結束時位於圈內即可獲得「螢火」（可用 1 次）。',
          onStart: () => {
            // Boss is tanked off-center while Firefly spawns right at Arena Center (0, 0)!
            this.bossTargetX = 6.2;
            this.bossTargetZ = -5.5;
            this.pickups = [{ id: 'fire_1', element: 'fire', x: 0, z: 0, radius: 5.5 }];
            this.vfx.setPickupCircles(this.pickups);
            sound.playWarning();
          },
          onTick: (_dt, p) => {
            this.vfx.updatePickupProgress(p);
          },
          onResolve: () => {
            this.resolvePickupCircles();
            this.pickups = [];
            this.vfx.setPickupCircles([]);
          },
        },
        {
          chapterIndex,
          chapterTitle: ch,
          mechanicId: 'scream',
          name: '點燃燭台',
          prompt: '在尖嘯前點燃所有燭台！',
          subPrompt: '靠近熄滅燭台按 [F] 點燃｜未燃 ≥ 2 座將團滅',
          accent: 'fire',
          duration: 14.0,
          coachHint: '持有「螢火」（可用 1 次）後，請前往尚未點燃的燭台旁按 F 將其點亮。',
          onStart: () => {
            sound.playWarning();
          },
          onTick: () => {
            if (this.candles.every((c) => c.lit) && this.currentStep) {
              this.stepElapsed = Math.max(this.stepElapsed, this.currentStep.duration - 0.5);
            }
          },
          onResolve: () => {},
        },
        {
          chapterIndex,
          chapterTitle: ch,
          mechanicId: 'scream',
          name: '尖嘯',
          prompt: '根據熄滅燭台數量造成全場傷害！',
          subPrompt: '最後 4 秒補點機會（2 座以上未燃將直接團滅）',
          accent: 'danger',
          duration: 4.0,
          coachHint: '尖嘯 4 秒讀條結算中！若還有沒點亮的燭台趁現在補點！',
          onStart: () => {
            sound.playWarning();
          },
          onResolve: () => {
            const unlit = this.candles.filter((c) => !c.lit).length;
            this.vfx.spawnShockwave(this.bossX, this.bossZ, 0x62e6ff, 24, 0.8);
            if (unlit === 0) {
              this.perfectCount++;
              this.damageBoss(1600);
              sound.playPhaseClear();
              this.onToast({ text: '完美應對【尖嘯】！全場燭台皆已點燃！', tone: 'good' });
            } else if (unlit === 1) {
              this.damageRaid(
                35,
                '尖嘯',
                '仍有 1 座燭台未點燃，全團承受高額尖嘯傷害！',
                '踩進螢火圈拿 buff 後，記得立刻跑去按 F 點燃隊友留給你的熄滅燭台。'
              );
            } else {
              this.damageRaid(
                100,
                '尖嘯',
                `仍有 ${unlit} 座燭台未點燃（≥ 2 座），尖嘯觸發團滅！`,
                '尖嘯倒數結束前必須把所有 6 座燭台全部點燃。'
              );
            }
            this.clearAllBuffs();
          },
        }
      );
    };

    const addChapter2 = (chapterIndex: number) => {
      const ch = '階段二・冰瑩·月（左滅右燃陷阱）';
      steps.push(
        {
          chapterIndex,
          chapterTitle: ch,
          mechanicId: 'screen_manipulate',
          name: '畫屏操縱',
          prompt: '畫屏已更新目標狀態（注意：下一個機制是冰瑩·月！）',
          subPrompt: '場上燭台與畫屏狀態已變更',
          accent: 'neutral',
          duration: 2.8,
          coachHint: '小心！畫屏與燭台上的 ✓/✗ 是給「畫屏印證」用的，等下「冰瑩·月」千萬別照勾叉做！',
          onStart: () => {
            this.bossTargetX = 0;
            this.bossTargetZ = 0;
            this.vfx.clearAllMechanics();
            this.clearAllBuffs();
            this.screenMode = 'candles';
            // Intentionally design targets that are OPPOSITE of 左滅右燃 on some candles so the trap is authentic!
            const targetPattern = [false, true, false, true, false, true]; // Right: 滅燃滅, Left: 燃滅燃
            const currentPattern = [true, false, true, true, true, false]; // Right has 1 unlit (#1), Left has 2 lit (#3,#4)
            this.candles.forEach((c, i) => {
              c.targetLit = targetPattern[i];
              c.lit = currentPattern[i];
              c.showCheck = true;
            });
            sound.playWarning();
            this.vfx.spawnShockwave(0, -14, 0x8beeff, 16, 0.7);
          },
          onResolve: () => {},
        },
        {
          chapterIndex,
          chapterTitle: ch,
          mechanicId: 'dual_pickup',
          name: '冰晶 / 螢火',
          prompt: '進入攻擊範圍獲取對應屬性狀態！',
          subPrompt: '藍霜為冰晶（熄滅）｜暖火為螢火（點燃）；取得後請先保留',
          accent: 'ice',
          duration: 6.0,
          coachHint: '建議分工：負責左半場請進冰晶圈（藍霜），負責右半場請進螢火圈（暖火），取得後先觀察勿急著互動。',
          onStart: () => {
            const [p1, p2] = this.randomDualPickupPositions();
            this.pickups = [
              { id: 'ice_m', element: 'ice', x: p1.x, z: p1.z, radius: 4.8 },
              { id: 'fire_m', element: 'fire', x: p2.x, z: p2.z, radius: 4.8 },
            ];
            this.vfx.setPickupCircles(this.pickups);
            sound.playWarning();
          },
          onTick: (_dt, p) => {
            this.vfx.updatePickupProgress(p);
          },
          onResolve: () => {
            this.resolvePickupCircles();
            this.pickups = [];
            this.vfx.setPickupCircles([]);
          },
        },
        {
          chapterIndex,
          chapterTitle: ch,
          mechanicId: 'moon_wave',
          name: '冰瑩·月',
          prompt: '熄滅左側燭台，點燃右側燭台！',
          subPrompt: '勿看 ✓/✗！面向畫屏：左 3 座熄滅、右 3 座點燃',
          accent: 'danger',
          duration: 14.0,
          coachHint: '冰瑩·月請勿看 ✓/✗：持冰者熄滅左側燃燒燭台，持火者點燃右側熄滅燭台；若本側狀態皆對請保留屬性。',
          onStart: () => {
            sound.playWarning();
          },
          onResolve: () => {
            // Sweeping lunar burst: Left wave = 螢火, Right wave = 冰晶 (exact real-game effect!)
            this.vfx.triggerMoonWaveBurst();
            let wrongCount = 0;
            this.candles.forEach((c) => {
              if (c.side === 'left') {
                if (c.lit) {
                  wrongCount++;
                  this.vfx.spawnShockwave(c.x, c.z, 0xff4444, 7, 0.7);
                } else {
                  c.lit = true; // wave flips left unlit -> lit
                  this.vfx.spawnShockwave(c.x, c.z, 0xffa63b, 5, 0.5);
                }
              } else {
                if (!c.lit) {
                  wrongCount++;
                  this.vfx.spawnShockwave(c.x, c.z, 0xff4444, 7, 0.7);
                } else {
                  c.lit = false; // wave flips right lit -> unlit
                  this.vfx.spawnShockwave(c.x, c.z, 0x45e5ff, 5, 0.5);
                }
              }
            });

            // Real-game Moon Wave grants 【螢火】 to left-side players and 【冰晶】 to right-side players for the upcoming Candle Check!
            for (const m of this.party) {
              m.buff = m.x < 0 ? 'fire' : 'ice';
            }
            sound.playBuffPickup(this.player.x < 0 ? 'fire' : 'ice');

            if (wrongCount === 0) {
              this.perfectCount++;
              this.damageBoss(1400);
              sound.playPhaseClear();
              this.onToast({
                text: `完美【左滅右燃】！你在${this.player.x < 0 ? '左側自動獲得【螢火】（去點右側 ✗）' : '右側自動獲得【冰晶】（去滅左側 ✗）'}！`,
                tone: 'good',
              });
            } else if (wrongCount >= 3) {
              this.damageRaid(
                100,
                '冰瑩·月',
                `${wrongCount} 座燭台不符合「左滅右燃」，月波連鎖引爆團滅！`,
                '冰瑩·月期間千萬別看勾叉，永遠記住面對畫屏「左滅右燃」。'
              );
            } else {
              this.damageRaid(
                wrongCount * 26,
                '冰瑩·月',
                `有 ${wrongCount} 座燭台不符合「左滅右燃」，觸發全團爆炸！`,
                '左側 3 燭台要熄滅、右側 3 燭台要點燃，這樣月波才會安全轉換狀態。'
              );
            }
          },
        },
        {
          chapterIndex,
          chapterTitle: ch,
          mechanicId: 'candle_verify',
          name: '操作燭台',
          prompt: '在檢測前操作燭台狀態！',
          subPrompt: '月波已補發「左火右冰」｜交叉修正：持火點右側 ✗、持冰滅左側 ✗',
          accent: 'gold',
          duration: 14.0,
          coachHint: '月波結束已自動補發屬性（左半場拿螢火、右半場拿冰晶）！依 ✗ 交叉修正：持火點燃右側 ✗，持冰熄滅左側 ✗。',
          onStart: () => {
            sound.playWarning();
          },
          onTick: () => {
            if (this.candles.every((c) => c.lit === c.targetLit) && this.currentStep) {
              this.stepElapsed = Math.max(this.stepElapsed, this.currentStep.duration - 0.5);
            }
          },
          onResolve: () => {},
        },
        {
          chapterIndex,
          chapterTitle: ch,
          mechanicId: 'candle_verify',
          name: '畫屏印證・燭台',
          prompt: '即將檢測燭台狀態是否有誤！',
          subPrompt: '3 座以上為 ✗ 將直接團滅',
          accent: 'gold',
          duration: 4.0,
          coachHint: '畫屏印證 4 秒結算中！錯誤燭台少於 3 座即可過關。',
          onStart: () => {
            sound.playWarning();
          },
          onResolve: () => {
            this.resolveCandleVerify('畫屏印證・燭台（月波後）');
            this.clearAllBuffs();
          },
        }
      );
    };

    const addChapter3 = (chapterIndex: number) => {
      const ch = '階段三・冰瑩·星與冰瑩·扇';
      steps.push(
        {
          chapterIndex,
          chapterTitle: ch,
          mechanicId: 'screen_manipulate',
          name: '畫屏操縱',
          prompt: '畫屏更新目標狀態，準備應對【冰瑩·星】點名圈！',
          subPrompt: '看清腳下是冰晶（藍）還是螢火（橘）',
          accent: 'neutral',
          duration: 2.5,
          coachHint: '背好口訣：藍圈（冰）找「打叉且燃燒」、橘圈（火）找「打叉且熄滅」，沒目標就遠離所有燭台！',
          onStart: () => {
            this.bossTargetX = 0;
            this.bossTargetZ = 0;
            this.vfx.clearAllMechanics();
            this.clearAllBuffs();
            this.screenMode = 'candles';
            // Set 4 wrong candles (2 lit-wrong, 2 unlit-wrong) so player definitely has a clean target on wave 1
            const targets = [true, false, true, false, true, false];
            const currents = [false, true, true, true, false, false]; // wrong: #0(unlit->lit), #1(lit->unlit), #3(lit->unlit), #4(unlit->lit)
            this.candles.forEach((c, i) => {
              c.targetLit = targets[i];
              c.lit = currents[i];
              c.showCheck = true;
            });
            sound.playWarning();
          },
          onResolve: () => {},
        },
        {
          chapterIndex,
          chapterTitle: ch,
          mechanicId: 'star_wave_1',
          name: '冰瑩·星（第一波）',
          prompt: '點名玩家靠近燭台改變燭台狀態！',
          subPrompt: '藍圈（冰）滅燃燒 ✗｜橘圈（火）點熄滅 ✗｜無目標就遠離所有燭台',
          accent: 'ice',
          duration: 7.0,
          coachHint: '',
          onStart: () => {
            this.setupStarWave(false);
            const pMark = this.starMarks.find((m) => m.targetId === 'player');
            if (this.currentStep && pMark) {
              this.currentStep.accent = pMark.element;
              this.currentStep.coachHint =
                pMark.element === 'ice'
                  ? '你腳下是【冰晶藍圈】！快走去罩住一座「打叉 ✗ 且燃燒中」的燭台（別碰到已熄滅燭台！）'
                  : '你腳下是【螢火橘圈】！快走去罩住一座「打叉 ✗ 且已熄滅」的燭台（別碰到燃燒中燭台！）';
            }
            sound.playWarning();
          },
          onTick: (_dt, p) => {
            this.vfx.updateStarMarks(this.party, p);
          },
          onResolve: () => {
            this.resolveStarWave('冰瑩·星（第一波）');
          },
        },
        {
          chapterIndex,
          chapterTitle: ch,
          mechanicId: 'fan_wave',
          name: '冰瑩·扇',
          prompt: '部分燭台狀態改變！',
          subPrompt: '閃開紅光扇形，並留意命中後的最新 ✓/✗',
          accent: 'danger',
          duration: 4.0,
          coachHint: '扇形攻擊會隨機翻轉幾個燭台的燃滅狀態，先躲開扇形紅光並觀察最新 ✓/✗。',
          onStart: () => {
            this.setupFanWave();
            sound.playWarning();
          },
          onResolve: () => {
            this.resolveFanWave();
          },
        },
        {
          chapterIndex,
          chapterTitle: ch,
          mechanicId: 'star_wave_2',
          name: '冰瑩·星（第二波）',
          prompt: '第二波點名！檢查場上有沒有符合條件的 ✗ 燭台',
          subPrompt: '若無符合目標，務必遠離所有燭台避免全團爆炸！',
          accent: 'fire',
          duration: 7.0,
          coachHint: '',
          onStart: () => {
            this.setupStarWave(true);
            const pMark = this.starMarks.find((m) => m.targetId === 'player');
            if (this.currentStep && pMark) {
              this.currentStep.accent = pMark.element;
              const hasTarget = this.candles.some((c) =>
                pMark.element === 'ice'
                  ? c.lit && c.lit !== c.targetLit
                  : !c.lit && c.lit !== c.targetLit
              );
              if (!hasTarget) {
                this.currentStep.coachHint =
                  pMark.element === 'ice'
                    ? '你腳下是【冰晶藍圈】，但場上沒有「燃燒中的 ✗」燭台！請遠離所有燭台原地發呆！'
                    : '你腳下是【螢火橘圈】，但場上沒有「熄滅中的 ✗」燭台！請遠離所有燭台原地發呆！';
              } else {
                this.currentStep.coachHint =
                  pMark.element === 'ice'
                    ? '你腳下是【冰晶藍圈】！快走去罩住一座「打叉 ✗ 且燃燒中」的燭台！'
                    : '你腳下是【螢火橘圈】！快走去罩住一座「打叉 ✗ 且已熄滅」的燭台！';
              }
            }
            sound.playWarning();
          },
          onTick: (_dt, p) => {
            this.vfx.updateStarMarks(this.party, p);
          },
          onResolve: () => {
            this.resolveStarWave('冰瑩·星（第二波）');
          },
        },
        {
          chapterIndex,
          chapterTitle: ch,
          mechanicId: 'candle_verify',
          name: '畫屏印證・燭台',
          prompt: '即將檢測燭台狀態是否有誤！',
          subPrompt: '3 座以上為 ✗ 將直接團滅',
          accent: 'gold',
          duration: 4.0,
          coachHint: '結算中！只要全場 ✗ 燭台少於 3 座就能安全過關！',
          onStart: () => {
            sound.playWarning();
          },
          onResolve: () => {
            this.resolveCandleVerify('畫屏印證・燭台（星扇後）');
          },
        }
      );
    };

    const addChapter4 = (chapterIndex: number) => {
      const ch = '階段四・冰瑩·珠雙邏輯';
      steps.push(
        {
          chapterIndex,
          chapterTitle: ch,
          mechanicId: 'screen_manipulate',
          name: '畫屏操縱',
          prompt: '準備應對【冰瑩·珠】—— 務必看清楚螢幕提示字眼！',
          subPrompt: '「全擋」與「只幫 ✓ 擋」是兩種相反邏輯！',
          accent: 'neutral',
          duration: 2.5,
          coachHint: '注意看提示：「阻擋攻擊燭台的彈道」＝全擋；「為狀態正確的燭台阻擋彈道」＝只擋 ✓、不擋 ✗！',
          onStart: () => {
            this.bossTargetX = 0;
            this.bossTargetZ = 0;
            this.vfx.clearAllMechanics();
            this.clearAllBuffs();
            this.screenMode = 'candles';
            const targets = [true, true, false, false, true, false];
            const currents = [true, false, false, true, true, false];
            this.candles.forEach((c, i) => {
              c.targetLit = targets[i];
              c.lit = currents[i];
              c.showCheck = true;
            });
            sound.playWarning();
          },
          onResolve: () => {},
        },
        {
          chapterIndex,
          chapterTitle: ch,
          mechanicId: 'orb_block_all',
          name: '冰瑩·珠（全擋）',
          prompt: '阻擋攻擊燭台的彈道！',
          subPrompt: '每條紅線都須有 1 人站在線上擋住（站著就能擋，按右鍵 / E 卸勢可免傷）',
          accent: 'danger',
          duration: 7.0,
          coachHint: '提示是「阻擋攻擊燭台的彈道」！找沒人擋的「紅色光線」站上去（線變青綠色即攔截成功），實戰可順手按 E 卸勢免傷。',
          onStart: () => {
            this.orbLines = this.candles.map((c) => ({
              candleId: c.id,
              element: c.lit ? 'fire' : 'ice',
              blockedBy: null,
              mode: 'block_all',
            }));
            this.vfx.setOrbLines(this.orbLines, this.candles, this.bossX, this.bossZ);
            sound.playWarning();
          },
          onTick: () => {
            this.updateOrbBlockers();
          },
          onResolve: () => {
            this.resolveOrbLines('block_all');
          },
        },
        {
          chapterIndex,
          chapterTitle: ch,
          mechanicId: 'fan_wave',
          name: '冰瑩·扇',
          prompt: '離思賦施放冰瑩·扇，改變部分燭台狀態！',
          subPrompt: '留意哪些燭台變成 ✓、哪些變成 ✗',
          accent: 'ice',
          duration: 4.0,
          coachHint: '觀察接下來的 ✓ 和 ✗ 分布，下一波【冰瑩·珠】只幫 ✓ 擋線！',
          onStart: () => {
            this.setupFanWave();
            sound.playWarning();
          },
          onResolve: () => {
            this.resolveFanWave();
            // Guarantee at least 2 correct and 2 wrong candles so Mode B is a real decision test!
            const wrongs = this.candles.filter((c) => c.lit !== c.targetLit);
            if (wrongs.length < 2) {
              this.candles[0].lit = !this.candles[0].targetLit;
              this.candles[3].lit = !this.candles[3].targetLit;
            }
            const corrects = this.candles.filter((c) => c.lit === c.targetLit);
            if (corrects.length < 2) {
              this.candles[1].lit = this.candles[1].targetLit;
              this.candles[4].lit = this.candles[4].targetLit;
            }
          },
        },
        {
          chapterIndex,
          chapterTitle: ch,
          mechanicId: 'orb_block_correct',
          name: '冰瑩·珠（只擋正確）',
          prompt: '為狀態正確的燭台阻擋彈道！',
          subPrompt: '只站在連向 ✓ 燭台的紅線上｜千萬別擋 ✗ 燭台，讓飛彈把 ✗ 翻成 ✓！',
          accent: 'gold',
          duration: 7.0,
          coachHint: '注意文字變了！「為狀態正確的燭台阻擋彈道」：只去擋連向「綠色 ✓」且沒人擋的紅線；「紅色 ✗」的紅線不要去擋！',
          onStart: () => {
            this.orbLines = this.candles.map((c) => ({
              candleId: c.id,
              element: c.lit ? 'ice' : 'fire',
              blockedBy: null,
              mode: 'block_correct',
            }));
            this.vfx.setOrbLines(this.orbLines, this.candles, this.bossX, this.bossZ);
            sound.playWarning();
          },
          onTick: () => {
            this.updateOrbBlockers();
          },
          onResolve: () => {
            this.resolveOrbLines('block_correct');
          },
        },
        {
          chapterIndex,
          chapterTitle: ch,
          mechanicId: 'candle_verify',
          name: '畫屏印證・燭台',
          prompt: '即將檢測燭台狀態是否有誤！',
          subPrompt: '3 座以上為 ✗ 將直接團滅',
          accent: 'gold',
          duration: 4.0,
          coachHint: '結算中！只要正確擋住 ✓ 並放生 ✗，全場就會完美全對！',
          onStart: () => {
            sound.playWarning();
          },
          onResolve: () => {
            this.resolveCandleVerify('畫屏印證・燭台（珠扇後）');
          },
        }
      );
    };

    const addChapter5 = (chapterIndex: number) => {
      const ch = '階段五・水袖舞與畫屏印證·詩文';
      steps.push(
        {
          chapterIndex,
          chapterTitle: ch,
          mechanicId: 'ice_dance',
          name: '冰舞',
          prompt: '離思賦熄滅全場燭台，進入壓軸詩文階段！',
          subPrompt: '準備破盾與清理白綾',
          accent: 'ice',
          duration: 2.2,
          coachHint: '最後大機制！等下先幫打 Boss 護盾、清掉燭台上的白色水袖，再拿螢火點燭拿文字！',
          onStart: () => {
            this.bossTargetX = 0;
            this.bossTargetZ = 0;
            this.vfx.clearAllMechanics();
            this.clearAllBuffs();
            this.screenMode = 'poem';
            this.candles.forEach((c) => {
              c.lit = false;
              c.showCheck = false;
              c.hasVines = false;
              c.poemChar = null;
              c.poemClaimed = false;
            });
            sound.playWarning();
          },
          onResolve: () => {
            this.vfx.spawnShockwave(this.bossX, this.bossZ, 0x5ceaff, 22, 0.7);
          },
        },
        {
          chapterIndex,
          chapterTitle: ch,
          mechanicId: 'sleeve_dance',
          name: '水袖舞',
          prompt: '擊破首領護盾阻止燭台被纏繞！',
          subPrompt: '限時 20 秒｜先左鍵破盾，再靠近被白綾纏繞的燭台按 F / 左鍵清理',
          accent: 'ice',
          duration: 20.0,
          coachHint: '照實戰順序：先貼近離思賦按住左鍵破護盾（否則會不斷多纏燭台），破盾後再去清被白綾纏繞的燭台！',
          onStart: () => {
            this.bossShield = this.bossMaxShield;
            this.sleeveVineTimer = 0;
            this.sleeveShieldBrokenNotified = false;
            // Start with 1 wrapped candle; Boss keeps wrapping more while shield stays up!
            this.candles[1].hasVines = true;
            this.candles[1].vineHp = 100;
            sound.playWarning();
          },
          onTick: (dt) => {
            if (this.bossShield > 0) {
              this.sleeveVineTimer += dt;
              if (this.sleeveVineTimer >= 3.5) {
                this.sleeveVineTimer = 0;
                const candidate = this.candles.find((c) => !c.hasVines);
                if (candidate) {
                  candidate.hasVines = true;
                  candidate.vineHp = 100;
                  this.vfx.spawnShockwave(candidate.x, candidate.z, 0x45e5c8, 4.0, 0.45);
                  this.onToast({
                    text: `離思賦護盾未破，水袖又纏繞了 ${candidate.label}！優先集火破盾！`,
                    tone: 'warn',
                  });
                }
              }
            } else if (!this.sleeveShieldBrokenNotified) {
              this.sleeveShieldBrokenNotified = true;
              sound.playPhaseClear();
              this.onToast({
                text: '離思賦護盾已破，停止纏繞！快清理剩餘白綾燭台（靠近按 F / 左鍵）！',
                tone: 'good',
              });
            }

            // Early advance if both shield broken AND all vines cleared!
            const anyVines = this.candles.some((c) => c.hasVines);
            if (this.bossShield <= 0 && !anyVines && this.currentStep) {
              this.stepElapsed = this.currentStep.duration;
            }
          },
          onResolve: () => {
            const leftVines = this.candles.filter((c) => c.hasVines).length;
            if (this.bossShield <= 0 && leftVines === 0) {
              this.perfectCount++;
              this.damageBoss(1500);
              sound.playPhaseClear();
              this.onToast({ text: '水袖舞破盾＆清白綾成功！準備拿螢火點燭領詩文！', tone: 'good' });
            } else {
              this.damageRaid(
                28,
                '水袖舞',
                `水袖舞未完全破除（剩餘護盾 ${Math.round((this.bossShield / this.bossMaxShield) * 100)}%、白綾纏繞 ${leftVines} 座）！`,
                '先集火按住左鍵打破離思賦護盾，再靠近被白綾纏繞的燭台按 F 或左鍵清除。'
              );
            }
            this.bossShield = 0;
            this.candles.forEach((c) => {
              c.hasVines = false;
              c.vineHp = 0;
            });
          },
        },
        {
          chapterIndex,
          chapterTitle: ch,
          mechanicId: 'firefly_pickup',
          name: '螢火',
          prompt: '進入光圈獲取螢火狀態！',
          subPrompt: '讀條 6 秒結束時站在圈內即可拿到螢火',
          accent: 'fire',
          duration: 6.0,
          coachHint: '先走進場中央的「螢火金圈」（6 秒），拿到螢火後再去點亮燭台領詩文字！',
          onStart: () => {
            this.setupPoemRound();
            this.bossTargetX = -5.8;
            this.bossTargetZ = -5.5;
            this.pickups = [{ id: 'fire_poem', element: 'fire', x: 0, z: 0, radius: 5.5 }];
            this.vfx.setPickupCircles(this.pickups);
            sound.playWarning();
          },
          onTick: (_dt, p) => {
            this.vfx.updatePickupProgress(p);
          },
          onResolve: () => {
            this.resolvePickupCircles();
            this.pickups = [];
            this.vfx.setPickupCircles([]);
          },
        },
        {
          chapterIndex,
          chapterTitle: ch,
          mechanicId: 'poem_pickup',
          name: '獲取文字',
          prompt: '點亮熄滅的燭台 [F] 獲取頭頂詩文文字！',
          subPrompt: '6 座燭台皆點亮後立即進入俯視詩文站位',
          accent: 'fire',
          duration: 16.0,
          coachHint: '有 16 秒！跑去任意還沒點亮的燭台旁邊按 F，就能獲得頭頂詩文文字！',
          onStart: () => {
            sound.playWarning();
          },
          onTick: () => {
            if (this.candles.every((c) => c.lit) && this.player.poemChar && this.currentStep) {
              this.stepElapsed = Math.max(this.stepElapsed, this.currentStep.duration - 0.6);
            }
          },
          onResolve: () => {
            // If player missed grabbing a poem char, auto-assign remaining char with a mild note so they still practice overhead placement!
            if (!this.player.poemChar) {
              const unclaimed = this.candles.find((c) => c.poemChar && !c.poemClaimed);
              if (unclaimed && unclaimed.poemChar) {
                unclaimed.lit = true;
                unclaimed.poemClaimed = true;
                this.player.poemChar = unclaimed.poemChar;
                this.onToast({
                  text: `時間到，已自動補發文字「${unclaimed.poemChar}」供你練習站位！`,
                  tone: 'warn',
                });
              }
            }
            // Ensure remaining candles are claimed by AI for full 6-char poem check
            const unClaimedCandles = this.candles.filter((c) => c.poemChar && !c.poemClaimed);
            const freeAis = this.party.filter((m) => !m.isPlayer && !m.poemChar);
            unClaimedCandles.forEach((c, idx) => {
              if (freeAis[idx] && c.poemChar) {
                c.lit = true;
                c.poemClaimed = true;
                freeAis[idx].poemChar = c.poemChar;
              }
            });
            this.clearAllBuffs();
          },
        },
        {
          chapterIndex,
          chapterTitle: ch,
          mechanicId: 'poem_verify',
          name: '畫屏印證・詩文',
          prompt: '持有文字站到正確位置！',
          subPrompt: '上帝視角：右列上句・左列下句（站進對應白色發光字格）',
          accent: 'gold',
          duration: 12.0,
          coachHint: '',
          onStart: () => {
            this.bossTargetX = 0;
            this.bossTargetZ = 0;
            this.poemHoldCompleteTimer = 0;
            this.vfx.setPoemSlots(this.poemSlots);
            if (this.currentStep) {
              this.currentStep.coachHint = this.player.poemChar
                ? `你頭頂的字是「${this.player.poemChar}」！看清楚俯視圖上白色發光字格「${this.player.poemChar}」，用 WASD 走進去站好！`
                : '確認所有詩文空位皆已有人站定！';
            }
            sound.playWarning();
          },
          onTick: (dt) => {
            // Check which blank slots are occupied by matching character holder
            let allMatched = true;
            for (const slot of this.poemSlots) {
              if (!slot.isBlank) continue;
              const holder = this.party.find(
                (m) => m.poemChar === slot.char && Math.hypot(m.x - slot.x, m.z - slot.z) <= 1.85
              );
              slot.occupiedBy = holder ? holder.id : null;
              if (!slot.occupiedBy) allMatched = false;
            }
            this.vfx.updatePoemSlots(this.poemSlots, this.player.poemChar);

            if (allMatched && this.currentStep) {
              this.poemHoldCompleteTimer += dt;
              if (this.poemHoldCompleteTimer >= 1.1) {
                this.stepElapsed = this.currentStep.duration;
              }
            } else {
              this.poemHoldCompleteTimer = 0;
            }
          },
          onResolve: () => {
            const missing = this.poemSlots.filter((s) => s.isBlank && !s.occupiedBy);
            if (missing.length === 0) {
              this.perfectCount++;
              this.damageBoss(3200);
              sound.playPhaseClear();
              this.vfx.spawnShockwave(0, 0, 0xffdc66, 26, 0.9);
              this.onToast({ text: '完美印證【詩文】！離思賦遭受重創！', tone: 'good' });
            } else {
              this.damageRaid(
                missing.length * 32,
                '畫屏印證・詩文',
                `有 ${missing.length} 個詩文字（${missing.map((m) => m.char).join('、')}）未站進對應空格！`,
                '點燃燭台拿到文字後，在俯視視角找到地上發白光的相同文字格站進去即可。'
              );
            }
            this.party.forEach((m) => {
              m.poemChar = null;
            });
            this.vfx.setPoemSlots([]);
          },
        }
      );
    };

    switch (mode) {
      case 'full_raid':
        addChapter1(1);
        addChapter2(2);
        addChapter3(3);
        addChapter4(4);
        addChapter5(5);
        break;
      case 'drill_scream':
        addChapter1(1);
        break;
      case 'drill_moon':
        addChapter2(1);
        break;
      case 'drill_star':
        addChapter3(1);
        break;
      case 'drill_orb':
        addChapter4(1);
        break;
      case 'drill_poem':
        addChapter5(1);
        break;
    }

    return steps;
  }

  // ==================== MECHANIC HELPERS ====================

  private randomArenaOffset(minR: number, maxR: number): { x: number; z: number } {
    const angle = Math.random() * Math.PI * 2;
    const r = minR + Math.random() * (maxR - minR);
    return { x: Math.cos(angle) * r, z: Math.sin(angle) * r };
  }

  private randomDualPickupPositions(): [{ x: number; z: number }, { x: number; z: number }] {
    // Spawn two well-separated non-overlapping gold circles in open arena water
    const baseAngle = Math.random() * Math.PI * 2;
    const r1 = 5.5 + Math.random() * 3.5;
    const r2 = 5.5 + Math.random() * 3.5;
    const oppAngle = baseAngle + Math.PI + (Math.random() - 0.5) * 0.7;
    return [
      { x: Math.cos(baseAngle) * r1, z: Math.sin(baseAngle) * r1 },
      { x: Math.cos(oppAngle) * r2, z: Math.sin(oppAngle) * r2 },
    ];
  }

  private resolvePickupCircles() {
    let playerGot: BuffType = 'none';
    for (const m of this.party) {
      for (const c of this.pickups) {
        if (Math.hypot(m.x - c.x, m.z - c.z) <= c.radius + 0.4) {
          m.buff = c.element;
          if (m.isPlayer) playerGot = c.element;
        }
      }
    }
    if (playerGot !== 'none') {
      sound.playBuffPickup(playerGot);
      this.vfx.spawnShockwave(
        this.player.x,
        this.player.z,
        playerGot === 'fire' ? 0xff9d2e : 0x45e3ff,
        4.5,
        0.5
      );
      this.onToast({
        text: `獲得【${playerGot === 'fire' ? '螢火（點燃）' : '冰晶（熄滅）'}】效果！`,
        tone: 'good',
      });
    } else {
      this.onToast({
        text: '你沒有站在屬性圈內，未獲得屬性效果！',
        tone: 'warn',
      });
    }
  }

  private resolveCandleVerify(label: string) {
    const wrong = this.candles.filter((c) => c.lit !== c.targetLit).length;
    this.vfx.spawnShockwave(0, -14, wrong >= 3 ? 0xff4242 : 0x5ef2ff, 26, 0.85);
    if (wrong === 0) {
      this.perfectCount++;
      this.damageBoss(1600);
      sound.playPhaseClear();
      this.onToast({ text: `完美通過【${label}】！全部燭台狀態正確！`, tone: 'good' });
    } else if (wrong < 3) {
      this.damageRaid(
        wrong * 16,
        label,
        `有 ${wrong} 座燭台狀態錯誤（✗），全團承受部分傷害。`,
        '畫屏印證結算前盡量把所有 ✗ 燭台修正成 ✓（≥ 3 座會直接團滅）。'
      );
    } else {
      this.damageRaid(
        100,
        label,
        `有 ${wrong} 座燭台狀態錯誤（≥ 3 座 ✗），畫屏印證觸發團滅！`,
        '必須將錯誤燭台壓低至 2 座以下，否則畫屏印證直接團滅。'
      );
    }
  }

  private setupStarWave(allowNoTargetTest: boolean) {
    this.starMarks = [];
    const litWrongs = this.candles.filter((c) => c.lit && c.lit !== c.targetLit);
    const unlitWrongs = this.candles.filter((c) => !c.lit && c.lit !== c.targetLit);

    let playerEl: 'fire' | 'ice' = Math.random() < 0.5 ? 'ice' : 'fire';
    if (!allowNoTargetTest) {
      // Ensure player has a valid matching target on wave 1
      if (playerEl === 'ice' && litWrongs.length === 0 && unlitWrongs.length > 0) playerEl = 'fire';
      if (playerEl === 'fire' && unlitWrongs.length === 0 && litWrongs.length > 0) playerEl = 'ice';
    } else {
      // On wave 2, if one element has no valid target, occasionally give that to test "原地發呆遠離燭台"!
      if (litWrongs.length === 0) playerEl = 'ice';
      else if (unlitWrongs.length === 0) playerEl = 'fire';
    }

    this.starMarks.push({ targetId: 'player', element: playerEl, radius: 4.3 });
    // Also mark 3 AI teammates
    const aiIndices = [1, 3, 6];
    aiIndices.forEach((idx, i) => {
      const ai = this.party[idx];
      if (!ai) return;
      this.starMarks.push({
        targetId: ai.id,
        element: i % 2 === 0 ? 'fire' : 'ice',
        radius: 4.3,
      });
    });

    this.vfx.setStarMarks(this.starMarks);
  }

  private resolveStarWave(phaseLabel: string) {
    let playerExploded = false;
    let playerFixed = 0;

    for (const mark of this.starMarks) {
      const m = this.party.find((p) => p.id === mark.targetId);
      if (!m) continue;
      this.vfx.spawnShockwave(
        m.x,
        m.z,
        mark.element === 'fire' ? 0xff9a2e : 0x45e5ff,
        mark.radius * 1.15,
        0.55
      );

      for (const c of this.candles) {
        if (Math.hypot(m.x - c.x, m.z - c.z) <= mark.radius + 0.5) {
          if (mark.element === 'ice') {
            if (c.lit) {
              const wasWrong = c.lit !== c.targetLit;
              c.lit = false;
              sound.playExtinguish();
              if (m.isPlayer && wasWrong) playerFixed++;
            } else {
              // Ice hit already unlit -> Raid explosion!
              if (m.isPlayer) playerExploded = true;
              this.damageRaid(
                24,
                phaseLabel,
                `${m.name} 的【冰晶圈】命中了已熄滅的 ${c.label}，觸發全團爆炸！`,
                '身上是冰晶（藍圈）只能去熄滅「燃燒中的 ✗ 燭台」，若沒目標請遠離所有燭台！'
              );
            }
          } else {
            if (!c.lit) {
              const wasWrong = c.lit !== c.targetLit;
              c.lit = true;
              sound.playIgnite();
              if (m.isPlayer && wasWrong) playerFixed++;
            } else {
              // Fire hit already lit -> Raid explosion!
              if (m.isPlayer) playerExploded = true;
              this.damageRaid(
                24,
                phaseLabel,
                `${m.name} 的【螢火圈】命中了燃燒中的 ${c.label}，觸發全團爆炸！`,
                '身上是螢火（橘圈）只能去點燃「已熄滅的 ✗ 燭台」，若沒目標請遠離所有燭台！'
              );
            }
          }
        }
      }
    }

    if (!playerExploded) {
      if (playerFixed > 0) {
        this.perfectCount++;
        sound.playPhaseClear();
        this.onToast({ text: `冰瑩·星處理漂亮！成功修正 ${playerFixed} 座燭台！`, tone: 'good' });
      } else {
        this.onToast({ text: '冰瑩·星安全避爆，未誤炸燭台！', tone: 'good' });
      }
    }

    this.starMarks = [];
    this.vfx.setStarMarks([]);
  }

  private setupFanWave() {
    // Pick 3 distinct candles
    const ids = [0, 1, 2, 3, 4, 5].sort(() => Math.random() - 0.5).slice(0, 3);
    this.fanAttacks = ids.map((id) => {
      const c = this.candles[id];
      const angle = Math.atan2(c.z - this.bossZ, c.x - this.bossX);
      const element: 'fire' | 'ice' = Math.random() < 0.5 ? 'fire' : 'ice';
      return { candleId: id, element, angle };
    });
    this.vfx.setFanAttacks(this.fanAttacks, this.bossX, this.bossZ);
  }

  private resolveFanWave() {
    // Check if player is standing inside any red fan sector on detonation
    const pdx = this.player.x - this.bossX;
    const pdz = this.player.z - this.bossZ;
    const pDist = Math.hypot(pdx, pdz);
    const pAngle = Math.atan2(pdz, pdx);
    let playerInFan = false;
    if (pDist > 1.2 && pDist <= 21.5) {
      for (const f of this.fanAttacks) {
        let diff = pAngle - f.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        if (Math.abs(diff) <= 0.3) {
          playerInFan = true;
          break;
        }
      }
    }
    if (playerInFan) {
      if (this.player.parrying) {
        sound.playParry();
        this.vfx.spawnShockwave(this.player.x, this.player.z, 0xffe47a, 3.8, 0.4);
        this.onToast({ text: '卸勢擋下【冰瑩·扇】紅光扇形！', tone: 'good' });
      } else if (!this.player.dashing) {
        this.damageRaid(
          12,
          '冰瑩·扇',
          '未閃避紅光扇形攻擊，承受扇形傷害！',
          '見到紅光扇形請側移閃開，或按右鍵 / E 卸勢抵擋。'
        );
      }
    }

    for (const f of this.fanAttacks) {
      const c = this.candles[f.candleId];
      if (!c) continue;
      if (f.element === 'ice' && c.lit) {
        c.lit = false;
        this.vfx.spawnShockwave(c.x, c.z, 0x45e5ff, 5.5, 0.55);
      } else if (f.element === 'fire' && !c.lit) {
        c.lit = true;
        this.vfx.spawnShockwave(c.x, c.z, 0xff9a2e, 5.5, 0.55);
      } else {
        // Same-element fan hit -> mild chip damage (matches video: "大概率只會觸發一個燭台的爆炸傷害，能夠抗住")
        this.vfx.spawnShockwave(c.x, c.z, 0xff6b4a, 5.0, 0.5);
      }
    }
    this.fanAttacks = [];
    this.vfx.setFanAttacks([], this.bossX, this.bossZ);
  }

  private updateOrbBlockers() {
    for (const line of this.orbLines) {
      const c = this.candles[line.candleId];
      if (!c) continue;

      let bestBlocker: { id: string; distBoss: number } | null = null;
      const ax = this.bossX;
      const az = this.bossZ;
      const bx = c.x;
      const bz = c.z;
      const abx = bx - ax;
      const abz = bz - az;
      const abLenSq = abx * abx + abz * abz;

      for (const m of this.party) {
        const apx = m.x - ax;
        const apz = m.z - az;
        const t = (apx * abx + apz * abz) / abLenSq;
        if (t < 0.14 || t > 0.92) continue;
        const projX = ax + t * abx;
        const projZ = az + t * abz;
        const perp = Math.hypot(m.x - projX, m.z - projZ);
        if (perp <= 1.35) {
          const d = t * Math.sqrt(abLenSq);
          if (!bestBlocker || d < bestBlocker.distBoss) {
            bestBlocker = { id: m.id, distBoss: d };
          }
        }
      }

      line.blockedBy = bestBlocker ? bestBlocker.id : null;
    }

    this.vfx.updateOrbLines(this.orbLines, this.candles, this.party, this.bossX, this.bossZ);
  }

  private resolveOrbLines(mode: 'block_all' | 'block_correct') {
    let unblockedCount = 0;
    let playerBlockedWell = false;
    let playerBlockedWrongInModeB = false;

    for (const line of this.orbLines) {
      const c = this.candles[line.candleId];
      if (!c) continue;
      const blocker = line.blockedBy ? this.party.find((p) => p.id === line.blockedBy) : null;
      const orbColor = line.element === 'fire' ? 0xff9a2e : 0x45e5ff;

      if (blocker) {
        this.vfx.spawnOrbProjectile(this.bossX, this.bossZ, blocker.x, blocker.z, orbColor, 0.32);
        this.vfx.spawnShockwave(blocker.x, blocker.z, 0xffe47a, 3.8, 0.45);
        if (blocker.isPlayer) {
          sound.playParry();
          if (mode === 'block_all') {
            playerBlockedWell = true;
          } else {
            if (c.lit === c.targetLit) {
              playerBlockedWell = true;
            } else {
              playerBlockedWrongInModeB = true;
            }
          }
        }
      } else {
        this.vfx.spawnOrbProjectile(this.bossX, this.bossZ, c.x, c.z, orbColor, 0.38);
        if (mode === 'block_all') {
          unblockedCount++;
          this.vfx.spawnShockwave(c.x, c.z, 0xff4242, 7.5, 0.65);
        } else {
          // Mode B: Unblocked projectile FLIPS candle state!
          c.lit = !c.lit;
          this.vfx.spawnShockwave(c.x, c.z, c.lit === c.targetLit ? 0x3cf2a6 : 0xff4242, 5.5, 0.55);
        }
      }
    }

    if (mode === 'block_all') {
      if (unblockedCount === 0) {
        this.perfectCount++;
        this.damageBoss(1200);
        sound.playPhaseClear();
        this.onToast({
          text: playerBlockedWell
            ? this.player.parrying
              ? '完美站線攔截彈道（無傷卸勢）！全場零引爆！'
              : '完美站線攔截彈道！全場零引爆！'
            : '全場彈道皆成功攔截！',
          tone: 'good',
        });
      } else if (unblockedCount >= 3) {
        this.damageRaid(
          100,
          '冰瑩·珠（全擋）',
          `有 ${unblockedCount} 條紅線無人阻擋，燭台連鎖引爆團滅！`,
          '看到「阻擋攻擊燭台的彈道」時，每條紅線都必須站上去攔截飛彈！'
        );
      } else {
        this.damageRaid(
          unblockedCount * 30,
          '冰瑩·珠（全擋）',
          `有 ${unblockedCount} 條紅線未阻擋，燭台引爆造成全團高傷！`,
          '找沒人擋的紅線站上去（線會變青綠色），就能攔截飛彈。'
        );
      }
    } else {
      if (playerBlockedWrongInModeB) {
        this.mistakes.push({
          phase: '冰瑩·珠（只擋正確）',
          reason: '你幫打叉（✗）的燭台擋了飛彈，害它無法翻轉為正確狀態！',
          tip: '看到「為狀態正確的燭台阻擋彈道」時，只擋 ✓、別擋 ✗！',
        });
        this.onToast({ text: '注意！你擋住了 ✗ 燭台的飛彈，它沒辦法翻正！', tone: 'warn' });
      } else if (playerBlockedWell) {
        this.perfectCount++;
        sound.playPhaseClear();
        this.onToast({ text: '判斷精準！成功守護 ✓ 燭台並讓 ✗ 燭台翻轉！', tone: 'good' });
      }
    }

    this.orbLines = [];
    this.vfx.setOrbLines([], this.candles, this.bossX, this.bossZ);
  }

  private setupPoemRound() {
    // Authentic traditional vertical right-to-left poem layout matching s1_poem_top.png & source 3:
    // Randomly pick either couplet of 杜牧《秋夕》:
    //   Pair 0: 天階夜色涼如水 (Right) / 臥看牽牛織女星 (Left)
    //   Pair 1: 銀燭秋光冷畫屏 (Right) / 輕羅小扇撲流螢 (Left)
    this.activePoemPair = POEM_PAIRS[Math.floor(Math.random() * POEM_PAIRS.length)];
    this.poemSlots = [];
    const line0Chars = [...this.activePoemPair[0]]; // Right column x = +5.2
    const line1Chars = [...this.activePoemPair[1]]; // Left column  x = -5.2

    // Pick 3 blanks from line 0 and 3 blanks from line 1 (total 6 blanks = 6 candles!)
    const blankIdx0 = [1, 3, 5];
    const blankIdx1 = [1, 3, 6];
    const chosenChars: string[] = [];

    line0Chars.forEach((ch, idx) => {
      const isBlank = blankIdx0.includes(idx);
      if (isBlank) chosenChars.push(ch);
      this.poemSlots.push({
        char: ch,
        line: 0,
        index: idx,
        x: 5.2,
        z: -10.5 + idx * 3.5,
        isBlank,
        occupiedBy: null,
      });
    });

    line1Chars.forEach((ch, idx) => {
      const isBlank = blankIdx1.includes(idx);
      if (isBlank) chosenChars.push(ch);
      this.poemSlots.push({
        char: ch,
        line: 1,
        index: idx,
        x: -5.2,
        z: -10.5 + idx * 3.5,
        isBlank,
        occupiedBy: null,
      });
    });

    // Shuffle and assign one poem character to each of the 6 candles
    const shuffled = [...chosenChars].sort(() => Math.random() - 0.5);
    this.candles.forEach((c, i) => {
      c.lit = false;
      c.poemChar = shuffled[i];
      c.poemClaimed = false;
    });
  }

  // ==================== PLAYER & AI INTERACTIONS ====================

  private findNearestCandle(x: number, z: number, maxDist = 3.8): CandleState | null {
    let best: CandleState | null = null;
    let bestD = maxDist;
    for (const c of this.candles) {
      const d = Math.hypot(x - c.x, z - c.z);
      if (d < bestD) {
        bestD = d;
        best = c;
      }
    }
    return best;
  }

  private getInteractHint(): string | null {
    const step = this.currentStep;
    if (!step) return null;

    if (this.activeBoss === 'xiaohan') {
      if (
        (step.mechanicId === 'xh_apocalypse' || step.mechanicId === 'xh_rainbow_arrow') &&
        this.bossShield > 0 &&
        Math.hypot(this.player.x - this.bossX, this.player.z - this.bossZ) <= 7.0
      ) {
        return t('[左鍵 / F] 集火擊破蕭翰護盾', '[Left-Click / F] Break Xiao Han Shield');
      }
      return null;
    }

    const c = this.findNearestCandle(this.player.x, this.player.z, 3.8);
    if (c) {
      const standName = getLang() === 'en' ? `Stand #${c.id + 1}` : c.label;
      if (c.hasVines) return t(`[F] 斬斷 ${c.label} 白綾`, `[F] Cut silk ribbons on ${standName}`);
      if (this.player.buff === 'fire') {
        return c.lit
          ? t(
              `[F] ⚠ ${c.label} 已燃燒（按 F 會誤炸！）`,
              `[F] Caution: ${standName} is ALREADY LIT (Explodes!)`
            )
          : t(
              `[F] 用螢火點燃 ${c.label}${c.poemChar && !c.poemClaimed ? `（領取「${c.poemChar}」）` : ''}`,
              `[F] Light ${standName} with Firefly${c.poemChar && !c.poemClaimed ? ` (Claim "${c.poemChar}")` : ''}`
            );
      }
      if (this.player.buff === 'ice') {
        return !c.lit
          ? t(
              `[F] ⚠ ${c.label} 已熄滅（按 F 會誤炸！）`,
              `[F] Caution: ${standName} is ALREADY UNLIT (Explodes!)`
            )
          : t(`[F] 用冰晶熄滅 ${c.label}`, `[F] Extinguish ${standName} with Ice`);
      }
    }

    if (step.mechanicId === 'sleeve_dance' && this.bossShield > 0) {
      if (Math.hypot(this.player.x - this.bossX, this.player.z - this.bossZ) <= 7.0) {
        return t('[左鍵 / F] 攻擊打破離思賦護盾', '[Left-Click / F] Break Gilded Lament Shield');
      }
    }

    return null;
  }

  private handlePlayerInteract() {
    if (!this.running || this.paused || this.ended) return;

    if (this.activeBoss === 'xiaohan') {
      if (
        this.bossShield > 0 &&
        Math.hypot(this.player.x - this.bossX, this.player.z - this.bossZ) <= 7.0
      ) {
        this.handlePlayerAttack();
      }
      return;
    }

    const c = this.findNearestCandle(this.player.x, this.player.z, 3.8);
    if (c) {
      // Clear white silk ribbons during 水袖舞
      if (c.hasVines) {
        this.damageVine(c, 55, true);
        this.charVisuals.get('player')?.triggerAttackAnim();
        return;
      }
      // Apply fire / ice buff to candle
      if (this.player.buff !== 'none') {
        this.applyBuffToCandle(this.player, c);
        return;
      }
      this.onToast({ text: '身上沒有【螢火】或【冰晶】屬性，無法操作燭台！', tone: 'warn' });
      return;
    }

    // Attack boss shield if pressing F near boss during 水袖舞
    if (
      this.currentStep?.mechanicId === 'sleeve_dance' &&
      this.bossShield > 0 &&
      Math.hypot(this.player.x - this.bossX, this.player.z - this.bossZ) <= 7.0
    ) {
      this.handlePlayerAttack();
    }
  }

  private handlePlayerAttack() {
    if (!this.running || this.paused || this.ended) return;
    this.charVisuals.get('player')?.triggerAttackAnim();

    // Attack nearby silk-bound candle
    const c = this.findNearestCandle(this.player.x, this.player.z, 4.0);
    if (c && c.hasVines) {
      this.damageVine(c, 45, true);
      return;
    }

    // Attack boss (breaks shield during 水袖舞 / 毀天滅地 / 長虹貫日, or deals light chip DPS)
    const distBoss = Math.hypot(this.player.x - this.bossX, this.player.z - this.bossZ);
    if (distBoss <= 7.0) {
      const fxCol = this.activeBoss === 'xiaohan' ? 0xffb347 : 0x9cf7ff;
      if (this.bossShield > 0) {
        this.bossShield = Math.max(0, this.bossShield - 105);
        this.vfx.spawnShockwave(this.bossX, this.bossZ, fxCol, 4.4, 0.3);
        if (this.bossShield === 0) {
          sound.playPhaseClear();
          this.onToast({
            text: this.activeBoss === 'xiaohan' ? '蕭翰護盾已擊破！' : '離思賦護盾已擊破！',
            tone: 'good',
          });
        }
      } else {
        this.damageBoss(40);
        this.vfx.spawnShockwave(this.bossX, this.bossZ, fxCol, 2.5, 0.22);
      }
    }
  }

  private handlePlayerParry() {
    if (!this.running || this.paused || this.ended) return;
    this.vfx.spawnShockwave(this.player.x, this.player.z, 0xfff2cc, 2.0, 0.24);
  }

  private handleSpecialYu() {
    if (!this.running || this.paused || this.ended) return;
    this.vfx.spawnShockwave(this.player.x, this.player.z, 0xffd154, 3.4, 0.4);
  }

  private handleSpecialJi() {
    if (!this.running || this.paused || this.ended) return;
    this.vfx.spawnShockwave(this.player.x, this.player.z, 0xff7b29, 4.2, 0.45);
  }

  private damageVine(candle: CandleState, dmg: number, byPlayer: boolean) {
    if (!candle.hasVines) return;
    candle.vineHp = Math.max(0, candle.vineHp - dmg);
    if (byPlayer) {
      sound.playAttack();
      this.vfx.spawnShockwave(candle.x, candle.z, 0xbceeff, 3.2, 0.3);
    }
    if (candle.vineHp <= 0) {
      candle.hasVines = false;
      if (byPlayer) {
        sound.playPhaseClear();
        this.onToast({ text: `已清除 ${candle.label} 的白綾！`, tone: 'good' });
      }
    }
  }

  private applyBuffToCandle(member: PartyMemberState, candle: CandleState) {
    if (member.buff === 'fire') {
      if (!candle.lit) {
        candle.lit = true;
        member.buff = 'none';
        this.vfx.spawnShockwave(candle.x, candle.z, 0xffa43b, 4.5, 0.45);
        if (member.isPlayer) {
          sound.playIgnite();
          if (candle.poemChar && !candle.poemClaimed) {
            candle.poemClaimed = true;
            member.poemChar = candle.poemChar;
            this.onToast({
              text: `點燃 ${candle.label}，獲得詩文文字「${candle.poemChar}」！`,
              tone: 'good',
            });
          } else {
            this.onToast({ text: `已點燃 ${candle.label}！`, tone: 'good' });
          }
        } else if (candle.poemChar && !candle.poemClaimed) {
          candle.poemClaimed = true;
          member.poemChar = candle.poemChar;
        }
      } else if (member.isPlayer) {
        // Player mistakenly used Fire on an already lit candle -> Raid explosion!
        member.buff = 'none';
        this.damageRaid(
          22,
          this.currentStep?.name ?? '燭台互動',
          `用【螢火】誤觸已經燃燒的 ${candle.label}，引發全團爆炸！`,
          '螢火只能點燃「熄滅中」的燭台；已燃燒的燭台要用「冰晶」熄滅。'
        );
      }
    } else if (member.buff === 'ice') {
      if (candle.lit) {
        candle.lit = false;
        member.buff = 'none';
        this.vfx.spawnShockwave(candle.x, candle.z, 0x45e5ff, 4.5, 0.45);
        if (member.isPlayer) {
          sound.playExtinguish();
          this.onToast({ text: `已熄滅 ${candle.label}！`, tone: 'good' });
        }
      } else if (member.isPlayer) {
        // Player mistakenly used Ice on an already extinguished candle -> Raid explosion!
        member.buff = 'none';
        this.damageRaid(
          22,
          this.currentStep?.name ?? '燭台互動',
          `用【冰晶】誤觸已經熄滅的 ${candle.label}，引發全團爆炸！`,
          '冰晶只能熄滅「燃燒中」的燭台；熄滅中的燭台要用「螢火」點燃。'
        );
      }
    }
  }

  // ==================== LOOP & SEQUENCING ====================

  private advanceStep() {
    const prevChapter = this.currentStep?.chapterIndex ?? -1;
    this.stepIdx++;
    if (this.stepIdx >= this.timeline.length) {
      const msg =
        this.activeBoss === 'xiaohan'
          ? '恭喜通關！已熟練掌握蕭翰全部核心機制與【御／疾】節奏！'
          : '恭喜通關！已熟練掌握離思賦全部核心機制！';
      this.finishRaid(true, msg);
      return;
    }

    this.currentStep = this.timeline[this.stepIdx];
    this.stepElapsed = 0;
    this.lastCountdownSec = 99;
    // Reset Boss 2 shared G cooldown between phases (simulates normal DPS filler between mechanics in real raid!)
    if (this.activeBoss === 'xiaohan' && prevChapter !== -1 && this.currentStep.chapterIndex !== prevChapter) {
      this.controller.resetSpecialCooldown();
    }
    this.currentStep.onStart();
  }

  private updateXiaoHanAi(dt: number) {
    const mech = this.currentStep?.mechanicId ?? 'idle';
    for (let i = 1; i < this.party.length; i++) {
      const ai = this.party[i];
      const idx = i - 1; // 0..8
      let tx = this.bossX + Math.cos((idx / 9) * Math.PI * 2) * 5.2;
      let tz = this.bossZ + Math.sin((idx / 9) * Math.PI * 2) * 5.2;
      let wantShield = false;
      let wantMount = false;

      if (mech === 'xh_arrow_rain') {
        if (idx === 0) {
          tx = 16.5;
          tz = -8.5;
        }
      } else if (mech === 'xh_sandstorm') {
        const a = (idx / 9) * Math.PI * 2;
        tx = Math.cos(a) * 15.2;
        tz = Math.sin(a) * 15.2;
        if (Math.hypot(ai.x, ai.z) > 12.6) wantShield = true;
      } else if (mech === 'xh_frenzy_slash') {
        // Retreat to South spawn center crescent (outside massive golden circle & away from side fire)
        tx = ((idx % 3) - 1) * 1.4;
        tz = 17.5 + Math.floor(idx / 3) * 1.4;
      } else if (mech === 'xh_bathfire') {
        // Immediately mount 【疾】 and ride through fire to behind Xiao Han (North sanctuary)
        wantMount = true;
        if (ai.z > -8) {
          tx = 4.5 + (idx % 3) * 1.2;
          tz = -15.5;
        } else {
          tx = ((idx % 5) - 2) * 2.1;
          tz = -15.8 - Math.floor(idx / 5) * 1.5;
        }
      } else if (mech === 'xh_apocalypse') {
        const a = (idx / 9) * Math.PI * 2;
        tx = this.bossX + Math.cos(a) * 3.8;
        tz = this.bossZ + Math.sin(a) * 3.8;
        if (this.bossShield > 0 && Math.hypot(ai.x - this.bossX, ai.z - this.bossZ) < 5.5) {
          this.bossShield = Math.max(0, this.bossShield - 5.2 * dt);
        }
      } else if (mech === 'xh_boulder') {
        wantMount = true;
        // AI smashes boulders 0, 1, 2 (leaving boulder 3 for the player, or helps clean up after 7.2s)
        const targetBoulder =
          idx < 3
            ? this.xhBoulders[idx]
            : this.stepElapsed > 7.2
            ? this.xhBoulders.find((b) => b.alive)
            : undefined;
        if (targetBoulder && targetBoulder.alive) {
          tx = targetBoulder.x;
          tz = targetBoulder.z;
        } else {
          const a = (idx / 9) * Math.PI * 2;
          tx = Math.cos(a) * 16.5;
          tz = Math.sin(a) * 16.5;
        }
      } else if (mech === 'xh_share') {
        const leftGroup = idx < 5;
        const cx = leftGroup ? -9.5 : 9.5;
        const cz = 4.5;
        const sub = leftGroup ? idx : idx - 5;
        const a = (sub / 5) * Math.PI * 2;
        tx = cx + Math.cos(a) * 2.0;
        tz = cz + Math.sin(a) * 2.0;
        if (this.stepElapsed > 3.2 && Math.hypot(ai.x - cx, ai.z - cz) < 4.5) {
          wantShield = true;
        }
      } else if (mech === 'xh_chain') {
        wantMount = true;
        if (ai.id === this.xhChainPartnerId) {
          // Ride toward opposite edge away from player!
          const dx = ai.x - this.player.x;
          const dz = ai.z - this.player.z;
          const len = Math.max(0.1, Math.hypot(dx, dz));
          tx = (dx / len) * 18.5;
          tz = (dz / len) * 18.5;
        } else {
          const a = (idx / 9) * Math.PI * 2;
          tx = Math.cos(a) * 17.5;
          tz = Math.sin(a) * 17.5;
        }
      } else if (mech === 'xh_rainbow_arrow') {
        if (idx === 0 && this.stepElapsed < 9.5) {
          tx = 0;
          tz = -11.5;
          if (Math.hypot(ai.x - tx, ai.z - tz) < 1.8) wantShield = true;
        } else if (idx === 2 && this.stepElapsed < 9.5) {
          tx = -11.5;
          tz = 0;
          if (Math.hypot(ai.x - tx, ai.z - tz) < 1.8) wantShield = true;
        } else if (idx === 3 && this.stepElapsed < 9.5) {
          tx = 11.5;
          tz = 0;
          if (Math.hypot(ai.x - tx, ai.z - tz) < 1.8) wantShield = true;
        } else {
          const a = (idx / 9) * Math.PI * 2;
          tx = Math.cos(a) * 3.8;
          tz = Math.sin(a) * 3.8;
          if (this.bossShield > 0 && Math.hypot(ai.x, ai.z) < 5.5) {
            this.bossShield = Math.max(0, this.bossShield - 8.2 * dt);
          }
        }
      }

      ai.shielding = wantShield;
      ai.mounted = wantMount;

      const dx = tx - ai.x;
      const dz = tz - ai.z;
      const dist = Math.hypot(dx, dz);
      const speed = wantMount ? 17.5 : wantShield ? 0 : 9.2;
      if (dist > 0.35) {
        const step = Math.min(dist, speed * dt);
        ai.x += (dx / dist) * step;
        ai.z += (dz / dist) * step;
        ai.yaw = Math.atan2(dx, dz);
      } else if (mech === 'xh_rainbow_arrow' && wantShield) {
        // Face OUTWARD toward the outer archer so front 【御】 blocks arrows!
        ai.yaw = Math.atan2(ai.x, ai.z);
      } else {
        ai.yaw = Math.atan2(this.bossX - ai.x, this.bossZ - ai.z);
      }

      const r = Math.hypot(ai.x, ai.z);
      if (r > ARENA_RADIUS - 1.1) {
        ai.x = (ai.x / r) * (ARENA_RADIUS - 1.1);
        ai.z = (ai.z / r) * (ARENA_RADIUS - 1.1);
      }
    }
  }

  private loop = (now: number) => {
    this.rafId = requestAnimationFrame(this.loop);
    const dt = Math.max(0, Math.min(0.05, (now - this.lastFrameTime) / 1000));
    this.lastFrameTime = now;

    if (this.running && !this.paused && !this.ended) {
      this.elapsedTime += dt;

      // Smoothly move Boss toward current phase/tank position
      const bLerp = Math.min(1, dt * 3.5);
      this.bossX += (this.bossTargetX - this.bossX) * bLerp;
      this.bossZ += (this.bossTargetZ - this.bossZ) * bLerp;
      this.bossVis.group.position.set(this.bossX, 0, this.bossZ);
      this.xhBossVis.group.position.set(this.bossX, 0, this.bossZ);

      if (this.currentStep) {
        this.stepElapsed += dt;
        const progress = Math.min(1, this.stepElapsed / this.currentStep.duration);
        const rem = Math.max(0, this.currentStep.duration - this.stepElapsed);
        const remCeil = Math.ceil(rem);
        if (
          remCeil <= 3 &&
          remCeil >= 1 &&
          remCeil < this.lastCountdownSec &&
          this.currentStep.duration >= 4.0 &&
          this.currentStep.accent !== 'neutral'
        ) {
          this.lastCountdownSec = remCeil;
          sound.playCountdownTick(remCeil === 1);
        }
        this.currentStep.onTick?.(dt, progress);

        if (this.stepElapsed >= this.currentStep.duration) {
          this.currentStep.onResolve();
          if (!this.ended) {
            this.advanceStep();
          }
        }
      }

      // Update player & camera
      const overhead = this.currentStep?.mechanicId === 'poem_verify';
      this.controller.update(dt, this.player, this.camera, overhead);

      // Update AI teammates & Boss 2 persistent fire pool hazard
      if (this.activeBoss === 'xiaohan') {
        this.updateXiaoHanAi(dt);
        if (!this.player.mounted && this.xhVfx.isPointInFirePool(this.player.x, this.player.z)) {
          this.xhFireBurnCooldown -= dt;
          if (this.xhFireBurnCooldown <= 0) {
            this.xhFireBurnCooldown = 1.1;
            this.raidHp = Math.max(10, this.raidHp - 5);
            this.onToast({ text: '踩到箭雨火池！請避開火區或長按 G【疾】穿越！', tone: 'warn' });
          }
        }
      } else {
        this.aiManager.update(dt, this.elapsedTime, this.party, {
          mechanicId: this.currentStep?.mechanicId ?? 'idle',
          candles: this.candles,
          pickups: this.pickups,
          starMarks: this.starMarks,
          orbLines: this.orbLines,
          poemSlots: this.poemSlots,
          bossX: this.bossX,
          bossZ: this.bossZ,
          bossShield: this.bossShield,
          player: this.player,
          onAiInteractCandle: (ai, candle) => this.applyBuffToCandle(ai, candle),
          onAiAttackBoss: (_ai, dmg) => {
            if (this.bossShield > 0) {
              this.bossShield = Math.max(0, this.bossShield - dmg);
            }
          },
          onAiClearVine: (_ai, candle, dmg) => this.damageVine(candle, dmg, false),
        });
      }
    } else {
      // Gentle scenic camera orbit on title/end screen
      const t = now * 0.00025;
      this.camera.position.set(Math.sin(t) * 18, 10.5, Math.cos(t) * 18 + 2);
      this.camera.lookAt(0, 3.5, -5);
    }

    // Update 3D visuals
    const animTime = now * 0.001;
    if (this.activeBoss === 'xiaohan') {
      this.xhArena.update(animTime);
      this.xhBossVis.update(animTime, this.bossShield / this.bossMaxShield, Boolean(this.currentStep));
      this.xhVfx.update(animTime);
    } else {
      this.arena.update(dt, animTime, this.candles, this.screenMode, this.activePoemPair);
      this.bossVis.update(
        animTime,
        this.bossShield / this.bossMaxShield,
        Boolean(this.currentStep),
        this.currentStep?.accent ?? 'neutral'
      );
    }
    this.vfx.update(dt);

    for (const m of this.party) {
      const vis = this.charVisuals.get(m.id);
      if (!vis) continue;
      const spd = m.isPlayer ? this.controller.currentSpeed : this.activeBoss === 'xiaohan' ? 8 : this.aiManager.getSpeed(m.id);
      vis.update(dt, animTime, m, spd);
    }

    this.renderer.render(this.scene, this.camera);
    this.emitSnapshot();
  };

  private computeOffscreenWrongMarkers(): OffscreenWrongMarker[] {
    if (
      this.activeBoss === 'xiaohan' ||
      !this.running ||
      this.ended ||
      this.currentStep?.mechanicId === 'poem_verify'
    ) {
      return [];
    }
    const markers: OffscreenWrongMarker[] = [];
    const proj = new THREE.Vector3();

    for (const c of this.candles) {
      if (!c.showCheck || c.lit === c.targetLit) continue;
      proj.set(c.x, 4.2, c.z).project(this.camera);
      const behind = proj.z > 1;
      const nx = behind ? -proj.x : proj.x;
      const ny = behind ? -proj.y : proj.y;

      if (!behind && Math.abs(nx) <= 0.92 && Math.abs(ny) <= 0.88) continue;

      const angle = Math.atan2(-ny, nx);
      const edgeX = 0.5 + Math.cos(angle) * 0.44;
      const edgeY = 0.5 + Math.sin(angle) * 0.4;
      markers.push({
        candleId: c.id,
        screenX: THREE.MathUtils.clamp(edgeX, 0.06, 0.94),
        screenY: THREE.MathUtils.clamp(edgeY, 0.14, 0.84),
        angleDeg: (angle * 180) / Math.PI,
      });
    }
    return markers;
  }

  private emitSnapshot() {
    const step = this.currentStep;
    const castProgress = step ? Math.min(1, this.stepElapsed / step.duration) : 0;
    const castRemaining = step ? Math.max(0, step.duration - this.stepElapsed) : 0;

    const playerStarMark = this.starMarks.find((m) => m.targetId === 'player');
    const bossName =
      this.activeBoss === 'xiaohan' ? t('蕭翰', 'Xiao Han') : t('離思賦', 'Gilded Lament');

    this.onSnapshot({
      bossId: this.activeBoss,
      bossName,
      running: this.running,
      paused: this.paused,
      ended: this.ended,
      victory: this.victory,
      endReason: trEngine(this.endReason),
      mode: this.mode,
      coachingEnabled: this.coachingEnabled,
      muted: sound.muted,

      chapterIndex: step?.chapterIndex ?? 1,
      chapterTotal: this.totalChapters,
      chapterTitle: step
        ? trEngine(step.chapterTitle)
        : t(`白裳歿天狼・${bossName}`, `Gilded Wolf · ${bossName}`),

      bossHp: this.bossHp,
      bossMaxHp: this.bossMaxHp,
      bossShield: this.bossShield,
      bossMaxShield: this.bossMaxShield,
      bossX: this.bossX,
      bossZ: this.bossZ,

      raidHp: this.raidHp,
      raidMaxHp: this.raidMaxHp,

      mechanicId: step?.mechanicId ?? 'idle',
      mechanicName: step ? trEngine(step.name) : '',
      mechanicPrompt: step ? trEngine(step.prompt) : '',
      mechanicSubPrompt: step ? trEngine(step.subPrompt) : '',
      mechanicAccent: step?.accent ?? 'neutral',
      castProgress,
      castRemaining,
      coachHint: step ? trEngine(step.coachHint) : '',

      candles: this.candles,
      offscreenWrongs: this.computeOffscreenWrongMarkers(),
      pickups: this.pickups,
      party: this.party,
      player: this.player,

      interactHint: this.running && !this.paused && !this.ended ? this.getInteractHint() : null,
      playerStarElement: playerStarMark ? playerStarMark.element : 'none',
      dashCooldown: this.controller.dashCooldown,
      parryCooldown: this.controller.parryCooldown,
      attackCooldown: this.controller.attackCooldown,
      specialHoldProgress: this.controller.specialHoldProgress,
      yuCooldown: this.controller.yuCooldown,
      jiCooldown: this.controller.jiCooldown,
      yuRemaining: this.controller.yuTimer,
      yuDuration: PlayerController.YU_DURATION,
      yuActive: Boolean(this.player.shielding),
      jiActive: Boolean(this.player.mounted),
      chainBroken: this.xhChainBroken,
      bouldersRemaining: this.xhBoulders.filter((b) => b.alive).length,
      arrowBlockProgress:
        step?.mechanicId === 'xh_rainbow_arrow'
          ? this.xhArrowPlayerSuccess
            ? 1
            : Math.min(1, this.xhArrowBlockedDuration / 2.8)
          : undefined,

      overheadCamera: step?.mechanicId === 'poem_verify',
      pointerLocked: this.controller.pointerLocked,
      mistakes: this.mistakes,
      perfectCount: this.perfectCount,
      elapsedTime: this.elapsedTime,
    });
  }

  private handleResize() {
    const w = this.container.clientWidth;
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }
}
