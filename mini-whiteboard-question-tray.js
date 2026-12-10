/* Visual question studio. Questions autosave on this device; only a launched
   question is sent to the live classroom. The existing tray format still imports. */
(()=>{
'use strict';
const params=new URLSearchParams(location.search);
if(params.get('mode')==='projector'||params.has('pupil')||location.pathname.endsWith('-pupil.html'))return;
const $=id=>document.getElementById(id),model=window.MWQuestionModel,MAX=100;
let lessonMinutes=3;let questions=[],selected='',busy=false,loaded=false,saveTimer=0,selectedView='prepare',bridging=false,lastDeleted=null,lessonName='My mathematics quiz',previousLesson=null,launchReference=null,pendingPrepared='',pendingLaunchTimer=0,startingClass=false,editorLaunchRequested=false;
const current=()=>questions.find(q=>q.id===selected);
const legacyEditor=$('launchQuestion').closest('.card');legacyEditor.hidden=true;
const studio=document.createElement('section');studio.id='mwQuestionTray';studio.className='mw-studio';
studio.innerHTML=`
 <header class="mw-studio-head">
  <div><div class="mw-kicker">Create · preview · teach</div><h2>Prepare your lesson</h2><p>One lesson, many questions. Add them here, then launch any question in class.</p></div>
  <div class="mw-studio-actions"><button id="mwPasteQuestion" type="button" class="mw-main">Paste question image</button><button id="mwUploadQuestions" type="button">Import questions</button><button id="mwExportPrepared" type="button">Download lesson</button><button id="mwStudioView" type="button" class="mw-main">Done · teach live</button></div>
 </header>
 <input id="mwQuestionFiles" type="file" multiple hidden accept="image/png,image/jpeg,image/webp,.pdf,application/pdf,.json,application/json">
 <div id="mwStudioBody" class="mw-studio-body">
  <aside class="mw-studio-sidebar" aria-label="Lesson question list">
   <label for="mwLessonName">Lesson title</label><input id="mwLessonName" maxlength="100" value="My mathematics quiz">
   <div class="mw-list-head"><strong id="mwTrayCount">Your questions</strong><button id="mwUndoDelete" type="button" hidden>Undo delete</button></div>
   <div id="mwTrayList" class="mw-slide-list"></div>
   <button id="mwNewPrepared" class="mw-add-question" type="button">＋ Add question</button>
   <p class="mw-device-note">Changes are kept as a draft. Use Save lesson when you finish preparing.</p>
  </aside>
  <main class="mw-question-editor">
   <div class="mw-editor-top"><div><span id="mwQuestionNumber" class="mw-question-number">Question 1</span><span id="mwReadyBadge" class="mw-ready-badge">Draft</span></div><div class="mw-inline-actions"><button id="mwDuplicateQuestion" type="button">Duplicate</button><button id="mwPreviewQuestion" type="button">Pupil preview</button></div></div>
   <div id="mwEditorEmpty" hidden><h3>Your next great question starts here.</h3><p>Choose Add question to begin.</p></div>
   <div id="mwEditorFields">
    <div class="mw-type-tabs" role="group" aria-label="Question type"><button type="button" data-mw-type="mcq">▦ Multiple choice</button><button type="button" data-mw-type="tf">◐ True or false</button><button type="button" data-mw-type="blank">✎ Short answer</button></div>
    <label class="mw-sr-only" for="mwPrompt">Question text</label><textarea id="mwPrompt" class="mw-question-prompt" maxlength="1200" placeholder="Type your question here…"></textarea>
    <div id="mwImageArea" class="mw-image-area" tabindex="0" aria-label="Question image. Paste a snip with Control V or Command V."><div id="mwImageEmpty"><span aria-hidden="true">▧</span><strong>Snip a question. Paste it here.</strong><p>Windows: Win + Shift + S, then Ctrl + V here.<br>Mac: Control + Shift + Command + 4, then Command + V here.</p></div><img id="mwQuestionImage" alt="Question image" hidden><p class="mw-paste-note">Paste anywhere in this editor. If this question already has an image, your snip becomes a new question.</p><p id="mwPasteStatus" role="status" aria-live="polite"></p><div class="mw-image-actions"><button id="mwAddImage" type="button">Add image</button><button id="mwCropImage" type="button" hidden>Crop image</button><button id="mwRemoveImage" type="button" hidden>Remove image</button></div></div>
    <input id="mwImageFile" type="file" accept="image/png,image/jpeg,image/webp" hidden>
    <div class="mw-answer-heading"><h3 id="mwAnswerHeading">Answer</h3><p id="mwAnswerHint">Type the choices, then tick the correct answer.</p></div>
    <label class="mw-mark-choice"><input type="checkbox" id="mwManualMark"> Teacher checks this answer (e.g. handwriting)</label><div id="mwAnswerCards" class="mw-answer-cards"></div>
    <button id="mwAddChoice" type="button" class="mw-add-choice">＋ Add an answer</button>
    <label class="mw-mark-choice"><input type="checkbox" id="mwHasPartB"> This question has Part A and Part B</label><section id="mwPartBEditor" class="mw-part-editor" hidden><h3>Part B answer</h3><label>Answer type<select id="mwPartBType"><option value="blank">Short answer</option><option value="mcq">Multiple choice</option><option value="tf">True or false</option></select></label><label class="mw-mark-choice"><input id="mwPartBManual" type="checkbox"> Teacher checks Part B</label><div id="mwPartBAnswers"></div></section><div class="mw-question-settings"><label for="mwQuestionTimer">Lesson timer<select id="mwQuestionTimer"><option value="0">No time limit</option><option value="0.5">30 seconds</option><option value="1">1 minute</option><option value="2">2 minutes</option><option value="3">3 minutes</option><option value="5">5 minutes</option><option value="10">10 minutes</option><option value="15">15 minutes</option><option value="30">30 minutes</option><option value="60">60 minutes</option></select></label><label for="mwFeedbackMode">Reveal answers<select id="mwFeedbackMode"><option value="hold">When I reveal them</option><option value="instant">After each submission</option></select></label><label>Results and lesson presentation<select id="mwScreenMode"><option value="projector">Projector (more room for pupils)</option><option value="devices">Projector and pupil devices</option></select></label><label for="mwQuestionVisibility">Show question on<select id="mwQuestionVisibility"><option value="both">All screens</option><option value="student">Pupil devices</option><option value="projector">Projector only</option></select></label></div>
    <div class="mw-studio-footer"><p id="mwValidation" role="status"></p><div class="mw-inline-actions"><button id="mwSavePrepared" type="button">Add question</button></div></div>
   </div>
  </main>
 </div>
 <div class="mw-studio-bottom"><span id="mwTrayStatus" role="status" aria-live="polite">Opening your question studio…</span><span id="mwReadySummary"></span></div>
`;
$('teacherView').querySelector('.layout').before(studio);
const liveCard=document.createElement('section');liveCard.className='card mw-live-lesson';
liveCard.innerHTML='<div class="cardhead"><div><h2>Question Editor</h2><p id="mwLiveLessonName" class="mw-editor-lesson-name">Your lesson</p><p id="mwLiveLessonCount"></p></div><button id="mwEditQuestions" type="button">Add question</button></div><p class="mw-overview-help">Tap any question to edit it, then choose Launch this question when ready.</p><div id="mwQuestionOverview" class="mw-question-overview" role="group" aria-label="All questions in your lesson"></div><div class="mw-question-selection"><div><small>Selected question</small><p id="mwLiveQuestionText">Prepare your questions, then start a class.</p><small id="mwLivePosition" role="status" aria-live="polite"></small></div><div class="mw-overview-controls"><button id="mwPreviousPrepared" type="button">Back</button><button id="mwLiveLaunch" type="button" class="primary">Launch selected question</button><button id="mwNextPrepared" type="button">Next</button></div></div>';
legacyEditor.before(liveCard);
const overviewStyle=document.createElement('link');overviewStyle.rel='stylesheet';overviewStyle.href='./mini-whiteboard-question-overview.css?v=20261205editor';document.head.append(overviewStyle);
const say=message=>{if($('mwTrayStatus').textContent!==message)$('mwTrayStatus').textContent=message;};
const style=document.createElement('style');style.textContent=`
 .mw-studio{margin:0 0 24px;background:#fff;border:1px solid #cadce8;border-radius:22px;overflow:hidden;box-shadow:0 9px 30px #143c5910;color:#17324d}.mw-studio *{box-sizing:border-box}.mw-studio button{font-size:14px;min-height:42px;box-shadow:none;letter-spacing:0}.mw-studio button:focus-visible,.mw-studio input:focus-visible,.mw-studio textarea:focus-visible,.mw-studio select:focus-visible{outline:3px solid #e6aa31;outline-offset:3px}.mw-studio button:disabled{cursor:not-allowed}
 .mw-studio-head{display:flex;justify-content:space-between;align-items:center;gap:20px;padding:23px 27px;background:#fff;border-bottom:1px solid #dce5ed}.mw-kicker{font-size:12px;font-weight:800;color:#3465a0;letter-spacing:.1em;text-transform:uppercase}.mw-studio-head h2{font-size:27px;margin:5px 0;color:#183f62}.mw-studio-head p{margin:0;font-size:15px;color:#587186}.mw-studio-actions,.mw-inline-actions{display:flex;align-items:center;gap:9px;flex-wrap:wrap}.mw-studio .mw-main{background:#265c91;color:white;border-color:#265c91;font-weight:800}.mw-studio .mw-main:hover:not(:disabled){background:#174574;color:white}.mw-studio-body{display:grid;grid-template-columns:260px minmax(0,1fr);min-height:650px}
 .mw-studio-sidebar{background:#f1f5fa;border-right:1px solid #d5e1ed;padding:20px 16px;min-width:0}.mw-studio-sidebar label{display:block;font-size:14px;color:#375d7e;margin-bottom:7px}.mw-studio-sidebar>input{background:#fff;font-size:16px;font-weight:750}.mw-list-head{display:flex;justify-content:space-between;align-items:center;gap:6px;margin:21px 0 11px;font-size:14px}.mw-list-head button{min-height:30px;padding:4px;font-size:12px}.mw-slide-list{display:grid;gap:10px;max-height:515px;overflow:auto;padding:3px 4px 6px}.mw-slide{background:#fff;border:2px solid #d3dfeb;border-radius:13px;overflow:hidden}.mw-slide[data-selected=true]{border-color:#286aa4;box-shadow:0 0 0 2px #d1e5f5}.mw-slide-pick{border:0!important;display:grid;grid-template-columns:38px 1fr;gap:8px;align-items:start;text-align:left;width:100%;padding:11px!important;background:transparent!important;color:#17324d!important;border-radius:0!important}.mw-slide-number{display:grid;place-items:center;width:32px;height:32px;border-radius:9px;background:#e7f0fa;color:#2c6091;font-size:16px;font-weight:850}.mw-slide-title{display:block;font-size:14px;line-height:1.35;overflow-wrap:anywhere}.mw-slide-detail{display:block;font-size:12px;color:#5b7387;margin-top:5px;font-weight:500}.mw-slide-image{width:100%;height:72px;object-fit:contain;background:#f9fbfd;display:block;padding:5px}.mw-slide-tools{display:flex;justify-content:flex-end;gap:3px;border-top:1px solid #e5edf3;padding:3px 8px}.mw-slide-tools button{min-height:29px!important;font-size:13px;padding:2px 8px;border:0;background:transparent}.mw-slide-tools .mw-delete{color:#a13c4f;margin-left:auto}.mw-add-question{margin-top:12px;width:100%;border:1px dashed #6a92b6!important;background:#fff;color:#285f8c}.mw-device-note{font-size:12px!important;line-height:1.55;color:#526d83;margin:13px 3px 0!important}
 .mw-question-editor{padding:23px 29px 20px;min-width:0;background:#fbfcfe}.mw-editor-top{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:20px}.mw-question-number{font-size:18px;font-weight:800;color:#264f75}.mw-ready-badge{display:inline-block;font-size:12px;font-weight:800;padding:5px 9px;border-radius:20px;background:#fff0d7;color:#885b14;margin-left:10px}.mw-ready-badge[data-ready=true]{background:#e2f5e9;color:#286b45}.mw-type-tabs{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px}.mw-type-tabs button{background:#fff;color:#3c5872;border:1px solid #c7d9e8;font-size:14px}.mw-type-tabs button[aria-pressed=true]{background:#e3f0fb;color:#205584;border:2px solid #3977aa}.mw-question-prompt{font-size:clamp(19px,2vw,25px)!important;font-weight:750;line-height:1.45;min-height:110px;resize:vertical;text-align:center;padding:19px!important;border:2px solid #cbdce9!important;border-radius:16px!important;color:#183e5c!important;background:white}.mw-question-prompt::placeholder{color:#708699;font-weight:600}
 .mw-image-area{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;margin:16px 0 23px;border:2px dashed #bacddd;border-radius:16px;padding:18px;background:#f0f6fb;min-height:165px}.mw-image-area[data-drag=true]{background:#dfeefa;border-color:#397bb1}.mw-image-area>img{width:100%;max-height:265px;object-fit:contain;border-radius:10px;margin:0 0 12px}.mw-image-area>div#mwImageEmpty{text-align:center}.mw-image-area #mwImageEmpty>span{font-size:30px;color:#5787af;display:block;margin-bottom:6px}.mw-image-area strong{font-size:16px}.mw-image-area p{margin:6px 0 14px;font-size:14px;color:#58748a}.mw-image-actions{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}.mw-image-actions button{min-height:36px;font-size:13px;background:#fff}.mw-answer-heading{display:flex;align-items:baseline;justify-content:space-between;gap:15px;flex-wrap:wrap;margin-bottom:12px}.mw-answer-heading h3{font-size:18px}.mw-answer-heading p{font-size:14px;color:#4f6b81;margin:0}.mw-answer-cards{display:grid;grid-template-columns:1fr 1fr;gap:12px}.mw-answer-card{--card:#c95064;position:relative;display:flex;align-items:center;gap:11px;background:var(--card);border:3px solid transparent;border-radius:14px;min-height:99px;padding:14px;color:white}.mw-answer-card[data-index="1"]{--card:#2d78a8}.mw-answer-card[data-index="2"]{--card:#9c681b}.mw-answer-card[data-index="3"]{--card:#397958}.mw-answer-card[data-correct=true]{border-color:#143c2a;box-shadow:0 0 0 2px #f1c957}.mw-answer-letter{font-size:18px;font-weight:850;min-width:20px}.mw-answer-card input{background:transparent!important;border:0!important;border-radius:0!important;padding:5px!important;color:white!important;font-size:18px!important;font-weight:650;min-width:0;box-shadow:none!important}.mw-answer-card input::placeholder{color:#ffffffd9;font-weight:500}.mw-answer-card input:focus{outline:2px solid #fff!important;outline-offset:3px}.mw-answer-card .mw-answer-tick{width:37px;height:37px;min-height:37px;flex:0 0 37px;border:2px solid #ffffffb8;background:#ffffff16;color:white;border-radius:50%;padding:0;font-size:21px}.mw-answer-card .mw-answer-tick[aria-pressed=true]{background:white;color:#286848;border-color:white}.mw-answer-card .mw-choice-remove{position:absolute;top:-10px;right:-7px;min-height:25px;width:25px;padding:0;background:#fff;border:1px solid #c5d7e1;border-radius:50%;color:#38596d;font-size:15px}.mw-add-choice{margin:10px 0 0;background:transparent!important;border:0!important;color:#356488}.mw-short-answer{grid-column:1/-1;background:#e8f5ee;border:2px solid #8ebca4;border-radius:14px;padding:18px}.mw-short-answer label{display:block;color:#2b6147;font-size:15px;margin-bottom:8px}.mw-short-answer input{font-size:22px!important;background:#fff!important}.mw-short-answer p{font-size:13px;margin:10px 0 0;color:#486c5a}.mw-tf-card{cursor:pointer;justify-content:space-between;font-size:22px;font-weight:800}.mw-question-settings{display:grid;grid-template-columns:repeat(3,1fr);gap:13px;margin:23px 0 18px;padding-top:19px;border-top:1px solid #dce6ee}.mw-question-settings label{display:grid;gap:7px;font-size:14px;color:#456681}.mw-question-settings select{background:white;font-size:14px!important;padding:10px!important}.mw-studio-footer{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap}.mw-studio-footer p{font-size:14px;color:#815819;max-width:440px;margin:0;line-height:1.5}.mw-studio-footer p[data-ready=true]{color:#2b7150}.mw-studio-bottom{padding:12px 22px;background:#eef4fa;border-top:1px solid #dce6ee;display:flex;justify-content:space-between;gap:15px;flex-wrap:wrap;font-size:13px;color:#446780}.mw-live-lesson p{line-height:1.5;font-size:16px}.mw-live-lesson small{display:block;margin-top:10px;font-size:13px}.mw-sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
 .mw-whiteboard-setting{display:grid;gap:6px;margin:18px 0;color:#456681;font-size:14px}.mw-whiteboard-setting small{color:#526d83;font-size:13px}.mw-whiteboard-setting select{background:#fff;max-width:420px}.mw-dialog{width:min(900px,calc(100vw - 30px));border:0;border-radius:22px;padding:26px;color:#17324d;box-shadow:0 25px 90px #17324d55;background:#f8fbff}.mw-dialog::backdrop{background:#16304799}.mw-dialog .mw-dialog-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:20px}.mw-dialog h2{font-size:22px;margin:0}.mw-dialog .mw-preview-prompt{font-size:25px;font-weight:800;text-align:center;line-height:1.5}.mw-dialog .mw-preview-image{max-height:370px;width:100%;object-fit:contain;background:white;border-radius:12px;margin-bottom:20px}.mw-dialog .mw-preview-choice{border-radius:12px;padding:18px;background:#e5f0fb;font-size:19px;border:1px solid #afcbe0}.mw-dialog #mwCropCanvas{display:block;max-width:100%;height:auto;margin:0 auto;touch-action:none;border:1px solid #bdd0df;background:#fff}.mw-dialog .mw-crop-actions{margin-top:15px;display:flex;gap:10px;justify-content:flex-end}.mw-dialog p{font-size:15px;line-height:1.5}
 @media(max-width:1000px){.mw-studio-head{align-items:flex-start;flex-direction:column}.mw-studio-body{grid-template-columns:220px minmax(0,1fr)}.mw-question-editor{padding:20px}.mw-question-settings{grid-template-columns:1fr}.mw-answer-heading p{font-size:13px}.mw-answer-card{padding:12px;gap:6px}.mw-answer-card input{font-size:16px!important}}
 @media(max-width:700px){.mw-studio-head{padding:18px}.mw-studio-body{grid-template-columns:1fr}.mw-studio-sidebar{border-right:0;border-bottom:1px solid #d5e1ed;padding:15px}.mw-slide-list{display:flex;overflow-x:auto;max-height:200px;gap:10px}.mw-slide{min-width:195px;max-width:195px;flex-shrink:0}.mw-slide-image{height:50px}.mw-device-note{display:none}.mw-add-question{width:auto;min-width:170px}.mw-list-head{margin:13px 0 8px}.mw-studio-sidebar>input{max-width:100%}.mw-question-editor{padding:18px 14px}.mw-answer-cards{grid-template-columns:1fr}.mw-answer-card{min-height:80px}.mw-question-settings{grid-template-columns:1fr}.mw-studio-actions button{font-size:13px;padding:9px}.mw-editor-top{gap:9px}.mw-editor-top button{font-size:12px;padding:7px}.mw-studio-footer .mw-inline-actions{width:100%}.mw-studio-footer .mw-inline-actions button{flex:1}.mw-studio-head h2{font-size:24px}}
 #mwQuestionTray .mw-editor-footer-actions{display:flex;align-items:center;justify-content:flex-end;gap:10px;padding:16px 24px;background:#fff;border-top:1px solid #dce5ed}#mwQuestionTray .mw-editor-footer-actions .mw-draft-status{margin-right:auto}#mwQuestionTray .mw-editor-footer-actions button{min-height:44px;flex-shrink:0}@media(max-width:700px){#mwQuestionTray .mw-editor-footer-actions{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px;padding:15px 16px}#mwQuestionTray .mw-editor-footer-actions .mw-draft-status{grid-column:1/-1;margin:0;max-width:none}#mwQuestionTray .mw-editor-footer-actions button:not([hidden]){width:100%;white-space:normal}#mwQuestionTray .mw-editor-footer-actions [hidden]{display:none!important}}
 #mwQuestionTray .mw-editor-launch-actions{display:flex;align-items:center;justify-content:flex-end;gap:12px;flex-shrink:0}
 #mwQuestionTray .mw-editor-launch-actions button{min-width:0;white-space:normal}
 @media(max-width:700px){#mwQuestionTray .mw-editor-launch-actions{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.35fr);gap:8px;width:100%}#mwQuestionTray .mw-editor-launch-actions button{width:100%;min-height:50px;padding:9px 8px;font-size:clamp(13px,3.8vw,17px)}}
`;document.head.append(style);

const head=studio.querySelector('.mw-studio-head'),oldIntro=head.firstElementChild,titleWrap=document.createElement('div');titleWrap.className='mw-studio-title';const titleLabel=document.createElement('label');titleLabel.htmlFor='mwLessonName';titleLabel.textContent='Lesson name';titleWrap.append(titleLabel,$('mwLessonName'));oldIntro.replaceWith(titleWrap);studio.querySelector('.mw-studio-sidebar>label')?.remove();
const actions=head.querySelector('.mw-studio-actions'),back=document.createElement('button');back.id='mwBackToLessons';back.type='button';back.className='mw-editor-back';back.textContent='Back to Lesson';back.onclick=()=>{window.MWClassroomUI?.showClassroom();liveCard.scrollIntoView({behavior:'smooth',block:'start'});};
const syncStatus=document.createElement('span');syncStatus.id='mwDraftSyncStatus';syncStatus.className='mw-draft-status';syncStatus.setAttribute('role','status');syncStatus.setAttribute('aria-live','polite');syncStatus.textContent='Draft saved on this device';actions.prepend(syncStatus);actions.classList.add('mw-editor-footer-actions');studio.append(actions);
const insert=document.createElement('div');insert.className='mw-editor-insert';insert.append($('mwPasteQuestion'),$('mwUploadQuestions'));$('mwPrompt').before(insert);$('mwPasteQuestion').textContent='Paste image';$('mwUploadQuestions').textContent='Import PDF or images';$('mwExportPrepared').hidden=true;$('mwSavePrepared').hidden=true;
const options=document.createElement('details');options.className='mw-question-options';const optionsTitle=document.createElement('summary');optionsTitle.textContent='Question options';const settings=studio.querySelector('.mw-question-settings');settings.before(options);options.append(optionsTitle,settings);
$('mwFeedbackMode').closest('label').hidden=true;
const boardOptions='<option value="true">Working whiteboard (always available)</option>';
 const boardSetting=document.createElement('label');boardSetting.className='mw-whiteboard-setting';boardSetting.innerHTML='Pupil whiteboard<select id="mwQuestionWhiteboard">'+boardOptions+'</select><small id="mwWhiteboardHelp"></small>';options.before(boardSetting);$('mwQuestionWhiteboard').hidden=true;
 $('mwQuestionWhiteboard').onchange=event=>updateQuestion({whiteboardEnabled:event.target.value==='true'});
 const launchTimer=document.createElement('div');launchTimer.className='mw-launch-timer';
const projectorButton=document.createElement('button');projectorButton.id='mwLaunchProjector';projectorButton.type='button';projectorButton.textContent='Open projector';projectorButton.onclick=()=>{if(state.question)$('openProjector').click();else window.MWLessonDisplay?.prepareLaunch();};$('mwLiveLaunch').parentElement.append(projectorButton);
const projectionHelp=document.createElement('p');projectionHelp.className='mw-projector-launch-help';projectionHelp.textContent='Launch opens or updates the projector window with this question and its timer. Move that window to your extended display.';$('mwLiveLaunch').closest('.mw-question-selection').after(projectionHelp);
launchTimer.innerHTML='<label for="mwLaunchTimer">Lesson timer<select id="mwLaunchTimer" aria-describedby="mwLaunchTimerHelp"></select></label><p id="mwLaunchTimerHelp">Applies to every question in this lesson. Teach and explain before revealing answers.</p><label style="display:flex;align-items:center;gap:6px;font-size:13px"><input id="mwAutoReveal" type="checkbox"> Auto-reveal when all pupils submit</label>';
launchTimer.insertAdjacentHTML('beforeend','<label for="mwLaunchWhiteboard">Pupil whiteboard<select id="mwLaunchWhiteboard">'+boardOptions+'</select></label><p id="mwLaunchWhiteboardHelp"></p>');
 $('mwLiveLaunch').closest('.mw-question-selection').before(launchTimer);$('mwLaunchWhiteboard').closest('label').hidden=true;
 $('mwLaunchWhiteboard').onchange=event=>updateQuestion({whiteboardEnabled:event.target.value==='true'});
for(const option of $('mwQuestionTimer').options)$('mwLaunchTimer').add(option.cloneNode(true));
$('mwLaunchTimer').onchange=event=>{setLessonTimer(Number(event.target.value));};
function setLessonTimer(value){lessonMinutes=Math.max(0,Math.min(60,Number(value)||0));for(const q of questions){q.whiteboardEnabled=true;q.minutes=lessonMinutes;q.lessonTimerSet=true;}syncTimer($('mwQuestionTimer'),lessonMinutes);renderReadiness();scheduleSave();}
function initializeLessonTimer(){const saved=questions.find(q=>q.lessonTimerSet);lessonMinutes=saved?saved.minutes:3;for(const q of questions){q.whiteboardEnabled=true;q.minutes=lessonMinutes;q.lessonTimerSet=true;}}
function syncTimer(timer,minutes){
 timer.querySelector('[data-custom]')?.remove();if(![...timer.options].some(option=>Number(option.value)===minutes)){const option=new Option(minutes+' minutes',String(minutes));option.dataset.custom='true';timer.add(option);}timer.value=String(minutes);
}
const label=document.createElement('label');label.className='mw-question-label';label.textContent='Question name (optional)';const labelInput=document.createElement('input');labelInput.id='mwQuestionLabel';labelInput.maxLength=100;labelInput.placeholder='e.g. Comparing fractions';labelInput.oninput=event=>updateQuestion({title:event.target.value});label.append(labelInput);studio.querySelector('.mw-type-tabs').before(label);
const manualNote=document.createElement('p');manualNote.id='mwManualWritingNote';manualNote.className='mw-manual-note';manualNote.textContent='Pupils write on their working sheet. You inspect their work and mark the answer before revealing results.';manualNote.hidden=true;$('mwAnswerCards').before(manualNote);
$('mwImageEmpty').querySelector('strong').textContent='Paste a snip, drop an image, or choose Add image';studio.querySelector('.mw-paste-note').textContent='You can also paste with Ctrl + V (Mac: Command + V).';

// Launch the exact open question through the existing save/launch gate.
const editorLaunchBar=document.createElement('section');editorLaunchBar.className='mw-editor-launchbar';editorLaunchBar.setAttribute('aria-label','Question editor actions');editorLaunchBar.innerHTML='<div><strong id="mwEditorLaunchPosition"></strong><p id="mwEditorLaunchStatus" role="status"></p></div><div class="mw-editor-launch-actions"><button id="mwEditorLaunch" type="button" class="primary">Launch this question</button></div>';editorLaunchBar.querySelector('.mw-editor-launch-actions').prepend(back);studio.append(editorLaunchBar);
$('mwEditorLaunch').onclick=()=>{if($('mwLiveLaunch').disabled)return;editorLaunchRequested=true;$('mwLiveLaunch').click();};
function finishEditorLaunch(){if(!editorLaunchRequested)return;editorLaunchRequested=false;window.MWClassroomUI?.showClassroom();requestAnimationFrame(()=>$('mwMonitor')?.scrollIntoView({behavior:'smooth',block:'start'}));}

const dbReady=new Promise(resolve=>{
 if(!window.indexedDB){resolve(null);return;}
 try{const request=indexedDB.open('mini-whiteboard-prepared',1);request.onupgradeneeded=()=>request.result.createObjectStore('trays');request.onsuccess=()=>resolve(request.result);request.onerror=()=>resolve(null);request.onblocked=()=>resolve(null);}catch{resolve(null);}
});
function snapshot(){return questions.map(q=>model.normalize(q,true));}
async function saveNow(){
 clearTimeout(saveTimer);if(!loaded)return;
 const db=await dbReady;if(!db){say('Download your lesson to keep it. This browser cannot save lessons on this device.');return;}
 const copy=snapshot(),id=selected,title=lessonName;
 await new Promise(resolve=>{const tx=db.transaction('trays','readwrite'),store=tx.objectStore('trays');store.put(copy,'current');store.put(id,'selected');store.put(title,'lessonName');store.put(launchReference,'livePreparedReference');tx.oncomplete=()=>{say('Draft backed up on this device');resolve();};tx.onerror=()=>{say('Device storage is full. Download your lesson to keep a copy.');resolve();};});
}
function scheduleSave(){window.dispatchEvent(new Event('mwLessonDraftChanged'));say('Saving changes…');clearTimeout(saveTimer);saveTimer=setTimeout(saveNow,180);}
function updateQuestion(patch){const q=current();if(!q)return;Object.assign(q,patch);if(model.requiresWhiteboard(q))q.whiteboardEnabled=true;scheduleSave();renderSidebar();renderReadiness();}
function renderSidebar(){
 const list=$('mwTrayList'),top=list.scrollTop,left=list.scrollLeft;list.replaceChildren();
 $('mwTrayCount').textContent=questions.length+' question'+(questions.length===1?'':'s');$('mwUndoDelete').hidden=!lastDeleted;
 for(const [i,q]of questions.entries()){
  const item=document.createElement('div');item.className='mw-slide';item.dataset.selected=String(q.id===selected);item.dataset.questionId=q.id;
  const pick=document.createElement('button');pick.type='button';pick.className='mw-slide-pick';pick.setAttribute('aria-label','Edit question '+(i+1)+': '+(q.title||q.prompt||'Untitled question'));pick.setAttribute('aria-pressed',String(q.id===selected));
  const number=document.createElement('span');number.className='mw-slide-number';number.textContent=i+1;
  const description=document.createElement('span'),title=document.createElement('strong'),detail=document.createElement('span');title.className='mw-slide-title';title.textContent=(q.title||q.prompt||'Untitled question').slice(0,65);detail.className='mw-slide-detail';detail.textContent=({mcq:'Multiple choice',tf:'True or false',blank:'Short answer'})[q.type]+' · '+(model.ready(q)?'Ready':'Draft');description.append(title,detail);pick.append(number,description);pick.onclick=()=>select(q.id);item.append(pick);
  if(q.image){const image=new Image();image.src=q.image;image.alt='';image.className='mw-slide-image';item.append(image);}
  const tools=document.createElement('div');tools.className='mw-slide-tools';
  const remove=document.createElement('button');remove.className='mw-delete';remove.textContent='Delete';remove.setAttribute('aria-label','Delete question '+(i+1));remove.onclick=()=>{lastDeleted={q:structuredClone(q),index:i};questions=questions.filter(item=>item.id!==q.id);if(selected===q.id)selected=questions[Math.min(i,questions.length-1)]?.id||'';render();scheduleSave();};tools.append(remove);
  for(const [direction,label,symbol]of [[-1,'Move up','↑'],[1,'Move down','↓']]){const button=document.createElement('button');button.textContent=symbol;button.setAttribute('aria-label',label+' question '+(i+1));button.disabled=direction===-1?i===0:i===questions.length-1;button.onclick=()=>{questions=model.move(questions,q.id,direction);renderSidebar();renderReadiness();scheduleSave();};tools.append(button);}
  item.append(tools);list.append(item);
 }
 list.scrollTop=top;list.scrollLeft=left;
}
function renderOverview(){
 const root=$('mwQuestionOverview');if(root.firstChild?.nodeType===3)root.replaceChildren();const existing=new Map([...root.children].map(el=>[el.dataset.questionId,el]));
 for(const [index,q]of questions.entries()){
  let card=existing.get(q.id);
  if(!card){card=document.createElement('button');card.type='button';card.className='mw-overview-question';card.dataset.questionId=q.id;card.innerHTML='<span class="mw-overview-heading"><strong></strong><span class="mw-overview-flags"></span></span><span class="mw-overview-picture"></span><span class="mw-overview-title"></span><span class="mw-overview-type"></span>';card.onclick=()=>openQuestionEditor(q.id);}
  const ready=model.ready(q),picked=q.id===selected,live=launchReference?.preparedId===q.id&&launchReference?.serverId===state.question?.id;
  card.dataset.selected=String(picked);card.dataset.live=String(live);card.setAttribute('aria-pressed',String(picked));card.disabled=busy||startingClass||!!pendingPrepared;
  card.setAttribute('aria-label','Edit question '+(index+1)+': '+(q.title||q.prompt||'Picture question')+(picked?' · selected':'')+(live?' · live now':'')+(!ready?' · draft':''));
  card.querySelector('strong').textContent='Q'+(index+1);card.querySelector('.mw-overview-flags').textContent=live?'Live now':picked?'Selected':ready?'Ready':'Draft';
  const picture=card.querySelector('.mw-overview-picture');
  if(q.image){let image=picture.querySelector('img');if(!image){image=new Image();image.alt='';picture.replaceChildren(image);}if(image.getAttribute('src')!==q.image)image.src=q.image;picture.hidden=false;}
  else{picture.replaceChildren();picture.hidden=true;}
  card.querySelector('.mw-overview-title').textContent=q.title||q.prompt||'Untitled question';
  card.querySelector('.mw-overview-type').textContent=({mcq:'Multiple choice',tf:'True or false',blank:'Short answer'})[q.type]+(!ready?' · Draft':'');
  root.append(card);existing.delete(q.id);
 }
 for(const card of existing.values())card.remove();
 if(!questions.length)root.textContent='Add questions to your lesson to see them here.';
}
function selectOffset(offset){const id=model.cycle(questions,selected,offset);if(!id||busy)return false;select(id);return true;}
function renderReadiness(){
  const selectedQuestion=current(),required=true;if(selectedQuestion)selectedQuestion.whiteboardEnabled=true;
  for(const id of ['mwQuestionWhiteboard','mwLaunchWhiteboard']){const control=$(id);control.value=String(selectedQuestion?.whiteboardEnabled!==false);control.disabled=!selectedQuestion||required||busy||startingClass||!!pendingPrepared;}
  const boardHelp='Every pupil has a whiteboard for working, regardless of answer type.';for(const id of ['mwWhiteboardHelp','mwLaunchWhiteboardHelp'])if($(id).textContent!==boardHelp)$(id).textContent=boardHelp;
 syncTimer($('mwLaunchTimer'),lessonMinutes);$('mwLaunchTimer').disabled=!current()||busy||startingClass||!!pendingPrepared;
 const q=current(),errors=model.issues(q),isReady=!!q&&!errors.length,index=questions.findIndex(item=>item.id===selected);
 $('mwQuestionNumber').textContent=q?'Question '+(index+1):'Your questions';$('mwReadyBadge').textContent=isReady?'✓ Ready':'Draft';$('mwReadyBadge').dataset.ready=isReady;
 const guidance=isReady?'Ready to teach.':errors.join(' ');if($('mwValidation').textContent!==guidance)$('mwValidation').textContent=guidance;$('mwValidation').dataset.ready=isReady;
 $('mwEditorFields').inert=busy||startingClass;$('mwTrayList').inert=busy||startingClass;$('mwLessonName').disabled=busy;studio.setAttribute('aria-busy',String(busy));
 $('mwLiveLaunch').disabled=busy||startingClass||!!pendingPrepared||!isReady;$('mwEditorLaunch').disabled=$('mwLiveLaunch').disabled;$('mwEditorLaunch').textContent=startingClass?'Connecting your class…':pendingPrepared?'Launching question…':'Launch this question';$('mwEditorLaunchPosition').textContent=q?'Question '+(index+1)+' of '+questions.length:'Choose a question';$('mwEditorLaunchStatus').textContent=startingClass?'Starting your live class. Its PIN will appear when connected.':pendingPrepared?'Sending this question to your class…':isReady?'Ready to launch · Starts or reuses your live class.':errors.join(' ');$('mwLiveLaunch').textContent=startingClass?'Connecting your class…':pendingPrepared?'Launching question…':'Launch selected question';$('mwPreviewQuestion').disabled=!q;$('mwDuplicateQuestion').disabled=!q||busy||questions.length>=MAX;
 $('mwReadySummary').textContent=questions.filter(model.ready).length+' of '+questions.length+' ready to teach';$('mwExportPrepared').disabled=busy||!questions.length;$('mwSavePrepared').disabled=busy||!q;$('mwNewPrepared').disabled=busy||questions.length>=MAX;$('mwEditQuestions').disabled=busy||startingClass||!!pendingPrepared||!loaded||questions.length>=MAX;$('mwUploadQuestions').disabled=busy;
 $('mwNextPrepared').disabled=busy||!questions.length;$('mwPreviousPrepared').disabled=busy||!questions.length;
 $('mwLiveLessonName').textContent=lessonName||'Your lesson';$('mwLiveLessonCount').textContent=questions.length+' question'+(questions.length===1?'':'s')+' in this lesson · '+questions.filter(model.ready).length+' ready';
 $('mwPasteQuestion').disabled=busy||!loaded;
 $('mwLiveQuestionText').textContent=q?(q.title||q.prompt||'Picture question'):'Add questions in Question studio.';$('mwLivePosition').textContent=q?'Selected question '+(index+1)+' of '+questions.length+(isReady?' · Ready':' · Finish setting its answer'):'Your lesson is saved on this device.';
 renderOverview();
 document.querySelectorAll('#mwAnswerCards [data-answer-value]').forEach(button=>{const chosen=button.dataset.answerValue===q?.answerKey;button.setAttribute('aria-pressed',String(chosen));button.textContent=chosen?'✓':'○';button.closest('.mw-answer-card').dataset.correct=chosen;});
}
function renderImage(){const q=current(),has=!!q?.image;$('mwImageEmpty').hidden=has;$('mwQuestionImage').hidden=!has;$('mwCropImage').hidden=!has;$('mwRemoveImage').hidden=!has;$('mwAddImage').textContent=has?'Change image':'Add image';if(has)$('mwQuestionImage').src=q.image;else $('mwQuestionImage').removeAttribute('src');}
function renderAnswers(){
 renderExtraAnswers();
 const q=current(),root=$('mwAnswerCards');root.replaceChildren();if(!q)return;root.dataset.manual=String(q.manualMarking);$('mwManualWritingNote').hidden=!q.manualMarking;if(q.manualMarking){$('mwAddChoice').hidden=true;return;}
 $('mwAnswerHint').textContent=q.type==='mcq'?'Type the choices, then tick the correct answer.':q.type==='tf'?'Click the answer that is correct.':'Type the answer pupils should submit.';
 $('mwAddChoice').hidden=q.type!=='mcq'||q.options.length>=4;
 if(q.type==='blank'){
  const wrap=document.createElement('div');wrap.className='mw-short-answer';const label=document.createElement('label');label.htmlFor='mwShortAnswer';label.textContent=q.manualMarking?'Model answer (optional)':'Correct answer';const input=document.createElement('input');input.id='mwShortAnswer';input.value=q.answerKey;input.maxLength=160;input.placeholder='e.g. 24';input.oninput=()=>updateQuestion({answerKey:input.value});
  const tip=document.createElement('p');tip.textContent='Accept alternatives with |, for example: 12|twelve. Equivalent fractions are recognised.';wrap.append(label,input,tip);root.append(wrap);return;
 }
 const options=q.type==='tf'?['True','False']:q.options;
 options.forEach((value,index)=>{
  const card=document.createElement('div');card.className='mw-answer-card';card.dataset.index=index;card.dataset.correct=false;
  const letter=document.createElement('span');letter.className='mw-answer-letter';letter.textContent=q.type==='mcq'?String.fromCharCode(65+index):'';
  const tick=document.createElement('button');tick.type='button';tick.className='mw-answer-tick';tick.dataset.answerValue=q.type==='tf'?(index===0?'true':'false'):String.fromCharCode(65+index);tick.textContent='○';tick.setAttribute('aria-label','Mark '+(q.type==='tf'?value:'answer '+String.fromCharCode(65+index))+' as correct');tick.onclick=()=>updateQuestion({answerKey:tick.dataset.answerValue});
  if(q.type==='tf'){card.classList.add('mw-tf-card');const name=document.createElement('span');name.textContent=value;card.append(name,tick);card.addEventListener('click',event=>{if(!event.target.closest('button'))tick.click();});}
  else{const input=document.createElement('input');input.value=value;input.maxLength=120;input.placeholder='Type answer '+String.fromCharCode(65+index);input.setAttribute('aria-label','Answer '+String.fromCharCode(65+index));input.oninput=()=>{q.options[index]=input.value;updateQuestion({options:q.options});};card.append(letter,input,tick);
   if(q.options.length>2){const remove=document.createElement('button');remove.type='button';remove.className='mw-choice-remove';remove.textContent='×';remove.setAttribute('aria-label','Remove answer '+String.fromCharCode(65+index));remove.onclick=()=>{replaceCurrent(model.removeChoice(q,index));};card.append(remove);}
  }
  root.append(card);
 });
}
function renderExtraAnswers(){
 const q=current();if(!q)return;$('mwPartBEditor').hidden=!q.partB;$('mwHasPartB').checked=!!q.partB;$('mwManualMark').checked=q.manualMarking;$('mwAnswerHeading').textContent=q.partB?'Part A answer':'Answer';
 if(!q.partB)return;const p=q.partB,root=$('mwPartBAnswers');root.replaceChildren();$('mwPartBType').value=p.type;$('mwPartBManual').checked=p.manualMarking;
 if(p.type==='mcq')for(let i=0;i<4;i++){const row=document.createElement('label');row.textContent='Choice '+String.fromCharCode(65+i);const input=document.createElement('input');input.value=p.options[i]||'';input.maxLength=120;input.oninput=()=>{p.options[i]=input.value;updateQuestion({partB:p});};row.append(input);root.append(row);}
 const label=document.createElement('label');label.textContent=p.manualMarking?'Model answer (optional)':'Correct answer';
 const input=document.createElement(p.type==='blank'?'input':'select');input.id='mwPartBKey';input.setAttribute('aria-label','Part B correct answer');
 if(p.type!=='blank')for(const [value,text]of [['','Choose the correct answer'],...(p.type==='tf'?[['true','True'],['false','False']]:['A','B','C','D'].map(v=>[v,v]))])input.append(new Option(text,value));
 input.value=p.answerKey;input.maxLength=160;input.addEventListener(p.type==='blank'?'input':'change',()=>{p.answerKey=input.value;updateQuestion({partB:p});});label.append(input);root.append(label);
}
$('mwHasPartB').onchange=event=>{const q=current();if(!q)return;if(event.target.checked)q.partB=window.MWAnswerModel.part({type:'blank'});else delete q.partB;render();scheduleSave();};
$('mwManualMark').onchange=event=>{updateQuestion({manualMarking:event.target.checked,feedbackMode:event.target.checked?'hold':current().feedbackMode});renderEditor();};
$('mwPartBManual').onchange=event=>{const q=current();q.partB.manualMarking=event.target.checked;if(event.target.checked)q.feedbackMode='hold';renderEditor();scheduleSave();};
$('mwPartBType').onchange=event=>{const q=current();q.partB=window.MWAnswerModel.part({type:event.target.value,options:event.target.value==='mcq'?['','','','']:[],manualMarking:q.partB.manualMarking});renderExtraAnswers();renderReadiness();scheduleSave();};
$('mwScreenMode').onchange=event=>updateQuestion({screenMode:event.target.value});
function renderEditor(){
 const q=current();$('mwEditorEmpty').hidden=!!q;$('mwEditorFields').hidden=!q;if(!q)return;
 document.querySelectorAll('[data-mw-type]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.mwType===q.type)));
 $('mwManualMark').checked=q.manualMarking;$('mwQuestionLabel').value=q.title;$('mwScreenMode').value=q.screenMode||'projector';$('mwHasPartB').checked=!!q.partB;$('mwAnswerHeading').textContent=q.partB?'Part A answer':'Answer';
 $('mwPrompt').value=q.prompt;$('mwFeedbackMode').value=q.feedbackMode;$('mwQuestionVisibility').value=q.visibility;
 syncTimer($('mwQuestionTimer'),lessonMinutes);
 renderImage();renderAnswers();renderReadiness();
}
function render(){for(const q of questions){q.whiteboardEnabled=true;q.minutes=lessonMinutes;q.lessonTimerSet=true;}renderSidebar();renderEditor();renderReadiness();}
function select(id){const changed=selected!==id;selected=id;render();if(changed){const editor=studio.querySelector('.mw-question-editor');if(editor)editor.scrollTop=0;}scheduleSave();window.dispatchEvent(new Event('mwQuestionSelected'));}
function replaceCurrent(q){const index=questions.findIndex(item=>item.id===selected);if(index<0)return;questions[index]=q;render();scheduleSave();}
function addQuestion(type='mcq'){
 if(questions.length>=MAX){say('A lesson can hold up to 100 questions.');return;}
 const q=model.create(type),index=questions.findIndex(item=>item.id===selected);questions.splice(index<0?questions.length:index+1,0,q);selected=q.id;render();scheduleSave();$('mwPrompt').focus();
}
function setView(view,focusEditor=false){selectedView=view;const preparing=view==='prepare';$('mwStudioBody').hidden=false;$('mwStudioView').textContent=preparing?'Done · teach live':'Edit questions';window.dispatchEvent(new CustomEvent('mwStudioViewChanged',{detail:{view}}));if(preparing){const target=focusEditor?studio.querySelector('.mw-question-editor'):studio;if(focusEditor){const heading=$('mwQuestionNumber');heading.tabIndex=-1;heading.focus({preventScroll:true});}if(!document.body.classList.contains('mw-compact-prepare'))target.scrollIntoView({behavior:'smooth',block:'start'});}}
function openQuestionEditor(id){if(!loaded||busy||startingClass||pendingPrepared||!questions.some(q=>q.id===id))return;select(id);setView('prepare',true);}
$('mwStudioView').onclick=()=>{saveNow();setView(selectedView==='prepare'?'live':'prepare');if(selectedView==='live'&&!document.body.classList.contains('mw-compact-prepare'))liveCard.scrollIntoView({behavior:'smooth',block:'center'});};
$('mwEditQuestions').onclick=()=>{if($('mwEditQuestions').disabled)return;addQuestion();setView('prepare',true);};
$('mwLessonName').oninput=event=>{lessonName=event.target.value.slice(0,100);scheduleSave();renderReadiness();};
$('mwPrompt').oninput=event=>updateQuestion({prompt:event.target.value});
document.querySelectorAll('[data-mw-type]').forEach(button=>button.onclick=()=>{const q=current();if(q)replaceCurrent(model.changeType(q,button.dataset.mwType));});
$('mwAddChoice').onclick=()=>{const q=current();if(q?.type==='mcq'&&q.options.length<4){q.options.push('');replaceCurrent(q);}};
$('mwQuestionTimer').onchange=event=>setLessonTimer(Number(event.target.value));
$('mwFeedbackMode').onchange=event=>updateQuestion({feedbackMode:event.target.value});
$('mwQuestionVisibility').onchange=event=>updateQuestion({visibility:event.target.value});
$('mwNewPrepared').onclick=()=>addQuestion();$('mwSavePrepared').onclick=()=>addQuestion(current()?.type||'mcq');
$('mwDuplicateQuestion').onclick=()=>{const q=current();if(!q||questions.length>=MAX)return;const clone=model.duplicate(q),index=questions.indexOf(q);questions.splice(index+1,0,clone);selected=clone.id;render();scheduleSave();say('Question duplicated. Edit the copy below.');};
$('mwUndoDelete').onclick=()=>{if(!lastDeleted||questions.length>=MAX)return;questions.splice(Math.min(lastDeleted.index,questions.length),0,lastDeleted.q);selected=lastDeleted.q.id;lastDeleted=null;render();scheduleSave();};
$('mwNextPrepared').onclick=()=>selectOffset(1);$('mwPreviousPrepared').onclick=()=>selectOffset(-1);

function syncLegacy(q){
 bridging=true;
 try{
  $('answerType').value=q.type;if(q.type==='mcq')$('choiceCount').value=String(q.options.length);updateAnswerUI();
  if(q.type==='mcq'){document.querySelectorAll('#choiceRows input').forEach((input,i)=>input.value=q.options[i]||'');$('choiceAnswer').value=q.answerKey;}
  else if(q.type==='tf')$('trueFalseAnswer').value=q.answerKey;else $('answerKey').value=q.answerKey;
  $('prompt').value=q.prompt;$('displayMode').value=q.visibility;$('questionMinutes').value=q.minutes;state.cropData=q.image;state.sourceCanvas=null;
  window.dispatchEvent(new CustomEvent('ccFormativePreparedLoaded',{detail:{misconceptions:q.misconceptions||{},feedbackMode:q.feedbackMode}}));
 }finally{bridging=false;}
}
let classReadyWait=null;
function waitForTeacher(){
 if(state.mode==='live'&&state.ws?.readyState===1)return Promise.resolve();
 if(classReadyWait)return classReadyWait;
 classReadyWait=new Promise((resolve,reject)=>{
  const done=()=>{clearTimeout(timer);window.removeEventListener('mwTeacherClassReady',ready);classReadyWait=null;resolve();};
  const ready=()=>{if(state.mode==='live'&&state.room&&state.ws?.readyState===1)done();};
  const timer=setTimeout(()=>{window.removeEventListener('mwTeacherClassReady',ready);classReadyWait=null;reject(Error('Your class is still connecting. Please check your connection and launch again.'));},25000);
  window.addEventListener('mwTeacherClassReady',ready);ready();
 });return classReadyWait;
}
function dispatchPrepared(q){
 if(state.mode==='live'&&state.ws?.readyState!==1)throw Error('Wait for your classroom to reconnect before launching.');
 const payload=model.forExport(q);payload.whiteboardEnabled=true;payload.minutes=lessonMinutes;payload.feedbackMode='hold';payload.autoRevealWhenComplete=$('mwAutoReveal').checked;if(window.MWPodiumModel)payload.lesson=window.MWPodiumModel.plan(getLesson(),window.MWLessonLibrary?.lessonId?.(),questions.indexOf(q));syncLegacy(q);state.teacherAnswer=q.answerKey;pendingPrepared=q.id;
 if(state.mode==='demo'){demoLaunch(payload);launchReference={preparedId:q.id,serverId:state.question.id};pendingPrepared='';say('Question launched in your demo.');renderOverview();finishEditorLaunch();}
 else{send({type:'newQuestion',question:payload,lobbyOnly:!state.question});say('Sending question to your class…');clearTimeout(pendingLaunchTimer);pendingLaunchTimer=setTimeout(()=>{if(!pendingPrepared)return;pendingPrepared='';renderReadiness();say('No launch confirmation received. Check your connection and try again.');toast('Question launch not confirmed. Check your connection and try again.');},15000);}
 renderReadiness();saveNow();window.dispatchEvent(new Event('mwPreparedLaunch'));return true;
}
function launchSelected(){
 const q=current();if(!q||!model.ready(q)){say(model.issues(q).join(' '));return false;}
 if(startingClass||pendingPrepared)return false;
 if(state.mode==='archive'){say('Leave the saved session before launching a live question.');toast('Leave the saved session before starting a live class.');return false;}
 if(state.mode==='demo'&&state.room==='DEMO'||state.mode==='live'&&state.room&&state.ws?.readyState===1)return dispatchPrepared(q);
 startingClass=true;renderReadiness();say('Starting your live class. Its PIN will appear when this question is launched.');
 (async()=>{
  try{
   if(!state.room||state.mode!=='live'){
    await $('createRoom').onclick();
    if(state.mode!=='live'||!state.room)throw Error('Your live class could not start. Please launch again when connected.');
   }
   await waitForTeacher();dispatchPrepared(q);
  }catch(error){say(error.message);toast(error.message);}
  finally{startingClass=false;renderReadiness();}
 })();return true;
}
$('mwLiveLaunch').onclick=launchSelected;
const priorHandle=handle;handle=function(message){priorHandle(message);if(message.type==='question'&&state.role==='teacher'){clearTimeout(pendingLaunchTimer);if(pendingPrepared){launchReference={preparedId:pendingPrepared,serverId:message.question.id};pendingPrepared='';saveNow();}renderReadiness();finishEditorLaunch();say('✓ Question '+message.question.number+' is live. Your prepared questions are still saved.');}if(message.type==='welcome'&&state.role==='teacher'){renderOverview();window.dispatchEvent(new Event('mwTeacherClassReady'));}if(message.type==='lessonAdvanceStopped'){pendingPrepared='';if(questions.some(q=>q.id===launchReference?.preparedId))select(launchReference.preparedId);}if(message.type==='error'||message.type==='roomEnded'){clearTimeout(pendingLaunchTimer);pendingPrepared='';editorLaunchRequested=false;renderReadiness();}};
window.addEventListener('ccFormativePreparedLoaded',()=>{
 if(bridging||params.get('embedded')!=='1')return;
 try{const q=model.normalize(makeQuestion());questions.push(q);selected=q.id;render();scheduleSave();}catch{}
});

async function pdfLibrary(){if(!window.pdfjsLib)await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='./vendor/moe/pdf.min.js';script.onload=resolve;script.onerror=()=>reject(Error('PDF reader could not load. Try a question image instead.'));document.head.append(script);});window.pdfjsLib.GlobalWorkerOptions.workerSrc='./vendor/moe/pdf.worker.min.js';return window.pdfjsLib;}
function encode(image){
 const scale=Math.min(1,1500/image.width,2000/image.height),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
 let data=canvas.toDataURL('image/jpeg',.85);if(data.length>1300000)data=canvas.toDataURL('image/jpeg',.6);if(data.length>1400000)throw Error('This picture is very detailed. Please upload a smaller image.');return data;
}
const pasteChoice=document.createElement('dialog');pasteChoice.id='mwPasteChoice';pasteChoice.className='mw-dialog';pasteChoice.setAttribute('aria-labelledby','mwPasteChoiceTitle');pasteChoice.innerHTML='<div class="mw-dialog-head"><h2 id="mwPasteChoiceTitle">Use this question image</h2></div><img id="mwPasteChoicePreview" class="mw-preview-image" alt="Pasted question image"><p>This question already has an image. How would you like to use the new snip?</p><div class="mw-replace-actions"><button type="button" data-paste-choice="cancel">Cancel</button><button type="button" data-paste-choice="replace">Replace current image</button><button type="button" class="primary" data-paste-choice="new">Add as new question</button></div>';document.body.append(pasteChoice);
function choosePastedImage(data){return new Promise(resolve=>{let chosen=false;const finish=value=>{if(chosen)return;chosen=true;pasteChoice.close();resolve(value);};$('mwPasteChoicePreview').src=data;for(const b of pasteChoice.querySelectorAll('[data-paste-choice]'))b.onclick=()=>finish(b.dataset.pasteChoice==='cancel'?null:b.dataset.pasteChoice);pasteChoice.oncancel=()=>finish(null);pasteChoice.showModal();});}

async function addImageFile(file,pasted=false){
 if(!file||!/^image\/(png|jpeg|webp)$/.test(file.type))throw Error('Choose a PNG, JPG or WebP image.');if(file.size>25*1024*1024)throw Error('Choose an image smaller than 25 MB.');
 if(busy||!loaded)throw Error('Wait for the editor to finish opening or importing.');
 let q=current();if(!q)throw Error('Add a question first.');
 busy=true;renderReadiness();
 try{
  const bitmap=await createImageBitmap(file);let data;try{data=encode(bitmap);}finally{bitmap.close();}
  let added=false;
  if(pasted&&q.image){const choice=await choosePastedImage(data);if(!choice)return;if(choice==='replace'){q.image=data;render();scheduleSave();say('Question image replaced.');return;}if(questions.length>=MAX)throw Error('This lesson already has 100 questions. Replace the current image or create another lesson.');}
  if(pasted&&q.image){q=model.create('blank');questions.splice(questions.findIndex(item=>item.id===selected)+1,0,q);selected=q.id;added=true;}
  else if(pasted&&isEmptyDraft(q)){q=model.changeType(q,'blank');questions[questions.findIndex(item=>item.id===selected)]=q;}
  q.image=data;render();scheduleSave();
  const message=(added?'New question added from your snip.':'Question image added.')+' Set the correct answer, then add another question or save this lesson.';
  $('mwPasteStatus').textContent=message;say(message);toast(added?'Snip added as a new question.':'Question image pasted.');
 }finally{busy=false;renderReadiness();}
}
function pasteHelp(message){$('mwPasteStatus').textContent=message;say(message);$('mwImageArea').focus();}
document.addEventListener('paste',event=>{
 if(document.body.dataset.editorOpen!=='true'||!loaded||busy||document.querySelector('dialog[open]'))return;
 const file=[...(event.clipboardData?.items||[])].find(item=>item.kind==='file'&&/^image\/(png|jpeg|webp)$/.test(item.type))?.getAsFile();
 if(!file)return;event.preventDefault();event.stopImmediatePropagation();addImageFile(file,true).catch(error=>pasteHelp(error.message));
},true);
$('mwPasteQuestion').onclick=async()=>{
 if(!navigator.clipboard?.read){pasteHelp('Snip or copy a question image, then press Ctrl + V (Mac: Command + V) here. You can also use Add image.');return;}
 try{
  const items=await navigator.clipboard.read();
  for(const item of items){const type=item.types.find(type=>/^image\/(png|jpeg|webp)$/.test(type));if(type){await addImageFile(await item.getType(type),true);return;}}
  pasteHelp('No question image was found. Make a snip or copy an image, then press Ctrl + V (Mac: Command + V) here.');
 }catch(error){pasteHelp(error.name==='NotAllowedError'?'Use Ctrl + V (Mac: Command + V) here to paste your snip, or choose Add image.':error.message);}
};
$('mwAddImage').onclick=()=>$('mwImageFile').click();$('mwImageFile').onchange=async event=>{try{await addImageFile(event.target.files[0]);}catch(error){say(error.message);}finally{event.target.value='';}};
$('mwRemoveImage').onclick=()=>{updateQuestion({image:''});renderImage();};
for(const name of ['dragenter','dragover'])$('mwImageArea').addEventListener(name,event=>{event.preventDefault();$('mwImageArea').dataset.drag='true';});
for(const name of ['dragleave','drop'])$('mwImageArea').addEventListener(name,event=>{event.preventDefault();$('mwImageArea').dataset.drag='false';});
$('mwImageArea').addEventListener('drop',async event=>{try{await addImageFile(event.dataTransfer.files[0]);}catch(error){say(error.message);}});
$('mwUploadQuestions').onclick=()=>$('mwQuestionFiles').click();
function isEmptyDraft(q){return !q.prompt&&!q.image&&!q.answerKey&&q.options.every(value=>!value);}
function appendQuestions(list){if(questions.length===1&&isEmptyDraft(questions[0]))questions=[];if(questions.length+list.length>MAX)throw Error('A lesson holds up to 100 questions.');questions.push(...list);selected=list[0]?.id||selected;}
$('mwQuestionFiles').onchange=async event=>{
 if(busy)return;busy=true;renderReadiness();const files=[...event.target.files];
 try{
  for(const file of files){
   if(file.size>25*1024*1024)throw Error(file.name+' is larger than 25 MB. Split it into smaller files.');say('Importing '+file.name+'…');
   if(/\.json$/i.test(file.name)){
    const input=JSON.parse(await file.text()),list=Array.isArray(input)?input:input?.questions;
    if(!Array.isArray(list)||!list.length)throw Error('Choose a saved question tray or lesson.');const imported=list.map(q=>model.normalize(q));appendQuestions(imported);if(input.title){lessonName=String(input.title).slice(0,100);$('mwLessonName').value=lessonName;}
   }else if(file.type==='application/pdf'||/\.pdf$/i.test(file.name)){
    const lib=await pdfLibrary(),doc=await lib.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false}).promise;
    try{if(doc.numPages>50||doc.numPages+questions.filter(q=>!isEmptyDraft(q)).length>MAX)throw Error('Split this PDF into sets of up to 50 pages.');
     const imported=[];for(let pageNumber=1;pageNumber<=doc.numPages;pageNumber++){
      say('Importing '+file.name+' · page '+pageNumber+' of '+doc.numPages);const page=await doc.getPage(pageNumber),base=page.getViewport({scale:1}),viewport=page.getViewport({scale:Math.min(2,1500/base.width,2000/base.height)}),canvas=document.createElement('canvas');canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise;
      imported.push(model.normalize({title:file.name+' · page '+pageNumber,image:encode(canvas),type:'blank',answerKey:'',feedbackMode:'hold'}));page.cleanup();
     }appendQuestions(imported);
    }finally{await doc.destroy();}
   }else if(/^image\/(png|jpeg|webp)$/.test(file.type)){
    const bitmap=await createImageBitmap(file);try{appendQuestions([model.normalize({title:file.name,image:encode(bitmap),type:'blank',answerKey:'',feedbackMode:'hold'})]);}finally{bitmap.close();}
   }else throw Error('Choose a saved JSON lesson, PDF or question images.');
  }
  await saveNow();say('Questions imported. Click a question to edit it and choose its correct answer.');setView('prepare');
 }catch(error){await saveNow();say(error.message+' Questions already imported are kept.');}
 finally{busy=false;event.target.value='';render();}
};
$('mwExportPrepared').onclick=async()=>{
 const data={format:'mini-whiteboard-question-tray',version:2,title:lessonName,questions:questions.map(model.forExport)},blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=(lessonName.replace(/[^a-zA-Z0-9_-]+/g,'_').slice(0,60)||'Mini_Whiteboard_Lesson')+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);await saveNow();say('Lesson download started. Keep this file on your computer or USB drive; it includes all questions, pictures and correct answers.');
};

const preview=document.createElement('dialog');preview.className='mw-dialog';preview.id='mwPupilPreview';preview.setAttribute('aria-labelledby','mwPreviewHeading');preview.innerHTML='<div class="mw-dialog-head"><h2 id="mwPreviewHeading">Pupil preview</h2><button id="mwClosePreview" type="button">Close preview</button></div><div id="mwPreviewBody"></div><p>Correct answers stay hidden in this preview. In class, you choose when to reveal them.</p>';document.body.append(preview);$('mwClosePreview').onclick=()=>preview.close();
$('mwPreviewQuestion').onclick=()=>{
 const q=current();if(!q)return;const root=$('mwPreviewBody');root.replaceChildren();const prompt=document.createElement('p');prompt.className='mw-preview-prompt';prompt.textContent=q.prompt||'Look at the question image.';root.append(prompt);
 if(q.image){const image=new Image();image.src=q.image;image.alt='Question image';image.className='mw-preview-image';root.append(image);}
 const answers=document.createElement('div');answers.className='mw-answer-cards';if(q.partB){const heading=document.createElement('h3');heading.textContent='Part A';root.append(heading);}
 if(q.manualMarking){const note=document.createElement('p');note.className='mw-manual-note';note.textContent='Write your answer on your working sheet. Your teacher will check it.';answers.append(note);}else if(q.type==='blank'){const input=document.createElement('input');input.placeholder='Type your answer';input.setAttribute('aria-label','Pupil answer preview');answers.append(input);}else for(const [i,value]of (q.type==='tf'?['True','False']:q.options).entries()){const option=document.createElement('div');option.className='mw-preview-choice';option.textContent=(q.type==='mcq'?String.fromCharCode(65+i)+'. ':'')+(value||'Answer choice');answers.append(option);}
 if(true){const sheet=document.createElement('div');sheet.style.cssText='border:1px solid #b6cbdc;border-radius:12px;background:white;min-height:110px;padding:15px;margin:12px 0';sheet.textContent='✎ My working whiteboard';root.append(sheet);}else{const note=document.createElement('p');note.textContent='Answer only · No working whiteboard';root.append(note);}root.append(answers);if(q.partB){const p=q.partB;root.append(document.createElement('hr'));const heading=document.createElement('h3');heading.textContent='Part B';root.append(heading);const note=document.createElement('p');note.textContent=p.manualMarking?'Write Part B on your working sheet. Your teacher will check it.':p.type==='mcq'?p.options.map((v,i)=>String.fromCharCode(65+i)+'. '+v).join(' · '):p.type==='tf'?'True or false':'Enter your Part B answer';root.append(note);}preview.showModal();
};
const crop=document.createElement('dialog');crop.className='mw-dialog';crop.id='mwCropDialog';crop.setAttribute('aria-labelledby','mwCropHeading');crop.innerHTML='<div class="mw-dialog-head"><h2 id="mwCropHeading">Crop your question image</h2><button id="mwCloseCrop" type="button">Cancel</button></div><p>Drag a box around the part you want to keep.</p><canvas id="mwCropCanvas" aria-label="Drag to select the part of the question image to keep"></canvas><div class="mw-crop-actions"><button id="mwResetCrop" type="button">Reset selection</button><button id="mwApplyCrop" type="button" class="primary" disabled>Use this crop</button></div>';document.body.append(crop);
let cropImage=null,cropSelection=null,cropStart=null,cropQuestion='';
function paintCrop(){const canvas=$('mwCropCanvas'),ctx=canvas.getContext('2d');ctx.clearRect(0,0,canvas.width,canvas.height);if(!cropImage)return;ctx.drawImage(cropImage,0,0,canvas.width,canvas.height);if(cropSelection){const s=cropSelection;ctx.strokeStyle='#1176ba';ctx.fillStyle='#45a2da33';ctx.lineWidth=3;ctx.fillRect(s.x,s.y,s.w,s.h);ctx.strokeRect(s.x,s.y,s.w,s.h);} $('mwApplyCrop').disabled=!cropSelection||Math.abs(cropSelection.w)<12||Math.abs(cropSelection.h)<12;}
$('mwCropImage').onclick=async()=>{const q=current();if(!q?.image)return;cropQuestion=q.id;cropImage=new Image();cropImage.src=q.image;await cropImage.decode();const canvas=$('mwCropCanvas'),scale=Math.min(1,820/cropImage.width,500/cropImage.height);canvas.width=Math.round(cropImage.width*scale);canvas.height=Math.round(cropImage.height*scale);cropSelection=null;crop.showModal();paintCrop();};
function cropPoint(event){const canvas=$('mwCropCanvas'),r=canvas.getBoundingClientRect();return {x:Math.max(0,Math.min(canvas.width,(event.clientX-r.left)*canvas.width/r.width)),y:Math.max(0,Math.min(canvas.height,(event.clientY-r.top)*canvas.height/r.height))};}
$('mwCropCanvas').onpointerdown=event=>{cropStart=cropPoint(event);cropSelection={...cropStart,w:0,h:0};event.target.setPointerCapture(event.pointerId);paintCrop();};
$('mwCropCanvas').onpointermove=event=>{if(!cropStart)return;const p=cropPoint(event);cropSelection={x:cropStart.x,y:cropStart.y,w:p.x-cropStart.x,h:p.y-cropStart.y};paintCrop();};
$('mwCropCanvas').onpointerup=()=>{cropStart=null;};$('mwCropCanvas').onpointercancel=()=>{cropStart=null;};
$('mwResetCrop').onclick=()=>{cropSelection=null;paintCrop();};$('mwCloseCrop').onclick=()=>crop.close();
$('mwApplyCrop').onclick=()=>{
 const q=current(),s=cropSelection;if(!q||q.id!==cropQuestion||!s||Math.abs(s.w)<12||Math.abs(s.h)<12)return;
 const canvas=$('mwCropCanvas'),sx=cropImage.width/canvas.width,sy=cropImage.height/canvas.height,out=document.createElement('canvas');out.width=Math.max(1,Math.round(Math.abs(s.w)*sx));out.height=Math.max(1,Math.round(Math.abs(s.h)*sy));out.getContext('2d').drawImage(cropImage,Math.min(s.x,s.x+s.w)*sx,Math.min(s.y,s.y+s.h)*sy,out.width,out.height,0,0,out.width,out.height);q.image=encode(out);crop.close();renderImage();renderSidebar();renderReadiness();scheduleSave();
};
function getLesson(){return {title:lessonName,questions:questions.map(model.forExport)};}
async function readPreviousLesson(){
 if(previousLesson)return structuredClone(previousLesson);const db=await dbReady;if(!db)return null;
 return new Promise(resolve=>{const request=db.transaction('trays').objectStore('trays').get('previousLesson');request.onsuccess=()=>resolve(request.result||null);request.onerror=()=>resolve(null);});
}
async function applyLesson(lesson,mode='replace',view='prepare'){
 if(!loaded||busy)throw Error('Your lesson is still opening. Please try again in a moment.');
 if(!lesson||!Array.isArray(lesson.questions)||!lesson.questions.length||lesson.questions.length>MAX)throw Error('Choose a lesson with 1–100 questions.');
 if(mode!=='append')await window.MWLessonLibrary?.beforeReplace();
 const imported=lesson.questions.map(q=>model.normalize(q)),title=String(lesson.title||'My lesson').trim().slice(0,100)||'My lesson';
 if(mode==='append'){
  const wasEmpty=questions.length===1&&isEmptyDraft(questions[0]);appendQuestions(imported);if(wasEmpty){lessonName=title;initializeLessonTimer();}
 }else{
  if(questions.some(q=>!isEmptyDraft(q))){
   const backup=getLesson(),db=await dbReady;
   if(db)await new Promise((resolve,reject)=>{const tx=db.transaction('trays','readwrite');tx.objectStore('trays').put(backup,'previousLesson');tx.oncomplete=resolve;tx.onerror=()=>reject(Error('The previous lesson could not be kept. Save it to your computer first, or add these questions to the current lesson.'));});
   previousLesson=structuredClone(backup);
  }
  questions=imported;initializeLessonTimer();selected=imported[0].id;lessonName=title;lastDeleted=null;
 }
 $('mwLessonName').value=lessonName;render();setView(view==='live'?'live':'prepare');await saveNow();window.dispatchEvent(new CustomEvent('mwLessonOpened',{detail:{mode}}));
 say(mode==='append'?'Questions added. Edit them, then choose Save lesson.':'Your lesson is open. Changes stay as a draft until you choose Save lesson.');
}
window.MWQuestionStudio=Object.freeze({getLesson,selectNext:()=>selectOffset(1),selectPrevious:()=>selectOffset(-1),isReady:()=>loaded&&!busy,launchSelected,setTitle(title){lessonName=String(title).trim().slice(0,100)||'My lesson';$('mwLessonName').value=lessonName;scheduleSave();},applyLesson,readPreviousLesson,launchNext(){if(!selectOffset(1))return false;const next=current();if(!model.ready(next)){setView('prepare');say('Finish this question and choose its correct answer before launching.');return false;}return launchSelected();},async restorePreviousLesson(){const old=await readPreviousLesson();if(!old)throw Error('There is no previous lesson to restore on this device.');await applyLesson(old);say('Previous lesson restored. Your other lesson remains available as the previous lesson.');}});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')saveNow();});window.addEventListener('pagehide',saveNow);
dbReady.then(async db=>{
 if(db){try{const values=await new Promise((resolve,reject)=>{const tx=db.transaction('trays'),store=tx.objectStore('trays'),out={};for(const key of ['current','selected','lessonName','livePreparedReference']){const request=store.get(key);request.onsuccess=()=>out[key]=request.result;}tx.oncomplete=()=>resolve(out);tx.onerror=reject;});questions=(Array.isArray(values.current)?values.current:[]).slice(0,MAX).map(q=>model.normalize(q,true));selected=values.selected||questions[0]?.id||'';launchReference=values.livePreparedReference||null;lessonName=typeof values.lessonName==='string'?values.lessonName:lessonName;}catch{say('Upload your downloaded lesson to restore your questions.');}}
 if(!questions.length){const q=model.create();questions=[q];selected=q.id;}
 initializeLessonTimer();if(!questions.some(q=>q.id===selected))selected=questions[0].id;$('mwLessonName').value=lessonName;loaded=true;render();say(db?'Changes save automatically on this device. Start with your question above.':'You can create questions here. Download your lesson to keep it; saving on this device is unavailable.');if(state.mode==='live')setView('live');window.dispatchEvent(new Event('mwStudioReady'));
});
})();

