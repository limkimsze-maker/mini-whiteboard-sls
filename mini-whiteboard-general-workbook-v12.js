/* Whiteboard Smart · General Mathematics workbook v11
 * 3 pages, movable learning objects, teacher tool control and local PDF printing.
 * Drawings are original canvas shapes; no third-party whiteboard assets or code.
 * Live collaboration requires separately deployed Mini Whiteboard Workbook Worker v12.
 */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const MAX_PAGES=3;
const TYPES=['counter','one','ten','hundred','half','third','quarter','numberLine'];
const POLICY_KEYS=['pen','eraser','shapes','text','math','pages'];
const defaultPolicy=()=>({pen:true,eraser:true,shapes:true,text:true,math:true,pages:true});
const palette={ink:'#21495c',blue:'#2b77c7',teal:'#168b77',fill:'#ddf3e8',muted:'#a7d6cd'};
const pageOf=e=>Number.isInteger(e?.page)&&e.page>=1&&e.page<=MAX_PAGES?e.page:1;
const clamp=(v,min,max)=>Math.max(min,Math.min(max,Number(v)||0));
const color=s=>/^#[a-f0-9]{6}$/i.test(s||'')?s:'#17324d';
const keyOf=(x)=>String(x||'').slice(0,40);
function sizeOf(kind){
 if(kind==='counter')return[34,34];
 if(kind==='one')return[26,26];
 if(kind==='ten')return[152,27];
 if(kind==='hundred')return[122,122];
 if(kind==='numberLine')return[235,65];
 return[140,43];
}
function workModel(events,until=Infinity,forcedPage=null){
 const active=[[],[],[]],undone=[[],[],[]];let lastPage=1;
 for(const e of events||[]){
  if(!e||(Number(e.at)||0)>until)continue;
  if(e.op==='page'){lastPage=pageOf(e);continue}
  const index=pageOf(e)-1;
  if(e.op==='clear'){active[index]=[];undone[index]=[]}
  else if(e.op==='undo'){if(active[index].length)undone[index].push(active[index].pop())}
  else if(e.op==='redo'){if(undone[index].length)active[index].push(undone[index].pop())}
  else if(['stroke','text','math'].includes(e.op)){active[index].push(e);undone[index]=[]}
 }
 const chosen=forcedPage&&Number.isInteger(forcedPage)?clamp(forcedPage,1,MAX_PAGES):lastPage;
 const objects=new Map(),ink=[];
 for(const e of active[chosen-1]){
  if(e.op!=='math'){if(!e.ccHidden){if(e.op==='text'&&e.id){const prior=ink.findIndex(t=>t.op==='text'&&t.id===e.id);if(prior>=0)ink.splice(prior,1);}ink.push(e);}continue}
  const id=keyOf(e.id);
  if(e.action==='add'&&TYPES.includes(e.kind))objects.set(id,{id,kind:e.kind,x:clamp(e.x,0,1000),y:clamp(e.y,0,600)});
  else if(e.action==='move'&&objects.has(id)){const item=objects.get(id);item.x=clamp(e.x,0,1000);item.y=clamp(e.y,0,600)}
  else if(e.action==='remove')objects.delete(id);
 }
 return{page:chosen,objects:[...objects.values()],ink,active:active[chosen-1]};
}
function rounded(ctx,x,y,w,h,r){
 const radius=Math.min(r,w/2,h/2);
 ctx.beginPath();ctx.moveTo(x+radius,y);ctx.arcTo(x+w,y,x+w,y+h,radius);ctx.arcTo(x+w,y+h,x,y+h,radius);
 ctx.arcTo(x,y+h,x,y,radius);ctx.arcTo(x,y,x+w,y,radius);ctx.closePath();
}
function objectScale(item){return clamp(Number(/-z(\d+)$/.exec(item.id||'')?.[1]||100)/100,.25,4);}
window.ccMathObjectBounds=item=>{const [w,h]=sizeOf(item.kind),s=objectScale(item);return [w*s,h*s];};
function drawObject(ctx,item){
 const [w,h]=sizeOf(item.kind);
 const x=clamp(item.x,0,1000),y=clamp(item.y,0,600);
 ctx.save();ctx.translate(x,y);ctx.scale(objectScale(item),objectScale(item));ctx.translate(-x,-y);ctx.lineWidth=2;ctx.strokeStyle=palette.ink;ctx.fillStyle=palette.fill;
 if(item.kind==='counter'){
  ctx.beginPath();ctx.arc(x,y,17,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.beginPath();ctx.arc(x-4,y-5,4,0,Math.PI*2);ctx.fillStyle='#8fd6bd';ctx.fill();
 }else if(item.kind==='one'){
  rounded(ctx,x-w/2,y-h/2,w,h,3);ctx.fill();ctx.stroke();
 }else if(item.kind==='ten'){
  const left=x-w/2,top=y-h/2;rounded(ctx,left,top,w,h,3);ctx.fill();ctx.stroke();
  ctx.beginPath();for(let i=1;i<10;i++){const a=left+i*w/10;ctx.moveTo(a,top);ctx.lineTo(a,top+h)}ctx.stroke();
 }else if(item.kind==='hundred'){
  const left=x-w/2,top=y-h/2;rounded(ctx,left,top,w,h,3);ctx.fill();ctx.stroke();
  ctx.lineWidth=0.8;ctx.beginPath();
  for(let i=1;i<10;i++){const p=i*w/10;ctx.moveTo(left+p,top);ctx.lineTo(left+p,top+h);ctx.moveTo(left,top+p);ctx.lineTo(left+w,top+p)}
  ctx.stroke();
 }else if(item.kind==='numberLine'){
  const left=x-w/2,mid=y+5;ctx.strokeStyle=palette.blue;ctx.lineWidth=3;
  ctx.beginPath();ctx.moveTo(left+11,mid);ctx.lineTo(left+w-10,mid);ctx.stroke();
  ctx.beginPath();ctx.moveTo(left+w-19,mid-6);ctx.lineTo(left+w-10,mid);ctx.lineTo(left+w-19,mid+6);ctx.stroke();
  ctx.font='13px system-ui,sans-serif';ctx.fillStyle=palette.ink;ctx.textAlign='center';
  for(let i=0;i<=10;i++){const tx=left+15+i*(w-35)/10;ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(tx,mid-6);ctx.lineTo(tx,mid+7);ctx.stroke();ctx.fillText(String(i),tx,mid+25)}
 }else{
  const slices={half:2,third:3,quarter:4}[item.kind]||2;
  const left=x-w/2,top=y-h/2;rounded(ctx,left,top,w,h,5);ctx.fillStyle='#fff';ctx.fill();ctx.stroke();
  ctx.fillStyle='#9ed6cb';ctx.fillRect(left+2,top+2,w/slices-4,h-4);
  ctx.beginPath();for(let i=1;i<slices;i++){const tx=left+i*w/slices;ctx.moveTo(tx,top);ctx.lineTo(tx,top+h)}ctx.stroke();
  ctx.font='bold 17px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillStyle=palette.ink;ctx.fillText('1/'+slices,x,y+1);
 }
 ctx.restore();
}
window.ccDrawMathObject=drawObject;
window.ccMathObjectKinds=TYPES.slice();
// A reserved yellow stroke colour survives the existing classroom ink protocol.
// No new server event type is needed for highlighter strokes.
const isHighlight=e=>e?.op==='stroke'&&['#fff100','#ff5253','#40a9ff','#51dc72','#b879ff'].includes(String(e.color).toLowerCase())&&!['line','rectangle'].includes(e.tool);
function drawInk(ctx,e){
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 ctx.strokeStyle=color(e.color);ctx.fillStyle=ctx.strokeStyle;
 if(isHighlight(e)){ctx.globalAlpha=.55;ctx.globalCompositeOperation='multiply';}
 if(e.op==='text'){
  const x=clamp(e.x,0,980),y=clamp(e.y,20,594);
  ctx.font=(e.italic?'italic ':'')+(e.bold?'bold ':'')+clamp(e.size,14,64)+'px system-ui,Arial,sans-serif';ctx.textBaseline='alphabetic';
  ctx.fillText(String(e.text||'').slice(0,80),x,y,Math.max(10,990-x));if(e.underline){ctx.lineWidth=Math.max(1,e.size/16);ctx.beginPath();ctx.moveTo(x,y+3);ctx.lineTo(x+Math.min(990-x,ctx.measureText(String(e.text||'').slice(0,80)).width),y+3);ctx.stroke();}
 }else if(e.op==='stroke'&&Array.isArray(e.pts)&&e.pts.length){
  const pts=e.pts,xy=p=>[Number(p[0])||0,Number(p[1])||0];
  ctx.lineWidth=clamp(e.width,1,60);ctx.beginPath();const [x,y]=xy(pts[0]);ctx.moveTo(x,y);
  if(pts.length===1){ctx.arc(x,y,ctx.lineWidth/2,0,Math.PI*2);ctx.fill()}
  else if(pts.length===2||e.tool==='line'||e.tool==='rectangle'){
    // Shapes are exact polylines. Only freehand ink gets quadratic smoothing.
    for(const p of pts.slice(1)){const [a,b]=xy(p);ctx.lineTo(a,b)}ctx.stroke();
   }
  else{
   for(let i=1;i<pts.length-1;i++){const [a,b]=xy(pts[i]),[n,m]=xy(pts[i+1]);ctx.quadraticCurveTo(a,b,(a+n)/2,(b+m)/2)}
   const [xx,yy]=xy(pts.at(-1));ctx.lineTo(xx,yy);ctx.stroke();
  }
 }
 ctx.restore();
}
let questionImage=null,questionImageSrc='';
function paintQuestion(ctx,q){
 ctx.save();ctx.fillStyle='#17324d';ctx.font='28px system-ui,Arial,sans-serif';ctx.textBaseline='top';
 const words=String(q.prompt||'').split(/\s+/),lines=[];let line='';
 for(const word of words){const next=line?line+' '+word:word;if(line&&ctx.measureText(next).width>940){lines.push(line);line=word;}else line=next;}if(line)lines.push(line);
 const step=Math.min(36,Math.floor((q.image?150:280)/Math.max(1,lines.length)));ctx.font=Math.max(12,step-6)+'px system-ui,Arial,sans-serif';
 lines.forEach((l,i)=>ctx.fillText(l,30,20+i*step,940));
 if(q.image){if(questionImageSrc!==q.image){questionImageSrc=q.image;questionImage=new Image();questionImage.onload=()=>{if(state.question?.image===questionImageSrc){window.mwContinuousSheet?.render(state.myEvents);if(document.getElementById('teacherCanvas'))drawCommands(document.getElementById('teacherCanvas'),state.selectedEvents||[]);}};questionImage.src=q.image;}
 if(questionImage.complete&&questionImage.naturalWidth){const y=30+lines.length*step,ratio=Math.min(940/questionImage.naturalWidth,Math.max(60,440-y)/questionImage.naturalHeight);ctx.drawImage(questionImage,30,y,questionImage.naturalWidth*ratio,questionImage.naturalHeight*ratio);}}
 ctx.restore();
}
function renderWork(canvas,events,until=Infinity,forcedPage=null,partial=null){
 if(!canvas)return;
 if(canvas.id==='studentCanvas'&&window.mwContinuousSheet)return window.mwContinuousSheet.render(events,until,partial);
 const ctx=canvas.getContext('2d');if(!ctx)return;
 const visibleEvents=window.ccAnnotationFilterEvents?.(canvas,events)||events;
 const model=workModel(visibleEvents,until,forcedPage);
 ctx.setTransform(1,0,0,1,0,0);
 const q=state.question,questionLayer=model.page===1&&(canvas.dataset.mwQuestionLayer==='true'||canvas.id==='teacherCanvas')&&q&&!q.hidden&&q.visibility!=='projector'&&q.whiteboardEnabled!==false;
 ctx.clearRect(0,0,canvas.width,canvas.height);
 if(!questionLayer){ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);}
 ctx.save();ctx.scale(canvas.width/1000,canvas.height/600);
 for(const item of model.objects)drawObject(ctx,item);
 const paint=e=>{ctx.save();if(questionLayer&&e.op==='stroke'&&e.color==='#ffffff')ctx.globalCompositeOperation='destination-out';drawInk(ctx,e);ctx.restore();};
 for(const event of model.ink)paint(event);
 if(partial?.op==='stroke'&&pageOf(partial)===model.page)paint(partial);
 if(questionLayer){ctx.globalCompositeOperation='destination-over';paintQuestion(ctx,q);ctx.fillStyle='#fff';ctx.fillRect(0,0,1000,600);}
 ctx.restore();
 return model;
}
window.ccMathWorkbookModel=workModel;
window.ccMathRenderWork=renderWork;
const previousDraw=drawCommands;
drawCommands=function(canvas,events,until=Infinity){
 const forced=Number(canvas?.dataset?.ccWorkbookPage)||null;
 const content=Array.isArray(events)?events:[];
 if(canvas?.id==='studentCanvas'&&window.mwContinuousSheet){const list=content.map((e,i)=>i===content.length-1&&e.op==='stroke'&&e.page===undefined?{...e,page:window.ccWorkbookCurrentPage()}:e);return window.mwContinuousSheet.render(list,until);}
 if(canvas?.id==='teacherCanvas'||forced||window.ccAnnotationHasMaskedEvents?.(canvas)||content.some(e=>e&&(['math','page','text'].includes(e.op)||pageOf(e)>1||isHighlight(e)||['line','rectangle'].includes(e.tool)))){
  // When the old pupil pen draws a transient, not-yet-committed stroke, treat it
  // as belonging to the visible page rather than defaulting to page one.
  if(canvas?.id==='studentCanvas'&&window.ccWorkbookCurrentPage&&content.length){
   const last=content.at(-1);
   if(last?.op==='stroke'&&last.page===undefined)events=[...content.slice(0,-1),{...last,page:window.ccWorkbookCurrentPage()}];
  }
  return renderWork(canvas,events,until,forced);
 }
 return previousDraw(canvas,events,until);
};
// The pure renderer is also installed on the projector-only window. No tools there.
if(new URLSearchParams(location.search).get('mode')==='projector')return;
const studentCanvas=$('studentCanvas'),teacherCanvas=$('teacherCanvas');
if(!studentCanvas||!teacherCanvas)return;
const css=document.createElement('style');
css.textContent=[
 '#ccMathPalette{padding:10px;background:#f5faf8;border:1px solid #c8e1db;border-radius:11px;margin:7px 8px}',
 '#ccMathPalette summary{cursor:pointer;font:850 13px system-ui;color:#125a52;min-height:40px;display:flex;align-items:center}',
 '#ccMathObjects{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:7px;margin:8px 0}',
 '#ccMathObjects button{min-height:48px;padding:8px 7px;border:1px solid #b7d6ce;border-radius:9px;background:#fff;color:#245d53;font:800 12px system-ui}',
 '#ccMathObjects button[aria-pressed=true]{background:#d1efe5;box-shadow:inset 0 0 0 2px #0f766e}',
 '#ccMathDelete{min-height:43px;padding:8px 11px;border:1px solid #e2b0aa;color:#a43935;background:#fff2f0;border-radius:9px;font-weight:850}',
 '#ccMathHint{margin:6px 0;font:12px/1.5 system-ui;color:#537670}',
 '#ccStudentPages,#ccTeacherPages{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:8px 10px;background:#eef7f5;border:1px solid #cde4dc;border-radius:10px;margin:8px 0}',
 '#ccStudentPages button,#ccTeacherPages button{min-width:46px;min-height:43px;padding:7px 11px;font:800 12px system-ui;border:1px solid #b0d5c8;background:#fff;border-radius:8px;color:#1b6458}',
 '#ccStudentPages button[aria-pressed=true],#ccTeacherPages button[aria-pressed=true]{background:#0f766e;border-color:#0f766e;color:#fff}',
 '#ccStudentPages strong,#ccTeacherPages strong{font:850 12px system-ui;color:#355e55;margin-right:4px}',
 '#ccWorkbookStatus{font:750 11px/1.5 system-ui;color:#53726d;margin:5px 10px}',
 '#ccWorkbookPolicy{padding:10px;margin:10px 0;background:#f6faf8;border:1px solid #c4ded5;border-radius:11px}',
 '#ccWorkbookPolicy h3{font:850 14px system-ui;color:#27544e;margin:0 0 8px}',
 '#ccWorkbookPolicy .cc-policy-options{display:flex;gap:8px 14px;flex-wrap:wrap}',
 '#ccWorkbookPolicy label{display:flex;gap:5px;align-items:center;font:750 12px system-ui;color:#2d6559}',
 '#ccWorkbookPolicy input{width:auto}',
 '#ccWorkbookPolicy small{font:12px/1.5 system-ui;color:#5e7870}',
 '#ccWorkbookReport{padding:9px;margin-top:10px;border-radius:11px;background:#f5f9fe;border:1px solid #cadeed}',
 '#ccWorkbookReport h3{font-size:14px;margin:0 0 8px}',
 '#ccWorkbookReport select{width:auto;min-width:170px;max-width:100%;padding:7px;font-size:12px}',
 '#ccWorkbookReport button{font-size:12px;padding:8px 11px;min-height:42px;border-radius:8px;border:1px solid #aacdc1;color:#095f54;background:#e0f4ec;font-weight:850}',
 '#ccWorkbookReport .cc-report-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}',
 '@media(max-width:600px){#ccMathObjects{grid-template-columns:repeat(2,minmax(0,1fr))}#ccStudentPages button{min-width:42px}}'
].join('\n');document.head.appendChild(css);
const button=(label,title)=>{
 const b=document.createElement('button');b.type='button';b.textContent=label;b.title=title||label;return b;
};
let currentPage=1,teacherPage=null,mathTool='',selectedMathId='',policy=defaultPolicy(),knownQuestionId='';
window.ccWorkbookCurrentPage=()=>currentPage;
const isPupil=()=>state.role==='student'&&Boolean(state.question);
const isInteractive=()=>isPupil()&&!state.question?.ended&&$ ('ccEyesOverlay')?.hidden!==false&&state.mode!=='archive'&&window.ccPupilTeacherTakeoverActive!==true;
const eventTime=()=>Math.max(0,Date.now()-(state.question?.startedAt||Date.now()));
const pupilPages=document.createElement('div');pupilPages.id='ccStudentPages';
const pupilPagesLabel=document.createElement('strong');pupilPagesLabel.textContent='Working pages';pupilPages.append(pupilPagesLabel);
const pageButtons=[];
for(let page=1;page<=MAX_PAGES;page++){
 const b=button('Page '+page,'Go to working page '+page);b.dataset.page=String(page);
 b.onclick=()=>{
  if(!isInteractive()||(!policy.pages&&page!==1)){toast('Your teacher has restricted working pages.');return}
  if(page===currentPage)return;
  currentPage=page;selectedMathId='';mathTool='';
  chooseMath();
  addInk({op:'page',page,at:eventTime()});
  refreshPupilPage();paintPupilBoard();
 };
 pupilPages.append(b);pageButtons.push(b);
}
const pupilBoardCard=studentCanvas.closest('.card');
pupilBoardCard?.before(pupilPages);
const studentMsg=document.createElement('div');studentMsg.id='ccWorkbookStatus';
studentMsg.textContent='Page 1 of 3 · your work is saved separately on each page.';
pupilPages.after(studentMsg);
const toolPanel=document.createElement('details');toolPanel.id='ccMathPalette';
const toolHeading=document.createElement('summary');toolHeading.textContent='▦ Maths Objects · Counters, Place Value, Fractions';
const choiceWrap=document.createElement('div');choiceWrap.id='ccMathObjects';
const choices=[
 ['counter','● Counter'],['one','□ One'],['ten','▥ Ten'],['hundred','▦ Hundred'],
 ['half','½ Fraction'],['third','⅓ Fraction'],['quarter','¼ Fraction'],['numberLine','↔ Number line']
];
const mathBtns=new Map();
for(const [kind,label] of choices){
 const b=button(label,'Place and move a '+kind+' model on this working page');
 b.dataset.mathKind=kind;b.setAttribute('aria-pressed','false');
 b.onclick=()=>{window.mwPupilRichTools?.exitHighlighter();mathTool=kind;selectedMathId='';chooseMath();toolPanel.open=true;toast('Tap your working to place '+label.replace(/^[^ ]+ /,'')+'. Drag a model to move it.');};
 choiceWrap.append(b);mathBtns.set(kind,b);
}
const moveMath=button('↔ Move existing object','Tap and drag a Mathematics object');
moveMath.id='ccMathMove';
moveMath.onclick=()=>{window.mwPupilRichTools?.exitHighlighter();mathTool='move';selectedMathId='';chooseMath();toolPanel.open=true};
const eraseMath=button('⌫ Remove selected object','Select a Mathematics object to remove it');
eraseMath.id='ccMathDelete';eraseMath.onclick=()=>{
 if(!isInteractive()||!policy.math||!selectedMathId){toast('Tap a Maths object to select it first.');return}
 addInk({op:'math',action:'remove',id:selectedMathId,page:currentPage,at:eventTime()});
 selectedMathId='';paintPupilBoard();
};
const mathHint=document.createElement('p');mathHint.id='ccMathHint';
mathHint.textContent='Choose an object, tap the board to place it, drag to move, or select and remove. Each action can be undone.';
toolPanel.append(toolHeading,choiceWrap,moveMath,eraseMath,mathHint);
pupilPages.after(toolPanel);
function chooseMath(){
 for(const [kind,b] of mathBtns)b.setAttribute('aria-pressed',String(mathTool===kind));
 moveMath.setAttribute('aria-pressed',String(mathTool==='move'));
 studentCanvas.style.cursor=mathTool?'grab':'crosshair';
}
function refreshPupilPage(){
 for(const b of pageButtons){
  const p=Number(b.dataset.page);
  b.setAttribute('aria-pressed',String(p===currentPage));
  b.disabled=(!policy.pages&&p!==1)||!isInteractive();
 }
 studentMsg.textContent='Page '+currentPage+' of '+MAX_PAGES+(policy.pages?' · separate working on each page.':' · page changes restricted by your teacher.');
 for(const b of mathBtns.values())b.disabled=!policy.math||!isInteractive();
 moveMath.disabled=!policy.math||!isInteractive();
 eraseMath.disabled=!policy.math||!isInteractive()||!selectedMathId;
 toolHeading.textContent=policy.math?'▦ Maths Objects · Counters, Place Value, Fractions':'▦ Maths Objects · Locked by teacher';
}
window.ccWorkbookRefreshPupilTools=refreshPupilPage;
function paintPupilBoard(){renderWork(studentCanvas,state.myEvents||[],Infinity,currentPage)}
window.ccWorkbookGotoPage=page=>{
 const next=clamp(Number(page)||1,1,MAX_PAGES);
 if(currentPage===next)return;
 currentPage=next;selectedMathId='';mathTool='';chooseMath();refreshPupilPage();paintPupilBoard();
};
const stage=$('ccPupilStage'),viewport=$('ccZoomViewport');
const xy=e=>{
 if(window.mwContinuousSheet)return window.mwContinuousSheet.point(e);
 const rect=studentCanvas.getBoundingClientRect();
 return{x:clamp((e.clientX-rect.left)/rect.width*1000,0,1000),y:clamp((e.clientY-rect.top)/rect.height*600,0,600)};
};
let mathDrag=null;
function hitObject(point){
 const objects=workModel(state.myEvents,Infinity,currentPage).objects;
 for(const item of objects.slice().reverse()){
  const [w,h]=window.ccMathObjectBounds(item);
  if(Math.abs(point.x-item.x)<w/2+8&&Math.abs(point.y-item.y)<h/2+8)return item;
 }
 return null;
}
function previewDrag(x,y){
 const obj=mathDrag?.item;if(!obj||!mathDrag?.dragged)return;
 renderWork(studentCanvas,[...state.myEvents,{op:'math',action:'move',id:obj.id,x,y,page:currentPage,at:eventTime()}],Infinity,currentPage);
}
if(stage){
 stage.addEventListener('pointerdown',e=>{
  if(!mathTool||!policy.math)return;
  e.preventDefault();e.stopImmediatePropagation();
  if(!isInteractive()){toast('Wait for your teacher to resume working.');return}
  if(e.pointerType==='mouse'&&e.button!==0)return;
  // Keep the existing "Move" tool working independently of Maths objects.
  if($('ccMoveTool')?.getAttribute('aria-pressed')==='true')return;
  const point=xy(e),item=hitObject(point);
  mathDrag={pointer:e.pointerId,start:point,last:point,item,dragged:false};
  if(item){selectedMathId=item.id;refreshPupilPage()}
  else{selectedMathId='';refreshPupilPage()}
  try{stage.setPointerCapture(e.pointerId)}catch{}
 },true);
 stage.addEventListener('pointermove',e=>{
  if(!mathDrag||mathDrag.pointer!==e.pointerId)return;
  e.preventDefault();e.stopImmediatePropagation();
  mathDrag.last=xy(e);
  if(mathDrag.item&&Math.hypot(mathDrag.last.x-mathDrag.start.x,mathDrag.last.y-mathDrag.start.y)>3)mathDrag.dragged=true;
  if(mathDrag.dragged)previewDrag(mathDrag.last.x,mathDrag.last.y);
 },true);
 const end=e=>{
  if(!mathDrag||mathDrag.pointer!==e.pointerId)return;
  e.preventDefault();e.stopImmediatePropagation();
  const drag=mathDrag;mathDrag=null;
  if(drag.item&&drag.dragged){
   addInk({op:'math',action:'move',id:drag.item.id,x:drag.last.x,y:drag.last.y,page:currentPage,at:eventTime()});
  }else if(!drag.item&&mathTool!=='move'){
   const count=workModel(state.myEvents,Infinity,currentPage).objects.length;
   if(count>=30)toast('Up to 30 Maths objects per page.');
   else{
    const id='m'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
    addInk({op:'math',action:'add',id,kind:mathTool,x:drag.start.x,y:drag.start.y,page:currentPage,at:eventTime()});
    selectedMathId=id;
   }
  }
  refreshPupilPage();paintPupilBoard();
 };
 stage.addEventListener('pointerup',end,true);
 stage.addEventListener('pointercancel',e=>{if(mathDrag?.pointer!==e.pointerId)return;e.preventDefault();e.stopImmediatePropagation();mathDrag=null;paintPupilBoard()},true);
}
for(const id of ['penTool','eraserTool','ccPupilLine','ccPupilRect','ccPupilText']){
 $(id)?.addEventListener('click',()=>{mathTool='';selectedMathId='';chooseMath();refreshPupilPage()},true);
}
// Existing pupil drawing + undo/redo is preserved; new events carry their page
// to the Worker, teacher, reconnection cache, session export and PDF print.
let shapeTool='';
for(const [id,type] of [['ccPupilLine','line'],['ccPupilRect','rectangle']]){
 $(id)?.addEventListener('click',()=>{shapeTool=type;},false);
}
$('penTool')?.addEventListener('click',()=>{shapeTool=''},false);
$('eraserTool')?.addEventListener('click',()=>{shapeTool=''},false);
function inkAllowed(event){
 if(event.op==='math')return policy.math;
 if(event.op==='page')return policy.pages||event.page===1;
 if(!policy.pages&&pageOf(event)!==1)return false;
 if(event.op==='text')return policy.text;
 if(event.op==='stroke'){
  if(['line','rectangle'].includes(event.tool))return policy.shapes;
  if(event.color==='#ffffff')return policy.eraser;
  return policy.pen;
 }
 return true;
}
const priorAdd=addInk;
addInk=function(event){
 if(state.role==='student'){
  event.page=Number.isInteger(event.page)?event.page:currentPage;
  if(event.op==='stroke'&&shapeTool&&!event.tool)event.tool=shapeTool;
  if(!inkAllowed(event)){toast('Your teacher has disabled this tool.');paintPupilBoard();return}
  if(state.question?.ended){toast('This question has ended.');return}
 }
 priorAdd(event);
 if(state.role==='student')paintPupilBoard();
};
window.ccWorkbookSelectionEdit=()=>isInteractive()&&state.question?.whiteboardEnabled!==false&&!state.question?.explaining;
window.ccWorkbookSelectionBatch=events=>{
 const mathMove=events.length===1&&events[0].op==='math'&&events[0].action==='move';
 if(!window.ccWorkbookSelectionEdit()||(!mathMove&&!policy.eraser)||events.some(e=>!inkAllowed(e)))return 'This tool is restricted by your teacher.';
 if(state.mode==='live'&&state.ws?.readyState!==1)return 'Reconnect before editing your selection.';
 if(state.mode==='live'&&state.myEvents.length+events.length>1200)return 'There is not enough drawing history left for this edit.';
 if(!mathMove&&window.ccAnnotationHasMaskedEvents?.(studentCanvas))return 'Your teacher has marked this board. Group edits are unavailable on marked work.';
 if(!mathMove&&state.question?.workspace?.kind==='equalSharing')return 'Use the individual maths tools for this prepared activity.';
 const previousShape=shapeTool;shapeTool='';
 try{for(const event of events)addInk(event);}finally{shapeTool=previousShape;}
 return '';
};
function applyPupilPermissions(){
 const keys={pen:['penTool','ccPupilHighlighter'],eraser:['eraserTool'],shapes:['ccPupilLine','ccPupilRect'],text:['ccPupilText']};
 for(const [name,ids] of Object.entries(keys))for(const id of ids){
  const element=$(id);if(element)element.disabled=!policy[name];
 }
 if(!policy.pen)window.mwPupilRichTools?.exitHighlighter();
 if(!policy.math){mathTool='';selectedMathId='';chooseMath();}
 if(!policy.pages&&currentPage!==1){currentPage=1;selectedMathId='';if(isPupil()&&!state.question?.ended)addInk({op:'page',page:1,at:eventTime()});paintPupilBoard();}
 refreshPupilPage();
}
// Teacher: monitor a particular page without changing the pupil's working.
const teacherPages=document.createElement('div');teacherPages.id='ccTeacherPages';
const tLabel=document.createElement('strong');tLabel.textContent='Inspect pupil page';
teacherPages.append(tLabel);
const teacherBtns=[];
for(let i=1;i<=MAX_PAGES;i++){
 const b=button('Page '+i,'Inspect page '+i+' of the selected pupil');
 b.onclick=()=>{
  teacherPage=i;teacherCanvas.dataset.ccWorkbookPage=String(i);
  for(let p=0;p<teacherBtns.length;p++)teacherBtns[p].setAttribute('aria-pressed',String(p+1===teacherPage));
  drawCommands(teacherCanvas,state.selectedEvents||[]);
 };
 teacherPages.append(b);teacherBtns.push(b);
}
teacherCanvas?.closest('.boardBox')?.before(teacherPages);
function updateTeacherPage(pupil){
 const from=Number(pupil?.currentPage)||1;
 teacherPage=clamp(from,1,MAX_PAGES);
 teacherCanvas.dataset.ccWorkbookPage=String(teacherPage);
 teacherBtns.forEach((b,i)=>b.setAttribute('aria-pressed',String(i+1===teacherPage)));
 drawCommands(teacherCanvas,state.selectedEvents||[]);
}
const priorSelectPupil=selectPupil;
selectPupil=function(id){priorSelectPupil(id);updateTeacherPage(state.pupils.get(id))};
// Teacher: persist the tool policy in the authenticated Durable Object.
const teacherPanel=document.createElement('section');teacherPanel.id='ccWorkbookPolicy';
teacherPanel.innerHTML='<h3>Teacher controls · Pupil drawing tools</h3><div class="cc-policy-options"></div><small>Choose which tools pupils may use. Live rules are enforced by the classroom Worker, not just by disabled buttons.</small>';
const policyOptions=teacherPanel.querySelector('.cc-policy-options');
const teacherPolicyInputs=new Map();
const policyLabels={pen:'Freehand pen',eraser:'Eraser',shapes:'Line + Rectangle',text:'Typed text',math:'Maths objects',pages:'Pages 2–3'};
for(const key of POLICY_KEYS){
 const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.checked=true;input.dataset.policyKey=key;
 label.append(input,document.createTextNode(policyLabels[key]));policyOptions.append(label);teacherPolicyInputs.set(key,input);
 input.addEventListener('change',()=>{
  if(state.mode==='live'){
   if(state.ws?.readyState!==1){toast('Reconnect before changing pupil tool permissions.');input.checked=policy[key];return}
   send({type:'toolPolicy',policy:{[key]:input.checked}});
  }else{
   policy[key]=input.checked;applyPolicyUI();toast('Demo tool permission updated. Live enforcement requires Worker v12.');
  }
 });
}
$('ccV8TeacherControls')?.append(teacherPanel);
function applyPolicyUI(){
 for(const [key,input] of teacherPolicyInputs)input.checked=policy[key]!==false;
 applyPupilPermissions();
}
const report=document.createElement('section');report.id='ccWorkbookReport';
report.innerHTML='<h3>PDF work reports</h3><div class="cc-report-row"><select id="ccReportScope" aria-label="PDF report scope"><option value="selected">Selected pupil · All questions</option><option value="class">Whole class · All questions</option></select><button id="ccReportPrint" type="button">Print / Save as PDF</button></div><small>Print-ready workbook showing pupil working pages, answers and retries. In Chrome or Edge, choose “Save as PDF” in the print dialog. Live sessions require an authenticated teacher export.</small>';
$('sessionArchivePanel')?.append(report);
const escapeHTML=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
function questionsForReport(){
 if(state.mode==='demo'){
  if(!state.question)return[];
  return [{question:state.question,pupils:[...state.pupils.values()].map(p=>({...p,events:p.events||[],history:p.answer?[{value:p.answer,correct:p.correct,round:0}]:[]}))}];
 }
 return [];
}
function pngPage(events,page,teacherAnnotations){
 const canvas=document.createElement('canvas');canvas.width=1000;canvas.height=600;
 canvas.ccAnnotationRecord=teacherAnnotations||null;
 renderWork(canvas,events||[],Infinity,page);
 window.ccAnnotationDrawOnCanvas?.(canvas,teacherAnnotations||null,page);
 return canvas.toDataURL('image/jpeg',.84);
}
function generatePrintable(win,entries,selected){
 const pages=[];
 for(const entry of entries){
  const q=entry.question||{};
  for(const pupil of entry.pupils||[]){
   if(selected&&pupil.id!==selected)continue;
   const events=Array.isArray(pupil.events)?pupil.events:[];
   const total=Math.min(MAX_PAGES,Math.max(1,...events.map(e=>pageOf(e)),Number(pupil.currentPage)||1));
   for(let page=1;page<=total;page++){
    const answer=Array.isArray(pupil.history)&&pupil.history.length?pupil.history.at(-1)?.value:pupil.answer;
    const result=pupil.correct===true?'Correct':pupil.correct===false?'Review needed':'Not yet marked';
    const image=q.image?.startsWith('data:image/')?'<img class="question-img" alt="Cropped mathematics question" src="'+escapeHTML(q.image)+'">':'';
    const retries=(pupil.history||[]).map(a=>escapeHTML(a.value||'')).filter(Boolean).join(' → ');
    const jpg=pngPage(events,page,pupil.teacherAnnotations);
    pages.push('<article class="sheet"><header><strong>Mathematics · Learning Record</strong><span>Question '+escapeHTML(q.number||'')+' · Page '+page+'/'+total+'</span></header><h2>'+escapeHTML(pupil.name||'Pupil')+'</h2><p class="prompt">'+escapeHTML(q.prompt||'Maths question')+'</p>'+image+'<p class="response"><b>Answer:</b> '+escapeHTML(answer||'Not submitted')+' <b>· Status:</b> '+result+'</p><p class="history"><b>Answer history:</b> '+(retries||'—')+'</p><img class="drawing" alt="Pupil working on page '+page+'" src="'+jpg+'"><p class="footer">Pupil working remains as originally recorded. Drawings are teacher-review evidence, not automatic assessment.</p></article>');
   }
  }
 }
 if(!pages.length)throw Error('No pupil working is available for this report.');
 const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Mini Whiteboard · Pupil Work PDF</title><style>@page{size:A4 portrait;margin:12mm}*{box-sizing:border-box}body{font:12px/1.45 Arial,sans-serif;color:#17324d;margin:0;background:#eef3f2}.sheet{background:#fff;width:190mm;min-height:255mm;margin:8mm auto;padding:10mm;break-after:page;page-break-after:always;box-shadow:0 2px 12px #0001}.sheet:last-child{break-after:auto}header{display:flex;justify-content:space-between;border-bottom:2px solid #138172;padding-bottom:8px}h2{font-size:22px;margin:12px 0 6px}.prompt{font-size:14px;white-space:pre-wrap}.question-img{max-width:100%;max-height:75mm;object-fit:contain}.response,.history{padding:7px;background:#f3faf7;border-radius:5px;overflow-wrap:anywhere}.drawing{display:block;width:100%;height:auto;border:1px solid #bfd7d2;margin-top:10px}.footer{font-size:10px;color:#697a76;margin-top:11px}.actions{position:sticky;top:0;padding:9px;background:#d8f2e8;text-align:center}.actions button{font-weight:800;padding:8px 15px;border-radius:9px;background:#0f766e;color:white;border:0}@media print{body{background:white}.sheet{margin:0;width:100%;min-height:0;padding:0;box-shadow:none}.actions{display:none}}</style></head><body><div class="actions"><button onclick="window.print()">Print / Save as PDF</button> · Choose Save as PDF in the printer options</div>'+pages.join('')+'</body></html>';
 win.document.open();win.document.write(html);win.document.close();
 const pics=[...win.document.images];
 Promise.all(pics.map(img=>img.complete?Promise.resolve():new Promise(resolve=>{img.onload=resolve;img.onerror=resolve}))).then(()=>win.setTimeout(()=>win.print(),400));
}
$('ccReportPrint').onclick=async()=>{
 if(state.role!=='teacher'){toast('Only the teacher may create pupil reports.');return}
 const scope=$('ccReportScope').value,selected=scope==='selected'?state.selected:null;
 if(scope==='selected'&&!selected){toast('Select a pupil in the dashboard first.');return}
 if(!['live','demo'].includes(state.mode)){toast('Open a live or demo classroom before exporting a PDF.');return}
 const win=window.open('','_blank');
 if(!win){toast('Please allow pop-ups for this page to print reports.');return}
 win.document.write('<p style="font:16px system-ui;padding:25px">Preparing your pupil work report…</p>');
 try{
  let entries;
  if(state.mode==='demo')entries=questionsForReport();
  else{
   if(!state.teacherToken||!state.room)throw Error('Teacher session is not authenticated.');
   const endpoint=state.backend.replace(/\/$/,'')+'/api/export-session?code='+encodeURIComponent(state.room);
   const reply=await fetch(endpoint,{headers:{Authorization:'Bearer '+state.teacherToken},cache:'no-store'});
   if(!reply.ok)throw Error('Teacher-authorised session export failed.');
   const payload=await reply.json();if(!payload.ok||!Array.isArray(payload.session?.questions))throw Error('Session export data is incomplete.');
   entries=payload.session.questions;
  }
  generatePrintable(win,entries,selected);
 }catch(error){
  win.document.open();
  win.document.write('<p style="font:16px system-ui;color:#9a3535;padding:25px">Could not prepare the PDF report. '+escapeHTML(error.message||String(error))+'</p>');
  win.document.close();toast(error.message||String(error));
 }
};
// Prevent accidental live connection to an older classroom Worker that lacks
// the new page and tool policy enforcement.
async function verifyWorkbookWorker(raw){
 const u=new URL(raw);
 if(u.protocol!=='https:'&&u.origin!==location.origin)throw Error('Use the HTTPS URL of your Workbook Worker v12.');
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);let response;try{response=await fetch(u.origin+'/api/health',{cache:'no-store',signal:controller.signal});}catch(error){throw Error('Classroom server did not respond. Check your internet connection and try Start Class again.');}finally{clearTimeout(timer);}
 if(!response.ok)throw Error('Classroom backend is not reachable.');
 const info=await response.json();
 if(info.version!=='v12')throw Error('This beta requires Maths Workbook Worker v12. Your earlier Worker will not support these tools.');
 return true;
}
const oldCreate=$('createRoom')?.onclick;
if(oldCreate)$('createRoom').onclick=async function(){
 const button=$('createRoom');button.disabled=true;toast('Connecting to classroom server…');try{await verifyWorkbookWorker($('backend').value);return await oldCreate()}catch(error){toast(error.message||String(error))}finally{button.disabled=false;}
};
const oldJoin=$('joinLive')?.onclick;
if(oldJoin)$('joinLive').onclick=async function(){
 try{await verifyWorkbookWorker($('studentBackend').value);return await oldJoin()}catch(error){toast(error.message||String(error))}
};
// Legacy local backup additionally recognises new event types, through a
// versioned recovery script loaded alongside this one.
const priorHandle=handle;
handle=function(d){
 if(d?.type==='toolPolicy'&&d.policy){
  policy={...defaultPolicy(),...d.policy};applyPolicyUI();return;
 }
 if(d?.type==='toolDenied'){
  toast('Your teacher has restricted that tool.');return;
 }
 const prevId=state.question?.id||'';
 priorHandle(d);
 if(d?.type==='welcome'){
  policy={...defaultPolicy(),...(d.toolPolicy||{})};
  if(d.role==='student'){
   knownQuestionId=state.question?.id||'';
   currentPage=clamp(d.currentPage||workModel(state.myEvents).page,1,MAX_PAGES);
   selectedMathId='';mathTool='';chooseMath();
   refreshPupilPage();paintPupilBoard();
  }
  if(d.role==='teacher')updateTeacherPage(state.pupils.get(state.selected));
  applyPolicyUI();
 }
 if(d?.type==='question'){
  const now=state.question?.id||'';
  if(state.role==='student'){
   if(now!==prevId){currentPage=1;knownQuestionId=now;selectedMathId='';mathTool='';chooseMath();}
   refreshPupilPage();paintPupilBoard();
  }
  if(state.role==='teacher')updateTeacherPage(state.pupils.get(state.selected));
 }
 if(d?.type==='workPreview'&&state.role==='teacher'&&d.id===state.selected){
  drawCommands(teacherCanvas,state.selectedEvents||[]);
 }
 if(d?.type==='status'&&state.role==='teacher'&&d.pupil?.id===state.selected&&teacherPage===null){
  updateTeacherPage(state.pupils.get(state.selected));
 }
};
const prevDemo=demoLaunch;
demoLaunch=function(question){prevDemo(question);currentPage=1;selectedMathId='';mathTool='';chooseMath();refreshPupilPage()};
const prevSetup=setupDemo;
setupDemo=function(){prevSetup();policy=defaultPolicy();currentPage=1;teacherPage=null;applyPolicyUI()};
const prevRole=selectRole;
selectRole=function(role){prevRole(role);applyPolicyUI();if(role==='student')refreshPupilPage()};
chooseMath();applyPolicyUI();refreshPupilPage();teacherBtns.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===0)));
})();


