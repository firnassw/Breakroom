// Adegan 3D homepage Breakroom (Three.js, model prosedural).
import * as THREE from 'three';

(function () {
  'use strict';
  function init3D() {
  var container = document.getElementById('scene3d');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function showError(msg) {
    var el = document.getElementById('gl-error');
    if (el) { el.textContent = 'Adegan 3D gagal dimulai: ' + msg; el.style.display = 'grid'; }
  }
  window.addEventListener('error', function (e) { if (!window.__glReady) showError(e.message || 'kesalahan tidak diketahui'); });

  /* ---------- renderer / scene / camera ---------- */
  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch (err) { showError(err.message); return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  if ('outputColorSpace' in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);
  renderer.domElement.setAttribute('aria-label', 'Adegan 3D ruang break Breakroom. Geser buat lihat sekeliling, klik layar komputer buat masuk ke menu game.');
  renderer.domElement.setAttribute('role', 'img');

  var scene = new THREE.Scene();
  var DAY_BG = new THREE.Color(0xe6e0c8), NIGHT_BG = new THREE.Color(0x16241c);
  scene.background = DAY_BG.clone();
  scene.fog = new THREE.Fog(0xe6e0c8, 13, 26);

  var camera = new THREE.PerspectiveCamera(40, 1, 0.05, 60);
  var TARGET = new THREE.Vector3(0, 1.52, -0.25);
  var SCREEN_POS = new THREE.Vector3(0, 1.98, 0.24);

  /* ---------- helpers ---------- */
  function mat(color, rough, metal) {
    return new THREE.MeshStandardMaterial({ color: color, roughness: rough == null ? 0.72 : rough, metalness: metal || 0 });
  }
  function rbox(w, h, d, r, material) {
    var geo = THREE.RoundedBoxGeometry ? new THREE.RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d);
    var m = new THREE.Mesh(geo, material); m.castShadow = true; m.receiveShadow = true; return m;
  }
  function box(w, h, d, material) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    m.castShadow = true; m.receiveShadow = true; return m;
  }
  function cyl(rt, rb, h, material, seg) {
    var m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 28), material);
    m.castShadow = true; m.receiveShadow = true; return m;
  }
  function sph(r, material, w, h) {
    var m = new THREE.Mesh(new THREE.SphereGeometry(r, w || 32, h || 24), material);
    m.castShadow = true; m.receiveShadow = true; return m;
  }
  function plane(w, h, material) {
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
    m.receiveShadow = true; return m;
  }
  function place(obj, x, y, z, rx, ry, rz) {
    obj.position.set(x, y, z);
    if (rx) obj.rotation.x = rx; if (ry) obj.rotation.y = ry; if (rz) obj.rotation.z = rz;
    return obj;
  }
  function tubeBetween(a, b, r, material) {
    var dir = new THREE.Vector3().subVectors(b, a);
    var len = dir.length();
    var m = cyl(r, r, len, material, 14);
    m.position.copy(a).addScaledVector(dir, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    return m;
  }
  function canvasTex(w, h, draw) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    var t = new THREE.CanvasTexture(c);
    t.anisotropy = 8;
    if ('colorSpace' in t) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function blob(ctx, pts, fill) {
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) {
      var p = pts[i], q = pts[(i + 1) % pts.length];
      ctx.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
    }
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  }

  /* ---------- textures ---------- */
  var woodTex = canvasTex(1024, 512, function (ctx, w, h) {
    ctx.fillStyle = '#8a5426'; ctx.fillRect(0, 0, w, h);
    for (var p = 0; p < 5; p++) {
      ctx.fillStyle = ['#96602e', '#7e4c22', '#8f5a2a', '#845126', '#996331'][p];
      ctx.fillRect(0, p * h / 5, w, h / 5);
      ctx.fillStyle = 'rgba(46,24,8,.55)'; ctx.fillRect(0, p * h / 5, w, 3);
    }
    for (var i = 0; i < 240; i++) {
      var y = Math.random() * h, amp = 2 + Math.random() * 5;
      ctx.strokeStyle = 'rgba(' + (Math.random() > .5 ? '58,32,12' : '190,130,70') + ',' + (0.12 + Math.random() * 0.25) + ')';
      ctx.lineWidth = 1 + Math.random() * 2; ctx.beginPath();
      for (var x = 0; x <= w; x += 32) ctx.lineTo(x, y + Math.sin(x / 90 + i) * amp);
      ctx.stroke();
    }
  });
  woodTex.wrapS = woodTex.wrapT = THREE.RepeatWrapping; woodTex.repeat.set(2, 1);

  var wallTex = canvasTex(512, 512, function (ctx, w, h) {
    ctx.fillStyle = '#e9e4cb'; ctx.fillRect(0, 0, w, h);
    for (var i = 0; i < 5200; i++) {
      ctx.fillStyle = 'rgba(' + (Math.random() > .5 ? '190,160,115' : '255,246,225') + ',' + (Math.random() * 0.16) + ')';
      ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
  });
  wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping; wallTex.repeat.set(4, 2);

  var boardTex = canvasTex(1024, 600, function (ctx, w, h) {
    ctx.fillStyle = '#b98a5a'; ctx.fillRect(0, 0, w, h);
    for (var i = 0; i < 9000; i++) {
      ctx.fillStyle = 'rgba(' + (Math.random() > .5 ? '90,58,30' : '226,186,138') + ',' + (Math.random() * 0.22) + ')';
      ctx.fillRect(Math.random() * w, Math.random() * h, 3, 3);
    }
    function note(x, y, nw, nh, bg, lines, rot) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
      ctx.fillStyle = 'rgba(60,36,16,.28)'; ctx.fillRect(-nw/2 + 7, -nh/2 + 9, nw, nh);
      ctx.fillStyle = bg; ctx.fillRect(-nw/2, -nh/2, nw, nh);
      ctx.fillStyle = '#453016'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '700 34px "IBM Plex Mono", monospace';
      lines.forEach(function (ln, li) { ctx.fillText(ln, 0, (li - (lines.length - 1) / 2) * 42); });
      ctx.fillStyle = '#b23a2e'; ctx.beginPath(); ctx.arc(0, -nh/2 + 16, 11, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.arc(-4, -nh/2 + 12, 4, 0, 7); ctx.fill();
      ctx.restore();
    }
    /* red string connecting the detective clues */
    ctx.strokeStyle = 'rgba(178,58,46,.85)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(180, 150); ctx.lineTo(500, 110); ctx.lineTo(820, 190);
    ctx.lineTo(640, 420); ctx.lineTo(300, 450); ctx.closePath(); ctx.stroke();
    note(180, 190, 210, 170, '#f7e08b', ['tarik', 'napas'], -0.05);
    note(500, 150, 230, 150, '#fbf6ea', ['siapa di', 'balik akun?'], 0.03);
    note(820, 230, 190, 170, '#bfe3c0', ['6 x 4', '= 24'], 0.06);
    note(640, 460, 220, 150, '#f4b8c1', ['minum', 'air ya'], -0.04);
    note(300, 490, 230, 140, '#fbf6ea', ['break itu', 'produktif'], 0.04);
    note(95, 430, 130, 130, '#fbf6ea', ['?'], -0.1);
    note(920, 480, 140, 140, '#f7e08b', ['24'], 0.08);
  });


  var THEMES = [['#2e6b45', '#123524'], ['#c65d3b', '#6e2f1c'], ['#33415e', '#141e33'], ['#a8834c', '#5c421c']];
  var screenCanvas = document.createElement('canvas'); screenCanvas.width = 640; screenCanvas.height = 488;
  var screenTex = new THREE.CanvasTexture(screenCanvas);
  if ('colorSpace' in screenTex) screenTex.colorSpace = THREE.SRGBColorSpace;
  function drawMark(ctx, x, y, s) {
    /* Logo Breakroom: Sudut Ruang, ruangan isometrik geometris */
    var u = s / 100;
    ctx.save(); ctx.translate(x, y); ctx.scale(u, u);
    function poly(pts, fill) {
      ctx.fillStyle = fill; ctx.beginPath();
      pts.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
      ctx.closePath(); ctx.fill();
    }
    poly([[50, 8], [89, 30], [50, 52], [11, 30]], '#E9B44C');
    poly([[11, 30], [50, 52], [50, 92], [11, 70]], '#2E5E43');
    poly([[89, 30], [50, 52], [50, 92], [89, 70]], '#C65D3B');
    ctx.globalAlpha = 0.92;
    poly([[50, 52], [70, 41], [70, 71], [50, 82]], '#F3E9D2');
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#F3E9D2'; ctx.beginPath(); ctx.arc(31, 60, 5.5, 0, 7); ctx.fill();
    ctx.restore();
  }
  function drawScreen(theme) {
    var ctx = screenCanvas.getContext('2d'), w = 640, h = 488;
    var g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, THEMES[theme][0]); g.addColorStop(1, THEMES[theme][1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,.30)';
    for (var y = 4; y < h; y += 9) for (var x = 4; x < w; x += 9) { ctx.beginPath(); ctx.arc(x, y, 1.5, 0, 7); ctx.fill(); }
    ctx.fillStyle = 'rgba(251,246,234,.95)';
    ctx.font = '900 46px "Plus Jakarta Sans", sans-serif';
    ctx.shadowColor = 'rgba(251,246,234,.55)'; ctx.shadowBlur = 14;
    drawMark(ctx, 84, h - 196, 72); ctx.fillText('BREAKROOM', 84, h - 108);
    ctx.shadowBlur = 0;
    ctx.font = '600 21px "IBM Plex Mono", monospace';
    ctx.fillStyle = 'rgba(251,246,234,.72)';
    ctx.fillText('BREAK SEBENTAR, MAIN SEBENTAR', 88, h - 66);
    screenTex.needsUpdate = true;
  }
  drawScreen(0);

  function stickerTex(text, bg, fg, round) {
    return canvasTex(160, 160, function (ctx, w, h) {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = bg;
      if (round) { ctx.beginPath(); ctx.arc(80, 80, 74, 0, 7); ctx.fill(); }
      else { rr(ctx, 8, 8, 144, 144, 8); ctx.fill(); }
      if (round) { ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.setLineDash([8, 7]); ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(80, 80, 62, 0, 7); ctx.stroke(); }
      ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      var lines = text.split('\n');
      ctx.font = '700 ' + (lines.length > 1 ? 32 : 42) + 'px "IBM Plex Mono", monospace';
      lines.forEach(function (ln, i) { ctx.fillText(ln, 80, 80 + (i - (lines.length - 1) / 2) * 40); });
    });
  }
  function textTex(text, fg, size) {
    return canvasTex(320, 110, function (ctx, w, h) {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = fg; ctx.font = '800 ' + size + 'px "Plus Jakarta Sans", sans-serif';
      ctx.textBaseline = 'middle'; ctx.fillText(text, 6, h / 2);
    });
  }
  var clockTex = canvasTex(384, 384, function (ctx, w, h) {
    ctx.fillStyle = '#f7efdd'; ctx.beginPath(); ctx.arc(192, 192, 188, 0, 7); ctx.fill();
    ctx.strokeStyle = '#4a3a28'; ctx.lineCap = 'round';
    for (var i = 0; i < 12; i++) {
      var a = i / 12 * Math.PI * 2, big = i % 3 === 0;
      ctx.lineWidth = big ? 10 : 5;
      ctx.beginPath();
      ctx.moveTo(192 + Math.sin(a) * (big ? 138 : 150), 192 - Math.cos(a) * (big ? 138 : 150));
      ctx.lineTo(192 + Math.sin(a) * 168, 192 - Math.cos(a) * 168);
      ctx.stroke();
    }
  });
  function posterTex(kind) {
    return canvasTex(420, 560, function (ctx, w, h) {
      if (kind === 'sunset') {
        var g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, '#f2c184'); g.addColorStop(.55, '#e07a4a'); g.addColorStop(1, '#33566b');
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#ffe9b8'; ctx.beginPath(); ctx.arc(w * .42, h * .52, 58, 0, 7); ctx.fill();
        ctx.fillStyle = '#2c4a5e';
        blob(ctx, [[0,h*.72],[w*.3,h*.55],[w*.55,h*.72],[w*.8,h*.58],[w,h*.72],[w,h],[0,h]], '#2c4a5e');
        ctx.fillStyle = 'rgba(255,220,170,.55)';
        for (var i = 0; i < 7; i++) ctx.fillRect(w * .2 + Math.random() * w * .4, h * (.76 + i * .032), 40 + Math.random() * 70, 5);
        ctx.fillStyle = '#fdf3df'; ctx.textAlign = 'center';
        ctx.font = '800 64px "Plus Jakarta Sans", sans-serif';
        ctx.fillText('BREAK', w / 2, 96);
      } else {
        var g2 = ctx.createLinearGradient(0, 0, 0, h);
        g2.addColorStop(0, '#cfe3dd'); g2.addColorStop(1, '#5e8f8a');
        ctx.fillStyle = g2; ctx.fillRect(0, 0, w, h);
        blob(ctx, [[0,h*.55],[w*.28,h*.22],[w*.5,h*.48],[w*.72,h*.18],[w,h*.5],[w,h*.72],[0,h*.72]], '#3d6b66');
        blob(ctx, [[w*.20,h*.32],[w*.28,h*.22],[w*.37,h*.33],[w*.30,h*.38],[w*.25,h*.34]], '#f4f7f2');
        blob(ctx, [[w*.64,h*.28],[w*.72,h*.18],[w*.81,h*.29],[w*.74,h*.34],[w*.69,h*.30]], '#f4f7f2');
        ctx.fillStyle = '#7fb3ac'; ctx.fillRect(0, h * .72, w, h * .28);
        ctx.fillStyle = 'rgba(255,255,255,.5)';
        for (var j = 0; j < 9; j++) ctx.fillRect(Math.random() * w * .8, h * (.76 + j * .026), 34 + Math.random() * 80, 4);
        ctx.fillStyle = '#173b2a'; ctx.textAlign = 'center';
        ctx.font = '800 52px "Plus Jakarta Sans", sans-serif';
        ctx.fillText('PELAN-', w / 2, 84);
        ctx.fillText('PELAN', w / 2, 142);
      }
    });
  }

  /* ---------- lights ---------- */
  var hemi = new THREE.HemisphereLight(0xfff2dd, 0x8a5a33, 0.85); scene.add(hemi);
  var sun = new THREE.DirectionalLight(0xffe3b8, 2.0);
  sun.position.set(5.5, 6.5, 5); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -7; sun.shadow.camera.right = 7;
  sun.shadow.camera.top = 7; sun.shadow.camera.bottom = -4;
  sun.shadow.camera.far = 22; sun.shadow.bias = -0.0004;
  scene.add(sun);
  var fill = new THREE.DirectionalLight(0xd8e8d2, 0.35); fill.position.set(-5, 3.5, 5); scene.add(fill);
  var lampLight = new THREE.SpotLight(0xffc37a, 16, 9, 0.72, 0.55, 1.6);
  lampLight.castShadow = true; lampLight.shadow.mapSize.set(512, 512); lampLight.shadow.bias = -0.0004;
  scene.add(lampLight); scene.add(lampLight.target);
  var screenLight = new THREE.PointLight(0x5da879, 2.2, 3.4, 1.8);
  screenLight.position.set(0, 1.95, 0.75); scene.add(screenLight);

  /* ---------- room ---------- */
  var wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.95 });
  var wall = plane(18, 9, wallMat); place(wall, 0, 2.4, -2.35); scene.add(wall);
  var sideMat = mat(0xdcd6b8, 0.95);
  var wallL = plane(9, 9, sideMat); place(wallL, -6.4, 2.4, 0.6, 0, Math.PI / 2.6); scene.add(wallL);
  var wallR = plane(9, 9, sideMat); place(wallR, 6.4, 2.4, 0.6, 0, -Math.PI / 2.6); scene.add(wallR);
  var floor = plane(20, 12, new THREE.MeshStandardMaterial({ map: woodTex, color: 0x9a7a55, roughness: 0.9 }));
  place(floor, 0, -1.72, 2.4, -Math.PI / 2); scene.add(floor);
  /* window light stripes on wall, like late-afternoon sun */
  var stripeTex = canvasTex(256, 256, function (ctx, w, h) {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,214,150,.75)';
    for (var i = 0; i < 4; i++) {
      ctx.save(); ctx.translate(i * 62, 0); ctx.transform(1, 0, -0.42, 1, 0, 0);
      ctx.fillRect(0, 0, 30, h); ctx.restore();
    }
  });
  var stripes = plane(2.6, 3.4, new THREE.MeshBasicMaterial({ map: stripeTex, transparent: true, opacity: 0.5, depthWrite: false }));
  place(stripes, 2.15, 1.9, -2.32); scene.add(stripes);

  /* desk */
  var deskMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.62 });
  var desk = rbox(11.4, 0.2, 4.7, 0.04, deskMat); place(desk, 0, -0.1, 0.25); scene.add(desk);
  [-4.9, 4.9].forEach(function (x) {
    var leg = box(0.34, 1.55, 3.6, mat(0x6e421e, 0.8)); place(leg, x, -0.95, 0.25); scene.add(leg);
  });

  /* corkboard: sticky notes, detective clues, red string */
  var board = new THREE.Group(); board.position.set(-0.3, 3.12, -2.26); scene.add(board);
  board.add(rbox(5.6, 3.25, 0.09, 0.03, mat(0x8a5a30, 0.8)));
  var boardPlane = plane(5.32, 2.98, new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.9 }));
  boardPlane.position.z = 0.055; board.add(boardPlane);
  [[1.95, 0.95, 0.5, 0.62, '#5e7d8a'], [2.35, -0.55, 0.44, 0.36, '#c9a468'], [-2.15, -1.05, 0.62, 0.5, '#e8dcc0']].forEach(function (p) {
    var photo = plane(p[2], p[3], mat(0xf6f1e2, 0.9)); place(photo, p[0], p[1], 0.075, 0, 0, (Math.random() - .5) * 0.12); board.add(photo);
    var inner = plane(p[2] * 0.82, p[3] * 0.78, mat(new THREE.Color(p[4]).getHex(), 0.9)); place(inner, p[0], p[1] + 0.02, 0.082, 0, 0, photo.rotation.z); board.add(inner);
    var pin = sph(0.035, mat(0xb23a2e, 0.4)); place(pin, p[0], p[1] + p[3] / 2 - 0.03, 0.1); board.add(pin);
  });
  var leafMat = mat(0x4a7a3d, 0.85), leafMat2 = mat(0x5d8f47, 0.85);
  function leaf(s, material) {
    var m = sph(0.11, material, 12, 8); m.scale.set(1, 0.32, 1.9); m.scale.multiplyScalar(s); return m;
  }
  var vine = new THREE.Group(); scene.add(vine);
  for (var vi = 0; vi < 16; vi++) {
    var t = vi / 15;
    var lf = leaf(0.55 + Math.random() * 0.4, vi % 2 ? leafMat : leafMat2);
    place(lf, 1.55 + Math.sin(t * 5.2) * 0.26 + (Math.random() - .5) * 0.16, 4.55 - t * 2.1, -2.14 + Math.random() * 0.1,
      0.7 + Math.random() * 1.1, Math.random() * 3, Math.random() * 1.6 - 0.8);
    vine.add(lf);
  }

  /* framed posters */
  function framedPoster(x, y, w, h, kind) {
    var g = new THREE.Group(); g.position.set(x, y, -2.28); scene.add(g);
    g.add(rbox(w + 0.14, h + 0.14, 0.07, 0.02, mat(0x9a6a38, 0.7)));
    var p = plane(w, h, new THREE.MeshStandardMaterial({ map: posterTex(kind), roughness: 0.9 }));
    p.position.z = 0.045; g.add(p);
  }
  framedPoster(-4.35, 3.05, 1.3, 1.85, 'sunset');
  framedPoster(4.55, 3.2, 1.55, 2.2, 'mountain');

  /* clock with real hands */
  var clock = new THREE.Group(); clock.position.set(2.85, 3.42, -2.24); scene.add(clock);
  var rim = cyl(0.66, 0.66, 0.09, mat(0xa8743c, 0.55), 48); rim.rotation.x = Math.PI / 2; clock.add(rim);
  var face = new THREE.Mesh(new THREE.CircleGeometry(0.6, 48), new THREE.MeshStandardMaterial({ map: clockTex, roughness: 0.85 }));
  face.position.z = 0.05; clock.add(face);
  function hand(len, wid, color) {
    var geo = new THREE.BoxGeometry(wid, len, 0.012); geo.translate(0, len / 2 - 0.05, 0);
    var m = new THREE.Mesh(geo, mat(color, 0.5)); m.position.z = 0.07; clock.add(m); return m;
  }
  var hourHand = hand(0.32, 0.045, 0x33261a), minHand = hand(0.48, 0.032, 0x33261a), secHand = hand(0.52, 0.014, 0xb23a2e);
  var clockPin = sph(0.04, mat(0x33261a, 0.5)); clockPin.position.z = 0.08; clock.add(clockPin);

  /* ---------- CRT computer (the hero) ---------- */
  var crt = new THREE.Group(); crt.position.set(0, 0, -0.55); scene.add(crt);
  var cream = mat(0xcfd8bd, 0.55), creamDark = mat(0xaebc96, 0.65);
  var standBase = rbox(1.35, 0.14, 1.0, 0.05, creamDark); place(standBase, 0, 0.07, 0.05); crt.add(standBase);
  var neck = rbox(0.62, 0.34, 0.62, 0.06, creamDark); place(neck, 0, 0.3, -0.05); crt.add(neck);
  var bodyMesh = rbox(2.28, 2.38, 1.52, 0.1, cream); place(bodyMesh, 0, 1.66, 0); crt.add(bodyMesh);
  var backShell = rbox(1.72, 1.86, 0.72, 0.14, creamDark); place(backShell, 0, 1.62, -1.02); crt.add(backShell);
  for (var v = 0; v < 6; v++) {
    var vent = box(1.15, 0.035, 0.05, mat(0xb3a37f, 0.8));
    place(vent, 0, 2.87, -0.42 + v * 0.17); crt.add(vent);
  }
  var bezel = rbox(1.92, 1.52, 0.1, 0.06, mat(0xe6ead2, 0.6)); place(bezel, 0, 2.02, 0.74); crt.add(bezel);
  var innerDark = rbox(1.78, 1.38, 0.06, 0.05, mat(0x123524, 0.35)); place(innerDark, 0, 2.02, 0.78); crt.add(innerDark);
  var screenMesh = plane(1.68, 1.28, new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false }));
  place(screenMesh, 0, 2.02, 0.815); crt.add(screenMesh);
  /* drifting clouds on the sleeping screen */
  var cloudTex = canvasTex(256, 96, function (ctx, w, h) {
    ctx.clearRect(0, 0, w, h);
    [[70, 58, 52], [128, 44, 62], [186, 60, 46]].forEach(function (c) {
      var g = ctx.createRadialGradient(c[0], c[1], 4, c[0], c[1], c[2]);
      g.addColorStop(0, 'rgba(255,255,255,.85)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c[0], c[1], c[2], 0, 7); ctx.fill();
    });
  });
  var clouds = [];
  [[-0.42, 2.3, 0.62], [0.38, 2.12, 0.46], [-0.1, 1.82, 0.74]].forEach(function (c, i) {
    var cl = plane(c[2], c[2] * 0.36, new THREE.MeshBasicMaterial({ map: cloudTex, transparent: true, opacity: 0.5, depthWrite: false }));
    place(cl, c[0], c[1], 0.83); cl.userData = { x: c[0], speed: 0.014 + i * 0.007, phase: i * 2.1 };
    crt.add(cl); clouds.push(cl);
  });
  var glassTex = canvasTex(256, 256, function (ctx, w, h) {
    var g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, 'rgba(255,255,255,.20)'); g.addColorStop(0.34, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });
  var glass = plane(1.68, 1.28, new THREE.MeshBasicMaterial({ map: glassTex, transparent: true, depthWrite: false }));
  place(glass, 0, 2.02, 0.845); crt.add(glass);
  /* chin: stickers, logo, floppy slot, LED */
  function chinSticker(tex, x, y, s, rot) {
    var m = plane(s, s, new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.8 }));
    place(m, x, y, 0.775, 0, 0, rot); crt.add(m);
  }
  chinSticker(stickerTex('break\ndulu', '#f7e08b', '#6b5200'), -0.88, 0.98, 0.3, -0.07);
  chinSticker(stickerTex('kopi\ndulu', '#f4b8c1', '#7c1d44'), 0.06, 1.0, 0.32, 0.05);
  chinSticker(stickerTex('24', '#2e6b45', '#fbf6ea', true), 0.47, 1.0, 0.3, 0);
  chinSticker(stickerTex('?', '#c65d3b', '#fbf6ea'), 0.9, 1.0, 0.32, -0.05);
  var chinLogoTex = canvasTex(512, 110, function (ctx, w, h) {
    ctx.clearRect(0, 0, w, h);
    drawMark(ctx, 4, 9, 92);
    ctx.fillStyle = '#173b2a'; ctx.font = '900 44px "Plus Jakarta Sans", sans-serif';
    ctx.textBaseline = 'middle'; ctx.fillText('BREAKROOM', 112, h / 2 + 2);
  });
  var chinLogo = plane(1.02, 0.22, new THREE.MeshBasicMaterial({ map: chinLogoTex, transparent: true }));
  place(chinLogo, -0.6, 0.64, 0.775); crt.add(chinLogo);
  var labelTex = canvasTex(320, 64, function (ctx, w, h) {
    ctx.strokeStyle = '#8a7a5c'; ctx.lineWidth = 3; ctx.strokeRect(4, 8, w - 8, h - 16);
    ctx.fillStyle = '#8a7a5c'; ctx.font = '600 27px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('BREAK SEBENTAR', w / 2, h / 2 + 1);
  });
  var chinLabel = plane(0.52, 0.105, new THREE.MeshBasicMaterial({ map: labelTex, transparent: true }));
  place(chinLabel, 0.12, 0.64, 0.775); crt.add(chinLabel);
  var slot = rbox(0.72, 0.035, 0.03, 0.015, mat(0x3d3527, 0.6)); place(slot, 0.72, 0.66, 0.775); crt.add(slot);
  var ledMat = new THREE.MeshStandardMaterial({ color: 0x2c5a34, emissive: 0x51e07a, emissiveIntensity: 1.6 });
  var led = sph(0.028, ledMat, 12, 10); place(led, 0.98, 0.82, 0.775); crt.add(led);

  /* keyboard with instanced keys + mouse */
  var kb = new THREE.Group(); kb.position.set(0, 0.02, 0.92); kb.rotation.x = -0.1; scene.add(kb);
  var kbBase = rbox(2.42, 0.13, 0.82, 0.05, mat(0xe9e2d0, 0.55)); kbBase.position.y = 0.065; kb.add(kbBase);
  var keyGeo = THREE.RoundedBoxGeometry ? new THREE.RoundedBoxGeometry(0.135, 0.055, 0.125, 2, 0.018) : new THREE.BoxGeometry(0.135, 0.055, 0.125);
  var keys = new THREE.InstancedMesh(keyGeo, mat(0xf7f2e2, 0.5), 5 * 14);
  keys.castShadow = true; keys.receiveShadow = true;
  var dummy = new THREE.Object3D(), ki = 0;
  for (var row = 0; row < 5; row++) {
    for (var col = 0; col < 14; col++) {
      if (row === 4 && col > 3 && col < 10 && col !== 4) continue;
      dummy.position.set(-1.02 + col * 0.157, 0.155, -0.28 + row * 0.145);
      dummy.scale.set(row === 4 && col === 4 ? 5.4 : 1, 1, 1);
      if (row === 4 && col === 4) dummy.position.x = -0.02;
      dummy.rotation.set(0, 0, 0); dummy.updateMatrix();
      keys.setMatrixAt(ki++, dummy.matrix);
    }
  }
  keys.count = ki; kb.add(keys);
  var mouse = sph(0.16, mat(0xefe8d6, 0.45)); mouse.scale.set(0.82, 0.55, 1.25); place(mouse, 1.62, 0.085, 0.98); scene.add(mouse);
  var mouseLine = box(0.012, 0.01, 0.16, mat(0x9a8a6a, 0.6)); place(mouseLine, 1.62, 0.172, 0.9); scene.add(mouseLine);
  /* coiled cable from keyboard to CRT */
  var cablePts = [];
  for (var ci = 0; ci <= 40; ci++) {
    var ct = ci / 40;
    cablePts.push(new THREE.Vector3(
      -0.7 + ct * 0.5 + Math.sin(ct * Math.PI * 9) * 0.055,
      0.1 + Math.sin(ct * Math.PI) * 0.16,
      0.62 - ct * 0.75 + Math.cos(ct * Math.PI * 9) * 0.04));
  }
  var cable = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cablePts), 90, 0.018, 8), mat(0xd8cdb2, 0.7));
  cable.castShadow = true; scene.add(cable);

  /* ---------- lamp ---------- */
  var lamp = new THREE.Group(); scene.add(lamp);
  var blackMetal = mat(0x1d3a2a, 0.42, 0.55);
  var lampBase = cyl(0.42, 0.48, 0.09, blackMetal, 36); place(lampBase, -2.8, 0.045, -0.72); lamp.add(lampBase);
  var j0 = new THREE.Vector3(-2.8, 0.1, -0.72), j1 = new THREE.Vector3(-3.12, 1.62, -0.82),
      j2 = new THREE.Vector3(-2.42, 2.62, -0.68), headPos = new THREE.Vector3(-2.08, 2.42, -0.42);
  lamp.add(tubeBetween(j0, j1, 0.035, blackMetal));
  lamp.add(tubeBetween(j0.clone().add(new THREE.Vector3(0.13, 0, 0.05)), j1.clone().add(new THREE.Vector3(0.13, 0, 0.05)), 0.026, blackMetal));
  lamp.add(tubeBetween(j1, j2, 0.035, blackMetal));
  lamp.add(tubeBetween(j1.clone().add(new THREE.Vector3(0.1, -0.06, 0.05)), j2.clone().add(new THREE.Vector3(0.1, -0.06, 0.05)), 0.026, blackMetal));
  [j1, j2].forEach(function (j) { var s = sph(0.085, blackMetal, 18, 14); s.position.copy(j); lamp.add(s); });
  var lampTargetPos = new THREE.Vector3(-1.55, 0.05, 0.35);
  var shadeDir = new THREE.Vector3().subVectors(lampTargetPos, headPos).normalize();
  var shade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.17, 0.54, 0.78, 36, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x1d3a2a, roughness: 0.42, metalness: 0.55, side: THREE.DoubleSide }));
  shade.castShadow = true;
  shade.position.copy(headPos);
  shade.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), shadeDir);
  lamp.add(shade);
  var shadeCap = sph(0.18, blackMetal, 20, 14);
  shadeCap.position.copy(headPos).addScaledVector(shadeDir, -0.4); lamp.add(shadeCap);
  var bulbMat = new THREE.MeshStandardMaterial({ color: 0xfff3d0, emissive: 0xffc37a, emissiveIntensity: 1.4 });
  var bulb = sph(0.13, bulbMat, 20, 16);
  bulb.position.copy(headPos).addScaledVector(shadeDir, 0.3); lamp.add(bulb);
  lampLight.position.copy(bulb.position);
  lampLight.target.position.copy(lampTargetPos);

  /* ---------- game box + mascot dog ---------- */
  var gameBox = new THREE.Group(); gameBox.position.set(-4.05, 0, -0.8); gameBox.rotation.y = 0.1; scene.add(gameBox);
  var caseBody = rbox(1.55, 1.28, 0.56, 0.09, mat(0x2e6b45, 0.72)); place(caseBody, 0, 0.66, 0); gameBox.add(caseBody);
  [-0.48, 0.48].forEach(function (x) {
    var strap = box(0.13, 1.3, 0.58, mat(0xd5ab48, 0.8)); place(strap, x, 0.66, 0); gameBox.add(strap);
    var buckle = box(0.17, 0.13, 0.04, mat(0xc9a24d, 0.35, 0.85)); place(buckle, x, 0.92, 0.3); gameBox.add(buckle);
  });
  var handle = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.04, 12, 28, Math.PI), mat(0x173b2a, 0.8));
  handle.castShadow = true; place(handle, 0, 1.31, 0); gameBox.add(handle);
  [[-0.2, 0.95, '24', '#f7e08b', '#6b5200'], [0.22, 0.45, '?', '#c65d3b', '#fbf6ea']].forEach(function (s) {
    var st = plane(0.34, 0.34, new THREE.MeshStandardMaterial({ map: stickerTex(s[2], s[3], s[4], true), transparent: true, roughness: 0.85 }));
    place(st, s[0], s[1], 0.295, 0, 0, (Math.random() - .5) * 0.4); gameBox.add(st);
  });

  var dog = new THREE.Group(); dog.position.set(-3.62, 0, 0.78); dog.rotation.y = -0.55; scene.add(dog);
  var fur = mat(0x4a2e1c, 0.9), furDark = mat(0x2e1c10, 0.9), furTan = mat(0xb07a45, 0.9);
  var dogBody = sph(0.34, fur); dogBody.scale.set(1.45, 0.82, 0.85); place(dogBody, 0, 0.4, 0); dog.add(dogBody);
  var chest = sph(0.24, furTan); chest.scale.set(0.9, 0.9, 0.8); place(chest, 0.38, 0.38, 0); dog.add(chest);
  var dogHead = new THREE.Group(); dogHead.position.set(0.52, 0.72, 0); dog.add(dogHead);
  var skull = sph(0.24, fur); skull.scale.set(1.05, 0.95, 0.88); dogHead.add(skull);
  var snout = sph(0.15, furTan); snout.scale.set(1.5, 0.72, 0.8); place(snout, 0.24, -0.07, 0); dogHead.add(snout);
  var nose = sph(0.055, mat(0x18100c, 0.35)); place(nose, 0.44, -0.03, 0); dogHead.add(nose);
  [-0.13, 0.13].forEach(function (z) {
    var eye = sph(0.038, mat(0x140d08, 0.25), 14, 12); place(eye, 0.17, 0.09, z); dogHead.add(eye);
    var brow = sph(0.045, furTan, 12, 8); brow.scale.set(1, 0.45, 1); place(brow, 0.18, 0.17, z); dogHead.add(brow);
    var ear = sph(0.17, furDark); ear.scale.set(0.55, 1.25, 0.28); place(ear, -0.08, -0.14, z * 1.55, z > 0 ? 0.25 : -0.25); dogHead.add(ear);
  });
  [[0.34, 0.16], [0.34, -0.16], [-0.36, 0.16], [-0.36, -0.16]].forEach(function (p) {
    var leg = cyl(0.065, 0.075, 0.34, fur, 14); place(leg, p[0], 0.17, p[1]); dog.add(leg);
    var paw = sph(0.085, furTan, 14, 10); paw.scale.set(1.3, 0.55, 1); place(paw, p[0] + 0.05, 0.045, p[1]); dog.add(paw);
  });
  var tail = tubeBetween(new THREE.Vector3(-0.48, 0.52, 0), new THREE.Vector3(-0.78, 0.78, 0.05), 0.045, furDark);
  dog.add(tail);
  var collar = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.045, 12, 30), mat(0xc65d3b, 0.7));
  collar.castShadow = true; place(collar, -0.16, -0.12, 0, 0, Math.PI / 2 - 0.35); dogHead.add(collar);
  var tag = sph(0.05, mat(0xd5ab48, 0.35, 0.85), 14, 12); place(tag, -0.02, -0.34, 0); dogHead.add(tag);

  /* ---------- desk props left ---------- */
  [[-2.42, 0.055, 0.62, 0.16, 0x33566b], [-2.36, 0.16, 0.58, -0.06, 0xe8dcc0]].forEach(function (b) {
    var book = rbox(0.95, 0.1, 0.68, 0.02, mat(b[4], 0.85)); place(book, b[0], b[1], b[2], 0, b[3]); scene.add(book);
  });
  var glasses = new THREE.Group(); glasses.position.set(-2.2, 0.045, 1.32); glasses.rotation.y = 0.35; scene.add(glasses);
  var frameMat = mat(0x6e3b1e, 0.4, 0.3);
  [-0.21, 0.21].forEach(function (x) {
    var ring = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.022, 10, 36), frameMat);
    ring.castShadow = true; ring.rotation.x = Math.PI / 2 - 0.18; ring.position.x = x; glasses.add(ring);
    var lens = new THREE.Mesh(new THREE.CircleGeometry(0.155, 32),
      new THREE.MeshStandardMaterial({ color: 0x7a4a22, transparent: true, opacity: 0.45, roughness: 0.15 }));
    lens.rotation.x = -Math.PI / 2 + 0.18; lens.position.set(x, 0.005, 0); glasses.add(lens);
  });
  var bridge = tubeBetween(new THREE.Vector3(-0.06, 0.02, -0.1), new THREE.Vector3(0.06, 0.02, -0.1), 0.018, frameMat);
  glasses.add(bridge);

  /* ---------- desk props right ---------- */
  var mug = new THREE.Group(); mug.position.set(2.42, 0, -0.32); scene.add(mug);
  var mugBody = cyl(0.33, 0.29, 0.58, mat(0xd9c8ae, 0.5), 36); mugBody.position.y = 0.29; mug.add(mugBody);
  var mugTop = cyl(0.3, 0.3, 0.03, mat(0x4a2e1a, 0.35), 36); mugTop.position.y = 0.575; mug.add(mugTop);
  var mugHandle = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.045, 12, 30, Math.PI), mat(0xd9c8ae, 0.5));
  mugHandle.castShadow = true; place(mugHandle, 0.36, 0.3, 0, 0, 0, -Math.PI / 2); mug.add(mugHandle);
  var pencilColors = [0xd9a441, 0x33566b, 0xb23a2e, 0x4a7a3d, 0x2e2a26, 0xd9a441];
  pencilColors.forEach(function (c, i) {
    var a = i / pencilColors.length * Math.PI * 2;
    var base = new THREE.Vector3(Math.cos(a) * 0.13, 0.45, Math.sin(a) * 0.13);
    var tip = new THREE.Vector3(Math.cos(a) * 0.34, 1.18 + (i % 3) * 0.12, Math.sin(a) * 0.34);
    mug.add(tubeBetween(base, tip, 0.028, mat(c, 0.6)));
    var lead = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.1, 12), mat(0xe8d9b8, 0.8));
    lead.position.copy(tip).add(new THREE.Vector3(0, 0.045, 0)); mug.add(lead);
  });

  /* stack of Kartu 24 cards on the right of the desk */
  var cardStack = new THREE.Group(); cardStack.position.set(3.62, 0, -0.55); scene.add(cardStack);
  var cardTexTop = canvasTex(256, 256, function (ctx, w, h) {
    ctx.fillStyle = '#fbf6ea'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#2e6b45'; ctx.lineWidth = 10; rr(ctx, 14, 14, w - 28, h - 28, 22); ctx.stroke();
    ctx.fillStyle = '#173b2a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '800 118px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('24', w / 2, h / 2 + 4);
    ctx.font = '700 30px "IBM Plex Mono", monospace'; ctx.fillStyle = '#c65d3b';
    ctx.fillText('6 x 4', w / 2, h - 44);
  });
  for (var cdi = 0; cdi < 7; cdi++) {
    var card = rbox(1.05, 0.045, 1.45, 0.03, mat(cdi % 2 ? 0xfbf6ea : 0xefe3c8, 0.7));
    place(card, (Math.random() - .5) * 0.09, 0.03 + cdi * 0.05, (Math.random() - .5) * 0.09, 0, (Math.random() - .5) * 0.24);
    cardStack.add(card);
  }
  var topCard = plane(0.98, 1.36, new THREE.MeshStandardMaterial({ map: cardTexTop, roughness: 0.7 }));
  place(topCard, 0, 0.395, 0, -Math.PI / 2, 0, 0.1); cardStack.add(topCard);
  var leanCard = rbox(0.72, 1.0, 0.04, 0.03, mat(0xfbf6ea, 0.7));
  place(leanCard, 0.62, 0.44, 0.34, -0.28, -0.5, 0.08); cardStack.add(leanCard);
  var leanFace = plane(0.64, 0.9, new THREE.MeshStandardMaterial({ map: stickerTex('?', '#f7e08b', '#6b5200'), transparent: true, roughness: 0.7 }));
  place(leanFace, 0.655, 0.45, 0.375, -0.28, -0.5, 0.08); cardStack.add(leanFace);

  var notebook = new THREE.Group(); notebook.position.set(2.58, 0.04, 0.98); notebook.rotation.y = -0.3; scene.add(notebook);
  notebook.add(rbox(1.08, 0.07, 0.76, 0.02, mat(0x173b2a, 0.65)));
  var emblemTex = canvasTex(256, 192, function (ctx, w, h) {
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = '#c9a24d'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(w / 2, h / 2 - 8, 42, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(w / 2, h / 2 - 8, 20, 42, 0, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(w / 2 - 42, h / 2 - 8); ctx.lineTo(w / 2 + 42, h / 2 - 8); ctx.stroke();
    ctx.fillStyle = '#c9a24d'; ctx.font = '600 21px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('CATATAN', w / 2, h - 22);
  });
  var emblem = plane(0.92, 0.66, new THREE.MeshBasicMaterial({ map: emblemTex, transparent: true }));
  place(emblem, 0, 0.04, 0, -Math.PI / 2); notebook.add(emblem);

  var plant = new THREE.Group(); plant.position.set(4.72, 0, -0.85); scene.add(plant);
  var pot = cyl(0.34, 0.26, 0.52, mat(0xb0653f, 0.85), 28); pot.position.y = 0.26; plant.add(pot);
  for (var pi = 0; pi < 9; pi++) {
    var pa = pi / 9 * Math.PI * 2;
    var pl = leaf(1.5 + Math.random(), pi % 2 ? leafMat : leafMat2);
    place(pl, Math.cos(pa) * 0.24, 0.85 + Math.random() * 0.35, Math.sin(pa) * 0.24,
      Math.sin(pa) * 0.75, pa, Math.cos(pa) * 0.75);
    plant.add(pl);
  }

  /* dust motes in the lamp light */
  var dustCount = 130, dustPos = new Float32Array(dustCount * 3);
  for (var di = 0; di < dustCount; di++) {
    dustPos[di * 3] = -2.4 + Math.random() * 2.6;
    dustPos[di * 3 + 1] = 0.15 + Math.random() * 2.3;
    dustPos[di * 3 + 2] = -0.8 + Math.random() * 1.5;
  }
  var dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  var dustTex = canvasTex(64, 64, function (ctx) {
    var g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, 'rgba(255,230,190,1)'); g.addColorStop(1, 'rgba(255,230,190,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  });
  var dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
    map: dustTex, size: 0.045, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending
  }));
  scene.add(dust);

  /* ---------- camera control + wake/sleep dolly ---------- */
  var state = {
    awake: false, animating: false, night: false, theme: 0,
    az: 0, pol: 1.3, radius: 7.6, azT: 0, polT: 1.3, radiusT: 7.6,
    parX: 0, parY: 0, intro: reduced ? 1 : 0
  };
  var anim = null;
  function baseRadius() {
    var a = container.clientWidth / Math.max(1, container.clientHeight);
    return a < 0.75 ? 9.6 : a < 1.15 ? 9.0 : 7.6;
  }
  function orbitPos(out) {
    var az = state.az + state.parX * 0.07;
    var pol = state.pol + state.parY * 0.035;
    var r = state.radius * (1.14 - 0.14 * easeOut(state.intro));
    out.set(
      TARGET.x + r * Math.sin(pol) * Math.sin(az),
      TARGET.y + r * Math.cos(pol),
      TARGET.z + r * Math.sin(pol) * Math.cos(az));
    return out;
  }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function easeInOut(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  var tmpPos = new THREE.Vector3(), tmpTarget = new THREE.Vector3();

  function startDolly(toAwake) {
    var fromPos = camera.position.clone();
    var fromTarget = tmpTarget.clone();
    var toPos, toTarget, toFov;
    if (toAwake) {
      toPos = new THREE.Vector3(0, 2.02, 1.12); toTarget = SCREEN_POS.clone(); toFov = 34;
    } else {
      state.az = state.azT; state.pol = state.polT;
      toPos = orbitPos(new THREE.Vector3()); toTarget = TARGET.clone(); toFov = 40;
    }
    anim = {
      t: 0, dur: reduced ? 0.25 : 1.5, toAwake: toAwake,
      fromPos: fromPos, toPos: toPos, fromTarget: fromTarget, toTarget: toTarget,
      fromFov: camera.fov, toFov: toFov
    };
    state.animating = true;
  }

  /* pointer: drag to orbit, click CRT to wake */
  var dragging = false, downX = 0, downY = 0, moved = 0, lastX = 0, lastY = 0;
  var raycaster = new THREE.Raycaster(), pointerV = new THREE.Vector2();
  var el = renderer.domElement;
  el.style.touchAction = 'none';
  function castCRT(e) {
    var rect = el.getBoundingClientRect();
    pointerV.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(pointerV, camera);
    return raycaster.intersectObject(crt, true).length > 0;
  }
  el.addEventListener('pointerdown', function (e) {
    dragging = true; moved = 0; downX = lastX = e.clientX; downY = lastY = e.clientY;
    el.setPointerCapture(e.pointerId);
  });
  el.addEventListener('pointermove', function (e) {
    if (!dragging) {
      if (!state.awake && !state.animating && e.pointerType === 'mouse') {
        state.parX = (e.clientX / window.innerWidth - 0.5) * 2;
        state.parY = (e.clientY / window.innerHeight - 0.5) * 2;
        el.style.cursor = castCRT(e) ? 'pointer' : 'grab';
      }
      return;
    }
    var dx = e.clientX - lastX, dy = e.clientY - lastY;
    lastX = e.clientX; lastY = e.clientY;
    moved += Math.abs(e.clientX - downX) + Math.abs(e.clientY - downY);
    if (!state.awake && !state.animating) {
      state.azT = Math.max(-0.46, Math.min(0.46, state.azT - dx * 0.0032));
      state.polT = Math.max(1.08, Math.min(1.5, state.polT - dy * 0.0026));
    }
  });
  el.addEventListener('pointerup', function (e) {
    dragging = false;
    if (moved < 8 && !state.awake && !state.animating && castCRT(e)) {
      document.getElementById('btn-wake').click();
    }
  });
  el.addEventListener('pointercancel', function () { dragging = false; });
  el.addEventListener('wheel', function (e) {
    if (state.awake || state.animating) return;
    e.preventDefault();
    var base = baseRadius();
    state.radiusT = Math.max(base * 0.72, Math.min(base * 1.18, state.radiusT + e.deltaY * 0.004));
  }, { passive: false });

  /* ---------- day / night + theme ---------- */
  var nightMix = 0, nightTarget = 0;
  var sunDay = new THREE.Color(0xffe3b8), sunNight = new THREE.Color(0x8fa3d9);
  function applyNight(m) {
    hemi.intensity = 0.85 - m * 0.62;
    sun.intensity = 2.0 - m * 1.78;
    sun.color.copy(sunDay).lerp(sunNight, m);
    fill.intensity = 0.35 - m * 0.18;
    lampLight.intensity = 16 + m * 46;
    bulbMat.emissiveIntensity = 1.4 + m * 2.6;
    screenLight.intensity = 2.2 + m * 2.4;
    scene.background.copy(DAY_BG).lerp(NIGHT_BG, m);
    scene.fog.color.copy(scene.background);
    stripes.material.opacity = 0.5 * (1 - m);
    dust.material.opacity = 0.35 + m * 0.45;
    renderer.toneMappingExposure = 1.08 - m * 0.14;
  }
  applyNight(0);

  window.Corner3D = {
    wake: function () { if (!state.awake) { state.awake = true; startDolly(true); } },
    sleep: function () { if (state.awake) { state.awake = false; startDolly(false); } },
    setTheme: function (i) {
      state.theme = i; drawScreen(i);
      screenLight.color.set(THEMES[i][0]);
    },
    setNight: function (night) { state.night = night; nightTarget = night ? 1 : 0; }
  };

  /* ---------- resize + loop ---------- */
  function resize() {
    var w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    var a = w / h;
    camera.fov = state.awake ? camera.fov : (a < 0.75 ? 54 : a < 1.15 ? 44 : 40);
    if (!state.awake && !state.animating) state.radiusT = Math.max(baseRadius() * 0.72, Math.min(baseRadius() * 1.18, state.radiusT));
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  state.radius = state.radiusT = baseRadius();
  resize();
  orbitPos(camera.position);
  tmpTarget.copy(TARGET);
  camera.lookAt(tmpTarget);

  var lastNow = performance.now();
  var elapsed = 0;
  function frame() {
    requestAnimationFrame(frame);
    try {
      var nowMs = performance.now();
      var dt = Math.min((nowMs - lastNow) / 1000, 0.05);
      lastNow = nowMs;
      elapsed += dt;
      if (state.intro < 1) state.intro = Math.min(1, state.intro + dt / 1.4);

      /* smooth orbit */
      var k = 1 - Math.pow(0.0018, dt);
      state.az += (state.azT - state.az) * k;
      state.pol += (state.polT - state.pol) * k;
      state.radius += (state.radiusT - state.radius) * k;
      if (!reduced && !dragging && !state.awake) {
        state.parX *= Math.pow(0.4, dt); state.parY *= Math.pow(0.4, dt);
      }

      if (anim) {
        anim.t += dt / anim.dur;
        var t = Math.min(1, anim.t), e = easeInOut(t);
        camera.position.lerpVectors(anim.fromPos, anim.toPos, e);
        camera.position.y += Math.sin(e * Math.PI) * 0.1;
        tmpTarget.lerpVectors(anim.fromTarget, anim.toTarget, e);
        camera.fov = anim.fromFov + (anim.toFov - anim.fromFov) * e;
        camera.updateProjectionMatrix();
        if (t >= 1) { anim = null; state.animating = false; }
      } else if (!state.awake) {
        orbitPos(camera.position);
        if (!reduced) camera.position.y += Math.sin(elapsed * 0.45) * 0.025;
        tmpTarget.copy(TARGET);
      }
      camera.lookAt(tmpTarget);

      /* night blend */
      if (Math.abs(nightMix - nightTarget) > 0.001) {
        nightMix += (nightTarget - nightMix) * Math.min(1, dt * 2.6);
        applyNight(nightMix);
      }

      /* idle life */
      var now = new Date();
      var s = now.getSeconds() + now.getMilliseconds() / 1000;
      var mnt = now.getMinutes() + s / 60;
      var hr = (now.getHours() % 12) + mnt / 60;
      secHand.rotation.z = -s / 60 * Math.PI * 2;
      minHand.rotation.z = -mnt / 60 * Math.PI * 2;
      hourHand.rotation.z = -hr / 12 * Math.PI * 2;
      clouds.forEach(function (cl) {
        cl.position.x = cl.userData.x + (reduced ? 0 : Math.sin(elapsed * cl.userData.speed * 6 + cl.userData.phase) * 0.16);
      });
      ledMat.emissiveIntensity = 1.2 + Math.sin(elapsed * 2.4) * 0.7;
      if (!reduced) {
        dogHead.rotation.z = Math.sin(elapsed * 1.1) * 0.045;
        dogHead.position.y = 0.72 + Math.sin(elapsed * 2.2) * 0.012;
        tail.rotation.z = Math.sin(elapsed * 6) * 0.16;
        vine.rotation.z = Math.sin(elapsed * 0.7) * 0.012;
        dust.rotation.y = elapsed * 0.014;
        dust.position.y = Math.sin(elapsed * 0.3) * 0.05;
      }
      renderer.render(scene, camera);
      if (!window.__glReady) window.__glReady = true;
    } catch (err) {
      showError(err.message);
    }
  }
  frame();
  }
  if (document.readyState === 'complete') setTimeout(init3D, 30);
  else window.addEventListener('load', function () { setTimeout(init3D, 30); });
})();
