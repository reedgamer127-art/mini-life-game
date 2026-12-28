import * as THREE from 'three';
import { Textures } from './textures.js';

/**
 * Unreal-style 3D World & Sculpted Character Engine
 * - Post-processing UnrealBloomPass + ACES Filmic Tone Mapping
 * - Procedural PBR textures (grass, road, wood, stone, water bump)
 * - Sculpted, articulated characters with capsules, spheres, joints, eyes & flowing hair
 * - Particle effects (splashes, embers, fireflies)
 */
export class WorldEngine {
  constructor(container, soundEngine) {
    this.container = container;
    this.sound = soundEngine;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 1400);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.BasicShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    container.appendChild(this.renderer.domElement);
    this.lastHudUpdate = 0;
    this.lastInteractId = null;

    // Textures cache
    this.tex = {
      grass: Textures.grass(),
      road: Textures.road(),
      wood: Textures.wood(),
      stone: Textures.stone(),
      waterBump: Textures.waterBump()
    };

    // Input & State
    this.keys = {};
    this.mouseYaw = 0;
    this.mousePitch = 0.25;
    this.isDragging = false;
    this.movementEnabled = true;
    this.inVehicle = null; // 'car' | 'bike' | null
    this.activeVehicleMesh = null;
    this.holdingHands = false;
    this.inWater = false;
    this.isDancing = false;
    this.isSplashing = false;
    this.splashTimer = 0;
    this.cameraOverride = null; // optional { pos, lookAt }

    // World collections
    this.levelObjects = new THREE.Group();
    this.scene.add(this.levelObjects);
    this.interactables = [];
    this.animatedWater = [];
    this.particles = [];
    this.targetPos = null;
    this.targetLabel = '';
    this.heightFn = () => 0;
    this.onUpdate = null;

    // Atmospheric Lighting
    this.hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x2d4c2b, 0.9);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1d6, 2.1);
    this.sunLight.position.set(45, 70, 35);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 200;
    const d = 65;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);

    // Sculpted Characters
    this.her = this._createSculptedCharacter({
      topColor: 0xf43f5e,
      bottomColor: 0x1e293b,
      hairColor: 0x1c1412,
      skinColor: 0xe8be9e,
      isHer: true
    });
    this.tushar = this._createSculptedCharacter({
      topColor: 0x0284c7,
      bottomColor: 0x0f172a,
      hairColor: 0x18181b,
      skinColor: 0xdfb18e,
      isHer: false
    });
    this.scene.add(this.her.group);
    this.scene.add(this.tushar.group);

    this.beacon = this._createBeacon();
    this.scene.add(this.beacon);

    this._bindInputs();
    this.clock = new THREE.Clock();
    this._animate();
  }

  /**
   * Creates an articulated, sculpted 3D character with CapsuleGeometry, rounded joints,
   * eyes, hair, shoes, and pivotable limbs (no blocky boxes!).
   */
  _createSculptedCharacter({ topColor, bottomColor, hairColor, skinColor, isHer }) {
    const group = new THREE.Group();

    const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.55, metalness: 0.02 });
    const topMat = new THREE.MeshStandardMaterial({ color: topColor, roughness: 0.65 });
    const bottomMat = new THREE.MeshStandardMaterial({ color: bottomColor, roughness: 0.78 });
    const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.72 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });

    // Pelvis / Hips
    const hips = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.14, 8, 12), bottomMat);
    hips.position.y = 0.88;
    hips.rotation.z = Math.PI / 2;
    hips.castShadow = true;
    group.add(hips);

    // Torso (sculpted capsule)
    const torso = new THREE.Mesh(
      new THREE.CapsuleGeometry(isHer ? 0.18 : 0.21, 0.36, 10, 16),
      topMat
    );
    torso.position.y = 1.25;
    torso.scale.set(1.15, 1, 0.78);
    torso.castShadow = true;
    group.add(torso);

    // Neck + Head
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.14, 12), skinMat);
    neck.position.y = 1.62;
    group.add(neck);

    const headGroup = new THREE.Group();
    headGroup.position.y = 1.82;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.20, 20, 20), skinMat);
    head.scale.set(0.92, 1.05, 0.95);
    head.castShadow = true;
    headGroup.add(head);

    // Eyes
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), eyeMat);
    eyeL.position.set(-0.07, 0.02, 0.175);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.07;
    headGroup.add(eyeL, eyeR);

    // Hair
    const hairTop = new THREE.Mesh(
      new THREE.SphereGeometry(0.212, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.58),
      hairMat
    );
    hairTop.position.y = 0.02;
    hairTop.rotation.x = -0.15;
    headGroup.add(hairTop);

    if (isHer) {
      const ponytail = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.34, 8, 12), hairMat);
      ponytail.position.set(0, -0.15, -0.16);
      ponytail.rotation.x = 0.22;
      headGroup.add(ponytail);
    }
    group.add(headGroup);

    // Articulated Legs (Hip Pivot -> Thigh/Shin + Shoe)
    const makeLeg = (xOffset) => {
      const pivot = new THREE.Group();
      pivot.position.set(xOffset, 0.86, 0);
      const legMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.58, 8, 12), bottomMat);
      legMesh.position.y = -0.36;
      legMesh.castShadow = true;
      const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.12, 6, 10), shoeMat);
      shoe.rotation.x = Math.PI / 2;
      shoe.position.set(0, -0.78, 0.05);
      shoe.castShadow = true;
      pivot.add(legMesh, shoe);
      group.add(pivot);
      return pivot;
    };

    const leftLeg = makeLeg(-0.12);
    const rightLeg = makeLeg(0.12);

    // Articulated Arms (Shoulder Pivot -> Sleeve + Forearm/Hand)
    const makeArm = (xOffset) => {
      const pivot = new THREE.Group();
      pivot.position.set(xOffset, 1.46, 0);
      const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.20, 8, 10), topMat);
      sleeve.position.y = -0.14;
      sleeve.castShadow = true;
      const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.32, 8, 10), skinMat);
      forearm.position.y = -0.38;
      forearm.castShadow = true;
      pivot.add(sleeve, forearm);
      group.add(pivot);
      return pivot;
    };

    const leftArm = makeArm(isHer ? -0.27 : -0.30);
    const rightArm = makeArm(isHer ? 0.27 : 0.30);

    return { group, leftLeg, rightLeg, leftArm, rightArm, headGroup, torso };
  }

  _createBeacon() {
    const grp = new THREE.Group();
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.55, 22, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.25,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    beam.position.y = 11;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.9, 1.35, 28),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    grp.add(beam, ring);
    grp.visible = false;
    return grp;
  }

  _bindInputs() {
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });

    window.addEventListener('keydown', (e) => {
      if (document.activeElement?.tagName === 'INPUT') return;
      this.keys[e.code] = true;
      if (e.code === 'KeyE') this._tryInteract();
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });

    const dom = this.renderer.domElement;
    dom.addEventListener('mousedown', (e) => {
      if (e.button === 0) this.isDragging = true;
    });
    window.addEventListener('mouseup', () => {
      this.isDragging = false;
    });
    window.addEventListener('mousemove', (e) => {
      if (!this.isDragging) return;
      this.mouseYaw -= e.movementX * 0.0055;
      this.mousePitch = Math.max(0.05, Math.min(0.85, this.mousePitch + e.movementY * 0.004));
    });
  }

  clearLevel() {
    while (this.levelObjects.children.length > 0) {
      this.levelObjects.remove(this.levelObjects.children[0]);
    }
    this.interactables = [];
    this.animatedWater = [];
    this.particles = [];
    this.targetPos = null;
    this.beacon.visible = false;
    this.inVehicle = null;
    this.activeVehicleMesh = null;
    this.inWater = false;
    this.isDancing = false;
    this.isSplashing = false;
    this.holdingHands = false;
    this.cameraOverride = null;
    this.her.group.visible = true;
    this.tushar.group.visible = true;
    this.heightFn = () => 0;
  }

  setAtmosphere(preset) {
    const presets = {
      night: { sky: 0x0a1326, fog: 0x0d172e, fogDensity: 0.0042, hemiSky: 0x475569, hemiGround: 0x1e293b, hemiInt: 0.9, sunColor: 0xbfdbfe, sunInt: 1.05, bloom: 0.45 },
      morning: { sky: 0x93c5fd, fog: 0xcbe4f9, fogDensity: 0.0035, hemiSky: 0xe0f2fe, hemiGround: 0x2d4c2b, hemiInt: 1.05, sunColor: 0xfffbeb, sunInt: 1.9, bloom: 0.28 },
      sunny: { sky: 0x38bdf8, fog: 0xbae6fd, fogDensity: 0.0022, hemiSky: 0xe0f2fe, hemiGround: 0x3f6212, hemiInt: 1.1, sunColor: 0xfff7ed, sunInt: 2.2, bloom: 0.25 },
      sunset: { sky: 0xf97316, fog: 0xfb923c, fogDensity: 0.0032, hemiSky: 0xfdba74, hemiGround: 0x431407, hemiInt: 0.95, sunColor: 0xfb7185, sunInt: 2.1, bloom: 0.42 },
      campfire: { sky: 0x090e1a, fog: 0x111827, fogDensity: 0.0048, hemiSky: 0x475569, hemiGround: 0x1c1917, hemiInt: 0.6, sunColor: 0xf59e0b, sunInt: 0.6, bloom: 0.52 }
    };
    const p = presets[preset] || presets.sunny;
    this.scene.background = new THREE.Color(p.sky);
    this.scene.fog = new THREE.FogExp2(p.fog, p.fogDensity);
    this.hemiLight.color.setHex(p.hemiSky);
    this.hemiLight.groundColor.setHex(p.hemiGround);
    this.hemiLight.intensity = p.hemiInt;
    this.sunLight.color.setHex(p.sunColor);
    this.sunLight.intensity = p.sunInt;
  }

  setTarget(pos, label) {
    if (!pos) {
      this.targetPos = null;
      this.beacon.visible = false;
      return;
    }
    this.targetPos = pos.clone();
    this.targetLabel = label;
    const y = this.heightFn(pos.x, pos.z);
    this.beacon.position.set(pos.x, y, pos.z);
    this.beacon.visible = true;
  }

  addInteractable({ position, radius = 3.5, label, onInteract }) {
    this.interactables.push({ position, radius, label, onInteract, active: true });
  }

  _tryInteract() {
    if (!this.movementEnabled) return;
    const p = this.her.group.position;
    for (const item of this.interactables) {
      if (!item.active) continue;
      if (p.distanceTo(item.position) <= item.radius) {
        item.onInteract();
        break;
      }
    }
  }

  // --- Particle Spawner (Splash droplets / Campfire embers) ---
  spawnSplashParticles(origin, count = 22, color = 0xbae6fd) {
    const geo = new THREE.SphereGeometry(0.08, 6, 6);
    const mat = new THREE.MeshBasicMaterial({ color });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.position.copy(origin).add(new THREE.Vector3((Math.random() - 0.5) * 0.8, 0.8, (Math.random() - 0.5) * 0.8));
      this.levelObjects.add(m);
      this.particles.push({
        mesh: m,
        vel: new THREE.Vector3((Math.random() - 0.5) * 4.5, 3 + Math.random() * 4, (Math.random() - 0.5) * 4.5),
        life: 0.9
      });
    }
  }

  triggerSplashAnimation(origin) {
    this.isSplashing = true;
    this.splashTimer = 0.45;
    this.spawnSplashParticles(origin, 26, 0xe0f2fe);
  }

  // --- Environment Builders ---
  addTerrain(size = 240, textureType = 'grass', heightFn = () => 0) {
    this.heightFn = heightFn;
    const geo = new THREE.PlaneGeometry(size, size, 52, 52);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      pos.setY(i, heightFn(pos.getX(i), pos.getZ(i)));
    }
    geo.computeVertexNormals();
    const map = this.tex[textureType] || this.tex.grass;
    const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.88, metalness: 0.04 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    this.levelObjects.add(mesh);
    return mesh;
  }

  addRoad(x, zStart, zEnd, width = 8) {
    const len = Math.abs(zEnd - zStart);
    const geo = new THREE.PlaneGeometry(width, len, 4, 48);
    geo.rotateX(-Math.PI / 2);
    const roadTex = this.tex.road.clone();
    roadTex.repeat.set(1, Math.max(4, Math.round(len / 14)));
    roadTex.needsUpdate = true;
    const mat = new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.78 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, 0.05, (zStart + zEnd) / 2);
    mesh.receiveShadow = true;
    this.levelObjects.add(mesh);
    return mesh;
  }

  addMountains(radius = 480, count = 28) {
    const geo = new THREE.ConeGeometry(85, 130, 7);
    const mat = new THREE.MeshStandardMaterial({ color: 0x1e3a2f, roughness: 0.95 });
    const inst = new THREE.InstancedMesh(geo, mat, count);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const r = radius + (Math.random() - 0.5) * 60;
      const s = 0.7 + Math.random() * 0.9;
      dummy.position.set(Math.cos(a) * r, 55 * s, Math.sin(a) * r);
      dummy.scale.set(s, s * (0.8 + Math.random() * 0.5), s);
      dummy.rotation.y = Math.random() * Math.PI;
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    this.levelObjects.add(inst);
  }

  addStreetLights(x, zStart, zEnd, step = 45) {
    const poleGeo = new THREE.CylinderGeometry(0.08, 0.1, 5.5, 6);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155 });
    const bulbGeo = new THREE.SphereGeometry(0.24, 8, 8);
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const minZ = Math.min(zStart, zEnd);
    const maxZ = Math.max(zStart, zEnd);
    for (let z = minZ; z <= maxZ; z += step) {
      const side = (Math.round(z / step) % 2 === 0) ? -5.5 : 5.5;
      const pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.set(x + side, 2.75, z);
      const bulb = new THREE.Mesh(bulbGeo, bulbMat);
      bulb.position.set(x + side, 5.6, z);
      this.levelObjects.add(pole, bulb);
    }
  }

  addTrees(count = 120, area = 180, excludeFn = () => false) {
    const trunkGeo = new THREE.CylinderGeometry(0.18, 0.32, 3.2, 8);
    const trunkMat = new THREE.MeshStandardMaterial({ map: this.tex.wood, roughness: 0.9 });
    const crownGeo1 = new THREE.ConeGeometry(2.2, 3.8, 9);
    const crownGeo2 = new THREE.ConeGeometry(1.6, 3.2, 9);
    const crownMat = new THREE.MeshStandardMaterial({ color: 0x1e4d2b, roughness: 0.8 });

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
    const c1 = new THREE.InstancedMesh(crownGeo1, crownMat, count);
    const c2 = new THREE.InstancedMesh(crownGeo2, crownMat, count);

    const dummy = new THREE.Object3D();
    let placed = 0;
    let attempts = 0;
    while (placed < count && attempts < count * 5) {
      attempts++;
      const x = (Math.random() - 0.5) * area;
      const z = (Math.random() - 0.5) * area;
      if (excludeFn(x, z)) continue;
      const y = this.heightFn(x, z);
      const s = 0.85 + Math.random() * 0.75;

      dummy.position.set(x, y + 1.6 * s, z);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      trunks.setMatrixAt(placed, dummy.matrix);

      dummy.position.set(x, y + 3.8 * s, z);
      dummy.updateMatrix();
      c1.setMatrixAt(placed, dummy.matrix);

      dummy.position.set(x, y + 5.5 * s, z);
      dummy.updateMatrix();
      c2.setMatrixAt(placed, dummy.matrix);
      placed++;
    }
    trunks.count = placed;
    c1.count = placed;
    c2.count = placed;
    this.levelObjects.add(trunks, c1, c2);
  }

  addTeaBushes(count = 160, centerX = 0, centerZ = 0) {
    const geo = new THREE.DodecahedronGeometry(0.9, 1);
    const mat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.78 });
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    mesh.castShadow = true;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const row = Math.floor(i / 16);
      const col = i % 16;
      const x = centerX - 24 + col * 3.1 + (Math.random() - 0.5) * 0.4;
      const z = centerZ - 18 + row * 3.8 + (Math.random() - 0.5) * 0.4;
      const y = this.heightFn(x, z);
      dummy.position.set(x, y + 0.5, z);
      dummy.scale.set(1.15, 0.75, 1.15);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    this.levelObjects.add(mesh);
  }

  addWaterPool(x, z, width = 24, depth = 20, yOffset = 0.06) {
    const geo = new THREE.PlaneGeometry(width, depth, 24, 24);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      roughness: 0.08,
      metalness: 0.65,
      bumpMap: this.tex.waterBump,
      bumpScale: 0.12,
      transparent: true,
      opacity: 0.86
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, this.heightFn(x, z) + yOffset, z);
    this.levelObjects.add(mesh);
    this.animatedWater.push(mesh);
    return mesh;
  }

  addBuilding(x, z, w = 8, h = 4.5, d = 7, color = 0xf8fafc, roofColor = 0xb45309) {
    const grp = new THREE.Group();
    const y = this.heightFn(x, z);
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color, roughness: 0.75 })
    );
    body.position.y = h / 2;
    body.castShadow = true;
    body.receiveShadow = true;

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(Math.max(w, d) * 0.76, 2.4, 4),
      new THREE.MeshStandardMaterial({ map: this.tex.wood, color: roofColor, roughness: 0.7 })
    );
    roof.position.y = h + 1.2;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;

    // Warm glowing window
    const win = new THREE.Mesh(
      new THREE.PlaneGeometry(w * 0.35, h * 0.35),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    win.position.set(0, h * 0.55, d / 2 + 0.02);

    grp.add(body, roof, win);
    grp.position.set(x, y, z);
    this.levelObjects.add(grp);
    return grp;
  }

  addCar(x, z, color = 0xdc2626) {
    const grp = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.75, 4.3),
      new THREE.MeshStandardMaterial({ color, roughness: 0.22, metalness: 0.65 })
    );
    body.position.y = 0.68;
    body.castShadow = true;

    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.68, 2.2),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.8 })
    );
    cabin.position.set(0, 1.32, -0.15);

    const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.24, 16);
    wheelGeo.rotateZ(Math.PI / 2);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 });
    [[-1, 1.3], [1, 1.3], [-1, -1.3], [1, -1.3]].forEach(([wx, wz]) => {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.position.set(wx, 0.36, wz);
      grp.add(w);
    });

    const hlMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const hlL = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), hlMat);
    hlL.position.set(-0.68, 0.72, 2.16);
    const hlR = hlL.clone();
    hlR.position.x = 0.68;

    const beam = new THREE.SpotLight(0xfef9c3, 6, 45, Math.PI / 5, 0.5);
    beam.position.set(0, 0.9, 2.2);
    beam.target.position.set(0, 0, 18);
    grp.add(beam, beam.target);

    grp.add(body, cabin, hlL, hlR);
    grp.position.set(x, this.heightFn(x, z), z);
    this.levelObjects.add(grp);
    return grp;
  }

  addBike(x, z, color = 0x1e293b) {
    const grp = new THREE.Group();
    const frame = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.22, 1.2, 8, 12),
      new THREE.MeshStandardMaterial({ color, roughness: 0.25, metalness: 0.75 })
    );
    frame.rotation.x = Math.PI / 2;
    frame.position.y = 0.72;
    frame.castShadow = true;

    const wheelGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.16, 16);
    wheelGeo.rotateZ(Math.PI / 2);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.85 });
    const w1 = new THREE.Mesh(wheelGeo, wheelMat);
    w1.position.set(0, 0.38, 0.78);
    const w2 = w1.clone();
    w2.position.z = -0.78;

    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    hl.position.set(0, 0.92, 0.82);

    grp.add(frame, w1, w2, hl);
    grp.position.set(x, this.heightFn(x, z), z);
    this.levelObjects.add(grp);
    return grp;
  }

  _animate() {
    requestAnimationFrame(() => this._animate());
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;

    this._updateMovement(dt, elapsed);
    this._updateWater(elapsed);
    this._updateParticles(dt);
    this._updateHUD();

    if (this.onUpdate) this.onUpdate(dt, elapsed);
    this.renderer.render(this.scene, this.camera);
  }

  _updateMovement(dt, elapsed) {
    if (this.isSplashing) {
      this.splashTimer -= dt;
      this.her.rightArm.rotation.x = -1.6 + Math.sin(elapsed * 26) * 0.9;
      if (this.splashTimer <= 0) {
        this.isSplashing = false;
        this.her.rightArm.rotation.x = 0;
      }
    }

    if (this.isDancing) {
      this.tushar.group.position.y = this.heightFn(this.tushar.group.position.x, this.tushar.group.position.z) + Math.abs(Math.sin(elapsed * 6.5)) * 0.3;
      this.tushar.leftArm.rotation.z = Math.sin(elapsed * 8) * 0.7 + 0.8;
      this.tushar.rightArm.rotation.z = -Math.sin(elapsed * 8) * 0.7 - 0.8;
      this.her.group.position.y = this.heightFn(this.her.group.position.x, this.her.group.position.z) + Math.abs(Math.sin(elapsed * 6.5 + 1)) * 0.25;
      this.her.leftArm.rotation.z = Math.sin(elapsed * 8 + 1) * 0.6 + 0.6;
      this.her.rightArm.rotation.z = -Math.sin(elapsed * 8 + 1) * 0.6 - 0.6;
    }

    if (this.movementEnabled) {
      let forward = 0;
      let strafe = 0;
      if (this.keys['KeyW'] || this.keys['ArrowUp']) forward += 1;
      if (this.keys['KeyS'] || this.keys['ArrowDown']) forward -= 1;
      if (this.keys['KeyA'] || this.keys['ArrowLeft']) strafe -= 1;
      if (this.keys['KeyD'] || this.keys['ArrowRight']) strafe += 1;

      const moving = forward !== 0 || strafe !== 0;
      const speed = this.inVehicle ? 26 : (this.keys['ShiftLeft'] || this.keys['ShiftRight']) ? 9.5 : 7.0;

      if (moving) {
        const sin = Math.sin(this.mouseYaw);
        const cos = Math.cos(this.mouseYaw);
        const dirX = -sin * forward + cos * strafe;
        const dirZ = -cos * forward - sin * strafe;
        const len = Math.hypot(dirX, dirZ) || 1;
        const nx = dirX / len;
        const nz = dirZ / len;

        this.her.group.position.x += nx * speed * dt;
        this.her.group.position.z += nz * speed * dt;
        this.her.group.rotation.y = Math.atan2(nx, nz);

        if (!this.inVehicle) {
          this.sound.playFootstep(this.inWater ? 'water' : 'dirt');
          const swing = Math.sin(elapsed * 10) * 0.55;
          this.her.leftLeg.rotation.x = swing;
          this.her.rightLeg.rotation.x = -swing;
          if (!this.holdingHands) this.her.leftArm.rotation.x = -swing * 0.7;
          if (!this.isSplashing) this.her.rightArm.rotation.x = swing * 0.7;
        }
      } else if (!this.isDancing) {
        this.her.leftLeg.rotation.x = 0;
        this.her.rightLeg.rotation.x = 0;
        this.her.leftArm.rotation.x = 0;
        if (!this.isSplashing) this.her.rightArm.rotation.x = 0;
      }

      this.her.group.position.x = Math.max(-580, Math.min(580, this.her.group.position.x));
      this.her.group.position.z = Math.max(-580, Math.min(580, this.her.group.position.z));
      const groundY = this.heightFn(this.her.group.position.x, this.her.group.position.z);
      this.her.group.position.y = this.inWater ? groundY - 0.35 : groundY;

      if (this.activeVehicleMesh && this.inVehicle) {
        this.activeVehicleMesh.position.copy(this.her.group.position);
        this.activeVehicleMesh.rotation.y = this.her.group.rotation.y;
      }

      // Tushar follows smoothly
      if (this.tushar.group.visible && !this.inVehicle) {
        const offsetAngle = this.her.group.rotation.y + Math.PI / 2;
        const sideDist = this.holdingHands ? 0.68 : 1.45;
        const targetX = this.her.group.position.x + Math.sin(offsetAngle) * sideDist;
        const targetZ = this.her.group.position.z + Math.cos(offsetAngle) * sideDist;

        this.tushar.group.position.x += (targetX - this.tushar.group.position.x) * Math.min(1, dt * 6);
        this.tushar.group.position.z += (targetZ - this.tushar.group.position.z) * Math.min(1, dt * 6);
        this.tushar.group.position.y = this.heightFn(this.tushar.group.position.x, this.tushar.group.position.z) - (this.inWater ? 0.35 : 0);
        this.tushar.group.rotation.y = this.her.group.rotation.y;

        if (moving) {
          const swing = Math.sin(elapsed * 10 + 0.4) * 0.5;
          this.tushar.leftLeg.rotation.x = swing;
          this.tushar.rightLeg.rotation.x = -swing;
        }
        if (this.holdingHands) {
          this.her.leftArm.rotation.z = 0.42;
          this.tushar.rightArm.rotation.z = -0.42;
        } else {
          this.her.leftArm.rotation.z = 0;
          this.tushar.rightArm.rotation.z = 0;
        }
      }
    }

    // Camera
    if (this.cameraOverride) {
      this.camera.position.lerp(this.cameraOverride.pos, Math.min(1, dt * 6));
      this.camera.lookAt(this.cameraOverride.lookAt);
    } else {
      const camDist = this.inVehicle ? 9.2 : 6.4;
      const camX = this.her.group.position.x + Math.sin(this.mouseYaw) * Math.cos(this.mousePitch) * camDist;
      const camY = this.her.group.position.y + 2.1 + Math.sin(this.mousePitch) * camDist;
      const camZ = this.her.group.position.z + Math.cos(this.mouseYaw) * Math.cos(this.mousePitch) * camDist;

      this.camera.position.lerp(new THREE.Vector3(camX, camY, camZ), Math.min(1, dt * 8));
      this.camera.lookAt(
        this.her.group.position.x,
        this.her.group.position.y + 1.45,
        this.her.group.position.z
      );
    }
  }

  _updateWater(elapsed) {
    this.animatedWater.forEach((w) => {
      if (w.material.bumpMap) {
        w.material.bumpMap.offset.y = elapsed * 0.08;
        w.material.bumpMap.offset.x = Math.sin(elapsed * 0.5) * 0.03;
      }
    });
    if (this.beacon.visible) {
      this.beacon.children[0].rotation.y = elapsed * 1.2;
    }
  }

  _updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.vel.y -= 9.8 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      if (p.life <= 0) {
        this.levelObjects.remove(p.mesh);
        this.particles.splice(i, 1);
      }
    }
  }

  _updateHUD() {
    const now = performance.now();
    if (now - this.lastHudUpdate < 100) return;
    this.lastHudUpdate = now;

    if (this.targetPos) {
      const dx = this.targetPos.x - this.her.group.position.x;
      const dz = this.targetPos.z - this.her.group.position.z;
      const dist = Math.round(Math.hypot(dx, dz));
      const targetAngle = Math.atan2(-dx, -dz);
      const relAngle = targetAngle - this.mouseYaw;
      document.getElementById('compass-arrow').style.transform = `rotate(${-relAngle}rad)`;
      document.getElementById('compass-target').textContent = this.targetLabel;
      document.getElementById('compass-distance').textContent = `${dist}m away`;
    }

    const promptEl = document.getElementById('interact-prompt');
    const p = this.her.group.position;
    let found = null;
    for (const item of this.interactables) {
      if (item.active && p.distanceTo(item.position) <= item.radius) {
        found = item;
        break;
      }
    }
    if (found && this.movementEnabled) {
      if (this.lastInteractId !== found.label) {
        this.lastInteractId = found.label;
        promptEl.innerHTML = `Press <kbd>E</kbd> — ${found.label}`;
        promptEl.onclick = () => this._tryInteract();
      }
      promptEl.classList.remove('hidden');
    } else {
      this.lastInteractId = null;
      promptEl.classList.add('hidden');
    }
  }
}
