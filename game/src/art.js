// Embertide Atlas — every illustration is an SVG drawn by this code.
// No image files, no network: silhouettes, gradients and a few brave shapes.

const DEFS = `
<defs>
  <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#17505f"/><stop offset="1" stop-color="#07151d"/>
  </linearGradient>
  <radialGradient id="glow" cx=".5" cy=".42" r=".55">
    <stop offset="0" stop-color="#ffcf7a" stop-opacity=".85"/>
    <stop offset="1" stop-color="#ffcf7a" stop-opacity="0"/>
  </radialGradient>
</defs>`;

function frame(inner) {
  return `<svg viewBox="0 0 200 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    ${DEFS}<rect width="200" height="120" fill="url(#sea)"/>
    <circle cx="100" cy="52" r="58" fill="url(#glow)"/>${inner}</svg>`;
}

// Small scenes for card faces, keyed by the card's `art` field.
export function cardArt(kind) {
  const scenes = {
    lance: `<path d="M28 96 L150 26 l22-14-8 26L52 108z" fill="#f3e3bd"/>
      <path d="M150 26 l22-14-8 26z" fill="#ff9b3d"/><circle cx="46" cy="88" r="9" fill="#14606e"/>`,
    wave: `<path d="M0 84 Q40 40 84 66 T200 52 V120 H0z" fill="#2b969e"/>
      <path d="M0 96 Q50 62 104 82 T200 76 V120 H0z" fill="#bfe8dd" opacity=".75"/>`,
    compass: `<circle cx="100" cy="60" r="40" fill="#f3e3bd"/><circle cx="100" cy="60" r="32" fill="#0d3342"/>
      <path d="M100 30 L112 60 L100 90 L88 60z" fill="#ff9b3d"/>
      <path d="M70 60 L100 48 L130 60 L100 72z" fill="#bfe8dd"/>`,
    hook: `<path d="M118 8 v52 a26 26 0 1 1-26-26" fill="none" stroke="#f3e3bd" stroke-width="10" stroke-linecap="round"/>
      <circle cx="118" cy="10" r="9" fill="none" stroke="#ff9b3d" stroke-width="6"/>`,
    ward: `<path d="M100 14 L146 30 V62 C146 88 124 102 100 112 C76 102 54 88 54 62 V30z" fill="#bfe8dd"/>
      <path d="M100 26 L134 38 V62 C134 80 118 92 100 100 C82 92 66 80 66 62 V38z" fill="#14606e"/>`,
    gull: `<path d="M20 70 Q60 34 96 62 Q128 30 180 58 Q138 58 108 82 Q66 92 20 70z" fill="#f8ecc9"/>
      <circle cx="150" cy="58" r="4" fill="#07151d"/>`,
    lantern: `<rect x="78" y="26" width="44" height="66" rx="10" fill="#2c1c08"/>
      <rect x="86" y="36" width="28" height="46" rx="7" fill="#ffcf7a"/>
      <path d="M100 44 q12 16 0 30 q-12-14 0-30" fill="#ff9b3d"/>
      <path d="M84 26 q16-18 32 0" fill="none" stroke="#f3e3bd" stroke-width="6"/>`,
    net: `<path d="M30 20 L170 20 L140 104 L60 104z" fill="none" stroke="#f3e3bd" stroke-width="4"/>
      <path d="M58 20 L78 104 M100 20 V104 M142 20 L122 104 M38 52 H162 M48 80 H152"
        stroke="#bfe8dd" stroke-width="3" fill="none"/>`,
    shell: `<path d="M40 96 a60 52 0 0 1 120 0z" fill="#e4c98d"/>
      <path d="M100 44 V96 M66 56 L80 96 M134 56 L120 96" stroke="#8a6420" stroke-width="5"/>
      <circle cx="100" cy="88" r="10" fill="#ff9b3d"/>`,
    map: `<rect x="34" y="22" width="132" height="80" rx="6" fill="#f3e3bd"/>
      <path d="M48 84 Q80 40 108 62 T152 36" fill="none" stroke="#14606e" stroke-width="5" stroke-dasharray="8 6"/>
      <path d="M146 30 l12 12 M158 30 l-12 12" stroke="#e4574e" stroke-width="6" stroke-linecap="round"/>`,
    harpoon: `<path d="M36 100 L140 30 M64 108 L168 38" stroke="#f3e3bd" stroke-width="8" stroke-linecap="round"/>
      <path d="M140 30 l4-20 12 16z M168 38 l4-20 12 16z" fill="#ff9b3d"/>`,
    bell: `<path d="M100 18 a38 40 0 0 1 38 40 l8 30 H54 l8-30 a38 40 0 0 1 38-40" fill="#c3aef5"/>
      <circle cx="100" cy="100" r="10" fill="#f4c95d"/><rect x="90" y="6" width="20" height="14" rx="5" fill="#9a7bff"/>`,
    eel: `<path d="M18 84 Q60 30 104 62 T186 44" fill="none" stroke="#7fd4c9" stroke-width="17" stroke-linecap="round"/>
      <circle cx="176" cy="46" r="13" fill="#7fd4c9"/><circle cx="180" cy="42" r="4" fill="#07151d"/>
      <path d="M70 52 l10-20 8 18 M118 60 l12-18 6 18" fill="#bfe8dd"/>`,
    anchor: `<circle cx="100" cy="22" r="11" fill="none" stroke="#f3e3bd" stroke-width="7"/>
      <path d="M100 33 V96 M58 56 H142 M44 74 a62 40 0 0 0 112 0" fill="none" stroke="#f3e3bd" stroke-width="9" stroke-linecap="round"/>
      <path d="M44 74 l-4-20 20 8z M156 74 l4-20-20 8z" fill="#ff9b3d"/>`,
    ledger: `<rect x="58" y="16" width="84" height="92" rx="7" fill="#5b3a8a"/>
      <rect x="68" y="28" width="64" height="68" fill="#f3e3bd"/>
      <path d="M78 46 h44 M78 62 h44 M78 78 h28" stroke="#14606e" stroke-width="5" stroke-linecap="round"/>`,
    fog: `<ellipse cx="70" cy="66" rx="56" ry="24" fill="#bfe8dd" opacity=".8"/>
      <ellipse cx="128" cy="50" rx="60" ry="26" fill="#e8f6f0" opacity=".75"/>
      <ellipse cx="100" cy="84" rx="72" ry="22" fill="#9fc4bd" opacity=".7"/>`,
    coin: `<circle cx="100" cy="60" r="38" fill="#f4c95d"/><circle cx="100" cy="60" r="29" fill="none" stroke="#b8860b" stroke-width="5"/>
      <path d="M100 40 v40 M86 50 q14-10 28 0 q-14 12-28 4" fill="none" stroke="#8a6420" stroke-width="6" stroke-linecap="round"/>`,
    wind: `<path d="M24 48 h92 a18 18 0 1 0-18-18 M14 74 h120 a18 18 0 1 1-18 18"
      fill="none" stroke="#bfe8dd" stroke-width="9" stroke-linecap="round"/>`,
    leviathan: `<path d="M8 92 Q40 34 92 44 Q132 52 150 24 L162 58 Q196 66 192 96 Q120 78 60 100z" fill="#14606e"/>
      <circle cx="148" cy="48" r="6" fill="#ffcf7a"/>
      <path d="M60 44 l12-24 10 22 M96 50 l14-22 8 24" fill="#2b969e"/>`,
    crown: `<path d="M44 92 L36 38 L74 66 L100 26 L126 66 L164 38 L156 92z" fill="#f4c95d"/>
      <circle cx="100" cy="74" r="9" fill="#e4574e"/><circle cx="64" cy="80" r="7" fill="#14606e"/>
      <circle cx="136" cy="80" r="7" fill="#9a7bff"/>`,
    storm: `<path d="M100 106 a44 44 0 1 1 44-44 a32 32 0 1 0-32 32 a20 20 0 1 1 20-20"
      fill="none" stroke="#bfe8dd" stroke-width="11" stroke-linecap="round"/>
      <path d="M158 14 L136 52 h18 L128 92 L176 42 h-20z" fill="#ffcf7a"/>`,
    heart: `<path d="M100 104 C40 70 44 24 76 24 C92 24 100 38 100 46 C100 38 108 24 124 24 C156 24 160 70 100 104z" fill="#e4574e"/>
      <path d="M64 52 h22 l8-14 10 26 8-12 h24" fill="none" stroke="#ffe3c2" stroke-width="6" stroke-linejoin="round"/>`,
  };
  return frame(scenes[kind] || scenes.wave);
}

// Full-body foe portraits, keyed by the enemy's `art` field.
export function foeArt(kind, hue) {
  const eye = (x, y, r = 5) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffe9a8"/><circle cx="${x}" cy="${y}" r="${r / 2}" fill="#07151d"/>`;
  const bodies = {
    eel: `<path d="M30 190 Q60 90 120 120 T196 60" fill="none" stroke="${hue}" stroke-width="34" stroke-linecap="round"/>
      <circle cx="196" cy="58" r="27" fill="${hue}"/>${eye(204, 50, 7)}
      <path d="M84 108 l14-38 14 34 M138 108 l18-32 10 34" fill="#bfe8dd"/>
      <path d="M196 74 q16 8 26 2" stroke="#07151d" stroke-width="5" fill="none"/>`,
    brute: `<ellipse cx="125" cy="140" rx="82" ry="76" fill="${hue}"/>
      <path d="M52 108 a82 76 0 0 1 146 0 l-16 10 a66 58 0 0 0-114 0z" fill="#8a6420"/>
      ${eye(98, 132, 8)}${eye(152, 132, 8)}
      <path d="M92 176 q33 18 66 0" stroke="#2c1c08" stroke-width="7" fill="none" stroke-linecap="round"/>
      <circle cx="66" cy="86" r="13" fill="#e4c98d"/><circle cx="184" cy="92" r="16" fill="#e4c98d"/>
      <circle cx="126" cy="66" r="11" fill="#e4c98d"/>`,
    wraith: `<path d="M125 22 a52 56 0 0 1 52 56 l12 44 H61 l12-44 a52 56 0 0 1 52-56" fill="${hue}"/>
      ${eye(104, 92, 8)}${eye(146, 92, 8)}
      <ellipse cx="125" cy="126" rx="13" ry="18" fill="#2c1450"/>
      <circle cx="125" cy="140" r="13" fill="#f4c95d"/>
      <path d="M52 176 q24-16 48 0 t48 0 t48 0" fill="none" stroke="${hue}" stroke-width="10" opacity=".6"/>`,
    cultist: `<path d="M125 26 C84 44 70 92 76 150 L62 214 H188 L174 150 C180 92 166 44 125 26z" fill="${hue}"/>
      <ellipse cx="125" cy="86" rx="34" ry="40" fill="#07151d"/>${eye(112, 82, 6)}${eye(138, 82, 6)}
      <path d="M88 150 q37 22 74 0" stroke="#ffcf7a" stroke-width="7" fill="none"/>
      <circle cx="125" cy="168" r="11" fill="#ffcf7a"/>`,
    squid: `<path d="M125 18 C76 18 58 66 66 112 L184 112 C192 66 174 18 125 18z" fill="${hue}"/>
      ${eye(98, 86, 9)}${eye(152, 86, 9)}
      <path d="M74 112 q-16 52 8 92 M104 116 q-8 54 12 96 M146 116 q8 54-12 96 M176 112 q16 52-8 92"
        fill="none" stroke="${hue}" stroke-width="17" stroke-linecap="round"/>`,
    knight: `<path d="M72 214 V104 a53 62 0 0 1 106 0 V214z" fill="#7a4a3a"/>
      <path d="M125 34 a46 50 0 0 1 46 50 v22 H79 V84 a46 50 0 0 1 46-50" fill="${hue}"/>
      <rect x="92" y="82" width="66" height="11" rx="5" fill="#07151d"/>
      ${eye(108, 87, 4)}${eye(142, 87, 4)}
      <path d="M125 34 q-6-30 22-38 q-2 24-8 40" fill="#ff9b3d"/>
      <path d="M196 96 l18 96 M196 96 l-14-8 6 26" stroke="#f3e3bd" stroke-width="9" fill="none" stroke-linecap="round"/>
      <circle cx="125" cy="156" r="20" fill="#e4574e"/><circle cx="125" cy="156" r="11" fill="#f4c95d"/>`,
    queen: `<path d="M125 60 C84 78 70 132 78 214 H172 C180 132 166 78 125 60z" fill="#173a5e"/>
      <ellipse cx="125" cy="74" rx="36" ry="42" fill="#cfe3e8"/>${eye(111, 70, 6)}${eye(139, 70, 6)}
      <path d="M108 100 q17 10 34 0" stroke="#7a1d12" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M82 44 L70 6 L104 30 L125 0 L146 30 L180 6 L168 44z" fill="${hue}"/>
      <circle cx="125" cy="34" r="9" fill="#e4574e"/>
      <path d="M62 214 q-22-70 6-118 M188 214 q22-70-6-118" fill="none" stroke="#2b969e" stroke-width="15" stroke-linecap="round"/>
      <circle cx="125" cy="150" r="15" fill="#f4c95d"/><circle cx="125" cy="150" r="8" fill="#fff3cf"/>`,
  };
  return `<svg viewBox="0 0 250 220" aria-hidden="true">${DEFS}
    <ellipse cx="125" cy="208" rx="86" ry="12" fill="#000" opacity=".4"/>
    ${bodies[kind] || bodies.eel}</svg>`;
}

// The cartographer: lantern up, atlas chained to one wrist.
export function heroArt() {
  return `<svg viewBox="0 0 250 220" aria-hidden="true">${DEFS}
    <ellipse cx="118" cy="208" rx="78" ry="12" fill="#000" opacity=".4"/>
    <path d="M112 66 C78 84 66 140 72 214 H164 C170 140 152 82 112 66z" fill="#7a3b12"/>
    <path d="M112 66 C88 80 78 130 82 214 H118 C112 150 108 104 112 66z" fill="#a85a1e"/>
    <ellipse cx="112" cy="56" rx="30" ry="34" fill="#e8b98a"/>
    <path d="M76 44 a38 30 0 0 1 72 0 l8 8 H68z" fill="#14606e"/>
    <rect x="66" y="48" width="92" height="9" rx="4" fill="#0d3342"/>
    <circle cx="102" cy="56" r="4" fill="#07151d"/><circle cx="124" cy="56" r="4" fill="#07151d"/>
    <path d="M102 74 q11 7 22 0" stroke="#7a3b12" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M150 104 q44-8 52-40" fill="none" stroke="#a85a1e" stroke-width="17" stroke-linecap="round"/>
    <circle cx="204" cy="52" r="34" fill="url(#glow)"/>
    <rect x="188" y="36" width="32" height="44" rx="8" fill="#2c1c08"/>
    <rect x="194" y="43" width="20" height="30" rx="5" fill="#ffcf7a"/>
    <path d="M204 50 q8 10 0 19 q-8-9 0-19" fill="#ff9b3d"/>
    <rect x="40" y="128" width="46" height="58" rx="6" transform="rotate(-9 63 157)" fill="#5b3a8a"/>
    <rect x="47" y="136" width="32" height="42" transform="rotate(-9 63 157)" fill="#f3e3bd"/>
    <path d="M52 168 q14-22 28-8" stroke="#14606e" stroke-width="4" fill="none"/>
  </svg>`;
}
