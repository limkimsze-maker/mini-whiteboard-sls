/* The question author's data model. No classroom sessions or credentials. */
(()=>{
'use strict';
const text=(value,n)=>String(value??'').trim().slice(0,n);
function requiresWhiteboard(q){return !!(q?.manualMarking||q?.partB?.manualMarking||q?.workspace);}
function normalize(input,preserveId=false){
 if(!input||typeof input!=='object'||Array.isArray(input))throw Error('This question cannot be read.');
 const type=['blank','mcq','tf'].includes(input.type)?input.type:'blank',image=typeof input.image==='string'?input.image:'';
 if(image&&(image.length>1400000||!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(image)))throw Error('Choose a smaller PNG, JPG or WebP question image.');
 const q={id:preserveId&&/^[a-zA-Z0-9_-]{1,80}$/.test(input.id||'')?input.id:crypto.randomUUID(),title:text(input.title,100),prompt:text(input.prompt,1200),image,type,answerKey:text(input.answerKey,160),options:type==='mcq'?(Array.isArray(input.options)?input.options:[]).slice(0,4).map(value=>text(value,120)):[],minutes:Math.max(0,Math.min(60,Number(input.minutes??3)||0)),visibility:['both','projector','student'].includes(input.visibility)?input.visibility:'both',feedbackMode:input.feedbackMode==='instant'?'instant':'hold'};
 if(input.lessonTimerSet===true)q.lessonTimerSet=true;q.manualMarking=input.manualMarking===true;q.screenMode=input.screenMode==='devices'?'devices':'projector';if(input.partB)q.partB=globalThis.MWAnswerModel.part(input.partB);
 if(q.type==='mcq')q.answerKey=q.answerKey.toUpperCase();if(q.type==='tf')q.answerKey=q.answerKey.toLowerCase();
 if(input.workspace?.kind==='equalSharing'&&Number.isInteger(input.workspace.counterCount)&&input.workspace.counterCount>=1&&input.workspace.counterCount<=30)q.workspace={kind:'equalSharing',counterCount:input.workspace.counterCount};
 q.whiteboardEnabled=input.whiteboardEnabled!==false||requiresWhiteboard(q);
 if(input.misconceptions&&typeof input.misconceptions==='object'&&!Array.isArray(input.misconceptions))q.misconceptions=Object.fromEntries(Object.entries(input.misconceptions).filter(([key])=>/^[A-D]$/.test(key)).map(([key,value])=>[key,text(value,100)]));
 return q;
}
function create(type='mcq'){return normalize({type,prompt:'',options:type==='mcq'?['','','','']:[],answerKey:'',feedbackMode:'hold'});}
function issues(q){
 if(!q)return ['Add a question to begin.'];const errors=[];
 if(!q.prompt.trim()&&!q.image)errors.push('Add your question or a picture.');
 if(!q.manualMarking&&q.type==='mcq'){
  if(q.options.length<2||q.options.length>4||q.options.some(value=>!value.trim()))errors.push('Fill in each answer, or remove unused choices.');
  if(!/^[A-D]$/.test(q.answerKey)||!q.options[q.answerKey.charCodeAt(0)-65])errors.push('Click the tick beside the correct answer.');
 }else if(!q.manualMarking&&q.type==='tf'){if(!['true','false'].includes(q.answerKey))errors.push('Choose True or False as the correct answer.');}
 else if(!q.manualMarking&&!q.answerKey.trim())errors.push('Enter the correct answer.');
 if(q.partB)errors.push(...globalThis.MWAnswerModel.issues(q.partB).map(v=>'Part B: '+v));
 if(q.workspace&&q.visibility==='projector')errors.push('Show this counter activity on pupil screens.');
 return errors;
}
function ready(q){return issues(q).length===0;}
function changeType(question,type){
 if(question.type===type)return question;
 let answer=question.answerKey;
 if(question.type==='mcq')answer=question.options[question.answerKey.charCodeAt(0)-65]||'';
 const q={...question,type,options:type==='mcq'?['','','','']:[],answerKey:type==='blank'?answer:type==='tf'&&['true','false'].includes(answer.toLowerCase())?answer.toLowerCase():''};
 delete q.misconceptions;return normalize(q,true);
}
function removeChoice(question,index){
 if(question.options.length<=2)return question;
 const q=normalize(question,true),correct=q.answerKey.charCodeAt(0)-65;q.options.splice(index,1);
 q.answerKey=correct===index?'':correct>index?String.fromCharCode(64+correct):q.answerKey;
 return q;
}
function duplicate(q){return normalize({...q,id:''});}
function move(list,id,direction){const out=list.slice(),index=out.findIndex(q=>q.id===id),target=index+direction;if(index<0||target<0||target>=out.length)return out;[out[index],out[target]]=[out[target],out[index]];return out;}
function cycle(list,id,offset=1){if(!list.length)return null;const index=Math.max(0,list.findIndex(q=>q.id===id)),step=Number.isInteger(offset)?offset:0;return list[((index+step)%list.length+list.length)%list.length].id;}
function forExport(question){const {id,...q}=normalize(question);return q;}
globalThis.MWQuestionModel=Object.freeze({normalize,create,issues,ready,requiresWhiteboard,changeType,removeChoice,duplicate,move,cycle,forExport});
})();

