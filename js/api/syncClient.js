const localApi = location.hostname === "localhost" || location.hostname === "127.0.0.1"
  ? "http://localhost:3000"
  : "";
const configuredApi = document.querySelector('meta[name="verdant-api-base"]')?.content.trim();
const apiBase = (configuredApi || localApi).replace(/\/+$/, "");

async function request(path, options) {
  const response = await fetch(`${apiBase}/api/state${path}`, options);
  if (!response.ok) throw new Error(`API respondeu com status ${response.status}.`);
  return response.json();
}

export function getRemoteState(userId, options = {}) {
  const query = new URLSearchParams({ userId });
  return request(`?${query}`, { signal: options.signal });
}

export function putRemoteState(payload) {
  return request("", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
}
