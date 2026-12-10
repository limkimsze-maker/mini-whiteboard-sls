/* Hosted setup and recovery. Session credentials stay in this browser tab. */
(()=>{
 'use strict';
 const $=id=>document.getElementById(id);
 const pupil=location.pathname.endsWith('-pupil.html')||new URLSearchParams(location.search).has('pupil');
 const projector=new URLSearchParams(location.search).get('mode')==='projector';
 $('backend').value=window.MINI_WHITEBOARD_WORKER_URL;$('studentBackend').value=window.MINI_WHITEBOARD_WORKER_URL;
 $('backend').closest('.field').hidden=true;
 $('studentBackend').closest('.field').hidden=true;
 $('createRoom').textContent='Start live class';$('createRoom').classList.add('primary');
 $('demoRoom').classList.remove('primary');$('demoRoom').textContent='Try a demo';
 const notices=document.querySelectorAll('#teacherView>.notice');
 for(const notice of notices)notice.textContent='Start a live class, share the pupil link, then give pupils your four-digit PIN. Rooms close when the teacher finishes the lesson or has been disconnected for five minutes (maximum six hours). Save the session before ending your class.';
 const intro=$('joinBox').querySelector('.instructions');
 if(intro)intro.textContent='Your teacher will give you the class PIN. Use the name or pupil number your teacher requests.';
 const title=$('appHeader').querySelector('h1');title.textContent='Mini Whiteboard';
 document.title=pupil?'Mini Whiteboard · Pupil':'Mini Whiteboard';
 if(!pupil&&!projector){
  const join=document.createElement('a');join.textContent='Pupil entrance';join.href='mini-whiteboard-teacher-control-pupil.html?v=20261210highlight3';join.className='pupilEntrance';
  $('roleStudent').replaceWith(join);
 }
 const style=document.createElement('style');style.textContent='[hidden]{display:none!important}.pupilEntrance{font-size:14px;font-weight:750;color:#0f766e;padding:9px;border:1px solid #b6d5cc;border-radius:9px;text-decoration:none}#backend,#studentBackend{display:none}#ccTeacherConnectionHelp{display:none}body{font-size:16px}label{font-size:14px}';document.head.append(style);
 const savedKey='mini-whiteboard-teacher-session';
 let refreshRooms=()=>{};
 if(!pupil&&!projector){
  const availability=document.createElement('p');availability.id='mwRoomAvailability';availability.textContent='Checking room availability…';availability.setAttribute('role','status');$('createRoom').before(availability);
  let checking=false;
  refreshRooms=async()=>{if(checking)return;checking=true;try{const response=await fetch(window.MINI_WHITEBOARD_WORKER_URL+'/api/rooms/status',{cache:'no-store'}),data=await response.json();if(!response.ok||!data.ok)throw Error();availability.textContent=data.available+' of '+data.total+' public rooms left · '+data.used+' in use';availability.dataset.full=String(data.available===0);}catch{availability.textContent='Room availability unavailable · retrying';}finally{checking=false;}};
  refreshRooms();setInterval(refreshRooms,15000);window.addEventListener('focus',refreshRooms);
  style.textContent+=' #mwRoomAvailability{font-size:14px;font-weight:700;color:#35684f;margin:4px 0 0}#mwRoomAvailability[data-full=true]{color:#9c312b}.mwCreatorRoom button.mw-close-all{color:#9c312b;border-color:#d5a29f;background:#fff}';
 }

 if(!pupil&&!projector){
   const creator=document.createElement('a');creator.href=window.MINI_WHITEBOARD_WORKER_URL;creator.target='_blank';creator.rel='noopener';creator.className='pupilEntrance';creator.textContent='Creator settings ↗';creator.title='Manage reserved classroom securely on the original Mini Whiteboard site';$('appHeader').querySelector('.topright').append(creator);
 }

 const oldHandle=handle;
 handle=function(message){
  oldHandle(message);
  if(message.type==='roomEnded'){
   disconnect();state.mode='none';state.room='';state.question=null;state.pupils.clear();state.selected=null;state.selectedEvents=[];state.teacherToken='';state.projectorToken='';
   try{sessionStorage.removeItem(savedKey);sessionStorage.removeItem('mw-pupil-session');sessionStorage.removeItem('mw-display-session');}catch{}
   if(state.role==='teacher'){updateRoomUI();renderGrid();renderSelected();refreshRooms();}
   else if(state.role==='student'){$('joinBox').classList.remove('hidden');$('studentActivity').classList.add('hidden');if(intro)intro.textContent=(message.message||'Classroom ended.')+' You may close this tab.';const ended=document.createElement('section');ended.id='mwPupilClassEnded';ended.style.cssText='position:fixed;inset:0;z-index:2147483647;background:#f0f8fb;display:grid;place-items:center;padding:20px;text-align:center';const card=document.createElement('div');card.className='card';const title=document.createElement('h1');title.textContent='Class ended';const note=document.createElement('p');note.textContent='Your teacher has closed the classroom. You may close this tab.';const again=document.createElement('button');again.type='button';again.textContent='Join another class';again.onclick=()=>ended.remove();card.append(title,note,again);ended.append(card);document.getElementById(ended.id)?.remove();document.body.append(ended);try{window.close()}catch{}}
   else{renderProjection('question');const heading=document.createElement('h1'),notice=document.createElement('p');heading.textContent='Classroom closed';notice.textContent=message.message||'This classroom has ended.';$('projectionStage').replaceChildren(heading,notice);}
   setPill('Room closed');toast(message.message||'Classroom ended.');
  }
  if(message.type==='welcome'&&message.role==='teacher'){
   refreshRooms();try{sessionStorage.setItem(savedKey,JSON.stringify({room:state.room,teacherToken:state.teacherToken,projectorToken:state.projectorToken,started:state.sessionStartedAt||Date.now()}));}catch{}
  }
 };
 const oldConnect=connect;
 connect=function(role,credential={}){
  oldConnect(role,credential);const ws=state.ws,room=state.room;if(!ws||!room)return;
  const onclose=ws.onclose;
  ws.onclose=event=>{
   onclose?.(event);
   if(state.ws!==ws||state.room!==room||state.mode!=='live'||/reconnected/i.test(event.reason||''))return;
   if(event.reason==='Room closed'||event.reason==='Room ended'){handle({type:'roomEnded',message:'This classroom has ended.'});return;}
   fetch(window.MINI_WHITEBOARD_WORKER_URL+'/api/check-room?code='+encodeURIComponent(room),{cache:'no-store'}).then(response=>{
    if(response.status===410&&state.ws===ws&&state.room===room&&state.mode==='live')handle({type:'roomEnded',message:'This classroom has closed. Start or join a new class.'});
   }).catch(()=>{});
  };
 };
 const oldClose=$('closeRoom').onclick;
 $('closeRoom').onclick=function(){oldClose();refreshRooms();if(!state.room)try{sessionStorage.removeItem(savedKey)}catch{}};
 const reconnect=document.createElement('button');reconnect.id='mwReconnect';reconnect.textContent='Reconnect';reconnect.hidden=true;
 $('onlinePill').after(reconnect);
 reconnect.onclick=()=>{
  if(state.mode!=='live'||!state.room)return;
  if(state.role==='teacher')connect('teacher',{token:state.teacherToken});
  else if(state.role==='student')connect('student',{studentId:state.studentId,studentKey:state.studentKey,name:state.studentName});
  else return;
  setPill('Reconnecting…');reconnect.hidden=true;
 };
 setInterval(()=>{reconnect.hidden=state.mode!=='live'||!state.room||state.role==='projector'||state.ws?.readyState<2;},800);
 // Session restoration runs after the lesson-flow controls have loaded.
})();

