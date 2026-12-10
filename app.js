const $=s=>document.querySelector(s),app=$('#app');
const S=JSON.parse(localStorage.talk||'{"lang":"en","box":{}}');
const save=()=>localStorage.talk=JSON.stringify(S);
const DAYS=[0,1,2,4,8,16];           // 박스별 복습 간격(일)
const today=()=>Math.floor(Date.now()/864e5);
const key=(l,sc,i)=>l+'/'+sc+'/'+i;
let view={n:'home'};
function esc(s){return s.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]))}
function speak(text,lang,rate=.85){if(!window.speechSynthesis){alert('이 브라우저는 소리 재생(TTS)을 지원하지 않아. 크롬으로 열어 줘.');return}speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang=lang;u.rate=rate;
  const v=speechSynthesis.getVoices().find(v=>v.lang.replace('_','-')===lang);if(v)u.voice=v;speechSynthesis.speak(u)}
function norm(s,ja){return s.toLowerCase().replace(ja?/[\s。、！？!?.,'’\-]/g:/[^a-z0-9 ]/g,'').replace(/\s+/g,' ').trim()}
function sim(a,b){if(!a&&!b)return 1;const m=a.length,n=b.length,d=Array.from({length:m+1},(_,i)=>[i,...Array(n).fill(0)]);
  for(let j=1;j<=n;j++)d[0][j]=j;for(let i=1;i<=m;i++)for(let j=1;j<=n;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
  return 1-d[m][n]/Math.max(m,n,1)}
function due(lang){const out=[];for(const sc of DATA[lang].scenes)sc.items.forEach((it,i)=>{const b=S.box[key(lang,sc.id,i)];
  if(b&&b.due<=today())out.push({sc,i,it})});return out}
function mark(k,good){const b=S.box[k]||{lv:0,due:0};b.lv=good?Math.min(b.lv+1,5):0;b.due=today()+DAYS[b.lv]||today()+1;if(!good)b.due=today()+1;S.box[k]=b;save()}
function render(){({home,scene,study,review}[view.n])()}
function head(){const L=DATA[S.lang];return `<h1>하루 회화</h1><div class="sub">하루 5분, 한 장면씩</div>
<div class="tabs">${Object.entries(DATA).map(([k,v])=>`<button class="${k===S.lang?'on':''}" onclick="S.lang='${k}';save();render()">${v.name}</button>`).join('')}</div>`}
function home(){const L=DATA[S.lang],d=due(S.lang).length;
  app.innerHTML=head()+`<button class="item" style="margin-bottom:12px;border-color:var(--ac)" onclick="view={n:'review'};render()"><span>🔁 복습하기<br><small>오늘 복습할 문장</small></span><b>${d}개</b></button><div class="grid">`+
  L.scenes.map(sc=>{const n=sc.items.length,k=sc.items.filter((_,i)=>S.box[key(S.lang,sc.id,i)]).length;
   return `<button class="item" onclick="view={n:'scene',sc:'${sc.id}'};render()"><span>${sc.icon} ${sc.name}<br><small>${k}/${n} 공부함</small></span><span>›</span></button>`}).join('')+`</div>
  <p class="sub" style="margin-top:20px">소리가 안 나면 폰 설정에서 ${L.name} 음성 데이터를 설치해 줘. 말하기 인식은 크롬에서 마이크를 허용해야 해.</p>`}
function scene(){const L=DATA[S.lang],sc=L.scenes.find(s=>s.id===view.sc);
  app.innerHTML=`<button class="back" onclick="view={n:'home'};render()">‹ 처음</button><h1>${sc.icon} ${sc.name}</h1><div class="grid">`+
  sc.items.map((it,i)=>`<button class="item" onclick="view={n:'study',sc:'${sc.id}',i:${i},list:null};render()"><span>${esc(it.t)}<br><small>${it.k}</small></span><span>${S.box[key(S.lang,sc.id,i)]?'✓':''}</span></button>`).join('')+'</div>'}
let rec=null;
function study(){const L=DATA[S.lang],sc=L.scenes.find(s=>s.id===view.sc),it=sc.items[view.i],k=key(S.lang,sc.id,view.i);
  const list=view.list,pos=view.pos||0,total=list?list.length:sc.items.length;
  const hide=view.hide;
  app.innerHTML=`<button class="back" onclick="${list?"view={n:'home'}":"view={n:'scene',sc:'"+sc.id+"'}"};render()">‹ 나가기</button>
  <div class="bar"><i style="width:${(list?pos:view.i)/total*100}%"></i></div><span class="chip">${sc.name} · ${list?pos+1:view.i+1}/${total}</span>
  <div class="card"><div class="big ${hide?'hide':''}" onclick="view.hide=false;render()">${esc(it.t)}</div>
  ${it.r?`<div class="rd ${hide?'hide':''}">${it.r}</div>`:''}<div class="pr ${hide?'hide':''}">${it.p}</div><div class="mn">${it.k}</div></div>
  <div class="row"><button class="btn" onclick="say(0)">🔊 듣기</button><button class="btn" onclick="say(1)">🐢 느리게</button></div>
  <div class="row"><button class="btn pri" id="mic" onclick="listen()">🎤 따라 말하기</button></div>
  <div id="res"></div>
  <div class="row"><button class="btn" onclick="rate(false)">🤔 헷갈려</button><button class="btn" onclick="rate(true)">👍 알겠어</button></div>`;
  window.cur={it,k,sc}}
function say(slow){speak(cur.it.t,DATA[S.lang].tts,slow?.55:.85)}
function listen(){const R=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!R){$('#res').innerHTML='<p class="no">이 브라우저는 음성 인식이 안 돼. 크롬으로 열어 줘.</p>';return}
  rec=new R();rec.lang=DATA[S.lang].tts;rec.maxAlternatives=3;$('#mic').textContent='🎙️ 듣는 중…';
  rec.onresult=e=>{const ja=S.lang==='ja',want=norm(cur.it.t,ja),alts=[...e.results[0]].map(a=>a.transcript);
    const best=alts.map(a=>({a,s:sim(norm(a,ja),want)})).sort((x,y)=>y.s-x.s)[0],pc=Math.round(best.s*100);
    $('#res').innerHTML=`<div class="card"><div class="score ${pc>=80?'ok':pc>=50?'':'no'}">${pc}점</div><div class="sub" style="text-align:center">들린 말: ${esc(best.a)}</div><div style="text-align:center;margin-top:6px">${pc>=80?'좋아! 거의 똑같아 👏':pc>=50?'괜찮아, 한 번 더!':'다시 천천히 들어 보고 해 봐'}</div></div>`;
    if(pc<50)mark(cur.k,false)};
  rec.onerror=e=>$('#res').innerHTML=`<p class="no">${e.error==='not-allowed'?'마이크 권한을 허용해 줘.':'인식 실패: '+e.error}</p>`;
  rec.onend=()=>{const m=$('#mic');if(m)m.textContent='🎤 따라 말하기'};
  rec.start()}
function rate(good){mark(cur.k,good);const list=view.list;
  if(list){view.pos=(view.pos||0)+1;if(view.pos>=list.length){view={n:'home'};return render()}
    const n=list[view.pos];view.sc=n.sc.id;view.i=n.i;view.hide=true}
  else{const sc=cur.sc;if(view.i+1>=sc.items.length){view={n:'scene',sc:sc.id};return render()}view.i++}
  render();say(0)}
function review(){const l=due(S.lang);if(!l.length){app.innerHTML=head()+`<button class="back" onclick="view={n:'home'};render()">‹ 처음</button><div class="card"><div class="big">오늘 복습 끝! 🎉</div><p class="sub">공부한 문장은 헷갈리면 내일, 알면 며칠 뒤에 다시 나와.</p></div>`;return}
  view={n:'study',sc:l[0].sc.id,i:l[0].i,list:l,pos:0,hide:true};render()}
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
if(window.speechSynthesis)speechSynthesis.onvoiceschanged=()=>{};render();
