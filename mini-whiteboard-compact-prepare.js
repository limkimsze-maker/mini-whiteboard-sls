/* Compact, single-page teacher preparation workspace. The existing editor and controls are moved, never cloned. */
(()=>{
 'use strict';
 const $=id=>document.getElementById(id),panel=$('mwStepPanel0'),tray=$('mwQuestionTray'),library=$('mwLessonLibrary'),menu=$('mwCompactLessonMenu');
 if(!panel||!tray||!library||!menu)return;
 const sidebar=tray.querySelector('.mw-studio-sidebar'),editor=tray.querySelector('.mw-question-editor'),body=$('mwStudioBody'),header=tray.querySelector('.mw-studio-head');
 if(!sidebar||!editor||!body)return;
 document.body.classList.add('mw-compact-prepare');
 sidebar.prepend(library);
 const title=header?.querySelector('.mw-studio-title');if(title)menu.prepend(title);
 const timer=$('mwLaunchTimer')?.closest('.mw-launch-timer');if(timer)menu.append(timer);
 const footer=tray.querySelector('.mw-editor-footer-actions');if(footer){const save=$('mwStudioView');if(save)save.textContent='Save lesson';}
 // The global launch button remains available while editing every question.
 body.hidden=false;
 document.body.dataset.editorOpen='false';
 const css=document.createElement('style');css.textContent=`
 body.mw-compact-prepare.mw-five-step-teacher #mwStepPanels #mwStepPanel0:not([hidden]){display:block!important;min-height:0}
 body.mw-compact-prepare.mw-five-step-teacher #mwStepPanels #mwStepPanel0 #mwLessonCard{display:none!important}
 body.mw-compact-prepare.mw-five-step-teacher #mwStepPanels #mwStepPanel0 #mwQuestionTray{display:flex!important;flex-direction:column;position:relative;margin:0!important;min-width:0;min-height:0;height:var(--mw-prep-height,auto);overflow:hidden;border-radius:12px!important}
 body.mw-compact-prepare #mwQuestionTray .mw-studio-head,body.mw-compact-prepare #mwQuestionTray .mw-editor-launchbar{display:none!important}
 body.mw-compact-prepare #mwStepPanel0 #mwStudioBody{display:grid!important;grid-template-columns:minmax(240px,30%) minmax(0,1fr);flex:1 1 0;min-height:0!important;overflow:hidden}
 body.mw-compact-prepare #mwQuestionTray .mw-studio-sidebar{position:relative!important;top:auto!important;align-self:stretch!important;display:flex;flex-direction:column;gap:6px;height:auto;min-height:0;max-height:none!important;overflow:visible!important;padding:12px!important;border-right:1px solid #d1deea}
 body.mw-compact-prepare.mw-five-step-teacher #mwQuestionTray #mwLessonLibrary{display:block!important;flex:0 0 auto;padding:0!important;margin:0!important;border:none!important;background:transparent!important;box-shadow:none!important;overflow:visible}
 body.mw-compact-prepare #mwLessonLibrary .mw-library-head,body.mw-compact-prepare #mwLessonLibrary .mw-account-bar{display:none!important}
 body.mw-compact-prepare #mwLessonLibrary .mw-library-toolbar{display:grid!important;grid-template-columns:minmax(0,1fr) auto;gap:6px;align-items:end}
 body.mw-compact-prepare #mwLessonLibrary .mw-search-label{max-width:none!important;min-width:0;gap:4px;font-size:13px;font-weight:800}
 body.mw-compact-prepare #mwSavedLessonPicker{width:100%;min-height:36px!important;font-size:14px!important}
 body.mw-compact-prepare #mwCompactLessonOptions{position:relative;z-index:30}
 body.mw-compact-prepare #mwCompactLessonOptions>summary{display:grid;place-items:center;width:36px;height:36px;padding:0!important;font-size:23px;font-weight:800;line-height:1;border-radius:8px;cursor:pointer}
 body.mw-compact-prepare #mwCompactLessonOptions:not([open])>#mwCompactLessonMenu{display:none!important}
 body.mw-compact-prepare #mwCompactLessonMenu{position:absolute;right:0;top:calc(100% + 5px);z-index:35;display:grid;grid-template-columns:minmax(0,1fr);gap:6px;width:min(280px,calc(100vw - 40px));max-height:min(52dvh,450px);overflow:auto;background:white;border:1px solid #c9d9e8;border-radius:10px;padding:9px;box-shadow:0 8px 24px #18354b28}
 body.mw-compact-prepare #mwCompactLessonMenu .mw-studio-title{min-width:0!important;max-width:none!important;display:grid;gap:4px;width:100%;padding:0 0 5px}
 body.mw-compact-prepare #mwCompactLessonMenu .mw-studio-title input{font-size:14px!important;min-height:35px}
 body.mw-compact-prepare #mwCompactLessonMenu .mw-compact-lesson-common,body.mw-compact-prepare #mwCompactLessonActions{display:grid!important;gap:3px;position:static!important;min-width:0!important;padding:0!important;border:0!important;box-shadow:none!important;background:transparent!important}
 body.mw-compact-prepare #mwCompactLessonMenu button{width:100%;text-align:left!important;padding:7px 9px!important;min-height:32px!important;white-space:normal;font-size:13px!important;margin:0!important}
 body.mw-compact-prepare #mwCompactLessonMenu .mw-launch-timer{display:grid!important;grid-template-columns:1fr!important;gap:5px;margin:4px 0 0!important;padding:7px!important}
 body.mw-compact-prepare #mwCompactLessonMenu .mw-launch-timer p{font-size:11px!important;margin:0!important}
 body.mw-compact-prepare #mwCompactLessonMenu .mw-launch-timer select{width:100%;min-height:35px!important}
 body.mw-compact-prepare #mwLessonLibraryStatus{min-height:0!important;margin:4px 0 0!important;font-size:11px!important;line-height:1.3}
 body.mw-compact-prepare #mwLessonCards:not([hidden]){max-height:24dvh;overflow:auto}
 body.mw-compact-prepare #mwQuestionTray .mw-list-head{margin:3px 0 0!important;font-size:13px}
 body.mw-compact-prepare #mwQuestionTray #mwTrayList{display:grid!important;grid-template-columns:minmax(0,1fr);grid-auto-rows:max-content;align-content:start;align-items:start;gap:5px;flex:1 1 0;min-height:0;max-height:none!important;overflow:auto!important;overscroll-behavior:contain;scrollbar-gutter:stable;padding:2px 4px 2px 2px}
 body.mw-compact-prepare #mwQuestionTray .mw-slide{min-width:0!important;min-height:max-content;max-width:none!important;border-radius:8px!important}
 body.mw-compact-prepare #mwQuestionTray .mw-slide-pick{grid-template-columns:29px minmax(0,1fr);gap:7px;padding:7px!important}
 body.mw-compact-prepare #mwQuestionTray .mw-slide-number{width:26px;height:26px;font-size:13px}
 body.mw-compact-prepare #mwQuestionTray .mw-slide-title{font-size:13px;line-height:1.3}
 body.mw-compact-prepare #mwQuestionTray .mw-slide-detail{font-size:11px;margin-top:2px}
 body.mw-compact-prepare #mwQuestionTray .mw-slide-image{height:48px;padding:3px}
 body.mw-compact-prepare #mwQuestionTray .mw-slide-tools{padding:1px 5px;gap:1px}
 body.mw-compact-prepare #mwQuestionTray .mw-slide-tools button{min-height:24px!important;font-size:11px;padding:1px 6px}
 body.mw-compact-prepare #mwQuestionTray #mwNewPrepared{min-height:33px!important;margin:0!important;flex:0 0 auto;font-size:13px}
 body.mw-compact-prepare #mwQuestionTray .mw-device-note{display:none!important}
 body.mw-compact-prepare #mwQuestionTray .mw-question-editor{min-height:0!important;overflow:auto!important;overscroll-behavior:contain;padding:14px 18px!important;scrollbar-gutter:stable}
 body.mw-compact-prepare #mwQuestionTray .mw-editor-top{margin-bottom:10px}
 body.mw-compact-prepare #mwQuestionTray .mw-question-label{margin-bottom:9px}
 body.mw-compact-prepare #mwQuestionTray .mw-editor-insert{margin:9px 0}
 body.mw-compact-prepare #mwQuestionTray .mw-type-tabs{margin-bottom:9px}
 body.mw-compact-prepare #mwQuestionTray .mw-image-area{min-height:96px;margin:9px 0 13px;padding:12px}
 body.mw-compact-prepare #mwQuestionTray .mw-question-prompt{min-height:78px}
 body.mw-compact-prepare #mwQuestionTray .mw-answer-heading{margin-top:11px;margin-bottom:7px}
 body.mw-compact-prepare #mwQuestionTray .mw-question-options{margin:10px 0;padding:10px}
 body.mw-compact-prepare #mwQuestionTray .mw-studio-bottom{flex:0 0 auto;padding:4px 12px;font-size:11px;gap:6px}
 body.mw-compact-prepare #mwQuestionTray .mw-editor-footer-actions{position:static!important;flex:0 0 auto;padding:6px 12px!important;gap:8px;display:flex!important}
 body.mw-compact-prepare #mwQuestionTray .mw-editor-footer-actions button{min-height:33px!important;font-size:13px;padding:5px 12px}
 body.mw-compact-prepare #mwQuestionTray .mw-draft-status{font-size:11px;max-width:none}
 @media(max-width:700px){
 body.mw-compact-prepare #mwStepPanel0 #mwStudioBody{grid-template-columns:1fr;grid-template-rows:minmax(150px,35%) minmax(0,1fr)}
 body.mw-compact-prepare #mwQuestionTray .mw-studio-sidebar{padding:8px!important;border-right:0;border-bottom:1px solid #d1deea}
 body.mw-compact-prepare #mwQuestionTray .mw-question-editor{padding:12px!important}
 body.mw-compact-prepare #mwQuestionTray #mwTrayList{grid-template-columns:repeat(2,minmax(0,1fr))}
 body.mw-compact-prepare #mwQuestionTray .mw-slide-image{display:none}
 body.mw-compact-prepare #mwQuestionTray .mw-slide-tools{padding:0 4px}
 }
 @media(max-height:560px){body.mw-compact-prepare.mw-five-step-teacher #mwStepPanels #mwStepPanel0 #mwQuestionTray{height:auto;min-height:430px}body.mw-compact-prepare #mwStepPanel0 #mwStudioBody{min-height:360px!important}}
 `;document.head.append(css);
 let frame=0;
 function fit(){cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{if(panel.hidden)return;const top=panel.getBoundingClientRect().top;const height=Math.max(340,Math.floor(window.innerHeight-top-8));tray.style.setProperty('--mw-prep-height',height+'px');});}
 window.addEventListener('resize',fit);
 window.addEventListener('mwTeacherViewChanged',fit);
 window.addEventListener('mwStudioViewChanged',()=>{body.hidden=false;fit();});
 window.addEventListener('mwLessonOpened',()=>{editor.scrollTop=0;fit();});
 window.addEventListener('mwStudioReady',fit);
 new MutationObserver(fit).observe(panel,{attributes:true,attributeFilter:['hidden']});
 if(window.ResizeObserver){const ro=new ResizeObserver(fit);for(const n of [$('appHeader'),$('mwLessonControls'),$('mwClassJoinInfo')])if(n)ro.observe(n);}
 document.addEventListener('click',event=>{const options=$('mwCompactLessonOptions');if(options?.open&&!options.contains(event.target))options.open=false;});
 fit();
})();
