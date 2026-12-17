// Faultline hosted build: accounts, saved profiles and online play through Supabase.
// It gives the game the same small interface the Claude page provides (window.claude.use('room'|'db'|'user')),
// so the game code is identical in both versions.
// Rooms: Supabase Realtime carries the lobby, the player search and connection setup; match traffic goes
// player to player over WebRTC data channels, with Supabase broadcast as the fallback when a direct link fails.
(function(){
'use strict';
const C=window.FAULTLINE_CONFIG||{};
const RATE=Math.max(2,Math.min(30,+C.fallbackRate||10));          // messages per second per player when a direct link fails
const ICE=Array.isArray(C.iceServers)&&C.iceServers.length?C.iceServers:[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun1.l.google.com:19302'}];
const DOMAIN=String(C.usernameDomain||'players.faultline.local');
window.FL_HOSTED=true;
window.FL_TXT={saved:'Saved to your Faultline account.',local:'Saved in this browser only. Sign in to keep your rank on any device.',roomsOff:'Online play isn’t available right now. Bots work any time.'};
const configured=!!(C.supabaseUrl&&C.supabaseAnonKey&&window.supabase&&window.supabase.createClient)&&!/YOUR-/.test(C.supabaseUrl+C.supabaseAnonKey);
const sb=configured?window.supabase.createClient(C.supabaseUrl,C.supabaseAnonKey,{auth:{persistSession:true,autoRefreshToken:true},realtime:{params:{eventsPerSecond:Math.max(40,RATE*4)}}}):null;

// ---------------- sign-in ----------------
let ACC=null; // {id, name, kind:'account'|'guest'|'local'}
let accReady,accDone;accReady=new Promise(r=>accDone=r);
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cleanName=s=>String(s||'').trim().replace(/\s+/g,' ').slice(0,14);
const validUser=s=>/^[a-zA-Z0-9_]{3,14}$/.test(s);
const css=`#gate{position:fixed;inset:0;z-index:80;overflow:auto;touch-action:pan-y;background:radial-gradient(1200px 600px at 50% 0%,#1a2530,#0b0f13);display:flex;align-items:center;justify-content:center;font-family:Inter,system-ui,sans-serif;color:#e8eef2;padding:16px}
#gate .gc{width:min(380px,100%);background:#131a21;border:1px solid #26313b;border-radius:16px;padding:24px}
#gate h1{margin:0 0 4px;font-size:30px;letter-spacing:.5px}#gate h1 i{font-style:normal;color:#ffe14d}#gate p{color:#9aa7b2;margin:0 0 16px;font-size:14px;line-height:1.45}
#gate .gt{display:flex;gap:6px;margin-bottom:14px}#gate .gt button{flex:1;padding:9px;border-radius:9px;border:1px solid #2c3842;background:#0f151b;color:#c8d3db;font:600 14px Inter,sans-serif;cursor:pointer}#gate .gt button.on{background:#ffe14d;color:#111;border-color:#ffe14d}
#gate label{display:block;font-size:12px;color:#9aa7b2;margin:10px 0 4px}#gate input{width:100%;box-sizing:border-box;padding:11px 12px;border-radius:9px;border:1px solid #2c3842;background:#0b1015;color:#fff;font:15px Inter,sans-serif}
#gate .go{width:100%;margin-top:16px;padding:12px;border:0;border-radius:10px;background:#ffe14d;color:#111;font:700 15px Inter,sans-serif;cursor:pointer}#gate .go:disabled{opacity:.6}
#gate .er{color:#ff8a87;font-size:13px;min-height:18px;margin-top:10px}#gate .sm{font-size:12px;color:#7d8a95;margin-top:14px;line-height:1.45}#gate .sm a{color:#3dd6c6}
#acct{position:fixed;top:10px;right:12px;z-index:30;font:12px Inter,sans-serif;color:#9aa7b2;background:rgba(15,21,27,.85);border:1px solid #26313b;border-radius:20px;padding:5px 10px;display:flex;gap:8px;align-items:center}
#rbx{position:fixed;top:44px;right:12px;z-index:31;max-width:300px;font:13px Inter,sans-serif;line-height:1.5;color:#e8eef2;background:#131a21;border:1px solid #26313b;border-radius:12px;padding:12px 14px}
#rbx button{background:#ffe14d;color:#111;border:0;border-radius:8px;font:600 12px Inter,sans-serif;padding:5px 10px;margin-top:8px;cursor:pointer}#rbx button#rbxX,#rbx button#rbxUn{background:#0f151b;color:#e8eef2;border:1px solid #26313b}
#rbx .code{font:800 26px Inter,sans-serif;letter-spacing:4px;color:#ffe14d}
#acct b{color:#e8eef2;font-weight:600}#acct button{background:none;border:0;color:#3dd6c6;font:12px Inter,sans-serif;cursor:pointer;padding:0}`;
function addCss(){const s=document.createElement('style');s.textContent=css;document.head.appendChild(s);}
function setGameName(n){const el=$('#nm');if(el){el.value=n;el.dispatchEvent(new Event('input'));}}
function showAcct(){let el=$('#acct');if(!el){el=document.createElement('div');el.id='acct';document.body.appendChild(el);}
 el.hidden=false;el.innerHTML=(ACC.kind==='account'?'Signed in as <b>'+esc(ACC.name)+'</b>':'Playing as guest <b>'+esc(ACC.name)+'</b>')+(ACC.kind==='account'&&sb?' <button id="acctRbx">Roblox</button>':'')+' <button id="acctOut">'+(ACC.kind==='account'?'Sign out':'Sign in')+'</button>';
 const rb=$('#acctRbx');if(rb)rb.onclick=robloxPanel;
 $('#acctOut').onclick=async()=>{try{if(sb)await sb.auth.signOut();}catch(e){}try{localStorage.removeItem('fl_guest');}catch(e){}location.reload();};
 // only the main menu shows it
 const tick=()=>{const m=$('#menu');el.style.display=m&&!m.hidden?'flex':'none';};tick();setInterval(tick,500);}
function finish(acc){ACC=acc;const g=$('#gate');if(g)g.remove();setGameName(acc.name);if(acc.kind==='account'){const nm=$('#nm');if(nm){nm.readOnly=true;nm.title='Your username';}}showAcct();accDone(acc);}
function gate(msg){addCss();const g=document.createElement('div');g.id='gate';
 const claude=C.claudePageUrl?'<div class="sm">Prefer to play on the Claude page? <a href="'+esc(C.claudePageUrl)+'" target="_blank" rel="noopener">Open Faultline on Claude</a>. Ranks there are separate from this site.</div>':'';
 g.innerHTML='<div class="gc"><h1>FAULT<i>LINE</i></h1><p>Top-down tactical shooter. Sign in to keep your rank, or play as a guest.</p>'
  +'<div class="gt"><button data-m="in" class="on">Sign in</button><button data-m="up">Create account</button><button data-m="guest">Guest</button></div>'
  +'<form id="gf"><div id="gu"><label>Username</label><input id="gun" autocomplete="username" maxlength="14" placeholder="3 to 14 letters, numbers or _"></div>'
  +'<div id="gp"><label>Password</label><input id="gpw" type="password" autocomplete="current-password" placeholder="At least 6 characters"></div>'
  +'<div id="gn" hidden><label>Nickname</label><input id="gnn" maxlength="14" placeholder="What others see"></div>'
  +'<button class="go" id="ggo" type="submit">Sign in</button><div class="er" id="ger">'+esc(msg||'')+'</div></form>'
  +'<div class="sm" id="gsm"></div>'+claude+'</div>';
 document.body.appendChild(g);let mode='in';
 const setMode=m=>{mode=m;g.querySelectorAll('.gt button').forEach(b=>b.classList.toggle('on',b.dataset.m===m));$('#gu').hidden=$('#gp').hidden=m==='guest';$('#gn').hidden=m!=='guest';
  $('#ggo').textContent=m==='in'?'Sign in':m==='up'?'Create account':'Play as guest';$('#gpw').autocomplete=m==='up'?'new-password':'current-password';
  $('#gsm').textContent=m==='guest'?'Guests keep their profile in this browser. No email or password needed.':m==='up'?'Pick a username and password. No email needed. Write your password down: it can’t be reset from the game.':'';$('#ger').textContent='';};
 g.querySelector('.gt').onclick=e=>{const b=e.target.closest('button[data-m]');if(b)setMode(b.dataset.m);};
 if(!sb){$('#gsm').textContent='Accounts aren’t set up on this site yet, so everyone plays as a guest.';g.querySelector('.gt').hidden=true;setMode('guest');}
 $('#gf').onsubmit=async e=>{e.preventDefault();const er=$('#ger'),bt=$('#ggo');er.textContent='';
  if(mode==='guest'){const n=cleanName($('#gnn').value)||'Player';bt.disabled=true;await guest(n);return;}
  const u=$('#gun').value.trim(),pw=$('#gpw').value;
  if(!validUser(u)){er.textContent='Usernames are 3 to 14 letters, numbers or underscores.';return;}
  if(pw.length<6){er.textContent='Passwords need at least 6 characters.';return;}
  bt.disabled=true;const email=u.toLowerCase()+'@'+DOMAIN;
  try{if(mode==='up'){const r=await sb.auth.signUp({email,password:pw,options:{data:{username:u}}});if(r.error)throw r.error;
     if(!r.data.session){const r2=await sb.auth.signInWithPassword({email,password:pw});if(r2.error)throw new Error('The account was made, but sign-in needs email confirmation turned off in Supabase.');}}
   else{const r=await sb.auth.signInWithPassword({email,password:pw});if(r.error)throw r.error;}
   const {data}=await sb.auth.getUser();const usr=data&&data.user;finish({id:usr.id,name:(usr.user_metadata&&usr.user_metadata.username)||u,kind:'account'});}
  catch(err){bt.disabled=false;const m=String(err&&err.message||err);
   er.textContent=/already registered|already exists/i.test(m)?'That username is taken.':/invalid login/i.test(m)?'Wrong username or password.':/rate limit/i.test(m)?'Too many tries. Wait a minute and try again.':m;}};
 setTimeout(()=>{const f=$('#gun');if(f&&!f.closest('[hidden]'))f.focus();},50);}
async function guest(name){
 if(sb){try{const r=await sb.auth.signInAnonymously({options:{data:{username:name,guest:true}}});if(!r.error&&r.data&&r.data.user){finish({id:r.data.user.id,name,kind:'guest'});return;}}catch(e){}}
 let gid;try{gid=JSON.parse(localStorage.getItem('fl_guest')||'null');}catch(e){}
 if(!gid||!gid.id){gid={id:'g-'+Math.random().toString(36).slice(2,12)};}gid.name=name;try{localStorage.setItem('fl_guest',JSON.stringify(gid));}catch(e){}
 finish({id:gid.id,name,kind:'local'});}
async function boot(){
 if(sb){try{const {data}=await sb.auth.getSession();const s=data&&data.session;
   if(s&&s.user){const md=s.user.user_metadata||{};finish({id:s.user.id,name:cleanName(md.username)||'Player',kind:s.user.is_anonymous?'guest':'account'});return;}}catch(e){}}
 let g;try{g=JSON.parse(localStorage.getItem('fl_guest')||'null');}catch(e){}
 if(g&&g.id&&!sb){finish({id:g.id,name:cleanName(g.name)||'Player',kind:'local'});return;}
 gate();}

// ---------------- class switch (app_settings.online_open) ----------------
let onlineOpen=true,onlineMsg='';
async function readSettings(){if(!sb)return;try{const r=await sb.from('app_settings').select('online_open,message').eq('id',1).maybeSingle();
 if(r.data){onlineOpen=r.data.online_open!==false;onlineMsg=String(r.data.message||'').slice(0,200);}}catch(e){}
 if(!onlineOpen)window.FL_TXT.roomsOff=onlineMsg||'Online play is switched off right now. Bots work any time.';}

// ---------------- saved profile (table profiles) ----------------
function makeDb(){if(!sb||!ACC||ACC.kind==='local')return null;
 return{doc(path){const uid=ACC.id;let last=null;// last = what this tab last loaded or saved
  return{
  async get(){const r=await sb.from('profiles').select('data').eq('id',uid).maybeSingle();if(r.error)throw r.error;const d=r.data&&r.data.data;
   last=d?JSON.parse(JSON.stringify(d)):null;
   return{exists:!!d,data:()=>Object.freeze(d?JSON.parse(JSON.stringify(d)):null),metadata:{fromCache:false}};},
  async set(obj){let out=obj;
   // The Roblox game can change this profile while the tab is open. Add this tab's changes on top of what's saved now.
   try{const r=await sb.from('profiles').select('data').eq('id',uid).maybeSingle();const cur=!r.error&&r.data&&r.data.data;
    if(cur&&last&&JSON.stringify(cur)!==JSON.stringify(last))out=mergeProf(cur,last,obj);}catch(e){}
   const r=await sb.from('profiles').upsert({id:uid,name:ACC.name,data:out,updated_at:new Date().toISOString()});if(r.error)throw r.error;
   last=JSON.parse(JSON.stringify(obj));}};}};}
// server + (mine - base), field by field
function mergeProf(server,base,mine){const n=v=>typeof v==='number'&&isFinite(v)?v:0;const out=JSON.parse(JSON.stringify(server));
 for(const k of['games','wins','rounds','rw','k','d','dmg','hits','hsh','pl','df','rg','rwins','mmr','rmr','rr'])out[k]=n(server[k])+(n(mine[k])-n(base[k]));
 out.mmr=Math.min(3200,Math.max(100,out.mmr||1500));out.rmr=Math.min(3200,Math.max(100,out.rmr||out.mmr));out.rr=Math.max(0,out.rr);out.rwins=Math.min(Math.max(0,out.rwins),out.rg);
 const ag=Object.assign({},server.ag||{});const ma=mine.ag||{},ba=base.ag||{};
 for(const a of Object.keys(ma)){const m=ma[a]||{},b=ba[a]||{},s=ag[a]||{};ag[a]={g:n(s.g)+n(m.g)-n(b.g),w:n(s.w)+n(m.w)-n(b.w),k:n(s.k)+n(m.k)-n(b.k),d:n(s.d)+n(m.d)-n(b.d)};}
 out.ag=ag;
 const seen=new Set((base.hist||[]).map(h=>h&&h.t));const added=(mine.hist||[]).filter(h=>h&&!seen.has(h.t));
 out.hist=(server.hist||[]).concat(added).sort((a,b)=>n(a&&a.t)-n(b&&b.t)).slice(-15);
 out.pend=JSON.stringify(mine.pend||null)!==JSON.stringify(base.pend||null)?(mine.pend||null):(server.pend||null);
 return out;}

// ---------------- Roblox account link ----------------
function robloxPanel(){let el=$('#rbx');if(el){el.remove();return;}
 el=document.createElement('div');el.id='rbx';document.body.appendChild(el);
 const draw=async()=>{el.innerHTML='Checking…';
  try{const r=await sb.from('roblox_links').select('linked_at').maybeSingle();if(r.error)throw r.error;
   if(r.data){el.innerHTML='Your account is linked to a Roblox account, so rank and stats are shared. Reload this page to see games played on Roblox.<br><button id="rbxUn">Unlink Roblox</button> <button id="rbxX">Close</button>';
    $('#rbxUn').onclick=async()=>{const d=await sb.from('roblox_links').delete().not('roblox_user_id','is',null);if(d.error){el.textContent='Could not unlink just now.';return;}draw();};}
   else{el.innerHTML='Play Faultline on Roblox with the same rank and stats.<br><button id="rbxGo">Get a link code</button> <button id="rbxX">Close</button>';
    $('#rbxGo').onclick=async()=>{const c=await sb.rpc('roblox_link_code');if(c.error){el.textContent='Could not make a code just now.';return;}
     el.innerHTML='Your code: <b class="code">'+esc(String(c.data))+'</b><br>In Faultline on Roblox, choose Link my Faultline account and type it within 10 minutes. <button id="rbxX">Close</button>';$('#rbxX').onclick=()=>el.remove();};}
   const x=$('#rbxX');if(x)x.onclick=()=>el.remove();}
  catch(e){el.innerHTML='Roblox linking isn\'t set up yet. <button id="rbxX">Close</button>';$('#rbxX').onclick=()=>el.remove();}};
 draw();}

// ---------------- rooms ----------------
const myPeer=(crypto.randomUUID?crypto.randomUUID():'p'+Math.random().toString(36).slice(2)+Date.now().toString(36)).slice(0,24);
const rtcRoom=n=>/^fl-[a-z0-9]{5}$/.test(n);
function makeRoom(name){
 const ch=sb.channel('fl:'+name,{config:{broadcast:{self:false,ack:false},presence:{key:myPeer}}});
 const st={mine:{},sentAt:0,dirty:false,members:new Set(),state:new Map(),cbs:[],lost:[],closed:false,pcs:new Map(),joined:false};
 const fire=()=>{for(const f of st.cbs){try{f();}catch(e){console.error(e);}}};
 const lose=()=>{if(st.closed)return;st.closed=true;for(const f of st.lost){try{f();}catch(e){}}};
 const sendB=obj=>ch.send({type:'broadcast',event:'s',payload:{f:myPeer,s:obj}}).catch(()=>{});
 // ---- direct links ----
 const useRtc=rtcRoom(name)&&typeof RTCPeerConnection!=='undefined';
 const sig=(to,d)=>ch.send({type:'broadcast',event:'g',payload:{f:myPeer,t:to,d}}).catch(()=>{});
 function link(peer){if(!useRtc||st.pcs.has(peer)||st.closed)return;const pc=new RTCPeerConnection({iceServers:ICE});const L={pc,dc:null,ok:false,t0:Date.now(),q:[],g:myPeer<peer?Math.random().toString(36).slice(2,9):null};st.pcs.set(peer,L);
  pc.onicecandidate=e=>{if(e.candidate)sig(peer,{c:e.candidate.toJSON(),g:L.g});};
  pc.onconnectionstatechange=()=>{if(['failed','closed'].includes(pc.connectionState)){L.ok=false;}};
  const wire=dc=>{L.dc=dc;dc.onopen=()=>{L.ok=true;try{dc.send(JSON.stringify(st.mine));}catch(e){}};dc.onclose=()=>{L.ok=false;};
   dc.onmessage=e=>{try{const o=JSON.parse(e.data);if(o&&typeof o==='object'){st.state.set(peer,o);fire();}}catch(x){}};};
  if(myPeer<peer){wire(pc.createDataChannel('g',{ordered:false,maxRetransmits:0}));pc.createOffer().then(o=>pc.setLocalDescription(o)).then(()=>sig(peer,{sdp:pc.localDescription.toJSON(),g:L.g})).catch(()=>{});}
  else pc.ondatachannel=e=>wire(e.channel);}
 async function onSig(p){if(!p||p.t!==myPeer||!useRtc||typeof p.f!=='string')return;const peer=p.f;
  const d=p.d||{};if(d.sdp&&d.sdp.type==='offer'){const O=st.pcs.get(peer);if(O&&O.g&&O.g!==d.g)unlink(peer);}
  if(!st.pcs.has(peer))link(peer);const L=st.pcs.get(peer);if(!L)return;const pc=L.pc;
  if(d.sdp&&d.sdp.type==='offer')L.g=d.g;else if(L.g&&d.g&&L.g!==d.g)return;
  try{if(d.sdp){await pc.setRemoteDescription(d.sdp);for(const c of L.q.splice(0))await pc.addIceCandidate(c).catch(()=>{});
     if(d.sdp.type==='offer'){await pc.setLocalDescription(await pc.createAnswer());sig(peer,{sdp:pc.localDescription.toJSON(),g:L.g});}}
   else if(d.c){if(pc.remoteDescription)await pc.addIceCandidate(d.c).catch(()=>{});else L.q.push(d.c);}}catch(e){}}
 function unlink(peer){const L=st.pcs.get(peer);if(L){try{L.pc.close();}catch(e){}st.pcs.delete(peer);}}
 // ---- sending: direct where linked, broadcast (rate limited) otherwise ----
 function flush(force){if(st.closed||!st.joined)return;const now=Date.now();const js=JSON.stringify(st.mine);
  let needB=force;for(const peer of st.members){if(peer===myPeer)continue;const L=st.pcs.get(peer);
   if(L&&L.ok&&L.dc&&L.dc.readyState==='open'){if(st.dirty){try{L.dc.send(js);}catch(e){L.ok=false;needB=true;}}}else needB=true;}
  if(!st.dirty&&!force){if(now-st.sentAt>(rtcRoom(name)?3000:10000)&&Object.keys(st.mine).length)needB=true;else return;}
  if(!Object.keys(st.mine).length&&!force){st.dirty=false;return;}
  st.dirty=false;
  if(needB&&(force||now-st.sentAt>=1000/RATE)){st.sentAt=now;sendB(st.mine);}else if(needB)st.dirty=true;}
 const iv=setInterval(()=>{flush(false);
  // retry links that never opened
  for(const [peer,L] of st.pcs){if(!L.ok&&Date.now()-L.t0>12000){unlink(peer);if(st.members.has(peer))setTimeout(()=>link(peer),Math.random()*2000);}}},1000/30);
 ch.on('broadcast',{event:'s'},({payload})=>{if(!payload||payload.f===myPeer||!st.members.has(payload.f))return;const o=payload.s;if(o&&typeof o==='object'){st.state.set(payload.f,o);fire();}});
 ch.on('broadcast',{event:'g'},({payload})=>{onSig(payload);});
 ch.on('presence',{event:'sync'},()=>{const ps=ch.presenceState();const now=new Set(Object.keys(ps));
  let added=false;for(const p of now)if(!st.members.has(p)){added=true;if(p!==myPeer)link(p);}
  for(const p of st.members)if(!now.has(p)){st.state.delete(p);unlink(p);}
  st.members=now;if(added)flush(true);fire();});
 const ready=new Promise((res,rej)=>{let done=false;const to=setTimeout(()=>{if(!done){done=true;rej(Object.assign(new Error('timeout'),{code:'timeout'}));}},12000);
  ch.subscribe(async status=>{if(status==='SUBSCRIBED'){try{await ch.track({j:Date.now()});}catch(e){}st.joined=true;if(!done){done=true;clearTimeout(to);res();}flush(true);}
   else if(status==='CHANNEL_ERROR'||status==='TIMED_OUT'||status==='CLOSED'){if(!done){done=true;clearTimeout(to);rej(Object.assign(new Error(status),{code:status.toLowerCase()}));}else if(!st.closed&&status!=='CLOSED'&&!st.grace)st.grace=setTimeout(lose,10000);}
   if(status==='SUBSCRIBED'&&st.grace){clearTimeout(st.grace);st.grace=0;}});});
 const api={
  peers(){const out=[{peer:myPeer,sameTab:true,isMe:true,kind:'viewer',presence:st.mine}];for(const p of st.members){if(p===myPeer)continue;out.push({peer:p,sameTab:false,isMe:false,kind:'viewer',presence:st.state.get(p)||null});}return out;},
  presence(obj){if(st.closed)return Promise.resolve();const m=Object.assign({},st.mine,obj||{});for(const k of Object.keys(m))if(m[k]===null||m[k]===undefined)delete m[k];st.mine=m;st.dirty=true;
   // match traffic goes out on the next tick; lobby changes go out at once
   if(!rtcRoom(name))flush(false);return Promise.resolve();},
  onPeers(cb,onLost){if(cb)st.cbs.push(cb);if(onLost)st.lost.push(onLost);},
  leave(){if(st.closed)return;st.closed=true;clearInterval(iv);for(const p of [...st.pcs.keys()])unlink(p);try{ch.untrack();}catch(e){}try{sb.removeChannel(ch);}catch(e){}},
  _ready:ready};
 return api;}
async function makeRoomCap(){
 if(!sb||!onlineOpen)return null;
 const lobby=makeRoom('lobby');try{await lobby._ready;}catch(e){lobby.leave();return null;}
 lobby.join=async n=>{n=String(n).toLowerCase().replace(/[^a-z0-9-]/g,'').slice(0,40);const r=makeRoom(n);await r._ready;return r;};
 return lobby;}

// ---------------- window.claude stand-in ----------------
const settingsReady=readSettings();
let roomP=null;
window.claude={use(cap){
 if(cap==='room'){return roomP||(roomP=Promise.all([accReady,settingsReady]).then(makeRoomCap).catch(()=>null));}
 if(cap==='db')return accReady.then(makeDb);
 if(cap==='user')return accReady.then(a=>a&&a.kind!=='local'?{id:async()=>a.id}:null);
 return Promise.resolve(null);}};
// the account box needs the page, which loads after this file
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
// installable app
if('serviceWorker' in navigator&&location.protocol==='https:')addEventListener('load',()=>{navigator.serviceWorker.register('sw.js').catch(()=>{});});
})();
