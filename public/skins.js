// ---------- skin karakter & seruan ----------
const SKINS = [
  { n: 'Bimu', pitch: 0.9, lines: ['Bismillah, gaskeun!', 'Sabar ya, namanya juga main', 'CHUDD LUUU!', 'Alhamdulillah, rezeki anak soleh', 'Astaghfirullah, kok bisa?!'] },
  { n: 'Upuc', pitch: 1.0, lines: ['Santai aja, bro', 'CHUDD LUUU!', 'Gitu doang?', 'Tenang, masih panjang', 'Wkwk makasih kartunya'] },
  { n: 'Faild', pitch: 1.35, lines: ['Maaf Pak, izin menang', 'Belum ngerjain PR nih', 'Ini mah soal gampang', 'Bu guru, dia nyontek!', 'Jam kosong, UNO jalan terus'] },
  { n: 'Fairs', pitch: 0.8, lines: ['Hah? Nggak denger', 'CHUDD LUUU!', 'Lagunya enak banget', 'Volume naik, mental naik', 'Lanjut, lagi fokus'] },
  { n: 'Iskan', pitch: 1.15, lines: ['Merah itu keberuntungan!', 'CHUDD LUUU!', 'Awas, giliranku!', 'Siapa yang berani lawan?', 'Ayo, siapa takut'] },
  { n: 'Raysa', pitch: 1.05, lines: ['Gas pol!', 'CHUDD LUUU!', 'Mainnya yang bersih dong', 'Tim kita yang menang', 'Kartu ini bukan dosa, ya'] },
  { n: 'Raggna', pitch: 1.1, lines: ['Tas siap, kartu siap!', 'CHUDD LUUU!', 'Ngegas dari awal!', 'Jangan baper, kalah itu wajar', 'Maroon selalu bangkit'] },
  { n: 'Ankar', pitch: 0.95, lines: ['Rapat dulu, baru main kartu', 'CHUDD LUUU!', 'Sesuai prosedur, ya', 'Kartu ini sudah saya approve', 'Mohon maaf, saya lembur'] },
];
let MYSKIN = 0; let TAUNT_VOICE = true;
try { const v = parseInt(localStorage.getItem('skin'), 10); if (v >= 0 && v < SKINS.length) MYSKIN = v; TAUNT_VOICE = localStorage.getItem('tauntVoice') !== '0'; } catch (_) {}
const skinImg = (i, cls = '') => `<img class="skinThumb ${cls}" src="skins/s${i}.webp" alt="${SKINS[i].n}" draggable="false">`;
const skinGrid = (cur) => SKINS.map((s, i) => `<button type="button" class="skinOpt${i === cur ? ' sel' : ''}" data-skin="${i}" role="radio" aria-checked="${i === cur}" title="${s.n}">${skinImg(i)}<span>${s.n}</span></button>`).join('');

function chooseSkin(i) {
  MYSKIN = i; try { localStorage.setItem('skin', String(i)); } catch (_) {}
  if (typeof state !== 'undefined' && state) socket.emit('skin', { i });
  renderSkinRow();
  const p = document.querySelector('.skinPop .skinGrid'); if (p) p.innerHTML = skinGrid(MYSKIN);
}
function renderSkinRow() { const r = document.querySelector('#skinRow'); if (r) r.innerHTML = skinGrid(MYSKIN); }
renderSkinRow();
document.addEventListener('click', (e) => {
  const b = e.target.closest('.skinOpt'); if (b) { chooseSkin(+b.dataset.skin); if (typeof tone === 'function') tone('click'); }
});

// ---------- tombol melayang: ganti skin (lobi) & seruan (saat main) ----------
function popClose() { document.querySelectorAll('.skinPop').forEach((p) => p.remove()); }
function popOpen(html, cls) {
  popClose();
  const d = document.createElement('div'); d.className = 'skinPop ' + (cls || ''); d.innerHTML = html;
  document.body.appendChild(d); return d;
}
const fabSkin = Object.assign(document.createElement('button'), { id: 'skinFab', className: 'fab', type: 'button', hidden: true, innerHTML: '🎭 Skin' });
const fabTaunt = Object.assign(document.createElement('button'), { id: 'tauntFab', className: 'fab', type: 'button', hidden: true, innerHTML: '💬 Seru' });
document.body.append(fabSkin, fabTaunt);
fabSkin.onclick = () => {
  if (document.querySelector('.skinPop.sk')) return popClose();
  const d = popOpen(`<h4>Pilih skin</h4><div class="skinGrid">${skinGrid(MYSKIN)}</div>`, 'sk');
};
let tauntLast = 0;
fabTaunt.onclick = () => {
  if (document.querySelector('.skinPop.ta')) return popClose();
  const sk = (state && state.skinIds && state.skinIds[state.you]) || MYSKIN;
  const d = popOpen(`<h4>Seruan ${SKINS[sk].n}</h4>${SKINS[sk].lines.map((l, i) => `<button type="button" class="tbtn" data-i="${i}">${l}</button>`).join('')}<label class="tvoice"><input type="checkbox" id="tVoice" ${TAUNT_VOICE ? 'checked' : ''}> 🔊 Suara</label>`, 'ta');
  d.onclick = (e) => {
    const t = e.target.closest('.tbtn'); if (t) { if (Date.now() - tauntLast < 1400) return; tauntLast = Date.now(); socket.emit('taunt', { i: +t.dataset.i }); popClose(); }
    if (e.target.id === 'tVoice') { TAUNT_VOICE = e.target.checked; try { localStorage.setItem('tauntVoice', TAUNT_VOICE ? '1' : '0'); } catch (_) {} }
  };
};
document.addEventListener('click', (e) => { if (!e.target.closest('.skinPop, .fab')) popClose(); });
setInterval(() => {
  const inRoom = typeof state !== 'undefined' && state;
  fabSkin.hidden = !(inRoom && state.phase === 'lobby');
  fabTaunt.hidden = !(inRoom && state.phase !== 'lobby');
  if (!inRoom) popClose();
}, 400);

// ---------- gelembung seruan ----------
function tauntAnchor(pid) {
  return document.querySelector(`.unSeat[data-pid="${pid}"] .sprite`) || document.querySelector(`.seat[data-id="${pid}"] .sprite`) || null;
}
socket.on('taunt', (t) => {
  const sk = SKINS[t.skin] || SKINS[0]; const text = sk.lines[t.i]; if (!text) return;
  const el = tauntAnchor(t.pid); let x, y;
  if (el) { const r = el.getBoundingClientRect(); x = r.left + r.width / 2; y = Math.max(46, r.top - 6); }
  else if (t.pid === (state && state.you)) { x = innerWidth / 2; y = innerHeight - 230; }
  else { x = innerWidth / 2; y = 90; }
  x = Math.min(innerWidth - 110, Math.max(110, x));
  document.querySelectorAll(`.tBubble[data-pid="${t.pid}"]`).forEach((b) => b.remove());
  const b = document.createElement('div'); b.className = 'tBubble'; b.dataset.pid = t.pid;
  b.style.cssText = `left:${x}px;top:${y}px`;
  b.innerHTML = `<small>${esc(t.name)}</small><b>${esc(text)}</b>`;
  document.body.appendChild(b); setTimeout(() => b.remove(), 3200);
  if (typeof tone === 'function') tone('point');
  if (TAUNT_VOICE && 'speechSynthesis' in window) {
    try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text.replace(/CHUDD LUUU/, 'Chud lu')); u.lang = 'id-ID'; u.pitch = sk.pitch; u.rate = 1.05; u.volume = 0.9; speechSynthesis.speak(u); } catch (_) {}
  }
});
