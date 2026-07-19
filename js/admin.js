import { AuthError, getUser, handleAuthCallback, login, logout } from "https://esm.sh/@netlify/identity@1.2.0?bundle";
import { apiRequest } from "./firebase.js";

const page = document.body.dataset.adminPage;
const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const dateTime = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" });
let refreshTimer;

function hasAdminRole(user) { return Boolean(user?.app_metadata?.roles?.includes("admin")); }
function escapeHtml(value = "") { return String(value).replace(/[&<>'"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[character]); }
function setNotice(message, type = "error") { const node = document.querySelector("#admin-notice"); if (!node) return; node.className = `notice ${type} show`; node.textContent = message; }

async function getAdmin() {
  await handleAuthCallback().catch(() => null);
  const user = await getUser();
  if (!hasAdminRole(user)) return null;
  document.querySelectorAll("[data-admin-email]").forEach((node) => { node.textContent = user.email; });
  return user;
}

async function initLogin() {
  const existing = await getAdmin();
  if (existing) { location.replace("dashboard.html"); return; }
  const form = document.querySelector("#admin-login-form");
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = form.querySelector("button[type=submit]");
    button.disabled = true; button.textContent = "Authenticating…";
    try {
      const user = await login(form.email.value.trim(), form.password.value);
      if (!hasAdminRole(user)) { await logout(); throw new Error("This account does not have administrator access."); }
      location.replace("dashboard.html");
    } catch (error) {
      setNotice(error instanceof AuthError && error.status === 401 ? "Invalid email or password." : error.message);
      button.disabled = false; button.textContent = "Sign in securely";
    }
  });
}

async function loadOrders() {
  const status = document.querySelector("#status-filter")?.value || "";
  const search = document.querySelector("#order-search")?.value.trim() || "";
  const query = new URLSearchParams(); if (status) query.set("status", status); if (search) query.set("search", search);
  const data = await apiRequest(`/api/orders?${query}`);
  document.querySelectorAll("[data-stat=total]").forEach((n) => { n.textContent = data.stats.total; });
  document.querySelectorAll("[data-stat=pending]").forEach((n) => { n.textContent = data.stats.pending; });
  document.querySelectorAll("[data-stat=approved]").forEach((n) => { n.textContent = data.stats.approved; });
  document.querySelectorAll("[data-stat=revenue]").forEach((n) => { n.textContent = money.format(data.stats.revenue); });
  renderOrders(page === "dashboard" ? data.orders.slice(0, 6) : data.orders);
}

function renderOrders(orders) {
  const body = document.querySelector("#orders-body"); if (!body) return;
  if (!orders.length) { body.innerHTML = '<tr><td colspan="9"><div class="empty-state">No orders match this view.</div></td></tr>'; return; }
  body.innerHTML = orders.map((order) => `<tr><td><strong>${escapeHtml(order.orderCode)}</strong><br><small>${dateTime.format(new Date(order.createdAt))}</small></td><td><strong>${escapeHtml(order.minecraftUsername)}</strong><br>${escapeHtml(order.discordUsername)}</td><td>${escapeHtml(order.productName)}<br><small>${escapeHtml(order.category)}</small></td><td><strong>${money.format(order.priceInr)}</strong></td><td>${escapeHtml(order.transactionId)}</td><td>${escapeHtml(order.email)}</td><td><span class="status ${order.status}">${order.status}</span></td><td><button class="icon-btn" data-screenshot="${order.id}">View proof</button></td><td><div class="action-row"><button class="icon-btn" data-update="approved" data-id="${order.id}">Approve</button><button class="icon-btn" data-update="rejected" data-id="${order.id}">Reject</button><button class="icon-btn" data-delete="${order.id}">Delete</button></div></td></tr>`).join("");
}

async function updateOrder(id, status) { await apiRequest(`/api/orders/${id}`, { method:"PATCH", headers:{"Content-Type":"application/json"}, body:JSON.stringify({ status }) }); await loadOrders(); }
async function deleteOrder(id) { if (!confirm("Permanently delete this order and its payment screenshot?")) return; await apiRequest(`/api/orders/${id}`, { method:"DELETE" }); await loadOrders(); }
async function viewScreenshot(id) {
  const modal = document.querySelector("#screenshot-modal"); const image = modal.querySelector("img");
  modal.classList.add("open"); image.removeAttribute("src"); image.alt = "Loading payment screenshot";
  try { const response = await fetch(`/api/screenshot/${id}`, { credentials:"include" }); if (!response.ok) throw new Error("Screenshot unavailable."); image.src = URL.createObjectURL(await response.blob()); image.alt = "Payment screenshot"; }
  catch (error) { modal.classList.remove("open"); setNotice(error.message); }
}

async function initProtected() {
  const user = await getAdmin(); if (!user) { location.replace("login.html"); return; }
  document.querySelector("#logout-button")?.addEventListener("click", async () => { await logout(); location.replace("login.html"); });
  document.querySelector("#refresh-button")?.addEventListener("click", () => loadOrders().catch((error) => setNotice(error.message)));
  document.querySelector("#status-filter")?.addEventListener("change", () => loadOrders().catch((error) => setNotice(error.message)));
  let debounce; document.querySelector("#order-search")?.addEventListener("input", () => { clearTimeout(debounce); debounce = setTimeout(() => loadOrders().catch((error) => setNotice(error.message)), 300); });
  document.addEventListener("click", (event) => { const target = event.target.closest("button"); if (!target) return; if (target.dataset.update) updateOrder(target.dataset.id, target.dataset.update).catch((error) => setNotice(error.message)); if (target.dataset.delete) deleteOrder(target.dataset.delete).catch((error) => setNotice(error.message)); if (target.dataset.screenshot) viewScreenshot(target.dataset.screenshot); });
  document.querySelector("#close-modal")?.addEventListener("click", () => document.querySelector("#screenshot-modal").classList.remove("open"));
  try { await loadOrders(); refreshTimer = setInterval(() => loadOrders().catch(() => null), 8000); } catch (error) { setNotice(error.message); }
  addEventListener("beforeunload", () => clearInterval(refreshTimer));
}

if (page === "login") initLogin(); else initProtected();
