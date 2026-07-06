(() => {
  "use strict";

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $  = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  /* =========================================================
     Preloader
     ========================================================= */
  window.addEventListener("load", () => {
    const pre = $("#preloader");
    setTimeout(() => pre.classList.add("is-hidden"), 900);
  });

  /* =========================================================
     Nav: scroll state, mobile panel, smooth close on link click
     ========================================================= */
  const nav = $("#nav");
  const onScrollNav = () => nav.classList.toggle("is-scrolled", window.scrollY > 40);
  onScrollNav();
  window.addEventListener("scroll", onScrollNav, { passive: true });

  const burger = $("#navBurger");
  const panel = $("#mobilePanel");
  burger.addEventListener("click", () => {
    const open = panel.classList.toggle("is-open");
    burger.classList.toggle("is-open", open);
    burger.setAttribute("aria-expanded", String(open));
  });
  $$(".mobile-panel a").forEach(a => a.addEventListener("click", () => {
    panel.classList.remove("is-open");
    burger.classList.remove("is-open");
    burger.setAttribute("aria-expanded", "false");
  }));

  /* =========================================================
     Scroll progress "spire"
     ========================================================= */
  const spireFill = $("#spireFill");
  const spireDot = $("#spireDot");
  const PATH_LEN = 300;
  const updateSpire = () => {
    const h = document.documentElement;
    const scrolled = h.scrollTop || document.body.scrollTop;
    const max = (h.scrollHeight || document.body.scrollHeight) - h.clientHeight;
    const pct = max > 0 ? Math.min(1, Math.max(0, scrolled / max)) : 0;
    spireFill.style.strokeDashoffset = String(PATH_LEN - PATH_LEN * pct);
    spireDot.setAttribute("cy", String(4 + 296 * pct));
  };
  updateSpire();
  window.addEventListener("scroll", updateSpire, { passive: true });
  window.addEventListener("resize", updateSpire);

  /* =========================================================
     Scroll reveal (IntersectionObserver)
     ========================================================= */
  const revealEls = $$(".reveal, .reveal-stagger");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          if (entry.target.classList.contains("reveal-stagger")) {
            Array.from(entry.target.children).forEach((child, i) => {
              child.style.setProperty("--i", i);
              child.classList.add("reveal");
              requestAnimationFrame(() => child.classList.add("is-visible"));
            });
          }
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: "0px 0px -60px 0px" });
    revealEls.forEach(el => io.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add("is-visible"));
  }

  /* =========================================================
     Animated stat counters
     ========================================================= */
  const counters = $$(".stat-num");
  if (counters.length && "IntersectionObserver" in window) {
    const counterIO = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const target = parseInt(el.dataset.count, 10) || 0;
        counterIO.unobserve(el);
        if (prefersReducedMotion) { el.textContent = String(target); return; }
        const dur = 1600;
        const start = performance.now();
        const step = (now) => {
          const p = Math.min(1, (now - start) / dur);
          const eased = 1 - Math.pow(1 - p, 3);
          el.textContent = String(Math.round(eased * target));
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
    }, { threshold: 0.5 });
    counters.forEach(c => counterIO.observe(c));
  }

  /* =========================================================
     Hero: spotlight follows cursor
     ========================================================= */
  const heroSpotlight = $("#heroSpotlight");
  const hero = $(".hero");
  if (hero && heroSpotlight) {
    hero.addEventListener("pointermove", (e) => {
      const r = hero.getBoundingClientRect();
      heroSpotlight.style.setProperty("--mx", `${e.clientX - r.left}px`);
      heroSpotlight.style.setProperty("--my", `${e.clientY - r.top}px`);
    });
  }

  /* =========================================================
     Hero canvas: skyline silhouette, stars, drifting clouds, particles
     ========================================================= */
  const canvas = $("#heroCanvas");
  if (canvas) {
    const ctx = canvas.getContext("2d");
    let w, h, dpr;
    let stars = [], particles = [], clouds = [], buildings = [];

    function buildScene() {
      buildings = [];
      let x = -20;
      while (x < w + 40) {
        const bw = 40 + Math.random() * 70;
        const bh = h * (0.18 + Math.random() * 0.42);
        buildings.push({ x, w: bw, h: bh, lit: [] });
        const floors = Math.floor(bh / 18);
        for (let f = 0; f < floors; f++) {
          if (Math.random() > 0.55) {
            buildings[buildings.length - 1].lit.push(f);
          }
        }
        x += bw + 6 + Math.random() * 10;
      }
      stars = Array.from({ length: 120 }, () => ({
        x: Math.random() * w,
        y: Math.random() * h * 0.6,
        r: Math.random() * 1.4 + 0.2,
        tw: Math.random() * Math.PI * 2
      }));
      particles = Array.from({ length: 36 }, () => ({
        x: Math.random() * w,
        y: h * 0.3 + Math.random() * h * 0.7,
        r: Math.random() * 2 + 0.6,
        vy: -(Math.random() * 0.35 + 0.08),
        vx: (Math.random() - 0.5) * 0.15,
        o: Math.random() * 0.5 + 0.15
      }));
      clouds = Array.from({ length: 4 }, (_, i) => ({
        x: Math.random() * w,
        y: h * (0.08 + i * 0.09),
        w: 200 + Math.random() * 220,
        speed: 0.04 + Math.random() * 0.05,
        o: 0.05 + Math.random() * 0.05
      }));
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth = hero.clientWidth;
      h = canvas.clientHeight = hero.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildScene();
    }

    function drawCloud(c) {
      ctx.save();
      ctx.globalAlpha = c.o;
      const grad = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, c.w / 2);
      grad.addColorStop(0, "rgba(245,245,245,0.9)");
      grad.addColorStop(1, "rgba(245,245,245,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, c.w / 2, c.w / 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    let t = 0;
    function frame() {
      t += 1;
      ctx.clearRect(0, 0, w, h);

      // stars
      stars.forEach(s => {
        const tw = 0.55 + 0.45 * Math.sin(t * 0.02 + s.tw);
        ctx.globalAlpha = tw * 0.85;
        ctx.fillStyle = "#F5F5F5";
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      // clouds
      clouds.forEach(c => {
        c.x += c.speed;
        if (c.x - c.w / 2 > w) c.x = -c.w / 2;
        drawCloud(c);
      });

      // buildings silhouette
      buildings.forEach(b => {
        const by = h - b.h;
        ctx.fillStyle = "#0a0a0c";
        ctx.fillRect(b.x, by, b.w, b.h);
        // lit windows
        ctx.fillStyle = "rgba(212,175,55,0.55)";
        b.lit.forEach(f => {
          const wy = h - 8 - f * 18;
          if (wy < by + 6) return;
          for (let c = 8; c < b.w - 6; c += 14) {
            if (Math.random() > 0.985) continue; // subtle flicker skip
            ctx.fillRect(b.x + c, wy, 5, 8);
          }
        });
      });

      // ground haze
      const haze = ctx.createLinearGradient(0, h * 0.75, 0, h);
      haze.addColorStop(0, "rgba(90,63,255,0)");
      haze.addColorStop(1, "rgba(90,63,255,0.10)");
      ctx.fillStyle = haze;
      ctx.fillRect(0, h * 0.75, w, h * 0.25);

      // floating particles (embers/dust)
      particles.forEach(p => {
        p.y += p.vy;
        p.x += p.vx;
        if (p.y < h * 0.1) { p.y = h; p.x = Math.random() * w; }
        ctx.globalAlpha = p.o;
        ctx.fillStyle = "#D4AF37";
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      if (!prefersReducedMotion) requestAnimationFrame(frame);
    }

    resize();
    window.addEventListener("resize", resize);
    frame();
    if (prefersReducedMotion) {
      // draw a single static frame already handled by initial frame() call above (loop skipped)
    }
  }

  /* =========================================================
     Cocktail cards: 3D tilt on hover
     ========================================================= */
  $$(".cocktail-card").forEach(card => {
    if (prefersReducedMotion) return;
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      card.style.setProperty("--ry", `${px * 10}deg`);
      card.style.setProperty("--rx", `${-py * 10}deg`);
    });
    card.addEventListener("pointerleave", () => {
      card.style.setProperty("--rx", `0deg`);
      card.style.setProperty("--ry", `0deg`);
    });
  });

  /* =========================================================
     Button ripple (click feedback)
     ========================================================= */
  $$(".btn").forEach(btn => {
    btn.addEventListener("click", (e) => {
      const r = btn.getBoundingClientRect();
      const size = Math.max(r.width, r.height) * 1.8;
      const ripple = document.createElement("span");
      ripple.className = "btn-ripple";
      ripple.style.width = ripple.style.height = `${size}px`;
      ripple.style.left = `${e.clientX - r.left - size / 2}px`;
      ripple.style.top = `${e.clientY - r.top - size / 2}px`;
      btn.appendChild(ripple);
      ripple.addEventListener("animationend", () => ripple.remove());
    });
  });

  /* =========================================================
     Magnetic buttons
     ========================================================= */
  $$(".magnetic").forEach(btn => {
    if (prefersReducedMotion) return;
    btn.addEventListener("pointermove", (e) => {
      const r = btn.getBoundingClientRect();
      const x = (e.clientX - r.left - r.width / 2) * 0.3;
      const y = (e.clientY - r.top - r.height / 2) * 0.3;
      btn.style.transform = `translate(${x}px, ${y}px)`;
    });
    btn.addEventListener("pointerleave", () => { btn.style.transform = ""; });
  });

  /* =========================================================
     Gallery lightbox
     ========================================================= */
  const lightbox = $("#lightbox");
  const lightboxImg = $("#lightboxImg");
  const galleryItems = $$(".gallery-item");
  let lightboxIndex = -1;

  function openLightboxAt(i) {
    lightboxIndex = (i + galleryItems.length) % galleryItems.length;
    const item = galleryItems[lightboxIndex];
    lightboxImg.src = item.dataset.full;
    lightboxImg.alt = item.querySelector("img").alt;
    lightbox.classList.add("is-open");
    document.body.style.overflow = "hidden";
  }
  galleryItems.forEach((item, i) => item.addEventListener("click", () => openLightboxAt(i)));

  const closeLightbox = () => {
    lightbox.classList.remove("is-open");
    document.body.style.overflow = "";
    lightboxIndex = -1;
  };
  $("#lightboxClose").addEventListener("click", closeLightbox);
  $("#lightboxPrev").addEventListener("click", () => openLightboxAt(lightboxIndex - 1));
  $("#lightboxNext").addEventListener("click", () => openLightboxAt(lightboxIndex + 1));
  lightbox.addEventListener("click", (e) => { if (e.target === lightbox) closeLightbox(); });
  window.addEventListener("keydown", (e) => {
    if (!lightbox.classList.contains("is-open")) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowRight") openLightboxAt(lightboxIndex + 1);
    if (e.key === "ArrowLeft") openLightboxAt(lightboxIndex - 1);
  });

  /* =========================================================
     Testimonials carousel
     ========================================================= */
  const track = $("#testiTrack");
  const cards = $$(".testi-card", track);
  const controls = $("#testiControls");
  let activeTesti = 0;
  cards.forEach((_, i) => {
    const dot = document.createElement("button");
    dot.className = "testi-dot" + (i === 0 ? " is-active" : "");
    dot.setAttribute("aria-label", `Go to testimonial ${i + 1}`);
    dot.addEventListener("click", () => goToTesti(i));
    controls.appendChild(dot);
  });
  function goToTesti(i) {
    activeTesti = (i + cards.length) % cards.length;
    track.style.transform = `translateX(-${activeTesti * 100}%)`;
    $$(".testi-dot", controls).forEach((d, idx) => d.classList.toggle("is-active", idx === activeTesti));
  }
  let testiTimer = setInterval(() => goToTesti(activeTesti + 1), 6000);
  track.parentElement.addEventListener("pointerenter", () => clearInterval(testiTimer));
  track.parentElement.addEventListener("pointerleave", () => { testiTimer = setInterval(() => goToTesti(activeTesti + 1), 6000); });

  /* =========================================================
     Reservation form: timezone-safe min date, Monday-closed guard
     ========================================================= */
  const dateInput = $("#rDate");
  const guestsSelect = $("#rGuests");
  const form = $("#reserveForm");
  const formNote = $("#formNote");
  const formSuccess = $("#formSuccess");

  function todayLocalISO() {
    const d = new Date();
    const off = d.getTimezoneOffset();
    const local = new Date(d.getTime() - off * 60000);
    return local.toISOString().slice(0, 10);
  }
  if (dateInput) dateInput.min = todayLocalISO();

  guestsSelect?.addEventListener("change", () => {
    guestsSelect.classList.toggle("has-value", !!guestsSelect.value);
  });

  dateInput?.addEventListener("change", () => {
    if (!dateInput.value) return;
    const [y, m, d] = dateInput.value.split("-").map(Number);
    const day = new Date(y, m - 1, d).getDay(); // 0 = Sunday, 1 = Monday
    if (day === 1) {
      formNote.textContent = "We're closed Mondays — please choose another date.";
      formNote.style.color = "#e5a5a5";
      dateInput.setCustomValidity("Closed on Mondays");
    } else {
      formNote.textContent = "We'll confirm by phone within 2 hours.";
      formNote.style.color = "";
      dateInput.setCustomValidity("");
    }
  });

  form?.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    formSuccess.classList.add("is-visible");
    form.querySelector("button[type=submit]").textContent = "Reservation Requested ✓";
    setTimeout(() => form.reset(), 50);
  });

  /* =========================================================
     Graceful image fallback (in case a placeholder host is unreachable)
     ========================================================= */
  $$("img").forEach(img => {
    img.addEventListener("error", function onErr() {
      this.removeEventListener("error", onErr);
      this.style.background = "linear-gradient(135deg, #16151a, #0a0a0c)";
      this.style.minHeight = "160px";
      this.src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='300'%3E%3Crect width='100%25' height='100%25' fill='%230c0c0e'/%3E%3Ctext x='50%25' y='50%25' fill='%23D4AF37' font-family='monospace' font-size='12' text-anchor='middle'%3ESKYLINE%3C/text%3E%3C/svg%3E";
    }, { once: true });
  });

  /* =========================================================
     Newsletter fake-submit
     ========================================================= */
  $("#newsletterForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const btn = e.target.querySelector("button");
    const original = btn.textContent;
    btn.textContent = "Joined ✓";
    setTimeout(() => { btn.textContent = original; e.target.reset(); }, 2200);
  });

})();
