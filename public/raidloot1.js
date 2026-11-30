// R6.9 missed raid loot. Loads last so its wrappers stay outermost.
// §1.8 note (pre-existing, fails closed, not changed here): auth12 email sign-in
// uses applyCanon and a PIN login with no saved copy only renames P. Neither
// calls adoptProfile, so this file's adopt wrapper does not run on those paths.
(function(){
const WINDOW=14*24*3600e3;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function now(){return typeof nowS==='function'?nowS():Date.now();}
P.raidLoot=P.raidLoot||{};
function unclaimed9(){
  P.raidLoot=P.raidLoot||{};
  const t=now(),out=[];
  for(const r of Object.values(G.raids||{})){
    if(!r||r.won!==true||r.done!==true||(r.hp|0)>0)continue;
    const me=r.participants&&r.participants[P.uid];
    if(!me||(me.dmg|0)<=0)continue;
    if(!MONSTERS[r.bossId])continue;
    if((P.raidLoot||{})[r.id])continue;
    if(!(t-WINDOW<=r.endsAt&&r.endsAt<=t+60*60e3))continue;
    out.push(r);
  }
  out.sort((a,b)=>(b.endsAt||0)-(a.endsAt||0));
  return out;
}
window.unclaimed9=unclaimed9;
function gate9(){
  if(typeof NET==='undefined'||NET.mode!=='firebase')return{ok:true};
  if(window.__emailAuth){
    const s=window.SYNC13;
    if(s&&s.on&&!s.hold&&!s.conflictOpen&&(s.state==='saved'||s.state==='following'))return{ok:true};
    return{ok:false,kind:'sync'};
  }
  if(G.linkedHold)return{ok:false,kind:'hold',reason:G.linkedHold.reason||''};
  if(G.sync26Ready===true)return{ok:true};
  return{ok:false,kind:'sync'};
}
function showReports(){
  try{
    const m=document.getElementById('modal');
    if(m&&!m.classList.contains('hidden')&&m.classList.contains('rpm26'))return UI.reports26();
    if(UI.tab==='base'&&UI.sub&&UI.sub.base==='reports')return UI.render();
    return UI.reports26();
  }catch(e){console.warn('rl9 render',e);}
}
window.rlOpenSave9=function(){
  try{UI.sub=UI.sub||{};UI.sub.player='save';UI.open('player');UI.sub.player='save';UI.render();}catch(e){console.warn('rl9 save',e);}
};
window.rlMore9=function(){G._rl9more=1;showReports();};
function rowBtn(r,gate){
  const id=esc(r.id);
  if(!gate.ok&&gate.kind==='hold')return `<button type="button" disabled>⚠️ Your devices disagree. Open Player › ☁️ Save to choose a copy</button><small>${esc(gate.reason)}</small><button type="button" onclick="rlOpenSave9()">💾 Open Save</button>`;
  if(!gate.ok)return `<button type="button" disabled>⏳ Syncing… try again in a moment</button>`;
  return `<button type="button" class="rl9claim" data-rl9="${id}" onclick="claim9(this.getAttribute('data-rl9'))">🎁 Claim</button>`;
}
function blockHTML(){
  if((UI._rf1||'all')!=='all'||UI._sel1)return '';
  const list=unclaimed9();
  if(!list.length)return '';
  const gate=gate9(),show=G._rl9more?list:list.slice(0,5),more=list.length-show.length;
  const rows=show.map(r=>{
    const me=r.participants[P.uid];
    const art=typeof imgTag==='function'?imgTag(monImg(r.bossId)):'';
    const date=new Date(r.endsAt).toLocaleDateString();
    return `<div class="rl9row">${art}<div class="grow"><b>${esc(MONSTERS[r.bossId].name)}</b><small>${esc(r.place)}</small><small>you dealt ${me.dmg|0} damage</small><small>${esc(date)}</small></div>${rowBtn(r,gate)}</div>`;
  }).join('');
  const toggle=more>0?`<button type="button" onclick="rlMore9()">+${more} more</button>`:'';
  return `<div class="rl9"><b>🎁 Raid loot to claim (${list.length})</b>${rows}${toggle}</div>`;
}
function rlWrap9(){
  if(typeof reportsHTML26!=='function'||reportsHTML26._rl9)return;
  const inner=reportsHTML26;
  const wrapped=function(){
    const html=inner.apply(this,arguments);
    const block=blockHTML();
    if(!block)return html;
    const mark='<div class="rps26">';
    return html.indexOf(mark)>=0?html.replace(mark,block+mark):block+html;
  };
  wrapped._rl9=true;
  reportsHTML26=wrapped;
  window.reportsHTML26=wrapped;
}
function locks(){G._rl9Lock=G._rl9Lock||{};return G._rl9Lock;}
function clearLock(id){if(id)delete locks()[id];else G._rl9Lock={};G._rl9From=null;}
function toastOnce(text){
  const k=text;
  if(G._rl9Toast===k)return;
  G._rl9Toast=k;
  try{toast(text);}catch(e){}
}
window.claim9=function(id,from){
  P.raidLoot=P.raidLoot||{};
  if(from==null){
    const modal=document.getElementById('modal');
    from=modal&&modal.classList.contains('rpm26')?'popup':'sheet';
  }
  let disk={};
  try{disk=JSON.parse(localStorage.getItem('wl_p')||'{}');}catch(e){}
  const flagged=(disk.raidLoot&&disk.raidLoot[id])||P.raidLoot[id];
  if(flagged||!unclaimed9().some(r=>r.id===id)){
    toastOnce('Already claimed');
    showReports();
    return;
  }
  const gate=gate9();
  if(!gate.ok){
    toastOnce(gate.kind==='hold'?'Your devices disagree. Open Player › ☁️ Save to choose a copy':'Syncing… try again in a moment');
    return;
  }
  if(locks()[id])return;
  locks()[id]=1;
  G._rl9From=from;
  UI.raid(id);
  const modal=document.getElementById('modal');
  if(!modal||modal.classList.contains('hidden')){
    clearLock(id);
    showReports();
  }
};
const _close=UI.closeModal;
UI.closeModal=function(){
  const from=G._rl9From;
  const r=_close.apply(this,arguments);
  try{
    clearLock();
    if(from==='popup'){
      const modal=document.getElementById('modal');
      if(!modal||modal.classList.contains('hidden'))setTimeout(function(){try{UI.reports26();}catch(e){console.warn('rl9 reports',e);}},0);
    }
  }catch(e){console.warn('rl9 close',e);}
  return r;
};
const _refresh=UI.refreshRaid;
UI.refreshRaid=function(){
  const r0=_refresh.apply(this,arguments);
  try{
    const id=this.raidOpen,r=G.raids&&G.raids[id],b=document.getElementById('rhit');
    if(b&&r&&r.done&&r.won&&P.raidLoot&&P.raidLoot[id]){b.textContent='✅ Loot claimed';b.disabled=true;}
  }catch(e){}
  return r0;
};
const _raidClaim=raidClaim;
raidClaim=function(id){
  P.raidLoot=P.raidLoot||{};
  const r=G.raids&&G.raids[id];
  if(r&&r.zid&&now()-r.endsAt>24*3600e3&&!(P.raidLoot||{})[id]){
    const keep=window.purgeZone;
    window.purgeZone=function(){};
    try{return _raidClaim.apply(this,arguments);}finally{window.purgeZone=keep;}
  }
  return _raidClaim.apply(this,arguments);
};
window.raidClaim=raidClaim;
const _adopt=adoptProfile;
adoptProfile=function(o,why){
  const pre={...(P.raidLoot||{})},preAcct=P.acct||null,preName=String(P.name||'');
  const login=/^Logged in/.test(String(why||''));
  const acctClash=!!(preAcct&&o&&o.acct&&o.acct!==preAcct);
  const same=!!o&&!login&&!acctClash&&String(o.name||'')===preName;
  const r=_adopt.apply(this,arguments);
  const result=Object.assign({},P.raidLoot||{});
  if(!same){for(const k of Object.keys(pre))if(!(o&&o.raidLoot&&Object.prototype.hasOwnProperty.call(o.raidLoot,k)))delete result[k];}
  P.raidLoot=Object.assign({},same?pre:{},(o&&o.raidLoot)||{},result);
  save();
  return r;
};
window.adoptProfile=adoptProfile;
const _render=UI.render;
UI.render=function(){rlWrap9();return _render.apply(this,arguments);};
const _reports=UI.reports26;
UI.reports26=function(){rlWrap9();return _reports.apply(this,arguments);};
rlWrap9();
})();
