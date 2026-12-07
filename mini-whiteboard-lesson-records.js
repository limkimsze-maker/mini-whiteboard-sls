/* Named lessons contain authoring data only; classroom sessions stay separate. */
(()=>{
'use strict';
const model=globalThis.MWQuestionModel;
function lesson(input){
 if(!input||!Array.isArray(input.questions)||input.questions.length<1||input.questions.length>100)throw Error('A lesson needs 1–100 questions.');
 return {title:String(input.title||'').trim().slice(0,100),questions:input.questions.map(q=>model.forExport(q))};
}
function meaningful(input){return input.questions.some(q=>q.prompt||q.image||q.answerKey||(q.options||[]).some(Boolean));}
function fingerprint(input){return JSON.stringify(lesson(input));}
function record(input,{id=crypto.randomUUID(),draft=false,createdAt=Date.now()}={}){
 const content=lesson(input);if(!content.title)throw Error('Give your lesson a name.');if(!meaningful(content))throw Error('Add a question or picture before saving a lesson.');
 const result={format:'mini-whiteboard-saved-lesson',version:1,id,title:content.title,questions:content.questions,draft:!!draft,createdAt,updatedAt:Date.now()};
 if(JSON.stringify(result).length>25*1024*1024)throw Error('This lesson is larger than 25 MB. Split it into smaller lessons.');
 return result;
}
function summary(input){const content=lesson(input);return {total:content.questions.length,ready:content.questions.filter(q=>model.ready(q)).length,pictures:content.questions.filter(q=>q.image).length};}
globalThis.MWLessonRecords=Object.freeze({lesson,record,meaningful,fingerprint,summary});
})();

