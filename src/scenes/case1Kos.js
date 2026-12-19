// Case 1: Ruang Belajar Bersama, Kos Melati (Malam, 23.40) — Cozy Illustrated Diorama
// Stepped toon shading + baked corner AO + dorm bed corner + Nusantara batik rug + student backpack + posters.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { wood, fabric, plaster, paper, cork, posterArt, batikRug, bakeRoomAO, draw, tex, bumpTex, star, softDot, laptopScreenTex, keyboardTex, bookSpineTex } from '../textures.js';
import { toonMat, createLightBeam, createDustMotes, createContactShadow, createGlowSprite } from './sceneManager.js';

export function buildCase1(root, scene, api) {
  scene.fog = new THREE.FogExp2(0x0b101e, 0.042);

  // --- Chiaroscuro Toon Lighting ---
  const hemi = new THREE.HemisphereLight(0x637ec2, 0x332216, 0.55);
  root.add(hemi);

  const moonLight = new THREE.DirectionalLight(0x88b0ff, 1.85);
  moonLight.position.set(-4.8, 3.6, 0.85);
  moonLight.castShadow = true;
  moonLight.shadow.mapSize.set(2048, 2048);
  moonLight.shadow.bias = -0.0004;
  moonLight.shadow.normalBias = 0.018;
  const mc = moonLight.shadow.camera;
  mc.near = 0.5;
  mc.far = 14;
  mc.left = -4.5;
  mc.right = 4.5;
  mc.top = 3.5;
  mc.bottom = -2.5;
  root.add(moonLight);

  const deskSpot = new THREE.SpotLight(0xffb85c, 8.8, 7.8, Math.PI / 2.9, 0.58, 1.3);
  deskSpot.position.set(-0.98, 2.08, -0.35);
  deskSpot.target.position.set(-0.15, 0.78, -0.05);
  deskSpot.castShadow = true;
  deskSpot.shadow.mapSize.set(1024, 1024);
  deskSpot.shadow.bias = -0.0005;
  root.add(deskSpot);
  root.add(deskSpot.target);

  const laptopGlow = new THREE.PointLight(0x94c4ff, 0.75, 2.2, 1.8);
  laptopGlow.position.set(-0.32, 1.15, 0.05);
  root.add(laptopGlow);

  const fairyFill = new THREE.PointLight(0xffb454, 1.05, 5.5, 1.5);
  fairyFill.position.set(0.35, 2.48, -1.6);
  root.add(fairyFill);

  const shelfBounce = new THREE.PointLight(0xffdfb0, 0.72, 1.85, 1.5);
  shelfBounce.position.set(-1.82, 0.96, -1.12);
  root.add(shelfBounce);

  // --- Room Shell with Baked Corner AO ---
  const floorCanvas = bakeRoomAO(wood({ base: '#754b2e', dark: '#4b2c17', light: '#956642', planks: 7, seed: 3 }), { top: 0.25, bottom: 0, left: 0.2, right: 0.2 });
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(8.8, 6.4),
    toonMat({ map: tex(floorCanvas, { repeat: [2.6, 2.6] }), bumpMap: bumpTex(floorCanvas, { repeat: [2.6, 2.6] }), bumpScale: 0.012 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  const plasterCanvas = bakeRoomAO(plaster('#cbbeaa', 12, { pattern: true }), { top: 0.26, bottom: 0.22, left: 0.28, right: 0.28 });
  const wallMat = toonMat({ map: tex(plasterCanvas, { repeat: [1, 1] }), bumpMap: bumpTex(plasterCanvas, { repeat: [1, 1] }), bumpScale: 0.006 });
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 3.8), wallMat);
  backWall.position.set(0.2, 1.9, -1.9);
  backWall.receiveShadow = true;
  root.add(backWall);

  const wainscotCanvas = bakeRoomAO(wood({ base: '#503320', dark: '#301c10', light: '#6c472f', planks: 12, seed: 18, vertical: true }), { top: 0.14, bottom: 0.35, left: 0.2, right: 0.2 });
  const wainscotMat = toonMat({ map: tex(wainscotCanvas, { repeat: [3.2, 1] }) });
  const backWainscot = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.96, 0.03), wainscotMat);
  backWainscot.position.set(0.2, 0.48, -1.885);
  backWainscot.receiveShadow = true;
  root.add(backWainscot);

  const trimMat = toonMat({ color: 0x3b2416 });
  const chairRail = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.055, 0.055), trimMat);
  chairRail.position.set(0.2, 0.97, -1.875);
  const crownTrim = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.09, 0.07), trimMat);
  crownTrim.position.set(0.2, 3.22, -1.87);
  root.add(chairRail, crownTrim);

  // Left wall with window opening
  const leftPlaster = bakeRoomAO(plaster('#c1b49e', 15), { top: 0.22, bottom: 0.2, left: 0.2, right: 0.2 });
  const leftWallMat = toonMat({ map: tex(leftPlaster) });
  const lwBottom = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 0.96), wainscotMat);
  lwBottom.rotation.y = Math.PI / 2;
  lwBottom.position.set(-2.95, 0.48, 0.4);
  lwBottom.receiveShadow = true;
  const lwTop = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 1.05), leftWallMat);
  lwTop.rotation.y = Math.PI / 2;
  lwTop.position.set(-2.95, 3.18, 0.4);
  const lwBack = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.75), leftWallMat);
  lwBack.rotation.y = Math.PI / 2;
  lwBack.position.set(-2.95, 1.82, -1.52);
  lwBack.receiveShadow = true;
  const lwFront = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 1.75), leftWallMat);
  lwFront.rotation.y = Math.PI / 2;
  lwFront.position.set(-2.95, 1.82, 1.86);
  root.add(lwBottom, lwTop, lwBack, lwFront);

  // Night Sky & City Bokeh
  const skyTex = draw(256, 256, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, '#070b1a');
    grd.addColorStop(0.6, '#121e3f');
    grd.addColorStop(1, '#1c2c52');
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
    const mg = g.createRadialGradient(170, 68, 4, 170, 68, 48);
    mg.addColorStop(0, 'rgba(218,232,255,0.6)');
    mg.addColorStop(1, 'rgba(218,232,255,0)');
    g.fillStyle = mg;
    g.fillRect(110, 15, 120, 110);
    g.fillStyle = '#e5eeff';
    g.beginPath();
    g.arc(170, 68, 20, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#0b142d';
    g.beginPath();
    g.arc(178, 62, 16, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#080d1a';
    g.fillRect(0, 185, w, 71);
    g.fillRect(14, 152, 42, 104);
    g.fillRect(68, 166, 48, 90);
    g.fillRect(172, 158, 56, 98);
    g.fillStyle = '#ffc863';
    for (const [wx, wy] of [[26, 170], [38, 188], [82, 182], [96, 202], [188, 174], [206, 196]]) {
      g.fillRect(wx, wy, 7, 9);
    }
  });
  const skyBackdrop = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.5), new THREE.MeshBasicMaterial({ map: skyTex }));
  skyBackdrop.rotation.y = Math.PI / 2;
  skyBackdrop.position.set(-3.5, 1.86, -0.32);
  skyBackdrop.userData.noOutline = true;
  root.add(skyBackdrop);

  // Beveled Window Frame + Sill Succulent
  const winFrame = new THREE.Group();
  winFrame.position.set(-2.92, 1.82, -0.32);
  const fTop = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 1.72), trimMat);
  fTop.position.y = 0.87;
  const fBot = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 1.78), trimMat);
  fBot.position.set(0.05, -0.87, 0);
  fBot.receiveShadow = true;
  const fL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.74, 0.09), trimMat);
  fL.position.z = -0.8;
  const fR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.74, 0.09), trimMat);
  fR.position.z = 0.8;
  const fMid = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.68, 0.05), trimMat);
  winFrame.add(fTop, fBot, fL, fR, fMid);
  root.add(winFrame);

  const sillPlant = new THREE.Group();
  sillPlant.position.set(-2.85, 1.0, 0.14);
  const sPot = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.045, 0.09, 12), toonMat({ color: 0xbd6b46 }));
  sPot.castShadow = true;
  const sSucc = new THREE.Mesh(new THREE.DodecahedronGeometry(0.055, 1), toonMat({ color: 0x4f8c56 }));
  sSucc.position.y = 0.075;
  sillPlant.add(sPot, sSucc);
  root.add(sillPlant);

  const rainCanvas = document.createElement('canvas');
  rainCanvas.width = 256;
  rainCanvas.height = 256;
  const rainCtx = rainCanvas.getContext('2d');
  const rainTex = new THREE.CanvasTexture(rainCanvas);
  rainTex.colorSpace = THREE.SRGBColorSpace;
  const drops = Array.from({ length: 42 }, () => ({
    x: Math.random() * 256,
    y: Math.random() * 256,
    sp: 60 + Math.random() * 80,
    len: 10 + Math.random() * 18,
  }));
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(1.56, 1.68),
    new THREE.MeshBasicMaterial({ map: rainTex, transparent: true, opacity: 0.44, depthWrite: false })
  );
  glass.rotation.y = Math.PI / 2;
  glass.position.set(-2.93, 1.82, -0.32);
  glass.userData.noOutline = true;
  root.add(glass);

  const curtainMat = toonMat({ map: tex(fabric('#778fae', 21), { repeat: [1, 2] }), transparent: true, opacity: 0.9, side: THREE.DoubleSide });
  const curtain = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.21, 1.98, 12, 1, false, 0, Math.PI), curtainMat);
  curtain.position.set(-2.8, 1.84, -1.04);
  curtain.rotation.y = 0.4;
  const curtainR = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.98, 12, 1, false, 0, Math.PI), curtainMat);
  curtainR.position.set(-2.8, 1.84, 0.44);
  curtainR.rotation.y = 2.6;
  root.add(curtain, curtainR);

  const moonBeam = createLightBeam({
    color: 0x7ba4ff,
    opacity: 0.16,
    topRadius: 0.52,
    bottomRadius: 1.55,
    height: 4.5,
    pos: [-1.45, 1.48, -0.32],
    rot: [0.05, 0, -0.95],
  });
  root.add(moonBeam);

  // Nusantara Geometric Batik Rug
  const rug = new THREE.Mesh(
    new RoundedBoxGeometry(2.85, 0.022, 1.85, 2, 0.01),
    toonMat({ map: tex(batikRug(21)) })
  );
  rug.position.set(-0.22, 0.011, 0.45);
  rug.receiveShadow = true;
  root.add(rug);

  // --- Lived-In Kos Props: Dorm Bed Corner (right-back/side), Slippers, Backpack, Wall Posters ---
  const bedGroup = new THREE.Group();
  bedGroup.position.set(2.38, 0, -0.78);
  const bedFrame = new THREE.Mesh(new RoundedBoxGeometry(1.35, 0.36, 1.9, 2, 0.02), trimMat);
  bedFrame.position.y = 0.18;
  bedFrame.castShadow = true;
  bedFrame.receiveShadow = true;
  const headboard = new THREE.Mesh(new RoundedBoxGeometry(1.38, 0.92, 0.08, 2, 0.02), trimMat);
  headboard.position.set(0, 0.46, -0.92);
  headboard.castShadow = true;
  const mattress = new THREE.Mesh(new RoundedBoxGeometry(1.26, 0.18, 1.82, 2, 0.03), toonMat({ color: 0xe6dece }));
  mattress.position.y = 0.42;
  const duvet = new THREE.Mesh(new RoundedBoxGeometry(1.3, 0.12, 1.24, 3, 0.04), toonMat({ map: tex(fabric('#2f486e', 83, { stripes: '#c98836' })) }));
  duvet.position.set(0, 0.48, 0.28);
  duvet.castShadow = true;
  const pillow = new THREE.Mesh(new RoundedBoxGeometry(0.55, 0.12, 0.36, 3, 0.04), toonMat({ color: 0xf4ede0 }));
  pillow.position.set(0.05, 0.54, -0.68);
  pillow.rotation.y = 0.12;
  pillow.castShadow = true;
  const accentPillow = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.1, 0.28, 3, 0.04), toonMat({ color: 0xc98836 }));
  accentPillow.position.set(-0.24, 0.58, -0.62);
  accentPillow.rotation.set(0.18, 0.32, 0.1);
  accentPillow.castShadow = true;
  const throwBlanket = new THREE.Mesh(new RoundedBoxGeometry(1.32, 0.06, 0.38, 3, 0.025), toonMat({ color: 0xd4963f }));
  throwBlanket.position.set(0, 0.54, 0.66);
  throwBlanket.castShadow = true;
  const sideCube = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.44, 0.32, 2, 0.02), trimMat);
  sideCube.position.set(-0.9, 0.22, -0.78);
  sideCube.castShadow = true;
  bedGroup.add(bedFrame, headboard, mattress, duvet, pillow, accentPillow, throwBlanket, sideCube);
  root.add(bedGroup);

  // Cozy Bedroom Slippers beside rug
  for (const [sx, sz, rot] of [[1.28, 0.22, -0.2], [1.44, 0.28, -0.05]]) {
    const sl = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.04, 0.24, 2, 0.015), toonMat({ color: 0xc98836 }));
    sl.position.set(sx, 0.02, sz);
    sl.rotation.y = rot;
    sl.castShadow = true;
    const slSh = createContactShadow(0.15, 0.26);
    slSh.position.set(sx, 0.004, sz);
    root.add(sl, slSh);
  }

  // Student Backpack leaning against desk leg
  const packGroup = new THREE.Group();
  packGroup.position.set(-1.7, 0.24, -0.18);
  packGroup.rotation.set(0.15, 0.45, -0.1);
  const packBody = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.44, 0.18, 3, 0.04), toonMat({ color: 0x385e54 }));
  packBody.castShadow = true;
  const packPocket = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.2, 0.06, 2, 0.02), toonMat({ color: 0xd4963f }));
  packPocket.position.set(0, -0.08, 0.1);
  const packSh = createContactShadow(0.28, 0.3);
  packSh.position.set(-1.7, 0.005, -0.18);
  packGroup.add(packBody, packPocket);
  root.add(packGroup, packSh);

  // Framed Wall Posters (right side of back wall)
  for (const [px, py, seed, rot] of [[1.95, 2.02, 0, -0.03], [2.48, 1.88, 1, 0.04]]) {
    const pf = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.54, 0.025), trimMat);
    pf.position.set(px, py, -1.875);
    pf.rotation.z = rot;
    const pa = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.48), toonMat({ map: tex(posterArt(seed)) }));
    pa.position.set(px, py, -1.86);
    pa.rotation.z = rot;
    root.add(pf, pa);
  }

  // --- Shared Study Desk ---
  const deskWoodCanvas = wood({ base: '#8d5b34', dark: '#5a341a', light: '#ad7749', planks: 4, seed: 44 });
  const deskMat = toonMat({ map: tex(deskWoodCanvas), bumpMap: bumpTex(deskWoodCanvas), bumpScale: 0.01 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd49c3d, roughness: 0.28, metalness: 0.82 });

  const deskGroup = new THREE.Group();
  deskGroup.position.set(-0.22, 0, -0.45);
  const deskTop = new THREE.Mesh(new RoundedBoxGeometry(2.75, 0.075, 1.18, 3, 0.018), deskMat);
  deskTop.position.set(0, 0.78, 0);
  deskTop.castShadow = true;
  deskTop.receiveShadow = true;
  deskGroup.add(deskTop);

  const drawerUnit = new THREE.Mesh(new RoundedBoxGeometry(0.54, 0.72, 1.02, 2, 0.015), deskMat);
  drawerUnit.position.set(1.04, 0.37, 0);
  drawerUnit.castShadow = true;
  drawerUnit.receiveShadow = true;
  deskGroup.add(drawerUnit);
  for (const dy of [0.22, 0.48, 0.64]) {
    const face = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.14, 0.02, 2, 0.005), deskMat);
    face.position.set(1.04, dy, 0.51);
    const pull = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.016, 0.025), brassMat);
    pull.position.set(1.04, dy, 0.53);
    deskGroup.add(face, pull);
  }
  for (const [lx, lz] of [[-1.26, -0.48], [-1.26, 0.48]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.75, 0.08), deskMat);
    leg.position.set(lx, 0.375, lz);
    leg.castShadow = true;
    deskGroup.add(leg);
  }
  root.add(deskGroup);

  // Chair with Cushion
  const chairGroup = new THREE.Group();
  chairGroup.position.set(-1.12, 0, 0.38);
  chairGroup.rotation.y = 0.45;
  const seat = new THREE.Mesh(new RoundedBoxGeometry(0.52, 0.05, 0.48, 2, 0.015), deskMat);
  seat.position.y = 0.46;
  seat.castShadow = true;
  const cushion = new THREE.Mesh(new RoundedBoxGeometry(0.44, 0.055, 0.4, 3, 0.022), toonMat({ map: tex(fabric('#c48836', 71)) }));
  cushion.position.y = 0.51;
  cushion.castShadow = true;
  const backRest = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.48, 0.05, 2, 0.015), deskMat);
  backRest.position.set(0, 0.74, 0.21);
  backRest.castShadow = true;
  chairGroup.add(seat, cushion, backRest);
  for (const [cx, cz] of [[-0.21, -0.19], [0.21, -0.19], [-0.21, 0.19], [0.21, 0.19]]) {
    const cl = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.018, 0.46, 8), deskMat);
    cl.position.set(cx, 0.23, cz);
    cl.castShadow = true;
    const csh = createContactShadow(0.08, 0.24);
    csh.position.set(cx, 0.004, cz);
    chairGroup.add(cl, csh);
  }
  root.add(chairGroup);

  // Banker's Desk Lamp (articulated arm + glowing inner shade + halo sprite)
  const lampGroup = new THREE.Group();
  lampGroup.position.set(-1.32, 0.82, -0.72);
  const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.035, 18), brassMat);
  const lArm = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.34, 10), brassMat);
  lArm.position.set(0.04, 0.17, 0.03);
  lArm.rotation.z = -0.22;
  const lKnuckle = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.036, 10), brassMat);
  lKnuckle.rotation.x = Math.PI / 2;
  lKnuckle.position.set(0.08, 0.34, 0.06);
  const lArm2 = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.015, 0.24, 10), brassMat);
  lArm2.position.set(0.14, 0.44, 0.09);
  lArm2.rotation.z = -0.45;
  const lShade = new THREE.Mesh(
    new THREE.ConeGeometry(0.15, 0.19, 20, 1, true),
    toonMat({ color: 0x295446, emissive: 0xffc86b, emissiveIntensity: 0.22, side: THREE.DoubleSide })
  );
  lShade.position.set(0.19, 0.53, 0.12);
  lShade.rotation.z = -0.65;
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 12), new THREE.MeshBasicMaterial({ color: 0xfff0b8 }));
  bulb.position.set(0.19, 0.5, 0.12);
  const lampHalo = createGlowSprite({ color: 0xffd888, size: 0.34, opacity: 0.36 });
  lampHalo.position.set(0.19, 0.49, 0.12);
  const lSh = createContactShadow(0.18, 0.32);
  lSh.position.y = 0.002;
  lampGroup.add(lBase, lArm, lKnuckle, lArm2, lShade, bulb, lampHalo, lSh);
  root.add(lampGroup);

  const lampBeam = createLightBeam({
    color: 0xffc66e,
    opacity: 0.13,
    topRadius: 0.12,
    bottomRadius: 0.62,
    height: 0.9,
    pos: [-0.95, 1.0, -0.45],
    rot: [0.15, 0, -0.46],
  });
  root.add(lampBeam);

  // Dark Woven Desk Mat + Mouse + Open Spiral Notebook
  const deskMatPad = new THREE.Mesh(
    new RoundedBoxGeometry(1.18, 0.008, 0.56, 2, 0.004),
    toonMat({ color: 0x222a3a, noRim: true })
  );
  deskMatPad.position.set(-0.2, 0.822, -0.34);
  deskMatPad.receiveShadow = true;
  root.add(deskMatPad);

  const mouseMesh = new THREE.Mesh(
    new RoundedBoxGeometry(0.068, 0.026, 0.11, 3, 0.012),
    toonMat({ color: 0x2e3440 })
  );
  mouseMesh.position.set(0.14, 0.836, -0.26);
  mouseMesh.rotation.y = -0.12;
  mouseMesh.castShadow = true;
  const mouseWheel = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.012, 0.024), brassMat);
  mouseWheel.position.set(0.136, 0.848, -0.29);
  const mouseSh = createContactShadow(0.09, 0.26);
  mouseSh.position.set(0.14, 0.828, -0.26);
  root.add(mouseMesh, mouseWheel, mouseSh);

  const spiralBook = new THREE.Group();
  spiralBook.position.set(-0.74, 0.824, -0.04);
  spiralBook.rotation.y = 0.18;
  const sbCover = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.012, 0.2, 2, 0.004), toonMat({ color: 0x456b5e }));
  const sbPage = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.175), toonMat({ map: tex(paper({ kind: 'lined', color: '#f2ead6', lines: ['Bab 3: Metopen', '- Kuesioner OK'], ink: '#32415c' })) }));
  sbPage.rotation.x = -Math.PI / 2;
  sbPage.position.y = 0.007;
  spiralBook.add(sbCover, sbPage);
  root.add(spiralBook);

  // Open Laptop with Rich Document UI + Chiclet Keyboard
  const laptop = new THREE.Group();
  laptop.position.set(-0.34, 0.826, -0.48);
  laptop.rotation.y = 0.06;
  const lBody = new THREE.Mesh(new RoundedBoxGeometry(0.52, 0.02, 0.36, 2, 0.006), new THREE.MeshStandardMaterial({ color: 0x353b47, roughness: 0.35, metalness: 0.65 }));
  lBody.castShadow = true;
  const lKeys = new THREE.Mesh(new THREE.PlaneGeometry(0.47, 0.31), new THREE.MeshBasicMaterial({ map: tex(keyboardTex()) }));
  lKeys.rotation.x = -Math.PI / 2;
  lKeys.position.y = 0.011;
  lKeys.userData.noOutline = true;
  const lScreenBack = new THREE.Mesh(new RoundedBoxGeometry(0.52, 0.34, 0.018, 2, 0.005), new THREE.MeshStandardMaterial({ color: 0x282d38, roughness: 0.35, metalness: 0.65 }));
  lScreenBack.position.set(0, 0.17, -0.18);
  lScreenBack.rotation.x = -0.16;
  const lScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.3), new THREE.MeshBasicMaterial({ map: tex(laptopScreenTex()) }));
  lScreen.position.set(0, 0.17, -0.169);
  lScreen.rotation.x = -0.16;
  const camDot = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 8), new THREE.MeshBasicMaterial({ color: 0x6ce89c }));
  camDot.position.set(0, 0.326, -0.194);
  const lapSh = createContactShadow(0.38, 0.34);
  lapSh.position.y = 0.002;
  laptop.add(lBody, lKeys, lScreenBack, lScreen, camDot, lapSh);
  root.add(laptop);

  // Smartphone
  const phone = new THREE.Group();
  phone.position.set(-0.96, 0.825, -0.18);
  phone.rotation.y = 0.25;
  const pCase = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.014, 0.2, 2, 0.005), new THREE.MeshStandardMaterial({ color: 0x1b1e26, roughness: 0.3, metalness: 0.45 }));
  const phoneScreenMat = new THREE.MeshBasicMaterial({ color: 0x26324d });
  const pScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.092, 0.176), phoneScreenMat);
  pScreen.rotation.x = -Math.PI / 2;
  pScreen.position.y = 0.008;
  const phSh = createContactShadow(0.12, 0.28);
  phSh.position.y = 0.001;
  phone.add(pCase, pScreen, phSh);
  root.add(phone);

  // Fairy Lights with Soft Warm Halos
  const bulbMats = [];
  const bulbHalos = [];
  const wirePts = [];
  for (let i = 0; i <= 16; i++) {
    const x = -2.3 + (i / 16) * 4.9;
    const y = 2.78 - Math.sin((i / 16) * Math.PI) * 0.28 + Math.sin(i * 1.9) * 0.06;
    wirePts.push(new THREE.Vector3(x, y, -1.85));
    if (i > 0 && i < 16) {
      const m = new THREE.MeshBasicMaterial({ color: 0xffd580 });
      bulbMats.push(m);
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), m);
      b.position.set(x, y - 0.03, -1.84);
      b.userData.noOutline = true;
      const halo = createGlowSprite({ color: 0xffcf73, size: 0.26, opacity: 0.42 });
      halo.position.set(x, y - 0.03, -1.83);
      bulbHalos.push(halo);
      root.add(b, halo);
    }
  }
  const wire = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wirePts), 32, 0.006, 6, false), trimMat);
  root.add(wire);

  // Bookshelf with Titled Spine Books, Leaning Photo, and Trailing Potted Ivy
  const shelfGroup = new THREE.Group();
  shelfGroup.position.set(-2.15, 0, -1.48);
  const sBack = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.98, 0.04), deskMat);
  sBack.position.set(0, 0.99, -0.16);
  const sSideL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.98, 0.36), deskMat);
  sSideL.position.set(-0.45, 0.99, 0);
  const sSideR = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.98, 0.36), deskMat);
  sSideR.position.set(0.45, 0.99, 0);
  shelfGroup.add(sBack, sSideL, sSideR);
  for (const sy of [0.06, 0.68, 1.32, 1.94]) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.04, 0.36), deskMat);
    plank.position.y = sy;
    plank.castShadow = true;
    plank.receiveShadow = true;
    shelfGroup.add(plank);
  }
  const bookSpecs = [
    ['AKUNTANSI', '#b3433b', '#f2cf7a'],
    ['STATISTIKA', '#3e6f8c', '#e8d49c'],
    ['SISTEM', '#d19434', '#2c3d55'],
    ['METOPEN', '#418259', '#f2cf7a'],
    ['BIOLOGI', '#6f578c', '#e6c57a'],
    ['DESAIN', '#a36238', '#f2e0b6'],
    ['REHAT', '#2d576e', '#e5a84c'],
  ];
  for (let b = 0; b < bookSpecs.length; b++) {
    const [title, bg, acc] = bookSpecs[b];
    const bh = 0.24 + (b % 3) * 0.05;
    const spineTex = tex(bookSpineTex(title, bg, acc));
    const book = new THREE.Mesh(
      new RoundedBoxGeometry(0.065, bh, 0.24, 2, 0.006),
      toonMat({ map: spineTex })
    );
    book.position.set(-0.33 + b * 0.075, 1.34 + bh / 2, 0);
    if (b === 6) {
      book.rotation.z = -0.22;
      book.position.x += 0.04;
    }
    book.castShadow = true;
    shelfGroup.add(book);
  }
  // Small leaning photo frame on shelf 2
  const miniFrame = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.18, 0.02, 1, 0.005), trimMat);
  miniFrame.position.set(0.24, 0.79, 0.02);
  miniFrame.rotation.set(-0.14, -0.22, 0);
  const miniPic = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.15), toonMat({ map: tex(posterArt(2)) }));
  miniPic.position.set(0.24, 0.79, 0.032);
  miniPic.rotation.set(-0.14, -0.22, 0);
  shelfGroup.add(miniFrame, miniPic);

  // Storage box on bottom shelf
  const boxBin = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.22, 0.26, 2, 0.015), toonMat({ color: 0xc2924c }));
  boxBin.position.set(-0.18, 0.19, 0);
  shelfGroup.add(boxBin);

  // Potted Ivy with Trailing Curved Vines + Leaves
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.16, 14), toonMat({ color: 0xb5643f }));
  pot.position.set(0.2, 2.04, 0);
  shelfGroup.add(pot);
  const vineLeafMat = toonMat({ color: 0x3b7a4b });
  for (let l = 0; l < 6; l++) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), vineLeafMat);
    leaf.scale.set(1.3, 0.45, 0.8);
    leaf.position.set(0.2 + Math.cos(l * 1.05) * 0.09, 2.15 + (l % 2) * 0.04, Math.sin(l * 1.05) * 0.09);
    leaf.rotation.y = l;
    shelfGroup.add(leaf);
  }
  for (const [vx, dropLen] of [[0.28, 0.46], [0.36, 0.62], [0.16, 0.34]]) {
    const pts = [
      new THREE.Vector3(vx, 2.12, 0.06),
      new THREE.Vector3(vx + 0.16, 1.98, 0.14),
      new THREE.Vector3(vx + 0.22, 1.98 - dropLen * 0.5, 0.19),
      new THREE.Vector3(vx + 0.2, 1.98 - dropLen, 0.21),
    ];
    const curve = new THREE.CatmullRomCurve3(pts);
    const stem = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.008, 6, false), toonMat({ color: 0x2c5c37 }));
    shelfGroup.add(stem);
    for (let li = 1; li <= 4; li++) {
      const lp = curve.getPoint(li / 4);
      const vLeaf = new THREE.Mesh(new THREE.SphereGeometry(0.036, 7, 7), vineLeafMat);
      vLeaf.scale.set(1.25, 0.32, 0.85);
      vLeaf.position.copy(lp);
      vLeaf.rotation.set(0.4, li * 0.8, 0.3);
      shelfGroup.add(vLeaf);
    }
  }
  root.add(shelfGroup);

  // Corkboard
  const corkCanvas = cork(41);
  const corkBoard = new THREE.Group();
  corkBoard.position.set(0.75, 1.72, -1.86);
  const cFrame = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.74, 0.04), trimMat);
  const cBoard = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.64, 0.045), toonMat({ map: tex(corkCanvas, { repeat: [1.5, 1] }) }));
  const polaroid = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.22), toonMat({ color: 0xebe3d2 }));
  polaroid.position.set(0.32, 0.06, 0.028);
  polaroid.rotation.z = 0.08;
  const polInner = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.14), toonMat({ color: 0x4b6a88 }));
  polInner.position.set(0.32, 0.08, 0.03);
  polInner.rotation.z = 0.08;
  corkBoard.add(cFrame, cBoard, polaroid, polInner);
  root.add(corkBoard);

  // === 3 DECOYS ===
  const decoyBook = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.032, 0.36, 2, 0.006), toonMat({ color: 0x355373 }));
  decoyBook.position.set(0.62, 0.836, -0.22);
  decoyBook.rotation.y = -0.22;
  decoyBook.castShadow = true;
  const dbSh = createContactShadow(0.24, 0.28);
  dbSh.position.set(0.62, 0.82, -0.22);
  root.add(decoyBook, dbSh);
  api.registerDecoy(decoyBook);

  const decoyGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.048, 0.04, 0.14, 16),
    new THREE.MeshPhysicalMaterial({ color: 0xd0e6f5, transparent: true, opacity: 0.45, roughness: 0.12 })
  );
  decoyGlass.position.set(-1.18, 0.89, -0.28);
  const dgSh = createContactShadow(0.08, 0.26);
  dgSh.position.set(-1.18, 0.82, -0.28);
  root.add(decoyGlass, dgSh);
  api.registerDecoy(decoyGlass);

  const decoyNote = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.14), toonMat({ color: 0x6ea6d4 }));
  decoyNote.position.set(0.75, 1.78, -1.83);
  decoyNote.rotation.z = -0.06;
  root.add(decoyNote);
  api.registerDecoy(decoyNote);

  // === 6 TARGETS ===
  const kalenderGroup = new THREE.Group();
  kalenderGroup.position.set(-0.52, 1.82, -1.86);
  const calTex = tex(
    paper({
      kind: 'grid',
      color: '#ebe2cc',
      ink: '#a8332f',
      title: 'DEADLINE UTS',
      lines: ['Sen: Makalah SI', 'Rab: Kuis Stats', 'Jum: Laporan!'],
      w: 512,
      h: 512,
      font: 'bold 34px "Segoe UI", sans-serif',
      spacing: 62,
      top: 165,
    })
  );
  const calBoard = new THREE.Mesh(new RoundedBoxGeometry(0.64, 0.72, 0.03, 2, 0.008), toonMat({ map: calTex }));
  const calTopBar = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.07, 0.04), toonMat({ color: 0xc24942 }));
  calTopBar.position.y = 0.34;
  const calGlintMat = new THREE.MeshBasicMaterial({ color: 0xffe48f, transparent: true, opacity: 0.32 });
  const calGlint = new THREE.Mesh(new THREE.RingGeometry(0.37, 0.42, 32), calGlintMat);
  calGlint.position.z = 0.025;
  calGlint.userData.noOutline = true;
  kalenderGroup.add(calBoard, calTopBar, calGlint);
  root.add(kalenderGroup);
  api.registerTarget('kalender', kalenderGroup, [0.74, 0.82, 0.24], [0, 0, 0.05]);

  const stikerGroup = new THREE.Group();
  stikerGroup.position.set(0.28, 0.825, -0.26);
  stikerGroup.rotation.y = 0.22;
  const stickerTex = draw(256, 320, (g, w, h) => {
    g.fillStyle = '#ddd0b2';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#b58d3d';
    g.lineWidth = 4;
    g.strokeRect(6, 6, w - 12, h - 12);
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 2; c++) {
        g.fillStyle = '#e09a19';
        star(g, 74 + c * 108, 72 + r * 86, 30, 13);
        g.fill();
        g.strokeStyle = '#8a5508';
        g.lineWidth = 2.5;
        g.stroke();
      }
    }
  });
  const stickerMesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.01, 0.3), toonMat({ map: stickerTex }));
  stikerGroup.add(stickerMesh);
  root.add(stikerGroup);
  api.registerTarget('stiker', stikerGroup, [0.34, 0.2, 0.38], [0, 0.05, 0]);

  const catatanGroup = new THREE.Group();
  catatanGroup.position.set(0.42, 1.72, -1.825);
  catatanGroup.rotation.z = -0.07;
  const noteTex = draw(256, 256, (g) => {
    g.fillStyle = '#f2d863';
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#d9b93b';
    g.fillRect(0, 0, 256, 28);
    g.fillStyle = '#24304a';
    g.font = 'bold 30px "Segoe UI", sans-serif';
    g.fillText('Tanya', 26, 98);
    g.fillText('Kak Tio', 26, 144);
    g.fillText('soal stats!', 26, 190);
  });
  const noteMesh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.015), toonMat({ map: noteTex }));
  const pin = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 10), toonMat({ color: 0xc24942 }));
  pin.position.set(0, 0.08, 0.018);
  catatanGroup.add(noteMesh, pin);
  root.add(catatanGroup);
  api.registerTarget('catatan', catatanGroup, [0.32, 0.32, 0.2], [0, 0, 0.04]);

  const mugGroup = new THREE.Group();
  mugGroup.position.set(-0.78, 0.82, -0.52);
  const coaster = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.01, 16), toonMat({ map: tex(corkCanvas) }));
  const mugMat = toonMat({ color: 0xd1643d });
  const mugBody = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.06, 0.14, 20), mugMat);
  mugBody.position.y = 0.075;
  mugBody.castShadow = true;
  const mugHandle = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.012, 8, 16, Math.PI), mugMat);
  mugHandle.position.set(0.068, 0.08, 0);
  mugHandle.rotation.z = -Math.PI / 2;
  const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.06, 18), toonMat({ color: 0x24120a }));
  coffee.rotation.x = -Math.PI / 2;
  coffee.position.y = 0.14;
  const latteArt = new THREE.Mesh(
    new THREE.CircleGeometry(0.036, 14),
    toonMat({ color: 0xe8cfb0, noRim: true })
  );
  latteArt.rotation.x = -Math.PI / 2;
  latteArt.position.set(0, 0.141, 0);
  const steamTex = new THREE.CanvasTexture(softDot(64));
  steamTex.colorSpace = THREE.SRGBColorSpace;
  const steamWisps = [];
  for (let i = 0; i < 4; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: steamTex, color: 0xf6efe6, transparent: true, opacity: 0.26, depthWrite: false }));
    sp.scale.set(0.11, 0.11, 1);
    sp.position.set((i - 1.5) * 0.015, 0.18 + i * 0.07, 0);
    sp.userData.noOutline = true;
    mugGroup.add(sp);
    steamWisps.push({ sprite: sp, phase: i * 1.4 });
  }
  const mugShadow = createContactShadow(0.12, 0.3);
  mugShadow.position.y = 0.002;
  mugGroup.add(coaster, mugBody, mugHandle, coffee, latteArt, mugShadow);
  root.add(mugGroup);
  api.registerTarget('mug', mugGroup, [0.28, 0.28, 0.28], [0, 0.08, 0]);

  const chargerGroup = new THREE.Group();
  chargerGroup.position.set(0.84, 0.825, -0.58);
  const brick = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.055, 0.13, 2, 0.01), toonMat({ color: 0xdfe4ed }));
  brick.position.y = 0.028;
  brick.castShadow = true;
  const cablePts = [
    new THREE.Vector3(0, 0.024, 0.06),
    new THREE.Vector3(0.08, 0.016, 0.13),
    new THREE.Vector3(0.02, 0.016, 0.21),
    new THREE.Vector3(-0.07, 0.016, 0.16),
    new THREE.Vector3(-0.06, 0.016, 0.27),
    new THREE.Vector3(0.05, 0.016, 0.31),
    new THREE.Vector3(-0.04, 0.016, 0.36),
  ];
  const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cablePts), 32, 0.009, 8, false), toonMat({ color: 0xd0d6e0 }));
  const plugCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.024, 10), toonMat({ color: 0x5c6678 }));
  plugCollar.rotation.x = Math.PI / 2;
  plugCollar.position.set(-0.045, 0.018, 0.355);
  const plugTip = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.014, 0.032), brassMat);
  plugTip.position.set(-0.045, 0.018, 0.378);
  const chgSh = createContactShadow(0.18, 0.26);
  chgSh.position.set(0, -0.004, 0.14);
  chargerGroup.add(brick, cable, plugCollar, plugTip, chgSh);
  root.add(chargerGroup);
  api.registerTarget('charger', chargerGroup, [0.34, 0.24, 0.46], [0.02, 0.05, 0.16]);

  const kunciGroup = new THREE.Group();
  kunciGroup.position.set(-1.92, 0.71, -1.36);
  kunciGroup.rotation.y = 0.45;
  const kRing = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.008, 8, 18), brassMat);
  kRing.rotation.x = Math.PI / 2;
  const kShaft = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.008, 0.11), brassMat);
  kShaft.position.set(0, 0, 0.09);
  const kTooth = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.008, 0.028), brassMat);
  kTooth.position.set(0.015, 0, 0.13);
  const bearMat = toonMat({ color: 0xa36736 });
  const bHead = new THREE.Mesh(new THREE.SphereGeometry(0.052, 14, 14), bearMat);
  bHead.position.set(-0.075, 0.032, -0.02);
  const earL = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 10), bearMat);
  earL.position.set(-0.11, 0.072, -0.02);
  const earR = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 10), bearMat);
  earR.position.set(-0.04, 0.072, -0.02);
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), toonMat({ color: 0xd9b282 }));
  snout.position.set(-0.075, 0.024, 0.024);
  kunciGroup.add(kRing, kShaft, kTooth, bHead, earL, earR, snout);
  root.add(kunciGroup);
  api.registerTarget('kunci', kunciGroup, [0.32, 0.26, 0.32], [-0.03, 0.03, 0.04]);

  const dust = createDustMotes({ count: 70, center: [-0.2, 1.5, -0.2], spread: [4.5, 2.0, 2.5], color: 0xffe4b5, size: 0.045 });
  root.add(dust.points);

  return {
    camStart: new THREE.Vector3(0.2, 2.24, 4.18),
    camEnd: new THREE.Vector3(0.14, 1.76, 3.16),
    lookAt: new THREE.Vector3(-0.14, 1.08, -0.68),
    bgColor: 0x090d1a,
    envIntensity: 0.22,
    inkColor: 0x161224,
    inkStrength: 0.48,
    rimColor: 0xffd084,
    rimStrength: 0.34,
    shadowTint: 0x6f82bd,
    shadowLift: 0.24,
    bloomStrength: 0.22,
    bloomThreshold: 0.94,
    update(dt, t) {
      moonBeam.material.uniforms.uTime.value = t;
      lampBeam.material.uniforms.uTime.value = t;
      dust.update(t);

      curtain.rotation.z = Math.sin(t * 1.1) * 0.035;
      curtainR.rotation.z = Math.cos(t * 0.9) * 0.028;

      rainCtx.clearRect(0, 0, 256, 256);
      rainCtx.fillStyle = 'rgba(130, 170, 255, 0.07)';
      rainCtx.fillRect(0, 0, 256, 256);
      rainCtx.strokeStyle = 'rgba(205, 225, 255, 0.65)';
      rainCtx.lineWidth = 2;
      for (const d of drops) {
        d.y = (d.y + d.sp * dt) % 256;
        rainCtx.beginPath();
        rainCtx.moveTo(d.x, d.y);
        rainCtx.lineTo(d.x - 2, d.y + d.len);
        rainCtx.stroke();
      }
      rainTex.needsUpdate = true;

      bulbMats.forEach((m, i) => {
        const pulse = 0.72 + 0.28 * Math.sin(t * 2.1 + i * 0.9);
        m.color.setRGB(1.0 * pulse, 0.8 * pulse, 0.45 * pulse);
        bulbHalos[i].material.opacity = 0.28 + 0.16 * Math.sin(t * 2.1 + i * 0.9);
      });

      const notif = t % 4.5 < 1.3 ? 1 : 0;
      phoneScreenMat.color.setHex(notif ? 0xffa65c : 0x26324d);

      for (const s of steamWisps) {
        const cyc = (t * 0.45 + s.phase) % 1;
        s.sprite.position.y = 0.16 + cyc * 0.24;
        s.sprite.position.x = Math.sin(t * 1.6 + s.phase) * 0.02;
        s.sprite.material.opacity = Math.sin(cyc * Math.PI) * 0.34;
      }

      calGlint.visible = api.isInteractive();
      calGlintMat.opacity = 0.14 + 0.18 * Math.sin(t * 3.0);
    },
  };
}
