/* Shared compact annotation presentation and cursor vocabulary. */
(() => {
 const colours=[['#fff100','Yellow'],['#ff5253','Red'],['#40a9ff','Blue'],['#51dc72','Green'],['#b879ff','Purple']];
 const isHighlight=c=>colours.some(([v])=>v===String(c).toLowerCase());
 const options=()=>colours.map(([v,n])=>'<option value="'+v+'">'+n+'</option>').join('');
 const mathKinds=[
  ['counter','Counter'],['one','One'],['ten','Ten'],['hundred','Hundred'],
  ['half','½ fraction'],['third','⅓ fraction'],['quarter','¼ fraction'],['numberLine','Number line']
 ];
 const mathOptions=()=>'<option value="">Math Objects</option>'+
  mathKinds.map(([value,label])=>'<option value="'+value+'">'+label+'</option>').join('');
 function mathBounds(item){
  const [width,height]=window.ccMathObjectBounds(item);
  return {x:item.x-width/2,y:item.y-height/2,width,height};
 }
 function contains(bounds,x,y,padding=8){
  return x>=bounds.x-padding&&x<=bounds.x+bounds.width+padding&&
   y>=bounds.y-padding&&y<=bounds.y+bounds.height+padding;
 }
 function drawSelection(ctx,bounds){
  ctx.save();
  ctx.setLineDash([6,4]);
  ctx.lineWidth=2;
  ctx.strokeStyle='#1761b4';
  ctx.strokeRect(bounds.x-4,bounds.y-4,bounds.width+8,bounds.height+8);
  ctx.restore();
 }
 const cursor=(tool,colour='#fff100')=>{
  const svg=(body,x,y)=>'url("data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">'+body+'</svg>")')+'" '+x+' '+y+', crosshair';
  const base='stroke="#334155" stroke-width="1.5" stroke-linejoin="round"';
  if(tool==='pen')return svg('<g '+base+'><path fill="#ffd67c" d="M3 29l3-9L22 4q3-3 6 0l1 1q3 3 0 6L13 27z"/><path fill="#ff9eb6" d="M21 5l3-3q2-2 5 1l2 2q2 2 0 4l-3 3z"/><path fill="#f8e0bd" d="M3 29l3-9 7 7z"/><path fill="#334155" d="M3 29l1-5 4 4z"/></g>',3,29);
  if(tool==='eraser')return svg('<g '+base+'><path d="M5 21L18 5q3-3 6 0l6 5q2 3 0 5L17 30H5z" fill="#ff9eb6"/><path d="M5 21l8-9 13 11-9 7H5z" fill="#a8d8ff"/></g>',5,29);
  if(tool==='highlighter')return svg('<g '+base+'><path fill="'+(isHighlight(colour)?colour:'#fff100')+'" d="M5 28l1-8L21 4q2-2 4 0l5 5q2 2 0 4L14 29z"/><path fill="#eef2f7" d="M6 20l6-6 9 9-7 6z"/></g>',5,28);
  if(tool==='text')return 'text';if(tool==='select')return 'default';if(tool==='move')return 'grab';if(tool==='none')return 'default';
  return svg('<g fill="none" stroke="#426aae" stroke-width="2"><rect x="6" y="6" width="20" height="20" rx="2"/><path d="M2 6h8M6 2v8"/></g>',6,6);
 };
 const style=document.createElement('style');style.textContent=`
 .boardbar,.mw-solution-tools,.mw-pupil-workspace-tools,.cc-ann-actions{gap:4px!important;flex-wrap:nowrap!important;align-items:center!important;padding:4px!important}
 :is(.boardbar,.mw-solution-tools,.mw-pupil-workspace-tools,.cc-ann-actions) button:not(.colButton),:is(.boardbar,.mw-solution-tools,.mw-pupil-workspace-tools,.cc-ann-actions) select{min-height:34px!important;min-width:30px!important;font-size:12px!important;padding:4px 7px!important;border-radius:6px!important;white-space:nowrap!important}
 :is(.boardbar,.mw-solution-tools,.mw-pupil-workspace-tools,.cc-ann-actions) label{display:inline-flex!important;align-items:center!important;gap:3px!important;font-size:11px!important;margin:0!important}
 :is(.boardbar,.mw-solution-tools,.mw-pupil-workspace-tools,.cc-ann-actions) input[type=color]{width:33px!important;height:34px!important;padding:2px!important}
 :is(.boardbar,.mw-solution-tools,.mw-pupil-workspace-tools,.cc-ann-actions) input[type=range]{width:64px!important}
 :is(.boardbar,.mw-solution-tools,.mw-pupil-workspace-tools,.cc-ann-actions) button[aria-pressed=true]{background:#175ba5!important;color:#fff!important;border-color:#175ba5!important}
 :is(.boardbar,.mw-solution-tools,.mw-pupil-workspace-tools,.cc-ann-actions) select{width:auto!important;max-width:130px}
 /* One horizontally scrollable tool strip, even on narrow tablets. */
 html body #studentView #studentActivity .boardbar,
 html body .mw-solution-tools,html body .mw-pupil-workspace-tools,
 html body #ccTeacherAnnotation .cc-ann-actions{
  flex-wrap:nowrap!important;overflow-x:auto!important;overflow-y:hidden!important;
  max-width:100%!important;min-width:0!important;box-sizing:border-box;
  justify-content:flex-start!important;scrollbar-width:thin;overscroll-behavior-x:contain;
  -webkit-overflow-scrolling:touch;white-space:nowrap;
 }
 html body #studentView #studentActivity .boardbar>:not([hidden]),
 html body .mw-solution-tools>:not([hidden]),html body .mw-pupil-workspace-tools>:not([hidden]),
 html body #ccTeacherAnnotation .cc-ann-actions>:not([hidden]){flex:0 0 auto!important;min-width:0}
 html body #studentView #studentActivity .boardbar :is(.mw-tablet-tools,#ccMoveZoom,#ccPupilSizes){flex-wrap:nowrap!important;flex:0 0 auto!important;white-space:nowrap}
 html body #studentView #studentActivity .boardbar :is(.mw-tablet-tools,#ccMoveZoom,#ccPupilSizes)>*{flex-shrink:0!important}
 html body :is(.boardbar,.mw-solution-tools,.mw-pupil-workspace-tools) .mw-math-objects{
  min-width:112px!important;flex-shrink:0!important;
 }
 html body .mw-math-objects[data-active=true]{background:#dcecff!important;color:#174b8a!important;border-color:#79a6da!important}
 @media(pointer:coarse){:is(.boardbar,.mw-solution-tools,.mw-pupil-workspace-tools,.cc-ann-actions) button:not(.colButton),:is(.boardbar,.mw-solution-tools,.mw-pupil-workspace-tools,.cc-ann-actions) select{min-height:40px!important}}
 `;document.head.append(style);
 window.MWAnnotationUI={colours,isHighlight,options,cursor,mathKinds,mathOptions,mathBounds,contains,drawSelection};
})();
