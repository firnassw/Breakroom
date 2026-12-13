// Case 2: Taman Kampus (Pagi, 06.15) — Cozy Indonesian Campus Diorama (Nathan's School Days vibe)
// Pastel-earthy toon palette, curved cobblestone path, organic branching trees, terracotta campus facades,
// parked vintage campus scooter, wooden signpost, flowering bushes, organic mud & puddle, 6 targets + 7 decoys.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { grass, soil, paving, wood, bark, tileRoof, paper, posterArt, campusFlyer, tex, bumpTex, draw } from '../textures.js';
import { toonMat, createLightBeam, createDustMotes, createContactShadow, createGlowSprite } from './sceneManager.js';

function organicBlobShape(rx, ry, points = 16, wobble = 0.18, seed = 1) {
  const s = new THREE.Shape();
  const pts = [];
  for (let i = 0; i < points; i++) {
    const a = (i / points) * Math.PI * 2;
    const n = 1 + Math.sin(a * 3 + seed) * wobble + Math.cos(a * 5 - seed * 1.7) * (wobble * 0.5);
    pts.push(new THREE.Vector2(Math.cos(a) * rx * n, Math.sin(a) * ry * n));
  }
  s.moveTo(pts[0].x, pts[0].y);
  for (let i = 0; i < pts.length; i++) {
    const cur = pts[i];
    const nxt = pts[(i + 1) % pts.length];
    s.quadraticCurveTo(cur.x, cur.y, (cur.x + nxt.x) / 2, (cur.y + nxt.y) / 2);
  }
  s.closePath();
  return s;
}

export function buildCase2(root, scene, api) {
  scene.fog = new THREE.FogExp2(0xdfb885, 0.022);

  // --- Golden Hour Toon Lighting ---
  const hemi = new THREE.HemisphereLight(0xffe1b5, 0x3b522c, 0.65);
  root.add(hemi);

  const sun = new THREE.DirectionalLight(0xffcb78, 2.2);
  sun.position.set(-7.0, 4.2, -3.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  const sc = sun.shadow.camera;
  sc.near = 0.5;
  sc.far = 24;
  sc.left = -7.5;
  sc.right = 7.5;
  sc.top = 5.5;
  sc.bottom = -4.5;
  root.add(sun);

  const fillLight = new THREE.DirectionalLight(0x9bc0e6, 0.45);
  fillLight.position.set(4.5, 3, 5);
  root.add(fillLight);

  // Morning Sky Backdrop
  const skyTex = draw(512, 256, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, '#5a8bbd');
    grd.addColorStop(0.55, '#c49d78');
    grd.addColorStop(1, '#f4c786');
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
    const sunG = g.createRadialGradient(95, 160, 4, 95, 160, 95);
    sunG.addColorStop(0, 'rgba(255,246,214,0.95)');
    sunG.addColorStop(0.4, 'rgba(255,212,132,0.45)');
    sunG.addColorStop(1, 'rgba(255,212,132,0)');
    g.fillStyle = sunG;
    g.fillRect(0, 60, 210, 196);
    g.fillStyle = 'rgba(255,235,205,0.34)';
    for (const [cx, cy, rx, ry] of [[280, 75, 70, 18], [390, 100, 55, 14], [190, 55, 50, 12]]) {
      g.beginPath();
      g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      g.fill();
    }
  });
  const skyPlane = new THREE.Mesh(new THREE.PlaneGeometry(34, 14), new THREE.MeshBasicMaterial({ map: skyTex }));
  skyPlane.position.set(0, 4.8, -11.5);
  skyPlane.userData.noOutline = true;
  root.add(skyPlane);

  // Soft Rolling Misty Hill Silhouette behind Campus Buildings
  const hillShape = new THREE.Shape();
  hillShape.moveTo(-18, -1);
  hillShape.lineTo(-18, 2.2);
  hillShape.quadraticCurveTo(-11, 4.4, -4, 2.6);
  hillShape.quadraticCurveTo(3, 4.1, 10, 2.4);
  hillShape.quadraticCurveTo(14.5, 3.3, 18, 1.9);
  hillShape.lineTo(18, -1);
  hillShape.closePath();
  const hillMesh = new THREE.Mesh(
    new THREE.ShapeGeometry(hillShape),
    new THREE.MeshBasicMaterial({ color: 0x89a89d, transparent: true, opacity: 0.42, depthWrite: false })
  );
  hillMesh.position.set(0, 0, -10.8);
  hillMesh.userData.noOutline = true;
  root.add(hillMesh);

  // Authentic Indonesian Campus Buildings (Gedung Kuliah: stucco + white cornices + colonnade + double-tier limasan roof)
  const roofCanvas = tileRoof(53);
  const roofMat = toonMat({ map: tex(roofCanvas, { repeat: [2.2, 1] }), noRim: true });
  const facadeMat = toonMat({ color: 0xeadec6, noRim: true });
  const trimWhiteMat = toonMat({ color: 0xf7f2e8, noRim: true });
  const winPaneMat = toonMat({ color: 0x456585, noRim: true });

  for (const [bx, bw, bh, bz] of [[-4.8, 3.8, 2.35, -9.2], [-0.3, 4.5, 2.75, -9.6], [4.3, 3.6, 2.2, -9.0]]) {
    const grp = new THREE.Group();
    grp.position.set(bx, 0, bz);
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.14, 0.24, 1.92), toonMat({ color: 0x9e9588, noRim: true }));
    plinth.position.y = 0.12;
    const body = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 1.8), facadeMat);
    body.position.y = bh / 2;
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.12, 0.09, 1.88), trimWhiteMat);
    cornice.position.y = bh * 0.52;
    const eaveTrim = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.36, 0.08, 2.08), trimWhiteMat);
    eaveTrim.position.y = bh + 0.02;
    // Lower hipped terracotta roof + upper tier cap
    const lowerRoof = new THREE.Mesh(new THREE.ConeGeometry(bw * 0.72, 0.85, 4), roofMat);
    lowerRoof.rotation.y = Math.PI / 4;
    lowerRoof.scale.set(1.04, 1, 0.65);
    lowerRoof.position.y = bh + 0.44;
    const upperRoof = new THREE.Mesh(new THREE.ConeGeometry(bw * 0.42, 0.56, 4), roofMat);
    upperRoof.rotation.y = Math.PI / 4;
    upperRoof.scale.set(1.05, 1, 0.6);
    upperRoof.position.y = bh + 0.92;
    const ridgeCap = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.46, 0.08, 0.12), roofMat);
    ridgeCap.position.y = bh + 1.18;
    grp.add(plinth, body, cornice, eaveTrim, lowerRoof, upperRoof, ridgeCap);

    // Ground-floor portico colonnade pillars
    const pillarCount = 4;
    for (let pi = 0; pi < pillarCount; pi++) {
      const px = -bw * 0.38 + (pi / (pillarCount - 1)) * (bw * 0.76);
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, bh * 0.48, 8), trimWhiteMat);
      pillar.position.set(px, bh * 0.26, 0.96);
      grp.add(pillar);
    }

    // Upper framed windows
    for (let wx = -bw * 0.34; wx <= bw * 0.34; wx += bw * 0.22) {
      const wFrame = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.66, 0.04), trimWhiteMat);
      wFrame.position.set(wx, bh * 0.75, 0.905);
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.56), winPaneMat);
      win.position.set(wx, bh * 0.75, 0.93);
      grp.add(wFrame, win);
    }
    root.add(grp);
  }

  // Grass Ground
  const grassCanvas = grass(23);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(28, 22),
    toonMat({ map: tex(grassCanvas, { repeat: [7, 6] }), bumpMap: bumpTex(grassCanvas, { repeat: [7, 6] }), bumpScale: 0.015 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  root.add(ground);

  // Curved Cobblestone Walkway + Curbs
  const paveCanvas = paving(19);
  const paveMat = toonMat({ map: tex(paveCanvas, { repeat: [1.6, 4.8] }), bumpMap: bumpTex(paveCanvas, { repeat: [1.6, 4.8] }), bumpScale: 0.018 });
  const pathCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.35, 0.014, 2.8),
    new THREE.Vector3(0.05, 0.014, 0.5),
    new THREE.Vector3(0.35, 0.014, -1.8),
    new THREE.Vector3(-0.15, 0.014, -5.2),
  ]);
  const pathSamples = pathCurve.getSpacedPoints(24);
  const pathVerts = [];
  const pathUvs = [];
  const pathIndices = [];
  const halfW = 1.18;
  for (let i = 0; i < pathSamples.length; i++) {
    const p = pathSamples[i];
    const tan = pathCurve.getTangent(i / (pathSamples.length - 1));
    const perp = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
    const L = p.clone().addScaledVector(perp, -halfW);
    const R = p.clone().addScaledVector(perp, halfW);
    pathVerts.push(L.x, L.y, L.z, R.x, R.y, R.z);
    pathUvs.push(0, i / 4, 1, i / 4);
    if (i < pathSamples.length - 1) {
      const a = i * 2;
      pathIndices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const pathGeo = new THREE.BufferGeometry();
  pathGeo.setAttribute('position', new THREE.Float32BufferAttribute(pathVerts, 3));
  pathGeo.setAttribute('uv', new THREE.Float32BufferAttribute(pathUvs, 2));
  pathGeo.setIndex(pathIndices);
  pathGeo.computeVertexNormals();
  const pathMesh = new THREE.Mesh(pathGeo, paveMat);
  pathMesh.receiveShadow = true;
  root.add(pathMesh);

  const curbMat = toonMat({ color: 0xa1998b });
  for (let i = 0; i < pathSamples.length - 1; i++) {
    const p = pathSamples[i];
    const tan = pathCurve.getTangent(i / (pathSamples.length - 1));
    const perp = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
    const angle = Math.atan2(tan.x, tan.z);
    for (const side of [-1.22, 1.22]) {
      const cb = new THREE.Mesh(new RoundedBoxGeometry(0.13, 0.08, 0.36, 1, 0.015), curbMat);
      cb.position.copy(p).addScaledVector(perp, side);
      cb.position.y = 0.04;
      cb.rotation.y = angle;
      cb.castShadow = true;
      cb.receiveShadow = true;
      root.add(cb);
    }
  }

  // Instanced 3D Swaying Grass Tufts + Wildflowers outside Walkway & Mud Patch
  const bladeParts = [];
  for (let bi = 0; bi < 3; bi++) {
    const bGeo = new THREE.PlaneGeometry(0.036, 0.17, 1, 2);
    bGeo.translate(0, 0.085, 0);
    const posAttr = bGeo.getAttribute('position');
    for (let vi = 0; vi < posAttr.count; vi++) {
      const y = posAttr.getY(vi);
      const t = y / 0.17;
      posAttr.setX(vi, posAttr.getX(vi) * (1 - t * 0.78));
      posAttr.setZ(vi, t * t * 0.045);
    }
    bGeo.rotateY((bi / 3) * Math.PI * 2 + 0.3);
    bGeo.translate(Math.cos(bi * 2.1) * 0.02, 0, Math.sin(bi * 2.1) * 0.02);
    bladeParts.push(bGeo);
  }
  const mergedVerts = [];
  const mergedUvs = [];
  const mergedNormals = [];
  const mergedIdx = [];
  let vOffset = 0;
  for (const bp of bladeParts) {
    bp.computeVertexNormals();
    const p = bp.getAttribute('position');
    const n = bp.getAttribute('normal');
    const u = bp.getAttribute('uv');
    const idx = bp.getIndex();
    for (let i = 0; i < p.count; i++) {
      mergedVerts.push(p.getX(i), p.getY(i), p.getZ(i));
      mergedNormals.push(n.getX(i), n.getY(i), n.getZ(i));
      mergedUvs.push(u.getX(i), u.getY(i));
    }
    for (let i = 0; i < idx.count; i++) mergedIdx.push(idx.getX(i) + vOffset);
    vOffset += p.count;
    bp.dispose();
  }
  const tuftGeo = new THREE.BufferGeometry();
  tuftGeo.setAttribute('position', new THREE.Float32BufferAttribute(mergedVerts, 3));
  tuftGeo.setAttribute('normal', new THREE.Float32BufferAttribute(mergedNormals, 3));
  tuftGeo.setAttribute('uv', new THREE.Float32BufferAttribute(mergedUvs, 2));
  tuftGeo.setIndex(mergedIdx);

  const grassWindUniform = { value: 0 };
  const tuftMat = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  tuftMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = grassWindUniform;
    shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
#ifdef USE_INSTANCING
  float sway = sin(uTime * 2.0 + instanceMatrix[3][0] * 1.4 + instanceMatrix[3][2] * 1.1) * 0.28 * transformed.y;
  transformed.x += sway;
#endif`
    );
  };

  const grassSlots = [];
  let gSeed = 17;
  const gRng = () => {
    gSeed = (gSeed * 16807) % 2147483647;
    return (gSeed - 1) / 2147483646;
  };
  for (let attempt = 0; attempt < 900 && grassSlots.length < 340; attempt++) {
    const gx = (gRng() - 0.5) * 10.6;
    const gz = -7.6 + gRng() * 9.5;
    if (pathSamples.some((p) => Math.hypot(gx - p.x, gz - p.z) < 1.48)) continue;
    if (Math.hypot(gx + 0.98, gz - 0.68) < 1.02) continue;
    grassSlots.push([gx, gz, gRng()]);
  }
  const grassInst = new THREE.InstancedMesh(tuftGeo, tuftMat, grassSlots.length);
  grassInst.receiveShadow = true;
  grassInst.userData.noOutline = true;
  grassInst.raycast = () => {};
  const gDummy = new THREE.Object3D();
  const gColor = new THREE.Color();
  const grassPalette = [0x4c7e32, 0x5c943c, 0x6ea647, 0x3f6e29];
  grassSlots.forEach(([gx, gz, rr], idx) => {
    gDummy.position.set(gx, 0.005, gz);
    gDummy.rotation.set(0, rr * Math.PI * 2, 0);
    gDummy.scale.setScalar(0.85 + rr * 0.65);
    gDummy.updateMatrix();
    grassInst.setMatrixAt(idx, gDummy.matrix);
    gColor.setHex(grassPalette[idx % grassPalette.length]);
    grassInst.setColorAt(idx, gColor);
  });
  grassInst.instanceMatrix.needsUpdate = true;
  if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;
  root.add(grassInst);

  // Tiny Instanced Wildflowers nestled near Grass
  const flowerGeo = new THREE.CylinderGeometry(0.032, 0.008, 0.016, 6);
  const flowerMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const flowerCount = 46;
  const flowerInst = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);
  flowerInst.userData.noOutline = true;
  flowerInst.raycast = () => {};
  const flowerPalette = [0xf7f2e4, 0xf5cf5b, 0xe87b8e];
  for (let fi = 0; fi < flowerCount; fi++) {
    const slot = grassSlots[(fi * 7) % grassSlots.length];
    gDummy.position.set(slot[0] + 0.04, 0.085, slot[1] + 0.03);
    gDummy.rotation.set(0.15, slot[2] * 6, 0);
    gDummy.scale.setScalar(0.9 + (fi % 3) * 0.25);
    gDummy.updateMatrix();
    flowerInst.setMatrixAt(fi, gDummy.matrix);
    gColor.setHex(flowerPalette[fi % flowerPalette.length]);
    flowerInst.setColorAt(fi, gColor);
  }
  flowerInst.instanceMatrix.needsUpdate = true;
  if (flowerInst.instanceColor) flowerInst.instanceColor.needsUpdate = true;
  root.add(flowerInst);

  // Organic Irregular Mud Patch & Animated Reflective Water-Ripple Puddle
  const mudCanvas = soil(41, '#4f3524');
  const mudPatch = new THREE.Mesh(
    new THREE.ShapeGeometry(organicBlobShape(0.74, 0.56, 18, 0.22, 2.3)),
    toonMat({ map: tex(mudCanvas) })
  );
  mudPatch.rotation.x = -Math.PI / 2;
  mudPatch.position.set(-0.98, 0.018, 0.68);
  mudPatch.receiveShadow = true;
  mudPatch.userData.noOutline = true;
  root.add(mudPatch);

  const puddleMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec2 vPos;
      void main() {
        vPos = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vPos;
      void main() {
        float dist = length(vPos * vec2(1.0, 1.5));
        float r1 = sin(dist * 24.0 - uTime * 2.8) * 0.5 + 0.5;
        float r2 = sin((vPos.x * 18.0 + vPos.y * 12.0) + uTime * 1.9) * 0.5 + 0.5;
        float ripple = r1 * 0.55 + r2 * 0.45;
        vec3 skyTop = vec3(0.45, 0.66, 0.84);
        vec3 sunWarm = vec3(0.95, 0.78, 0.52);
        vec3 col = mix(skyTop, sunWarm, clamp(vPos.y * 0.9 + 0.45 + ripple * 0.14, 0.0, 1.0));
        float spark = smoothstep(0.84, 0.98, ripple * (0.7 + 0.3 * sin(vPos.x * 9.0 + uTime)));
        col += vec3(1.0, 0.92, 0.72) * spark * 0.42;
        float rim = smoothstep(0.32, 0.55, dist);
        col = mix(col, vec3(0.18, 0.24, 0.30), rim * 0.45);
        gl_FragColor = vec4(col, 0.72);
      }
    `,
  });
  const puddle = new THREE.Mesh(
    new THREE.ShapeGeometry(organicBlobShape(0.55, 0.34, 18, 0.24, 5.1)),
    puddleMat
  );
  puddle.rotation.x = -Math.PI / 2;
  puddle.position.set(0.24, 0.02, 0.58);
  puddle.userData.noOutline = true;
  root.add(puddle);

  // Subtle dappled tree-canopy shadows across cobblestone walkway
  for (const [dx, dz, dr, dop] of [[-0.25, -0.5, 0.85, 0.14], [0.3, -2.0, 0.95, 0.12], [-0.4, 0.9, 0.7, 0.11]]) {
    const dap = createContactShadow(dr, dop);
    dap.position.set(dx, 0.017, dz);
    root.add(dap);
  }

  // Crafted Park Bench
  const benchCanvas = wood({ base: '#915b31', dark: '#593318', light: '#b07647', planks: 4, seed: 55 });
  const benchWoodMat = toonMat({ map: tex(benchCanvas) });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x252a33, roughness: 0.42, metalness: 0.78 });
  const bench = new THREE.Group();
  bench.position.set(-1.32, 0, -0.58);
  bench.rotation.y = 0.28;
  for (let i = 0; i < 3; i++) {
    const slat = new THREE.Mesh(new RoundedBoxGeometry(1.62, 0.04, 0.13, 2, 0.008), benchWoodMat);
    slat.position.set(0, 0.46, -0.14 + i * 0.14);
    slat.castShadow = true;
    slat.receiveShadow = true;
    bench.add(slat);
  }
  for (let i = 0; i < 3; i++) {
    const backSlat = new THREE.Mesh(new RoundedBoxGeometry(1.62, 0.11, 0.035, 2, 0.008), benchWoodMat);
    backSlat.position.set(0, 0.66 + i * 0.13, -0.24);
    backSlat.rotation.x = -0.14;
    backSlat.castShadow = true;
    bench.add(backSlat);
  }
  for (const lx of [-0.68, 0.68]) {
    const leg = new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.46, 0.44, 1, 0.01), ironMat);
    leg.position.set(lx, 0.23, 0);
    leg.castShadow = true;
    const arm = new THREE.Mesh(new RoundedBoxGeometry(0.055, 0.04, 0.45, 2, 0.015), ironMat);
    arm.position.set(lx, 0.62, 0);
    const backPost = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.58, 0.05), ironMat);
    backPost.position.set(lx, 0.72, -0.24);
    backPost.rotation.x = -0.14;
    const legSh = createContactShadow(0.22, 0.28);
    legSh.position.set(lx, 0.018, 0);
    bench.add(leg, arm, backPost, legSh);
  }
  root.add(bench);

  // Wooden Campus Signpost ("TAMAN KAMPUS") on far left-front margin
  const signGroup = new THREE.Group();
  signGroup.position.set(-2.22, 0, -0.1);
  signGroup.rotation.y = 0.35;
  const signPost = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 1.05, 8), benchWoodMat);
  signPost.position.y = 0.525;
  signPost.castShadow = true;
  const signTex = draw(256, 96, (g) => {
    g.fillStyle = '#5c381f';
    g.fillRect(0, 0, 256, 96);
    g.strokeStyle = '#d4a359';
    g.lineWidth = 4;
    g.strokeRect(6, 6, 244, 84);
    g.fillStyle = '#f5ecd8';
    g.font = 'bold 26px Georgia, serif';
    g.textAlign = 'center';
    g.fillText('TAMAN KAMPUS', 128, 56);
  });
  const signBoard = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.24, 0.04, 2, 0.01), toonMat({ map: signTex }));
  signBoard.position.set(0, 0.96, 0.04);
  signBoard.castShadow = true;
  signGroup.add(signPost, signBoard);
  root.add(signGroup);

  // Parked Stylized Vintage Campus Scooter on right margin (Nathan's School Days homage!)
  const scooter = new THREE.Group();
  scooter.position.set(2.1, 0, -0.22);
  scooter.rotation.y = -0.65;
  const scMint = toonMat({ color: 0x5ea394 });
  const scCream = toonMat({ color: 0xf0e6cf });
  const scTire = toonMat({ color: 0x212329 });
  const wFront = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.08, 16), scTire);
  wFront.rotation.z = Math.PI / 2;
  wFront.position.set(0, 0.18, 0.42);
  const wBack = wFront.clone();
  wBack.position.z = -0.38;
  const scBody = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.28, 0.72, 3, 0.08), scMint);
  scBody.position.set(0, 0.38, -0.22);
  scBody.castShadow = true;
  const scShield = new THREE.Mesh(new RoundedBoxGeometry(0.26, 0.56, 0.14, 3, 0.04), scCream);
  scShield.position.set(0, 0.48, 0.34);
  scShield.rotation.x = -0.18;
  scShield.castShadow = true;
  const scSeat = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.1, 0.42, 3, 0.04), toonMat({ color: 0x5c361e }));
  scSeat.position.set(0, 0.54, -0.16);
  const scHeadlamp = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 12), new THREE.MeshBasicMaterial({ color: 0xfff3c4 }));
  scHeadlamp.position.set(0, 0.76, 0.38);
  const scBar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.46, 8), ironMat);
  scBar.rotation.z = Math.PI / 2;
  scBar.position.set(0, 0.82, 0.28);
  const scSh = createContactShadow(0.45, 0.32);
  scSh.position.set(0, 0.016, 0);
  scooter.add(wFront, wBack, scBody, scShield, scSeat, scHeadlamp, scBar, scSh);
  root.add(scooter);

  // Classic Campus Lantern Post with Warm Glow Halo
  const lampPost = new THREE.Group();
  lampPost.position.set(-2.32, 0, -2.15);
  const postPole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.08, 2.75, 12), ironMat);
  postPole.position.y = 1.375;
  postPole.castShadow = true;
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 14), new THREE.MeshBasicMaterial({ color: 0xffefc9 }));
  lantern.position.y = 2.82;
  const lGlow = createGlowSprite({ color: 0xffe29c, size: 0.65, opacity: 0.35 });
  lGlow.position.y = 2.82;
  const lpSh = createContactShadow(0.22, 0.3);
  lpSh.position.y = 0.016;
  lampPost.add(postPole, lantern, lGlow, lpSh);
  root.add(lampPost);

  // Campus Trash Bin
  const binGroup = new THREE.Group();
  binGroup.position.set(1.38, 0, -1.62);
  const binBody = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.19, 0.62, 16), toonMat({ color: 0x3b6b51 }));
  binBody.position.y = 0.31;
  binBody.castShadow = true;
  const binRim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.025, 8, 20), ironMat);
  binRim.rotation.x = Math.PI / 2;
  binRim.position.y = 0.62;
  const binSh = createContactShadow(0.28, 0.32);
  binSh.position.y = 0.016;
  binGroup.add(binBody, binRim, binSh);
  root.add(binGroup);

  // Pitched-Roof Wooden Campus Bulletin Board with 3 Distinct Flyers + Pushpins
  const board = new THREE.Group();
  board.position.set(1.22, 0, -3.5);
  board.rotation.y = -0.28;
  const bPostL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.9, 0.08), benchWoodMat);
  bPostL.position.set(-0.62, 0.95, 0);
  const bPostR = bPostL.clone();
  bPostR.position.x = 0.62;
  const bPanel = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.85, 0.06), benchWoodMat);
  bPanel.position.y = 1.35;
  bPanel.castShadow = true;
  const bRoof = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.08, 0.34), roofMat);
  bRoof.position.y = 1.88;
  bRoof.castShadow = true;
  board.add(bPostL, bPostR, bPanel, bRoof);
  for (const [fx, fy, frot, fseed, pcol] of [
    [-0.36, 1.38, 0.04, 0, 0xc24942],
    [0.02, 1.34, -0.05, 1, 0xe3a544],
    [0.39, 1.39, 0.03, 2, 0x388556],
  ]) {
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.42), toonMat({ map: tex(campusFlyer(fseed)) }));
    fl.position.set(fx, fy, 0.036);
    fl.rotation.z = frot;
    const pin = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), toonMat({ color: pcol }));
    pin.position.set(fx, fy + 0.17, 0.045);
    board.add(fl, pin);
  }
  root.add(board);

  // Branching Toon Trees with Flared Roots + Multi-Tier Layered Foliage Crown
  const barkCanvas = bark(31);
  const barkMat = toonMat({ map: tex(barkCanvas, { repeat: [1, 2] }) });
  const canopies = [];
  function addTree(x, z, scale = 1) {
    const t = new THREE.Group();
    t.position.set(x, 0, z);
    t.scale.setScalar(scale);

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.22, 2.0, 10), barkMat);
    trunk.position.y = 1.0;
    trunk.rotation.z = 0.05;
    trunk.castShadow = true;
    t.add(trunk);
    for (let ri = 0; ri < 3; ri++) {
      const ra = (ri / 3) * Math.PI * 2 + 0.4;
      const rootFlare = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 0.45, 7), barkMat);
      rootFlare.position.set(Math.cos(ra) * 0.16, 0.1, Math.sin(ra) * 0.16);
      rootFlare.rotation.set(Math.sin(ra) * 0.9, 0, -Math.cos(ra) * 0.9);
      t.add(rootFlare);
    }

    const brL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 1.15, 8), barkMat);
    brL.position.set(-0.28, 2.1, 0.08);
    brL.rotation.z = 0.52;
    brL.castShadow = true;
    const brR = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.095, 1.1, 8), barkMat);
    brR.position.set(0.28, 2.05, -0.06);
    brR.rotation.z = -0.48;
    brR.castShadow = true;
    t.add(brL, brR);

    const foliageGroup = new THREE.Group();
    foliageGroup.position.y = 2.45;
    for (const [fx, fy, fz, r, c] of [
      [-0.45, -0.15, 0.15, 0.58, 0x355e24],
      [0.48, -0.12, -0.1, 0.62, 0x3b6828],
      [0, 0.24, 0, 0.88, 0x4b7f33],
      [-0.64, 0.04, 0.26, 0.62, 0x5c943d],
      [0.64, 0.08, -0.22, 0.66, 0x5c943d],
      [0.06, 0.72, 0.1, 0.64, 0x73a848],
      [-0.24, 0.58, -0.24, 0.52, 0x84b852],
    ]) {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), toonMat({ color: c }));
      puff.position.set(fx, fy, fz);
      puff.castShadow = true;
      foliageGroup.add(puff);
    }
    const tSh = createContactShadow(0.95, 0.24);
    tSh.position.y = 0.015;
    t.add(foliageGroup, tSh);
    canopies.push({ group: foliageGroup, phase: x + z });
    root.add(t);
  }
  addTree(-3.4, -2.5, 1.15);
  addTree(2.6, -2.9, 1.1);
  addTree(-2.9, -5.8, 1.3);
  addTree(3.0, -5.9, 1.25);

  function addBush(x, z, flowerCol) {
    const b = new THREE.Group();
    b.position.set(x, 0, z);
    const bushMat = toonMat({ color: 0x3d6e2d });
    for (const [bx, by, bz, br] of [[0, 0.18, 0, 0.24], [-0.16, 0.13, 0.06, 0.17], [0.16, 0.14, -0.05, 0.18]]) {
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(br, 1), bushMat);
      m.position.set(bx, by, bz);
      m.castShadow = true;
      b.add(m);
    }
    const flMat = toonMat({ color: flowerCol });
    for (let i = 0; i < 4; i++) {
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), flMat);
      fl.position.set((i - 1.5) * 0.09, 0.28 + (i % 2) * 0.05, i % 2 ? 0.08 : -0.06);
      b.add(fl);
    }
    root.add(b);
  }
  addBush(-2.1, 0.6, 0xe87b8e);
  addBush(1.85, 0.45, 0xf2cf66);
  addBush(-2.25, -1.3, 0xf2cf66);

  const sunBeam1 = createLightBeam({
    color: 0xffd78c,
    opacity: 0.13,
    topRadius: 0.45,
    bottomRadius: 1.95,
    height: 7.5,
    pos: [-1.4, 2.4, -1.2],
    rot: [0.32, 0, -0.78],
  });
  const sunBeam2 = createLightBeam({
    color: 0xffe09c,
    opacity: 0.1,
    topRadius: 0.35,
    bottomRadius: 1.55,
    height: 6.5,
    pos: [-2.6, 2.2, 0.3],
    rot: [0.25, 0, -0.82],
  });
  root.add(sunBeam1, sunBeam2);

  // === 7 DECOYS ===
  const decoyBottle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.042, 0.19, 14),
    new THREE.MeshPhysicalMaterial({ color: 0xc4e0ee, transparent: true, opacity: 0.52, roughness: 0.12 })
  );
  decoyBottle.position.set(1.06, 0.095, -1.42);
  decoyBottle.castShadow = true;
  root.add(decoyBottle);
  api.registerDecoy(decoyBottle);

  for (const [lx, ly, lz, col] of [
    [-0.35, 0.022, 1.05, 0xb59c3f],
    [-1.85, 0.022, 0.4, 0x5c8538],
    [0.82, 0.022, 0.32, 0xb59c3f],
    [-0.88, 0.022, -1.35, 0x5c8538],
  ]) {
    const dl = new THREE.Mesh(new THREE.CircleGeometry(0.06, 8), toonMat({ color: col, side: THREE.DoubleSide }));
    dl.rotation.x = -Math.PI / 2;
    dl.scale.set(1.4, 0.7, 1);
    dl.position.set(lx, ly, lz);
    root.add(dl);
    api.registerDecoy(dl);
  }

  const stoneDecoy = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 0), toonMat({ color: 0x8a857c }));
  stoneDecoy.scale.set(1.2, 0.5, 0.9);
  stoneDecoy.position.set(-1.55, 0.04, 0.62);
  root.add(stoneDecoy);
  api.registerDecoy(stoneDecoy);

  const flyerDecoy = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.38), toonMat({ color: 0xebe6da }));
  flyerDecoy.position.set(1.42, 1.32, -3.42);
  flyerDecoy.rotation.y = -0.28;
  root.add(flyerDecoy);
  api.registerDecoy(flyerDecoy);

  // === 6 TARGETS ===
  const jejakGroup = new THREE.Group();
  jejakGroup.position.set(-0.98, 0.024, 0.68);
  jejakGroup.rotation.y = 0.25;
  const printTex = draw(256, 256, (g) => {
    g.clearRect(0, 0, 256, 256);
    g.fillStyle = '#24160d';
    g.beginPath();
    g.ellipse(128, 86, 44, 58, 0, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.ellipse(128, 178, 34, 42, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#d89b3c';
    g.lineWidth = 5;
    for (let y = 52; y <= 112; y += 20) {
      g.beginPath();
      g.moveTo(96, y);
      g.lineTo(128, y - 10);
      g.lineTo(160, y);
      g.stroke();
    }
  });
  const printPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.36, 0.44),
    toonMat({ map: printTex, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 })
  );
  printPlane.rotation.x = -Math.PI / 2;
  printPlane.userData.noOutline = true;
  jejakGroup.add(printPlane);
  root.add(jejakGroup);
  api.registerTarget('jejak', jejakGroup, [0.44, 0.22, 0.5], [0, 0.04, 0]);

  const botolGroup = new THREE.Group();
  botolGroup.position.set(-0.48, 0.015, -0.22);
  const bBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.062, 0.27, 18),
    new THREE.MeshPhysicalMaterial({ color: 0x2274c9, roughness: 0.2, clearcoat: 0.8 })
  );
  bBody.position.y = 0.135;
  bBody.castShadow = true;
  const bCap = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.055, 0.055, 16), toonMat({ color: 0x182436 }));
  bCap.position.y = 0.295;
  const bShadow = createContactShadow(0.11, 0.34);
  botolGroup.add(bBody, bCap, bShadow);
  root.add(botolGroup);
  api.registerTarget('botol', botolGroup, [0.28, 0.36, 0.28], [0, 0.14, 0]);

  const earGroup = new THREE.Group();
  earGroup.position.set(-0.98, 0.49, -0.45);
  earGroup.rotation.y = 0.28;
  const whiteMat = toonMat({ color: 0xe3e7ef });
  const caseMesh = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.045, 0.09, 2, 0.016), whiteMat);
  caseMesh.castShadow = true;
  const bud1 = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), whiteMat);
  bud1.position.set(0.085, 0.01, 0.02);
  const bud2 = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), whiteMat);
  bud2.position.set(0.06, 0.01, 0.065);
  earGroup.add(caseMesh, bud1, bud2);
  root.add(earGroup);
  api.registerTarget('earphone', earGroup, [0.26, 0.2, 0.24], [0.03, 0.03, 0.02]);

  const rencanaGroup = new THREE.Group();
  rencanaGroup.position.set(-1.62, 0.49, -0.64);
  rencanaGroup.rotation.y = 0.42;
  const planTex = tex(
    paper({
      kind: 'lined',
      color: '#e5dbc3',
      ink: '#1d3c6e',
      title: 'RENCANA NILAI',
      lines: ['1. Konsul dosen wali', '2. Bagi bab tiap hari'],
      w: 384,
      h: 480,
      font: 'bold 26px "Segoe UI", sans-serif',
      spacing: 48,
      top: 140,
    })
  );
  const planMesh = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.012, 0.34), toonMat({ map: planTex }));
  planMesh.castShadow = true;
  rencanaGroup.add(planMesh);
  root.add(rencanaGroup);
  api.registerTarget('rencana', rencanaGroup, [0.34, 0.2, 0.38], [0, 0.04, 0]);

  const handukGroup = new THREE.Group();
  handukGroup.position.set(-1.65, 0.88, -0.88);
  handukGroup.rotation.y = 0.28;
  const towelMain = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.14, 0.11, 2, 0.03), toonMat({ color: 0xded6c5 }));
  towelMain.castShadow = true;
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.03, 0.115), toonMat({ color: 0x2d5894 }));
  stripe.position.y = -0.02;
  handukGroup.add(towelMain, stripe);
  root.add(handukGroup);
  api.registerTarget('handuk', handukGroup, [0.34, 0.26, 0.24], [0, 0, 0]);

  const daunGroup = new THREE.Group();
  daunGroup.position.set(0.68, 0.028, 0.62);
  daunGroup.rotation.y = -0.4;
  const heartShape = new THREE.Shape();
  heartShape.moveTo(0, 0.045);
  heartShape.bezierCurveTo(0.055, 0.095, 0.11, 0.02, 0, -0.075);
  heartShape.bezierCurveTo(-0.11, 0.02, -0.055, 0.095, 0, 0.045);
  const leafGeo = new THREE.ExtrudeGeometry(heartShape, { depth: 0.006, bevelEnabled: false });
  const leafMesh = new THREE.Mesh(leafGeo, toonMat({ color: 0xe06e26 }));
  leafMesh.rotation.x = -Math.PI / 2;
  leafMesh.castShadow = true;
  daunGroup.add(leafMesh);
  root.add(daunGroup);
  api.registerTarget('daun', daunGroup, [0.28, 0.2, 0.28], [0, 0.03, 0]);

  const fallingLeaves = Array.from({ length: 14 }, (_, i) => {
    const fl = new THREE.Mesh(
      new THREE.PlaneGeometry(0.075, 0.05),
      toonMat({ color: i % 2 ? 0xd88434 : 0x8db344, side: THREE.DoubleSide })
    );
    fl.position.set(-3 + Math.random() * 5.6, 1.2 + Math.random() * 2.5, -3 + Math.random() * 4.5);
    fl.userData.noOutline = true;
    fl.raycast = () => {};
    root.add(fl);
    return { mesh: fl, sp: 0.25 + Math.random() * 0.25, ph: Math.random() * 6 };
  });

  const pollen = createDustMotes({ count: 75, center: [-0.4, 1.2, -0.5], spread: [5.5, 2.2, 5], color: 0xffe4a8, size: 0.05 });
  root.add(pollen.points);

  const birds = Array.from({ length: 2 }, (_, i) => {
    const b = new THREE.Group();
    const wMat = new THREE.MeshBasicMaterial({ color: 0x2b2d38, side: THREE.DoubleSide });
    const wL = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.05), wMat);
    wL.position.x = -0.09;
    const wR = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.05), wMat);
    wR.position.x = 0.09;
    b.add(wL, wR);
    b.position.set(-5 + i * 2.2, 3.6 + i * 0.4, -7.2);
    b.traverse((o) => {
      o.userData.noOutline = true;
      o.raycast = () => {};
    });
    root.add(b);
    return { group: b, wL, wR, offset: i * 3.5 };
  });

  return {
    camStart: new THREE.Vector3(-0.05, 2.65, 4.95),
    camEnd: new THREE.Vector3(-0.08, 1.92, 3.72),
    lookAt: new THREE.Vector3(-0.22, 0.65, -0.45),
    bgColor: 0xd0a672,
    envIntensity: 0.25,
    inkColor: 0x262018,
    inkStrength: 0.46,
    rimColor: 0xffe49e,
    rimStrength: 0.36,
    shadowTint: 0x7a96c9,
    shadowLift: 0.22,
    bloomStrength: 0.22,
    bloomThreshold: 0.90,
    update(dt, t) {
      sunBeam1.material.uniforms.uTime.value = t;
      sunBeam2.material.uniforms.uTime.value = t;
      puddleMat.uniforms.uTime.value = t;
      grassWindUniform.value = t;
      pollen.update(t);

      canopies.forEach((c) => {
        c.group.rotation.z = Math.sin(t * 0.9 + c.phase) * 0.03;
      });

      for (const fl of fallingLeaves) {
        fl.mesh.position.y -= fl.sp * dt;
        fl.mesh.position.x += Math.sin(t * 1.4 + fl.ph) * 0.18 * dt;
        fl.mesh.rotation.x += dt * 1.1;
        fl.mesh.rotation.z += dt * 0.9;
        if (fl.mesh.position.y < 0.05) fl.mesh.position.y = 3.2;
      }

      for (const b of birds) {
        const bx = ((t * 0.65 + b.offset) % 12) - 6;
        b.group.position.x = bx;
        const flap = Math.sin(t * 6.5 + b.offset) * 0.45;
        b.wL.rotation.z = flap;
        b.wR.rotation.z = -flap;
      }
    },
  };
}
