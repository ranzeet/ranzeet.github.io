/* ==========================================================================
   Terminal easter egg: press ` (backtick) or the >_ button.
   A fake shell with a handful of playful commands. No network calls.
   ========================================================================== */
(() => {
  "use strict";

  const EMAIL = "rk.upadhyay012@gmail.com";
  const START = new Date("2018-02-01");

  const years = () => ((Date.now() - START) / (365.25 * 864e5)).toFixed(1);

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const SECTIONS = ["origin", "powers", "missions", "lab", "secret", "assemble"];

  const COMMANDS = {
    help: () => [
      "Available commands:",
      "  whoami            who is this guy?",
      "  ls                look around",
      "  cat <file>        read a file",
      "  goto <section>    jump to " + SECTIONS.join(" | "),
      "  uptime            how long he's been shipping",
      "  kafka-consumer-groups --describe ranjeet",
      "  history           things he says a lot",
      "  garage            what's parked outside",
      "  theme             toggle midnight / newsprint",
      "  sudo hire ranjeet",
      "  clear, exit",
      "…and a few hidden ones. Curiosity is a superpower.",
    ],
    whoami: () => [
      "ranjeet upadhyay — backend engineer, Bengaluru.",
      "Makes order systems handle things they were never built for,",
      "then makes sure they survive the busiest day of the year.",
    ],
    ls: () => ["origin.txt  powers/  missions/  lab/  garage/  secret-identity.txt  .coffee"],
    "ls -a": () => [".  ..  .coffee  .night-owl  origin.txt  powers/  missions/  lab/  garage/  secret-identity.txt"],
    garage: () => [
      "VEHICLE                       TRIM           WHEELS  STATUS",
      "Royal Enfield Himalayan 450   Mana Black     2       ready to ride 🏍️",
      "Tata Altroz XZ                Electric Blue  4       ready to roll 🚗",
      "",
      "Also ridden: Bullet 500 (Manali) · Himalayan (Ladakh) · Classic 350 (Murudeshwar)",
      "Favourite? Both. Next question.",
    ],
    "ls garage": () => COMMANDS.garage(),
    "ls garage/": () => COMMANDS.garage(),
    "cat origin.txt": () => [
      "2017  B.Tech CSE. Summer research intern at IIT Kharagpur.",
      "2018  Wipro — probing I2C buses and parsing Android logs.",
      "2019  Junglee Games — fantasy-team suggestions for 7M+ players.",
      "2020  BookMyShow — moved a loyalty platform to AWS.",
      "2021  Walmart Global Tech — order management, Kafka, payments.",
      "2024  Senior Software Engineer — tech lead for new integrations.",
      `now   ${years()} years in. Still curious.`,
    ],
    "cat secret-identity.txt": () => [
      "By day:   backend engineer.",
      "By night: debugging distributed systems past midnight.",
      "Former DSA & physics tutor. Competitive programmer.",
      "Turns every repetitive chore into a script or an AI skill.",
    ],
    "cat .coffee": () => ["☕ ☕ ☕  (error: cup overflow)"],
    "cat .night-owl": () => ["Peak focus window: 20:00 – 02:00 IST. Bugs fear the dark."],
    uptime: () => [`up ${years()} years (since Feb 2018), load average: 3 initiatives, 2 dashboards, 1 coffee`],
    "kafka-consumer-groups --describe ranjeet": () => [
      "GROUP     TOPIC          PARTITION  CURRENT-OFFSET  LAG  STATUS",
      "ranjeet   new-features   0          shipped         0    consuming",
      "ranjeet   bugs           1          fixed           0    consuming",
      "ranjeet   coffee         2          refilled        1    needs attention",
    ],
    history: () => [
      '  1  "no sycophancy"',
      '  2  "make it deterministic, backed by code"',
      '  3  "short, clear, crisp"',
      '  4  "explain it like I\'m a kid"',
      '  5  "we good?"',
    ],
    sycophancy: () => ["zsh: command not found: sycophancy", "(he uninstalled it years ago)"],
    "sudo hire ranjeet": () => {
      setTimeout(() => { window.location.href = `mailto:${EMAIL}?subject=Let's%20build%20something`; }, 900);
      return ["[sudo] password for recruiter: ********", "Permission granted. Opening your mail client… 🚀"];
    },
    "rm -rf /": () => ["Nice try. This is production. 🙂"],
    vim: () => ["You entered vim. There is no exit. (just kidding — type exit)"],
    ping: () => ["pong 🏓  (latency: 0ms, he's fast)"],
    coffee: () => ["Brewing… ☕ done. Productivity +42."],
    theme: () => { document.dispatchEvent(new CustomEvent("toggle-theme")); return ["Theme toggled."]; },
  };

  function run(raw) {
    const cmd = raw.trim().replace(/\s+/g, " ");
    if (!cmd) return [];
    if (cmd === "clear") return null;
    if (cmd === "exit") { close(); return []; }
    if (cmd.startsWith("goto ")) {
      const id = cmd.slice(5).toLowerCase();
      const el = SECTIONS.includes(id) && document.getElementById(id);
      if (!el) return [`goto: unknown section '${id}'. Try: ${SECTIONS.join(", ")}`];
      close();
      el.scrollIntoView({ behavior: "smooth" });
      return [];
    }
    if (cmd.startsWith("cat ") && !COMMANDS[cmd]) return [`cat: ${cmd.slice(4)}: No such file. Try 'ls'.`];
    if (cmd.startsWith("sudo") && !COMMANDS[cmd]) return ["Only one sudo command works here. Hint: you want to hire someone."];
    const fn = COMMANDS[cmd];
    return fn ? fn() : [`command not found: ${cmd}. Type 'help'.`];
  }

  let dialog, outEl, inputEl;
  const past = [];
  let pastIdx = 0;

  function print(lines, cls = "") {
    lines.forEach((l) => {
      const p = document.createElement("div");
      p.className = `term__line ${cls}`;
      p.innerHTML = esc(l) || "&nbsp;";
      outEl.appendChild(p);
    });
    outEl.scrollTop = outEl.scrollHeight;
  }

  function open() {
    if (!dialog) return;
    if (typeof dialog.showModal === "function") dialog.showModal(); else dialog.setAttribute("open", "");
    inputEl.focus();
  }
  function close() {
    if (!dialog) return;
    if (typeof dialog.close === "function") dialog.close(); else dialog.removeAttribute("open");
  }

  function complete(value) {
    const all = [...Object.keys(COMMANDS), ...SECTIONS.map((s) => `goto ${s}`), "clear", "exit"];
    const hit = all.filter((c) => c.startsWith(value));
    return hit.length === 1 ? hit[0] : value;
  }

  document.addEventListener("DOMContentLoaded", () => {
    dialog = document.getElementById("terminal");
    if (!dialog) return;
    outEl = dialog.querySelector(".term__out");
    inputEl = dialog.querySelector(".term__input");

    print(["ranjeet-os v9.0 — type 'help' to begin."], "term__line--dim");

    dialog.querySelector("form").addEventListener("submit", (e) => {
      e.preventDefault();
      const value = inputEl.value;
      print([`ranjeet@ranzeet:~$ ${value}`], "term__line--cmd");
      if (value.trim()) { past.push(value); pastIdx = past.length; }
      const res = run(value);
      if (res === null) outEl.innerHTML = ""; else print(res);
      inputEl.value = "";
    });

    inputEl.addEventListener("keydown", (e) => {
      if (e.key === "ArrowUp" && past.length) { pastIdx = Math.max(0, pastIdx - 1); inputEl.value = past[pastIdx]; e.preventDefault(); }
      if (e.key === "ArrowDown" && past.length) { pastIdx = Math.min(past.length, pastIdx + 1); inputEl.value = past[pastIdx] || ""; e.preventDefault(); }
      if (e.key === "Tab") { e.preventDefault(); inputEl.value = complete(inputEl.value); }
    });

    dialog.querySelector(".term__close").addEventListener("click", close);
    dialog.addEventListener("click", (e) => { if (e.target === dialog) close(); });
    document.querySelectorAll("[data-open-terminal]").forEach((b) => b.addEventListener("click", open));

    document.addEventListener("keydown", (e) => {
      const typing = /input|textarea|select/i.test(document.activeElement?.tagName || "");
      if (e.key === "`" && !typing) { e.preventDefault(); open(); }
    });
  });
})();
