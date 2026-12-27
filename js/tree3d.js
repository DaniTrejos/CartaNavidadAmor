// Árbol de Navidad 3D interactivo con esferas fotográficas (Three.js)
import * as THREE from 'three';
import { OrbitControls } from '../vendor/three/OrbitControls.js';
import { RoomEnvironment } from '../vendor/three/RoomEnvironment.js';

function createSoftGlowTexture(inner = 'rgba(255,232,175,1)', mid = 'rgba(255,195,95,0.42)') {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.28, mid);
  grad.addColorStop(0.68, 'rgba(255,180,80,0.08)');
  grad.addColorStop(1, 'rgba(255,180,80,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function createPlayBadgeTexture() {
  const size = 96;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  g.clearRect(0, 0, size, size);

  g.fillStyle = 'rgba(130, 20, 32, 0.92)';
  g.strokeStyle = 'rgba(255, 224, 145, 0.98)';
  g.lineWidth = 6;
  g.beginPath();
  g.arc(size / 2, size / 2, 36, 0, Math.PI * 2);
  g.fill();
  g.stroke();

  g.fillStyle = 'rgba(255, 248, 225, 0.98)';
  g.beginPath();
  g.moveTo(size * 0.42, size * 0.32);
  g.lineTo(size * 0.70, size * 0.50);
  g.lineTo(size * 0.42, size * 0.68);
  g.closePath();
  g.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createDomedDiscGeometry(radius, domeDepth, segments = 32) {
  const rings = 7;
  const positions = [];
  const uvs = [];
  const indices = [];

  // Centro
  positions.push(0, 0, domeDepth);
  uvs.push(0.5, 0.5);

  for (let rIdx = 1; rIdx <= rings; rIdx++) {
    const t = rIdx / rings;
    const rad = radius * t;
    const z = domeDepth * Math.sqrt(Math.max(0, 1 - t * t * 0.96));
    for (let s = 0; s < segments; s++) {
      const a = (s / segments) * Math.PI * 2;
      const x = Math.cos(a) * rad;
      const y = Math.sin(a) * rad;
      positions.push(x, y, z);
      uvs.push(0.5 + (x / (2 * radius)), 0.5 + (y / (2 * radius)));
    }
  }

  // Anillo interior
  for (let s = 0; s < segments; s++) {
    const next = (s + 1) % segments;
    indices.push(0, 1 + s, 1 + next);
  }

  // Anillos exteriores
  for (let rIdx = 1; rIdx < rings; rIdx++) {
    const ringStart = 1 + (rIdx - 1) * segments;
    const nextStart = 1 + rIdx * segments;
    for (let s = 0; s < segments; s++) {
      const next = (s + 1) % segments;
      indices.push(ringStart + s, nextStart + s, nextStart + next);
      indices.push(ringStart + s, nextStart + next, ringStart + next);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createSnowFloorTexture() {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
  grad.addColorStop(0, '#cfc2a8');
  grad.addColorStop(0.22, '#9eb0c9');
  grad.addColorStop(0.48, '#364d6e');
  grad.addColorStop(0.75, '#122442');
  grad.addColorStop(1, '#0c1d38');
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);

  // Pequeños brillos de escarcha
  for (let i = 0; i < 650; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = Math.random() * 1.8;
    g.fillStyle = `rgba(255,255,255,${(0.15 + Math.random() * 0.45).toFixed(2)})`;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createVelvetSkirtTexture() {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(size / 2, size / 2, 40, size / 2, size / 2, size / 2);
  grad.addColorStop(0, '#4c0a17');
  grad.addColorStop(0.7, '#7c1226');
  grad.addColorStop(0.88, '#931830');
  grad.addColorStop(0.92, '#dfba64');
  grad.addColorStop(0.96, '#c4983f');
  grad.addColorStop(1, '#681022');
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);

  // Detalle de copos dorados en la falda
  g.strokeStyle = 'rgba(245, 212, 130, 0.25)';
  g.lineWidth = 2;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const cx = size / 2 + Math.cos(a) * 192;
    const cy = size / 2 + Math.sin(a) * 192;
    g.beginPath();
    for (let k = 0; k < 6; k++) {
      const ka = (k / 6) * Math.PI * 2;
      g.moveTo(cx, cy);
      g.lineTo(cx + Math.cos(ka) * 12, cy + Math.sin(ka) * 12);
    }
    g.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWoodBarkTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#472d1c';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 90; i++) {
    const x = Math.random() * 256;
    const w = 2 + Math.random() * 7;
    g.fillStyle = Math.random() > 0.5 ? 'rgba(36, 20, 10, 0.55)' : 'rgba(98, 65, 42, 0.4)';
    g.fillRect(x, 0, w, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function seededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export class ChristmasTree3D {
  constructor(container, memories, callbacks = {}) {
    this.container = container;
    this.memories = memories;
    this.callbacks = callbacks;

    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.controls = null;
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();

    this.ornaments = [];
    this.hitMeshes = [];
    this.hoveredOrnament = null;
    this.openedIds = new Set();
    this.fairyLights = [];
    this.starGroup = null;
    this.starGlow = null;
    this.treeSnow = null;

    this.autoRotate = true;
    this.isModalOpen = false;
    this.snowEnabled = true;

    this.pointerDownPos = { x: 0, y: 0, t: 0 };
    this.clock = new THREE.Clock();
    this.rafId = null;

    this.glowTexWarm = createSoftGlowTexture('rgba(255,244,205,1)', 'rgba(255,202,102,0.5)');
    this.glowTexCool = createSoftGlowTexture('rgba(240,248,255,0.95)', 'rgba(180,218,255,0.4)');
    this.playBadgeTex = createPlayBadgeTexture();

    this._init();
  }

  _init() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x0c1d38, 0.026);

    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.2, 120);
    this._updateCameraForAspect(w / h, true);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.container.appendChild(this.renderer.domElement);

    // Entorno PBR sutil para reflejos realistas en las esferas metálicas y cristal
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.48;

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.055;
    this.controls.enablePan = false;
    this.controls.minDistance = 6.8;
    this.controls.maxDistance = 30;
    this.controls.minPolarAngle = 0.36;
    this.controls.maxPolarAngle = Math.PI * 0.488;
    this.controls.target.set(0, 5.45, 0);
    this.controls.autoRotate = this.autoRotate;
    this.controls.autoRotateSpeed = 0.58;
    this.controls.update();

    this._buildSkyAndStars();
    this._buildLighting();
    this._buildGroundAndSkirt();
    this._buildTree();
    this._buildGifts();
    this._buildGarland();
    this._buildFairyLights();
    this._buildTopStar();
    this._buildPhotoOrnaments();
    this._buildAmbient3DSnow();

    this._bindEvents();
    this._animate();
  }

  _updateCameraForAspect(aspect, initial = false) {
    if (aspect < 0.72) {
      // Móvil vertical
      this.camera.fov = 50;
      if (initial) this.camera.position.set(0, 6.1, 24.5);
    } else if (aspect < 1.0) {
      this.camera.fov = 46;
      if (initial) this.camera.position.set(0, 6.2, 22.0);
    } else {
      this.camera.fov = 42;
      if (initial) this.camera.position.set(0.8, 6.2, 20.6);
    }
    this.camera.updateProjectionMatrix();
  }

  // Perfil cónico orgánico del árbol (y entre 1.15 y 10.6)
  _treeRadiusAt(y) {
    const t = Math.max(0, Math.min(1, (y - 1.15) / (10.6 - 1.15)));
    return 3.55 * Math.pow(1 - t, 0.94);
  }

  _buildSkyAndStars() {
    // Cúpula nocturna degradada
    const skyGeo = new THREE.SphereGeometry(62, 32, 24);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color(0x040b18) },
        midColor: { value: new THREE.Color(0x0a1c38) },
        horizonColor: { value: new THREE.Color(0x132b4d) },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 midColor;
        uniform vec3 horizonColor;
        varying vec3 vWorldPos;
        void main() {
          float h = normalize(vWorldPos).y;
          vec3 col = mix(horizonColor, midColor, smoothstep(-0.08, 0.34, h));
          col = mix(col, topColor, smoothstep(0.28, 0.9, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.scene.add(new THREE.Mesh(skyGeo, skyMat));

    // Halo cálido detrás del árbol
    const aura = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.glowTexWarm,
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    aura.position.set(0, 5.4, -4.5);
    aura.scale.set(16, 18, 1);
    this.scene.add(aura);

    // Campo de estrellas suaves
    const rand = seededRandom(2026);
    const starCount = 520;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(0.12 + rand() * 0.88);
      const r = 36 + rand() * 18;
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi) + 1.5;
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xf4f7ff,
      size: 0.24,
      transparent: true,
      opacity: 0.85,
      sizeAttenuation: true,
      depthWrite: false,
    });
    this.scene.add(new THREE.Points(starGeo, starMat));
  }

  _buildLighting() {
    const hemi = new THREE.HemisphereLight(0xaec8f2, 0x3b2c1e, 0.72);
    this.scene.add(hemi);

    // Luz de luna fría suave
    const moonLight = new THREE.DirectionalLight(0xcde2ff, 1.05);
    moonLight.position.set(-10, 14, 9);
    moonLight.castShadow = true;
    moonLight.shadow.mapSize.set(1024, 1024);
    moonLight.shadow.camera.near = 2;
    moonLight.shadow.camera.far = 36;
    moonLight.shadow.camera.left = -8;
    moonLight.shadow.camera.right = 8;
    moonLight.shadow.camera.top = 13;
    moonLight.shadow.camera.bottom = -2;
    moonLight.shadow.bias = -0.0005;
    this.scene.add(moonLight);

    // Luz cálida principal frontal para realzar las fotos de las esferas
    const warmKey = new THREE.DirectionalLight(0xffe1b0, 1.05);
    warmKey.position.set(8, 9, 13);
    this.scene.add(warmKey);

    // Contraluz dorado
    const rim = new THREE.DirectionalLight(0xffcb82, 0.65);
    rim.position.set(4, 10, -11);
    this.scene.add(rim);

    // Luz cálida que brota desde la base / árbol
    const treeGlow = new THREE.PointLight(0xffb85e, 10, 16, 1.6);
    treeGlow.position.set(0, 3.2, 0.2);
    this.scene.add(treeGlow);
  }

  _buildGroundAndSkirt() {
    // Suelo nevado cristalino
    const floorGeo = new THREE.CircleGeometry(30, 64);
    const floorMat = new THREE.MeshStandardMaterial({
      map: createSnowFloorTexture(),
      roughness: 0.78,
      metalness: 0.04,
      color: 0xffffff,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Pequeños montículos suaves de nieve alrededor
    const rand = seededRandom(88);
    const driftMat = new THREE.MeshStandardMaterial({
      color: 0x294063,
      roughness: 0.9,
      metalness: 0.02,
    });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + rand() * 0.35;
      const dist = 5.4 + rand() * 5.8;
      const r = 1.6 + rand() * 2.1;
      const drift = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), driftMat);
      drift.position.set(Math.cos(a) * dist, -r * 0.62, Math.sin(a) * dist);
      drift.scale.set(1.5, 0.42, 1.15);
      drift.receiveShadow = true;
      this.scene.add(drift);
    }

    // Falda de terciopelo rojo con borde dorado
    const skirt = new THREE.Mesh(
      new THREE.CylinderGeometry(2.65, 3.18, 0.09, 48),
      new THREE.MeshStandardMaterial({
        map: createVelvetSkirtTexture(),
        roughness: 0.82,
        metalness: 0.12,
      })
    );
    skirt.position.y = 0.045;
    skirt.receiveShadow = true;
    this.scene.add(skirt);

    // Anillo dorado brillante en el borde de la falda
    const trim = new THREE.Mesh(
      new THREE.TorusGeometry(3.16, 0.045, 10, 64),
      new THREE.MeshStandardMaterial({
        color: 0xe6be68,
        metalness: 0.85,
        roughness: 0.28,
      })
    );
    trim.rotation.x = Math.PI / 2;
    trim.position.y = 0.06;
    this.scene.add(trim);
  }

  _buildTree() {
    const treeGroup = new THREE.Group();
    const rand = seededRandom(42);

    // Tronco de madera con corteza
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.62, 1.9, 16),
      new THREE.MeshStandardMaterial({
        map: createWoodBarkTexture(),
        roughness: 0.92,
      })
    );
    trunk.position.y = 0.95;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    treeGroup.add(trunk);

    // Capas esculpidas de ramas de pino con puntas nevadas
    const tiers = [
      { y: 1.95, h: 2.35, rBottom: 3.68, rTop: 1.75, lobes: 16 },
      { y: 3.05, h: 2.25, rBottom: 3.26, rTop: 1.48, lobes: 15 },
      { y: 4.15, h: 2.15, rBottom: 2.86, rTop: 1.24, lobes: 14 },
      { y: 5.20, h: 2.02, rBottom: 2.48, rTop: 1.02, lobes: 13 },
      { y: 6.22, h: 1.90, rBottom: 2.10, rTop: 0.80, lobes: 12 },
      { y: 7.18, h: 1.78, rBottom: 1.72, rTop: 0.60, lobes: 11 },
      { y: 8.10, h: 1.62, rBottom: 1.32, rTop: 0.40, lobes: 10 },
      { y: 8.95, h: 1.45, rBottom: 0.94, rTop: 0.22, lobes: 9 },
      { y: 9.75, h: 1.45, rBottom: 0.62, rTop: 0.04, lobes: 8 },
    ];

    const pineDark = new THREE.Color(0x062317);
    const pineMid = new THREE.Color(0x0d3d28);
    const pineLight = new THREE.Color(0x165539);
    const snowColor = new THREE.Color(0xc8dcf0);

    tiers.forEach((tier, tIdx) => {
      const geo = new THREE.CylinderGeometry(tier.rTop, tier.rBottom, tier.h, 56, 10, false);
      const pos = geo.attributes.position;
      const colors = new Float32Array(pos.count * 3);
      const tmp = new THREE.Color();

      for (let i = 0; i < pos.count; i++) {
        let x = pos.getX(i);
        let y = pos.getY(i);
        let z = pos.getZ(i);

        const normY = (y + tier.h / 2) / tier.h; // 0 = abajo, 1 = arriba
        const radialDist = Math.hypot(x, z);
        const angle = Math.atan2(z, x);

        if (radialDist > 0.02) {
          // Ondulación orgánica de ramas de pino real
          const wave = Math.sin(angle * tier.lobes + tIdx * 1.15);
          const subWave = Math.sin(angle * (tier.lobes * 2 - 1) - tIdx * 0.9) * 0.32;
          const tipFactor = Math.pow(1 - normY, 1.35);
          const bulge = tipFactor * (0.11 * wave + 0.045 * subWave);
          const jitter = (rand() - 0.5) * 0.04 * tipFactor;
          const scale = 1 + bulge + jitter;
          x *= scale;
          z *= scale;

          // Leve caída de las puntas de las ramas
          if (normY < 0.28) {
            y -= Math.max(0, wave + 0.2) * 0.13 * (1 - normY / 0.28);
          }

          // Color verde bosque profundo con escarcha solo en el borde inferior de cada capa
          tmp.copy(pineDark).lerp(pineMid, 0.25 + (1 - normY) * 0.45);
          if (wave > 0.15 && normY < 0.42) {
            tmp.lerp(pineLight, 0.38 * tipFactor);
          }
          const snowAmt =
            Math.max(0, wave + 0.35) *
            Math.pow(Math.max(0, 1 - normY / 0.22), 1.9) *
            0.34;
          tmp.lerp(snowColor, Math.min(0.45, snowAmt));
        } else {
          tmp.copy(pineDark);
        }

        pos.setXYZ(i, x, y, z);
        colors[i * 3] = tmp.r;
        colors[i * 3 + 1] = tmp.g;
        colors[i * 3 + 2] = tmp.b;
      }

      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.computeVertexNormals();

      const mat = new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.88,
        metalness: 0.04,
        flatShading: false,
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.y = tier.y;
      mesh.rotation.y = tIdx * 0.48;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      treeGroup.add(mesh);
    });

    this.scene.add(treeGroup);
  }

  _buildGifts() {
    const giftSpecs = [
      { x: -1.9, z: 1.85, w: 0.95, h: 0.72, d: 0.88, box: 0x8d1b2c, ribbon: 0xe6be68, rot: 0.38 },
      { x: -1.05, z: 2.38, w: 0.68, h: 0.56, d: 0.68, box: 0xf0e4cd, ribbon: 0xa61d31, rot: -0.25 },
      { x: 1.35, z: 2.15, w: 1.02, h: 0.64, d: 0.78, box: 0x164a38, ribbon: 0xe8c470, rot: -0.52 },
      { x: 2.15, z: 1.35, w: 0.76, h: 0.88, d: 0.76, box: 0xb98a32, ribbon: 0xf5ead2, rot: 0.22 },
      { x: 0.25, z: 2.55, w: 0.82, h: 0.52, d: 0.72, box: 0x1c345a, ribbon: 0xe8c675, rot: 0.12 },
      { x: -2.42, z: -0.45, w: 0.92, h: 0.66, d: 0.84, box: 0x18523d, ribbon: 0xc22b3e, rot: 0.7 },
      { x: -1.15, z: -2.18, w: 0.84, h: 0.80, d: 0.84, box: 0x992030, ribbon: 0xebd08a, rot: -0.4 },
      { x: 1.1, z: -2.1, w: 0.95, h: 0.60, d: 0.82, box: 0xeee1c8, ribbon: 0x1b523d, rot: 0.55 },
      { x: 2.32, z: -0.82, w: 0.74, h: 0.68, d: 0.74, box: 0x7b1a2a, ribbon: 0xefd088, rot: -0.28 },
    ];

    giftSpecs.forEach((g) => {
      const group = new THREE.Group();
      const boxMat = new THREE.MeshStandardMaterial({ color: g.box, roughness: 0.42, metalness: 0.1 });
      const ribMat = new THREE.MeshStandardMaterial({ color: g.ribbon, roughness: 0.26, metalness: 0.78 });

      const base = new THREE.Mesh(new THREE.BoxGeometry(g.w, g.h, g.d), boxMat);
      base.position.y = g.h / 2;
      base.castShadow = true;
      base.receiveShadow = true;
      group.add(base);

      // Tapa sutil
      const lid = new THREE.Mesh(new THREE.BoxGeometry(g.w + 0.05, 0.11, g.d + 0.05), boxMat);
      lid.position.y = g.h - 0.04;
      lid.castShadow = true;
      group.add(lid);

      // Listones cruzados
      const r1 = new THREE.Mesh(new THREE.BoxGeometry(g.w + 0.07, g.h + 0.03, 0.11), ribMat);
      r1.position.y = g.h / 2;
      group.add(r1);
      const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.11, g.h + 0.03, g.d + 0.07), ribMat);
      r2.position.y = g.h / 2;
      group.add(r2);

      // Moño
      for (let side of [-1, 1]) {
        const loop = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.035, 8, 18), ribMat);
        loop.position.set(side * 0.11, g.h + 0.08, 0);
        loop.rotation.set(Math.PI * 0.15, 0, side * -0.45);
        loop.scale.set(1.25, 0.78, 1);
        group.add(loop);
      }

      group.position.set(g.x, 0.08, g.z);
      group.rotation.y = g.rot;
      this.scene.add(group);
    });
  }

  _buildGarland() {
    const pts = [];
    const turns = 5.4;
    const samples = 130;
    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      const y = 1.65 + t * 7.85;
      const r = this._treeRadiusAt(y) - 0.08 + 0.03 * Math.sin(t * turns * Math.PI * 4);
      const angle = t * turns * Math.PI * 2;
      // Leve curva colgante (catenaria)
      const droop = -Math.abs(Math.sin(t * turns * Math.PI * 3)) * 0.08;
      pts.push(new THREE.Vector3(Math.cos(angle) * r, y + droop, Math.sin(angle) * r));
    }

    const curve = new THREE.CatmullRomCurve3(pts);
    const tubeGeo = new THREE.TubeGeometry(curve, 220, 0.042, 8, false);
    const tubeMat = new THREE.MeshStandardMaterial({
      color: 0xf0c96d,
      metalness: 0.88,
      roughness: 0.22,
      emissive: 0x3b2608,
      emissiveIntensity: 0.35,
    });
    const garland = new THREE.Mesh(tubeGeo, tubeMat);
    this.scene.add(garland);

    // Perlas doradas salpicadas sobre la guirnalda
    const beadGeo = new THREE.SphereGeometry(0.068, 10, 8);
    const beadMat = new THREE.MeshStandardMaterial({
      color: 0xffdf8c,
      metalness: 0.92,
      roughness: 0.18,
    });
    const beadCount = 96;
    const inst = new THREE.InstancedMesh(beadGeo, beadMat, beadCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < beadCount; i++) {
      const p = curve.getPoint(i / (beadCount - 1));
      dummy.position.copy(p);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    this.scene.add(inst);
  }

  _buildFairyLights() {
    const rand = seededRandom(1225);
    const lightColors = [0xffe7ad, 0xffd07a, 0xfff5dc, 0xff8a7a, 0xffe09c];
    const bulbGeo = new THREE.SphereGeometry(0.055, 8, 8);

    const count = 132;
    for (let i = 0; i < count; i++) {
      const t = i / count;
      const y = 1.48 + Math.pow(t, 0.78) * 8.65;
      const r = this._treeRadiusAt(y) + 0.09 + rand() * 0.12;
      const angle = i * 2.39996 + rand() * 0.3;

      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;
      const col = lightColors[Math.floor(rand() * lightColors.length)];

      const mat = new THREE.MeshBasicMaterial({ color: col });
      const bulb = new THREE.Mesh(bulbGeo, mat);
      bulb.position.set(x, y, z);
      this.scene.add(bulb);

      const spriteMat = new THREE.SpriteMaterial({
        map: this.glowTexWarm,
        color: col,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const glow = new THREE.Sprite(spriteMat);
      glow.position.set(x, y, z);
      const baseScale = 0.42 + rand() * 0.25;
      glow.scale.set(baseScale, baseScale, 1);
      this.scene.add(glow);

      this.fairyLights.push({
        glow,
        mat,
        baseScale,
        speed: 1.6 + rand() * 2.8,
        phase: rand() * Math.PI * 2,
      });
    }
  }

  _buildTopStar() {
    this.starGroup = new THREE.Group();
    this.starGroup.position.set(0, 10.92, 0);

    // Estrella de 5 puntas extruida
    const shape = new THREE.Shape();
    const outer = 0.78;
    const inner = 0.34;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
      const r = i % 2 === 0 ? outer : inner;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();

    const starGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.06,
      bevelSegments: 3,
    });
    starGeo.center();

    const starMat = new THREE.MeshStandardMaterial({
      color: 0xffdf7a,
      emissive: 0xffb830,
      emissiveIntensity: 1.35,
      metalness: 0.9,
      roughness: 0.15,
    });

    const mainStar = new THREE.Mesh(starGeo, starMat);
    this.starGroup.add(mainStar);

    // Estrella secundaria cruzada para efecto 3D completo desde cualquier ángulo
    const crossStar = new THREE.Mesh(starGeo, starMat);
    crossStar.rotation.y = Math.PI / 2;
    crossStar.scale.set(0.84, 0.84, 0.84);
    this.starGroup.add(crossStar);

    // Resplandor celestial
    this.starGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.glowTexWarm,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    this.starGlow.scale.set(4.1, 4.1, 1);
    this.starGroup.add(this.starGlow);

    // Luz real desde la estrella
    const starLight = new THREE.PointLight(0xffd27a, 9, 14, 1.8);
    this.starGroup.add(starLight);

    this.scene.add(this.starGroup);
  }

  // Calcula posiciones 3D uniformemente espaciadas en espiral sobre el cono para las 35 esferas
  _computeOrnamentPositions(count) {
    const yMin = 2.08;
    const yMax = 8.95;
    const goldenAngle = 2.399963229728653;
    const items = [];

    for (let i = 0; i < count; i++) {
      // Distribución ponderada por área lateral del cono (más esferas abajo)
      const s = (i + 0.5) / count;
      const u = 1 - Math.sqrt(1 - s * 0.93); // 0 abajo -> ~0.74... re-normalizamos abajo
      items.push({ u, theta: i * goldenAngle });
    }

    const uMax = Math.max(...items.map((p) => p.u));
    const uMin = Math.min(...items.map((p) => p.u));
    const nodes = items.map((p) => {
      const t = (p.u - uMin) / (uMax - uMin || 1);
      const y = yMin + t * (yMax - yMin);
      const r = this._treeRadiusAt(y);
      return { y, theta: p.theta, radius: 0.44 - t * 0.085, r };
    });

    // Pequeña relajación angular/vertical para evitar que se toquen
    for (let iter = 0; iter < 30; iter++) {
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i];
          const b = nodes[j];
          const xa = Math.cos(a.theta) * (a.r + 0.42);
          const za = Math.sin(a.theta) * (a.r + 0.42);
          const xb = Math.cos(b.theta) * (b.r + 0.42);
          const zb = Math.sin(b.theta) * (b.r + 0.42);
          const dx = xa - xb;
          const dy = a.y - b.y;
          const dz = za - zb;
          const dist = Math.hypot(dx, dy, dz);
          const minDist = a.radius + b.radius + 0.34;
          if (dist > 0.001 && dist < minDist) {
            const push = (minDist - dist) * 0.25;
            const dAngle = Math.atan2(zb, xb) - Math.atan2(za, xa);
            const sign = Math.sin(dAngle) >= 0 ? -1 : 1;
            a.theta += sign * push * 0.22 / Math.max(0.8, a.r);
            b.theta -= sign * push * 0.22 / Math.max(0.8, b.r);
            a.y = Math.max(yMin, Math.min(yMax, a.y + (dy >= 0 ? push * 0.32 : -push * 0.32)));
            b.y = Math.max(yMin, Math.min(yMax, b.y - (dy >= 0 ? push * 0.32 : -push * 0.32)));
            a.r = this._treeRadiusAt(a.y);
            b.r = this._treeRadiusAt(b.y);
          }
        }
      }
    }
    return nodes;
  }

  _buildPhotoOrnaments() {
    const loader = new THREE.TextureLoader();
    const positions = this._computeOrnamentPositions(this.memories.length);

    const shellPalette = [
      0x9d1b2c, // rojo carmesí
      0xd4a44a, // dorado champán
      0x14523b, // verde esmeralda
      0xe8dfd0, // marfil perla
      0x1f3b6b, // azul noche
      0xb66e72, // oro rosa
    ];

    const goldBezelMat = new THREE.MeshStandardMaterial({
      color: 0xf0c96f,
      metalness: 0.92,
      roughness: 0.18,
    });

    const diamondBezelMat = new THREE.MeshStandardMaterial({
      color: 0xffeeb5,
      emissive: 0x8c6320,
      emissiveIntensity: 0.45,
      metalness: 0.95,
      roughness: 0.12,
    });

    const glassCapMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.08,
      roughness: 0.08,
      metalness: 0.04,
      clearcoat: 0.9,
      clearcoatRoughness: 0.08,
      depthWrite: false,
    });

    const stringMat = new THREE.MeshStandardMaterial({
      color: 0xe7c572,
      metalness: 0.85,
      roughness: 0.35,
    });

    this.memories.forEach((mem, idx) => {
      const node = positions[idx];
      const R = node.radius;
      const distOut = node.r + R * 0.56 + 0.14;
      const x = Math.cos(node.theta) * distOut;
      const z = Math.sin(node.theta) * distOut;
      const y = node.y;

      const anchor = new THREE.Group();
      anchor.position.set(x, y, z);

      // Orientar el eje +Z hacia afuera del árbol, con una suave inclinación hacia arriba
      const lookTarget = new THREE.Vector3(x * 2, y + 0.55, z * 2);
      anchor.lookAt(lookTarget);

      // Contenedor interior animado para hover y balanceo sutil
      const pivot = new THREE.Group();
      anchor.add(pivot);

      // 1. Cuerpo metálico de la esfera de Navidad
      const shellColor = mem.type === 'video' ? 0xb12035 : shellPalette[idx % shellPalette.length];
      const shellMat = new THREE.MeshStandardMaterial({
        color: shellColor,
        metalness: 0.72,
        roughness: 0.22,
      });
      const bodyGeo = new THREE.SphereGeometry(R, 28, 22);
      const body = new THREE.Mesh(bodyGeo, shellMat);
      body.castShadow = true;
      pivot.add(body);

      // 2. Foto nítida sin distorsión en una lente circular abombada (+Z)
      const tex = loader.load(mem.thumb);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;

      const photoRadius = R * 0.82;
      const photoGeo = createDomedDiscGeometry(photoRadius, R * 0.47, 32);
      const photoMat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.32,
        metalness: 0.0,
        emissive: 0xffffff,
        emissiveMap: tex,
        emissiveIntensity: 0.2, // mantiene los rostros nítidos y naturales incluso en sombra
      });
      const photoDisc = new THREE.Mesh(photoGeo, photoMat);
      photoDisc.position.z = R * 0.58;
      pivot.add(photoDisc);

      // 3. Aro dorado biselado abrazando exactamente el borde de la foto
      const bezelGeo = new THREE.TorusGeometry(photoRadius, R * 0.072, 14, 40);
      const bezel = new THREE.Mesh(bezelGeo, mem.type === 'video' ? diamondBezelMat : goldBezelMat);
      bezel.position.z = R * 0.61;
      pivot.add(bezel);

      // 4. Lente de cristal brillante sutil sobre la foto
      const glassGeo = createDomedDiscGeometry(photoRadius * 0.99, R * 0.495, 24);
      const glassCap = new THREE.Mesh(glassGeo, glassCapMat);
      glassCap.position.z = R * 0.595;
      pivot.add(glassCap);

      // 5. Casquillo dorado estriado superior + arito
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(R * 0.22, R * 0.28, R * 0.24, 14),
        goldBezelMat
      );
      cap.position.set(0, R * 1.0, 0);
      pivot.add(cap);

      const loop = new THREE.Mesh(
        new THREE.TorusGeometry(R * 0.14, R * 0.032, 8, 16),
        goldBezelMat
      );
      loop.position.set(0, R * 1.19, 0);
      pivot.add(loop);

      // Hilo dorado hacia la rama superior interior
      const hanger = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.56, 6), stringMat);
      hanger.position.set(0, R * 1.44, -0.22);
      hanger.rotation.x = -0.68;
      pivot.add(hanger);

      // 6. Distintivo sutil para los 3 recuerdos en video
      if (mem.type === 'video') {
        const badge = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: this.playBadgeTex,
            transparent: true,
            depthWrite: false,
          })
        );
        badge.position.set(R * 0.58, -R * 0.58, R * 0.86);
        badge.scale.set(R * 0.52, R * 0.52, 1);
        pivot.add(badge);
      }

      // 7. Halo suave para hover / estado abierto
      const glow = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.glowTexWarm,
          transparent: true,
          opacity: 0.0,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      glow.position.z = R * 0.35;
      glow.scale.set(R * 3.15, R * 3.15, 1);
      pivot.add(glow);

      // Área invisible amplia para facilitar el clic tanto en PC como en móvil
      const hitGeo = new THREE.SphereGeometry(R * 1.24, 14, 12);
      const hitMat = new THREE.MeshBasicMaterial({ visible: false });
      const hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.userData = { ornamentIndex: idx };
      pivot.add(hitMesh);

      this.scene.add(anchor);
      this.hitMeshes.push(hitMesh);
      this.ornaments.push({
        memory: mem,
        index: idx,
        anchor,
        pivot,
        glow,
        bezel,
        baseRadius: R,
        scale: 1,
        targetScale: 1,
        swayPhase: idx * 0.77,
        swaySpeed: 1.05 + (idx % 5) * 0.14,
      });
    });
  }

  _buildAmbient3DSnow() {
    const rand = seededRandom(777);
    const count = 260;
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (rand() - 0.5) * 26;
      positions[i * 3 + 1] = rand() * 16;
      positions[i * 3 + 2] = (rand() - 0.5) * 26;
      speeds[i] = 0.55 + rand() * 0.9;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.userData.speeds = speeds;

    const mat = new THREE.PointsMaterial({
      color: 0xffffff,
      map: this.glowTexCool,
      size: 0.22,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.treeSnow = new THREE.Points(geo, mat);
    this.scene.add(this.treeSnow);
  }

  setAutoRotate(enabled) {
    this.autoRotate = enabled;
    if (this.controls) {
      this.controls.autoRotate = enabled && !this.isModalOpen && !this.hoveredOrnament;
    }
  }

  setSnowEnabled(enabled) {
    this.snowEnabled = enabled;
    if (this.treeSnow) this.treeSnow.visible = enabled;
  }

  setModalOpen(open) {
    this.isModalOpen = open;
    if (this.controls) {
      this.controls.autoRotate = this.autoRotate && !open && !this.hoveredOrnament;
    }
    if (open) {
      this._clearHover();
    }
  }

  setOpenedIds(idSet) {
    this.openedIds = new Set(idSet);
    this.ornaments.forEach((o) => {
      const opened = this.openedIds.has(o.memory.id);
      if (o.glow && o !== this.hoveredOrnament) {
        o.glow.material.opacity = opened ? 0.22 : 0.0;
      }
    });
  }

  focusOrnament(index) {
    const o = this.ornaments[index];
    if (!o) return;
    const wp = new THREE.Vector3();
    o.anchor.getWorldPosition(wp);
    const dir = new THREE.Vector3(wp.x, 0, wp.z).normalize();
    const targetPos = new THREE.Vector3(
      dir.x * 13.8,
      Math.max(3.6, Math.min(8.6, wp.y + 0.6)),
      dir.z * 13.8
    );
    this.camera.position.lerp(targetPos, 0.55);
    this.controls.update();
  }

  _clearHover() {
    if (this.hoveredOrnament) {
      this.hoveredOrnament.targetScale = 1;
      const isOpened = this.openedIds.has(this.hoveredOrnament.memory.id);
      this.hoveredOrnament.glow.material.opacity = isOpened ? 0.22 : 0.0;
      this.hoveredOrnament = null;
      this.renderer.domElement.style.cursor = 'grab';
      this.controls.autoRotate = this.autoRotate && !this.isModalOpen;
      if (this.callbacks.onHover) this.callbacks.onHover(null, null);
    }
  }

  _pickOrnament(clientX, clientY) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.hitMeshes, false);
    if (hits.length > 0) {
      const idx = hits[0].object.userData.ornamentIndex;
      return this.ornaments[idx] || null;
    }
    return null;
  }

  _bindEvents() {
    const dom = this.renderer.domElement;
    dom.style.cursor = 'grab';

    dom.addEventListener('pointerdown', (e) => {
      this.pointerDownPos = { x: e.clientX, y: e.clientY, t: performance.now() };
      dom.style.cursor = 'grabbing';
    });

    dom.addEventListener('pointermove', (e) => {
      if (this.isModalOpen) return;
      const hit = this._pickOrnament(e.clientX, e.clientY);
      if (hit !== this.hoveredOrnament) {
        if (this.hoveredOrnament) {
          this.hoveredOrnament.targetScale = 1;
          const prevOpen = this.openedIds.has(this.hoveredOrnament.memory.id);
          this.hoveredOrnament.glow.material.opacity = prevOpen ? 0.22 : 0.0;
        }
        this.hoveredOrnament = hit;
        if (hit) {
          hit.targetScale = 1.24;
          hit.glow.material.opacity = 0.72;
          dom.style.cursor = 'pointer';
          this.controls.autoRotate = false;
          if (this.callbacks.onHover) {
            this.callbacks.onHover(hit.memory, { x: e.clientX, y: e.clientY });
          }
        } else {
          dom.style.cursor = 'grab';
          this.controls.autoRotate = this.autoRotate && !this.isModalOpen;
          if (this.callbacks.onHover) this.callbacks.onHover(null, null);
        }
      }
    });

    dom.addEventListener('pointerup', (e) => {
      dom.style.cursor = this.hoveredOrnament ? 'pointer' : 'grab';
      if (this.isModalOpen) return;
      const moved = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      const elapsed = performance.now() - this.pointerDownPos.t;
      if (moved < 8 && elapsed < 600) {
        const hit = this._pickOrnament(e.clientX, e.clientY);
        if (hit && this.callbacks.onSelect) {
          // Proyectar centro exacto de la esfera a coordenadas de pantalla para la ráfaga de copos
          const wp = new THREE.Vector3();
          hit.anchor.getWorldPosition(wp);
          wp.project(this.camera);
          const rect = dom.getBoundingClientRect();
          const sx = (wp.x * 0.5 + 0.5) * rect.width + rect.left;
          const sy = (-wp.y * 0.5 + 0.5) * rect.height + rect.top;
          this.callbacks.onSelect(hit.memory, hit.index, { x: sx, y: sy });
        }
      }
    });

    dom.addEventListener('pointerleave', () => {
      this._clearHover();
    });

    window.addEventListener('resize', () => {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.camera.aspect = w / h;
      this._updateCameraForAspect(w / h, false);
      this.renderer.setSize(w, h);
    }, { passive: true });
  }

  _animate() {
    this.rafId = requestAnimationFrame(() => this._animate());
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const t = this.clock.elapsedTime;

    this.controls.update();

    // Centelleo cálido de las luces
    for (let i = 0; i < this.fairyLights.length; i++) {
      const l = this.fairyLights[i];
      const pulse = 0.62 + 0.38 * Math.sin(t * l.speed + l.phase);
      const sc = l.baseScale * (0.78 + 0.35 * pulse);
      l.glow.scale.set(sc, sc, 1);
      l.glow.material.opacity = 0.45 + 0.52 * pulse;
    }

    // Estrella superior viva
    if (this.starGroup) {
      this.starGroup.rotation.y = Math.sin(t * 0.45) * 0.28;
      const sp = 3.7 + 0.55 * Math.sin(t * 2.1);
      this.starGlow.scale.set(sp, sp, 1);
      this.starGlow.material.opacity = 0.8 + 0.18 * Math.sin(t * 2.6);
    }

    // Balanceo delicado y animación de escala de las esferas
    for (let i = 0; i < this.ornaments.length; i++) {
      const o = this.ornaments[i];
      o.scale += (o.targetScale - o.scale) * Math.min(1, dt * 11);
      o.pivot.scale.setScalar(o.scale);
      o.pivot.rotation.z = Math.sin(t * o.swaySpeed + o.swayPhase) * 0.045;
      if (o === this.hoveredOrnament) {
        o.glow.material.opacity = 0.68 + 0.16 * Math.sin(t * 6);
      }
    }

    // Nieve 3D dentro de la escena
    if (this.treeSnow && this.snowEnabled) {
      const attr = this.treeSnow.geometry.attributes.position;
      const speeds = this.treeSnow.geometry.userData.speeds;
      for (let i = 0; i < attr.count; i++) {
        let y = attr.getY(i) - speeds[i] * dt;
        let x = attr.getX(i) + Math.sin(t * 0.6 + i) * 0.008;
        if (y < 0.05) {
          y = 15.5;
        }
        attr.setXYZ(i, x, y, attr.getZ(i));
      }
      attr.needsUpdate = true;
    }

    this.renderer.render(this.scene, this.camera);
  }
}
