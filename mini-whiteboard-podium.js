/* Teacher-controlled, server-scored lesson celebration. */
(()=>{
'use strict';
const $=id=>document.getElementById(id),query=new URLSearchParams(location.search),projector=query.get('mode')==='projector',pupil=query.has('pupil')||location.pathname.endsWith('-pupil.html');
const css=document.createElement('link');css.rel='stylesheet';css.href='./mini-whiteboard-podium.css?v=20261204podium1';document.head.append(css);
let progress=null,podium=null,demoRun=null;
const screen=document.createElement('section');screen.id='mwPodium';screen.hidden=true;screen.setAttribute('aria-labelledby','mwPodiumHeading');screen.innerHTML='<div class="mw-podium-stars" aria-hidden="true">✦ ★ ✦</div><div class="mw-podium-kicker">A classroom full of effort</div><h1 id="mwPodiumHeading" tabindex="-1">Cumulative podium</h1><p id="mwPodiumLesson"></p><p class="mw-podium-caption">Our top three places</p><div id="mwPodiumPlaces" class="mw-podium-places"></div><p id="mwPodiumRule"></p><p class="mw-podium-thanks">Well done to everyone for showing your thinking.</p><div class="mw-podium-actions"></div>';
document.body.append(screen);
const back=document.createElement('button');back.type='button';back.id='mwPodiumBack';back.textContent='Back to questions';back.hidden=pupil||projector;screen.querySelector('.mw-podium-actions').append(back);
back.onclick=()=>{if(state.mode==='live')send({type:'closeLessonPodium'});else{if(demoRun)demoRun.visible=false;hide();window.MWLessonDisplay?.postPodium(null);}};
if(projector){const full=document.createElement('button');full.type='button';full.textContent='Full screen';full.onclick=()=>document.documentElement.requestFullscreen?.().catch(()=>{});screen.querySelector('.mw-podium-actions').append(full);}
if(pupil){const wait=document.createElement('p');wait.textContent='Wait for your teacher. Your next question will appear here.';screen.querySelector('.mw-podium-actions').append(wait);}
let showButton,progressText;
if(!pupil&&!projector){
 const strip=document.createElement('div');strip.id='mwPodiumProgress';strip.hidden=true;strip.className='mw-podium-progress';progressText=document.createElement('span');progressText.setAttribute('role','status');progressText.setAttribute('aria-live','polite');showButton=document.createElement('button');showButton.id='mwShowPodium';showButton.type='button';showButton.textContent='Show podium';showButton.disabled=true;
 showButton.onclick=()=>{if(state.mode==='live')send({type:'showLessonPodium'});else{finishDemo();if(demoRun?.podium)show(demoRun.podium);}};
 strip.append(progressText,showButton);$('mwLessonCard').append(strip);
}
function updateProgress(data){
 progress=data;if(!progressText)return;$('mwPodiumProgress').hidden=!data;
 if(!data)return;
 progressText.textContent=data.finished+' of '+data.total+' questions finished · '+data.title;
 showButton.disabled=!data.finished&&!data.canFinish;
 showButton.textContent=data.finished?'Show cumulative podium':'Finish lesson · podium';
}
function show(data){
 if(!data||!Array.isArray(data.groups))return;podium=data;screen.hidden=false;if(projector||!pupil){document.body.classList.remove('mw-show-podium');const target=projector?$('projectionStage'):$('mwCumulativePodium');if(target)target.append(screen);}else {document.body.classList.add('mw-show-podium');renderPupilAnswer();}$('mwPodiumHeading').textContent=data.complete?'Final podium':'Cumulative podium';$('mwPodiumLesson').textContent=data.title+' · '+(data.finishedQuestions||data.total)+' of '+(data.lessonQuestions||data.total)+' questions completed';
 $('mwPodiumRule').textContent=data.rule+' Tied pupils may share the same podium place.';
 const root=$('mwPodiumPlaces');root.replaceChildren();
 if(!data.participants){const empty=document.createElement('p');empty.className='mw-podium-empty';empty.textContent='The lesson is complete. No pupils joined this round.';root.append(empty);}
 else for(const place of [2,1,3]){
  const group=data.groups.find(item=>item.place===place),card=document.createElement('article');card.className='mw-podium-place';card.dataset.place=String(place);if(!group)card.dataset.empty='true';
  const medal=document.createElement('div');medal.className='mw-podium-medal';medal.textContent=({1:'🥇',2:'🥈',3:'🥉'})[place];medal.setAttribute('aria-hidden','true');
  const heading=document.createElement('h2');heading.textContent=(group?.players.length>1?'Joint ':'')+({1:'1st place',2:'2nd place',3:'3rd place'})[place];
  card.append(medal,heading);
  if(group){const list=document.createElement('ul');for(const player of group.players){const name=document.createElement('li');name.textContent=player.name;list.append(name);}const score=document.createElement('p');score.className='mw-podium-score';score.textContent=group.score+' / '+data.total+' correct';card.append(list,score);}
  else{const note=document.createElement('p');note.className='mw-podium-no-place';note.textContent='No pupil in this place'+(data.groups.some(g=>g.players.length>1)?' — ties share a place.':'.');card.append(note);}
  root.append(card);
 }
 if(pupil){window.scrollTo({top:0,behavior:'smooth'});$('mwPodiumHeading').focus({preventScroll:true});}window.dispatchEvent(new CustomEvent('mwPodiumUpdated',{detail:data}));
}
function renderPupilAnswer(){if(!pupil)return;let answer=$('mwPodiumAnswer');if(!answer){answer=document.createElement('p');answer.id='mwPodiumAnswer';answer.style.cssText='background:#fff4c2;border:2px solid #d6a900;border-radius:12px;padding:16px;font-size:24px;font-weight:800;white-space:pre-wrap;overflow-wrap:anywhere';$('mwPodiumLesson').after(answer);}const q=state.question;const value=q?.feedbackReleased?(q.correctAnswer||''):'';answer.textContent=value?'Correct answer: '+value:'';answer.hidden=!value;}
function hide(){screen.style.removeProperty('display');screen.hidden=true;document.body.classList.remove('mw-show-podium');}
function demoProgress(){if(!demoRun)return;const count=Object.keys(demoRun.results).length;updateProgress({title:demoRun.title,finished:count,total:demoRun.keys.length,complete:count===demoRun.keys.length,canFinish:count===demoRun.keys.length-1});}
function finishDemo(){
 const q=state.question;if(!demoRun||!q?.lesson||!demoRun.keys.includes(q.lesson.key)||demoRun.results[q.lesson.key])return;
 const result={};for(const p of state.pupils.values())result[p.id]=p.parts?.filter(part=>part.correct===true).length??(p.correct===true?1:0);demoRun.results[q.lesson.key]=result;demoProgress();
 demoRun.points={...demoRun.points,[q.lesson.key]:q.partB?2:1};{demoRun.podium=window.MWPodiumModel.rank(demoRun,[...state.pupils.values()]);demoRun.visible=true;show(demoRun.podium);window.MWLessonDisplay?.postPodium(demoRun.podium);}
}
const previousHandle=handle;
handle=function(message){
 previousHandle(message);
 if(message.type==='lessonProgress')updateProgress(message);
 if(message.type==='lessonPodium'){show(message);}
 if(pupil&&['feedback','feedbackPolicy','feedbackSettings','welcome'].includes(message.type)){if(message.correctAnswer&&state.question?.feedbackReleased&&message.questionId===state.question.id)state.question.correctAnswer=message.correctAnswer;renderPupilAnswer();if(state.question?.feedbackReleased){screen.hidden=false;document.body.classList.add('mw-show-podium');screen.style.setProperty('display','block','important');screen.style.setProperty('position','fixed');screen.style.setProperty('inset','0');screen.style.setProperty('z-index','2147483647');screen.style.setProperty('overflow','auto');screen.style.setProperty('max-width','none');screen.style.setProperty('background','#fff');if(!podium){$('mwPodiumHeading').textContent='Answer revealed';$('mwPodiumPlaces').textContent='Waiting for podium results…';}}}
 if((pupil||projector)&&message.type==='question'){podium=null;hide();}
 if(!pupil&&!projector&&state.mode==='live'&&['feedbackSettings','feedbackPolicy'].includes(message.type)&&message.released&&state.question?.id===message.questionId){const id=message.questionId;setTimeout(()=>{if(state.question?.id===id&&state.question.feedbackReleased){send({type:'projectAllAnswers',questionId:id,enabled:true});send({type:'showLessonPodium'});}},350);}
 if(projector&&['question','projectQuestion','feedbackPolicy'].includes(message.type)&&podium&&screen.hidden===false&&!$('projectionStage').contains(screen))$('projectionStage').append(screen);
 if(message.type==='lessonPodiumClosed')hide();
 if(message.type==='lessonCleared'||message.type==='roomEnded'){progress=null;podium=null;updateProgress(null);hide();}
};
if(!pupil&&!projector){
 const previousDemo=demoLaunch;demoLaunch=function(q){
  if(demoRun)demoRun.visible=false;hide();window.MWLessonDisplay?.postPodium(null);previousDemo(q);if(!q.lesson){demoRun=null;updateProgress(null);return;}
  const plan=q.lesson;if(!demoRun||demoRun.lessonId!==plan.id||demoRun.revision!==plan.revision)demoRun={id:'demo-'+Date.now(),lessonId:plan.id,revision:plan.revision,title:plan.title,keys:plan.keys,results:{},visible:false};
  demoProgress();
 };
 $('mwFlowReveal').addEventListener('click',()=>{if(state.mode==='demo')finishDemo();});
 window.addEventListener('mwDisplayConnected',()=>{if(state.mode==='demo'&&demoRun?.visible)window.MWLessonDisplay?.postPodium(demoRun.podium);});
 if(state.mode==='live'&&state.ws?.readyState===1)send({type:'getLessonProgress'});
}
if(projector)window.addEventListener('message',event=>{if(event.origin!==location.origin||event.source!==(window.MWDisplayHost||window.opener)||event.data?.type!=='mwDemoPodium'||state.mode!=='demo')return;if(event.data.podium)show(event.data.podium);else hide();});
})();
