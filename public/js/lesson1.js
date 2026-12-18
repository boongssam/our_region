// 수업 1: 뉴스로 찾는 우리 동네 문제
const L1 = {};

/* ---------- 데이터 처리 ---------- */
function loadRows(wbRows){
  const keys = Object.keys(wbRows[0]||{});
  const col = n => keys.find(k=>k.trim()===n);
  const cT = col("제목") || keys.find(k=>/제목|title/i.test(k));
  if(!cT) return false;
  const cD=col("일자"), cM=col("언론사"), cB=col("본문"), cU=col("URL"), cX=col("분석제외 여부");
  S.rows = wbRows.filter(r=>String(r[cT]).trim() && !(cX && String(r[cX]).trim()))
    .map(r=>({ 제목:String(r[cT]).trim(), 일자:cD?String(r[cD]).trim():"", 언론사:cM?String(r[cM]).trim():"",
               본문:cB?String(r[cB]).trim():"", url:cU?String(r[cU]).trim():"" }));
  S.analyzed=false; S.article=null; S.chat=[];
  processData();
  return true;
}
// 초등학생 수업에 어울리지 않는 사건·사고 기사를 가리는 단어 (제목+본문 일부에서 찾음)
const SENSITIVE = /살해|살인|사망|숨져|숨진|시신|사체|변사|피살|성폭행|성추행|성희롱|성범죄|강간|스토킹|극단적 ?선택|자살|흉기|폭행|마약|불법촬영|딥페이크|징역|구속|체포|투신|참변/;
const isSens = r => SENSITIVE.test(r.제목 + " " + r.본문);
function processData(){
  const stop = new Set([...BASE_STOP, ...S.stop]);
  const cnt = new Map();
  S.hidden = S.hideSens ? S.rows.filter(isSens).length : 0;
  S.items = S.rows.filter(r=>!(S.hideSens && isSens(r))).map(r=>{
    const tokens = tokenize(r.제목, stop);
    tokens.forEach(w=>cnt.set(w,(cnt.get(w)||0)+1));
    return {...r, tokens};
  });
  S.freq = [...cnt.entries()].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],"ko"));
}
function fmtDate(s){ const d=String(s).replace(/\D/g,""); return d.length>=8 ? `${d.slice(0,4)}-${d.slice(4,6)}-${d.slice(6,8)}` : String(s); }

/* ---------- 1단계: 모으기 ---------- */
function step1(v){
  v.innerHTML = `
  <h1>① 우리 동네 뉴스 모으기</h1>
  <p class="lead">선생님이 준비한 뉴스를 쓰거나, 빅카인즈에서 내려받은 엑셀 파일을 올려 주세요.</p>
  <div class="mission"><b>이번 시간 미션</b> · 우리 동네 뉴스 제목을 모아서 컴퓨터에게 알려 줘요.</div>
  <div class="card">
    <h3>우리 모둠 이름 <small>(선택)</small></h3>
    <input type="text" id="grp" placeholder="예: 별빛 모둠" value="${esc(S.group)}">
    <h3>수업 코드 <small>(선생님이 알려 주는 코드 — AI 대화에 필요해요)</small></h3>
    <input type="text" id="code" placeholder="선생님이 알려 준 코드" value="${esc(sessionStorage.getItem("class-code")||"")}" autocomplete="off">
  </div>
  <div class="card">
    <h3>📰 선생님이 준비한 뉴스 사용하기</h3>
    <p class="small" style="margin:4px 0 10px">파일을 올리기 어렵다면 이 버튼을 눌러요. 선생님이 모아 둔 광산구 뉴스 제목을 바로 불러와요. (2026.09.17 ~ 2026.12.17 · 출처: 빅카인즈)</p>
    <button id="useT" type="button">📰 선생님이 준비한 뉴스로 시작하기</button>
  </div>
  <div class="card">
    <h3>📂 내가 직접 올리기</h3>
    <div class="drop" id="drop"><b>📂 여기에 엑셀 파일을 끌어다 놓거나 눌러서 고르세요</b><br><small>빅카인즈 엑셀 (.xlsx) · 파일은 내 컴퓨터 안에서만 사용돼요</small></div>
    <input type="file" id="file" accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv" hidden>
    <p id="st">${S.rows.length?`<span class="ok">✔ ${esc(S.fileName)} — 뉴스 ${S.rows.length}건</span>`:""}</p>
    <div class="row"><button id="next" ${S.rows.length?"":"disabled"}>다음: 데이터 다듬기 →</button>${S.rows.length?'<button class="ghost" id="wipe">🗑️ 저장된 뉴스 지우기</button>':""}</div>
    <p class="small">올린 뉴스는 <b>이 컴퓨터의 이 브라우저 안에만</b> 저장돼요. 새로고침해도 남아 있어요. 공용 컴퓨터라면 수업이 끝난 뒤 꼭 지워 주세요.</p>
  </div>`;
  $("#grp").oninput = e=>{ S.group=e.target.value.trim(); persist(); updateWho(); };
  $("#code").oninput=e=>sessionStorage.setItem("class-code",e.target.value.trim());
  const drop=$("#drop"), file=$("#file");
  drop.onclick=()=>file.click();
  file.onchange=e=>e.target.files[0]&&read(e.target.files[0]);
  ["dragover","dragenter"].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.add("over")}));
  ["dragleave","drop"].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.remove("over")}));
  drop.addEventListener("drop",e=>e.dataTransfer.files[0]&&read(e.dataTransfer.files[0]));
  $("#next").onclick=()=>go("1/2");
  if($("#wipe")) $("#wipe").onclick=async()=>{ if(!confirm("저장된 뉴스와 진행 상황을 지울까요?")) return; await clearNews(); renderSteps(); step1(v); toast("지웠어요."); };
  $("#useT").onclick=async()=>{
    const b=$("#useT"); b.disabled=true; b.textContent="불러오는 중…";
    try{
      const r=await fetch("data/news.json"); if(!r.ok) throw new Error("준비한 뉴스를 찾지 못했어요");
      const j=await r.json();
      if(!loadRows(j.rows)) throw new Error("뉴스 형식이 맞지 않아요");
      S.fileName=`${j.title} (${j.period})`;
      $("#st").innerHTML=`<span class="ok">✔ ${esc(S.fileName)} — 뉴스 ${S.rows.length}건을 모았어요!</span>`;
      $("#next").disabled=false; renderSteps(); toast("선생님이 준비한 뉴스를 불러왔어요 📰");
    }catch(err){ $("#st").innerHTML=`<span class="bad">불러오지 못했어요: ${esc(err.message)}</span>`; }
    b.disabled=false; b.textContent="📰 선생님이 준비한 뉴스로 시작하기";
  };
  function read(f){
    const fr=new FileReader();
    fr.onload=e=>{
      try{
        const wb=XLSX.read(e.target.result,{type:"array"});
        const rows=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{defval:""});
        if(!rows.length||!loadRows(rows)){ $("#st").innerHTML='<span class="bad">\'제목\' 열을 찾지 못했어요. 빅카인즈 원본 엑셀이 맞는지 확인해 주세요.</span>'; return; }
        S.fileName=f.name;
        $("#st").innerHTML=`<span class="ok">✔ ${esc(f.name)} — 뉴스 ${S.rows.length}건을 모았어요!</span>`;
        $("#next").disabled=false; renderSteps();
      }catch(err){ $("#st").innerHTML=`<span class="bad">파일을 읽지 못했어요: ${esc(err.message)}</span>`; }
    };
    fr.readAsArrayBuffer(f);
  }
}

/* ---------- 2단계: 다듬기 ---------- */
function step2(v){
  v.innerHTML = `
  <h1>② 데이터 다듬기</h1>
  <p class="lead">컴퓨터가 읽기 좋게 제목을 깨끗하게 만들어요.</p>
  <div class="mission"><b>이번 시간 미션</b> · 분석에 필요 없는 말(불용어)을 골라서 빼 봐요.</div>
  <div class="card"><label style="display:flex;gap:10px;align-items:flex-start;cursor:pointer"><input type="checkbox" id="sens" ${S.hideSens?"checked":""} style="width:22px;height:22px;margin-top:4px">
    <span><b>🛡️ 무서운 내용이 담긴 기사는 가리기</b><br><small id="senscnt"></small></span></label></div>
  <div class="card"><h2>다듬기 전 → 후</h2>
    <p class="small">[포토] 같은 말머리, 기호, 숫자, 한 글자 낱말, '~은/는/이/가' 같은 조사를 지웠어요.</p>
    <div class="tbl"><table id="ba"></table></div></div>
  <div class="card"><h2>🚫 빼고 싶은 단어 (불용어) 적기</h2>
    <p class="small">모든 기사에 너무 많이 나오는 단어(예: 우리 지역 이름)는 문제를 찾는 데 도움이 안 될 수 있어요. 왜 뺄지 모둠에서 이야기해 보세요.</p>
    <div class="row"><input type="text" id="sw" placeholder="단어를 적고 Enter (여러 개는 쉼표로)" style="flex:1"><button id="add">빼기</button></div>
    <div class="chips" id="chips"></div>
    <h3>💡 이런 단어는 어때요? <small>(지금 가장 많이 나오는 단어)</small></h3>
    <div class="chips" id="sugg"></div>
  </div>
  <div class="row"><button class="ghost" id="back">← 이전</button><button id="next">다음: 데이터 분석 →</button></div>`;
  const draw=()=>{
    $("#senscnt").textContent = S.hideSens ? `사건·사고 기사 ${S.hidden}건을 가렸어요. (남은 기사 ${S.items.length}건)` : "가리지 않고 모든 기사를 써요. (선생님과 먼저 의논해 보세요)";
    $("#ba").innerHTML = `<tr><th>처음 제목</th><th>다듬은 결과</th></tr>` + S.items.slice(0,6).map(r=>
      `<tr><td>${esc(r.제목)}</td><td>${esc(r.tokens.join(" "))||"<small>(남은 단어 없음)</small>"}</td></tr>`).join("");
    $("#chips").innerHTML = S.stop.length ? S.stop.map(w=>`<span class="chip">${esc(w)}<button data-w="${esc(w)}" title="되돌리기">✕</button></span>`).join("") : '<small>아직 없어요</small>';
    $("#sugg").innerHTML = S.freq.slice(0,8).map(([w,c])=>`<span class="chip">${esc(w)} <small>${c}번</small><button data-add="${esc(w)}" title="빼기">＋</button></span>`).join("");
    $$("#chips button").forEach(b=>b.onclick=()=>{S.stop=S.stop.filter(x=>x!==b.dataset.w);apply()});
    $$("#sugg button").forEach(b=>b.onclick=()=>{S.stop.push(b.dataset.add);apply()});
  };
  const apply=()=>{ S.stop=[...new Set(S.stop)]; persist(); S.analyzed=false; processData(); draw(); renderSteps(); };
  const add=()=>{ const t=$("#sw").value.split(/[,\s]+/).map(x=>x.trim()).filter(Boolean); if(!t.length)return; S.stop.push(...t); $("#sw").value=""; apply(); };
  $("#sens").onchange=e=>{ S.hideSens=e.target.checked; apply(); };
  $("#add").onclick=add; $("#sw").onkeydown=e=>{ if(e.key==="Enter") add(); };
  $("#back").onclick=()=>go("1/1"); $("#next").onclick=()=>go("1/3");
  draw();
}

/* ---------- 3단계: 분석 ---------- */
function step3(v){
  v.innerHTML = `
  <h1>③ 데이터 분석하기</h1>
  <p class="lead">컴퓨터가 단어가 몇 번 나왔는지 세어 줘요.</p>
  <div class="mission"><b>이번 시간 미션</b> · 분석 버튼을 눌러 우리 동네 뉴스 속 단어를 세어 봐요.</div>
  <div class="card"><div class="row" style="margin:0"><button id="go">🔍 분석 시작!</button><small>빼기로 한 단어: ${S.stop.length?esc(S.stop.join(", ")):"없음"}</small></div><div id="out"></div></div>`;
  const show=()=>{
    const dates=S.items.map(r=>fmtDate(r.일자)).filter(d=>/^\d{4}/.test(d)).sort();
    const top=S.freq[0];
    $("#out").innerHTML=`<div class="stats" style="margin-top:16px">
      <div class="stat"><b>${S.items.length}</b>분석한 뉴스</div>
      <div class="stat"><b>${S.freq.length}</b>서로 다른 단어</div>
      <div class="stat"><b>${top?esc(top[0]):"-"}</b>가장 많이 나온 단어 (${top?top[1]:0}번)</div>
      <div class="stat"><b>${new Set(S.items.map(r=>r.언론사).filter(Boolean)).size}</b>언론사 수</div></div>
      ${dates.length?`<p class="small">뉴스 기간: ${dates[0]} ~ ${dates[dates.length-1]}</p>`:""}
      <div class="row"><button class="ghost" id="back">← 이전</button><button id="next">다음: 결과 보기 →</button></div>`;
    $("#back").onclick=()=>go("1/2"); $("#next").onclick=()=>go("1/4");
  };
  $("#go").onclick=()=>{ processData(); S.analyzed=true; show(); renderSteps(); toast("분석이 끝났어요!"); };
  if(S.analyzed) show();
}

/* ---------- 4단계: 결과 ---------- */
function step4(v){
  v.innerHTML = `
  <h1>④ 분석 결과 확인하기</h1>
  <p class="lead">단어 구름과 그래프로 우리 동네 뉴스를 살펴봐요.</p>
  <div class="mission"><b>이번 시간 미션</b> · 가장 크게 보이는 단어는 무엇인가요? 왜 그럴지 이야기해 봐요.</div>
  <div class="tabs"><button data-t="cloud" class="on">☁️ 단어 구름</button><button data-t="graph">📊 그래프</button><button data-t="top">🏆 TOP 20</button></div>
  <div class="card" id="pane"></div>
  <div class="row"><button class="ghost" id="back">← 이전</button><button id="next">다음: AI와 해결하기 →</button></div>`;
  $("#back").onclick=()=>go("1/3"); $("#next").onclick=()=>go("1/5");
  const pane=$("#pane");
  const tabs={cloud,graph,top};
  $$(".tabs button").forEach(b=>b.onclick=()=>{ $$(".tabs button").forEach(x=>x.classList.toggle("on",x===b)); pane.innerHTML=""; tabs[b.dataset.t](); });
  cloud();

  function cloud(){
    pane.innerHTML=`<canvas id="cv" width="960" height="540" style="width:100%"></canvas><div class="row"><button class="ghost" id="png">그림으로 저장</button></div>`;
    const cv=$("#cv"), list=S.freq.slice(0,70); if(!list.length) return;
    const max=list[0][1], min=list[list.length-1][1], pal=["#2f6f4f","#1d4e89","#b5532a","#7a3e9d","#c08a00","#0f766e","#be185d"];
    const ctx=cv.getContext("2d"); ctx.fillStyle="#fff"; ctx.fillRect(0,0,cv.width,cv.height);
    WordCloud(cv,{list,fontFamily:'"Malgun Gothic",sans-serif',fontWeight:"bold",
      weightFactor:s=>20+(max===min?1:(s-min)/(max-min))*92, color:()=>pal[Math.floor(Math.random()*pal.length)],
      backgroundColor:"#fff",rotateRatio:.12,rotationSteps:2,gridSize:8,shrinkToFit:true});
    $("#png").onclick=()=>{const a=document.createElement("a");a.download="단어구름.png";a.href=cv.toDataURL();a.click();};
  }

  function top(){
    const t=S.freq.slice(0,20), max=t[0]?t[0][1]:1;
    pane.innerHTML=`<table><tr><th>순위</th><th>단어</th><th>횟수</th><th style="width:40%"></th></tr>${t.map(([w,c],i)=>
      `<tr><td>${i+1}</td><td><b>${esc(w)}</b></td><td class="n">${c}</td><td><div class="bar" style="width:${c/max*100}%"></div></td></tr>`).join("")}</table>
      <div class="row"><button class="ghost" id="dl">빈도표 엑셀로 저장</button></div>`;
    $("#dl").onclick=()=>{const ws=XLSX.utils.json_to_sheet(S.freq.map(([w,c],i)=>({순위:i+1,단어:w,횟수:c}))),wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,"빈도");XLSX.writeFile(wb,"단어빈도.xlsx");};
  }

  let charts=[];
  function graph(){
    // 자료의 모양을 보고 어떤 그래프가 좋을지 규칙으로 고르고 이유를 알려 줌 (AI 선택은 다음 단계에서 연결)
    const dates=S.items.map(r=>fmtDate(r.일자)).filter(d=>/^\d{4}-\d\d-\d\d/.test(d));
    const month={}; dates.forEach(d=>{const m=d.slice(0,7); month[m]=(month[m]||0)+1;});
    const months=Object.keys(month).sort();
    const press={}; S.items.forEach(r=>{ if(r.언론사) press[r.언론사]=(press[r.언론사]||0)+1; });
    const pTop=Object.entries(press).sort((a,b)=>b[1]-a[1]).slice(0,6);
    pane.innerHTML=`
      <div class="reason">🤖 <b>추천 그래프</b> · <b>막대그래프</b>: 단어마다 몇 번 나왔는지 <u>크기를 비교</u>하기 좋아요. <b>꺾은선</b>: 달마다 기사 수가 <u>어떻게 변했는지</u> 볼 수 있어요. <b>원그래프</b>: 어느 신문사 기사가 얼마나 차지하는지 <u>전체에서 몫</u>을 볼 때 좋아요.</div>
      <div class="split"><div><h3>많이 나온 단어 (막대)</h3><div class="chartbox"><canvas id="c1"></canvas></div></div>
      <div><h3>달마다 기사 수 (꺾은선)</h3><div class="chartbox"><canvas id="c2"></canvas></div></div></div>
      <h3>언론사별 기사 수 (원)</h3><div class="chartbox" style="height:300px"><canvas id="c3"></canvas></div>`;
    charts.forEach(c=>c.destroy()); charts=[];
    Chart.defaults.font.family='"Malgun Gothic",sans-serif'; Chart.defaults.font.size=14;
    const t=S.freq.slice(0,10);
    charts.push(new Chart($("#c1"),{type:"bar",data:{labels:t.map(x=>x[0]),datasets:[{label:"나온 횟수",data:t.map(x=>x[1]),backgroundColor:"#2f6f4f"}]},options:{indexAxis:"y",maintainAspectRatio:false,plugins:{legend:{display:false}}}}));
    charts.push(new Chart($("#c2"),{type:"line",data:{labels:months,datasets:[{label:"기사 수",data:months.map(m=>month[m]),borderColor:"#1d4e89",backgroundColor:"#1d4e89",tension:.25}]},options:{maintainAspectRatio:false,plugins:{legend:{display:false}}}}));
    charts.push(new Chart($("#c3"),{type:"doughnut",data:{labels:pTop.map(x=>x[0]),datasets:[{data:pTop.map(x=>x[1]),backgroundColor:["#2f6f4f","#1d4e89","#b5532a","#7a3e9d","#c08a00","#0f766e"]}]},options:{maintainAspectRatio:false,plugins:{legend:{position:"right"}}}}));
  }
}

/* ---------- 5단계: AI와 해결하기 ---------- */
const BAD_WORDS = /씨발|시발|병신|좌표|섹스|야동|자살방법|죽여|죽이는 법|폭탄 만드/;
function step5(v){
  const top=S.freq.slice(0,15);
  if(!S.pickedWord && top[0]) S.pickedWord=top[0][0];
  v.innerHTML = `
  <h1>⑤ AI 친구와 해결 방법 찾기</h1>
  <p class="lead">자주 나온 단어로 기사를 찾아 읽고, 우리 동네 문제의 해결 방법을 AI 친구와 이야기해 봐요.</p>
  <div class="mission"><b>이번 시간 미션</b> · ① 단어 고르기 → ② 기사 읽기 → ③ 문제 찾기 → ④ AI와 해결 방법 이야기 → ⑤ 한 장 카드 만들기</div>
  <div class="split">
    <div class="card"><h2>1. 단어를 골라 기사를 찾아요</h2>
      <div class="wordpills" id="pills"></div>
      <h3 id="alt">기사 목록</h3><div class="articles" id="arts"></div></div>
    <div class="card"><h2>2. AI 친구와 이야기해요</h2>
      <p class="small" id="picked">왼쪽에서 기사를 하나 골라 보세요.</p>
      <div class="chat"><div class="msgs" id="msgs"><div class="msg note">기사를 고르면 AI 친구가 먼저 질문해요 🙂</div></div>
        <form class="chatin" id="form"><input type="text" id="inp" placeholder="내 생각을 적어요" autocomplete="off" disabled><button disabled id="send">보내기</button></form></div>
      <p class="small" id="aimode"></p></div>
  </div>
  <div class="card"><h2>3. 한 장 카드로 정리해요 <small>(패들렛에 올려요)</small></h2>
    <div class="split"><div>
      <h3>우리가 찾은 문제</h3><textarea id="prob" placeholder="기사에서 찾은 우리 동네 문제를 한두 문장으로 적어요"></textarea>
      <h3>해결 방법 3가지</h3>
      <input type="text" id="i1" placeholder="1. 우리가 할 수 있는 일"><div style="height:6px"></div>
      <input type="text" id="i2" placeholder="2. 학교나 친구들과 함께할 일"><div style="height:6px"></div>
      <input type="text" id="i3" placeholder="3. 구청·어른들에게 부탁하고 싶은 일">
      <div class="row"><button class="ghost" id="sum">✨ AI 대화에서 정리해 오기</button><button id="dlcard">📥 한 장 카드 저장 (PNG)</button></div></div>
    <div><canvas id="card" width="1280" height="720" style="width:100%"></canvas></div></div></div>`;

  AI.init().then(()=>{ $("#aimode").textContent = AI.isLive() ? "" : "※ 지금은 연습 모드예요 (선생님이 AI를 연결하면 진짜 대화가 돼요)."; });
  const pills=$("#pills");
  const pickWord=w=>{ S.pickedWord=w; drawPills(); drawArts(); };
  const drawPills=()=>{ pills.innerHTML=top.map(([w,c])=>`<button class="${w===S.pickedWord?"on":""}" data-w="${esc(w)}">${esc(w)} <small>${c}</small></button>`).join(""); $$("#pills button").forEach(b=>b.onclick=()=>pickWord(b.dataset.w)); };
  const drawArts=()=>{
    const list=S.items.filter(r=>r.tokens.includes(S.pickedWord));
    $("#alt").textContent=`'${S.pickedWord}'가 나온 기사 ${list.length}건 ${list.length>40?"(40건만 보여요)":""}`;
    $("#arts").innerHTML=list.slice(0,40).map((r,i)=>`<div class="art ${S.article&&S.article.제목===r.제목?"on":""}" data-i="${i}" tabindex="0" role="button">
      <b>${esc(r.제목)}</b><small>${esc(r.언론사)} · ${esc(fmtDate(r.일자))}</small>
      ${r.url?`<a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()">📰 뉴스 원문 보러 가기 ↗</a>`:""}</div>`).join("");
    $$("#arts .art").forEach(el=>{ const pick=()=>selectArticle(list[+el.dataset.i]); el.onclick=pick; el.onkeydown=e=>{if(e.key==="Enter")pick();}; });
  };

  const msgs=$("#msgs"), inp=$("#inp"), send=$("#send");
  const addMsg=(cls,text)=>{ const d=document.createElement("div"); d.className="msg "+cls; if(cls==="ai") d.innerHTML=rich(text); else d.textContent=text; msgs.appendChild(d); msgs.scrollTop=msgs.scrollHeight; return d; };
  const ctxText=()=>`학생이 고른 뉴스 기사:\n제목: ${S.article.제목}\n언론사: ${S.article.언론사}\n날짜: ${fmtDate(S.article.일자)}\n내용 일부: ${S.article.본문||"(없음)"}\n\n수업 목표: 이 기사에서 우리 동네 문제를 찾고, 학생이 스스로 해결 방법을 생각해 내도록 질문으로 돕는다.`;
  async function turn(){
    send.disabled=inp.disabled=true; const w=addMsg("ai","생각 중…");
    try{ const r=await AI.ask(S.chat, ctxText()); S.chat.push({role:"model",text:r}); w.innerHTML=rich(r); }
    catch(e){ console.error(e); w.textContent = e.code==="bad_code" ? "수업 코드가 맞지 않아요. ① 단계에서 선생님이 알려 준 코드를 다시 확인해 주세요." : "앗, 지금은 대답하기 어려워요. 잠시 뒤에 다시 해 볼까요?" + (/debug=1/.test(location.search) && e.detail ? "\n[오류 정보] " + e.detail : ""); S.chat.pop(); }
    send.disabled=inp.disabled=false; inp.focus();
  }
  function selectArticle(a){
    S.article=a; S.chat=[{role:"user",text:"(학생이 위 기사를 골랐어요. 먼저 학생에게 기사를 읽고 어떤 문제가 보이는지 묻는 첫 질문을 해 주세요.)"}];
    msgs.innerHTML=""; $("#picked").innerHTML=`📰 <b>${esc(a.제목)}</b>`; drawArts(); turn();
  }
  $("#form").onsubmit=e=>{
    e.preventDefault(); const t=inp.value.trim(); if(!t||!S.article) return;
    if(BAD_WORDS.test(t)){ addMsg("note","우리 동네 문제 이야기로 돌아가 볼까요? 고운 말을 써 주세요 🙂"); inp.value=""; return; }
    if(t.length>300){ addMsg("note","조금 더 짧게 써 줄래요? (300자 이내)"); return; }
    addMsg("me",t); S.chat.push({role:"user",text:t}); inp.value=""; turn();
  };
  if(S.article){ $("#picked").innerHTML=`📰 <b>${esc(S.article.제목)}</b>`; S.chat.filter((m,i)=>i>0).forEach(m=>addMsg(m.role==="model"?"ai":"me",m.text)); inp.disabled=send.disabled=false; }

  // 한 장 카드
  const f=S.card; $("#prob").value=f.problem; ["i1","i2","i3"].forEach((id,i)=>$("#"+id).value=f.ideas[i]);
  const draw=()=>drawCard($("#card"));
  $("#prob").oninput=e=>{f.problem=e.target.value;draw()};
  ["i1","i2","i3"].forEach((id,i)=>$("#"+id).oninput=e=>{f.ideas[i]=e.target.value;draw()});
  $("#sum").onclick=async()=>{
    if(!S.article||S.chat.length<3){ toast("먼저 AI 친구와 조금 이야기해 봐요!"); return; }
    await AI.init();
    if(!AI.isLive()){ toast("연습 모드에서는 직접 적어 주세요 ✏️"); return; }
    $("#sum").disabled=true;
    try{
      const q=[...S.chat,{role:"user",text:`(지금까지 대화를 바탕으로 학생 눈높이에서 정리해 주세요. JSON만 답하세요: {"problem":"문제 한두 문장(60자 이내)","ideas":["해결방법1(30자 이내)","해결방법2","해결방법3"]})`}];
      const raw=await AI.ask(q,ctxText(),{json:true}); const j=JSON.parse(raw.match(/\{[\s\S]*\}/)[0]);
      f.problem=j.problem||f.problem; f.ideas=(j.ideas||[]).slice(0,3); while(f.ideas.length<3)f.ideas.push("");
      $("#prob").value=f.problem; ["i1","i2","i3"].forEach((id,i)=>$("#"+id).value=f.ideas[i]); draw(); toast("정리해 왔어요! 내 생각대로 고쳐 보세요 ✏️");
    }catch(e){ console.error(e); toast("정리하지 못했어요. 직접 적어 볼까요?"); }
    $("#sum").disabled=false;
  };
  $("#dlcard").onclick=()=>{ draw(); const a=document.createElement("a"); a.download=`해결카드_${S.group||"우리모둠"}.png`; a.href=$("#card").toDataURL("image/png"); a.click(); };
  drawPills(); drawArts(); draw();
}

function wrap(ctx,text,x,y,maxW,lh,maxLines=99){
  let line="",n=0;
  for(const ch of String(text)){
    if(ch==="\n"||ctx.measureText(line+ch).width>maxW){ ctx.fillText(line,x,y); y+=lh; line=ch==="\n"?"":ch; if(++n>=maxLines) return y; }
    else line+=ch;
  }
  if(line){ ctx.fillText(line,x,y); y+=lh; }
  return y;
}
function drawCard(cv){
  const c=cv.getContext("2d"), W=cv.width, H=cv.height, F='"Malgun Gothic",sans-serif';
  c.fillStyle="#fffdf6"; c.fillRect(0,0,W,H);
  c.fillStyle="#2f6f4f"; c.fillRect(0,0,W,96);
  c.fillStyle="#fff"; c.font=`bold 44px ${F}`; c.textBaseline="alphabetic"; c.fillText("🏘️ 우리 동네 문제 해결 카드",40,64);
  c.font=`26px ${F}`; c.textAlign="right"; c.fillText(S.group||"우리 모둠",W-40,62); c.textAlign="left";
  const box=(x,y,w,h,col,title)=>{ c.fillStyle=col; c.beginPath(); c.roundRect(x,y,w,h,18); c.fill(); c.fillStyle="#1f2a37"; c.font=`bold 30px ${F}`; c.fillText(title,x+24,y+46); c.font=`28px ${F}`; };
  box(40,120,W-80,190,"#e8f3ec","🔍 우리가 찾은 문제");
  wrap(c,S.card.problem||"(문제를 적어 주세요)",64,y0(120),W-128,40,3);
  box(40,330,W-80,105,"#e6eefb","📰 근거 뉴스");
  c.font=`24px ${F}`; c.fillStyle="#1f2a37"; wrap(c,S.article?`${S.article.제목} (${S.article.언론사})`:"(뉴스를 골라 주세요)",64,330+84,W-128,32,1);
  box(40,452,W-80,250,"#fff3d6","💡 우리가 찾은 해결 방법");
  const ideas=S.card.ideas; let y=y0(452);
  for(let i=0;i<3;i++){ c.fillStyle="#1f2a37"; c.font=`28px ${F}`; y=wrap(c,`${i+1}. ${ideas[i]||"…"}`,64,y,W-128,38,1)+6; }
  function y0(top){ return top+92; }
}

L1.steps=[
  {name:"데이터 모으기", render:step1, ok:()=>true},
  {name:"데이터 다듬기", render:step2, ok:()=>S.rows.length>0, need:"먼저 ① 단계에서 엑셀 파일을 올려 주세요."},
  {name:"데이터 분석", render:step3, ok:()=>S.rows.length>0, need:"먼저 ① 단계에서 엑셀 파일을 올려 주세요."},
  {name:"결과 확인", render:step4, ok:()=>S.analyzed, need:"먼저 ③ 단계에서 '분석 시작'을 눌러 주세요."},
  {name:"AI와 해결하기", render:step5, ok:()=>S.analyzed, need:"먼저 ③ 단계에서 '분석 시작'을 눌러 주세요."},
];
L1.title="뉴스로 찾는 우리 동네 문제";
