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
const toolLabels = {
  search_rag: "문서 검색",
  shipping_fee: "배송비 계산",
};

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

  documentButton.disabled = true;
  documentInput.readOnly = true;
  button.disabled = true;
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
    documentButton.disabled = false;
    documentInput.readOnly = false;
    button.disabled = false;
  }
});

function addMessage(speaker, message, className = "") {
  const item = document.createElement("p");
  item.className = `message ${className}`;
  item.textContent = `${speaker}: ${message}`;
  messages.append(item);
  messages.scrollTop = messages.scrollHeight;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const question = input.value.trim();
  if (button.disabled) return;
  if (!question) {
    status.textContent = "질문을 입력해 주세요.";
    return;
  }

  addMessage("나", question, "user");
  input.value = "";
  button.disabled = true;
  documentButton.disabled = true;
  status.textContent = "답변을 기다리고 있습니다…";

  try {
    const data = await postContents("/rag", question, "답변을 가져오지 못했습니다.");
    addMessage("챗봇", data["답변"]);
    if (data["실행도구"]?.length) {
      const labels = data["실행도구"].map((name) => toolLabels[name] ?? name);
      addMessage("실행한 도구", labels.join(", "), "tool-summary");
    }
    status.textContent = "";
  } catch (error) {
    status.textContent = error instanceof TypeError ? "서버에 연결할 수 없습니다." : error.message;
    if (!input.value) input.value = question;
  } finally {
    button.disabled = false;
    documentButton.disabled = false;
    input.focus();
  }
});
