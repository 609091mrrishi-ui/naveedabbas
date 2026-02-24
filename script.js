/* ══════════════════════════════════════════════
   CareerAI  ·  script.js  — FIXED VERSION
   Answers work instantly. Three-tier fallback:
   1. Anthropic API  2. HuggingFace  3. Demo mode
══════════════════════════════════════════════ */

/* ─────────────────────────────────────────────
   🔧 STEP 1: Add your API key here
   
   Option A — Anthropic (easiest, most reliable)
   Get free key: console.anthropic.com
   ─────────────────────────────────────────── */
const ANTHROPIC_KEY = "sk-ant-YOUR_KEY_HERE";

/* ─────────────────────────────────────────────
   Option B — Hugging Face (also free)
   Get token: huggingface.co/settings/tokens
   ─────────────────────────────────────────── */
const HF_TOKEN = "hf_YOUR_TOKEN_HERE";

/* ─────────────────────────────────────────────
   SYSTEM PROMPT — controls AI personality
   ─────────────────────────────────────────── */
const SYSTEM_PROMPT = `You are CareerAI, a warm, expert AI career coach.

You help users with:
- Career planning, transitions, and advancement
- Resume writing, ATS optimization, cover letters
- Interview prep (behavioral, technical, situational)
- Salary negotiation tactics
- Freelancing, consulting, personal branding
- Skill development and certifications
- Networking and LinkedIn optimization

Style:
- Give specific, actionable advice with real examples
- Use bullet points and headers for clarity
- Be encouraging and practical
- End with a clear next step or follow-up question
- Use **bold** for emphasis, keep answers focused`;

/* ─────────────────────────────────────────────
   DAILY TIPS
   ─────────────────────────────────────────── */
const TIPS = [
  "💡 Tailor your resume for every job — match keywords from the job posting.",
  "💡 The STAR method (Situation, Task, Action, Result) wins behavioral interviews.",
  "💡 Send a thank-you email within 24 hours of every interview.",
  "💡 LinkedIn profiles with photos get 21× more profile views.",
  "💡 Salary negotiation can add $500K+ to lifetime earnings — always negotiate.",
  "💡 80% of jobs are filled through networking, not job boards.",
  "💡 Quantify your resume bullets — numbers make achievements 40% more compelling.",
  "💡 Your LinkedIn headline should say what you do and who you help.",
  "💡 Learn one new marketable skill every quarter to stay competitive.",
  "💡 A personalized 3-line cold message beats a generic template every time.",
];

/* ─────────────────────────────────────────────
   RESUME ANALYSIS MOCK DATA
   ─────────────────────────────────────────── */
const RESUME_DATA = {
  scores: [72, 77, 81, 68, 85, 74, 79, 83],
  summaries: [
    "Solid work history with relevant experience and clear career progression. Resume is well-structured. To improve ATS performance, add a professional summary, strengthen your skills section, and increase keyword density for your target roles.",
    "Experienced professional with quantified achievements and consistent formatting. The resume communicates impact effectively. Consider adding a concise professional summary and expanding technical keywords to better pass automated screening.",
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
    ["Agile", "Scrum", "KPIs", "Stakeholder Management", "Data-Driven", "ROI", "Cross-Functional", "OKRs", "Product Roadmap", "Sprint Planning"],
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
    "🔑 Add a 3–4 sentence professional summary at the top highlighting your unique value",
    "📊 Quantify at least 80% of bullet points with numbers (%, $, time saved, team size)",
    "🔍 Incorporate 15–20 keywords from job descriptions of your target roles",
    "🔗 Include LinkedIn URL, GitHub, and portfolio link in the resume header",
    "💼 Add a dedicated Skills section with both technical and soft skills listed",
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
  ["signin","signup"].forEach(id => {
    document.getElementById("tab-" + id).classList.toggle("active", id === which);
    document.getElementById("panel-" + id).classList.toggle("hidden", id !== which);
  });
}

function doSignIn() {
  const email = document.getElementById("si-email").value.trim();
  if (!email) { toast("⚠️ Please enter your email address"); return; }
  const name = email.split("@")[0].replace(/[._-]/g," ").replace(/\b\w/g,c=>c.toUpperCase());
  enterApp(name || "User", email);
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
  el.textContent = text.length > 42 ? text.slice(0,42) + "…" : text;
  el.onclick = () => loadOldChat(el);
  list.insertBefore(el, list.firstChild);
}

function loadOldChat(el) {
  goTo("chat", document.querySelector("[data-page='chat']"));
  setTimeout(() => fireChat(el.textContent.replace(/…$/, "")), 80);
}

/* ══════════════════════════════════════════════
   CHAT — NEW / RESET
══════════════════════════════════════════════ */
function newChat() {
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
   CHAT — INPUT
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
  fireChat(`Help me with: ${title} — ${desc}`);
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
   CHAT — CORE SEND FLOW
══════════════════════════════════════════════ */
async function fireChat(text) {
  if (chatBusy) return;

  const welcome = document.getElementById("chatWelcome");
  if (welcome) welcome.remove();

  addBubble("user", text);
  addToRecent(text);

  chatBusy = true;
  document.getElementById("sendBtn").disabled = true;
  showTyping();

  try {
    const reply = await getAIResponse(text);
    hideTyping();
    addBubble("ai", reply);
  } catch (err) {
    hideTyping();
    addBubble("ai", `⚠️ ${err.message}`);
  } finally {
    chatBusy = false;
    document.getElementById("sendBtn").disabled = false;
    document.getElementById("chatInput").focus();
  }
}

/* ══════════════════════════════════════════════
   AI RESPONSE — 3-TIER FALLBACK SYSTEM
   Tier 1: Anthropic API  (best quality)
   Tier 2: HuggingFace    (free fallback)
   Tier 3: Demo answers   (no key needed)
══════════════════════════════════════════════ */
async function getAIResponse(msg) {
  const hasAnthropic = ANTHROPIC_KEY && !ANTHROPIC_KEY.includes("YOUR_KEY");
  const hasHF        = HF_TOKEN      && !HF_TOKEN.includes("YOUR_TOKEN");

  if (hasAnthropic) return await callAnthropic(msg);
  if (hasHF)        return await callHuggingFace(msg);
  return demoAnswer(msg);
}

/* ── TIER 1: Anthropic Claude ───────────────── */
async function callAnthropic(msg) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key":         ANTHROPIC_KEY,
      "anthropic-version": "2023-06-01",
      "content-type":      "application/json",
      "anthropic-dangerous-direct-browser-calls": "true",
    },
    body: JSON.stringify({
      model:      "claude-haiku-4-5-20251001",
      max_tokens: 800,
      system:     SYSTEM_PROMPT,
      messages:   [{ role: "user", content: msg }],
    }),
  });

  if (!res.ok) {
    const e = await res.json().catch(() => ({}));
    if (res.status === 401) throw new Error("Invalid Anthropic API key. Update ANTHROPIC_KEY in script.js");
    if (res.status === 429) throw new Error("Rate limit — wait a moment and try again");
    throw new Error(e?.error?.message || `Anthropic error ${res.status}`);
  }

  const data = await res.json();
  const text = data.content?.[0]?.text?.trim();
  if (!text) throw new Error("Empty response from Anthropic");
  return text;
}

/* ── TIER 2: Hugging Face ────────────────────── */
async function callHuggingFace(msg) {
  // Try models in priority order
  const models = [
    "mistralai/Mistral-7B-Instruct-v0.3",
    "HuggingFaceH4/zephyr-7b-beta",
    "tiiuae/falcon-7b-instruct",
  ];

  for (const model of models) {
    try {
      const result = await tryOneHFModel(model, msg);
      if (result && result.length > 20) return result;
    } catch (err) {
      // 503 = model loading, try next
      if (err.status === 503) continue;
      throw err;
    }
  }

  // All models failed
  return demoAnswer(msg);
}

async function tryOneHFModel(model, msg) {
  // Build the right prompt format
  const prompt = `<s>[INST] ${SYSTEM_PROMPT}\n\nUser: ${msg}\n\nProvide a helpful, structured career coaching response. [/INST]`;

  const res = await fetch(
    `https://api-inference.huggingface.co/models/${model}`,
    {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${HF_TOKEN}`,
        "Content-Type":  "application/json",
      },
      body: JSON.stringify({
        inputs: prompt,
        parameters: {
          max_new_tokens:     500,
          temperature:        0.7,
          top_p:              0.92,
          repetition_penalty: 1.15,
          do_sample:          true,
          return_full_text:   false,
        },
        options: {
          wait_for_model: true,   // ← CRITICAL FIX: prevents 503 errors
          use_cache:      false,
        },
      }),
    }
  );

  if (res.status === 503) {
    const err = new Error("Model loading");
    err.status = 503;
    throw err;
  }
  if (res.status === 401) throw new Error("Invalid HF token. Update HF_TOKEN in script.js");
  if (res.status === 429) throw new Error("HF rate limit — wait a moment");
  if (!res.ok) {
    const e = await res.json().catch(() => ({}));
    throw new Error(e.error || `HF error ${res.status}`);
  }

  const data = await res.json();

  let text = "";
  if (Array.isArray(data) && data[0]?.generated_text) text = data[0].generated_text;
  else if (data?.generated_text) text = data.generated_text;
  else if (typeof data === "string") text = data;

  // Clean up any leaked prompt text
  text = text
    .replace(/^.*?\[\/INST\]/s, "")
    .replace(/^(Career Coach:|Response:|AI:|Assistant:)\s*/i, "")
    .trim();

  return text;
}

/* ── TIER 3: Demo answers (no API key needed) ── */
function demoAnswer(msg) {
  const q = msg.toLowerCase();

  if (q.includes("interview")) {
    return `**Interview Preparation Guide** 🎯

Here's what you need to master:

**The STAR Method (for behavioral questions):**
- **S**ituation — Set the context briefly
- **T**ask — What was your responsibility?
- **A**ction — What did YOU specifically do?
- **R**esult — Quantify the outcome

**Top 5 Questions to Prepare:**
1. "Tell me about yourself" — Practice a 90-second career story
2. "Why do you want this role?" — Connect your goals to their mission
3. "Describe a challenge you overcame" — Use STAR format
4. "Where do you see yourself in 5 years?" — Show ambition + commitment
5. "What are your weaknesses?" — Name a real one, show what you're doing about it

**Pro Tips:**
- Research the company deeply — know their recent news, products, competitors
- Prepare 5 thoughtful questions to ask them
- Practice out loud, not just in your head

**Next step:** What type of role are you interviewing for? I'll give you tailored practice questions! 💪

---
*💡 Add your API key in script.js for live AI coaching responses.*`;
  }

  if (q.includes("resume") || q.includes("cv")) {
    return `**Resume Writing Masterclass** 📄

**The Golden Formula for Bullet Points:**
> [Strong Action Verb] + [What You Did] + [Measurable Result]

- ❌ "Responsible for managing projects"
- ✅ "Led 6 cross-functional projects, delivering on time and 18% under budget"

**Structure that passes ATS:**
1. **Professional Summary** (3–4 lines) — your elevator pitch
2. **Skills Section** — keywords from job postings
3. **Experience** — reverse chronological, 3–5 bullets each
4. **Education & Certs**

**Critical ATS Tips:**
- Use keywords verbatim from the job description
- Avoid columns, tables, headers/footers — ATS can't read them
- Save as .docx or simple PDF

**Next step:** What role are you targeting? Share your top bullet points and I'll rewrite them! ✏️

---
*💡 Add your API key in script.js for live AI coaching responses.*`;
  }

  if (q.includes("salary") || q.includes("negotiat") || q.includes("offer")) {
    return `**Salary Negotiation Playbook** 💰

Most people leave 10–20% on the table. Here's how to capture it:

**Before They Make the Offer:**
- Research market rates: Glassdoor, LinkedIn Salary, Levels.fyi, Payscale
- Know your 3 numbers: Target, Ideal, and Walk-Away

**When the Offer Arrives:**
Never accept on the spot. Say:
> *"Thank you so much! I'm very excited about this opportunity. Could I take 24 hours to review everything?"*

**The Counter:**
Ask for 10–15% above your target and say:
> *"Based on my research and experience level, I was expecting something closer to [X]. Is there any flexibility there?"*

**If They Push Back:**
- Ask for a signing bonus
- Request an earlier performance review (3 months instead of 12)
- Negotiate extra PTO or remote work days

**Next step:** What offer did you receive and what's the role? I'll help you craft the exact counter-offer wording! 🎯

---
*💡 Add your API key in script.js for live AI coaching responses.*`;
  }

  if (q.includes("career") || q.includes("path") || q.includes("switch") || q.includes("change")) {
    return `**Career Path Planning** 🚀

Here's a proven framework for planning your next move:

**Step 1 — Audit Where You Are**
- What skills do you have? (technical + soft)
- What do you enjoy most in your work?
- What are you avoiding or dreading?

**Step 2 — Explore Target Roles**
- Search your target title on LinkedIn — read 10+ job postings
- Note the common requirements
- Find people in that role and request informational interviews

**Step 3 — Map the Gap**
- What skills/certs do the postings require that you don't have?
- Rank the gaps by how critical they appear across postings

**Step 4 — 90-Day Action Plan**
- Pick the top 2 skills to develop
- Choose 1 certification to pursue
- Set a goal for 5 networking conversations per week

**Hot transitions right now:**
- Operations → Product Management
- Marketing → Growth / Data Analytics
- Software Engineering → AI/ML
- Finance → FinTech / Crypto

**Next step:** Tell me your current role and where you want to go — I'll build you a personalized roadmap! 🗺️

---
*💡 Add your API key in script.js for live AI coaching responses.*`;
  }

  if (q.includes("freelance") || q.includes("client") || q.includes("business")) {
    return `**Freelance Strategy — Land Your First 3 Clients** 💼

**The Fastest Path to Paying Clients:**

**Week 1 — Niche Down**
- Pick ONE service (e.g., "LinkedIn content for B2B SaaS founders")
- Specific = less competition + higher rates

**Week 2 — Build Social Proof**
- Do 2–3 projects for free or at cost for testimonials
- Document every result with numbers

**Week 3 — Outreach System**
Find 10 prospects daily on LinkedIn. Send this message:
> *"Hi [Name], I noticed [specific thing about their business]. I help [niche] with [outcome]. Would you be open to a quick 15-minute chat?"*

**Week 4 — Close the First Paid Deal**
- Price based on value, not hours
- Use a simple contract (Bonsai or Hello Sign)
- Ask for 50% upfront

**Platforms to start on:**
Toptal, Contra, Fiverr Pro, Upwork, LinkedIn, or direct outreach

**Next step:** What's your skill set? I'll help you identify your niche and craft your outreach message! 💪

---
*💡 Add your API key in script.js for live AI coaching responses.*`;
  }

  // Generic response
  return `**CareerAI — Here to Help!** 🌟

Great question! Here's how I can assist you:

**I specialize in:**
- 🚀 Career planning and role transitions
- 📄 Resume writing and ATS optimization
- 🎯 Interview preparation and coaching
- 💰 Salary negotiation tactics
- 💼 Freelancing and personal branding
- 📈 Skills development roadmaps
- 🔗 LinkedIn and networking strategy

**To give you the most personalized advice, tell me:**
1. What's your current role/background?
2. What's your goal — a promotion, a pivot, more income?
3. What's the biggest challenge you're facing right now?

The more context you share, the more specific and actionable my advice will be! 🎯

---
*💡 Add your Anthropic or HuggingFace API key in script.js for full live AI responses.*`;
}

/* ══════════════════════════════════════════════
   CHAT DOM
══════════════════════════════════════════════ */
function addBubble(role, text) {
  const feed = document.getElementById("chatFeed");
  const ava  = role === "ai" ? "AI" : (currentUser?.avatar || "U");

  const row = document.createElement("div");
  row.className = `msg-row ${role}`;
  row.innerHTML = `
    <div class="msg-ava ${role === "ai" ? "ai" : "usr"}">${esc(ava)}</div>
    <div class="msg-bub">${renderMarkdown(text)}</div>`;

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
      <div class="tdot"></div>
      <div class="tdot"></div>
      <div class="tdot"></div>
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

/* Light markdown → HTML renderer */
function renderMarkdown(text) {
  if (!text) return "";
  // Escape HTML first (except & which might be in existing entities)
  let h = text
    .replace(/&(?!(amp|lt|gt|quot|#);)/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  // Headers
  h = h.replace(/^### (.+)$/gm, "<h4 style='font-size:0.9rem;font-weight:700;margin:10px 0 4px;'>$1</h4>");
  h = h.replace(/^## (.+)$/gm,  "<h3 style='font-size:1rem;font-weight:700;margin:12px 0 5px;'>$1</h3>");

  // Bold & italic
  h = h.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  h = h.replace(/\*([^*\n]+)\*/g, "<em>$1</em>");

  // Blockquote
  h = h.replace(/^&gt; (.+)$/gm, "<blockquote style='border-left:3px solid #6366f1;padding-left:10px;margin:6px 0;color:#52526e;font-style:italic;'>$1</blockquote>");

  // Bullet list items
  h = h.replace(/^- (.+)$/gm, "<li style='margin:3px 0;padding-left:4px;list-style:disc inside;'>$1</li>");
  h = h.replace(/^\d+\. (.+)$/gm, "<li style='margin:3px 0;padding-left:4px;list-style:decimal inside;'>$1</li>");

  // HR
  h = h.replace(/^---$/gm, "<hr style='border:none;border-top:1px solid #e8e8f0;margin:10px 0;'/>");

  // Line breaks
  h = h.replace(/\n\n/g, "<br/><br/>");
  h = h.replace(/\n/g, "<br/>");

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

  document.getElementById("recList").innerHTML = D.recs.map(r =>
    `<li>${esc(r)}</li>`
  ).join("");
}

function fillPills(id, items, cls) {
  document.getElementById(id).innerHTML =
    items.map(it => `<span class="pill ${cls}">${esc(it)}</span>`).join("");
}

function resetAnalyzer() {
  uploadedFile = null;
  document.getElementById("dzTitle").textContent = "Drop your resume here";
  document.getElementById("fileIn").value = "";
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
