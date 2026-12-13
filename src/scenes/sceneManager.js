// Three.js r187 Cozy Illustrated Diorama Engine:
// Stepped cel/toon shading, Screen-space Normal Sobel Ink Outlines, split-tone grading,
// IBL, PCF shadows, adaptive post-processing, fly-in camera, damped parallax, trauma shake, 56px hit-assist.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { softDot, toonGradient } from '../textures.js';

export const STYLE_UNIFORMS = {
  uRimColor: { value: new THREE.Color(0xffd28a) },
  uRimStrength: { value: 0.34 },
  uShadowTint: { value: new THREE.Color(0x7a88b8) },
  uShadowLift: { value: 0.22 },
};

let _sharedGradient = null;
export function getSharedGradient() {
  if (!_sharedGradient) _sharedGradient = toonGradient(4);
  return _sharedGradient;
}

export function toonMat(opts = {}) {
  const { noRim = false, ...matOpts } = opts;
  const mat = new THREE.MeshToonMaterial({
    gradientMap: getSharedGradient(),
    ...matOpts,
  });
  if (!noRim) {
    mat.customProgramCacheKey = () => 'stylized-toon-v1';
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uRimColor = STYLE_UNIFORMS.uRimColor;
      shader.uniforms.uRimStrength = STYLE_UNIFORMS.uRimStrength;
      shader.uniforms.uShadowTint = STYLE_UNIFORMS.uShadowTint;
      shader.uniforms.uShadowLift = STYLE_UNIFORMS.uShadowLift;
      shader.fragmentShader = shader.fragmentShader
        .replace(
          'void main() {',
          `uniform vec3 uRimColor;
uniform float uRimStrength;
uniform vec3 uShadowTint;
uniform float uShadowLift;
void main() {`
        )
        .replace(
          'vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;',
          `float directLum = clamp(dot(reflectedLight.directDiffuse, vec3(0.299, 0.587, 0.114)) * 1.45, 0.0, 1.0);
vec3 tintedIndirect = mix(reflectedLight.indirectDiffuse * mix(vec3(1.0), uShadowTint * 1.35, uShadowLift), reflectedLight.indirectDiffuse, directLum);
vec3 viewDir = normalize(vViewPosition);
float rimRaw = 1.0 - clamp(dot(normalize(normal), viewDir), 0.0, 1.0);
float rimStep = smoothstep(0.46, 0.78, pow(rimRaw, 2.2));
vec3 rimGlow = uRimColor * rimStep * uRimStrength * (0.35 + 0.65 * directLum);
vec3 outgoingLight = reflectedLight.directDiffuse + tintedIndirect + rimGlow + totalEmissiveRadiance;`
        );
    };
  }
  return mat;
}

const OutlineGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    tNormal: { value: null },
    tDepth: { value: null },
    uTexel: { value: new THREE.Vector2(1 / 1280, 1 / 800) },
    uNear: { value: 0.1 },
    uFar: { value: 80.0 },
    uInkColor: { value: new THREE.Color(0x1b1522) },
    uInkStrength: { value: 0.48 },
    uGradeWarm: { value: new THREE.Vector3(1.05, 1.01, 0.95) },
    uGradeCool: { value: new THREE.Vector3(0.93, 0.96, 1.06) },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform sampler2D tNormal;
    uniform sampler2D tDepth;
    uniform vec2 uTexel;
    uniform float uNear;
    uniform float uFar;
    uniform vec3 uInkColor;
    uniform float uInkStrength;
    uniform vec3 uGradeWarm;
    uniform vec3 uGradeCool;
    varying vec2 vUv;

    float linearDepth(float d) {
      float z = d * 2.0 - 1.0;
      return (2.0 * uNear * uFar) / (uFar + uNear - z * (uFar - uNear));
    }

    void main() {
      vec4 base = texture2D(tDiffuse, vUv);
      vec3 nTL = texture2D(tNormal, vUv + vec2(-uTexel.x,  uTexel.y)).rgb;
      vec3 nTC = texture2D(tNormal, vUv + vec2(0.0,       uTexel.y)).rgb;
      vec3 nTR = texture2D(tNormal, vUv + vec2( uTexel.x,  uTexel.y)).rgb;
      vec3 nML = texture2D(tNormal, vUv + vec2(-uTexel.x,  0.0)).rgb;
      vec3 nMR = texture2D(tNormal, vUv + vec2( uTexel.x,  0.0)).rgb;
      vec3 nBL = texture2D(tNormal, vUv + vec2(-uTexel.x, -uTexel.y)).rgb;
      vec3 nBC = texture2D(tNormal, vUv + vec2(0.0,      -uTexel.y)).rgb;
      vec3 nBR = texture2D(tNormal, vUv + vec2( uTexel.x, -uTexel.y)).rgb;

      vec3 gx = -nTL - 2.0 * nML - nBL + nTR + 2.0 * nMR + nBR;
      vec3 gy = -nTL - 2.0 * nTC - nTR + nBL + 2.0 * nBC + nBR;
      float normalEdge = length(gx) + length(gy);

      float dC = linearDepth(texture2D(tDepth, vUv).r);
      float dL = linearDepth(texture2D(tDepth, vUv + vec2(-uTexel.x, 0.0)).r);
      float dR = linearDepth(texture2D(tDepth, vUv + vec2( uTexel.x, 0.0)).r);
      float dT = linearDepth(texture2D(tDepth, vUv + vec2(0.0,  uTexel.y)).r);
      float dB = linearDepth(texture2D(tDepth, vUv + vec2(0.0, -uTexel.y)).r);
      float depthEdge = (abs(dL - dR) + abs(dT - dB)) / max(0.5, dC * 0.22);

      float distFade = 1.0 - smoothstep(6.5, 16.5, dC);
      float edge = max(smoothstep(0.32, 0.82, normalEdge), smoothstep(0.42, 1.05, depthEdge));
      float ink = edge * distFade * uInkStrength;

      // Subtle S-curve filmic contrast + warm/cool split-tone + micro illustration grain
      float lum = dot(base.rgb, vec3(0.299, 0.587, 0.114));
      vec3 sCurve = mix(base.rgb, smoothstep(0.0, 1.0, base.rgb), 0.16);
      vec3 graded = mix(sCurve * uGradeCool, sCurve * uGradeWarm, smoothstep(0.14, 0.80, lum));
      float grain = (fract(sin(dot(vUv * 1200.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.015;
      graded += grain;

      vec3 finalCol = clamp(mix(graded, uInkColor, ink), 0.0, 1.0);
      gl_FragColor = vec4(finalCol, base.a);
    }
  `,
};

export function createGlowSprite({ color = 0xffd88c, size = 0.22, opacity = 0.48 } = {}) {
  const glowTex = new THREE.CanvasTexture(softDot(64));
  glowTex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: glowTex,
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(size, size, 1);
  sprite.userData.noOutline = true;
  sprite.raycast = () => {};
  return sprite;
}

export function createLightBeam({
  color = 0x9bb8ff,
  opacity = 0.15,
  topRadius = 0.25,
  bottomRadius = 1.6,
  height = 5.0,
  pos = [0, 0, 0],
  rot = [0, 0, 0],
} = {}) {
  const geo = new THREE.CylinderGeometry(topRadius, bottomRadius, height, 28, 1, true);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vec3 vDir = normalize(vViewPos);
        float fresnel = pow(abs(dot(normalize(vNormalView), vDir)), 1.6);
        float vertical = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
        float shimmer = 0.92 + 0.08 * sin(uTime * 1.4 + vUv.x * 12.0);
        float alpha = uOpacity * fresnel * vertical * shimmer;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(pos[0], pos[1], pos[2]);
  mesh.rotation.set(rot[0], rot[1], rot[2]);
  mesh.userData.noOutline = true;
  mesh.raycast = () => {};
  return mesh;
}

export function createDustMotes({
  count = 65,
  center = [0, 1.5, 0],
  spread = [4, 2.5, 3],
  color = 0xffe8b8,
  size = 0.055,
} = {}) {
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = center[0] + (Math.random() - 0.5) * spread[0];
    positions[i * 3 + 1] = center[1] + (Math.random() - 0.5) * spread[1];
    positions[i * 3 + 2] = center[2] + (Math.random() - 0.5) * spread[2];
    seeds[i * 3] = Math.random() * Math.PI * 2;
    seeds[i * 3 + 1] = 0.25 + Math.random() * 0.45;
    seeds[i * 3 + 2] = 0.03 + Math.random() * 0.05;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const map = new THREE.CanvasTexture(softDot(64));
  map.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.PointsMaterial({
    map,
    color,
    size,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });
  const pts = new THREE.Points(geo, mat);
  pts.userData.noOutline = true;
  pts.raycast = () => {};
  const base = positions.slice();
  return {
    points: pts,
    update(t) {
      const attr = geo.getAttribute('position');
      for (let i = 0; i < count; i++) {
        const ph = seeds[i * 3];
        const spd = seeds[i * 3 + 1];
        const amp = seeds[i * 3 + 2];
        attr.array[i * 3] = base[i * 3] + Math.sin(t * spd + ph) * amp * 2.2;
        attr.array[i * 3 + 1] = base[i * 3 + 1] + Math.cos(t * spd * 0.8 + ph) * amp * 1.6;
        attr.array[i * 3 + 2] = base[i * 3 + 2] + Math.sin(t * spd * 0.6 - ph) * amp;
      }
      attr.needsUpdate = true;
    },
  };
}

export function createContactShadow(radius = 0.35, opacity = 0.36) {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 2, 32, 32, 30);
  grd.addColorStop(0, `rgba(12,10,16,${opacity})`);
  grd.addColorStop(0.55, `rgba(12,10,16,${opacity * 0.45})`);
  grd.addColorStop(1, 'rgba(12,10,16,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.userData.noOutline = true;
  mesh.raycast = () => {};
  return mesh;
}

export class SceneManager {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    this.quality = 'high';
    this.manualQuality = false;
    this.reduceMotion = false;
    this.interactive = false;
    this.paused = false;
    this.caseIdx = 0;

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
    this.renderer.toneMappingExposure = 1.02;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, 16 / 10, 0.1, 80);

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this._buildEnv();

    this.normalMat = new THREE.MeshNormalMaterial();
    this.normalTarget = new THREE.WebGLRenderTarget(1280, 800, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: true,
    });
    this.normalTarget.depthTexture = new THREE.DepthTexture(1280, 800);
    this.normalTarget.depthTexture.type = THREE.UnsignedIntType;

    this.composer = null;
    this.outlinePass = null;
    this.bloomPass = null;
    this.renderPass = null;
    this.outputPass = null;

    this.timer = new THREE.Timer();
    this.timer.connect(document);

    this.raycaster = new THREE.Raycaster();
    this.pointerNDC = new THREE.Vector2(0, 0);
    this.targetParallax = new THREE.Vector2(0, 0);
    this.curParallax = new THREE.Vector2(0, 0);

    this.camStart = new THREE.Vector3(0, 2, 6);
    this.camEnd = new THREE.Vector3(0, 1.8, 5);
    this.lookAt = new THREE.Vector3(0, 1, 0);
    this.flyT = 1;
    this.flyDur = 1.1;

    this.trauma = 0;
    this.shakeDecay = 2.6;
    this.shakeTime = 0;
    this.elapsed = 0;
    this.fpsFrames = 0;
    this.fpsClock = 0;
    this.lowFpsStreak = 0;

    this.caseRoot = null;
    this.caseUpdate = null;
    this.targets = new Map();
    this.hitMeshes = [];
    this.decoyMeshes = [];
    this.particles = [];
    this.sparkTex = new THREE.CanvasTexture(softDot(64));
    this.sparkTex.colorSpace = THREE.SRGBColorSpace;

    this.hintBeacon = null;
    this.hintUntil = 0;
    this.hintTargetId = null;

    this._downPos = null;
    this._bindEvents();
    this.resize();
    this._rebuildComposer();

    Object.assign(window, { renderer: this.renderer, scene: this.scene });
    window.__GAME__ = {
      renderer: this.renderer,
      scene: this.scene,
      camera: this.camera,
      getTargetScreenCoords: () => this.getTargetScreenCoords(),
      getDecoyScreenCoords: () => this.getDecoyScreenCoords(),
      setQuality: (q, m = true) => this.setQuality(q, m),
    };

    this.renderer.setAnimationLoop(() => this._tick());
  }

  _buildEnv() {
    const room = new RoomEnvironment();
    if (this.envTex) this.envTex.dispose();
    this.envTex = this.pmrem.fromScene(room, 0.04).texture;
    room.dispose();
    this.scene.environment = this.envTex;
    this.scene.environmentIntensity = 0.25;
  }

  _bindEvents() {
    const c = this.canvas;
    this._onPointerMove = (e) => {
      const rect = c.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      this.targetParallax.set(THREE.MathUtils.clamp(nx, -1, 1), THREE.MathUtils.clamp(ny, -1, 1));
    };
    this._onPointerDown = (e) => {
      if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
      this._downPos = { x: e.clientX, y: e.clientY };
      this._onPointerMove(e);
    };
    this._onPointerUp = (e) => {
      if (!this._downPos) return;
      const dx = e.clientX - this._downPos.x;
      const dy = e.clientY - this._downPos.y;
      this._downPos = null;
      if (Math.hypot(dx, dy) > 9) return;
      if (!this.interactive) return;
      this._handleClick(e.clientX, e.clientY);
    };
    this._onPointerCancel = () => {
      this._downPos = null;
      this.targetParallax.set(0, 0);
    };
    this._onVisibility = () => {
      if (document.hidden) {
        this._downPos = null;
        this.targetParallax.set(0, 0);
      }
    };
    this._onResize = () => this.resize();
    this._onContextLost = (e) => {
      e.preventDefault();
    };
    this._onContextRestored = () => {
      this._buildEnv();
      this._rebuildComposer();
      this.renderer.shadowMap.needsUpdate = true;
    };

    c.addEventListener('pointermove', this._onPointerMove);
    c.addEventListener('pointerdown', this._onPointerDown);
    c.addEventListener('pointerup', this._onPointerUp);
    c.addEventListener('pointercancel', this._onPointerCancel);
    c.addEventListener('lostpointercapture', this._onPointerCancel);
    c.addEventListener('webglcontextlost', this._onContextLost);
    c.addEventListener('webglcontextrestored', this._onContextRestored);
    window.addEventListener('blur', this._onPointerCancel);
    document.addEventListener('visibilitychange', this._onVisibility);
    window.addEventListener('resize', this._onResize);
  }

  setQuality(q, manual = true) {
    if (!['high', 'med', 'low'].includes(q)) return;
    this.quality = q;
    if (manual) this.manualQuality = true;
    this.resize();
    this._rebuildComposer();
    if (this.callbacks.onQualityChange) this.callbacks.onQualityChange(q);
  }

  setReduceMotion(val) {
    this.reduceMotion = !!val;
    if (this.reduceMotion) {
      this.trauma = 0;
      this.flyT = 1;
      this.curParallax.set(0, 0);
    }
  }

  setInteractive(val) {
    this.interactive = !!val;
    this.canvas.style.cursor = val ? 'crosshair' : 'default';
  }

  setPaused(val) {
    const next = !!val;
    if (this.paused === next) return;
    this.paused = next;
    if (!this.paused) {
      this.timer.update();
    }
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    const maxDpr = this.quality === 'high' ? 1.5 : this.quality === 'med' ? 1.25 : 1.0;
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();

    const pw = Math.max(1, Math.floor(w * dpr));
    const ph = Math.max(1, Math.floor(h * dpr));
    if (this.normalTarget) {
      this.normalTarget.setSize(pw, ph);
    }
    if (this.outlinePass) {
      this.outlinePass.uniforms.uTexel.value.set(1 / pw, 1 / ph);
    }
    if (this.composer) {
      this.composer.setPixelRatio(dpr);
      this.composer.setSize(w, h);
    }
    if (this.bloomPass) {
      this.bloomPass.setSize(w, h);
    }
  }

  _rebuildComposer() {
    if (this.composer) {
      this.composer.dispose();
      this.composer = null;
      this.outlinePass = null;
      this.bloomPass = null;
    }
    if (this.quality === 'low') return;
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    const dpr = this.renderer.getPixelRatio();
    const pw = Math.max(1, Math.floor(w * dpr));
    const ph = Math.max(1, Math.floor(h * dpr));

    this.composer = new EffectComposer(this.renderer);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(this.renderPass);

    this.outlinePass = new ShaderPass(OutlineGradeShader);
    this.outlinePass.uniforms.tNormal.value = this.normalTarget.texture;
    this.outlinePass.uniforms.tDepth.value = this.normalTarget.depthTexture;
    this.outlinePass.uniforms.uTexel.value.set(1 / pw, 1 / ph);
    this.outlinePass.uniforms.uNear.value = this.camera.near;
    this.outlinePass.uniforms.uFar.value = this.camera.far;
    this.composer.addPass(this.outlinePass);

    if (this.quality === 'high') {
      this.bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.24, 0.4, 0.90);
      this.composer.addPass(this.bloomPass);
    }

    this.outputPass = new OutputPass();
    this.composer.addPass(this.outputPass);
  }

  _clearCase() {
    for (const p of this.particles) {
      this.scene.remove(p.points);
      p.points.geometry.dispose();
      p.points.material.dispose();
    }
    this.particles = [];
    if (this.hintBeacon) {
      this.scene.remove(this.hintBeacon);
      this.hintBeacon.geometry.dispose();
      this.hintBeacon.material.dispose();
      this.hintBeacon = null;
    }
    const sharedGrad = getSharedGradient();
    if (this.caseRoot) {
      this.scene.remove(this.caseRoot);
      this.caseRoot.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        const mats = obj.material ? (Array.isArray(obj.material) ? obj.material : [obj.material]) : [];
        for (const m of mats) {
          for (const k of Object.keys(m)) {
            if (m[k] && m[k].isTexture && m[k] !== sharedGrad) m[k].dispose();
          }
          m.dispose();
        }
      });
      this.caseRoot = null;
    }
    this.targets.clear();
    this.hitMeshes = [];
    this.decoyMeshes = [];
    this.caseUpdate = null;
    this.scene.fog = null;
  }

  loadCase(caseIdx, builderFn, { skipFlyIn = false } = {}) {
    this._clearCase();
    this.caseIdx = caseIdx;
    const root = new THREE.Group();
    this.caseRoot = root;
    this.scene.add(root);

    const api = {
      registerTarget: (id, group, hitSize = [0.42, 0.42, 0.42], hitOffset = [0, 0, 0]) => {
        const hitGeo = new THREE.BoxGeometry(hitSize[0], hitSize[1], hitSize[2]);
        const hitMat = new THREE.MeshBasicMaterial({
          transparent: true,
          opacity: 0,
          depthWrite: false,
          colorWrite: false,
        });
        const hitMesh = new THREE.Mesh(hitGeo, hitMat);
        hitMesh.position.set(hitOffset[0], hitOffset[1], hitOffset[2]);
        hitMesh.userData.targetId = id;
        hitMesh.userData.noOutline = true;
        group.add(hitMesh);
        this.hitMeshes.push(hitMesh);
        this.targets.set(id, {
          id,
          group,
          hitMesh,
          baseScale: group.scale.clone(),
          basePos: group.position.clone(),
          found: false,
          popT: -1,
        });
      },
      registerDecoy: (obj) => {
        obj.userData.isDecoy = true;
        this.decoyMeshes.push(obj);
      },
      isInteractive: () => this.interactive,
    };

    const cfg = builderFn(root, this.scene, api);
    this.camStart.copy(cfg.camStart);
    this.camEnd.copy(cfg.camEnd);
    this.lookAt.copy(cfg.lookAt);
    this.scene.background = new THREE.Color(cfg.bgColor ?? 0x0e1320);
    this.scene.environmentIntensity = cfg.envIntensity ?? 0.25;
    this.caseUpdate = cfg.update || null;
    this.flyT = skipFlyIn || this.reduceMotion ? 1 : 0;
    this.trauma = 0;
    this.fpsFrames = 0;
    this.fpsClock = 0;
    this.lowFpsStreak = 0;

    this._rebuildComposer();

    STYLE_UNIFORMS.uRimColor.value.setHex(cfg.rimColor ?? 0xffd28a);
    STYLE_UNIFORMS.uRimStrength.value = cfg.rimStrength ?? 0.34;
    STYLE_UNIFORMS.uShadowTint.value.setHex(cfg.shadowTint ?? 0x7a88b8);
    STYLE_UNIFORMS.uShadowLift.value = cfg.shadowLift ?? 0.22;

    if (this.outlinePass) {
      this.outlinePass.uniforms.uInkColor.value.setHex(cfg.inkColor ?? 0x1b1522);
      this.outlinePass.uniforms.uInkStrength.value = cfg.inkStrength ?? 0.48;
      if (cfg.gradeWarm) this.outlinePass.uniforms.uGradeWarm.value.set(...cfg.gradeWarm);
      else this.outlinePass.uniforms.uGradeWarm.value.set(1.05, 1.01, 0.95);
      if (cfg.gradeCool) this.outlinePass.uniforms.uGradeCool.value.set(...cfg.gradeCool);
      else this.outlinePass.uniforms.uGradeCool.value.set(0.93, 0.96, 1.06);
    }
    if (this.bloomPass) {
      this.bloomPass.strength = cfg.bloomStrength ?? 0.24;
      this.bloomPass.threshold = cfg.bloomThreshold ?? 0.90;
    }

    this.renderer.shadowMap.needsUpdate = true;
    this._updateCamera(0);
  }

  renderOnce() {
    this._updateCamera(0);
    if (this.caseUpdate) {
      this.caseUpdate(0, this.elapsed);
    }
    if (this.composer && this.quality !== 'low') {
      this._renderNormalPass();
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  replayFlyIn() {
    this.flyT = this.reduceMotion ? 1 : 0;
  }

  addTrauma(amount = 0.35) {
    if (this.reduceMotion) return;
    this.trauma = Math.min(1, this.trauma + amount);
  }

  markFound(id) {
    const entry = this.targets.get(id);
    if (!entry || entry.found) return;
    entry.found = true;
    entry.popT = 0;
    const idx = this.hitMeshes.indexOf(entry.hitMesh);
    if (idx !== -1) this.hitMeshes.splice(idx, 1);

    const worldPos = new THREE.Vector3();
    entry.hitMesh.getWorldPosition(worldPos);
    this._spawnBurst(worldPos);
    this.renderer.shadowMap.needsUpdate = true;
    if (this.hintTargetId === id) this.hintUntil = 0;
  }

  _spawnBurst(origin) {
    const count = 16;
    const pos = new Float32Array(count * 3);
    const vel = [];
    for (let i = 0; i < count; i++) {
      pos[i * 3] = origin.x;
      pos[i * 3 + 1] = origin.y;
      pos[i * 3 + 2] = origin.z;
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.35;
      const sp = 0.7 + Math.random() * 1.1;
      vel.push(new THREE.Vector3(Math.cos(a) * sp, 0.8 + Math.random() * 1.2, Math.sin(a) * sp * 0.7));
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      map: this.sparkTex,
      color: 0xffd26a,
      size: 0.16,
      transparent: true,
      opacity: 1,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const points = new THREE.Points(geo, mat);
    points.userData.noOutline = true;
    points.raycast = () => {};
    this.scene.add(points);
    this.particles.push({ points, vel, age: 0, life: 0.65 });
  }

  showHint(id) {
    const entry = this.targets.get(id);
    if (!entry || entry.found) return null;
    const wp = new THREE.Vector3();
    entry.hitMesh.getWorldPosition(wp);
    if (!this.hintBeacon) {
      const geo = new THREE.RingGeometry(0.16, 0.23, 32);
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffd46b,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthTest: false,
      });
      this.hintBeacon = new THREE.Mesh(geo, mat);
      this.hintBeacon.userData.noOutline = true;
      this.hintBeacon.raycast = () => {};
      this.scene.add(this.hintBeacon);
    }
    this.hintBeacon.position.copy(wp);
    this.hintBeacon.visible = true;
    this.hintTargetId = id;
    this.hintUntil = this.elapsed + 2.8;
    return this._projectPoint(wp);
  }

  _projectPoint(wp) {
    const v = wp.clone().project(this.camera);
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: rect.left + (v.x * 0.5 + 0.5) * rect.width,
      y: rect.top + (-v.y * 0.5 + 0.5) * rect.height,
      visible: v.z >= -1 && v.z <= 1,
    };
  }

  getTargetScreenCoords() {
    this.camera.updateMatrixWorld();
    const out = {};
    for (const [id, entry] of this.targets) {
      const wp = new THREE.Vector3();
      entry.hitMesh.getWorldPosition(wp);
      out[id] = { ...this._projectPoint(wp), found: entry.found };
    }
    return out;
  }

  getDecoyScreenCoords() {
    this.camera.updateMatrixWorld();
    return this.decoyMeshes.map((m) => {
      const wp = new THREE.Vector3();
      m.getWorldPosition(wp);
      return this._projectPoint(wp);
    });
  }

  _handleClick(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    this.pointerNDC.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -(((clientY - rect.top) / rect.height) * 2 - 1)
    );
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);

    const hits = this.raycaster.intersectObjects(this.hitMeshes, false);
    if (hits.length > 0) {
      const id = hits[0].object.userData.targetId;
      if (id) {
        const entry = this.targets.get(id);
        const wp = new THREE.Vector3();
        entry.hitMesh.getWorldPosition(wp);
        const pt = this._projectPoint(wp);
        this.callbacks.onTargetHit?.(id, pt.x, pt.y);
        return;
      }
    }

    let bestId = null;
    let bestDist = 28;
    let bestPt = null;
    for (const [id, entry] of this.targets) {
      if (entry.found) continue;
      const wp = new THREE.Vector3();
      entry.hitMesh.getWorldPosition(wp);
      const pt = this._projectPoint(wp);
      if (!pt.visible) continue;
      const d = Math.hypot(pt.x - clientX, pt.y - clientY);
      if (d <= bestDist) {
        bestDist = d;
        bestId = id;
        bestPt = pt;
      }
    }
    if (bestId) {
      this.callbacks.onTargetHit?.(bestId, bestPt.x, bestPt.y);
      return;
    }

    this.addTrauma(0.32);
    this.callbacks.onMiss?.(clientX, clientY);
  }

  _updateCamera(dt) {
    if (this.flyT < 1) {
      this.flyT = Math.min(1, this.flyT + dt / this.flyDur);
    }
    const t = this.flyT;
    const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const pos = new THREE.Vector3().lerpVectors(this.camStart, this.camEnd, ease);

    const k = 1 - Math.exp(-9.5 * dt);
    const pxTarget = this.reduceMotion ? 0 : this.targetParallax.x;
    const pyTarget = this.reduceMotion ? 0 : this.targetParallax.y;
    this.curParallax.x += (pxTarget - this.curParallax.x) * k;
    this.curParallax.y += (pyTarget - this.curParallax.y) * k;

    pos.x += this.curParallax.x * 0.22;
    pos.y += this.curParallax.y * 0.11;

    let shakeX = 0;
    let shakeY = 0;
    if (this.trauma > 0 && !this.reduceMotion) {
      this.trauma = Math.max(0, this.trauma - this.shakeDecay * dt);
      const sh = this.trauma * this.trauma;
      this.shakeTime += dt * 36;
      shakeX = sh * 0.055 * Math.sin(this.shakeTime * 1.7);
      shakeY = sh * 0.04 * Math.sin(this.shakeTime * 2.3);
    }

    this.camera.position.set(pos.x + shakeX, pos.y + shakeY, pos.z);
    this.camera.lookAt(
      this.lookAt.x + this.curParallax.x * 0.06 + shakeX * 0.5,
      this.lookAt.y + this.curParallax.y * 0.04 + shakeY * 0.5,
      this.lookAt.z
    );
  }

  _renderNormalPass() {
    const hidden = [];
    this.scene.traverse((obj) => {
      if (obj.userData?.noOutline && obj.visible) {
        obj.visible = false;
        hidden.push(obj);
      }
    });
    const prevBg = this.scene.background;
    const prevFog = this.scene.fog;
    const prevOverride = this.scene.overrideMaterial;

    this.scene.background = null;
    this.scene.fog = null;
    this.scene.overrideMaterial = this.normalMat;
    this.renderer.setRenderTarget(this.normalTarget);
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.clear();
    this.renderer.render(this.scene, this.camera);
    this.renderer.setRenderTarget(null);

    this.scene.overrideMaterial = prevOverride;
    this.scene.background = prevBg;
    this.scene.fog = prevFog;
    for (const obj of hidden) obj.visible = true;
  }

  _tick() {
    this.timer.update();
    const dt = Math.min(Math.max(this.timer.getDelta(), 0), 0.1);
    if (this.paused) return;
    this.elapsed += dt;

    if (!this.manualQuality && this.quality !== 'low') {
      this.fpsFrames += 1;
      this.fpsClock += dt;
      if (this.fpsClock >= 1.0) {
        const fps = this.fpsFrames / this.fpsClock;
        this.fpsFrames = 0;
        this.fpsClock = 0;
        if (fps < 14) {
          this.lowFpsStreak += 1.0;
          if (this.lowFpsStreak >= 10.0) {
            this.lowFpsStreak = 0;
            this.setQuality(this.quality === 'high' ? 'med' : 'low', false);
          }
        } else {
          this.lowFpsStreak = 0;
        }
      }
    }

    this._updateCamera(dt);

    if (this.caseUpdate) {
      this.caseUpdate(dt, this.elapsed);
    }

    for (const entry of this.targets.values()) {
      if (entry.popT >= 0 && entry.popT < 1) {
        entry.popT = Math.min(1, entry.popT + dt / 0.42);
        const p = entry.popT;
        const sc = p < 0.38
          ? 1 + Math.sin((p / 0.38) * (Math.PI / 2)) * 0.36
          : Math.max(0, 1.36 * Math.pow(1 - (p - 0.38) / 0.62, 2));
        entry.group.scale.copy(entry.baseScale).multiplyScalar(sc);
        entry.group.position.y = entry.basePos.y + Math.sin(p * Math.PI * 0.5) * 0.28;
        if (p >= 1) {
          entry.group.visible = false;
          this.renderer.shadowMap.needsUpdate = true;
        }
      }
    }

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
        p.vel[j].y -= 2.4 * dt;
        attr.array[j * 3] += p.vel[j].x * dt;
        attr.array[j * 3 + 1] += p.vel[j].y * dt;
        attr.array[j * 3 + 2] += p.vel[j].z * dt;
      }
      attr.needsUpdate = true;
      p.points.material.opacity = 1 - p.age / p.life;
    }

    if (this.hintBeacon) {
      if (this.elapsed < this.hintUntil) {
        this.hintBeacon.lookAt(this.camera.position);
        const s = 1 + 0.28 * Math.sin(this.elapsed * 9);
        this.hintBeacon.scale.set(s, s, 1);
        this.hintBeacon.material.opacity = 0.55 + 0.35 * Math.sin(this.elapsed * 9);
      } else {
        this.hintBeacon.visible = false;
      }
    }

    if (this.composer && this.quality !== 'low') {
      this._renderNormalPass();
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  dispose() {
    this.renderer.setAnimationLoop(null);
    this.timer.dispose();
    this._clearCase();
    if (this.composer) this.composer.dispose();
    if (this.normalTarget) this.normalTarget.dispose();
    if (this.normalMat) this.normalMat.dispose();
    if (this.envTex) this.envTex.dispose();
    this.sparkTex.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();
  }
}
