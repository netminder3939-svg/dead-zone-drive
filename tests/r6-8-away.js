// R6.8 away card. Harness option 2: AWAY1.now / AWAY1.sched queue, installed before page scripts.
// The game's own catch-up is not driven by a global fake clock (that stalls Leaflet). Tests seed rows
// and call AWAY1.begin, then AWAY1.pump. ?local unless a case says otherwise.
const { chromium } = require('playwright');
const os = require('os');
const START = 1764460800000;
const GAME = process.env.GAME || 'http://127.0.0.1:8767/?local';
let failed = 0;
const ok = (n, c, e) => { if (!c) failed++; console.log((c ? 'PASS ' : 'FAIL ') + n + (e != null ? ' ' + (typeof e === 'string' ? e : JSON.stringify(e)) : '')); };
const INIT = `localStorage.setItem('wl_away1_off','1');window.AWAY1={useQueue:true,_t:${START}};`;

async function boot(browser){
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(INIT);
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.errs = errs;
  await page.goto(GAME, { waitUntil: 'load' });
  await page.waitForFunction(() => window.AWAY1 && typeof AWAY1.begin === 'function' && typeof P !== 'undefined', null, { timeout: 20000 });
  return page;
}
async function prep(page, extra){
  return page.evaluate(async (extra) => {
    localStorage.removeItem('wl_away1_off');
    Object.keys(localStorage).forEach(k => { if (k.indexOf('wl_away1:') === 0) localStorage.removeItem(k); });
    delete P.away1;
    P.fr25 = []; P.rp1 = []; P.mr26 = []; P.op64 = []; P.news = []; P.tiles = P.tiles || {};
    W().reports = []; W().unseen = [];
    G.terr = G.terr || {}; G.al = G.al || { act: [] };
    const m = document.getElementById('modal'); if (m) m.classList.add('hidden');
    const n = document.getElementById('notice'); if (n) n.classList.add('hidden');
    if (window.CARD1) CARD1.queue = [];
    if (AWAY1.arm) AWAY1.arm();
    G.playLocked = false;
    if (extra) (0, eval)('(' + extra + ')')();
    W().lastAi = AWAY1.now();
    AWAY1.begin('cold');
    await AWAY1.pump(8000);
    const body = document.getElementById('modalBody');
    return { phase: AWAY1.phase(), held: AWAY1.held(), text: body && !document.getElementById('modal').classList.contains('hidden') ? body.innerText : '', html: body ? body.innerHTML : '', key: localStorage.getItem(AWAY1.key()) };
  }, extra || '');
}

(async () => {
  const browser = await chromium.launch();
  const page = await boot(browser);
  ok('B1 no key and an empty first window stamps and does not hold', await page.evaluate(async () => {
    localStorage.removeItem('wl_away1_off');
    Object.keys(localStorage).forEach(k => { if (k.indexOf('wl_away1:') === 0) localStorage.removeItem(k); });
    delete P.away1; P.fr25 = []; P.rp1 = []; W().reports = []; P.rp26Seen = AWAY1.now();
    W().lastAi = AWAY1.now();
    AWAY1.begin('cold');
    await AWAY1.pump(5000);
    const k = JSON.parse(localStorage.getItem(AWAY1.key()) || 'null');
    return !AWAY1.held() && k && k.active && !document.body.innerText.includes('While you were away');
  }));

  const b2 = await prep(page, `function(){
    const t=AWAY1.now();
    localStorage.setItem(AWAY1.key(), JSON.stringify({active:t-3*3600e3,shown:t-3*3600e3,lastKeys:[]}));
    P.tiles={}; G.terr={}; P.explored={'1_1':1,'2_2':1};
    P.fr25=[
      {t:t-4000,hex:'1_1',none:true,win:false},
      {t:t-3000,hex:'2_2',win:true,xp1:351,gang:'Rust Dogs'}
    ];
    P.rp1=[{id:'m1',t:t-2500,kind:'march',win:true,xp:120}];
    P.mr26=[{t:t-2500,sub:'March done'}];
    W().reports.push({t:t-2000,text:'march note twin'});
    W().reports.push({t:t-1800,text:'🌅 Daily reset: scrap is in.'});
    P.op64=[{t:t-1500,hex:'2_2',kind:'home',ok:true}];
    P.news=[{key:'player:quests',t:t-1200}];
    P.quests={date:today(),list:[{done:true,claimed:false}]};
  }`);
  ok('B2 a 3h absence shows one card with the fight totals', /1 hex lost/.test(b2.text) && /2 won/.test(b2.text) && /\+471 XP from fights/.test(b2.text) && /Daily reset/.test(b2.text) && /Quests ready/.test(b2.text) && (b2.text.match(/March/g) || []).length <= 2, b2.text.slice(0, 400));
  ok('B8 the card has no Fight, March or Claim button', !/Fight|Claim loot|🚩 March to/.test(b2.html));

  const b3 = await prep(page, `function(){const t=AWAY1.now();localStorage.setItem(AWAY1.key(),JSON.stringify({active:t-30*60e3,shown:t-30*60e3,lastKeys:[]}));P.fr25=[{t:t-1000,hex:'1_1',none:true}];}`);
  ok('B3 thirty minutes shows no card', !/While you were away|hex lost/.test(b3.text) && !AWAY1_held(b3), b3.phase);
  function AWAY1_held(x){ return x.held; }

  const b4 = await prep(page, `function(){const t=AWAY1.now();localStorage.setItem(AWAY1.key(),JSON.stringify({active:t-3*3600e3,lastKeys:[]}));}`);
  ok('B4 an empty window releases the hold', b4.phase !== 'gate' && !b4.held && !/hex lost/.test(b4.text), b4.phase);

  ok('B5 closing stamps and a reload of the same clock shows nothing', await page.evaluate(async () => {
    const t = AWAY1.now();
    localStorage.setItem(AWAY1.key(), JSON.stringify({ active: t - 5 * 3600e3, lastKeys: [] }));
    P.fr25 = [{ t: t - 1000, hex: '9_9', none: true, win: false }]; P.tiles = {}; P.explored = { '9_9': 1 };
    W().lastAi = t; AWAY1.begin('cold'); await AWAY1.pump(8000);
    UI.closeModal();
    const k = JSON.parse(localStorage.getItem(AWAY1.key()) || '{}');
    P.fr25 = [{ t: t - 1000, hex: '9_9', none: true, win: false }];
    AWAY1.begin('cold'); await AWAY1.pump(4000);
    const body = document.getElementById('modal');
    const open = body && !body.classList.contains('hidden') && /While you were away/.test(document.getElementById('modalBody').innerText || '');
    return k.shown && !open;
  }));

  ok('B6 two hundred rows collapse to eight plus the rest', await page.evaluate(async () => {
    const t = AWAY1.now();
    localStorage.setItem(AWAY1.key(), JSON.stringify({ active: t - 5 * 3600e3, lastKeys: [] }));
    P.rp1 = []; P.fr25 = []; P.mr26 = []; P.op64 = []; P.news = []; W().reports = [];
    for (let i = 0; i < 200; i++) P.rp1.push({ id: 'r' + i, t: t - 1000 - i, kind: 'march', win: true, xp: 1 });
    AWAY1.arm(); W().lastAi = t; AWAY1.begin('cold'); await AWAY1.pump(8000);
    const text = document.getElementById('modalBody').innerText;
    return /192 more/.test(text);
  }));

  const b7a = await prep(page, `function(){const t=AWAY1.now();localStorage.setItem(AWAY1.key(),JSON.stringify({active:t-4*3600e3,lastKeys:[]}));P.rp1=[{id:'same',t:t-1000,kind:'march',win:true,xp:5}];}`);
  const b7b = await prep(page, `function(){const t=AWAY1.now();localStorage.setItem(AWAY1.key(),JSON.stringify({active:t-4*3600e3,lastKeys:[]}));P.rp1=[{id:'same',t:t-1000,kind:'march',win:true,xp:5}];}`);
  ok('B7 the same seed renders the same card', b7a.html && b7a.html === b7b.html);

  await page.setViewportSize({ width: 1280, height: 800 });
  const desk = await prep(page, `function(){const t=AWAY1.now();localStorage.setItem(AWAY1.key(),JSON.stringify({active:t-4*3600e3,lastKeys:[]}));P.rp1=[{id:'wide',t:t-1000,kind:'march',win:true,xp:5}];}`);
  const box = await page.evaluate(() => { const el = document.querySelector('.away1'); if (!el) return null; const r = el.getBoundingClientRect(); return { w: r.width, sw: el.scrollWidth }; });
  ok('B9 the card does not overflow at desktop width', box && box.w > 200 && box.sw <= box.w + 2, box);
  await page.setViewportSize({ width: 390, height: 844 });
  ok('B9 no page errors', page.errs.length === 0, page.errs.slice(0, 3));

  ok('T4 the away card is kept when 13 other items are queued', await page.evaluate(() => {
    CARD1.queue = [];
    for (let i = 0; i < 13; i++) cardWait1('replay', { title: 'r' + i }, 'r' + i);
    cardFront1('away1', { head: { text: 'x', ids: [] }, shown: [], crew: [], more: 0 }, '📬 While you were away');
    return CARD1.queue.some(x => x.kind === 'away1' && x.front) && CARD1.queue.length === 12;
  }));
  ok('T5 a bar tap opens the away item without saving', await page.evaluate(() => {
    let saves = 0; const orig = window.save; window.save = function(){ saves++; return orig.apply(this, arguments); };
    const unseen = JSON.stringify(W().unseen || []);
    CARD1.queue = [{ kind: 'away1', arg: { head: { text: 'Tap me', ids: [] }, shown: [], crew: [], more: 0 }, label: '📬 While you were away', front: true }];
    cardNext1();
    const opened = /Tap me/.test(document.getElementById('modalBody').innerText || '');
    window.save = orig;
    return opened && saves === 0 && JSON.stringify(W().unseen || []) === unseen;
  }));

  ok('T18 a storage failure shows no card', await page.evaluate(async () => {
    const orig = localStorage.setItem;
    localStorage.setItem = function(k){ if (String(k).indexOf('wl_away1:') === 0) throw new Error('quota'); return orig.apply(this, arguments); };
    const t = AWAY1.now();
    try { localStorage.setItem(AWAY1.key(), JSON.stringify({ active: t - 5 * 3600e3, lastKeys: [] })); } catch (e) {}
    P.rp1 = [{ id: 'q', t: t - 1000, kind: 'march', win: true, xp: 1 }];
    W().lastAi = t;
    let threw = false;
    try { AWAY1.begin('cold'); await AWAY1.pump(3000); } catch (e) { threw = true; }
    localStorage.setItem = orig;
    const open = /XP from fights/.test((document.getElementById('modalBody') || {}).innerText || '') && !document.getElementById('modal').classList.contains('hidden');
    return !threw && !open;
  }));

  const f1 = await page.evaluate(async () => {
    try { UI.closeModal(); } catch (e) {}
    Object.keys(localStorage).forEach(k => { if (k.indexOf('wl_away1:') === 0) localStorage.removeItem(k); });
    delete P.away1;
    AWAY1.arm();
    const t = AWAY1.now();
    P.fr25 = []; P.mr26 = []; P.op64 = []; P.news = []; W().reports = [];
    P.rp1 = [
      { id: 'old', t: t - 30 * 3600e3, kind: 'march', win: true, xp: 1 },
      { id: 'mid', t: t - 20 * 3600e3, kind: 'march', win: true, xp: 2 },
      { id: 'new', t: t - 3 * 3600e3, kind: 'march', win: true, xp: 3 }
    ];
    W().lastAi = 9e15; AWAY1.begin('cold'); await AWAY1.pump(6000);
    const text = (document.getElementById('modalBody') || {}).innerText || '';
    return { text: text.slice(0, 240), phase: AWAY1.phase(), held: AWAY1.held(), boot: AWAY1.bootDone(), ai: W().lastAi };
  });
  ok('F1 first open uses a 24h floor', /Catch-up since the update/.test(f1.text) && /\+2 XP/.test(f1.text) && /\+3 XP/.test(f1.text) && !/\+1 XP/.test(f1.text), f1);

  ok('F10 the kill switch writes nothing', await page.evaluate(async () => {
    localStorage.setItem('wl_away1_off', '1');
    Object.keys(localStorage).forEach(k => { if (k.indexOf('wl_away1:') === 0) localStorage.removeItem(k); });
    delete P.away1;
    P.rp1 = [{ id: 'k', t: AWAY1.now() - 1000, kind: 'march', win: true, xp: 9 }];
    AWAY1.begin('cold'); await AWAY1.pump(2000);
    localStorage.removeItem('wl_away1_off');
    return !localStorage.getItem(AWAY1.key()) && !P.away1;
  }));

  const t22 = await page.evaluate(async () => {
    function mb(a){ return function(){ a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
    const rnd = mb(1);
    W().reports = [];
    let guard = 0;
    while (JSON.stringify(P).length < 798000 && guard++ < 5000) {
      let s = 'report ';
      for (let i = 0; i < 60; i++) s += (rnd() * 1e9 >>> 0).toString(36) + ' ';
      W().reports.push({ t: 1700000000000 - W().reports.length, text: s });
    }
    const len = JSON.stringify(P).length;
    window.profile13 = function(){ return JSON.stringify(P); };
    window.SYNC13 = { on: true, dev: 'phone', lease: { dev: 'phone' }, lastWrite: AWAY1.now(), writing: false, hold: false, conflictOpen: false, offline: false, state: 'saved', lastFp: profile13(), rev: 3 };
    G.playLocked = false;
    AWAY1.arm();
    const raw = localStorage.getItem(AWAY1.key());
    const K = raw ? JSON.parse(raw) : { lastKeys: [] };
    K.pa = 0; K.ps = 0; localStorage.setItem(AWAY1.key(), JSON.stringify(K));
    delete P.away1;
    AWAY1.pCalls = 0;
    await AWAY1.pump(10 * 60 * 1000);
    const times = [];
    for (let i = 0; i < 200; i++) { const a = performance.now(); profile13(); times.push(performance.now() - a); }
    times.sort((a, b) => a - b);
    return { len, calls: AWAY1.pCalls, p50: Math.round(times[100] * 100) / 100, p95: Math.round(times[189] * 100) / 100 };
  });
  console.log('T22b machine ' + os.hostname() + ' ' + JSON.stringify(t22));
  ok('T22b gated profile13 calls stay within one per 15s', t22.calls <= 41 && t22.len >= 798000 && t22.len <= 802000, t22);
  await browser.close();
  console.log(failed ? 'FAILED ' + failed : 'ALL PASS');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error('HARNESS', e); process.exit(1); });
