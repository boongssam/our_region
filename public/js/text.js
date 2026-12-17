// 제목 전처리: 말머리 제거 → 특수문자/숫자 제거 → 조사 떼기 → 불용어·한 글자 제거
const BASE_STOP = new Set((
  "기자 뉴스 사진 포토 종합 속보 단독 인터뷰 영상 오늘 내일 어제 올해 지난 이번 오는 한편 관련 대한 위한 통해 따라 대해 이후 이전 현재 최근 계속 모두 함께 또 더 등 및 수 것 중 내 외 년 월 일 시 명 개 곳 때 말 안 못 잘 다 첫 새 약 총 각 매 전 후 상 하 간 위 앞 뒤 이라 라며 하며 하는 하고 한다 했다 됐다 된다 있다 없다 있는 없는 이다 아니 같은 같이 가장 매우 다시 바로 이미 아직 여전히 직접 본격 확대 추진 개최 실시 진행 발표 운영 지원 사업 시행 마련 예정 확정 결정 선정 열려 연다 열어 열린 나선 나서 밝혀 밝혔다 말했다 전해 위해 대비 앞둬 앞두고 속 중심 일대 여명 만에 억원 만원 천원 조원 퍼센트"
).split(/\s+/).filter(Boolean));

const JOSA = ["에서는","에게는","으로는","으로써","으로서","에서도","까지는","부터는","이라고","이라는","이라며","에서의","에서","에게","으로","까지","부터","보다","처럼","라고","라는","라며","이며","하고","에는","에도","과의","와의","이나","이란","에","의","은","는","이","가","을","를","도","로","와","과","만","께","랑","며"];

function cleanTitle(t){
  return String(t)
    .replace(/\[[^\]]*\]|\([^)]*\)|<[^>]*>|【[^】]*】/g," ")
    .replace(/https?:\/\/\S+/g," ")
    .replace(/[^가-힣A-Za-z0-9\s]/g," ")
    .replace(/\s+/g," ").trim();
}
function stripJosa(w){
  if(/^[A-Za-z0-9]+$/.test(w)) return w;
  if(/(마을|고을|아이|어린이|이웃)$/.test(w)) return w;   // 조사로 오해하기 쉬운 낱말 보호
  for(const j of JOSA) if(w.length>j.length+1 && w.endsWith(j)) return w.slice(0,-j.length);
  return w;
}
function tokenize(title, stop){
  const out=[];
  for(let w of cleanTitle(title).split(" ")){
    if(!w||/^\d+$/.test(w)) continue;
    w=w.replace(/^\d+/,""); if(!w) continue;
    if(stop.has(w)) continue;
    w=stripJosa(w);
    if(w.length<2||stop.has(w)) continue;
    out.push(w);
  }
  return out;
}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
