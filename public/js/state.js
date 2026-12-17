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
    S.stop = o.stop||[]; S.group = o.group||""; if(o.hideSens===false) S.hideSens=false;
  }catch(e){}
})();
function persist(){
  localStorage.setItem("region-app", JSON.stringify({stop:S.stop, group:S.group, hideSens:S.hideSens}));
}
function toast(msg){
  const t=document.getElementById("toast"); t.textContent=msg; t.classList.add("show");
  clearTimeout(toast._t); toast._t=setTimeout(()=>t.classList.remove("show"),2600);
}
const $ = (s,r=document)=>r.querySelector(s);
const $$ = (s,r=document)=>[...r.querySelectorAll(s)];

// ---- 올린 뉴스 데이터와 진행 상황을 이 브라우저(IndexedDB)에 저장 ----
const DB = {
  open(){ return new Promise((res,rej)=>{ const q=indexedDB.open("region-app",1); q.onupgradeneeded=()=>q.result.createObjectStore("kv"); q.onsuccess=()=>res(q.result); q.onerror=()=>rej(q.error); }); },
  async get(k){ const db=await this.open(); return new Promise((res,rej)=>{ const r=db.transaction("kv").objectStore("kv").get(k); r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error); }); },
  async set(k,v){ const db=await this.open(); return new Promise((res,rej)=>{ const t=db.transaction("kv","readwrite"); t.objectStore("kv").put(v,k); t.oncomplete=()=>res(); t.onerror=()=>rej(t.error); }); },
  async del(k){ const db=await this.open(); return new Promise((res,rej)=>{ const t=db.transaction("kv","readwrite"); t.objectStore("kv").delete(k); t.oncomplete=()=>res(); t.onerror=()=>rej(t.error); }); },
};
let _sig="";
const newsSig = () => [S.rows.length,S.fileName,S.analyzed,S.pickedWord,S.article&&S.article.제목,S.chat.length,JSON.stringify(S.card)].join("|");
async function saveNews(){
  if(!S.rows.length) return;
  const sig=newsSig(); if(sig===_sig) return;
  try{
    await DB.set("news",{rows:S.rows,fileName:S.fileName,analyzed:S.analyzed,pickedWord:S.pickedWord,article:S.article,chat:S.chat,card:S.card});
    _sig=sig;
  }catch(e){ console.warn("저장 실패", e); }
}
async function restoreNews(){
  try{
    const o=await DB.get("news"); if(!o||!o.rows||!o.rows.length) return;
    Object.assign(S,{rows:o.rows,fileName:o.fileName||"",analyzed:!!o.analyzed,pickedWord:o.pickedWord||"",article:o.article||null,chat:o.chat||[],card:o.card||S.card});
    processData(); _sig=newsSig();
  }catch(e){ console.warn("복원 실패", e); }
}
async function clearNews(){
  await DB.del("news"); _sig="";
  Object.assign(S,{rows:[],items:[],freq:[],analyzed:false,fileName:"",pickedWord:"",article:null,chat:[],card:{problem:"",ideas:["","",""]}});
}
setInterval(saveNews,2000);
addEventListener("pagehide",saveNews);
