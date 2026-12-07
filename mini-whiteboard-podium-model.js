/* Correctness-only lesson scoring. Repeated questions never add extra points. */
(()=>{
'use strict';
function hash(value){let h=2166136261;for(let i=0;i<value.length;i++)h=Math.imul(h^value.charCodeAt(i),16777619);return (h>>>0).toString(16);}
function plan(lesson,lessonId,index){
 const keys=lesson.questions.map((q,i)=>'q'+(i+1)+'-'+hash(JSON.stringify(q)));
 return {id:String(lessonId||'draft-'+hash(JSON.stringify(lesson))).slice(0,100),revision:hash(JSON.stringify(lesson)),title:String(lesson.title||'Class lesson').slice(0,100),keys,key:keys[index]};
}
function validPlan(value){return value&&/^[a-zA-Z0-9_-]{1,100}$/.test(value.id||'')&&/^[a-zA-Z0-9_-]{1,80}$/.test(value.revision||'')&&Array.isArray(value.keys)&&value.keys.length>0&&value.keys.length<=100&&new Set(value.keys).size===value.keys.length&&value.keys.every(key=>/^q[1-9]\d{0,2}-[a-f0-9]{1,8}$/.test(key))&&value.keys.includes(value.key);}
function rank(run,pupils){
 const rows=pupils.map(p=>({name:String(p.name||'Pupil').slice(0,24),score:run.keys.reduce((n,key)=>n+(run.results[key]?.[p.id]===true?1:Number(run.results[key]?.[p.id])||0),0)})).sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name));
 let previous=null,place=0;const groups=[];
 for(const [index,p]of rows.entries()){
  if(p.score!==previous){place=index+1;previous=p.score;}
  if(place>3)break;
  let group=groups.find(g=>g.place===place);if(!group){group={place,score:p.score,players:[]};groups.push(group);}group.players.push({name:p.name,score:p.score});
 }
 return {runId:run.id,title:run.title,total:run.points?Object.values(run.points).reduce((n,v)=>n+v,0):run.keys.length,finishedQuestions:Object.keys(run.results).length,lessonQuestions:run.keys.length,complete:Object.keys(run.results).length===run.keys.length||run.stopped===true,participants:rows.length,groups,rule:'One point per correct answer part. Repeated questions add no points. Ties share a place.'};
}
globalThis.MWPodiumModel=Object.freeze({hash,plan,validPlan,rank});
})();

