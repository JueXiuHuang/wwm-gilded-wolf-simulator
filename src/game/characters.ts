import * as THREE from 'three';
import { PartyMemberState } from '../types';
import { getLang, t } from '../i18n';

export interface CharacterStyle {
  robeColor: number;
  accentColor: number;
  weapon: 'spear' | 'sword' | 'umbrella' | 'blade';
  hat?: boolean;
}

export class BossVisual {
  public readonly group = new THREE.Group();
  private bodyGroup = new THREE.Group();
  private leftSleeveGeo: THREE.PlaneGeometry;
  private rightSleeveGeo: THREE.PlaneGeometry;
  private leftSleeveBase: Float32Array;
  private rightSleeveBase: Float32Array;
  private hairStrands: THREE.Mesh[] = [];
  private ribbonArc: THREE.Mesh;
  private auraMotes: THREE.Points;
  private shieldDome: THREE.Mesh;
  private shieldWire: THREE.Mesh;
  private haloRing: THREE.Mesh;
  private rippleRing: THREE.Mesh;
  private castGlow: THREE.PointLight;

  constructor() {
    this.group.position.set(0, 0, 0);

    const paleSilkMat = new THREE.MeshStandardMaterial({
      color: 0xecf4f8,
      emissive: 0x183c54,
      emissiveIntensity: 0.42,
      roughness: 0.35,
      metalness: 0.08,
      side: THREE.DoubleSide,
    });

    const outerVeilMat = new THREE.MeshStandardMaterial({
      color: 0xdff5ff,
      emissive: 0x226a8a,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.72,
      roughness: 0.28,
      side: THREE.DoubleSide,
    });

    const inkMat = new THREE.MeshStandardMaterial({
      color: 0x11161f,
      roughness: 0.6,
      metalness: 0.15,
    });

    const crimsonMat = new THREE.MeshStandardMaterial({
      color: 0xb8293b,
      emissive: 0x4f0c16,
      emissiveIntensity: 0.45,
      roughness: 0.4,
    });

    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xd9b36c,
      roughness: 0.3,
      metalness: 0.8,
    });

    // Sculpted bell-curve LatheGeometry flowing silk robes (graceful, organic folds instead of simple cones!)
    const innerCurve = [
      new THREE.Vector2(1.18, 0.35),
      new THREE.Vector2(0.88, 1.25),
      new THREE.Vector2(0.56, 2.2),
      new THREE.Vector2(0.36, 2.95),
    ];
    const innerInkSkirt = new THREE.Mesh(new THREE.LatheGeometry(innerCurve, 22), inkMat);
    this.bodyGroup.add(innerInkSkirt);

    const outerCurve = [
      new THREE.Vector2(1.68, 0.2),
      new THREE.Vector2(1.24, 1.05),
      new THREE.Vector2(0.76, 2.1),
      new THREE.Vector2(0.42, 2.98),
    ];
    const midSkirt = new THREE.Mesh(new THREE.LatheGeometry(outerCurve, 28), paleSilkMat);
    this.bodyGroup.add(midSkirt);

    const veilCurve = [
      new THREE.Vector2(2.05, 0.3),
      new THREE.Vector2(1.48, 1.2),
      new THREE.Vector2(0.86, 2.25),
      new THREE.Vector2(0.48, 3.05),
    ];
    const outerVeil = new THREE.Mesh(new THREE.LatheGeometry(veilCurve, 28), outerVeilMat);
    this.bodyGroup.add(outerVeil);

    // Sculpted Hanfu torso & crossed collar
    const torso = new THREE.Mesh(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.42, 2.95),
          new THREE.Vector2(0.33, 3.32),
          new THREE.Vector2(0.39, 3.72),
          new THREE.Vector2(0.24, 3.96),
        ],
        16
      ),
      paleSilkMat
    );
    this.bodyGroup.add(torso);

    // Delicate shoulders & flowing outer sleeve cuffs
    for (const side of [-1, 1]) {
      const cuff = new THREE.Mesh(
        new THREE.ConeGeometry(0.36, 0.9, 12, 1, true),
        paleSilkMat
      );
      cuff.position.set(side * 0.56, 3.52, 0.08);
      cuff.rotation.z = side * 0.65;
      this.bodyGroup.add(cuff);
    }

    // Crossed dark-ink lapel collar
    const collarL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.72, 0.28), inkMat);
    collarL.position.set(-0.11, 3.65, 0.26);
    collarL.rotation.z = -0.34;
    const collarR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.72, 0.28), inkMat);
    collarR.position.set(0.11, 3.65, 0.26);
    collarR.rotation.z = 0.34;
    this.bodyGroup.add(collarL, collarR);

    // Crimson & gold waist sash + layered ribbon tails
    const sash = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.08, 8, 24), crimsonMat);
    sash.rotation.x = Math.PI / 2;
    sash.position.y = 2.96;
    const goldBuckle = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), goldMat);
    goldBuckle.position.set(0, 2.96, 0.46);
    this.bodyGroup.add(sash, goldBuckle);

    for (const sx of [-0.15, 0.15]) {
      const tail = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 1.85), crimsonMat);
      tail.position.set(sx, 2.02, 0.54);
      tail.rotation.x = -0.18;
      this.bodyGroup.add(tail);
    }

    // Floating celestial ribbon arc behind shoulders (披帛)
    const ribbonCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.55, 2.2, -0.35),
      new THREE.Vector3(-1.25, 4.15, -0.45),
      new THREE.Vector3(0, 4.92, -0.58),
      new THREE.Vector3(1.25, 4.15, -0.45),
      new THREE.Vector3(1.55, 2.2, -0.35),
    ]);
    this.ribbonArc = new THREE.Mesh(
      new THREE.TubeGeometry(ribbonCurve, 32, 0.085, 7, false),
      outerVeilMat
    );
    this.bodyGroup.add(this.ribbonArc);

    // Graceful neck & painted porcelain head (subtle eyes & crimson lips so she looks refined up close!)
    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.14, 0.28, 12),
      new THREE.MeshStandardMaterial({ color: 0xf4ebe6, roughness: 0.45 })
    );
    neck.position.y = 4.05;
    const faceTex = this.createPorcelainFaceTexture();
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 20, 20),
      new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.42 })
    );
    head.position.y = 4.38;
    head.rotation.y = -Math.PI / 2;
    head.scale.set(0.92, 1.06, 0.96);
    this.bodyGroup.add(neck, head);

    // Classical updo hair bun (髮髻) + golden floral crown & white blossom pins (matches ref_boss.png!)
    const hairCrown = new THREE.Mesh(
      new THREE.SphereGeometry(0.335, 16, 16, 0, Math.PI * 2, 0, Math.PI * 0.64),
      inkMat
    );
    hairCrown.position.set(0, 4.44, -0.04);
    const highBun = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 12), inkMat);
    highBun.position.set(0, 4.82, -0.06);
    const crownOrnament = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.036, 8, 18), goldMat);
    crownOrnament.position.set(0, 4.74, 0.05);
    crownOrnament.rotation.x = 0.72;
    const redGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), crimsonMat);
    redGem.position.set(0, 4.78, 0.24);
    // White silk flower accents + dangling golden hairpin spikes
    const whiteFlowerMat = new THREE.MeshStandardMaterial({ color: 0xf6f9fc, emissive: 0x3b4d5c, emissiveIntensity: 0.3 });
    for (const side of [-1, 1]) {
      const blossom = new THREE.Mesh(new THREE.DodecahedronGeometry(0.095, 0), whiteFlowerMat);
      blossom.position.set(side * 0.22, 4.72, 0.1);
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.008, 0.68, 6), goldMat);
      pin.position.set(side * 0.28, 4.85, -0.02);
      pin.rotation.z = side * -1.1;
      this.bodyGroup.add(blossom, pin);
    }
    this.bodyGroup.add(hairCrown, highBun, crownOrnament, redGem);

    // 10 dramatic flowing curved ink-black hair ribbons streaming dynamically behind & around Li Sifu!
    for (let i = 0; i < 10; i++) {
      const spread = (i - 4.5) * 0.19;
      const lenScale = 0.9 + (i % 3) * 0.22;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(spread * 0.55, 4.45, -0.2),
        new THREE.Vector3(spread * 1.4, 3.65, -0.58 - Math.abs(spread) * 0.25),
        new THREE.Vector3(spread * 2.15, 2.55 - lenScale * 0.3, -0.95),
        new THREE.Vector3(spread * 2.55, 1.35 - lenScale * 0.35, -0.78),
      ]);
      const strand = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.062, 6, false), inkMat);
      this.hairStrands.push(strand);
      this.bodyGroup.add(strand);
    }

    // Long animated silk water sleeves (水袖) with faint brushed ink calligraphy printed onto the silk (exact detail in s1_ff2.png!)
    const sleeveTex = this.createCalligraphySleeveTexture();
    const sleeveMat = new THREE.MeshStandardMaterial({
      map: sleeveTex,
      color: 0xf0fbff,
      emissive: 0x359ec4,
      emissiveIntensity: 0.38,
      transparent: true,
      opacity: 0.84,
      side: THREE.DoubleSide,
      roughness: 0.28,
    });

    this.leftSleeveGeo = new THREE.PlaneGeometry(0.84, 4.2, 3, 18);
    this.leftSleeveGeo.translate(0, -2.05, 0);
    this.leftSleeveBase = new Float32Array(this.leftSleeveGeo.attributes.position.array);
    const leftSleeve = new THREE.Mesh(this.leftSleeveGeo, sleeveMat);
    leftSleeve.position.set(-0.56, 3.72, 0.14);
    leftSleeve.rotation.z = -0.68;
    this.bodyGroup.add(leftSleeve);

    this.rightSleeveGeo = new THREE.PlaneGeometry(0.84, 4.2, 3, 18);
    this.rightSleeveGeo.translate(0, -2.05, 0);
    this.rightSleeveBase = new Float32Array(this.rightSleeveGeo.attributes.position.array);
    const rightSleeve = new THREE.Mesh(this.rightSleeveGeo, sleeveMat);
    rightSleeve.position.set(0.56, 3.72, 0.14);
    rightSleeve.rotation.z = 0.68;
    this.bodyGroup.add(rightSleeve);

    // Orbiting ghostly spirit motes around Li Sifu
    const mCount = 36;
    const mPos = new Float32Array(mCount * 3);
    for (let i = 0; i < mCount; i++) {
      const a = (i / mCount) * Math.PI * 2;
      const r = 1.4 + Math.random() * 1.4;
      mPos[i * 3] = Math.cos(a) * r;
      mPos[i * 3 + 1] = 0.8 + Math.random() * 4.2;
      mPos[i * 3 + 2] = Math.sin(a) * r;
    }
    const mGeo = new THREE.BufferGeometry();
    mGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
    this.auraMotes = new THREE.Points(
      mGeo,
      new THREE.PointsMaterial({
        color: 0x9cf7ff,
        size: 0.16,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.bodyGroup.add(this.auraMotes);

    this.group.add(this.bodyGroup);

    // Ground spirit halo
    this.haloRing = new THREE.Mesh(
      new THREE.RingGeometry(2.05, 2.45, 56),
      new THREE.MeshBasicMaterial({
        color: 0x5ce8ff,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.haloRing.rotation.x = -Math.PI / 2;
    this.haloRing.position.y = 0.06;
    this.group.add(this.haloRing);

    // Expanding levitation water ripple beneath Li Sifu
    this.rippleRing = new THREE.Mesh(
      new THREE.RingGeometry(1.7, 1.92, 48),
      new THREE.MeshBasicMaterial({
        color: 0xaef6ff,
        transparent: true,
        opacity: 0.4,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.rippleRing.rotation.x = -Math.PI / 2;
    this.rippleRing.position.y = 0.05;
    this.group.add(this.rippleRing);

    // Faceted translucent ice-crystal barrier dome + glowing wireframe lattice (水袖舞 shield)
    this.shieldDome = new THREE.Mesh(
      new THREE.IcosahedronGeometry(3.45, 2),
      new THREE.MeshStandardMaterial({
        color: 0x9ef6ff,
        emissive: 0x26b4d8,
        emissiveIntensity: 0.55,
        transparent: true,
        opacity: 0.26,
        roughness: 0.12,
        metalness: 0.3,
      })
    );
    this.shieldDome.position.y = 2.75;
    this.shieldDome.visible = false;
    this.group.add(this.shieldDome);

    this.shieldWire = new THREE.Mesh(
      new THREE.IcosahedronGeometry(3.48, 2),
      new THREE.MeshBasicMaterial({
        color: 0xd6fbff,
        wireframe: true,
        transparent: true,
        opacity: 0.35,
      })
    );
    this.shieldWire.position.y = 2.75;
    this.shieldWire.visible = false;
    this.group.add(this.shieldWire);

    this.castGlow = new THREE.PointLight(0x6ce8ff, 3.2, 22);
    this.castGlow.position.set(0, 3.6, 0);
    this.group.add(this.castGlow);
  }

  private createPorcelainFaceTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#f5ede8';
    ctx.fillRect(0, 0, 256, 128);
    // Subtle classical eyebrows, eyes & crimson lips centered at front UV (x=128)
    ctx.strokeStyle = '#242228';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(108, 56);
    ctx.quadraticCurveTo(116, 52, 123, 56);
    ctx.moveTo(133, 56);
    ctx.quadraticCurveTo(140, 52, 148, 56);
    ctx.stroke();

    ctx.fillStyle = '#1b1d24';
    ctx.beginPath();
    ctx.ellipse(116, 63, 4.5, 2.6, 0, 0, Math.PI * 2);
    ctx.ellipse(140, 63, 4.5, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#b93142';
    ctx.beginPath();
    ctx.ellipse(128, 82, 6, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private createCalligraphySleeveTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, 'rgba(242, 250, 255, 0.96)');
    grad.addColorStop(0.75, 'rgba(222, 244, 255, 0.85)');
    grad.addColorStop(1, 'rgba(180, 232, 250, 0.28)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 512);

    // Faint ink-wash border & cursive poetry characters brushed onto the water sleeves (matches s1_ff2.png!)
    ctx.fillStyle = 'rgba(24, 42, 56, 0.42)';
    ctx.font = 'bold 34px "Noto Sans Mono CJK TC", "Noto Sans Mono", "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    const chars = ['銀', '燭', '秋', '光', '冷', '畫', '屏', '流', '螢'];
    chars.forEach((ch, idx) => {
      ctx.fillText(ch, 64 + (idx % 2 === 0 ? -8 : 8), 64 + idx * 48);
    });

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private waveSleeve(geo: THREE.PlaneGeometry, base: Float32Array, elapsed: number, phaseOffset: number, speed: number) {
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const bx = base[i * 3];
      const by = base[i * 3 + 1];
      const bz = base[i * 3 + 2];
      // Normalized distance down the sleeve (0 at shoulder, 1 at tip)
      const factor = Math.min(1, Math.max(0, -by / 3.8));
      const amp = factor * factor * 0.65;
      const nx = bx + Math.sin(elapsed * speed + factor * 4.2 + phaseOffset) * amp;
      const nz = bz + Math.cos(elapsed * speed * 0.85 + factor * 3.6 + phaseOffset) * amp * 0.85;
      pos.setXYZ(i, nx, by, nz);
    }
    pos.needsUpdate = true;
  }

  public update(elapsed: number, shieldRatio: number, isCasting: boolean, accent: string) {
    // Graceful floating drift
    this.bodyGroup.position.y = 0.42 + Math.sin(elapsed * 2.1) * 0.26;
    this.bodyGroup.rotation.y = Math.sin(elapsed * 0.65) * 0.32;

    // Undulating cloth water-sleeve animation
    const speed = isCasting ? 5.2 : 2.8;
    this.waveSleeve(this.leftSleeveGeo, this.leftSleeveBase, elapsed, 0, speed);
    this.waveSleeve(this.rightSleeveGeo, this.rightSleeveBase, elapsed, Math.PI * 0.7, speed);

    // Subtle floating hair & ribbon sway
    for (let i = 0; i < this.hairStrands.length; i++) {
      this.hairStrands[i].rotation.z = Math.sin(elapsed * 2.4 + i * 0.7) * 0.07;
      this.hairStrands[i].rotation.x = Math.cos(elapsed * 1.9 + i * 0.5) * 0.06;
    }
    this.ribbonArc.rotation.z = Math.sin(elapsed * 1.6) * 0.06;
    this.auraMotes.rotation.y = elapsed * 0.55;

    // Halo accent
    this.haloRing.rotation.z = elapsed * 0.45;
    const haloMat = this.haloRing.material as THREE.MeshBasicMaterial;
    if (accent === 'fire') {
      haloMat.color.setHex(0xffa43b);
      this.castGlow.color.setHex(0xffa43b);
    } else if (accent === 'danger') {
      haloMat.color.setHex(0xff5252);
      this.castGlow.color.setHex(0xff5252);
    } else {
      haloMat.color.setHex(0x5ce8ff);
      this.castGlow.color.setHex(0x6ce8ff);
    }

    // Continuous levitation water ripple pulse
    const rp = (elapsed * 0.55) % 1;
    this.rippleRing.scale.setScalar(0.8 + rp * 1.45);
    (this.rippleRing.material as THREE.MeshBasicMaterial).opacity = (1 - rp) * 0.42;

    // Shield dome + lattice
    this.shieldDome.visible = shieldRatio > 0;
    this.shieldWire.visible = shieldRatio > 0;
    if (shieldRatio > 0) {
      this.shieldDome.rotation.y = elapsed * 0.75;
      this.shieldWire.rotation.y = -elapsed * 0.5;
      const mat = this.shieldDome.material as THREE.MeshStandardMaterial;
      mat.opacity = 0.14 + shieldRatio * 0.28;
    }
  }
}

export class CharacterVisual {
  public readonly group = new THREE.Group();
  private bodyGroup = new THREE.Group();
  private leftLeg: THREE.Group;
  private rightLeg: THREE.Group;
  private coatTail: THREE.Mesh;
  private weaponPivot: THREE.Group;
  private baseRing: THREE.Mesh;
  private buffRing: THREE.Mesh;
  private buffOrb: THREE.Mesh;
  private parryGroup: THREE.Group;
  private parryRing: THREE.Mesh;
  private parryCrescent: THREE.Mesh;
  private parrySpark: THREE.Group;
  private yuShieldMesh: THREE.Group;
  private yuShieldUniforms = { uTime: { value: 0 } };
  private horseGroup: THREE.Group;
  private horseLegs: THREE.Mesh[] = [];
  private slashArc: THREE.Mesh;
  private labelSprite: THREE.Sprite;
  private labelCanvas: HTMLCanvasElement;
  private labelCtx: CanvasRenderingContext2D;
  private labelTexture: THREE.CanvasTexture;
  private lastLabelKey = '';
  private walkPhase = 0;
  private attackAnim = 0;
  private parryAnim = 0;
  private wasParrying = false;

  constructor(
    public readonly isPlayer: boolean,
    public readonly name: string,
    style: CharacterStyle
  ) {
    const robeMat = new THREE.MeshStandardMaterial({
      color: style.robeColor,
      roughness: 0.52,
      metalness: 0.12,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: style.accentColor,
      roughness: 0.42,
      metalness: 0.25,
    });
    const darkClothMat = new THREE.MeshStandardMaterial({
      color: 0x161d26,
      roughness: 0.78,
    });
    const bootMat = new THREE.MeshStandardMaterial({
      color: 0x10141a,
      roughness: 0.65,
    });
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xf1d5c1,
      roughness: 0.6,
    });

    // Tapered martial legs + boots (replaces blocky boxes!)
    const buildLeg = (sx: number) => {
      const lg = new THREE.Group();
      lg.position.set(sx, 0.82, 0);
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.085, 0.55, 8), darkClothMat);
      thigh.position.y = -0.27;
      const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.3, 8), bootMat);
      boot.position.y = -0.67;
      lg.add(thigh, boot);
      return lg;
    };
    this.leftLeg = buildLeg(-0.14);
    this.rightLeg = buildLeg(0.14);
    this.bodyGroup.add(this.leftLeg, this.rightLeg);

    // Layered wuxia martial coat torso (slimmer waist, broad shoulders)
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.72, 10), robeMat);
    torso.position.y = 1.28;
    this.bodyGroup.add(torso);

    // Flowing lower martial robe panels / hem (衣擺)
    const lowerSkirt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.42, 0.72, 12, 1, true),
      robeMat
    );
    lowerSkirt.position.y = 0.72;
    this.bodyGroup.add(lowerSkirt);

    // Trailing back coat-tail / sash cape that sways when running
    this.coatTail = new THREE.Mesh(
      new THREE.PlaneGeometry(0.42, 0.92),
      new THREE.MeshStandardMaterial({
        color: isPlayer ? 0xe5f4fc : style.accentColor,
        roughness: 0.5,
        side: THREE.DoubleSide,
      })
    );
    this.coatTail.position.set(0, 1.05, -0.24);
    this.coatTail.rotation.x = 0.16;
    this.bodyGroup.add(this.coatTail);

    // Waist sash belt with accent trim
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.13, 12), accentMat);
    belt.position.y = 0.96;
    this.bodyGroup.add(belt);

    // Shoulder mantle / collar drape
    const shoulders = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.36, 0.22, 10), accentMat);
    shoulders.position.y = 1.56;
    this.bodyGroup.add(shoulders);

    // Subtle arms with wide martial sleeves
    const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.56, 8), robeMat);
    leftArm.position.set(-0.31, 1.32, 0.04);
    leftArm.rotation.z = 0.22;
    const rightArm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.56, 8), robeMat);
    rightArm.position.set(0.31, 1.32, 0.06);
    rightArm.rotation.z = -0.22;
    this.bodyGroup.add(leftArm, rightArm);

    // Head + refined wuxia hair (long flowing ponytail or bamboo hat 斗笠)
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 14), skinMat);
    head.position.y = 1.88;
    this.bodyGroup.add(head);

    const hairColor = isPlayer ? 0x161a24 : 0x171a22;
    const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.65 });
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 12, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
      hairMat
    );
    hairCap.position.y = 1.91;
    this.bodyGroup.add(hairCap);

    // Long flowing wuxia ponytail down the back
    const ponytail = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.72, 8), hairMat);
    ponytail.position.set(0, 1.62, -0.24);
    ponytail.rotation.x = 0.25;
    this.bodyGroup.add(ponytail);

    if (style.hat) {
      // Classic wuxia woven bamboo hat (斗笠)
      const hatMat = new THREE.MeshStandardMaterial({ color: 0x3b3328, roughness: 0.85 });
      const hat = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.26, 16), hatMat);
      hat.position.y = 2.08;
      this.bodyGroup.add(hat);
    } else {
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), hairMat);
      bun.position.set(0, 2.15, -0.04);
      const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.02, 6, 10), accentMat);
      ribbon.rotation.x = Math.PI / 2;
      ribbon.position.set(0, 2.12, -0.04);
      this.bodyGroup.add(bun, ribbon);
    }

    // Class-authentic wuxia weapons (Spear with crimson tassel, Longsword, Heavy Blade, or Healer Jade Umbrella!)
    this.weaponPivot = new THREE.Group();
    this.weaponPivot.position.set(0.36, 1.24, 0.14);
    this.buildWeapon(style.weapon, accentMat);
    this.bodyGroup.add(this.weaponPivot);

    this.group.add(this.bodyGroup);

    // Ground foot marker ring (subtle gold ring for player, faint cyan for AI)
    this.baseRing = new THREE.Mesh(
      new THREE.RingGeometry(isPlayer ? 0.58 : 0.42, isPlayer ? 0.72 : 0.5, 32),
      new THREE.MeshBasicMaterial({
        color: isPlayer ? 0xffe066 : 0x6db7d4,
        transparent: true,
        opacity: isPlayer ? 0.82 : 0.24,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.baseRing.rotation.x = -Math.PI / 2;
    this.baseRing.position.y = 0.05;
    this.group.add(this.baseRing);

    // Buff aura ring (Fire / Ice)
    this.buffRing = new THREE.Mesh(
      new THREE.RingGeometry(0.9, 1.2, 36),
      new THREE.MeshBasicMaterial({
        color: 0xff9d2e,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.buffRing.rotation.x = -Math.PI / 2;
    this.buffRing.position.y = 0.08;
    this.buffRing.visible = false;
    this.group.add(this.buffRing);

    // Authentic Boss 1 floating orbiting Firefly Orb (螢火) / Ice Crystal (冰晶) around character!
    this.buffOrb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.24, 0),
      new THREE.MeshBasicMaterial({
        color: 0xffb347,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
      })
    );
    this.buffOrb.visible = false;
    this.group.add(this.buffOrb);

    // Parry / 卸勢: crisp deflect sword-arc ring + front spark (no shield slab)
    this.parryGroup = new THREE.Group();
    this.parryGroup.position.y = 1.25;

    this.parryRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.86, 0.03, 8, 32),
      new THREE.MeshBasicMaterial({
        color: 0xffe69a,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.parryRing.rotation.x = Math.PI / 2 - 0.35;
    this.parryGroup.add(this.parryRing);

    this.parryCrescent = new THREE.Mesh(
      new THREE.RingGeometry(0.84, 1.12, 28, 1, -Math.PI * 0.45, Math.PI * 0.9),
      new THREE.MeshBasicMaterial({
        color: 0xfff6dc,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.parryCrescent.rotation.x = Math.PI / 2 - 0.42;
    this.parryGroup.add(this.parryCrescent);

    this.parrySpark = new THREE.Group();
    this.parrySpark.position.set(0, 0.08, 0.85);
    const sparkMat = new THREE.MeshBasicMaterial({
      color: 0xfff8e6,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sparkH = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.09), sparkMat);
    const sparkV = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 1.15), sparkMat);
    this.parrySpark.add(sparkH, sparkV);
    this.parryGroup.add(this.parrySpark);

    this.parryGroup.visible = false;
    this.group.add(this.parryGroup);

    // Boss 2 【御】Authentic GLSL Golden Hexagonal Honeycomb Energy Barrier (matches source 2 04:43 & 06:06!)
    this.yuShieldMesh = new THREE.Group();
    const hexDomeGeo = new THREE.SphereGeometry(1.75, 24, 16, -Math.PI * 0.42, Math.PI * 0.84, Math.PI * 0.16, Math.PI * 0.68);
    const hexShieldMat = new THREE.ShaderMaterial({
      uniforms: this.yuShieldUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        void main() {
          vUv = uv;
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vNormal;

        float hexDist(vec2 p) {
          p = abs(p);
          return max(dot(p, normalize(vec2(1.0, 1.73205))), p.x);
        }

        float hexGrid(vec2 uv) {
          vec2 r = vec2(1.0, 1.73205);
          vec2 h = r * 0.5;
          vec2 a = mod(uv, r) - h;
          vec2 b = mod(uv - h, r) - h;
          vec2 gv = dot(a, a) < dot(b, b) ? a : b;
          float d = 0.5 - hexDist(gv);
          return smoothstep(0.08, 0.01, d);
        }

        void main() {
          vec2 uv = vUv * vec2(7.5, 5.5);
          float hex = hexGrid(uv);
          float pulse = 0.72 + 0.28 * sin(uTime * 5.0 - vUv.y * 8.0);
          float edge = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x)
                     * smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.86, vUv.y);
          float border = (1.0 - edge) * 0.9;
          vec3 col = mix(vec3(0.95, 0.66, 0.18), vec3(1.0, 0.96, 0.72), hex * 0.85 + border);
          float alpha = (0.24 + hex * 0.58 * pulse + border * 0.65) * smoothstep(0.0, 0.05, edge + 0.04);
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));
        }
      `,
    });
    const hexDome = new THREE.Mesh(hexDomeGeo, hexShieldMat);
    hexDome.position.set(0, 1.45, 0.18);
    hexDome.rotation.y = -Math.PI / 2;

    const groundHex = new THREE.Mesh(
      new THREE.RingGeometry(1.38, 1.62, 6),
      new THREE.MeshBasicMaterial({
        color: 0xffe48f,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    groundHex.rotation.x = -Math.PI / 2;
    groundHex.position.y = 0.09;
    this.yuShieldMesh.add(hexDome, groundHex);
    this.yuShieldMesh.visible = false;
    this.group.add(this.yuShieldMesh);

    // Boss 2 【疾】Fiery Warhorse Mount (exact match to xh_s2_a.png!)
    this.horseGroup = this.buildWarhorse();
    this.horseGroup.visible = false;
    this.group.add(this.horseGroup);

    // Attack slash arc
    this.slashArc = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 2.35, 18, 1, -Math.PI * 0.45, Math.PI * 0.9),
      new THREE.MeshBasicMaterial({
        color: 0x9cf7ff,
        transparent: true,
        opacity: 0.75,
        side: THREE.DoubleSide,
      })
    );
    this.slashArc.rotation.x = -Math.PI / 2;
    this.slashArc.position.set(0, 1.25, 0.4);
    this.slashArc.visible = false;
    this.group.add(this.slashArc);

    // Overhead status sprite (hidden when idle so AI nameplates never clutter the 3D scene!)
    this.labelCanvas = document.createElement('canvas');
    this.labelCanvas.width = 160;
    this.labelCanvas.height = 112;
    this.labelCtx = this.labelCanvas.getContext('2d')!;
    this.labelTexture = new THREE.CanvasTexture(this.labelCanvas);
    this.labelTexture.colorSpace = THREE.SRGBColorSpace;
    this.labelSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.labelTexture,
        transparent: true,
        depthTest: true,
        depthWrite: false,
      })
    );
    this.labelSprite.position.set(0, 2.95, 0);
    this.labelSprite.scale.set(1.8, 1.25, 1);
    this.labelSprite.visible = false;
    this.group.add(this.labelSprite);
  }

  private buildWeapon(weapon: CharacterStyle['weapon'], accentMat: THREE.Material) {
    const steelMat = new THREE.MeshStandardMaterial({
      color: 0xdff6ff,
      metalness: 0.88,
      roughness: 0.18,
    });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x4b3525, roughness: 0.7 });

    if (weapon === 'umbrella') {
      // Iconic 燕雲十六聲 Healer Jade Paper Umbrella (玉傘)!
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.7, 6), woodMat);
      handle.position.set(0, 0.55, -0.15);
      handle.rotation.x = -0.22;
      const canopy = new THREE.Mesh(
        new THREE.ConeGeometry(0.88, 0.34, 16, 1, true),
        new THREE.MeshStandardMaterial({
          color: 0xdff7f0,
          emissive: 0x267a68,
          emissiveIntensity: 0.35,
          transparent: true,
          opacity: 0.88,
          side: THREE.DoubleSide,
        })
      );
      canopy.position.set(0, 1.38, -0.35);
      canopy.rotation.x = -0.22;
      this.weaponPivot.add(handle, canopy);
      return;
    }

    if (weapon === 'sword') {
      const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.32, 6), woodMat);
      hilt.rotation.x = Math.PI / 2.6;
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.06), accentMat);
      guard.position.set(0, 0.05, 0.14);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.018, 1.35), steelMat);
      blade.position.set(0, 0.28, 0.76);
      blade.rotation.x = -0.34;
      this.weaponPivot.add(hilt, guard, blade);
      return;
    }

    if (weapon === 'blade') {
      // Heavy Mo-Dao blade (陌刀)
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.2, 6), woodMat);
      shaft.rotation.x = Math.PI / 3;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.028, 1.15), steelMat);
      blade.position.set(0, 0.56, 0.96);
      blade.rotation.x = -0.52;
      this.weaponPivot.add(shaft, blade);
      return;
    }

    // Default: Classic Red-Tassel Long Spear (紅纓長槍 — just like the player in source 1!)
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 2.45, 8), woodMat);
    shaft.rotation.x = Math.PI / 3;
    const tassel = new THREE.Mesh(
      new THREE.ConeGeometry(0.09, 0.22, 8),
      new THREE.MeshStandardMaterial({ color: 0xc92a3e, roughness: 0.6 })
    );
    tassel.position.set(0, 0.54, 0.94);
    tassel.rotation.x = Math.PI / 3 + Math.PI;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.42, 6), steelMat);
    tip.position.set(0, 0.68, 1.18);
    tip.rotation.x = Math.PI / 3;
    this.weaponPivot.add(shaft, tassel, tip);
  }

  private buildWarhorse(): THREE.Group {
    // Authentic 【疾】Spectral Fiery-Gold Spirit Warhorse (烈焰金馬虛影 — matches source 2 03:11 & 05:33!)
    const hg = new THREE.Group();
    const spiritCoatMat = new THREE.MeshStandardMaterial({
      color: 0xff9a3c,
      emissive: 0xd94e14,
      emissiveIntensity: 0.92,
      transparent: true,
      opacity: 0.86,
      roughness: 0.28,
    });
    const blazeManeMat = new THREE.MeshBasicMaterial({
      color: 0xffe28a,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const bardingMat = new THREE.MeshStandardMaterial({
      color: 0xe6b85c,
      emissive: 0x6b3a0c,
      emissiveIntensity: 0.45,
      metalness: 0.8,
      roughness: 0.25,
    });

    // Sculpted chest + barrel + hindquarters
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 1.95, 12), spiritCoatMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 1.18, 0);
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.48, 12, 10), spiritCoatMat);
    chest.position.set(0, 1.24, 0.82);
    const croup = new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 10), spiritCoatMat);
    croup.position.set(0, 1.2, -0.82);
    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.72), bardingMat);
    saddle.position.set(0, 1.58, 0);
    hg.add(barrel, chest, croup, saddle);

    // Arched warhorse neck + sculpted head + golden chanfron armor
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.34, 0.98, 10), spiritCoatMat);
    neck.position.set(0, 1.72, 0.95);
    neck.rotation.x = 0.52;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.32, 0.68), spiritCoatMat);
    head.position.set(0, 2.08, 1.32);
    head.rotation.x = 0.28;
    const chanfron = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.56), bardingMat);
    chanfron.position.set(0, 2.22, 1.36);
    chanfron.rotation.x = 0.28;
    hg.add(neck, head, chanfron);

    // Blazing flame-gold mane & streaming fiery tail
    const mane = new THREE.Mesh(new THREE.ConeGeometry(0.2, 1.05, 7), blazeManeMat);
    mane.position.set(0, 1.88, 0.78);
    mane.rotation.x = 0.45;
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.25, 7), blazeManeMat);
    tail.position.set(0, 1.12, -1.32);
    tail.rotation.x = -0.82;
    hg.add(mane, tail);

    // 4 animated galloping legs with fiery hooves
    this.horseLegs = [];
    for (const [lx, lz] of [
      [-0.25, 0.68],
      [0.25, 0.68],
      [-0.25, -0.68],
      [0.25, -0.68],
    ]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.055, 1.08, 7), spiritCoatMat);
      leg.position.set(lx, 0.54, lz);
      this.horseLegs.push(leg);
      hg.add(leg);
    }

    const trailRing = new THREE.Mesh(
      new THREE.RingGeometry(1.0, 1.48, 28),
      new THREE.MeshBasicMaterial({
        color: 0xffa63b,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    trailRing.rotation.x = -Math.PI / 2;
    trailRing.position.y = 0.08;
    hg.add(trailRing);
    return hg;
  }

  public triggerAttackAnim() {
    this.attackAnim = 0.24;
  }

  public update(dt: number, elapsed: number, state: PartyMemberState, speed: number) {
    this.group.position.set(state.x, state.y, state.z);
    this.bodyGroup.rotation.y = state.yaw;
    this.parryGroup.rotation.y = state.yaw;
    this.yuShieldMesh.rotation.y = state.yaw;
    this.horseGroup.rotation.y = state.yaw;
    this.yuShieldUniforms.uTime.value = elapsed;

    // Lift rider onto horseback & animate galloping legs when 【疾】mounted;
    // crouch into a planted horse-stance when 【御】shielding!
    const isMounted = Boolean(state.mounted);
    const isShielding = Boolean(state.shielding);
    this.horseGroup.visible = isMounted;
    this.bodyGroup.position.y = isMounted
      ? 0.92 + Math.sin(elapsed * 18) * 0.07
      : isShielding
      ? -0.22
      : 0;
    if (isMounted) {
      const gPhase = elapsed * 18;
      if (this.horseLegs.length === 4) {
        this.horseLegs[0].rotation.x = Math.sin(gPhase) * 0.65;
        this.horseLegs[1].rotation.x = Math.sin(gPhase + 0.45) * 0.65;
        this.horseLegs[2].rotation.x = -Math.sin(gPhase) * 0.65;
        this.horseLegs[3].rotation.x = -Math.sin(gPhase + 0.45) * 0.65;
      }
    }
    this.yuShieldMesh.visible = isShielding;

    // Walk animation + planted shield brace stance + flowing coat-tail physics
    if (isShielding) {
      this.leftLeg.rotation.x = -0.22;
      this.rightLeg.rotation.x = 0.24;
      this.leftLeg.rotation.z = -0.22;
      this.rightLeg.rotation.z = 0.22;
      this.coatTail.rotation.x = 0.34 + Math.sin(elapsed * 6) * 0.04;
    } else if (speed > 0.3 && state.y <= 0.05) {
      this.walkPhase += dt * Math.min(speed * 1.35, 15);
      const swing = Math.sin(this.walkPhase) * 0.52;
      this.leftLeg.rotation.x = swing;
      this.rightLeg.rotation.x = -swing;
      this.leftLeg.rotation.z = 0;
      this.rightLeg.rotation.z = 0;
      this.coatTail.rotation.x = 0.36 + Math.sin(this.walkPhase * 2) * 0.09;
    } else {
      this.leftLeg.rotation.x *= 0.8;
      this.rightLeg.rotation.x *= 0.8;
      this.leftLeg.rotation.z = 0;
      this.rightLeg.rotation.z = 0;
      this.coatTail.rotation.x = 0.14 + Math.sin(elapsed * 2.2) * 0.04;
    }

    // Attack slash animation
    if (this.attackAnim > 0) {
      this.attackAnim = Math.max(0, this.attackAnim - dt);
      this.slashArc.visible = true;
      this.slashArc.rotation.z = state.yaw + (0.24 - this.attackAnim) * 10;
      this.weaponPivot.rotation.x = -0.85 * (this.attackAnim / 0.24);
      this.weaponPivot.rotation.z = 0;
    } else {
      this.slashArc.visible = false;
      this.weaponPivot.rotation.x = 0;
      this.weaponPivot.rotation.z = 0;
    }

    // Buff ring + authentic floating orbiting Fire Orb (螢火) / Ice Crystal (冰晶)
    if (state.buff === 'fire') {
      this.buffRing.visible = true;
      const mat = this.buffRing.material as THREE.MeshBasicMaterial;
      mat.color.setHex(0xff9c33);
      mat.opacity = 0.65 + Math.sin(elapsed * 7) * 0.22;
      this.buffRing.scale.setScalar(1 + Math.sin(elapsed * 5) * 0.06);

      this.buffOrb.visible = true;
      (this.buffOrb.material as THREE.MeshBasicMaterial).color.setHex(0xffb84d);
      this.buffOrb.position.set(Math.cos(elapsed * 3.4) * 0.88, 1.75 + Math.sin(elapsed * 5) * 0.14, Math.sin(elapsed * 3.4) * 0.88);
      this.buffOrb.rotation.set(elapsed * 2, elapsed * 3, 0);
    } else if (state.buff === 'ice') {
      this.buffRing.visible = true;
      const mat = this.buffRing.material as THREE.MeshBasicMaterial;
      mat.color.setHex(0x47e6ff);
      mat.opacity = 0.65 + Math.sin(elapsed * 7) * 0.22;
      this.buffRing.scale.setScalar(1 + Math.sin(elapsed * 5) * 0.06);

      this.buffOrb.visible = true;
      (this.buffOrb.material as THREE.MeshBasicMaterial).color.setHex(0x52ebff);
      this.buffOrb.position.set(Math.cos(elapsed * 3.4) * 0.88, 1.75 + Math.sin(elapsed * 5) * 0.14, Math.sin(elapsed * 3.4) * 0.88);
      this.buffOrb.rotation.set(elapsed * 2, elapsed * 3, 0);
    } else {
      this.buffRing.visible = false;
      this.buffOrb.visible = false;
    }

    // Parry / 卸勢 crisp deflect flash animation (replaces shield slab)
    if (state.parrying && !this.wasParrying) {
      this.parryAnim = 0.42;
    }
    this.wasParrying = state.parrying;

    if (this.parryAnim > 0) {
      this.parryAnim = Math.max(0, this.parryAnim - dt);
      const p = 1 - this.parryAnim / 0.42; // 0 -> 1
      const fade = Math.max(0, 1 - p * p);
      this.parryGroup.visible = true;

      // Crisp expanding deflect ring
      this.parryRing.scale.setScalar(0.6 + p * 0.95);
      (this.parryRing.material as THREE.MeshBasicMaterial).opacity = fade * 0.85;

      // Sweeping sword-arc crescent
      this.parryCrescent.rotation.z = -1.2 + p * 3.4;
      this.parryCrescent.scale.setScalar(0.75 + p * 0.55);
      (this.parryCrescent.material as THREE.MeshBasicMaterial).opacity = fade * 0.92;

      // Brief front cross-spark flare in the first half
      const sparkT = Math.max(0, 1 - p * 2.1);
      this.parrySpark.visible = sparkT > 0.02;
      this.parrySpark.scale.setScalar(0.45 + (1 - sparkT) * 0.85);
      this.parrySpark.rotation.z = 0.35 + p * 1.4;
      for (const child of this.parrySpark.children) {
        ((child as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = sparkT;
      }

      // Brief weapon cross-guard motion when not mid-slash
      if (this.attackAnim <= 0) {
        const stance = Math.sin(Math.min(1, p * 1.4) * Math.PI);
        this.weaponPivot.rotation.x = -1.1 * stance;
        this.weaponPivot.rotation.z = 0.65 * stance;
      }
    } else {
      this.parryGroup.visible = false;
    }

    // Overhead label redraw when buff, poem, shield, mount, or language changes
    const key = `${getLang()}_${state.buff}_${state.poemChar ?? ''}_${state.parrying ? 1 : 0}_${state.shielding ? 1 : 0}_${state.mounted ? 1 : 0}`;
    if (key !== this.lastLabelKey) {
      this.lastLabelKey = key;
      this.redrawLabel(state);
    }
  }

  private redrawLabel(state: PartyMemberState) {
    const ctx = this.labelCtx;
    const w = this.labelCanvas.width;
    const h = this.labelCanvas.height;
    ctx.clearRect(0, 0, w, h);

    if (state.poemChar) {
      // Authentic glowing luminous white calligraphy glyph floating overhead (matches s1_120_poem_ground.png!)
      this.labelSprite.visible = true;
      ctx.save();
      ctx.shadowColor = state.isPlayer ? 'rgba(255, 255, 255, 0.98)' : 'rgba(180, 240, 255, 0.9)';
      ctx.shadowBlur = 16;
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(10, 22, 34, 0.88)';
      ctx.fillStyle = state.isPlayer ? '#ffffff' : '#d6f6ff';
      ctx.font = `900 ${state.isPlayer ? 68 : 54}px "Noto Serif TC", "Noto Sans TC", serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeText(state.poemChar, w / 2, h / 2 + 2);
      ctx.fillText(state.poemChar, w / 2, h / 2 + 2);
      ctx.restore();
      this.labelTexture.needsUpdate = true;
      return;
    }

    if (state.isPlayer && state.buff !== 'none') {
      this.labelSprite.visible = true;
      const isFire = state.buff === 'fire';
      ctx.fillStyle = isFire ? 'rgba(255, 138, 36, 0.92)' : 'rgba(56, 214, 255, 0.92)';
      ctx.beginPath();
      ctx.roundRect(w / 2 - 48, h / 2 - 22, 96, 44, 14);
      ctx.fill();
      ctx.fillStyle = '#0b1822';
      ctx.font = 'bold 23px "Noto Sans Mono CJK TC", "Noto Sans Mono", "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(isFire ? t('螢火', 'Firefly') : t('冰晶', 'Ice'), w / 2, h / 2 + 1);
      this.labelTexture.needsUpdate = true;
      return;
    }

    if (state.isPlayer && state.shielding) {
      this.labelSprite.visible = true;
      // Diamond golden kite-shield emblem (matching real-game 【御】 half!)
      const cx = w / 2;
      const cy = h / 2;
      ctx.fillStyle = '#edd080';
      ctx.strokeStyle = '#fff5cc';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 34);
      ctx.lineTo(cx + 34, cy);
      ctx.lineTo(cx, cy + 34);
      ctx.lineTo(cx - 34, cy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#18120e';
      ctx.font = `bold ${getLang() === 'en' ? 18 : 28}px "Noto Sans Mono CJK TC", "Noto Sans Mono", "Noto Sans TC", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(t('御', 'GRD'), cx, cy + 2);
      this.labelTexture.needsUpdate = true;
      return;
    }

    if (state.isPlayer && state.mounted) {
      this.labelSprite.visible = true;
      // Diamond coral-orange warhorse emblem (matching real-game 【疾】 half!)
      const cx = w / 2;
      const cy = h / 2;
      ctx.fillStyle = '#df5b38';
      ctx.strokeStyle = '#ffd6b0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 34);
      ctx.lineTo(cx + 34, cy);
      ctx.lineTo(cx, cy + 34);
      ctx.lineTo(cx - 34, cy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#15100d';
      ctx.font = `bold ${getLang() === 'en' ? 18 : 28}px "Noto Sans Mono CJK TC", "Noto Sans Mono", "Noto Sans TC", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(t('疾', 'DSH'), cx, cy + 2);
      this.labelTexture.needsUpdate = true;
      return;
    }

    if (state.isPlayer && state.parrying) {
      this.labelSprite.visible = true;
      ctx.save();
      ctx.shadowColor = 'rgba(255, 214, 108, 0.95)';
      ctx.shadowBlur = 14;
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(28, 22, 14, 0.88)';
      ctx.fillStyle = '#fff9e6';
      ctx.font = `900 ${getLang() === 'en' ? 22 : 40}px "Noto Serif TC", "Noto Sans TC", serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const txt = t('卸', 'DEFLECT');
      ctx.strokeText(txt, w / 2, h / 2 + 2);
      ctx.fillText(txt, w / 2, h / 2 + 2);
      ctx.restore();
      this.labelTexture.needsUpdate = true;
      return;
    }

    this.labelSprite.visible = false;
  }
}
