/* Mirrored, non-destructive teaching workspace for a selected pupil.
   Both panes share a fixed coordinate space, so marks stay aligned on any screen. */
(()=>{
'use strict';
const params=new URLSearchParams(location.search),projector=params.get('mode')==='projector';
if(!projector&&(params.has('pupil')||location.pathname.endsWith('-pupil.html')))return;
const W=1000,H=840;
const annotation=window.MWAnnotationUI;
const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
const styles=make('style');styles.textContent=`
.mw-projected-ink-dialog{position:fixed;inset:0;width:100%;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:0;border-radius:0;background:#f5f8fc;color:#172b40;overflow:hidden;box-sizing:border-box}
.mw-projected-ink-dialog::backdrop{background:#fff}
body.mw-display:has(#projectionStage[data-projected-pupil=true]) :is(#mwDisplayTools,#appHeader){display:none!important}
body.mw-display:has(#projectionStage[data-projected-pupil=true]) #projectorView{height:100dvh!important;min-height:0!important;margin:0!important;padding:0!important;overflow:hidden!important}
body.mw-display:has(#projectionStage[data-projected-pupil=true]) #projectorView .projector{display:block!important;width:100%!important;height:100dvh!important;min-height:0!important;padding:0!important;background:#f5f8fc!important;overflow:hidden!important}
body.mw-display #projectionStage[data-projected-pupil=true]{display:block!important;width:100%!important;max-width:none!important;height:100dvh!important;max-height:none!important;min-height:0!important;margin:0!important;padding:0!important;border:0!important;border-radius:0!important;box-shadow:none!important;background:#f5f8fc!important;overflow:hidden!important}
.mw-pupil-workspace{box-sizing:border-box;width:100%;height:100%;min-height:0;display:flex;flex-direction:column;gap:6px;padding:8px 10px;background:#f5f8fc;color:#172b40;text-align:left}
.mw-pupil-workspace *{box-sizing:border-box}
.mw-pupil-workspace-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:space-between;flex:none}
.mw-pupil-workspace-head h2{font-size:clamp(17px,2.2vw,28px)!important;margin:0!important;color:#172b40!important;line-height:1.15!important}
.mw-pupil-workspace-head .mw-work-status{font-size:12px!important;color:#386a55!important;margin:0!important;flex:1;min-width:110px}
.mw-pupil-workspace-head button,.mw-pupil-workspace-tools button,.mw-pupil-workspace-tools select{min-height:34px!important;padding:5px 9px!important;font:700 13px system-ui,sans-serif!important;border-radius:7px!important;border:1px solid #bfccd9!important;background:white!important;color:#243b54!important;box-shadow:none!important;white-space:nowrap}
.mw-pupil-workspace-head button{font-weight:800!important}
.mw-pupil-workspace-head button.mw-work-close{background:#174b88!important;color:white!important;border-color:#174b88!important}
.mw-pupil-workspace-tools{display:flex;align-items:center;flex-wrap:wrap;gap:5px;padding:5px 6px;border:1px solid #ccd8e3;border-radius:9px;background:#fff;flex:none}
.mw-pupil-workspace-tools button[aria-pressed=true]{background:#154f9b!important;color:#fff!important;border-color:#154f9b!important}
.mw-pupil-workspace-tools label{display:flex;align-items:center;gap:4px;font:650 12px system-ui,sans-serif;color:#405972}
.mw-pupil-workspace-tools input[type=color]{width:32px;height:31px;padding:2px;border:1px solid #ccd8e3;border-radius:5px}
.mw-pupil-workspace-tools input[type=range]{width:70px}
.mw-pupil-workspace-tools button:disabled,.mw-pupil-workspace-tools select:disabled{opacity:.45}
.mw-work-split{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px;flex:1;min-height:0}
.mw-work-pane{display:flex;flex-direction:column;border:1px solid #aebfd0;border-radius:9px;background:white;min-height:0;min-width:0;overflow:hidden}
.mw-work-pane-head{display:flex;justify-content:space-between;align-items:center;gap:5px;flex-wrap:wrap;padding:7px 10px;background:#e8eff7;color:#23466a;font:800 clamp(13px,1.55vw,19px) system-ui,sans-serif;flex:none}
.mw-work-answer{font-size:clamp(12px,1.45vw,18px);font-weight:700;overflow-wrap:anywhere;color:#183b60}
.mw-work-board{position:relative;flex:1;min-height:0;min-width:0;background:white;overflow:hidden}
.mw-work-board canvas{position:absolute!important;inset:0!important;display:block!important;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;margin:0!important;border:0!important;border-radius:0!important;box-shadow:none!important;object-fit:fill!important}
.mw-work-board canvas.mw-work-overlay{background:transparent!important;touch-action:none;cursor:crosshair}
.mw-work-board canvas.mw-work-overlay[aria-disabled=true]{pointer-events:none;cursor:default}
@media(max-width:700px) and (orientation:portrait){
 .mw-projected-ink-dialog,body.mw-display #projectionStage[data-projected-pupil=true]{overflow:auto!important}
 .mw-pupil-workspace{height:auto;min-height:100dvh;padding:5px;gap:5px}
 .mw-work-split{grid-template-columns:1fr;flex:none}
 .mw-work-pane{min-height:0}
 .mw-work-board{flex:none;aspect-ratio:1000/840}
 .mw-pupil-workspace-tools{position:sticky;top:0;z-index:3}
}
@media(max-height:520px) and (orientation:landscape){.mw-pupil-workspace{padding:4px;gap:3px}.mw-pupil-workspace-head h2{font-size:16px!important}.mw-pupil-workspace-tools{padding:3px;gap:3px}.mw-pupil-workspace-tools button,.mw-pupil-workspace-tools select{min-height:27px!important;padding:3px 6px!important;font-size:11px!important}.mw-work-pane-head{padding:4px 6px}}
`;document.head.append(styles);

const clamp=(v,max)=>Math.max(0,Math.min(max,v));
const safePage=v=>Math.max(1,Math.min(3,Number(v)||1));
const defaultTools=()=>({tool:'pen',math:'counter',highlightColour:'#fff100',colour:'#d32036',width:7,textSize:40});
const toolsList=['select','math','pen','eraser','highlighter','text','line','arrow','double','rectangle','oval','triangle','tick','cross'];
function initialPage(message){const pages=(message.events||[]).filter(e=>['stroke','text','math'].includes(e.op)).map(e=>e.page||1);return Number.isInteger(Number(message.currentPage))&&Number(message.currentPage)>=1&&Number(message.currentPage)<=3?Number(message.currentPage):pages[0]||1;}
function canvas(label){const c=make('canvas');c.width=W;c.height=H;c.setAttribute('aria-label',label);return c;}
function shapePaths(kind,a,b){
 const [x,y]=a,[u,v]=b,head=(p,q)=>{const angle=Math.atan2(q[1]-p[1],q[0]-p[0]);return [[clamp(q[0]-26*Math.cos(angle-.5),W),clamp(q[1]-26*Math.sin(angle-.5),H)],q,[clamp(q[0]-26*Math.cos(angle+.5),W),clamp(q[1]-26*Math.sin(angle+.5),H)]];};
 if(kind==='rectangle')return [[a,[u,y],b,[x,v],a]];
 if(kind==='oval')return [Array.from({length:65},(_,i)=>[(x+u)/2+(u-x)/2*Math.cos(i*Math.PI/32),(y+v)/2+(v-y)/2*Math.sin(i*Math.PI/32)])];
 if(kind==='triangle')return [[[(x+u)/2,y],b,[x,v],[(x+u)/2,y]]];
 if(kind==='arrow')return [[a,b],head(a,b)];
 if(kind==='double')return [[a,b],head(a,b),head(b,a)];
 if(kind==='tick')return [[[x,(y+v)/2],[(x+u)/2,v],[u,y]]];
 if(kind==='cross')return [[a,b],[[u,y],[x,v]]];
 return [[a,b]];
}
function relevant(a,area,page){return a.area===area&&(area==='question'||a.page===page);}
function visibleActions(actions,area,page){
 let list=[];for(const a of actions){if(a.kind==='clear'&&(a.area==='both'&& (area==='question'||a.page===page)||relevant(a,area,page)))list=[];else if(relevant(a,area,page))list.push(a);}
 const moves=new Map();for(const a of list)if(a.kind==='textMove')moves.set(a.target,a);
 return list.filter(a=>a.kind!=='textMove').map(a=>moves.has(a.id)?{...a,x:moves.get(a.id).x,y:moves.get(a.id).y}:a);
}
function textFont(a){return (a.italic?'italic ':'')+(a.bold?'bold ':'')+(a.size||40)+'px system-ui,sans-serif';}
function itemBounds(ctx,item){
 if(item.kind==='math')return annotation.mathBounds({...item,kind:item.object});
 ctx.save();
 ctx.font=textFont(item);
 const width=Math.min(ctx.measureText(item.text).width,W-item.x);
 ctx.restore();
 return {x:item.x,y:item.y,width,height:item.size||40};
}
function paint(layer,actions,area,page,selectedItem){
 const ctx=layer.getContext('2d');if(!ctx)return;
 ctx.clearRect(0,0,W,H);ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 const visible=visibleActions(actions,area,page);
 for(const a of visible){
  ctx.globalCompositeOperation=a.kind==='eraser'?'destination-out':'source-over';ctx.globalAlpha=a.kind==='highlighter'?.30:1;
  ctx.strokeStyle=ctx.fillStyle=a.kind==='eraser'?'#fff':a.colour||'#d32036';ctx.lineWidth=a.kind==='eraser'?Math.max(35,(a.width||7)*4):a.kind==='highlighter'?Math.max(24,(a.width||7)*5):a.width||7;
  if(a.kind==='text'){ctx.font=textFont(a);ctx.textBaseline='top';ctx.fillText(a.text,a.x,a.y,Math.max(1,W-a.x));if(a.underline)ctx.fillRect(a.x,a.y+(a.size||40)+2,Math.min(ctx.measureText(a.text).width,W-a.x),3);continue;}
  if(a.kind==='math'){
   ctx.save();
   ctx.translate(0,a.y);
   window.ccDrawMathObject(ctx,{id:a.id,kind:a.object,x:a.x,y:0});
   ctx.restore();
   continue;
  }
  const paths=a.shape?shapePaths(a.shape,a.points[0],a.points.at(-1)):[a.points||[]];
  for(const pts of paths){if(!pts.length)continue;ctx.beginPath();ctx.moveTo(...pts[0]);if(pts.length===1){ctx.arc(pts[0][0],pts[0][1],ctx.lineWidth/2,0,Math.PI*2);ctx.fill();}else{for(const p of pts.slice(1))ctx.lineTo(...p);ctx.stroke();}}
 }
 const selection=selectedItem&&visible.find(item=>item.id===selectedItem);
 if(selection){
  ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  annotation.drawSelection(ctx,itemBounds(ctx,selection));
 }
 ctx.restore();
}
function wrap(ctx,value,size,bold){
 ctx.font=(bold?'700 ':'500 ')+size+'px system-ui,sans-serif';
 const lines=[];for(const para of String(value||'').split(/\n/)){let line='';for(const word of para.split(/\s+/)){if(!word)continue;if(line&&ctx.measureText(line+' '+word).width>930){lines.push(line);line='';}if(ctx.measureText(word).width>930){for(const ch of word){if(line&&ctx.measureText(line+ch).width>930){lines.push(line);line='';}line+=ch;}}else line+=(line?' ':'')+word;}lines.push(line);}return lines;
}
function drawQuestion(base,q,img){
 const ctx=base.getContext('2d');if(!ctx)return;ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);
 const blocks=[{value:q?.prompt||'Look at the question image.',big:true}];
 const defs=window.MWAnswerModel?.parts(q||{})||[q||{}];for(const [i,p] of defs.entries()){if(defs.length>1)blocks.push({value:'Part '+(i?'B':'A')});if(p.type==='mcq')for(const [j,o] of (p.options||[]).entries())blocks.push({value:String.fromCharCode(65+j)+'. '+o});else if(p.type==='tf')blocks.push({value:'True or false?'});}
 let size=44,layout,total;const budget=q?.image?360:780;
 function calculate(){layout=blocks.map(b=>{const n=b.big?size:Math.max(20,size-8);return {...b,n,lines:wrap(ctx,b.value,n,b.big)};});total=layout.reduce((sum,b)=>sum+b.lines.length*(b.n+9)+14,0);}
 calculate();while(total>budget&&size>17){size--;calculate();}
 let y=25;ctx.textBaseline='top';for(const b of layout){ctx.font=(b.big?'700 ':'500 ')+b.n+'px system-ui,sans-serif';ctx.fillStyle=b.big?'#18324d':'#405b73';for(const line of b.lines){ctx.fillText(line,35,y,930);y+=b.n+9;}y+=14;}
 if(img?.complete&&img.naturalWidth&&img.naturalHeight){const scale=Math.min(930/img.naturalWidth,Math.max(1,H-y-24)/img.naturalHeight),w=img.naturalWidth*scale,h=img.naturalHeight*scale;ctx.drawImage(img,(W-w)/2,y,w,h);}
}
function renderWork(base,events,page){
 const ctx=base.getContext('2d');if(!ctx)return;ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);
 const sheet=make('canvas');sheet.width=1000;sheet.height=600;
 if(window.ccMathRenderWork)window.ccMathRenderWork(sheet,events,Infinity,page);else drawCommands(sheet,events);
 ctx.drawImage(sheet,0,0,W,600);
}
function cleanSnapshot(data){
 if(!Array.isArray(data.actions)||data.actions.length>500)return null;
 const next=data.tools||{},tool=toolsList.includes(next.tool)?next.tool:'pen';
 const math=annotation.mathKinds.some(([kind])=>kind===next.math)?next.math:'counter';
 return {actions:data.actions,page:safePage(data.page),redo:Array.isArray(data.redo)&&data.redo.length<=500?data.redo:[],tools:{tool,math,highlightColour:annotation.isHighlight(next.highlightColour)?next.highlightColour:'#fff100',colour:/^#[0-9a-f]{6}$/i.test(next.colour||'')?next.colour:'#d32036',width:Math.max(2,Math.min(30,Number(next.width)||7)),textSize:Math.max(20,Math.min(72,Number(next.textSize)||40))}};
}
function createWorkspace(root,onChange,canEdit){
 const shell=make('div','mw-pupil-workspace'),head=make('div','mw-pupil-workspace-head'),title=make('h2',null,'Pupil’s working'),status=make('p','mw-work-status','Connecting to projector…');status.setAttribute('role','status');
 const btn=(label,action)=>{const b=make('button',null,label);b.type='button';b.onclick=action;return b;};
 const full=btn('Full screen',()=>{if(document.fullscreenElement)document.exitFullscreen?.();else document.documentElement.requestFullscreen?.().catch(()=>{});});
 const close=btn('Back to lesson',()=>{if(projector)(window.MWDisplayHost||window.opener)?.postMessage({type:'mwDisplayClosePupil'},location.origin);else window.dispatchEvent(new Event('mwClosePupilProjection'));});close.className='mw-work-close';close.id=projector?'mwCloseProjectedWork':'mwCloseInkDialog';head.append(title,status,full,close);let revealButton=null;if(!projector){revealButton=btn('Reveal pupil name',()=>window.MWProjectedInk?.toggleName());revealButton.id='mwRevealProjectedPupilName';revealButton.setAttribute('aria-pressed','false');head.insertBefore(revealButton,full);}
 const bar=make('div','mw-pupil-workspace-tools');bar.setAttribute('role','group');bar.setAttribute('aria-label','Annotation tools');
 const split=make('div','mw-work-split'),questionPane=make('section','mw-work-pane'),workPane=make('section','mw-work-pane');
 const questionTitle=make('div','mw-work-pane-head','Question'),workTitle=make('div','mw-work-pane-head'),workingPage=make('span',null,'Working page 1'),answer=make('span','mw-work-answer','Not submitted');workTitle.append(workingPage,answer);
 const qBase=canvas('Question'),qInk=canvas('Annotate the question'),wBase=canvas('Original pupil working'),wInk=canvas('Annotate pupil working');
 const qBoard=make('div','mw-work-board'),wBoard=make('div','mw-work-board');qInk.className=wInk.className='mw-work-overlay';qInk.id=projector?'mwDisplayQuestionInk':'mwTeacherQuestionInk';wInk.id=projector?'mwDisplayPupilInk':'mwTeacherProjectedInk';qBoard.append(qBase,qInk);wBoard.append(wBase,wInk);questionPane.append(questionTitle,qBoard);workPane.append(workTitle,wBoard);split.append(questionPane,workPane);shell.append(head,bar,split);root.replaceChildren(shell);
 let actions=[],redo=[],page=1,tools=defaultTools(),msg=null,active=null,raf=0,img=null,destroyed=false,pageChosen=false,selectedItem='';
 const toolButtons=new Map();
 function change(value){if(active)return;tools={...tools,...value};if(tools.tool!=='select')selectedItem='';refresh();}
 for(const [tool,label] of [['select','Select'],['pen','Pen'],['eraser','Eraser'],['highlighter','Highlighter'],['text','Text']]){const b=btn(label,()=>change({tool}));b.dataset.tool=tool;toolButtons.set(tool,b);bar.append(b);}
 const mathPicker=make('select','mw-math-objects');
 mathPicker.setAttribute('aria-label','Math Objects');
 mathPicker.innerHTML=annotation.mathOptions();
 mathPicker.onchange=()=>{if(mathPicker.value)change({tool:'math',math:mathPicker.value});};
 toolButtons.get('select').title='Select and drag text or a math object added here';
 toolButtons.get('select').after(mathPicker);
 const highlight=make('select');highlight.setAttribute('aria-label','Highlighter colour');highlight.innerHTML=window.MWAnnotationUI.options();highlight.onchange=()=>change({highlightColour:highlight.value,tool:'highlighter'});toolButtons.get('highlighter').after(highlight);
 const shapes=make('select');shapes.setAttribute('aria-label','Shapes');for(const [v,label] of [['','Shapes'],['line','Line'],['arrow','Arrow'],['double','Double arrow'],['rectangle','Rectangle'],['oval','Oval'],['triangle','Triangle'],['tick','Tick'],['cross','Cross']]){const o=make('option',null,label);o.value=v;shapes.append(o);}shapes.onchange=()=>change({tool:shapes.value||'pen'});bar.append(shapes);
 const label=(name,node)=>{const l=make('label',null,name);l.append(node);bar.append(l);};
 const size=make('select');for(const n of [20,30,40,54,72]){const o=make('option',null,String(n));o.value=n;size.append(o);}size.onchange=()=>change({textSize:Number(size.value),tool:'text'});label('Text size',size);
 const colour=make('input');colour.type='color';colour.oninput=()=>change({colour:colour.value});label('Ink',colour);
 const width=make('input');width.type='range';width.min=2;width.max=24;width.oninput=()=>change({width:Number(width.value)});label('Width',width);
 const undo=btn('Undo',()=>{if(actions.length&&!active){redo.push(actions.pop());refresh();}});
 const redoButton=btn('Redo',()=>{if(redo.length&&!active){actions.push(redo.pop());refresh();}});
 const clear=btn('Clear',()=>{if(!active&&actions.length)commit({kind:'clear',area:'both',page});});
 bar.append(undo,redoButton,clear);
 const pageSelect=make('select');pageSelect.setAttribute('aria-label','Working page');for(let n=1;n<=3;n++){const o=make('option',null,['Top','Middle','Bottom'][n-1]);o.value=n;pageSelect.append(o);}pageSelect.onchange=()=>{if(active)return;pageChosen=true;page=safePage(pageSelect.value);renderBase();refresh();};bar.append(pageSelect);
 function snapshot(){return {actions,page,redo,tools};}
 function controls(){
  const enabled=canEdit();
  for(const [tool,b] of toolButtons){b.disabled=!enabled||!!active;b.setAttribute('aria-pressed',String(tools.tool===tool));}
  mathPicker.value='';mathPicker.dataset.active=String(tools.tool==='math');
  shapes.value=toolButtons.has(tools.tool)||tools.tool==='math'?'':tools.tool;
  highlight.value=tools.highlightColour;colour.value=tools.colour;width.value=String(tools.width);size.value=String(tools.textSize);pageSelect.value=String(page);
  for(const control of [mathPicker,shapes,highlight,colour,width,size,pageSelect])control.disabled=!enabled||!!active;
  undo.disabled=!enabled||!actions.length||!!active;redoButton.disabled=!enabled||!redo.length||!!active;clear.disabled=!enabled||!actions.length||!!active;
  for(const layer of [qInk,wInk]){layer.setAttribute('aria-disabled',String(!enabled));layer.style.cursor=annotation.cursor(tools.tool,tools.highlightColour);}
 }
 function paintBoth(){
  const visible=active?.action.kind==='textMove'?[...actions,active.action]:actions;
  const selection=tools.tool==='select'?selectedItem:'';
  paint(qInk,visible,'question',page,selection);paint(wInk,visible,'work',page,selection);controls();
 }
 function refresh(notify=true){paintBoth();if(notify&&!raf)raf=requestAnimationFrame(()=>{raf=0;if(!destroyed)onChange(snapshot());});}
 function renderBase(){if(!msg)return;questionTitle.textContent='Question '+(msg.question?.number||'');qBase.setAttribute('aria-label','Question: '+(msg.question?.prompt||'Image question'));workingPage.textContent='Working page '+page;answer.textContent=(msg.answerFormat?msg.answerFormat+' · ':'')+(msg.answer||'Not submitted');drawQuestion(qBase,msg.question,img);renderWork(wBase,msg.events||[],page);}
 function load(message,reset=true){msg=message;title.textContent=message.label||'Pupil’s working';if(reset){actions=[];redo=[];tools=defaultTools();page=initialPage(message);pageChosen=false;selectedItem='';}else if(!pageChosen&&!actions.length)page=initialPage(message);img=null;if(message.question?.image){const picture=new Image();img=picture;picture.onload=()=>{if(!destroyed&&img===picture)drawQuestion(qBase,msg.question,picture);};picture.src=message.question.image;}renderBase();refresh(false);}
 function apply(data){const s=cleanSnapshot(data);if(!s)return;active=null;actions=s.actions;redo=s.redo;tools=s.tools;if(page!==s.page){page=s.page;renderBase();}refresh(false);}
 function commit(a){if(actions.length>=500)return;actions.push(a);redo=[];refresh();}
 function point(e,layer){const r=layer.getBoundingClientRect();return [clamp((e.clientX-r.left)/r.width*W,W),clamp((e.clientY-r.top)/r.height*H,H)];}
 function bind(layer,area){
  const scope=()=>({area,page:area==='work'?page:0});
  const moveItem=(gesture,position)=>{
   const {action,dx,dy,height}=gesture;
   action.x=clamp(position[0]-dx,W-20);
   action.y=clamp(position[1]-dy,H-height);
  };
  layer.addEventListener('pointerdown',e=>{
   if(!canEdit()||active||e.isPrimary===false||e.pointerType==='mouse'&&e.button!==0||actions.length>=500)return;e.preventDefault();
   const p=point(e,layer),s=scope();
   if(tools.tool==='text'){const value=window.prompt('Type annotation text (up to 100 characters):','');if(value?.trim())commit({...s,kind:'text',id:crypto.randomUUID?.()||String(Date.now()),text:value.trim().slice(0,100),x:Math.min(W-20,p[0]),y:Math.min(H-tools.textSize-6,p[1]),size:tools.textSize,colour:tools.colour});return;}
   if(tools.tool==='math'){
    commit({...s,kind:'math',id:crypto.randomUUID?.()||String(Date.now()),object:tools.math,x:p[0],y:p[1]});
    return;
   }
   if(tools.tool==='select'){
    const ctx=layer.getContext('2d');
    const hit=visibleActions(actions,area,page).reverse().find(item=>
     (item.kind==='text'||item.kind==='math')&&annotation.contains(itemBounds(ctx,item),...p));
    selectedItem=hit?.id||'';
    if(hit){
     const action={...s,kind:'textMove',target:hit.id,x:hit.x,y:hit.y};
     const height=hit.kind==='math'?itemBounds(ctx,hit).height/2:hit.size||40;
     active={pointer:e.pointerId,layer,action,start:p,dx:p[0]-hit.x,dy:p[1]-hit.y,height};
     layer.setPointerCapture?.(e.pointerId);
    }
    refresh(false);
    return;
   }
   const kind=['eraser','highlighter'].includes(tools.tool)?tools.tool:'pen';
   const action={...s,kind,colour:kind==='highlighter'?tools.highlightColour:tools.colour,width:tools.width,points:[p],...(toolButtons.has(tools.tool)?{}:{shape:tools.tool})};
   active={pointer:e.pointerId,layer,action};
   actions.push(action);redo=[];layer.setPointerCapture?.(e.pointerId);refresh();
  });
  layer.addEventListener('pointermove',e=>{
   if(active?.pointer!==e.pointerId||active.layer!==layer)return;
   e.preventDefault();
   const p=point(e,layer),a=active.action;
   if(a.kind==='textMove'){moveItem(active,p);refresh(false);return;}
   if(a.shape)a.points=[a.points[0],p];
   else if(a.points.length<1500)a.points.push(p);
   else a.points[a.points.length-1]=p;
   refresh();
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])layer.addEventListener(type,e=>{
   if(active?.pointer!==e.pointerId||active.layer!==layer)return;
   const gesture=active;
   active=null;
   if(gesture.action.kind!=='textMove'){refresh();return;}
   const p=point(e,layer);
   if(type==='pointerup'&&Math.hypot(p[0]-gesture.start[0],p[1]-gesture.start[1])>=2){
    moveItem(gesture,p);
    commit(gesture.action);
   }else refresh(false);
  });
 }
 bind(qInk,'question');bind(wInk,'work');controls();
 return {load,apply,snapshot,refresh,setLabel(label,revealed=false){title.textContent=label||'Solution A';if(revealButton){revealButton.textContent=revealed?'Hide pupil name':'Reveal pupil name';revealButton.setAttribute('aria-pressed',String(revealed));}},connected(value){status.textContent=value?'Live · Both screens in sync':'Waiting for projector · You can start annotating';controls();},destroy(){destroyed=true;if(raf)cancelAnimationFrame(raf);}};
}
if(projector){
 let display=null;
 window.MWProjectedInk={attach(base,message){
  stopReplay();display?.view.destroy();
  const root=base.parentElement,token=crypto.randomUUID?.()||String(Date.now())+'-'+Math.random(),host=window.MWDisplayHost||window.opener;
  const view=createWorkspace(root,snapshot=>host?.postMessage({type:'mwProjectedAnnotationInput',token,...snapshot},location.origin),()=>!!host);
  display={token,view,root};view.load(message);view.connected(!!host);
  host?.postMessage({type:'mwProjectedWorkReady',token,id:message.id,questionId:message.question?.id,label:message.label,page:initialPage(message),answer:message.answer,answerFormat:message.answerFormat,events:message.events||[],question:message.question,currentPage:message.currentPage},location.origin);
 }};
 window.addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==(window.MWDisplayHost||window.opener)||!['mwProjectionAnnotations','mwProjectionPupilLabel'].includes(e.data?.type)||!display?.root.isConnected||display.root.dataset.projectedPupil!=='true'||e.data.token!==display.token)return;if(e.data.type==='mwProjectionPupilLabel'){display.view.setLabel(String(e.data.label||'Solution A').slice(0,150));return;}display.view.apply(e.data);});
 return;
}
const dialog=make('dialog','mw-projected-ink-dialog');dialog.id='mwProjectedInkDialog';dialog.setAttribute('aria-label','Teach using projected pupil work');document.body.append(dialog);
let view=null,token=null,questionId=null,pupilId=null,revealed=false;
function syncName(){const label=revealed?(state.pupils.get(pupilId)?.name||'Solution A'):'Solution A';view?.setLabel(label,revealed);if(token)window.MWLessonDisplay?.postPupilLabel(token,label);const box=$('showPupilName');if(box)box.checked=revealed;}
function sendSnapshot(snapshot){if(token&&dialog.open)window.MWLessonDisplay?.postAnnotations(token,snapshot.actions,snapshot.page,snapshot.tools,snapshot.redo);}
dialog.addEventListener('cancel',e=>{e.preventDefault();window.dispatchEvent(new Event('mwClosePupilProjection'));});
window.addEventListener('mwProjectedWorkReady',e=>{
 const d=e.detail;if(!dialog.open||!view||!d?.token||d.questionId&&d.questionId!==questionId||d.id&&d.id!==pupilId)return;
 token=d.token;view.load({...d,currentPage:view.snapshot().page,question:d.question||state.question},false);view.connected(true);syncName();sendSnapshot(view.snapshot());
});
window.addEventListener('mwProjectedAnnotationInput',e=>{
 const d=e.detail;if(!dialog.open||!view||!token||d?.token!==token)return;view.apply(d);
});
window.MWProjectedInk={
 toggleName(){if(!dialog.open||!pupilId)return;revealed=!revealed;syncName();},
 open(){view?.destroy();token=null;revealed=!!$('showPupilName')?.checked;questionId=state.question?.id;pupilId=state.selected;const p=state.pupils.get(pupilId),model=window.MWAnswerModel,q=state.question;view=createWorkspace(dialog,sendSnapshot,()=>true);view.load({question:q,events:state.selectedEvents||[],currentPage:Number(document.getElementById('teacherCanvas')?.dataset.ccWorkbookPage)||p?.currentPage,answer:model?.responseSummary(q,p),answerFormat:model?.parts(q).map(model.responseType).join(' · '),label:document.getElementById('showPupilName')?.checked?p?.name:'Solution A'});syncName();view.connected(false);if(!dialog.open)dialog.showModal();},
 close(){view?.destroy();view=null;token=null;revealed=false;const box=$('showPupilName');if(box)box.checked=false;if(dialog.open)dialog.close();}
};
})();
