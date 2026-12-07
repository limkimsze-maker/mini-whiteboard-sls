/* Built-in examples are copied into the teacher's editable lesson. */
(()=>{
'use strict';
const studio=window.MWQuestionStudio;if(!studio)return;
const $=id=>document.getElementById(id);
const button=(text,action)=>{const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=action;return b;};
const status=message=>{$('mwTemplateStatus').textContent=message;};
const styles=document.createElement('style');styles.textContent=`
.mw-template-banner{display:flex;align-items:center;justify-content:space-between;gap:18px;padding:18px 26px;background:#edf8ef;border-bottom:1px solid #cee5d3}.mw-template-banner strong{font-size:17px;color:#285c43}.mw-template-banner p{margin:5px 0 0;font-size:14px;color:#426e58;line-height:1.5}.mw-template-banner button{white-space:nowrap;background:#fff;color:#285c43;border:1px solid #9fc5ab}.mw-template-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:15px}.mw-template-card{background:white;border:1px solid #cbdde9;border-radius:16px;padding:17px;display:flex;flex-direction:column;gap:12px}.mw-template-card h3{font-size:19px;margin:0;color:#204e73}.mw-template-card p{margin:0;color:#526c81;font-size:14px}.mw-template-card small{color:#347458;font-weight:750}.mw-template-card img{width:100%;height:125px;object-fit:contain;background:#f3f8fc;border-radius:10px}.mw-template-card .mw-template-cover{height:125px;display:grid;place-items:center;background:#edf2ff;border-radius:10px;font-size:36px;color:#4967a0;font-weight:800}.mw-template-card button{margin-top:auto;background:#265c91;color:#fff}.mw-template-tools{display:flex;gap:10px;flex-wrap:wrap;margin-top:20px}.mw-template-tools button{background:#fff}.mw-template-save-note{font-size:13px!important;color:#526d82}.mw-template-choice{padding:19px;background:white;border:1px solid #d3e0eb;border-radius:14px}.mw-template-choice h3{margin-top:0}.mw-template-choice .mw-template-tools{margin-top:12px}#mwTemplateStatus{min-height:22px;color:#80561a;font-size:14px;margin:14px 0 0}.mw-template-banner[hidden]{display:none}@media(max-width:760px){.mw-template-grid{grid-template-columns:1fr}.mw-template-banner{align-items:flex-start;flex-direction:column;padding:17px}.mw-template-card img,.mw-template-card .mw-template-cover{height:100px}}
`;document.head.append(styles);
const banner=document.createElement('div');banner.hidden=true;
const picker=document.createElement('input');picker.id='mwOpenLessonFile';picker.type='file';picker.accept='.json,application/json';picker.hidden=true;document.body.append(picker);
const dialog=document.createElement('dialog');dialog.className='mw-dialog';dialog.id='mwTemplateDialog';dialog.setAttribute('aria-labelledby','mwTemplateHeading');dialog.innerHTML='<div class="mw-dialog-head"><h2 id="mwTemplateHeading">Lesson templates</h2><button type="button" id="mwCloseTemplates">Close</button></div><div id="mwTemplateContent"></div><p id="mwTemplateStatus" role="status" aria-live="polite"></p>';document.body.append(dialog);
$('mwCloseTemplates').onclick=()=>dialog.close();
window.addEventListener('mwStudioViewChanged',event=>{banner.hidden=event.detail.view!=='prepare';});
let cataloguePromise;
async function catalogue(){return cataloguePromise||(cataloguePromise=fetch('./examples/lesson-templates.json').then(response=>{if(!response.ok)throw Error('Examples could not load. Please try again.');return response.json();}).catch(error=>{cataloguePromise=null;throw error;}));}
function showDialog(){if(!dialog.open)dialog.showModal();status('');}
function meaningful(){return studio.getLesson().questions.some(q=>q.prompt||q.image||q.answerKey||(q.options||[]).some(Boolean));}
async function useLesson(lesson,mode){
 try{await studio.applyLesson(lesson,mode);dialog.close();$('mwLessonName').focus();}catch(error){status(error.message);}
}
function chooseLesson(lesson,source){
 showDialog();if(!studio.isReady()){status('Your lesson is still opening. Please try again in a moment.');return;}
 if(!meaningful()){useLesson(lesson,'replace');return;}
 const content=$('mwTemplateContent');content.replaceChildren();const box=document.createElement('div');box.className='mw-template-choice';const title=document.createElement('h3');title.textContent=lesson.title;const p=document.createElement('p');p.textContent='Start a new lesson, or add these '+lesson.questions.length+' questions to your current lesson. Your current lesson is kept as a draft when you start a new lesson.';const tools=document.createElement('div');tools.className='mw-template-tools';tools.append(button('Start new lesson',()=>useLesson(lesson,'replace')),button('Add to current lesson',()=>useLesson(lesson,'append')),button('Back',source==='template'?openGallery:()=>dialog.close()));box.append(title,p,tools);content.append(box);
}
async function openGallery(){
 showDialog();const content=$('mwTemplateContent');content.textContent='Loading examples…';
 try{
  const data=await catalogue();content.replaceChildren();const intro=document.createElement('p');intro.textContent='Every example includes a correct answer. Use a copy and edit it for your class; the original template stays available.';content.append(intro);const grid=document.createElement('div');grid.className='mw-template-grid';
  for(const item of data.templates){
   const card=document.createElement('article');card.className='mw-template-card';
   if(item.coverIndex!==null){const image=new Image();image.src=data.questions[item.coverIndex].image;image.alt='Example maths question diagram';card.append(image);}else{const cover=document.createElement('div');cover.className='mw-template-cover';cover.textContent='A · B · ✓';cover.setAttribute('aria-hidden','true');card.append(cover);}
   const h=document.createElement('h3');h.textContent=item.title;const p=document.createElement('p');p.textContent=item.description;const tag=document.createElement('small');tag.textContent=item.tag;const use=button('Use '+item.title,()=>chooseLesson({title:item.title,questions:item.questionIndices.map(index=>structuredClone(data.questions[index]))},'template'));card.append(tag,h,p,use);grid.append(card);
  }
  content.append(grid);const tools=document.createElement('div');tools.className='mw-template-tools';tools.append(button('Open saved lesson',()=>$('mwOpenLessonFile').click()));
  if(await studio.readPreviousLesson())tools.append(button('Restore previous lesson',async()=>{try{await studio.restorePreviousLesson();dialog.close();}catch(error){status(error.message);}}));
  const note=document.createElement('p');note.className='mw-template-save-note';note.textContent='Save lesson keeps your lesson together. You can also download a copy with all pictures and answers.';content.append(tools,note);
 }catch(error){content.textContent='';status(error.message);}
}
picker.onchange=async()=>{
 const file=picker.files[0];picker.value='';if(!file)return;showDialog();
 try{
  if(file.size>25*1024*1024)throw Error('Choose a lesson smaller than 25 MB.');
  const data=JSON.parse(await file.text());if(!Array.isArray(data.questions)||!data.questions.length||data.questions.length>100)throw Error('This file must contain 1–100 questions.');
  const lesson={title:String(data.title||file.name.replace(/\.json$/i,'')).slice(0,100),questions:data.questions.map(q=>window.MWQuestionModel.forExport(window.MWQuestionModel.normalize(q)))};chooseLesson(lesson,'file');
 }catch(error){status('Could not open this lesson. '+error.message);}
};
window.MWLessonTemplates=Object.freeze({openGallery});
})();

