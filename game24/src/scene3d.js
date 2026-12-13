// Three.js r187 Tabletop Card Studio for Game Kartu 24:
// Walnut parlor enclosure with brass sconces & billiard pendant lamp, dramatic warm spotlight + cool rim light,
// casino-striped chips, glazed latte mug, ivory dice, gilded playing cards, brass-bezel dome buzzer & shockwaves.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const SUITS = [
  {
    color: '#11100e',
    draw: (g, cx, cy, s) => {
      g.beginPath();
      g.moveTo(cx, cy - s);
      g.bezierCurveTo(cx + s * 0.8, cy - s * 0.25, cx + s * 1.15, cy + s * 0.45, cx + s * 0.45, cy + s * 0.65);
      g.bezierCurveTo(cx + s * 0.18, cy + s * 0.72, cx + s * 0.06, cy + s * 0.45, cx + s * 0.08, cy + s * 0.65);
      g.lineTo(cx + s * 0.34, cy + s);
      g.lineTo(cx - s * 0.34, cy + s);
      g.lineTo(cx - s * 0.08, cy + s * 0.65);
      g.bezierCurveTo(cx - s * 0.06, cy + s * 0.45, cx - s * 0.18, cy + s * 0.72, cx - s * 0.45, cy + s * 0.65);
      g.bezierCurveTo(cx - s * 1.15, cy + s * 0.45, cx - s * 0.8, cy - s * 0.25, cx, cy - s);
      g.fill();
    },
  },
  {
    color: '#c92319',
    draw: (g, cx, cy, s) => {
      g.beginPath();
      g.moveTo(cx, cy + s * 0.95);
      g.bezierCurveTo(cx - s * 1.15, cy + s * 0.2, cx - s * 1.1, cy - s * 0.85, cx, cy - s * 0.38);
      g.bezierCurveTo(cx + s * 1.1, cy - s * 0.85, cx + s * 1.15, cy + s * 0.2, cx, cy + s * 0.95);
      g.fill();
    },
  },
  {
    color: '#11100e',
    draw: (g, cx, cy, s) => {
      g.beginPath();
      g.arc(cx, cy - s * 0.42, s * 0.38, 0, Math.PI * 2);
      g.arc(cx - s * 0.42, cy + s * 0.12, s * 0.36, 0, Math.PI * 2);
      g.arc(cx + s * 0.42, cy + s * 0.12, s * 0.36, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.moveTo(cx - s * 0.1, cy + s * 0.2);
      g.lineTo(cx + s * 0.1, cy + s * 0.2);
      g.lineTo(cx + s * 0.34, cy + s);
      g.lineTo(cx - s * 0.34, cy + s);
      g.closePath();
      g.fill();
    },
  },
  {
    color: '#c92319',
    draw: (g, cx, cy, s) => {
      g.beginPath();
      g.moveTo(cx, cy - s);
      g.lineTo(cx + s * 0.78, cy);
      g.lineTo(cx, cy + s);
      g.lineTo(cx - s * 0.78, cy);
      g.closePath();
      g.fill();
    },
  },
];

function drawCanvas(w, h, fn) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  fn(c.getContext('2d'), w, h);
  return c;
}

function makeTex(canvas, { repeat = [1, 1], aniso = 4, srgb = true } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = aniso;
  return t;
}

function makeFeltTex(aniso) {
  const c = drawCanvas(512, 512, (g, w, h) => {
    const grd = g.createRadialGradient(w * 0.5, h * 0.5, 40, w * 0.5, h * 0.5, w * 0.65);
    grd.addColorStop(0, '#194e36');
    grd.addColorStop(1, '#0d2b1d');
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
    let seed = 42;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    for (let i = 0; i < 16000; i++) {
      g.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.036)' : 'rgba(0,0,0,0.05)';
      g.fillRect(rnd() * w, rnd() * h, 2, 2);
    }
  });
  return makeTex(c, { repeat: [1, 1], aniso });
}

function makeWoodTex(aniso, base = '#4b2815') {
  const c = drawCanvas(512, 256, (g, w, h) => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    let seed = 19;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    for (let i = 0; i < 110; i++) {
      const y = rnd() * h;
      g.strokeStyle = i % 2 ? 'rgba(20, 9, 4, 0.34)' : 'rgba(148, 92, 50, 0.22)';
      g.lineWidth = 1 + rnd() * 4.5;
      g.beginPath();
      g.moveTo(0, y);
      g.bezierCurveTo(w * 0.33, y + (rnd() - 0.5) * 16, w * 0.66, y + (rnd() - 0.5) * 16, w, y);
      g.stroke();
    }
  });
  return makeTex(c, { repeat: [2, 1], aniso });
}

function makeWallTex(aniso) {
  const c = drawCanvas(512, 512, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, '#120b07');
    grd.addColorStop(1, '#22140c');
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(217, 166, 68, 0.11)';
    g.lineWidth = 3;
    for (let x = 32; x < w; x += 128) {
      g.strokeRect(x, 36, 96, h - 72);
    }
  });
  return makeTex(c, { repeat: [4, 1], aniso });
}

function makeChipTex(baseCol, accentCol, aniso) {
  const c = drawCanvas(256, 256, (g, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    g.fillStyle = baseCol;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      g.save();
      g.translate(cx, cy);
      g.rotate(a);
      g.fillStyle = '#f8f2e2';
      g.fillRect(-13, -128, 26, 28);
      g.restore();
    }
    g.strokeStyle = accentCol;
    g.lineWidth = 5;
    g.setLineDash([10, 8]);
    g.beginPath();
    g.arc(cx, cy, 80, 0, Math.PI * 2);
    g.stroke();
    g.setLineDash([]);
    g.fillStyle = '#f7efe0';
    g.beginPath();
    g.arc(cx, cy, 46, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#1e1a14';
    g.font = 'bold 34px Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('24', cx, cy + 2);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  return t;
}

function makeLatteTex(aniso) {
  const c = drawCanvas(256, 256, (g, w, h) => {
    g.fillStyle = '#2c1509';
    g.fillRect(0, 0, w, h);
    const grd = g.createRadialGradient(w / 2, h / 2, 16, w / 2, h / 2, 118);
    grd.addColorStop(0, '#c89b6b');
    grd.addColorStop(0.6, '#7b4924');
    grd.addColorStop(1, '#261106');
    g.fillStyle = grd;
    g.beginPath();
    g.arc(w / 2, h / 2, 122, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#efe2cd';
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.ellipse(w / 2, h / 2 + (i - 1.5) * 20, 42 - Math.abs(i - 1.5) * 12, 12, 0, 0, Math.PI * 2);
      g.fill();
    }
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  return t;
}

function makeCardBackTex(aniso) {
  const c = drawCanvas(512, 712, (g, w, h) => {
    g.fillStyle = '#fcf8ee';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#192d4a';
    g.fillRect(28, 28, w - 56, h - 56);
    g.strokeStyle = '#e7bd60';
    g.lineWidth = 6;
    g.strokeRect(38, 38, w - 76, h - 76);
    g.strokeStyle = 'rgba(231, 189, 96, 0.28)';
    g.lineWidth = 2;
    for (let y = 52; y < h - 52; y += 28) {
      for (let x = 52; x < w - 52; x += 28) {
        g.beginPath();
        g.moveTo(x, y - 10);
        g.lineTo(x + 10, y);
        g.lineTo(x, y + 10);
        g.lineTo(x - 10, y);
        g.closePath();
        g.stroke();
      }
    }
    g.fillStyle = '#13233b';
    g.beginPath();
    g.arc(w / 2, h / 2, 76, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#efc15e';
    g.lineWidth = 5;
    g.stroke();
    g.fillStyle = '#efc15e';
    g.font = 'bold 64px Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('24', w / 2, h / 2 + 2);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  return t;
}

function makeCardFaceTex(val, suitIdx, aniso) {
  const suit = SUITS[suitIdx % 4];
  const corner = val === 1 ? 'A' : String(val);
  const c = drawCanvas(512, 712, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, '#ffffff');
    grd.addColorStop(1, '#faf6ec');
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);

    // Double gilded hairline frame
    g.strokeStyle = 'rgba(188, 144, 58, 0.75)';
    g.lineWidth = 4;
    g.strokeRect(24, 24, w - 48, h - 48);
    g.strokeStyle = 'rgba(130, 102, 52, 0.25)';
    g.lineWidth = 1.5;
    g.strokeRect(33, 33, w - 66, h - 66);

    // Center watermark suit (very soft so digit stays crisp)
    g.save();
    g.globalAlpha = 0.07;
    g.fillStyle = suit.color;
    suit.draw(g, w / 2, h / 2, 144);
    g.restore();

    // Top-left corner index & suit
    g.fillStyle = suit.color;
    g.font = 'bold 68px Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'top';
    g.fillText(corner, 74, 44);
    suit.draw(g, 74, 142, 22);

    // Bottom-right corner index & suit
    g.save();
    g.translate(w - 74, h - 44);
    g.rotate(Math.PI);
    g.font = 'bold 68px Georgia, serif';
    g.fillText(corner, 0, 0);
    suit.draw(g, 0, 98, 22);
    g.restore();

    // Hero center value
    g.fillStyle = suit.color;
    g.font = val === 10 ? 'bold 218px Georgia, serif' : 'bold 252px Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(String(val), w / 2, h / 2 + (val === 1 ? -14 : 4));

    // Underline bar on 6 and 9 so they are unmistakable
    if (val === 6 || val === 9) {
      g.fillStyle = suit.color;
      g.fillRect(w / 2 - 44, h / 2 + 124, 88, 11);
    }

    if (val === 1) {
      g.fillStyle = 'rgba(195, 152, 64, 0.25)';
      g.fillRect(w / 2 - 86, h / 2 + 132, 172, 42);
      g.fillStyle = '#4c3e29';
      g.font = 'bold 26px "Segoe UI", sans-serif';
      g.fillText('AS = 1', w / 2, h / 2 + 154);
    }
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  return t;
}

function makeSoftDotTex() {
  const c = drawCanvas(64, 64, (g) => {
    const grd = g.createRadialGradient(32, 32, 2, 32, 32, 30);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(0.45, 'rgba(255,255,255,0.45)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeBeamTex() {
  const c = drawCanvas(64, 256, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, 'rgba(255, 224, 156, 0.35)');
    grd.addColorStop(0.6, 'rgba(255, 214, 130, 0.08)');
    grd.addColorStop(1, 'rgba(255, 214, 130, 0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class Table3DScene {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    this.mode = 'setup';
    this.cardsInteractive = false;
    this.buzzerState = 'ready';
    this.isUrgent = false;
    this.reduceMotion = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;

    this.aniso = Math.min(8, this.renderer.capabilities.getMaxAnisotropy() || 4);
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0b0806);
    this.scene.fog = new THREE.FogExp2(0x0b0806, 0.048);

    this.camera = new THREE.PerspectiveCamera(40, 16 / 10, 0.1, 45);
    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this._buildEnv();

    this.softDot = makeSoftDotTex();
    this.cardBackTex = makeCardBackTex(this.aniso);
    this.cardEdgeMat = new THREE.MeshStandardMaterial({ color: 0xdfd4b8, roughness: 0.65, metalness: 0.08 });
    this.cardBackMat = new THREE.MeshStandardMaterial({ map: this.cardBackTex, roughness: 0.44, metalness: 0.1 });

    this.camPosGoal = new THREE.Vector3(0, 4.1, 5.1);
    this.lookGoal = new THREE.Vector3(0, 0.08, -0.15);
    this.curLook = new THREE.Vector3(0, 0.08, -0.15);
    this.pointerNDC = new THREE.Vector2(0, 0);
    this.targetParallax = new THREE.Vector2(0, 0);
    this.curParallax = new THREE.Vector2(0, 0);
    this.trauma = 0;
    this.elapsed = 0;
    this.hoveredCardIdx = -1;
    this.hoveredBuzzer = false;

    this.raycaster = new THREE.Raycaster();
    this.timer = new THREE.Timer();
    this.timer.connect(document);

    this.cards = [];
    this.cardStands = [];
    this.heroCards = [];
    this.particles = [];
    this.rings = [];
    this.dustPoints = null;
    this.dustBase = null;
    this.steamSprites = [];
    this.pendantGroup = null;
    this.errorFlash = 0;
    this.buzzFlash = 0;

    this._buildWorld();
    this._buildHeroCards();
    this._buildBuzzer();
    this._bindEvents();
    this.resize();
    this.setMode('setup');

    Object.assign(window, { renderer: this.renderer, scene: this.scene });
    this.renderer.setAnimationLoop(() => this._tick());
  }

  _buildEnv() {
    const env = new RoomEnvironment();
    if (this.envTex) this.envTex.dispose();
    this.envTex = this.pmrem.fromScene(env, 0.04).texture;
    env.dispose();
    this.scene.environment = this.envTex;
    this.scene.environmentIntensity = 0.26;
  }

  _buildWorld() {
    this.hemiLight = new THREE.HemisphereLight(0xfff4e0, 0x0b1f15, 0.56);
    this.scene.add(this.hemiLight);

    // Natural warm key spotlight angled cleanly onto upright card faces & buzzer
    this.spotLight = new THREE.SpotLight(0xfff1db, 28, 18, Math.PI / 3.8, 0.65, 1.3);
    this.spotLight.position.set(-0.2, 5.2, 2.2);
    this.spotLight.target.position.set(-0.15, 0.25, 0.15);
    this.spotLight.castShadow = true;
    this.spotLight.shadow.mapSize.set(1024, 1024);
    this.spotLight.shadow.bias = -0.0005;
    this.spotLight.shadow.normalBias = 0.02;
    this.scene.add(this.spotLight, this.spotLight.target);

    // Cool moonlight rim backlight for crisp metallic/card edge highlights
    const coolRim = new THREE.DirectionalLight(0x76adff, 1.15);
    coolRim.position.set(-4.8, 3.6, -4.8);
    this.scene.add(coolRim);

    // Warm parlor backdrop sconce fill
    const parlorWash = new THREE.PointLight(0xffb566, 3.8, 12, 1.5);
    parlorWash.position.set(0, 2.3, -4.6);
    this.scene.add(parlorWash);

    this.accentLight = new THREE.PointLight(0xff5238, 0, 7, 1.7);
    this.accentLight.position.set(0, 1.8, 0.5);
    this.scene.add(this.accentLight);

    // Emerald Baize Felt Table Surface
    const feltMat = new THREE.MeshStandardMaterial({
      map: makeFeltTex(this.aniso),
      roughness: 0.9,
      metalness: 0.02,
    });
    const tableTop = new THREE.Mesh(new THREE.PlaneGeometry(11, 7.2), feltMat);
    tableTop.rotation.x = -Math.PI / 2;
    tableTop.receiveShadow = true;
    this.scene.add(tableTop);

    // Double Brass Inlay Oval Court Ring on Felt
    const brassRingMat = new THREE.MeshStandardMaterial({
      color: 0xd9a845,
      roughness: 0.28,
      metalness: 0.84,
      transparent: true,
      opacity: 0.44,
    });
    for (const [rIn, rOut] of [[2.72, 2.755], [2.81, 2.83]]) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(rIn, rOut, 72), brassRingMat);
      ring.rotation.x = -Math.PI / 2;
      ring.scale.set(1.52, 0.88, 1);
      ring.position.set(0, 0.003, -0.04);
      this.scene.add(ring);
    }

    // Polished Mahogany Wood Rails + Brass Corner Plates
    const woodMat = new THREE.MeshPhysicalMaterial({
      map: makeWoodTex(this.aniso),
      roughness: 0.3,
      metalness: 0.06,
      clearcoat: 0.48,
      clearcoatRoughness: 0.24,
    });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xdfa944, roughness: 0.22, metalness: 0.88 });
    const rails = [
      [0, 0.17, -3.28, 10.6, 0.36, 0.52],
      [0, 0.17, 3.28, 10.6, 0.36, 0.52],
      [-5.12, 0.17, 0, 0.52, 0.36, 6.96],
      [5.12, 0.17, 0, 0.52, 0.36, 6.96],
    ];
    for (const [x, y, z, w, h, d] of rails) {
      const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, 0.055), woodMat);
      m.position.set(x, y, z);
      m.castShadow = true;
      m.receiveShadow = true;
      this.scene.add(m);
    }
    for (const [cx, cz] of [[-5.12, -3.28], [5.12, -3.28], [-5.12, 3.28], [5.12, 3.28]]) {
      const plate = new THREE.Mesh(new RoundedBoxGeometry(0.6, 0.39, 0.6, 2, 0.035), brassMat);
      plate.position.set(cx, 0.18, cz);
      this.scene.add(plate);
    }

    // Warm Parlor Wainscoting Wall & Glowing Brass Wall Sconces behind table
    const wall = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 9),
      new THREE.MeshStandardMaterial({ map: makeWallTex(this.aniso), roughness: 0.72, metalness: 0.06 })
    );
    wall.position.set(0, 2.8, -5.6);
    this.scene.add(wall);

    const chairRail = new THREE.Mesh(new THREE.BoxGeometry(24, 0.16, 0.14), woodMat);
    chairRail.position.set(0, 1.45, -5.54);
    this.scene.add(chairRail);

    for (const sx of [-3.4, 3.4]) {
      const sconceBack = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 18), brassMat);
      sconceBack.rotation.x = Math.PI / 2;
      sconceBack.position.set(sx, 2.25, -5.54);
      const shade = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.19, 0.28, 18),
        new THREE.MeshStandardMaterial({ color: 0xffdf9e, emissive: 0xffb347, emissiveIntensity: 1.5, roughness: 0.4 })
      );
      shade.position.set(sx, 2.42, -5.36);
      const glow = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.softDot,
          color: 0xffc870,
          transparent: true,
          opacity: 0.42,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      glow.scale.set(2.2, 2.2, 1);
      glow.position.set(sx, 2.42, -5.28);
      this.scene.add(sconceBack, shade, glow);
    }

    // Overhead Billiard Pendant Lamp Shade + Soft Light Cone
    this.pendantGroup = new THREE.Group();
    this.pendantGroup.position.set(-0.2, 4.1, -1.65);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.4, 8), brassMat);
    cord.position.y = 1.2;
    const shadeCap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.16, 20), brassMat);
    shadeCap.position.y = 0.05;
    const lampShade = new THREE.Mesh(
      new THREE.ConeGeometry(0.86, 0.42, 28, 1, true),
      new THREE.MeshPhysicalMaterial({ color: 0x0f3b26, roughness: 0.22, clearcoat: 0.7, side: THREE.DoubleSide })
    );
    lampShade.position.y = -0.18;
    const shadeRim = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.028, 10, 32), brassMat);
    shadeRim.rotation.x = Math.PI / 2;
    shadeRim.position.y = -0.39;
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 14, 10),
      new THREE.MeshBasicMaterial({ color: 0xffe4ad })
    );
    bulb.position.y = -0.26;
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 2.9, 3.9, 28, 1, true),
      new THREE.MeshBasicMaterial({
        map: makeBeamTex(),
        transparent: true,
        opacity: 0.12,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    beam.position.set(0, -2.25, 1.3);
    beam.rotation.x = 0.34;
    this.pendantGroup.add(cord, shadeCap, lampShade, shadeRim, bulb, beam);
    this.scene.add(this.pendantGroup);

    // 3D Draw Deck inside Brass & Mahogany Shoe (back-left)
    const deck = new THREE.Group();
    deck.position.set(-2.95, 0, -1.68);
    deck.rotation.y = 0.24;
    const shoeBase = new THREE.Mesh(new RoundedBoxGeometry(1.24, 0.07, 1.68, 2, 0.02), woodMat);
    shoeBase.position.y = 0.035;
    shoeBase.castShadow = true;
    shoeBase.receiveShadow = true;
    const shoeRim = new THREE.Mesh(new RoundedBoxGeometry(1.28, 0.04, 1.72, 2, 0.015), brassMat);
    shoeRim.position.y = 0.02;
    const deckBlock = new THREE.Mesh(
      new RoundedBoxGeometry(1.1, 0.24, 1.54, 2, 0.012),
      [this.cardEdgeMat, this.cardEdgeMat, this.cardBackMat, this.cardBackMat, this.cardEdgeMat, this.cardEdgeMat]
    );
    deckBlock.position.y = 0.18;
    deckBlock.castShadow = true;
    deckBlock.receiveShadow = true;
    const topCard = new THREE.Mesh(
      new RoundedBoxGeometry(1.1, 0.02, 1.54, 1, 0.006),
      [this.cardEdgeMat, this.cardEdgeMat, this.cardBackMat, this.cardBackMat, this.cardEdgeMat, this.cardEdgeMat]
    );
    topCard.position.set(0.03, 0.31, -0.02);
    topCard.rotation.y = -0.09;
    topCard.castShadow = true;
    deck.add(shoeRim, shoeBase, deckBlock, topCard);
    this.scene.add(deck);
    this.deckPos = new THREE.Vector3(-2.95, 0.34, -1.68);

    // Casino-Striped Poker Chip Stacks (back-right)
    const chipSpecs = [
      { x: 2.38, z: -1.72, count: 6, col: '#b82e20', accent: '#f3d17a' },
      { x: 2.9, z: -1.56, count: 5, col: '#c7932a', accent: '#fff4d2' },
      { x: 2.62, z: -1.25, count: 4, col: '#1f6140', accent: '#f3d17a' },
    ];
    for (const sp of chipSpecs) {
      const chipTopMat = new THREE.MeshPhysicalMaterial({
        map: makeChipTex(sp.col, sp.accent, this.aniso),
        roughness: 0.28,
        metalness: 0.14,
        clearcoat: 0.35,
      });
      const chipSideMat = new THREE.MeshStandardMaterial({ color: sp.col, roughness: 0.35, metalness: 0.14 });
      for (let ci = 0; ci < sp.count; ci++) {
        const chip = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 24), [chipSideMat, chipTopMat, chipTopMat]);
        chip.position.set(sp.x + Math.sin(ci * 2.1) * 0.012, 0.02 + ci * 0.042, sp.z + Math.cos(ci * 1.7) * 0.01);
        chip.rotation.y = ci * 0.45;
        chip.castShadow = true;
        chip.receiveShadow = true;
        this.scene.add(chip);
      }
    }

    // Glazed Ceramic Coffee Mug with Latte Art & Coaster (far-left)
    const mug = new THREE.Group();
    mug.position.set(-3.82, 0, -0.25);
    const coaster = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.46, 0.035, 24), woodMat);
    coaster.position.y = 0.018;
    const coasterRim = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.012, 8, 28), brassMat);
    coasterRim.rotation.x = Math.PI / 2;
    coasterRim.position.y = 0.036;
    const mugMat = new THREE.MeshPhysicalMaterial({
      color: 0xd6643a,
      roughness: 0.14,
      metalness: 0.04,
      clearcoat: 0.92,
      clearcoatRoughness: 0.08,
    });
    const mugBody = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.48, 24), mugMat);
    mugBody.position.y = 0.26;
    mugBody.castShadow = true;
    const mugHandle = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.038, 10, 18, Math.PI), mugMat);
    mugHandle.position.set(0.26, 0.27, 0);
    mugHandle.rotation.z = -Math.PI / 2;
    const coffee = new THREE.Mesh(
      new THREE.CircleGeometry(0.24, 24),
      new THREE.MeshStandardMaterial({ map: makeLatteTex(this.aniso), roughness: 0.18 })
    );
    coffee.rotation.x = -Math.PI / 2;
    coffee.position.y = 0.495;
    mug.add(coaster, coasterRim, mugBody, mugHandle, coffee);
    for (let i = 0; i < 3; i++) {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: this.softDot, color: 0xf7efe2, transparent: true, opacity: 0.24, depthWrite: false })
      );
      sp.scale.set(0.44, 0.44, 1);
      sp.position.set(0, 0.65 + i * 0.2, 0);
      mug.add(sp);
      this.steamSprites.push({ sprite: sp, phase: i * 1.3 });
    }
    this.scene.add(mug);

    // Pair of Ivory Tabletop Dice (front-left baize corner)
    const dieMat = new THREE.MeshPhysicalMaterial({ color: 0xf9f3e3, roughness: 0.24, clearcoat: 0.6 });
    const pipMat = new THREE.MeshStandardMaterial({ color: 0x1d1a14, roughness: 0.5 });
    for (const d of [[-3.38, 1.35, 0.35], [-2.95, 1.58, -0.52]]) {
      const die = new THREE.Group();
      die.position.set(d[0], 0.11, d[1]);
      die.rotation.y = d[2];
      const box = new THREE.Mesh(new RoundedBoxGeometry(0.21, 0.21, 0.21, 2, 0.03), dieMat);
      box.castShadow = true;
      box.receiveShadow = true;
      die.add(box);
      for (const [px, pz] of [[-0.048, -0.048], [0.048, 0.048], [0, 0]]) {
        const pip = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.01, 10), pipMat);
        pip.position.set(px, 0.106, pz);
        die.add(pip);
      }
      this.scene.add(die);
    }

    // 4 Angled Walnut & Brushed-Brass Tabletop Card Easel Stands (hold cards upright facing players)
    const standXs = [-2.22, -1.04, 0.14, 1.32];
    const standRots = [0.06, 0.02, -0.02, -0.06];
    for (let i = 0; i < 4; i++) {
      const sg = new THREE.Group();
      const sz = 0.24 + (i === 1 || i === 2 ? -0.06 : 0.04);
      sg.position.set(standXs[i], 0, sz);
      sg.rotation.y = standRots[i];
      const base = new THREE.Mesh(new RoundedBoxGeometry(1.06, 0.08, 0.48, 2, 0.02), woodMat);
      base.position.set(0, 0.04, 0.08);
      base.castShadow = true;
      base.receiveShadow = true;
      const brassLip = new THREE.Mesh(new RoundedBoxGeometry(1.08, 0.065, 0.055, 2, 0.015), brassMat);
      brassLip.position.set(0, 0.075, 0.28);
      brassLip.castShadow = true;
      const backProp = new THREE.Mesh(new RoundedBoxGeometry(0.68, 0.28, 0.06, 2, 0.015), woodMat);
      backProp.position.set(0, 0.17, -0.09);
      backProp.rotation.x = -0.35;
      backProp.castShadow = true;
      sg.add(base, brassLip, backProp);
      this.scene.add(sg);
      this.cardStands.push(sg);
    }

    // Floating Warm Golden Dust Motes (kept outside the central card digits area)
    const dCount = 42;
    const dPos = new Float32Array(dCount * 3);
    this.dustBase = [];
    for (let i = 0; i < dCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (2.35 + Math.random() * 1.9);
      const y = 0.55 + Math.random() * 2.1;
      const z = -2.2 + Math.random() * 3.4;
      dPos[i * 3] = x;
      dPos[i * 3 + 1] = y;
      dPos[i * 3 + 2] = z;
      this.dustBase.push({ x, y, z, ph: Math.random() * 6.28 });
    }
    const dGeo = new THREE.BufferGeometry();
    dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
    this.dustPoints = new THREE.Points(
      dGeo,
      new THREE.PointsMaterial({
        map: this.softDot,
        color: 0xffdf9e,
        size: 0.065,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    this.scene.add(this.dustPoints);
  }

  _createCardMesh(val, suitIdx) {
    const faceTex = makeCardFaceTex(val, suitIdx, this.aniso);
    const faceMat = new THREE.MeshStandardMaterial({
      map: faceTex,
      roughness: 0.78,
      metalness: 0.0,
    });
    const geo = new RoundedBoxGeometry(1.04, 0.026, 1.46, 2, 0.008);
    const mesh = new THREE.Mesh(geo, [
      this.cardEdgeMat,
      this.cardEdgeMat,
      faceMat,
      this.cardBackMat,
      this.cardEdgeMat,
      this.cardEdgeMat,
    ]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  _buildHeroCards() {
    this.heroGroup = new THREE.Group();
    const c2 = this._createCardMesh(2, 0);
    c2.position.set(0.68, 0.03, -0.18);
    c2.rotation.y = 0.2;
    const c4 = this._createCardMesh(4, 1);
    c4.position.set(1.48, 0.06, 0.06);
    c4.rotation.y = -0.15;
    this.heroGroup.add(c2, c4);
    this.heroCards = [c2, c4];
    this.scene.add(this.heroGroup);
  }

  _buildBuzzer() {
    this.buzzerGroup = new THREE.Group();
    this.buzzerGroup.position.set(2.85, 0, 0.45);

    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(0.84, 0.96, 0.24, 36),
      new THREE.MeshPhysicalMaterial({ color: 0x3b2113, roughness: 0.3, metalness: 0.12, clearcoat: 0.4 })
    );
    plinth.position.y = 0.12;
    plinth.castShadow = true;
    plinth.receiveShadow = true;

    const bezel = new THREE.Mesh(
      new THREE.TorusGeometry(0.76, 0.09, 18, 44),
      new THREE.MeshStandardMaterial({ color: 0xe3b149, roughness: 0.18, metalness: 0.9 })
    );
    bezel.rotation.x = Math.PI / 2;
    bezel.position.y = 0.24;
    bezel.castShadow = true;

    // Subtle pulsing halo ring on felt around the buzzer base
    this.buzzerHaloMat = new THREE.MeshBasicMaterial({
      color: 0xff6b4a,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    this.buzzerHalo = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.07, 48), this.buzzerHaloMat);
    this.buzzerHalo.rotation.x = -Math.PI / 2;
    this.buzzerHalo.position.y = 0.008;

    this.domeMat = new THREE.MeshPhysicalMaterial({
      color: 0xe0321e,
      emissive: 0x4d0b04,
      emissiveIntensity: 0.55,
      roughness: 0.1,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    });
    const domeGeo = new THREE.SphereGeometry(0.68, 36, 22, 0, Math.PI * 2, 0, Math.PI * 0.52);
    this.domeMesh = new THREE.Mesh(domeGeo, this.domeMat);
    this.domeMesh.scale.set(1, 0.56, 1);
    this.domeMesh.position.y = 0.21;
    this.domeMesh.castShadow = true;
    this.domeMesh.userData.isBuzzer = true;

    this.buzzerLight = new THREE.PointLight(0xff5a3d, 1.15, 3.6, 1.7);
    this.buzzerLight.position.set(0, 0.72, 0);

    this.buzzerGroup.add(plinth, bezel, this.buzzerHalo, this.domeMesh, this.buzzerLight);
    this.scene.add(this.buzzerGroup);
  }

  _disposeRoundCards() {
    for (const c of this.cards) {
      this.scene.remove(c.mesh);
      c.mesh.geometry.dispose();
      const faceMat = c.mesh.material[2];
      if (faceMat.map) faceMat.map.dispose();
      faceMat.dispose();
    }
    this.cards = [];
  }

  dealCards(values) {
    this._disposeRoundCards();
    this.hoveredCardIdx = -1;
    const xs = [-2.22, -1.04, 0.14, 1.32];
    const rots = [0.06, 0.02, -0.02, -0.06];
    this.cards = values.map((val, i) => {
      const mesh = this._createCardMesh(val, i);
      mesh.userData.cardIdx = i;
      mesh.userData.cardVal = val;
      mesh.position.copy(this.deckPos);
      mesh.rotation.set(0, 0.24, Math.PI);
      this.scene.add(mesh);
      return {
        mesh,
        val,
        idx: i,
        used: false,
        targetX: xs[i],
        targetZ: 0.24 + (i === 1 || i === 2 ? -0.06 : 0.04),
        targetRotY: rots[i],
        animT: -i * 0.11,
        hopT: -1,
        hoverT: 0,
        dimT: 0,
      };
    });
  }

  setCardUsed(usedFlags) {
    for (let i = 0; i < this.cards.length; i++) {
      this.cards[i].used = Boolean(usedFlags[i]);
    }
  }

  setCardsInteractive(val) {
    this.cardsInteractive = Boolean(val);
    if (!val) this.hoveredCardIdx = -1;
    this._updateCursor();
  }

  setUrgency(urgent) {
    this.isUrgent = Boolean(urgent);
  }

  pulseRemotePress() {
    if (this.reduceMotion) return;
    this.buzzFlash = 0.85;
    this._spawnSparks(new THREE.Vector3(2.85, 0.46, 0.45), 22, 0x62f29d);
    this._spawnWaveRing(new THREE.Vector3(2.85, 0.02, 0.45), 0x62f29d);
  }

  setBuzzerState(state) {
    this.buzzerState = state;
    if (state === 'ready') {
      this.domeMat.color.setHex(0xe0321e);
      this.domeMat.emissive.setHex(0x4d0b04);
      this.buzzerLight.color.setHex(0xff5a3d);
      this.buzzerLight.intensity = 1.2;
      this.buzzerHaloMat.color.setHex(0xff6b4a);
    } else if (state === 'pressed') {
      this.domeMat.color.setHex(0x27a35a);
      this.domeMat.emissive.setHex(0x0c4222);
      this.buzzerLight.color.setHex(0x52eb94);
      this.buzzerLight.intensity = 1.9;
      this.buzzerHaloMat.color.setHex(0x52eb94);
      this._spawnSparks(new THREE.Vector3(2.85, 0.45, 0.45), 32, 0xffd56b);
      this._spawnWaveRing(new THREE.Vector3(2.85, 0.02, 0.45), 0x52eb94);
    } else if (state === 'disabled') {
      this.domeMat.color.setHex(0x46504b);
      this.domeMat.emissive.setHex(0x0d1210);
      this.buzzerLight.intensity = 0;
    } else if (state === 'hidden') {
      this.domeMat.color.setHex(0x9b2c1e);
      this.domeMat.emissive.setHex(0x280603);
      this.buzzerLight.color.setHex(0xff8e5a);
      this.buzzerLight.intensity = 0.55;
      this.buzzerHaloMat.color.setHex(0xdba842);
    }
    this._updateCursor();
  }

  setMode(mode) {
    this.mode = mode;
    const isSetup = mode === 'setup';
    this.heroGroup.visible = isSetup;
    for (const c of this.cards) c.mesh.visible = !isSetup;
    for (const s of this.cardStands) s.visible = !isSetup;
    this.renderer.shadowMap.needsUpdate = true;
    this._updateCameraGoals();
    this._updateCursor();
  }

  _updateCameraGoals() {
    const aspect = this.camera.aspect || 1.6;
    const isMobile = aspect < 0.85;

    if (this.mode === 'setup') {
      if (isMobile) {
        this.camPosGoal.set(1.25, 4.7, 5.5);
        this.lookGoal.set(1.05, 0.1, -0.1);
      } else {
        this.camPosGoal.set(-0.72, 4.1, 4.95);
        this.lookGoal.set(-0.12, 0.12, -0.2);
      }
    } else if (this.mode === 'buzz') {
      if (isMobile) {
        this.camPosGoal.set(-0.2, 6.0, 5.4);
        this.lookGoal.set(-0.2, 0.2, 0.45);
      } else {
        this.camPosGoal.set(0.16, 4.15, 5.28);
        this.lookGoal.set(0.16, 0.22, -0.14);
      }
    } else if (this.mode === 'panel') {
      if (isMobile) {
        this.camPosGoal.set(-0.4, 5.8, 5.1);
        this.lookGoal.set(-0.4, 0.2, 1.45);
      } else {
        this.camPosGoal.set(0.84, 4.55, 5.55);
        this.lookGoal.set(0.84, 0.2, -0.06);
      }
    } else {
      this.camPosGoal.set(0, 4.35, 5.2);
      this.lookGoal.set(0, 0.2, -0.15);
    }
  }

  celebrate() {
    this._spawnSparks(new THREE.Vector3(-0.6, 0.6, 0.2), 48, 0xffd56b);
    this._spawnWaveRing(new THREE.Vector3(-0.5, 0.02, 0.2), 0xffd56b);
    for (let i = 0; i < this.cards.length; i++) {
      this.cards[i].hopT = -i * 0.07;
    }
  }

  shakeError() {
    if (!this.reduceMotion) this.trauma = Math.min(1, this.trauma + 0.55);
    this.errorFlash = 0.65;
  }

  _spawnWaveRing(origin, colorHex = 0xffd56b) {
    if (this.reduceMotion) return;
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.78, 42), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.copy(origin);
    this.scene.add(mesh);
    this.rings.push({ mesh, mat, age: 0, life: 0.62 });
  }

  _spawnSparks(origin, count = 28, colorHex = 0xffd56b) {
    if (this.reduceMotion) return;
    const pos = new Float32Array(count * 3);
    const vel = [];
    for (let i = 0; i < count; i++) {
      pos[i * 3] = origin.x;
      pos[i * 3 + 1] = origin.y;
      pos[i * 3 + 2] = origin.z;
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const sp = 1.2 + Math.random() * 2.4;
      vel.push(new THREE.Vector3(Math.cos(a) * sp, 1.9 + Math.random() * 2.2, Math.sin(a) * sp));
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      map: this.softDot,
      color: colorHex,
      size: 0.24,
      transparent: true,
      opacity: 1,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const points = new THREE.Points(geo, mat);
    this.scene.add(points);
    this.particles.push({ points, vel, age: 0, life: 0.85 });
  }

  _bindEvents() {
    const c = this.canvas;
    this._onMove = (e) => {
      const rect = c.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      this.pointerNDC.set(nx, ny);
      this.targetParallax.set(THREE.MathUtils.clamp(nx, -1, 1), THREE.MathUtils.clamp(ny, -1, 1));
      this._updateHover();
    };
    this._onDown = (e) => {
      const rect = c.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      this.pointerNDC.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -(((e.clientY - rect.top) / rect.height) * 2 - 1));
      this.raycaster.setFromCamera(this.pointerNDC, this.camera);

      if (this.mode === 'buzz' && this.buzzerState === 'ready') {
        const hitB = this.raycaster.intersectObject(this.domeMesh, false);
        if (hitB.length > 0 && this.callbacks.onBuzzerClick) {
          this.callbacks.onBuzzerClick();
          return;
        }
      }
      if (this.cardsInteractive) {
        const meshes = this.cards.map((k) => k.mesh);
        const hits = this.raycaster.intersectObjects(meshes, false);
        if (hits.length > 0) {
          const idx = hits[0].object.userData.cardIdx;
          const card = this.cards[idx];
          if (card && !card.used && this.callbacks.onCardClick) {
            this.callbacks.onCardClick(card.val, idx);
          }
        }
      }
    };
    this._onResize = () => this.resize();
    this._onContextLost = (e) => e.preventDefault();
    this._onContextRestored = () => this._buildEnv();

    c.addEventListener('pointermove', this._onMove);
    c.addEventListener('pointerdown', this._onDown);
    c.addEventListener('webglcontextlost', this._onContextLost);
    c.addEventListener('webglcontextrestored', this._onContextRestored);
    window.addEventListener('resize', this._onResize);
  }

  _updateHover() {
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    this.hoveredBuzzer = false;
    this.hoveredCardIdx = -1;
    if (this.mode === 'buzz' && this.buzzerState === 'ready') {
      this.hoveredBuzzer = this.raycaster.intersectObject(this.domeMesh, false).length > 0;
    } else if (this.cardsInteractive) {
      const hits = this.raycaster.intersectObjects(this.cards.map((k) => k.mesh), false);
      if (hits.length > 0) {
        const idx = hits[0].object.userData.cardIdx;
        if (!this.cards[idx]?.used) this.hoveredCardIdx = idx;
      }
    }
    this._updateCursor();
  }

  _updateCursor() {
    this.canvas.style.cursor = this.hoveredBuzzer || this.hoveredCardIdx !== -1 ? 'pointer' : 'default';
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
    this._updateCameraGoals();
  }

  _tick() {
    this.timer.update();
    const dt = Math.min(0.1, Math.max(0, this.timer.getDelta()));
    this.elapsed += dt;

    // Camera ease + pointer parallax + trauma shake (dt-independent exponential damping)
    const pk = 1 - Math.exp(-10.5 * dt);
    const ck = 1 - Math.exp(-6.2 * dt);
    this.curParallax.lerp(this.reduceMotion ? new THREE.Vector2(0, 0) : this.targetParallax, pk);
    const px = this.curParallax.x * 0.16;
    const py = this.curParallax.y * 0.09;

    let sx = 0;
    let sy = 0;
    if (this.trauma > 0 && !this.reduceMotion) {
      this.trauma = Math.max(0, this.trauma - 2.4 * dt);
      const mag = this.trauma * this.trauma * 0.18;
      sx = Math.sin(this.elapsed * 44) * mag;
      sy = Math.cos(this.elapsed * 52) * mag * 0.6;
    }

    const wantPos = new THREE.Vector3(this.camPosGoal.x + px + sx, this.camPosGoal.y + py + sy, this.camPosGoal.z);
    this.camera.position.lerp(wantPos, ck);
    this.curLook.lerp(this.lookGoal, ck);
    this.camera.lookAt(this.curLook.x + sx * 0.4, this.curLook.y + sy * 0.4, this.curLook.z);

    // Subtle pendant sway
    if (this.pendantGroup && !this.reduceMotion) {
      this.pendantGroup.rotation.z = Math.sin(this.elapsed * 0.75) * 0.015;
      this.pendantGroup.rotation.x = Math.cos(this.elapsed * 0.58) * 0.009;
    }

    // Error & urgency lighting
    if (this.errorFlash > 0) {
      this.errorFlash = Math.max(0, this.errorFlash - dt * 1.6);
      this.accentLight.color.setHex(0xff4228);
      this.accentLight.intensity = this.errorFlash * 5.2;
    } else if (this.isUrgent && !this.reduceMotion) {
      this.accentLight.color.setHex(0xff5228);
      this.accentLight.intensity = 1.2 + Math.sin(this.elapsed * 6.5) * 0.9;
    } else {
      this.accentLight.intensity = THREE.MathUtils.lerp(this.accentLight.intensity, 0, 1 - Math.exp(-6 * dt));
    }

    if (this.buzzFlash > 0) {
      this.buzzFlash = Math.max(0, this.buzzFlash - dt * 2.2);
    }

    // Animate Buzzer visibility, breathing glow & press travel
    let shadowDirty = false;
    const buzzVisible = this.mode === 'setup' || this.mode === 'buzz';
    const wantBuzzY = buzzVisible ? 0 : -1.1;
    const prevBuzzY = this.buzzerGroup.position.y;
    this.buzzerGroup.position.y = THREE.MathUtils.lerp(prevBuzzY, wantBuzzY, 1 - Math.exp(-9 * dt));
    const wantDomeY = this.buzzerState === 'pressed' ? 0.12 : this.hoveredBuzzer ? 0.23 : 0.21;
    const prevDomeY = this.domeMesh.position.y;
    this.domeMesh.position.y = THREE.MathUtils.lerp(prevDomeY, wantDomeY, 1 - Math.exp(-16 * dt));
    if (Math.abs(this.buzzerGroup.position.y - prevBuzzY) > 0.002 || Math.abs(this.domeMesh.position.y - prevDomeY) > 0.002) {
      shadowDirty = true;
    }

    if (!this.reduceMotion && this.buzzerState !== 'disabled') {
      const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 3.4);
      this.domeMat.emissiveIntensity = (this.buzzerState === 'pressed' ? 0.65 : 0.45 + pulse * 0.35) + this.buzzFlash * 0.8;
      this.buzzerHaloMat.opacity = this.buzzerState === 'hidden' ? 0.14 + this.buzzFlash * 0.5 : 0.18 + pulse * 0.24;
      const haloScale = 1 + pulse * 0.06;
      this.buzzerHalo.scale.set(haloScale, haloScale, 1);
    }

    // Gentle hover drift on setup hero cards
    if (this.heroGroup.visible && !this.reduceMotion) {
      this.heroCards[0].position.y = 0.03 + Math.sin(this.elapsed * 1.8) * 0.015;
      this.heroCards[1].position.y = 0.06 + Math.sin(this.elapsed * 1.8 + 1.2) * 0.015;
    }

    // Animate dealt playing cards (quintic arc fly-in -> smooth damped hover & dim fade)
    const hk = 1 - Math.exp(-14 * dt);
    const dk = 1 - Math.exp(-10 * dt);
    for (let i = 0; i < this.cards.length; i++) {
      const c = this.cards[i];
      if (c.animT < 1) {
        c.animT = Math.min(1, c.animT + dt * 2.0);
      }
      const u = Math.max(0, c.animT);
      const ease = 1 - Math.pow(1 - u, 4);
      const x = THREE.MathUtils.lerp(this.deckPos.x, c.targetX, ease);
      const z = THREE.MathUtils.lerp(this.deckPos.z, c.targetZ, ease);
      let y = THREE.MathUtils.lerp(this.deckPos.y, 0.44, ease) + Math.sin(ease * Math.PI) * 0.72;
      const rotZ = THREE.MathUtils.lerp(Math.PI, 0, ease);
      const rotY = THREE.MathUtils.lerp(0.24, c.targetRotY, ease);

      if (c.hopT >= 0 && c.hopT < 1) {
        c.hopT = Math.min(1, c.hopT + dt * 2.1);
        if (c.hopT > 0) y += Math.sin(c.hopT * Math.PI) * 0.34;
      } else if (c.hopT < 0) {
        c.hopT = Math.min(0, c.hopT + dt * 2.1);
      }

      const wantHover = i === this.hoveredCardIdx ? 1 : 0;
      const wantDim = c.used ? 1 : 0;
      c.hoverT += (wantHover - c.hoverT) * hk;
      c.dimT += (wantDim - c.dimT) * dk;

      const hoverLift = c.hoverT * 0.14 - c.dimT * 0.025;
      const faceMat = c.mesh.material[2];
      const shade = 1 - c.dimT * 0.48;
      faceMat.color.setRGB(shade, shade * 0.98, shade * 0.94);

      const standTiltX = 0.56 * ease;
      const targetRotX = ease < 0.99 ? standTiltX : 0.56 - c.hoverT * 0.14;
      c.mesh.position.set(x, y + hoverLift, z);
      c.mesh.rotation.x += (targetRotX - c.mesh.rotation.x) * hk;
      if (c.animT < 1 || c.hopT >= 0 || Math.abs(wantHover - c.hoverT) > 0.003) {
        shadowDirty = true;
      }
      c.mesh.rotation.y = rotY;
      c.mesh.rotation.z = rotZ;
    }

    if (shadowDirty) {
      this.renderer.shadowMap.needsUpdate = true;
    }

    // Dust & steam motion
    if (this.dustPoints && this.dustBase && !this.reduceMotion) {
      const attr = this.dustPoints.geometry.getAttribute('position');
      for (let i = 0; i < this.dustBase.length; i++) {
        const b = this.dustBase[i];
        attr.array[i * 3] = b.x + Math.sin(this.elapsed * 0.4 + b.ph) * 0.18;
        attr.array[i * 3 + 1] = b.y + Math.cos(this.elapsed * 0.55 + b.ph) * 0.1;
      }
      attr.needsUpdate = true;
    }
    for (const s of this.steamSprites) {
      const cyc = (this.elapsed * 0.38 + s.phase) % 1;
      s.sprite.position.y = 0.58 + cyc * 0.55;
      s.sprite.position.x = Math.sin(this.elapsed * 1.4 + s.phase) * 0.05;
      s.sprite.material.opacity = Math.sin(cyc * Math.PI) * 0.24;
    }

    // Shockwave rings
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.age += dt;
      if (r.age >= r.life) {
        this.scene.remove(r.mesh);
        r.mesh.geometry.dispose();
        r.mat.dispose();
        this.rings.splice(i, 1);
        continue;
      }
      const p = r.age / r.life;
      const sc = 1 + p * 2.4;
      r.mesh.scale.set(sc, sc, 1);
      r.mat.opacity = (1 - p) * 0.75;
    }

    // Spark particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        this.scene.remove(p.points);
        p.points.geometry.dispose();
        p.points.material.dispose();
        this.particles.splice(i, 1);
        continue;
      }
      const attr = p.points.geometry.getAttribute('position');
      for (let j = 0; j < p.vel.length; j++) {
        p.vel[j].y -= 4.2 * dt;
        attr.array[j * 3] += p.vel[j].x * dt;
        attr.array[j * 3 + 1] += p.vel[j].y * dt;
        attr.array[j * 3 + 2] += p.vel[j].z * dt;
      }
      attr.needsUpdate = true;
      p.points.material.opacity = 1 - p.age / p.life;
    }

    this.renderer.render(this.scene, this.camera);
  }
}
