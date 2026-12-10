/* One lesson workspace. Account-owned cloud records, device drafts and explicit saved versions. */
(()=>{'use strict';
if(!window.MWQuestionStudio||!window.MWClassroomUI)return;
const $=id=>document.getElementById(id),studio=window.MWQuestionStudio,records=window.MWLessonRecords,ui=window.MWClassroomUI;
document.body.classList.add('mw-unified');
const css=document.createElement('link');css.rel='stylesheet';css.href='./mini-whiteboard-lesson-library.css?v=20261205lessonpicker';document.head.append(css);
const shelf=document.createElement('section');shelf.id='mwLessonLibrary';shelf.className='card mw-lesson-library';
shelf.innerHTML=`<div class="mw-library-head"><div><h2>My lessons</h2><p>Choose a lesson, then launch any question. Your class PIN appears when you launch.</p></div><div class="mw-library-actions"><button class="primary" id="mwCreateLesson" type="button">New lesson</button><details class="mw-import-menu"><summary>Import & examples</summary><div><button id="mwExampleLesson" type="button">Use an example</button><button id="mwOpenLessonLibraryFile" type="button">Open lesson file</button></div></details></div></div><div class="mw-account-bar"><span id="mwAccountStatus">Opening your lessons…</span></div><div class="mw-library-toolbar"><label class="mw-search-label">Find a lesson<select id="mwSavedLessonPicker" disabled><option value="">Opening your lessons…</option></select></label><button id="mwShowDeletedLessons" type="button">Deleted lessons</button></div><p id="mwLessonLibraryStatus" role="status" aria-live="polite"></p><div id="mwLessonCards" class="mw-lesson-cards"></div>`;
$('mwRoomCard').before(shelf);
 // A single small lesson-options menu beside the picker; all existing operations stay available.
 const compactOptions=document.createElement('details');compactOptions.id='mwCompactLessonOptions';compactOptions.className='mw-lesson-more';
 const compactSummary=document.createElement('summary');compactSummary.textContent='⋯';compactSummary.title='Lesson options';compactSummary.setAttribute('aria-label','Lesson options');
 const compactMenu=document.createElement('div');compactMenu.id='mwCompactLessonMenu';
 const common=document.createElement('div');common.className='mw-compact-lesson-common';common.append($('mwCreateLesson'),$('mwExampleLesson'),$('mwOpenLessonLibraryFile'),$('mwShowDeletedLessons'));
 const itemActions=document.createElement('div');itemActions.id='mwCompactLessonActions';compactMenu.append(common,itemActions);compactOptions.append(compactSummary,compactMenu);shelf.querySelector('.mw-library-toolbar').append(compactOptions);
 compactMenu.addEventListener('click',event=>{if(event.target.closest('button'))compactOptions.open=false;});
const dialog=document.createElement('dialog');dialog.id='mwSaveLessonDialog';dialog.className='mw-dialog mw-save-lesson-dialog';dialog.setAttribute('aria-labelledby','mwSaveLessonHeading');
dialog.innerHTML=`<div class="mw-dialog-head"><h2 id="mwSaveLessonHeading">Save lesson</h2><button id="mwCloseSaveLesson" type="button">Cancel</button></div><form id="mwSaveLessonForm"><label for="mwSavedLessonName">Lesson name</label><input id="mwSavedLessonName" required maxlength="100" autocomplete="off" placeholder="e.g. P3 Fractions · Lesson 1"><p id="mwSaveLessonSummary"></p><label class="mw-download-choice"><input id="mwSaveLessonDownload" type="checkbox"> Download a copy with all pictures and answers</label><p id="mwSaveLessonError" role="alert"></p><button id="mwConfirmSaveLesson" class="primary" type="submit">Save lesson</button></form>`;document.body.append(dialog);
const history=document.createElement('dialog');history.id='mwLessonHistoryDialog';history.className='mw-dialog';history.setAttribute('aria-labelledby','mwHistoryHeading');history.innerHTML='<div class="mw-dialog-head"><h2 id="mwHistoryHeading">Saved versions</h2><button id="mwCloseHistory" type="button">Close</button></div><p>Restore a saved version as a draft. Your current saved version remains in this history.</p><div id="mwLessonVersions"></div><p id="mwVersionStatus" role="status"></p>';document.body.append(history);
let db,items=[],account=null,accountOffline=false,activeId='',ready=false,trash=false,switching=false,saving=false,launchAfterSave=false,autosaveTimer=0,serial=Promise.resolve(),operations=0;
const imageIds=new Map(),imageData=new Map(),recoveryHashes=new Map(),selected=()=>items.find(x=>x.id===activeId),fingerprint=()=>records.fingerprint(studio.getLesson());
const database=new Promise(resolve=>{try{const req=indexedDB.open('mini-whiteboard-prepared',1);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('trays'))req.result.createObjectStore('trays');};req.onsuccess=()=>resolve(req.result);req.onerror=()=>resolve(null);req.onblocked=()=>resolve(null);}catch{resolve(null);}});
const tell=text=>{$('mwLessonLibraryStatus').textContent=text;};
const setSync=(text,tone='')=>{for(const id of ['mwDraftSyncStatus','mwAccountStatus'])if($(id)){$(id).textContent=text;$(id).dataset.tone=tone;}};
const enqueue=fn=>{const task=serial.then(async()=>{operations++;try{return await fn();}finally{operations--;}});serial=task.catch(error=>{tell(error.message);if(history.open)$('mwVersionStatus').textContent=error.message;setSync(error.message,'warn');});return task;};
function tx(mode,fn){if(!db)return Promise.reject(Error('Device storage is unavailable. Download a lesson copy before leaving.'));return new Promise((resolve,reject)=>{const t=db.transaction('trays',mode);let value;fn(t.objectStore('trays'),v=>value=v);t.oncomplete=()=>resolve(value);t.onerror=()=>reject(Error('Device storage is full. Download your lesson to keep it.'));t.onabort=()=>reject(Error('Draft saving was interrupted. Keep this page open and download a copy.'));});}
const recoveryKey='mw-lesson-text-recovery';
function recoveryHash(image){if(!image)return '';if(!recoveryHashes.has(image))recoveryHashes.set(image,image.length+'-'+window.MWPodiumModel.hash(image));return recoveryHashes.get(image);}
function keepImmediateDraft(){
 if(!ready||switching||saving)return;
 try{const content=studio.getLesson();if(!records.meaningful(content))return;const questions=content.questions.map(q=>({...q,image:q.image?recoveryHash(q.image):''}));localStorage.setItem(recoveryKey,JSON.stringify({activeId,owner:account?.id||'',updatedAt:Date.now(),content:{title:content.title,questions}}));}catch{}
}
async function recoverImmediateDraft(){
 let saved;try{saved=JSON.parse(localStorage.getItem(recoveryKey)||'null');}catch{return;}
 if(!saved||saved.activeId!==activeId||saved.owner!==(account?.id||'')||saved.updatedAt<=(selected()?.localChangedAt||selected()?.updatedAt||0))return;
 const pool=new Map();for(const q of [...studio.getLesson().questions,...(selected()?.questions||[])])if(q.image)pool.set(recoveryHash(q.image),q.image);
 const content=structuredClone(saved.content);for(const q of content.questions){if(q.image&&!pool.has(q.image))return;q.image=q.image?pool.get(q.image):'';}
 switching=true;try{await studio.applyLesson(content,'replace','live');}finally{switching=false;}
}
const visible=item=>!item.cloudOwner||item.cloudOwner===account?.id;
async function metadata(){if(db)await tx('readwrite',s=>s.put({activeId,owner:account?.id||''},'lessonLibrarySelection'));}
async function write(item){if(db)await tx('readwrite',s=>s.put(item,'lesson:'+item.id));items=items.filter(x=>x.id!==item.id);items.push(item);await metadata();}
async function api(path,body){const res=await fetch(window.MINI_WHITEBOARD_WORKER_URL+path,{method:body===undefined?'GET':'POST',headers:body===undefined?{}:{'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)}),credentials:'same-origin',signal:AbortSignal.timeout(20000)});const data=await res.json().catch(()=>({}));if(!res.ok){const e=Error(data.error||'Your lessons could not connect. Your local draft is safe.');e.status=res.status;throw e;}return data;}
function summary(item){return item.questions?records.summary(item):{total:item.total,ready:item.ready,pictures:item.pictures};}
function date(value){return new Intl.DateTimeFormat('en-SG',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Singapore'}).format(new Date(value));}
function button(text,fn,cls){const b=document.createElement('button');b.type='button';b.textContent=text;if(cls)b.className=cls;b.onclick=()=>Promise.resolve(fn()).catch(error=>{tell(error.message);setSync(error.message,'warn');});return b;}
function accountText(){return account?(accountOffline?'Offline — drafts stay on this device until connection returns.':'Private lessons · '+account.label):'Lessons are saved on this device. Download a copy to use on another device.';}
function render(){
 const root=$('mwLessonCards');root.replaceChildren();root.hidden=!trash;
 const item=selected();itemActions.replaceChildren();
 if(item&&!trash){
  itemActions.append(button('Save / rename lesson',()=>openSave()),button('Duplicate lesson',()=>duplicate(item)),button('Download a copy',()=>downloadItem(item)));
  if(item.cloudOwner)itemActions.append(button('Saved versions',()=>showHistory(item)));else if(item.savedCopy)itemActions.append(button('Restore last saved copy',()=>restoreLocal(item)));
  itemActions.append(button('Move to Deleted lessons',()=>remove(item)));
 }else if(!trash)itemActions.append(button('Save / name lesson',()=>openSave()));
 
 const list=items.filter(x=>visible(x)&&!!x.deletedAt===trash).sort((a,b)=>b.updatedAt-a.updatedAt);
 for(const item of (trash?list:[])){
  const info=summary(item),card=document.createElement('article');card.className='mw-lesson-tile';card.dataset.selected=String(item.id===activeId);card.dataset.lessonId=item.id;
  const cover=document.createElement('div');cover.className='mw-lesson-cover';const image=item.questions?.find(q=>q.image)?.image||item.cover;
  if(image){const img=new Image();img.src=image;img.alt='';cover.append(img);}else{cover.textContent='✎';cover.setAttribute('aria-hidden','true');}
  const title=document.createElement('h3');title.textContent=item.title;const description=document.createElement('p');description.textContent=info.total+' question'+(info.total===1?'':'s')+' · '+info.ready+' ready';
  const badge=document.createElement('span');badge.className='mw-lesson-badge';badge.textContent=item.pendingSync?'Saved on device · sync pending':item.draft?'Draft':info.ready===info.total?'Ready to teach':'Includes unfinished questions';
  const edited=document.createElement('small');edited.textContent='Edited '+date(item.updatedAt);const tools=document.createElement('div');tools.className='mw-lesson-tile-tools';
  if(trash)tools.append(button('Restore lesson',()=>recover(item)));
  else{
   const open=button('Select lesson',()=>choose(item.id),'mw-select-lesson');open.setAttribute('aria-label','Select lesson '+item.title);tools.append(open);
   const more=document.createElement('details');more.className='mw-lesson-more';const label=document.createElement('summary');label.textContent='Lesson options';const menu=document.createElement('div');
   menu.append(button('Edit',()=>choose(item.id,true)),button('Duplicate',()=>duplicate(item)),button('Download a copy',()=>downloadItem(item)));
   if(item.cloudOwner)menu.append(button('Saved versions',()=>showHistory(item)));else if(item.savedCopy)menu.append(button('Restore last saved copy',()=>restoreLocal(item)));
   menu.append(button('Move to Deleted lessons',()=>remove(item)));more.append(label,menu);tools.append(more);
  }
  card.append(cover,title,description,badge,edited,tools);root.append(card);
 }
 if(trash&&!list.length){const empty=document.createElement('p');empty.className='mw-library-empty';empty.textContent=trash?'No deleted lessons.': 'Create a lesson, use an example, or open a lesson file to begin.';root.append(empty);}
 $('mwShowDeletedLessons').textContent=trash?'Back to lessons':'Deleted lessons';$('mwCreateLesson').disabled=!ready||saving;$('mwExampleLesson').disabled=!ready||saving;$('mwOpenLessonLibraryFile').disabled=!ready||saving;
 const picker=$('mwSavedLessonPicker'),available=items.filter(x=>visible(x)&&!x.deletedAt).sort((a,b)=>b.updatedAt-a.updatedAt);
 picker.replaceChildren(new Option(trash?'Return to My lessons to choose':available.length?'Choose a saved lesson…':'No saved lessons yet',''));
 for(const item of available)picker.append(new Option(item.title+(item.draft?' (draft)':''),item.id));
 picker.value=!trash&&available.some(x=>x.id===activeId)?activeId:'';
 picker.disabled=!ready||saving||trash||!available.length;
 $('mwStudioView').textContent='Save lesson';$('mwLessonCard').hidden=!selected()&&!records.meaningful(studio.getLesson());
}
async function uploadImage(data){
 if(!data)return '';if(imageIds.has(data))return imageIds.get(data);
 const parts=data.match(/^data:(image\/(?:png|jpeg|webp));base64,(.*)$/);if(!parts)throw Error('This question image could not be saved.');
 const bytes=Uint8Array.from(atob(parts[2]),c=>c.charCodeAt(0)),res=await fetch(window.MINI_WHITEBOARD_WORKER_URL+'/api/lesson-images',{method:'POST',headers:{'Content-Type':parts[1]},body:bytes,credentials:'same-origin',signal:AbortSignal.timeout(20000)}),result=await res.json();
 if(!res.ok){const e=Error(result.error||'Question image could not sync. Your draft is saved on this device.');e.status=res.status;throw e;}imageIds.set(data,result.id);imageData.set(result.id,data);return result.id;
}
async function cloudContent(item){const content=records.lesson(item);for(const q of content.questions)q.image=await uploadImage(q.image);return content;}
async function hydrate(content){
 const copy=structuredClone(content);for(const q of copy.questions){if(!q.image)continue;const id=q.image;if(imageData.has(id)){q.image=imageData.get(id);continue;}
  const response=await fetch(window.MINI_WHITEBOARD_WORKER_URL+'/api/lesson-images/'+id,{credentials:'same-origin',signal:AbortSignal.timeout(20000)});if(!response.ok)throw Error('A question image could not open. Try again when connected.');const blob=await response.blob();q.image=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(Error('Question image could not be read.'));r.readAsDataURL(blob);});imageIds.set(q.image,id);imageData.set(id,q.image);
 }return copy;
}
async function sync(item){
 if(!account||item.cloudOwner!==account.id||!item.pendingSync)return item;
 setSync('Saving to your account…');
 try{
  const result=await api('/api/lessons/'+item.id,{revision:item.cloudRevision||0,mutationId:item.mutationId,content:await cloudContent(item),draft:item.draft});
  const synced={...item,...result.lesson,cloudRevision:result.lesson.revision,pendingSync:false,conflict:false};await write(synced);accountOffline=false;setSync(item.draft?'Draft saved to your account':'Lesson saved to your account','ok');render();return synced;
 }catch(error){
  accountOffline=!error.status;const failed={...item,conflict:error.status===409};await write(failed);render();
  const message=error.status===409?'Another device changed this lesson. Your edits are safe here. Use Lesson options → Duplicate to keep both versions.':error.status===401?'Sign in again to sync. Your draft is saved on this device.':'Draft saved on this device · '+(navigator.onLine?'Waiting to sync.':'Offline. It will sync when you reconnect.');
  setSync(message,'warn');if(error.status===409)tell(message);if(error.status&&error.status!==401&&error.status!==409)tell(error.message);return failed;
 }
}
async function persist(draft=true){
 const content=studio.getLesson();if(!records.meaningful(content))return selected();
 const previous=selected(),fp=records.fingerprint(content);
 if(previous?.questions&&records.fingerprint(previous)===fp&&(draft||previous.draft===draft))return previous.pendingSync?sync(previous):previous;
 if(!activeId)activeId=crypto.randomUUID();
 const item={...records.record(content,{id:activeId,draft,createdAt:previous?.createdAt}),cloudOwner:previous?.cloudOwner||account?.id||'',cloudRevision:previous?.cloudRevision||0,pendingSync:!!account,mutationId:crypto.randomUUID(),savedCopy:draft?previous?.savedCopy:content,savedFingerprint:draft?previous?.savedFingerprint:fp,deletedAt:null,localChangedAt:Date.now()};
 await write(item);render();setSync(account?'Draft saved on this device · syncing…':draft?'Draft saved on this device':'Lesson saved on this device',account?'':'ok');return sync(item);
}
function edit(){ui.showEditor();render();}
async function loadItem(item){
 if(item.cloudOwner&&!item.pendingSync&&account){
  try{const result=await api('/api/lessons/'+item.id),content=await hydrate(result.content);const record={...item,...records.record(content,{id:item.id,draft:result.lesson.draft,createdAt:result.lesson.createdAt}),...result.lesson,localChangedAt:result.lesson.updatedAt,cloudOwner:account.id,cloudRevision:result.lesson.revision,pendingSync:false,...(!result.lesson.draft?{savedCopy:content,savedFingerprint:records.fingerprint(content)}:{})};await write(record);return record;}catch(error){if(!item.questions||error.status)throw error;setSync('Offline — opening the copy saved on this device.','warn');}
 }
 if(!item.questions)throw Error('Connect to open this lesson on this device.');if(!item.draft&&!item.savedFingerprint){item={...item,savedCopy:records.lesson(item),savedFingerprint:records.fingerprint(item)};await write(item);}return item;
}
async function choose(id,preparing=false){
 return enqueue(async()=>{clearTimeout(autosaveTimer);$('mwQuestionTray').inert=true;switching=true;
  try{if(ready)await persist(true);let item=items.find(x=>x.id===id&&visible(x)&&!x.deletedAt);if(!item)return;tell('Opening “'+item.title+'”…');item=await loadItem(item);await studio.applyLesson(item,'replace',preparing?'prepare':'live');activeId=item.id;await metadata();edit();tell('“'+item.title+'” selected. Choose any ready question and launch.');render();}finally{switching=false;$('mwQuestionTray').inert=false;}
 });
}
async function newLesson(){return enqueue(async()=>{clearTimeout(autosaveTimer);await persist(true);switching=true;try{await studio.applyLesson({title:'My new lesson',questions:[window.MWQuestionModel.forExport(window.MWQuestionModel.create())]});activeId='';await metadata();edit();$('mwPrompt').focus({preventScroll:true});tell('Enter your first question. Use Save lesson to give it a name.');}finally{switching=false;}});}
function portableDownload(input){const content=records.lesson(input),file={format:'mini-whiteboard-question-tray',version:2,...content},blob=new Blob([JSON.stringify(file,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=(content.title.replace(/[^a-zA-Z0-9_-]+/g,'_').slice(0,70)||'Mini_Whiteboard_Lesson')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
async function downloadItem(item){portableDownload(await loadItem(item));tell('Lesson file downloaded with all questions, pictures and answers.');}
function openSave(launch=false){
 if(!ready||saving)return;launchAfterSave=launch;const content=studio.getLesson();if(!records.meaningful(content)){tell('Add a question or picture first.');edit();$('mwPrompt').focus();return;}
 $('mwSavedLessonName').value=content.title;const info=records.summary(content);$('mwSaveLessonSummary').textContent=info.total+' question'+(info.total===1?'':'s')+' · '+info.ready+' ready to teach. '+(account?'Saved privately to your account.':'Saved on this device. Download a copy to use on another device.')+(info.ready<info.total?' Unfinished questions stay as drafts.':'');
 $('mwSaveLessonError').textContent='';$('mwConfirmSaveLesson').textContent=launch?'Save & launch':'Save lesson';dialog.showModal();$('mwSavedLessonName').focus();$('mwSavedLessonName').select();
}
async function save(){
 if(saving)return;const title=$('mwSavedLessonName').value.trim();if(!title){$('mwSaveLessonError').textContent='Give your lesson a name.';return;}
 saving=true;clearTimeout(autosaveTimer);$('mwConfirmSaveLesson').disabled=true;
 try{await enqueue(async()=>{studio.setTitle(title);clearTimeout(autosaveTimer);const item=await persist(false);if(item?.conflict)throw Error('Another device changed this lesson. Cancel and use Lesson options → Duplicate to keep your edits.');if($('mwSaveLessonDownload').checked)portableDownload(studio.getLesson());dialog.close();ui.showClassroom();render();tell('“'+title+'” saved. Select a question and launch whenever you are ready.');if(launchAfterSave){launchAfterSave=false;studio.launchSelected();}});}catch(error){$('mwSaveLessonError').textContent=error.message;}finally{saving=false;$('mwConfirmSaveLesson').disabled=false;render();}
}
async function duplicate(item){return enqueue(async()=>{clearTimeout(autosaveTimer);await persist(true);item=await loadItem(items.find(x=>x.id===item.id)||item);const copy={...records.record({...item,title:item.title.slice(0,88)+' (copy)'},{draft:true}),cloudOwner:account?.id||'',cloudRevision:0,pendingSync:!!account,mutationId:crypto.randomUUID(),deletedAt:null};await write(copy);await sync(copy);if(item.conflict){const latest=await api('/api/lessons/'+item.id),content=await hydrate(latest.content);await write({...item,...content,...latest.lesson,cloudRevision:latest.lesson.revision,pendingSync:false,conflict:false,...(!latest.lesson.draft?{savedCopy:content,savedFingerprint:records.fingerprint(content)}:{})});}switching=true;try{await studio.applyLesson(copy);activeId=copy.id;await metadata();edit();tell('Independent copy created. Rename and edit it freely.');}finally{switching=false;}});}
async function remove(item){return enqueue(async()=>{clearTimeout(autosaveTimer);if(item.id===activeId)await persist(true);item=items.find(x=>x.id===item.id)||item;
 if(item.cloudOwner){item=await sync(item);if(item.pendingSync)throw Error('Connect and finish syncing before moving this lesson. Your edits are safe.');const result=await api('/api/lessons/'+item.id+'/trash',{revision:item.cloudRevision,mutationId:crypto.randomUUID()});item={...item,...result.lesson,cloudRevision:result.lesson.revision};}else item={...item,deletedAt:Date.now()};await write(item);
 if(activeId===item.id){activeId='';switching=true;try{await studio.applyLesson({title:'My new lesson',questions:[window.MWQuestionModel.forExport(window.MWQuestionModel.create())]},'replace','live');}finally{switching=false;}ui.showClassroom();await metadata();}render();tell('Lesson moved to Deleted lessons. You can restore it there.');});}
async function recover(item){return enqueue(async()=>{if(item.cloudOwner){const result=await api('/api/lessons/'+item.id+'/recover',{revision:item.cloudRevision,mutationId:crypto.randomUUID()});item={...item,...result.lesson,cloudRevision:result.lesson.revision};}else item={...item,deletedAt:null};await write(item);render();tell('Lesson restored. Open Back to lessons to select it.');});}
async function refresh(trashOnly=false){
 if(account){const result=await api('/api/lessons'+(trashOnly?'?trash=1':''));for(const meta of result.lessons){const cached=items.find(x=>x.id===meta.id);if(cached?.pendingSync)continue;const item={...cached,...meta,format:'mini-whiteboard-saved-lesson',cloudOwner:account.id,cloudRevision:meta.revision};if(cached?.cloudRevision!==meta.revision){delete item.questions;delete item.savedCopy;}await write(item);}
  const remoteIds=new Set(result.lessons.map(x=>x.id));for(const cached of [...items])if(cached.cloudOwner===account.id&&!cached.pendingSync&&!!cached.deletedAt===trashOnly&&!remoteIds.has(cached.id)){items=items.filter(x=>x.id!==cached.id);if(db)await tx('readwrite',s=>s.delete('lesson:'+cached.id));}
 }render();
}
async function showHistory(item){history.showModal();$('mwLessonVersions').textContent='Opening saved versions…';$('mwVersionStatus').textContent='';try{const data=await api('/api/lessons/'+item.id+'/versions');$('mwLessonVersions').replaceChildren();for(const version of data.versions){const row=document.createElement('div');row.className='mw-version-row';const label=document.createElement('span');label.textContent=version.title+' · '+date(version.createdAt);row.append(label,button('Restore this version',()=>restoreVersion(item,version.revision)));$('mwLessonVersions').append(row);}if(!data.versions.length)$('mwLessonVersions').textContent='No explicit saves yet. Use Save lesson to create a recoverable version.';}catch(error){$('mwVersionStatus').textContent=error.message;}}
async function restoreVersion(item,version){return enqueue(async()=>{clearTimeout(autosaveTimer);await persist(true);item=items.find(x=>x.id===item.id)||item;item=await sync(item);if(item.pendingSync)throw Error('Sync your draft before restoring a saved version.');const result=await api('/api/lessons/'+item.id+'/restore',{revision:item.cloudRevision,mutationId:crypto.randomUUID(),version});const content=await hydrate(result.content),record={...item,...content,...result.lesson,cloudRevision:result.lesson.revision,pendingSync:false};await write(record);switching=true;try{await studio.applyLesson(record);activeId=item.id;await metadata();edit();history.close();tell('Saved version restored as a draft. Your previous saves remain in Saved versions.');}finally{switching=false;}});}
async function restoreLocal(item){return enqueue(async()=>{if(!item.savedCopy)return;clearTimeout(autosaveTimer);await persist(true);switching=true;try{await studio.applyLesson(item.savedCopy);activeId=item.id;await persist(true);edit();tell('Last saved copy restored as a draft.');}finally{switching=false;}});}
window.MWLessonLibrary=Object.freeze({beforeReplace:async()=>{if(!switching&&ready)await enqueue(()=>persist(true));},lessonId:()=>activeId});
$('mwCreateLesson').onclick=()=>newLesson().catch(e=>tell(e.message));$('mwExampleLesson').onclick=()=>{edit();window.MWLessonTemplates.openGallery();};$('mwOpenLessonLibraryFile').onclick=()=>$('mwOpenLessonFile').click();$('mwSavedLessonPicker').onchange=async e=>{const picker=e.target,id=picker.value;if(!id){picker.value=activeId;return;}picker.disabled=true;try{await choose(id);}catch(error){tell(error.message);}finally{render();}};
$('mwShowDeletedLessons').onclick=async()=>{trash=!trash;try{await refresh(trash);}catch(error){tell(error.message);render();}};
$('mwStudioView').addEventListener('click',event=>{event.preventDefault();event.stopImmediatePropagation();openSave();},true);
// Launching a ready question is independent of saving a named lesson. Draft autosave still runs.
$('mwCloseSaveLesson').onclick=()=>{launchAfterSave=false;dialog.close();};$('mwSaveLessonForm').onsubmit=event=>{event.preventDefault();save();};$('mwCloseHistory').onclick=()=>history.close();
window.addEventListener('mwLessonDraftChanged',()=>{if(!ready||switching||saving)return;keepImmediateDraft();setSync('Saving draft…');clearTimeout(autosaveTimer);autosaveTimer=setTimeout(()=>enqueue(()=>persist(true)).catch(()=>{}),1200);});
window.addEventListener('mwLessonOpened',async event=>{if(switching||!ready)return;if(event.detail.mode!=='append')activeId='';await metadata();edit();clearTimeout(autosaveTimer);autosaveTimer=setTimeout(()=>enqueue(()=>persist(true)).catch(()=>{}),1200);});
window.addEventListener('online',()=>{enqueue(async()=>{if(!account)return;for(const item of [...items])if(item.cloudOwner===account.id&&item.pendingSync&&!item.conflict)await sync(item);await refresh();}).catch(()=>{});});
setInterval(()=>{if(operations||saving||switching||!account||!navigator.onLine)return;const pending=items.filter(item=>item.cloudOwner===account.id&&item.pendingSync&&!item.conflict&&!item.deletedAt);if(pending.length)enqueue(async()=>{for(const item of pending)await sync(item);}).catch(()=>{});},20000);
window.addEventListener('offline',()=>{accountOffline=true;setSync('Offline — your draft stays on this device.','warn');});
let initialising=false;
async function initialise(){
 if(initialising||!studio.isReady())return;initialising=true;db=await database;
 try{
  let meta;if(db){const stored=await tx('readonly',(s,done)=>{let all,selection;const a=s.getAll();a.onsuccess=()=>{all=a.result;done({all,selection});};const m=s.get('lessonLibrarySelection');m.onsuccess=()=>{selection=m.result;done({all,selection});};});items=stored.all.filter(x=>x?.format==='mini-whiteboard-saved-lesson');meta=stored.selection;}
  try{const result=await api('/api/lesson-account');account=result.user;}catch{accountOffline=true;if(meta?.owner)account={id:meta.owner,label:'Offline account'};}
  const previous=items.find(x=>x.id===meta?.activeId);
  if(previous&&visible(previous)){activeId=previous.id;}else if(previous?.cloudOwner){switching=true;await studio.applyLesson({title:'My new lesson',questions:[window.MWQuestionModel.forExport(window.MWQuestionModel.create())]},'replace','live');switching=false;}
  ready=true;setSync(accountText());
  await recoverImmediateDraft();
  // The editor's fast local backup may be newer than the debounced named/cloud draft after refresh.
  if(activeId&&selected()?.questions&&records.meaningful(studio.getLesson())&&records.fingerprint(studio.getLesson())!==records.fingerprint(selected()))await persist(true);
  if(account&&!accountOffline){for(let item of [...items]){if(!item.cloudOwner&&!item.deletedAt&&item.questions){item={...item,cloudOwner:account.id,cloudRevision:0,pendingSync:true,mutationId:crypto.randomUUID(),...(!item.draft?{savedCopy:records.lesson(item),savedFingerprint:records.fingerprint(item)}:{})};await write(item);}if(item.cloudOwner===account.id&&item.pendingSync&&!item.conflict)await sync(item);}await refresh();}
  if(activeId&&selected()&&!selected().pendingSync){const item=await loadItem(selected());switching=true;await studio.applyLesson(item,'replace','live');switching=false;ui.showClassroom();}
  render();if(!activeId&&records.meaningful(studio.getLesson()))await persist(true);
 }catch(error){ready=true;switching=false;tell(error.message);render();}
}
window.addEventListener('mwStudioReady',initialise);initialise();
})();

