'use strict';
// WANDERLAND - panel (Inventory, Properties, Businesses, Missions, Events, Profile, Settings) dan dialog keputusan.
const _toneOrig = tone;
window.tone = (k) => { if (!WL.mute) _toneOrig(k); };
const RAR = { common: 'Common · 55%', rare: 'Rare · 30%', epic: 'Epic · 12%', legendary: 'Legendary · 3%' };
const upCostProp = (o) => WB.cfg.UPGRADE_COST[o.l];
const bizDef = (id) => WB.bizKinds[WB.by[id].biz];
const upCostBiz = (id, o) => Math.round(bizDef(id).inv * WB.cfg.BIZ_UPG_FRAC[o.l + 1]);
function bizNet(id, o) {
  const d = bizDef(id); const golden = state.w.world && state.w.world.key === 'golden';
  const inc = Math.round(d.inc * WB.cfg.BIZ_INC_MULT[o.l] * (golden ? 1.5 : 1)); const cost = Math.round(d.cost * WB.cfg.BIZ_COST_MULT[o.l]);
  return { inc, cost, net: Math.max(0, inc - cost) };
}
const canManage = () => wme() && ['roll', 'post'].includes(state.w.turn.stage);
const mineOf = (store) => Object.entries(store).filter(([, o]) => o.o === state.you);
const swatch = (c) => `<span class="wlSw" style="background:${c}"></span>`;

function wlPanel(name) {
  WL.panel = WL.panel === name ? null : name;
  wlRenderDrawer();
}
function wlRenderDrawer() {
  const d = $('#wlDrawer');
  if (!WL.panel) { d.hidden = true; return; }
  if (document.activeElement && d.contains(document.activeElement) && ['INPUT', 'SELECT'].includes(document.activeElement.tagName)) return;
  d.hidden = false;
  const w = state.w;
  const tabs = [['inv', 'Inventory'], ['prop', 'Properties'], ['biz', 'Businesses'], ['mission', 'Missions'], ['event', 'Events'], ['profile', 'Profile'], ['settings', 'Settings']];
  const body = { inv: pInv, prop: pProp, biz: pBiz, mission: pMission, event: pEvent, profile: pProfile, settings: pSettings }[WL.panel]();
  d.innerHTML = `<button class="wb x" data-a="close">✕</button><div class="wlTabs">${tabs.map(([k, l]) => `<button class="wb ${WL.panel === k ? 'gold' : ''}" data-p2="${k}" style="padding:3px 8px;font-size:12px">${l}</button>`).join('')}</div>${body}`;
}
function pInv() {
  const w = state.w; const items = w.me.items;
  const usable = wme() && ['roll', 'post'].includes(w.turn.stage) && !w.turn.usedItem;
  let h = `<h3>Inventory (${items.length}/${WB.cfg.MAX_ITEMS})</h3>`;
  h += items.map((k) => `<div class="wlRow" style="border-color:${{ common: '#b9b9b9', rare: '#5aa8ff', epic: '#c77dff', legendary: '#ffb300' }[WB.items[k].rarity]}"><div class="grow"><b>${WB.items[k].name}</b> <small>${RAR[WB.items[k].rarity]}</small><small>${WB.items[k].desc}</small></div>${k === 'shield' ? '<small>Automatic</small>' : `<button class="wb ${WL.item === k ? 'gold' : ''}" data-a="pick" data-item="${k}">Select</button>`}</div>`).join('') || '<p class="wlNote">Your bag is empty. Find items on Lucky, Event and Rest tiles.</p>';
  if (WL.item && items.includes(WL.item) && WL.item !== 'shield') {
    const def = WB.items[WL.item];
    h += `<div class="wlRow" style="flex-direction:column;align-items:stretch"><b>Use ${def.name}</b>`;
    if (!usable) h += `<small>${wme() ? (w.turn.usedItem ? 'You already used an item this turn.' : 'Not available right now.') : 'You can only use items on your own turn.'}</small>`;
    else if (def.target === 'player') h += `<small>Choose a target:</small><div style="display:flex;gap:6px;flex-wrap:wrap">${state.players.filter((p) => p.id !== state.you && !p.gone).map((p) => `<button class="wb" data-a="use" data-target="${p.id}">${swatch(p.color)} ${esc(p.name)}</button>`).join('')}</div>`;
    else if (def.target === 'station') {
      const st = w.me.stations.filter((s) => s !== wpub(state.you).pos);
      h += st.length ? `<small>Choose a destination:</small><div style="display:flex;gap:6px;flex-wrap:wrap">${st.map((s) => `<button class="wb" data-a="use" data-tile="${s}">${WB.reg[WB.by[s].region].name}</button>`).join('')}</div>` : '<small>Unlock another Transport station first (land on a Transport tile).</small>';
    } else if (WL.item === 'lucky' || WL.item === 'rocket') h += w.turn.stage === 'roll' ? '<button class="wb gold" data-a="use">Use now</button>' : '<small>Must be used before rolling.</small>';
    else h += '<button class="wb gold" data-a="use">Use now</button>';
    h += '</div>';
  }
  const b = w.me.buff; const act = ['rocket', 'lucky', 'double', 'discount'].filter((x) => b[x]);
  if (act.length) h += `<p class="wlNote">Active effects: ${act.join(', ')}</p>`;
  h += '<p class="wlNote">One item per turn. Items can be used before rolling or after your move (Rocket and Lucky Dice only before rolling). Shield is automatic and blocks one negative effect from items, Chaos, Slide or taxes. It does not block visitor fees.</p>';
  return h;
}
function pProp() {
  const w = state.w; const ok = canManage();
  let h = '<h3>Property Management</h3><div class="wlNote" style="margin-bottom:6px">Own every property of a region to get +25% visitor fee and a bonus in the economy phase.</div>';
  h += WB.regions.map((r) => {
    const ts = WB.tiles.filter((t) => t.type === 'property' && t.region === r.id);
    const own = wlGroupOwner(r.id);
    return `<div class="wlRow"><div class="grow"><b style="color:${r.color}">${r.name}</b>${own ? ` 👑 ${esc(wpl(own).name)}` : ''}<small>${ts.map((t) => { const o = w.props[t.id]; return `${o ? swatch(wpl(o.o).color) : '○'} ${t.name}`; }).join(' · ')}</small></div></div>`;
  }).join('');
  h += '<h3 style="margin-top:10px">My properties</h3>';
  const mine = mineOf(w.props);
  h += mine.map(([id, o]) => {
    const up = o.l < 3 ? upCostProp(o) : 0; const sell = Math.round((WB.props[WB.by[id].prop].price + WB.cfg.UPGRADE_COST.slice(0, o.l).reduce((a, b) => a + b, 0)) * WB.cfg.SELL_RATE);
    return `<div class="wlRow"><div class="grow"><b>${WB.by[id].name}</b> Lv ${o.l}<small>${WB.reg[WB.by[id].region].name} · fee now ${fmt(wlFee(id))}</small></div>${o.l < 3 ? `<button class="wb green" data-a="upgrade" data-kind="prop" data-id="${id}" ${ok && wpub(state.you).coins >= up ? '' : 'disabled'}>Upgrade ${fmt(up)}</button>` : '<small>MAX</small>'}<button class="wb red" data-a="sell" data-kind="prop" data-id="${id}" ${ok ? '' : 'disabled'}>Sell ${fmt(sell)}</button></div>`;
  }).join('') || '<p class="wlNote">You own no properties yet.</p>';
  if (!ok) h += '<p class="wlNote">Upgrades, sales and trades are available during your own turn (before rolling or after moving).</p>';
  h += pTrade(ok);
  return h;
}
function pTrade(ok) {
  const w = state.w; const tr = w.trade; const f = WL.tradeForm;
  let h = '<h3 style="margin-top:10px">Trading</h3>';
  const nm = (id) => { const t = WB.by[id]; return t.name; };
  if (tr && !tr.hidden) {
    const from = wpl(tr.from); const to = wpl(tr.to);
    h += `<div class="wlRow" style="flex-direction:column;align-items:stretch"><b>${esc(from.name)} → ${esc(to.name)}</b><small>Gives: ${tr.give.map(nm).join(', ') || '—'}<br>Wants: ${tr.take.map(nm).join(', ') || '—'}<br>Coins: ${tr.coins > 0 ? `${esc(from.name)} adds ${fmt(tr.coins)}` : tr.coins < 0 ? `${esc(to.name)} adds ${fmt(-tr.coins)}` : 'none'}</small>
      ${tr.to === state.you ? '<div class="btns" style="display:flex;gap:6px"><button class="wb green" data-a="tr" data-accept="1">Accept</button><button class="wb red" data-a="tr" data-accept="0">Decline</button></div>' : '<button class="wb" data-a="trc">Cancel offer</button>'}</div>`;
    return h;
  }
  if (tr) return `${h}<p class="wlNote">Other players are trading…</p>`;
  const others = state.players.filter((p) => p.id !== state.you && !p.gone);
  h += `<div class="wlRow" style="flex-direction:column;align-items:stretch"><label>Trade with <select data-tf="to"><option value="">Choose player…</option>${others.map((p) => `<option value="${p.id}" ${f.to === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>`;
  if (f.to) {
    const mineA = [...mineOf(w.props), ...mineOf(w.biz)]; const theirs = [...Object.entries(w.props), ...Object.entries(w.biz)].filter(([, o]) => o.o === f.to);
    h += `<small>You give:</small>${mineA.map(([id]) => `<label><input type="checkbox" data-tg="give" value="${id}" ${f.give.includes(id) ? 'checked' : ''}> ${nm(id)}</label>`).join('') || '<small>nothing to give</small>'}<small>You take:</small>${theirs.map(([id]) => `<label><input type="checkbox" data-tg="take" value="${id}" ${f.take.includes(id) ? 'checked' : ''}> ${nm(id)}</label>`).join('') || '<small>they own nothing</small>'}
      <label>Coins (+ you pay, − you receive) <input type="number" data-tf="coins" value="${f.coins}" step="50"></label><button class="wb gold" data-a="tsend" ${ok ? '' : 'disabled'}>Send offer</button>`;
  }
  return `${h}</div>`;
}
function pBiz() {
  const w = state.w; const ok = canManage();
  const mine = mineOf(w.biz);
  let tot = 0;
  let h = '<h3>Business Management</h3>';
  h += mine.map(([id, o]) => {
    const n = bizNet(id, o); tot += n.net; const d = bizDef(id); const up = o.l < 2 ? upCostBiz(id, o) : 0;
    const sell = Math.round((d.inv + [0, 1].slice(0, o.l).reduce((a, i) => a + Math.round(d.inv * WB.cfg.BIZ_UPG_FRAC[i + 1]), 0)) * WB.cfg.SELL_RATE);
    return `<div class="wlRow"><div class="grow"><b>${WB.by[id].name}</b> Lv ${o.l + 1}<small>Income ${fmt(n.inc)} − Operating ${fmt(n.cost)} = <b>${fmt(n.net)}</b> net / round</small></div>${o.l < 2 ? `<button class="wb green" data-a="upgrade" data-kind="biz" data-id="${id}" ${ok && wpub(state.you).coins >= up ? '' : 'disabled'}>Upgrade ${fmt(up)}</button>` : '<small>MAX</small>'}<button class="wb red" data-a="sell" data-kind="biz" data-id="${id}" ${ok ? '' : 'disabled'}>Sell ${fmt(sell)}</button></div>`;
  }).join('') || '<p class="wlNote">You own no businesses. Land on a Business tile to invest.</p>';
  h += `<div class="wlRow"><div class="grow"><b>Projected income</b><small>${fmt(tot)} Coins per round</small></div></div><p class="wlNote">Businesses pay out in the economy phase after every full round. Operating costs are deducted from income, never from your balance, so nobody is ever eliminated by costs. If a visitor fee exceeds your Coins you pay what you have.</p>`;
  const types = Object.values(WB.bizKinds).map((b) => `${b.name}: invest ${fmt(b.inv)}, income ${b.inc}, cost ${b.cost}, net ${b.inc - b.cost}`).join('<br>');
  return `${h}<p class="wlNote">${types}<br>Level 2: income +50% · Level 3: income +100% (costs rise too).</p>`;
}
function pMission() {
  const m = state.w.missions;
  const row = (x, extra = '') => `<div class="wlRow"><div class="grow"><b>${x.text}</b>${extra}<div class="wlBarP"><i style="width:${Math.min(100, (x.progress / x.goal) * 100)}%"></i></div><small>${x.done ? '✔ Completed' : `${fmt(x.progress)} / ${fmt(x.goal)}`} · reward ${x.reward.coins ? `${x.reward.coins} Coins` : `${x.reward.stars} Star`}</small></div></div>`;
  return `<h3>Daily (resets every 5 rounds)</h3>${m.daily.map((x) => row(x)).join('')}<h3>Personal</h3>${m.personal.map((x) => row(x)).join('')}<h3>World (first to finish wins)</h3>${m.world.map((x) => row(x, x.claimedBy ? `<small>Claimed by ${esc(wpl(x.claimedBy).name)}</small>` : '')).join('')}<p class="wlNote">Mission points: ${state.w.me.missionPoints} (count toward the final score).</p>`;
}
function pEvent() {
  const w = state.w;
  let h = '<h3>Events</h3>';
  h += w.world ? `<div class="wlRow"><div class="grow"><b>⚡ ${w.world.name}</b><small>${w.world.desc} Ends after round ${w.world.until}.</small></div></div>` : '<p class="wlNote">No world event is active right now.</p>';
  h += `<div class="wlRow"><div class="grow"><b>Star Shrine</b><small>${w.shrineCd ? `Resting for ${w.shrineCd} more round(s) after the last Star.` : 'Ready: 700 Coins, 3 Star Tokens, or a dice challenge (5+ wins).'}</small></div></div>`;
  h += `<p class="wlNote"><b>World events:</b> ${Object.values(WB.worldEvents).map((e) => `${e.name} (${e.desc})`).join(' · ')}<br><b>Tile events:</b> Festival Discount, Treasure Hunt, Business Boom, Lost Package, Tax Event.</p><h3>My transactions</h3>`;
  h += w.me.tx.map((t) => `<div class="wlRow" style="padding:3px 8px"><span class="grow">R${t.round} · ${esc(t.reason)}</span><b style="color:${t.amount >= 0 ? '#9be29b' : '#ff8a7a'}">${t.amount >= 0 ? '+' : ''}${fmt(t.amount)}</b><small>${fmt(t.bal)}</small></div>`).join('') || '<p class="wlNote">No transactions yet.</p>';
  return h;
}
function pProfile() {
  const id = WL.profile || state.you; const p = wpl(id); const u = wpub(id);
  if (!p || !u) return '';
  return `<h3>${avatarMini(p)} ${esc(p.name)}</h3><div class="wlRow"><div class="grow">🪙 Coins <b>${fmt(u.coins)}</b><br>★ Stars <b>${u.stars}</b> · ◈ Tokens <b>${u.tokens}</b><br>🏠 Properties <b>${u.props}</b> · 🏪 Businesses <b>${u.biz}</b><br>🎒 Items <b>${u.items}</b> · 🏁 Laps <b>${u.laps}</b><br>Business net income <b>${fmt(u.income)}</b>/round<br>Position: ${WB.by[u.pos].name} (${WB.reg[WB.by[u.pos].region].name})</div></div>${id === state.you ? `<p class="wlNote">You are ${esc(p.name)}. Missions: see the Missions tab.</p>` : ''}`;
}
const avatarMini = (p) => `<span style="display:inline-block;width:26px;vertical-align:middle">${avatar(p.color, p.char)}</span>`;
function pSettings() {
  return `<h3>Settings</h3><div class="wlRow"><span class="grow">Sound</span><button class="wb" data-a="mute">${WL.mute ? 'Off' : 'On'}</button></div><div class="wlRow"><span class="grow">Camera</span><button class="wb" data-a="fit">Show whole world</button></div><div class="wlRow"><span class="grow">Camera follow</span><button class="wb" data-a="follow">${WL.follow ? 'On' : 'Off'}</button></div><div class="wlRow"><span class="grow">Room code <b>${state.code}</b></span><button class="wb" data-a="copy">Copy</button></div><div class="wlRow"><span class="grow">Leave this match</span><button class="wb red" data-a="leave">Leave</button></div><p class="wlNote">Drag the board to pan, scroll or pinch to zoom. Tap a tile for details. If you disconnect you can rejoin by refreshing; your turn is played safely by the server while you are away.</p>`;
}
$('#wlDrawer').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.p2) { WL.panel = b.dataset.p2; if (WL.panel === 'profile') WL.profile = state.you; return wlRenderDrawer(); }
  const a = b.dataset.a;
  if (a === 'close') { WL.panel = null; return wlRenderDrawer(); }
  if (a === 'pick') { WL.item = b.dataset.item; return wlRenderDrawer(); }
  if (a === 'use') return wact({ a: 'item', item: WL.item, target: b.dataset.target, tile: b.dataset.tile });
  if (a === 'upgrade' || a === 'sell') return wact({ a, kind: b.dataset.kind, id: b.dataset.id });
  if (a === 'tr') return wsend({ a: 'tradeResp', accept: b.dataset.accept === '1' });
  if (a === 'trc') return wsend({ a: 'tradeCancel' });
  if (a === 'tsend') { const f = WL.tradeForm; wact({ a: 'trade', to: f.to, give: f.give, take: f.take, coins: +f.coins || 0 }); WL.tradeForm = { to: null, give: [], take: [], coins: 0 }; return; }
  if (a === 'mute') { WL.mute = !WL.mute; return wlRenderDrawer(); }
  if (a === 'fit') { WL.follow = false; wlFit(); return wlFollowBtn(); }
  if (a === 'follow') { WL.follow = !WL.follow; wlFollowBtn(); return wlRenderDrawer(); }
  if (a === 'copy') return navigator.clipboard?.writeText(state.code);
  if (a === 'leave') $('#wlLeaveHidden').click();
});
$('#wlDrawer').addEventListener('change', (e) => {
  const t = e.target; const f = WL.tradeForm;
  if (t.dataset.tf === 'to') { f.to = t.value || null; f.give = []; f.take = []; }
  if (t.dataset.tf === 'coins') f.coins = +t.value || 0;
  if (t.dataset.tg) { const arr = f[t.dataset.tg]; const i = arr.indexOf(t.value); if (t.checked && i < 0) arr.push(t.value); if (!t.checked && i >= 0) arr.splice(i, 1); }
  t.blur(); wlRenderDrawer();
});

// ---------- dialog keputusan ----------
function wlRenderModal() {
  const w = state.w; const m = $('#wlModal'); const T = w.turn;
  if (w.mini) { m.hidden = true; return; }
  let h = '';
  if (wme() && T.stage === 'decide' && T.pending) h = decideHtml(T.pending);
  else if (w.trade && w.trade.to === state.you && !w.trade.hidden) {
    const tr = w.trade; const nm = (id) => WB.by[id].name;
    h = `<div class="wlcard wlDlg"><h2>Trade offer from ${esc(wpl(tr.from).name)}</h2><div class="stats"><div>They give<br><b>${tr.give.map(nm).join(', ') || '—'}</b></div><div>They want<br><b>${tr.take.map(nm).join(', ') || '—'}</b></div><div style="grid-column:1/-1">Coins: ${tr.coins > 0 ? `they add ${fmt(tr.coins)}` : tr.coins < 0 ? `you add ${fmt(-tr.coins)}` : 'none'}</div></div><div class="btns"><button class="wb green" data-d="tr1">Accept</button><button class="wb red" data-d="tr0">Decline</button></div></div>`;
  }
  m.hidden = !h; if (h && m.dataset.k !== h) { m.innerHTML = h; m.dataset.k = h; } if (!h) m.dataset.k = '';
}
function decideHtml(p) {
  const hd = (t, c, sub) => `<div class="hd" style="background:${c}">${t}${sub ? `<br><small style="font-weight:normal">${sub}</small>` : ''}</div>`;
  if (p.kind === 'buyProp') {
    const t = WB.by[p.tile]; const d = WB.props[t.prop]; const reg = WB.reg[t.region];
    return `<div class="wlcard wlDlg">${hd(t.name, reg.color, reg.name)}<div class="stats"><div>Price<br><b>${fmt(p.price)}</b>${p.price !== d.price ? ` <s>${d.price}</s>` : ''}</div><div>Visitor fee<br><b>${d.fee}</b></div><div>Upgrades<br>+30% / +60% / +100%</div><div>Your Coins<br><b>${fmt(wpub(state.you).coins)}</b></div></div><p class="wlNote">Own all 3 properties of ${reg.name} for +25% fee and an economy bonus.</p><div class="btns"><button class="wb gold" data-d="buy" ${p.can ? '' : 'disabled'}>Buy for ${fmt(p.price)}</button><button class="wb" data-d="skip">Skip</button></div></div>`;
  }
  if (p.kind === 'buyBiz') {
    const t = WB.by[p.tile]; const d = WB.bizKinds[t.biz];
    return `<div class="wlcard wlDlg">${hd(t.name, '#2a8fb4', WB.reg[t.region].name)}<div class="stats"><div>Investment<br><b>${fmt(d.inv)}</b></div><div>Income / round<br><b>${d.inc}</b></div><div>Operating cost<br><b>${d.cost}</b></div><div>Net / round<br><b>${d.inc - d.cost}</b></div></div><p class="wlNote">Pays out in the economy phase after each full round. Upgrade for +50% / +100% income.</p><div class="btns"><button class="wb gold" data-d="buy" ${p.can ? '' : 'disabled'}>Invest ${fmt(d.inv)}</button><button class="wb" data-d="skip">Skip</button></div></div>`;
  }
  if (p.kind === 'shrine') {
    return `<div class="wlcard wlDlg">${hd('★ Star Shrine', '#ffd54a', p.cooldown ? `Resting for ${p.cooldown} more round(s)` : 'Earn a Star')}<p>Stars are worth 1,000 points each and cannot be bought directly, only earned here.</p><div class="btns" style="flex-direction:column"><button class="wb gold" data-d="pay" ${p.can.pay ? '' : 'disabled'}>Offering: pay ${fmt(p.cost)} Coins</button><button class="wb green" data-d="challenge" ${p.can.challenge ? '' : 'disabled'}>Challenge: roll a die, 5 or 6 wins (fail = +1 Token)</button><button class="wb" data-d="tokens" ${p.can.tokens ? '' : 'disabled'}>Trade 3 Star Tokens (you have ${p.tokens})</button><button class="wb" data-d="skip">Leave</button></div></div>`;
  }
  if (p.kind === 'shortcut') { const t = WB.by[p.to]; return `<div class="wlcard wlDlg">${hd('Shortcut', '#8fc7ff', `Leads to ${WB.reg[t.region].name}`)}<p>Jump ahead without walking. Passing Start this way does not give the lap bonus.</p><div class="btns"><button class="wb gold" data-d="take">Take the shortcut</button><button class="wb" data-d="skip">Stay</button></div></div>`; }
  if (p.kind === 'transport') return `<div class="wlcard wlDlg">${hd('Transport station', '#c3cdd8', 'Station unlocked!')}<p>Ride free to a station you have unlocked:</p><div class="btns" style="flex-direction:column">${p.dests.map((d) => `<button class="wb" data-d="${d}">${WB.reg[WB.by[d].region].name} · ${WB.by[d].name}</button>`).join('')}<button class="wb" data-d="skip">Stay here</button></div></div>`;
  if (p.kind === 'shop') return `<div class="wlcard wlDlg">${hd('Rest Area', '#b6e6c0', 'Mystery stall')}<p>Buy a random item for ${p.price} Coins?</p><div class="btns"><button class="wb gold" data-d="buy">Buy item</button><button class="wb" data-d="skip">No thanks</button></div></div>`;
  return '';
}
$('#wlModal').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset.d;
  if (d === 'tr1') return wsend({ a: 'tradeResp', accept: true });
  if (d === 'tr0') return wsend({ a: 'tradeResp', accept: false });
  tone('click'); wact({ a: 'decide', choice: d });
});
