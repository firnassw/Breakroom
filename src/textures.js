// Procedural canvas textures, so the single HTML file needs no image downloads.
import * as THREE from 'three';

export function rng(seed = 1) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function canvas(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  return c;
}

export function tex(c, { repeat = [1, 1], srgb = true, aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = aniso;
  return t;
}

export function draw(w, h, fn, opts) {
  return tex(canvas(w, h, fn), opts);
}

function noiseFill(g, w, h, r, count, colors, size = [1, 3], alpha = [0.03, 0.12]) {
  for (let i = 0; i < count; i++) {
    g.globalAlpha = alpha[0] + r() * (alpha[1] - alpha[0]);
    g.fillStyle = colors[(r() * colors.length) | 0];
    const s = size[0] + r() * (size[1] - size[0]);
    g.fillRect(r() * w, r() * h, s, s);
  }
  g.globalAlpha = 1;
}

export function wood({ base = '#8a5a35', dark = '#5b371d', light = '#a9774b', planks = 4, seed = 3, vertical = false } = {}) {
  return canvas(512, 512, (g, w, h) => {
    const r = rng(seed);
    if (vertical) {
      g.translate(w, 0);
      g.rotate(Math.PI / 2);
    }
    const ph = h / planks;
    for (let p = 0; p < planks; p++) {
      const y0 = p * ph;
      const shade = 0.85 + r() * 0.3;
      g.fillStyle = base;
      g.fillRect(0, y0, w, ph);
      g.fillStyle = `rgba(0,0,0,${(1 - shade) * 0.6 + 0.02})`;
      g.fillRect(0, y0, w, ph);
      // grain
      for (let i = 0; i < 46; i++) {
        const yy = y0 + r() * ph;
        const amp = 1 + r() * 4;
        const freq = 0.004 + r() * 0.01;
        const phase = r() * 10;
        g.strokeStyle = r() > 0.5 ? dark : light;
        g.globalAlpha = 0.08 + r() * 0.22;
        g.lineWidth = 0.6 + r() * 1.8;
        g.beginPath();
        for (let x = 0; x <= w; x += 8) {
          const y = yy + Math.sin(x * freq + phase) * amp + Math.sin(x * freq * 3.1) * amp * 0.3;
          x === 0 ? g.moveTo(x, y) : g.lineTo(x, y);
        }
        g.stroke();
      }
      // knot
      if (r() > 0.55) {
        const kx = r() * w, ky = y0 + ph * (0.3 + r() * 0.4);
        for (let k = 0; k < 6; k++) {
          g.globalAlpha = 0.15;
          g.strokeStyle = dark;
          g.beginPath();
          g.ellipse(kx, ky, 6 + k * 5, 3 + k * 2.2, 0, 0, Math.PI * 2);
          g.stroke();
        }
      }
      g.globalAlpha = 0.5;
      g.fillStyle = dark;
      g.fillRect(0, y0, w, 1.5);
      g.globalAlpha = 1;
    }
    noiseFill(g, w, h, r, 3000, [dark, light], [1, 2], [0.03, 0.08]);
  });
}

export function fabric(color = '#7a8fb5', seed = 5, { stripes = null } = {}) {
  return canvas(256, 256, (g, w, h) => {
    const r = rng(seed);
    g.fillStyle = color;
    g.fillRect(0, 0, w, h);
    if (stripes) {
      g.fillStyle = stripes;
      for (let y = 0; y < h; y += 32) g.fillRect(0, y, w, 10);
    }
    for (let y = 0; y < h; y += 2) {
      g.fillStyle = `rgba(0,0,0,${0.04 + r() * 0.05})`;
      g.fillRect(0, y, w, 1);
    }
    for (let x = 0; x < w; x += 2) {
      g.fillStyle = `rgba(255,255,255,${0.02 + r() * 0.04})`;
      g.fillRect(x, 0, 1, h);
    }
    noiseFill(g, w, h, r, 1500, ['#000', '#fff'], [1, 2], [0.02, 0.06]);
  });
}

export function plaster(color = '#d9cdb8', seed = 7, { pattern = false } = {}) {
  return canvas(512, 512, (g, w, h) => {
    const r = rng(seed);
    g.fillStyle = color;
    g.fillRect(0, 0, w, h);
    if (pattern) {
      g.globalAlpha = 0.07;
      g.fillStyle = '#000';
      for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 24, h);
      g.globalAlpha = 0.06;
      for (let y = 16; y < h; y += 64) for (let x = 44; x < w; x += 64) {
        g.beginPath();
        g.arc(x, y, 3, 0, Math.PI * 2);
        g.fill();
      }
      g.globalAlpha = 1;
    }
    noiseFill(g, w, h, r, 9000, ['#000', '#fff'], [1, 3], [0.015, 0.05]);
  });
}

export function paper({ kind = 'plain', color = '#f4efe2', ink = '#2b4a8c', lines = [], torn = false, seed = 11, w = 512, h = 680, font = 'italic 30px "Segoe Print", "Comic Sans MS", cursive', spacing = 40, top = 90, title = null } = {}) {
  return canvas(w, h, (g) => {
    const r = rng(seed);
    g.save();
    if (torn) {
      // jagged left edge with alpha
      g.beginPath();
      g.moveTo(28, 0);
      for (let y = 0; y <= h; y += 12) g.lineTo(14 + r() * 22, y);
      g.lineTo(w, h);
      g.lineTo(w, 0);
      g.closePath();
      g.clip();
    }
    g.fillStyle = color;
    g.fillRect(0, 0, w, h);
    const grad = g.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, 'rgba(255,255,255,0.15)');
    grad.addColorStop(1, 'rgba(120,90,40,0.12)');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    if (kind === 'lined') {
      g.strokeStyle = 'rgba(70,110,190,0.35)';
      g.lineWidth = 2;
      for (let y = top - 10 + spacing; y < h; y += spacing) {
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(w, y);
        g.stroke();
      }
      g.strokeStyle = 'rgba(200,60,60,0.4)';
      g.beginPath();
      g.moveTo(70, 0);
      g.lineTo(70, h);
      g.stroke();
    } else if (kind === 'dotted') {
      g.fillStyle = 'rgba(80,80,80,0.35)';
      for (let y = 24; y < h; y += 24) for (let x = 24; x < w; x += 24) {
        g.beginPath();
        g.arc(x, y, 1.6, 0, Math.PI * 2);
        g.fill();
      }
    } else if (kind === 'grid') {
      g.strokeStyle = 'rgba(80,120,160,0.25)';
      g.lineWidth = 1;
      for (let y = 0; y < h; y += 20) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
      for (let x = 0; x < w; x += 20) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    }
    g.fillStyle = ink;
    if (title) {
      g.font = 'bold 40px "Segoe UI", Arial, sans-serif';
      g.fillText(title, 50, 70);
    }
    g.font = font;
    lines.forEach((ln, i) => {
      g.save();
      g.translate(80 + (r() - 0.5) * 6, top + i * spacing);
      g.rotate((r() - 0.5) * 0.03);
      g.fillText(ln, 0, 0);
      g.restore();
    });
    noiseFill(g, w, h, r, 2500, ['#000', '#8a6a3a'], [1, 2], [0.02, 0.05]);
    g.restore();
  });
}

export function grass(seed = 13) {
  return canvas(512, 512, (g, w, h) => {
    const r = rng(seed);
    g.fillStyle = '#4f7a2f';
    g.fillRect(0, 0, w, h);
    const cols = ['#5f8f35', '#3e6726', '#7aa547', '#2f5320', '#8db35a'];
    for (let i = 0; i < 9000; i++) {
      const x = r() * w, y = r() * h, len = 4 + r() * 10;
      g.strokeStyle = cols[(r() * cols.length) | 0];
      g.globalAlpha = 0.35 + r() * 0.5;
      g.lineWidth = 1 + r();
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (r() - 0.5) * 4, y - len);
      g.stroke();
    }
    g.globalAlpha = 1;
  });
}

export function soil(seed = 17, base = '#5a4030') {
  return canvas(512, 512, (g, w, h) => {
    const r = rng(seed);
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 400; i++) {
      g.globalAlpha = 0.08 + r() * 0.12;
      g.fillStyle = r() > 0.5 ? '#3a2a1f' : '#7a5a42';
      g.beginPath();
      g.ellipse(r() * w, r() * h, 4 + r() * 22, 3 + r() * 14, r() * 3, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
    noiseFill(g, w, h, r, 6000, ['#000', '#a08060'], [1, 3], [0.05, 0.15]);
  });
}

export function paving(seed = 19) {
  return canvas(512, 512, (g, w, h) => {
    const r = rng(seed);
    g.fillStyle = '#6d675d';
    g.fillRect(0, 0, w, h);
    const s = 64;
    for (let y = 0; y < h; y += s) {
      const off = (y / s) % 2 ? s / 2 : 0;
      for (let x = -s; x < w + s; x += s) {
        const v = 150 + r() * 40;
        g.fillStyle = `rgb(${v},${v - 6},${v - 16})`;
        roundRect(g, x + off + 3, y + 3, s - 6, s - 6, 8);
        g.fill();
        g.fillStyle = 'rgba(0,0,0,0.08)';
        roundRect(g, x + off + 3, y + s - 14, s - 6, 11, 6);
        g.fill();
      }
    }
    noiseFill(g, w, h, r, 7000, ['#000', '#fff'], [1, 2], [0.03, 0.1]);
  });
}

export function roundRect(g, x, y, w, h, rad) {
  g.beginPath();
  g.moveTo(x + rad, y);
  g.arcTo(x + w, y, x + w, y + h, rad);
  g.arcTo(x + w, y + h, x, y + h, rad);
  g.arcTo(x, y + h, x, y, rad);
  g.arcTo(x, y, x + w, y, rad);
  g.closePath();
}

export function star(g, cx, cy, rOuter, rInner, points = 5, rot = -Math.PI / 2) {
  g.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const rr = i % 2 ? rInner : rOuter;
    const a = rot + (i * Math.PI) / points;
    g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  g.closePath();
}

export function heart(g, cx, cy, s) {
  g.beginPath();
  g.moveTo(cx, cy + s * 0.35);
  g.bezierCurveTo(cx - s * 1.1, cy - s * 0.35, cx - s * 0.45, cy - s * 1.05, cx, cy - s * 0.45);
  g.bezierCurveTo(cx + s * 0.45, cy - s * 1.05, cx + s * 1.1, cy - s * 0.35, cx, cy + s * 0.35);
  g.closePath();
}

export function softDot(size = 64, inner = 'rgba(255,255,255,1)') {
  return canvas(size, size, (g, w) => {
    const grd = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    grd.addColorStop(0, inner);
    grd.addColorStop(0.4, 'rgba(255,255,255,0.35)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, w, w);
  });
}

// Linear bump/roughness map texture (never sRGB, per PBR rules).
export function bumpTex(c, { repeat = [1, 1], aniso = 4 } = {}) {
  const bc = canvas(c.width, c.height, (g, w, h) => {
    g.drawImage(c, 0, 0);
    const img = g.getImageData(0, 0, w, h);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      d[i] = d[i + 1] = d[i + 2] = lum;
    }
    g.putImageData(img, 0, 0);
  });
  return tex(bc, { repeat, srgb: false, aniso });
}

export function bark(seed = 31) {
  return canvas(256, 256, (g, w, h) => {
    const r = rng(seed);
    g.fillStyle = '#4e3726';
    g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 6) {
      g.fillStyle = r() > 0.5 ? '#352317' : '#664a34';
      g.globalAlpha = 0.25 + r() * 0.45;
      g.fillRect(x, 0, 2 + r() * 4, h);
    }
    for (let i = 0; i < 65; i++) {
      g.strokeStyle = r() > 0.4 ? '#25170e' : '#785a40';
      g.globalAlpha = 0.35 + r() * 0.4;
      g.lineWidth = 1 + r() * 2.5;
      const sx = r() * w;
      g.beginPath();
      for (let y = 0; y <= h; y += 16) {
        const ox = sx + Math.sin(y * 0.04 + i) * 3;
        y === 0 ? g.moveTo(ox, y) : g.lineTo(ox, y);
      }
      g.stroke();
    }
    g.globalAlpha = 1;
    noiseFill(g, w, h, r, 1800, ['#000', '#8c6e50'], [1, 3], [0.04, 0.14]);
  });
}

export function cork(seed = 41) {
  return canvas(256, 256, (g, w, h) => {
    const r = rng(seed);
    g.fillStyle = '#a47548';
    g.fillRect(0, 0, w, h);
    const cols = ['#8c5f36', '#ba8a5b', '#764d29', '#c79a6b'];
    for (let i = 0; i < 1600; i++) {
      g.globalAlpha = 0.25 + r() * 0.5;
      g.fillStyle = cols[(r() * cols.length) | 0];
      g.beginPath();
      g.ellipse(r() * w, r() * h, 2 + r() * 5, 1.5 + r() * 4, r() * 3, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
  });
}

export function tileRoof(seed = 53) {
  return canvas(256, 256, (g, w, h) => {
    const r = rng(seed);
    g.fillStyle = '#8b4331';
    g.fillRect(0, 0, w, h);
    const rows = 8;
    const cols = 10;
    const rh = h / rows;
    const cw = w / cols;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const shade = (r() - 0.5) * 26;
        g.fillStyle = `rgb(${145 + shade}, ${72 + shade * 0.5}, ${50 + shade * 0.4})`;
        roundRect(g, x * cw + 1, y * rh + 1, cw - 2, rh - 2, 4);
        g.fill();
        g.fillStyle = 'rgba(0,0,0,0.22)';
        g.fillRect(x * cw + 1, (y + 1) * rh - 5, cw - 2, 4);
      }
    }
    noiseFill(g, w, h, r, 1200, ['#000', '#c77c5e'], [1, 2], [0.04, 0.12]);
  });
}

// Stepped gradient ramp for MeshToonMaterial (linear, NearestFilter, no mipmaps)
export function toonGradient(steps = 4) {
  const values = steps === 3 ? [72, 165, 255] : [68, 132, 205, 255];
  const data = new Uint8Array(values.length * 4);
  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    data[i * 4] = v;
    data[i * 4 + 1] = v;
    data[i * 4 + 2] = v;
    data[i * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(data, values.length, 1, THREE.RGBAFormat);
  t.minFilter = THREE.NearestFilter;
  t.magFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

// Paint soft ambient occlusion along edges/corners directly into a texture canvas
export function bakeRoomAO(c, { top = 0, bottom = 0.32, left = 0.22, right = 0.22, tint = '18,14,24' } = {}) {
  const g = c.getContext('2d');
  const w = c.width;
  const h = c.height;
  if (bottom > 0) {
    const grd = g.createLinearGradient(0, h, 0, h * 0.72);
    grd.addColorStop(0, `rgba(${tint},${bottom})`);
    grd.addColorStop(1, `rgba(${tint},0)`);
    g.fillStyle = grd;
    g.fillRect(0, h * 0.72, w, h * 0.28);
  }
  if (top > 0) {
    const grd = g.createLinearGradient(0, 0, 0, h * 0.24);
    grd.addColorStop(0, `rgba(${tint},${top})`);
    grd.addColorStop(1, `rgba(${tint},0)`);
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h * 0.24);
  }
  if (left > 0) {
    const grd = g.createLinearGradient(0, 0, w * 0.16, 0);
    grd.addColorStop(0, `rgba(${tint},${left})`);
    grd.addColorStop(1, `rgba(${tint},0)`);
    g.fillStyle = grd;
    g.fillRect(0, 0, w * 0.16, h);
  }
  if (right > 0) {
    const grd = g.createLinearGradient(w, 0, w * 0.84, 0);
    grd.addColorStop(0, `rgba(${tint},${right})`);
    grd.addColorStop(1, `rgba(${tint},0)`);
    g.fillStyle = grd;
    g.fillRect(w * 0.84, 0, w * 0.16, h);
  }
  return c;
}

export function posterArt(seed = 1) {
  return canvas(256, 340, (g, w, h) => {
    const palettes = [
      ['#213555', '#e6b85c', '#f5efe2', '#c85a48'],
      ['#2d4f43', '#e5a44c', '#f3ead8', '#689c78'],
      ['#4a2f3e', '#eab863', '#f4ede0', '#5f87a8'],
    ];
    const p = palettes[seed % palettes.length];
    g.fillStyle = p[0];
    g.fillRect(0, 0, w, h);
    g.fillStyle = p[1];
    g.beginPath();
    g.arc(w * 0.52, h * 0.36, 56, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = p[3];
    g.beginPath();
    g.moveTo(0, h * 0.72);
    g.lineTo(w * 0.48, h * 0.45);
    g.lineTo(w, h * 0.78);
    g.lineTo(w, h);
    g.lineTo(0, h);
    g.closePath();
    g.fill();
    g.fillStyle = p[2];
    g.fillRect(28, h * 0.81, w - 56, 12);
    g.fillRect(48, h * 0.88, w - 96, 8);
  });
}

export function batikRug(seed = 21) {
  return canvas(512, 384, (g, w, h) => {
    const r = rng(seed);
    g.fillStyle = '#8b3e32';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#d9a45b';
    g.lineWidth = 10;
    g.strokeRect(18, 18, w - 36, h - 36);
    g.strokeStyle = '#efe2c6';
    g.lineWidth = 4;
    g.strokeRect(32, 32, w - 64, h - 64);
    // Warm geometric diamond parang-inspired motif
    for (let y = 64; y <= h - 64; y += 64) {
      for (let x = 64; x <= w - 64; x += 64) {
        g.fillStyle = '#c47b3a';
        g.beginPath();
        g.moveTo(x, y - 22);
        g.lineTo(x + 22, y);
        g.lineTo(x, y + 22);
        g.lineTo(x - 22, y);
        g.closePath();
        g.fill();
        g.fillStyle = '#efe2c6';
        g.beginPath();
        g.arc(x, y, 6, 0, Math.PI * 2);
        g.fill();
      }
    }
    noiseFill(g, w, h, r, 1400, ['#000', '#f5e8cf'], [1, 2], [0.03, 0.08]);
  });
}

export function laptopScreenTex() {
  return canvas(512, 320, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, w, h);
    grd.addColorStop(0, '#162238');
    grd.addColorStop(1, '#223354');
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);

    // Top bar
    g.fillStyle = '#0f1728';
    g.fillRect(0, 0, w, 26);
    g.fillStyle = '#e8c47a';
    g.font = 'bold 13px "Segoe UI", sans-serif';
    g.fillText('Tugas_Makalah_SI.docx', 14, 18);
    g.fillStyle = '#8cb4ff';
    g.fillText('23:40', w - 48, 18);

    // Main paper document pane
    g.fillStyle = '#f5eedf';
    roundRect(g, 18, 38, 306, 238, 8);
    g.fill();
    g.fillStyle = '#b43a32';
    g.fillRect(32, 54, 152, 8);
    g.fillStyle = '#4e5d78';
    for (let y = 76; y < 248; y += 20) {
      const len = y % 40 === 16 ? 250 : 210;
      g.fillRect(32, y, len, 7);
    }
    g.fillStyle = 'rgba(232, 186, 86, 0.42)';
    g.fillRect(30, 112, 232, 16);

    // Sidebar calendar & chat toast
    g.fillStyle = '#25385c';
    roundRect(g, 338, 38, 156, 134, 8);
    g.fill();
    g.fillStyle = '#e0635a';
    g.fillRect(338, 38, 156, 28);
    g.fillStyle = '#fff';
    g.font = 'bold 14px "Segoe UI", sans-serif';
    g.fillText('DEADLINE UTS', 360, 57);
    g.fillStyle = '#cfd9ec';
    for (let cy = 84; cy <= 144; cy += 22) {
      for (let cx = 354; cx <= 466; cx += 24) {
        g.fillRect(cx, cy, 14, 12);
      }
    }
    g.fillStyle = '#f2b84b';
    g.fillRect(426, 106, 14, 12);

    g.fillStyle = '#2d476b';
    roundRect(g, 338, 184, 156, 62, 8);
    g.fill();
    g.fillStyle = '#73d69d';
    g.beginPath();
    g.arc(356, 206, 7, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#eef4ff';
    g.font = '12px "Segoe UI", sans-serif';
    g.fillText('Kak Tio: Semangat!', 370, 210);
    g.fillStyle = '#9cb4db';
    g.fillRect(352, 224, 118, 6);

    // Bottom taskbar
    g.fillStyle = '#0c1220';
    g.fillRect(0, h - 30, w, 30);
    const icons = ['#4d88ff', '#e8a848', '#54b878', '#d45a5a'];
    icons.forEach((col, i) => {
      g.fillStyle = col;
      roundRect(g, 180 + i * 38, h - 24, 22, 18, 4);
      g.fill();
    });
  });
}

export function keyboardTex() {
  return canvas(256, 128, (g, w, h) => {
    g.fillStyle = '#222733';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#151922';
    roundRect(g, 14, 8, w - 28, 66, 4);
    g.fill();
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 13; c++) {
        g.fillStyle = r === 3 && c >= 4 && c <= 8 ? '#31384a' : '#2d3444';
        g.fillRect(20 + c * 16.8, 13 + r * 14, 13, 10);
      }
    }
    g.fillStyle = '#2c3342';
    roundRect(g, 88, 82, 80, 38, 4);
    g.fill();
  });
}

export function bookSpineTex(title = 'ARSIP', bgHex = '#35587d', accentHex = '#e6b85c') {
  return canvas(128, 384, (g, w, h) => {
    g.fillStyle = bgHex;
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(0,0,0,0.18)';
    g.fillRect(0, 0, 14, h);
    g.fillRect(w - 14, 0, 14, h);
    g.fillStyle = accentHex;
    g.fillRect(0, 26, w, 12);
    g.fillRect(0, h - 42, w, 12);
    g.fillStyle = '#f5eedd';
    roundRect(g, 16, 76, w - 32, 178, 6);
    g.fill();
    g.fillStyle = '#221a14';
    g.save();
    g.translate(w / 2, 165);
    g.rotate(-Math.PI / 2);
    g.font = 'bold 22px Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(title, 0, 0);
    g.restore();
  });
}

export function campusFlyer(seed = 0) {
  const configs = [
    { bg: '#f6efe0', head: '#2b5f44', acc: '#e3a544', title: 'SEMINAR', sub: 'MSPD SI-C' },
    { bg: '#eef3f8', head: '#2d4e78', acc: '#d45a4a', title: 'OPEN REC', sub: 'UKM KAMPUS' },
    { bg: '#fbf3e4', head: '#993d35', acc: '#e5b85c', title: 'DISKUSI', sub: 'TIPS KULIAH' },
  ];
  const cfg = configs[seed % configs.length];
  return canvas(256, 320, (g, w, h) => {
    g.fillStyle = cfg.bg;
    g.fillRect(0, 0, w, h);
    g.fillStyle = cfg.head;
    g.fillRect(14, 14, w - 28, 76);
    g.fillStyle = cfg.acc;
    g.beginPath();
    g.arc(w - 52, 52, 22, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#fffaf0';
    g.font = 'bold 26px Georgia, serif';
    g.fillText(cfg.title, 28, 52);
    g.font = 'bold 15px "Segoe UI", sans-serif';
    g.fillText(cfg.sub, 28, 76);
    g.fillStyle = '#403830';
    for (let y = 116; y <= 232; y += 26) {
      g.fillRect(22, y, w - 44 - (y % 52 === 12 ? 40 : 0), 10);
    }
    // Tear-off strip at bottom
    g.strokeStyle = '#a09382';
    g.setLineDash([6, 4]);
    g.beginPath();
    g.moveTo(14, 270);
    g.lineTo(w - 14, 270);
    g.stroke();
    g.setLineDash([]);
    for (let tx = 20; tx < w - 24; tx += 36) {
      g.strokeRect(tx, 274, 28, 36);
    }
  });
}

export function deskBlotterTex() {
  return canvas(512, 320, (g, w, h) => {
    const r = rng(109);
    g.fillStyle = '#1b352c';
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(0, 0, 0, 0.22)';
    g.fillRect(0, 0, w, 14);
    g.fillRect(0, h - 14, w, 14);
    g.fillRect(0, 0, 14, h);
    g.fillRect(w - 14, 0, 14, h);
    noiseFill(g, w, h, r, 2400, ['#0e201a', '#2b5244'], [1, 2], [0.05, 0.16]);
    g.strokeStyle = '#c9973e';
    g.lineWidth = 3;
    g.setLineDash([8, 6]);
    g.strokeRect(18, 18, w - 36, h - 36);
    g.setLineDash([]);
  });
}

export function lemonSliceTex() {
  return canvas(128, 128, (g, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    g.fillStyle = '#e5be3b';
    g.beginPath();
    g.arc(cx, cy, 58, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#fbf2cf';
    g.beginPath();
    g.arc(cx, cy, 50, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#f7d854';
    for (let i = 0; i < 8; i++) {
      const a0 = (i / 8) * Math.PI * 2 + 0.08;
      const a1 = ((i + 1) / 8) * Math.PI * 2 - 0.08;
      g.beginPath();
      g.moveTo(cx, cy);
      g.arc(cx, cy, 44, a0, a1);
      g.closePath();
      g.fill();
    }
    g.fillStyle = '#fff9e6';
    g.beginPath();
    g.arc(cx, cy, 7, 0, Math.PI * 2);
    g.fill();
  });
}
