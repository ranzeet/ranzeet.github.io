/* ==========================================================================
   The Lab: two tiny simulations of real backend patterns (generic, not any
   employer's architecture).
   1. Poison Pill  – a bad message blocks a queue unless retries are capped
                     and the message is parked for later replay.
   2. Peak Day     – dashboards look green while a hidden rate limit in a
                     dependency silently throttles orders.
   Simulations only tick while visible on screen.
   ========================================================================== */
(() => {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);

  /** Runs `start`/`stop` as the element enters/leaves the viewport. */
  function whenVisible(el, start, stop) {
    if (!("IntersectionObserver" in window)) { start(); return; }
    new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop()), { threshold: 0.15 }).observe(el);
  }

  /** Pops a comic sound-effect word over an element. */
  function pow(target, word) {
    const fx = document.createElement("span");
    fx.className = "sfx sfx-pop";
    fx.textContent = word;
    fx.setAttribute("aria-hidden", "true");
    target.appendChild(fx);
    fx.addEventListener("animationend", () => fx.remove(), { once: true });
  }

  /* ---------------------------------------------------------------------
     1. Poison Pill
     --------------------------------------------------------------------- */
  function poisonPill(root) {
    const lane = $("#pp-lane", root);
    const consumer = $("#pp-consumer", root);
    const guard = $("#pp-guard", root);
    const log = $("#pp-log", root);
    const out = {
      processed: $("#pp-processed", root),
      lag: $("#pp-lag", root),
      parked: $("#pp-parked", root),
      status: $("#pp-status", root),
    };

    const MAX_RETRIES = 3;
    const VISIBLE_CHIPS = 12;
    const MAX_QUEUE = 500;
    const STEADY_BACKLOG = 7; // a healthy queue always has some messages in flight
    let queue, processed, parked, retries, nextId, timers = [];

    function reset() {
      queue = Array.from({ length: STEADY_BACKLOG }, (_, i) => ({ id: i + 1, poison: false }));
      processed = 0;
      parked = 0;
      retries = 0;
      nextId = STEADY_BACKLOG + 1;
      say("Messages are flowing. Try injecting a poison pill.");
      render();
    }

    function say(text) { log.textContent = text; }

    function produce() {
      if (queue.length < MAX_QUEUE) queue.push({ id: nextId++, poison: false });
      render();
    }

    function consume() {
      const head = queue[0];
      if (!head) { render(); return; }

      if (!head.poison) {
        // Drain faster while catching up on a backlog, never below the steady level.
        const batch = queue.length > STEADY_BACKLOG + 2 ? 2 : 1;
        for (let i = 0; i < batch && queue[0] && !queue[0].poison && queue.length > STEADY_BACKLOG - 1; i++) {
          queue.shift();
          processed++;
        }
        retries = 0;
      } else if (guard.checked && retries >= MAX_RETRIES) {
        queue.shift();
        parked++;
        retries = 0;
        say(`Poison message #${head.id} parked after ${MAX_RETRIES} retries. The queue keeps moving.`);
        pow(root.querySelector(".pipe"), "PARKED!");
      } else {
        retries++;
        consumer.classList.remove("is-shaking");
        void consumer.offsetWidth; // restart shake animation
        consumer.classList.add("is-shaking");
        if (!guard.checked && retries === 4) {
          say(`Stuck retrying #${head.id} forever. Every message behind it is waiting. Turn on the retry limit.`);
        }
      }
      render();
    }

    function render() {
      const stuck = queue[0]?.poison && (!guard.checked || retries < MAX_RETRIES) && retries > 0;
      out.processed.textContent = processed;
      out.lag.textContent = queue.length >= MAX_QUEUE ? `${MAX_QUEUE}+` : queue.length;
      out.parked.textContent = parked;
      out.status.textContent = stuck ? `retrying (${retries})` : "healthy";
      root.classList.toggle("is-stuck", Boolean(stuck) && !guard.checked && retries > MAX_RETRIES);

      const chips = queue.slice(0, VISIBLE_CHIPS).reverse();
      lane.innerHTML = chips
        .map((m) => `<span class="msg${m.poison ? " msg--poison" : ""}">${m.poison ? "☠" : m.id}</span>`)
        .join("");
    }

    $("#pp-inject", root).addEventListener("click", () => {
      queue.push({ id: nextId++, poison: true });
      say("Poison pill injected. Watch the consumer when it reaches the front…");
      render();
    });
    $("#pp-reset", root).addEventListener("click", reset);
    guard.addEventListener("change", () => {
      say(guard.checked
        ? `Guard on: a bad message gets ${MAX_RETRIES} retries, then it's parked for replay.`
        : "Guard off: a bad message is retried forever.");
      render();
    });

    reset();
    whenVisible(
      root,
      () => {
        if (timers.length) return;
        timers = [setInterval(produce, 450), setInterval(consume, 450)];
      },
      () => { timers.forEach(clearInterval); timers = []; }
    );
  }

  /* ---------------------------------------------------------------------
     2. Peak Day
     --------------------------------------------------------------------- */
  function peakDay(root) {
    const slider = $("#pd-traffic", root);
    const trafficOut = $("#pd-traffic-out", root);
    const successOut = $("#pd-success", root);
    const log = $("#pd-log", root);
    const btnScale = $("#pd-scale", root);
    const btnInvestigate = $("#pd-investigate", root);
    const btnRaise = $("#pd-raise", root);

    const services = {
      gateway: { cap: 12 },
      orders: { cap: 6 },
      fraud: { cap: 3.5, revealed: false },
    };
    let won = false;

    function say(text) { log.textContent = text; }

    function setBar(key, load, label) {
      const row = root.querySelector(`[data-svc="${key}"]`);
      const pct = Math.min(load, 1.15) * 100;
      row.querySelector(".bar__fill").style.width = `${Math.min(pct, 100)}%`;
      row.querySelector(".bar__label").textContent = label;
      row.dataset.level = load >= 1 ? "red" : load >= 0.75 ? "amber" : "green";
    }

    function update() {
      const traffic = Number(slider.value);
      const { gateway, orders, fraud } = services;
      const bottleneck = Math.min(gateway.cap, orders.cap, fraud.cap);
      const success = Math.min(1, bottleneck / traffic);

      trafficOut.textContent = `${traffic}×`;
      successOut.textContent = `${Math.round(success * 100)}%`;
      successOut.dataset.level = success >= 0.999 ? "green" : success >= 0.8 ? "amber" : "red";

      setBar("gateway", traffic / gateway.cap, `${Math.round((traffic / gateway.cap) * 100)}% CPU`);
      setBar("orders", traffic / orders.cap, `${Math.round((traffic / orders.cap) * 100)}% CPU`);
      if (fraud.revealed) {
        setBar("fraud", traffic / fraud.cap, `rate limit ${fraud.cap}×`);
      } else {
        // The trap: CPU looks fine because requests are rejected, not processed.
        const fakeCpu = Math.min(traffic, fraud.cap) * 9;
        setBar("fraud", fakeCpu / 100, `${fakeCpu}% CPU`);
      }

      btnScale.disabled = orders.cap > 6;
      btnInvestigate.disabled = fraud.revealed || success >= 0.999;
      btnRaise.disabled = !fraud.revealed || fraud.cap > 3.5;

      if (success >= 0.999 && traffic === 10 && orders.cap > 6 && fraud.cap > 3.5 && !won) {
        won = true;
        say("Peak day survived: 10× traffic and every order goes through. This is what stress tests are for.");
        pow(root, "KA-POW!");
      } else if (!won) {
        if (traffic <= 3) say("A quiet Tuesday. Push the traffic slider toward peak day.");
        else if (success < 0.999 && !fraud.revealed && traffic / orders.cap < 1) {
          say("Orders are failing, yet every dashboard is green. Something is rejecting requests quietly…");
        } else if (traffic / orders.cap >= 1 && orders.cap <= 6) say("The order service is maxed out. Scale it.");
        else if (fraud.revealed && fraud.cap <= 3.5) say("Found it: a rate limit in the fraud check caps you at 3.5×. Raise it.");
        else say("Holding steady. Keep pushing.");
      }
    }

    slider.addEventListener("input", update);
    btnScale.addEventListener("click", () => { services.orders.cap = 12; pow(root, "SCALED!"); update(); });
    btnInvestigate.addEventListener("click", () => {
      services.fraud.revealed = true;
      root.querySelector('[data-svc="fraud"]').classList.add("is-revealed");
      pow(root, "AHA!");
      update();
    });
    btnRaise.addEventListener("click", () => { services.fraud.cap = 12; pow(root, "BOOM!"); update(); });
    $("#pd-reset", root).addEventListener("click", () => {
      services.orders.cap = 6;
      services.fraud.cap = 3.5;
      services.fraud.revealed = false;
      root.querySelector('[data-svc="fraud"]').classList.remove("is-revealed");
      slider.value = 1;
      won = false;
      update();
    });

    update();
  }

  document.addEventListener("DOMContentLoaded", () => {
    const pp = document.getElementById("sim-poison");
    const pd = document.getElementById("sim-peak");
    if (pp) poisonPill(pp);
    if (pd) peakDay(pd);
  });
})();
