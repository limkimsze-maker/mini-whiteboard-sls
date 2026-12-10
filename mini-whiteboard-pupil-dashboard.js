/* Teacher status overview and compact pupil workspace. Existing live board and message handlers are retained. */
(()=>{
'use strict';
const $=id=>document.getElementById(id), el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;}, btn=(text,fn,cls)=>{const n=el('button',text,cls);n.type='button';n.onclick=fn;return n;};
const api=window.MWPupilWorkspace, pane=$('mwLiveAnswerPane');
const css=document.createElement('style');
css.textContent=`
body.mw-compact-pupil #ccFormStudentHelpWrap{display:none!important}
#ccPrivateStudentToggle[open]{position:fixed!important;z-index:1000;right:12px;bottom:12px;width:min(420px,calc(100vw - 24px));max-height:calc(100dvh - 24px);overflow:auto;background:#fff;border:1px solid #aac7dd;border-radius:12px;padding:10px;box-shadow:0 12px 45px #17324d44}
#ccPrivateStudentToggle[open] summary{margin:0 0 7px}#ccPrivateStudentToggle[open] summary:after{content:'  · Close ×';float:right}
#ccPrivateTeacher:not(.cc-chat-docked){display:none!important}
#ccPrivateTeacher.cc-chat-docked{position:fixed!important;z-index:1000!important;top:auto!important;bottom:16px;right:16px;width:min(410px,calc(100vw - 32px))!important;max-height:calc(100dvh - 32px)!important;overflow:auto!important;padding:14px!important;box-shadow:0 12px 45px #17324d44!important;border:1px solid #aac7dd!important}
#ccPrivateTeacher.cc-chat-docked .ccChatThread{height:220px;max-height:35dvh}
#mwStatusDashboard{display:none}
body.mw-five-step-teacher #mwStepPanel1 #mwLiveAnswerPane:not([data-pupil-focus=true]) #mwStatusDashboard{display:flex;flex-direction:column;gap:8px;min-height:0;height:100%;padding:10px;background:white;border:1px solid #c7d8e7;border-radius:11px}
body.mw-five-step-teacher #mwStepPanel1 #mwMonitor{display:none!important}
body.mw-five-step-teacher #mwStepPanel1 #mwCurrentQuestion{padding:6px 10px!important;display:flex;align-items:center;gap:10px}
body.mw-five-step-teacher #mwStepPanel1 #mwCurrentQuestion .mw-current-question-head{flex:0 0 auto;margin:0!important;gap:7px}
body.mw-five-step-teacher #mwStepPanel1 #mwCurrentQuestion .mw-current-question-head h2{font-size:12px}
body.mw-five-step-teacher #mwStepPanel1 #mwCurrentQuestion .mw-current-question-head p{font-size:10px;margin:0}
body.mw-five-step-teacher #mwStepPanel1 #mwCurrentQuestion .mw-current-question-body{max-height:52px;flex:1;flex-direction:row!important;align-items:center;gap:6px}
body.mw-five-step-teacher #mwStepPanel1 #mwCurrentQuestion .mw-current-question-prompt{margin:0;font-size:14px;font-weight:700}
body.mw-five-step-teacher #mwStepPanel1 #mwCurrentQuestion .mw-current-question-part{display:none}
body.mw-five-step-teacher #mwStepPanel1 #mwCurrentQuestion .mw-current-question-body img{max-height:45px;max-width:80px;object-fit:contain}
body.mw-five-step-teacher[data-lesson-step="1"] #mwPupilProjectionBar{display:none!important}
#mwStatusCounters{display:grid;grid-template-columns:2fr 3fr;gap:9px}#mwStatusCounters .mw-status-counter-group{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;border:1px solid #d5e2ed;border-radius:8px;padding:5px}#mwStatusCounters .mw-status-counter-group:last-child{grid-template-columns:repeat(3,minmax(0,1fr))}#mwStatusCounters .mw-status-group-label{grid-column:1/-1;font-size:11px;font-weight:850;color:#526b80;margin:0 2px}
#mwStatusCounters button{display:flex;align-items:center;justify-content:center;gap:8px;min-height:52px;padding:6px;border-radius:8px;font-size:13px;font-weight:800;line-height:1.15}
#mwStatusCounters strong{font-size:clamp(24px,2.4vw,36px);line-height:1}
#mwStatusCounters button[aria-pressed=true]{outline:3px solid #17324d;outline-offset:-3px}
.mw-status-correct,.mw-status-understands{background:#e2f3e8!important;border-color:#77b58a!important;color:#14643d!important}
.mw-status-wrong,.mw-status-help{background:#fce8e8!important;border-color:#dc8585!important;color:#9b2429!important}
.mw-status-unsure{background:#fff0d6!important;border-color:#e4a54e!important;color:#87520b!important}
#mwStatusHead{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-height:33px}
#mwStatusHead h2{font-size:16px;margin:0}
#mwStatusHead small{font-size:12px;color:#567087}
#mwStatusHead button{padding:5px 9px;min-height:31px;font-size:12px}
#mwStatusSelection{margin-left:auto;display:flex;gap:5px;align-items:center}
#mwStatusGrid{display:grid;grid-template-columns:repeat(var(--mw-cols,9),var(--mw-tile,78px));grid-auto-rows:var(--mw-tile,78px);gap:6px;align-content:start;justify-content:center;overflow:auto;min-height:0;flex:1;overscroll-behavior:contain;padding:3px}
#mwStatusGrid .mw-status-tile{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;border:2px solid #9eb4c6;border-radius:8px;background:#f3f7fb;color:#17324d;min-width:0;min-height:0;padding:5px;text-align:center;overflow:hidden;cursor:pointer}
#mwStatusGrid .mw-status-tile[data-answer=correct]{background:#d9f1df;color:#155c35}#mwStatusGrid .mw-status-tile[data-answer=wrong]{background:#fbdcdd;color:#8a2027}#mwStatusGrid .mw-status-tile[data-confidence=understands]{border:3px solid #35925a}#mwStatusGrid .mw-status-tile[data-confidence=help]{border:3px solid #c92f3b}#mwStatusGrid .mw-status-tile[data-confidence=unsure]{border:3px solid #dd8c24}#mwStatusGrid .mw-tile-confidence{font-size:9px;font-weight:800;border-radius:5px;padding:2px 4px;line-height:1.05;background:#fff;color:#52687a}#mwStatusGrid .mw-tile-confidence[data-confidence=understands]{color:#14643d;background:#e2f3e8}#mwStatusGrid .mw-tile-confidence[data-confidence=help]{color:#9b2429;background:#fce8e8}#mwStatusGrid .mw-tile-confidence[data-confidence=unsure]{color:#87520b;background:#fff0d6}
#mwStatusGrid .mw-status-tile[aria-pressed=true]{outline:3px solid #17324d;outline-offset:1px}
#mwStatusGrid .mw-status-tile b{font-size:clamp(11px,1.1vw,15px);line-height:1.15;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
#mwStatusGrid .mw-status-tile small{font-size:10px;font-weight:700;line-height:1.12}
#mwStatusGrid .mw-status-tile[data-unread=true]:after{content:'✉';position:absolute;right:3px;top:3px;background:#1459b8;color:white;border-radius:20px;padding:1px 4px;font-size:11px}
#mwStatusGrid .mw-status-empty{grid-column:1/-1;grid-row:span 2;align-self:center;text-align:center;color:#567087;font-size:14px}
#mwStatusLog{width:min(780px,calc(100vw - 28px));max-height:84dvh;overflow:auto;border:1px solid #b8cbdc;border-radius:12px;padding:15px;color:#17324d;background:white}
#mwStatusLog::backdrop{background:#17324d55}
#mwStatusLog header{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px}#mwStatusLog header h2{margin-right:auto}
#mwStatusLog table{width:100%;border-collapse:collapse;font-size:13px}#mwStatusLog th,#mwStatusLog td{text-align:left;padding:7px;border-bottom:1px solid #dce7ef;overflow-wrap:anywhere}#mwStatusLog th{background:#f0f5fa}
body.mw-five-step-teacher #mwStepPanel1 #mwInspect .workingPanel{display:block!important;margin:0}
body.mw-five-step-teacher #mwStepPanel1 #mwInspect .workingPanel>.sidePanel{display:none!important}
body.mw-five-step-teacher #mwStepPanel1 #mwInspect{padding:8px!important;min-height:0}
body.mw-five-step-teacher #mwStepPanel1 #mwInspect .mw-pupil-focus-header{margin:0 0 6px!important;gap:7px}
body.mw-five-step-teacher #mwStepPanel1 #mwInspect .mw-pupil-focus-header h2{font-size:23px!important}
body.mw-five-step-teacher #mwStepPanel1 #mwInspect .mw-pupil-focus-header button{min-height:34px!important;padding:5px 10px!important;font-size:13px!important}
.mw-focus-workspace{display:grid;grid-template-columns:108px minmax(0,1fr);gap:8px;align-items:start;min-width:0}
.mw-focus-rail{display:flex;flex-direction:column;gap:5px;min-width:0;border:1px solid #d2e1ea;border-radius:8px;padding:5px;background:#f5f9fc}
.mw-focus-rail .mw-rail-label{font-size:10px;font-weight:800;color:#52697c;margin:2px 0}
.mw-focus-rail #ccTeacherPages,.mw-focus-rail #ccTeacherTakeover,.mw-focus-rail #ccTeacherAnnotation{padding:0!important;margin:0!important;background:transparent!important;border:0!important;border-radius:0!important}
.mw-focus-rail #ccTeacherPages{display:flex!important;flex-direction:column;flex-wrap:nowrap;gap:2px!important}.mw-focus-rail #ccTeacherPages strong{display:none!important}
.mw-focus-rail #ccTeacherPages button{min-width:0!important;flex:1;min-height:28px!important;padding:3px!important;font-size:9px!important}
.mw-focus-rail #ccTeacherTakeover h3,.mw-focus-rail #ccTeacherTakeover p,.mw-focus-rail #ccTeacherAnnotation h3,.mw-focus-rail #ccTeacherAnnotation small{display:none!important}
.mw-focus-rail #ccTakeStatus,.mw-focus-rail #ccAnnNotice{font-size:9px!important;padding:3px!important;line-height:1.25!important;max-height:43px;overflow:auto}
.mw-focus-rail #ccTakeTools,.mw-focus-rail #ccAnnTools,.mw-focus-rail .cc-ann-actions,.mw-focus-rail .cc-take-row{display:grid!important;grid-template-columns:minmax(0,1fr)!important;gap:3px!important;padding:0!important;margin:3px 0!important}
.mw-focus-rail button[data-mw-icon]{font-size:0!important;min-width:0!important;width:100%!important;min-height:31px!important;max-height:33px!important;padding:1px!important;display:grid!important;place-items:center;border-radius:6px!important}
.mw-focus-rail button[data-mw-icon]:before{content:attr(data-mw-icon);font-size:18px;font-weight:700;line-height:1}
.mw-focus-rail #ccTakeTools,.mw-focus-rail #ccAnnTools{grid-template-columns:minmax(0,1fr)!important}
.mw-focus-rail select{grid-column:1/-1;min-height:26px!important;font-size:10px!important;padding:2px!important;width:100%!important}
.mw-focus-rail label{font-size:10px!important;align-self:center;display:flex;align-items:center;flex-wrap:wrap}
.mw-focus-rail input[type=color]{width:100%!important;height:25px!important;padding:1px!important}
.mw-focus-rail input[type=range]{width:100%!important;min-width:0!important;margin:0!important}
.mw-focus-rail #ccAnnColor,.mw-focus-rail #ccAnnSize{max-width:100%}.mw-focus-rail{max-height:65dvh;overflow-y:auto;overflow-x:hidden}.mw-focus-rail :is(#ccTakeTools,#ccAnnTools,.cc-ann-actions,.cc-take-row){overflow:visible!important;white-space:normal!important;grid-template-columns:minmax(0,1fr)!important}.mw-focus-rail button[hidden]{display:none!important}.mw-focus-rail button:not([data-mw-icon]){min-width:0!important;width:100%!important;font-size:11px!important;padding:3px!important;white-space:normal!important}.mw-focus-rail select{max-width:100%!important}
.mw-focus-rail .cc-take-advanced{margin:0!important;padding:0!important;border:0!important}.mw-focus-rail .cc-take-advanced summary{font-size:10px;padding:3px;cursor:pointer}
.mw-focus-board{min-width:0;display:flex;flex-direction:column;gap:4px;background:white;min-height:0}
.mw-focus-board .boardBox{margin:0!important;background:white}
.mw-focus-board .boardCaption{display:none!important}
.mw-focus-board .mw-focus-tools-details{font-size:12px;margin:2px 0;border:1px solid #d7e4ee;border-radius:6px;padding:6px}
.mw-focus-board .mw-focus-tools-details summary{cursor:pointer;font-weight:700}
body.mw-five-step-teacher #mwStepPanel1 #mwInspect .mw-focus-board .boardBox{width:100%;max-width:100%}
body.mw-five-step-teacher #mwStepPanel1 #mwInspect #mwSelectedMarking{margin:6px 0!important}
@media(min-width:880px) and (min-height:540px){body.mw-five-step-teacher #mwStepPanel1 #mwLiveAnswerPane{height:100%;max-height:none}body.mw-five-step-teacher #mwStepPanel1 #mwLiveAnswerPane[data-pupil-focus=true]{overflow:hidden}body.mw-five-step-teacher #mwStepPanel1 #mwInspect{height:100%;overflow:hidden}body.mw-five-step-teacher #mwStepPanel1 #mwInspect .mw-focus-workspace{height:var(--mw-focus-h,420px);align-items:stretch}body.mw-five-step-teacher #mwStepPanel1 #mwInspect .mw-focus-rail{height:100%;overflow:auto;overscroll-behavior:contain}body.mw-five-step-teacher #mwStepPanel1 #mwInspect .mw-focus-board{height:100%;overflow:auto;align-items:center;overscroll-behavior:contain}body.mw-five-step-teacher #mwStepPanel1 #mwInspect .mw-focus-board .boardBox{flex:0 0 auto;width:min(100%,calc((var(--mw-focus-h,420px) - 32px)*5/3))!important}body.mw-five-step-teacher #mwStepPanel1 #mwInspect .mw-focus-tools-details{width:100%;flex:0 0 auto} }
@media(max-width:879px){#mwStatusCounters{grid-template-columns:1fr}#mwStatusDashboard{min-height:380px!important;height:auto!important}#mwStatusGrid{min-height:250px;max-height:60dvh}#mwStatusCounters button{flex-direction:column;gap:3px;font-size:11px}#mwStatusSelection{margin-left:0}.mw-focus-workspace{grid-template-columns:88px minmax(0,1fr)}body.mw-five-step-teacher #mwStepPanel1 #mwCurrentQuestion{flex-wrap:wrap}}
`;document.head.append(css);
if(!api||!pane)return;
// Keep less-used classroom actions available in the existing Options dialog.
const options=$('mwFitOptions');if(options){const controls=el('details');controls.append(el('summary','Classroom controls and report'));for(const id of ['ccClassPauseBar','downloadReport','closeRoom']){const n=$(id);if(n)controls.append(n);}options.append(controls);}
const chat=$('ccPrivateTeacher');if(chat)document.body.append(chat);
function openChat(id){if(!state.pupils.has(id))return;if(state.selected!==id)api.select(id);chat?.classList.add('cc-chat-docked');$('ccTeacherChatText')?.focus();}
const focusConfidence=el('span','','mw-pupil-signal');focusConfidence.id='mwFocusConfidence';$('mwFocusName')?.after(focusConfidence);const openMessage=btn('✉ Private message',()=>openChat(state.selected));openMessage.id='mwFocusPrivateMessage';$('mwFocusName')?.after(openMessage);
// Place actual existing tools on the left; all handlers and live drawing overlays remain intact.
const inspect=$('mwInspect'),working=inspect?.querySelector('.workingPanel'),content=working?.firstElementChild,side=working?.querySelector('.sidePanel'),board=content?.querySelector('.boardBox');
if(content&&board){
 const workspace=el('div',undefined,'mw-focus-workspace'),rail=el('aside',undefined,'mw-focus-rail'),surface=el('div',undefined,'mw-focus-board');
 const details=el('details',undefined,'mw-focus-tools-details');details.append(el('summary','Replay, marking and pupil details'));
 const old=[...content.children];workspace.append(rail,surface);content.prepend(workspace);
 const move=(id)=>{const n=$(id);if(n)rail.append(n);};
 rail.append(el('span','Sheet section','mw-rail-label'));move('ccTeacherPages');
 rail.append(el('span','Live annotation','mw-rail-label'));move('ccTeacherTakeover');
 const advanced=content.querySelector('.cc-take-advanced');if(advanced){advanced.open=true;advanced.querySelector('summary').textContent='Draft / undo';rail.append(advanced);}
 const projectFocused=btn('Project pupil’s work',()=>api.project(state.selected));projectFocused.id='mwProjectFocusedPupil';surface.append(projectFocused,board,details);
 for(const n of old)if(n!==board&&!rail.contains(n)&&n!==workspace)details.append(n);
 if(side)for(const n of [...side.children])details.append(n);
 const book=$('ccBookPanel');if(book)details.append(book);
 const focusHeader=$('mwFocusName')?.parentElement;
 const fitWork=()=>{if(pane.dataset.pupilFocus!=='true'||!pane.clientHeight)return;const h=Math.max(230,Math.floor(pane.clientHeight-(focusHeader?.offsetHeight||38)-26));inspect.style.setProperty('--mw-focus-h',h+'px');};
 if(window.ResizeObserver){const ro=new ResizeObserver(fitWork);ro.observe(pane);if(focusHeader)ro.observe(focusHeader);}new MutationObserver(fitWork).observe(pane,{attributes:true,attributeFilter:['data-pupil-focus']});window.addEventListener('resize',fitWork);fitWork();
 // Add accessible icons using the original buttons (hover/focus descriptions retain full labels).
 const icons={off:'◎',move:'✥',add:'⊕',remove:'⊖',pen:'✎',highlighter:'▰',text:'T',erase:'⌫',line:'╱',arrow:'↗',rectangle:'□',ellipse:'○',triangle:'△',none:'◎',eraseTeacher:'⌫',maskPupil:'⌦',restorePupil:'↶'};
 const icon=(b,glyph)=>{if(!b||!glyph)return;const label=b.textContent.trim();b.dataset.mwIcon=glyph;b.title=label;b.setAttribute('aria-label',label);};
 rail.querySelectorAll('[data-tool],[data-ann-tool]').forEach(b=>icon(b,icons[b.dataset.tool||b.dataset.annTool]));
 for(const [id,glyph] of Object.entries({ccAnnUndoDraft:'↶',ccAnnClearDraft:'×',ccAnnUndoSent:'↩',ccAnnSend:'➤'}))icon($(id),glyph);
}
const dashboard=el('section');dashboard.id='mwStatusDashboard';dashboard.setAttribute('aria-label','Pupil status overview');pane.prepend(dashboard);
const counters=el('div');counters.id='mwStatusCounters';dashboard.append(counters);
const head=el('div');head.id='mwStatusHead';const title=el('h2','Pupils');const status=el('small','');head.append(title,status);
const clear=btn('All pupils',()=>{filter='all';refresh();});head.append(clear);
const log=btn('Status log',()=>{drawLog();logDialog.showModal();});head.append(log);
const selection=el('div');selection.id='mwStatusSelection';const selectedName=el('strong','');const open=btn('Open work',()=>api.open(state.selected));const message=btn('✉ Message',()=>openChat(state.selected));const projectSelected=btn('Project',()=>api.project(state.selected));selection.append(selectedName,open,projectSelected,message);head.append(selection);dashboard.append(head);
const grid=el('div');grid.id='mwStatusGrid';grid.setAttribute('aria-label','Pupil squares');dashboard.append(grid);
const categories=[['correct','Correct'],['wrong','Wrong'],['understands','Understand'],['help','Need help'],['unsure','Don’t understand']];const answerGroup=el('div',undefined,'mw-status-counter-group'),confidenceGroup=el('div',undefined,'mw-status-counter-group');answerGroup.append(el('span','ANSWER RESULTS','mw-status-group-label'));confidenceGroup.append(el('span','PUPIL CONFIDENCE','mw-status-group-label'));counters.append(answerGroup,confidenceGroup);
const counterButtons=new Map();let filter='all',priorQ='',signature='',session='',sessionRoom='',last=new Map(),demoLog=[],records=[];
try{const saved=JSON.parse(localStorage.getItem('mwPupilStatusLog:v1')||'[]');if(Array.isArray(saved))records=saved.slice(-2000);}catch{}
for(const [key,label] of categories){const b=btn('',()=>{filter=filter===key?'all':key;refresh();},'mw-status-'+key);b.setAttribute('aria-pressed','false');const count=el('strong','0'),caption=el('span',label);b.append(count,caption);(['correct','wrong'].includes(key)?answerGroup:confidenceGroup).append(b);counterButtons.set(key,{b,count,label});}
const logDialog=el('dialog');logDialog.id='mwStatusLog';logDialog.setAttribute('aria-label','Pupil status history');const logHead=el('header');logHead.append(el('h2','Pupil status log'));const logFilter=el('select');logFilter.setAttribute('aria-label','Filter status history');for(const [k,l] of [['all','All status changes'],...categories])logFilter.add(new Option(l,k));const logScope=el('select');logScope.setAttribute('aria-label','Log scope');logScope.add(new Option('This class','current'));logScope.add(new Option('Saved classes','saved'));logHead.append(logFilter,logScope,btn('Close',()=>logDialog.close()));const logBody=el('div');logDialog.append(logHead,el('p','Status changes are saved on this teacher device. A pupil may have more than one status.'),logBody);document.body.append(logDialog);logFilter.onchange=logScope.onchange=drawLog;
function flags(p){return [p.correct===true?'correct':null,p.correct===false?'wrong':null,p.confidence==='confident'?'understands':null,p.helpNeeded||p.confidence==='help'?'help':null,p.confidence==='unsure'?'unsure':null].filter(Boolean);}
function labels(keys){return keys.map(k=>categories.find(c=>c[0]===k)?.[1]||k).join(' · ');}
function track(pupils){
 const q=state.question,room=String(state.room||'');if(!q||!room)return;
 const isDemo=state.mode==='demo',scope=state.mode+':'+room+':'+(state.sessionStartedAt||'');if(sessionRoom!==scope){sessionRoom=scope;session=scope+':'+(q.startedAt||Date.now());last.clear();demoLog=[];}
 const qkey=q.id+':'+(q.retryRound||0);
 if(priorQ!==qkey){priorQ=qkey;filter='all';}
 let changed=false;
 for(const p of pupils){const keys=flags(p),id=qkey+':'+p.id,previous=last.get(id)||[],same=previous.join(',')===keys.join(',');if(same)continue;last.set(id,keys);changed=true;
  const entry={session,room,question:q.number||'?',round:q.retryRound||0,at:Date.now(),name:p.name,was:previous,now:keys};
  (isDemo?demoLog:records).push(entry);
 }
 if(changed&&!isDemo){records=records.slice(-2000);try{localStorage.setItem('mwPupilStatusLog:v1',JSON.stringify(records));}catch{}}
 if(changed&&logDialog.open)drawLog();
}
function drawLog(){
 const rows=(logScope.value==='saved'?records:(state.mode==='demo'?demoLog:records.filter(e=>e.session===session))).filter(e=>logFilter.value==='all'||e.was?.includes(logFilter.value)||e.now?.includes(logFilter.value)).slice().reverse();
 logBody.replaceChildren();if(!rows.length){logBody.append(el('p','No status changes recorded yet.'));return;}
 const table=el('table'),thead=el('thead'),tr=el('tr');for(const h of ['Time','Class / question','Pupil','Status change'])tr.append(el('th',h));thead.append(tr);table.append(thead);const body=el('tbody');
 for(const e of rows){const r=el('tr');r.append(el('td',new Date(e.at).toLocaleString()),el('td',e.room+' · Q'+e.question+(e.round?' · Retry '+e.round:'')),el('td',e.name),el('td',(labels(e.was)||'Waiting')+' → '+(labels(e.now)||'Waiting')));body.append(r);}table.append(body);logBody.append(table);
}
function fit(){if(!grid.clientWidth||!grid.clientHeight)return;const cols=innerWidth<880?Math.min(9,Math.max(3,Math.floor(grid.clientWidth/82))):9;const max=Math.floor((grid.clientWidth-12-(cols-1)*6)/cols);const height=innerWidth<880?max:Math.floor((grid.clientHeight-12-24)/5);const size=Math.max(48,Math.min(max,height,132));grid.style.setProperty('--mw-cols',cols);grid.style.setProperty('--mw-tile',size+'px');}
if(window.ResizeObserver)new ResizeObserver(fit).observe(grid);window.addEventListener('resize',fit);
const chatSwitch=btn('Chat: ON',()=>{$('ccMessagesEnabled')?.click();refreshChatSwitch();});chatSwitch.id='mwClassChatSwitch';chatSwitch.title='Turn private chat on or off for the whole class';chatSwitch.setAttribute('aria-label','Turn private chat on or off for all pupils');$('mwFitOptionsToggle')?.before(chatSwitch);
function refreshChatSwitch(){const control=$('ccMessagesEnabled');chatSwitch.hidden=!state.room;chatSwitch.disabled=!control||control.disabled;const on=!!control?.checked;chatSwitch.textContent=on?'✉ Chat: ON':'✉ Chat: OFF';chatSwitch.setAttribute('aria-pressed',String(on));chatSwitch.style.background=on?'#e4f5ec':'#fff1f1';chatSwitch.style.color=on?'#126044':'#962c35';chatSwitch.style.borderColor=on?'#78b59a':'#d9989c';}
setInterval(refreshChatSwitch,400);refreshChatSwitch();
function refresh(){
 const pupils=[...state.pupils.values()].sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true})).slice(0,45);
 track(pupils);
 const unread=new Set([...$('pupilGrid').querySelectorAll('button.cc-newreply')].map(b=>b.dataset.ccPupil));
 const selected=state.pupils.get(state.selected);if(selected){const answer=$('mwFocusName')?.parentElement?.querySelector('.mw-pupil-signal:not(#mwFocusConfidence)');if(answer){answer.textContent=selected.correct===true?'✓ Correct':selected.correct===false?'✕ Wrong':'No answer yet';answer.dataset.mwSignal=selected.correct===true?'green':selected.correct===false?'red':'neutral';}const confidence=flags(selected);focusConfidence.textContent=confidence.includes('help')?'! Need help':confidence.includes('unsure')?'? Don’t understand':confidence.includes('understands')?'✓ Understands':'No confidence signal';focusConfidence.dataset.mwSignal=confidence.includes('help')?'red':confidence.includes('unsure')?'orange':confidence.includes('understands')?'green':'neutral';}for(const [k,{b,count,label}] of counterButtons){const n=pupils.filter(p=>flags(p).includes(k)).length;count.textContent=n;b.setAttribute('aria-label',label+': '+n+' pupils. Click to filter');b.setAttribute('aria-pressed',String(filter===k));}
 const list=pupils.filter(p=>filter==='all'||flags(p).includes(filter));title.textContent='Pupils · '+pupils.length+'/45';status.textContent=filter==='all'?'Click to select · Double-click to open':labels([filter])+': '+list.length+' pupil'+(list.length===1?'':'s');clear.disabled=filter==='all';selectedName.textContent=selected?.name||'Select a pupil';open.disabled=message.disabled=!selected;projectSelected.disabled=!selected||!state.question;const focusedProject=$('mwProjectFocusedPupil');if(focusedProject)focusedProject.disabled=!selected||!state.question;
 const next=JSON.stringify([filter,state.selected,list.map(p=>[p.id,p.name,flags(p),p.confidence,p.online,unread.has(p.id)])]);if(next===signature)return;signature=next;
 // Reuse tile nodes so changing live statuses never disrupts a double-click.
 const old=new Map([...grid.querySelectorAll('[data-pupil-id]')].map(b=>[b.dataset.pupilId,b]));
 for(const p of list){let b=old.get(p.id);const f=flags(p),answer=f.includes('correct')?'correct':f.includes('wrong')?'wrong':'waiting',confidence=f.includes('help')?'help':f.includes('unsure')?'unsure':f.includes('understands')?'understands':'none';if(!b){b=btn('',()=>api.select(p.id),'mw-status-tile');b.dataset.pupilId=p.id;b.ondblclick=()=>api.open(p.id);b.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();api.open(p.id);}};b.append(el('b',p.name),el('small',''),el('span','','mw-tile-confidence'));}b.firstElementChild.textContent=p.name;b.children[1].textContent=answer==='correct'?'✓ Correct':answer==='wrong'?'✕ Wrong':p.online?'No answer yet':'Offline';b.lastElementChild.textContent=confidence==='none'?'No signal':confidence==='understands'?'✓ Understands':confidence==='help'?'! Need help':'? Don’t understand';b.lastElementChild.dataset.confidence=confidence;b.dataset.answer=answer;b.dataset.confidence=confidence;b.dataset.unread=String(unread.has(p.id));b.setAttribute('aria-pressed',String(state.selected===p.id));b.setAttribute('aria-label',p.name+' · '+b.children[1].textContent+' · '+b.lastElementChild.textContent+(unread.has(p.id)?' · Private reply':''));b.title=b.getAttribute('aria-label')+' · Double-click to open work';grid.append(b);old.delete(p.id);}
 for(const b of old.values())b.remove();grid.querySelector('.mw-status-empty')?.remove();if(!list.length)grid.append(el('p',pupils.length?'No pupils in this category.':'Pupils will appear here as they join.','mw-status-empty'));fit();
}
window.MWPupilDashboard={refresh,openChat};
new MutationObserver(refresh).observe($('pupilGrid'),{attributes:true,attributeFilter:['class'],subtree:true,childList:true});
refresh();
})();
