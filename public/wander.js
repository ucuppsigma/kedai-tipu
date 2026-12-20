'use strict';
// WANDERLAND - klien: lobi, papan SVG (geser/zoom), HUD, bar aksi dan efek. Semua keputusan dikirim ke server.
let WB = null;
fetch('/wander/board.json').then((r) => r.json()).then((d) => {
  WB = d;
  WB.by = Object.fromEntries(d.tiles.map((t) => [t.id, t]));
  WB.reg = Object.fromEntries(d.regions.map((r) => [r.id, r]));
  if (typeof state !== 'undefined' && state && state.game === 'wander') renderWander();
});
const WL = { built: false, cam: { x: 0, y: 0, k: 0.5 }, follow: true, panel: null, shown: {}, animN: {}, sentSeq: -1, prev: null, lastTurn: null, item: null, tip: null, tradeForm: { to: null, give: [], take: [], coins: 0 } };
const wsend = (d) => socket.emit('w', d);
const wact = (d) => {
  if (WL.sentSeq === state.w.seq) return;
  WL.sentSeq = state.w.seq;
  wsend({ ...d, seq: state.w.seq });
};
const wpl = (id) => state.players.find((p) => p.id === id);
const wpub = (id) => state.w.pub.find((p) => p.id === id);
const wme = () => state.w.turn.pid === state.you;
const fmt = (n) => Number(n).toLocaleString('en-US');
const NS = 'http://www.w3.org/2000/svg';
const wsleep = (ms) => new Promise((r) => setTimeout(r, ms));
socket.on('werr', (m) => { WL.sentSeq = -1; showToast(m); });

// ---------- masuk dari menu ----------
document.querySelectorAll('input[name=mode]').forEach((el) => el.addEventListener('change', wlPublicList));
function wlPublicList() {
  const box = $('#wpublic');
  const on = document.querySelector('input[name=mode]:checked').value === 'wander';
  box.hidden = !on;
  if (!on) return;
  socket.emit('rooms', null, (list) => {
    box.innerHTML = list.length
      ? `<p>Public Wanderland rooms</p>${list.map((r) => `<button data-code="${r.code}">${esc(r.host || '?')} · ${r.n}/${r.max} · ${r.rounds} rounds · ${r.code}</button>`).join('')}`
      : '<p>No public Wanderland rooms right now. Create one!</p>';
  });
}
$('#wpublic').onclick = (e) => {
  const c = e.target.dataset?.code;
  if (c) { $('#code').value = c; $('#join').click(); }
};

// ---------- render utama ----------
function renderWander() {
  if (!WB) return;
  const s = state;
  $('#wlLobby').hidden = s.phase !== 'lobby';
  $('#wlGame').hidden = s.phase !== 'play';
  $('#wlResults').hidden = s.phase !== 'over';
  if (s.phase === 'lobby') { WL.built = false; wlLobby(); }
  else if (s.phase === 'play') { if (!WL.built) wlBuild(); wlUpdate(); }
  else { WL.built = false; wlResults(); }
}

// ---------- lobi ----------
const WCHAR_SVG = (c, big) => avatar(c.color, c.id);
function wlLobby() {
  if (document.activeElement && document.activeElement.tagName === 'SELECT' && $('#wlLobby').contains(document.activeElement)) return;
  const s = state; const host = s.you === s.hostId; const st = s.settings;
  const mine = wpl(s.you);
  const ready = s.players.filter((p) => p.ready || p.id === s.hostId).length;
  const sel = (key, opts, val) => `<select data-ws="${key}" ${host ? '' : 'disabled'}>${opts.map(([v, l]) => `<option value="${v}" ${String(v) === String(val) ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  $('#wlLobby').innerHTML = `
    <div class="wlTitle">WANDERLAND<small>Roll, roam and collect Stars across six realms</small></div>
    <div class="wlLobGrid">
      <div class="wlcard"><h3>Choose your character</h3>
        <div class="wlChars">${s.chars.map((c) => {
    const owner = s.players.find((p) => p.char === c.id);
    return `<div class="wlChar ${owner && owner.id === s.you ? 'mine' : owner ? 'taken' : ''}" data-char="${c.id}">${owner ? `<i>${esc(owner.name)}</i>` : ''}${WCHAR_SVG(c)}<b>${c.name}</b></div>`;
  }).join('')}</div>
        <p class="wlNote" style="margin-top:10px">Every character plays exactly the same: no stat advantages. Everyone starts with 1,500 Coins, 0 Stars and a Basic Dice.</p>
      </div>
      <div class="wlcard"><h3>Room</h3>
        <button class="wlCode" id="wlCode" title="Copy code">${s.code}</button>
        <ul class="wlPl">${s.players.map((p) => `<li>${avatar(p.color, p.char)}<span>${esc(p.name)}${p.id === s.hostId ? ' 👑' : ''}${p.id === s.you ? ' (you)' : ''}${p.connected ? '' : ' · offline'}</span><span class="rd ${p.ready || p.id === s.hostId ? 'on' : ''}">${p.id === s.hostId ? 'Host' : p.ready ? 'Ready' : 'Not ready'}</span></li>`).join('')}</ul>
        <div class="wlSet">
          <label>Player limit ${sel('maxPlayers', [4, 5, 6, 7, 8].map((n) => [n, n]), st.maxPlayers)}</label>
          <label>Duration ${sel('rounds', [[15, '15 rounds'], [20, '20 rounds'], [25, '25 rounds']], st.rounds)}</label>
          <label>Mini-games ${sel('minigames', [[1, 'Enabled'], [0, 'Disabled']], st.minigames ? 1 : 0)}</label>
          <label>World events ${sel('events', [['normal', 'Normal'], ['frequent', 'Frequent']], st.events)}</label>
          <label>Turn timer ${sel('timer', [[30, '30 seconds'], [45, '45 seconds'], [60, '60 seconds']], st.timer)}</label>
          <label>Visibility ${sel('public', [[0, 'Private (code only)'], [1, 'Public (listed)']], st.public ? 1 : 0)}</label>
        </div>
      </div>
    </div>
    <div class="wlLobBtns">
      ${host ? '' : `<button class="wb ${mine && mine.ready ? '' : 'green'}" id="wlReady">${mine && mine.ready ? 'Unready' : "I'm ready"}</button>`}
      ${host ? `<button class="wb gold" id="wlStart" ${s.canStart ? '' : 'disabled'}>${s.canStart ? 'Start game' : s.players.length < 4 ? `Need ${4 - s.players.length} more player(s)` : 'Waiting for everyone to be ready'}</button>` : ''}
      <button class="wb" id="wlLeave">Leave room</button>
    </div>
    <p class="wlNote">${ready}/${s.players.length} ready · minimum 4 players · all players must be Ready to start.</p>`;
}
$('#wlLobby').addEventListener('click', (e) => {
  const c = e.target.closest('.wlChar');
  if (c && !c.classList.contains('taken')) return wsend({ a: 'char', char: +c.dataset.char });
  const id = e.target.closest('button')?.id;
  if (id === 'wlReady') wsend({ a: 'ready' });
  if (id === 'wlStart') socket.emit('start');
  if (id === 'wlLeave') $('#wlLeaveHidden').click();
  if (id === 'wlCode') navigator.clipboard?.writeText(state.code);
});
$('#wlLobby').addEventListener('change', (e) => {
  if (!e.target.dataset.ws) return;
  const d = {};
  document.querySelectorAll('#wlLobby [data-ws]').forEach((el) => { d[el.dataset.ws] = el.value; });
  d.minigames = d.minigames === '1'; d.public = d.public === '1';
  e.target.blur();
  socket.emit('settings', d);
});

// ---------- papan ----------
const TILE_COL = { start: '#ffd54a', property: '#f3e9cf', business: '#bfe6ee', lucky: '#9be29b', chaos: '#c9a0ee', minigame: '#ffb86b', star: '#fff08a', shortcut: '#8fc7ff', slide: '#ffa6c9', transport: '#c3cdd8', event: '#ff9d8a', rest: '#b6e6c0' };
const ROUTE_COL = { main: '#f3e2b3', inner: '#7ee0a6', outer: '#ff9a8a' };
const GROUND = { greenfield: ['#8fd45a', '#c9ee9a'], coast: ['#f2d88a', '#fff0bd'], candy: ['#ff9cc9', '#ffd0e6'], capital: ['#b794ee', '#dcc8ff'], frost: ['#cfeaf7', '#f3fbff'], frontier: ['#e0a05c', '#f1c88e'] };
const DIA = '0,-21 40,0 0,21 -40,0';
const ICON = {
  start: '<path d="M-8 9V-14" stroke="#fff" stroke-width="3"/><path d="M-8-14h18l-5 6 5 6h-18z" fill="#e53935" stroke="#7f0000" stroke-width="1"/>',
  lucky: '<g fill="#2e9d3a" stroke="#14501c" stroke-width="1"><circle cx="-5" cy="-6" r="5.5"/><circle cx="5" cy="-6" r="5.5"/><circle cx="-5" cy="4" r="5.5"/><circle cx="5" cy="4" r="5.5"/></g><path d="M0 4q2 8 6 10" stroke="#14501c" stroke-width="2" fill="none"/>',
  chaos: '<path d="M3-15L-8 3h7l-3 12 12-18h-7z" fill="#ffd54a" stroke="#4a148c" stroke-width="1.6"/>',
  minigame: '<rect x="-11" y="-11" width="22" height="22" rx="5" fill="#fff" stroke="#e65100" stroke-width="2"/><g fill="#e65100"><circle cx="-5" cy="-5" r="2"/><circle cx="5" cy="-5" r="2"/><circle cx="0" cy="0" r="2"/><circle cx="-5" cy="5" r="2"/><circle cx="5" cy="5" r="2"/></g>',
  star: '<path d="M0-17l4.6 9.6 10.4 1.5-7.6 7.3 1.9 10.4L0 6.6l-9.3 4.9 1.9-10.4L-15-6l10.4-1.5z" fill="#ffc400" stroke="#8a5a00" stroke-width="1.6"/>',
  shortcut: '<path d="M-12 8h12q8 0 8-9v-6M3-9l5-6 5 6" fill="none" stroke="#0d47a1" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>',
  slide: '<path d="M-10-11l18 20M-1 9H9V-1" fill="none" stroke="#ad1457" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>',
  transport: '<circle r="12" fill="#fff" stroke="#37474f" stroke-width="2.4"/><path d="M0-9l3 9-3 9-3-9z" fill="#e53935"/><circle r="2" fill="#37474f"/>',
  event: '<circle r="12" fill="#fff" stroke="#bf360c" stroke-width="2.4"/><path d="M0-7v8" stroke="#bf360c" stroke-width="3.4" stroke-linecap="round"/><circle cy="7" r="2" fill="#bf360c"/>',
  rest: '<path d="M-13 9L0-13 13 9z" fill="#fff" stroke="#2e7d32" stroke-width="2.4"/><path d="M0-13v22M-5 9l5-10 5 10z" fill="#2e7d32"/>',
};
function bldg(t, color, level) {
  const own = color || '#cfcfcf';
  const prop = t.type === 'property';
  const big = prop && WB.props[t.prop].price >= 900;
  const wall = '#fff4dc'; const wallR = '#e3cfa6'; const roof = prop ? (WB.reg[t.region].color) : '#2a8fb4';
  const h = big ? 38 : 22;
  let s = `<g transform="translate(0,-4)"><polygon points="-15,0 0,7 0,${-h + 7} -15,${-h}" fill="${wall}" stroke="#6b5230" stroke-width="1"/><polygon points="0,7 15,0 15,${-h} 0,${-h + 7}" fill="${wallR}" stroke="#6b5230" stroke-width="1"/>`;
  if (big) s += `<polygon points="-17,${-h} 0,${-h + 8} 17,${-h} 0,${-h - 8}" fill="${roof}" stroke="#3a2a10" stroke-width="1"/><polygon points="-8,${-h - 2} 0,${-h - 34} 8,${-h - 2} 0,${-h + 3}" fill="${roof}" stroke="#3a2a10" stroke-width="1"/><circle cx="0" cy="${-h - 36}" r="3" fill="#ffd54a"/>`;
  else if (prop) s += `<polygon points="-18,${-h} 0,${-h + 8} 18,${-h} 0,${-h - 14}" fill="${roof}" stroke="#3a2a10" stroke-width="1"/>`;
  else s += `<polygon points="-17,${-h} 0,${-h + 8} 17,${-h} 0,${-h - 8}" fill="#e8f7ff" stroke="#3a2a10" stroke-width="1"/><path d="M-15 ${-h + 1}l0 6 5 2.4 0-6zM-5 ${-h + 5.5}l0 6 5 2.4 0-6zM5 ${-h + 8}l0 6 5-2.4 0-6z" fill="${roof}"/><circle cx="0" cy="${-h - 8}" r="3" fill="#ffd54a"/>`;
  s += '</g>';
  if (color) s += `<g transform="translate(18,-6)"><path d="M0 0V-26" stroke="#3a2a10" stroke-width="2"/><path d="M0-26h13l-4 5 4 5H0z" fill="${color}" stroke="#1a0f0a" stroke-width="1"/></g>`;
  if (level) s += Array.from({ length: level }, (_, i) => `<path d="M${(i - (level - 1) / 2) * 11} ${-(big ? 66 : 42)}l2.4 4.8 5.2.8-3.8 3.7.9 5.2-4.7-2.5-4.7 2.5.9-5.2-3.8-3.7 5.2-.8z" fill="#ffc400" stroke="#7a4a00" stroke-width=".8"/>`).join('');
  return s;
}
function rng(seed) { let a = seed; return () => { a = (a * 1664525 + 1013904223) % 4294967296; return a / 4294967296; }; }
function deco(reg, x, y, r) {
  const sc = 0.8 + r() * 0.7;
  const g = (inner) => `<g transform="translate(${x.toFixed(0)},${y.toFixed(0)}) scale(${sc.toFixed(2)})" opacity=".95">${inner}</g>`;
  switch (reg) {
    case 'greenfield': return r() < 0.7 ? g('<rect x="-3" y="-8" width="6" height="14" fill="#7a4e24"/><circle cy="-20" r="16" fill="#2f9e44"/><circle cx="-8" cy="-14" r="10" fill="#40b856"/>') : g('<polygon points="-16,6 0,12 16,6 16,-12 -16,-12" fill="#f4e4c1"/><path d="M0-12L-12-34M0-12l12-22M0-12l22 8M0-12l-22-8" stroke="#8a5a30" stroke-width="3"/>');
    case 'coast': return r() < 0.6 ? g('<path d="M0 8Q-3-12 2-28" stroke="#8a6a3a" stroke-width="5" fill="none"/><path d="M2-28q-16-8-24 4M2-28q16-8 24 4M2-28q-10-14-22-8M2-28q10-14 22-8" stroke="#2e9d3a" stroke-width="5" fill="none" stroke-linecap="round"/>') : g('<path d="M-20 0q10-10 20 0t20 0" stroke="#fff" stroke-width="4" fill="none" opacity=".8"/>');
    case 'candy': return r() < 0.5 ? g('<rect x="-2" y="-4" width="4" height="22" fill="#fff"/><circle cy="-14" r="14" fill="#ff5a9e"/><path d="M-10-14a10 10 0 0 1 20 0" stroke="#fff" stroke-width="4" fill="none"/>') : g('<path d="M-12 8h24l-3-14h-18z" fill="#f5c88a"/><path d="M-13-6q13-18 26 0z" fill="#ff8fc0"/><circle cy="-20" r="4" fill="#e53935"/>');
    case 'capital': return g('<rect x="-9" y="-30" width="18" height="38" fill="#e7dcff" stroke="#6a4fb3" stroke-width="2"/><polygon points="-12,-30 0,-48 12,-30" fill="#7b57d6"/><rect x="-3" y="-14" width="6" height="12" fill="#6a4fb3"/>');
    case 'frost': return r() < 0.65 ? g('<polygon points="0,-40 14,-8 -14,-8" fill="#2d6a4f"/><polygon points="0,-24 18,6 -18,6" fill="#40916c"/><polygon points="0,-40 6,-28 -6,-28" fill="#fff"/><rect x="-2" y="6" width="4" height="8" fill="#6b4226"/>') : g('<polygon points="-18,8 0,-34 18,8" fill="#dff2ff" stroke="#8ab6d6" stroke-width="2"/><polygon points="-6,-12 0,-34 8,-8" fill="#fff"/>');
    default: return r() < 0.55 ? g('<rect x="-5" y="-26" width="10" height="34" rx="5" fill="#4a9e3f"/><rect x="-16" y="-16" width="6" height="14" rx="3" fill="#4a9e3f"/><rect x="10" y="-20" width="6" height="14" rx="3" fill="#4a9e3f"/><rect x="-16" y="-6" width="14" height="5" fill="#4a9e3f"/><rect x="2" y="-10" width="14" height="5" fill="#4a9e3f"/>') : g('<polygon points="-18,8 -10,-14 8,-16 20,8" fill="#a8744a" stroke="#6b4426" stroke-width="2"/>');
  }
}
function wlBuild() {
  WL.built = true;
  const svg = $('#wlBoard');
  const tiles = WB.tiles;
  const regCenter = {};
  for (const reg of WB.regions) {
    const ts = tiles.filter((t) => t.region === reg.id);
    regCenter[reg.id] = { x: ts.reduce((a, t) => a + t.x, 0) / ts.length, y: ts.reduce((a, t) => a + t.y, 0) / ts.length };
  }
  WL.regCenter = regCenter;
  let ground = ''; let rim = ''; let roads = ''; let links = ''; let decos = ''; let tl = '';
  for (const t of tiles) {
    const gc = GROUND[t.region];
    rim += `<circle cx="${t.x}" cy="${t.y}" r="132" fill="${gc[1]}"/>`;
    ground += `<circle cx="${t.x}" cy="${t.y}" r="112" fill="${gc[0]}"/>`;
    for (const n of t.next) {
      const o = WB.by[n];
      for (const f of [0.33, 0.66]) {
        const mx = t.x + (o.x - t.x) * f; const my = t.y + (o.y - t.y) * f;
        rim += `<circle cx="${mx.toFixed(0)}" cy="${my.toFixed(0)}" r="118" fill="${GROUND[o.region][1]}"/>`;
        ground += `<circle cx="${mx.toFixed(0)}" cy="${my.toFixed(0)}" r="98" fill="${GROUND[o.region][0]}"/>`;
      }
      roads += `<path d="M${t.x} ${t.y}L${o.x} ${o.y}" stroke="#5a3d1e" stroke-width="22" stroke-linecap="round" opacity=".55"/>`;
    }
  }
  for (const t of tiles) for (const n of t.next) {
    const o = WB.by[n];
    roads += `<path d="M${t.x} ${t.y}L${o.x} ${o.y}" stroke="${ROUTE_COL[o.branch]}" stroke-width="15" stroke-linecap="round"/><path d="M${t.x} ${t.y}L${o.x} ${o.y}" stroke="#0004" stroke-width="2" stroke-dasharray="3 12" stroke-linecap="round"/>`;
  }
  for (const t of tiles) {
    const to = t.shortcutTo || t.slideTo;
    if (!to) continue;
    const o = WB.by[to]; const col = t.shortcutTo ? '#3d9bff' : '#ff5fa2';
    const mx = (t.x + o.x) / 2; const my = (t.y + o.y) / 2 - 150;
    links += `<path d="M${t.x} ${t.y}Q${mx} ${my} ${o.x} ${o.y}" stroke="${col}" stroke-width="6" stroke-dasharray="14 12" fill="none" opacity=".9"/><circle cx="${o.x}" cy="${o.y}" r="9" fill="${col}" opacity=".9"/>`;
  }
  const rnd = rng(7);
  for (const reg of WB.regions) {
    const ts = tiles.filter((t) => t.region === reg.id);
    for (let i = 0; i < 26; i++) {
      const b = ts[Math.floor(rnd() * ts.length)];
      const a = rnd() * Math.PI * 2; const d = 75 + rnd() * 80;
      const x = b.x + Math.cos(a) * d; const y = b.y + Math.sin(a) * d * 0.8;
      if (tiles.some((q) => Math.hypot(q.x - x, (q.y - y) * 1.4) < 62)) continue;
      decos += deco(reg.id, x, y, rnd);
    }
  }
  const sorted = [...tiles].sort((a, b) => a.y - b.y);
  for (const t of sorted) {
    const col = t.type === 'property' ? WB.reg[t.region].color : TILE_COL[t.type];
    tl += `<g class="tile" data-id="${t.id}" transform="translate(${t.x},${t.y})">
      <polygon points="-40,0 0,21 40,0 40,9 0,30 -40,9" fill="#0005"/><polygon points="${DIA}" fill="${col}" class="top" stroke="#4a3418" stroke-width="2"/>
      <polygon points="${DIA}" fill="none" class="oring" stroke="none" stroke-width="7"/>
      ${t.type === 'property' || t.type === 'business' ? '<g class="bd"></g>' : `<g transform="translate(0,-3) scale(.86)">${ICON[t.type]}</g>`}
      ${t.closable ? '<g class="snow" display="none"><polygon points="-40,0 0,-21 40,0 0,21" fill="#fff" opacity=".85"/><path d="M-12-6l24 12M-12 6l24-12" stroke="#c0392b" stroke-width="4"/></g>' : ''}
      <ellipse class="ring" rx="52" ry="29" fill="none" stroke="#fff" stroke-width="5"/></g>`;
  }
  let regLabels = '';
  for (const reg of WB.regions) {
    const c = regCenter[reg.id];
    regLabels += `<g id="rl-${reg.id}" opacity=".8" transform="translate(${c.x.toFixed(0)},${c.y.toFixed(0)})" pointer-events="none"><text text-anchor="middle" font-size="34" font-weight="bold" fill="#fff" stroke="#3a2a10" stroke-width="7" paint-order="stroke" font-family="Georgia,serif" letter-spacing="2">${reg.name}</text><g class="crown"></g></g>`;
  }
  svg.innerHTML = `<defs><pattern id="wv" width="90" height="40" patternUnits="userSpaceOnUse"><path d="M0 20q22-14 45 0t45 0" stroke="#ffffff22" stroke-width="3" fill="none"/></pattern></defs>
    <g id="wlCam"><rect x="-2000" y="-1500" width="7000" height="5000" fill="url(#wv)"/>
    <g>${rim}</g><g>${ground}</g><g>${roads}</g><g>${links}</g><g>${decos}</g><g id="wlTiles">${tl}</g><g>${regLabels}</g><g id="wlPawns"></g><g id="wlSpark"></g></g>`;
  WL.shown = {};
  wlFit(true);
  wlPawnsBuild();
}
function wlFit(now) {
  const r = $('#wlBoard').getBoundingClientRect();
  const k = Math.min(r.width / 3100, r.height / 2100) * 0.98;
  WL.cam = { k, x: (r.width - 3000 * k) / 2 + 0, y: (r.height - 2000 * k) / 2 };
  wlCamApply();
}
function wlCamApply() { const c = WL.cam; $('#wlCam')?.setAttribute('transform', `translate(${c.x.toFixed(1)} ${c.y.toFixed(1)}) scale(${c.k.toFixed(4)})`); }
let camAnim = 0;
function camTo(wx, wy, k, ms = 600) {
  const r = $('#wlBoard').getBoundingClientRect();
  k = k || Math.max(WL.cam.k, 0.7);
  const to = { k, x: r.width / 2 - wx * k, y: r.height * 0.45 - wy * k };
  const from = { ...WL.cam }; const t0 = performance.now(); const id = ++camAnim;
  const stepf = (t) => {
    if (id !== camAnim) return;
    const f = Math.min(1, (t - t0) / ms); const e = 1 - (1 - f) ** 3;
    WL.cam = { k: from.k + (to.k - from.k) * e, x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e };
    wlCamApply();
    if (f < 1) requestAnimationFrame(stepf);
  };
  requestAnimationFrame(stepf);
}
function wlZoom(f, cx, cy) {
  const r = $('#wlBoard').getBoundingClientRect();
  cx = cx ?? r.width / 2; cy = cy ?? r.height / 2;
  const c = WL.cam; const nk = Math.max(0.22, Math.min(2.2, c.k * f));
  const wx = (cx - c.x) / c.k; const wy = (cy - c.y) / c.k;
  WL.cam = { k: nk, x: cx - wx * nk, y: cy - wy * nk };
  wlCamApply();
}
(function boardInput() {
  const svg = $('#wlBoard'); const ptrs = new Map(); let moved = 0; let pinch = 0;
  svg.addEventListener('pointerdown', (e) => { svg.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = 0; camAnim++; WL.follow = false; wlFollowBtn(); svg.classList.add('drag'); });
  svg.addEventListener('pointermove', (e) => {
    const p = ptrs.get(e.pointerId); if (!p) return;
    if (ptrs.size === 1) { WL.cam.x += e.clientX - p.x; WL.cam.y += e.clientY - p.y; moved += Math.abs(e.clientX - p.x) + Math.abs(e.clientY - p.y); wlCamApply(); }
    p.x = e.clientX; p.y = e.clientY;
    if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch) { const r = svg.getBoundingClientRect(); wlZoom(d / pinch, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top); }
      pinch = d; moved = 99;
    }
  });
  const up = (e) => {
    ptrs.delete(e.pointerId); pinch = 0; svg.classList.remove('drag');
    if (moved < 6 && ptrs.size === 0) wlTileClick(e);
  };
  svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', (e) => { ptrs.delete(e.pointerId); pinch = 0; });
  svg.addEventListener('wheel', (e) => { e.preventDefault(); const r = svg.getBoundingClientRect(); wlZoom(e.deltaY < 0 ? 1.12 : 0.89, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  window.addEventListener('resize', () => { if (WL.built) wlCamApply(); });
})();
function wlFollowBtn() { const b = $('#wlFollow'); if (b) b.classList.toggle('gold', WL.follow); }
function wlTileClick(e) {
  const g = document.elementFromPoint(e.clientX, e.clientY)?.closest('.tile');
  const tip = $('#wlTip');
  if (!g) { tip.hidden = true; return; }
  const id = g.dataset.id; const w = state.w;
  const opt = w.turn.stage === 'branch' && wme() && w.turn.opts.find((o) => o.id === id);
  if (opt) { wact({ a: 'branch', choice: id }); tip.hidden = true; return; }
  const t = WB.by[id];
  let info = `<b>${t.name}</b><br>${WB.reg[t.region].name}<br><i>${({ start: 'Start: +150 Coins every real lap', property: 'Property', business: 'Business', lucky: 'Lucky tile', chaos: 'Chaos tile', minigame: 'Mini-game tile', star: 'Star Shrine', shortcut: 'Shortcut', slide: 'Slide (sends you back)', transport: 'Transport station', event: 'Event tile', rest: 'Rest Area' })[t.type]}</i>`;
  const o = w.props[id] || w.biz[id];
  if (o) info += `<br>Owner: ${esc(wpl(o.o)?.name || '?')} · Lv ${o.l}`;
  if (t.type === 'property') info += `<br>Price ${fmt(WB.props[t.prop].price)} · Fee ${fmt(wlFee(id))}`;
  if (t.type === 'business') { const b = WB.bizKinds[t.biz]; info += `<br>Invest ${fmt(b.inv)} · Net ${b.inc - b.cost}/round`; }
  tip.innerHTML = info; tip.hidden = false;
  const r = $('#wlGame').getBoundingClientRect();
  tip.style.left = `${Math.min(r.width - 240, Math.max(8, e.clientX - r.left + 12))}px`;
  tip.style.top = `${Math.min(r.height - 140, Math.max(50, e.clientY - r.top - 10))}px`;
  clearTimeout(WL.tipT); WL.tipT = setTimeout(() => { tip.hidden = true; }, 3500);
}
function wlFee(id) {
  const o = state.w.props[id]; if (!o) return 0;
  const def = WB.props[WB.by[id].prop];
  let f = def.fee * (1 + WB.cfg.UPGRADE_FEE[o.l]);
  if (wlGroupOwner(def.region) === o.o) f *= 1 + WB.cfg.GROUP_FEE_BONUS;
  return Math.round(f);
}
function wlGroupOwner(region) {
  const ids = WB.tiles.filter((t) => t.type === 'property' && t.region === region);
  const o = ids.map((t) => state.w.props[t.id]?.o);
  return o.every((x) => x && x === o[0]) ? o[0] : null;
}

// ---------- pion ----------
const wlPos = (tid, pid) => {
  const t = WB.by[tid];
  const here = state.w.pub.filter((p) => p.pos === tid || WL.shown[p.id] === tid).map((p) => p.id);
  const i = Math.max(0, here.indexOf(pid)); const n = Math.max(1, here.length);
  return { x: t.x + (i - (n - 1) / 2) * 15, y: t.y - 4 + (i % 2) * 6 };
};
function wlPawnsBuild() {
  const g = $('#wlPawns');
  g.innerHTML = state.players.map((p) => {
    const inner = avatar(p.color, p.char).replace(/^<svg[^>]*>/, '<svg x="-18" y="-58" width="36" height="47" viewBox="0 0 100 130" overflow="visible">');
    return `<g class="pawn" id="pw-${p.id}"><ellipse cy="2" rx="14" ry="5" fill="#0006"/>${inner}<text class="nm" y="16" text-anchor="middle" font-size="13" font-weight="bold" fill="#fff" stroke="#000" stroke-width="3" paint-order="stroke">${esc(p.name)}</text><g class="turnmark" display="none"><g transform="translate(0,-68)"><path class="arrow" d="M-8-8h16l-8 12z" fill="#ffd54a" stroke="#000" stroke-width="1.5"/></g></g></g>`;
  }).join('');
}
function wlSetPawn(pid, tid, jump) {
  const el = $(`#pw-${pid}`); if (!el) return;
  const p = wlPos(tid, pid);
  el.classList.toggle('jump', !!jump);
  el.style.transform = `translate(${p.x}px,${p.y}px)`;
  WL.shown[pid] = tid;
}
function wlRenderPawns() {
  for (const p of state.w.pub) {
    if (WL.animN[p.id] > 0) continue;
    wlSetPawn(p.id, p.pos, false);
    if (p.gone) $(`#pw-${p.id}`)?.setAttribute('display', 'none');
  }
  const cur = state.w.turn.pid;
  document.querySelectorAll('.pawn').forEach((el) => { el.querySelector('.turnmark').setAttribute('display', el.id === `pw-${cur}` ? 'inline' : 'none'); el.querySelector('.nm').setAttribute('display', el.id === `pw-${cur}` ? 'inline' : 'none'); });
}
async function wlAnimate(pid, tids, jump) {
  WL.animN[pid] = (WL.animN[pid] || 0) + 1;
  const prev = WL.chain[pid] || Promise.resolve();
  WL.chain[pid] = prev.then(async () => {
    for (const t of tids) {
      wlSetPawn(pid, t, jump);
      if (WL.follow) { const tt = WB.by[t]; camTo(tt.x, tt.y, WL.cam.k, 260); }
      if (!jump) tone('click');
      await wsleep(jump ? 700 : 300);
    }
    WL.animN[pid]--;
    if (WL.animN[pid] === 0 && state && state.w) wlRenderPawns();
  });
}
WL.chain = {};

// ---------- pembaruan tiap state ----------
function wlUpdate() {
  const w = state.w;
  wlRenderTop(); wlRenderPlayers(); wlRenderBar(); wlRenderLog(); wlRenderBoardState(); wlRenderPawns();
  wlCoinFloats();
  if (typeof wlRenderDrawer === 'function') wlRenderDrawer();
  if (typeof wlRenderModal === 'function') wlRenderModal();
  if (typeof wlRenderMini === 'function') wlRenderMini();
  if (w.turn.pid !== WL.lastTurn) {
    WL.lastTurn = w.turn.pid;
    WL.sentSeq = -1;
    const pp = wpub(w.turn.pid);
    if (pp && w.turn.stage === 'roll') { if (WL.follow) camTo(WB.by[pp.pos].x, WB.by[pp.pos].y, Math.max(WL.cam.k, 0.75), 800); if (w.turn.pid === state.you) { tone('point'); } }
  }
}
function wlRenderTop() {
  const w = state.w;
  const ev = w.world ? `<span class="wlChip ev" title="${esc(w.world.desc)}">⚡ ${w.world.name} · until round ${w.world.until}</span>` : '';
  $('#wlTop').innerHTML = `<span class="wlChip"><b>Round ${w.round}/${w.maxRound}</b></span><span class="wlChip ${wme() ? 'me' : ''}" id="wlTurnChip">${wme() ? 'Your turn' : `${esc(wpl(w.turn.pid)?.name || '')}'s turn`} <b id="wlTimer"></b></span>${ev}
    <span class="wlChip" title="Your Coins">🪙 ${fmt(wpub(state.you).coins)}</span><span class="wlChip" title="Your Stars">★ ${wpub(state.you).stars}</span><span class="wlChip" title="Star Tokens (3 = 1 Star at a Shrine)">◈ ${wpub(state.you).tokens}</span>
    <div id="wlMenu"><button class="wb" data-p="inv">Inventory</button><button class="wb" data-p="prop">Properties</button><button class="wb" data-p="biz">Businesses</button><button class="wb" data-p="mission">Missions</button><button class="wb" data-p="event">Events</button><button class="wb" data-p="settings">Settings</button></div>`;
}
function wlRenderPlayers() {
  const w = state.w;
  $('#wlPlayers').innerHTML = w.order.map((id) => {
    const p = wpl(id); const u = wpub(id);
    return `<div class="wlP ${w.turn.pid === id ? 'turn' : ''} ${p.gone || !p.connected ? 'off' : ''}" data-pid="${id}">${avatar(p.color, p.char)}<div><b>${esc(p.name)}${id === state.you ? ' (you)' : ''}</b><span>🪙${fmt(u.coins)} ★${u.stars} ◈${u.tokens}</span><br><span>🏠${u.props} 🏪${u.biz} 🎒${u.items}</span></div></div>`;
  }).join('');
}
function wlRenderLog() {
  const el = $('#wlLog');
  const atEnd = el.scrollTop + el.clientHeight >= el.scrollHeight - 20;
  el.innerHTML = state.w.log.slice(-30).map((l) => `<p>${esc(l.text)}</p>`).join('');
  if (atEnd) el.scrollTop = el.scrollHeight;
}
function wlRenderBoardState() {
  const w = state.w;
  document.querySelectorAll('#wlTiles .tile').forEach((g) => {
    const id = g.dataset.id; const t = WB.by[id];
    const o = w.props[id] || w.biz[id];
    const col = o ? wpl(o.o)?.color : null;
    if (t.type === 'property' || t.type === 'business') {
      const key = `${col}|${o ? o.l : -1}`;
      if (g.dataset.k !== key) { g.dataset.k = key; g.querySelector('.bd').innerHTML = bldg(t, col, o ? o.l : 0); }
      const ring = g.querySelector('.oring'); ring.setAttribute('stroke', col || 'none');
    }
    const opt = w.turn.stage === 'branch' && w.turn.opts && w.turn.opts.some((x) => x.id === id);
    g.classList.toggle('opt', !!opt);
    if (t.closable) g.querySelector('.snow').setAttribute('display', w.world && w.world.key === 'snow' ? 'inline' : 'none');
  });
  for (const reg of WB.regions) {
    const own = wlGroupOwner(reg.id);
    const c = $(`#rl-${reg.id} .crown`);
    c.innerHTML = own ? `<g transform="translate(0,-48)"><path d="M-16 8l-4-18 10 8 10-14 10 14 10-8-4 18z" fill="${wpl(own).color}" stroke="#1a0f0a" stroke-width="2"/></g>` : '';
  }
}
function wlCoinFloats() {
  const cur = Object.fromEntries(state.w.pub.map((p) => [p.id, { c: p.coins, s: p.stars }]));
  if (WL.prev) {
    for (const [id, v] of Object.entries(cur)) {
      const pv = WL.prev[id]; if (!pv) continue;
      const pos = wlScreen(id);
      if (v.c !== pv.c && pos) wlFloat(pos, `${v.c > pv.c ? '+' : '−'}${fmt(Math.abs(v.c - pv.c))}`, v.c > pv.c);
      if (v.s > pv.s) { wlStarBurst(id); tone('subok'); }
    }
  }
  WL.prev = cur;
}
function wlScreen(pid) {
  const tid = WL.shown[pid] || wpub(pid)?.pos; if (!tid) return null;
  const t = WB.by[tid]; const c = WL.cam;
  return { x: c.x + t.x * c.k, y: c.y + (t.y - 50) * c.k };
}
function wlFloat(pos, text, up) {
  const el = document.createElement('div');
  el.className = `wlFloat ${up ? 'up' : 'dn'}`; el.textContent = text;
  el.style.left = `${pos.x - 20}px`; el.style.top = `${pos.y}px`;
  $('#wlFlash').appendChild(el); setTimeout(() => el.remove(), 1500);
  if (up) tone('point');
}
function wlStarBurst(pid) {
  const tid = WL.shown[pid] || wpub(pid).pos; const t = WB.by[tid];
  const g = $('#wlSpark');
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const el = document.createElementNS(NS, 'path');
    el.setAttribute('d', 'M0-10l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z'); el.setAttribute('fill', '#ffd54a'); el.setAttribute('stroke', '#8a5a00');
    el.setAttribute('transform', `translate(${t.x + Math.cos(a) * 44},${t.y - 30 + Math.sin(a) * 30})`); el.setAttribute('class', 'sparkle');
    g.appendChild(el); setTimeout(() => el.remove(), 1200);
  }
}

// ---------- bar aksi ----------
function wlRenderBar() {
  const w = state.w; const T = w.turn; const mine = wme();
  const bar = $('#wlBar');
  if (w.mini) { bar.hidden = true; return; }
  bar.hidden = false;
  const items = w.me.items.map((k) => `<button class="wlItem ${WB.items[k].rarity}" data-item="${k}" title="${esc(WB.items[k].desc)}">${WB.items[k].name}</button>`).join('') || '<span style="opacity:.6;font-size:13px">No items</span>';
  let h = '';
  if (mine && T.stage === 'roll') h = `<button class="wb gold wlRoll" data-wa="roll">🎲 Roll Dice</button><span>${items}</span>${w.me.buff.rocket || w.me.buff.lucky || w.me.buff.double || w.me.buff.discount ? `<span class="wlChip">${['rocket', 'lucky', 'double', 'discount'].filter((b) => w.me.buff[b]).map((b) => ({ rocket: '🚀 Rocket', lucky: '🍀 Lucky Dice', double: '✖2 Double Coins', discount: '🏷 Discount' })[b]).join(' · ')} armed</span>` : ''}`;
  else if (mine && T.stage === 'moving') h = '<span class="msg">Moving…</span>';
  else if (mine && T.stage === 'branch') h = `<span class="msg"><b>Fork in the road!</b> Choose a route (or tap a glowing tile):</span>${T.opts.map((o) => `<button class="wb ${o.route.startsWith('Economy') ? 'green' : o.route.startsWith('Explorer') ? 'red' : ''}" data-wa="branch" data-choice="${o.id}">${o.route} → ${WB.reg[o.region].name} (${T.left} left)</button>`).join('')}`;
  else if (mine && (T.stage === 'decide' || T.stage === 'tile')) h = '<span class="msg">Make your decision…</span>';
  else if (mine && T.stage === 'post') h = `<button class="wb gold" data-wa="end">End turn ➜</button><span>${items}</span><button class="wb" data-p="prop">Manage assets</button>`;
  else {
    const verb = { roll: 'about to roll the dice', moving: 'moving', branch: 'choosing a route', decide: 'making a decision', tile: 'resolving a tile', post: 'finishing their turn', mini: 'in a mini-game' }[T.stage] || 'playing';
    h = `<span class="msg">${esc(wpl(T.pid)?.name || '')} is ${verb}…</span><span class="prog"><i id="wlProg" style="width:100%"></i></span><span>${items}</span>`;
  }
  if (w.trade && w.trade.to === state.you && !w.trade.hidden) h += '<span class="wlChip ev">📨 Trade offer! (open Properties)</span>';
  bar.innerHTML = h;
}
$('#wlBar').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.p) return wlPanel(b.dataset.p);
  if (b.dataset.item) { WL.item = b.dataset.item; return wlPanel('inv'); }
  if (b.dataset.wa === 'roll') { tone('shuffle'); return wact({ a: 'roll' }); }
  if (b.dataset.wa === 'end') return wact({ a: 'end' });
  if (b.dataset.wa === 'branch') return wact({ a: 'branch', choice: b.dataset.choice });
});
$('#wlTop').addEventListener('click', (e) => { const b = e.target.closest('button[data-p]'); if (b) wlPanel(b.dataset.p); });
$('#wlPlayers').addEventListener('click', (e) => { const p = e.target.closest('.wlP'); if (p) { WL.profile = p.dataset.pid; wlPanel('profile'); } });
$('#wlCtl').addEventListener('click', (e) => {
  const a = e.target.closest('button')?.dataset.z;
  if (a === 'in') wlZoom(1.3); if (a === 'out') wlZoom(0.77); if (a === 'fit') { WL.follow = false; wlFit(); }
  if (a === 'follow') { WL.follow = !WL.follow; if (WL.follow) { const p = wpub(state.w.turn.pid); if (p) camTo(WB.by[p.pos].x, WB.by[p.pos].y, Math.max(WL.cam.k, 0.75)); } }
  if (a === 'log') $('#wlLog').hidden = !$('#wlLog').hidden;
  wlFollowBtn();
});
setInterval(() => {
  if (!state || state.game !== 'wander' || state.phase !== 'play') return;
  const left = deadline ? Math.max(0, Math.ceil((deadline - Date.now()) / 1000)) : 0;
  const t = $('#wlTimer'); if (t) t.textContent = state.w.mini ? '' : `⏱ ${left}s`;
  const pr = $('#wlProg'); if (pr) pr.style.width = `${Math.min(100, (left / (state.settings.timer || 45)) * 100)}%`;
  const m = $('#wlMiniTimer'); if (m) m.textContent = left ? `${left}s` : '';
}, 250);

// ---------- efek dari server ----------
function wlFx(e) {
  if (!WB || !state || !state.w) return;
  const t = e.type.slice(3);
  if (t === 'wmove') return wlAnimate(e.pid, e.path, false);
  if (t === 'wjump') return wlAnimate(e.pid, [e.to], true);
  if (t === 'wdice') return wlDice(e);
  if (t === 'wgive') { tone('card'); const p = wlScreen(e.pid); if (p) wlFloat(p, `+ ${WB.items[e.item].name}`, true); return; }
  if (t === 'wshield') { const p = wlScreen(e.pid); if (p) wlFloat(p, '🛡 Blocked!', true); return tone('subok'); }
  if (t === 'wbuy') { tone('repair'); return; }
  if (t === 'wstar') { tone('subok'); return wlStarBurst(e.pid); }
  if (t === 'wchaos') return tone('alarm');
  if (t === 'wevent') return wlBanner(`Event: ${e.name}`, wpl(e.pid)?.name || '');
  if (t === 'wworld') { tone('alarm'); return wlBanner(`World Event: ${e.name}`, e.desc); }
  if (t === 'wmission') { tone('subok'); return showToast(`${wpl(e.pid)?.name} completed: ${e.text}`); }
  if (t === 'weconomy') return wlBanner('Economy phase', 'Businesses pay out');
  if (t === 'witem') { tone('s_eye'); return; }
  if (t === 'wmini') return tone('alarm');
  if (t === 'wsignal' && typeof wlSignal === 'function') return wlSignal();
  if (t === 'wcoin' && typeof wlCoinSpawn === 'function') return wlCoinSpawn(e);
  if (t === 'wcoinx' && typeof wlCoinTaken === 'function') return wlCoinTaken(e);
  if (t === 'wend') return tone('point');
}
function wlBanner(title, sub) {
  const el = document.createElement('div'); el.className = 'wlBanner'; el.innerHTML = `${esc(title)}<small>${esc(sub || '')}</small>`;
  $('#wlFlash').appendChild(el); setTimeout(() => el.remove(), 3300);
}
function wlDice(e) {
  const d = $('#wlDice'); d.hidden = false;
  const name = wpl(e.pid)?.name || '';
  let n = 0;
  const spin = setInterval(() => { d.innerHTML = `<div class="die">${1 + Math.floor(Math.random() * 6)}</div>`; tone('type'); if (++n > 6) clearInterval(spin); }, 100);
  setTimeout(() => { clearInterval(spin); d.innerHTML = `<div class="die fin">${e.v}</div><b>${esc(name)} rolled ${e.v}${e.bonus ? ` +${e.bonus} 🚀` : ''}</b>`; tone('point'); }, 750);
  setTimeout(() => { d.hidden = true; }, 1900);
}
