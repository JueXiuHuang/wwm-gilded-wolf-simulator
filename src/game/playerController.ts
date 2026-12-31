import * as THREE from 'three';
import { PartyMemberState } from '../types';
import { ARENA_RADIUS } from './constants';
import { sound } from '../audio';

export interface PlayerActions {
  onInteract: () => void;
  onAttack: () => void;
  onParry: () => void;
  onSpecialYu: () => void;
  onSpecialJi: () => void;
  onJumpSplash: (x: number, z: number) => void;
  onToggleCheatSheet: () => void;
  onToggleCoachingHotkey: () => void;
  onToggleRadarHotkey: () => void;
  onRestart: () => void;
  onToggleMenu: () => void;
}

export class PlayerController {
  private keys = new Set<string>();
  public cameraYaw = 0; // 0 = looking toward -Z (North, toward Boss & Painting Screen)
  public cameraPitch = 0.36;
  public cameraDist = 17.5;

  public pointerLocked = false;
  private justUnlockedAt = 0;

  private vy = 0;
  public dashTimer = 0;
  public dashCooldown = 0;
  private dashDirX = 0;
  private dashDirZ = -1;

  public parryTimer = 0;
  public parryCooldown = 0;
  public attackCooldown = 0;
  public currentSpeed = 0;

  // Boss 2 special skill G (shared 10s CD, faithful to real game!):
  // Tap (<0.20s) = 御 (shield 4.0s rooted), Hold (>=0.20s) = 疾 (warhorse 4.5s auto-gallop)
  public static readonly YU_DURATION = 4.0;
  public static readonly JI_DURATION = 4.5;
  public static readonly YU_COOLDOWN = 10.0;
  public static readonly G_HOLD_THRESHOLD = 0.2;
  public specialGMode = false;
  private gHeld = false;
  private gHoldTime = 0;
  private gTriggeredJi = false;
  private lmbHeld = false;
  private snapFacingToCamera = false;
  public yuTimer = 0;
  public yuCooldown = 0;
  public jiTimer = 0;
  public jiCooldown = 0;
  public speedMultiplier = 1;

  private smoothCamPos = new THREE.Vector3(0, 11, 29);
  private smoothLookAt = new THREE.Vector3(0, 2, 0);

  private domElement: HTMLElement;
  private actions: PlayerActions;
  private active = false;

  constructor(domElement: HTMLElement, actions: PlayerActions) {
    this.domElement = domElement;
    this.actions = actions;
    this.bindEvents();
  }

  public setActive(active: boolean) {
    this.active = active;
    if (!active) {
      this.keys.clear();
      this.lmbHeld = false;
      this.gHeld = false;
      this.gHoldTime = 0;
      if (document.pointerLockElement === this.domElement) {
        document.exitPointerLock?.();
      }
    }
  }

  public get specialHoldProgress(): number {
    if (!this.gHeld || this.gTriggeredJi || this.yuCooldown > 0.05) return 0;
    return Math.min(1, this.gHoldTime / PlayerController.G_HOLD_THRESHOLD);
  }

  public resetSpecialCooldown() {
    this.yuCooldown = 0;
    this.jiCooldown = 0;
  }

  public resetCamera() {
    this.cameraYaw = 0;
    this.cameraPitch = 0.36;
    this.cameraDist = 17.5;
    this.vy = 0;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.parryTimer = 0;
    this.parryCooldown = 0;
    this.attackCooldown = 0;
    this.gHeld = false;
    this.gHoldTime = 0;
    this.gTriggeredJi = false;
    this.lmbHeld = false;
    this.snapFacingToCamera = false;
    this.yuTimer = 0;
    this.yuCooldown = 0;
    this.jiTimer = 0;
    this.jiCooldown = 0;
    this.speedMultiplier = 1;
  }

  public requestPointerLock() {
    if (!this.active || this.pointerLocked) return;
    try {
      const p = this.domElement.requestPointerLock?.() as unknown as Promise<void> | undefined;
      p?.catch?.(() => {});
    } catch {
      // Ignore if browser blocks pointer lock outside gesture
    }
  }

  public releasePointerLock() {
    if (document.pointerLockElement === this.domElement) {
      document.exitPointerLock?.();
    }
  }

  private bindEvents() {
    window.addEventListener('keydown', (e) => {
      const code = e.code;

      if (code === 'Tab') {
        e.preventDefault();
        this.releasePointerLock();
        this.actions.onToggleCheatSheet();
        return;
      }

      if (code === 'AltLeft' || code === 'AltRight') {
        if (this.pointerLocked) {
          e.preventDefault();
          this.releasePointerLock();
        }
        return;
      }

      if (code === 'Escape') {
        // First Esc releases pointer lock (handled natively by browser); second Esc opens menu
        if (!this.pointerLocked && performance.now() - this.justUnlockedAt > 250) {
          this.actions.onToggleMenu();
        }
        return;
      }

      if (code === 'KeyR' && !e.repeat) {
        this.actions.onRestart();
        return;
      }

      if (code === 'KeyH' && !e.repeat && this.active) {
        this.actions.onToggleCoachingHotkey();
        return;
      }

      if (code === 'KeyM' && !e.repeat && this.active) {
        this.actions.onToggleRadarHotkey();
        return;
      }

      if (!this.active) return;

      if (code === 'Space') {
        e.preventDefault();
      }

      if (!this.keys.has(code)) {
        this.keys.add(code);
        if (code === 'KeyF') {
          this.actions.onInteract();
        } else if (code === 'KeyG') {
          if (this.specialGMode) {
            this.gHeld = true;
            this.gHoldTime = 0;
            this.gTriggeredJi = false;
          } else {
            this.tryParry();
          }
        } else if (code === 'KeyE') {
          this.tryParry();
        } else if (code === 'ShiftLeft' || code === 'ShiftRight') {
          this.tryDash();
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      if (e.code === 'KeyG' && this.specialGMode && this.gHeld) {
        if (!this.gTriggeredJi && this.gHoldTime < PlayerController.G_HOLD_THRESHOLD) {
          this.trySpecialYu();
        }
        this.gHeld = false;
        this.gHoldTime = 0;
        this.gTriggeredJi = false;
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.lmbHeld = false;
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.lmbHeld = false;
      this.gHeld = false;
      this.gHoldTime = 0;
    });

    this.domElement.addEventListener('contextmenu', (e) => {
      e.preventDefault();
    });

    this.domElement.addEventListener('mousedown', (e) => {
      if (!this.active) return;
      sound.unlock();

      // Clicking the 3D canvas while unlocked re-engages free mouse-look immediately
      if (!this.pointerLocked) {
        this.requestPointerLock();
        return;
      }

      // When locked, left & right mouse buttons are 100% dedicated to combat!
      if (e.button === 0) {
        this.lmbHeld = true;
        this.tryAttack();
      } else if (e.button === 2) {
        this.tryParry();
      }
    });

    window.addEventListener('mousemove', (e) => {
      if (!this.active || !this.pointerLocked) return;
      this.cameraYaw -= e.movementX * 0.0028;
      this.cameraPitch = THREE.MathUtils.clamp(
        this.cameraPitch + e.movementY * 0.0022,
        0.15,
        1.12
      );
    });

    this.domElement.addEventListener(
      'wheel',
      (e) => {
        if (!this.active) return;
        this.cameraDist = THREE.MathUtils.clamp(this.cameraDist + e.deltaY * 0.01, 9.0, 28.0);
      },
      { passive: true }
    );

    document.addEventListener('pointerlockchange', () => {
      const wasLocked = this.pointerLocked;
      this.pointerLocked = document.pointerLockElement === this.domElement;
      if (wasLocked && !this.pointerLocked) {
        this.justUnlockedAt = performance.now();
      }
    });
  }

  private hasMoveInput(): boolean {
    return (
      this.keys.has('KeyW') ||
      this.keys.has('KeyS') ||
      this.keys.has('KeyA') ||
      this.keys.has('KeyD') ||
      this.keys.has('ArrowUp') ||
      this.keys.has('ArrowDown') ||
      this.keys.has('ArrowLeft') ||
      this.keys.has('ArrowRight')
    );
  }

  private tryDash() {
    if (this.dashCooldown > 0) return;
    if (this.yuTimer > 0) {
      this.yuTimer = 0; // dodging cancels rooted 【御】 shield stance
    }
    // If stationary, dash forward along the camera's look direction instead of stale last movement
    if (!this.hasMoveInput()) {
      this.dashDirX = -Math.sin(this.cameraYaw);
      this.dashDirZ = -Math.cos(this.cameraYaw);
    }
    this.dashTimer = 0.24;
    this.dashCooldown = 1.4;
    sound.playDash();
  }

  private tryParry() {
    if (this.parryCooldown > 0) return;
    if (!this.hasMoveInput()) this.snapFacingToCamera = true;
    this.parryTimer = 0.42;
    this.parryCooldown = 0.75;
    sound.playParry();
    this.actions.onParry();
  }

  private tryAttack() {
    if (this.attackCooldown > 0 || this.yuTimer > 0) return;
    if (!this.hasMoveInput()) this.snapFacingToCamera = true;
    this.attackCooldown = 0.3;
    sound.playAttack();
    this.actions.onAttack();
  }

  private trySpecialYu() {
    if (this.yuCooldown > 0) return;
    this.jiTimer = 0; // dismount to raise shield
    this.snapFacingToCamera = true; // ALWAYS face camera look direction when raising directional 【御】 shield!
    this.yuTimer = PlayerController.YU_DURATION;
    this.yuCooldown = PlayerController.YU_COOLDOWN;
    this.jiCooldown = PlayerController.YU_COOLDOWN;
    sound.playParry();
    this.actions.onSpecialYu();
  }

  private trySpecialJi() {
    if (this.jiCooldown > 0 || this.yuCooldown > 0) return;
    this.yuTimer = 0; // drop shield to mount warhorse
    this.jiTimer = PlayerController.JI_DURATION;
    this.yuCooldown = PlayerController.YU_COOLDOWN;
    this.jiCooldown = PlayerController.YU_COOLDOWN;
    sound.playMount();
    this.actions.onSpecialJi();
  }

  public update(
    dt: number,
    player: PartyMemberState,
    camera: THREE.PerspectiveCamera,
    overheadMode: boolean
  ) {
    // Cooldowns
    this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    this.parryCooldown = Math.max(0, this.parryCooldown - dt);
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.yuCooldown = Math.max(0, this.yuCooldown - dt);
    this.jiCooldown = Math.max(0, this.jiCooldown - dt);

    // Smooth hold-LMB auto-attack for shield-break phases (no frantic clicking needed!)
    if (this.active && this.pointerLocked && this.lmbHeld && this.attackCooldown <= 0 && this.yuTimer <= 0) {
      this.tryAttack();
    }

    // Boss 2 G-key hold detection (>= 0.20s => 疾 warhorse!)
    if (this.active && this.specialGMode && this.gHeld && !this.gTriggeredJi) {
      this.gHoldTime += dt;
      if (this.gHoldTime >= PlayerController.G_HOLD_THRESHOLD) {
        this.gTriggeredJi = true;
        this.trySpecialJi();
      }
    }

    if (this.parryTimer > 0) this.parryTimer = Math.max(0, this.parryTimer - dt);
    if (this.yuTimer > 0) this.yuTimer = Math.max(0, this.yuTimer - dt);
    if (this.jiTimer > 0) this.jiTimer = Math.max(0, this.jiTimer - dt);

    player.parrying = this.parryTimer > 0;
    player.shielding = this.yuTimer > 0;
    player.mounted = this.jiTimer > 0;

    // Snap character facing to camera forward direction when raising 【御】 or attacking/parrying stationary
    if (this.snapFacingToCamera) {
      this.snapFacingToCamera = false;
      if (!overheadMode) {
        player.yaw = Math.atan2(-Math.sin(this.cameraYaw), -Math.cos(this.cameraYaw));
      }
    }

    // Input direction
    let moveForward = 0;
    let moveRight = 0;
    if (this.active) {
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveForward += 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveForward -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveRight += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveRight -= 1;
    }

    // Compute world-space movement vector
    let dirX = 0;
    let dirZ = 0;
    if (moveForward !== 0 || moveRight !== 0) {
      const len = Math.hypot(moveForward, moveRight);
      const nf = moveForward / len;
      const nr = moveRight / len;

      if (overheadMode) {
        dirX = nr;
        dirZ = -nf;
      } else {
        const sinY = Math.sin(this.cameraYaw);
        const cosY = Math.cos(this.cameraYaw);
        dirX = -sinY * nf + cosY * nr;
        dirZ = -cosY * nf - sinY * nr;
      }

      this.dashDirX = dirX;
      this.dashDirZ = dirZ;
    } else if (player.mounted && !overheadMode) {
      // Real-game 【疾】 warhorse surges forward automatically along camera direction when WASD isn't pressed!
      dirX = -Math.sin(this.cameraYaw);
      dirZ = -Math.cos(this.cameraYaw);
      this.dashDirX = dirX;
      this.dashDirZ = dirZ;
    }

    const baseSpeed = (player.mounted ? 20.5 : 10.6) * (player.mounted ? 1 : this.speedMultiplier);
    let speed = 0;

    if (player.shielding) {
      // Real-game 【御】 stance: planted firmly in place (cannot walk/turn; Shift dodge cancels stance)
      player.dashing = false;
      speed = 0;
    } else if (this.dashTimer > 0) {
      this.dashTimer = Math.max(0, this.dashTimer - dt);
      player.dashing = true;
      speed = baseSpeed * 2.25;
      player.x += this.dashDirX * speed * dt;
      player.z += this.dashDirZ * speed * dt;
      player.yaw = Math.atan2(this.dashDirX, this.dashDirZ);
    } else {
      player.dashing = false;
      if (dirX !== 0 || dirZ !== 0) {
        speed = baseSpeed;
        player.x += dirX * speed * dt;
        player.z += dirZ * speed * dt;

        const targetYaw = Math.atan2(dirX, dirZ);
        let diff = targetYaw - player.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        player.yaw += diff * Math.min(1, dt * 16);
      }
    }
    this.currentSpeed = speed;

    // Jump & gravity (disabled while planted in 【御】 shield stance)
    if (this.active && !player.shielding && this.keys.has('Space') && player.y <= 0.01) {
      this.vy = 9.8;
      sound.playJump();
      this.actions.onJumpSplash(player.x, player.z);
    }
    if (player.y > 0 || this.vy > 0) {
      this.vy -= 25 * dt;
      player.y += this.vy * dt;
      if (player.y <= 0) {
        player.y = 0;
        if (this.vy < -3) {
          this.actions.onJumpSplash(player.x, player.z);
        }
        this.vy = 0;
      }
    }

    // Clamp to arena circle
    const dist = Math.hypot(player.x, player.z);
    const maxR = ARENA_RADIUS - 0.9;
    if (dist > maxR) {
      player.x = (player.x / dist) * maxR;
      player.z = (player.z / dist) * maxR;
    }

    // Update camera smoothly
    const desiredCam = new THREE.Vector3();
    const desiredLook = new THREE.Vector3();

    if (overheadMode) {
      desiredCam.set(0, 32, 3.0);
      desiredLook.set(0, 0, 0);
    } else {
      const horiz = Math.cos(this.cameraPitch) * this.cameraDist;
      const vert = Math.sin(this.cameraPitch) * this.cameraDist;
      desiredCam.set(
        player.x + Math.sin(this.cameraYaw) * horiz,
        Math.max(2.2, player.y + 2.4 + vert),
        player.z + Math.cos(this.cameraYaw) * horiz
      );
      desiredLook.set(player.x, player.y + 2.2, player.z);
    }

    const lerpAmt = Math.min(1, dt * (overheadMode ? 5 : 18));
    this.smoothCamPos.lerp(desiredCam, lerpAmt);
    this.smoothLookAt.lerp(desiredLook, lerpAmt);

    camera.position.copy(this.smoothCamPos);
    camera.lookAt(this.smoothLookAt);
  }
}
