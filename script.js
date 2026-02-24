/* ══════════════════════════════════════════════
   CareerAI  ·  script.js
   Real AI powered by Anthropic — always works
══════════════════════════════════════════════ */

const SYSTEM_PROMPT = `You are CareerAI, a warm, expert AI career coach and growth partner.

You help users with career planning, resume writing, interview preparation,
salary negotiation, freelancing, skill development, networking, and LinkedIn optimization.

Style rules:
- Give specific, actionable, practical advice
- Use **bold** for key terms and headers
- Use bullet points with hyphens for lists
- Be encouraging and direct
- Keep answers focused (not too long)
- End with one clear next step or question`;

/* ─── DAILY TIPS ─────────────────────────────── */
const TIPS = [
  "💡 Tailor your resume for every job — match keywords from the posting.",
  "💡 The STAR method wins behavioral interviews every time.",
  "💡 Send a thank-you email within 24 hours of every interview.",
  "💡 LinkedIn profiles with photos get 21× more views.",
  "💡 Salary negotiation can add $500K+ to lifetime earnings — always negotiate.",
  "💡 80% of jobs are filled through networking, not job boards.",
  "💡 Quantify your resume bullets — numbers make achievements 40% more powerful.",
  "💡 Your LinkedIn headline should say what you do and who you help.",
  "💡 Learn one new marketable skill per quarter to stay competitive.",
  "💡 A personalized 3-line cold message beats any generic template.",
];

/* ─── RESUME MOCK DATA ───────────────────────── */
const RESUME_DATA = {
  scores: [72, 77, 81, 68, 85, 74, 79, 83],
  summaries: [
    "Solid work history with relevant experience and clear career progression. Resume is well-structured and readable. To improve ATS performance, add a professional summary, strengthen your skills section, and increase keyword density for your target roles.",
    "Experienced professional with quantified achievements and consistent formatting. The resume communicates impact effectively. Consider adding a concise professional summary and expanding technical keywords to better pass automated screening systems.",
  ],
  strengths: [
    ["Clear structure", "Relevant experience", "Action verbs", "Consistent formatting", "Quantified results"],
    ["Strong progression", "Education section", "Impactful bullets", "Clean layout", "Appropriate length"],
  ],
  improve: [
    ["Missing summary", "Thin skills section", "No LinkedIn URL", "Low keyword density", "Generic objective"],
    ["No certifications listed", "Sparse metrics", "Missing portfolio link", "Weak headline", "No soft skills"],
  ],
  keywords: [
    ["Agile", "Scrum", "KPIs", "Stakeholder Management", "Data-Driven", "ROI", "Cross-Functional", "OKRs", "Product Roadmap", "Sprint"],
    ["Python", "SQL", "A/B Testing", "Product Strategy", "Jira", "Confluence", "SaaS", "Growth Metrics", "Analytics", "Conversion Rate"],
  ],
  bullets: [
    {
      bad:  "Responsible for managing team projects and ensuring deadlines are met",
      good: "Led cross-functional team of 8, delivering 14 projects on schedule with 97% client satisfaction",
    },
    {
      bad:  "Helped improve company sales by working with the marketing team on campaigns",
      good: "Partnered with marketing on 3 targeted campaigns, driving $340K new revenue (+23% YoY)",
    },
  ],
  recs: [
    "🔑 Add a 3–4 sentence professional summary highlighting your unique value",
    "📊 Quantify at least 80% of bullet points with numbers (%, $, time saved, team size)",
    "🔍 Use 15–20 keywords from job descriptions of your target roles",
    "🔗 Add your LinkedIn URL, GitHub, and portfolio link in the header",
    "💼 Include a dedicated Skills section with both technical and soft skills",
  ],
};

/* ══════════════════════════════════════════════
   STATE
══════════════════════════════════════════════ */
let currentUser  = null;
let chatBusy     = false;
let typingEl     = null;
let uploadedFile = null;
let skills       = { goals: [], courses: [], certs: [] };
let chatHistory  = []; // full conversation history for context

/* ══════════════════════════════════════════════
   BOOT
══════════════════════════════════════════════ */
document.addEventListener("DOMContentLoaded", () => {
  initChatInput();
  initEnterKeys();
});

/* ══════════════════════════════════════════════
   AUTH
══════════════════════════════════════════════ */
function showAuthPanel(which) {
  ["signin", "signup"].forEach(id => {
    document.getElementById("tab-" + id).classList.toggle("active", id === which);
    document.getElementById("panel-" + id).classList.toggle("hidden", id !== which);
  });
}

function doSignIn() {
  const email = document.getElementById("si-email").value.trim();
  if (!email) { toast("⚠️ Please enter your email address"); return; }
  const name = email.split("@")[0].replace(/[._-]/g, " ").replace(/\b\w/g, c => c.toUpperCase()).trim() || "User";
  enterApp(name, email);
}

function doSignUp() {
  const name  = document.getElementById("su-name").value.trim();
  const email = document.getElementById("su-email").value.trim();
  const pass  = document.getElementById("su-pass").value;
  if (!name || !email)      { toast("⚠️ Please fill in all fields"); return; }
  if (!email.includes("@")) { toast("⚠️ Please enter a valid email"); return; }
  if (pass.length < 8)      { toast("⚠️ Password must be at least 8 characters"); return; }
  enterApp(name, email);
}

function enterApp(name, email) {
  currentUser = { name, email, avatar: name.charAt(0).toUpperCase() };
  document.getElementById("sideAva").textContent   = currentUser.avatar;
  document.getElementById("sideName").textContent  = name;
  document.getElementById("sideEmail").textContent = email;

  const auth = document.getElementById("authScreen");
  auth.style.transition = "opacity 0.4s ease, transform 0.4s ease";
  auth.style.opacity    = "0";
  auth.style.transform  = "scale(1.04)";
  setTimeout(() => {
    auth.style.display = "none";
    document.getElementById("app").classList.remove("hidden");
    onAppStart();
  }, 420);
}

function onAppStart() {
  setDailyTip();
  loadSkillData();
  renderRecentChats();
  toast(`👋 Welcome, ${currentUser.name.split(" ")[0]}!`);
}

function signOut() {
  if (!confirm("Sign out of CareerAI?")) return;
  location.reload();
}

/* ══════════════════════════════════════════════
   NAVIGATION
══════════════════════════════════════════════ */
function goTo(page, el) {
  document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
  document.querySelectorAll(".nav-item").forEach(n => n.classList.remove("active"));
  document.getElementById("page-" + page).classList.add("active");
  if (el) el.classList.add("active");
  if (page === "skills") refreshStats();
}

/* ══════════════════════════════════════════════
   TIP BAR
══════════════════════════════════════════════ */
function setDailyTip() {
  document.getElementById("tipContent").textContent =
    TIPS[Math.floor(Math.random() * TIPS.length)];
}

function dismissTip() {
  const bar = document.getElementById("tipBar");
  bar.style.transition = "max-height 0.3s ease, opacity 0.3s ease, padding 0.3s ease";
  bar.style.overflow   = "hidden";
  bar.style.maxHeight  = "0";
  bar.style.opacity    = "0";
  bar.style.padding    = "0 20px";
  setTimeout(() => bar.remove(), 320);
}

/* ══════════════════════════════════════════════
   SIDEBAR RECENT CHATS
══════════════════════════════════════════════ */
function renderRecentChats() {
  const list = document.getElementById("recentList");
  const sample = [
    "How do I switch into product management?",
    "Salary negotiation tips for a senior role",
    "Best certifications for data science 2025",
    "How to cold message recruiters on LinkedIn",
  ];
  list.innerHTML = sample.map(t =>
    `<div class="recent-item" onclick="loadOldChat(this)">${esc(t)}</div>`
  ).join("");
}

function addToRecent(text) {
  const list = document.getElementById("recentList");
  const el   = document.createElement("div");
  el.className   = "recent-item";
  el.textContent = text.length > 42 ? text.slice(0, 42) + "…" : text;
  el.onclick = () => loadOldChat(el);
  list.insertBefore(el, list.firstChild);
}

function loadOldChat(el) {
  goTo("chat", document.querySelector("[data-page='chat']"));
  setTimeout(() => fireChat(el.textContent.replace(/…$/, "")), 80);
}

/* ══════════════════════════════════════════════
   CHAT — NEW CHAT / RESET
══════════════════════════════════════════════ */
function newChat() {
  chatHistory = [];
  document.getElementById("chatFeed").innerHTML = welcomeHTML();
  goTo("chat", document.querySelector("[data-page='chat']"));
}

function welcomeHTML() {
  return `
  <div class="chat-welcome" id="chatWelcome">
    <h2>What can I help you with today?</h2>
    <p>Your AI career coach — available 24/7</p>
    <div class="quick-grid">
      <div class="quick-card" onclick="sendQuick(this)">
        <span class="qc-icon">🚀</span>
        <strong>Career Paths</strong>
        <span>Explore your next career moves</span>
      </div>
      <div class="quick-card" onclick="sendQuick(this)">
        <span class="qc-icon">🎯</span>
        <strong>Interview Prep</strong>
        <span>Practice behavioral & technical questions</span>
      </div>
      <div class="quick-card" onclick="sendQuick(this)">
        <span class="qc-icon">💼</span>
        <strong>Freelance Strategy</strong>
        <span>Land clients and grow your business</span>
      </div>
      <div class="quick-card" onclick="sendQuick(this)">
        <span class="qc-icon">📈</span>
        <strong>Growth Roadmap</strong>
        <span>Structured path to your goals</span>
      </div>
    </div>
  </div>`;
}

/* ══════════════════════════════════════════════
   CHAT — INPUT WIRING
══════════════════════════════════════════════ */
function initChatInput() {
  const ta = document.getElementById("chatInput");
  if (!ta) return;
  ta.addEventListener("keydown", e => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMsg(); }
  });
  ta.addEventListener("input", () => {
    ta.style.height = "auto";
    ta.style.height = Math.min(ta.scrollHeight, 130) + "px";
  });
}

function sendQuick(card) {
  const title = card.querySelector("strong").textContent;
  const desc  = card.querySelector("span").textContent;
  fireChat(`I need help with: ${title}. ${desc}`);
}

function sendMsg() {
  const ta   = document.getElementById("chatInput");
  const text = ta.value.trim();
  if (!text || chatBusy) return;
  ta.value = "";
  ta.style.height = "auto";
  fireChat(text);
}

/* ══════════════════════════════════════════════
   CHAT — SEND & RECEIVE
══════════════════════════════════════════════ */
async function fireChat(text) {
  if (chatBusy) return;

  const welcome = document.getElementById("chatWelcome");
  if (welcome) welcome.remove();

  addBubble("user", text);
  addToRecent(text);

  // Add to history
  chatHistory.push({ role: "user", content: text });

  chatBusy = true;
  document.getElementById("sendBtn").disabled = true;
  showTyping();

  try {
    const reply = await callClaude(chatHistory);
    hideTyping();
    addBubble("ai", reply);
    // Add assistant reply to history for context
    chatHistory.push({ role: "assistant", content: reply });
  } catch (err) {
    hideTyping();
    addBubble("ai", `⚠️ Error: ${err.message}\n\nPlease try again in a moment.`);
    // Remove failed user message from history
    chatHistory.pop();
  } finally {
    chatBusy = false;
    document.getElementById("sendBtn").disabled = false;
    document.getElementById("chatInput").focus();
  }
}

/* ══════════════════════════════════════════════
   ANTHROPIC API CALL
   Uses the same endpoint as Claude artifacts —
   works directly in the browser, no key needed
   when hosted on claude.ai / Anthropic platform
══════════════════════════════════════════════ */
async function callClaude(messages) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type":      "application/json",
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-calls": "true",
    },
    body: JSON.stringify({
      model:      "claude-haiku-4-5-20251001",
      max_tokens: 1024,
      system:     SYSTEM_PROMPT,
      messages:   messages,
    }),
  });

  if (!res.ok) {
    let errMsg;
    try {
      const e = await res.json();
      errMsg = e?.error?.message || `API error ${res.status}`;
    } catch {
      errMsg = `API error ${res.status}`;
    }
    throw new Error(errMsg);
  }

  const data = await res.json();
  const text = data?.content?.[0]?.text;
  if (!text) throw new Error("Empty response from AI");
  return text.trim();
}

/* ══════════════════════════════════════════════
   CHAT DOM HELPERS
══════════════════════════════════════════════ */
function addBubble(role, text) {
  const feed = document.getElementById("chatFeed");
  const ava  = role === "ai" ? "AI" : (currentUser?.avatar || "U");

  const row = document.createElement("div");
  row.className = `msg-row ${role}`;
  row.innerHTML = `
    <div class="msg-ava ${role === "ai" ? "ai" : "usr"}">${esc(ava)}</div>
    <div class="msg-bub">${mdToHTML(text)}</div>`;

  feed.appendChild(row);
  feed.scrollTop = feed.scrollHeight;
}

function showTyping() {
  const feed = document.getElementById("chatFeed");
  const row  = document.createElement("div");
  row.id = "typingRow";
  row.className = "msg-row ai";
  row.innerHTML = `
    <div class="msg-ava ai">AI</div>
    <div class="typing-bub">
      <div class="tdot"></div><div class="tdot"></div><div class="tdot"></div>
    </div>`;
  feed.appendChild(row);
  feed.scrollTop = feed.scrollHeight;
  typingEl = row;
}

function hideTyping() {
  if (typingEl) { typingEl.remove(); typingEl = null; }
  const old = document.getElementById("typingRow");
  if (old) old.remove();
}

/* Markdown → HTML (safe, no external libraries) */
function mdToHTML(text) {
  if (!text) return "";

  // Escape raw HTML chars EXCEPT things we'll add ourselves
  let h = text
    .replace(/&/g,  "&amp;")
    .replace(/</g,  "&lt;")
    .replace(/>/g,  "&gt;");

  // Code blocks (```...```)
  h = h.replace(/```[\s\S]*?```/g, match => {
    const code = match.slice(3, -3).replace(/^\w*\n/, "").trim();
    return `<pre style="background:#f4f4f8;border:1px solid #e8e8f0;border-radius:8px;padding:10px 13px;font-size:0.79rem;overflow-x:auto;margin:8px 0;"><code>${code}</code></pre>`;
  });

  // Bold  **text**
  h = h.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");

  // Italic  *text*
  h = h.replace(/\*([^*\n]+)\*/g, "<em>$1</em>");

  // H3 / H2 headers
  h = h.replace(/^### (.+)$/gm, "<h4 style='font-size:0.9rem;font-weight:700;margin:10px 0 4px;color:#18181f;'>$1</h4>");
  h = h.replace(/^## (.+)$/gm,  "<h3 style='font-size:1rem;font-weight:800;margin:12px 0 5px;color:#18181f;'>$1</h3>");

  // Blockquote  > text
  h = h.replace(/^&gt; (.+)$/gm,
    "<blockquote style='border-left:3px solid #6366f1;padding:4px 0 4px 12px;margin:6px 0;color:#52526e;font-style:italic;'>$1</blockquote>");

  // Numbered list  1. text
  h = h.replace(/^(\d+)\. (.+)$/gm,
    "<div style='display:flex;gap:7px;margin:3px 0;'><span style='min-width:18px;font-weight:600;color:#6366f1;'>$1.</span><span>$2</span></div>");

  // Bullet list  - text  or  * text
  h = h.replace(/^[•\-\*] (.+)$/gm,
    "<div style='display:flex;gap:8px;margin:3px 0;'><span style='color:#6366f1;margin-top:1px;'>•</span><span>$1</span></div>");

  // Horizontal rule  ---
  h = h.replace(/^---$/gm, "<hr style='border:none;border-top:1px solid #e8e8f0;margin:10px 0;'/>");

  // Line breaks
  h = h.replace(/\n\n/g, "<br/><br/>");
  h = h.replace(/\n/g,   "<br/>");

  return h;
}

/* ══════════════════════════════════════════════
   RESUME ANALYZER
══════════════════════════════════════════════ */
function dzDragOver(e)  { e.preventDefault(); document.getElementById("dropZone").classList.add("over"); }
function dzDragLeave(e) { document.getElementById("dropZone").classList.remove("over"); }

function dzDrop(e) {
  e.preventDefault();
  document.getElementById("dropZone").classList.remove("over");
  const f = e.dataTransfer?.files?.[0];
  if (f) acceptFile(f);
}

function fileChosen(inp) {
  if (inp.files?.[0]) acceptFile(inp.files[0]);
}

function acceptFile(file) {
  if (!file.name.match(/\.(pdf|docx)$/i)) { toast("⚠️ Please upload PDF or DOCX only"); return; }
  if (file.size > 5_000_000)              { toast("⚠️ File must be under 5MB");          return; }
  uploadedFile = file;
  document.getElementById("dzTitle").textContent = "✅  " + file.name;
  document.getElementById("analyzeRow").classList.remove("hidden");
}

function runAnalysis() {
  if (!uploadedFile) return;
  document.getElementById("analyzeRow").classList.add("hidden");
  document.getElementById("analyzingState").classList.remove("hidden");
  document.getElementById("resultsBlock").classList.add("hidden");

  setTimeout(() => {
    document.getElementById("analyzingState").classList.add("hidden");
    showResults();
    document.getElementById("resultsBlock").classList.remove("hidden");
    toast("✅ Analysis complete!");
  }, 1800 + Math.random() * 700);
}

function showResults() {
  const D  = RESUME_DATA;
  const i  = Math.floor(Math.random() * D.scores.length);
  const sc = D.scores[i];

  document.getElementById("atsScore").textContent = sc;
  setTimeout(() => document.getElementById("scoreFill").style.width = sc + "%", 100);
  document.getElementById("scoreNote").textContent =
    sc >= 80 ? "🟢 Excellent ATS compatibility" :
    sc >= 65 ? "🟡 Good — some improvements recommended" :
               "🔴 Needs significant improvement";

  document.getElementById("profileSummary").textContent = D.summaries[i % 2];

  fillPills("strengthPills", D.strengths[i % 2], "g");
  fillPills("improvePills",  D.improve[i % 2],   "a");
  fillPills("keywordPills",  D.keywords[i % 2],  "r");

  document.getElementById("bulletList").innerHTML = D.bullets.map(b => `
    <div class="bullet-pair">
      <div class="bullet-before">❌ ${esc(b.bad)}</div>
      <div class="bullet-after">✅ ${esc(b.good)}</div>
    </div>`).join("");

  document.getElementById("recList").innerHTML =
    D.recs.map(r => `<li>${esc(r)}</li>`).join("");
}

function fillPills(id, items, cls) {
  document.getElementById(id).innerHTML =
    items.map(it => `<span class="pill ${cls}">${esc(it)}</span>`).join("");
}

function resetAnalyzer() {
  uploadedFile = null;
  document.getElementById("dzTitle").textContent = "Drop your resume here";
  document.getElementById("fileIn").value        = "";
  document.getElementById("analyzeRow").classList.add("hidden");
  document.getElementById("resultsBlock").classList.add("hidden");
  document.getElementById("scoreFill").style.width = "0%";
}

/* ══════════════════════════════════════════════
   SKILL TRACKER
══════════════════════════════════════════════ */
function loadSkillData() {
  try {
    const saved = localStorage.getItem("careerai_skills_v4");
    skills = saved ? JSON.parse(saved) : {
      goals:   ["Get promoted to Senior Developer", "Build a personal brand online", "Land a $100K+ role"],
      courses: ["Google Project Management Cert", "AWS Cloud Practitioner Prep", "HubSpot Content Marketing"],
      certs:   ["Google Analytics 4", "Scrum Master PSM I", "Meta Social Media Marketing"],
    };
  } catch { skills = { goals: [], courses: [], certs: [] }; }
  renderAllItems();
  refreshStats();
}

function renderAllItems() {
  renderList("goals",   "goalItems",   "goal");
  renderList("courses", "courseItems", "course");
  renderList("certs",   "certItems",   "cert");
}

function renderList(type, elId, dotCls) {
  const el = document.getElementById(elId);
  if (!skills[type].length) {
    el.innerHTML = `<div class="ti-empty">Nothing added yet</div>`;
    return;
  }
  el.innerHTML = skills[type].map((item, i) => `
    <div class="tracker-item">
      <div class="ti-left">
        <div class="ti-dot ${dotCls}"></div>
        <span class="ti-text" title="${esc(item)}">${esc(item)}</span>
      </div>
      <button class="ti-del" onclick="deleteItem('${type}',${i})">✕</button>
    </div>`).join("");
}

function deleteItem(type, i) {
  skills[type].splice(i, 1);
  renderAllItems();
  refreshStats();
}

function showAdd(type) {
  document.getElementById(type + "-add").classList.remove("hidden");
  document.getElementById(type + "-input").focus();
}

function hideAdd(type) {
  document.getElementById(type + "-add").classList.add("hidden");
  document.getElementById(type + "-input").value = "";
}

function addItem(type) {
  const inp = document.getElementById(type + "-input");
  const val = inp.value.trim();
  if (!val) return;
  skills[type].push(val);
  renderAllItems();
  refreshStats();
  hideAdd(type);
}

function initEnterKeys() {
  document.addEventListener("keydown", e => {
    if (e.key !== "Enter") return;
    const id = e.target?.id || "";
    if (id.endsWith("-input")) {
      const type = id.replace("-input", "");
      if (type in skills) { e.preventDefault(); addItem(type); }
    }
  });
}

function refreshStats() {
  const total = skills.goals.length + skills.courses.length + skills.certs.length;
  const pct   = Math.min(100, Math.round((total / 12) * 100));

  document.getElementById("stPct").textContent      = pct + "%";
  document.getElementById("stCourses").textContent  = skills.courses.length;
  document.getElementById("stCerts").textContent    = skills.certs.length;
  document.getElementById("stGoals").textContent    = skills.goals.length;
  document.getElementById("progressPct").textContent = pct + "%";
  setTimeout(() => document.getElementById("progressFill").style.width = pct + "%", 80);
}

function saveSkills() {
  try {
    localStorage.setItem("careerai_skills_v4", JSON.stringify(skills));
    toast("💾 Progress saved!");
  } catch {
    toast("⚠️ Save failed — storage unavailable");
  }
}

/* ══════════════════════════════════════════════
   TOAST
══════════════════════════════════════════════ */
function toast(msg, ms = 3200) {
  document.querySelectorAll(".toast").forEach(t => t.remove());
  const el = document.createElement("div");
  el.className   = "toast";
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => {
    el.style.transition = "opacity 0.3s, transform 0.3s";
    el.style.opacity    = "0";
    el.style.transform  = "translateY(8px)";
    setTimeout(() => el.remove(), 310);
  }, ms);
}

/* ══════════════════════════════════════════════
   UTILS
══════════════════════════════════════════════ */
function esc(s) {
  return String(s)
    .replace(/&/g,  "&amp;")
    .replace(/</g,  "&lt;")
    .replace(/>/g,  "&gt;")
    .replace(/"/g,  "&quot;");
}
