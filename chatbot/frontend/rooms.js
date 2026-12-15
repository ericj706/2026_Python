const list = document.querySelector("#rooms");
const search = document.querySelector("#search");
const summary = document.querySelector("#summary");
const retry = document.querySelector("#retry");
const dateFormat = new Intl.DateTimeFormat("ko-KR", { dateStyle: "medium", timeStyle: "short" });
let rooms = [];

function render() {
  const query = search.value.trim().toLowerCase();
  const matches = rooms.filter(room =>
    [room.title, room.preview, room.id].some(value => value.toLowerCase().includes(query))
  );
  summary.textContent = !rooms.length ? "아직 저장된 대화가 없습니다. 새 대화를 시작해 보세요."
    : !matches.length ? "검색 결과가 없습니다." : `대화방 ${matches.length}개 · 최근 대화순`;
  list.replaceChildren();
  for (const room of matches) {
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.href = "/?" + new URLSearchParams({ thread_id: room.id });
    const title = document.createElement("strong");
    title.textContent = room.title || room.id;
    const preview = document.createElement("span");
    preview.textContent = room.preview;
    const meta = document.createElement("small");
    const date = room.updated ? dateFormat.format(new Date(room.updated)) : "";
    meta.textContent = `${date} · 메시지 ${room.count}개 · ID ${room.id}`;
    link.append(title, preview, meta);
    item.append(link);
    list.append(item);
  }
}

async function refresh() {
  retry.hidden = true;
  search.disabled = true;
  list.replaceChildren();
  summary.textContent = "대화방을 불러오는 중입니다…";
  try {
    const response = await fetch("/api/rooms", { cache: "no-store" });
    if (!response.ok) throw new Error();
    rooms = await response.json();
    render();
    search.disabled = false;
  } catch {
    summary.textContent = "대화방 목록을 불러오지 못했습니다.";
    retry.hidden = false;
  }
}

search.addEventListener("input", render);
retry.addEventListener("click", refresh);
window.addEventListener("pageshow", refresh);
