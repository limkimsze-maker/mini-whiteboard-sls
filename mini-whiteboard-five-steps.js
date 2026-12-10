/* Five function groups, part answers and shared classroom presentation. */
(()=>{'use strict';
const $=id=>document.getElementById(id),params=new URLSearchParams(location.search),pupil=params.has('pupil')||location.pathname.endsWith('-pupil.html'),projector=params.get('mode')==='projector',model=window.MWAnswerModel;
const css=document.createElement('link');css.rel='stylesheet';css.href='./mini-whiteboard-five-steps.css?v=20261207pupilfocus';document.head.append(css);
const el=(tag,text,cls)=>{const node=document.createElement(tag);if(text)node.textContent=text;if(cls)node.className=cls;return node;};
const button=(text,fn)=>{const node=el('button',text);node.type='button';node.onclick=fn;return node;};
let lessonProgress=null,classResults=null,step=0,teacherFinished=false;
function questionPanel(q){const root=el('section',null,'mw-shared-question');if(!q)return root;root.append(el('h2','Question '+q.number),el('p',q.prompt||'Look at the question image.'));if(q.image){const image=new Image();image.src=q.image;image.alt='Question';root.append(image);}for(const [i,p]of model.parts(q).entries()){if(q.partB)root.append(el('strong','Part '+(i?'B':'A')));if(p.type==='mcq')root.append(el('p',p.options.map((v,j)=>String.fromCharCode(65+j)+'. '+v).join('   ')));if(p.type==='tf')root.append(el('p','True or false'));}return root;}
function drawingPreview(root,events,caption='Whiteboard writing'){
 const drawing=el('div',null,'mw-answer-drawing');drawing.append(el('span',caption,'mw-answer-format'));
 const pages=[...new Set((events||[]).filter(e=>['stroke','text','math'].includes(e.op)).map(e=>e.page||1))].sort((a,b)=>a-b);
 if(!pages.length){drawing.append(el('p','No writing yet'));root.append(drawing);return;}
 for(const page of pages){const canvas=el('canvas');canvas.width=300;canvas.height=180;canvas.dataset.ccWorkbookPage=String(page);canvas.setAttribute('aria-label','Whiteboard writing, page '+page);drawing.append(canvas);if(typeof window.ccMathRenderWork==='function')window.ccMathRenderWork(canvas,events,Infinity,page);else if(typeof drawCommands==='function')drawCommands(canvas,events);}
 root.append(drawing);
}
function populateResults(root,data){
 root.replaceChildren();if(projector){root.hidden=!data;$('projectionStage').classList.toggle('mw-show-all-answers',!!data);}if(!data)return;
 root.append(el('h3','Question results'));const grid=el('div',null,'mw-result-grid');
 for(const p of data.pupils){const row=el('div');row.append(el('strong',p.name));if(p.format)row.append(el('small',p.format,'mw-answer-format'));row.append(el('p',p.answer||'No answer submitted','mw-projected-pupil-answer'));
 if(projector&&Array.isArray(p.drawing))drawingPreview(row,p.drawing,p.drawingTruncated?'Whiteboard preview · shortened':'Whiteboard writing');
 row.append(el('span',p.pending?'Awaiting teacher check':p.submitted?p.score+' / '+data.total+' correct':'No answer submitted'));grid.append(row);}root.append(grid);
}

if(projector){
 let attendance=null,lobbyReadyUntil=0,lobbyCountdownTarget=null,lobbyCountdownRoom='';
 function resetLobbyCountdown(){lobbyReadyUntil=0;lobbyCountdownTarget=null;lobbyCountdownRoom='';}
 function updateLobbyCountdown(){
  const notice=$('mwLobbyCountdown');if(!notice||!attendance)return;
  const ready=!!attendance.target&&attendance.joined>=attendance.target;
  const seconds=ready?Math.max(0,Math.ceil((lobbyReadyUntil-Date.now())/1000)):0;
  const text=ready?(seconds?'Everyone is ready! Starting in '+seconds+'…':'Everyone is ready! Waiting for the lesson to begin.'):attendance.target?'The lesson will start when everyone is ready.':'Waiting for the teacher to start.';
  if(notice.textContent!==text)notice.textContent=text;notice.dataset.ready=String(ready);
 }
 function renderAttendance(){
  const stage=$('projectionStage');if(!attendance||state.question||!state.room||!stage)return;
  let lobby=stage.querySelector('.mw-join-lobby');if(!lobby){lobby=el('section',null,'mw-join-lobby');stage.replaceChildren(lobby);}
  const header=el('div',null,'mw-lobby-pin-area');header.append(el('h1','Join our classroom'),el('strong',state.room),el('p','Open Mini Whiteboard and enter this PIN.'),el('p',new URL('./?pupil=1',location.href).href,'mw-lobby-pupil-url'));
  const roster=el('section',null,'mw-lobby-roster');roster.setAttribute('aria-label','Pupils joining the class');
  const count=el('h2',attendance.joined+(attendance.target?' / '+attendance.target:'')+' pupils ready');count.setAttribute('aria-live','polite');
  const progress=el('p',null,'mw-lobby-countdown');progress.id='mwLobbyCountdown';progress.setAttribute('role','status');
  if(attendance.target&&attendance.joined>=attendance.target){if(!lobbyReadyUntil||lobbyCountdownTarget!==attendance.target||lobbyCountdownRoom!==state.room){lobbyReadyUntil=Date.now()+3000;lobbyCountdownTarget=attendance.target;lobbyCountdownRoom=state.room;}}else resetLobbyCountdown();
  roster.append(count,progress);
  if(attendance.target){const meter=el('progress');meter.max=attendance.target;meter.value=Math.min(attendance.joined,attendance.target);meter.setAttribute('aria-label','Pupils ready');roster.append(meter);}
  const names=el('div',null,'mw-lobby-names');for(const p of attendance.pupils){const item=el('span',null,'mw-lobby-name');const avatar=el('span',p.avatar||'🐰','mw-lobby-avatar');avatar.setAttribute('aria-hidden','true');const text=el('span',(p.online?'✓ ':'○ ')+p.name,'mw-lobby-pupil-name');item.append(avatar,text);item.dataset.online=String(p.online);if(!p.online)item.title='Disconnected';names.append(item);}
  if(!attendance.pupils.length)names.append(el('p','Your name will appear here when you join.'));
  roster.append(names);lobby.classList.add('mw-attendance-lobby');lobby.replaceChildren(header,roster);updateLobbyCountdown();
 }
 setInterval(updateLobbyCountdown,250);
 // Reveal has its own layout. Only server-released answers (or local demo answers) are rendered.
 function renderReveal(stage,q,solution){
  const panel=el('section',null,'mw-projected-reveal-question');panel.id='mwProjectedRevealQuestion';
  const question=questionPanel(q);panel.append(question);
  const answer=el('section',null,'mw-projected-reveal-answer');answer.id='mwProjectedRevealAnswer';answer.setAttribute('aria-labelledby','mwProjectedAnswerHeading');
  const heading=el('h2','Correct answer');heading.id='mwProjectedAnswerHeading';
  const displayed=q.correctAnswer||(state.mode==='demo'?model.parts(q).map((p,i)=>(q.partB?'Part '+(i?'B':'A')+': ':'')+model.display(p)).join(' · '):'');
  answer.append(heading,el('p',displayed||'Review the teacher’s explanation.','mw-projected-answer-value'));panel.append(answer);
  stage.append(panel);
  if(solution){
   const working=el('details',null,'mw-reveal-working');working.append(el('summary','Review teaching whiteboard'),solution);
   solution.hidden=false;working.open=model.parts(q).some(p=>p.manualMarking);stage.append(working);
  }
 }
 const previousProjection=renderProjection;renderProjection=function(mode){if(!state.question?.feedbackReleased&&state.projectionView==='pupil'&&$('projectionStage').dataset.projectedPupil==='true')return;delete $('projectionStage').dataset.projectedPupil;stopReplay();const podium=$('mwPodium');previousProjection(mode);const q=state.question,stage=$('projectionStage');if(!q){stage.classList.remove('mw-teaching-projection','mw-show-all-answers','mw-reveal-projection');renderAttendance();return;}const released=q.feedbackReleased===true,teaching=!released&&(state.projectionView==='teaching'||q.explaining);stage.dataset.released=String(released);stage.classList.toggle('mw-teaching-projection',teaching);stage.classList.toggle('mw-reveal-projection',released);stage.dataset.hasImage=String(!!q.image);
  const progress=el('p',null,'mw-projected-progress');progress.id='mwProjectedProgress';$('projectionStage').prepend(progress);
  const timer=el('div',null,'mw-projected-timer');timer.id='mwProjectedTimer';$('projectionStage').prepend(timer);
  if(q.partB){const part=el('section',null,'mw-projected-part-b');part.append(el('h3','Part B'));if(q.partB.type==='mcq')part.append(el('p',q.partB.options.map((v,i)=>String.fromCharCode(65+i)+'. '+v).join('   ')));else part.append(el('p',q.partB.manualMarking?'Write Part B on your working sheet.':'Submit your Part B answer.'));$('projectionStage').append(part);}
  const solution=$('projectionStage').querySelector('.mw-projected-board');if(solution)solution.hidden=false;
  if(released)renderReveal(stage,q,solution);
  const results=el('section');results.id='mwProjectedResults';$('projectionStage').append(results);populateResults(results,classResults?.questionId===q.id?classResults:null);
  if(podium&&!podium.hidden&&released)stage.append(podium);updateDisplay();
 };
 showProjectorReplay=function(message){
  stopReplay();state.projectionView='pupil';if(message.question)state.question=message.question;
  const stage=$('projectionStage');stage.replaceChildren();stage.dataset.projectedPupil='true';stage.classList.remove('mw-teaching-projection','mw-show-all-answers','mw-reveal-projection');
  const canvas=el('canvas');canvas.width=1000;canvas.height=600;canvas.setAttribute('aria-label','Selected pupil’s working');
  if(window.MWProjectedInk){stage.append(canvas);window.MWProjectedInk.attach(canvas,{...message,question:message.question||state.question});}
  else{stage.append(questionPanel(message.question||state.question),el('h2',message.answer||'Not submitted'),canvas);drawCommands(canvas,message.events||[]);}
 };
 function updateDisplay(){const q=state.question,timer=$('mwProjectedTimer'),progress=$('mwProjectedProgress');if(progress)progress.textContent=lessonProgress?lessonProgress.finished+' of '+lessonProgress.total+' questions completed':'';if(!timer)return;timer.hidden=!q||q.ended||q.explaining||q.feedbackReleased;if(!timer.hidden){if(!q.endsAt){timer.textContent='No time limit';return;}const now=q.timerPausedAt||Date.now(),seconds=Math.max(0,Math.ceil((q.endsAt-now)/1000));timer.textContent=(q.timerPausedAt?'Timer paused · ':'Time to answer · ')+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');}}
 setInterval(updateDisplay,1000);
 const old=handle;handle=function(message){if(message.type==='lobbyAttendance'){attendance=message;renderAttendance();return;}if(['question','roomEnded','welcome'].includes(message.type)){attendance=null;resetLobbyCountdown();}if(message.type==='projectQuestion'||message.type==='question'||message.type==='feedbackPolicy'&&message.projectionView&&message.projectionView!=='pupil'||message.type==='roomEnded'){delete $('projectionStage').dataset.projectedPupil;state.projectionView=message.projectionView||'question';}old(message);if(message.type==='lessonProgress'){lessonProgress=message;updateDisplay();}if(message.type==='classResults'){classResults=message;if($('mwProjectedResults')&&message.questionId===state.question?.id)populateResults($('mwProjectedResults'),message);}if(message.type==='projectionAnswersHidden'){classResults=null;if($('mwProjectedResults'))populateResults($('mwProjectedResults'),null);}if(message.type==='question'){classResults=null;renderProjection('forced');}if(message.type==='welcome')renderProjection('forced');if(['feedbackPolicy','feedbackSettings'].includes(message.type)&&message.released){state.projectionView='teaching';delete $('projectionStage').dataset.projectedPupil;renderProjection('forced');}};
 return;
}
if(pupil){
 document.body.classList.add('mw-compact-pupil');let active='',values=[],submitted=false;
 const receipt=el('p',null,'mw-compact-receipt');receipt.id='mwPupilCompactStatus';receipt.setAttribute('role','status');$('studentQuestion').before(receipt);
 const expand=button('Enlarge question',()=>{const expanded=$('studentQuestion').classList.toggle('mw-question-expanded');expand.textContent=expanded?'Compact question':'Enlarge question';});expand.id='mwEnlargeQuestion';$('studentQuestion').after(expand);
 const complex=()=>state.question&&(state.question.partB||state.question.manualMarking);
 const storageKey=()=> 'mw-part-answers:'+state.room+':'+state.question?.id+':'+(state.question?.retryRound||0);
 function save(){try{sessionStorage.setItem(storageKey(),JSON.stringify(values));}catch{}}
 function answers(){const q=state.question;if(!q)return;const key=q.id+':'+(q.retryRound||0);if(active!==key){active=key;submitted=false;try{values=JSON.parse(sessionStorage.getItem(storageKey())||'[]');}catch{values=[];}}
  document.body.dataset.pupilPresentation=q.screenMode==='devices'?'devices':'projector';if(!complex()){delete $('studentAnswerUI').dataset.partsKey;return;}
  const root=$('studentAnswerUI');if(root.dataset.partsKey!==key){root.dataset.partsKey=key;root.replaceChildren();const hidden=el('input');hidden.id='studentFinal';hidden.type='hidden';root.append(hidden);
   for(const [i,p]of model.parts(q).entries()){const wrap=el('div',null,'mw-pupil-part');wrap.append(el('label',q.partB?'Part '+(i?'B':'A'):'Your answer'));if(p.manualMarking){wrap.append(el('p','Write on your working sheet. Your teacher will check it.'));}
    const input=el(p.type==='blank'?'input':'select');input.id='mwPupilPart'+i;input.setAttribute('aria-label',q.partB?'Part '+(i?'B':'A')+' answer':'Your answer');input.maxLength=160;
    if(p.type!=='blank')for(const [value,label]of [['','Choose an answer'],...(p.type==='tf'?[['true','True'],['false','False']]:p.options.map((v,j)=>[String.fromCharCode(65+j),String.fromCharCode(65+j)+'. '+v]))])input.append(new Option(label,value));
    input.value=values[i]||'';input.hidden=p.manualMarking;input.oninput=()=>{values[i]=input.value;$('studentFinal').value=values[0]||'Working sheet';save();};input.onchange=input.oninput;wrap.append(input);root.append(wrap);
   }
  }
  const blocked=submitted||q.explaining||q.feedbackReleased;for(const input of root.querySelectorAll('input,select'))input.disabled=blocked;$('submitAnswer').disabled=blocked;$('submitAnswer').textContent=submitted?'Answer submitted':q.explaining?'Wait for teacher':'Send my answer';
 }
 $('submitAnswer').addEventListener('click',event=>{if(!complex()||event.defaultPrevented)return;event.preventDefault();event.stopImmediatePropagation();const q=state.question;if(submitted||q.explaining||q.feedbackReleased)return;const parts=model.parts(q);values=parts.map((p,i)=>p.manualMarking?'Working sheet':$('mwPupilPart'+i).value.trim());if(parts.some((p,i)=>!p.manualMarking&&!values[i])){toast('Answer each part before submitting.');return;}save();if(state.mode==='live'){send({type:'answer',questionId:q.id,values,value:values[0]});receipt.textContent='Sending your answer…';}else{receipt.textContent='Demo answer submitted.';submitted=true;}},true);
 const previousQuestion=renderStudentQuestion;renderStudentQuestion=function(){previousQuestion();if($('studentAnswerUI'))delete $('studentAnswerUI').dataset.partsKey;answers();};
 const old=handle;handle=function(message){old(message);answers();if(['answerReceipt','feedback'].includes(message.type)&&message.questionId===state.question?.id){submitted=true;if(Array.isArray(message.values)){values=message.values;save();for(let i=0;i<values.length;i++)if($('mwPupilPart'+i))$('mwPupilPart'+i).value=values[i];}answers();receipt.textContent=state.question?.feedbackReleased?'Answer revealed · Follow your teacher.':'Submitted · Wait for your teacher.';}if(['question','welcome'].includes(message.type))receipt.textContent=state.question?.explaining?'Watch your teacher’s explanation on your screen.':submitted?'Submitted · Wait for your teacher.':'Show your thinking. Your teacher can see your working.';if(message.type==='feedbackPolicy')receipt.textContent=message.released?'Answer revealed · Follow your teacher.':message.explaining?'Watch your teacher’s explanation on your screen.':submitted?'Submitted · Wait for your teacher.':'Keep working.';};
 answers();return;
}
// The one primary action follows the classroom state; viewing a panel never sends an action.
function primaryActionFor({mode,room,question,step,finished,complete}){
 if(mode==='archive')return {key:'archive',label:'Saved classroom'};
 if(!room)return {key:'start',label:'Start Class · Project PIN'};
 if(!question||step===0)return {key:'launch',label:'Launch Question'};
 if(finished)return {key:'prepare',label:'Choose Lesson'};
 if(question.feedbackReleased)return complete?{key:'finish',label:'Finish Lesson'}:{key:'next',label:'Next Question'};
 if(step===3)return {key:'reveal',label:'Reveal Answer'};
 if(question.explaining){
  if((question.manualMarking||question.partB?.manualMarking)&&step!==3)return {key:'review',label:'Review Answers'};
  return {key:'reveal',label:'Reveal Answer'};
 }
 return {key:'teach',label:'Teach & Explain'};
}
// View navigation is separate from the single action.
document.body.classList.add('mw-five-step-teacher');
const controls=$('mwLessonControls'),oldList=controls.querySelector('ol'),steps=el('div',null,'mw-five-tabs');steps.setAttribute('role','group');steps.setAttribute('aria-label','Lesson steps');oldList.replaceWith(steps);
const actionBar=el('div',null,'mw-single-action-bar');const actionCopy=el('div',null,'mw-single-action-copy');const actionCaption=el('span','CLASSROOM CONTROL');const progress=el('p',null,'mw-five-progress');progress.id='mwFiveProgress';progress.setAttribute('role','status');actionCopy.append(actionCaption,progress);if($('mwRoomAvailability'))actionCopy.append($('mwRoomAvailability'));const mainAction=button('Start Class · Project PIN',()=>runPrimary());mainAction.id='mwPrimaryTeachingAction';mainAction.className='primary';const actionButtons=el('div',null,'mw-primary-action-buttons');actionButtons.append(mainAction);actionBar.append(actionCopy,actionButtons);controls.prepend(actionBar);const host=el('div');host.id='mwStepPanels';controls.after(host);
const labels=['Prepare & join','Pupils answer','Teach & explain','Results'],panels=[];
for(let i=0;i<labels.length;i++){const panel=el('section',null,'mw-step-panel');panel.id='mwStepPanel'+i;panel.setAttribute('aria-label',labels[i]);panel.hidden=i!==0;panels.push(panel);host.append(panel);const b=button((i+1)+'. '+labels[i],()=>{if(i===2)teachAnytime();else openStep(i);});b.id='mwStepButton'+i;b.setAttribute('aria-controls',panel.id);b.setAttribute('aria-expanded',String(i===0));steps.append(b);}
const move=(id,target)=>{if($(id))target.append($(id));};
for(const id of ['mwLessonLibrary','mwQuestionTray','mwLessonCard'])move(id,panels[0]);
// Retain the original connection controls for existing event handlers, but remove the redundant card from the teacher workspace.
const room=$('mwRoomCard');room.hidden=true;room.style.setProperty('display','none','important');
// Empty target keeps the familiar manual-start workflow. A target is scoped to this room.
let attendance=null,pendingTarget=undefined,targetAwaiting=false,autoAttempted=false,autoTimer=null,autoCountdownRoom='',autoCountdownTarget=null;
const targetSection=el('section',null,'mw-lobby-target');targetSection.id='mwLobbyTargetSection';
const targetLabel=el('label','Number of pupils participating');targetLabel.htmlFor='mwLobbyTarget';
const targetInput=el('input');targetInput.id='mwLobbyTarget';targetInput.type='number';targetInput.min='1';targetInput.max='45';targetInput.step='1';targetInput.inputMode='numeric';targetInput.placeholder='1–45';targetInput.setAttribute('aria-describedby','mwLobbyTargetHelp');
const targetHelp=el('p','Before starting, enter the number of pupils for automatic start when everyone joins. You can also start manually.');targetHelp.id='mwLobbyTargetHelp';
targetSection.append(targetLabel,targetInput,targetHelp);actionBar.after(targetSection);
function readTarget(){if(targetInput.validity?.badInput)return undefined;if(!targetInput.value.trim())return null;const n=Number(targetInput.value);return Number.isInteger(n)&&n>=1&&n<=45?n:undefined;}
function isLobby(){return state.mode==='live'&&!!state.room&&!state.question;}
function setTarget(){const n=readTarget();if(n===undefined){targetInput.reportValidity();return false;}cancelAutoStart();pendingTarget=n;targetAwaiting=true;autoAttempted=false;if(isLobby()&&state.ws?.readyState===1)send({type:'setLobbyTarget',target:n});return true;}
targetInput.addEventListener('change',()=>{if(isLobby())setTarget();updatePrimary();});
function startClass(){if(state.mode==='archive')return toast('Leave the saved session first.');if(!setTarget())return;window.MWLessonDisplay.prepareLobby();if(state.mode!=='live'||!state.room)$('createRoom').click();}
// Attendance reminder before starting a new class with no pupil count.
function confirmClassSize(){
 const count=readTarget();
 if(count===undefined){targetInput.reportValidity();targetInput.focus();return;}
 if(count!==null){startClass();return;}
 if(typeof HTMLDialogElement==='undefined'||typeof HTMLDialogElement.prototype.showModal!=='function'){
  if(window.confirm('No pupil count entered. Start manually? Choose Cancel to enter the number of pupils (1–45).'))startClass();else targetInput.focus();
  return;
 }
 let dialog=$('mwClassSizeReminder');
 if(dialog?.open)return;
 if(!dialog){
  dialog=el('dialog');dialog.id='mwClassSizeReminder';dialog.setAttribute('aria-labelledby','mwClassSizeHeading');dialog.setAttribute('aria-describedby','mwClassSizeHelp');
  const form=el('form'),heading=el('h2','How many pupils are joining?');heading.id='mwClassSizeHeading';
  const help=el('p','Enter the number of pupils taking part. The lesson will start automatically 3 seconds after everyone joins.');help.id='mwClassSizeHelp';
  const label=el('label','Number of pupils (1–45)');label.htmlFor='mwClassSizeCount';
  const input=el('input');input.id='mwClassSizeCount';input.type='number';input.min='1';input.max='45';input.step='1';input.inputMode='numeric';input.placeholder='e.g. 40';input.required=true;input.autofocus=true;
  const actions=el('div',null,'mw-class-size-actions');
  const start=el('button','Start class · Project PIN');start.type='submit';start.className='primary';
  const manual=button('Start manually instead',()=>{dialog.close();targetInput.value='';startClass();});
  const cancel=button('Cancel',()=>dialog.close());
  actions.append(start,manual,cancel);form.append(heading,help,label,input,actions);dialog.append(form);document.body.append(dialog);
  form.addEventListener('submit',event=>{event.preventDefault();if(!input.reportValidity())return;targetInput.value=input.value;dialog.close();startClass();});
  const style=el('style');style.textContent='#mwClassSizeReminder{width:min(440px,calc(100% - 32px));max-width:100%;padding:22px;border:1px solid #b9cddd;border-radius:16px;background:white;color:#17324d;box-shadow:0 16px 60px #17324d38}#mwClassSizeReminder::backdrop{background:#102b4566}#mwClassSizeReminder form{display:grid;gap:12px;margin:0}#mwClassSizeReminder h2{font-size:21px;margin:0}#mwClassSizeReminder p{font-size:14px;line-height:1.5;margin:0;color:#456078}#mwClassSizeReminder label{font-weight:700;font-size:14px}#mwClassSizeReminder input{width:100%;min-height:44px;font-size:19px;padding:8px 12px;border:1px solid #9bb6cc;border-radius:8px}#mwClassSizeReminder .mw-class-size-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px}#mwClassSizeReminder .mw-class-size-actions button:first-child{grid-column:1/-1}#mwClassSizeReminder button{min-height:42px}';document.head.append(style);
 }
 const input=$('mwClassSizeCount');input.value='';dialog.showModal();input.focus();
}
function cancelAutoStart(){if(autoTimer!==null)clearTimeout(autoTimer);autoTimer=null;autoCountdownRoom='';autoCountdownTarget=null;}
function readyToAutoStart(){return !autoAttempted&&!targetAwaiting&&isLobby()&&!!attendance?.target&&attendance.joined>=attendance.target&&readTarget()===attendance.target&&state.ws?.readyState===1&&!$('mwLiveLaunch').disabled;}
function considerAutoStart(){
 if(!readyToAutoStart()){cancelAutoStart();return;}
 if(autoTimer!==null&&autoCountdownRoom===state.room&&autoCountdownTarget===attendance.target)return;
 cancelAutoStart();autoCountdownRoom=state.room;autoCountdownTarget=attendance.target;
 autoTimer=setTimeout(()=>{autoTimer=null;if(!readyToAutoStart()||state.room!==autoCountdownRoom||attendance.target!==autoCountdownTarget){cancelAutoStart();return;}autoAttempted=true;cancelAutoStart();$('mwLiveLaunch').click();},3000);
}
function applyAttendance(message){
 if(!isLobby())return;
 attendance=message;
 if(pendingTarget!==undefined){if(message.target!==pendingTarget){send({type:'setLobbyTarget',target:pendingTarget});return;}pendingTarget=undefined;targetAwaiting=false;}else{if(document.activeElement!==targetInput)targetInput.value=String(message.target??'');targetAwaiting=false;}
 update();
}

const joinStrip=el('section',null,'mw-class-join-strip');joinStrip.id='mwClassJoinInfo';joinStrip.hidden=true;joinStrip.setAttribute('aria-label','Live class joining code');const joinText=el('div');joinText.append(el('span','LIVE CLASS PIN'));const pin=el('strong');pin.id='mwActiveClassPin';const joiningCount=el('p','Pupils enter this code to join your class.');joinText.append(pin,joiningCount);const joinActions=el('div');joinActions.append(button('Copy PIN',()=>$('copyPin').click()),button('Copy pupil link',()=>$('ccPupilLinkBtn').click()));joinStrip.append(joinText,joinActions);controls.after(joinStrip);

const monitor=$('mwMonitor'),inspect=$('mwInspect');panels[1].append(monitor,inspect);move('mwTeacherSettings',panels[1]);
const teachGrid=el('div',null,'mw-teach-live-grid');panels[2].append(teachGrid);move('mwSolutionPanel',teachGrid);
const monitorHint=el('p','Watch pupils’ working live. Select a pupil for private feedback.');panels[1].prepend(monitorHint);
// Read the launched classroom question, independently of the selected preparation card.
const currentQuestion=el('section',null,'card mw-current-question');currentQuestion.id='mwCurrentQuestion';currentQuestion.setAttribute('aria-labelledby','mwCurrentQuestionHeading');
const currentHead=el('div',null,'mw-current-question-head'),currentTitle=el('div');currentTitle.append(el('h2','Current question'));currentTitle.firstChild.id='mwCurrentQuestionHeading';const currentNumber=el('p');currentNumber.id='mwCurrentQuestionNumber';currentTitle.append(currentNumber);
const enlarge=button('Enlarge question',()=>{renderCurrentContent(enlargedBody,state.question);currentDialog.showModal();});enlarge.id='mwEnlargeCurrentQuestion';currentHead.append(currentTitle,enlarge);
const currentBody=el('div',null,'mw-current-question-body');currentBody.id='mwCurrentQuestionBody';currentQuestion.append(currentHead,currentBody);monitorHint.before(currentQuestion);
const currentDialog=el('dialog',null,'mw-dialog mw-current-question-dialog');currentDialog.id='mwCurrentQuestionDialog';currentDialog.setAttribute('aria-labelledby','mwCurrentQuestionDialogHeading');const dialogHead=el('div',null,'mw-dialog-head');const enlargedHeading=el('h2','Current question');enlargedHeading.id='mwCurrentQuestionDialogHeading';dialogHead.append(enlargedHeading,button('Close',()=>currentDialog.close()));const enlargedBody=el('div',null,'mw-current-question-body');currentDialog.append(dialogHead,enlargedBody);document.body.append(currentDialog);
function renderCurrentContent(root,q){
 root.replaceChildren();if(!q){root.append(el('p','Launch a question to see it here.'));return;}
 root.dataset.hasImage=String(!!q.image);const copy=el('div',null,'mw-current-question-copy');copy.append(el('p',q.prompt||'Look at the question image.','mw-current-question-prompt'));
 for(const [i,part]of model.parts(q).entries()){
  const group=el('section',null,'mw-current-question-part');if(q.partB)group.append(el('h3','Part '+(i?'B':'A')));group.append(el('strong',part.manualMarking?'Written / teacher-marked':part.type==='mcq'?'Multiple choice (MCQ)':part.type==='tf'?'True or false':'Fill in the blank / short answer','mw-answer-form-badge'));
  if(part.manualMarking)group.append(el('p','Teacher checks the written answer.','mw-current-answer-type'));
  else if(part.type==='mcq'){const list=el('ul');list.setAttribute('aria-label','Answer choices shown to pupils');for(const [j,option]of part.options.entries())list.append(el('li',String.fromCharCode(65+j)+'. '+option));group.append(list);}
  else group.append(el('p',part.type==='tf'?'Pupils select True or False.':'Pupils type their answer in a text box.','mw-current-answer-type'));
  copy.append(group);
 }
 root.append(copy);if(q.image){const image=new Image();image.src=q.image;image.alt='Current question image';root.append(image);}
}
let displayedQuestion;
function updateCurrentQuestion(){const q=state.question;if(displayedQuestion===q)return;displayedQuestion=q;currentNumber.textContent=q?'Question '+q.number+' · Launched to your class':'Waiting for a question';enlarge.disabled=!q;renderCurrentContent(currentBody,q);if(currentDialog.open){enlargedHeading.textContent=q?'Current question · Question '+q.number:'Current question';renderCurrentContent(enlargedBody,q);}}


const advanced=el('details');advanced.className='mw-step-advanced';advanced.append(el('summary','Advanced options · show pupil’s method'));const methods=controls.querySelector('.mw-method-options');if(methods)advanced.append(methods);if($('mwSolutionProject'))advanced.append($('mwSolutionProject'));panels[2].append(advanced);
// One visible selected-pupil action, shared by both teaching steps.
const pupilProjectionBar=el('div',null,'mw-pupil-projection-bar');pupilProjectionBar.id='mwPupilProjectionBar';pupilProjectionBar.hidden=true;const pupilProject=$('projectReplay')||button('Project pupil’s work',()=>{});pupilProject.id='projectReplay';pupilProject.className='';pupilProject.textContent='Project pupil’s work';pupilProject.onclick=()=>togglePupilProjection();const projectionHint=el('small','Select a pupil to project their work.');projectionHint.id='mwProjectionHint';pupilProject.setAttribute('aria-describedby',projectionHint.id);pupilProjectionBar.append(pupilProject,projectionHint);const messagePupil=button('✉ Message pupil',()=>$('ccChatQuickOpen')?.click());messagePupil.id='mwMessageSelectedPupil';pupilProjectionBar.append(messagePupil);steps.after(pupilProjectionBar);
if(methods){for(const b of methods.querySelectorAll('button'))if(b.textContent.includes('Show pupil’s method')){b.hidden=true;b.style.setProperty('display','none','important');}}
let projectedFrom=null;
function teachAnytime(){
 if(projectedFrom!==null){projectedFrom=null;window.MWProjectedInk?.close();}
 openStep(2);
 if(!state.question||actionWait||$('mwFlowExplain').disabled)return;
 if(state.question.explaining)window.MWLessonDisplay?.restoreProjection('teaching');
 if(state.mode==='live'){actionWait='teach';waitTimer=setTimeout(()=>{clearActionWait();updatePrimary();},8000);}
 $('mwFlowExplain').click();updatePrimary();
}
function projectPupilNow(id){
 if(!state.question||!state.pupils.has(id)){toast('Select a pupil with an active question first.');return;}if(!(state.mode==='demo'||state.mode==='live'&&state.ws?.readyState===1)){toast('Reconnect to your classroom before projecting pupil work.');return;}
 const origin=projectedFrom??step;
 if(projectedFrom!==null){window.MWProjectedInk?.close();projectedFrom=null;}
 selectPupil(id);
 if(step===1){focusId=id;syncPupilWorkspace();}
 if(![1,2].includes(step))openStep(state.question.explaining?2:1);
 if(window.MWLessonDisplay.projectPupil()){projectedFrom=origin;window.MWProjectedInk?.open();updatePrimary();}else toast('Unable to open pupil projection. Try the projector shortcut, then Project again.');
}
window.MWProjectPupilNow=projectPupilNow;
function togglePupilProjection(){if(projectedFrom!==null){closePupilProjection();return;}projectPupilNow(state.selected);}
function closePupilProjection(){if(projectedFrom===null)return;const target=projectedFrom;projectedFrom=null;window.MWProjectedInk?.close();window.MWLessonDisplay.restoreProjection(state.question?.explaining||state.question?.feedbackReleased||target===2?'teaching':'question');openStep(target);}
window.addEventListener('mwClosePupilProjection',closePupilProjection);
// Keep the complete live teaching surface in view; pupil responses are a separate scroll region.
const liveQuestionPane=el('div',null,'mw-live-question-pane');
const liveAnswerPane=el('aside',null,'mw-live-answer-pane');liveAnswerPane.id='mwLiveAnswerPane';liveAnswerPane.setAttribute('aria-label','Pupil answers and selected working');
currentQuestion.before(liveQuestionPane);liveQuestionPane.append(currentQuestion);monitorHint.remove();
if(monitor.querySelector('.reportrow'))$('pupilGrid').before(monitor.querySelector('.reportrow'));
if(monitor.querySelector('.legend'))$('pupilGrid').before(monitor.querySelector('.legend'));
// One workspace per pupil: preview grid OR the original editable working board and chat.
const pupilGrid=$('pupilGrid'),chatPanel=$('ccPrivateTeacher'),working=inspect.querySelector('.workingPanel'),chatColumn=working.querySelector('.sidePanel');
const focusHeader=el('div',null,'mw-pupil-focus-header');
const inspectBack=button('← Back to Pupils’ Answers',()=>{focusId=null;syncPupilWorkspace();liveAnswerPane.scrollTop=0;});inspectBack.id='mwInspectBack';inspectBack.style.cssText='font-size:18px!important;font-weight:800;min-height:48px;padding:10px 18px;border-radius:9px';
const focusName=el('h2','Pupil working');focusName.id='mwFocusName';focusName.style.cssText='background:#ffeb80!important;color:#332600!important;border:2px solid #d6a900;border-radius:9px;padding:8px 16px';
const focusSignal=el('span','Waiting','mw-pupil-signal');
const focusAnswer=el('p',null,'mw-focus-answer');
focusAnswer.hidden=true;
focusHeader.append(inspectBack,focusName,focusSignal,focusAnswer);inspect.prepend(focusHeader);
const caption=working.querySelector('.boardCaption');if(caption)caption.textContent='Live pupil working';
if(chatPanel)chatColumn.prepend(chatPanel);
const openSelected=button('Open selected pupil',()=>showPupilWorkspace(state.selected));openSelected.id='mwOpenSelectedPupil';openSelected.disabled=true;
$('ccFocusDashboardBar')?.append(openSelected);
const signalKey=el('div',null,'mw-pupil-signal-key');signalKey.append(el('strong','Outline:'),...['red:Needs help / incorrect','orange:Not sure','green:Understands / correct'].map(item=>{const [color,label]=item.split(':');const span=el('span',label,'mw-pupil-signal');span.dataset.mwSignal=color;return span;}),el('small','Compact: double-click a pupil to open their work, or select and press Open.'));
pupilGrid.before(signalKey);
let focusId=null,lastAutoSingle=null;
// Help takes priority over uncertainty, and incorrect answers are red even if confidence is high.
function pupilSignal(p){
 if(!p)return {color:'neutral',label:'Waiting'};
 const labels=[];
 if(p.helpNeeded||p.confidence==='help')labels.push('Needs help');
 else if(p.confidence==='unsure')labels.push('Not sure');
 else if(p.confidence==='confident')labels.push('I understand');
 if(p.correct===true)labels.push('Correct');
 else if(p.correct===false)labels.push('Incorrect');
 const color=p.helpNeeded||p.confidence==='help'||p.correct===false?'red':p.confidence==='unsure'?'orange':p.correct===true||p.confidence==='confident'?'green':'neutral';
 return {color,label:labels.join(' · ')||'Waiting'};
}
function syncPupilWorkspace(){
 const singlePupil=step===2&&state.pupils.size===1;
 if(singlePupil&&!state.pupils.has(state.selected)){
  selectPupil(state.pupils.keys().next().value);
  return;
 }
 const p=state.pupils.get(state.selected),signal=pupilSignal(p);
 liveAnswerPane.toggleAttribute('data-single-pupil',singlePupil);
 const q=state.question;
 const showAnswer=singlePupil&&q&&model.parts(q).some(part=>!part.manualMarking);
 focusAnswer.hidden=!showAnswer;
 const answer=showAnswer?'Answer: '+model.responseSummary(q,p):'';
 if(focusAnswer.textContent!==answer)focusAnswer.textContent=answer;
 inspect.dataset.mwSignal=signal.color;focusSignal.dataset.mwSignal=signal.color;focusSignal.textContent=signal.label;
 focusName.textContent=p?p.name:'Pupil working';openSelected.disabled=!p;
 if(focusId&&!state.pupils.has(focusId))focusId=null;
 const focused=step===1&&!!focusId&&focusId===state.selected;
 liveAnswerPane.dataset.pupilFocus=String(focused);
 if(focused||singlePupil){
  if(pupilProject.parentElement!==focusHeader)focusHeader.insertBefore(pupilProject,focusSignal);
 }else if(pupilProject.parentElement!==pupilProjectionBar)pupilProjectionBar.prepend(pupilProject);
 window.MWPupilDashboard?.refresh();
}
function showPupilWorkspace(id,{message=false}={}){
 if(!state.pupils.has(id))return;
 focusId=id;if(state.selected!==id)selectPupil(id);
 if(step!==1)openStep(1);
 syncPupilWorkspace();liveAnswerPane.scrollTop=0;
 if(message)window.MWPupilDashboard?.openChat(id);
}
function maybeFocusSingle(){
 if(step!==1)return;
 if(state.pupils.size!==1){lastAutoSingle=null;return;}
 const id=state.pupils.keys().next().value,key=(state.room||'')+':'+(state.question?.id||'')+':'+id;
 if(lastAutoSingle===key)return;
 lastAutoSingle=key;showPupilWorkspace(id);
}
const quickChat=$('ccChatQuickOpen');
if(quickChat)quickChat.onclick=()=>{if(state.pupils.has(state.selected))window.MWPupilDashboard?.openChat(state.selected);else toast('Select a pupil first.');};
messagePupil.onclick=()=>{if(state.pupils.has(state.selected))window.MWPupilDashboard?.openChat(state.selected);};

const fitToggle=button('Hide pupil answers',()=>{const hide=document.body.dataset.hidePupilAnswers!=='true';document.body.dataset.hidePupilAnswers=String(hide);fitToggle.textContent=hide?'Show pupil answers':'Hide pupil answers';fitToggle.setAttribute('aria-expanded',String(!hide));updatePrimary();});fitToggle.id='mwFitPupilToggle';fitToggle.setAttribute('aria-controls',liveAnswerPane.id);fitToggle.setAttribute('aria-expanded','true');fitToggle.hidden=true;actionButtons.append(fitToggle);
const liveOptions=el('dialog',null,'mw-dialog mw-fit-options');liveOptions.id='mwFitOptions';const optionsHeading=el('div',null,'mw-dialog-head');optionsHeading.append(el('h2','Teaching options'),button('Close',()=>liveOptions.close()));advanced.open=true;liveOptions.append(optionsHeading,advanced,$('mwTeacherSettings'));
// Advanced monitoring controls remain reachable without filling the response area.
const monitoringOptions=el('details');monitoringOptions.className='mw-step-advanced';monitoringOptions.append(el('summary','Pupil monitoring settings'));for(const item of [$('ccPrivateGlobalControls'),monitor.querySelector('.mw-insights-details')])if(item)monitoringOptions.append(item);liveOptions.append(monitoringOptions);document.body.append(liveOptions);
const optionsToggle=button('Options',()=>liveOptions.showModal());optionsToggle.id='mwFitOptionsToggle';optionsToggle.hidden=true;actionButtons.append(optionsToggle);
const supportButton=button('Pupil support',()=>{openStep(state.question?.explaining?2:1);document.body.dataset.hidePupilAnswers='false';fitToggle.textContent='Hide pupil answers';fitToggle.setAttribute('aria-expanded','true');fitLive();updatePrimary();});supportButton.id='mwAnytimePupilSupport';actionButtons.append(supportButton);
const fitMedia=matchMedia('(min-width: 880px) and (min-height: 540px)');
let fitFrame=0;
function fitLive(){cancelAnimationFrame(fitFrame);fitFrame=requestAnimationFrame(()=>{if(![1,2].includes(step)||!fitMedia.matches)return;const panel=panels[step];const top=panel.getBoundingClientRect().top+window.scrollY;const available=Math.floor(window.innerHeight-top-8);panel.style.setProperty('--mw-live-height',Math.max(260,available)+'px');});}
window.addEventListener('resize',fitLive);fitMedia.addEventListener('change',fitLive);
if(window.ResizeObserver){const sizing=new ResizeObserver(fitLive);for(const node of [$('appHeader'),controls,joinStrip])if(node)sizing.observe(node);}
// Compact single click selects; double-click or Enter opens. Larger previews open on one click.
let priorTileClick=null;
pupilGrid.addEventListener('click',event=>{
 const tile=event.target.closest('button[data-cc-pupil]');if(!tile||pupilGrid.classList.contains('cc-seat-arranging'))return;
 const id=tile.dataset.ccPupil;
 if(step===1){
  const compact=!pupilGrid.classList.contains('cc-large-previews'),now=Date.now(),repeated=priorTileClick?.id===id&&now-priorTileClick.at<650;
  priorTileClick={id,at:now};if(!compact||event.detail===0||repeated){event.preventDefault();event.stopImmediatePropagation();priorTileClick=null;showPupilWorkspace(id);}
 }else if(fitMedia.matches&&step===2)requestAnimationFrame(()=>{liveAnswerPane.scrollTop+=inspect.getBoundingClientRect().top-liveAnswerPane.getBoundingClientRect().top;});
},true);
pupilGrid.addEventListener('dblclick',event=>{const tile=event.target.closest('button[data-cc-pupil]');if(step===1&&tile&&!pupilGrid.classList.contains('cc-seat-arranging')){event.preventDefault();event.stopImmediatePropagation();showPupilWorkspace(tile.dataset.ccPupil);}},true);
const grading=el('section');grading.id='mwManualReview';grading.append(el('h2','Review pupils’ answers'),el('p','Automatic marks can be corrected. For handwriting, inspect the working and tick each answer. Pending teacher marks must be checked before release.'));const reviewList=el('div');reviewList.id='mwReviewList';grading.append(reviewList);panels[3].append(grading);

// The sticky classroom action is the sole reveal control. Keep legacy nodes for their existing handlers.
const legacyFeedback=$('ccFeedbackLive');legacyFeedback.hidden=true;legacyFeedback.style.setProperty('display','none','important');
const resume=$('mwContinue');if(resume){resume.hidden=true;resume.textContent='Let pupils continue';const resumeAction=resume.onclick;resume.onclick=()=>{resumeAction?.call(resume);openStep(1);};teachGrid.before(resume);}
const revealed=el('section',null,'mw-revealed-answer');revealed.id='mwRevealedAnswer';revealed.hidden=true;revealed.setAttribute('aria-live','polite');revealed.append(el('h2','Answer revealed'));const answerText=el('p');revealed.append(answerText);panels[3].prepend(revealed);
const results=el('section');results.id='mwTeacherResults';grading.before(results);
const projectAll=button('Project all pupils’ answers with names',()=>{const q=state.question;if(!q?.feedbackReleased||state.mode!=='live')return;send({type:'projectAllAnswers',questionId:q.id,enabled:!q.projectAllAnswers});});projectAll.id='mwProjectAllAnswers';projectAll.hidden=true;projectAll.setAttribute('aria-pressed','false');revealed.after(projectAll);
const cumulative=el('section');cumulative.id='mwCumulativePodium';panels[3].append(cumulative);
const earlyFinish=button('Finish lesson early',finishLesson);earlyFinish.id='mwFinishEarly';earlyFinish.hidden=true;panels[3].append(earlyFinish);
// Preserve legacy navigation handlers, but hide the duplicate controls and progress.
const legacyNav=el('div');legacyNav.hidden=true;legacyNav.id='mwHiddenLessonNav';$('mwLessonCard').append(legacyNav);
for(const id of ['mwPreviousPrepared','mwNextPrepared'])move(id,legacyNav);
const projectorShortcut=$('mwLaunchProjector');
const reopenProjector=projectorShortcut.onclick;
projectorShortcut.onclick=()=>{if(state.room&&!state.question)window.MWLessonDisplay.prepareLobby(true);else reopenProjector?.call(projectorShortcut);};
projectorShortcut.setAttribute('aria-label','Open projector');projectorShortcut.title='Open projector';
projectorShortcut.innerHTML='<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M12 17v3m-4 0h8"/></svg>';
if(window.MWLessonDisplay?.useInlineProjection()){projectorShortcut.textContent='Projection preview';projectorShortcut.classList.add('mw-inline-projector');projectorShortcut.setAttribute('aria-label','Open projection preview');projectorShortcut.title='Open projection preview';}
actionButtons.append(projectorShortcut);
const duplicateProgress=$('mwPodiumProgress')?.querySelector('span');if(duplicateProgress)duplicateProgress.hidden=true;$('mwLessonCard').querySelector('.mw-overview-help').textContent='Tap any question to edit it, then choose Launch this question when ready.';
$('mwLiveLaunch').hidden=true; // Existing launch action remains available to the main button and editor.
function finishLesson(){if(state.mode==='live'){if(window.MWResponseReports)window.MWResponseReports.beforeClose(()=>send({type:'finishLesson'})).then(ok=>{if(!ok){clearActionWait();updatePrimary();}});else send({type:'finishLesson'});}else{teacherFinished=true;openStep(3);$('mwShowPodium').click();}updatePrimary();}
let actionWait='',waitTimer=0,demoComplete=false;
function currentAction(){
 return primaryActionFor({mode:state.mode,room:state.room,question:state.question,step,finished:teacherFinished,complete:state.mode==='demo'?demoComplete:lessonProgress?.complete===true});
}
function updatePrimary(){
 const action=currentAction(),connected=state.mode==='demo'||state.mode==='live'&&state.ws?.readyState===1;
 const source={launch:'mwLiveLaunch',teach:'mwFlowExplain',reveal:'mwFlowReveal',next:'mwFlowNext'}[action.key];
 const disabled=action.key==='archive'||!!actionWait||(action.key==='start'?$('createRoom').disabled:action.key==='prepare'?false:action.key==='launch'?!!$('mwLiveLaunch').disabled:!connected||!!(source&&$(source)?.disabled));
 targetSection.hidden=!!state.question||state.mode==='archive'||state.mode==='demo';targetInput.disabled=!!state.room&&!isLobby();considerAutoStart();const targetHint=autoTimer!==null?'Everyone is ready! The lesson starts after 3 seconds.':isLobby()&&attendance?.target&&attendance.joined>=attendance.target&&$('mwLiveLaunch').disabled&&!autoAttempted?'Everyone is ready. Select a ready question to launch the lesson.':'Before starting, enter the number of pupils for automatic start when everyone joins. You can also start manually.';if(targetHelp.textContent!==targetHint)targetHelp.textContent=targetHint;
 const launchLabel=$('mwLiveLaunch').textContent;const label=actionWait?'Please wait…':action.key==='launch'&&/Connecting|Launching/.test(launchLabel)?launchLabel:action.key==='start'&&window.MWLessonDisplay?.useInlineProjection()?'Start Class':action.key==='launch'&&isLobby()?'Start lesson now':action.label;if(mainAction.textContent!==label)mainAction.textContent=label;
 mainAction.disabled=disabled;mainAction.dataset.action=action.key;
 const hasSelection=!!state.question&&state.pupils.has(state.selected)&&connected;
 supportButton.hidden=!connected||!state.pupils.size||[1,2].includes(step)&&document.body.dataset.hidePupilAnswers!=='true';
 for(const b of $('pupilGrid')?.querySelectorAll('.mw-pupil-project-button')||[])b.disabled=!connected||!state.question;
 pupilProjectionBar.hidden=projectedFrom===null&&![1,2].includes(step);pupilProject.textContent=projectedFrom!==null?'Close pupil’s work':'Project pupil’s work';pupilProject.disabled=!connected||projectedFrom===null&&!hasSelection;messagePupil.disabled=!connected||!state.pupils.has(state.selected);
 projectionHint.hidden=projectedFrom!==null||hasSelection;projectionHint.textContent=!state.question?'Launch a question, then select a pupil.':!connected?'Reconnect to your class to project work.':'Select a pupil below to enable this button.';
 projectorShortcut.hidden=!state.room&&!state.question;
 earlyFinish.hidden=!connected||!state.question?.feedbackReleased||teacherFinished||action.key==='finish';earlyFinish.disabled=earlyFinish.hidden||!!actionWait;
 if(resume){resume.hidden=!(connected&&state.mode==='live'&&state.question?.explaining&&!state.question?.feedbackReleased);resume.disabled=resume.hidden||!!actionWait;}
 const q=state.question;revealed.hidden=!q?.feedbackReleased;
 const display=q?.feedbackReleased?(q.correctAnswer||(state.mode==='demo'&&model.display?model.parts(q).map((p,i)=>(q.partB?'Part '+(i?'B':'A')+': ':'')+model.display(p)).join(' · '):'')||'Results have been revealed to pupils.'):'';
 if(answerText.textContent!==display)answerText.textContent=display;
}
function clearActionWait(){if(waitTimer)clearTimeout(waitTimer);waitTimer=0;actionWait='';}
function runPrimary(){
 const action=currentAction();if(mainAction.disabled)return;
 if(state.mode==='live'&&['teach','reveal','finish','next'].includes(action.key)){actionWait=action.key;waitTimer=setTimeout(()=>{clearActionWait();updatePrimary();},8000);updatePrimary();}
 switch(action.key){
  case 'start':confirmClassSize();break;
  case 'launch':autoAttempted=true;cancelAutoStart();$('mwLiveLaunch').click();break;
  case 'teach':$('mwFlowExplain').click();break;
  case 'review':openStep(3);break;
  case 'reveal':$('mwFlowReveal').click();if(state.mode==='demo'){window.MWLessonDisplay?.restoreProjection('teaching');openStep(3);}break;
  case 'next':$('mwFlowNext').click();if(step===0)clearActionWait();break;
  case 'finish':finishLesson();break;
  case 'prepare':openStep(0);break;
 }
 updatePrimary();
}
// Preparation selections and reconnects can change the underlying buttons without a new question.
const actionObserver=new MutationObserver(updatePrimary);
for(const id of ['createRoom','mwLiveLaunch','mwFlowExplain','mwFlowReveal','mwFlowNext','mwFlowPrimary'])if($(id))actionObserver.observe($(id),{attributes:true,attributeFilter:['disabled'],childList:true});
window.addEventListener('mwTeacherClassReady',updatePrimary);
window.addEventListener('mwPreparedLaunch',updatePrimary);
$('demoRoom').addEventListener('click',()=>queueMicrotask(()=>{lessonProgress=null;teacherFinished=false;demoComplete=false;clearActionWait();openStep(0);}));

$('mwFlowNext').onclick=()=>{if(window.MWQuestionStudio.launchNext())openStep(1);else openStep(0);};
const gradeSelected=el('section');gradeSelected.id='mwSelectedMarking';working.firstElementChild.append(gradeSelected);
function renderAnswerTile(p,tile){
 const q=state.question;if(!q){tile.querySelector('.mw-tile-responses')?.remove();const thumb=tile.querySelector('.cc-ink-thumb');if(thumb)thumb.hidden=false;return;}const defs=model.parts(q);
 const canvas=tile.querySelector('.cc-ink-thumb');if(canvas)canvas.hidden=false;
 let region=tile.querySelector('.mw-tile-responses');if(!region){region=el('div',null,'mw-tile-responses');tile.firstElementChild.after(region);}
 const original=tile.getAttribute('aria-label')||p.name;tile.setAttribute('aria-label',original.split('. Answer:')[0]+'. Answer: '+model.responseSummary(q,p));
 const signature=JSON.stringify([q.id,q.retryRound,p.answer,p.parts,p.worked,defs]);if(region.dataset.signature===signature)return;region.dataset.signature=signature;region.replaceChildren();
 defs.forEach((part,i)=>{const group=el('div',null,'mw-tile-response');group.dataset.kind=part.manualMarking?'writing':part.type;
 const label=(defs.length>1?'Part '+(i?'B':'A')+' · ':'')+model.responseType(part);
 const value=p.parts?.[i]?.value??(i===0?p.answer:'');group.append(el('span',label,'mw-answer-format'));
 if(!part.manualMarking){const answer=model.responseDisplay(part,value);group.append(el('strong',answer,'mw-answer-value'));}else group.append(el('span',p.worked?'Live written work below':'Waiting for writing','mw-answer-value'));
 region.append(group);});
}
if(typeof renderGrid==='function'){const priorGrid=renderGrid;renderGrid=function(){priorGrid();for(const tile of $('pupilGrid')?.querySelectorAll('button[data-cc-pupil]')||[]){const p=state.pupils.get(tile.dataset.ccPupil);if(p){renderAnswerTile(p,tile);const signal=pupilSignal(p);tile.dataset.mwSignal=signal.color;tile.parentElement.dataset.mwSignal=signal.color;const projectButton=tile.parentElement.querySelector('.mw-pupil-project-button');if(projectButton)projectButton.textContent='Project';tile.title=p.name+' · '+signal.label;let badge=tile.querySelector('.mw-pupil-signal');if(!badge){badge=el('span',null,'mw-pupil-signal');tile.lastElementChild.before(badge);}badge.dataset.mwSignal=signal.color;badge.textContent=signal.label;tile.setAttribute('aria-label',p.name+' · '+signal.label+' · '+(state.question?model.responseSummary(state.question,p):'Select pupil'));}}syncPupilWorkspace();};}
let opening=false,markingSignature='';
function openStep(index){if(opening)return;opening=true;step=index;document.body.dataset.lessonStep=String(index);for(let i=0;i<labels.length;i++){panels[i].hidden=i!==index;$('mwStepButton'+i).setAttribute('aria-expanded',String(i===index));}
 if(index===2){teachGrid.append(liveAnswerPane);liveAnswerPane.append(monitor,inspect);window.MWClassroomUI?.refreshTeaching();}else{panels[1].append(liveAnswerPane);liveAnswerPane.append(monitor,inspect);}
 fitToggle.hidden=index!==2;optionsToggle.hidden=![1,2].includes(index);advanced.hidden=index!==2;if(index!==2)document.body.dataset.hidePupilAnswers='false';fitToggle.textContent=document.body.dataset.hidePupilAnswers==='true'?'Show pupil answers':'Hide pupil answers';fitToggle.setAttribute('aria-expanded',String(document.body.dataset.hidePupilAnswers!=='true'));
 if([1,2].includes(index)){liveAnswerPane.scrollTop=0;window.scrollTo(0,0);}else if(liveOptions.open)liveOptions.close();fitLive();
 // Editor visibility is independent of the teaching step; controls stay attached to their owners.
 if(index!==0)document.body.dataset.editorOpen='false';
 if(index===3&&$('mwPodium')&&!$('mwPodium').hidden)cumulative.append($('mwPodium'));
 opening=false;update();}
function markControls(p,root){const q=state.question;if(!q)return;for(const [i,definition]of model.parts(q).entries()){const row=el('div',null,'mw-mark-row');const part=p.parts?.[i],label=q.partB?'Part '+(i?'B':'A'):'Answer';row.append(el('span',label+' · '+model.responseType(definition)+': '+model.responseDisplay(definition,part?.value??(i===0?p.answer:''))));for(const [text,value]of [['✓ Correct',true],['✕ Not correct',false],['Clear mark',null]]){const b=button(text,()=>{if(state.mode==='live')send({type:'markResponse',questionId:q.id,id:p.id,part:i,correct:value});else{p.parts=p.parts||model.parts(q).map(()=>({correct:null}));p.parts[i].correct=value;p.correct=model.overall(p.parts);renderGrid();update();}});b.disabled=state.mode!=='demo'&&state.ws?.readyState!==1;b.setAttribute('aria-pressed',String(part?.correct===value&&part!==undefined));b.setAttribute('aria-label',p.name+' '+label+' '+text);row.append(b);}root.append(row);}}
function update(){updateCurrentQuestion();const q=state.question,ready=!!q;inspect.dataset.hasPupil=String(state.pupils.has(state.selected));syncPupilWorkspace();projectAll.hidden=!q?.feedbackReleased||state.mode!=='live';projectAll.setAttribute('aria-pressed',String(q?.projectAllAnswers===true));projectAll.textContent=q?.projectAllAnswers?'Hide pupils’ answers from projector':'Project all pupils’ answers with names';joinStrip.hidden=!(state.mode==='live'&&state.room);pin.textContent=joinStrip.hidden?'':state.room;joiningCount.textContent=isLobby()&&attendance?attendance.joined+(attendance.target?' / '+attendance.target:'')+' pupils ready · '+(attendance.target?'Auto-start when target is reached.':'Start whenever you are ready.'):state.pupils.size+' pupil'+(state.pupils.size===1?'':'s')+' joined · Enter this PIN to join.';progress.textContent=lessonProgress?lessonProgress.finished+' of '+lessonProgress.total+' questions completed'+(lessonProgress.stopped?' · Lesson finished':lessonProgress.complete?' · Finish Lesson saves responses and closes the room.':''):q?'Question '+q.number+' · '+(q.feedbackReleased?'Answer revealed':q.explaining?'Teaching in progress':'Pupils answering'):state.room?(attendance?.target?'Waiting for pupils · Start lesson now at any time.':'Select a question, then start whenever you are ready.'):'Start your class to display the joining PIN.';
 for(let i=0;i<labels.length;i++)$('mwStepButton'+i).dataset.current=String(i===(q?.feedbackReleased?3:q?.explaining?2:q?1:0));
 $('mwFlowReveal').textContent=q?.feedbackReleased?'Answer revealed':'Reveal Answer';updatePrimary();
 const signature=JSON.stringify([q?.id,q?.retryRound,state.selected,[...state.pupils.values()].map(p=>[p.id,p.name,p.answer,p.parts,p.correct,p.strokes,p.events?.length])]);if(signature===markingSignature)return;markingSignature=signature;
 const list=$('mwReviewList');list.replaceChildren();for(const p of state.pupils.values()){const card=el('article',null,'mw-review-pupil');card.append(el('h3',p.name),button('Inspect working',()=>{showPupilWorkspace(p.id);}));if(q){card.append(button('Project',()=>projectPupilNow(p.id)));if(model.parts(q).some(def=>def.manualMarking))drawingPreview(card,p.events||[]);}markControls(p,card);list.append(card);}if(!state.pupils.size)list.append(el('p','Pupils’ answers and teacher marking controls will appear here.'));
 gradeSelected.replaceChildren();const p=state.pupils.get(state.selected);if(p){gradeSelected.append(el('h3','Mark '+p.name+'’s answer'));markControls(p,gradeSelected);}
}
window.addEventListener('mwTeacherViewChanged',event=>{if(event.detail.view==='prepare')openStep(0);if(event.detail.view==='teach')openStep(2);});
window.addEventListener('mwPodiumUpdated',event=>{if(!pupil&&!projector&&$('mwPodium'))cumulative.append($('mwPodium'));if(state.mode==='demo'){demoComplete=event.detail?.complete===true;updatePrimary();}});
const oldSelect=selectPupil;selectPupil=function(id){if(focusId&&focusId!==id)focusId=null;oldSelect(id);update();};
const oldHandle=handle;handle=function(message){oldHandle(message);if(message.type==='lobbyAttendance'){applyAttendance(message);return;}if(message.type==='question'||message.type==='roomEnded'){focusId=null;lastAutoSingle=null;cancelAutoStart();attendance=null;pendingTarget=undefined;targetAwaiting=false;autoAttempted=false;}if(message.type==='projectAllAnswersState'&&message.questionId===state.question?.id){state.question.projectAllAnswers=message.enabled;update();}if(message.type==='lessonProgress'){lessonProgress=message;teacherFinished=message.stopped;if(actionWait==='finish'&&message.stopped)clearActionWait();}if(message.type==='lessonCleared'){lessonProgress=null;teacherFinished=false;}if(message.type==='roomEnded'){projectedFrom=null;window.MWProjectedInk?.close();lessonProgress=null;teacherFinished=false;demoComplete=false;clearActionWait();openStep(window.MWResponseReports?.hasReport()?3:0);}if(message.type==='welcome'&&!state.question){lessonProgress=null;teacherFinished=false;clearActionWait();}if(['error','question','feedbackSettings','lessonAdvanceStopped'].includes(message.type)){clearActionWait();if(message.type==='error'&&/mark .* before revealing/i.test(message.message||''))openStep(3);}if(message.type==='classResults'){classResults=message;populateResults(results,message);}if(message.type==='question'){projectedFrom=null;window.MWProjectedInk?.close();classResults=null;populateResults(results,null);openStep(1);}if(message.type==='feedbackSettings'&&message.explaining){if(state.question)state.question.projectAllAnswers=false;projectedFrom=null;window.MWProjectedInk?.close();openStep(2);}if(['feedbackSettings','feedbackPolicy'].includes(message.type)&&message.released){if(state.question&&message.correctAnswer)state.question.correctAnswer=message.correctAnswer;projectedFrom=null;window.MWProjectedInk?.close();window.MWLessonDisplay?.restoreProjection('teaching');openStep(3);}if(message.type==='welcome'&&message.role==='teacher')openStep(state.question?.feedbackReleased?3:state.question?.explaining?2:state.question?1:0);if(message.type==='lessonPodium'&&teacherFinished)openStep(3);if(['status','markSaved','welcome','lessonProgress','lessonCleared','feedbackSettings','error','lessonAdvanceStopped'].includes(message.type))update();};
const oldDemo=demoLaunch;demoLaunch=function(q){oldDemo(q);projectedFrom=null;window.MWProjectedInk?.close();teacherFinished=false;demoComplete=false;clearActionWait();for(const p of state.pupils.values())p.parts=model.parts(q).map(def=>({value:p.answer,correct:def.manualMarking?null:p.correct}));openStep(1);update();};
window.MWPupilWorkspace={open:showPupilWorkspace,select:id=>selectPupil(id),project:projectPupilNow,getStep:()=>step,back:()=>{focusId=null;syncPupilWorkspace();},getFocused:()=>focusId};
openStep(0);
})();


