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
    const artistTopics = ["LYFE-Line Music Distribution", "Founding 20 / Annual Plan Info", "Co-Lab Partnership", "Signal Flare / Tune-Up Through LYFE"];
    const to = artistTopics.includes(topic) ? "artists@teamlyfe.net" : "info@teamlyfe.net";
    window.location.href = `mailto:${to}?subject=${subject}&body=${body}`;
    setStatus(
      `Your email app has been opened with a pre-filled draft to ${to}. No data is stored on this website.`,
      "success"
    );
  });
}

function initYear() {
  const el = document.getElementById("copyrightYear");
  if (el) el.textContent = String(new Date().getFullYear());
}

function initHomeMobileMenu() {
  const menuBtn = document.getElementById("mobileMenuBtn");
  const mobileMenu = document.getElementById("mobileMenu");
  const iconOpen = document.getElementById("menuIconOpen");
  const iconClose = document.getElementById("menuIconClose");
  if (!menuBtn || !mobileMenu) return;

  const setMenuOpen = (open) => {
    mobileMenu.classList.toggle("is-hidden", !open);
    if (iconOpen) iconOpen.classList.toggle("is-hidden", open);
    if (iconClose) iconClose.classList.toggle("is-hidden", !open);
    menuBtn.setAttribute("aria-expanded", String(open));
  };

  setMenuOpen(false);

  menuBtn.addEventListener("click", () => {
    const isOpen = !mobileMenu.classList.contains("is-hidden");
    setMenuOpen(!isOpen);
  });

  document.querySelectorAll(".mobile-link").forEach((link) => {
    link.addEventListener("click", () => setMenuOpen(false));
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !mobileMenu.classList.contains("is-hidden")) {
      setMenuOpen(false);
      menuBtn.focus();
    }
  });
}

function initHomeModals() {
  const modalTriggers = document.querySelectorAll("[data-modal]");
  const modals = document.querySelectorAll(".modal-backdrop");
  if (!modalTriggers.length || !modals.length) return;

  let lastTrigger = null;

  const closeAllModals = () => {
    let closedAny = false;
    modals.forEach((m) => {
      if (m.classList.contains("open")) closedAny = true;
      m.classList.remove("open");
    });
    document.body.classList.remove("modal-open");
    if (closedAny && lastTrigger) {
      lastTrigger.focus();
      lastTrigger = null;
    }
  };

  modalTriggers.forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.getAttribute("data-modal");
      const target = targetId ? document.getElementById(targetId) : null;
      if (target) {
        lastTrigger = btn;
        target.classList.add("open");
        document.body.classList.add("modal-open");
        const closeBtn = target.querySelector(".modal-close");
        if (closeBtn) closeBtn.focus();
      }
    });
  });

  modals.forEach((modal) => {
    modal.addEventListener("click", (event) => {
      if (event.target === modal) closeAllModals();
    });
    const closeBtn = modal.querySelector(".modal-close");
    if (closeBtn) closeBtn.addEventListener("click", closeAllModals);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeAllModals();
  });
}

function initScrollReveal() {
  const revealEls = document.querySelectorAll(".reveal");
  if (!revealEls.length) return;

  const prefersReduced =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (prefersReduced || !("IntersectionObserver" in window)) {
    revealEls.forEach((el) => el.classList.add("visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );

  revealEls.forEach((el) => observer.observe(el));
}

document.addEventListener("DOMContentLoaded", () => {
  initActiveNav();
  initMobileDrawer();
  initHomeMobileMenu();
  initHomeModals();
  initScrollReveal();
  initPricingToggle();
  initContactComposer();
  initYear();
});
