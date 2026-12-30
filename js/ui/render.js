export function renderHtml(element, markup) {
  element.innerHTML = markup;
}

export function renderSyncStatus(status, message) {
  const element = document.getElementById("save-status");
  if (!element) return;
  element.textContent = message;
  element.dataset.status = status;
}
