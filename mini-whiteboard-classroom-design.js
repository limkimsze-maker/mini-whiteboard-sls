/* A spacious pupil sheet and the teacher's monitor → explain → reveal lesson. */
(()=>{
'use strict';
const $=id=>document.getElementById(id),params=new URLSearchParams(location.search);
const projector=params.get('mode')==='projector',pupil=params.has('pupil')||location.pathname.endsWith('-pupil.html');
document.body.classList.add(projector?'mw-display':pupil?'mw-pupil':'mw-teacher');
const css=document.createElement('link');css.rel='stylesheet';css.href='./mini-whiteboard-classroom-design.css?v=20261204guided1';document.head.append(css);
const make=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text)el.textContent=text;return el;};
const button=(id,label,action)=>{const b=make('button','',label);b.id=id;b.type='button';b.onclick=action;return b;};
const text=(id,value)=>{const el=$(id);if(el&&el.textContent!==value)el.textContent=value;};
let solution=[],solutionQuestion='',teacherView='prepare',answerReceived=false,pendingSolution=0,solveSnapshot=null;
const boardCache=new Map();
function takeSolution(message){
 const q=state.question;
 if(q?.id!==solutionQuestion){solutionQuestion=q?.id||'';solution=boardCache.get(solutionQuestion)||[];pendingSolution=0;}
 if(message?.type==='welcome'||message?.type==='projectQuestion'){
  if(Array.isArray(message.teaching)){solution=message.teaching;boardCache.set(solutionQuestion,solution);}
 }
 if(message?.questionId!==solutionQuestion)return;
 if(message.type==='teachingBoard'){solution=message.events||[];pendingSolution=0;}
 if(message.type==='teachingInk'){solution=[...solution,message.event];pendingSolution=Math.max(0,pendingSolution-1);}
 boardCache.set(solutionQuestion,solution);
}
// Draw the same question and transparent ink layer on teacher, pupil and projector.
const teachingImages=new Map();
function paintQuestionBoard(canvas,events,q){
 const c=canvas.getContext('2d');if(!c)return;
 c.save();c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,1000,600);c.fillStyle='#fff';c.fillRect(0,0,1000,600);
 // The same 1000 × 600 coordinate space is used on every screen.
 // The question is confined to the left 500px; the right half is reserved for working.
 const kind=p=>p?.manualMarking?'Written / teacher-marked':p?.type==='mcq'?'Multiple choice':p?.type==='tf'?'True or false':'Short answer';
 c.textBaseline='top';c.fillStyle='#eaf1f6';c.fillRect(0,0,1000,36);
 c.fillStyle='#28465f';c.font='700 19px system-ui, sans-serif';c.fillText('QUESTION'+(q?.number?' '+q.number:''),18,8);c.fillText('WORKING WHITEBOARD',518,8);
 c.beginPath();c.strokeStyle='#8095a6';c.lineWidth=2;c.moveTo(500,0);c.lineTo(500,600);c.stroke();
 c.save();c.beginPath();c.rect(0,36,500,564);c.clip();
 const blocks=[{value:(q?.partB?'Part A · ':'')+kind(q),small:true},{value:q?.prompt||'Look at the question image.'}];
 const answers=p=>p?.type==='mcq'?(p.options||[]).map((v,i)=>String.fromCharCode(65+i)+'. '+v):p?.type==='tf'?['True or false?']:[];
 for(const value of answers(q))blocks.push({value,small:true});
 if(q?.partB){blocks.push({value:'Part B · '+kind(q.partB),small:true});for(const value of answers(q.partB))blocks.push({value,small:true});}
 const wrap=(value,size)=>{c.font='600 '+size+'px system-ui, sans-serif';const lines=[];let line='';for(const word of String(value).split(/\s+/)){if(line&&c.measureText(line+' '+word).width>464){lines.push(line);line='';}if(c.measureText(word).width>464){for(const ch of word){if(line&&c.measureText(line+ch).width>464){lines.push(line);line='';}line+=ch;}}else line+=(line?' ':'')+word;}if(line)lines.push(line);return lines;};
 let font=29,layout,height;const budget=q?.image?310:536;
 const recalc=()=>{layout=blocks.map(b=>{const size=b.small?Math.max(11,font-5):font;return {...b,size,lines:wrap(b.value,size)};});height=layout.reduce((n,b)=>n+b.lines.length*(b.size+4)+5,0);};
 recalc();while(height>budget&&font>9){font--;recalc();}
 let y=49;for(const b of layout){c.font='600 '+b.size+'px system-ui, sans-serif';c.fillStyle=b.small?'#426581':'#17283b';for(const line of b.lines){c.fillText(line,18,y,464);y+=b.size+4;}y+=5;}
 if(q?.image){let img=teachingImages.get(q.image);if(!img){img=new Image();const key=q.image;teachingImages.set(key,img);img.onload=()=>{if(state.question?.image===key)paintSolution();};img.src=key;}if(img.complete&&img.naturalWidth){const available=Math.max(1,589-y),scale=Math.min(464/img.naturalWidth,available/img.naturalHeight);const w=img.naturalWidth*scale,h=img.naturalHeight*scale;c.drawImage(img,(500-w)/2,y,w,h);}}
 c.restore();
 const ink=document.createElement('canvas');ink.width=1000;ink.height=600;const k=ink.getContext('2d');const strokes=[],redo=[];
 for(const e of events){if(e.op==='clear'){strokes.length=0;redo.length=0;}else if(e.op==='undo'){if(strokes.length)redo.push(strokes.pop());}else if(e.op==='redo'){if(redo.length)strokes.push(redo.pop());}else if(e.op==='stroke'||e.op==='text'||e.op==='textMove'){strokes.push(e);redo.length=0;}}
 const moves=new Map();for(const e of strokes)if(e.op==='textMove')moves.set(e.target,e);
 for(const original of strokes){if(original.op==='textMove')continue;const m=original.op==='text'?moves.get(original.id):null;const e=m?{...original,...m,op:'text'}:original;if(e.deleted)continue;if(e.op==='text'){k.globalAlpha=1;const kind=mathKind(e);if(kind&&window.ccDrawMathObject){k.globalCompositeOperation='source-over';window.ccDrawMathObject(k,{kind,id:e.id,x:e.x,y:e.y});continue;}k.globalCompositeOperation='source-over';k.fillStyle=e.color||'#17324d';k.font=(e.italic?'italic ':'')+(e.bold?'bold ':'')+(e.size||30)+'px system-ui, sans-serif';k.textBaseline='top';k.fillText(e.text||'',e.x,e.y,Math.max(1,(e.x<500?500:1000)-e.x));if(e.underline)k.fillRect(e.x,e.y+(e.size||30),Math.min(k.measureText(e.text||'').width,1000-e.x),2);continue;}const pts=e.pts||[];if(!pts.length)continue;k.globalCompositeOperation=e.color==='#ffffff'?'destination-out':'source-over';k.globalAlpha=window.MWAnnotationUI.isHighlight(e.color)?.55:1;k.strokeStyle=e.color||'#17324d';k.fillStyle=k.strokeStyle;k.lineWidth=e.width||4;k.lineCap='round';k.lineJoin='round';k.beginPath();if(pts.length===1){k.arc(pts[0][0],pts[0][1],k.lineWidth/2,0,Math.PI*2);k.fill();}else{k.moveTo(...pts[0]);for(const pt of pts.slice(1))k.lineTo(...pt);k.stroke();}}
 c.drawImage(ink,0,0);c.restore();
}
function paintSolution(extra){
 const canvas=projector?$('mwProjectedSolution'):pupil?$('mwSharedSolutionCanvas'):$('mwSolutionCanvas');if(!canvas)return;
 paintQuestionBoard(canvas,extra?[...solution,extra]:solution,state.question);
 if(!projector&&!pupil)text('mwSolutionSync',state.mode==='demo'?'Demo board · open the extended display to practise':state.ws?.readyState!==1?'Reconnecting · wait before writing':pendingSolution?'Sending your writing…':'Your writing is saved and shared with the class during teaching.');
}
function solutionEvent(event){
 if(!state.question)return;
 if(state.mode==='live'){
  if(state.ws?.readyState!==1){toast('Reconnect before writing on the solution board.');return;}
  pendingSolution++;send({type:'teachingInk',questionId:state.question.id,event});paintSolution(event);
 }else if(state.mode==='demo'){
  solution=[...solution,event];boardCache.set(solutionQuestion,solution);paintSolution();
  window.MWLessonDisplay?.postSolution(solution);
 }
}
function questionText(root,q){
 if(root.id==='mwSolveQuestion'){const snapshot=[q?.id,q?.prompt,q?.image,q?.type,JSON.stringify(q?.options),JSON.stringify(q?.partB)];if(solveSnapshot&&snapshot.every((value,index)=>value===solveSnapshot[index]))return;solveSnapshot=snapshot;}
 root.replaceChildren();if(!q){root.append(make('p','','Launch a question to begin.'));return;}
 const h=make('h3','','Question '+q.number);const p=make('p','',q.prompt||'Look at the question image.');root.append(h,p);
 if(q.image){const image=new Image();image.src=q.image;image.alt='Current question';root.append(image);}
 if(q.type==='mcq'){const list=make('div','mw-solve-choices');for(const [i,option]of q.options.entries())list.append(make('span','',String.fromCharCode(65+i)+'. '+option));root.append(list);}
 if(q.type==='tf')root.append(make('div','mw-solve-choices','True or false?'));
 if(q.partB){root.append(make('h4','mw-solve-part-title','Part B'));if(q.partB.type==='mcq'){const list=make('div','mw-solve-choices');for(const [i,option]of q.partB.options.entries())list.append(make('span','',String.fromCharCode(65+i)+'. '+option));root.append(list);}else root.append(make('p','',q.partB.type==='tf'?'True or false?':q.partB.manualMarking?'Write Part B on the working sheet.':'Submit your Part B answer.'));}
}
const mathKinds=[['counter','Counter'],['one','One'],['ten','Ten'],['hundred','Hundred'],['half','½ fraction'],['third','⅓ fraction'],['quarter','¼ fraction'],['numberLine','Number line']];
const mathKind=e=>String(e?.id||'').startsWith('mwmath-')&&mathKinds.some(([v])=>v===e.text)?e.text:null;
const toolbar=(prefix,teacher=false)=>'<div class="mw-solution-tools mw-mirror-tools"><button id="'+prefix+'Select" type="button">Select</button><button id="'+prefix+'Pen" type="button" aria-pressed="true">Pen</button><button id="'+prefix+'Eraser" type="button" aria-pressed="false">Eraser</button><button id="'+prefix+'Highlighter" type="button" aria-pressed="false">Highlighter</button><select id="'+prefix+'HighlightColour" aria-label="Highlighter colour">'+window.MWAnnotationUI.options()+'</select><button id="'+prefix+'Text" type="button" aria-pressed="false">Text (T)</button><label>Text size <select id="'+prefix+'TextSize"><option>20</option><option selected>30</option><option>40</option><option>54</option></select></label><select id="'+prefix+'Shape" aria-label="Drawing tools"><option value="">Shapes</option><option value="line">Line</option><option value="arrow">Arrow</option><option value="double">Double arrow</option><option value="rectangle">Rectangle</option><option value="oval">Oval</option><option value="triangle">Triangle</option><option value="tick">Tick</option><option value="cross">Cross</option></select><select id="'+prefix+'Math" aria-label="Maths objects"><option value="">Maths objects</option>'+mathKinds.map(([v,l])=>'<option value="'+v+'">'+l+'</option>').join('')+'</select><button id="'+prefix+'Bold" type="button">B</button><button id="'+prefix+'Italic" type="button">I</button><button id="'+prefix+'Underline" type="button">U</button><button id="'+prefix+'Undo" type="button">Undo</button><button id="'+prefix+'Redo" type="button">Redo</button><button id="'+prefix+'Clear" type="button">Clear</button><label>Ink <input id="'+prefix+'Colour" type="color" value="#5145a5"></label><label>Size <input id="'+prefix+'Width" type="range" min="2" max="14" value="5"></label>'+(teacher?'<button id="mwSolutionProject" type="button">Project to class</button>':'')+'</div>';
let toolState={math:'',highlighter:false,highlightColour:'#fff100',select:false,shape:'',bold:false,italic:false,underline:false,eraser:false,text:false,textSize:30,colour:'#5145a5',width:5};
const toolPrefix=projector?'mwProjected':'mwSolution';
function renderTools(){const pen=$(toolPrefix+'Pen'),eraser=$(toolPrefix+'Eraser');if(!pen||!eraser)return;pen.setAttribute('aria-pressed',String(!toolState.math&&!toolState.highlighter&&!toolState.eraser&&!toolState.text&&!toolState.select&&!toolState.shape));$(toolPrefix+'Highlighter').setAttribute('aria-pressed',String(toolState.highlighter));$(toolPrefix+'HighlightColour').value=toolState.highlightColour;const canvas=projector?$('mwProjectedSolution'):$('mwSolutionCanvas');if(canvas)canvas.style.cursor=window.MWAnnotationUI.cursor(toolState.highlighter?'highlighter':toolState.eraser?'eraser':toolState.text?'text':toolState.select?'select':toolState.shape||'pen',toolState.highlightColour);$(toolPrefix+'Text').setAttribute('aria-pressed',String(toolState.text));$(toolPrefix+'TextSize').value=String(toolState.textSize);eraser.setAttribute('aria-pressed',String(toolState.eraser));$(toolPrefix+'Colour').value=toolState.colour;$(toolPrefix+'Width').value=String(toolState.width);$(toolPrefix+'Shape').value=toolState.shape;$(toolPrefix+'Math').value=toolState.math;for(const key of ['Select','Bold','Italic','Underline'])$(toolPrefix+key).setAttribute('aria-pressed',String(!!toolState[key.toLowerCase()]));}
function publishTools(){window.MWLessonDisplay?.postTeachingTools?.(state.question?.id,toolState);}
function applyTools(next){toolState={math:mathKinds.some(([v])=>v===next.math)?next.math:'',highlighter:!!next.highlighter,highlightColour:window.MWAnnotationUI.isHighlight(next.highlightColour)?next.highlightColour:'#fff100',select:!!next.select,shape:['line','arrow','double','rectangle','oval','triangle','tick','cross'].includes(next.shape)?next.shape:'',bold:!!next.bold,italic:!!next.italic,underline:!!next.underline,eraser:next.eraser===true,text:next.text===true,textSize:[20,30,40,54].includes(Number(next.textSize))?Number(next.textSize):30,colour:/^#[0-9a-f]{6}$/i.test(next.colour)?next.colour:'#5145a5',width:Math.max(2,Math.min(14,Number(next.width)||5))};renderTools();}
function remoteInput(action,data={}){if(!state.question||!(window.MWDisplayHost||window.opener))return;(window.MWDisplayHost||window.opener).postMessage({type:'mwTeachingDisplayInput',questionId:state.question.id,action,...data},location.origin);}
function bindTools(prefix){
 const change=next=>{applyTools({...toolState,...(('eraser' in next||'text' in next||'select' in next||'shape' in next)?{highlighter:false,math:''}:{}),...next});if(projector)remoteInput('tools',{tools:toolState});else publishTools();};
 $(prefix+'Math').onchange=e=>change({math:e.target.value,eraser:false,text:false,select:false,shape:'',highlighter:false});$(prefix+'Highlighter').onclick=()=>change({highlighter:true,eraser:false,text:false,select:false,shape:''});$(prefix+'HighlightColour').onchange=e=>change({highlightColour:e.target.value,highlighter:true,eraser:false,text:false,select:false,shape:''});$(prefix+'Pen').onclick=()=>change({eraser:false,text:false,select:false,shape:''});$(prefix+'Eraser').onclick=()=>change({eraser:true,text:false,select:false,shape:''});$(prefix+'Text').onclick=()=>change({eraser:false,text:true,select:false,shape:''});$(prefix+'Select').onclick=()=>change({select:true,text:false,eraser:false,shape:''});$(prefix+'Shape').onchange=e=>change({shape:e.target.value,select:false,text:false,eraser:false});for(const key of ['Bold','Italic','Underline'])$(prefix+key).onclick=()=>change({[key.toLowerCase()]:!toolState[key.toLowerCase()]});$(prefix+'TextSize').onchange=e=>change({textSize:Number(e.target.value),text:true,eraser:false});
 $(prefix+'Colour').oninput=e=>change({colour:e.target.value});$(prefix+'Width').oninput=e=>change({width:Number(e.target.value)});
 for(const [suffix,op]of [['Undo','undo'],['Redo','redo'],['Clear','clear']])$(prefix+suffix).onclick=()=>{if(projector)remoteInput(op);else solutionEvent({op,page:1,at:Date.now()-(state.question?.startedAt||Date.now())});};
 renderTools();
}
function activeText(){const active=[],redo=[];for(const e of solution){if(e.op==='clear'){active.length=0;redo.length=0;}else if(e.op==='undo'){if(active.length)redo.push(active.pop());}else if(e.op==='redo'){if(redo.length)active.push(redo.pop());}else{active.push(e);redo.length=0;}}const map=new Map();for(const e of active){if(e.op==='text'&&e.id)map.set(e.id,e);if(e.op==='textMove'&&map.has(e.target))map.set(e.target,{...map.get(e.target),...e,id:e.target});}return [...map.values()].filter(e=>!e.deleted);}
function shapePoints(kind,a,b){const [x,y]=a,[u,v]=b,clamp=p=>[Math.max(0,Math.min(1000,p[0])),Math.max(0,Math.min(600,p[1]))];const head=(p,q)=>{const angle=Math.atan2(q[1]-p[1],q[0]-p[0]);return [clamp([q[0]-22*Math.cos(angle-.5),q[1]-22*Math.sin(angle-.5)]),q,clamp([q[0]-22*Math.cos(angle+.5),q[1]-22*Math.sin(angle+.5)])];};if(kind==='rectangle')return [a,[u,y],b,[x,v],a];if(kind==='triangle')return [[(x+u)/2,y],b,[x,v],[(x+u)/2,y]];if(kind==='oval')return Array.from({length:65},(_,i)=>[(x+u)/2+(u-x)/2*Math.cos(i*Math.PI/32),(y+v)/2+(v-y)/2*Math.sin(i*Math.PI/32)]);if(kind==='arrow')return [a,b,...head(a,b)];if(kind==='double')return [...head(b,a),a,b,...head(a,b)];if(kind==='tick')return [[x,(y+v)/2],[(x+u)/2,v],[u,y]];if(kind==='cross')return [a,b,[(x+u)/2,(y+v)/2],[u,y],[x,v]];return [a,b];}
function bindBoard(canvas){
 let gesture=null,lastPreview=0;
 const point=event=>{const r=canvas.getBoundingClientRect();return[Math.max(0,Math.min(1000,(event.clientX-r.left)/r.width*1000)),Math.max(0,Math.min(600,(event.clientY-r.top)/r.height*600))];};
 canvas.onpointerdown=event=>{
  if(!state.question||event.pointerType==='mouse'&&event.button!==0||gesture)return;
  if(state.mode==='live'&&state.ws?.readyState!==1){toast('Wait for the connection before writing.');return;}
  if(projector&&!(window.MWDisplayHost||window.opener))return;
  if(toolState.math){const [x,y]=point(event),entry={op:'text',id:'mwmath-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7),text:toolState.math,x,y,size:30,color:toolState.colour,page:1,at:Date.now()-(state.question.startedAt||Date.now())};if(projector)remoteInput('text',{event:entry});else solutionEvent(entry);return;}
  if(toolState.select){const [x,y]=point(event),ctx=canvas.getContext('2d');const hit=activeText().reverse().find(t=>{if(mathKind(t)){const [w,h]=window.ccMathObjectBounds({kind:mathKind(t),id:t.id});return Math.abs(x-t.x)<=w/2+8&&Math.abs(y-t.y)<=h/2+8;}ctx.font=(t.size||30)+'px system-ui';return x>=t.x-8&&x<=t.x+Math.max(30,ctx.measureText(t.text).width)+8&&y>=t.y-8&&y<=t.y+t.size+12;});if(!hit)return;canvas.setPointerCapture(event.pointerId);gesture={pointer:event.pointerId,op:'textMove',target:hit.id,x:hit.x,y:hit.y,dx:x-hit.x,dy:y-hit.y,page:1,at:Date.now()-(state.question.startedAt||Date.now())};return;}
  if(toolState.text){const [x,y]=point(event);const questionId=state.question.id;const value=window.prompt('Type teaching text (up to 80 characters):','');if(!value?.trim()||state.question?.id!==questionId)return;const entry={op:'text',id:crypto.randomUUID(),bold:toolState.bold,italic:toolState.italic,underline:toolState.underline,page:1,text:value.trim().slice(0,80),x:Math.min(980,x),y:Math.min(600-toolState.textSize,y),size:toolState.textSize,color:toolState.colour,at:Date.now()-(state.question.startedAt||Date.now())};if(projector)remoteInput('text',{event:entry});else solutionEvent(entry);return;}
  canvas.setPointerCapture(event.pointerId);gesture={pointer:event.pointerId,shape:toolState.shape,start:point(event),op:'stroke',page:1,pts:[point(event)],color:toolState.eraser?'#ffffff':toolState.highlighter?toolState.highlightColour:toolState.colour,width:toolState.eraser?28:toolState.highlighter?30:toolState.width,at:Date.now()-(state.question.startedAt||Date.now())};paintSolution(gesture);
 };
 canvas.onpointermove=event=>{if(gesture?.pointer!==event.pointerId)return;if(gesture.op==='textMove'){const [x,y]=point(event);gesture.x=Math.max(0,Math.min(980,x-gesture.dx));gesture.y=Math.max(0,Math.min(546,y-gesture.dy));paintSolution(gesture);return;}if(gesture.shape)gesture.pts=shapePoints(gesture.shape,gesture.start,point(event));else gesture.pts.push(point(event));paintSolution(gesture);if(Date.now()-lastPreview>180&&state.mode==='live'){lastPreview=Date.now();const step=Math.max(1,Math.ceil(gesture.pts.length/300));const event={op:'stroke',page:1,pts:gesture.pts.filter((_,i)=>i%step===0).slice(0,350),color:gesture.color,width:gesture.width,at:gesture.at};if(projector)remoteInput('preview',{event});else send({type:'teachingPreview',questionId:state.question.id,event});}};
 const finish=event=>{if(gesture?.pointer!==event.pointerId)return;const {pointer,shape,start,dx,dy,...stroke}=gesture;gesture=null;if(stroke.op==='textMove'){if(projector)remoteInput('textMove',{event:stroke});else solutionEvent(stroke);return;}if(stroke.pts.length>350){const step=Math.ceil(stroke.pts.length/349);stroke.pts=stroke.pts.filter((_,i)=>i%step===0).concat([stroke.pts.at(-1)]);}if(projector)remoteInput('stroke',{event:stroke});else solutionEvent(stroke);};
 canvas.onpointerup=finish;canvas.onpointercancel=finish;
}
if(projector){
 const previousProjection=renderProjection;
 renderProjection=function(mode){
  previousProjection(mode);if(!state.question)return;
  const box=make('section','mw-projected-board');box.innerHTML=toolbar('mwProjected');
  const canvas=make('canvas');canvas.id='mwProjectedSolution';canvas.width=1000;canvas.height=600;canvas.setAttribute('aria-label','Teacher’s annotated question and live solution');box.append(canvas);$('projectionStage').append(box);bindTools('mwProjected');bindBoard(canvas);paintSolution();remoteInput('requestTools');
 };
 window.addEventListener('message',event=>{
  if(event.origin!==location.origin||event.source!==(window.MWDisplayHost||window.opener))return;
  if(event.data?.type==='mwTeachingTools'&&event.data.questionId===state.question?.id){applyTools(event.data.tools||{});return;}
  if(event.data?.type!=='mwDemoSolution')return;
  if(state.mode!=='demo')return;state.projectionView=event.data.projectionView||state.projectionView||'question';state.question=event.data.question;solutionQuestion=state.question?.id;solution=event.data.events||[];renderProjection('forced');
 });
}else if(pupil){
 const canvas=$('studentCanvas');canvas.height=600;canvas.setAttribute('aria-label','Your working sheet. Add Middle or Bottom for more space.');
 const stage=$('ccPupilStage'),activity=$('studentActivity');
 const shared=make('section','mw-shared-solution');shared.id='mwSharedSolution';shared.hidden=true;shared.setAttribute('aria-label','Teacher’s live explanation');const sharedHeading=make('h2','','Watch your teacher · Live whiteboard');sharedHeading.style.cssText='margin:0 0 8px;font-size:clamp(16px,3vw,23px);color:#185e97';const sharedQuestion=make('div','mw-solve-question');sharedQuestion.id='mwSharedQuestion';sharedQuestion.hidden=true;const sharedCanvas=make('canvas');sharedCanvas.id='mwSharedSolutionCanvas';sharedCanvas.width=1000;sharedCanvas.height=600;sharedCanvas.setAttribute('aria-label','Teacher’s live whiteboard');shared.append(sharedHeading,sharedQuestion,sharedCanvas);activity.querySelector('.studentWork').before(shared);let sharedId='',lastTeachingPhase='';
 const segment=document.createElement('canvas');segment.width=1000;segment.height=600;segment.dataset.mwQuestionLayer='true';
 const sheet={pages:1,get height(){return this.pages*600;},point(event){
  const r=canvas.getBoundingClientRect();return{x:Math.max(0,Math.min(1000,(event.clientX-r.left)/r.width*1000)),y:Math.max(0,Math.min(600,(event.clientY-r.top)/r.height*this.height-(window.ccWorkbookCurrentPage()-1)*600))};
 },render(events,until=Infinity,partial){
  if(window.mwPupilWorkingSpaces)window.mwPupilWorkingSpaces.sync(events);
  const c=canvas.getContext('2d');c.setTransform(1,0,0,1,0,0);c.fillStyle='#fff';c.fillRect(0,0,1000,this.height);
  const filtered=window.ccAnnotationFilterEvents?.(canvas,events)||events;
  const list=(filtered||[]).map((e,i)=>i===filtered.length-1&&e.op==='stroke'&&e.page===undefined?{...e,page:window.ccWorkbookCurrentPage()}:e);
  for(let page=1;page<=this.pages;page++){window.ccMathRenderWork(segment,list,until,page,partial);c.drawImage(segment,0,(page-1)*600);}
  return window.ccMathWorkbookModel(list,until,window.ccWorkbookCurrentPage());
 }};
 window.mwContinuousSheet=sheet;
 const overlay=$('ccPupilTeacherFeedbackOverlay');if(overlay)overlay.height=600;
 const heading=make('div','mw-work-heading');heading.innerHTML='<div><span class="mw-work-icon" aria-hidden="true">✎</span><h2>My working</h2><p>Show how you worked it out. Add more space when needed.</p></div><span class="mw-live-note">Your teacher can see your thinking live</span>';
 const board=canvas.closest('.card');board.before(heading);
 const spaces=make('div','mw-working-spaces');spaces.id='mwWorkingSpaces';spaces.setAttribute('aria-label','Working spaces');heading.append(spaces);
 const spaceNames=['Top','Middle','Bottom'];let spaceKey='',spaceCount=1,spacesAllowed=true;
 const spaceButtons=spaceNames.map((name,i)=>{const b=button('mwWorkingSpace'+(i+1),name,()=>{if(!state.question)return;const page=i+1;if(page>spaceCount){if(!spacesAllowed||page!==spaceCount+1)return;ensureSpace(page);sheet.render(state.myEvents);}navigateSpace(page);});spaces.append(b);return b;});
 function workingKey(){return state.question?.id?'mwWorkingSpaces:v1:'+String(state.room||'demo')+':'+String(state.studentId||'local')+':'+state.question.id:'';}
 function refreshSpaces(){for(const [i,b] of spaceButtons.entries()){const page=i+1;b.hidden=!state.question||page>spaceCount+1||page>1&&!spacesAllowed;b.disabled=page>spaceCount&&!spacesAllowed;b.textContent=page<=spaceCount?spaceNames[i]:'+ '+spaceNames[i];b.title=page<=spaceCount?'Go to '+spaceNames[i]+' working space':'Add '+spaceNames[i]+' working space';b.dataset.add=String(page>spaceCount);}}
 function sizeSpaces(){const n=spacesAllowed?spaceCount:1;if(sheet.pages!==n||canvas.height!==n*600){sheet.pages=n;canvas.height=sheet.height;canvas.style.aspectRatio='1000 / '+sheet.height;const layer=$('ccPupilTeacherFeedbackOverlay');if(layer){layer.height=sheet.height;requestAnimationFrame(()=>window.ccAnnotationRefreshPupil?.());}if(window.ccWorkbookCurrentPage()>n)window.ccWorkbookGotoPage(n);}else canvas.style.aspectRatio='1000 / '+sheet.height;refreshSpaces();}
 function syncSpaces(events){const key=workingKey();if(key!==spaceKey){spaceKey=key;spaceCount=1;try{spaceCount=Math.max(1,Math.min(3,Number(sessionStorage.getItem(key))||1));}catch{}if($('ccZoomViewport'))$('ccZoomViewport').scrollTop=0;}const used=(Array.isArray(events)?events:[]).reduce((n,e)=>Math.max(n,Math.min(3,Number(e.page)||1)),1);if(used>spaceCount){spaceCount=used;saveSpaces();}sizeSpaces();}
 function saveSpaces(){if(spaceKey)try{sessionStorage.setItem(spaceKey,String(spaceCount));}catch{}}
 function ensureSpace(page){syncSpaces(state.myEvents);if(!spacesAllowed)return;const n=Math.max(1,Math.min(3,Number(page)||1));if(n>spaceCount){spaceCount=n;saveSpaces();sizeSpaces();sheet.render(state.myEvents);}}
 function navigateSpace(page){window.ccWorkbookGotoPage(page);requestAnimationFrame(()=>{const view=$('ccZoomViewport');if(view)view.scrollTop=(page-1)*canvas.offsetHeight/sheet.pages;});}
 window.mwPupilWorkingSpaces={sync:syncSpaces,ensure:ensureSpace,setAllowed(value){spacesAllowed=value;syncSpaces(state.myEvents);sheet.render(state.myEvents);}};
 const spaceStyle=document.createElement('style');spaceStyle.textContent='.mw-working-spaces{display:flex;align-items:center;gap:4px;flex-wrap:wrap;flex:none}.mw-working-spaces button{font-size:12px!important;min-height:34px;padding:5px 9px!important;white-space:nowrap}.mw-working-spaces button[data-add="true"]{background:#e5f3ff!important;border:1px solid #7da9cb!important;color:#124d7d!important;font-weight:700}.mw-work-heading:has(.mw-working-spaces){flex-wrap:wrap;gap:4px!important}.mw-working-spaces button[hidden]{display:none!important}';document.head.append(spaceStyle);
 syncSpaces(state.myEvents);

 const pages=$('ccStudentPages');pages.hidden=true;$('ccWorkbookStatus').hidden=true;
 const math=$('ccMathPalette');const more=$('ccPupilMore');if(math&&more)more.querySelector('.cc-more-content').append(math);
 const sizes=$('ccPupilSizes');if(sizes&&more)more.querySelector('.cc-more-content').prepend(sizes);
 const redo=$('redoInk'),clear=$('clearInk');if(more){more.querySelector('.cc-more-content').append(redo,clear);}
 const zoom=$('ccMoveZoom');if(more&&zoom)more.querySelector('.cc-more-content').append(zoom);
 if($('ccPupilExpand'))$('ccPupilExpand').hidden=true;
 const moreSummary=more?.querySelector('summary');if(moreSummary)moreSummary.textContent='More tools';
 for(const [id,label]of [['penTool','Pen'],['eraserTool','Eraser'],['undoInk','Undo']])text(id,label);
 const answer=$('studentAnswerUI').closest('aside');answer.id='mwPupilAnswer';answer.setAttribute('aria-label','Your final answer');answer.querySelector('h2').textContent='Ready to send your answer?';
 const dock=make('div','mw-pupil-dock');dock.id='mwPupilDock';dock.append(make('span','','Take your time. Show your thinking.'));const jump=button('mwJumpAnswer','I’m ready to answer',()=>{const target=answerReceived?$('mwLearningStatus'):answer;target.scrollIntoView({behavior:'smooth',block:'center'});if(!answerReceived)$('studentFinal')?.focus({preventScroll:true});});dock.append(jump);activity.append(dock);
 const steps=make('ol','mw-pupil-steps');steps.setAttribute('aria-label','Your lesson');for(const label of ['Work it out','Send answer','Watch teacher','Check & learn'])steps.append(make('li','',label));activity.querySelector('.hero').after(steps);
 const hint=$('studentView').querySelector(':scope>.notice');hint.textContent='A little thinking. A little drawing. A lot of learning.';
 $('joinBox').querySelector('h2').textContent='Your thinking belongs here.';
 $('joinBox').querySelector('.eyebrow').textContent='Welcome to Mini Whiteboard';
 $('joinPin').setAttribute('aria-label','Class PIN');$('joinPin').placeholder='Class PIN';$('joinLive').textContent='Join my class';
 $('studentView').querySelector('.studentBoard>small').textContent='Choose Pen to write. Choose Scroll to move down the sheet. Your teacher sees your working live.';
 $('submitAnswer').addEventListener('click',event=>{
  if(answerReceived||state.question?.explaining||state.question?.feedbackReleased){event.preventDefault();event.stopImmediatePropagation();toast('Your answer is saved. Wait for your teacher.');}
 },true);
 // Choose a storage section by position, while presenting one uninterrupted sheet.
 let gesturePage=0,scrollMode=false,scrollGesture=null;
 const scrollButton=button('mwScrollSheet','Scroll',()=>setScroll(!scrollMode));scrollButton.setAttribute('aria-pressed','false');$('undoInk').after(scrollButton);
 function setScroll(on){scrollMode=on;scrollGesture=null;canvas.style.touchAction=on?'pan-y':'none';canvas.style.cursor=on?'grab':'crosshair';scrollButton.setAttribute('aria-pressed',String(on));if(on)toast('Scroll mode: swipe or drag the sheet. Choose Pen to write again.');}
 for(const id of ['penTool','eraserTool','ccPupilLine','ccPupilRect','ccPupilText'])$(id)?.addEventListener('click',()=>setScroll(false));
 activity.addEventListener('pointerdown',event=>{
  if(event.target!==canvas||!state.question)return;
  if(scrollMode){event.stopImmediatePropagation();if(event.pointerType==='mouse'){scrollGesture={id:event.pointerId,y:event.clientY};canvas.setPointerCapture(event.pointerId);}return;}
  const r=canvas.getBoundingClientRect(),page=Math.min(sheet.pages,Math.max(1,Math.floor((event.clientY-r.top)/r.height*sheet.height/600)+1));
  gesturePage=page;const oldPage=window.ccWorkbookCurrentPage();window.ccWorkbookGotoPage(page);if(oldPage!==page)addInk({op:'page',page,at:Date.now()-(state.question?.startedAt||Date.now())});
 },true);
 activity.addEventListener('pointermove',event=>{
  if(scrollMode&&event.target===canvas){event.stopImmediatePropagation();if(scrollGesture?.id===event.pointerId){$('ccZoomViewport').scrollTop+=scrollGesture.y-event.clientY;scrollGesture.y=event.clientY;}return;}
  if(!gesturePage||!stroke||event.target!==canvas)return;
  const r=canvas.getBoundingClientRect(),page=Math.min(sheet.pages,Math.max(1,Math.floor((event.clientY-r.top)/r.height*sheet.height/600)+1));
  if(page===gesturePage)return;
  const previous=stroke.pts.at(-1),colour=stroke.color,width=stroke.width;finishStroke();window.ccWorkbookGotoPage(page);addInk({op:'page',page,at:Date.now()-state.question.startedAt});gesturePage=page;const point=sheet.point(event);stroke={op:'stroke',pts:[[previous[0],point.y<300?0:600],[point.x,point.y]],color:colour,width,at:Date.now()-state.question.startedAt};
 },true);
 for(const kind of ['pointerup','pointercancel'])activity.addEventListener(kind,event=>{gesturePage=0;if(scrollMode&&event.target===canvas){event.stopImmediatePropagation();scrollGesture=null;}},true);
 window.mwUpdatePupil=()=>{
  syncSpaces(state.myEvents);const q=state.question,answerOnly=q?.whiteboardEnabled===false;const teaching=!!q&&(q.explaining||q.feedbackReleased);shared.hidden=!teaching;if(teaching){if(sharedId!==q.id){sharedId=q.id;questionText(sharedQuestion,q);}paintSolution();}const phase=teaching?q.id+':'+(q.explaining?'teach':'reveal'):'';if(phase!==lastTeachingPhase){lastTeachingPhase=phase;if(q?.explaining)requestAnimationFrame(()=>{if(state.question?.id===q.id&&state.question.explaining&&!shared.hidden)shared.scrollIntoView({block:'start',behavior:'auto'});});}
  const board=activity.querySelector('.studentBoard');board.hidden=answerOnly;board.inert=answerOnly;
  const questionCard=$('studentQuestion');const drawableQuestion=!!q&&!answerOnly&&!q.hidden&&q.visibility!=='projector';questionCard.hidden=drawableQuestion;questionCard.style.setProperty('display',drawableQuestion?'none':'','important');document.body.dataset.drawableQuestion=String(drawableQuestion);canvas.setAttribute('aria-label',drawableQuestion?'Question and working: draw, highlight or erase directly on the question':'Your working whiteboard');
  const firstStep=steps.firstElementChild;if(firstStep.textContent!==(answerOnly?'Read question':'Work it out'))firstStep.textContent=answerOnly?'Read question':'Work it out';
  if(answerOnly){const hiddenMessage=$('studentQuestion').querySelector('.hiddenFromPupils');if(hiddenMessage&&hiddenMessage.textContent.includes('Use your whiteboard'))hiddenMessage.textContent='Look at the projector for the question, then submit your answer.';}
  document.body.dataset.activeQuestion=String(!!q);const waiting=answerReceived&&!q?.feedbackReleased,explaining=q?.explaining===true;
  dock.hidden=activity.classList.contains('hidden');$('mwLeaveClass').hidden=activity.classList.contains('hidden');dock.dataset.state=q?.feedbackReleased?'results':waiting||explaining?'waiting':'working';
  const title=q?.feedbackReleased?'Results are ready. Let’s check together.':explaining?'Watch your teacher explain.':waiting?'Answer submitted · Wait for your teacher':answerOnly?'Choose or type your answer.':'Your teacher can see your working as you draw.';
  if(dock.firstChild.textContent!==title)dock.firstChild.textContent=title;
  const label=q?.feedbackReleased?'See my feedback':waiting||explaining?'Wait for teacher':'I’m ready to answer';if(jump.textContent!==label)jump.textContent=label;
  jump.onclick=()=>{(waiting||explaining||q?.feedbackReleased?$('mwLearningStatus'):answer).scrollIntoView({behavior:'smooth',block:'center'});};
  for(const el of $('studentAnswerUI').querySelectorAll('input'))el.disabled=answerReceived||explaining||q?.feedbackReleased===true;
  $('submitAnswer').disabled=answerReceived||explaining||q?.feedbackReleased===true||state.mode==='live'&&state.ws?.readyState!==1;
  text('submitAnswer',answerReceived?'Answer submitted':explaining?'Wait for teacher':'Send my answer');
  const step=q?.feedbackReleased?3:explaining?2:answerReceived?1:0;for(const [i,item]of [...steps.children].entries()){item.dataset.active=String(i===step);item.dataset.done=String(i<step);if(i===step)item.setAttribute('aria-current','step');else item.removeAttribute('aria-current');}
 };
 const observer=new MutationObserver(()=>window.mwUpdatePupil());observer.observe($('mwLearningStatus'),{childList:true,subtree:true});observer.observe(activity,{attributes:true,attributeFilter:['class']});
 $('submitAnswer').addEventListener('click',()=>{if(state.mode==='demo'&&myAnswer()){answerReceived=true;window.mwUpdatePupil();}},false);
 window.mwUpdatePupil();sheet.render(state.myEvents);
}else{
 const teacher=$('teacherView'),layout=teacher.querySelector('.layout'),room=$('createRoom').closest('.card'),dashboard=$('pupilGrid').closest('.card'),inspect=$('teacherCanvas').closest('section.card'),archive=$('sessionArchivePanel'),lesson=$('mwLiveLaunch').closest('.card');
 dashboard.id='mwMonitor';inspect.id='mwInspect';room.id='mwRoomCard';lesson.id='mwLessonCard';
 const nav=make('nav','mw-teacher-nav');nav.setAttribute('aria-label','Teacher workspace');
 for(const [key,label]of [['live','Lessons & classroom'],['teach','Teach & explain']])nav.append(button('mwView'+key,label,()=>key==='teach'&&!state.question?.feedbackReleased?startExplain():setTeacherView(key)));
 teacher.prepend(nav);
 const title=make('section','mw-teacher-intro');title.innerHTML='<div><span class="mw-kicker">Every pupil’s thinking, in view</span><h2>A classroom full of ideas.</h2><p>Watch working appear live. Give a private nudge. Explain together.</p></div>';nav.before(title);
 const controls=make('section','mw-lesson-controls');controls.id='mwLessonControls';controls.setAttribute('aria-label','Teaching steps');
 const steps=make('ol','mw-teaching-steps');steps.setAttribute('aria-label','Question teaching flow');
 for(const [index,label]of ['Launch question','Pupils answer','Teach & explain','Reveal results','Next question'].entries()){const step=make('li','',label);step.dataset.step=String(index);steps.append(step);}controls.append(steps);
 const actionRow=make('div','mw-teaching-action');const phase=make('div','mw-phase-label','Choose a lesson and start a class.');phase.id='mwPhaseLabel';phase.setAttribute('role','status');
 const primary=button('mwFlowPrimary','Launch selected question',()=>{
  const q=state.question;
  if(!state.room){$('createRoom').click();return;}
  if(!q){$('mwLiveLaunch').click();return;}
  if(q.feedbackReleased){$('mwFlowNext').click();return;}
  if(q.explaining){$('mwFlowReveal').click();return;}
  startExplain();
 });primary.className='primary';const actions=make('div','mw-guided-actions');const chooseQuestion=button('mwFlowChoose','Choose a question',()=>{setTeacherView('live');$('mwLessonCard').scrollIntoView({behavior:'smooth',block:'start'});});actions.append(chooseQuestion,primary);actionRow.append(phase,actions);controls.append(actionRow);
 const advanced=make('details','mw-flow-advanced');advanced.id='mwFlowAdvanced';advanced.append(make('summary','','Advanced options'));
 const buttons=make('div','mw-flow-buttons');buttons.append(button('mwFlowExplain','Start Teaching',()=>startExplain()),button('mwFlowReveal','Reveal results',()=>{if(state.mode==='live')send({type:'feedbackControl',action:'reveal'});else{state.question.feedbackReleased=true;state.question.explaining=false;updateTeacher();toast('Demo results revealed.');}}),button('mwFlowNext','Next question',()=>{if(window.MWQuestionStudio.launchNext())setTeacherView('live');else if($('mwStudioBody').hidden===false)setTeacherView('prepare');}));advanced.append(buttons);controls.append(advanced);nav.after(controls);
 const teach=make('section','card mw-solution-panel');teach.id='mwSolutionPanel';teach.innerHTML='<div class="mw-solution-head"><div><div class="mw-kicker">Teach & explain</div><h2>Let’s work it out together.</h2><p>Annotate the question on the left or write your solution on the right. Both screens share the same board.</p></div></div><div id="mwSolveQuestion" class="mw-solve-question"></div>'+toolbar('mwSolution',true)+'<canvas id="mwSolutionCanvas" width="1000" height="600" aria-label="Annotate directly on the question and write your solution"></canvas><p id="mwSolutionSync" role="status"></p>';
 nav.after(teach);teach.before(controls);
 const main=make('div','mw-classroom-main');main.append(lesson,teach,dashboard,inspect);layout.before(main);main.before(room);
 const settings=make('details','mw-teacher-settings');settings.id='mwTeacherSettings';settings.append(make('summary','','Classroom tools & saved sessions'));settings.append(archive);const panels=['ccWorkbookPolicy','ccV8TeacherControls'];for(const id of panels)if($(id))settings.append($(id));main.after(settings);
 layout.hidden=true;
 text('mwNextPrepared','Next');
 for(const [i,b]of [...$('ccTeacherPages').querySelectorAll('button')].entries())b.textContent=['Top','Middle','Bottom'][i]||b.textContent;
 $('ccTeacherPages').querySelector('strong').textContent='Working sheet section';
 const oldInsights=$('ccFormInsights');const details=make('details','mw-insights-details');details.append(make('summary','','Response insights & reteaching'));oldInsights.before(details);details.append(oldInsights);
 const summary=$('ccFeedbackLive');summary.hidden=false;advanced.append(summary);
 const methods=make('div','mw-method-options');methods.append(make('p','','Choose a pupil card, then show their method to discuss it with the class.'));
 const showSelected=[...$('ccFocusDashboardBar').querySelectorAll('button')].find(b=>b.textContent.includes('Show selected work'));if(showSelected){showSelected.textContent='Show pupil’s method';methods.append(showSelected);}
 for(const id of ['projectReplay','showFinal','ccBookSave','projectQuestion']){const el=$(id);if(el)methods.append(el);}
 const nameLabel=$('showPupilName')?.closest('label');if(nameLabel){const note=nameLabel.nextElementSibling;methods.append(nameLabel);if(note?.tagName==='SMALL')methods.append(note);}
 const replayRow=$('playReplay')?.parentElement,replayRange=$('replaySeek')?.parentElement;if(replayRow)methods.append(replayRow);if(replayRange)methods.append(replayRange);
 if($('teachingNote'))methods.append($('teachingNote'));
 advanced.append(methods);
 const oldReteach=[...$('ccFocusDashboardBar').querySelectorAll('button')].find(b=>b.textContent.includes('Teach / Reteach'));if(oldReteach)advanced.append(oldReteach);
 // Connection details remain available without occupying the live handwriting grid.
 // Creator management uses its own top-level dialog in the teacher header.
 const liveFooter=make('p','mw-monitor-note','Select any pupil to inspect their working or send private feedback. Sharing a pupil’s method is under Advanced options.');$('pupilGrid').before(liveFooter);
 $('pupilGrid').classList.add('cc-large-previews');
 $('inspectSubtitle').textContent='See this pupil’s thinking as they write. Feedback is private.';
 $('mwStudioView').addEventListener('click',()=>setTeacherView($('mwStudioBody').hidden?'live':'prepare'));
 bindTools('mwSolution');bindBoard($('mwSolutionCanvas'));
 $('mwSolutionProject').onclick=()=>window.MWLessonDisplay.projectTeaching(solution);
 // Inputs from the authenticated teacher's own extended display are routed through the teacher connection.
 window.addEventListener('mwTeachingDisplayInput',e=>{
  const d=e.detail;if(!state.question||d.questionId!==state.question.id)return;
  if(d.action==='requestTools'){publishTools();return;}
  if(d.action==='tools'){applyTools(d.tools||{});publishTools();return;}
  if(['undo','redo','clear'].includes(d.action)){solutionEvent({op:d.action,page:1,at:Date.now()-(state.question.startedAt||Date.now())});return;}
  if(d.action==='textMove'){const v=d.event;if(v?.op==='textMove'&&activeText().some(t=>t.id===v.target)&&Number.isFinite(v.x)&&v.x>=0&&v.x<=1000&&Number.isFinite(v.y)&&v.y>=0&&v.y<=600)solutionEvent({op:'textMove',target:v.target,x:v.x,y:v.y,page:1,at:Date.now()-(state.question.startedAt||Date.now())});return;}
  if(d.action==='text'){const v=d.event;if(v?.op==='text'&&typeof v.text==='string'&&v.text.trim()&&v.text.length<=80&&Number.isFinite(v.x)&&v.x>=0&&v.x<=1000&&Number.isFinite(v.y)&&v.y>=0&&v.y<=600&&[20,30,40,54].includes(v.size)&&/^#[0-9a-f]{6}$/i.test(v.color))solutionEvent({op:'text',id:v.id,bold:!!v.bold,italic:!!v.italic,underline:!!v.underline,page:1,text:v.text,x:v.x,y:v.y,size:v.size,color:v.color,at:Date.now()-(state.question.startedAt||Date.now())});return;}
  if(!['stroke','preview'].includes(d.action))return;
  const v=d.event;if(!v||v.op!=='stroke'||!Array.isArray(v.pts)||!v.pts.length||v.pts.length>350||!v.pts.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&p[0]>=0&&p[0]<=1000&&p[1]>=0&&p[1]<=600))return;
  const event={op:'stroke',page:1,pts:v.pts,color:/^#[0-9a-f]{6}$/i.test(v.color)?v.color:'#5145a5',width:Math.min(28,Math.max(2,Number(v.width)||5)),at:Date.now()-(state.question.startedAt||Date.now())};
  if(d.action==='stroke')solutionEvent(event);else{paintSolution(event);if(state.mode==='live'&&state.ws?.readyState===1)send({type:'teachingPreview',questionId:state.question.id,event});}
 });
 window.addEventListener('mwStudioViewChanged',event=>{if(event.detail.view==='prepare')setTeacherView('prepare');});
 window.addEventListener('mwLessonDraftChanged',()=>updateTeacher());
 setTeacherView('live');updateTeacher();
 window.MWClassroomUI=Object.freeze({showEditor:()=>setTeacherView('prepare'),showClassroom:()=>setTeacherView('live'),showTeaching:()=>setTeacherView('teach'),refreshTeaching:()=>{questionText($('mwSolveQuestion'),state.question);paintSolution();if(state.question)window.MWLessonDisplay?.mirrorTeaching?.();}});
}
function setTeacherView(view){
 if(pupil||projector)return;teacherView=view;document.body.dataset.teacherView=view==='prepare'?'live':view;document.body.dataset.editorOpen='false';window.dispatchEvent(new CustomEvent('mwTeacherViewChanged',{detail:{view}}));
 for(const key of ['prepare','live','teach'])$('mwView'+key)?.setAttribute('aria-pressed',String(key===(view==='prepare'?'live':view)));
 if(view==='prepare'){$('mwStudioBody').hidden=false;text('mwStudioView','Save lesson');}
 if(view==='teach'){questionText($('mwSolveQuestion'),state.question);paintSolution();}
 updateTeacher();
}
function startExplain(){
 if(!state.question){toast('Launch a question first.');return;}
 if(state.mode==='live')send({type:'feedbackControl',action:'explain'});else{state.question.explaining=true;state.question.feedbackReleased=false;}
 setTeacherView('teach');updateTeacher();
 // Open or reuse the desktop projector while retaining the teacher controls on phones.
 if(!window.MWLessonDisplay?.useInlineProjection?.())window.MWLessonDisplay?.projectTeaching?.(solution);
 else window.MWLessonDisplay?.mirrorTeaching?.();
 $('mwSolutionPanel').scrollIntoView({behavior:'smooth',block:'start'});
}
function updateTeacher(){
 if(pupil||projector)return;const q=state.question,has=!!q,connected=state.mode==='demo'||state.mode==='live'&&state.ws?.readyState===1;
 for(const id of ['mwFlowExplain','mwFlowReveal'])$(id).disabled=!has||!connected;
 $('mwFlowReveal').disabled=!has||!connected||q?.feedbackReleased===true;
 $('mwFlowNext').disabled=!has||!connected||!(q?.feedbackReleased||q?.feedbackMode==='instant')||$('mwNextPrepared').disabled;

 const stage=!has?0:q.feedbackReleased?4:q.explaining?2:1;
 $('mwLessonControls').dataset.stage=String(stage);
 for(const item of $('mwLessonControls').querySelectorAll('.mw-teaching-steps li')){const index=Number(item.dataset.step);item.dataset.current=String(index===stage);item.dataset.done=String(index<stage);if(index===stage)item.setAttribute('aria-current','step');else item.removeAttribute('aria-current');}
 const primary=$('mwFlowPrimary');
 primary.textContent=!state.room?'Start live class':!has?'Launch selected question':q.feedbackReleased?'Next question':q.explaining?'Reveal results':'Teach & explain';
 primary.disabled=state.room&&!connected||!has&&!!state.room&&$('mwLiveLaunch').disabled||has&&q.feedbackReleased&&$('mwFlowNext').disabled;
 text('mwPhaseLabel',!state.room?'Choose one lesson below, then start your class.':!has?'Select any question card below. Launch it when your class is ready.':q.feedbackReleased?'Results are released. Continue, or select any question from this lesson.':q.explaining?'Pupils are waiting. Write your method below, then reveal their results.':q.feedbackMode==='instant'?'Pupils see immediate feedback. Choose Teach & explain to discuss the method.':'Pupils are working. Watch their thinking, then choose Teach & explain.');
 $('mwViewteach').disabled=!has||!connected;$('mwFlowChoose').hidden=!has;
 const pauseText=$('ccClassPauseBar')?.querySelector('small');if(pauseText&&!q?.explaining&&!q?.feedbackReleased)pauseText.textContent='Pupils may work and submit answers.';
 if(state.room)text('roomModeInfo',state.mode==='live'?'Live classroom':'Demo classroom');if(pauseText&&q?.explaining)pauseText.textContent='Pupils may review their working. Answer submissions are closed while you explain.';else if(pauseText&&q?.feedbackReleased&&q.feedbackMode==='hold')pauseText.textContent='Results released. Pupils may review their working; submitted answers stay fixed.';
 document.body.dataset.hasRoom=String(!!state.room);document.body.dataset.hasQuestion=String(has);
 // The five-step workspace can open this panel without changing teacherView.
 questionText($('mwSolveQuestion'),q);
}
const previousHandle=handle;
handle=function(message){
 const oldQuestion=state.question?.id;if(projector){if(message.projectionView)state.projectionView=message.projectionView;else if(message.type==='question')state.projectionView='question';}
 previousHandle(message);takeSolution(message);
 if(pupil){
  if(oldQuestion!==state.question?.id||message.type==='question'&&(message.question?.retryRound||0)!==(window.mwPupilRound||0)){answerReceived=false;}
  window.mwPupilRound=state.question?.retryRound||0;
  if(['answerReceipt','feedback'].includes(message.type)&&message.questionId===state.question?.id){answerReceived=true;}
  if(message.type==='toolPolicy'||message.type==='welcome'){
   window.mwPupilWorkingSpaces?.setAllowed(message.toolPolicy?.pages!==false);
  }
  window.mwUpdatePupil?.();if(message.type==='teachingPreview'&&message.questionId===state.question?.id)paintSolution(message.event);
 }else if(projector){
  if(message.type==='projectQuestion'||message.type==='welcome'||message.type==='feedbackPolicy')renderProjection('forced');
  if(message.type==='teachingInk'||message.type==='teachingBoard')paintSolution();if(message.type==='teachingPreview'&&message.questionId===state.question?.id)paintSolution(message.event);
 }else{
  if(message.type==='question'&&oldQuestion!==state.question?.id)setTeacherView('live');
  if(message.type==='welcome'&&message.role==='teacher')setTeacherView(state.question?.explaining?'teach':'live');
  if(['question','welcome','teachingInk','teachingBoard'].includes(message.type))paintSolution();updateTeacher();
 }
};
if(!pupil&&!projector){
 window.addEventListener('mwDisplayConnected',()=>{publishTools();if(state.mode==='demo')window.MWLessonDisplay.postSolution(solution);});
 const previousDemo=demoLaunch;demoLaunch=function(q){previousDemo(q);takeSolution({});setTeacherView('live');updateTeacher();};
}
})();

