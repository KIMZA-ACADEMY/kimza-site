/* KIMZA portal core: Supabase client, login guard, navigation, small helpers. Arabic interface. */
(function () {
  var cfg = window.KIMZA_SUPABASE;
  var sb = window.supabase.createClient(cfg.url, cfg.publishableKey, { auth: { persistSession: true, autoRefreshToken: true } });
  var DOMAIN = "@students.kimza.academy";
  var root = document.documentElement;

  // Theme (shared with the public site)
  try {
    var t = localStorage.getItem("kimza-theme") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    root.setAttribute("data-theme", t);
  } catch (e) {}
  root.setAttribute("lang", "ar"); root.setAttribute("dir", "rtl");

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function fmtDate(d, withTime) {
    if (!d) return "â€”";
    var x = new Date(d);
    var o = { year: "numeric", month: "2-digit", day: "2-digit" };
    if (withTime) { o.hour = "2-digit"; o.minute = "2-digit"; }
    return x.toLocaleString("en-GB", o);
  }
  function toast(msg, bad) {
    var el = document.createElement("div");
    el.className = "toast" + (bad ? " bad" : "");
    el.textContent = msg; el.setAttribute("role", "status");
    document.body.appendChild(el);
    setTimeout(function () { el.remove(); }, 4500);
  }
  var ERR = {
    blocked: "Ù„Ø§ ÙŠÙ…ÙƒÙ†Ùƒ Ø§Ù„Ø­Ø¬Ø² Ø§Ù„Ø¢Ù†: Ù„Ø¯ÙŠÙƒ Ø¥ÙŠÙ‚Ø§Ù Ù…Ø¤Ù‚Øª Ø¹Ù† Ø§Ù„Ø­Ø¬Ø² Ù„Ù…Ø¯Ø© Ø£Ø³Ø¨ÙˆØ¹.",
    too_late: "Ù„Ø§ ÙŠÙ…ÙƒÙ† Ø§Ù„Ø¥Ù„ØºØ§Ø¡ Ù‚Ø¨Ù„ Ø£Ù‚Ù„ Ù…Ù† 24 Ø³Ø§Ø¹Ø© Ù…Ù† Ø§Ù„Ù…ÙˆØ¹Ø¯.",
    too_soon: "Ø§Ø®ØªØ± Ù…ÙˆØ¹Ø¯Ø§Ù‹ Ø¨Ø¹Ø¯ Ø³Ø§Ø¹ØªÙŠÙ† Ø¹Ù„Ù‰ Ø§Ù„Ø£Ù‚Ù„ Ù…Ù† Ø§Ù„Ø¢Ù†.",
    monthly_limit: "Ø§Ø³ØªØ®Ø¯Ù…Øª Ø­ØµØªÙƒ Ø§Ù„Ø®Ø§ØµØ© Ù…Ø¹ Ø§Ù„Ù…Ø¹Ù„Ù… Ù„Ù‡Ø°Ø§ Ø§Ù„Ø´Ù‡Ø±.",
    wrong_level: "Ù‡Ø°Ù‡ Ø§Ù„Ø¬Ù„Ø³Ø© Ù„Ù…Ø³ØªÙˆÙ‰ Ø¢Ø®Ø±.",
    unavailable: "Ù‡Ø°Ù‡ Ø§Ù„Ø¬Ù„Ø³Ø© ØºÙŠØ± Ù…ØªØ§Ø­Ø© Ø§Ù„Ø¢Ù†.",
    not_allowed: "Ù„ÙŠØ³ Ù„Ø¯ÙŠÙƒ ØµÙ„Ø§Ø­ÙŠØ© Ù„Ù‡Ø°Ø§ Ø§Ù„Ø¥Ø¬Ø±Ø§Ø¡.",
    bad_minutes: "Ø§Ø®ØªØ± Ù…Ø¯Ø© 30 Ø£Ùˆ 45 Ø£Ùˆ 60 Ø¯Ù‚ÙŠÙ‚Ø©."
  };
  function errMsg(e) {
    var m = (e && (e.message || e)) || "";
    for (var k in ERR) if (String(m).indexOf(k) >= 0) return ERR[k];
    return "Ø­Ø¯Ø« Ø®Ø·Ø£. Ø­Ø§ÙˆÙ„ Ù…Ø±Ø© Ø£Ø®Ø±Ù‰.";
  }

  async function requireAuth(role) {
    var s = await sb.auth.getSession();
    var session = s.data.session;
    if (!session) { location.replace("login.html"); return null; }
    var p = await sb.from("profiles").select("*").eq("id", session.user.id).maybeSingle();
    if (!p.data) { await sb.auth.signOut(); location.replace("login.html"); return null; }
    var prof = p.data;
    var pgName = (location.pathname.split("/").pop() || "").replace(".html", "");
    if (prof.role === "staff") {
      // assistant teacher: only the teacher panel, only while active
      var spr = await sb.from("staff_perms").select("*").eq("user_id", session.user.id).maybeSingle();
      KZ.staff = spr.data || { perms: [], levels: [], suspended: true };
      if (KZ.staff.suspended) { await sb.auth.signOut(); alert("ØªÙ… Ø¥ÙŠÙ‚Ø§Ù Ø­Ø³Ø§Ø¨Ùƒ Ù…Ø¤Ù‚ØªØ§Ù‹ Ù…Ù† Ø¥Ø¯Ø§Ø±Ø© Ø§Ù„Ø£ÙƒØ§Ø¯ÙŠÙ…ÙŠØ©. ØªÙˆØ§ØµÙ„ Ù…Ø¹ Ø§Ù„Ù…Ø¯ÙŠØ±."); location.replace("login.html"); return null; }
      if (pgName !== "admin" && pgName !== "login") { location.replace("admin.html"); return null; }
    } else if (role === "teacher" && prof.role !== "teacher") { location.replace("dashboard.html"); return null; }
    if (role === "student" && prof.role === "teacher") { location.replace("admin.html"); return null; }
    if (role === "student" && prof.role === "staff") { location.replace("admin.html"); return null; }
    if (prof.role === "student" && prof.status === "stopped") { await sb.auth.signOut(); alert("ØªÙ… Ø¥ÙŠÙ‚Ø§Ù Ø­Ø³Ø§Ø¨Ùƒ. ØªÙ‚Ø¯Ù‘Ù…Ùƒ Ù…Ø­ÙÙˆØ¸ Ø¨Ø§Ù„ÙƒØ§Ù…Ù„ØŒ ÙˆØ³ÙŠØ¹ÙŠØ¯ Ø§Ù„Ù…Ø¹Ù„Ù… ØªÙØ¹ÙŠÙ„ Ø­Ø³Ø§Ø¨Ùƒ Ù…ØªÙ‰ Ø£Ø±Ø¯ØªÙŽ Ø§Ù„Ø¹ÙˆØ¯Ø©. ØªÙˆØ§ØµÙ„ Ù…Ø¹ Ø§Ù„Ù…Ø¹Ù„Ù…."); location.replace("login.html"); return null; }
    KZ.profile = prof; KZ.user = session.user;
    try { KZ.loadTheme(); } catch (e) {}
    KZ.features = {};
    try {
      var fr = await sb.from("site_features").select("key,enabled");
      (fr.data || []).forEach(function (f) { KZ.features[f.key] = f.enabled; });
      if (prof.role === "student") { var fo = await sb.from("feature_overrides").select("key,enabled").eq("user_id", session.user.id); (fo.data || []).forEach(function (f) { KZ.features[f.key] = f.enabled; }); }
    } catch (e) {}
    if (prof.role === "student") {
      var page = (location.pathname.split("/").pop() || "").replace(".html", "");
      var PAGE_FEATURE = { review: "review", flashcards: "flashcards", attendance: "attendance", speaking: "speaking", certificates: "certificates", lesson: "lessons", test: "tests", friends: "friends", tasks: "p_tasks", messages: "p_messages", skills: "p_skills", examprep: "exam_prep", exams: "p_exams", schedule: "p_schedule", live: "p_live", payments: "p_payments", account: "p_account", community: "p_community" };
      var key = !KZ.on("portal") ? "portal" : PAGE_FEATURE[page];
      if (key && !KZ.on(key)) {
        shell("");
        var ap = document.getElementById("app");
        if (ap) ap.innerHTML = '<div class="tile" style="text-align:center;padding:36px"><div style="font-size:2.4rem">ðŸ”’</div><h2>Ù‡Ø°Ù‡ Ø§Ù„Ù…ÙŠØ²Ø© Ù…ØªÙˆÙ‚ÙØ© Ù…Ø¤Ù‚ØªØ§Ù‹</h2><p class="muted">Ø³ÙŠØ¹ÙŠØ¯ Ø§Ù„Ù…Ø¹Ù„Ù… ØªØ´ØºÙŠÙ„Ù‡Ø§ Ù‚Ø±ÙŠØ¨Ø§Ù‹.</p>' + (key === "portal" ? "" : '<p><a class="btn btn-primary" href="dashboard.html">Ø§Ù„Ø¹ÙˆØ¯Ø© Ù„Ù„Ø±Ø¦ÙŠØ³ÙŠØ©</a></p>') + "</div>";
        return null;
      }
    }
    if (prof.role === "student") KZ.track();
    return prof;
  }

  function shell(active) {
    var prof = KZ.profile;
    var isT = prof && (prof.role === "teacher" || prof.role === "staff");
    var FOFF = { "review.html": "review", "flashcards.html": "flashcards", "attendance.html": "attendance", "speaking.html": "speaking", "certificates.html": "certificates", "tasks.html": "p_tasks", "messages.html": "p_messages", "skills.html": "p_skills", "examprep.html": "exam_prep", "exams.html": "p_exams", "friends.html": "friends", "schedule.html": "p_schedule", "live.html": "p_live", "payments.html": "p_payments", "account.html": "p_account", "community.html": "p_community" };
    var links = prof && prof.role === "staff" ? [["admin.html", "Ù„ÙˆØ­Ø© Ø§Ù„Ù…Ø¹Ù„Ù…", "admin"]] : isT
      ? [["admin.html", "Ù„ÙˆØ­Ø© Ø§Ù„Ù…Ø¹Ù„Ù…", "admin"], ["schedule.html", "Ù…ÙˆØ§Ø¹ÙŠØ¯ Ø§Ù„Ø­ØµØµ", "schedule"], ["live.html", "Ø§Ù„Ø­ØµØµ Ø§Ù„Ù…Ø¨Ø§Ø´Ø±Ø©", "live"], ["account.html", "Ø·Ù„Ø¨Ø§Øª Ø§Ù„Ø£Ø³Ù…Ø§Ø¡", "account"], ["community.html", "Ø§Ù„Ù…Ø¬ØªÙ…Ø¹", "community"]]
      : [["dashboard.html", "Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠØ©", "home"], ["review.html", "Ø§Ù„Ù…Ø±Ø§Ø¬Ø¹Ø©", "review"], ["flashcards.html", "Ø§Ù„Ø¨Ø·Ø§Ù‚Ø§Øª", "cards"], ["attendance.html", "Ø§Ù„Ø­Ø¶ÙˆØ±", "att"], ["tasks.html", "Ù…Ù‡Ø§Ù…ÙŠ", "tasks"], ["messages.html", "Ø±Ø³Ø§Ø¦Ù„ÙŠ", "messages"], ["skills.html", "Ø§Ù„ÙƒØªØ§Ø¨Ø© ÙˆØ§Ù„Ù…Ø­Ø§Ø¯Ø«Ø©", "skills"], ["examprep.html", "IELTS / TOEFL", "examprep"], ["exams.html", "Ø§Ù„Ø§Ù…ØªØ­Ø§Ù†Ø§Øª", "exams"], ["friends.html", "Ø£ØµØ¯Ù‚Ø§Ø¦ÙŠ", "friends"], ["speaking.html", "Ø§Ù„Ù…Ø­Ø§Ø¯Ø«Ø©", "speak"], ["certificates.html", "Ø§Ù„Ø´Ù‡Ø§Ø¯Ø§Øª", "cert"], ["schedule.html", "Ù…ÙˆØ§Ø¹ÙŠØ¯ Ø§Ù„Ø­ØµØµ", "schedule"], ["live.html", "Ø§Ù„Ø­ØµØµ Ø§Ù„Ù…Ø¨Ø§Ø´Ø±Ø©", "live"], ["payments.html", "Ø§Ù„Ø¯ÙØ¹", "payments"], ["account.html", "Ø­Ø³Ø§Ø¨ÙŠ", "account"], ["community.html", "Ø§Ù„Ù…Ø¬ØªÙ…Ø¹", "community"]].filter(function (l) { return !FOFF[l[0]] || KZ.on(FOFF[l[0]]); });
    var h = '<div class="wrap"><a href="' + (isT ? "admin.html" : "dashboard.html") + '"><img src="kimza-logo-gold.png" alt="KIMZA Academy"></a>' + '' +
      '<nav class="links" aria-label="Main">' + links.map(function (l) { return '<a href="' + l[0] + '"' + (l[2] === active ? ' aria-current="page"' : "") + ">" + l[1] + "</a>"; }).join("") +
      '<button class="btn btn-ghost sm" id="lookBtn" type="button" title="Ù…Ø¸Ù‡Ø±ÙŠ" aria-label="Ù…Ø¸Ù‡Ø±ÙŠ" style="color:var(--cream)">ðŸŽ¨</button>' + '<span class="who">' + esc(prof ? prof.full_name : "") + '</span><button class="btn btn-ghost sm" id="logoutBtn" type="button" style="color:var(--cream)">Ø®Ø±ÙˆØ¬</button></nav></div>';
    var el = document.getElementById("appHeader");
    if (el) el.innerHTML = h;
    try { KZ.mountBoardButton(); KZ.mountRecorderButton(); KZ.mountBellButton(); } catch (e) {} try { KZ.mountTodoButton && KZ.mountTodoButton(); } catch (e) {} try { KZ.mountPenButton && KZ.mountPenButton(); } catch (e) {} try { KZ.mountTimerButton && KZ.mountTimerButton(); } catch (e) {}
    try { KZ.startSelectSearch(); } catch (e) {}
    if (isT) { try { sb.from("name_requests").select("id", { count: "exact", head: true }).eq("status", "pending").then(function (r) { var n = r && r.count; var l = document.querySelector('#appHeader a[href="account.html"]'); if (n && l) l.insertAdjacentHTML("beforeend", ' <span style="background:#c62828;color:#fff;border-radius:20px;padding:0 8px;font-weight:800">' + n + "</span>"); }); } catch (e) {} }
    try { KZ.notifyStart(); } catch (e) {}
    var lkb = document.getElementById("lookBtn"); if (lkb) lkb.addEventListener("click", function () { KZ.openLook(); });
    try { KZ.initReveal(); } catch (e) {}
    var lb = document.getElementById("logoutBtn");
    if (lb) lb.addEventListener("click", async function () { await sb.auth.signOut(); location.href = "login.html"; });
    if (window.KZ_PORTAL) window.KZ_PORTAL.mount();
  }

  var KZ = { sb: sb, esc: esc, fmtDate: fmtDate, toast: toast, errMsg: errMsg, requireAuth: requireAuth, shell: shell, DOMAIN: DOMAIN, profile: null, user: null };
  window.KZ = KZ;
  // ---- personal whiteboard (every signed-in user, every page) ----
  KZ.loadBoard = function () {
    if (window.KZBoard) return Promise.resolve();
    if (KZ._bp) return KZ._bp;
    KZ._bp = new Promise(function (res, rej) {
      var s0 = document.querySelector('script[src*="app.js"]'), src = s0 ? s0.getAttribute("src").replace("app.js", "board.js") : "board.js";
      var s = document.createElement("script"); s.src = src; s.onload = function () { res(); }; s.onerror = function () { KZ._bp = null; rej(new Error("board")); }; document.head.appendChild(s);
    });
    return KZ._bp;
  };
  // teacher: upload a blob (image / audio) into a lesson folder (visible to students)
  KZ.saveBlobToLesson = async function (blob, lessonId, title, ext) {
    var chk = await sb.from("lessons").select("id").eq("id", lessonId).maybeSingle();
    if (!chk.data) throw new Error("Ù„Ø§ ÙŠÙˆØ¬Ø¯ Ø¯Ø±Ø³ Ø¨Ù‡Ø°Ø§ Ø§Ù„Ø±Ù‚Ù…: " + lessonId);
    var path = lessonId + "/" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7) + "." + (ext || "bin");
    var up = await sb.storage.from("lesson-files").upload(path, blob, { contentType: blob.type || "application/octet-stream" });
    if (up.error) throw new Error(up.error.message);
    var ins = await sb.from("lesson_files").insert({ lesson_id: lessonId, title: title, path: path, mime: blob.type || null, size: blob.size, is_open: true, downloadable: false, sort: 900 });
    if (ins.error) throw new Error(ins.error.message);
  };
  KZ.openBoard = async function () {
    try { await KZ.loadBoard(); } catch (e) { toast("ØªØ¹Ø°Ø± ØªØ­Ù…ÙŠÙ„ Ø§Ù„Ø³Ø¨ÙˆØ±Ø©.", true); return; }
    var ov = document.getElementById("kzbOv");
    if (!ov) {
      var G = { x: 0, y: 0, w: 0, h: 0, max: false, min: false };
      try { G = Object.assign(G, JSON.parse(localStorage.getItem("kzb-win") || "{}")); } catch (e) {}
      var vw = window.innerWidth, vh = window.innerHeight;
      if (!G.w || G.w < 280) { G.w = Math.min(760, vw - 24); G.h = Math.min(520, vh - 80); G.x = Math.max(8, vw - G.w - 16); G.y = Math.max(8, vh - G.h - 72); }
      ov = document.createElement("div"); ov.id = "kzbOv";
      ov.style.cssText = "position:fixed;z-index:9998;background:#0B1F44;display:none;flex-direction:column;border:2px solid #D4AF37;border-radius:14px;box-shadow:0 14px 50px rgba(0,0,0,.55);overflow:hidden;direction:rtl";
      var bs = "font:inherit;border:1px solid #D4AF37;background:transparent;color:#F8F4E9;border-radius:9px;padding:4px 10px;cursor:pointer;min-height:32px";
      ov.innerHTML = '<div id="kzbHd" style="display:flex;align-items:center;gap:6px;padding:5px 10px;color:#F8F4E9;font-weight:700;cursor:move;touch-action:none;user-select:none;-webkit-user-select:none"><span style="flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">ðŸ§‘â€ðŸ« Ø³Ø¨ÙˆØ±ØªÙŠ â ¿ Ø§Ø³Ø­Ø¨ Ù…Ù† Ù‡Ù†Ø§</span><button type="button" id="kzbMin" title="ØªØµØºÙŠØ± Ø¥Ù„Ù‰ Ø´Ø±ÙŠØ·" style="' + bs + '">â€”</button><button type="button" id="kzbMax" title="ØªÙƒØ¨ÙŠØ± / Ø§Ø³ØªØ±Ø¬Ø§Ø¹ Ø§Ù„Ø­Ø¬Ù…" style="' + bs + '">â–¢</button><button type="button" id="kzbFs" title="Ù…Ù„Ø¡ Ø§Ù„Ø´Ø§Ø´Ø© Ø¨Ø§Ù„ÙƒØ§Ù…Ù„" style="' + bs + '">â›¶</button><button type="button" id="kzbClose" title="Ø¥ØºÙ„Ø§Ù‚ (ØªØ¨Ù‚Ù‰ Ù…Ø­ÙÙˆØ¸Ø©)" style="font:inherit;border:0;background:#D4AF37;color:#0B1F44;border-radius:9px;padding:4px 12px;cursor:pointer;font-weight:700;min-height:32px">âœ•</button></div><div id="kzbHost" style="flex:1;min-height:0;position:relative"></div>';
      document.body.appendChild(ov);
      var handles = [["n", "top:-3px;left:12px;right:12px;height:8px;cursor:ns-resize"], ["s", "bottom:-3px;left:12px;right:12px;height:8px;cursor:ns-resize"], ["w", "left:-3px;top:12px;bottom:12px;width:8px;cursor:ew-resize"], ["e", "right:-3px;top:12px;bottom:12px;width:8px;cursor:ew-resize"], ["nw", "top:-3px;left:-3px;width:16px;height:16px;cursor:nwse-resize"], ["ne", "top:-3px;right:-3px;width:16px;height:16px;cursor:nesw-resize"], ["sw", "bottom:-3px;left:-3px;width:18px;height:18px;cursor:nesw-resize"], ["se", "bottom:-3px;right:-3px;width:22px;height:22px;cursor:nwse-resize;background:linear-gradient(135deg,transparent 50%,#D4AF37 50%)"]];
      handles.forEach(function (h) { var d = document.createElement("div"); d.dataset.h = h[0]; d.style.cssText = "position:absolute;z-index:3;touch-action:none;" + h[1]; ov.appendChild(d); });
      function apply() {
        var vw2 = window.innerWidth, vh2 = window.innerHeight;
        if (G.max) { ov.style.left = "0"; ov.style.top = "0"; ov.style.width = vw2 + "px"; ov.style.height = vh2 + "px"; ov.style.borderRadius = "0"; ov.style.borderWidth = "0"; }
        else {
          G.w = Math.max(280, Math.min(G.w, vw2)); G.h = Math.max(200, Math.min(G.h, vh2)); G.x = Math.max(-G.w + 80, Math.min(G.x, vw2 - 80)); G.y = Math.max(0, Math.min(G.y, vh2 - 40));
          ov.style.left = G.x + "px"; ov.style.top = G.y + "px"; ov.style.width = G.w + "px"; ov.style.height = (G.min ? 44 : G.h) + "px"; ov.style.borderRadius = "14px"; ov.style.borderWidth = "2px";
        }
        document.getElementById("kzbHost").style.display = G.min && !G.max ? "none" : "block";
        try { localStorage.setItem("kzb-win", JSON.stringify(G)); } catch (e) {}
        if (KZ._boardInst) setTimeout(function () { KZ._boardInst.resize(); }, 30);
      }
      KZ._boardApply = apply;
      var drag = null;
      document.getElementById("kzbHd").addEventListener("pointerdown", function (e) { if (e.target.tagName === "BUTTON" || G.max) return; drag = { mode: "move", sx: e.clientX, sy: e.clientY, x: G.x, y: G.y }; e.currentTarget.setPointerCapture(e.pointerId); });
      ov.querySelectorAll("[data-h]").forEach(function (h) { h.addEventListener("pointerdown", function (e) { if (G.max) return; drag = { mode: h.dataset.h, sx: e.clientX, sy: e.clientY, x: G.x, y: G.y, w: G.w, h: G.h }; h.setPointerCapture(e.pointerId); e.preventDefault(); }); });
      function mv(e) {
        if (!drag) return; var dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
        if (drag.mode === "move") { G.x = drag.x + dx; G.y = drag.y + dy; }
        else {
          var m = drag.mode;
          if (m.indexOf("e") >= 0) G.w = Math.max(280, drag.w + dx);
          if (m.indexOf("s") >= 0) G.h = Math.max(200, drag.h + dy);
          if (m.indexOf("w") >= 0) { var nw = Math.max(280, drag.w - dx); G.x = drag.x + (drag.w - nw); G.w = nw; }
          if (m.indexOf("n") >= 0) { var nh = Math.max(200, drag.h - dy); G.y = drag.y + (drag.h - nh); G.h = nh; }
        }
        G.min = false; apply();
      }
      document.addEventListener("pointermove", mv); document.addEventListener("pointerup", function () { drag = null; });
      window.addEventListener("resize", function () { if (ov.style.display !== "none" && !document.fullscreenElement) apply(); });
      var sess = (await sb.auth.getSession()).data.session;
      KZ._boardInst = KZBoard.mount(document.getElementById("kzbHost"), { sb: sb, table: "user_boards", col: "user_id", val: sess.user.id });
      KZ._boardInst.setFull(true);
      document.getElementById("kzbClose").addEventListener("click", KZ.closeBoard);
      document.getElementById("kzbMin").addEventListener("click", function () { G.min = !G.min; G.max = false; apply(); });
      document.getElementById("kzbMax").addEventListener("click", function () { G.max = !G.max; G.min = false; apply(); });
      document.getElementById("kzbFs").addEventListener("click", function () { if (document.fullscreenElement) document.exitFullscreen(); else if (ov.requestFullscreen) ov.requestFullscreen().catch(function () {}); });
      document.addEventListener("fullscreenchange", function () {
        if (document.fullscreenElement === ov) { ov.style.left = "0"; ov.style.top = "0"; ov.style.width = "100vw"; ov.style.height = "100vh"; ov.style.borderRadius = "0"; ov.style.borderWidth = "0"; if (KZ._boardInst) setTimeout(function () { KZ._boardInst.resize(); }, 80); }
        else if (ov.style.display !== "none") apply();
      });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape" && ov.style.display !== "none" && !document.fullscreenElement && !document.querySelector(".kzb-ed") && G.max) { G.max = false; apply(); } });
    }
    ov.style.display = "flex";
    var fab = document.getElementById("kzbFab"); if (fab) fab.style.display = "none";
    KZ._boardApply(); setTimeout(function () { if (KZ._boardInst) { KZ._boardInst.resize(); KZ._boardInst.setFull(true); } }, 60);
  };
  KZ.closeBoard = function () {
    var ov = document.getElementById("kzbOv"); if (!ov) return;
    try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {}
    if (KZ._boardInst) KZ._boardInst.flush(); ov.style.display = "none";
    var fab = document.getElementById("kzbFab"); if (fab) fab.style.display = "";
  };
  // ---- temporary voice recorder (stays on the student's device; nothing is uploaded) ----
  KZ.dragFab = function (b, key, defX, defY) {
    var pos = null; try { pos = JSON.parse(localStorage.getItem(key) || "null"); } catch (e) {}
    function place(x, y) {
      var w = b.offsetWidth || 44, h = b.offsetHeight || 44;
      x = Math.max(4, Math.min(innerWidth - w - 4, x)); y = Math.max(4, Math.min(innerHeight - h - 4, y));
      b.style.left = x + "px"; b.style.top = y + "px"; b.style.right = "auto"; b.style.bottom = "auto"; 
    }
    place(pos && isFinite(pos.x) ? pos.x : defX, pos && isFinite(pos.y) ? pos.y : defY());
    var sx = 0, sy = 0, ox = 0, oy = 0, moved = false, down = false;
    b.style.touchAction = "none";
    b.addEventListener("pointerdown", function (e) { down = true; moved = false; sx = e.clientX; sy = e.clientY; ox = b.offsetLeft; oy = b.offsetTop; try { b.setPointerCapture(e.pointerId); } catch (x) {} });
    b.addEventListener("pointermove", function (e) { if (!down) return; var dx = e.clientX - sx, dy = e.clientY - sy; if (!moved && Math.hypot(dx, dy) < 6) return; moved = true; place(ox + dx, oy + dy); });
    b.addEventListener("pointerup", function () { down = false; if (moved) { try { localStorage.setItem(key, JSON.stringify({ x: b.offsetLeft, y: b.offsetTop })); } catch (x) {} } });
    b.addEventListener("click", function (e) { if (moved) { e.stopImmediatePropagation(); e.preventDefault(); moved = false; } }, true);
    addEventListener("resize", function () { place(b.offsetLeft, b.offsetTop); });
  };
  KZ.mountRecorderButton = function () {
    if (document.getElementById("kzrFab")) return;
    var b = document.createElement("button"); b.id = "kzrFab"; b.type = "button"; b.title = "Ø³Ø¬Ù‘Ù„ ØµÙˆØªÙƒ ÙˆØ§Ø³Ù…Ø¹Ù‡";
    b.style.cssText = "position:fixed;z-index:900;width:44px;height:44px;font-size:20px;line-height:1;border:2px solid #D4AF37;background:#0B1F44;color:#F8F4E9;border-radius:50%;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center;padding:0;opacity:.92";
    b.setAttribute("aria-label", "Ø³Ø¬Ù‘Ù„ ØµÙˆØªÙƒ (Ø§Ø³Ø­Ø¨ Ø§Ù„Ø²Ø± Ù„ØªØ­Ø±ÙŠÙƒÙ‡)"); b.title = "Ø³Ø¬Ù‘Ù„ ØµÙˆØªÙƒ (Ø§Ø³Ø­Ø¨ Ø§Ù„Ø²Ø± Ù„ØªØ­Ø±ÙŠÙƒÙ‡)";
    b.textContent = "ðŸŽ™";
    var panel = null, mr = null, chunks = [], stream = null, url = null, t0 = 0, tm = null, mime = "";
    function cleanup() { if (url) { URL.revokeObjectURL(url); url = null; } chunks = []; }
    function stopStream() { if (stream) { stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; } if (tm) { clearInterval(tm); tm = null; } }
    function draw(state) {
      if (!panel) return;
      var h = '<div style="display:flex;align-items:center;gap:6px;margin-bottom:6px"><strong style="flex:1">ðŸŽ™ Ø³Ø¬Ù‘Ù„ ØµÙˆØªÙƒ</strong><button type="button" id="kzrX" style="border:0;background:transparent;color:inherit;font-size:18px;cursor:pointer">âœ•</button></div>';
      if (state === "idle") h += '<p style="margin:0 0 8px;font-size:13px;opacity:.85">Ø§Ù‚Ø±Ø£ Ø§Ù„ÙƒÙ„Ù…Ø§Øª Ø£Ùˆ Ø§Ù„Ù‚ØµØ© Ø¨ØµÙˆØª Ø¹Ø§Ù„Ù Ø«Ù… Ø§Ø³Ù…Ø¹ Ù†ÙØ³Ùƒ. Ø§Ù„ØªØ³Ø¬ÙŠÙ„ <b>Ù…Ø¤Ù‚Øª Ø¹Ù„Ù‰ Ø¬Ù‡Ø§Ø²Ùƒ ÙÙ‚Ø·</b> ÙˆÙ„Ø§ ÙŠØ³Ù…Ø¹Ù‡ Ø£Ø­Ø¯ØŒ ÙˆÙ„Ø§ Ø§Ù„Ù…Ø¹Ù„Ù….</p><button type="button" class="btn btn-primary" id="kzrGo">âº Ø§Ø¨Ø¯Ø£ Ø§Ù„ØªØ³Ø¬ÙŠÙ„</button>';
      else if (state === "rec") h += '<p style="margin:0 0 8px">âº Ø¬Ø§Ø±Ù Ø§Ù„ØªØ³Ø¬ÙŠÙ„... <b id="kzrT">0:00</b></p><button type="button" class="btn btn-primary" id="kzrStop">â¹ Ø¥ÙŠÙ‚Ø§Ù</button>';
      else if (state === "done") h += '<audio controls src="' + url + '" style="width:100%"></audio><div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap"><button type="button" class="btn btn-primary sm" id="kzrSave">ðŸ’¾ Ø­ÙØ¸ Ø¹Ù„Ù‰ Ø¬Ù‡Ø§Ø²ÙŠ</button><button type="button" class="btn danger sm" id="kzrDel">ðŸ—‘ Ø­Ø°Ù</button><button type="button" class="btn btn-ghost sm" id="kzrAgain">âº ØªØ³Ø¬ÙŠÙ„ Ø¬Ø¯ÙŠØ¯</button></div><p style="margin:8px 0 0;font-size:12px;opacity:.8">Ø¥Ù† Ù„Ù… ØªØ­ÙØ¸Ù‡ Ø³ÙŠÙØ­Ø°Ù Ø¹Ù†Ø¯ Ø¥ØºÙ„Ø§Ù‚ Ø§Ù„ØµÙØ­Ø©.</p>';
      else h += '<p style="margin:0;color:#ffb4b4">' + state + "</p>";
      panel.innerHTML = h;
      var q = function (id) { return panel.querySelector(id); };
      if (q("#kzrX")) q("#kzrX").onclick = function () { if (mr && mr.state === "recording") { try { mr.stop(); } catch (e) {} } stopStream(); panel.style.display = "none"; };
      if (q("#kzrGo")) q("#kzrGo").onclick = start;
      if (q("#kzrStop")) q("#kzrStop").onclick = function () { try { mr.stop(); } catch (e) {} };
      if (q("#kzrSave")) q("#kzrSave").onclick = function () { var ext = /mp4/.test(mime) ? "m4a" : /ogg/.test(mime) ? "ogg" : "webm"; var nm = prompt("Ø§Ø³Ù… Ø§Ù„ØªØ³Ø¬ÙŠÙ„:", "ØªØ³Ø¬ÙŠÙ„ÙŠ"); if (nm === null) return; var a2 = document.createElement("a"); a2.href = url; a2.download = (nm.trim() || "ØªØ³Ø¬ÙŠÙ„ÙŠ") + "." + ext; document.body.appendChild(a2); a2.click(); a2.remove(); };
      if (q("#kzrDel")) q("#kzrDel").onclick = function () { cleanup(); draw("idle"); };
      if (q("#kzrAgain")) q("#kzrAgain").onclick = function () { cleanup(); start(); };
    }
    async function start() {
      try {
        cleanup(); stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        var opts = {}; ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg"].some(function (m) { if (window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) { opts.mimeType = m; return true; } return false; });
        mr = new MediaRecorder(stream, opts); mime = mr.mimeType || opts.mimeType || "audio/webm";
        mr.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
        mr.onstop = function () { stopStream(); if (chunks.length) { url = URL.createObjectURL(new Blob(chunks, { type: mime })); draw("done"); } else draw("idle"); };
        mr.start(); t0 = Date.now(); draw("rec");
        tm = setInterval(function () { var s = Math.floor((Date.now() - t0) / 1000), el = document.getElementById("kzrT"); if (el) el.textContent = Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }, 500);
      } catch (e) { stopStream(); draw("ØªØ¹Ø°Ø± Ø§Ù„ÙˆØµÙˆÙ„ Ø¥Ù„Ù‰ Ø§Ù„Ù…ÙŠÙƒØ±ÙˆÙÙˆÙ†. Ø§Ø³Ù…Ø­ Ù„Ù„Ù…ØªØµÙØ­ Ø¨Ø§Ø³ØªØ®Ø¯Ø§Ù…Ù‡ Ø«Ù… Ø£Ø¹Ø¯ Ø§Ù„Ù…Ø­Ø§ÙˆÙ„Ø©."); }
    }
    b.addEventListener("click", function () {
      if (!panel) { panel = document.createElement("div"); panel.style.cssText = "position:fixed;bottom:70px;inset-inline-start:16px;z-index:901;width:min(320px,calc(100vw - 32px));background:#0B1F44;color:#F8F4E9;border:2px solid #D4AF37;border-radius:14px;padding:12px;box-shadow:0 10px 36px rgba(0,0,0,.5);display:none"; document.body.appendChild(panel); draw("idle"); }
      panel.style.display = panel.style.display === "none" ? "block" : "none";
      if (panel.style.display === "block") {
        var r = b.getBoundingClientRect(), pw = panel.offsetWidth || 300, ph = panel.offsetHeight || 160;
        var px = Math.max(8, Math.min(innerWidth - pw - 8, r.left)), py = r.top > innerHeight / 2 ? r.top - ph - 8 : r.bottom + 8;
        panel.style.left = px + "px"; panel.style.top = Math.max(8, Math.min(innerHeight - ph - 8, py)) + "px"; panel.style.bottom = "auto"; panel.style.right = "auto";
      }
    });
    document.body.appendChild(b);
    KZ.dragFab(b, "kz-fab-rec", 8, function () { return Math.round(innerHeight * 0.42) + 52; });
  };
  KZ.mountBoardButton = function () {
    if (document.getElementById("kzbFab")) return;
    var b = document.createElement("button"); b.id = "kzbFab"; b.type = "button"; b.title = "Ø§ÙØªØ­ Ø³Ø¨ÙˆØ±ØªÙŠ Ù„Ù„ÙƒØªØ§Ø¨Ø© ÙˆØ§Ù„ØªØ¯Ø±Ø¨";
    b.style.cssText = "position:fixed;z-index:900;width:44px;height:44px;font-size:20px;line-height:1;border:2px solid #D4AF37;background:#0B1F44;color:#F8F4E9;border-radius:50%;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center;padding:0;opacity:.92";
    b.setAttribute("aria-label", "Ø§Ù„Ø³Ø¨ÙˆØ±Ø© (Ø§Ø³Ø­Ø¨ Ø§Ù„Ø²Ø± Ù„ØªØ­Ø±ÙŠÙƒÙ‡)"); b.title = "Ø§Ù„Ø³Ø¨ÙˆØ±Ø© (Ø§Ø³Ø­Ø¨ Ø§Ù„Ø²Ø± Ù„ØªØ­Ø±ÙŠÙƒÙ‡)";
    b.textContent = "ðŸ§‘â€ðŸ«"; b.addEventListener("click", KZ.openBoard); document.body.appendChild(b);
    KZ.dragFab(b, "kz-fab-board", 8, function () { return Math.round(innerHeight * 0.42); });
  };
  // ----- fullscreen: move fixed FABs into the fullscreen element so they remain visible -----
  (function () {
    var FAB_IDS = ["kzBell", "kzrFab", "kzbFab", "kzTodo", "kzPen", "kzTick", "kzHand", "kzTimFab"];
    document.addEventListener("fullscreenchange", function () {
      var fs = document.fullscreenElement;
      FAB_IDS.forEach(function (id) {
        var el = document.getElementById(id);
        if (!el) return;
        var panel = document.getElementById(id + "P");
        if (fs) {
          if (el.parentNode !== fs) { fs.appendChild(el); if (panel && panel.parentNode !== fs) fs.appendChild(panel); }
        } else {
          if (el.parentNode !== document.body) { document.body.appendChild(el); if (panel && panel.parentNode !== document.body) document.body.appendChild(panel); }
        }
      });
    });
  })();
  // ----- WhatsApp-style reply: swipe a message (either direction) or tap the arrow to reply to it -----
  KZ.quote = function (m) {
    if (!m) return "";
    var t = String(m.body || "").replace(/\s+/g, " "); if (t.length > 90) t = t.slice(0, 90) + "â€¦";
    return '<div style="border-inline-start:4px solid #D4AF37;background:rgba(0,0,0,.06);border-radius:8px;padding:4px 8px;margin:4px 0;font-size:.85rem;opacity:.9">â†© ' + KZ.esc(t) + "</div>";
  };
  KZ.replyBtn = function (id) { return ' <button type="button" data-rpl="' + id + '" title="Ø±Ø¯ Ø¹Ù„Ù‰ Ù‡Ø°Ù‡ Ø§Ù„Ø±Ø³Ø§Ù„Ø©" aria-label="Ø±Ø¯" style="border:0;background:none;cursor:pointer;font-size:1rem;padding:0 4px;opacity:.7">â†©</button>'; };
  // box = the scroll container (stays in the page), input = the textarea, byId(id) -> message row
  KZ.chatReply = function (box, input, byId) {
    var st = { id: null }, bar = null;
    function show(id) {
      var m = byId(id); if (!m) return; st.id = id;
      if (!bar) { bar = document.createElement("div"); bar.style.cssText = "display:flex;align-items:center;gap:8px;border-inline-start:4px solid #D4AF37;background:rgba(212,175,55,.14);border-radius:8px;padding:6px 10px;margin-bottom:6px;font-size:.9rem"; input.parentNode.insertBefore(bar, input.previousElementSibling && input.previousElementSibling.tagName === "LABEL" ? input.previousElementSibling : input); }
      var t = String(m.body || "").replace(/\s+/g, " "); if (t.length > 80) t = t.slice(0, 80) + "â€¦";
      bar.innerHTML = '<span style="flex:1">â†© Ø±Ø¯Ù‘Ø§Ù‹ Ø¹Ù„Ù‰: ' + KZ.esc(t) + '</span><button type="button" style="border:0;background:none;cursor:pointer;font-size:1.1rem" aria-label="Ø¥Ù„ØºØ§Ø¡ Ø§Ù„Ø±Ø¯">âœ•</button>';
      bar.querySelector("button").onclick = clear; bar.style.display = "flex"; input.focus();
    }
    function clear() { st.id = null; if (bar) bar.style.display = "none"; }
    box.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("[data-rpl]"); if (b) show(Number(b.getAttribute("data-rpl"))); });
    var el = null, sx = 0, sy = 0, dx = 0, lock = false, active = false;
    box.addEventListener("pointerdown", function (e) { el = e.target.closest && e.target.closest("[data-mid]"); if (!el || (e.target.closest && e.target.closest("button,a"))) { el = null; return; } sx = e.clientX; sy = e.clientY; dx = 0; lock = false; active = true; });
    box.addEventListener("pointermove", function (e) {
      if (!active || !el) return; var mx = e.clientX - sx, my = e.clientY - sy;
      if (!lock) { if (Math.abs(my) > 12 && Math.abs(my) > Math.abs(mx)) { active = false; return; } if (Math.abs(mx) > 8) lock = true; else return; }
      dx = Math.max(-90, Math.min(90, mx)); el.style.transition = "none"; el.style.transform = "translateX(" + dx + "px)";
    });
    function end() { if (!el) return; var id = Number(el.getAttribute("data-mid")), hit = Math.abs(dx) > 55; el.style.transition = "transform .18s"; el.style.transform = ""; el = null; active = false; if (hit) show(id); dx = 0; }
    box.addEventListener("pointerup", end); box.addEventListener("pointercancel", end); box.addEventListener("pointerleave", end);
    return { get: function () { return st.id; }, clear: clear };
  };
  // ----- search box above every long list (students, lessons ...): type a few letters to filter -----
  function nrm(t) { return String(t || "").toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "").replace(/[Ø£Ø¥Ø¢]/g, "Ø§").replace(/Ù‰/g, "ÙŠ").replace(/Ø©/g, "Ù‡").replace(/[Ù -Ù©]/g, function (d) { return String(d.charCodeAt(0) - 1632); }); }
  KZ.enhanceSelects = function (root) {
    if (!(KZ.profile && (KZ.profile.role === "teacher" || KZ.profile.role === "staff"))) return;
    (root || document).querySelectorAll("select").forEach(function (sel) {
      if (sel.dataset.kzs || sel.dataset.nosearch || sel.options.length < 8 || !sel.parentNode) return;
      sel.dataset.kzs = "1";
      // the search box and its list live together in one wrapper, so they can never drift apart
      var wrap = document.createElement("div"); wrap.className = "kzs-wrap"; wrap.style.cssText = "display:block;width:100%";
      sel.parentNode.insertBefore(wrap, sel);
      var inp = document.createElement("input"); inp.type = "search"; inp.placeholder = "ðŸ”Ž Ø§Ø¨Ø­Ø« ÙÙŠ Ù‡Ø°Ù‡ Ø§Ù„Ù‚Ø§Ø¦Ù…Ø©â€¦"; inp.setAttribute("aria-label", "Ø¨Ø­Ø« ÙÙŠ Ø§Ù„Ù‚Ø§Ø¦Ù…Ø©");
      inp.style.cssText = "display:block;width:100%;margin-bottom:4px;box-sizing:border-box";
      wrap.appendChild(inp); wrap.appendChild(sel);
      var all = null, mine = false;
      function read() { return Array.prototype.map.call(sel.options, function (o) { return { v: o.value, t: o.textContent, d: o.disabled }; }); }
      function fill(list, keepVal) {
        mine = true; sel.innerHTML = "";
        list.forEach(function (o) { var e = document.createElement("option"); e.value = o.v; e.textContent = o.t; e.disabled = o.d; sel.appendChild(e); });
        if (keepVal !== undefined && keepVal !== null) sel.value = keepVal;
        setTimeout(function () { mine = false; }, 0);
      }
      // the page refilled the list by itself (a new set of students, lessons ...): forget the old copy and the typed text
      new MutationObserver(function () { if (mine) return; all = null; inp.value = ""; }).observe(sel, { childList: true });
      inp.addEventListener("input", function () {
        var q = nrm(inp.value.trim()), sv = sel.value;
        if (!all) all = read();
        if (!q) { fill(all, sv); return; }
        var words = q.split(/\s+/);
        var m = all.filter(function (o) { var t = nrm(o.t + " " + o.v); return o.v === sv || words.every(function (w) { return t.indexOf(w) >= 0; }); });
        fill(m, sv);
      });
      inp.addEventListener("keydown", function (e) {
        if (e.key !== "Enter") return; e.preventDefault();
        var f = Array.prototype.filter.call(sel.options, function (o) { return o.value !== "" && !o.disabled; })[0];
        if (f && !sel.multiple) { sel.value = f.value; sel.dispatchEvent(new Event("change", { bubbles: true })); }
      });
    });
  };
  // ----- teacher panel: a search box above every long list of rows/cards/table rows -----
  KZ.enhanceLists = function (root) {
    if (!(KZ.profile && (KZ.profile.role === "teacher" || KZ.profile.role === "staff"))) return;
    var scope = root.querySelector ? root.querySelector("#view") : null; if (!scope) return;
    // remove search boxes whose list has been replaced by the page
    document.querySelectorAll("input[data-kzl]").forEach(function (i) { if (!i._host || !i._host.isConnected) { if (i._cnt) i._cnt.remove(); i.remove(); } });
    if (scope.querySelector("#stQ")) return;
    var cands = [];
    scope.querySelectorAll("*").forEach(function (el) {
      if (el.dataset.kzl || el.tagName === "SELECT" || el.tagName === "NAV" || el.tagName === "THEAD" || el.closest("[data-kzl-skip],.kzs-wrap")) return;
      var kids = Array.prototype.filter.call(el.children, function (c) { return c.nodeType === 1; });
      if (kids.length < 8) return;
      var sig = kids[0].tagName + "." + (kids[0].className || "").toString().split(" ")[0];
      var same = kids.filter(function (c) { return c.tagName + "." + (c.className || "").toString().split(" ")[0] === sig; });
      if (same.length < 8 || same.length < kids.length * 0.8) return;
      var avg = same.reduce(function (s, c) { return s + (c.textContent || "").trim().length; }, 0) / same.length;
      if (avg < 12) return;                                   // buttons / chips / tabs
      if (same[0].tagName === "OPTION" || same[0].tagName === "LI" && el.closest(".agroups,.tabs")) return;
      cands.push({ el: el, sig: sig });
    });
    cands.forEach(function (c) {
      if (cands.some(function (o) { return o.el !== c.el && o.el.contains(c.el); })) return;   // keep the outermost
      if (c.el.dataset.kzl) return; c.el.dataset.kzl = "1";
      var host = c.el.tagName === "TBODY" ? c.el.closest("table") : c.el;
      var holder = host.parentNode; if (!holder) return;
      var inp = document.createElement("input"); inp.type = "search"; inp.placeholder = "ðŸ”Ž Ø§Ø¨Ø­Ø« ÙÙŠ Ø§Ù„Ù‚Ø§Ø¦Ù…Ø© Ø§Ù„ØªÙŠ ØªØ­ØªÙ‡â€¦"; inp.setAttribute("aria-label", "Ø¨Ø­Ø« ÙÙŠ Ø§Ù„Ù‚Ø§Ø¦Ù…Ø©");
      inp.style.cssText = "display:block;width:100%;box-sizing:border-box;margin:6px 0 4px;grid-column:1/-1;flex:0 0 100%"; inp.dataset.kzl = "1"; inp._host = c.el;
      holder.insertBefore(inp, host);
      var cnt = document.createElement("div"); cnt.className = "muted"; cnt.style.cssText = "margin:0 0 8px;font-size:.85rem;grid-column:1/-1;flex:0 0 100%"; inp.after(cnt); inp._cnt = cnt;
      inp.addEventListener("input", function () {
        // the rows are read again at every keystroke, so a list the page redrew is still searched
        var items = Array.prototype.filter.call(c.el.children, function (k) { return k.nodeType === 1 && k.tagName + "." + (k.className || "").toString().split(" ")[0] === c.sig; });
        var q = nrm(inp.value.trim()), words = q ? q.split(/\s+/) : [], shown = 0;
        items.forEach(function (it) { var ok = !words.length || words.every(function (w) { return nrm(it.textContent).indexOf(w) >= 0; }); it.style.display = ok ? "" : "none"; if (ok) shown++; });
        cnt.textContent = words.length ? shown + " Ù…Ù† " + items.length : "";
      });
    });
  };
  KZ.startSelectSearch = function () {
    if (KZ._selObs) return; KZ._selObs = true; var t = null;
    function run() { try { KZ.enhanceSelects(document); } catch (e) {} try { KZ.enhanceLists(document); } catch (e) {} }
    new MutationObserver(function () { clearTimeout(t); t = setTimeout(run, 120); }).observe(document.body, { childList: true, subtree: true });
    run();
  };
  // ----- notification centre: a draggable bell on every portal page (works without any device permission) -----
  KZ.mountBellButton = function () {
    if (document.getElementById("kzBell")) return;
    var b = document.createElement("button"); b.id = "kzBell"; b.type = "button";
    b.style.cssText = "position:fixed;z-index:901;width:44px;height:44px;font-size:20px;line-height:1;border:2px solid #D4AF37;background:#0B1F44;color:#F8F4E9;border-radius:50%;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center;padding:0;opacity:.95";
    b.setAttribute("aria-label", "Ø§Ù„Ø¥Ø´Ø¹Ø§Ø±Ø§Øª (Ø§Ø³Ø­Ø¨ Ø§Ù„Ø²Ø± Ù„ØªØ­Ø±ÙŠÙƒÙ‡)"); b.title = "Ø§Ù„Ø¥Ø´Ø¹Ø§Ø±Ø§Øª (Ø§Ø³Ø­Ø¨ Ø§Ù„Ø²Ø± Ù„ØªØ­Ø±ÙŠÙƒÙ‡)";
    b.innerHTML = 'ðŸ””<span id="kzBellN" style="position:absolute;top:-6px;right:-6px;min-width:20px;height:20px;border-radius:10px;background:#c62828;color:#fff;font:700 12px/20px sans-serif;text-align:center;padding:0 5px;display:none"></span>';
    document.body.appendChild(b);
    KZ.dragFab(b, "kz-fab-bell", 8, function () { return Math.round(innerHeight * 0.42) - 52; });
    var sb = KZ.sb, uid = KZ.user ? KZ.user.id : "", isT = KZ.profile && (KZ.profile.role === "teacher" || KZ.profile.role === "staff"), items = [], panel = null;
    var seenKey = "kz-ann-seen-" + uid;
    function roomName(r) { return r === "all" ? "Ø§Ù„Ù…Ø¬ØªÙ…Ø¹ Ø§Ù„Ø¹Ø§Ù…" : /^L:/.test(r) ? "Ù…Ø¬ØªÙ…Ø¹ " + r.slice(2) : /^G:/.test(r) ? "Ù…Ø¬Ù…ÙˆØ¹Ø© Ø¯Ø±Ø§Ø³Ø©" : r; }
    function seen() { try { return localStorage.getItem(seenKey) || ""; } catch (e) { return ""; } }
    async function load() {
      var out = [], r = {};
      try { r = (await sb.rpc("my_notifications")).data || {}; } catch (e) {}
      var dis = {}; try { dis = JSON.parse(localStorage.getItem("kz-bell-dis-" + uid) || "{}"); } catch (e) {}
      function add(n, icon, text, href) { n = Number(n) || 0; var k = href; if (n <= (dis[k] || 0)) { if (n < (dis[k] || 0)) { dis[k] = n; } n = 0; } else { n = n - (dis[k] || 0); } if (n > 0) out.push({ n: n, icon: icon, text: text + (n > 1 ? " (" + n + ")" : ""), href: href, key: href }); }
      if (isT) {
        add(r.student_msgs, "âœ‰ï¸", "Ø±Ø³Ø§Ø¦Ù„ Ø¬Ø¯ÙŠØ¯Ø© Ù…Ù† Ø§Ù„Ø·Ù„Ø§Ø¨", "admin.html#messages"); add(r.name_req, "âœï¸", "Ø·Ù„Ø¨Ø§Øª ØªØºÙŠÙŠØ± Ø§Ø³Ù…", "account.html"); add(r.pay_req, "ðŸ’³", "Ø¥ÙŠØµØ§Ù„Ø§Øª ÙˆØ·Ù„Ø¨Ø§Øª Ø¯ÙØ¹", "admin.html#payments"); add(r.up_req, "ðŸš€", "Ø·Ù„Ø§Ø¨ ÙˆØ§ÙÙ‚ÙˆØ§ Ø¹Ù„Ù‰ Ø§Ø®ØªØ¨Ø§Ø±Ø§Øª Ø§Ù„ØªØ±Ù‚ÙŠØ©", "admin.html#upgrades"); add(r.new_students, "ðŸ§‘â€ðŸŽ“", "Ø·Ù„Ø§Ø¨ Ø¬Ø¯Ø¯ ÙŠÙ†ØªØ¸Ø±ÙˆÙ† Ø§Ù„Ù‚Ø¨ÙˆÙ„", "admin.html#applications"); add(r.events, "ðŸ”‘", "Ø·Ù„Ø§Ø¨ ØºÙŠÙ‘Ø±ÙˆØ§ ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ±", "admin.html#events");
        if (KZ.profile.role === "teacher") { try { var pb = await sb.from("speaking_bookings").select("id", { count: "exact", head: true }).eq("status", "pending"); add(pb.count, "ðŸ“…", "Ø·Ù„Ø¨Ø§Øª Ø­Ø¬Ø² Ø­ØµØµ Ù…Ø­Ø§Ø¯Ø«Ø©", "admin.html#bookings"); var po = await sb.from("testimonials").select("id", { count: "exact", head: true }).eq("status", "pending"); add(po.count, "ðŸ’¬", "Ø¢Ø±Ø§Ø¡ Ø·Ù„Ø§Ø¨ Ø¨Ø§Ù†ØªØ¸Ø§Ø± Ø§Ù„Ù…ÙˆØ§ÙÙ‚Ø©", "admin.html#opinions"); } catch (e) {} }
      } else {
        add(r.teacher_msgs, "âœ‰ï¸", "Ø±Ø³Ø§Ù„Ø© Ø¬Ø¯ÙŠØ¯Ø© Ù…Ù† Ù…Ø¹Ù„Ù…Ùƒ", "messages.html"); add(r.fr_req, "ðŸ¤", "Ø·Ù„Ø¨ ØµØ¯Ø§Ù‚Ø© Ø¬Ø¯ÙŠØ¯", "friends.html"); add(r.fr_msgs, "ðŸ’¬", "Ø±Ø³Ø§Ù„Ø© Ø¬Ø¯ÙŠØ¯Ø© Ù…Ù† ØµØ¯ÙŠÙ‚", "friends.html");
        try {
          var an = (await sb.from("announcements").select("id,title,created_at").order("created_at", { ascending: false }).limit(6)).data || [], sn = seen(), cut = sn || new Date(Date.now() - 7 * 864e5).toISOString();
          an.filter(function (a) { return a.created_at > cut; }).forEach(function (a) { out.push({ n: 1, icon: "ðŸ“¢", text: "Ø¥Ø¹Ù„Ø§Ù† Ù…Ù† Ø§Ù„Ù…Ø¹Ù„Ù…: " + a.title, href: "dashboard.html" }); });
        } catch (e) {}
        try {
          var lv = (await sb.from("live_sessions").select("id,title,starts_at,duration_min").eq("cancelled", false).gte("starts_at", new Date(Date.now() - 60 * 60000).toISOString()).lte("starts_at", new Date(Date.now() + 60 * 60000).toISOString()).limit(5)).data || [];
          lv.forEach(function (x) { var st = new Date(x.starts_at).getTime(), en = st + x.duration_min * 60000, now = Date.now(); if (now > en) return; out.push({ n: 1, icon: "ðŸŽ¥", text: now >= st ? "Ø­ØµØ© Ù…Ø¨Ø§Ø´Ø±Ø© Ø§Ù„Ø¢Ù†: " + x.title : "Ø­ØµØ© Ù…Ø¨Ø§Ø´Ø±Ø© Ø¨Ø¹Ø¯ " + Math.max(1, Math.ceil((st - now) / 60000)) + " Ø¯Ù‚ÙŠÙ‚Ø©: " + x.title, href: "live.html" }); });
        } catch (e) {}
        try {
          var pl = (await sb.from("vote_polls").select("id,title,closes_at").eq("status", "open").limit(5)).data || [];
          for (var i = 0; i < pl.length; i++) { if (pl[i].closes_at && new Date(pl[i].closes_at) < new Date()) continue; var mv = await sb.from("votes").select("slot_id", { count: "exact", head: true }).eq("poll_id", pl[i].id).eq("user_id", uid); if (!(mv.count > 0)) out.push({ n: 1, icon: "ðŸ—³ï¸", text: "ØªØµÙˆÙŠØª Ù…ØªØ§Ø­: " + pl[i].title, href: "schedule.html" }); }
        } catch (e) {}
        try {
          var dt = (await sb.from("dtasks").select("id,title,kind").order("created_at", { ascending: false }).limit(20)).data || [], dn = {}; ((await sb.from("dtask_done").select("task_id").eq("user_id", uid)).data || []).forEach(function (x) { dn[x.task_id] = 1; });
          var pend = dt.filter(function (t) { return !dn[t.id]; }); if (pend.length) out.push({ n: pend.length, icon: "âœ…", text: "Ù…Ù‡Ø§Ù… Ø¬Ø¯ÙŠØ¯Ø© Ù„Ùƒ" + (pend.length > 1 ? " (" + pend.length + ")" : ""), href: "dashboard.html" });
        } catch (e) {}
      }
      try { if (KZ.profile.role === "student") { var svs = (await sb.from("surveys").select("id,title").eq("closed", false)).data || [], dn = ((await sb.from("survey_answers").select("survey_id").eq("user_id", uid)).data || []).map(function (x) { return x.survey_id; }); svs.filter(function (x) { return dn.indexOf(x.id) < 0; }).forEach(function (x) { out.push({ n: 1, icon: "ðŸ“‹", text: "Ø§Ø³ØªØ¨ÙŠØ§Ù† Ø¨Ø§Ù†ØªØ¸Ø§Ø±Ùƒ: " + x.title, href: "dashboard.html?survey=" + x.id }); }); } } catch (e) {}
      try { var ru = (await sb.rpc("room_unread")).data || []; ru.forEach(function (x) { add(x.n, "ðŸ’¬", "Ø±Ø³Ø§Ø¦Ù„ Ø¬Ø¯ÙŠØ¯Ø© ÙÙŠ " + roomName(x.room), "community.html#room=" + encodeURIComponent(x.room)); }); } catch (e) {}
      try { localStorage.setItem("kz-bell-dis-" + uid, JSON.stringify(dis)); } catch (e) {}
      KZ._bellRaw = r;
      items = out;
      var total = out.reduce(function (s, x) { return s + x.n; }, 0), nb = document.getElementById("kzBellN");
      if (nb) { nb.textContent = total > 99 ? "99+" : total; nb.style.display = total ? "block" : "none"; }
      if (panel) draw();
    }
    function draw() {
      var canPush = "Notification" in window && Notification.permission === "default";
      panel.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><strong>ðŸ”” Ø§Ù„Ø¥Ø´Ø¹Ø§Ø±Ø§Øª</strong><button type="button" data-x style="border:0;background:none;font-size:20px;cursor:pointer;color:inherit">âœ•</button></div>' +
        (items.length ? items.map(function (x, i) { return '<div style="display:flex;gap:4px;align-items:center;margin-bottom:6px"><a href="' + x.href + '" data-i="' + i + '" style="flex:1;display:flex;gap:8px;align-items:center;padding:10px;border-radius:10px;background:rgba(212,175,55,.14);color:inherit;text-decoration:none"><span style="font-size:1.2rem">' + x.icon + '</span><span>' + KZ.esc(x.text) + "</span></a>" + '<button type="button" data-d="' + i + '" title="Ø¥Ø®ÙØ§Ø¡ Ù‡Ø°Ø§ Ø§Ù„Ø¥Ø´Ø¹Ø§Ø±" aria-label="Ø¥Ø®ÙØ§Ø¡ Ù‡Ø°Ø§ Ø§Ù„Ø¥Ø´Ø¹Ø§Ø±" style="border:0;background:none;cursor:pointer;color:inherit;font-size:18px;padding:6px;opacity:.7">âœ•</button>' + "</div>"; }).join("") : '<p style="margin:8px 0;opacity:.75">Ù„Ø§ ØªÙˆØ¬Ø¯ Ø¥Ø´Ø¹Ø§Ø±Ø§Øª Ø¬Ø¯ÙŠØ¯Ø© ðŸŽ‰</p>') +
        (canPush ? '<button type="button" data-push style="margin-top:6px;width:100%;padding:9px;border-radius:10px;border:1px solid #D4AF37;background:none;color:inherit;cursor:pointer">ØªÙØ¹ÙŠÙ„ ØªÙ†Ø¨ÙŠÙ‡Ø§Øª Ø§Ù„Ø¬Ù‡Ø§Ø² Ø£ÙŠØ¶Ø§Ù‹</button>' : "");
      panel.querySelector("[data-x]").onclick = function () { panel.remove(); panel = null; };
      panel.querySelectorAll("[data-i]").forEach(function (a) { a.addEventListener("click", function () { try { localStorage.setItem(seenKey, new Date().toISOString()); } catch (e) {} }); });
      panel.querySelectorAll("[data-d]").forEach(function (d) { d.addEventListener("click", function () {
        var it = items[Number(d.getAttribute("data-d"))], raw = it.n + ((function () { try { return JSON.parse(localStorage.getItem("kz-bell-dis-" + uid) || "{}")[it.key] || 0; } catch (e) { return 0; } })());
        try { var m = JSON.parse(localStorage.getItem("kz-bell-dis-" + uid) || "{}"); m[it.key] = raw; localStorage.setItem("kz-bell-dis-" + uid, JSON.stringify(m)); } catch (e) {}
        load(); }); });
      var pb = panel.querySelector("[data-push]");
      if (pb) pb.onclick = async function () { try { await Notification.requestPermission(); } catch (e) {} if (Notification.permission === "granted") { var ok = await KZ.pushSubscribe(); KZ.toast(ok ? "ØªÙ… ØªÙØ¹ÙŠÙ„ Ø§Ù„ØªÙ†Ø¨ÙŠÙ‡Ø§Øª ðŸ””" : "ØªÙ… Ø§Ù„ØªÙØ¹ÙŠÙ„ (ØªØ¹Ù…Ù„ ÙˆØ§Ù„ØªØ·Ø¨ÙŠÙ‚ Ù…ÙØªÙˆØ­)."); } draw(); };
    }
    b.addEventListener("click", function () {
      if (panel) { panel.remove(); panel = null; return; }
      panel = document.createElement("div"); panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", "Ø§Ù„Ø¥Ø´Ø¹Ø§Ø±Ø§Øª");
      var x = Math.min(Math.max(8, b.offsetLeft), innerWidth - 300), y = Math.min(b.offsetTop + 52, innerHeight - 260);
      panel.style.cssText = "position:fixed;z-index:950;left:" + x + "px;top:" + Math.max(8, y) + "px;width:290px;max-width:calc(100vw - 16px);max-height:70vh;overflow:auto;background:var(--surface,#fff);color:var(--text,#111);border:2px solid #D4AF37;border-radius:14px;padding:12px;box-shadow:0 10px 30px rgba(0,0,0,.35)";
      document.body.appendChild(panel); draw(); load();
    });
    load(); setInterval(load, 20000);
    document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") load(); });
    KZ._bellRefresh = load;
  };
  // ----- colour themes chosen by the teacher: all / per level / per group -----
  KZ.themeMap = { primary: "--navy", deep: "--deep", accent: "--gold", accent2: "--gold-soft", bg: "--bg", surface: "--surface", text: "--text", link: "--link", muted: "--muted", line: "--line" };
  KZ.mix = function (c1, c2, t) {
    function h(x) { x = String(x).replace("#", ""); if (x.length === 3) x = x.split("").map(function (c) { return c + c; }).join(""); return [parseInt(x.slice(0, 2), 16), parseInt(x.slice(2, 4), 16), parseInt(x.slice(4, 6), 16)]; }
    var A = h(c1), B = h(c2); return "#" + A.map(function (v, i) { return ("0" + Math.round(v + (B[i] - v) * t).toString(16)).slice(-2); }).join("");
  };
  KZ.themeCss = function (v) {
    var s = ""; v = v || {}; var ok = function (x) { return x && /^#[0-9a-fA-F]{6}$/.test(x); };
    Object.keys(KZ.themeMap).forEach(function (k) { if (v[k] && /^#[0-9a-fA-F]{3,8}$/.test(v[k])) s += KZ.themeMap[k] + ":" + v[k] + ";"; });
    var out = s ? ':root:not([data-theme="dark"]){' + s + "}" : "";
    if (ok(v.primary)) {
      var p = v.primary, ac = ok(v.accent) ? v.accent : "#D4AF37";
      out += ':root[data-theme="dark"]{--navy:' + p + ";--deep:" + KZ.mix(p, "#000000", .42) + ";--bg:" + KZ.mix(p, "#000000", .42) + ";--surface:" + p + ";--surface-2:" + KZ.mix(p, "#ffffff", .1) + ";--line:" + KZ.mix(p, "#ffffff", .2) + ";--gold:" + ac + ";--gold-soft:" + KZ.mix(ac, "#ffffff", .3) + ";--link:" + KZ.mix(ac, "#ffffff", .3) + "}";
    }
    return out;
  };
  KZ.applyThemeVars = function (v) {
    var st = document.getElementById("kzTheme");
    if (!st) { st = document.createElement("style"); st.id = "kzTheme"; document.head.appendChild(st); }
    st.textContent = v ? KZ.themeCss(v) : "";
  };
  KZ.loadTheme = async function () {
    var key = "kz-theme-" + (KZ.user ? KZ.user.id : "");
    try { var c = localStorage.getItem(key); if (c) KZ.applyThemeVars(JSON.parse(c)); } catch (e) {}
    try {
      var rr = await KZ.sb.from("theme_rules").select("scope,scope_value,themes(vars)");
      var gids = [];
      if (KZ.profile && KZ.profile.role !== "teacher") gids = ((await KZ.sb.from("group_members").select("group_id")).data || []).map(function (x) { return String(x.group_id); });
      var rules = rr.data || [], lv = KZ.profile ? String(KZ.profile.level || "") : "";
      var pick = rules.find(function (r) { return r.scope === "group" && gids.indexOf(r.scope_value) >= 0; }) || rules.find(function (r) { return r.scope === "level" && r.scope_value === lv; }) || rules.find(function (r) { return r.scope === "all"; });
      var v = pick && pick.themes ? pick.themes.vars : null;
      KZ.applyThemeVars(v);
      try { if (v) localStorage.setItem(key, JSON.stringify(v)); else localStorage.removeItem(key); } catch (e) {}
    } catch (e) {}
  };
  // ----- certificate v4 -----
  KZ.certTypeAr = function (c) {
    var k = (c.kind || "completion");
    return { completion: "Ø´Ù‡Ø§Ø¯Ø© Ø¥ØªÙ…Ø§Ù… Ù…Ø³ØªÙˆÙ‰", participation: "Ø´Ù‡Ø§Ø¯Ø© Ù…Ø´Ø§Ø±ÙƒØ©", excellence: "Ø´Ù‡Ø§Ø¯Ø© ØªÙÙˆÙ‘Ù‚", attendance: "Ø´Ù‡Ø§Ø¯Ø© Ø­Ø¶ÙˆØ±" }[k] || "";
  };
  KZ.certHtml = function (c, verifyUrl) {
    var LV = { A1: "Beginner", A2: "Elementary", B1: "Intermediate", B2: "Upper-Intermediate", C1: "Advanced" };
    var DEF = { completion: "has successfully completed the English course level", participation: "has actively participated in English classes at KIMZA Academy", excellence: "has shown outstanding performance and dedication to learning English", attendance: "has attended English classes at KIMZA Academy" };
    var isAr = function (t) { return /[Ø€-Û¿]/.test(t || ""); };
    var title = c.title && !isAr(c.title) ? c.title : ({ participation: "Certificate of Participation", excellence: "Certificate of Excellence", attendance: "Certificate of Attendance" }[c.kind] || "Certificate of Completion");
    title = title.toLowerCase().replace(/\b[a-z]/g, function (m) { return m.toUpperCase(); }).replace(/\bOf\b/g, "of");
    var body = c.body && !isAr(c.body) ? c.body : (DEF[c.kind] || DEF.completion);
    var ar = isAr(c.holder_name), nm = esc(c.holder_name || ""), long = (c.holder_name || "").length > 24;
    var dt = c.issued_on ? new Date(c.issued_on + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : "";
    var emblem = '<svg class="c-emblem" viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="gE" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F9E7A8"/><stop offset="1" stop-color="#C8A24A"/></linearGradient></defs><circle cx="50" cy="50" r="47" fill="url(#gE)"/><circle cx="50" cy="50" r="39" fill="#0B1F44"/><circle cx="50" cy="50" r="35" fill="none" stroke="#C8A24A" stroke-opacity=".6" stroke-width="1"/><path d="M50 24l7.4 15 16.6 2.4-12 11.7 2.8 16.5L50 61.8l-14.8 7.8L38 53.1 26 41.4 42.6 39z" fill="url(#gE)"/></svg>';
    return '<div class="cert-stage"><div class="cert-scale" id="certScale"><div class="cert2" id="certBox">' +
      '<div class="c-bg"></div><div class="c-dots"></div>' +
      '<div class="c-side"><i class="c-ring r1"></i><i class="c-ring r2"></i><i class="c-shine"></i><img class="c-logo" src="kimza-logo-gold.png" alt="KIMZA Academy">' +
      (c.level ? '<div class="c-lv">' + esc(c.level) + '</div><div class="c-lvn">' + esc(LV[c.level] || "") + " level</div>" : '<div class="c-lv" style="font-size:120px">&#10022;</div>') +
      '<div class="c-qrbox"><div id="qr"></div><span class="scan">Scan to verify</span><div class="no">' + esc(c.number || "") + '</div><div class="vf">' + esc(verifyUrl || "") + "</div></div></div>" +
      '<div class="c-main"><div class="c-kick">KIMZA Academy</div><div class="c-title">' + esc(title) + '</div><i class="c-bar"></i>' +
      '<div class="c-lead">This certificate is proudly presented to</div>' +
      '<div class="c-name' + (ar ? " ar" : "") + (long ? " long" : "") + '" dir="auto">' + nm + '</div><div class="c-line"></div>' +
      '<p class="c-body">' + esc(body) + ".</p>" +
      '<div class="c-meta">' + (c.level ? '<span class="c-level">' + esc(c.level) + " Â· " + esc(LV[c.level] || "") + "</span>" : "") + "</div>" +
      '<div class="c-foot"><div class="c-sig"><b>' + esc(dt) + '</b>Date of issue</div>' + emblem + '<div class="c-sig has-sign"><img class="c-signimg" src="signature.svg" alt="Signature of the Academy Director"><b>Academy Director</b>KIMZA Academy</div></div></div>' +
      (c.status && c.status !== "valid" ? '<div class="c-rev"><b>REVOKED</b></div>' : "") +
      "</div></div></div>";
  };
  KZ.fitCert = function () {
    var sc = document.getElementById("certScale"); if (!sc) return;
    var w = sc.parentNode.clientWidth || 1123, k = Math.min(1, (w - 8) / 1123);
    sc.style.transform = "scale(" + k + ")"; sc.parentNode.style.height = Math.round(794 * k) + "px";
    sc.style.marginInline = "0";
  };
  window.addEventListener("resize", function () { try { KZ.fitCert(); } catch (e) {} });
  window.addEventListener("beforeprint", function () { var sc = document.getElementById("certScale"); if (sc) { sc.style.transform = "none"; sc.parentNode.style.height = "auto"; } });
  window.addEventListener("afterprint", function () { try { KZ.fitCert(); } catch (e) {} });
  // ----- /certificate v4 -----
  // ----- look v4 -----
  // student-chosen look: palette, text size, motion (saved on this device only)
  KZ.PALETTES = [
    ["Ø§Ù„Ù…Ù„ÙƒÙŠ (Ø§Ù„Ø£ØµÙ„ÙŠ)", "#0B1F44", "#D4AF37", "#F8F4E9", "#FFFDF7", "#0B1F44", "#7A0F2D", "#475569", "#E7E7EA"],
    ["Ø²Ù…Ø±Ø¯ÙŠ", "#0F3D3A", "#E0B84C", "#F1F6F2", "#FBFEFB", "#0F2B29", "#0F6B5E", "#4A6360", "#DCE6E2"],
    ["ØºØ§Ø¨Ø©", "#1B4332", "#F4A261", "#F0F7EE", "#FBFFFA", "#14301F", "#2D6A4F", "#4F6B5A", "#D8E8D5"],
    ["Ù…Ø­ÙŠØ·ÙŠ", "#0B3C5D", "#F2A541", "#EEF5FA", "#FBFDFF", "#0B2A3F", "#1766A6", "#4B6478", "#D9E5EE"],
    ["Ø³Ù…Ø§ÙˆÙŠ", "#12457A", "#F7B32B", "#EFF6FD", "#FCFEFF", "#0E2F52", "#1D78C9", "#4C6580", "#D6E6F5"],
    ["ÙÙŠØ±ÙˆØ²ÙŠ", "#0B5563", "#FFB703", "#ECF8FA", "#F9FEFF", "#08404B", "#0F8FA3", "#47686E", "#CFE8EC"],
    ["Ø¨Ù†ÙØ³Ø¬ÙŠ", "#3B1F5C", "#E3B45C", "#F6F1FA", "#FFFCFF", "#2A1646", "#7A2E8E", "#5E5470", "#E5DCEE"],
    ["Ù„Ø§ÙÙ†Ø¯Ø±", "#4B3F8F", "#F2C14E", "#F3F2FC", "#FDFDFF", "#2B2560", "#6D5FD0", "#5A5878", "#DEDDF3"],
    ["ØºØ±ÙˆØ¨", "#7A2E12", "#F2B544", "#FBF3EA", "#FFFCF8", "#3B1A0B", "#B4461E", "#6B5446", "#EDDFD2"],
    ["Ø¹Ù†Ø§Ø¨ÙŠ", "#6A1B2D", "#E6B25A", "#FBF1F2", "#FFFBFB", "#3A0F19", "#B3243F", "#6E5258", "#F0D9DC"],
    ["ÙˆØ±Ø¯ÙŠ", "#5C1F3B", "#E8A5B8", "#FCF1F4", "#FFFBFC", "#3B1426", "#B02E5E", "#6B5560", "#F0DDE3"],
    ["ÙØ­Ù…ÙŠ ÙˆØ°Ù‡Ø¨ÙŠ", "#222222", "#D4AF37", "#F6F4EF", "#FFFFFF", "#1A1A1A", "#8C6D0F", "#555555", "#E6E2D8"]
  ];
  KZ.look = function () { try { return Object.assign({ pal: -1, fs: 1, motion: true }, JSON.parse(localStorage.getItem("kz-look") || "{}")); } catch (e) { return { pal: -1, fs: 1, motion: true }; } };
  KZ.applyLook = function () {
    var L = KZ.look(), st = document.getElementById("kzLook");
    if (!st) { st = document.createElement("style"); st.id = "kzLook"; document.head.appendChild(st); }
    var css = "", p = KZ.PALETTES[L.pal];
    if (p) {
      var v = { primary: p[1], deep: p[1], accent: p[2], accent2: p[2], bg: p[3], surface: p[4], text: p[5], link: p[6], muted: p[7], line: p[8] };
      css = KZ.themeCss(v).replace(/:root:not/g, "html:root:not").replace(/:root\[data-theme="dark"\]/g, 'html:root[data-theme="dark"]');
    }
    st.textContent = css + ":root{--kz-fs:" + (Number(L.fs) || 1) + "}";
    document.documentElement.setAttribute("data-motion", L.motion === false ? "off" : "on");
  };
  KZ.saveLook = function (patch) { var L = Object.assign(KZ.look(), patch); try { localStorage.setItem("kz-look", JSON.stringify(L)); } catch (e) {} KZ.applyLook(); };
  KZ.openLook = function () {
    var old = document.getElementById("kzLookOv"); if (old) old.remove();
    var L = KZ.look(), ov = document.createElement("div"); ov.className = "look-ov"; ov.id = "kzLookOv";
    function draw() {
      L = KZ.look();
      ov.innerHTML = '<div class="look-box" role="dialog" aria-label="Ù…Ø¸Ù‡Ø±ÙŠ"><div style="display:flex;justify-content:space-between;align-items:center"><h2>ðŸŽ¨ Ù…Ø¸Ù‡Ø±ÙŠ</h2><button class="btn btn-ghost sm" type="button" id="lkX" aria-label="Ø¥ØºÙ„Ø§Ù‚">âœ•</button></div>' +
        '<p class="muted" style="margin:0">Ø§Ø®ØªØ± Ø§Ù„Ø£Ù„ÙˆØ§Ù† Ø§Ù„ØªÙŠ ØªØ­Ø¨Ù‡Ø§. ÙŠÙØ­ÙØ¸ Ø§Ø®ØªÙŠØ§Ø±Ùƒ Ø¹Ù„Ù‰ Ø¬Ù‡Ø§Ø²Ùƒ ÙÙ‚Ø·.</p>' +
        '<div class="look-grid">' + KZ.PALETTES.map(function (p, i) { return '<button type="button" class="look-sw" data-pal="' + i + '" aria-pressed="' + (L.pal === i) + '"><i><b style="background:' + p[1] + '"></b><b style="background:' + p[2] + '"></b><b style="background:' + p[3] + '"></b><b style="background:' + p[6] + '"></b></i>' + p[0] + "</button>"; }).join("") + "</div>" +
        '<div class="look-row"><strong>Ø­Ø¬Ù… Ø§Ù„Ø®Ø·</strong><div class="btns"><button class="btn btn-ghost sm" data-fs="0.92" type="button">Ø£ØµØºØ±</button><button class="btn btn-ghost sm" data-fs="1" type="button">Ø¹Ø§Ø¯ÙŠ</button><button class="btn btn-ghost sm" data-fs="1.12" type="button">Ø£ÙƒØ¨Ø±</button><button class="btn btn-ghost sm" data-fs="1.25" type="button">ÙƒØ¨ÙŠØ± Ø¬Ø¯Ø§Ù‹</button></div></div>' +
        '<div class="look-row"><strong>Ø§Ù„Ø­Ø±ÙƒØ© ÙˆØ§Ù„ØªØ£Ø«ÙŠØ±Ø§Øª</strong><div class="btns"><button class="btn ' + (L.motion === false ? "btn-ghost" : "btn-primary") + ' sm" data-mo="1" type="button">ØªØ´ØºÙŠÙ„</button><button class="btn ' + (L.motion === false ? "btn-primary" : "btn-ghost") + ' sm" data-mo="0" type="button">Ø¥ÙŠÙ‚Ø§Ù</button></div></div>' +
        '<div class="look-row"><strong>Ø¬Ø±Ù‘Ø¨ Ø§Ù„Ø§Ø­ØªÙØ§Ù„</strong><div class="btns"><button class="btn btn-ghost sm" id="lkC" type="button">ðŸŽ‰</button><button class="btn btn-ghost sm" id="lkR" type="button">Ø¥Ø¹Ø§Ø¯Ø© Ø§Ù„Ø¶Ø¨Ø·</button></div></div></div>';
      ov.querySelector("#lkX").onclick = function () { ov.remove(); };
      ov.querySelectorAll("[data-pal]").forEach(function (b) { b.onclick = function () { KZ.saveLook({ pal: Number(b.getAttribute("data-pal")) }); draw(); }; });
      ov.querySelectorAll("[data-fs]").forEach(function (b) { b.onclick = function () { KZ.saveLook({ fs: Number(b.getAttribute("data-fs")) }); }; });
      ov.querySelectorAll("[data-mo]").forEach(function (b) { b.onclick = function () { KZ.saveLook({ motion: b.getAttribute("data-mo") === "1" }); draw(); }; });
      ov.querySelector("#lkC").onclick = function () { KZ.confetti(); };
      ov.querySelector("#lkR").onclick = function () { try { localStorage.removeItem("kz-look"); } catch (e) {} KZ.applyLook(); draw(); };
    }
    ov.addEventListener("click", function (e) { if (e.target === ov) ov.remove(); });
    document.addEventListener("keydown", function esc2(e) { if (e.key === "Escape") { ov.remove(); document.removeEventListener("keydown", esc2); } });
    draw(); document.body.appendChild(ov);
  };
  KZ.confetti = function () {
    if (document.documentElement.getAttribute("data-motion") === "off" || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
    var c = document.getElementById("kzConf") || document.createElement("canvas"); c.id = "kzConf"; document.body.appendChild(c);
    c.width = innerWidth; c.height = innerHeight; var x = c.getContext("2d"), cols = ["#D4AF37", "#F4D98A", "#7A0F2D", "#F8F4E9", "#17356E", "#E8A5B8"], P = [];
    for (var i = 0; i < 140; i++) P.push({ x: innerWidth / 2 + (Math.random() - .5) * 200, y: innerHeight * .35, vx: (Math.random() - .5) * 14, vy: -Math.random() * 13 - 4, s: 5 + Math.random() * 7, r: Math.random() * 6, vr: (Math.random() - .5) * .3, c: cols[i % cols.length] });
    var t0 = performance.now();
    (function f(t) {
      var k = (t - t0) / 2600; x.clearRect(0, 0, c.width, c.height);
      P.forEach(function (p) { p.vy += .32; p.x += p.vx; p.y += p.vy; p.vx *= .99; p.r += p.vr; x.save(); x.globalAlpha = Math.max(0, 1 - k); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore(); });
      if (k < 1) requestAnimationFrame(f); else c.remove();
    })(t0);
  };
  KZ.initReveal = function () {
    if (KZ._rv || !("IntersectionObserver" in window)) return; KZ._rv = true;
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }); }, { threshold: .06 });
    function scan() { document.querySelectorAll(".app-main .tile,.app-main .lcard,.app-main .dhero,.app-main .ring,.app-main h2,.app-main .row").forEach(function (el) { if (el.__rv) return; el.__rv = 1; el.classList.add("kz-rv"); io.observe(el); }); }
    scan(); var host = document.getElementById("app") || document.body; new MutationObserver(function () { scan(); }).observe(host, { childList: true, subtree: true });
  };
  KZ.applyLook();
  // ----- /look v4 -----
  KZ.features = {};
  // A feature is on unless the teacher switched it off.
  KZ.on = function (k) { return KZ.features[k] !== false; };
  // every level a student can study (own level + extra levels given by the teacher)
  KZ.levelsOf = function (p) {
    var a = [p.level]; (p.completed_levels || []).forEach(function (x) { if (a.indexOf(x) < 0) a.push(x); });
    return a.sort();
  };
  // lessons the teacher opened for this student only: all parts become open
  KZ.grants = async function () {
    var set = {};
    try { ((await KZ.sb.from("lesson_grants").select("lesson_id")).data || []).forEach(function (g) { set[g.lesson_id] = 1; }); } catch (e) {}
    return set;
  };
  KZ.applyGrant = function (l, set) {
    if (l && set && set[l.id]) { l.is_open = true; l.open_words = l.open_story = l.open_audio = l.open_exercises = l.open_homework = true; }
    return l;
  };

  // Copy protection helper for exam pages
  // Copy protection for a document (the page itself or a lesson/homework iframe)
  // How long the student really uses the portal: a heartbeat every 30 s while the page is visible and he is active
  KZ.pageKey = function () {
    var f = (location.pathname.split("/").pop() || "index.html").replace(".html", "");
    if (f === "lesson") { var m = /[?&]id=([^&]+)/.exec(location.search); if (m) return "lesson:" + decodeURIComponent(m[1]); }
    return f;
  };
  KZ.logAct = function (kind, lesson, n) { try { if (KZ.profile && KZ.profile.role === "student") sb.rpc("log_activity", { p_kind: kind, p_lesson: lesson || "", p_n: n || 1 }); } catch (e) {} };
  // Notifications: nav badges, page-title counter and (when allowed) system notifications. Polls every 40 s.
  KZ.notifyStart = function () {
    if (KZ._notif) return; KZ._notif = true;
    var base = document.title.replace(/^(d+)s*/, "");
    var LAB = { teacher_msgs: "Ø±Ø³Ø§Ù„Ø© Ø¬Ø¯ÙŠØ¯Ø© Ù…Ù† Ù…Ø¹Ù„Ù…Ùƒ", fr_req: "Ø·Ù„Ø¨ ØµØ¯Ø§Ù‚Ø© Ø¬Ø¯ÙŠØ¯", fr_msgs: "Ø±Ø³Ø§Ù„Ø© Ø¬Ø¯ÙŠØ¯Ø© Ù…Ù† ØµØ¯ÙŠÙ‚", student_msgs: "Ø±Ø³Ø§Ù„Ø© Ø¬Ø¯ÙŠØ¯Ø© Ù…Ù† Ø·Ø§Ù„Ø¨", name_req: "Ø·Ù„Ø¨ ØªØºÙŠÙŠØ± Ø§Ø³Ù…", new_students: "Ø·Ø§Ù„Ø¨ Ø¬Ø¯ÙŠØ¯ ÙŠÙ†ØªØ¸Ø± Ø§Ù„Ù‚Ø¨ÙˆÙ„" };
    var LINK = { teacher_msgs: "messages.html", fr_req: "friends.html", fr_msgs: "friends.html", student_msgs: "admin.html#messages", name_req: "account.html", new_students: "admin.html#students" };
    var bell = document.getElementById("bellBtn");
    function bellState() { if (!bell) return; if (!("Notification" in window) || Notification.permission === "granted" || Notification.permission === "denied") bell.hidden = true; else bell.hidden = false; }
    if (bell) bell.addEventListener("click", async function () { try { await Notification.requestPermission(); } catch (e) {} bellState(); if (Notification.permission === "granted") { var ok = await KZ.pushSubscribe(); KZ.toast(ok ? "ØªÙ… ØªÙØ¹ÙŠÙ„ Ø§Ù„Ø¥Ø´Ø¹Ø§Ø±Ø§Øª ðŸ”” Ø³ØªØµÙ„Ùƒ Ø­ØªÙ‰ ÙˆØ§Ù„ØªØ·Ø¨ÙŠÙ‚ Ù…ØºÙ„Ù‚." : "ØªÙ… ØªÙØ¹ÙŠÙ„ Ø§Ù„Ø¥Ø´Ø¹Ø§Ø±Ø§Øª (ØªØ¹Ù…Ù„ ÙˆØ§Ù„ØªØ·Ø¨ÙŠÙ‚ Ù…ÙØªÙˆØ­)."); } });
    if ("Notification" in window && Notification.permission === "granted") KZ.pushSubscribe();
    bellState();
    function badge(href, n) {
      var l = document.querySelector('#appHeader nav a[href="' + href + '"]'); if (!l) return;
      var b = l.querySelector(".nbadge"); if (b) b.remove();
      if (n > 0) l.insertAdjacentHTML("beforeend", ' <span class="nbadge">' + n + "</span>");
    }
    async function poll() {
      if (document.visibilityState !== "visible") return;
      var r; try { r = (await sb.rpc("my_notifications")).data || {}; } catch (e) { return; }
      var total = 0; Object.keys(r).forEach(function (k) { total += Number(r[k]) || 0; });
      document.title = (total ? "(" + total + ") " : "") + base;
      badge("messages.html", Number(r.teacher_msgs) || 0);
      badge("friends.html", (Number(r.fr_req) || 0) + (Number(r.fr_msgs) || 0));
      badge("admin.html", (Number(r.student_msgs) || 0) + (Number(r.new_students) || 0));
      badge("account.html", Number(r.name_req) || 0);
      var key = "kz-notif-" + (KZ.user ? KZ.user.id : ""), old = {}; try { old = JSON.parse(localStorage.getItem(key) || "{}"); } catch (e) {}
      Object.keys(r).forEach(function (k) {
        var n = Number(r[k]) || 0, o = Number(old[k]) || 0;
        if (n > o) {
          KZ.toast("ðŸ”” " + LAB[k] + (n > 1 ? " (" + n + ")" : ""));
          if ("Notification" in window && Notification.permission === "granted") { try { var nt = new Notification("KIMZA Academy", { body: LAB[k], icon: "icon-192.png", tag: "kz-" + k }); nt.onclick = function () { window.focus(); location.href = LINK[k]; }; } catch (e) {} }
        }
      });
      try { localStorage.setItem(key, JSON.stringify(r)); } catch (e) {}
      try { if (KZ._bellRefresh) KZ._bellRefresh(); } catch (e) {}
    }
    setTimeout(poll, 1500); setInterval(poll, 20000);
    document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") poll(); });
  };
  // Web Push: register this device so the server can notify even when the app is closed
  function b64(u) { var p = "=".repeat((4 - u.length % 4) % 4), s = (u + p).replace(/-/g, "+").replace(/_/g, "/"), r = atob(s), o = new Uint8Array(r.length); for (var i = 0; i < r.length; i++) o[i] = r.charCodeAt(i); return o; }
  KZ.pushSubscribe = async function () {
    try {
      var key = window.KIMZA_SUPABASE && window.KIMZA_SUPABASE.vapidPublic;
      if (!key || !("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window) || Notification.permission !== "granted") return false;
      var reg = await navigator.serviceWorker.ready;
      var sub = await reg.pushManager.getSubscription();
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(key) });
      var j = sub.toJSON(), mark = "kz-push-" + (KZ.user ? KZ.user.id : "");
      if (localStorage.getItem(mark) === j.endpoint) return true;
      var r = await sb.rpc("save_push_sub", { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth });
      if (!r.error) { try { localStorage.setItem(mark, j.endpoint); } catch (e) {} return true; }
    } catch (e) {}
    return false;
  };
  KZ.track = function () {
    if (KZ._tracking) return; KZ._tracking = true;
    var lastAct = Date.now();
    ["mousemove", "keydown", "touchstart", "scroll", "click"].forEach(function (ev) { window.addEventListener(ev, function () { lastAct = Date.now(); }, { passive: true }); });
    setInterval(function () {
      if (document.visibilityState === "visible" && Date.now() - lastAct < 120000) { try { sb.rpc("track_time", { p_seconds: 30 }); sb.rpc("track_page", { p_page: KZ.pageKey(), p_seconds: 30 }); } catch (e) {} }
    }, 30000);
  };
  // Any picture (jpg, png, webp, gif, heic on Safari) is resized and saved as a light JPEG, so uploads do not fail on size or type
  // delete storage objects one by one with a plain DELETE (the bulk call with a body fails in some browsers)
  KZ.removeObjects = async function (bucket, names) {
    var s = (await sb.auth.getSession()).data.session, err = null, n = 0;
    for (var i = 0; i < names.length; i++) {
      try {
        var res = await fetch(window.KIMZA_SUPABASE.url + "/storage/v1/object/" + bucket + "/" + names[i].split("/").map(encodeURIComponent).join("/"), { method: "DELETE", headers: { apikey: window.KIMZA_SUPABASE.publishableKey, Authorization: "Bearer " + s.access_token } });
        if (res.ok) n++; else err = "HTTP " + res.status;
      } catch (e) { err = e.message; }
    }
    return { count: n, error: n < names.length ? { message: err || "failed" } : null };
  };
  KZ.prepImage = function (file, maxSide) {
    maxSide = maxSide || 1800;
    return new Promise(function (resolve, reject) {
      if (!file || !/^image\//.test(file.type || "")) { reject(new Error("Ø§Ù„Ù…Ù„Ù Ù„ÙŠØ³ ØµÙˆØ±Ø©.")); return; }
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        var w = im.naturalWidth, h = im.naturalHeight, k = Math.min(1, maxSide / Math.max(w, h));
        var c = document.createElement("canvas"); c.width = Math.round(w * k); c.height = Math.round(h * k);
        var ctx = c.getContext("2d"); ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(im, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) { if (b) resolve(b); else reject(new Error("ØªØ¹Ø°Ø± ØªØ¬Ù‡ÙŠØ² Ø§Ù„ØµÙˆØ±Ø©.")); }, "image/jpeg", 0.88);
      };
      im.onerror = function () { URL.revokeObjectURL(url); reject(new Error("Ù‡Ø°Ù‡ Ø§Ù„ØµÙŠØºØ© ØºÙŠØ± Ù…Ø¯Ø¹ÙˆÙ…Ø© ÙÙŠ Ù…ØªØµÙØ­Ùƒ. Ø­ÙˆÙ‘Ù„ Ø§Ù„ØµÙˆØ±Ø© Ø¥Ù„Ù‰ JPG Ø£Ùˆ PNG.")); };
      im.src = url;
    });
  };
  KZ.blockCopyIn = function (doc) {
    // the teacher can copy and paste everywhere; students only inside the story text (.kz-copyok)
    if (KZ.profile && (KZ.profile.role === "teacher" || KZ.profile.role === "staff")) return;
    if (!doc || doc.__kzNoCopy) return; doc.__kzNoCopy = true;
    function ok(n) { try { while (n && n.nodeType !== 1) n = n.parentNode; return !!(n && n.closest && n.closest(".kz-copyok")); } catch (e) { return false; } }
    ["copy", "cut", "paste", "contextmenu", "dragstart", "selectstart"].forEach(function (ev) { doc.addEventListener(ev, function (e) {
      var t = e.target;
      if (ev === "selectstart" && t && t.nodeType === 1 && /^(INPUT|TEXTAREA)$/.test(t.tagName)) return;
      if (ev === "cut" || ev === "paste") { e.preventDefault(); return; }
      if (ev === "selectstart") { try { var tt = t && t.nodeType === 1 ? t : (t && t.parentNode); if (tt && tt.closest && tt.closest(".kz-lookup")) return; } catch (x) {} }
      if (ok(t)) return;
      if (ev === "copy") { try { var sel = doc.getSelection(); if (sel && sel.rangeCount && ok(sel.anchorNode) && ok(sel.focusNode)) return; } catch (x) {} }
      e.preventDefault(); }); });
    doc.addEventListener("keydown", function (e) {
      var k = (e.key || "").toLowerCase();
      if ((e.ctrlKey || e.metaKey) && ["c", "a"].indexOf(k) >= 0) { try { var sel = doc.getSelection(), n = sel && sel.anchorNode; if (k === "c" && n && ok(n)) return; if (k === "a" && doc.activeElement && ok(doc.activeElement)) return; } catch (x) {} }
      if ((e.ctrlKey || e.metaKey) && ["c", "x", "a", "u", "s", "p", "v"].indexOf(k) >= 0) e.preventDefault();
      if (e.key === "PrintScreen") e.preventDefault();
    });
    if (doc.body) doc.body.classList.add("nocopy");
    try { var st = doc.createElement("style"); st.textContent = ".nocopy,.nocopy *{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}.nocopy input,.nocopy textarea,.nocopy .kz-copyok,.nocopy .kz-copyok *{-webkit-user-select:text;user-select:text;-webkit-touch-callout:default}@media print{body{display:none}}"; doc.head.appendChild(st); } catch (x) {}
  };
  KZ.blockCopy = function () { KZ.blockCopyIn(document); };
  // A confirmation box: returns a promise that resolves true (yes) or false (no).
  KZ.confirmBox = function (title, bodyHtml, yes, no) {
    return new Promise(function (resolve) {
      var m = document.createElement("div"); m.className = "kz-modal"; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true");
      m.innerHTML = '<div class="box"><h2>' + title + '</h2><div>' + bodyHtml + '</div><div class="btns"><button class="btn btn-ghost" data-n type="button">' + (no || "Ù„ÙŠØ³ Ø¨Ø¹Ø¯") + '</button><button class="btn btn-primary" data-y type="button">' + (yes || "Ù†Ø¹Ù…ØŒ Ø§Ø¨Ø¯Ø£") + '</button></div></div>';
      document.body.appendChild(m);
      function done(v) { m.remove(); resolve(v); }
      m.querySelector("[data-y]").addEventListener("click", function () { done(true); });
      m.querySelector("[data-n]").addEventListener("click", function () { done(false); });
      m.querySelector("[data-y]").focus();
    });
  };
})();


/* polish v3: header shadow on scroll + gentle scroll reveal */
(function () {
  var hd = document.querySelector(".nav,.app-nav");
  function sc() { if (hd) hd.classList.toggle("scrolled", window.scrollY > 8); }
  window.addEventListener("scroll", sc, { passive: true }); sc();
  if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var targets = [];
  if (!targets.length) return;
  document.documentElement.classList.add("js-rv");
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }); }, { rootMargin: "0px 0px -8% 0px", threshold: 0.06 });
  var n = 0;
  Array.prototype.forEach.call(targets, function (t) {
    var r = t.getBoundingClientRect();
    t.classList.add("rv");
    t.style.setProperty("--rvd", (Math.min(n++ % 5, 4) * 70) + "ms");
    if (r.top < window.innerHeight * 0.92) requestAnimationFrame(function () { t.classList.add("in"); }); else io.observe(t);
  });
  setTimeout(function () { document.querySelectorAll(".rv:not(.in)").forEach(function (t) { var r = t.getBoundingClientRect(); if (r.top < window.innerHeight) t.classList.add("in"); }); }, 1800);
})();

/* pwa: "install app" button (Android/desktop prompt, iOS hint) */
(function () {
  var dp = null;
  function standalone() { return matchMedia("(display-mode: standalone)").matches || navigator.standalone; }
  function btn(txt, fn) {
    if (document.getElementById("kzInstall") || standalone()) return;
    try { if (localStorage.getItem("kz-inst-x")) return; } catch (e) {}
    var b = document.createElement("div"); b.id = "kzInstall";
    b.style.cssText = "position:fixed;bottom:16px;inset-inline-end:16px;z-index:902;display:flex;gap:6px;align-items:center;background:#D4AF37;color:#0B1F44;border-radius:30px;padding:8px 8px 8px 16px;font:700 14px Tajawal,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.35)";
    var a = document.createElement("button"); a.type = "button"; a.textContent = txt; a.style.cssText = "all:unset;cursor:pointer";
    var x = document.createElement("button"); x.type = "button"; x.textContent = "âœ•"; x.setAttribute("aria-label", "Ø¥Ø®ÙØ§Ø¡"); x.style.cssText = "all:unset;cursor:pointer;padding:0 8px";
    a.onclick = function () { fn(b); }; x.onclick = function () { b.remove(); try { localStorage.setItem("kz-inst-x", "1"); } catch (e) {} };
    b.appendChild(a); b.appendChild(x); document.body.appendChild(b);
  }
  addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); dp = e; btn("ðŸ“² Ø«Ø¨Ù‘Øª Ø§Ù„ØªØ·Ø¨ÙŠÙ‚", function (b) { dp.prompt(); dp.userChoice.finally(function () { b.remove(); }); }); });
  addEventListener("load", function () {
    if (/iphone|ipad|ipod/i.test(navigator.userAgent) && !standalone() && document.body.classList.contains("app"))
      btn("ðŸ“² Ø«Ø¨Ù‘Øª Ø§Ù„ØªØ·Ø¨ÙŠÙ‚", function () { alert("ÙÙŠ Ø³ÙØ§Ø±ÙŠ: Ø§Ø¶ØºØ· Ø²Ø± Ø§Ù„Ù…Ø´Ø§Ø±ÙƒØ© Ø«Ù… Â«Ø¥Ø¶Ø§ÙØ© Ø¥Ù„Ù‰ Ø§Ù„Ø´Ø§Ø´Ø© Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠØ©Â»."); });
  });
})();


/* compat: inset-inline shim for older browsers */
(function () {
  try { if (window.CSS && CSS.supports && CSS.supports("inset-inline-start", "0")) return; } catch (e) { return; }
  function fix(el) {
    if (!el || el.nodeType !== 1 || !el.style || !el.getAttribute) return;
    var st = el.getAttribute("style"); if (!st || st.indexOf("inset-inline") < 0) return;
    var rtl = document.documentElement.dir !== "ltr";
    st = st.replace(/inset-inline-start\s*:\s*([^;]+)/g, function (m, v) { return (rtl ? "right:" : "left:") + v; })
           .replace(/inset-inline-end\s*:\s*([^;]+)/g, function (m, v) { return (rtl ? "left:" : "right:") + v; });
    el.setAttribute("style", st);
  }
  function all(root) { fix(root); if (root.querySelectorAll) { var l = root.querySelectorAll("[style*='inset-inline']"); for (var i = 0; i < l.length; i++) fix(l[i]); } }
  new MutationObserver(function (ms) { ms.forEach(function (m) { m.addedNodes && Array.prototype.forEach.call(m.addedNodes, function (n) { if (n.nodeType === 1) all(n); }); }); }).observe(document.documentElement, { childList: true, subtree: true });
})();


/* official-link banner (only on the old github.io address) + Android app button (login and home pages, Android phones only); both can be switched off in the teacher panel (Features) */
(function () {
  var OFFICIAL = "https://kimza-academy.netlify.app/", APK = "https://kimza-academy.netlify.app/KIMZA-Academy.apk";
  function ready(f) { if (document.readyState !== "loading") f(); else document.addEventListener("DOMContentLoaded", f); }
  ready(function () {
    var cfg = window.KIMZA_SUPABASE, flags = {};
    function run() {
      try {
        var host = location.hostname, p = (location.pathname.split("/").pop() || "index").replace(/\.html$/, "");
        var ar = (document.documentElement.lang || "ar").indexOf("ar") === 0;
        if (/github\.io$/.test(host) && flags.official_banner !== false && !sessionStorage.getItem("kz-official-closed")) {
          var b = document.createElement("div"); b.setAttribute("role", "region"); b.setAttribute("aria-label", "official link");
          b.style.cssText = "position:fixed;top:0;left:0;right:0;z-index:99999;background:#D4AF37;color:#0B1F44;padding:8px 12px;display:flex;gap:10px;align-items:center;justify-content:center;flex-wrap:wrap;font:700 14px/1.5 Tajawal,Tahoma,Arial,sans-serif;box-shadow:0 2px 10px rgba(0,0,0,.3)";
          b.innerHTML = '<span>' + (ar ? "ðŸ“¢ Ø§Ù„Ø±Ø§Ø¨Ø· Ø§Ù„Ø±Ø³Ù…ÙŠ Ø§Ù„Ø¬Ø¯ÙŠØ¯ Ù„Ù„Ø£ÙƒØ§Ø¯ÙŠÙ…ÙŠØ©:" : "ðŸ“¢ Our new official link:") + ' <strong dir="ltr">kimza-academy.netlify.app</strong></span><a href="' + OFFICIAL + '" style="background:#0B1F44;color:#fff;padding:5px 14px;border-radius:999px;text-decoration:none">' + (ar ? "Ø§ÙØªØ­ Ø§Ù„Ø±Ø§Ø¨Ø· Ø§Ù„Ø¬Ø¯ÙŠØ¯" : "Open it") + '</a><button type="button" aria-label="close" style="border:0;background:none;font-size:20px;cursor:pointer;color:#0B1F44;line-height:1">Ã—</button>';
          b.querySelector("button").onclick = function () { b.remove(); document.body.style.paddingTop = ""; try { sessionStorage.setItem("kz-official-closed", "1"); } catch (e) {} };
          document.body.appendChild(b); document.body.style.paddingTop = "46px";
        }
        if (/Android/i.test(navigator.userAgent) && flags.apk_button !== false && (p === "index" || p === "login" || p === "") && !(window.matchMedia && matchMedia("(display-mode: standalone)").matches)) {
          var a = document.createElement("a"); a.href = APK; a.setAttribute("download", "KIMZA-Academy.apk");
          a.style.cssText = "position:fixed;bottom:14px;left:14px;z-index:9998;background:#0B1F44;color:#F8F4E9;border:2px solid #D4AF37;padding:9px 16px;border-radius:999px;text-decoration:none;font:700 14px/1.4 Tajawal,Tahoma,Arial,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.35)";
          a.textContent = ar ? "ðŸ“± ØªØ­Ù…ÙŠÙ„ ØªØ·Ø¨ÙŠÙ‚ Ø§Ù„Ø£Ù†Ø¯Ø±ÙˆÙŠØ¯" : "ðŸ“± Download the Android app";
          document.body.appendChild(a);
        }
      } catch (e) {}
    }
    if (!cfg || !window.fetch) { run(); return; }
    fetch(cfg.url + "/rest/v1/site_features?select=key,enabled&key=in.(official_banner,apk_button)", { headers: { apikey: cfg.publishableKey } })
      .then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; })
      .then(function (rows) { rows.forEach(function (f) { flags[f.key] = f.enabled; }); run(); });
  });
})();

/* ===== voice notes (record, upload, play) ===== */
(function () {
  var KZ = window.KZ; if (!KZ) return;
  var sb = KZ.sb;
  function extOf(m) { return /mp4/.test(m) ? "m4a" : /ogg/.test(m) ? "ogg" : "webm"; }
  // host: element to put the controls in. onBlob(blob, secs, ext) must return a promise (upload + send)
  KZ.voiceBar = function (host, onBlob, label) {
    var mr = null, stream = null, chunks = [], t0 = 0, tm = null, mime = "audio/webm", url = null, secs = 0, blob = null;
    host.style.cssText = "display:inline-flex;gap:6px;align-items:center;flex-wrap:wrap;vertical-align:middle";
    function clean() { try { if (tm) clearInterval(tm); } catch (e) {} tm = null; try { if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {} stream = null; if (url) { try { URL.revokeObjectURL(url); } catch (e) {} url = null; } chunks = []; blob = null; }
    function btn(txt, cls) { return '<button type="button" class="btn ' + (cls || "btn-ghost") + ' sm">' + txt + "</button>"; }
    function draw(st, msg) {
      if (st === "idle") { host.innerHTML = btn("ðŸŽ™ " + (label || "Ø±Ø³Ø§Ù„Ø© ØµÙˆØªÙŠØ©")); host.firstChild.onclick = start; if (msg) host.insertAdjacentHTML("beforeend", '<span class="muted" style="font-size:.85rem">' + msg + "</span>"); }
      else if (st === "rec") { host.innerHTML = '<span style="color:#c62828;font-weight:700">â— <span id="kzvT">0:00</span></span>' + btn("â¹ Ø¥ÙŠÙ‚Ø§Ù", "btn-primary") + btn("âœ•"); host.children[1].onclick = function () { try { mr.stop(); } catch (e) {} }; host.children[2].onclick = function () { mr.onstop = null; try { mr.stop(); } catch (e) {} clean(); draw("idle"); }; }
      else if (st === "done") { host.innerHTML = '<audio controls src="' + url + '" style="height:34px;max-width:200px"></audio>' + btn("Ø¥Ø±Ø³Ø§Ù„ âœ”", "btn-primary") + btn("Ø­Ø°Ù"); host.children[1].onclick = send; host.children[2].onclick = function () { clean(); draw("idle"); }; }
      else if (st === "sending") host.innerHTML = '<span class="muted">Ø¬Ø§Ø±Ù Ø§Ù„Ø¥Ø±Ø³Ø§Ù„...</span>';
    }
    async function send() {
      if (!blob) return; var b = blob, s = secs, ex = extOf(mime); draw("sending");
      try { await onBlob(b, s, ex); clean(); draw("idle"); } catch (e) { KZ.toast("ØªØ¹Ø°Ø± Ø¥Ø±Ø³Ø§Ù„ Ø§Ù„ØªØ³Ø¬ÙŠÙ„: " + (e && e.message || ""), true); draw("done"); }
    }
    async function start() {
      try {
        clean(); stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        var o = {}; ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg"].some(function (m) { if (window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) { o.mimeType = m; return true; } return false; });
        mr = new MediaRecorder(stream, o); mime = mr.mimeType || o.mimeType || "audio/webm";
        mr.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
        mr.onstop = function () { secs = Math.round((Date.now() - t0) / 1000); try { stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {} if (tm) clearInterval(tm); if (chunks.length) { blob = new Blob(chunks, { type: mime }); url = URL.createObjectURL(blob); draw("done"); } else draw("idle"); };
        mr.start(); t0 = Date.now(); draw("rec");
        tm = setInterval(function () { var s = Math.floor((Date.now() - t0) / 1000), el = document.getElementById("kzvT"); if (el) el.textContent = Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); if (s >= 120) { try { mr.stop(); } catch (e) {} } }, 400);
      } catch (e) { clean(); draw("idle", "ØªØ¹Ø°Ø± Ø§Ù„ÙˆØµÙˆÙ„ Ù„Ù„Ù…ÙŠÙƒØ±ÙˆÙÙˆÙ†. Ø§Ø³Ù…Ø­ Ù„Ù„Ù…ØªØµÙØ­ Ø«Ù… Ø£Ø¹Ø¯ Ø§Ù„Ù…Ø­Ø§ÙˆÙ„Ø©."); }
    }
    draw("idle");
    return { clean: clean };
  };
  KZ.voiceBarAfter = function (anchorBtn, onBlob, label) { var sp = document.createElement("span"); sp.style.marginInlineStart = "8px"; anchorBtn.parentNode.insertBefore(sp, anchorBtn.nextSibling); return KZ.voiceBar(sp, onBlob, label); };
  // chat voice: upload to voice-notes/<uid>/..., returns the path
  KZ.voiceUpload = async function (blob, ext) {
    var path = KZ.user.id + "/" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) + "." + ext;
    var up = await sb.storage.from("voice-notes").upload(path, blob, { contentType: blob.type || "audio/webm" });
    if (up.error) throw new Error(up.error.message);
    return path;
  };
  // under every message element (data-mid) whose row has audio_path, add a play button
  KZ.voiceDecorate = function (root, map) {
    if (!root) return;
    root.querySelectorAll("[data-mid]").forEach(function (el) {
      var m = map[el.getAttribute("data-mid")]; if (!m || !m.audio_path || el.querySelector(".kz-vn")) return;
      var d = document.createElement("div"); d.className = "kz-vn"; d.style.marginTop = "6px";
      var s = m.audio_secs ? " (" + Math.floor(m.audio_secs / 60) + ":" + String(m.audio_secs % 60).padStart(2, "0") + ")" : "";
      d.innerHTML = '<button type="button" class="btn btn-ghost sm">â–¶ Ø§Ø³ØªÙ…Ø§Ø¹' + s + "</button>";
      d.firstChild.onclick = async function () {
        var b = d.firstChild; b.disabled = true; b.textContent = "Ø¬Ø§Ø±Ù Ø§Ù„ØªØ­Ù…ÙŠÙ„...";
        var r = await sb.storage.from("voice-notes").createSignedUrl(m.audio_path, 3600);
        if (r.error) { b.disabled = false; b.textContent = "ØªØ¹Ø°Ø± Ø§Ù„ØªØ­Ù…ÙŠÙ„. Ø£Ø¹Ø¯ Ø§Ù„Ù…Ø­Ø§ÙˆÙ„Ø©"; return; }
        d.innerHTML = '<audio controls autoplay controlsList="nodownload" src="' + r.data.signedUrl + '" style="width:100%;max-width:260px;height:36px"></audio>';
      };
      el.appendChild(d);
    });
  };
})();

/* ===== double-click a English word (inside .kz-lookup / .kz-copyok) -> Arabic meaning + simple example ===== */
(function () {
  var KZ = window.KZ; if (!KZ) return;
  var cache = {}; try { cache = JSON.parse(localStorage.getItem("kz-dict") || "{}"); } catch (e) {}
  function save() { try { var k = Object.keys(cache); if (k.length > 400) k.slice(0, 100).forEach(function (x) { delete cache[x]; }); localStorage.setItem("kz-dict", JSON.stringify(cache)); } catch (e) {} }
  async function tr(text) {
    try { var r = await fetch("https://api.mymemory.translated.net/get?q=" + encodeURIComponent(text) + "&langpair=en|ar"); var j = await r.json(); var t = j && j.responseData && j.responseData.translatedText; return t && !/MYMEMORY|QUERY LENGTH/i.test(t) ? t : ""; } catch (e) { return ""; }
  }
  async function lookup(w) {
    var key = w.toLowerCase(); if (cache[key]) return cache[key];
    var out = { ar: "", ex: "", exAr: "", def: "" };
    try { // 1) the academy's own cards
      var c = await KZ.sb.from("flashcards").select("arabic,example_en,example_ar").ilike("english", key).limit(1);
      if (c.data && c.data[0]) { out.ar = c.data[0].arabic || ""; out.ex = c.data[0].example_en || ""; out.exAr = c.data[0].example_ar || ""; }
    } catch (e) {}
    if (!out.ar) out.ar = await tr(key);
    try { // 2) simple English example + definition
      var r = await fetch("https://api.dictionaryapi.dev/api/v2/entries/en/" + encodeURIComponent(key)); var j = await r.json();
      if (Array.isArray(j)) { loop: for (var i = 0; i < j.length; i++) for (var m = 0; m < (j[i].meanings || []).length; m++) for (var d = 0; d < (j[i].meanings[m].definitions || []).length; d++) { var df = j[i].meanings[m].definitions[d]; if (!out.def) out.def = df.definition || ""; if (!out.ex && df.example) out.ex = df.example; if (out.def && out.ex) break loop; } }
    } catch (e) {}
    if (out.ex && !out.exAr) out.exAr = await tr(out.ex);
    if (out.ar || out.ex) { cache[key] = out; save(); }
    return out;
  }
  function pop(rect, w) {
    var old = document.getElementById("kzLk"); if (old) old.remove();
    var d = document.createElement("div"); d.id = "kzLk"; d.setAttribute("role", "dialog");
    d.style.cssText = "position:fixed;z-index:10000;max-width:min(340px,calc(100vw - 20px));background:var(--surface,#fff);color:var(--text,#111);border:2px solid #D4AF37;border-radius:14px;box-shadow:0 10px 34px rgba(0,0,0,.35);padding:12px 14px;font-size:.95rem;line-height:1.5";
    d.innerHTML = '<div style="display:flex;justify-content:space-between;gap:10px;align-items:center"><strong dir="ltr" style="font-size:1.15rem">' + KZ.esc(w) + '</strong><span><button type="button" id="kzLkS" aria-label="Ù†Ø·Ù‚" style="border:0;background:none;cursor:pointer;font-size:1.1rem">ðŸ”Š</button><button type="button" id="kzLkX" aria-label="Ø¥ØºÙ„Ø§Ù‚" style="border:0;background:none;cursor:pointer;font-size:1.1rem">âœ•</button></span></div><div id="kzLkB" class="muted">Ø¬Ø§Ø±Ù Ø§Ù„Ø¨Ø­Ø«...</div>';
    document.body.appendChild(d);
    var x = Math.min(window.innerWidth - d.offsetWidth - 10, Math.max(10, rect.left)), y = rect.bottom + 8; if (y + d.offsetHeight > window.innerHeight - 10) y = Math.max(10, rect.top - d.offsetHeight - 8);
    d.style.left = x + "px"; d.style.top = y + "px";
    document.getElementById("kzLkX").onclick = function () { d.remove(); };
    document.getElementById("kzLkS").onclick = function () { try { var u = new SpeechSynthesisUtterance(w); u.lang = "en-GB"; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {} };
    lookup(w).then(function (o) {
      var b = document.getElementById("kzLkB"); if (!b) return;
      b.className = "";
      b.innerHTML = (o.ar ? '<div style="font-size:1.25rem;font-weight:800;color:#0B1F44;direction:rtl">' + KZ.esc(o.ar) + "</div>" : '<div class="muted">Ù„Ù… Ø£Ø¬Ø¯ ØªØ±Ø¬Ù…Ø© Ù„Ù‡Ø°Ù‡ Ø§Ù„ÙƒÙ„Ù…Ø©.</div>') +
        (o.def ? '<div dir="ltr" style="margin-top:6px;font-size:.85rem;opacity:.8">' + KZ.esc(o.def) + "</div>" : "") +
        (o.ex ? '<div style="margin-top:8px;border-top:1px dashed #c9c2ad;padding-top:6px"><div dir="ltr">' + KZ.esc(o.ex) + "</div>" + (o.exAr ? '<div style="direction:rtl;opacity:.85">' + KZ.esc(o.exAr) + "</div>" : "") + "</div>" : "");
    });
  }
  document.addEventListener("dblclick", function (e) {
    var t = e.target; if (!t || !t.closest || !t.closest(".kz-lookup, .kz-copyok")) return;
    var sel = window.getSelection && window.getSelection(); if (!sel || !sel.rangeCount) return;
    var w = sel.toString().trim().replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, ""); if (!/^[A-Za-z][A-Za-z'â€™-]{0,30}$/.test(w)) return;
    pop(sel.getRangeAt(0).getBoundingClientRect(), w);
  });
  document.addEventListener("mousedown", function (e) { var p = document.getElementById("kzLk"); if (p && !p.contains(e.target)) p.remove(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { var p = document.getElementById("kzLk"); if (p) p.remove(); } });
})();

/* ===== page skin: lesson pages (class, homework) use the same colours as the site, unless the student chose his own (kz_hw_pal / kz_hw_mode) ===== */
(function () {
  var KZ = window.KZ; if (!KZ) return;
  function tokens() {
    var cs = getComputedStyle(document.documentElement), g = function (n, d) { return (cs.getPropertyValue(n) || "").trim() || d; };
    var dark = document.documentElement.getAttribute("data-theme") === "dark";
    var T = { bg: g("--bg", "#07162F"), sf: g("--surface", "#0B1F44"), sf2: g("--surface-2", g("--surface", "#0B1F44")), tx: g("--text", "#F8F4E9"), mu: g("--muted", "#CBD5E1"), ln: g("--line", "#1F3B6B"), ac: g("--gold", "#D4AF37"), lk: g("--link", "#7A0F2D"), navy: g("--navy", "#0B1F44") };
    var pal = "site", mode = "site"; try { pal = localStorage.getItem("kz_hw_pal") || "site"; mode = localStorage.getItem("kz_hw_mode") || "site"; } catch (e) {}
    if (pal !== "site" || mode !== "site") {
      var p = KZ.PALETTES[Number(pal) || 0] || KZ.PALETTES[0], dk = mode === "dark" || (mode === "site" && dark), m = KZ.mix;
      if (!dk) { T = { bg: p[3], sf: p[4], sf2: p[3], tx: p[5], mu: p[7], ln: p[8], ac: p[2], lk: p[6], navy: p[1] }; dark = false; }
      else { T = { bg: m(p[1], "#000000", 0.55), sf: m(p[1], "#000000", 0.25), sf2: m(p[1], "#000000", 0.4), tx: p[3], mu: m(p[3], p[1], 0.35), ln: m(p[1], "#ffffff", 0.2), ac: p[2], lk: p[2], navy: p[1] }; dark = true; }
      T.custom = true;
    }
    T.dark = dark; return T;
  }
  KZ.pageSkinCss = function () {
    var T = tokens(), bg = T.bg, sf = T.sf, sf2 = T.sf2, tx = T.tx, mu = T.mu, ln = T.ln, ac = T.ac, lk = T.lk;
    var btn = T.custom ? (T.dark ? T.ac : T.lk) : (T.dark ? "#7A0F2D" : lk), hc = T.dark ? ac : lk, btnTx = (T.custom && T.dark) ? "#0B1F44" : "#fff";
    return ":root{--navy:" + T.navy + ";--gold:" + ac + ";--paper:" + sf + ";--line:" + ln + ";--slate:" + mu + ";--burgundy:" + hc + ";--gold-soft:" + sf2 + "}" +
      "html,body{background:" + bg + "!important;color:" + tx + "!important}" +
      ".top,header{background:transparent!important;border:0!important;box-shadow:none!important;padding:8px 8px 0!important}.top:after{display:none!important}.brand{display:none!important}.title,.lesson{color:" + tx + "!important}" +
      ".bar,.card,.section,#result,#score,.plan span{background:" + sf + "!important;border:1px solid " + ln + "!important;color:" + tx + "!important;border-radius:20px!important;box-shadow:0 10px 26px rgba(11,31,68,.12)!important}" +
      ".q,.setup-row,.sentence,.picked .p,.prompt,.reveal-box,#gramPanel>div,.rule,.scene,.timer,.score{background:" + sf2 + "!important;color:" + tx + "!important;border-color:" + ln + "!important}" +
      "h1,h2,.card h2,.section h2,.q .text,.reveal,label,.fb,.title{color:" + tx + "!important}h3,#gramPanel h3,.prompt small,.blank{color:" + hc + "!important}.blank{border-bottom-color:" + hc + "!important}" +
      "input,textarea,select,input[type=number]{background:" + bg + "!important;color:" + tx + "!important;border:1.5px solid " + ln + "!important;border-radius:12px!important}input:focus,textarea:focus,select:focus{outline:2px solid " + ac + "!important}" +
      ".opts label,.chip,.btn.ghost{background:" + bg + "!important;color:" + tx + "!important;border:1.5px solid " + ln + "!important;border-radius:12px!important}.opts label:hover,.chip:hover{border-color:" + ac + "!important}" +
      ".btn,.btn.gold{background:" + btn + "!important;color:" + btnTx + "!important;border:1px solid " + ac + "!important;border-radius:999px!important;transition:transform .15s,filter .15s!important}.btn:hover{filter:brightness(1.1);transform:translateY(-1px)}" +
      ".badge{background:" + btn + "!important;color:" + (T.custom && T.dark ? "#0B1F44" : "#F4D98A") + "!important}.note,.hint,.rules,.selfnote,.why,footer{color:" + mu + "!important}.timer{color:" + hc + "!important}" +
      ".card{border-inline-start-color:" + ac + "!important}.map a{background:" + sf + "!important;border-color:" + ln + "!important;color:" + tx + "!important}.map a:hover{border-color:" + ac + "!important}.map b{background:" + btn + "!important;color:" + btnTx + "!important}" +
      ".sticky{background:" + sf + "!important;border-color:" + ac + "!important;color:" + tx + "!important}.sticky .pg{background:" + ln + "!important}.sticky #pgFill{background:" + ac + "!important}.snd{color:" + tx + "!important;border-color:" + ac + "!important}" +
      ".gbtn{background:" + sf2 + "!important;color:" + tx + "!important;border-color:" + ac + "!important}" +
      "#gramPanel .gp{background:" + sf + "!important;color:" + tx + "!important;border-color:" + ac + "!important}#gramPanel .gform{background:" + sf2 + "!important;color:" + tx + "!important}#gramPanel .gl{color:" + hc + "!important}#gramPanel .chip{color:" + tx + "!important;border-color:" + ac + "!important}.gex2{color:" + mu + "!important}" +
      ".advice{background:" + sf2 + "!important;color:" + tx + "!important;border-color:" + ac + "!important}.wrong{background:rgba(185,28,28,.22)!important;color:" + tx + "!important}" +
      ".chip.good,.opts label.good{background:rgba(21,128,61,.25)!important;border-color:#16a34a!important}.chip.bad{background:rgba(185,28,28,.25)!important;border-color:#dc2626!important}" +
      "#sboard #sbBtns{background:" + sf + "!important;border-color:" + ac + "!important}#sboard #sbBtns button,#sboard #sbBtns label{color:" + tx + "!important;border-color:" + ac + "!important}#sboard #sbTog,#kzSetBtn{background:" + btn + "!important;border-color:" + ac + "!important;color:" + btnTx + "!important}" +
      "#kitBtn,#kitPanel,#themeBtn{display:none!important}" +
      "main{max-width:880px!important;margin-top:8px!important}";
  };
  KZ.pageSkin = function () { return "<style id='kzUnify'>" + KZ.pageSkinCss() + "</style>"; };
  KZ.skinHtml = function (html) { var st = KZ.pageSkin(); return /<\/body>/i.test(html) ? html.replace(/<\/body>/i, function () { return st + "</body>"; }) : html + st; };
})();

/* ===== device limit (students only) + lesson survey ===== */
(function () {
  var KZ = window.KZ; if (!KZ) return;
  var sb = KZ.sb;
  function devId() { var id = ""; try { id = localStorage.getItem("kz-device-id"); if (!id) { id = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now(); localStorage.setItem("kz-device-id", id); } } catch (e) { id = "nolocal-" + navigator.userAgent.length; } return id; }
  function devLabel() {
    var u = navigator.userAgent, os = /Android/i.test(u) ? "Android" : /iPhone|iPad|iOS/i.test(u) ? "iPhone/iPad" : /Windows/i.test(u) ? "Windows" : /Mac/i.test(u) ? "Mac" : /Linux/i.test(u) ? "Linux" : "Ø¬Ù‡Ø§Ø²";
    var br = /Edg\//.test(u) ? "Edge" : /OPR\//.test(u) ? "Opera" : /Chrome\//.test(u) ? "Chrome" : /Firefox\//.test(u) ? "Firefox" : /Safari\//.test(u) ? "Safari" : "";
    return (os + " Â· " + br).replace(/ Â· $/, "");
  }
  var pinging = false;
  function startPing() {
    if (pinging) return; pinging = true;
    async function ping() {
      var since = null; try { since = localStorage.getItem("kz-since"); } catch (e) {}
      try { var r = await sb.rpc("ping_device", { p_device: devId(), p_since: since }); if (!r.error && r.data === false) { try { localStorage.removeItem("kz-since"); } catch (e) {} alert("ØªÙ… ØªØ³Ø¬ÙŠÙ„ Ø®Ø±ÙˆØ¬Ùƒ Ù„Ø£Ù† Ø­Ø³Ø§Ø¨Ùƒ ÙÙØªØ­ Ø¹Ù„Ù‰ Ø¬Ù‡Ø§Ø² Ø¢Ø®Ø± (Ø§Ù„Ø­Ø¯ Ø§Ù„Ù…Ø³Ù…ÙˆØ­ Ù„Ù„Ø£Ø¬Ù‡Ø²Ø© ÙˆØµÙ„)."); try { await sb.auth.signOut(); } catch (e) {} location.href = "login.html"; } } catch (e) {}
    }
    setInterval(ping, 60000); document.addEventListener("visibilitychange", function () { if (!document.hidden) ping(); });
  }
  function fmtAgo(t) { var m = Math.max(0, Math.round((Date.now() - new Date(t).getTime()) / 60000)); return m < 1 ? "Ø§Ù„Ø¢Ù†" : "Ù‚Ø¨Ù„ " + m + " Ø¯Ù‚ÙŠÙ‚Ø©"; }
  function block(d) {
    return new Promise(function (resolve) {
      var ov = document.createElement("div"); ov.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,.7);z-index:100000;display:flex;align-items:center;justify-content:center;padding:16px";
      function draw(dd) {
        ov.innerHTML = '<div style="max-width:460px;width:100%;background:var(--surface,#fff);color:var(--text,#111);border:2px solid #D4AF37;border-radius:18px;padding:20px;line-height:1.8" role="dialog"><h2 style="margin:0 0 6px">ðŸ“± Ø­Ø³Ø§Ø¨Ùƒ Ù…ÙØªÙˆØ­ Ø¹Ù„Ù‰ Ø£Ø¬Ù‡Ø²Ø© Ø£Ø®Ø±Ù‰</h2>' +
          '<p>Ø§Ù„Ù…Ø³Ù…ÙˆØ­ Ù„Ùƒ <b>' + dd.limit + '</b> ' + (dd.limit === 1 ? "Ø¬Ù‡Ø§Ø²" : "Ø£Ø¬Ù‡Ø²Ø©") + ' ÙÙŠ Ø§Ù„ÙˆÙ‚Øª Ù†ÙØ³Ù‡. Ø§Ø®Ø±Ø¬ Ù…Ù† Ø£Ø­Ø¯Ù‡Ø§ Ù„ÙŠØ¹Ù…Ù„ Ù‡Ø°Ø§ Ø§Ù„Ø¬Ù‡Ø§Ø²:</p>' +
          (dd.devices || []).map(function (x) { return '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;border:1px solid var(--line,#ddd);border-radius:12px;padding:8px 12px;margin:6px 0"><span><b>' + KZ.esc(x.label || "Ø¬Ù‡Ø§Ø²") + '</b><br><small>Ø¢Ø®Ø± Ù†Ø´Ø§Ø·: ' + fmtAgo(x.last_seen) + '</small></span><button class="btn btn-primary sm" data-k="' + x.id + '" type="button">Ø¥Ø®Ø±Ø§Ø¬Ù‡</button></div>'; }).join("") +
          '<p style="font-size:.85rem;opacity:.8">Ø¥Ù† Ø£ØºÙ„Ù‚ØªÙŽ Ø§Ù„Ø¬Ù‡Ø§Ø² Ø§Ù„Ø¢Ø®Ø± Ø¯ÙˆÙ† ØªØ³Ø¬ÙŠÙ„ Ø®Ø±ÙˆØ¬ ÙØ³ÙŠÙØ­Ø±ÙŽÙ‘Ø± ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹ Ø¨Ø¹Ø¯ 10 Ø¯Ù‚Ø§Ø¦Ù‚ Ù…Ù† Ø¢Ø®Ø± Ù†Ø´Ø§Ø·.</p><div class="btns"><button class="btn btn-ghost" id="dvOut" type="button">Ø§Ù„Ø®Ø±ÙˆØ¬ Ù…Ù† Ù‡Ù†Ø§</button></div></div>';
        ov.querySelectorAll("[data-k]").forEach(function (b) { b.onclick = async function () {
          b.disabled = true; await sb.rpc("kick_device", { p_id: Number(b.getAttribute("data-k")) });
          var r = await sb.rpc("claim_device", { p_device: devId(), p_label: devLabel() });
          if (r.data && r.data.ok) { ov.remove(); resolve(true); } else if (r.data) draw(r.data); }; });
        ov.querySelector("#dvOut").onclick = async function () { try { await sb.auth.signOut(); } catch (e) {} location.href = "login.html"; };
      }
      draw(d); document.body.appendChild(ov);
    });
  }
  KZ.deviceGuard = async function () {
    try {
      var r = await sb.rpc("claim_device", { p_device: devId(), p_label: devLabel() });
      if (r.error) return true;                       // a technical problem must never lock a student out
      var d = r.data || {};
      if (d.ok) { startPing(); return true; }
      var ok = await block(d); if (ok) startPing(); return ok;
    } catch (e) { return true; }
  };
  var _ra = KZ.requireAuth;
  KZ.requireAuth = async function (role) {
    var prof = await _ra.apply(KZ, arguments);
    if (prof && prof.role === "student") {
      try { if (!localStorage.getItem("kz-since")) { var sn = await sb.rpc("server_now"); if (sn.data) localStorage.setItem("kz-since", sn.data); } } catch (e) {}
      var ok = await KZ.deviceGuard(); if (!ok) return null;
      KZ.phoneCheck();
    }
    return prof;
  };
  // ----- students who registered with a name only must add a WhatsApp number -----
  KZ.phoneCheck = async function () {
    try {
      var r = await sb.rpc("my_phone_state"); if (r.error || !r.data || !r.data.need) return;
      if (document.getElementById("kzPhone")) return;
      var ov = document.createElement("div"); ov.id = "kzPhone"; ov.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,.75);z-index:100001;display:flex;align-items:center;justify-content:center;padding:16px";
      ov.innerHTML = '<div style="max-width:440px;width:100%;background:var(--surface,#fff);color:var(--text,#111);border:2px solid #D4AF37;border-radius:18px;padding:22px;line-height:1.8" role="dialog"><h2 style="margin:0 0 6px">ðŸ“± Ø£Ø¶Ù Ø±Ù‚Ù… ÙˆØ§ØªØ³Ø§Ø¨</h2><p>Ù†Ø­ØªØ§Ø¬ Ø±Ù‚Ù… ÙˆØ§ØªØ³Ø§Ø¨ Ø§Ù„Ø®Ø§Øµ Ø¨Ùƒ Ù„Ù†ØªÙˆØ§ØµÙ„ Ù…Ø¹Ùƒ Ø¨Ø®ØµÙˆØµ Ø§Ù„Ø­ØµØµ ÙˆØ§Ù„ØªÙ†Ø¨ÙŠÙ‡Ø§Øª. Ù„Ø§ ÙŠÙ…ÙƒÙ†Ùƒ Ù…ØªØ§Ø¨Ø¹Ø© Ø§Ù„Ù…ÙˆÙ‚Ø¹ Ù‚Ø¨Ù„ Ø¥Ø¶Ø§ÙØªÙ‡.</p><input id="kzPh" dir="ltr" inputmode="tel" placeholder="Ù…Ø«Ø§Ù„: 777123456" style="width:100%;padding:10px;font-size:1.1rem"><p id="kzPhM" style="color:#b00020;min-height:1.4em;margin:6px 0"></p><button class="btn btn-primary" id="kzPhGo" type="button">Ø­ÙØ¸ Ø§Ù„Ø±Ù‚Ù…</button></div>';
      document.body.appendChild(ov);
      ov.querySelector("#kzPhGo").onclick = async function () {
        var v = ov.querySelector("#kzPh").value.replace(/[Ù -Ù©]/g, function (c) { return c.charCodeAt(0) - 1632; });
        this.disabled = true; var x = await sb.rpc("set_my_phone", { p_phone: v });
        if (x.error) { ov.querySelector("#kzPhM").textContent = "Ø§Ù„Ø±Ù‚Ù… ØºÙŠØ± ØµØ­ÙŠØ­. Ø§ÙƒØªØ¨Ù‡ Ù…Ø¹ Ø£Ùˆ Ø¨Ø¯ÙˆÙ† Ø±Ù…Ø² Ø§Ù„Ø¯ÙˆÙ„Ø© (Ø£Ø±Ù‚Ø§Ù… ÙÙ‚Ø·)."; this.disabled = false; return; }
        ov.remove(); KZ.toast("ØªÙ… Ø­ÙØ¸ Ø±Ù‚Ù…Ùƒ âœ…");
      };
    } catch (e) {}
  };
  try { var _so = sb.auth.signOut.bind(sb.auth); sb.auth.signOut = async function () { try { await sb.rpc("release_device", { p_device: devId() }); } catch (e) {} return _so.apply(null, arguments); }; } catch (e) {}

  // ----- survey after a lesson (shown on the dashboard, once a day at most) -----
  var Q = {
    difficulty: ["ÙƒÙŠÙ ÙƒØ§Ù† Ù…Ø³ØªÙˆÙ‰ Ø§Ù„Ø¯Ø±Ø³ØŸ", [[1, "Ø³Ù‡Ù„ Ø¬Ø¯Ø§Ù‹"], [2, "Ù…Ù†Ø§Ø³Ø¨"], [3, "ØµØ¹Ø¨"], [4, "ØµØ¹Ø¨ Ø¬Ø¯Ø§Ù‹"]]],
    enjoy: ["Ù‡Ù„ Ø§Ø³ØªÙ…ØªØ¹ØªÙŽ Ø¨Ø§Ù„Ø¯Ø±Ø³ØŸ", [[1, "ðŸ˜ž"], [2, "ðŸ˜"], [3, "ðŸ™‚"], [4, "ðŸ˜"]]],
    involved: ["Ù‡Ù„ Ø´Ø¹Ø±ØªÙŽ Ø£Ù†Ùƒ Ù…Ø´Ø§Ø±Ùƒ ÙÙŠ Ø§Ù„Ø­ØµØ©ØŸ", [[3, "Ù†Ø¹Ù… ØªÙ…Ø§Ù…Ø§Ù‹"], [2, "Ø£Ø­ÙŠØ§Ù†Ø§Ù‹"], [1, "Ø´Ø¹Ø±ØªÙ Ø£Ù†Ù†ÙŠ Ø®Ø§Ø±Ø¬ Ø§Ù„Ø­ØµØ©"]]],
    level_fit: ["Ø¨Ø§Ù„Ù†Ø³Ø¨Ø© Ù„Ù…Ø³ØªÙˆØ§Ùƒ Ø§Ù„Ø­Ø§Ù„ÙŠØŒ Ø§Ù„Ø¯Ø±ÙˆØ³:", [[1, "Ø³Ù‡Ù„Ø© Ø¬Ø¯Ø§Ù‹ Ø¹Ù„ÙŠÙ‘ ÙˆØ£Ø±ÙŠØ¯ Ø§Ù„Ø£ØµØ¹Ø¨"], [2, "Ù…Ù†Ø§Ø³Ø¨Ø© Ù„ÙŠ"], [3, "ØµØ¹Ø¨Ø© ÙˆØ£Ø­ØªØ§Ø¬ ØªØ®ÙÙŠÙØ§Ù‹"]]]
  };
  var WANTS = [["speed", "Ø´Ø±Ø­ Ø£Ø¨Ø·Ø£"], ["examples", "Ø£Ù…Ø«Ù„Ø© Ø£ÙƒØ«Ø±"], ["practice", "ØªÙ…Ø§Ø±ÙŠÙ† Ø£ÙƒØ«Ø±"], ["turns", "ÙØ±Øµ Ù…Ø´Ø§Ø±ÙƒØ© Ø£ÙƒØ«Ø±"], ["fun", "Ø£Ù†Ø´Ø·Ø© Ø£Ù…ØªØ¹"], ["review", "Ù…Ø±Ø§Ø¬Ø¹Ø© Ø£ÙƒØ«Ø±"]];
  // ----- surveys the teacher sends (to a group / selected students / one student) -----
  KZ.customSurveys = async function () {
    try {
      if (!KZ.profile || KZ.profile.role !== "student") return;
      var ss = (await sb.from("surveys").select("id,title,intro,questions,closed").eq("closed", false).order("id")).data || [];
      var mine = ((await sb.from("survey_answers").select("survey_id").eq("user_id", KZ.user.id)).data || []).map(function (x) { return x.survey_id; });
      var sk = {}; try { sk = JSON.parse(sessionStorage.getItem("kz-sv-skip") || "{}"); } catch (e) {} if (/[?&]survey=/.test(location.search)) sk = {};
      var s = ss.filter(function (x) { return mine.indexOf(x.id) < 0 && !sk[x.id]; })[0]; if (!s) return;
      var qs = s.questions || [], ans = {};
      var ov = document.createElement("div"); ov.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,.65);z-index:99999;display:flex;align-items:center;justify-content:center;padding:14px;overflow:auto";
      function chips(q) {
        var opts = q.type === "yesno" ? ["Ù†Ø¹Ù…", "Ù„Ø§"] : q.type === "rating" ? ["1", "2", "3", "4", "5"] : (q.options || []);
        return '<div style="display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 14px">' + opts.map(function (o) { return '<button type="button" class="btn btn-ghost sm" data-q="' + q.id + '" data-v="' + KZ.esc(o) + '">' + KZ.esc(o) + "</button>"; }).join("") + "</div>";
      }
      ov.innerHTML = '<div style="max-width:560px;width:100%;background:var(--surface,#fff);color:var(--text,#111);border:2px solid #D4AF37;border-radius:18px;padding:20px;line-height:1.7" role="dialog"><h2 style="margin:0 0 4px">ðŸ“‹ ' + KZ.esc(s.title) + "</h2>" + (s.intro ? '<p class="muted" style="margin:0 0 12px">' + KZ.esc(s.intro) + "</p>" : "") +
        qs.map(function (q) { return "<strong>" + KZ.esc(q.q) + "</strong>" + (q.type === "text" ? '<textarea data-t="' + q.id + '" rows="2" maxlength="600" style="width:100%;margin:6px 0 14px"></textarea>' : chips(q)); }).join("") +
        '<div class="btns" style="margin-top:8px"><button class="btn btn-primary" id="csGo" type="button">Ø¥Ø±Ø³Ø§Ù„</button><button class="btn btn-ghost" id="csLater" type="button">Ù„Ø§Ø­Ù‚Ø§Ù‹</button> <span id="csMsg" class="muted"></span></div></div>';
      document.body.appendChild(ov);
      ov.querySelectorAll("[data-q]").forEach(function (b) { b.onclick = function () { var k = b.getAttribute("data-q"); ans[k] = b.getAttribute("data-v"); ov.querySelectorAll('[data-q="' + k + '"]').forEach(function (x) { x.className = "btn btn-ghost sm"; }); b.className = "btn btn-primary sm"; }; });
      ov.querySelector("#csLater").onclick = function () { sk[s.id] = 1; try { sessionStorage.setItem("kz-sv-skip", JSON.stringify(sk)); } catch (e) {} ov.remove(); };
      ov.querySelector("#csGo").onclick = async function () {
        ov.querySelectorAll("[data-t]").forEach(function (t) { if (t.value.trim()) ans[t.getAttribute("data-t")] = t.value.trim(); });
        if (qs.some(function (q) { return q.type !== "text" && !ans[q.id]; })) { ov.querySelector("#csMsg").textContent = "Ø£Ø¬Ø¨ Ø¹Ù† ÙƒÙ„ Ø§Ù„Ø£Ø³Ø¦Ù„Ø© Ø£ÙˆÙ„Ø§Ù‹."; return; }
        this.disabled = true; var r = await sb.rpc("answer_survey", { p_survey: s.id, p_answers: ans });
        if (r.error) { ov.querySelector("#csMsg").textContent = "ØªØ¹Ø°Ø± Ø§Ù„Ø¥Ø±Ø³Ø§Ù„."; this.disabled = false; return; }
        KZ.toast("Ø´ÙƒØ±Ø§Ù‹ Ù„Ùƒ ðŸŒŸ"); ov.remove(); setTimeout(KZ.customSurveys, 600);
      };
    } catch (e) {}
  };
  KZ.surveyCheck = async function () {
    try {
      if (!KZ.profile || KZ.profile.role !== "student") return;
      KZ.customSurveys();
      if (KZ.on && !KZ.on("lesson_survey")) return;
      var today = new Date().toISOString().slice(0, 10); try { if (localStorage.getItem("kz-survey-skip") === today) return; } catch (e) {}
      var mine = (await sb.from("lesson_feedback").select("lesson_id,level_fit").eq("user_id", KZ.user.id)).data || [];
      var done = {}; mine.forEach(function (x) { done[x.lesson_id] = 1; });
      var ls = (await sb.from("lessons").select("id,level,num,title,open_exercises,open_homework").or("open_exercises.eq.true,open_homework.eq.true").order("num", { ascending: false }).limit(60)).data || [];
      var lv = KZ.levelsOf ? KZ.levelsOf(KZ.profile) : [KZ.profile.level];
      var cand = ls.filter(function (l) { return !done[l.id] && lv.indexOf(l.level) >= 0; })[0]; if (!cand) return;
      var withFit = mine.length % 3 === 2;
      var ov = document.createElement("div"); ov.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:99999;display:flex;align-items:center;justify-content:center;padding:14px;overflow:auto";
      var ans = { wants: [] };
      function chips(key) { return '<div class="btns" style="display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 14px">' + Q[key][1].map(function (o) { return '<button type="button" class="btn btn-ghost sm" data-q="' + key + '" data-v="' + o[0] + '">' + o[1] + "</button>"; }).join("") + "</div>"; }
      ov.innerHTML = '<div style="max-width:520px;width:100%;background:var(--surface,#fff);color:var(--text,#111);border:2px solid #D4AF37;border-radius:18px;padding:20px;line-height:1.7" role="dialog" aria-label="ØªÙ‚ÙŠÙŠÙ… Ø§Ù„Ø¯Ø±Ø³"><h2 style="margin:0 0 4px">ðŸ’¬ ÙƒÙŠÙ ÙƒØ§Ù† Ø¯Ø±Ø³ Ø§Ù„ÙŠÙˆÙ…ØŸ</h2><p class="muted" style="margin:0 0 12px">Â«' + KZ.esc(cand.title || cand.id) + 'Â» â€” Ø±Ø£ÙŠÙƒ ÙŠØ³Ø§Ø¹Ø¯Ù†Ø§ Ù†Ø·ÙˆÙ‘Ø± Ø§Ù„Ø¯Ø±ÙˆØ³. Ù†ØµÙ Ø¯Ù‚ÙŠÙ‚Ø© ÙÙ‚Ø·.</p>' +
        "<strong>" + Q.difficulty[0] + "</strong>" + chips("difficulty") + "<strong>" + Q.enjoy[0] + "</strong>" + chips("enjoy") + "<strong>" + Q.involved[0] + "</strong>" + chips("involved") +
        (withFit ? "<strong>" + Q.level_fit[0] + "</strong>" + chips("level_fit") : "") +
        '<strong>Ù…Ø§Ø°Ø§ ØªØ±ÙŠØ¯Ù†Ø§ Ø£Ù† Ù†Ø­Ø³Ù‘Ù†ØŸ (Ø§Ø®ØªÙŠØ§Ø±ÙŠ)</strong><div style="display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 10px">' + WANTS.map(function (w) { return '<button type="button" class="btn btn-ghost sm" data-w="' + w[0] + '">' + w[1] + "</button>"; }).join("") + '</div><textarea id="svNote" rows="2" maxlength="400" placeholder="Ø£ÙŠ Ù…Ù„Ø§Ø­Ø¸Ø© Ø£Ø®Ø±Ù‰..." style="width:100%"></textarea>' +
        '<div class="btns" style="margin-top:12px"><button class="btn btn-primary" id="svGo" type="button" disabled>Ø¥Ø±Ø³Ø§Ù„</button><button class="btn btn-ghost" id="svLater" type="button">Ù„ÙŠØ³ Ø§Ù„Ø¢Ù†</button> <span id="svMsg" class="muted"></span></div></div>';
      document.body.appendChild(ov);
      function ready() { var ok = ans.difficulty && ans.enjoy && ans.involved && (!withFit || ans.level_fit); ov.querySelector("#svGo").disabled = !ok; }
      ov.querySelectorAll("[data-q]").forEach(function (b) { b.onclick = function () { var k = b.getAttribute("data-q"); ans[k] = Number(b.getAttribute("data-v")); ov.querySelectorAll('[data-q="' + k + '"]').forEach(function (x) { x.className = "btn btn-ghost sm"; }); b.className = "btn btn-primary sm"; ready(); }; });
      ov.querySelectorAll("[data-w]").forEach(function (b) { b.onclick = function () { var k = b.getAttribute("data-w"), i = ans.wants.indexOf(k); if (i >= 0) { ans.wants.splice(i, 1); b.className = "btn btn-ghost sm"; } else { ans.wants.push(k); b.className = "btn btn-primary sm"; } }; });
      ov.querySelector("#svLater").onclick = function () { try { localStorage.setItem("kz-survey-skip", today); } catch (e) {} ov.remove(); };
      ov.querySelector("#svGo").onclick = async function () {
        this.disabled = true; var r = await sb.from("lesson_feedback").insert({ lesson_id: cand.id, difficulty: ans.difficulty, enjoy: ans.enjoy, involved: ans.involved, level_fit: withFit ? ans.level_fit : null, wants: ans.wants, note: ov.querySelector("#svNote").value.trim() || null });
        if (r.error) { ov.querySelector("#svMsg").textContent = "ØªØ¹Ø°Ø± Ø§Ù„Ø¥Ø±Ø³Ø§Ù„ØŒ Ø­Ø§ÙˆÙ„ Ù„Ø§Ø­Ù‚Ø§Ù‹."; this.disabled = false; return; }
        KZ.toast("Ø´ÙƒØ±Ø§Ù‹ Ù„Ùƒ ðŸŒŸ Ø±Ø£ÙŠÙƒ ÙˆØµÙ„Ù†Ø§."); ov.remove();
      };
    } catch (e) {}
  };
})();

// ----- private to-do list: a floating button for every account (students, assistants, teacher) -----
(function () {
  var KZ = window.KZ; if (!KZ) return;
  var AG = ["ðŸ“‹ 1) Ù…Ø±Ø§Ø¬Ø¹Ø© Ø³Ø±ÙŠØ¹Ø© Ù„Ù„ÙƒÙ„Ù…Ø§Øª (Ø­ÙˆØ§Ù„ÙŠ 10 Ø¯Ù‚Ø§Ø¦Ù‚)", "ðŸ“‹ 2) Ø§Ù„Ø§Ù†ØªÙ‚Ø§Ù„ Ø¥Ù„Ù‰ Ø§Ù„Ø­ØµØ© ÙˆØ´Ø±Ø­ Ø§Ù„Ø¯Ø±Ø³", "ðŸ“‹ 3) Ø§Ù„ØªÙ…Ø§Ø±ÙŠÙ† (ØµÙØ­Ø© Ø§Ù„Ø­ØµØ©)", "ðŸ“‹ 4) Ø§Ù„Ø®Ø§ØªÙ…Ø© ÙˆØ¹Ø±Ø¶ Ø§Ù„Ù‚ØµØ©", "ðŸ“‹ 5) ØªØ°ÙƒÙŠØ± Ø§Ù„Ø·Ù„Ø§Ø¨: Ø­Ù„Ù‘ Ø§Ù„ÙˆØ§Ø¬Ø¨", "ðŸ“‹ 6) ØªØ°ÙƒÙŠØ± Ø§Ù„Ø·Ù„Ø§Ø¨: ÙƒØ±Ù‘Ø±ÙˆØ§ Ø§Ù„Ù‚ØµØ©", "ðŸ“‹ 7) ØªØ°ÙƒÙŠØ± Ø§Ù„Ø·Ù„Ø§Ø¨: Ø±Ø§Ø¬Ø¹ÙˆØ§ ÙƒÙ„Ù…Ø§Øª AnkiDroid"];
  var EX = ["Ù…Ø±Ø§Ø¬Ø¹Ø© ÙƒÙ„Ù…Ø§Øª Ø§Ù„ÙŠÙˆÙ…", "Ù‚Ø±Ø§Ø¡Ø© Ø§Ù„Ù‚Ø±Ø¢Ù†", "Ù‚Ø±Ø§Ø¡Ø© Ù‚ØµØ© Ù‚ØµÙŠØ±Ø© Ø¨Ø§Ù„Ø¥Ù†Ø¬Ù„ÙŠØ²ÙŠ", "Ø§Ù„Ø§Ø³ØªÙ…Ø§Ø¹ Ù„Ù„Ù‚ØµØ© 3 Ù…Ø±Ø§Øª", "Ø­Ù„ Ø§Ù„ÙˆØ§Ø¬Ø¨", "Ù…Ø³Ø§Ø¹Ø¯Ø© Ø£Ù…ÙŠ ÙÙŠ Ø§Ù„Ù…Ø·Ø¨Ø®"];
  KZ.mountTodoButton = function () {
    if (document.getElementById("kzTodo") || !KZ.user) return;
    var sb = KZ.sb, esc = KZ.esc, items = [], open = false;
    var b = document.createElement("button"); b.id = "kzTodo"; b.type = "button";
    b.style.cssText = "position:fixed;z-index:901;width:44px;height:44px;font-size:20px;line-height:1;border:2px solid #D4AF37;background:#0B1F44;color:#F8F4E9;border-radius:50%;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center;padding:0;opacity:.95";
    b.setAttribute("aria-label", "Ù‚Ø§Ø¦Ù…Ø© Ù…Ù‡Ø§Ù…ÙŠ Ø§Ù„Ø®Ø§ØµØ© (Ø§Ø³Ø­Ø¨ Ø§Ù„Ø²Ø± Ù„ØªØ­Ø±ÙŠÙƒÙ‡)"); b.title = "Ù‚Ø§Ø¦Ù…Ø© Ù…Ù‡Ø§Ù…ÙŠ Ø§Ù„Ø®Ø§ØµØ© (Ø§Ø³Ø­Ø¨ Ø§Ù„Ø²Ø± Ù„ØªØ­Ø±ÙŠÙƒÙ‡)";
    b.innerHTML = 'âœ…<span id="kzTodoN" style="position:absolute;top:-6px;right:-6px;min-width:20px;height:20px;border-radius:10px;background:#D4AF37;color:#0B1F44;font:700 12px/20px sans-serif;text-align:center;padding:0 5px;display:none"></span>';
    document.body.appendChild(b);
    KZ.dragFab(b, "kz-fab-todo", 8, function () { return Math.round(innerHeight * 0.42) + 104; });
    var panel = document.createElement("div"); panel.id = "kzTodoP"; panel.hidden = true; panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", "Ù‚Ø§Ø¦Ù…Ø© Ù…Ù‡Ø§Ù…ÙŠ");
    panel.style.cssText = "position:fixed;z-index:902;width:min(340px,92vw);max-height:min(78vh,560px);overflow:auto;background:var(--surface,#fff);color:var(--text,#111);border:2px solid #D4AF37;border-radius:16px;box-shadow:0 12px 40px rgba(0,0,0,.45);padding:14px;line-height:1.6";
    document.body.appendChild(panel);
    function count() { var n = items.filter(function (x) { return !x.done; }).length, e = document.getElementById("kzTodoN"); if (e) { e.textContent = n; e.style.display = n ? "block" : "none"; } }
    function place() {
      var r = b.getBoundingClientRect(), w = Math.min(340, innerWidth * 0.92);
      var left = r.left > innerWidth / 2 ? r.left - w - 8 : r.right + 8; left = Math.max(8, Math.min(innerWidth - w - 8, left));
      panel.style.left = left + "px"; panel.style.right = "auto"; var ph = panel.offsetHeight || 300; panel.style.top = Math.max(8, Math.min(innerHeight - ph - 8, r.top - 20)) + "px";
    }
    async function load() { var r = await sb.from("todos").select("id,body,done,pos").order("pos").order("id"); items = r.data || []; count(); if (open) draw(); }
    async function saveOrder() { for (var i = 0; i < items.length; i++) { if (items[i].pos !== i) { items[i].pos = i; await sb.from("todos").update({ pos: i }).eq("id", items[i].id); } } }
    function draw() {
      var h = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><strong style="font-size:1.05rem">âœ… Ù‚Ø§Ø¦Ù…Ø© Ù…Ù‡Ø§Ù…ÙŠ</strong><button type="button" id="tdX" class="btn btn-ghost sm" aria-label="Ø¥ØºÙ„Ø§Ù‚">âœ•</button></div>' +
        '<div style="font-size:.8rem;opacity:.75;margin-bottom:8px">Ù‚Ø§Ø¦Ù…Ø© Ø®Ø§ØµØ© Ø¨Ùƒ ÙˆØ­Ø¯ÙƒØŒ Ù„Ø§ ÙŠØ±Ø§Ù‡Ø§ Ø£Ø­Ø¯ ØºÙŠØ±Ùƒ.</div>' +
        (KZ.profile && (KZ.profile.role === "teacher" || KZ.profile.role === "staff") ? '<div style="background:rgba(212,175,55,.15);border-radius:10px;padding:8px;margin-bottom:8px"><strong>Ø£Ø¬Ù†Ø¯Ø© Ø§Ù„Ø­ØµØ©</strong><div class="btns" style="margin-top:6px"><button type="button" class="btn btn-primary sm" id="agAdd">ðŸ“‹ Ø¶Ø¹ Ø£Ø¬Ù†Ø¯Ø© Ø§Ù„Ø­ØµØ© ÙÙŠ Ù‚Ø§Ø¦Ù…ØªÙŠ</button><button type="button" class="btn btn-ghost sm" id="agReset">ðŸ”„ Ø­ØµØ© Ø¬Ø¯ÙŠØ¯Ø© (Ø£Ø²Ù„ ÙƒÙ„ Ø§Ù„Ø¹Ù„Ø§Ù…Ø§Øª)</button></div></div>' : "") +
        '<form id="tdF" style="display:flex;gap:6px;margin-bottom:8px"><input id="tdI" maxlength="300" placeholder="Ø§ÙƒØªØ¨ Ø´ÙŠØ¦Ø§Ù‹ ØªØ±ÙŠØ¯ ÙØ¹Ù„Ù‡..." style="flex:1;min-width:0"><button class="btn btn-primary sm" type="submit">Ø¥Ø¶Ø§ÙØ©</button></form>';
      if (!items.length) h += '<div style="font-size:.9rem;margin:6px 0 4px">Ø£Ù…Ø«Ù„Ø© Ù„Ù…Ø§ ÙŠÙ…ÙƒÙ†Ùƒ ÙƒØªØ§Ø¨ØªÙ‡ (Ø§Ø¶ØºØ· Ù…Ø«Ø§Ù„Ø§Ù‹ Ù„ØªØ¶Ø¹Ù‡ ÙÙŠ Ø§Ù„Ø®Ø§Ù†Ø©):</div><div style="display:flex;flex-wrap:wrap;gap:6px">' + EX.map(function (t) { return '<button type="button" class="btn btn-ghost sm" data-ex="' + esc(t) + '">' + esc(t) + "</button>"; }).join("") + "</div>";
      h += '<div id="tdL">' + items.map(function (it, i) {
        return '<div class="tdr" data-id="' + it.id + '" style="display:flex;align-items:center;gap:6px;padding:6px 0;border-bottom:1px solid var(--line,#ddd)"><input type="checkbox" style="flex:none;width:20px;min-width:20px;height:20px;padding:0;margin:0" data-ck="' + it.id + '"' + (it.done ? " checked" : "") + ' aria-label="ØªÙ…"><span style="flex:1 1 0;min-width:0;word-break:break-word;' + (it.done ? "text-decoration:line-through;opacity:.55" : "") + '">' + esc(it.body) + "</span>" +
          '<button type="button" class="btn btn-ghost sm" style="flex:none;min-width:0;padding:2px 8px;width:auto" data-up="' + it.id + '"' + (i === 0 ? " disabled" : "") + ' aria-label="Ù„Ù„Ø£Ø¹Ù„Ù‰">â–²</button><button type="button" class="btn btn-ghost sm" style="flex:none;min-width:0;padding:2px 8px;width:auto" data-dn="' + it.id + '"' + (i === items.length - 1 ? " disabled" : "") + ' aria-label="Ù„Ù„Ø£Ø³ÙÙ„">â–¼</button><button type="button" class="btn btn-ghost sm" style="flex:none;min-width:0;padding:2px 8px;width:auto" data-rm="' + it.id + '" aria-label="Ø­Ø°Ù">ðŸ—‘</button></div>';
      }).join("") + "</div>";
      if (items.some(function (x) { return x.done; })) h += '<div style="margin-top:8px"><button type="button" class="btn btn-ghost sm" id="tdClr">ðŸ§¹ Ø§Ø­Ø°Ù Ø§Ù„Ù…Ù†Ø¬Ø²Ø©</button></div>';
      panel.innerHTML = h;
      panel.querySelector("#tdX").onclick = function () { toggle(false); };
      var ga = panel.querySelector("#agAdd"), gr = panel.querySelector("#agReset");
      if (ga) ga.onclick = async function () {
        if (items.some(function (x) { return /^ðŸ“‹ /.test(x.body); })) { KZ.toast("Ø§Ù„Ø£Ø¬Ù†Ø¯Ø© Ù…ÙˆØ¬ÙˆØ¯Ø© ÙÙŠ Ù‚Ø§Ø¦Ù…ØªÙƒ. Ø§Ø³ØªØ¹Ù…Ù„ Â«Ø­ØµØ© Ø¬Ø¯ÙŠØ¯Ø©Â» Ù„Ø¥Ø¹Ø§Ø¯Ø© Ø¶Ø¨Ø·Ù‡Ø§."); return; }
        var base = items.length, rows = AG.map(function (t, i) { return { body: t, pos: base + i }; });
        var r = await sb.from("todos").insert(rows).select("id,body,done,pos"); if (r.error) { KZ.toast(/limit/i.test(r.error.message || "") ? "Ù‚Ø§Ø¦Ù…ØªÙƒ Ù…Ù…ØªÙ„Ø¦Ø© (100). Ø§Ø­Ø°Ù Ø¨Ø¹Ø¶ Ø§Ù„Ù…Ù‡Ø§Ù…." : "ØªØ¹Ø°Ø±Øª Ø§Ù„Ø¥Ø¶Ø§ÙØ©.", true); return; }
        items = items.concat(r.data || []); count(); draw(); KZ.toast("Ø£ÙØ¶ÙŠÙØª Ø£Ø¬Ù†Ø¯Ø© Ø§Ù„Ø­ØµØ© âœ…");
      };
      if (gr) gr.onclick = async function () {
        var ids = items.filter(function (x) { return /^ðŸ“‹ /.test(x.body) && x.done; }).map(function (x) { return x.id; });
        if (!ids.length) { KZ.toast("Ù„Ø§ Ø¹Ù„Ø§Ù…Ø§Øª Ù„Ø¥Ø²Ø§Ù„ØªÙ‡Ø§."); return; }
        await sb.from("todos").update({ done: false }).in("id", ids); items.forEach(function (x) { if (/^ðŸ“‹ /.test(x.body)) x.done = false; }); count(); draw(); KZ.toast("Ø¨Ø¯Ø£Øª Ø­ØµØ© Ø¬Ø¯ÙŠØ¯Ø© ðŸ”„");
      };
      var inp = panel.querySelector("#tdI");
      panel.querySelectorAll("[data-ex]").forEach(function (x) { x.onclick = function () { inp.value = x.getAttribute("data-ex"); inp.focus(); }; });
      panel.querySelector("#tdF").onsubmit = async function (e) {
        e.preventDefault(); var v = inp.value.trim(); if (!v) return;
        var r = await sb.from("todos").insert({ body: v, pos: items.length }).select("id,body,done,pos").single();
        if (r.error) { KZ.toast(/limit/i.test(r.error.message || "") ? "ÙˆØµÙ„Øª Ø¥Ù„Ù‰ 100 Ù…Ù‡Ù…Ø©. Ø§Ø­Ø°Ù Ø¨Ø¹Ø¶Ù‡Ø§." : "ØªØ¹Ø°Ø±Øª Ø§Ù„Ø¥Ø¶Ø§ÙØ©.", true); return; }
        items.push(r.data); count(); draw(); var n = panel.querySelector("#tdI"); if (n) n.focus();
      };
      panel.querySelectorAll("[data-ck]").forEach(function (c) { c.onchange = async function () { var it = items.filter(function (x) { return String(x.id) === c.getAttribute("data-ck"); })[0]; it.done = c.checked; await sb.from("todos").update({ done: c.checked }).eq("id", it.id); count(); draw(); }; });
      function move(id, d) { var i = items.findIndex(function (x) { return String(x.id) === id; }), j = i + d; if (i < 0 || j < 0 || j >= items.length) return; var t = items[i]; items[i] = items[j]; items[j] = t; draw(); saveOrder(); }
      panel.querySelectorAll("[data-up]").forEach(function (x) { x.onclick = function () { move(x.getAttribute("data-up"), -1); }; });
      panel.querySelectorAll("[data-dn]").forEach(function (x) { x.onclick = function () { move(x.getAttribute("data-dn"), 1); }; });
      panel.querySelectorAll("[data-rm]").forEach(function (x) { x.onclick = async function () { var id = x.getAttribute("data-rm"); items = items.filter(function (i) { return String(i.id) !== id; }); count(); draw(); await sb.from("todos").delete().eq("id", id); saveOrder(); }; });
      place();
      var cl = panel.querySelector("#tdClr"); if (cl) cl.onclick = async function () { var ids = items.filter(function (x) { return x.done; }).map(function (x) { return x.id; }); items = items.filter(function (x) { return !x.done; }); count(); draw(); await sb.from("todos").delete().in("id", ids); saveOrder(); };
    }
    function toggle(on) { open = on === undefined ? !open : on; panel.hidden = !open; if (open) { place(); draw(); var i = panel.querySelector("#tdI"); if (i && innerWidth > 700) i.focus(); } }
    b.addEventListener("click", function () { toggle(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && open) toggle(false); });
    window.addEventListener("resize", function () { if (open) place(); });
    load();
  };
})();

// ----- screen marker: draw on top of ANY portal page (nothing is saved; clear it or leave the page) -----
(function () {
  var KZ = window.KZ; if (!KZ) return;
  var COLORS = ["#e53935", "#fb8c00", "#fdd835", "#43a047", "#1e88e5", "#8e24aa", "#ffffff", "#111111"];
  KZ.mountPenButton = function () {
    if (document.getElementById("kzPen") || !KZ.user) return;
    var strokes = [], cur = null, color = COLORS[0], size = 6, mode = "off", stripOpen = false, subOpen = "";
    var FAB_S = "position:fixed;z-index:901;width:44px;height:44px;font-size:19px;line-height:1;border:2px solid #D4AF37;background:#0B1F44;color:#F8F4E9;border-radius:50%;cursor:pointer;box-shadow:0 3px 10px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;padding:0;";
    var b = document.createElement("button"); b.id = "kzPen"; b.type = "button";
    b.style.cssText = FAB_S + "opacity:.95";
    b.setAttribute("aria-label", "Ù‚Ù„Ù… Ø§Ù„ØªØ¹Ù„ÙŠÙ… Ø¹Ù„Ù‰ Ø§Ù„Ø´Ø§Ø´Ø© (Ø§Ø³Ø­Ø¨ Ø§Ù„Ø²Ø± Ù„ØªØ­Ø±ÙŠÙƒÙ‡)"); b.title = "Ù‚Ù„Ù… Ø§Ù„ØªØ¹Ù„ÙŠÙ… Ø¹Ù„Ù‰ Ø§Ù„Ø´Ø§Ø´Ø© (Ø§Ø³Ø­Ø¨ Ø§Ù„Ø²Ø± Ù„ØªØ­Ø±ÙŠÙƒÙ‡)";
    b.innerHTML = 'ðŸ–<span id="kzPenDot" style="position:absolute;top:-4px;right:-4px;width:14px;height:14px;border-radius:50%;background:#e53935;border:2px solid #fff;display:none"></span>';
    document.body.appendChild(b);
    KZ.dragFab(b, "kz-fab-pen", 8, function () { return Math.round(innerHeight * 0.42) + 156; });
    var cv = document.createElement("canvas"); cv.id = "kzPenCv";
    cv.style.cssText = "position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:899;pointer-events:none;touch-action:none;display:none";
    document.body.appendChild(cv);
    var ctx = cv.getContext("2d");
    // compact vertical strip (column of icon buttons, no large popup)
    var strip = document.createElement("div"); strip.id = "kzPenP"; strip.hidden = true;
    strip.style.cssText = "position:fixed;z-index:902;display:flex;flex-direction:column;gap:6px;align-items:center;background:rgba(11,31,68,.92);border:2px solid #D4AF37;border-radius:28px;padding:8px 6px;box-shadow:0 8px 28px rgba(0,0,0,.45)";
    // sub-panel for colour / thickness (appears beside the strip)
    var sub = document.createElement("div"); sub.id = "kzPenSub"; sub.hidden = true;
    sub.style.cssText = "position:fixed;z-index:903;background:var(--surface,#fff);color:var(--text,#111);border:2px solid #D4AF37;border-radius:14px;padding:10px;box-shadow:0 8px 24px rgba(0,0,0,.4);min-width:160px";
    document.body.appendChild(strip); document.body.appendChild(sub);

    function fit() { var d = window.devicePixelRatio || 1; cv.width = Math.round(innerWidth * d); cv.height = Math.round(innerHeight * d); ctx.setTransform(d, 0, 0, d, 0, 0); redraw(); }
    function paint(s) {
      if (!s.p.length) return;
      if (s.e) { ctx.globalCompositeOperation = "destination-out"; ctx.strokeStyle = "rgba(0,0,0,1)"; ctx.lineWidth = s.w * 3; }
      else { ctx.globalCompositeOperation = "source-over"; ctx.strokeStyle = s.c; ctx.fillStyle = s.c; ctx.lineWidth = s.w; }
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      if (s.p.length === 1) { ctx.beginPath(); ctx.arc(s.p[0][0], s.p[0][1], (s.e ? s.w * 1.5 : s.w / 2), 0, 6.2832); ctx.fill(); ctx.globalCompositeOperation = "source-over"; return; }
      ctx.beginPath(); ctx.moveTo(s.p[0][0], s.p[0][1]);
      for (var i = 1; i < s.p.length - 1; i++) { var mx = (s.p[i][0] + s.p[i + 1][0]) / 2, my = (s.p[i][1] + s.p[i + 1][1]) / 2; ctx.quadraticCurveTo(s.p[i][0], s.p[i][1], mx, my); }
      var l = s.p[s.p.length - 1]; ctx.lineTo(l[0], l[1]); ctx.stroke();
      ctx.globalCompositeOperation = "source-over";
    }
    function redraw() { ctx.clearRect(0, 0, innerWidth, innerHeight); strokes.forEach(paint); if (cur) paint(cur); dot(); }
    function dot() { var e = document.getElementById("kzPenDot"); if (e) e.style.display = strokes.length ? "block" : "none"; }
    function setMode(m) {
      mode = m; b.style.borderColor = m === "draw" ? "#e53935" : m === "erase" ? "#fb8c00" : "#D4AF37";
      cv.style.display = (m === "off" && !strokes.length) ? "none" : "block";
      cv.style.pointerEvents = (m === "draw" || m === "erase") ? "auto" : "none";
      cv.style.cursor = m === "draw" ? "crosshair" : m === "erase" ? "cell" : "default";
      buildStrip();
    }
    // two-finger / multi-touch guard: only draw with the primary pointer
    var activeId = null;
    cv.addEventListener("pointerdown", function (e) {
      if (mode !== "draw" && mode !== "erase") return;
      if (!e.isPrimary) { if (cur) { strokes.push(cur); cur = null; redraw(); } return; } // two-finger = cancel current stroke and let scroll
      e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) {}
      activeId = e.pointerId;
      cur = { c: color, w: size, p: [[e.clientX, e.clientY]], e: mode === "erase" }; redraw();
    });
    cv.addEventListener("pointermove", function (e) {
      if (!cur || e.pointerId !== activeId) return; e.preventDefault();
      cur.p.push([e.clientX, e.clientY]); redraw();
    });
    function up(e) { if (!cur || (e && e.pointerId !== activeId)) return; strokes.push(cur); cur = null; activeId = null; redraw(); }
    cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
    window.addEventListener("resize", function () { fit(); if (stripOpen) placeStrip(); });

    function placeStrip() {
      var r = b.getBoundingClientRect();
      var sh = strip.offsetHeight || 320, sw = strip.offsetWidth || 56;
      var top = Math.max(8, Math.min(innerHeight - sh - 8, r.top + r.height / 2 - sh / 2));
      var left = r.left > innerWidth / 2 ? r.left - sw - 8 : r.right + 8;
      strip.style.left = left + "px"; strip.style.top = top + "px"; strip.style.right = "auto";
      if (!sub.hidden) placeSub();
    }
    function placeSub() {
      var sr = strip.getBoundingClientRect(), sw2 = sub.offsetWidth || 170, sh2 = sub.offsetHeight || 120;
      var left = sr.left > innerWidth / 2 ? sr.left - sw2 - 8 : sr.right + 8;
      left = Math.max(8, Math.min(innerWidth - sw2 - 8, left));
      sub.style.left = left + "px"; sub.style.top = Math.max(8, Math.min(innerHeight - sh2 - 8, sr.top)) + "px"; sub.style.right = "auto";
    }
    function ibtn(icon, label, active, onclick) {
      var el = document.createElement("button"); el.type = "button";
      el.style.cssText = "width:38px;height:38px;border-radius:50%;border:2px solid " + (active ? "#D4AF37" : "transparent") + ";background:" + (active ? "rgba(212,175,55,.22)" : "transparent") + ";color:#F8F4E9;font-size:17px;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0;flex-shrink:0";
      el.title = label; el.setAttribute("aria-label", label); el.innerHTML = icon; el.addEventListener("click", onclick); return el;
    }
    function buildStrip() {
      strip.innerHTML = "";
      strip.appendChild(ibtn("âœï¸", "Ø±Ø³Ù…", mode === "draw", function () { subOpen = ""; sub.hidden = true; setMode(mode === "draw" ? "view" : "draw"); }));
      strip.appendChild(ibtn("â¬œ", "Ù…Ù…Ø­Ø§Ø©", mode === "erase", function () { subOpen = ""; sub.hidden = true; setMode(mode === "erase" ? "view" : "erase"); }));
      strip.appendChild(ibtn("ðŸ‘", "ØªØµÙÙ‘Ø­ (Ø§Ù„Ø¹Ù„Ø§Ù…Ø§Øª Ø¨Ø§Ù‚ÙŠØ©)", mode === "view", function () { subOpen = ""; sub.hidden = true; setMode("view"); }));
      // color swatch showing current color
      var csw = ibtn('<span style="display:block;width:18px;height:18px;border-radius:50%;background:' + color + ';border:2px solid #fff"></span>', "Ø§Ù„Ø£Ù„ÙˆØ§Ù†", subOpen === "col", function () {
        if (subOpen === "col") { subOpen = ""; sub.hidden = true; } else { subOpen = "col"; buildSub(); sub.hidden = false; setTimeout(placeSub, 0); }
      });
      strip.appendChild(csw);
      // thickness swatch
      strip.appendChild(ibtn('<span style="display:block;width:' + Math.max(4, Math.min(18, size)) + 'px;height:' + Math.max(4, Math.min(18, size)) + 'px;border-radius:50%;background:#D4AF37"></span>', "Ø§Ù„Ø­Ø¬Ù…", subOpen === "sz", function () {
        if (subOpen === "sz") { subOpen = ""; sub.hidden = true; } else { subOpen = "sz"; buildSub(); sub.hidden = false; setTimeout(placeSub, 0); }
      }));
      strip.appendChild(ibtn("â†©", "ØªØ±Ø§Ø¬Ø¹", false, function () { strokes.pop(); redraw(); if (!strokes.length && mode === "off") cv.style.display = "none"; }));
      strip.appendChild(ibtn("âœ•", "Ø¥ÙŠÙ‚Ø§Ù Ø§Ù„Ù‚Ù„Ù… Ù†Ù‡Ø§Ø¦ÙŠØ§Ù‹ ÙˆØ¥ØºÙ„Ø§Ù‚", false, function () { strokes = []; cur = null; subOpen = ""; sub.hidden = true; setMode("off"); cv.style.display = "none"; toggle(false); }));
      setTimeout(placeStrip, 0);
    }
    function buildSub() {
      sub.innerHTML = "";
      if (subOpen === "col") {
        var row = document.createElement("div"); row.style.cssText = "display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px";
        COLORS.forEach(function (c) {
          var cs = document.createElement("button"); cs.type = "button"; cs.setAttribute("aria-label", "Ù„ÙˆÙ†"); cs.setAttribute("data-c", c);
          cs.style.cssText = "width:28px;height:28px;border-radius:50%;border:" + (c === color ? "3px solid #D4AF37" : "2px solid #999") + ";background:" + c + ";padding:0;cursor:pointer";
          cs.addEventListener("click", function () { color = c; buildStrip(); buildSub(); });
          row.appendChild(cs);
        });
        var ci = document.createElement("input"); ci.type = "color"; ci.value = color.length === 7 ? color : "#e53935"; ci.setAttribute("aria-label", "Ù„ÙˆÙ† Ù…Ø®ØµÙ‘Øµ");
        ci.style.cssText = "width:34px;height:28px;padding:0;border:0;cursor:pointer;background:none";
        ci.addEventListener("input", function () { color = ci.value; buildStrip(); buildSub(); });
        row.appendChild(ci); sub.appendChild(row);
      } else if (subOpen === "sz") {
        var lbl = document.createElement("div"); lbl.style.cssText = "font-size:.8rem;opacity:.8;margin-bottom:6px"; lbl.textContent = "Ø§Ù„Ø­Ø¬Ù…"; sub.appendChild(lbl);
        var sl = document.createElement("input"); sl.type = "range"; sl.min = 2; sl.max = 40; sl.value = size; sl.style.cssText = "width:100%;margin-bottom:6px";
        sl.addEventListener("input", function () { size = Number(sl.value); buildStrip(); });
        sub.appendChild(sl);
        var pv = document.createElement("div"); pv.style.cssText = "display:flex;justify-content:center";
        var dot2 = document.createElement("span"); dot2.style.cssText = "display:block;border-radius:50%;background:#D4AF37;border:1px solid #888;width:" + Math.max(4, size) + "px;height:" + Math.max(4, size) + "px";
        pv.appendChild(dot2); sub.appendChild(pv);
      }
    }
    function toggle(on) {
      stripOpen = on === undefined ? !stripOpen : on; strip.hidden = !stripOpen;
      if (!stripOpen) { sub.hidden = true; subOpen = ""; }
      if (stripOpen) { if (mode === "off") setMode("draw"); buildStrip(); }
    }
    b.addEventListener("click", function () { toggle(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && mode === "draw") setMode("view"); });
    // close sub-panel when clicking outside
    document.addEventListener("pointerdown", function (e) {
      if (!subOpen) return; if (!sub.contains(e.target) && !strip.contains(e.target)) { subOpen = ""; sub.hidden = true; buildStrip(); }
    }, true);
    fit();
  };
})();

// ----- students write their opinion about the academy (teacher approves it; shown on the public home page) -----
(function () {
  var KZ = window.KZ; if (!KZ) return;
  var QS = [
    ["like", "Ù…Ø§ Ø£ÙƒØ«Ø± Ø´ÙŠØ¡ Ø£Ø¹Ø¬Ø¨Ùƒ ÙÙŠ Ø§Ù„Ø£ÙƒØ§Ø¯ÙŠÙ…ÙŠØ©ØŸ", "Ù…Ø«Ø§Ù„: Ø§Ù„Ø´Ø±Ø­ Ø§Ù„ÙˆØ§Ø¶Ø­ØŒ Ø£Ùˆ Ø£Ù† Ø§Ù„Ø­ØµØµ Ù…Ø±ØªØ¨Ø©ØŒ Ø£Ùˆ Ø§Ù„Ø¬Ùˆ Ø§Ù„Ù„Ø·ÙŠÙ"],
    ["change", "Ù…Ø§Ø°Ø§ ØªØºÙŠÙ‘Ø± ÙÙŠ Ø¥Ù†Ø¬Ù„ÙŠØ²ÙŠØªÙƒ Ø£Ùˆ ÙÙŠ Ø«Ù‚ØªÙƒ Ø¨Ù†ÙØ³Ùƒ Ù…Ù†Ø° Ø¨Ø¯Ø£ØªÙŽØŸ", "Ù…Ø«Ø§Ù„: ØµØ±ØªÙ Ø£ÙÙ‡Ù… Ø§Ù„Ù‚ØµØµØŒ Ø£Ùˆ Ø£ØªÙƒÙ„Ù… Ø¯ÙˆÙ† Ø®ÙˆÙ"],
    ["teacher", "Ù…Ø§ Ø±Ø£ÙŠÙƒ ÙÙŠ Ø§Ù„Ø´Ø±Ø­ ÙˆØ§Ù„Ù…Ø¹Ù„Ù…ØŸ", "Ù…Ø«Ø§Ù„: ÙŠØ´Ø±Ø­ Ø¨Ø¨Ø³Ø§Ø·Ø© ÙˆÙŠØµØ¨Ø± Ø¹Ù„ÙŠÙ†Ø§"],
    ["tools", "Ù…Ø§ Ø±Ø£ÙŠÙƒ ÙÙŠ Ø§Ù„ÙˆØ§Ø¬Ø¨Ø§Øª ÙˆØ§Ù„Ø¨Ø·Ø§Ù‚Ø§Øª ÙˆØ§Ù„Ù…ÙˆÙ‚Ø¹ØŸ", "Ù…Ø«Ø§Ù„: Ø§Ù„Ø¨Ø·Ø§Ù‚Ø§Øª Ø³Ø§Ø¹Ø¯ØªÙ†ÙŠ Ø¹Ù„Ù‰ Ø­ÙØ¸ Ø§Ù„ÙƒÙ„Ù…Ø§Øª"],
    ["advice", "Ù„Ù…Ù† ØªÙ†ØµØ­ Ø¨Ø§Ù„Ø£ÙƒØ§Ø¯ÙŠÙ…ÙŠØ©ØŸ ÙˆÙ…Ø§Ø°Ø§ ØªÙ‚ÙˆÙ„ Ù„Ù…Ù† ÙŠØªØ±Ø¯Ø¯ØŸ", "Ù…Ø«Ø§Ù„: Ø£Ù†ØµØ­ Ø¨Ù‡Ø§ ÙƒÙ„ Ù…Ù† ÙŠØ±ÙŠØ¯ Ø£Ù† ÙŠØªØ¹Ù„Ù… Ø¨Ø¬Ø¯ÙŠØ©"]
  ];
  var ST = { pending: "Ø¨Ø§Ù†ØªØ¸Ø§Ø± Ù…ÙˆØ§ÙÙ‚Ø© Ø§Ù„Ù…Ø¹Ù„Ù…", approved: "Ø¸Ø§Ù‡Ø± Ø¹Ù„Ù‰ Ø§Ù„Ù…ÙˆÙ‚Ø¹ âœ…", hidden: "ØºÙŠØ± Ø¸Ø§Ù‡Ø± Ø­Ø§Ù„ÙŠØ§Ù‹" };
  async function mine() { try { var r = await KZ.sb.from("testimonials").select("*").maybeSingle(); return r.data || null; } catch (e) { return null; } }
  KZ.openOpinion = async function () {
    var old = document.getElementById("kzOp"); if (old) old.remove();
    var cur = await mine(), ans = (cur && cur.answers) || {}, rating = (cur && cur.rating) || 0, esc = KZ.esc;
    var ov = document.createElement("div"); ov.id = "kzOp"; ov.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,.65);z-index:99999;display:flex;align-items:center;justify-content:center;padding:14px;overflow:auto";
    ov.innerHTML = '<div style="max-width:620px;width:100%;max-height:94vh;overflow:auto;background:var(--surface,#fff);color:var(--text,#111);border:2px solid #D4AF37;border-radius:18px;padding:20px;line-height:1.7" role="dialog" aria-label="Ø´Ø§Ø±ÙƒÙ†Ø§ Ø±Ø£ÙŠÙƒ">' +
      '<h2 style="margin:0 0 4px">ðŸ’¬ Ø´Ø§Ø±ÙƒÙ†Ø§ Ø±Ø£ÙŠÙƒ ÙÙŠ Ø£ÙƒØ§Ø¯ÙŠÙ…ÙŠØ© ÙƒÙŠÙ…Ø²Ø§</h2>' +
      '<p class="muted" style="margin:0 0 8px">Ø±Ø£ÙŠÙƒ Ø§Ù„ØµØ§Ø¯Ù‚ ÙŠØ³Ø§Ø¹Ø¯ Ù…Ù† ÙŠÙÙƒÙ‘Ø± Ø¨Ø§Ù„Ø§Ù†Ø¶Ù…Ø§Ù…. Ø£Ø¬Ø¨ Ø¹Ù† Ø§Ù„Ø£Ø³Ø¦Ù„Ø© Ø§Ù„ØªÙŠ ØªØ±ÙŠØ¯ (ÙƒÙ„Ù‡Ø§ Ø§Ø®ØªÙŠØ§Ø±ÙŠØ©)ØŒ Ø«Ù… Ø§Ø¶ØºØ· Â«Ø§Ø¬Ù…Ø¹ Ù„ÙŠ Ø±Ø£ÙŠØ§Ù‹Â» ÙˆØ¹Ø¯Ù‘Ù„ Ø§Ù„Ù†Øµ ÙƒÙ…Ø§ ØªØ´Ø§Ø¡.</p>' +
      (cur ? '<div style="background:rgba(212,175,55,.15);border-radius:10px;padding:6px 10px;margin-bottom:8px">Ø­Ø§Ù„Ø© Ø±Ø£ÙŠÙƒ Ø§Ù„Ø­Ø§Ù„ÙŠ: <b>' + ST[cur.status] + "</b> (Ø¥Ù† Ø¹Ø¯Ù‘Ù„ØªÙŽÙ‡ ÙŠØ¹ÙˆØ¯ Ù„Ù„Ù…Ø±Ø§Ø¬Ø¹Ø©)</div>" : "") +
      QS.map(function (q) { return "<div style=\"margin:8px 0\"><label style=\"font-weight:700\">" + q[1] + '</label><textarea data-q="' + q[0] + '" rows="2" maxlength="220" placeholder="' + esc(q[2]) + '" style="width:100%">' + esc(ans[q[0]] || "") + "</textarea></div>"; }).join("") +
      '<div class="btns"><button type="button" class="btn btn-ghost" id="opGen">âœ¨ Ø§Ø¬Ù…Ø¹ Ù„ÙŠ Ø±Ø£ÙŠØ§Ù‹ Ù…Ù† Ø¥Ø¬Ø§Ø¨Ø§ØªÙŠ</button></div>' +
      '<label style="font-weight:700;display:block;margin-top:10px" for="opBody">Ø±Ø£ÙŠÙƒ (ÙŠØ¸Ù‡Ø± Ø¹Ù„Ù‰ Ø§Ù„Ù…ÙˆÙ‚Ø¹)</label><textarea id="opBody" rows="5" maxlength="800" style="width:100%" placeholder="Ø§ÙƒØªØ¨ Ø±Ø£ÙŠÙƒ Ù‡Ù†Ø§ØŒ Ø£Ùˆ Ø§ØªØ±ÙƒÙ‡ ÙŠÙØ¬Ù…Ø¹ Ù…Ù† Ø¥Ø¬Ø§Ø¨Ø§ØªÙƒ Ø£Ø¹Ù„Ø§Ù‡">' + esc(cur ? cur.body : "") + "</textarea>" +
      '<div style="margin-top:8px"><label style="font-weight:700">ØªÙ‚ÙŠÙŠÙ…Ùƒ</label> <span id="opStars"></span></div>' +
      '<div style="margin-top:8px"><label style="font-weight:700;display:block" for="opName">Ø§Ù„Ø§Ø³Ù… Ø§Ù„Ø°ÙŠ ÙŠØ¸Ù‡Ø± Ù…Ø¹ Ø±Ø£ÙŠÙƒ</label><input id="opName" maxlength="40" style="width:100%" placeholder="Ø§ÙƒØªØ¨ Ø£ÙŠ Ø§Ø³Ù… ØªØ­Ø¨Ù‡ (ÙŠÙ…ÙƒÙ† Ø£Ù† ÙŠÙƒÙˆÙ† Ø§Ø³Ù…Ø§Ù‹ Ù…Ø³ØªØ¹Ø§Ø±Ø§Ù‹)" value="' + esc(cur ? cur.display_name : "") + '"></div>' +
      '<label style="display:flex;gap:8px;align-items:flex-start;margin:10px 0"><input type="checkbox" id="opOk" style="width:20px;min-width:20px;height:20px;padding:0;margin-top:3px"> <span>Ø£ÙˆØ§ÙÙ‚ Ø¹Ù„Ù‰ Ù†Ø´Ø± Ø±Ø£ÙŠÙŠ ÙˆØ§Ù„Ø§Ø³Ù… Ø§Ù„Ø°ÙŠ ÙƒØªØ¨ØªÙÙ‡ Ø¹Ù„Ù‰ Ù…ÙˆÙ‚Ø¹ Ø§Ù„Ø£ÙƒØ§Ø¯ÙŠÙ…ÙŠØ©. Ù„Ø§ Ø£ÙƒØªØ¨ Ø£Ø±Ù‚Ø§Ù… Ù‡ÙˆØ§ØªÙ ÙˆÙ„Ø§ Ø±ÙˆØ§Ø¨Ø·.</span></label>' +
      '<div class="btns"><button type="button" class="btn btn-primary" id="opGo">Ø¥Ø±Ø³Ø§Ù„ Ø±Ø£ÙŠÙŠ</button><button type="button" class="btn btn-ghost" id="opX">Ø¥ØºÙ„Ø§Ù‚</button> <span id="opMsg" class="muted"></span></div></div>';
    document.body.appendChild(ov);
    var q = function (s) { return ov.querySelector(s); };
    function stars() { q("#opStars").innerHTML = [1, 2, 3, 4, 5].map(function (n) { return '<button type="button" data-s="' + n + '" aria-label="' + n + ' Ù…Ù† 5" style="border:0;background:none;font-size:28px;cursor:pointer;color:' + (n <= rating ? "#D4AF37" : "#999") + '">â˜…</button>'; }).join(""); q("#opStars").querySelectorAll("[data-s]").forEach(function (b) { b.onclick = function () { rating = Number(b.getAttribute("data-s")); stars(); }; }); }
    stars();
    q("#opX").onclick = function () { ov.remove(); };
    q("#opGen").onclick = function () {
      var parts = []; ov.querySelectorAll("[data-q]").forEach(function (t) { var v = t.value.trim(); if (v) parts.push(v.replace(/[.ØŸ?!]*$/, "") + "."); });
      if (!parts.length) { q("#opMsg").textContent = "Ø§ÙƒØªØ¨ Ø¥Ø¬Ø§Ø¨Ø© ÙˆØ§Ø­Ø¯Ø© Ø¹Ù„Ù‰ Ø§Ù„Ø£Ù‚Ù„ Ù„ÙŠØ¬Ù…Ø¹Ù‡Ø§ Ù„Ùƒ."; return; }
      q("#opBody").value = parts.join(" ").slice(0, 800); q("#opMsg").textContent = "Ø¬ÙÙ…Ø¹ Ø§Ù„Ø±Ø£ÙŠØŒ Ø¹Ø¯Ù‘Ù„Ù‡ ÙƒÙ…Ø§ ØªØ­Ø¨.";
    };
    q("#opGo").onclick = async function () {
      var body = q("#opBody").value.trim(), name = q("#opName").value.trim(), m = q("#opMsg");
      if (body.length < 10) { m.textContent = "Ø§ÙƒØªØ¨ Ø±Ø£ÙŠØ§Ù‹ Ù…Ù† 10 Ø£Ø­Ø±Ù Ø¹Ù„Ù‰ Ø§Ù„Ø£Ù‚Ù„."; return; }
      if (name.length < 2) { m.textContent = "Ø§ÙƒØªØ¨ Ø§Ù„Ø§Ø³Ù… Ø§Ù„Ø°ÙŠ ÙŠØ¸Ù‡Ø± Ù…Ø¹ Ø±Ø£ÙŠÙƒ."; return; }
      if (!q("#opOk").checked) { m.textContent = "Ø¶Ø¹ Ø¹Ù„Ø§Ù…Ø© Ø§Ù„Ù…ÙˆØ§ÙÙ‚Ø© Ø¹Ù„Ù‰ Ø§Ù„Ù†Ø´Ø±."; return; }
      var a = {}; ov.querySelectorAll("[data-q]").forEach(function (t) { if (t.value.trim()) a[t.getAttribute("data-q")] = t.value.trim(); });
      this.disabled = true; var r = await KZ.sb.rpc("submit_testimonial", { p_name: name, p_body: body, p_rating: rating || 0, p_answers: a });
      if (r.error) { m.textContent = /links|phone/.test(r.error.message || "") ? "Ù„Ø§ ØªÙƒØªØ¨ Ø£Ø±Ù‚Ø§Ù… Ù‡ÙˆØ§ØªÙ Ø£Ùˆ Ø±ÙˆØ§Ø¨Ø· ÙÙŠ Ø§Ù„Ø±Ø£ÙŠ." : "ØªØ¹Ø°Ø± Ø§Ù„Ø¥Ø±Ø³Ø§Ù„ØŒ Ø­Ø§ÙˆÙ„ Ù„Ø§Ø­Ù‚Ø§Ù‹."; this.disabled = false; return; }
      ov.remove(); KZ.toast("Ø´ÙƒØ±Ø§Ù‹ Ù„Ùƒ ðŸŒŸ ÙˆØµÙ„ Ø±Ø£ÙŠÙƒØŒ ÙˆØ³ÙŠØ¸Ù‡Ø± Ø¨Ø¹Ø¯ Ù…Ø±Ø§Ø¬Ø¹Ø© Ø§Ù„Ù…Ø¹Ù„Ù…."); KZ.opinionCard(true);
    };
  };
  // a small card on the student dashboard
  KZ.opinionCard = async function (refresh) {
    try {
      if (!KZ.profile || KZ.profile.role !== "student" || (KZ.on && !KZ.on("w_opinion"))) return;
      var old = document.getElementById("kzOpCard"); if (old) { if (!refresh) return; old.remove(); }
      var host = document.querySelector(".dhero"); if (!host) return;
      var cur = await mine(), c = document.createElement("div"); c.id = "kzOpCard"; c.className = "tile"; c.style.cssText = "margin-top:14px;display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap;border:2px solid #D4AF37";
      c.innerHTML = '<div><strong>ðŸ’¬ Ø´Ø§Ø±ÙƒÙ†Ø§ Ø±Ø£ÙŠÙƒ ÙÙŠ Ø§Ù„Ø£ÙƒØ§Ø¯ÙŠÙ…ÙŠØ©</strong><div class="muted" style="font-size:.9rem">' + (cur ? "Ø­Ø§Ù„Ø© Ø±Ø£ÙŠÙƒ: " + ST[cur.status] : "Ø§ÙƒØªØ¨ ÙƒÙ„Ù…Ø§Øª Ø·ÙŠØ¨Ø© Ù„Ù…Ø¬ØªÙ…Ø¹Ù†Ø§ØŒ ÙˆÙ†Ø³Ø§Ø¹Ø¯Ùƒ Ø¨Ø£Ø³Ø¦Ù„Ø© Ø¨Ø³ÙŠØ·Ø©.") + '</div></div><button type="button" class="btn btn-primary" id="opOpen">' + (cur ? "ØªØ¹Ø¯ÙŠÙ„ Ø±Ø£ÙŠÙŠ" : "Ø§ÙƒØªØ¨ Ø±Ø£ÙŠÙƒ") + "</button>";
      host.insertAdjacentElement("afterend", c); c.querySelector("#opOpen").onclick = function () { KZ.openOpinion(); };
    } catch (e) {}
  };
})();

// ----- the student's three obligatory daily tasks (homework, repeat the story, AnkiDroid words); the day turns over at an hour the teacher sets -----
(function () {
  var KZ = window.KZ; if (!KZ) return;
  function hr(h) { h = Number(h); return (h % 12 === 0 ? 12 : h % 12) + ":00 " + (h < 12 ? "ØµØ¨Ø§Ø­Ø§Ù‹" : "Ù…Ø³Ø§Ø¡Ù‹"); }
  KZ.dailyBox = async function (refresh) {
    try {
      if (!KZ.profile || KZ.profile.role !== "student" || (KZ.on && !KZ.on("w_daily"))) return;
      var old = document.getElementById("kzDaily"); if (old) { if (!refresh) return; old.remove(); }
      var host = document.querySelector(".dhero"); if (!host) return;
      var r = await KZ.sb.rpc("my_daily"); var d = r.data; if (r.error || !d) return;
      var ck = d.checks || {}, repsOk = d.story_reps >= d.story_target;
      var T = [
        { k: "hw", icon: "ðŸ“", t: "Ø­Ù„Ù‘ ÙˆØ§Ø¬Ø¨ Ø¯Ø±Ø³Ùƒ", sub: d.hw_today > 0 ? "Ø³Ù„Ù‘Ù…ØªÙŽ ÙˆØ§Ø¬Ø¨Ø§Ù‹ Ø§Ù„ÙŠÙˆÙ…" : "Ø§ÙØªØ­ Ø¯Ø±Ø³Ùƒ ÙˆØ­Ù„Ù‘ Ø§Ù„ÙˆØ§Ø¬Ø¨ (Ù„Ø§ ÙŠØ²ÙŠØ¯ Ø¹Ù† 15 Ø¯Ù‚ÙŠÙ‚Ø©)", done: d.hw_today > 0 || ck.hw === true, link: "dashboard.html#lessons", lab: "Ø§ÙØªØ­ Ø¯Ø±ÙˆØ³ÙŠ", manual: true },
        { k: "story", icon: "ðŸ”", t: "ÙƒØ±Ù‘Ø± Ø§Ù„Ù‚ØµØ© ÙˆØ¸Ù„ÙÙ‘Ù„Ù‡Ø§", sub: "Ø§Ù„Ø§Ø³ØªÙ…Ø§Ø¹ Ø§Ù„ÙƒØ§Ù…Ù„ Ø§Ù„ÙŠÙˆÙ…: " + d.story_reps + " / " + d.story_target, done: repsOk || ck.story === true, link: "dashboard.html#lessons", lab: "Ø§ÙØªØ­ Ø§Ù„Ù‚ØµØ©", manual: true },
        { k: "anki", icon: "ðŸƒ", t: "Ø±Ø§Ø¬Ø¹ ÙƒÙ„Ù…Ø§Øª AnkiDroid", sub: "Ø§ÙØªØ­ ØªØ·Ø¨ÙŠÙ‚ AnkiDroid ÙˆØ±Ø§Ø¬Ø¹ Ø¨Ø·Ø§Ù‚Ø§Øª Ø§Ù„ÙŠÙˆÙ… (Ø£Ùˆ ØµÙØ­Ø© Ø§Ù„Ù…Ø±Ø§Ø¬Ø¹Ø© Ù‡Ù†Ø§)", done: ck.anki === true, link: "review.html", lab: "Ù…Ø±Ø§Ø¬Ø¹Ø© Ø§Ù„Ù…ÙˆÙ‚Ø¹", manual: true }
      ], n = T.filter(function (x) { return x.done; }).length, esc = KZ.esc;
      var c = document.createElement("div"); c.id = "kzDaily"; c.className = "tile"; c.style.cssText = "margin-top:14px;border:2px solid #D4AF37";
      c.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><strong style="font-size:1.1rem">âœ… Ù…Ù‡Ø§Ù…Ùƒ Ø§Ù„Ø¥Ù„Ø²Ø§Ù…ÙŠØ© Ø§Ù„ÙŠÙˆÙ… (' + n + " / 3)</strong><span class=\"muted\" style=\"font-size:.85rem\">ØªØªØ¬Ø¯Ø¯ ÙƒÙ„ ÙŠÙˆÙ… Ø§Ù„Ø³Ø§Ø¹Ø© " + hr(d.reset_hour) + " (Ø¨ØªÙˆÙ‚ÙŠØª Ø§Ù„ÙŠÙ…Ù†)</span></div>" +
        '<div style="height:8px;background:var(--line,#ddd);border-radius:6px;margin:8px 0"><i style="display:block;height:8px;border-radius:6px;background:#D4AF37;width:' + Math.round(n / 3 * 100) + '%"></i></div>' +
        T.map(function (x) {
          return '<div class="row" style="align-items:center;gap:10px;' + (x.done ? "opacity:.65" : "") + '"><div style="flex:1"><strong>' + x.icon + " " + x.t + '</strong><div class="muted" style="font-size:.88rem">' + esc(x.sub) + "</div></div>" +
            (x.done ? '<span class="badge ok">ØªÙ…Ù‘ âœ…</span>' + (ck[x.k] === true ? ' <button class="btn btn-ghost sm" data-dlu="' + x.k + '" type="button" title="Ø¥Ù„ØºØ§Ø¡ Ø§Ù„Ø¹Ù„Ø§Ù…Ø©">â†©</button>' : "") : '<a class="btn btn-ghost sm" href="' + x.link + '">' + x.lab + '</a> <button class="btn btn-primary sm" data-dl="' + x.k + '" type="button">Ø£Ù†Ø¬Ø²ØªÙÙ‡Ø§ âœ”</button>') + "</div>";
        }).join("") + (n === 3 ? '<p style="margin:8px 0 0">ðŸŽ‰ Ø£Ù†Ø¬Ø²ØªÙŽ ÙƒÙ„ Ù…Ù‡Ø§Ù… Ø§Ù„ÙŠÙˆÙ…. Ø£Ø­Ø³Ù†Øª!</p>' : "");
      host.insertAdjacentElement("afterend", c);
      c.querySelectorAll("[data-dl]").forEach(function (b) { b.onclick = async function () { b.disabled = true; var x = await KZ.sb.rpc("set_daily", { p_key: b.getAttribute("data-dl"), p_done: true }); if (x.error) { KZ.toast("ØªØ¹Ø°Ø± Ø§Ù„Ø­ÙØ¸.", true); b.disabled = false; return; } KZ.toast("Ø£Ø­Ø³Ù†Øª âœ…"); try { KZ.confetti && KZ.confetti(); } catch (e) {} KZ.dailyBox(true); }; });
      c.querySelectorAll("[data-dlu]").forEach(function (b) { b.onclick = async function () { await KZ.sb.rpc("set_daily", { p_key: b.getAttribute("data-dlu"), p_done: false }); KZ.dailyBox(true); }; });
    } catch (e) {}
  };
})();

// ----- floating timer FAB: countdown (single or multi-interval) + stopwatch -----
(function () {
  var KZ = window.KZ; if (!KZ) return;
  KZ.mountTimerButton = function () {
    if (document.getElementById("kzTimFab")) return;
    var b = document.createElement("button"); b.id = "kzTimFab"; b.type = "button";
    b.style.cssText = "position:fixed;z-index:900;width:44px;height:44px;font-size:20px;line-height:1;border:2px solid #D4AF37;background:#0B1F44;color:#F8F4E9;border-radius:50%;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center;padding:0;opacity:.92";
    b.setAttribute("aria-label", "Ø§Ù„Ù…Ø¤Ù‚Øª (Ø§Ø³Ø­Ø¨ Ù„ØªØ­Ø±ÙŠÙƒÙ‡)"); b.textContent = "â±";
    var panel = null, mode = "idle", sw = 0, cd = 0, cdMax = 0, tm = null, beepDone = false;
    var queue = [], queueIdx = 0;
    function fmt(s) { var m = Math.floor(s / 60), sec = s % 60; return String(m).padStart(2, "0") + ":" + String(sec).padStart(2, "0"); }
    function beep(freq) { try { var ac = new (window.AudioContext || window.webkitAudioContext)(); var osc = ac.createOscillator(); osc.connect(ac.destination); osc.frequency.value = freq || 880; osc.start(); setTimeout(function () { osc.stop(); ac.close(); }, 400); } catch (e) {} }
    function nextInterval() {
      queueIdx++;
      if (queueIdx < queue.length) { cd = cdMax = queue[queueIdx]; beepDone = false; }
      else { clearInterval(tm); tm = null; mode = "done-cd"; if (KZ.toast) KZ.toast("â± Ø§Ù†ØªÙ‡Øª Ø¬Ù…ÙŠØ¹ Ø§Ù„Ø£ÙˆÙ‚Ø§Øª!"); }
      draw();
    }
    function tick() {
      if (mode === "sw") { sw++; }
      else if (mode === "cd") {
        if (cd > 0) { cd--; }
        if (cd === 0 && !beepDone) {
          beepDone = true;
          if (queueIdx < queue.length - 1) {
            beep(880);
            setTimeout(nextInterval, 500);
          } else {
            beep(1100);
            clearInterval(tm); tm = null; mode = "done-cd";
            if (KZ.toast) KZ.toast("â± Ø§Ù†ØªÙ‡Øª Ø¬Ù…ÙŠØ¹ Ø§Ù„Ø£ÙˆÙ‚Ø§Øª!");
          }
        }
      }
      draw();
    }
    function draw() {
      if (!panel) return;
      var isActive = mode === "cd" || mode === "done-cd";
      var display = mode === "sw" ? fmt(sw) : (isActive ? fmt(cd) : "--:--");
      var pct = (isActive && cdMax > 0) ? Math.round((cdMax - cd) / cdMax * 100) : 0;
      var h = '<div style="display:flex;align-items:center;gap:6px;margin-bottom:8px"><strong style="flex:1">â± Ø§Ù„Ù…Ø¤Ù‚Øª</strong><button type="button" id="kzTimX" style="border:0;background:transparent;color:inherit;font-size:18px;cursor:pointer">âœ•</button></div>';
      if (isActive && queue.length > 1) h += '<div style="font-size:.78rem;text-align:center;color:rgba(255,255,255,.65);margin-bottom:2px">Ø§Ù„ÙˆÙ‚Øª ' + (queueIdx + 1) + ' Ù…Ù† ' + queue.length + ' &nbsp;â€”&nbsp; ' + queue.map(function (s) { return (s / 60 % 1 === 0 ? s / 60 : (s / 60).toFixed(1)); }).join(' + ') + ' Ø¯Ù‚ÙŠÙ‚Ø©</div>';
      h += '<div style="font-size:2.2rem;font-weight:800;text-align:center;letter-spacing:2px;margin:4px 0;font-family:monospace">' + display + '</div>';
      if (isActive && cdMax > 0) h += '<div style="height:6px;background:rgba(255,255,255,.18);border-radius:4px;margin:4px 0"><i style="display:block;height:6px;border-radius:4px;background:#D4AF37;width:' + pct + '%"></i></div>';
      h += '<div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center;margin-top:8px">';
      if (mode === "idle") {
        h += '<button type="button" class="btn btn-primary sm" id="kzTimCdStart">â± Ø¹Ø¯Ù‘ ØªÙ†Ø§Ø²Ù„ÙŠ</button>';
        h += '<button type="button" class="btn btn-ghost sm" id="kzTimSwStart">â–¶ Ø³Ø§Ø¹Ø© Ø¥ÙŠÙ‚Ø§Ù</button>';
      } else if (mode === "done-cd") {
        h += '<button type="button" class="btn danger sm" id="kzTimReset">â†º Ø¥Ø¹Ø§Ø¯Ø© ØªØ¹ÙŠÙŠÙ†</button>';
      } else {
        h += '<button type="button" class="btn btn-primary sm" id="kzTimPause">' + (tm ? "â¸ Ø¥ÙŠÙ‚Ø§Ù" : "â–¶ Ø§Ø³ØªÙ…Ø±Ø§Ø±") + '</button>';
        h += '<button type="button" class="btn danger sm" id="kzTimReset">â†º Ø¥Ø¹Ø§Ø¯Ø© ØªØ¹ÙŠÙŠÙ†</button>';
      }
      h += '</div>';
      panel.innerHTML = h;
      var q = function (id) { return panel.querySelector(id); };
      if (q("#kzTimX")) q("#kzTimX").onclick = function () { clearInterval(tm); tm = null; panel.style.display = "none"; };
      if (q("#kzTimCdStart")) q("#kzTimCdStart").onclick = function () {
        var inp = prompt("Ø£Ø¯Ø®Ù„ Ø§Ù„Ù…Ø¯Ø© Ø¨Ø§Ù„Ø¯Ù‚Ø§Ø¦Ù‚.\nÙ„Ø£ÙˆÙ‚Ø§Øª Ù…ØªØ¹Ø¯Ø¯Ø© Ø§ÙØµÙ„ Ø¨Ù€+ Ø£Ùˆ ÙØ§ØµÙ„Ø© (Ù…Ø«Ø§Ù„: 5+2+3+1):", "5");
        if (!inp) return;
        var parts = inp.split(/[+,ØŒ\s]+/).map(Number).filter(function (n) { return n > 0 && isFinite(n); });
        if (!parts.length) return;
        queue = parts.map(function (n) { return Math.round(n * 60); });
        queueIdx = 0; cd = cdMax = queue[0]; beepDone = false; mode = "cd";
        clearInterval(tm); tm = setInterval(tick, 1000); draw();
      };
      if (q("#kzTimSwStart")) q("#kzTimSwStart").onclick = function () { sw = 0; mode = "sw"; clearInterval(tm); tm = setInterval(tick, 1000); draw(); };
      if (q("#kzTimPause")) q("#kzTimPause").onclick = function () { if (tm) { clearInterval(tm); tm = null; } else { tm = setInterval(tick, 1000); } draw(); };
      if (q("#kzTimReset")) q("#kzTimReset").onclick = function () { clearInterval(tm); tm = null; sw = 0; cd = 0; cdMax = 0; queue = []; queueIdx = 0; beepDone = false; mode = "idle"; draw(); };
    }
    b.addEventListener("click", function () {
      if (!panel) {
        panel = document.createElement("div"); panel.id = "kzTimFabP";
        panel.style.cssText = "position:fixed;bottom:70px;inset-inline-end:16px;z-index:901;width:min(280px,calc(100vw - 32px));background:#0B1F44;color:#F8F4E9;border:2px solid #D4AF37;border-radius:14px;padding:12px;box-shadow:0 10px 36px rgba(0,0,0,.5);display:none;direction:rtl";
        document.body.appendChild(panel); draw();
      }
      if (panel.style.display === "none") {
        panel.style.display = "block"; draw();
        var r = b.getBoundingClientRect(), pw = panel.offsetWidth || 280, ph = panel.offsetHeight || 160;
        var px = Math.max(8, Math.min(innerWidth - pw - 8, r.left)), py = r.top > innerHeight / 2 ? r.top - ph - 8 : r.bottom + 8;
        panel.style.left = px + "px"; panel.style.top = Math.max(8, Math.min(innerHeight - ph - 8, py)) + "px"; panel.style.bottom = "auto"; panel.style.right = "auto";
      } else { panel.style.display = "none"; }
    });
    document.body.appendChild(b);
    KZ.dragFab(b, "kz-fab-timer", 60, function () { return Math.round(innerHeight * 0.42) + 104; });
  };
})();
