// Gambar karakter, pistol, dan suara. Semua dibuat lewat kode.
const HATS = [
  '<path d="M28 34h44l-6-22H34z" fill="#222"/><rect x="18" y="32" width="64" height="6" rx="3" fill="#222"/>',
  '<path d="M27 36c2-30 44-30 46 0z" fill="#6b4a2b"/><path d="M62 34h24v5H62z" fill="#6b4a2b"/>',
  '<path d="M30 30q20-24 40 0l4 10q-24-10-48 0z" fill="#2b1b12"/>',
  '<circle cx="50" cy="20" r="11" fill="#3a2416"/><path d="M28 42c0-28 44-28 44 0q-22-16-44 0z" fill="#3a2416"/>',
  '<path d="M26 36q24-34 48 0z" fill="#7f8c8d"/><circle cx="50" cy="13" r="5" fill="#ecf0f1"/>',
  '<path d="M24 34q26-14 52 0l-4 5q-22-8-44 0z" fill="#111"/><rect x="34" y="18" width="32" height="14" rx="6" fill="#111"/>',
];

function avatar(color, i, dead, apron) {
  const sk = !apron && typeof state !== 'undefined' && state && state.skins ? state.skins[color] : null;
  if (sk != null) return `<svg viewBox="0 0 100 130" aria-hidden="true" class="skinAv"><image href="skins/s${sk}.webp" x="1" y="0" width="98" height="130" preserveAspectRatio="xMidYMax meet" style="${dead ? 'filter:grayscale(1) brightness(.55)' : ''}"/></svg>`;
  const eyes = dead
    ? '<path d="M36 46l8 8m0-8l-8 8M56 46l8 8m0-8l-8 8" stroke="#222" stroke-width="3"/>'
    : '<circle cx="40" cy="50" r="3.4" fill="#222"/><circle cx="60" cy="50" r="3.4" fill="#222"/>';
  const extra = apron
    ? '<path d="M34 88h32l4 42H30z" fill="#e8ddc8"/><path d="M38 62q12 9 24 0-4 10-12 6-8 4-12-6z" fill="#3a2416"/>'
    : '<path d="M42 82l8 12 8-12z" fill="#fff" opacity=".85"/>';
  return `<svg viewBox="0 0 100 130" aria-hidden="true">
    <path d="M10 130c0-36 14-52 40-52s40 16 40 52z" fill="${color}" stroke="#1a0f0a" stroke-width="2"/>
    <rect x="43" y="66" width="14" height="16" fill="#d9a074"/>
    <ellipse cx="50" cy="50" rx="23" ry="25" fill="#e8b48a" stroke="#1a0f0a" stroke-width="2"/>
    ${eyes}<path d="${dead ? 'M40 66q10-6 20 0' : 'M41 63q9 6 18 0'}" fill="none" stroke="#5a2d1c" stroke-width="2.5"/>
    ${apron ? '' : HATS[i % HATS.length]}${extra}</svg>`;
}

function revolver(chambers) {
  const holes = Array.from({ length: chambers }, (_, i) => {
    const a = (i / chambers) * Math.PI * 2;
    return `<circle cx="${(Math.cos(a) * 24).toFixed(1)}" cy="${(Math.sin(a) * 24).toFixed(1)}" r="${chambers > 6 ? 7 : 8.5}" fill="url(#hole)" stroke="#aab2bb" stroke-width="1.5"/>`;
  }).join('');
  return `<svg class="gun" viewBox="0 0 440 280" role="img" aria-label="Revolver">
  <defs>
    <linearGradient id="steel" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#e6ebf0"/><stop offset=".25" stop-color="#8b949e"/>
      <stop offset=".55" stop-color="#4a515a"/><stop offset=".75" stop-color="#737b85"/><stop offset="1" stop-color="#2b3036"/>
    </linearGradient>
    <linearGradient id="wood" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#a0602f"/><stop offset=".5" stop-color="#6e3a18"/><stop offset="1" stop-color="#3d1d0b"/>
    </linearGradient>
    <radialGradient id="hole"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#3a4047"/></radialGradient>
  </defs>
  <path d="M112 128C92 160 62 196 50 244q-4 18 14 22l52 8q18 2 22-16 8-52 40-92z" fill="url(#wood)" stroke="#1c0d05" stroke-width="3"/>
  <path d="M106 165q-24 40-35 82M123 172q-22 40-31 84M143 172q-20 38-27 88" stroke="#3a1c0a" stroke-width="2" fill="none" opacity=".6"/>
  <circle cx="108" cy="206" r="8" fill="url(#steel)"/>
  <path d="M176 164q-6 56 50 50t44-52" fill="none" stroke="url(#steel)" stroke-width="10"/>
  <path class="trigger" d="M214 160q-4 26 14 38-28-4-28-38z" fill="#555d66" stroke="#111"/>
  <path d="M100 82q10-20 40-22h170v28H290v62l-22 22H150l-42-20q-20-24-8-70z" fill="url(#steel)" stroke="#15181b" stroke-width="3"/>
  <rect x="284" y="62" width="142" height="36" rx="4" fill="url(#steel)" stroke="#15181b" stroke-width="3"/>
  <rect x="290" y="98" width="100" height="18" rx="8" fill="url(#steel)" stroke="#15181b" stroke-width="2"/>
  <path d="M290 68h130" stroke="#fff" stroke-width="2" opacity=".5"/>
  <path d="M406 62l6-13h10v13z" fill="#3a4047"/>
  <ellipse cx="426" cy="80" rx="4" ry="11" fill="#111"/>
  <path class="hammer" d="M122 76l-30-28q-4-6 4-10l16-4 8 12 22 20z" fill="url(#steel)" stroke="#15181b" stroke-width="3"/>
  <g transform="translate(220 112)"><g class="cylinder">
    <circle r="43" fill="url(#steel)" stroke="#111" stroke-width="3"/>${holes}<circle r="7" fill="#c7ced6"/>
  </g></g>
  <g class="flash"><path d="M430 80l40-34-14 30 42-8-34 20 40 24-48-10 12 34z" fill="#ffd54a"/><circle cx="436" cy="80" r="16" fill="#fff6c2"/></g>
  </svg>`;
}

let audio;
function tone(kind) {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    audio.resume();
    const t = audio.currentTime;
    const noise = (start, len, vol, freq, type = 'lowpass') => {
      const buf = audio.createBuffer(1, Math.ceil(audio.sampleRate * len), audio.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2);
      const src = audio.createBufferSource();
      const f = audio.createBiquadFilter();
      const g = audio.createGain();
      src.buffer = buf;
      f.type = type;
      f.frequency.value = freq;
      g.gain.value = vol;
      src.connect(f).connect(g).connect(audio.destination);
      src.start(t + start);
    };
    const beep = (start, freq, len, vol = 0.15) => {
      const o = audio.createOscillator();
      const g = audio.createGain();
      o.frequency.value = freq;
      g.gain.setValueAtTime(vol, t + start);
      g.gain.exponentialRampToValueAtTime(0.001, t + start + len);
      o.connect(g).connect(audio.destination);
      o.start(t + start);
      o.stop(t + start + len);
    };
    if (kind === 'knock') for (let i = 0; i < 3; i++) { noise(0.35 + i * 0.3, 0.12, 0.9, 260); beep(0.35 + i * 0.3, 90, 0.12, 0.5); }
    if (kind === 'thunder') noise(0, 2.2, 1.3, 220);
    if (kind === 'type') noise(0, 0.02, 0.08, 4000, 'highpass');
    if (kind === 'bang') { noise(0, 1.1, 1, 1400); beep(0, 70, 0.5, 0.6); }
    if (kind === 'click') { noise(0, 0.04, 0.6, 3000, 'highpass'); noise(0.09, 0.03, 0.4, 2500, 'highpass'); }
    if (kind === 'shuffle') for (let i = 0; i < 22; i++) noise(i * 0.075, 0.06, 0.25, 2500, 'bandpass');
    if (kind === 'throw') noise(0, 0.14, 0.35, 1800, 'bandpass');
    if (kind === 'accuse') { beep(0, 220, 0.25, 0.3); beep(0.18, 165, 0.45, 0.3); }
    if (kind === 's_eye') { beep(0, 700, 0.12, 0.2); beep(0.12, 1100, 0.12, 0.2); beep(0.28, 1500, 0.3, 0.15); }
    if (kind === 's_sleight') for (let i = 0; i < 8; i++) beep(i * 0.05, 1200 + i * 180, 0.12, 0.1);
    if (kind === 's_swap') { noise(0, 0.5, 0.4, 900, 'bandpass'); beep(0.1, 330, 0.2, 0.2); beep(0.3, 495, 0.3, 0.2); }
    if (kind === 's_curse') { beep(0, 60, 1.2, 0.5); beep(0.05, 90, 1, 0.3); noise(0, 1, 0.3, 500); }
    if (kind === 's_charm') { beep(0, 523, 0.5, 0.2); beep(0.15, 784, 0.6, 0.2); beep(0.3, 1046, 0.7, 0.15); }
    if (kind === 's_peek') { beep(0, 440, 0.6, 0.15); beep(0.1, 466, 0.6, 0.15); noise(0, 0.4, 0.15, 3000, 'highpass'); }
    if (kind === 'x_reverse') { noise(0, 0.6, 0.4, 1200, 'bandpass'); beep(0, 300, 0.15, 0.25); beep(0.15, 600, 0.15, 0.25); beep(0.3, 300, 0.15, 0.25); beep(0.45, 700, 0.3, 0.25); }
    if (kind === 'x_skip') { beep(0, 110, 0.4, 0.6); noise(0, 0.2, 0.5, 800); beep(0.28, 880, 0.12, 0.2); beep(0.4, 1175, 0.3, 0.2); }
    if (kind === 'card') noise(0, 0.12, 0.35, 2000, 'bandpass');
    if (kind === 'sonar') { beep(0, 1320, 1.4, 0.22); beep(0.35, 1320, 1.2, 0.1); }
    if (kind === 'repair') { noise(0, 0.08, 0.7, 2600, 'bandpass'); beep(0, 520, 0.1, 0.25); beep(0.1, 780, 0.25, 0.2); }
    if (kind === 'sabot') { noise(0, 0.6, 0.8, 700); beep(0, 150, 0.6, 0.45); beep(0.1, 95, 0.7, 0.4); }
    if (kind === 'alarm') for (let i = 0; i < 4; i++) { beep(i * 0.38, 880, 0.18, 0.2); beep(i * 0.38 + 0.19, 620, 0.18, 0.2); }
    if (kind === 'point') { beep(0, 300, 0.12, 0.25); beep(0.1, 420, 0.2, 0.2); }
    if (kind === 'subok') [392, 523, 659, 784].forEach((f, i) => beep(i * 0.12, f, 0.35, 0.18));
    if (kind === 'win') [523, 659, 784, 1047].forEach((f, i) => beep(i * 0.15, f, 0.4));
  } catch { /* browser tanpa audio */ }
}

// ---------- skill mode ilegal ----------
const SVG = (body) => `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const SKILL_META = {
  eye: {
    name: 'Mata Elang', color: '#f1c40f', target: true,
    desc: 'Intip satu lawan: berapa kartu "target ronde ini" yang ia pegang, dan berapa Joker-nya. Hasilnya hanya kamu yang tahu.',
    icon: SVG('<path d="M4 32C14 16 50 16 60 32 50 48 14 48 4 32z"/><circle cx="32" cy="32" r="10"/><circle class="pupil" cx="32" cy="32" r="4" fill="currentColor"/><path d="M32 6v6M14 12l4 5M50 12l-4 5"/>'),
  },
  sleight: {
    name: 'Tangan Dewa', color: '#b86bff', target: false,
    desc: 'Satu kartu acakmu yang tidak cocok disulap menjadi kartu yang diminta bartender. Cocok kalau tanganmu penuh kartu salah.',
    icon: SVG('<g transform="rotate(-12 31 30)"><rect x="18" y="12" width="26" height="36" rx="3"/><path d="M25 30l6-8 6 8-6 8z" fill="currentColor" stroke="none"/></g><path d="M52 8v12M46 14h12M12 46v10M7 51h10"/>'),
  },
  swap: {
    name: 'Rampas Takdir', color: '#3fb6ff', target: true,
    desc: 'Tukar satu kartu acak milikmu dengan satu kartu acak milik lawan pilihanmu. Kamu hanya melihat kartu yang kamu terima.',
    icon: SVG('<path d="M10 22h38M38 12l10 10-10 10M54 42H16M26 32L16 42l10 10"/>'),
  },
  curse: {
    name: 'Peluru Terkutuk', color: '#ff3b30', target: true,
    desc: 'Kutuk satu lawan: kalau ia main roulette di ronde ini, peluangnya kena tembak naik 30% dari sisa peluang amannya.',
    icon: SVG('<path d="M32 8c-12 0-20 8-20 19 0 7 4 11 8 13v8h24v-8c4-2 8-6 8-13C52 16 44 8 32 8z"/><circle cx="23" cy="28" r="4.5" fill="currentColor"/><circle cx="41" cy="28" r="4.5" fill="currentColor"/><path d="M32 33l-3 6h6zM26 48v6M32 48v6M38 48v6"/>'),
  },
  charm: {
    name: 'Jimat Nasib', color: '#4cd97b', target: false,
    desc: 'Kalau kamu harus main roulette di ronde ini, ada 50% peluang peluru yang mengenaimu meleset. Pasang sebelum kena tuduh.',
    icon: SVG('<path d="M32 6l22 8v16c0 14-10 24-22 28C20 54 10 44 10 30V14z"/><path d="M32 20v22M21 31h22"/>'),
  },
  hunter: {
    name: 'Jejak Pemburu', color: '#ff9f1a', target: false,
    desc: 'Pasang sebelum menuduh. Kalau tuduhanmu berhasil di ronde ini, ronde berikutnya kamu dijamin memegang minimal 2 kartu yang diminta bartender. Efeknya hanya 1 ronde.',
    icon: SVG('<circle cx="32" cy="32" r="20"/><circle cx="32" cy="32" r="7"/><path d="M32 4v14M32 46v14M4 32h14M46 32h14"/>'),
  },
  chaos: {
    name: 'Badai Kekacauan', color: '#ff7a2f', target: false,
    desc: 'Mengacak ulang urutan duduk, mengocok ulang semua kartu, dan bartender menentukan ulang kartu yang diminta. Kartu yang sudah dilempar hangus dan ronde dimulai dari awal.',
    icon: SVG('<path d="M10 14h44M16 26h34M22 38h22M28 50h10"/><path d="M50 50l-8-4 4 8z" fill="currentColor"/>'),
  },
  blind: {
    name: 'Telunjuk Takdir', color: '#ff5fa2', target: true,
    desc: 'Tuduh pemain mana pun, tidak harus yang tepat sebelummu, tanpa melihat kartunya. Peluang berhasil 50%: kalau kena, dia yang main roulette, kalau meleset, kamu yang main roulette.',
    icon: SVG('<path d="M24 56V30a5 5 0 0110 0V14a5 5 0 0110 0v22a5 5 0 0110 0v4a5 5 0 0110 0v14l-6 8H30z" transform="translate(-6 -4) scale(.95)"/>'),
  },
  peek: {
    name: 'Mata Ketiga', color: '#19d3c5', target: false,
    desc: 'Intip satu kartu acak dari lemparan terakhir lawan sebelum kamu memutuskan menuduh atau tidak. Hanya kamu yang melihat.',
    icon: SVG('<path d="M32 6L58 54H6z"/><path d="M16 40C22 33 42 33 48 40 42 47 22 47 16 40z"/><circle cx="32" cy="40" r="4" fill="currentColor"/>'),
  },
};

// ---------- kartu ekstra (mode ilegal) ----------
const EXTRA_META = {
  reverse: { name: 'Kartu Balik', img: 'rev', desc: 'Dipakai saat kamu harus roulette: pistolnya dilempar balik ke lawan dalam tuduhan itu.' },
  skip: { name: 'Kartu Lewati', img: 'skip', desc: 'Dipakai saat kamu harus roulette: kamu lolos, tidak ada yang menembak ronde ini.' },
};
const EXTRA_COLORS = { red: '#e8261b', yellow: '#ffd91a', green: '#2fa530', blue: '#1c6fe8' };
