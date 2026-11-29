/* Calls the QueuSC API. Failed requests throw an Error with the server's message and status.
   In demo mode (the GitHub Pages build), calls go to an in-browser stand-in instead (src/demo/server.js). */

export const IS_DEMO = import.meta.env.MODE === "demo";

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

async function request(path, method, body, signal) {
  if (IS_DEMO) {
    const { demoRequest } = await import("../demo/server.js");
    await new Promise((r) => setTimeout(r, 120)); // feels like a network round trip
    return demoRequest(method, path, body);
  }
  const res = await fetch(`./api${path}`, {
    method,
    signal,
    credentials: "same-origin",
    headers: body === undefined ? {} : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  return { status: res.status, data: await res.json().catch(() => ({})) };
}

export async function api(path, { method = "GET", body, signal } = {}) {
  let res;
  try {
    res = await request(path, method, body, signal);
  } catch (err) {
    if (err.name === "AbortError") throw err;
    throw Object.assign(new Error("Can't reach QueuSC. Check your connection and try again."), { status: 0 });
  }
  if (res.status >= 400) {
    if (res.status === 401 && path !== "/login") onUnauthorized();
    throw Object.assign(new Error(res.data.error || "Something went wrong. Try again."), { status: res.status });
  }
  return res.data;
}
