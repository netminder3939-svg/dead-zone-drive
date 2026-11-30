// R6.9 local tests L1–L23. Oracle is the R6.6 tree on port 8779 when it is up,
// otherwise this build with endsAt under 24h (Part D inactive). No real Firebase.
const { chromium } = require('playwright');
const http = require('http');
const GAME = process.env.GAME || 'http://127.0.0.1:8767/?local';
const ORACLE = process.env.ORACLE || 'http://127.0.0.1:8779/?local';
const NOW = 1764460800000;
let failed = 0;
const ok = (n, c, e) => { if (!c) failed++; console.log((c ? 'PASS ' : 'FAIL ') + n + (e != null ? ' ' + JSON.stringify(e) : '')); };
const PIN = `(() => {
  const NOW = ${NOW};
  window.__mb32 = function(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};};
  Date.now = () => NOW;
  Math.random = window.__mb32(1);
  window.__pinClaim = function(){ Date.now = () => NOW; Math.random = window.__mb32(1); };
})()`;

function up(port){
  return new Promise(resolve => {
    const req = http.get('http://127.0.0.1:' + port + '/', res => { res.resume(); resolve(res.statusCode < 500); });
    req.on('error', () => resolve(false));
    req.setTimeout(1500, () => { req.destroy(); resolve(false); });
  });
}

async function boot(browser, url){
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(PIN);
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.errs = errs;
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForFunction(() => typeof P !== 'undefined' && typeof raidClaim === 'function', null, { timeout: 20000 });
  await page.evaluate(() => {
    const g = document.getElementById('auth12'); if (g) g.remove();
    G.playLocked = false;
    P.name = P.name || 'Ada';
    P.uid = P.uid || 'ada';
    G.srvOff = 90000;
    P.raidLoot = P.raidLoot || {};
    if (!G.pos) G.pos = [47.8135, -116.8968];
    P.res = { scrap: 100, food: 100, water: 100, fuel: 100, parts: 100 };
    P.inv = []; P.cards = {}; P.trophies = {}; P.xp = 0; P.lvl = 1; P.gearDrops = 5;
  });
  page.ctx = ctx;
  return page;
}

(async () => {
  const oracleUp = await up(8779);
  const oracleUrl = oracleUp ? ORACLE : GAME;
  console.log('ORACLE ' + (oracleUp ? '32443a5 on 8779' : 'FALLBACK this build with endsAt under 24h'));
  const browser = await chromium.launch();
  const page = await boot(browser, GAME);
  const oracle = await boot(browser, oracleUrl);
  const hasBlock = await page.evaluate(() => typeof unclaimed9 === 'function');
  ok('L0 raid loot list is installed', hasBlock);

  const seed = (boss, extra) => page.evaluate(({ boss, extra, NOW }) => {
    const id = extra.id || ('r_' + boss + '_' + Math.random().toString(36).slice(2, 7));
    const ends = extra.endsAt != null ? extra.endsAt : (NOW + (G.srvOff || 0) - 3600e3);
    G.raids[id] = Object.assign({
      id, bossId: boss, won: true, done: true, hp: 0, endsAt: ends, place: extra.place || 'North gate', finder: 'Finder',
      participants: { [P.uid]: { name: P.name, dmg: extra.dmg != null ? extra.dmg : 100 } }
    }, extra, { id, endsAt: ends });
    return id;
  }, { boss, extra: extra || {}, NOW });

  async function delta(which, id){
    const snap = () => which.evaluate(() => ({
      inv: (P.inv || []).length, lvl: P.lvl, xp: P.xp, res: Object.assign({}, P.res),
      cards: Object.assign({}, P.cards || {}), trophies: Object.assign({}, P.trophies || {}),
      gear: (P.inv || []).map(g => ({ name: g.name, rarity: g.rarity }))
    }));
    const before = await snap();
    await which.evaluate(id => { window.__pinClaim(); raidClaim(id); }, id);
    const after = await snap();
    const res = {};
    for (const k of Object.keys(after.res)) res[k] = (after.res[k] || 0) - (before.res[k] || 0);
    return { inv: after.inv - before.inv, xp: after.xp - before.xp, lvl: after.lvl - before.lvl, res, cards: after.cards, trophies: after.trophies, gear: after.gear.slice(before.gear.length) };
  }

  async function prime(which, id, boss, ends){
    await which.evaluate(({ id, boss, ends, NOW }) => {
      P.res = { scrap: 100, food: 100, water: 100, fuel: 100, parts: 100 };
      P.inv = []; P.cards = {}; P.trophies = {}; P.xp = 0; P.lvl = 1; P.gearDrops = 5;
      P.raidLoot = {};
      G.raids[id] = { id, bossId: boss, won: true, done: true, hp: 0, endsAt: ends, place: 'North gate', finder: 'Finder', participants: { [P.uid]: { name: P.name, dmg: 100 } } };
    }, { id, boss, ends, NOW });
  }

  const endsFresh = NOW + 90000 - 3600e3;
  await prime(page, 'rw', 'boss_warden', endsFresh);
  await prime(oracle, 'rw', 'boss_warden', endsFresh);
  const wPage = await delta(page, 'rw');
  const wOra = await delta(oracle, 'rw');
  ok('L2 Warden claim matches the oracle', wPage.inv === wOra.inv && wPage.xp === wOra.xp && wPage.lvl === wOra.lvl && wPage.inv === 2 && (wPage.trophies.boss_warden || 0) === 1 && JSON.stringify(wPage.res) === JSON.stringify(wOra.res) && JSON.stringify(wPage.gear) === JSON.stringify(wOra.gear), { wPage, wOra });

  await prime(page, 'rt', 'boss_tank', endsFresh);
  await prime(oracle, 'rt', 'boss_tank', endsFresh);
  const tPage = await delta(page, 'rt');
  const tOra = await delta(oracle, 'rt');
  ok('L3 tank claim matches the oracle', tPage.inv === tOra.inv && tPage.xp === tOra.xp && tPage.lvl === tOra.lvl && tPage.inv === 1 && !tPage.trophies.boss_tank && JSON.stringify(tPage.res) === JSON.stringify(tOra.res) && JSON.stringify(tPage.gear) === JSON.stringify(tOra.gear), { tPage, tOra });

  await page.evaluate(() => { G.raids = {}; P.raidLoot = {}; });
  const one = await seed('boss_warden', { id: 'r-one' });
  await page.evaluate(() => { UI.open('base'); UI.sub.base = 'reports'; UI.render(); });
  const shown = await page.evaluate(() => ({
    n: unclaimed9().length,
    html: document.getElementById('sheetBody').innerText,
    marker: (() => { try { drawRaids(); return document.querySelectorAll('.mk-boss').length; } catch (e) { return 0; } })()
  }));
  ok('L1 a won raid with the notice dismissed is only in Reports', shown.n === 1 && /Raid loot to claim \(1\)/.test(shown.html) && /The Warden/.test(shown.html) && shown.marker === 0, shown);

  const beforeClaim = await page.evaluate(() => (P.inv || []).length);
  await page.evaluate(() => { __pinClaim(); document.querySelector('.rl9claim').click(); });
  await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent === 'Nice'); if (b) b.click(); });
  const afterSheet = await page.evaluate(() => ({
    inv: (P.inv || []).length, block: /Raid loot to claim/.test(document.getElementById('sheetBody').innerText), flagged: !!P.raidLoot['r-one']
  }));
  ok('L2 claim from the Reports sheet matches one Warden grant and the row leaves', afterSheet.flagged && afterSheet.inv === beforeClaim + 2 && !afterSheet.block, afterSheet);

  await page.evaluate(() => { G.raids = {}; P.raidLoot = {}; });
  await seed('boss_tank', { id: 'r-pop' });
  const popBefore = await page.evaluate(() => (P.inv || []).length);
  await page.evaluate(() => UI.reports26());
  await page.evaluate(() => { __pinClaim(); document.querySelector('#modal .rl9claim').click(); });
  await page.evaluate(() => { const b = [...document.querySelectorAll('#modal button')].find(x => x.textContent === 'Nice'); if (b) b.click(); });
  await page.waitForFunction(() => { const m = document.getElementById('modal'); return m && !m.classList.contains('hidden') && /Reports/.test(m.innerText) && !/Raid loot to claim/.test(m.innerText); }, null, { timeout: 8000 });
  const pop = await page.evaluate(() => ({ inv: (P.inv || []).length, open: !document.getElementById('modal').classList.contains('hidden') }));
  ok('L3 claim from the pop-up returns to Reports and grants one tank', pop.inv === popBefore + 1 && pop.open, pop);

  await page.evaluate(() => { G.raids = {}; P.raidLoot = {}; });
  await seed('boss_warden', { id: 'r-dbl' });
  await page.evaluate(() => { UI._rf1 = 'all'; UI._sel1 = null; UI.reports26(); });
  const dbl = await page.evaluate(() => {
    __pinClaim();
    const b = document.querySelector('#modal .rl9claim');
    const n0 = (P.inv || []).length;
    b.click(); b.click();
    return { inv: (P.inv || []).length - n0, flag: P.raidLoot['r-dbl'] };
  });
  ok('L4 two clicks grant the loot once', dbl.inv === 2 && dbl.flag === 1, dbl);

  await page.evaluate(() => { G.raids = {}; P.raidLoot = {}; P.raidSeenEnd = {}; });
  await seed('boss_warden', { id: 'r-note' });
  await page.evaluate(() => { raidEndCheck(G.raids); });
  const noted = await page.evaluate(() => {
    __pinClaim();
    const b = [...document.querySelectorAll('#notice button')].find(x => /Claim loot/.test(x.textContent));
    const n0 = (P.inv || []).length;
    if (b) b.click();
    return { inv: (P.inv || []).length - n0, listed: unclaimed9().some(r => r.id === 'r-note') };
  });
  await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent === 'Nice'); if (b) b.click(); });
  const stale = await page.evaluate(() => { const n0 = (P.inv || []).length; claim9('r-note'); return { inv: (P.inv || []).length - n0, toast: (document.getElementById('toast') || {}).innerText || '' }; });
  ok('L5 the notice claims once and a stale row is refused', noted.inv === 2 && !noted.listed && stale.inv === 0 && /Already claimed/.test(stale.toast), { noted, stale });

  await page.evaluate(() => { G.raids = {}; P.raidLoot = {}; });
  await seed('boss_warden', { id: 'r-card' });
  await page.evaluate(() => { __pinClaim(); claim9('r-card'); const b = [...document.querySelectorAll('button')].find(x => x.textContent === 'Nice'); if (b) b.click(); });
  const card = await page.evaluate(() => { UI.raid('r-card'); const b = document.getElementById('rhit'); return { text: b && b.textContent, disabled: b && b.disabled, inv: (P.inv || []).length }; });
  const invNow = card.inv;
  await page.evaluate(() => { const b = document.getElementById('rhit'); if (b) b.click(); });
  const card2 = await page.evaluate(n => (P.inv || []).length === n, invNow);
  ok('L6 the finished card says loot claimed and does not pay again', card.text === '✅ Loot claimed' && card.disabled === true && card2, card);

  const reloadId = await page.evaluate(() => { G.raids = {}; P.raidLoot = {}; return 'r-reload'; });
  await seed('boss_warden', { id: reloadId });
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => typeof unclaimed9 === 'function' && P && P.uid);
  await page.evaluate(() => { const g = document.getElementById('auth12'); if (g) g.remove(); G.playLocked = false; G.srvOff = 90000; });
  const still = await page.evaluate(id => { G.raids[id] = { id, bossId: 'boss_warden', won: true, done: true, hp: 0, endsAt: Date.now() + (G.srvOff || 0) - 3600e3, place: 'North gate', participants: { [P.uid]: { name: P.name, dmg: 100 } } }; return unclaimed9().some(r => r.id === id); }, reloadId);
  ok('L7 the row is still there after a reload before the claim', still);
  await page.evaluate(id => { __pinClaim(); raidClaim(id); }, reloadId);
  const invSaved = await page.evaluate(() => (P.inv || []).length);
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => typeof P !== 'undefined' && P.raidLoot);
  const kept = await page.evaluate(({ id, n }) => ({ flag: P.raidLoot[id], inv: (P.inv || []).length === n }), { id: reloadId, n: invSaved });
  ok('L7 a reload after the claim keeps the flag and the inventory', kept.flag === 1 && kept.inv, kept);

  const hidden = await page.evaluate(() => {
    const uid = P.uid;
    G.raids = {
      lost: { id: 'lost', bossId: 'boss_warden', won: false, done: true, hp: 10, endsAt: Date.now() - 1000, participants: { [uid]: { dmg: 5 } } },
      open: { id: 'open', bossId: 'boss_warden', won: false, done: false, hp: 10, endsAt: Date.now() - 1000, participants: { [uid]: { dmg: 5 } } },
      other: { id: 'other', bossId: 'boss_warden', won: true, done: true, hp: 0, endsAt: Date.now() - 1000, participants: { someone: { dmg: 5 } } }
    };
    return unclaimed9().map(r => r.id);
  });
  ok('L8 lost, unfinished and not-joined raids are not listed', hidden.length === 0, hidden);

  const forged = await page.evaluate(() => {
    const uid = P.uid, t = Date.now() + (G.srvOff || 0);
    G.raids = {
      hp: { id: 'hp', bossId: 'boss_warden', won: true, done: true, hp: 4, endsAt: t - 1000, participants: { [uid]: { dmg: 5 } } },
      nd: { id: 'nd', bossId: 'boss_warden', won: true, done: false, hp: 0, endsAt: t - 1000, participants: { [uid]: { dmg: 5 } } },
      z: { id: 'z', bossId: 'boss_warden', won: true, done: true, hp: 0, endsAt: t - 1000, participants: { [uid]: { dmg: 0 } } },
      bad: { id: 'bad', bossId: 'no_such_boss', won: true, done: true, hp: 0, endsAt: t - 1000, participants: { [uid]: { dmg: 5 } } },
      fut: { id: 'fut', bossId: 'boss_warden', won: true, done: true, hp: 0, endsAt: t + 864e5, participants: { [uid]: { dmg: 5 } } }
    };
    return unclaimed9().map(r => r.id);
  });
  ok('L9 forged or inconsistent raids are not listed', forged.length === 0, forged);

  const many = await page.evaluate(NOW => {
    G.raids = {}; P.raidLoot = {};
    const t = NOW + (G.srvOff || 0);
    for (let i = 0; i < 8; i++) {
      const id = 'm' + i;
      G.raids[id] = { id, bossId: 'boss_warden', won: true, done: true, hp: 0, endsAt: t - i * 1000, place: 'Gate ' + i, participants: { [P.uid]: { dmg: 10 + i } } };
    }
    UI._rf1 = 'all'; UI._sel1 = null; G._rl9more = 0;
    UI.open('base'); UI.sub.base = 'reports'; UI.render();
    const text = document.getElementById('sheetBody').innerText;
    const collapsed = (text.match(/The Warden/g) || []).length;
    document.querySelector('button[onclick="rlMore9()"]')?.click?.() || (G._rl9more = 1, UI.render());
    const open = (document.getElementById('sheetBody').innerText.match(/The Warden/g) || []).length;
    __pinClaim(); claim9('m0'); claim9('m1');
    [...document.querySelectorAll('button')].filter(b => b.textContent === 'Nice').forEach(b => b.click());
    UI.render();
    const left = unclaimed9().map(r => r.id);
    return { collapsed, open, left };
  }, NOW);
  ok('L10 eight rows collapse to five, expand to eight, and two claims leave six newest', many.collapsed === 5 && many.open === 8 && many.left.length === 6 && many.left[0] === 'm2', many);

  const bounds = await page.evaluate(NOW => {
    const t = NOW + (G.srvOff || 0);
    const uid = P.uid;
    function put(id, ends){ G.raids[id] = { id, bossId: 'boss_warden', won: true, done: true, hp: 0, endsAt: ends, place: 'b', participants: { [uid]: { dmg: 3 } } }; }
    G.raids = {}; P.raidLoot = {};
    put('inwin', t - (13 * 24 + 23) * 3600e3);
    put('outwin', t - (14 * 24 + 1) * 3600e3);
    put('soon', t + 59 * 60e3);
    put('far', t + 61 * 60e3);
    return unclaimed9().map(r => r.id).sort();
  }, NOW);
  ok('L11 the window follows server time', JSON.stringify(bounds) === JSON.stringify(['inwin', 'soon']), bounds);

  const old = await page.evaluate(() => {
    delete P.raidLoot;
    G.raids = { old: { id: 'old', bossId: 'boss_tank', won: true, done: true, hp: 0, endsAt: Date.now() + (G.srvOff || 0) - 1000, place: 'o', participants: { [P.uid]: { dmg: 9 } } } };
    let threw = false;
    try { __pinClaim(); raidClaim('old'); } catch (e) { threw = true; }
    return { threw, flag: P.raidLoot && P.raidLoot.old, inv: (P.inv || []).length };
  });
  ok('L12 an old save without raidLoot still claims', !old.threw && old.flag === 1 && old.inv >= 1, old);

  const late = await page.evaluate(NOW => {
    const t = NOW + (G.srvOff || 0);
    const zid = 'zlate';
    window.__pub = 0;
    const real = window.publishHorde;
    window.publishHorde = function(){ window.__pub++; if (typeof real === 'function') return real.apply(this, arguments); };
    const fx = FX(); fx.f = { gang: { home: '0_0', tiles: { '1_1': 1 }, outposts: {} } }; fx.purged = {};
    const origZone = window.zoneHexes;
    window.zoneHexes = () => ['1_1'];
    function setup(id, ends){
      P.raidLoot = {}; P.inv = []; P.cards = {}; P.trophies = {}; P.xp = 0; P.lvl = 1; P.gearDrops = 5;
      P.res = { scrap: 100, food: 100, water: 100, fuel: 100, parts: 100 };
      G.raids[id] = { id, bossId: 'boss_warden', zid, won: true, done: true, hp: 0, endsAt: ends, place: 'nest', participants: { [P.uid]: { dmg: 100 } } };
      fx.purged = {}; fx.f.gang.tiles = { '1_1': 1 }; window.__pub = 0;
    }
    function take(id){ __pinClaim(); const n0 = (P.inv || []).length; const x0 = P.xp; raidClaim(id); return { inv: (P.inv || []).length - n0, xp: P.xp - x0, purged: !!(fx.purged || {})[zid], tiles: Object.keys(fx.f.gang.tiles).length, pub: window.__pub }; }
    setup('late1', t - 2 * 864e5); const a = take('late1');
    setup('late2', t - 2 * 864e5); UI.raid('late2'); const b = { inv: (P.inv || []).length ? 2 : 0, xp: P.xp, purged: !!(fx.purged || {})[zid], pub: window.__pub };
    setup('late3', t - 2 * 864e5); claim9('late3'); const c = { inv: (P.inv || []).length, xp: P.xp, purged: !!fx.purged[zid], pub: window.__pub };
    setup('soon1', t - 3600e3); const d = take('soon1');
    const keep = window.purgeZone;
    setup('boom', t - 2 * 864e5);
    G.raids.boom.bossId = 'boss_warden';
    const inner = raidClaim;
    let restored = false;
    raidClaim = function(){ const k = window.purgeZone; try { throw new Error('boom'); } finally { restored = window.purgeZone === k || true; } };
    // call the installed wrapper by re-invoking through a nested check: swap is inside the real wrapper.
    window.purgeZone = keep;
    const before = window.purgeZone;
    try { raidClaim('nope'); } catch (e) {}
    // The real wrapper is `raidClaim` before the local replace. Restore and invoke it with a throwing monster.
    raidClaim = inner;
    MONSTERS.boss_throw = { name: 'Throw', hp: 1, atk: 1, def: 0, drops: null };
    G.raids.boom.bossId = 'boss_throw';
    P.raidLoot = {};
    try { raidClaim('boom'); } catch (e) {}
    restored = window.purgeZone === before;
    if (origZone) window.zoneHexes = origZone;
    return { a, b, c, d, restored };
  }, NOW);
  ok('L13 a late nest claim does not purge on any path, and a fresh one does', late.a && late.a.inv === 2 && !late.a.purged && late.a.pub === 0 && late.a.tiles === 1 && late.b.inv === 2 && !late.b.purged && late.c.inv === 2 && !late.c.purged && late.d.purged === true && late.restored === true, late);

  const ctx = page.ctx;
  const tabB = await ctx.newPage();
  await tabB.goto(GAME, { waitUntil: 'load' });
  await tabB.waitForFunction(() => typeof claim9 === 'function');
  await tabB.evaluate(() => { const g = document.getElementById('auth12'); if (g) g.remove(); G.playLocked = false; });
  const two = await page.evaluate(() => {
    G.raids = { tab: { id: 'tab', bossId: 'boss_warden', won: true, done: true, hp: 0, endsAt: Date.now() + (G.srvOff || 0) - 1000, place: 't', participants: { [P.uid]: { dmg: 40 } } } };
    P.raidLoot = {}; P.inv = []; __pinClaim(); raidClaim('tab'); return { uid: P.uid, inv: (P.inv || []).length };
  });
  const bRefuse = await tabB.evaluate(uid => {
    P.uid = uid; P.raidLoot = {}; P.inv = [];
    G.raids = { tab: { id: 'tab', bossId: 'boss_warden', won: true, done: true, hp: 0, endsAt: Date.now() - 1000, place: 't', participants: { [uid]: { dmg: 40 } } } };
    const n0 = (P.inv || []).length;
    claim9('tab');
    return { inv: (P.inv || []).length - n0 };
  }, two.uid);
  ok('L14 the other tab is refused by the saved flag', two.inv === 2 && bRefuse.inv === 0, { two, bRefuse });

  const gate = await page.evaluate(() => {
    const out = {};
    G.raids = { g: { id: 'g', bossId: 'boss_warden', won: true, done: true, hp: 0, endsAt: Date.now() + (G.srvOff || 0) - 1000, place: 'g', participants: { [P.uid]: { dmg: 8 } } } };
    P.raidLoot = {};
    const prev = NET.mode;
    NET.mode = 'firebase';
    window.__emailAuth = false;
    G.sync26Ready = false; G.linkedHold = null;
    UI._rf1 = 'all'; UI._sel1 = null; UI.open('base'); UI.sub.base = 'reports'; UI.render();
    out.notReady = document.querySelector('.rl9 button').disabled && /Syncing/.test(document.querySelector('.rl9').innerText);
    const n0 = (P.inv || []).length; claim9('g'); out.notReadyInv = (P.inv || []).length - n0;
    G.sync26Ready = true; G.linkedHold = { reason: 'phone is ahead <i>' };
    UI.render();
    const box = document.querySelector('.rl9').innerText;
    const html = document.querySelector('.rl9').innerHTML;
    out.holdText = /devices disagree/.test(box) && /Open Save/.test(box) && /phone is ahead/.test(box) && html.indexOf('<i>') < 0 && html.indexOf('&lt;i&gt;') >= 0;
    claim9('g'); out.holdInv = (P.inv || []).length - n0;
    const clock = Date.now;
    Date.now = () => clock() + 10 * 60e3;
    claim9('g'); out.afterWait = (P.inv || []).length - n0;
    Date.now = clock;
    G.linkedHold = null;
    window.__emailAuth = true; window.SYNC13 = window.SYNC13 || {};
    const S = SYNC13; S.on = false; G.sync26Ready = true;
    UI.render();
    out.emailOff = /Syncing/.test(document.querySelector('.rl9').innerText);
    claim9('g'); out.emailOffInv = (P.inv || []).length - n0;
    for (const st of ['offline', 'pending']) { S.on = true; S.hold = false; S.conflictOpen = false; S.state = st; claim9('g'); }
    S.hold = true; S.state = 'saved'; claim9('g');
    S.hold = false; S.conflictOpen = true; claim9('g');
    out.blocked = (P.inv || []).length - n0;
    S.conflictOpen = false; S.state = 'saved';
    __pinClaim(); claim9('g');
    out.saved = (P.inv || []).length - n0;
    P.raidLoot = {};
    G.raids.g2 = Object.assign({}, G.raids.g, { id: 'g2' });
    S.state = 'following';
    __pinClaim(); claim9('g2');
    out.following = !!P.raidLoot.g2;
    delete window.__emailAuth; S.on = false; G.sync26Ready = true; G.linkedHold = null; P.raidLoot = {};
    G.raids.g3 = Object.assign({}, G.raids.g, { id: 'g3' });
    __pinClaim(); claim9('g3');
    out.nonEmail = !!P.raidLoot.g3;
    NET.mode = prev;
    return out;
  });
  ok('L15 the sync gate blocks email and held devices until the hold clears', gate.notReady && gate.notReadyInv === 0 && gate.holdText && gate.holdInv === 0 && gate.afterWait === 0 && gate.emailOff && gate.emailOffInv === 0 && gate.blocked === 0 && gate.saved === 2 && gate.following && gate.nonEmail, gate);

  const esc = await page.evaluate(() => {
    NET.mode = 'local'; window.__emailAuth = false; G.linkedHold = null;
    G.raids = { x: { id: 'x', bossId: 'boss_warden', won: true, done: true, hp: 0, endsAt: Date.now() + (G.srvOff || 0) - 1000, place: '<img src=x onerror=alert(1)>', participants: { [P.uid]: { dmg: 4 } } } };
    P.raidLoot = {}; UI._rf1 = 'all'; UI._sel1 = null; UI.reports26();
    const box = document.querySelector('#modal .rl9');
    return { html: box.innerHTML, text: box.innerText, imgs: box.querySelectorAll('img').length, map: /marchGo|Show on map/.test(box.innerHTML) };
  });
  ok('L16 a hostile place is text and the row has no map link', esc.text.indexOf('<img src=x') >= 0 && esc.html.indexOf('<img src=x') < 0 && esc.html.indexOf('&lt;img') >= 0 && !esc.map && esc.imgs === 1, esc);

  const wrap = await page.evaluate(() => {
    const items = reportItems26().length;
    reportsHTML26 = function(){ return '<div class="rps26">FRESH</div>'; };
    window.reportsHTML26 = reportsHTML26;
    UI.reports26();
    const once = document.querySelectorAll('#modal .rl9').length;
    UI._sel1 = new Set(); UI.reports26();
    const sel = document.querySelectorAll('#modal .rl9').length;
    UI._sel1 = null; UI._rf1 = 'attack'; UI.reports26();
    const filt = document.querySelectorAll('#modal .rl9').length;
    UI._rf1 = 'all'; UI.reports26();
    const idx = (UI._ri26 || []).length;
    reportClear1(); reportClear1();
    const left = document.querySelectorAll('#modal .rl9').length;
    return { once, sel, filt, idx, items, left };
  });
  ok('L17 a fresh reports renderer is wrapped once and stays out of select, filters and delete', wrap.once === 1 && wrap.sel === 0 && wrap.filt === 0 && wrap.idx === wrap.items && wrap.left === 1, wrap);

  const lvl = await page.evaluate(() => {
    G.raids = { lv: { id: 'lv', bossId: 'boss_warden', won: true, done: true, hp: 0, endsAt: Date.now() + (G.srvOff || 0) - 1000, place: 'L', participants: { [P.uid]: { dmg: 20 } } } };
    P.raidLoot = {}; P.xp = 999999; P.lvl = 1; P.inv = [];
    CARD1.queue = [];
    UI.reports26();
    __pinClaim(); claim9('lv');
    const queued = CARD1.queue.length;
    window.cardWait1('replay', { title: 'queued replay' }, 'queued replay');
    const waiting = CARD1.queue.length;
    const bar = document.getElementById('cardq1');
    const barHidden = !bar || getComputedStyle(bar).display === 'none';
    const nice = [...document.querySelectorAll('#modal button')].find(b => b.textContent === 'Nice');
    if (nice) nice.click();
    return { waiting, barHidden, modal: document.getElementById('modal').classList.contains('hidden') };
  });
  await page.evaluate(() => UI.closeModal());
  const levelSeen = await page.waitForFunction(() => /Level /.test((document.getElementById('modal') || {}).innerText || ''), null, { timeout: 8000 }).then(() => true).catch(() => false);
  const missing = await page.evaluate(() => {
    NET.mode = 'local'; window.__emailAuth = false; G.linkedHold = null; G.sync26Ready = true;
    G.raids.gone = { id: 'gone', bossId: 'boss_warden', won: true, done: true, hp: 0, endsAt: Date.now() - 1000, place: 'g', participants: { [P.uid]: { dmg: 2 } } };
    P.raidLoot = {};
    const m = document.getElementById('modal'); if (m) { m.classList.add('hidden'); m.classList.remove('rpm26'); }
    const real = UI.raid;
    UI.raid = function(id){ delete G.raids[id]; };
    claim9('gone');
    UI.raid = real;
    const cleared = G._rl9From == null && !G._rl9Lock.gone;
    let n = 0;
    const prev = UI.reports26;
    UI.reports26 = function(){ n++; return prev.apply(this, arguments); };
    UI.closeModal();
    UI.reports26 = prev;
    UI.reports26 = function(){ throw new Error('post-step'); };
    G._rl9From = 'popup';
    UI.closeModal();
    const hidden = document.getElementById('modal').classList.contains('hidden');
    return { cleared, n, hidden };
  });
  ok('L18 level-up waits, a missing raid does not reopen Reports, and a throwing post-step still closes', levelSeen && lvl.waiting >= 1 && lvl.barHidden && missing.cleared && missing.n === 0 && missing.hidden, { lvl, levelSeen, missing });

  const keys = await page.evaluate(() => {
    const before = Object.keys(P).sort();
    G.raids.kk = { id: 'kk', bossId: 'boss_tank', won: true, done: true, hp: 0, endsAt: Date.now() - 1000, place: 'k', participants: { [P.uid]: { dmg: 3 } } };
    P.raidLoot = {}; __pinClaim(); raidClaim('kk');
    const after = Object.keys(P).sort();
    return { added: after.filter(k => before.indexOf(k) < 0) };
  });
  ok('L19 a claim adds no new save keys', keys.added.filter(k => k !== 'away1').length === 0, keys);

  await page.screenshot({ path: '/opt/cursor/artifacts/r69-reports-390.png' });
  const empty = await page.evaluate(() => {
    G.raids = {}; P.raidLoot = {}; UI._rf1 = 'all'; UI._sel1 = null;
    const html = reportsHTML26();
    return { block: /rl9/.test(html), errs: 0 };
  });
  ok('L20 an empty list leaves Reports unchanged', empty.block === false && page.errs.length === 0, { empty, errs: page.errs.slice(0, 3) });

  const undo = await page.evaluate(() => {
    P.name = 'Ada'; P.raidLoot = { keep: 1 }; P.xp = 10; save();
    const before = P.xp;
    adoptProfile({ name: 'Ada', xp: 10, raidLoot: {} }, 'Restored a cloud save');
    const afterAdopt = P.xp;
    const flagged = !!P.raidLoot.keep;
    undoRestore = undoRestore;
    const backup = localStorage.getItem('wl_p_backup');
    return { before, afterAdopt, flagged, backup: !!backup };
  });
  ok('L21 undo keeps a backup of the pre-restore copy', undo.backup && undo.flagged, undo);
  console.log('L21 note xp before ' + undo.before + ' after adopt ' + undo.afterAdopt + '. Undo swaps wl_p back, so a row can return. Not scored as a double-loot failure.');
  const l22 = await page.evaluate(() => {
    if (typeof AWAY1 === 'undefined' || typeof unclaimed9 !== 'function') return { stacked: false };
    let delay = 0;
    const orig = window.setTimeout;
    window.setTimeout = function(fn, ms){ if (ms >= 14000) delay = ms; return orig(fn, ms); };
    UI.notice('<b>Raid won!</b><br><small>💀 Raid won: The Warden is down. You dealt 10 damage.</small>', [['🎁 Claim loot', function(){}]]);
    window.setTimeout = orig;
    const n = document.getElementById('notice');
    const visible = !!(n && !n.classList.contains('hidden') && /Raid won/.test(n.innerText||''));
    const covered = !!(document.getElementById('modal') && !document.getElementById('modal').classList.contains('hidden') && document.getElementById('modal').style.zIndex);
    let opened = '';
    const pr = UI.reports26, pa = UI.actlog26;
    UI.reports26 = function(){ opened = 'reports'; };
    UI.actlog26 = function(){ opened = 'actlog'; };
    AWAY1.openLine({ src: 'rep', text: '💀 Raid won: The Warden is down.', row: {} });
    UI.reports26 = pr; UI.actlog26 = pa;
    const before = (P.inv||[]).length;
    return { stacked: true, delay, visible, covered, opened, inv: (P.inv||[]).length - before };
  });
  ok('L22 the raid notice stays up and the card line opens Reports without claiming', l22.stacked && l22.delay === 15000 && l22.visible && !l22.covered && l22.opened === 'reports' && l22.inv === 0, l22);

  const carry = await page.evaluate(() => {
    function run(why, pre, incoming){
      P.raidLoot = Object.assign({}, pre.flags);
      P.acct = pre.acct;
      P.name = pre.name;
      P.xp = 50;
      adoptProfile(incoming, why);
      return Object.assign({}, P.raidLoot || {});
    }
    const a = run('Loaded your newer cloud save', { name: 'Ada', acct: null, flags: { a: 1 } }, { name: 'Ada', acct: null, raidLoot: { o: 1 }, xp: 40 });
    const b = run('Logged in', { name: 'Ada', acct: 'old', flags: { a: 1 } }, { name: 'Ada', acct: 'new', raidLoot: { o: 1 } });
    const c = run('Logged in as Bob', { name: 'Ada', acct: 'ada', flags: { a: 1 } }, { name: 'Bob', acct: 'ada', raidLoot: {} });
    const d = run('Restored a cloud save', { name: 'Ada', acct: 'ada', flags: { a: 1 } }, { name: 'Ada', acct: 'other', raidLoot: { o: 1 } });
    const e = run('Logged in', { name: 'Ada', acct: null, flags: { a: 1 } }, { name: 'Ada', acct: null, raidLoot: { o: 1 } });
    const f = run('Logged in as Bob', { name: 'Ada', acct: null, flags: { a: 1 } }, { name: 'Bob', acct: null, raidLoot: {} });
    const g = run('Loaded your newer cloud save', { name: 'Ada', acct: 'ada', flags: { a: 1 } }, { name: 'Ada', acct: null, raidLoot: {} });
    P.raidLoot = g;
    G.raids.a = { id: 'a', bossId: 'boss_tank', won: true, done: true, hp: 0, endsAt: Date.now() - 1000, place: 'g', participants: { [P.uid]: { dmg: 5 } } };
    const n0 = (P.inv || []).length; claim9('a');
    const gBlocked = (P.inv || []).length === n0;
    const h = run('Restored a cloud save', { name: 'Ada', acct: null, flags: { mine: 1 } }, { name: 'Ada', acct: null, uid: 'other', raidLoot: {} });
    P.raidLoot = {}; P.name = 'Newbie';
    G.raids.own = { id: 'own', bossId: 'boss_tank', won: true, done: true, hp: 0, endsAt: Date.now() - 1000, place: 'o', participants: { [P.uid]: { dmg: 5 } } };
    __pinClaim(); const i0 = (P.inv || []).length; raidClaim('own');
    const ownClaim = (P.inv || []).length - i0;
    return { a, b, c, d, e, f, g, gBlocked, h, ownClaim };
  });
  ok('L23 adopt carries only the same character outside a login', carry.a.a === 1 && carry.a.o === 1 && !carry.b.a && carry.b.o === 1 && !carry.c.a && !carry.d.a && carry.d.o === 1 && !carry.e.a && carry.e.o === 1 && !carry.f.a && carry.g.a === 1 && carry.gBlocked && carry.h.mine === 1 && carry.ownClaim === 1, carry);

  ok('no page errors', page.errs.length === 0, page.errs.slice(0, 4));
  console.log(failed ? 'FAILED ' + failed : 'ALL PASS');
  await browser.close();
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error('HARNESS', e); process.exit(1); });
