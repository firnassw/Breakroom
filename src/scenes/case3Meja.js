// Case 3: Meja Tulis Sekretariat Himpunan (Malam, 21.10) — Tabletop Diorama (Tenpai.gg vibe)
// Rich oiled mahogany desk + brass-cornered dark-emerald desk mat, full secretariat background
// (bookshelves with colored ring binders, hanging corkboard with posters), 6 targets + 12 decoys.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { wood, paper, plaster, cork, posterArt, campusFlyer, bookSpineTex, deskBlotterTex, lemonSliceTex, bakeRoomAO, tex, bumpTex, draw } from '../textures.js';
import { toonMat, createLightBeam, createDustMotes, createContactShadow, createGlowSprite } from './sceneManager.js';

export function buildCase3(root, scene, api) {
  scene.fog = new THREE.FogExp2(0x0b0e15, 0.068);

  // --- Chiaroscuro Tabletop Lighting ---
  const hemi = new THREE.HemisphereLight(0x637ec2, 0x2c1e12, 0.72);
  root.add(hemi);

  const keyLamp = new THREE.SpotLight(0xffcb7d, 5.8, 7.2, Math.PI / 2.8, 0.56, 1.3);
  keyLamp.position.set(-0.92, 2.08, 0.14);
  keyLamp.target.position.set(-0.08, 0.78, 0.06);
  keyLamp.castShadow = true;
  keyLamp.shadow.mapSize.set(2048, 2048);
  keyLamp.shadow.bias = -0.0004;
  keyLamp.shadow.normalBias = 0.015;
  root.add(keyLamp);
  root.add(keyLamp.target);

  const rim = new THREE.DirectionalLight(0x7499d4, 0.65);
  rim.position.set(2.2, 2.4, 1.8);
  root.add(rim);

  const shelfFill = new THREE.PointLight(0xffcf88, 0.95, 4.4, 1.4);
  shelfFill.position.set(0.15, 1.85, -0.58);
  root.add(shelfFill);

  const windowMoon = new THREE.PointLight(0x7ca6ff, 1.05, 3.4, 1.5);
  windowMoon.position.set(-1.18, 1.45, -0.65);
  root.add(windowMoon);

  // --- Lived-In Secretariat Room Shell (closer framing so upper shelves & blinds show cleanly) ---
  const wallCanvas = bakeRoomAO(plaster('#2e374d', 9, { pattern: true }), { top: 0.22, bottom: 0.25, left: 0.22, right: 0.22 });
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 4.6), toonMat({ map: tex(wallCanvas), noRim: true }));
  backWall.position.set(0, 1.85, -1.06);
  backWall.receiveShadow = true;
  root.add(backWall);

  const wainscotCanvas = wood({ base: '#3d281a', dark: '#24160d', light: '#583b29', planks: 10, seed: 64, vertical: true });
  const wainscot = new THREE.Mesh(new THREE.BoxGeometry(8.8, 1.05, 0.03), toonMat({ map: tex(wainscotCanvas, { repeat: [3, 1] }), noRim: true }));
  wainscot.position.set(0, 0.525, -1.045);
  wainscot.receiveShadow = true;
  root.add(wainscot);

  const floorCanvas = wood({ base: '#382518', dark: '#22150c', light: '#4f3524', planks: 6, seed: 99 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 5.8), toonMat({ map: tex(floorCanvas, { repeat: [2, 2] }), noRim: true }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  // Night Window with Venetian Blinds casting cool moonlight contrast on left wall
  const blindWin = new THREE.Group();
  blindWin.position.set(-1.26, 1.42, -1.03);
  const wOuter = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.72, 0.04), toonMat({ color: 0x3b2619 }));
  const wPane = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.62), new THREE.MeshBasicMaterial({ color: 0x3d5c8c }));
  wPane.position.z = 0.022;
  wPane.userData.noOutline = true;
  blindWin.add(wOuter, wPane);
  for (let si = 0; si < 8; si++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.012, 0.036), toonMat({ color: 0x4d3422 }));
    slat.position.set(0, -0.24 + si * 0.068, 0.032);
    slat.rotation.x = 0.35;
    blindWin.add(slat);
  }
  root.add(blindWin);

  // Secretariat Bookshelf mounted behind right side of desk with labeled Ring Binders, Archive Box, Brass Trophy, Pothos
  const shelfWood = wood({ base: '#4a3120', dark: '#2c1b10', light: '#694731', planks: 4, seed: 61 });
  const shelfMat = toonMat({ map: tex(shelfWood) });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd49c3d, roughness: 0.26, metalness: 0.82 });
  const bgShelf = new THREE.Group();
  bgShelf.position.set(0.88, 0.78, -0.82);
  const sBack = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.92, 0.03), shelfMat);
  sBack.position.set(0, 0.46, -0.14);
  const sSideL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.92, 0.28), shelfMat);
  sSideL.position.set(-0.66, 0.46, 0);
  const sSideR = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.92, 0.28), shelfMat);
  sSideR.position.set(0.66, 0.46, 0);
  bgShelf.add(sBack, sSideL, sSideR);
  for (const sy of [0.02, 0.46, 0.9]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.035, 0.28), shelfMat);
    p.position.y = sy;
    p.castShadow = true;
    p.receiveShadow = true;
    bgShelf.add(p);
  }
  const binderSpecs = [
    ['LPJ 2026', '#35587d', '#e6b85c'],
    ['PROKER', '#94463d', '#f0dec0'],
    ['KEUANGAN', '#3f6e50', '#e6b85c'],
    ['ARSIP', '#826636', '#f2e4c4'],
    ['NOTULEN', '#564b75', '#d9a45b'],
    ['SI-C', '#2c5363', '#e5a84c'],
  ];
  for (let i = 0; i < binderSpecs.length; i++) {
    const [bTitle, bCol, bAcc] = binderSpecs[i];
    const binder = new THREE.Mesh(
      new RoundedBoxGeometry(0.078, 0.34, 0.22, 1, 0.008),
      toonMat({ map: tex(bookSpineTex(bTitle, bCol, bAcc)) })
    );
    binder.position.set(-0.52 + i * 0.102, 0.65, 0);
    binder.castShadow = true;
    bgShelf.add(binder);
  }
  const archiveBox = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.22, 0.22, 2, 0.015), toonMat({ color: 0xb88b52 }));
  archiveBox.position.set(0.32, 0.58, 0);
  const labelStrip = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.06), toonMat({ color: 0xf2ead6 }));
  labelStrip.position.set(0.32, 0.59, 0.112);
  bgShelf.add(archiveBox, labelStrip);

  // Gleaming Brass Mini-Trophy on lower shelf
  const trophy = new THREE.Group();
  trophy.position.set(-0.36, 0.04, 0.02);
  const tBase = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.052, 0.04, 12), toonMat({ color: 0x241810 }));
  const tStem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.02, 0.09, 10), brassMat);
  tStem.position.y = 0.065;
  const tCup = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.024, 0.09, 14), brassMat);
  tCup.position.y = 0.145;
  trophy.add(tBase, tStem, tCup);
  bgShelf.add(trophy);

  // Potted Pothos on right shelf
  const pPot = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.055, 0.11, 12), toonMat({ color: 0xb86642 }));
  pPot.position.set(0.36, 0.095, 0.02);
  bgShelf.add(pPot);
  const pLeafMat = toonMat({ color: 0x45874c });
  for (let li = 0; li < 6; li++) {
    const lf = new THREE.Mesh(new THREE.SphereGeometry(0.042, 7, 7), pLeafMat);
    lf.scale.set(1.2, 0.36, 0.85);
    lf.position.set(0.36 + Math.cos(li * 1.1) * 0.06, 0.16 + (li % 2) * 0.03, 0.02 + Math.sin(li * 1.1) * 0.06);
    bgShelf.add(lf);
  }
  root.add(bgShelf);

  // Hanging Secretariat Corkboard framed behind center-left of desk
  const boardGrp = new THREE.Group();
  boardGrp.position.set(-0.24, 1.42, -1.02);
  const bFrame = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.62, 0.04), toonMat({ color: 0x3b2a1e }));
  const bSurf = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.54, 0.046), toonMat({ map: tex(cork(73)) }));
  const flyerA = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.3), toonMat({ map: tex(campusFlyer(0)) }));
  flyerA.position.set(-0.22, 0.02, 0.028);
  flyerA.rotation.z = -0.04;
  const flyerB = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.28), toonMat({ map: tex(campusFlyer(2)) }));
  flyerB.position.set(0.16, -0.02, 0.028);
  flyerB.rotation.z = 0.06;
  const corkPin1 = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), toonMat({ color: 0xc24942 }));
  corkPin1.position.set(-0.22, 0.15, 0.036);
  const corkPin2 = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), toonMat({ color: 0xe3a544 }));
  corkPin2.position.set(0.16, 0.1, 0.036);
  boardGrp.add(bFrame, bSurf, flyerA, flyerB, corkPin1, corkPin2);
  root.add(boardGrp);

  // Mahogany Study Desk + Legs + Brass Edge Trim
  const walnutCanvas = wood({ base: '#543520', dark: '#2e1a0e', light: '#734d31', planks: 4, seed: 88 });
  const deskMat = toonMat({ map: tex(walnutCanvas, { repeat: [1.5, 1.2] }), bumpMap: bumpTex(walnutCanvas, { repeat: [1.5, 1.2] }), bumpScale: 0.01 });

  const deskGroup = new THREE.Group();
  deskGroup.position.set(-0.08, 0, 0.08);
  const desk = new THREE.Mesh(new RoundedBoxGeometry(2.9, 0.08, 1.5, 3, 0.02), deskMat);
  desk.position.set(0, 0.74, 0);
  desk.receiveShadow = true;
  desk.castShadow = true;
  deskGroup.add(desk);
  for (const [lx, lz] of [[-1.34, -0.62], [1.34, -0.62], [-1.34, 0.62], [1.34, 0.62]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.08), deskMat);
    leg.position.set(lx, 0.36, lz);
    deskGroup.add(leg);
  }
  root.add(deskGroup);

  // Dark-Emerald Felt Desk Blotter with Gold Stitched Texture + Brass Corners
  const blotter = new THREE.Mesh(
    new RoundedBoxGeometry(1.28, 0.01, 0.8, 2, 0.005),
    toonMat({ map: tex(deskBlotterTex()), noRim: true })
  );
  blotter.position.set(-0.1, 0.784, 0.12);
  blotter.receiveShadow = true;
  root.add(blotter);
  for (const [cx, cz] of [[-0.72, -0.26], [0.52, -0.26], [-0.72, 0.5], [0.52, 0.5]]) {
    const corner = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.012, 0.055), brassMat);
    corner.position.set(cx, 0.786, cz);
    root.add(corner);
  }

  // Articulated Architect Desk Lamp with Warm Inner Glow + Halo
  const lampMetal = new THREE.MeshStandardMaterial({ color: 0x242832, roughness: 0.32, metalness: 0.75 });
  const lampGroup = new THREE.Group();
  lampGroup.position.set(-1.28, 0.78, -0.34);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.03, 18), lampMetal);
  const arm1 = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.62, 0.03), lampMetal);
  arm1.position.set(0.08, 0.3, 0.08);
  arm1.rotation.z = -0.25;
  const arm2 = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.56, 0.026), lampMetal);
  arm2.position.set(0.25, 0.72, 0.25);
  arm2.rotation.z = -1.0;
  arm2.rotation.x = 0.35;
  const shade = new THREE.Mesh(
    new THREE.ConeGeometry(0.14, 0.19, 20, 1, true),
    toonMat({ color: 0x2d3545, emissive: 0xffc86b, emissiveIntensity: 0.24, side: THREE.DoubleSide })
  );
  shade.position.set(0.42, 0.85, 0.42);
  shade.rotation.z = -0.5;
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 12), new THREE.MeshBasicMaterial({ color: 0xffe8a6 }));
  bulb.position.set(0.42, 0.81, 0.42);
  const aGlow = createGlowSprite({ color: 0xffd584, size: 0.36, opacity: 0.36 });
  aGlow.position.set(0.42, 0.8, 0.42);
  const lampSh = createContactShadow(0.16, 0.34);
  lampSh.position.y = 0.002;
  lampGroup.add(base, arm1, arm2, shade, bulb, aGlow, lampSh);
  root.add(lampGroup);

  const spotCone = createLightBeam({
    color: 0xffcf7f,
    opacity: 0.13,
    topRadius: 0.13,
    bottomRadius: 0.92,
    height: 1.22,
    pos: [-0.6, 1.25, 0.12],
    rot: [0.05, 0, -0.4],
  });
  root.add(spotCone);

  // Digital Clock ("21:10") with Warm Amber Glow + Contact Shadow
  const clockTex = draw(256, 128, (g) => {
    g.fillStyle = '#0d1017';
    g.fillRect(0, 0, 256, 128);
    g.fillStyle = '#ff9d4a';
    g.font = 'bold 64px monospace';
    g.textAlign = 'center';
    g.fillText('21:10', 128, 86);
  });
  const clockGroup = new THREE.Group();
  clockGroup.position.set(-1.12, 0.855, -0.14);
  clockGroup.rotation.y = 0.52;
  const clockBody = new THREE.Mesh(new RoundedBoxGeometry(0.26, 0.13, 0.08, 2, 0.015), lampMetal);
  clockBody.castShadow = true;
  const clockFace = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.095), new THREE.MeshBasicMaterial({ map: clockTex }));
  clockFace.position.z = 0.042;
  const clockHalo = createGlowSprite({ color: 0xff9d4a, size: 0.24, opacity: 0.22 });
  clockHalo.position.set(0, 0, 0.06);
  const clockSh = createContactShadow(0.18, 0.3);
  clockSh.position.y = -0.065;
  clockGroup.add(clockBody, clockFace, clockHalo, clockSh);
  root.add(clockGroup);

  // Ceramic Pen Cup with Ruler & Pencils
  const cupGroup = new THREE.Group();
  cupGroup.position.set(-1.08, 0.785, 0.28);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.046, 0.13, 16), toonMat({ color: 0x3b495e }));
  cup.position.y = 0.065;
  cup.castShadow = true;
  const ruler = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.18, 0.005), toonMat({ color: 0xd9a44a }));
  ruler.position.set(-0.015, 0.12, 0);
  ruler.rotation.z = 0.15;
  const pencil = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.17, 8), toonMat({ color: 0xc9544d }));
  pencil.position.set(0.015, 0.11, 0.01);
  pencil.rotation.z = -0.18;
  const cupSh = createContactShadow(0.09, 0.32);
  cupSh.position.y = 0.002;
  cupGroup.add(cup, ruler, pencil, cupSh);
  root.add(cupGroup);

  // Curved Open Dotted Journal with Red Fabric Ribbon Bookmark
  function makeCurvedPageGeo(w, h, flipCurve = 1) {
    const geo = new THREE.PlaneGeometry(w, h, 10, 1);
    const pos = geo.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const u = (x + w / 2) / w;
      const arch = Math.sin(u * Math.PI) * 0.018 * flipCurve;
      pos.setZ(i, arch);
    }
    geo.computeVertexNormals();
    return geo;
  }
  const openJournal = new THREE.Group();
  openJournal.position.set(-0.42, 0.8, 0.1);
  openJournal.rotation.y = 0.12;
  const jCover = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.018, 0.28, 2, 0.005), toonMat({ color: 0x453b34 }));
  jCover.castShadow = true;
  const jPageL = new THREE.Mesh(
    makeCurvedPageGeo(0.185, 0.25, 1),
    toonMat({ map: tex(paper({ kind: 'dotted', color: '#e4d8bf', lines: ['Evaluasi:', '- Jangan panik', '- Atur ulang'], ink: '#26734d' })) })
  );
  jPageL.rotation.x = -Math.PI / 2;
  jPageL.position.set(-0.095, 0.012, 0);
  const jPageR = new THREE.Mesh(
    makeCurvedPageGeo(0.185, 0.25, 1),
    toonMat({ map: tex(paper({ kind: 'dotted', color: '#dfd2b8', lines: ['Besok:', '1. Cek draf'], ink: '#39465c' })) })
  );
  jPageR.rotation.x = -Math.PI / 2;
  jPageR.position.set(0.095, 0.012, 0);
  const ribbonTail = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.003, 0.11), toonMat({ color: 0xb83a34 }));
  ribbonTail.position.set(0.01, 0.008, 0.155);
  ribbonTail.rotation.y = 0.18;
  const jSh = createContactShadow(0.28, 0.3);
  jSh.position.y = -0.008;
  openJournal.add(jCover, jPageL, jPageR, ribbonTail, jSh);
  root.add(openJournal);

  // Stack of Books with Cream Page Edges
  const bookStack = new THREE.Group();
  bookStack.position.set(0.55, 0.78, -0.28);
  bookStack.rotation.y = -0.18;
  const b1 = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.048, 0.36, 2, 0.008), toonMat({ color: 0x2e4666 }));
  b1.position.y = 0.024;
  b1.castShadow = true;
  const b1Pages = new THREE.Mesh(new THREE.BoxGeometry(0.265, 0.034, 0.34), toonMat({ color: 0xede4ce }));
  b1Pages.position.set(0.006, 0.024, 0.006);
  const b2 = new THREE.Mesh(new RoundedBoxGeometry(0.25, 0.042, 0.33, 2, 0.008), toonMat({ color: 0x734a38 }));
  b2.position.set(0.01, 0.068, 0.01);
  b2.rotation.y = 0.12;
  b2.castShadow = true;
  const bsSh = createContactShadow(0.26, 0.3);
  bsSh.position.y = 0.003;
  bookStack.add(b1, b1Pages, b2, bsSh);
  root.add(bookStack);

  // === 12 DECOYS ===
  function addDecoyPaper(x, z, rot, kind, col) {
    const pTex = tex(paper({ kind, color: col, lines: ['Draft laporan', 'catatan rapat...'], ink: '#3a4152' }));
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.004, 0.28), toonMat({ map: pTex }));
    m.position.set(x, 0.788, z);
    m.rotation.y = rot;
    m.castShadow = true;
    root.add(m);
    api.registerDecoy(m);
  }
  addDecoyPaper(0.08, -0.22, 0.25, 'lined', '#ebedf2');
  addDecoyPaper(0.24, -0.15, -0.18, 'lined', '#e6e8ed');
  addDecoyPaper(-0.56, -0.24, -0.32, 'grid', '#ede8da');
  addDecoyPaper(-0.82, 0.38, 0.14, 'plain', '#e5e7ec');
  addDecoyPaper(0.45, 0.22, 0.45, 'lined', '#e9eaee');

  for (const [px, pz, prot, pcol] of [
    [0.02, 0.28, 0.65, 0x1e2028],
    [-0.28, 0.38, -0.4, 0x264b8c],
    [0.34, -0.02, 1.1, 0xa83232],
  ]) {
    const pGrp = new THREE.Group();
    pGrp.position.set(px, 0.793, pz);
    pGrp.rotation.y = prot;
    const dPen = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.0065, 0.165, 10), toonMat({ color: pcol }));
    dPen.rotation.z = Math.PI / 2;
    dPen.castShadow = true;
    const dCone = new THREE.Mesh(new THREE.ConeGeometry(0.0065, 0.022, 10), brassMat);
    dCone.rotation.z = -Math.PI / 2;
    dCone.position.x = 0.092;
    const dClip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.004, 0.008), brassMat);
    dClip.position.set(-0.045, 0.009, 0);
    pGrp.add(dPen, dCone, dClip);
    root.add(pGrp);
    api.registerDecoy(pGrp);
  }

  const hiLite = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.016, 0.13), toonMat({ color: 0xdecb33 }));
  hiLite.position.set(-0.58, 0.793, 0.36);
  hiLite.rotation.y = 0.5;
  root.add(hiLite);
  api.registerDecoy(hiLite);

  const eraser = new THREE.Mesh(new RoundedBoxGeometry(0.055, 0.018, 0.028, 2, 0.004), toonMat({ color: 0xdedbd4 }));
  eraser.position.set(-0.14, 0.793, 0.38);
  eraser.rotation.y = -0.2;
  root.add(eraser);
  api.registerDecoy(eraser);

  const binderClip = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.024, 0.032), lampMetal);
  binderClip.position.set(0.14, 0.796, 0.36);
  root.add(binderClip);
  api.registerDecoy(binderClip);

  const closedNotebook = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.028, 0.29, 2, 0.005), toonMat({ color: 0x3b3530 }));
  closedNotebook.position.set(0.62, 0.798, 0.02);
  closedNotebook.rotation.y = 0.15;
  root.add(closedNotebook);
  api.registerDecoy(closedNotebook);

  // === 6 TARGETS ===
  const halamanGroup = new THREE.Group();
  halamanGroup.position.set(-0.12, 0.797, 0.1);
  halamanGroup.rotation.y = -0.14;
  const tornTex = tex(
    paper({
      kind: 'dotted',
      color: '#eee6d2',
      ink: '#227349',
      lines: ['3 hal yang', 'aku pelajari:', '1. Siapkan poin'],
      torn: true,
      seed: 77,
      w: 384,
      h: 480,
      font: 'bold 28px "Segoe UI", sans-serif',
      spacing: 48,
      top: 120,
    })
  );
  const tornMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.21, 0.27),
    toonMat({ map: tornTex, transparent: true, alphaTest: 0.2, side: THREE.DoubleSide })
  );
  tornMesh.rotation.x = -Math.PI / 2;
  halamanGroup.add(tornMesh);
  root.add(halamanGroup);
  api.registerTarget('halaman', halamanGroup, [0.28, 0.18, 0.32], [0, 0.04, 0]);

  const pulpenGroup = new THREE.Group();
  pulpenGroup.position.set(0.14, 0.795, 0.18);
  pulpenGroup.rotation.y = 0.42;
  const gPenBody = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.008, 0.175, 12), toonMat({ color: 0x29915c }));
  gPenBody.rotation.z = Math.PI / 2;
  gPenBody.castShadow = true;
  const gCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.0096, 0.0096, 0.016, 12), brassMat);
  gCollar.rotation.z = Math.PI / 2;
  gCollar.position.x = 0.04;
  const gClip = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.005, 0.008), brassMat);
  gClip.position.set(-0.048, 0.011, 0);
  const gPenTip = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.028, 10), brassMat);
  gPenTip.rotation.z = -Math.PI / 2;
  gPenTip.position.x = 0.102;
  pulpenGroup.add(gPenBody, gCollar, gClip, gPenTip);
  root.add(pulpenGroup);
  api.registerTarget('pulpen', pulpenGroup, [0.22, 0.08, 0.14], [0, 0.02, 0]);

  const pembatasGroup = new THREE.Group();
  pembatasGroup.position.set(0.45, 0.828, -0.12);
  pembatasGroup.rotation.y = 0.12;
  const bmBody = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.005, 0.16), toonMat({ color: 0xb03d3d }));
  const bmTassel = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.045, 10), brassMat);
  bmTassel.rotation.x = Math.PI / 2;
  bmTassel.position.z = 0.095;
  pembatasGroup.add(bmBody, bmTassel);
  root.add(pembatasGroup);
  api.registerTarget('pembatas', pembatasGroup, [0.22, 0.18, 0.24], [0, 0.03, 0.03]);

  const slideGroup = new THREE.Group();
  slideGroup.position.set(-0.36, 0.793, -0.26);
  slideGroup.rotation.y = 0.15;
  const slideTex = draw(320, 240, (g) => {
    g.fillStyle = '#efeadd';
    g.fillRect(0, 0, 320, 240);
    g.fillStyle = '#2d4568';
    g.fillRect(0, 0, 320, 44);
    g.fillStyle = '#ffffff';
    g.font = 'bold 20px sans-serif';
    g.fillText('SLIDE PRESENTASI', 20, 29);
    g.fillStyle = '#555d6d';
    g.fillRect(24, 70, 210, 12);
    g.fillRect(24, 98, 175, 12);
    g.strokeStyle = '#c9433b';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(22, 130);
    g.lineTo(240, 62);
    g.stroke();
    g.beginPath();
    g.ellipse(160, 175, 70, 26, 0, 0, Math.PI * 2);
    g.stroke();
  });
  const slideMesh = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.008, 0.21), toonMat({ map: slideTex }));
  slideMesh.castShadow = true;
  slideGroup.add(slideMesh);
  root.add(slideGroup);
  api.registerTarget('slide', slideGroup, [0.32, 0.18, 0.26], [0, 0.03, 0]);

  const tehGroup = new THREE.Group();
  tehGroup.position.set(-0.84, 0.785, -0.02);
  const corkCoaster = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.084, 0.008, 16), toonMat({ map: tex(cork(91)) }));
  corkCoaster.position.y = 0.004;
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xe8f4f8, transparent: true, opacity: 0.36, roughness: 0.08, clearcoat: 1.0 });
  const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.155, 18), glassMat);
  jar.position.y = 0.085;
  const teaLiquid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.056, 0.056, 0.11, 16),
    new THREE.MeshPhysicalMaterial({ color: 0xb05310, roughness: 0.1, transparent: true, opacity: 0.88 })
  );
  teaLiquid.position.y = 0.066;
  const iceMat = new THREE.MeshPhysicalMaterial({ color: 0xedf8ff, transparent: true, opacity: 0.56, roughness: 0.12 });
  for (const [ix, iy, iz, ir] of [[-0.02, 0.115, 0.012, 0.4], [0.022, 0.112, -0.018, -0.3], [0.004, 0.118, 0.022, 0.7]]) {
    const ice = new THREE.Mesh(new RoundedBoxGeometry(0.026, 0.024, 0.026, 1, 0.004), iceMat);
    ice.position.set(ix, iy, iz);
    ice.rotation.set(ir, ir * 0.7, 0.2);
    tehGroup.add(ice);
  }
  const lemon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.032, 0.007, 16),
    toonMat({ map: tex(lemonSliceTex()) })
  );
  lemon.position.set(0.018, 0.122, -0.005);
  lemon.rotation.set(0.38, 0, -0.25);
  const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.21, 8), toonMat({ color: 0xd94b43 }));
  straw.position.set(0.026, 0.138, 0.01);
  straw.rotation.z = -0.34;
  const jarRim = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.0085, 8, 18), brassMat);
  jarRim.rotation.x = Math.PI / 2;
  jarRim.position.y = 0.162;
  const jarShadow = createContactShadow(0.11, 0.36);
  tehGroup.add(corkCoaster, teaLiquid, lemon, straw, jar, jarRim, jarShadow);
  root.add(tehGroup);
  api.registerTarget('teh', tehGroup, [0.24, 0.28, 0.24], [0, 0.09, 0]);

  const klipGroup = new THREE.Group();
  klipGroup.position.set(0.32, 0.798, 0.35);
  klipGroup.rotation.y = -0.35;
  const catRing = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.0048, 8, 20), brassMat);
  catRing.rotation.x = Math.PI / 2;
  const catInner = new THREE.Mesh(new THREE.TorusGeometry(0.015, 0.0038, 8, 16), brassMat);
  catInner.rotation.x = Math.PI / 2;
  catInner.position.z = 0.004;
  const catEarL = new THREE.Mesh(new THREE.ConeGeometry(0.009, 0.018, 4), brassMat);
  catEarL.position.set(-0.016, 0.004, -0.024);
  catEarL.rotation.set(-Math.PI / 2, 0, 0.25);
  const catEarR = new THREE.Mesh(new THREE.ConeGeometry(0.009, 0.018, 4), brassMat);
  catEarR.position.set(0.016, 0.004, -0.024);
  catEarR.rotation.set(-Math.PI / 2, 0, -0.25);
  klipGroup.add(catRing, catInner, catEarL, catEarR);
  root.add(klipGroup);
  api.registerTarget('klip', klipGroup, [0.14, 0.09, 0.14], [0, 0.02, 0]);

  const dust = createDustMotes({ count: 55, center: [-0.2, 1.15, 0.05], spread: [2.0, 0.9, 1.3], color: 0xffdf9e, size: 0.026 });
  root.add(dust.points);

  return {
    camStart: new THREE.Vector3(-0.08, 2.38, 2.55),
    camEnd: new THREE.Vector3(-0.06, 1.72, 1.88),
    lookAt: new THREE.Vector3(-0.06, 0.94, -0.14),
    bgColor: 0x0a0d14,
    envIntensity: 0.25,
    inkColor: 0x181210,
    inkStrength: 0.46,
    rimColor: 0xffd584,
    rimStrength: 0.36,
    shadowTint: 0x6b82ba,
    shadowLift: 0.24,
    bloomStrength: 0.16,
    bloomThreshold: 0.96,
    update(dt, t) {
      spotCone.material.uniforms.uTime.value = t;
      dust.update(t);
    },
  };
}
