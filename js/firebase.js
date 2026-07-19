export const platformServices = Object.freeze({
  authentication: "Netlify Identity",
  database: "Netlify Database",
  fileStorage: "Netlify Blobs",
  api: "Netlify Functions",
});

export async function apiRequest(path, options = {}) {
  const response = await fetch(path, { credentials: "include", ...options });
  const contentType = response.headers.get("content-type") || "";
  const payload = contentType.includes("application/json") ? await response.json() : await response.text();
  if (!response.ok) throw new Error(payload?.error || payload || "Request failed.");
  return payload;
}
