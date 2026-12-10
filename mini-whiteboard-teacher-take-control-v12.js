/* V12 · Teacher Take Control.
 * Authenticated live teacher can assist ONE pupil. Original V11 private
 * annotations still coexist. Teacher work is saved as original pupil
 * work events with by:'teacher', and cannot come from a pupil's socket.
 */
(function(){
'use strict';
if(new URLSearchParams(location.search).get('mode')==='projector')return;
const $=id=>document.getElementById(id);
const teacherCanvas=$('teacherCanvas'),pupilCanvas=$('studentCanvas'),
      pupilView=$('studentView'),teacherStage=$('ccTeacherCanvasWrap');
if(!teacherCanvas||!pupilCanvas||!pupilView||!teacherStage)return;
let activeId='',activeQuestion='',enabledOnPupil=false,pending=false,
    tool='pen',pointer=null,color='#ad3142',thickness=5,objectKind='counter',highlightColour='#fff100',textSize=30,bold=false,italic=false,underline=false;
const modes=[['off','Inspect'],['move','Move object'],['add','Add object'],['remove','Remove object'],['pen','Pen'],['highlighter','Highlighter'],['line','╱ Straight line'],['arrow','↗ Arrow'],['rectangle','□ Rectangle'],['ellipse','○ Ellipse'],['triangle','△ Triangle'],['double','Double arrow'],['tick','Tick'],['cross','Cross'],['text','Text'],['erase','Eraser']];
const kinds=[['counter','Counter'],['one','One'],['ten','Ten'],['hundred','Hundred'],['half','½ fraction'],['third','⅓ fraction'],['quarter','¼ fraction'],['numberLine','Number line']];
const canHelp=()=>state.role==='teacher'&&!!state.question&&!!state.selected&&(state.mode==='demo'||liveReady());
const myPage=()=>Math.max(1,Math.min(3,Number(teacherCanvas.dataset.ccWorkbookPage)||1));
const uid=()=>('tc'+Date.now().toString(36)+Math.random().toString(36).slice(2,7));
const validCurrent=()=>activeId===state.selected&&activeQuestion===state.question?.id;
const liveReady=()=>state.mode==='live'&&state.ws?.readyState===1;
const xy=e=>{const r=overlay.getBoundingClientRect();return{x:Math.min(1000,Math.max(0,(e.clientX-r.left)/r.width*1000)),y:Math.min(600,Math.max(0,(e.clientY-r.top)/r.height*600))}};
const tNow=()=>Math.max(0,Date.now()-(state.question?.startedAt||Date.now()));
const existingObjects=()=>window.ccMathWorkbookModel?.(state.selectedEvents||[],Infinity,myPage())?.objects||[];
const qName=()=>state.pupils.get(state.selected)?.name||'selected pupil';

window.ccPupilTeacherTakeoverActive=false;
const css=document.createElement('style');
css.textContent=[
'#ccTeacherTakeover{margin:10px 0;padding:12px;background:#f6fafc;border:1px solid #b5d7d9;border-radius:12px}',
'#ccTeacherTakeover h3{font:850 15px system-ui;margin:0 0 5px;color:#144e59}',
'#ccTeacherTakeover p{font:12px/1.45 system-ui;color:#456c73;margin:6px 0 10px}',
'#ccTeacherTakeover .cc-take-row{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:6px 0}',
'#ccTeacherTakeover button,#ccTeacherTakeover select{border-radius:8px;border:1px solid #9dbfc2;padding:8px 10px;min-height:39px;background:white;color:#225b64;font:750 12px system-ui}',
'#ccTeacherTakeover button[aria-pressed=true]{background:#116c79;color:white;border-color:#116c79}',
'#ccTeacherTakeover button:disabled{opacity:.44;cursor:not-allowed}',
'#ccTeacherTakeover #ccTakeStatus{font:750 12px/1.45 system-ui;color:#28586b;background:#e5f3f5;padding:8px;border-radius:8px}',
'#ccTeacherTakeover #ccTakeStatus[data-active=true]{background:#fef0c6;color:#735517}',
'#ccTeacherTakeover input[type=color]{width:35px;height:35px;padding:1px}',
'#ccTakeOverlay{z-index:26;position:absolute;inset:0;width:100%;height:100%;touch-action:none;pointer-events:none}',
'#ccPupilTakeoverBanner{display:block;background:#fff2c8;color:#70501b;border:2px solid #d6a844;padding:13px;margin:9px 0;border-radius:12px;font:850 15px/1.5 system-ui}',
'#ccPupilTakeoverBanner[hidden]{display:none!important}',
'#studentView.ccTakeoverLocked .studentBoard,#studentView.ccTakeoverLocked #studentAnswerUI,#studentView.ccTakeoverLocked #submitAnswer{opacity:.79}',
'#studentView.ccTakeoverLocked #studentCanvas{cursor:not-allowed!important}'
].join('\n');document.head.append(css);
const box=document.createElement('section');box.id='ccTeacherTakeover';
box.innerHTML='<h3>Write directly on pupil’s work</h3><p>Just choose a tool and write. The teacher has priority while drawing; the pupil can continue automatically when you stop.</p><div class="cc-take-row" id="ccTakeTools"></div><div class="cc-take-row"><label for="ccTakeKind">Maths objects</label><select id="ccTakeKind"></select><label for="ccTakeColor">Ink colour</label><input id="ccTakeColor" type="color" value="#ad3142"><label for="ccTakeWidth">Size</label><input id="ccTakeWidth" type="range" min="2" max="16" value="5" style="width:80px"></div><div id="ccTakeStatus" role="status">Choose a pupil to assist.</div><p>Your pen, text and object changes appear live on this pupil’s screen. Private messages remain available throughout.</p>';
const legacyAnnotation=$('ccTeacherAnnotation');if(legacyAnnotation){const advanced=document.createElement('details');advanced.className='cc-take-advanced';const summary=document.createElement('summary');summary.textContent='More annotation tools';legacyAnnotation.before(box,advanced);advanced.append(summary,legacyAnnotation);}
if(!box.isConnected)teacherStage.before(box);
const toolRow=$('ccTakeTools'),buttons=new Map();
for(const [key,label] of modes){const button=document.createElement('button');button.type='button';button.textContent=label;button.dataset.tool=key;button.setAttribute('aria-pressed','false');button.onclick=()=>{tool=key;render();};buttons.set(key,button);toolRow.append(button)}
const shapeSelect=document.createElement('select');shapeSelect.setAttribute('aria-label','Shapes');shapeSelect.add(new Option('Shapes',''));for(const k of ['line','arrow','double','rectangle','ellipse','triangle','tick','cross']){const b=buttons.get(k);shapeSelect.add(new Option(b.textContent,k));b.hidden=true;}shapeSelect.onchange=()=>{if(shapeSelect.value){tool=shapeSelect.value;render();}};toolRow.append(shapeSelect);
const hi=document.createElement('select');hi.setAttribute('aria-label','Highlighter colour');hi.innerHTML=window.MWAnnotationUI.options();hi.onchange=()=>{highlightColour=hi.value;tool='highlighter';render();};buttons.get('highlighter').after(hi);
const ts=document.createElement('select');ts.setAttribute('aria-label','Text size');for(const n of [20,30,40,54])ts.add(new Option('Text '+n,String(n)));ts.value='30';ts.onchange=()=>{textSize=Number(ts.value);tool='text';render();};toolRow.append(ts);for(const [key,label] of [['bold','B'],['italic','I'],['underline','U']]){const b=document.createElement('button');b.type='button';b.textContent=label;b.title=key;b.setAttribute('aria-pressed','false');b.onclick=()=>{const value=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',String(value));if(key==='bold')bold=value;if(key==='italic')italic=value;if(key==='underline')underline=value;};toolRow.append(b);}
const mathPicker=$('ccTakeKind');mathPicker.add(new Option('Maths objects',''));for(const [kind,label] of kinds){mathPicker.add(new Option(label,kind));}mathPicker.add(new Option('Move object','move'));mathPicker.add(new Option('Remove object','remove'));for(const k of ['move','add','remove'])buttons.get(k).hidden=true;mathPicker.onchange=e=>{const v=e.target.value;if(v==='move'||v==='remove')tool=v;else if(v){objectKind=v;tool='add';}else return;render();};
$('ccTakeColor').oninput=e=>color=e.target.value;
$('ccTakeWidth').oninput=e=>thickness=Number(e.target.value)||5;
const overlay=document.createElement('canvas');overlay.id='ccTakeOverlay';overlay.width=1000;overlay.height=600;
teacherStage.append(overlay);
const banner=document.createElement('div');banner.id='ccPupilTakeoverBanner';banner.hidden=true;
banner.textContent='Your teacher is writing on your whiteboard. Watch the working. You can continue as soon as your teacher finishes.';
$('studentActivity')?.prepend(banner);
const setMessage=t=>{$('ccTakeStatus').textContent=t};
function render(){
 const active=validCurrent();
 box.hidden=state.role!=='teacher';
 const ready=canHelp();
 $('ccTakeStatus').dataset.active=String(active);
 if(!pending){
  if(active)setMessage('Writing live for '+qName()+' · Pupil editing pauses automatically.');
  else setMessage(state.selected?'Ready to write on '+qName()+'’s work.':'Select a pupil to assist.');
 }
 for(const [key,b] of buttons){b.setAttribute('aria-pressed',String(tool===key));b.disabled=!ready}
 overlay.style.pointerEvents=ready&&tool!=='off'?'auto':'none';
 shapeSelect.value=shapeTools.has(tool)?tool:'';hi.disabled=shapeSelect.disabled=ts.disabled=!ready;overlay.style.cursor=window.MWAnnotationUI.cursor(tool==='erase'||tool==='remove'?'eraser':tool,highlightColour);
 mathPicker.value=tool==='add'?objectKind:tool==='move'||tool==='remove'?tool:'';mathPicker.disabled=!ready;
 $('ccTakeColor').disabled=!ready;
 $('ccTakeWidth').disabled=!ready;
 pupilView.classList.toggle('ccTakeoverLocked',enabledOnPupil);
 banner.hidden=!enabledOnPupil;
}
function returnControl(){
 if(!activeId)return;
 const id=activeId,qid=activeQuestion;
 activeId='';activeQuestion='';pointer=null;
 if(state.mode==='live'&&liveReady()){
  pending=false;send({type:'takeoverControl',id,questionId:qid,enabled:false});
 }else pending=false;
 render();
}
function beginGesture(){
 if(!canHelp())return false;
 if(validCurrent())return true;
 activeId=state.selected;activeQuestion=state.question.id;pending=false;
 if(liveReady())send({type:'takeoverControl',id:activeId,questionId:activeQuestion,enabled:true,automatic:true});
 render();return true;
}
function sendInk(event){
 if(!validCurrent()||!state.question)return;
 if(state.mode==='demo'){
  const p=state.pupils.get(activeId);
  event.by='teacher';event.at=tNow();
  if(p){p.events=p.events||[];p.events.push(event);state.selectedEvents=p.events.slice();renderSelected();renderGrid();}
  setMessage('Demo teacher action recorded. Live delivery requires Worker V12.');
  return;
 }
 if(!liveReady()){setMessage('Connection unavailable. No change was sent.');return}
 send({type:'takeoverInk',id:activeId,questionId:activeQuestion,clientId:uid(),event});
}
function hitObject(point){
 const objects=existingObjects();
 let best=null,dist=55;
 for(const o of objects){
  const size=o.kind==='numberLine'?110:o.kind==='hundred'?80:o.kind==='ten'?65:40;
  const d=Math.hypot(point.x-o.x,point.y-o.y);
  if(d<Math.max(35,size)&&d<dist){best=o;dist=d}
 }
 return best;
}
function nearStroke(point){
 const record=window.ccAnnotationStateForPupil?.(state.selected);
 const masked=new Set(record?.masked||[]);
 let index=-1,dist=22;
 for(let i=0;i<(state.selectedEvents||[]).length;i++){
  const e=state.selectedEvents[i];
  if(masked.has(i)||(e?.page||1)!==myPage()||!['stroke','text'].includes(e?.op))continue;
  if(e.op==='text'){
   if(Math.hypot(point.x-e.x,point.y-e.y)<50){index=i;break}
  }else for(const p of e.pts||[]){
   const d=Math.hypot(point.x-p[0],point.y-p[1]);
   if(d<dist){index=i;dist=d}
  }
 }
 return index;
}
let lastTakePreview=0;
function preview(event){
 if(!state.selectedEvents)return;
 drawCommands(teacherCanvas,[...state.selectedEvents,event]);
 if(state.mode==='live'&&validCurrent()&&Date.now()-lastTakePreview>=100){lastTakePreview=Date.now();send({type:'takeoverPreview',id:activeId,questionId:activeQuestion,event});}
}
const shapeTools=new Set(['line','arrow','double','rectangle','ellipse','triangle','tick','cross']);
function shapePoints(mode,start,end){
 const x=start.x,y=start.y,X=end.x,Y=end.y,pt=(a,b)=>[Math.max(0,Math.min(1000,a)),Math.max(0,Math.min(600,b))];
 if(mode==='line')return [pt(x,y),pt(X,Y)];
 if(mode==='arrow'){const a=Math.atan2(Y-y,X-x),r=Math.min(28,Math.hypot(X-x,Y-y)*.35);return [pt(x,y),pt(X,Y),pt(X-r*Math.cos(a-.55),Y-r*Math.sin(a-.55)),pt(X,Y),pt(X-r*Math.cos(a+.55),Y-r*Math.sin(a+.55))];}
 if(mode==='double')return [...shapePoints('arrow',end,start),...shapePoints('arrow',start,end)];if(mode==='tick')return [pt(x,(y+Y)/2),pt((x+X)/2,Y),pt(X,y)];if(mode==='cross')return [pt(x,y),pt(X,Y),pt((x+X)/2,(y+Y)/2),pt(X,y),pt(x,Y)];
 if(mode==='rectangle')return [pt(x,y),pt(X,y),pt(X,Y),pt(x,Y),pt(x,y)];
 if(mode==='triangle')return [pt((x+X)/2,y),pt(X,Y),pt(x,Y),pt((x+X)/2,y)];
 return Array.from({length:49},(_,i)=>{const a=i*Math.PI/24;return pt((x+X)/2+(X-x)/2*Math.cos(a),(y+Y)/2+(Y-y)/2*Math.sin(a));});
}
function pointerDown(e){
 if(!canHelp()||tool==='off'||pointer)return;
 if(e.pointerType==='mouse'&&e.button!==0)return;
 e.preventDefault();e.stopPropagation();
 const pos=xy(e),page=myPage();
 if(tool==='move'||tool==='remove'){
  const item=hitObject(pos);
  if(!item){setMessage('Tap directly on an object to '+(tool==='move'?'move':'remove')+' it.');return}
  if(!beginGesture())return;if(tool==='remove'){sendInk({op:'math',action:'remove',id:item.id,page,at:tNow()});returnControl();return}
  pointer={id:e.pointerId,mode:'move',item,page,pt:pos,moved:false};
 }else if(tool==='add'){
  if(beginGesture()){sendInk({op:'math',action:'add',id:uid(),kind:objectKind,x:pos.x,y:pos.y,page,at:tNow()});returnControl();}return;
 }else if(tool==='pen'||tool==='highlighter'||shapeTools.has(tool)){
  if(!beginGesture())return;pointer={id:e.pointerId,mode:tool,page,origin:pos,pts:[[pos.x,pos.y]]};
 }else if(tool==='text'){
  const text=window.prompt('Type a short note directly onto this pupil’s working (up to 80 characters):','');
  if(text?.trim()&&beginGesture()){sendInk({op:'text',text:text.trim().slice(0,80),x:pos.x,y:pos.y,size:textSize,bold,italic,underline,color,page,at:tNow()});returnControl();}
  return;
 }else if(tool==='erase'){
  const index=nearStroke(pos);
  if(index<0){setMessage('Tap near the pupil’s handwritten stroke or typed text to erase it.');return}
  if(state.mode==='demo'){setMessage('Use V11 Erase pupil stroke for demo work. Live erasing is available after V12 deployment.');return}
  if(!beginGesture())return;send({type:'annotationCommit',id:activeId,questionId:activeQuestion,ops:[{op:'maskPupil',index}]});returnControl();
  setMessage('Erasing the selected pupil stroke, while preserving its original in history…');
  return;
 }
 try{overlay.setPointerCapture(e.pointerId)}catch(_){}
}
function pointerMove(e){
 if(!pointer||e.pointerId!==pointer.id)return;
 e.preventDefault();
 const pos=xy(e);
 if(pointer.mode==='move'){
  pointer.pt=pos;pointer.moved=true;
  preview({op:'math',action:'move',id:pointer.item.id,x:pos.x,y:pos.y,page:pointer.page,at:tNow()});
 }else{
  if(shapeTools.has(pointer.mode))pointer.pts=shapePoints(pointer.mode,pointer.origin,pos);
  else if(pointer.pts.length<350){const prior=pointer.pts.at(-1);if(Math.hypot(pos.x-prior[0],pos.y-prior[1])>3)pointer.pts.push([pos.x,pos.y]);}
  preview({op:'stroke',pts:pointer.pts,color:pointer.mode==='highlighter'?highlightColour:color,width:pointer.mode==='highlighter'?30:thickness,tool:shapeTools.has(pointer.mode)?'rectangle':undefined,page:pointer.page,at:tNow()});
 }
}
function pointerFinish(e){
 if(!pointer||e.pointerId!==pointer.id)return;
 e.preventDefault();
 const gesture=pointer;pointer=null;
 if(gesture.mode==='move'){
  if(gesture.moved)sendInk({op:'math',action:'move',id:gesture.item.id,x:gesture.pt.x,y:gesture.pt.y,page:gesture.page,at:tNow()});
 }else{
  if(shapeTools.has(gesture.mode)&&Number.isFinite(e.clientX)&&Number.isFinite(e.clientY))gesture.pts=shapePoints(gesture.mode,gesture.origin,xy(e));
  if(gesture.pts.length)sendInk({op:'stroke',pts:gesture.pts,color:gesture.mode==='highlighter'?highlightColour:color,width:gesture.mode==='highlighter'?30:thickness,tool:shapeTools.has(gesture.mode)?'rectangle':undefined,page:gesture.page,at:tNow()});
 }
 drawCommands(teacherCanvas,state.selectedEvents||[]);returnControl();
}
overlay.addEventListener('pointerdown',pointerDown);
overlay.addEventListener('pointermove',pointerMove);
overlay.addEventListener('pointerup',pointerFinish);
overlay.addEventListener('pointercancel',()=>{pointer=null;drawCommands(teacherCanvas,state.selectedEvents||[]);if(state.mode==='live'&&validCurrent())send({type:'takeoverPreview',id:activeId,questionId:activeQuestion,event:null});returnControl();});
overlay.addEventListener('lostpointercapture',e=>{if(pointer?.id===e.pointerId)pointerFinish(e);});
window.addEventListener('blur',()=>{if(pointer)pointerFinish({pointerId:pointer.id,preventDefault(){}});else if(validCurrent())returnControl();});
let pupilLockTimer=0,automaticLock=false;
function setPupilLock(flag,expiresAt){
 clearTimeout(pupilLockTimer);pupilLockTimer=0;enabledOnPupil=Boolean(flag);window.ccPupilTeacherTakeoverActive=enabledOnPupil;automaticLock=enabledOnPupil&&Number.isFinite(expiresAt);
 if(automaticLock)pupilLockTimer=setTimeout(()=>setPupilLock(false),Math.max(0,expiresAt-Date.now()+100));
 render();
}
const activity=$('studentActivity');
function blockPupilEvent(e){
 if(!enabledOnPupil)return;
 if(e.target===banner||banner.contains(e.target)||e.target.closest?.('#ccPrivateStudent,#ccPrivateStudentToggle,#mwTeacherAttention'))return;
 if(e.type==='keydown'&&e.key==='Tab')return;
 // Lock all pupil drawing and answer controls while allowing page scrolling.
 const editable=e.target.closest?.('canvas,button,input,textarea,select,[contenteditable=true],#ccPupilStage,#ccStudentPages');
 if(editable){e.preventDefault();e.stopImmediatePropagation()}
}
for(const ev of ['pointerdown','click','keydown','input','change'])activity?.addEventListener(ev,blockPupilEvent,true);
$('ccAnnTools')?.addEventListener('click',()=>{if(tool!=='off'){tool='off';render()} });
const oldSelect=selectPupil;
selectPupil=function(id){
 if(id!==state.selected&&validCurrent())returnControl();
 if(id!==state.selected)tool='pen';oldSelect(id);
 render();
};
const oldHandle=handle;
handle=function(d){
 if(!d||typeof d!=='object')return;
 if(d.type==='teacherTakeover'&&state.role==='student'){
  if(d.questionId===state.question?.id){
   setPupilLock(d.enabled===true,d.expiresAt);if(!d.enabled)drawCommands(pupilCanvas,state.myEvents||[]);
   if(d.enabled)toast('Your teacher is helping with your working.');
   else toast('You can continue working independently.');
  }
  return;
 }
 if(d.type==='teacherWorkPreview'&&state.role==='student'){
  if(d.questionId===state.question?.id&&d.id===state.studentId&&enabledOnPupil){if(automaticLock)setPupilLock(true,Date.now()+15000);drawCommands(pupilCanvas,d.event?[...(state.myEvents||[]),d.event]:state.myEvents||[]);}
  return;
 }
 if(d.type==='teacherWork'&&state.role==='student'){
  if(d.questionId!==state.question?.id||d.id!==state.studentId)return;
  state.myEvents=state.myEvents||[];
  state.myEvents.push(d.event);
  if(d.event?.page)window.ccWorkbookGotoPage?.(d.event.page);
  drawCommands(pupilCanvas,state.myEvents);
  return;
 }
 if(d.type==='takeoverState'&&state.role==='teacher'){
  pending=false;
  // Gesture ownership is local and released on pointer-up; delayed acknowledgements must not cancel a new stroke.
  render();return;
 }
 if(d.type==='takeoverRejected'&&state.role==='teacher'){
  pending=false;activeId='';activeQuestion='';pointer=null;render();setMessage(d.message||'Teacher writing was not accepted.');return;
 }
 if(d.type==='takeoverInkReceipt'&&state.role==='teacher'){
  setMessage('Teacher action applied to '+(state.pupils.get(d.id)?.name||'the pupil')+'.');
  return;
 }
 const prevQ=state.question?.id;
 oldHandle(d);
 if(d.type==='welcome'){
  if(state.role==='teacher'){
   const info=d.teacherTakeover;
   activeId=info?.id||'';activeQuestion=info?.questionId||'';
  }else if(state.role==='student')setPupilLock(d.teacherTakeover===true,d.teacherTakeoverExpiresAt);
 }
 if(d.type==='question'&&state.question?.id!==prevQ){
  activeId='';activeQuestion='';pending=false;tool='pen';setPupilLock(false);
 }
 if(d.type==='questionEnded'){activeId='';activeQuestion='';pending=false;tool='pen';setPupilLock(false)}
 if(['welcome','question','questionEnded','status','ink','work'].includes(d.type))render();
};
const oldDemo=demoLaunch;
demoLaunch=function(q){returnControl();oldDemo(q);activeId='';activeQuestion='';tool='pen';render()};
const oldSetup=setupDemo;
setupDemo=function(){activeId='';activeQuestion='';pending=false;tool='pen';oldSetup();render()};
const oldSelectRole=selectRole;
selectRole=function(role){oldSelectRole(role);render()};
render();
})();

