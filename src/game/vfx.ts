import * as THREE from 'three';
import {
  CandleState,
  FanAttack,
  OrbLine,
  PartyMemberState,
  PickupCircle,
  PoemSlot,
  StarMark,
} from '../types';
import { ARENA_RADIUS } from './constants';

interface Shockwave {
  mesh: THREE.Mesh;
  age: number;
  maxAge: number;
  maxScale: number;
}

interface FloatingOrb {
  mesh: THREE.Mesh;
  start: THREE.Vector3;
  end: THREE.Vector3;
  age: number;
  duration: number;
}

export class VfxManager {
  public readonly group = new THREE.Group();

  private pickupGroup = new THREE.Group();
  private starGroup = new THREE.Group();
  private fanGroup = new THREE.Group();
  private orbLineGroup = new THREE.Group();
  private moonGroup = new THREE.Group();
  private poemGroup = new THREE.Group();
  private transientGroup = new THREE.Group();

  private shockwaves: Shockwave[] = [];
  private projectiles: FloatingOrb[] = [];
  private sharedTime = { value: 0 };

  private starMeshes = new Map<
    string,
    { mesh: THREE.Mesh; progressUniform: { value: number }; radius: number }
  >();
  private pickupMeshes = new Map<
    string,
    {
      group: THREE.Group;
      progressUniform: { value: number };
      particles: THREE.Points;
      orb: THREE.Mesh;
      orbGlow: THREE.Sprite;
    }
  >();
  private orbBeamMeshes: Array<{
    candleId: number;
    mesh: THREE.Mesh;
    blockedUniform: { value: number };
  }> = [];
  private poemSlotMeshes: Array<{
    slot: PoemSlot;
    mesh: THREE.Mesh;
    pillar: THREE.Mesh | null;
    canvas: HTMLCanvasElement;
    ctx: CanvasRenderingContext2D;
    tex: THREE.CanvasTexture;
    lastKey: string;
  }> = [];

  private moonLeftWave: THREE.Mesh;
  private moonRightWave: THREE.Mesh;
  private moonBurstAge = -1;
  private glowSpriteTex: THREE.CanvasTexture;

  constructor() {
    this.glowSpriteTex = this.createRadialGlowTexture();

    this.group.add(
      this.pickupGroup,
      this.starGroup,
      this.fanGroup,
      this.orbLineGroup,
      this.moonGroup,
      this.poemGroup,
      this.transientGroup
    );

    // Sweeping crescent lunar waves triggered when 冰瑩·月 resolves (layered glowing crescent arcs!)
    const crescentGeom = new THREE.RingGeometry(0.55, 1.0, 56, 1, 0, Math.PI);
    crescentGeom.rotateX(-Math.PI / 2);

    this.moonLeftWave = new THREE.Mesh(
      crescentGeom,
      new THREE.ShaderMaterial({
        uniforms: {
          uColorA: { value: new THREE.Color(0xff5e2b) },
          uColorB: { value: new THREE.Color(0xffd26b) },
          uOpacity: { value: 0.95 },
        },
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: `
          varying vec2 vUv;
          varying vec3 vPos;
          void main() {
            vUv = uv;
            vPos = position;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 uColorA;
          uniform vec3 uColorB;
          uniform float uOpacity;
          varying vec3 vPos;
          void main() {
            float r = length(vPos.xz);
            float rim = smoothstep(0.55, 0.96, r) * smoothstep(1.0, 0.92, r);
            float trail = smoothstep(0.55, 0.92, r) * 0.45;
            vec3 col = mix(uColorA, uColorB, smoothstep(0.6, 0.96, r));
            gl_FragColor = vec4(col, (rim + trail) * uOpacity);
          }
        `,
      })
    );
    this.moonLeftWave.rotation.y = Math.PI / 2;
    this.moonLeftWave.position.y = 0.28;

    this.moonRightWave = new THREE.Mesh(
      crescentGeom,
      new THREE.ShaderMaterial({
        uniforms: {
          uColorA: { value: new THREE.Color(0x28c8ff) },
          uColorB: { value: new THREE.Color(0xe6ffff) },
          uOpacity: { value: 0.95 },
        },
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: `
          varying vec3 vPos;
          void main() {
            vPos = position;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 uColorA;
          uniform vec3 uColorB;
          uniform float uOpacity;
          varying vec3 vPos;
          void main() {
            float r = length(vPos.xz);
            float rim = smoothstep(0.55, 0.96, r) * smoothstep(1.0, 0.92, r);
            float trail = smoothstep(0.55, 0.92, r) * 0.45;
            vec3 col = mix(uColorA, uColorB, smoothstep(0.6, 0.96, r));
            gl_FragColor = vec4(col, (rim + trail) * uOpacity);
          }
        `,
      })
    );
    this.moonRightWave.rotation.y = -Math.PI / 2;
    this.moonRightWave.position.y = 0.28;

    this.moonGroup.add(this.moonLeftWave, this.moonRightWave);
    this.moonGroup.visible = false;
  }

  private createRadialGlowTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, 'rgba(255, 255, 255, 1)');
    g.addColorStop(0.35, 'rgba(255, 255, 255, 0.55)');
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private createElementCircleMaterial(
    element: 'fire' | 'ice',
    progressUniform: { value: number }
  ): THREE.ShaderMaterial {
    const isFire = element === 'fire';
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: this.sharedTime,
        uProgress: progressUniform,
        uInnerCol: { value: new THREE.Color(isFire ? 0xff8c2b : 0x56e4ff) },
        uMistCol: { value: new THREE.Color(isFire ? 0xffd27a : 0xd6fbff) },
        uRimCol: { value: new THREE.Color(0xffc34d) },
      },
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv * 2.0 - 1.0;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uProgress;
        uniform vec3 uInnerCol;
        uniform vec3 uMistCol;
        uniform vec3 uRimCol;
        varying vec2 vUv;

        void main() {
          float r = length(vUv);
          if (r > 1.0) discard;

          float ang = atan(vUv.y, vUv.x);
          // Swirling wispy mist / fire currents rolling inside the gold circle
          float swirl = 0.5 + 0.5 * sin(ang * 5.0 - uTime * 2.6 + r * 6.5)
                             * cos(ang * 3.0 + uTime * 1.8 - r * 4.0);

          // Crisp golden outer boundary ring (matches real game 金圈!)
          float outerRim = smoothstep(0.93, 0.975, r) * smoothstep(1.0, 0.985, r);
          float innerGlowRim = smoothstep(0.84, 0.96, r) * 0.35;

          // Expanding inner countdown wave ring showing exact detonation timing
          float prog = clamp(uProgress, 0.04, 1.0);
          float progFill = step(r, prog) * (0.18 + 0.22 * swirl);
          float progEdge = smoothstep(0.035, 0.0, abs(r - prog)) * 0.85;

          // Base ambient mist inside the whole circle
          float baseMist = (0.12 + 0.16 * swirl) * smoothstep(1.0, 0.2, r);

          vec3 col = mix(uInnerCol, uMistCol, swirl * 0.55 + progEdge * 0.5);
          col = mix(col, uRimCol, clamp(outerRim * 1.3 + innerGlowRim, 0.0, 1.0));

          float alpha = clamp(baseMist + progFill + progEdge * 0.75 + outerRim * 0.98 + innerGlowRim, 0.0, 0.96);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
  }

  public clearAllMechanics() {
    this.clearGroup(this.pickupGroup);
    this.pickupMeshes.clear();

    this.clearGroup(this.starGroup);
    this.starMeshes.clear();

    this.clearGroup(this.fanGroup);

    this.clearGroup(this.orbLineGroup);
    this.orbBeamMeshes = [];

    this.clearGroup(this.poemGroup);
    this.poemSlotMeshes = [];

    this.moonBurstAge = -1;
    this.moonGroup.visible = false;
  }

  private clearGroup(g: THREE.Group) {
    while (g.children.length > 0) {
      g.remove(g.children[0]);
    }
  }

  public setPickupCircles(circles: PickupCircle[]) {
    this.clearGroup(this.pickupGroup);
    this.pickupMeshes.clear();

    for (const c of circles) {
      const cg = new THREE.Group();
      cg.position.set(c.x, 0.09, c.z);

      const progressUniform = { value: 0.05 };
      const disc = new THREE.Mesh(
        new THREE.PlaneGeometry(c.radius * 2, c.radius * 2),
        this.createElementCircleMaterial(c.element, progressUniform)
      );
      disc.rotation.x = -Math.PI / 2;

      // Swirling frost snow or rising amber embers inside the circle
      const pCount = 72;
      const pPos = new Float32Array(pCount * 3);
      for (let i = 0; i < pCount; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.sqrt(Math.random()) * (c.radius * 0.92);
        pPos[i * 3] = Math.cos(a) * r;
        pPos[i * 3 + 1] = 0.18 + Math.random() * 2.9;
        pPos[i * 3 + 2] = Math.sin(a) * r;
      }
      const pGeom = new THREE.BufferGeometry();
      pGeom.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
      const particles = new THREE.Points(
        pGeom,
        new THREE.PointsMaterial({
          color: c.element === 'fire' ? 0xffba5c : 0xa6f7ff,
          size: c.element === 'fire' ? 0.34 : 0.38,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );

      // Authentic glowing hovering spirit sphere (matches chk_s1_116.png!) or faceted ice crystal
      const orbGeom =
        c.element === 'fire'
          ? new THREE.SphereGeometry(0.58, 18, 18)
          : new THREE.OctahedronGeometry(0.74, 0);
      const orb = new THREE.Mesh(
        orbGeom,
        new THREE.MeshBasicMaterial({
          color: c.element === 'fire' ? 0xffe4ad : 0xd6fcff,
        })
      );
      orb.position.set(0, 3.6, 0);

      // Soft luminous bloom halo around the floating orb
      const orbGlow = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.glowSpriteTex,
          color: c.element === 'fire' ? 0xff9b38 : 0x5beaff,
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      orbGlow.position.set(0, 3.6, 0);
      orbGlow.scale.set(3.6, 3.6, 1);

      cg.add(disc, particles, orb, orbGlow);
      this.pickupGroup.add(cg);
      this.pickupMeshes.set(c.id, { group: cg, progressUniform, particles, orb, orbGlow });
    }
  }

  public updatePickupProgress(progress: number) {
    for (const item of this.pickupMeshes.values()) {
      item.progressUniform.value = Math.max(0.05, Math.min(1, progress));
    }
  }

  public triggerMoonWaveBurst() {
    this.moonBurstAge = 0;
    this.moonGroup.visible = true;
    this.moonLeftWave.scale.setScalar(1);
    this.moonRightWave.scale.setScalar(1);
  }

  public setStarMarks(marks: StarMark[]) {
    this.clearGroup(this.starGroup);
    this.starMeshes.clear();

    for (const m of marks) {
      const progressUniform = { value: 0.06 };
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(m.radius * 2, m.radius * 2),
        this.createElementCircleMaterial(m.element, progressUniform)
      );
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = 0.11;

      this.starGroup.add(mesh);
      this.starMeshes.set(m.targetId, { mesh, progressUniform, radius: m.radius });
    }
  }

  public updateStarMarks(party: PartyMemberState[], progress: number) {
    for (const member of party) {
      const item = this.starMeshes.get(member.id);
      if (!item) continue;
      item.mesh.position.set(member.x, 0.11, member.z);
      item.progressUniform.value = Math.max(0.06, Math.min(1, progress));
    }
  }

  public setFanAttacks(fans: FanAttack[], bossX: number, bossZ: number) {
    this.clearGroup(this.fanGroup);
    for (const f of fans) {
      const coneSpan = 0.44;
      const geom = new THREE.CircleGeometry(21.5, 28, -coneSpan / 2, coneSpan);
      geom.rotateX(-Math.PI / 2);

      // Authentic crimson fan warning with outward rushing frost/fire wave (matches ref_fan.png & s1_st1.png!)
      const mat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: this.sharedTime,
          uWaveCol: { value: new THREE.Color(f.element === 'fire' ? 0xff9d47 : 0x62f0ff) },
        },
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
        vertexShader: `
          varying vec3 vLocal;
          void main() {
            vLocal = position;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform vec3 uWaveCol;
          varying vec3 vLocal;
          void main() {
            float r = length(vLocal.xz) / 21.5;
            float ang = abs(atan(-vLocal.z, vLocal.x));
            float edge = smoothstep(0.16, 0.22, ang) + smoothstep(0.94, 1.0, r);
            float surge = 0.5 + 0.5 * sin(r * 16.0 - uTime * 9.0);
            vec3 crimson = vec3(0.92, 0.16, 0.22);
            vec3 col = mix(crimson, uWaveCol, surge * 0.42 * (1.0 - edge * 0.5));
            float alpha = clamp(0.26 + surge * 0.14 + edge * 0.65, 0.0, 0.92);
            gl_FragColor = vec4(col, alpha);
          }
        `,
      });

      const mesh = new THREE.Mesh(geom, mat);
      mesh.position.set(bossX, 0.1, bossZ);
      mesh.rotation.y = -f.angle;
      this.fanGroup.add(mesh);
    }
  }

  public setOrbLines(lines: OrbLine[], candles: CandleState[], bossX: number, bossZ: number) {
    this.clearGroup(this.orbLineGroup);
    this.orbBeamMeshes = [];

    for (const line of lines) {
      const c = candles[line.candleId];
      if (!c) continue;
      const dx = c.x - bossX;
      const dz = c.z - bossZ;
      const len = Math.hypot(dx, dz);

      // Animated crimson laser beam with streaming energy pulse (matches ref_orb.png!)
      const blockedUniform = { value: 0 };
      const geom = new THREE.PlaneGeometry(0.65, len);
      geom.rotateX(-Math.PI / 2);
      const mat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: this.sharedTime,
          uBlocked: blockedUniform,
        },
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform float uBlocked;
          varying vec2 vUv;
          void main() {
            float center = 1.0 - abs(vUv.x * 2.0 - 1.0);
            float core = pow(center, 3.0);
            float halo = pow(center, 1.2) * 0.55;
            float pulse = 0.65 + 0.35 * sin(vUv.y * 18.0 - uTime * 11.0);
            vec3 redCol = vec3(1.0, 0.22, 0.28);
            vec3 safeCol = vec3(0.28, 0.96, 0.78);
            vec3 col = mix(redCol, safeCol, uBlocked);
            col += vec3(0.45) * core * pulse;
            float alpha = clamp((core * 1.15 + halo) * pulse, 0.0, 0.96);
            gl_FragColor = vec4(col, alpha);
          }
        `,
      });
      const mesh = new THREE.Mesh(geom, mat);
      mesh.position.set(bossX + dx * 0.5, 0.22, bossZ + dz * 0.5);
      mesh.rotation.y = Math.atan2(dx, dz);
      this.orbLineGroup.add(mesh);
      this.orbBeamMeshes.push({ candleId: line.candleId, mesh, blockedUniform });
    }
  }

  public updateOrbLines(
    lines: OrbLine[],
    candles: CandleState[],
    party: PartyMemberState[],
    bossX: number,
    bossZ: number
  ) {
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const beam = this.orbBeamMeshes[i];
      const c = candles[line.candleId];
      if (!beam || !c) continue;

      let endX = c.x;
      let endZ = c.z;
      if (line.blockedBy) {
        const blocker = party.find((p) => p.id === line.blockedBy);
        if (blocker) {
          endX = blocker.x;
          endZ = blocker.z;
        }
        beam.blockedUniform.value = 1;
      } else {
        beam.blockedUniform.value = 0;
      }

      const dx = endX - bossX;
      const dz = endZ - bossZ;
      const fullLen = Math.hypot(c.x - bossX, c.z - bossZ);
      const curLen = Math.max(0.5, Math.hypot(dx, dz));
      beam.mesh.scale.set(1, 1, curLen / fullLen);
      beam.mesh.position.set(bossX + dx * 0.5, 0.22, bossZ + dz * 0.5);
    }
  }

  public setPoemSlots(slots: PoemSlot[]) {
    this.clearGroup(this.poemGroup);
    this.poemSlotMeshes = [];

    const scrollTex = this.createPoemBannerTexture();
    for (const colX of [-5.2, 5.2]) {
      const strip = new THREE.Mesh(
        new THREE.PlaneGeometry(3.5, 25.0),
        new THREE.MeshBasicMaterial({
          map: scrollTex,
          transparent: true,
          opacity: 0.72,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      strip.rotation.x = -Math.PI / 2;
      strip.position.set(colX, 0.05, 0);
      this.poemGroup.add(strip);
    }

    for (const slot of slots) {
      const canvas = document.createElement('canvas');
      canvas.width = 192;
      canvas.height = 192;
      const ctx = canvas.getContext('2d')!;
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;

      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(3.0, 3.0),
        new THREE.MeshBasicMaterial({
          map: tex,
          transparent: true,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(slot.x, 0.09, slot.z);
      this.poemGroup.add(mesh);

      // Subtle rising ethereal beam pillar on blank slots so target positions feel magical in top-down view
      let pillar: THREE.Mesh | null = null;
      if (slot.isBlank) {
        pillar = new THREE.Mesh(
          new THREE.CylinderGeometry(1.15, 1.35, 3.2, 20, 1, true),
          new THREE.MeshBasicMaterial({
            color: 0xdff6ff,
            transparent: true,
            opacity: 0.16,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        pillar.position.set(slot.x, 1.6, slot.z);
        this.poemGroup.add(pillar);
      }

      this.poemSlotMeshes.push({ slot, mesh, pillar, canvas, ctx, tex, lastKey: '' });
    }
  }

  private createPoemBannerTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 128, 0);
    grad.addColorStop(0, 'rgba(210, 224, 232, 0.15)');
    grad.addColorStop(0.15, 'rgba(232, 238, 240, 0.68)');
    grad.addColorStop(0.85, 'rgba(232, 238, 240, 0.68)');
    grad.addColorStop(1, 'rgba(210, 224, 232, 0.15)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 512);

    ctx.strokeStyle = 'rgba(40, 56, 68, 0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(14, 512);
    ctx.moveTo(114, 0);
    ctx.lineTo(114, 512);
    ctx.stroke();

    ctx.fillStyle = 'rgba(30, 48, 60, 0.22)';
    ctx.font = '14px "Noto Sans Mono CJK TC", "Noto Sans Mono", "Noto Sans TC", sans-serif';
    const sample = '秋夕銀燭秋光冷畫屏輕羅小扇撲流螢天階夜色涼如水臥看牽牛織女星';
    for (let i = 0; i < 24; i++) {
      ctx.fillText(sample[i % sample.length], 22, 20 + i * 20);
      ctx.fillText(sample[(i + 7) % sample.length], 92, 20 + i * 20);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  public updatePoemSlots(slots: PoemSlot[], playerChar: string | null) {
    for (let i = 0; i < slots.length; i++) {
      const slot = slots[i];
      const item = this.poemSlotMeshes[i];
      if (!item) continue;

      const isPlayerMatch = slot.isBlank && playerChar === slot.char;
      const key = `${slot.isBlank ? 1 : 0}_${slot.occupiedBy ?? ''}_${isPlayerMatch ? 1 : 0}`;
      if (key === item.lastKey) continue;
      item.lastKey = key;

      if (item.pillar) {
        const mat = item.pillar.material as THREE.MeshBasicMaterial;
        if (slot.occupiedBy) {
          mat.color.setHex(0x3cf2a6);
          mat.opacity = 0.26;
        } else if (isPlayerMatch) {
          mat.color.setHex(0xffdd55);
          mat.opacity = 0.28;
        } else {
          mat.color.setHex(0xdff6ff);
          mat.opacity = 0.14;
        }
      }

      const ctx = item.ctx;
      ctx.clearRect(0, 0, 192, 192);

      if (slot.isBlank) {
        const filled = Boolean(slot.occupiedBy);
        ctx.fillStyle = filled
          ? 'rgba(56, 242, 165, 0.34)'
          : isPlayerMatch
          ? 'rgba(255, 212, 74, 0.32)'
          : 'rgba(130, 210, 255, 0.2)';
        ctx.strokeStyle = filled
          ? '#3cf2a6'
          : isPlayerMatch
          ? '#ffdd55'
          : '#ffffff';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.roundRect(16, 16, 160, 160, 22);
        ctx.fill();
        ctx.stroke();

        ctx.shadowColor = filled ? '#3cf2a6' : '#ffffff';
        ctx.shadowBlur = 12;
        ctx.fillStyle = filled ? '#8cffcc' : '#ffffff';
        ctx.font = 'bold 92px "Noto Sans Mono CJK TC", "Noto Sans Mono", "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(slot.char, 96, 102);
        ctx.shadowBlur = 0;
      } else {
        ctx.shadowColor = 'rgba(255, 200, 75, 0.7)';
        ctx.shadowBlur = 10;
        ctx.fillStyle = '#f2cc6b';
        ctx.font = 'bold 84px "Noto Sans Mono CJK TC", "Noto Sans Mono", "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(slot.char, 96, 100);
        ctx.shadowBlur = 0;
      }

      item.tex.needsUpdate = true;
    }
  }

  public spawnShockwave(x: number, z: number, color: number, maxScale = 8, maxAge = 0.65) {
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(0.68, 1.0, 48),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.16, z);
    this.transientGroup.add(mesh);
    this.shockwaves.push({ mesh, age: 0, maxAge, maxScale });
  }

  public spawnOrbProjectile(
    fromX: number,
    fromZ: number,
    toX: number,
    toZ: number,
    color: number,
    duration = 0.4
  ) {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 14, 14),
      new THREE.MeshBasicMaterial({ color })
    );
    mesh.position.set(fromX, 1.8, fromZ);
    this.transientGroup.add(mesh);
    this.projectiles.push({
      mesh,
      start: new THREE.Vector3(fromX, 1.8, fromZ),
      end: new THREE.Vector3(toX, 1.5, toZ),
      age: 0,
      duration,
    });
  }

  public update(dt: number) {
    this.sharedTime.value += dt;

    // Animate swirling pickup particles & bobbing glowing orbs
    for (const item of this.pickupMeshes.values()) {
      item.particles.rotation.y += dt * 1.15;
      item.orb.rotation.y += dt * 1.6;
      const bob = 3.55 + Math.sin(this.sharedTime.value * 2.8) * 0.25;
      item.orb.position.y = bob;
      item.orbGlow.position.y = bob;
    }

    // Animate sweeping crescent lunar wave burst on 冰瑩·月 resolution
    if (this.moonBurstAge >= 0) {
      this.moonBurstAge += dt;
      const dur = 0.92;
      const t = this.moonBurstAge / dur;
      if (t >= 1) {
        this.moonBurstAge = -1;
        this.moonGroup.visible = false;
      } else {
        const s = 1.8 + t * (ARENA_RADIUS + 4);
        this.moonLeftWave.scale.setScalar(s);
        this.moonRightWave.scale.setScalar(s);
        const op = (1 - t) * 0.96;
        (this.moonLeftWave.material as THREE.ShaderMaterial).uniforms.uOpacity.value = op;
        (this.moonRightWave.material as THREE.ShaderMaterial).uniforms.uOpacity.value = op;
      }
    }

    // Animate shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.age += dt;
      const t = sw.age / sw.maxAge;
      if (t >= 1) {
        this.transientGroup.remove(sw.mesh);
        this.shockwaves.splice(i, 1);
      } else {
        const s = 0.4 + t * sw.maxScale;
        sw.mesh.scale.setScalar(s);
        const mat = sw.mesh.material as THREE.MeshBasicMaterial;
        mat.opacity = (1 - t) * 0.88;
      }
    }

    // Animate projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.age += dt;
      const t = Math.min(1, p.age / p.duration);
      p.mesh.position.lerpVectors(p.start, p.end, t);
      if (t >= 1) {
        this.transientGroup.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }
  }
}
