import * as THREE from 'three';
import { CandleState } from '../types';
import { ARENA_RADIUS, CANDLE_LAYOUT, SCREEN_Z } from './constants';
import { getLang, t } from '../i18n';

interface CandleVisual {
  id: number;
  group: THREE.Group;
  flames: THREE.Group[];
  emberPoints: THREE.Points;
  flameLight: THREE.PointLight;
  waterRing: THREE.Mesh;
  vineGroup: THREE.Group;
  badgeSprite: THREE.Sprite;
  badgeCanvas: HTMLCanvasElement;
  badgeCtx: CanvasRenderingContext2D;
  badgeTexture: THREE.CanvasTexture;
  lastBadgeKey: string;
}

export class ArenaScene {
  public readonly group = new THREE.Group();
  private waterMesh: THREE.Mesh;
  private waterUniforms: { uTime: { value: number } };
  private particles: THREE.Points;
  private drapes: THREE.Mesh[] = [];
  private screenCanvas: HTMLCanvasElement;
  private screenCtx: CanvasRenderingContext2D;
  private screenTexture: THREE.CanvasTexture;
  private lastScreenKey = '';
  private candleVisuals: CandleVisual[] = [];
  private raidMarkerBeams: THREE.Mesh[] = [];
  private raidMarkerSprites: THREE.Sprite[] = [];

  constructor() {
    this.waterUniforms = { uTime: { value: 0 } };
    this.waterMesh = this.buildWaterFloor();
    this.group.add(this.waterMesh);

    this.buildArenaEnvironment();

    const { canvas, ctx, texture, mesh } = this.buildPaintingScreen();
    this.screenCanvas = canvas;
    this.screenCtx = ctx;
    this.screenTexture = texture;
    this.group.add(mesh);

    this.particles = this.buildAmbientParticles();
    this.group.add(this.particles);

    for (const c of CANDLE_LAYOUT) {
      const cv = this.buildCandleVisual(c.id, c.x, c.z);
      this.candleVisuals.push(cv);
      this.group.add(cv.group);

      const markerGroup = this.buildRaidMarker(c.id + 1, c.x, c.z);
      this.group.add(markerGroup);
    }
  }

  private buildWaterFloor(): THREE.Mesh {
    const geom = new THREE.CircleGeometry(ARENA_RADIUS + 24, 128);
    geom.rotateX(-Math.PI / 2);

    // Richer cellular Voronoi-like luminous water caustic shader matching 離思賦's iconic moonlit water arena
    const mat = new THREE.ShaderMaterial({
      uniforms: this.waterUniforms,
      vertexShader: `
        varying vec2 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vWorldPos;

        vec2 hash2(vec2 p) {
          p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
          return fract(sin(p) * 43758.5453);
        }

        // Soft, low-contrast moonlit water ripples (serene & easy on the eyes so mechanics pop!)
        float voronoiSoft(vec2 x, float t) {
          vec2 n = floor(x);
          vec2 f = fract(x);
          float md = 8.0;
          float md2 = 8.0;
          for (int j = -1; j <= 1; j++) {
            for (int i = -1; i <= 1; i++) {
              vec2 g = vec2(float(i), float(j));
              vec2 o = hash2(n + g);
              o = 0.5 + 0.38 * sin(t * 0.65 + 6.2831 * o);
              vec2 r = g + o - f;
              float d = dot(r, r);
              if (d < md) {
                md2 = md;
                md = d;
              } else if (d < md2) {
                md2 = d;
              }
            }
          }
          float edge = sqrt(md2) - sqrt(md);
          return smoothstep(0.48, 0.06, edge);
        }

        void main() {
          float dist = length(vWorldPos);
          vec2 uv = vWorldPos * 0.21;
          float c1 = voronoiSoft(uv + vec2(uTime * 0.04, -uTime * 0.03), uTime);
          float c2 = voronoiSoft(uv * 1.35 + vec2(-uTime * 0.03, uTime * 0.04) + 3.7, uTime * 0.8);
          float ripple = pow(clamp(c1 * 0.6 + c2 * 0.4, 0.0, 1.0), 1.75);

          vec3 deepWater = vec3(0.022, 0.072, 0.125);
          vec3 midWater = vec3(0.045, 0.145, 0.235);
          vec3 causticCol = vec3(0.24, 0.6, 0.78);

          float radial = smoothstep(30.0, 2.0, dist);
          vec3 col = mix(deepWater, midWater, radial);
          col += causticCol * ripple * (0.11 + 0.16 * radial);

          // Gentle moonlight shimmer path toward the Painting Screen
          float moonReflection = exp(-pow(vWorldPos.x * 0.12, 2.0)) * smoothstep(20.0, -24.0, vWorldPos.y);
          col += vec3(0.14, 0.34, 0.46) * moonReflection * (0.16 + 0.14 * ripple);

          // Subtle arena edge cue
          float ring = smoothstep(0.32, 0.0, abs(dist - ${ARENA_RADIUS.toFixed(1)}));
          col += vec3(0.36, 0.78, 0.92) * ring * 0.24;

          // Smooth distance fade into dark misty horizon
          float edgeFade = smoothstep(46.0, 25.0, dist);
          col = mix(vec3(0.015, 0.044, 0.08), col, edgeFade);

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });

    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.y = 0;
    return mesh;
  }

  private buildArenaEnvironment() {
    // Distant misty ink-wash mountain & cliff silhouettes around the circular water arena
    const rockMat = new THREE.MeshStandardMaterial({
      color: 0x0b1a26,
      roughness: 0.95,
      metalness: 0.05,
    });

    for (let i = 0; i < 18; i++) {
      const angle = (i / 18) * Math.PI * 2;
      // Leave open sightline directly behind Painting Screen
      if (Math.sin(angle) < -0.82) continue;
      const r = ARENA_RADIUS + 11 + (i % 3) * 4.5;
      const h = 11 + ((i * 7) % 14);
      const w = 3.2 + (i % 4) * 1.1;
      const geom = new THREE.ConeGeometry(w, h, 7);
      const mesh = new THREE.Mesh(geom, rockMat);
      mesh.position.set(Math.cos(angle) * r, h * 0.42 - 1.2, Math.sin(angle) * r);
      mesh.rotation.y = i * 0.85;
      this.group.add(mesh);
    }

    // Half-submerged weathered ancient driftwood logs behind/flanking the Painting Screen (as seen in s1_moon_wave.png!)
    const woodMat = new THREE.MeshStandardMaterial({
      color: 0x2b2926,
      roughness: 0.92,
      metalness: 0.04,
    });
    const logs = [
      { x: 14, y: 0.35, z: -22, len: 11, rotY: 0.35, rotZ: 1.46 },
      { x: -15.5, y: 0.25, z: -21, len: 10, rotY: -0.4, rotZ: 1.5 },
      { x: 19, y: 0.2, z: -12, len: 8.5, rotY: 0.9, rotZ: 1.52 },
    ];
    for (const l of logs) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.72, l.len, 9), woodMat);
      log.position.set(l.x, l.y, l.z);
      log.rotation.set(0, l.rotY, l.rotZ);
      this.group.add(log);
    }

    // Tall billowing translucent silk drapes hanging from the night sky flanking the Painting Screen (iconic real-game backdrop!)
    const drapeMat = new THREE.MeshStandardMaterial({
      color: 0xaad4e6,
      emissive: 0x16394d,
      emissiveIntensity: 0.4,
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
      roughness: 0.6,
    });
    const drapePositions = [
      { x: -8.2, z: SCREEN_Z + 1.2, w: 1.6, h: 24 },
      { x: 8.4, z: SCREEN_Z + 1.4, w: 1.7, h: 24 },
      { x: -16.5, z: SCREEN_Z + 5.0, w: 1.4, h: 20 },
      { x: 16.8, z: SCREEN_Z + 4.8, w: 1.5, h: 20 },
    ];
    for (const d of drapePositions) {
      const dg = new THREE.PlaneGeometry(d.w, d.h, 2, 12);
      const dm = new THREE.Mesh(dg, drapeMat);
      dm.position.set(d.x, d.h * 0.5 - 0.5, d.z);
      dm.rotation.y = d.x < 0 ? 0.25 : -0.25;
      this.drapes.push(dm);
      this.group.add(dm);
    }

    // Soft pale moon halo high behind screen
    const moon = new THREE.Mesh(
      new THREE.CircleGeometry(7.5, 48),
      new THREE.MeshBasicMaterial({
        color: 0xd6f3ff,
        transparent: true,
        opacity: 0.16,
      })
    );
    moon.position.set(0, 23, -48);
    this.group.add(moon);
  }

  private buildPaintingScreen() {
    const screenGroup = new THREE.Group();
    screenGroup.position.set(0, 0, SCREEN_Z);

    const woodMat = new THREE.MeshStandardMaterial({
      color: 0x261c17,
      roughness: 0.58,
      metalness: 0.22,
    });
    const bronzeMat = new THREE.MeshStandardMaterial({
      color: 0xb08b4f,
      roughness: 0.38,
      metalness: 0.72,
    });

    // Carved freestanding wooden pedestal legs (traditional Chinese floor screen 屏風座)
    for (const sx of [-5.8, 5.8]) {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.7, 3.4), woodMat);
      foot.position.set(sx, 0.35, 0);
      screenGroup.add(foot);

      const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.2, 1.8), woodMat);
      bracket.position.set(sx, 1.5, 0);
      screenGroup.add(bracket);
    }

    // Lower carved crossbar
    const lowerBar = new THREE.Mesh(new THREE.BoxGeometry(12.8, 0.55, 0.8), woodMat);
    lowerBar.position.set(0, 1.15, 0);
    screenGroup.add(lowerBar);

    // Tall outer dark-lacquer pillars
    const pillarGeom = new THREE.BoxGeometry(0.62, 12.2, 0.68);
    const leftPillar = new THREE.Mesh(pillarGeom, woodMat);
    leftPillar.position.set(-6.15, 6.9, 0);
    const rightPillar = new THREE.Mesh(pillarGeom, woodMat);
    rightPillar.position.set(6.15, 6.9, 0);
    screenGroup.add(leftPillar, rightPillar);

    // Ornate top cornice beam with golden filigree trim
    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.75, 0.92), woodMat);
    topBeam.position.set(0, 13.0, 0);
    const innerGoldTop = new THREE.Mesh(new THREE.BoxGeometry(12.0, 0.16, 0.78), bronzeMat);
    innerGoldTop.position.set(0, 12.52, 0);
    const innerGoldBot = new THREE.Mesh(new THREE.BoxGeometry(12.0, 0.16, 0.78), bronzeMat);
    innerGoldBot.position.set(0, 1.52, 0);
    screenGroup.add(topBeam, innerGoldTop, innerGoldBot);

    // Dynamic canvas silk painting face (high-res 512x512)
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;

    const panel = new THREE.Mesh(
      new THREE.PlaneGeometry(11.6, 10.9),
      new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide })
    );
    panel.position.set(0, 7.0, 0.12);
    screenGroup.add(panel);

    // Subtle illumination on the silk face
    const screenLight = new THREE.PointLight(0x9ce8ff, 1.9, 24);
    screenLight.position.set(0, 7.2, 3.0);
    screenGroup.add(screenLight);

    return { canvas, ctx, texture, mesh: screenGroup };
  }

  private buildAmbientParticles(): THREE.Points {
    const count = 260;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 3 + Math.random() * (ARENA_RADIUS + 10);
      const a = Math.random() * Math.PI * 2;
      positions[i * 3] = Math.cos(a) * r;
      positions[i * 3 + 1] = 0.5 + Math.random() * 14;
      positions[i * 3 + 2] = Math.sin(a) * r;
    }
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const sc = document.createElement('canvas');
    sc.width = 32;
    sc.height = 32;
    const sctx = sc.getContext('2d')!;
    const g = sctx.createRadialGradient(16, 16, 1, 16, 16, 16);
    g.addColorStop(0, 'rgba(235,252,255,1)');
    g.addColorStop(0.5, 'rgba(130,232,255,0.75)');
    g.addColorStop(1, 'rgba(70,190,235,0)');
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, 32, 32);
    const mat = new THREE.PointsMaterial({
      map: new THREE.CanvasTexture(sc),
      color: 0xa6f0ff,
      size: 0.34,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    return new THREE.Points(geom, mat);
  }

  private buildCandleVisual(id: number, x: number, z: number): CandleVisual {
    const group = new THREE.Group();
    group.position.set(x, 0, z);

    // Warm antique gilded bronze matching ref_candle.png!
    const gildedBronzeMat = new THREE.MeshStandardMaterial({
      color: 0xc9a352,
      emissive: 0x261b08,
      emissiveIntensity: 0.35,
      roughness: 0.3,
      metalness: 0.85,
    });
    const darkBronzeMat = new THREE.MeshStandardMaterial({
      color: 0x735b2e,
      roughness: 0.42,
      metalness: 0.78,
    });
    const waxPuddleMat = new THREE.MeshStandardMaterial({
      color: 0xdce4ea,
      emissive: 0x1a303d,
      emissiveIntensity: 0.25,
      roughness: 0.55,
    });
    const darkWaxMat = new THREE.MeshStandardMaterial({
      color: 0x353b42,
      roughness: 0.7,
    });
    const ivoryWaxMat = new THREE.MeshStandardMaterial({
      color: 0xe6e0d2,
      roughness: 0.6,
    });

    // Sculpted tripod/quadrupod gilded base with lotus foot pedestal
    const footLotus = new THREE.Mesh(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.0, 0.02),
          new THREE.Vector2(0.55, 0.04),
          new THREE.Vector2(0.38, 0.22),
          new THREE.Vector2(0.22, 0.36),
          new THREE.Vector2(0.11, 0.55),
        ],
        14
      ),
      darkBronzeMat
    );
    group.add(footLotus);

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const legCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a) * 0.14, 0.46, Math.sin(a) * 0.14),
        new THREE.Vector3(Math.cos(a) * 0.52, 0.26, Math.sin(a) * 0.52),
        new THREE.Vector3(Math.cos(a) * 0.88, 0.04, Math.sin(a) * 0.88),
      ]);
      const leg = new THREE.Mesh(
        new THREE.TubeGeometry(legCurve, 10, 0.048, 7, false),
        gildedBronzeMat
      );
      group.add(leg);
    }

    // Slender carved antique-gold shaft with ornate bamboo-node rings
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.09, 3.35, 12), gildedBronzeMat);
    stem.position.y = 1.72;
    group.add(stem);

    for (const cy of [0.68, 1.48, 2.28, 3.08]) {
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.038, 8, 16), gildedBronzeMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = cy;
      group.add(collar);
    }

    const flames: THREE.Group[] = [];

    // Helper: delicate stepped S-arm bronze branch + wide flared golden saucer (matches ref_candle.png!)
    const addBranch = (bx: number, by: number, bz: number, attachY: number, scale = 1) => {
      if (Math.hypot(bx, bz) > 0.05) {
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, attachY, 0),
          new THREE.Vector3(bx * 0.62, attachY - 0.06, bz * 0.62),
          new THREE.Vector3(bx * 0.94, attachY + 0.04, bz * 0.94),
          new THREE.Vector3(bx, by - 0.04, bz),
        ]);
        const arm = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 12, 0.03, 7, false),
          gildedBronzeMat
        );
        group.add(arm);
      }

      // Flared gilded oil-lamp saucer dish (LatheGeometry for real curved cup!)
      const saucer = new THREE.Mesh(
        new THREE.LatheGeometry(
          [
            new THREE.Vector2(0.0, 0.0),
            new THREE.Vector2(0.11 * scale, 0.02),
            new THREE.Vector2(0.28 * scale, 0.11 * scale),
            new THREE.Vector2(0.24 * scale, 0.14 * scale),
          ],
          14
        ),
        gildedBronzeMat
      );
      saucer.position.set(bx, by - 0.04, bz);
      group.add(saucer);

      // Pillar candle sitting inside saucer
      const wax = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055 * scale, 0.065 * scale, 0.28 * scale, 8),
        ivoryWaxMat
      );
      wax.position.set(bx, by + 0.16 * scale, bz);
      group.add(wax);

      // Multi-layered jade-cyan ghost flame (outer soft teardrop + bright turquoise body + white core)
      const fGroup = new THREE.Group();
      fGroup.position.set(bx, by + 0.34 * scale, bz);

      const glowHalo = new THREE.Mesh(
        new THREE.SphereGeometry(0.18 * scale, 10, 10),
        new THREE.MeshBasicMaterial({
          color: 0x3ef0ff,
          transparent: true,
          opacity: 0.34,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      glowHalo.position.y = 0.16 * scale;

      const outerFlame = new THREE.Mesh(
        new THREE.ConeGeometry(0.11 * scale, 0.44 * scale, 10),
        new THREE.MeshBasicMaterial({
          color: 0x4ef2ff,
          transparent: true,
          opacity: 0.86,
        })
      );
      outerFlame.position.y = 0.18 * scale;

      const innerFlame = new THREE.Mesh(
        new THREE.ConeGeometry(0.052 * scale, 0.26 * scale, 8),
        new THREE.MeshBasicMaterial({ color: 0xf2ffff })
      );
      innerFlame.position.y = 0.11 * scale;

      fGroup.add(glowHalo, outerFlame, innerFlame);
      group.add(fGroup);
      flames.push(fGroup);
    };

    // Crown top + 2 tiers of 4 stepped branches (9 branches total — 青銅九枝燭台)
    addBranch(0, 3.4, 0, 3.4, 1.2);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      addBranch(Math.cos(a) * 0.78, 2.66, Math.sin(a) * 0.78, 2.28, 0.96);
    }
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      addBranch(Math.cos(a) * 1.12, 1.88, Math.sin(a) * 1.12, 1.48, 0.92);
    }

    // Authentic white melted-wax clusters & votive pillar candles standing in the water (matches ref_candle.png!)
    const waxClusterAngles = [0.4, 2.5, 4.6];
    for (const ca of waxClusterAngles) {
      const wx = Math.cos(ca) * 1.32;
      const wz = Math.sin(ca) * 1.32;
      const puddle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.62, 0.07, 10),
        waxPuddleMat
      );
      puddle.position.set(wx, 0.035, wz);
      puddle.scale.set(1.2, 1, 0.82);
      puddle.rotation.y = ca;
      group.add(puddle);

      // 3-4 varied height votive candles per wax mound
      for (let j = 0; j < 4; j++) {
        const jx = wx + (j - 1.5) * 0.16 * Math.cos(ca + 1.2);
        const jz = wz + (j - 1.5) * 0.16 * Math.sin(ca + 1.2);
        const vh = 0.28 + ((j * 3 + id) % 4) * 0.22;
        const vc = new THREE.Mesh(
          new THREE.CylinderGeometry(0.052, 0.072, vh, 8),
          j === 0 ? darkWaxMat : ivoryWaxMat
        );
        vc.position.set(jx, vh * 0.5 + 0.04, jz);
        group.add(vc);
      }
    }

    // Rising spirit ember particles around lit candelabra
    const eCount = 22;
    const ePos = new Float32Array(eCount * 3);
    for (let i = 0; i < eCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 0.25 + Math.random() * 1.15;
      ePos[i * 3] = Math.cos(a) * r;
      ePos[i * 3 + 1] = 1.4 + Math.random() * 2.8;
      ePos[i * 3 + 2] = Math.sin(a) * r;
    }
    const eGeo = new THREE.BufferGeometry();
    eGeo.setAttribute('position', new THREE.BufferAttribute(ePos, 3));
    const emberPoints = new THREE.Points(
      eGeo,
      new THREE.PointsMaterial({
        color: 0x7ef7ff,
        size: 0.14,
        transparent: true,
        opacity: 0.8,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    group.add(emberPoints);

    // Delicate luminous circular water-ripple boundary around each candle
    const waterRing = new THREE.Mesh(
      new THREE.RingGeometry(1.98, 2.16, 56),
      new THREE.MeshBasicMaterial({
        color: 0x8ef3ff,
        transparent: true,
        opacity: 0.44,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    waterRing.rotation.x = -Math.PI / 2;
    waterRing.position.y = 0.05;
    group.add(waterRing);

    // Point light for lit cyan illumination
    const flameLight = new THREE.PointLight(0x52eaff, 2.5, 13);
    flameLight.position.set(0, 3.6, 0);
    group.add(flameLight);

    // Authentic 水袖舞 wrapped pale-silk water-sleeve coils + jade glow (matches ref_candle.png!)
    const vineGroup = new THREE.Group();
    const silkCoilMat = new THREE.MeshStandardMaterial({
      color: 0xe6f8ff,
      emissive: 0x2fd8b8,
      emissiveIntensity: 0.72,
      roughness: 0.35,
      transparent: true,
      opacity: 0.9,
    });
    for (let strand = 0; strand < 2; strand++) {
      const pts: THREE.Vector3[] = [];
      for (let step = 0; step <= 22; step++) {
        const t = step / 22;
        const ang = t * Math.PI * 5.2 + strand * Math.PI;
        const rad = 0.85 - t * 0.25 + Math.sin(t * Math.PI * 3) * 0.12;
        pts.push(new THREE.Vector3(Math.cos(ang) * rad, 0.3 + t * 2.95, Math.sin(ang) * rad));
      }
      const coil = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, 0.095, 7, false),
        silkCoilMat
      );
      vineGroup.add(coil);
    }
    // Lower wrapped silk bandage cylinder around stem base (exact detail in ref_candle.png!)
    const baseWrap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.52, 0.64, 1.1, 14, 1, true),
      silkCoilMat
    );
    baseWrap.position.y = 0.62;
    vineGroup.add(baseWrap);
    vineGroup.visible = false;
    group.add(vineGroup);

    // Authentic real-game style overhead medallion icon
    const badgeCanvas = document.createElement('canvas');
    badgeCanvas.width = 160;
    badgeCanvas.height = 140;
    const badgeCtx = badgeCanvas.getContext('2d')!;
    const badgeTexture = new THREE.CanvasTexture(badgeCanvas);
    badgeTexture.colorSpace = THREE.SRGBColorSpace;
    const badgeSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: badgeTexture,
        transparent: true,
        depthTest: true,
        depthWrite: false,
      })
    );
    badgeSprite.position.set(0, 4.85, 0);
    badgeSprite.scale.set(2.05, 1.8, 1);
    group.add(badgeSprite);

    return {
      id,
      group,
      flames,
      emberPoints,
      flameLight,
      waterRing,
      vineGroup,
      badgeSprite,
      badgeCanvas,
      badgeCtx,
      badgeTexture,
      lastBadgeKey: '',
    };
  }

  /**
   * Authentic Where Winds Meet (燕雲十六聲) 1~6 raid ground markers:
   * Tall luminous vertical light pillar + glowing calligraphy circle medallion + numeral 1~6.
   * Colors verified directly against real-combat footage (s2_screen_map.png, buf_s2_128.png, chk_s2_120.png):
   *   1: Champagne Gold  2: Mint Jade  3: Sky Ice Blue  4: Lavender Purple  5: Coral Red  6: Emerald Green
   */
  private buildRaidMarker(num: number, candleX: number, candleZ: number): THREE.Group {
    const palette: Record<number, { hex: number; glow: string; core: string }> = {
      1: { hex: 0xf7db88, glow: '#ffe28a', core: '#fff8db' },
      2: { hex: 0x76e8b8, glow: '#7cf2c0', core: '#e3fff3' },
      3: { hex: 0x6ecbff, glow: '#78d2ff', core: '#e6f7ff' },
      4: { hex: 0xc98aff, glow: '#d49cff', core: '#f6e8ff' },
      5: { hex: 0xff7878, glow: '#ff8080', core: '#ffe6e6' },
      6: { hex: 0x72f0a0, glow: '#7bf5a8', core: '#e8fff0' },
    };
    const p = palette[num] ?? palette[1];

    // Place marker pillar right beside the candelabra on its slightly outer side so it never obscures ✓/✗
    const len = Math.max(0.1, Math.hypot(candleX, candleZ));
    const mx = candleX + (candleX / len) * 1.75;
    const mz = candleZ + (candleZ / len) * 1.75;

    const g = new THREE.Group();
    g.position.set(mx, 0, mz);

    // Water-surface glowing pool & crisp inner ring at pillar base
    const basePool = new THREE.Mesh(
      new THREE.CircleGeometry(0.95, 28),
      new THREE.MeshBasicMaterial({
        color: p.hex,
        transparent: true,
        opacity: 0.28,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    basePool.rotation.x = -Math.PI / 2;
    basePool.position.y = 0.055;

    const baseRing = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.56, 28),
      new THREE.MeshBasicMaterial({
        color: p.hex,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    baseRing.rotation.x = -Math.PI / 2;
    baseRing.position.y = 0.065;
    g.add(basePool, baseRing);

    // Tall slender vertical light beam (bright core + soft outer aura, matching real-game pillar!)
    const beamH = 4.2;
    const innerBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.14, beamH, 10, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.75,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    innerBeam.position.y = beamH * 0.5 + 0.05;

    const outerBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.36, beamH, 12, 1, true),
      new THREE.MeshBasicMaterial({
        color: p.hex,
        transparent: true,
        opacity: 0.36,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    outerBeam.position.y = beamH * 0.5 + 0.05;
    this.raidMarkerBeams.push(outerBeam);
    g.add(innerBeam, outerBeam);

    // Floating hand-brushed calligraphy ring + numeral sprite perched right atop the light pillar
    const canvas = document.createElement('canvas');
    canvas.width = 192;
    canvas.height = 192;
    const ctx = canvas.getContext('2d')!;
    const cx = 96;
    const cy = 96;

    // Soft outer colored bloom
    const bloom = ctx.createRadialGradient(cx, cy, 42, cx, cy, 88);
    bloom.addColorStop(0, `${p.glow}55`);
    bloom.addColorStop(0.6, `${p.glow}22`);
    bloom.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = bloom;
    ctx.beginPath();
    ctx.arc(cx, cy, 88, 0, Math.PI * 2);
    ctx.fill();

    // Subtle dark translucent center so the ring reads crisply against both water & silk screen
    ctx.fillStyle = 'rgba(5, 11, 18, 0.38)';
    ctx.beginPath();
    ctx.arc(cx, cy, 56, 0, Math.PI * 2);
    ctx.fill();

    // Organic calligraphy brush-stroke circle (thick luminous sweep + tapered accent arc)
    ctx.save();
    ctx.shadowColor = p.glow;
    ctx.shadowBlur = 18;
    ctx.strokeStyle = p.glow;
    ctx.lineWidth = 9.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, 56, -0.35, Math.PI * 1.85);
    ctx.stroke();

    ctx.strokeStyle = p.core;
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 56, -0.9, Math.PI * 1.25);
    ctx.stroke();

    // Thin decorative calligraphic tail stroke
    ctx.strokeStyle = `${p.glow}bb`;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(cx, cy, 62, Math.PI * 0.65, Math.PI * 1.45);
    ctx.stroke();

    // Bold stylized numeral 1~6 inside the ring
    ctx.shadowColor = p.glow;
    ctx.shadowBlur = 14;
    ctx.fillStyle = p.core;
    ctx.font = 'italic 900 74px "Noto Sans Mono CJK TC", "Noto Sans Mono", "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(num), cx - 2, cy + 2);

    // Authentic subtle downward chevron pointer beneath the calligraphy ring (matches source 2 00:50!)
    ctx.fillStyle = p.core;
    ctx.beginPath();
    ctx.moveTo(cx - 10, cy + 68);
    ctx.lineTo(cx + 10, cy + 68);
    ctx.lineTo(cx, cy + 82);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        depthTest: true,
        depthWrite: false,
      })
    );
    sprite.position.set(0, beamH + 0.72, 0);
    sprite.scale.set(1.95, 1.95, 1);
    this.raidMarkerSprites.push(sprite);
    g.add(sprite);

    return g;
  }

  public update(
    dt: number,
    elapsed: number,
    candles: CandleState[],
    screenMode: 'candles' | 'poem' | 'idle',
    poemPair: readonly [string, string]
  ) {
    this.waterUniforms.uTime.value = elapsed;
    this.particles.rotation.y = elapsed * 0.02;

    // Gentle wind sway on the hanging silk drapes behind the Painting Screen
    for (let i = 0; i < this.drapes.length; i++) {
      const dm = this.drapes[i];
      dm.rotation.z = Math.sin(elapsed * 0.8 + i * 1.4) * 0.04;
    }

    // Subtle breathing glow on the 1~6 raid ground marker beams & rings
    for (let i = 0; i < this.raidMarkerBeams.length; i++) {
      const bm = this.raidMarkerBeams[i];
      (bm.material as THREE.MeshBasicMaterial).opacity = 0.32 + Math.sin(elapsed * 2.6 + i) * 0.08;
    }
    for (let i = 0; i < this.raidMarkerSprites.length; i++) {
      const sp = this.raidMarkerSprites[i];
      sp.position.y = 4.92 + Math.sin(elapsed * 2.2 + i * 0.9) * 0.08;
    }

    // Update Painting Screen only when state or language changes
    const screenKey =
      getLang() +
      '|' +
      screenMode +
      '|' +
      poemPair.join('') +
      '|' +
      candles.map((c) => `${c.targetLit ? 1 : 0}${c.showCheck ? 1 : 0}`).join('');
    if (screenKey !== this.lastScreenKey) {
      this.lastScreenKey = screenKey;
      this.redrawPaintingScreen(candles, screenMode, poemPair);
    }

    // Update candles
    for (let i = 0; i < candles.length; i++) {
      const state = candles[i];
      const vis = this.candleVisuals[i];
      if (!vis) continue;

      for (let f = 0; f < vis.flames.length; f++) {
        const flame = vis.flames[f];
        flame.visible = state.lit;
        if (state.lit) {
          const pulse = 0.88 + Math.sin(elapsed * 9 + i * 1.7 + f * 1.3) * 0.16;
          flame.scale.set(1, pulse, 1);
        }
      }

      vis.flameLight.intensity = state.lit ? 2.5 + Math.sin(elapsed * 6.5 + i) * 0.35 : 0;
      vis.emberPoints.visible = state.lit;
      if (state.lit) {
        vis.emberPoints.rotation.y = elapsed * 0.45 + i;
      }

      const ringMat = vis.waterRing.material as THREE.MeshBasicMaterial;
      if (state.hasVines) {
        ringMat.color.setHex(0x28ebaa);
        ringMat.opacity = 0.72;
      } else if (state.lit) {
        ringMat.color.setHex(0x88f4ff);
        ringMat.opacity = 0.52;
      } else {
        ringMat.color.setHex(0x6b889c);
        ringMat.opacity = 0.28;
      }

      vis.vineGroup.visible = state.hasVines;
      if (state.hasVines) {
        vis.vineGroup.rotation.y = elapsed * 0.45;
      }

      const badgeKey = `${state.lit ? 1 : 0}_${state.targetLit ? 1 : 0}_${state.showCheck ? 1 : 0}_${state.hasVines ? Math.round(state.vineHp) : -1}_${state.poemChar ?? ''}_${state.poemClaimed ? 1 : 0}`;
      if (badgeKey !== vis.lastBadgeKey) {
        vis.lastBadgeKey = badgeKey;
        this.redrawCandleBadge(vis, state);
      }
    }
  }

  private redrawPaintingScreen(
    candles: CandleState[],
    screenMode: 'candles' | 'poem' | 'idle',
    poemPair: readonly [string, string]
  ) {
    const ctx = this.screenCtx;
    const w = this.screenCanvas.width;
    const h = this.screenCanvas.height;

    // Aged pale rice-paper / silk background with subtle ink-wash mist at bottom (authentic wuxia painting screen!)
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#e8eff1');
    grad.addColorStop(0.75, '#d2dee3');
    grad.addColorStop(1, '#b8cad1');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle misty ink mountain silhouette along lower background
    ctx.fillStyle = 'rgba(42, 68, 82, 0.08)';
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h * 0.72);
    ctx.quadraticCurveTo(w * 0.25, h * 0.56, w * 0.5, h * 0.68);
    ctx.quadraticCurveTo(w * 0.78, h * 0.52, w, h * 0.66);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Inner silk border lines
    ctx.strokeStyle = 'rgba(54, 72, 82, 0.28)';
    ctx.lineWidth = 4;
    ctx.strokeRect(18, 18, w - 36, h - 36);

    if (screenMode === 'poem') {
      ctx.fillStyle = '#1b3544';
      ctx.font = 'bold 30px "Noto Sans Mono CJK TC", "Noto Sans Mono", "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(t('畫屏印證・詩文', 'Painted Screen Check · Poem'), w / 2, 78);

      ctx.fillStyle = '#0e4c68';
      ctx.font = 'bold 46px "Noto Sans Mono CJK TC", "Noto Sans Mono", "Noto Sans TC", sans-serif';
      ctx.fillText(poemPair[0], w / 2, 235);
      ctx.fillText(poemPair[1], w / 2, 330);

      ctx.fillStyle = '#536c7a';
      ctx.font = '20px "Noto Sans Mono CJK TC", "Noto Sans Mono", "Noto Sans TC", sans-serif';
      ctx.fillText(t('右列上句・左列下句', 'Right: Line 1 · Left: Line 2'), w / 2, 430);
      this.screenTexture.needsUpdate = true;
      return;
    }

    // Authentic clean hexagonal 6-candle icon map on the pale silk screen (matches zoom_s1_dual.png!)
    const rowY = [132, 260, 388];

    for (const c of candles) {
      const xOffset = c.row === 1 ? 156 : 90;
      const cx = c.side === 'left' ? w / 2 - xOffset : w / 2 + xOffset;
      const cy = rowY[c.row];
      const showLit = screenMode === 'idle' ? c.lit : c.targetLit;

      if (showLit) {
        // Soft turquoise halo behind lit candle
        const g = ctx.createRadialGradient(cx, cy - 12, 3, cx, cy - 12, 36);
        g.addColorStop(0, 'rgba(72, 236, 255, 0.55)');
        g.addColorStop(1, 'rgba(72, 236, 255, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy - 12, 36, 0, Math.PI * 2);
        ctx.fill();
      }

      // Slender classical ink-painted pillar candle (matches zoom_s1_dual.png painting screen!)
      ctx.fillStyle = showLit ? '#39b8d4' : '#3d565e';
      ctx.fillRect(cx - 8, cy - 6, 16, 36);
      ctx.fillStyle = showLit ? '#268ba3' : '#2c4047';
      ctx.fillRect(cx - 13, cy + 28, 26, 6);

      if (showLit) {
        ctx.fillStyle = '#4beeff';
        ctx.beginPath();
        ctx.moveTo(cx, cy - 38);
        ctx.quadraticCurveTo(cx + 12, cy - 18, cx, cy - 6);
        ctx.quadraticCurveTo(cx - 12, cy - 18, cx, cy - 38);
        ctx.fill();

        ctx.fillStyle = '#ebffff';
        ctx.beginPath();
        ctx.moveTo(cx, cy - 26);
        ctx.quadraticCurveTo(cx + 5, cy - 15, cx, cy - 8);
        ctx.quadraticCurveTo(cx - 5, cy - 15, cx, cy - 26);
        ctx.fill();
      } else {
        ctx.strokeStyle = '#24343a';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 6);
        ctx.lineTo(cx, cy - 15);
        ctx.stroke();
      }
    }

    this.screenTexture.needsUpdate = true;
  }

  private redrawCandleBadge(vis: CandleVisual, state: CandleState) {
    const ctx = vis.badgeCtx;
    const w = vis.badgeCanvas.width;
    const h = vis.badgeCanvas.height;
    ctx.clearRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2 + 4;

    // 1. Authentic misty ink-black circular backdrop (exact match to zoom_s1_dual.png & zoom_s3_op.png!)
    const bgGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, 48);
    bgGrad.addColorStop(0, 'rgba(4, 10, 15, 0.94)');
    bgGrad.addColorStop(0.72, 'rgba(6, 14, 20, 0.84)');
    bgGrad.addColorStop(1, 'rgba(6, 14, 20, 0)');
    ctx.fillStyle = bgGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, 48, 0, Math.PI * 2);
    ctx.fill();

    // 2. Authentic Lit vs Extinguished candle icon inside the dark circle:
    //    - Lit: entire pillar glows luminous pale cyan-white with bright turquoise flame & wax drips
    //    - Extinguished: very dark muted grey-brown silhouette blending subtly into the black orb (no flame!)
    if (state.lit) {
      const aura = ctx.createRadialGradient(cx, cy - 10, 3, cx, cy - 10, 34);
      aura.addColorStop(0, 'rgba(130, 248, 255, 0.85)');
      aura.addColorStop(0.55, 'rgba(42, 205, 245, 0.35)');
      aura.addColorStop(1, 'rgba(42, 205, 245, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, cy - 10, 34, 0, Math.PI * 2);
      ctx.fill();

      // Glowing pale ice-blue dripping candle body
      const bodyGrad = ctx.createLinearGradient(cx - 10, cy - 4, cx + 10, cy + 30);
      bodyGrad.addColorStop(0, '#c8faff');
      bodyGrad.addColorStop(1, '#58c7e0');
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.roundRect(cx - 9, cy - 3, 18, 32, 4);
      ctx.fill();
      // Flared base
      ctx.fillRect(cx - 13, cy + 25, 26, 5);

      // Tapered glowing cyan-white flame
      ctx.fillStyle = '#4beeff';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 35);
      ctx.bezierCurveTo(cx + 13, cy - 18, cx + 11, cy - 6, cx, cy - 3);
      ctx.bezierCurveTo(cx - 11, cy - 6, cx - 13, cy - 18, cx, cy - 35);
      ctx.fill();

      ctx.fillStyle = '#f2ffff';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 23);
      ctx.bezierCurveTo(cx + 5, cy - 14, cx + 5, cy - 7, cx, cy - 5);
      ctx.bezierCurveTo(cx - 5, cy - 7, cx - 5, cy - 14, cx, cy - 23);
      ctx.fill();
    } else {
      // Very dark extinguished candle silhouette (exact low-key look in zoom_s1_star.png & zoom_s3_moon.png!)
      ctx.fillStyle = '#2d343a';
      ctx.beginPath();
      ctx.roundRect(cx - 9, cy - 3, 18, 31, 4);
      ctx.fill();
      ctx.fillStyle = '#23292e';
      ctx.fillRect(cx - 13, cy + 25, 26, 5);
      // Dark stub wick
      ctx.strokeStyle = '#3f474e';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 3);
      ctx.lineTo(cx, cy - 11);
      ctx.stroke();
    }

    // 3. Sharp tapered brushstroke ✓ (pale mint-white) or ✗ (crimson-red) at bottom-right rim (exact match to zoom_s1_dual.png!)
    if (state.showCheck) {
      const ok = state.lit === state.targetLit;
      if (ok) {
        // Sharp sword-stroke pale jade-white checkmark
        ctx.fillStyle = '#c8f7d4';
        ctx.shadowColor = '#3de896';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.moveTo(cx + 10, cy + 18);
        ctx.lineTo(cx + 22, cy + 34);
        ctx.lineTo(cx + 48, cy + 2);
        ctx.lineTo(cx + 22, cy + 25);
        ctx.closePath();
        ctx.fill();
        ctx.shadowBlur = 0;
      } else {
        // Sharp crossed crimson blade-stroke X
        ctx.fillStyle = '#ff4b4b';
        ctx.shadowColor = '#ff2222';
        ctx.shadowBlur = 8;
        const drawSlash = (x1: number, y1: number, x2: number, y2: number) => {
          const mx = (x1 + x2) * 0.5;
          const my = (y1 + y2) * 0.5;
          const dx = x2 - x1;
          const dy = y2 - y1;
          const len = Math.hypot(dx, dy);
          const nx = (-dy / len) * 4.2;
          const ny = (dx / len) * 4.2;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(mx + nx, my + ny);
          ctx.lineTo(x2, y2);
          ctx.lineTo(mx - nx, my - ny);
          ctx.closePath();
          ctx.fill();
        };
        drawSlash(cx + 14, cy + 6, cx + 44, cy + 36);
        drawSlash(cx + 44, cy + 6, cx + 14, cy + 36);
        ctx.shadowBlur = 0;
      }
    } else if (state.hasVines) {
      ctx.fillStyle = '#14362c';
      ctx.beginPath();
      ctx.roundRect(cx + 2, cy + 6, 56, 28, 8);
      ctx.fill();
      ctx.strokeStyle = '#28ebaa';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#8cffd8';
      ctx.font = 'bold 17px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${Math.ceil(state.vineHp)}%`, cx + 30, cy + 20);
    } else if (state.poemChar && !state.poemClaimed) {
      ctx.fillStyle = 'rgba(255, 214, 84, 0.95)';
      ctx.beginPath();
      ctx.arc(cx + 28, cy + 18, 21, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#121b24';
      ctx.font = 'bold 28px "Noto Sans Mono CJK TC", "Noto Sans Mono", "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(state.poemChar, cx + 28, cy + 20);
    }

    vis.badgeTexture.needsUpdate = true;
  }
}
