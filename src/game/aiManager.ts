import {
  CandleState,
  MechanicId,
  OrbLine,
  PartyMemberState,
  PickupCircle,
  PoemSlot,
  StarMark,
} from '../types';
import { ARENA_RADIUS } from './constants';

interface AiAgentMeta {
  id: string;
  targetX: number;
  targetZ: number;
  speed: number;
  assignedCandleId: number | null;
  interactCooldown: number;
  attackTimer: number;
}

export interface AiContext {
  mechanicId: MechanicId;
  candles: CandleState[];
  pickups: PickupCircle[];
  starMarks: StarMark[];
  orbLines: OrbLine[];
  poemSlots: PoemSlot[];
  bossX: number;
  bossZ: number;
  bossShield: number;
  player: PartyMemberState;
  onAiInteractCandle: (ai: PartyMemberState, candle: CandleState) => void;
  onAiAttackBoss: (ai: PartyMemberState, dmg: number) => void;
  onAiClearVine: (ai: PartyMemberState, candle: CandleState, dmg: number) => void;
}

export class AiManager {
  private metas = new Map<string, AiAgentMeta>();
  private lastMechanicKey = '';
  private lockedReservedCandleId: number | null = null;
  private lockedReservedLineId: number | null = null;
  private lockedReservedStarCandleId: number | null = null;
  private lockedReservedVineId: number | null = null;

  public init(members: PartyMemberState[]) {
    this.metas.clear();
    this.resetLocks();
    let idx = 0;
    for (const m of members) {
      if (m.isPlayer) continue;
      const angle = (idx / 9) * Math.PI * 2;
      this.metas.set(m.id, {
        id: m.id,
        targetX: Math.cos(angle) * 6.5,
        targetZ: Math.sin(angle) * 6.5,
        speed: 0,
        assignedCandleId: null,
        interactCooldown: 0,
        attackTimer: Math.random() * 0.8,
      });
      idx++;
    }
  }

  public resetLocks() {
    this.lastMechanicKey = '';
    this.lockedReservedCandleId = null;
    this.lockedReservedLineId = null;
    this.lockedReservedStarCandleId = null;
    this.lockedReservedVineId = null;
  }

  public getSpeed(id: string): number {
    return this.metas.get(id)?.speed ?? 0;
  }

  public update(dt: number, elapsed: number, members: PartyMemberState[], ctx: AiContext) {
    const ais = members.filter((m) => !m.isPlayer);

    // Precompute smart cooperative assignments that ALWAYS leave meaningful work for the player!
    const assignments = this.computeAssignments(ais, elapsed, ctx);

    for (let i = 0; i < ais.length; i++) {
      const ai = ais[i];
      const meta = this.metas.get(ai.id);
      if (!meta) continue;

      meta.interactCooldown = Math.max(0, meta.interactCooldown - dt);
      meta.attackTimer = Math.max(0, meta.attackTimer - dt);

      const assign = assignments.get(ai.id);
      if (assign) {
        meta.targetX = assign.x;
        meta.targetZ = assign.z;
        ai.parrying = Boolean(assign.parry);
      } else {
        ai.parrying = false;
      }

      // Move smoothly toward target
      const dx = meta.targetX - ai.x;
      const dz = meta.targetZ - ai.z;
      const dist = Math.hypot(dx, dz);
      const maxSpeed = 7.4;

      if (dist > 0.35) {
        const step = Math.min(dist, maxSpeed * dt);
        ai.x += (dx / dist) * step;
        ai.z += (dz / dist) * step;
        meta.speed = step / Math.max(dt, 0.001);
        ai.yaw = Math.atan2(dx, dz);
      } else {
        meta.speed = 0;
        // Face boss when idle
        ai.yaw = Math.atan2(ctx.bossX - ai.x, ctx.bossZ - ai.z);
      }

      // Clamp to arena
      const r = Math.hypot(ai.x, ai.z);
      if (r > ARENA_RADIUS - 1.2) {
        ai.x = (ai.x / r) * (ARENA_RADIUS - 1.2);
        ai.z = (ai.z / r) * (ARENA_RADIUS - 1.2);
      }

      // Perform interactions when arrived
      if (assign?.interactCandleId !== undefined && assign.interactCandleId !== null && meta.interactCooldown <= 0) {
        const candle = ctx.candles[assign.interactCandleId];
        if (candle && Math.hypot(ai.x - candle.x, ai.z - candle.z) < 2.6) {
          ctx.onAiInteractCandle(ai, candle);
          meta.interactCooldown = 1.4;
        }
      }

      // Clear vines or attack boss shield during sleeve_dance
      if (ctx.mechanicId === 'sleeve_dance' && meta.attackTimer <= 0) {
        if (assign?.clearVineCandleId !== undefined && assign.clearVineCandleId !== null) {
          const candle = ctx.candles[assign.clearVineCandleId];
          if (candle && candle.hasVines && Math.hypot(ai.x - candle.x, ai.z - candle.z) < 2.8) {
            ctx.onAiClearVine(ai, candle, 14);
            meta.attackTimer = 0.75;
          }
        } else if (ctx.bossShield > 0 && Math.hypot(ai.x - ctx.bossX, ai.z - ctx.bossZ) < 5.5) {
          ctx.onAiAttackBoss(ai, 11);
          meta.attackTimer = 1.05;
        }
      }
    }
  }

  private computeAssignments(
    ais: PartyMemberState[],
    elapsed: number,
    ctx: AiContext
  ): Map<
    string,
    {
      x: number;
      z: number;
      interactCandleId?: number | null;
      clearVineCandleId?: number | null;
      parry?: boolean;
    }
  > {
    const out = new Map<
      string,
      {
        x: number;
        z: number;
        interactCandleId?: number | null;
        clearVineCandleId?: number | null;
        parry?: boolean;
      }
    >();

    // Helper: default boss melee/ranged orbit
    const setOrbitBoss = (ai: PartyMemberState, idx: number) => {
      const baseAngle = (idx / ais.length) * Math.PI * 2 + elapsed * 0.08;
      const radius = ai.role === 'T' ? 3.8 : ai.role === 'H' ? 7.2 : 5.0;
      out.set(ai.id, {
        x: ctx.bossX + Math.cos(baseAngle) * radius,
        z: ctx.bossZ + Math.sin(baseAngle) * radius,
      });
    };

    // Detect mechanic switch once so AI locks its cooperative reservation instead of jittering as player moves!
    const mechKey = `${ctx.mechanicId}_${ctx.orbLines.length}_${ctx.starMarks.length}`;
    if (mechKey !== this.lastMechanicKey) {
      this.lastMechanicKey = mechKey;
      this.lockedReservedCandleId = null;
      this.lockedReservedLineId = null;
      this.lockedReservedStarCandleId = null;
      this.lockedReservedVineId = null;
    }

    switch (ctx.mechanicId) {
      case 'firefly_pickup': {
        const fireCircle = ctx.pickups.find((p) => p.element === 'fire');
        ais.forEach((ai, idx) => {
          if (fireCircle && idx < 5) {
            const a = (idx / 5) * Math.PI * 2;
            out.set(ai.id, {
              x: fireCircle.x + Math.cos(a) * (fireCircle.radius * 0.45),
              z: fireCircle.z + Math.sin(a) * (fireCircle.radius * 0.45),
            });
          } else {
            setOrbitBoss(ai, idx);
          }
        });
        break;
      }

      case 'scream': {
        // Lock 1 unlit candle near player once so AI doesn't swap targets when player walks!
        const unlit = ctx.candles.filter((c) => !c.lit);
        if (this.lockedReservedCandleId === null && unlit.length >= 1) {
          const sortedByPlayer = [...unlit].sort(
            (a, b) =>
              Math.hypot(a.x - ctx.player.x, a.z - ctx.player.z) -
              Math.hypot(b.x - ctx.player.x, b.z - ctx.player.z)
          );
          this.lockedReservedCandleId = sortedByPlayer[0].id;
        }
        const aiTargets = unlit.filter((c) => c.id !== this.lockedReservedCandleId);
        let tIdx = 0;

        ais.forEach((ai, idx) => {
          if (ai.buff === 'fire' && tIdx < aiTargets.length) {
            const c = aiTargets[tIdx++];
            out.set(ai.id, { x: c.x * 0.86, z: c.z * 0.86, interactCandleId: c.id });
          } else {
            setOrbitBoss(ai, idx);
          }
        });
        break;
      }

      case 'dual_pickup': {
        const iceCircle = ctx.pickups.find((p) => p.element === 'ice');
        const fireCircle = ctx.pickups.find((p) => p.element === 'fire');
        // Authentic 10-man raid split: half grab Ice, half grab Fire so unused teammates still hold buffs for 操作燭台!
        ais.forEach((ai, idx) => {
          if (idx < 4 && iceCircle) {
            const a = (idx / 4) * Math.PI * 2;
            out.set(ai.id, {
              x: iceCircle.x + Math.cos(a) * 1.6,
              z: iceCircle.z + Math.sin(a) * 1.6,
            });
          } else if (idx >= 4 && idx < 8 && fireCircle) {
            const a = ((idx - 4) / 4) * Math.PI * 2;
            out.set(ai.id, {
              x: fireCircle.x + Math.cos(a) * 1.6,
              z: fireCircle.z + Math.sin(a) * 1.6,
            });
          } else {
            setOrbitBoss(ai, idx);
          }
        });
        break;
      }

      case 'moon_wave': {
        // 冰瑩·月: Goal is LEFT extinguished (3,4,5 -> lit=false), RIGHT lit (0,1,2 -> lit=true).
        // AI handles candles that need flipping, EXCEPT we leave 1 candle matching player's current buff so player participates!
        const needExtinguish = ctx.candles.filter((c) => c.side === 'left' && c.lit);
        const needIgnite = ctx.candles.filter((c) => c.side === 'right' && !c.lit);

        // Reserve 1 candle matching player's buff if possible
        let reservedExtinguish: number | null =
          ctx.player.buff === 'ice' && needExtinguish.length > 0 ? needExtinguish[needExtinguish.length - 1].id : null;
        let reservedIgnite: number | null =
          ctx.player.buff === 'fire' && needIgnite.length > 0 ? needIgnite[needIgnite.length - 1].id : null;

        const aiEx = needExtinguish.filter((c) => c.id !== reservedExtinguish);
        const aiIg = needIgnite.filter((c) => c.id !== reservedIgnite);
        let exIdx = 0;
        let igIdx = 0;

        ais.forEach((ai, idx) => {
          if (ai.buff === 'ice' && exIdx < aiEx.length) {
            const c = aiEx[exIdx++];
            out.set(ai.id, { x: c.x * 0.85, z: c.z * 0.85, interactCandleId: c.id });
          } else if (ai.buff === 'fire' && igIdx < aiIg.length) {
            const c = aiIg[igIdx++];
            out.set(ai.id, { x: c.x * 0.85, z: c.z * 0.85, interactCandleId: c.id });
          } else {
            setOrbitBoss(ai, idx);
          }
        });
        break;
      }

      case 'candle_verify': {
        // Now match painting screen targetLit! AI fixes wrong candles if they have buff, reserving 1 for player.
        const wrongNeedEx = ctx.candles.filter((c) => c.lit && !c.targetLit);
        const wrongNeedIg = ctx.candles.filter((c) => !c.lit && c.targetLit);

        const resEx =
          ctx.player.buff === 'ice' && wrongNeedEx.length > 0 ? wrongNeedEx[0].id : null;
        const resIg =
          ctx.player.buff === 'fire' && wrongNeedIg.length > 0 ? wrongNeedIg[0].id : null;

        const aiEx = wrongNeedEx.filter((c) => c.id !== resEx);
        const aiIg = wrongNeedIg.filter((c) => c.id !== resIg);
        let exIdx = 0;
        let igIdx = 0;

        ais.forEach((ai, idx) => {
          if (ai.buff === 'ice' && exIdx < aiEx.length) {
            const c = aiEx[exIdx++];
            out.set(ai.id, { x: c.x * 0.86, z: c.z * 0.86, interactCandleId: c.id });
          } else if (ai.buff === 'fire' && igIdx < aiIg.length) {
            const c = aiIg[igIdx++];
            out.set(ai.id, { x: c.x * 0.86, z: c.z * 0.86, interactCandleId: c.id });
          } else {
            setOrbitBoss(ai, idx);
          }
        });
        break;
      }

      case 'star_wave_1':
      case 'star_wave_2': {
        // Lock 1 valid target candle for player at wave start so AIs commit cleanly without jitter
        const playerMark = ctx.starMarks.find((m) => m.targetId === 'player');
        if (this.lockedReservedStarCandleId === null && playerMark) {
          const validForPlayer = ctx.candles.filter((c) =>
            playerMark.element === 'ice'
              ? c.lit && c.lit !== c.targetLit
              : !c.lit && c.lit !== c.targetLit
          );
          if (validForPlayer.length > 0) {
            validForPlayer.sort(
              (a, b) =>
                Math.hypot(a.x - ctx.player.x, a.z - ctx.player.z) -
                Math.hypot(b.x - ctx.player.x, b.z - ctx.player.z)
            );
            this.lockedReservedStarCandleId = validForPlayer[0].id;
          }
        }

        const claimed = new Set<number>();
        if (this.lockedReservedStarCandleId !== null) claimed.add(this.lockedReservedStarCandleId);

        ais.forEach((ai, idx) => {
          const mark = ctx.starMarks.find((m) => m.targetId === ai.id);
          if (mark) {
            // Find valid wrong candle matching element
            const match = ctx.candles.find(
              (c) =>
                !claimed.has(c.id) &&
                (mark.element === 'ice'
                  ? c.lit && c.lit !== c.targetLit
                  : !c.lit && c.lit !== c.targetLit)
            );
            if (match) {
              claimed.add(match.id);
              out.set(ai.id, { x: match.x, z: match.z });
            } else {
              // No valid target -> stand safely away from all candles!
              const safeX = idx % 2 === 0 ? -4.5 : 4.5;
              const safeZ = 14 + (idx % 3) * 2.2;
              out.set(ai.id, { x: safeX, z: safeZ });
            }
          } else {
            setOrbitBoss(ai, idx);
          }
        });
        break;
      }

      case 'orb_block_all': {
        // Lock 1 open red line for the player at start of wave so AI doesn't switch lines mid-wave!
        if (this.lockedReservedLineId === null && ctx.orbLines.length > 0) {
          const sortedLines = [...ctx.orbLines].sort((a, b) => {
            const ca = ctx.candles[a.candleId];
            const cb = ctx.candles[b.candleId];
            return (
              Math.hypot(ca.x - ctx.player.x, ca.z - ctx.player.z) -
              Math.hypot(cb.x - ctx.player.x, cb.z - ctx.player.z)
            );
          });
          this.lockedReservedLineId = sortedLines[0].candleId;
        }
        const aiLines = ctx.orbLines.filter((l) => l.candleId !== this.lockedReservedLineId);

        ais.forEach((ai, idx) => {
          if (idx < aiLines.length) {
            const c = ctx.candles[aiLines[idx].candleId];
            const px = ctx.bossX + (c.x - ctx.bossX) * 0.58;
            const pz = ctx.bossZ + (c.z - ctx.bossZ) * 0.58;
            out.set(ai.id, { x: px, z: pz, parry: false });
          } else {
            setOrbitBoss(ai, idx);
          }
        });
        break;
      }

      case 'orb_block_correct': {
        // Lock 1 ✓ line open for the player at start of wave (while leaving all ✗ lines unblocked!)
        const correctLines = ctx.orbLines.filter((l) => {
          const c = ctx.candles[l.candleId];
          return c.lit === c.targetLit;
        });

        if (this.lockedReservedLineId === null && correctLines.length > 0) {
          const sorted = [...correctLines].sort((a, b) => {
            const ca = ctx.candles[a.candleId];
            const cb = ctx.candles[b.candleId];
            return (
              Math.hypot(ca.x - ctx.player.x, ca.z - ctx.player.z) -
              Math.hypot(cb.x - ctx.player.x, cb.z - ctx.player.z)
            );
          });
          this.lockedReservedLineId = sorted[0].candleId;
        }

        const aiCorrectLines = correctLines.filter((l) => l.candleId !== this.lockedReservedLineId);
        ais.forEach((ai, idx) => {
          if (idx < aiCorrectLines.length) {
            const c = ctx.candles[aiCorrectLines[idx].candleId];
            const px = ctx.bossX + (c.x - ctx.bossX) * 0.58;
            const pz = ctx.bossZ + (c.z - ctx.bossZ) * 0.58;
            out.set(ai.id, { x: px, z: pz, parry: false });
          } else {
            // Stand safely near south center, NOT blocking any ✗ lines!
            const a = (idx / ais.length) * Math.PI * 2;
            out.set(ai.id, { x: Math.cos(a) * 3.5, z: 14.5 + Math.sin(a) * 2.5 });
          }
        });
        break;
      }

      case 'sleeve_dance': {
        // Real-game order: ALL burn boss shield FIRST so boss stops wrapping more candles,
        // then clear vines once boss shield is broken (reserve 1 vine for the player)!
        if (ctx.bossShield > 0) {
          ais.forEach((ai, idx) => {
            const a = (idx / ais.length) * Math.PI * 2;
            out.set(ai.id, {
              x: ctx.bossX + Math.cos(a) * 3.8,
              z: ctx.bossZ + Math.sin(a) * 3.8,
            });
          });
          break;
        }

        const vined = ctx.candles.filter((c) => c.hasVines);
        if (this.lockedReservedVineId === null && vined.length > 1) {
          this.lockedReservedVineId = vined[vined.length - 1].id;
        }
        const aiVined = vined.filter((c) => c.id !== this.lockedReservedVineId);

        ais.forEach((ai, idx) => {
          if (aiVined.length > 0 && idx < aiVined.length * 2) {
            const c = aiVined[idx % aiVined.length];
            out.set(ai.id, { x: c.x * 0.85, z: c.z * 0.85, clearVineCandleId: c.id });
          } else {
            const a = (idx / ais.length) * Math.PI * 2;
            out.set(ai.id, {
              x: ctx.bossX + Math.cos(a) * 3.8,
              z: ctx.bossZ + Math.sin(a) * 3.8,
            });
          }
        });
        break;
      }

      case 'poem_pickup': {
        // Reserve 1 unclaimed poem candle for the player!
        const fireCircle = ctx.pickups.find((p) => p.element === 'fire');
        const unclaimed = ctx.candles.filter((c) => !c.lit && c.poemChar && !c.poemClaimed);
        const reserved = unclaimed.length > 0 ? unclaimed[unclaimed.length - 1].id : null;
        const aiCandles = unclaimed.filter((c) => c.id !== reserved);
        let cIdx = 0;

        ais.forEach((ai, idx) => {
          if (ai.poemChar) {
            setOrbitBoss(ai, idx);
          } else if (ai.buff === 'fire' && cIdx < aiCandles.length) {
            const c = aiCandles[cIdx++];
            out.set(ai.id, { x: c.x * 0.86, z: c.z * 0.86, interactCandleId: c.id });
          } else if (fireCircle && idx < 5 && ai.buff !== 'fire') {
            const a = (idx / 5) * Math.PI * 2;
            out.set(ai.id, {
              x: fireCircle.x + Math.cos(a) * 1.8,
              z: fireCircle.z + Math.sin(a) * 1.8,
            });
          } else {
            setOrbitBoss(ai, idx);
          }
        });
        break;
      }

      case 'poem_verify': {
        // AI with poem characters walk directly onto their matching blank poem slot!
        ais.forEach((ai, idx) => {
          if (ai.poemChar) {
            const slot = ctx.poemSlots.find((s) => s.isBlank && s.char === ai.poemChar);
            if (slot) {
              out.set(ai.id, { x: slot.x, z: slot.z });
              return;
            }
          }
          // Non-letter AI stand neatly out of the way on the far south edge
          out.set(ai.id, { x: -12 + idx * 3, z: 17.5 });
        });
        break;
      }

      default: {
        ais.forEach((ai, idx) => setOrbitBoss(ai, idx));
        break;
      }
    }

    return out;
  }
}
