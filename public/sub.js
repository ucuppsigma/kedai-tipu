// ===== Sabotase Kapal Selam (klien) =====
const SYS_META = {
  oxygen: { color: '#4fc3f7', icon: SVG('<rect x="22" y="16" width="20" height="40" rx="10"/><path d="M28 16v-6h8v6M26 32h12"/><circle cx="50" cy="18" r="3"/><circle cx="54" cy="30" r="2"/><circle cx="12" cy="24" r="2"/>') },
  sonar: { color: '#66e0a3', icon: SVG('<circle cx="32" cy="44" r="4" fill="currentColor"/><path d="M22 44a10 10 0 0 1 20 0M13 44a19 19 0 0 1 38 0M4 44a28 28 0 0 1 56 0"/>') },
  rudder: { color: '#ffd166', icon: SVG('<circle cx="32" cy="32" r="13"/><circle cx="32" cy="32" r="4"/><path d="M32 6v13M32 45v13M6 32h13M45 32h13M14 14l9 9M41 41l9 9M50 14l-9 9M23 41l-9 9"/>') },
  reactor: { color: '#ff7043', icon: SVG('<circle cx="32" cy="32" r="4" fill="currentColor"/><ellipse cx="32" cy="32" rx="26" ry="10"/><ellipse cx="32" cy="32" rx="26" ry="10" transform="rotate(60 32 32)"/><ellipse cx="32" cy="32" rx="26" ry="10" transform="rotate(120 32 32)"/>') },
  hull: { color: '#b39ddb', icon: SVG('<ellipse cx="32" cy="40" rx="27" ry="11"/><path d="M26 30v-9h14v9M34 21v-9h7"/><circle cx="20" cy="40" r="2"/><circle cx="32" cy="40" r="2"/><circle cx="44" cy="40" r="2"/>') },
};
const ICON_WRENCH = SVG('<path d="M44 10a12 12 0 0 0-12 16L10 48a5 5 0 0 0 7 7l22-22a12 12 0 0 0 16-12l-8 8-7-2-2-7z"/>');
const ICON_SKULL = SVG('<path d="M16 34c0-14 7-22 16-22s16 8 16 22c0 5-3 8-6 9v7H22v-7c-3-1-6-4-6-9z"/><circle cx="25" cy="32" r="4" fill="currentColor"/><circle cx="39" cy="32" r="4" fill="currentColor"/><path d="M32 38l-3 5h6z" fill="currentColor"/><path d="M26 50v-5M32 50v-5M38 50v-5"/>');
const ICON_ANCHOR = SVG('<circle cx="32" cy="12" r="5"/><path d="M32 17v38M20 30h24M10 40c2 10 10 16 22 16s20-6 22-16M10 40l-3 5M54 40l3 5"/>');

const SUB_INTRO = [
  () => 'Nautilus-9 menyelam 900 meter di bawah permukaan, membawa muatan rahasia melintasi palung terdalam.',
  () => 'Tiba-tiba lampu darurat menyala. Lima sistem inti rusak sekaligus: oksigen, sonar, reaktor, kemudi, dan lambung.',
  (n) => `Daya cadangan hanya cukup untuk beberapa misi perbaikan. ${n} awak berkumpul di ruang kendali, dan tak ada yang berani menatap mata satu sama lain.`,
  () => 'Karena kerusakan ini bukan kecelakaan. Di antara kalian ada penyabot, dan ia sedang tersenyum.',
];
const SUB_CREW = [
  () => 'Baut terakhir terpasang. Satu per satu lampu hijau menyala: oksigen, sonar, reaktor, kemudi, lambung.',
  () => 'Nautilus-9 menyalakan semua sisa tenaganya dan naik, melewati gelapnya palung menuju cahaya.',
  (n, f, w) => `Fajar menyambut mereka di permukaan. Penyabot yang menyamar, ${w}, akhirnya terbongkar dan digiring keluar dari ruang kendali.`,
];
const SUB_SAB = [
  () => 'Indikator daya berkedip, lalu padam. Ruang kendali tenggelam dalam gelap, hanya derit logam yang terdengar.',
  () => 'Tanpa tenaga, Nautilus-9 meluncur turun ke dasar palung, makin dalam dan makin sunyi.',
  (n, f, w) => `Dalam gelap itu terdengar tawa pelan. ${w} sudah merencanakan ini sejak kapal belum berlayar.`,
];
const SUB_EMERG = [
  () => 'Indikator daya menyentuh nol. Nautilus-9 gelap dan semua sistem berhenti. Hanya satu panel merah di dinding belakang yang masih menyala.',
  () => 'Mode Darurat aktif. Program sabotase yang menyedot daya ternyata ditanam oleh seorang Dalang. Kepala Teknisi memegang Kunci Cadangan, dan ia punya satu kesempatan untuk mengunci orang yang tepat.',
];
const SUB_ASCEND = [
  () => 'Kelima sistem menyala kembali. Nautilus-9 bersiap naik ke permukaan, tetapi prosedur naik hanya bisa dibuka dengan Kunci Master di tangan Kepala Teknisi.',
  () => 'Di tengah sorak kru, sang Dalang menyelinap ke lemari kabel. Satu kesempatan terakhir: memutus Kunci Master milik orang yang ia curigai sebagai Kepala Teknisi.',
];
const SUB_KEY = [
  () => 'Kunci Cadangan berputar. Telunjuk Kepala Teknisi mengarah tepat ke sang Dalang, dan bunyi klik logam terdengar di seluruh ruang kendali.',
  () => 'Program sabotase terhenti. Daya cadangan menyala dan Nautilus-9 mulai naik, melewati gelapnya palung menuju cahaya.',
  (n, f, w) => `Fajar menyambut mereka di permukaan. Penyabot yang menyamar, ${w}, akhirnya terbongkar dan digiring keluar dari ruang kendali.`,
];
const SUB_CUT = [
  () => 'Kabel itu putus tepat di tangan pemegang Kunci Master. Percikan api menyambar, lalu semuanya sunyi. Prosedur naik terkunci selamanya.',
  () => 'Tanpa Kunci Master, Nautilus-9 tak bisa naik. Ia meluncur turun ke dasar palung, makin dalam dan makin sunyi.',
  (n, f, w) => `Dalam gelap itu terdengar tawa pelan. ${w} sudah merencanakan ini sejak kapal belum berlayar.`,
];
const SPECIAL_NAME = { teknisi: 'Kepala Teknisi', dalang: 'Dalang' };
const roleLabel = (S) => (S.special ? SPECIAL_NAME[S.special].toUpperCase() : S.role === 'saboteur' ? 'PENYABOT' : 'KRU');
function subWho() {
  const r = state.sub?.roles;
  const names = state.players.filter((p) => r && r[p.id] === 'saboteur').map((p) => p.name);
  return names.length ? names.join(' dan ') : 'Seseorang';
}

const sb = { revMission: 0, revDone: true, revTimers: [], centerKey: '', chatN: 0, tab: 'chat', roleAck: false, showRole: false, unread: 0, chatOpen: false, flipKey: '' };
const sbName = (id) => esc(state.players.find((p) => p.id === id)?.name || '?');
const sysName = (id) => SYS_META[id] && state.sub.systems.find((x) => x.id === id).name;
const acCard = (kind, cls = '') => `<div class="ac ${kind} ${cls}">${kind === 'sab' ? ICON_SKULL : kind === 'ok' ? ICON_WRENCH : ICON_ANCHOR}<b>${kind === 'sab' ? 'Sabotase' : kind === 'ok' ? 'Perbaikan' : ''}</b></div>`;
const emit = (d) => socket.emit('sub', d);

// ---------- lobi ----------
$('#subsettings').onchange = () => {
  const d = {};
  document.querySelectorAll('[data-ss]').forEach((el) => { d[el.dataset.ss] = el.value; });
  socket.emit('settings', d);
};
function renderSubLobby(host) {
  const s = state.settings;
  $('#settings').hidden = true;
  $('#subsettings').hidden = false;
  $('#roomcode').textContent = state.code;
  $('#people').innerHTML = state.players.map((p, i) => `<li>${avatar(p.color, i)}<span>${esc(p.name)}${p.id === state.hostId ? ' (host)' : ''}${p.connected ? '' : ' (putus)'}</span></li>`).join('');
  document.querySelectorAll('[data-ss]').forEach((el) => { if (document.activeElement !== el) el.value = s[el.dataset.ss]; });
  $('#subsettings').disabled = !host;
  $('#skillnote').innerHTML = `<b>Sabotase Kapal Selam:</b> kru memperbaiki 5 sistem inti (Oksigen, Sonar, Kemudi, Reaktor, Lambung) sebelum daya habis. Kapten bergilir memilih 2-3 kru per misi. Tiap kru memasang kartu aksi rahasia, dan penyabot bisa menyelipkan kartu Sabotase. Setelah misi ada diskusi di lobi kapal. Minimal 4 pemain.`;
  const n = state.players.length;
  $('#start').disabled = !host || n < 4;
  $('#start').textContent = !host ? 'Menunggu host memulai…' : n < 4 ? 'Butuh minimal 4 pemain' : 'Mulai misi';
}

// ---------- umpan balik efek ----------
function subFlash(cls) {
  const f = $('#sbFlash');
  f.className = '';
  void f.offsetWidth;
  f.className = cls;
}
function subFx(e) {
  if (e.type === 'subpoint') {
    tone('point');
    const el = document.querySelector(`#sbSeats .seat[data-id="${e.to}"]`);
    if (!el) return;
    el.classList.add('pointed');
    setTimeout(() => el.classList.remove('pointed'), 1400);
  }
  if (e.type === 'subend') tone(e.winner === 'crew' ? 'subok' : 'sabot');
}

// ---------- animasi buka kartu ----------
function startReveal() {
  sb.revTimers.forEach(clearTimeout);
  sb.revTimers = [];
  sb.revDone = false;
  const R = state.sub.rev;
  R.cards.forEach((c, i) => sb.revTimers.push(setTimeout(() => {
    tone(c === 'sab' ? 'sabot' : 'repair');
    if (c === 'sab') subFlash('shake');
  }, (1.4 + i * 1.3) * 1000)));
  const verdictAt = (1.4 + R.cards.length * 1.3 + 0.2) * 1000;
  sb.revTimers.push(setTimeout(() => {
    if (R.ok) tone('subok');
    else { tone('alarm'); subFlash('alarm'); }
    sb.revDone = true;
    if (state?.game === 'sub') renderSub();
  }, verdictAt));
}

// ---------- tampilan utama ----------
function setCenter(key, html) {
  if (sb.centerKey === key) return;
  sb.centerKey = key;
  $('#sbCenter').innerHTML = html;
}
function renderSub() {
  const s = state;
  const S = s.sub;
  if (!S) return;
  const phase = s.phase;
  const meId = s.you;
  const isCap = S.captainId === meId;
  const onTeam = S.team.includes(meId);
  const inReveal = phase === 'sreveal' && S.rev;
  if (inReveal && sb.revMission !== S.mission) { sb.revMission = S.mission; startReveal(); }
  if (!inReveal && phase !== 'sreveal') sb.revDone = true;
  const hold = inReveal && !sb.revDone; // sebelum animasi selesai, jangan bocorkan hasil di HUD
  const target = phase === 'spick' ? S.pickSys : S.sys;

  $('#sbInfo').innerHTML = `<b class="badge">KAPAL SELAM</b> <b>${s.code}</b> · Misi <b>${S.mission}</b>`;
  const role = $('#sbRole');
  role.hidden = !S.role;
  role.className = `rolechip ${S.role || ''}`;
  role.textContent = roleLabel(S);

  // 5 sistem
  $('#sbSystems').innerHTML = S.systems.map((x) => {
    const m = SYS_META[x.id];
    const fixed = x.fixed && !(hold && S.rev.sys === x.id);
    const cls = ['sys', fixed ? 'fixed' : 'broken', target === x.id ? 'pick' : '', isCap && phase === 'spick' && !fixed ? 'can' : ''].join(' ');
    return `<button class="${cls}" data-sys="${x.id}" style="--c:${m.color}" ${isCap && phase === 'spick' && !fixed ? '' : 'tabindex="-1"'}>
      ${m.icon}<b>${x.name}</b>
      <small>${x.crew} kru · butuh ${x.need} sabotase</small>
      <em>${fixed ? 'PULIH' : 'RUSAK'}</em></button>`;
  }).join('');

  // daya
  const maxP = s.settings.power;
  const shown = hold ? S.rev.before : S.power;
  const pct = Math.max(0, Math.min(100, (shown / maxP) * 100));
  $('#pwTxt').textContent = `${shown} / ${maxP}`;
  $('#pwFill').style.width = `${pct}%`;
  $('#pwFill').className = pct < 30 ? 'low' : pct < 60 ? 'mid' : '';
  $('#pwNote').textContent = `−${s.settings.cost} tiap misi · −${s.settings.cost + s.settings.failCost} jika gagal`;

  // kursi
  const pos = seatPositions();
  pos.get(meId).y = 80;
  const teamIds = phase === 'spick' ? S.pickTeam : S.team;
  const F = phase === 'sfin' ? S.final : null;
  $('#sbSeats').classList.toggle('crowd', s.players.length > 6);
  $('#sbSeats').innerHTML = s.players.map((p, i) => {
    const { x, y } = pos.get(p.id);
    const sus = S.suspectCount[p.id] || 0;
    const played = ['saction'].includes(phase) && S.played.includes(p.id);
    const fin = phase === 'sfin' ? S.final : null;
    const canFin = fin && fin.started && !fin.done && fin.pickerId === meId && p.id !== meId && !p.gone;
    const cls = ['seat', 'sbseat', p.gone ? 'dead' : '', fin && fin.sel === p.id ? 'pickd' : '', canFin ? 'click' : '', p.id === S.captainId ? 'turn' : '', teamIds.includes(p.id) && ['spick', 'saction', 'sreveal'].includes(phase) ? 'team' : '', S.mates.includes(p.id) ? 'mate' : '',
      (isCap && phase === 'spick') || (phase === 'sdiscuss' && p.id !== meId) ? 'click' : ''].join(' ');
    const badges = [
      sus ? `<span class="b sus">🔍 ${sus}</span>` : '',
      played ? '<span class="b ok">✓ kartu</span>' : '',
      phase === 'sdiscuss' && S.ready.includes(p.id) ? '<span class="b ok">siap</span>' : '',
      S.mates.includes(p.id) ? `<span class="b mate">${S.dalangId === p.id ? 'rekan (Dalang)' : 'rekan'}</span>` : '',
      S.hint.includes(p.id) ? '<span class="b mine">sinyal?</span>' : '',
      S.roles ? `<span class="b ${S.roles[p.id]}">${S.specialsOf[p.id] ? SPECIAL_NAME[S.specialsOf[p.id]] : S.roles[p.id] === 'saboteur' ? 'penyabot' : 'kru'}</span>` : '',
      S.suspects[meId] === p.id ? '<span class="b mine">kamu tuduh</span>' : '',
    ].join('');
    return `<div class="${cls}" data-id="${p.id}" style="left:${x}%;top:${y}%;z-index:${Math.round(y)};--depth:${(0.75 + (y - 35) / 80).toFixed(2)}">
      ${p.id === S.captainId ? `<div class="mark" title="Kapten">${ICON_ANCHOR}</div>` : ''}
      <div class="sprite">${avatar(p.color, i, p.gone)}</div>
      <div class="tag">${esc(p.name)}${p.id === meId ? ' (kamu)' : ''}${p.connected || p.gone ? '' : ' (putus)'}</div>
      <div class="meta">${p.gone ? 'keluar' : badges}</div>
    </div>`;
  }).join('');

  // tengah meja
  const names = (ids) => ids.map(sbName).join(', ');
  const crewNeed = target ? S.systems.find((x) => x.id === target).crew : 0;
  if (phase === 'sreveal' && S.rev) {
    const R = S.rev;
    setCenter(`rev-${S.mission}`, `<div class="revwrap">
      <div class="revh">${sysName(R.sys)} · membuka ${R.cards.length} kartu</div>
      <div class="rpile">${R.cards.map((c, i) => `<div class="rc" style="--i:${i};--n:${R.cards.length}"><div class="rcin"><div class="ac back"></div><div class="ac ${c} front">${c === 'sab' ? ICON_SKULL : ICON_WRENCH}<b>${c === 'sab' ? 'Sabotase' : 'Perbaikan'}</b></div></div></div>`).join('')}</div>
      <div class="verdict2 ${R.ok ? 'good' : 'bad'}" style="--d:${(1.4 + R.cards.length * 1.3 + 0.2).toFixed(2)}s">${R.ok ? 'MISI BERHASIL' : 'MISI GAGAL'}<small>${R.sab} kartu sabotase${R.ok ? '' : ` (butuh ${R.need})`}</small></div></div>`);
  } else if (phase === 'saction') {
    setCenter(`act-${S.mission}-${S.played.length}`, `<div class="cen"><small>${sysName(S.sys)} · tim kapten ${sbName(S.captainId)}</small>
      <div class="rpile flat">${S.team.map((id) => `<div class="ac back ${S.played.includes(id) ? 'done' : ''}"></div>`).join('')}</div>
      <div class="who">${names(S.team)}</div><div>Kartu terpasang: <b>${S.played.length}/${S.team.length}</b></div></div>`);
  } else if (phase === 'spick') {
    setCenter(`pick-${S.mission}-${S.pickSys}-${S.pickTeam.join()}`, `<div class="cen"><small>Kapten</small><b class="capname">${sbName(S.captainId)}</b>
      <div>${S.pickSys ? `memperbaiki <b style="color:${SYS_META[S.pickSys].color}">${sysName(S.pickSys)}</b>` : 'belum memilih sistem'}</div>
      <div class="who">${S.pickTeam.length ? names(S.pickTeam) : 'belum ada kru'}</div>
      <div>Kru: <b>${S.pickTeam.length}/${crewNeed || '2-3'}</b></div></div>`);
  } else if (phase === 'sdiscuss' && S.last) {
    const L = S.last;
    setCenter(`talk-${S.mission}`, `<div class="cen talk ${L.ok ? 'good' : 'bad'}"><small>Lobi utama kapal · Diskusi</small>
      <b class="capname">${SYS_META[L.sys] ? sysName(L.sys) : ''}: ${L.ok ? 'berhasil' : 'GAGAL'}</b>
      <div>Tim: ${L.team.map(esc).join(', ')} (kapten ${esc(L.captain)})</div>
      <div>${L.sab} kartu sabotase ditemukan${L.ok ? '' : `, ${L.need} dibutuhkan`}</div>
      <div class="q">${L.sab ? 'Salah satu dari tim itu menyelipkan sabotase. Siapa?' : 'Bersih. Tapi penyabot bisa saja sedang menyamar.'}</div></div>`);
  } else if (phase === 'sfin' && F) {
    const crewT = F.type === 'crew';
    setCenter(`fin-${F.type}-${F.started}-${F.pickerId}`, `<div class="cen ${crewT ? 'bad' : 'good'}"><small>${crewT ? 'Mode Darurat · Kunci Cadangan' : 'Prosedur naik · Kunci Master'}</small>
      <b class="capname">${crewT ? 'Daya habis!' : 'Semua sistem pulih!'}</b>
      <div>${crewT ? `Kepala Teknisi ${F.pickerId ? `<b>${sbName(F.pickerId)}</b> ` : ''}punya satu kesempatan mengunci sang Dalang.` : 'Sang Dalang menyelinap ke lemari kabel dan mencari pemegang Kunci Master.'}</div>
      <div class="q">${crewT ? 'Salah menunjuk, dan sabotase menang.' : 'Salah memutus, dan kapal naik ke permukaan.'}</div></div>`);
  } else if (phase === 'over') setCenter('over', '');
  else setCenter(`wait-${phase}`, '<div class="cen"><small>Nautilus-9</small><b class="capname">Menyiapkan misi…</b></div>');

  // bawah: aksi
  let hint = '';
  let actions = '';
  if (phase === 'spick') {
    if (isCap) {
      const sysSel = S.pickSys ? S.systems.find((x) => x.id === S.pickSys) : null;
      const okSend = sysSel && S.pickTeam.length === sysSel.crew;
      hint = sysSel ? `Pilih ${sysSel.crew} kru dengan mengetuk pemain (boleh dirimu sendiri).` : 'Kamu kapten! Ketuk satu sistem yang rusak di atas.';
      actions = `<button class="primary" data-act="send" ${okSend ? '' : 'disabled'}>Kirim misi${sysSel ? ` (${S.pickTeam.length}/${sysSel.crew})` : ''}</button>`;
    } else hint = `Kapten ${sbName(S.captainId)} sedang memilih sistem dan kru…`;
  } else if (phase === 'saction') {
    if (onTeam && !S.myCard) {
      hint = `Kamu terpilih untuk ${sysName(S.sys)}. Kerjakan tugasnya!`;
    } else if (onTeam) hint = 'Tugasmu sudah dikirim. Menunggu anggota tim lain…';
    else hint = `${names(S.team)} sedang bekerja di ${sysName(S.sys)}. Perhatikan siapa yang gelisah.`;
  } else if (phase === 'sfin' && F) {
    const mine = F.pickerId === meId;
    if (!F.started) hint = 'Menyaksikan kejadian…';
    else if (mine) {
      hint = F.type === 'crew' ? 'Kamu memegang Kunci Cadangan. Ketuk pemain yang kamu yakini sebagai Dalang, lalu kunci dia.' : 'Kamu sang Dalang. Ketuk pemain yang kamu yakini sebagai Kepala Teknisi, lalu putus kuncinya.';
      actions = `<button class="primary" data-act="fconfirm" ${F.sel && !F.done ? '' : 'disabled'}>${F.type === 'crew' ? 'Kunci dia!' : 'Putuskan kabelnya!'}</button>`;
    } else hint = F.type === 'crew' ? `${F.pickerId ? sbName(F.pickerId) : 'Kepala Teknisi'} sedang memutuskan siapa Dalangnya. Gunakan chat untuk meyakinkannya.` : 'Seseorang sedang bergerak di lemari kabel… Lindungi Kepala Teknisi di chat!';
  } else if (phase === 'sreveal') hint = 'Kartu dikocok, lalu dibuka satu per satu…';
  else if (phase === 'sdiscuss') {
    hint = 'Diskusi di lobi utama. Ketuk pemain untuk menuduhnya, atau beri alibi di chat.';
    const mine = S.ready.includes(meId);
    const total = s.players.filter((p) => !p.gone && p.connected).length;
    actions = `<button class="primary" data-act="ready" ${mine ? 'disabled' : ''}>${mine ? `Menunggu (${S.ready.length}/${total})` : 'Selesai diskusi'}</button>`;
  } else if (phase === 'over') hint = '';
  $('#sbHint').textContent = hint;
  const act = $('#sbActions');
  if (act.dataset.key !== actions) { act.dataset.key = actions; act.innerHTML = actions; }

  renderSubSide();
  renderSubModal();
  if (phase === 'saction' && onTeam && !S.myCard && task.doneMission !== S.mission) {
    if (!task.active || task.mission !== S.mission) openTask(S);
  } else if (task.active && !task.sent) closeTask();
}

// ---------- tugas perbaikan (mini-game) ----------
const task = { active: false, mission: 0, cleanup: null, sent: false, doneMission: 0 };
function closeTask() {
  if (task.cleanup) task.cleanup();
  task.cleanup = null;
  task.active = false;
  $('#sbTask').hidden = true;
  window._solveTask = null;
}
function openTask(S) {
  closeTask();
  task.active = true;
  task.sent = false;
  task.mission = S.mission;
  const el = $('#sbTask');
  const m = SYS_META[S.sys];
  const T = TASKS[S.sys];
  const sab = S.role === 'saboteur';
  el.hidden = false;
  el.innerHTML = '<div id="scnRoot"></div><div class="tkover" hidden></div>';
  const over = el.querySelector('.tkover');
  let gameCleanup = null;
  const stopGame = () => {
    if (gameCleanup) gameCleanup();
    gameCleanup = null;
    over.hidden = true;
    over.innerHTML = '';
    window._solveTask = null;
  };
  const finish = (card) => {
    if (task.sent) return;
    task.sent = true;
    task.doneMission = S.mission;
    if (gameCleanup) gameCleanup();
    gameCleanup = null;
    emit({ a: 'play', card });
    over.hidden = false;
    over.innerHTML = '<div class="tkwin tkdonewin"><div class="tkdone">✓<b>Tugas selesai</b><small>Menunggu anggota tim lain…</small></div></div>';
    setTimeout(() => { if (task.mission === S.mission) { task.sent = false; closeTask(); } }, 1500);
  };
  const startGame = () => {
    over.hidden = false;
    over.innerHTML = `<div class="tkwin" style="--c:${m.color}">
      <div class="tkhead">${m.icon}<div><b>Perbaiki ${esc(sysName(S.sys))}</b><small>${T.help}</small></div></div>
      <div class="tkbox"></div>
      <div class="tkfoot">${sab ? '<button class="tksab">☠ Sabotase diam-diam</button><small>Hanya kamu yang melihat tombol ini. Pemain lain mengira kamu bekerja seperti biasa.</small>' : ''}<button class="tkback">← Kembali ke ruangan</button></div></div>`;
    gameCleanup = T.run(over.querySelector('.tkbox'), () => finish('ok'));
    const b = over.querySelector('.tksab');
    if (b) b.onclick = () => finish('sab');
    over.querySelector('.tkback').onclick = stopGame;
  };
  const sceneCleanup = openScene(el.querySelector('#scnRoot'), S.sys, S.role, { name: sysName(S.sys), onTarget: startGame, onSab: () => finish('sab') });
  task.cleanup = () => { stopGame(); sceneCleanup(); };
}

// ---------- panel samping: chat + log ----------
function renderSubSide() {
  const S = state.sub;
  document.querySelectorAll('#sbTabs [data-tab]').forEach((b) => b.classList.toggle('on', b.dataset.tab === sb.tab));
  $('#sbChat').hidden = sb.tab !== 'chat';
  $('#sbChips').hidden = sb.tab !== 'chat';
  $('#sbForm').hidden = sb.tab !== 'chat';
  $('#sbLog').hidden = sb.tab !== 'log';
  const last = S.chat.length ? S.chat[S.chat.length - 1].n : 0;
  if (last !== sb.chatN) {
    const box = $('#sbChat');
    const stick = box.scrollTop + box.clientHeight >= box.scrollHeight - 30;
    box.innerHTML = S.chat.map((m) => {
      if (m.kind === 'say' || m.kind === 'alibi') return `<div class="m ${m.kind}"><b style="color:${m.color}">${esc(m.name)}</b>${m.kind === 'alibi' ? ' <i>alibi</i>' : ''} ${esc(m.text)}</div>`;
      return `<div class="m ${m.kind}">${m.kind === 'accuse' ? '🔍 ' : ''}${esc(m.text)}</div>`;
    }).join('');
    if (stick || sb.chatN === 0) box.scrollTop = box.scrollHeight;
    if (!sb.chatOpen && sb.chatN) sb.unread += Math.max(0, S.chat.filter((m) => m.n > sb.chatN).length);
    sb.chatN = last;
  }
  $('#sbChatBtn').textContent = sb.unread && !sb.chatOpen ? `Chat (${sb.unread})` : 'Chat';
  $('#sbLog').innerHTML = S.history.length ? S.history.map((h) => `<div class="lg ${h.ok ? 'good' : 'bad'}">
      <b>Misi ${h.n} · ${esc(SYS_META[h.sys] ? S.systems.find((x) => x.id === h.sys).name : h.sys)}</b> <span>${h.ok ? 'berhasil' : 'GAGAL'}</span>
      <div>Kapten ${esc(h.captain)} → ${h.team.map(esc).join(', ')}</div><div>${h.sab} sabotase (butuh ${h.need})</div></div>`).join('') : '<p class="empty">Belum ada misi.</p>';
}
$('#sbTabs').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.id === 'sbClose') { sb.chatOpen = false; $('#sbSide').classList.remove('open'); return; }
  sb.tab = b.dataset.tab;
  renderSubSide();
};
$('#sbChatBtn').onclick = () => {
  sb.chatOpen = !sb.chatOpen;
  sb.unread = 0;
  $('#sbSide').classList.toggle('open', sb.chatOpen);
  if (state?.sub) renderSubSide();
};
const sendChat = (kind) => {
  const t = $('#sbText');
  if (!t.value.trim()) return;
  emit({ a: 'chat', text: t.value, kind });
  t.value = '';
};
$('#sbForm').onsubmit = (e) => { e.preventDefault(); sendChat('say'); };
$('#sbAlibi').onclick = () => sendChat('alibi');
$('#sbChips').onclick = (e) => {
  const b = e.target.closest('[data-chip]');
  if (b) emit({ a: 'chat', text: b.dataset.chip, kind: 'say' });
};

// ---------- klik ----------
$('#sbSystems').onclick = (e) => {
  const b = e.target.closest('[data-sys]');
  if (!b || !state?.sub || state.phase !== 'spick' || state.sub.captainId !== state.you) return;
  emit({ a: 'pick', sys: b.dataset.sys });
};
$('#sbSeats').onclick = (e) => {
  const el = e.target.closest('.seat[data-id]');
  if (!el || !state?.sub) return;
  if (state.phase === 'spick' && state.sub.captainId === state.you) emit({ a: 'pick', toggle: el.dataset.id });
  else if (state.phase === 'sdiscuss' && el.dataset.id !== state.you) emit({ a: 'suspect', target: el.dataset.id });
  else if (state.phase === 'sfin') emit({ a: 'fselect', target: el.dataset.id });
};
$('#sbActions').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  if (b.dataset.act === 'send') emit({ a: 'send' });
  if (b.dataset.act === 'ready') emit({ a: 'ready' });
  if (b.dataset.act === 'fconfirm') emit({ a: 'fconfirm' });
};
$('#sbRole').onclick = () => { sb.showRole = true; renderSubModal(); };

// ---------- modal: peran dan hasil akhir ----------
function renderSubModal() {
  const s = state;
  const S = s.sub;
  const ov = $('#sbOverlay');
  const m = $('#sbModal');
  if (s.phase !== 'srole') sb.roleAck = false;
  let key = '';
  let html = '';
  if ((s.phase === 'srole' && !sb.roleAck) || sb.showRole) {
    const sab = S.role === 'saboteur';
    const sp = S.special;
    key = `role-${S.role}-${sp}-${S.mates.join()}-${S.hint.join()}`;
    const titles = { teknisi: 'KEPALA TEKNISI', dalang: 'DALANG' };
    const desc = {
      teknisi: 'Kamu memegang Kunci Cadangan dan Kunci Master. Bantu kru memperbaiki kelima sistem tanpa membongkar dirimu. Kalau daya habis, Mode Darurat memberimu satu kesempatan mengunci sang Dalang: tebakan benar, kubu baik menang. Tapi kalau semua sistem pulih, sang Dalang akan mencoba memutus kuncimu.',
      dalang: 'Kamu menanam program sabotase di kapal ini. Gagalkan misi sampai daya habis. Tapi kalau semua sistem berhasil pulih, kamu punya satu kesempatan terakhir: memutus Kunci Master milik Kepala Teknisi. Tebakan benar, kubu jahat menang. Kalau daya habis, waspadalah: Kepala Teknisi bisa mengunci dirimu.',
      saboteur: 'Buat misi gagal tanpa ketahuan, dan lindungi rekanmu sang Dalang. Saat kamu masuk tim, kamu bisa menyabotase tugasmu diam-diam. Kamu menang kalau daya kapal habis.',
      crew: 'Perbaiki kelima sistem inti sebelum daya habis. Pilih kru dengan hati-hati, dan cari tahu siapa penyabot lewat diskusi. Jaga Kepala Teknisi tetap aman.',
    };
    html = `<div class="rolecard ${S.role}"><small>PERANMU</small>
      <div class="ricon">${sab ? ICON_SKULL : ICON_WRENCH}</div>
      <h2>${sp ? titles[sp] : sab ? 'PENYABOT' : 'KRU KAPAL'}</h2>
      <small>${sab ? 'Kubu jahat' : 'Kubu baik'}</small>
      <p>${desc[sp || (sab ? 'saboteur' : 'crew')]}</p>
      ${sab ? `<div class="mates">${S.mates.length ? `Rekan penyabotmu: <b>${S.mates.map((id) => `${sbName(id)}${S.dalangId === id ? ' (Dalang)' : ''}`).join(', ')}</b>` : 'Kamu bekerja sendirian.'}${!sp && S.dalangId ? '' : ''}</div>` : ''}
      ${sp === 'teknisi' && S.hint.length ? `<div class="mates">Sinyal sandi: salah satu dari <b>${S.hint.map(sbName).join(' atau ')}</b> adalah penyabot.</div>` : ''}
      <button class="primary" id="sbRoleOk">${s.phase === 'srole' ? 'Siap' : 'Tutup'}</button>
      ${s.phase === 'srole' ? '<small>Jangan perlihatkan layarmu ke pemain lain.</small>' : ''}</div>`;
  } else if (s.phase === 'over' && winSeen) {
    const crew = S.winner === 'crew';
    key = `over-${S.winner}`;
    html = `<div class="overcard ${crew ? 'crew' : 'sab'}"><h2>${crew ? 'AWAK KAPAL SELAMAT' : 'PENYABOT MENANG'}</h2><p>${esc(S.reason)}</p>
      <div class="rolelist">${s.players.map((p, i) => `<div class="${S.roles[p.id]}">${avatar(p.color, i, false)}<b>${esc(p.name)}</b><span>${S.specialsOf[p.id] ? SPECIAL_NAME[S.specialsOf[p.id]] : S.roles[p.id] === 'saboteur' ? 'Penyabot' : 'Kru'}</span></div>`).join('')}</div>
      <div class="sysrow">${S.systems.map((x) => `<span class="${x.fixed ? 'fixed' : ''}" style="--c:${SYS_META[x.id].color}">${SYS_META[x.id].icon}${x.name}</span>`).join('')}</div>
      ${s.you === s.hostId ? '<button class="primary" id="sbAgain">Main lagi</button>' : '<p>Menunggu host untuk main lagi…</p>'}<button id="sbQuit">Keluar</button></div>`;
  }
  ov.hidden = !html;
  if (!html) { m.dataset.key = ''; return; }
  if (m.dataset.key !== key + s.hostId) {
    m.dataset.key = key + s.hostId;
    m.innerHTML = html;
  }
  if ($('#sbRoleOk')) {
    $('#sbRoleOk').onclick = () => {
      const wasRole = s.phase === 'srole';
      sb.showRole = false;
      sb.roleAck = true;
      if (wasRole) socket.emit('skip');
      renderSubModal();
    };
  }
  if ($('#sbAgain')) $('#sbAgain').onclick = () => { sb.chatN = 0; sb.centerKey = ''; socket.emit('again'); };
  if ($('#sbQuit')) $('#sbQuit').onclick = () => document.querySelector('#sub .leave').click();
}

// hitung mundur
setInterval(() => {
  if ($('#sub').hidden) return;
  const left = deadline ? Math.ceil((deadline - Date.now()) / 1000) : 0;
  $('#sbTimer').textContent = state?.sub && left > 0 && ['spick', 'saction', 'sdiscuss', 'srole', 'sfin'].includes(state.phase) ? `⏱ ${left}` : '';
}, 250);
