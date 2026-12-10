/* Tablet-first pupil workspace; uses the existing live answer and ink handlers. */
(()=>{
'use strict';
const $=id=>document.getElementById(id),body=document.body;
if(!body.classList.contains('mw-pupil'))return;
const activity=$('studentActivity'),work=activity?.querySelector('.studentWork'),board=work?.querySelector('.studentBoard'),answer=$('mwPupilAnswer'),question=$('studentQuestion'),hero=activity?.querySelector('.hero'),bar=$('penTool')?.closest('.boardbar');
if(!work||!board||!answer||!question||!hero||!bar)return;
const create=(tag,txt,id)=>{const n=document.createElement(tag);if(txt)n.textContent=txt;if(id)n.id=id;return n;};
const button=(id,label,fn)=>{const n=create('button',label,id);n.type='button';n.onclick=fn;return n;};
const add=(node,parent)=>{if(node)parent.append(node);};
const marker=(node)=>{if(!node)return null;const m=document.createComment(node.id||'layout');node.before(m);return m;};
const expand=$('mwEnlargeQuestion'),clock=$('mwAnswerClock'),chat=$('ccPrivateStudentToggle'),receipt=$('mwPupilCompactStatus');
const qMarker=marker(question),expandMarker=marker(expand),barMarker=marker(bar),clockMarker=marker(clock),chatMarker=marker(chat);
const left=create('section',null,'mwTabletQuestionPane');left.setAttribute('aria-label','Question and answer');left.hidden=true;
const questionHead=create('div',null,'mwTabletQuestionHeading');questionHead.append(create('strong','QUESTION'));left.append(questionHead);
const headActions=create('div',null,'mwTabletHeaderActions');hero.append(headActions);
const goWork=button('mwTabletGoWork','✎ Go to working',()=>board.scrollIntoView({block:'start',behavior:'smooth'}));
const goAnswer=button('mwTabletGoAnswer','Answer ↑',()=>{left.scrollIntoView({block:'start',behavior:'smooth'});});
const heading=board.querySelector('.mw-work-heading');if(heading)heading.append(goAnswer);
const tools=window.mwPupilRichTools;
if(tools){
 const group=create('div',null,'mwTabletRichTools');group.className='mw-tablet-tools';
 const shape=create('select',null,'mwPupilShapePicker');shape.setAttribute('aria-label','Shape to draw');for(const [value,label] of [['','Shapes'],['line','╱  Line'],['arrow','→  Arrow'],['double','↔  Double arrow'],['rectangle','▭  Rectangle'],['oval','⬭  Oval'],['triangle','△  Triangle'],['tick','✓  Tick'],['cross','✕  Cross']])shape.add(new Option(label,value));shape.options[0].disabled=true;shape.title='Choose a shape, then drag on the board';shape.onchange=()=>{if(shape.value)tools.shape(shape.value);monitor();};
 const size=create('select',null,'mwPupilTextSize');size.setAttribute('aria-label','Text size');for(const n of [20,30,40,54])size.add(new Option('Text '+n,String(n)));size.value='30';size.onchange=()=>tools.textSize(Number(size.value));
 const moveText=button('mwPupilMoveText','↔ Move text',()=>tools.moveText());
 group.append(shape,size);
 for(const [key,label] of [['bold','B'],['italic','I'],['underline','U']]){const b=button('mwPupilFormat'+key,label,()=>{const on=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',String(on));tools.format(key,on);});b.setAttribute('aria-label',key);b.title=key;b.setAttribute('aria-pressed','false');group.append(b);}
 const ink=create('input',null,'mwPupilInkColour');ink.type='color';ink.value=state.inkColor;ink.title='Ink colour';ink.setAttribute('aria-label','Ink colour');ink.oninput=()=>{state.inkColor=ink.value;};group.append(ink);
 const main=[$('ccMoveZoom'),$('penTool'),$('ccPupilHighlighter'),$('ccHighlightColour'),$('eraserTool'),$('ccPupilText'),$('undoInk'),$('redoInk'),$('clearInk'),$('mwScrollSheet')];
 for(const n of main)if(n)bar.append(n);
 bar.append(group);
 const width=$('penWidth')?.closest('label');if(width)bar.append(width);
 const more=$('ccPupilMore');if(more){more.hidden=true;more.style.setProperty('display','none','important');}
 const picker=create('select',null,'mwPupilMathPicker');picker.setAttribute('aria-label','Maths objects');picker.add(new Option('Maths objects ▾',''));
 const mathButtons=[...document.querySelectorAll('#ccMathObjects button')];for(const b of mathButtons)picker.add(new Option(b.textContent,b.dataset.mathKind));
 picker.add(new Option('Move maths object','move'));picker.add(new Option('Remove selected object','remove'));
 const targets={move:$('ccMathMove'),remove:$('ccMathDelete')};for(const b of mathButtons)targets[b.dataset.mathKind]=b;
 picker.onchange=()=>{const target=targets[picker.value];if(target&&!target.disabled)target.click();picker.value='';};
 const updateMath=()=>{for(const option of picker.options)if(option.value)option.disabled=!!targets[option.value]?.disabled;};
 const openMath=()=>{window.ccWorkbookRefreshPupilTools?.();updateMath();};picker.addEventListener('focus',openMath);picker.addEventListener('pointerdown',openMath);
 const mo=new MutationObserver(updateMath);for(const b of Object.values(targets))if(b)mo.observe(b,{attributes:true,attributeFilter:['disabled']});
 updateMath();group.append(picker);
 $('ccPupilText').textContent='T Text';$('clearInk').textContent='Clear';$('ccPupilMore').querySelector('summary').textContent='More ▾';
 const monitor=()=>{shape.disabled=Boolean($('ccPupilLine')?.disabled);size.disabled=moveText.disabled=Boolean($('ccPupilText')?.disabled);moveText.setAttribute('aria-pressed',String(tools.mode()==='moveText'));const active=tools.mode()==='line'||tools.mode()==='rect';shape.value=active?tools.shapeKind():'';shape.dataset.active=String(active);};
 const obs=new MutationObserver(monitor);for(const id of ['penTool','eraserTool','ccPupilLine','ccPupilRect','ccPupilText']){const n=$(id);if(n)obs.observe(n,{attributes:true,attributeFilter:['class','disabled']});}monitor();bar.addEventListener('click',()=>requestAnimationFrame(monitor));
}
const css=create('style');css.textContent=`
#mwPupilShapePicker[data-active=true]{background:#dcecff!important;color:#174b8a!important;border-color:#79a6da!important;font-weight:700}
#mwPupilShapePicker{min-width:116px}
body.mw-pupil.mw-tablet-layout #appHeader{padding:4px 12px!important;min-height:38px;box-shadow:none}
body.mw-pupil.mw-tablet-layout #appHeader .logo{width:30px;height:30px;font-size:17px;border-radius:8px}
body.mw-pupil.mw-tablet-layout #appHeader h1{font-size:17px!important}
body.mw-pupil.mw-tablet-layout #studentView{padding:5px 8px 8px!important}
body.mw-pupil.mw-tablet-layout #studentActivity>.hero{display:flex!important;align-items:center;justify-content:space-between;gap:6px;margin:0 0 5px!important;min-height:42px;flex-wrap:wrap}
#mwTabletHeaderActions{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}
body.mw-pupil.mw-tablet-layout #studentActivity>.hero #studentStatus{display:none!important}
body.mw-pupil.mw-tablet-layout #mwAnswerClock:not([hidden]){display:inline-flex!important;position:static!important;width:auto!important;min-height:38px;padding:6px 10px!important;margin:0!important;box-shadow:none!important;border:1px solid #e1c574!important}
body.mw-pupil.mw-tablet-layout #ccPrivateStudentToggle:not([open]){margin:0!important;width:auto!important}
body.mw-pupil.mw-tablet-layout #ccPrivateStudentToggle:not([open]) summary{min-height:38px!important;padding:7px 11px!important;background:#edf4ff}
body.mw-pupil.mw-tablet-layout #mwPupilCompactStatus[data-tablet-routine=true]{display:none!important}
body.mw-pupil.mw-tablet-layout #mwPupilCompactStatus{margin:2px 0!important;padding:4px 8px!important;font-size:13px!important}
body.mw-pupil.mw-tablet-layout #mwMobileGoAnswer{display:none!important}
body.mw-pupil.mw-tablet-layout #studentView .studentWork{display:grid!important;grid-template-columns:minmax(230px, .85fr) minmax(0,1.6fr)!important;grid-template-rows:auto minmax(0,1fr);gap:7px!important;align-items:stretch!important}
body.mw-pupil.mw-tablet-layout #studentView .studentWork:has(.studentBoard[hidden]){grid-template-columns:1fr!important}
body.mw-pupil.mw-tablet-layout #studentView .studentWork:has(.studentBoard[hidden])>.boardbar{display:none!important}
body.mw-pupil.mw-tablet-layout #studentView .studentWork>.boardbar{grid-column:1/-1;grid-row:1;border:1px solid #b9ccdc!important;border-radius:10px!important;display:flex!important;gap:5px!important;flex-wrap:wrap!important;padding:5px!important;background:#eaf2f8!important;overflow:visible!important;z-index:5}
body.mw-pupil.mw-tablet-layout #studentView .boardbar button:not(.colButton),body.mw-pupil.mw-tablet-layout #ccPupilMore summary,body.mw-pupil.mw-tablet-layout .boardbar select{min-height:40px!important;min-width:36px!important;font-size:13px!important;padding:5px 8px!important;border-radius:7px!important;white-space:nowrap}
body.mw-pupil.mw-tablet-layout .boardbar .colButton{display:none!important}
body.mw-pupil.mw-tablet-layout .boardbar #ccMoveZoom{display:flex!important;align-items:center;gap:3px}
body.mw-pupil.mw-tablet-layout .boardbar #ccMoveZoom button{min-width:30px!important;padding:4px 6px!important}
.mw-tablet-tools{display:flex;gap:4px;align-items:center;flex-wrap:wrap}
.mw-tablet-tools select{width:auto;max-width:140px}
.mw-tablet-tools input[type=color]{width:39px;height:40px;padding:3px;border-radius:7px}
.mw-tablet-tools button[aria-pressed=true]{background:#175ba5!important;color:#fff!important}
#mwPupilMathPicker{max-width:140px;width:auto}
#mwPupilFormatbold{font-weight:900}#mwPupilFormatitalic{font-style:italic}#mwPupilFormatunderline{text-decoration:underline}
body.mw-pupil.mw-tablet-layout #ccPupilMore .cc-more-content{left:auto!important;right:0!important;width:min(310px,85vw)!important}
body.mw-pupil.mw-tablet-layout #studentView .boardbar>label:has(#penWidth){display:flex!important;margin:0!important;gap:3px!important}
body.mw-pupil.mw-tablet-layout #penWidth{width:65px!important}
body.mw-pupil.mw-tablet-layout #mwTabletQuestionPane{grid-column:1;grid-row:2;min-width:0;min-height:0;background:white;border:1px solid #bbcddc;border-radius:10px;display:flex;flex-direction:column;gap:5px;padding:9px;overflow:auto;overscroll-behavior:contain}
body.mw-pupil.mw-tablet-layout #mwTabletQuestionHeading{display:flex;align-items:center;justify-content:space-between;gap:5px;color:#315777;font-size:12px;letter-spacing:.05em}
body.mw-pupil[data-drawable-question=true] #studentQuestion,body.mw-pupil[data-drawable-question=true] #mwTabletQuestionHeading{display:none!important}
body.mw-pupil.mw-tablet-layout #studentQuestion{border:0!important;background:transparent!important;padding:5px 2px!important;margin:0!important;box-shadow:none!important}
body.mw-pupil.mw-tablet-layout #studentQuestion>p{font-size:clamp(17px,2.2vw,27px)!important;line-height:1.3!important;font-weight:800!important}
body.mw-pupil.mw-tablet-layout #studentQuestion img{max-height:25dvh!important;max-width:100%!important;object-fit:contain!important}
body.mw-pupil.mw-tablet-layout #studentQuestion.mw-question-expanded img{max-height:none!important}
body.mw-pupil.mw-tablet-layout #mwEnlargeQuestion{margin:0!important;min-height:34px!important;padding:5px 8px!important;letter-spacing:0}
body.mw-pupil.mw-tablet-layout #mwPupilAnswer{border:none!important;box-shadow:none!important;padding:3px 0!important;border-radius:0!important;margin:0!important}
body.mw-pupil.mw-tablet-layout #mwPupilAnswer h2{font-size:15px!important;margin:3px 0 5px!important}
body.mw-pupil.mw-tablet-layout #studentAnswerUI.answerChoices{display:grid!important;grid-template-columns:1fr 1fr!important;gap:5px!important}
body.mw-pupil.mw-tablet-layout #studentAnswerUI.answerChoices label{min-height:44px!important;font-size:clamp(14px,1.7vw,19px)!important;overflow-wrap:anywhere;line-height:1.25!important;padding:7px!important}
body.mw-pupil.mw-tablet-layout #ccConfidence{margin:5px 0 0!important;padding:8px 0 0!important;border-top:1px solid #d7e1ec}
body.mw-pupil.mw-tablet-layout #ccConfidence strong{margin:0 0 5px!important;font-size:13px!important}
body.mw-pupil.mw-tablet-layout #ccConfidence .cc-conf-choices{display:grid!important;grid-template-columns:1fr;gap:4px}
body.mw-pupil.mw-tablet-layout #ccConfidence button{min-height:38px!important;font-size:13px!important;text-align:left;padding:6px 10px!important;border:1px solid #bfcedd!important;color:#274767!important;background:#fff!important}
body.mw-pupil.mw-tablet-layout #ccConfidence button:nth-child(1)[aria-pressed=true]{background:#e0f3e5!important;color:#176535!important;border:2px solid #36935a!important}
body.mw-pupil.mw-tablet-layout #ccConfidence button:nth-child(2)[aria-pressed=true]{background:#fff0d4!important;color:#805006!important;border:2px solid #df921f!important}
body.mw-pupil.mw-tablet-layout #ccConfidence button:nth-child(3)[aria-pressed=true]{background:#fde7e8!important;color:#97262e!important;border:2px solid #cf3f48!important}
body.mw-pupil.mw-tablet-layout #ccConfidenceInfo{font-size:11px!important;margin:4px 0!important}
body.mw-pupil.mw-tablet-layout #submitAnswer{margin:8px 0 3px!important;min-height:46px!important;font-size:17px!important}
body.mw-pupil.mw-tablet-layout .studentBoard{grid-column:2;grid-row:2;min-width:0;min-height:0;display:flex;flex-direction:column;background:#fff;border:1px solid #bbcddc;border-radius:10px;overflow:hidden}
body.mw-pupil.mw-tablet-layout .studentBoard[hidden]{display:none!important}
body.mw-pupil.mw-tablet-layout .studentBoard>.card{display:flex;flex-direction:column;flex:1;min-height:0;box-shadow:none!important;border:0!important;border-radius:0!important;overflow:visible!important}
body.mw-pupil.mw-tablet-layout .mw-work-heading{margin:0!important;padding:5px 10px!important;min-height:35px;background:#eaf2f8;display:flex!important;justify-content:space-between}
body.mw-pupil.mw-tablet-layout .mw-work-heading h2{font-size:15px!important;text-transform:uppercase;letter-spacing:.04em}
body.mw-pupil.mw-tablet-layout #ccZoomViewport{height:var(--mw-tablet-board-h,340px)!important;max-height:none!important;min-height:200px!important;flex:none!important;border:none!important;overflow:auto!important;scrollbar-width:thin}
body.mw-pupil.mw-tablet-layout #ccPupilStage #studentCanvas{aspect-ratio:auto!important;height:auto!important;max-height:none!important}
body.mw-pupil.mw-tablet-layout #mwHumanTool,body.mw-pupil.mw-tablet-layout #ccMoveHint{display:none!important}
body.mw-pupil.mw-tablet-layout .studentBoard #ccWorkbookStatus,body.mw-pupil.mw-tablet-layout .studentBoard #ccStudentPages{display:none!important}
body.mw-pupil.mw-tablet-layout .studentWork.mw-tablet-full{grid-template-columns:minmax(0,1fr)!important}
body.mw-pupil.mw-tablet-layout .studentWork.mw-tablet-full #mwTabletQuestionPane{display:none!important}
body.mw-pupil.mw-tablet-layout .studentWork.mw-tablet-full .studentBoard{grid-column:1}
#mwTabletGoWork,#mwTabletGoAnswer{display:none}
@media(min-width:850px){body.mw-pupil.mw-tablet-layout #mwTabletQuestionPane{max-height:var(--mw-tablet-pane-h,450px)}}
@media(min-width:1150px){body.mw-pupil.mw-tablet-layout #ccConfidence .cc-conf-choices{grid-template-columns:repeat(3,minmax(0,1fr))}body.mw-pupil.mw-tablet-layout #ccConfidence button{text-align:center;padding:5px!important;font-size:12px!important}}
@media(max-width:849px){
 body.mw-pupil.mw-tablet-layout #studentView .studentWork{grid-template-columns:minmax(0,1fr)!important;grid-template-rows:auto auto auto!important}
 body.mw-pupil.mw-tablet-layout #mwTabletQuestionPane{grid-row:2;grid-column:1;overflow:visible;max-height:none}
 body.mw-pupil.mw-tablet-layout .studentBoard{grid-column:1;grid-row:3}
 body.mw-pupil.mw-tablet-layout #ccZoomViewport{height:clamp(240px,45dvh,480px)!important}
 body.mw-pupil.mw-tablet-layout #ccConfidence .cc-conf-choices{grid-template-columns:repeat(3,minmax(0,1fr))}
 body.mw-pupil.mw-tablet-layout #ccConfidence button{text-align:center;min-height:44px!important;font-size:12px!important;padding:5px!important}
 body.mw-pupil.mw-tablet-layout #mwTabletGoWork,body.mw-pupil.mw-tablet-layout #mwTabletGoAnswer{display:inline-flex;min-height:38px}
 body.mw-pupil.mw-tablet-layout #studentView .studentWork>.boardbar{grid-row:2;grid-column:1;position:sticky;top:0}
 body.mw-pupil.mw-tablet-layout #mwTabletQuestionPane{grid-row:1}
 body.mw-pupil.mw-tablet-layout #mwPupilAnswer h2{display:block!important}
 body.mw-pupil.mw-tablet-layout #ccPupilMore .cc-more-content{right:auto!important;left:0!important}
}
@media(max-width:390px){body.mw-pupil.mw-tablet-layout #ccConfidence .cc-conf-choices{grid-template-columns:1fr}body.mw-pupil.mw-tablet-layout #ccConfidence button{text-align:left}}
`;document.head.append(css);
let active=false;
function restore(node,point){if(node&&point)point.after(node);}
function fit(){if(!active||innerWidth<850)return;const rect=board.getBoundingClientRect(),view=$('ccZoomViewport');if(!view||rect.width===0)return;const height=Math.max(220,Math.floor((window.visualViewport?.height||innerHeight)-view.getBoundingClientRect().top-12));work.style.setProperty('--mw-tablet-board-h',height+'px');work.style.setProperty('--mw-tablet-pane-h',(height+40)+'px');}
function refresh(){
 const phase=body.dataset.classroomPhase,on=phase==='answer'||phase==='attention';
 if(on!==active){active=on;body.classList.toggle('mw-tablet-layout',on);
 if(on){left.hidden=false;work.prepend(bar,left);questionHead.append(expand);left.append(question,answer,goWork);headActions.append(clock,chat);}
 else{restore(question,qMarker);restore(expand,expandMarker);restore(bar,barMarker);restore(clock,clockMarker);restore(chat,chatMarker);work.append(answer);work.classList.remove('mw-tablet-full');left.hidden=true;left.remove();}
 }
 if(receipt)receipt.dataset.tabletRoutine=String(/^(Show your thinking|Choose or type|Your teacher can see)/i.test(receipt.textContent.trim()));
 if(on)requestAnimationFrame(fit);
}
new MutationObserver(refresh).observe(body,{attributes:true,attributeFilter:['data-classroom-phase']});
if(receipt)new MutationObserver(refresh).observe(receipt,{childList:true,subtree:true});
window.addEventListener('resize',fit,{passive:true});window.visualViewport?.addEventListener('resize',fit,{passive:true});
if(window.ResizeObserver){const ro=new ResizeObserver(()=>requestAnimationFrame(fit));ro.observe(bar);ro.observe(hero);}
refresh();
})();
