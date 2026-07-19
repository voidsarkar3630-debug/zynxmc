import { apiRequest } from "./firebase.js";

const products = {
  "rank-vip": { name: "VIP", category: "Rank", price: 99 }, "rank-titian": { name: "TITIAN", category: "Rank", price: 299 },
  "rank-xavien": { name: "XAVIEN", category: "Rank", price: 499 }, "rank-xavien-plus": { name: "XAVIEN+", category: "Rank", price: 599 },
  "key-spawner": { name: "Spawner Key", category: "Key", price: 20 }, "key-prime": { name: "Prime Key", category: "Key", price: 40 },
  "key-party": { name: "Party Key", category: "Key", price: 50 }, "key-xavien": { name: "XAVIEN Key", category: "Key", price: 65 },
  "coins-700": { name: "700 Coins", category: "Coins", price: 90 }, "coins-1500": { name: "1,500 Coins", category: "Coins", price: 180 },
  "coins-2800": { name: "2,800 Coins", category: "Coins", price: 375 }, "coins-5560": { name: "5,560 Coins", category: "Coins", price: 680 },
};

const form = document.querySelector("#checkout-form");
const select = document.querySelector("#productId");
const price = document.querySelector("#summary-price");
const title = document.querySelector("#summary-product");
const paymentBox = document.querySelector("#payment-box");
const screenshot = document.querySelector("#screenshot");
const fileName = document.querySelector("#file-name");
let paymentConfigured = false;

function updateSummary() {
  const product = products[select.value];
  title.textContent = product?.name || "Select a product";
  price.textContent = product ? `₹${product.price}` : "₹0";
}

const requested = new URLSearchParams(location.search).get("product") || localStorage.getItem("zynx-selected-product");
if (requested && products[requested]) select.value = requested;
select.addEventListener("change", updateSummary);
updateSummary();
screenshot.addEventListener("change", () => { fileName.textContent = screenshot.files[0]?.name || "PNG, JPG, or WebP · maximum 5 MB"; });

async function loadPayment() {
  try {
    const config = await apiRequest("/api/payment-config");
    paymentConfigured = config.configured;
    if (!config.configured) {
      paymentBox.innerHTML = '<div class="notice info show">Online payment is temporarily unavailable. Contact support before placing an order.</div>';
      return;
    }
    paymentBox.innerHTML = `<img class="qr-code" src="${config.qrCode}" alt="UPI payment QR code"><div><span>Pay to</span><strong>${config.merchantName}</strong><button class="copy-upi" type="button" data-upi="${config.upiId}">${config.upiId} · Copy</button><small>Enter the exact product price shown in your order summary.</small></div>`;
    paymentBox.querySelector(".copy-upi").addEventListener("click", async (event) => {
      await navigator.clipboard.writeText(event.currentTarget.dataset.upi);
      event.currentTarget.textContent = "Copied to clipboard";
    });
  } catch {
    paymentBox.innerHTML = '<div class="notice error show">Payment details could not load. Refresh the page before ordering.</div>';
  }
}
loadPayment();

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const notice = document.querySelector("#checkout-notice");
  const submit = form.querySelector("button[type=submit]");
  if (!paymentConfigured) {
    notice.className = "notice error show";
    notice.textContent = "Payment is not configured, so this order cannot be submitted yet.";
    return;
  }
  submit.disabled = true;
  submit.textContent = "Securing order…";
  notice.className = "notice info show";
  notice.textContent = "Uploading proof and creating your order. Keep this page open.";
  try {
    const result = await apiRequest("/api/orders", { method: "POST", body: new FormData(form) });
    form.innerHTML = `<div class="success-state"><span>✓</span><h2>Order received</h2><p>Your reference is <strong>${result.orderCode}</strong>. Save it for support. We review payments manually and deliver approved purchases in-game.</p><a class="btn btn-primary" href="../pages/store.html">Back to store</a></div>`;
    localStorage.removeItem("zynx-selected-product");
    notice.className = "notice";
  } catch (error) {
    notice.className = "notice error show";
    notice.textContent = error.message;
    submit.disabled = false;
    submit.textContent = "Submit secure order";
  }
});
