'use strict';
// UNO - klien. Kartu digambar dengan CSS/SVG, semua aturan dijalankan server.
const UC = { R: '#d32f2f', B: '#1976d2', Y: '#f6b821', G: '#2e8b3d', T: '#12b5a5', O: '#f4811f', P: '#7e2aa8', K: '#e6246f', W: '#151515' };
const UCN = { R: 'Merah', B: 'Biru', Y: 'Kuning', G: 'Hijau', T: 'Tosca', O: 'Oranye', P: 'Ungu', K: 'Pink' };
const ULIGHT = ['R', 'B', 'Y', 'G']; const UDARK = ['T', 'O', 'P', 'K'];
const UDRAW = { D1: 1, D2: 2, D4: 4, D5: 5, D6: 6, D8: 8, D10: 10, W2: 2, W4: 4, WR4: 4, W6: 6, W10: 10, W20: 20, W50: 50 };
const USINGLE = new Set(['RO', 'WC', 'IM', 'BM', 'CH', 'AL', 'ES', 'RB', 'GX', 'BN', 'BW']);
const UKEEP = new Set(['IM', 'BM', 'CH', 'AL', 'BW']);
const UBANN = { S: 'LEWATI', R: 'BALIK', D2: '+2', D4: '+4', D8: '+8', DA: 'BUANG SEMUA', SE: 'LEWATI SEMUA', SR: 'SKIP-BALIK', WR4: 'WILD +4 BALIK', W6: '+6', W10: '+10', W20: '+20', W50: '+50', RO: 'ROULETTE', AL: '+ALL', BM: 'BOMB', CH: 'CHALLENGE', ES: 'ESCAPE', RB: 'REV. GALAKSI', GX: 'BATAL+', IM: 'IMUN' };
const unBanLbl = (v) => UBANN[v] || v;
const UTERM = ['F', 'DA', 'SE'];
const UN = { sel: [], seen: new Set(), lastGame: '', pick: null, bb: null, banM: null, give: [] };
const unMe = () => state.players.find((p) => p.id === state.you);
const unPl = (id) => state.players.find((p) => p.id === id);

// ---------- kartu ----------
const SVGW = (inner) => `<svg viewBox="0 0 100 100" fill="#fff" stroke="none">${inner}</svg>`;
const SYM = {
  S: SVGW('<circle cx="50" cy="50" r="30" fill="none" stroke="#fff" stroke-width="12"/><path d="M29 71L71 29" stroke="#fff" stroke-width="12"/>'),
  R: SVGW('<path d="M10 34H62V22L90 42L62 62V50H10Z"/><path d="M90 74H38V86L10 66L38 46V58H90Z" transform="translate(0 -4)"/>'),
  SE: SVGW('<path d="M50 18A32 32 0 1 1 20 56" fill="none" stroke="#fff" stroke-width="12"/><path d="M34 6L56 20L34 36Z"/>'),
  DA: SVGW('<g stroke="#000" stroke-width="3"><rect x="14" y="24" width="34" height="50" rx="5" transform="rotate(-22 31 49)"/><rect x="33" y="20" width="34" height="50" rx="5"/><rect x="52" y="24" width="34" height="50" rx="5" transform="rotate(22 69 49)"/></g>'),
  F: SVGW('<rect x="26" y="22" width="48" height="56" rx="8" fill="none" stroke="#fff" stroke-width="9"/><path d="M12 50L30 38V62Z"/><path d="M88 50L70 38V62Z"/>'),
  RO: SVGW('<rect x="14" y="14" width="34" height="34" rx="6" fill="#d32f2f"/><rect x="52" y="14" width="34" height="34" rx="6" fill="#1976d2"/><rect x="14" y="52" width="34" height="34" rx="6" fill="#f6b821"/><rect x="52" y="52" width="34" height="34" rx="6" fill="#2e8b3d"/>'),
};
const CORNER = { S: '⊘', R: '⇄', SE: '↻', DA: '▤', F: '⇋', RO: '?', WC: '+?', W: '★' };
function cardLabel(v) { if (/^D\d+$/.test(v)) return '+' + v.slice(1); if (/^W\d+$/.test(v) || v === 'WR4') return '+' + v.replace(/\D/g, ''); return CORNER[v] || v; }
const UIMGS = new Set();
(() => {
  const d = '0123456789'.split('');
  for (const c of ULIGHT) for (const v of [...d, 'S', 'R', 'D2', 'D1', 'F']) UIMGS.add(c + v);
  UIMGS.add('W'); UIMGS.add('W4'); UIMGS.add('W2');
  for (const c of UDARK) for (const v of [...d, 'S', 'R', 'D5', 'F', 'SE']) UIMGS.add(c + v);
  UIMGS.add('dW'); UIMGS.add('dWC');
  for (const c of ULIGHT) for (const v of [...d, 'S', 'R', 'SE', 'DA', 'D2', 'D4']) UIMGS.add('n' + c + v);
  for (const v of ['WR4', 'W6', 'W10', 'RO', 'ES', 'RB', 'GX', 'IM', 'BM', 'CH', 'AL', 'W20', 'W50']) UIMGS.add('n' + v);
  for (const c of ULIGHT) for (const v of ['SR', 'D8', 'BN']) UIMGS.add('n' + c + v);
  UIMGS.add('nBW');
})();
function cardImgKey(f, side, nm) {
  if (nm) { const k = 'n' + (f.c === 'W' ? f.v : f.c + f.v); return UIMGS.has(k) ? k : null; }
  if (f.c === 'W') return UIMGS.has((side === 'd' ? 'd' : '') + f.v) ? (side === 'd' ? 'd' : '') + f.v : null;
  const k = f.c + f.v; return UIMGS.has(k) ? k : null;
}
function card(f, o = {}) {
  const side0 = o.side || (state.u && state.u.side) || 'l';
  const key = cardImgKey(f, side0, o.nm);
  if (key) return `<div class="uc img ${o.cls || ''}" style="${o.style || ''}" ${o.id != null ? `data-id="${o.id}"` : ''}><img src="cards/uno/${key.startsWith('n') && key !== 'nm' && o.nm ? 'nm/' + key.slice(1) : key}.webp" alt="" draggable="false"></div>`;
  const side = o.side || (state.u && state.u.side) || 'l';
  const dk = UDARK.includes(f.c) || (f.c === 'W' && side === 'd');
  const wild = f.c === 'W';
  const pal = side === 'd' ? UDARK : ULIGHT;
  const cg = `conic-gradient(${UC[pal[0]]} 0 25%, ${UC[pal[1]]} 0 50%, ${UC[pal[3]]} 0 75%, ${UC[pal[2]]} 0)`;
  let mid;
  if (SYM[f.v]) mid = `<b class="mid">${SYM[f.v]}</b>`;
  else if (f.v === 'WR4') mid = `<b class="mid sm">⇄+4</b>`;
  else if (f.v === 'WC') mid = `<b class="mid sm">+?</b>`;
  else if (f.v === 'W') mid = '';
  else mid = `<b class="mid ${/\d\d/.test(cardLabel(f.v)) ? 'sm' : ''}">${cardLabel(f.v)}</b>`;
  const cn = esc(cardLabel(f.v));
  return `<div class="uc ${dk ? 'dk' : ''} ${o.nm ? 'nm' : ''} ${wild ? 'wild' : ''} ${o.cls || ''}" style="--c:${UC[f.c]};--cg:${cg};${o.style || ''}" ${o.id != null ? `data-id="${o.id}"` : ''}><div class="in"><i class="ov"></i>${mid}<span class="cn tl">${cn}</span><span class="cn br">${cn}</span></div></div>`;
}
const cardBack = (o = {}) => `<div class="uc back ${(state.u && state.u.side === 'd') ? 'dk' : ''} ${o.cls || ''}" style="${o.style || ''}"><div class="in"><i class="ov"></i><b class="mid">UNO</b></div></div>`;

// ---------- aturan (cermin dari server, hanya untuk memilih tumpukan) ----------
const dv = (v) => UDRAW[v] || 0;
function unChain(prev, f) {
  const u = state.u;
  if (UTERM.includes(prev.v)) return false;
  const both = u.cfg.stack && dv(prev.v) > 0 && dv(f.v) > 0;
  if (prev.c === 'W' && !both) return false;
  if (u.pending) return dv(f.v) > 0 && (u.cfg.stackAny || dv(f.v) >= dv(prev.v));
  if (both) return u.cfg.stackAny || dv(f.v) >= dv(prev.v);
  return f.v === prev.v;
}
const unSingle = (f) => USINGLE.has(f.v);

// ---------- render ----------
function renderUno() {
  const s = state;
  $('#uno').classList.toggle('dk', !!(s.u && s.u.side === 'd'));
  $('#unLobby').hidden = s.phase !== 'lobby';
  $('#unGame').hidden = s.phase === 'lobby';
  if (s.phase === 'lobby') { UN.sel = []; UN.seen = new Set(); $('#unGame').dataset.sk = ''; return unLobby(); }
  document.querySelectorAll('.unModal').forEach((m) => { if (!UN.pick) m.remove(); });
  unGame();
}

const MODE_INFO = {
  classic: { n: 'Classic', d: 'UNO klasik: cocokkan warna atau angka, habiskan kartumu.', pv: [['R', '7'], ['B', 'S'], ['W', 'W4']], rules: ['Kartu: angka 0-9, Lewati, Balik, +2, Wild, dan Wild +4.', 'Kartu pertama cocok dengan meja; lalu boleh tumpuk kartu berangka sama (warna bebas).', 'Kartu +2 dan +4 bisa ditumpuk (bisa dimatikan).'] },
  flip: { n: 'Flip', d: 'Dua sisi kartu. Kartu Flip membalik semuanya ke sisi gelap.', pv: [['R', 'F'], ['T', 'D5'], ['W', 'WC']], rules: ['Sisi terang = kartu Classic + Draw One (+1), Wild +2, dan Flip.', 'Sisi gelap: Draw Five (+5), Lewati Semua, Wild Draw Color.', 'Kartu Flip membalik semua kartu (tanganmu, tumpukan, dek).'] },
  nomercy: { n: 'No Mercy', d: 'Tanpa ampun! Denda menumpuk, kartu bisa sampai +10.', pv: [['R', 'D4'], ['W', 'W10'], ['B', 'DA']], rules: ['Tumpuk kartu draw (+2, +4, +6, +10) dengan nilai sama atau lebih besar.', 'Angka 7: tukar tangan. Angka 0: semua oper tangan.', 'Buang Semua, Lewati Semua, Wild Balik +4, Roulette Warna.', 'Ambil kartu sampai dapat yang cocok. 25 kartu = tersingkir.'] },
  illegal: { n: 'Ilegal', d: 'No Mercy + 10 kartu terlarang: Bomb, Challenge, +All, Imun, +50, dan lainnya.', pv: [['W', 'BM'], ['R', 'SR'], ['W', 'ES']], rules: ['Dasarnya No Mercy (tumpuk denda, 7 &amp; 0, Mercy Rule), ditambah kartu ilegal.', 'Escape: lempar denda ke pemain berikutnya. Reverse Galaksi: pantulkan denda ke pengirim. Batal+: hapus denda.', 'Imun: kebal terhadap 1 hukuman (+, lewati, balik). Bomb: acak-acak kartu semua orang. Challenge: tantang pemain menebak kartu rahasia.', '+All: roda berputar, semua lawan ambil kartu. +8, +20, +50 ikut ditumpuk. Skip-Reverse: balik arah sekaligus lewati.'] },
  mix: { n: 'Mix', d: 'Campur jenis kartu sesukamu: Classic, Flip, dan/atau No Mercy.', pv: [['R', '7'], ['T', 'F'], ['W', 'RO']], rules: ['Pilih jenis kartu yang ikut dimainkan.', 'Kalau Flip dan No Mercy digabung, kartu No Mercy tidak berubah saat dibalik.', 'Semua kartu bisa diambil tanpa batas (dek tak terbatas).'] },
};
function unLobby() {
  const root = $('#unLobby');
  if (document.activeElement && root.contains(document.activeElement) && document.activeElement.tagName === 'SELECT') return;
  const s = state; const host = s.you === s.hostId; const st = s.settings;
  const pure = st.mode === 'nomercy' || st.mode === 'illegal';
  const nmIn = pure || (st.mode === 'mix' && st.mix.includes('nomercy'));
  const dis = host ? '' : 'disabled';
  const sel = (k, opts, val, off) => `<select data-un="${k}" ${dis} ${off ? 'disabled' : ''}>${opts.map(([v, l]) => `<option value="${v}" ${String(v) === String(val) ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  const yn = [[1, 'Aktif'], [0, 'Mati']];
  const modes = Object.entries(MODE_INFO).map(([k, m]) => `<button class="unMode ${st.mode === k ? 'on' : ''}" data-mode="${k}" ${dis}><div class="pv">${m.pv.map(([c, v], i) => card({ c: c === 'T' ? 'T' : c, v }, { side: c === 'T' ? 'd' : 'l', nm: k === 'nomercy' || k === 'illegal', style: `--r:${(i - 1) * 9}deg` })).join('')}</div><b>${m.n}</b><small>${m.d}</small></button>`).join('');
  const mix = st.mode === 'mix' ? `<div class="unMix">${[['classic', 'Classic'], ['flip', 'Flip'], ['nomercy', 'No Mercy']].map(([k, l]) => `<label><input type="checkbox" data-mix="${k}" ${st.mix.includes(k) ? 'checked' : ''} ${dis}> ${l}</label>`).join('')}</div>` : '';
  root.innerHTML = `<div class="unTitle">UNO</div><div class="unSub">Habiskan semua kartumu lebih dulu dari lawan!</div>
    <div class="unGrid"><div class="unc"><h3>Pilih mode</h3><div class="unModes">${modes}</div>${mix}
      <ul class="unRules">${MODE_INFO[st.mode].rules.map((r) => `<li>${r}</li>`).join('')}</ul>
      <div class="unSet">
        <label class="${pure ? 'off' : ''}">Tumpuk kartu +2/+4 ${pure ? '(wajib di mode ini)' : ''}${sel('stack', yn, pure ? 1 : st.stack, pure)}</label>
        <label class="${pure || st.stack ? '' : 'off'}">Tumpuk + : boleh kartu + apa saja${sel('stackAny', yn, st.stackAny, !(pure || st.stack))}</label>
        <label>Tumpuk banyak kartu berangka sama${sel('multi', yn, st.multi)}</label>
        <label class="${pure ? 'off' : ''}">7 tukar &amp; 0 oper ${pure ? '(selalu aktif)' : nmIn ? '(kartu NM selalu)' : ''}${sel('sevenZero', yn, pure ? 1 : st.sevenZero, pure)}</label>
        <label class="${nmIn && !(st.mode === 'illegal' && st.lastChance) ? '' : 'off'}">Mercy Rule (25 kartu tersingkir) ${st.mode === 'illegal' && st.lastChance ? '(mati: diganti Last Chance)' : ''}${sel('mercy', yn, st.mode === 'illegal' && st.lastChance ? 0 : st.mercy, !nmIn || (st.mode === 'illegal' && st.lastChance))}</label>
        ${st.mode === 'illegal' ? `<label>Last Chance: 100 kartu, buang 80 dalam 5 giliran${sel('lastChance', yn, st.lastChance)}</label>` : ''}
        <label>Tombol UNO &amp; DORR${sel('unoBtn', yn, st.unoBtn)}</label>
        <label>Waktu UNO/DORR${sel('unoWin', [3, 4, 6].map((n) => [n, n + ' detik']), st.unoWin)}</label>
        <label>Cara ambil kartu${sel('draw', [['auto', 'Otomatis sesuai mode'], ['one', 'Ambil 1 kartu'], ['until', 'Ambil sampai cocok']], st.draw)}</label>
        <label>Kartu awal${sel('hand', [5, 6, 7, 8, 9, 10].map((n) => [n, n + ' kartu']), st.hand)}</label>
        <label>Waktu giliran${sel('turnTime', [15, 20, 30, 45, 60].map((n) => [n, n + ' detik']), st.turnTime)}</label>
        <label>Maks. pemain${sel('maxPlayers', [2, 3, 4, 6, 8, 10].map((n) => [n, n]), st.maxPlayers)}</label>
      </div></div>
      <div class="unc"><h3>Room</h3><button class="unCode" id="unCode" title="Salin kode">${s.code}</button>
        <ul class="unPl">${s.players.map((p) => `<li>${avatar(p.color, 0)}<span>${esc(p.name)}${p.id === s.hostId ? ' 👑' : ''}${p.id === s.you ? ' (kamu)' : ''}${p.connected ? '' : ' · putus'}</span><span class="w">${s.wins[p.id] ? '🏆 ' + s.wins[p.id] : ''}</span></li>`).join('')}</ul>
        <div class="unBtns">${host ? `<button class="ub go" id="unStart" ${s.players.length < 2 ? 'disabled' : ''}>Mulai game</button>` : '<span class="unNote">Menunggu host memulai…</span>'}<button class="ub" id="unHelp">❓ Cara main</button><button class="ub" id="unLeave">Keluar</button></div>
        <p class="unNote" style="margin-top:8px">${s.players.length < 2 ? 'Butuh minimal 2 pemain. Bagikan kode room ke temanmu.' : 'Semua siap? Host bisa mulai kapan saja.'}</p></div></div>`;
}
$('#unLobby').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.mode) return socket.emit('settings', { mode: b.dataset.mode });
  if (b.id === 'unStart') socket.emit('start');
  if (b.id === 'unLeave') $('#wlLeaveHidden').click();
  if (b.id === 'unHelp') showHelp('uno');
  if (b.id === 'unCode') navigator.clipboard?.writeText(state.code);
});
$('#unLobby').addEventListener('change', (e) => {
  const t = e.target;
  if (t.dataset.mix) { const mix = [...document.querySelectorAll('#unLobby [data-mix]')].filter((x) => x.checked).map((x) => x.dataset.mix); if (!mix.length) { t.checked = true; return; } return socket.emit('settings', { mix }); }
  if (!t.dataset.un) return;
  const d = {}; document.querySelectorAll('#unLobby [data-un]').forEach((x) => { if (!x.disabled) d[x.dataset.un] = x.value; });
  t.blur(); socket.emit('settings', d);
});

const ORDC = ['R', 'B', 'Y', 'G', 'T', 'O', 'P', 'K', 'W'];
const ORDV = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'S', 'R', 'SR', 'SE', 'DA', 'F', 'D1', 'D2', 'D4', 'D5', 'D6', 'D8', 'D10', 'W', 'W2', 'W4', 'WR4', 'W6', 'W10', 'W20', 'W50', 'RO', 'WC', 'ES', 'RB', 'GX', 'IM', 'BM', 'CH', 'AL'];
// ---------- render permainan (diff per bagian, tanpa membangun ulang seluruh layar) ----------
const unSet = (el, html) => { if (el && el._h !== html) { el.innerHTML = html; el._h = html; } };
UN.els = new Map(); UN.wst = {};
function unWinStyle(kind, w) {
  const k = kind + w.pid;
  if (!UN.wst[k]) UN.wst[k] = `--dur:${w.total}ms;--dl:-${Math.max(0, w.total - w.ms)}ms`;
  return UN.wst[k];
}
function unSkeleton() {
  const g = $('#unGame'); if (g.dataset.sk === '1') return;
  g.innerHTML = `<div class="unTop" id="unTopC"></div><div class="unBar"><i id="unBarI"></i></div>
    <div class="unStage"><div class="unSeats" id="unSeatsC"></div>
      <div class="unTable"><div class="unFelt"><div class="unPiles"><div class="unPile unDraw" id="unDraw"></div><div class="unPile unDisc" id="unDisc"></div></div></div></div>
      <div class="unLbls" id="unLblsC"></div></div>
    <div class="unLog" id="unLogC"></div>
    <div class="unBottom"><div class="unSpec" id="unSpecC"></div><div id="unLcC"></div><div class="unSelRow" id="unSelRow"></div><div class="unAct" id="unActC"></div><div class="unHand" id="unHand"></div></div><div id="unOverC"></div><div id="unDorrC"></div><div id="unChalC"></div><div id="unBanC"></div>`;
  g.dataset.sk = '1'; UN.els.clear(); UN.wst = {};
}
function unCardEl(c) {
  let el = UN.els.get(c.id);
  if (!el) { const t = document.createElement('div'); t.innerHTML = card(c.f, { nm: c.nm, id: c.id }); el = t.firstElementChild; el._side = state.u.side; UN.els.set(c.id, el); el.classList.add('dealt'); el.addEventListener('animationend', () => el.classList.remove('dealt', 'pop')); }
  else if (el._side !== state.u.side) { const t = document.createElement('div'); t.innerHTML = card(c.f, { nm: c.nm, id: c.id }); const n = t.firstElementChild; n._side = state.u.side; el.replaceWith(n); n.addEventListener('animationend', () => n.classList.remove('dealt', 'pop')); UN.els.set(c.id, n); el = n; }
  return el;
}
const unCanChain = (last, c) => !!state.u.cfg.multi && !unSingle(last.f) && !unSingle(c.f) && unChain(last.f, c.f);
// HUD penonton: ukuran kartu dihitung otomatis supaya semua kartu pas di area (tanpa gulir)
function unSpecFit(ns) {
  const W = Math.min(innerWidth - 24, 1180), H = Math.max(110, Math.min(innerHeight * 0.36, 320)), gap = 8, P = ns.length, mx = Math.max(1, ...ns);
  let best = { w: 9, st: 4, rs: 6, cols: Math.min(P, 4) };
  for (let cols = 1; cols <= Math.max(1, P); cols++) {
    const rows = Math.ceil(P / cols), pw = (W - gap * (cols - 1)) / cols - 14, ph = (H - 4 - gap * (rows - 1)) / rows - 14 - 17;
    if (pw < 40 || ph < 20) continue;
    for (let w = 46; w >= 9; w--) {
      let ok = null;
      for (const [rr, vr] of [[0.55, 0.7], [0.42, 0.55], [0.32, 0.45], [0.26, 0.36]]) {
        const st = Math.max(3, w * rr), rs = w * 1.5 * vr, per = Math.max(1, Math.floor((pw - w) / st) + 1), lines = Math.ceil(mx / per);
        if (w <= pw && w * 1.5 + (lines - 1) * rs <= ph) { ok = { w, st, rs, cols, H, W, rows }; break; }
      }
      if (ok) { if (ok.w > best.w || (ok.w === best.w && ok.cols < best.cols)) best = ok; break; }
    }
  }
  best.H = H; best.W = W; return best;
}
function unSpecHtml(sp, u) {
  const ids = Object.keys(sp).filter((pid) => unPl(pid));
  if (UN.specHide === undefined) { try { UN.specHide = localStorage.getItem('unSpecHide') === '1'; } catch (_) { UN.specHide = false; } }
  if (UN.specHide) return `<div class="unSpecT"><span>👁 Kamu menonton</span><button class="ub" id="unSpecTgl">Tampilkan kartu</button></div>`;
  const fit = unSpecFit(ids.map((pid) => sp[pid].length));
  const px = (v) => v.toFixed(1) + 'px';
  return `<div class="unSpecT"><span>👁 Kamu menonton. Kartu para pemain:</span><button class="ub" id="unSpecTgl">Sembunyikan kartu</button></div><div class="unSpecG" style="grid-template-columns:repeat(${fit.cols},minmax(0,1fr));height:${fit.H}px;width:${fit.W}px">${ids.map((pid) => { const p = unPl(pid); return `<div class="unSpecP ${pid === u.turnId ? 'turn' : ''}"><div class="n"><span>${esc(p.name)}</span> <b>${sp[pid].length}</b></div><div class="h" style="--sw:${px(fit.w)};--st:${px(fit.st)};--rs:${px(fit.rs)}">${sp[pid].map((c) => card(c.f, { nm: c.nm })).join('')}</div></div>`; }).join('')}</div>`;
}
addEventListener('resize', () => { if (typeof state !== 'undefined' && state && state.game === 'uno' && state.u && state.u.spec) { const e = document.querySelector('#unSpecC'); if (e) e._h = null; renderUno(); } });
function unGame() {
  const s = state; const u = s.u; const me = unMe();
  unSkeleton();
  const myTurn = s.phase === 'play' && u.turnId === s.you && !u.await;
  const lcMe = (u.lc || []).find((x) => x.pid === s.you) || null;
  const lcCan = !!(lcMe && myTurn && !u.pending && !u.drawnId);
  const bbOn = !!(u.cfg.il && !lcMe && myTurn && !u.pending && !u.drawnId && u.hand.length >= 2 && u.hand.every((c) => c.bn));
  if (!bbOn || !u.hand.some((c) => c.id === UN.bb)) UN.bb = null;
  const dumpMode = lcCan && !UN.lcNormal;
  if (!dumpMode) UN.dsel = [];
  UN.dsel = (UN.dsel || []).filter((id) => u.hand.some((c) => c.id === id));
  const aw = u.await; const chalMe = !!(aw && aw.type === 'chal' && aw.pid === s.you); const chalPick = chalMe && aw.stage === 'pick'; const chalGive = chalMe && aw.stage === 'give';
  if (!chalGive) UN.give = [];
  if (!chalPick) UN.chalSel = null;
  const hand = u.hand.slice().sort((a, b) => ORDC.indexOf(a.f.c) - ORDC.indexOf(b.f.c) || ORDV.indexOf(a.f.v) - ORDV.indexOf(b.f.v));
  UN.sel = UN.sel.filter((id) => hand.some((c) => c.id === id) && myTurn);
  const idx = s.players.findIndex((p) => p.id === s.you);
  const opps = [...s.players.slice(idx + 1), ...s.players.slice(0, idx)];
  const tw = Math.min(740, innerWidth * 0.88); const th = Math.min(250, innerHeight * 0.38);
  const rx = tw / 2 + 4; const ry = th * 0.79 / 2 + 6;
  const dorrBtn = (p) => {
    const w = (u.uno && u.uno.pid === p.id) ? u.uno : (u.fin && u.fin.pid === p.id) ? u.fin : null;
    if (!w || p.id === s.you || s.phase !== 'play') return '';
    return '';
  };
  // tombol DORR melayang: posisinya diacak setiap jendela DORR baru supaya tidak bisa dihafal
  const dw = (u.uno && u.uno.pid !== s.you) ? u.uno : (u.fin && u.fin.pid !== s.you) ? u.fin : null;
  if (!dw || s.phase !== 'play') UN.dpos = null;
  let dHtml = '';
  if (dw) {
    const key = (u.fin && dw === u.fin ? 'f' : 'u') + dw.pid;
    if (!UN.dpos || UN.dpos.key !== key) {
      const lo = UN.dlast || null; let x, y, tries = 0;
      do { x = 14 + Math.random() * Math.max(10, innerWidth - 150); y = innerHeight * 0.14 + Math.random() * Math.max(10, innerHeight * 0.44); tries++; } while (lo && tries < 12 && Math.hypot(x - lo.x, y - lo.y) < 160);
      UN.dpos = { key, x, y, rot: Math.round((Math.random() - 0.5) * 24) }; UN.dlast = { x, y };
    }
    dHtml = `<button class="unDorr unDorrF ${dw === u.fin ? 'game' : ''}" data-dorr="1" style="left:${UN.dpos.x.toFixed(0)}px;top:${UN.dpos.y.toFixed(0)}px;--r:${UN.dpos.rot}deg;${unWinStyle(dw === u.fin ? 'f' : 'u', dw)}">DORR!<i></i></button>`;
  }
  unSet($('#unDorrC'), dHtml);
  // kursi (tiap kursi di-cache sendiri)
  const seatC = $('#unSeatsC'); const keep = new Set();
  opps.forEach((p, i) => {
    keep.add(p.id);
    const t = (i + 1) / (opps.length + 1);
    const dx = -rx * Math.cos(Math.PI * t); const dy = -ry * Math.sin(Math.PI * t);
    const cls = `unSeat ${p.id === u.turnId && s.phase === 'play' ? 'turn' : ''} ${p.elim || p.gone || p.place ? 'out' : ''} ${p.place ? 'won' : ''} ${p.n === 1 && !p.elim && !p.place ? 'uno' : ''} ${u.shield && u.shield.includes(p.id) ? 'shd' : ''} ${(u.lc || []).some((x) => x.pid === p.id) ? 'lc' : ''}`;
    const inner = `<div class="sprite">${avatar(p.color, i + 1, p.elim)}${u.shield && u.shield.includes(p.id) ? '<i class="shdAura"></i>' : ''}</div><div class="tag">${esc(p.name)}</div><div class="meta"><span class="backs">${'<i></i>'.repeat(Math.min(p.n, 8))}</span> ${p.place ? '🏅 Juara ' + p.place : p.elim ? 'tersingkir' : p.gone ? 'keluar' : p.n + ' kartu' + ((u.lc || []).find((x) => x.pid === p.id) ? ` ⏳${(u.lc || []).find((x) => x.pid === p.id).left} · ${(u.lc || []).find((x) => x.pid === p.id).done}/${(u.lc || []).find((x) => x.pid === p.id).need}` : '')} </div>${s.wins[p.id] ? `<span class="badge">🏆${s.wins[p.id]}</span>` : ''}${dorrBtn(p)}`;
    let el = seatC.querySelector(`[data-pid="${p.id}"]`);
    if (!el) { el = document.createElement('div'); el.dataset.pid = p.id; seatC.appendChild(el); }
    el.className = cls; el.style.left = `calc(50% + ${dx.toFixed(0)}px)`; el.style.top = `calc(62% + ${dy.toFixed(0)}px)`;
    unSet(el, inner);
  });
  [...seatC.children].forEach((el) => { if (!keep.has(el.dataset.pid)) el.remove(); });
  // tumpukan
  const topC = u.color; const needDraw = myTurn && !u.drawnId;
  const dr = $('#unDraw'); dr.classList.toggle('can', needDraw);
  unSet(dr, `${cardBack({ style: 'transform:rotate(-4deg) translate(3px,3px)' })}${cardBack()}`);
  const pile = u.pile.map((c, i) => card(c.f, { nm: c.nm, id: 'p' + c.id, style: `position:absolute;transform:rotate(${i === u.pile.length - 1 ? 0 : ((c.id * 37) % 60) - 30}deg) translate(${((c.id * 13) % 14) - 7}px,${((c.id * 7) % 10) - 5}px)` })).join('');
  unSet($('#unDisc'), `${topC ? `<i class="unGlow" style="--c:${UC[topC]}"></i>` : ''}${pile}`);
  const modeName = { classic: 'Classic', flip: 'Flip', nomercy: 'No Mercy', mix: 'Mix', illegal: 'Ilegal' }[s.settings.mode];
  const colName = topC ? UCN[topC] : '?';
  unSet($('#unLblsC'), `<div><span class="inf">∞ tak terbatas</span></div><div>${topC ? `<span class="unColor" style="--c:${UC[topC]}">${colName}</span>` : ''}${u.pending ? `<span class="unPend">+${u.pending.n}</span>` : ''}</div>`);
  unSet($('#unTopC'), `<span class="unChip"><b>${modeName}</b>${u.cfg.flip ? ` · sisi ${u.side === 'l' ? 'terang ☀' : 'gelap ☾'}` : ''}</span><span class="unChip">Arah ${u.dir === 1 ? '↻' : '↺'}</span>${u.shield && u.shield.includes(s.you) ? '<span class="unChip shdChip">🛡 Imun aktif</span>' : ''}${lcMe ? `<span class="unChip lcChip">⏳ LAST CHANCE ${lcMe.done}/${lcMe.need} · sisa ${lcMe.left} giliran</span>` : ''}<span class="unChip" id="unTimer">⏱ ${Math.ceil(deadline ? Math.max(0, (deadline - Date.now()) / 1000) : 0)}s</span><span style="margin-left:auto"></span><button class="ub" id="unHelp2">❓ Cara main</button><button class="ub" id="unQuit">Keluar</button>`);
  $('#unGame').classList.toggle('hasSel', UN.sel.length > 0);
  unSet($('#unLogC'), u.log.slice(-3).map((l) => `<div>${esc(l)}</div>`).join(''));
  // petunjuk + tombol
  let hint;
  const myUno = s.phase === 'play' && u.uno && u.uno.pid === s.you; const myFin = s.phase === 'play' && u.fin && u.fin.pid === s.you;
  const lastSel = UN.sel.length ? hand.find((c) => c.id === UN.sel[UN.sel.length - 1]) : null;
  const moreN = lastSel ? hand.filter((c) => !UN.sel.includes(c.id) && unCanChain(lastSel, c)).length : 0;
  if (s.phase === 'over') hint = '';
  else if (dumpMode) hint = UN.dsel.length ? (unLcCheck(u, lcMe).ok ? 'LAST CHANCE: rangkaian sah! Tekan Buang (giliran langsung selesai)' : 'LAST CHANCE: ' + unLcCheck(u, lcMe).msg) : 'LAST CHANCE: pilih kartu sebanyak batas tiap warna, atau tekan Auto-pilih terbanyak';
  else if (bbOn) hint = 'BAN BREAK! Semua kartumu kena BAN. Pilih 1 kartu lalu buang, atau ambil kartu';
  else if (me && me.place) hint = `🏅 Kamu juara ${me.place}! Menonton sampai game selesai…`;
  else if (myFin) hint = 'KARTU HABIS! Tekan UNO GAME sebelum kena DORR!';
  else if (u.fin) hint = `${esc(unPl(u.fin.pid).name)} kartunya habis! Tekan DORR sebelum dia UNO GAME!`;
  else if (myUno) hint = 'Sisa 1 kartu! Tekan UNO sebelum ada yang DORR!';
  else if (u.uno && !myTurn) hint = `${esc(unPl(u.uno.pid).name)} sisa 1 kartu! Tekan DORR!`;
  else if (chalGive) hint = `⚔ Tebakanmu BENAR! Pilih ${aw.n} kartu untuk DIHIBAHKAN ke ${esc(unPl(aw.by).name)} (${UN.give.length}/${aw.n})`;
  else if (aw && aw.type === 'chal' && aw.stage === 'give') hint = `${esc(unPl(aw.pid).name)} memilih ${aw.n} kartu untuk dihibahkan ke ${esc(unPl(aw.by).name)}…`;
  else if (aw && aw.type === 'chal') hint = chalPick ? '⚔ Pilih 1 kartu dari tanganmu sebagai kartu rahasia' : chalMe ? '⚔ Tebak kartu rahasia di tengah layar!' : aw.stage === 'pick' ? `${esc(unPl(aw.by).name)} sedang memilih kartu rahasia…` : `${esc(unPl(aw.pid).name)} sedang menebak…`;
  else if (aw && aw.type === 'ban') hint = aw.pid === s.you ? `🚫 BAN CARD! Pilih ${aw.kind === 'val' ? 'angka/simbol' : 'warna'} yang dilarang untuk SEMUA pemain` : `${esc(unPl(aw.pid).name)} sedang memilih BAN…`;
  else if (aw && aw.pid === s.you) hint = '🎰 Pilih warna!';
  else if (aw) hint = `${esc(unPl(aw.pid).name)} sedang memilih warna…`;
  else if (myTurn) hint = u.pending ? (u.cfg.stackAny ? `Tumpuk kartu + apa saja, atau ambil ${u.pending.n} kartu` : `Tumpuk kartu +${u.pending.last}${u.pending.last < 10 ? ' atau lebih' : ''}, atau ambil ${u.pending.n} kartu`) + (u.cfg.il ? '. Atau pakai Escape / Reverse Galaksi / Batal+ / Imun' : '') : u.drawnId ? 'Mainkan kartu yang baru kamu ambil, atau lewati' : UN.sel.length ? (moreN ? `Ada ${moreN} kartu berangka sama yang bisa ditumpuk. Tekan Mainkan kalau sudah cukup` : 'Tekan Mainkan') : 'Giliranmu! Pilih kartu yang cocok atau ambil kartu';
  else hint = `Giliran ${esc(unPl(u.turnId)?.name || '')}`;
  const act = [];
  const bar = (k, w) => `style="${unWinStyle(k, w)}"`;
  if (myUno) act.push(`<button class="unUnoBtn" id="unUno" ${bar('u', u.uno)}>UNO!<i></i></button>`);
  if (myFin) act.push(`<button class="unUnoBtn game" id="unUnoGame" ${bar('f', u.fin)}>UNO GAME!<i></i></button>`);
  if (myTurn && UN.sel.length) act.push(`<button class="ub go" id="unPlay">Mainkan${UN.sel.length > 1 ? ' ' + UN.sel.length + ' kartu' : ''}</button><button class="ub" id="unClear">Batal</button>`);
  if (dumpMode) act.push(`<button class="ub" id="unDAuto">⚡ Auto-pilih terbanyak</button>`);
  if (dumpMode && UN.dsel.length) act.push(`<button class="ub go" id="unDump" ${unLcCheck(u, lcMe).ok ? '' : 'disabled style="opacity:.45"'}>Buang ${UN.dsel.length} kartu</button><button class="ub" id="unDClear">Batal</button>`);
  if (bbOn) act.push(`<button class="ub red" id="unBB">⛓ BAN BREAK: buang ${UN.bb ? 'kartu ini' : '1 kartu'}</button>`);
  if (chalGive) act.push(`<button class="ub go" id="unGiveGo" ${UN.give.length === aw.n ? '' : 'disabled style="opacity:.5"'}>Hibahkan ${UN.give.length}/${aw.n} kartu</button>`);
  if (chalPick) act.push(`<button class="ub go" id="unChalGo" ${UN.chalSel ? '' : 'disabled'}>Kunci kartu ini</button>`);
  if (myTurn && u.pending) act.push(`<button class="ub red" id="unTake">Ambil +${u.pending.n}</button>`);
  else if (needDraw && !UN.sel.length && !dumpMode) act.push('<button class="ub" id="unDrawBtn">Ambil kartu</button>');
  if (myTurn && u.drawnId) act.push('<button class="ub" id="unPass">Lewati</button>');
  if (!u.uno && !u.fin) { UN.wst = {}; }
  unSet($('#unActC'), `${hint ? `<span class="unHint ${myTurn ? 'you' : ''}">${hint}</span>` : ''}${act.join('')}`);
  // tangan: elemen dipakai ulang (animasi mulus), kartu terpilih pindah ke baris sendiri
  const handC = $('#unHand'); const rowC = $('#unSelRow');
  const rest = hand.filter((c) => !UN.sel.includes(c.id));
  const n = rest.length; const mid = (n - 1) / 2; const stp = Math.min(4, 36 / Math.max(1, n));
  const BIGN = 80; // kipas tetap bengkok sampai 80 kartu, baru berubah rata
  handC.classList.toggle('big', n > BIGN);
  { const ovOrig = n > 8 ? -Math.min(46, Math.round((n - 8) * 3 + 18)) : -14;
    let ov = ovOrig;
    if (n > 26) { // banyak kartu: rapatkan supaya muat, tapi jangan lebih padat dari 60% susunan awal (HP tetap bisa digeser)
      const first = handC.querySelector('.uc'); const cw = Math.min(120, Math.max(40, (first && first.offsetWidth) || 66));
      const stepO = cw + ovOrig; const fit = (Math.max(200, handC.clientWidth - 120) - cw) / (n - 1);
      ov = Math.round(Math.max(stepO * 0.6, Math.min(stepO, fit)) - cw);
    }
    handC.style.setProperty('--ov', ov + 'px'); }
  const live = new Set(hand.map((c) => c.id));
  for (const [id, el] of UN.els) if (!live.has(id)) { el.remove(); UN.els.delete(id); }
  let nNew = 0;
  rest.forEach((c, i) => {
    const el = unCardEl(c);
    if (el.classList.contains('dealt')) el.style.animationDelay = (UN.seen.size ? 0 : (nNew++) * 55) + 'ms';
    const chain = lastSel && unCanChain(lastSel, c);
    const dOk = dumpMode && !UN.dsel.includes(c.id) && unDumpRoom(c, lcMe.caps);
    const ok = chalPick || (dumpMode ? dOk : myTurn && (lastSel ? chain : c.ok));
    el.className = `uc ${el.classList.contains('img') ? 'img' : ''} ${el.classList.contains('nm') ? 'nm' : ''} ${el.classList.contains('wild') ? 'wild' : ''} ${el.classList.contains('dk') ? 'dk' : ''} ${ok ? 'ok' : myTurn ? 'dim' : ''} ${chain ? 'chain' : ''} ${UN.chalSel === c.id ? 'chalsel' : ''} ${UN.dsel.includes(c.id) || UN.bb === c.id || UN.give.includes(c.id) ? 'dsel' : ''} ${c.bn ? 'banned' : ''} ${el.classList.contains('dealt') ? 'dealt' : ''}`.replace(/\s+/g, ' ');
    const big = n > BIGN; const tyk = n <= 26 ? 0.8 : Math.min(0.8, 125 / Math.max(1, mid * mid)); el.style.setProperty('--rot', big ? '0deg' : ((i - mid) * stp).toFixed(1) + 'deg'); el.style.setProperty('--ty', big ? '0px' : (Math.pow(i - mid, 2) * tyk).toFixed(1) + 'px');
    if (handC.children[i] !== el) handC.insertBefore(el, handC.children[i] || null);
  });
  while (handC.children.length > rest.length) handC.lastElementChild.remove();
  UN.sel.forEach((id, i) => {
    const c = hand.find((x) => x.id === id); const el = unCardEl(c);
    if (el.parentNode !== rowC) el.classList.add('pop');
    el.className = `uc ${el.classList.contains('img') ? 'img' : ''} ${el.classList.contains('nm') ? 'nm' : ''} ${el.classList.contains('wild') ? 'wild' : ''} ${el.classList.contains('dk') ? 'dk' : ''} sel ${el.classList.contains('pop') ? 'pop' : ''}`.replace(/\s+/g, ' ');
    el.style.removeProperty('--rot'); el.style.removeProperty('--ty'); el.style.animationDelay = '0ms';
    if (rowC.children[i] !== el) rowC.insertBefore(el, rowC.children[i] || null);
  });
  while (rowC.children.length > UN.sel.length) rowC.lastElementChild.remove();
  hand.forEach((c) => UN.seen.add(c.id));
  const sp = u.spec;
  $('#unGame').classList.toggle('spec', !!sp);
  unSet($('#unSpecC'), sp ? unSpecHtml(sp, u) : '');
  unSet($('#unOverC'), s.phase === 'over' ? unOver() : '');
  const lcAny = (u.lc || []).find((x) => x.pid === s.you);
  let lcH = '';
  if (lcAny) {
    const caps = lcAny.caps; const selC = (c) => UN.dsel.filter((i) => (hand.find((x) => x.id === i) || { f: {} }).f.c === c).length; const cnt = (c) => hand.filter((x) => x.f.c === c).length;
    const chk = dumpMode && UN.dsel.length ? unLcCheck(u, lcAny) : null;
    lcH = `<div class="unLc ${dumpMode ? 'on' : ''}"><div class="h">⏳ LAST CHANCE <b>${lcAny.done}/${lcAny.need}</b> dibuang · sisa <b>${lcAny.left}</b> giliran <span class="bar"><i style="width:${Math.min(100, lcAny.done / lcAny.need * 100)}%"></i></span></div>
      <div class="r">Buang ≥${lcAny.need} kartu dalam 5 giliranmu = <b>MENANG</b>, gagal = tersingkir. Tiap giliran pilih kartu sebanyak-banyaknya. Syarat: ada satu kartu yang cocok dengan meja untuk memulai; kartu <b>satu warna bebas angka</b>, pindah warna lewat kartu <b>berangka/simbol sama</b>; <b>Wild = joker</b> (boleh di mana saja). <b>Batas tiap warna berubah tiap giliran</b>. Tanpa efek kartu, 7 dan 0 tidak berlaku untukmu.</div>
      ${caps ? `<div class="cols">${[...ULIGHT, 'W'].map((c) => `<span class="cap" style="--c:${c === 'W' ? '#9a9a9a' : UC[c]}"><i></i>${c === 'W' ? 'Wild' : UCN[c]} <b>${dumpMode ? selC(c) + '/' : 'maks '}${caps[c] || 0}</b>${!caps[c] ? '<em>tidak boleh</em>' : ''}<small>punya ${cnt(c)}</small></span>`).join('')}${myTurn && !u.pending ? `<button class="ub ${dumpMode ? 'go' : ''}" id="unLcMode">${dumpMode ? 'Mode Buang' : 'Mode biasa'} ⇄</button>` : ''}</div>${chk ? `<div class="r" style="color:${chk.ok ? '#8be28b' : '#ffb37a'}">${chk.ok ? '✔ Rangkaian sah: ' + UN.dsel.length + ' kartu' : '✖ ' + chk.msg}</div>` : ''}` : '<div class="r">Menunggu gilirmu…</div>'}</div>`;
  }
  unSet($('#unLcC'), lcH);
  let chH = '';
  if (aw && aw.type === 'chal' && unPl(aw.by) && unPl(aw.target)) {
    const by = unPl(aw.by), tg = unPl(aw.target);
    const head = `<div class="unChalH"><span>${esc(by.name)}</span><i>⚔</i><span>${esc(tg.name)}</span></div>`;
    if (aw.stage === 'pick') chH = `<div class="unChal">${head}<div class="unChalS">${chalPick ? 'Pilih 1 kartu di tanganmu. Lawan harus menebaknya dari 3 pilihan.' : `${esc(by.name)} sedang memilih kartu rahasia…`}</div><div class="unChalQ">${cardBack()}<b>?</b></div></div>`;
    else if (aw.stage === 'give') chH = `<div class="unChal">${head}<div class="unChalS">${chalMe ? `Tebakanmu benar! Ketuk ${aw.n} kartu di tanganmu untuk dihibahkan ke ${esc(by.name)}.` : `${esc(tg.name)} menebak benar dan sedang memilih ${aw.n} kartu untuk dihibahkan ke ${esc(by.name)}…`}</div></div>`;
    else chH = `<div class="unChal">${head}<div class="unChalS">${chalMe ? `Tebak! Kartu rahasia ${esc(by.name)} yang mana?` : `${esc(tg.name)} sedang menebak…`}</div><div class="unChalO">${aw.opts.map((f, i) => `<button class="unOpt" data-opt="${i}" ${chalMe ? '' : 'disabled'}>${card(f, { nm: true })}</button>`).join('')}</div></div>`;
  }
  unSet($('#unChalC'), chH);
  // papan kartu terlarang
  let bnH = '';
  if (u.bans && u.bans.length) {
    bnH = `<div class="unBan"><div class="h">🚫 DILARANG <b>${u.bans.length}</b></div><div class="g">${u.bans.map((b) => { const imm = (b.ex || []).includes(s.you); const who = unPl(b.by); const tt = `${who ? who.name : ''}${(b.ex || []).length ? ' · kebal: ' + b.ex.map((i) => (unPl(i) || {}).name).join(', ') : ''}`; const f = b.k === 'val' ? unBanFace(b.v, b.cc) : { c: b.c, v: 'BN' }; return `<div class="it ${imm ? 'imm' : ''}" title="${esc(tt)}">${unXCard(f, 52)}<em>${b.k === 'val' ? 'hanya ' + UCN[b.cc || 'R'].toLowerCase() : 'semua ' + UCN[b.c].toLowerCase()}</em>${imm ? '<u>🛡 kebal</u>' : ''}</div>`; }).join('')}</div></div>`;
  }
  unSet($('#unBanC'), bnH);
  if (aw && aw.type === 'ban' && aw.pid === s.you) { if (!UN.banM) unBanPick(aw); } else if (UN.banM) { UN.banM.remove(); UN.banM = null; UN.pick = null; }
  if (aw && aw.type === 'roulette' && aw.pid === s.you && !UN.pick) unPickColor('Roulette Warna! Pilih warna. Kamu akan mengambil kartu sampai dapat warna itu.', (c) => socket.emit('u', { a: 'color', color: c }));
  if (s.phase === 'over' && !UN.over) { UN.over = true; setTimeout(() => confetti(5000, 1.5), 900); }
  if (s.phase !== 'over') UN.over = false;
}
function unOver() {
  const s = state; const u = s.u; const w = unPl(u.winnerId);
  const rank = (u.rank || []).filter((id) => unPl(id));
  s.players.forEach((p) => { if (!rank.includes(p.id)) rank.push(p.id); });
  const medal = ['🥇', '🥈', '🥉'];
  const rows = rank.map((id, i) => { const p = unPl(id); return `<tr class="${p.id === s.you ? 'me' : ''}"><td>${medal[i] || i + 1 + '.'} ${esc(p.name)}</td><td>${p.gone ? 'keluar' : i === rank.length - 1 && rank.length > 1 && !p.elim ? 'kalah' : p.elim ? 'tersingkir' : 'selesai'}</td><td>🏆 ${s.wins[p.id] || 0}</td></tr>`; }).join('');
  const myPlace = rank.indexOf(s.you) + 1;
  return `<div class="unOver"><div class="unc"><div class="unCrown">👑</div><div class="unWin">${w ? esc(w.name) : '?'} JUARA 1!</div>${myPlace === 1 ? '<div>Kamu menghabiskan kartu paling dulu. Hebat!</div>' : `<div>Kamu di urutan ${myPlace}.</div>`}<table><tr><th>Urutan</th><th>Status</th><th>Menang</th></tr>${rows}</table><div class="unBtns">${s.you === s.hostId ? '<button class="ub go" id="unAgain">Main lagi</button>' : '<span class="unNote">Menunggu host…</span>'}<button class="ub" id="unQuit2">Keluar</button></div></div></div>`;
}

// ---------- pilihan ----------
function unModal(html) {
  document.querySelectorAll('.unModal').forEach((m) => m.remove());
  const m = document.createElement('div'); m.className = 'unModal'; m.innerHTML = `<div class="box">${html}</div>`; document.body.appendChild(m); return m;
}
function unPickColor(title, cb, cancel) {
  const pal0 = state.u.side === 'd' ? UDARK : ULIGHT; const pal = state.u.okCols ? pal0.filter((c) => state.u.okCols.includes(c)) : pal0; // warna kena BAN disembunyikan
  UN.pick = true;
  const m = unModal(`<h3 style="color:#ffe14a">${title}</h3><div class="unCols">${pal.map((c) => `<button data-c="${c}" style="--c:${UC[c]}">${UCN[c]}</button>`).join('')}</div>${cancel ? '<div style="text-align:center;margin-top:12px"><button class="ub" data-x="1">Batal</button></div>' : ''}`);
  m.onclick = (e) => { if (e.target.dataset.x) { UN.pick = null; m.remove(); return renderUno(); } const c = e.target.dataset.c; if (c) { UN.pick = null; m.remove(); cb(c); } };
}
const WILDBAN = new Set(['WR4', 'W6', 'W10', 'W20', 'W50', 'RO', 'AL', 'BM', 'CH', 'ES', 'RB', 'GX', 'IM']);
const unXCard = (f, w) => `<div class="xcard" style="--w:${w}px">${card(f, { nm: true, style: `--w:${w}px` })}</div>`;
const unBanFace = (v, cc) => ({ c: WILDBAN.has(v) ? 'W' : (cc || 'R'), v });
function unBanPick(aw) {
  UN.pick = true;
  const h = { dead: false, m: null, remove() { this.dead = true; if (this.m) this.m.remove(); } }; UN.banM = h;
  setTimeout(() => { if (!h.dead) build(); }, 2300); // tunggu sinematik BAN CARD selesai
  function build() {
    let body;
    if (aw.kind === 'val') {
      const vals = aw.vals || []; const cc = aw.cc || 'R';
      const cols = vals.filter((v) => !WILDBAN.has(v)); const wl = vals.filter((v) => WILDBAN.has(v));
      body = `<div class="unBanCards">${cols.map((v) => `<button class="bc" data-v="${v}">${card({ c: cc, v }, { nm: true, style: '--w:62px' })}</button>`).join('')}</div>${wl.length ? `<div class="unBanSep">Kartu Wild / spesial</div><div class="unBanCards">${wl.map((v) => `<button class="bc" data-v="${v}">${card({ c: 'W', v }, { nm: true, style: '--w:62px' })}</button>`).join('')}</div>` : ''}`;
    } else body = `<div class="unCols">${(aw.cols || []).map((c) => `<button data-c="${c}" style="--c:${UC[c]}">${UCN[c]}</button>`).join('')}</div>`;
    const m = unModal(`<h3 style="color:#ff5a4a">🚫 BAN CARD</h3><div style="text-align:center;margin:-4px 0 10px;color:#ffd0c8;font-size:13px">${aw.kind === 'val' ? `Ketuk kartu ${UCN[aw.cc || 'R'].toUpperCase()} yang mau DILARANG untuk semua pemain sampai game berakhir. Hanya berlaku untuk warna ${UCN[aw.cc || 'R'].toLowerCase()}.` : 'Pilih warna yang DILARANG untuk semua pemain sampai game berakhir. Kartu Wild tidak terpengaruh.'}</div>${body}`);
    h.m = m;
    m.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const pick = b.dataset.v || b.dataset.c; if (!pick) return; UN.banM = null; UN.pick = null; m.remove(); socket.emit('u', { a: 'ban', pick }); };
  }
}
function unPickTarget(cb, title) {
  UN.pick = true;
  const others = state.players.filter((p) => p.id !== state.you && !p.elim && !p.gone && !p.place && (title || !(state.u.lc || []).some((x) => x.pid === p.id)));
  const m = unModal(`<h3 style="color:#ffe14a">${title || 'Tukar tangan dengan siapa?'}</h3><div class="unTg">${others.map((p) => `<button class="ub" data-t="${p.id}">${avatar(p.color, 0).replace('<svg', '<svg style="width:26px;height:34px"')}<span>${esc(p.name)} · ${p.n} kartu</span></button>`).join('')}<button class="ub" data-x="1">Batal</button></div>`);
  m.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; UN.pick = null; m.remove(); if (b.dataset.t) cb(b.dataset.t); };
}
function unSend() {
  const u = state.u; const cards = UN.sel.map((id) => u.hand.find((c) => c.id === id)); if (!cards.length) return;
  const last = cards[cards.length - 1]; const ids = [...UN.sel];
  const go = (extra) => { UN.rects = { t: Date.now(), r: ids.map((id) => { const el = UN.els.get(id); const r = el && el.getBoundingClientRect(); return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; }) }; UN.sel = []; socket.emit('u', { a: 'play', ids, ...extra }); };
  if (last.f.c === 'W' && last.f.v !== 'RO' && !UKEEP.has(last.f.v)) return unPickColor('Pilih warna berikutnya', (c) => go({ color: c }), true);
  if (last.f.v === '7' && cards.some((c) => c.sw) && u.hand.length > cards.length && !(u.lc || []).some((x) => x.pid === state.you) && state.players.some((p) => p.id !== state.you && !p.elim && !p.gone && !p.place && !(u.lc || []).some((x) => x.pid === p.id))) return unPickTarget((t) => go({ target: t }));
  if (last.f.v === 'CH' && u.cfg.il && u.hand.length > cards.length) return unPickTarget((t) => go({ target: t }), '⚔ Tantang siapa?');
  go({});
}
const unDumpRoom = (c, caps) => !!caps && (c.f.c in caps) && (caps[c.f.c] || 0) > UN.dsel.filter((i) => ((state.u.hand.find((x) => x.id === i) || { f: {} }).f.c) === c.f.c).length;
function unLcCheck(u, lc) { // cek pilihan buangan (cermin validasi server)
  const sel = UN.dsel.map((i) => u.hand.find((c) => c.id === i)).filter(Boolean);
  for (const c of [...ULIGHT, 'W']) { const n = sel.filter((x) => x.f.c === c).length; if (n > ((lc.caps || {})[c] || 0)) return { ok: false, msg: `${c === 'W' ? 'Wild' : UCN[c]} melebihi batas (${(lc.caps || {})[c] || 0})` }; }
  const ord = LCS.lcOrder(sel, (it) => it.ok);
  return ord ? { ok: true } : { ok: false, msg: 'belum bisa dirangkai: perlu kartu pembuka yang cocok dengan meja, dan pindah warna harus lewat angka sama' };
}
function unClickCard(id) {
  const u = state.u; const c = u.hand.find((x) => x.id === id); if (!c) return;
  if (UN.bb !== undefined && state.phase === 'play' && u.turnId === state.you && !u.await && !u.pending && !u.drawnId && u.hand.length >= 2 && u.hand.every((x) => x.bn) && u.cfg.il) { UN.bb = UN.bb === id ? null : id; tone('click'); return renderUno(); }
  const aw = u.await;
  const lcm = (u.lc || []).find((x) => x.pid === state.you);
  if (lcm && state.phase === 'play' && u.turnId === state.you && !u.await && !u.pending && !u.drawnId && !UN.lcNormal) {
    const i = UN.dsel.indexOf(id);
    if (i >= 0) { UN.dsel.splice(i, 1); tone('click'); return renderUno(); }
    if (!unDumpRoom(c, lcm.caps)) return tone('alarm');
    UN.dsel.push(id); tone('click'); return renderUno();
  }
  if (aw && aw.type === 'chal' && aw.stage === 'give' && aw.pid === state.you) { const k = UN.give.indexOf(id); if (k >= 0) UN.give.splice(k, 1); else if (UN.give.length < aw.n) UN.give.push(id); else return tone('alarm'); tone('click'); return renderUno(); }
  if (aw && aw.type === 'chal' && aw.stage === 'pick' && aw.pid === state.you) { UN.chalSel = UN.chalSel === id ? null : id; tone('click'); return renderUno(); }
  if (state.phase !== 'play' || u.turnId !== state.you || u.await) return;
  const i = UN.sel.indexOf(id);
  if (i >= 0) { UN.sel = UN.sel.slice(0, i); tone('click'); return renderUno(); }
  if (!UN.sel.length) { if (!c.ok) return tone('alarm'); UN.sel = [id]; }
  else {
    const prev = u.hand.find((x) => x.id === UN.sel[UN.sel.length - 1]);
    if (!u.cfg.multi || !unChain(prev.f, c.f) || unSingle(c.f)) return tone('alarm');
    UN.sel.push(id);
  }
  tone('click');
  renderUno();
}
$('#unGame').addEventListener('click', (e) => {
  const cardEl = e.target.closest('#unHand .uc, #unSelRow .uc'); if (cardEl) return unClickCard(+cardEl.dataset.id);
  const db = e.target.closest('.unDorr'); if (db) return socket.emit('u', { a: 'dorr' });
  const op = e.target.closest('[data-opt]'); if (op && !op.disabled) return socket.emit('u', { a: 'chalguess', i: +op.dataset.opt });
  const b = e.target.closest('button, #unDraw'); if (!b) return;
  const id = b.id;
  if (id === 'unDraw' || id === 'unDrawBtn') { const u = state.u; if (state.phase === 'play' && u.turnId === state.you && !u.await && !u.drawnId) socket.emit('u', { a: 'draw' }); }
  if (id === 'unUno' || id === 'unUnoGame') socket.emit('u', { a: 'uno' });
  if (id === 'unTake') socket.emit('u', { a: 'draw' });
  if (id === 'unPass') socket.emit('u', { a: 'pass' });
  if (id === 'unBB') { const u = state.u; socket.emit('u', { a: 'banbreak', id: UN.bb || (u.hand[0] || {}).id }); UN.bb = null; }
  if (id === 'unPlay') unSend();
  if (id === 'unDump' && UN.dsel.length) { const ids = [...UN.dsel]; UN.dsel = []; socket.emit('u', { a: 'dump', ids }); }
  if (id === 'unDClear') { UN.dsel = []; renderUno(); }
  if (id === 'unDAuto') { const u = state.u; const lc = (u.lc || []).find((x) => x.pid === state.you); if (lc && lc.caps) { UN.dsel = LCS.lcBest(u.hand, lc.caps, (it) => it.ok).map((x) => x.id); tone('click'); renderUno(); } }
  if (id === 'unLcMode') { UN.lcNormal = !UN.lcNormal; UN.sel = []; UN.dsel = []; renderUno(); }
  if (id === 'unGiveGo') { socket.emit('u', { a: 'chalgive', ids: UN.give }); UN.give = []; }
  if (id === 'unChalGo' && UN.chalSel) { socket.emit('u', { a: 'chalpick', id: UN.chalSel }); UN.chalSel = null; }
  if (id === 'unClear') { UN.sel = []; renderUno(); }
  if (id === 'unSpecTgl') { UN.specHide = !UN.specHide; try { localStorage.setItem('unSpecHide', UN.specHide ? '1' : '0'); } catch (_) {} const e2 = $('#unSpecC'); if (e2) e2._h = null; return renderUno(); }
  if (id === 'unHelp2') showHelp('uno');
  if (id === 'unQuit' || id === 'unQuit2') $('#wlLeaveHidden').click();
  if (id === 'unAgain') socket.emit('again');
});
socket.on('uerr', (m) => { (typeof showToast === 'function' ? showToast(m) : console.log(m)); tone('alarm'); });
setInterval(() => {
  if (!state || state.game !== 'uno' || state.phase === 'lobby') return;
  const left = deadline ? Math.max(0, (deadline - Date.now()) / 1000) : 0;
  const t = $('#unTimer'); if (t) t.textContent = `⏱ ${Math.ceil(left)}s`;
  const bar = $('#unBarI'); if (bar) { bar.style.width = Math.min(100, (left / state.settings.turnTime) * 100) + '%'; bar.classList.toggle('low', left < 6); }
}, 250);

// ---------- efek ----------
const unRect = (el) => { const r = el ? el.getBoundingClientRect() : null; return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height } : { x: innerWidth / 2, y: innerHeight / 2, w: 0, h: 0 }; };
const unPos = (pid) => unRect(pid === state.you ? document.querySelector('#unHand') : document.querySelector(`.unSeat[data-pid="${pid}"] .sprite`) || document.querySelector(`.unSeat[data-pid="${pid}"]`));
const unCenter = () => unRect(document.querySelector('#unDisc'));
const unDrawPos = () => unRect(document.querySelector('#unDraw'));
const unAdd = (d, ms) => { document.body.appendChild(d); if (ms) setTimeout(() => d.remove(), ms); return d; };
function unLayer(css, ms) { const d = document.createElement('div'); d.className = 'ufx'; d.style.cssText = css; return unAdd(d, ms); }
function unArc(html, from, to, o = {}) {
  const w = o.w || 80; const d = document.createElement('div'); d.className = 'ufx';
  d.style.cssText = `left:${from.x - w / 2}px;top:${from.y - w * 0.75}px`; d.innerHTML = html;
  const c = d.firstElementChild; if (c) c.style.setProperty('--w', w + 'px');
  const dx = to.x - from.x, dy = to.y - from.y; const lift = o.lift != null ? o.lift : -Math.min(150, Math.hypot(dx, dy) * 0.3);
  document.body.appendChild(d);
  const an = d.animate([
    { transform: `translate(0,0) rotate(${o.r0 || 0}deg) scale(${o.s0 || 0.7})`, opacity: 0 },
    { transform: `translate(${dx * 0.5}px,${dy * 0.5 + lift}px) rotate(${(o.r || 0) * 0.5}deg) scale(${o.sm || 1.2})`, opacity: 1, offset: 0.45 },
    { transform: `translate(${dx}px,${dy}px) rotate(${o.r || 0}deg) scale(${o.s1 || 1})`, opacity: o.fade ? 0.9 : 1 }],
  { duration: o.ms || 460, delay: o.delay || 0, easing: 'cubic-bezier(.25,.75,.35,1)', fill: 'both' });
  an.onfinish = () => { d.remove(); if (o.land) o.land(); };
  return d;
}
function unSparks(at, cols, n = 14, dist = 120, ms = 700) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.4, r = dist * (0.5 + Math.random() * 0.5), s = 5 + Math.random() * 7;
    const d = unLayer(`left:${at.x}px;top:${at.y}px;width:${s}px;height:${s}px;background:${cols[i % cols.length]};border-radius:${i % 3 ? '50%' : '2px'}`, ms + 80);
    d.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r + 24}px) scale(.2) rotate(240deg)`, opacity: 0 }], { duration: ms * (0.7 + Math.random() * 0.4), easing: 'cubic-bezier(.1,.7,.3,1)', fill: 'forwards' });
  }
}
function unRingAt(at, c, size = 260, n = 2, w = 5) {
  for (let i = 0; i < n; i++) {
    const d = unLayer(`left:${at.x}px;top:${at.y}px;width:40px;height:40px;border:${w}px solid ${c};border-radius:50%`, 900 + i * 120);
    d.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 0.95 }, { transform: `translate(-50%,-50%) scale(${size / 40})`, opacity: 0 }], { duration: 650, delay: i * 110, easing: 'cubic-bezier(.1,.8,.3,1)', fill: 'both' });
  }
}
function unBurst(text, c1, at, size = 190, hold = 900, tc = '#fff') {
  const n = 14, pts = [];
  for (let i = 0; i < n * 2; i++) { const r = i % 2 ? 39 : 50, a = (i / (n * 2)) * Math.PI * 2; pts.push((50 + r * Math.cos(a)).toFixed(1) + ',' + (50 + r * Math.sin(a)).toFixed(1)); }
  const lines = text.split('\n'); const fs = Math.min(24, 118 / Math.max(...lines.map((l) => l.length)) * 1.15);
  const d = unLayer(`left:${at.x - size / 2}px;top:${at.y - size / 2}px;width:${size}px;height:${size}px;z-index:85`, hold + 700);
  d.innerHTML = `<svg viewBox="0 0 100 100" width="100%" height="100%" style="overflow:visible"><polygon points="${pts.join(' ')}" fill="#000" transform="translate(2 3.5)" opacity=".45"/><polygon points="${pts.join(' ')}" fill="${c1}" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/><polygon points="${pts.slice(0, 40).join(' ')}" fill="none"/>${lines.map((l, i) => `<text x="50" y="${50 + (i - (lines.length - 1) / 2) * fs * 1.05 + fs * 0.35}" text-anchor="middle" font-family="Arial Black,Impact,sans-serif" font-weight="900" font-size="${fs}" fill="${tc}" stroke="#000" stroke-width="${fs * 0.2}" paint-order="stroke" stroke-linejoin="round">${esc(l)}</text>`).join('')}</svg>`;
  const r0 = (Math.random() - 0.5) * 16;
  d.animate([{ transform: `scale(0) rotate(${r0 - 40}deg)`, opacity: 0 }, { transform: `scale(1.22) rotate(${r0}deg)`, opacity: 1, offset: 0.18 }, { transform: `scale(.97) rotate(${r0}deg)`, offset: 0.3 }, { transform: `scale(1.03) rotate(${r0}deg)`, offset: 0.6 }, { transform: `scale(1) rotate(${r0}deg)`, opacity: 1, offset: 0.85 }, { transform: `scale(1.35) rotate(${r0 + 6}deg)`, opacity: 0 }], { duration: hold + 600, fill: 'forwards' });
}
function unTag(text, c, at, s = 40) { // teks pendek melayang, hanya untuk info angka
  const d = unLayer(`left:${at.x}px;top:${at.y}px;font:900 ${s}px 'Arial Black',Impact,sans-serif;color:${c};-webkit-text-stroke:${s * 0.09}px #000;paint-order:stroke fill;white-space:nowrap;z-index:84`, 1300); d.textContent = text;
  d.animate([{ transform: 'translate(-50%,-30%) scale(.3)', opacity: 0 }, { transform: 'translate(-50%,-90%) scale(1.15)', opacity: 1, offset: 0.25 }, { transform: 'translate(-50%,-170%) scale(1)', opacity: 0 }], { duration: 1200, easing: 'ease-out', fill: 'forwards' });
}
function unFlash(c, a = 0.4) { const d = unLayer(`inset:0;background:${c};z-index:59`, 600); d.animate([{ opacity: a }, { opacity: 0 }], { duration: 520, fill: 'forwards' }); }
function unShake(p = 1, ms = 420) {
  const g = $('#unGame'); if (!g) return; const k = [];
  for (let i = 0; i < 9; i++) { const f = 1 - i / 9; k.push({ transform: `translate(${(Math.random() - 0.5) * 22 * p * f}px,${(Math.random() - 0.5) * 16 * p * f}px)` }); }
  k.push({ transform: 'none' }); g.animate(k, { duration: ms });
}
function unSeatHit(pid, c) {
  const el = pid === state.you ? document.querySelector('#unHand') : document.querySelector(`.unSeat[data-pid="${pid}"] .sprite`); if (!el) return;
  el.animate([{ transform: 'none' }, { transform: 'translate(-12px,3px) rotate(-4deg)', offset: 0.15 }, { transform: 'translate(10px,-3px) rotate(3deg)', offset: 0.3 }, { transform: 'translate(-6px,2px)', offset: 0.5 }, { transform: 'translate(3px,0)', offset: 0.7 }, { transform: 'none' }], { duration: 560 });
  const at = unRect(el); unRingAt(at, c, 170, 1, 4);
}
function unVignette(c, ms = 900, a = 0.9) {
  const d = unLayer(`inset:0;z-index:58;box-shadow:inset 0 0 110px 26px ${c}`, ms + 80);
  d.animate([{ opacity: 0 }, { opacity: a, offset: 0.2 }, { opacity: 0.25, offset: 0.5 }, { opacity: a, offset: 0.75 }, { opacity: 0 }], { duration: ms, fill: 'forwards' });
}
function unSpot(pid, c, ms) {
  const at = unPos(pid);
  const d = unLayer(`inset:0;z-index:57;background:radial-gradient(circle at ${at.x}px ${at.y}px,transparent 0 80px,${c}22 150px,#000a 75%)`, ms + 80);
  d.animate([{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 0.6, offset: 0.5 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], { duration: ms, fill: 'forwards' });
}
function unThud() { const el = $('#unDisc'); if (el) el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.09)', offset: 0.3 }, { transform: 'scale(1)' }], { duration: 260 }); }
const unColHex = (f) => UC[f.c === 'W' ? (state.u.color || 'W') : f.c] || '#fff';
function unStamp(pid, svg, c) {
  const at = unPos(pid); const d = unLayer(`left:${at.x - 45}px;top:${at.y - 45}px;width:90px;height:90px;z-index:84;filter:drop-shadow(0 4px 0 #000a)`, 1200); d.innerHTML = svg;
  d.animate([{ transform: 'scale(2.6) rotate(-25deg)', opacity: 0 }, { transform: 'scale(.9) rotate(4deg)', opacity: 1, offset: 0.25 }, { transform: 'scale(1) rotate(0)', offset: 0.35 }, { transform: 'scale(1)', opacity: 1, offset: 0.8 }, { transform: 'scale(1.3)', opacity: 0 }], { duration: 1100, fill: 'forwards' });
}
const SVG_BAN = '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="#0008" stroke="#e53935" stroke-width="12"/><path d="M22 78L78 22" stroke="#e53935" stroke-width="12" stroke-linecap="round"/></svg>';
function unRevRing(dir) {
  const t = unRect(document.querySelector('.unFelt')); const S = Math.min(t.w, 560) * 0.82;
  const d = unLayer(`left:${t.x - S / 2}px;top:${t.y - S / 2}px;width:${S}px;height:${S}px;z-index:56`, 1400);
  d.style.transform = 'scaleY(.5)';
  d.innerHTML = `<svg viewBox="0 0 100 100" width="100%" height="100%" style="overflow:visible"><g fill="none" stroke="#4fc3f7" stroke-width="7" stroke-linecap="round"><path d="M50 8A42 42 0 0 1 92 50"/><path d="M50 92A42 42 0 0 1 8 50"/></g><path d="M84 36L98 54L78 56Z" fill="#4fc3f7"/><path d="M16 64L2 46L22 44Z" fill="#4fc3f7"/></svg>`;
  const sv = d.firstElementChild; sv.style.filter = 'drop-shadow(0 0 6px #4fc3f7)';
  sv.animate([{ transform: 'rotate(0)', opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: `rotate(${dir * 330}deg)`, opacity: 1, offset: 0.7 }, { transform: `rotate(${dir * 420}deg)`, opacity: 0 }], { duration: 1200, easing: 'cubic-bezier(.3,.6,.3,1)', fill: 'forwards' });
}

// ---------- menangis: air mata + emoji untuk yang kena denda / dilewati / dibalik ----------
UN.cryAt = {};
function unCry(pid, emo = '😭') {
  const now = Date.now(); if (UN.cryAt[pid] && now - UN.cryAt[pid] < 1600) return; UN.cryAt[pid] = now;
  const me = pid === state.you; const sp = me ? null : document.querySelector(`.unSeat[data-pid="${pid}"] .sprite`);
  let cx, top, h, eyeY, dx; let wob = null;
  if (sp) {
    const sv = sp.querySelector('svg') || sp; const r = sv.getBoundingClientRect(); cx = r.left + r.width / 2; top = r.top; h = r.height; wob = sp;
  } else {
    const sk = (state.skinIds && state.skinIds[state.you]) | 0; h = 110; cx = innerWidth / 2; top = innerHeight - 270;
    const f = document.createElement('img'); f.className = 'cryFace'; f.src = `skins/s${sk}.webp`; f.style.cssText = `left:${cx}px;top:${top + h / 2}px;height:${h}px;width:auto`; document.body.appendChild(f);
    f.animate([{ transform: 'translate(-50%,-30%) scale(.4)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1.1)', opacity: 1, offset: 0.12 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: 0.85 }, { transform: 'translate(-50%,-60%) scale(1)', opacity: 0 }], { duration: 2300, fill: 'forwards' });
    setTimeout(() => f.remove(), 2400); wob = f;
  }
  eyeY = top + h * 0.395; dx = h * 0.087;
  [-1, 1].forEach((side) => {
    for (let k = 0; k < 4; k++) {
      const d = document.createElement('i'); d.className = 'cryDrop'; d.style.left = (cx + side * dx) + 'px'; d.style.top = eyeY + 'px'; document.body.appendChild(d);
      const fall = h * 0.4 + Math.random() * 10, dr = side * (6 + Math.random() * 8);
      d.animate([{ transform: 'translate(0,0) scale(.5)', opacity: 0 }, { transform: 'translate(0,2px) scale(1)', opacity: 1, offset: 0.15 }, { transform: `translate(${dr}px,${fall}px) scale(.9)`, opacity: 0 }], { duration: 950, delay: k * 230, iterations: 2, easing: 'cubic-bezier(.4,0,.9,.6)', fill: 'both' });
      setTimeout(() => d.remove(), 2800);
    }
  });
  const e = document.createElement('div'); e.className = 'cryEmo'; e.textContent = emo; e.style.left = cx + 'px'; e.style.top = (top - 4) + 'px'; document.body.appendChild(e);
  e.animate([{ transform: 'translate(-50%,-10%) scale(.2) rotate(-20deg)', opacity: 0 }, { transform: 'translate(-50%,-70%) scale(1.3) rotate(8deg)', opacity: 1, offset: 0.2 }, { transform: 'translate(-50%,-85%) scale(1) rotate(-6deg)', opacity: 1, offset: 0.5 }, { transform: 'translate(-50%,-100%) scale(1.05) rotate(6deg)', opacity: 1, offset: 0.8 }, { transform: 'translate(-50%,-130%) scale(.9)', opacity: 0 }], { duration: 2100, fill: 'forwards' });
  setTimeout(() => e.remove(), 2200);
  if (wob) wob.animate([{ transform: 'none' }, { transform: 'rotate(-5deg) translateY(3px)' }, { transform: 'rotate(4deg) translateY(1px)' }, { transform: 'rotate(-3deg) translateY(3px)' }, { transform: 'none' }], { duration: 520, iterations: 3 });
}
function unFx(e) {
  const k = e.type.slice(3);
  switch (k) {
    case 'deal': {
      tone('shuffle'); const from = unDrawPos(); const ps = state.players.filter((p) => !p.gone);
      ps.forEach((p, i) => { for (let j = 0; j < 3; j++) unArc(cardBack(), from, unPos(p.id), { w: 56, ms: 380, delay: i * 130 + j * 70, lift: -40, r: (j - 1) * 14, fade: true }); });
      const dr = $('#unDraw'); if (dr) dr.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-5deg) scale(1.05)' }, { transform: 'rotate(4deg)' }, { transform: 'rotate(0)' }], { duration: 500 });
      break;
    }
    case 'play': {
      const to = unCenter(); const mine = e.pid === state.you && UN.rects && Date.now() - UN.rects.t < 4000 ? UN.rects.r : null;
      const fromD = unPos(e.pid);
      e.cards.forEach((c, i) => {
        const from = mine && mine[i] ? mine[i] : { x: fromD.x + (i - e.cards.length / 2) * 14, y: fromD.y };
        const last = i === e.cards.length - 1; const col = unColHex(c.f);
        unArc(card(c.f, { nm: c.nm }), from, { x: to.x + (i - (e.cards.length - 1) / 2) * 5, y: to.y }, { w: 86, ms: 430, delay: i * 120, r: (i - e.cards.length / 2) * 9 + (Math.random() * 14 - 7), s0: 0.8, sm: 1.25, land: () => { tone('card'); unThud(); unRingAt(to, col, last ? 190 : 120, 1, 4); unSparks(to, [col, '#fff'], last ? 12 : 6, last ? 110 : 70, 520); } });
      });
      if (typeof unPlayIl === 'function') unPlayIl(e);
      if (e.cards.length > 1) setTimeout(() => unTag(`×${e.cards.length}`, '#7be08e', { x: to.x, y: to.y - 20 }, 38), 150 + e.cards.length * 100);
      break;
    }
    case 'draw': {
      const from = unDrawPos(), to = unPos(e.pid); const n = Math.min(e.n, 6);
      for (let i = 0; i < n; i++) unArc(cardBack(), from, to, { w: 72, ms: 420, delay: i * 85, r: 12 + i * 3, lift: -50, land: () => { tone('shuffle'); } });
      if (e.n >= 3) setTimeout(() => unTag(`+${e.n}`, '#ff6a5a', to, 30 + Math.min(e.n, 10) * 2), 200);
      break;
    }
    case 'pen': { unCry(e.pid, '😭'); if (e.n) { const at = unPos(e.pid); setTimeout(() => unSeatHit(e.pid, '#ff4a3a'), 250); if (e.n >= 4) { unFlash('#ff2a1a', 0.18); tone('alarm'); } if (e.n >= 8) unShake(1, 500); } break; }
    case 'stack': { const pe = document.querySelector('.unPend'); if (pe) pe.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.5)', offset: 0.3 }, { transform: 'scale(1)' }], { duration: 400 }); unRingAt(unCenter(), '#ff8a3a', 230, 2, 5); tone('point'); break; }
    case 'rev': unRevRing(e.dir === 1 ? 1 : -1); tone('throw'); if (e.pid) setTimeout(() => unCry(e.pid, '😢'), 400); break;
    case 'skip': {
      if (e.all) { state.players.filter((p) => p.id !== state.you).forEach((p, i) => setTimeout(() => unStamp(p.id, SVG_BAN), i * 90)); state.players.filter((p) => p.id !== e.by && !p.elim && !p.gone && !p.place).forEach((p, i) => setTimeout(() => unCry(p.id, '😢'), 250 + i * 120)); }
      else { unStamp(e.pid, SVG_BAN); setTimeout(() => unCry(e.pid, '😢'), 250); }
      tone('accuse'); break;
    }
    case 'flip': {
      const c = unRect(document.querySelector('.unFelt'));
      const wipe = unLayer(`inset:0;z-index:58;background:radial-gradient(circle at ${c.x}px ${c.y}px,${e.side === 'd' ? '#5b1d8a' : '#f6b821'} 0,${e.side === 'd' ? '#2a0b44' : '#ffd9602a'} 55%,transparent 70%)`, 1300);
      wipe.animate([{ opacity: 0.85, clipPath: `circle(0% at ${c.x}px ${c.y}px)` }, { opacity: 0.85, clipPath: `circle(150% at ${c.x}px ${c.y}px)`, offset: 0.6 }, { opacity: 0, clipPath: `circle(150% at ${c.x}px ${c.y}px)` }], { duration: 1200, fill: 'forwards' });
      const big = document.createElement('div'); big.className = 'ufx'; big.style.cssText = `left:${c.x - 80}px;top:${c.y - 120}px;z-index:84`; big.innerHTML = cardBack({}); big.firstElementChild.style.setProperty('--w', '160px'); unAdd(big, 1200);
      big.animate([{ transform: 'rotateY(0) scale(.5)', opacity: 0 }, { transform: 'rotateY(540deg) scale(1.3)', opacity: 1, offset: 0.55 }, { transform: 'rotateY(720deg) scale(1)', opacity: 1, offset: 0.8 }, { transform: 'rotateY(720deg) scale(1.6)', opacity: 0 }], { duration: 1150, fill: 'forwards' });
      unRingAt(c, e.side === 'd' ? '#c77dff' : '#ffe14a', 520, 3, 6); tone('sonar'); setTimeout(() => tone('point'), 450); break;
    }
    case 'uno': case 'fin': case 'unosafe': case 'unogame': case 'dorr': unFxUno(Object.assign({ k }, e)); break;
    case 'swap': {
      const a = unPos(e.a), b = unPos(e.b);
      for (let i = 0; i < 4; i++) { unArc(cardBack(), a, b, { w: 54, ms: 520, delay: i * 90, lift: -90, r: 18, fade: true }); unArc(cardBack(), b, a, { w: 54, ms: 520, delay: i * 90 + 40, lift: 90, r: -18, fade: true }); }
      const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; setTimeout(() => { unRingAt(m, '#c77dff', 200, 2, 5); unTag('⇄', '#c77dff', m, 60); }, 250); tone('s_eye'); break;
    }
    case 'pass0': {
      const ps = state.players.filter((p) => !p.elim && !p.gone && !p.place); const dir = state.u.dir;
      ps.forEach((p, i) => { const q = ps[(i + dir + ps.length) % ps.length]; for (let j = 0; j < 3; j++) unArc(cardBack(), unPos(p.id), unPos(q.id), { w: 50, ms: 560, delay: j * 80, lift: -70, r: 20, fade: true }); });
      unRevRing(dir === 1 ? 1 : -1); tone('s_eye'); break;
    }
    case 'discall': { const from = unPos(e.pid), to = unCenter(); for (let i = 0; i < Math.min(e.n, 7); i++) unArc(cardBack(), from, to, { w: 60, ms: 480, delay: i * 70, r: 40 + i * 25, land: () => { if (i === 0) tone('repair'); } }); setTimeout(() => { unRingAt(to, '#7be08e', 220, 2, 5); unSparks(to, ['#7be08e', '#fff'], 16, 120); }, 300); break; }
    case 'out': { const at = unPos(e.pid); unFlash('#000', 0.35); unSeatHit(e.pid, '#ff3a2a'); unSparks(at, ['#ff3a2a', '#444', '#fff'], 22, 160, 900); unBurst('TERSING-\nKIR!', '#7a1010', at, 170, 900); unShake(1.2, 600); tone('bang'); break; }
    case 'color': { const p = unCenter(); const col = UC[e.c]; unRingAt(p, col, 330, 2, 9); unSparks(p, [col, '#fff'], 16, 140); const d = unLayer(`left:${p.x - 55}px;top:${p.y - 55}px;width:110px;height:110px;border-radius:50%;background:radial-gradient(${col},${col}00 70%);z-index:55`, 900); d.animate([{ transform: 'scale(.3)', opacity: 0.9 }, { transform: 'scale(3.4)', opacity: 0 }], { duration: 850, fill: 'forwards' }); tone('point'); break; }
    case 'place': { const at = unPos(e.pid); unRingAt(at, '#ffe14a', 300, 2, 5); unSparks(at, ['#ffe14a', '#fff', '#7be08e'], 22, 170); unBurst(`JUARA\n${e.place}!`, e.place === 1 ? '#f2a900' : '#3f8fd9', { x: at.x, y: at.y - 30 }, 190, 1100); if (e.pid === state.you) confetti(1800, 0.8); tone('subok'); break; }
    case 'win': tone('subok'); if (e.pid === state.you) confetti(3000, 1); break;
    default: if (typeof unFxIl === 'function') unFxIl(k, e);
  }
}

/* ===== UNO / DORR / UNO GAME ===== */
function unTracer(a, b) {
  const len = Math.hypot(b.x - a.x, b.y - a.y), ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
  const d = unLayer(`left:${a.x}px;top:${a.y}px;width:${len}px;height:7px;margin-top:-3px;transform-origin:0 50%;transform:rotate(${ang}deg);background:linear-gradient(90deg,#fff0,#fff 55%,#ffd54a);z-index:83;border-radius:4px`, 500);
  d.firstChild; d.animate([{ clipPath: 'inset(0 100% 0 0)', opacity: 1 }, { clipPath: 'inset(0 0 0 0)', opacity: 1, offset: 0.4 }, { clipPath: 'inset(0 0 0 100%)', opacity: 0 }], { duration: 330, fill: 'forwards' });
}
function unMuzzle(at) {
  const d = unLayer(`left:${at.x - 45}px;top:${at.y - 45}px;width:90px;height:90px;z-index:84`, 400);
  d.innerHTML = '<svg viewBox="0 0 100 100"><polygon points="50,0 60,36 100,50 60,62 50,100 40,62 0,50 40,36" fill="#ffd54a" stroke="#fff" stroke-width="4"/></svg>';
  d.animate([{ transform: 'scale(.2) rotate(0)', opacity: 1 }, { transform: 'scale(1.1) rotate(40deg)', opacity: 1, offset: 0.35 }, { transform: 'scale(1.5) rotate(60deg)', opacity: 0 }], { duration: 320, fill: 'forwards' });
}
function unCrack(at) {
  const NS = 'http://www.w3.org/2000/svg'; const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', `0 0 ${innerWidth} ${innerHeight}`);
  svg.setAttribute('class', 'ufx'); svg.style.cssText = 'inset:0;width:100%;height:100%;z-index:73';
  let p = '';
  for (let i = 0; i < 11; i++) { let a = (i / 11) * Math.PI * 2 + Math.random() * 0.3, x = at.x, y = at.y, dd = `M${x} ${y}`; const len = 70 + Math.random() * 190; for (let l = 0; l < len; l += 30) { a += (Math.random() - 0.5) * 0.7; x += Math.cos(a) * 32; y += Math.sin(a) * 32; dd += `L${x | 0} ${y | 0}`; } p += `<path d="${dd}" fill="none" stroke="#fff" stroke-width="${1.5 + Math.random() * 2}" stroke-linecap="round"/>`; }
  svg.innerHTML = p; unAdd(svg, 1700); svg.animate([{ opacity: 1 }, { opacity: 1, offset: 0.4 }, { opacity: 0 }], { duration: 1600, fill: 'forwards' });
}
function unFxUno(e) {
  const pl = unPl(e.pid), nm = pl ? pl.name : ''; const at = unPos(e.pid);
  switch (e.k) {
    case 'uno':
      unSpot(e.pid, '#ffb04a', 1300); unVignette('#ff9a1a99', 1300, 0.7);
      unRingAt(at, '#ffb04a', 300, 3, 5); unSparks(at, ['#ffd54a', '#ff8a1a', '#fff'], 16, 130);
      unBurst('SISA 1!', '#e8821a', { x: at.x, y: at.y - 30 }, 170, 900);
      tone('alarm'); setTimeout(() => tone('point'), 200); break;
    case 'unosafe':
      unRingAt(at, '#7be08e', 340, 3, 6); unSparks(at, ['#7be08e', '#d6ffe0', '#ffe14a', '#fff'], 26, 190);
      unBurst('UNO!', '#2fb85a', { x: at.x, y: at.y - 30 }, 190, 800); tone('subok'); setTimeout(() => tone('point'), 150); break;
    case 'fin':
      unSpot(e.pid, '#ff3a2a', 2000); unVignette('#ff2a1aaa', 2000, 0.9); unShake(0.8, 500);
      unRingAt(at, '#ffd54a', 420, 3, 6); unSparks(at, ['#ffd54a', '#ff3a2a', '#fff'], 24, 190);
      unBurst('HABIS!', '#d4241a', { x: at.x, y: at.y - 30 }, 220, 1300); setTimeout(() => unTag('DORR dia dulu!', '#ffe14a', { x: innerWidth / 2, y: innerHeight * 0.55 }, 34), 500);
      tone('sonar'); setTimeout(() => tone('alarm'), 350); setTimeout(() => tone('alarm'), 800); break;
    case 'unogame': {
      const c = unCenter();
      unFlash('#fff', 0.5); unRingAt(c, '#ffe14a', 700, 4, 8); unSparks(c, ['#ffe14a', '#fff', '#ff5a4a', '#4fc3f7', '#7be08e'], 40, 330, 1100);
      unBurst('UNO\nGAME!', '#f2a900', { x: innerWidth / 2, y: innerHeight * 0.42 }, Math.min(360, innerWidth * 0.8), 1500, '#fff');
      const cr = unLayer(`left:${at.x - 30}px;top:${at.y - 90}px;font-size:60px;z-index:86`, 1800); cr.textContent = '👑'; cr.animate([{ transform: 'translateY(-160px) scale(.4) rotate(-30deg)', opacity: 0 }, { transform: 'translateY(0) scale(1.3) rotate(8deg)', opacity: 1, offset: 0.4 }, { transform: 'translateY(0) scale(1)', opacity: 1, offset: 0.8 }, { opacity: 0 }], { duration: 1700, fill: 'forwards' });
      unShake(1, 600); confetti(3200, 1.2); tone('subok'); setTimeout(() => tone('point'), 200); setTimeout(() => tone('subok'), 500); break;
    }
    case 'dorr': {
      const from = unPos(e.by);
      unMuzzle(from); unTracer(from, at); tone('bang');
      setTimeout(() => {
        unFlash('#fff', 0.55); unCrack(at); unShake(1.6, 700); unSeatHit(e.pid, '#ff2a1a');
        unRingAt(at, '#ff3a2a', 380, 3, 6); unSparks(at, ['#fff', '#ffd54a', '#ff6a2a', '#ff2a1a'], 26, 210, 800);
        unBurst('DORR!', '#d4241a', { x: at.x, y: at.y - 20 }, 230, 1000); tone('bang'); setTimeout(() => tone('alarm'), 300);
        setTimeout(() => unTag(`+${e.n}`, '#ff6a5a', { x: at.x, y: at.y - 40 }, 44), 500);
      }, 260);
      break;
    }
  }
}
