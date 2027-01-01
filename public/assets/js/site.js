// Team LYFE Productions LLC — CSP-Safe Corporate Site Interactions
// Zero innerHTML, zero external dependencies, zero inline event handlers.

function initActiveNav() {
  const path = window.location.pathname.replace(/\/+$/, "") || "/";
  const links = document.querySelectorAll("a[data-nav-route]");
  links.forEach((link) => {
    const rawRoute = link.getAttribute("data-nav-route") || "";
    const route = rawRoute.replace(/\/+$/, "") || "/";
    if (route === path) {
      link.classList.add("is-active");
      link.setAttribute("aria-current", "page");
    }
  });
}

function initMobileDrawer() {
  const toggle = document.getElementById("mobileMenuToggle");
  const drawer = document.getElementById("mobileDrawer");
  if (!toggle || !drawer) return;

  const setOpen = (open) => {
    drawer.classList.toggle("is-open", open);
    drawer.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
  };

  setOpen(false);

  toggle.addEventListener("click", () => {
    const next = toggle.getAttribute("aria-expanded") !== "true";
    setOpen(next);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
      setOpen(false);
      toggle.focus();
    }
  });

  drawer.querySelectorAll("a").forEach((a) => {
    a.addEventListener("click", () => setOpen(false));
  });
}

function initPricingToggle() {
  const toggleWrap = document.getElementById("rateToggle");
  if (!toggleWrap) return;

  const buttons = toggleWrap.querySelectorAll("[data-rate-mode]");
  const amounts = document.querySelectorAll("[data-price-standard][data-price-founding]");
  const alts = document.querySelectorAll("[data-alt-standard][data-alt-founding]");

  const applyMode = (mode) => {
    const active = mode === "standard" ? "standard" : "founding_20";
    buttons.forEach((btn) => {
      const match = btn.getAttribute("data-rate-mode") === active;
      btn.classList.toggle("is-active", match);
      btn.setAttribute("aria-pressed", String(match));
    });
    amounts.forEach((el) => {
      const val = active === "standard"
        ? el.getAttribute("data-price-standard")
        : el.getAttribute("data-price-founding");
      if (val) el.textContent = val;
    });
    alts.forEach((el) => {
      const val = active === "standard"
        ? el.getAttribute("data-alt-standard")
        : el.getAttribute("data-alt-founding");
      if (val) el.textContent = val;
    });
  };

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => applyMode(btn.getAttribute("data-rate-mode")));
  });

  applyMode("founding_20");
}

function initContactComposer() {
  const form = document.getElementById("contactInquiryForm");
  const feedback = document.getElementById("contactFeedback");
  if (!form || !feedback) return;

  const setStatus = (text, tone) => {
    feedback.hidden = false;
    feedback.className = `form-feedback form-feedback--${tone}`;
    feedback.textContent = text;
  };

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = (form.elements.namedItem("senderName")?.value || "").trim();
    const email = (form.elements.namedItem("senderEmail")?.value || "").trim();
    const topic = (form.elements.namedItem("inquiryTopic")?.value || "General Inquiry").trim();
    const message = (form.elements.namedItem("senderMessage")?.value || "").trim();

    if (name.length < 2) {
      setStatus("Please enter your name (at least 2 characters).", "error");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setStatus("Please enter a valid email address.", "error");
      return;
    }
    if (message.length < 10) {
      setStatus("Please share at least a short message (10+ characters).", "error");
      return;
    }

    const subject = encodeURIComponent(`[Team LYFE — ${topic}] from ${name}`);
    const body = encodeURIComponent(
      `Name: ${name}\nReply-To: ${email}\nDivision / Topic: ${topic}\n\n${message}`
    );
    window.location.href = `mailto:dogma1235@gmail.com?subject=${subject}&body=${body}`;
    setStatus(
      "Your email app has been opened with a pre-filled draft to dogma1235@gmail.com. No data is stored on this website.",
      "success"
    );
  });
}

function initYear() {
  const el = document.getElementById("copyrightYear");
  if (el) el.textContent = String(new Date().getFullYear());
}

document.addEventListener("DOMContentLoaded", () => {
  initActiveNav();
  initMobileDrawer();
  initPricingToggle();
  initContactComposer();
  initYear();
});
