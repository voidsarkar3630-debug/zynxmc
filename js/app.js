const root = document.body.dataset.root || ".";

document.querySelectorAll("[data-year]").forEach((node) => { node.textContent = new Date().getFullYear(); });
const header = document.querySelector(".site-header");
const navToggle = document.querySelector(".nav-toggle");
const navLinks = document.querySelector(".nav-links");
window.addEventListener("scroll", () => header?.classList.toggle("scrolled", scrollY > 18), { passive: true });
navToggle?.addEventListener("click", () => {
  const open = navLinks?.classList.toggle("open");
  navToggle.setAttribute("aria-expanded", String(Boolean(open)));
});

const glow = document.querySelector(".mouse-glow");
window.addEventListener("pointermove", (event) => {
  if (!glow) return;
  glow.style.left = `${event.clientX}px`;
  glow.style.top = `${event.clientY}px`;
}, { passive: true });

const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => { if (entry.isIntersecting) entry.target.classList.add("visible"); });
}, { threshold: .12 });
document.querySelectorAll(".reveal").forEach((element) => revealObserver.observe(element));

document.querySelectorAll(".faq-question").forEach((button) => {
  button.addEventListener("click", () => {
    const item = button.closest(".faq-item");
    const open = item?.classList.toggle("open");
    button.setAttribute("aria-expanded", String(Boolean(open)));
  });
});

document.querySelectorAll("[data-buy]").forEach((button) => {
  button.addEventListener("click", () => {
    const id = button.dataset.buy;
    localStorage.setItem("zynx-selected-product", id);
    window.location.href = `${root}/pages/checkout.html?product=${encodeURIComponent(id)}`;
  });
});

const tabs = document.querySelectorAll("[data-filter]");
tabs.forEach((tab) => tab.addEventListener("click", () => {
  tabs.forEach((item) => item.classList.remove("active"));
  tab.classList.add("active");
  const filter = tab.dataset.filter;
  document.querySelectorAll("[data-category]").forEach((card) => {
    card.hidden = filter !== "all" && card.dataset.category !== filter;
  });
}));

const contactForm = document.querySelector("#contact-form");
contactForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const notice = document.querySelector("#contact-notice");
  const submit = contactForm.querySelector("button[type=submit]");
  submit.disabled = true;
  submit.textContent = "Sending…";
  try {
    const response = await fetch("/pages/contact.html", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(new FormData(contactForm)).toString(),
    });
    if (!response.ok) throw new Error("Message could not be sent.");
    contactForm.reset();
    notice.className = "notice success show";
    notice.textContent = "Message sent. The ZYNX MC team replies within 24–48 hours.";
  } catch (error) {
    notice.className = "notice error show";
    notice.textContent = error.message;
  } finally {
    submit.disabled = false;
    submit.textContent = "Send message";
  }
});
