/* =========================================================
   Portfolio interactions: plain JS, no libraries
   ========================================================= */
// Folder this script is served from, so the same page works at "/" and "/portfolio/".
const ASSET_BASE = document.currentScript ? new URL(".", document.currentScript.src).href : "";

(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = document.documentElement;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* storage blocked */ } },
  };

  const LINKS = {
    github: "https://github.com/werdeveloper",
    linkedin: "https://www.linkedin.com/in/deepchand-jayswal",
    rag: "https://github.com/werdeveloper/local-rag-chatbot",
    llm: "https://github.com/werdeveloper/local-llm-chatbot",
    email: "deepchand.jayswal@gmail.com",
    phone: "+91 98998 06778",
  };

  /* ---------- Accent colour dots ---------- */
  const ACCENTS = ["purple", "blue", "green", "orange"];
  const setAccent = name => {
    if (!ACCENTS.includes(name)) return false;
    if (name === "purple") delete root.dataset.accent; else root.dataset.accent = name;
    $$(".accents button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.accent === name)));
    store.set("accent", name);
    return true;
  };
  setAccent(store.get("accent") || "purple");
  $$(".accents button").forEach(b => b.addEventListener("click", () => setAccent(b.dataset.accent)));

  /* ---------- Nav ---------- */
  const nav = $("#nav");
  const onScroll = () => nav.classList.toggle("is-scrolled", window.scrollY > 10);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  const burger = $("#burger");
  const links = $("#navLinks");
  burger.addEventListener("click", () => {
    const open = links.classList.toggle("is-open");
    burger.setAttribute("aria-expanded", String(open));
  });
  $$("a", links).forEach(a => a.addEventListener("click", () => {
    links.classList.remove("is-open");
    burger.setAttribute("aria-expanded", "false");
  }));

  const spy = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      $$("a", links).forEach(a => a.classList.toggle("is-active", a.getAttribute("href") === `#${e.target.id}`));
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  $$("main section[id]").forEach(s => spy.observe(s));

  /* ---------- Reveal on scroll ---------- */
  const revealer = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add("is-visible"); revealer.unobserve(e.target); }
    });
  }, { threshold: 0.12 });
  const observeReveal = el => revealer.observe(el);
  $$(".reveal").forEach(observeReveal);

  /* ---------- Counters ---------- */
  const counter = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target;
      const end = +el.dataset.count;
      const suffix = el.dataset.suffix || "";
      counter.unobserve(el);
      if (reduceMotion) { el.textContent = end.toLocaleString("en-IN") + suffix; return; }
      const t0 = performance.now();
      const tick = t => {
        const p = Math.min((t - t0) / 1400, 1);
        const v = Math.round(end * (1 - Math.pow(1 - p, 3)));
        el.textContent = v.toLocaleString("en-IN") + (p === 1 ? suffix : "");
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }, { threshold: 0.6 });
  $$("[data-count]").forEach(el => counter.observe(el));

  /* ---------- Typing rotator ---------- */
  const phrases = [
    ["Secure APIs", "Node.js, Express, PostgreSQL"],
    ["React Frontends", "Dashboards, Streaming UIs"],
    ["AI Features", "LLM, RAG, Vector Search"],
    ["Async Systems", "Bull, Redis, Puppeteer"],
    ["Gov-scale Platforms", "MoD, MoE, UKPSC"],
  ];
  const rot = $("#rotator");
  const renderPhrase = (p, n) => {
    const full = `${p[0]} // ${p[1]}`;
    const part = full.slice(0, n);
    const cut = p[0].length;
    rot.innerHTML = part.length <= cut
      ? esc(part)
      : `${esc(part.slice(0, cut))}<span class="sep">${esc(part.slice(cut, cut + 4))}</span>${esc(part.slice(cut + 4))}`;
    return full.length;
  };
  if (reduceMotion) {
    renderPhrase(phrases[0], 999);
  } else {
    let pi = 0, ci = 0, deleting = false;
    const loop = () => {
      const len = renderPhrase(phrases[pi], ci);
      let delay = deleting ? 28 : 55;
      if (!deleting && ci === len) { deleting = true; delay = 1800; }
      else if (deleting && ci === 0) { deleting = false; pi = (pi + 1) % phrases.length; delay = 350; }
      ci += deleting ? -1 : 1;
      if (ci < 0) ci = 0;
      setTimeout(loop, delay);
    };
    loop();
  }

  /* ---------- Uptime (career clock since Dec 2017) ---------- */
  const careerStart = new Date("2017-12-01T09:00:00+05:30").getTime();
  const pad = n => String(n).padStart(2, "0");
  const uptimeEl = $("#uptime");
  const tickUptime = () => {
    let s = Math.floor((Date.now() - careerStart) / 1000);
    const d = Math.floor(s / 86400); s %= 86400;
    const h = Math.floor(s / 3600); s %= 3600;
    const m = Math.floor(s / 60); s %= 60;
    uptimeEl.textContent = `${d.toLocaleString("en-IN")}d ${pad(h)}:${pad(m)}:${pad(s)}`;
  };
  tickUptime();
  setInterval(tickUptime, 1000);

  /* ---------- Live requests/sec chart (demo data) ---------- */
  const canvas = $("#rpsChart");
  const ctx = canvas.getContext("2d");
  const rpsEl = $("#rps");
  const points = Array.from({ length: 48 }, (_, i) => 55 + Math.sin(i / 5) * 12 + Math.random() * 8);
  const sizeCanvas = () => {
    const dpr = window.devicePixelRatio || 1;
    const r = canvas.getBoundingClientRect();
    canvas.width = Math.max(1, r.width * dpr);
    canvas.height = Math.max(1, r.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  const draw = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const cs = getComputedStyle(root);
    const acc = cs.getPropertyValue("--accent").trim();
    const accRgb = cs.getPropertyValue("--accent-rgb").trim();
    ctx.clearRect(0, 0, w, h);
    // grid
    ctx.strokeStyle = "rgba(255,255,255,0.04)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= w; x += w / 12) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 0; y <= h; y += h / 4) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    // line
    const max = 120, step = w / (points.length - 1);
    const xy = points.map((v, i) => [i * step, h - (v / max) * h]);
    const fill = ctx.createLinearGradient(0, 0, 0, h);
    fill.addColorStop(0, `rgba(${accRgb},0.35)`);
    fill.addColorStop(1, `rgba(${accRgb},0)`);
    ctx.beginPath();
    xy.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath();
    ctx.fillStyle = fill; ctx.fill();
    ctx.beginPath();
    xy.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.strokeStyle = acc; ctx.lineWidth = 2; ctx.lineJoin = "round"; ctx.stroke();
    const [lx, ly] = xy[xy.length - 1];
    ctx.beginPath(); ctx.arc(lx - 3, ly, 4, 0, Math.PI * 2); ctx.fillStyle = "#fff"; ctx.fill();
    rpsEl.textContent = `${points[points.length - 1].toFixed(1)} req/s`;
  };
  sizeCanvas(); draw();
  window.addEventListener("resize", () => { sizeCanvas(); draw(); });
  if (!reduceMotion) {
    setInterval(() => {
      if (document.hidden) return;
      const last = points[points.length - 1];
      const next = Math.min(105, Math.max(20, last + (Math.random() - 0.5) * 14 + (60 - last) * 0.08));
      points.push(next); points.shift();
      draw();
    }, 700);
  }

  /* ---------- Interactive shell ---------- */
  const out = $("#shellOut");
  const input = $("#shellInput");
  const history = [];
  let hIdx = 0;
  const print = (html, cls = "") => {
    const p = document.createElement("p");
    if (cls) p.className = cls;
    p.innerHTML = html; // only trusted strings below; user input is escaped
    out.appendChild(p);
    out.scrollTop = out.scrollHeight;
  };
  const a = (href, text) => `<a href="${href}" target="_blank" rel="noopener">${text}</a>`;
  const commands = {
    help: () => [
      "Available commands:",
      "  <span class='k'>about</span>       who I am",
      "  <span class='k'>skills</span>      tech stack",
      "  <span class='k'>ai</span>          my AI projects",
      "  <span class='k'>projects</span>    government platforms",
      "  <span class='k'>experience</span>  work history",
      "  <span class='k'>contact</span>     phone, email, links",
      "  <span class='k'>resume</span>      download my resume",
      "  <span class='k'>theme</span> &lt;purple|blue|green|orange&gt;",
      "  <span class='k'>clear</span>       clear the screen",
    ].join("\n"),
    about: () => "Deepchand Jayswal: Senior Full Stack Developer, 9 years.\nNode.js + React.js. Secure platforms for MoD, MoE, MoMA and UKPSC.\nNow building AI features with LLMs and RAG.",
    skills: () => "<span class='k'>frontend</span>  React.js, Hooks, Vite\n<span class='k'>backend</span>   Node.js, Express, REST, Joi\n<span class='k'>data</span>      PostgreSQL, MySQL, Redis, Sequelize\n<span class='k'>ai</span>        Llama 3, RAG, LangChain, ChromaDB\n<span class='k'>devops</span>    Docker, CI/CD, AWS, Sentry",
    ai: () => `1. Local RAG Chatbot  → ${a(LINKS.rag, "github")}\n   chat with your PDFs, cited answers, ChromaDB\n2. Local LLM Chatbot  → ${a(LINKS.llm, "github")}\n   streaming Llama 3 chat, React + Node/FastAPI`,
    projects: () => "IBAMS      Ministry of Defence (5,000+ officers)\nUKPSC      Recruitment portal\nNCF/SDMS   Ministry of Education\nNILP       National literacy survey\nMSEMIS     Ministry of Minority Affairs",
    experience: () => "2021 → now   Senior Software Developer, NetProphets\n2017 → 2021  Senior Software Engineer, Hannu Tech",
    contact: () => `mobile    <a href="tel:+919899806778">${LINKS.phone}</a>\nemail     <a href="mailto:${LINKS.email}">${LINKS.email}</a>\nlinkedin  ${a(LINKS.linkedin, "in/deepchand-jayswal")}\ngithub    ${a(LINKS.github, "github.com/werdeveloper")}`,
    resume: () => { const l = document.createElement("a"); l.href = ASSET_BASE + "resume.pdf"; l.download = ""; l.click(); return "Downloading resume.pdf ..."; },
    whoami: () => "a recruiter, probably 👀  Try <span class='k'>sudo hire-me</span>",
    "sudo hire-me": () => { setTimeout(() => $("#contact").scrollIntoView({ behavior: "smooth" }), 600); return "Permission granted ✓ Opening contact ..."; },
    clear: () => { out.innerHTML = ""; return null; },
  };
  const run = raw => {
    const cmd = raw.trim().replace(/\s+/g, " ");
    if (!cmd) return;
    print(esc(cmd), "cmd");
    history.push(cmd); hIdx = history.length;
    const [name, arg] = cmd.toLowerCase().split(" ");
    if (name === "theme") {
      print(setAccent(arg) ? `Accent set to <span class='k'>${esc(arg)}</span>` : "Usage: theme purple|blue|green|orange");
      return;
    }
    const fn = commands[cmd.toLowerCase()] || commands[name];
    if (!fn) { print(`command not found: ${esc(name)}. Type <span class='k'>help</span>`); return; }
    const res = fn();
    if (res) print(res);
  };
  $("#shellForm").addEventListener("submit", e => { e.preventDefault(); run(input.value); input.value = ""; });
  input.addEventListener("keydown", e => {
    if (e.key === "ArrowUp" && hIdx > 0) { input.value = history[--hIdx]; e.preventDefault(); }
    if (e.key === "ArrowDown") { hIdx = Math.min(history.length, hIdx + 1); input.value = history[hIdx] || ""; e.preventDefault(); }
  });
  $("#shell").addEventListener("click", e => { if (!e.target.closest("a")) input.focus({ preventScroll: true }); });

  /* ---------- Cursor ring (mouse devices only) ---------- */
  if (window.matchMedia("(pointer: fine)").matches && !reduceMotion) {
    const ring = document.createElement("div"); ring.className = "cursor";
    const dot = document.createElement("div"); dot.className = "cursor-dot";
    document.body.append(ring, dot);
    let mx = -100, my = -100, rx = -100, ry = -100;
    window.addEventListener("pointermove", e => {
      mx = e.clientX; my = e.clientY;
      dot.style.transform = `translate(${mx}px, ${my}px) translate(-50%, -50%)`;
      ring.classList.toggle("is-hover", !!e.target.closest("a, button, input, .project"));
    }, { passive: true });
    const follow = () => {
      rx += (mx - rx) * 0.18; ry += (my - ry) * 0.18;
      ring.style.transform = `translate(${rx}px, ${ry}px) translate(-50%, -50%)`;
      requestAnimationFrame(follow);
    };
    follow();
  }

  /* ---------- Request pipeline ---------- */
  const stages = [
    { title: "Client request", desc: "A web, mobile or intranet client calls the API. Every request carries a JWT, and sensitive calls are also signed so the payload can't be changed on the way.",
      code: `<span class="c-com">// client sends a signed request</span>
POST /v1/allotment/preferences
<span class="c-key">Authorization</span>: Bearer &lt;jwt&gt;
<span class="c-key">X-Signature</span>: <span class="c-str">hmac_sha256(body, secret)</span>
<span class="c-key">X-Timestamp</span>: <span class="c-num">1764400000</span>` },
    { title: "Helmet + rate limiting", desc: "The first gate. Helmet sets secure HTTP headers, and the rate limiter stops brute-force attacks on OTP and login before they reach business logic.",
      code: `app.<span class="c-key">use</span>(helmet());
app.<span class="c-key">use</span>(<span class="c-str">"/auth"</span>, rateLimit({
  windowMs: <span class="c-num">15 * 60 * 1000</span>,
  max: <span class="c-num">5</span>, <span class="c-com">// 5 OTP tries per 15 min</span>
}));` },
    { title: "JWT + role-based access", desc: "Who are you, and are you allowed to do this? The token is verified, then the user's role is checked against the route's permission list.",
      code: `router.<span class="c-key">post</span>(<span class="c-str">"/allot"</span>,
  verifyJwt,
  allowRoles(<span class="c-str">"ADMIN"</span>, <span class="c-str">"ALLOTMENT_OFFICER"</span>),
  validate(allotSchema),
  controller.allot
);` },
    { title: "Joi validation", desc: "Bad input never reaches the database. Every body, query and param is checked against a schema, and every error comes back in the same response shape.",
      code: `<span class="c-key">const</span> allotSchema = Joi.object({
  officerId: Joi.number().integer().required(),
  houseType: Joi.string().valid(<span class="c-str">"II"</span>, <span class="c-str">"III"</span>, <span class="c-str">"IV"</span>),
  preferences: Joi.array().max(<span class="c-num">10</span>).unique(),
});` },
    { title: "Service layer + transaction", desc: "Business rules such as the allotment engine run here. All writes happen inside one Sequelize transaction: either everything commits or nothing does.",
      code: `<span class="c-key">await</span> sequelize.transaction(<span class="c-key">async</span> (t) =&gt; {
  <span class="c-key">const</span> house = <span class="c-key">await</span> pickByRules(officer, { t });
  <span class="c-key">await</span> Allotment.create({ house, officer }, { t });
  <span class="c-key">await</span> AuditLog.create({ action: <span class="c-str">"ALLOT"</span> }, { t });
}); <span class="c-com">// any error → full rollback</span>` },
    { title: "Encrypted storage", desc: "PII like Aadhaar, phone and address is encrypted field by field with AES-256-CBC before it's saved, so even a leaked database dump can't be read.",
      code: `<span class="c-key">const</span> iv = crypto.randomBytes(<span class="c-num">16</span>);
<span class="c-key">const</span> c = crypto.createCipheriv(<span class="c-str">"aes-256-cbc"</span>, KEY, iv);
row.mobile = iv.toString(<span class="c-str">"hex"</span>) + <span class="c-str">":"</span> +
  c.update(mobile, <span class="c-str">"utf8"</span>, <span class="c-str">"hex"</span>) + c.final(<span class="c-str">"hex"</span>);` },
    { title: "Bull queue (async work)", desc: "Slow work like PDF letters, SMS, email and push notifications goes to a Redis-backed Bull queue. The API replies right away and workers retry failed jobs.",
      code: `<span class="c-key">await</span> letterQueue.add(<span class="c-str">"allotment-letter"</span>,
  { allotmentId },
  { attempts: <span class="c-num">3</span>, backoff: { type: <span class="c-str">"exponential"</span>, delay: <span class="c-num">5000</span> } }
);
<span class="c-com">// worker: Puppeteer → PDF → S3 → SMS + email</span>` },
  ];
  const stageBtns = $$(".stage");
  const packet = $(".packet");
  const track = $(".pipeline__track");
  const detail = $("#stageDetail");
  let current = 0, autoTimer = null;
  const setStage = i => {
    current = i;
    stageBtns.forEach((b, idx) => {
      b.classList.toggle("is-active", idx === i);
      b.classList.toggle("is-done", idx < i);
      b.setAttribute("aria-selected", String(idx === i));
    });
    $("#stageTitle").textContent = stages[i].title;
    $("#stageDesc").textContent = stages[i].desc;
    $("#stageCode").innerHTML = stages[i].code; // static, trusted content
    detail.classList.remove("fade-swap"); void detail.offsetWidth; detail.classList.add("fade-swap");
    const tr = track.getBoundingClientRect(), br = stageBtns[i].getBoundingClientRect();
    packet.style.left = `${br.left - tr.left + br.width / 2}px`;
  };
  const stopAuto = () => { if (autoTimer) clearInterval(autoTimer); autoTimer = null; };
  const startAuto = () => { if (reduceMotion) return; stopAuto(); autoTimer = setInterval(() => setStage((current + 1) % stages.length), 4200); };
  stageBtns.forEach((b, i) => b.addEventListener("click", () => { stopAuto(); setStage(i); }));
  setStage(0);
  window.addEventListener("resize", () => setStage(current));
  new IntersectionObserver(([e]) => (e.isIntersecting ? startAuto() : stopAuto()), { threshold: 0.4 }).observe($("#pipeline"));

  /* ---------- Government projects ---------- */
  const projects = [
    { id: "ibams", featured: true, cat: "defence", client: "Ministry of Defence", badge: "Flagship",
      title: "IBAMS", full: "Internet Based Accommodation Management System",
      summary: "National portal that manages pool-housing allotment for Armed Forces officers in Delhi, used by 5,000+ officers and administrators.",
      points: [
        "Built allotment workflows: offers, allotment, garage allotment, NDC, inventory and MES/CPWD reporting.",
        "Implemented OTP + captcha login and a rule-based allotment engine used by officers and administrators.",
        "Protected PII with AES-256 encryption, JWT auth, rate limiting and audit logs, with all DB writes inside Sequelize transactions.",
        "Built Bull + Redis background jobs for PDF letters, SMS, email and push notifications.",
        "Built bidirectional offline (intranet) to online sync between deployments.",
        "Added an AI chatbot agent that helps officers fill in their housing preferences.",
      ],
      tags: ["Node.js", "Express", "MySQL", "Sequelize", "Redis", "Bull", "AI agent", "LLM", "Puppeteer", "AES-256", "JWT"] },
    { id: "ukpsc", cat: "recruitment", client: "Uttarakhand PSC", badge: "Recruitment",
      title: "UKPSC", full: "Online Recruitment Portal",
      summary: "State recruitment portal where candidates register and apply for exams, and admins manage exams and applications.",
      points: [
        "Developed candidate registration and admin dashboard modules for exam enrollment and management.",
        "Implemented API request signing and authentication to protect request data from tampering.",
        "Improved data modelling and reliability through testing and validation.",
      ],
      tags: ["Node.js", "Express", "Sequelize", "Request signing", "JWT"] },
    { id: "ncf", cat: "education", client: "Ministry of Education", badge: "Education",
      title: "NCF / SDMS", full: "National Curriculum Framework · Student Database Management System",
      summary: "Education platforms with multi-level user roles and data dashboards to support policy decisions.",
      points: [
        "Developed user management with multi-level roles and permissions.",
        "Implemented CI/CD pipelines to automate deployments.",
        "Delivered dashboard summaries and data visualisations, and cut time-to-market for updates.",
      ],
      tags: ["Node.js", "Directus", "PostgreSQL", "Docker", "CI/CD", "RBAC"] },
    { id: "nilp", cat: "education", client: "Ministry of Education", badge: "National survey",
      title: "NILP", full: "New India Literacy Programme",
      summary: "National-scale literacy survey platform used through both web and mobile clients.",
      points: [
        "Built RESTful survey APIs and user management for web and mobile clients.",
        "Designed data models for large-scale survey data.",
        "Led the backend team that delivered the platform.",
      ],
      tags: ["Node.js", "REST APIs", "Data modelling", "Team lead"] },
    { id: "msemis", cat: "welfare", client: "Ministry of Minority Affairs", badge: "MIS",
      title: "MSEMIS", full: "Management Information System",
      summary: "MIS platform with web and mobile apps for the Ministry of Minority Affairs.",
      points: [
        "Developed RESTful APIs for user management, used by both mobile and web clients.",
        "Contributed to data modelling.",
        "Led the backend developers on the project.",
      ],
      tags: ["Node.js", "Directus", "PostgreSQL", "Mobile APIs", "Team lead"] },
  ];
  const grid = $("#projectGrid");
  const arrow = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`;
  grid.innerHTML = projects.map(p => `
    <button class="project reveal${p.featured ? " is-featured" : ""}" data-id="${p.id}" data-cat="${p.cat}">
      <div class="project__top"><span class="project__client">${esc(p.client)}</span><span class="project__badge">${esc(p.badge)}</span></div>
      <h3>${esc(p.title)}<small>${esc(p.full)}</small></h3>
      <p>${esc(p.summary)}</p>
      <div class="tags">${p.tags.slice(0, p.featured ? 8 : 4).map(t => `<span>${esc(t)}</span>`).join("")}</div>
      <span class="project__more">View details ${arrow}</span>
    </button>`).join("");
  $$(".project", grid).forEach(observeReveal);

  grid.addEventListener("pointermove", e => {
    const card = e.target.closest(".project");
    if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty("--mx", `${e.clientX - r.left}px`);
    card.style.setProperty("--my", `${e.clientY - r.top}px`);
  });
  $$(".chip").forEach(chip => chip.addEventListener("click", () => {
    $$(".chip").forEach(c => c.classList.toggle("is-active", c === chip));
    const f = chip.dataset.filter;
    $$(".project", grid).forEach(card => {
      const show = f === "all" || card.dataset.cat === f;
      card.classList.toggle("is-hidden", !show);
      card.classList.toggle("is-featured", show && f === "all" && card.dataset.id === "ibams");
    });
  }));

  const modal = $("#projectModal");
  grid.addEventListener("click", e => {
    const card = e.target.closest(".project");
    if (!card) return;
    const p = projects.find(x => x.id === card.dataset.id);
    $("#modalClient").textContent = p.client;
    $("#modalTitle").textContent = `${p.title} · ${p.full}`;
    $("#modalSummary").textContent = p.summary;
    $("#modalPoints").innerHTML = p.points.map(x => `<li>${esc(x)}</li>`).join("");
    $("#modalTags").innerHTML = p.tags.map(t => `<span>${esc(t)}</span>`).join("");
    modal.showModal();
  });
  $("#modalClose").addEventListener("click", () => modal.close());
  modal.addEventListener("click", e => { if (e.target === modal) modal.close(); });

  /* ---------- Copy email ---------- */
  const copyBtn = $("#copyEmail");
  const hint = $("#copyHint");
  copyBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(LINKS.email);
      hint.textContent = "Copied ✓";
      setTimeout(() => (hint.textContent = "Email · click to copy"), 1800);
    } catch {
      window.location.href = `mailto:${LINKS.email}`;
    }
  });

  $("#year").textContent = new Date().getFullYear();
})();
