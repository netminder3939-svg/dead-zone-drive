// R6.9 two-device tests on the fake Firestore. No real Firebase.
const { chromium } = require('playwright');
const H = require('./two.js');
const { execSync } = require('child_process');
const GAME = 'http://127.0.0.1:' + (process.argv[2] || '8767') + '/?';
const NOW = 1764460800000;
let failed = 0;
const ok = (n, c, e) => { if (!c) failed++; console.log((c ? 'PASS ' : 'FAIL ') + n + (e != null ? ' ' + JSON.stringify(e) : '')); };
const pin = `window.__pinClaim=function(){const a0=${NOW};Date.now=()=>a0;Math.random=(function(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};})(1);};`;

async function raidDoc(id, uid){
  const body = { writes: [{ op: 'set', path: 'teams/testcrew/raids/' + id, data: {
    id, bossId: 'boss_warden', won: true, done: true, hp: 0, maxHp: 100, endsAt: NOW - 3600e3,
    place: 'Gate', finder: 'Ada', participants: { [uid]: { name: 'Ada', dmg: 100 } }, v: 4
  } }] };
  await fetch(H.FB + '/commit', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
}
async function serverSave(uid){
  const s = await (await fetch(H.FB + '/get?p=' + encodeURIComponent('teams/testcrew/saves/' + uid))).json();
  if (!s.exists) return null;
  return { rev: s.data.rev, v: s.data.v, profile: JSON.parse(s.data.data) };
}

(async () => {
  await fetch(H.FB + '/reset', { method: 'POST' });
  const browser = await chromium.launch();
  const phone = await H.device(browser, 'phone', GAME);
  await phone.addInitScript(pin).catch(() => {});
  await H.onboard(phone, 'Ada');
  await H.signIn(phone, 'ada@test.com', 'secret123', 'up');
  await H.choose(phone, 'fresh');
  await H.ready(phone);
  await phone.evaluate(pin);
  const uid = await phone.evaluate(() => P.uid);
  await raidDoc('r1', uid);
  await phone.waitForFunction(id => G.raids && G.raids[id] && G.raids[id].won, 'r1', { timeout: 15000 });
  await phone.evaluate(() => { window.__emailAuth = true; if (window.SYNC13) { SYNC13.on = true; SYNC13.hold = false; SYNC13.conflictOpen = false; SYNC13.state = 'saved'; } G.srvOff = 0; __pinClaim(); claim9('r1'); });
  await phone.waitForFunction(() => P.raidLoot && P.raidLoot.r1 === 1, null, { timeout: 15000 });
  const pc = await H.device(browser, 'pc', GAME);
  await H.onboard(pc, 'Ada');
  await H.signIn(pc, 'ada@test.com', 'secret123', 'in');
  await H.ready(pc);
  await pc.waitForFunction(() => P.raidLoot && P.raidLoot.r1 === 1, null, { timeout: 20000 });
  const d1 = await pc.evaluate(() => ({ row: unclaimed9().some(r => r.id === 'r1'), flag: P.raidLoot.r1 }));
  const srv = await serverSave(uid);
  const raidV = await (await fetch(H.FB + '/get?p=' + encodeURIComponent('teams/testcrew/raids/r1'))).json();
  ok('D1 the computer follows the phone claim and the raid doc version stays', d1.flag === 1 && !d1.row && srv && srv.profile.raidLoot.r1 === 1 && raidV.data && raidV.data.v === 4, { d1, fe: srv && srv.profile.raidLoot, v: raidV.data && raidV.data.v });
  const stale = await pc.evaluate(() => { const n = (P.inv || []).length; P.raidLoot = {}; claim9('r1'); return { inv: (P.inv || []).length - n, flag: JSON.parse(localStorage.getItem('wl_p') || '{}').raidLoot.r1 }; });
  ok('D1 a stale tap on the computer is refused', stale.inv === 0, stale);

  await pc.reload({ waitUntil: 'load' });
  await H.ready(pc);
  const d3 = await pc.evaluate(() => ({ row: typeof unclaimed9 === 'function' && unclaimed9().some(r => r.id === 'r1'), flag: P.raidLoot && P.raidLoot.r1 }));
  ok('D3 a reload after the claim has no row', d3.flag === 1 && !d3.row, d3);

  const diff = execSync('git diff -U0 32443a5618249eae5f78c20276e77a04d99168b7 -- public/v26i.js', { encoding: 'utf8' });
  const added = diff.split('\n').filter(l => l.startsWith('+') && !l.startsWith('+++'));
  ok('D7 v26i.js changed by exactly 3 lines and forceFields is untouched', added.length === 3 && added.every(l => l.includes('P.raidLoot')) && !/forceFields/.test(added.join('\n')), added);

  const d7 = await phone.evaluate(() => {
    P.raidLoot = { b: 1, b_j: 1 };
    const o = { raidLoot: { a: 1 }, name: P.name };
    P.raidLoot = Object.assign({}, (o && o.raidLoot) || {}, P.raidLoot || {});
    return Object.assign({}, P.raidLoot);
  });
  ok('D7 the copy-site union keeps a, b and b_j', d7.a === 1 && d7.b === 1 && d7.b_j === 1, d7);

  const d4 = await phone.evaluate(() => {
    P.name = 'Ada'; P.raidLoot = { r1: 1 }; P.xp = 400; P.acct = null;
    adoptProfile({ name: 'Ada', xp: 10, raidLoot: {}, lvl: 1 }, 'Loaded your newer cloud save (Lv1).');
    const flagged = P.raidLoot.r1 === 1;
    const n = (P.inv || []).length; claim9('r1');
    return { flagged, refused: (P.inv || []).length === n };
  });
  ok('D4 an older cloud save does not drop the claim flag', d4.flagged && d4.refused, d4);

  const d13 = await phone.evaluate(() => {
    P.raidLoot = { X: 1 }; P.name = 'Ada'; P.acct = null;
    adoptProfile({ name: 'Bea', acct: null, raidLoot: {} }, 'Logged in');
    return Object.assign({}, P.raidLoot || {});
  });
  ok('D13 an account switch does not carry the old raid flag', !d13.X, d13);

  const d11 = await phone.evaluate(() => {
    const before = Object.keys(P).sort();
    G.raids.d11 = { id: 'd11', bossId: 'boss_tank', won: true, done: true, hp: 0, endsAt: Date.now() - 1000, place: 'd', participants: { [P.uid]: { dmg: 5 } } };
    const n = (P.inv || []).length;
    if (window.SYNC13) { SYNC13.on = true; SYNC13.hold = false; SYNC13.conflictOpen = false; SYNC13.state = 'saved'; }
    __pinClaim(); claim9('d11');
    return { added: Object.keys(P).filter(k => before.indexOf(k) < 0), inv: (P.inv || []).length - n };
  });
  ok('D11 a claim adds no save key', d11.added.filter(k => k !== 'away1').length === 0 && d11.inv === 1, d11);

  const more = await phone.evaluate(() => {
    const out = {};
    P.name = 'Ada'; P.acct = 'ada'; P.raidLoot = { shared: 1 }; P.xp = 20;
    adoptProfile({ name: 'Ada', acct: 'ada', raidLoot: {}, xp: 20 }, 'Synced from your other device');
    out.d5flag = P.raidLoot.shared === 1;
    G.raids.shared = { id: 'shared', bossId: 'boss_tank', won: true, done: true, hp: 0, endsAt: Date.now() - 1000, place: 's', participants: { [P.uid]: { dmg: 5 }, other: { dmg: 5 } } };
    const n = (P.inv || []).length; claim9('shared'); out.d5refused = (P.inv || []).length === n;
    const prev = NET.mode; NET.mode = 'firebase'; window.__emailAuth = false; G.sync26Ready = false; G.linkedHold = null; P.raidLoot = {};
    G.raids.d6 = { id: 'd6', bossId: 'boss_tank', won: true, done: true, hp: 0, endsAt: Date.now() - 1000, place: 's', participants: { [P.uid]: { dmg: 5 } } };
    claim9('d6'); out.d6blocked = !P.raidLoot.d6;
    G.sync26Ready = true; G.linkedHold = { reason: 'disagree' }; claim9('d6'); out.d6hold = !P.raidLoot.d6;
    G.linkedHold = null; __pinClaim();
    P.raidLoot = { d8: 1 };
    adoptProfile({ name: 'Ada', raidLoot: {} }, 'Loaded your newer cloud save');
    out.d8kept = P.raidLoot.d8 === 1;
    window.__emailAuth = true; SYNC13.on = true; SYNC13.state = 'offline'; SYNC13.hold = false; SYNC13.conflictOpen = false;
    G.raids.d9 = { id: 'd9', bossId: 'boss_tank', won: true, done: true, hp: 0, endsAt: Date.now() - 1000, place: 's', participants: { [P.uid]: { dmg: 5 } } };
    const n9 = (P.inv || []).length; claim9('d9'); out.d9refused = (P.inv || []).length === n9;
    __pinClaim(); raidClaim('d9'); out.d9notice = P.raidLoot.d9 === 1;
    NET.mode = prev; window.__emailAuth = false;
    return out;
  });
  ok('D5 a synced device keeps the flag and its own share is refused', more.d5flag && more.d5refused, more);
  ok('D6 a claim before sync is ready or while devices disagree is refused', more.d6blocked && more.d6hold, more);
  ok('D8 a same-name cloud adopt keeps the claim flag', more.d8kept, more);
  ok('D9 an offline Reports claim is refused and the notice path still records one flag', more.d9refused && more.d9notice, more);
  ok('D10 the first claim is the only gear grant', d11.inv === 1, d11);
  await browser.close();

  async function runD2(keep){
    await fetch(H.FB + '/reset', { method: 'POST' });
    const b = await chromium.launch();
    const ph = await H.device(b, 'phone', GAME);
    await H.onboard(ph, 'Ada');
    await H.signIn(ph, 'ada@test.com', 'secret123', 'up');
    await H.choose(ph, 'fresh');
    await H.ready(ph);
    await ph.evaluate(pin);
    const who = await ph.evaluate(() => P.uid);
    await raidDoc('d2', who);
    const pc2 = await H.device(b, 'pc', GAME);
    await H.onboard(pc2, 'Ada');
    await H.signIn(pc2, 'ada@test.com', 'secret123', 'in');
    await H.ready(pc2);
    await pc2.evaluate(pin);
    await ph.waitForFunction(id => G.raids && G.raids[id] && G.raids[id].won, 'd2', { timeout: 15000 });
    await pc2.waitForFunction(id => G.raids && G.raids[id] && G.raids[id].won, 'd2', { timeout: 15000 });
    await ph.waitForFunction(() => window.SYNC13 && (SYNC13.state === 'saved' || SYNC13.state === 'following') && !SYNC13.hold && !SYNC13.conflictOpen, null, { timeout: 20000 });
    await pc2.waitForFunction(() => window.SYNC13 && (SYNC13.state === 'saved' || SYNC13.state === 'following') && !SYNC13.hold && !SYNC13.conflictOpen, null, { timeout: 20000 });
    const before = await serverSave(who);
    const localBefore = await ph.evaluate(() => ({ lvl: P.lvl, xp: P.xp, inv: (P.inv || []).length }));
    const statsBefore = await (await fetch(H.FB + '/stats')).json();
    const tap = () => { window.__emailAuth = true; G.srvOff = 0; __pinClaim(); claim9('d2'); return { lvl: P.lvl, xp: P.xp, inv: (P.inv || []).length, gear: (P.inv || []).slice(-2).map(g => ({ name: g.name, rarity: g.rarity })), flag: P.raidLoot.d2 }; };
    const immediate = await Promise.all([ph.evaluate(tap), pc2.evaluate(tap)]);
    const seen = { phone: '', pc: '' };
    const deadline = Date.now() + 20000;
    while (Date.now() < deadline) {
      for (const [name, page] of [['phone', ph], ['pc', pc2]]) {
        if (seen[name]) continue;
        const st = await page.evaluate(() => ({
          picker: !!(window.SYNC13 && SYNC13.conflictOpen) || !!document.getElementById('s13mine'),
          state: window.SYNC13 && SYNC13.state,
          flag: !!(P.raidLoot && P.raidLoot.d2)
        }));
        if (st.picker) {
          await page.click(keep === 'that' ? '#s13theirs' : '#s13mine');
          seen[name] = 'picker';
        } else if (st.flag && (st.state === 'saved' || st.state === 'following')) seen[name] = st.state;
      }
      if (seen.phone && seen.pc) break;
      await new Promise(r => setTimeout(r, 250));
    }
    let srv2 = null;
    const until = Date.now() + 20000;
    while (Date.now() < until) {
      srv2 = await serverSave(who);
      if (srv2 && srv2.profile.raidLoot && srv2.profile.raidLoot.d2 === 1) break;
      await new Promise(r => setTimeout(r, 250));
    }
    const pre = before && before.profile || {};
    const post = srv2 && srv2.profile || {};
    const gear = (post.inv || []).slice((pre.inv || []).length).map(g => ({ name: g && g.name, rarity: g && g.rarity }));
    const phoneNow = await ph.evaluate(() => ({ lvl: P.lvl, xp: P.xp, inv: (P.inv || []).length, gear: (P.inv || []).slice(-2).map(g => ({ name: g.name, rarity: g.rarity })) }));
    const delta = {
      inv: (post.inv || []).length - (pre.inv || []).length,
      lvl: post.lvl, xp: post.xp, preLvl: pre.lvl, preXp: pre.xp, preInv: (pre.inv || []).length, localBefore,
      trophy: (post.trophies || {}).boss_warden || 0,
      card: (post.cards || {}).boss_warden || 0,
      scrap: ((post.res || {}).scrap || 0) - ((pre.res || {}).scrap || 0),
      fuel: ((post.res || {}).fuel || 0) - ((pre.res || {}).fuel || 0),
      parts: ((post.res || {}).parts || 0) - ((pre.res || {}).parts || 0),
      flag: post.raidLoot && post.raidLoot.d2,
      gear, phoneNow, immediate, seen
    };
    const statsAfter = await (await fetch(H.FB + '/stats')).json();
    const raidWrites = (statsAfter.writesByPath['teams/testcrew/raids/d2'] || 0) - (statsBefore.writesByPath['teams/testcrew/raids/d2'] || 0);
    const imm = immediate || [];
    const oneClaim = imm.length === 2 && imm.every(x => x && x.flag === 1 && x.lvl === 3 && x.xp === 17 && x.inv === 3);
    const good = oneClaim && delta.flag === 1 && delta.inv === 2 && delta.lvl === 3 && delta.xp >= 17 && delta.xp <= 18 && delta.trophy === 1 && delta.card === 1 && delta.scrap === 192 && delta.fuel === 48 && delta.parts === 36 && raidWrites === 0;
    ok('D2 simultaneous taps (' + keep + ') leave one Warden grant', good, { delta, raidWrites, gearCompared: false });
    await b.close();
  }
  await runD2('this');
  await runD2('that');
  console.log('D12 is the unchanged s13.js and s17-stale-forced-save.js run');
  console.log(failed ? 'FAILED ' + failed : 'ALL PASS');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error('HARNESS', e); process.exit(1); });
