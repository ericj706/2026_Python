const form = document.querySelector("#chat-form");
const input = document.querySelector("#question");
const button = form.querySelector("button");
const messages = document.querySelector("#messages");
const status = document.querySelector("#status");
const documentForm = document.querySelector("#document-form");
const documentInput = document.querySelector("#document-content");
const documentButton = documentForm.querySelector("button");
const documentStatus = document.querySelector("#document-status");
const exampleButton = document.querySelector("#example-question");
const roomForm = document.querySelector("#room-form");
const room = document.querySelector("#room");
const currentRoom = document.querySelector("#current-room");
const newRoom = document.querySelector("#new-room");
const deleteRoom = document.querySelector("#delete-room");
const welcome = messages.firstElementChild;
const storageKey = "chatbot.threadId";
let threadId = "";

function pointerUrl(id) {
  return "/pointer?" + new URLSearchParams({ thread_id: id });
}

function setBusy(busy) {
  for (const control of roomForm.elements) control.disabled = busy;
  documentButton.disabled = busy;
  button.disabled = deleteRoom.disabled = busy || !threadId;
}

async function loadRoom(id) {
  if (!id || room.disabled) return;
  setBusy(true);
  status.textContent = "대화 기록을 불러오는 중입니다…";
  try {
    const response = await fetch(pointerUrl(id), { cache: "no-store" });
    if (!response.ok) throw new Error();
    const history = (await response.json())["대화목록"];
    if (!Array.isArray(history) || history.some(entry =>
      typeof entry?.["내용"] !== "string" || !["user", "assistant"].includes(entry["역할"])
    )) throw new Error();
    threadId = room.value = id;
    window.history.replaceState(null, "", "/");
    currentRoom.textContent = `현재 대화방 · ${id}`;
    messages.replaceChildren();
    if (!history.length) messages.append(welcome);
    for (const entry of history) {
      const user = entry["역할"] === "user";
      addMessage(user ? "나" : "챗봇", entry["내용"], user ? "user" : "");
    }
    status.textContent = "";
    try { localStorage.setItem(storageKey, id); } catch {
      status.textContent = "이 브라우저에서 대화방 ID를 저장할 수 없습니다.";
    }
  } catch {
    status.textContent = "기록을 불러오지 못했습니다. 다시 불러오기를 눌러 주세요.";
    room.value = threadId || id;
  } finally {
    setBusy(false);
  }
}

roomForm.addEventListener("submit", (event) => {
  event.preventDefault();
  loadRoom(room.value.trim());
});
newRoom.addEventListener("click", () => loadRoom(crypto.randomUUID()));
deleteRoom.addEventListener("click", async () => {
  if (!confirm(`대화방 ${threadId}의 모든 기록을 삭제할까요? 삭제하면 되돌릴 수 없습니다.`)) return;
  setBusy(true);
  try {
    const response = await fetch(pointerUrl(threadId), { method: "DELETE" });
    if (!response.ok || (await response.json())["상태"] !== "삭제완료") throw new Error();
    messages.replaceChildren(welcome);
    status.textContent = "대화 기록을 삭제했습니다.";
  } catch {
    status.textContent = "삭제를 확인할 수 없습니다. 기록을 다시 불러와 주세요.";
  } finally {
    setBusy(false);
  }
});

exampleButton.addEventListener("click", () => {
  input.value = "등록된 문서에서 배송비 정책을 찾아 요약하고, 주문 금액이 42,000원이고 배송지가 제주일 때 최종 배송비도 계산해줘.";
  input.focus();
});

async function postContents(path, contents, failureMessage) {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contents }),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    throw new Error(typeof data?.detail === "string" ? data.detail : failureMessage);
  }
  return data;
}

documentForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const contents = documentInput.value.trim();
  if (documentButton.disabled) return;
  if (!contents) {
    documentStatus.textContent = "문서 본문을 입력해 주세요.";
    return;
  }

  setBusy(true);
  documentInput.readOnly = true;
  documentStatus.textContent = "문서를 저장하고 있습니다…";
  try {
    const data = await postContents("/ingest", contents, "문서 등록에 실패했습니다.");
    if (!Number.isInteger(data["저장건수"]) || data["저장건수"] < 1) {
      throw new Error("저장된 문서 조각을 확인할 수 없습니다.");
    }
    documentInput.value = "";
    documentStatus.textContent = `문서 조각 ${data["저장건수"]}개를 저장했습니다. 아래에서 다시 질문해 보세요.`;
  } catch (error) {
    documentStatus.textContent = error instanceof TypeError ? "서버에 연결할 수 없습니다." : error.message;
  } finally {
    setBusy(false);
    documentInput.readOnly = false;
  }
});

function addMessage(speaker, message, className = "") {
  const item = document.createElement("p");
  item.className = `message ${className}`;
  item.textContent = `${speaker}: ${message}`;
  messages.append(item);
  messages.scrollTop = messages.scrollHeight;
  return item;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const question = input.value.trim();
  if (button.disabled) return;
  if (!question) {
    status.textContent = "질문을 입력해 주세요.";
    return;
  }

  welcome.remove();
  const pending = addMessage("나", question, "user");
  input.value = "";
  setBusy(true);
  status.textContent = "답변을 기다리고 있습니다…";

  try {
    const data = await postContents(pointerUrl(threadId), question, "답변을 가져오지 못했습니다.");
    const answer = typeof data === "string" ? data : data["답변"];
    if (typeof answer !== "string" || !answer.trim() || answer.trim() === "undefined") {
      throw new Error("서버에서 유효한 답변을 받지 못했습니다.");
    }
    addMessage("챗봇", answer);
    status.textContent = "";
  } catch (error) {
    status.textContent = error instanceof TypeError ? "서버에 연결할 수 없습니다." : error.message;
    pending.remove();
    if (!messages.childElementCount) messages.append(welcome);
    if (!input.value) input.value = question;
  } finally {
    setBusy(false);
    input.focus();
  }
});

let savedRoom;
try { savedRoom = localStorage.getItem(storageKey); } catch {}
const params = new URLSearchParams(location.search);
loadRoom(params.has("new") ? crypto.randomUUID() : params.get("thread_id") || savedRoom || crypto.randomUUID());
