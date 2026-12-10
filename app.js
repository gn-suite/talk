const $=s=>document.querySelector(s),app=$('#app');
const S=JSON.parse(localStorage.talk||'{"lang":"en","box":{}}');
const save=()=>localStorage.talk=JSON.stringify(S);
const DAYS=[1,1,2,4,8,16];           // 단계별 복습 간격(일). 헷갈리면 0단계(내일)
const today=()=>Math.floor(Date.now()/864e5);
const key=(l,sc,i)=>l+'/'+sc+'/'+i;
let view={n:'home'},rec=null;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

// ---- 소리 ----
function pickVoice(lang){if(!window.speechSynthesis)return null;const vs=speechSynthesis.getVoices(),L=lang.toLowerCase();
  return vs.find(v=>v.lang.replace('_','-').toLowerCase()===L)||vs.find(v=>v.lang.toLowerCase().startsWith(L.slice(0,2)))||null}
function speak(text,lang,rate){if(!window.speechSynthesis||!window.SpeechSynthesisUtterance)return false;
  speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang=lang;u.rate=rate;const v=pickVoice(lang);if(v)u.voice=v;speechSynthesis.speak(u);return true}
function say(slow,auto){const ok=speak(cur.it.t,DATA[S.lang].tts,slow?.55:.85);
  if(!ok&&!auto)$('#res').innerHTML='<p class="no">이 브라우저는 소리 재생(TTS)이 안 돼. 크롬으로 열어 줘.</p>'}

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
  const targets=[it.t].concat(it.r?[it.r]:[]);return Math.max(...targets.map(t=>sim(h,norm(t,ja))))}

// ---- 복습(간격 반복) ----
function due(lang){const out=[];for(const sc of DATA[lang].scenes)sc.items.forEach((it,i)=>{const b=S.box[key(lang,sc.id,i)];
  if(b&&b.due<=today())out.push({sc:sc.id,i})});return out}
function mark(k,good){const b=S.box[k]||{lv:0,due:0};b.lv=good?Math.min(b.lv+1,5):0;b.due=today()+(good?DAYS[b.lv]:1);S.box[k]=b;save()}

// ---- 화면 ----
function go(v){view=v;render()}
function render(){if(rec){try{rec.abort()}catch(e){}rec=null}({home,scene,study,review}[view.n])();scrollTo(0,0)}
function head(){return `<h1>하루 회화</h1><div class="sub">하루 5분, 한 장면씩</div>
<div class="tabs">${Object.entries(DATA).map(([k,v])=>`<button class="${k===S.lang?'on':''}" onclick="S.lang='${k}';save();render()">${v.name}</button>`).join('')}</div>`}
function home(){const L=DATA[S.lang],d=due(S.lang).length;
  app.innerHTML=head()+`<button class="item" style="margin-bottom:12px;border-color:var(--ac)" onclick="go({n:'review'})"><span>🔁 복습하기<br><small>${d?'오늘 다시 볼 문장이 있어':'오늘 복습할 문장 없음'}</small></span><b>${d}개</b></button><div class="grid">`+
  L.scenes.map(sc=>{const n=sc.items.length,k=sc.items.filter((_,i)=>S.box[key(S.lang,sc.id,i)]).length;
   return `<button class="item" onclick="go({n:'scene',sc:'${sc.id}'})"><span>${sc.icon} ${sc.name}<br><small>${k}/${n} 공부함</small></span><span>›</span></button>`}).join('')+`</div>
  <p class="sub" style="margin-top:20px">소리가 안 나면 폰 설정 → 텍스트 음성 변환에서 ${L.name} 음성 데이터를 설치해 줘. 따라 말하기는 크롬에서 마이크를 허용해야 해.</p>`}
function scene(){const sc=DATA[S.lang].scenes.find(s=>s.id===view.sc);
  app.innerHTML=`<button class="back" onclick="go({n:'home'})">‹ 처음</button><h1>${sc.icon} ${sc.name}</h1><div class="grid">`+
  sc.items.map((it,i)=>`<button class="item" onclick="go({n:'study',sc:'${sc.id}',i:${i}})"><span>${esc(it.t)}<br><small>${esc(it.k)}</small></span><span>${S.box[key(S.lang,sc.id,i)]?'✓':''}</span></button>`).join('')+'</div>'}
function study(){const sc=DATA[S.lang].scenes.find(s=>s.id===view.sc),it=sc.items[view.i],k=key(S.lang,sc.id,view.i);
  const list=view.list,pos=view.pos||0,total=list?list.length:sc.items.length,now=list?pos:view.i,hide=view.hide?'hide':'';
  const showR=it.r&&norm(it.r,true)!==norm(it.t,true);
  app.innerHTML=`<button class="back" onclick="go(${list?"{n:'home'}":"{n:'scene',sc:'"+sc.id+"'}"})">‹ 나가기</button>
  <div class="bar"><i style="width:${now/total*100}%"></i></div><span class="chip">${list?'복습':sc.name} · ${now+1}/${total}</span>
  <div class="card" ${hide?`onclick="view.hide=false;render()"`:''}>
   <div class="big ${hide}">${esc(it.t)}</div>${showR?`<div class="rd ${hide}">${esc(it.r)}</div>`:''}<div class="pr ${hide}">${esc(it.p)}</div>
   <div class="mn">${esc(it.k)}</div>${hide?'<div class="sub" style="margin-top:8px">뜻을 보고 먼저 말해 본 뒤, 눌러서 정답 보기</div>':''}</div>
  <div class="row"><button class="btn" onclick="say(0)">🔊 듣기</button><button class="btn" onclick="say(1)">🐢 느리게</button></div>
  <div class="row"><button class="btn pri" id="mic" onclick="listen()">🎤 따라 말하기</button></div>
  <div id="res"></div>
  <div class="row"><button class="btn" onclick="rate(false)">🤔 헷갈려</button><button class="btn" onclick="rate(true)">👍 알겠어</button></div>`;
  window.cur={it,k,sc}}
const ERR={'not-allowed':'마이크 권한을 허용해 줘.','service-not-allowed':'마이크 권한을 허용해 줘.','no-speech':'소리가 안 들렸어. 버튼을 누르고 바로 말해 봐.','audio-capture':'마이크를 찾지 못했어.','network':'인터넷 연결이 필요해.'};
function listen(){const R=window.SpeechRecognition||window.webkitSpeechRecognition,res=$('#res'),mic=$('#mic');
  if(!R){res.innerHTML='<p class="no">이 브라우저는 음성 인식이 안 돼. 크롬으로 열어 줘.</p>';return}
  if(rec){try{rec.abort()}catch(e){}rec=null;mic.textContent='🎤 따라 말하기';return}   // 듣는 중에 다시 누르면 멈춤
  if(window.speechSynthesis)speechSynthesis.cancel();
  const r=rec=new R();r.lang=DATA[S.lang].tts;r.maxAlternatives=5;r.interimResults=false;mic.textContent='🎙️ 듣는 중… (누르면 멈춤)';res.innerHTML='';
  r.onresult=e=>{const alts=[...e.results[0]].map(a=>a.transcript);
    const best=alts.map(a=>({a,s:score(a,cur.it)})).sort((x,y)=>y.s-x.s)[0],pc=Math.round(best.s*100);
    res.innerHTML=`<div class="card"><div class="score ${pc>=80?'ok':pc>=50?'':'no'}">${pc}점</div><div class="sub" style="text-align:center">들린 말: ${esc(best.a)}</div><div style="text-align:center;margin-top:6px">${pc>=80?'좋아! 거의 똑같아 👏':pc>=50?'괜찮아, 한 번 더!':'🔊 다시 듣고 천천히 해 봐'}</div></div>`};
  r.onerror=e=>{if(e.error!=='aborted')res.innerHTML=`<p class="no">${ERR[e.error]||'인식 실패: '+esc(e.error)}</p>`};
  r.onend=()=>{if(rec===r)rec=null;const m=$('#mic');if(m)m.textContent='🎤 따라 말하기'};
  try{r.start()}catch(e){rec=null;mic.textContent='🎤 따라 말하기';res.innerHTML='<p class="no">마이크를 시작하지 못했어. 다시 눌러 줘.</p>'}}
function rate(good){mark(cur.k,good);const list=view.list;
  if(list){const pos=(view.pos||0)+1;if(pos>=list.length)return go({n:'review'});
    view={n:'study',sc:list[pos].sc,i:list[pos].i,list,pos,hide:true}}
  else{if(view.i+1>=cur.sc.items.length)return go({n:'scene',sc:cur.sc.id});view.i++}
  render();if(!view.hide)say(0,true)}
function review(){const l=due(S.lang);
  if(!l.length){app.innerHTML=head()+`<button class="back" onclick="go({n:'home'})">‹ 처음</button><div class="card"><div class="big">오늘 복습 끝! 🎉</div><p class="sub">공부한 문장은 헷갈리면 내일, 알면 1·2·4·8·16일 뒤에 다시 나와.</p></div>`;return}
  go({n:'study',sc:l[0].sc,i:l[0].i,list:l,pos:0,hide:true})}

if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
if(window.speechSynthesis){speechSynthesis.getVoices();speechSynthesis.onvoiceschanged=()=>speechSynthesis.getVoices()}
render();
