/* Pupil Mini Whiteboard tools v1: deliberately small Maths-focused interface.
 * Live typed-text events require the separately deployed Worker v5.
 * Shapes are normal stroke events; every action participates in undo/replay.
 */
(function(){
'use strict';
/* Replay and teacher-selected working preserve typed text as one atomic action. */
const oldDraw=drawCommands;
drawCommands=function(target,events,until=Infinity){
 if(!events||!events.some(e=>e?.op==='text'))return oldDraw(target,events,until);
 if(!target)return;
 const c=target.getContext('2d');if(!c)return;
 c.setTransform(1,0,0,1,0,0);
 c.fillStyle='#fff';c.clearRect(0,0,target.width,target.height);c.fillRect(0,0,target.width,target.height);
 const keep=[],undone=[];
 for(const e of events){
  if((Number(e?.at)||0)>until)break;
  if(e.op==='clear'){keep.length=0;undone.length=0}
  else if(e.op==='undo'){if(keep.length)undone.push(keep.pop())}
  else if(e.op==='redo'){if(undone.length)keep.push(undone.pop())}
  else if(e.op==='stroke'||e.op==='text'){keep.push(e);undone.length=0}
 }
 c.save();c.scale(target.width/1000,target.height/600);c.lineCap='round';c.lineJoin='round';
 for(const e of keep){
  c.fillStyle=/^#[a-f0-9]{6}$/i.test(e.color||'')?e.color:'#17324d';
  c.strokeStyle=c.fillStyle;
  if(e.op==='text'){
   const x=Math.max(0,Math.min(980,Number(e.x)||0)),y=Math.max(20,Math.min(594,Number(e.y)||0));
   c.font=Math.max(14,Math.min(64,Number(e.size)||30))+'px ui-sans-serif,system-ui,Arial,sans-serif';
   c.textBaseline='alphabetic';c.fillText(String(e.text||'').slice(0,80),x,y,Math.max(10,990-x));continue;
  }
  const points=e.pts;
  if(!Array.isArray(points)||!points.length)continue;
  c.lineWidth=Math.max(1,Math.min(60,Number(e.width)||4));
  c.beginPath();c.moveTo(Number(points[0][0])||0,Number(points[0][1])||0);
  if(points.length===1){c.arc(Number(points[0][0])||0,Number(points[0][1])||0,c.lineWidth/2,0,2*Math.PI);c.fill()}
  else{for(const xy of points.slice(1))if(Array.isArray(xy))c.lineTo(Number(xy[0])||0,Number(xy[1])||0);c.stroke()}
 }
 c.restore();
};

if(new URLSearchParams(location.search).get('mode')==='projector')return;
const $=id=>document.getElementById(id);
const canvas=$('studentCanvas'), bar=$('penTool')?.closest('.boardbar'), student=$('studentActivity');
if(!canvas||!bar||!student)return;
let mode='pen',drawing=null,txtPoint=null,gridOn=false,expanded=false,shapeKind='line',textSize=30,bold=false,italic=false,underline=false,movingText=null;
const css=document.createElement('style');
css.textContent=[
 '#studentView .boardbar{position:relative;gap:7px;align-items:center;padding:9px}',
 '#studentView .boardbar button:not(.colButton){min-height:44px;min-width:44px;padding:8px 11px;font:800 13px system-ui}',
 '#studentView .boardbar .colButton{min-width:43px;width:43px;height:43px;border-radius:50%;touch-action:manipulation}',
 '#studentView .boardbar .cc-size-pill{min-width:45px!important;border-radius:9px;border:1px solid #c0d8d3;background:#fff}',
 '#studentView .boardbar .cc-size-pill[aria-pressed=true]{background:#d8f6ea;color:#075d55;box-shadow:inset 0 0 0 2px #0f766e}',
 '#studentView .boardbar .cc-tool-on{background:#0f766e!important;color:white!important;border-color:#0f766e!important}',
 'body #studentView .boardbar #ccPupilHighlighter{display:inline-flex!important;align-items:center;justify-content:center;gap:4px;flex-shrink:0;background:#fff8d2!important;color:#634b0c!important;border-color:#e1c65b!important;white-space:nowrap}',
 'body #studentView .boardbar #ccPupilHighlighter[aria-pressed=true]{background:#fff0a0!important;color:#634b0c!important;border-color:#c9a72e!important;box-shadow:inset 0 0 0 1px #c9a72e}',
 '#ccPupilMore{position:relative;font-size:13px;color:#17324d}',
 '#ccPupilMore summary{list-style:none;cursor:pointer;padding:12px 10px;border-radius:10px;border:1px solid #b9d2ce;background:#fff;font-weight:800;white-space:nowrap;min-height:44px;display:flex;align-items:center}',
 '#ccPupilMore summary::-webkit-details-marker{display:none}',
 '#ccPupilMore[open] .cc-more-content{position:absolute;right:0;top:calc(100% + 5px);z-index:75;width:min(315px,90vw);background:#fff;box-shadow:0 10px 28px #17324d44;border:1px solid #bad8d2;border-radius:10px;padding:12px;display:grid;gap:8px}',
 '#ccPupilMore .cc-more-row{display:flex;gap:7px;flex-wrap:wrap;align-items:center}',
 '#ccPupilMore .cc-more-row label{margin-right:auto;font-weight:800;color:#52687b;font-size:12px}',
 '#ccPupilMore .cc-more-row button{flex:1}',
 '#ccPupilMore #penWidth{width:130px}',
 '#ccPupilStage{position:relative;isolation:isolate;background:#fff}',
 '#ccPupilStage #studentCanvas{display:block;width:100%;aspect-ratio:5 / 3;touch-action:none;user-select:none;-webkit-user-select:none}',
 '#ccPupilGrid{position:absolute;inset:0;pointer-events:none;background-image:linear-gradient(to right,#1e6e8d28 1px,transparent 1px),linear-gradient(to bottom,#1e6e8d28 1px,transparent 1px);background-size:5% 8.333%;display:none;z-index:1}',
 '#ccPupilStage.cc-show-grid #ccPupilGrid{display:block}',
 '#ccPupilTextEntry[hidden]{display:none!important}',
 '#ccPupilTextEntry{position:absolute;z-index:10;background:#effaf7;border:2px solid #0f766e;border-radius:12px;box-shadow:0 8px 23px #153c4555;padding:9px;width:min(310px,90%);display:grid;gap:7px}',
 '#ccPupilTextEntry input{width:100%;padding:9px;border:1px solid #a7c9c3;border-radius:7px;font-size:16px}',
 '#ccPupilTextEntry .cc-type-buttons{display:flex;gap:7px}',
 '#ccPupilTextEntry .cc-type-buttons button{min-height:42px;padding:8px 11px;flex:1;border-radius:8px;border:1px solid #bcd8ce}',
 '#ccPupilTextEntry #ccPupilTextInsert{background:#0f766e;color:white}',
 '#studentActivity.cc-pupil-expanded{position:fixed;inset:0;z-index:99999;background:#f3f8f8;padding:12px 18px;overflow:auto;overscroll-behavior:contain}',
 '#studentActivity.cc-pupil-expanded .studentWork{grid-template-columns:minmax(0,1fr) minmax(210px,260px);align-items:start}',
 '#studentActivity.cc-pupil-expanded .studentBoard .card{box-shadow:0 4px 15px #17324d17}',
 '#studentActivity.cc-pupil-expanded .questionCard{margin-bottom:6px;padding:9px}',
 '#studentView #ccPupilExpand{background:#e0f3ec;color:#0b6559;border:1px solid #a4d8c8}',
 '@media(max-width:800px){#studentActivity.cc-pupil-expanded .studentWork{grid-template-columns:1fr}#studentActivity.cc-pupil-expanded{padding:7px}#ccPupilMore[open] .cc-more-content{right:auto;left:-135px}}',
 '@media(prefers-reduced-motion:reduce){#ccPupilTextEntry{transition:none!important}}'
].join('\n');document.head.appendChild(css);
function button(id,label,title){
 const e=document.createElement('button');e.id=id;e.type='button';e.textContent=label;e.title=title||label;
 return e;
}
const stage=document.createElement('div');stage.id='ccPupilStage';canvas.before(stage);stage.append(canvas);
const grid=document.createElement('div');grid.id='ccPupilGrid';grid.setAttribute('aria-hidden','true');stage.append(grid);
const typeBox=document.createElement('div');typeBox.id='ccPupilTextEntry';typeBox.hidden=true;
const typeInput=document.createElement('input');typeInput.type='text';typeInput.maxLength=80;typeInput.placeholder='Type numbers or words';typeInput.setAttribute('aria-label','Text to insert into your whiteboard');
const actions=document.createElement('div');actions.className='cc-type-buttons';
const insert=button('ccPupilTextInsert','Insert','Add text to your drawing');
const cancel=button('ccPupilTextCancel','Cancel','Do not add text');
actions.append(insert,cancel);typeBox.append(typeInput,actions);stage.append(typeBox);
const sizes=document.createElement('div');sizes.id='ccPupilSizes';sizes.className='cc-more-row';
const options=[['Thin',3],['Medium',6],['Thick',12]];
for(const [label,w] of options){
 const b=button('ccPupilSize'+label,label,label+' pen');
 b.className='cc-size-pill';b.dataset.penSize=String(w);b.setAttribute('aria-pressed','false');
 b.onclick=()=>{$('penWidth').value=String(w);$('penWidth').dispatchEvent(new Event('input',{bubbles:true}));changeMode('pen');updateSizes()};
 sizes.append(b);
}
function updateSizes(){
 const current=Number($('penWidth').value);
 for(const b of sizes.querySelectorAll('button'))b.setAttribute('aria-pressed',String(Number(b.dataset.penSize)===current));
}
const more=document.createElement('details');more.id='ccPupilMore';
const sum=document.createElement('summary');sum.textContent='More Tools ▾';
const moreBody=document.createElement('div');moreBody.className='cc-more-content';
const toolsRow=document.createElement('div');toolsRow.className='cc-more-row';
const line=button('ccPupilLine','／ Line','Draw a straight mathematical line');
const rect=button('ccPupilRect','▭ Rectangle','Draw a bar model or box');
const type=button('ccPupilText','T Text','Tap the board to type mathematics or words');
const highlighter=$('ccPupilHighlighter')||button('ccPupilHighlighter','Highlighter','Highlight your working with translucent yellow ink');
highlighter.innerHTML='<svg aria-hidden="true" width="15" height="15" viewBox="0 0 20 20" fill="none"><path d="m4 12 8-9 5 5-8 9H4z" fill="#ffe65c" stroke="#765e14" stroke-width="1.3"/><path d="M2 18h8" stroke="#e4c51e" stroke-width="2"/></svg> Highlighter';
highlighter.setAttribute('aria-pressed','false');$('penTool').after(highlighter);
const highlightColours=[['#fff100','Yellow'],['#ff5253','Red'],['#40a9ff','Blue'],['#51dc72','Green'],['#b879ff','Purple']];
const highlightPicker=document.createElement('select');highlightPicker.id='ccHighlightColour';highlightPicker.setAttribute('aria-label','Highlighter colour');highlightPicker.title='Choose highlighter colour';highlightPicker.style.cssText='width:auto;max-width:112px;min-height:38px;font-weight:700';
for(const [value,label] of highlightColours)highlightPicker.add(new Option(label,value));
highlighter.after(highlightPicker);
function updateHighlightColour(){const shade=highlightPicker.value;highlightPicker.style.backgroundColor=shade+'55';highlighter.querySelector('svg path')?.setAttribute('fill',shade);highlighter.querySelector('svg path:last-child')?.setAttribute('stroke',shade);}
highlightPicker.onchange=()=>{updateHighlightColour();if(!highlighter.disabled&&mode!=='highlighter')highlighter.click();};
new MutationObserver(()=>{highlightPicker.disabled=highlighter.disabled;}).observe(highlighter,{attributes:true,attributeFilter:['disabled']});highlightPicker.disabled=highlighter.disabled;updateHighlightColour();
toolsRow.append(line,rect,type);
const optRow=document.createElement('div');optRow.className='cc-more-row';
const gridButton=button('ccPupilGridToggle','▦ Grid: Off','Toggle the faint working grid');
gridButton.setAttribute('aria-pressed','false');
optRow.append(gridButton);
const customSize=document.createElement('div');customSize.className='cc-more-row';
const oldWidth=$('penWidth');const widthLabel=oldWidth.closest('label');
if(widthLabel){widthLabel.style.cssText='display:flex;align-items:center;gap:6px;font-size:12px';customSize.append(widthLabel)}
moreBody.append(toolsRow,optRow,customSize);more.append(sum,moreBody);
bar.append(sizes,more);
const expand=button('ccPupilExpand','⛶ Expand','Expand working space while keeping answer submission available');
expand.onclick=()=>{
 expanded=!expanded;student.classList.toggle('cc-pupil-expanded',expanded);
 expand.textContent=expanded?'↙ Exit expanded':'⛶ Expand';
 expand.setAttribute('aria-pressed',String(expanded));
 if(expanded)student.scrollTop=0;
};
expand.hidden=true;expand.style.setProperty('display','none','important');bar.append(expand);
function changeMode(next){
 mode=next;drawing=null;hideTextBox();
 if(next==='pen')$('penTool').click();
 if(next==='eraser')$('eraserTool').click();
 if(next!=='pen'&&next!=='eraser')setTool(false);
 for(const e of [line,rect,type])e.classList.toggle('cc-tool-on',e===({line:line,rect:rect,text:type}[mode]));
 $('penTool').classList.toggle('active',mode==='pen');
 $('eraserTool').classList.toggle('active',mode==='eraser');
 highlighter.setAttribute('aria-pressed',String(mode==='highlighter'));
 refreshToolCursor();
}
$('penTool').addEventListener('click',()=>{if(mode==='highlighter'&&drawing){drawing=null;drawCommands(canvas,state.myEvents);}mode='pen';hideTextBox();syncModes()});
$('eraserTool').addEventListener('click',()=>{if(mode==='highlighter'&&drawing){drawing=null;drawCommands(canvas,state.myEvents);}mode='eraser';hideTextBox();syncModes()});
for(const b of document.querySelectorAll('#studentView [data-ink]'))b.addEventListener('click',()=>{mode='pen';hideTextBox();syncModes()});
function syncModes(){
 for(const e of [line,rect,type])e.classList.remove('cc-tool-on');
 $('penTool').classList.toggle('active',mode==='pen');$('eraserTool').classList.toggle('active',mode==='eraser');highlighter.setAttribute('aria-pressed',String(mode==='highlighter'));
 refreshToolCursor();
}
line.onclick=()=>{shapeKind='line';changeMode('line');more.open=false};
rect.onclick=()=>{shapeKind='rectangle';changeMode('rect');more.open=false};
type.onclick=()=>{changeMode('text');more.open=false};
function exitHighlighter(){if(mode==='highlighter'){mode='pen';drawing=null;syncModes();drawCommands(canvas,state.myEvents);}}
highlighter.onclick=()=>{if(highlighter.disabled)return;if(mode==='highlighter'){$('penTool').click();return;}if(!window.ccWorkbookSelectionEdit?.()){toast('Wait for your teacher to resume working.');return;}$('penTool').click();changeMode('highlighter');};
bar.addEventListener('click',e=>{if(e.target.closest('#mwScrollSheet'))exitHighlighter();},true);
gridButton.onclick=()=>{gridOn=!gridOn;stage.classList.toggle('cc-show-grid',gridOn);gridButton.textContent=gridOn?'▦ Grid: On':'▦ Grid: Off';gridButton.setAttribute('aria-pressed',String(gridOn))};
oldWidth?.addEventListener('input',updateSizes);
function coords(e){
 if(window.mwContinuousSheet)return window.mwContinuousSheet.point(e);
 const r=canvas.getBoundingClientRect();
 return{x:Math.max(0,Math.min(1000,(e.clientX-r.left)/r.width*1000)),y:Math.max(0,Math.min(600,(e.clientY-r.top)/r.height*600))};
}
function eventTime(){return Math.max(0,Date.now()-(state.question?.startedAt||Date.now()))}
function shapeEvent(first,last){
 const x=Math.max(0,Math.min(1000,first.x)),y=Math.max(0,Math.min(600,first.y));
 const X=Math.max(0,Math.min(1000,last.x)),Y=Math.max(0,Math.min(600,last.y));
 const kind=shapeKind,dx=X-x,dy=Y-y,length=Math.hypot(dx,dy);
 const left=Math.min(x,X),right=Math.max(x,X),top=Math.min(y,Y),bottom=Math.max(y,Y);
 const midX=(left+right)/2,midY=(top+bottom)/2;
 const angle=Math.atan2(dy,dx),head=Math.min(32,length*.26);
 const wing=(a,b,t)=>[a-head*Math.cos(t),b-head*Math.sin(t)];
 let pts;
 if(kind==='rectangle')pts=[[left,top],[right,top],[right,bottom],[left,bottom],[left,top]];
 else if(kind==='oval')pts=Array.from({length:65},(_,i)=>[midX+(right-left)/2*Math.cos(i*Math.PI/32),midY+(bottom-top)/2*Math.sin(i*Math.PI/32)]);
 else if(kind==='triangle')pts=[[midX,top],[right,bottom],[left,bottom],[midX,top]];
 else if(kind==='tick')pts=[[left,top+(bottom-top)*.55],[left+(right-left)*.35,bottom],[right,top]];
 else if(kind==='cross')pts=[[left,top],[right,bottom],[midX,midY],[right,top],[midX,midY],[left,bottom]];
 else if(kind==='arrow'||kind==='double'){
  const a=[x,y],b=[X,Y],endLeft=wing(X,Y,angle-.55),endRight=wing(X,Y,angle+.55);
  pts=kind==='double'?[wing(x,y,angle+Math.PI-.55),a,wing(x,y,angle+Math.PI+.55),a,b,endLeft,b,endRight]:[a,b,endLeft,b,endRight];
 }else pts=[[x,y],[X,Y]];
 pts=pts.map(([a,b])=>[Math.max(0,Math.min(1000,a)),Math.max(0,Math.min(600,b))]);
 // Preserve sharp corners even when a legacy server drops the optional tool field.
 if(kind!=='oval'&&pts.length>2)pts=pts.flatMap((p,i)=>i===0||i===pts.length-1?[p]:[p,[...p]]);
 // Keep the existing live protocol's two shape tool values. They identify
 // straight-segment geometry (including sampled ovals), not freehand ink.
 return{op:'stroke',pts,tool:kind==='line'?'line':'rectangle',color:state.inkColor,width:state.inkWidth,at:eventTime()};
}
function highlightEvent(gesture){
 const pts=gesture.points,step=Math.max(1,Math.ceil(pts.length/349));
 const sampled=pts.filter((_,i)=>i%step===0);if(sampled.at(-1)!==pts.at(-1))sampled.push(pts.at(-1));
 return{op:'stroke',pts:sampled,color:gesture.colour,width:30,page:gesture.page,at:eventTime()};
}
function appendHighlightPoint(gesture,e){const p=coords(e),last=gesture.points.at(-1);if(!last||Math.hypot(p.x-last[0],p.y-last[1])>=.5)gesture.points.push([p.x,p.y]);}
function preview(){
 if(!drawing)return;
 drawCommands(canvas,[...state.myEvents,drawing.kind==='highlighter'?highlightEvent(drawing):shapeEvent(drawing.start,drawing.end)]);
}
function hideTextBox(){typeBox.hidden=true;txtPoint=null}
function showText(e){
 if(!state.question){toast('Wait for the teacher to launch a question.');return}
 const point=coords(e);txtPoint=point;
 typeBox.hidden=false;typeInput.value='';
 typeBox.style.left=Math.min(58,Math.max(0,point.x/10))+'%';
 typeBox.style.top=(window.mwContinuousSheet?Math.min(94,Math.max(0,((window.ccWorkbookCurrentPage()-1)*600+point.y)/window.mwContinuousSheet.height*100)):Math.min(76,Math.max(0,point.y/6)))+'%';
 typeInput.focus();
}
function stopEvent(e){e.preventDefault();e.stopImmediatePropagation()}
canvas.addEventListener('pointerdown',e=>{
 if(e.button!==0&&e.pointerType==='mouse')return;
 if(mode==='highlighter'){
  // Own the complete gesture, rather than relying on the legacy pen listener.
  stopEvent(e);
  if(highlighter.disabled||!window.ccWorkbookSelectionEdit?.()||drawing||e.isPrimary===false||(e.pointerType==='touch'&&Math.max(e.width||0,e.height||0)>42))return;
  const p=coords(e);drawing={kind:'highlighter',id:e.pointerId,page:window.ccWorkbookCurrentPage?.()||1,points:[[p.x,p.y]],colour:highlightPicker.value};
  try{canvas.setPointerCapture(e.pointerId)}catch{}preview();return;
 }
 if(mode==='pen'||mode==='eraser'){e.preventDefault();return}
 stopEvent(e);
 if(!state.question){toast('Wait for the teacher to launch a question.');return}
 if(mode==='text'){showText(e);return}
 if(mode==='moveText'){const point=coords(e),page=window.ccWorkbookCurrentPage?.()||1,model=window.ccMathWorkbookModel?.(state.myEvents,Infinity,page); const hit=[...(model?.ink||[])].reverse().find(t=>t.op==='text'&&t.id&&point.x>=t.x-10&&point.x<=t.x+Math.max(40,t.text.length*t.size*.7)&&point.y>=t.y-t.size-10&&point.y<=t.y+12);if(hit){canvas.setPointerCapture(e.pointerId);movingText={event:hit,point,id:e.pointerId,page};}else toast('Tap and drag a text box you inserted.');return}
 if(mode==='line'||mode==='rect'){
  if(drawing||e.isPrimary===false||!window.ccWorkbookSelectionEdit?.())return;
  try{canvas.setPointerCapture(e.pointerId)}catch{}
  const p=coords(e);drawing={id:e.pointerId,start:p,end:p,page:window.ccWorkbookCurrentPage?.()||1};preview();
 }
},true);
canvas.addEventListener('pointermove',e=>{
 if(movingText?.id===e.pointerId){stopEvent(e);const p=coords(e),t=movingText.event;drawCommands(canvas,[...state.myEvents,{...t,x:Math.max(0,Math.min(980,t.x+p.x-movingText.point.x)),y:Math.max(20,Math.min(594,t.y+p.y-movingText.point.y)),page:movingText.page}]);return;}
 if(!drawing||drawing.id!==e.pointerId)return;
 stopEvent(e);if(drawing.kind==='highlighter'){appendHighlightPoint(drawing,e);preview();return;}drawing.end=coords(e);preview();
},true);
canvas.addEventListener('pointerup',e=>{
 if(movingText?.id===e.pointerId){stopEvent(e);const p=coords(e),m=movingText,t=m.event;movingText=null;addInk({...t,x:Math.max(0,Math.min(980,t.x+p.x-m.point.x)),y:Math.max(20,Math.min(594,t.y+p.y-m.point.y)),page:m.page,at:eventTime()});return;}
 if(!drawing||drawing.id!==e.pointerId)return;
 stopEvent(e);
 if(drawing.kind==='highlighter'){const gesture=drawing;appendHighlightPoint(gesture,e);drawing=null;if(!highlighter.disabled&&window.ccWorkbookSelectionEdit?.())addInk(highlightEvent(gesture));else drawCommands(canvas,state.myEvents);return;}
 if(e.pointerType!=='touch'||Math.hypot(drawing.end.x-drawing.start.x,drawing.end.y-drawing.start.y)<5)drawing.end=coords(e);const first=drawing.start,last=drawing.end;
 const next={...shapeEvent(first,last),page:drawing.page};drawing=null;
 if(Math.hypot(first.x-last.x,first.y-last.y)>=5)addInk(next);
 else drawCommands(canvas,state.myEvents);
},true);
canvas.addEventListener('pointercancel',e=>{
 if(movingText?.id===e.pointerId){stopEvent(e);movingText=null;drawCommands(canvas,state.myEvents);return;}
 if(!drawing||drawing.id!==e.pointerId)return;
 stopEvent(e);drawing=null;drawCommands(canvas,state.myEvents);
},true);
insert.onclick=()=>{
 const text=typeInput.value.trim();
 if(!txtPoint||!state.question){hideTextBox();return}
 if(!text){typeInput.focus();return}
 const e={op:'text',id:'txt-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8),text:text.slice(0,80),x:txtPoint.x,y:Math.max(20,Math.min(594,txtPoint.y)),size:textSize,bold,italic,underline,color:state.inkColor,at:eventTime()};
 hideTextBox();addInk(e);changeMode('pen');
};
cancel.onclick=hideTextBox;
typeInput.addEventListener('keydown',e=>{
 e.stopPropagation();
 if(e.key==='Enter'){e.preventDefault();insert.click()}
 if(e.key==='Escape'){e.preventDefault();hideTextBox()}
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){if(!typeBox.hidden)hideTextBox();else if(expanded){expanded=false;student.classList.remove('cc-pupil-expanded');expand.textContent='⛶ Expand';expand.setAttribute('aria-pressed','false')}}
},true);
document.addEventListener('pointerdown',e=>{
 if(more.open&&!more.contains(e.target))more.open=false;
 if(!typeBox.hidden&&!typeBox.contains(e.target)&&e.target!==canvas)hideTextBox();
});
updateSizes();

/* Small illustrated cursors, with the hotspot at the actual drawing tip. */
const cursorSvg=(body,x,y,fallback='crosshair')=>'url("data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">'+body+'</svg>")')+'" '+x+' '+y+', '+fallback;
const penCursor=cursorSvg('<g stroke="#334155" stroke-width="1.5" stroke-linejoin="round"><path fill="#ffd67c" d="M3 29l3-9L22 4q3-3 6 0l1 1q3 3 0 6L13 27z"/><path fill="#ff9eb6" d="M21 5l3-3q2-2 5 1l2 2q2 2 0 4l-3 3z"/><path fill="#f8e0bd" d="M3 29l3-9 7 7z"/><path fill="#334155" d="M3 29l1-5 4 4z"/><path d="M9 19L24 4" stroke="#fff3c4"/><circle cx="17" cy="15" r=".7" fill="#334155"/><circle cx="21" cy="11" r=".7" fill="#334155"/></g>',3,29);
const eraseCursor=cursorSvg('<g stroke="#334155" stroke-width="1.5" stroke-linejoin="round"><path d="M5 21L18 5q3-3 6 0l6 5q2 3 0 5L17 30H5z" fill="#ff9eb6"/><path d="M5 21l8-9 13 11-9 7H5z" fill="#a8d8ff"/><path d="M18 8l5 4" stroke="#fff"/><circle cx="11" cy="24" r=".7" fill="#334155"/><circle cx="15" cy="26" r=".7" fill="#334155"/></g>',5,29);
const shapeCursor=cursorSvg('<g fill="none" stroke="#426aae" stroke-width="2" stroke-linecap="round"><path d="M5 5v22h22" stroke-dasharray="2 3"/><rect x="7" y="7" width="18" height="15" rx="2" fill="#dbeafe"/><path d="M2 5h6M5 2v6"/></g>',5,5);
const lineCursor=cursorSvg('<path d="M5 27L27 5" stroke="#334155" stroke-width="3" stroke-linecap="round"/><circle cx="5" cy="27" r="3" fill="#9fcdff" stroke="#334155"/><circle cx="27" cy="5" r="3" fill="#9fcdff" stroke="#334155"/>',5,27);
function refreshToolCursor(){
 canvas.dataset.mwCursorMode=mode;
 canvas.style.setProperty('--mw-tool-cursor',mode==='eraser'?eraseCursor:mode==='highlighter'?cursorSvg('<g stroke="#334155" stroke-width="1.5" stroke-linejoin="round"><path fill="'+highlightPicker.value+'" d="M5 28l1-8L21 4q2-2 4 0l5 5q2 2 0 4L14 29z"/><path fill="#eef2f7" d="M6 20l6-6 9 9-7 6z"/><path fill="'+highlightPicker.value+'" d="M5 28l1-5 6 5z"/><path d="M22 7l5 5" stroke="#fff"/><circle cx="17" cy="18" r=".6"/><circle cx="20" cy="15" r=".6"/></g>',5,28):mode==='line'&&shapeKind==='line'?lineCursor:mode==='line'||mode==='rect'?shapeCursor:mode==='text'?'text':mode==='moveText'?'move':penCursor);
}
const cursorStyle=document.createElement('style');
cursorStyle.textContent='#studentCanvas{cursor:var(--mw-tool-cursor,crosshair)!important} body:has(#mwScrollSheet[aria-pressed="true"]) #studentCanvas{cursor:grab!important} body:has(#ccMathObjects [aria-pressed="true"]) #studentCanvas{cursor:copy!important} body:has(#ccMathMove[aria-pressed="true"]) #studentCanvas{cursor:grab!important} body:has(#mwSelectMarks[aria-pressed="true"]) #studentCanvas{cursor:default!important}';
document.head.append(cursorStyle);
refreshToolCursor();
highlightPicker.addEventListener('change',refreshToolCursor);

window.mwPupilRichTools={shape(kind){if(line.disabled||rect.disabled)return;line.click();shapeKind=kind;refreshToolCursor();},textSize(n){textSize=n;type.click()},format(key,value){if(key==='bold')bold=value;if(key==='italic')italic=value;if(key==='underline')underline=value;},moveText(){if(type.disabled)return;type.click();changeMode('moveText');},mode(){return mode},shapeKind(){return shapeKind},exitHighlighter};
})();


