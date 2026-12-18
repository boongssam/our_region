// 라우터 + 상단 nav + 단계바
const LESSONS = { "1": L1, "2": L2 };
let cur = { lesson:null, step:1 };

function go(path){ location.hash = "#/" + path; }
function updateWho(){ $("#who").textContent = S.group ? "👥 " + S.group : ""; }

function renderSteps(){
  const bar = $("#steps");
  const L = LESSONS[cur.lesson];
  if(!L){ bar.innerHTML=""; return; }
  bar.innerHTML = L.steps.map((s,i)=>{
    const n=i+1, on=n===cur.step, ok=s.ok(), done = n<cur.step && ok;
    const nextOk = L.steps[i].ok();
    return `<li class="${on?"on":""} ${done?"done":""} ${nextOk?"":"lock"}"><a href="#/${cur.lesson}/${n}" data-n="${n}"><b>${done?"✓":n}</b>${esc(s.name)}</a></li>`;
  }).join("");
}

function route(){
  const m = location.hash.match(/^#\/(home|1|2)(?:\/(\d))?/);
  const view = $("#view");
  const lesson = m ? m[1] : "home";
  $$("#mainNav a").forEach(a=>a.classList.toggle("on", a.dataset.nav===lesson));
  if(lesson==="home"){ cur={lesson:null,step:1}; renderSteps(); home(view); window.scrollTo(0,0); return; }
  const L = LESSONS[lesson];
  let n = Math.min(Math.max(+(m[2]||1),1), L.steps.length);
  const st = L.steps[n-1];
  if(!st.ok()){ toast(st.need||"앞 단계를 먼저 해 주세요."); n = lesson==="1" ? (S.rows.length?3:1) : 1; location.replace(`#/${lesson}/${n}`); return; }
  cur = { lesson, step:n };
  renderSteps(); L.steps[n-1].render(view); window.scrollTo(0,0);
}

function home(v){
  v.innerHTML = `
  <h1>우리 동네 탐험대에 어서 오세요! 🏘️</h1>
  <p class="lead">데이터와 AI 친구와 함께 우리 지역의 문제를 찾고, 해결 방법을 생각해 봐요.</p>
  <div class="split">
    <div class="card"><div style="font-size:40px">📰</div><h2>수업 1 · 뉴스로 찾는 우리 동네 문제</h2>
      <p>뉴스 제목 속 단어를 세어 보고, 우리 동네의 문제를 찾아서 AI 친구와 해결 방법을 이야기해요.</p>
      <ol class="small"><li>데이터 모으기</li><li>데이터 다듬기</li><li>데이터 분석</li><li>결과 확인 (단어 구름·그래프)</li><li>AI와 해결하기 → 한 장 카드</li></ol>
      <a class="btn" href="#/1/1">수업 1 시작 →</a></div>
    <div class="card"><div style="font-size:40px">🔮</div><h2>수업 2 · 10년 뒤 우리 동네</h2>
      <p>공공데이터로 우리 동네를 살펴보고, 앞으로 생길 문제를 예상해서 미리 막는 방법을 찾아요.</p>
      <ol class="small"><li>데이터 고르기</li><li>10년 뒤 숫자 예상</li><li>문제와 해결방안 찾기 (AI 친구와 대화 → 한 장 카드)</li></ol>
      <a class="btn ghost" href="#/2/1">수업 2 시작 →</a></div>
  </div>`;
}

window.addEventListener("hashchange", route);
updateWho();
restoreNews().finally(()=>{ if(!location.hash) location.hash = "#/home"; else route(); });
