// 앱 전체 상태. 큰 데이터(기사)는 메모리에만, 작은 설정은 localStorage에 저장
const S = {
  rows: [],            // 업로드한 기사 [{제목, 일자, 언론사, 본문, url}]
  fileName: "",
  stop: [],            // 학생이 추가한 불용어
  items: [],           // 전처리된 기사 [{...row, tokens:[]}]
  freq: [],            // [[단어, 횟수], ...]
  analyzed: false,
  hideSens: true,      // 무서운 내용(사건·사고) 기사 가리기
  hidden: 0,
  group: "",
  pickedWord: "",
  article: null,       // 5단계에서 고른 기사
  chat: [],            // [{role:'user'|'model', text}]
  card: {problem:"", ideas:["","",""]}
};
(function load(){
  try{
    const o = JSON.parse(localStorage.getItem("region-app")||"{}");
    S.stop = o.stop||[]; S.group = o.group||"";
  }catch(e){}
})();
function persist(){
  localStorage.setItem("region-app", JSON.stringify({stop:S.stop, group:S.group}));
}
function toast(msg){
  const t=document.getElementById("toast"); t.textContent=msg; t.classList.add("show");
  clearTimeout(toast._t); toast._t=setTimeout(()=>t.classList.remove("show"),2600);
}
const $ = (s,r=document)=>r.querySelector(s);
const $$ = (s,r=document)=>[...r.querySelectorAll(s)];
