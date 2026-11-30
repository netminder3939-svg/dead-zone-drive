// R6.8 "While you were away". Loads after build66.js and before raidloot1.js.
// Seen across devices is P.away1 {a,s}, written only when sync13 is already about to write.
(function(){
  const prev=window.AWAY1||{};
  const AWAY1=window.AWAY1=prev;
  AWAY1.minAwayMs=2*3600e3;
  const DAY=864e5, H14=14*DAY, FUTURE=5*60e3;
  if(AWAY1.useQueue){
    AWAY1._t=AWAY1._t||Date.now();
    AWAY1._q=AWAY1._q||[];
    AWAY1.now=function(){return AWAY1._t;};
    AWAY1.sched=function(fn,ms){AWAY1._q.push({at:AWAY1._t+ms,fn:fn});};
    function drain(){for(;;){AWAY1._q.sort(function(a,b){return a.at-b.at;});const n=AWAY1._q[0];if(!n||n.at>AWAY1._t)break;AWAY1._q.shift();try{n.fn();}catch(e){console.warn('away1 timer',e);}}}
    AWAY1.advance=function(ms){AWAY1._t+=ms;drain();};
    AWAY1.pump=async function(ms){const end=AWAY1._t+ms;let guard=0;while(AWAY1._t<end&&guard++<100000){const due=AWAY1._q.filter(function(x){return x.at<=end;}).sort(function(a,b){return a.at-b.at;})[0];const step=due?Math.max(1,due.at-AWAY1._t):Math.min(200,end-AWAY1._t);AWAY1._t=Math.min(end,AWAY1._t+step);drain();await Promise.resolve();await Promise.resolve();}};
    Date.now=function(){return AWAY1._t;};
  }
  if(typeof AWAY1.now!=='function')AWAY1.now=function(){return Date.now();};
  function later(fn,ms){if(typeof AWAY1.sched==='function')return AWAY1.sched(fn,ms);return setTimeout(fn,ms);}
  function now(){return AWAY1.now();}
  const esc=s=>typeof esc24==='function'?esc24(s):String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function fnv(s){let h=0x811c9dc5;s=String(s||'');for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,0x01000193);}return (h>>>0).toString(16);}
  function stepMs(){try{if(typeof H8_STEP==='function')return H8_STEP();}catch(e){}try{return (BAL.horde.stepMin||BAL.march.secPerHex/60)*60e3;}catch(e){return 40000;}}
  function margin(){return 60000+2*stepMs();}
  let rp26SeenSnap=0,uidAtLoad=null,lastAiAtLoad=null;
  try{rp26SeenSnap=+P.rp26Seen||0;uidAtLoad=P.uid||null;lastAiAtLoad=P.world&&P.world.lastAi!=null?+P.world.lastAi:null;}catch(e){}
  let storageKey=null,disabled=false,held=false,holdStarted=0,windowOpen=false,mode='',since=0,windowStart=0,lastAiPre=null,decisionKeys=[],buffer=[],opBuf=[],toastBuf=[],seenT={},covered=new Set(),hPre=null,lastVisible=0,comparedVisible=0,lastPAt=0,armedFor=null,phase='idle',model=null;
  AWAY1.pCalls=0;AWAY1.phase=function(){return phase;};
  function off(){try{return localStorage.getItem('wl_away1_off')==='1'||disabled;}catch(e){return true;}}
  function keyId(){if(!storageKey)storageKey='wl_away1:'+((typeof NET!=='undefined'&&NET.team)||'local')+':'+(P.uid||'local');return storageKey;}
  function readK(){try{const x=JSON.parse(localStorage.getItem(keyId())||'null');return x&&typeof x==='object'?x:null;}catch(e){return null;}}
  function writeK(k){try{localStorage.setItem(keyId(),JSON.stringify(k));return true;}catch(e){disabled=true;console.warn('away1 storage',e);return false;}}
  function num(v){return typeof v==='number'&&isFinite(v)?v:null;}
  function readR(){
    const r=P.away1;if(!r||typeof r!=='object')return {};
    const t=now();
    function one(v){v=num(v);if(v==null)return null;if(v>t+FUTURE){console.warn('away1 future stamp',v);return null;}if(v>t)return t;return v;}
    return {a:one(r.a),s:one(r.s)};
  }
  function clampW(v){v=num(v)||0;const t=now();if(v>t+FUTURE)return t;return v;}
  function maxN(list){let m=null;for(const v of list){const n=num(v);if(n==null)continue;if(m==null||n>m)m=n;}return m;}
  function fmt(ms,cap){if(cap==='14'&&ms>H14)return '14 d+';if(cap==='24'&&ms>=DAY)return '24 h';ms=Math.max(0,ms);const m=Math.round(ms/60000),h=Math.floor(m/60),rm=m%60;const mu=rm+'\u00a0m';if(h>=24){const d=Math.floor(ms/DAY);return d+' d';}if(h<=0)return mu;return rm?h+' h '+mu:h+' h';}
  function holdOn(){if(held||off())return;if(typeof cardHold1==='function')cardHold1(true);held=true;holdStarted=now();windowOpen=true;phase='gate';wraps(true);}
  function release(){if(!held){windowOpen=false;return;}held=false;windowOpen=false;try{if(typeof cardHold1==='function')cardHold1(false);}catch(e){}wraps(false);phase='idle';}
  function budgetOut(){return held&&now()-holdStarted>=85000;}
  let noticeInner=null,alertInner=null,opInner=null,noteInner=null,toastInner=null,paying=false;
  function wraps(on){
    if(on){
      if(!noticeInner&&UI.notice){noticeInner=UI.notice;UI.notice=function(html,btns){const plain=String(html||'').replace(/<[^>]*>/g,'').trim();if(held&&(/^(While you were away|Horde activity)\b/.test(plain)||/^🚩\s*\d+\s+tiles?\s+lost\b/.test(plain))){buffer.push({html:html,btns:btns});return;}return noticeInner.apply(this,arguments);};}
      if(!alertInner&&UI.attackAlert){alertInner=UI.attackAlert;UI.attackAlert=function(rep){if(held&&rep&&seenT[rep.t])return;if(rep&&rep.t!=null)seenT[rep.t]=1;return alertInner.apply(this,arguments);};}
      if(!opInner&&typeof opCard64==='function'){opInner=opCard64;opCard64=function(){if(held){opBuf.push([].slice.call(arguments));return;}return opInner.apply(this,arguments);};window.opCard64=opCard64;}
      if(!noteInner&&typeof notify26==='function'){noteInner=notify26;notify26=function(){if(held){toastBuf.push([].slice.call(arguments));return;}return noteInner.apply(this,arguments);};window.notify26=notify26;}
      if(!toastInner&&typeof toast==='function'){toastInner=toast;toast=function(msg){if(held&&paying&&/^🌅 Daily income/.test(String(msg||''))){toastBuf.push([msg]);return;}return toastInner.apply(this,arguments);};window.toast=toast;}
    }
  }
  function replayBuf(){
    const notes=buffer.splice(0),ops=opBuf.splice(0),toasts=toastBuf.splice(0);
    const play=function(){if(notes.length){const n=document.getElementById('notice');if(n&&!n.classList.contains('hidden'))return later(play,200);notes.splice(0).forEach(function(x){try{noticeInner.call(UI,x.html,x.btns||[]);}catch(e){}}); }ops.forEach(function(a){try{opInner.apply(null,a);}catch(e){}});toasts.forEach(function(a){try{(noteInner||toastInner).apply(null,a);}catch(e){}});};
    play();
  }
  function dropBuf(){buffer.length=0;opBuf.length=0;toastBuf.length=0;}
  try{if(typeof payReset==='function'){const _pay=payReset;payReset=function(){paying=true;try{return _pay.apply(this,arguments);}finally{paying=false;}};window.payReset=payReset;}}catch(e){}
  function rowSig(){try{const w=W();const times=[].concat(P.fr25||[],P.rp1||[],P.mr26||[],P.op64||[],w.reports||[],P.news||[]).map(function(r){return +r.t||0;});return times.length+'|'+(times.length?Math.max.apply(null,times):0);}catch(e){return '0';}}
  function milestones(kind){
    if(bootResets&&bootResets.done===false)return false;
    if(kind==='wake'){
      let horde=true;
      try{if(P.world&&typeof FX==='function'&&FX()&&FX().start){const step=stepMs();horde=FX().last>=Math.floor(windowStart/step);}}catch(e){horde=true;}
      let reset=true;
      try{if(W().lastReset!==pacificDate(now()))reset=false;}catch(e){}
      return horde&&reset;
    }
    if(bootResets&&bootResets.done===false)return false;
    let ai=false;
    try{ai=W().lastAi!=null&&+W().lastAi>=windowStart;}catch(e){}
    if(bootResets&&bootResets.done===false)return false;
    if(!ai)return false;
    if(typeof NET!=='undefined'&&NET.mode==='firebase'){const okSync=G.sync26Ready===true||(window.SYNC13&&SYNC13.on);if(!okSync)return false;}
    return true;
  }
  let bootResets=null,cardUp=false;
  try{if(typeof runResets==='function'){const _rr=runResets;runResets=function(){const first=!bootResets;if(first)begin('cold');const p=Promise.resolve(_rr.apply(this,arguments));if(first){bootResets=p;p.done=false;p.then(function(){p.done=true;},function(){p.done=true;});}return p;};window.runResets=runResets;}}catch(e){}
  function begin(kind){
    if(off()){phase='idle';return;}
    if(windowOpen||held||cardUp)return;
    try{keyId();}catch(e){}
    windowStart=now();mode='';since=0;phase='check';
    const K=readK(),R=readR();
    const hasK=!!K,hasR=R.a!=null||R.s!=null;
    if(!hasK&&!hasR)return firstOpen();
    if(K&&num(K.active)!=null&&now()<K.active){K.active=now();writeK(K);phase='idle';return;}
    const lastSeen=maxN([K&&K.active,K&&K.shown,R.a,R.s]);
    if(lastSeen==null||now()-lastSeen<AWAY1.minAwayMs){phase='idle';return;}
    since=Math.max(lastSeen,now()-H14);mode=now()-lastSeen>H14?'long':'away';
    decisionKeys=keysNow();
    holdOn();
    gate(kind||'cold').catch(function(e){console.warn('away1 gate',e);fail(e);});
  }
  AWAY1.begin=begin;
  function firstOpen(){
    if(uidAtLoad&&P.uid&&uidAtLoad!==P.uid){rp26SeenSnap=0;lastAiAtLoad=null;}
    const t=now();
    let floor=t-DAY;
    const snap=num(rp26SeenSnap);if(snap!=null&&snap<=t+FUTURE)floor=Math.max(floor,Math.min(snap,t));
    let ai=num(lastAiAtLoad);if(ai==null||ai>=t)ai=null;
    if(ai!=null&&ai<=t)floor=Math.max(floor,ai);
    const fresh=!(num(rp26SeenSnap)>0)&&lastAiAtLoad==null;
    const existing=collectRaw().filter(function(r){return r.t>floor-margin();});
    if(fresh&&!existing.length){const K=readK()||{lastKeys:[]};K.active=t;if(!writeK(K)){phase='idle';return;}phase='idle';return;}
    if(t-floor<60000){const K=readK()||{lastKeys:[]};K.active=t;if(!writeK(K)){phase='idle';return;}phase='idle';return;}
    since=floor;mode='first';lastAiPre=ai==null?floor:ai;decisionKeys=keysNow();
    holdOn();
    gate('cold').catch(function(e){console.warn('away1 first',e);fail(e);});
  }
  async function gate(kind){
    const cap=kind==='wake'?75000:45000;
    const t0=now();
    let sig=rowSig(),quiet=now();
    try{
      while(now()-t0<cap&&!budgetOut()){
        if(milestones(kind)){const s=rowSig();if(s!==sig){sig=s;quiet=now();}if(now()-quiet>=2000)break;}
        await new Promise(function(res){later(res,200);});
      }
      const R=readR(),K=readK();
      const lastSeen=maxN([K&&K.active,K&&K.shown,R.a,R.s]);
      if(mode!=='first'&&(lastSeen==null||now()-lastSeen<AWAY1.minAwayMs))return abort();
      const items=collect();
      if(!items.length)return giveUp();
      await render(items);
    }catch(e){console.warn('away1',e);fail(e);}finally{if(held)release();}
  }
  function abort(){release();if(!modalOpen()&&CARD1&&CARD1.queue&&CARD1.queue.length)try{cardNext1();}catch(e){}phase='idle';}
  function giveUp(){const K=readK()||{lastKeys:decisionKeys};K.active=now();K.pa=now();writeK(K);release();if(!modalOpen()&&window.CARD1&&CARD1.queue.length)try{cardNext1();}catch(e){}phase='idle';}
  function fail(){dropBuf();release();phase='idle';}
  function modalOpen(){const m=document.getElementById('modal');return !!m&&!m.classList.contains('hidden');}
  function noticeOpen(){const n=document.getElementById('notice');return !!n&&!n.classList.contains('hidden');}
  function keysNow(){return collectRaw().map(function(x){return x.key;});}
  function collect(){const raw=collectRaw();const prev=new Set(((readK()||{}).lastKeys)||[]);const seen=new Set();const out=[];
    for(const row of raw){if(prev.has(row.key)||seen.has(row.key))continue;if(mode==='first'){const born=!decisionKeys.includes(row.key)&&row.t>(lastAiPre||0);if(!(row.t>since-margin()||born))continue;}else if(!(row.t>since-margin()))continue;seen.add(row.key);out.push(row);}
    return dedupe(out);}
  AWAY1.collect=function(){return collect();};
  function collectRaw(){
    const out=[];
    (P.fr25||[]).forEach(function(r){if(!r)return;out.push({src:'fr25',t:+r.t||0,row:r,key:'fr25|'+r.t+'|'+(r.hex||'')+'|'+(r.gang||'')+'|'+(r.win?1:0)+'|'+(r.none?1:0)+'|'+(r.ally?1:0)+'|'+(r.march?1:0)});});
    (P.rp1||[]).forEach(function(r){if(!r)return;out.push({src:'rp1',t:+r.t||0,row:r,key:'rp1|'+(r.id||r.t)});});
    (P.mr26||[]).forEach(function(r){if(!r)return;out.push({src:'mr26',t:+r.t||0,row:r,key:'mr26|'+r.t+'|'+(r.sub||'')});});
    (P.op64||[]).forEach(function(r){if(!r)return;out.push({src:'op64',t:+r.t||0,row:r,key:'op64|'+r.t+'|'+(r.hex||'')+'|'+(r.kind||'')});});
    (W().reports||[]).forEach(function(r){const text=String(r&&(r.text||r.msg||r)||'');if(!allowRep(text))return;const t=+((r&&r.t)||0);out.push({src:'rep',t:t,row:r,text:text,key:'rep|'+t+'|'+fnv(text)});});
    (P.news||[]).forEach(function(n){if(!n||!allowNews(n))return;out.push({src:'news',t:+n.t||0,row:n,key:'news|'+n.key+'|'+n.t});});
    return out;
  }
  function allowRep(text){return /^(🌅 Daily reset|🗼 Tower .*went offline|🏰 Your Stronghold is finished|🗼 Tower finished|💀 Raid won|⌛ Raid over)/.test(text);}
  function allowNews(n){if(n.key!=='player:quests'&&n.key!=='player:skills'&&n.key!=='base:fort:up')return false;if(n.key==='player:quests'){try{if(!P.quests||P.quests.date!==today())return false;const list=P.quests.list||[];return list.some(function(q){return q&&q.done&&!q.claimed;});}catch(e){return false;}}return true;}
  function dedupe(rows){
    const marchRp=new Set(rows.filter(function(r){return r.src==='rp1'&&(r.row.kind==='march'||r.row.kind==null);}).map(function(r){return +r.t;}));
    rows=rows.filter(function(r){if(r.src!=='mr26')return true;return !marchRp.has(+r.t)&&!rows.some(function(o){return o.src==='rp1'&&o.row.kind==='march'&&Math.abs(o.t-r.t)<1500;});});
    const lost=new Map();
    rows.forEach(function(r){if(r.src==='fr25'&&ownerLoss(r.row)){const prev=lost.get(r.row.hex);if(!prev||prev.t<r.t)lost.set(r.row.hex,r);}});
    rows=rows.filter(function(r){if(r.src==='fr25'&&ownerLoss(r.row))return lost.get(r.row.hex)===r;return true;});
    const order={fr25:1,rp1:2,mr26:3,op64:4,rep:5,news:6};
    rows.sort(function(a,b){return (order[a.src]-order[b.src])||(a.t-b.t);});
    return rows;
  }
  function ownerLoss(r){return !!r&&(r.none||r.win===false)&&!r.ally&&!r.march;}
  function hexLabel(id){try{if(id&&typeof isVis==='function'&&isVis(id)&&typeof hexName==='function')return hexName(id);}catch(e){}return 'a hex';}
  function stillLost(id){if(!id)return false;if(P.tiles&&P.tiles[id])return false;const o=G.terr&&G.terr[id];if(o&&typeof isMe==='function'&&isMe(o.uid))return false;return true;}
  function lineOf(r){
    if(r.src==='fr25'){const x=r.row;const name=hexLabel(x.hex);if(ownerLoss(x)&&!stillLost(x.hex))return '🚩 '+esc(name)+' lost then retaken';if(x.none)return '🚩 '+esc(name)+' lost';if(x.ally||x.march)return '🤝 Helped at '+esc(name)+(x.gang?' · '+esc(x.gang):'')+(x.xp1?' · +'+x.xp1+' XP':'');return (x.win?'🛡️ Held ':'💀 Lost ')+esc(name)+(x.gang?' · '+esc(x.gang):'')+(x.xp1?' · +'+x.xp1+' XP':'');}
    if(r.src==='rp1'){const x=r.row;return '🚩 '+(x.kind||'Fight')+' '+(x.win?'won':'lost')+(x.xp?' · +'+x.xp+' XP':'');}
    if(r.src==='mr26')return '🚩 '+(r.row.sub?esc(String(r.row.sub).replace(/<[^>]+>/g,'')):'March done');
    if(r.src==='op64')return '⛺ Outpost '+esc(hexLabel(r.row.hex))+' '+(r.row.ok===false?'failed':'ready');
    if(r.src==='rep')return esc(r.text);
    if(r.src==='news'){const k=r.row.key;return k==='player:quests'?'Quests ready':k==='player:skills'?'Level up':'Stronghold upgrade done';}
    return '';
  }
  function openLine(r){
    try{
      if(r.src==='fr25'||r.src==='rp1')UI.report26('f',r.row);
      else if(r.src==='mr26')UI.report26('m',r.row);
      else if(r.src==='op64')UI.report26('o',r.row);
      else if(r.src==='rep'&&/^💀 Raid won/.test(r.text||'')&&typeof unclaimed9==='function')UI.reports26();
      else if(r.src==='rep')UI.actlog26();
      else UI.reports26();
    }catch(e){console.warn('away1 open',e);}
  }
  AWAY1.openLine=openLine;
  function header(rows){
    let won=0,lost=0,xp=0,hexes=0;const ids=[];
    rows.forEach(function(r){if(r.src==='fr25'&&ownerLoss(r.row)){if(stillLost(r.row.hex)){hexes++;if(isVis(r.row.hex))ids.push(r.row.hex);}return;}if(r.src==='fr25'&&!r.row.ally&&!r.row.march){if(r.row.win)won++;else if(r.row.win===false)lost++;xp+=+r.row.xp1||0;}if(r.src==='rp1'){if(r.row.win)won++;else lost++;xp+=+r.row.xp||0;}});
    if(mode==='first')return {text:'Catch-up since the update · last '+fmt(now()-since,'24'),ids:ids,won:won,lost:lost,xp:xp,hexes:hexes};
    const away=fmt(now()-(maxN([(readK()||{}).active,(readK()||{}).shown,readR().a,readR().s])||since),'14');
    return {text:away+' away · '+hexes+' hex'+(hexes===1?'':'es')+' lost · '+won+' won · '+lost+' lost · +'+xp+' XP from fights',ids:ids,won:won,lost:lost,xp:xp,hexes:hexes};
  }
  function crewLines(){try{const act=(G.al&&G.al.act)||[];const mine=P.uid;return act.filter(function(d){return d&&d.kind==null&&d.t>since&&d.uid!==mine&&d.text;}).slice(-3).reverse().map(function(d){return esc(d.text);});}catch(e){return [];}}
  async function render(rows){
    while((noticeOpen()||(Date.now()-(CARD1.lastTap||0)<1500))&&!budgetOut()){await new Promise(function(res){later(res,200);});}
    const head=header(rows);const shown=rows.slice(0,8),more=rows.length-shown.length;const crew=crewLines();
    model={rows:rows,shown:shown,head:head,crew:crew,more:more};
    const html=cardHTML(model);
    const unseenBefore=JSON.stringify(W().unseen||[]);
    if(budgetOut()||modalOpen()){if(typeof cardFront1==='function')cardFront1('away1',model,'📬 While you were away');}
    else {UI.info({title:'While you were away',sub:head.text,body:html,buttons:[['Got it',function(){UI.closeModal();}]]});const mb=document.getElementById('modalBody');if(mb)mb.dataset.away1='1';}
    stripUnseen(rows);
    release();
    slot2(unseenBefore!==JSON.stringify(W().unseen||[]),head);
    dropBuf();
    const K=readK()||{};K.shown=now();K.active=now();K.pa=now();K.ps=Math.max(K.ps||0,now());K.lastKeys=(K.lastKeys||[]).concat(rows.map(function(r){return r.key;})).slice(-200);    writeK(K);
    cardUp=true;phase='shown';
  }
  function cardHTML(m){
    const lines=m.shown.map(function(r,i){return '<button type="button" class="away1line" onclick="AWAY1.tap('+i+')">'+lineOf(r)+'</button>';}).join('');
    const more=m.more>0?'<button type="button" onclick="UI.reports26()">+'+m.more+' more → Reports</button>':'';
    const map=m.head.ids.length?'<button type="button" onclick="AWAY1.map()">Show on map</button>':'';
    const crew=m.crew.length?'<div class="away1crew"><b>Crew</b>'+m.crew.map(function(t){return '<small>'+t+'</small>';}).join('')+'</div>':'';
    return '<div class="away1" data-away1="1"><p>'+esc(m.head.text)+'</p>'+lines+more+crew+'<div class="away1acts">'+map+'<button type="button" onclick="UI.reports26()">📜 All reports</button></div></div>';
  }
  AWAY1.tap=function(i){const r=model&&model.shown[i];if(!r)return;openLine(r);const K=readK()||{};K.shown=now();K.ps=Math.max(K.ps||0,now());writeK(K);};
  AWAY1.map=function(){try{if(model&&typeof flashTiles==='function')flashTiles(model.head.ids.filter(function(id){return typeof isVis!=='function'||isVis(id);}));}catch(e){}};
  AWAY1.open=function(m){m=m||model;if(!m)return;try{UI.info({title:'While you were away',sub:m.head.text,body:cardHTML(m),buttons:[['Got it',function(){UI.closeModal();}]]});const mb=document.getElementById('modalBody');if(mb)mb.dataset.away1='1';}catch(e){console.warn('away1 open',e);try{UI.closeModal();}catch(err){}}};
  function stripUnseen(rows){try{const ts=new Set(rows.map(function(r){return r.t;}));const u=W().unseen||[];W().unseen=u.filter(function(t){return !ts.has(t);});}catch(e){}}
  function due(which){
    if(off()||held||windowOpen)return false;
    const S=window.SYNC13;if(!S||!S.on||G.playLocked)return false;
    if(!S.lease||S.lease.dev!==S.dev)return false;
    if(S.writing||S.hold||S.conflictOpen||S.offline)return false;
    if(['offline','quota','error','conflict'].indexOf(S.state)>=0)return false;
    if((S.lastFp||'').length>=899000)return false;
    if(which==='H')return document.visibilityState==='visible'&&S.lastWrite>0&&now()-S.lastWrite>60000;
    if(which==='P')return pendingChange();
    return false;
  }
  AWAY1.due=due;
  function pendingChange(){
    const R=readR(),K=readK()||{};
    const presence=lastVisible-(comparedVisible||0)>=15000&&lastVisible-(R.a||0)>=15000;
    const pending=(K.pa||0)>(R.a||0)||(K.ps||0)>(R.s||0);
    if(!presence&&!pending)return false;
    if(now()-lastPAt<1500)return false;
    lastPAt=now();comparedVisible=lastVisible;AWAY1.pCalls++;
    try{return window.profile13()!==SYNC13.lastFp;}catch(e){return false;}
  }
  function stamp(why){
    if(off()||held)return;
    const R=readR(),K=readK()||{};
    const next={a:clampW(Math.max(R.a||0,lastVisible||0)),s:clampW(Math.max(R.s||0,K.ps||0))};
    if(P.away1&&P.away1.a===next.a&&P.away1.s===next.s)return;
    if(why==='H'){
      if(!hPre)hPre={had:Object.prototype.hasOwnProperty.call(P,'away1'),val:P.away1?{a:P.away1.a,s:P.away1.s}:null,wrote:{a:next.a,s:next.s},lw:SYNC13.lastWrite,rev:SYNC13.rev};
      else hPre.wrote={a:next.a,s:next.s};
    }else hPre=null;
    P.away1=next;
  }
  function slot1(){if(due('H'))stamp('H');else if(due('P'))stamp('P');}
  function slot2(changed){
    if(!changed)return;hPre=null;
    const K=readK()||{};const cutoff=now();K.ps=Math.max(K.ps||0,cutoff);writeK(K);
    const S=window.SYNC13;if(!S||!S.on||!S.lease||S.lease.dev!==S.dev)return;
    const R=readR();const s=clampW(Math.max(R.s||0,cutoff));
    P.away1={a:clampW(Math.max(R.a||0,lastVisible||0)),s:s};
  }
  function same(a,b){if(!a||!b)return !a&&!b;return a.a===b.a&&a.s===b.s;}
  function clearH(){if(!hPre||!window.SYNC13)return;if(SYNC13.lastWrite!==hPre.lw||SYNC13.rev!==hPre.rev)hPre=null;}
  function onHide(){
    clearH();
    if(hPre&&window.SYNC13&&SYNC13.lastWrite===hPre.lw&&SYNC13.rev===hPre.rev&&same(P.away1,hPre.wrote)){
      if(hPre.had)P.away1=hPre.val;else delete P.away1;
    }
    hPre=null;
    try{
      const S=window.SYNC13;
      if(S&&S.on&&S.lease&&S.lease.dev===S.dev&&!S.writing&&window.profile13&&profile13()!==S.lastFp)stamp('hide');
    }catch(e){}
    if(held){const K=readK()||{};K.active=now();writeK(K);replayBuf();release();}
    else {const K=readK()||{};K.active=now();writeK(K);}
  }
  window.addEventListener('visibilitychange',function(){if(document.visibilityState==='hidden'){lastVisible=now();onHide();}else {lastVisible=now();if(!held)begin('wake');}},true);
  function loop(){later(loop,500);if(document.visibilityState==='visible')lastVisible=now();clearH();if(window.SYNC13&&SYNC13.lastWrite&&SYNC13.lastWrite!==armedFor){armedFor=SYNC13.lastWrite;const delay=Math.max(0,armedFor+60001-now());later(slot1,delay);}if(!held)slot1();}
  later(loop,500);
  later(function beat(){later(beat,60000);if(!held&&!cardUp&&document.visibilityState==='visible'){const K=readK()||{lastKeys:[]};K.active=now();writeK(K);}},60000);
  const _close=UI.closeModal;
  UI.closeModal=function(){const had=document.getElementById('modalBody')&&document.getElementById('modalBody').dataset.away1==='1';const r=_close.apply(this,arguments);try{if(had){cardUp=false;const K=readK()||{};K.active=now();K.shown=now();K.ps=Math.max(K.ps||0,now());K.pa=now();writeK(K);}}catch(e){console.warn('away1 close',e);}return r;};
  AWAY1.key=keyId;
  AWAY1.held=function(){return held;};
  AWAY1.arm=function(){held=false;windowOpen=false;cardUp=false;phase='idle';};
  AWAY1.bootDone=function(){return !bootResets||bootResets.done!==false;};
  AWAY1._injectThrow=false;
})();
