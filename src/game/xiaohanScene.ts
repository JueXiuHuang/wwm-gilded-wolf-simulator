import * as THREE from 'three';
import { ARENA_RADIUS } from './constants';

export class XiaoHanArena {
  public readonly group = new THREE.Group();
  private groundUniforms = { uTime: { value: 0 } };
  private skyUniforms = { uTime: { value: 0 } };
  private flameUniforms = { uTime: { value: 0 } };
  private embers: THREE.Points;
  private banners: THREE.Mesh[] = [];

  constructor() {
    this.group.add(this.buildDuskSkyDome());
    this.group.add(this.buildDesertGround());
    this.buildFireWallPerimeter();
    this.buildBattlefieldProps();
    this.embers = this.buildEmberParticles();
    this.group.add(this.embers);
  }

  private buildDuskSkyDome(): THREE.Mesh {
    const geom = new THREE.SphereGeometry(98, 32, 20);
    const mat = new THREE.ShaderMaterial({
      uniforms: this.skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec3 vWorldDir;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }

        void main() {
          float h = clamp(vWorldDir.y, -0.05, 1.0);
          // Authentic blazing amber-ochre dusk desert sky (matches source 2 & source 3!)
          vec3 horizon = vec3(0.62, 0.34, 0.16);
          vec3 midSky = vec3(0.32, 0.16, 0.10);
          vec3 zenith = vec3(0.11, 0.06, 0.055);
          vec3 col = mix(horizon, midSky, smoothstep(0.0, 0.28, h));
          col = mix(col, zenith, smoothstep(0.24, 0.78, h));

          // Glowing sunset fire-haze band along the northern horizon
          float sunDir = max(0.0, dot(normalize(vec2(vWorldDir.x, vWorldDir.z)), normalize(vec2(0.25, -1.0))));
          col += vec3(0.55, 0.25, 0.08) * pow(sunDir, 3.0) * smoothstep(0.45, 0.0, h);

          // Drifting smoky battlefield clouds
          vec2 cuv = vec2(atan(vWorldDir.z, vWorldDir.x) * 2.2, h * 5.0);
          float smoke = noise(cuv + vec2(uTime * 0.04, 0.0)) * 0.65 + noise(cuv * 2.4 - vec2(uTime * 0.07, 0.0)) * 0.35;
          col = mix(col, vec3(0.45, 0.24, 0.13), smoothstep(0.45, 0.82, smoke) * smoothstep(0.55, 0.04, h) * 0.45);

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    return new THREE.Mesh(geom, mat);
  }

  private buildDesertGround(): THREE.Mesh {
    const geom = new THREE.CircleGeometry(ARENA_RADIUS + 26, 112);
    geom.rotateX(-Math.PI / 2);

    const mat = new THREE.ShaderMaterial({
      uniforms: this.groundUniforms,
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

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }

        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }

        void main() {
          float dist = length(vWorldPos);
          float n1 = noise(vWorldPos * 0.22);
          float n2 = noise(vWorldPos * 0.68 + 4.3);
          float n3 = noise(vWorldPos * 1.85 - 2.1);
          float grit = n1 * 0.55 + n2 * 0.3 + n3 * 0.15;

          // Warm sunlit desert sand & scorched battleground earth (matches source 2/3 brighter warm tones!)
          vec3 sand = vec3(0.39, 0.255, 0.155);
          vec3 dirt = vec3(0.24, 0.155, 0.095);
          vec3 charSoil = vec3(0.14, 0.085, 0.055);
          vec3 col = mix(dirt, sand, grit);

          // Subtle concentric battleground stone ring & scorch patches
          float scorch = smoothstep(0.62, 0.85, noise(vWorldPos * 0.14 + 9.2));
          col = mix(col, charSoil, scorch * 0.45);

          // Subtle worn sandy flagstone grid hint
          vec2 grid = abs(fract(vWorldPos * 0.32 - 0.5) - 0.5) / 0.03;
          float seam = 1.0 - min(min(grid.x, grid.y), 1.0);
          col = mix(col, dirt * 0.72, seam * 0.18 * smoothstep(24.0, 6.0, dist));

          // Intense glowing orange-gold firelight bounce near outer blazing fire wall
          float fireEdge = smoothstep(5.5, 0.0, abs(dist - ${ARENA_RADIUS.toFixed(1)}));
          float flicker = 0.82 + 0.18 * sin(uTime * 6.5 + atan(vWorldPos.y, vWorldPos.x) * 11.0);
          col += vec3(0.95, 0.42, 0.1) * fireEdge * flicker * 0.72;

          // Bright molten perimeter boundary line
          float rim = smoothstep(0.48, 0.0, abs(dist - ${ARENA_RADIUS.toFixed(1)}));
          col += vec3(1.0, 0.72, 0.28) * rim * 0.95;

          // Outer smoky horizon blend
          float fade = smoothstep(48.0, 27.0, dist);
          col = mix(vec3(0.18, 0.095, 0.055), col, fade);

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });

    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.y = 0;
    return mesh;
  }

  private buildFireWallPerimeter() {
    // Continuous animated GLSL blazing flame curtain ringing the outer arena perimeter!
    const segs = 40;
    const flameMat = new THREE.ShaderMaterial({
      uniforms: this.flameUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vUv;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) {
          vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
                     mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
        }
        void main() {
          vec2 uv = vUv;
          float n = noise(vec2(uv.x * 26.0, uv.y * 4.5 - uTime * 3.8)) * 0.65
                  + noise(vec2(uv.x * 54.0 + 3.1, uv.y * 9.0 - uTime * 6.2)) * 0.35;
          float flameMask = smoothstep(0.15 + uv.y * 0.78, 0.55 + uv.y * 0.35, n) * (1.0 - uv.y);
          float baseGlow = smoothstep(0.35, 0.0, uv.y) * 0.75;
          float alpha = clamp(flameMask * 1.45 + baseGlow, 0.0, 1.0) * smoothstep(1.0, 0.8, uv.y);
          vec3 col = mix(vec3(0.95, 0.24, 0.05), vec3(1.0, 0.84, 0.36), clamp(1.0 - uv.y * 1.2 + n * 0.35, 0.0, 1.0));
          gl_FragColor = vec4(col, alpha * 0.76);
        }
      `,
    });

    const ringWall = new THREE.Mesh(
      new THREE.CylinderGeometry(ARENA_RADIUS + 0.8, ARENA_RADIUS + 0.8, 3.6, segs, 1, true),
      flameMat
    );
    ringWall.position.y = 1.75;
    this.group.add(ringWall);
  }

  private buildBattlefieldProps() {
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x3b261a, roughness: 0.88 });
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x45352b, roughness: 0.92 });
    const sandbagMat = new THREE.MeshStandardMaterial({ color: 0x6b523b, roughness: 0.92 });
    const bannerMat = new THREE.MeshStandardMaterial({
      color: 0x992020,
      emissive: 0x260606,
      emissiveIntensity: 0.35,
      roughness: 0.68,
      side: THREE.DoubleSide,
    });
    const lanternMat = new THREE.MeshBasicMaterial({ color: 0xffc864 });

    const segs = 24;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const r = ARENA_RADIUS + 2.4;

      // Wooden cheval-de-frise spiked siege barricades (拒馬) & sandbags
      if (i % 2 === 0) {
        const bx = Math.cos(a) * r;
        const bz = Math.sin(a) * r;
        const bar = new THREE.Group();
        bar.position.set(bx, 0, bz);
        bar.rotation.y = -a + Math.PI / 2;

        const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 3.4, 6), woodMat);
        beam.rotation.z = Math.PI / 2;
        beam.position.y = 0.85;
        bar.add(beam);

        for (const sx of [-1.2, 0, 1.2]) {
          for (const tilt of [-0.58, 0.58]) {
            const spike = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.06, 2.2, 5), woodMat);
            spike.position.set(sx, 0.85, 0);
            spike.rotation.x = tilt;
            bar.add(spike);
          }
        }
        const bag = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.65, 1.0), sandbagMat);
        bag.position.set(0, 0.32, 0.75);
        bar.add(bag);
        this.group.add(bar);
      }

      // Tall crimson Khitan war banners with gold finials (keep South camera sightline 100% clear!)
      if (i % 3 === 0 && !(Math.sin(a) > 0.72 && Math.abs(Math.cos(a)) < 0.35)) {
        const bx = Math.cos(a) * (r + 2.4);
        const bz = Math.sin(a) * (r + 2.4);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 9.6, 6), woodMat);
        pole.position.set(bx, 4.8, bz);
        const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.8, 6), woodMat);
        crossbar.rotation.z = Math.PI / 2;
        crossbar.position.set(bx, 9.1, bz);
        crossbar.rotation.y = -a;
        const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 4.4, 2, 8), bannerMat);
        flag.position.set(bx, 6.8, bz);
        flag.rotation.y = -a;
        this.banners.push(flag);
        this.group.add(pole, crossbar, flag);
      }
    }

    // Distant stone fortress battlement walls & timber watchtowers on North horizon (matches source 2/3!)
    for (const sx of [-17, 17]) {
      const tower = new THREE.Group();
      tower.position.set(sx, 0, -31);
      for (const px of [-2.3, 2.3]) {
        for (const pz of [-2.3, 2.3]) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 14.5, 6), woodMat);
          post.position.set(px, 7.25, pz);
          tower.add(post);
        }
      }
      const deck = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.45, 5.6), woodMat);
      deck.position.y = 9.2;
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1.3, 5.8), woodMat);
      parapet.position.y = 10.1;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(4.4, 2.4, 4), stoneMat);
      roof.position.y = 14.8;
      roof.rotation.y = Math.PI / 4;
      const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 8), lanternMat);
      lantern.position.set(0, 11.4, 2.6);
      tower.add(deck, parapet, roof, lantern);
      this.group.add(tower);
    }

    // Crenellated fortress wall silhouette spanning behind the northern arena
    const rampart = new THREE.Mesh(new THREE.BoxGeometry(44, 6.5, 3.2), stoneMat);
    rampart.position.set(0, 3.25, -36);
    this.group.add(rampart);
    for (let x = -20; x <= 20; x += 3.2) {
      const merlon = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.4, 3.3), stoneMat);
      merlon.position.set(x, 7.2, -36);
      this.group.add(merlon);
    }

    // Scattered broken war spears stuck into the sandy ground near outer edge
    for (let i = 0; i < 16; i++) {
      const a = i * 1.7 + 0.3;
      const r = 16.5 + (i % 4) * 1.8;
      const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 2.6, 5), woodMat);
      sp.position.set(Math.cos(a) * r, 0.95, Math.sin(a) * r);
      sp.rotation.set(0.32 * Math.cos(i), i, 0.28 * Math.sin(i));
      this.group.add(sp);
    }
  }

  private buildEmberParticles(): THREE.Points {
    const count = 300;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 2 + Math.random() * (ARENA_RADIUS + 8);
      const a = Math.random() * Math.PI * 2;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = 0.3 + Math.random() * 14;
      pos[i * 3 + 2] = Math.sin(a) * r;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));

    // Soft glowing circular spark texture (eliminates blocky square PointsMaterial artifacts!)
    const sc = document.createElement('canvas');
    sc.width = 32;
    sc.height = 32;
    const sctx = sc.getContext('2d')!;
    const g = sctx.createRadialGradient(16, 16, 1, 16, 16, 16);
    g.addColorStop(0, 'rgba(255,250,210,1)');
    g.addColorStop(0.45, 'rgba(255,168,68,0.85)');
    g.addColorStop(1, 'rgba(255,90,20,0)');
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, 32, 32);
    const sparkTex = new THREE.CanvasTexture(sc);

    return new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        map: sparkTex,
        color: 0xffc66d,
        size: 0.42,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
  }

  public update(elapsed: number) {
    this.groundUniforms.uTime.value = elapsed;
    this.skyUniforms.uTime.value = elapsed;
    this.flameUniforms.uTime.value = elapsed;
    this.embers.rotation.y = elapsed * 0.045;
    for (let i = 0; i < this.banners.length; i++) {
      this.banners[i].rotation.z = Math.sin(elapsed * 2.8 + i) * 0.09;
    }
  }
}

export class XiaoHanBossVisual {
  public readonly group = new THREE.Group();
  private bodyGroup = new THREE.Group();
  private weaponGroup = new THREE.Group();
  private cloakStrips: THREE.Mesh[] = [];
  private shieldDome: THREE.Mesh;
  private shieldRingA: THREE.Mesh;
  private shieldRingB: THREE.Mesh;
  private auraRing: THREE.Mesh;
  private bossLight: THREE.PointLight;

  constructor() {
    const ironMat = new THREE.MeshStandardMaterial({
      color: 0x26211f,
      roughness: 0.32,
      metalness: 0.86,
    });
    const bronzeMat = new THREE.MeshStandardMaterial({
      color: 0xc99642,
      emissive: 0x2b1905,
      emissiveIntensity: 0.25,
      roughness: 0.28,
      metalness: 0.88,
    });
    const crimsonMat = new THREE.MeshStandardMaterial({
      color: 0x991d1d,
      emissive: 0x360808,
      emissiveIntensity: 0.4,
      roughness: 0.52,
      side: THREE.DoubleSide,
    });

    // Armored war greaves & layered bronze knee guards
    for (const sx of [-0.38, 0.38]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 1.48, 12), ironMat);
      leg.position.set(sx, 0.74, 0);
      const knee = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), bronzeMat);
      knee.position.set(sx, 0.92, 0.16);
      this.bodyGroup.add(leg, knee);
    }

    // Layered warlord armored skirt / lamellar tassets + bronze belt buckle
    const tassets = new THREE.Mesh(
      new THREE.CylinderGeometry(0.66, 1.04, 1.25, 14, 1, true),
      crimsonMat
    );
    tassets.position.y = 1.48;
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.11, 8, 18), bronzeMat);
    belt.rotation.x = Math.PI / 2;
    belt.position.y = 1.92;
    this.bodyGroup.add(tassets, belt);

    // Broad iron lamellar cuirass + gilded chestplate & war beast medallion
    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.6, 1.5, 14), ironMat);
    chest.position.y = 2.6;
    const breastplate = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.95, 0.68), bronzeMat);
    breastplate.position.set(0, 2.7, 0.28);
    const chestBoss = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), bronzeMat);
    chestBoss.position.set(0, 2.75, 0.66);
    this.bodyGroup.add(chest, breastplate, chestBoss);

    // Sculpted winged bronze pauldrons + crimson shoulder tassels
    for (const side of [-1, 1]) {
      const pauldron = new THREE.Mesh(
        new THREE.SphereGeometry(0.54, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.65),
        bronzeMat
      );
      pauldron.position.set(side * 0.98, 3.22, 0);
      pauldron.rotation.z = side * -0.42;

      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.52, 6), bronzeMat);
      spike.position.set(side * 1.28, 3.55, 0);
      spike.rotation.z = side * -0.55;

      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 1.25, 10), ironMat);
      arm.position.set(side * 1.02, 2.38, 0.14);
      arm.rotation.z = side * 0.18;
      this.bodyGroup.add(pauldron, spike, arm);
    }

    // Multi-strip flowing crimson war cloak
    for (let i = -1; i <= 1; i++) {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 3.0, 2, 8), crimsonMat);
      strip.position.set(i * 0.56, 1.92, -0.64);
      strip.rotation.x = 0.2;
      this.cloakStrips.push(strip);
      this.bodyGroup.add(strip);
    }

    // Horned Khitan warlord helmet + tall gilded finial & billowing crimson plume
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 14), ironMat);
    head.position.y = 3.72;
    const faceGuard = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.36, 0.38, 12, 1, true), bronzeMat);
    faceGuard.position.y = 3.65;
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.85, 8), bronzeMat);
    crest.position.set(0, 4.35, 0);
    const plume = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.25, 8), crimsonMat);
    plume.position.set(0, 4.18, -0.48);
    plume.rotation.x = -0.88;
    this.bodyGroup.add(head, faceGuard, crest, plume);

    // Towering blazing crescent Mo-Dao war glaive (焰紋大陌刀)
    this.weaponGroup.position.set(1.06, 2.35, 0.48);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 4.8, 8), ironMat);
    shaft.rotation.x = Math.PI / 4;
    const guard = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.055, 6, 12), bronzeMat);
    guard.position.set(0, 0.95, 0.95);
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.065, 2.35),
      new THREE.MeshStandardMaterial({
        color: 0xffe4c4,
        emissive: 0xd94b18,
        emissiveIntensity: 0.78,
        metalness: 0.85,
        roughness: 0.18,
      })
    );
    blade.position.set(0, 1.82, 1.82);
    blade.rotation.x = -Math.PI / 4;
    this.weaponGroup.add(shaft, guard, blade);
    this.bodyGroup.add(this.weaponGroup);

    this.group.add(this.bodyGroup);

    // Crimson battle aura ring
    this.auraRing = new THREE.Mesh(
      new THREE.RingGeometry(2.15, 2.7, 56),
      new THREE.MeshBasicMaterial({
        color: 0xf25b38,
        transparent: true,
        opacity: 0.58,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.auraRing.rotation.x = -Math.PI / 2;
    this.auraRing.position.y = 0.07;
    this.group.add(this.auraRing);

    // Authentic 金錢鎖 Shield Dome + 2 counter-rotating golden ancient-rune rings!
    this.shieldDome = new THREE.Mesh(
      new THREE.IcosahedronGeometry(3.75, 2),
      new THREE.MeshStandardMaterial({
        color: 0xffba49,
        emissive: 0xd94318,
        emissiveIntensity: 0.62,
        transparent: true,
        opacity: 0.28,
        roughness: 0.2,
      })
    );
    this.shieldDome.position.y = 2.45;
    this.shieldDome.visible = false;
    this.group.add(this.shieldDome);

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffe48f,
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.shieldRingA = new THREE.Mesh(new THREE.TorusGeometry(4.0, 0.1, 8, 48), ringMat);
    this.shieldRingA.position.y = 2.45;
    this.shieldRingA.rotation.x = 1.1;
    this.shieldRingA.visible = false;

    this.shieldRingB = new THREE.Mesh(new THREE.TorusGeometry(3.85, 0.09, 8, 48), ringMat);
    this.shieldRingB.position.y = 2.45;
    this.shieldRingB.rotation.x = -0.9;
    this.shieldRingB.rotation.y = 0.7;
    this.shieldRingB.visible = false;

    this.group.add(this.shieldRingA, this.shieldRingB);

    this.bossLight = new THREE.PointLight(0xff843b, 3.6, 24);
    this.bossLight.position.set(0, 4.0, 0);
    this.group.add(this.bossLight);
  }

  public update(elapsed: number, shieldRatio: number, isCasting: boolean) {
    for (let i = 0; i < this.cloakStrips.length; i++) {
      this.cloakStrips[i].rotation.x = 0.22 + Math.sin(elapsed * 3.8 + i * 0.9) * 0.1;
    }
    this.weaponGroup.rotation.x = isCasting
      ? -0.48 + Math.sin(elapsed * 6.5) * 0.14
      : Math.sin(elapsed * 2.1) * 0.08;
    this.auraRing.rotation.z = elapsed * 0.55;

    const showShield = shieldRatio > 0;
    this.shieldDome.visible = showShield;
    this.shieldRingA.visible = showShield;
    this.shieldRingB.visible = showShield;
    if (showShield) {
      this.shieldDome.rotation.y = elapsed * 0.65;
      this.shieldRingA.rotation.z = elapsed * 1.4;
      this.shieldRingB.rotation.z = -elapsed * 1.2;
      (this.shieldDome.material as THREE.MeshStandardMaterial).opacity = 0.15 + shieldRatio * 0.3;
    }
  }
}

export interface BoulderVisual {
  id: number;
  x: number;
  z: number;
  vx: number;
  vz: number;
  alive: boolean;
  deflected: boolean;
  mesh: THREE.Group;
  laneMesh: THREE.Mesh;
  badgeSprite: THREE.Sprite;
  badgeCanvas: HTMLCanvasElement;
  badgeCtx: CanvasRenderingContext2D;
  badgeTex: THREE.CanvasTexture;
  lastDistText: string;
}

export interface ArrowLane {
  id: number;
  archerX: number;
  archerZ: number;
  blockedBy: string | null;
  mesh: THREE.Mesh;
  uniforms: {
    uTime: { value: number };
    uBlocked: { value: number };
    uCutoff: { value: number };
  };
  impactMesh: THREE.Mesh;
  archerMesh: THREE.Group;
}

export interface ShareCircle {
  targetId: string;
  x: number;
  z: number;
  radius: number;
  mesh: THREE.Group;
  fill: THREE.Mesh;
  chevronGroup: THREE.Group;
}

export class XiaoHanVfx {
  public readonly group = new THREE.Group();
  private firePoolsGroup = new THREE.Group();
  private telegraphGroup = new THREE.Group();
  private bouldersGroup = new THREE.Group();
  private arrowGroup = new THREE.Group();
  private chainGroup = new THREE.Group();

  private sharedTime = { value: 0 };
  private firePoolMeshes: Array<{ x: number; z: number; radius: number; flames: THREE.Mesh[] }> = [];
  private telegraphFill: THREE.Mesh | null = null;
  private sandstormRings: THREE.Mesh[] = [];
  private sandVortexCones: THREE.Mesh[] = [];
  private bathFireLeft: THREE.Group | null = null;
  private bathFireRight: THREE.Group | null = null;
  private frenzyProgressUniform = { value: 0 };
  private activeShareCircles: ShareCircle[] = [];
  private activeArrowLanes: ArrowLane[] = [];
  private chainLinks: THREE.Mesh[] = [];
  private chainWaistA: THREE.Mesh | null = null;
  private chainWaistB: THREE.Mesh | null = null;
  private arrowRainStreaks: Array<{ mesh: THREE.Mesh; age: number; maxAge: number }> = [];

  constructor() {
    this.group.add(
      this.firePoolsGroup,
      this.telegraphGroup,
      this.bouldersGroup,
      this.arrowGroup,
      this.chainGroup
    );
  }

  public clearTransient() {
    this.clearGroup(this.telegraphGroup);
    this.clearGroup(this.bouldersGroup);
    this.clearGroup(this.arrowGroup);
    this.clearGroup(this.chainGroup);
    this.telegraphFill = null;
    this.sandstormRings = [];
    this.sandVortexCones = [];
    this.bathFireLeft = null;
    this.bathFireRight = null;
    this.activeShareCircles = [];
    this.activeArrowLanes = [];
    this.chainLinks = [];
    this.chainWaistA = null;
    this.chainWaistB = null;
  }

  public clearAll() {
    this.clearTransient();
    this.clearGroup(this.firePoolsGroup);
    this.firePoolMeshes = [];
  }

  private clearGroup(g: THREE.Group) {
    while (g.children.length > 0) g.remove(g.children[0]);
  }

  public update(elapsed: number) {
    this.sharedTime.value = elapsed;

    // Flicker persistent arrow-rain fire pool flames
    for (let i = 0; i < this.firePoolMeshes.length; i++) {
      const fp = this.firePoolMeshes[i];
      for (let j = 0; j < fp.flames.length; j++) {
        const f = fp.flames[j];
        f.scale.set(1, 0.78 + Math.sin(elapsed * 11 + i * 2 + j * 1.7) * 0.28, 1);
      }
    }

    // Rotate inward chevron arrows on Share Circles
    for (const sc of this.activeShareCircles) {
      sc.chevronGroup.rotation.y = elapsed * 0.85;
    }

    // Animate swirling sandstorm vortex cones
    for (let i = 0; i < this.sandVortexCones.length; i++) {
      this.sandVortexCones[i].rotation.y = elapsed * (1.8 + i * 0.5) * (i % 2 === 0 ? 1 : -1);
    }

    // Update animated arrow stream lanes
    for (const lane of this.activeArrowLanes) {
      lane.uniforms.uTime.value = elapsed;
    }

    // Animate falling fiery arrow rain streaks
    for (let i = this.arrowRainStreaks.length - 1; i >= 0; i--) {
      const s = this.arrowRainStreaks[i];
      s.age += 0.016;
      const t = s.age / s.maxAge;
      if (t >= 1) {
        this.firePoolsGroup.remove(s.mesh);
        this.arrowRainStreaks.splice(i, 1);
      } else {
        s.mesh.position.y = Math.max(0.8, 13.5 * (1 - t));
        (s.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.92;
      }
    }
  }

  public spawnArrowRainVolley(x: number, z: number, radius = 4.2) {
    // Authentic blazing vertical flame arrow barrage raining onto the Arrow Rain circle (matches source 2!)
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.random() * 0.4;
      const r = Math.random() * (radius * 0.78);
      const streak = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.16, 4.4, 6),
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0xffd26b : 0xff6e24,
          transparent: true,
          opacity: 0.92,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      streak.position.set(x + Math.cos(a) * r, 11 + Math.random() * 4, z + Math.sin(a) * r);
      this.firePoolsGroup.add(streak);
      this.arrowRainStreaks.push({ mesh: streak, age: 0, maxAge: 0.42 + Math.random() * 0.18 });
    }
  }

  public addFirePool(x: number, z: number, radius = 4.2) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);

    // GLSL cracked glowing magma fire pool
    const pool = new THREE.Mesh(
      new THREE.CircleGeometry(radius, 40),
      new THREE.ShaderMaterial({
        uniforms: { uTime: this.sharedTime },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv * 2.0 - 1.0;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uTime;
          varying vec2 vUv;
          float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float noise(vec2 p) {
            vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
            return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
                       mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
          }
          void main() {
            float r = length(vUv);
            if (r > 1.0) discard;
            float n = noise(vUv * 4.5 + vec2(uTime * 0.5, -uTime * 0.4)) * 0.65
                    + noise(vUv * 10.0 - uTime * 0.9) * 0.35;
            float edge = smoothstep(1.0, 0.72, r);
            float rim = smoothstep(0.82, 0.96, r) * smoothstep(1.0, 0.95, r);
            vec3 col = mix(vec3(0.85, 0.2, 0.04), vec3(1.0, 0.76, 0.26), n);
            col += vec3(1.0, 0.82, 0.36) * rim;
            gl_FragColor = vec4(col, (edge * (0.45 + n * 0.35) + rim * 0.8));
          }
        `,
      })
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.y = 0.08;
    g.add(pool);

    // 7 flickering 3D rising flame tongues inside the burning pool
    const flames: THREE.Mesh[] = [];
    const fMat = new THREE.MeshBasicMaterial({
      color: 0xff8b2e,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    for (let i = 0; i < 7; i++) {
      const ang = (i / 7) * Math.PI * 2;
      const rr = i === 0 ? 0.3 : radius * 0.52;
      const fh = 1.2 + (i % 3) * 0.55;
      const fm = new THREE.Mesh(new THREE.ConeGeometry(0.45, fh, 6), fMat);
      fm.position.set(Math.cos(ang) * rr, fh * 0.45 + 0.08, Math.sin(ang) * rr);
      flames.push(fm);
      g.add(fm);
    }

    this.firePoolsGroup.add(g);
    this.firePoolMeshes.push({ x, z, radius, flames });
  }

  public isPointInFirePool(x: number, z: number): boolean {
    return this.firePoolMeshes.some((p) => Math.hypot(x - p.x, z - p.z) < p.radius - 0.3);
  }

  public showCentralGoldCircle(x: number, z: number, radius: number, withSandPull = false) {
    this.clearGroup(this.telegraphGroup);
    this.sandstormRings = [];
    this.sandVortexCones = [];

    const outer = new THREE.Mesh(
      new THREE.RingGeometry(radius - 0.42, radius, 72),
      new THREE.MeshBasicMaterial({
        color: 0xffd15c,
        transparent: true,
        opacity: 0.96,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    outer.rotation.x = -Math.PI / 2;
    outer.position.set(x, 0.12, z);

    const innerRim = new THREE.Mesh(
      new THREE.RingGeometry(radius - 1.15, radius - 0.98, 72),
      new THREE.MeshBasicMaterial({
        color: 0xffb338,
        transparent: true,
        opacity: 0.52,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    innerRim.rotation.x = -Math.PI / 2;
    innerRim.position.set(x, 0.11, z);

    const fill = new THREE.Mesh(
      new THREE.CircleGeometry(radius, 72),
      new THREE.MeshBasicMaterial({
        color: 0xf2a529,
        transparent: true,
        opacity: 0.32,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    fill.rotation.x = -Math.PI / 2;
    fill.position.set(x, 0.1, z);
    fill.scale.setScalar(0.06);
    this.telegraphFill = fill;
    this.telegraphGroup.add(outer, innerRim, fill);

    if (withSandPull) {
      // Swirling inward dust pull rings + towering translucent sandstorm vortex funnels!
      for (let i = 0; i < 4; i++) {
        const sr = new THREE.Mesh(
          new THREE.RingGeometry(radius * 0.88, radius * 0.94, 56),
          new THREE.MeshBasicMaterial({
            color: 0xffe4a3,
            transparent: true,
            opacity: 0.52,
            blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        );
        sr.rotation.x = -Math.PI / 2;
        sr.position.set(x, 0.16 + i * 0.04, z);
        this.sandstormRings.push(sr);
        this.telegraphGroup.add(sr);
      }

      for (let i = 0; i < 2; i++) {
        const cone = new THREE.Mesh(
          new THREE.CylinderGeometry(radius * (0.48 + i * 0.25), 2.4 + i * 1.4, 8.5, 24, 1, true),
          new THREE.MeshBasicMaterial({
            color: 0xe6b268,
            transparent: true,
            opacity: 0.14 - i * 0.03,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        cone.position.set(x, 4.3, z);
        this.sandVortexCones.push(cone);
        this.telegraphGroup.add(cone);
      }
    }
  }

  public updateCentralGoldCircle(progress: number, elapsed: number) {
    if (this.telegraphFill) {
      this.telegraphFill.scale.setScalar(Math.max(0.06, Math.min(1, progress)));
    }
    for (let i = 0; i < this.sandstormRings.length; i++) {
      const t = 1 - ((elapsed * 0.95 + i * 0.25) % 1);
      this.sandstormRings[i].scale.setScalar(0.16 + t * 1.25);
      (this.sandstormRings[i].material as THREE.MeshBasicMaterial).opacity = Math.sin(t * Math.PI) * 0.6;
    }
  }

  private buildFireWallWing(side: -1 | 1, minZ: number): THREE.Group {
    const wing = new THREE.Group();
    const carpet = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 48),
      new THREE.ShaderMaterial({
        uniforms: { uTime: this.sharedTime, uMinZ: { value: minZ } },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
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
          uniform float uMinZ;
          varying vec2 vWorldPos;
          float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float noise(vec2 p) {
            vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
            return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
                       mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
          }
          void main() {
            float d = length(vWorldPos);
            if (d > ${(ARENA_RADIUS - 0.1).toFixed(1)} || vWorldPos.y < uMinZ) discard;
            float n = noise(vWorldPos * 0.45 + vec2(uTime * 0.6, -uTime * 0.4)) * 0.65
                    + noise(vWorldPos * 1.1 - uTime * 0.9) * 0.35;
            vec3 col = mix(vec3(0.88, 0.2, 0.04), vec3(1.0, 0.72, 0.22), n);
            float edgeFade = smoothstep(${(ARENA_RADIUS - 0.1).toFixed(1)}, ${(ARENA_RADIUS - 2.2).toFixed(1)}, d);
            float seamFade = smoothstep(uMinZ, uMinZ + 0.85, vWorldPos.y);
            gl_FragColor = vec4(col, (0.48 + n * 0.32) * edgeFade * seamFade);
          }
        `,
      })
    );
    carpet.rotation.x = -Math.PI / 2;
    carpet.position.set(0, 0.13, 0);
    wing.add(carpet);

    // Towering animated GLSL flame curtain along the advancing inner edge (clipped to arena & z >= minZ)!
    const curtain = new THREE.Mesh(
      new THREE.PlaneGeometry(46, 4.2),
      new THREE.ShaderMaterial({
        uniforms: { uTime: this.sharedTime, uMinZ: { value: minZ } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        vertexShader: `
          varying vec2 vUv;
          varying vec2 vWorldPos;
          void main() {
            vUv = uv;
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform float uMinZ;
          varying vec2 vUv;
          varying vec2 vWorldPos;
          float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float noise(vec2 p) {
            vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
            return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
                       mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
          }
          void main() {
            if (length(vWorldPos) > ${(ARENA_RADIUS - 0.1).toFixed(1)} || vWorldPos.y < uMinZ) discard;
            float n = noise(vec2(vUv.x * 22.0, vUv.y * 4.0 - uTime * 4.5));
            float m = smoothstep(0.18 + vUv.y * 0.72, 0.58 + vUv.y * 0.3, n) * (1.0 - vUv.y);
            float seamFade = smoothstep(uMinZ, uMinZ + 0.9, vWorldPos.y);
            vec3 col = mix(vec3(1.0, 0.28, 0.05), vec3(1.0, 0.88, 0.42), 1.0 - vUv.y);
            gl_FragColor = vec4(col, clamp(m * 1.45 + smoothstep(0.32, 0.0, vUv.y) * 0.65, 0.0, 1.0) * 0.88 * seamFade);
          }
        `,
      })
    );
    curtain.rotation.y = Math.PI / 2;
    curtain.position.set(side * -12, 2.1, 0);
    wing.add(curtain);
    return wing;
  }

  /**
   * Authentic Boss 2 Mechanic 3 — 狂煞滅斬:
   * Massive circular golden kill-zone centered near Xiao Han (covering north & boss back),
   * leaving ONLY a clean unlit crescent far in front of Boss (South spawn), while side flames creep inward!
   */
  public showFrenzySlashArena(bossX: number, bossZ: number, slashRadius: number) {
    this.clearGroup(this.telegraphGroup);
    this.frenzyProgressUniform.value = 0;

    const floorOverlay = new THREE.Mesh(
      new THREE.PlaneGeometry(ARENA_RADIUS * 2.1, ARENA_RADIUS * 2.1),
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: this.sharedTime,
          uCenter: { value: new THREE.Vector2(bossX, bossZ) },
          uRadius: { value: slashRadius },
          uProgress: this.frenzyProgressUniform,
        },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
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
          uniform vec2 uCenter;
          uniform float uRadius;
          uniform float uProgress;
          varying vec2 vWorldPos;
          void main() {
            float dArena = length(vWorldPos);
            if (dArena > ${(ARENA_RADIUS - 0.15).toFixed(2)}) discard;

            float dSlash = length(vWorldPos - uCenter);
            if (dSlash <= uRadius) {
              // Massive golden kill circle + expanding inner fill + sharp luminous golden boundary (matches real game!)
              float fillR = max(0.8, uRadius * uProgress);
              float inFill = 1.0 - smoothstep(fillR - 0.45, fillR + 0.1, dSlash);
              float outerCore = smoothstep(uRadius - 0.38, uRadius - 0.04, dSlash);
              float outerHalo = smoothstep(uRadius - 1.15, uRadius - 0.15, dSlash) * 0.48;
              float fillRim = smoothstep(fillR - 0.45, fillR, dSlash) * inFill;
              vec3 baseCol = mix(vec3(0.96, 0.64, 0.14), vec3(1.0, 0.48, 0.12), inFill * 0.55);
              vec3 col = mix(baseCol, vec3(1.0, 0.96, 0.68), clamp(outerCore + fillRim * 0.8, 0.0, 1.0));
              float alpha = 0.22 + inFill * 0.22 + outerCore * 0.78 + outerHalo + fillRim * 0.32;
              gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.96));
            } else {
              // Clean ground outside the golden circle (South safe crescent, matching real game — no green paint!)
              discard;
            }
          }
        `,
      })
    );
    floorOverlay.rotation.x = -Math.PI / 2;
    floorOverlay.position.y = 0.16;
    this.telegraphGroup.add(floorOverlay);

    this.bathFireLeft = this.buildFireWallWing(-1, bossZ);
    this.bathFireLeft.position.x = -25.5;
    this.bathFireRight = this.buildFireWallWing(1, bossZ);
    this.bathFireRight.position.x = 25.5;
    this.telegraphGroup.add(this.bathFireLeft, this.bathFireRight);
  }

  public updateFrenzySlashProgress(progress: number): number {
    this.frenzyProgressUniform.value = Math.max(0.04, Math.min(1, progress));
    // Flames creep inward from sides toward center spawn lane (13.5 -> 3.6)
    const safeHalfGap = Math.max(3.6, 13.5 - progress * 9.9);
    if (this.bathFireLeft) this.bathFireLeft.position.x = -(safeHalfGap + 12);
    if (this.bathFireRight) this.bathFireRight.position.x = safeHalfGap + 12;
    return safeHalfGap;
  }

  /**
   * Authentic Boss 2 Mechanic 4 — 浴火行 (immediately follows 狂煞滅斬):
   * Matches real-game footage (source 1 01:37, source 2 09:43, source 3 08:36):
   * - Flames & golden danger wash stay strictly in FRONT of Xiao Han (z >= bossZ)
   * - Crisp luminous golden boundary line cuts across the arena at z == bossZ
   * - Area BEHIND Xiao Han (z < bossZ) stays completely clean & fire-free!
   */
  public showBathFireArena(bossZ: number) {
    this.clearGroup(this.telegraphGroup);

    const floorOverlay = new THREE.Mesh(
      new THREE.PlaneGeometry(ARENA_RADIUS * 2.1, ARENA_RADIUS * 2.1),
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: this.sharedTime,
          uBossZ: { value: bossZ },
        },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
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
          uniform float uBossZ;
          varying vec2 vWorldPos;
          void main() {
            float dArena = length(vWorldPos);
            if (dArena > ${(ARENA_RADIUS - 0.15).toFixed(2)}) discard;

            float distToSeam = vWorldPos.y - uBossZ;
            // Razor-sharp luminous golden line at z == bossZ (always drawn above fire carpet!)
            float lineCore = 1.0 - smoothstep(0.0, 0.28, abs(distToSeam));
            float lineGlow = 1.0 - smoothstep(0.0, 1.15, abs(distToSeam));

            if (distToSeam < -0.28) {
              // BEHIND Xiao Han (North): clean fire-free ground, only subtle outer golden glow near the seam
              if (lineGlow <= 0.01) discard;
              gl_FragColor = vec4(vec3(1.0, 0.84, 0.36), lineGlow * 0.32);
            } else {
              // IN FRONT of Xiao Han (South): bright golden-amber danger wash + blazing seam line
              float pulse = 0.24 + 0.05 * sin(uTime * 5.0);
              vec3 washCol = mix(vec3(0.96, 0.56, 0.12), vec3(1.0, 0.96, 0.72), clamp(lineCore * 1.15 + lineGlow * 0.35, 0.0, 1.0));
              float alpha = clamp(pulse + lineCore * 0.88 + lineGlow * 0.38, 0.0, 0.98);
              gl_FragColor = vec4(washCol, alpha);
            }
          }
        `,
      })
    );
    floorOverlay.rotation.x = -Math.PI / 2;
    floorOverlay.position.y = 0.17;
    this.telegraphGroup.add(floorOverlay);

    // Clip side fire carpets & flame curtains strictly to z >= bossZ so Boss's back stays 100% fire-free!
    this.bathFireLeft = this.buildFireWallWing(-1, bossZ);
    this.bathFireLeft.position.x = -(3.6 + 12);
    this.bathFireRight = this.buildFireWallWing(1, bossZ);
    this.bathFireRight.position.x = 3.6 + 12;
    this.telegraphGroup.add(this.bathFireLeft, this.bathFireRight);
  }

  public updateBathFireProgress(progress: number): number {
    // Flames rapidly swallow the remaining South center gap (3.6 -> 0)
    const safeHalfGap = Math.max(0, 3.6 - progress * 7.2);
    if (this.bathFireLeft) this.bathFireLeft.position.x = -(safeHalfGap + 12);
    if (this.bathFireRight) this.bathFireRight.position.x = safeHalfGap + 12;
    return safeHalfGap;
  }

  public createBoulder(id: number, x: number, z: number, targetX: number, targetZ: number): BoulderVisual {
    const g = new THREE.Group();
    g.position.set(x, 1.65, z);

    // Procedural craggy volcanic boulder geometry (displaced icosahedron) + GLSL glowing magma fissures!
    const rockGeo = new THREE.IcosahedronGeometry(1.65, 2);
    const posAttr = rockGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const vy = posAttr.getY(i);
      const vz = posAttr.getZ(i);
      const crag = 0.86 + 0.24 * Math.sin(vx * 3.1 + id) * Math.cos(vy * 3.5 - vz * 2.7);
      posAttr.setXYZ(i, vx * crag, vy * crag, vz * crag);
    }
    rockGeo.computeVertexNormals();

    const rock = new THREE.Mesh(
      rockGeo,
      new THREE.ShaderMaterial({
        uniforms: { uTime: this.sharedTime },
        vertexShader: `
          varying vec3 vNormal;
          varying vec3 vLocalPos;
          void main() {
            vNormal = normalize(normalMatrix * normal);
            vLocalPos = position;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uTime;
          varying vec3 vNormal;
          varying vec3 vLocalPos;
          void main() {
            // Glowing magma veins recessed in the crags of charred volcanic basalt!
            float r = length(vLocalPos);
            float crack = smoothstep(1.56, 1.38, r);
            float vein = smoothstep(0.62, 0.92, abs(sin(vLocalPos.x * 4.2 + vLocalPos.y * 3.8) * cos(vLocalPos.z * 4.4)));
            float magma = clamp(crack * 0.95 + vein * 0.45, 0.0, 1.0);
            float shade = 0.45 + 0.55 * max(0.0, dot(vNormal, normalize(vec3(0.4, 0.9, 0.3))));
            vec3 basalt = vec3(0.18, 0.11, 0.09) * shade;
            vec3 lava = mix(vec3(0.95, 0.32, 0.06), vec3(1.0, 0.86, 0.38), 0.5 + 0.5 * sin(uTime * 6.0 + r * 4.0));
            vec3 col = mix(basalt, lava, magma);
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      })
    );

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.8, 2.25, 32),
      new THREE.MeshBasicMaterial({
        color: 0xffd15c,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -1.52;
    g.add(rock, ring);
    this.bouldersGroup.add(g);

    // Authentic floating white cracked-boulder icon + live distance readout (matches s1_444_boulder_ride.png!)
    const badgeCanvas = document.createElement('canvas');
    badgeCanvas.width = 160;
    badgeCanvas.height = 176;
    const badgeCtx = badgeCanvas.getContext('2d')!;
    const badgeTex = new THREE.CanvasTexture(badgeCanvas);
    badgeTex.colorSpace = THREE.SRGBColorSpace;
    const badgeSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: badgeTex,
        transparent: true,
        depthTest: false,
        depthWrite: false,
      })
    );
    badgeSprite.position.set(x, 4.1, z);
    badgeSprite.scale.set(2.3, 2.5, 1);
    this.bouldersGroup.add(badgeSprite);

    // Crisp glowing twin-bordered crimson-orange rolling corridor (matches s1_444_boulder_ride.png!)
    const dx = targetX - x;
    const dz = targetZ - z;
    const len = Math.max(0.1, Math.hypot(dx, dz));
    const laneGeo = new THREE.PlaneGeometry(3.2, len);
    laneGeo.rotateX(-Math.PI / 2);
    const laneMesh = new THREE.Mesh(
      laneGeo,
      new THREE.ShaderMaterial({
        uniforms: { uTime: this.sharedTime },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uTime;
          varying vec2 vUv;
          void main() {
            float edgeDist = abs(vUv.x * 2.0 - 1.0);
            float rail = smoothstep(0.76, 0.94, edgeDist) * smoothstep(1.0, 0.96, edgeDist);
            float fill = (1.0 - smoothstep(0.86, 1.0, edgeDist)) * 0.28;
            float chev = smoothstep(0.72, 0.95, fract((vUv.y * 6.0 - uTime * 2.2) - abs(vUv.x - 0.5) * 1.1));
            vec3 col = mix(vec3(0.98, 0.34, 0.12), vec3(1.0, 0.84, 0.38), rail * 0.8 + chev * 0.45);
            float alpha = clamp(rail * 0.92 + fill + chev * 0.22, 0.0, 0.94);
            gl_FragColor = vec4(col, alpha);
          }
        `,
      })
    );
    laneMesh.position.set((x + targetX) * 0.5, 0.11, (z + targetZ) * 0.5);
    laneMesh.rotation.y = Math.atan2(dx, dz);
    this.bouldersGroup.add(laneMesh);

    const speed = 1.35;
    return {
      id,
      x,
      z,
      vx: (dx / len) * speed,
      vz: (dz / len) * speed,
      alive: true,
      deflected: false,
      mesh: g,
      laneMesh,
      badgeSprite,
      badgeCanvas,
      badgeCtx,
      badgeTex,
      lastDistText: '',
    };
  }

  public updateBoulderBadge(b: BoulderVisual, playerX: number, playerZ: number, unit: string) {
    b.badgeSprite.visible = b.alive;
    if (!b.alive) return;
    b.badgeSprite.position.set(b.x, 4.1, b.z);
    const meters = Math.max(1, Math.round(Math.hypot(b.x - playerX, b.z - playerZ)));
    const distText = `${meters}${unit}`;
    if (distText === b.lastDistText) return;
    b.lastDistText = distText;

    const ctx = b.badgeCtx;
    ctx.clearRect(0, 0, 160, 176);

    // Cracked glowing white rock icon matching real-game boulder icon (s1_444_boulder_ride.png!)
    const cx = 80;
    const cy = 62;
    ctx.save();
    ctx.shadowColor = 'rgba(255, 200, 110, 0.85)';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#f8f5ee';
    ctx.strokeStyle = '#2d1c14';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - 32, cy - 10);
    ctx.lineTo(cx - 18, cy - 32);
    ctx.lineTo(cx + 12, cy - 34);
    ctx.lineTo(cx + 34, cy - 12);
    ctx.lineTo(cx + 28, cy + 20);
    ctx.lineTo(cx + 4, cy + 32);
    ctx.lineTo(cx - 26, cy + 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner crack lines on rock icon
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#4a3528';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 14, cy - 22);
    ctx.lineTo(cx + 2, cy - 4);
    ctx.lineTo(cx + 22, cy - 10);
    ctx.moveTo(cx + 2, cy - 4);
    ctx.lineTo(cx - 8, cy + 18);
    ctx.stroke();

    // Crisp distance readout below icon
    ctx.font = 'bold 30px "Noto Sans Mono CJK TC", "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(12, 8, 6, 0.92)';
    ctx.fillStyle = '#fff5dc';
    ctx.strokeText(distText, cx, 132);
    ctx.fillText(distText, cx, 132);
    ctx.restore();
    b.badgeTex.needsUpdate = true;
  }

  public createShareCircle(targetId: string, x: number, z: number, radius = 5.2, isShare = true): ShareCircle {
    const g = new THREE.Group();
    g.position.set(x, 0.11, z);

    const outer = new THREE.Mesh(
      new THREE.RingGeometry(radius - 0.34, radius, 56),
      new THREE.MeshBasicMaterial({
        color: isShare ? 0xffda66 : 0xff7c2e,
        transparent: true,
        opacity: 0.96,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    outer.rotation.x = -Math.PI / 2;

    const fill = new THREE.Mesh(
      new THREE.CircleGeometry(radius, 56),
      new THREE.MeshBasicMaterial({
        color: isShare ? 0xffb338 : 0xff5a1f,
        transparent: true,
        opacity: isShare ? 0.34 : 0.38,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    fill.rotation.x = -Math.PI / 2;
    fill.scale.setScalar(0.1);
    g.add(outer, fill);

    // Authentic 4 rotating inward-pointing golden chevron arrows + vertical beacon beam (for 分攤!)
    const chevronGroup = new THREE.Group();
    if (isShare) {
      const chevMat = new THREE.MeshBasicMaterial({
        color: 0xfff0a8,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const chevShape = new THREE.Shape();
      chevShape.moveTo(0, 0.85);
      chevShape.lineTo(0.75, -0.45);
      chevShape.lineTo(0, -0.05);
      chevShape.lineTo(-0.75, -0.45);
      chevShape.closePath();
      const chevGeo = new THREE.ShapeGeometry(chevShape);
      chevGeo.rotateX(-Math.PI / 2);

      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2;
        const arrow = new THREE.Mesh(chevGeo, chevMat);
        arrow.position.set(Math.cos(ang) * (radius - 0.85), 0.12, Math.sin(ang) * (radius - 0.85));
        // Local chevron tip points along -Z after rotateX(-PI/2); atan2(+cos, +sin) aims -Z dead-center INWARD!
        arrow.rotation.y = Math.atan2(Math.cos(ang), Math.sin(ang));
        chevronGroup.add(arrow);
      }

      // Vertical golden beacon beam so players instantly locate both share groups across the battlefield!
      const beacon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.55, 7.5, 12, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0xffd15c,
          transparent: true,
          opacity: 0.32,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      beacon.position.y = 3.75;
      g.add(beacon);
    }
    g.add(chevronGroup);

    this.telegraphGroup.add(g);
    const sc: ShareCircle = { targetId, x, z, radius, mesh: g, fill, chevronGroup };
    this.activeShareCircles.push(sc);
    return sc;
  }

  public showChainLine() {
    this.clearGroup(this.chainGroup);
    this.chainLinks = [];

    // 18 articulated 3D glowing crimson-orange chain links (matches real-game 鎖魂赤金鎖鏈 s1_470_chain.png!)
    const linkGeo = new THREE.TorusGeometry(0.36, 0.11, 7, 14);
    const linkMatA = new THREE.MeshStandardMaterial({
      color: 0xffa638,
      emissive: 0xff2814,
      emissiveIntensity: 1.25,
      metalness: 0.55,
      roughness: 0.2,
    });
    const linkMatB = new THREE.MeshStandardMaterial({
      color: 0xff4526,
      emissive: 0xff7b1f,
      emissiveIntensity: 1.15,
      metalness: 0.5,
      roughness: 0.25,
    });

    for (let i = 0; i < 18; i++) {
      const m = new THREE.Mesh(linkGeo, i % 2 === 0 ? linkMatA : linkMatB);
      m.scale.set(1.35, 0.85, 1);
      this.chainLinks.push(m);
      this.chainGroup.add(m);
    }

    const waistMat = new THREE.MeshBasicMaterial({
      color: 0xff523b,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.chainWaistA = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.08, 8, 24), waistMat);
    this.chainWaistA.rotation.x = Math.PI / 2;
    this.chainWaistB = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.08, 8, 24), waistMat);
    this.chainWaistB.rotation.x = Math.PI / 2;
    this.chainGroup.add(this.chainWaistA, this.chainWaistB);
  }

  public updateChainLine(ax: number, az: number, bx: number, bz: number, broken: boolean) {
    this.chainGroup.visible = !broken;
    if (broken || this.chainLinks.length === 0) return;

    const dx = bx - ax;
    const dz = bz - az;
    const yaw = Math.atan2(dx, dz);
    const count = this.chainLinks.length;

    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      // Gentle catenary sag that tightens as players pull apart!
      const dist = Math.hypot(dx, dz);
      const sag = Math.max(0, 1 - dist / 19) * 0.55 * Math.sin(t * Math.PI);
      const link = this.chainLinks[i];
      link.position.set(ax + dx * t, 1.25 - sag, az + dz * t);
      link.rotation.set(i % 2 === 0 ? 0 : Math.PI / 2, yaw + Math.PI / 2, 0);
    }
    if (this.chainWaistA) this.chainWaistA.position.set(ax, 1.15, az);
    if (this.chainWaistB) this.chainWaistB.position.set(bx, 1.15, bz);
  }

  public createArrowLanes(bossX: number, bossZ: number): ArrowLane[] {
    this.clearGroup(this.arrowGroup);
    this.activeArrowLanes = [];
    const dirs = [
      { x: 0, z: -21 },
      { x: 0, z: 21 },
      { x: -21, z: 0 },
      { x: 21, z: 0 },
    ];
    const armorMat = new THREE.MeshStandardMaterial({ color: 0x3b261e, roughness: 0.65, metalness: 0.4 });
    const bowMat = new THREE.MeshStandardMaterial({ color: 0xb88642, roughness: 0.5 });
    const lanes: ArrowLane[] = [];

    dirs.forEach((d, id) => {
      // Sculpted Khitan heavy archer squad (3 archers + bows + glowing crimson ground marker)
      const archer = new THREE.Group();
      archer.position.set(d.x, 0, d.z);
      archer.rotation.y = Math.atan2(bossX - d.x, bossZ - d.z);

      for (const ox of [-1.1, 0, 1.1]) {
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 1.65, 8), armorMat);
        body.position.set(ox, 0.85, 0);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 10, 10), armorMat);
        head.position.set(ox, 1.88, 0);
        const bow = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.045, 6, 12, Math.PI), bowMat);
        bow.position.set(ox, 1.35, 0.48);
        bow.rotation.y = Math.PI / 2;
        archer.add(body, head, bow);
      }

      const reticle = new THREE.Mesh(
        new THREE.RingGeometry(1.5, 1.85, 24),
        new THREE.MeshBasicMaterial({
          color: 0xff453b,
          transparent: true,
          opacity: 0.8,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      reticle.rotation.x = -Math.PI / 2;
      reticle.position.y = 0.08;
      archer.add(reticle);
      this.arrowGroup.add(archer);

      const dx = bossX - d.x;
      const dz = bossZ - d.z;
      const len = Math.hypot(dx, dz);

      // Animated GLSL streaming crimson-gold arrow lane that PHYSICALLY TRUNCATES at blocker's shield!
      const uniforms = {
        uTime: { value: 0 },
        uBlocked: { value: 0 },
        uCutoff: { value: 1.0 },
      };
      const geom = new THREE.PlaneGeometry(2.8, len);
      geom.rotateX(-Math.PI / 2);
      const mat = new THREE.ShaderMaterial({
        uniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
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
          uniform float uCutoff;
          varying vec2 vUv;
          void main() {
            // vUv.y = 0 at archer, 1 at Boss; truncate beyond uCutoff when blocked by 【御】!
            if (uBlocked > 0.5 && vUv.y > uCutoff) {
              // Subtle faint safe shadow beyond shield
              float fade = smoothstep(uCutoff + 0.06, uCutoff, vUv.y);
              gl_FragColor = vec4(0.32, 0.94, 0.72, fade * 0.22);
              return;
            }
            float edge = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
            float border = smoothstep(0.14, 0.02, vUv.x) + smoothstep(0.86, 0.98, vUv.x);

            // Animated chevron arrow streaks rushing from archer (0) toward Boss (1)
            float chevDist = fract((vUv.y * 8.0 - uTime * 3.8) - abs(vUv.x - 0.5) * 1.4);
            float chev = smoothstep(0.68, 0.92, chevDist) * smoothstep(1.0, 0.92, chevDist);

            vec3 baseCol = mix(vec3(1.0, 0.22, 0.18), vec3(0.32, 0.95, 0.68), uBlocked * 0.75);
            vec3 streakCol = mix(vec3(1.0, 0.86, 0.45), vec3(0.85, 1.0, 0.94), uBlocked);
            vec3 col = mix(baseCol, streakCol, chev * 0.85 + border * 0.45);
            float alpha = edge * (0.34 + chev * 0.55) + border * 0.65;
            gl_FragColor = vec4(col, alpha);
          }
        `,
      });
      const mesh = new THREE.Mesh(geom, mat);
      mesh.position.set(d.x + dx * 0.5, 0.14, d.z + dz * 0.5);
      mesh.rotation.y = Math.atan2(dx, dz);
      this.arrowGroup.add(mesh);

      // Shield impact spark burst ring shown right where arrows slam into the 【御】 shield!
      const impactMesh = new THREE.Mesh(
        new THREE.RingGeometry(0.6, 1.45, 24),
        new THREE.MeshBasicMaterial({
          color: 0xffe48f,
          transparent: true,
          opacity: 0.92,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      impactMesh.visible = false;
      impactMesh.rotation.y = Math.atan2(dx, dz);
      this.arrowGroup.add(impactMesh);

      const lane: ArrowLane = {
        id,
        archerX: d.x,
        archerZ: d.z,
        blockedBy: null,
        mesh,
        uniforms,
        impactMesh,
        archerMesh: archer,
      };
      lanes.push(lane);
      this.activeArrowLanes.push(lane);
    });

    return lanes;
  }
}
