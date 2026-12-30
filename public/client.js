const socket = io();
const $ = (s) => document.querySelector(s);
const NAMES = { K: 'King', Q: 'Queen', J: 'Jack', A: 'As', JOKER: 'Joker' };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const cardImg = (r) => `<img src="cards/${r}.jpg" alt="${NAMES[r]}" draggable="false">`;

const rupiah = (n) => `Rp${Number(n).toLocaleString('id-ID')}`;

let state = null;
let selected = new Set();
let wasMyTurn = false;
let deadline = 0;
let modalKey = '';

const store = {
  get: (k) => { try { return sessionStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { sessionStorage.setItem(k, v); } catch { /* abaikan */ } },
  del: (k) => { try { sessionStorage.removeItem(k); } catch { /* abaikan */ } },
};

// ---------- hiasan bar ----------
$('#shelves').innerHTML = [0, 1].map((row) => `<div class="shelf">${Array.from({ length: 26 }, (_, i) => {
  const hue = [20, 40, 130, 200, 350][(i * 3 + row) % 5];
  return `<i style="--h:${hue};height:${55 + ((i * 37 + row * 11) % 40)}%"></i>`;
}).join('')}</div>`).join('');
$('#keeper').innerHTML = avatar('#3b3b46', 0, false, true);

// ---------- masuk room ----------
function entered(res) {
  if (res.error) {
    $('#error').textContent = res.error;
    return;
  }
  $('#error').textContent = '';
  store.set('kedai', JSON.stringify(res));
}
$('#create').onclick = () => socket.emit('create', { name: $('#name').value, mode: $('input[name=mode]:checked').value, skin: typeof MYSKIN === 'number' ? MYSKIN : undefined }, entered);
$('#join').onclick = () => socket.emit('join', { name: $('#name').value, code: $('#code').value, skin: typeof MYSKIN === 'number' ? MYSKIN : undefined }, entered);
$('#code').onkeydown = (e) => {
  if (e.key === 'Enter') $('#join').click();
};

socket.on('connect', () => {
  const saved = store.get('kedai');
  if (!saved) return;
  socket.emit('resume', JSON.parse(saved), (res) => {
    if (res.error) { store.del('kedai'); show('home'); }
  });
});
// server menganggap socket baru, jadi muat ulang agar sesi tersambung lagi
socket.io.on('reconnect', () => location.reload());

document.querySelectorAll('.leave').forEach((b) => {
  b.onclick = () => {
    if (state && !['lobby', 'over'].includes(state.phase) && !confirm('Keluar sekarang berarti tersingkir. Yakin?')) return;
    socket.emit('leave');
    store.del('kedai');
    state = null;
    winSeen = false;
    modalKey = '';
    hideStory();
    $('#overlay').hidden = true;
    show('home');
  };
});

function show(id) {
  if (id === 'home') document.body.classList.remove('un-mode', 'sub-mode', 'kc-mode');
  document.querySelectorAll('.screen').forEach((s) => { s.hidden = s.id !== id; });
  if (id !== 'sub') $('#sbOverlay').hidden = true;
}

// ---------- lobby ----------
$('#roomcode').onclick = () => navigator.clipboard?.writeText(state.code);
$('#start').onclick = () => socket.emit('start');
$('#settings').onchange = () => {
  const d = {};
  document.querySelectorAll('[data-s]').forEach((el) => { d[el.dataset.s] = el.value; });
  d.targets = [...document.querySelectorAll('.targets input:checked')].map((x) => x.value);
  socket.emit('settings', d);
};

function renderLobby() {
  const host = state.you === state.hostId;
  if (state.game === 'sub') return renderSubLobby(host);
  $('#settings').hidden = false;
  $('#subsettings').hidden = true;
  $('#roomcode').textContent = state.code;
  $('#people').innerHTML = state.players.map((p, i) => `<li>${avatar(p.color, i)}<span>${esc(p.name)}${p.id === state.hostId ? ' (host)' : ''}${p.connected ? '' : ' (putus)'}</span></li>`).join('');
  const s = state.settings;
  document.querySelectorAll('[data-s]').forEach((el) => { el.value = s[el.dataset.s]; });
  document.querySelectorAll('.targets input').forEach((el) => { el.checked = s.targets.includes(el.value); });
  document.querySelectorAll('.rev').forEach((el) => { el.hidden = s.mode !== 'revolver'; });
  document.querySelectorAll('.fix').forEach((el) => { el.hidden = s.mode !== 'tetap'; });
  $('#settings').disabled = !host;
  document.querySelectorAll('.ilg').forEach((el) => { el.hidden = s.gameMode !== 'ilegal'; });
  $('#skillnote').innerHTML = s.gameMode === 'ilegal'
    ? `<b>Mode Ilegal:</b> tiap pemain mulai dengan 2 skill dan dapat 1 skill baru tiap ronde (simpan maks. 3). Skill: ${Object.values(SKILL_META).map((m) => m.name).join(', ')}. Pemain juga bisa dapat kartu ekstra (Balik/Lewati) yang dipakai saat kena roulette.`
    : '';
  $('#start').disabled = !host || state.players.length < 2;
  $('#start').textContent = !host ? 'Menunggu host memulai…' : state.players.length < 2 ? 'Butuh minimal 2 pemain' : 'Mulai game';
}

// ---------- game ----------
function seatPositions() {
  const meIdx = state.players.findIndex((p) => p.id === state.you);
  const others = state.players.map((_, k) => state.players[(meIdx + 1 + k) % state.players.length]).slice(0, -1);
  const pos = new Map();
  others.forEach((p, k) => {
    // urutan searah jarum jam: kiri, belakang, kanan
    const t = others.length === 1 ? 0.5 : k / (others.length - 1);
    const many = others.length > 5;
    const spread = others.length <= 2 ? 100 : many ? 250 : 200;
    const a = ((270 - spread / 2 + spread * t) * Math.PI) / 180;
    const x = 50 + Math.cos(a) * (window.innerWidth < 700 ? (many ? 41 : 38) : many ? 39 : 33);
    const y = 54 + Math.sin(a) * (many ? 22 : 17);
    pos.set(p.id, { x, y });
  });
  pos.set(state.you, { x: 50, y: 74 });
  return pos;
}

function renderGame() {
  const s = state;
  const me = s.players.find((p) => p.id === s.you);
  const nameOf = (id) => esc(s.players.find((p) => p.id === id)?.name || '?');
  const pos = seatPositions();

  $('#info').innerHTML = `${s.settings.gameMode === 'ilegal' ? '<b class="badge">ILEGAL</b> ' : ''}Room <b>${s.code}</b> · Ronde <b>${s.round}</b>${s.target ? ` · Kartu: <b class="target">${NAMES[s.target]}</b>` : ''}`;

  $('#seats').classList.toggle('crowd', s.players.length > 6);
  const d = s.deck;
  $('#deckinfo').innerHTML = d && s.target
    ? `<div>Isi dek: As ${d.perRank} · King ${d.perRank} · Queen ${d.perRank} · Jack ${d.perRank} · Joker ${d.jokers}</div>
       <div class="${s.claimed > d.perRank + d.jokers ? 'over' : ''}">Diklaim ${NAMES[s.target]}: <b>${s.claimed}</b> dari maks. ${d.perRank + d.jokers}${s.claimed > d.perRank + d.jokers ? ' · ADA YANG BOHONG!' : ''}</div>`
    : '';
  $('#seats').innerHTML = s.players.map((p, i) => {
    if (p.id === s.you) return '';
    const { x, y } = pos.get(p.id);
    const cls = ['seat', p.alive ? '' : 'dead', p.id === s.turnId ? 'turn' : ''].join(' ');
    return `<div class="${cls}" data-id="${p.id}" style="left:${x}%;top:${y}%;z-index:${Math.round(y)};--depth:${(0.75 + (y - 35) / 80).toFixed(2)}">
      <div class="sprite">${avatar(p.color, i, !p.alive)}</div>
      <div class="tag">${esc(p.name)}${p.connected ? '' : ' (putus)'}</div>
      <div class="meta">${p.alive ? `<span class="backs">${'<i></i>'.repeat(p.cards)}</span> 🔫 ${p.shots}×${s.settings.gameMode === 'ilegal' ? ` ✦${p.sk}` : ''}` : 'tersingkir'}</div>
    </div>`;
  }).join('');

  $('#pile').innerHTML = Array.from({ length: Math.min(s.pile, 14) }, (_, i) => `<i style="--r:${(i * 47) % 70 - 35}deg;--x:${(i * 23) % 40 - 20}px"></i>`).join('')
    + (s.lastPlay && s.phase === 'play' ? `<span>${nameOf(s.lastPlay.playerId)}: ${s.lastPlay.count} kartu</span>` : '');

  const speech = {
    intro: 'Selamat datang di Kedai Tipu…',
    shuffle: `${nameOf(s.shufflerId)}, silakan kocok kartunya.`,
    deal: `Ronde ini… <b>${NAMES[s.target]}</b>!`,
    play: `Mainkan <b>${NAMES[s.target]}</b>. Joker boleh.`,
    reveal: 'Buka kartunya!',
    roulette: s.roulette && `${nameOf(s.roulette.playerId)}, ambil pistolnya.`,
    result: s.roulette?.bang ? 'Waduh…' : 'Masih beruntung.',
    over: 'Kedai tutup!',
  };
  $('#speech').innerHTML = speech[s.phase] || '';
  $('#log').innerHTML = s.log.map((l) => `<li>${esc(l)}</li>`).join('');

  const myTurn = s.phase === 'play' && s.turnId === s.you;
  selected = new Set([...selected].filter((id) => s.hand.some((c) => c.id === id)));
  $('#status').innerHTML = !me.alive ? 'Kamu tersingkir. Tonton sampai selesai.'
    : myTurn ? (s.mustAccuse ? '<b>Kamu wajib menuduh!</b>' : `<b>Giliranmu.</b> Pilih 1–${s.settings.maxPlay} kartu.`)
      : s.phase === 'play' ? `Giliran ${nameOf(s.turnId)}` : '&nbsp;';
  $('#status').innerHTML += ` <small>🔫 sudah ditembak ${me.shots}×</small>`;
  $('#bottom').classList.toggle('turn', myTurn);
  $('#bottom').classList.toggle('spectator', !me.alive);
  renderSpy();
  renderHand();
}

function renderHand() {
  const s = state;
  const dealing = s.phase === 'deal';
  const myTurn = s.phase === 'play' && s.turnId === s.you;
  // saat giliranku mulai, kirim pilihan kartu yang sudah dipilih lebih dulu
  if (myTurn && !wasMyTurn && selected.size) socket.emit('select', { ids: [...selected] });
  wasMyTurn = myTurn;
  const mid = (s.hand.length - 1) / 2;
  const key = s.hand.map((c) => c.id + c.r).join();
  const hand = $('#hand');
  if (hand.dataset.key !== key) {
    hand.dataset.key = key;
    hand.innerHTML = s.hand.map((c, i) => `<button class="card${dealing ? ' dealt' : ''}" data-id="${c.id}" style="--a:${(i - mid) * 4}deg;--y:${Math.abs(i - mid) * 5}px;--d:${i * 0.18}s">${cardImg(c.r)}</button>`).join('');
  }
  hand.querySelectorAll('.card').forEach((b) => b.classList.toggle('sel', selected.has(b.dataset.id)));
  $('#playbtn').disabled = !myTurn || s.mustAccuse || !selected.size;
  $('#playbtn').textContent = selected.size ? `Lempar ${selected.size} kartu` : 'Lempar';
  $('#accusebtn').disabled = !myTurn || !s.lastPlay;
}

$('#hand').onclick = (e) => {
  const b = e.target.closest('.card');
  if (!b) return;
  const id = b.dataset.id;
  if (selected.has(id)) selected.delete(id);
  else if (selected.size < state.settings.maxPlay) selected.add(id);
  renderHand();
  socket.emit('select', { ids: [...selected] });
};
$('#playbtn').onclick = () => {
  socket.emit('play', { ids: [...selected] });
  selected.clear();
};
$('#accusebtn').onclick = () => socket.emit('accuse');

// ---------- jendela: kocok, buka kartu, roulette, pemenang ----------
function renderModal() {
  const s = state;
  const find = (id) => s.players.find((p) => p.id === id);
  const nameOf = (id) => esc(find(id)?.name || '?');
  const overlay = $('#overlay');
  const modal = $('#modal');
  if (!['shuffle', 'deal', 'reveal', 'roulette', 'result', 'over'].includes(s.phase)) {
    overlay.hidden = true;
    modalKey = '';
    return;
  }
  const key = `${s.round}:${s.phase}:${s.roulette?.n || 0}`;
  overlay.hidden = false;
  if (modalKey === key) return; // jangan ulang animasi
  modalKey = key;
  overlay.className = s.phase;
  const deck = (moving) => `<div class="deck${moving ? ' moving' : ''}">${Array.from({ length: 10 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</div>`;

  if (s.phase === 'shuffle') {
    const mine = s.shufflerId === s.you;
    modal.innerHTML = `<h2>Ronde ${s.round}</h2>${deck(false)}<p>${mine ? 'Giliran kamu mengocok!' : `Menunggu ${nameOf(s.shufflerId)} mengocok…`}</p>${mine ? '<button class="primary" id="doshuffle">Kocok kartu</button>' : ''}`;
    if (mine) $('#doshuffle').onclick = () => socket.emit('shuffle');
  } else if (s.phase === 'deal') {
    modal.innerHTML = `${deck(true)}<p>Kartu yang diminta penjaga bar:</p><div class="big">${cardImg(s.target)}</div><h2>${NAMES[s.target]}</h2>`;
  } else if (s.phase === 'reveal') {
    const r = s.reveal;
    if (r.blind) modal.innerHTML = `<h2>${nameOf(r.accuserId)} menunjuk ${nameOf(r.accusedId)} dengan Telunjuk Takdir!</h2><div class="dice">🎲</div><p>Peluang berhasil ${r.chance}%</p><p class="verdict" style="--d:1.8s">${r.lied ? 'KENA!' : 'MELESET!'} <b>${nameOf(r.loserId)}</b> harus main roulette.</p>`;
    else modal.innerHTML = `<h2>${nameOf(r.accuserId)} menuduh ${nameOf(r.accusedId)}!</h2>
      <div class="flips">${r.cards.map((c, i) => `<div class="flip" style="--d:${0.6 + i * 0.35}s"><div class="${c.r === s.target || c.r === 'JOKER' ? 'ok' : 'bad'}">${cardImg(c.r)}<i></i></div></div>`).join('')}</div>
      <p class="verdict" style="--d:${0.9 + r.cards.length * 0.35}s">${r.lied ? 'BOHONG!' : 'JUJUR!'} <b>${nameOf(r.loserId)}</b> harus main roulette.</p>`;
  } else if (s.phase === 'roulette' || s.phase === 'result') {
    const r = s.roulette;
    const mine = r.playerId === s.you;
    if (s.phase === 'roulette') {
      modal.innerHTML = `<h2>Rusian Roulette</h2><p>${mine ? 'Giliranmu menarik pelatuk.' : `${nameOf(r.playerId)} memegang pistol…`}</p>${revolver(s.settings.mode === 'revolver' ? s.settings.chambers : 6)}<p>Peluang kena: <b>${r.odds}%</b>${r.curse ? ' · 💀 terkutuk' : ''}${r.shield ? ' · 🛡 berjimat' : ''}</p>${mine ? `${xcards(r)}<button class="danger" id="dopull">Tarik pelatuk</button>` : ''}`;
      if (mine) {
        $('#dopull').onclick = () => socket.emit('pull');
        modal.querySelectorAll('.xuse').forEach((b) => { b.onclick = () => socket.emit('extra', { id: b.dataset.id }); });
      }
    } else if (r.skipped) {
      modal.innerHTML = `<h2 class="outcome">LOLOS!</h2><p>${nameOf(r.playerId)} memakai Kartu Lewati. Tidak ada tembakan.</p><div class="big skipped"><img src="cards/skip_${r.card.c}.jpg" alt="Kartu Lewati"></div>`;
    } else {
      modal.innerHTML = `<h2 class="outcome">…</h2><p>${nameOf(r.playerId)} menarik pelatuk</p>${revolver(s.settings.mode === 'revolver' ? s.settings.chambers : 6)}`;
      const gun = modal.querySelector('.gun');
      gun.classList.add('firing');
      setTimeout(() => {
        gun.classList.add(r.bang ? 'bang' : 'click');
        if (r.bang) overlay.classList.add('hit');
        const h = modal.querySelector('.outcome');
        h.textContent = r.bang ? 'DOR!' : r.saved ? 'MELESET! Jimat bekerja' : 'Klik… selamat';
        tone(r.bang ? 'bang' : 'click');
      }, 1500);
    }
  } else {
    const w = find(s.winnerId);
    const i = s.players.indexOf(w);
    modal.innerHTML = `<h2>${w ? `${esc(w.name)} menang!` : 'Game selesai'}</h2>${w ? `<p class="prize">Membawa pulang ${rupiah(s.settings.prize * s.players.length)}</p>` : ''}${w ? `<div class="winner">${avatar(w.color, i)}</div>` : ''}
      ${s.you === s.hostId ? '<button class="primary" id="again">Main lagi</button>' : '<p>Menunggu host untuk main lagi…</p>'}<button id="quit">Keluar</button>`;
    const bp = s.boss && find(s.boss.playerId);
    const bossHead = s.bossResult === 'lose'
      ? `<h2>Bartender menang!</h2><p>${esc(bp?.name || '')} pulang dengan tangan kosong.</p><div class="winner">${avatar('#3b3b46', 0, false, true)}</div>`
      : s.bossResult === 'win' && w
        ? `<h2>${esc(w.name)} mengalahkan bartender!</h2><p class="prize">Membawa pulang ${rupiah(s.settings.prize * s.players.length)} dan kini menjadi bartender baru.</p><div class="winner">${avatar(w.color, i, false, true)}</div>`
        : '';
    if (bossHead) {
      modal.querySelectorAll('h2, .prize, .winner').forEach((e) => e.remove());
      modal.insertAdjacentHTML('afterbegin', bossHead);
    }
    if ($('#again')) $('#again').onclick = () => socket.emit('again');
    $('#quit').onclick = () => $('.leave').click();
  }
}

// ---------- cerita pembuka ----------
const SLIDES = [
  () => 'Malam itu hujan deras. Sebuah undangan tanpa nama membawamu ke bar di ujung gang — Kedai Tipu.',
  (n) => `Di dalam, ${n} orang sudah duduk mengelilingi satu meja bundar. Bartender hanya tersenyum, lalu mulai mengocok kartu.`,
  (n, fee) => `Di atas meja terbuka sebuah koper berisi ${rupiah(n * fee)}. Tiap orang menyetor ${rupiah(fee)}. Hanya satu yang boleh membawanya pulang.`,
  () => 'Aturannya sederhana: berbohonglah dengan meyakinkan. Kalau ketahuan… tarik pelatuknya. Selamat bermain.',
];
const SLIDES_ILG = [
  () => 'Malam itu kamu menerima kartu tanpa nama, dengan satu alamat: pintu belakang Kedai Tipu, turun lewat tangga yang tidak pernah ada di peta.',
  (n) => `Di ruang bawah tanah, ${n} orang sudah menunggu di bawah satu lampu. Tidak ada aturan tertulis, hanya satu: jangan percaya siapa pun.`,
  () => 'Di sini semua orang membawa sesuatu yang terlarang: ramuan, jimat, dan kartu ekstra yang bisa membalik nasib atau menghapus peluru.',
  (n, fee) => `Koper berisi ${rupiah(n * fee)} menunggu satu orang saja. Curang itu sah, asal tidak ketahuan. Selamat bermain.`,
];
const winnerName = () => state.players.find((p) => p.id === state.winnerId)?.name || 'Seseorang';
const WIN_SLIDES = [
  (n, fee, w) => `Pelatuk terakhir berbunyi. Satu per satu kursi di meja bundar itu kosong, sampai hanya ${w} yang masih duduk di sana.`,
  (n, fee, w) => `Bartender menutup buku kasnya, lalu menggeser koper ke depan ${w}. ${rupiah(n * fee)} kini miliknya.`,
  (n, fee, w) => `Fajar menyingsing di luar Kedai Tipu. ${w} melangkah pergi membawa koper dan cerita yang tidak akan dipercaya siapa pun.`,
];
const WIN_SLIDES_ILG = [
  (n, fee, w) => `Lampu bawah tanah berkedip, lalu ruangan jadi hening. Hanya ${w} yang masih bernapas di meja itu.`,
  (n, fee, w) => `Tidak ada yang bertanya bagaimana caranya. Koper dibuka: ${rupiah(n * fee)}, dan semua utang malam ini lunas.`,
  (n, fee, w) => `${w} menaiki tangga menuju pagi. Di belakangnya, pintu itu terkunci lagi. Sampai malam berikutnya.`,
];
const BOSS_INTRO = [
  (n, fee, w) => `Hanya satu orang tersisa di meja: ${w}. Bartender berhenti mengelap gelas dan menatap koper berisi ${rupiah(n * fee)} di depanmu.`,
  () => '"Belum pernah ada yang pulang membawa uang ini," katanya pelan. "Kedai ini tidak terima kalah."',
  () => 'Ia mengocok satu dek kartu. "Blackjack. Tiga ronde, siapa menang dua kali, dialah pemilik koper dan kedai ini."',
];
const BOSS_WIN = [
  (n, fee, w) => `Kartu terakhir terbuka. Bartender terdiam, lalu mendorong koper ${rupiah(n * fee)} ke arah ${w}. Tidak ada sepatah kata pun.`,
  () => 'Sesuai aturan kedai, yang kalah menghadapi pelatuknya sendiri. Bartender mengambil revolver itu dengan tangan gemetar… dan menarik pelatuknya.',
  (n, fee, w) => `Malam itu juga, celemek berpindah tangan. ${w} kini berdiri di balik meja bar, dan pintu Kedai Tipu terbuka untuk pemain berikutnya.`,
];
const BOSS_LOSE = [
  () => 'Bartender tersenyum tipis dan menarik koper itu kembali ke sisinya. "Sudah kubilang, kedai ini tidak pernah kalah."',
  (n, fee, w) => `${w} berjalan keluar menembus hujan, tanpa koper dan tanpa sepatah kata. Pintu Kedai Tipu menutup di belakangnya.`,
];
const storyWho = () => (state.game === 'sub' ? subWho() : state.players.find((p) => p.id === (state.boss?.playerId || state.winnerId))?.name || 'Seseorang');
let winSeen = false;
let story = null;

function startStory(kind = 'intro') {
  if (story) return;
  const ilg = state.settings.gameMode === 'ilegal';
  const [slides, pre] = {
    intro: ilg ? [SLIDES_ILG, 'ilg'] : [SLIDES, ''],
    win: ilg ? [WIN_SLIDES_ILG, 'winilg'] : [WIN_SLIDES, 'win'],
    bossintro: [BOSS_INTRO, 'boss'],
    subintro: [SUB_INTRO, 'sub'],
    subemerg: [SUB_EMERG, 'subemerg'],
    subascend: [SUB_ASCEND, 'subascend'],
    subkey: [SUB_KEY, 'subkey'],
    subcut: [SUB_CUT, 'subcut'],
    subcrew: [SUB_CREW, 'subcrew'],
    subsab: [SUB_SAB, 'subsab'],
    bosswin: [BOSS_WIN, 'bosswin'],
    bosslose: [BOSS_LOSE, 'bosslose'],
  }[kind];
  story = { kind, idx: 0, full: '', typing: false, done: false, slides, pre };
  $('#story').hidden = false;
  $('#stWait').hidden = true;
  $('#stDots').innerHTML = story.slides.map(() => '<i></i>').join('');
  showSlide();
}
function stopTimers() {
  clearInterval(story?.typer);
  clearTimeout(story?.auto);
}
function showSlide() {
  stopTimers();
  [...$('#stDots').children].forEach((d, i) => d.classList.toggle('on', i <= story.idx));
  const img = $('#stImg');
  img.classList.remove('show');
  void img.offsetWidth; // ulang animasi
  img.style.backgroundImage = `url(story/${story.pre}${story.idx + 1}.jpg)`;
  img.classList.add('show');
  if (story.idx === 0 && story.kind === 'intro') tone(story.pre ? 'knock' : 'thunder');
  if (story.idx === 0 && story.kind === 'bossintro') tone('s_curse');
  if (story.idx === 0 && story.kind === 'subintro') tone('sonar');
  if (story.idx === 0 && story.kind === 'subemerg') tone('alarm');
  if (story.idx === 0 && story.kind === 'subascend') tone('sonar');
  story.full = story.slides[story.idx](state.players.length, state.settings.prize, story.kind === 'intro' ? '' : storyWho());
  story.typing = true;
  let pos = 0;
  $('#stText').textContent = '';
  story.typer = setInterval(() => {
    $('#stText').textContent = story.full.slice(0, ++pos);
    if (pos % 3 === 0) tone('type');
    if (pos >= story.full.length) finishTyping();
  }, 38);
}
function finishTyping() {
  stopTimers();
  story.typing = false;
  $('#stText').textContent = story.full;
  story.auto = setTimeout(nextSlide, 5500);
}
function nextSlide() {
  if (!story || story.done) return;
  if (story.typing) return finishTyping();
  if (++story.idx >= story.slides.length) return endStory();
  showSlide();
}
function endStory() {
  if (!story || story.done) return;
  stopTimers();
  story.done = true;
  if (['win', 'bosswin', 'bosslose', 'subcrew', 'subsab', 'subkey', 'subcut'].includes(story.kind)) {
    winSeen = true;
    hideStory();
    modalKey = '';
    if (state.game === 'sub') renderSub();
    else renderModal();
    return;
  }
  $('#stWait').textContent = story.kind === 'bossintro' ? 'Bartender menyiapkan kartu…' : 'Menunggu pemain lain…';
  $('#stWait').hidden = false;
  if (story.kind === 'intro' || story.kind === 'subintro' || story.kind === 'subemerg' || story.kind === 'subascend' || state.boss?.playerId === state.you) socket.emit('skip');
}
function hideStory() {
  stopTimers();
  story = null;
  $('#story').hidden = true;
}
$('#story').onclick = nextSlide;
$('#stSkip').onclick = (e) => {
  e.stopPropagation();
  endStory();
};

socket.on('state', (s) => {
  state = s;
  if (s.phase !== 'over') winSeen = false;
  document.body.classList.toggle('sub-mode', s.game === 'sub');
  document.body.classList.toggle('un-mode', s.game === 'uno');
  document.body.classList.toggle('kc-mode', s.game === 'kecil');
  if (s.game === 'kecil') {
    hideStory();
    deadline = s.msLeft ? Date.now() + s.msLeft : 0;
    $('#skills').hidden = true; $('#extras').hidden = true; $('#overlay').hidden = true;
    show('kc');
    renderKc();
    return;
  }
  if (s.game === 'uno') {
    hideStory();
    deadline = s.msLeft ? Date.now() + s.msLeft : 0;
    $('#skills').hidden = true; $('#extras').hidden = true; $('#overlay').hidden = true;
    show('uno');
    renderUno();
    return;
  }
  if (s.phase === 'intro') startStory('intro');
  else if (s.phase === 'sintro') startStory('subintro');
  else if (s.phase === 'bossintro') startStory('bossintro');
  else if (s.phase === 'sfin' && s.sub && s.sub.final && !s.sub.final.started) startStory(s.sub.final.type === 'crew' ? 'subemerg' : 'subascend');
  else if (s.phase === 'over' && !winSeen) startStory(s.game === 'sub' ? (s.sub.how === 'key' ? 'subkey' : s.sub.how === 'cut' ? 'subcut' : s.sub.winner === 'crew' ? 'subcrew' : 'subsab') : s.bossResult === 'win' ? 'bosswin' : s.bossResult === 'lose' ? 'bosslose' : 'win');
  else hideStory();
  deadline = s.msLeft ? Date.now() + s.msLeft : 0;
  if (s.game === 'sub') {
    $('#skills').hidden = true;
    $('#extras').hidden = true;
    $('#overlay').hidden = true;
    if (s.phase === 'lobby') { show('lobby'); renderLobby(); } else { show('sub'); renderSub(); }
    return;
  }
  if (s.phase === 'lobby') {
    show('lobby');
    renderLobby();
    $('#overlay').hidden = true;
    modalKey = '';
  } else if (s.phase === 'boss') {
    show('boss');
    renderBoss();
    $('#overlay').hidden = true;
    modalKey = '';
  } else {
    show('game');
    renderGame();
    renderModal();
  }
  document.body.classList.toggle('illegal', s.settings.gameMode === 'ilegal');
  renderSkills();
  renderExtras();
});
// suara dor/klik diputar bersamaan dengan animasi pistol
socket.on('fx', (e) => {
  if (e.type.startsWith('kc.')) return kcFx(e);
  if (e.type.startsWith('un.')) return unFx(e);
  if (e.type.startsWith('sub')) return subFx(e);
  if (e.type === 'skill') return skillEffect(e);
  if (e.type === 'extra') return extraEffect(e);
  if (e.type === 'bjresult') return bossFlash(e.result);
  if (['bjdeal', 'bjdraw', 'bjflip'].includes(e.type)) return tone('card');
  if (e.type !== 'bang' && e.type !== 'click') tone(e.type);
});
window.addEventListener('resize', () => state && state.phase !== 'lobby' && (!state.game || state.game === 'kedai') && renderGame());
setInterval(() => {
  const left = deadline ? Math.ceil((deadline - Date.now()) / 1000) : 0;
  $('#timer').textContent = state?.phase === 'play' && left > 0 ? `⏱ ${left}` : '';
}, 250);

// ---------- skill (mode ilegal) ----------
let skillOpen = null;
let skillTarget = null;
const isMyTurn = () => state.phase === 'play' && state.turnId === state.you;

function renderSkills() {
  const box = $('#skills');
  const me = state?.players.find((p) => p.id === state.you);
  const on = state && state.settings.gameMode === 'ilegal' && !['lobby', 'intro', 'over', 'bossintro', 'boss'].includes(state.phase) && me?.alive;
  if (!on) {
    box.hidden = true;
    closeSkill();
    return;
  }
  box.hidden = false;
  const ready = isMyTurn();
  box.innerHTML = `<div class="label">${state.skills.length ? `Skill${ready ? '' : ' · tunggu giliran'}` : 'Skill habis'}</div>`
    + state.skills.map((id) => `<button class="skillbtn${ready ? ' ready' : ''}" data-id="${id}" style="--c:${SKILL_META[id].color}" aria-label="${SKILL_META[id].name}">${SKILL_META[id].icon}<span>${SKILL_META[id].name}</span></button>`).join('');
  if (skillOpen) renderSkillModal();
}

function closeSkill() {
  skillOpen = null;
  skillTarget = null;
  $('#skillmodal').hidden = true;
}

function renderSkillModal() {
  if (!skillOpen || !state.skills.includes(skillOpen)) return closeSkill();
  const m = SKILL_META[skillOpen];
  const foes = state.players.map((p, i) => ({ p, i })).filter(({ p }) => p.alive && p.id !== state.you);
  if (skillTarget && !foes.some(({ p }) => p.id === skillTarget)) skillTarget = null;
  const turn = isMyTurn();
  const why = !turn ? 'Skill hanya bisa dipakai saat giliranmu.' : m.target && !skillTarget ? 'Pilih satu lawan dulu.' : '';
  const box = $('#skillmodal');
  box.hidden = false;
  box.innerHTML = `<div class="skillpanel" style="--c:${m.color}">
    <div class="bigicon">${m.icon}</div>
    <h2>${m.name}</h2>
    <p>${m.desc}</p>
    ${m.target ? `<div class="tgtlabel">Pilih sasaran:</div><div class="tgts">${foes.map(({ p, i }) => `<button class="tgt${skillTarget === p.id ? ' sel' : ''}" data-id="${p.id}">${avatar(p.color, i)}<span>${esc(p.name)}</span><small>${p.cards} kartu</small></button>`).join('')}</div>` : ''}
    <p class="why">${why}</p>
    <div class="row">
      <button id="skuse" class="primary" ${why ? 'disabled' : ''}>Gunakan skill</button>
      <button id="skcancel">Batal</button>
    </div>
  </div>`;
}

$('#skills').onclick = (e) => {
  const b = e.target.closest('.skillbtn');
  if (!b) return;
  skillOpen = b.dataset.id;
  skillTarget = null;
  renderSkillModal();
};
$('#skillmodal').onclick = (e) => {
  if (e.target.id === 'skillmodal' || e.target.id === 'skcancel') return closeSkill();
  const t = e.target.closest('.tgt');
  if (t) {
    skillTarget = t.dataset.id;
    return renderSkillModal();
  }
  if (e.target.id === 'skuse') {
    socket.emit('skill', { id: skillOpen, target: skillTarget });
    closeSkill();
  }
};

let toastTimer;
function showToast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 3500);
}
socket.on('toast', showToast);

let resultTimer;
socket.on('skillresult', ({ skill, text }) => {
  const m = SKILL_META[skill];
  const box = $('#skillresult');
  box.style.setProperty('--c', m.color);
  box.innerHTML = `<div class="ico">${m.icon}</div><div><b>${m.name}</b><p>${esc(text)}</p></div>`;
  box.hidden = false;
  clearTimeout(resultTimer);
  resultTimer = setTimeout(() => { box.hidden = true; }, 12000);
});
$('#skillresult').onclick = () => { $('#skillresult').hidden = true; };

function skillEffect({ skill, from, to }) {
  const m = SKILL_META[skill];
  const name = (id) => esc(state?.players.find((p) => p.id === id)?.name || '?');
  const onMe = to && to === state?.you;
  const count = skill === 'sleight' ? 22 : 14;
  const sparks = Array.from({ length: count }, (_, i) => `<i style="--a:${Math.round((360 / count) * i + (i % 2) * 9)}deg;--d:${120 + (i * 53) % 170}px"></i>`).join('');
  const el = document.createElement('div');
  el.className = `sfx ${skill}${onMe ? ' onme' : ''}`;
  el.style.setProperty('--c', m.color);
  el.innerHTML = `<div class="sfx-ring"></div>${sparks}<div class="sfx-icon">${m.icon}</div>
    <div class="sfx-title">${m.name}</div>
    <div class="sfx-sub">${name(from)}${to ? ` → ${name(to)}` : ''}${onMe ? ' · kamu jadi sasaran!' : ''}</div>`;
  $('#skillfx').appendChild(el);
  tone(`s_${skill}`);
  if (skill === 'curse') {
    document.body.classList.add('shake');
    setTimeout(() => document.body.classList.remove('shake'), 700);
  }
  setTimeout(() => el.remove(), 2800);
}

// ---------- kartu ekstra (mode ilegal) ----------
let seenExtras = new Set();

function xcards(r) {
  if (!state.extras.length) return '';
  const other = esc(state.players.find((p) => p.id === r.otherId)?.name || '?');
  return `<div class="xlabel">Kartu ekstra-mu. Pakai untuk selamat:</div><div class="xcards">${state.extras.map((c) => `<button class="xuse" data-id="${c.id}"><img src="cards/${EXTRA_META[c.k].img}_${c.c}.jpg" alt="${EXTRA_META[c.k].name}"><span>${c.k === 'reverse' ? `Balik ke ${other}` : 'Lewati'}</span></button>`).join('')}</div>`;
}

function renderExtras() {
  const box = $('#extras');
  const me = state?.players.find((p) => p.id === state.you);
  const on = state && state.settings.gameMode === 'ilegal' && !['lobby', 'intro', 'over', 'bossintro', 'boss'].includes(state.phase) && me?.alive && state.extras.length;
  if (!on) {
    box.hidden = true;
    if (!state || ['lobby', 'intro'].includes(state.phase)) seenExtras = new Set();
    return;
  }
  const fresh = state.extras.filter((c) => !seenExtras.has(c.id));
  state.extras.forEach((c) => seenExtras.add(c.id));
  if (fresh.length) showToast(`Kamu dapat ${fresh.length} kartu ekstra! Dipakai saat kamu harus roulette.`);
  box.hidden = false;
  box.innerHTML = `<div class="label">Kartu ekstra · dipakai saat kena roulette</div><div class="xtray">${state.extras.map((c, i) => `<div class="xc${fresh.includes(c) ? ' new' : ''}" style="--r:${(i - (state.extras.length - 1) / 2) * 6}deg" title="${EXTRA_META[c.k].name}: ${EXTRA_META[c.k].desc}"><img src="cards/${EXTRA_META[c.k].img}_${c.c}.jpg" alt="${EXTRA_META[c.k].name}"></div>`).join('')}</div>`;
}
$('#extras').onclick = (e) => {
  const c = e.target.closest('.xc');
  if (c) showToast(c.title);
};

function extraEffect({ kind, color, from, to }) {
  const name = (id) => esc(state?.players.find((p) => p.id === id)?.name || '?');
  const meta = EXTRA_META[kind];
  const sparks = Array.from({ length: 28 }, (_, i) => `<i style="--a:${i * 13}deg;--d:${110 + (i * 59) % 200}px;--k:${Object.values(EXTRA_COLORS)[i % 4]}"></i>`).join('');
  const el = document.createElement('div');
  el.className = `sfx xfx x-${kind}`;
  el.style.setProperty('--c', EXTRA_COLORS[color]);
  el.innerHTML = `<div class="sfx-ring"></div>${sparks}<img class="xcard" src="cards/${meta.img}_${color}.jpg" alt="">
    <div class="sfx-title">${kind === 'reverse' ? 'Balik!' : 'Lewati!'}</div>
    <div class="sfx-sub">${kind === 'reverse' ? `${name(from)} melempar pistol ke ${name(to)}` : `${name(from)} lolos dari pelatuk`}</div>`;
  $('#skillfx').appendChild(el);
  tone(`x_${kind}`);
  setTimeout(() => el.remove(), 2800);
}

// ---------- penonton: pemain yang sudah tersingkir ----------
function renderSpy() {
  const box = $('#spy');
  const s = state;
  if (!s.spy) {
    box.hidden = true;
    return;
  }
  box.hidden = false;
  box.innerHTML = '<div class="spyhead">Kamu tersingkir. Ini tangan pemain yang masih hidup, hanya kamu yang melihat.</div><div class="spygrid">'
    + s.spy.map((e) => {
      const p = s.players.find((q) => q.id === e.id);
      const turn = s.turnId === e.id && s.phase === 'play';
      return `<div class="spyrow${turn ? ' turn' : ''}"><div class="spyname">${esc(p.name)}${turn ? (e.sel.length ? ` · memilih ${e.sel.length} kartu` : ' · giliran') : ''}</div>
        ${e.skills.length ? `<div class="spyskills"><small>Skill:</small>${e.skills.map((id) => `<span class="chip" style="--c:${SKILL_META[id].color}" title="${SKILL_META[id].desc}">${SKILL_META[id].icon}${SKILL_META[id].name}</span>`).join('')}</div>` : ''}
        <div class="spycards">${e.hand.map((c) => `<img class="${e.sel.includes(c.id) ? 'pick' : ''}" src="cards/${c.r}.jpg" alt="${NAMES[c.r]}">`).join('')}${e.extras.length ? '<span class="xlbl">Ekstra</span>' : ''}${e.extras.map((c) => `<img class="xtra" src="cards/${EXTRA_META[c.k].img}_${c.c}.jpg" alt="${EXTRA_META[c.k].name}">`).join('')}</div></div>`;
    }).join('') + '</div>';
}

// ---------- boss fight: blackjack ----------
const SUIT = { S: '♠', H: '♥', D: '♦', C: '♣' };
let bossSeen = { round: 0, p: 0, d: 0, hidden: true };
$('#bsKeeper').innerHTML = avatar('#3b3b46', 0, false, true);
const BJ_IMG = new Set(['S', 'H', 'D', 'C'].flatMap((st) => ['2', '3', '4', '5', '6', '7', '8', '9', '10'].map((k) => k + st)).concat(['AS', 'KS', 'QS', 'JS']));
const pcard = (c) => (c && BJ_IMG.has(c.k + c.s)
  ? `<div class="pc img"><img src="cards/bj_${c.k}${c.s}.jpg" alt="${c.k}${SUIT[c.s]}" draggable="false"></div>`
  : c
  ? `<div class="pc${c.s === 'H' || c.s === 'D' ? ' red' : ''}"><span class="tl">${c.k}<br>${SUIT[c.s]}</span><span class="mid">${SUIT[c.s]}</span><span class="br">${c.k}<br>${SUIT[c.s]}</span></div>`
  : '<div class="pc back"></div>');

function renderBoss() {
  const s = state;
  const b = s.boss;
  const mine = b.playerId === s.you;
  const who = esc(s.players.find((p) => p.id === b.playerId)?.name || '?');
  $('#bsInfo').innerHTML = `<b class="badge">BOSS</b> Blackjack · Ronde ${b.round}`;
  $('#bsScore').innerHTML = `${who} <b>${b.wins.p}</b> – <b>${b.wins.b}</b> Bartender`;
  if (bossSeen.round !== b.round) bossSeen = { round: b.round, p: 0, d: 0, hidden: true };
  const dealer = $('#bsDealer');
  const player = $('#bsPlayer');
  dealer.innerHTML = b.dealer.map(pcard).join('');
  player.innerHTML = b.hand.map(pcard).join('');
  const deck = $('#bsDeck').getBoundingClientRect();
  const fly = (row, from) => [...row.children].forEach((el, i) => {
    if (i < from) return;
    const r = el.getBoundingClientRect();
    el.animate([
      { transform: `translate(${deck.left - r.left}px, ${deck.top - r.top}px) rotate(-25deg) scale(.7)`, opacity: 0.2 },
      { transform: 'none', opacity: 1 },
    ], { duration: 550, delay: (i - from) * 220, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' });
  });
  fly(dealer, bossSeen.d);
  fly(player, bossSeen.p);
  if (bossSeen.hidden && !b.hidden && dealer.children[1]) dealer.children[1].animate([{ transform: 'rotateY(90deg)' }, { transform: 'none' }], { duration: 500 });
  bossSeen.p = b.hand.length;
  bossSeen.d = b.dealer.length;
  bossSeen.hidden = b.hidden;
  $('#bsDealerTotal').textContent = b.hidden ? `Bartender: ${b.dTotal} + ?` : `Bartender: ${b.dTotal}${b.dTotal > 21 ? ' (bust)' : ''}`;
  $('#bsPlayerTotal').textContent = `${s.players.find((p) => p.id === b.playerId)?.name}: ${b.pTotal}${b.pTotal > 21 ? ' (bust)' : ''}`;
  $('#bsActions').hidden = !mine;
  $('#bshit').disabled = !(mine && b.stage === 'player');
  $('#bsstand').disabled = !(mine && b.stage === 'player');
  const msg = {
    player: mine ? 'Giliranmu: ambil kartu atau cukup?' : `${who} sedang berpikir…`,
    wait: '…',
    dealer: 'Bartender membuka kartunya…',
    result: b.result === 'win' ? (b.reason === 'dealerbust' ? 'Bartender bust! Ronde ini milik pemain.' : 'Pemain menang ronde ini!')
      : b.result === 'lose' ? (b.reason === 'bust' ? 'Bust! Lebih dari 21.' : 'Bartender menang ronde ini.') : 'Seri! Ronde diulang.',
  }[b.stage] || '';
  $('#bsMsg').textContent = msg;
  $('#bsMsg').className = b.stage === 'result' ? b.result : '';
}
$('#bshit').onclick = () => socket.emit('bjhit');
$('#bsstand').onclick = () => socket.emit('bjstand');

function bossFlash(result) {
  const map = { win: ['#4cd97b', 'PEMAIN MENANG'], lose: ['#ff3b30', 'BARTENDER MENANG'], push: ['#b0b0b0', 'SERI'] };
  const [c, text] = map[result];
  const el = document.createElement('div');
  el.className = 'sfx bj';
  el.style.setProperty('--c', c);
  el.innerHTML = `<div class="sfx-ring"></div><div class="sfx-title">${text}</div>`;
  $('#skillfx').appendChild(el);
  tone(result === 'win' ? 'win' : result === 'lose' ? 's_curse' : 'click');
  setTimeout(() => el.remove(), 2800);
}

$('#homeHelp').onclick = () => showHelp(document.querySelector('input[name=mode]:checked').value === 'ilegal' ? 'kedai' : ({ standar: 'kedai', sub: 'sub', uno: 'uno', kecil: 'kecil' })[document.querySelector('input[name=mode]:checked').value] || 'kedai');
$('#lobbyHelp').onclick = () => showHelp(helpFor());
