/* Part definitions and scoring shared by authoring, marking and the server. */
(()=>{'use strict';
const text=(value,n=160)=>String(value??'').trim().slice(0,n);
function part(input={}){const type=['blank','mcq','tf'].includes(input.type)?input.type:'blank';return {type,options:type==='mcq'?(Array.isArray(input.options)?input.options:[]).slice(0,4).map(v=>text(v,120)):[],answerKey:text(input.answerKey),manualMarking:input.manualMarking===true};}
function parts(q){return [part(q),...(q.partB?[part(q.partB)]:[])];}
function issues(p){if(p.manualMarking)return [];if(p.type==='mcq'&&(p.options.length<2||p.options.some(v=>!v)||!p.options[p.answerKey.toUpperCase().charCodeAt(0)-65]))return ['Fill the choices and choose a correct answer.'];if(p.type==='tf'&&!['true','false'].includes(p.answerKey.toLowerCase()))return ['Choose True or False.'];return p.answerKey?[]:['Enter the correct answer or choose teacher marking.'];}
function assess(q,values,compare){return parts(q).map((p,i)=>({value:text(values[i]),correct:p.manualMarking?null:compare(text(values[i]),p.answerKey,p.type),manual:p.manualMarking}));}
function overall(list){return list.some(p=>p.correct===null)?null:list.every(p=>p.correct===true);}
function points(response){if(Array.isArray(response?.parts))return response.parts.filter(p=>p.correct===true).length;return response?.correct===true?1:0;}
function publicPart(p){return {type:p.type,options:p.options,manualMarking:p.manualMarking===true};}
function display(p){if(!p.answerKey)return 'Teacher checks the working';if(p.type==='mcq'){const key=p.answerKey.toUpperCase();return key+'. '+(p.options[key.charCodeAt(0)-65]||'');}if(p.type==='tf')return p.answerKey.toLowerCase()==='true'?'True':'False';return p.answerKey.split('|').join(' or ');}
function responseType(p){return p.manualMarking?'Whiteboard writing':p.type==='mcq'?'Multiple choice (MCQ)':p.type==='tf'?'True or false':'Fill in the blank / short answer';}
function responseDisplay(p,value){if(p.manualMarking)return 'Whiteboard writing';const v=text(value);if(!v)return 'Not submitted';if(p.type==='mcq'){const key=v.toUpperCase();const choice=p.options[key.charCodeAt(0)-65];return /^[A-D]$/.test(key)&&choice?key+'. '+choice:v;}if(p.type==='tf')return v.toLowerCase()==='true'?'True':v.toLowerCase()==='false'?'False':v;return v;}
function responseSummary(q,r){const definitions=parts(q);return definitions.map((p,i)=>(definitions.length>1?'Part '+(i?'B':'A')+': ':'')+responseDisplay(p,r?.parts?.[i]?.value??r?.values?.[i]??(i===0?r?.value??r?.answer:''))).join(' · ');}
globalThis.MWAnswerModel=Object.freeze({part,parts,issues,assess,overall,points,publicPart,display,responseType,responseDisplay,responseSummary});})();

