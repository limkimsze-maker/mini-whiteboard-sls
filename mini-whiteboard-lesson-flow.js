/* Classroom continuity, a separate display window, and pupil learning states. */
(()=>{
'use strict';
const $=id=>document.getElementById(id),query=new URLSearchParams(location.search);
const isProjector=query.get('mode')==='projector';
const embeddedProjector=isProjector&&query.get('embedded')==='1'&&window.parent!==window;
if(isProjector)window.MWDisplayHost=embeddedProjector?window.parent:window.opener;
if(embeddedProjector)document.body.classList.add('mw-embedded-projection');
const displayHost=window.MWDisplayHost;
const useInlineProjection=()=>window.matchMedia('(max-width: 820px), (pointer: coarse) and (max-width: 1024px)').matches;
const isPupil=location.pathname.endsWith('-pupil.html')||query.has('pupil');
const teacherKey='mini-whiteboard-teacher-session',pupilKey='mw-pupil-session',displayKey='mw-display-session';
const get=key=>{try{return JSON.parse(sessionStorage.getItem(key)||'null')}catch{return null}};
const put=(key,value)=>{try{sessionStorage.setItem(key,JSON.stringify(value))}catch{}};
const remove=key=>{try{sessionStorage.removeItem(key)}catch{}};
const fresh=s=>s&&(/^\d{4}$/.test(s.room||'')||s.mode==='demo'&&s.room==='DEMO')&&Date.now()-(s.started||0)<6*60*60*1000;
const styles=document.createElement('style');styles.textContent=`
 :root{--radius:19px}body{background:#f0f8fb}button{min-height:40px}button.primary{box-shadow:0 3px 0 #07564f}
 #studentView{max-width:1300px}#studentView .card{border-radius:22px}#studentAnswerUI input{font-size:22px;min-height:56px}
 #studentAnswerUI.answerChoices label{padding:15px;border-radius:14px;font-size:18px;cursor:pointer}#studentAnswerUI.answerChoices label:has(input:checked){background:#e2f3ff;border:2px solid #3077ad}
 #submitAnswer{min-height:52px;font-size:18px;border-radius:16px;padding:13px 25px}#studentTitle{font-size:25px}
 .mw-learning{--tone:#246d8b;--wash:#eef7ff;display:flex;align-items:center;gap:17px;padding:20px 23px;background:var(--wash);border:2px solid var(--tone);border-radius:22px;margin:0 0 17px;color:#183d50;box-shadow:0 5px 0 #17324d0a}
 .mw-learning[data-state=received]{--tone:#8b659b;--wash:#f7efff}.mw-learning[data-state=correct]{--tone:#28754e;--wash:#ecfaef}.mw-learning[data-state=learn]{--tone:#946122;--wash:#fff6e7}.mw-learning[data-state=explain]{--tone:#386ba0;--wash:#edf5ff}
 .mw-learning .mw-friend{font-size:43px;flex:0 0 55px;text-align:center}.mw-learning h2{font-size:clamp(20px,3vw,27px);margin:0 0 5px;color:var(--tone)}.mw-learning p{font-size:16px;margin:0;line-height:1.5}.mw-learning strong{display:block;font-size:20px;margin-top:9px;overflow-wrap:anywhere}
 #answerFeedback{font-size:16px;min-height:24px}.mw-entry-note{font-size:15px;color:#34586b;line-height:1.5}.mw-leave{margin-left:auto;background:#fff}
 #mwDisplayTools{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 22px;background:#eff8ff;border-bottom:1px solid #c5dce8;font-size:15px}#mwDisplayTools button{white-space:nowrap}:fullscreen #mwDisplayTools{display:none}
 #projectionStage{min-height:75vh}#projectionStage .mw-public-answer{border:2px solid #3b865a;background:#effaf0;padding:20px;border-radius:18px;font-size:26px;margin-top:22px}
 #mwExplain,#mwContinue{font-size:14px;min-height:42px}#studentView .studentShell{border-radius:24px}
 @media(max-width:600px){.mw-learning{padding:15px;gap:10px}.mw-learning .mw-friend{font-size:34px;flex-basis:40px}.mw-learning p{font-size:15px}#mwDisplayTools{padding:8px 12px;font-size:13px}}
 #mwMobileProjection{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;padding:0!important;margin:0;border:0!important;border-radius:0!important;background:#fff;overflow:hidden}
 #mwMobileProjection[open]{display:flex;flex-direction:column}
 #mwMobileProjection::backdrop{background:#fff}
 #mwMobileProjection header{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 12px;border-bottom:1px solid #c9d6e1;background:#fff;color:#203247;flex:none}
 #mwMobileProjection header button{min-height:44px;padding:8px 14px;background:#185e97;color:white;font-weight:700;border-radius:8px}
 #mwMobileProjection iframe{width:100%;height:0;flex:1;min-height:0;border:none;display:block;background:#fff}
 body.mw-embedded-projection #mwDisplayTools{display:none!important}
 body.mw-embedded-projection #projectorView .projector{height:auto!important;min-height:100dvh!important;display:block!important;padding:8px!important}
 body.mw-embedded-projection #projectionStage{max-height:none!important;min-height:0!important;width:100%!important;overflow:visible!important;padding:12px!important;border-radius:10px!important}
 body.mw-embedded-projection #projectionStage.mw-show-all-answers{height:calc(100dvh - 16px)!important;overflow:hidden!important}
 body.mw-five-step-teacher .mw-primary-action-buttons #mwLaunchProjector.mw-inline-projector{width:auto!important;flex:0 0 auto!important;padding:6px 10px!important;min-height:40px!important;font-size:12px;font-weight:700;white-space:nowrap}
 @media(max-width:600px){#mwMobileProjection header strong{font-size:14px}}
 @media(prefers-reduced-motion:reduce){*{scroll-behavior:auto!important}}
`;document.head.append(styles);

let projectionWindow=null,pendingProjection=null,requestedProjectionView='question',launchProjectionPending=false,lobbyProjectionPending=false,projectionReady=false,projectionConnected=false,lastSolution=[];
const ownedProjections=new Set();
function rememberProjection(win){if(win)ownedProjections.add(win);return win;}
function closeOwnedProjections(){for(const win of ownedProjections){try{if(!win.closed){win.postMessage({type:'mwTeacherScreenClosed'},location.origin);if(win!==window)win.close();}}catch{}}ownedProjections.clear();const inline=$('mwMobileProjection');if(inline){try{inline.close()}catch{}inline.remove();}projectionWindow=null;pendingProjection=null;}
if(!isPupil&&!isProjector)window.addEventListener('pagehide',()=>{if(state.mode==='live'&&state.room&&state.ws?.readyState===1){try{send({type:'closeRoom'});}catch{}}closeOwnedProjections();});
if(isProjector&&!embeddedProjector&&displayHost){const closeDisplay=()=>{try{window.close()}catch{}if(!window.closed){document.body.replaceChildren(Object.assign(document.createElement('p'),{textContent:'The teacher screen has closed. You may close this projection window.'}));}};window.addEventListener('message',event=>{if(event.origin===location.origin&&event.source===displayHost&&event.data?.type==='mwTeacherScreenClosed')closeDisplay();});const watch=setInterval(()=>{try{if(displayHost.closed){clearInterval(watch);closeDisplay();}}catch{}},1000);window.addEventListener('pagehide',()=>clearInterval(watch),{once:true});}
window.MWLessonDisplay=Object.freeze({rememberProjection,closeOwnedProjections,useInlineProjection,prepareLaunch:prepareLaunchProjection,prepareLobby(preview=false){if(preview&&useInlineProjection()&&state.room){requestedProjectionView='question';return openProjection(()=>{},true);}prepareLaunchProjection();lobbyProjectionPending=launchProjectionPending;if(state.mode==='live'&&state.room&&state.ws?.readyState===1)finishLobbyProjection();},projectPupil,restoreProjection,mirrorTeaching(){if(projectionWindow&&!projectionWindow.closed&&requestedProjectionView!=='teaching'&&requestedProjectionView!=='pupil')restoreProjection('teaching');},postTeachingTools(questionId,tools){if(projectionWindow&&!projectionWindow.closed)projectionWindow.postMessage({type:'mwTeachingTools',questionId,tools},location.origin);},postPupilLabel(token,label){if(requestedProjectionView==='pupil'&&projectionWindow&&!projectionWindow.closed)projectionWindow.postMessage({type:'mwProjectionPupilLabel',token,label},location.origin);},postAnnotations(token,actions,page,tools,redo){if(requestedProjectionView==='pupil'&&projectionWindow&&!projectionWindow.closed)projectionWindow.postMessage({type:'mwProjectionAnnotations',token,actions,page,tools,redo},location.origin);},projectTeaching(events){requestedProjectionView='teaching';lastSolution=events;openProjection(()=>{if(state.mode==='live')send({type:'projectQuestion',view:'teaching'});else projectionWindow.postMessage({type:'mwDemoSolution',question:state.question,events,projectionView:'teaching'},location.origin);},true);},postPodium(podium){if(projectionWindow&&!projectionWindow.closed)projectionWindow.postMessage({type:'mwDemoPodium',podium},location.origin);},postSolution(events){lastSolution=events;if(requestedProjectionView!=='pupil'&&projectionWindow&&!projectionWindow.closed)projectionWindow.postMessage({type:'mwDemoSolution',question:state.question,events,projectionView:requestedProjectionView},location.origin);}});
function projectionCredentials(){return {mode:state.mode,room:state.room,backend:state.backend,token:state.projectorToken,projectionView:requestedProjectionView,started:state.sessionStartedAt||Date.now()};}
function makeInlineProjection(url){
 const dialog=document.createElement('dialog');dialog.id='mwMobileProjection';dialog.setAttribute('aria-label','Projection preview');
 const header=document.createElement('header'),title=document.createElement('strong'),back=document.createElement('button');title.textContent='Projection preview';back.textContent='Back to teacher';back.type='button';header.append(title,back);
 const frame=document.createElement('iframe');frame.title='Live classroom projection';frame.allow='fullscreen';const target=new URL(url);target.searchParams.set('embedded','1');frame.src=target.href;dialog.append(header,frame);document.body.append(dialog);
 const cleanup=()=>{if(dialog.isConnected){dialog.remove();projectionWindow=null;projectionReady=false;projectionConnected=false;pendingProjection=null;launchProjectionPending=false;lobbyProjectionPending=false;$('mwLaunchProjector')?.focus({preventScroll:true});}};
 dialog.addEventListener('close',cleanup,{once:true});back.onclick=()=>{if(typeof dialog.close==='function')dialog.close();else cleanup();};
 if(typeof dialog.showModal==='function')dialog.showModal();else dialog.setAttribute('open','');return frame.contentWindow;
}
function prepareLaunchProjection(){
 if(isPupil||isProjector||state.mode==='archive')return;
 // Phones keep the teacher controls in view; an explicit button opens the preview.
 if(useInlineProjection()){requestedProjectionView='question';launchProjectionPending=false;lobbyProjectionPending=false;return;}
 requestedProjectionView='question';launchProjectionPending=true;lobbyProjectionPending=false;
 if(projectionWindow&&!projectionWindow.closed)return;
 const url=new URL(location.pathname,location.origin);url.search='?mode=projector&v=20261210selecttool';url.hash='';
 // Open during the launch click, before asynchronous save/room creation loses user activation.
 try{localStorage.removeItem(displayKey);}catch{}
 projectionReady=false;projectionConnected=false;projectionWindow=rememberProjection(window.open(url.href,'mw-classroom-display','popup=yes,width=1200,height=820'));
 if(!projectionWindow){launchProjectionPending=false;toast('Choose Open projector after launch to view the projection here.');}
}
function finishLobbyProjection(){
 if(!lobbyProjectionPending||!launchProjectionPending||!state.room||!projectionWindow||projectionWindow.closed)return;
 launchProjectionPending=false;lobbyProjectionPending=false;pendingProjection=null;
 if(projectionReady)projectionWindow.postMessage({type:'mwDisplaySession',session:projectionCredentials()},location.origin);
}
function finishLaunchProjection(){
 if(!launchProjectionPending||!state.question||!projectionWindow||projectionWindow.closed)return;
 launchProjectionPending=false;requestedProjectionView='question';
 pendingProjection=()=>{if(state.mode==='live')send({type:'projectQuestion',view:'question'});else send({type:'projectQuestion',question:state.question});};
 if(projectionReady)projectionWindow.postMessage({type:'mwDisplaySession',session:projectionCredentials()},location.origin);
}
function openProjection(action,reuse=false){
 if(!state.room){toast('Start a live class or demo first.');return false;}
 if(reuse&&projectionWindow&&!projectionWindow.closed){pendingProjection=projectionConnected?null:action;if(projectionConnected)action?.();return true;}
 const url=new URL(location.pathname,location.origin);url.search='?mode=projector&v=20261210selecttool';url.hash='';
 launchProjectionPending=false;projectionReady=false;projectionConnected=false;
 projectionWindow=useInlineProjection()?makeInlineProjection(url.href):rememberProjection(window.open(url.href,'mw-classroom-display','popup=yes,width=1200,height=820'));
 if(!projectionWindow)projectionWindow=makeInlineProjection(url.href);
 if(!projectionWindow){toast('Unable to open projection. Please try again.');return false;}
 const inline=!!document.getElementById('mwMobileProjection');
 if(!action)requestedProjectionView=inline&&(state.question?.explaining||state.question?.feedbackReleased)?'teaching':'question';
 pendingProjection=action||(()=>{if(state.mode==='live'){if(!inline)send({type:'projectQuestion'});}else if(inline)projectionWindow.postMessage({type:'mwDemoSolution',question:state.question,events:lastSolution,projectionView:requestedProjectionView},location.origin);else send({type:'projectQuestion',question:state.question});});
 if(!inline){projectionWindow.focus();toast('Move the question window to your extended screen, then choose Full screen.');}return true;
}
function projectPupil(){
 const q=state.question,id=state.selected;if(!q||!id||!state.pupils.get(id)||!['live','demo'].includes(state.mode))return false;
 const previous=requestedProjectionView;requestedProjectionView='pupil';
 const showName=!!document.getElementById('showPupilName')?.checked;
 const label=showName?state.pupils.get(id).name:'Solution A',events=[...(state.selectedEvents||[])];
 const opened=openProjection(()=>{if(state.mode==='demo'){const p=state.pupils.get(id),model=window.MWAnswerModel;projectionWindow?.postMessage({type:'mwDemoPupilWork',message:{type:'projectReplay',id,label,events,question:q,currentPage:p.currentPage||1,answer:model?.responseSummary(q,p),answerFormat:model?.parts(q).map(model.responseType).join(' · ')}},location.origin);}},true);
 if(opened&&state.mode==='live')send({type:'projectReplay',id,showName});
 if(!opened)requestedProjectionView=previous;return opened;
}
function restoreProjection(view){
 requestedProjectionView=view==='teaching'?'teaching':'question';
 const restore=()=>{if(state.mode==='live')send({type:'projectQuestion',view:requestedProjectionView});else if(state.mode==='demo')projectionWindow?.postMessage({type:'mwDemoSolution',question:state.question,events:lastSolution,projectionView:requestedProjectionView},location.origin);};
 if(state.mode==='live'){pendingProjection=null;restore();return;}
 if(!projectionWindow||projectionWindow.closed){pendingProjection=null;return;}
 if(projectionConnected){pendingProjection=null;restore();}else pendingProjection=restore;
}
if(isProjector){
 const tools=document.createElement('div');tools.id='mwDisplayTools';
 const help=document.createElement('span');help.textContent=embeddedProjector?'Live projection preview':'Move this question window to your extended display.';
 const full=document.createElement('button');full.textContent='Full screen';full.onclick=()=>document.documentElement.requestFullscreen?.().catch(()=>toast('Use your browser’s full-screen control.'));
 tools.append(help);if(!embeddedProjector)tools.append(full);$('projectorView').prepend(tools);
 const oldProjection=renderProjection;
 renderProjection=function(mode){oldProjection(mode);const q=state.question;if(!q&&state.room){const root=$('projectionStage');root.replaceChildren();const lobby=document.createElement('section');lobby.className='mw-join-lobby';const label=document.createElement('h1');label.textContent='Join our classroom';const pin=document.createElement('strong');pin.textContent=state.room;const instruction=document.createElement('p');instruction.textContent='Open Mini Whiteboard on your device and enter this class PIN.';const link=document.createElement('p');link.textContent=new URL('./?pupil=1',location.href).href;lobby.append(label,pin,instruction,link);root.append(lobby);}if(q?.feedbackReleased&&q.correctAnswer){const answer=document.createElement('div');answer.className='mw-public-answer';answer.textContent='Let’s check together: '+q.correctAnswer;$('projectionStage').append(answer);}};
 window.addEventListener('message',event=>{
  if(event.origin!==location.origin||event.source!==displayHost)return;
  if(event.data?.type==='mwDemoPupilWork'&&state.mode==='demo'){showProjectorReplay(event.data.message);return;}
  if(event.data?.type!=='mwDisplaySession')return;
  const s=event.data.session;if(!fresh(s)||!['live','demo'].includes(s.mode))return;
  put(displayKey,s);state.mode=s.mode;state.room=s.room;state.backend=s.backend;state.projectionView=s.projectionView||'question';
  if(s.mode==='live')connect('projector',{token:s.token});else {renderProjection('question');displayHost?.postMessage({type:'mwDisplayConnected'},location.origin);}
 });
 const saved=get(displayKey);
 if(!embeddedProjector&&fresh(saved)&&saved.mode==='live'&&!state.room){state.mode='live';state.room=saved.room;state.backend=saved.backend;connect('projector',{token:saved.token});}
 window.addEventListener('load',()=>{if(displayHost)displayHost.postMessage({type:'mwDisplayReady'},location.origin);else if(state.mode==='live'&&state.ws?.readyState===1)send({type:'getProjectionState'});},{once:true});
}else if(!isPupil){
 window.addEventListener('message',event=>{
  if(event.origin!==location.origin||event.source!==projectionWindow)return;
  if(event.data?.type==='mwDisplayReady'){projectionReady=true;projectionConnected=false;if(!launchProjectionPending)projectionWindow.postMessage({type:'mwDisplaySession',session:projectionCredentials()},location.origin);}
  if(event.data?.type==='mwTeachingDisplayInput'){if(event.data.questionId===state.question?.id&&requestedProjectionView!=='pupil'&&(event.data.action==='requestTools'||requestedProjectionView==='teaching'||state.question?.explaining||state.question?.feedbackReleased))window.dispatchEvent(new CustomEvent('mwTeachingDisplayInput',{detail:event.data}));return;}
  if(event.data?.type==='mwProjectedWorkReady'){if(requestedProjectionView==='pupil')window.dispatchEvent(new CustomEvent('mwProjectedWorkReady',{detail:event.data}));return;}
  if(event.data?.type==='mwProjectedAnnotationInput'){if(requestedProjectionView==='pupil')window.dispatchEvent(new CustomEvent('mwProjectedAnnotationInput',{detail:event.data}));return;}
  if(event.data?.type==='mwDisplayClosePupil'){window.dispatchEvent(new Event('mwClosePupilProjection'));return;}
  if(event.data?.type==='mwDisplayConnected'){projectionConnected=true;const action=pendingProjection;pendingProjection=null;action?.();window.dispatchEvent(new Event('mwDisplayConnected'));}
 });
 $('openProjector').textContent='Open extended display';$('openProjector').onclick=()=>openProjection();
 $('projectQuestion').textContent='Project question · Extend';$('projectQuestion').onclick=()=>{if(!state.question){toast('Launch a question first.');return;}openProjection();};
 const project=document.createElement('button');project.id='mwProjectQuestion';project.textContent='Project question · Extend';project.onclick=()=>$('projectQuestion').click();$('launchQuestion').parentElement.append(project);
 $('projectReplay').onclick=()=>{if(!projectPupil())toast('Select a pupil and launch a question first.');};
 const explain=document.createElement('button');explain.id='mwExplain';explain.textContent='🦉 Explain first · keep answers hidden';
 const resume=document.createElement('button');resume.id='mwContinue';resume.textContent='✏️ Let pupils continue';
 explain.onclick=()=>{if(state.mode==='live'&&state.question)send({type:'feedbackControl',action:'explain'});};
 resume.onclick=()=>{if(state.mode==='live'&&state.question)send({type:'feedbackControl',action:'continue'});};
 $('ccFeedbackLive').append(explain,resume);
 $('ccFeedbackReveal').textContent='Reveal answers and results';
 document.addEventListener('click',event=>{const launch=event.target.closest?.('#mwLiveLaunch,#mwEditorLaunch');if(launch&&!launch.disabled&&!event.defaultPrevented)prepareLaunchProjection();},true);
 const oldDemoForProjection=demoLaunch;demoLaunch=function(q){oldDemoForProjection(q);finishLaunchProjection();};
}

let received=false,correct=null,releasedAnswer='',submittedValue='',phasePaused=false,sending=false,currentQuestion='',submissionError='';
let card,cardTitle,cardDetail,cardAnswer,friend;
if(isPupil){
 card=document.createElement('section');card.className='mw-learning';card.id='mwLearningStatus';card.setAttribute('role','status');card.setAttribute('aria-live','polite');card.setAttribute('aria-atomic','true');
 friend=document.createElement('span');friend.className='mw-friend';friend.setAttribute('aria-hidden','true');
 const text=document.createElement('div');cardTitle=document.createElement('h2');cardDetail=document.createElement('p');cardAnswer=document.createElement('strong');text.append(cardTitle,cardDetail,cardAnswer);card.append(friend,text);$('studentActivity').prepend(card);
 const note=document.createElement('p');note.className='mw-entry-note';note.textContent='Refresh is OK — we will bring you back to your classroom and saved working.';$('joinBox').append(note);
 const leave=document.createElement('button');leave.id='mwLeaveClass';leave.className='mw-leave';leave.textContent='Leave classroom';
 leave.onclick=()=>{remove(pupilKey);disconnect();state.mode='none';state.room='';state.question=null;state.myEvents=[];$('studentActivity').classList.add('hidden');$('joinBox').classList.remove('hidden');setPill('Ready to join');};
 $('onlinePill').after(leave);
}
function draftKey(){return 'mw-answer:'+state.room+':'+state.studentId+':'+(state.question?.id||'')+':'+(state.question?.retryRound||0);}
function restoreValue(value){if(!value)return;if($('studentFinal'))$('studentFinal').value=value;else for(const input of document.querySelectorAll('input[name=pupilAnswer]'))input.checked=input.value===value;}
function renderLearning(){
 if(!card)return;const q=state.question;
 let key='ready',icon='🐣',title='Ready, steady, think!',detail=q?'Show your thinking, then send your answer.':'Your teacher is getting the next question ready.';
 if(state.mode==='live'&&state.ws?.readyState!==1){key='received';icon='☁️';title='Finding your classroom…';detail='Keep this page open. We’re reconnecting to your saved lesson.';}
 else if(submissionError){key='learn';icon='📬';title='Your answer was not sent';detail=submissionError;}
 else if(q?.explaining||phasePaused){key='explain';icon='🦉';title='Watch your teacher explain';detail=received?'Your answer is safe. Listen to your teacher’s explanation before the answer is revealed.':'Look at your teacher and listen. Your teacher will tell you when to continue.';}
 else if(sending){key='received';icon='📨';title='Sending your answer…';detail='Wait a moment while we check that your teacher received it.';}
 else if(correct===true){key='correct';icon='🌟';title='You’ve got it!';detail='Your answer is correct. Be ready to explain how you worked it out.';}
 else if(correct===false){key='learn';icon='🌱';title='Let’s check your answer';detail='Your answer is not correct yet. Compare your working with your teacher’s explanation, and learn from the correction.';}
 else if(received){key='received';icon='🙌';title='Wait for your teacher';detail='Your answer is submitted. Watch your teacher explain. You will see your result when teaching is finished.';}
 else if(q?.feedbackReleased){key='learn';icon='🔎';title='Let’s check together';detail='Your teacher has released the answer. Compare it with your own thinking.';}
 if(q?.ended&&!q.explaining&&!phasePaused){title='This question is finished';detail=received?'Your answer and working have been kept. Listen to your teacher.':'Your working has been kept. Listen to your teacher and get ready for the next question.';}
 const answer=releasedAnswer||q?.correctAnswer||'';
 card.dataset.state=key;friend.textContent=icon;cardTitle.textContent=title;cardDetail.textContent=detail;cardAnswer.textContent=answer?'Correct answer: '+answer:'';cardAnswer.hidden=!answer;
 if($('studentStatus'))$('studentStatus').textContent=sending?'Sending…':received?'✓ Submitted':q?.explaining?'Teacher is explaining':'Thinking time';
}
if(isPupil){
 $('studentAnswerUI').addEventListener('input',()=>{put(draftKey(),{value:myAnswer()});});
 $('studentAnswerUI').addEventListener('change',()=>{put(draftKey(),{value:myAnswer()});});
 const originalSubmit=$('submitAnswer').onclick;
 $('submitAnswer').onclick=()=>{
  if(!myAnswer())return originalSubmit();
  if(state.mode==='live'&&state.ws?.readyState!==1){toast('Wait for your classroom to reconnect before submitting.');return;}
  submissionError='';submittedValue=myAnswer();put(draftKey(),{value:submittedValue});sending=state.mode==='live';renderLearning();originalSubmit();
  if(state.mode==='demo'){received=true;renderLearning();}
 };
}
const priorHandle=handle;
handle=function(message){
 const oldId=state.question?.id,oldRound=state.question?.retryRound||0,typed=state.role==='student'?myAnswer():'';
 priorHandle(message);
 const q=state.question;
 if(!isPupil&&!isProjector&&message.type==='question')finishLaunchProjection();
 if(message.type==='welcome'){
  phasePaused=message.paused===true;
  if(message.role==='student'){
   put(pupilKey,{room:state.room,studentId:state.studentId,studentKey:state.studentKey,name:state.studentName,started:get(pupilKey)?.room===state.room?get(pupilKey).started:Date.now()});
   restoreValue(get(draftKey())?.value||'');
  }
  if(message.role==='teacher'){if(!q)finishLobbyProjection();const saved=get(teacherKey);if(saved)put(teacherKey,{...saved,backend:state.backend});}
  if(message.role==='projector')displayHost?.postMessage({type:'mwDisplayConnected'},location.origin);
 }
 if(['question','welcome'].includes(message.type)&&q){
  const next=q.id+':'+(q.retryRound||0);
  if(next!==currentQuestion){currentQuestion=next;received=false;correct=null;releasedAnswer='';submittedValue='';sending=false;submissionError='';}
 }
 if(state.role==='student'&&oldId===q?.id&&oldRound===(q.retryRound||0))restoreValue(typed);
 if(['answerReceipt','feedback'].includes(message.type)&&message.questionId===q?.id&&state.role==='student'){
  received=true;sending=false;submittedValue=message.value||submittedValue;restoreValue(submittedValue);put(draftKey(),{value:submittedValue});
  if(message.type==='feedback'){correct=message.correct;releasedAnswer=message.correctAnswer||'';}
 }
 if(['feedbackPolicy','feedbackSettings'].includes(message.type)&&q?.id===message.questionId){
  q.feedbackMode=message.mode;q.feedbackReleased=message.released;q.explaining=typeof message.explaining==='boolean'?message.explaining:q.explaining===true;
  if(message.correctAnswer)q.correctAnswer=message.correctAnswer;else if(!message.released){delete q.correctAnswer;releasedAnswer='';correct=null;}
  if(isProjector)renderProjection('forced');
 }
 if(message.type==='classroomPause')phasePaused=message.paused===true;
 if(message.type==='questionEnded')sending=false;
 if(message.type==='error'&&state.role==='student'&&sending){sending=false;submissionError=message.message||'Ask your teacher for help, then try again.';}
 if(!isPupil&&!isProjector){for(const id of ['mwExplain','mwContinue'])$(id).disabled=state.mode!=='live'||!q;}
 renderLearning();
};
const priorConnect=connect;
connect=function(role,credentials={}){
 priorConnect(role,credentials);const ws=state.ws;if(!ws)return;const onopen=ws.onopen,onclose=ws.onclose;
 ws.onopen=event=>{onopen?.(event);renderLearning();};
 ws.onclose=event=>{
  if(event.code===1000&&/Teacher reconnected|^Reconnected$/.test(event.reason||'')){setPill('This session was opened in another tab');renderLearning();return;}
  onclose?.(event);renderLearning();
 };
};
// Restore only this tab's role. Pupil pages never read teacher credentials.
if(isPupil){
 const saved=get(pupilKey);
 if(fresh(saved)&&saved.studentId&&saved.studentKey){
  state.mode='live';state.room=saved.room;state.backend=window.MINI_WHITEBOARD_WORKER_URL;state.studentId=saved.studentId;state.studentKey=saved.studentKey;state.studentName=saved.name;
  $('studentName').value=saved.name;$('joinPin').value=saved.room;selectRole('student');showStudentActivity();connect('student',{studentId:saved.studentId,studentKey:saved.studentKey,name:saved.name});setPill('Rejoining your classroom…');
 }
}else if(!isProjector){
 const saved=get(teacherKey);
 if(fresh(saved)&&saved.teacherToken){state.mode='live';state.room=saved.room;state.backend=saved.backend||window.MINI_WHITEBOARD_WORKER_URL;state.teacherToken=saved.teacherToken;state.projectorToken=saved.projectorToken;state.sessionStartedAt=saved.started;updateRoomUI();connect('teacher',{token:saved.teacherToken});setPill('Restoring your classroom…');}
}
renderLearning();
if(!isPupil&&!isProjector)for(const id of ['mwExplain','mwContinue'])$(id).disabled=true;
if(!isPupil&&!isProjector){
 const draftId='mw-teacher-question-draft';
 const saveDraft=()=>{
  const type=$('answerType').value;
  put(draftId,{prompt:$('prompt').value,image:state.cropData||'',type,options:[...document.querySelectorAll('#choiceRows input')].map(input=>input.value),answerKey:type==='mcq'?$('choiceAnswer').value:type==='tf'?$('trueFalseAnswer').value:$('answerKey').value,visibility:$('displayMode').value,minutes:$('questionMinutes').value,feedbackMode:$('ccFeedbackDraft').value});
 };
 const draft=get(draftId);
 if(draft&&['blank','mcq','tf'].includes(draft.type)){
  $('answerType').value=draft.type;if(draft.type==='mcq')$('choiceCount').value=String(Math.max(2,draft.options?.length||4));updateAnswerUI();
  if(draft.type==='mcq'){document.querySelectorAll('#choiceRows input').forEach((input,i)=>input.value=draft.options?.[i]||'');$('choiceAnswer').value=draft.answerKey||'A';}
  else if(draft.type==='tf')$('trueFalseAnswer').value=draft.answerKey||'true';else $('answerKey').value=draft.answerKey||'';
  $('prompt').value=draft.prompt||'';$('displayMode').value=draft.visibility||'both';$('questionMinutes').value=draft.minutes||0;$('ccFeedbackDraft').value=draft.feedbackMode||'hold';
  if(/^data:image\/(png|jpeg|webp);base64,/.test(draft.image||'')){state.cropData=draft.image;const image=new Image();image.src=draft.image;image.alt='Your prepared question';$('cropResult').replaceChildren(image);}
 }
 const form=$('launchQuestion').closest('.card');form.addEventListener('input',saveDraft);form.addEventListener('change',saveDraft);$('cropCanvas').addEventListener('pointerup',saveDraft);window.addEventListener('ccFormativePreparedLoaded',saveDraft);
}
})();

