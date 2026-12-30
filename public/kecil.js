'use strict';
// Si Kecil AwAw - klien. Semua aturan dijalankan server; file ini hanya menggambar dan mengirim aksi.
const KCR = {
  forensic: { i: '🔬', s: 'Ilmuwan Forensik' }, witness: { i: '👁️', s: 'Saksi Mata' }, investigator: { i: '🔎', s: 'Penyelidik' },
  labtech: { i: '🧪', s: 'Teknisi Lab' }, murderer: { i: '🔪', s: 'Pelaku' }, accomplice: { i: '🤝', s: 'Kaki Tangan' }, insideman: { i: '🕶️', s: 'Penyusup' },
};
const KC = { view: 'room', insp: null, sel: { m: null, c: null }, confirm: false, pk: null, pickRound: 0, nClues: 0, nTries: 0, chatN: 0, unread: 0, chatOpen: false, built: false, hunt: null, steal: null, badge: null, labSeen: false, ackd: false, roleShown: false, spin: 0 };
const kEmit = (d) => socket.emit('k', d);
const kPad = (n) => String(n + 1).padStart(2, '0');
const kM = (id) => `kecil/means/${kPad(id)}.webp`;
const kC = (id) => `kecil/clue/${kPad(id)}.webp`;
const kPl = (id) => state.players.find((p) => p.id === id);
const kName = (id) => esc((kPl(id) || {}).name || '?');
const kSide = (role) => KD.ROLES[role].side;
const kcRoster = (n) => {
  const s = state.settings;
  const order = ['investigator', s.labTech ? 'labtech' : 'investigator', 'investigator', s.insideMan ? 'insideman' : 'investigator'];
  const l = ['forensic', 'murderer', 'accomplice', 'witness'];
  for (let i = 4; i < n; i++) l.push(order[i - 4] || 'investigator');
  return l;
};

// ---------- lobi ----------
function kcLobby() {
  const root = $('#kcLobby');
  if (document.activeElement && root.contains(document.activeElement) && document.activeElement.tagName === 'SELECT') return;
  const s = state; const st = s.settings; const host = s.you === s.hostId; const dis = host ? '' : 'disabled';
  const sel = (k, opts, val) => `<select data-kc="${k}" ${dis}>${opts.map(([v, l]) => `<option value="${v}" ${String(v) === String(val) ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  const yn = [[1, 'Aktif'], [0, 'Mati']];
  const roster = kcRoster(Math.max(s.players.length, 4)); const cnt = {};
  roster.forEach((r) => { cnt[r] = (cnt[r] || 0) + 1; });
  const chips = Object.entries(cnt).map(([r, n]) => `<span class="kcChip ${kSide(r)}">${KCR[r].i} ${KD.ROLES[r].n}${n > 1 ? ' ×' + n : ''}</span>`).join('');
  root.innerHTML = `<div class="kcBoxL"><div class="kcTitle">Si Kecil AwAw</div><div class="kcSub">Detektif pembunuhan. Temukan pelaku, alat, dan barang buktinya sebelum ia lolos.</div>
    <button class="kcCode" id="kcCode" title="Salin kode">${s.code}</button>
    <ul class="kcPeople">${s.players.map((p, i) => `<li>${avatar(p.color, i)}<span>${esc(p.name)}${p.id === s.hostId ? ' 👑' : ''}${p.id === s.you ? ' (kamu)' : ''}${p.connected ? '' : ' · putus'}</span></li>`).join('')}</ul>
    <p class="kcNote">Peran untuk ${Math.max(s.players.length, 4)} pemain:</p><div class="kcChips">${chips}</div>
    <div class="kcSet">
      <label>Maks. pemain ${sel('maxPlayers', [4, 5, 6, 7, 8, 9, 10].map((n) => [n, n]), st.maxPlayers)}</label>
      <label>Waktu Murderer memilih ${sel('pickTime', [30, 45, 60, 90].map((n) => [n, n + ' dtk']), st.pickTime)}</label>
      <label>Waktu Forensic memberi petunjuk ${sel('clueTime', [30, 45, 60, 90, 120].map((n) => [n, n + ' dtk']), st.clueTime)}</label>
      <label>Petunjuk per ronde ${sel('perRound', [1, 2, 3].map((n) => [n, n]), st.perRound)}</label>
      <label>Waktu diskusi per ronde ${sel('talkTime', [60, 90, 120, 150, 200, 300].map((n) => [n, n + ' dtk']), st.talkTime)}</label>
      <label>Waktu Murderer menebak Witness ${sel('huntTime', [20, 30, 40, 60].map((n) => [n, n + ' dtk']), st.huntTime)}</label>
      <label>Kartu Accomplice dibuat mirip Murderer ${sel('similar', yn, st.similar)}</label>
      <label>Lab Technician (mulai 6 pemain) ${sel('labTech', yn, st.labTech)}</label>
      <label>Inside Man (mulai 8 pemain) ${sel('insideMan', yn, st.insideMan)}</label>
    </div>
    <div class="kcBtns">${host ? `<button class="primary" id="kcStart" ${s.players.length < 4 ? 'disabled' : ''}>${s.players.length < 4 ? 'Butuh minimal 4 pemain' : 'Mulai game'}</button>` : '<span class="kcNote">Menunggu host memulai…</span>'}<button id="kcHelp">❓ Cara main</button><button id="kcLeave">Keluar</button></div></div>`;
}
$('#kcLobby').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'kcStart') socket.emit('start');
  if (b.id === 'kcLeave') $('#kcLeaveHidden').click();
  if (b.id === 'kcHelp') showHelp('kecil');
  if (b.id === 'kcCode') navigator.clipboard?.writeText(state.code);
});
$('#kcLobby').addEventListener('change', (e) => {
  const k = e.target.dataset.kc; if (!k) return;
  socket.emit('settings', { [k]: e.target.value });
});
socket.on('kerr', (m) => showToast(m));

// ---------- kerangka game ----------
function kcOn(sel, fn) { $('#kcGame').addEventListener('click', (e) => { if (e.target.closest(sel)) fn(e); }); }
const KCV = { room: 760, table: 840, board: 800 };
function kcBuild() {
  KC.built = true;
  $('#kcGame').innerHTML = `
  <header id="kcHead"><span id="kcInfo"></span><span id="kcTimer"></span><button id="kcRoleBtn" class="kcRoleChip"></button><button id="kcChatBtn">💬<i id="kcUnread" hidden></i></button><button id="kcQuit">Keluar</button></header>
  <div id="kcStage" data-v="room">
    <div class="kcLayer kcRoomL"><div class="kcCv room"><img src="kecil/room.webp" alt="" draggable="false">
      <svg class="kcHot" viewBox="0 0 1312 765" preserveAspectRatio="none">
        <ellipse class="hs" data-go="table" cx="656" cy="474" rx="372" ry="122"/><text x="656" y="480" class="hl">Meja barang bukti</text>
        <rect class="hs" data-go="board" x="297" y="72" width="718" height="226" rx="8"/><text x="656" y="196" class="hl">Papan petunjuk</text>
      </svg><div id="kcNewClue" hidden>Petunjuk baru!</div></div></div>
    <div class="kcLayer kcTableL"><div class="kcCv table"><img src="kecil/table.webp" alt="" draggable="false"><div id="kcNotes"></div></div></div>
    <div class="kcLayer kcBoardL"><div class="kcCv board"><img src="kecil/board.webp" alt="" draggable="false"><svg id="kcStr" viewBox="0 0 1312 765" preserveAspectRatio="none"></svg><div id="kcPins"></div></div></div>
    <nav id="kcNav"><button data-go="room">🏚 Ruangan</button><button data-go="table">🗂 Meja</button><button data-go="board">📌 Papan</button></nav>
  </div>
  <div id="kcPanel"></div>
  <aside id="kcSide" hidden><div class="kcSideH"><b>Diskusi</b><button id="kcChatX">✕</button></div><div id="kcChat"></div><form id="kcForm"><input id="kcText" maxlength="140" placeholder="Tulis sesuatu…" autocomplete="off"><button class="primary">Kirim</button></form></aside>
  <div id="kcDark" hidden></div><div id="kcInsp" hidden></div><div id="kcModal" hidden></div><div id="kcFx"></div>`;
  kcFit();
}
function kcFit() {
  const st = $('#kcStage'); if (!st) return;
  const W = st.clientWidth; const H = st.clientHeight; if (!W || !H) return;
  let sr = 1;
  for (const [k, vw] of Object.entries(KCV)) {
    const cv = st.querySelector(`.kcCv.${k}`);
    const s = Math.min(W / vw, H / 765); const w = 1312 * s; const h = 765 * s;
    cv.style.cssText = `width:${w}px;height:${h}px;left:${(W - w) / 2}px;top:${(H - h) / 2}px;--s:${s}`;
    if (k === 'room') sr = s;
  }
  const ox = (W - 1312 * sr) / 2; const oy = (H - 765 * sr) / 2;
  const zoom = (cx, cy, wd) => { const k = Math.max(1.5, Math.min(3, (W * 0.92) / (wd * sr))); return `translate(${W / 2 - k * (ox + cx * sr)}px,${H / 2 - k * (oy + cy * sr)}px) scale(${k})`; };
  st.style.setProperty('--tt', zoom(656, 474, 744));
  st.style.setProperty('--tb', zoom(656, 185, 718));
}
addEventListener('resize', kcFit);

function kcGo(v) {
  if (KC.view === v) return;
  if (KC.insp) kcCloseInsp(true);
  KC.view = v;
  const st = $('#kcStage'); st.dataset.v = v;
  if (v === 'board') { $('#kcNewClue').hidden = true; }
  tone('card');
}
$('#kcGame').addEventListener('click', (e) => {
  const g = e.target.closest('[data-go]');
  if (g && g.closest('#kcStage')) return kcGo(g.dataset.go);
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'kcQuit') return $('#kcLeaveHidden').click();
  if (b.id === 'kcRoleBtn') return kcRoleModal();
  if (b.id === 'kcChatBtn') return kcChatToggle(true);
  if (b.id === 'kcChatX') return kcChatToggle(false);
});
$('#kcGame').addEventListener('submit', (e) => {
  if (e.target.id !== 'kcForm') return;
  e.preventDefault();
  const i = $('#kcText'); const t = i.value.trim(); if (!t) return;
  kEmit({ a: 'chat', text: t }); i.value = '';
});
addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || !state || state.game !== 'kecil') return;
  if (KC.insp) return kcCloseInsp();
  if (!$('#kcModal').hidden) { $('#kcModal').hidden = true; return; }
  kcGo('room');
});

function kcChatToggle(on) {
  KC.chatOpen = on; $('#kcSide').hidden = !on;
  if (on) { KC.unread = 0; kcChat(); const c = $('#kcChat'); c.scrollTop = c.scrollHeight; }
  $('#kcUnread').hidden = true;
}
function kcChat() {
  const K = state.kc; const c = $('#kcChat'); if (!c) return;
  const fresh = K.chat.filter((m) => m.n > KC.chatN);
  if (!KC.chatOpen && fresh.some((m) => m.kind === 'msg' && m.id !== state.you)) { KC.unread += fresh.filter((m) => m.kind === 'msg' && m.id !== state.you).length; const u = $('#kcUnread'); u.hidden = false; u.textContent = KC.unread; }
  KC.chatN = K.chat.length ? K.chat[K.chat.length - 1].n : 0;
  if (!KC.chatOpen) return;
  const atEnd = c.scrollTop + c.clientHeight >= c.scrollHeight - 30;
  c.innerHTML = K.chat.map((m) => (m.kind === 'msg' ? `<div class="m"><b style="color:${m.color}">${esc(m.name)}</b> ${esc(m.text)}</div>` : `<div class="m sys ${m.kind}">${esc(m.text)}</div>`)).join('');
  if (atEnd) c.scrollTop = c.scrollHeight;
  const role = state.kc.role; const can = ['kday', 'kclue', 'ktalk', 'khunt', 'over'].includes(state.phase) && (role !== 'forensic' || state.phase === 'over');
  $('#kcText').disabled = !can; $('#kcText').placeholder = role === 'forensic' && !can ? 'Forensic dilarang bicara' : 'Tulis sesuatu…';
}

// ---------- render utama ----------
function renderKc() {
  const s = state;
  $('#kcLobby').hidden = s.phase !== 'lobby';
  $('#kcGame').hidden = s.phase === 'lobby';
  if (s.phase === 'lobby') { KC.built = false; KC.roleShown = false; KC.ackd = false; KC.nClues = 0; KC.nTries = 0; KC.chatN = 0; KC.view = 'room'; KC.insp = null; return kcLobby(); }
  if (!KC.built) kcBuild();
  const K = s.kc;
  if (s.phase === 'kroles' && !KC.roleShown) { KC.roleShown = true; KC.spin = Date.now(); }
  kcHead(); kcOverlay(); kcNotes(); kcPins(); kcPanel(); kcChat(); kcNew(); kcInspRender();
  if (K.badge === 'stolen' && KC.badge !== 'stolen') { showToast('Police Badge-mu dicuri seseorang! Kamu tidak bisa menuduh lagi.'); tone('s_curse'); }
  KC.badge = K.badge;
  if (K.lab && !KC.labSeen && (K.role === 'labtech')) { KC.labSeen = true; kcLabResult(K.lab); }
  if (!K.lab) KC.labSeen = false;
}
const KPH = { kroles: 'Pembagian peran', knight: 'Malam', kday: 'Pagi', kclue: 'Petunjuk', ktalk: 'Diskusi', khunt: 'Perburuan saksi', over: 'Selesai' };
function kcHead() {
  const s = state; const K = s.kc;
  $('#kcInfo').innerHTML = `<b>${s.code}</b> · Kasus #${String(K.case).padStart(2, '0')}${K.round ? ` · Ronde ${K.round}/${K.rounds}` : ''} · ${KPH[s.phase]}`;
  const r = KD.ROLES[K.role];
  const b = $('#kcRoleBtn'); b.className = 'kcRoleChip ' + r.side; b.textContent = `${KCR[K.role].i} ${r.n}`;
  $('#kcNav').hidden = !['kclue', 'ktalk', 'khunt', 'over', 'kday'].includes(s.phase);
  document.querySelectorAll('#kcNav button').forEach((x) => x.classList.toggle('on', x.dataset.go === KC.view));
}
setInterval(() => {
  if (!state || state.game !== 'kecil') return;
  const t = $('#kcTimer'); if (!t) return;
  const ms = deadline ? Math.max(0, deadline - Date.now()) : 0;
  t.textContent = ms ? `${Math.ceil(ms / 1000)} dtk` : '';
  t.classList.toggle('low', ms > 0 && ms < 10000);
}, 400);

// ---------- nota di meja ----------
const KROWS = { 1: [1], 2: [2], 3: [3], 4: [2, 2], 5: [3, 2], 6: [3, 3], 7: [4, 3], 8: [4, 4], 9: [3, 3, 3] };
const KROWY = { 1: [385], 2: [285, 470], 3: [240, 390, 540] };
function kcSlots(n) {
  const rows = KROWS[n] || [n]; const ys = KROWY[rows.length] || KROWY[3]; const step = n > 6 ? 208 : 236; const out = [];
  rows.forEach((cnt, ri) => { for (let i = 0; i < cnt; i++) out.push({ x: 656 + (i - (cnt - 1) / 2) * step, y: ys[ri] }); });
  return out;
}
const KROT = [-4, 3, -2, 4, -3, 2, 5, -5, 1];
function kcNotes() {
  const K = state.kc; const box = $('#kcNotes'); if (!box) return;
  const ps = state.players.filter((p) => K.cards[p.id] && !p.gone);
  const hide = state.phase === 'kroles' || state.phase === 'knight';
  const key = JSON.stringify([hide, ps.map((p) => [p.id, K.badges[p.id], K.cards[p.id]]), K.tries.map((t) => t.target), KC.insp && KC.insp.key, K.pick && K.pick.done, state.you]);
  if (key === KC.keyN) return; KC.keyN = key;
  if (hide) { box.innerHTML = ''; return; }
  const sl = kcSlots(ps.length); const w = ps.length > 6 ? 176 : 192;
  box.innerHTML = ps.map((p, i) => {
    const c = K.cards[p.id]; const bad = K.tries.filter((t) => t.target === p.id).length;
    const used = K.badges[p.id] === 'used';
    return `<button class="kcNote ${KC.insp && KC.insp.kind === 'note' && KC.insp.key === p.id ? 'lifted' : ''}" data-pid="${p.id}" style="left:${(sl[i].x / 1312) * 100}%;top:${(sl[i].y / 765) * 100}%;width:${(w / 1312) * 100}%;--rot:${KROT[i % 9]}deg"><i class="tape"></i>
      <b class="nm">${esc(p.name)}${p.id === state.you ? ' ★' : ''}</b><span class="bdg ${used ? 'used' : ''}" title="Police Badge">${used ? '✗' : '★'}</span>
      <span class="ic">${c.m.map((id) => `<img src="${kM(id)}" alt="">`).join('')}</span><span class="ic">${c.c.map((id) => `<img src="${kC(id)}" alt="">`).join('')}</span>${bad ? `<em class="stamp">salah ×${bad}</em>` : ''}</button>`;
  }).join('');
}
$('#kcGame').addEventListener('click', (e) => {
  const n = e.target.closest('.kcNote'); if (n) return kcOpenInsp('note', n.dataset.pid, n);
  const p = e.target.closest('.kcPin'); if (p) return kcOpenInsp('clue', p.dataset.i, p);
});

// ---------- petunjuk di papan ----------
const KPINS = [{ x: 405, y: 235 }, { x: 656, y: 225 }, { x: 910, y: 235 }, { x: 400, y: 420 }, { x: 656, y: 430 }, { x: 915, y: 415 }];
const KPROT = [-4, 2, -2, 3, -3, 2];
function kcPins() {
  const K = state.kc; const box = $('#kcPins'); if (!box) return;
  const key = K.clues.length + '|' + (KC.insp && KC.insp.key);
  if (key === KC.keyP) return; KC.keyP = key;
  const fresh = K.clues.length > KC.nClues; const first = KC.nClues === 0 && K.clues.length > 0 && KC.pinInit;
  box.innerHTML = K.clues.map((c, i) => {
    const cat = KD.CATS[c.cat]; const p = KPINS[i];
    return `<button class="kcPin ${fresh && i >= KC.nClues && !first ? 'drop' : ''} ${KC.insp && KC.insp.kind === 'clue' && KC.insp.key === String(i) ? 'lifted' : ''}" data-i="${i}" style="left:${(p.x / 1312) * 100}%;top:${(p.y / 765) * 100}%;--rot:${KPROT[i]}deg;--cc:${cat.c}"><i class="pinhead"></i><small>${cat.n}</small><span>${cat.o[c.idx]}</span></button>`;
  }).join('');
  const pts = KPINS.slice(0, K.clues.length).map((p) => [p.x, p.y - 62]);
  let d = '';
  for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]]; d += `<path d="M${a[0]} ${a[1]} Q${(a[0] + b[0]) / 2} ${(a[1] + b[1]) / 2 + 34} ${b[0]} ${b[1]}" />`; }
  $('#kcStr').innerHTML = d;
  KC.nClues = K.clues.length; KC.pinInit = true;
}
function kcNew() {
  const K = state.kc;
  if (K.clues.length > (KC.seenClues || 0) && KC.view !== 'board' && (KC.seenClues || 0) < K.clues.length && KC.pinInit) { $('#kcNewClue').hidden = false; }
  if (KC.view === 'board') $('#kcNewClue').hidden = true;
  KC.seenClues = K.clues.length;
}

// ---------- inspeksi (nota dan petunjuk) ----------
const KSIG = '<svg class="sig" viewBox="0 0 120 50"><path d="M5 35c10-30 18-30 14-6s10 10 18-4c4-8 8-8 4 2s8 4 18-6c-4 14 8 12 24-6" fill="none" stroke="#1b1b1b" stroke-width="2.2" stroke-linecap="round"/></svg>';
const KKEY = '<svg class="key" viewBox="0 0 64 64"><circle cx="20" cy="20" r="11" fill="none" stroke="#8d8a82" stroke-width="4"/><circle cx="20" cy="20" r="3" fill="#8d8a82"/><path d="M28 28l28 28M44 44l7-7M50 50l6-6" stroke="#8d8a82" stroke-width="5" stroke-linecap="round"/></svg>';
function kcPaperHtml() {
  const K = state.kc; const I = KC.insp; const cs = String(K.case).padStart(2, '0');
  if (I.kind === 'clue') {
    const c = K.clues[+I.key]; if (!c) return '';
    const cat = KD.CATS[c.cat];
    return `<i class="pin"></i><h3>KASUS #${cs}: MISTERI BAR</h3><div class="u"></div><h4>Bukti: ${cat.n}</h4><ul><li>${cat.o[c.idx]}</li></ul><small class="rn">Petunjuk ronde ${c.round}</small>${KSIG}${KKEY}`;
  }
  const p = kPl(I.key); const cd = K.cards[I.key]; if (!p || !cd) return '';
  const mark = K.pick && (K.role === 'forensic' || K.role === 'murderer' || K.role === 'accomplice' || state.phase === 'over') && K.pick.done;
  const it = (t, id) => { const picked = KC.sel[t] === id; const evid = mark && K.pick[t] === id && K.known[I.key] === 'murderer'; return `<button class="kcIt ${picked ? 'sel' : ''} ${evid ? 'evid' : ''}" data-t="${t}" data-id="${id}"><img src="${t === 'm' ? kM(id) : kC(id)}" alt=""><span>${t === 'm' ? KD.MEANS[id] : KD.CLUES[id]}</span>${evid ? '<u>TKP</u>' : ''}</button>`; };
  return `<i class="tape"></i><i class="holes"></i><h3>KASUS #${cs}</h3><div class="u"></div><div class="who">Pemilik: <b>${esc(p.name)}</b></div><h5>Alat (Means)</h5><div class="kcItems">${cd.m.map((id) => it('m', id)).join('')}</div><h5>Barang Bukti (Clue)</h5><div class="kcItems">${cd.c.map((id) => it('c', id)).join('')}</div>${KSIG}`;
}
function kcInspBar() {
  const K = state.kc; const I = KC.insp;
  if (I.kind !== 'note') return '<button data-x="close">Tutup</button>';
  const p = kPl(I.key); const mine = I.key === state.you; const talk = state.phase === 'ktalk';
  let h = '';
  if (mine) h += '<span class="hint">Ini kartu milikmu.</span>';
  else if (talk && K.role !== 'forensic') {
    const both = KC.sel.m != null && KC.sel.c != null; const one = (KC.sel.m != null) !== (KC.sel.c != null);
    if (K.badge === 'ready') h += KC.confirm ? `<button class="danger" data-x="accuse2">Ya, tuduh ${esc(p.name)}!</button><button data-x="noconf">Batal</button>` : `<button class="danger" data-x="accuse" ${both ? '' : 'disabled'}>🔎 Tuduh ${esc(p.name)}</button>`;
    else h += `<span class="hint">${K.badge === 'stolen' ? 'Police Badge-mu dicuri.' : 'Police Badge sudah terpakai.'}</span>`;
    if (K.role === 'labtech' && K.labLeft) h += `<button data-x="lab" ${one ? '' : 'disabled'}>🧪 Periksa 1 kartu</button>`;
    if (K.badge === 'ready' && !KC.confirm) h += '<span class="hint">Pilih 1 Alat + 1 Barang Bukti, 1 kali kesempatan.</span>';
  } else if (K.role === 'forensic') h += '<span class="hint">Kartu bertanda TKP adalah pilihan Murderer.</span>';
  return h + '<button data-x="close">Tutup</button>';
}
function kcOpenInsp(kind, key, src) {
  KC.insp = { kind, key }; KC.sel = { m: null, c: null }; KC.confirm = false; KC.keyN = KC.keyP = '';
  const ov = $('#kcInsp'); ov.hidden = false; ov.className = '';
  ov.innerHTML = `<div class="kcBlur" data-x="close"></div><div class="kcPaperWrap"><div class="kcPaper ${kind}"></div></div><div class="kcInspBar"></div>`;
  kcInspRender(); kcNotes(); kcPins();
  const paper = ov.querySelector('.kcPaper'); const a = src.getBoundingClientRect(); const b = paper.getBoundingClientRect();
  paper.style.transition = 'none';
  paper.style.transform = `translate(${a.left + a.width / 2 - (b.left + b.width / 2)}px,${a.top + a.height / 2 - (b.top + b.height / 2)}px) scale(${a.width / b.width}) rotate(${kind === 'clue' ? 2 : 3}deg)`;
  paper.getBoundingClientRect();
  paper.style.transition = 'transform .65s cubic-bezier(.2,.85,.25,1)'; paper.style.transform = '';
  requestAnimationFrame(() => ov.classList.add('in'));
  tone('card');
}
function kcCloseInsp(fast) {
  const I = KC.insp; if (!I) return;
  const ov = $('#kcInsp'); const paper = ov.querySelector('.kcPaper');
  const src = document.querySelector(I.kind === 'note' ? `.kcNote[data-pid="${I.key}"]` : `.kcPin[data-i="${I.key}"]`);
  KC.insp = null; KC.keyN = KC.keyP = '';
  const done = () => { ov.hidden = true; ov.innerHTML = ''; kcNotes(); kcPins(); };
  ov.classList.remove('in');
  if (fast || !src || !paper) return done();
  const a = src.getBoundingClientRect(); const b = paper.getBoundingClientRect();
  paper.style.transition = 'transform .5s cubic-bezier(.5,0,.8,.4)';
  paper.style.transform = `translate(${a.left + a.width / 2 - (b.left + b.width / 2)}px,${a.top + a.height / 2 - (b.top + b.height / 2)}px) scale(${a.width / b.width})`;
  setTimeout(done, 480);
}
function kcInspRender() {
  const I = KC.insp; if (!I) return;
  const ov = $('#kcInsp'); const paper = ov.querySelector('.kcPaper'); if (!paper) return;
  if (!state.kc.cards[I.key] && I.kind === 'note') return kcCloseInsp(true);
  paper.innerHTML = kcPaperHtml(); ov.querySelector('.kcInspBar').innerHTML = kcInspBar();
}
kcOn('#kcInsp', (e) => {
  const it = e.target.closest('.kcIt');
  if (it) { const t = it.dataset.t; const id = +it.dataset.id; KC.sel[t] = KC.sel[t] === id ? null : id; KC.confirm = false; tone('click'); return kcInspRender(); }
  const x = e.target.closest('[data-x]'); if (!x || x.disabled) return;
  const a = x.dataset.x; const I = KC.insp;
  if (a === 'close') return kcCloseInsp();
  if (a === 'accuse') { KC.confirm = true; return kcInspRender(); }
  if (a === 'noconf') { KC.confirm = false; return kcInspRender(); }
  if (a === 'accuse2') { kEmit({ a: 'accuse', target: I.key, m: KC.sel.m, c: KC.sel.c }); kcCloseInsp(true); return; }
  if (a === 'lab') { const t = KC.sel.m != null ? 'm' : 'c'; kEmit({ a: 'lab', target: I.key, t, id: KC.sel[t] }); KC.sel = { m: null, c: null }; kcInspRender(); }
});
function kcLabResult(l) {
  const card = l.t === 'm' ? `<img src="${kM(l.id)}">${KD.MEANS[l.id]}` : `<img src="${kC(l.id)}">${KD.CLUES[l.id]}`;
  kcModal(`<h3>🧪 Hasil Lab</h3><p>Kartu milik <b>${kName(l.target)}</b>:</p><div class="kcLabCard">${card}</div><p class="kcVerdict ${l.hit ? 'yes' : 'no'}">${l.hit ? 'Kartu ini ADALAH barang bukti kejahatan.' : 'Kartu ini BUKAN barang bukti kejahatan.'}</p><div class="kcBtns"><button class="primary" data-m="close">Mengerti</button></div>`);
}

// ---------- modal umum ----------
function kcModal(html, cls = '') {
  const m = $('#kcModal'); m.hidden = false; m.className = cls; m.innerHTML = `<div class="kcBox">${html}</div>`;
}
kcOn('#kcModal', (e) => {
  const b = e.target.closest('[data-m]'); const m = $('#kcModal');
  if (e.target === m) { if (!KC.keepModal) m.hidden = true; return; }
  if (!b) return;
  const a = b.dataset.m;
  if (a === 'close') m.hidden = true;
  if (a === 'again') socket.emit('again');
  if (a === 'quit') $('#kcLeaveHidden').click();
  if (a === 'cat') { KC.pk = { cat: +b.dataset.c, idx: null }; kcPicker(); }
  if (a === 'opt') { KC.pk.idx = +b.dataset.i; kcPicker(); }
  if (a === 'put') { kEmit({ a: 'clue', cat: KC.pk.cat, idx: KC.pk.idx }); KC.pk = null; m.hidden = true; KC.view !== 'board' && kcGo('board'); }
});
function kcRoleModal() {
  const K = state.kc; const r = KD.ROLES[K.role]; const known = Object.entries(K.known).filter(([id]) => id !== state.you);
  kcModal(`<div class="kcRoleCard ${r.side}"><div class="ri">${KCR[K.role].i}</div><small>${r.side === 'good' ? 'KUBU BAIK' : 'KUBU JAHAT'}</small><h2>${r.n}</h2><em>${KCR[K.role].s}</em><p>${r.d}</p>
    ${known.length && state.phase !== 'over' ? `<div class="kcKnown">${known.map(([id, ro]) => `<span>${kName(id)}: <b>${KD.ROLES[ro].n}</b></span>`).join('')}</div>` : ''}
    ${K.seen ? `<div class="kcKnown"><span>Kamu melihat: <b>${K.seen.map(kName).join(' dan ')}</b> (pelaku dan kaki tangannya)</span></div>` : ''}</div><div class="kcBtns"><button class="primary" data-m="close">Tutup</button></div>`);
}
function kcPicker() {
  const K = state.kc; const used = K.clues.map((c) => c.cat);
  if (!KC.pk) KC.pk = { cat: [0, 1, 2, 3, 4, 5].find((c) => !used.includes(c)), idx: null };
  const pk = KC.pk; const cat = KD.CATS[pk.cat];
  KC.keepModal = true;
  kcModal(`<h3>Beri petunjuk · Ronde ${K.round} (${K.given}/${K.need})</h3><div class="kcTabs">${KD.CATS.map((c, i) => `<button data-m="cat" data-c="${i}" class="${i === pk.cat ? 'on' : ''}" style="--cc:${c.c}" ${used.includes(i) ? 'disabled' : ''}>${used.includes(i) ? '✓ ' : ''}${c.n}</button>`).join('')}</div>
    <div class="kcOpts">${cat.o.map((o, i) => `<button data-m="opt" data-i="${i}" class="${pk.idx === i ? 'on' : ''}" ${used.includes(pk.cat) ? 'disabled' : ''}>${o}</button>`).join('')}</div>
    <div class="kcBtns"><button data-m="close">Tutup</button><button class="primary" data-m="put" ${pk.idx == null || used.includes(pk.cat) ? 'disabled' : ''}>📌 Pasang di papan</button></div>`, 'pick');
  setTimeout(() => { KC.keepModal = false; }, 0);
}

// ---------- panel bawah ----------
function kcPanel() {
  const s = state; const K = s.kc; const p = $('#kcPanel'); const role = K.role; let h = '';
  const badge = K.badge === 'ready' ? '<span class="kcBd on">★ Police Badge siap</span>' : K.badge === 'stolen' ? '<span class="kcBd off">✗ Badge dicuri</span>' : K.badge === 'used' ? '<span class="kcBd off">✗ Badge terpakai</span>' : '';
  const left = Object.values(K.badges).filter((b) => b === 'ready').length;
  if (s.phase === 'kclue') {
    if (role === 'forensic') {
      h = `<div class="kcTx"><b>Ronde ${K.round}</b>: pasang ${K.need} petunjuk di papan (${K.given}/${K.need}). Jangan bicara spesifik.</div><div class="kcAct"><button class="primary" data-p="pick">🔎 Beri petunjuk</button>${K.given >= 1 ? '<button data-p="done">Selesai</button>' : ''}</div>`;
      if (KC.pickRound !== K.round) { KC.pickRound = K.round; setTimeout(() => { if (state.phase === 'kclue') kcPicker(); }, 500); }
    } else h = `<div class="kcTx">Forensic sedang memilih petunjuk (${K.given}/${K.need}). Lihat papan setelah petunjuk terpasang.</div><div class="kcAct"><button data-p="board">📌 Lihat papan</button></div>${badge}`;
  } else if (s.phase === 'ktalk') {
    const rd = K.ready.length; const me = K.ready.includes(s.you);
    if (role === 'forensic') h = `<div class="kcTx"><b>Diskusi ronde ${K.round}/${K.rounds}.</b> Awasi mereka. ${K.lab ? 'Lab Technician sudah mengirim sampel kepadamu.' : ''}</div><div class="kcAct"><button data-p="board">📌 Papan</button></div>`;
    else h = `<div class="kcTx"><b>Diskusi ronde ${K.round}/${K.rounds}.</b> Buka meja, tekan nota pemain untuk memeriksa atau menuduh. Badge tersisa: ${left}.</div><div class="kcAct"><button data-p="table">🗂 Meja</button><button data-p="board">📌 Papan</button><button class="${me ? 'on' : ''}" data-p="ready">${me ? '✓ Siap lanjut' : 'Siap lanjut'} (${rd})</button></div>${badge}${role === 'labtech' ? `<span class="kcBd ${K.labLeft ? 'on' : 'off'}">🧪 Sampel lab ${K.labLeft ? 'tersedia' : 'terpakai'}</span>` : ''}`;
  } else if (s.phase === 'khunt') {
    if (role === 'murderer') {
      const opts = s.players.filter((x) => !x.gone && x.id !== s.you && K.cards[x.id]);
      h = `<div class="kcTx"><b>Kasusmu terbongkar!</b> Tebak siapa Witness untuk membalikkan keadaan.</div><div class="kcHunt">${opts.map((x) => `<button data-p="hunt" data-id="${x.id}" class="${KC.hunt === x.id ? 'on' : ''}">${avatar(x.color, 0)}<span>${esc(x.name)}</span></button>`).join('')}</div><div class="kcAct"><button class="danger" data-p="hunt2" ${KC.hunt ? '' : 'disabled'}>Tebak Witness</button></div>`;
    } else h = `<div class="kcTx"><b>Kasus terpecahkan!</b> Murderer sedang memburu Witness…${role === 'witness' ? ' Tetap tenang, jangan sampai ketahuan.' : ''}</div>`;
  } else if (s.phase === 'kday') h = '<div class="kcTx">Semua membuka mata. Kasus segera dimulai…</div>';
  else if (s.phase === 'over') h = `<div class="kcTx">Game selesai.</div><div class="kcAct"><button class="primary" data-p="result">Lihat hasil</button>${s.you === s.hostId ? '<button data-p="again">Main lagi</button>' : ''}</div>`;
  else h = '<div class="kcTx">…</div>';
  p.innerHTML = h;
}
kcOn('#kcPanel', (e) => {
  const b = e.target.closest('button'); if (!b) return; const a = b.dataset.p;
  if (a === 'pick') { KC.pk = null; kcPicker(); }
  if (a === 'done') kEmit({ a: 'doneclue' });
  if (a === 'board') kcGo('board');
  if (a === 'table') kcGo('table');
  if (a === 'ready') kEmit({ a: 'ready' });
  if (a === 'hunt') { KC.hunt = b.dataset.id; kcPanel(); }
  if (a === 'hunt2' && KC.hunt) { kEmit({ a: 'hunt', target: KC.hunt }); KC.hunt = null; }
  if (a === 'result') kcOver();
  if (a === 'again') socket.emit('again');
});

// ---------- overlay malam, peran, pagi ----------
const KNARR = {
  f: 'Semua pemain, tutup matamu. Hanya Forensic Scientist yang membuka mata.',
  k: 'Murderer dan Accomplice, bukalah matamu. Pilih alat dan barang bukti kejahatan.',
  w: 'Murderer dan Accomplice menutup mata. Witness, bukalah matamu.',
  i: 'Inside Man, bukalah matamu dan curi sebuah Police Badge.',
};
function kcOverlay() {
  const s = state; const K = s.kc; const d = $('#kcDark');
  const key = JSON.stringify([s.phase, K.night, K.awake, K.pick, K.seen, K.acks, Object.keys(K.known), K.eligible, KC.nsel]);
  if (key === KC.keyD) return; KC.keyD = key;
  if (s.phase === 'kroles') { d.hidden = false; d.className = 'roles'; return kcRolesScreen(d); }
  if (s.phase === 'knight') { d.hidden = false; d.className = 'night'; return kcNightScreen(d); }
  if (s.phase === 'kday') { d.hidden = false; d.className = 'dawn'; d.innerHTML = `<div class="kcDawn"><div class="sun"></div><h2>Semua membuka mata</h2><p>Kasus #${String(K.case).padStart(2, '0')}: Misteri Bar</p></div>`; return; }
  d.hidden = true; d.innerHTML = '';
}
function kcRolesScreen(d) {
  const K = state.kc; const r = KD.ROLES[K.role]; const ack = K.acks.includes(state.you); const names = Object.keys(KD.ROLES);
  const fresh = Date.now() - KC.spin < 2200;
  d.innerHTML = `<div class="kcRoleStage"><p class="kcSm">Peranmu adalah…</p><div class="kcRoleCard ${fresh ? 'spin' : r.side}"><div class="ri">${fresh ? '❔' : KCR[K.role].i}</div><small>${fresh ? '...' : r.side === 'good' ? 'KUBU BAIK' : 'KUBU JAHAT'}</small><h2>${fresh ? names[Math.floor(Date.now() / 90) % names.length] && KD.ROLES[names[Math.floor(Date.now() / 90) % names.length]].n : r.n}</h2><em>${fresh ? '' : KCR[K.role].s}</em><p>${fresh ? '' : r.d}</p></div>
    <button class="primary" id="kcAck" ${ack || fresh ? 'disabled' : ''}>${ack ? 'Menunggu pemain lain…' : 'Aku mengerti'}</button><p class="kcSm">${K.acks.length}/${state.players.filter((p) => !p.gone).length} siap · Rahasiakan perananmu</p></div>`;
  if (fresh) { tone('shuffle'); setTimeout(() => { KC.keyD = ''; if (state && state.phase === 'kroles') kcOverlay(); }, 2250 - (Date.now() - KC.spin)); }
}
function kcAvList(ids, sel, act) {
  return `<div class="kcPlist">${ids.map((id) => { const p = kPl(id); return `<button data-n="${act}" data-id="${id}" class="${sel === id ? 'on' : ''}">${avatar(p.color, 0)}<span>${esc(p.name)}</span></button>`; }).join('')}</div>`;
}
function kcNightScreen(d) {
  const s = state; const K = s.kc; const role = K.role; const step = K.night;
  let inner = '';
  if (!K.awake) inner = `<div class="moon"></div><h2>Tutup matamu</h2><p class="kcNar">${KNARR[step]}</p><p class="kcSm">Jangan mengintip layar pemain lain.</p>`;
  else if (role === 'forensic') {
    if (step === 'f') inner = `<h2>Matamu terbuka</h2><p class="kcNar">Kamu tahu segalanya. Ingat siapa mereka.</p><div class="kcRoster">${Object.entries(K.known).map(([id, ro]) => `<div class="${kSide(ro)}">${avatar(kPl(id).color, 0)}<span>${kName(id)}</span><b>${KCR[ro].i} ${KD.ROLES[ro].n}</b></div>`).join('')}</div><button class="primary" data-n="next">Lanjut</button>`;
    else if (step === 'k') inner = `<h2>Pilihan Murderer</h2><p class="kcNar">${KNARR.k}</p>${kcPickView(K.pick, null)}<p class="kcSm">Murderer sedang memilih…</p>`;
    else inner = `<h2>${step === 'w' ? 'Witness' : 'Inside Man'} sedang beraksi</h2><p class="kcNar">${KNARR[step]}</p><p class="kcSm">Kamu memantau sebagai Forensic Scientist.</p>`;
  } else if (role === 'murderer' && step === 'k') {
    const mine = K.cards[state.you]; const partner = Object.keys(K.known).find((id) => K.known[id] === 'accomplice');
    inner = `<h2>Pilih kejahatanmu</h2><p class="kcNar">Kaki tanganmu: <b>${kName(partner)}</b>. Pilih 1 Alat dan 1 Barang Bukti.</p>${kcPickView(K.pick, mine, true)}<button class="primary" data-n="confirm" ${K.pick.m != null && K.pick.c != null ? '' : 'disabled'}>Kunci pilihan</button>`;
  } else if (role === 'accomplice' && step === 'k') {
    const m = Object.keys(K.known).find((id) => K.known[id] === 'murderer');
    inner = `<h2>Matamu terbuka</h2><p class="kcNar">Murderer adalah <b>${kName(m)}</b>. Lihat kartu pilihannya.</p>${kcPickView(K.pick, K.cards[m])}<p class="kcSm">Ingat baik-baik. Alihkan tuduhan dari dia.</p>`;
  } else if (role === 'witness' && step === 'w') inner = `<h2>Matamu terbuka</h2><p class="kcNar">Dua orang ini adalah <b>pelaku dan kaki tangannya</b>. Kamu tidak tahu siapa yang mana.</p>${kcAvList(K.seen, null, '')}<button class="primary" data-n="next">Mengerti, tutup mata</button>`;
  else if (role === 'insideman' && step === 'i') inner = `<h2>Curi Police Badge</h2><p class="kcNar">Pilih satu pemain. Ia tak akan bisa menuduh lagi. Ia akan tahu lencananya hilang, tapi tidak tahu siapa pelakunya.</p>${kcAvList(K.eligible, KC.steal, 'steal')}<button class="danger" data-n="steal2" ${KC.steal ? '' : 'disabled'}>Curi lencana</button>`;
  else inner = `<div class="moon"></div><h2>Tutup matamu</h2><p class="kcNar">${KNARR[step]}</p>`;
  d.innerHTML = `<div class="kcNight">${inner}</div>`;
}
function kcPickView(pick, mine, edit) {
  const K = state.kc; const src = mine || (() => { const mid = Object.keys(K.known).find((id) => K.known[id] === 'murderer') || Object.keys(K.cards).find((id) => K.cards[id]); return K.cards[mid] || { m: [], c: [] }; })();
  const cell = (t, id) => `<button class="kcIt ${pick && pick[t] === id ? 'sel' : ''}" ${edit ? `data-n="pick" data-t="${t}" data-id="${id}"` : 'tabindex="-1"'}><img src="${t === 'm' ? kM(id) : kC(id)}" alt=""><span>${t === 'm' ? KD.MEANS[id] : KD.CLUES[id]}</span></button>`;
  return `<div class="kcPickV"><h5>Alat (Means)</h5><div class="kcItems">${src.m.map((id) => cell('m', id)).join('')}</div><h5>Barang Bukti (Clue)</h5><div class="kcItems">${src.c.map((id) => cell('c', id)).join('')}</div></div>`;
}
kcOn('#kcDark', (e) => {
  if (e.target.id === 'kcAck') { kEmit({ a: 'ack' }); return; }
  const b = e.target.closest('[data-n]'); if (!b || b.disabled) return; const a = b.dataset.n;
  if (a === 'next') kEmit({ a: 'next' });
  if (a === 'pick') { kEmit({ a: 'kpick', t: b.dataset.t, id: +b.dataset.id }); tone('click'); }
  if (a === 'confirm') kEmit({ a: 'kconfirm' });
  if (a === 'steal') { KC.steal = b.dataset.id; KC.keyD = ''; kcOverlay(); }
  if (a === 'steal2' && KC.steal) { kEmit({ a: 'steal', target: KC.steal }); KC.steal = null; }
});

// ---------- hasil akhir ----------
function kcOver() {
  const K = state.kc; const good = K.winner === 'good';
  const title = K.winner == null ? 'KASUS DIBATALKAN' : good ? 'KUBU BAIK MENANG' : 'KUBU JAHAT MENANG';
  const m = Object.keys(K.known).find((id) => K.known[id] === 'murderer');
  kcModal(`<div class="kcOver ${K.winner || 'none'}"><h2>${title}</h2><p>${esc(K.reason)}</p>
    ${K.pick ? `<h5>Pilihan Murderer (${m ? kName(m) : '?'})</h5><div class="kcItems two"><div class="kcIt"><img src="${kM(K.pick.m)}" alt=""><span>${KD.MEANS[K.pick.m]}</span></div><div class="kcIt"><img src="${kC(K.pick.c)}" alt=""><span>${KD.CLUES[K.pick.c]}</span></div></div>` : ''}
    <h5>Peran</h5><div class="kcRoster">${Object.entries(K.known).filter(([id]) => kPl(id)).map(([id, ro]) => `<div class="${kSide(ro)}">${avatar(kPl(id).color, 0)}<span>${kName(id)}${K.hunt && K.hunt.target === id ? ' 🎯' : ''}</span><b>${KCR[ro].i} ${KD.ROLES[ro].n}</b></div>`).join('')}</div></div>
    <div class="kcBtns">${state.you === state.hostId ? '<button class="primary" data-m="again">Main lagi</button>' : '<span class="kcNote">Menunggu host…</span>'}<button data-m="close">Tutup</button><button data-m="quit">Keluar</button></div>`, 'over');
}

// ---------- efek ----------
function kcToast(t) {
  const e = document.createElement('div'); e.className = 'kcToast'; e.textContent = t; e.style.top = (52 + document.querySelectorAll('.kcToast').length * 42) + 'px'; $('#kcFx').appendChild(e); setTimeout(() => e.remove(), 3200);
}
function kcFx(e) {
  const K = state && state.kc; if (!K) return;
  const t = e.type.slice(3);
  if (t === 'roles') { KC.spin = Date.now(); KC.keyD = ''; }
  if (t === 'night') { tone('sonar'); KC.keyD = ''; }
  if (t === 'dawn') tone('subok');
  if (t === 'round') { tone('point'); kcToast(`Ronde ${e.n}`); }
  if (t === 'clue') { tone('repair'); kcToast('Forensic memasang petunjuk baru di papan'); }
  if (t === 'talk') { tone('click'); kcToast('Waktunya berdiskusi'); }
  if (t === 'accuse') {
    const box = document.createElement('div'); box.className = 'kcAcc';
    box.innerHTML = `<div class="kcAccIn"><h3>${kName(e.by)} menuduh ${kName(e.target)}!</h3><div class="kcItems two"><div class="kcIt"><img src="${kM(e.m)}" alt=""><span>${KD.MEANS[e.m]}</span></div><div class="kcIt"><img src="${kC(e.c)}" alt=""><span>${KD.CLUES[e.c]}</span></div></div><div class="stampBig ${e.ok ? 'ok' : 'no'}">${e.ok ? 'TEPAT!' : 'SALAH'}</div></div>`;
    $('#kcFx').appendChild(box); tone('accuse'); setTimeout(() => tone(e.ok ? 'win' : 's_curse'), 1500); setTimeout(() => box.remove(), 4200);
  }
  if (t === 'caught') { tone('alarm'); kcToast('Kasus terpecahkan! Murderer memburu Witness…'); }
  if (t === 'over') {
    tone(e.winner === 'good' ? 'win' : 's_curse'); if (e.winner === 'good' && typeof confetti === 'function') confetti(3000);
    setTimeout(() => { if (state && state.phase === 'over') kcOver(); }, 1800);
  }
}
