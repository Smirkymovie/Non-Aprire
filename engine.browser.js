// @ts-nocheck

function initGame() {
'use strict';
const $=s=>document.querySelector(s);
const chat=$('#chat'), choices=$('#choices'), clock=$('#clock'), hubClock=$('#hubClock');
const hubScreen=$('#hubScreen'), chatScreen=$('#chatScreen'), galleryScreen=$('#galleryScreen'), threadList=$('#threadList');
const contactName=$('#contactName'), contactStatus=$('#status'), toast=$('#messageToast'), headerAvatar=document.querySelector('.chatHeader .avatar');
const galleryFab=$('#galleryFab'), backGallery=$('#backGallery'), galleryGrid=$('#galleryGrid'), galleryEmpty=$('#galleryEmpty'), galleryClock=$('#galleryClock');
const mediaViewer=$('#mediaViewer'), mediaFull=$('#mediaFull'), mediaAudio=$('#mediaAudio'), audioViewerCard=$('#audioViewerCard'), audioViewerDuration=$('#audioViewerDuration'), mediaTitle=$('#mediaTitle'), mediaMeta=$('#mediaMeta'), closeMedia=$('#closeMedia');
const chapterTransition=$('#chapterTransition'), thresholdAudio=$('#thresholdAudio');

const audioNotice=$('#audioNotice');
function dismissAudioNotice(){
  if(!audioNotice)return;
  audioNotice.classList.add('leaving');
  setTimeout(()=>{try{audioNotice.remove()}catch(_){}},480);
}
if(audioNotice){
  // Keep the home hidden behind a real black layer for a brief launch notice.
  const reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  setTimeout(dismissAudioNotice,reduced?2250:3050);
  audioNotice.addEventListener('animationend',e=>{
    if(e.animationName==='audioNoticeReveal'||e.animationName==='audioNoticeRevealReduced')dismissAudioNotice();
  },{once:true});
}
window.addEventListener('pageshow',e=>{
  // Safari may restore a page from its back/forward cache; never leave the splash blocking the game.
  if(e.persisted&&audioNotice)dismissAudioNotice();
});
const KEY='nonaprire_v10_state', META='nonaprire_v10_meta', GALLERY_KEY='nonaprire_v10_gallery';
const START=60, END=48*60, LIMIT=(END-START)*1000;
let S={started:false,alive:true,ending:false,chapterDone:false,chapterReached:1,chapterPath:null,chapter2Active:false,chapter2Ending:null,chapterPauseSec:null,startAt:0,node:'intro',history:[],loops:0,threads:{},activeThread:null,storyBegun:false,firstMessageSent:false,threshold:null};
let clockTimer=null, deadlineTimer=null, busy=false, deathTimer=null, firstMessageTimer=null, toastTimer=null;
const choiceState={};
let unlockedMedia=[];
try{const g=JSON.parse(localStorage.getItem(GALLERY_KEY));if(Array.isArray(g))unlockedMedia=g}catch(_){}
const THREAD_META={
  unknown:{title:'NUMERO SCONOSCIUTO',status:'offline',avatar:'default'},
  anomaly:{title:'⌁¤⊘//?⌁',status:'online',avatar:'glitch'}
};
const MEDIA_CATALOG={
  window:{id:'window',src:'./scene-window.jpg',title:'Finestra',kind:'immagine ricevuta',mediaType:'image'},
  entry_photo_1:{id:'entry_photo_1',src:'./entry-photo-1.png',title:'Foto 1',kind:'immagine ricevuta',mediaType:'image'},
  entry_photo_2:{id:'entry_photo_2',src:'./entry-photo-2.png',title:'Foto 2',kind:'immagine ricevuta',mediaType:'image'},
  room_photo_bed:{id:'room_photo_bed',src:'./room-photo-bed.jpg',title:'Foto camera',kind:'foto scattata',mediaType:'image'},
  mirror_photo:{id:'mirror_photo',src:'./mirror-photo.jpg',title:'Foto specchio',kind:'foto scattata',mediaType:'image'},
  door_photo_1:{id:'door_photo_1',src:'./door-photo-1.png',title:'Porta 1',kind:'foto scattata',mediaType:'image'},
  door_photo_2:{id:'door_photo_2',src:'./door-photo-2.png',title:'Porta 2',kind:'foto scattata',mediaType:'image'},
  door_photo_3:{id:'door_photo_3',src:'./door-photo-3.png',title:'Porta 3',kind:'foto scattata',mediaType:'image'},
  door_photo_4:{id:'door_photo_4',src:'./door-photo-4.png',title:'Porta 4',kind:'foto scattata',mediaType:'image'},
  breath_20260929:{id:'breath_20260929',src:'./respiro_00_03.wav',title:'Registrazione',kind:'audio registrato',mediaType:'audio',dateLabel:'2026-09-29',durationLabel:'-00:03'},
  breath_20260930:{id:'breath_20260930',src:'./respiro_00_03.wav',title:'Registrazione',kind:'audio ricevuto',mediaType:'audio',dateLabel:'2026-09-30',durationLabel:'-00:03'}
};
function saveGallery(){try{localStorage.setItem(GALLERY_KEY,JSON.stringify(unlockedMedia))}catch(_){}}
function unlockMedia(id,overrides={}){const base=MEDIA_CATALOG[id]||{id,...overrides};const item={...base,...overrides,id};if(!item.src)return false;if(!unlockedMedia.some(x=>x.id===id)){unlockedMedia.push({...item,unlockedAt:gameSec()});saveGallery();if(!galleryScreen.classList.contains('hidden'))renderGallery();return true}return false}
window.unlockGameMedia=unlockMedia;
let META_STATE={loops:0,chapterReached:1,chapterPath:null};
try{
  const m=JSON.parse(localStorage.getItem(META));
  if(m&&typeof m==='object'){
    META_STATE={...META_STATE,...m};
    if(Number.isFinite(m.loops))S.loops=m.loops;
    if(Number.isFinite(m.chapterReached))S.chapterReached=m.chapterReached;
    if('chapterPath' in m)S.chapterPath=m.chapterPath;
  }
}catch(_){}
function normalizeState(){
  if(!S.threads||typeof S.threads!=='object')S.threads={};
  if(!('activeThread' in S))S.activeThread=null;
  if(!('storyBegun' in S))S.storyBegun=false;
  if(!('firstMessageSent' in S))S.firstMessageSent=false;
  if(!Number.isFinite(S.chapterReached))S.chapterReached=1;
  if(!('chapterPath' in S))S.chapterPath=null;
  if(!('chapter2Active' in S))S.chapter2Active=false;
  if(!('chapter2Ending' in S))S.chapter2Ending=null;
  if(!('chapterPauseSec' in S))S.chapterPauseSec=null;
  if(!('threshold' in S))S.threshold=null;
}
normalizeState();
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(_){}}
function saveMeta(extra={}){
  META_STATE={...META_STATE,loops:Number.isFinite(S.loops)?S.loops:(META_STATE.loops||0),chapterReached:S.chapterReached||1,chapterPath:S.chapterPath||null,...extra};
  try{localStorage.setItem(META,JSON.stringify(META_STATE))}catch(_){}
}
function elapsed(){return S.started?Math.max(0,Date.now()-S.startAt):0}
function gameSec(){return Math.min(END,START+Math.floor(elapsed()/1000))}
function fmt(n){const h=Math.floor(n/3600),m=Math.floor(n%3600/60),s=n%60;return [h,m,s].map(x=>String(x).padStart(2,'0')).join(':')}
function shortTime(n){const m=Math.floor(n%3600/60),s=n%60;return String(m).padStart(2,'0')+':'+String(s).padStart(2,'0')}
function updateClock(){const t=fmt(gameSec());if(clock)clock.textContent=t;if(hubClock)hubClock.textContent=t;if(galleryClock)galleryClock.textContent=t;if(S.started&&S.alive&&!S.ending&&!S.chapterDone&&elapsed()>=LIMIT)deadlineDeath()}
function startClock(){clearInterval(clockTimer);clearTimeout(deadlineTimer);clockTimer=setInterval(updateClock,250);deadlineTimer=setTimeout(deadlineDeath,Math.max(0,LIMIT-elapsed()+50));updateClock()}
function stopTimers(){clearInterval(clockTimer);clearTimeout(deadlineTimer);clearTimeout(firstMessageTimer);if(deathTimer)clearInterval(deathTimer);clockTimer=deadlineTimer=deathTimer=firstMessageTimer=null}
function scrollBottom(){requestAnimationFrame(()=>{if(chat)chat.scrollTop=chat.scrollHeight})}
function makeThread(id,title,status='offline',avatar){
  const meta=THREAD_META[id]||{title:id,status:'offline',avatar:'default'};
  if(!S.threads[id])S.threads[id]={id,title:title||meta.title,status:status||meta.status,avatar:avatar||meta.avatar||'default',messages:[],unread:0,lastAt:gameSec()};
  if(!S.threads[id].title)S.threads[id].title=title||meta.title;
  if(!S.threads[id].status)S.threads[id].status=status||meta.status;
  if(!S.threads[id].avatar)S.threads[id].avatar=avatar||meta.avatar||'default';
  return S.threads[id]
}
function mediaById(id){return unlockedMedia.find(x=>x.id===id)||MEDIA_CATALOG[id]||null}
function applyThreadIdentity(t){
  contactName.textContent=t.title;
  contactStatus.textContent=t.status||'offline';
  if(headerAvatar)headerAvatar.className='avatar'+((t.avatar==='glitch')?' glitch':'');
}
function threadHasMedia(threadId,mediaId){const t=S.threads[threadId];return !!(t&&t.messages&&t.messages.some(m=>m.mediaId===mediaId))}
function deliverAnomalyPhoto(which='entry_photo_1'){
  makeThread('anomaly');
  const item=MEDIA_CATALOG[which];
  if(!item||threadHasMedia('anomaly',which))return false;
  pushImageMessage('anomaly',which,{title:item.title,kind:item.kind},'them');
  return true;
}
function roomEvidencePhotoEl(item,who='me'){
  const wrap=document.createElement('button');
  wrap.type='button';
  wrap.className='roomEvidencePhoto '+who;
  wrap.setAttribute('aria-label','Apri immagine '+((item&&item.title)||'Foto camera'));
  const img=document.createElement('img');
  img.alt=(item&&item.title)||'Foto camera';
  img.src=((item&&item.src)||'./room-photo-bed.jpg')+'?ui=28';
  wrap.appendChild(img);
  const meta=document.createElement('span');
  meta.className='roomEvidencePhotoMeta';
  meta.textContent='📷 '+((item&&item.title)||'Foto camera');
  wrap.appendChild(meta);
  wrap.addEventListener('click',()=>item&&openMedia(item));
  img.addEventListener('load',()=>{
    requestAnimationFrame(()=>{
      try{wrap.scrollIntoView({block:'end',behavior:'auto'})}catch(_){scrollBottom()}
      setTimeout(()=>{chat.scrollTop=chat.scrollHeight},80)
    })
  },{once:true});
  return wrap;
}
function messageEl(m){
  if(m.roomEvidenceMediaId){
    const item=mediaById(m.roomEvidenceMediaId);
    return roomEvidencePhotoEl(item,m.who||'me');
  }
  if(m.mediaId){
    const item=mediaById(m.mediaId);
    if(item&&item.mediaType==='audio'){
      const wrap=document.createElement('div');
      wrap.className='msgAudio '+(m.who||'them');
      wrap.innerHTML='<div class="audioTop"><span class="audioGlyph">◉</span><strong></strong><span class="audioDuration"></span></div><audio controls preload="metadata"></audio><div class="audioDate"></div>';
      wrap.querySelector('strong').textContent=item.title||'Registrazione';
      wrap.querySelector('.audioDuration').textContent=item.durationLabel||'-00:03';
      wrap.querySelector('.audioDate').textContent=item.dateLabel||'';
      const audio=wrap.querySelector('audio');audio.src=item.src;audio.setAttribute('aria-label',(item.title||'Audio')+' '+(item.dateLabel||''));
      return wrap;
    }
    const wrap=document.createElement('button');wrap.type='button';wrap.className='msgMedia '+(m.who||'them');wrap.setAttribute('aria-label','Apri immagine '+((item&&item.title)||''));if(item){wrap.innerHTML='<img alt=""><span class="msgMediaMeta">📷 <b></b></span>';const img=wrap.querySelector('img');img.src=item.src;img.alt=item.title||'Immagine ricevuta';img.addEventListener('load',()=>setTimeout(scrollBottom,40),{once:true});img.addEventListener('error',()=>{wrap.classList.add('mediaLoadError');wrap.querySelector('.msgMediaMeta b').textContent='Foto non disponibile'}, {once:true});wrap.querySelector('b').textContent=item.title||'Foto';wrap.addEventListener('click',()=>openMedia(item))}return wrap
  }
  const d=document.createElement('div');d.className='msg '+(m.who||'sys');d.textContent=m.text;return d
}
function threadPreview(t){if(!t.messages.length)return 'Nuova conversazione';const m=t.messages[t.messages.length-1];if(m.mediaId){const item=mediaById(m.mediaId);return (m.who==='me'?'Tu: ':'')+((item&&item.mediaType==='audio')?'🎧 Audio':'📷 Foto')}return (m.who==='me'?'Tu: ':'')+(m.text||'').replace(/\s+/g,' ').slice(0,90)}
function renderHub(){threadList.replaceChildren();const arr=Object.values(S.threads).sort((a,b)=>(b.lastAt||0)-(a.lastAt||0));if(!arr.length){const e=document.createElement('div');e.id='emptyHub';e.className='emptyHub';e.innerHTML='<span class="emptyHubIcon" aria-hidden="true">•••</span><strong>Nessuna conversazione</strong><small>I nuovi messaggi compariranno qui.</small>';threadList.appendChild(e);return}for(const t of arr){const b=document.createElement('button');b.type='button';b.className='threadRow';b.dataset.thread=t.id;const unread=t.unread?'<span class="unreadBadge">'+Math.min(99,t.unread)+'</span>':'<span class="threadChevron">›</span>';b.innerHTML='<span class="threadAvatar" aria-hidden="true"></span><span class="threadMain"><span class="threadTop"><span class="threadName"></span><span class="threadTime"></span></span><span class="threadPreview"></span></span><span class="threadMeta">'+unread+'</span>';const avatarEl=b.querySelector('.threadAvatar');if(t.avatar==='glitch')avatarEl.classList.add('glitch');b.querySelector('.threadName').textContent=t.title;b.querySelector('.threadTime').textContent=shortTime(t.lastAt||gameSec());b.querySelector('.threadPreview').textContent=threadPreview(t);b.addEventListener('click',()=>openThread(t.id));threadList.appendChild(b)}}
function renderGallery(){galleryGrid.replaceChildren();if(!unlockedMedia.length){galleryEmpty.classList.remove('hidden');return}galleryEmpty.classList.add('hidden');for(const item of unlockedMedia.slice().reverse()){const b=document.createElement('button');b.type='button';b.className='galleryTile'+(item.mediaType==='audio'?' audioTile':'');if(item.mediaType==='audio'){b.innerHTML='<span class="galleryAudioIcon">◉</span><strong class="galleryAudioTitle"></strong><small class="galleryAudioDate"></small><span class="galleryBadge"></span>';b.querySelector('.galleryAudioTitle').textContent=item.durationLabel||'-00:03';b.querySelector('.galleryAudioDate').textContent=item.dateLabel||''}else{b.innerHTML='<img alt=""><span class="galleryBadge"></span>';const img=b.querySelector('img');img.src=item.src;img.alt=item.title||'Immagine sbloccata'}b.querySelector('.galleryBadge').textContent=item.kind||'file';b.addEventListener('click',()=>openMedia(item));galleryGrid.appendChild(b)}}
function openGallery(){S.activeThread=null;chatScreen.classList.add('hidden');hubScreen.classList.add('hidden');galleryScreen.classList.remove('hidden');renderGallery();updateClock();save()}
function openMedia(item){
  const isAudio=item.mediaType==='audio';
  mediaFull.classList.toggle('hidden',isAudio);audioViewerCard.classList.toggle('hidden',!isAudio);
  if(isAudio){mediaFull.removeAttribute('src');mediaAudio.src=item.src;audioViewerDuration.textContent=item.durationLabel||'-00:03'}else{mediaAudio.pause();mediaAudio.removeAttribute('src');mediaFull.src=item.src;mediaFull.alt=item.title||'Immagine'}
  mediaTitle.textContent=item.title|| (isAudio?'Audio':'Immagine');
  const date=item.dateLabel?(' · '+item.dateLabel):'';mediaMeta.textContent=(item.kind||'file')+date;
  mediaViewer.classList.remove('hidden')
}
function closeMediaViewer(){mediaViewer.classList.add('hidden');mediaAudio.pause();mediaAudio.removeAttribute('src');mediaFull.removeAttribute('src');mediaTitle.textContent='';mediaMeta.textContent=''}
function renderChoiceDOM(list){choices.replaceChildren();if(!list||S.ending||S.chapterDone)return;for(const c of list){const b=document.createElement('button');b.type='button';b.className='choice '+(c.action?'action':'');b.textContent=c.label;b.addEventListener('click',()=>{if(c.thresholdAudioCount)thresholdListen(c.thresholdAudioCount);pick(c)},{once:true});choices.appendChild(b)}}
function renderThread(id){const t=S.threads[id];if(!t)return;chat.replaceChildren();for(const m of t.messages)chat.appendChild(messageEl(m));applyThreadIdentity(t);renderChoiceDOM(choiceState[id]||[]);scrollBottom()}
function openHub(){S.activeThread=null;chatScreen.classList.add('hidden');galleryScreen.classList.add('hidden');mediaViewer.classList.add('hidden');hubScreen.classList.remove('hidden');renderHub();save()}
function openThread(id){const t=S.threads[id];if(!t)return;S.activeThread=id;t.unread=0;hubScreen.classList.add('hidden');galleryScreen.classList.add('hidden');mediaViewer.classList.add('hidden');chatScreen.classList.remove('hidden');renderThread(id);save();if(id==='unknown'&&!S.storyBegun&&!S.ending&&!S.chapterDone){S.storyBegun=true;save();setTimeout(()=>go('intro'),260)}}
function showToast(t,m){
  if(S.activeThread===t.id||!S.started)return;
  clearTimeout(toastTimer);
  const isAnomaly=t.id==='anomaly';
  toast.className='messageToast'+(isAnomaly?' anomalyToast':'');
  toast.innerHTML='<div class="toastAvatar" aria-hidden="true"></div><div class="toastCopy"><strong></strong><span></span></div>';
  toast.querySelector('strong').textContent=t.title;
  toast.querySelector('span').textContent=m.text||'Nuovo messaggio';
  if(isAnomaly)toast.querySelector('.toastAvatar').classList.add('glitch');
  toast.classList.remove('hidden');
  try{if(isAnomaly&&navigator.vibrate)navigator.vibrate([90,55,90])}catch(_){}
  toastTimer=setTimeout(()=>toast.classList.add('hidden'),isAnomaly?2900:2400)
}
function pushMessage(threadId,text,who='sys'){const t=makeThread(threadId);const m={text,who,at:gameSec()};t.messages.push(m);t.lastAt=m.at;if(S.activeThread===threadId&&!chatScreen.classList.contains('hidden')){chat.appendChild(messageEl(m));scrollBottom()}else{t.unread=(t.unread||0)+1;renderHub();showToast(t,m)}save();return m}
function add(text,who='sys',delay=0,threadId='unknown'){return new Promise(resolve=>setTimeout(()=>{if(text)pushMessage(threadId,text,who);resolve()},delay))}
function pushImageMessage(threadId,id,overrides={},who='them'){unlockMedia(id,overrides);const item=mediaById(id);if(!item)return null;const t=makeThread(threadId);const m={mediaId:id,who,at:gameSec()};t.messages.push(m);t.lastAt=m.at;if(S.activeThread===threadId&&!chatScreen.classList.contains('hidden')){const el=messageEl(m);chat.appendChild(el);scrollBottom();setTimeout(scrollBottom,120);setTimeout(scrollBottom,450)}else{t.unread=(t.unread||0)+1;renderHub();showToast(t,{text:'Ti ha inviato una nuova foto.'})}save();return m}
window.sendGameImage=pushImageMessage;
function pushRoomEvidencePhoto(threadId='unknown'){
  const id='room_photo_bed';
  unlockMedia(id,{title:'Foto camera',kind:'foto scattata',mediaType:'image'});
  const item=mediaById(id)||MEDIA_CATALOG[id];
  const t=makeThread(threadId);
  const m={roomEvidenceMediaId:id,who:'me',at:gameSec()};
  t.messages.push(m);
  t.lastAt=m.at;
  if(S.activeThread===threadId&&!chatScreen.classList.contains('hidden')){
    const el=roomEvidencePhotoEl(item,'me');
    chat.appendChild(el);
    requestAnimationFrame(()=>{
      chat.scrollTop=chat.scrollHeight;
      try{el.scrollIntoView({block:'end',behavior:'auto'})}catch(_){}
    });
    setTimeout(()=>{chat.scrollTop=chat.scrollHeight},120);
    setTimeout(()=>{chat.scrollTop=chat.scrollHeight},500);
  }else{
    t.unread=(t.unread||0)+1;
    renderHub();
  }
  save();
  return m;
}
window.sendRoomEvidencePhoto=pushRoomEvidencePhoto;
function pushAudioMessage(threadId,id,overrides={},who='them'){unlockMedia(id,overrides);const item=mediaById(id);if(!item)return null;const t=makeThread(threadId);const m={mediaId:id,who,at:gameSec()};t.messages.push(m);t.lastAt=m.at;if(S.activeThread===threadId&&!chatScreen.classList.contains('hidden')){chat.appendChild(messageEl(m));scrollBottom()}else{t.unread=(t.unread||0)+1;renderHub();showToast(t,{text:'Ti ha inviato un nuovo audio.'})}save();return m}
window.sendGameAudio=pushAudioMessage;
function clearChoices(threadId='unknown'){choiceState[threadId]=[];if(S.activeThread===threadId)choices.replaceChildren()}
function renderChoices(list,threadId='unknown'){choiceState[threadId]=list||[];if(S.activeThread===threadId){renderChoiceDOM(choiceState[threadId]);requestAnimationFrame(()=>requestAnimationFrame(scrollBottom))}}
async function pick(c){if(busy||S.ending||S.chapterDone)return;busy=true;const threadId=S.activeThread||'unknown';const label=c.label;clearChoices(threadId);S.history.push({node:S.node,choice:label,at:gameSec(),thread:threadId});save();await add(label,'me',0,threadId);if(c.death){busy=false;return die(c.death,c.deathRule)}if(c.run){busy=false;return c.run()}if(c.end){busy=false;return chapterEnd()}busy=false;return go(c.next)}
async function go(id){
  if(S.ending||S.chapterDone)return;
  const node=NODES[id];
  if(!node)return failSafe('Il filo della conversazione si interrompe. Il telefono vibra una volta, poi compare un nuovo messaggio.');
  const threadId=node.thread||'unknown';
  S.node=id;save();clearChoices(threadId);
  const msgs=typeof node.msgs==='function'?node.msgs():node.msgs;
  for(const m of (msgs||[]))await add(m.text,m.who||'sys',m.delay??420,threadId);
  if(node.effect)await node.effect();
  if(S.ending||S.chapterDone)return;
  if(node.chapter2End)return chapter2End(node.chapter2End);
  if(node.end)return chapterEnd();
  const nodeChoices=typeof node.choices==='function'?node.choices():node.choices;
  if(!nodeChoices||nodeChoices.length===0)return failSafe('Per qualche secondo non succede nulla. Poi il numero sconosciuto scrive di nuovo.');
  renderChoices(nodeChoices,threadId);
}
async function failSafe(text){await add(text,'sys',500,'unknown');if(S.chapter2Active&&isAlternatePath(S.chapterPath)){await add('Il segnale è instabile. Torna all’ultima verifica.','them',450,'unknown');renderChoices([C('Riprendo la verifica','a2_'+S.chapterPath+'_investigate',true)],'unknown');return}await add('Non restare fermo. Vai verso l’ingresso.','them',450,'unknown');renderChoices([{label:'Vado verso l’ingresso.',action:true,next:'entry_final'},{label:'Resto dove sono e ascolto.',action:true,next:'listen_final'}],'unknown')}
function contextualDeadline(){
  const n=S.node;
  if(S.chapter2Active&&isAlternatePath(S.chapterPath))return ALTERNATE_ARCS[S.chapterPath].deadline;
  if(/^t2_/.test(n))return 'Alle 00:48 tutte le porte della casa si aprono nello stesso istante. Dietro ognuna c’è lo stesso corridoio. Da ogni direzione, i tuoi passi cominciano a venire verso di te.';
  if(/bed|room|mirror/.test(n))return 'Alle 00:48 lo schermo nella camera si accende. Nel vetro nero compare il tuo riflesso, ma continua a muoversi quando tu ti fermi.';
  if(/door|entry/.test(n))return 'Alle 00:48 la serratura scatta. Non dall’esterno. La porta si apre lentamente verso di te e, dietro, c’è il corridoio di casa tua.';
  if(/wall|listen|ceiling/.test(n))return 'Alle 00:48 i colpi tornano. Non arrivano più dalla parete: arrivano da dentro il telefono che tieni in mano.';
  return 'Alle 00:48 tutti i rumori cessano. Nel display vedi per un istante qualcuno fermo esattamente alle tue spalle.';
}
async function deadlineDeath(){if(!S.started||!S.alive||S.ending||S.chapterDone)return;await die(contextualDeadline(),'hai aspettato troppo')}
function thresholdDeathRule(explicit){
  if(explicit)return explicit;
  const n=String(S.node||'');
  if(/bath_check|after_serious|final_question/.test(n))return 'hai aspettato davanti a una soglia attiva';
  if(/serious_inspect|final_explain|orientation_test/.test(n))return 'hai bloccato una geometria impossibile con il corpo';
  if(/anomaly|bath_trust/.test(n))return 'hai seguito un’istruzione non verificata';
  if(/^t2_/.test(n))return 'hai attraversato o toccato senza due prove concordanti';
  return null;
}
async function die(text,deathRule=null){if(S.ending||S.chapterDone)return;if(S.chapter2Active&&isAlternatePath(S.chapterPath))saveMeta({alternateDeaths:{...(META_STATE.alternateDeaths||{}),[S.chapterPath]:deathRule||'non hai confrontato due prove prima di agire'}});if(/^t2_/.test(String(S.node||'')))saveMeta({lastThresholdDeath:thresholdDeathRule(deathRule)});S.ending=true;S.alive=false;clearChoices('unknown');clearTimeout(deadlineTimer);save();if(S.threads.unknown)openThread('unknown');await add(text,'sys',450,'unknown');const box=document.createElement('div');box.className='deadBattery';box.innerHTML='<div class="deadBatteryRow"><span class="deadBatteryIcon" aria-hidden="true">🪫</span><div><strong>BATTERIA SCARICA</strong><span>0%</span></div></div><p class="deathCountdown">Il loop ricomincia tra <b>15</b> secondi…</p><small>Puoi scorrere la chat e rileggere cosa è successo.</small>';chat.appendChild(box);scrollBottom();let left=15;const n=box.querySelector('b');deathTimer=setInterval(()=>{left--;if(n)n.textContent=Math.max(0,left);if(left<=0){clearInterval(deathTimer);deathTimer=null;resetLoop()}},1000)}
function defaultThresholdState(){
  return {trust:0,sceptic:false,caughtSmallError:false,directionClue:false,geometryClue:false,closedAfterOpen:false,marked:false,loopClue:false,anomalyClue:false,noneClue:false,independent:false,leftDoorOpen:false,bathUnlatched:false,opened:0,visualEvidence:false,physicalEvidence:false,audioEvidence:false,recordingHandled:false,recordingSaved:false,recordingDeleted:false,recordingReplayed:false,thresholdPressure:0,stabilized:false,verificationUsed:false};
}
function thresholdState(){if(!S.threshold||typeof S.threshold!=='object')S.threshold=defaultThresholdState();return S.threshold}
function tMut(fn){const st=thresholdState();if(typeof fn==='function')fn(st);save();return st}
function isThresholdActive(){return !!(S.chapter2Active&&S.chapterPath==='threshold'&&String(S.node||'').startsWith('t2_'))}
function thresholdRepeat(){return (META_STATE.thresholdAttempts||0)>0||!!META_STATE.lastThresholdDeath}
function thresholdPressure(){return Number(thresholdState().thresholdPressure)||0}
function thresholdKnocks(count){
  const rate=16000,n=rate*4,b=new Uint8Array(44+n*2),v=new DataView(b.buffer);
  const tag=(p,t)=>{for(let i=0;i<t.length;i++)b[p+i]=t.charCodeAt(i)};
  tag(0,'RIFF');v.setUint32(4,36+n*2,true);tag(8,'WAVE');tag(12,'fmt ');v.setUint32(16,16,true);
  v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);tag(36,'data');v.setUint32(40,n*2,true);
  const times=count===4?[.18,.85,1.65,2.45]:[.85,1.65,2.45];
  let seed=12345;
  for(let i=0;i<n;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;let y=0;for(const t of times){const d=i/rate-t;if(d>=0&&d<.35)y+=Math.exp(-d*19)*(.48*Math.sin(2*Math.PI*105*d)+.22*Math.sin(2*Math.PI*237*d)+.18*(seed/2147483648-1)*Math.exp(-d*35));}v.setInt16(44+i*2,Math.max(-32767,Math.min(32767,Math.round(y*29000))),true)}
  let raw='';for(let i=0;i<b.length;i+=8192)raw+=String.fromCharCode(...b.subarray(i,i+8192));
  return 'data:audio/wav;base64,'+btoa(raw);
}
function thresholdListen(count){try{const audio=new Audio(thresholdKnocks(count));audio.volume=.75;audio.play().catch(()=>{});}catch(_){}}
function thresholdSaveRecording(){pushAudioMessage('unknown','threshold_four_knocks',{src:thresholdKnocks(4),title:'Quattro colpi',kind:'audio registrato',mediaType:'audio',durationLabel:'00:04'},'me')}
function thresholdEvidenceCount(){const st=thresholdState();return ['visualEvidence','physicalEvidence','audioEvidence'].filter(k=>st[k]).length}
function thresholdFinalChoices(){
  const st=thresholdState();
  const corroborated=thresholdEvidenceCount()>=2;
  const out=[];
  if(thresholdPressure()>=2&&!st.stabilized)return [
    C('Appoggio il telefono sul pavimento, fuori dall’ombra, e verifico la soglia.','t2_stabilize',true),
    D('Attraverso mentre il telefono continua a vibrare.','La vibrazione si trasferisce alle assi sotto i tuoi piedi. Il corridoio si piega e il tuo corpo resta incastrato tra due pavimenti.'),
    C('Seguo ugualmente il Numero Sconosciuto.','t2_end_enter',true)
  ];
  if(!corroborated&&!st.verificationUsed)out.push(C('Prima incrocio un’altra prova.','t2_last_verification',true));
  if(st.directionClue&&corroborated)out.push(R('Incrocio le prove e chiudo dal lato da cui si è aperta.','t2_end_closed',x=>{x.finalIntent='closed'},true));
  else out.push(D('La accompagno chiudendola lentamente, senza lasciarla sbattere.','La porta segue la tua mano senza opporre resistenza. A metà corsa senti però una seconda mano accompagnarla dall’altro lato. Quando si chiude, sei tu a trovarti dalla parte che non riconosci.'));
  if((st.loopClue||st.marked)&&corroborated)out.push(R('Le due prove coincidono: attraverso senza richiudere.','t2_end_beyond',x=>{x.finalIntent='beyond'},true));
  else out.push(D('Attraverso mentre la fessura è ancora stretta, così non lascio spazio a nient’altro.','Passi di lato, cercando di occupare quasi tutta la fessura. Per un istante sembra funzionare. Poi senti qualcosa attraversare nello spazio esatto che il tuo corpo non può occupare. Quando ti volti, la porta è già chiusa e tu non sei più solo.'));
  if(st.directionClue&&st.anomalyClue&&corroborated)out.push(R('La apro nel verso opposto e aspetto che sia l’altra cosa ad attraversare.','t2_end_reverse',x=>{x.finalIntent='reverse'},true));
  out.push(R('Seguo il consiglio del Numero Sconosciuto: la apro verso casa.','t2_end_enter',x=>{x.finalIntent='enter'},true));
  if(st.noneClue&&corroborated)out.push(R('Spengo lo schermo. Non uso nessuna porta.','t2_end_none',x=>{x.finalIntent='none'},true));
  else out.push(D('Resto immobile e spengo lo schermo per non darle una direzione.','Nel buio non fai un passo. È il corridoio a muoversi. Quando riaccendi lo schermo, sei davanti alla stessa porta, ma sul display l’orologio corre al contrario. Dietro di te qualcuno accende il proprio telefono.'));
  return out;
}
const R=(label,next,mutate,action=false)=>({label,next,action,run:async()=>{tMut(mutate);return go(next)}});
async function chapter2End(info){
  if(S.chapterDone||S.ending)return;
  S.chapterDone=true;
  S.chapter2Active=false;
  S.chapter2Ending=info.id;
  clearChoices('unknown');
  stopTimers();
  save();
  if(isAlternatePath(S.chapterPath))saveMeta({chapterReached:2,chapterPath:S.chapterPath,alternateEndings:{...(META_STATE.alternateEndings||{}),[S.chapterPath]:info.id}});
  else saveMeta({chapterReached:2,chapterPath:'threshold',lastThresholdEnding:info.id});
  if(S.threads.unknown)openThread('unknown');
  const box=document.createElement('div');
  box.className='chapterEnd chapterTwoEnd';
  box.innerHTML='<strong>CAPITOLO 2 COMPLETATO</strong><p></p><small></small>';
  box.querySelector('p').textContent=info.title;
  box.querySelector('small').textContent=info.note||'Questo finale aprirà un percorso diverso nel Capitolo 3.';
  chat.appendChild(box);
  scrollBottom();
  const again=document.createElement('button');
  again.type='button';again.className='choice chapterContinue';again.textContent='RIGIOCA — '+(isAlternatePath(S.chapterPath)?ALTERNATE_ARCS[S.chapterPath].title:'LA SOGLIA');
  again.addEventListener('click',()=>isAlternatePath(S.chapterPath)?restartAlternateLoop():restartThresholdLoop(),{once:true});
  choices.appendChild(again);
}
function prepareThresholdChapter2({preserveThreads=true,resumeSec=START}={}){
  stopTimers();
  const loops=S.loops||0;
  const previousThreads=preserveThreads?S.threads:{};
  const safeResume=Math.max(START,Math.min(END,Number.isFinite(resumeSec)?resumeSec:START));
  S={started:true,alive:true,ending:false,chapterDone:false,chapterReached:2,chapterPath:'threshold',chapter2Active:true,chapter2Ending:null,chapterPauseSec:null,startAt:Date.now()-((safeResume-START)*1000),node:'t2_start',history:[],loops,threads:previousThreads||{},activeThread:null,storyBegun:true,firstMessageSent:true,threshold:defaultThresholdState()};
  for(const k of Object.keys(choiceState))delete choiceState[k];
  $('#overlay').classList.add('hidden');
  chat.replaceChildren();choices.replaceChildren();
  chatScreen.classList.add('hidden');galleryScreen.classList.add('hidden');hubScreen.classList.remove('hidden');
  renderHub();startClock();save();saveMeta({chapterReached:2,chapterPath:'threshold'});
  setTimeout(()=>go('t2_start'),650);
}
function restartThresholdLoop(){
  const loops=(S.loops||0)+1;
  S.loops=loops;
  saveMeta({loops,chapterReached:2,chapterPath:'threshold',thresholdAttempts:(META_STATE.thresholdAttempts||0)+1});
  prepareThresholdChapter2({preserveThreads:false});
}
function restartChapter1PreserveKnowledge(){
  stopTimers();
  const loops=(S.loops||0)+1;
  META_STATE={loops,chapterReached:1,chapterPath:null};
  try{localStorage.setItem(META,JSON.stringify(META_STATE))}catch(_){}
  localStorage.removeItem(KEY);
  location.reload();
}
function sleep(ms){return new Promise(r=>setTimeout(r,ms))}
async function playThresholdTransition(){
  if(!chapterTransition||chapterTransition.dataset.running==='1')return;
  chapterTransition.dataset.running='1';
  S.chapterReached=2;
  S.chapterPath='threshold';
  save();
  menuPanel?.classList.add('hidden');
  confirmPanel?.classList.add('hidden');
  toast?.classList.add('hidden');
  chapterTransition.classList.remove('hidden','glitching');
  chapterTransition.setAttribute('aria-hidden','false');
  void chapterTransition.offsetWidth;
  chapterTransition.classList.add('playing');
  if(thresholdAudio){
    try{thresholdAudio.pause();thresholdAudio.currentTime=0;thresholdAudio.volume=.86;await thresholdAudio.play()}catch(_){}
  }
  // The hub is revealed underneath during the final visual tear, not through a fade.
  await sleep(2720);
  openHub();
  chapterTransition.classList.add('glitching');
  try{if(navigator.vibrate)navigator.vibrate([22,22,38])}catch(_){}
  await sleep(420);
  chapterTransition.classList.add('hidden');
  chapterTransition.classList.remove('playing','glitching');
  chapterTransition.setAttribute('aria-hidden','true');
  chapterTransition.dataset.running='0';
  if(thresholdAudio){try{thresholdAudio.pause();thresholdAudio.currentTime=0}catch(_){}}
  const resumeSec=Number.isFinite(S.chapterPauseSec)?S.chapterPauseSec:START;
  prepareThresholdChapter2({preserveThreads:true,resumeSec});
}
function continueDoorChapter2(){
  if(S.node!=='entry_close')return;
  playThresholdTransition();
}
async function chapterEnd(){
  if(S.chapterDone||S.ending)return;
  const endingNode=S.node;
  const nextPath=CHAPTER_TWO_PATHS[endingNode]||null;
  const isDoorEnding=nextPath==='threshold';
  S.chapterDone=true;
  S.chapterPauseSec=gameSec();
  if(nextPath){S.chapterReached=2;S.chapterPath=nextPath;saveMeta({chapterReached:2,chapterPath:nextPath})}
  clearChoices('unknown');
  stopTimers();
  save();
  if(S.threads.unknown)openThread('unknown');
  await add('Il telefono smette di vibrare. Per la prima volta dall’inizio della notte, il silenzio non sembra una minaccia.','sys',600,'unknown');
  const box=document.createElement('div');
  box.className='chapterEnd';
  box.innerHTML=nextPath
    ?'<strong>CAPITOLO 1 COMPLETATO</strong><p>Per questa notte, non puoi andare oltre.</p><small>Il prossimo arco è pronto.</small>'
    :'<strong>CAPITOLO 1 COMPLETATO</strong><p>Hai raggiunto la fine del contenuto disponibile.</p><small>Il Capitolo 2 di questo percorso è ancora in sviluppo.</small>';
  chat.appendChild(box);
  scrollBottom();
  if(nextPath){
    const next=document.createElement('button');
    next.type='button';
    next.className='choice chapterContinue';
    next.textContent='CONTINUA — CAPITOLO 2';
    next.addEventListener('click',()=>nextPath==='threshold'?continueDoorChapter2():playAlternateTransition(nextPath),{once:true});
    choices.appendChild(next);
  }
  const b=document.createElement('button');
  b.type='button';
  b.className='choice';
  b.textContent='RICOMINCIA IL CAPITOLO 1';
  b.addEventListener('click',resetLoop,{once:true});
  choices.appendChild(b)
}
function resetLoop(){
  if(S.chapterReached>=2&&isAlternatePath(S.chapterPath)&&String(S.node||'').startsWith('a2_'))return restartAlternateLoop();
  if(isThresholdActive()||S.chapterPath==='threshold'&&S.chapterReached>=2&&String(S.node||'').startsWith('t2_'))return restartThresholdLoop();
  stopTimers();
  const loops=(S.loops||0)+1;S.loops=loops;saveMeta({loops,chapterReached:1,chapterPath:null});
  localStorage.removeItem(KEY);location.reload();
}
function resetAll(){stopTimers();localStorage.removeItem(KEY);localStorage.removeItem(META);localStorage.removeItem(GALLERY_KEY);location.reload()}
const C=(label,next,action=false)=>({label,next,action});
const D=(label,death,action=true,deathRule=null)=>({label,death,action,deathRule});
const M=(text,who='sys',delay=420)=>({text,who,delay});
const NODES={
intro:{msgs:[M('Controlla la porta d’ingresso. Assicurati che sia chiusa.','them',650)],choices:[C('“Chi sei?”','who'),C('“Perché?”','why'),C('Controllo la porta.','door_check',true),C('Ignoro il messaggio.','ignore',true)]},
who:{msgs:[M('Non importa ancora.','them'),M('Tra poco sentirai tre colpi. Se la porta non è chiusa, non avremo molto tempo.','them',600)],choices:[C('“Come fai a saperlo?”','knows'),C('Controllo la porta.','door_check',true),C('Aspetto i colpi.','wait_knock',true)]},
why:{msgs:[M('Perché tra poco sentirai tre colpi.','them'),M('Qualunque voce sentirai dopo, non aprire.','them')],choices:[C('Controllo la porta.','door_check',true),C('Aspetto i colpi.','wait_knock',true),C('Provo a chiamare il 112.','call_112',true)]},
knows:{msgs:[M('Perché li ho già aspettati.','them'),M('La prima volta ho aperto.','them',550)],choices:[C('“La prima volta?”','first_time'),C('Controllo la porta.','door_check',true)]},
first_time:{msgs:[M('Non posso spiegartelo in un messaggio.','them'),M('Prima ascolta i colpi. Poi decidi se credermi.','them')],choices:[C('Controllo la porta.','door_check',true),C('Resto fermo e aspetto.','wait_knock',true)]},
call_112:{msgs:[M('Nessun servizio.','sys'),M('Il numero sconosciuto scrive prima che tu possa riprovare.','sys'),M('La rete non ti aiuterà stanotte.','them')],choices:[C('“Come lo sai?”','knows'),C('Controllo la porta.','door_check',true),D('Apro la porta e cerco aiuto.','La maniglia scende prima che tu riesca a toccarla. La porta si apre verso l’interno. Dall’altra parte non c’è il pianerottolo.') ]},
door_check:{msgs:[M('La porta è chiusa a chiave.','sys'),M('TOC.  TOC.  TOC.','sys',1100),M('Allontanati dalla porta.','them')],choices:[C('Guardo dallo spioncino.','peephole',true),C('“Chi è?”','voice'),C('Mi allontano in silenzio.','back_away',true)]},
wait_knock:{msgs:[M('Aspetti.','sys'),M('TOC.  TOC.  TOC.','sys',1200),M('Adesso sai che non stavo mentendo.','them')],choices:[C('Guardo dallo spioncino.','peephole',true),C('“Chi è?”','voice'),C('Mi allontano in silenzio.','back_away',true)]},
ignore:{msgs:[M('Posi il telefono.','sys'),M('TOC.  TOC.  TOC.','sys',1200),M('Il telefono vibra di nuovo.','sys'),M('NON APRIRE.','them')],choices:[C('Guardo dallo spioncino.','peephole',true),C('Mi allontano dalla porta.','back_away',true),D('Apro la porta.','La porta si apre senza resistenza. Sul pianerottolo non c’è nessuno. Poi senti la porta chiudersi alle tue spalle.') ]},
peephole:{msgs:[M('Avvicini l’occhio allo spioncino.','sys'),M('Il pianerottolo è vuoto. Ma la luce davanti alla tua porta è spenta. Tutte le altre sono accese.','sys',650),M('Non guardare una seconda volta.','them')],choices:[C('Mi allontano.','hall_a',true),C('“Perché non devo guardare?”','proof'),D('Guardo di nuovo.','Lo spioncino è completamente nero. Poi qualcosa batte tre volte sul vetro, dall’interno.') ]},
voice:{msgs:[M('“Chi è?”','sys'),M('Dall’altra parte arriva la tua voce.','sys',700),M('«Sono io. Aprimi.»','sys',600),M('Non risponderle.','them')],choices:[C('Mi allontano senza parlare.','hall_a',true),C('“Sei tu quello fuori?”','proof'),D('“Dimmi qualcosa che solo io so.”','La voce dietro la porta risponde con una frase che ricordi di aver pensato, ma mai detto. La serratura scatta.') ]},
back_away:{msgs:[M('Ti allontani. I colpi cessano.','sys'),M('Dal fondo della casa arriva una vibrazione breve.','sys',700)],choices:[C('Controllo il corridoio.','hall_a',true),C('“Adesso dimmi chi sei.”','proof')]},
proof:{msgs:[M('Se te lo dicessi adesso, penseresti che sto mentendo.','them'),M('Vai in bagno. Guarda lo specchio, ma non accendere la luce.','them',600)],choices:[C('Vado in bagno.','bathroom',true),C('Non mi fido. Controllo il corridoio.','hall_a',true)]},
hall_a:{msgs:[M('Il corridoio è vuoto.','sys'),M('La porta della camera da letto è socchiusa. Prima era chiusa.','sys',650)],choices:[C('Guardo dentro senza entrare.','bed_glance',true),C('Vado in bagno.','bathroom',true),C('Cerco da dove arriva la vibrazione.','wall',true)]},
bathroom:{msgs:[M('Il bagno è buio. Nello specchio distingui appena il tuo viso.','sys'),M('Il telefono vibra.','sys'),M('Guarda la tua mano sinistra.','them')],choices:[C('Guardo la mano.','hand',true),C('Esco subito dal bagno.','hall_b',true)]},
hand:{msgs:[M('Sul polso c’è un’evidente bruciatura che non ricordi di esserti fatta.','sys'),M('Sul bordo dello specchio, nella condensa, qualcuno ha scritto: “NON È LA PRIMA”.','sys',700)],choices:[C('“Sei stato tu?”','identity'),C('Esco e controllo la camera.','bed_glance',true)]},
identity:{msgs:[M('Sì. Ma non stanotte.','them'),M('Sono te. Non quello che sei adesso.','them',650),M('Non devi credermi. Devi solo ricordare quello che vedi.','them')],choices:[C('“Cosa devo ricordare?”','remember'),C('Non gli credo. Esco dal bagno.','hall_b',true)]},
remember:{msgs:[M('Quale porta cambia posizione. Da dove arrivano i colpi. E cosa stai facendo quando l’orologio smette di essere dalla tua parte.','them')],choices:[C('Controllo la camera da letto.','bed_glance',true),C('Cerco da dove arrivano i colpi.','wall',true)]},
wall:{msgs:[M('Appoggi l’orecchio alla parete.','sys'),M('Senti un ronzio basso, come un telefono in vibrazione molto lontano.','sys',650),M('Poi tre colpi si spostano lungo il muro, verso la camera.','sys',700)],choices:[C('Seguo i colpi.','bed_glance',true),C('Mi sposto nella direzione opposta.','hall_b',true),C('Appoggio il telefono alla parete.','wall_phone',true)]},
wall_phone:{msgs:[M('Appoggi il telefono al muro.','sys'),M('Lo schermo si accende da solo. Per un istante compare una chiamata in uscita verso il tuo stesso numero.','sys',700),M('La chiamata termina prima che tu possa toccare nulla.','sys')],choices:[C('Vado verso la camera.','bed_glance',true),C('Vado verso l’ingresso.','entry_final',true)]},
bed_glance:{msgs:[M('Dalla soglia vedi il letto.','sys'),M('Sopra le coperte c’è un secondo telefono acceso.','sys',650),M('Sul suo schermo è aperta la stessa conversazione.','sys',600)],choices:[C('Resto sulla soglia e leggo lo schermo.','second_phone',true),C('Mi allontano dalla camera.','hall_b',true),D('Entro e prendo il secondo telefono.','Appena tocchi il secondo telefono, quello nella tua mano si spegne. Dal corridoio arriva la tua voce: «Finalmente.»') ]},
second_phone:{msgs:[M('Sullo schermo dell’altro telefono c’è un messaggio non ancora arrivato sul tuo.','sys'),M('«Quando senti la sedia, non guardare in alto.»','sys',650),M('Un secondo dopo, dal soffitto arriva il rumore di una sedia trascinata.','sys',850)],choices:[C('Non guardo in alto e torno nel corridoio.','hall_b',true),C('“Cosa c’è sopra di me?”','ceiling_answer'),D('Guardo il soffitto.','Una crepa compare esattamente sopra di te. Si apre come una palpebra. Qualcosa dall’altra parte guarda giù.') ]},
ceiling_answer:{msgs:[M('Nel mio appartamento non c’era niente.','them'),M('Nel tuo, adesso, non ne sono più sicuro.','them',600)],choices:[C('Mi allontano dalla camera.','hall_b',true),C('Vado verso l’ingresso.','entry_final',true)]},
hall_b:{msgs:[M('Le luci del corridoio si spengono una alla volta.','sys'),M('L’ultima rimasta accesa è quella vicino all’ingresso.','sys',700),M('Il numero sconosciuto scrive una sola frase.','sys'),M('Adesso scegli dove vuoi essere quando cambia tutto.','them')],choices:[C('Vado verso l’ingresso.','entry_final',true),C('Resto nel corridoio e ascolto.','listen_final',true),C('Torno davanti alla camera.','room_final',true),C('Torno alla parete da cui arrivava la vibrazione.','wall_final',true),C('Torno davanti allo specchio del bagno.','mirror_final',true)]},
entry_final:{msgs:[M('Raggiungi l’ingresso. La porta è ancora chiusa.','sys'),M('Il telefono vibra di nuovo. Ma non è il numero sconosciuto.','sys',700),M('Nell’hub compare una nuova conversazione.','sys',700)],effect:async()=>{deliverAnomalyPhoto('entry_photo_1')},choices:[C('Non mi volto. Salvo la foto.','entry_evidence',true),C('Mi volto subito.','entry_turn',true),C('“Cosa devo fare con questa foto?”','entry_question')]},
entry_question:{msgs:[M('Non te l’ho inviata io.','them'),M('Ma se è arrivata adesso, allora qualcuno ti sta già guardando da dentro il corridoio.','them',650),M('Non voltarti finché non hai deciso cosa farne.','them',650)],choices:[C('Non mi volto. Salvo la foto.','entry_evidence',true),C('Mi volto subito.','entry_turn',true)]},
entry_turn:{msgs:[M('Ti volti di scatto.','sys'),M('Il corridoio è vuoto.','sys',650),M('Un attimo dopo, la nuova conversazione si aggiorna da sola.','sys',700),M('Nella seconda foto sei girato verso l’obiettivo. Dietro di te c’è una sagoma.','sys',780)],effect:async()=>{deliverAnomalyPhoto('entry_photo_2')},choices:[C('Salvo anche la seconda foto.','entry_evidence',true),C('“Chi c’è dietro di me?”','entry_truth')]},
entry_evidence:{msgs:[M('Salvi la foto nella galleria del telefono.','sys'),M('Il numero sconosciuto risponde quasi subito.','sys',550),M('Bene. Adesso hai una prova che non dipende dalla porta.','them',650),M('Se la notte ricomincia, questa conversazione potrebbe comparire prima del resto.','them',650)],choices:[C('“Come può un’altra chat avermi fotografato?”','entry_truth')]},
entry_truth:{msgs:[M('Non lo so ancora.','them'),M('So solo che quel numero non apparteneva alla mia prima notte.','them',600),M('Il tuo telefono sta ricevendo cose che prima restavano dall’altra parte.','them',650),M('Conserva le foto. Se ricomincia tutto, saranno il primo scarto reale.','them',650)],choices:[C('Continuo a leggere.','entry_close',true)]},
entry_close:{msgs:[M('La fotografia resta nella galleria.','sys'),M('Quando torni alla chat, il numero sconosciuto non è più online.','sys',650),M('La porta rimane chiusa. Per ora.','sys')],end:true},
listen_final:{msgs:[M('Rimani fermo.','sys'),M('Senti due respirazioni: la tua e una seconda, sincronizzata con mezzo secondo di ritardo.','sys',750),M('Quando trattieni il fiato, l’altra continua.','sys',650)],choices:[C('Registro il suono con il telefono.','listen_evidence',true),D('Chiamo ad alta voce chiunque sia lì.','La seconda respirazione si interrompe. Una voce, vicinissima al tuo orecchio, risponde: «Eccomi.»'),C('Resto immobile e continuo ad ascoltare.','listen_deeper',true)]},
listen_deeper:{msgs:[M('Non ti muovi.','sys'),M('La seconda respirazione si allontana di qualche passo.','sys',650),M('Poi senti la tua voce, molto più avanti nel corridoio, sussurrare: «Registrami.»','sys',700)],choices:[C('Avvio la registrazione senza parlare.','listen_evidence',true),D('Seguo la mia voce nel buio.','Fai tre passi. Al quarto, il pavimento sotto il piede non c’è più. Eppure il corridoio davanti a te continua.') ]},
listen_evidence:{msgs:[M('Avvii la registrazione.','sys')],effect:async()=>{pushAudioMessage('unknown','breath_20260929',{},'me');await new Promise(r=>setTimeout(r,650));await add('Sul display l’onda sonora continua anche quando la casa è completamente silenziosa.','sys',0,'unknown');await add('Il file si salva con una durata impossibile: -00:03.','sys',650,'unknown');await new Promise(r=>setTimeout(r,500));pushAudioMessage('unknown','breath_20260930',{},'them')},choices:[C('“L’hai già sentito?”','listen_truth_heard'),C('“Perché la durata è negativa?”','listen_truth')]},
listen_truth_heard:{msgs:[M('Sì, perché è lo stesso audio.','them'),M('Perché non sta registrando quello che accade adesso.','them',650),M('Sta registrando qualcosa che deve ancora arrivare.','them',650)],choices:[C('Salvo il file.','listen_close',true)]},
listen_truth:{msgs:[M('Perché non sta registrando quello che accade adesso.','them'),M('Sta registrando qualcosa che deve ancora arrivare.','them',650)],choices:[C('Salvo il file.','listen_close',true)]},
listen_close:{msgs:[M('Metti il telefono in tasca senza interrompere la registrazione.','sys'),M('Per la prima volta, il secondo respiro si ferma, insieme al tuo audio.','sys',700),M('Il corridoio resta buio, ma non sei più costretto a seguirlo.','sys')],end:true},
room_final:{msgs:[M('Torni davanti alla camera. Il secondo telefono è ancora sul letto.','sys'),M('Lo schermo sfarfalla a intermittenza, come se faticasse a restare acceso.','sys',700),M('Dall’altoparlante esce un rumore di fondo termico, basso e continuo.','sys',700)],choices:[C('Non lo tocco. Scatto una foto.','room_evidence',true),D('Raccolgo il secondo telefono.','Lo schermo mostra la tua chat un messaggio avanti. Leggi: «Non raccoglierlo.» Poi senti le dita chiudersi attorno al tuo polso.'),C('Resto sulla soglia e osservo lo schermo da lontano.','room_watch',true)]},
room_watch:{msgs:[M('Resti sulla soglia. Il secondo telefono continua a sfarfallare sul letto.','sys'),M('La chat scorre da sola fino a un messaggio che sul tuo telefono non esiste.','sys',650),M('«NON ENTRARE QUANDO IL LETTO È VUOTO.»','sys',650),M('Alzi gli occhi. Sul letto adesso non c’è più nemmeno la tua ombra.','sys')],choices:[C('Scatto una foto senza entrare.','room_evidence',true),D('Entro per controllare sotto il letto.','Ti chini. Sotto il letto vedi il corridoio di casa tua, ma dall’altra parte qualcuno è già inginocchiato e ti sta guardando.') ]},
room_evidence:{msgs:[M('Scatti la foto.','sys')],effect:async()=>{await add('Oddio che schifo.','them',500,'unknown');await add('Mi è preso un colpo, non me lo aspettavo.','them',750,'unknown');await new Promise(r=>setTimeout(r,450));await add('Nell’immagine il secondo telefono non compare.','sys',0,'unknown');await add('Al suo posto c’è una persona seduta sul bordo del letto, di spalle.','sys',700,'unknown');await new Promise(r=>setTimeout(r,700));pushRoomEvidencePhoto('unknown');await new Promise(r=>setTimeout(r,450))},choices:[C('“Chi è quella persona?”','room_truth'),C('“Come hai ricevuto la foto?”','room_truth')]},
room_truth:{msgs:[M('Non guardarle il viso.','them'),M('Io l’ho fatto. È per questo che questa parte della notte per me finiva qui.','them',650),M('Tu invece hai una prova che io non avevo. Conservala.','them',650),M('Il numero sconosciuto riceve la foto prima ancora che tu possa inviarla.','sys',700)],choices:[C('Esco dalla camera senza voltarmi.','room_close',true)]},
room_close:{msgs:[M('Chiudi lentamente la porta della camera.','sys'),M('Dall’altra parte qualcuno imita il rumore della serratura mezzo secondo dopo di te.','sys',700),M('La fotografia rimane sul telefono.','sys')],end:true},
wall_final:{msgs:[M('Torni alla parete.','sys'),M('Il ronzio è ancora lì, ma adesso pulsa a intervalli regolari.','sys',650),M('TOC. TOC. TOC. TOC.','sys',900),M('Quattro colpi. Non tre.','them')],choices:[C('Busso quattro volte nello stesso punto.','wall_four',true),C('Registro i quattro colpi.','wall_record',true),D('Appoggio l’occhio alla crepa.','La crepa non mostra l’interno del muro. Mostra il tuo corridoio, visto da un punto che non dovrebbe esistere. Qualcuno si avvicina dall’altra parte.') ]},
wall_four:{msgs:[M('Rispondi con quattro colpi.','sys'),M('Per qualche secondo non accade nulla.','sys',700),M('Poi la parete risponde una sola volta.','sys',900),M('Una crepa sottile compare sotto le tue nocche e comincia a salire.','sys',700)],choices:[C('Non la tocco. La filmo.','wall_evidence',true),D('Seguo la crepa con le dita.','La crepa si ferma sotto il tuo indice. Poi si apre di colpo lungo tutta la parete, come se qualcosa dall’altra parte avesse tirato.') ]},
wall_record:{msgs:[M('Avvii la registrazione.','sys'),M('I quattro colpi si ripetono. Questa volta il quarto arriva dal telefono, non dal muro.','sys',750),M('Sul display compare per un istante una chiamata dal tuo stesso numero.','sys')],choices:[C('Salvo la registrazione.','wall_evidence',true),D('Rispondo alla chiamata.','Dall’altoparlante senti quattro colpi. Il quarto arriva da dietro la tua testa.') ]},
wall_evidence:{msgs:[M('Salvi il video.','sys'),M('Riguardandolo, la crepa è già presente nel primo fotogramma.','sys',650),M('Tu ricordi perfettamente che non c’era.','sys'),M('Il numero sconosciuto ti invia lo stesso fotogramma con la data di domani.','them',700)],choices:[C('“Hai già bussato quattro volte?”','wall_truth'),C('“Cosa c’è dall’altra parte?”','wall_truth')]},
wall_truth:{msgs:[M('Io avevo sentito solo tre colpi.','them'),M('Il quarto è nuovo.','them',650),M('Questo significa che non stai ripetendo esattamente la mia notte.','them'),M('Conserva il video. È la prima cosa che hai trovato che io non ricordo.','them',650)],choices:[C('Mi allontano dalla parete.','wall_close',true)]},
wall_close:{msgs:[M('Ti allontani.','sys'),M('La crepa smette di crescere.','sys',650),M('Dopo qualche secondo senti quattro colpi molto lontani, come se provenissero da un altro appartamento.','sys',700)],end:true},
mirror_final:{msgs:[M('Torni in bagno senza accendere la luce.','sys'),M('La scritta “NON È LA PRIMA” è ancora sulla condensa.','sys',650),M('Ma sotto è comparsa una seconda riga.','sys'),M('“NON SEI L’ULTIMA.”','sys',700)],choices:[C('Fotografo lo specchio senza guardare il riflesso.','mirror_evidence',true),C('“L’hai scritto tu?”','mirror_question'),D('Guardo direttamente il mio riflesso.','Il tuo riflesso non ti guarda. Sta leggendo qualcosa sul telefono. Poi solleva lentamente gli occhi verso di te.') ]},
mirror_question:{msgs:[M('La prima frase sì.','them'),M('La seconda no.','them',650),M('Non guardare il centro dello specchio. Guarda soltanto il bordo.','them')],choices:[C('Guardo solo il bordo.','mirror_edge',true),C('Scatto una foto senza guardare.','mirror_evidence',true)]},
mirror_edge:{msgs:[M('Sul bordo inferiore dello specchio ci sono piccoli segni incisi nel vetro.','sys'),M('Sembrano tacche. Ne conti molte più di quante riesci a seguire.','sys',700),M('L’ultima è ancora pulita, come se fosse stata incisa pochi secondi fa.','sys')],choices:[C('Fotografo le tacche.','mirror_evidence',true),D('Tocco l’ultima tacca.','Nel momento in cui la tocchi, tutte le tacche compaiono sul tuo polso come graffi sottili.') ]},
mirror_evidence:{msgs:[M('Scatti la foto.','sys'),M('Nella galleria l’immagine appare capovolta, anche se non hai ruotato il telefono.','sys',650),M('Nel riflesso fotografato c’è una notifica che sul tuo schermo non è ancora arrivata.','sys',700),M('«HAI TROVATO UN’ALTRA USCITA.»','sys')],effect:async()=>{unlockMedia('mirror_photo',{title:'Foto specchio',kind:'foto scattata',mediaType:'image'})},choices:[C('“Un’uscita da cosa?”','mirror_truth'),C('“Perché il messaggio è già nella foto?”','mirror_truth')]},
mirror_truth:{msgs:[M('Non lo so ancora.','them'),M('Ma questa foto non esiste nei miei ricordi.','them',650),M('Se la notte ricomincia, portala con te. Forse non dobbiamo sempre arrivare alla stessa porta.','them')],choices:[C('Conservo la foto.','mirror_close',true)]},
mirror_close:{msgs:[M('Blocchi lo schermo.','sys'),M('Quando lo riaccendi, la foto è ancora lì.','sys',650),M('Nello specchio, invece, la seconda frase è scomparsa.','sys')],end:true},

/* CAPITOLO II — LA SOGLIA */
t2_start:{msgs:()=>[
  M('L’hub torna visibile dopo il glitch. Per qualche secondo non arriva niente.','sys',450),
  ...(META_STATE.lastThresholdDeath?[M(`Ti resta addosso una certezza del loop precedente: ${META_STATE.lastThresholdDeath}.`,'sys',700)]:[]),
  M('Poi il Numero Sconosciuto torna online.','sys',900),
  M('Sei ancora lì?','them',500),
  M('Non aprire nessuna porta.','them',650),
  M('Prima dimmi se l’ingresso è ancora come l’hai lasciato.','them',650),
  ...(thresholdRepeat()?[M('Sai già cosa accadrà: l’ingresso sarà chiuso, la maniglia dalla parte sbagliata. Poi tornerà al suo posto.','sys',850)]:[])
],choices:[
  C('“Cosa stai cercando?”','t2_start_what'),
  C('“Perché? È ancora chiusa.”','t2_start_why'),
  C('Controllo la porta senza toccarla.','t2_entry_observe',true)
]},
t2_start_what:{msgs:[
  M('Un dettaglio che ho ignorato la prima volta.','them'),
  M('Le porte cambiano prima dei corridoi.','them',650),
  M('Se qualcosa è diverso, non usare la maniglia.','them',650)
],choices:[
  C('“Tu hai visto cambiare le porte?”','t2_start_memory'),
  C('Controllo l’ingresso da lontano.','t2_entry_observe',true)
]},
t2_start_why:{msgs:[
  M('Perché una porta può restare chiusa e smettere comunque di essere la stessa porta.','them'),
  M('Lo so che non ha senso. Guardala e basta. Senza toccarla.','them',700)
],choices:[
  C('“Come fai a esserne sicuro?”','t2_start_memory'),
  C('La osservo dal corridoio.','t2_entry_observe',true)
]},
t2_start_memory:{msgs:[
  M('Ne ho vista cambiare una. Forse due.','them'),
  M('È questo il problema.','them',550),
  M('Ricordo molto bene cosa è successo dopo. Non sempre ricordo cosa avevo fatto prima.','them',700),
  M('Quindi se qualcosa non coincide con quello che ti dico, fermati.','them',650)
],effect:async()=>{tMut(x=>{x.sceptic=true})},choices:[
  C('Controllo la porta.','t2_entry_observe',true)
]},
t2_entry_observe:{msgs:()=>[
  M('Ti fermi a due passi dalla porta d’ingresso.','sys'),
  M('È ancora chiusa.','sys',550),
  M('Ma la maniglia non è dalla parte in cui la ricordi.','sys',700),
  M(thresholdRepeat()?'Sbatti le palpebre. La maniglia non torna al suo posto. Si abbassa da sola, lentamente. Dall’altra parte qualcuno sta aspettando che tu faccia ciò che hai fatto prima.':'Sbatti le palpebre. Per un istante torna al suo posto. Poi è di nuovo dall’altra parte.','sys',800),
  M('Non toccarla.','them',450),
  M(thresholdRepeat()?'RICORDO: il bagno. Ma non ricordo che la maniglia si sia abbassata. Questa volta non seguire il ricordo.':'Controlla la porta del bagno. Nella mia notte era sicura.','them',650)
],choices:()=>thresholdRepeat()?[
  C('Mi sposto fuori dall’ombra e confronto il movimento della maniglia con il pavimento.','t2_repeat_check',true),
  C('“È cambiato qualcosa. Rivediamo quello che ricordi.”','t2_repeat_dialog'),
  D('Ripeto il percorso della volta precedente senza controllare l’ingresso.','Ti volti verso il bagno. La maniglia si abbassa ancora. Il rumore non viene più dall’ingresso, ma dal centro del tuo petto. Quando cerchi di gridare, dall’altra parte della porta qualcuno risponde al posto tuo.')
]:[
  C('Apro appena la porta del bagno.','t2_bath_open_error',true),
  C('“Sicura in che senso?”','t2_bath_doubt'),
  C('“Sei sicuro?”','t2_bath_doubt')
]},
t2_repeat_dialog:{msgs:[
  M('RICORDO: la porta era chiusa. RICORDO: la maniglia era dalla parte sbagliata.','them'),
  M('Ma si è abbassata? No. Quello non era successo.','them',700),
  M('Questa volta non ti chiedo di andare verso il bagno. Prima guarda dove cade l’ombra.','them',650)
],choices:[
  C('Controllo l’ombra da lontano.','t2_repeat_check',true),
  D('Tocco la maniglia prima che si rialzi.','La maniglia si ferma sotto la tua mano. Senti un’altra presa, identica alla tua, dal lato che non puoi vedere. Le due mani girano in direzioni opposte.')
]},
t2_repeat_check:{msgs:[
  M('Ti sposti di lato. La maniglia continua a muoversi, ma l’ombra sul pavimento resta immobile.','sys'),
  M('Lo stipite non vibra insieme al legno. Hai una prova fisica: qualcuno sta muovendo una porta che qui non dovrebbe aprirsi.','sys',750),
  M('Il ricordo era giusto soltanto fino a un certo punto.','them',650),
  M('Adesso controlla il bagno. Senza aprire.','them',550)
],effect:async()=>{tMut(x=>{x.physicalEvidence=true;x.independent=true;x.sceptic=true})},choices:[
  C('Controllo sotto la porta del bagno.','t2_bath_check',true),
  C('Chiedo cosa ricorda del bagno.','t2_bath_doubt')
]},
t2_bath_doubt:{msgs:[
  M('...','them',350),
  M('No. Aspetta.','them',650),
  M('Ho detto “sicura” perché nel mio ricordo lì non succedeva niente.','them',650),
  M('Ma io quella porta l’avevo già chiusa prima dei tre colpi. Tu forse no.','them',750),
  M('Non aprirla. Prima controlla da sotto.','them',650)
],effect:async()=>{tMut(x=>{x.caughtSmallError=true;x.sceptic=true})},choices:[
  C('Controllo sotto la porta senza aprirla.','t2_bath_check',true),
  C('La apro comunque di pochi centimetri.','t2_bath_open_error',true)
]},
t2_bath_check:{msgs:[
  M('Ti abbassi senza toccare la maniglia.','sys'),
  M('Dal bagno spento dovrebbe uscire buio. Invece sotto la porta passa una striscia di luce pallida.','sys',700),
  M('Un’ombra attraversa quella luce dall’interno verso l’esterno.','sys',800),
  M('Tu sei ancora solo nel corridoio.','sys',650),
  M('Bene. Non aprirla.','them',500),
  M('Hai fatto bene a fermarmi.','them',650)
],effect:async()=>{tMut(x=>{x.independent=true;x.noneClue=true})},choices:[
  C('“Da ora controlliamo tutto due volte.”','t2_small_error_reply'),
  C('Mi rialzo e guardo il corridoio.','t2_small_error_reply',true),
  D('Resto abbassato e aspetto che l’ombra passi di nuovo.','Aspetti senza toccare nulla. La striscia di luce sotto la porta si spegne per un secondo. Quando torna, l’ombra non attraversa più il bagno: si ferma esattamente davanti a te. Qualcosa scivola sotto la porta e ti afferra prima che tu riesca ad alzarti.')
]},
t2_bath_open_error:{msgs:[
  M('Apri la porta del bagno di pochi centimetri.','sys'),
  M('Il bagno è al suo posto. O quasi.','sys',650),
  M('L’interruttore è sul muro opposto. La mensola è specchiata. Il rubinetto gocciola tre volte.','sys',700),
  M('Poi una quarta.','sys',850),
  M('Aspetta. Chiudila.','them',500),
  M('Mi sono dimenticato che io quella porta l’avevo già chiusa.','them',700),
  M('Ho dato per scontato che avessimo fatto le stesse cose.','them',650)
],effect:async()=>{tMut(x=>{x.caughtSmallError=true;x.opened++})},choices:[
  R('“Mi hai fatto aprire una porta senza esserne sicuro.”','t2_small_error_reply',x=>{x.trust-=1;x.sceptic=true}),
  R('“Chiudo e basta. Continuiamo.”','t2_small_error_reply',x=>{x.closedAfterOpen=true},true),
  R('La accosto senza far scattare la serratura.','t2_small_error_reply',x=>{x.bathUnlatched=true},true),
  R('“Da ora controllo prima di fare quello che dici.”','t2_small_error_reply',x=>{x.trust-=1;x.sceptic=true;x.independent=true})
]},
t2_small_error_reply:{msgs:[
  M('Hai ragione.','them'),
  M('Non sto mentendo. Sto ricordando male.','them',650),
  M('Se non sono sicuro, te lo dico.','them',650),
  M('...','sys',650),
  M('A metà del corridoio, tra il bagno e la camera, c’è una porta che prima non c’era.','sys',850)
],choices:[
  C('“Quella c’era nella tua notte?”','t2_new_door'),
  C('Mi avvicino senza toccarla.','t2_new_door',true)
]},
t2_new_door:{msgs:[
  M('La vernice è identica a quella del muro. Il telaio, invece, sembra più vecchio della casa.','sys'),
  M('La fessura sotto la porta è completamente nera.','sys',650),
  M('Quella la conosco.','them',500),
  M('Non tirarla verso di te. Spingila.','them',550),
  M('L’altra volta ha funzionato.','them',650)
],choices:[
  C('Spingo la porta.','t2_serious_open',true),
  C('“Da che parte era la maniglia?”','t2_serious_question'),
  C('“Prima dimmi quanto sei sicuro.”','t2_serious_confidence'),
  C('Controllo maniglia e cerniere senza aprire.','t2_serious_inspect',true)
]},
t2_serious_confidence:{msgs:[
  M('Sicuro.','them'),
  M('...','them',700),
  M('Credo.','them',650),
  M('No. Aspetta. Non aprirla ancora.','them',650),
  M('Controlla le cerniere.','them',550)
],effect:async()=>{tMut(x=>{x.sceptic=true;x.independent=true})},choices:[
  C('Controllo la porta.','t2_serious_inspect',true),
  C('“Da che parte era la maniglia?”','t2_serious_question')
]},
t2_serious_question:{msgs:[
  M('A destra.','them'),
  M('Davanti a te la maniglia è a sinistra.','sys',600),
  M('...','them',700),
  M('Io la vedevo dall’altra parte.','them',650),
  M('Non aprirla.','them',500),
  M('Mi stavo ricordando il verso giusto dalla posizione sbagliata.','them',700)
],effect:async()=>{tMut(x=>{x.directionClue=true;x.geometryClue=true;x.independent=true;x.physicalEvidence=true})},choices:[
  C('Controllo anche le cerniere.','t2_serious_inspect',true),
  C('Mi allontano dalla porta.','t2_after_serious',true)
]},
t2_serious_inspect:{msgs:[
  M('Ti abbassi e guardi il telaio.','sys'),
  M('Le cerniere sono dallo stesso lato della maniglia.','sys',650),
  M('Una porta normale non potrebbe aprirsi in nessuna delle due direzioni.','sys',750),
  M('Non toccarla.','them',500),
  M('Stavo per farti aprire una cosa che non capisco.','them',700)
],effect:async()=>{tMut(x=>{x.directionClue=true;x.geometryClue=true;x.independent=true;x.physicalEvidence=true})},choices:[
  C('“Allora cambiamo metodo.”','t2_trust_protocol'),
  C('Mi allontano e la tengo d’occhio.','t2_after_serious',true),
  D('Provo appena la maniglia, senza aprire.','La abbassi di pochi millimetri. Non senti il meccanismo della serratura: senti un’altra maniglia abbassarsi nello stesso istante, dall’altra parte. Il telaio si piega verso di te e la porta si apre nel punto esatto in cui stai tenendo la mano.')
]},
t2_serious_open:{msgs:[
  M('Spingi.','sys'),
  M('La porta cede di tre centimetri.','sys',650),
  M('Dall’altra parte non c’è una stanza. C’è solo buio.','sys',700),
  M('Poi senti qualcosa trascinare lentamente sul pavimento, proprio dietro la fessura.','sys',850),
  M('Aspetta.','them',350),
  M('No.','them',450),
  M('CHIUDILA. ADESSO.','them',500)
],effect:async()=>{tMut(x=>{x.opened++;x.trust-=2;x.directionClue=true})},choices:[
  R('La chiudo immediatamente.','t2_serious_survive',x=>{x.closedAfterOpen=true},true),
  D('Uso la torcia del telefono per controllare la fessura.','La luce entra per pochi centimetri. Sullo schermo non vedi una stanza: vedi un occhio già rivolto verso la torcia. La pupilla si restringe. La porta comincia ad aprirsi da sola.'),
  D('Tengo la porta ferma mentre gli chiedo cosa ricorda.','Per qualche secondo non succede nulla. Poi qualcosa afferra la maniglia dal lato che non dovrebbe esistere. Il corridoio si accorcia di colpo e la porta ti raggiunge prima che tu riesca a lasciarla.'),
  D('Appoggio il telefono a terra e lo faccio sporgere appena oltre la soglia.','Sul display compare la tua mano dall’altra parte della porta, anche se la stai ancora vedendo davanti a te. Poi l’immagine si inclina: qualcuno ha preso il telefono. Un istante dopo tira anche te.')
]},
t2_serious_survive:{msgs:[
  M('Tiri la porta verso di te.','sys'),
  M('Non oppone resistenza finché manca un solo centimetro.','sys',650),
  M('Poi qualcosa dall’altra parte tira nel verso opposto.','sys',800),
  M('Stringi la maniglia e riesci a chiuderla. La serratura scatta da sola.','sys',700),
  M('Mi sono dimenticato da che lato la guardavo.','them',650),
  M('Per poco...','them',700)
],choices:[
  R('“Per poco non mi facevi ammazzare.”','t2_trust_protocol',x=>{x.trust-=2;x.sceptic=true}),
  R('“Non dirmi più cosa fare se non sei sicuro.”','t2_trust_protocol',x=>{x.trust-=1;x.sceptic=true;x.independent=true}),
  R('“Continua a parlarmi. Ma distingui i ricordi dalle ipotesi.”','t2_trust_protocol',x=>{x.trust+=1;x.independent=true})
]},
t2_after_serious:{msgs:[
  M('Ti allontani.','sys'),
  M('La maniglia gira lentamente una volta. Nessuno apre.','sys',800),
  M('Stavo per sbagliare comunque.','them',550),
  M('Da questo momento facciamo diversamente.','them',650)
],choices:[
  C('“Come?”','t2_trust_protocol'),
  C('“Prima dimmi se posso ancora fidarmi di te.”','t2_trust_protocol'),
  D('Resto fermo e conto quanto impiega la maniglia a girare di nuovo.','Passano quattro secondi. Poi cinque. Al sesto la maniglia gira una seconda volta. Il rumore, però, arriva da dietro di te. Quando ti volti, la porta che stavi osservando è ancora chiusa.')
]},
t2_trust_protocol:{msgs:()=>{
  const out=[
    M('Hai ragione a dubitare.','them'),
    M('Da adesso scrivo RICORDO quando l’ho visto davvero.','them',650),
    M('CREDO quando sto ricostruendo.','them',650),
    M('Se dimentico di farlo, fermami.','them',650),
    M('La porta nuova emette un colpo secco. Non dall’altra parte. Dal legno stesso.','sys',850),
    M('Il corridoio sembra allungarsi di almeno due metri.','sys',750)
  ];
  if(thresholdState().bathUnlatched){
    out.push(M('Alle tue spalle arriva un click morbido. Non è una serratura: è una porta che era rimasta soltanto accostata.','sys',750));
    out.push(M('La porta del bagno si apre da sola della larghezza di un dito.','sys',700));
  }
  return out;
},effect:async()=>{tMut(x=>{x.directionClue=true})},choices:()=>thresholdState().bathUnlatched?[
  C('Vado a chiudere il bagno prima di continuare.','t2_bath_delayed_fix',true),
  D('Non mi volto. Tengo d’occhio la porta nuova.','Continui a fissare la porta nuova. Dietro di te, quella del bagno si apre senza fare rumore. Sul muro davanti compare prima un’ombra, poi una seconda. La seconda è la tua. La prima ti raggiunge.'),
  C('“Quale delle due devo guardare?”','t2_bath_trust_death')
]:[
  C('Guardo quante porte ci sono adesso.','t2_multi',true)
]},
t2_bath_delayed_fix:{msgs:[
  M('Ti volti senza correre. La porta del bagno è aperta di pochi centimetri.','sys'),
  M('Da dentro non arriva più la luce pallida. Solo buio.','sys',650),
  M('La chiudi fino a sentire la serratura scattare.','sys',650),
  M('Questa volta sì. Chiusa davvero.','them',550)
],effect:async()=>{tMut(x=>{x.bathUnlatched=false;x.closedAfterOpen=true})},choices:[
  C('Torno a contare le porte.','t2_multi',true)
]},
t2_bath_trust_death:{msgs:[
  M('Quella nuova.','them'),
  M('Non voltarti. Se cambia posto dobbiamo vederlo.','them',600),
  M('...','them',650),
  M('CREDO.','them',550),
  M('Dietro di te la porta del bagno smette di muoversi.','sys',750),
  M('Poi senti un piede nudo appoggiarsi sul pavimento del corridoio.','sys',700),
  M('Aspetta. Mi ero dimenticato che non l’avevi chiusa.','them',450)
],effect:async()=>{await die('Il secondo passo non arriva dal bagno. Arriva già accanto al tuo orecchio. Il Numero Sconosciuto continua a scrivere mentre lo schermo ti cade di mano.') }},
t2_multi:{msgs:[
  M('Ora davanti a te ci sono quattro porte. Dovrebbero essercene tre.','sys'),
  M('Quella nuova non è più tra il bagno e la camera. È in fondo al corridoio.','sys',750),
  M('RICORDO: le porte sbagliate cambiano posto quando smetti di guardarle.','them',650),
  M('CREDO: quella in fondo è la stessa di prima.','them',650)
],effect:async()=>{
  await new Promise(r=>setTimeout(r,650));
  pushMessage('anomaly','APRILA VERSO CASA.','them');
  await add('L’altra conversazione vibra. Un solo messaggio.','sys',450,'unknown');
  await add('Non seguirla ancora.','them',600,'unknown');
},choices:()=>[
  C('“Cosa ricordi esattamente?”','t2_deep_dialog'),
  C('Segno le porte senza aprirle.','t2_mark_doors',true),
  C('Apro la porta della cucina per controllare.','t2_kitchen_test',true),
  ...(!thresholdState().recordingHandled?[{...C('Registro i colpi prima di scegliere una porta.','t2_audio_record',true),thresholdAudioCount:3}]:[]),
  C('Seguo il messaggio della chat glitchata.','t2_follow_anomaly',true)
]},
t2_audio_record:{msgs:[
  M('Avvii il registratore e tieni il telefono lontano dalle porte.','sys'),
  M('TOC. TOC. TOC.','sys',900),
  M('Tre colpi dal vivo. La forma d’onda, però, ne mostra quattro.','sys',750),
  M('Riascolti: il quarto colpo arriva dall’altoparlante un istante prima degli altri tre.','sys',850),
  M('Io ne sento solo tre.','them',600),
  M('CREDO che il telefono stia registrando un’altra posizione.','them',650)
],effect:async()=>{tMut(x=>{x.recordingHandled=true})},choices:[
  R('Salvo la registrazione e fotografo le porte.','t2_mark_doors',x=>{x.audioEvidence=true;x.recordingSaved=true;x.independent=true;thresholdSaveRecording()},true),
  {...R('La riascolto mentre controllo la cucina.','t2_kitchen_test',x=>{x.audioEvidence=true;x.recordingReplayed=true;x.sceptic=true;thresholdSaveRecording()},true),thresholdAudioCount:4},
  R('La elimino: potrebbe attirare i colpi.','t2_orientation_test',x=>{x.recordingDeleted=true;x.trust-=1},true)
]},
t2_deep_dialog:{msgs:[
  M('RICORDO: una porta mi riportava nello stesso corridoio.','them'),
  M('RICORDO: se la chiudevo dietro di me, il corridoio diventava più corto.','them',650),
  M('CREDO: questa cosa ha bisogno che tu scelga un lato.','them',700),
  M('Non ricordo cosa succede se rifiuti di scegliere.','them',700)
],choices:[
  C('“Perché dovrei continuare a fidarmi di te?”','t2_deep_trust'),
  C('Segno tutte le porte.','t2_mark_doors',true),
  C('Controllo la cucina.','t2_kitchen_test',true),
  D('Ripeto la sua prova: apro e richiudo la porta più vicina.','Scegli la porta più vicina e la apri solo quanto basta. Dall’altra parte c’è lo stesso corridoio, ma il Numero Sconosciuto scrive: «No. Quella non era la più vicina nella mia notte.» Provi a richiuderla. La porta alle tue spalle si chiude nello stesso istante, lasciandoti tra due corridoi identici.')
]},
t2_deep_trust:{msgs:[
  M('Non dovresti.','them'),
  M('Fidati dei dettagli che puoi controllare. Non di me.','them',700),
  M('Se ti dico qualcosa che contraddice quello che hai davanti, scegli quello che hai davanti.','them',750),
  M('E se non ricordo, costringimi a dirlo.','them',650)
],effect:async()=>{tMut(x=>{x.independent=true;x.noneClue=true;x.trust-=1})},choices:[
  C('Segno le porte.','t2_mark_doors',true),
  C('Controllo la cucina.','t2_kitchen_test',true),
  C('Chiedo della chat glitchata.','t2_follow_anomaly')
]},
t2_mark_doors:{msgs:[
  M('Resti nello stesso punto e fotografi le quattro porte, una dopo l’altra.','sys'),
  M('Riapri subito le immagini.','sys',650),
  M('Nella prima foto la porta in fondo ha una maniglia. Nella seconda no. Nella terza si vede solo il muro.','sys',800),
  M('Nella quarta la maniglia non è dove dovrebbe essere.','sys',650),
  M('Dal vivo, invece, la porta è ancora lì.','sys',700),
  M('RICORDO: io non avevo fatto fotografie.','them',550),
  M('CREDO: cambia quando la tratti come un passaggio.','them',700)
],effect:async()=>{
  tMut(x=>{x.marked=true;x.noneClue=true;x.independent=true;x.visualEvidence=true});
  unlockMedia('door_photo_4');
  unlockMedia('door_photo_3');
  unlockMedia('door_photo_2');
  unlockMedia('door_photo_1');
  await new Promise(r=>setTimeout(r,600));
  pushMessage('anomaly','NON TUTTE LE PORTE HANNO DUE LATI.','them');
  await add('La chat glitchata invia un secondo messaggio.','sys',450,'unknown');
},choices:[
  R('“Forse quella chat sta cercando di aiutarmi.”','t2_orientation_test',x=>{x.anomalyClue=true}),
  C('“Non mi fido di quella chat.”','t2_orientation_test'),
  D('Apro la porta che nelle foto perde la maniglia.','La porta non oppone resistenza perché non c’è niente da aprire. La tua mano attraversa il pannello e, dall’altra parte, qualcosa la stringe.')
]},
t2_kitchen_test:{msgs:[
  M('Apri lentamente la porta della cucina.','sys'),
  M('Dietro non c’è la cucina.','sys',650),
  M('C’è lo stesso corridoio in cui sei, visto da circa due metri dietro le tue spalle.','sys',800),
  M('Nell’altro corridoio vedi la tua schiena. Tu, però, non ti sei voltato.','sys',750),
  M('RICORDO: questa era quella che mi riportava indietro.','them',550),
  M('Non entrare.','them',500)
],effect:async()=>{tMut(x=>{x.opened++;x.loopClue=true;x.physicalEvidence=true})},choices:[
  R('La richiudo senza attraversare.','t2_orientation_test',x=>{x.closedAfterOpen=true},true),
  D('Mi sporgo oltre la soglia senza staccare i piedi dal corridoio.','Ti inclini appena, convinto di poter tornare indietro in un istante. L’altra versione di te fa lo stesso movimento, ma in avanti. Le vostre facce si incontrano sulla soglia prima che tu riesca a raddrizzarti.'),
  C('Controllo se la figura imita i miei movimenti.','t2_kitchen_mimic_test',true),
  C('La lascio aperta e osservo l’altra versione di me.','t2_kitchen_open',true)
]},
t2_kitchen_mimic_test:{msgs:[
  M('Alzi lentamente la mano libera.','sys'),
  M('La figura dall’altra parte alza la mano opposta.','sys',650),
  M('La abbassi. Lei resta immobile per quasi un secondo in più.','sys',700),
  M('Non ti sta imitando. Sta arrivando in ritardo.','them',600)
],choices:[
  R('Abbasso la mano e chiudo subito.','t2_orientation_test',x=>{x.closedAfterOpen=true},true),
  D('Faccio un passo indietro per vedere se mi segue.','Tu fai un passo indietro. La figura ne fa uno avanti. Tu sei ancora dalla tua parte della soglia, ma il rumore del suo passo arriva da dietro di te.')
]},
t2_kitchen_open:{msgs:[
  M('Lasci la porta aperta.','sys'),
  M('Nell’altro corridoio la tua figura rimane immobile per qualche secondo.','sys',700),
  M('Poi alza lentamente il telefono verso l’orecchio.','sys',800),
  M('Il tuo telefono comincia a squillare senza mostrare nessuna chiamata.','sys',700),
  M('Chiudila.','them',400)
],effect:async()=>{tMut(x=>{x.leftDoorOpen=true})},choices:[
  R('La chiudo prima che la figura si muova.','t2_orientation_test',x=>{x.closedAfterOpen=true;x.leftDoorOpen=false},true),
  D('Rispondo alla chiamata senza togliere gli occhi dalla figura.','Accetti una chiamata che non compare sullo schermo. Dall’altoparlante senti la tua voce sussurrare: «Non chiuderla.» La figura sorride nello stesso istante. Quando provi a lasciare la porta, la chiamata continua dall’altra parte.'),
  D('Aspetto di vedere cosa fa.','La figura dall’altra parte avanza. Tu non ti muovi, ma i suoi passi li senti alle tue spalle. Quando finalmente ti volti, la porta della cucina è già chiusa.')
]},
t2_follow_anomaly:{msgs:[
  M('Il messaggio della chat glitchata è ancora lì: “APRILA VERSO CASA.”','sys'),
  M('Non farlo ancora.','them',500),
  M('CREDO: quella conversazione vuole che qualcosa attraversi.','them',650),
  M('Non so in quale direzione.','them',650)
],effect:async()=>{tMut(x=>{x.anomalyClue=true})},choices:[
  C('“Perché pensi che voglia far passare qualcosa?”','t2_anomaly_reason'),
  C('Non la seguo. Controllo prima il verso.','t2_orientation_test',true),
  C('La seguo e apro la porta nuova verso casa.','t2_anomaly_open',true)
]},
t2_anomaly_reason:{msgs:[
  M('Perché non ti dice di entrare. Ti dice come aprire.','them'),
  M('RICORDO: quando una porta si apriva nel verso sbagliato, sentivo passi senza vedere nessuno.','them',700),
  M('CREDO: il verso decide chi sta entrando e chi sta uscendo.','them',700)
],effect:async()=>{tMut(x=>{x.anomalyClue=true;x.directionClue=true})},choices:[
  C('Controllo l’ingresso.','t2_orientation_test',true),
  C('Segno prima le porte.','t2_mark_doors',true)
]},
t2_anomaly_open:{msgs:[
  M('Segui il messaggio e spingi la porta nuova verso l’interno della casa.','sys'),
  M('Il buio oltre la soglia si gonfia come se avesse preso fiato.','sys',750),
  M('Un passo. Poi un altro. Nessuna figura. Solo il rumore.','sys',750),
  M('CHIUDILA.','them',450),
  M('ADESSO.','them',350)
],effect:async()=>{tMut(x=>{x.opened++;x.anomalyClue=true})},choices:[
  R('La chiudo prima del terzo passo.','t2_orientation_test',x=>{x.closedAfterOpen=true;x.trust-=1},true),
  D('Arretro e lascio che si apra da sola.','Il terzo passo arriva dentro casa. Il quarto arriva dietro di te. La porta resta aperta, ma il corridoio oltre è completamente vuoto.'),
  D('Chiedo alla chat glitchata cosa sta entrando.','La chat risponde con una foto. Sei tu davanti alla porta, ripreso da dietro. Nell’immagine qualcosa ha già superato la soglia.')
]},
t2_orientation_test:{msgs:()=>{
  const st=thresholdState();
  const out=[];
  if(st.caughtSmallError)out.push(M('Prima che tu raggiunga l’ingresso, il bagno si illumina per un istante. La porta è chiusa. La luce filtra comunque da sotto.','sys',700));
  else if(st.recordingSaved||st.recordingReplayed)out.push(M('La registrazione riparte da sola. Questa volta il quarto colpo ha il suono di una maniglia.','sys',700));
  else if(st.opened>1)out.push(M('Nel corridoio restano aperte due fessure che ricordi di avere chiuso. Nessuna conduce alla stessa oscurità.','sys',700));
  else if(st.recordingDeleted)out.push(M('Il file eliminato ricompare per un istante: durata -00:04. Poi sparisce di nuovo.','sys',700));
  out.push(
  M('Tutte e quattro le maniglie girano nello stesso istante.','sys'),
  M('Solo una porta si muove: quella d’ingresso.','sys',700),
  M('Si apre da sola della larghezza di un dito.','sys',700),
  M('RICORDO: questo è il momento in cui ho perso la casa.','them',600),
  M('CREDO: se si apre verso casa, devi attraversarla prima che si apra del tutto.','them',750),
  M(thresholdEvidenceCount()>=2?'Due prove indipendenti coincidono sul verso della soglia.':'Hai una sola prova, o nessuna: agire adesso significa fidarti di un’ipotesi.','sys',650));
  return out;
},effect:async()=>{
  const st=thresholdState();
  const pressure=(st.opened>0?1:0)+(st.opened>1?1:0)+(st.recordingSaved||st.recordingReplayed?1:0)+(st.recordingDeleted?1:0)+(thresholdRepeat()?1:0);
  tMut(x=>{x.thresholdPressure=Math.max(thresholdPressure(),pressure)});
  if(thresholdPressure()>=2)await add('Il telefono vibra anche da spento. L’ombra della soglia pulsa allo stesso ritmo. Se lo porti oltre, le due case si muoveranno insieme. Prima separa il telefono dall’ombra.','sys',750,'unknown');
},choices:[
  C('“RICORDO o CREDO?”','t2_final_question'),
  C('“Perché dovrei attraversarla?”','t2_final_explain'),
  C('Faccio quello che dice e mi avvicino.','t2_prepare_cross',true),
  C('Non mi muovo finché non controllo il verso.','t2_final_inspect',true),
  D('Appoggio il piede contro la porta per impedirle di aprirsi di più.','La blocchi con la suola. Per un secondo funziona. Poi senti la stessa pressione spingere contro il tuo piede dal lato del corridoio in cui ti trovi. La porta non si apre: è il pavimento sotto di te a superare la soglia.')
]},
t2_final_question:{msgs:[
  M('CREDO.','them'),
  M('...','them',700),
  M('Mi dispiace. Non ho un ricordo pulito di questo punto.','them',700),
  M('Io l’ho attraversata. Dopo non ero più sicuro di essere tornato nello stesso posto.','them',800)
],effect:async()=>{tMut(x=>{x.sceptic=true;x.independent=true})},choices:[
  C('“Allora decido io.”','t2_final_inspect'),
  C('“Dimmi comunque cosa faresti.”','t2_final_explain'),
  D('Aspetto che si apra ancora un poco per capire il verso da solo.','Aspetti. La fessura diventa larga due dita, poi tre. Finalmente capisci da che lato si sta aprendo. Nello stesso momento, qualcosa dall’altra parte capisce da che lato sei tu.')
]},
t2_final_explain:{msgs:[
  M('RICORDO: quando resta aperta troppo a lungo, qualcosa usa il corridoio.','them'),
  M('CREDO che attraversare per primi impedisca il passaggio.','them',700),
  M('Ma non posso promettertelo.','them',650),
  M('Prima controlla da che lato si sta aprendo.','them',650)
],effect:async()=>{tMut(x=>{x.directionClue=true})},choices:[
  C('Controllo il telaio e il pavimento.','t2_final_inspect',true),
  C('Mi avvicino per attraversare.','t2_prepare_cross',true),
  D('Tengo la porta con il piede mentre controllo il telaio.','La tieni ferma senza usare le mani. Il telaio sembra normale. Poi senti il bordo della porta premere contro la caviglia da entrambe le direzioni contemporaneamente. Quando abbassi lo sguardo, la soglia passa esattamente attraverso il tuo piede.')
]},
t2_prepare_cross:{msgs:[
  M('Ti avvicini alla porta d’ingresso.','sys'),
  M('Oltre la fessura c’è il tuo stesso corridoio, ma visto dall’estremità opposta.','sys',750),
  M('Sul pavimento, le assi cambiano direzione esattamente sulla soglia.','sys',700),
  M('Da qualche parte oltre la porta, qualcosa cammina verso di te.','sys',800),
  M('Adesso.','them',450)
],choices:()=>thresholdFinalChoices()},
t2_final_inspect:{msgs:()=>[
  M('Non tocchi la maniglia. Guardi prima il telaio.','sys'),
  M('La porta d’ingresso non è più fissata al muro nello stesso modo. Il bordo destro proietta un’ombra; quello sinistro no.','sys',750),
  M('Oltre la fessura c’è il tuo corridoio, visto dall’estremità opposta.','sys',750),
  M('Una sagoma attraversa il fondo. Troppo lontana per distinguerla.','sys',800),
  M(thresholdState().independent?'Il Numero Sconosciuto non ti dà un ordine.':'Il Numero Sconosciuto scrive, poi cancella il messaggio.','sys',650),
  M(thresholdState().independent?'Controlla tu. Io posso sbagliare.':'CREDO: aprila verso casa.','them',650)
],effect:async()=>{
  const st=thresholdState();
  if(st.marked||st.independent){
    await add('Spegni per un istante lo schermo per eliminare il riflesso. Nel vetro nero non compare nessuna porta in fondo al corridoio. Solo muro.','sys',750,'unknown');
    tMut(x=>{x.noneClue=true});
  }
},choices:()=>thresholdFinalChoices()},
t2_last_verification:{msgs:[
  M('La fessura è ancora larga un dito. Non hai molto tempo.','sys'),
  M('Non basta che io ricordi una cosa. Serve un’altra prova indipendente.','them',650),
  M('La fotografia, il suono e il telaio non appartengono più necessariamente alla stessa casa.','sys',750)
],choices:[
  R('Confronto la foto con il telaio, senza toccarlo.','t2_verified_photo',x=>{x.verificationUsed=true;x.visualEvidence=true;x.physicalEvidence=true;x.marked=true;x.noneClue=true;x.stabilized=false;x.thresholdPressure=thresholdPressure()+1},true),
  {...R('Riascolto i colpi e confronto il suono con la fessura.','t2_verified_audio',x=>{x.verificationUsed=true;x.audioEvidence=true;x.physicalEvidence=true;x.directionClue=true;x.stabilized=false;x.thresholdPressure=thresholdPressure()+2},true),thresholdAudioCount:4},
  R('Spingo solo il telefono oltre l’ombra, restando dalla mia parte.','t2_verified_phone',x=>{x.verificationUsed=true;x.visualEvidence=true;x.physicalEvidence=true;x.loopClue=true;x.stabilized=false;x.thresholdPressure=thresholdPressure()+3},true),
  D('Mi fido del ricordo e attraverso senza verificare.','Il corridoio risponde con due serie di passi. Una è la tua. L’altra comincia nel punto in cui il tuo corpo smette di esistere.')
]},
t2_verified_photo:{msgs:[
  M('Scatti una foto del telaio e la confronti con il muro. Sullo schermo compaiono cinque porte. Dal vivo ne conti quattro.','sys'),
  M('Quella quinta non ha profondità: il muro e l’ombra lo confermano.','sys',750),
  M('Nella galleria la miniatura cambia mentre la guardi.','sys',650),
  M('Non tutte le porte sono passaggi. Ora lo sai senza fidarti di me.','them',650)
],choices:()=>thresholdFinalChoices()},
t2_verified_audio:{msgs:[
  M('Riproduci i quattro colpi. I primi tre sembrano arrivare dalla fessura. Il quarto risuona dietro di te.','sys'),
  M('Il telaio vibra dal lato del corridoio. Suono e materia indicano lo stesso verso.','sys',700),
  M('Il file continua a riprodursi anche dopo che hai premuto pausa. L’ombra vibra insieme al telefono. Devi separarli prima di attraversare.','sys',750)
],choices:()=>thresholdFinalChoices()},
t2_verified_phone:{msgs:[
  M('Il telefono scompare dietro l’ombra. Lo riprendi senza attraversarla.','sys'),
  M('È sbloccato. Nel vetro compare il corridoio opposto, mentre il bordo del telaio resta davanti a te.','sys',750),
  M('La geometria e il riflesso coincidono. Ma sul display compare un’impronta che non è tua. L’ombra si allunga verso il telefono: tienilo fuori dalla sua portata.','sys',700)
],choices:()=>thresholdFinalChoices()},
t2_stabilize:{msgs:[
  M('Appoggi il telefono fuori dall’ombra. La vibrazione rallenta.','sys'),
  M('Quando lo schermo si spegne, il bordo della porta torna immobile.','sys',700),
  M('Adesso le prove sono di nuovo leggibili. Non toccare la soglia con il corpo.','them',650)
],effect:async()=>{tMut(x=>{x.stabilized=true;x.thresholdPressure=0})},choices:()=>thresholdFinalChoices()},
t2_end_closed:{msgs:[
  M('Aspetti che la porta tenti di aprirsi verso di te.','sys'),
  M('Quando il legno cede, non tocchi la maniglia: spingi il pannello nel verso opposto.','sys',700),
  M('La porta si chiude con un colpo sordo.','sys',650),
  M('Nello stesso istante, tutte le altre porte della casa sbattono una dopo l’altra.','sys',850),
  M('Silenzio.','sys',900),
  M('Ha funzionato.','them',550),
  M('...','them',750),
  M('No. Aspetta.','them',650),
  M('Dall’altra parte qualcuno prova lentamente la maniglia. Una volta. Due. Tre.','sys',850),
  M('Non è finita. Ma per ora è rimasto fuori.','them',700)
],chapter2End:{id:'closed',title:'LA PORTA CHIUSA',note:'Hai contenuto la soglia. Qualcuno, però, è ancora dall’altra parte.'}},
t2_end_beyond:{msgs:[
  M('Attraversi senza richiudere la porta dietro di te.','sys'),
  M('Per un istante non senti niente, nemmeno i tuoi passi.','sys',700),
  M('Poi il suono torna tutto insieme.','sys',650),
  M('Sei nella tua casa. Stessa disposizione. Stessi mobili.','sys',700),
  M('Ma le fotografie alle pareti sono capovolte e tutte le porte interne sono aperte.','sys',800),
  M('Tranne una.','sys',700),
  M('Sei passato?','them',500),
  M('Rispondimi.','them',650),
  M('Scrivi “sì”. Il messaggio compare nella chat come se l’avessi ricevuto tu.','sys',850),
  M('La porta alle tue spalle si chiude.','sys',700)
],chapter2End:{id:'beyond',title:'OLTRE LA SOGLIA',note:'Hai attraversato volontariamente. La casa sembra la stessa. Non lo è.'}},
t2_end_reverse:{msgs:[
  M('Non attraversi.','sys'),
  M('Apri la porta nel verso opposto, lasciando che il corridoio oltre “veda” casa tua solo per pochi centimetri.','sys',750),
  M('I passi accelerano.','sys',650),
  M('Quando arrivano alla soglia, fai un passo di lato.','sys',650),
  M('Qualcosa passa. Non lo vedi. Senti soltanto l’aria spostarsi.','sys',800),
  M('La porta si chiude da sola.','sys',700),
  M('Per cinque secondi il telefono perde completamente il segnale interno della chat.','sys',700),
  M('Poi il Numero Sconosciuto torna online.','sys',650),
  M('Non credo che tu abbia rimandato indietro la cosa giusta.','them',800)
],chapter2End:{id:'reverse',title:'IL VERSO SBAGLIATO',note:'Hai costretto qualcosa ad attraversare nella direzione opposta. Non sai cosa.'}},
t2_end_enter:{msgs:[
  M('Segui il suo consiglio e apri la porta verso casa.','sys'),
  M('Per un secondo non succede niente.','sys',700),
  M('Poi l’aria del corridoio diventa gelida.','sys',650),
  M('Qualcosa supera la soglia senza fare rumore.','sys',800),
  M('Tu non vedi nulla.','sys',650),
  M('Ok. Adesso chiudila.','them',500),
  M('Alzi la mano.','sys',600),
  M('La porta non c’è più. Davanti a te c’è soltanto il muro dell’ingresso.','sys',850),
  M('Perché non la vedo più?','them',650),
  M('Dal fondo della casa arriva il rumore di una tavola del pavimento che cede sotto un peso.','sys',900),
  M('Adesso è qui.','them',700)
],chapter2End:{id:'enter',title:'ENTRA PURE',note:'Sei sopravvissuto. Qualcosa, però, ha attraversato la soglia al posto tuo.'}},
t2_end_none:{msgs:[
  M('Spegni lo schermo.','sys'),
  M('Non tocchi nessuna maniglia. Non apri. Non chiudi. Non attraversi.','sys',750),
  M('Nel buio appoggi una mano al muro e cammini lungo il corridoio.','sys',700),
  M('Dove dovrebbe esserci la porta nuova, le dita incontrano soltanto parete fredda.','sys',800),
  M('Continui a camminare. Nessun telaio. Nessuna fessura. Nessuna soglia.','sys',800),
  M('Quando riaccendi il telefono, il corridoio ha di nuovo la lunghezza giusta.','sys',750),
  M('Dove l’hai chiusa?','them',550),
  M('Non l’hai chiusa.','sys',650),
  M('Dopo qualche secondo arriva un ultimo messaggio.','sys',700),
  M('Allora non era una porta.','them',750)
],chapter2End:{id:'none',title:'NESSUNA PORTA',note:'Hai smesso di giocare secondo le regole della soglia. Per questa volta, ha funzionato.'}}
};
async function deliverFirstMessage(){if(!S.started||S.firstMessageSent||S.ending||S.chapterDone)return;S.firstMessageSent=true;const t=makeThread('unknown');try{if(navigator.vibrate)navigator.vibrate([70,45,70])}catch(_){}const m={text:'NON APRIRE.',who:'them',at:gameSec()};t.messages.push(m);t.lastAt=m.at;t.unread=(t.unread||0)+1;renderHub();save()}

const CHAPTER_TWO_PATHS={entry_close:'threshold',listen_close:'listen',room_close:'room',wall_close:'wall',mirror_close:'mirror'};
const ALTERNATE_ARCS={"listen":{"title":"L’ASCOLTO","start":"Il secondo respiro si interrompe. La registrazione nella galleria continua a scorrere, anche con il telefono bloccato.","warning":"Non rispondere a una voce finché non sai da dove viene.","repeat":"Ti prepari al secondo respiro. Stavolta il silenzio arriva prima; nella registrazione senti il tuo passo prima di averlo fatto.","repeatClue":"Il suono precede il movimento: non è un semplice eco.","repeatDeath":"Trattieni il fiato come prima. L'altra respirazione si interrompe. Il tuo petto prova a riprendere aria, ma il suono è già stato cancellato.","observe":"Riascolto il file senza parlare","observeText":"Il file di durata negativa contiene una pausa, poi il cigolio del pavimento. Il cigolio reale arriva dopo la registrazione.","test":"Confronto il rumore di un passo con la registrazione","testText":"Muovi un piede sul tappeto: non produce rumore. Dal telefono arriva comunque il cigolio dell’asse. Le due fonti non sono nello stesso posto.","wrong":"Chiamo la voce per localizzarla","wrongDeath":"La tua voce torna dall’altoparlante e dal fondo del corridoio nello stesso istante. Poi parla senza che tu apra bocca. Il respiro che ti rimane non è il tuo.","risk":"Riascolto il file al contrario","riskText":"Una sillaba emerge dal fruscio. È il tuo nome, ma la voce non viene dall'altoparlante. È davanti alla tua gola.","riskDeath":"Pronunci il nome. Il corridoio risponde con una voce perfetta. La tua bocca continua a muoversi mentre il suono si sposta lontano.","verify":"La pausa registrata anticipa o segue il rumore reale?","correct":"Lo anticipa: il file non è un’eco.","wrongAnswer":"Lo segue: è un’eco del corridoio.","verifyText":"Il Numero Sconosciuto ammette che non ricorda questa pausa. Nel file la tua prossima inspirazione è già presente.","stabilize":"Disattivo l'altoparlante e mi sposto sul tappeto","stabilizeText":"La voce perde il riferimento al rumore reale; il respiro torna ad avere una sola origine.","unsafe":"Ripeto ad alta voce la sillaba","unsafeDeath":"Il suono passa dal telefono al tuo torace. Quando inspiri, senti una seconda inspirazione prendere tutto lo spazio.","finalText":"Il file arriva alla pausa impossibile. Senti una voce chiedere di completare la registrazione. Puoi spezzare il collegamento, conservare una prova o lasciarlo aperto.","endings":[["Interrompo il collegamento senza produrre altri suoni","SILENZIO","Disattivi l’audio. Il corridoio torna muto. Nel file, però, la pausa dura un secondo più del silenzio reale.","Hai isolato il segnale."],["Conservo la registrazione senza riprodurla","TRACCIA MUTA","Salvi la registrazione e spegni lo schermo. Quando lo riaccendi, una traccia nuova è già nella galleria. Non l’ascolti.","Hai conservato una prova per il futuro."],["Lascio che la voce finisca la frase","IL RESPIRO RESTANTE","La voce si spegne. Il silenzio dura finché non inspiri. Da allora, ogni respiro ha un secondo inizio.","Il contatto è rimasto aperto."]],"deadline":"Alle 00:48 il file arriva a zero. Il tuo respiro smette di fare rumore, ma il telefono continua a registrarlo.","media":"breath_20260929"},"room":{"title":"IL SECONDO TELEFONO","start":"La camera è chiusa. Dalla tasca arriva una vibrazione; dietro la porta, un'altra vibrazione identica la precede di un istante.","warning":"Non toccare il secondo dispositivo. Guarda soltanto cosa cambia.","repeat":"Ricordi il letto vuoto. Stavolta la foto è già aperta sul tuo telefono e il rumore viene dal comodino, non dal materasso.","repeatClue":"Il secondo dispositivo non occupa una posizione fissa; la foto e il suono discordano.","repeatDeath":"Cerchi il letto come la volta precedente. Sul comodino si accende uno schermo. Il tuo polso si piega verso una mano che non puoi vedere.","observe":"Confronto la foto della camera con ciò che vedo","observeText":"Nella foto una figura siede sul letto; dal vivo c’è soltanto il telefono. Il bordo del comodino coincide, la posizione del dispositivo no.","test":"Osservo quale schermo riceve per primo un messaggio","testText":"Sul secondo schermo appare una frase. Solo dopo il tuo telefono vibra con la stessa frase. Nessun tasto è stato premuto.","wrong":"Prendo il telefono sul letto","wrongDeath":"Le due vibrazioni diventano una. Lo schermo si accende con una fotografia delle tue dita dall’interno del vetro. Non riesci più a lasciare il dispositivo.","risk":"Avvicino i due schermi senza farli toccare","riskText":"Le lettere passano da un display all’altro. La sagoma nella foto sposta lentamente la testa, ma non mostra il volto.","riskDeath":"Gli schermi si toccano. Per un istante entrambi sono neri. Quando si riaccendono, la stanza è visibile soltanto dentro il vetro.","verify":"Quale dispositivo riceve la frase prima della vibrazione?","correct":"Il secondo: il mio riceve il messaggio dopo.","wrongAnswer":"Il mio: il secondo copia sempre il mio schermo.","verifyText":"Il Numero Sconosciuto non sa spiegare perché il secondo telefono anticipi le notifiche. Ora puoi distinguere un messaggio ricevuto da uno imitato.","stabilize":"Tengo i due schermi separati e copro il mio display","stabilizeText":"Le lettere smettono di migrare. Riapri il display solo quando la vibrazione cessa.","unsafe":"Metto i due telefoni a contatto","unsafeDeath":"La stanza si contrae nella superficie dei due schermi. Sul letto resta un telefono solo; nel riflesso ci sono due stanze vuote.","finalText":"Il secondo dispositivo mostra un messaggio senza mittente. La foto della camera cambia. Puoi interrompere la sincronizzazione, mantenere il ricevitore isolato o accettare il contatto.","endings":[["Isolo il mio schermo e interrompo il contatto","DISCONNESSO","La vibrazione sul letto si ferma. Il telefono rimane immobile, ma continua a indicare una carica che non diminuisce.","Hai separato i due segnali."],["Salvo la prova e lascio l’altro dispositivo isolato","DOPPIA TRACCIA","Conservi la foto. Sul tuo schermo compare una seconda icona di rete, grigia. Non la apri.","Hai conservato un collegamento inattivo."],["Accetto la notifica del secondo telefono","SINCRONIZZATO","La notifica scompare. Le due batterie mostrano lo stesso valore. Nel buio, un terzo dispositivo vibra.","Hai lasciato che la rete si estendesse."]],"deadline":"Alle 00:48 i due schermi si accendono nello stesso istante. La stanza scompare dal riflesso; rimane solo una schermata.","media":"room_photo_bed"},"wall":{"title":"QUATTRO COLPI","start":"La crepa è immobile. Quattro colpi lontani tornano a farsi sentire. L’ultimo non fa vibrare l’intonaco.","warning":"Non rispondere al ritmo prima di capire quale colpo viene davvero dal muro.","repeat":"Ricordi quattro colpi. Questa volta il quarto arriva per primo dal telefono, mentre la parete resta immobile.","repeatClue":"Il ritmo reale e quello riprodotto sono sfasati: il quarto non appartiene alla parete.","repeatDeath":"Bussi quattro volte come prima. La parete risponde prima dell'ultimo colpo. Le nocche che senti non sono più dalla tua parte.","observe":"Conto i colpi senza rispondere","observeText":"Tre colpi fanno tremare l’intonaco. Il quarto proviene dal telefono. Sul muro non lascia alcuna vibrazione.","test":"Osservo la crepa e il pulviscolo a ogni colpo","testText":"La polvere cade con i primi tre. Al quarto risale lungo la crepa, ma l’intonaco non trema. Il quarto è un segnale diverso.","wrong":"Batto quattro colpi in risposta","wrongDeath":"Il quarto colpo ti ritorna dentro il braccio. La parete si apre lungo l’ombra delle tue dita, e dall’altro lato qualcosa completa il ritmo.","risk":"Registro il ritmo e lo riproduco vicino al muro","riskText":"Il quarto impulso compare prima del primo. La crepa si allarga di un millimetro a ogni riproduzione.","riskDeath":"Riproduci ancora il file. Ogni impulso allarga la crepa finché il corridoio appare dall’altra parte. Il tuo braccio è già oltre il muro.","verify":"Quale colpo non fa tremare l’intonaco?","correct":"Il quarto: non devo riprodurlo sul muro.","wrongAnswer":"Il terzo: devo completare la sequenza con il quarto.","verifyText":"Il Numero Sconosciuto aveva ricordato solo tre. Il quarto è un contatto, non una risposta del materiale.","stabilize":"Allontano il telefono dal muro e interrompo la riproduzione","stabilizeText":"La crepa smette di crescere. Il pulviscolo torna a cadere nella direzione giusta.","unsafe":"Riproduco il quarto impulso sulla crepa","unsafeDeath":"Il muro si piega come uno schermo. Le nocche dall’altra parte battono direttamente contro le tue costole.","finalText":"Restano tre vibrazioni materiali e un quarto impulso digitale. La crepa si contrae. Devi decidere se spezzare il ritmo, conservarne la prova o rispondere.","endings":[["Lascio il quarto colpo senza risposta","RITMO INTERROTTO","La crepa si richiude. Tre colpi lontani si perdono nel silenzio. Il quarto rimane nella memoria del telefono.","Hai impedito l’apertura del varco."],["Conservo il ritmo senza riprodurlo vicino al muro","IL QUARTO SEGNALE","Salvi l’audio. La crepa resta sottile. Sul display appare un impulso in più, senza suono.","Hai conservato un segnale anomalo."],["Rispondo una sola volta al quarto colpo","RISPOSTA","Il muro tace. Da un’altra stanza arriva un colpo identico al tuo. Poi un altro, molto più vicino.","Hai spostato il contatto, non lo hai chiuso."]],"deadline":"Alle 00:48 i quattro colpi arrivano da tutte le pareti. Il quarto risuona dentro di te.","media":null},"mirror":{"title":"LO SPECCHIO","start":"La foto capovolta è ancora nella galleria. Sullo specchio, dove c’era la seconda frase, resta una traccia che non segue la condensa.","warning":"Non guardare il centro. Verifica i bordi e confrontali con la fotografia.","repeat":"Ricordi le tacche sul bordo inferiore. Stavolta sono sul bordo superiore, ma la foto le mostra ancora in basso.","repeatClue":"La posizione dei segni cambia soltanto nel riflesso, non nella cornice reale.","repeatDeath":"Cerchi le tacche in basso come prima. Il tuo riflesso si china prima di te. Quando ti rialzi, la tua immagine rimane lì.","observe":"Confronto la fotografia capovolta con la cornice","observeText":"La cornice è intatta. Nella foto l’ultima tacca è in basso, ma nel riflesso compare in alto. La cornice reale non si è mossa.","test":"Sposto lentamente il telefono lungo il bordo","testText":"Il riflesso mostra una notifica prima che appaia sullo schermo reale. Quando sposti il telefono, la notifica rimane ferma nel vetro.","wrong":"Guardo direttamente il centro","wrongDeath":"Il riflesso chiude gli occhi. Tu no. Il vetro si oscura dalla tua parte e per la prima volta non riesci a distinguere quale lato occupi.","risk":"Provo a coprire soltanto una metà dello specchio","riskText":"La parte coperta continua a riflettere la luce. Le tacche migrano verso il punto lasciato scoperto.","riskDeath":"Scopri di nuovo il vetro. Il panno ricade dalla parte opposta. Le tue dita lo seguono, anche se non hai mosso la mano.","verify":"Che cosa è rimasto nella stessa posizione reale?","correct":"La cornice: sono i segni nel riflesso a cambiare.","wrongAnswer":"Le tacche: è la cornice reale a spostarsi.","verifyText":"La notifica anticipata e il bordo stabile indicano che il riflesso non è una copia affidabile della stanza.","stabilize":"Copro il vetro interamente senza fissarne il centro","stabilizeText":"La luce smette di filtrare dal panno. La cornice torna a essere un oggetto senza profondità.","unsafe":"Tocco la tacca attraverso il vetro","unsafeDeath":"La tacca si allunga sotto il dito. Il riflesso ti prende la mano dall'altra parte e la cornice resta vuota.","finalText":"Nella foto torna la frase «HAI TROVATO UN’ALTRA USCITA». La cornice reale è ferma. Puoi negare il riflesso, conservarne la prova o seguire la notifica.","endings":[["Oscuro lo specchio e non seguo la notifica","NESSUN RIFLESSO","Il vetro coperto non proietta più luce. Nel telefono la foto resta capovolta, ma la notifica è scomparsa.","Hai impedito al riflesso di diventare un passaggio."],["Salvo la foto senza guardare il centro","L’ALTRA USCITA","La foto resta nella galleria. Sul bordo dell’immagine compare una tacca nuova, separata dalle altre.","Hai conservato una prova dell’uscita."],["Apro la notifica nel riflesso","DALL’ALTRA PARTE","Il telefono vibra. Il riflesso si allontana per primo. La cornice rimane dov’è, ma il bagno non è più silenzioso.","Hai accettato un contatto che non puoi localizzare."]],"deadline":"Alle 00:48 il riflesso spegne il suo telefono. Il tuo schermo diventa nero, anche se la batteria è ancora carica.","media":"mirror_photo"}};
function isAlternatePath(path){return Object.prototype.hasOwnProperty.call(ALTERNATE_ARCS,path)}
function alternateState(){return S.alternate||(S.alternate={observed:false,tested:false,verified:false,pressure:0,isolated:false})}
function alternateRepeat(path){return !!((META_STATE.alternateAttempts||{})[path]||(META_STATE.alternateDeaths||{})[path])}
function prepareAlternateChapter2(path,{preserveThreads=true}={}){
  if(!isAlternatePath(path))return;
  stopTimers();
  const loops=S.loops||0, previousThreads=preserveThreads?S.threads:{};
  S={started:true,alive:true,ending:false,chapterDone:false,chapterReached:2,chapterPath:path,chapter2Active:true,chapter2Ending:null,chapterPauseSec:null,startAt:Date.now(),node:'a2_'+path+'_start',history:[],loops,threads:previousThreads||{},activeThread:null,storyBegun:true,firstMessageSent:true,threshold:null,alternate:{observed:false,tested:false,verified:false,pressure:0,isolated:false}};
  for(const k of Object.keys(choiceState))delete choiceState[k];
  $('#overlay').classList.add('hidden');chat.replaceChildren();choices.replaceChildren();
  chatScreen.classList.add('hidden');galleryScreen.classList.add('hidden');hubScreen.classList.remove('hidden');
  renderHub();startClock();save();saveMeta({chapterReached:2,chapterPath:path});
  setTimeout(()=>go('a2_'+path+'_start'),650);
}
function restartAlternateLoop(){
  const path=S.chapterPath, attempts={...(META_STATE.alternateAttempts||{})};
  attempts[path]=(attempts[path]||0)+1;S.loops=(S.loops||0)+1;
  saveMeta({chapterReached:2,chapterPath:path,alternateAttempts:attempts});prepareAlternateChapter2(path,{preserveThreads:false});
}
async function playAlternateTransition(path){
  if(!isAlternatePath(path))return;
  if(!chapterTransition){prepareAlternateChapter2(path);return}
  if(chapterTransition.dataset.running==='1')return;
  chapterTransition.dataset.running='1';
  const title=chapterTransition.querySelector('.thresholdTitle strong');
  if(title)title.textContent=ALTERNATE_ARCS[path].title;
  menuPanel?.classList.add('hidden');confirmPanel?.classList.add('hidden');toast?.classList.add('hidden');
  chapterTransition.classList.remove('hidden','glitching');
  chapterTransition.classList.add('alternateTransition');
  chapterTransition.setAttribute('aria-hidden','false');void chapterTransition.offsetWidth;
  chapterTransition.classList.add('playing');await sleep(2100);
  openHub();chapterTransition.classList.add('glitching');
  try{if(navigator.vibrate)navigator.vibrate([22,22,38])}catch(_){}
  await sleep(420);chapterTransition.classList.add('hidden');chapterTransition.classList.remove('playing','glitching','alternateTransition');
  chapterTransition.setAttribute('aria-hidden','true');chapterTransition.dataset.running='0';if(title)title.textContent='LA SOGLIA';
  prepareAlternateChapter2(path);
}
function alternateChoice(label,next,mutate){return {...C(label,next,true),run:async()=>{mutate(alternateState());save();return go(next)}}}
function buildAlternateNodes(path,a){
  const p='a2_'+path+'_', c=(label,next)=>({...C(label,p+next,true),...(path==='wall'&&next==='observe'?{thresholdAudioCount:3}:path==='wall'&&next==='risk'?{thresholdAudioCount:4}:{})}), r=(label,next,fn)=>alternateChoice(label,p+next,fn), d=(label,death,rule)=>D(label,death,true,rule);
  const m=(text,who='sys',delay=650)=>M(text,who,delay), st=alternateState;
  const addEvidence=()=>{if(a.media)unlockMedia(a.media);if(path==='wall')pushAudioMessage('unknown','wall_four_knocks',{src:thresholdKnocks(4),title:'Quattro colpi — parete',kind:'audio registrato',mediaType:'audio',durationLabel:'00:04'},'me')};
  const finishChoices=()=>{
    const x=st();if(!x.observed||!x.tested)return [c('Torno a confrontare le prove','investigate'),d(a.wrong,a.wrongDeath,'hai agito senza due prove indipendenti')];
    if(!x.verified)return [c('Verifico la mia conclusione','verify'),d(a.unsafe,a.unsafeDeath,'hai agito prima di verificare')];
    if(x.pressure>=2&&!x.isolated)return [c(a.stabilize,'stabilize'),d(a.unsafe,a.unsafeDeath,'hai ignorato la contaminazione')];
    return a.endings.map((e,i)=>c(e[0],'end_'+i));
  };
  const nodes={
    start:{msgs:()=>[m(a.start),...(alternateRepeat(path)?[m('Ti resta un ricordo del tentativo precedente: '+((META_STATE.alternateDeaths||{})[path]||'la notte cambia quando provi a ripeterla')+'.'),m(a.repeat)]:[]),m(a.warning,'them')],choices:()=>alternateRepeat(path)?[c('Verifico che cosa è cambiato','repeat'),d('Ripeto esattamente ciò che ho fatto prima',a.repeatDeath,'hai seguito il ricordo senza controllare la nuova realtà')]:[c('Cerco una prova indipendente','investigate'),d(a.wrong,a.wrongDeath,'hai reagito senza verificare')]},
    repeat:{msgs:[m(a.repeatClue),m('Non è successo così la prima volta. Non fidarti del ricordo da solo.','them')],effect:async()=>{st().pressure=1;save()},choices:[c('Confronto le nuove prove','investigate')]},
    investigate:{msgs:[m('Il Numero Sconosciuto scrive «RICORDO». Poi si corregge: «CREDO».','them'),m(a.warning,'them')],choices:()=>[...(!st().observed?[c(a.observe,'observe')]:[]),...(!st().tested?[c(a.test,'test')]:[]),...(st().observed&&st().tested?[c('Incrocio le due prove','verify')]:[]),...(st().observed||st().tested?[c(a.risk,'risk')]:[]),d(a.wrong,a.wrongDeath,'hai agito senza verificare l’origine del fenomeno')]},
    observe:{msgs:[m(a.observeText),m('Una prova visiva o sonora da sola non basta.','them')],effect:async()=>{st().observed=true;addEvidence();save()},choices:[c('Torno a confrontare le prove','investigate'),c(a.risk,'risk')]},
    test:{msgs:[m(a.testText),m('Questa verifica non dipende dalla mia memoria.','them')],effect:async()=>{st().tested=true;save()},choices:[c('Torno a confrontare le prove','investigate'),c(a.risk,'risk')]},
    risk:{msgs:[m(a.riskText),m('Il telefono vibra sempre più forte. Non ripetere l’esperimento.','them')],effect:async()=>{st().pressure+=2;st().isolated=false;save()},choices:[c('Mi allontano e confronto le prove','investigate'),c(a.stabilize,'stabilize'),d('Ripeto l’esperimento',a.riskDeath,'hai alimentato una contaminazione già evidente')]},
    verify:{msgs:[m(a.verify,'them'),m('Rispondi usando quello che hai osservato, non quello che ti ho detto.','them')],choices:()=>st().observed&&st().tested?[r(a.correct,'verified',x=>{x.verified=true}),d(a.wrongAnswer,a.wrongDeath,'hai interpretato le prove nel verso sbagliato')]:[c('Mi manca una prova: torno a verificare','investigate'),d(a.wrong,a.wrongDeath,'hai formulato una conclusione senza prove')]},
    verified:{msgs:[m(a.verifyText),m(a.finalText)],choices:finishChoices},
    stabilize:{msgs:[m(a.stabilizeText),m('Non ripetere l’azione che ha provocato la contaminazione.','them')],effect:async()=>{st().pressure=0;st().isolated=true;save()},choices:finishChoices}
  };
  a.endings.forEach((e,i)=>{nodes['end_'+i]={msgs:[m(e[2]),m('Il Numero Sconosciuto smette di scrivere.','sys',800)],chapter2End:{id:path+'_'+i,title:e[1],note:e[3]}}});
  return Object.fromEntries(Object.entries(nodes).map(([k,v])=>[p+k,v]));
}
for(const [path,arc] of Object.entries(ALTERNATE_ARCS))Object.assign(NODES,buildAlternateNodes(path,arc));

async function start(){
  if(S.started)return;
  if((META_STATE.chapterReached||1)>=2&&isAlternatePath(META_STATE.chapterPath)){prepareAlternateChapter2(META_STATE.chapterPath,{preserveThreads:false});return;}
  if((META_STATE.chapterReached||1)>=2&&META_STATE.chapterPath==='threshold'){
    prepareThresholdChapter2({preserveThreads:false});
    return;
  }
  S.started=true;S.startAt=Date.now();S.activeThread=null;S.storyBegun=false;S.firstMessageSent=false;S.threads={};S.chapter2Active=false;S.chapter2Ending=null;S.chapterPauseSec=null;S.threshold=null;
  save();$('#overlay').classList.add('hidden');chatScreen.classList.add('hidden');galleryScreen.classList.add('hidden');hubScreen.classList.remove('hidden');renderHub();startClock();firstMessageTimer=setTimeout(deliverFirstMessage,3000)
}
const menuPanel=$('#menuPanel'),confirmPanel=$('#confirmPanel');let confirmAction=null;
function openMenu(){menuPanel.classList.remove('hidden')}
$('#menuBtn').addEventListener('click',openMenu);$('#hubMenuBtn').addEventListener('click',openMenu);
$('#menuClose').addEventListener('click',()=>menuPanel.classList.add('hidden'));
$('#backHub').addEventListener('click',openHub);
galleryFab.addEventListener('click',openGallery);backGallery.addEventListener('click',openHub);closeMedia.addEventListener('click',closeMediaViewer);mediaViewer.addEventListener('click',e=>{if(e.target===mediaViewer||e.target===mediaFull)closeMediaViewer()});window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!mediaViewer.classList.contains('hidden'))closeMediaViewer()});
function ask(kind){menuPanel.classList.add('hidden');confirmAction=kind;$('#confirmTitle').textContent=kind==='all'?'CANCELLARE TUTTO?':'RIAVVIARE IL LOOP?';$('#confirmText').textContent=kind==='all'?'Cancella anche i progressi conservati tra i loop. Non può essere annullato.':'Usalo se la partita sembra bloccata. Il loop corrente ripartirà dalle 00:01:00.';$('#confirmYes').textContent=kind==='all'?'CANCELLA TUTTO':'RIAVVIA';confirmPanel.classList.remove('hidden')}
$('#loopReset').addEventListener('click',()=>ask('loop'));$('#fullReset').addEventListener('click',()=>ask('all'));
$('#confirmNo').addEventListener('click',()=>{confirmPanel.classList.add('hidden');confirmAction=null});
$('#confirmYes').addEventListener('click',()=>{const a=confirmAction;confirmPanel.classList.add('hidden');a==='all'?resetAll():resetLoop()});
$('#start').addEventListener('click',start);$('#restart').addEventListener('click',restartChapter1PreserveKnowledge);
$('#notify').addEventListener('click',async()=>{try{if(!('Notification'in window))throw 0;const p=await Notification.requestPermission();$('#notify').textContent=p==='granted'?'NOTIFICHE ATTIVE':'NOTIFICHE NON DISPONIBILI'}catch(_){$('#notify').textContent='NOTIFICHE NON DISPONIBILI'}});
window.addEventListener('error',()=>{});
// Una partita lasciata a metà viene riavviata in modo pulito. Se esiste il checkpoint del Capitolo II, la Home offre il ritorno a LA SOGLIA.
try{const old=JSON.parse(localStorage.getItem(KEY));if(old&&old.started&&!old.chapterDone&&!old.ending){localStorage.removeItem(KEY)}}catch(_){localStorage.removeItem(KEY)}
if((META_STATE.chapterReached||1)>=2&&(META_STATE.chapterPath==='threshold'||isAlternatePath(META_STATE.chapterPath))){
  const startBtn=$('#start'), restartBtn=$('#restart');
  if(startBtn){startBtn.innerHTML='CONTINUA — CAPITOLO 2 <span>›</span>';startBtn.classList.add('chapter2ContinueHome')}
  if(restartBtn){restartBtn.textContent='RICOMINCIA DAL CAPITOLO 1';restartBtn.classList.remove('hidden')}
}
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').then(r=>r.update()).catch(()=>{});

}

initGame();
