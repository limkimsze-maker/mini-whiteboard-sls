/* Waiting practice stays on this device; classroom timing is server controlled. */
(()=>{'use strict';
const $=id=>document.getElementById(id),params=new URLSearchParams(location.search),projector=params.get('mode')==='projector',pupil=params.has('pupil')||location.pathname.endsWith('-pupil.html');
const css=document.createElement('link');css.rel='stylesheet';css.href='./mini-whiteboard-classroom-extras.css?v=20261210pupilfeedback';document.head.append(css);
const make=(tag,text,cls)=>{const node=document.createElement(tag);if(text)node.textContent=text;if(cls)node.className=cls;return node;};
const button=(id,text,fn)=>{const node=make('button',text);node.type='button';node.id=id;node.onclick=fn;return node;};
const roundKey=()=>state.question?state.question.id+':'+(state.question.retryRound||0):'';
const remaining=q=>q?.endsAt?Math.max(0,Math.ceil((q.endsAt-(q.timerPausedAt||Date.now()))/1000)):null;
const expired=q=>!!q?.endsAt&&!q.timerPausedAt&&remaining(q)===0;
const writingNotice='Your teacher is writing on your working.';
let paused=false,activeRound='',received=false,result=null,resultSignature='',attention=false,attentionFocus='',annotationRevision=-1,lastTeaching='',lastNoteId='',lockedQuestion='',feedbackSession='',feedbackFrame=0;
let flight=null,flightFrame=0,flightLast=0,flightRunning=false,stars=0;
const clock=make('section',null,'mw-answer-clock');clock.id='mwAnswerClock';clock.setAttribute('aria-label','Question timer');
const clockText=make('strong');clockText.id='mwAnswerClockText';const clockHelp=make('span');clockHelp.id='mwAnswerClockHelp';clock.append(clockText,clockHelp);
let game=null,gameStatus=null,scene=null,flyer=null,starText=null,flightStar=null,play=null,timerMore=null,timerOff=null,resultPanel=null;
let attentionPanel,workNotice,messageNotice,openMessages,finishFeedback;
if(pupil){
 resultPanel=make('section',null,'mw-pupil-result');resultPanel.id='mwPupilResult';resultPanel.hidden=true;resultPanel.tabIndex=-1;resultPanel.setAttribute('role','status');resultPanel.setAttribute('aria-live','polite');resultPanel.setAttribute('aria-atomic','true');$('studentActivity').prepend(resultPanel);
 attentionPanel=make('section');attentionPanel.id='mwTeacherAttention';attentionPanel.hidden=true;
 const feedbackHeading=make('h2','From your teacher');feedbackHeading.id='mwTeacherAttentionHeading';attentionPanel.setAttribute('aria-labelledby',feedbackHeading.id);
 workNotice=make('p');workNotice.id='mwTeacherWorkNotice';workNotice.hidden=true;workNotice.setAttribute('role','status');
 messageNotice=make('p');messageNotice.id='mwTeacherMessage';messageNotice.hidden=true;messageNotice.setAttribute('role','status');
 openMessages=button('mwAttentionReply','Messages',()=>{
  const conversation=$('ccPrivateStudentToggle');
  conversation.open=true;
  const thread=$('ccStudentThread');
  thread.scrollTop=thread.scrollHeight;
  conversation.querySelector('summary')?.focus({preventScroll:true});
 });
 openMessages.hidden=true;
 finishFeedback=button('mwAttentionDone','Done',()=>{clearAttention();update();});
 const feedbackHead=make('div',null,'mw-attention-actions');feedbackHead.append(feedbackHeading,openMessages,finishFeedback);
 attentionPanel.append(feedbackHead,workNotice,messageNotice);
 $('studentActivity').querySelector('.hero').after(attentionPanel);
 $('studentQuestion').after(clock);
 const answerJump=button('mwMobileGoAnswer','Go to my answer ↓',()=>{
  const answer=$('mwPupilAnswer');if(answer&&!answer.hidden)answer.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
 });
 answerJump.setAttribute('aria-controls','mwPupilAnswer');
 ($('mwEnlargeQuestion')||clock).after(answerJump);
 game=make('section',null,'mw-times-game');game.id='mwTimesGame';game.hidden=true;game.setAttribute('aria-labelledby','mwTimesHeading');
 const sign=make('p','Play a game while waiting for teacher','mw-waiting-game-sign');sign.id='mwWaitingGameSign';
 const heading=make('div',null,'mw-times-heading'),copy=make('div');const title=make('h2','Sky Sprout');title.id='mwTimesHeading';copy.append(title,make('p','Tap to fly and collect stars while you wait.'));
 starText=make('strong','★ 0','mw-practice-stars');starText.id='mwPracticeStars';heading.append(copy,starText);
 scene=make('div',null,'mw-sky-scene');scene.id='mwSkyScene';scene.setAttribute('aria-hidden','true');
 for(let i=0;i<3;i++){const cloud=make('span','☁','mw-sky-cloud');cloud.style.left=(12+36*i)+'%';cloud.style.top=(i%2?18:58)+'%';scene.append(cloud);}
 flyer=make('span','🐝','mw-sky-flyer');flightStar=make('span','★','mw-sky-star');scene.append(flyer,flightStar);
 play=button('mwSkyFly','Start flying',fly);play.setAttribute('aria-label','Start flying or tap to flap');
 scene.addEventListener('pointerdown',event=>{if(event.button===0){event.preventDefault();fly();}});
 gameStatus=make('p','Tap Start flying. Then tap to lift your little bee.','mw-practice-status');gameStatus.id='mwPracticeStatus';gameStatus.setAttribute('role','status');
 game.append(sign,heading,scene,play,gameStatus,make('small','Just for fun. Stars do not count towards your lesson score. No sound.'));
 $('mwPupilAnswer').after(game);
 $('submitAnswer').addEventListener('click',event=>{if(expired(state.question)){event.preventDefault();event.stopImmediatePropagation();toast('Time is up. Your working is saved. Wait for your teacher.');}},true);
 // The practice is available after a server receipt, never merely after a click.
 $('submitAnswer').addEventListener('click',()=>{if(state.mode==='demo'&&myAnswer()&&!expired(state.question)&&!state.question?.explaining){received=true;update();}},false);
}else if(!projector){
 const controls=make('div',null,'mw-live-timer-actions');timerMore=button('mwTimerAddMinute','Add 1 minute',()=>changeTimer('addMinute'));timerOff=button('mwTimerRemove','Remove time limit',()=>changeTimer('remove'));controls.append(timerMore,timerOff);clock.append(controls);$('mwCurrentQuestion').after(clock);
}
function changeTimer(action){
 const q=state.question;if(!q||q.ended||q.explaining||q.feedbackReleased)return;
 if(state.mode==='live'){if(state.ws?.readyState===1)send({type:'timerControl',action,questionId:q.id});return;}
 const now=q.timerPausedAt||Date.now();if(action==='remove'){q.endsAt=0;q.timerPausedAt=0;}else q.endsAt=Math.min(now+3600000,Math.max(now,q.endsAt||now)+60000);update();
}
// A gentle, original one-touch flying game, with forgiving edges and no game over.
function paintFlight(){if(!flight)return;flyer.style.top=flight.y+'%';flightStar.style.left=flight.x+'%';flightStar.style.top=flight.starY+'%';}
function resetFlight(){stopFlight();stars=0;flight={y:48,vy:0,x:92,starY:45};if(starText)starText.textContent='★ 0';if(play){play.textContent='Start flying';gameStatus.textContent='Tap Start flying. Then tap to lift your little bee.';paintFlight();}}
function stopFlight(){if(flightFrame&&typeof cancelAnimationFrame==='function')cancelAnimationFrame(flightFrame);flightFrame=0;flightRunning=false;flightLast=0;if(play&&flight){play.textContent='Start flying';}}
function fly(){if(!game||game.hidden||game.inert)return;if(!flight)resetFlight();flight.vy=-30;if(!flightRunning){flightRunning=true;flightLast=0;play.textContent='Tap to fly ↑';gameStatus.textContent='Keep tapping gently to catch stars!';if(typeof requestAnimationFrame==='function')flightFrame=requestAnimationFrame(flightTick);}}
function flightTick(now){
 if(!flightRunning||game.hidden||game.inert||document.hidden){stopFlight();return;}
 const dt=flightLast?Math.min(.04,(now-flightLast)/1000):0;flightLast=now;
 flight.vy=Math.min(42,flight.vy+50*dt);flight.y+=flight.vy*dt;
 if(flight.y<12){flight.y=12;flight.vy=4;}if(flight.y>84){flight.y=84;flight.vy=-9;}
 const before=flight.x;flight.x-=24*dt;
 if(before>=23&&flight.x<23&&Math.abs(flight.starY-flight.y)<22){stars++;starText.textContent='★ '+stars;starText.setAttribute('aria-label',stars+' fun stars');}
 if(flight.x<-8){flight.x=105;flight.starY=20+Math.random()*60;}
 paintFlight();flightFrame=requestAnimationFrame(flightTick);
}
function lockKey(){return 'mwTeacherFocus:v1:'+String(state.room||'demo')+':'+String(state.studentId||'local')+':'+String(state.question?.id||'');}
function lockGame(){if(!state.question)return;lockedQuestion=lockKey();try{sessionStorage.setItem(lockedQuestion,'1');}catch{}}
function gameLocked(){if(!state.question)return false;const key=lockKey();if(lockedQuestion===key)return true;try{return sessionStorage.getItem(key)==='1';}catch{return false;}}
function clearAttention(){
 attention=false;attentionFocus='';
 if(feedbackFrame){cancelAnimationFrame(feedbackFrame);feedbackFrame=0;}
 if(!attentionPanel)return;
 attentionPanel.hidden=true;
 for(const notice of [workNotice,messageNotice]){notice.hidden=true;notice.textContent='';}
 openMessages.hidden=true;
}
function showAttention(notice,text){
 // Stop the current game before changing the pupil layout or scrolling.
 stopFlight();
 game.hidden=true;game.inert=true;
 lockGame();attention=true;attentionPanel.hidden=false;
 if(notice.textContent!==text)notice.textContent=text;
 notice.hidden=false;
 update();
}
function focusWorking(text,event){
 if(!state.question)return;
 showAttention(workNotice,text);
 if(state.question.whiteboardEnabled===false)return;
 const canvas=$('studentCanvas');
 const page=Math.max(1,Math.min(3,Number(event?.page)||window.ccWorkbookCurrentPage?.()||1));
 const [x,y]=event?.pts?.at(-1)||[event?.x,event?.y];
 const beforeHeight=canvas.height;
 window.mwPupilWorkingSpaces?.ensure(page);
 if(canvas.height!==beforeHeight)drawCommands(canvas,state.myEvents||[]);
 const changed=attentionFocus!==String(page);attentionFocus=String(page);
 if(feedbackFrame)cancelAnimationFrame(feedbackFrame);
 feedbackFrame=requestAnimationFrame(()=>{
  feedbackFrame=0;
  if(!attention)return;
  const viewport=$('ccZoomViewport');
  const board=viewport||canvas;
  if(!board)return;
  window.ccAnnotationRefreshPupil?.();
  const rect=board.getBoundingClientRect();
  if(changed||rect.bottom<0||rect.top>window.innerHeight)board.scrollIntoView({block:'nearest',behavior:'auto'});
  if(!viewport)return;
  const viewRect=viewport.getBoundingClientRect(),canvasRect=canvas.getBoundingClientRect();
  const pages=window.mwContinuousSheet?.pages||1;
  const section=Math.min(page,pages);
  const yOnSheet=(section-1)*600+(Number.isFinite(y)?Math.max(0,Math.min(600,y)):260);
  const row=viewport.scrollTop+canvasRect.top-viewRect.top+yOnSheet/(pages*600)*canvasRect.height;
  if(row<viewport.scrollTop+12||row>viewport.scrollTop+viewport.clientHeight-12)viewport.scrollTop=Math.max(0,row-viewport.clientHeight/2);
  if(Number.isFinite(x)){
   const column=viewport.scrollLeft+canvasRect.left-viewRect.left+x/1000*canvasRect.width;
   if(column<viewport.scrollLeft+12||column>viewport.scrollLeft+viewport.clientWidth-12)viewport.scrollLeft=Math.max(0,column-viewport.clientWidth/2);
  }
 });
}
function showTeacherMessage(note){
 if(note?.role!=='teacher'||typeof note.text!=='string'||!note.text.trim())return;
 const id=String(note.id||note.at||note.text);
 if(id===lastNoteId)return;
 lastNoteId=id;
 openMessages.hidden=false;
 showAttention(messageNotice,note.text);
 if(workNotice.hidden)attentionPanel.scrollIntoView({block:'nearest',behavior:'auto'});
}
function renderResult(){
 if(!resultPanel)return;
 const q=state.question,visible=!!q&&!attention&&window.ccPupilTeacherTakeoverActive!==true&&!q.explaining&&(q.feedbackReleased||q.feedbackMode==='instant'&&!!result);
 resultPanel.hidden=!visible;if(!visible){resultSignature='';return;}
 const signature=JSON.stringify([roundKey(),received,result,q.correctAnswer]);if(signature===resultSignature)return;resultSignature=signature;
 let tone='waiting',icon='…',title=received?'Getting your result…':'No answer submitted',detail=received?'Your answer is saved. Your result will appear here.':'You did not submit an answer for this question. Follow your teacher’s explanation.';
 if(result){
  if(result.correct===true){tone='correct';icon='✓';title='Correct!';detail='Well done! Your answer is correct.';}
  else if(result.correct===false){const points=result.parts?.filter(p=>p.correct===true).length||0;tone=points?'partial':'incorrect';icon=points?'◐':'✕';title=points?'Partly correct':'Not correct yet';detail=points?points+' of '+result.parts.length+' parts correct. Check each part below.':'Let’s learn from the method your teacher showed.';}
  else{icon='⌛';title='Waiting for teacher’s mark';detail='Your answer is submitted. Your teacher is checking your working.';}
 }
 resultPanel.dataset.result=tone;resultPanel.replaceChildren();
 const symbol=make('span',icon,'mw-result-symbol');symbol.setAttribute('aria-hidden','true');const copy=make('div',null,'mw-result-copy');copy.append(make('p','QUESTION '+q.number+' · YOUR RESULT','mw-result-eyebrow'),make('h2',title),make('p',detail));
 if(result?.parts?.length>1){const list=make('ul',null,'mw-result-parts');for(const [i,part]of result.parts.entries()){const item=make('li',(i?'Part B':'Part A')+' · '+(part.correct===true?'✓ Correct':part.correct===false?'✕ Not correct yet':'Waiting for teacher’s mark'));item.dataset.correct=String(part.correct);list.append(item);}copy.append(list);}
 const answer=result?.correctAnswer||q.correctAnswer;if(answer)copy.append(make('p','Answer: '+answer,'mw-result-answer'));
 resultPanel.append(symbol,copy);resultPanel.focus({preventScroll:true});document.documentElement.scrollTop=0;
}
function syncContext(){
 const session=pupil&&state.mode!=='none'?String(state.room)+':'+String(state.studentId):'';
 if(session!==feedbackSession){feedbackSession=session;lastNoteId='';annotationRevision=-1;clearAttention();}
 const key=roundKey();
 if(key!==activeRound){activeRound=key;received=false;result=null;annotationRevision=-1;lastTeaching='';clearAttention();resetFlight();}
}
function update(){
 syncContext();
 const q=state.question,key=roundKey();
 const seconds=remaining(q),teaching=q?.explaining||q?.feedbackReleased||q?.ended;
 clock.hidden=!q||!pupil&&!!teaching;
 if(!clock.hidden){clock.dataset.expired=String(expired(q));clockText.textContent=seconds===null?'No time limit':expired(q)?'Time is up':(q.timerPausedAt?'Paused · ':'Time left · ')+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');clockHelp.textContent=pupil?q.explaining?'Teacher explaining':q.feedbackReleased?'Answers revealed':q.ended?'Question finished':expired(q)?'Wait for your teacher':seconds===null?'Work at your own pace':'Submit before time is up':expired(q)?'Working is saved. Answers stay hidden until your teacher reveals them.':'The timer starts at launch. You can add time without losing any work.';}
 if(timerMore){const disabled=state.mode==='live'&&state.ws?.readyState!==1;timerMore.disabled=disabled;timerOff.disabled=disabled||seconds===null;}
 if(pupil){
  const takeover=window.ccPupilTeacherTakeoverActive===true;
  finishFeedback.disabled=takeover;
  const eligible=!!q&&received&&!teaching&&!paused&&!attention&&!takeover&&!gameLocked()&&(state.mode==='demo'||state.ws?.readyState===1);
  const wasHidden=game.hidden;game.hidden=!eligible;game.inert=!eligible;document.body.dataset.classroomPhase=!q?'lobby':attention||takeover?'attention':q.explaining?'teach':q.feedbackReleased?'reveal':eligible?'practice':'answer';
  if(!eligible)stopFlight();else if(!flight)resetFlight();

  if(eligible&&wasHidden)document.documentElement.scrollTop=0;
  const teachKey=q?.explaining&&!attention&&!takeover?key:'';if(teachKey&&teachKey!==lastTeaching){lastTeaching=teachKey;const board=$('mwSharedSolution');if(board){board.hidden=false;board.scrollIntoView({block:'start',behavior:'auto'});}}else if(!teachKey)lastTeaching='';
  if(expired(q)&&!received){$('submitAnswer').disabled=true;if($('mwPupilCompactStatus').textContent!=='Time is up · Wait for your teacher. Your working is saved.')$('mwPupilCompactStatus').textContent='Time is up · Wait for your teacher. Your working is saved.';}
  renderResult();
 }
}
const previousHandle=handle;
handle=function(message){
 previousHandle(message);
 const q=state.question;
 syncContext();
 if(message.type==='welcome')paused=message.paused===true;
 if(message.type==='classroomPause'){paused=message.paused===true;if(q&&message.question?.id===q.id)Object.assign(q,{endsAt:message.question.endsAt,timerPausedAt:message.question.timerPausedAt||0});}
 if(message.type==='timerUpdated'&&message.questionId===q?.id){q.endsAt=message.endsAt;q.timerPausedAt=message.timerPausedAt||0;if(pupil&&!received&&!expired(q)){$('submitAnswer').disabled=!!q.explaining||!!q.feedbackReleased;$('mwPupilCompactStatus').textContent='Time updated · You can continue your answer.';}if(projector&&state.projectionView!=='pupil')renderProjection('forced');}
 if(['answerReceipt','feedback'].includes(message.type)&&message.questionId===q?.id)received=true;
 // Handle private teacher events after their dedicated handlers have updated the pupil's own board.
 if(pupil&&state.role==='student'&&state.studentId&&state.mode!=='none'){
  const ownMessage=message.pupilId===state.studentId;
  if(message.type==='chatMessage'&&ownMessage)showTeacherMessage(message.message);
  if(message.type==='chatHistory'&&ownMessage&&Array.isArray(message.messages)){
   const latest=message.messages.findLast(note=>note?.role==='teacher'&&(!q||Number(note.at)>=Number(q.startedAt)));
   if(latest){lockGame();showTeacherMessage(latest);}
  }
  if(q&&message.type==='chatPolicy'&&message.lastTeacherMessageQuestionId===q.id)lockGame();
  if(q&&message.type==='welcome'&&message.role==='student'){
   const saved=Array.isArray(message.work)?message.work:[];
   const active=new Set([1,2,3].flatMap(page=>window.ccMathWorkbookModel(saved,Infinity,page).active));
   const mark=saved.findLast(event=>event?.by==='teacher'&&active.has(event));
   if(mark)focusWorking('Your teacher wrote on your working.',mark);
   else if(window.ccPupilTeacherTakeoverActive===true)focusWorking(writingNotice);
  }
  if(q&&message.questionId===q.id){
   if(message.type==='feedbackPolicy'){
    q.explaining=message.explaining===true;q.feedbackReleased=message.released===true;
   }
   if(message.type==='teacherTakeover'){
    if(message.enabled===true)focusWorking(writingNotice);
    else if(workNotice.textContent===writingNotice)workNotice.textContent='Review your working.';
   }
   if(message.event&&message.id===state.studentId){
    if(message.type==='teacherWorkPreview'&&window.ccPupilTeacherTakeoverActive===true)focusWorking(writingNotice,message.event);
    if(message.type==='teacherWork')focusWorking('Your teacher wrote on your working.',message.event);
   }
   if(message.type==='annotationState'&&ownMessage){
    const revision=Number(message.revision)||0;
    const mark=message.marks?.at(-1)||state.myEvents[message.masked?.at(-1)];
    if(revision>annotationRevision&&revision>0&&mark)focusWorking('Your teacher marked your working.',mark);
    annotationRevision=Math.max(annotationRevision,revision);
   }
  }
 }
 if(message.type==='feedback'&&message.questionId===q?.id)result={correct:message.correct,parts:message.parts,value:message.value,correctAnswer:message.correctAnswer};
 update();
};
if(!pupil&&!projector){const oldDemo=demoLaunch;demoLaunch=function(q){oldDemo(q);update();};}
// Do not shrink lesson controls to fit the viewport. Let pupils scroll naturally.
if(pupil&&$('studentActivity'))$('studentActivity').style.removeProperty('zoom');
if(pupil){document.addEventListener('visibilitychange',()=>{if(document.hidden)stopFlight();});window.addEventListener('pagehide',stopFlight);}
setInterval(update,500);update();
})();

