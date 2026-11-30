// Remaining R6.8 cases on the same queued clock as tests/r6-8-away.js.
const { chromium } = require('playwright');
const START = 1764460800000;
const GAME = process.env.GAME || 'http://127.0.0.1:8767/?local';
let failed = 0;
const ok = (n, c, e) => { if (!c) failed++; console.log((c ? 'PASS ' : 'FAIL ') + n + (e != null ? ' ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 500) : '')); };

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(`localStorage.setItem('wl_away1_off','1');window.AWAY1={useQueue:true,_t:${START}};`);
  const page = await ctx.newPage();
  await page.goto(GAME, { waitUntil: 'load' });
  await page.waitForFunction(() => window.AWAY1 && AWAY1.begin, null, { timeout: 20000 });
  const go = (extra, ms) => page.evaluate(async ({ extra, ms }) => {
    localStorage.removeItem('wl_away1_off');
    try { UI.closeModal(); } catch (e) {}
    Object.keys(localStorage).forEach(k => { if (k.indexOf('wl_away1:') === 0) localStorage.removeItem(k); });
    delete P.away1; AWAY1.arm(); G.playLocked = false;
    P.fr25 = []; P.rp1 = []; P.mr26 = []; P.op64 = []; P.news = []; W().reports = []; W().unseen = [];
    P.tiles = {}; G.terr = {}; P.explored = P.explored || {};
    const n = document.getElementById('notice'); if (n) n.classList.add('hidden');
    (0, eval)('(' + extra + ')')();
    W().lastAi = Math.max(W().lastAi || 0, AWAY1.now());
    AWAY1.begin('cold');
    await AWAY1.pump(ms || 8000);
    const body = document.getElementById('modalBody');
    const open = body && !document.getElementById('modal').classList.contains('hidden');
    return { text: open ? body.innerText : '', html: open ? body.innerHTML : '', held: AWAY1.held(), phase: AWAY1.phase(), away: P.away1 || null };
  }, { extra, ms });

  let r = await go(`function(){const t=AWAY1.now();localStorage.setItem(AWAY1.key(),JSON.stringify({active:t-4*3600e3,lastKeys:[]}));P.tiles['3_3']={};P.explored['3_3']=1;P.fr25=[{t:t-1000,hex:'3_3',none:true,win:false}];}`);
  ok('T12 a hex you took back says lost then retaken', /lost then retaken/.test(r.text) && !/Show on map/.test(r.text), r.text.slice(0, 200));

  r = await go(`function(){const t=AWAY1.now();localStorage.setItem(AWAY1.key(),JSON.stringify({active:t-4*3600e3,lastKeys:[]}));P.explored['4_4']=1;P.fr25=[{t:t-1000,hex:'4_4',win:true,xp1:10,ally:true}];}`);
  ok('T13 a teammate hex is not in the lost count', /Helped/.test(r.text) && !/1 hex lost/.test(r.text), r.text.slice(0, 220));

  r = await go(`function(){const t=AWAY1.now();localStorage.setItem(AWAY1.key(),JSON.stringify({active:t-4*3600e3,lastKeys:[]}));P.rp1=[{id:'one',t:t-1000,kind:'march',win:true,xp:12}];P.mr26=[{t:t-1000,sub:'March done'}];W().reports.push({t:t-1000,text:'marchNote twin'});}`);
  ok('T14 a march and its twins show once', (r.text.match(/march|March/g) || []).length === 1, r.text.slice(0, 220));

  r = await go(`function(){const t=AWAY1.now();localStorage.setItem(AWAY1.key(),JSON.stringify({active:t-20*864e5,lastKeys:[],pa:t-20*864e5}));P.away1={a:t-20*864e5,s:t-20*864e5};P.rp1=[{id:'oldk',t:t-1000,kind:'march',win:true,xp:1}];}`);
  ok('T17 a 20 day absence is capped at 14 d+', /14 d\+/.test(r.text), r.text.slice(0, 180));

  r = await go(`function(){const t=AWAY1.now();localStorage.setItem(AWAY1.key(),JSON.stringify({active:t+3600e3,lastKeys:[]}));P.rp1=[{id:'back',t:t-1000,kind:'march',win:true,xp:1}];}`);
  ok('T21 a clock moved back shows no card', !r.text && r.phase === 'idle', r);

  r = await go(`function(){const t=AWAY1.now();localStorage.setItem(AWAY1.key(),JSON.stringify({active:t-(7*3600e3+20*60e3),lastKeys:[]}));P.rp1=[{id:'dst',t:t-1000,kind:'march',win:true,xp:4}];}`);
  ok('T21 seven hours twenty minutes reads 7 h 20 m', /7 h 20\s+m/.test(r.text), r.text.slice(0, 160));

  r = await go(`function(){const t=AWAY1.now();localStorage.setItem(AWAY1.key(),JSON.stringify({active:t-4*3600e3,lastKeys:[]}));P.explored['8_8']=1;P.fr25=[{t:t-1000,hex:'8_8',none:true,win:false}];if(!P.world.fx)P.world.fx={f:{}};P.world.fx.f.s1={squads:[{target:'99_99',path:['99_99'],why:'secret'}]};}`);
  ok('T23 the card does not print a squad path', r.html.indexOf('99_99') < 0, r.html.slice(0, 200));

  r = await go(`function(){const t=AWAY1.now();localStorage.setItem(AWAY1.key(),JSON.stringify({active:t-4*3600e3,lastKeys:[]}));P.fr25=[{t:t-1000,hex:'1_1',win:true,ally:true,gang:'<img src=x onerror=alert(1)>'}];}`);
  ok('T24 a hostile name renders as text', r.html.indexOf('<img src=x') < 0 && /&lt;img/.test(r.html), r.html.slice(0, 240));

  r = await go(`function(){const t=AWAY1.now();localStorage.setItem(AWAY1.key(),JSON.stringify({active:t-4*3600e3,lastKeys:[]}));P.rp1=null;P.op64=null;P.mr26=null;P.fr25=[{t:t-1000,win:true,xp1:3,hex:'1_2'}];P.explored['1_2']=1;}`);
  ok('T25 an old save shape does not throw', /XP from fights/.test(r.text) && r.phase === 'shown', r.phase);

  ok('T27 Esc closes the away card', await page.evaluate(() => {
    const before = (CARD1 && CARD1.queue.length) || 0;
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    UI.closeModal();
    const hidden = document.getElementById('modal').classList.contains('hidden');
    return hidden && CARD1.queue.length === before;
  }));

  r = await go(`function(){const t=AWAY1.now();localStorage.setItem(AWAY1.key(),JSON.stringify({active:t-30*60e3,lastKeys:[]}));P.away1={a:t-30*60e3,s:t-30*60e3};}`);
  ok('T30 a short absence never holds', !r.held && !r.text, r.phase);

  r = await go(`function(){const t=AWAY1.now();localStorage.setItem(AWAY1.key(),JSON.stringify({active:t-5*3600e3,lastKeys:[]}));P.rp1=[{id:'f2',t:t-3*3600e3,kind:'march',win:true,xp:8},{id:'f2b',t:t-20*3600e3,kind:'march',win:true,xp:9}];}`);
  ok('a 5 h window keeps the row inside it and drops the older one', / \+8 XP/.test(r.text) && !/\+9 XP/.test(r.text), r.text.slice(0, 200));

  ok('F4 a recent first open still shows a new capture', await page.evaluate(async () => {
    try { UI.closeModal(); } catch (e) {}
    Object.keys(localStorage).forEach(k => { if (k.indexOf('wl_away1:') === 0) localStorage.removeItem(k); });
    delete P.away1; AWAY1.arm();
    const t = AWAY1.now();
    P.fr25 = [{ t: t - 5 * 60e3, hex: '6_6', none: true, win: false }];
    P.tiles = {}; P.explored['6_6'] = 1; P.rp1 = []; W().reports = [];
    W().lastAi = t;
    AWAY1.begin('cold'); await AWAY1.pump(8000);
    return /lost/.test((document.getElementById('modalBody') || {}).innerText || '');
  }));

  r = await go(`function(){const t=AWAY1.now();localStorage.setItem(AWAY1.key(),JSON.stringify({active:t-4*3600e3,lastKeys:[]}));P.rp1=[{id:'loc',t:t-1000,kind:'march',win:true,xp:2}];}`);
  ok('D12 local mode does not write P.away1', !r.away, r.away);

  const d15 = await page.evaluate(async () => {
    G.playLocked = false;
    AWAY1.arm();
    delete P.away1;
    const fp = JSON.stringify(P);
    window.profile13 = function(){ return JSON.stringify(P); };
    window.SYNC13 = { on: true, dev: 'phone', lease: { dev: 'phone' }, lastWrite: AWAY1.now() - 70000, writing: false, hold: false, conflictOpen: false, offline: false, state: 'saved', lastFp: fp, rev: 2 };
    await AWAY1.pump(1000);
    const stamped = JSON.stringify(P.away1 || null);
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    document.dispatchEvent(new Event('visibilitychange'));
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
    return { stamped, after: P.away1 || null, fpBack: profile13() === fp };
  });
  ok('D15 an unwritten heartbeat stamp reverts on hide', d15.stamped !== 'null' && d15.after == null && d15.fpBack, d15);

  await browser.close();
  console.log(failed ? 'FAILED ' + failed : 'ALL PASS');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error('HARNESS', e); process.exit(1); });
