/* Screen identity and a single teacher workspace per browser profile. */
(()=>{
'use strict';
const params=new URLSearchParams(location.search);
const role=params.get('mode')==='projector'?'projector':params.has('pupil')||location.pathname.endsWith('-pupil.html')||state.role==='student'?'student':'teacher';
const label={teacher:'Teacher screen',student:'Pupil screen',projector:'Projection screen'}[role];
document.title='Mini Whiteboard · '+label;
const css=document.createElement('style');
css.textContent=`
.mw-screen-role{display:inline-flex!important;align-items:center;gap:5px;flex:none;vertical-align:middle;white-space:nowrap;font:800 12px/1.2 system-ui,sans-serif!important;padding:5px 9px;border:1px solid transparent;border-radius:6px;letter-spacing:.04em;text-transform:uppercase;color:#fff!important}
.mw-screen-role[data-role=teacher]{background:#155c9a!important;border-color:#124d80}
.mw-screen-role[data-role=student]{background:#176c45!important;border-color:#145c3c}
.mw-screen-role[data-role=projector]{background:#62499c!important;border-color:#513a83}
#appHeader .brand{flex-wrap:wrap;column-gap:8px!important;row-gap:4px!important;min-width:0}
#mwScreenIdentity{margin:0;align-self:center}
#mwProjectionScreenRole.mw-role-floating{position:fixed;top:6px;left:8px;z-index:10000;pointer-events:none;box-shadow:0 1px 4px #142b3d33}
@media(max-width:400px){#mwScreenIdentity{font-size:10px!important;padding:4px 6px;letter-spacing:.02em}#appHeader .brand{column-gap:5px!important}}

#mwTeacherTabGuard{position:fixed;inset:0;z-index:2147483647;background:#f2f6fa;display:grid;place-items:center;padding:20px;overflow:auto;color:#17324d;font-family:system-ui,sans-serif}
#mwTeacherTabGuard[hidden]{display:none!important}
#mwTeacherTabGuard .mw-guard-card{max-width:460px;width:100%;padding:24px;background:#fff;border:1px solid #b7c9db;border-radius:16px;box-shadow:0 8px 28px #17324d12}
#mwTeacherTabGuard h1{font-size:clamp(21px,4vw,27px);margin:14px 0 9px;line-height:1.25}
#mwTeacherTabGuard p{font-size:15px;line-height:1.55;margin:8px 0 18px}
#mwTeacherTabGuard button{display:block;min-height:44px;width:100%;background:#155c9a;color:white;border:0;border-radius:9px;font-size:15px;font-weight:750;cursor:pointer}
#mwTeacherTabGuard button:disabled{opacity:.6;cursor:wait}
#mwTeacherTabGuard a{display:block;text-align:center;margin-top:14px;font-size:14px;color:#155c9a;font-weight:700}
html[data-mw-teacher-tab=blocked] body>:not(#mwTeacherTabGuard){visibility:hidden!important}
`;
document.head.append(css);
const badge=document.createElement('span');badge.className='mw-screen-role';badge.dataset.role=role;badge.textContent=label;
if(role==='projector'){
 badge.id='mwProjectionScreenRole';
 const place=()=>{const tools=document.getElementById('mwDisplayTools'),floating=!!document.fullscreenElement||params.get('embedded')==='1'||!tools;const parent=floating?(document.fullscreenElement||document.getElementById('projectorView')||document.body):tools;badge.classList.toggle('mw-role-floating',floating);if(badge.parentElement!==parent)parent.prepend(badge);};
 place();document.addEventListener('fullscreenchange',place);return;
}
badge.id='mwScreenIdentity';
const head=document.querySelector('#appHeader .brand')||document.getElementById('appHeader');
if(head)head.append(badge);
if(role!=='teacher')return;
const lockName='mini-whiteboard-sls:teacher-workspace:v1',leaseKey=lockName+':lease';
const tabId=typeof crypto.randomUUID==='function'?crypto.randomUUID():Date.now()+'-'+Math.random().toString(36).slice(2);
let owns=false,pending=false,active=true,generation=0,releaseLock=null,heartbeat=null,leaseMode=false,creating=false;
const overlay=document.createElement('section');overlay.id='mwTeacherTabGuard';overlay.setAttribute('aria-label','Teacher screen access');
overlay.innerHTML='<div class="mw-guard-card"><span class="mw-screen-role" data-role="teacher">Teacher screen</span><h1 id="mwGuardTitle">Checking teacher screen…</h1><p id="mwGuardText" role="status">Only one teacher screen can be active in this browser.</p><button id="mwGuardRetry" type="button" disabled>Checking…</button><a href="./mini-whiteboard-teacher-control-pupil.html?v=20261210highlight2">Open pupil entrance instead</a></div>';
document.body.append(overlay);
const title=overlay.querySelector('#mwGuardTitle'),message=overlay.querySelector('#mwGuardText'),retry=overlay.querySelector('#mwGuardRetry');
const savedInert=new Map();
function view(status){
 const blocked=status!=='owned';owns=!blocked;overlay.hidden=!blocked;
 document.documentElement.dataset.mwTeacherTab=blocked?'blocked':'owned';
 if(blocked){for(const node of document.body.children){if(node===overlay||node.tagName==='SCRIPT'||node.tagName==='STYLE')continue;if(!savedInert.has(node))savedInert.set(node,node.inert);node.inert=true;}}
 else{for(const [node,previous] of savedInert)node.inert=previous;savedInert.clear();}
 retry.disabled=status==='checking';retry.textContent=status==='checking'?'Checking…':'Try again';
 if(status==='checking'){title.textContent='Checking teacher screen…';message.textContent='Only one teacher screen can be active in this browser.';}
 if(status==='duplicate'){title.textContent='Teacher screen already open';message.textContent='Return to your original teacher tab to continue the lesson. This tab cannot start another classroom. Close the original tab before choosing Try again.';}
 if(status==='unavailable'){title.textContent='Unable to check teacher screen';message.textContent='This browser is preventing Mini Whiteboard from checking other tabs. Open the normal GitHub link in a regular browser window and try again.';}
}
view('checking');
for(const type of ['click','keydown','submit'])document.addEventListener(type,event=>{
 if(!owns&&!overlay.contains(event.target)){event.preventDefault();event.stopImmediatePropagation();}
},true);
// Guard the actual room-creation entry point as well as the visible controls.
const create=document.getElementById('createRoom'),originalCreate=create?.onclick;
if(create&&typeof originalCreate==='function')create.onclick=async function(...args){
 if(!owns||!active||creating)return;
 if(leaseMode){try{if(readLease()?.id!==tabId){view('duplicate');return;}}catch{view('unavailable');return;}}
 if(state.mode==='live'&&state.room){toast('This teacher screen already has a live classroom. End it before starting another.');return;}
 creating=true;try{return await originalCreate.apply(this,args);}finally{creating=false;}
};
function readLease(){return JSON.parse(localStorage.getItem(leaseKey)||'null');}
function clearLease(){if(heartbeat!==null){clearInterval(heartbeat);heartbeat=null;}if(leaseMode){try{if(readLease()?.id===tabId)localStorage.removeItem(leaseKey);}catch{}}leaseMode=false;}
function renew(){try{const v=readLease();if(v?.id!==tabId){clearLease();view('duplicate');return;}localStorage.setItem(leaseKey,JSON.stringify({id:tabId,expires:Date.now()+600000}));}catch{clearLease();view('unavailable');}}
async function fallback(g){
 try{
  const item=readLease();if(item?.id!==tabId&&item?.expires>Date.now()){if(g===generation)view('duplicate');return;}
  localStorage.setItem(leaseKey,JSON.stringify({id:tabId,expires:Date.now()+600000}));leaseMode=true;
  // Allow simultaneous contenders to settle before either gains access.
  await new Promise(r=>setTimeout(r,120));
  if(g!==generation||!active){clearLease();return;}
  if(readLease()?.id!==tabId){clearLease();view('duplicate');return;}
  heartbeat=setInterval(renew,5000);view('owned');
 }catch{clearLease();if(g===generation)view('unavailable');}
}
async function acquire(){
 if(!active||owns||pending)return;
 pending=true;const g=++generation;view('checking');
 // The browser's exclusive lock stays held even if the teacher changes tabs.
 try{
  if(navigator.locks?.request){
   await new Promise(resolve=>{
    navigator.locks.request(lockName,{mode:'exclusive',ifAvailable:true},lock=>{
     if(g!==generation||!active){resolve();return;}
     if(!lock){view('duplicate');resolve();return;}
     return new Promise(release=>{releaseLock=release;view('owned');resolve();});
    }).catch(async()=>{if(g===generation&&active)await fallback(g);resolve();});
   });
  }else await fallback(g);
 }catch{if(g===generation&&active)await fallback(g);}
 finally{if(g===generation)pending=false;}
}
retry.onclick=acquire;
window.addEventListener('storage',event=>{if(leaseMode&&event.key===leaseKey&&owns){try{if(readLease()?.id!==tabId){clearLease();view('duplicate');}}catch{clearLease();view('unavailable');}}});
window.addEventListener('pagehide',()=>{
 active=false;++generation;pending=false;owns=false;clearLease();if(releaseLock){releaseLock();releaseLock=null;}
});
window.addEventListener('pageshow',event=>{if(event.persisted){active=true;view('checking');acquire();}});
acquire();
})();
