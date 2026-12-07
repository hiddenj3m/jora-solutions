(function () {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hero = document.querySelector(".hero, .page-hero");
  const particles = document.querySelector("#particles");
  const finalCta = document.querySelector(".final-cta");

  function setupActiveNav() {
    const page = document.body?.dataset?.page;
    if (!page) return;

    document.querySelectorAll("[data-page-link]").forEach((link) => {
      const isActive = link.dataset.pageLink === page;
      link.classList.toggle("active", isActive);

      // A dropdown toggle that points at the same page as one of its own
      // children (Insights -> Blog) only gets the visual state, so each nav
      // announces a single aria-current item.
      const isDuplicateToggle = isActive
        && link.classList.contains("nav-dropdown-toggle")
        && link.closest(".nav-dropdown")?.querySelector(`.nav-dropdown-panel [data-page-link="${page}"]`);

      if (isActive && !isDuplicateToggle) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });

    // Highlight the parent dropdown when the current page lives inside it.
    document.querySelectorAll(".nav-dropdown").forEach((dropdown) => {
      const hasCurrent = Boolean(dropdown.querySelector(`.nav-dropdown-panel [data-page-link="${page}"]`));
      dropdown.classList.toggle("has-current", hasCurrent);
    });
  }

  const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

  // Shared accessibility layer for both mobile drawers (the generated one on
  // inner pages and index.html's hardcoded index3 drawer). It watches the
  // toggle's aria-expanded so it works regardless of which script opened it:
  // moves focus in on open, traps Tab inside, makes the page behind inert,
  // and hands focus back to the toggle on close.
  function enhanceDrawer(toggle, shell, panel) {
    if (!toggle || !shell || !panel || toggle.dataset.drawerEnhanced) return;
    toggle.dataset.drawerEnhanced = "true";

    const background = () => Array.from(document.body.children).filter((el) => el !== shell && !el.contains(shell) && el.tagName !== "SCRIPT");
    let wasOpen = false;

    function focusables() {
      return Array.from(panel.querySelectorAll(FOCUSABLE)).filter((el) => el.offsetParent !== null || el === document.activeElement);
    }

    function sync() {
      const open = toggle.getAttribute("aria-expanded") === "true";
      if (open === wasOpen) return;
      wasOpen = open;

      if (open) {
        background().forEach((el) => el.setAttribute("inert", ""));
        window.requestAnimationFrame(() => {
          const first = panel.querySelector(".mobile-drawer-close, [data-index3-drawer-close]") || focusables()[0];
          first?.focus({ preventScroll: true });
        });
        return;
      }

      background().forEach((el) => el.removeAttribute("inert"));
      const active = document.activeElement;
      if (!active || active === document.body || shell.contains(active)) toggle.focus({ preventScroll: true });
    }

    new MutationObserver(sync).observe(toggle, { attributes: true, attributeFilter: ["aria-expanded"] });

    shell.addEventListener("keydown", (event) => {
      if (event.key !== "Tab" || toggle.getAttribute("aria-expanded") !== "true") return;
      const items = focusables();
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];

      if (event.shiftKey && (document.activeElement === first || !panel.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !panel.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    });
  }

  function setupMobileNavigation() {
    const header = document.querySelector(".site-header");
    const nav = header?.querySelector("nav");
    const index3Toggle = document.querySelector("[data-index3-menu-toggle]");
    if (index3Toggle) {
      enhanceDrawer(index3Toggle, document.querySelector("[data-index3-drawer-shell]"), document.querySelector("[data-index3-drawer]"));
      return;
    }
    if (!header || !nav || document.querySelector(".mobile-menu-toggle")) return;
    const headerCta = header.querySelector(".header-actions .nav-cta");
    const headerCtaHref = headerCta?.getAttribute("href") || "business-tech-review.html";
    const headerCtaLabel = headerCta?.textContent.trim() || "Request a free tech review";

    const button = document.createElement("button");
    button.className = "mobile-menu-toggle";
    button.type = "button";
    button.setAttribute("aria-label", "Open navigation");
    button.setAttribute("aria-expanded", "false");
    button.setAttribute("aria-controls", "mobile-drawer");
    button.innerHTML = '<span aria-hidden="true"></span><span aria-hidden="true"></span><span aria-hidden="true"></span>';
    header.appendChild(button);

    const shell = document.createElement("div");
    shell.className = "mobile-drawer-shell";
    shell.hidden = true;
    shell.innerHTML = `
      <button class="mobile-drawer-overlay" type="button" aria-label="Close navigation"></button>
      <aside class="mobile-drawer" id="mobile-drawer" aria-label="Mobile navigation" aria-hidden="true">
        <div class="mobile-drawer-top"></div>
        <nav class="mobile-drawer-nav" aria-label="Mobile"></nav>
        <div class="mobile-drawer-actions">
          <button class="theme-toggle mobile-drawer-theme-toggle" type="button" aria-label="Switch to light mode" aria-pressed="false"><span class="theme-toggle-track" aria-hidden="true"><span></span></span><span class="theme-toggle-text">Dark</span></button>
          <a class="nav-cta" href="${headerCtaHref}" data-cta="drawer-cta" data-review-open>${headerCtaLabel}</a>
        </div>
      </aside>
    `;

    const drawer = shell.querySelector(".mobile-drawer");
    const drawerTop = shell.querySelector(".mobile-drawer-top");
    const drawerNav = shell.querySelector(".mobile-drawer-nav");
    const overlay = shell.querySelector(".mobile-drawer-overlay");
    const brand = header.querySelector(".brand")?.cloneNode(true);
    const closeButton = document.createElement("button");
    closeButton.className = "mobile-drawer-close";
    closeButton.type = "button";
    closeButton.textContent = "Close";
    closeButton.setAttribute("aria-label", "Close navigation");

    if (brand) {
      brand.classList.add("mobile-drawer-brand");
      drawerTop.appendChild(brand);
    }
    drawerTop.appendChild(closeButton);

    // Mirror the header nav, keeping the dropdown group titles as plain
    // labels so the long flat list stays scannable.
    nav.querySelectorAll("a[href], .nav-dropdown-group-title").forEach((item) => {
      const duplicatesChild = item.matches(".nav-dropdown-toggle")
        && item.closest(".nav-dropdown")?.querySelector(`.nav-dropdown-panel a[href="${item.getAttribute("href")}"]`);
      if (item.matches(".nav-dropdown-group-title") || duplicatesChild) {
        const label = document.createElement("p");
        label.className = "mobile-drawer-label";
        label.textContent = item.textContent;
        drawerNav.appendChild(label);
        return;
      }
      const clone = item.cloneNode(true);
      clone.removeAttribute("aria-haspopup");
      clone.removeAttribute("aria-expanded");
      clone.classList.remove("nav-dropdown-toggle");
      drawerNav.appendChild(clone);
    });

    header.insertAdjacentElement("afterend", shell);
    enhanceDrawer(button, shell, drawer);

    let closeTimer = 0;

    function hasVisibleModal() {
      return Boolean(document.querySelector("dialog[open]"));
    }

    function setOpen(open) {
      if (closeTimer) {
        window.clearTimeout(closeTimer);
        closeTimer = 0;
      }

      button.setAttribute("aria-expanded", String(open));
      button.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
      drawer.setAttribute("aria-hidden", String(!open));

      if (open) {
        shell.hidden = false;
        document.body.classList.add("no-scroll");
        window.requestAnimationFrame(() => shell.classList.add("is-open"));
        return;
      }

      shell.classList.remove("is-open");
      if (!hasVisibleModal()) document.body.classList.remove("no-scroll");
      closeTimer = window.setTimeout(() => {
        shell.hidden = true;
      }, reduceMotion ? 0 : 300);
    }

    button.addEventListener("click", () => setOpen(!shell.classList.contains("is-open")));
    overlay?.addEventListener("click", () => setOpen(false));
    closeButton.addEventListener("click", () => setOpen(false));
    drawerNav.querySelectorAll("a[href]").forEach((link) => {
      link.addEventListener("click", () => setOpen(false));
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && shell.classList.contains("is-open")) setOpen(false);
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 1120 && shell.classList.contains("is-open")) setOpen(false);
    });
  }

  // Disclosure-navigation pattern: the top-level link still goes to its hub
  // page, and a separate small button opens/closes the panel. Panels open on
  // hover for pointer users, on the button for keyboard/touch users, and close
  // on Escape (focus returns to the button), outside click, or focus leaving.
  function setupNavDropdowns() {
    const dropdowns = Array.from(document.querySelectorAll(".site-header .nav-dropdown"));
    if (!dropdowns.length) return;
    const controllers = [];

    dropdowns.forEach((dropdown, index) => {
      const toggle = dropdown.querySelector(".nav-dropdown-toggle");
      const panel = dropdown.querySelector(".nav-dropdown-panel");
      if (!toggle || !panel) return;
      let closeTimer = 0;

      toggle.removeAttribute("aria-haspopup");
      toggle.removeAttribute("aria-expanded");
      if (!panel.id) panel.id = `nav-panel-${index + 1}`;

      const button = document.createElement("button");
      button.type = "button";
      button.className = "nav-dropdown-button";
      button.setAttribute("aria-expanded", "false");
      button.setAttribute("aria-controls", panel.id);
      button.setAttribute("aria-label", `Show ${toggle.textContent.trim()} menu`);
      toggle.insertAdjacentElement("afterend", button);
      dropdown.classList.add("has-disclosure");

      function cancelClose() {
        if (!closeTimer) return;
        window.clearTimeout(closeTimer);
        closeTimer = 0;
      }

      function setOpen(open) {
        cancelClose();
        if (open) controllers.forEach((c) => { if (c.dropdown !== dropdown) c.setOpen(false); });
        dropdown.classList.toggle("is-open", open);
        button.setAttribute("aria-expanded", String(open));
      }

      function scheduleClose() {
        cancelClose();
        closeTimer = window.setTimeout(() => setOpen(false), reduceMotion ? 0 : 220);
      }

      button.addEventListener("click", () => setOpen(!dropdown.classList.contains("is-open")));
      dropdown.addEventListener("pointerenter", (event) => { if (event.pointerType === "mouse") setOpen(true); });
      dropdown.addEventListener("pointerleave", (event) => { if (event.pointerType === "mouse") scheduleClose(); });
      dropdown.addEventListener("focusout", (event) => {
        if (!dropdown.contains(event.relatedTarget)) setOpen(false);
      });
      dropdown.addEventListener("keydown", (event) => {
        if (event.key !== "Escape" || !dropdown.classList.contains("is-open")) return;
        event.stopPropagation();
        setOpen(false);
        button.focus();
      });

      controllers.push({ dropdown, setOpen });
    });

    document.addEventListener("click", (event) => {
      controllers.forEach((c) => { if (!c.dropdown.contains(event.target)) c.setOpen(false); });
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") controllers.forEach((c) => c.setOpen(false));
    });
  }

  function setupTheme() {
    const root = document.documentElement;
    const toggles = Array.from(document.querySelectorAll(".theme-toggle"));
    const systemPrefersLight = window.matchMedia("(prefers-color-scheme: light)");
    let storedTheme = null;

    try {
      storedTheme = window.localStorage.getItem("jora-theme");
    } catch (error) {
      storedTheme = null;
    }

    function applyTheme(theme, persist) {
      const nextTheme = theme === "light" ? "light" : "dark";
      root.dataset.theme = nextTheme;
      const isLight = nextTheme === "light";

      toggles.forEach((toggle) => {
        const label = toggle.querySelector(".theme-toggle-text");
        toggle.setAttribute("aria-pressed", String(isLight));
        toggle.setAttribute("aria-label", `Switch to ${isLight ? "dark" : "light"} mode`);
        if (label) label.textContent = isLight ? "Light" : "Dark";
      });

      if (persist) {
        try {
          window.localStorage.setItem("jora-theme", nextTheme);
        } catch (error) {
          // Persistence is progressive enhancement; the toggle still works without it.
        }
      }
    }

    applyTheme(storedTheme || (systemPrefersLight.matches ? "light" : "dark"), false);

    toggles.forEach((toggle) => {
      toggle.addEventListener("click", () => {
        applyTheme(root.dataset.theme === "light" ? "dark" : "light", true);
      });
    });

    systemPrefersLight.addEventListener?.("change", (event) => {
      try {
        if (window.localStorage.getItem("jora-theme")) return;
      } catch (error) {
        // If localStorage is unavailable, keep following system preference.
      }

      applyTheme(event.matches ? "light" : "dark", false);
    });
  }

  function createParticles() {
    if (!particles || reduceMotion) return;

    const count = window.innerWidth < 720 ? 34 : 76;
    const fragment = document.createDocumentFragment();

    for (let index = 0; index < count; index += 1) {
      const particle = document.createElement("span");
      particle.className = "particle";
      particle.style.setProperty("--x", `${Math.random() * 100}%`);
      particle.style.setProperty("--y", `${Math.random() * 125}%`);
      particle.style.setProperty("--size", `${Math.random() * 2.4 + 1}px`);
      particle.style.setProperty("--delay", `${Math.random() * -18}s`);
      particle.style.setProperty("--duration", `${Math.random() * 14 + 16}s`);
      particle.style.setProperty("--drift-x", `${(Math.random() - 0.5) * 180}px`);
      fragment.appendChild(particle);
    }

    particles.appendChild(fragment);
  }

  function setHeroGrowth(active) {
    hero?.classList.toggle("growth-active", active);
    particles?.classList.toggle("accelerate", active);
  }

  document.querySelectorAll(".growth-trigger").forEach((trigger) => {
    const isFinalTrigger = Boolean(trigger.closest(".final-cta"));

    trigger.addEventListener("pointerenter", () => {
      if (isFinalTrigger) finalCta?.classList.add("growth-active");
      else setHeroGrowth(true);
    });

    trigger.addEventListener("pointerleave", () => {
      if (isFinalTrigger) finalCta?.classList.remove("growth-active");
      else setHeroGrowth(false);
    });

    trigger.addEventListener("focus", () => {
      if (isFinalTrigger) finalCta?.classList.add("growth-active");
      else setHeroGrowth(true);
    });

    trigger.addEventListener("blur", () => {
      if (isFinalTrigger) finalCta?.classList.remove("growth-active");
      else setHeroGrowth(false);
    });
  });

  function setupTypingPlaceholder(input) {
    if (!input) return;

    const examples = [
      "www.example.com",
      "www.northstarstudio.com",
      "www.cleaningco.co.uk",
      "www.fitnessgrowth.io",
      "www.wholesalehub.com",
      "www.localbrand.co"
    ];

    if (reduceMotion) {
      input.placeholder = examples[0];
      return;
    }

    let exampleIndex = 0;
    let charIndex = 0;
    let deleting = false;

    function tick() {
      const example = examples[exampleIndex];

      if (!input.value) {
        input.placeholder = example.slice(0, charIndex) || " ";
      }

      if (deleting) {
        charIndex -= 1;
      } else {
        charIndex += 1;
      }

      let delay = deleting ? 38 : 72;

      if (!deleting && charIndex > example.length) {
        deleting = true;
        delay = 1050;
      }

      if (deleting && charIndex < 0) {
        deleting = false;
        exampleIndex = (exampleIndex + 1) % examples.length;
        charIndex = 0;
        delay = 260;
      }

      window.setTimeout(tick, delay);
    }

    tick();
  }

  function setupTiltCards() {
    if (reduceMotion) return;

    document.querySelectorAll(".tilt-card").forEach((card) => {
      card.addEventListener("pointermove", (event) => {
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;

        card.style.setProperty("--rx", `${(-y * 8).toFixed(2)}deg`);
        card.style.setProperty("--ry", `${(x * 10).toFixed(2)}deg`);
      });

      card.addEventListener("pointerleave", () => {
        card.style.setProperty("--rx", "0deg");
        card.style.setProperty("--ry", "0deg");
      });
    });
  }

  function setupServiceBackdrop() {
    document.querySelectorAll(".service-showcase").forEach((showcase) => {
      const cards = showcase.querySelectorAll(".service-card[data-service]");

      function setActive(service) {
        if (service) showcase.dataset.activeService = service;
        else delete showcase.dataset.activeService;
      }

      cards.forEach((card) => {
        const service = card.dataset.service;

        card.addEventListener("pointerenter", () => setActive(service));
        card.addEventListener("pointerleave", () => setActive(""));
        card.addEventListener("focus", () => setActive(service));
        card.addEventListener("blur", () => setActive(""));
      });
    });
  }

  function setupProcessSteps() {
    const detailCopy = {
      diagnose: {
        title: "Diagnose the constraint",
        text: "We inspect search visibility, buyer journeys, page performance, offer clarity, and conversion signals to separate real growth constraints from noisy symptoms. The goal is a clear diagnosis your team can trust before anything gets built."
      },
      map: {
        title: "Map the commercial path",
        text: "We turn the diagnosis into a priority map that connects search intent, content depth, page journeys, and offer moments to the commercial outcomes that matter most. You see what should happen first, what can wait, and why."
      },
      build: {
        title: "Build the system",
        text: "We ship the pages, assets, technical fixes, content structures, and testing loops with enough partner context that every change supports the wider growth engine instead of becoming another isolated marketing task."
      },
      compound: {
        title: "Compound what works",
        text: "We read the signal, refine the next move, and turn proven improvements into a repeatable rhythm. The system gets sharper over time, so momentum compounds instead of resetting every quarter."
      }
    };

    document.querySelectorAll(".pipeline").forEach((pipeline) => {
      const buttons = Array.from(pipeline.querySelectorAll(".pipeline-step[data-step]"));
      const detailTitle = pipeline.querySelector("#process-detail-title");
      const detailText = pipeline.querySelector("#process-detail-text");
      if (!buttons.length) return;
      let activeStep = pipeline.dataset.activeStep || buttons[0].dataset.step;

      function renderDetail(step) {
        const content = detailCopy[step] || detailCopy.diagnose;
        if (detailTitle) detailTitle.textContent = content.title;
        if (detailText) detailText.textContent = content.text;
      }

      function setPreview(step) {
        if (step) {
          pipeline.dataset.previewStep = step;
          renderDetail(step);
        } else {
          delete pipeline.dataset.previewStep;
          renderDetail(activeStep);
        }
      }

      function activateStep(step) {
        activeStep = step;
        pipeline.dataset.activeStep = activeStep;

        buttons.forEach((button) => {
          button.setAttribute("aria-pressed", String(button.dataset.step === activeStep));
        });

        renderDetail(activeStep);
      }

      buttons.forEach((button) => {
        const step = button.dataset.step;

        button.addEventListener("click", () => activateStep(step));
        button.addEventListener("pointerenter", () => setPreview(step));
        button.addEventListener("pointerleave", () => setPreview(""));
        button.addEventListener("focus", () => setPreview(step));
        button.addEventListener("blur", () => setPreview(""));
      });

      activateStep(pipeline.dataset.activeStep || buttons[0].dataset.step);
    });
  }

  function setupScrollScaleCards() {
    const cards = Array.from(document.querySelectorAll("[data-scale-scroll]"));
    if (!cards.length || reduceMotion) return;

    const mobileQuery = window.matchMedia("(max-width: 760px)");
    let active = false;
    let ticking = false;

    function update() {
      ticking = false;
      const viewportHeight = window.innerHeight;
      const center = viewportHeight / 2;

      cards.forEach((card) => {
        const rect = card.getBoundingClientRect();
        const cardCenter = rect.top + rect.height / 2;
        const distance = Math.abs(center - cardCenter);
        const maxDistance = center + rect.height / 2;
        const proximity = 1 - Math.min(distance / maxDistance, 1);
        const scale = 0.9 + proximity * 0.1;
        const opacity = 0.68 + proximity * 0.32;
        card.style.transform = `scale(${scale.toFixed(3)})`;
        card.style.opacity = opacity.toFixed(3);
      });
    }

    function requestUpdate() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    }

    function enable() {
      if (active) return;
      active = true;
      update();
      window.addEventListener("scroll", requestUpdate, { passive: true });
      window.addEventListener("resize", requestUpdate);
    }

    function disable() {
      if (!active) return;
      active = false;
      window.removeEventListener("scroll", requestUpdate);
      window.removeEventListener("resize", requestUpdate);
      cards.forEach((card) => {
        card.style.transform = "";
        card.style.opacity = "";
      });
    }

    function syncMode(event) {
      if (event.matches) enable();
      else disable();
    }

    syncMode(mobileQuery);
    mobileQuery.addEventListener("change", syncMode);
  }

  function animateCounter(counter) {
    if (counter.dataset.animated === "true") return;
    counter.dataset.animated = "true";

    const target = Number(counter.dataset.countTo || 0);
    if (reduceMotion) {
      counter.textContent = String(target);
      return;
    }

    const duration = 1100;
    const start = performance.now();

    function tick(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      counter.textContent = String(Math.round(target * eased));

      if (progress < 1) requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
  }

  function setupRevealObserver() {
    const revealItems = document.querySelectorAll(".reveal, .line-draw, .pipeline, .metric-card");

    if (!("IntersectionObserver" in window)) {
      revealItems.forEach((item) => item.classList.add("in-view"));
      document.querySelectorAll(".counter").forEach(animateCounter);
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;

        entry.target.classList.add("in-view");
        entry.target.querySelectorAll?.(".line-draw").forEach((line) => line.classList.add("in-view"));
        entry.target.querySelectorAll?.(".counter").forEach(animateCounter);

        if (entry.target.classList.contains("counter")) {
          animateCounter(entry.target);
        }
      });
    }, {
      threshold: 0.22,
      rootMargin: "0px 0px -8% 0px"
    });

    revealItems.forEach((item) => observer.observe(item));
    document.querySelectorAll(".counter").forEach((counter) => observer.observe(counter));
  }

  // ---------------------------------------------------------------------
  // Lead funnel: tracking hooks, attribution, one dialog system, one lead
  // form component, the enquiry dialog, the audit flow and the story dialog.
  // Everything here is progressive enhancement: every form still posts to
  // Netlify (and lands on thank-you.html) when this script never runs.
  // ---------------------------------------------------------------------

  const SERVICES = {
    "business-systems": {
      topic: "business systems",
      label: "Business systems",
      ask: "Ask about business systems",
      hint: "Tell us which process takes up the most time and which tools are involved.",
      page: "business-systems.html",
      pageLabel: "Business systems"
    },
    crm: {
      topic: "CRM and integrations",
      label: "CRM and integrations",
      ask: "Ask about CRM and integrations",
      hint: "Tell us which tools you use and where enquiries or data get lost between them.",
      page: "crm-integrations.html",
      pageLabel: "CRM and integrations"
    },
    "web-design": {
      topic: "web design",
      label: "Website design",
      ask: "Ask about web design",
      hint: "Tell us what the site needs to do, and what is wrong with the current one if you have one.",
      page: "web-design.html",
      pageLabel: "Web design"
    },
    ecommerce: {
      topic: "ecommerce",
      label: "Ecommerce",
      ask: "Ask about ecommerce",
      hint: "Tell us your platform, roughly how many products you sell, and what is holding sales back.",
      page: "ecommerce-systems.html",
      pageLabel: "Ecommerce systems"
    },
    conversion: {
      topic: "conversion",
      label: "Conversion and landing pages",
      ask: "Ask about conversion",
      hint: "Tell us which page or form is not converting and where its traffic comes from.",
      page: "conversion.html",
      pageLabel: "Conversion and landing pages"
    },
    seo: {
      topic: "SEO",
      label: "SEO and Google rankings",
      ask: "Ask about SEO",
      hint: "Tell us the area you cover, the jobs you want more of, and where you rank now if you know.",
      page: "seo.html",
      pageLabel: "SEO"
    },
    "meta-ads": {
      topic: "Meta Ads",
      label: "Meta Ads",
      ask: "Ask about Meta Ads",
      hint: "Tell us what you sell, your rough monthly ad spend, and what results you get now.",
      page: "meta-ads.html",
      pageLabel: "Meta Ads"
    },
    content: {
      topic: "content marketing",
      label: "Content and blogs",
      ask: "Ask about content",
      hint: "Tell us who you write for and what you have published so far.",
      page: "content.html",
      pageLabel: "Content marketing"
    },
    "it-support": {
      topic: "IT support",
      label: "IT support",
      ask: "Ask about IT support",
      hint: "If a device or system has stopped working, the support request form is the quicker route.",
      page: "business-it-support.html",
      pageLabel: "Business IT support"
    },
    "office-tech": {
      topic: "office tech",
      label: "Office tech: meeting rooms, kiosks, sign-in tablets",
      ask: "Ask about office tech",
      hint: "Tell us what you want set up, where the office is, and what equipment you already have.",
      page: "office-tech-solutions.html",
      pageLabel: "Office tech solutions"
    },
    "meeting-rooms": {
      topic: "meeting room equipment",
      label: "Meeting room equipment installation",
      ask: "Ask about a meeting room",
      hint: "Tell us roughly how big the room is, which meeting platform you use, what is in the room now, and where the office is.",
      page: "meeting-room-equipment-installation.html",
      pageLabel: "Meeting room equipment installation"
    },
    kiosks: {
      topic: "kiosk installation",
      label: "Kiosk installation",
      ask: "Ask about a kiosk",
      hint: "Tell us what the kiosk is for, where in the building it will go, and where the site is.",
      page: "kiosk-installation.html",
      pageLabel: "Kiosk installation"
    },
    "sign-in-tablets": {
      topic: "sign-in tablets",
      label: "Sign-in tablets for reception",
      ask: "Ask about sign-in tablets",
      hint: "Tell us who signs in (visitors, staff or both), any sign-in app you already use, and where the office is.",
      page: "sign-in-tablets.html",
      pageLabel: "Sign-in tablets"
    },
    "it-outsourcing": {
      topic: "office IT outsourcing",
      label: "Office IT outsourcing (ongoing day-to-day IT)",
      ask: "Ask about office IT outsourcing",
      hint: "Tell us roughly how many people and devices you have, and which email and file system you use.",
      page: "office-it-outsourcing.html",
      pageLabel: "Office IT outsourcing"
    },
    "not-sure": {
      topic: "your enquiry",
      label: "Not sure yet",
      ask: "Send us a quick message",
      hint: "Describe the problem in your own words. We will work out where to start.",
      page: "services.html",
      pageLabel: "All services"
    }
  };

  const DEFAULT_HINT = "A few lines is plenty: what you want to improve and what is in the way.";

  // body[data-page] -> service slug, so tracking and forms know the context.
  const PAGE_SERVICE = {
    "business-systems": "business-systems",
    crm: "crm",
    web: "web-design",
    ecommerce: "ecommerce",
    conversion: "conversion",
    seo: "seo",
    "meta-ads": "meta-ads",
    content: "content",
    "it-support": "it-support",
    "office-tech": "office-tech",
    "meeting-rooms": "meeting-rooms",
    kiosks: "kiosks",
    "sign-in-tablets": "sign-in-tablets",
    "it-outsourcing": "it-outsourcing"
  };

  const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"];
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/;
  const AUDIT_DISMISSED_KEY = "jora-audit-popup-dismissed";
  const AUDIT_SUBMITTED_KEY = "jora-audit-submitted";
  const formControllers = new WeakMap();

  function storageGet(area, key) {
    try {
      return window[area].getItem(key);
    } catch (error) {
      return null;
    }
  }

  function storageSet(area, key, value) {
    try {
      window[area].setItem(key, value);
    } catch (error) {
      // Storage is a convenience only; the funnel works without it.
    }
  }

  function readJSON(area, key) {
    try {
      return JSON.parse(storageGet(area, key) || "null");
    } catch (error) {
      return null;
    }
  }

  function pageService() {
    return PAGE_SERVICE[document.body?.dataset?.page] || "";
  }

  function serviceFromHref(href) {
    if (!href) return "";
    try {
      return new URL(href, window.location.href).searchParams.get("service") || "";
    } catch (error) {
      return "";
    }
  }

  // ---- Tracking hooks (consent-neutral: no third-party calls) ----------

  function track(name, detail) {
    const payload = Object.assign({ service: pageService(), proof_id: "", source_page: window.location.pathname }, detail || {});
    try {
      window.dispatchEvent(new CustomEvent(`jora:${name}`, { detail: payload }));
    } catch (error) {
      // CustomEvent is universally supported; this guard only keeps old engines quiet.
    }
    if (window.dataLayer && typeof window.dataLayer.push === "function") {
      window.dataLayer.push(Object.assign({ event: `jora_${name}` }, payload));
    }
  }

  // ---- Attribution: remember UTM params, external referrer, last CTA ----

  function setupAttribution() {
    const params = new URLSearchParams(window.location.search);
    const stored = readJSON("sessionStorage", "jora-attribution") || {};

    UTM_KEYS.forEach((key) => {
      const value = params.get(key);
      if (value) stored[key] = value.slice(0, 200);
    });

    if (!stored.referrer && document.referrer) {
      try {
        if (new URL(document.referrer).origin !== window.location.origin) stored.referrer = document.referrer.slice(0, 300);
      } catch (error) {
        // Ignore malformed referrers.
      }
    }

    if (!stored.landing_page) stored.landing_page = window.location.pathname;
    storageSet("sessionStorage", "jora-attribution", JSON.stringify(stored));
  }

  function ctaContext(element) {
    const proofHost = element.closest("[data-proof-id]");
    let ctaId = element.dataset.cta || "";
    if (!ctaId && element.classList.contains("nav-cta")) ctaId = "nav-cta";
    if (!ctaId && element.hasAttribute("data-audit-open")) ctaId = "audit-open";
    return {
      cta_id: ctaId,
      proof_id: element.dataset.proofId || proofHost?.dataset.proofId || "",
      service: element.dataset.enquiry || serviceFromHref(element.getAttribute("href")) || pageService()
    };
  }

  function setupCtaTracking() {
    document.addEventListener("click", (event) => {
      const element = event.target.closest?.("[data-cta], [data-enquiry], .nav-cta, [data-audit-open]");
      if (!element) return;
      const context = ctaContext(element);
      storageSet("sessionStorage", "jora-cta", JSON.stringify(Object.assign({ page: window.location.pathname }, context)));
      track("cta_click", Object.assign({ href: element.getAttribute("href") || "" }, context));
    }, true);
  }

  // ---- Dialog system (native <dialog>, small fallback) -----------------

  const supportsDialog = typeof window.HTMLDialogElement === "function"
    && typeof document.createElement("dialog").showModal === "function";

  function dialogFocusables(dialog) {
    return Array.from(dialog.querySelectorAll(FOCUSABLE))
      .filter((element) => !element.closest("[hidden], .form-honeypot") && element.getAttribute("tabindex") !== "-1" && element.getClientRects().length);
  }

  function syncScrollLock() {
    const root = document.documentElement;
    const anyOpen = Boolean(document.querySelector("dialog[open]"));
    if (anyOpen && !root.classList.contains("dialog-open")) {
      root.classList.toggle("has-scrollbar", window.innerWidth - root.clientWidth > 0);
    }
    root.classList.toggle("dialog-open", anyOpen);
    if (!anyOpen) root.classList.remove("has-scrollbar");
  }

  function openDialog(dialog, opener) {
    if (!dialog || dialog.open) return;
    dialog.joraOpener = opener || document.activeElement;

    if (supportsDialog) {
      dialog.showModal();
    } else {
      dialog.setAttribute("open", "");
      dialog.classList.add("is-fallback");
    }
    syncScrollLock();

    const preferred = dialog.querySelector("[data-initial-focus]:not([hidden])");
    const target = preferred && preferred.getClientRects().length ? preferred : dialogFocusables(dialog).find((el) => !el.matches("[data-dialog-close]")) || dialogFocusables(dialog)[0];
    window.requestAnimationFrame(() => target?.focus({ preventScroll: true }));
  }

  function closeDialog(dialog, reason) {
    if (!dialog || !dialog.open) return;
    if (supportsDialog) dialog.close(reason || "close");
    else {
      dialog.removeAttribute("open");
      dialog.classList.remove("is-fallback");
    }
    syncScrollLock();
    dialog.dispatchEvent(new CustomEvent("jora:dialog-closed", { detail: { reason: reason || "close" } }));
    const opener = dialog.joraOpener;
    if (opener && document.contains(opener) && opener.getClientRects().length) opener.focus({ preventScroll: true });
    dialog.joraOpener = null;
  }

  function initDialog(dialog) {
    if (dialog.dataset.dialogReady) return;
    dialog.dataset.dialogReady = "true";

    // Escape: native dialogs fire "cancel"; route it through closeDialog so
    // focus return and scroll unlock always happen.
    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      closeDialog(dialog, "escape");
    });

    // Backdrop click: the panel fills the dialog box, so a click whose
    // target is the <dialog> itself landed on the ::backdrop.
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) closeDialog(dialog, "backdrop");
      if (event.target.closest("[data-dialog-close]")) closeDialog(dialog, "button");
    });

    dialog.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !supportsDialog) {
        event.preventDefault();
        closeDialog(dialog, "escape");
        return;
      }
      if (event.key !== "Tab") return;
      const items = dialogFocusables(dialog);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    });

    // Native close (form method=dialog etc.) still unlocks scroll.
    dialog.addEventListener("close", syncScrollLock);
  }

  // ---- Lead form component ---------------------------------------------

  function normaliseUrl(value) {
    const raw = String(value || "").trim().replace(/\s+/g, "");
    if (!raw) return "";
    const candidate = /^https?:\/\//i.test(raw) ? raw : `https://${raw.replace(/^\/+/, "")}`;
    try {
      const parsed = new URL(candidate);
      if (!/^([a-z0-9-]+\.)+[a-z0-9-]{2,}$/i.test(parsed.hostname)) return null;
      const bare = parsed.pathname === "/" && !parsed.search && !parsed.hash;
      return bare ? `${parsed.protocol}//${parsed.host}` : parsed.href;
    } catch (error) {
      return null;
    }
  }

  function hostOf(url) {
    try {
      return new URL(url).hostname;
    } catch (error) {
      return url;
    }
  }

  function fieldError(field) {
    const value = field.value.trim();
    if (field.required && !value) return field.dataset.errorRequired || "Please fill in this field.";
    if (!value) return "";
    if (field.type === "email" && !EMAIL_RE.test(value)) return field.dataset.errorFormat || "Enter an email address like name@company.co.uk.";
    if (field.dataset.validate === "url" && normaliseUrl(value) === null) return field.dataset.errorFormat || "Enter a web address like example.co.uk.";
    if (field.type === "tel" && (/[^\d\s+().-]/.test(value) || value.replace(/\D/g, "").length < 7)) {
      return field.dataset.errorFormat || "Enter a phone number using digits, spaces and + only.";
    }
    return "";
  }

  function errorElementFor(field) {
    const id = `${field.id || field.name}-error`;
    let error = document.getElementById(id);
    if (!error) {
      error = document.createElement("p");
      error.className = "field-error";
      error.id = id;
      error.hidden = true;
      field.insertAdjacentElement("afterend", error);
    }
    const describedBy = (field.getAttribute("aria-describedby") || "").split(/\s+/).filter(Boolean);
    if (!describedBy.includes(id)) field.setAttribute("aria-describedby", describedBy.concat(id).join(" "));
    return error;
  }

  function showFieldError(field, message) {
    const error = errorElementFor(field);
    error.textContent = message;
    error.hidden = !message;
    field.closest(".field")?.classList.toggle("has-error", Boolean(message));
    if (message) field.setAttribute("aria-invalid", "true");
    else field.removeAttribute("aria-invalid");
  }

  function setHidden(form, name, value) {
    const input = form.querySelector(`input[type="hidden"][name="${name}"]`);
    if (input) input.value = value || "";
  }

  function fillContext(form) {
    const params = new URLSearchParams(window.location.search);
    const attribution = readJSON("sessionStorage", "jora-attribution") || {};
    const lastCta = readJSON("sessionStorage", "jora-cta") || {};
    const chosenService = form.querySelector('[name="service"]')?.value || "";

    setHidden(form, "source_page", window.location.pathname);
    setHidden(form, "service_interest", chosenService || form.dataset.service || params.get("service") || lastCta.service || pageService());
    setHidden(form, "cta_id", form.dataset.ctaId || params.get("from") || lastCta.cta_id || "");
    setHidden(form, "proof_id", form.dataset.proofId || params.get("proof") || lastCta.proof_id || "");
    UTM_KEYS.forEach((key) => setHidden(form, key, params.get(key) || attribution[key] || ""));
    setHidden(form, "referrer", attribution.referrer || document.referrer || "");
  }

  function initLeadForm(form) {
    if (formControllers.has(form)) return formControllers.get(form);

    const kind = form.dataset.joraForm;
    const body = form.querySelector("[data-form-body]") || form;
    const success = form.querySelector("[data-form-success]");
    const failure = form.querySelector("[data-form-failure]");
    const summary = form.querySelector("[data-form-summary]");
    const status = form.querySelector("[data-form-status]");
    const submit = form.querySelector('[type="submit"]');
    const submitLabel = submit?.querySelector("[data-btn-label]");
    const idleLabel = submitLabel?.textContent || "";
    const steps = Array.from(form.querySelectorAll("[data-form-step]"));
    const progress = form.closest("dialog, section, main")?.querySelector(`[data-form-progress="${form.getAttribute("name")}"]`) || form.querySelector("[data-form-progress]");
    const honeypot = form.querySelector('[name="bot-field"]');
    const dirty = new WeakSet();
    const live = new WeakSet();
    let stepIndex = 0;
    let started = false;
    let sending = false;
    let attempted = false;

    const fields = () => Array.from(form.querySelectorAll("input, select, textarea"))
      .filter((field) => field.name && field.type !== "hidden" && field.name !== "bot-field");
    const stepFields = (index) => (steps.length ? Array.from(steps[index].querySelectorAll("input, select, textarea")) : fields())
      .filter((field) => field.name && field.type !== "hidden" && field.name !== "bot-field");

    form.noValidate = true;
    fields().forEach(errorElementFor);
    form.classList.add("is-enhanced");

    function validate(field, show) {
      const message = fieldError(field);
      if (show) showFieldError(field, message);
      return message;
    }

    function clearSummary() {
      if (!summary) return;
      summary.hidden = true;
      summary.innerHTML = "";
    }

    function showSummary(invalid) {
      if (!summary) return;
      const count = invalid.length;
      summary.innerHTML = "";
      const heading = document.createElement("p");
      heading.textContent = count === 1 ? "One thing needs fixing before we can send this:" : `${count} things need fixing before we can send this:`;
      const list = document.createElement("ul");
      invalid.forEach(({ field, message }) => {
        const item = document.createElement("li");
        const link = document.createElement("a");
        link.href = `#${field.id}`;
        link.textContent = message;
        link.addEventListener("click", (event) => {
          event.preventDefault();
          field.focus();
        });
        item.appendChild(link);
        list.appendChild(item);
      });
      summary.append(heading, list);
      summary.hidden = false;
    }

    function showStep(index, focus) {
      if (!steps.length) return;
      stepIndex = Math.max(0, Math.min(index, steps.length - 1));
      steps.forEach((step, i) => {
        step.hidden = i !== stepIndex;
      });
      if (progress) {
        progress.hidden = false;
        const label = progress.querySelector("[data-progress-label]");
        const bar = progress.querySelector("[data-progress-bar]");
        if (label) label.textContent = `Step ${stepIndex + 1} of ${steps.length}`;
        if (bar) bar.style.setProperty("--progress", `${((stepIndex + 1) / steps.length) * 100}%`);
        progress.querySelectorAll("[data-progress-dot]").forEach((dot, i) => dot.classList.toggle("is-done", i <= stepIndex));
      }
      clearSummary();
      form.dispatchEvent(new CustomEvent("jora:step", { detail: { index: stepIndex } }));
      if (focus) {
        const before = document.activeElement;
        window.requestAnimationFrame(() => {
          // Respect the user if focus already moved on during this frame.
          const now = document.activeElement;
          if (now !== before && now !== document.body && steps[stepIndex].contains(now)) return;
          const target = stepFields(stepIndex).find((field) => !field.value.trim()) || stepFields(stepIndex)[0];
          target?.focus();
        });
      }
    }

    function checkFields(list) {
      return list.map((field) => ({ field, message: validate(field, true) })).filter((entry) => entry.message);
    }

    function fail(invalid) {
      invalid.forEach(({ field }) => live.add(field));
      showSummary(invalid);
      invalid[0].field.focus();
      track("form_error", { form: kind, reason: "validation", fields: invalid.map(({ field }) => field.name).join(",") });
    }

    function setBusy(busy) {
      sending = busy;
      form.setAttribute("aria-busy", String(busy));
      form.classList.toggle("is-sending", busy);
      if (submit) {
        submit.disabled = busy;
        submit.setAttribute("aria-disabled", String(busy));
      }
      if (submitLabel) submitLabel.textContent = busy ? (submit.dataset.busyLabel || "Sending...") : idleLabel;
      if (status) status.textContent = busy ? "Sending..." : "";
    }

    function fillSummaryValues(target) {
      const service = form.querySelector('[name="service"]')?.value || form.dataset.service || "";
      const meta = SERVICES[service];
      const email = form.querySelector('[name="email"]')?.value.trim() || "";
      const website = normaliseUrl(form.querySelector('[name="website"]')?.value || "") || "";
      target.querySelectorAll("[data-success-email]").forEach((el) => { el.textContent = email || "your email address"; });
      target.querySelectorAll("[data-success-website]").forEach((el) => { el.textContent = website ? hostOf(website) : "your website"; });
      target.querySelectorAll("[data-success-service]").forEach((el) => { el.textContent = meta ? meta.topic : "your enquiry"; });
      target.querySelectorAll("[data-success-service-link]").forEach((el) => {
        if (!meta || service === "not-sure" || document.body.dataset.page === PAGE_SERVICE_PAGE[service]) {
          el.hidden = true;
          return;
        }
        el.hidden = false;
        const base = el.getAttribute("data-base") || "";
        el.setAttribute("href", `${base}${meta.page}`);
        el.textContent = `Read more about ${meta.topic}`;
      });
    }

    function rememberSubmission() {
      const service = form.querySelector('[name="service"]')?.value || form.dataset.service || "";
      storageSet("sessionStorage", "jora-last-submission", JSON.stringify({
        form: kind,
        service,
        email: form.querySelector('[name="email"]')?.value.trim() || ""
      }));
    }

    function showSuccess() {
      body.hidden = true;
      if (progress) progress.hidden = true;
      if (failure) failure.hidden = true;
      clearSummary();
      if (success) {
        fillSummaryValues(success);
        success.hidden = false;
        success.focus({ preventScroll: false });
      }
      form.dispatchEvent(new CustomEvent("jora:form-success", { bubbles: true }));
    }

    function showFailure(reason) {
      if (!failure) return;
      failure.hidden = false;
      track("form_error", { form: kind, reason, service: form.querySelector('[name="service"]')?.value || form.dataset.service || pageService() });
      window.requestAnimationFrame(() => failure.querySelector("[data-retry]")?.focus());
    }

    async function send() {
      if (failure) failure.hidden = true;
      fillContext(form);
      setBusy(true);

      const controller = "AbortController" in window ? new AbortController() : null;
      const timer = window.setTimeout(() => controller?.abort(), 15000);
      let reason = "";

      try {
        const response = await window.fetch(form.dataset.endpoint || "/", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams(new FormData(form)).toString(),
          signal: controller?.signal
        });
        if (!response.ok) reason = `server-${response.status}`;
      } catch (error) {
        reason = error?.name === "AbortError" ? "timeout" : "network";
      } finally {
        window.clearTimeout(timer);
      }

      setBusy(false);

      if (reason) {
        showFailure(reason);
        return;
      }

      rememberSubmission();
      track("form_submit", {
        form: kind,
        service: form.querySelector('[name="service"]')?.value || form.dataset.service || pageService(),
        proof_id: form.querySelector('[name="proof_id"]')?.value || "",
        cta_id: form.querySelector('[name="cta_id"]')?.value || ""
      });
      showSuccess();
    }

    function handleSubmit(event) {
      event.preventDefault();
      if (sending) return;
      attempted = true;

      // Enter inside an earlier step moves forward instead of submitting.
      if (steps.length && stepIndex < steps.length - 1) {
        const invalid = checkFields(stepFields(stepIndex));
        if (invalid.length) return fail(invalid);
        showStep(stepIndex + 1, true);
        return;
      }

      const invalid = checkFields(fields());
      if (invalid.length) {
        if (steps.length) {
          const firstStep = steps.findIndex((step) => step.contains(invalid[0].field));
          if (firstStep !== stepIndex) showStep(firstStep, false);
        }
        return fail(invalid);
      }

      clearSummary();

      // Honeypot: a bot filled the hidden field. Pretend it worked.
      if (honeypot && honeypot.value) {
        showSuccess();
        return;
      }

      send();
    }

    form.addEventListener("submit", handleSubmit);

    form.addEventListener("input", (event) => {
      const field = event.target;
      if (!started && field.name !== "bot-field") {
        started = true;
        track("form_start", { form: kind, service: form.querySelector('[name="service"]')?.value || form.dataset.service || pageService() });
      }
      dirty.add(field);
      if (live.has(field)) {
        validate(field, true);
        if (summary && !summary.hidden && !fields().some((f) => f.getAttribute("aria-invalid") === "true")) clearSummary();
      }
    });

    form.addEventListener("change", (event) => {
      const field = event.target;
      if (field.tagName === "SELECT" && (live.has(field) || attempted)) validate(field, true);
    });

    form.addEventListener("focusout", (event) => {
      const field = event.target;
      if (!field.name || field.type === "hidden" || field.name === "bot-field") return;
      if (field.dataset.validate === "url") {
        const normal = normaliseUrl(field.value);
        if (normal) field.value = normal;
      }
      if (dirty.has(field) || attempted || live.has(field)) {
        if (validate(field, true)) live.add(field);
      }
    });

    form.querySelectorAll("[data-step-next]").forEach((button) => {
      button.hidden = false;
      button.addEventListener("click", () => {
        const invalid = checkFields(stepFields(stepIndex));
        if (invalid.length) return fail(invalid);
        showStep(stepIndex + 1, true);
      });
    });

    form.querySelectorAll("[data-step-back]").forEach((button) => {
      button.hidden = false;
      button.addEventListener("click", () => showStep(stepIndex - 1, true));
    });

    failure?.querySelector("[data-retry]")?.addEventListener("click", () => {
      if (typeof form.requestSubmit === "function") form.requestSubmit();
      else form.dispatchEvent(new Event("submit", { cancelable: true }));
    });

    failure?.querySelector("[data-native-submit]")?.addEventListener("click", () => {
      fillContext(form);
      rememberSubmission();
      HTMLFormElement.prototype.submit.call(form);
    });

    if (steps.length) showStep(0, false);

    const controller = {
      form,
      showStep,
      get step() { return stepIndex; },
      reset() {
        form.reset();
        fields().forEach((field) => showFieldError(field, ""));
        clearSummary();
        body.hidden = false;
        if (success) success.hidden = true;
        if (failure) failure.hidden = true;
        attempted = false;
        started = false;
        if (steps.length) showStep(0, false);
      },
      isDone() { return success ? !success.hidden : false; }
    };
    formControllers.set(form, controller);
    return controller;
  }

  // service slug -> body[data-page], to hide "read more" links on the page you're already on.
  const PAGE_SERVICE_PAGE = Object.keys(PAGE_SERVICE).reduce((acc, page) => {
    acc[PAGE_SERVICE[page]] = page;
    return acc;
  }, {});

  function applyServiceHint(form, service) {
    const meta = SERVICES[service];
    const hint = form.querySelector("[data-service-hint]");
    if (hint) hint.textContent = meta ? meta.hint : DEFAULT_HINT;
    form.querySelectorAll("[data-support-nudge]").forEach((nudge) => {
      nudge.hidden = service !== "it-support";
    });
  }

  function setupContactServiceField(form) {
    const select = form.querySelector('select[name="service"]');
    if (!select) return;
    const params = new URLSearchParams(window.location.search);
    const requested = params.get("service");
    if (requested && Array.from(select.options).some((option) => option.value === requested)) select.value = requested;
    applyServiceHint(form, select.value);
    select.addEventListener("change", () => applyServiceHint(form, select.value));
  }

  // ---- Enquiry dialog ---------------------------------------------------

  function setupEnquiryDialog() {
    const dialog = document.getElementById("enquiryDialog");
    if (!dialog) return;
    initDialog(dialog);
    const form = dialog.querySelector("form[data-jora-form]");
    const controller = initLeadForm(form);
    const title = dialog.querySelector("[data-enquiry-title]");
    const serviceInput = form.querySelector('input[name="service"]');
    const fullFormLink = dialog.querySelector("[data-enquiry-full-form]");
    const fullFormBase = fullFormLink?.getAttribute("href") || "contact.html";

    function open(trigger) {
      const service = SERVICES[trigger.dataset.enquiry] ? trigger.dataset.enquiry : "not-sure";
      const meta = SERVICES[service];
      if (controller.isDone()) controller.reset();
      if (title) title.textContent = meta.ask;
      if (serviceInput) serviceInput.value = service;
      form.dataset.service = service;
      form.dataset.ctaId = trigger.dataset.cta || "enquiry";
      form.dataset.proofId = trigger.dataset.proofId || trigger.closest("[data-proof-id]")?.dataset.proofId || "";
      applyServiceHint(form, service);
      if (fullFormLink) {
        const url = new URL(fullFormBase, window.location.href);
        url.searchParams.set("service", service);
        url.searchParams.set("from", `${document.body.dataset.page || "page"}-${form.dataset.ctaId}`);
        fullFormLink.setAttribute("href", `${fullFormBase.split("?")[0]}?${url.searchParams.toString()}`);
      }
      openDialog(dialog, trigger);
      track("modal_open", { modal: "enquiry", service, proof_id: form.dataset.proofId, cta_id: form.dataset.ctaId });
    }

    document.addEventListener("click", (event) => {
      const trigger = event.target.closest?.("[data-enquiry]");
      if (!trigger || event.defaultPrevented) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button > 0) return;
      event.preventDefault();
      open(trigger);
    });
  }

  // ---- Growth quiz dialog (header / drawer / footer CTA) ----------------
  // Same five questions and six stages as jora_business_lead_funnel.html.
  // The first "No" fixes the stage and jumps to the result + contact step.

  const QUIZ_STAGES = [
    { name: "Idea / Pre-launch", label: "Validate the problem", text: "You are still shaping the offer, testing the problem, or preparing the first route to market.", focus: ["Validate demand", "Clarify the offer", "Talk to target buyers"] },
    { name: "Early traction", label: "Prove repeatable demand", text: "You have some customers, but the offer, message, or acquisition path is not repeatable yet.", focus: ["Sharpen messaging", "Improve first conversions", "Build simple follow-up"] },
    { name: "Growth", label: "Make growth predictable", text: "There is demand, but revenue depends too much on inconsistent channels, manual effort, or weak tracking.", focus: ["Improve conversion", "Track lead quality", "Reduce wasted activity"] },
    { name: "Scaling", label: "Increase controlled volume", text: "Growth is working, but the team, process, channels, or unit economics are starting to limit scale.", focus: ["Expand channels", "Protect unit economics", "Build capacity"] },
    { name: "Optimising", label: "Compound efficiency", text: "The business is scaling well and now needs better leverage, attribution, retention, and profitability.", focus: ["Automate the funnel", "Improve LTV", "Compound authority"] },
    { name: "Leading", label: "Extend category advantage", text: "You have a strong, scalable business and the priority is extending market position without losing quality.", focus: ["Build leadership", "Innovate carefully", "Invest in long-term value"] }
  ];
  // Stage assigned when the answer to that question is "No".
  const QUIZ_QUESTIONS = [
    { id: "selling", noStage: 0 },
    { id: "customers", noStage: 1 },
    { id: "repeatable", noStage: 2 },
    { id: "systems", noStage: 3 },
    { id: "profit", noStage: 4 }
  ];

  function setupReviewQuiz() {
    const dialog = document.getElementById("reviewDialog");
    if (!dialog) return;
    initDialog(dialog);
    const form = dialog.querySelector("form[data-jora-form]");
    const controller = initLeadForm(form);
    const steps = Array.from(form.querySelectorAll("[data-form-step]"));
    const resultIndex = QUIZ_QUESTIONS.length;
    const progress = form.querySelector("[data-form-progress]");
    const stageInput = form.querySelector('[name="stage"]');
    const stageNameInput = form.querySelector('[name="stage_name"]');
    const answersInput = form.querySelector('[name="quiz_answers"]');
    let answers = {};
    let path = [];

    function stageFor() {
      const missed = QUIZ_QUESTIONS.find((q) => answers[q.id] === "no");
      return missed ? missed.noStage : QUIZ_STAGES.length - 1;
    }

    function renderResult() {
      const index = stageFor();
      const stage = QUIZ_STAGES[index];
      const result = form.querySelector("[data-quiz-result]");
      result.querySelector("[data-quiz-stage]").textContent = `Stage ${index} \u00b7 ${stage.name}`;
      result.querySelector("[data-quiz-label]").textContent = stage.label;
      result.querySelector("[data-quiz-text]").textContent = stage.text;
      const list = result.querySelector("[data-quiz-focus]");
      list.innerHTML = "";
      stage.focus.forEach((item) => {
        const li = document.createElement("li");
        li.textContent = item;
        list.appendChild(li);
      });
      stageInput.value = String(index);
      stageNameInput.value = `${stage.name}: ${stage.label}`;
      const answered = [];
      for (const q of QUIZ_QUESTIONS) {
        if (!answers[q.id]) break;
        answered.push(`${q.id}:${answers[q.id]}`);
        if (answers[q.id] === "no") break;
      }
      answersInput.value = answered.join(",");
    }

    function go(index) {
      controller.showStep(index, true);
      if (index < resultIndex) {
        window.requestAnimationFrame(() => steps[index].querySelector("[data-quiz-answer]")?.focus({ preventScroll: true }));
      }
    }

    function resetQuiz() {
      controller.reset();
      answers = {};
      path = [];
      form.querySelectorAll("[data-quiz-answer]").forEach((button) => button.setAttribute("aria-pressed", "false"));
    }

    form.addEventListener("jora:step", (event) => {
      const index = event.detail.index;
      const label = progress?.querySelector("[data-progress-label]");
      const bar = progress?.querySelector("[data-progress-bar]");
      if (label) label.textContent = index < resultIndex ? `Question ${index + 1} of ${resultIndex}` : "Last step";
      if (bar) bar.style.setProperty("--progress", `${index < resultIndex ? ((index + 1) / (resultIndex + 1)) * 100 : 100}%`);
    });

    controller.showStep(0, false);

    form.addEventListener("click", (event) => {
      const answer = event.target.closest?.("[data-quiz-answer]");
      if (answer) {
        const step = answer.closest("[data-quiz-q]");
        const id = step.dataset.quizQ;
        const index = steps.indexOf(step);
        answers[id] = answer.dataset.quizAnswer;
        step.querySelectorAll("[data-quiz-answer]").forEach((button) => button.setAttribute("aria-pressed", String(button === answer)));
        track("quiz_answer", { question: id, answer: answers[id] });
        path.push(index);
        const last = index === resultIndex - 1;
        const next = answers[id] === "no" || last ? resultIndex : index + 1;
        if (next === resultIndex) renderResult();
        go(next);
        return;
      }
      if (event.target.closest?.("[data-quiz-back]")) {
        go(path.length ? path.pop() : 0);
      }
    });

    form.addEventListener("jora:form-success", () => {
      track("quiz_complete", { stage: stageInput.value });
    });

    document.addEventListener("click", (event) => {
      const trigger = event.target.closest?.("[data-review-open]");
      if (!trigger || event.defaultPrevented) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button > 0) return;
      event.preventDefault();
      document.querySelector(".mobile-drawer-shell:not([hidden]) .mobile-drawer-overlay")?.click();
      if (controller.isDone()) resetQuiz();
      form.dataset.ctaId = trigger.dataset.cta || "review";
      openDialog(dialog, trigger);
      track("modal_open", { modal: "review", cta_id: form.dataset.ctaId });
    });
  }

  // ---- Audit flow: corner teaser + 2-step dialog ------------------------

  function isAuditSuppressed() {
    return storageGet("sessionStorage", AUDIT_DISMISSED_KEY) === "true" || storageGet("localStorage", AUDIT_SUBMITTED_KEY) === "true";
  }

  function auditExcludedPage() {
    const page = document.body?.dataset?.page || "";
    const path = window.location.pathname;
    return ["contact", "thank-you", "tech-review", "support", "tools"].includes(page)
      || /\/(tools|support)\//.test(path)
      || /(contact|thank-you|business-tech-review)(\.html)?$/.test(path);
  }

  function setupAudit() {
    const teaser = document.querySelector("[data-audit-popup]");
    const teaserForm = teaser?.querySelector("[data-audit-url-form]");
    const teaserInput = teaser?.querySelector("[data-audit-url-input]");
    const dialog = document.querySelector("dialog#auditModal");

    setupTypingPlaceholder(teaserInput);
    if (!dialog) return;

    initDialog(dialog);
    const form = dialog.querySelector("form[data-jora-form]");
    const controller = initLeadForm(form);
    const websiteInput = form.querySelector('[name="website"]');
    const websiteLabel = dialog.querySelector("[data-audit-website]");
    const loadedAt = Date.now();

    form.addEventListener("jora:step", () => {
      const normal = normaliseUrl(websiteInput.value);
      if (websiteLabel) websiteLabel.textContent = normal ? hostOf(normal) : "your website";
    });

    function hideTeaser() {
      if (!teaser) return;
      teaser.classList.remove("is-visible");
      teaser.hidden = true;
    }

    function dismiss() {
      storageSet("sessionStorage", AUDIT_DISMISSED_KEY, "true");
      hideTeaser();
    }

    function open(website, trigger) {
      if (controller.isDone()) controller.reset();
      const normal = normaliseUrl(website);
      if (normal) websiteInput.value = normal;
      hideTeaser();
      controller.showStep(normal ? 1 : 0, false);
      openDialog(dialog, trigger);
      track("modal_open", { modal: "audit", service: "seo", cta_id: trigger?.dataset?.cta || "audit" });
    }

    form.addEventListener("jora:form-success", () => {
      storageSet("localStorage", AUDIT_SUBMITTED_KEY, "true");
      storageSet("sessionStorage", AUDIT_DISMISSED_KEY, "true");
    });

    // Closing the dialog without sending counts as a dismissal: the teaser
    // never comes back in this session.
    dialog.addEventListener("jora:dialog-closed", () => {
      dismiss();
      setHeroGrowth(false);
    });

    document.querySelectorAll("[data-audit-open]").forEach((trigger) => {
      trigger.addEventListener("click", () => open("", trigger));
      if (trigger.classList.contains("hero-visual-trigger")) {
        trigger.addEventListener("pointerenter", () => setHeroGrowth(true));
        trigger.addEventListener("pointerleave", () => setHeroGrowth(false));
        trigger.addEventListener("focus", () => setHeroGrowth(true));
        trigger.addEventListener("blur", () => setHeroGrowth(false));
      }
    });

    teaserForm?.addEventListener("submit", (event) => {
      event.preventDefault();
      const message = fieldError(teaserInput) || (!teaserInput.value.trim() ? teaserInput.dataset.errorRequired : "");
      showFieldError(teaserInput, message);
      if (message) {
        teaserInput.focus();
        return;
      }
      open(teaserInput.value, teaserInput);
    });
    teaserInput?.addEventListener("input", () => {
      if (teaserInput.getAttribute("aria-invalid") === "true") showFieldError(teaserInput, fieldError(teaserInput));
    });

    teaser?.querySelector("[data-audit-popup-close]")?.addEventListener("click", dismiss);

    // ---- Auto-show rules for the teaser (never the blocking dialog) ----
    if (!teaser || auditExcludedPage()) return;

    let shown = false;
    let maxScroll = 0;
    const desktopQuery = window.matchMedia("(min-width: 961px) and (pointer: fine)");

    function blocked() {
      const active = document.activeElement;
      return shown
        || isAuditSuppressed()
        || Boolean(document.querySelector("dialog[open]"))
        || document.body.classList.contains("no-scroll")
        || Boolean(active && active.matches?.("input, select, textarea, [contenteditable]"))
        || Date.now() - loadedAt < 10000;
    }

    function showTeaser(trigger) {
      if (blocked()) return;
      shown = true;
      teaser.hidden = false;
      window.requestAnimationFrame(() => teaser.classList.add("is-visible"));
      track("modal_open", { modal: "audit-teaser", service: "seo", trigger });
      cleanup();
    }

    function onMouseOut(event) {
      if (!desktopQuery.matches) return;
      if (event.relatedTarget || event.clientY > 8) return;
      showTeaser("exit-intent");
    }

    function onScroll() {
      const doc = document.documentElement;
      const scrollable = Math.max(1, doc.scrollHeight - window.innerHeight);
      maxScroll = Math.max(maxScroll, window.scrollY / scrollable);
      checkMobile();
    }

    function checkMobile() {
      if (desktopQuery.matches) return;
      if (Date.now() - loadedAt >= 45000 && maxScroll >= 0.5) showTeaser("time-and-scroll");
    }

    const mobileTimer = window.setTimeout(checkMobile, 45000);
    document.addEventListener("mouseout", onMouseOut);
    window.addEventListener("scroll", onScroll, { passive: true });

    function cleanup() {
      window.clearTimeout(mobileTimer);
      document.removeEventListener("mouseout", onMouseOut);
      window.removeEventListener("scroll", onScroll);
    }

    // Test hook: lets the QA suite shorten the timers without touching rules.
    window.__joraAuditRules = { blocked, showTeaser, excluded: auditExcludedPage, suppressed: isAuditSuppressed };
  }

  // ---- Story dialog (about page) -----------------------------------------

  function setupStoryDialog() {
    const dialog = document.querySelector("dialog#storyModal");
    if (!dialog) return;
    initDialog(dialog);
    const name = dialog.querySelector("#modalName");
    const role = dialog.querySelector("#modalRole");
    const quote = dialog.querySelector("#modalQuote");
    const initial = dialog.querySelector("[data-story-initial]");

    document.querySelectorAll(".story").forEach((button) => {
      button.addEventListener("click", () => {
        name.textContent = button.dataset.name || "Partner";
        role.textContent = button.dataset.role || "";
        quote.textContent = button.dataset.quote || "";
        if (initial) initial.textContent = (button.dataset.name || "J").charAt(0);
        openDialog(dialog, button);
        track("modal_open", { modal: "story", service: "", cta_id: `story-${(button.dataset.name || "").toLowerCase()}` });
      });
    });
  }

  // ---- Thank-you page: personalise when we know what was sent ----------

  function setupThankYou() {
    if (document.body?.dataset?.page !== "thank-you") return;
    const last = readJSON("sessionStorage", "jora-last-submission");
    if (!last) return;
    const meta = SERVICES[last.service];
    const intro = document.querySelector("[data-ty-intro]");
    if (intro && meta && last.service !== "not-sure") intro.textContent = `Your message about ${meta.topic} is with Josh and Rahul.`;
    if (intro && last.form === "audit") intro.textContent = "Your audit request is with Josh and Rahul. They will look at the site before they reply.";
    if (intro && last.form === "support") intro.textContent = "Your support request is with us. Nothing is booked or charged until scope and price are agreed.";
    const link = document.querySelector("[data-ty-service-link]");
    if (link && meta && last.service !== "not-sure") {
      link.setAttribute("href", meta.page);
      link.querySelector("[data-ty-service-label]").textContent = meta.pageLabel;
      link.closest("li").hidden = false;
    }
  }

  function setupFunnel() {
    setupAttribution();
    setupCtaTracking();
    document.querySelectorAll("form[data-jora-form]").forEach((form) => {
      if (form.closest("dialog")) return;
      initLeadForm(form);
      setupContactServiceField(form);
    });
    setupEnquiryDialog();
    setupReviewQuiz();
    setupAudit();
    setupStoryDialog();
    setupThankYou();
  }

  setupMobileNavigation();
  setupNavDropdowns();
  setupActiveNav();
  setupTheme();
  createParticles();
  setupTiltCards();
  setupServiceBackdrop();
  setupProcessSteps();
  setupScrollScaleCards();
  setupRevealObserver();
  setupFunnel();
})();
