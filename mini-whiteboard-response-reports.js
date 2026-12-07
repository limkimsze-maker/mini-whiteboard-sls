/* Teacher-only, device-local assessment reports. No pupil drawings or credentials. */
(()=>{
'use strict';
const $=id=>document.getElementById(id),params=new URLSearchParams(location.search);
if(params.has('pupil')||params.get('mode')==='projector'||location.pathname.endsWith('-pupil.html')||!$('mwStepPanel3'))return;
const el=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt!=null)n.textContent=txt;if(cls)n.className=cls;return n;};
const btn=(txt,fn)=>{const n=el('button',txt);n.type='button';n.onclick=fn;return n;};
const statuses={correct:'Correct',wrong:'Incorrect',partial:'Partly correct',pending:'Awaiting mark',missing:'No submission'};
const symbols={correct:'✓',wrong:'✕',partial:'½',pending:'?',missing:'—'};
function cell(p,q){
 if(!p||!(p.attempts>0||p.answer||p.correct===true||p.correct===false))return {status:'missing',points:0,max:q.partB?2:1,answer:'',p};
 const max=q.partB?2:1,parts=p.parts||[],points=parts.length?parts.filter(x=>x.correct===true).length:p.correct===true?max:0;
 const status=p.correct===null||p.correct===undefined||parts.some(x=>x.correct==null)?'pending':p.correct===true?'correct':points?'partial':'wrong';
 return {status,points,max,answer:p.answer||'Teacher marked',p};
}
function matrix(report){
 const people=new Map();for(const entry of report.questions)for(const p of entry.pupils)people.set(p.id,p.name);
 const rows=[...people].sort((a,b)=>String(a[1]).localeCompare(String(b[1]),undefined,{numeric:true})||String(a[0]).localeCompare(String(b[0]))).map(([id,name])=>({id,name,cells:report.questions.map(e=>cell(e.pupils.find(p=>p.id===id),e.question))}));
 const summary=report.questions.map((_,i)=>{const c=rows.map(r=>r.cells[i]),correct=c.filter(x=>x.status==='correct').length;return {correct,total:c.length,percent:c.length?Math.round(correct/c.length*100):null,pending:c.filter(x=>x.status==='pending').length,missing:c.filter(x=>x.status==='missing').length};});
 return {rows,summary,max:report.questions.reduce((n,e)=>n+(e.question.partB?2:1),0)};
}
function safeCSV(value){let v=String(value??'');if(/^[\s\uFEFF]*[=+\-@]/.test(v)||/^[\t\r\n]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"';}
function csv(report){const m=matrix(report),qs=report.questions.map((e,i)=>'Q'+(e.question.number||i+1)+' · '+(e.question.prompt||'Picture question'));
 const rows=[['Lesson',report.title],['Room',report.room],['Saved',new Date(report.exportedAt).toLocaleString('en-SG')],['Latest submitted answer per question; accuracy = fully correct / all joined pupils.'],['Pupil','Marks earned','Possible marks',...qs],...m.rows.map(r=>[r.name,r.cells.reduce((n,c)=>n+c.points,0),m.max,...r.cells.map(c=>statuses[c.status]+(c.answer?' | '+c.answer:'')+(c.p?.attempts>1?' | First: '+c.p.firstAnswer:''))]),['Class accuracy','','',...m.summary.map(s=>s.percent==null?'N/A':s.percent+'%')],['No submission','','',...m.summary.map(s=>s.missing)],['Awaiting mark','','',...m.summary.map(s=>s.pending)]];
 return '\uFEFF'+rows.map(r=>r.map(safeCSV).join(',')).join('\r\n');
}
const db=new Promise((resolve,reject)=>{try{const r=indexedDB.open('mini-whiteboard-response-reports',1);r.onupgradeneeded=()=>r.result.createObjectStore('reports',{keyPath:'id'});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Report storage is blocked.'));}catch(e){reject(e);}});
db.catch(()=>{});
async function transaction(mode,fn){const d=await db;return new Promise((resolve,reject)=>{const t=d.transaction('reports',mode),r=fn(t.objectStore('reports'));t.oncomplete=()=>resolve(r.result);t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error||Error('Report storage failed.'));});}
let records=[],current=null,chosen='',inFlight=null,timer=0,closing=false,dirty=false,lastSignature=new Map();
const panel=el('section',null,'card mw-response-report');panel.id='mwResponseReport';
const head=el('div',null,'mw-report-head'),heading=el('div');heading.append(el('h2','Class performance report'),el('p','Teacher only · Responses and marks · No drawings'));
const tools=el('div',null,'mw-report-tools'),picker=el('select');picker.setAttribute('aria-label','Choose a report');const download=btn('Download Excel CSV',()=>{const r=selected();if(!r)return;const u=URL.createObjectURL(new Blob([csv(r)],{type:'text/csv;charset=utf-8'})),a=el('a');a.href=u;a.download='mini-whiteboard-responses-'+r.room+'-'+new Date(r.createdAt).toISOString().replace(/[:.]/g,'-')+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(u),1500);});download.className='primary';
const remove=btn('Delete saved report',async()=>{const r=selected();if(!r||r.id===current?.id&&state.mode==='live')return;if(!confirm('Delete this response report from this browser? Downloaded files are not affected.'))return;try{await transaction('readwrite',s=>s.delete(r.id));records=records.filter(x=>x.id!==r.id);if(current?.id===r.id)current=null;chosen='';paint();}catch{status.textContent='Could not delete the local report.';}});
tools.append(picker,download,remove);head.append(heading,tools);
const retry=btn('Retry saving',()=>snapshot());retry.hidden=true;tools.append(retry);
const status=el('p','Reports are saved automatically on this browser.','mw-report-status');status.setAttribute('role','status');
const note=el('p','Latest submitted answer per launched question. Accuracy = fully correct ÷ all pupils who joined the class (including non-submissions). Pending marks are not counted as correct.','mw-report-note');
const legend=el('div',null,'mw-report-legend');for(const [key,label] of Object.entries(statuses))legend.append(el('span',symbols[key]+' '+label,'mw-report-'+key));
const tableWrap=el('div',null,'mw-report-scroll');const detail=el('div',null,'mw-report-detail');detail.setAttribute('aria-live','polite');
panel.append(head,status,note,legend,tableWrap,detail);const resultsPanel=$('mwStepPanel3');const podium=$('mwCumulativePodium');if(podium?.parentElement===resultsPanel)podium.before(panel);else resultsPanel.append(panel);
const style=el('style');style.textContent='.mw-response-report{min-width:0;max-width:100%;margin-bottom:16px}.mw-report-head,.mw-report-tools,.mw-report-legend{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.mw-report-head{justify-content:space-between}.mw-report-head h2{margin:0}.mw-report-head p,.mw-report-note,.mw-report-status{font-size:13px;margin:6px 0;color:#5e567a}.mw-report-tools select{max-width:min(320px,100%)}.mw-report-tools button{font-size:13px}.mw-report-legend span{padding:5px 9px;border-radius:8px;font-size:12px;font-weight:700}.mw-report-correct{background:#dff5e7!important;color:#17623b!important}.mw-report-wrong{background:#ffe5e5!important;color:#942929!important}.mw-report-partial{background:#fff1ca!important;color:#805600!important}.mw-report-pending{background:#e9e3ff!important;color:#57409b!important}.mw-report-missing{background:#f0eff4!important;color:#665e77!important}.mw-report-scroll{overflow:auto;max-height:65vh;border:1px solid #ded7ee;border-radius:10px;margin-top:12px}.mw-report-scroll table{border-collapse:separate;border-spacing:0;width:100%;font-size:14px;white-space:nowrap}.mw-report-scroll th,.mw-report-scroll td{padding:7px;border-bottom:1px solid #ede9f4;text-align:center}.mw-report-scroll th:first-child{position:sticky;left:0;background:#fff;z-index:1;text-align:left;max-width:155px;white-space:normal}.mw-report-scroll thead th{position:sticky;top:0;background:#f2eefb;z-index:2}.mw-report-scroll thead th:first-child{z-index:3;background:#f2eefb}.mw-report-scroll td button{min-width:43px;min-height:38px;border:0;font-size:17px;font-weight:800;padding:4px 8px;border-radius:7px}.mw-report-detail{margin-top:12px;overflow-wrap:anywhere}.mw-report-detail:empty{display:none}';
document.head.append(style);
function selected(){return (chosen&&records.find(r=>r.id===chosen))||current||(state.mode==='live'?null:records[0])||null;}
function selectedCell(r,c,e){detailKey=[selected()?.id,r.id,e.question.id];detail.replaceChildren(el('h3',r.name+' · Q'+e.question.number),el('p',e.question.prompt||'Picture question'),el('p','Result: '+statuses[c.status]+' · '+c.points+'/'+c.max+' marks'),el('p','Submitted: '+(c.answer||'No answer submitted')),el('p','Expected: '+window.MWAnswerModel.parts(e.question).map(window.MWAnswerModel.display).join(' · ')));if(c.p?.attempts>1)detail.append(el('p','First answer: '+c.p.firstAnswer+' · '+(c.p.firstCorrect===true?'Correct':c.p.firstCorrect===false?'Incorrect':'Awaiting mark')+' · '+c.p.attempts+' recorded attempts'));if(c.p?.parts?.length>1)c.p.parts.forEach((p,i)=>detail.append(el('p','Part '+(i?'B':'A')+': '+(p.value||'Working sheet')+' · '+(p.correct===true?'Correct':p.correct===false?'Incorrect':'Awaiting mark'))));}
let paintedData=null,detailKey=null;
function paint(){
 const r=selected(),active=current&&state.mode==='live';picker.replaceChildren(new Option(state.mode==='live'?'Current classroom':'Most recent report',''));for(const x of records)picker.append(new Option(x.title+' · '+new Date(x.createdAt).toLocaleString('en-SG')+' · '+x.room,x.id));picker.value=chosen;download.disabled=!r;remove.hidden=!r||r.id===current?.id&&active;
 if(paintedData===r)return;paintedData=r;const scrollLeft=tableWrap.scrollLeft,scrollTop=tableWrap.scrollTop;tableWrap.replaceChildren();detail.replaceChildren();if(!r||!r.questions.length){tableWrap.append(el('p','Launch a question to start your report.'));return;}
 const m=matrix(r),table=el('table'),th=el('thead'),tr=el('tr');tr.append(el('th','Pupil'),el('th','Marks'));
 for(const [i,e] of r.questions.entries()){const h=el('th','Q'+(e.question.number||i+1));h.title=e.question.prompt||'Picture question';tr.append(h);}th.append(tr);
 const totals=el('tr');totals.append(el('th','Class accuracy'),el('th',''));for(const x of m.summary){const h=el('th',x.percent==null?'—':x.percent+'%');h.title=x.correct+'/'+x.total+' fully correct; '+x.missing+' no submission; '+x.pending+' pending';totals.append(h);}const body=el('tbody');body.append(totals);
 for(const row of m.rows){const tr=el('tr');tr.append(el('th',row.name),el('td',row.cells.reduce((n,c)=>n+c.points,0)+'/'+m.max));row.cells.forEach((c,i)=>{const td=el('td'),b=btn(symbols[c.status],()=>selectedCell(row,c,r.questions[i]));b.className='mw-report-'+c.status;b.title=statuses[c.status]+(c.answer?' · '+c.answer:'');b.setAttribute('aria-label',row.name+' Q'+(r.questions[i].question.number||i+1)+': '+b.title);td.append(b);tr.append(td);});body.append(tr);}
 table.append(th,body);tableWrap.append(table);tableWrap.scrollLeft=scrollLeft;tableWrap.scrollTop=scrollTop;if(detailKey?.[0]===r.id){const row=m.rows.find(x=>x.id===detailKey[1]),i=r.questions.findIndex(x=>x.question.id===detailKey[2]);if(row&&i>=0)selectedCell(row,row.cells[i],r.questions[i]);}
}
picker.onchange=()=>{chosen=picker.value;paint();};
async function load(){try{records=(await transaction('readonly',s=>s.getAll())).sort((a,b)=>b.createdAt-a.createdAt);paint();}catch{status.textContent='Local report storage is unavailable. Download a CSV before closing class.';}}
function live(){return state.mode==='live'&&state.room&&state.teacherToken&&state.question;}
async function snapshot(){
 if(!live())return true;if(inFlight)return inFlight;
 const room=state.room,token=state.teacherToken,backend=state.backend||window.MINI_WHITEBOARD_WORKER_URL;
 inFlight=(async()=>{try{
 const response=await fetch(backend+'/api/export-session?view=responses&code='+encodeURIComponent(room),{headers:{Authorization:'Bearer '+token},cache:'no-store',...(typeof AbortSignal.timeout==='function'?{signal:AbortSignal.timeout(12000)}:{})}),data=await response.json();
 if(!response.ok||!data.ok||data.report?.format!=='mini-whiteboard-responses')throw Error(data.error||'Report could not be retrieved.');
 const r=data.report;r.id=r.room+':'+r.createdAt;
 if(state.room===room&&state.teacherToken===token||!state.room){if(current?.id!==r.id)chosen='';current=r;paint();}
 if(r.questions.length){await transaction('readwrite',s=>s.put(r));records=[r,...records.filter(x=>x.id!==r.id)].sort((a,b)=>b.createdAt-a.createdAt);}
 retry.hidden=true;status.textContent='Responses saved on this device · '+new Date(r.exportedAt).toLocaleTimeString('en-SG');
 paint();return true;
 }catch(e){retry.hidden=!live();status.textContent='Could not save latest responses. '+(current?'Last saved copy may be incomplete. ':'')+'Retry or download before closing.';return false;}finally{inFlight=null;}})();return inFlight;
}
function schedule(){dirty=true;if(timer||closing)return;timer=setTimeout(async()=>{timer=0;dirty=false;await snapshot();if(dirty)schedule();},1500);}
async function beforeClose(action){
 if(closing)return false;closing=true;clearTimeout(timer);timer=0;const room=state.room,token=state.teacherToken;
 try{if(inFlight)await inFlight;const ok=await snapshot();if(!ok){toast('Responses not saved. Open Results to retry or download your latest report.');return false;}if(state.room!==room||state.teacherToken!==token)return false;action();return true;}finally{closing=false;}
}
window.MWResponseReports={beforeClose,hasReport:()=>!!current};
const prior=handle;handle=function(message){prior(message);if(message.type==='roomEnded'){clearTimeout(timer);timer=0;retry.hidden=true;paint();return;}
 if(message.type==='welcome'&&message.role==='teacher'){if(current?.room!==state.room){current=null;chosen='';paint();}lastSignature.clear();schedule();}
 if(['question','markSaved','classResults','feedbackSettings'].includes(message.type))schedule();
 if(message.type==='status'&&message.pupil){const p=message.pupil;const sig=JSON.stringify([p.id,p.name,p.answer,p.correct,p.parts,p.attempts]);if(sig!==lastSignature.get(p.id)){lastSignature.set(p.id,sig);schedule();}}
};
const oldClose=$('closeRoom').onclick;$('closeRoom').onclick=()=>{if(state.mode==='live'&&state.question)beforeClose(()=>{oldClose();paint();});else oldClose();};
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&live())snapshot();});
setInterval(()=>{if(live()&&!closing)snapshot();},20000);
$('mwStepButton3').addEventListener('click',()=>{if(live())snapshot();else paint();});
load();paint();
})();

