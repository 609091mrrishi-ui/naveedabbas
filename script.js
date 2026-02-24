/* ══════════════════════════════════════════════
   CareerAI  ·  script.js
   Auth · Chat · Resume Analyzer · Skill Tracker
══════════════════════════════════════════════ */

/* ─── 🔧 CONFIG — edit this! ─────────────────
   Get your free token at huggingface.co/settings/tokens
──────────────────────────────────────────────── */
const HF_TOKEN = "hf_YOUR_TOKEN_HERE";
const HF_MODEL = "mistralai/Mistral-7B-Instruct-v0.3";

/* ─── SYSTEM PROMPT ──────────────────────────── */
const SYSTEM_PROMPT = `You are CareerAI, a warm and expert AI career coach.
You help users with career planning, resume writing, interview preparation,
salary negotiation, freelancing, skill development, networking, and LinkedIn.
Give specific, actionable advice. Use examples and frameworks (STAR, etc.)
when helpful. Keep responses focused and practical. End with a useful next step.`;

/* ─── DAILY TIPS ──────────────────────────────── */
const TIPS = [
  "Tailor your resume for every job — match keywords from the job description.",
  "The STAR method (Situation, Task, Action, Result) is your best friend in interviews.",
  "Always send a thank-you email within 24 hours of an interview.",
  "LinkedIn profiles with photos get 21× more profile views.",
  "Salary negotiation can add hundreds of thousands to your lifetime earnings — always negotiate.",
  "80% of jobs are filled through networking. Start conversations before you need them.",
  "Quantify your resume achievements — numbers make bullets 40% more compelling.",
  "Your LinkedIn headline should say what you do and who you help, not just your job title.",
  "Set a goal to learn one new skill every quarter to stay competitive.",
  "Cold outreach works — a personalized 3-sentence message beats a generic one every time.",
];

/* ─── RESUME MOCK DATA ────────────────────────── */
const R = {
  scores: [71, 76, 82, 68, 85, 79],
  summaries: [
    "Solid work history with relevant experience and clear career progression. Resume is well-structured and readable. To improve ATS performance, add a dedicated summary, strengthen the skills section, and increase keyword density to match target job postings.",
    "Experienced professional with quantified achievements and consistent formatting. The resume communicates impact effectively. Consider adding a concise professional summary and expanding technical keywords to pass automated screening systems.",
  ],
  strengths: [
    ["Clear structure", "Relevant experience", "Action verbs", "Consistent dates", "Quantified results"],
    ["Good progression", "Education listed", "Strong bullets", "Clean layout", "Proper length"],
  ],
  improve: [
    ["No summary section", "Thin skills area", "Missing LinkedIn", "Low keyword density", "Generic objective"],
    ["No certifications", "Sparse metrics", "Missing portfolio", "Weak headline", "No soft skills"],
  ],
  keywords: [
    ["Agile", "Scrum", "KPIs", "Stakeholder mgmt", "Data-driven", "ROI", "Cross-functional", "OKRs", "Roadmap", "Sprint planning"],
    ["Python", "SQL", "A/B testing", "Product strategy", "Jira", "GTM", "SaaS", "Growth", "Analytics", "Conversion"],
  ],
  bullets: [
    { bad: "Responsible for managing team projects and ensuring deadlines are met", good: "Led cross-functional team of 8, delivering 14 projects on time — 97% client satisfaction rate" },
    { bad: "Helped improve sales by working with the marketing team on campaigns", good: "Partnered with marketing on 3 targeted campaigns, generating $340K new revenue (+23% YoY)" },
  ],
  recs: [
    "🔑 Add a 3–4 line professional summary at the top of your resume",
    "📊 Quantify at least 80% of your bullet points with numbers (%, $, time saved)",
    "🔍 Use 15–20 keywords from job postings of roles you're targeting",
    "🔗 Include your LinkedIn URL and portfolio/GitHub in the header",
    "💼 Add a dedicated Skills section with both technical and soft skills",
  ],
};

/* ═══════════════════════════════════════════════
   STATE
═══════════════════════════════════════════════ */
let user       = null;   // { name, email, avatar }
let chatBusy   = false;
let typingId   = null;
let resumeFile = null;
let skills     = { goals: [], courses: [], certs: [] };

/* ═══════════════════════════════════════════════
   BOOT
═══════════════════════════════════════════════ */
document.addEventListener("DOMContentLoaded", () => {
  wireChat();
  wireTrackerEnter();
});

/* ═══════════════════════════════════════════════
   AUTH
═══════════════════════════════════════════════ */
function showAuthPanel(which) {
  // Tabs
  document.getElementById("tab-signin").classList.toggle("active", which === "signin");
  document.getElementById("tab-signup").classList.toggle("active", which === "signup");
  // Panels
  document.getElementById("panel-signin").classList.toggle("hidden", which !== "signin");
  document.getElementById("panel-signup").classList.toggle("hidden", which !== "signup");
}

function doSignIn() {
  const email = document.getElementById("si-email").value.trim() || "demo@careerai.com";
  const pass  = document.getElementById("si-pass").value;
  if (!email) { toast("⚠️ Please enter your email"); return; }
  const name = email.split("@")[0].replace(/[._]/g, " ").replace(/\b\w/g, c => c.toUpperCase());
  loginAs(name, email);
}

function doSignUp() {
  const name  = document.getElementById("su-name").value.trim();
  const email = document.getElementById("su-email").value.trim();
  const pass  = document.getElementById("su-pass").value;
  if (!name || !email)    { toast("⚠️ Please fill in all fields");            return; }
  if (!email.includes("@")){ toast("⚠️ Enter a valid email");                 return; }
  if (pass.length < 8)    { toast("⚠️ Password must be at least 8 characters"); return; }
  loginAs(name, email);
}

function loginAs(name, email) {
  user = { name, email, avatar: name.charAt(0).toUpperCase() };

  // Update sidebar
  document.getElementById("sideAva").textContent   = user.avatar;
  document.getElementById("sideName").textContent  = name;
  document.getElementById("sideEmail").textContent = email;

  // Transition
  const auth = document.getElementById("authScreen");
  auth.style.transition = "opacity 0.4s ease, transform 0.4s ease";
  auth.style.opacity    = "0";
  auth.style.transform  = "scale(1.03)";

  setTimeout(() => {
    auth.style.display = "none";
    document.getElementById("app").classList.remove("hidden");
    onAppReady();
  }, 400);
}

function onAppReady() {
  setTip();
  loadSkills();
  populateRecent();
  toast(`👋 Welcome back, ${user.name.split(" ")[0]}!`);
}

function signOut() {
  if (!confirm("Sign out of CareerAI?")) return;
  location.reload();
}

/* ═══════════════════════════════════════════════
   NAVIGATION
═══════════════════════════════════════════════ */
function goTo(page, el) {
  document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
  document.querySelectorAll(".nav-item").forEach(n => n.classList.remove("active"));
  document.getElementById("page-" + page).classList.add("active");
  if (el) el.classList.add("active");
  if (page === "skills") refreshStats();
}

/* ═══════════════════════════════════════════════
   TIP BAR
═══════════════════════════════════════════════ */
function setTip() {
  document.getElementById("tipContent").textContent =
    TIPS[Math.floor(Math.random() * TIPS.length)];
}

function dismissTip() {
  const bar = document.getElementById("tipBar");
  bar.style.transition = "all 0.3s ease";
  bar.style.maxHeight  = "0";
  bar.style.opacity    = "0";
  bar.style.padding    = "0 20px";
  bar.style.overflow   = "hidden";
  setTimeout(() => bar.remove(), 310);
}

/* ═══════════════════════════════════════════════
   RECENT CHATS (sidebar)
═══════════════════════════════════════════════ */
function populateRecent() {
  const list = document.getElementById("recentList");
  const demos = [
    "How do I switch into product management?",
    "Salary negotiation for a senior role",
    "Best certs for data science in 2025",
    "How to cold message recruiters on LinkedIn",
  ];
  list.innerHTML = demos.map(d =>
    `<div class="recent-item" onclick="loadRecent(this)">${esc(d)}</div>`
  ).join("");
}

function loadRecent(el) {
  goTo("chat", document.querySelector("[data-page='chat']"));
  setTimeout(() => triggerSend(el.textContent.trim()), 60);
}

function addToRecent(text) {
  const list = document.getElementById("recentList");
  const item = document.createElement("div");
  item.className = "recent-item";
  item.textContent = text.length > 44 ? text.slice(0, 44) + "…" : text;
  item.onclick = () => loadRecent(item);
  list.insertBefore(item, list.firstChild);
}

/* ═══════════════════════════════════════════════
   CHAT
═══════════════════════════════════════════════ */
function wireChat() {
  const ta = document.getElementById("chatInput");

  ta.addEventListener("keydown", e => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMsg(); }
  });

  ta.addEventListener("input", () => {
    ta.style.height = "auto";
    ta.style.height = Math.min(ta.scrollHeight, 130) + "px";
  });
}

function newChat() {
  // Clear history, restore welcome
  document.getElementById("chatFeed").innerHTML = `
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
  goTo("chat", document.querySelector("[data-page='chat']"));
}

// quick card click — sends the card title as prompt
function sendQuick(card) {
  const title = card.querySelector("strong").textContent;
  const desc  = card.querySelector("span").textContent;
  triggerSend(`Help me with: ${title} — ${desc}`);
}

function sendMsg() {
  const ta  = document.getElementById("chatInput");
  const msg = ta.value.trim();
  if (!msg || chatBusy) return;
  ta.value = "";
  ta.style.height = "auto";
  triggerSend(msg);
}

async function triggerSend(text) {
  if (chatBusy) return;

  // remove welcome block
  const welcome = document.getElementById("chatWelcome");
  if (welcome) welcome.remove();

  appendMsg("user", text);
  addToRecent(text);

  typingId = showTyping();
  chatBusy = true;
  document.getElementById("sendBtn").disabled = true;

  try {
    const reply = await callHF(text);
    removeTyping();
    appendMsg("ai", reply);
  } catch (err) {
    removeTyping();
    appendMsg("ai", "⚠️ " + err.message);
  } finally {
    chatBusy = false;
    document.getElementById("sendBtn").disabled = false;
    document.getElementById("chatInput").focus();
  }
}

/* ── Hugging Face call ── */
async function callHF(userMsg) {
  const prompt = `<s>[INST] ${SYSTEM_PROMPT}\n\nUser: ${userMsg} [/INST]`;

  const res = await fetch(
    `https://api-inference.huggingface.co/models/${HF_MODEL}`,
    {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${HF_TOKEN}`,
        "Content-Type":  "application/json",
      },
      body: JSON.stringify({
        inputs: prompt,
        parameters: {
          max_new_tokens:   600,
          temperature:      0.72,
          top_p:            0.9,
          do_sample:        true,
          return_full_text: false,
        },
      }),
    }
  );

  if (!res.ok) {
    const e = await res.json().catch(() => ({}));
    if (res.status === 401) throw new Error("Invalid token. Open script.js and set HF_TOKEN.");
    if (res.status === 503) throw new Error("Model loading — wait 20 seconds, then retry.");
    if (res.status === 429) throw new Error("Rate limit hit. Please wait a moment.");
    throw new Error(e.error || `API error ${res.status}`);
  }

  const data = await res.json();
  if (Array.isArray(data) && data[0]?.generated_text) return data[0].generated_text.trim();
  if (data?.generated_text) return data.generated_text.trim();
  throw new Error("Unexpected API response.");
}

/* ── DOM helpers ── */
function appendMsg(role, text) {
  const feed = document.getElementById("chatFeed");
  const ava  = role === "ai" ? "AI" : (user?.avatar || "U");

  const row = document.createElement("div");
  row.className = `msg-row ${role}`;
  row.innerHTML = `
    <div class="msg-ava ${role === "ai" ? "ai" : "usr"}">${esc(ava)}</div>
    <div class="msg-bub">${esc(text)}</div>`;

  feed.appendChild(row);
  feed.scrollTop = feed.scrollHeight;
}

function showTyping() {
  const feed = document.getElementById("chatFeed");
  const id   = "typ_" + Date.now();

  const row = document.createElement("div");
  row.className = "msg-row ai";
  row.id = id;
  row.innerHTML = `
    <div class="msg-ava ai">AI</div>
    <div class="typing-bub">
      <div class="tdot"></div>
      <div class="tdot"></div>
      <div class="tdot"></div>
    </div>`;

  feed.appendChild(row);
  feed.scrollTop = feed.scrollHeight;
  return id;
}

function removeTyping() {
  if (typingId) {
    const el = document.getElementById(typingId);
    if (el) el.remove();
    typingId = null;
  }
}

/* ═══════════════════════════════════════════════
   RESUME ANALYZER
═══════════════════════════════════════════════ */
function dzDragOver(e) {
  e.preventDefault();
  document.getElementById("dropZone").classList.add("over");
}

function dzDragLeave(e) {
  document.getElementById("dropZone").classList.remove("over");
}

function dzDrop(e) {
  e.preventDefault();
  document.getElementById("dropZone").classList.remove("over");
  const file = e.dataTransfer?.files?.[0];
  if (file) acceptFile(file);
}

function fileChosen(input) {
  if (input.files?.[0]) acceptFile(input.files[0]);
}

function acceptFile(file) {
  const ok = file.name.toLowerCase().match(/\.(pdf|docx)$/);
  if (!ok)              { toast("⚠️ Please upload PDF or DOCX only");     return; }
  if (file.size > 5e6)  { toast("⚠️ File must be smaller than 5MB");      return; }

  resumeFile = file;
  document.getElementById("dzTitle").textContent = "✅  " + file.name;
  document.getElementById("analyzeRow").classList.remove("hidden");
}

function runAnalysis() {
  if (!resumeFile) return;

  document.getElementById("analyzeRow").classList.add("hidden");
  document.getElementById("analyzingState").classList.remove("hidden");
  document.getElementById("resultsBlock").classList.add("hidden");

  const delay = 1800 + Math.random() * 900;
  setTimeout(() => {
    document.getElementById("analyzingState").classList.add("hidden");
    renderResults();
    document.getElementById("resultsBlock").classList.remove("hidden");
    toast("✅ Analysis complete!");
  }, delay);
}

function renderResults() {
  const i = Math.floor(Math.random() * R.scores.length);

  // Score
  const score = R.scores[i];
  document.getElementById("atsScore").textContent = score;
  setTimeout(() => {
    document.getElementById("scoreFill").style.width = score + "%";
  }, 80);

  document.getElementById("scoreNote").textContent =
    score >= 80 ? "🟢 Excellent ATS compatibility" :
    score >= 65 ? "🟡 Good — some improvements recommended" :
                  "🔴 Below average — improvements needed";

  // Summary
  document.getElementById("profileSummary").textContent = R.summaries[i % R.summaries.length];

  // Pill lists
  renderPills("strengthPills", R.strengths[i % R.strengths.length], "g");
  renderPills("improvePills",  R.improve[i % R.improve.length],     "a");
  renderPills("keywordPills",  R.keywords[i % R.keywords.length],   "r");

  // Bullet rewrites
  document.getElementById("bulletList").innerHTML = R.bullets.map(b => `
    <div class="bullet-pair">
      <div class="bullet-before">❌ ${esc(b.bad)}</div>
      <div class="bullet-after">✅ ${esc(b.good)}</div>
    </div>`).join("");

  // Recommendations
  document.getElementById("recList").innerHTML = R.recs.map(r =>
    `<li>${esc(r)}</li>`
  ).join("");
}

function renderPills(id, items, cls) {
  document.getElementById(id).innerHTML = items.map(it =>
    `<span class="pill ${cls}">${esc(it)}</span>`
  ).join("");
}

function resetAnalyzer() {
  resumeFile = null;
  document.getElementById("dzTitle").textContent = "Drop your resume here";
  document.getElementById("fileIn").value        = "";
  document.getElementById("analyzeRow").classList.add("hidden");
  document.getElementById("resultsBlock").classList.add("hidden");
  document.getElementById("scoreFill").style.width = "0";
}

/* ═══════════════════════════════════════════════
   SKILL TRACKER
═══════════════════════════════════════════════ */
function loadSkills() {
  try {
    const saved = localStorage.getItem("careerai_skills");
    if (saved) { skills = JSON.parse(saved); }
    else {
      skills = {
        goals:   ["Get promoted to Senior Developer", "Build a personal brand", "Land a $100K+ role"],
        courses: ["Google Project Management", "AWS Cloud Practitioner Prep", "HubSpot Content Marketing"],
        certs:   ["Google Analytics 4", "Scrum Master PSM I", "Meta Social Media Marketing"],
      };
    }
  } catch { skills = { goals: [], courses: [], certs: [] }; }

  renderAll();
  refreshStats();
}

function renderAll() {
  renderItems("goals",   "goalItems",   "goal");
  renderItems("courses", "courseItems", "course");
  renderItems("certs",   "certItems",   "cert");
}

function renderItems(type, elId, dotClass) {
  const el = document.getElementById(elId);
  if (!skills[type].length) {
    el.innerHTML = `<div class="ti-empty">Nothing added yet</div>`;
    return;
  }
  el.innerHTML = skills[type].map((item, i) => `
    <div class="tracker-item">
      <div class="ti-left">
        <div class="ti-dot ${dotClass}"></div>
        <span class="ti-text" title="${esc(item)}">${esc(item)}</span>
      </div>
      <button class="ti-del" onclick="removeItem('${type}',${i})" title="Remove">✕</button>
    </div>`).join("");
}

function removeItem(type, i) {
  skills[type].splice(i, 1);
  renderAll();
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
  const input = document.getElementById(type + "-input");
  const val   = input.value.trim();
  if (!val) return;

  skills[type].push(val);
  renderAll();
  refreshStats();
  hideAdd(type);
}

function wireTrackerEnter() {
  ["goals", "courses", "certs"].forEach(type => {
    document.addEventListener("keydown", e => {
      if (e.key === "Enter" && e.target.id === type + "-input") {
        addItem(type);
      }
    });
  });
}

function refreshStats() {
  const total = skills.goals.length + skills.courses.length + skills.certs.length;
  const pct   = Math.min(100, Math.round((total / 12) * 100));

  document.getElementById("stPct").textContent     = pct + "%";
  document.getElementById("stCourses").textContent = skills.courses.length;
  document.getElementById("stCerts").textContent   = skills.certs.length;
  document.getElementById("stGoals").textContent   = skills.goals.length;
  document.getElementById("progressPct").textContent = pct + "%";

  setTimeout(() => {
    document.getElementById("progressFill").style.width = pct + "%";
  }, 80);
}

function saveSkills() {
  try {
    localStorage.setItem("careerai_skills", JSON.stringify(skills));
    toast("💾 Progress saved!");
  } catch {
    toast("⚠️ Could not save — storage unavailable");
  }
}

/* ═══════════════════════════════════════════════
   TOAST
═══════════════════════════════════════════════ */
function toast(msg, ms = 3000) {
  document.querySelectorAll(".toast").forEach(t => t.remove());

  const el = document.createElement("div");
  el.className   = "toast";
  el.textContent = msg;
  document.body.appendChild(el);

  setTimeout(() => {
    el.style.transition = "opacity 0.28s ease, transform 0.28s ease";
    el.style.opacity    = "0";
    el.style.transform  = "translateY(8px) scale(0.97)";
    setTimeout(() => el.remove(), 290);
  }, ms);
}

/* ═══════════════════════════════════════════════
   UTIL
═══════════════════════════════════════════════ */
function esc(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
