(function () {
  "use strict";

  const W = window.WEDDING;
  const TZ = W.timeZone || "Asia/Kolkata";
  const $ = (sel) => document.querySelector(sel);

  /* ───────── Formatting helpers ───────── */
  const fmt = (date, opts) => new Intl.DateTimeFormat("en-GB", { timeZone: TZ, ...opts }).format(date);
  const timeLabel = (date) =>
    fmt(date, { hour: "numeric", minute: "2-digit", hour12: true })
      .replace(/\s?am$/i, " a.m.")
      .replace(/\s?pm$/i, " p.m.");
  const longDate = (date) => fmt(date, { weekday: "long", day: "2-digit", month: "long", year: "numeric" });

  const main = new Date(W.date);

  /* ───────── Fill in text from config ───────── */
  const values = {
    "groom.name": W.groom.name,
    "groom.parents": W.groom.parents,
    "bride.name": W.bride.name,
    "bride.parents": W.bride.parents,
    couple: `${W.groom.name} & ${W.bride.name}`,
    monogram: W.monogram.join(""),
    dayName: fmt(main, { weekday: "long" }),
    dayNum: fmt(main, { day: "2-digit" }),
    monthYear: fmt(main, { month: "long", year: "numeric" }),
    time: timeLabel(main),
    venueShort: `${W.venue.name}, ${W.venue.city}`,
    "venue.address": W.venue.address,
    signature: `With love, ${W.familyName}`,
  };
  document.querySelectorAll("[data-bind]").forEach((el) => {
    const v = values[el.dataset.bind];
    if (v != null) el.textContent = v;
  });
  document.title = `${values.couple} – Wedding invitation`;

  const img = $("#coupleImg");
  img.src = W.coupleImage || "images/couple-placeholder.svg";
  img.alt = values.couple;

  /* ───────── Background music ───────── */
  // Browsers only allow sound after a tap, so it starts from the envelope tap.
  const music = (() => {
    const btn = $("#musicBtn");
    if (!W.music) return { start() {}, preload() {} };
    const audio = new Audio();
    audio.src = W.music;
    audio.loop = true;
    audio.preload = "none";
    const VOLUME = 0.8;
    let mutedByGuest = false, fadeTimer = null;

    const fadeTo = (target, ms, done) => {
      clearInterval(fadeTimer);
      const from = audio.volume, steps = 20;
      let i = 0;
      fadeTimer = setInterval(() => {
        i++;
        audio.volume = Math.min(1, Math.max(0, from + (target - from) * (i / steps)));
        if (i >= steps) { clearInterval(fadeTimer); done && done(); }
      }, ms / steps);
    };
    const setUi = (on) => {
      btn.classList.toggle("muted", !on);
      btn.setAttribute("aria-pressed", String(!on));
      btn.setAttribute("aria-label", on ? "Mute music" : "Play music");
    };
    const play = () => {
      audio.volume = 0;
      // play() must run inside the tap handler, so call it before any await.
      return audio.play().then(() => { setUi(true); fadeTo(VOLUME, 2500); }).catch(() => setUi(false));
    };

    btn.addEventListener("click", () => {
      if (audio.paused) { mutedByGuest = false; play(); }
      else { mutedByGuest = true; setUi(false); fadeTo(0, 400, () => audio.pause()); }
    });

    // Pause when the guest switches to another app or tab; resume when they return.
    let wasPlaying = false;
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) { wasPlaying = !audio.paused; audio.pause(); }
      else if (wasPlaying && !mutedByGuest) audio.play().catch(() => {});
    });

    return {
      // Start buffering once the page is ready, so the song begins right away on tap.
      preload() { audio.preload = "auto"; audio.load(); },
      start() {
        btn.hidden = false;
        if (!mutedByGuest) play();
      },
    };
  })();

  /* ───────── Envelope intro ───────── */
  // Timeline (same as the reference): flap flips and seal fades 0–1s, glow from 0.5s,
  // card rises at 0.9s, zoom into the card from 1.5s, overlay fades from 2.4s,
  // petals and typed names at 2.6s, overlay removed at 3.5s.
  const intro = $("#intro");
  let ready = false, opened = false;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const pageLoaded = document.readyState === "complete"
    ? Promise.resolve()
    : new Promise((r) => addEventListener("load", r, { once: true }));
  Promise.race([
    Promise.all([document.fonts.ready, img.decode().catch(() => 0), pageLoaded, wait(1800)]),
    wait(7000),
  ]).then(() => { ready = true; intro.classList.add("ready"); music.preload(); });

  intro.addEventListener("pointermove", (e) => {
    intro.style.setProperty("--mx", ((e.clientX / innerWidth - 0.5) * 2).toFixed(3));
    intro.style.setProperty("--my", ((e.clientY / innerHeight - 0.5) * 2).toFixed(3));
  });
  intro.addEventListener("click", () => {
    if (!ready || opened) return;
    opened = true;
    intro.classList.add("open");
    music.start();
    setTimeout(() => { startPetals(); playInvitation(); revealVisible(); }, 2600);
    setTimeout(() => {
      document.body.classList.remove("locked");
      window.scrollTo(0, 0);
      enablePaging();
      intro.remove();
    }, 3500);
  });

  // Names type in one letter at a time, then the rest of the invitation follows.
  function typeName(el, start) {
    const text = el.textContent;
    el.setAttribute("aria-label", text);
    el.textContent = "";
    [...text].forEach((ch, i) => {
      const span = document.createElement("span");
      span.className = "ch";
      span.setAttribute("aria-hidden", "true");
      span.textContent = ch === " " ? "\u00a0" : ch;
      el.appendChild(span);
      setTimeout(() => span.classList.add("in"), start + i * 85);
    });
    return start + text.length * 85;
  }
  function playInvitation() {
    const show = (id, ms) => setTimeout(() => $(id).classList.add("in"), ms);
    show("#seqEmblem", 0);
    show("#seqKicker", 500);
    const e1 = typeName($("#groomName"), 900);
    show("#seqGroomParents", e1 + 200);
    show("#seqAmp", e1 + 800);
    const e2 = typeName($("#brideName"), e1 + 1300);
    show("#seqBrideParents", e2 + 200);
    show("#seqRequest", e2 + 900);
    show("#seqCue", e2 + 1600);
  }

  /* ───────── Section-by-section scrolling ───────── */
  // Each wheel turn, swipe or arrow key glides to the next or previous stop.
  // Stops are section tops, plus each event card in the tall events section.
  function enablePaging() {
    const root = document.documentElement;
    root.classList.add("paging");
    const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let animating = false, lockUntil = 0;

    const stops = () => {
      const vh = innerHeight;
      const max = root.scrollHeight - vh;
      const list = [];
      document.querySelectorAll("main > .section").forEach((sec) => {
        const top = sec.getBoundingClientRect().top + scrollY;
        list.push(top);
        if (sec.offsetHeight > vh * 1.05) {
          const cards = sec.querySelectorAll(".event-card");
          if (cards.length) {
            cards.forEach((card) => {
              const r = card.getBoundingClientRect();
              list.push(r.top + scrollY + r.height / 2 - vh / 2);
            });
          } else {
            for (let y = top + vh * 0.8; y < top + sec.offsetHeight - vh; y += vh * 0.8) list.push(y);
          }
        }
      });
      list.push(max);
      const out = [];
      list.map((y) => Math.round(Math.max(0, Math.min(max, y))))
        .sort((a, b) => a - b)
        .forEach((y) => { if (!out.length || y - out[out.length - 1] > vh * 0.25) out.push(y); });
      return out;
    };

    const glide = (to) => {
      const from = scrollY;
      if (Math.abs(to - from) < 2) return;
      if (reduceMotion) { scrollTo(0, to); return; }
      animating = true;
      const dur = 850, t0 = performance.now();
      const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
      const step = (now) => {
        const t = Math.min(1, (now - t0) / dur);
        scrollTo(0, from + (to - from) * ease(t));
        if (t < 1) requestAnimationFrame(step);
        else { animating = false; lockUntil = performance.now() + 250; }
      };
      requestAnimationFrame(step);
    };

    const go = (dir) => {
      const y = scrollY, list = stops();
      const target = dir > 0 ? list.find((s) => s > y + 4) : [...list].reverse().find((s) => s < y - 4);
      if (target != null) glide(target);
    };

    // Mouse wheel and trackpad. Momentum events after a move only extend the lock.
    addEventListener("wheel", (e) => {
      if (e.ctrlKey) return; // pinch-zoom on trackpads
      e.preventDefault();
      const now = performance.now();
      if (animating || now < lockUntil) { lockUntil = Math.max(lockUntil, now + 180); return; }
      if (Math.abs(e.deltaY) < 4) return;
      go(e.deltaY > 0 ? 1 : -1);
    }, { passive: false });

    // Touch swipes. The tassel handles its own drag.
    let touchY = null;
    addEventListener("touchstart", (e) => {
      touchY = e.touches.length === 1 && !e.target.closest(".tassel") ? e.touches[0].clientY : null;
    }, { passive: true });
    addEventListener("touchmove", (e) => {
      if (touchY != null && e.touches.length === 1) e.preventDefault();
    }, { passive: false });
    addEventListener("touchend", (e) => {
      if (touchY == null) return;
      const dy = touchY - e.changedTouches[0].clientY;
      touchY = null;
      if (Math.abs(dy) > 40 && !animating) go(dy > 0 ? 1 : -1);
    });

    // Keyboard
    addEventListener("keydown", (e) => {
      if (e.target.closest("button, a, input, textarea")) {
        if (e.key === " " || e.key === "Enter") return;
      }
      const down = ["ArrowDown", "PageDown", " "], up = ["ArrowUp", "PageUp"];
      if (down.includes(e.key) && !e.shiftKey) { e.preventDefault(); if (!animating) go(1); }
      else if (up.includes(e.key) || (e.key === " " && e.shiftKey)) { e.preventDefault(); if (!animating) go(-1); }
      else if (e.key === "Home") { e.preventDefault(); glide(0); }
      else if (e.key === "End") { e.preventDefault(); const l = stops(); glide(l[l.length - 1]); }
    });
  }

  /* ───────── Falling petals ───────── */
  function startPetals() {
    const box = $("#petals");
    const spawn = () => {
      if (document.hidden) return;
      const p = document.createElement("span");
      p.className = "petal" + (Math.random() < 0.35 ? " white" : "");
      const size = 8 + Math.random() * 8;
      p.style.left = Math.random() * 100 + "vw";
      p.style.width = size + "px";
      p.style.height = size * 0.75 + "px";
      p.style.setProperty("--sway", (Math.random() * 120 - 60).toFixed(0) + "px");
      p.style.animationDuration = 7 + Math.random() * 6 + "s";
      box.appendChild(p);
      p.addEventListener("animationend", () => p.remove());
    };
    for (let i = 0; i < 10; i++) setTimeout(spawn, i * 180);
    setInterval(spawn, 650);
  }

  /* ───────── Scroll reveal ───────── */
  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }),
    { threshold: 0.18 }
  );
  function revealVisible() {
    document.querySelectorAll(".reveal, .event-card").forEach((el) => io.observe(el));
  }

  /* ───────── Save-the-date scroll ───────── */
  const scroll = $("#scroll");
  const cover = $("#cover");
  const roll = $("#roll");
  const tassel = $("#tassel");
  const burst = $("#burst");
  const FULL = 300;
  let startY = null, progress = 0, moved = 0;

  // Cover, roller and tassel all slide down together.
  const setProgress = (p) => {
    progress = Math.max(0, Math.min(1, p));
    const y = `translate3d(0, ${progress * FULL}px, 0)`;
    cover.style.transform = roll.style.transform = tassel.style.transform = y;
  };
  const sparkle = () => {
    const colors = ["#d9b24f", "#f0d995", "#c98f93", "#2a7a63", "#fff"];
    for (let i = 0; i < 22; i++) {
      const dot = document.createElement("i");
      const angle = Math.random() * Math.PI * 2;
      const dist = 60 + Math.random() * 90;
      dot.style.setProperty("--dx", Math.cos(angle) * dist + "px");
      dot.style.setProperty("--dy", Math.sin(angle) * dist + "px");
      dot.style.background = colors[i % colors.length];
      dot.style.animationDelay = Math.random() * 0.15 + "s";
      burst.appendChild(dot);
      setTimeout(() => dot.remove(), 1900);
    }
  };
  const settle = (open) => {
    scroll.classList.remove("dragging");
    scroll.classList.add("animating");
    setProgress(open ? 1 : 0);
    if (open && !scroll.classList.contains("open")) {
      scroll.classList.add("open");
      tassel.setAttribute("aria-label", "Scroll unrolled");
      setTimeout(sparkle, 650);
    }
  };
  tassel.addEventListener("pointerdown", (e) => {
    if (scroll.classList.contains("open")) return;
    startY = e.clientY - progress * FULL; moved = 0;
    tassel.setPointerCapture(e.pointerId);
    scroll.classList.remove("animating");
    scroll.classList.add("dragging");
  });
  tassel.addEventListener("pointermove", (e) => {
    if (startY == null) return;
    const y = e.clientY - startY;
    moved = Math.max(moved, Math.abs(y));
    setProgress(y / FULL);
  });
  const endDrag = () => {
    if (startY == null) return;
    startY = null;
    // A tap, or a pull past a quarter of the way, unrolls it fully.
    settle(moved < 8 || progress > 0.25);
  };
  tassel.addEventListener("pointerup", endDrag);
  tassel.addEventListener("pointercancel", endDrag);
  tassel.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); settle(true); }
  });

  /* ───────── Countdown ───────── */
  const end = new Date(main.getTime() + (W.durationHours || 3) * 3600 * 1000);
  const cd = $("#countdown");
  let timer = null;
  const tick = () => {
    const now = Date.now();
    if (now >= end) {
      // After the wedding: thank guests instead of counting.
      cd.textContent = "Thank you for celebrating with us";
      $("#calendarBtn").hidden = true;
      clearInterval(timer);
      return;
    }
    let s = Math.floor((main - now) / 1000);
    if (s <= 0) { cd.textContent = "The celebration has begun!"; return; }
    const d = Math.floor(s / 86400); s %= 86400;
    const h = Math.floor(s / 3600); s %= 3600;
    const m = Math.floor(s / 60); s %= 60;
    cd.textContent = `${d} days · ${h} hrs · ${m} min · ${s} sec`;
  };
  timer = setInterval(tick, 1000);
  tick();

  /* ───────── Add to calendar (Google Calendar) ───────── */
  const gcal = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  $("#calendarBtn").href =
    "https://calendar.google.com/calendar/render?action=TEMPLATE" +
    "&text=" + encodeURIComponent(`Wedding of ${values.couple}`) +
    "&dates=" + gcal(main) + "/" + gcal(end) +
    "&location=" + encodeURIComponent(W.venue.address) +
    "&details=" + encodeURIComponent("We can’t wait to celebrate with you!");

  /* ───────── Events ───────── */
  const ART = {
    haldi: { bg: "#f6dc8c", dot: "#e2a93b", icon: "✿", svg: `
      <path d="M-10 70 Q60 20 130 50 T280 30" fill="none" stroke="#d98c2b" stroke-width="5"/>
      <g fill="#e3943a"><circle cx="60" cy="140" r="34"/><circle cx="140" cy="160" r="38"/><circle cx="200" cy="120" r="30"/><circle cx="110" cy="95" r="22"/><circle cx="185" cy="72" r="20"/></g>
      <g fill="#f2b65a"><circle cx="60" cy="140" r="18"/><circle cx="140" cy="160" r="20"/><circle cx="200" cy="120" r="15"/><circle cx="110" cy="95" r="11"/><circle cx="185" cy="72" r="10"/></g>` },
    sangeet: { bg: "#e7c1c8", dot: "#a8466a", icon: "♫", svg: `
      <circle cx="130" cy="30" r="4" fill="#f4dc8c"/>
      <g fill="#8f2f55"><circle cx="90" cy="70" r="15"/><path d="M90 85 L55 190 L125 190Z"/><path d="M82 92 L50 40 M98 92 L120 50" stroke="#8f2f55" stroke-width="7" stroke-linecap="round"/></g>
      <g fill="#24574a"><circle cx="170" cy="70" r="15"/><path d="M170 85 L135 190 L205 190Z"/><path d="M162 92 L140 50 M178 92 L210 40" stroke="#24574a" stroke-width="7" stroke-linecap="round"/></g>` },
    vaidik: { bg: "#f1e2c2", dot: "#c4572b", icon: "❂", svg: `
      <path d="M40 60 L130 20 L220 60Z" fill="#c9993f"/>
      <rect x="55" y="60" width="12" height="120" fill="#24574a"/><rect x="193" y="60" width="12" height="120" fill="#24574a"/>
      <path d="M67 80 Q130 120 193 80" fill="none" stroke="#d99a9a" stroke-width="5"/>
      <path d="M130 90 Q108 130 130 150 Q152 130 130 90Z" fill="#e2572b"/>
      <path d="M130 115 Q120 135 130 148 Q140 135 130 115Z" fill="#f6c34a"/>
      <rect x="100" y="152" width="60" height="12" fill="#7a4a24"/>` },
    varmala: { bg: "#d5e8e0", dot: "#c46b6b", icon: "❀", svg: `
      <path d="M10 40 Q130 220 250 30" fill="none" stroke="#b56f72" stroke-width="10" stroke-dasharray="2 10" stroke-linecap="round"/>
      <path d="M10 40 Q130 220 250 30" fill="none" stroke="#5d7d6a" stroke-width="3"/>
      <path d="M130 150 q-14 -12 0 -24 q14 12 0 24z M130 152 q-10 14 0 30 q10 -16 0 -30z" fill="#c75f6a"/>
      <g fill="#fff"><circle cx="40" cy="100" r="7"/><circle cx="215" cy="95" r="7"/><circle cx="150" cy="140" r="5"/></g>` },
    mehendi: { bg: "#d9e4c4", dot: "#6b8a3a", icon: "✋", svg: `
      <g fill="none" stroke="#5b7a2e" stroke-width="3">
        <circle cx="130" cy="110" r="40"/><circle cx="130" cy="110" r="26"/><circle cx="130" cy="110" r="10"/>
        <path d="M130 30 Q150 60 130 70 Q110 60 130 30Z M210 110 Q180 130 170 110 Q180 90 210 110Z M50 110 Q80 90 90 110 Q80 130 50 110Z M130 190 Q110 160 130 150 Q150 160 130 190Z"/>
      </g>` },
    reception: { bg: "#e9dcef", dot: "#7a4a8a", icon: "✦", svg: `
      <g fill="#f4dc8c"><circle cx="40" cy="40" r="3"/><circle cx="210" cy="30" r="4"/><circle cx="120" cy="20" r="2"/><circle cx="80" cy="70" r="2"/><circle cx="190" cy="80" r="3"/></g>
      <path d="M100 190 L110 90 Q105 70 115 60 L120 190Z M160 190 L150 90 Q155 70 145 60 L140 190Z" fill="#7a4a8a"/>
      <path d="M112 70 L148 70" stroke="#c9993f" stroke-width="4"/>` },
  };

  const list = $("#eventList");
  W.events.forEach((ev) => {
    const art = ART[ev.theme] || ART.haldi;
    const d = new Date(ev.date);
    const card = document.createElement("article");
    card.className = "event-card";
    card.style.setProperty("--dot", art.dot);
    card.innerHTML = `
      <div class="event-art" style="background:${art.bg}">
        <svg viewBox="0 0 260 190" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${art.svg}</svg>
        <span class="event-icon" aria-hidden="true">${art.icon}</span>
      </div>
      <div class="event-body">
        <h3 class="event-name"></h3>
        <p class="event-date">${longDate(d)}</p>
        <p class="event-time">${timeLabel(d)}</p>
        <p class="event-venue"></p>
      </div>`;
    card.querySelector(".event-name").textContent = ev.name;
    card.querySelector(".event-venue").textContent = ev.venue || W.venue.name;
    list.appendChild(card);
  });

  /* ───────── Location ───────── */
  const q = encodeURIComponent(W.venue.address);
  $("#directionsBtn").href = `https://www.google.com/maps/dir/?api=1&destination=${q}`;
  const mapCard = $("#mapCard");
  $("#mapLantern").addEventListener("click", () => {
    if (mapCard.classList.contains("open")) return;
    mapCard.classList.add("open");
    const frame = $("#mapFrame");
    frame.src = `https://www.google.com/maps?q=${q}&output=embed`;
    setTimeout(() => mapCard.classList.add("show-map"), 1900);
  });

  const toast = $("#toast");
  const showToast = (msg, ms = 2200) => {
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(showToast.t);
    showToast.t = setTimeout(() => toast.classList.remove("show"), ms);
  };
  $("#copyBtn").addEventListener("click", async () => {
    let copied = false;
    try {
      await navigator.clipboard.writeText(W.venue.address);
      copied = true;
    } catch {
      const ta = document.createElement("textarea");
      ta.value = W.venue.address;
      ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;opacity:0";
      document.body.appendChild(ta);
      ta.select();
      try { copied = document.execCommand("copy"); } catch { copied = false; }
      ta.remove();
    }
    // If copying isn't possible, show the address so the guest can copy it by hand.
    showToast(copied ? "Address copied" : W.venue.address, copied ? 2200 : 6000);
  });
})();
