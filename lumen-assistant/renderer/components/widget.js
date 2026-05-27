export function setWidgetStatus(status) {
  const widgetStatus = document.querySelector("#widgetStatus");
  const widgetLine = document.querySelector("#widgetLine");
  const widgetView = document.querySelector("#widgetView");
  if (widgetStatus) widgetStatus.textContent = status;
  if (widgetLine) widgetLine.textContent = status === "Esperando" ? "Listo" : status;
  if (widgetView) widgetView.dataset.status = status.toLowerCase();
}
