/* Pupil selection and editing using the existing synced workbook event protocol. */
(()=>{
'use strict';
const $=id=>document.getElementById(id),canvas=$('studentCanvas'),stage=$('ccPupilStage'),bar=$('penTool')?.closest('.boardbar');
if(!document.body.classList.contains('mw-pupil')||!canvas||!stage||!bar)return;
const button=(id,label,title)=>{const b=document.createElement('button');b.type='button';b.id=id;b.textContent=label;b.title=title;return b;};
const arrow=button('mwSelectMarks','Select','Select an item, drag to move, or drag a box around several marks');
const del=button('mwDeleteMarks','Delete','Delete selected marks (Delete key)');del.disabled=true;arrow.setAttribute('aria-pressed','false');
bar.prepend(arrow);
(bar.querySelector('.mw-math-objects')||arrow).after(del);
const box=document.createElement('div');box.id='mwMarkSelection';box.hidden=true;box.setAttribute('aria-hidden','true');
const handle=document.createElement('span');handle.id='mwSelectionResize';handle.title='Drag to resize';box.append(handle);stage.append(box);
const css=document.createElement('style');css.textContent=`
#mwMarkSelection{position:absolute;z-index:30;box-sizing:border-box;border:2px dashed #1761b4;background:#1761b40d;pointer-events:none}
#mwMarkSelection[hidden]{display:none!important}
#mwSelectionResize{position:absolute;right:-9px;bottom:-9px;width:18px;height:18px;background:#fff;border:2px solid #1761b4;border-radius:3px;box-shadow:0 1px 4px #16324d44;pointer-events:auto;touch-action:none;cursor:nwse-resize}
#mwMarkSelection[data-dragging=true] #mwSelectionResize{display:none}
#mwSelectMarks{display:inline-flex;align-items:center;justify-content:center;gap:4px}#mwSelectMarks[aria-pressed=true]{background:#175ba5!important;color:#fff!important}
#mwDeleteMarks:not(:disabled){color:#a5262e!important;background:#fff0f0!important;border-color:#dc9498!important}
`;document.head.append(css);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),time=()=>Math.max(0,Date.now()-(state.question?.startedAt||Date.now()));
const size=()=>window.mwContinuousSheet?.height||600;
const qid=()=>state.myQuestionId||state.question?.id;
const model=p=>window.ccMathWorkbookModel(state.myEvents,Infinity,p);
let enabled=false,selection=null,gesture=null,group=null;
const bounds=(x1,y1,x2,y2)=>({x1:Math.min(x1,x2),y1:Math.min(y1,y2),x2:Math.max(x1,x2),y2:Math.max(y1,y2)});
const union=arr=>({x1:Math.min(...arr.map(r=>r.x1)),y1:Math.min(...arr.map(r=>r.y1)),x2:Math.max(...arr.map(r=>r.x2)),y2:Math.max(...arr.map(r=>r.y2))});
const overlap=(a,b)=>a.x1<=b.x2&&a.x2>=b.x1&&a.y1<=b.y2&&a.y2>=b.y1;
const contains=(r,p,pad=0)=>p.x>=r.x1-pad&&p.x<=r.x2+pad&&p.y>=r.y1-pad&&p.y<=r.y2+pad;
function point(e,page){
 const r=canvas.getBoundingClientRect(),y=clamp((e.clientY-r.top)/r.height*size(),0,size()-.001),p=page||Math.floor(y/600)+1;
 return{x:clamp((e.clientX-r.left)/r.width*1000,0,1000),y:clamp(y-(p-1)*600,0,600),page:p};
}
function marks(page){
 const m=model(page),ctx=canvas.getContext('2d');
 const ink=m.ink.filter(e=>e.op==='text'||(e.op==='stroke'&&e.color!=='#ffffff'&&e.pts?.length)).map(e=>{
  if(e.op==='text'){ctx.save();ctx.font=(e.italic?'italic ':'')+(e.bold?'bold ':'')+e.size+'px system-ui,Arial,sans-serif';const w=Math.min(Math.max(10,990-e.x),ctx.measureText(e.text).width);ctx.restore();return{kind:'text',event:e,id:e.id,rect:bounds(e.x,e.y-e.size,e.x+w,e.y+e.size*.2)};}
  const xs=e.pts.map(p=>p[0]),ys=e.pts.map(p=>p[1]),pad=(e.width||4)/2+3;
  return{kind:'stroke',event:e,rect:bounds(Math.min(...xs)-pad,Math.min(...ys)-pad,Math.max(...xs)+pad,Math.max(...ys)+pad)};
 });
 const objects=m.objects.map(o=>{const [w,h]=window.ccMathObjectBounds(o);return{kind:'math',object:o,id:o.id,rect:bounds(o.x-w/2,o.y-h/2,o.x+w/2,o.y+h/2)};});
 return [...objects,...ink];
}
function hitMark(m,p){
 if(m.kind!=='stroke')return contains(m.rect,p,8);
 const pts=m.event.pts,tolerance=(m.event.width||4)/2+8;
 if(pts.length===1)return Math.hypot(p.x-pts[0][0],p.y-pts[0][1])<=tolerance;
 return pts.some((a,i)=>{if(!i)return false;const b=pts[i-1],dx=a[0]-b[0],dy=a[1]-b[1],f=clamp(((p.x-b[0])*dx+(p.y-b[1])*dy)/(dx*dx+dy*dy||1),0,1);return Math.hypot(p.x-b[0]-f*dx,p.y-b[1]-f*dy)<=tolerance;});
}
function paint(r,page,drag=false){
 const c=canvas.getBoundingClientRect(),s=stage.getBoundingClientRect();
 box.hidden=false;box.dataset.dragging=String(drag);box.style.left=(c.left-s.left+stage.scrollLeft+r.x1*c.width/1000)+'px';
 box.style.top=(c.top-s.top+stage.scrollTop+((page-1)*600+r.y1)*c.height/size())+'px';
 box.style.width=Math.max(3,(r.x2-r.x1)*c.width/1000)+'px';box.style.height=Math.max(3,(r.y2-r.y1)*c.height/size())+'px';
}
function clear(){selection=null;gesture=null;box.hidden=true;del.disabled=true;del.textContent='Delete';}
function valid(){return selection&&selection.q===qid()&&selection.history===state.myEvents.length;}
function select(items,page){
 if(!items.length){clear();return;}
 selection={items,page,rect:union(items.map(i=>i.rect)),q:qid(),history:state.myEvents.length};
 del.disabled=false;del.textContent='Delete ('+items.length+')';paint(selection.rect,page);
}
function enable(on){enabled=on;arrow.setAttribute('aria-pressed',String(on));if(!on){clear();canvas.style.cursor='crosshair';if(window.mwPupilRichTools?.mode()==='pen')$('penTool').classList.add('active');}else{canvas.style.cursor='default';canvas.style.touchAction='none';}}
arrow.onclick=()=>{if(enabled){enable(false);return;}if(!window.ccWorkbookSelectionEdit()){toast('Wait for your teacher to resume working.');return;} $('penTool').click();enable(true);$('penTool').classList.remove('active');toast('Tap an item to move it, or drag a box to select several. Drag the corner to resize.');};
bar.addEventListener('click',e=>{const control=e.target.closest('button,select,input');if(enabled&&control&&![$('undoInk'),$('redoInk'),arrow,del].includes(control))enable(false);},true);
bar.addEventListener('change',e=>{if(enabled&&e.target!==arrow)enable(false);},true);
function cut(e){e.preventDefault();e.stopImmediatePropagation();}
function begin(e){
 if(!enabled||gesture||!(e.target===canvas||e.target===handle)||e.isPrimary===false||e.button!==0&&e.pointerType==='mouse')return;
 cut(e);if(!window.ccWorkbookSelectionEdit()){clear();return;}
 if(!valid())clear();
 const p=point(e),resizing=e.target===handle&&selection;
 let action='box';
 if(resizing)action='resize';
 else if(selection&&p.page===selection.page&&contains(selection.rect,p,7))action='move';
 else{const hit=marks(p.page).reverse().find(m=>hitMark(m,p));if(hit){select([hit],p.page);action='move';}else clear();}
 const page=selection?.page||p.page, start=point(e,page);
 gesture={id:e.pointerId,action,page,start,last:start,original:selection?.rect};
 try{canvas.setPointerCapture(e.pointerId)}catch{}
 if(action==='box')paint(bounds(start.x,start.y,start.x,start.y),page,true);
}
function transform(g){
 const r=g.original,dx=g.last.x-g.start.x,dy=g.last.y-g.start.y;
 if(g.action==='move')return{dx:clamp(dx,-r.x1,1000-r.x2),dy:clamp(dy,-r.y1,600-r.y2),scale:1};
 const w=Math.max(10,r.x2-r.x1),h=Math.max(10,r.y2-r.y1);
 let min=.25,max=Math.min(4,(1000-r.x1)/w,(600-r.y1)/h);
 for(const m of selection.items){if(m.kind==='text'){min=Math.max(min,14/m.event.size);max=Math.min(max,64/m.event.size);}if(m.kind==='math'){const z=Number(/-z(\d+)$/.exec(m.id)?.[1]||100)/100;min=Math.max(min,.25/z);max=Math.min(max,4/z);}}
 return{dx:0,dy:0,scale:clamp((w*(w+dx)+h*(h+dy))/(w*w+h*h),Math.min(min,max),Math.max(min,max))};
}
function movedRect(r,t){return{x1:r.x1+t.dx,y1:r.y1+t.dy,x2:r.x1+t.dx+(r.x2-r.x1)*t.scale,y2:r.y1+t.dy+(r.y2-r.y1)*t.scale};}
function move(e){if(gesture?.id!==e.pointerId)return;cut(e);const g=gesture;g.last=point(e,g.page);
 if(g.action==='box')paint(bounds(g.start.x,g.start.y,g.last.x,g.last.y),g.page,true);
 else paint(movedRect(g.original,transform(g)),g.page,true);
}
function rewrite(page,from,to){
 let prefix=0;while(prefix<from.length&&prefix<to.length&&from[prefix]===to[prefix])prefix++;
 const at=time(),events=Array.from({length:from.length-prefix},()=>({op:'undo',page,at}));
 events.push(...to.slice(prefix).map(e=>({...e,page,at})));
 if(!events.length)return false;
 const error=window.ccWorkbookSelectionBatch(events);if(error){toast(error);return false;}return true;
}
function edit(t){
 if(!valid()){clear();return;}
 const {page,items,rect}=selection,before=model(page).active.slice();
 const match=e=>items.find(m=>m.event===e||(m.kind==='text'&&e.op==='text'&&m.id&&e.id===m.id)||(m.kind==='math'&&e.op==='math'&&e.id===m.id));
 const x=v=>clamp(rect.x1+(v-rect.x1)*(t?.scale||1)+(t?.dx||0),0,1000),y=v=>clamp(rect.y1+(v-rect.y1)*(t?.scale||1)+(t?.dy||0),0,600);
 const item=items.length===1&&items[0];
 if(item?.kind==='math'&&t?.scale===1){
  const {id,object}=item;
  const error=window.ccWorkbookSelectionBatch([
   {op:'math',action:'move',id,x:x(object.x),y:y(object.y),page,at:time()}
  ]);
  if(error){toast(error);paint(rect,page);return;}
  group=null;
  select(marks(page).filter(mark=>mark.kind==='math'&&mark.id===id),page);
  return;
 }
 const newId=m=>m.id.replace(/-z\d+$/,'').slice(0,33)+'-z'+Math.round(Number(/-z(\d+)$/.exec(m.id)?.[1]||100)*t.scale);
 const after=before.flatMap(e=>{
  const m=match(e);if(!m)return[e];if(!t)return[];
  if(e.op==='stroke')return[{...e,pts:e.pts.map(p=>[x(p[0]),y(p[1])]),width:clamp((e.width||4)*t.scale,1,60)}];
  if(e.op==='text'){if(e!==m.event)return[];return[{...e,x:x(e.x),y:y(e.y),size:clamp(Math.round(e.size*t.scale),14,64)}];}
  if(e.op==='math'){if(e.action!=='add')return[];return[{...e,id:Math.abs(t.scale-1)>.001?newId(m):e.id,x:x(m.object.x),y:y(m.object.y)}];}
  return[e];
 });
 if(!rewrite(page,before,after)){paint(rect,page);return;}
 group={q:qid(),page,before,after:model(page).active.slice(),phase:'edited',length:state.myEvents.length};
 if(t){const r=movedRect(rect,t);select(marks(page).filter(m=>overlap(m.rect,r)&&contains(r,{x:(m.rect.x1+m.rect.x2)/2,y:(m.rect.y1+m.rect.y2)/2},5)),page);}
 else{clear();toast(items.length+' selected mark'+(items.length===1?'':'s')+' deleted. Undo restores them.');}
}
function end(e){
 if(gesture?.id!==e.pointerId)return;cut(e);const g=gesture;gesture=null;g.last=point(e,g.page);
 if(g.action==='box'){const r=bounds(g.start.x,g.start.y,g.last.x,g.last.y);select(marks(g.page).filter(m=>overlap(m.rect,r)),g.page);}
 else if(Math.hypot(g.last.x-g.start.x,g.last.y-g.start.y)>2&&valid())edit(transform(g));
 else if(valid())paint(selection.rect,selection.page);
}
document.addEventListener('pointerdown',begin,true);document.addEventListener('pointermove',move,true);document.addEventListener('pointerup',end,true);
function cancel(e){if(gesture?.id===e.pointerId){cut(e);gesture=null;if(valid())paint(selection.rect,selection.page);else clear();}}
document.addEventListener('pointercancel',cancel,true);
canvas.addEventListener('lostpointercapture',cancel);
del.onclick=()=>{if(valid())edit(null);else clear();};
document.addEventListener('keydown',e=>{if(!enabled||e.target.closest?.('input,textarea,select,[contenteditable]'))return;if(e.key==='Escape'){enable(false);return;}if((e.key==='Delete'||e.key==='Backspace')&&valid()){cut(e);del.click();}},true);
for(const [id,phase,next] of [['undoInk','edited','restored'],['redoInk','restored','edited']])$(id)?.addEventListener('click',e=>{
 if(!group||group.q!==qid()||group.length!==state.myEvents.length||group.phase!==phase)return;
 cut(e);const page=group.page,from=model(page).active,to=phase==='edited'?group.before:group.after;
 if(rewrite(page,from,to)){group.phase=next;group.length=state.myEvents.length;if(next==='restored')group.before=model(page).active.slice();else group.after=model(page).active.slice();clear();}
},true);
const refresh=()=>{if(selection&&!valid())clear();if(enabled&&!window.ccWorkbookSelectionEdit())enable(false);if(selection&&!gesture)paint(selection.rect,selection.page);};
window.addEventListener('resize',refresh);if(window.ResizeObserver)new ResizeObserver(refresh).observe(canvas);
setInterval(()=>{if(enabled)refresh();},300);
})();
