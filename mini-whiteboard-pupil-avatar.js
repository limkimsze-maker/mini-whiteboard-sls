/* A playful, accessible 30-second pupil joining form. No pig or dog choices. */
(()=>{
'use strict';
const params=new URLSearchParams(location.search);
if(params.get('mode')==='projector'||!(params.has('pupil')||location.pathname.endsWith('-pupil.html')||document.body.classList.contains('mw-pupil')))return;
const $=id=>document.getElementById(id),box=$('joinBox'),pin=$('joinPin'),name=$('studentName'),join=$('joinLive');
if(!box||!pin||!name||!join)return;
const choices=[['🐰','Rabbit'],['🐱','Cat'],['🐼','Panda'],['🐨','Koala'],['🦊','Fox'],['🐻','Bear'],['🐯','Tiger'],['🐧','Penguin'],['🦉','Owl'],['🐸','Frog'],['🐥','Chick'],['🐢','Turtle']];
const allowed=new Set(choices.map(v=>v[0])),make=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;};
let selected=allowed.has(state.studentAvatar)?state.studentAvatar:choices[Math.floor(Math.random()*choices.length)][0];
let deadline=0,activePin='',timer=null,joinAttempted=false,composing=false;
const style=make('style');style.textContent=`
body.mw-pupil #joinBox{max-width:560px!important;margin-top:10px!important;padding:15px 20px!important}
body.mw-pupil #joinBox .mw-welcome-art{display:none!important}
body.mw-pupil #joinBox .mw-welcome-copy{margin-bottom:9px!important}
.mw-avatar-picker{border:1px solid #c7d8e8;border-radius:14px;background:#f3f8ff;padding:10px;min-width:0;margin:8px 0 12px}
.mw-avatar-picker legend{font-weight:850;font-size:16px;color:#183d69;padding:0 5px}
.mw-avatar-grid{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:7px}
body.mw-pupil #joinBox .mw-avatar-choice{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-width:0;padding:5px 2px!important;min-height:62px!important;background:#fff!important;border:2px solid #ccdbea!important;border-radius:12px!important;box-shadow:none!important;color:#24415b!important}
body.mw-pupil #joinBox .mw-avatar-choice[aria-pressed=true]{border-color:#1768c0!important;background:#dbeeff!important;box-shadow:0 0 0 2px #1768c0!important}
.mw-avatar-emoji{font-size:31px;line-height:1.1;font-family:"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif}
.mw-avatar-label{font-size:10px;font-weight:750;line-height:1.2}
.mw-avatar-timer{display:flex;align-items:center;justify-content:space-between;gap:5px 10px;flex-wrap:wrap;margin:2px 0 9px;padding:8px 10px;border-radius:9px;background:#eaf4ff;color:#184e83;font-size:13px;font-weight:750}
.mw-avatar-timer b{font-size:19px;font-variant-numeric:tabular-nums}
.mw-avatar-timer[data-urgent=true]{background:#fff1da;color:#874d08}
@media(max-width:380px){.mw-avatar-grid{grid-template-columns:repeat(4,minmax(0,1fr))}body.mw-pupil #joinBox .mw-avatar-choice{min-height:53px!important}.mw-avatar-emoji{font-size:26px}}
`;document.head.append(style);
const fieldset=make('fieldset',null,'mw-avatar-picker');fieldset.id='mwAvatarPicker';
fieldset.append(make('legend','Choose your cute avatar'));
const grid=make('div',null,'mw-avatar-grid');fieldset.append(grid);
const buttons=new Map();
function choose(value){if(!allowed.has(value))return;selected=value;state.studentAvatar=value;for(const [v,b] of buttons)b.setAttribute('aria-pressed',String(v===selected));}
for(const [emoji,label] of choices){
 const b=make('button',null,'mw-avatar-choice');b.type='button';b.setAttribute('aria-label',label);b.append(make('span',emoji,'mw-avatar-emoji'),make('span',label,'mw-avatar-label'));b.addEventListener('click',()=>choose(emoji));buttons.set(emoji,b);grid.append(b);
}
choose(selected);
const nameField=name.closest('.field');
if(nameField)nameField.parentElement.after(fieldset);else name.after(fieldset);
const clock=make('div',null,'mw-avatar-timer');clock.id='mwAvatarTimer';
const message=make('span','Enter the class PIN to begin your 30 seconds.');const time=make('b','30s');time.setAttribute('aria-label','30 seconds');clock.append(message,time);fieldset.after(clock);
function stop(){if(timer!==null)clearInterval(timer);timer=null;deadline=0;}
function draw(){
 if(!deadline)return;
 const seconds=Math.max(0,Math.ceil((deadline-Date.now())/1000));time.textContent=seconds+'s';time.setAttribute('aria-label',seconds+' seconds');clock.dataset.urgent=String(seconds<=10);
 if(seconds>0)return;
 stop();message.textContent='Time is up! You can still join.';
 // Automatically join only with a valid completed name and PIN. Never lock out a child.
 if(!joinAttempted&&!composing&&!box.classList.contains('hidden')&&/^\d{4}$/.test(pin.value.trim())&&pin.value.trim()===activePin&&name.value.trim()&&!join.disabled){joinAttempted=true;join.click();}
 else if(composing||!name.value.trim())message.textContent='Time is up. Type your name, then tap Join my class.';
}
function begin(){
 const value=pin.value.trim();
 if(!/^\d{4}$/.test(value)){stop();activePin='';joinAttempted=false;time.textContent='30s';clock.dataset.urgent='false';message.textContent='Enter the class PIN to begin your 30 seconds.';return;}
 if(value===activePin)return;
 stop();activePin=value;joinAttempted=false;deadline=Date.now()+30000;message.textContent='Pick an avatar and type your name. Join when ready!';draw();timer=setInterval(draw,250);
}
pin.addEventListener('input',begin);name.addEventListener('compositionstart',()=>{composing=true;});name.addEventListener('compositionend',()=>{composing=false;});
join.addEventListener('click',()=>{if(/^\d{4}$/.test(pin.value.trim())&&name.value.trim()){joinAttempted=true;stop();message.textContent='Joining your classroom…';}},true);
const observe=new MutationObserver(()=>{if(box.classList.contains('hidden'))stop();else if(!deadline&&joinAttempted){message.textContent='Ready to join? Check your PIN and name, then tap Join my class.';}});observe.observe(box,{attributes:true,attributeFilter:['class']});
const oldConnect=connect;connect=function(role,credential={}){return oldConnect(role,role==='student'?{...credential,avatar:state.studentAvatar||selected}:credential);};
const oldHandle=handle;handle=function(d){if(d.type==='welcome'&&d.role==='student'){if(allowed.has(d.avatar))choose(d.avatar);stop();}oldHandle(d);if(d.type==='error'&&!box.classList.contains('hidden'))message.textContent='Check your PIN and name, then try again.';};
if(!box.classList.contains('hidden'))begin();
})();
