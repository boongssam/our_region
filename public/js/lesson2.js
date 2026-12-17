// 수업 2: 10년 뒤 우리 동네 (다음 작업에서 구현 — 지금은 흐름 안내 화면)
const L2 = { title:"10년 뒤 우리 동네" };
const L2_INFO = [
  {name:"데이터 고르기", icon:"🗂️", text:"인구·출생아·학생 수·학급 수·날씨·미세먼지 중 궁금한 데이터를 골라요."},
  {name:"숫자 예상", icon:"📈", text:"지난 10년 그래프를 보고 10년 뒤 숫자를 먼저 예상한 다음, 예측 모델의 값과 비교해요."},
  {name:"문제 예상", icon:"🤔", text:"앞으로 생길 수 있는 우리 동네 문제를 적어 보고, AI가 예상한 문제와 견주어 봐요."},
  {name:"예방 대화", icon:"🛡️", text:"문제를 미리 막을 방법을 AI 친구와 이야기해서 찾아요."},
];
function lesson2Step(i){
  return v=>{
    v.innerHTML=`<h1>${L2_INFO[i].icon} ${i+1}. ${L2_INFO[i].name}</h1><p class="lead">${L2_INFO[i].text}</p>
    <div class="card coming"><h2>🚧 준비 중이에요</h2><p>수업 1을 먼저 완성한 뒤, 공공데이터포털 API를 연결해서 만들 예정이에요.</p></div>
    <div class="flow">${L2_INFO.map((s,k)=>`<div class="card"><div class="num">${s.icon}</div><b>${k+1}. ${s.name}</b><p class="small">${s.text}</p></div>`).join("")}</div>`;
  };
}
L2.steps = L2_INFO.map((s,i)=>({name:s.name, render:lesson2Step(i), ok:()=>true}));
