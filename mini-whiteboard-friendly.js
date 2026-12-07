/* Usability copy and accessible names. Never changes classroom state or answer scoring. */
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const pupil=document.body.classList.contains('mw-pupil'),teacher=document.body.classList.contains('mw-teacher');
const label=(id,description)=>{const node=$(id);if(node){node.setAttribute('aria-label',description);node.title=description;}};
const copy=(node,value)=>{if(node&&node.textContent!==value)node.textContent=value;};
if(pupil){
 const box=$('joinBox');
 if(box){
  const art=document.createElement('div');art.className='mw-welcome-art';art.setAttribute('aria-hidden','true');
  art.innerHTML='<svg viewBox="0 0 140 116" xmlns="http://www.w3.org/2000/svg" fill="none"><rect x="14" y="10" width="112" height="91" rx="23" fill="#E5F0FF"/><path d="M40 91 52 58 86 24l18 18-34 34-30 15Z" fill="#F8C855" stroke="#244C86" stroke-width="3.5" stroke-linejoin="round"/><path d="m86 24 6-6a8 8 0 0 1 11 0l7 7a8 8 0 0 1 0 11l-6 6-18-18Z" fill="#ED9EA8" stroke="#244C86" stroke-width="3.5"/><path d="m40 91 9-24 16 16-25 8Z" fill="#FFEDD1" stroke="#244C86" stroke-width="3" stroke-linejoin="round"/><path d="m40 91 4-11 7 7-11 4Z" fill="#244C86"/><circle cx="72" cy="57" r="2.5" fill="#244C86"/><circle cx="81" cy="48" r="2.5" fill="#244C86"/><path d="M76 62q8 1 8-8" stroke="#244C86" stroke-width="2.3" stroke-linecap="round"/><path d="m26 32 3-8 3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" fill="#FFCE5A"/><path d="m106 75 3-7 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z" fill="#6FA9E8"/><circle cx="35" cy="62" r="4" fill="#7CBCA4"/><circle cx="99" cy="92" r="4" fill="#ED9EA8"/></svg>';
  box.prepend(art);
  copy(box.querySelector('h2'),'Ready, set, learn!');
  copy(box.querySelector('.eyebrow'),'MINI WHITEBOARD');
  const note=document.createElement('p');note.className='mw-welcome-copy';note.textContent='Join your class, show your thinking and learn together.';box.querySelector('h2')?.after(note);
  copy(box.querySelector('label[for="joinPin"]'),'Class PIN');copy(box.querySelector('label[for="studentName"]'),'Your name');
  $('joinPin').placeholder='Your teacher’s PIN';$('studentName').placeholder='Type your name';
 }
 copy($('mwPupilAnswer')?.querySelector('h2'),'2. My answer');
 copy(document.querySelector('.mw-work-heading h2'),'1. My working');
 label('penTool','Pen — write or draw');label('eraserTool','Eraser — erase your working');label('undoInk','Undo last change');label('mwScrollSheet','Scroll — move down your working sheet');label('mwEnlargeQuestion','Enlarge question');label('submitAnswer','Send my answer to my teacher');
 // A readable natural layout is used rather than shrinking all controls to fit a short screen.
}
if(teacher){
 label('mwLaunchProjector','Open projection screen');label('mwFitPupilToggle','Show or hide pupil answers');
 label('mwFitOptionsToggle','Classroom and teaching options');
 label('mwSolutionSelect','Select and move text');label('mwSolutionText','Type text on the board');label('mwSolutionShape','Draw a shape or arrow');
 label('mwSolutionBold','Bold text');label('mwSolutionItalic','Italic text');label('mwSolutionUnderline','Underline text');
 label('mwSolutionClear','Clear all teaching annotations');label('mwSolutionUndo','Undo teaching annotation');label('mwSolutionRedo','Redo teaching annotation');
 const title=$('mwSolutionPanel')?.querySelector('h2');copy(title,'Teaching whiteboard');
 copy($('mwMonitor')?.querySelector('h2'),'Pupil responses');
}
})();

/* Discoverability, visible feedback and error recovery. Existing classroom handlers own all state. */
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const pupil=document.body.classList.contains('mw-pupil');
const teacher=document.body.classList.contains('mw-teacher');
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n;};
const set=(n,v)=>{if(n&&n.textContent!==v)n.textContent=v;};
const visible=n=>!!(n&&!n.hidden&&n.getClientRects().length);
function describe(node,id){if(!node)return;const ids=new Set((node.getAttribute('aria-describedby')||'').split(/\s+/).filter(Boolean));ids.add(id);node.setAttribute('aria-describedby',[...ids].join(' '));}
function protect(id,title,detail,action){
 const trigger=$(id);if(!trigger)return;
 let allowed=false;
 trigger.addEventListener('click',event=>{
  if(allowed||trigger.disabled||event.defaultPrevented)return;
  event.preventDefault();event.stopImmediatePropagation();
  const proceed=()=>{allowed=true;try{trigger.click();}finally{allowed=false;}};
  const dialog=el('dialog','mw-human-dialog');dialog.setAttribute('aria-labelledby','mwHumanConfirmTitle');dialog.setAttribute('aria-describedby','mwHumanConfirmDetail');
  const heading=el('h2','',title);heading.id='mwHumanConfirmTitle';
  const p=el('p','',detail);p.id='mwHumanConfirmDetail';
  const buttons=el('div','mw-human-dialog-actions'),cancel=el('button','','Cancel'),ok=el('button','mw-human-danger',action);
  cancel.type=ok.type='button';cancel.autofocus=true;buttons.append(cancel,ok);dialog.append(heading,p,buttons);
  if(typeof dialog.showModal!=='function'){if(window.confirm(title+'\n'+detail))proceed();return;}
  document.body.append(dialog);
  cancel.onclick=()=>dialog.close();ok.onclick=()=>{dialog.close();proceed();};
  dialog.addEventListener('close',()=>{dialog.remove();if(visible(trigger))trigger.focus({preventScroll:true});},{once:true});
  dialog.showModal();cancel.focus();
 },true);
}
protect('mwSolutionClear','Clear teaching annotations?','This removes the annotations from the teaching board, including the text you added. The question itself stays.','Clear annotations');
protect('mwProjectedClear','Clear teaching annotations?','This also clears the teaching board on the teacher’s screen. The question itself stays.','Clear annotations');
if(teacher){
 const main=$('mwPrimaryTeachingAction'),progress=$('mwFiveProgress');
 if(main&&progress){
  const note=el('div','mw-human-next');note.id='mwHumanNext';progress.after(note);describe(main,note.id);
  const explanations={start:'Pupils join with a 4-digit PIN.',launch:'Sends the selected question to pupils.',teach:'Shares the live teaching whiteboard with every pupil and the projector; answers stay hidden.',review:'Check pupils’ answers before revealing.',reveal:'Shows the answer and results to the class.',next:'Sends the next question to pupils.',finish:'Finishes the lesson and saves responses.',prepare:'Return to lesson preparation.',archive:'You are viewing a saved classroom.'};
  function update(){const key=main.dataset.action;let msg=explanations[key]||'Follow the classroom steps above.';if(main.textContent.trim()==='Please wait…')msg='Waiting for classroom confirmation…';else if(main.disabled&&key==='launch')msg='Select a ready question or wait for the class to connect.';else if(main.disabled&&key!=='archive')msg='Wait for the classroom to become ready.';set(note,msg);}
  new MutationObserver(update).observe(main,{attributes:true,attributeFilter:['data-action','disabled'],childList:true,characterData:true,subtree:true});update();
 }
 const toolbar=$('mwSolutionSelect')?.parentElement;
 if(toolbar){const hint=el('div','mw-human-teach-tip','Text to type • Move to reposition or edit • Undo to recover');toolbar.after(hint);}
}
if(pupil){
 protect('mwLeaveClass','Leave your classroom?','You will stop receiving questions from your teacher on this device. You can join again using your class PIN.','Leave classroom');
 const join=$('joinLive'),pin=$('joinPin'),name=$('studentName');
 if(join&&pin&&name){
  const err=el('p','mw-human-error');err.id='mwHumanJoinError';err.setAttribute('role','alert');err.hidden=true;join.parentElement.before(err);
  for(const field of [pin,name]){describe(field,err.id);field.addEventListener('input',()=>{err.hidden=true;for(const n of [pin,name])n.removeAttribute('aria-invalid');});field.addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.isComposing&&!join.disabled){event.preventDefault();join.click();}});}
  join.addEventListener('click',event=>{
   const bad=!/^\d{4}$/.test(pin.value.trim())?pin:!name.value.trim()?name:null;
   if(!bad)return;
   event.preventDefault();event.stopImmediatePropagation();err.hidden=false;set(err,bad===pin?'Enter the 4-digit PIN your teacher gave you.':'Type your name so your teacher knows who you are.');bad.setAttribute('aria-invalid','true');bad.focus();
  },true);
 }
 const toolbar=$('penTool')?.closest('.boardbar');
 if(toolbar){
  const tools=[['mwScrollSheet','Scroll','Swipe or drag to move down the sheet.'],['ccMoveTool','Move','Drag to move the zoomed sheet.'],['ccPupilLine','Line','Drag on the sheet to draw a line.'],['ccPupilRect','Rectangle','Drag on the sheet to draw a rectangle.'],['ccPupilText','Text','Tap the sheet to type.'],['eraserTool','Eraser','Rub over writing to erase it.'],['penTool','Pen','Write or draw on your sheet.']];
  const hint=el('p','mw-human-tool');hint.id='mwHumanTool';hint.setAttribute('role','status');hint.setAttribute('aria-live','polite');toolbar.after(hint);
  function updateTool(){
   const selected=tools.find(([id])=>{const n=$(id);return n&&(n.getAttribute('aria-pressed')==='true'&&['mwScrollSheet','ccMoveTool'].includes(id)||n.classList.contains('active')||n.classList.contains('cc-tool-on')||n.classList.contains('cc-is-moving'));});
   set(hint,selected?selected[1]+' selected · '+selected[2]:'Choose Pen, Eraser or Scroll.');
   for(const [id] of tools){const n=$(id);if(!n)continue;describe(n,hint.id);if(!['mwScrollSheet','ccMoveTool'].includes(id))n.setAttribute('aria-pressed',String(selected?.[0]===id));}
  }
  const observer=new MutationObserver(updateTool);for(const [id]of tools)if($(id))observer.observe($(id),{attributes:true,attributeFilter:['class',...(['mwScrollSheet','ccMoveTool'].includes(id)?['aria-pressed']:[])]});updateTool();
 }
 const root=$('studentAnswerUI'),submit=$('submitAnswer');
 if(root&&submit){
  const err=el('p','mw-human-error');err.id='mwHumanAnswerError';err.setAttribute('role','alert');err.hidden=true;root.after(err);describe(submit,err.id);
  const clear=()=>{err.hidden=true;for(const n of root.querySelectorAll('[aria-invalid]'))n.removeAttribute('aria-invalid');};
  root.addEventListener('input',clear);root.addEventListener('change',clear);new MutationObserver(clear).observe(root,{childList:true});
  // Existing submission handlers still validate and send. Only guide missing visible fields.
  document.addEventListener('click',event=>{
   if(!submit.contains(event.target)||event.defaultPrevented||submit.disabled)return;
   const fields=[...root.querySelectorAll('input:not([type=hidden]),select,textarea')].filter(n=>visible(n)&&!n.disabled);
   const radios=fields.filter(n=>n.type==='radio');const missing=fields.find(n=>n.type!=='radio'&&!n.value.trim())||(!radios.some(n=>n.checked)?radios[0]:null);
   if(!missing)return;event.preventDefault();event.stopImmediatePropagation();err.hidden=false;set(err,missing.type==='radio'||missing.tagName==='SELECT'?'Choose an answer first.':'Type your answer first.');missing.setAttribute('aria-invalid','true');describe(missing,err.id);missing.focus();
  },true);
 }
}
})();

/* Less, but better: clear hierarchy and compact, functional groups.
   Existing controls are retained; all classroom behaviours remain in their original handlers. */
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const copy=(node,value)=>{if(node&&node.textContent!==value)node.textContent=value;};
if(document.body.classList.contains('mw-teacher')){
 copy(document.querySelector('#mwLessonLibrary .mw-library-head p'),'Choose or create a lesson.');
 copy(document.querySelector('#mwLessonCard .mw-overview-help'),'Choose a question to edit or launch.');
 copy($('mwLaunchTimerHelp'),'Applies to all questions. Reveal answers after teaching, or opt into automatic reveal.');
 copy(document.querySelector('.mw-projector-launch-help'),'Launching opens the projector. Move it to your extended display.');
 copy(document.querySelector('.mw-question-selection>div>small:first-child'),'Selected:');
 copy(document.querySelector('#mwLessonCard .cardhead h2'),'Questions');
 // Group existing controls on both teaching surfaces without duplicating handlers or changing their IDs.
}
for(const prefix of ['mwSolution','mwProjected']){
 const bar=$(prefix+'Select')?.closest('.mw-mirror-tools');
 if(!bar||bar.dataset.ramsGrouped)continue;
 const groups=[
  ['Drawing tools',['Select','Pen','Eraser','Text','Shape']],
  ['Text formatting',['TextSize','Bold','Italic','Underline']],
  ['Ink colour and width',['Colour','Width']],
  ['Undo, redo and clear',['Undo','Redo','Clear']]
 ];
 bar.dataset.ramsGrouped='true';
 for(const [name,suffixes] of groups){
  const group=document.createElement('div');group.className='mw-rams-tool-group';group.setAttribute('role','group');group.setAttribute('aria-label',name);
  for(const suffix of suffixes){const node=$(prefix+suffix);if(node)group.append(node.parentElement===bar?node:node.closest('label')||node);}
  if(group.childNodes.length)bar.append(group);
 }
 copy($(prefix+'Select'),'Move');copy($(prefix+'Text'),'Text');
}
if(document.body.classList.contains('mw-pupil')){
 copy(document.querySelector('#joinBox .mw-welcome-copy'),'Learn together. Show your thinking.');
 const note=document.querySelector('#joinBox .mw-entry-note');
 if(note)copy(note,'Refreshing keeps your classroom and saved working.');
 // Keep the private conversation visible but compact when there are no messages and no reply is available.
 const panel=$('ccPrivateStudent'),thread=$('ccStudentThread'),reply=$('ccStudentChatText');
 if(panel&&thread&&reply){
  const update=()=>{
   const empty=thread.children.length===1&&thread.firstElementChild?.classList.contains('ccChatStatus');
   panel.classList.toggle('mw-rams-chat-idle',Boolean(empty&&reply.disabled&&!panel.classList.contains('cc-new-private')));
  };
  const observer=new MutationObserver(update);observer.observe(thread,{childList:true});observer.observe(reply,{attributes:true,attributeFilter:['disabled']});observer.observe(panel,{attributes:true,attributeFilter:['class']});update();
 }
}
})();

