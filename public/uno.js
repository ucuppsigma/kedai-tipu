'use strict';
// UNO - klien. Kartu digambar dengan CSS/SVG, semua aturan dijalankan server.
const UC = { R: '#d32f2f', B: '#1976d2', Y: '#f6b821', G: '#2e8b3d', T: '#12b5a5', O: '#f4811f', P: '#7e2aa8', K: '#e6246f', W: '#151515' };
const UCN = { R: 'Merah', B: 'Biru', Y: 'Kuning', G: 'Hijau', T: 'Tosca', O: 'Oranye', P: 'Ungu', K: 'Pink' };
const ULIGHT = ['R', 'B', 'Y', 'G']; const UDARK = ['T', 'O', 'P', 'K'];
const UDRAW = { D1: 1, D2: 2, D4: 4, D5: 5, D6: 6, D10: 10, W2: 2, W4: 4, WR4: 4, W6: 6, W10: 10 };
const UTERM = ['F', 'DA', 'SE'];
const UN = { sel: [], seen: new Set(), lastGame: '', pick: null };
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
  for (const v of ['WR4', 'W6', 'W10', 'RO']) UIMGS.add('n' + v);
})();
function cardImgKey(f, side, nm) {
  if (nm) { const k = 'n' + (f.c === 'W' ? f.v : f.c + f.v); return UIMGS.has(k) ? k : null; }
  if (f.c === 'W') return UIMGS.has((side === 'd' ? 'd' : '') + f.v) ? (side === 'd' ? 'd' : '') + f.v : null;
  const k = f.c + f.v; return UIMGS.has(k) ? k : null;
}
function card(f, o = {}) {
  const side0 = o.side || (state.u && state.u.side) || 'l';
  const key = cardImgKey(f, side0, o.nm);
  if (key) return `<div class="uc img ${o.cls || ''}" style="${o.style || ''}" ${o.id != null ? `data-id="${o.id}"` : ''}><img src="cards/uno/${key.startsWith('n') && key !== 'nm' && o.nm ? 'nm/' + key.slice(1) : key}.png" alt="" draggable="false"></div>`;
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
  if (prev.c === 'W' || UTERM.includes(prev.v)) return false;
  if (u.pending) return dv(f.v) > 0 && dv(f.v) >= dv(prev.v);
  return f.c === 'W' || f.c === prev.c || f.v === prev.v;
}
const unSingle = (f) => f.v === 'RO' || f.v === 'WC';

// ---------- render ----------
function renderUno() {
  const s = state;
  $('#uno').classList.toggle('dk', !!(s.u && s.u.side === 'd'));
  $('#unLobby').hidden = s.phase !== 'lobby';
  $('#unGame').hidden = s.phase === 'lobby';
  if (s.phase === 'lobby') { UN.sel = []; UN.seen = new Set(); return unLobby(); }
  document.querySelectorAll('.unModal').forEach((m) => { if (!UN.pick) m.remove(); });
  unGame();
}

const MODE_INFO = {
  classic: { n: 'Classic', d: 'UNO klasik: cocokkan warna atau angka, habiskan kartumu.', pv: [['R', '7'], ['B', 'S'], ['W', 'W4']], rules: ['Kartu: angka 0-9, Lewati, Balik, +2, Wild, dan Wild +4.', 'Kartu berwarna/berangka sama boleh ditumpuk sekaligus.', 'Kartu +2 dan +4 bisa ditumpuk (bisa dimatikan).'] },
  flip: { n: 'Flip', d: 'Dua sisi kartu. Kartu Flip membalik semuanya ke sisi gelap.', pv: [['R', 'F'], ['T', 'D5'], ['W', 'WC']], rules: ['Sisi terang = kartu Classic + Draw One (+1), Wild +2, dan Flip.', 'Sisi gelap: Draw Five (+5), Lewati Semua, Wild Draw Color.', 'Kartu Flip membalik semua kartu (tanganmu, tumpukan, dek).'] },
  nomercy: { n: 'No Mercy', d: 'Tanpa ampun! Denda menumpuk, kartu bisa sampai +10.', pv: [['R', 'D4'], ['W', 'W10'], ['B', 'DA']], rules: ['Tumpuk kartu draw (+2, +4, +6, +10) dengan nilai sama atau lebih besar.', 'Angka 7: tukar tangan. Angka 0: semua oper tangan.', 'Buang Semua, Lewati Semua, Wild Balik +4, Roulette Warna.', 'Ambil kartu sampai dapat yang cocok. 25 kartu = tersingkir.'] },
  mix: { n: 'Mix', d: 'Campur jenis kartu sesukamu: Classic, Flip, dan/atau No Mercy.', pv: [['R', '7'], ['T', 'F'], ['W', 'RO']], rules: ['Pilih jenis kartu yang ikut dimainkan.', 'Kalau Flip dan No Mercy digabung, kartu No Mercy tidak berubah saat dibalik.', 'Semua kartu bisa diambil tanpa batas (dek tak terbatas).'] },
};
function unLobby() {
  const root = $('#unLobby');
  if (document.activeElement && root.contains(document.activeElement) && document.activeElement.tagName === 'SELECT') return;
  const s = state; const host = s.you === s.hostId; const st = s.settings;
  const nmIn = st.mode === 'nomercy' || (st.mode === 'mix' && st.mix.includes('nomercy'));
  const pure = st.mode === 'nomercy';
  const dis = host ? '' : 'disabled';
  const sel = (k, opts, val, off) => `<select data-un="${k}" ${dis} ${off ? 'disabled' : ''}>${opts.map(([v, l]) => `<option value="${v}" ${String(v) === String(val) ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  const yn = [[1, 'Aktif'], [0, 'Mati']];
  const modes = Object.entries(MODE_INFO).map(([k, m]) => `<button class="unMode ${st.mode === k ? 'on' : ''}" data-mode="${k}" ${dis}><div class="pv">${m.pv.map(([c, v], i) => card({ c: c === 'T' ? 'T' : c, v }, { side: c === 'T' ? 'd' : 'l', nm: k === 'nomercy', style: `--r:${(i - 1) * 9}deg` })).join('')}</div><b>${m.n}</b><small>${m.d}</small></button>`).join('');
  const mix = st.mode === 'mix' ? `<div class="unMix">${[['classic', 'Classic'], ['flip', 'Flip'], ['nomercy', 'No Mercy']].map(([k, l]) => `<label><input type="checkbox" data-mix="${k}" ${st.mix.includes(k) ? 'checked' : ''} ${dis}> ${l}</label>`).join('')}</div>` : '';
  root.innerHTML = `<div class="unTitle">UNO</div><div class="unSub">Habiskan semua kartumu lebih dulu dari lawan!</div>
    <div class="unGrid"><div class="unc"><h3>Pilih mode</h3><div class="unModes">${modes}</div>${mix}
      <ul class="unRules">${MODE_INFO[st.mode].rules.map((r) => `<li>${r}</li>`).join('')}</ul>
      <div class="unSet">
        <label class="${pure ? 'off' : ''}">Tumpuk kartu +2/+4 ${pure ? '(wajib di No Mercy)' : ''}${sel('stack', yn, pure ? 1 : st.stack, pure)}</label>
        <label>Tumpuk kartu sama (angka/warna)${sel('multi', yn, st.multi)}</label>
        <label class="${pure ? 'off' : ''}">7 tukar &amp; 0 oper ${pure ? '(selalu aktif)' : nmIn ? '(kartu NM selalu)' : ''}${sel('sevenZero', yn, pure ? 1 : st.sevenZero, pure)}</label>
        <label class="${nmIn ? '' : 'off'}">Mercy Rule (25 kartu tersingkir)${sel('mercy', yn, st.mercy, !nmIn)}</label>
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
const ORDV = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'S', 'R', 'SE', 'DA', 'F', 'D1', 'D2', 'D4', 'D5', 'D6', 'D10', 'W', 'W2', 'W4', 'WR4', 'W6', 'W10', 'RO', 'WC'];
function unGame() {
  const s = state; const u = s.u; const me = unMe();
  const myTurn = s.phase === 'play' && u.turnId === s.you && !u.await;
  const hand = u.hand.slice().sort((a, b) => ORDC.indexOf(a.f.c) - ORDC.indexOf(b.f.c) || ORDV.indexOf(a.f.v) - ORDV.indexOf(b.f.v));
  UN.sel = UN.sel.filter((id) => hand.some((c) => c.id === id) && myTurn);
  const idx = s.players.findIndex((p) => p.id === s.you);
  const opps = [...s.players.slice(idx + 1), ...s.players.slice(0, idx)].concat(me ? [] : []);
  const tw = Math.min(740, innerWidth * 0.88); const th = Math.min(250, innerHeight * 0.38);
  const rx = tw / 2 + 4; const ry = th * 0.79 / 2 + 6;
  const dorrBtn = (p) => {
    const w = (u.uno && u.uno.pid === p.id) ? u.uno : (u.fin && u.fin.pid === p.id) ? u.fin : null;
    if (!w || p.id === s.you || s.phase !== 'play') return '';
    return `<button class="unDorr ${u.fin ? 'game' : ''}" data-dorr="1" style="--dur:${w.total}ms;--dl:-${Math.max(0, w.total - w.ms)}ms">DORR!<i></i></button>`;
  };
  const seatHtml = opps.map((p, i) => {
    const t = (i + 1) / (opps.length + 1);
    const dx = -rx * Math.cos(Math.PI * t); const dy = -ry * Math.sin(Math.PI * t);
    return `<div class="unSeat ${p.id === u.turnId && s.phase === 'play' ? 'turn' : ''} ${p.elim || p.gone ? 'out' : ''} ${p.n === 1 && !p.elim ? 'uno' : ''}" data-pid="${p.id}" style="left:calc(50% + ${dx.toFixed(0)}px);top:calc(62% + ${dy.toFixed(0)}px)"><div class="sprite">${avatar(p.color, i + 1, p.elim)}</div><div class="tag">${esc(p.name)}</div><div class="meta"><span class="backs">${'<i></i>'.repeat(Math.min(p.n, 8))}</span> ${p.elim ? 'tersingkir' : p.gone ? 'keluar' : p.n + ' kartu'} </div>${s.wins[p.id] ? `<span class="badge">🏆${s.wins[p.id]}</span>` : ''}${dorrBtn(p)}</div>`;
  }).join('');
  const left = deadline ? Math.max(0, Math.ceil((deadline - Date.now()) / 1000)) : 0;
  const topC = u.color;
  const pile = u.pile.map((c, i) => card(c.f, { nm: c.nm, id: 'p' + c.id, style: `position:absolute;transform:rotate(${i === u.pile.length - 1 ? 0 : ((c.id * 37) % 60) - 30}deg) translate(${((c.id * 13) % 14) - 7}px,${((c.id * 7) % 10) - 5}px)` })).join('');
  const needDraw = myTurn && !u.drawnId;
  const ov = hand.length > 8 ? -Math.min(46, Math.round((hand.length - 8) * 3 + 18)) : -14;
  const mid = (hand.length - 1) / 2; const step = Math.min(4, 36 / Math.max(1, hand.length));
  const handHtml = hand.map((c, i) => `${card(c.f, { nm: c.nm, id: c.id, cls: `${c.ok ? 'ok' : myTurn ? 'dim' : ''} ${UN.sel.includes(c.id) ? 'sel' : ''} ${UN.seen.has(c.id) ? '' : 'dealt'}`, style: `--rot:${((i - mid) * step).toFixed(1)}deg;--ty:${(Math.pow(i - mid, 2) * 0.8).toFixed(1)}px;animation-delay:${UN.seen.size ? 0 : i * 55}ms` })}`).join('');
  hand.forEach((c) => UN.seen.add(c.id));
  let hint;
  const myUno = s.phase === 'play' && u.uno && u.uno.pid === s.you; const myFin = s.phase === 'play' && u.fin && u.fin.pid === s.you;
  if (s.phase === 'over') hint = '';
  else if (myFin) hint = 'KARTU HABIS! Tekan UNO GAME sebelum kena DORR!';
  else if (u.fin) hint = `${esc(unPl(u.fin.pid).name)} kartunya habis! Tekan DORR sebelum dia UNO GAME!`;
  else if (myUno) hint = 'Sisa 1 kartu! Tekan UNO sebelum ada yang DORR!';
  else if (u.uno && !myTurn) hint = `${esc(unPl(u.uno.pid).name)} sisa 1 kartu! Tekan DORR!`;
  else if (u.await && u.await.pid === s.you) hint = '🎰 Pilih warna!';
  else if (u.await) hint = `${esc(unPl(u.await.pid).name)} sedang memilih warna…`;
  else if (myTurn) hint = u.pending ? `Tumpuk kartu +${u.pending.last}${u.pending.last < 10 ? ' atau lebih' : ''}, atau ambil ${u.pending.n} kartu` : u.drawnId ? 'Mainkan kartu yang baru kamu ambil, atau lewati' : UN.sel.length ? 'Tekan Mainkan, atau tambah kartu yang cocok' : 'Giliranmu! Pilih kartu yang cocok atau ambil kartu';
  else hint = `Giliran ${esc(unPl(u.turnId)?.name || '')}`;
  const act = [];
  const bar = (w) => `style="--dur:${w.total}ms;--dl:-${Math.max(0, w.total - w.ms)}ms"`;
  if (myUno) act.push(`<button class="unUnoBtn" id="unUno" ${bar(u.uno)}>UNO!<i></i></button>`);
  if (myFin) act.push(`<button class="unUnoBtn game" id="unUnoGame" ${bar(u.fin)}>UNO GAME!<i></i></button>`);
  if (myTurn && UN.sel.length) act.push(`<button class="ub go" id="unPlay">Mainkan ${UN.sel.length > 1 ? UN.sel.length + ' kartu' : ''}</button><button class="ub" id="unClear">Batal</button>`);
  if (myTurn && u.pending) act.push(`<button class="ub red" id="unTake">Ambil +${u.pending.n}</button>`);
  else if (needDraw) act.push('<button class="ub" id="unDrawBtn">Ambil kartu</button>');
  if (myTurn && u.drawnId) act.push('<button class="ub" id="unPass">Lewati</button>');
  const modeName = { classic: 'Classic', flip: 'Flip', nomercy: 'No Mercy', mix: 'Mix' }[s.settings.mode];
  const colName = topC ? UCN[topC] : '?';
  const over = s.phase === 'over' ? unOver() : '';
  $('#unGame').innerHTML = `<div class="unTop"><span class="unChip"><b>${modeName}</b>${u.cfg.flip ? ` · sisi ${u.side === 'l' ? 'terang ☀' : 'gelap ☾'}` : ''}</span><span class="unChip">Arah ${u.dir === 1 ? '↻' : '↺'}</span><span class="unChip" id="unTimer">⏱ ${left}s</span><span style="margin-left:auto"></span><button class="ub" id="unHelp2">❓ Cara main</button><button class="ub" id="unQuit">Keluar</button></div>
    <div class="unBar"><i id="unBarI" style="width:${Math.min(100, (left / s.settings.turnTime) * 100)}%"></i></div>
    <div class="unStage"><div class="unSeats">${seatHtml}</div>
      <div class="unTable"><div class="unFelt"><div class="unPiles"><div class="unPile unDraw ${needDraw ? 'can' : ''}" id="unDraw">${cardBack({ style: 'transform:rotate(-4deg) translate(3px,3px)' })}${cardBack()}</div>
      <div class="unPile unDisc" id="unDisc">${topC ? `<i class="unGlow" style="--c:${UC[topC]}"></i>` : ''}${pile}</div></div></div></div>
      <div class="unLbls"><div><span class="inf">∞ tak terbatas</span></div><div>${topC ? `<span class="unColor" style="--c:${UC[topC]}">${colName}</span>` : ''}${u.pending ? `<span class="unPend">+${u.pending.n}</span>` : ''}</div></div></div>
    <div class="unLog">${u.log.slice(-3).map((l) => `<div>${esc(l)}</div>`).join('')}</div>
    <div class="unBottom"><div class="unAct">${hint ? `<span class="unHint ${myTurn ? 'you' : ''}">${hint}</span>` : ''}${act.join('')}</div><div class="unHand" id="unHand" style="--ov:${ov}px">${handHtml}</div></div>${over}`;
  if (u.await && u.await.pid === s.you && !UN.pick) unPickColor('Roulette Warna! Pilih warna. Kamu akan mengambil kartu sampai dapat warna itu.', (c) => socket.emit('u', { a: 'color', color: c }));
  if (s.phase === 'over' && !UN.over) { UN.over = true; setTimeout(() => confetti(5000, 1.5), 900); }
  if (s.phase !== 'over') UN.over = false;
}
function unOver() {
  const s = state; const u = s.u; const w = unPl(u.winnerId);
  const rows = [...s.players].sort((a, b) => (a.id === u.winnerId ? -1 : b.id === u.winnerId ? 1 : a.n - b.n)).map((p) => `<tr class="${p.id === s.you ? 'me' : ''}"><td>${p.id === u.winnerId ? '👑' : ''} ${esc(p.name)}</td><td>${p.elim ? 'tersingkir' : p.n + ' kartu'}</td><td>🏆 ${s.wins[p.id] || 0}</td></tr>`).join('');
  return `<div class="unOver"><div class="unc"><div class="unCrown">👑</div><div class="unWin">${w ? esc(w.name) : '?'} MENANG!</div>${w && w.id === s.you ? '<div>Kamu menghabiskan semua kartu. Hebat!</div>' : '<div>Semoga menang di game berikutnya.</div>'}<table><tr><th>Pemain</th><th>Sisa</th><th>Menang</th></tr>${rows}</table><div class="unBtns">${s.you === s.hostId ? '<button class="ub go" id="unAgain">Main lagi</button>' : '<span class="unNote">Menunggu host…</span>'}<button class="ub" id="unQuit2">Keluar</button></div></div></div>`;
}

// ---------- pilihan ----------
function unModal(html) {
  document.querySelectorAll('.unModal').forEach((m) => m.remove());
  const m = document.createElement('div'); m.className = 'unModal'; m.innerHTML = `<div class="box">${html}</div>`; document.body.appendChild(m); return m;
}
function unPickColor(title, cb) {
  const pal = state.u.side === 'd' ? UDARK : ULIGHT;
  UN.pick = true;
  const m = unModal(`<h3 style="color:#ffe14a">${title}</h3><div class="unCols">${pal.map((c) => `<button data-c="${c}" style="--c:${UC[c]}">${UCN[c]}</button>`).join('')}</div>`);
  m.onclick = (e) => { const c = e.target.dataset.c; if (c) { UN.pick = null; m.remove(); cb(c); } };
}
function unPickTarget(cb) {
  UN.pick = true;
  const others = state.players.filter((p) => p.id !== state.you && !p.elim && !p.gone);
  const m = unModal(`<h3 style="color:#ffe14a">Tukar tangan dengan siapa?</h3><div class="unTg">${others.map((p) => `<button class="ub" data-t="${p.id}">${avatar(p.color, 0).replace('<svg', '<svg style="width:26px;height:34px"')}<span>${esc(p.name)} · ${p.n} kartu</span></button>`).join('')}<button class="ub" data-x="1">Batal</button></div>`);
  m.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; UN.pick = null; m.remove(); if (b.dataset.t) cb(b.dataset.t); };
}
function unSend() {
  const u = state.u; const cards = UN.sel.map((id) => u.hand.find((c) => c.id === id)); if (!cards.length) return;
  const last = cards[cards.length - 1]; const ids = [...UN.sel];
  const go = (extra) => { UN.sel = []; socket.emit('u', { a: 'play', ids, ...extra }); };
  if (last.f.c === 'W' && last.f.v !== 'RO') return unPickColor('Pilih warna berikutnya', (c) => go({ color: c }));
  if (last.sw && u.hand.length > cards.length) return unPickTarget((t) => go({ target: t }));
  go({});
}
function unClickCard(id) {
  const u = state.u; const c = u.hand.find((x) => x.id === id); if (!c) return;
  if (state.phase !== 'play' || u.turnId !== state.you || u.await) return;
  const i = UN.sel.indexOf(id);
  if (i >= 0) { if (i === UN.sel.length - 1) return unSend(); UN.sel = UN.sel.slice(0, i); tone('click'); return renderUno(); }
  if (!UN.sel.length) { if (!c.ok) return tone('alarm'); UN.sel = [id]; }
  else {
    const prev = u.hand.find((x) => x.id === UN.sel[UN.sel.length - 1]);
    if (!u.cfg.multi || !unChain(prev.f, c.f) || unSingle(c.f)) return tone('alarm');
    UN.sel.push(id);
  }
  tone('click');
  const last = u.hand.find((x) => x.id === UN.sel[UN.sel.length - 1]);
  const more = u.cfg.multi && !unSingle(last.f) && u.hand.some((x) => !UN.sel.includes(x.id) && unChain(last.f, x.f) && !unSingle(x.f));
  if (!more) return unSend();
  renderUno();
}
$('#unGame').addEventListener('click', (e) => {
  const cardEl = e.target.closest('#unHand .uc'); if (cardEl) return unClickCard(+cardEl.dataset.id);
  const db = e.target.closest('.unDorr'); if (db) return socket.emit('u', { a: 'dorr' });
  const b = e.target.closest('button, #unDraw'); if (!b) return;
  const id = b.id;
  if (id === 'unDraw' || id === 'unDrawBtn') { const u = state.u; if (state.phase === 'play' && u.turnId === state.you && !u.await && !u.drawnId) socket.emit('u', { a: 'draw' }); }
  if (id === 'unUno' || id === 'unUnoGame') socket.emit('u', { a: 'uno' });
  if (id === 'unTake') socket.emit('u', { a: 'draw' });
  if (id === 'unPass') socket.emit('u', { a: 'pass' });
  if (id === 'unPlay') unSend();
  if (id === 'unClear') { UN.sel = []; renderUno(); }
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
const unFxLayer = () => document.body;
function unPos(pid) {
  const el = pid === state.you ? document.querySelector('#unHand') : document.querySelector(`.unSeat[data-pid="${pid}"]`);
  const r = el ? el.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 };
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}
const unCenter = () => { const el = document.querySelector('#unDisc'); const r = el ? el.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 }; return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
const unDrawPos = () => { const el = document.querySelector('#unDraw'); const r = el ? el.getBoundingClientRect() : { left: innerWidth / 2 - 100, top: innerHeight / 2, width: 0, height: 0 }; return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
function unPop(text, o = {}) {
  const d = document.createElement('div'); d.className = 'unPop'; d.textContent = text;
  const p = o.at || { x: innerWidth / 2, y: innerHeight * 0.4 };
  d.style.cssText = `left:${p.x}px;top:${p.y}px;--c:${o.c || '#ffe14a'};--s:${o.s || 54}px`;
  document.body.appendChild(d); setTimeout(() => d.remove(), 1500);
}
function unFly(html, from, to, ms = 520, rot = 0) {
  const d = document.createElement('div'); d.className = 'unFly'; d.innerHTML = html;
  const w = 70; d.style.cssText = `left:${from.x - w / 2}px;top:${from.y - w * 0.75}px;--w:${w}px`;
  const c = d.firstElementChild; if (c) c.style.setProperty('--w', w + 'px');
  document.body.appendChild(d);
  d.animate([{ transform: 'translate(0,0) rotate(0deg) scale(.8)', opacity: 0.9 }, { transform: `translate(${to.x - from.x}px,${to.y - from.y}px) rotate(${rot}deg) scale(1.1)`, opacity: 1 }], { duration: ms, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'forwards' });
  setTimeout(() => d.remove(), ms + 30);
}
function unRing(at, c) { const d = document.createElement('div'); d.className = 'unRingFx'; d.style.cssText = `left:${at.x}px;top:${at.y}px;--c:${c}`; document.body.appendChild(d); setTimeout(() => d.remove(), 900); }
function unBang(at) {
  const d = document.createElement('div'); d.className = 'unBang'; d.style.cssText = `left:${at.x}px;top:${at.y}px`;
  d.innerHTML = '<b></b>' + Array.from({ length: 12 }, (_, i) => `<i style="--a:${i * 30}deg"></i>`).join('');
  document.body.appendChild(d); setTimeout(() => d.remove(), 800);
}
function unShake() { const g = $('#unGame'); g.classList.remove('unShake'); void g.offsetWidth; g.classList.add('unShake'); }
function unFlash(c) { const d = document.createElement('div'); d.className = 'unFlash'; d.style.setProperty('--c', c); document.body.appendChild(d); setTimeout(() => d.remove(), 800); }
function unFx(e) {
  const u = state && state.u;
  switch (e.type.slice(3)) {
    case 'deal': tone('shuffle'); unPop('UNO!', { s: 96, c: '#ffe14a' }); break;
    case 'play': {
      const from = unPos(e.pid); const to = unCenter();
      e.cards.forEach((c, i) => setTimeout(() => { unFly(card(c.f, { nm: c.nm }), from, to, 420, (i - e.cards.length / 2) * 12); tone('card'); }, i * 110));
      if (e.cards.length > 1) setTimeout(() => unPop(`×${e.cards.length}`, { at: to, s: 46, c: '#7be08e' }), 200);
      break;
    }
    case 'draw': {
      const to = unPos(e.pid); const from = unDrawPos();
      for (let i = 0; i < Math.min(e.n, 8); i++) setTimeout(() => { unFly(cardBack(), from, to, 380, 20); if (i < 3) tone('shuffle'); }, i * 90);
      break;
    }
    case 'pen': { if (e.n) { unPop(`+${e.n}`, { at: unPos(e.pid), s: 80, c: '#ff5a4a' }); unFlash('#ff2a1a'); unShake(); tone('alarm'); } break; }
    case 'stack': unPop(`DENDA ${e.n}!`, { s: 70, c: '#ff8a3a' }); tone('point'); break;
    case 'rev': unPop('BALIK ARAH!', { s: 60, c: '#4fc3f7' }); tone('throw'); break;
    case 'skip': if (e.all) unPop('SEMUA DILEWATI!', { s: 56, c: '#ff9a3c' }); else unPop('LEWATI!', { at: unPos(e.pid), s: 42, c: '#ff9a3c' }); tone('accuse'); break;
    case 'flip': {
      const d = document.createElement('div'); d.className = 'unFlipFx';
      d.innerHTML = `${cardBack().replace('class="uc back', 'class="uc back')}<span>FLIP!</span>`; document.body.appendChild(d); setTimeout(() => d.remove(), 1400);
      tone('sonar'); unFlash(e.side === 'd' ? '#7e2aa8' : '#f6b821'); break;
    }
    case 'uno': unPop('SISA 1 KARTU!', { at: unPos(e.pid), s: 40, c: '#ffb04a' }); tone('point'); break;
    case 'fin': unPop('KARTU HABIS!', { at: unPos(e.pid), s: 46, c: '#ff5a4a' }); unFlash('#ffd54a'); tone('sonar'); break;
    case 'unosafe': unPop('UNO!', { at: unPos(e.pid), s: 80, c: '#7be08e' }); unRing(unPos(e.pid), '#7be08e'); tone('subok'); break;
    case 'unogame': unPop('UNO GAME!', { s: 96, c: '#ffe14a' }); unFlash('#ffe14a'); confetti(2500, 1); tone('subok'); break;
    case 'dorr': {
      const at = unPos(e.pid); const by = state && unPl(e.by);
      unBang(at); unFlash('#ff2a1a'); unShake(); tone('bang');
      unPop('DORR!', { at: { x: at.x, y: at.y - 20 }, s: 110, c: '#ff3a2a' });
      setTimeout(() => unPop(`+${e.n} kartu${by ? ' · oleh ' + by.name : ''}`, { at: { x: at.x, y: at.y + 70 }, s: 30, c: '#ffd0c8' }), 350);
      break;
    }
    case 'swap': unPop('TUKAR TANGAN!', { s: 54, c: '#c77dff' }); unPop('⇄', { at: unPos(e.a), s: 60, c: '#c77dff' }); unPop('⇄', { at: unPos(e.b), s: 60, c: '#c77dff' }); tone('s_eye'); break;
    case 'pass0': unPop('OPER SEMUA TANGAN!', { s: 48, c: '#4fc3f7' }); tone('s_eye'); break;
    case 'discall': unPop(`BUANG ${e.n} KARTU!`, { at: unPos(e.pid), s: 40, c: '#7be08e' }); tone('repair'); break;
    case 'out': unPop('TERSINGKIR!', { at: unPos(e.pid), s: 50, c: '#ff3a2a' }); unShake(); tone('bang'); break;
    case 'color': { const d = document.createElement('div'); d.className = 'unCol'; const p = unCenter(); d.style.cssText = `left:${p.x}px;top:${p.y}px;--c:${UC[e.c]}`; document.body.appendChild(d); setTimeout(() => d.remove(), 950); tone('point'); break; }
    case 'win': tone('subok'); unPop('MENANG!', { s: 90, c: '#ffe14a' }); confetti(3000, 1); break;
  }
}
