const $=s=>document.querySelector(s),app=$('#app');
const S=JSON.parse(localStorage.talk||'{"lang":"en","box":{}}');
const save=()=>localStorage.talk=JSON.stringify(S);
const DAYS=[1,1,2,4,8,16];           // 단계별 복습 간격(일). 헷갈리면 0단계(내일)
const today=()=>Math.floor(Date.now()/864e5);
const key=(l,sc,i)=>l+'/'+sc+'/'+i;
let view={n:'home'},rec=null;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

// ---- 아이콘 (Lucide, ISC) ----
const P={
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
 briefcase:'<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
 plane:'<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
 repeat:'<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
 vol:'<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>',
 slow:'<circle cx="12" cy="12" r="10"/><path d="M12 6v6l3 2"/>',
 mic:'<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M19 10v1a7 7 0 0 1-14 0v-1"/><path d="M12 18v4"/>',
 stop:'<rect x="6" y="6" width="12" height="12" rx="2"/>',
 check:'<path d="M20 6 9 17l-5-5"/>',
 x:'<path d="M18 6 6 18M6 6l12 12"/>',
 eye:'<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
 left:'<path d="m15 18-6-6 6-6"/>',right:'<path d="m9 18 6-6-6-6"/>',
 spark:'<path d="M12 3l1.9 5.8L20 10l-6.1 1.2L12 17l-1.9-5.8L4 10l6.1-1.2z"/>',
 book:'<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>'};
const ic=(n,s=20,w=2)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${P[n]}</svg>`;

// ---- 소리 ----
function pickVoice(lang){if(!window.speechSynthesis)return null;const vs=speechSynthesis.getVoices(),L=lang.toLowerCase();
  return vs.find(v=>v.lang.replace('_','-').toLowerCase()===L)||vs.find(v=>v.lang.toLowerCase().startsWith(L.slice(0,2)))||null}
function speak(text,lang,rate){if(!window.speechSynthesis||!window.SpeechSynthesisUtterance)return false;
  speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang=lang;u.rate=rate;const v=pickVoice(lang);if(v)u.voice=v;speechSynthesis.speak(u);return true}
function say(slow,auto){const ok=speak(cur.it.t,DATA[S.lang].tts,slow?.55:.85);
  if(!ok&&!auto)note('이 브라우저는 소리 재생(TTS)이 안 돼. 크롬으로 열어 줘.')}
const note=m=>{const r=$('#res');if(r)r.innerHTML=`<div class="note">${m}</div>`};

// ---- 채점 ----
const NUM={0:'zero',1:'one',2:'two',3:'three',4:'four',5:'five',6:'six',7:'seven',8:'eight',9:'nine',10:'ten'};
const kata2hira=s=>s.replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60));
function norm(s,ja){
  if(ja)return kata2hira(s).replace(/[\s。、，．！？!?.,・'’「」\-]/g,'');
  return s.toLowerCase().replace(/[’]/g,"'").replace(/\b(\d+)\b/g,m=>NUM[m]||m).replace(/[^a-z0-9 ]/g,'').replace(/\s+/g,' ').trim()}
function sim(a,b){if(!a&&!b)return 1;const m=a.length,n=b.length;let p=Array.from({length:n+1},(_,j)=>j);
  for(let i=1;i<=m;i++){const q=[i];for(let j=1;j<=n;j++)q[j]=Math.min(p[j]+1,q[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=q}
  return 1-p[n]/Math.max(m,n,1)}
function score(heard,it){const ja=S.lang==='ja',h=norm(heard,ja);
  return Math.max(...[it.t].concat(it.r?[it.r]:[]).map(t=>sim(h,norm(t,ja))))}

// ---- 복습(간격 반복) ----
function due(lang){const out=[];for(const sc of DATA[lang].scenes)sc.items.forEach((it,i)=>{const b=S.box[key(lang,sc.id,i)];
  if(b&&b.due<=today())out.push({sc:sc.id,i})});return out}
function mark(k,good){const b=S.box[k]||{lv:0,due:0};b.lv=good?Math.min(b.lv+1,5):0;b.due=today()+(good?DAYS[b.lv]:1);S.box[k]=b;save()}
const studied=lang=>Object.keys(S.box).filter(k=>k.startsWith(lang+'/')).length;

// ---- 화면 ----
function go(v){view=v;render()}
function render(){if(rec){try{rec.abort()}catch(e){}rec=null}document.body.querySelector('.dock')?.remove();
  ({home,scene,study,review}[view.n])();scrollTo(0,0)}
function seg(){return `<div class="seg">${Object.entries(DATA).map(([k,v])=>`<button class="${k===S.lang?'on':''}" onclick="S.lang='${k}';save();render()">${v.name}</button>`).join('')}</div>`}
function home(){const L=DATA[S.lang],d=due(S.lang).length,n=studied(S.lang);
  const days=['일','월','화','수','목','금','토'],t=new Date();
  app.innerHTML=`<div class="eyebrow">${t.getMonth()+1}월 ${t.getDate()}일 ${days[t.getDay()]}요일</div><div class="title">하루 회화</div>${seg()}
  <button class="hero ${d?'':'idle'}" onclick="go({n:'review'})"><div class="hi">${ic('repeat',22)}</div>
   <div class="ht"><b>오늘의 복습</b><small>${d?'다시 볼 문장이 기다리고 있어':n?'오늘은 더 복습할 문장이 없어':'공부한 문장이 다음 날부터 여기 쌓여'}</small></div><div class="hn">${d}</div></button>
  <div class="sec">장면</div><div class="list">`+
  L.scenes.map(sc=>{const t=sc.items.length,k=sc.items.filter((_,i)=>S.box[key(S.lang,sc.id,i)]).length;
   return `<button class="row-item" onclick="go({n:'scene',sc:'${sc.id}'})"><div class="tile t-${sc.icon}">${ic(sc.icon,22)}</div>
    <div class="grow"><b>${sc.name}</b><div class="meta"><div class="pbar"><i style="width:${k/t*100}%"></i></div><span>${k} / ${t}</span></div></div><span class="chev">${ic('right',20)}</span></button>`}).join('')+`</div>
  <p class="foot">소리가 안 나면 폰 설정 → 텍스트 음성 변환에서 ${L.name} 음성 데이터를 설치해 줘. 따라 말하기는 크롬에서 마이크를 허용해야 해.</p>`}
function scene(){const sc=DATA[S.lang].scenes.find(s=>s.id===view.sc);
  app.innerHTML=`<div class="top"><button class="iconbtn" onclick="go({n:'home'})" aria-label="뒤로">${ic('left',20)}</button><div class="tile t-${sc.icon}" style="width:36px;height:36px;border-radius:11px">${ic(sc.icon,18)}</div><h2>${sc.name}</h2></div><div class="list">`+
  sc.items.map((it,i)=>{const on=S.box[key(S.lang,sc.id,i)];
   return `<button class="row-item phr" onclick="go({n:'study',sc:'${sc.id}',i:${i}})"><div class="grow"><b>${esc(it.t)}</b><small>${esc(it.k)}</small></div><div class="dot ${on?'on':''}">${ic('check',14,3)}</div></button>`}).join('')+'</div>'}
function study(){const sc=DATA[S.lang].scenes.find(s=>s.id===view.sc),it=sc.items[view.i],k=key(S.lang,sc.id,view.i);
  const list=view.list,pos=view.pos||0,total=list?list.length:sc.items.length,now=list?pos:view.i,hide=!!view.hide;
  const showR=it.r&&norm(it.r,true)!==norm(it.t,true);
  app.innerHTML=`<div class="top"><button class="iconbtn" onclick="go(${list?"{n:'home'}":"{n:'scene',sc:'"+sc.id+"'}"})" aria-label="나가기">${ic('left',20)}</button>
   <div class="prog"><i style="width:${(now+1)/total*100}%"></i></div><span class="count">${now+1} / ${total}</span></div>
  <div class="card ${hide?'blur':''}" ${hide?`onclick="view.hide=false;render()"`:''}>
   <span class="tag">${list?'복습 · ':''}${sc.name}</span>
   <div class="ans"><div class="big">${esc(it.t)}</div>${showR?`<div class="rd">${esc(it.r)}</div>`:''}<div class="pr">${esc(it.p)}</div></div>
   <div class="hr"></div><div class="mn">${esc(it.k)}</div>
   ${hide?`<div class="reveal"><span>${ic('eye',16)}먼저 말해 보고, 눌러서 정답 보기</span></div>`:''}</div>
  <div class="ctl">
   <button class="pill" onclick="say(0)"><span class="c">${ic('vol',22)}</span>듣기</button>
   <button class="pill mic" id="mic" onclick="listen()"><span class="c">${ic('mic',30)}</span><span id="micl">따라 말하기</span></button>
   <button class="pill" onclick="say(1)"><span class="c">${ic('slow',22)}</span>느리게</button></div>
  <div class="res" id="res"></div>`;
  const dock=document.createElement('div');dock.className='dock';
  dock.innerHTML=`<div class="in"><button class="ghost" onclick="rate(false)">${ic('x',18,2.4)}헷갈려</button><button class="primary" onclick="rate(true)">${ic('check',18,2.6)}알겠어</button></div>`;
  document.body.appendChild(dock);
  window.cur={it,k,sc}}
function micState(on){const m=$('#mic');if(!m)return;m.classList.toggle('on',on);m.querySelector('.c').innerHTML=ic(on?'stop':'mic',on?26:30);$('#micl').textContent=on?'듣는 중…':'따라 말하기'}
const ERR={'not-allowed':'마이크 권한을 허용해 줘.','service-not-allowed':'마이크 권한을 허용해 줘.','no-speech':'소리가 안 들렸어. 버튼을 누르고 바로 말해 봐.','audio-capture':'마이크를 찾지 못했어.','network':'음성 인식 서버에 연결하지 못했어. 인터넷을 확인하거나, 앱 안 브라우저라면 크롬에서 열어 줘.'};
function listen(){const R=window.SpeechRecognition||window.webkitSpeechRecognition,res=$('#res');
  if(!R)return note('이 브라우저는 음성 인식이 안 돼. 크롬으로 열어 줘.');
  if(rec){try{rec.abort()}catch(e){}rec=null;return micState(false)}   // 듣는 중에 다시 누르면 멈춤
  if(window.speechSynthesis)speechSynthesis.cancel();
  const r=rec=new R();r.lang=DATA[S.lang].tts;r.maxAlternatives=5;r.interimResults=false;micState(true);res.innerHTML='';
  r.onresult=e=>{const alts=[...e.results[0]].map(a=>a.transcript);
    const best=alts.map(a=>({a,s:score(a,cur.it)})).sort((x,y)=>y.s-x.s)[0],pc=Math.round(best.s*100),c=pc>=80?'ok':pc>=50?'mid':'no';
    res.innerHTML=`<div class="result"><div class="ring ${c}">${pc}</div><div class="grow"><b>${pc>=80?'좋아, 거의 똑같아':pc>=50?'괜찮아, 한 번 더 해 볼까':'다시 듣고 천천히 따라 해 봐'}</b><small>들린 말 · ${esc(best.a)}</small></div></div>`};
  r.onerror=e=>{if(e.error!=='aborted')note(ERR[e.error]||'인식 실패: '+esc(e.error))};
  r.onend=()=>{if(rec===r)rec=null;micState(false)};
  try{r.start()}catch(e){rec=null;micState(false);note('마이크를 시작하지 못했어. 다시 눌러 줘.')}}
function rate(good){mark(cur.k,good);const list=view.list;
  if(list){const pos=(view.pos||0)+1;if(pos>=list.length)return go({n:'review'});
    view={n:'study',sc:list[pos].sc,i:list[pos].i,list,pos,hide:true}}
  else{if(view.i+1>=cur.sc.items.length)return go({n:'scene',sc:cur.sc.id});view.i++}
  render();if(!view.hide)say(0,true)}
function review(){const l=due(S.lang);
  if(!l.length){const any=studied(S.lang)>0;
    app.innerHTML=`<div class="top"><button class="iconbtn" onclick="go({n:'home'})" aria-label="뒤로">${ic('left',20)}</button><h2>복습</h2></div>${seg()}<div class="card empty">`+(any
      ?`<div class="tile t-briefcase">${ic('spark',26)}</div><b>오늘 복습 끝</b><p>헷갈린 문장은 내일, 아는 문장은 1·2·4·8·16일 뒤에 다시 나와.</p>`
      :`<div class="tile t-sun">${ic('book',26)}</div><b>아직 공부한 문장이 없어</b><p>처음 화면에서 장면을 골라 시작해 봐.<br>공부한 문장은 다음 날부터 여기 나와.</p>`)+`</div>`;return}
  go({n:'study',sc:l[0].sc,i:l[0].i,list:l,pos:0,hide:true})}

if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
if(window.speechSynthesis){speechSynthesis.getVoices();speechSynthesis.onvoiceschanged=()=>speechSynthesis.getVoices()}
render();
