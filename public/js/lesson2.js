// 수업 2: 10년 뒤 우리 동네
const L2 = { title: "10년 뒤 우리 동네" };
const S2 = { manifest:null, ds:null, rows:[], guess:null, model:null, target:null, aiExplain:"",
             myProblems:"", aiProblems:[], reflect:"", chat:[], card:{problem:"", ideas:["","",""]} };

/* ---------- 데이터 ---------- */
async function loadManifest(){
  if(S2.manifest) return S2.manifest;
  const r = await fetch("data/datasets.json"); S2.manifest = await r.json(); return S2.manifest;
}
function parseCsv(t){
  return t.trim().split(/\r?\n/).slice(1).map(l=>l.split(",")).map(([y,v])=>({year:+y,value:+v})).filter(r=>r.year&&!isNaN(r.value));
}
// AI 예측: 지난 숫자로 여러 모양(직선·최근 흐름·점점 느려지는 곡선)을 만들어 보고,
// 가장 최근 해를 맞혀 보는 시험(백테스트)에서 오차가 작은 모양을 고릅니다.
function olsFit(xs,vs){
  const m=xs.length, mx=xs.reduce((a,b)=>a+b,0)/m, my=vs.reduce((a,b)=>a+b,0)/m;
  let sxx=0,sxy=0; xs.forEach((x,i)=>{ sxx+=(x-mx)*(x-mx); sxy+=(x-mx)*(vs[i]-my); });
  const a=sxx?sxy/sxx:0; return {a,b:my-a*mx};
}
const FORECASTERS={
  line:{ desc:"지난 숫자가 변해 온 속도를 그대로 이어서 쭉 계산했어요.",
    make:v=>{ const {a,b}=olsFit(v.map((_,i)=>i),v); return h=>a*(v.length-1+h)+b; } },
  recent:{ desc:"최근 몇 해의 변화가 더 중요하다고 보고, 최근 흐름을 이어서 계산했어요.",
    make:v=>{ const k=Math.min(5,v.length), s=v.slice(-k), {a,b}=olsFit(s.map((_,i)=>i),s); return h=>a*(k-1+h)+b; } },
  curve:{ desc:"변하는 속도가 점점 느려지는 모양을 찾아서 곡선으로 계산했어요.",
    make:v=>{
      let best=null;
      for(const al of [.3,.5,.7,.9]) for(const be of [.1,.3,.5]) for(const ph of [.8,.9,.95]){
        let l=v[0], b=v.length>1?v[1]-v[0]:0, sse=0;
        for(let i=1;i<v.length;i++){ const f=l+ph*b; sse+=(v[i]-f)**2; const ln=al*v[i]+(1-al)*f; b=be*(ln-l)+(1-be)*ph*b; l=ln; }
        if(!best||sse<best.sse) best={sse,l,b,ph};
      }
      return h=>{ let g=0,p=1; for(let i=1;i<=h;i++){ p*=best.ph; g+=p; } return best.l+g*best.b; };
    } },
};
function fitModel(rows,dec=0){
  const v=rows.map(r=>r.value), n=v.length, q=10**dec;
  const scale=v.reduce((a,b)=>a+Math.abs(b),0)/n||1;
  const err={};
  for(const [k,F] of Object.entries(FORECASTERS)){
    let s=0,c=0;
    for(let t=Math.max(3,n-3);t<n;t++){ const f=F.make(v.slice(0,t)); for(let h=1;h<=2&&t+h-1<n;h++){ s+=Math.abs(f(h)-v[t+h-1]); c++; } }
    err[k]=c?s/c/scale:Infinity;
  }
  // 10년 뒤 값이 지난 값의 범위를 너무 벗어나는 모양(예: 0이 되거나 몇 배로 폭증)은 제외
  const lo=Math.min(...v), hi=Math.max(...v);
  const sane=k=>{ const x=FORECASTERS[k].make(v)(10); return x>=lo*0.4 && x<=hi*2.5; };
  let kind=null;
  for(const k of ["curve","line","recent"]){ if(!sane(k)) continue; if(kind===null || err[k]<err[kind]*0.9) kind=k; }
  if(kind===null) kind="curve";
  const f=FORECASTERS[kind].make(v);
  const last=rows[n-1].year;
  return { kind, desc:FORECASTERS[kind].desc, err, at:y=>y<=last?v[n-1]:Math.max(0,Math.round(f(y-last)*q)/q) };
}
// 받침이 있으면 a, 없으면 b (한글이 아니면 a)
const josa=(w,a,b)=>{ const t=String(w).trim().replace(/㎥$/,"미터"); const c=t.slice(-1).charCodeAt(0); return (c>=0xAC00&&c<=0xD7A3) ? ((c-0xAC00)%28?a:b) : a; };
const fmt = n => Number(n).toLocaleString("ko-KR",{maximumFractionDigits:2});
const rnd = n => { const p=10**((S2.ds&&S2.ds.decimals)||0); return Math.round(n*p)/p; };
const ctx2 = () => {
  const d=S2.ds, last=S2.rows[S2.rows.length-1];
  return `학생이 고른 데이터: ${d.title} (단위: ${d.unit}, 출처: ${d.source})
지난 ${S2.rows.length}년 값: ${S2.rows.map(r=>r.year+"년 "+r.value).join(", ")}
${S2.target}년 학생의 예상: ${S2.guess}${d.unit}
${S2.target}년 AI 예측값: ${S2.model.at(S2.target)}${d.unit} (계산 방식: ${S2.model.desc})
${S2.myProblems?`학생이 예상한 앞으로의 문제: ${S2.myProblems}`:""}
수업 목표: 이 숫자 변화가 우리 동네에 어떤 문제를 만들 수 있을지 학생이 예상하고, 그 문제를 미리 막는 방법을 스스로 생각하도록 질문으로 돕는다. 학생이 만 10세임을 기억한다.`;
};
const sourceBanner = () => { const d=S2.ds; return d ? `<div class="reason" style="background:#eef7ee;border-color:#b7d6c3">✔ <b>실제 자료</b>예요. 출처: ${esc(d.source)}</div>` : ""; };

/* ---------- 1단계: 데이터 고르기 ---------- */
async function lesson2Step1(v){
  v.innerHTML = `<h1>🗂️ ① 분석할 데이터 고르기</h1><p class="lead">우리 동네에 대해 궁금한 숫자를 하나 골라 보세요.</p>
    <div class="mission"><b>이번 시간 미션</b> · 지난 10년 동안 변한 숫자를 보고, 10년 뒤에는 어떻게 될지 생각해 봐요.</div><div class="card"><h3>수업 코드 <small>(선생님이 알려 주는 코드 — AI 친구와 이야기할 때 필요해요)</small></h3>
    <input type="text" id="code" placeholder="선생님이 알려 준 코드" value="${esc(sessionStorage.getItem("class-code")||"")}" autocomplete="off"></div><div id="box">불러오는 중…</div>`;
  $("#code").oninput=e=>sessionStorage.setItem("class-code",e.target.value.trim());
  const m = await loadManifest();
  const cats=[...new Set(m.datasets.map(d=>d.category))];
  $("#box").innerHTML = cats.map(c=>`<h2 style="margin-top:18px">${esc(c)}</h2><div class="flow">${m.datasets.filter(d=>d.category===c).map(d=>`
    <button class="card dsc ${S2.ds&&S2.ds.id===d.id?"sel":""}" data-id="${d.id}" style="text-align:left;cursor:pointer;font:inherit;color:inherit">
      <div class="num">${d.icon}</div><b>${esc(d.title)}</b><p class="small">${esc(d.about)}</p><small>출처: ${esc(d.source)}</small></button>`).join("")}</div>`).join("") + `<div class="row"><button id="next" ${S2.ds?"":"disabled"}>다음: 10년 뒤 숫자 예상하기 →</button></div>`;
  $$(".dsc").forEach(b=>b.onclick=async()=>{
    const d=m.datasets.find(x=>x.id===b.dataset.id);
    const rows=parseCsv(await (await fetch("data/"+d.file)).text());
    Object.assign(S2,{ds:d,rows,opened:false,guess:null,showModel:false,model:fitModel(rows,d.decimals||0),target:rows[rows.length-1].year+10,aiExplain:"",myProblems:"",aiProblems:[],reflect:"",chat:[],card:{problem:"",ideas:["","",""]}});
    $$(".dsc").forEach(x=>x.classList.toggle("sel",x===b)); $("#next").disabled=false; renderSteps();
  });
  $("#next").onclick=()=>go("2/2");
}

/* ---------- 2단계: 숫자 예상 ---------- */
let chart2;
function lesson2Step2(v){
  document.body.classList.remove("noscroll");
  const d=S2.ds, last=S2.rows[S2.rows.length-1], first=S2.rows[0], T=S2.target;
  v.innerHTML = `<h1>📈 ② ${T}년 숫자 예상하기</h1><p class="lead">${esc(d.title)}: ${first.year}년 ${fmt(first.value)}${d.unit} → ${last.year}년 ${fmt(last.value)}${d.unit}</p>
    <div class="mission"><b>이번 시간 미션</b> · 그래프를 보고 <b>${T}년</b>에는 몇 ${d.unit}${josa(d.unit,'이','가')} 될지 먼저 내 생각을 적어요. 내 예상을 확정한 뒤에 AI 예측을 열어서 비교해 봐요.</div>${sourceBanner()}
    <div class="card" id="chartcard"><div class="row" style="margin:0 0 6px;justify-content:flex-end"><button class="ghost" id="big" type="button">🔍 크게 보기</button></div><div class="chartbox" id="cbox"><canvas id="c"></canvas></div><p class="small" id="bighint" style="display:none">그래프 위의 점을 누르거나 갖다 대면 숫자가 보여요.</p></div>
    <div class="card"><h2>1. 내 예상은?</h2>
      <div class="row" style="margin-top:0"><b>${T}년</b><input type="number" step="any" id="guess" style="width:160px;font:inherit;padding:8px;border:2px solid var(--line);border-radius:10px" value="${S2.guess??""}" placeholder="숫자"> <b>${d.unit}</b>
      <button id="lock">내 예상 확정하기</button></div><p class="small">앞 그래프의 흐름을 보고 생각해 보세요. 늘어날까요, 줄어들까요? 얼마나 빨리요?</p></div>
    <div class="card" id="cmp" style="display:none"></div>
    <div class="row"><button class="ghost" id="back">← 이전</button><button id="next" disabled>다음: 문제와 해결방안 찾기 →</button></div>`;
  $("#back").onclick=()=>go("2/1"); $("#next").onclick=()=>go("2/3");
  $("#big").onclick=()=>{ const on=$("#chartcard").classList.toggle("bigchart"); document.body.classList.toggle("noscroll",on); $("#big").textContent=on?"✖ 작게 보기":"🔍 크게 보기"; $("#bighint").style.display=on?"block":"none"; if(chart2) setTimeout(()=>chart2.resize(),50); };
  const labels=[]; for(let y=first.year;y<=T;y++) labels.push(y);
  const past=labels.map(y=>{const r=S2.rows.find(x=>x.year===y);return r?r.value:null});
  const draw=()=>{
    if(chart2) chart2.destroy();
    const ds=[{label:"지난 기록",data:past,borderColor:"#1d4e89",backgroundColor:"#1d4e89",tension:.2}];
    if(S2.guess!=null){ ds.push({label:"내 예상",data:labels.map(y=>y===T?S2.guess:null),borderColor:"#b5532a",backgroundColor:"#b5532a",pointRadius:8,pointStyle:"star",showLine:false}); }
    if(S2.showModel){ ds.push({label:"AI 예측",data:labels.map(y=>y>=last.year?S2.model.at(y):null),borderColor:"#2f6f4f",borderDash:[6,6],pointRadius:3,tension:0}); }
    Chart.defaults.font.family='"Malgun Gothic",sans-serif'; Chart.defaults.font.size=14;
    chart2=new Chart($("#c"),{type:"line",data:{labels,datasets:ds},options:{maintainAspectRatio:false,spanGaps:false}});
  };
  const showCmp=()=>{
    const m=S2.model.at(T), diff=rnd(S2.guess-m), pct=m?Math.round(Math.abs(diff)/m*100):0;
    const verdict = pct<=5 ? "AI 예측과 거의 비슷해요! 👏" : (diff>0 ? `AI 예측보다 ${fmt(Math.abs(diff))}${d.unit} 더 많게 봤어요.` : `AI 예측보다 ${fmt(Math.abs(diff))}${d.unit} 더 적게 봤어요.`);
    $("#cmp").style.display="block";
    $("#cmp").innerHTML=`<h2>2. AI 예측과 비교</h2>
      <div class="stats"><div class="stat"><b>${fmt(S2.guess)}</b>내 예상 (${T}년)</div><div class="stat"><b>${fmt(m)}</b>AI 예측 (${T}년)</div><div class="stat"><b>${diff>=0?"+":"-"}${fmt(Math.abs(diff))}</b>차이</div></div>
      <p><b>${verdict}</b></p><p class="small">AI는 지난 ${S2.rows.length}년의 변화를 보고 <u>${esc(S2.model.desc)}</u> 실제로는 정책이나 아파트 건설 같은 일로 달라질 수 있어요.</p>`;
    $("#next").disabled=false; renderSteps();
  };
  $("#lock").onclick=()=>{
    const g=Number($("#guess").value); if(!$("#guess").value||isNaN(g)||g<0){ toast("숫자를 적어 주세요 ✏️"); return; }
    S2.guess=g; S2.showModel=false; draw(); askCmp();
  };
  const askCmp=()=>{
    $("#cmp").style.display="block";
    $("#cmp").innerHTML=`<h2>2. AI 예측과 비교</h2><p>내 예상 <b>${fmt(S2.guess)}${d.unit}</b>${josa(d.unit,'을','를')} 적었어요. 👍 내 생각이 정리되면 AI 예측을 열어서 비교해 봐요.</p>
      <div class="row"><button id="reveal">🤖 AI 예측 열어 보기</button><button class="ghost" id="redo">✏️ 내 예상 고치기</button></div>`;
    $("#next").disabled=true; renderSteps();
    $("#reveal").onclick=()=>{ S2.showModel=true; draw(); showCmp(); };
    $("#redo").onclick=()=>{ S2.guess=null; $("#cmp").style.display="none"; draw(); $("#guess").focus(); renderSteps(); };
  };
  draw(); if(S2.guess!=null){ if(S2.showModel){ draw(); showCmp(); } else askCmp(); }
}

/* ---------- 예방 카드 그리기 ---------- */
function drawCard2(cv){
  const c=cv.getContext("2d"), W=cv.width, F='"Malgun Gothic",sans-serif', d=S2.ds, T=S2.target;
  c.fillStyle="#fffdf6"; c.fillRect(0,0,W,cv.height);
  c.fillStyle="#1d4e89"; c.fillRect(0,0,W,96); c.fillStyle="#fff"; c.font=`bold 44px ${F}`; c.textBaseline="alphabetic"; c.fillText("🔮 10년 뒤 우리 동네 예방 카드",40,64);
  c.font=`26px ${F}`; c.textAlign="right"; c.fillText(S.group||"우리 모둠",W-40,62); c.textAlign="left";
  const box=(y,h,col,t)=>{ c.fillStyle=col; c.beginPath(); c.roundRect(40,y,W-80,h,18); c.fill(); c.fillStyle="#1f2a37"; c.font=`bold 30px ${F}`; c.fillText(t,64,y+46); c.font=`28px ${F}`; };
  box(120,105,"#e6eefb","📊 우리가 본 숫자");
  c.font=`26px ${F}`; wrap(c,`${d.title}: ${S2.rows[S2.rows.length-1].year}년 ${fmt(S2.rows[S2.rows.length-1].value)}${d.unit} → ${T}년 ${fmt(S2.guess)}${d.unit} (내 예상)`,64,120+86,W-128,32,1);
  box(240,170,"#e8f3ec","⚠️ 앞으로 생길 수 있는 문제"); wrap(c,S2.card.problem||"(문제를 적어 주세요)",64,240+90,W-128,40,3);
  box(425,275,"#fff3d6","🛡️ 미리 막는 방법"); let y=425+92;
  for(let i=0;i<3;i++){ c.fillStyle="#1f2a37"; c.font=`28px ${F}`; y=wrap(c,`${i+1}. ${S2.card.ideas[i]||"…"}`,64,y,W-128,38,1)+8; }
}
/* ---------- 3단계: 문제와 해결방안 찾기 ---------- */
function lesson2Step3(v){
  const d=S2.ds, T=S2.target;
  v.innerHTML = `<h1>🧭 ③ 문제와 해결방안 찾아보기</h1><p class="lead">내가 예상한 ${T}년의 ${esc(d.title)}${josa(d.title,'은','는')} ${fmt(S2.guess)}${d.unit}${josa(d.unit,'이에요','예요')}. 이렇게 되면 어떤 일이 생길까요?</p>
    <div class="mission"><b>이번 시간 미션</b> · ① 먼저 <b>내 생각</b>을 적어요 → ② AI 친구와 이야기하며 <b>문제를 정하고 해결 방법</b>을 찾아요 → ③ <b>한 장 카드</b>로 확정해요.</div>
    <div class="card"><h2>1. 내가 예상한 문제</h2><textarea id="mine" placeholder="${esc(d.hint||"이 숫자가 달라지면 우리 동네에 어떤 일이 생길지 내 생각을 적어요.")}">${esc(S2.myProblems)}</textarea>
      <div class="row"><button id="lock">내 생각 확정하고 AI 친구와 이야기하기</button></div>
      <div id="aiprob" style="display:none;margin-top:10px"></div></div>
    <div class="split" id="work" style="display:none"><div class="card"><h2>2. AI 친구와 이야기해요</h2>
      <div class="chat"><div class="msgs" id="msgs"></div><form class="chatin" id="form"><input type="text" id="inp" placeholder="내 생각을 적어요" autocomplete="off"><button id="send">보내기</button></form></div><p class="small" id="aimode"></p></div>
    <div class="card"><h2>3. 한 장 카드로 확정해요</h2><h3>가장 걱정되는 문제</h3><textarea id="prob" placeholder="이야기해서 정한 문제를 한두 문장으로"></textarea>
      <h3>미리 막는 방법 3가지</h3><input type="text" id="i1" placeholder="1. 우리가 할 수 있는 일"><div style="height:6px"></div><input type="text" id="i2" placeholder="2. 학교나 친구들과 함께할 일"><div style="height:6px"></div><input type="text" id="i3" placeholder="3. 어른들께 부탁하고 싶은 일">
      <div class="row"><button class="ghost" id="sum">✨ AI 대화에서 정리해 오기</button><button id="dl">📥 카드 저장 (PNG)</button></div><canvas id="card" width="1280" height="720" style="width:100%;margin-top:12px"></canvas></div></div>
    <div class="row"><button class="ghost" id="back">← 이전</button></div>`;
  $("#back").onclick=()=>go("2/2");
  const BAD="수업 코드가 비어 있거나 맞지 않아요. ① 단계 위쪽 칸에 선생님이 알려 준 코드를 넣어 주세요.";
  const msgs=$("#msgs"), inp=$("#inp"), send=$("#send");
  const add=(cls,t)=>{const el=document.createElement("div");el.className="msg "+cls;el.textContent=t;msgs.appendChild(el);msgs.scrollTop=msgs.scrollHeight;return el;};
  async function turn(){
    send.disabled=inp.disabled=true; const w=add("ai","생각 중…");
    try{ const r=await AI.ask(S2.chat,ctx2()); S2.chat.push({role:"model",text:r}); w.textContent=r; }
    catch(e){ console.error(e); w.textContent=e.code==="bad_code"?BAD:"앗, 지금은 대답하기 어려워요. 잠시 뒤에 다시 해 볼까요?"+(/debug=1/.test(location.search)&&e.detail?"\n[오류 정보] "+e.detail:""); S2.chat.pop(); }
    send.disabled=inp.disabled=false; inp.focus();
  }
  const f=S2.card;
  const draw=()=>drawCard2($("#card"));
  const showAi=()=>{
    if(!S2.aiProblems.length){ if(AI.isLive()){ $("#aiprob").style.display="block"; $("#aiprob").innerHTML=`<p class="small">AI의 예상 문제를 불러오지 못했어요. 괜찮아요, 내 생각으로 AI 친구와 이야기를 시작해 봐요.</p>`; } return; }
    $("#aiprob").style.display="block";
    $("#aiprob").innerHTML=`<h3>🤖 AI도 이런 문제를 예상했어요 <small>(내 생각과 비교해 봐요)</small></h3><div class="reason" style="background:var(--accent2);border-color:#b7d6c3"><ol style="margin:0;padding-left:20px">${S2.aiProblems.map(p=>`<li>${esc(plain(p))}</li>`).join("")}</ol></div>`;
  };
  const open=()=>{
    S2.opened=true; $("#lock").disabled=true; $("#mine").disabled=true; showAi(); $("#work").style.display="grid";
    AI.init().then(()=>{ $("#aimode").textContent=AI.isLive()?"":"※ 지금은 연습 모드예요."; });
    if(!f.problem&&S2.myProblems) f.problem=S2.myProblems.split(/\r?\n/)[0].slice(0,80);
    $("#prob").value=f.problem; ["i1","i2","i3"].forEach((id,i)=>$("#"+id).value=f.ideas[i]); draw();
    if(!S2.chat.length){ S2.chat=[{role:"user",text:"(학생이 자신이 예상한 문제를 바탕으로 해결 방법을 찾으려고 합니다. 먼저 학생이 쓴 문제 중 가장 걱정되는 것이 무엇인지, 왜 그런지 묻는 첫 질문을 해 주세요. 답을 알려 주지 말고 질문으로 시작합니다.)"}]; turn(); }
    else S2.chat.slice(1).forEach(m=>add(m.role==="model"?"ai":"me",m.text));
  };
  $("#lock").onclick=async()=>{
    const t=$("#mine").value.trim(); if(t.length<5){ toast("내 생각을 조금 더 적어 주세요 ✏️"); return; }
    S2.myProblems=t; $("#lock").disabled=true; $("#mine").disabled=true;
    const q=[{role:"user",text:`(주제는 반드시 '${d.title}'입니다. 이 숫자가 ${T}년에 ${fmt(S2.model.at(T))}${d.unit} 정도가 되면 우리 동네에 생길 수 있는 문제를 초등학생이 이해할 쉬운 말로 3가지 예상해 주세요. JSON만 답하세요: {"problems":["문제1(40자 이내)","문제2","문제3"]})`}];
    try{
      await AI.init();
      if(!AI.isLive()) throw new Error("demo");
      const raw=await AI.ask(q,ctx2(),{json:true}); const j=JSON.parse(raw.match(/\{[\s\S]*\}/)[0]);
      S2.aiProblems=(j.problems||[]).slice(0,3);
    }catch(e){
      if(e.code==="bad_code"){ toast(BAD); $("#lock").disabled=false; $("#mine").disabled=false; return; }
      console.error(e); S2.aiProblems=[];
    }
    open();
  };
  $("#form").onsubmit=e=>{ e.preventDefault(); const t=inp.value.trim(); if(!t) return;
    if(BAD_WORDS.test(t)){ add("note","우리 동네 이야기로 돌아가 볼까요? 고운 말을 써 주세요 🙂"); inp.value=""; return; }
    if(t.length>300){ add("note","조금 더 짧게 써 줄래요? (300자 이내)"); return; }
    add("me",t); S2.chat.push({role:"user",text:t}); inp.value=""; turn(); };
  $("#prob").oninput=e=>{f.problem=e.target.value;draw()}; ["i1","i2","i3"].forEach((id,i)=>$("#"+id).oninput=e=>{f.ideas[i]=e.target.value;draw()});
  $("#sum").onclick=async()=>{
    await AI.init(); if(S2.chat.length<3){ toast("먼저 AI 친구와 조금 이야기해 봐요!"); return; }
    if(!AI.isLive()){ toast("연습 모드에서는 직접 적어 주세요 ✏️"); return; }
    $("#sum").disabled=true;
    try{ const q=[...S2.chat,{role:"user",text:`(지금까지 대화를 바탕으로 학생 눈높이로 정리해 주세요. JSON만 답하세요: {"problem":"문제 한두 문장(60자 이내)","ideas":["예방방법1(30자 이내)","예방방법2","예방방법3"]})`}];
      const j=JSON.parse((await AI.ask(q,ctx2(),{json:true})).match(/\{[\s\S]*\}/)[0]);
      f.problem=j.problem||f.problem; f.ideas=(j.ideas||[]).slice(0,3); while(f.ideas.length<3) f.ideas.push("");
      $("#prob").value=f.problem; ["i1","i2","i3"].forEach((id,i)=>$("#"+id).value=f.ideas[i]); draw(); toast("정리해 왔어요! 내 생각대로 고쳐 보세요 ✏️");
    }catch(e){ console.error(e); toast(e.code==="bad_code"?BAD:"정리하지 못했어요. 직접 적어 볼까요?"); }
    $("#sum").disabled=false;
  };
  $("#dl").onclick=()=>{ draw(); const a=document.createElement("a"); a.download=`예방카드_${S.group||"우리모둠"}.png`; a.href=$("#card").toDataURL("image/png"); a.click(); };
  if(S2.opened) open();
}

L2.steps = [
  {name:"데이터 고르기", render:lesson2Step1, ok:()=>true},
  {name:"숫자 예상", render:lesson2Step2, ok:()=>!!S2.ds, need:"먼저 ① 단계에서 데이터를 골라 주세요."},
  {name:"문제와 해결방안", render:lesson2Step3, ok:()=>!!S2.ds && S2.guess!=null, need:"먼저 ② 단계에서 내 예상을 확정해 주세요."},
];
