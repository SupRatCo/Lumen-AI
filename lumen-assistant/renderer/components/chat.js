export function createMessage(role, content) {
  const article = document.createElement("article");
  article.className = `message ${role}`;
  const label = document.createElement("span");
  label.className = "message-label";
  label.textContent = role === "user" ? "Tú" : "Lumen";
  const body = document.createElement("div");
  body.className = "message-body";
  body.textContent = content;
  article.append(label, body);
  return article;
}

export function appendMessage(container, role, content) {
  const message = createMessage(role, content);
  container.appendChild(message);
  container.scrollTop = container.scrollHeight;
  return message;
}
