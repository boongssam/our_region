// AI 연결: 브라우저 → /api/chat (Firebase 함수) → Claude. 키는 서버에만 있습니다.
// 서버가 없는 로컬 미리보기에서는 '연습 모드'(미리 정한 질문)로 동작합니다.
// AI 답변을 말풍선용 HTML로: **중요 낱말**은 굵은 글씨로, 그 밖의 마크다운 기호는 없애고, HTML은 안전하게 처리
function rich(t){
  let s=String(t||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
  s=s.replace(/__(.+?)__/gs,"**$1**").replace(/\*\*(.+?)\*\*/gs,"\u0001$1\u0002");
  s=s.replace(/^\s*[*-]\s+/gm,"• ").replace(/^#{1,6}\s+/gm,"").replace(/`/g,"");
  s=s.replace(/\*(?=\S)(.+?)(?<=\S)\*/gs,"$1");
  return s.replace(/\u0001/g,"<strong>").replace(/\u0002/g,"</strong>").replace(/[\u0001\u0002]/g,"");
}
const AI = (() => {
  let live = false, probed = null;
  const DEMO = [
    "기사를 읽어 봤나요? 이 기사에서 '문제'라고 생각되는 부분은 무엇인가요?",
    "좋은 생각이에요! 그 문제 때문에 누가 불편할까요? 우리 동네 사람들 중에서 떠올려 볼래요?",
    "그렇군요. 그 문제를 해결하려면 우리가 할 수 있는 일은 무엇일까요?",
    "멋져요! 구청이나 학교 같은 어른들에게 부탁하고 싶은 일도 하나 생각해 볼까요?",
    "아주 좋아요. 지금까지 이야기한 것을 '한 장 카드'에 정리해 볼까요?",
  ];
  function init() {
    probed = probed || fetch("/api/chat").then(r => r.ok ? r.json() : null).then(j => { live = !!(j && j.ok); }).catch(() => { live = false; });
    return probed;
  }
  // history: [{role:'user'|'model', text}]
  async function ask(history, context, opts = {}) {
    await init();
    if (!live) {
      const n = history.filter(m => m.role === "model").length;
      await new Promise(r => setTimeout(r, 500));
      return "(연습 모드) " + DEMO[Math.min(n, DEMO.length - 1)];
    }
    const r = await fetch("/api/chat", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: sessionStorage.getItem("class-code") || "", context, json: !!opts.json,
        messages: history.map(m => ({ role: m.role === "model" ? "assistant" : "user", text: m.text })) }),
    });
    if (r.status === 401) throw Object.assign(new Error("bad_code"), { code: "bad_code" });
    if (!r.ok) { let d = ""; try { d = (await r.json()).detail || ""; } catch {} throw Object.assign(new Error("ai_failed"), { detail: d }); }
    const text=(await r.json()).text;
    return text;
  }
  return { init, ask, isLive: () => live };
})();
