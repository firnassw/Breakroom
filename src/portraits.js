// Visual-novel style illustrated character portraits (9 suspects x neutral/react + 3 clients),
// drop-in raster hook (`PORTRAIT_IMAGES`), Polaroid clue photos, and forensic Lab specimen visuals.

// Drop-in hook: set e.g. PORTRAIT_IMAGES.rani = { neutral: 'data:image/jpeg;base64,...', react: '...' }
export const PORTRAIT_IMAGES = {};

const PALETTES = {
  rani: { skin: '#e6b692', skinMid: '#d59d76', shadow: '#b57b58', hair: '#2c1b16', hairMid: '#462c22', hairHi: '#6b4534', outfit: '#c98827', outfitShade: '#915c12', inner: '#f3ede0' },
  dinda: { skin: '#ecc09c', skinMid: '#dba780', shadow: '#ba8560', hair: '#2a1e1a', hijab: '#e7a9b8', hijabMid: '#d490a1', hijabShade: '#b26f82', outfit: '#7f6ca8', outfitShade: '#5b4b82' },
  maya: { skin: '#dc9f7a', skinMid: '#c88762', shadow: '#a46644', hair: '#181922', hairMid: '#282b3a', hairHi: '#4b5169', outfit: '#2f3440', outfitShade: '#1c2028' },
  bima: { skin: '#cc8f68', skinMid: '#b97a54', shadow: '#945938', hair: '#171920', hairMid: '#2a2d3a', hairHi: '#4a4f63', outfit: '#213a66', outfitShade: '#142444', stripe: '#ebeef5' },
  fajar: { skin: '#d3956e', skinMid: '#be8059', shadow: '#985e3c', hair: '#16171d', hairMid: '#292b36', hairHi: '#464a5b', outfit: '#d86327', outfitShade: '#9e3f11', collar: '#1e222b' },
  yoga: { skin: '#e3b38c', skinMid: '#cf9a72', shadow: '#ae7954', hair: '#231b17', hairMid: '#3a2c24', hairHi: '#594437', outfit: '#386849', outfitShade: '#23452f', inner: '#eae2d3' },
  laras: { skin: '#e7ba97', skinMid: '#d4a17c', shadow: '#b27e5b', hair: '#2b1c17', hairMid: '#452e25', hairHi: '#694738', outfit: '#e6dac4', outfitShade: '#c2b398' },
  nadia: { skin: '#dca680', skinMid: '#c88f69', shadow: '#a56d4c', hair: '#221b18', hijab: '#203459', hijabMid: '#182847', hijabShade: '#101b32', outfit: '#b0b6c2', outfitShade: '#828a99', inner: '#f4efe5' },
  putri: { skin: '#d59a74', skinMid: '#c0845e', shadow: '#9c6443', hair: '#1d1817', hairMid: '#332927', hairHi: '#52423d', outfit: '#277875', outfitShade: '#17504e', inner: '#f1f3f5' },
  sinta: { skin: '#e4b28d', skinMid: '#d09b74', shadow: '#ae7955', hair: '#261b18', hairMid: '#3d2c26', hairHi: '#5c4339', outfit: '#4d6c8e', outfitShade: '#344c66' },
  raka: { skin: '#cf926b', skinMid: '#ba7d56', shadow: '#955b3a', hair: '#1a1a21', hairMid: '#2e303c', hairHi: '#4b4f61', outfit: '#46664c', outfitShade: '#2e4532' },
  dimas: { skin: '#e2b58f', skinMid: '#ce9c74', shadow: '#ac7b56', hair: '#1f1b19', hairMid: '#352e2b', hairHi: '#544943', outfit: '#6a5443', outfitShade: '#4a382b' },
};

function frame(id, inner, { transparentBg = false } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 320" preserveAspectRatio="xMidYMin slice" role="img" aria-label="${id}">
  <defs>
    <radialGradient id="bg_${id}" cx="46%" cy="38%" r="68%">
      <stop offset="0%" stop-color="#31394d"/>
      <stop offset="65%" stop-color="#1d2332"/>
      <stop offset="100%" stop-color="#111520"/>
    </radialGradient>
    <linearGradient id="rim_${id}" x1="0%" y1="0%" x2="100%" y2="85%">
      <stop offset="0%" stop-color="#ffd58f" stop-opacity="0.34"/>
      <stop offset="48%" stop-color="#ffd58f" stop-opacity="0.06"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="faceShade_${id}" x1="15%" y1="15%" x2="90%" y2="95%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.16"/>
      <stop offset="55%" stop-color="#ffffff" stop-opacity="0"/>
      <stop offset="100%" stop-color="#472015" stop-opacity="0.22"/>
    </linearGradient>
    <pattern id="plaid_${id}" width="22" height="22" patternUnits="userSpaceOnUse">
      <rect width="22" height="22" fill="#386849"/>
      <rect x="0" y="9" width="22" height="4" fill="#1e3d29" opacity="0.55"/>
      <rect x="9" y="0" width="4" height="22" fill="#1e3d29" opacity="0.55"/>
      <rect x="0" y="19" width="22" height="1.5" fill="#77a683" opacity="0.35"/>
      <rect x="19" y="0" width="1.5" height="22" fill="#77a683" opacity="0.35"/>
    </pattern>
    <pattern id="knit_${id}" width="16" height="16" patternUnits="userSpaceOnUse">
      <rect width="16" height="16" fill="#c98827"/>
      <path d="M2 2 L8 8 L14 2 M2 10 L8 16 L14 10" stroke="#9e6414" stroke-width="1.6" fill="none" opacity="0.45"/>
      <path d="M4 2 L8 6 L12 2" stroke="#e4ae52" stroke-width="1" fill="none" opacity="0.4"/>
    </pattern>
  </defs>
  ${transparentBg ? '' : `<rect width="280" height="320" fill="url(#bg_${id})"/><circle cx="140" cy="135" r="118" fill="url(#rim_${id})"/>`}
  ${inner}
</svg>`;
}

function faceBase(id, p, { headTilt = 0, blush = false, sweat = false, eyes = 'calm', mouth = 'smile', glasses = null, brows = 'calm', eyeColor = '#33201b' } = {}) {
  const tilt = headTilt ? `transform="rotate(${headTilt} 140 156)"` : '';

  const browL =
    brows === 'up'
      ? 'M100 116 Q113 106 125 113'
      : brows === 'raisedOne'
        ? 'M100 114 Q113 103 125 112'
        : brows === 'worried'
          ? 'M100 121 Q113 116 125 111'
          : 'M100 118 Q113 113 125 116';
  const browR =
    brows === 'up'
      ? 'M155 113 Q167 106 180 116'
      : brows === 'raisedOne'
        ? 'M155 117 Q167 114 180 118'
        : brows === 'worried'
          ? 'M155 111 Q167 116 180 121'
          : 'M155 116 Q167 113 180 118';

  const eyePos = eyes === 'down' ? 4 : 0;
  const eyeScaleY = eyes === 'wide' ? 1.18 : eyes === 'down' ? 0.68 : 1;
  const irisX = eyes === 'side' ? 3.5 : 0;

  let mouthEl = `
    <path d="M126 174 Q140 183 154 174" fill="none" stroke="#8b483b" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M132 178 Q140 182 148 178" fill="none" stroke="#e8a795" stroke-width="1.6" stroke-linecap="round" opacity="0.7"/>`;
  if (mouth === 'open') {
    mouthEl = `
      <ellipse cx="140" cy="177" rx="7.5" ry="6.5" fill="#6b2e27" stroke="#4d1e18" stroke-width="1.5"/>
      <path d="M134 180 Q140 176 146 180" fill="#a8534b" opacity="0.8"/>`;
  } else if (mouth === 'awkward') {
    mouthEl = `
      <path d="M127 176 Q139 180 153 172" fill="none" stroke="#854538" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M135 181 Q143 181 149 178" fill="none" stroke="#d99a8a" stroke-width="1.4" opacity="0.6"/>`;
  } else if (mouth === 'puzzled') {
    mouthEl = `<path d="M128 177 Q140 173 152 178" fill="none" stroke="#854538" stroke-width="2.3" stroke-linecap="round"/>`;
  } else if (mouth === 'gentle') {
    mouthEl = `<path d="M129 175 Q140 181 151 175" fill="none" stroke="#8b483b" stroke-width="2.2" stroke-linecap="round"/>`;
  }

  let glassEl = '';
  if (glasses === 'round') {
    glassEl = `<g stroke="#d5af68" stroke-width="2.4" fill="rgba(255,255,255,0.06)">
      <circle cx="114" cy="134" r="16.5"/>
      <circle cx="166" cy="134" r="16.5"/>
      <path d="M130.5 134 Q140 130 149.5 134" fill="none"/>
      <line x1="97.5" y1="132" x2="88" y2="128"/>
      <line x1="182.5" y1="132" x2="192" y2="128"/>
      <path d="M104 126 L112 121" stroke="#fff" stroke-width="1.4" opacity="0.45" stroke-linecap="round"/>
      <path d="M156 126 L164 121" stroke="#fff" stroke-width="1.4" opacity="0.45" stroke-linecap="round"/>
    </g>`;
  } else if (glasses === 'metal') {
    glassEl = `<g stroke="#cbd3e0" stroke-width="2.2" fill="rgba(215,236,255,0.07)">
      <rect x="97" y="122" width="34" height="23" rx="7"/>
      <rect x="149" y="122" width="34" height="23" rx="7"/>
      <line x1="131" y1="132" x2="149" y2="132"/>
      <line x1="97" y1="130" x2="88" y2="127"/>
      <line x1="183" y1="130" x2="192" y2="127"/>
    </g>`;
  }

  return `<g ${tilt}>
    <!-- Neck & collarbone shadow -->
    <path d="M120 185 L118 232 L162 232 L160 185 Z" fill="${p.skinMid}"/>
    <path d="M120 186 Q140 206 160 186 L160 202 Q140 216 120 202 Z" fill="${p.shadow}" opacity="0.78"/>
    <path d="M104 224 Q124 234 136 226 M176 224 Q156 234 144 226" stroke="${p.shadow}" stroke-width="1.8" fill="none" opacity="0.5"/>
    <!-- Ears with inner fold -->
    <ellipse cx="86" cy="140" rx="8.5" ry="13.5" fill="${p.skinMid}"/>
    <path d="M84 134 Q82 141 87 146" fill="none" stroke="${p.shadow}" stroke-width="1.6"/>
    <ellipse cx="194" cy="140" rx="8.5" ry="13.5" fill="${p.skinMid}"/>
    <path d="M196 134 Q198 141 193 146" fill="none" stroke="${p.shadow}" stroke-width="1.6"/>
    <!-- Sculpted Face -->
    <path d="M89 122 C89 78 191 78 191 122 C191 164 168 194 140 197 C112 194 89 164 89 122 Z" fill="${p.skin}"/>
    <path d="M89 122 C89 78 191 78 191 122 C191 164 168 194 140 197 C112 194 89 164 89 122 Z" fill="url(#faceShade_${id})"/>
    <!-- Cheekbone & chin warm highlight -->
    <ellipse cx="110" cy="148" rx="14" ry="8" fill="#ffe6d4" opacity="0.22"/>
    <ellipse cx="140" cy="189" rx="10" ry="4" fill="#ffe6d4" opacity="0.18"/>
    ${blush ? '<ellipse cx="107" cy="152" rx="13" ry="6.5" fill="#df6868" opacity="0.38"/><ellipse cx="173" cy="152" rx="13" ry="6.5" fill="#df6868" opacity="0.38"/>' : '<ellipse cx="107" cy="152" rx="11" ry="5" fill="#de7f75" opacity="0.16"/><ellipse cx="173" cy="152" rx="11" ry="5" fill="#de7f75" opacity="0.16"/>'}
    ${sweat ? '<path d="M174 100 Q179 110 174 114 Q169 110 174 100 Z" fill="#9bd8ff" opacity="0.82"/>' : ''}
    <!-- Tapered Eyebrows -->
    <path d="${browL}" fill="none" stroke="#221714" stroke-width="3.4" stroke-linecap="round"/>
    <path d="${browR}" fill="none" stroke="#221714" stroke-width="3.4" stroke-linecap="round"/>
    <!-- Detailed Almond Eyes -->
    <g transform="translate(0 ${eyePos})">
      <ellipse cx="114" cy="134" rx="10" ry="${7.2 * eyeScaleY}" fill="#fbf8f3"/>
      <ellipse cx="166" cy="134" rx="10" ry="${7.2 * eyeScaleY}" fill="#fbf8f3"/>
      <path d="M104 132 Q114 127 124 132" fill="none" stroke="#e0c3ae" stroke-width="1.6" opacity="0.7"/>
      <path d="M156 132 Q166 127 176 132" fill="none" stroke="#e0c3ae" stroke-width="1.6" opacity="0.7"/>
      <circle cx="${114 + irisX}" cy="${134.5 + (eyes === 'down' ? 1.5 : 0)}" r="5.5" fill="${eyeColor}"/>
      <circle cx="${166 + irisX}" cy="${134.5 + (eyes === 'down' ? 1.5 : 0)}" r="5.5" fill="${eyeColor}"/>
      <circle cx="${114 + irisX}" cy="${134.5 + (eyes === 'down' ? 1.5 : 0)}" r="2.7" fill="#120c0b"/>
      <circle cx="${166 + irisX}" cy="${134.5 + (eyes === 'down' ? 1.5 : 0)}" r="2.7" fill="#120c0b"/>
      <circle cx="${111.8 + irisX}" cy="${132 + (eyes === 'down' ? 1.5 : 0)}" r="1.8" fill="#ffffff"/>
      <circle cx="${163.8 + irisX}" cy="${132 + (eyes === 'down' ? 1.5 : 0)}" r="1.8" fill="#ffffff"/>
      <circle cx="${116.2 + irisX}" cy="${136.5 + (eyes === 'down' ? 1.5 : 0)}" r="0.9" fill="#ffffff" opacity="0.75"/>
      <circle cx="${168.2 + irisX}" cy="${136.5 + (eyes === 'down' ? 1.5 : 0)}" r="0.9" fill="#ffffff" opacity="0.75"/>
      <path d="M102 131 Q114 124 125 131" fill="none" stroke="#1b1210" stroke-width="2.8" stroke-linecap="round"/>
      <path d="M155 131 Q166 124 178 131" fill="none" stroke="#1b1210" stroke-width="2.8" stroke-linecap="round"/>
    </g>
    <!-- Nose with subtle bridge shadow -->
    <path d="M139 136 Q137 151 141 156 Q146 157 148 154" fill="none" stroke="${p.shadow}" stroke-width="2.2" stroke-linecap="round"/>
    <ellipse cx="141" cy="154" rx="3" ry="1.8" fill="#ffe8d8" opacity="0.3"/>
    <!-- Mouth -->
    ${mouthEl}
    ${glassEl}
  </g>`;
}

export function getPortraitSvg(id, pose = 'neutral', opts = {}) {
  const override = PORTRAIT_IMAGES[id]?.[pose] || PORTRAIT_IMAGES[id]?.neutral;
  if (override) {
    return `<img src="${override}" alt="${id}" class="portrait-img" />`;
  }
  const react = pose === 'react';
  const p = PALETTES[id] || PALETTES.rani;
  const uid = `${id}_${pose}_${opts.transparentBg ? 't' : 's'}`;

  switch (id) {
    case 'rani': {
      const backHair = `<path d="M68 136 C56 196 60 272 78 308 L202 308 C220 272 224 196 212 136 C204 72 172 52 140 52 C108 52 76 72 68 136 Z" fill="${p.hair}"/>
        <path d="M74 165 Q65 225 78 275 M206 165 Q215 225 202 275" stroke="${p.hairMid}" stroke-width="6" fill="none" stroke-linecap="round"/>`;
      const torso = `<path d="M40 320 C46 250 78 224 118 218 L162 218 C202 224 234 250 240 320 Z" fill="url(#knit_${uid})"/>
        <path d="M112 218 L140 282 L168 218 Z" fill="${p.inner}"/>
        <path d="M118 220 Q140 236 162 220" fill="none" stroke="#d5cdbf" stroke-width="3"/>
        <path d="M104 220 L135 292 M176 220 L145 292" stroke="${p.outfitShade}" stroke-width="6" stroke-linecap="round" fill="none"/>`;
      const frontHair = `<path d="M76 122 C80 68 112 54 142 56 C174 58 202 78 204 128 C192 102 172 86 144 86 C116 86 92 102 76 122 Z" fill="${p.hair}"/>
        <path d="M98 76 Q140 64 180 82" fill="none" stroke="${p.hairHi}" stroke-width="4" stroke-linecap="round" opacity="0.75"/>
        <path d="M84 128 Q78 168 92 204 M196 128 Q202 168 188 204" fill="none" stroke="${p.hairMid}" stroke-width="5" stroke-linecap="round"/>
        <polygon points="182,86 185,93 193,93 187,98 189,105 182,101 175,105 177,98 171,93 179,93" fill="#ffd25e" stroke="#a86d10" stroke-width="1.3"/>`;
      const hand = react
        ? `<g><path d="M70 320 L92 202 Q99 180 110 185 Q116 190 110 212 L98 320 Z" fill="${p.skin}" stroke="${p.shadow}" stroke-width="1.4"/>
           <ellipse cx="104" cy="180" rx="10" ry="12" fill="${p.skin}"/></g>`
        : '';
      return frame(uid, backHair + torso + faceBase(uid, p, react ? { headTilt: -3, blush: true, eyes: 'down', mouth: 'awkward', brows: 'worried' } : {}) + frontHair + hand, opts);
    }

    case 'dinda': {
      const hijabBack = `<path d="M72 130 C72 64 112 46 140 46 C168 46 208 64 208 130 C212 188 202 238 184 256 L96 256 C78 238 68 188 72 130 Z" fill="${p.hijab}"/>`;
      const torso = `<path d="M40 320 C48 248 80 222 118 218 L162 218 C200 222 232 248 240 320 Z" fill="${p.outfit}"/>
        <path d="M88 226 Q140 258 192 226" fill="none" stroke="${p.outfitShade}" stroke-width="6"/>
        <line x1="126" y1="246" x2="124" y2="288" stroke="#e4dff0" stroke-width="3" stroke-linecap="round"/>
        <line x1="154" y1="246" x2="156" y2="288" stroke="#e4dff0" stroke-width="3" stroke-linecap="round"/>`;
      const hijabFront = `<path d="M84 120 C88 72 118 56 140 56 C162 56 192 72 196 120 C192 98 172 82 140 82 C108 82 88 98 84 120 Z" fill="${p.hijab}"/>
        <path d="M82 142 C82 212 110 236 140 238 C170 236 198 212 198 142 C194 184 170 212 140 214 C110 212 86 184 82 142 Z" fill="${p.hijabShade}" opacity="0.65"/>
        <path d="M96 198 Q140 232 184 198 L178 238 Q140 258 102 238 Z" fill="${p.hijabMid}"/>
        <circle cx="140" cy="216" r="4" fill="#f6d88c"/>`;
      return frame(uid, hijabBack + torso + faceBase(uid, p, react ? { eyes: 'wide', mouth: 'open', brows: 'up', glasses: 'round' } : { glasses: 'round' }) + hijabFront, opts);
    }

    case 'maya': {
      const backHair = `<path d="M74 130 C72 64 112 48 140 48 C168 48 208 64 206 130 L210 188 C192 198 178 190 178 174 L102 174 C102 190 88 198 70 188 Z" fill="${p.hair}"/>`;
      const torso = `<path d="M40 320 C46 248 80 222 118 218 L162 218 C200 222 234 248 240 320 Z" fill="${p.outfit}"/>
        <path d="M114 218 Q140 240 166 218" fill="none" stroke="#181b22" stroke-width="6"/>
        <circle cx="140" cy="274" r="18" fill="none" stroke="#d89b3c" stroke-width="2.5" opacity="0.55"/>
        <polygon points="140,259 152,282 128,282" fill="none" stroke="#d89b3c" stroke-width="2" opacity="0.45"/>`;
      const frontHair = `<path d="M80 118 C86 64 114 54 140 54 C166 54 194 64 200 118 L178 110 L168 96 L156 110 L136 108 L124 96 L108 110 Z" fill="${p.hair}"/>
        <path d="M96 72 Q140 62 182 74" fill="none" stroke="${p.hairHi}" stroke-width="3.5" stroke-linecap="round"/>`;
      const phones = `<path d="M102 216 C98 250 122 264 140 264 C158 264 182 250 178 216" fill="none" stroke="#15181f" stroke-width="8"/>
        <rect x="90" y="218" width="17" height="30" rx="7" fill="#2d3342" stroke="#626b84" stroke-width="1.8"/>
        <rect x="173" y="218" width="17" height="30" rx="7" fill="#2d3342" stroke="#626b84" stroke-width="1.8"/>`;
      return frame(uid, backHair + torso + faceBase(uid, p, react ? { headTilt: 3, eyes: 'side', mouth: 'puzzled', brows: 'raisedOne' } : {}) + frontHair + phones, opts);
    }

    case 'bima': {
      const torso = `<path d="M36 320 C42 246 76 220 118 214 L162 214 C204 220 238 246 244 320 Z" fill="${p.outfit}"/>
        <path d="M110 214 L140 272 L170 214" fill="${p.outfitShade}" stroke="${p.stripe}" stroke-width="3"/>
        <path d="M52 262 L84 252 M228 262 L196 252" stroke="${p.stripe}" stroke-width="4.5" stroke-linecap="round"/>
        <path d="M164 214 Q190 214 200 242 L198 318 L166 318 L170 244 Z" fill="#efeae0" stroke="#cbc3b2" stroke-width="1.8"/>`;
      const hair = `<path d="M84 124 C80 76 110 54 140 54 C170 54 200 76 196 124 C186 96 164 84 140 84 C116 84 94 96 84 124 Z" fill="${p.hair}"/>
        <path d="M100 74 Q140 60 178 74" fill="none" stroke="${p.hairHi}" stroke-width="4" stroke-linecap="round"/>`;
      const hand = react
        ? `<path d="M64 320 L82 212 Q85 188 98 186 L99 214 L84 320 Z" fill="${p.skin}" stroke="${p.shadow}" stroke-width="1.4"/>`
        : '';
      return frame(uid, torso + faceBase(uid, p, react ? { headTilt: -3, sweat: true, blush: true, eyes: 'side', mouth: 'awkward', brows: 'worried' } : { sweat: true }) + hair + hand, opts);
    }

    case 'fajar': {
      const torso = `<path d="M38 320 C44 246 78 222 118 216 L162 216 C202 222 236 246 242 320 Z" fill="${p.outfit}"/>
        <path d="M114 216 L140 250 L166 216 Z" fill="${p.collar}"/>
        <path d="M56 248 L70 320 M224 248 L210 320" stroke="${p.collar}" stroke-width="14"/>`;
      const curlyHair = `<g fill="${p.hair}">
        <circle cx="96" cy="88" r="19"/><circle cx="120" cy="70" r="21"/><circle cx="146" cy="68" r="21"/>
        <circle cx="172" cy="78" r="20"/><circle cx="188" cy="102" r="16"/><circle cx="88" cy="110" r="15"/>
      </g><g fill="${p.hairHi}" opacity="0.35">
        <circle cx="122" cy="68" r="8"/><circle cx="150" cy="66" r="9"/>
      </g>`;
      return frame(uid, torso + faceBase(uid, p, react ? { eyes: 'wide', mouth: 'open', brows: 'up' } : {}) + curlyHair, opts);
    }

    case 'yoga': {
      const torso = `<path d="M40 320 C46 246 80 222 118 216 L162 216 C200 222 234 246 240 320 Z" fill="url(#plaid_${uid})"/>
        <path d="M120 216 L140 282 L160 216 Z" fill="${p.inner}"/>
        <path d="M112 216 L124 260 M168 216 L156 260" stroke="${p.outfitShade}" stroke-width="4" fill="none"/>`;
      const hair = `<path d="M82 128 C78 72 110 54 142 54 C176 54 202 78 198 128 C184 98 166 86 138 88 C112 90 94 104 82 128 Z" fill="${p.hair}"/>
        <path d="M100 72 Q140 60 176 74" fill="none" stroke="${p.hairHi}" stroke-width="3.5" stroke-linecap="round"/>`;
      const hand = react
        ? `<path d="M214 320 L196 164 Q192 146 182 150 L189 184 L194 320 Z" fill="${p.skin}" stroke="${p.shadow}" stroke-width="1.4"/>`
        : '';
      return frame(uid, torso + faceBase(uid, p, react ? { headTilt: 3, eyes: 'side', mouth: 'puzzled', brows: 'raisedOne', glasses: 'metal' } : { glasses: 'metal' }) + hair + hand, opts);
    }

    case 'laras': {
      const backHair = `<path d="M78 126 C72 72 106 54 140 54 C174 54 208 72 202 126 Z" fill="${p.hair}"/>
        <g fill="${p.hair}">
          <ellipse cx="192" cy="172" rx="12" ry="14"/><ellipse cx="195" cy="196" rx="11" ry="14"/>
          <ellipse cx="192" cy="220" rx="10" ry="13"/><ellipse cx="188" cy="242" rx="9" ry="12"/>
        </g>
        <rect x="181" y="252" width="14" height="5" rx="2.5" fill="#4b9b6a"/>`;
      const torso = `<path d="M40 320 C48 248 80 224 118 218 L162 218 C200 224 232 248 240 320 Z" fill="${p.outfit}"/>
        <path d="M110 218 Q140 246 170 218" fill="none" stroke="${p.outfitShade}" stroke-width="8" stroke-linecap="round"/>`;
      const frontHair = `<path d="M82 122 C86 72 116 58 140 58 C166 58 196 72 198 122 C180 98 156 86 132 92 C110 96 94 106 82 122 Z" fill="${p.hair}"/>
        <path d="M100 76 Q142 64 176 78" fill="none" stroke="${p.hairHi}" stroke-width="3.5" stroke-linecap="round"/>
        <rect x="73" y="102" width="5" height="38" rx="2.5" transform="rotate(-22 75 121)" fill="#2d8659" stroke="#184d32" stroke-width="1.2"/>`;
      const notebook = react
        ? `<g transform="rotate(-6 140 274)">
            <rect x="94" y="236" width="92" height="82" rx="5" fill="#e9dfc9" stroke="#b5a689" stroke-width="2.2"/>
            <line x1="108" y1="258" x2="172" y2="258" stroke="#2d8659" stroke-width="2.2" opacity="0.7"/>
            <line x1="108" y1="274" x2="164" y2="274" stroke="#2d8659" stroke-width="2.2" opacity="0.55"/>
          </g>`
        : '';
      return frame(uid, backHair + torso + faceBase(uid, p, react ? { headTilt: -2, blush: true, eyes: 'down', mouth: 'gentle', brows: 'worried' } : {}) + frontHair + notebook, opts);
    }

    case 'nadia': {
      const hijabBack = `<path d="M72 130 C72 64 112 46 140 46 C168 46 208 64 208 130 C210 186 200 232 182 252 L98 252 C80 232 70 186 72 130 Z" fill="${p.hijab}"/>`;
      const torso = `<path d="M40 320 C48 248 80 222 118 218 L162 218 C200 222 232 248 240 320 Z" fill="${p.outfit}"/>
        <path d="M114 218 L140 290 L166 218 Z" fill="${p.inner}"/>
        <path d="M106 220 L132 288 M174 220 L148 288" stroke="${p.outfitShade}" stroke-width="5"/>`;
      const hijabFront = `<path d="M84 120 C88 72 118 56 140 56 C162 56 192 72 196 120 C192 98 172 82 140 82 C108 82 88 98 84 120 Z" fill="${p.hijab}"/>
        <path d="M96 198 Q140 232 184 198 L178 238 Q140 258 102 238 Z" fill="${p.hijabShade}"/>`;
      const hand = react
        ? `<ellipse cx="142" cy="254" rx="16" ry="12" fill="${p.skin}" stroke="${p.shadow}" stroke-width="1.4"/>`
        : '';
      return frame(uid, hijabBack + torso + faceBase(uid, p, react ? { eyes: 'wide', mouth: 'open', brows: 'up' } : {}) + hijabFront + hand, opts);
    }

    case 'putri': {
      const pony = `<path d="M174 74 C214 70 232 114 218 164 C206 154 198 122 178 102 Z" fill="${p.hair}"/>`;
      const torso = `<path d="M38 320 C46 246 80 222 118 216 L162 216 C200 222 234 246 242 320 Z" fill="${p.outfit}"/>
        <path d="M106 216 L140 262 L174 216" fill="${p.outfitShade}" stroke="${p.inner}" stroke-width="3.5"/>
        <line x1="140" y1="262" x2="140" y2="320" stroke="${p.outfitShade}" stroke-width="3"/>`;
      const hair = `<path d="M82 122 C86 70 116 56 140 56 C166 56 196 70 198 122 C180 94 162 82 140 82 C118 82 100 94 82 122 Z" fill="${p.hair}"/>`;
      return frame(uid, pony + torso + faceBase(uid, p, react ? { headTilt: 7, eyes: 'side', mouth: 'puzzled', brows: 'raisedOne' } : {}) + hair, opts);
    }

    default: {
      const torso = `<path d="M40 320 C48 248 80 224 118 218 L162 218 C200 224 232 248 240 320 Z" fill="${p.outfit}"/>
        <path d="M114 218 L140 256 L166 218 Z" fill="${p.outfitShade}"/>`;
      const hair = `<path d="M84 126 C84 70 114 54 140 54 C166 54 196 70 196 126 C180 96 160 84 140 84 C120 84 100 96 84 126 Z" fill="${p.hair}"/>`;
      return frame(uid, torso + faceBase(uid, p, {}) + hair, opts);
    }
  }
}

export function renderLabVisual(caseId, spec, activeLenses = []) {
  const showShape = activeLenses.includes('bentuk') || activeLenses.includes('pola') || activeLenses.includes('kertas');
  const showColor = activeLenses.includes('warna') || activeLenses.includes('tinta');
  const showSize = activeLenses.includes('ukuran') || activeLenses.includes('langkah') || activeLenses.includes('sobekan');

  if (caseId === 'pantry') {
    const isHeart = spec.bentuk === 'Hati';
    const isSilver = spec.warna === 'Perak';
    const scale = spec.ukuran === '2,5 cm' ? 1.25 : 0.92;
    const fill = isSilver ? '#cfd8e3' : '#f2c14e';
    const stroke = isSilver ? '#7d8fa3' : '#b88214';
    const shapeEl = isHeart
      ? `<path d="M100 128 C60 96 58 64 82 58 C94 55 100 66 100 72 C100 66 106 55 118 58 C142 64 140 96 100 128 Z" fill="${fill}" stroke="${stroke}" stroke-width="3"/>`
      : `<polygon points="100,48 112,78 144,80 119,100 127,132 100,114 73,132 81,100 56,80 88,78" fill="${fill}" stroke="${stroke}" stroke-width="3"/>`;
    return `<svg viewBox="0 0 200 160" class="lab-svg">
      <rect width="200" height="160" rx="8" fill="#182026"/>
      <rect x="16" y="16" width="168" height="128" rx="6" fill="#202a31" stroke="#47665c" stroke-dasharray="4 4"/>
      <g transform="translate(100 84) scale(${scale}) translate(-100 -88)">${shapeEl}</g>
      ${showSize ? `<g stroke="#d89b3c" stroke-width="1.5" fill="#f5f0e6" font-size="11" font-family="sans-serif">
        <line x1="48" y1="142" x2="152" y2="142"/><line x1="48" y1="137" x2="48" y2="147"/><line x1="152" y1="137" x2="152" y2="147"/>
        <text x="100" y="137" text-anchor="middle">${spec.ukuran}</text>
      </g>` : ''}
      ${showShape ? `<text x="24" y="32" fill="#e6be6c" font-size="10" font-family="sans-serif">${spec.bentuk}</text>` : ''}
      ${showColor ? `<circle cx="168" cy="28" r="8" fill="${fill}" stroke="#fff" stroke-width="1.5"/>` : ''}
    </svg>`;
  }

  if (caseId === 'taman') {
    const isRound = spec.pola === 'Pul bulat';
    const isSmall = spec.ukuran === '39';
    const isDeep = spec.langkah.includes('Dalam');
    const sc = isSmall ? 0.84 : 1.04;
    const tread = isRound
      ? `<circle cx="88" cy="52" r="5" fill="#70513c"/><circle cx="112" cy="52" r="5" fill="#70513c"/>
         <circle cx="84" cy="74" r="5" fill="#70513c"/><circle cx="116" cy="74" r="5" fill="#70513c"/>
         <circle cx="90" cy="112" r="5" fill="#70513c"/><circle cx="110" cy="112" r="5" fill="#70513c"/>`
      : `<path d="M80 50 L100 42 L120 50 M80 66 L100 58 L120 66 M80 82 L100 74 L120 82 M84 112 L100 105 L116 112 M84 125 L100 118 L116 125" fill="none" stroke="#3c281b" stroke-width="4" stroke-linecap="round"/>`;
    return `<svg viewBox="0 0 200 160" class="lab-svg">
      <rect width="200" height="160" rx="8" fill="#211a16"/>
      <ellipse cx="100" cy="82" rx="68" ry="62" fill="#3b2b21"/>
      <g transform="translate(100 84) scale(${sc}) translate(-100 -84)">
        <path d="M76 58 C74 30 126 30 124 58 C123 76 118 86 118 104 C118 134 82 134 82 104 C82 86 77 76 76 58 Z" fill="${isDeep ? '#231710' : '#4a3629'}" stroke="#6b503e" stroke-width="2"/>
        ${tread}
      </g>
      ${showSize ? `<text x="166" y="34" fill="#d89b3c" font-size="11" font-weight="bold" text-anchor="end">EU ${spec.ukuran}</text>` : ''}
      ${showShape ? `<text x="24" y="34" fill="#e6dcc6" font-size="10">${spec.pola}</text>` : ''}
      ${isDeep && showSize ? '<text x="100" y="150" fill="#7ec897" font-size="10" text-anchor="middle">Tekanan ujung dalam</text>' : ''}
    </svg>`;
  }

  const isLined = spec.kertas === 'Bergaris';
  const isBlack = spec.tinta === 'Hitam';
  const isTorn = spec.sobekan.includes('Pas');
  const inkCol = isBlack ? '#252830' : '#26734d';
  const pat = isLined
    ? [40, 56, 72, 88, 104, 120].map((y) => `<line x1="48" y1="${y}" x2="152" y2="${y}" stroke="#7aa3d6" stroke-width="1"/>`).join('')
    : Array.from({ length: 5 }, (_, r) => Array.from({ length: 6 }, (_, c) => `<circle cx="${56 + c * 17}" cy="${42 + r * 20}" r="1.4" fill="#8b8374"/>`).join('')).join('');
  const edge = isTorn
    ? 'M52 22 L45 36 L54 52 L44 68 L53 86 L44 104 L54 122 L48 138 L156 138 L156 22 Z'
    : 'M48 22 L48 138 L156 138 L156 22 Z';
  return `<svg viewBox="0 0 200 160" class="lab-svg">
    <rect width="200" height="160" rx="8" fill="#182026"/>
    <path d="${edge}" fill="#f3ecdc" stroke="#c8bc9f" stroke-width="2"/>
    ${pat}
    <path d="M64 48 Q95 45 138 49 M64 68 Q105 64 142 70 M64 88 Q90 86 128 89 M64 108 Q100 104 136 109" fill="none" stroke="${inkCol}" stroke-width="2.8" stroke-linecap="round"/>
    ${showShape ? `<text x="16" y="18" fill="#e6be6c" font-size="10">${spec.kertas.split(' ')[0]}</text>` : ''}
    ${showColor ? `<circle cx="176" cy="24" r="7" fill="${inkCol}" stroke="#fff" stroke-width="1.5"/>` : ''}
    ${showSize ? `<text x="100" y="153" fill="${isTorn ? '#7ec897' : '#d89b3c'}" font-size="10" text-anchor="middle">${isTorn ? 'Sobekan cocok' : 'Halaman utuh'}</text>` : ''}
  </svg>`;
}

export function renderCluePhoto(caseId) {
  if (caseId === 'pantry') {
    return `<svg viewBox="0 0 280 150" class="clue-photo-svg">
      <defs><linearGradient id="ppantry" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#141b2d"/><stop offset="100%" stop-color="#2a2119"/></linearGradient></defs>
      <rect width="280" height="150" fill="url(#ppantry)"/>
      <rect x="28" y="20" width="224" height="110" rx="6" fill="#ede3ce" stroke="#b9a98a" stroke-width="2"/>
      <line x1="140" y1="20" x2="140" y2="130" stroke="#c2b49a" stroke-width="2"/>
      <line x1="46" y1="46" x2="122" y2="46" stroke="#6f6556" stroke-width="3"/>
      <line x1="46" y1="66" x2="112" y2="66" stroke="#6f6556" stroke-width="3"/>
      <line x1="46" y1="86" x2="124" y2="86" stroke="#6f6556" stroke-width="3"/>
      <polygon points="182,48 187,60 200,61 190,69 193,82 182,75 171,82 174,69 164,61 177,60" fill="#f0bd42" stroke="#b98114"/>
      <polygon points="218,72 221,80 230,81 223,87 225,95 218,90 211,95 213,87 206,81 215,80" fill="#f0bd42" stroke="#b98114"/>
      <circle cx="235" cy="36" r="14" fill="#ffcf70" opacity="0.32"/>
    </svg>`;
  }
  if (caseId === 'taman') {
    return `<svg viewBox="0 0 280 150" class="clue-photo-svg">
      <defs><linearGradient id="ptam" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#8bb1cb"/><stop offset="60%" stop-color="#e7bd82"/></linearGradient></defs>
      <rect width="280" height="150" fill="url(#ptam)"/>
      <rect y="78" width="280" height="72" fill="#4f7438"/>
      <path d="M90 150 Q120 110 132 78 L162 78 Q174 115 214 150 Z" fill="#9a9080"/>
      <circle cx="48" cy="48" r="34" fill="#3a5d29" opacity="0.9"/>
      <circle cx="230" cy="44" r="38" fill="#4a7032" opacity="0.9"/>
      <ellipse cx="146" cy="122" rx="20" ry="8" fill="#5e7f91" opacity="0.7"/>
      <circle cx="152" cy="36" r="18" fill="#ffe19c" opacity="0.8"/>
    </svg>`;
  }
  return `<svg viewBox="0 0 280 150" class="clue-photo-svg">
    <rect width="280" height="150" fill="#231914"/>
    <ellipse cx="140" cy="76" rx="115" ry="64" fill="#553c29"/>
    <path d="M98 20 L92 40 L100 60 L90 82 L99 106 L94 128 L194 128 L194 20 Z" fill="#f2ead9" stroke="#cabda2" stroke-width="2"/>
    <path d="M112 52 H174 M112 70 H170 M112 88 H164 M112 106 H158" stroke="#2c7a52" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
}
