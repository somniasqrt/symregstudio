export async function request(method, url, body) {
  let response;
  try {
    response = await fetch(url, {
      method: method,
      headers: body ? { "Content-Type": "application/json" } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Сервер Distill недоступний. Чи запущено cargo run -p distill-studio?");
  }

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || "Сервер повернув помилку " + response.status);
  }
  const text = await response.text();
  return text === "" ? null : JSON.parse(text);
}

export function createRun(dataset, params) {
  return request("POST", "/api/runs", {
    header: dataset.header,
    rows: dataset.rows,
    params: params,
  });
}

export function stepRun(id, n) {
  return request("POST", "/api/runs/" + id + "/step", { n: n });
}

export function deleteRun(id) {
  return request("DELETE", "/api/runs/" + id);
}

export function getGreeting() {
  return request("GET", "/api/greeting");
}

export function getMe() {
  return request("GET", "/api/me");
}

export function logout() {
  return request("POST", "/api/logout");
}

export function getHistory() {
  return request("GET", "/api/history");
}

export function getHistoryItem(id) {
  return request("GET", "/api/history/" + id);
}

export function saveRun(run) {
  return request("POST", "/api/history", run);
}

export function getUsers() {
  return request("GET", "/api/admin/users");
}

export function deleteUser(id) {
  return request("DELETE", "/api/admin/users/" + id);
}
