/* ==========================================================================
   Main: intro, theme, nav, scroll reveal, power cards, counters, easter eggs.
   ========================================================================== */
(() => {
  "use strict";

  const root = document.documentElement;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
  };

  /* ---------- Intro: flipping panels, then the title card ---------- */
  function playIntro() {
    const intro = document.getElementById("intro");
    if (!intro) return;
    let seen = false;
    try { seen = sessionStorage.getItem("intro-seen") === "1"; } catch { /* ignore */ }
    if (seen || reducedMotion) return;
    try { sessionStorage.setItem("intro-seen", "1"); } catch { /* ignore */ }

    const words = ["JAVA", "KAFKA", "ORDERS", "PEAK DAY", "SPRING", "PAYMENTS", "MENTOR", "☕", "AGENTS", "SHIP IT", "9 YRS", "POW!"];
    const flips = intro.querySelector(".intro__flips");
    const tiles = Array.from({ length: 9 }, () => {
      const t = document.createElement("div");
      t.className = "intro__flip";
      flips.appendChild(t);
      return t;
    });
    const palette = ["#1a1a1a", "#ec1d24", "#111", "#2a2a2a", "#7a0c10", "#ffc53d"];
    // hero-comic.jpg is the 2020 cartoon: kept as a "back issue" flash in the intro.
    const images = ["assets/img/hero-portrait.jpg", "assets/img/hero-comic.jpg", "assets/img/secret-identity.jpg"];

    const flip = () => tiles.forEach((t) => {
      const useImg = Math.random() < 0.18;
      t.style.backgroundImage = useImg ? `url(${images[(Math.random() * images.length) | 0]})` : "";
      t.style.backgroundColor = palette[(Math.random() * palette.length) | 0];
      t.style.color = t.style.backgroundColor === "#ffc53d" ? "#000" : "#fff";
      t.textContent = useImg ? "" : words[(Math.random() * words.length) | 0];
    });

    const finish = () => {
      clearInterval(timer);
      intro.classList.add("is-leaving");
      setTimeout(() => intro.remove(), 520);
      document.body.style.overflow = "";
    };

    document.body.style.overflow = "hidden";
    intro.classList.add("is-playing");
    flip();
    const timer = setInterval(flip, 95);
    setTimeout(() => { clearInterval(timer); intro.classList.add("is-card"); }, 1500);
    const auto = setTimeout(finish, 2900);
    intro.querySelector(".intro__skip").addEventListener("click", () => { clearTimeout(auto); finish(); });
  }

  /* ---------- Theme ---------- */
  function initTheme() {
    const btn = document.getElementById("theme-toggle");
    const apply = (t) => {
      root.dataset.theme = t;
      btn.textContent = t === "dark" ? "🌙" : "☀️";
      document.querySelector('meta[name="theme-color"]').content = t === "dark" ? "#0c0c12" : "#f6efdc";
    };
    apply(store.get("theme") || root.dataset.theme || "dark");
    const toggle = () => { const t = root.dataset.theme === "dark" ? "light" : "dark"; apply(t); store.set("theme", t); };
    btn.addEventListener("click", toggle);
    document.addEventListener("toggle-theme", toggle);
  }

  /* ---------- Nav: mobile menu + active section ---------- */
  function initNav() {
    const nav = document.getElementById("nav");
    const toggle = document.querySelector(".nav-toggle");
    const setOpen = (open) => {
      nav.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      toggle.textContent = open ? "✕" : "☰";
    };
    toggle.addEventListener("click", () => setOpen(!nav.classList.contains("is-open")));
    nav.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setOpen(false)));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") setOpen(false); });

    if (!("IntersectionObserver" in window)) return;
    const links = new Map([...nav.querySelectorAll("a")].map((a) => [a.getAttribute("href").slice(1), a]));
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        links.forEach((a) => a.removeAttribute("aria-current"));
        links.get(e.target.id)?.setAttribute("aria-current", "true");
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    links.forEach((_, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
  }

  /* ---------- Scroll reveal ---------- */
  function initReveal() {
    const items = document.querySelectorAll(".reveal");
    if (reducedMotion || !("IntersectionObserver" in window)) { items.forEach((el) => el.classList.add("is-in")); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    items.forEach((el) => io.observe(el));
  }

  /* ---------- Power cards: tap / keyboard to flip ---------- */
  function initCards() {
    document.querySelectorAll(".card").forEach((card) => {
      card.addEventListener("click", () => {
        card.setAttribute("aria-pressed", String(card.getAttribute("aria-pressed") !== "true"));
      });
    });
  }

  /* ---------- Days-in-tech counter (since 2 Feb 2018) ---------- */
  function initCounter() {
    const el = document.getElementById("days-in-tech");
    if (!el) return;
    const target = Math.floor((Date.now() - new Date("2018-02-02").getTime()) / 864e5);
    const fmt = (n) => n.toLocaleString("en-IN");
    if (reducedMotion) { el.textContent = fmt(target); return; }
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - start) / 1800);
      el.textContent = fmt(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* ---------- Coffee mug ---------- */
  function initMug() {
    const mug = document.getElementById("mug");
    const out = document.getElementById("mug-count");
    if (!mug) return;
    let n = Number(store.get("mug") || 0);
    out.textContent = n;
    const lines = ["Refilled!", "+42 productivity", "Single origin ☕", "Pour-over time", "One more bug…"];
    mug.addEventListener("click", () => {
      n += 1;
      store.set("mug", String(n));
      out.textContent = n;
      mug.classList.remove("is-refilling");
      void mug.offsetWidth;
      mug.classList.add("is-refilling");
      mug.setAttribute("title", lines[n % lines.length]);
    });
  }

  /* ---------- Konami code: comic burst ---------- */
  function initKonami() {
    const code = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
    const words = ["POW!", "BAM!", "KA-BOOM!", "ZAP!", "WHAM!", "SHIPPED!"];
    let i = 0;
    document.addEventListener("keydown", (e) => {
      i = e.key === code[i] ? i + 1 : (e.key === code[0] ? 1 : 0);
      if (i < code.length) return;
      i = 0;
      words.forEach((w, k) => setTimeout(() => {
        const s = document.createElement("span");
        s.className = "sfx burst-word";
        s.textContent = w;
        s.style.left = `${10 + Math.random() * 70}vw`;
        s.style.top = `${15 + Math.random() * 60}vh`;
        document.body.appendChild(s);
        s.addEventListener("animationend", () => s.remove(), { once: true });
      }, k * 160));
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    playIntro();
    initTheme();
    initNav();
    initReveal();
    initCards();
    initCounter();
    initMug();
    initKonami();
    const y = document.getElementById("year");
    if (y) y.textContent = new Date().getFullYear();
  });
})();
