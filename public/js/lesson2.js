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
// 최소제곱 직선 (연도 → 값)
function linfit(rows,dec=0){
  const n=rows.length, sx=rows.reduce((a,r)=>a+r.year,0), sy=rows.reduce((a,r)=>a+r.value,0);
  const sxx=rows.reduce((a,r)=>a+r.year*r.year,0), sxy=rows.reduce((a,r)=>a+r.year*r.value,0);
  const a=(n*sxy-sx*sy)/(n*sxx-sx*sx), b=(sy-a*sx)/n;
  const p=10**dec; return {a,b,at:y=>Math.max(0,Math.round((a*y+b)*p)/p)};
}
const fmt = n => Number(n).toLocaleString("ko-KR",{maximumFractionDigits:2});
const rnd = n => { const p=10**((S2.ds&&S2.ds.decimals)||0); return Math.round(n*p)/p; };
const ctx2 = () => {
  const d=S2.ds, last=S2.rows[S2.rows.length-1];
  return `학생이 고른 데이터: ${d.title} (단위: ${d.unit}, 출처: ${d.source})
지난 ${S2.rows.length}년 값: ${S2.rows.map(r=>r.year+"년 "+r.value).join(", ")}
${S2.target}년 학생의 예상: ${S2.guess}${d.unit}
${S2.target}년 컴퓨터 예측 모델(직선 추세) 값: ${S2.model.at(S2.target)}${d.unit}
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
    Object.assign(S2,{ds:d,rows,guess:null,showModel:false,model:linfit(rows,d.decimals||0),target:rows[rows.length-1].year+10,aiExplain:"",myProblems:"",aiProblems:[],reflect:"",chat:[],card:{problem:"",ideas:["","",""]}});
    $$(".dsc").forEach(x=>x.classList.toggle("sel",x===b)); $("#next").disabled=false; renderSteps();
  });
  $("#next").onclick=()=>go("2/2");
}

/* ---------- 2단계: 숫자 예상 ---------- */
let chart2;
function lesson2Step2(v){
  const d=S2.ds, last=S2.rows[S2.rows.length-1], first=S2.rows[0], T=S2.target;
  v.innerHTML = `<h1>📈 ② ${T}년 숫자 예상하기</h1><p class="lead">${esc(d.title)}: ${first.year}년 ${fmt(first.value)}${d.unit} → ${last.year}년 ${fmt(last.value)}${d.unit}</p>
    <div class="mission"><b>이번 시간 미션</b> · 그래프를 보고 <b>${T}년</b>에는 몇 ${d.unit}이 될지 먼저 내 생각을 적어요. 내 예상을 확정한 뒤에 컴퓨터 예측을 열어서 비교해 봐요.</div>${sourceBanner()}
    <div class="card"><div class="chartbox"><canvas id="c"></canvas></div></div>
    <div class="card"><h2>1. 내 예상은?</h2>
      <div class="row" style="margin-top:0"><b>${T}년</b><input type="number" step="any" id="guess" style="width:160px;font:inherit;padding:8px;border:2px solid var(--line);border-radius:10px" value="${S2.guess??""}" placeholder="숫자"> <b>${d.unit}</b>
      <button id="lock">내 예상 확정하기</button></div><p class="small">앞 그래프의 흐름을 보고 생각해 보세요. 늘어날까요, 줄어들까요? 얼마나 빨리요?</p></div>
    <div class="card" id="cmp" style="display:none"></div>
    <div class="row"><button class="ghost" id="back">← 이전</button><button id="next" disabled>다음: 문제 예상하기 →</button></div>`;
  $("#back").onclick=()=>go("2/1"); $("#next").onclick=()=>go("2/3");
  const labels=[]; for(let y=first.year;y<=T;y++) labels.push(y);
  const past=labels.map(y=>{const r=S2.rows.find(x=>x.year===y);return r?r.value:null});
  const draw=()=>{
    if(chart2) chart2.destroy();
    const ds=[{label:"지난 기록",data:past,borderColor:"#1d4e89",backgroundColor:"#1d4e89",tension:.2}];
    if(S2.guess!=null){ ds.push({label:"내 예상",data:labels.map(y=>y===T?S2.guess:null),borderColor:"#b5532a",backgroundColor:"#b5532a",pointRadius:8,pointStyle:"star",showLine:false}); }
    if(S2.showModel){ ds.push({label:"컴퓨터 예측(추세선)",data:labels.map(y=>y>=last.year?S2.model.at(y):null),borderColor:"#2f6f4f",borderDash:[6,6],pointRadius:3,tension:0}); }
    Chart.defaults.font.family='"Malgun Gothic",sans-serif'; Chart.defaults.font.size=14;
    chart2=new Chart($("#c"),{type:"line",data:{labels,datasets:ds},options:{maintainAspectRatio:false,spanGaps:false}});
  };
  const showCmp=()=>{
    const m=S2.model.at(T), diff=rnd(S2.guess-m), pct=m?Math.round(Math.abs(diff)/m*100):0;
    const verdict = pct<=5 ? "컴퓨터 예측과 거의 비슷해요! 👏" : (diff>0 ? `컴퓨터 예측보다 ${fmt(Math.abs(diff))}${d.unit} 더 많게 봤어요.` : `컴퓨터 예측보다 ${fmt(Math.abs(diff))}${d.unit} 더 적게 봤어요.`);
    $("#cmp").style.display="block";
    $("#cmp").innerHTML=`<h2>2. 컴퓨터 예측과 비교</h2>
      <div class="stats"><div class="stat"><b>${fmt(S2.guess)}</b>내 예상 (${T}년)</div><div class="stat"><b>${fmt(m)}</b>컴퓨터 예측 (${T}년)</div><div class="stat"><b>${diff>=0?"+":"-"}${fmt(Math.abs(diff))}</b>차이</div></div>
      <p><b>${verdict}</b></p><p class="small">컴퓨터 예측은 지난 ${S2.rows.length}년의 변화를 <u>곧은 선으로 이어서</u> 계산한 거예요. 실제로는 정책이나 아파트 건설 같은 일로 달라질 수 있어요.</p>
      <div class="row"><button class="ghost" id="why">🤖 AI 친구에게 왜 그런지 물어보기</button></div><div id="exp" class="reason" style="display:${S2.aiExplain?"block":"none"};margin-top:10px;white-space:pre-wrap">${esc(S2.aiExplain)}</div>`;
    $("#next").disabled=false; renderSteps();
    $("#why").onclick=async()=>{
      $("#why").disabled=true; $("#exp").style.display="block"; $("#exp").textContent="생각 중…";
      try{ const t=await AI.ask([{role:"user",text:`(학생에게 위 숫자 변화가 왜 일어났을지, 그리고 ${T}년 예측이 왜 이런 값이 나왔는지 초등학생 눈높이로 4문장 안에 설명해 주세요. 마지막에 "그렇다면 우리 동네에는 어떤 일이 생길까요?"라고 질문하세요.)`}],ctx2()); S2.aiExplain=t; $("#exp").textContent=t; }
      catch(e){ $("#exp").textContent=e.code==="bad_code"?"수업 코드가 비어 있거나 맞지 않아요. ① 단계 위쪽 칸에 선생님이 알려 준 코드를 넣어 주세요.":"앗, 지금은 대답하기 어려워요."+(/debug=1/.test(location.search)?"\n[오류 정보] "+(e.detail||e.message):""); }
      $("#why").disabled=false;
    };
  };
  $("#lock").onclick=()=>{
    const g=Number($("#guess").value); if(!$("#guess").value||isNaN(g)||g<0){ toast("숫자를 적어 주세요 ✏️"); return; }
    S2.guess=g; S2.showModel=false; draw(); askCmp();
  };
  const askCmp=()=>{
    $("#cmp").style.display="block";
    $("#cmp").innerHTML=`<h2>2. 컴퓨터 예측과 비교</h2><p>내 예상 <b>${fmt(S2.guess)}${d.unit}</b>을(를) 적었어요. 👍 내 생각이 정리되면 컴퓨터 예측을 열어서 비교해 봐요.</p>
      <div class="row"><button id="reveal">🤖 컴퓨터 예측 열어 보기</button><button class="ghost" id="redo">✏️ 내 예상 고치기</button></div>`;
    $("#next").disabled=true; renderSteps();
    $("#reveal").onclick=()=>{ S2.showModel=true; draw(); showCmp(); };
    $("#redo").onclick=()=>{ S2.guess=null; $("#cmp").style.display="none"; draw(); $("#guess").focus(); renderSteps(); };
  };
  draw(); if(S2.guess!=null){ if(S2.showModel){ draw(); showCmp(); } else askCmp(); }
}

/* ---------- 3단계: 문제 예상 ---------- */
function lesson2Step3(v){
  const d=S2.ds, T=S2.target;
  v.innerHTML = `<h1>🤔 ③ ${T}년, 우리 동네에 생길 문제 예상하기</h1><p class="lead">내가 예상한 ${T}년의 ${esc(d.title)}은(는) ${fmt(S2.guess)}${d.unit}이에요. 이렇게 되면 어떤 일이 생길까요?</p>
    <div class="mission"><b>이번 시간 미션</b> · 먼저 <b>내 생각</b>을 적고, 그다음 AI 친구가 예상한 문제와 비교해 봐요.</div>
    <div class="card"><h2>1. 내가 예상한 문제</h2><textarea id="mine" placeholder="예) 학생이 줄어서 반이 합쳐질 수 있어요.">${esc(S2.myProblems)}</textarea>
      <div class="row"><button id="lock">내 생각 확정하고 AI 생각 보기</button></div></div>
    <div class="card" id="ai" style="display:none"></div>
    <div class="row"><button class="ghost" id="back">← 이전</button><button id="next" disabled>다음: 예방 방법 찾기 →</button></div>`;
  $("#back").onclick=()=>go("2/2"); $("#next").onclick=()=>go("2/4");
  const show=()=>{
    $("#ai").style.display="block";
    $("#ai").innerHTML=`<h2>2. 내 생각 vs AI의 생각</h2><div class="split"><div><h3>🙋 내가 쓴 것</h3><div class="reason" style="background:#e6eefb;border-color:#b9cdee;white-space:pre-wrap">${esc(S2.myProblems)}</div></div>
      <div><h3>🤖 AI가 예상한 것</h3><div class="reason" style="background:var(--accent2);border-color:#b7d6c3"><ol style="margin:0;padding-left:20px">${S2.aiProblems.map(p=>`<li>${esc(p)}</li>`).join("")}</ol></div></div></div>
      <h3>비교해 보세요</h3><textarea id="ref" placeholder="같은 점과 다른 점을 적어 보세요. AI가 말한 것 중 새롭게 알게 된 것은 무엇인가요?">${esc(S2.reflect)}</textarea>`;
    $("#ref").oninput=e=>{S2.reflect=e.target.value; $("#next").disabled=!S2.reflect.trim(); renderSteps();};
    $("#next").disabled=!S2.reflect.trim();
  };
  $("#lock").onclick=async()=>{
    const t=$("#mine").value.trim(); if(t.length<5){ toast("내 생각을 조금 더 적어 주세요 ✏️"); return; }
    S2.myProblems=t; $("#lock").disabled=true; $("#mine").disabled=true;
    const q=[{role:"user",text:`(위 자료를 바탕으로 ${T}년에 우리 동네에 생길 수 있는 문제를 초등학생이 이해할 쉬운 말로 3가지 예상해 주세요. JSON만 답하세요: {"problems":["문제1(40자 이내)","문제2","문제3"]})`}];
    try{
      await AI.init();
      if(!AI.isLive()) throw new Error("demo");
      const raw=await AI.ask(q,ctx2(),{json:true}); const j=JSON.parse(raw.match(/\{[\s\S]*\}/)[0]);
      S2.aiProblems=(j.problems||[]).slice(0,3);
    }catch(e){
      if(e.code==="bad_code"){ toast("수업 코드가 비어 있거나 맞지 않아요. ① 단계 위쪽 칸에 선생님이 알려 준 코드를 넣어 주세요."); $("#lock").disabled=false; $("#mine").disabled=false; return; }
      S2.aiProblems=["(연습 모드) 학생 수가 줄어 반이 합쳐질 수 있어요.","(연습 모드) 학교 주변 가게와 놀이터가 줄어들 수 있어요.","(연습 모드) 동네에 어린이를 위한 시설이 부족해질 수 있어요."];
    }
    show();
  };
  if(S2.aiProblems.length) { $("#lock").disabled=true; $("#mine").disabled=true; show(); }
}

/* ---------- 4단계: 예방 대화 ---------- */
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
function lesson2Step4(v){
  v.innerHTML = `<h1>🛡️ ④ 문제를 미리 막는 방법 찾기</h1><p class="lead">AI 친구와 이야기하며 예방 방법을 찾아 봐요.</p>
    <div class="mission"><b>이번 시간 미션</b> · 우리가 할 수 있는 일, 학교·친구들과 할 일, 어른들께 부탁할 일을 생각해 봐요.</div>
    <div class="split"><div class="card"><h2>AI 친구와 이야기해요</h2>
      <div class="chat"><div class="msgs" id="msgs"></div><form class="chatin" id="form"><input type="text" id="inp" placeholder="내 생각을 적어요" autocomplete="off"><button id="send">보내기</button></form></div><p class="small" id="aimode"></p></div>
    <div class="card"><h2>한 장 카드로 정리해요</h2><h3>가장 걱정되는 문제</h3><textarea id="prob" placeholder="앞으로 생길 문제를 한두 문장으로"></textarea>
      <h3>미리 막는 방법 3가지</h3><input type="text" id="i1" placeholder="1. 우리가 할 수 있는 일"><div style="height:6px"></div><input type="text" id="i2" placeholder="2. 학교나 친구들과 함께할 일"><div style="height:6px"></div><input type="text" id="i3" placeholder="3. 어른들께 부탁하고 싶은 일">
      <div class="row"><button class="ghost" id="sum">✨ AI 대화에서 정리해 오기</button><button id="dl">📥 카드 저장 (PNG)</button></div><canvas id="card" width="1280" height="720" style="width:100%;margin-top:12px"></canvas></div></div>
    <div class="row"><button class="ghost" id="back">← 이전</button></div>`;
  $("#back").onclick=()=>go("2/3");
  AI.init().then(()=>{ $("#aimode").textContent=AI.isLive()?"":"※ 지금은 연습 모드예요."; });
  const msgs=$("#msgs"), inp=$("#inp"), send=$("#send");
  const add=(cls,t)=>{const el=document.createElement("div");el.className="msg "+cls;el.textContent=t;msgs.appendChild(el);msgs.scrollTop=msgs.scrollHeight;return el;};
  async function turn(){
    send.disabled=inp.disabled=true; const w=add("ai","생각 중…");
    try{ const r=await AI.ask(S2.chat,ctx2()); S2.chat.push({role:"model",text:r}); w.textContent=r; }
    catch(e){ console.error(e); w.textContent=e.code==="bad_code"?"수업 코드가 맞지 않아요. 수업 2 ① 단계 위쪽 칸에서 코드를 확인해 주세요.":"앗, 지금은 대답하기 어려워요. 잠시 뒤에 다시 해 볼까요?"+(/debug=1/.test(location.search)&&e.detail?"\n[오류 정보] "+e.detail:""); S2.chat.pop(); }
    send.disabled=inp.disabled=false; inp.focus();
  }
  if(!S2.chat.length){ S2.chat=[{role:"user",text:"(학생이 위 자료와 자신이 예상한 문제를 바탕으로 예방 방법을 찾으려고 합니다. 먼저 학생이 예상한 문제 중 가장 걱정되는 것이 무엇인지 묻는 첫 질문을 해 주세요.)"}]; turn(); }
  else S2.chat.slice(1).forEach(m=>add(m.role==="model"?"ai":"me",m.text));
  $("#form").onsubmit=e=>{ e.preventDefault(); const t=inp.value.trim(); if(!t) return;
    if(BAD_WORDS.test(t)){ add("note","우리 동네 이야기로 돌아가 볼까요? 고운 말을 써 주세요 🙂"); inp.value=""; return; }
    if(t.length>300){ add("note","조금 더 짧게 써 줄래요? (300자 이내)"); return; }
    add("me",t); S2.chat.push({role:"user",text:t}); inp.value=""; turn(); };
  const f=S2.card; if(!f.problem&&S2.myProblems) f.problem=S2.myProblems.split(/\r?\n/)[0].slice(0,80);
  $("#prob").value=f.problem; ["i1","i2","i3"].forEach((id,i)=>$("#"+id).value=f.ideas[i]);
  const draw=()=>drawCard2($("#card")); draw();
  $("#prob").oninput=e=>{f.problem=e.target.value;draw()}; ["i1","i2","i3"].forEach((id,i)=>$("#"+id).oninput=e=>{f.ideas[i]=e.target.value;draw()});
  $("#sum").onclick=async()=>{
    await AI.init(); if(S2.chat.length<3){ toast("먼저 AI 친구와 조금 이야기해 봐요!"); return; }
    if(!AI.isLive()){ toast("연습 모드에서는 직접 적어 주세요 ✏️"); return; }
    $("#sum").disabled=true;
    try{ const q=[...S2.chat,{role:"user",text:`(지금까지 대화를 바탕으로 학생 눈높이로 정리해 주세요. JSON만 답하세요: {"problem":"문제 한두 문장(60자 이내)","ideas":["예방방법1(30자 이내)","예방방법2","예방방법3"]})`}];
      const j=JSON.parse((await AI.ask(q,ctx2(),{json:true})).match(/\{[\s\S]*\}/)[0]);
      f.problem=j.problem||f.problem; f.ideas=(j.ideas||[]).slice(0,3); while(f.ideas.length<3) f.ideas.push("");
      $("#prob").value=f.problem; ["i1","i2","i3"].forEach((id,i)=>$("#"+id).value=f.ideas[i]); draw(); toast("정리해 왔어요! 내 생각대로 고쳐 보세요 ✏️");
    }catch(e){ console.error(e); toast(e.code==="bad_code"?"수업 코드가 비어 있거나 맞지 않아요. ① 단계 위쪽 칸에 선생님이 알려 준 코드를 넣어 주세요.":"정리하지 못했어요. 직접 적어 볼까요?"); }
    $("#sum").disabled=false;
  };
  $("#dl").onclick=()=>{ draw(); const a=document.createElement("a"); a.download=`예방카드_${S.group||"우리모둠"}.png`; a.href=$("#card").toDataURL("image/png"); a.click(); };
}

L2.steps = [
  {name:"데이터 고르기", render:lesson2Step1, ok:()=>true},
  {name:"숫자 예상", render:lesson2Step2, ok:()=>!!S2.ds, need:"먼저 ① 단계에서 데이터를 골라 주세요."},
  {name:"문제 예상", render:lesson2Step3, ok:()=>!!S2.ds && S2.guess!=null, need:"먼저 ② 단계에서 내 예상을 확정해 주세요."},
  {name:"예방 대화", render:lesson2Step4, ok:()=>!!S2.ds && S2.guess!=null && !!S2.reflect.trim(), need:"먼저 ③ 단계에서 비교한 내용을 적어 주세요."},
];
