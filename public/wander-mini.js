'use strict';
// WANDERLAND - layar minigame (4 permainan) dan layar hasil akhir.
const PADC = ['#e53935', '#1e88e5', '#43a047', '#fdd835'];
let MG = { key: '', seq: [], start: 0, raf: 0, moves: [], lane: 1, dead: false, sent: false, judged: 0, lastMove: -999, timers: [] };
const mgClear = () => { cancelAnimationFrame(MG.raf); MG.timers.forEach(clearTimeout); MG.timers = []; };
function wlRenderMini() {
  const m = state.w.mini; const el = $('#wlMini');
  if (!m) { if (!el.hidden) { el.hidden = true; mgClear(); MG.key = ''; el.innerHTML = ''; } return; }
  el.hidden = false;
  const key = `${m.type}|${m.phase}|${['reaction', 'memory'].includes(m.type) ? m.done : ''}`;
  if (key !== MG.key) { mgClear(); MG.key = key; mgBuild(m, el); }
  mgDyn(m);
}
const rewardLine = '<small>Rewards: 🥇 250 · 🥈 150 · 🥉 100 · others 50 Coins</small>';
function mgBuild(m, el) {
  const head = `<h2>${m.name}</h2>`;
  const wrap = (inner) => { el.innerHTML = `<div class="wlcard wlMG">${head}${inner}<div style="display:flex;gap:12px;align-items:center"><span class="wlChip" id="wlMiniTimer"></span><span class="wlChip" id="wlMiniCnt"></span></div></div>`; };
  if (m.phase === 'intro') {
    MG.start = 0;
    wrap(`<p>${m.how}</p>${rewardLine}<div class="wlCount" id="wlCount">…</div><p class="wlNote">Get ready!</p>`);
    return;
  }
  if (m.phase === 'done') {
    const rows = m.results.map((r) => { const p = wpl(r.id); return `<div class="${r.id === state.you ? 'me' : ''}"><b>${r.rank}</b>${avatarMini(p)}<span class="grow">${esc(p.name)}</span><span>${esc(r.label)}</span><span style="color:#ffe08a">+${r.reward} 🪙</span></div>`; }).join('');
    el.innerHTML = `<div class="wlcard wlMG"><h2>${m.name}: results</h2><div class="wlRank">${rows}</div><p class="wlNote">Rewards are paid by the server. Back to the board shortly…</p></div>`;
    tone('point');
    return;
  }
  MG.start = Date.now() - m.elapsed;
  if (m.type === 'reaction') {
    wrap('<div class="wlReact" id="wlReact">Wait for green…</div><p class="wlNote">Tap as soon as it turns green. Too early = disqualified!</p>');
    const r = $('#wlReact');
    const go = () => { if (m.done || MG.tapped) return; MG.tapped = true; wsend({ a: 'mini', kind: 'tap' }); r.textContent = 'Locked in!'; r.style.opacity = '.6'; tone('click'); };
    r.addEventListener('pointerdown', go);
    MG.tapped = !!m.done;
    if (m.done) r.textContent = 'Locked in. Waiting…';
    else if (m.signal) { r.classList.add('go'); r.textContent = 'TAP NOW!'; }
  } else if (m.type === 'memory') {
    const pads = `<div class="wlPads">${PADC.map((c, i) => `<div class="wlPad" data-i="${i}" style="background:${c}"></div>`).join('')}</div>`;
    if (m.phase === 'show') {
      wrap(`<p><b>Watch the sequence…</b></p>${pads}`);
      m.seq.forEach((v, i) => { MG.timers.push(setTimeout(() => padFlash(v), 900 + i * 800 - m.elapsed)); });
    } else {
      MG.seq = [];
      wrap(`<p><b>Your turn!</b> Repeat the 6 colors <span id="wlSeqN">0/6</span></p>${pads}`);
      if (m.done) $('#wlSeqN').textContent = 'sent. Waiting…';
      else el.querySelector('.wlPads').addEventListener('pointerdown', (e) => {
        const p = e.target.closest('.wlPad'); if (!p || MG.seq.length >= 6 || state.w.mini.done) return;
        const i = +p.dataset.i; MG.seq.push(i); padFlash(i); $('#wlSeqN').textContent = `${MG.seq.length}/6`;
        if (MG.seq.length === 6) wsend({ a: 'mini', kind: 'seq', seq: MG.seq });
      });
    }
  } else if (m.type === 'coin') {
    wrap('<div class="wlArena" id="wlArena"></div><div id="wlCoinScore" class="wlNote"></div><p class="wlNote">Tap coins fast! Pink coins are worth 3.</p>');
    $('#wlArena').addEventListener('pointerdown', (e) => {
      const c = e.target.closest('.wlCoin'); if (!c) return;
      wsend({ a: 'mini', kind: 'claim', id: +c.dataset.id }); c.remove(); tone('click');
    });
  } else {
    wrap('<div class="wlPlat" id="wlPlat"><div class="lane" style="left:0"></div><div class="lane" style="left:33.33%"></div><div class="lane" style="left:66.66%;border:0"></div><div class="hero" id="wlHero"></div></div><div><button class="wb" id="wlPL">◀ Left</button> <button class="wb" id="wlPR">Right ▶</button></div><p class="wlNote">Arrow keys, A/D, or tap the left/right side. Survive 20 seconds!</p>');
    platStart(m);
  }
}
function padFlash(i) { const p = document.querySelector(`.wlPad[data-i="${i}"]`); if (!p) return; p.classList.add('lit'); tone(['click', 'point', 'card', 'throw'][i]); setTimeout(() => p.classList.remove('lit'), 450); }
function mgDyn(m) {
  const c = $('#wlMiniCnt'); if (c && m.phase !== 'intro') c.textContent = m.type === 'coin' ? '' : `${m.count}/${m.total} done`;
  if (m.type === 'coin' && m.scores && $('#wlCoinScore')) {
    $('#wlCoinScore').innerHTML = Object.entries(m.scores).sort((a, b) => b[1] - a[1]).map(([id, v]) => `${swatch(wpl(id).color)} ${esc(wpl(id).name)}: <b>${v}</b>`).join(' &nbsp; ') || 'No coins taken yet';
  }
  const r = $('#wlReact');
  if (r && m.signal && !r.classList.contains('go') && !MG.tapped) { r.classList.add('go'); r.textContent = 'TAP NOW!'; }
}
function wlSignal() { const r = $('#wlReact'); if (r && !MG.tapped) { r.classList.add('go'); r.textContent = 'TAP NOW!'; tone('alarm'); } }
function wlCoinSpawn(e) {
  const a = $('#wlArena'); if (!a) return;
  const c = document.createElement('div'); c.className = `wlCoin ${e.v > 1 ? 'gold' : ''}`; c.dataset.id = e.id; c.textContent = e.v > 1 ? '3' : '1';
  c.style.left = `${e.x * 100}%`; c.style.top = `${e.y * 100}%`; a.appendChild(c);
  setTimeout(() => c.remove(), e.life);
}
function wlCoinTaken(e) { document.querySelector(`.wlCoin[data-id="${e.id}"]`)?.remove(); }
setInterval(() => {
  const m = state && state.w && state.w.mini; if (!m) return;
  const left = deadline ? Math.max(0, deadline - Date.now()) : 0;
  const cnt = $('#wlCount'); if (cnt) { const s = Math.ceil(left / 1000); cnt.textContent = s > 0 ? s : 'GO!'; }
  if (m.type === 'memory' && m.phase === 'play' && !m.done && MG.seq.length && MG.seq.length < 6 && left < 700 && !MG.partial) { MG.partial = true; wsend({ a: 'mini', kind: 'seq', seq: MG.seq }); }
  if (m.phase === 'intro') MG.partial = false;
}, 150);

// ---- Platform Panic ----
const FALL = 1300;
function platStart(m) {
  MG.moves = []; MG.lane = 1; MG.dead = false; MG.sent = false; MG.judged = 0; MG.lastMove = -999;
  const plat = $('#wlPlat'); const hero = $('#wlHero'); const obs = m.obs;
  const me = wpl(state.you);
  hero.innerHTML = avatar(me.color, me.char);
  const H = plat.clientHeight; const heroY = H - 80;
  const els = obs.map((o) => { const d = document.createElement('div'); d.className = 'obs'; d.innerHTML = '<i></i>'; d.style.left = `${o.lane * 33.33}%`; d.style.display = 'none'; plat.appendChild(d); return d; });
  const setLane = (l) => { hero.style.left = `${l * 33.33}%`; };
  setLane(1);
  const move = (dir) => {
    if (MG.dead || MG.sent) return;
    const t = Date.now() - MG.start; if (t - MG.lastMove < 70) return;
    const nl = Math.max(0, Math.min(2, MG.lane + dir)); if (nl === MG.lane) return;
    MG.lane = nl; MG.lastMove = t; MG.moves.push([t, nl]); setLane(nl); tone('click');
  };
  $('#wlPL').onclick = () => move(-1); $('#wlPR').onclick = () => move(1);
  plat.addEventListener('pointerdown', (e) => { const r = plat.getBoundingClientRect(); move(e.clientX - r.left < r.width / 2 ? -1 : 1); });
  MG.key2 = (e) => { if (['ArrowLeft', 'a', 'A'].includes(e.key)) move(-1); if (['ArrowRight', 'd', 'D'].includes(e.key)) move(1); };
  window.addEventListener('keydown', MG.key2);
  const finish = (surv) => {
    if (MG.sent) return; MG.sent = true; MG.dead = true;
    wsend({ a: 'mini', kind: 'moves', moves: MG.moves });
    window.removeEventListener('keydown', MG.key2);
    const msg = document.createElement('div'); msg.className = 'wlBanner'; msg.style.top = '40%'; msg.innerHTML = `${surv >= 20000 ? 'You survived!' : 'Crashed!'}<small>${(surv / 1000).toFixed(1)} seconds</small>`; plat.appendChild(msg);
    tone(surv >= 20000 ? 'subok' : 'bang');
  };
  const loop = () => {
    if (MG.sent) return;
    const t = Date.now() - MG.start;
    obs.forEach((o, i) => {
      const f = (t - (o.t - FALL)) / FALL;
      els[i].style.display = f > 0 && f < 1.3 ? 'flex' : 'none';
      els[i].style.top = `${-40 + f * (heroY + 40)}px`;
    });
    while (MG.judged < obs.length && obs[MG.judged].t <= t) {
      const o = obs[MG.judged]; MG.judged++;
      let lane = 1; for (const mv of MG.moves) if (mv[0] <= o.t) lane = mv[1];
      if (lane === o.lane) return finish(o.t);
    }
    if (t >= 20000) return finish(20000);
    MG.raf = requestAnimationFrame(loop);
  };
  MG.raf = requestAnimationFrame(loop);
}

// ---------- hasil akhir ----------
function wlResults() {
  const w = state.w; const rows = w.result || [];
  const win = rows[0]; const host = state.you === state.hostId;
  if (!win) return;
  const wp = wpl(win.id);
  $('#wlResults').innerHTML = `<div class="wlTitle">WANDERLAND<small>Final results</small></div>
    <div class="wlcard wlWin"><div style="width:90px;margin:0 auto">${avatar(wp.color, wp.char)}</div><h2>🏆 ${esc(win.name)} wins!</h2><p>${fmt(win.total)} points · ${win.stars} Stars · ${fmt(win.coins)} Coins</p></div>
    <div class="wlcard" style="padding:10px;width:min(980px,100%);overflow:auto"><table class="wlBoardT"><tr><th>#</th><th>Player</th><th>Score</th><th>Stars</th><th>Coins</th><th>Property</th><th>Business</th><th>Items</th><th>Missions</th><th>Mini wins</th></tr>
    ${rows.map((r) => `<tr class="${r.rank === 1 ? 'first' : ''} ${r.id === state.you ? 'me' : ''}"><td>${r.rank}</td><td>${avatarMini(wpl(r.id))} ${esc(r.name)}</td><td><b>${fmt(r.total)}</b></td><td>${r.stars} (${fmt(r.parts.stars)})</td><td>${fmt(r.coins)} (${fmt(r.parts.coins)})</td><td>${fmt(r.propValue)}</td><td>${fmt(r.bizValue)}</td><td>${r.items} (${r.parts.items})</td><td>${r.missionsDone} (${r.parts.missions})</td><td>${r.miniWins}</td></tr>`).join('')}</table>
    <p class="wlNote" style="margin-top:6px">Score = Stars×1000 + Coins÷100×10 + 10% of asset value (property + business, incl. upgrades) + 25 per item + mission points. Ties: Stars → Total wealth → Properties+Businesses → Mini-game wins.</p></div>
    <div class="wlStatGrid"><div>Rounds played<b>${w.round}</b></div><div>Dice rolls<b>${(w.stats && w.stats.rolls) || 0}</b></div><div>Most laps<b>${Math.max(...rows.map((r) => r.laps))}</b></div><div>Most mini-game wins<b>${Math.max(...rows.map((r) => r.miniWins))}</b></div><div>Most assets<b>${Math.max(...rows.map((r) => r.owned))}</b></div><div>Missions done<b>${rows.reduce((a, r) => a + r.missionsDone, 0)}</b></div></div>
    <div class="wlLobBtns">${host ? '<button class="wb gold" id="wlAgain">Play again</button>' : '<span class="wlNote">Waiting for the host to start a new match…</span>'}<button class="wb" id="wlLeave2">Leave room</button></div>`;
}
$('#wlResults').addEventListener('click', (e) => {
  const id = e.target.closest('button')?.id;
  if (id === 'wlAgain') socket.emit('again');
  if (id === 'wlLeave2') $('#wlLeaveHidden').click();
});
