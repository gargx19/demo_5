const qs = (selector, scope = document) => scope.querySelector(selector);
const qsa = (selector, scope = document) => [...scope.querySelectorAll(selector)];

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function easeOutCubic(value) {
  return 1 - Math.pow(1 - value, 3);
}

function sectionProgress(element, startRatio = 0.92, endRatio = 0.18) {
  const rect = element.getBoundingClientRect();
  const start = window.innerHeight * startRatio;
  const end = window.innerHeight * endRatio;
  return clamp((start - rect.top) / (start - end), 0, 1);
}

function initLoader() {
  const loader = qs("#luxury-loader");
  if (!loader) return;

  let completed = false;
  const complete = () => {
    if (completed) return;
    completed = true;
    document.body.classList.add("loaded");
    document.body.classList.remove("loading");
    window.dispatchEvent(new CustomEvent("demo-loader-complete"));
    window.setTimeout(() => loader.setAttribute("aria-hidden", "true"), 750);
  };

  window.addEventListener("load", () => window.setTimeout(complete, prefersReducedMotion ? 100 : 700), { once: true });
  window.setTimeout(complete, prefersReducedMotion ? 300 : 2400);
}

function initDemoPopup() {
  const popup = qs("#demo-popup");
  if (!popup) return;

  const slides = qsa("[data-popup-slide]", popup);
  const dots = qsa(".demo-dots span", popup);
  const nextButton = qs("[data-popup-next]", popup);
  const prevButton = qs("[data-popup-prev]", popup);
  const closeButton = qs("[data-popup-close]", popup);
  const focusableSelector = "button, a[href], input, select, textarea, [tabindex]:not([tabindex='-1'])";
  let activeSlide = 0;
  let previousSlide = 0;
  let opened = false;

  const openPopup = () => {
    if (opened) return;
    opened = true;
    popup.classList.add("is-open");
    popup.setAttribute("aria-hidden", "false");
    document.body.classList.add("demo-popup-open");
    setSlide(0);
  };

  const setSlide = (nextSlide) => {
    previousSlide = activeSlide;
    activeSlide = clamp(nextSlide, 0, slides.length - 1);

    popup.classList.toggle("is-slide-1", activeSlide === 0);
    popup.classList.toggle("is-slide-2", activeSlide === 1);
    popup.classList.toggle("is-slide-3", activeSlide === 2);

    slides.forEach((slide, index) => {
      slide.classList.toggle("is-active", index === activeSlide);
      slide.classList.toggle("is-exiting-left", index === previousSlide && activeSlide > previousSlide);
      slide.setAttribute("aria-hidden", String(index !== activeSlide));
    });

    dots.forEach((dot, index) => dot.classList.toggle("is-active", index === activeSlide));
    prevButton.disabled = activeSlide === 0;
    nextButton.disabled = activeSlide === 2;
    closeButton.disabled = activeSlide !== 2;

    if (opened) {
      window.setTimeout(() => {
        const target = activeSlide === 2 ? closeButton : nextButton;
        target.focus({ preventScroll: true });
      }, prefersReducedMotion ? 0 : 180);
    }
  };

  const closePopup = () => {
    if (activeSlide !== 2) return;
    popup.classList.remove("is-open");
    popup.setAttribute("aria-hidden", "true");
    document.body.classList.remove("demo-popup-open");
  };

  nextButton.addEventListener("click", () => {
    if (activeSlide < 2) setSlide(activeSlide + 1);
  });

  prevButton.addEventListener("click", () => {
    if (activeSlide > 0) setSlide(activeSlide - 1);
  });

  closeButton.addEventListener("click", closePopup);

  popup.addEventListener("click", (event) => {
    if (event.target === popup) event.preventDefault();
  });

  popup.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      return;
    }

    if (event.key !== "Tab") return;
    const focusable = qsa(focusableSelector, popup).filter((item) => !item.disabled && item.offsetParent !== null);
    if (!focusable.length) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  setSlide(0);
  window.addEventListener("demo-loader-complete", () => window.setTimeout(openPopup, prefersReducedMotion ? 0 : 120), {
    once: true
  });
  window.setTimeout(openPopup, prefersReducedMotion ? 500 : 3200);
}

function initHeader() {
  const header = qs("#site-header");
  const progress = qs(".scroll-progress");
  const links = qsa(".desktop-nav a, .mobile-menu a");
  const toggle = qs(".menu-toggle");
  const menu = qs("#mobile-menu");

  const syncScroll = () => {
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = maxScroll > 0 ? window.scrollY / maxScroll : 0;
    progress.style.width = `${ratio * 100}%`;
    header.classList.toggle("scrolled", window.scrollY > 40);
  };

  const closeMenu = () => {
    toggle.classList.remove("active");
    toggle.setAttribute("aria-expanded", "false");
    menu.classList.remove("open");
    menu.setAttribute("aria-hidden", "true");
    document.body.classList.remove("menu-open");
  };

  toggle.addEventListener("click", () => {
    const isOpen = toggle.classList.toggle("active");
    toggle.setAttribute("aria-expanded", String(isOpen));
    menu.classList.toggle("open", isOpen);
    menu.setAttribute("aria-hidden", String(!isOpen));
    document.body.classList.toggle("menu-open", isOpen);
  });

  links.forEach((link) => link.addEventListener("click", closeMenu));

  const observedSections = links
    .map((link) => qs(link.getAttribute("href")))
    .filter(Boolean);

  const navObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = `#${entry.target.id}`;
        links.forEach((link) => link.classList.toggle("active", link.getAttribute("href") === id));
      });
    },
    { rootMargin: "-45% 0px -48% 0px", threshold: 0.01 }
  );

  observedSections.forEach((section) => navObserver.observe(section));
  window.addEventListener("scroll", syncScroll, { passive: true });
  syncScroll();
}

function initReveal() {
  const revealItems = qsa(".reveal");
  if (prefersReducedMotion) {
    revealItems.forEach((item) => item.classList.add("visible"));
    return;
  }

  let ticking = false;

  const update = () => {
    revealItems.forEach((item) => {
      if (item.classList.contains("hidden")) return;
      const progress = sectionProgress(item);
      const eased = easeOutCubic(progress);
      item.style.setProperty("--reveal-opacity", eased.toFixed(3));
      item.style.setProperty("--reveal-shift", `${(1 - eased) * 34}px`);
      item.style.setProperty("--reveal-blur", `${(1 - eased) * 10}px`);
      item.style.setProperty("--reveal-scale", `${0.985 + eased * 0.015}`);
      if (item.classList.contains("gallery-item")) {
        item.style.setProperty("--clip-inset", `${(1 - eased) * 16}%`);
      }
      item.classList.toggle("visible", progress > 0.12);
    });
    ticking = false;
  };

  const requestUpdate = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  };

  window.addEventListener("scroll", requestUpdate, { passive: true });
  window.addEventListener("resize", requestUpdate);
  requestUpdate();
}

function initScrollMotion() {
  const scrollItems = qsa("[data-scroll]");
  if (prefersReducedMotion || !scrollItems.length) return;

  let ticking = false;
  let previousY = window.scrollY;

  const update = () => {
    const direction = window.scrollY >= previousY ? 1 : -1;
    document.body.dataset.scrollDirection = direction === 1 ? "down" : "up";
    previousY = window.scrollY;

    scrollItems.forEach((item) => {
      if (item.classList.contains("hidden")) return;
      const progress = sectionProgress(item, 1, 0.04);
      const eased = easeOutCubic(progress);
      const range = Number(item.dataset.scrollRange || 56);
      const shift = (0.5 - eased) * range;
      item.style.setProperty("--scroll-progress", eased.toFixed(3));
      item.style.setProperty("--scroll-y", `${shift}px`);
      item.style.setProperty("--scroll-shift", `${shift}px`);
      item.style.setProperty("--scroll-rotate", `${(eased - 0.5) * 28}deg`);
      item.style.setProperty("--why-drift", `${(1 - eased) * 34}px`);
    });

    ticking = false;
  };

  const requestUpdate = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  };

  window.addEventListener("scroll", requestUpdate, { passive: true });
  window.addEventListener("resize", requestUpdate);
  requestUpdate();
}

function initCursorAndMagnetics() {
  const cursor = qs(".cursor-glow");
  const dot = qs(".cursor-dot");
  if (!cursor || !dot || window.matchMedia("(pointer: coarse)").matches) return;

  window.addEventListener(
    "pointermove",
    (event) => {
      cursor.style.transform = `translate3d(${event.clientX - 160}px, ${event.clientY - 160}px, 0)`;
      dot.style.transform = `translate3d(${event.clientX - 4.5}px, ${event.clientY - 4.5}px, 0)`;

      qsa(".parallax-object").forEach((object) => {
        const depth = Number(object.dataset.depth || 8);
        const x = (event.clientX / window.innerWidth - 0.5) * depth;
        const y = (event.clientY / window.innerHeight - 0.5) * depth;
        object.style.marginInlineStart = `${x}px`;
        object.style.marginBlockStart = `${y}px`;
      });
    },
    { passive: true }
  );

  qsa("a, button, input, select, textarea, .service-card, .experience-card, .gallery-item, .package-card").forEach((item) => {
    item.addEventListener("pointerenter", () => document.body.classList.add("cursor-active"));
    item.addEventListener("pointerleave", () => document.body.classList.remove("cursor-active"));
  });

  qsa(".magnetic").forEach((item) => {
    item.addEventListener("pointermove", (event) => {
      const rect = item.getBoundingClientRect();
      const x = event.clientX - rect.left - rect.width / 2;
      const y = event.clientY - rect.top - rect.height / 2;
      item.style.transform = `translate(${x * 0.12}px, ${y * 0.12}px)`;
    });

    item.addEventListener("pointerleave", () => {
      item.style.transform = "";
    });
  });
}

function initTiltCards() {
  if (prefersReducedMotion || window.matchMedia("(pointer: coarse)").matches) return;

  qsa(".tilt-card").forEach((card) => {
    card.addEventListener("pointermove", (event) => {
      const rect = card.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      card.style.transform = `perspective(900px) rotateX(${y * -7}deg) rotateY(${x * 8}deg) translateY(-3px)`;
    });

    card.addEventListener("pointerleave", () => {
      card.style.transform = "";
    });
  });
}

function initParticles() {
  const canvas = qs("#particle-canvas");
  if (!canvas || prefersReducedMotion) return;

  const ctx = canvas.getContext("2d");
  let width = 0;
  let height = 0;
  let particles = [];

  const reset = () => {
    width = canvas.width = window.innerWidth * window.devicePixelRatio;
    height = canvas.height = window.innerHeight * window.devicePixelRatio;
    canvas.style.width = `${window.innerWidth}px`;
    canvas.style.height = `${window.innerHeight}px`;

    const count = clamp(Math.floor(window.innerWidth / 18), 38, 92);
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: (Math.random() * 1.8 + 0.4) * window.devicePixelRatio,
      alpha: Math.random() * 0.55 + 0.2,
      speed: (Math.random() * 0.24 + 0.06) * window.devicePixelRatio,
      drift: (Math.random() - 0.5) * 0.18 * window.devicePixelRatio
    }));
  };

  const draw = () => {
    ctx.clearRect(0, 0, width, height);
    particles.forEach((particle) => {
      particle.y -= particle.speed;
      particle.x += particle.drift;

      if (particle.y < -10) {
        particle.y = height + 10;
        particle.x = Math.random() * width;
      }

      const gradient = ctx.createRadialGradient(
        particle.x,
        particle.y,
        0,
        particle.x,
        particle.y,
        particle.radius * 6
      );
      gradient.addColorStop(0, `rgba(246, 214, 146, ${particle.alpha})`);
      gradient.addColorStop(1, "rgba(246, 214, 146, 0)");
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.radius * 6, 0, Math.PI * 2);
      ctx.fill();
    });

    requestAnimationFrame(draw);
  };

  window.addEventListener("resize", reset);
  reset();
  draw();
}

function initCounters() {
  const counters = qsa("[data-counter]");
  if (!counters.length) return;

  let ticking = false;
  const update = () => {
    counters.forEach((item) => {
      const progress = prefersReducedMotion ? 1 : sectionProgress(item, 0.96, 0.24);
      const eased = easeOutCubic(progress);
      item.textContent = String(Math.floor(Number(item.dataset.counter) * eased));
    });
    ticking = false;
  };

  const requestUpdate = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  };

  window.addEventListener("scroll", requestUpdate, { passive: true });
  window.addEventListener("resize", requestUpdate);
  requestUpdate();
}

function initTimeline() {
  const timeline = qs(".timeline");
  if (!timeline) return;

  const update = () => {
    const rect = timeline.getBoundingClientRect();
    const viewport = window.innerHeight;
    const progress = clamp((viewport - rect.top) / (viewport + rect.height), 0, 1);
    timeline.style.setProperty("--timeline-progress", `${progress * 100}%`);
  };

  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  update();
}

function initGallery() {
  const filters = qsa(".filter-btn");
  const items = qsa(".gallery-item");
  const lightbox = qs("#lightbox");
  const lightboxImg = qs("#lightbox img");
  const lightboxTitle = qs("#lightbox strong");
  const lightboxCaption = qs("#lightbox span");
  const closeButton = qs(".lightbox-close");

  filters.forEach((button) => {
    button.addEventListener("click", () => {
      const filter = button.dataset.filter;
      filters.forEach((filterButton) => filterButton.classList.toggle("active", filterButton === button));
      items.forEach((item) => {
        const isVisible = filter === "all" || item.dataset.category === filter;
        item.classList.toggle("hidden", !isVisible);
      });
      window.dispatchEvent(new Event("scroll"));
    });
  });

  const closeLightbox = () => {
    lightbox.classList.remove("open");
    lightbox.setAttribute("aria-hidden", "true");
    lightboxImg.src = "";
    document.body.style.overflow = "";
  };

  items.forEach((item) => {
    item.addEventListener("pointermove", (event) => {
      const rect = item.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * 100;
      const y = ((event.clientY - rect.top) / rect.height) * 100;
      item.style.setProperty("--spotlight-x", `${x}%`);
      item.style.setProperty("--spotlight-y", `${y}%`);
    });

    item.addEventListener("click", () => {
      const image = qs("img", item);
      lightboxImg.src = image.currentSrc || image.src;
      lightboxImg.alt = image.alt;
      lightboxTitle.textContent = item.dataset.title;
      lightboxCaption.textContent = item.dataset.caption;
      lightbox.classList.add("open");
      lightbox.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
    });
  });

  closeButton.addEventListener("click", closeLightbox);
  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) closeLightbox();
  });
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && lightbox.classList.contains("open")) closeLightbox();
  });
}

function initTestimonials() {
  const track = qs(".testimonial-track");
  if (!track) return;

  const cards = qsa(".testimonial-card", track);
  const prev = qs(".carousel-btn.prev");
  const next = qs(".carousel-btn.next");
  const viewport = qs(".testimonial-viewport");
  let index = 0;
  let startX = 0;
  let currentX = 0;
  let dragging = false;
  let autoTimer = null;

  const visibleCount = () => (window.innerWidth > 880 ? 3 : 1);
  const maxIndex = () => Math.max(cards.length - visibleCount(), 0);

  const update = () => {
    index = clamp(index, 0, maxIndex());
    const cardWidth = cards[0].getBoundingClientRect().width + 14;
    track.style.transform = `translateX(${-index * cardWidth}px)`;
  };

  const goNext = () => {
    index = index >= maxIndex() ? 0 : index + 1;
    update();
  };

  const goPrev = () => {
    index = index <= 0 ? maxIndex() : index - 1;
    update();
  };

  const startAuto = () => {
    if (prefersReducedMotion) return;
    clearInterval(autoTimer);
    autoTimer = setInterval(goNext, 4400);
  };

  prev.addEventListener("click", () => {
    goPrev();
    startAuto();
  });
  next.addEventListener("click", () => {
    goNext();
    startAuto();
  });

  viewport.addEventListener("pointerenter", () => clearInterval(autoTimer));
  viewport.addEventListener("pointerleave", startAuto);

  track.addEventListener("pointerdown", (event) => {
    dragging = true;
    startX = event.clientX;
    currentX = startX;
    track.setPointerCapture(event.pointerId);
    clearInterval(autoTimer);
  });

  track.addEventListener("pointermove", (event) => {
    if (!dragging) return;
    currentX = event.clientX;
  });

  track.addEventListener("pointerup", () => {
    if (!dragging) return;
    const delta = currentX - startX;
    if (Math.abs(delta) > 40) {
      delta < 0 ? goNext() : goPrev();
    }
    dragging = false;
    startAuto();
  });

  track.addEventListener("pointercancel", () => {
    dragging = false;
    startAuto();
  });

  window.addEventListener("resize", update);
  update();
  startAuto();
}

function initForm() {
  const form = qs("#booking-form");
  const message = qs("#form-message");
  if (!form) return;

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const fields = qsa("input, select, textarea", form);
    let valid = true;

    fields.forEach((field) => {
      const fieldValid = field.checkValidity();
      field.classList.toggle("error", !fieldValid);
      if (!fieldValid) valid = false;
    });

    if (!valid) {
      message.textContent = "Please complete every required detail before sending.";
      message.style.color = "#ffb2a9";
      return;
    }

    message.textContent = "Your demo inquiry is ready. This static demo shows the success state beautifully.";
    message.style.color = "#f1d99d";
    message.style.transform = "scale(1.02)";
    window.setTimeout(() => {
      message.style.transform = "";
    }, 260);
    form.reset();
  });

  qsa("input, select, textarea", form).forEach((field) => {
    field.addEventListener("input", () => field.classList.remove("error"));
  });
}

function initQuickActions() {
  const quick = qs("#quick-actions");
  const toggle = qs(".quick-toggle", quick);
  const menu = qs(".quick-menu", quick);
  const scrollTop = qs("[data-scroll-top]", quick);

  toggle.addEventListener("click", () => {
    const isOpen = quick.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(isOpen));
    menu.setAttribute("aria-hidden", String(!isOpen));
  });

  qsa("a", menu).forEach((link) => {
    link.addEventListener("click", () => {
      quick.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
      menu.setAttribute("aria-hidden", "true");
    });
  });

  scrollTop.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
    quick.classList.remove("open");
    toggle.setAttribute("aria-expanded", "false");
    menu.setAttribute("aria-hidden", "true");
  });
}

function initNewsletter() {
  const form = qs(".newsletter-form");
  if (!form) return;

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    form.reset();
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initLoader();
  initDemoPopup();
  initHeader();
  initReveal();
  initScrollMotion();
  initCursorAndMagnetics();
  initTiltCards();
  initParticles();
  initCounters();
  initTimeline();
  initGallery();
  initTestimonials();
  initForm();
  initQuickActions();
  initNewsletter();
});
