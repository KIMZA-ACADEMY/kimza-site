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
    if (!d) return "—";
    var x = new Date(d);
    var o = { year: "numeric", month: "2-digit", day: "2-digit" };
    if (withTime) { o.hour = "2-digit"; o.minute = "2-digit"; }
    return x.toLocaleString("en-GB", o);
  }
  function toast(msg, bad) {
    var el = document.createElement("div");
    el.className = "toast" + (bad ? " bad" : "");
    el.textContent = msg; el.setAttribute("role", "status");
    (document.fullscreenElement || document.body).appendChild(el);
    setTimeout(function () { el.remove(); }, 4500);
  }
  var ERR = {
    blocked: "لا يمكنك الحجز الآن: لديك إيقاف مؤقت عن الحجز لمدة أسبوع.",
    too_late: "لا يمكن الإلغاء قبل أقل من 24 ساعة من الموعد.",
    too_soon: "اختر موعداً بعد ساعتين على الأقل من الآن.",
    monthly_limit: "استخدمت حصتك الخاصة مع المعلم لهذا الشهر.",
    wrong_level: "هذه الجلسة لمستوى آخر.",
    unavailable: "هذه الجلسة غير متاحة الآن.",
    not_allowed: "ليس لديك صلاحية لهذا الإجراء.",
    bad_minutes: "اختر مدة 30 أو 45 أو 60 دقيقة."
  };
  function errMsg(e) {
    var m = (e && (e.message || e)) || "";
    for (var k in ERR) if (String(m).indexOf(k) >= 0) return ERR[k];
    return "حدث خطأ. حاول مرة أخرى.";
  }

  async function requireAuth(role) {
    var s = await sb.auth.getSession();
    var session = s.data.session;
    if (!session) { location.replace("login.html"); return null; }
    var p = await sb.from("profiles").select("*").eq("id", session.user.id).maybeSingle();
    if (!p.data) { await sb.auth.signOut(); location.replace("login.html"); return null; }
    var prof = p.data;
    if (prof.role === "teacher" && role !== "teacher" && KZ._asSwap) { try { var sw = await KZ._asSwap(prof); if (sw) prof = sw; } catch (e) {} }
    var pgName = (location.pathname.split("/").pop() || "").replace(".html", "");
    if (prof.role === "staff") {
      // assistant teacher: only the teacher panel, only while active
      var spr = await sb.from("staff_perms").select("*").eq("user_id", session.user.id).maybeSingle();
      KZ.staff = spr.data || { perms: [], levels: [], suspended: true };
      if (KZ.staff.suspended) { await sb.auth.signOut(); alert("تم إيقاف حسابك مؤقتاً من إدارة الأكاديمية. تواصل مع المدير."); location.replace("login.html"); return null; }
      if (pgName !== "admin" && pgName !== "login") { location.replace("admin.html"); return null; }
    } else if (role === "teacher" && prof.role !== "teacher") { location.replace("dashboard.html"); return null; }
    if (role === "student" && prof.role === "teacher") { location.replace("admin.html"); return null; }
    if (role === "student" && prof.role === "staff") { location.replace("admin.html"); return null; }
    if (prof.role === "student" && prof.status === "stopped") { await sb.auth.signOut(); alert("تم إيقاف حسابك. تقدّمك محفوظ بالكامل، وسيعيد المعلم تفعيل حسابك متى أردتَ العودة. تواصل مع المعلم."); location.replace("login.html"); return null; }
    KZ.profile = prof; KZ.user = KZ._as ? Object.assign({}, session.user, { id: prof.id }) : session.user;
    try { localStorage.setItem("kz-prof-lite", JSON.stringify({ id: prof.id, role: prof.role, level: prof.level, status: prof.status, full_name: prof.full_name, username: prof.username })); } catch (e) {}
    try { KZ.loadTheme(); } catch (e) {}
    KZ.features = {};
    try {
      var fr = await sb.from("site_features").select("key,enabled");
      (fr.data || []).forEach(function (f) { KZ.features[f.key] = f.enabled; });
      if (prof.role === "student") { var fo = await sb.from("feature_overrides").select("key,enabled").eq("user_id", prof.id); (fo.data || []).forEach(function (f) { KZ.features[f.key] = f.enabled; }); }
      // package (الباقة): sections switched on/off for every student of the package; off = shown with a lock
      KZ.pkgOff = {};
      if (prof.role === "student" && prof.package_id) { try { var pf = await sb.from("package_features").select("key,enabled").eq("package_id", prof.package_id); (pf.data || []).forEach(function (f) { KZ.features[f.key] = f.enabled; if (!f.enabled) KZ.pkgOff[f.key] = true; }); } catch (e) {}
        try { var fo2 = await sb.from("feature_overrides").select("key,enabled").eq("user_id", prof.id); (fo2.data || []).forEach(function (f) { KZ.features[f.key] = f.enabled; if (f.enabled) delete KZ.pkgOff[f.key]; }); } catch (e) {} }
      // a student still waiting for acceptance: everything is closed except messages, payment and the Quran page
      if (prof.role === "student" && prof.status === "pending") {
        var PEND_KEYS = ["review", "flashcards", "attendance", "speaking", "certificates", "lessons", "tests", "friends", "p_tasks", "skills", "p_skills", "exam_prep", "p_exams", "p_schedule", "p_live", "p_account", "p_community", "p_library", "p_brain", "p_speaklab"];
        PEND_KEYS.forEach(function (k) { KZ.features[k] = false; });
        ["p_messages", "p_payments", "p_quran"].forEach(function (k) { KZ.features[k] = true; });
        KZ.pendingOnly = true;
        try { var tgr = await sb.from("test_grants").select("test_id").eq("user_id", prof.id).limit(1); if (tgr.data && tgr.data.length) KZ.features.tests = true; } catch (e) {}
      }
    } catch (e) {}
    if (prof.role === "student") {
      var page = (location.pathname.split("/").pop() || "").replace(".html", "");
      var PAGE_FEATURE = { review: "review", flashcards: "flashcards", attendance: "attendance", speaking: "speaking", certificates: "certificates", lesson: "lessons", test: "tests", friends: "friends", tasks: "p_tasks", messages: "p_messages", skills: "p_skills", examprep: "exam_prep", exams: "p_exams", schedule: "p_schedule", live: "p_live", payments: "p_payments", account: "p_account", community: "p_community", quran: "p_quran", library: "p_library", brain: "p_brain", board: "p_board", speaklab: "p_speaklab" };
      if ((prof.username === "demo" || KZ._as) && KZ.demoSetup) await KZ.demoSetup();
      var key = !KZ.on("portal") ? "portal" : PAGE_FEATURE[page];
      if (key && KZ.demoBlur && KZ.demoBlur(key)) KZ.demoBlurOn();
      if (key && KZ.demoLocked && KZ.demoLocked(key)) { KZ.shell(""); var dp = document.getElementById("app"); if (dp) dp.innerHTML = KZ.demoLockHtml(); return null; }
      if (key && !KZ.on(key)) {
        shell("");
        var ap = document.getElementById("app");
        if (ap) ap.innerHTML = '<div class="tile" style="text-align:center;padding:36px"><div style="font-size:2.4rem">🔒</div><h2>' + (KZ.pendingOnly ? 'تُفتح هذه الميزة بعد قبولك وإتمام الدفع' : (KZ.pkgOff && KZ.pkgOff[key] ? 'هذه الميزة غير مشمولة في باقتك الحالية' : 'هذه الميزة متوقفة مؤقتاً')) + '</h2><p class="muted">' + (KZ.pendingOnly ? 'كل المميزات التي عليها 🔒 بانتظارك بعد الاشتراك. الآن يمكنك استخدام: الرئيسية، ورسائلي للتواصل مع المعلم، والدفع، والقرآن والأذكار.' : (KZ.pkgOff && KZ.pkgOff[key] ? '<span data-upk="' + key + '">تواصل مع المعلم إن رغبت بالترقية إلى باقة تشمل هذه الميزة.</span>' : 'سيعيد المعلم تشغيلها قريباً.')) + '</p>' + (key === "portal" ? "" : '<p><a class="btn btn-primary" href="dashboard.html">العودة للرئيسية</a></p>') + "</div>";
        return null;
      }
    }
    if (prof.role === "student") KZ.track();
    return prof;
  }

  function shell(active) {
    var prof = KZ.profile;
    var isT = prof && (prof.role === "teacher" || prof.role === "staff");
    var FOFF = { "review.html": "review", "flashcards.html": "flashcards", "attendance.html": "attendance", "speaking.html": "speaking", "certificates.html": "certificates", "tasks.html": "p_tasks", "messages.html": "p_messages", "skills.html": "p_skills", "examprep.html": "exam_prep", "exams.html": "p_exams", "friends.html": "friends", "schedule.html": "p_schedule", "live.html": "p_live", "payments.html": "p_payments", "account.html": "p_account", "community.html": "p_community", "quran.html": "p_quran", "library.html": "p_library", "brain.html": "p_brain", "board.html": "p_board" };
    var links = prof && prof.role === "staff" ? [["admin.html", "لوحة المعلم", "admin"]] : isT
      ? [["admin.html", "لوحة المعلم", "admin"], ["schedule.html", "مواعيد الحصص", "schedule"], ["live.html", "الحصص المباشرة", "live"], ["speaklab.html", "🎙 مختبر المحادثة", "speaklab"], ["account.html", "🔐 الأمان والأسماء", "account"], ["community.html", "المجتمع", "community"], ["quran.html", "📖 القرآن والأذكار", "quran"], ["library.html", "📚 المكتبة والنوادي", "library"], ["brain.html", "🧠 ألعاب الذهن", "brain"], ["board.html", "🏛 مجلس الإدارة", "board"], ["review.html", "🧑‍🏫 كلماتي (مراجعة المعلم)", "review"]]
      :[["dashboard.html", "الرئيسية", "home"], ["review.html", "المراجعة", "review"], ["flashcards.html", "البطاقات", "cards"], ["attendance.html", "الحضور", "att"], ["tasks.html", "مهامي", "tasks"], ["messages.html", "رسائلي", "messages"], ["skills.html", "الكتابة والمحادثة", "skills"], ["examprep.html", "IELTS / TOEFL", "examprep"], ["exams.html", "الامتحانات", "exams"], ["friends.html", "أصدقائي", "friends"], ["speaking.html", "المحادثة", "speak"], ["certificates.html", "الشهادات", "cert"], ["schedule.html", "مواعيد الحصص", "schedule"], ["live.html", "الحصص المباشرة", "live"], ["speaklab.html", "🎙 مختبر المحادثة", "speaklab"], ["payments.html", "الدفع", "payments"], ["account.html", "حسابي", "account"], ["community.html", "المجتمع", "community"], ["quran.html", "📖 القرآن والأذكار", "quran"], ["library.html", "📚 المكتبة والنوادي", "library"], ["brain.html", "🧠 ألعاب الذهن", "brain"], ["board.html", "🏛 مجلس الإدارة", "board"]].filter(function (l) { return KZ.pendingOnly || !FOFF[l[0]] || KZ.on(FOFF[l[0]]); });
    // the Speaking Lab link exists only for the teacher and the students he allowed
    if (!isT) links = links.filter(function (l) { return l[0] !== "speaklab.html" || (KZ.features && KZ.features.p_speaklab === true); });
    var h = '<div class="wrap"><a href="' + (isT ? "admin.html" : "dashboard.html") + '"><img src="kimza-logo-gold.png" alt="KIMZA Academy"></a>' + '' +
      '<nav class="links" aria-label="Main">' + links.map(function (l) { return '<a href="' + l[0] + '"' + (l[2] === active ? ' aria-current="page"' : "") + ">" + l[1] + ((KZ.pendingOnly || (KZ.pkgOff && KZ.pkgOff[FOFF[l[0]]])) && FOFF[l[0]] && !KZ.on(FOFF[l[0]]) ? " 🔒" : "") + "</a>"; }).join("") +
      '<button class="btn btn-ghost sm" id="lookBtn" type="button" title="مظهري" aria-label="مظهري" style="color:var(--cream)">🎨</button>' + '<span class="who">' + esc(prof ? prof.full_name : "") + '</span><button class="btn btn-ghost sm" id="logoutBtn" type="button" style="color:var(--cream)">خروج</button></nav></div>';
    var el = document.getElementById("appHeader");
    if (el) el.innerHTML = h;
    if (isT && el) { try {
      var PK = "kz-priv-set", DEF = ["account.html", "who"];
      function pset() { try { var v = JSON.parse(localStorage.getItem(PK)); if (Array.isArray(v)) return v; } catch (e) {} return DEF.slice(); }
      el.querySelectorAll("nav.links a").forEach(function (a) { a.setAttribute("data-pk", a.getAttribute("href")); });
      var lk = el.querySelector("#lookBtn"), wh = el.querySelector(".who"), lo = el.querySelector("#logoutBtn");
      if (lk) lk.setAttribute("data-pk", "look"); if (wh) wh.setAttribute("data-pk", "who"); if (lo) lo.setAttribute("data-pk", "logout");
      var pv = document.getElementById("kzPrivCss") || document.createElement("style"); pv.id = "kzPrivCss"; document.head.appendChild(pv);
      function papply() { pv.textContent = pset().map(function (k) { return 'body:not(.kz-priv-show) #appHeader [data-pk="' + k.replace(/"/g, "") + '"]'; }).join(",") + "{display:none!important}#kzPriv,#kzPrivSet{opacity:.6;padding:2px 8px}"; }
      papply();
      var pb = document.createElement("button"); pb.type = "button"; pb.id = "kzPriv"; pb.className = "btn btn-ghost sm"; pb.style.color = "var(--cream)"; pb.title = "إظهار / إخفاء العناصر التي اخترتها"; pb.textContent = "•";
      var pg = document.createElement("button"); pg.type = "button"; pg.id = "kzPrivSet"; pg.className = "btn btn-ghost sm"; pg.style.color = "var(--cream)"; pg.title = "اختر ما يُخفى"; pg.textContent = "⚙";
      var nv = el.querySelector("nav.links"); if (nv) { nv.insertBefore(pb, nv.firstChild); nv.insertBefore(pg, pb.nextSibling); }
      function pshow(on) { document.body.classList.toggle("kz-priv-show", on); pg.style.display = on ? "" : "none"; try { sessionStorage.setItem("kz-priv", on ? "1" : "0"); } catch (e) {} }
      pshow(sessionStorage.getItem("kz-priv") === "1");
      pb.addEventListener("click", function () { pshow(!document.body.classList.contains("kz-priv-show")); });
      pg.addEventListener("click", function () {
        var old = document.getElementById("kzPrivDlg"); if (old) { old.remove(); return; }
        var cur = pset(), items = [];
        el.querySelectorAll("[data-pk]").forEach(function (n) { items.push([n.getAttribute("data-pk"), (n.id === "lookBtn" ? "🎨 مظهري" : n.id === "logoutBtn" ? "زر الخروج" : n.classList.contains("who") ? "اسمك (الأستاذ)" : n.textContent.replace(/\d+$/, "").trim())]); });
        var d = document.createElement("div"); d.id = "kzPrivDlg"; d.setAttribute("role", "dialog"); d.dir = "rtl";
        d.style.cssText = "position:fixed;z-index:100003;top:62px;left:12px;width:min(320px,calc(100vw - 24px));max-height:78vh;overflow:auto;background:var(--surface,#fff);color:var(--text,#111);border:2px solid #D4AF37;border-radius:14px;box-shadow:0 12px 36px rgba(0,0,0,.4);padding:12px";
        d.innerHTML = '<strong>اختر ما يُخفى بالنقطة •</strong><p class="muted" style="margin:4px 0 8px;font-size:.85rem">العناصر المحدّدة تختفي من أعلى الصفحة، وتظهر لما تضغط النقطة.</p>' + items.map(function (it) { return '<label style="display:flex;gap:8px;align-items:center;padding:4px 0"><input type="checkbox" data-k="' + it[0].replace(/"/g, "") + '"' + (cur.indexOf(it[0]) >= 0 ? " checked" : "") + '> ' + it[1].replace(/</g, "") + "</label>"; }).join("") + '<div style="margin-top:8px;display:flex;gap:6px"><button type="button" class="btn btn-ghost sm" id="kzPrivAll">إخفاء الكل</button><button type="button" class="btn btn-ghost sm" id="kzPrivNone">إظهار الكل</button><button type="button" class="btn btn-primary sm" id="kzPrivOk">تم</button></div>';
        document.body.appendChild(d);
        function save() { var v = []; d.querySelectorAll("[data-k]").forEach(function (i) { if (i.checked) v.push(i.getAttribute("data-k")); }); try { localStorage.setItem(PK, JSON.stringify(v)); } catch (e) {} papply(); }
        d.addEventListener("change", save);
        d.querySelector("#kzPrivAll").onclick = function () { d.querySelectorAll("[data-k]").forEach(function (i) { i.checked = true; }); save(); };
        d.querySelector("#kzPrivNone").onclick = function () { d.querySelectorAll("[data-k]").forEach(function (i) { i.checked = false; }); save(); };
        d.querySelector("#kzPrivOk").onclick = function () { d.remove(); };
      });
    } catch (e) {} }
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
  KZ.loadScript = function (src) {
    return new Promise(function (ok, bad) {
      if (document.querySelector('script[data-src="' + src + '"]')) return ok();
      var s = document.createElement("script"); s.src = src; s.setAttribute("data-src", src); s.onload = function () { ok(); }; s.onerror = function () { bad(new Error("load " + src)); }; document.head.appendChild(s);
    });
  };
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
    if (!chk.data) throw new Error("لا يوجد درس بهذا الرقم: " + lessonId);
    var path = lessonId + "/" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7) + "." + (ext || "bin");
    var up = await sb.storage.from("lesson-files").upload(path, blob, { contentType: blob.type || "application/octet-stream" });
    if (up.error) throw new Error(up.error.message);
    var ins = await sb.from("lesson_files").insert({ lesson_id: lessonId, title: title, path: path, mime: blob.type || null, size: blob.size, is_open: true, downloadable: false, sort: 900 });
    if (ins.error) throw new Error(ins.error.message);
  };
  KZ.openBoard = async function () {
    try { await KZ.loadBoard(); } catch (e) { toast("تعذر تحميل السبورة.", true); return; }
    var ov = document.getElementById("kzbOv");
    if (!ov) {
      var G = { x: 0, y: 0, w: 0, h: 0, max: false, min: false };
      try { G = Object.assign(G, JSON.parse(localStorage.getItem("kzb-win") || "{}")); } catch (e) {}
      var vw = window.innerWidth, vh = window.innerHeight;
      if (!G.w || G.w < 280) { G.w = Math.min(760, vw - 24); G.h = Math.min(520, vh - 80); G.x = Math.max(8, vw - G.w - 16); G.y = Math.max(8, vh - G.h - 72); }
      ov = document.createElement("div"); ov.id = "kzbOv";
      ov.style.cssText = "position:fixed;z-index:9998;background:#0B1F44;display:none;flex-direction:column;border:2px solid #D4AF37;border-radius:14px;box-shadow:0 14px 50px rgba(0,0,0,.55);overflow:hidden;direction:rtl";
      var bs = "font:inherit;border:1px solid #D4AF37;background:transparent;color:#F8F4E9;border-radius:9px;padding:4px 10px;cursor:pointer;min-height:32px";
      ov.innerHTML = '<div id="kzbHd" style="display:flex;align-items:center;gap:6px;padding:5px 10px;color:#F8F4E9;font-weight:700;cursor:move;touch-action:none;user-select:none;-webkit-user-select:none"><span style="flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">🧑‍🏫 سبورتي ⠿ اسحب من هنا</span><button type="button" id="kzbMin" title="تصغير إلى شريط" style="' + bs + '">—</button><button type="button" id="kzbMax" title="تكبير / استرجاع الحجم" style="' + bs + '">▢</button><button type="button" id="kzbFs" title="ملء الشاشة بالكامل" style="' + bs + '">⛶</button><button type="button" id="kzbClose" title="إغلاق (تبقى محفوظة)" style="font:inherit;border:0;background:#D4AF37;color:#0B1F44;border-radius:9px;padding:4px 12px;cursor:pointer;font-weight:700;min-height:32px">✕</button></div><div id="kzbHost" style="flex:1;min-height:0;position:relative"></div>';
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
    var sx = 0, sy = 0, ox = 0, oy = 0, moved = false, down = false, tol = 6;
    b.style.touchAction = "none";
    b.addEventListener("pointerdown", function (e) { down = true; moved = false; tol = e.pointerType === "mouse" ? 6 : 14; sx = e.clientX; sy = e.clientY; ox = b.offsetLeft; oy = b.offsetTop; try { b.setPointerCapture(e.pointerId); } catch (x) {} });
    b.addEventListener("pointermove", function (e) { if (!down) return; var dx = e.clientX - sx, dy = e.clientY - sy; if (!moved && Math.hypot(dx, dy) < tol) return; moved = true; place(ox + dx, oy + dy); });
    // a finger/stylus tap opens the button itself: some phones and the Android app never send "click" after a touch on a draggable button
    b.addEventListener("pointerup", function (e) {
      var was = down; down = false;
      if (moved) { try { localStorage.setItem(key, JSON.stringify({ x: b.offsetLeft, y: b.offsetTop })); } catch (x) {} return; }
      if (was && e.pointerType !== "mouse") { b._kzTap = Date.now(); b.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true })); }
    });
    b.addEventListener("pointercancel", function () { down = false; });
    b.addEventListener("click", function (e) {
      if (moved) { e.stopImmediatePropagation(); e.preventDefault(); moved = false; return; }
      if (e.isTrusted && b._kzTap && Date.now() - b._kzTap < 800) { e.stopImmediatePropagation(); e.preventDefault(); } // the phone's own late click after our tap
    }, true);
    // on short screens the starting places can collide: a button you never moved steps sideways until it is free
    function free() {
      try { if (localStorage.getItem(key)) return; } catch (e) {}
      for (var i = 0; i < 5; i++) {
        var hit = [].some.call(document.querySelectorAll('[id^="kz"][id$="Fab"],#kzBell,#kzTodo,#kzPen'), function (o) { return o !== b && o.offsetWidth && Math.abs(o.offsetLeft - b.offsetLeft) < 42 && Math.abs(o.offsetTop - b.offsetTop) < 42; });
        if (!hit) return; place(b.offsetLeft + 52, b.offsetTop);
      }
    }
    setTimeout(free, 1200);
    addEventListener("resize", function () { place(b.offsetLeft, b.offsetTop); setTimeout(free, 80); });
  };
  KZ.mountRecorderButton = function () {
    if (document.getElementById("kzrFab")) return;
    var b = document.createElement("button"); b.id = "kzrFab"; b.type = "button"; b.title = "سجّل صوتك واسمعه";
    b.style.cssText = "position:fixed;z-index:900;width:44px;height:44px;font-size:20px;line-height:1;border:2px solid #D4AF37;background:#0B1F44;color:#F8F4E9;border-radius:50%;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center;padding:0;opacity:.92";
    b.setAttribute("aria-label", "سجّل صوتك (اسحب الزر لتحريكه)"); b.title = "سجّل صوتك (اسحب الزر لتحريكه)";
    b.textContent = "🎙";
    var panel = null, mr = null, chunks = [], stream = null, url = null, t0 = 0, tm = null, mime = "";
    function cleanup() { if (url) { URL.revokeObjectURL(url); url = null; } chunks = []; }
    function stopStream() { if (stream) { stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; } if (tm) { clearInterval(tm); tm = null; } }
    function draw(state) {
      if (!panel) return;
      var h = '<div style="display:flex;align-items:center;gap:6px;margin-bottom:6px"><strong style="flex:1">🎙 سجّل صوتك</strong><button type="button" id="kzrX" style="border:0;background:transparent;color:inherit;font-size:18px;cursor:pointer">✕</button></div>';
      if (state === "idle") h += '<p style="margin:0 0 8px;font-size:13px;opacity:.85">اقرأ الكلمات أو القصة بصوت عالٍ ثم اسمع نفسك. التسجيل <b>مؤقت على جهازك فقط</b> ولا يسمعه أحد، ولا المعلم.</p><button type="button" class="btn btn-primary" id="kzrGo">⏺ ابدأ التسجيل</button>';
      else if (state === "rec") h += '<p style="margin:0 0 8px">⏺ جارٍ التسجيل... <b id="kzrT">0:00</b></p><button type="button" class="btn btn-primary" id="kzrStop">⏹ إيقاف</button>';
      else if (state === "done") h += '<audio controls src="' + url + '" style="width:100%"></audio><div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap"><button type="button" class="btn btn-primary sm" id="kzrSave">💾 حفظ على جهازي</button><button type="button" class="btn danger sm" id="kzrDel">🗑 حذف</button><button type="button" class="btn btn-ghost sm" id="kzrAgain">⏺ تسجيل جديد</button></div><p style="margin:8px 0 0;font-size:12px;opacity:.8">إن لم تحفظه سيُحذف عند إغلاق الصفحة.</p>';
      else h += '<p style="margin:0;color:#ffb4b4">' + state + "</p>";
      panel.innerHTML = h;
      var q = function (id) { return panel.querySelector(id); };
      if (q("#kzrX")) q("#kzrX").onclick = function () { if (mr && mr.state === "recording") { try { mr.stop(); } catch (e) {} } stopStream(); panel.style.display = "none"; };
      if (q("#kzrGo")) q("#kzrGo").onclick = start;
      if (q("#kzrStop")) q("#kzrStop").onclick = function () { try { mr.stop(); } catch (e) {} };
      if (q("#kzrSave")) q("#kzrSave").onclick = function () { var ext = /mp4/.test(mime) ? "m4a" : /ogg/.test(mime) ? "ogg" : "webm"; var nm = prompt("اسم التسجيل:", "تسجيلي"); if (nm === null) return; var a2 = document.createElement("a"); a2.href = url; a2.download = (nm.trim() || "تسجيلي") + "." + ext; document.body.appendChild(a2); a2.click(); a2.remove(); };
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
      } catch (e) { stopStream(); draw("تعذر الوصول إلى الميكروفون. اسمح للمتصفح باستخدامه ثم أعد المحاولة."); }
    }
    b.addEventListener("click", function () {
      if (!panel) { panel = document.createElement("div"); panel.id = "kzrP"; panel.style.cssText = "position:fixed;bottom:70px;inset-inline-start:16px;z-index:901;width:min(320px,calc(100vw - 32px));background:#0B1F44;color:#F8F4E9;border:2px solid #D4AF37;border-radius:14px;padding:12px;box-shadow:0 10px 36px rgba(0,0,0,.5);display:none"; document.body.appendChild(panel); draw("idle"); }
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
    var b = document.createElement("button"); b.id = "kzbFab"; b.type = "button"; b.title = "افتح سبورتي للكتابة والتدرب";
    b.style.cssText = "position:fixed;z-index:900;width:44px;height:44px;font-size:20px;line-height:1;border:2px solid #D4AF37;background:#0B1F44;color:#F8F4E9;border-radius:50%;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center;padding:0;opacity:.92";
    b.setAttribute("aria-label", "السبورة (اسحب الزر لتحريكه)"); b.title = "السبورة (اسحب الزر لتحريكه)";
    b.textContent = "🧑‍🏫"; b.addEventListener("click", KZ.openBoard); document.body.appendChild(b);
    KZ.dragFab(b, "kz-fab-board", 8, function () { return Math.round(innerHeight * 0.42); });
  };
  // ----- fullscreen: move fixed FABs into the fullscreen element so they remain visible -----
  // the sound board inside class pages (same origin, same storage) starts closed; 🎛️ opens it
  try { if (localStorage.getItem("kz_board") === null) localStorage.setItem("kz_board", "off"); } catch (e) {}
  // ----- WhatsApp-style reply: swipe a message (either direction) or tap the arrow to reply to it -----
  KZ.quote = function (m) {
    if (!m) return "";
    var t = String(m.body || "").replace(/\s+/g, " "); if (t.length > 90) t = t.slice(0, 90) + "…";
    return '<div style="border-inline-start:4px solid #D4AF37;background:rgba(0,0,0,.06);border-radius:8px;padding:4px 8px;margin:4px 0;font-size:.85rem;opacity:.9">↩ ' + KZ.esc(t) + "</div>";
  };
  KZ.replyBtn = function (id) { return ' <button type="button" data-rpl="' + id + '" title="رد على هذه الرسالة" aria-label="رد" style="border:0;background:none;cursor:pointer;font-size:1rem;padding:0 4px;opacity:.7">↩</button>'; };
  // box = the scroll container (stays in the page), input = the textarea, byId(id) -> message row
  KZ.chatReply = function (box, input, byId) {
    var st = { id: null }, bar = null;
    function show(id) {
      var m = byId(id); if (!m) return; st.id = id;
      if (!bar) { bar = document.createElement("div"); bar.style.cssText = "display:flex;align-items:center;gap:8px;border-inline-start:4px solid #D4AF37;background:rgba(212,175,55,.14);border-radius:8px;padding:6px 10px;margin-bottom:6px;font-size:.9rem"; input.parentNode.insertBefore(bar, input.previousElementSibling && input.previousElementSibling.tagName === "LABEL" ? input.previousElementSibling : input); }
      var t = String(m.body || "").replace(/\s+/g, " "); if (t.length > 80) t = t.slice(0, 80) + "…";
      bar.innerHTML = '<span style="flex:1">↩ ردّاً على: ' + KZ.esc(t) + '</span><button type="button" style="border:0;background:none;cursor:pointer;font-size:1.1rem" aria-label="إلغاء الرد">✕</button>';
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
  function nrm(t) { return String(t || "").toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 1632); }); }
  KZ.enhanceSelects = function (root) {
    if (!(KZ.profile && (KZ.profile.role === "teacher" || KZ.profile.role === "staff"))) return;
    (root || document).querySelectorAll("select").forEach(function (sel) {
      if (sel.dataset.kzs || sel.hasAttribute("data-nosearch") || sel.options.length < 8 || !sel.parentNode) return;
      sel.dataset.kzs = "1";
      // the search box and its list live together in one wrapper, so they can never drift apart
      var wrap = document.createElement("div"); wrap.className = "kzs-wrap"; wrap.style.cssText = "display:block;width:100%";
      sel.parentNode.insertBefore(wrap, sel);
      var inp = document.createElement("input"); inp.type = "search"; inp.placeholder = "🔎 ابحث في هذه القائمة…"; inp.setAttribute("aria-label", "بحث في القائمة");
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
      var inp = document.createElement("input"); inp.type = "search"; inp.placeholder = "🔎 ابحث في القائمة التي تحته…"; inp.setAttribute("aria-label", "بحث في القائمة");
      inp.style.cssText = "display:block;width:100%;box-sizing:border-box;margin:6px 0 4px;grid-column:1/-1;flex:0 0 100%"; inp.dataset.kzl = "1"; inp._host = c.el;
      holder.insertBefore(inp, host);
      var cnt = document.createElement("div"); cnt.className = "muted"; cnt.style.cssText = "margin:0 0 8px;font-size:.85rem;grid-column:1/-1;flex:0 0 100%"; inp.after(cnt); inp._cnt = cnt;
      inp.addEventListener("input", function () {
        // the rows are read again at every keystroke, so a list the page redrew is still searched
        var items = Array.prototype.filter.call(c.el.children, function (k) { return k.nodeType === 1 && k.tagName + "." + (k.className || "").toString().split(" ")[0] === c.sig; });
        var q = nrm(inp.value.trim()), words = q ? q.split(/\s+/) : [], shown = 0;
        items.forEach(function (it) { var ok = !words.length || words.every(function (w) { return nrm(it.textContent).indexOf(w) >= 0; }); it.style.display = ok ? "" : "none"; if (ok) shown++; });
        cnt.textContent = words.length ? shown + " من " + items.length : "";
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
    b.setAttribute("aria-label", "الإشعارات (اسحب الزر لتحريكه)"); b.title = "الإشعارات (اسحب الزر لتحريكه)";
    b.innerHTML = '🔔<span id="kzBellN" style="position:absolute;top:-6px;right:-6px;min-width:20px;height:20px;border-radius:10px;background:#c62828;color:#fff;font:700 12px/20px sans-serif;text-align:center;padding:0 5px;display:none"></span>';
    document.body.appendChild(b);
    KZ.dragFab(b, "kz-fab-bell", 8, function () { return Math.round(innerHeight * 0.42) - 52; });
    var sb = KZ.sb, uid = KZ.user ? KZ.user.id : "", isT = KZ.profile && (KZ.profile.role === "teacher" || KZ.profile.role === "staff"), items = [], panel = null;
    var seenKey = "kz-ann-seen-" + uid;
    function roomName(r) { return r === "all" ? "المجتمع العام" : /^L:/.test(r) ? "مجتمع " + r.slice(2) : /^G:/.test(r) ? "مجموعة دراسة" : r; }
    function seen() { try { return localStorage.getItem(seenKey) || ""; } catch (e) { return ""; } }
    async function load() {
      var out = [], r = {};
      try { r = (await sb.rpc("my_notifications")).data || {}; } catch (e) {}
      var dis = {}; try { dis = JSON.parse(localStorage.getItem("kz-bell-dis-" + uid) || "{}"); } catch (e) {}
      function add(n, icon, text, href) { n = Number(n) || 0; var k = href; if (n <= (dis[k] || 0)) { if (n < (dis[k] || 0)) { dis[k] = n; } n = 0; } else { n = n - (dis[k] || 0); } if (n > 0) out.push({ n: n, icon: icon, text: text + (n > 1 ? " (" + n + ")" : ""), href: href, key: href }); }
      if (isT) {
        add(r.student_msgs, "✉️", "رسائل جديدة من الطلاب", "admin.html#messages"); add(r.name_req, "✏️", "طلبات تغيير اسم", "account.html"); add(r.pay_req, "💳", "إيصالات وطلبات دفع", "admin.html#payments"); add(r.up_req, "🚀", "طلاب وافقوا على اختبارات الترقية", "admin.html#upgrades"); add(r.events, "🔑", "طلاب غيّروا كلمة المرور", "admin.html#events");
        if (KZ.profile.role === "teacher") { try { var fu = (await sb.rpc("teacher_followups")).data || [], fus = {}; fu.forEach(function (x) { if (x.sev >= 2) fus[x.user_id] = 1; }); add(Object.keys(fus).length, "📡", "طلاب يحتاجون متابعة", "admin.html#followup"); } catch (e) {} try { var pb = await sb.from("speaking_bookings").select("id", { count: "exact", head: true }).eq("status", "pending"); add(pb.count, "📅", "طلبات حجز حصص محادثة", "admin.html#bookings"); var po = await sb.from("testimonials").select("id", { count: "exact", head: true }).eq("status", "pending"); add(po.count, "💬", "آراء طلاب بانتظار الموافقة", "admin.html#opinions"); } catch (e) {} }
      } else {
        add(r.teacher_msgs, "✉️", "رسالة جديدة من معلمك", "messages.html"); add(r.fr_req, "🤝", "طلب صداقة جديد", "friends.html"); add(r.fr_msgs, "💬", "رسالة جديدة من صديق", "friends.html");
        try {
          var an = (await sb.from("announcements").select("id,title,created_at").order("created_at", { ascending: false }).limit(6)).data || [], sn = seen(), cut = sn || new Date(Date.now() - 7 * 864e5).toISOString();
          an.filter(function (a) { return a.created_at > cut; }).forEach(function (a) { out.push({ n: 1, icon: "📢", text: "إعلان من المعلم: " + a.title, href: "dashboard.html" }); });
        } catch (e) {}
        try {
          var lv = (await sb.from("live_sessions").select("id,title,starts_at,duration_min").eq("cancelled", false).gte("starts_at", new Date(Date.now() - 60 * 60000).toISOString()).lte("starts_at", new Date(Date.now() + 60 * 60000).toISOString()).limit(5)).data || [];
          lv.forEach(function (x) { var st = new Date(x.starts_at).getTime(), en = st + x.duration_min * 60000, now = Date.now(); if (now > en) return; out.push({ n: 1, icon: "🎥", text: now >= st ? "حصة مباشرة الآن: " + x.title : "حصة مباشرة بعد " + Math.max(1, Math.ceil((st - now) / 60000)) + " دقيقة: " + x.title, href: "live.html" }); });
        } catch (e) {}
        try {
          var pl = (await sb.from("vote_polls").select("id,title,closes_at").eq("status", "open").limit(5)).data || [];
          for (var i = 0; i < pl.length; i++) { if (pl[i].closes_at && new Date(pl[i].closes_at) < new Date()) continue; var mv = await sb.from("votes").select("slot_id", { count: "exact", head: true }).eq("poll_id", pl[i].id).eq("user_id", uid); if (!(mv.count > 0)) out.push({ n: 1, icon: "🗳️", text: "تصويت متاح: " + pl[i].title, href: "schedule.html" }); }
        } catch (e) {}
        try {
          var dt = (await sb.from("dtasks").select("id,title,kind").order("created_at", { ascending: false }).limit(20)).data || [], dn = {}; ((await sb.from("dtask_done").select("task_id").eq("user_id", uid)).data || []).forEach(function (x) { dn[x.task_id] = 1; });
          var pend = dt.filter(function (t) { return !dn[t.id]; }); if (pend.length) out.push({ n: pend.length, icon: "✅", text: "مهام جديدة لك" + (pend.length > 1 ? " (" + pend.length + ")" : ""), href: "dashboard.html" });
        } catch (e) {}
      }
      try { if (KZ.profile.role === "student") { var svs = (await sb.from("surveys").select("id,title").eq("closed", false)).data || [], dn = ((await sb.from("survey_answers").select("survey_id").eq("user_id", uid)).data || []).map(function (x) { return x.survey_id; }); svs.filter(function (x) { return dn.indexOf(x.id) < 0; }).forEach(function (x) { out.push({ n: 1, icon: "📋", text: "استبيان بانتظارك: " + x.title, href: "dashboard.html?survey=" + x.id }); }); } } catch (e) {}
      try { var ru = (await sb.rpc("room_unread")).data || []; ru.forEach(function (x) { add(x.n, "💬", "رسائل جديدة في " + roomName(x.room), "community.html#room=" + encodeURIComponent(x.room)); }); } catch (e) {}
      try { localStorage.setItem("kz-bell-dis-" + uid, JSON.stringify(dis)); } catch (e) {}
      KZ._bellRaw = r;
      items = out;
      var total = out.reduce(function (s, x) { return s + x.n; }, 0), nb = document.getElementById("kzBellN");
      if (nb) { nb.textContent = total > 99 ? "99+" : total; nb.style.display = total ? "block" : "none"; }
      if (panel) draw();
    }
    function draw() {
      var canPush = "Notification" in window && Notification.permission === "default";
      panel.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><strong>🔔 الإشعارات</strong><button type="button" data-x style="border:0;background:none;font-size:20px;cursor:pointer;color:inherit">✕</button></div>' +
        (items.length ? items.map(function (x, i) { return '<div style="display:flex;gap:4px;align-items:center;margin-bottom:6px"><a href="' + x.href + '" data-i="' + i + '" style="flex:1;display:flex;gap:8px;align-items:center;padding:10px;border-radius:10px;background:rgba(212,175,55,.14);color:inherit;text-decoration:none"><span style="font-size:1.2rem">' + x.icon + '</span><span>' + KZ.esc(x.text) + "</span></a>" + '<button type="button" data-d="' + i + '" title="إخفاء هذا الإشعار" aria-label="إخفاء هذا الإشعار" style="border:0;background:none;cursor:pointer;color:inherit;font-size:18px;padding:6px;opacity:.7">✕</button>' + "</div>"; }).join("") : '<p style="margin:8px 0;opacity:.75">لا توجد إشعارات جديدة 🎉</p>') +
        (canPush ? '<button type="button" data-push style="margin-top:6px;width:100%;padding:9px;border-radius:10px;border:1px solid #D4AF37;background:none;color:inherit;cursor:pointer">🔔 فعّل تنبيهات الجهاز (تصلك حتى والتطبيق مغلق)</button>' : "") +
        ("Notification" in window && Notification.permission === "granted" ? '<button type="button" data-ptest style="margin-top:6px;width:100%;padding:9px;border-radius:10px;border:1px solid #D4AF37;background:none;color:inherit;cursor:pointer">📲 أرسل لي إشعاراً تجريبياً</button>' : "") +
        ("Notification" in window && Notification.permission === "denied" ? '<div style="margin-top:8px;font-size:.85rem;opacity:.85;line-height:1.6">🔕 التنبيهات مقفلة على هذا الجهاز. لتفعيلها: ' + KZ.esc(KZ.pushHelp()) + "</div>" : "");
      panel.querySelector("[data-x]").onclick = function () { panel.remove(); panel = null; };
      panel.querySelectorAll("[data-i]").forEach(function (a) { a.addEventListener("click", function () { try { localStorage.setItem(seenKey, new Date().toISOString()); } catch (e) {} }); });
      panel.querySelectorAll("[data-d]").forEach(function (d) { d.addEventListener("click", function () {
        var it = items[Number(d.getAttribute("data-d"))], raw = it.n + ((function () { try { return JSON.parse(localStorage.getItem("kz-bell-dis-" + uid) || "{}")[it.key] || 0; } catch (e) { return 0; } })());
        try { var m = JSON.parse(localStorage.getItem("kz-bell-dis-" + uid) || "{}"); m[it.key] = raw; localStorage.setItem("kz-bell-dis-" + uid, JSON.stringify(m)); } catch (e) {}
        load(); }); });
      var pb = panel.querySelector("[data-push]");
      if (pb) pb.onclick = async function () { await KZ.pushEnable(); draw(); };
      var pt = panel.querySelector("[data-ptest]");
      if (pt) pt.onclick = async function () { await KZ.pushSubscribe(true); KZ.pushTest(); };
    }
    b.addEventListener("click", function () {
      if (panel) { panel.remove(); panel = null; return; }
      panel = document.createElement("div"); panel.id = "kzBellP"; panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", "الإشعارات");
      var x = Math.min(Math.max(8, b.offsetLeft), innerWidth - 300), y = Math.min(b.offsetTop + 52, innerHeight - 260);
      panel.style.cssText = "position:fixed;z-index:950;left:" + x + "px;top:" + Math.max(8, y) + "px;width:290px;max-width:calc(100vw - 16px);max-height:70vh;overflow:auto;background:var(--surface,#fff);color:var(--text,#111);border:2px solid #D4AF37;border-radius:14px;padding:12px;box-shadow:0 10px 30px rgba(0,0,0,.35)";
      document.body.appendChild(panel); draw(); load();
    });
    load(); setInterval(function () { if (document.visibilityState === "visible") load(); }, 90000);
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
    return { completion: "شهادة إتمام مستوى", participation: "شهادة مشاركة", excellence: "شهادة تفوّق", attendance: "شهادة حضور" }[k] || "";
  };
  KZ.certHtml = function (c, verifyUrl) {
    var LV = { A1: "Beginner", A2: "Elementary", B1: "Intermediate", B2: "Upper-Intermediate", C1: "Advanced" };
    var DEF = { completion: "has successfully completed the English course level", participation: "has actively participated in English classes at KIMZA Academy", excellence: "has shown outstanding performance and dedication to learning English", attendance: "has attended English classes at KIMZA Academy" };
    var isAr = function (t) { return /[؀-߿]/.test(t || ""); };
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
      '<div class="c-meta">' + (c.level ? '<span class="c-level">' + esc(c.level) + " · " + esc(LV[c.level] || "") + "</span>" : "") + "</div>" +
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
    ["الملكي (الأصلي)", "#0B1F44", "#D4AF37", "#F8F4E9", "#FFFDF7", "#0B1F44", "#7A0F2D", "#475569", "#E7E7EA"],
    ["زمردي", "#0F3D3A", "#E0B84C", "#F1F6F2", "#FBFEFB", "#0F2B29", "#0F6B5E", "#4A6360", "#DCE6E2"],
    ["غابة", "#1B4332", "#F4A261", "#F0F7EE", "#FBFFFA", "#14301F", "#2D6A4F", "#4F6B5A", "#D8E8D5"],
    ["محيطي", "#0B3C5D", "#F2A541", "#EEF5FA", "#FBFDFF", "#0B2A3F", "#1766A6", "#4B6478", "#D9E5EE"],
    ["سماوي", "#12457A", "#F7B32B", "#EFF6FD", "#FCFEFF", "#0E2F52", "#1D78C9", "#4C6580", "#D6E6F5"],
    ["فيروزي", "#0B5563", "#FFB703", "#ECF8FA", "#F9FEFF", "#08404B", "#0F8FA3", "#47686E", "#CFE8EC"],
    ["بنفسجي", "#3B1F5C", "#E3B45C", "#F6F1FA", "#FFFCFF", "#2A1646", "#7A2E8E", "#5E5470", "#E5DCEE"],
    ["لافندر", "#4B3F8F", "#F2C14E", "#F3F2FC", "#FDFDFF", "#2B2560", "#6D5FD0", "#5A5878", "#DEDDF3"],
    ["غروب", "#7A2E12", "#F2B544", "#FBF3EA", "#FFFCF8", "#3B1A0B", "#B4461E", "#6B5446", "#EDDFD2"],
    ["عنابي", "#6A1B2D", "#E6B25A", "#FBF1F2", "#FFFBFB", "#3A0F19", "#B3243F", "#6E5258", "#F0D9DC"],
    ["وردي", "#5C1F3B", "#E8A5B8", "#FCF1F4", "#FFFBFC", "#3B1426", "#B02E5E", "#6B5560", "#F0DDE3"],
    ["فحمي وذهبي", "#222222", "#D4AF37", "#F6F4EF", "#FFFFFF", "#1A1A1A", "#8C6D0F", "#555555", "#E6E2D8"]
  ];
  // textures (patterns) behind the pages: hearts, stars, leaves... in the accent colour of the chosen palette
  KZ.TEX = [["none", "بدون", "🚫"], ["hearts", "قلوب", "❤️"], ["stars", "نجوم", "⭐"], ["leaves", "أوراق", "🍃"], ["flowers", "زهور", "🌸"], ["dots", "نقاط", "⚪"], ["waves", "أمواج", "🌊"], ["diamonds", "معينات", "🔷"], ["moons", "أهلّة", "🌙"]];
  KZ.texUri = function (id, color, op) {
    var c = color || "#D4AF37", g = {
      hearts: ['<path d="M15 24c0-6-10-6-10 2 0 6 10 12 10 12s10-6 10-12c0-8-10-8-10-2z"/><path d="M45 54c0-4-7-4-7 1 0 4 7 8 7 8s7-4 7-8c0-5-7-5-7-1z" transform="translate(-6 -6)"/>', 60],
      stars: ['<path d="M20 6l4.2 9 9.8 1.1-7.3 6.6 2 9.7L20 27.5 11.3 32.4l2-9.7L6 16.1 15.8 15z"/><path d="M48 40l2.4 5 5.6.6-4.1 3.7 1.2 5.5-5.1-2.8-5.1 2.8 1.2-5.5-4.1-3.7 5.6-.6z"/>', 64],
      leaves: ['<path d="M10 40C8 22 22 10 38 8c2 18-8 32-28 32z"/><path d="M10 40L30 18" stroke="' + c + '" stroke-width="1.4" fill="none"/>', 56],
      flowers: ['<g transform="translate(24 24)"><circle cx="0" cy="-9" r="6"/><circle cx="8.5" cy="-3" r="6"/><circle cx="5" cy="7.5" r="6"/><circle cx="-5" cy="7.5" r="6"/><circle cx="-8.5" cy="-3" r="6"/></g>', 60],
      dots: ['<circle cx="10" cy="10" r="3.2"/><circle cx="30" cy="30" r="3.2"/>', 40],
      waves: ['<path d="M0 20c10-12 20 12 30 0s20 12 30 0" stroke="' + c + '" stroke-width="2.2" fill="none"/>', 60],
      diamonds: ['<path d="M20 4l16 16-16 16L4 20z"/>', 40],
      moons: ['<path d="M30 8a16 16 0 1 0 8 26A13 13 0 0 1 30 8z"/>', 52]
    }[id];
    if (!g) return "";
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + g[1] + '" height="' + g[1] + '" viewBox="0 0 ' + g[1] + " " + g[1] + '"><g fill="' + c + '" fill-opacity="' + op + '" stroke-opacity="' + op + '">' + g[0] + "</g></svg>";
    return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
  };
  // the public demo account opens a little smaller (0.82) so the whole page is comfortable; the visitor can still change it in 🎨
  function isD() { try { return JSON.parse(localStorage.getItem("kz-prof-lite") || "{}").username === "demo"; } catch (e) { return false; } }
  function dfs() { return isD() ? (Number(localStorage.getItem("kz-demo-fs")) || 0.72) : 1; }
  // in the demo the size ignores whatever a real account saved in the same browser (own key kz-demo-fs)
  KZ.look = function () { var o; try { o = Object.assign({ pal: -1, fs: (innerWidth <= 640 ? 0.78 : 0.85), motion: true }, JSON.parse(localStorage.getItem("kz-look") || "{}")); } catch (e) { o = { pal: -1, fs: (innerWidth <= 640 ? 0.78 : 0.85), motion: true }; } if (isD()) o.fs = dfs(); return o; };
  KZ.applyLook = function () {
    var L = KZ.look(), st = document.getElementById("kzLook");
    if (!st) { st = document.createElement("style"); st.id = "kzLook"; document.head.appendChild(st); }
    var css = "", p = KZ.PALETTES[L.pal];
    if (p) {
      var v = { primary: p[1], deep: p[1], accent: p[2], accent2: p[2], bg: p[3], surface: p[4], text: p[5], link: p[6], muted: p[7], line: p[8] };
      css = KZ.themeCss(v).replace(/:root:not/g, "html:root:not").replace(/:root\[data-theme="dark"\]/g, 'html:root[data-theme="dark"]');
    }
    if (L.tex && L.tex !== "none") { var u = KZ.texUri(L.tex, p ? p[2] : "#D4AF37", L.texo || 0.18); if (u) css += "html body{background-image:" + u + " !important;background-repeat:repeat}"; }
    st.textContent = css + ":root{--kz-fs:" + (Number(L.fs) || 1) + "}";
    document.documentElement.setAttribute("data-motion", L.motion === false ? "off" : "on");
  };
  KZ.saveLook = function (patch) { if (isD() && patch && patch.fs != null) { try { localStorage.setItem("kz-demo-fs", String(patch.fs)); } catch (e) {} } var L = Object.assign(KZ.look(), patch); try { localStorage.setItem("kz-look", JSON.stringify(L)); } catch (e) {} KZ.applyLook(); };
  KZ.openLook = function () {
    var old = document.getElementById("kzLookOv"); if (old) old.remove();
    var L = KZ.look(), ov = document.createElement("div"); ov.className = "look-ov"; ov.id = "kzLookOv";
    function draw() {
      L = KZ.look();
      ov.innerHTML = '<div class="look-box" role="dialog" aria-label="مظهري"><div style="display:flex;justify-content:space-between;align-items:center"><h2>🎨 مظهري</h2><button class="btn btn-ghost sm" type="button" id="lkX" aria-label="إغلاق">✕</button></div>' +
        '<p class="muted" style="margin:0">اختر الألوان التي تحبها. يُحفظ اختيارك على جهازك فقط.</p>' +
        '<div class="look-grid">' + KZ.PALETTES.map(function (p, i) { return '<button type="button" class="look-sw" data-pal="' + i + '" aria-pressed="' + (L.pal === i) + '"><i><b style="background:' + p[1] + '"></b><b style="background:' + p[2] + '"></b><b style="background:' + p[3] + '"></b><b style="background:' + p[6] + '"></b></i>' + p[0] + "</button>"; }).join("") + "</div>" +
        '<div class="look-row" style="display:block"><strong>🖼️ نقوش الخلفية</strong><div class="btns" style="margin-top:6px">' + KZ.TEX.map(function (t) { return '<button type="button" class="btn ' + ((L.tex || "none") === t[0] ? "btn-primary" : "btn-ghost") + ' sm" data-tex="' + t[0] + '">' + t[2] + " " + t[1] + "</button>"; }).join("") + '</div><div class="btns" style="margin-top:6px"><span class="muted">الوضوح:</span><button class="btn btn-ghost sm" data-texo="0.1" type="button">خفيف</button><button class="btn btn-ghost sm" data-texo="0.18" type="button">متوسط</button><button class="btn btn-ghost sm" data-texo="0.32" type="button">واضح</button></div></div>' +
        '<div class="look-row"><strong>حجم الخط</strong><div class="btns"><button class="btn btn-ghost sm" data-fs="0.92" type="button">أصغر</button><button class="btn btn-ghost sm" data-fs="1" type="button">عادي</button><button class="btn btn-ghost sm" data-fs="1.12" type="button">أكبر</button><button class="btn btn-ghost sm" data-fs="1.25" type="button">كبير جداً</button><button class="btn btn-ghost sm" data-fs="1.4" type="button">ضخم</button></div></div>' +
        '<div class="look-row"><strong>الحركة والتأثيرات</strong><div class="btns"><button class="btn ' + (L.motion === false ? "btn-ghost" : "btn-primary") + ' sm" data-mo="1" type="button">تشغيل</button><button class="btn ' + (L.motion === false ? "btn-primary" : "btn-ghost") + ' sm" data-mo="0" type="button">إيقاف</button></div></div>' +
        '<div class="look-row" style="display:block"><strong>🧰 الأدوات الظاهرة على الشاشة</strong><p class="muted" style="margin:2px 0 6px;font-size:.85rem">أخفِ أي أداة لا تريدها، وأعدها متى شئت. يُحفظ اختيارك لحسابك على هذا الجهاز.</p><div id="lkTools"></div></div>' +
        '<div class="look-row"><strong>جرّب الاحتفال</strong><div class="btns"><button class="btn btn-ghost sm" id="lkC" type="button">🎉</button><button class="btn btn-ghost sm" id="lkR" type="button">إعادة الضبط</button></div></div></div>';
      ov.querySelector("#lkX").onclick = function () { ov.remove(); };
      try { KZ.toolsUI(ov.querySelector("#lkTools")); } catch (e) {}
      ov.querySelectorAll("[data-pal]").forEach(function (b) { b.onclick = function () { KZ.saveLook({ pal: Number(b.getAttribute("data-pal")) }); draw(); }; });
      ov.querySelectorAll("[data-tex]").forEach(function (b) { b.onclick = function () { KZ.saveLook({ tex: b.getAttribute("data-tex") }); draw(); }; });
      ov.querySelectorAll("[data-texo]").forEach(function (b) { b.onclick = function () { KZ.saveLook({ texo: Number(b.getAttribute("data-texo")) }); }; });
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
    try {
      var gr = await KZ.sb.from("lesson_grants").select("lesson_id,words_only");
      if (gr.error) gr = await KZ.sb.from("lesson_grants").select("lesson_id");
      (gr.data || []).forEach(function (g) { set[g.lesson_id] = g.words_only ? 2 : 1; }); /* 2 = words only */
    } catch (e) {}
    return set;
  };
  // Owner decision: lessons of the student's own level(s) go into his review by themselves; a lesson from ANOTHER
  // level that was opened for him stays out until he adds it (grant_opt). Returns {"A1|104": 1} for the hidden ones.
  KZ.hiddenGrantCards = async function () {
    var h = {};
    try {
      var p = KZ.profile; if (!p || p.role !== "student") return h;
      var mine = KZ.levelsOf(p), ids = Object.keys(await KZ.grants()).filter(function (id) { return mine.indexOf(id.split("-L")[0]) < 0; });
      if (!ids.length) return h;
      var on = {}; ((await KZ.sb.from("grant_opt").select("lesson_id,on_").eq("user_id", p.id)).data || []).forEach(function (o) { if (o.on_) on[o.lesson_id] = 1; });
      ids.forEach(function (id) { var x = id.split("-L"); if (!on[id]) h[x[0] + "|" + Number(x[1])] = 1; });
    } catch (e) {}
    return h;
  };
  KZ.applyGrant = function (l, set) {
    if (l && set && set[l.id] === 2) { if (!l.open_words) l._grantWords = true; l.is_open = true; l.open_words = true; }
    else if (l && set && set[l.id]) { if (!l.open_homework) l._grant = true; if (!l.open_words) l._grantWords = true; l.is_open = true; l.open_words = l.open_story = l.open_audio = l.open_exercises = l.open_homework = true; }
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
  KZ.logAct = function (kind, lesson, n) { try { if (KZ.profile && KZ.profile.role === "student") sb.rpc("log_activity", { p_kind: kind, p_lesson: lesson || "", p_n: n || 1 }).then(function () {}, function () {}); } catch (e) {} };
  // Notifications: nav badges, page-title counter and (when allowed) system notifications. Polls every 40 s.
  KZ.notifyStart = function () {
    if (KZ._notif) return; KZ._notif = true;
    var base = document.title.replace(/^(d+)s*/, "");
    var LAB = { teacher_msgs: "رسالة جديدة من معلمك", fr_req: "طلب صداقة جديد", fr_msgs: "رسالة جديدة من صديق", student_msgs: "رسالة جديدة من طالب", name_req: "طلب تغيير اسم" };
    var LINK = { teacher_msgs: "messages.html", fr_req: "friends.html", fr_msgs: "friends.html", student_msgs: "admin.html#messages", name_req: "account.html" };
    var bell = document.getElementById("bellBtn");
    function bellState() { if (!bell) return; if (!("Notification" in window) || Notification.permission === "granted" || Notification.permission === "denied") bell.hidden = true; else bell.hidden = false; }
    if (bell) bell.addEventListener("click", async function () { try { await Notification.requestPermission(); } catch (e) {} bellState(); if (Notification.permission === "granted") { var ok = await KZ.pushSubscribe(); KZ.toast(ok ? "تم تفعيل الإشعارات 🔔 ستصلك حتى والتطبيق مغلق." : "تم تفعيل الإشعارات (تعمل والتطبيق مفتوح)."); } });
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
      badge("admin.html", Number(r.student_msgs) || 0);
      badge("account.html", Number(r.name_req) || 0);
      var key = "kz-notif-" + (KZ.user ? KZ.user.id : ""), old = {}; try { old = JSON.parse(localStorage.getItem(key) || "{}"); } catch (e) {}
      Object.keys(r).forEach(function (k) {
        var n = Number(r[k]) || 0, o = Number(old[k]) || 0;
        if (n > o) {
          KZ.toast("🔔 " + LAB[k] + (n > 1 ? " (" + n + ")" : ""));
          if ("Notification" in window && Notification.permission === "granted") { try { var nt = new Notification("KIMZA Academy", { body: LAB[k], icon: "icon-192.png", tag: "kz-" + k }); nt.onclick = function () { window.focus(); location.href = LINK[k]; }; } catch (e) {} }
        }
      });
      try { localStorage.setItem(key, JSON.stringify(r)); } catch (e) {}
      try { if (KZ._bellRefresh) KZ._bellRefresh(); } catch (e) {}
    }
    KZ.pollNow = poll;
    setTimeout(poll, 1500); setInterval(function () { if (document.visibilityState === "visible") poll(); }, 75000);
    document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") poll(); });
  };
  // Web Push: register this device so the server can notify even when the app is closed
  function b64(u) { var p = "=".repeat((4 - u.length % 4) % 4), s = (u + p).replace(/-/g, "+").replace(/_/g, "/"), r = atob(s), o = new Uint8Array(r.length); for (var i = 0; i < r.length; i++) o[i] = r.charCodeAt(i); return o; }
  KZ.pushSubscribe = async function (force) {
    try {
      var key = window.KIMZA_SUPABASE && window.KIMZA_SUPABASE.vapidPublic;
      if (!key || !("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window) || Notification.permission !== "granted") return false;
      var reg = await navigator.serviceWorker.ready;
      var sub = await reg.pushManager.getSubscription();
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(key) });
      // re-register once a day: the server removes dead devices, and this brings a working one back
      var j = sub.toJSON(), mark = "kz-push-" + (KZ.user ? KZ.user.id : ""), val = j.endpoint + "|" + new Date().toISOString().slice(0, 10);
      if (!force && localStorage.getItem(mark) === val) return true;
      var r = await sb.rpc("save_push_sub", { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth });
      if (!r.error) { try { localStorage.setItem(mark, val); } catch (e) {} return true; }
    } catch (e) {}
    return false;
  };
  KZ.pushSupported = function () { return "Notification" in window && "serviceWorker" in navigator && "PushManager" in window; };
  KZ.isIOS = function () { return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1); };
  KZ.pushHelp = function () {
    if (KZ.isIOS()) return "على الآيفون: أضف الموقع إلى الشاشة الرئيسية (زر المشاركة ← إضافة إلى الشاشة الرئيسية) وافتحه من هناك، ثم فعّل التنبيهات.";
    if (/Android/i.test(navigator.userAgent)) return "على الأندرويد: إعدادات الجوال ← التطبيقات ← Chrome (أو تطبيق كيمزا) ← الإشعارات ← سماح. ثم اضغط على القفل 🔒 بجانب رابط الموقع ← الأذونات ← الإشعارات ← سماح.";
    return "اضغط على القفل 🔒 بجانب رابط الموقع في أعلى المتصفح ← الإشعارات ← سماح، ثم حدّث الصفحة.";
  };
  KZ.pushTest = async function () {
    var r = await sb.rpc("push_test");
    if (r.error) { KZ.toast("تعذر الإرسال: " + r.error.message, true); return; }
    KZ.toast(r.data > 0 ? "أرسلنا إشعاراً تجريبياً الآن 📲 إن لم يصلك خلال دقيقة، أغلق الموقع وافتحه ثم جرّب مرة أخرى." : "هذا الجهاز غير مسجّل بعد. فعّل التنبيهات أولاً.");
  };
  KZ.pushEnable = async function () {
    if (!KZ.pushSupported()) { KZ.toast(KZ.isIOS() ? KZ.pushHelp() : "هذا المتصفح لا يدعم التنبيهات. جرّب Chrome أو تطبيق الأكاديمية.", true); return false; }
    try { await Notification.requestPermission(); } catch (e) {}
    if (Notification.permission !== "granted") { KZ.toast(Notification.permission === "denied" ? "التنبيهات مقفلة. " + KZ.pushHelp() : "لم تُفعَّل التنبيهات.", true); return false; }
    var ok = await KZ.pushSubscribe(true);
    if (ok) { KZ.toast("تم تفعيل التنبيهات 🔔 سنرسل لك إشعاراً تجريبياً الآن."); setTimeout(KZ.pushTest, 1200); } else KZ.toast("تعذر تسجيل هذا الجهاز. حدّث الصفحة وجرّب مرة أخرى.", true);
    return ok;
  };
  // a clear one-time invitation (per session) on the home page / teacher panel when notifications are not decided yet
  KZ.pushAsk = function () {
    try {
      if (!KZ.user || !("Notification" in window) || Notification.permission !== "default") return;
      var page = (location.pathname.split("/").pop() || "").replace(".html", "");
      if (page !== "dashboard" && page !== "admin") return;
      if (sessionStorage.getItem("kz-push-asked") || localStorage.getItem("kz-push-never-" + KZ.user.id)) return;
      if (document.getElementById("kzTourAsk") || document.querySelector("[role=dialog][dir=rtl]")) { setTimeout(KZ.pushAsk, 6000); return; }
      sessionStorage.setItem("kz-push-asked", "1");
      var t = KZ.profile && KZ.profile.role !== "student";
      var c = document.createElement("div"); c.id = "kzPushAsk"; c.setAttribute("dir", "rtl");
      c.style.cssText = "position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:19998;width:min(460px,94vw);background:var(--surface,#fff);color:var(--text,#111);border:2px solid #D4AF37;border-radius:16px;padding:14px;box-shadow:0 12px 36px rgba(0,0,0,.4);font-family:Tajawal,sans-serif";
      c.innerHTML = "<strong>🔔 فعّل التنبيهات على هذا الجهاز</strong><p style=\"margin:6px 0 10px;font-size:.9rem;opacity:.85\">" + (t ? "يصلك إشعار على جوالك فور وصول رسالة طالب، أو طالب جديد، أو إيصال دفع، أو أي طلب ينتظرك — حتى والموقع مغلق." : "يصلك إشعار على جوالك عند رسالة من معلمك، أو مهمة جديدة، أو امتحان، أو موعد حصة — حتى والموقع مغلق.") + (KZ.isIOS() && !navigator.standalone ? " (على الآيفون: أضف الموقع إلى الشاشة الرئيسية أولاً.)" : "") + '</p><div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="btn btn-primary sm" data-y>🔔 فعّل الآن</button><button type="button" class="btn btn-ghost sm" data-n>لاحقاً</button><button type="button" class="btn btn-ghost sm" data-never>لا أريد</button></div>';
      document.body.appendChild(c);
      c.querySelector("[data-y]").onclick = function () { c.remove(); KZ.pushEnable(); };
      c.querySelector("[data-n]").onclick = function () { c.remove(); };
      c.querySelector("[data-never]").onclick = function () { c.remove(); try { localStorage.setItem("kz-push-never-" + KZ.user.id, "1"); } catch (e) {} KZ.toast("تستطيع تفعيلها لاحقاً من زر الجرس 🔔."); };
    } catch (e) {}
  };
  KZ.track = function () {
    if (KZ._tracking) return; KZ._tracking = true;
    try { sb.rpc("track_time", { p_seconds: 0 }).then(function () {}, function () {}); } catch (e) {}
    var lastAct = Date.now();
    ["mousemove", "keydown", "touchstart", "scroll", "click"].forEach(function (ev) { window.addEventListener(ev, function () { lastAct = Date.now(); }, { passive: true }); });
    setInterval(function () {
      if (document.visibilityState === "visible" && Date.now() - lastAct >= 120000) { try { sb.rpc("track_time", { p_seconds: 0 }).then(function () {}, function () {}); } catch (e) {} }
      if (document.visibilityState === "visible" && Date.now() - lastAct < 120000) { try { sb.rpc("track_time", { p_seconds: 60 }).then(function () {}, function () {}); sb.rpc("track_page", { p_page: KZ.pageKey(), p_seconds: 60 }).then(function () {}, function () {}); } catch (e) {} }
    }, 60000);
  };
  // Any picture (jpg, png, webp, gif, heic on Safari) is resized and saved as a light JPEG, so uploads do not fail on size or type
  // delete storage objects one by one with a plain DELETE (the bulk call with a body fails in some browsers)
  // ===== automatic light PDF + reliable big-file upload (raw fetch, with retry) =====
  KZ.putFile = async function (bucket, path, blob, ct, upsert) {
    var err = "";
    for (var t = 0; t < 3; t++) {
      try {
        var s = (await sb.auth.getSession()).data.session;
        var res = await fetch(window.KIMZA_SUPABASE.url + "/storage/v1/object/" + bucket + "/" + path.split("/").map(encodeURIComponent).join("/"), { method: "POST", headers: { apikey: window.KIMZA_SUPABASE.publishableKey, Authorization: "Bearer " + s.access_token, "Content-Type": ct || "application/octet-stream", "x-upsert": upsert ? "true" : "false", "cache-control": "max-age=3600" }, body: blob });
        if (res.ok) return { error: null };
        var tx = ""; try { tx = await res.text(); } catch (e) {}
        err = "HTTP " + res.status + " " + tx.slice(0, 160);
        if (res.status < 500 && res.status !== 408 && res.status !== 429) break;
      } catch (e) { err = e.message || "network"; }
      await new Promise(function (r) { setTimeout(r, 1500 * (t + 1)); });
    }
    return { error: { message: err } };
  };
  // lesson files and library books are kept on the device after the first download (saves Supabase bandwidth).
  // The key holds the size, so a replaced file is downloaded again. Oldest files go first above 200 MB.
  KZ.fileCache = (function () {
    var NAME = "kimza-files-v1", MAX = 200 * 1048576;
    function key(id, size) { return location.origin + "/__kzfile/" + encodeURIComponent(id) + "?s=" + (size || 0); }
    return {
      get: async function (id, size) { try { var c = await caches.open(NAME), r = await c.match(key(id, size)); return r ? await r.blob() : null; } catch (e) { return null; } },
      put: async function (id, size, blob) {
        try {
          if (!blob || !blob.size || blob.size > MAX / 4) return;
          var c = await caches.open(NAME);
          await c.put(key(id, size), new Response(blob, { headers: { "content-type": blob.type, "x-kz-size": String(blob.size) } }));
          var ks = await c.keys(), list = [], total = 0;
          for (var i = 0; i < ks.length; i++) { var r = await c.match(ks[i]), n = r ? Number(r.headers.get("x-kz-size")) || 0 : 0; list.push([ks[i], n]); total += n; }
          for (var j = 0; total > MAX && j < list.length; j++) { await c.delete(list[j][0]); total -= list[j][1]; }
        } catch (e) {}
      }
    };
  })();
  KZ.lightPdf = async function (file, prog) {
    await KZ.loadScript("pdf.min.js"); var lib = window.pdfjsLib; lib.GlobalWorkerOptions.workerSrc = "pdf.worker.min.js";
    var doc = await lib.getDocument({ data: await file.arrayBuffer(), disableFontFace: true }).promise, N = doc.numPages;
    var enc = new TextEncoder(), parts = [], off = 0, xr = [];
    function add(b) { if (typeof b === "string") b = enc.encode(b); parts.push(b); off += b.length; }
    function obj(n, head, stream) { xr[n] = off; add(n + " 0 obj\n" + head + (stream ? "\nstream\n" : "\nendobj\n")); if (stream) { add(stream); add("\nendstream\nendobj\n"); } }
    add("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
    obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
    var kids = []; for (var k = 0; k < N; k++) kids.push((3 + 3 * k) + " 0 R");
    obj(2, "<< /Type /Pages /Count " + N + " /Kids [" + kids.join(" ") + "] >>");
    for (var i = 1; i <= N; i++) {
      var pg = await doc.getPage(i), v1 = pg.getViewport({ scale: 1 }), sc = Math.min(120 / 72, 1500 / v1.width), vp = pg.getViewport({ scale: sc });
      var cv = document.createElement("canvas"); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
      await pg.render({ canvasContext: cv.getContext("2d"), viewport: vp, background: "#ffffff" }).promise;
      var jb = await new Promise(function (r) { cv.toBlob(r, "image/jpeg", 0.7); }), jd = new Uint8Array(await jb.arrayBuffer());
      var w = v1.width.toFixed(2), h = v1.height.toFixed(2), base = 3 + 3 * (i - 1), cs = "q " + w + " 0 0 " + h + " 0 0 cm /Im0 Do Q";
      obj(base, "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + w + " " + h + "] /Resources << /XObject << /Im0 " + (base + 2) + " 0 R >> >> /Contents " + (base + 1) + " 0 R >>");
      obj(base + 1, "<< /Length " + cs.length + " >>", enc.encode(cs));
      obj(base + 2, "<< /Type /XObject /Subtype /Image /Width " + cv.width + " /Height " + cv.height + " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + jd.length + " >>", jd);
      cv.width = cv.height = 0; if (prog) prog(i, N);
    }
    var total = 3 + 3 * N, xo = off, x = "xref\n0 " + total + "\n0000000000 65535 f \n";
    for (var n = 1; n < total; n++) x += ("0000000000" + xr[n]).slice(-10) + " 00000 n \n";
    add(x + "trailer\n<< /Size " + total + " /Root 1 0 R >>\nstartxref\n" + xo + "\n%%EOF");
    return new Blob(parts, { type: "application/pdf" });
  };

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
      if (!file || !/^image\//.test(file.type || "")) { reject(new Error("الملف ليس صورة.")); return; }
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        var w = im.naturalWidth, h = im.naturalHeight, k = Math.min(1, maxSide / Math.max(w, h));
        var c = document.createElement("canvas"); c.width = Math.round(w * k); c.height = Math.round(h * k);
        var ctx = c.getContext("2d"); ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(im, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) { if (b) resolve(b); else reject(new Error("تعذر تجهيز الصورة.")); }, "image/jpeg", 0.88);
      };
      im.onerror = function () { URL.revokeObjectURL(url); reject(new Error("هذه الصيغة غير مدعومة في متصفحك. حوّل الصورة إلى JPG أو PNG.")); };
      im.src = url;
    });
  };
  KZ.blockCopyIn = function (doc) {
    // the teacher can copy and paste everywhere; students only inside the story text (.kz-copyok)
    if (KZ.profile && (KZ.profile.role === "teacher" || KZ.profile.role === "staff")) return;
    if (!doc || doc.__kzNoCopy) return; doc.__kzNoCopy = true;
    function ok(n) { try { while (n && n.nodeType !== 1) n = n.parentNode; return !!(n && n.closest && n.closest(".kz-copyok, #kzNb, #kzSrP")); } catch (e) { return false; } }
    ["copy", "cut", "paste", "contextmenu", "dragstart", "selectstart"].forEach(function (ev) { doc.addEventListener(ev, function (e) {
      var t = e.target;
      if (ev === "selectstart" && t && t.nodeType === 1 && /^(INPUT|TEXTAREA)$/.test(t.tagName)) return;
      if (ev === "cut" || ev === "paste") { if (!(t && t.closest && t.closest("#kzNb, #kzSrP"))) e.preventDefault(); return; }
      if (ev === "selectstart") { try { var tt = t && t.nodeType === 1 ? t : (t && t.parentNode); if (tt && tt.closest && tt.closest(".kz-lookup")) return; } catch (x) {} }
      if (ok(t)) return;
      if (ev === "copy") { try { var sel = doc.getSelection(); if (sel && sel.rangeCount && ok(sel.anchorNode) && ok(sel.focusNode)) return; } catch (x) {} }
      e.preventDefault(); }); });
    doc.addEventListener("keydown", function (e) {
      var k = (e.key || "").toLowerCase();
      if (e.target && e.target.closest && e.target.closest("#kzNb, #kzSrP")) return;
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
      m.innerHTML = '<div class="box"><h2>' + title + '</h2><div>' + bodyHtml + '</div><div class="btns"><button class="btn btn-ghost" data-n type="button">' + (no || "ليس بعد") + '</button><button class="btn btn-primary" data-y type="button">' + (yes || "نعم، ابدأ") + '</button></div></div>';
      (document.fullscreenElement || document.body).appendChild(m);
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
    var x = document.createElement("button"); x.type = "button"; x.textContent = "✕"; x.setAttribute("aria-label", "إخفاء"); x.style.cssText = "all:unset;cursor:pointer;padding:0 8px";
    a.onclick = function () { fn(b); }; x.onclick = function () { b.remove(); try { localStorage.setItem("kz-inst-x", "1"); } catch (e) {} };
    b.appendChild(a); b.appendChild(x); document.body.appendChild(b);
  }
  addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); dp = e; btn("📲 ثبّت التطبيق", function (b) { dp.prompt(); dp.userChoice.finally(function () { b.remove(); }); }); });
  addEventListener("load", function () {
    if (/iphone|ipad|ipod/i.test(navigator.userAgent) && !standalone() && document.body.classList.contains("app"))
      btn("📲 ثبّت التطبيق", function () { alert("في سفاري: اضغط زر المشاركة ثم «إضافة إلى الشاشة الرئيسية»."); });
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


/* Android app button: every address offers the app built for that same address (Android phones, login page) */
(function () {
  var h = location.hostname;
  var APK = /onrender\.com$/.test(h) ? "KIMZA-Academy-Render.apk" : /github\.io$/.test(h) ? "KIMZA-Academy-GitHub.apk" : /netlify\.app$/.test(h) ? "KIMZA-Academy.apk" : null;
  if (!APK || !/Android/i.test(navigator.userAgent)) return;
  if (window.matchMedia && matchMedia("(display-mode: standalone)").matches) return;
  try { if (sessionStorage.getItem("kz-apk-x")) return; } catch (e) {}
  function ready(f) { if (document.readyState !== "loading") f(); else document.addEventListener("DOMContentLoaded", f); }
  ready(function () {
    var p = (location.pathname.split("/").pop() || "index").replace(/\.html$/, "");
    if (p !== "index" && p !== "login" && p !== "") return;
    var cfg = window.KIMZA_SUPABASE;
    function show() {
      var w = document.createElement("div");
      w.style.cssText = "position:fixed;bottom:14px;left:14px;z-index:9998;display:flex;align-items:center;background:#0B1F44;border:2px solid #D4AF37;border-radius:999px;box-shadow:0 4px 14px rgba(0,0,0,.35);font:700 14px/1.4 Tajawal,Tahoma,Arial,sans-serif";
      var a = document.createElement("a"); a.href = APK; a.setAttribute("download", APK);
      a.style.cssText = "color:#F8F4E9;text-decoration:none;padding:9px 6px 9px 16px";
      a.textContent = "📱 تحميل تطبيق الأندرويد";
      var x = document.createElement("button"); x.type = "button"; x.textContent = "✕"; x.setAttribute("aria-label", "إخفاء");
      x.style.cssText = "border:0;background:none;color:#D4AF37;cursor:pointer;font-size:15px;padding:9px 14px 9px 8px";
      x.onclick = function () { w.remove(); try { sessionStorage.setItem("kz-apk-x", "1"); } catch (e) {} };
      w.appendChild(a); w.appendChild(x); document.body.appendChild(w);
    }
    if (!cfg || !window.fetch) { show(); return; }
    fetch(cfg.url + "/rest/v1/site_features?select=enabled&key=eq.apk_button", { headers: { apikey: cfg.publishableKey } })
      .then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; })
      .then(function (rows) { if (!(rows[0] && rows[0].enabled === false)) show(); });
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
      if (st === "idle") { host.innerHTML = btn("🎙 " + (label || "رسالة صوتية")); host.firstChild.onclick = start; if (msg) host.insertAdjacentHTML("beforeend", '<span class="muted" style="font-size:.85rem">' + msg + "</span>"); }
      else if (st === "rec") { host.innerHTML = '<span style="color:#c62828;font-weight:700">● <span id="kzvT">0:00</span></span>' + btn("⏹ إيقاف", "btn-primary") + btn("✕"); host.children[1].onclick = function () { try { mr.stop(); } catch (e) {} }; host.children[2].onclick = function () { mr.onstop = null; try { mr.stop(); } catch (e) {} clean(); draw("idle"); }; }
      else if (st === "done") { host.innerHTML = '<audio controls src="' + url + '" style="height:34px;max-width:200px"></audio>' + btn("إرسال ✔", "btn-primary") + btn("حذف"); host.children[1].onclick = send; host.children[2].onclick = function () { clean(); draw("idle"); }; }
      else if (st === "sending") host.innerHTML = '<span class="muted">جارٍ الإرسال...</span>';
    }
    async function send() {
      if (!blob) return; var b = blob, s = secs, ex = extOf(mime); draw("sending");
      try { await onBlob(b, s, ex); clean(); draw("idle"); } catch (e) { KZ.toast("تعذر إرسال التسجيل: " + (e && e.message || ""), true); draw("done"); }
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
      } catch (e) { clean(); draw("idle", "تعذر الوصول للميكروفون. اسمح للمتصفح ثم أعد المحاولة."); }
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
      d.innerHTML = '<button type="button" class="btn btn-ghost sm">▶ استماع' + s + "</button>";
      d.firstChild.onclick = async function () {
        var b = d.firstChild; b.disabled = true; b.textContent = "جارٍ التحميل...";
        var r = await sb.storage.from("voice-notes").createSignedUrl(m.audio_path, 3600);
        if (r.error) { b.disabled = false; b.textContent = "تعذر التحميل. أعد المحاولة"; return; }
        d.innerHTML = '<audio controls autoplay controlsList="nodownload" src="' + r.data.signedUrl + '" style="width:100%;max-width:260px;height:36px"></audio>';
      };
      el.appendChild(d);
    });
  };
})();

/* ===== double-click a English word (inside .kz-lookup / .kz-copyok) -> Arabic meaning + simple example ===== */
(function () {
  var KZ = window.KZ; if (!KZ) return;
  var cache = {}; try { cache = JSON.parse(localStorage.getItem("kz-dict2") || "{}"); } catch (e) {}
  function save() { try { var k = Object.keys(cache); if (k.length > 400) k.slice(0, 100).forEach(function (x) { delete cache[x]; }); localStorage.setItem("kz-dict2", JSON.stringify(cache)); } catch (e) {} }
  async function gt(text, sl, tl) { // Google translate (free endpoint): much more accurate for single words than MyMemory
    try { var r = await fetch("https://translate.googleapis.com/translate_a/single?client=gtx&sl=" + sl + "&tl=" + tl + "&dt=t&q=" + encodeURIComponent(text)); var j = await r.json(); var t = (j && j[0] || []).map(function (x) { return x && x[0] || ""; }).join(""); return t && t.toLowerCase() !== text.toLowerCase() ? t : ""; } catch (e) { return ""; }
  }
  KZ._gt = gt;
  async function tr(text) {
    var g1 = await gt(text, "en", "ar"); if (g1) return g1;
    try { var r = await fetch("https://api.mymemory.translated.net/get?q=" + encodeURIComponent(text) + "&langpair=en|ar"); var j = await r.json(); var t = j && j.responseData && j.responseData.translatedText; return t && !/MYMEMORY|QUERY LENGTH/i.test(t) ? t : ""; } catch (e) { return ""; }
  }
  async function lookup(w) {
    var key = w.toLowerCase(); if (cache[key] && cache[key].v === 2) return cache[key];
    var out = { ar: "", ex: "", exAr: "", def: "", syn: [], uses: [], v: 2 };
    try { // 1) the academy's own cards
      var c = await KZ.sb.from("flashcards").select("arabic,example_en,example_ar").ilike("english", key).limit(1);
      if (c.data && c.data[0]) { out.ar = c.data[0].arabic || ""; out.ex = c.data[0].example_en || ""; out.exAr = c.data[0].example_ar || ""; }
    } catch (e) {}
    if (!out.ar) out.ar = await tr(key);
    try { // 2) simple English example + definition
      var r = await fetch("https://api.dictionaryapi.dev/api/v2/entries/en/" + encodeURIComponent(key)); var j = await r.json();
      if (Array.isArray(j)) { for (var i = 0; i < j.length; i++) for (var m = 0; m < (j[i].meanings || []).length; m++) { var mm = j[i].meanings[m], d0 = (mm.definitions || [])[0];
        (mm.synonyms || []).forEach(function (x) { if (out.syn.indexOf(x) < 0 && out.syn.length < 8) out.syn.push(x); });
        (mm.definitions || []).forEach(function (df) { (df.synonyms || []).forEach(function (x) { if (out.syn.indexOf(x) < 0 && out.syn.length < 8) out.syn.push(x); }); if (!out.def) out.def = df.definition || ""; if (!out.ex && df.example) out.ex = df.example; });
        if (d0 && out.uses.length < 4) out.uses.push({ pos: mm.partOfSpeech || "", def: d0.definition || "", ex: d0.example || "" }); } }
    } catch (e) {}
    if (out.syn.length < 3) { try { var rs = await fetch("https://api.datamuse.com/words?rel_syn=" + encodeURIComponent(key) + "&max=8"); var js = await rs.json(); (js || []).forEach(function (x) { if (out.syn.indexOf(x.word) < 0 && out.syn.length < 8) out.syn.push(x.word); }); } catch (e) {} }
    if (out.ex && !out.exAr) out.exAr = await tr(out.ex);
    if (out.ar || out.ex) { cache[key] = out; save(); }
    return out;
  }
  KZ.wordLookup = lookup; KZ.translateAr = tr;
  var POS = { noun: "اسم", verb: "فعل", adjective: "صفة", adverb: "ظرف / حال", interjection: "أداة تعجّب", preposition: "حرف جر", conjunction: "أداة ربط", pronoun: "ضمير", determiner: "محدِّد", exclamation: "تعجّب", article: "أداة تعريف", numeral: "عدد", abbreviation: "اختصار", prefix: "سابقة", suffix: "لاحقة", phrase: "عبارة", "phrasal verb": "فعل مركّب", contraction: "اختصار", particle: "أداة" };
  function spBtn(t) { return ' <button type="button" data-sp="' + KZ.esc(t) + '" aria-label="استمع" title="استمع" style="border:0;background:none;cursor:pointer;font-size:1rem;padding:0 2px">🔊</button>'; }
  KZ.spBtn = spBtn;
  // pop-ups: text colour is chosen from the REAL background colour, so it is always readable (dark bg -> light text, light bg -> dark text)
  (function () { var st = document.createElement("style"); st.textContent = "#kzTr button,#kzLk button{color:inherit}#kzTr .muted,#kzLk .muted{color:inherit;opacity:.78}#kzTr a,#kzLk a{color:var(--kzc)}"; document.head.appendChild(st); })();
  KZ.fitContrast = function (d) {
    try {
      var m = /rgba?\(([^)]+)\)/.exec(getComputedStyle(d).backgroundColor || ""), c = m ? m[1].split(",").map(function (x) { return parseFloat(x); }) : [255, 255, 255];
      var L = function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }, lum = 0.2126 * L(c[0]) + 0.7152 * L(c[1]) + 0.0722 * L(c[2]);
      var dark = lum < 0.4; d.style.color = dark ? "#F8F4E9" : "#14171f"; d.style.setProperty("--kzc", dark ? "#F4D98A" : "#0B1F44"); d.style.borderColor = dark ? "#F4D98A" : "#D4AF37";
    } catch (e) {}
  };
  KZ.lookupHtml = function (o) {
    var h = o.ar ? '<div style="font-size:1.25rem;font-weight:800;color:var(--kzc,#0B1F44);direction:rtl">' + KZ.esc(o.ar) + "</div>" : '<div class="muted">لم أجد ترجمة لهذه الكلمة.</div>';
    if (o.syn && o.syn.length) h += '<div style="margin-top:8px"><b style="font-size:.8rem">مرادفات</b><div dir="ltr" style="display:flex;flex-wrap:wrap;gap:5px;margin-top:3px">' + o.syn.map(function (x) { return '<span style="border:1px solid #D4AF37;border-radius:999px;padding:1px 9px;font-size:.82rem">' + KZ.esc(x) + "</span>"; }).join("") + "</div></div>";
    var us = (o.uses && o.uses.length) ? o.uses : (o.def ? [{ pos: "", def: o.def, ex: o.ex }] : []);
    if (us.length) h += '<div style="margin-top:8px"><b style="font-size:.8rem">الاستخدامات</b>' + us.map(function (u) { var pa = POS[(u.pos || "").toLowerCase()]; return '<div style="margin-top:6px;font-size:.85rem">' + (u.pos ? '<span style="font-weight:700">' + (pa ? KZ.esc(pa) + " · " : "") + '<i dir="ltr" style="opacity:.75;font-weight:400">' + KZ.esc(u.pos) + "</i></span>" : "") + '<div dir="ltr">' + KZ.esc(u.def) + '</div><div data-t="' + KZ.esc(u.def) + '" style="direction:rtl;opacity:.85"></div>' + (u.ex ? '<div dir="ltr" style="opacity:.85">“' + KZ.esc(u.ex) + "”" + spBtn(u.ex) + '</div><div data-t="' + KZ.esc(u.ex) + '" style="direction:rtl;opacity:.8"></div>' : "") + "</div>"; }).join("") + "</div>";
    if (o.ex && o.exAr) h += '<div style="margin-top:8px;border-top:1px dashed #c9c2ad;padding-top:6px"><div dir="ltr">' + KZ.esc(o.ex) + spBtn(o.ex) + '</div><div style="direction:rtl;opacity:.85">' + KZ.esc(o.exAr) + "</div></div>";
    return h;
  };
  // after the pop-up HTML is set: wire the sound buttons and fill the Arabic translations (definitions + examples)
  KZ.afterLookup = function (root) {
    if (!root) return;
    if (!root._kzSp) { root._kzSp = 1; root.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("[data-sp]"); if (b && KZ.speak) { e.stopPropagation(); KZ.speak(b.getAttribute("data-sp")); } }); }
    var els = Array.prototype.slice.call(root.querySelectorAll("[data-t]"));
    (function next() { var el = els.shift(); if (!el || !document.body.contains(el)) return; KZ.translateAr(el.getAttribute("data-t")).then(function (a) { if (a) el.textContent = a; }).then(next, next); })();
  };
  function pop(rect, w) {
    var old = document.getElementById("kzLk"); if (old) old.remove();
    var d = document.createElement("div"); d.id = "kzLk"; d.setAttribute("role", "dialog");
    d.style.cssText = "position:fixed;z-index:10000;max-width:min(340px,calc(100vw - 20px));background:var(--surface,#fff);color:var(--text,#111);border:2px solid #D4AF37;border-radius:14px;box-shadow:0 10px 34px rgba(0,0,0,.35);padding:12px 14px;font-size:.95rem;line-height:1.5";
    d.innerHTML = '<div style="display:flex;justify-content:space-between;gap:10px;align-items:center"><strong dir="ltr" style="font-size:1.15rem">' + KZ.esc(w) + '</strong><span><button type="button" id="kzLkS" aria-label="نطق" style="border:0;background:none;cursor:pointer;font-size:1.1rem">🔊</button><button type="button" id="kzLkX" aria-label="إغلاق" style="border:0;background:none;cursor:pointer;font-size:1.1rem">✕</button></span></div><div id="kzLkB" class="muted">جارٍ البحث...</div>';
    d._t = Date.now(); document.body.appendChild(d); KZ.fitContrast(d);
    var x = Math.min(window.innerWidth - d.offsetWidth - 10, Math.max(10, rect.left)), y = rect.bottom + 8; if (y + d.offsetHeight > window.innerHeight - 10) y = Math.max(10, rect.top - d.offsetHeight - 8);
    d.style.left = x + "px"; d.style.top = y + "px";
    document.getElementById("kzLkX").onclick = function () { d.remove(); };
    document.getElementById("kzLkS").onclick = function () { try { var u = new SpeechSynthesisUtterance(w); u.lang = "en-GB"; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {} };
    lookup(w).then(function (o) {
      var b = document.getElementById("kzLkB"); if (!b) return;
      b.className = "";
      b.innerHTML = KZ.lookupHtml(o); KZ.afterLookup(b);
    });
  }
  KZ._sentOf = function (rg, w, t) {
    var sentence = "";
    try {
      var tl = (t && t.closest ? t : (rg.startContainer.nodeType === 3 ? rg.startContainer.parentNode : rg.startContainer)).closest(".lb-tl"), nd = rg.startContainer, full, pos;
      if (tl) { var spans = Array.prototype.slice.call(tl.querySelectorAll("span")).filter(function (x) { return !x.querySelector("span"); }), acc = 0; full = ""; var sp0 = nd.nodeType === 3 ? nd.parentNode : nd; spans.forEach(function (x) { if (x === sp0) acc = full.length; full += x.textContent + " "; }); pos = acc + (nd.nodeType === 3 ? rg.startOffset : 0); }
      else { full = nd.nodeValue || ""; pos = rg.startOffset; }
      var a = 0, b = full.length, i, j; for (i = pos - 1; i >= 0; i--) if (/[.!?]/.test(full.charAt(i))) { a = i + 1; break; } for (j = pos + w.length; j < full.length; j++) if (/[.!?]/.test(full.charAt(j))) { b = j + 1; break; }
      sentence = full.slice(a, b).replace(/\s+/g, " ").trim();
    } catch (e) {}
    return sentence;
  };
  document.addEventListener("dblclick", function (e) {
    var t = e.target; if (!t || !t.closest || !t.closest(".kz-lookup, .kz-copyok")) return;
    var sel = window.getSelection && window.getSelection(); if (!sel || !sel.rangeCount) return;
    var w = sel.toString().trim().replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, ""); if (!/^[A-Za-z][A-Za-z'’-]{0,30}$/.test(w)) return;
    var rg = sel.getRangeAt(0), sentence = KZ._sentOf(rg, w, t);
    if (KZ.transPop) KZ.transPop(rg.getBoundingClientRect(), w, { sentence: sentence }); else pop(rg.getBoundingClientRect(), w);
  });
  document.addEventListener("mousedown", function (e) { var p = document.getElementById("kzLk"); if (p && !p.contains(e.target) && Date.now() - (p._t || 0) > 900) p.remove(); });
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
      ".gc-row{background:" + sf2 + "!important;border-color:" + ln + "!important}.gc-t{color:" + tx + "!important}.gc-ins{background:" + sf2 + "!important;border-color:" + ac + "!important;color:" + tx + "!important}.gc-l{box-shadow:0 0 0 1px " + ac + "}" +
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
    var u = navigator.userAgent, os = /Android/i.test(u) ? "Android" : /iPhone|iPad|iOS/i.test(u) ? "iPhone/iPad" : /Windows/i.test(u) ? "Windows" : /Mac/i.test(u) ? "Mac" : /Linux/i.test(u) ? "Linux" : "جهاز";
    var br = /Edg\//.test(u) ? "Edge" : /OPR\//.test(u) ? "Opera" : /Chrome\//.test(u) ? "Chrome" : /Firefox\//.test(u) ? "Firefox" : /Safari\//.test(u) ? "Safari" : "";
    return (os + " · " + br).replace(/ · $/, "");
  }
  var pinging = false;
  function startPing() {
    if (pinging) return; pinging = true;
    async function ping() {
      var since = null; try { since = localStorage.getItem("kz-since"); } catch (e) {}
      try { var r = await sb.rpc("ping_device", { p_device: devId(), p_since: since }); if (!r.error && r.data === false) { try { localStorage.removeItem("kz-since"); } catch (e) {} alert("تم تسجيل خروجك لأن حسابك فُتح على جهاز آخر (الحد المسموح للأجهزة وصل)."); try { await sb.auth.signOut(); } catch (e) {} location.href = "login.html"; } } catch (e) {}
    }
    setInterval(ping, 60000); document.addEventListener("visibilitychange", function () { if (!document.hidden) ping(); });
  }
  function fmtAgo(t) { var m = Math.max(0, Math.round((Date.now() - new Date(t).getTime()) / 60000)); return m < 1 ? "الآن" : "قبل " + m + " دقيقة"; }
  function block(d) {
    return new Promise(function (resolve) {
      var ov = document.createElement("div"); ov.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,.7);z-index:100000;display:flex;align-items:center;justify-content:center;padding:16px";
      function draw(dd) {
        ov.innerHTML = '<div style="max-width:460px;width:100%;background:var(--surface,#fff);color:var(--text,#111);border:2px solid #D4AF37;border-radius:18px;padding:20px;line-height:1.8" role="dialog"><h2 style="margin:0 0 6px">📱 حسابك مفتوح على أجهزة أخرى</h2>' +
          '<p>المسموح لك <b>' + dd.limit + '</b> ' + (dd.limit === 1 ? "جهاز" : "أجهزة") + ' في الوقت نفسه. اخرج من أحدها ليعمل هذا الجهاز:</p>' +
          (dd.devices || []).map(function (x) { return '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;border:1px solid var(--line,#ddd);border-radius:12px;padding:8px 12px;margin:6px 0"><span><b>' + KZ.esc(x.label || "جهاز") + '</b><br><small>آخر نشاط: ' + fmtAgo(x.last_seen) + '</small></span><button class="btn btn-primary sm" data-k="' + x.id + '" type="button">إخراجه</button></div>'; }).join("") +
          '<p style="font-size:.85rem;opacity:.8">إن أغلقتَ الجهاز الآخر دون تسجيل خروج فسيُحرَّر تلقائياً بعد 10 دقائق من آخر نشاط.</p><div class="btns"><button class="btn btn-ghost" id="dvOut" type="button">الخروج من هنا</button></div></div>';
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
    try { if (prof && prof.username !== "demo" && (prof.role === "teacher" || prof.role === "staff")) { var aal = await sb.auth.mfa.getAuthenticatorAssuranceLevel(); if (aal.data && aal.data.nextLevel === "aal2" && aal.data.currentLevel !== "aal2") { location.href = "login.html"; return null; } } } catch (e) {}
    if (prof && prof.role === "student" && prof.status === "paused" && !KZ._as) { KZ.pausedScreen(prof); return null; }
    if (prof && prof.role === "student") {
      try { if (!localStorage.getItem("kz-since")) { var sn = await sb.rpc("server_now"); if (sn.data) localStorage.setItem("kz-since", sn.data); } } catch (e) {}
      if (prof.username !== "demo" && !KZ._as) { var ok = await KZ.deviceGuard(); if (!ok) return null; KZ.phoneCheck(); }
    }
    return prof;
  };
  // ----- students who registered with a name only must add a WhatsApp number -----
  KZ.phoneCheck = async function () {
    try {
      var r = await sb.rpc("my_phone_state"); if (r.error || !r.data || !r.data.need) return;
      if (document.getElementById("kzPhone")) return;
      var ov = document.createElement("div"); ov.id = "kzPhone"; ov.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,.75);z-index:100001;display:flex;align-items:center;justify-content:center;padding:16px";
      ov.innerHTML = '<div style="max-width:440px;width:100%;background:var(--surface,#fff);color:var(--text,#111);border:2px solid #D4AF37;border-radius:18px;padding:22px;line-height:1.8" role="dialog"><h2 style="margin:0 0 6px">📱 أضف رقم واتساب</h2><p>نحتاج رقم واتساب الخاص بك لنتواصل معك بخصوص الحصص والتنبيهات. لا يمكنك متابعة الموقع قبل إضافته.</p><input id="kzPh" dir="ltr" inputmode="tel" placeholder="مثال: 777123456" style="width:100%;padding:10px;font-size:1.1rem"><p id="kzPhM" style="color:#b00020;min-height:1.4em;margin:6px 0"></p><button class="btn btn-primary" id="kzPhGo" type="button">حفظ الرقم</button></div>';
      document.body.appendChild(ov);
      ov.querySelector("#kzPhGo").onclick = async function () {
        var v = ov.querySelector("#kzPh").value.replace(/[٠-٩]/g, function (c) { return c.charCodeAt(0) - 1632; });
        this.disabled = true; var x = await sb.rpc("set_my_phone", { p_phone: v });
        if (x.error) { ov.querySelector("#kzPhM").textContent = "الرقم غير صحيح. اكتبه مع أو بدون رمز الدولة (أرقام فقط)."; this.disabled = false; return; }
        ov.remove(); KZ.toast("تم حفظ رقمك ✅");
      };
    } catch (e) {}
  };
  try { var _so = sb.auth.signOut.bind(sb.auth); sb.auth.signOut = async function () { try { await sb.rpc("release_device", { p_device: devId() }); } catch (e) {} return _so.apply(null, arguments); }; } catch (e) {}

  // ----- survey after a lesson (shown on the dashboard, once a day at most) -----
  var Q = {
    difficulty: ["كيف كان مستوى الدرس؟", [[1, "سهل جداً"], [2, "مناسب"], [3, "صعب"], [4, "صعب جداً"]]],
    enjoy: ["هل استمتعتَ بالدرس؟", [[1, "😞"], [2, "😐"], [3, "🙂"], [4, "😍"]]],
    involved: ["هل شعرتَ أنك مشارك في الحصة؟", [[3, "نعم تماماً"], [2, "أحياناً"], [1, "شعرتُ أنني خارج الحصة"]]],
    level_fit: ["بالنسبة لمستواك الحالي، الدروس:", [[1, "سهلة جداً عليّ وأريد الأصعب"], [2, "مناسبة لي"], [3, "صعبة وأحتاج تخفيفاً"]]]
  };
  var WANTS = [["speed", "شرح أبطأ"], ["examples", "أمثلة أكثر"], ["practice", "تمارين أكثر"], ["turns", "فرص مشاركة أكثر"], ["fun", "أنشطة أمتع"], ["review", "مراجعة أكثر"]];
  // ----- surveys the teacher sends (to a group / selected students / one student) -----
  KZ.customSurveys = async function (opts) {
    opts = opts || {};
    try {
      if (!KZ.profile || KZ.profile.role !== "student" || (KZ.isDemo && KZ.isDemo())) return;
      var ss = (await sb.from("surveys").select("id,title,intro,questions,closed,required").eq("closed", false).order("id")).data || [];
      if (opts.required) ss = ss.filter(function (x) { return x.required; });
      var mine = ((await sb.from("survey_answers").select("survey_id").eq("user_id", KZ.user.id)).data || []).map(function (x) { return x.survey_id; });
      var sk = {}; try { sk = JSON.parse(sessionStorage.getItem("kz-sv-skip") || "{}"); } catch (e) {} if (/[?&]survey=/.test(location.search)) sk = {};
      var s = ss.filter(function (x) { return mine.indexOf(x.id) < 0 && (x.required || !sk[x.id]); })[0]; if (!s) return;
      if (document.getElementById("kzSvReq")) return;
      var qs = s.questions || [], ans = {};
      var ov = document.createElement("div"); if (s.required) ov.id = "kzSvReq"; ov.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0," + (s.required ? ".88" : ".65") + ");z-index:99999;display:flex;align-items:center;justify-content:center;padding:14px;overflow:auto";
      function chips(q) {
        var opts = q.type === "yesno" ? ["نعم", "لا"] : q.type === "rating" ? ["1", "2", "3", "4", "5"] : (q.options || []);
        return (q.type === "multi" ? '<div class="muted" style="font-size:.85rem">يمكنك اختيار أكثر من إجابة</div>' : "") + '<div style="display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 14px">' + opts.map(function (o) { return '<button type="button" class="btn btn-ghost sm" data-q="' + q.id + '" data-v="' + KZ.esc(o) + '"' + (q.type === "multi" ? ' data-multi="1"' : "") + ">" + (q.type === "rating" ? KZ.esc(o) + " ⭐" : KZ.esc(o)) + "</button>"; }).join("") + "</div>";
      }
      ov.innerHTML = '<div style="max-width:560px;width:100%;background:var(--surface,#fff);color:var(--text,#111);border:2px solid #D4AF37;border-radius:18px;padding:20px;line-height:1.7" role="dialog"><h2 style="margin:0 0 4px">📋 ' + KZ.esc(s.title) + "</h2>" + (s.intro ? '<p class="muted" style="margin:0 0 12px">' + KZ.esc(s.intro) + "</p>" : "") +
        qs.map(function (q) { return "<strong>" + KZ.esc(q.q) + "</strong>" + (q.type === "text" ? '<textarea data-t="' + q.id + '" rows="2" maxlength="600" style="width:100%;margin:6px 0 14px"></textarea>' : chips(q)); }).join("") +
        '<div class="btns" style="margin-top:8px"><button class="btn btn-primary" id="csGo" type="button">إرسال</button>' + (s.required ? "" : '<button class="btn btn-ghost" id="csLater" type="button">لاحقاً</button>') + ' <span id="csMsg" class="muted"></span></div></div>';
      document.body.appendChild(ov);
      ov.querySelectorAll("[data-q]").forEach(function (b) { b.onclick = function () { var k = b.getAttribute("data-q"), v = b.getAttribute("data-v");
        if (b.getAttribute("data-multi")) { var cur = ans[k] ? String(ans[k]).split("، ") : [], i = cur.indexOf(v); if (i >= 0) cur.splice(i, 1); else cur.push(v); if (cur.length) ans[k] = cur.join("، "); else delete ans[k]; b.className = i >= 0 ? "btn btn-ghost sm" : "btn btn-primary sm"; return; }
        ans[k] = v; ov.querySelectorAll('[data-q="' + k + '"]').forEach(function (x) { x.className = "btn btn-ghost sm"; }); b.className = "btn btn-primary sm"; };});
      if (ov.querySelector("#csLater")) ov.querySelector("#csLater").onclick = function () { sk[s.id] = 1; try { sessionStorage.setItem("kz-sv-skip", JSON.stringify(sk)); } catch (e) {} ov.remove(); };
      ov.querySelector("#csGo").onclick = async function () {
        ov.querySelectorAll("[data-t]").forEach(function (t) { if (t.value.trim()) ans[t.getAttribute("data-t")] = t.value.trim(); });
        if (qs.some(function (q) { return q.type !== "text" && !ans[q.id]; })) { ov.querySelector("#csMsg").textContent = "أجب عن كل الأسئلة أولاً."; return; }
        this.disabled = true; var r = await sb.rpc("answer_survey", { p_survey: s.id, p_answers: ans });
        if (r.error) { ov.querySelector("#csMsg").textContent = "تعذر الإرسال."; this.disabled = false; return; }
        KZ.toast("شكراً لك 🌟"); ov.remove(); setTimeout(function () { if (s.required && KZ.requiredCheck) KZ.requiredCheck(); else KZ.customSurveys(); }, 600);
      };
    } catch (e) {}
  };
  KZ.surveyCheck = async function () {
    try {
      if (!KZ.profile || KZ.profile.role !== "student" || (KZ.isDemo && KZ.isDemo())) return;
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
      ov.innerHTML = '<div style="max-width:520px;width:100%;background:var(--surface,#fff);color:var(--text,#111);border:2px solid #D4AF37;border-radius:18px;padding:20px;line-height:1.7" role="dialog" aria-label="تقييم الدرس"><h2 style="margin:0 0 4px">💬 كيف كان درس اليوم؟</h2><p class="muted" style="margin:0 0 12px">«' + KZ.esc(cand.title || cand.id) + '» — رأيك يساعدنا نطوّر الدروس. نصف دقيقة فقط.</p>' +
        "<strong>" + Q.difficulty[0] + "</strong>" + chips("difficulty") + "<strong>" + Q.enjoy[0] + "</strong>" + chips("enjoy") + "<strong>" + Q.involved[0] + "</strong>" + chips("involved") +
        (withFit ? "<strong>" + Q.level_fit[0] + "</strong>" + chips("level_fit") : "") +
        '<strong>ماذا تريدنا أن نحسّن؟ (اختياري)</strong><div style="display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 10px">' + WANTS.map(function (w) { return '<button type="button" class="btn btn-ghost sm" data-w="' + w[0] + '">' + w[1] + "</button>"; }).join("") + '</div><textarea id="svNote" rows="2" maxlength="400" placeholder="أي ملاحظة أخرى..." style="width:100%"></textarea>' +
        '<div class="btns" style="margin-top:12px"><button class="btn btn-primary" id="svGo" type="button" disabled>إرسال</button><button class="btn btn-ghost" id="svLater" type="button">ليس الآن</button> <span id="svMsg" class="muted"></span></div></div>';
      document.body.appendChild(ov);
      function ready() { var ok = ans.difficulty && ans.enjoy && ans.involved && (!withFit || ans.level_fit); ov.querySelector("#svGo").disabled = !ok; }
      ov.querySelectorAll("[data-q]").forEach(function (b) { b.onclick = function () { var k = b.getAttribute("data-q"); ans[k] = Number(b.getAttribute("data-v")); ov.querySelectorAll('[data-q="' + k + '"]').forEach(function (x) { x.className = "btn btn-ghost sm"; }); b.className = "btn btn-primary sm"; ready(); }; });
      ov.querySelectorAll("[data-w]").forEach(function (b) { b.onclick = function () { var k = b.getAttribute("data-w"), i = ans.wants.indexOf(k); if (i >= 0) { ans.wants.splice(i, 1); b.className = "btn btn-ghost sm"; } else { ans.wants.push(k); b.className = "btn btn-primary sm"; } }; });
      ov.querySelector("#svLater").onclick = function () { try { localStorage.setItem("kz-survey-skip", today); } catch (e) {} ov.remove(); };
      ov.querySelector("#svGo").onclick = async function () {
        this.disabled = true; var r = await sb.from("lesson_feedback").insert({ lesson_id: cand.id, difficulty: ans.difficulty, enjoy: ans.enjoy, involved: ans.involved, level_fit: withFit ? ans.level_fit : null, wants: ans.wants, note: ov.querySelector("#svNote").value.trim() || null });
        if (r.error) { ov.querySelector("#svMsg").textContent = "تعذر الإرسال، حاول لاحقاً."; this.disabled = false; return; }
        KZ.toast("شكراً لك 🌟 رأيك وصلنا."); ov.remove();
      };
    } catch (e) {}
  };
})();

// ----- private to-do list: a floating button for every account (students, assistants, teacher) -----
(function () {
  var KZ = window.KZ; if (!KZ) return;
  var AG = ["📋 1) مراجعة سريعة للكلمات (حوالي 10 دقائق)", "📋 2) الانتقال إلى الحصة وشرح الدرس", "📋 3) التمارين (صفحة الحصة)", "📋 4) الخاتمة وعرض القصة", "📋 5) تذكير الطلاب: حلّ الواجب", "📋 6) تذكير الطلاب: كرّروا القصة", "📋 7) تذكير الطلاب: راجعوا كلمات AnkiDroid"];
  var EX = ["مراجعة كلمات اليوم", "قراءة القرآن", "قراءة قصة قصيرة بالإنجليزي", "الاستماع للقصة 3 مرات", "حل الواجب", "مساعدة أمي في المطبخ"];
  KZ.mountTodoButton = function () {
    if (document.getElementById("kzTodo") || !KZ.user) return;
    var sb = KZ.sb, esc = KZ.esc, items = [], open = false;
    var b = document.createElement("button"); b.id = "kzTodo"; b.type = "button";
    b.style.cssText = "position:fixed;z-index:901;width:44px;height:44px;font-size:20px;line-height:1;border:2px solid #D4AF37;background:#0B1F44;color:#F8F4E9;border-radius:50%;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center;padding:0;opacity:.95";
    b.setAttribute("aria-label", "قائمة مهامي الخاصة (اسحب الزر لتحريكه)"); b.title = "قائمة مهامي الخاصة (اسحب الزر لتحريكه)";
    b.innerHTML = '✅<span id="kzTodoN" style="position:absolute;top:-6px;right:-6px;min-width:20px;height:20px;border-radius:10px;background:#D4AF37;color:#0B1F44;font:700 12px/20px sans-serif;text-align:center;padding:0 5px;display:none"></span>';
    document.body.appendChild(b);
    KZ.dragFab(b, "kz-fab-todo", 8, function () { return Math.round(innerHeight * 0.42) + 104; });
    var panel = document.createElement("div"); panel.id = "kzTodoP"; panel.hidden = true; panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", "قائمة مهامي");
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
      var h = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><strong style="font-size:1.05rem">✅ قائمة مهامي</strong><button type="button" id="tdX" class="btn btn-ghost sm" aria-label="إغلاق">✕</button></div>' +
        '<div style="font-size:.8rem;opacity:.75;margin-bottom:8px">قائمة خاصة بك وحدك، لا يراها أحد غيرك.</div>' +
        (KZ.profile && (KZ.profile.role === "teacher" || KZ.profile.role === "staff") ? '<div style="background:rgba(212,175,55,.15);border-radius:10px;padding:8px;margin-bottom:8px"><strong>أجندة الحصة</strong><div class="btns" style="margin-top:6px"><button type="button" class="btn btn-primary sm" id="agAdd">📋 ضع أجندة الحصة في قائمتي</button><button type="button" class="btn btn-ghost sm" id="agReset">🔄 حصة جديدة (أزل كل العلامات)</button></div></div>' : "") +
        (qt && qt.items.length ? '<div style="border:1px dashed #D4AF37;border-radius:10px;padding:8px;margin-bottom:8px"><strong>📖 من وردك اليوم</strong> <span style="font-size:.8rem;opacity:.75">(' + qt.done + " / " + qt.total + ")</span>" + qt.items.map(function (x) { return '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;padding:4px 0;' + (x.done ? "opacity:.55" : "") + '"><label style="display:flex;align-items:center;gap:8px;flex:1;min-width:0;font-weight:500;cursor:pointer"><input type="checkbox" data-qk="' + esc(x.k) + '"' + (x.done ? " checked" : "") + ' style="flex:none;width:22px;height:22px;margin:0;cursor:pointer"><span style="min-width:0;word-break:break-word' + (x.done ? ";text-decoration:line-through" : "") + '">' + esc(x.t) + '</span></label><a class="btn btn-ghost sm" style="flex:none" href="' + x.link + '">افتح</a></div>'; }).join("") + "</div>" : "") +
        '<div style="border:1px dashed var(--line,#ccc);border-radius:10px;padding:8px;margin-bottom:8px"><div style="display:flex;justify-content:space-between;align-items:center;gap:6px"><strong>🔁 وِردي المتكرر اليوم</strong><button type="button" class="btn btn-ghost sm" id="rtOpen" style="flex:none">➕ / ✏️</button></div>' +
        (rt && rt.items.length ? rt.items.map(function (x) { return '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;padding:4px 0;' + (x.done ? "opacity:.55" : "") + '"><label style="display:flex;align-items:center;gap:6px;flex:1;min-width:0;font-weight:500"><input type="checkbox" data-rt="' + x.id + '"' + (x.done ? " checked" : "") + ' style="flex:none;width:20px;height:20px;margin:0"><span style="min-width:0;word-break:break-word' + (x.done ? ";text-decoration:line-through" : "") + '">' + esc(x.t) + (x.sub ? '<br><small style="opacity:.75">' + esc(x.sub) + "</small>" : "") + "</span></label>" + (x.link ? '<a class="btn btn-ghost sm" style="flex:none" href="' + x.link + '">افتح</a>' : "") + "</div>"; }).join("") : '<div style="font-size:.85rem;opacity:.75">' + (rt ? "لا شيء لليوم. أضف سورة أو صفحات كتاب تقرؤها بانتظام." : "جارٍ التحميل...") + "</div>") + "</div>" +
        '<form id="tdF" style="display:flex;gap:6px;margin-bottom:8px"><input id="tdI" maxlength="300" placeholder="اكتب شيئاً تريد فعله..." style="flex:1;min-width:0"><button class="btn btn-primary sm" type="submit">إضافة</button></form>';
      if (!items.length) h += '<div style="font-size:.9rem;margin:6px 0 4px">أمثلة لما يمكنك كتابته (اضغط مثالاً لتضعه في الخانة):</div><div style="display:flex;flex-wrap:wrap;gap:6px">' + EX.map(function (t) { return '<button type="button" class="btn btn-ghost sm" data-ex="' + esc(t) + '">' + esc(t) + "</button>"; }).join("") + "</div>";
      h += '<div id="tdL">' + items.map(function (it, i) {
        return '<div class="tdr" data-id="' + it.id + '" style="display:flex;align-items:center;gap:6px;padding:6px 0;border-bottom:1px solid var(--line,#ddd)"><input type="checkbox" style="flex:none;width:20px;min-width:20px;height:20px;padding:0;margin:0" data-ck="' + it.id + '"' + (it.done ? " checked" : "") + ' aria-label="تم"><span style="flex:1 1 0;min-width:0;word-break:break-word;' + (it.done ? "text-decoration:line-through;opacity:.55" : "") + '">' + esc(it.body) + "</span>" +
          '<button type="button" class="btn btn-ghost sm" style="flex:none;min-width:0;padding:2px 8px;width:auto" data-up="' + it.id + '"' + (i === 0 ? " disabled" : "") + ' aria-label="للأعلى">▲</button><button type="button" class="btn btn-ghost sm" style="flex:none;min-width:0;padding:2px 8px;width:auto" data-dn="' + it.id + '"' + (i === items.length - 1 ? " disabled" : "") + ' aria-label="للأسفل">▼</button><button type="button" class="btn btn-ghost sm" style="flex:none;min-width:0;padding:2px 8px;width:auto" data-rm="' + it.id + '" aria-label="حذف">🗑</button></div>';
      }).join("") + "</div>";
      if (items.some(function (x) { return x.done; })) h += '<div style="margin-top:8px"><button type="button" class="btn btn-ghost sm" id="tdClr">🧹 احذف المنجزة</button></div>';
      panel.innerHTML = h;
      panel.querySelector("#tdX").onclick = function () { toggle(false); };
      var ro = panel.querySelector("#rtOpen"); if (ro) ro.onclick = function () { KZ.openRoutines(function () { KZ.routinesToday().then(function (r) { rt = r; if (open) draw(); }); }); };
      panel.querySelectorAll("[data-qk]").forEach(function (c) { c.onchange = async function () { c.disabled = true; var ok = await KZ.quranMark(c.getAttribute("data-qk"), c.checked); if (!ok) { c.checked = !c.checked; c.disabled = false; return; } qt = await KZ.quranToday(); draw(); }; });
      panel.querySelectorAll("[data-rt]").forEach(function (c) { c.onchange = async function () { await KZ.routineMark(+c.getAttribute("data-rt"), c.checked); rt = await KZ.routinesToday(); draw(); }; });
      var ga = panel.querySelector("#agAdd"), gr = panel.querySelector("#agReset");
      if (ga) ga.onclick = async function () {
        if (items.some(function (x) { return /^📋 /.test(x.body); })) { KZ.toast("الأجندة موجودة في قائمتك. استعمل «حصة جديدة» لإعادة ضبطها."); return; }
        var base = items.length, rows = AG.map(function (t, i) { return { body: t, pos: base + i }; });
        var r = await sb.from("todos").insert(rows).select("id,body,done,pos"); if (r.error) { KZ.toast(/limit/i.test(r.error.message || "") ? "قائمتك ممتلئة (100). احذف بعض المهام." : "تعذرت الإضافة.", true); return; }
        items = items.concat(r.data || []); count(); draw(); KZ.toast("أُضيفت أجندة الحصة ✅");
      };
      if (gr) gr.onclick = async function () {
        var ids = items.filter(function (x) { return /^📋 /.test(x.body) && x.done; }).map(function (x) { return x.id; });
        if (!ids.length) { KZ.toast("لا علامات لإزالتها."); return; }
        await sb.from("todos").update({ done: false }).in("id", ids); items.forEach(function (x) { if (/^📋 /.test(x.body)) x.done = false; }); count(); draw(); KZ.toast("بدأت حصة جديدة 🔄");
      };
      var inp = panel.querySelector("#tdI");
      panel.querySelectorAll("[data-ex]").forEach(function (x) { x.onclick = function () { inp.value = x.getAttribute("data-ex"); inp.focus(); }; });
      panel.querySelector("#tdF").onsubmit = async function (e) {
        e.preventDefault(); var v = inp.value.trim(); if (!v) return;
        var r = await sb.from("todos").insert({ body: v, pos: items.length }).select("id,body,done,pos").single();
        if (r.error) { KZ.toast(/limit/i.test(r.error.message || "") ? "وصلت إلى 100 مهمة. احذف بعضها." : "تعذرت الإضافة.", true); return; }
        items.push(r.data); count(); draw(); var n = panel.querySelector("#tdI"); if (n) n.focus();
      };
      panel.querySelectorAll("[data-ck]").forEach(function (c) { c.onchange = async function () { var it = items.filter(function (x) { return String(x.id) === c.getAttribute("data-ck"); })[0]; it.done = c.checked; await sb.from("todos").update({ done: c.checked }).eq("id", it.id); count(); draw(); }; });
      function move(id, d) { var i = items.findIndex(function (x) { return String(x.id) === id; }), j = i + d; if (i < 0 || j < 0 || j >= items.length) return; var t = items[i]; items[i] = items[j]; items[j] = t; draw(); saveOrder(); }
      panel.querySelectorAll("[data-up]").forEach(function (x) { x.onclick = function () { move(x.getAttribute("data-up"), -1); }; });
      panel.querySelectorAll("[data-dn]").forEach(function (x) { x.onclick = function () { move(x.getAttribute("data-dn"), 1); }; });
      panel.querySelectorAll("[data-rm]").forEach(function (x) { x.onclick = async function () { var id = x.getAttribute("data-rm"); items = items.filter(function (i) { return String(i.id) !== id; }); count(); draw(); await sb.from("todos").delete().eq("id", id); saveOrder(); }; });
      place();
      if (KZ._brainFill) KZ._brainFill(panel);
      var cl = panel.querySelector("#tdClr"); if (cl) cl.onclick = async function () { var ids = items.filter(function (x) { return x.done; }).map(function (x) { return x.id; }); items = items.filter(function (x) { return !x.done; }); count(); draw(); await sb.from("todos").delete().in("id", ids); saveOrder(); };
    }
    var qt = null, rt = null;
    function toggle(on) {
      open = on === undefined ? !open : on; panel.hidden = !open;
      if (open) { place(); draw(); var i = panel.querySelector("#tdI"); if (i && innerWidth > 700) i.focus(); if (KZ.quranToday) KZ.quranToday().then(function (q) { qt = q; if (open && q) draw(); }); if (KZ.routinesToday) KZ.routinesToday().then(function (r) { rt = r; if (open) draw(); }); }
    }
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
    b.setAttribute("aria-label", "قلم التعليم على الشاشة (اسحب الزر لتحريكه)"); b.title = "قلم التعليم على الشاشة (اسحب الزر لتحريكه)";
    b.innerHTML = '🖍<span id="kzPenDot" style="position:absolute;top:-4px;right:-4px;width:14px;height:14px;border-radius:50%;background:#e53935;border:2px solid #fff;display:none"></span>';
    document.body.appendChild(b);
    KZ.dragFab(b, "kz-fab-pen", 8, function () { return Math.round(innerHeight * 0.42) + 156; });
    var cv = document.createElement("canvas"); cv.id = "kzPenCv";
    cv.style.cssText = "position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:899;pointer-events:none;touch-action:none;display:none";
    document.body.appendChild(cv);
    var ctx = cv.getContext("2d");
    // compact vertical strip (column of icon buttons, no large popup)
    var strip = document.createElement("div"); strip.id = "kzPenP"; strip.hidden = true;
    strip.style.cssText = "position:fixed;z-index:902;display:none;flex-direction:column;gap:6px;align-items:center;background:rgba(11,31,68,.92);border:2px solid #D4AF37;border-radius:28px;padding:8px 6px;box-shadow:0 8px 28px rgba(0,0,0,.45)";
    // sub-panel for colour / thickness (appears beside the strip)
    var sub = document.createElement("div"); sub.id = "kzPenSub"; sub.hidden = true;
    sub.style.cssText = "position:fixed;z-index:903;background:var(--surface,#fff);color:var(--text,#111);border:2px solid #D4AF37;border-radius:14px;padding:10px;box-shadow:0 8px 24px rgba(0,0,0,.4);min-width:160px";
    document.body.appendChild(strip); document.body.appendChild(sub);

    function fit() { var d = window.devicePixelRatio || 1; cv.style.width = innerWidth + "px"; cv.style.height = innerHeight + "px"; cv.width = Math.round(innerWidth * d); cv.height = Math.round(innerHeight * d); ctx.setTransform(d, 0, 0, d, 0, 0); redraw(); }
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
    // map the finger to the sheet through the sheet's real box, so ink lands under the pointer even when zoomed
    function at(e) { var r = cv.getBoundingClientRect(); return r.width && r.height ? [(e.clientX - r.left) * innerWidth / r.width, (e.clientY - r.top) * innerHeight / r.height] : [e.clientX, e.clientY]; }
    cv.addEventListener("pointerdown", function (e) {
      if (mode !== "draw" && mode !== "erase") return;
      if (!e.isPrimary) { if (cur) { strokes.push(cur); cur = null; redraw(); } return; } // two-finger = cancel current stroke and let scroll
      e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) {}
      activeId = e.pointerId;
      cur = { c: color, w: size, p: [at(e)], e: mode === "erase" }; redraw();
    });
    cv.addEventListener("pointermove", function (e) {
      if (!cur || e.pointerId !== activeId) return; e.preventDefault();
      cur.p.push(at(e)); redraw();
    });
    function up(e) { if (!cur || (e && e.pointerId !== activeId)) return; strokes.push(cur); cur = null; activeId = null; redraw(); }
    cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
    window.addEventListener("resize", function () { fit(); if (stripOpen) placeStrip(); });
    document.addEventListener("fullscreenchange", function () { setTimeout(fit, 150); });
    if (window.visualViewport) window.visualViewport.addEventListener("resize", fit);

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
      strip.appendChild(ibtn("✏️", "رسم", mode === "draw", function () { subOpen = ""; sub.hidden = true; setMode(mode === "draw" ? "view" : "draw"); }));
      strip.appendChild(ibtn("⬜", "ممحاة", mode === "erase", function () { subOpen = ""; sub.hidden = true; setMode(mode === "erase" ? "view" : "erase"); }));
      strip.appendChild(ibtn("👁", "تصفّح (العلامات باقية)", mode === "view", function () { subOpen = ""; sub.hidden = true; setMode("view"); }));
      // color swatch showing current color
      var csw = ibtn('<span style="display:block;width:18px;height:18px;border-radius:50%;background:' + color + ';border:2px solid #fff"></span>', "الألوان", subOpen === "col", function () {
        if (subOpen === "col") { subOpen = ""; sub.hidden = true; } else { subOpen = "col"; buildSub(); sub.hidden = false; setTimeout(placeSub, 0); }
      });
      strip.appendChild(csw);
      // thickness swatch
      strip.appendChild(ibtn('<span style="display:block;width:' + Math.max(4, Math.min(18, size)) + 'px;height:' + Math.max(4, Math.min(18, size)) + 'px;border-radius:50%;background:#D4AF37"></span>', "الحجم", subOpen === "sz", function () {
        if (subOpen === "sz") { subOpen = ""; sub.hidden = true; } else { subOpen = "sz"; buildSub(); sub.hidden = false; setTimeout(placeSub, 0); }
      }));
      strip.appendChild(ibtn("↩", "تراجع", false, function () { strokes.pop(); redraw(); if (!strokes.length && mode === "off") cv.style.display = "none"; }));
      strip.appendChild(ibtn("✕", "إيقاف القلم نهائياً وإغلاق", false, function () { strokes = []; cur = null; subOpen = ""; sub.hidden = true; setMode("off"); cv.style.display = "none"; toggle(false); }));
      setTimeout(placeStrip, 0);
    }
    function buildSub() {
      sub.innerHTML = "";
      if (subOpen === "col") {
        var row = document.createElement("div"); row.style.cssText = "display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px";
        COLORS.forEach(function (c) {
          var cs = document.createElement("button"); cs.type = "button"; cs.setAttribute("aria-label", "لون"); cs.setAttribute("data-c", c);
          cs.style.cssText = "width:28px;height:28px;border-radius:50%;border:" + (c === color ? "3px solid #D4AF37" : "2px solid #999") + ";background:" + c + ";padding:0;cursor:pointer";
          cs.addEventListener("click", function () { color = c; buildStrip(); buildSub(); });
          row.appendChild(cs);
        });
        var ci = document.createElement("input"); ci.type = "color"; ci.value = color.length === 7 ? color : "#e53935"; ci.setAttribute("aria-label", "لون مخصّص");
        ci.style.cssText = "width:34px;height:28px;padding:0;border:0;cursor:pointer;background:none";
        ci.addEventListener("input", function () { color = ci.value; buildStrip(); buildSub(); });
        row.appendChild(ci); sub.appendChild(row);
      } else if (subOpen === "sz") {
        var lbl = document.createElement("div"); lbl.style.cssText = "font-size:.8rem;opacity:.8;margin-bottom:6px"; lbl.textContent = "الحجم"; sub.appendChild(lbl);
        var sl = document.createElement("input"); sl.type = "range"; sl.min = 2; sl.max = 40; sl.value = size; sl.style.cssText = "width:100%;margin-bottom:6px";
        sl.addEventListener("input", function () { size = Number(sl.value); buildStrip(); });
        sub.appendChild(sl);
        var pv = document.createElement("div"); pv.style.cssText = "display:flex;justify-content:center";
        var dot2 = document.createElement("span"); dot2.style.cssText = "display:block;border-radius:50%;background:#D4AF37;border:1px solid #888;width:" + Math.max(4, size) + "px;height:" + Math.max(4, size) + "px";
        pv.appendChild(dot2); sub.appendChild(pv);
      }
    }
    function toggle(on) {
      stripOpen = on === undefined ? !stripOpen : on; strip.hidden = !stripOpen; strip.style.display = stripOpen ? "flex" : "none";
      if (!stripOpen) { sub.hidden = true; subOpen = ""; }
      if (stripOpen) { if (mode === "off") setMode("draw"); buildStrip(); }
    }
    // toggle on finger/stylus lift: some phones and the Android app never send a "click" after a touch on a draggable button
    var tx = 0, ty = 0, tDown = false, lastTap = 0;
    b.addEventListener("click", function () { if (Date.now() - lastTap < 700) return; toggle(); });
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
  var EX = [
    "«تغيّر عندي أنني صرتُ أفهم القصص الإنجليزية بدون ترجمة، وكنت قبل أشهر لا أفهم جملة كاملة.»",
    "«أرشّح الأكاديمية لمن يريد أن يبدأ من الصفر، فالمعلم يشرح ببساطة ولا يملّ من الإعادة.»",
    "«ما أعجبني أن كل درس فيه مراجعة لما سبق، فلم أعد أنسى الكلمات بسرعة.»",
    "«أتمنى فقط أن تُضاف حصص محادثة أكثر، وغير ذلك أنا راضٍ جداً.»"
  ];
  var ST2 = [
    "تغيّر عندي أنني…", "أرشّح الأكاديمية لمن…", "أكثر ما أعجبني هو…",
    "كنتُ قبلها أجد صعوبة في…", "أنصح من يتردد بأن…", "أتمنى أن يتغيّر شيء واحد وهو…"
  ];

  var ST = { pending: "بانتظار موافقة المعلم", approved: "ظاهر على الموقع ✅", hidden: "غير ظاهر حالياً" };
  async function mine() { try { var r = await KZ.sb.from("testimonials").select("*").maybeSingle(); return r.data || null; } catch (e) { return null; } }
  KZ.openOpinion = async function () {
    var old = document.getElementById("kzOp"); if (old) old.remove();
    var cur = await mine(), ans = (cur && cur.answers) || {}, rating = (cur && cur.rating) || 0, esc = KZ.esc;
    var ov = document.createElement("div"); ov.id = "kzOp"; ov.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,.65);z-index:99999;display:flex;align-items:center;justify-content:center;padding:14px;overflow:auto";
    ov.innerHTML = '<div style="max-width:620px;width:100%;max-height:94vh;overflow:auto;background:var(--surface,#fff);color:var(--text,#111);border:2px solid #D4AF37;border-radius:18px;padding:20px;line-height:1.7" role="dialog" aria-label="شاركنا رأيك">' +
      '<h2 style="margin:0 0 4px">💬 شاركنا رأيك في أكاديمية كيمزا</h2>' +
      '<p class="muted" style="margin:0 0 8px">رأيك الصادق يساعد من يفكّر بالانضمام. اكتب بكلماتك ما تغيّر معك، وما تنصح به، وما تتمنى أن يتغيّر.</p>' +
      (cur ? '<div style="background:rgba(212,175,55,.15);border-radius:10px;padding:6px 10px;margin-bottom:8px">حالة رأيك الحالي: <b>' + ST[cur.status] + "</b> (إن عدّلتَه يعود للمراجعة)</div>" : "") +
      '<label style="font-weight:700;display:block;margin-top:6px" for="opBody">اكتب رأيك بكلماتك</label>' +
      '<textarea id="opBody" rows="6" maxlength="800" style="width:100%" placeholder="اكتب هنا رأيك الحقيقي في الأكاديمية، بجمل كاملة يفهمها من لا يعرفنا.">' + esc(cur ? cur.body : "") + "</textarea>" +
      '<div class="muted" style="font-size:.88rem;margin:2px 0 6px">اكتب جملاً كاملة، فمن يقرأ رأيك على الموقع لا يرى أي أسئلة. كلمة مثل «جيد» وحدها لا تعني شيئاً؛ اشرح <b>ما الجيد</b> ولماذا.</div>' +
      '<details open style="background:rgba(212,175,55,.12);border-radius:12px;padding:8px 12px;margin:8px 0"><summary style="cursor:pointer;font-weight:700">💡 أمثلة على رأي جميل</summary>' +
      '<ul style="margin:6px 0 0;padding-inline-start:18px">' + EX.map(function (t) { return "<li style=\"margin:4px 0\">" + t + "</li>"; }).join("") + "</ul>" +
      '<div style="margin-top:8px;font-weight:700">أو ابدأ بإحدى هذه البدايات وأكملها (اضغط عليها):</div><div id="opStarts" style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">' +
      ST2.map(function (t, i) { return '<button type="button" class="btn btn-ghost" data-st="' + i + '" style="font-size:.85rem;padding:4px 10px">' + t + "</button>"; }).join("") + "</div></details>" +
      '<div style="margin-top:8px"><label style="font-weight:700">تقييمك</label> <span id="opStars"></span></div>' +
      '<div style="margin-top:8px"><label style="font-weight:700;display:block" for="opName">الاسم الذي يظهر مع رأيك</label><input id="opName" maxlength="40" style="width:100%" placeholder="اكتب أي اسم تحبه (يمكن أن يكون اسماً مستعاراً)" value="' + esc(cur ? cur.display_name : "") + '"></div>' +
      '<label style="display:flex;gap:8px;align-items:flex-start;margin:10px 0"><input type="checkbox" id="opOk" style="width:20px;min-width:20px;height:20px;padding:0;margin-top:3px"> <span>أوافق على نشر رأيي والاسم الذي كتبتُه على موقع الأكاديمية. لا أكتب أرقام هواتف ولا روابط.</span></label>' +
      '<div class="btns"><button type="button" class="btn btn-primary" id="opGo">إرسال رأيي</button><button type="button" class="btn btn-ghost" id="opX">إغلاق</button> <span id="opMsg" class="muted"></span></div></div>';
    document.body.appendChild(ov);
    var q = function (s) { return ov.querySelector(s); };
    function stars() { q("#opStars").innerHTML = [1, 2, 3, 4, 5].map(function (n) { return '<button type="button" data-s="' + n + '" aria-label="' + n + ' من 5" style="border:0;background:none;font-size:28px;cursor:pointer;color:' + (n <= rating ? "#D4AF37" : "#999") + '">★</button>'; }).join(""); q("#opStars").querySelectorAll("[data-s]").forEach(function (b) { b.onclick = function () { rating = Number(b.getAttribute("data-s")); stars(); }; }); }
    stars();
    q("#opX").onclick = function () { ov.remove(); };
    ov.querySelectorAll("[data-st]").forEach(function (bt) { bt.onclick = function () { var t = q("#opBody"), add = ST2[Number(bt.getAttribute("data-st"))]; t.value = (t.value.trim() ? t.value.trim() + " " : "") + add + " "; t.focus(); t.setSelectionRange(t.value.length, t.value.length); }; });
    q("#opGo").onclick = async function () {
      var body = q("#opBody").value.trim(), name = q("#opName").value.trim(), m = q("#opMsg");
      if (body.length < 30 || body.split(/\s+/).length < 6) { m.textContent = "اكتب رأياً بجملة كاملة على الأقل (6 كلمات فأكثر)، واشرح ما الذي أعجبك ولماذا."; return; }
      if (name.length < 2) { m.textContent = "اكتب الاسم الذي يظهر مع رأيك."; return; }
      if (!q("#opOk").checked) { m.textContent = "ضع علامة الموافقة على النشر."; return; }
      var a = {};
      this.disabled = true; var r = await KZ.sb.rpc("submit_testimonial", { p_name: name, p_body: body, p_rating: rating || 0, p_answers: a });
      if (r.error) { m.textContent = /links|phone/.test(r.error.message || "") ? "لا تكتب أرقام هواتف أو روابط في الرأي." : "تعذر الإرسال، حاول لاحقاً."; this.disabled = false; return; }
      ov.remove(); KZ.toast("شكراً لك 🌟 وصل رأيك، وسيظهر بعد مراجعة المعلم."); KZ.opinionCard(true);
    };
  };
  // a small card on the student dashboard
  KZ.opinionCard = async function (refresh) {
    try {
      if (!KZ.profile || KZ.profile.role !== "student" || (KZ.on && !KZ.on("w_opinion"))) return;
      var old = document.getElementById("kzOpCard"); if (old) { if (!refresh) return; old.remove(); }
      var host = document.querySelector(".dhero"); if (!host) return;
      var cur = await mine(), c = document.createElement("div"); c.id = "kzOpCard"; c.className = "tile"; c.style.cssText = "margin-top:14px;display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap;border:2px solid #D4AF37";
      c.innerHTML = '<div><strong>💬 شاركنا رأيك في الأكاديمية</strong><div class="muted" style="font-size:.9rem">' + (cur ? "حالة رأيك: " + ST[cur.status] : "اكتب كلمات طيبة لمجتمعنا، ونساعدك بأسئلة بسيطة.") + '</div></div><button type="button" class="btn btn-primary" id="opOpen">' + (cur ? "تعديل رأيي" : "اكتب رأيك") + "</button>";
      host.insertAdjacentElement("afterend", c); c.querySelector("#opOpen").onclick = function () { KZ.openOpinion(); };
    } catch (e) {}
  };
})();

// ----- the student's three obligatory daily tasks (homework, repeat the story, AnkiDroid words); the day turns over at an hour the teacher sets -----
(function () {
  var KZ = window.KZ; if (!KZ) return;
  function hr(h) { h = Number(h); return (h % 12 === 0 ? 12 : h % 12) + ":00 " + (h < 12 ? "صباحاً" : "مساءً"); }
  // today's Quran wird (what the person chose in quran.html): used by the daily box and the to-do list
  // tick / untick one item of today's Quran portion (unticking clears that item's record for today)
  KZ.quranMark = async function (kind, done) {
    try {
      var r = done ? await KZ.sb.rpc("quran_mark", { p_kind: kind, p_done: true, p_amount: 0, p_minutes: 0, p_add: true })
                   : await KZ.sb.rpc("quran_mark", { p_kind: kind, p_done: false, p_amount: 0, p_minutes: 0, p_add: false });
      if (r.error) { KZ.toast("تعذر الحفظ: " + r.error.message, true); return false; }
      if (done) KZ.toast("أحسنت ✅ تقبّل الله"); return true;
    } catch (e) { KZ.toast("تعذر الحفظ.", true); return false; }
  };
  KZ.quranToday = async function () {
    try {
      if (!KZ.profile || (KZ.profile.role === "student" && KZ.on && !KZ.on("p_quran"))) return null;
      var sb = KZ.sb, uid = KZ.user.id;
      var s = (await sb.from("quran_settings").select("*").eq("user_id", uid).maybeSingle()).data;
      if (!s || !s.started) return null;
      var day = (await sb.rpc("quran_today")).data; if (!day) return null;
      var logs = (await sb.from("quran_log").select("kind,done,amount").eq("user_id", uid).eq("day", day)).data || [], L = {};
      logs.forEach(function (l) { L[l.kind] = l; });
      var ss = null; try { ss = JSON.parse(localStorage.getItem("kz-q-sess-" + uid + "-" + day) || "null"); } catch (e) {}
      var md = (ss && ss.mode) || s.mode, mem = md === "memorize" || md === "both", rd = md === "read" || md === "both", it = [];
      var rpm = 2; try { rpm = Math.max(0.7, Math.min(8, +localStorage.getItem("kz-q-rpm-" + uid) || 2)); } catch (e) {}
      var isDone = function (k) { return !!(L[k] && (L[k].done || L[k].amount > 0)); };
      if (s.azkar) it.push({ k: "azkar_m", t: "🌅 أذكار الصباح", tab: "azkar" });
      if (mem) {
        var due = (await sb.from("quran_segments").select("id", { count: "exact", head: true }).eq("user_id", uid).lte("next_review", day)).count || 0;
        if (due > 0 || isDone("review")) it.push({ k: "review", t: "🔁 راجع محفوظك (" + due + " مقطع)", tab: "memo" });
        if (s.new_quarters > 0) it.push({ k: "new", t: "🧠 احفظ الجديد", tab: "memo" });
      }
      if (rd) { var n = ss ? Math.max(1, Math.floor((md === "read" ? ss.min * 0.9 : ss.min * 0.27) / rpm)) : Math.ceil(604 / Math.max(1, s.read_days)); it.push({ k: "read", t: "📖 اقرأ وردك: من صفحة " + s.read_pos + " (حيث توقفت) إلى " + Math.min(604, s.read_pos + n - 1), tab: "mushaf=bm" }); }
      (Array.isArray(s.extras) ? s.extras : []).forEach(function (x) { it.push({ k: "x:" + x.id, t: "⭐ " + x.title, tab: "today" }); });
      if (s.azkar) it.push({ k: "azkar_e", t: "🌙 أذكار المساء", tab: "azkar" });
      if (s.duas) it.push({ k: "dua", t: "🤲 دعاء من السنة", tab: "duas" });
      it.forEach(function (x) { x.done = isDone(x.k); x.link = "quran.html#" + x.tab; });
      return { items: it, done: it.filter(function (x) { return x.done; }).length, total: it.length };
    } catch (e) { return null; }
  };
  KZ.dailyBox = async function (refresh) {
    try {
      if (!KZ.profile || KZ.profile.role !== "student" || (KZ.on && !KZ.on("w_daily"))) return;
      var old = document.getElementById("kzDaily"); if (old) { if (!refresh) return; old.remove(); }
      var host = document.querySelector(".dhero"); if (!host) return;
      var r = await KZ.sb.rpc("my_daily"); var d = r.data; if (r.error || !d) return;
      var ck = d.checks || {}, repsOk = d.story_reps >= d.story_target;
      var T = [
        { k: "anki", icon: "🃏", t: "مراجعة كلماتك", sub: "هذه مراجعة لك، لا حفظ جديد: هذه كلماتك وتحفظها مع الأيام. وخلال نهاية الأسبوع ما عليك إلا كلماتك.", done: ck.anki === true, link: "review.html", lab: "افتح المراجعة", manual: true },
        { k: "story", icon: "🔁", t: "كرّر القصة وظلِّلها", sub: "الاستماع الكامل اليوم: " + d.story_reps + " / " + d.story_target, done: repsOk || ck.story === true, link: "dashboard.html#lessons", lab: "افتح القصة", manual: true },
        { k: "conv", icon: "💬", t: "احفظ المحادثة", sub: "افتح تبويب «المحادثة» في درسك، وكرّرها مع زميلك أو وحدك حتى تحفظها", done: ck.conv === true, link: "dashboard.html#lessons", lab: "افتح درسي", manual: true },
        { k: "hw", icon: "📝", t: "حلّ واجب درسك", sub: d.hw_today > 0 ? "سلّمتَ واجباً اليوم" : "افتح درسك وحلّ الواجب (لا يزيد عن 15 دقيقة)", done: d.hw_today > 0 || ck.hw === true, link: "dashboard.html#lessons", lab: "افتح دروسي", manual: true }
      ], n = T.filter(function (x) { return x.done; }).length, esc = KZ.esc;
      var c = document.createElement("div"); c.id = "kzDaily"; c.className = "tile"; c.style.cssText = "margin-top:14px;border:2px solid #D4AF37";
      c.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><strong style="font-size:1.1rem">✅ مهامك الإلزامية اليوم (' + n + " / 4)</strong><span class=\"muted\" style=\"font-size:.85rem\">تتجدد كل يوم الساعة " + hr(d.reset_hour) + " (بتوقيت مكة المكرمة)</span></div>" +
        '<div style="height:8px;background:var(--line,#ddd);border-radius:6px;margin:8px 0"><i style="display:block;height:8px;border-radius:6px;background:#D4AF37;width:' + Math.round(n / 4 * 100) + '%"></i></div>' +
        T.map(function (x) {
          return '<div class="row" style="align-items:center;gap:10px;' + (x.done ? "opacity:.65" : "") + '"><div style="flex:1"><strong>' + x.icon + " " + x.t + '</strong><div class="muted" style="font-size:.88rem">' + esc(x.sub) + "</div></div>" +
            (x.done ? '<span class="badge ok">تمّ ✅</span>' + (ck[x.k] === true ? ' <button class="btn btn-ghost sm" data-dlu="' + x.k + '" type="button" title="إلغاء العلامة">↩</button>' : "") : '<a class="btn btn-ghost sm" href="' + x.link + '">' + x.lab + '</a> <button class="btn btn-primary sm" data-dl="' + x.k + '" type="button">أنجزتُها ✔</button>') + "</div>";
        }).join("") + (n === 4 ? '<p style="margin:8px 0 0">🎉 أنجزتَ كل مهام اليوم. أحسنت!</p>' : '<p class="muted" style="margin:8px 0 0;font-size:.88rem">📝 اختبارك الأسبوعي من كلمات دروسك، وتقدر تنجزه خلال نهاية الأسبوع.</p>');
      var q = await KZ.quranToday();
      if (q && q.total) c.innerHTML += '<div style="margin-top:12px;border-top:1px dashed var(--line,#ddd);padding-top:10px"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><strong>📖 وردي من القرآن والأذكار (' + q.done + " / " + q.total + ')</strong><a class="btn btn-ghost sm" href="quran.html#today">افتح وردي</a></div>' +
        q.items.map(function (x) { return '<div class="row" style="padding:6px 0;' + (x.done ? "opacity:.6" : "") + '"><span>' + esc(x.t) + "</span>" + (x.done ? '<span class="badge ok">تمّ ✅</span> <button class="btn btn-ghost sm" type="button" data-qu="' + esc(x.k) + '" title="إلغاء العلامة">↩</button>' : '<a class="btn btn-ghost sm" href="' + x.link + '">افتح</a> <button class="btn btn-primary sm" type="button" data-qd="' + esc(x.k) + '">أنجزتُها ✔</button>') + "</div>"; }).join("") + "</div>";
      var rq = KZ.routinesToday ? await KZ.routinesToday() : null;
      c.innerHTML += '<div style="margin-top:12px;border-top:1px dashed var(--line,#ddd);padding-top:10px"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><strong>🔁 وِردي المتكرر' + (rq && rq.total ? " (" + rq.done + " / " + rq.total + ")" : "") + '</strong><button type="button" class="btn btn-ghost sm" id="kzRtMan">➕ أضف / عدّل</button></div>' +
        (rq && rq.items.length ? rq.items.map(function (x) { return '<div class="row" style="padding:6px 0;' + (x.done ? "opacity:.6" : "") + '"><span>' + esc(x.t) + (x.sub ? ' <small class="muted">' + esc(x.sub) + "</small>" : "") + "</span>" + (x.done ? '<span class="badge ok">تمّ ✅</span>' : (x.link ? '<a class="btn btn-ghost sm" href="' + x.link + '">افتح</a> ' : "") + '<button class="btn btn-primary sm" type="button" data-rtd="' + x.id + '">أنجزتُها ✔</button>') + "</div>"; }).join("") : '<div class="muted" style="font-size:.88rem">أضف شيئاً تفعله بانتظام: سورة الكهف كل جمعة، أو 10 صفحات من كتاب كل يوم، ويظهر هنا في أيامه.</div>') + "</div>";
      host.insertAdjacentElement("afterend", c);
      c.querySelectorAll("[data-dl]").forEach(function (b) { b.onclick = async function () { b.disabled = true; var x = await KZ.sb.rpc("set_daily", { p_key: b.getAttribute("data-dl"), p_done: true }); if (x.error) { KZ.toast("تعذر الحفظ.", true); b.disabled = false; return; } KZ.toast("أحسنت ✅"); try { KZ.confetti && KZ.confetti(); } catch (e) {} KZ.dailyBox(true); }; });
      c.querySelectorAll("[data-dlu]").forEach(function (b) { b.onclick = async function () { await KZ.sb.rpc("set_daily", { p_key: b.getAttribute("data-dlu"), p_done: false }); KZ.dailyBox(true); }; });
      c.querySelectorAll("[data-qd],[data-qu]").forEach(function (b) { b.onclick = async function () { b.disabled = true; var on = b.hasAttribute("data-qd"); if (await KZ.quranMark(b.getAttribute(on ? "data-qd" : "data-qu"), on)) KZ.dailyBox(true); else b.disabled = false; }; });
      var rm = c.querySelector("#kzRtMan"); if (rm) rm.onclick = function () { KZ.openRoutines(function () { KZ.dailyBox(true); }); };
      c.querySelectorAll("[data-rtd]").forEach(function (b) { b.onclick = async function () { b.disabled = true; if (await KZ.routineMark(+b.getAttribute("data-rtd"), true)) KZ.dailyBox(true); else b.disabled = false; }; });
    } catch (e) {}
  };
})();

// ----- floating timer FAB: countdown (single or multi-interval) + stopwatch -----
// Time is computed from real clock timestamps saved in localStorage, so it keeps running when the
// page is refreshed, when you move to another page, when the tab sleeps, and it is shared by all tabs.
(function () {
  var KZ = window.KZ; if (!KZ) return;
  var KEY = "kz-timer-v2";
  function load() { try { var s = JSON.parse(localStorage.getItem(KEY) || "null"); if (s && s.mode) return s; } catch (e) {} return { mode: "idle", running: false, startAt: 0, acc: 0, queue: [], beeped: 0 }; }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function elapsed(s) { return (s.acc || 0) + (s.running ? Date.now() - s.startAt : 0); }
  function total(s) { return (s.queue || []).reduce(function (a, b) { return a + b; }, 0) * 1000; }
  // countdown position: which interval we are in and how much is left in it
  function where(s) {
    var e = elapsed(s), q = s.queue || [], sum = 0;
    for (var i = 0; i < q.length; i++) { var len = q[i] * 1000; if (e < sum + len) return { idx: i, left: sum + len - e, len: len, done: false }; sum += len; }
    return { idx: Math.max(0, q.length - 1), left: 0, len: (q[q.length - 1] || 0) * 1000, done: true };
  }
  function fmt(ms) { var s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), sec = s % 60; return (h ? h + ":" + String(m).padStart(2, "0") : String(m).padStart(2, "0")) + ":" + String(sec).padStart(2, "0"); }
  function fmtUp(ms) { return fmt(Math.floor(ms / 1000) * 1000); }
  function beep(freq) { try { var ac = new (window.AudioContext || window.webkitAudioContext)(); var osc = ac.createOscillator(); var g = ac.createGain(); g.gain.value = .25; osc.connect(g); g.connect(ac.destination); osc.frequency.value = freq || 880; osc.start(); setTimeout(function () { osc.stop(); ac.close(); }, 450); } catch (e) {} try { navigator.vibrate && navigator.vibrate(300); } catch (e) {} }

  // ---- timer ring sounds: the teacher picks the sound of every ring and a different one for the LAST ring ----
  var SND_BASE = "https://jikdsdlhzbflnubsebhv.supabase.co/storage/v1/object/public/card-media/kzsfx-";
  var SNDS = [["beep", "🔔 صفّارة بسيطة"], ["chime", "🎐 جرس ناعم"], ["notify", "🔊 تنبيه (بينغ)"], ["pop", "🫧 فقاعة"], ["click", "🖱 نقرة"], ["shing", "✨ لمعة"], ["good", "✅ إجابة صحيحة"], ["bad", "❌ خطأ"], ["horn", "📯 بوق"], ["drum", "🥁 طبول"], ["cheer", "🎉 هتاف"], ["applause", "👏 تصفيق"], ["win", "🏆 فوز"]];
  var SKEY = "kz-timer-sounds";
  function sndCfg() { var c = {}; try { c = JSON.parse(localStorage.getItem(SKEY) || "{}") || {}; } catch (e) {} return { ring: c.ring || "chime", last: c.last || "win", vol: c.vol == null ? 0.8 : c.vol }; }
  function sndSave(c) { try { localStorage.setItem(SKEY, JSON.stringify(c)); } catch (e) {} }
  function playSnd(name, vol) {
    if (name === "beep") { beep(880); return; }
    try { var a = new Audio(SND_BASE + name + ".mp3"); a.volume = Math.max(0, Math.min(1, vol == null ? sndCfg().vol : vol)); var p = a.play(); if (p && p.catch) p.catch(function () { beep(880); }); } catch (e) { beep(880); }
  }
  KZ.sfxList = SNDS; KZ.playSfx = playSnd;
  function ring(isLast) {
    var c = sndCfg();
    if (isLast) { playSnd(c.last, c.vol); if (c.last === c.ring) setTimeout(function () { playSnd("applause", c.vol); }, 700); } // never sounds like the other rings
    else playSnd(c.ring, c.vol);
    try { if (navigator.vibrate) navigator.vibrate(isLast ? [300, 120, 300, 120, 500] : [250]); } catch (e) {}
  }
  function soundBox() {
    var c = sndCfg(), opt = function (v) { return SNDS.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === v ? " selected" : "") + ">" + o[1] + "</option>"; }).join(""); };
    return '<details id="kzTimSnd" style="margin-top:10px;border-top:1px solid rgba(255,255,255,.2);padding-top:8px"><summary style="cursor:pointer;font-weight:700;font-size:.9rem">🔔 أصوات التنبيه</summary>' +
      '<label style="display:block;font-size:.8rem;margin-top:6px">عند انتهاء كل وقت</label><div style="display:flex;gap:6px"><select id="kzSndRing" data-nosearch style="flex:1;min-width:0">' + opt(c.ring) + '</select><button type="button" class="btn btn-ghost sm" id="kzSndRingT" title="جرّب">▶</button></div>' +
      '<label style="display:block;font-size:.8rem;margin-top:6px">عند انتهاء <strong>آخر</strong> وقت (يختلف عن البقية)</label><div style="display:flex;gap:6px"><select id="kzSndLast" data-nosearch style="flex:1;min-width:0">' + opt(c.last) + '</select><button type="button" class="btn btn-ghost sm" id="kzSndLastT" title="جرّب">▶</button></div>' +
      '<label style="display:block;font-size:.8rem;margin-top:6px">مستوى الصوت</label><input type="range" id="kzSndVol" min="0.1" max="1" step="0.05" value="' + c.vol + '" style="width:100%">' +
      '<div id="kzSndWarn" style="font-size:.75rem;color:#FFC93C;margin-top:4px;display:' + (c.ring === c.last ? "block" : "none") + '">اخترتَ الصوت نفسه للاثنين، سيُضاف تصفيق في آخر وقت ليتميّز.</div></details>';
  }
  function bindSound(panel) {
    var q = function (id) { return panel.querySelector(id); }; if (!q("#kzSndRing")) return;
    function chg() { var c = { ring: q("#kzSndRing").value, last: q("#kzSndLast").value, vol: +q("#kzSndVol").value }; sndSave(c); q("#kzSndWarn").style.display = c.ring === c.last ? "block" : "none"; }
    q("#kzSndRing").onchange = chg; q("#kzSndLast").onchange = chg; q("#kzSndVol").oninput = chg;
    q("#kzSndRingT").onclick = function () { playSnd(q("#kzSndRing").value, +q("#kzSndVol").value); };
    q("#kzSndLastT").onclick = function () { var c = sndCfg(); ring(true); void c; };
  }

  KZ.mountTimerButton = function () {
    if (document.getElementById("kzTimFab")) return;
    var b = document.createElement("button"); b.id = "kzTimFab"; b.type = "button";
    b.style.cssText = "position:fixed;z-index:900;width:44px;height:44px;font-size:20px;line-height:1;border:2px solid #D4AF37;background:#0B1F44;color:#F8F4E9;border-radius:50%;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center;padding:0;opacity:.92";
    b.setAttribute("aria-label", "المؤقت (اسحب لتحريكه)"); b.textContent = "⏱";
    var badge = document.createElement("span"); badge.id = "kzTimBadge";
    badge.style.cssText = "position:absolute;top:-12px;left:50%;transform:translateX(-50%);background:#D4AF37;color:#0B1F44;font:800 11px/1 monospace;padding:3px 5px;border-radius:8px;white-space:nowrap;display:none;pointer-events:none";
    b.appendChild(badge);
    var panel = null, lastHtmlMode = "";

    // beeps for interval boundaries; "beeped" counts boundaries already announced (shared by tabs)
    function checkBeeps(s) {
      if (s.mode !== "cd") return s;
      var w = where(s), passed = w.done ? s.queue.length : w.idx;
      if (passed > (s.beeped || 0)) {
        var fresh = elapsed(s) - (s.queue.slice(0, passed).reduce(function (a, c) { return a + c; }, 0) * 1000) < 6000; // crossed in the last few seconds
        s.beeped = passed;
        if (w.done) { s.mode = "done"; s.running = false; s.acc = total(s); }
        save(s);
        if (fresh || document.visibilityState === "visible") {
          ring(w.done);
          if (KZ.toast) KZ.toast(w.done ? "⏱ انتهى الوقت!" : "⏱ انتهى الوقت " + passed + " — بدأ الوقت " + (passed + 1));
        }
      }
      return s;
    }
    function renderBadge(s) {
      if (s.mode === "sw") { badge.textContent = fmtUp(elapsed(s)); badge.style.display = "block"; }
      else if (s.mode === "cd") { badge.textContent = fmt(where(s).left); badge.style.display = "block"; }
      else if (s.mode === "done") { badge.textContent = "00:00"; badge.style.display = "block"; }
      else badge.style.display = "none";
      badge.style.opacity = s.running || s.mode === "done" ? "1" : ".6";
    }
    function draw() {
      var s = checkBeeps(load());
      renderBadge(s);
      if (!panel || panel.style.display === "none") return;
      var w = s.mode === "cd" || s.mode === "done" ? where(s) : null;
      var disp = s.mode === "sw" ? fmtUp(elapsed(s)) : w ? fmt(w.left) : "--:--";
      var d = panel.querySelector("#kzTimDisp");
      var sig = s.mode + "|" + s.running + "|" + (w ? w.idx : "");
      if (d && sig === lastHtmlMode) { // only the numbers change: update in place
        d.textContent = disp;
        var bar = panel.querySelector("#kzTimBar"); if (bar && w) bar.style.width = Math.round((w.len - w.left) / (w.len || 1) * 100) + "%";
        return;
      }
      lastHtmlMode = sig;
      var sndWasOpen = !!(panel.querySelector("#kzTimSnd") && panel.querySelector("#kzTimSnd").open);
      var h = '<div style="display:flex;align-items:center;gap:6px;margin-bottom:8px"><strong style="flex:1">⏱ المؤقت</strong><button type="button" id="kzTimX" title="إخفاء (المؤقت يستمر)" style="border:0;background:transparent;color:inherit;font-size:18px;cursor:pointer">✕</button></div>';
      if (w && s.queue.length > 1) h += '<div style="font-size:.78rem;text-align:center;color:rgba(255,255,255,.7);margin-bottom:2px">الوقت ' + (w.idx + 1) + " من " + s.queue.length + " — " + s.queue.map(function (x) { return x % 60 === 0 ? x / 60 : (x / 60).toFixed(1); }).join(" + ") + " دقيقة</div>";
      h += '<div id="kzTimDisp" style="font-size:2.3rem;font-weight:800;text-align:center;letter-spacing:2px;margin:4px 0;font-family:monospace;direction:ltr">' + disp + "</div>";
      if (w) h += '<div style="height:6px;background:rgba(255,255,255,.18);border-radius:4px;margin:4px 0"><i id="kzTimBar" style="display:block;height:6px;border-radius:4px;background:#D4AF37;width:' + Math.round((w.len - w.left) / (w.len || 1) * 100) + '%"></i></div>';
      if (s.mode !== "idle" && s.mode !== "done" && !s.running) h += '<div style="text-align:center;font-size:.8rem;color:#FFC93C">⏸ متوقف مؤقتاً</div>';
      h += '<div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center;margin-top:8px">';
      if (s.mode === "idle") h += '<button type="button" class="btn btn-primary sm" id="kzTimCdStart">⏱ عدّ تنازلي</button><button type="button" class="btn btn-ghost sm" id="kzTimSwStart">▶ ساعة إيقاف</button>';
      else if (s.mode === "done") h += '<button type="button" class="btn btn-primary sm" id="kzTimAgain">↻ نفس الوقت مرة أخرى</button><button type="button" class="btn danger sm" id="kzTimReset">↺ إعادة تعيين</button>';
      else h += '<button type="button" class="btn btn-primary sm" id="kzTimPause">' + (s.running ? "⏸ إيقاف مؤقت" : "▶ استمرار") + '</button><button type="button" class="btn danger sm" id="kzTimReset">↺ إعادة تعيين</button>';
      h += '</div>' + soundBox() + '<div style="font-size:.72rem;text-align:center;opacity:.6;margin-top:8px">يستمر المؤقت حتى لو انتقلت لصفحة أخرى أو حدّثت الصفحة.</div>';
      panel.innerHTML = h;
      bindSound(panel); if (sndWasOpen && panel.querySelector("#kzTimSnd")) panel.querySelector("#kzTimSnd").open = true;
      var q = function (id) { return panel.querySelector(id); };
      q("#kzTimX").onclick = function () { panel.style.display = "none"; };
      if (q("#kzTimCdStart")) q("#kzTimCdStart").onclick = function () {
        var inp = prompt("أدخل المدة بالدقائق.\nلأوقات متعددة افصل بـ+ أو فاصلة (مثال: 5+2+3+1):", "5");
        if (!inp) return;
        var parts = String(inp).replace(/[٠-٩]/g, function (c) { return "٠١٢٣٤٥٦٧٨٩".indexOf(c); }).split(/[+,،\s]+/).map(Number).filter(function (n) { return n > 0 && isFinite(n); });
        if (!parts.length) return;
        save({ mode: "cd", running: true, startAt: Date.now(), acc: 0, queue: parts.map(function (n) { return Math.round(n * 60); }), beeped: 0 }); lastHtmlMode = ""; draw();
      };
      if (q("#kzTimSwStart")) q("#kzTimSwStart").onclick = function () { save({ mode: "sw", running: true, startAt: Date.now(), acc: 0, queue: [], beeped: 0 }); lastHtmlMode = ""; draw(); };
      if (q("#kzTimPause")) q("#kzTimPause").onclick = function () { var t = load(); if (t.running) { t.acc = elapsed(t); t.running = false; } else { t.startAt = Date.now(); t.running = true; } save(t); lastHtmlMode = ""; draw(); };
      if (q("#kzTimReset")) q("#kzTimReset").onclick = function () { save({ mode: "idle", running: false, startAt: 0, acc: 0, queue: [], beeped: 0 }); lastHtmlMode = ""; draw(); };
      if (q("#kzTimAgain")) q("#kzTimAgain").onclick = function () { var t = load(); save({ mode: "cd", running: true, startAt: Date.now(), acc: 0, queue: t.queue, beeped: 0 }); lastHtmlMode = ""; draw(); };
    }
    b.addEventListener("click", function () {
      if (!panel) {
        panel = document.createElement("div"); panel.id = "kzTimFabP";
        panel.style.cssText = "position:fixed;bottom:70px;inset-inline-end:16px;z-index:901;width:min(290px,calc(100vw - 32px));background:#0B1F44;color:#F8F4E9;border:2px solid #D4AF37;border-radius:14px;padding:12px;box-shadow:0 10px 36px rgba(0,0,0,.5);display:none;direction:rtl";
        document.body.appendChild(panel);
      }
      if (panel.style.display === "none") {
        panel.style.display = "block"; lastHtmlMode = ""; draw();
        var r = b.getBoundingClientRect(), pw = panel.offsetWidth || 290, ph = panel.offsetHeight || 170;
        var px = Math.max(8, Math.min(innerWidth - pw - 8, r.left)), py = r.top > innerHeight / 2 ? r.top - ph - 8 : r.bottom + 8;
        panel.style.left = px + "px"; panel.style.top = Math.max(8, Math.min(innerHeight - ph - 8, py)) + "px"; panel.style.bottom = "auto"; panel.style.right = "auto";
      } else { panel.style.display = "none"; }
    });
    document.body.appendChild(b);
    KZ.dragFab(b, "kz-fab-timer", 60, function () { return Math.round(innerHeight * 0.42) + 104; });
    // a light ticker only for the display; the real time always comes from the saved timestamps
    setInterval(draw, 250);
    window.addEventListener("storage", function (e) { if (e.key === KEY) { lastHtmlMode = ""; draw(); } });
    document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") { lastHtmlMode = ""; draw(); } });
    draw();
  };
})();

// ----- guided tour: explains only what this person can see (menu links, dashboard boxes, floating buttons) -----
(function () {
  var KZ = window.KZ; if (!KZ) return;
  var S = [
    // [selector, title, text, who: s=student t=teacher a=all]
    [null, "👋 أهلاً بك في أكاديمية كيمزا", "هذه جولة قصيرة تعرّفك على كل ما تستطيع فعله هنا. تستطيع إعادتها في أي وقت من زر ❓ في الأعلى.", "a"],
    ['a[href="dashboard.html"]', "🏠 الرئيسية", "هنا دروسك مرتبة بالأسابيع، ومهامك اليومية، وتقدّمك، وإنجازاتك.", "s"],
    ["#kzDaily", "✅ مهامك اليومية", "كل يوم: حلّ الواجب، كرّر القصة، وراجع كلماتك. تتجدد كل يوم تلقائياً. واضغط «أنجزتُها» عندما تنتهي.", "s"],
    ['a[href="review.html"]', "🔁 المراجعة", "بطاقات كلماتك اليومية. اقلب البطاقة، ثم اختر: نسيت، صعب، جيد، سهل. يعيد لك الموقع الكلمة في الوقت المناسب حتى لا تنساها.", "s"],
    ['a[href="flashcards.html"]', "🃏 البطاقات", "كل كلمات دروسك مع الصورة والصوت والمثال، للمذاكرة الحرة.", "s"],
    ['a[href="attendance.html"]', "📅 الحضور", "سجل حضورك وغيابك في الحصص.", "s"],
    ['a[href="tasks.html"]', "📝 مهامي", "مهام الكتابة والتسجيل الصوتي التي يرسلها المعلم، مع درجتك وملاحظاته.", "s"],
    ['a[href="messages.html"]', "💬 رسائلي", "تواصل مع معلمك مباشرة: اكتب أو أرسل رسالة صوتية. أي سؤال أو مشكلة؟ اكتبها هنا.", "s"],
    ['a[href="skills.html"]', "✍️ الكتابة والمحادثة", "دروس ومواقف حقيقية تتدرب فيها على الكتابة والكلام.", "s"],
    ['a[href="examprep.html"]', "🎓 IELTS / TOEFL", "دورة الاستعداد لاختبارات اللغة الدولية مع مصادر مجانية رسمية.", "s"],
    ['a[href="exams.html"]', "⏱ الامتحانات", "امتحانات بوقت محدد. يبدأ العدّاد عند الضغط على «ابدأ» ويُحفظ ما تكتبه تلقائياً.", "s"],
    ['a[href="friends.html"]', "🤝 أصدقائي", "أضف زملاءك ودردش معهم بخصوصية.", "s"],
    ['a[href="speaking.html"]', "🗣 المحادثة", "احجز جلسة محادثة مع المعلم.", "s"],
    ['a[href="certificates.html"]', "🏅 الشهادات", "شهاداتك عند إتمام المستويات، ويمكن التحقق منها برمز QR.", "s"],
    ['a[href="schedule.html"]', "🗳 مواعيد الحصص", "صوّت على الأوقات التي تناسبك، وشاهد المواعيد النهائية.", "a"],
    ['a[href="live.html"]', "🎥 الحصص المباشرة", "ادخل الحصة المباشرة من هنا في موعدها، وتصلك تذكيرات قبلها.", "a"],
    ['a[href="payments.html"]', "💳 الدفع", "أرسل صورة إيصال الدفع ليؤكده المعلم، أو اطلب تأجيلاً.", "s"],
    ['a[href="account.html"]', "👤 حسابي", "اطلب تغيير اسمك، وأضف رقم واتساب، وغيّر كلمة المرور إن سمح المعلم. ولحذف حسابك: اطلب ذلك من معلمك في «رسائلي».", "s"],
    ['a[href="community.html"]', "🌍 المجتمع", "غرف دردشة لمستواك وللجميع. اختر لقبك وشخصيتك من «شخصيتي» أولاً.", "a"],
    ['a[href="quran.html"]', "📖 القرآن والأذكار", "وردك اليومي: أذكار الصباح والمساء، حفظ القرآن ومراجعته، ورد القراءة، وأدعية من السنة.", "a"],
    ['a[href="library.html"]', "📚 المكتبة والنوادي", "اقرأ الكتب داخل الموقع مع علامات وملاحظات، وانضم إلى نوادي القراءة، وشارك روابط مفيدة.", "a"],
    ['a[href="admin.html"]', "🛠 لوحة المعلم", "كل أدوات الإدارة، مقسّمة إلى مجموعات.", "t"],
    ['#agroups [data-g="0"]', "👥 الطلاب", "إضافة الطلاب (واحداً أو مجموعة بالأرقام)، القبول، الأداء، المجموعات، الحضور، المتابعة، ومعرفة من لم يدخل الموقع.", "t"],
    ['#agroups [data-g="1"]', "📚 الدروس والاختبارات", "فتح الدروس والاختبارات للطلاب، النتائج، البحث في الدروس، الكلمات الإضافية، دورات المهارات.", "t"],
    ['#agroups [data-g="2"]', "💬 التواصل والمهام", "المهام اليومية، الرسائل، الإعلانات، الاستبيانات، آراء الطلاب، الحجوزات، وطلبات الترقية.", "t"],
    ['#agroups [data-g="3"]', "🎓 الشهادات والمدفوعات", "إصدار الشهادات، وتأكيد إيصالات الدفع وحالة كل طالب.", "t"],
    ['#agroups [data-g="4"]', "🎨 الموقع والتصميم", "تصميم الصفحة العامة، النصوص، الألوان، والأهم «الميزات»: اختر ما يظهر للطلاب (للجميع أو لطالب معيّن).", "t"],
    ['#agroups [data-g="5"]', "⚙️ الإعدادات", "الأجهزة المسموحة، المعلمون المساعدون وصلاحياتهم، ومراقبة المراسلات.", "t"],
    ['a[href="account.html"]', "📝 طلبات الأسماء", "الطلاب الذين طلبوا تغيير أسمائهم.", "t"],
    ["#lookBtn", "🎨 مظهري", "غيّر ألوان الموقع وحجم الخط كما تحب.", "a"],
    ["#kzBell", "🔔 التنبيهات", "كل الجديد في مكان واحد: الرسائل، المهام، الاستفتاءات، والإعلانات.", "a"],
    ["#kzTodo", "✅ قائمة مهامي", "قائمتك الخاصة لما تريد فعله، ويظهر فيها أيضاً ما بقي من وردك اليومي.", "a"],
    ["#kzbFab", "🧑‍🏫 السبورة", "سبورة خاصة بك للكتابة والرسم، تُحفظ تلقائياً.", "a"],
    ["#kzrFab", "🎙 المسجّل", "سجّل صوتك واستمع لنطقك. لا يُرفع التسجيل إلى أي مكان.", "a"],
    ["#kzPen", "🖍 قلم الشاشة", "ارسم أو ظلّل فوق أي صفحة. اضغط الزر مرة ثانية لإخفاء أدواته.", "a"],
    ["#kzTimFab", "⏱ المؤقّت", "مؤقّت وساعة إيقاف لتنظيم وقت مذاكرتك.", "a"],
    ["#logoutBtn", "🚪 خروج", "لتسجيل الخروج من هذا الجهاز.", "a"],
    [null, "🎉 هذا كل شيء!", "أي سؤال؟ اكتب لمعلمك في «رسائلي». وتستطيع إعادة هذه الجولة من زر ❓ في الأعلى متى شئت.", "s"],
    [null, "🎉 هذا كل شيء!", "تستطيع إعادة الجولة من زر ❓. وما يظهر للطلاب في جولتهم يتبع «الميزات» التي تفعّلها لهم.", "t"]
  ];
  function role() { var r = KZ.profile && KZ.profile.role; return r === "teacher" || r === "staff" ? "t" : "s"; }
  function visible(el) { if (!el) return false; var r = el.getBoundingClientRect(), cs = getComputedStyle(el); return cs.display !== "none" && cs.visibility !== "hidden" && (r.width > 0 || r.height > 0); }
  function steps() {
    var me = role(), out = [], seen = {};
    S.forEach(function (s) {
      if (s[3] !== "a" && s[3] !== me) return;
      if (!s[0]) { out.push({ el: null, t: s[1], d: s[2] }); return; }
      var el = document.querySelector(s[0]); if (!visible(el)) return;
      if (!el.textContent.trim() && !el.querySelector("img,svg,canvas,i") && getComputedStyle(el).position !== "fixed") return;
      var key = s[0] + me; if (seen[key]) return; seen[key] = 1;
      out.push({ el: el, t: s[1], d: s[2] });
    });
    return out;
  }
  var ov = null, ring = null, card = null, i = 0, list = [];
  function end() { if (ov) ov.remove(); if (ring) ring.remove(); if (card) card.remove(); ov = ring = card = null; document.removeEventListener("keydown", key); window.removeEventListener("resize", place); }
  function key(e) { if (e.key === "Escape") end(); if (e.key === "ArrowLeft") go(i + 1, 1); if (e.key === "ArrowRight") go(i - 1, -1); }
  function place() {
    var s = list[i]; if (!s || !card) return;
    var W = Math.min(340, innerWidth - 24);
    card.style.width = W + "px";
    if (!s.el) { ring.style.display = "none"; ov.style.background = "rgba(0,0,0,.6)"; card.style.left = (innerWidth - W) / 2 + "px"; card.style.top = Math.max(16, innerHeight / 2 - card.offsetHeight / 2) + "px"; return; }
    ov.style.background = "transparent"; ring.style.display = "block";
    var r = s.el.getBoundingClientRect(), p = 6;
    ring.style.left = (r.left - p) + "px"; ring.style.top = (r.top - p) + "px"; ring.style.width = (r.width + p * 2) + "px"; ring.style.height = (r.height + p * 2) + "px";
    var ch = card.offsetHeight || 180, top = r.bottom + 14; if (top + ch > innerHeight - 10) top = Math.max(10, r.top - ch - 14);
    var left = Math.max(12, Math.min(innerWidth - W - 12, r.left + r.width / 2 - W / 2));
    card.style.left = left + "px"; card.style.top = top + "px";
  }
  function onScreen(el) { var r = el.getBoundingClientRect(); return visible(el) && r.right > 4 && r.left < innerWidth - 4 && r.bottom > 4 && r.top < innerHeight - 4 && r.height < innerHeight * 0.9; }
  function go(n, dir) {
    if (n < 0) return; if (n >= list.length) { end(); try { localStorage.setItem("kz-tour-done-" + KZ.user.id, "1"); } catch (e) {} return; }
    i = n; var s = list[i];
    if (s.el) {
      if (!document.body.contains(s.el)) { go(n + (dir || 1), dir); return; }
      try { s.el.scrollIntoView({ block: "center", inline: "center", behavior: "instant" }); } catch (e) { s.el.scrollIntoView(); }
      // a target that is empty, hidden or still outside the screen is skipped instead of showing a box on nothing
      if (!onScreen(s.el)) { go(n + (dir || 1), dir); return; }
    }
    card.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><strong style="font-size:1.05rem">' + KZ.esc(s.t) + '</strong><span style="font-size:.8rem;opacity:.7">' + (i + 1) + " / " + list.length + '</span></div><p style="margin:8px 0 12px;line-height:1.7">' + KZ.esc(s.d) + '</p><div style="display:flex;gap:6px;justify-content:space-between;flex-wrap:wrap"><button type="button" class="btn btn-ghost sm" data-tq>إنهاء الجولة</button><span style="display:flex;gap:6px">' + (i ? '<button type="button" class="btn btn-ghost sm" data-tp>→ السابق</button>' : "") + '<button type="button" class="btn btn-primary sm" data-tn>' + (i === list.length - 1 ? "تمّ ✔" : "التالي ←") + "</button></span></div>";
    card.querySelector("[data-tq]").onclick = end; card.querySelector("[data-tn]").onclick = function () { go(i + 1, 1); };
    var pb = card.querySelector("[data-tp]"); if (pb) pb.onclick = function () { go(i - 1, -1); };
    requestAnimationFrame(place); setTimeout(place, 350);
  }
  KZ.guide = function (arr) { KZ._tourSteps = arr; try { KZ.startTour(); } finally { KZ._tourSteps = null; } };
  KZ.startTour = function (tries) {
    end(); var ask0 = document.getElementById("kzTourAsk"); if (ask0) ask0.remove();
    // wait until the page has really loaded its content, so the tour never points at empty places
    var app = document.getElementById("app");
    if (!KZ._tourSteps && (tries || 0) < 20 && app && (/جار[ٍِ]? التحميل/.test(app.textContent.slice(0, 200)) || !app.children.length)) { setTimeout(function () { KZ.startTour((tries || 0) + 1); }, 400); return; }
    try { window.scrollTo(0, 0); } catch (e) {}
    list = KZ._tourSteps || steps(); if (!list.length) return;
    ov = document.createElement("div"); ov.style.cssText = "position:fixed;inset:0;z-index:2147483000;background:transparent";
    ring = document.createElement("div"); ring.style.cssText = "position:fixed;z-index:2147483001;border:3px solid #D4AF37;border-radius:12px;box-shadow:0 0 0 9999px rgba(0,0,0,.6);pointer-events:none;transition:all .25s ease";
    card = document.createElement("div"); card.setAttribute("role", "dialog"); card.setAttribute("dir", "rtl");
    card.style.cssText = "position:fixed;z-index:2147483002;background:var(--surface,#fff);color:var(--text,#111);border:2px solid #D4AF37;border-radius:16px;padding:14px;box-shadow:0 14px 40px rgba(0,0,0,.45);font-family:Tajawal,sans-serif;transition:top .25s ease,left .25s ease";
    ov.onclick = function () { go(i + 1, 1); };
    document.body.appendChild(ov); document.body.appendChild(ring); document.body.appendChild(card);
    document.addEventListener("keydown", key); window.addEventListener("resize", place);
    go(0);
  };
  function ask() {
    try {
      if (!KZ.user) return;
      var page = (location.pathname.split("/").pop() || "").replace(".html", "");
      var demo = !!(KZ.profile && KZ.profile.username === "demo");
      var later = +(sessionStorage.getItem("kz-tour-later") || 0);
      if (later) { if (Date.now() < later) { setTimeout(ask, Math.min(later - Date.now() + 500, 600000)); return; } }
      else if (page !== "dashboard" && page !== "admin") return;
      if ((!demo && localStorage.getItem("kz-tour-never-" + KZ.user.id)) || sessionStorage.getItem("kz-tour-asked")) return;
      if (document.getElementById("kzTourAsk") || document.getElementById("kzTour")) return;
      if (document.querySelector(".lb-modal,#kzOp,#kzPhone,[role=dialog][aria-modal=true]")) { setTimeout(ask, 4000); return; }
      sessionStorage.setItem("kz-tour-asked", "1"); sessionStorage.removeItem("kz-tour-later");
      var first = !localStorage.getItem("kz-tour-done-" + KZ.user.id);
      var b = document.createElement("div"); b.id = "kzTourAsk"; b.setAttribute("dir", "rtl");
      b.style.cssText = "position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:19999;width:min(460px,94vw);background:var(--surface,#fff);color:var(--text,#111);border:2px solid #D4AF37;border-radius:16px;padding:14px;box-shadow:0 12px 36px rgba(0,0,0,.4);font-family:Tajawal,sans-serif";
      b.innerHTML = "<strong>" + (first ? "👋 أهلاً بك! هل تريد جولة سريعة تشرح لك الموقع؟" : "🧭 هل تريد جولة سريعة في الموقع؟") + '</strong><p style="margin:6px 0 10px;font-size:.9rem;opacity:.85">دقيقة واحدة تعرف فيها من أين تراجع، وتتواصل، وتدفع، وتغيّر بياناتك.</p><div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="btn btn-primary sm" data-y>نعم، ابدأ الجولة</button><button type="button" class="btn btn-ghost sm" data-l>⏰ ذكّرني لاحقاً</button><button type="button" class="btn btn-ghost sm" data-n>لا شكراً</button>' + (demo ? "" : '<button type="button" class="btn btn-ghost sm" data-never>لا تظهر مرة أخرى</button>') + "</div>";
      document.body.appendChild(b);
      b.querySelector("[data-y]").onclick = function () { b.remove(); KZ.startTour(); };
      b.querySelector("[data-n]").onclick = function () { b.remove(); };
      b.querySelector("[data-l]").onclick = function () { b.remove(); try { sessionStorage.removeItem("kz-tour-asked"); sessionStorage.setItem("kz-tour-later", String(Date.now() + 10 * 60000)); } catch (e) {} setTimeout(ask, 10 * 60000 + 500); KZ.toast("سنذكّرك بعد 10 دقائق ⏰"); };
      if (!demo) b.querySelector("[data-never]").onclick = function () { b.remove(); try { localStorage.setItem("kz-tour-never-" + KZ.user.id, "1"); } catch (e) {} KZ.toast("لن تظهر مرة أخرى. تستطيع فتح الجولة من زر ❓ في الأعلى."); };
    } catch (e) {}
  }
  var orig = KZ.shell;
  KZ.shell = function (active) {
    orig(active);
    try {
      var nav = document.querySelector("#appHeader nav.links"), look = document.getElementById("lookBtn");
      if (nav && !document.getElementById("tourBtn")) {
        var t = document.createElement("button"); t.id = "tourBtn"; t.type = "button"; t.className = "btn btn-ghost sm"; t.textContent = "❓"; t.title = "دليل الموقع (جولة)"; t.setAttribute("aria-label", "دليل الموقع"); t.style.color = "var(--cream)";
        t.onclick = function () { KZ.startTour(); };
        if (look) look.insertAdjacentElement("afterend", t); else nav.appendChild(t);
      }
    } catch (e) {}
    setTimeout(ask, 3500);
    setTimeout(function () { if (KZ.pushAsk) KZ.pushAsk(); }, 9000);
  };
})();

// ----- personal repeating routines: a surah / pages of the Quran, pages of a book, or any task, on chosen weekdays -----
(function () {
  var KZ = window.KZ; if (!KZ) return;
  var DAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
  var dayCache = null;
  KZ.routineDay = async function () { if (dayCache) return dayCache; var r = await KZ.sb.rpc("quran_today"); dayCache = r.data || new Date().toISOString().slice(0, 10); return dayCache; };
  function wd(day) { return new Date(day + "T00:00:00Z").getUTCDay(); }
  function daysTxt(d) { if (!d || !d.length || d.length === 7) return "كل يوم"; return d.slice().sort().map(function (x) { return DAYS[x]; }).join("، "); }
  KZ.routineDaysTxt = daysTxt;
  function canQuran() { return KZ.profile && (KZ.profile.role !== "student" || !KZ.on || KZ.on("p_quran")); }
  function canBook() { return KZ.profile && (KZ.profile.role !== "student" || !KZ.on || KZ.on("p_library")); }
  function linkOf(r) {
    if (r.kind === "quran") return "quran.html#mushaf=" + (r.page_from || 1) + (r.mushaf_id ? "&m=" + encodeURIComponent(r.mushaf_id) : "") + "&r=" + r.id;
    if (r.kind === "book" && r.item_id) return "library.html#read=" + r.item_id + "&r=" + r.id;
    return null;
  }
  KZ.routinesToday = async function () {
    try {
      if (!KZ.user) return null;
      var sb = KZ.sb, day = await KZ.routineDay(), w = wd(day);
      var rs = ((await sb.from("routines").select("*").eq("user_id", KZ.user.id).eq("active", true).order("id")).data || []).filter(function (r) {
        if (!(!r.days || !r.days.length || r.days.indexOf(w) >= 0)) return false;
        if (r.kind === "quran" && !canQuran()) return false;
        if (r.kind === "book" && !canBook()) return false;
        return true;
      });
      if (!rs.length) return { day: day, items: [], done: 0, total: 0 };
      var ids = rs.map(function (r) { return r.id; });
      var dn = {}; ((await sb.from("routine_done").select("routine_id").eq("day", day).in("routine_id", ids)).data || []).forEach(function (x) { dn[x.routine_id] = 1; });
      var books = rs.filter(function (r) { return r.kind === "book" && r.item_id; }).map(function (r) { return r.item_id; }), pg = {};
      if (books.length) ((await sb.from("lib_progress").select("item_id,page").eq("user_id", KZ.user.id).in("item_id", books)).data || []).forEach(function (x) { pg[x.item_id] = x.page; });
      var items = rs.map(function (r) {
        var sub = r.kind === "quran" ? (r.page_from ? "ص " + r.page_from + (r.page_to && r.page_to !== r.page_from ? "–" + r.page_to : "") : "") : r.kind === "book" ? (r.pages ? r.pages + " صفحات" : "") + " · من ص " + (pg[r.item_id] || 1) + " (حيث توقفت)" : (r.note || "");
        return { id: r.id, kind: r.kind, t: (r.kind === "quran" ? "📖 " : r.kind === "book" ? "📚 " : "✍️ ") + r.title, sub: sub, done: !!dn[r.id], link: linkOf(r) };
      });
      return { day: day, items: items, done: items.filter(function (x) { return x.done; }).length, total: items.length };
    } catch (e) { return null; }
  };
  KZ.routineMark = async function (id, done) {
    var day = await KZ.routineDay();
    var r = done ? await KZ.sb.from("routine_done").upsert({ routine_id: id, day: day, user_id: KZ.user.id }, { ignoreDuplicates: true }) : await KZ.sb.from("routine_done").delete().eq("routine_id", id).eq("day", day);
    if (r.error) { KZ.toast("تعذر الحفظ.", true); return false; }
    if (done) { KZ.toast("أحسنت، تقبّل الله ✅"); try { KZ.confetti && KZ.confetti(); } catch (e) {} }
    return true;
  };

  // manage dialog
  KZ.openRoutines = async function (onChange) {
    var sb = KZ.sb, esc = KZ.esc, QD = null, mush = [], books = [], list = [], edit = null;
    if (canQuran()) { try { await KZ.loadScript("quran-data.js"); QD = window.QDATA; } catch (e) {} mush = (await sb.from("quran_mushafs").select("id,title,is_default,active").order("sort")).data || []; mush = mush.filter(function (m) { return m.active; }); }
    if (canBook()) books = ((await sb.from("lib_items").select("id,title,kind,pages").in("kind", ["pdf", "audio"]).order("title").range(0, 499)).data || []);
    var ov = document.createElement("div");
    ov.style.cssText = "position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.55);display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:20px 10px";
    ov.innerHTML = '<div dir="rtl" style="background:var(--surface,#fff);color:var(--text,#111);border:2px solid #D4AF37;border-radius:16px;max-width:560px;width:100%;padding:16px;line-height:1.7"><div id="rtB"></div></div>';
    document.body.appendChild(ov);
    var B = ov.querySelector("#rtB");
    function close() { ov.remove(); if (onChange) onChange(); }
    ov.addEventListener("click", function (e) { if (e.target === ov) close(); });
    function surahEnd(i) { if (i >= 113) return 604; var ns = QD.surahs[i + 1][2], st = QD.pages[ns - 1]; return (st[0] === i + 2 && st[1] === 1) ? ns - 1 : ns; }
    async function load() { list = (await sb.from("routines").select("*").eq("user_id", KZ.user.id).order("id")).data || []; drawList(); }
    function drawList() {
      B.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center"><h2 style="margin:0;font-size:1.25rem">🔁 وِردي المتكرر</h2><button type="button" class="btn btn-ghost sm" id="rtX" aria-label="إغلاق">✕</button></div>' +
        '<p class="muted" style="margin:6px 0 10px">أضف شيئاً تفعله بانتظام (سورة الكهف كل جمعة، 10 صفحات من كتاب كل يوم...). يظهر تلقائياً في قائمة مهامك في أيامه، وزر «افتح» يأخذك إلى مكانه بالضبط.</p>' +
        '<button type="button" class="btn btn-primary" id="rtNew">➕ أضف وِرداً جديداً</button>' +
        '<div style="margin-top:12px">' + (list.length ? list.map(function (r) {
          return '<div style="display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid var(--line,#ddd);' + (r.active ? "" : "opacity:.55") + '"><div style="flex:1;min-width:0"><strong>' + (r.kind === "quran" ? "📖 " : r.kind === "book" ? "📚 " : "✍️ ") + esc(r.title) + '</strong><div class="muted" style="font-size:.85rem">' + esc(daysTxt(r.days)) + (r.active ? "" : " · متوقف") + '</div></div>' +
            '<button type="button" class="btn btn-ghost sm" data-ed="' + r.id + '">✏️</button><button type="button" class="btn btn-ghost sm" data-pa="' + r.id + '">' + (r.active ? "⏸" : "▶") + '</button><button type="button" class="btn btn-ghost sm" data-rm="' + r.id + '" aria-label="حذف">🗑</button></div>';
        }).join("") : '<p class="muted">لا يوجد وِرد متكرر بعد.</p>') + "</div>";
      B.querySelector("#rtX").onclick = close;
      B.querySelector("#rtNew").onclick = function () { edit = null; form(); };
      B.querySelectorAll("[data-ed]").forEach(function (x) { x.onclick = function () { edit = list.filter(function (r) { return String(r.id) === x.getAttribute("data-ed"); })[0]; form(); }; });
      B.querySelectorAll("[data-pa]").forEach(function (x) { x.onclick = async function () { var r = list.filter(function (y) { return String(y.id) === x.getAttribute("data-pa"); })[0]; await sb.from("routines").update({ active: !r.active }).eq("id", r.id); load(); }; });
      B.querySelectorAll("[data-rm]").forEach(function (x) { x.onclick = async function () { if (!confirm("حذف هذا الوِرد؟")) return; await sb.from("routines").delete().eq("id", x.getAttribute("data-rm")); load(); }; });
    }
    function form() {
      var r = edit || { kind: canQuran() ? "quran" : canBook() ? "book" : "custom", days: [], pages: 10 };
      var kinds = [];
      if (canQuran()) kinds.push(["quran", "📖 من القرآن"]);
      if (canBook()) kinds.push(["book", "📚 من كتاب"]);
      kinds.push(["custom", "✍️ مهمة أخرى"]);
      var daily = !r.days || !r.days.length || r.days.length === 7;
      B.innerHTML = '<h2 style="margin:0 0 8px;font-size:1.2rem">' + (edit ? "✏️ تعديل الوِرد" : "➕ وِرد متكرر جديد") + '</h2>' +
        '<div class="form"><label>ما نوعه؟</label><div class="btns" id="rtK">' + kinds.map(function (k) { return '<button type="button" class="btn ' + (k[0] === r.kind ? "btn-primary" : "btn-ghost") + ' sm" data-k="' + k[0] + '">' + k[1] + "</button>"; }).join("") + '</div>' +
        '<div id="rtF"></div>' +
        '<label style="margin-top:8px">متى؟</label><div class="btns"><button type="button" class="btn sm ' + (daily ? "btn-primary" : "btn-ghost") + '" id="rtDaily">كل يوم</button><button type="button" class="btn sm btn-ghost" id="rtFri">الجمعة فقط</button></div>' +
        '<div id="rtDays" style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">' + DAYS.map(function (d, i) { var on = !daily && r.days.indexOf(i) >= 0; return '<label style="display:flex;align-items:center;gap:4px;border:1px solid var(--line,#ccc);border-radius:10px;padding:4px 8px;font-weight:600"><input type="checkbox" data-d="' + i + '"' + (on ? " checked" : "") + ' style="width:18px;height:18px;margin:0"> ' + d + "</label>"; }).join("") + '</div>' +
        '<div class="muted" style="font-size:.85rem;margin-top:4px">لا تختر أي يوم = كل يوم.</div>' +
        '<div class="btns" style="margin-top:12px"><button type="button" class="btn btn-primary" id="rtSave">💾 حفظ</button><button type="button" class="btn btn-ghost" id="rtBack">رجوع</button></div></div>';
      var kind = r.kind;
      function fields() {
        var F = B.querySelector("#rtF"), h = "";
        if (kind === "quran") {
          if (!QD) { F.innerHTML = '<div class="warnbox">تعذر تحميل بيانات المصحف.</div>'; return; }
          h += '<label>المصحف</label><select id="rtM" data-nosearch>' + mush.map(function (m) { return '<option value="' + esc(m.id) + '"' + ((r.mushaf_id ? r.mushaf_id === m.id : m.is_default) ? " selected" : "") + ">" + esc(m.title) + "</option>"; }).join("") + '</select>' +
            '<label>السورة</label><select id="rtS" data-nosearch><option value="">— أو اختر صفحات بالأسفل —</option>' + QD.surahs.map(function (s, i) { return '<option value="' + i + '"' + (r.surah === i + 1 ? " selected" : "") + ">" + (i + 1) + ". " + esc(s[0]) + "</option>"; }).join("") + '</select>' +
            '<div style="display:flex;gap:8px"><div style="flex:1"><label>من صفحة</label><input id="rtA" type="number" min="1" max="604" value="' + (r.page_from || "") + '"></div><div style="flex:1"><label>إلى صفحة</label><input id="rtZ" type="number" min="1" max="604" value="' + (r.page_to || "") + '"></div></div>';
        } else if (kind === "book") {
          h += books.length ? '<label>الكتاب (من مكتبتك ومكتبة الموقع)</label><select id="rtI">' + books.map(function (b) { return '<option value="' + b.id + '"' + (r.item_id === b.id ? " selected" : "") + ">" + (b.kind === "audio" ? "🎧 " : "📘 ") + esc(b.title) + "</option>"; }).join("") + '</select><label>كم صفحة كل مرة؟</label><input id="rtP" type="number" min="1" max="500" value="' + (r.pages || 10) + '">' : '<div class="infobox">لا توجد كتب متاحة لك في المكتبة بعد.</div>';
        } else {
          h += '<label>ما المهمة؟</label><input id="rtT" maxlength="160" value="' + esc(r.kind === "custom" ? r.title || "" : "") + '" placeholder="مثال: أستمع لحلقة بودكاست إنجليزي"><label>ملاحظة (اختياري)</label><input id="rtN" maxlength="300" value="' + esc(r.note || "") + '">';
        }
        F.innerHTML = h;
        var S = B.querySelector("#rtS");
        if (S) S.onchange = function () { if (this.value === "") return; var i = +this.value; B.querySelector("#rtA").value = QD.surahs[i][2]; B.querySelector("#rtZ").value = surahEnd(i); };
      }
      fields();
      B.querySelectorAll("[data-k]").forEach(function (b) { b.onclick = function () { kind = b.getAttribute("data-k"); B.querySelectorAll("[data-k]").forEach(function (x) { x.className = "btn sm " + (x === b ? "btn-primary" : "btn-ghost"); }); fields(); }; });
      var cks = B.querySelectorAll("[data-d]"), dly = B.querySelector("#rtDaily");
      function syncDaily() { var any = Array.prototype.some.call(cks, function (c) { return c.checked; }); dly.className = "btn sm " + (any ? "btn-ghost" : "btn-primary"); }
      cks.forEach(function (c) { c.onchange = syncDaily; });
      dly.onclick = function () { cks.forEach(function (c) { c.checked = false; }); syncDaily(); };
      B.querySelector("#rtFri").onclick = function () { cks.forEach(function (c) { c.checked = c.getAttribute("data-d") === "5"; }); syncDaily(); };
      B.querySelector("#rtBack").onclick = drawList;
      B.querySelector("#rtSave").onclick = async function () {
        var days = Array.prototype.filter.call(cks, function (c) { return c.checked; }).map(function (c) { return +c.getAttribute("data-d"); });
        if (days.length === 7) days = [];
        var row = { kind: kind, days: days, mushaf_id: null, surah: null, page_from: null, page_to: null, item_id: null, pages: null, note: null };
        if (kind === "quran") {
          var a = +B.querySelector("#rtA").value, z = +B.querySelector("#rtZ").value || a, si = B.querySelector("#rtS").value;
          if (!a || a < 1 || a > 604 || z < a || z > 604) { KZ.toast("اختر سورة أو اكتب صفحات صحيحة (1–604).", true); return; }
          row.mushaf_id = (B.querySelector("#rtM") || {}).value || null; row.page_from = a; row.page_to = z;
          if (si !== "") { row.surah = +si + 1; row.title = "سورة " + QD.surahs[+si][0]; } else row.title = a === z ? "صفحة " + a + " من المصحف" : "الصفحات " + a + "–" + z + " من المصحف";
        } else if (kind === "book") {
          var I = B.querySelector("#rtI"); if (!I) { KZ.toast("لا يوجد كتاب لاختياره.", true); return; }
          var bk = books.filter(function (b) { return String(b.id) === I.value; })[0], p = Math.max(1, Math.min(500, +B.querySelector("#rtP").value || 10));
          row.item_id = bk.id; row.pages = p; row.title = bk.title + " — " + p + (p <= 10 ? " صفحات" : " صفحة");
        } else {
          var t = B.querySelector("#rtT").value.trim(); if (!t) { KZ.toast("اكتب المهمة.", true); return; }
          row.title = t; row.note = B.querySelector("#rtN").value.trim() || null;
        }
        var res = edit ? await sb.from("routines").update(row).eq("id", edit.id) : await sb.from("routines").insert(row);
        if (res.error) { KZ.toast(/too many/.test(res.error.message) ? "الحد الأقصى 30 وِرداً." : "تعذر الحفظ: " + res.error.message, true); return; }
        KZ.toast("حُفظ ✅ سيظهر في قائمة مهامك في أيامه.");
        load();
      };
    }
    load();
  };

  // banner on the page a routine opened (quran.html#mushaf=..&r=ID, library.html#read=..&r=ID)
  async function banner() {
    var m = /[#&]r=(\d+)/.exec(location.hash || ""), old = document.getElementById("kzRtBan");
    if (!m) { if (old) old.remove(); return; }
    if (old && old.getAttribute("data-id") === m[1]) return;
    if (old) old.remove();
    if (!KZ.user) return;
    var r = (await KZ.sb.from("routines").select("*").eq("id", m[1]).maybeSingle()).data; if (!r) return;
    var day = await KZ.routineDay(), done = !!((await KZ.sb.from("routine_done").select("routine_id").eq("routine_id", r.id).eq("day", day)).data || []).length;
    var b = document.createElement("div"); b.id = "kzRtBan"; b.setAttribute("data-id", r.id); b.dir = "rtl";
    b.style.cssText = "position:fixed;z-index:100001;left:50%;transform:translateX(-50%);bottom:14px;width:min(520px,94vw);background:#0B1F44;color:#F8F4E9;border:2px solid #D4AF37;border-radius:14px;padding:10px 12px;box-shadow:0 8px 30px rgba(0,0,0,.45);display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-family:Tajawal,sans-serif";
    var sub = r.kind === "book" ? "اقرأ " + (r.pages || "") + " صفحات، والكتاب يحفظ مكانك تلقائياً." : r.kind === "quran" ? "ص " + r.page_from + (r.page_to !== r.page_from ? "–" + r.page_to : "") : "";
    b.innerHTML = '<div style="flex:1;min-width:0"><strong>🔁 ' + KZ.esc(r.title) + '</strong><div style="font-size:.85rem;opacity:.85">' + KZ.esc(sub) + "</div></div>" +
      (done ? '<span style="font-weight:700">تمّ اليوم ✅</span>' : '<button type="button" class="btn btn-primary sm" id="kzRtDone">أنجزتُها ✔</button>') + '<button type="button" class="btn btn-ghost sm" id="kzRtX" aria-label="إخفاء" style="color:#F8F4E9">✕</button>';
    document.body.appendChild(b);
    b.querySelector("#kzRtX").onclick = function () { b.remove(); };
    var d = b.querySelector("#kzRtDone"); if (d) d.onclick = async function () { d.disabled = true; if (await KZ.routineMark(r.id, true)) { d.outerHTML = '<span style="font-weight:700">تمّ اليوم ✅</span>'; } else d.disabled = false; };
  }
  window.addEventListener("hashchange", function () { setTimeout(banner, 300); });
  var t = 0, iv = setInterval(function () { if (KZ.user) { clearInterval(iv); banner(); } else if (++t > 40) clearInterval(iv); }, 300);
})();

// ----- payment / bank details the teacher chose for this student (payments page, and the dashboard of a new waiting student) -----
(function () {
  var KZ = window.KZ; if (!KZ) return;
  KZ.payMethods = async function (box, opts) {
    try {
      if (!box) return;
      var r = await KZ.sb.rpc("my_pay_methods"); var L = r.data || [];
      if (r.error || !L.length) { box.innerHTML = ""; return; }
      var esc = KZ.esc;
      box.innerHTML = '<div class="tile" style="margin-top:14px;border:2px solid #D4AF37"><h2 style="margin-top:0">🏦 طريقة الدفع</h2><p class="muted" style="margin-top:0">حوّل المبلغ إلى أحد الحسابات التالية، ثم أرسل صورة الإيصال' + (/payments/.test(location.pathname) ? " من الأسفل." : ' من صفحة <a href="payments.html">الدفع</a>.') + "</p>" +
        L.map(function (m, i) { return '<div class="tile" style="margin-top:8px"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><strong>' + esc(m.title) + '</strong><button type="button" class="btn btn-ghost sm" data-pmc="' + i + '">📋 نسخ</button></div><div style="white-space:pre-wrap;margin-top:6px;line-height:1.9" dir="auto">' + esc(m.details) + "</div></div>"; }).join("") + "</div>";
      box.querySelectorAll("[data-pmc]").forEach(function (b) { b.onclick = async function () { var m = L[+b.getAttribute("data-pmc")]; try { await navigator.clipboard.writeText(m.title + " — " + m.details); KZ.toast("نُسخت ✅"); } catch (e) { KZ.toast("لم يتم النسخ. انسخ النص يدوياً.", true); } }; });
    } catch (e) {}
  };
  // the dashboard of a waiting (pending) student
  var tries = 0, iv = setInterval(function () { var b = document.getElementById("kzPayM"); if (b && !/payments/.test(location.pathname)) { clearInterval(iv); KZ.payMethods(b); } else if (++tries > 40) clearInterval(iv); }, 300);
})();

// ----- global search (🔎 in the top bar, Ctrl+K or "/"): pages, actions and lessons for students and the teacher -----
(function () {
  var KZ = window.KZ; if (!KZ) return;
  function norm(s) { return String(s || "").toLowerCase().replace(/[ً-ْٰـ]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي").replace(/[٠-٩]/g, function (c) { return c.charCodeAt(0) - 1632; }).replace(/\s+/g, " ").trim(); }
  var ORD = { "الاول": 1, "اول": 1, "الثاني": 2, "ثاني": 2, "الثالث": 3, "الرابع": 4, "الخامس": 5, "السادس": 6, "السابع": 7, "الثامن": 8, "التاسع": 9, "العاشر": 10 };
  // [title, link, keywords, who: s=student t=teacher a=all, page that must be visible in the menu (optional)]
  var P = [
    ["🏠 لوحتي (الصفحة الرئيسية)", "dashboard.html", "الرئيسيه لوحتي البدايه home dashboard مهامي اليوم", "s"],
    ["📚 دروسي", "dashboard.html#lessons", "دروس الدرس الدروس lessons lesson القصه الواجب", "s"],
    ["✏️ تغيير اسمي", "account.html", "اسم الاسم تغيير الاسم تعديل الاسم اسمي name", "s"],
    ["🔑 حسابي وكلمة المرور", "account.html", "حسابي كلمه المرور الباسورد password حساب رقم", "a"],
    ["💳 الدفع وإرسال الإيصال", "payments.html", "دفع الدفع ادفع اشتراك ايصال تحويل بنك حساب بنكي فلوس مبلغ تاجيل payment pay", "s", "payments.html"],
    ["🃏 مراجعة الكلمات (البطاقات)", "review.html", "مراجعه كلمات بطاقات review cards حفظ الكلمات", "s", "review.html"],
    ["💬 رسائلي مع المعلم", "messages.html", "رسائل رساله المعلم تواصل محادثه شكوى messages", "s", "messages.html"],
    ["🤝 أصدقائي", "friends.html", "اصدقاء صديق friends", "s", "friends.html"],
    ["👥 المجتمع والدردشة", "community.html", "مجتمع دردشه غرفه لقب شخصيتي ايموجي community chat", "a", "community.html"],
    ["✅ مهامي", "tasks.html", "مهام مهمه tasks تسليم", "s", "tasks.html"],
    ["✍️🎤 الكتابة والمحادثة", "skills.html", "كتابه محادثه مهارات skills writing speaking", "s", "skills.html"],
    ["📝 الامتحانات", "exams.html", "امتحان امتحانات اختبار exams test", "s", "exams.html"],
    ["🗳 مواعيد الحصص والتصويت", "schedule.html", "مواعيد موعد الحصص تصويت وقت الحصه schedule vote", "a", "schedule.html"],
    ["🎥 الحصص المباشرة", "live.html", "حصه مباشره زوم رابط الحصه live zoom", "a", "live.html"],
    ["🎓 شهاداتي", "certificates.html", "شهاده شهادات certificate", "s", "certificates.html"],
    ["📅 حضوري", "attendance.html", "حضور غياب attendance", "s", "attendance.html"],
    ["📖 القرآن: وردي اليوم", "quran.html#today", "قران ورد وردي اليوم حفظ مراجعه quran", "a", "quran.html"],
    ["📖 المصحف (من حيث توقفت)", "quran.html#mushaf=bm", "مصحف قراءه تلاوه علامه mushaf", "a", "quran.html"],
    ["🌅 الأذكار (الصباح والمساء والنوم…)", "quran.html#azkar", "اذكار الصباح المساء النوم الاستيقاظ بعد الصلاه تسبيح azkar", "a", "quran.html"],
    ["🤲 الأدعية", "quran.html#duas", "ادعيه دعاء duas", "a", "quran.html"],
    ["🧠 الحفظ والمراجعة (القرآن)", "quran.html#memo", "حفظ القران مراجعه المحفوظ تسميع", "a", "quran.html"],
    ["🧠 ألعاب الذهن والذاكرة", "brain.html", "العاب لعبه ذهن ذاكره الغاز لغز تفكير منطق تركيز سودوكو brain games", "a", "brain.html"],
    ["📚 المكتبة والنوادي", "library.html", "مكتبه كتاب كتب نادي قراءه library books", "a", "library.html"],
    ["🎯 IELTS / TOEFL", "examprep.html", "ايلتس توفل ielts toefl", "s", "examprep.html"],
    ["🧑‍🏫 لوحة المعلم", "admin.html#students", "لوحه المعلم الادمن admin", "t"],
    ["🔁 مراجعة الدروس السابقة (في الحصة)", "#do=recap", "مراجعه الدروس السابقه كلمات بطاقات اسئله شفهيه review recap", "t"],
    ["📝 طلبات تغيير الأسماء", "account.html", "طلبات الاسماء تغيير اسم الطلاب name requests", "t"]
  ];
  var T = [["perf", "📈 أداء الطلاب", "اداء"], ["students", "👥 الطلاب", "طالب اضافه طالب حسابات ارشفه قبول جدد"], ["applications", "📥 الطلبات", "طلبات انضمام"], ["groups", "👥 مجموعات الطلاب", "مجموعه"], ["attendance", "📅 الحضور", "حضور غياب"], ["follow", "🔎 متابعة الطلاب", "متابعه"],
    ["lessons", "📚 الدروس (فتح وإغلاق)", "دروس فتح درس اغلاق صوت ملفات"], ["tests", "📝 الاختبارات", "اختبار"], ["results", "📊 النتائج", "نتائج درجات"], ["lsearch", "🔍 بحث الدروس", "بحث"], ["cardextra", "🃏 كلمات إضافية", "كلمات"], ["cardlayout", "🃏 شكل البطاقات", "بطاقات"],
    ["skillcourse", "✍️🎤 دورتا الكتابة والمحادثة", "كتابه محادثه"], ["skillexams", "📝 امتحانات المهارات", "امتحان"], ["skillgrade", "✅ تصحيح التمارين", "تصحيح"], ["examprep", "🎯 IELTS / TOEFL", "ايلتس توفل"],
    ["dtasks", "✅ مهام الطلاب اليومية", "مهام"], ["daily", "🗓 المهام الإلزامية", "الزاميه"], ["bookings", "📅 حجوزات المحادثة", "حجز"], ["events", "🔔 أحداث الطلاب", "كلمه المرور احداث"], ["surveys", "📋 الاستبيانات", "استبيان استطلاع"], ["opinions", "⭐ آراء الطلاب", "اراء رأي"],
    ["feedback", "📝 تقييمات الدروس", "تقييم"], ["upgrades", "🚀 طلبات الترقية", "ترقيه"], ["leaderboard", "🏆 لوحة المتميزين", "متميزين"], ["messages", "💬 الرسائل", "رسائل"], ["news", "📣 الإعلانات", "اعلان"], ["tasks", "✍️ مهام الطلاب", "مهام"], ["speaking", "🎤 المحادثة", "محادثه"],
    ["ideas", "💡 اقتراحات وتصويتات", "اقتراح"], ["fluency", "🔁 الطلاقة والجهد", "طلاقه تكرار"], ["friends", "🤝 الأصدقاء", "اصدقاء"], ["certs", "🎓 الشهادات", "شهاده"], ["payments", "💳 المدفوعات ومعلومات البنك", "دفع بنك حساب بنكي ايصال"],
    ["designer", "🎨 تصميم الموقع", "تصميم"], ["texts", "🔤 النصوص", "نصوص"], ["courses", "📢 الدورات والإعلانات", "دورات"], ["themes", "🎨 الألوان والثيمات", "الوان"], ["features", "🔘 الميزات (إظهار وإخفاء)", "ميزات اظهار اخفاء"],
    ["settings", "⚙️ المستويات", "مستويات اعدادات"], ["devices", "📱 الأجهزة المسموحة", "اجهزه"], ["staff", "👩‍🏫 المعلمون والصلاحيات", "معلم مساعد صلاحيات"], ["audit", "🕵️ مراقبة المراسلات", "مراقبه"]];
  var lessons = null;
  function role() { return KZ.profile ? KZ.profile.role : "student"; }
  function visible(page) {
    if (!page || role() !== "student") return true;
    var a = document.querySelector('#appHeader a[href^="' + page + '"]'); if (!a) return false;
    try { return getComputedStyle(a).display !== "none" && !a.hidden; } catch (e) { return true; }
  }
  function items() {
    var r = role(), isT = r === "teacher" || r === "staff", out = [];
    P.forEach(function (p) { if ((p[3] === "s" && isT) || (p[3] === "t" && !isT)) return; if (!visible(p[4])) return; out.push({ t: p[0], u: p[1], k: norm(p[0] + " " + p[2]) }); });
    if (isT) T.forEach(function (x) { out.push({ t: x[1] + " (لوحة المعلم)", u: "admin.html#" + x[0], k: norm(x[1] + " " + x[2] + " " + x[0] + " لوحه المعلم") }); });
    return out;
  }
  async function loadLessons() {
    if (lessons) return lessons;
    try { var r = await KZ.sb.from("lessons").select("id,level,num,title").order("level").order("num").range(0, 999); lessons = r.data || []; } catch (e) { lessons = []; }
    return lessons;
  }
  function lessonHits(q) {
    if (!lessons || !lessons.length) return [];
    var lv = (q.match(/\b([abc][12])\b/i) || [])[1], n = (q.replace(/\b[abc][12]\b/ig, " ").match(/(\d{1,2})/) || [])[1], words = norm(q).split(" ");
    if (!n) words.forEach(function (w) { if (ORD[w]) n = ORD[w]; });
    var isLessonQ = /lesson|درس|الدرس|دروس|\bl\d/i.test(q) || lv;
    if (!isLessonQ && !n) { var nq = norm(q); if (nq.length < 3) return []; return lessons.filter(function (l) { return norm(l.title).indexOf(nq) >= 0; }).slice(0, 5).map(fmt); }
    return lessons.filter(function (l) { return (!lv || l.level.toLowerCase() === lv.toLowerCase()) && (!n || +l.num === +n); }).slice(0, 8).map(fmt);
    function fmt(l) { return { t: "📘 " + l.level + " · الدرس " + l.num + (l.title ? " — " + l.title : ""), u: "lesson.html?id=" + encodeURIComponent(l.id), k: "" }; }
  }
  function search(q) {
    var nq = norm(q), toks = nq.split(" ").filter(Boolean), res = [];
    if (!toks.length) return items().slice(0, 10);
    items().forEach(function (it) { var sc = 0; toks.forEach(function (t) { if (it.k.indexOf(t) >= 0) sc += t.length > 2 ? 2 : 1; }); if (sc) res.push([sc, it]); });
    res.sort(function (a, b) { return b[0] - a[0]; });
    return lessonHits(q).concat(res.map(function (x) { return x[1]; })).slice(0, 14);
  }
  var ov = null, sel = 0, cur = [];
  KZ.openSearch = function () {
    if (ov) { ov.querySelector("input").focus(); return; }
    loadLessons().then(function () { if (ov) draw(); });
    var isStaff = KZ.profile && (KZ.profile.role === "teacher" || KZ.profile.role === "staff");
    if (isStaff && !KZ._stuList) { KZ._stuList = []; KZ.sb.from("profiles").select("id,full_name,username,level,status,phone").eq("role", "student").limit(1000).then(function (r) { KZ._stuList = r.data || []; if (ov) draw(); }); }
    function nz(t) { return String(t || "").toLowerCase().replace(/[ً-ْـ]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي"); }
    function stuMatch(q) { q = nz(q).trim(); if (!isStaff || q.length < 2) return []; var ws = q.split(/\s+/); return (KZ._stuList || []).filter(function (p) { var h = nz((p.full_name || "") + " " + (p.username || "") + " " + (p.phone || "") + " " + (p.level || "")); return ws.every(function (w) { return h.indexOf(w) >= 0; }); }).slice(0, 8).map(function (p) { return { t: "👤 " + (p.full_name || p.username) + " · " + (p.username || "") + " · " + (p.level || "") + (p.status && p.status !== "active" ? " · " + p.status : ""), u: "admin.html#students", stu: p.username }; }); }
    ov = document.createElement("div"); ov.id = "kzSearch";
    ov.style.cssText = "position:fixed;inset:0;z-index:100002;background:rgba(0,0,0,.5);display:flex;justify-content:center;align-items:flex-start;padding:60px 12px 12px";
    ov.innerHTML = '<div dir="rtl" role="dialog" aria-label="بحث في الموقع" style="width:min(620px,100%);background:var(--surface,#fff);color:var(--text,#111);border:2px solid #D4AF37;border-radius:16px;box-shadow:0 18px 50px rgba(0,0,0,.45);overflow:hidden"><div style="display:flex;gap:8px;align-items:center;padding:10px 12px;border-bottom:1px solid var(--line,#ddd)"><span style="font-size:1.2rem">🔎</span><input id="kzSQ" type="search" autocomplete="off" placeholder="ابحث: اسم طالب أو رقمه، الدفع، A2 lesson 1، الأذكار..." style="flex:1;min-width:0;border:0;outline:0;background:transparent;font-size:1.05rem;color:inherit;padding:6px 0"><button type="button" class="btn btn-ghost sm" id="kzSX" aria-label="إغلاق">✕</button></div><div id="kzSL" role="listbox" style="max-height:min(60vh,460px);overflow:auto;padding:6px"></div><div style="padding:6px 12px;font-size:.78rem;opacity:.7;border-top:1px solid var(--line,#ddd)">↑ ↓ للتنقل · Enter للفتح · Esc للإغلاق · اختصار: Ctrl+K</div></div>';
    document.body.appendChild(ov);
    var inp = ov.querySelector("#kzSQ");
    function close() { if (ov) { ov.remove(); ov = null; } }
    function draw() {
      if (!ov) return;
      cur = search(inp.value).concat(stuMatch(inp.value)); if (sel >= cur.length) sel = 0;
      var L = ov.querySelector("#kzSL");
      L.innerHTML = cur.length ? cur.map(function (it, i) { return '<a href="' + it.u + '" role="option" data-i="' + i + '" aria-selected="' + (i === sel) + '" style="display:block;padding:10px 12px;border-radius:10px;text-decoration:none;color:inherit;' + (i === sel ? "background:rgba(212,175,55,.22);" : "") + '">' + KZ.esc(it.t) + "</a>"; }).join("") : '<p style="padding:10px;opacity:.75">لا نتائج. جرّب كلمة أخرى مثل: الدفع، الاسم، درس 3.</p>';
      L.querySelectorAll("[data-i]").forEach(function (a) { a.onmouseenter = function () { sel = +a.getAttribute("data-i"); mark(); }; a.onclick = function () { go(+a.getAttribute("data-i")); return false; }; });
    }
    function mark() { ov.querySelectorAll("[data-i]").forEach(function (a, i) { a.setAttribute("aria-selected", String(i === sel)); a.style.background = i === sel ? "rgba(212,175,55,.22)" : ""; }); var a = ov.querySelector('[data-i="' + sel + '"]'); if (a) a.scrollIntoView({ block: "nearest" }); }
    function go(i) { var it = cur[i]; if (!it) return; if (it.stu) { try { sessionStorage.setItem("kz-find-stu", it.stu); } catch (e) {} } close(); var here = location.pathname.split("/").pop() || "index.html", tgt = it.u.split("#")[0].split("?")[0]; if (tgt === here && it.u.indexOf("#") >= 0 && it.u.indexOf("?") < 0) location.hash = it.u.split("#")[1]; else location.href = it.u; }
    inp.addEventListener("input", function () { sel = 0; draw(); });
    inp.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); sel = Math.min(cur.length - 1, sel + 1); mark(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); sel = Math.max(0, sel - 1); mark(); }
      else if (e.key === "Enter") { e.preventDefault(); go(sel); }
      else if (e.key === "Escape") { close(); }
    });
    ov.addEventListener("click", function (e) { if (e.target === ov) close(); });
    ov.querySelector("#kzSX").onclick = close;
    draw(); inp.focus();
  };
  document.addEventListener("keydown", function (e) {
    if (!KZ.user) return;
    var tg = e.target && e.target.tagName, typing = tg === "INPUT" || tg === "TEXTAREA" || tg === "SELECT" || (e.target && e.target.isContentEditable);
    if ((e.ctrlKey || e.metaKey) && (e.key === "k" || e.key === "K")) { e.preventDefault(); KZ.openSearch(); }
    else if (e.key === "/" && !typing && !ov) { e.preventDefault(); KZ.openSearch(); }
  });
  var orig = KZ.shell;
  KZ.shell = function (active) {
    orig.apply(this, arguments);
    try {
      var nav = document.querySelector("#appHeader nav.links");
      if (nav && !document.getElementById("searchBtn")) {
        var b = document.createElement("button"); b.id = "searchBtn"; b.type = "button"; b.className = "btn btn-ghost sm"; b.textContent = "🔎 بحث"; b.title = "ابحث في الموقع (Ctrl+K)"; b.setAttribute("aria-label", "بحث في الموقع"); b.style.color = "var(--cream)";
        b.onclick = function () { KZ.openSearch(); };
        var look = document.getElementById("lookBtn"); if (look) look.insertAdjacentElement("beforebegin", b); else nav.insertBefore(b, nav.firstChild);
      }
    } catch (e) {}
  };
})();

// ----- show the floating buttons (bell, whiteboard, recorder, to-do, pen, timer) at once on every page,
//       from the login saved on this device, instead of waiting for the full login check (slow on phones) -----
(function () {
  var KZ = window.KZ; if (!KZ || !KZ.sb) return;
  if (/(login|reset|verify|check)\.html/.test(location.pathname)) return;
  function mountAll() {
    try { KZ.mountBellButton(); } catch (e) {}
    try { KZ.mountBoardButton(); } catch (e) {}
    try { KZ.mountRecorderButton(); } catch (e) {}
    try { KZ.mountTodoButton && KZ.mountTodoButton(); } catch (e) {}
    try { KZ.mountPenButton && KZ.mountPenButton(); } catch (e) {}
    try { KZ.mountTimerButton && KZ.mountTimerButton(); } catch (e) {}
  }
  async function early() {
    try {
      if (KZ.user && KZ.profile) return;
      var lite = null; try { lite = JSON.parse(localStorage.getItem("kz-prof-lite") || "null"); } catch (e) {}
      if (!lite || !lite.id) return;
      var s = await KZ.sb.auth.getSession(), u = s && s.data && s.data.session && s.data.session.user;
      if (!u || u.id !== lite.id || (KZ.user && KZ.profile)) return;
      if (lite.role === "student" && lite.status === "stopped") return;
      if (!KZ.user) KZ.user = u;
      if (!KZ.profile) KZ.profile = lite;
      mountAll();
    } catch (e) {}
  }
  KZ.remountFabs = mountAll;
  if (document.body) early(); else document.addEventListener("DOMContentLoaded", early);
  // watchdog: if any page script ever wipes a floating button (a re-render, a reader, a page turn) bring it back within 2 seconds
  setInterval(function () {
    try {
      if (!KZ.user || !document.body) return;
      if (KZ.profile && KZ.profile.role === "student" && KZ.profile.status === "stopped") return;
      if (["kzBell", "kzrFab", "kzbFab", "kzTodo", "kzPen", "kzTimFab"].some(function (i) { return !document.getElementById(i); })) mountAll();
    } catch (e) {}
  }, 2000);
})();

// ----- teacher class tools on a lesson page: 📋 roll call for the lesson's level (saved to attendance at once) and 🎲 random pick among today's present students -----
(function () {
  var KZ = window.KZ; if (!KZ) return;
  // ----- today's present students fill the player list of the class exercises and the grammar corner -----
  var rosterNames = [], rosterFrames = [];
  // runs INSIDE the exercise page (same origin): it uses that page's own students list
  function fillPage(names) {
    var G = {}; try { G = JSON.parse(localStorage.getItem("kz_gender") || "{}"); } catch (e) {}
    var old = {}; students.forEach(function (s) { old[s.name] = s; });
    students = names.map(function (n) { var o = old[n]; return o ? o : { name: n, gender: G[n] || (/[ةه]$/.test(n.split(" ")[0]) && !/^(عبدالله|طه)/.test(n) ? "girl" : "boy"), points: 0 }; });
    var c = document.getElementById("count"); if (c) { c.max = Math.max(15, names.length); c.value = names.length; }
    renderRoster();
    var ses = document.getElementById("session"); if (ses && !ses.classList.contains("hidden") && typeof renderBoard === "function") renderBoard();
    var box = document.getElementById("roster");
    if (box && !box.dataset.kzG) { box.dataset.kzG = "1"; box.addEventListener("change", function (e) { var m = /^g(\d+)$/.exec(e.target.id || ""); if (!m) return; var i = +m[1], inp = document.getElementById("n" + i); students[i].gender = e.target.value; try { var g = JSON.parse(localStorage.getItem("kz_gender") || "{}"); g[inp.value] = e.target.value; localStorage.setItem("kz_gender", JSON.stringify(g)); } catch (x) {} }); }
  }
  function fillFrame(fr) {
    try { var w = fr.contentWindow; if (rosterNames.length < 2 || !w || !w.document.getElementById("roster")) return; w.eval("(" + fillPage + ")(" + JSON.stringify(rosterNames) + ")"); } catch (e) { console.warn("roster", e); }
  }
  KZ.rosterFrame = function (fr) { if (rosterFrames.indexOf(fr) < 0) rosterFrames.push(fr); fillFrame(fr); };
  KZ.rosterSet = function (people) {
    var firsts = {}, clean = function (p) { return String(p.full_name || p.username || "").replace(/[<>"'`\\]/g, "").trim().split(/\s+/); };
    people.forEach(function (p) { var f = clean(p)[0]; firsts[f] = (firsts[f] || 0) + 1; });
    var names = people.map(function (p) { var w = clean(p); return firsts[w[0]] > 1 ? w.slice(0, 2).join(" ") : w[0]; }).filter(Boolean);
    if (names.join("|") === rosterNames.join("|")) return;
    rosterNames = names; rosterFrames = rosterFrames.filter(function (f) { return f.isConnected; }); rosterFrames.forEach(fillFrame);
  };

  KZ.classTools = async function (level) {
    try {
      if (!level || !KZ.profile || KZ.profile.role !== "teacher" || document.getElementById("kzAttFab")) return;
      var sb = KZ.sb, esc = KZ.esc;
      var d = new Date(), day = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
      var studs = [], att = {}, loaded = false;
      function norm(s) { return String(s || "").toLowerCase().replace(/[ً-ْ]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي"); }
      var pts = {}, ptsOk = true, ptsView = "total", rules = null, rulesOpen = false;
      var RULES0 = "➕ حضر في الوقت: نقطة (تُضاف تلقائياً من التحضير)\n➕ فاز بالمسابقة: نقطة\n✖ المشاركة أو الإجابة الصحيحة وحدها: بدون نقطة";
      async function loadRules() { if (rules !== null) return; var r = await sb.from("teacher_settings").select("value").eq("key", "points_rules").maybeSingle(); rules = (r.data && r.data.value) || RULES0; }
      async function afterAtt() { KZ.rosterSet(present()); await loadPts(); redraw(); }
      async function loadPts() { var r = await sb.rpc("points_totals", { p_level: level }); ptsOk = !r.error; if (r.error) return; pts = {}; (r.data || []).forEach(function (x) { pts[x.user_id] = { total: x.total, month: x.month, today: x.today }; }); }
      function pt(id) { return pts[id] || (pts[id] = { total: 0, month: 0, today: 0 }); }
      var ptBusy = {};
      async function addPts(uid, delta) {
        if (ptBusy[uid]) return; ptBusy[uid] = 1;
        var r = await sb.from("points_log").insert({ user_id: uid, level: level, delta: delta });
        ptBusy[uid] = 0;
        if (r.error) { KZ.toast("تعذّر حفظ النقطة.", true); return; }
        var p = pt(uid); p.total += delta; p.month += delta; p.today += delta;
        redraw();
      }
      function ptBtns(id) { var b = function (d, lab, col) { return '<button type="button" data-pt="' + d + ":" + id + '" aria-label="' + (d > 0 ? "أضف نقطة" : "اخصم نقطة") + '" style="width:34px;height:34px;border-radius:10px;border:2px solid ' + col + ";background:transparent;color:inherit;font-size:1.15rem;font-weight:800;cursor:pointer;line-height:1;padding:0\">" + lab + "</button>"; }; return b(-1, "−", "#c62828") + '<b style="min-width:30px;text-align:center">' + pt(id)[ptsView] + "</b>" + b(1, "+", "#2e7d32"); }
      function wirePts(root) { root.querySelectorAll("[data-pt]").forEach(function (c) { c.onclick = function () { var x = c.getAttribute("data-pt").split(":"); addPts(x[1], Number(x[0])); }; }); }
      function redraw() { if (panel) { var q = panel.querySelector("#atQ"), l = panel.querySelector("#atL"), top = l ? l.scrollTop : 0; draw(q ? q.value : ""); var l2 = panel.querySelector("#atL"); if (l2) l2.scrollTop = top; } drawPts(); }
      async function load() {
        var r = await sb.from("profiles").select("id,full_name,username,level,completed_levels").eq("role", "student").eq("status", "active").order("full_name");
        studs = (r.data || []).filter(function (p) { return p.level === level || (p.completed_levels || []).indexOf(level) >= 0; });
        att = {};
        if (studs.length) { var a = await sb.from("attendance").select("user_id,status").eq("session_date", day).in("user_id", studs.map(function (p) { return p.id; })); (a.data || []).forEach(function (x) { att[x.user_id] = x.status; }); }
        await loadPts();
        loaded = true;
        KZ.rosterSet(present());
      }
      function present() { return studs.filter(function (p) { return att[p.id] === "present" || att[p.id] === "late"; }); }
      function fab(id, icon, title, key, dy) {
        var b = document.createElement("button"); b.id = id; b.type = "button"; b.textContent = icon; b.title = title; b.setAttribute("aria-label", title);
        b.style.cssText = "position:fixed;z-index:903;width:48px;height:48px;font-size:22px;line-height:1;border:2px solid #D4AF37;background:#0B1F44;color:#F8F4E9;border-radius:50%;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center;padding:0";
        document.body.appendChild(b);
        KZ.dragFab(b, key, Math.max(8, innerWidth - 60), function () { return Math.round(innerHeight * 0.42) + dy; });
        return b;
      }
      load().catch(function () {}); // attendance already taken today fills the exercises straight away
      var fa = fab("kzAttFab", "📋", "تحضير طلاب " + level, "kz-fab-att", 0);
      var fr = fab("kzRndFab", "🎲", "اختيار طالب عشوائي من الحاضرين", "kz-fab-rnd", 60);
      // roll call panel
      var panel = null;
      async function openAtt() {
        if (panel) { panel.remove(); panel = null; return; }
        panel = document.createElement("div"); panel.id = "kzAttP"; panel.dir = "rtl"; panel.setAttribute("role", "dialog");
        panel.style.cssText = "position:fixed;z-index:100003;top:60px;left:50%;transform:translateX(-50%);width:min(460px,94vw);max-height:80vh;display:flex;flex-direction:column;background:var(--surface,#fff);color:var(--text,#111);border:2px solid #D4AF37;border-radius:16px;box-shadow:0 14px 44px rgba(0,0,0,.45);padding:14px";
        panel.innerHTML = '<p class="muted" style="margin:0">جارٍ تحميل طلاب ' + level + "...</p>";
        document.body.appendChild(panel);
        await load(); draw("");
      }
      function draw(q) {
        if (!panel) return;
        var nq = norm(q), list = studs.filter(function (p) { return !nq || norm(p.full_name + " " + (p.username || "")).indexOf(nq) >= 0; });
        var n = present().length;
        panel.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><strong style="font-size:1.1rem">📋 تحضير ' + level + '</strong><span class="muted" style="font-size:.85rem">' + day + '</span><button type="button" class="btn btn-ghost sm" id="atX" aria-label="إغلاق">✕</button></div>' +
          '<div style="margin:6px 0"><strong id="atN">حاضر ' + n + " من " + studs.length + '</strong> <span class="muted" style="font-size:.85rem">· يُحفظ تلقائياً عند كل اختيار</span></div>' +
          '<input id="atQ" type="search" placeholder="🔎 ابحث بالاسم..." value="' + esc(q) + '" style="width:100%;margin-bottom:6px">' +
          '<div id="atL" style="overflow:auto;flex:1;min-height:80px">' + (list.length ? list.map(function (p) {
            var s = att[p.id], on = s === "present" || s === "late";
            var bt = function (k, lab, col) { var act = s === k; return '<button type="button" data-st="' + k + ':' + p.id + '" style="border:2px solid ' + col + ';background:' + (act ? col : 'transparent') + ';color:' + (act ? '#fff' : 'inherit') + ';border-radius:10px;padding:6px 9px;font-weight:700;cursor:pointer;font-size:.9rem">' + lab + '</button>'; };
            return '<div style="display:flex;align-items:center;gap:6px;padding:8px 4px;border-bottom:1px solid var(--line,#ddd);font-weight:600;flex-wrap:wrap"><span style="flex:1;min-width:110px">' + esc(p.full_name) + '</span>' + (ptsOk ? '<span style="display:inline-flex;align-items:center;gap:4px" title="نقاط الطالب">⭐' + ptBtns(p.id) + "</span>" : "") + bt("present", "✅ حاضر", "#2e7d32") + bt("late", "⏰ متأخر", "#e08a00") + bt("absent", "❌ غائب", "#c62828") + "</div>";
          }).join("") : '<p class="muted">' + (studs.length ? "لا نتائج." : "لا يوجد طلاب نشطون في هذا المستوى.") + "</p>") + "</div>" +
          '<div class="btns" style="margin-top:8px"><button type="button" class="btn btn-ghost sm" id="atAll">✅ الكل حاضر</button><button type="button" class="btn btn-primary sm" id="atRest">💾 إنهاء: سجّل الباقين غائبين</button></div>';
        wirePts(panel);
        panel.querySelector("#atX").onclick = function () { panel.remove(); panel = null; };
        var qi = panel.querySelector("#atQ"); qi.oninput = function () { var v = qi.value, pos = qi.selectionStart; draw(v); var n2 = panel && panel.querySelector("#atQ"); if (n2) { n2.focus(); try { n2.setSelectionRange(pos, pos); } catch (e) {} } };
        panel.querySelectorAll("[data-st]").forEach(function (c) { c.onclick = async function () { var pr = c.getAttribute("data-st").split(":"), st = pr[0], uid = pr[1]; var r = await sb.from("attendance").upsert({ user_id: uid, session_date: day, status: st, marked_by: KZ.user.id }, { onConflict: "user_id,session_date" }); if (r.error) { KZ.toast("تعذر الحفظ: " + r.error.message, true); return; } att[uid] = st; draw(panel.querySelector("#atQ").value); afterAtt(); }; });
        panel.querySelector("#atAll").onclick = async function () { var rows = studs.filter(function (p) { return att[p.id] !== "present"; }).map(function (p) { return { user_id: p.id, session_date: day, status: "present", marked_by: KZ.user.id }; }); if (!rows.length) return; var r = await sb.from("attendance").upsert(rows, { onConflict: "user_id,session_date" }); if (r.error) { KZ.toast("تعذر الحفظ.", true); return; } rows.forEach(function (x) { att[x.user_id] = "present"; }); draw(""); afterAtt(); };
        panel.querySelector("#atRest").onclick = async function () { var rows = studs.filter(function (p) { return !att[p.id]; }).map(function (p) { return { user_id: p.id, session_date: day, status: "absent", marked_by: KZ.user.id }; }); if (rows.length) { var r = await sb.from("attendance").upsert(rows, { onConflict: "user_id,session_date" }); if (r.error) { KZ.toast("تعذر الحفظ.", true); return; } rows.forEach(function (x) { att[x.user_id] = "absent"; }); } KZ.toast("حُفظ الحضور ✅ حاضر " + present().length + " من " + studs.length); panel.remove(); panel = null; afterAtt(); };
      }
      fa.addEventListener("click", openAtt);
      // class points: floating window, stays open while teaching, can be dragged by its header
      var fp = fab("kzPtsFab", "🏆", "نقاط طلاب " + level, "kz-fab-pts", 120), pp = null, ppPos = null;
      function drawPts() {
        if (!pp) return;
        var old = pp.querySelector("#ptL"), top = old ? old.scrollTop : 0;
        var list = studs.slice().sort(function (a, b) { return pt(b.id)[ptsView] - pt(a.id)[ptsView] || String(a.full_name).localeCompare(String(b.full_name), "ar"); });
        var best = list.length ? pt(list[0].id)[ptsView] : 0;
        var tab = function (k, lab) { return '<button type="button" class="btn ' + (ptsView === k ? "btn-primary" : "btn-ghost") + ' sm" data-ptv="' + k + '">' + lab + "</button>"; };
        var rank = 0, prev = null;
        pp.innerHTML = '<div id="ptH" style="display:flex;justify-content:space-between;align-items:center;gap:8px;cursor:move;touch-action:none"><strong style="font-size:1.1rem">🏆 نقاط ' + level + '</strong><button type="button" class="btn btn-ghost sm" id="ptX" aria-label="إغلاق">✕</button></div>' +
          '<div style="display:flex;gap:6px;margin:6px 0">' + tab("total", "كل الرحلة") + tab("month", "هذا الشهر") + tab("today", "اليوم") + "</div>" +
          (!ptsOk ? '<p class="muted">تعذّر تحميل النقاط.</p>' : '<div id="ptL" style="overflow:auto;flex:1;min-height:60px">' + (list.length ? list.map(function (p, i) {
            var v = pt(p.id)[ptsView]; if (v !== prev) { rank = i + 1; prev = v; }
            var lead = best > 0 && v === best && ptsView !== "today";
            return '<div style="display:flex;align-items:center;gap:6px;padding:6px 4px;border-bottom:1px solid var(--line,#ddd);font-weight:600' + (lead ? ";background:rgba(212,175,55,.18)" : "") + '"><span style="min-width:24px;text-align:center">' + (lead ? "🥇" : rank) + '</span><span style="flex:1">' + esc(p.full_name) + "</span>" + ptBtns(p.id) + "</div>";
          }).join("") : '<p class="muted">لا يوجد طلاب نشطون في هذا المستوى.</p>') + "</div>") +
          '<p class="muted" style="margin:6px 0 0;font-size:.8rem">🥇 الأعلى نقاطاً = المرشّح لخصم 30% الشهر القادم. الطلاب لا يرون النقاط حالياً.</p>' +
          '<details id="ptR"' + (rulesOpen ? " open" : "") + ' style="margin-top:6px"><summary style="cursor:pointer;font-weight:700">📋 قوانيني (لي فقط)</summary><textarea id="ptRT" rows="6" style="width:100%;margin-top:6px">' + esc(rules || "") + '</textarea><button type="button" class="btn btn-primary sm" id="ptRS">حفظ القوانين</button></details>';
        var det = pp.querySelector("#ptR"), ta = pp.querySelector("#ptRT");
        det.ontoggle = function () { rulesOpen = det.open; };
        ta.oninput = function () { rules = ta.value; };
        pp.querySelector("#ptRS").onclick = async function () { var r = await sb.from("teacher_settings").upsert({ key: "points_rules", value: ta.value }, { onConflict: "key" }); KZ.toast(r.error ? "تعذّر الحفظ." : "حُفظت قوانينك ✅", !!r.error); };
        var l2 = pp.querySelector("#ptL"); if (l2) l2.scrollTop = top;
        wirePts(pp);
        pp.querySelectorAll("[data-ptv]").forEach(function (b) { b.onclick = function () { ptsView = b.getAttribute("data-ptv"); redraw(); }; });
        pp.querySelector("#ptX").onclick = function () { pp.remove(); pp = null; };
        var h = pp.querySelector("#ptH");
        h.onpointerdown = function (e) {
          if (e.target.closest("button")) return;
          var r = pp.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
          h.setPointerCapture(e.pointerId);
          h.onpointermove = function (m) { ppPos = { x: Math.min(Math.max(0, m.clientX - dx), Math.max(0, innerWidth - r.width)), y: Math.min(Math.max(0, m.clientY - dy), Math.max(0, innerHeight - 60)) }; pp.style.left = ppPos.x + "px"; pp.style.top = ppPos.y + "px"; };
          h.onpointerup = h.onpointercancel = function () { h.onpointermove = null; };
        };
      }
      fp.addEventListener("click", async function () {
        if (pp) { pp.remove(); pp = null; return; }
        pp = document.createElement("div"); pp.id = "kzPtsP"; pp.dir = "rtl"; pp.setAttribute("role", "dialog");
        var w = Math.min(340, innerWidth - 16), at = ppPos || { x: 8, y: 70 };
        pp.style.cssText = "position:fixed;z-index:100002;left:" + at.x + "px;top:" + at.y + "px;width:" + w + "px;max-height:80vh;overflow-y:auto;display:flex;flex-direction:column;background:var(--surface,#fff);color:var(--text,#111);border:2px solid #D4AF37;border-radius:16px;box-shadow:0 14px 44px rgba(0,0,0,.45);padding:12px";
        pp.innerHTML = '<p class="muted" style="margin:0">جارٍ تحميل النقاط...</p>';
        (document.fullscreenElement || document.body).appendChild(pp);
        await load(); await loadRules(); drawPts();
      });
      // random pick: present students only, no repeats until everyone had a turn
      var pk = "kz-rnd-" + level + "-" + day;
      load().catch(function () {}); setInterval(function () { if (document.visibilityState === "visible") load().catch(function () {}); }, 60000);
      fr.addEventListener("click", async function () {
        if (!loaded) { KZ.toast("لحظة، جارٍ تحميل الطلاب...", false); try { await load(); } catch (e) {} }
        var pool = present();
        if (!pool.length) pool = studs.slice();
        if (!pool.length) { KZ.toast("حضّر الطلاب أولاً من زر 📋 (يُختار فقط من الحاضرين).", true); return; }
        var used = []; try { used = JSON.parse(localStorage.getItem(pk) || "[]"); } catch (e) {}
        var left = pool.filter(function (p) { return used.indexOf(p.id) < 0; }); if (!left.length) { used = []; left = pool; }
        var p = left[Math.floor(Math.random() * left.length)]; used.push(p.id); try { localStorage.setItem(pk, JSON.stringify(used)); } catch (e) {}
        var old = document.getElementById("kzRndShow"); if (old) old.remove();
        var o = document.createElement("div"); o.id = "kzRndShow"; o.dir = "rtl";
        o.style.cssText = "position:fixed;inset:0;z-index:100004;display:flex;align-items:center;justify-content:center;background:rgba(11,31,68,.55);cursor:pointer";
        o.innerHTML = '<div style="background:#0B1F44;color:#F8F4E9;border:3px solid #D4AF37;border-radius:24px;padding:28px 40px;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,.5);max-width:90vw"><div style="font-size:2.2rem">🎲</div><div style="font-size:clamp(2rem,7vw,4rem);font-weight:800;line-height:1.3">' + esc(p.full_name) + '</div><div style="opacity:.75;margin-top:6px;font-size:.95rem">' + "الدور " + (pool.length - left.length + 1) + " من " + pool.length + " (الحاضرون)</div></div>";
        document.body.appendChild(o);
        try { KZ.confetti && KZ.confetti(); } catch (e) {}
        // a finger tap makes the phone send a late "click" at the same spot: it landed on this new overlay and closed it at once (or left a stuck shade in full screen)
        var t0o = Date.now();
        o.addEventListener("click", function (ev) { ev.stopPropagation(); ev.preventDefault(); if (Date.now() - t0o < 900) return; o.remove(); }, true);
        o.addEventListener("pointerup", function (ev) { ev.stopPropagation(); }, true);
        setTimeout(function () { if (o.parentNode) o.remove(); }, 5000);
        var fsGone = function () { if (o.parentNode) o.remove(); var cc = document.getElementById("kzConf"); if (cc) cc.remove(); document.removeEventListener("fullscreenchange", fsGone); };
        document.addEventListener("fullscreenchange", fsGone);
      });
    } catch (e) {}
  };
})();

// ----- teacher notices with an action button (popup on every visit until done/resolved) + payment status badge next to the student's name -----
(function () {
  var KZ = window.KZ; if (!KZ) return;
  var here = (location.pathname.split("/").pop() || "").split("?")[0];
  KZ.myNotices = async function () { try { var r = await KZ.sb.rpc("my_notices"); return r.data || []; } catch (e) { return []; } };
  function later(id) { try { return sessionStorage.getItem("kz-nl-" + id) === "1"; } catch (e) { return false; } }
  function go(url) { if (!url) return; if (/^https?:/i.test(url)) window.open(url, "_blank", "noopener"); else location.href = url; }
  async function popups() {
    if (!KZ.profile || KZ.profile.role !== "student") return;
    var L = (await KZ.myNotices()).filter(function (n) { return n.popup && !later(n.id) && !(n.action_url && !/#do=/.test(n.action_url) && n.action_url.split("#")[0].split("?")[0] === here); });
    var i = 0;
    function next() {
      var n = L[i++]; if (!n) return;
      var ov = document.createElement("div"); ov.dir = "rtl";
      ov.style.cssText = "position:fixed;inset:0;z-index:100005;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:16px";
      ov.innerHTML = '<div role="dialog" style="max-width:460px;width:100%;background:var(--surface,#fff);color:var(--text,#111);border:2px solid #D4AF37;border-radius:18px;padding:20px;line-height:1.8"><h2 style="margin:0 0 6px;font-size:1.25rem">📌 ' + KZ.esc(n.title) + '</h2>' + (n.body ? '<p style="white-space:pre-wrap;margin:0 0 12px">' + KZ.esc(n.body) + "</p>" : "") +
        '<div class="btns" style="display:flex;gap:8px;flex-wrap:wrap">' + (n.action_url ? '<button class="btn btn-primary" type="button" data-a="go">' + KZ.esc(n.action_label || "انتقل الآن") + " ←</button>" : "") +
        (n.allow_done ? '<button class="btn btn-ghost" type="button" data-a="done">✔ تم</button>' : "") +
        (n.allow_later || !n.action_url ? '<button class="btn btn-ghost" type="button" data-a="later">' + (n.allow_later ? "ذكّرني لاحقاً" : "إغلاق") + "</button>" : "") + "</div></div>";
      document.body.appendChild(ov);
      ov.querySelectorAll("[data-a]").forEach(function (b) {
        b.onclick = async function () {
          var a = b.getAttribute("data-a");
          if (a === "go") { try { sessionStorage.setItem("kz-nl-" + n.id, "1"); } catch (e) {} go(n.action_url); }
          if (a === "done") { var r = await KZ.sb.rpc("notice_done", { p_id: n.id }); if (r.error) { KZ.toast("تعذر الحفظ.", true); return; } KZ.toast("شكراً ✅"); }
          if (a === "later") { try { sessionStorage.setItem("kz-nl-" + n.id, "1"); } catch (e) {} }
          ov.remove(); next();
        };
      });
    }
    next();
  }
  async function payBadge() {
    try {
      if (!KZ.profile || KZ.profile.role !== "student" || document.getElementById("kzPayBadge")) return;
      if (KZ.on && !KZ.on("p_payments")) return;
      var r = await KZ.sb.rpc("my_pay"); var me = (r.data || [])[0] || { pay_status: "unpaid" };
      var who = document.querySelector("#appHeader .who"); if (!who) return;
      var paid = me.pay_status === "paid", del = me.pay_status === "delayed";
      var a = document.createElement("a"); a.id = "kzPayBadge"; a.href = "payments.html";
      a.textContent = paid ? "✅ تم الدفع" : del ? "⏳ مؤجَّل" : "⚠️ لم يتم الدفع";
      a.title = paid ? "اشتراكك مدفوع" : "اضغط للدفع وإرسال الإيصال";
      a.style.cssText = "margin-inline:6px;padding:2px 10px;border-radius:999px;font-size:.8rem;font-weight:800;text-decoration:none;white-space:nowrap;" + (paid ? "background:#2e7d32;color:#fff" : del ? "background:#D4AF37;color:#0B1F44" : "background:#c62828;color:#fff");
      who.insertAdjacentElement("afterend", a);
    } catch (e) {}
  }
  // dashboard card listing what the teacher asks for
  KZ.noticesCard = async function (host) {
    try {
      if (!host || !KZ.profile || KZ.profile.role !== "student") return;
      var L = await KZ.myNotices(); if (!L.length) return;
      var c = document.createElement("div"); c.className = "tile"; c.id = "kzNotCard"; c.style.cssText = "margin-top:14px;border:2px solid #c62828";
      c.innerHTML = '<strong style="font-size:1.1rem">📌 مطلوب منك</strong>' + L.map(function (n) { return '<div class="row" style="align-items:center;gap:8px"><div style="flex:1"><strong>' + KZ.esc(n.title) + "</strong>" + (n.body ? '<div class="muted" style="font-size:.88rem">' + KZ.esc(n.body.slice(0, 160)) + "</div>" : "") + "</div>" + (n.action_url ? '<a class="btn btn-primary sm" href="' + KZ.esc(n.action_url) + '">' + KZ.esc(n.action_label || "انتقل") + "</a>" : "") + "</div>"; }).join("");
      host.insertAdjacentElement("afterend", c);
    } catch (e) {}
  };
  var orig = KZ.shell;
  KZ.shell = function () {
    orig.apply(this, arguments);
    setTimeout(function () { payBadge(); popups(); }, 1200);
    if (/dashboard/.test(here)) { var t = 0, iv = setInterval(function () { var h = document.querySelector(".dhero"); if (h || ++t > 30) { clearInterval(iv); if (h && !document.getElementById("kzNotCard")) KZ.noticesCard(document.getElementById("kzDaily") || h); } }, 500); }
  };
})();

// ----- a paused student (no visit for N days, or paused by the teacher) cannot use the site until the teacher reactivates him -----
(function () {
  var KZ = window.KZ; if (!KZ) return;
  KZ.pausedScreen = function (prof) {
    var ov = document.createElement("div"); ov.dir = "rtl";
    ov.style.cssText = "position:fixed;inset:0;z-index:100010;background:var(--bg,#0B1F44);display:flex;align-items:center;justify-content:center;padding:16px;overflow:auto";
    var inactive = prof.paused_reason === "inactive";
    var sent = !!prof.comeback_note;
    ov.innerHTML = '<div style="max-width:480px;width:100%;background:var(--surface,#fff);color:var(--text,#111);border:2px solid #D4AF37;border-radius:18px;padding:22px;line-height:1.8"><h2 style="margin:0 0 8px">⏸ حسابك موقوف مؤقتاً</h2>' +
      '<p>' + (inactive ? "تم إيقاف حسابك تلقائياً لأنك لم تدخل الموقع عدة أيام متتالية." : "أوقف المعلم حسابك مؤقتاً.") + ' تقدّمك كله محفوظ ولم يُحذف شيء.</p>' +
      (sent ? '<div style="background:rgba(212,175,55,.15);border-radius:12px;padding:10px">✅ وصلت رسالتك للمعلم، وسيعيد تفعيل حسابك بعد مراجعتها. يمكنك تعديلها:</div>' : '<p>اكتب للمعلم سبب غيابك، وهل ما زلت مهتماً بالدراسة معنا؟</p>') +
      '<textarea id="kzCbN" rows="4" maxlength="1000" style="width:100%;margin-top:8px" placeholder="مثال: كنت مسافراً، وأنا مستمر بإذن الله...">' + KZ.esc(prof.comeback_note || "") + '</textarea><p id="kzCbM" style="min-height:1.4em;margin:6px 0"></p>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-primary" type="button" id="kzCbS">إرسال للمعلم</button><button class="btn btn-ghost" type="button" id="kzCbO">تسجيل الخروج</button></div></div>';
    document.body.appendChild(ov);
    ov.querySelector("#kzCbS").onclick = async function () {
      var t = ov.querySelector("#kzCbN").value.trim(), m = ov.querySelector("#kzCbM");
      if (t.length < 3) { m.textContent = "اكتب بضع كلمات."; return; }
      this.disabled = true; var r = await KZ.sb.rpc("student_comeback", { p_note: t });
      if (r.error) { m.textContent = "تعذر الإرسال، حاول مرة أخرى."; this.disabled = false; return; }
      m.textContent = "✅ وصلت رسالتك للمعلم. سنعيد تفعيل حسابك قريباً بإذن الله."; this.disabled = false;
    };
    ov.querySelector("#kzCbO").onclick = async function () { try { await KZ.sb.auth.signOut(); } catch (e) {} location.replace("login.html"); };
  };
})();

// ----- brain games: today's minutes vs target (to-do panel + student daily box) -----
(function () {
  var KZ = window.KZ; if (!KZ) return;
  KZ.brainToday = async function () {
    try {
      if (!KZ.profile || (KZ.profile.role === "student" && KZ.on && !KZ.on("p_brain"))) return null;
      var r = await KZ.sb.rpc("my_brain"); if (r.error || !r.data || !r.data.target) return null;
      return { min: Math.floor((r.data.today || 0) / 60), target: r.data.target, done: (r.data.today || 0) >= r.data.target * 60 };
    } catch (e) { return null; }
  };
  function html(b) { return '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 0"><span>' + (b.done ? "✅" : "🧠") + " ألعاب الذهن: " + b.min + " / " + b.target + ' دقيقة</span>' + (b.done ? "" : '<a class="btn btn-ghost sm" href="brain.html">العب</a>') + "</div>"; }
  var tries = 0, iv = setInterval(function () {
    var d = document.getElementById("kzDaily");
    if (d && !document.getElementById("kzBrainD")) { clearInterval(iv); KZ.brainToday().then(function (b) { if (!b || document.getElementById("kzBrainD")) return; var x = document.createElement("div"); x.id = "kzBrainD"; x.style.cssText = "margin-top:10px;border-top:1px dashed var(--line,#ddd);padding-top:6px"; x.innerHTML = html(b); d.appendChild(x); }); }
    else if (++tries > 40) clearInterval(iv);
  }, 500);
  var cache = null;
  KZ._brainFill = function (p) { if (!cache || p.querySelector("#kzBrainT")) return; var x = document.createElement("div"); x.id = "kzBrainT"; x.style.cssText = "border:1px dashed var(--line,#ccc);border-radius:10px;padding:4px 8px;margin-bottom:8px"; x.innerHTML = html(cache); var f = p.querySelector("#tdF"); if (f) f.insertAdjacentElement("beforebegin", x); };
  document.addEventListener("click", function (e) {
    if (e.target.closest && e.target.closest("#kzTodo")) KZ.brainToday().then(function (b) { cache = b; var p = document.getElementById("kzTodoP"); if (p && !p.hidden) KZ._brainFill(p); });
  }, true);
  if (false) document.addEventListener("click", function (e) {
    if (!e.target.closest || !e.target.closest("#kzTodo")) return;
    setTimeout(function () { var p = document.getElementById("kzTodoP"); if (!p || p.hidden || p.querySelector("#kzBrainT")) return; KZ.brainToday().then(function (b) { if (!b || p.querySelector("#kzBrainT")) return; var x = document.createElement("div"); x.id = "kzBrainT"; x.style.cssText = "border:1px dashed var(--line,#ccc);border-radius:10px;padding:4px 8px;margin-bottom:8px"; x.innerHTML = html(b); var f = p.querySelector("#tdF"); if (f) f.insertAdjacentElement("beforebegin", x); }); }, 900);
  }, true);
})();

// ----- full screen: (1) floating buttons follow any element shown full screen; (2) app-wide full screen that hides the phone's status and navigation bars and comes back on every page -----
(function () {
  var KZ = window.KZ; if (!KZ) return;
  var FS_KEY = "kz-fs-on";
  function fsEl() { return document.fullscreenElement || document.webkitFullscreenElement || null; }
  function fabs() { return [].filter.call(document.body.children, function (el) { if (!/^kz/.test(el.id || "") || el.tagName === "SCRIPT" || el.tagName === "STYLE") return false; return getComputedStyle(el).position === "fixed"; }); }
  var held = [], obs = null, bobs = null, guard = null, curHost = null;
  // anything fixed that is added to <body> while an element is full screen (dialogs such as «أضف كلمة», toasts, popups) is invisible, because only the full-screen element's own contents are drawn: move it inside
  function isOverlay(el) {
    if (!el || el.nodeType !== 1 || el === curHost || el.contains(curHost)) return false;
    if (/^(SCRIPT|STYLE|LINK|META|NOSCRIPT)$/.test(el.tagName)) return false;
    try { return getComputedStyle(el).position === "fixed"; } catch (e) { return false; }
  }
  function pullIn(host, nodes, onlyFabs) {
    [].slice.call(nodes || document.body.children).forEach(function (el) {
      if (onlyFabs && !/^kz/.test(el.id || "")) return;
      if (!isOverlay(el)) return;
      var isFab = /^kz/.test(el.id || "");
      el.setAttribute("data-kz-fsmoved", "1"); host.appendChild(el);
      if (isFab && held.indexOf(el) < 0) { held.push(el); /* closed on purpose (.remove()) = forget it, so keep() never brings it back; a page re-render does not call .remove() */ el.remove = function () { var i = held.indexOf(el); if (i >= 0) held.splice(i, 1); Element.prototype.remove.call(el); }; }
    });
  }
  function keep(host) {
    held.forEach(function (el) { if (el.parentNode !== host) host.appendChild(el); });
    pullIn(host, null, true);
  }
  function stopWatch() {
    if (obs) { obs.disconnect(); obs = null; }
    if (bobs) { bobs.disconnect(); bobs = null; }
    if (guard) { clearInterval(guard); guard = null; }
  }
  function follow() {
    var host = fsEl();
    stopWatch(); curHost = null;
    if (host && host !== document.documentElement && host !== document.body && host.tagName !== "IFRAME" && host.tagName !== "VIDEO" && host.tagName !== "CANVAS") {
      curHost = host; keep(host);
      if (window.MutationObserver) {
        // the reader replaces its own content (innerHTML) on every page turn, which deletes the floating buttons that were inside it: put them back at once
        obs = new MutationObserver(function () { keep(host); });
        obs.observe(host, { childList: true });
        // dialogs opened while in full screen are added to <body>: bring them in
        bobs = new MutationObserver(function (ms) { ms.forEach(function (m) { pullIn(host, m.addedNodes); }); });
        bobs.observe(document.body, { childList: true });
      }
      // safety net for readers that re-render in other ways
      guard = setInterval(function () { if (fsEl() !== host) { follow(); return; } keep(host); }, 400);
    } else {
      held.forEach(function (el) { el.removeAttribute("data-kz-fsmoved"); if (el.parentNode !== document.body) document.body.appendChild(el); });
      held = [];
      document.querySelectorAll("[data-kz-fsmoved]").forEach(function (el) { el.removeAttribute("data-kz-fsmoved"); document.body.appendChild(el); });
    }
  }
  document.addEventListener("fullscreenchange", follow); document.addEventListener("webkitfullscreenchange", follow);

  // a box made "full screen" with position:fixed stays trapped inside any parent that has a transform, an animation or a zoom
  KZ.fsUp = function (el, on) {
    document.querySelectorAll(".kz-fsup").forEach(function (x) { x.classList.remove("kz-fsup"); });
    if (on && el) for (var p = el.parentElement; p && p !== document.body; p = p.parentElement) p.classList.add("kz-fsup");
  };
  function wantOn() { try { return localStorage.getItem(FS_KEY) === "1"; } catch (e) { return false; } }
  function setWant(v) { try { if (v) localStorage.setItem(FS_KEY, "1"); else localStorage.removeItem(FS_KEY); } catch (e) {} }
  function enter() {
    var d = document.documentElement, rq = d.requestFullscreen || d.webkitRequestFullscreen;
    if (!rq || fsEl()) return Promise.resolve();
    try { var p = rq.call(d, { navigationUI: "hide" }); return p && p.catch ? p.catch(function () {}) : Promise.resolve(); } catch (e) { return Promise.resolve(); }
  }
  function exit() { var ex = document.exitFullscreen || document.webkitExitFullscreen; if (ex && fsEl()) try { ex.call(document); } catch (e) {} }
  KZ.appFullscreen = function (on) { if (on === undefined) on = !wantOn(); setWant(on); if (on) enter(); else exit(); paint(); };
  // browsers end full screen when a new page opens; it returns on the first touch/click of the new page
  function rearm() {
    if (!wantOn() || fsEl()) return;
    var once = function () { document.removeEventListener("pointerup", once, true); document.removeEventListener("keydown", once, true); if (wantOn()) enter(); };
    document.addEventListener("pointerup", once, true); document.addEventListener("keydown", once, true);
  }
  // in app full screen the top bar (menu + lesson picker) shrinks to a thin strip; «القائمة» opens it again
  function menuBtn() {
    var nav = document.querySelector("#appHeader nav.links"); if (!nav || document.getElementById("kzMenuBtn")) return;
    var m = document.createElement("button"); m.id = "kzMenuBtn"; m.type = "button"; m.className = "btn btn-ghost sm"; m.style.color = "var(--cream)"; m.textContent = "☰ القائمة";
    m.onclick = function () { var open = document.documentElement.classList.toggle("kz-menu-open"); m.textContent = open ? "▴ إخفاء القائمة" : "☰ القائمة"; };
    nav.insertBefore(m, nav.firstChild);
  }
  function paint() { document.documentElement.classList.toggle("kz-appfs", wantOn()); if (wantOn()) menuBtn(); var b = document.getElementById("kzFsBtn"); if (b) { var on = wantOn(); b.textContent = on ? "🗗" : "⛶"; b.title = on ? "الخروج من ملء الشاشة" : "ملء الشاشة (يخفي أزرار الهاتف والساعة والبطارية)"; b.setAttribute("aria-label", b.title); } }
  function addBtn() {
    var d = document.documentElement; if (!(d.requestFullscreen || d.webkitRequestFullscreen)) return true;
    var nav = document.querySelector("#appHeader nav.links"); if (!nav) return false;
    if (document.getElementById("kzFsBtn")) return true;
    var b = document.createElement("button"); b.id = "kzFsBtn"; b.type = "button"; b.className = "btn btn-ghost sm"; b.style.color = "var(--cream)";
    b.onclick = function () { KZ.appFullscreen(); };
    var after = document.getElementById("tourBtn") || document.getElementById("lookBtn");
    if (after) after.insertAdjacentElement("afterend", b); else nav.appendChild(b);
    paint(); return true;
  }
  var tries = 0, iv = setInterval(function () { if (addBtn() || ++tries > 40) clearInterval(iv); }, 300);
  rearm();
})();

// ===== results outbox: homework and test results are never lost =====
// Every result is sent to the server with retries. If the internet drops, it is kept on the device
// (localStorage "kz-outbox") and sent automatically when the student comes back online or opens any page.
(function () {
  if (!window.KZ) return;
  var KEY = "kz-outbox";
  function get() { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { return []; } }
  function put(a) { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {} }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  async function sendHw(row) {
    for (var i = 0; i < 6; i++) {
      try {
        var r = await KZ.sb.rpc("submit_homework", { p_lesson: row.lesson_id, p_first: row.first_score, p_total: row.total, p_answers: row.answers });
        if (!r.error && r.data) return r.data; // ok | dup | denied
      } catch (e) {}
      await wait(2500 * (i + 1));
    }
    return "fail";
  }
  async function sendTest(testId, answers) {
    for (var i = 0; i < 4; i++) {
      try {
        var r = await KZ.sb.rpc("submit_test", { p_test_id: testId, p_answers: answers });
        if (!r.error && r.data) return r.data;
      } catch (e) {}
      await wait(1500 * (i + 1));
    }
    return null;
  }
  KZ.saveHomework = async function (row) {
    var s = await sendHw(row);
    if (s === "fail") { var a = get(); a.push({ k: "hw", u: row.user_id, row: row, t: Date.now() }); put(a); }
    return s;
  };
  KZ.saveTest = async function (testId, answers) {
    var d = await sendTest(testId, answers);
    if (!d) { var a = get(); a.push({ k: "test", u: KZ.user && KZ.user.id, id: testId, answers: answers, t: Date.now() }); put(a); }
    return d;
  };
  var busy = false;
  KZ.flushOutbox = async function () {
    if (busy || !KZ.user) return; busy = true;
    try {
      var a = get(), keep = [];
      for (var i = 0; i < a.length; i++) {
        var x = a[i];
        if (x.u && x.u !== KZ.user.id) { keep.push(x); continue; }
        if (Date.now() - x.t > 30 * 86400000) continue;
        if (x.k === "hw") { var s = await sendHw(x.row); if (s === "fail") keep.push(x); else if (s === "ok") KZ.toast("✅ أُرسلت درجة واجب كانت محفوظة على جهازك."); }
        else if (x.k === "test") { var d = await sendTest(x.id, x.answers); if (!d) keep.push(x); else if (d.status === "submitted") KZ.toast("✅ أُرسلت نتيجة اختبار كانت محفوظة على جهازك."); }
      }
      put(keep);
    } finally { busy = false; }
  };
  window.addEventListener("online", function () { KZ.flushOutbox(); });
  var tries = 0, iv = setInterval(function () { if (KZ.user && KZ.sb) { clearInterval(iv); if (get().length) KZ.flushOutbox(); } else if (++tries > 60) clearInterval(iv); }, 2000);
})();

// ===== lesson switcher: pick a level, then a lesson (teacher: every lesson; student: only the lessons open to him) =====
KZ.lessonSwitcher = async function (currentId, prof) {
  if (!KZ.sb || !prof) return;
  var isT = prof.role === "teacher" || prof.role === "staff";
  var sb = KZ.sb, esc = KZ.esc;
  var r = await sb.from("lessons").select("id,num,level,title,open_words,open_story,open_audio,open_exercises,open_homework").order("level").order("num");
  var all = r.data || [];
  var grants = isT ? {} : await KZ.grants();
  var levelsAll = ["A1", "A2", "B1", "B2", "C1"];
  var levels = isT ? levelsAll : KZ.levelsOf(prof);
  function openFor(l) { return isT || grants[l.id] || l.open_words || l.open_story || l.open_audio || l.open_exercises || l.open_homework; }
  var cur = all.filter(function (x) { return x.id === currentId; })[0];
  var curLevel = cur ? cur.level : levels[0];
  var box = document.getElementById("kzLessonSwitch");
  if (!box) {
    box = document.createElement("div"); box.id = "kzLessonSwitch";
    box.style.cssText = "display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 12px;padding:10px 12px;border:1px solid var(--line,#D4AF37);border-radius:14px;background:var(--surface,#fff)";
    var host = document.getElementById("app");
    if (host && host.parentNode) host.parentNode.insertBefore(box, host);
  }
  function render(level) {
    var list = all.filter(function (x) { return x.level === level && (isT || (openFor(x) && ((x.num > 100) === !!(cur && cur.num > 100)))); }).sort(function (a, b) { return a.num - b.num; });
    var idx = list.findIndex(function (x) { return x.id === currentId; });
    var prev = idx > 0 ? list[idx - 1] : null, next = idx >= 0 && idx < list.length - 1 ? list[idx + 1] : null;
    var go = function (x) { return "lesson.html?id=" + encodeURIComponent(x.id); };
    box.innerHTML =
      '<label style="font-weight:800">المستوى</label>' +
      '<select id="kzLvSel" style="min-width:90px">' + levelsAll.filter(function (lv) { return levels.indexOf(lv) >= 0 || isT; }).map(function (lv) { return '<option value="' + lv + '"' + (lv === level ? " selected" : "") + ">" + lv + "</option>"; }).join("") + "</select>" +
      '<label style="font-weight:800">الدرس</label>' +
      '<select id="kzLsSel" style="min-width:200px;flex:1">' + (list.length ? list.map(function (x) { return '<option value="' + esc(x.id) + '"' + (x.id === currentId ? " selected" : "") + ">" + esc(x.num + ". " + (x.title || "")) + "</option>"; }).join("") : '<option value="">لا توجد دروس مفتوحة في هذا المستوى</option>') + "</select>" +
      '<button type="button" class="btn btn-ghost sm" id="kzLsPrev"' + (prev ? "" : " disabled") + ">→ السابق</button>" +
      '<button type="button" class="btn btn-ghost sm" id="kzLsNext"' + (next ? "" : " disabled") + ">التالي ←</button>";
    document.getElementById("kzLvSel").onchange = function () { render(this.value); };
    document.getElementById("kzLsSel").onchange = function () { if (this.value) location.href = "lesson.html?id=" + encodeURIComponent(this.value); };
    if (prev) document.getElementById("kzLsPrev").onclick = function () { location.href = go(prev); };
    if (next) document.getElementById("kzLsNext").onclick = function () { location.href = go(next); };
  }
  render(curLevel);
};

// ===== shared text-to-speech: the same best-voice picking as the class and homework pages (prefers Natural / Neural / Google voices) =====
(function () {
  var KZ = window.KZ; if (!KZ) return;
  function get(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  KZ.voices = function () { try { return (speechSynthesis.getVoices() || []).filter(function (v) { return /^en/i.test(v.lang); }); } catch (e) { return []; } };
  KZ.pickVoice = function () {
    var vs = KZ.voices(); if (!vs.length) return null;
    var saved = get("kz_voice", ""), s = vs.filter(function (v) { return v.name === saved; })[0]; if (s) return s;
    function score(v) { return (/natural|neural|online/i.test(v.name) ? 50 : 0) + (/google/i.test(v.name) ? 30 : 0) + (/aria|jenny|guy|sonia|libby|ryan|michelle|steffan|davis|jane|nancy|brian|emma|samantha|serena|daniel/i.test(v.name) ? 20 : 0) + (/en-GB|en-US/i.test(v.lang) ? 5 : 0) - ((/david|zira|mark|hazel|george|james|catherine|susan/i.test(v.name) && !/online|natural/i.test(v.name)) ? 15 : 0); }
    return vs.slice().sort(function (a, b) { return score(b) - score(a); })[0];
  };
  KZ.speak = function (text, done, rate) {
    if (!("speechSynthesis" in window) || !text) { if (done) done(); return; }
    try {
      speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(String(text)), v = KZ.pickVoice();
      if (v) { u.voice = v; u.lang = v.lang; } else u.lang = "en-GB";
      u.rate = rate || parseFloat(get("kz_rate", "0.92")) || 0.92; u.pitch = 1;
      if (done) u.onend = done;
      speechSynthesis.speak(u);
    } catch (e) { if (done) done(); }
  };
  try { speechSynthesis.getVoices(); if (speechSynthesis.addEventListener) speechSynthesis.addEventListener("voiceschanged", function () {}); } catch (e) {}
  // small "reading voice" control (same keys as the exercise pages: kz_voice, kz_rate)
  KZ.voiceControl = function (host) {
    if (!host || host.querySelector(".kz-vc")) return;
    var d = document.createElement("details"); d.className = "kz-vc tile"; d.style.cssText = "margin:0 0 12px;padding:8px 12px";
    function fill() {
      var vs = KZ.voices(), cur = KZ.pickVoice(), curN = cur ? cur.name : "";
      d.innerHTML = '<summary style="cursor:pointer;font-weight:700">🔊 صوت القراءة (يمكنك اختيار صوت أوضح لجهازك)</summary><div class="btns" style="margin-top:8px;align-items:center"><select class="kz-vc-s" data-nosearch style="max-width:100%">' +
        (vs.length ? vs.map(function (v) { return '<option value="' + KZ.esc(v.name) + '"' + (v.name === curN ? " selected" : "") + ">" + KZ.esc(v.name) + " (" + v.lang + ")</option>"; }).join("") : '<option value="">لا أصوات إنجليزية على هذا الجهاز</option>') +
        '</select><label style="display:flex;gap:6px;align-items:center">السرعة <input type="range" class="kz-vc-r" min="60" max="120" step="2" value="' + Math.round((parseFloat(get("kz_rate", "0.92")) || 0.92) * 100) + '"></label><button type="button" class="btn btn-ghost sm kz-vc-t">▶ جرّب</button></div>';
      d.querySelector(".kz-vc-s").onchange = function () { set("kz_voice", this.value); };
      d.querySelector(".kz-vc-r").oninput = function () { set("kz_rate", String(this.value / 100)); };
      d.querySelector(".kz-vc-t").onclick = function () { KZ.speak("The bridge was built in nineteen ninety. Can you hear me clearly?"); };
    }
    fill(); host.insertBefore(d, host.firstChild);
    try { speechSynthesis.addEventListener("voiceschanged", function () { if (!d.open) fill(); }); } catch (e) {}
  };
})();

// click outside a floating panel closes it (not the whiteboard or the pen)
(function () {
  var PAIRS = [["kzTodoP", "kzTodo"], ["kzTimFabP", "kzTimFab"], ["kzBellP", "kzBell"], ["kzrP", "kzrFab"], ["kzAttP", "kzAttFab"]];
  document.addEventListener("pointerdown", function (e) {
    var t = e.target; if (!t || !t.closest) return;
    PAIRS.forEach(function (p) {
      var pn = document.getElementById(p[0]), fb = document.getElementById(p[1]);
      if (!pn || !fb || pn.hidden || pn.style.display === "none" || !pn.getClientRects().length) return;
      if (pn.contains(t) || fb.contains(t) || t.closest("[role=dialog],#kzbOv,#kzPenP,#kzPenCv,.kz-modal")) return;
      var r = pn.getBoundingClientRect(); if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) return;
      try { fb.click(); } catch (x) {}
    });
  }, true);
})();


/* ===== select a word or a sentence in learning text -> Arabic translation above it + spoken ===== */
(function () {
  var tm = null;
  function host(n) { n = n && n.nodeType === 3 ? n.parentNode : n; return n && n.closest ? n.closest(".kz-lookup, .kz-copyok") : null; }
  function close() { var o = document.getElementById("kzTr"); if (o) o.remove(); }
  function analyseSentence(d, txt) {
    var host = document.createElement("div"); host.id = "kzTrG"; host.style.cssText = "margin-top:10px;border-top:1px dashed #c9c2ad;padding-top:8px"; host.innerHTML = '<div class="muted" style="font-size:.85rem">جارٍ تحليل الجملة…</div>'; d.appendChild(host);
    Promise.all([KZ.loadScript("grammar-detect.js"), KZ.loadScript("grammar-more.js")]).then(function () {
      var L = window.KZ_DETECT.analyse(txt);
      if (!L.length) { host.innerHTML = '<div class="muted" style="font-size:.85rem">لم أجد قاعدة واضحة في هذا النص. جرّب تحديد جملة كاملة.</div>'; return; }
      function chip(w) { return '<span dir="ltr" style="display:inline-block;border:1px solid #D4AF37;background:rgba(212,175,55,.15);border-radius:8px;padding:0 7px;margin:2px">' + KZ.esc(w) + "</span>"; }
      function head(t) { return '<div style="margin-top:8px;font-weight:800">' + t + "</div>"; }
      var h = '<b style="font-size:.85rem">🧩 القواعد الموجودة في هذا النص</b>', last = null;
      L.forEach(function (g, i) {
        if (g.primary !== last) { last = g.primary; h += '<div class="muted" style="font-size:.75rem;margin-top:6px">' + (g.primary ? "التراكيب الأساسية" : "عناصر أخرى في الجملة") + "</div>"; }
        h += '<button type="button" data-gr="' + i + '" style="display:flex;width:100%;justify-content:space-between;gap:8px;text-align:start;margin-top:5px;border:1px solid #D4AF37;background:none;color:inherit;border-radius:10px;padding:6px 10px;font:inherit;font-size:.85rem;cursor:pointer"><span><b>' + KZ.esc(g.ar) + '</b> <span dir="ltr" class="muted">' + KZ.esc(g.en) + "</span>" + (g.unsure ? " ⚠️" : "") + '</span><span>▾</span></button><div data-grp="' + i + '" hidden></div>';
      });
      h += '<div class="muted" style="font-size:.72rem;margin-top:6px">تحليل آلي بقواعد ثابتة، وقد يفوته تركيب أو يخطئ. اسأل معلمك عند الشك.</div>';
      host.innerHTML = h;
      host.querySelectorAll("[data-gr]").forEach(function (b) {
        b.onclick = function () {
          var i = +b.getAttribute("data-gr"), pn = host.querySelector('[data-grp="' + i + '"]'), g = L[i];
          if (!pn.hidden) { pn.hidden = true; return; }
          var M = (window.KZ_GMORE || {})[g.key] || { e: [], w: [], c: [], m: [], x: [] };
          function en(t) { return '<div dir="ltr" style="text-align:left;unicode-bidi:isolate">' + KZ.esc(t) + "</div>"; }
          function ar(t) { return '<div dir="rtl" style="text-align:right">' + KZ.esc(t) + "</div>"; }
          function dot(t) { return '<div dir="rtl" style="text-align:right;margin-top:3px">• ' + KZ.esc(t) + "</div>"; }
          function pair(x) { return '<div style="margin-top:5px">' + en(x[0]) + '<div dir="rtl" style="text-align:right;opacity:.8">' + KZ.esc(x[1]) + "</div></div>"; }
          pn.innerHTML = '<div dir="rtl" style="background:rgba(212,175,55,.12);border-radius:10px;padding:4px 10px 10px;margin-top:4px;font-size:.9rem;line-height:1.7">' +
            (g.unsure ? '<div style="margin-top:6px">⚠️ غير مؤكد: السياق قد يغيّر هذا التصنيف.</div>' : "") +
            head("الكلمة المسؤولة في جملتك") + "<div>" + g.words.map(chip).join("") + "</div>" +
            head("لماذا استُعملت هنا") + g.why.map(dot).join("") +
            head("الشرح") + ar(g.when) + M.e.map(dot).join("") +
            head("التركيب") + g.form.split(" · ").map(ar).join("") +
            head("أمثلة") + g.ex.concat(M.x).map(pair).join("") +
            (M.w.length ? head("كلمات مشابهة وكيف تُستعمل") + M.w.map(function (x) { return '<div style="margin-top:6px;border-top:1px dashed rgba(212,175,55,.5);padding-top:4px"><div style="display:flex;justify-content:space-between;gap:10px"><b dir="ltr">' + KZ.esc(x[0]) + '</b><span dir="rtl">' + KZ.esc(x[1]) + "</span></div>" + en(x[2]) + "</div>"; }).join("") : "") +
            (M.c.length ? head("لا تخلط بينها") + M.c.map(dot).join("") : "") +
            (M.m.length ? head("أخطاء شائعة") + M.m.map(function (x) { return '<div style="margin-top:4px">' + en("❌ " + x[0]) + en("✅ " + x[1]) + "</div>"; }).join("") : "") + "</div>";
          pn.hidden = false;
        };
      });
    }).catch(function () { host.remove(); });
  }
  function popT(rect, txt, opts) {
    close(); var o = document.getElementById("kzLk"); if (o) o.remove();
    var d = document.createElement("div"); d.id = "kzTr"; d.setAttribute("role", "dialog");
    d.style.cssText = "position:fixed;z-index:10000;width:max-content;max-width:min(calc(400px * var(--kz-fs,1)),calc(100vw - 16px));background:var(--surface,#fff);color:var(--text,#111);border:2px solid #D4AF37;border-radius:14px;box-shadow:0 10px 34px rgba(0,0,0,.35);padding:10px 12px;font-size:.95rem";
    d.innerHTML = '<div style="display:flex;justify-content:space-between;gap:10px;align-items:center"><strong dir="ltr" style="font-size:1.02rem">' + KZ.esc(txt.length > 90 ? txt.slice(0, 90) + "…" : txt) + '</strong><span><button type="button" id="kzTrC" aria-label="نسخ" title="نسخ النص" style="border:0;background:none;font-size:18px;cursor:pointer">📋</button><button type="button" id="kzTrQ" aria-label="اقرأ بسرعة" title="اقرأ هذا النص بالقراءة السريعة" style="border:0;background:none;font-size:18px;cursor:pointer;display:none">⚡</button><button type="button" id="kzTrA" aria-label="أضف للكلمات" title="أضف إلى كلماتي" style="border:0;background:none;font-size:18px;cursor:pointer">➕</button><button type="button" id="kzTrM" aria-label="نطق تلقائي" style="border:1px solid #D4AF37;background:none;color:inherit;border-radius:8px;font:inherit;font-size:.72rem;padding:1px 6px;cursor:pointer"></button><button type="button" id="kzTrS" aria-label="نطق" style="border:0;background:none;font-size:20px;cursor:pointer">🔊</button><button type="button" id="kzTrX" aria-label="إغلاق" style="border:0;background:none;font-size:18px;cursor:pointer">✕</button></span></div><div id="kzTrB" class="muted" style="margin-top:6px;direction:rtl">جارٍ الترجمة…</div>' +
      (opts && opts.sentence && opts.sentence !== txt ? '<button type="button" id="kzTrSen" style="margin-top:8px;border:1px solid #D4AF37;background:none;color:inherit;border-radius:999px;padding:5px 12px;font:inherit;font-size:.85rem;cursor:pointer">🔤 ترجم الجملة كاملة</button>' : "");
    d.style.touchAction = "manipulation"; d._t = Date.now(); document.body.appendChild(d); KZ.fitContrast(d);
    var sb2 = document.getElementById("kzTrSen"); if (sb2) sb2.onclick = function () { popT(rect, opts.sentence); };
    d.style.overflow = "auto"; d.style.overscrollBehavior = "contain";
    // above or below the word, on the side with more room, and never taller than that room (so it never covers the word)
    function place() {
      var vw = window.innerWidth, vh = window.innerHeight, above = rect.top - 18, below = vh - rect.bottom - 18, down = below >= above;
      d.style.maxHeight = Math.max(130, down ? below : above) + "px";
      d.style.left = Math.max(10, Math.min(vw - d.offsetWidth - 10, (rect.left + rect.right) / 2 - d.offsetWidth / 2)) + "px";
      d.style.top = Math.max(8, Math.min(vh - d.offsetHeight - 8, down ? rect.bottom + 8 : rect.top - d.offsetHeight - 8)) + "px";
    }
    place();
    document.getElementById("kzTrX").onclick = close;
    var trAr = "";
    document.getElementById("kzTrC").onclick = function () { try { navigator.clipboard.writeText(txt).then(function () { KZ.toast("📋 تم نسخ النص"); }, function () { KZ.toast("تعذر النسخ", true); }); } catch (e) { KZ.toast("تعذر النسخ", true); } };
    document.getElementById("kzTrA").onclick = function () { if (KZ.openAddWord) KZ.openAddWord({ en: txt.replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, ""), ar: trAr }); };
    document.getElementById("kzTrS").onclick = function () { KZ.speak ? KZ.speak(txt) : 0; };
    var qb = document.getElementById("kzTrQ"); if (qb && txt.split(/\s+/).length >= 6 && KZ.openSpeedReader) { qb.style.display = ""; qb.onclick = function () { var full = txt; try { var sl = String(window.getSelection() || "").trim(); if (sl.length >= txt.length) full = sl; } catch (e) {} close(); KZ.openSpeedReader(full); }; }
    // choose: speak the word as soon as it is tapped, or show the translation silently (the 🔊 button still speaks on demand)
    var autoSay = function () { try { return localStorage.getItem("kz-tr-say") !== "0"; } catch (e) { return true; } };
    var mb = document.getElementById("kzTrM"), paintM = function () { mb.textContent = autoSay() ? "🔊 نطق تلقائي: يعمل" : "🔇 نطق تلقائي: متوقف"; };
    if (mb) { paintM(); mb.onclick = function () { try { localStorage.setItem("kz-tr-say", autoSay() ? "0" : "1"); } catch (e) {} if (!autoSay()) { try { speechSynthesis.cancel(); } catch (e) {} } paintM(); }; }
    if (KZ.speak && autoSay()) KZ.speak(txt);
    var single = /^[A-Za-z][A-Za-z'’-]{0,30}$/.test(txt.replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, ""));
    var p = single && KZ.wordLookup ? KZ.wordLookup(txt.replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, "")).then(function (o) { return o && o.ar; }) : (KZ.translateAr ? KZ.translateAr(txt) : Promise.resolve(""));
    try { new MutationObserver(function () { place(); }).observe(d, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"] }); } catch (e) {}
    if (!single && txt.split(" ").length >= 3) analyseSentence(d, txt);
    if (single && KZ.wordLookup && KZ.lookupHtml) { KZ.wordLookup(txt.replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, "")).then(function (o) { trAr = (o && o.ar) || ""; var b = d.querySelector("#kzTrB"); if (!b || !o || !d.isConnected) return; b.className = ""; b.style.maxHeight = "50vh"; b.style.overflow = "auto"; b.innerHTML = KZ.lookupHtml(o); KZ.afterLookup(b); }); return; }
    p.then(function (ar) { trAr = ar || ""; var b = d.querySelector("#kzTrB"); if (!b || !d.isConnected) return; b.className = ""; b.innerHTML = ar ? '<div style="font-size:1.2rem;font-weight:800;color:var(--kzc,#0B1F44);direction:rtl">' + KZ.esc(ar) + "</div>" : '<span class="muted">لم أجد ترجمة، جرّب تحديد كلمة أقصر.</span>'; });
  }
  KZ.transPop = function (rect, txt, opts) { popT(rect, txt, opts); };
  // phones / tablets: ONE tap on an English word shows its translation (no need to select anything)
  var tap0 = null;
  function wordRangeAt(x, y) {
    var r = null, n, off;
    if (document.caretRangeFromPoint) r = document.caretRangeFromPoint(x, y);
    else if (document.caretPositionFromPoint) { var cp = document.caretPositionFromPoint(x, y); if (cp) { r = document.createRange(); r.setStart(cp.offsetNode, cp.offset); } }
    if (!r || !r.startContainer || r.startContainer.nodeType !== 3) return null;
    n = r.startContainer; off = r.startOffset; var s = n.nodeValue, a = off, b = off, W = /[A-Za-z'’-]/;
    if (!W.test(s.charAt(a)) && W.test(s.charAt(a - 1))) { a--; b--; }
    if (!W.test(s.charAt(a))) return null;
    while (a > 0 && W.test(s.charAt(a - 1))) a--; while (b < s.length && W.test(s.charAt(b))) b++;
    var w = s.slice(a, b).replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, ""); if (!/^[A-Za-z][A-Za-z'’-]{0,30}$/.test(w)) return null;
    var rg = document.createRange(); rg.setStart(n, a); rg.setEnd(n, b);
    var rc = rg.getBoundingClientRect(); // the tap must really be on the word (not on empty space beside it)
    if (x < rc.left - 6 || x > rc.right + 6 || y < rc.top - 6 || y > rc.bottom + 6) return null;
    var full = n.nodeValue, i1 = a, i2 = b, st = 0, en = full.length; // sentence = the text node around the word, cut at . ! ?
    for (var i = i1 - 1; i >= 0; i--) if (/[.!?]/.test(full.charAt(i))) { st = i + 1; break; }
    for (var j = i2; j < full.length; j++) if (/[.!?]/.test(full.charAt(j))) { en = j + 1; break; }
    return { word: w, rect: rc, sentence: full.slice(st, en).trim().replace(/\s+/g, " ") };
  }
  document.addEventListener("pointerdown", function (e) { if (e.pointerType === "mouse") return; tap0 = { x: e.clientX, y: e.clientY, t: Date.now(), id: e.pointerId }; }, true);
  document.addEventListener("pointerup", function (e) {
    if (e.pointerType === "mouse" || !tap0 || tap0.id !== e.pointerId) return; var t0 = tap0; tap0 = null;
    if (Date.now() - t0.t > 450 || Math.abs(e.clientX - t0.x) > 10 || Math.abs(e.clientY - t0.y) > 10) return;
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest("#kzTr,button,a,input,textarea,select,label,[data-f],.lb-tl")) return; // the PDF text layer has its own tap code in the library
    if (!t.closest(".kz-lookup, .kz-copyok")) return;
    var sel = window.getSelection && window.getSelection(); if (sel && !sel.isCollapsed) return;
    var o = wordRangeAt(e.clientX, e.clientY); if (!o) return;
    popT(o.rect, o.word, { sentence: o.sentence });
  }, true);
  function show() {
    var sel = window.getSelection && window.getSelection(); if (!sel || !sel.rangeCount || sel.isCollapsed) return;
    var txt = sel.toString().trim().replace(/\s+/g, " "); if (txt.length < 2 || txt.length > 400 || !/[A-Za-z]/.test(txt)) return;
    if (!host(sel.anchorNode) || !host(sel.focusNode)) return;
    var single1 = /^[A-Za-z][A-Za-z'’-]{0,30}$/.test(txt.replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, ""));
    popT(sel.getRangeAt(0).getBoundingClientRect(), txt, single1 && KZ._sentOf ? { sentence: KZ._sentOf(sel.getRangeAt(0), txt.replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, "")) } : undefined);
  }
  document.addEventListener("mouseup", function (e) { if (e.target && e.target.closest && e.target.closest("#kzTr")) return; clearTimeout(tm); tm = setTimeout(show, 240); });
  document.addEventListener("touchend", function (e) { if (e.target && e.target.closest && e.target.closest("#kzTr")) return; clearTimeout(tm); tm = setTimeout(show, 500); });
  document.addEventListener("mousedown", function (e) { var p = document.getElementById("kzTr"); if (p && !p.contains(e.target) && Date.now() - (p._t || 0) > 900) p.remove(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
})();

/* ===== demo account mode (public "See the demo account" button) =====
   The shared account `demo` is a read-only showcase: some features are hidden, some show "subscribers only",
   nothing is written to the database, and the device limit does not apply. */
(function () {
  var KZ = window.KZ; if (!KZ) return;
  var HIDE = ["w_opinion", "w_proposals", "w_notes", "homework_sync", "p_speaklab"];
  var BLUR = ["p_library"];
  var LOCK = ["p_skills", "p_exams", "p_community", "p_live", "p_tasks", "p_brain", "exam_prep", "friends", "p_messages", "p_payments", "p_account", "attendance", "speaking", "p_schedule"];
  KZ.isDemo = function () {
    if (KZ._as) return true;
    if (KZ.profile) return KZ.profile.username === "demo";
    try { var l = JSON.parse(localStorage.getItem("kz-prof-lite") || "{}"); return l.username === "demo"; } catch (e) { return false; }
  };
  var CFG = {}; // teacher setting: key -> hide | lock | open (stored in site_texts "demo.cfg")
  function mode(k) { if (KZ._as) return "open"; if (CFG[k]) return CFG[k]; if (LOCK.indexOf(k) >= 0) return "lock"; if (HIDE.indexOf(k) >= 0) return "hide"; if (BLUR.indexOf(k) >= 0) return "blur"; return "open"; }
  KZ.demoMode = mode;
  KZ.demoLocked = function (key) { return KZ.isDemo() && mode(key) !== "open" && mode(key) !== "blur" && !!key; };
  KZ.demoBlur = function (key) { return KZ.isDemo() && mode(key) === "blur" && !!key; };
  KZ.demoBlurOn = function () {
    if (document.getElementById("kzBlurCss")) return;
    var st = document.createElement("style"); st.id = "kzBlurCss"; st.textContent = "body.kz-demo-blur #app{filter:blur(9px) saturate(.8);pointer-events:none;user-select:none;-webkit-user-select:none}#kzBlurBar{position:fixed;inset-inline:0;bottom:0;z-index:9000;background:linear-gradient(90deg,#7a1530,#0B1F44);color:#fff;text-align:center;padding:12px 14px;font:800 15px Tajawal,sans-serif;display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;justify-content:center;box-shadow:0 -4px 16px rgba(0,0,0,.3)}#kzBlurBar a{background:#D4AF37;color:#0B1F44;padding:8px 16px;border-radius:99px;text-decoration:none}"; document.head.appendChild(st);
    document.body.classList.add("kz-demo-blur");
    if (!document.getElementById("kzBlurBar")) { var b = document.createElement("div"); b.id = "kzBlurBar"; b.innerHTML = "<span>🔒 معاينة مموّهة: يجب الاشتراك لتفعيل المكتبة والكتب والصوتيات والروابط</span><a href=\"placement.html\">ابدأ اختبار المستوى المجاني</a>"; document.body.appendChild(b); }
  };
  KZ.demoLockHtml = function () {
    return '<div class="tile" style="text-align:center;padding:40px 22px;max-width:560px;margin:30px auto"><div style="font-size:2.6rem">🔒</div><h2 style="margin:8px 0">Restricted · للمشتركين فقط</h2>' +
      '<p class="muted" style="line-height:1.9">هذه الميزة متاحة للطلاب المشتركين في الأكاديمية. الحساب التجريبي يعرض لك شكل التجربة من الداخل فقط.</p>' +
      '<p style="margin-top:16px"><a class="btn btn-primary" href="placement.html">ابدأ اختبار المستوى المجاني</a> <a class="btn btn-ghost" href="dashboard.html">العودة للتجربة</a></p></div>';
  };
  var done = false;
  KZ.demoSetup = async function () {
    if (done) return; done = true;
    try { KZ.applyLook(); } catch (e) {}
    try { var c = await KZ.sb.from("site_texts").select("ar").eq("key", "demo.cfg").maybeSingle(); if (c.data && c.data.ar) CFG = JSON.parse(c.data.ar) || {}; } catch (e) {}
    var all = HIDE.concat(LOCK).concat(Object.keys(CFG));
    if (!KZ._as) all.forEach(function (k) { KZ.features[k] = mode(k) !== "hide"; });
    ["kzBell", "kzBellP"].forEach(function (i) { var e = document.getElementById(i); if (e) e.remove(); });
    var sb = KZ.sb;
    // nothing is saved for the shared demo account
    var fake = function () { var p = new Proxy(function () {}, { get: function (t, k) { if (k === "then") return function (ok) { return Promise.resolve({ data: null, error: null }).then(ok); }; return function () { return p; }; }, apply: function () { return p; } }); return p; };
    var of = sb.from.bind(sb);
    // the to-do list works for the demo visitor, but only inside his own browser (localStorage), never in the shared database
    function todoQ() {
      var st = { op: "select", vals: null, filt: [], sel: false, single: false }, q = {}, KEY = "kz-demo-todos";
      function load() { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { return []; } }
      function save(a) { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {} }
      q.select = function () { st.sel = true; return q; }; q.order = function () { return q; }; q.single = function () { st.single = true; return q; };
      q.insert = function (v) { st.op = "insert"; st.vals = Array.isArray(v) ? v : [v]; return q; };
      q.update = function (v) { st.op = "update"; st.vals = v; return q; };
      q.delete = function () { st.op = "delete"; return q; };
      q.eq = function (c, v) { st.filt.push(function (r) { return String(r[c]) === String(v); }); return q; };
      q.in = function (c, a) { st.filt.push(function (r) { return a.map(String).indexOf(String(r[c])) >= 0; }); return q; };
      function match(r) { return st.filt.every(function (f) { return f(r); }); }
      q.then = function (ok, bad) {
        var all = load(), out = null;
        if (st.op === "insert") { out = st.vals.map(function (v, i) { return { id: Date.now() + i, body: v.body, done: !!v.done, pos: v.pos == null ? all.length + i : v.pos }; }); save(all.concat(out)); }
        else if (st.op === "update") { all.forEach(function (r) { if (match(r)) Object.keys(st.vals).forEach(function (k) { r[k] = st.vals[k]; }); }); save(all); out = all.filter(match); }
        else if (st.op === "delete") { save(all.filter(function (r) { return !match(r); })); out = []; }
        else out = all.filter(match).sort(function (a, b) { return (a.pos - b.pos) || (a.id - b.id); });
        var data = st.op === "select" || st.sel ? (st.single ? out[0] || null : out) : null;
        return Promise.resolve({ data: data, error: null }).then(ok, bad);
      };
      return q;
    }
    var UT = ["homework_submissions","card_progress","study_time","story_reps","test_attempts","attendance","student_notes","dtask_done","test_grants","survey_answers","votes","student_card_cfg","skill_exam_attempts","proposal_votes","activity_counts","quran_log","quran_settings","brain_log","daily_checks","lesson_grants","card_grants","feature_overrides","login_sessions","page_time","lesson_feedback"];
    sb.from = function (t) { if (t === "todos") return todoQ(); var q = of(t); if (KZ._as && UT.indexOf(t) >= 0) { var qs = q.select.bind(q); q.select = function () { return qs.apply(q, arguments).eq("user_id", KZ._as.id); }; } ["insert", "update", "upsert", "delete"].forEach(function (m) { q[m] = fake; }); return q; };
    var WR = /^(track|set_|log_|submit|start_|save_|claim|ping|release|kick|mark|answer|student_|vote_proposal|quran_(mark|rate|rep)|brain_add|notice_done|push_|request|send|cast|issue|teacher|owner|decide|room_(sub|unsub|mark)|club_join|lib_|register)/;
    var orpc = sb.rpc.bind(sb);
    sb.rpc = function (n, a) { if (WR.test(n)) return Promise.resolve({ data: null, error: null }); return orpc(n, a); };
    try { var os = sb.storage.from.bind(sb.storage); sb.storage.from = function (b) { var h = os(b); ["upload", "remove", "update", "move", "copy"].forEach(function (m) { h[m] = function () { return Promise.resolve({ data: null, error: null }); }; }); return h; }; } catch (e) {}
    try { sb.auth.updateUser = function () { return Promise.resolve({ data: null, error: { message: "demo" } }); }; } catch (e) {}
  };
  // floating tools that only make sense for a real account
  ["mountBellButton", "pushAsk"].forEach(function (n) { var o = KZ[n]; if (typeof o !== "function") return; KZ[n] = function () { if (KZ.isDemo()) return; return o.apply(KZ, arguments); }; });
  // header: 🔒 on restricted links + a thin "demo" bar
  var os2 = KZ.shell;
  KZ.shell = function () {
    var r = os2.apply(KZ, arguments);
    if (KZ.profile && KZ.profile.username === "demo") {
      var MAP = { "review.html": "review", "flashcards.html": "flashcards", "attendance.html": "attendance", "speaking.html": "speaking", "certificates.html": "certificates", "tasks.html": "p_tasks", "messages.html": "p_messages", "skills.html": "p_skills", "examprep.html": "exam_prep", "exams.html": "p_exams", "friends.html": "friends", "schedule.html": "p_schedule", "live.html": "p_live", "payments.html": "p_payments", "account.html": "p_account", "community.html": "p_community", "quran.html": "p_quran", "library.html": "p_library", "brain.html": "p_brain" };
      document.querySelectorAll("#appHeader nav.links a").forEach(function (a) { var h = a.getAttribute("href"); if (MAP[h] && mode(MAP[h]) === "lock" && !/🔒/.test(a.textContent)) a.textContent = a.textContent + " 🔒"; });
      if (!document.getElementById("kzDemoBar")) {
        var b = document.createElement("div"); b.id = "kzDemoBar";
        b.style.cssText = "background:linear-gradient(90deg,#7a1530,#0B1F44);color:#fff;text-align:center;padding:10px 12px;font:700 14px Tajawal,sans-serif;position:sticky;top:0;z-index:60;display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;justify-content:center;box-shadow:0 3px 12px rgba(0,0,0,.3)";
        b.innerHTML = '<span>🎓 أنت الآن في <b>الحساب التجريبي</b> (لتشاهد التجربة من الداخل، ولا يُحفظ فيه شيء)</span><a href="placement.html" id="kzDemoCta" style="background:#D4AF37;color:#0B1F44;font:800 17px Tajawal,sans-serif;padding:10px 24px;border-radius:999px;text-decoration:none;box-shadow:0 4px 14px rgba(0,0,0,.35);white-space:nowrap">📝 خذ اختبار تحديد المستوى الآن</a>';
        var h = document.getElementById("appHeader"); if (h && h.parentNode) h.parentNode.insertBefore(b, h);
      }
    }
    return r;
  };
})();


/* ===== "#do=<action>" links: a notice / message button can open any on-page tool (opinion, look, board, tour, routines, search) ===== */
(function () {
  var KZ = window.KZ; if (!KZ) return;
  function click(id) { var e = document.getElementById(id); if (e) e.click(); }
  var ACT = {
    opinion: function () { KZ.openOpinion && KZ.openOpinion(); },
    look: function () { KZ.openLook && KZ.openLook(); },
    board: function () { KZ.openBoard && KZ.openBoard(); },
    tour: function () { KZ.startTour && KZ.startTour(); },
    routines: function () { KZ.openRoutines && KZ.openRoutines(); },
    search: function () { KZ.openSearch && KZ.openSearch(); },
    recap: function () { KZ.openRecap && KZ.openRecap(); },
    todo: function () { click("kzTodo"); }, recorder: function () { click("kzrFab"); }, timer: function () { click("kzTimFab"); }, pen: function () { click("kzPen"); }
  };
  function run() {
    var m = /#do=(\w+)/.exec(location.hash); if (!m || !ACT[m[1]]) return;
    var go = ACT[m[1]], tries = 0;
    (function wait() { if (!KZ.user && tries++ < 40) return setTimeout(wait, 300); try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {} setTimeout(go, 400); })();
  }
  window.addEventListener("hashchange", run);
  if (document.readyState === "complete") run(); else window.addEventListener("load", run);
})();


/* ===== floating tools: translator + add-word (teacher) + per-account on/off for every tool ===== */
(function () {
  var KZ = window.KZ; if (!KZ || !KZ.sb) return;
  var sb = KZ.sb, esc = KZ.esc;
  var TOOLS = [
    { id: "board", ic: "🧑‍🏫", name: "السبورة", sel: ["#kzbFab"] },
    { id: "recorder", ic: "🎙", name: "المسجّل الصوتي", sel: ["#kzrFab", "#kzrP"] },
    { id: "bell", ic: "🔔", name: "الإشعارات", sel: ["#kzBell", "#kzBellP"] },
    { id: "todo", ic: "✅", name: "قائمة المهام", sel: ["#kzTodo", "#kzTodoP"] },
    { id: "pen", ic: "🖍", name: "القلم (التعليم على الشاشة)", sel: ["#kzPen", "#kzPenP", "#kzPenCv", "#kzPenDot"] },
    { id: "timer", ic: "⏱", name: "المؤقت", sel: ["#kzTimFab"] },
    { id: "translator", ic: "🔤", name: "المترجم", sel: ["#kzTrFab", "#kzTrP"] },
    { id: "addword", ic: "➕", name: "إضافة كلمة", sel: ["#kzAwFab"] },
    { id: "speedread", ic: "⚡", name: "القراءة السريعة", sel: ["#kzSrFab", "#kzSrP"] },
    { id: "notebook", ic: "📓", name: "الدفتر", sel: ["#kzNbFab"] }
  ];
  var isTeacher = function () { return KZ.profile && KZ.profile.role === "teacher"; };
  function KEY() { return "kz-tools-off-" + (KZ.user ? KZ.user.id : "x"); }
  KZ.toolsOff = function () { try { return JSON.parse(localStorage.getItem(KEY()) || "[]"); } catch (e) { return []; } };
  KZ.toolOn = function (id) { return KZ.toolsOff().indexOf(id) < 0; };
  function canAdd() { return KZ.profile && (KZ.profile.role === "teacher" || (KZ.profile.role === "student" && KZ.profile.status === "active" && !(KZ.isDemo && KZ.isDemo()))); }
  KZ.applyTools = function () {
    var off = KZ.toolsOff(), css = TOOLS.filter(function (t) { return off.indexOf(t.id) >= 0; }).map(function (t) { return t.sel.join(","); }).join(",");
    var st = document.getElementById("kzToolsOff"); if (!st) { st = document.createElement("style"); st.id = "kzToolsOff"; document.head.appendChild(st); }
    st.textContent = css ? css + "{display:none!important}" : "";
  };
  // the on/off list inside «مظهري»
  KZ.toolsUI = function (box) {
    if (!box) return;
    function draw() {
      var off = KZ.toolsOff();
      box.innerHTML = TOOLS.filter(function (t) { return t.id !== "addword" || canAdd(); }).map(function (t) {
        var on = off.indexOf(t.id) < 0;
        return '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:4px 0"><span>' + t.ic + " " + esc(t.name) + '</span><button type="button" class="btn ' + (on ? "btn-primary" : "btn-ghost") + ' sm" data-tl="' + t.id + '" aria-pressed="' + on + '">' + (on ? "✅ ظاهرة" : "🚫 مخفية") + "</button></div>";
      }).join("");
      box.querySelectorAll("[data-tl]").forEach(function (b) { b.onclick = function () {
        var id = b.getAttribute("data-tl"), o = KZ.toolsOff(), i = o.indexOf(id);
        if (i >= 0) o.splice(i, 1); else o.push(id);
        try { localStorage.setItem(KEY(), JSON.stringify(o)); } catch (e) {}
        KZ.applyTools(); draw();
      }; });
    }
    draw();
  };

  // ---------- translator (English <-> Arabic, meaning + examples) ----------
  async function trAr2En(text) {
    var g1 = KZ._gt ? await KZ._gt(text, "ar", "en") : ""; if (g1) return g1;
    try { var r = await fetch("https://api.mymemory.translated.net/get?q=" + encodeURIComponent(text) + "&langpair=ar|en"); var j = await r.json(); var t = j && j.responseData && j.responseData.translatedText; return t && !/MYMEMORY|QUERY LENGTH/i.test(t) ? t : ""; } catch (e) { return ""; }
  }
  function say(t) { try { if (KZ.speak) KZ.speak(t); else { var u = new SpeechSynthesisUtterance(t); u.lang = "en-GB"; speechSynthesis.cancel(); speechSynthesis.speak(u); } } catch (e) {} }
  KZ.translatorUI = function (box) {
    box.innerHTML = '<div dir="rtl"><div style="display:flex;gap:6px"><input data-q dir="auto" autocomplete="off" placeholder="اكتب كلمة أو جملة (إنجليزي أو عربي)" style="flex:1;min-width:0"><button class="btn btn-primary sm" type="button" data-go>ترجم</button></div><div data-out class="muted" style="margin-top:10px;line-height:1.8">اكتب كلمة إنجليزية فتظهر لك: معناها بالعربية، وتعريفها، ومثال بالإنجليزية ومثال بالعربية. أو اكتب بالعربية فتظهر الترجمة الإنجليزية.</div></div>';
    var q = box.querySelector("[data-q]"), out = box.querySelector("[data-out]");
    function row(label, html) { return '<div style="margin-top:8px"><div class="muted" style="font-size:.8rem">' + label + "</div>" + html + "</div>"; }
    async function go() {
      var t = q.value.trim(); if (!t) return;
      out.className = ""; out.innerHTML = '<span class="muted">جارٍ الترجمة...</span>';
      var ar = /[؀-ۿ]/.test(t), h = "", word = null, enText = "";
      if (ar) {
        enText = await trAr2En(t);
        h += row("بالإنجليزية", '<div dir="ltr" style="font-size:1.3rem;font-weight:800">' + esc(enText || "لم أجد ترجمة.") + (enText ? ' <button type="button" class="btn btn-ghost sm" data-say="' + esc(enText) + '">🔊</button>' : "") + "</div>");
        if (/^[A-Za-z][A-Za-z'’-]{0,30}$/.test(enText)) word = enText;
      } else if (/^[A-Za-z][A-Za-z'’-]{0,30}$/.test(t)) word = t;
      else {
        var a = KZ.translateAr ? await KZ.translateAr(t) : "";
        h += row("بالعربية", '<div style="font-size:1.25rem;font-weight:800">' + esc(a || "لم أجد ترجمة.") + '</div><div dir="ltr" style="margin-top:4px">' + esc(t) + ' <button type="button" class="btn btn-ghost sm" data-say="' + esc(t) + '">🔊</button></div>');
      }
      var o = null;
      if (word && KZ.wordLookup) {
        o = await KZ.wordLookup(word);
        h = row("المعنى بالعربية", '<div style="font-size:1.35rem;font-weight:800">' + esc(o.ar || "لم أجد ترجمة.") + '</div><div dir="ltr" style="margin-top:4px;font-weight:700">' + esc(word) + ' <button type="button" class="btn btn-ghost sm" data-say="' + esc(word) + '">🔊</button></div>') + h;
        if (o.def) h += row("التعريف بالإنجليزية", '<div dir="ltr" style="opacity:.9">' + esc(o.def) + "</div>");
        if (o.ex) h += row("مثال بالإنجليزية", '<div dir="ltr">' + esc(o.ex) + ' <button type="button" class="btn btn-ghost sm" data-say="' + esc(o.ex) + '">🔊</button></div>');
        if (o.exAr) h += row("مثال بالعربية", '<div>' + esc(o.exAr) + "</div>");
        if (!o.ex) h += row("مثال", '<div class="muted">لم أجد مثالاً لهذه الكلمة.</div>');
        if (canAdd()) h += '<div style="margin-top:10px"><button type="button" class="btn btn-ghost sm" data-add>' + (isTeacher() ? "➕ أضف هذه الكلمة (لدرس أو لطلاب)" : "➕ أضفها لكلماتي") + "</button></div>";
      }
      out.innerHTML = h;
      out.querySelectorAll("[data-say]").forEach(function (b) { b.onclick = function () { say(b.getAttribute("data-say")); }; });
      var ad = out.querySelector("[data-add]"); if (ad) ad.onclick = function () { KZ.openAddWord({ en: word, ar: o && o.ar, ex: o && o.ex, exAr: o && o.exAr }); };
    }
    box.querySelector("[data-go]").onclick = go;
    q.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); go(); } });
    return q;
  };
  KZ.mountTranslatorButton = function () {
    if (document.getElementById("kzTrFab") || !document.body) return;
    var b = document.createElement("button"); b.id = "kzTrFab"; b.type = "button"; b.setAttribute("aria-label", "المترجم (اسحب لتحريكه)"); b.title = "المترجم"; b.textContent = "🔤";
    b.style.cssText = "position:fixed;z-index:900;width:44px;height:44px;font-size:20px;line-height:1;border:2px solid #D4AF37;background:#0B1F44;color:#F8F4E9;border-radius:50%;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center;padding:0;opacity:.92";
    document.body.appendChild(b);
    KZ.dragFab(b, "kz-fab-tr", 60, function () { return Math.round(innerHeight * 0.42) + 156; });
    b.addEventListener("click", function () {
      var p = document.getElementById("kzTrP"); if (p) { p.remove(); return; }
      p = document.createElement("div"); p.id = "kzTrP"; p.setAttribute("role", "dialog"); p.setAttribute("aria-label", "المترجم");
      p.style.cssText = "position:fixed;z-index:901;bottom:70px;inset-inline-start:16px;width:min(400px,calc(100vw - 32px));max-height:calc(100dvh - 100px);overflow-y:auto;background:var(--surface,#0B1F44);color:var(--text,#F8F4E9);border:2px solid #D4AF37;border-radius:16px;padding:12px;box-shadow:0 12px 36px rgba(0,0,0,.45)";
      p.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><strong>🔤 المترجم</strong><button type="button" class="btn btn-ghost sm" data-x aria-label="إغلاق">✕</button></div><div data-b></div>';
      document.body.appendChild(p);
      var q = KZ.translatorUI(p.querySelector("[data-b]")); q.focus();
      (function () { var fb = document.getElementById("kzTrFab"); if (!fb) return; var r = fb.getBoundingClientRect(), pw = p.offsetWidth, x = r.left > innerWidth / 2 ? r.left - pw - 8 : r.right + 8;
        p.style.left = Math.max(8, Math.min(innerWidth - pw - 8, x)) + "px"; p.style.right = "auto"; p.style.bottom = "auto";
        p.style.top = Math.max(8, Math.min(innerHeight - Math.max(p.offsetHeight, 320) - 8, r.top - 20)) + "px"; p.style.maxHeight = "calc(100vh - " + p.style.top + " - 8px)"; })();
      p.querySelector("[data-x]").onclick = function () { p.remove(); };
    });
  };

  // ---------- add a word ----------
  // Student: adds to his OWN words (they are reviewed automatically, after the lesson cards).
  // Teacher: adds to a lesson, or to one student / several students / a group / a club (their own words).
  KZ.openAddWord = async function (pre) {
    pre = pre || {};
    var old = document.getElementById("kzAwP"); if (old) old.remove();
    var teacher = isTeacher(), me = KZ.user && KZ.user.id;
    var d = document.createElement("div"); d.id = "kzAwP"; d.setAttribute("role", "dialog");
    d.style.cssText = "position:fixed;z-index:100005;bottom:70px;left:50%;transform:translateX(-50%);width:min(480px,94vw);background:var(--surface,#0B1F44);color:var(--text,#F8F4E9);border:2px solid #D4AF37;border-radius:16px;padding:14px;box-shadow:0 12px 36px rgba(0,0,0,.45);max-height:calc(100dvh - 90px);overflow-y:auto";
    var target = teacher ? '<label for="awT">أضف الكلمة إلى</label><select id="awT" data-nosearch><option value="me">🖥 النظام</option><option value="lesson">📚 درس (لكل من فُتحت له كلمات الدرس)</option><option value="users">👤 طالب أو عدة طلاب أحدّدهم</option><option value="group">👥 مجموعة</option><option value="club">📖 أعضاء نادٍ</option></select>' +
      '<div id="awTL" class="grid2"><div><label for="awL1">المستوى</label><select id="awL1" data-nosearch>' + ["A1", "A2", "B1", "B2", "C1"].map(function (l) { return "<option>" + l + "</option>"; }).join("") + '</select></div><div><label for="awN">الدرس</label><select id="awN" data-nosearch></select></div></div>' +
      '<div id="awTU" hidden><input id="awQ" placeholder="🔎 ابحث باسم الطالب" style="width:100%"><div class="btns" style="margin:4px 0"><button type="button" class="btn btn-ghost sm" id="awAll">حدّد كل الظاهر</button><button type="button" class="btn btn-ghost sm" id="awNone">إلغاء التحديد</button></div><div id="awUL" style="max-height:150px;overflow:auto;border:1px solid var(--line,#345);border-radius:10px;padding:4px 8px"></div></div>' +
      '<div id="awTG" hidden><select id="awG" data-nosearch></select></div><div id="awTC" hidden><select id="awC" data-nosearch></select></div><p class="muted" id="awCnt" style="margin:4px 0"></p><div id="awDef" style="margin:6px 0"></div>' : '';
    d.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center"><strong>➕ ' + (teacher ? "إضافة كلمة" : "كلمة جديدة لمراجعتي") + '</strong><span><button type="button" class="btn btn-ghost sm" data-my>📋 كلماتي</button> <button type="button" class="btn btn-ghost sm" data-x aria-label="إغلاق">✕</button></span></div>' +
      '<div class="form" dir="rtl" id="awForm">' + target +
      '<label for="awE">الكلمة بالإنجليزية</label><div style="display:flex;gap:6px"><input id="awE" dir="ltr" autocomplete="off" style="flex:1"><button type="button" class="btn btn-ghost sm" id="awG2">✨ اقترح</button></div>' +
      '<label for="awA">المعنى بالعربية</label><input id="awA" dir="rtl"><label for="awX1">مثال بالإنجليزية (اختياري)</label><input id="awX1" dir="ltr"><label for="awX2">ترجمة المثال (اختياري)</label><input id="awX2" dir="rtl">' +
      '<div class="btns"><button type="button" class="btn btn-primary" id="awS">💾 أضف</button><span class="muted" id="awM"></span></div>' +
      '<p class="muted" style="font-size:.8rem;margin:6px 0 0">' + (teacher ? "«النظام»: تُضاف فوراً. للدرس: تصل لمن فُتحت له كلمات الدرس. للطلاب والمجموعة والنادي: تُضاف إلى كلماتهم الخاصة وتظهر في مراجعتهم بعد بطاقات الدروس." : "تُضاف إلى مراجعتك تلقائياً وتظهر بعد مراجعة كلمات دروسك. أضف ما شئت من الكلمات (حتى 500).") + '</p></div><div id="awList" hidden></div>';
    document.body.appendChild(d);
    var g = function (i) { return d.querySelector("#" + i); };
    d.querySelector("[data-x]").onclick = function () { d.remove(); };
    var lessons = [], students = [], groups = [], clubs = [], picked = {};
    function say2(t) { g("awM").textContent = t; }
    if (teacher) {
      try { lessons = KZ._lsCache || JSON.parse(sessionStorage.getItem("kz-ls-cache") || "null") || []; } catch (e) { lessons = []; }
      if (!lessons.length) { try { lessons = (await sb.from("lessons").select("id,level,num,title").order("level").order("num")).data || []; KZ._lsCache = lessons; try { sessionStorage.setItem("kz-ls-cache", JSON.stringify(lessons)); } catch (e) {} } catch (e) {} } else KZ._lsCache = lessons;
      var curId = new URLSearchParams(location.search).get("id"), cur = lessons.filter(function (l) { return l.id === curId; })[0] || (function () { var m = /^([A-C][12])-L(\d+)$/.exec(curId || ""); return m ? { id: curId, level: m[1], num: Number(m[2]) } : null; })();
      var fillLessons = function () { var lv = g("awL1").value; g("awN").innerHTML = lessons.filter(function (l) { return l.level === lv; }).map(function (l) { return '<option value="' + l.num + '">الدرس ' + l.num + " · " + esc(l.title || "") + "</option>"; }).join(""); };
      if (cur) g("awL1").value = cur.level; fillLessons(); if (cur) g("awN").value = String(cur.num);
      g("awL1").onchange = fillLessons;
      var drawUsers = function () {
        var q = (g("awQ").value || "").trim().toLowerCase();
        var list = students.filter(function (s) { return !q || (s.full_name + " " + (s.username || "")).toLowerCase().indexOf(q) >= 0; });
        g("awUL").innerHTML = list.map(function (s) { return '<label style="display:flex;gap:8px;align-items:center;padding:3px 0"><input type="checkbox" data-u="' + s.id + '"' + (picked[s.id] ? " checked" : "") + '> ' + esc(s.full_name) + ' <small class="muted">' + esc(s.level || "") + "</small></label>"; }).join("") || '<span class="muted">لا نتائج.</span>';
        g("awUL").querySelectorAll("[data-u]").forEach(function (c) { c.onchange = function () { if (c.checked) picked[c.getAttribute("data-u")] = 1; else delete picked[c.getAttribute("data-u")]; count(); }; });
        count();
      };
      var members = async function (kind) {
        var id = Number(g(kind === "group" ? "awG" : "awC").value); if (!id) return [];
        var r = kind === "group" ? await sb.from("group_members").select("user_id").eq("group_id", id) : await sb.from("club_members").select("user_id").eq("club_id", id);
        return (r.data || []).map(function (x) { return x.user_id; });
      };
      var count = async function () {
        var t = g("awT").value, n = 0;
        if (t === "users") n = Object.keys(picked).length; else if (t === "group" || t === "club") { n = (await members(t)).length; }
        g("awCnt").textContent = t === "lesson" ? "" : "سيصل إلى " + n + " طالب" + (n === 1 ? "" : "اً");
      };
      g("awT").onchange = async function () {
        var t = g("awT").value;
        try { localStorage.setItem("kz-aw-t", t); } catch (e) {}
        g("awTL").hidden = t !== "lesson"; g("awTU").hidden = t !== "users"; g("awTG").hidden = t !== "group"; g("awTC").hidden = t !== "club";
        if (t === "users" && !students.length) { try { students = (await sb.from("profiles").select("id,full_name,username,level,status").eq("role", "student").eq("status", "active").order("full_name")).data || []; } catch (e) {} drawUsers(); }
        if (t === "group" && !groups.length) { try { groups = (await sb.from("student_groups").select("id,name").order("name")).data || []; } catch (e) {} g("awG").innerHTML = groups.map(function (x) { return '<option value="' + x.id + '">' + esc(x.name) + "</option>"; }).join("") || "<option value=''>لا مجموعات</option>"; }
        if (t === "club" && !clubs.length) { try { clubs = (await sb.from("clubs").select("id,title").order("title")).data || []; } catch (e) {} g("awC").innerHTML = clubs.map(function (x) { return '<option value="' + x.id + '">' + esc(x.title) + "</option>"; }).join("") || "<option value=''>لا أندية</option>"; }
        count();
      };
      // inside a lesson page the word goes to that lesson; anywhere else (library, quran, dashboard...) it goes straight to my own list
      var dt = cur ? "lesson" : (function () { try { return localStorage.getItem("kz-aw-t") || "me"; } catch (e) { return "me"; } })(); if (dt === "lesson" && !cur) dt = "me"; g("awT").value = dt; g("awT").onchange();
      // ---- fixed default target for 2 hours: every word added goes straight to it, no dialog (stop it any time) ----
      var DEFK = "kz-aw-def";
      var defGet = function () { try { var o = JSON.parse(localStorage.getItem(DEFK) || "null"); return o && o.until > Date.now() ? o : null; } catch (e) { return null; } };
      var defPaint = function () {
        var o = defGet(), b = g("awDef"); if (!b) return;
        if (o) { var m = Math.max(1, Math.round((o.until - Date.now()) / 60000)); b.innerHTML = '<div style="border:1px solid #D4AF37;border-radius:10px;padding:6px 10px;background:rgba(212,175,55,.12)">📌 <b>هدف ثابت:</b> ' + esc(o.label) + ' <small class="muted">(يتبقى نحو ' + m + ' دقيقة؛ أي كلمة تضيفها تذهب إليه مباشرة بدون هذه النافذة)</small><div class="btns" style="margin-top:4px"><button type="button" class="btn btn-ghost sm" id="awDefX">⏹ إيقاف</button><button type="button" class="btn btn-ghost sm" id="awDefP">⏱ ساعتان من الآن</button></div></div>'; g("awDefX").onclick = function () { try { localStorage.removeItem(DEFK); } catch (e) {} defPaint(); KZ.toast("أُوقف الهدف الثابت"); }; g("awDefP").onclick = function () { o.until = Date.now() + 7200000; try { localStorage.setItem(DEFK, JSON.stringify(o)); } catch (e) {} defPaint(); KZ.toast("مُدّد ساعتين"); }; }
        else { b.innerHTML = '<button type="button" class="btn btn-ghost sm" id="awDefS">📌 اجعل هذا الاختيار ثابتاً لمدة ساعتين</button>'; g("awDefS").onclick = function () { defSave(); }; }
      };
      var defSave = function () {
        var t = g("awT").value, o = { t: t, until: Date.now() + 7200000 };
        if (t === "me") o.label = "النظام"; else if (t === "lesson") { o.lv = g("awL1").value; o.num = Number(g("awN").value); o.label = "الدرس " + o.lv + " · " + o.num; }
        else if (t === "users") { o.ids = Object.keys(picked); if (!o.ids.length) { say2("اختر طالباً واحداً على الأقل أولاً."); return; } o.label = o.ids.length + " طالب محدّدين"; }
        else { var sel = g(t === "group" ? "awG" : "awC"); o.id = sel.value; if (!o.id) { say2("اختر هدفاً أولاً."); return; } o.label = (t === "group" ? "مجموعة: " : "نادي: ") + (sel.options[sel.selectedIndex] ? sel.options[sel.selectedIndex].text : ""); }
        try { localStorage.setItem(DEFK, JSON.stringify(o)); } catch (e) {} defPaint(); KZ.toast("📌 صار هذا هدفك الثابت ساعتين");
      };
      var defApply = async function (o) {
        g("awT").value = o.t; await g("awT").onchange();
        if (o.t === "lesson") { g("awL1").value = o.lv; fillLessons(); g("awN").value = String(o.num); }
        else if (o.t === "users") { picked = {}; o.ids.forEach(function (i) { picked[i] = 1; }); count(); }
        else if (o.t === "group") { g("awG").value = o.id; count(); } else if (o.t === "club") { g("awC").value = o.id; count(); }
      };
      var DEF0 = defGet(); if (cur && DEF0 && DEF0.t !== "lesson") DEF0 = null; d._kzDef = DEF0; d._kzDefApply = defApply; defPaint();
      g("awQ").oninput = drawUsers; g("awG").onchange = count; g("awC").onchange = count;
      g("awAll").onclick = function () { g("awUL").querySelectorAll("[data-u]").forEach(function (c) { c.checked = true; picked[c.getAttribute("data-u")] = 1; }); count(); };
      g("awNone").onclick = function () { picked = {}; drawUsers(); };
    }
    g("awE").value = pre.en || ""; g("awA").value = pre.ar || ""; g("awX1").value = pre.ex || ""; g("awX2").value = pre.exAr || "";
    async function suggest() {
      var w = g("awE").value.trim(); if (!w || !KZ.wordLookup) return;
      say2("جارٍ البحث...");
      try { var o = await KZ.wordLookup(w); if (!g("awA").value) g("awA").value = o.ar || ""; if (!g("awX1").value) g("awX1").value = o.ex || ""; if (!g("awX2").value) g("awX2").value = o.exAr || ""; say2(o.ar ? "راجع الاقتراح وعدّله." : "لم أجد اقتراحاً."); } catch (e) { say2(""); }
    }
    g("awG2").onclick = suggest;
    g("awE").addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); suggest(); } });
    // personal rows: one flashcards row per student (level 'P' never reaches other students)
    async function addPersonal(uids, en, ar, e1, e2) {
      var have = {}; try { var ex = await sb.from("flashcards").select("owner_id").in("owner_id", uids).ilike("english", en); (ex.data || []).forEach(function (r) { have[r.owner_id] = 1; }); } catch (e) {}
      var rows = uids.filter(function (u) { return !have[u]; }).map(function (u) { return { owner_id: u, added_by: me, level: "P", lesson_num: 0, english: en, arabic: ar, example_en: e1, example_ar: e2 }; });
      for (var i = 0; i < rows.length; i += 100) { var r = await sb.from("flashcards").insert(rows.slice(i, i + 100)); if (r.error) return { error: r.error }; }
      return { added: rows.length, skipped: uids.length - rows.length };
    }
    g("awS").onclick = async function () {
      var en = g("awE").value.trim(), ar = g("awA").value.trim(), e1 = g("awX1").value.trim() || null, e2 = g("awX2").value.trim() || null;
      if (!en) { say2("اكتب الكلمة."); return; } if (!ar) { say2("اكتب المعنى بالعربية."); return; }
      var t = teacher ? g("awT").value : "me", btn = this; btn.disabled = true;
      try {
        if (t === "lesson") {
          var lv = g("awL1").value, num = Number(g("awN").value);
          if (!num && num !== 0) { say2("اختر الدرس."); return; }
          var ex = await sb.from("flashcards").select("id").eq("level", lv).eq("lesson_num", num).ilike("english", en).limit(1);
          if (ex.data && ex.data.length) { say2("هذه الكلمة موجودة في الدرس من قبل."); return; }
          var r = await sb.from("flashcards").insert({ level: lv, lesson_num: num, english: en, arabic: ar, example_en: e1, example_ar: e2 });
          if (r.error) { say2("تعذر الحفظ: " + r.error.message); return; }
          KZ.toast("أُضيفت «" + en + "» إلى " + lv + " · الدرس " + num + " ✔");
          try { document.dispatchEvent(new CustomEvent("kz:word-added", { detail: { level: lv, num: num } })); } catch (e) {}
        } else {
          var uids = [];
          if (t === "me") uids = [me]; else if (t === "users") uids = Object.keys(picked); else uids = await members(t);
          if (!uids.length) { say2("لا يوجد طلاب مختارون."); return; }
          var res = await addPersonal(uids, en, ar, e1, e2);
          if (res.error) { say2(/limit/i.test(res.error.message || "") ? "وصلتَ إلى الحد الأقصى (500 كلمة). احذف بعضها من «كلماتي»." : "تعذر الحفظ: " + res.error.message); return; }
          KZ.toast(res.added ? "أُضيفت «" + en + "» إلى " + (t === "me" ? "النظام" : res.added + " طالب") + " ✔" + (res.skipped ? " (وتخطّينا " + res.skipped + " عنده الكلمة)" : "") : "الكلمة موجودة عندهم من قبل.");
        }
        ["awE", "awA", "awX1", "awX2"].forEach(function (k) { g(k).value = ""; }); say2("أضف كلمة أخرى أو أغلق."); g("awE").focus();
      } finally { btn.disabled = false; }
    };
    // fixed target active + a word given (from the translation popup, the book, the speed reader): add it straight away
    if (teacher && d._kzDef && pre.en) {
      try {
        await d._kzDefApply(d._kzDef);
        if (!g("awA").value) await suggest();
        if (g("awA").value.trim()) { await g("awS").onclick(); if (!g("awA").value) { d.remove(); return; } }
      } catch (e) {}
    }
    // a student's own list (view / delete)
    var my = d.querySelector("[data-my]");
    if (my) my.onclick = async function () {
      var box = d.querySelector("#awList"), form = d.querySelector("#awForm");
      if (!box.hidden) { box.hidden = true; form.hidden = false; my.textContent = "📋 كلماتي"; return; }
      my.textContent = "↩ رجوع"; form.hidden = true; box.hidden = false; box.innerHTML = '<p class="muted">جارٍ التحميل...</p>';
      var r = await sb.from("flashcards").select("id,english,arabic,added_by").eq("owner_id", me).order("id", { ascending: false });
      var rows = r.data || [];
      box.innerHTML = '<p class="muted" style="margin:6px 0">' + rows.length + ' كلمة في مراجعتك الخاصة</p>' + (rows.map(function (x) { return '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;border-bottom:1px solid var(--line,#345);padding:4px 0"><span dir="ltr"><b>' + esc(x.english) + '</b></span><span>' + esc(x.arabic || "") + '</span>' + (x.added_by === me ? '<button type="button" class="btn btn-ghost sm" data-del="' + x.id + '" aria-label="حذف">🗑</button>' : '<small class="muted">من المعلم</small>') + "</div>"; }).join("") || '<p class="muted">لم تضف كلمات بعد.</p>');
      box.querySelectorAll("[data-del]").forEach(function (b) { b.onclick = async function () { var x = await sb.from("flashcards").delete().eq("id", Number(b.getAttribute("data-del"))); if (x.error) { KZ.toast("تعذر الحذف", true); return; } b.closest("div").remove(); }; });
    };
    g("awE").focus();
  };
  KZ.mountAddWordButton = function () {
    if (document.getElementById("kzAwFab") || !document.body || !canAdd()) return;
    var b = document.createElement("button"); b.id = "kzAwFab"; b.type = "button"; b.setAttribute("aria-label", "إضافة كلمة (اسحب لتحريكه)"); b.title = isTeacher() ? "إضافة كلمة (لدرس أو لطلاب)" : "أضف كلمة لمراجعتي"; b.textContent = "➕";
    b.style.cssText = "position:fixed;z-index:900;width:44px;height:44px;font-size:20px;line-height:1;border:2px solid #D4AF37;background:#0B1F44;color:#F8F4E9;border-radius:50%;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center;padding:0;opacity:.92";
    document.body.appendChild(b);
    KZ.dragFab(b, "kz-fab-aw", 60, function () { return Math.round(innerHeight * 0.42) + 208; });
    b.addEventListener("click", function () { var p = document.getElementById("kzAwP"); if (p) p.remove(); else KZ.openAddWord(); });
  };

  // mount on every portal page (same rule as the other floating tools)
  if (!/(login|reset|verify|check)\.html/.test(location.pathname)) setInterval(function () {
    try {
      if (!KZ.user || !KZ.profile || !document.body) return;
      if (KZ.profile.role === "student" && KZ.profile.status === "stopped") return;
      KZ.mountTranslatorButton(); KZ.mountAddWordButton(); KZ.applyTools();
    } catch (e) {}
  }, 1500);
})();


/* ===== REQUIRED items: a notice or survey the teacher marked "required" blocks the student's pages until he finishes it ===== */


/* ===== REQUIRED items: a notice or survey the teacher marked "required" blocks the student's pages until he finishes it ===== */
(function () {
  var KZ = window.KZ; if (!KZ) return;
  var here = (location.pathname.split("/").pop() || "index.html").toLowerCase(), timer = null;
  function pageOf(u) { return String(u || "").split("#")[0].split("?")[0].toLowerCase(); }
  function esc(t) { return KZ.esc ? KZ.esc(t) : String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  async function pending() {
    var notes = [], svs = [];
    try { notes = (await KZ.myNotices()).filter(function (n) { return n.required && !(n.action_url && !/#do=/.test(n.action_url) && pageOf(n.action_url) === here); }); } catch (e) {}
    try {
      var ss = (await KZ.sb.from("surveys").select("id,title").eq("closed", false).eq("required", true)).data || [];
      if (ss.length) { var mine = ((await KZ.sb.from("survey_answers").select("survey_id").eq("user_id", KZ.user.id)).data || []).map(function (x) { return x.survey_id; }); svs = ss.filter(function (x) { return mine.indexOf(x.id) < 0; }); }
    } catch (e) {}
    return { notes: notes, svs: svs };
  }
  function go(url) {
    if (!url) return;
    if (/#do=/.test(url) && (pageOf(url) === here || url.charAt(0) === "#")) { location.hash = ""; setTimeout(function () { location.hash = "#do=" + /#do=([a-z]+)/.exec(url)[1]; }, 30); return; }
    if (/^https?:/i.test(url)) window.open(url, "_blank", "noopener"); else location.href = url;
  }
  async function check() {
    try {
      if (!KZ.profile || KZ.profile.role !== "student" || (KZ.isDemo && KZ.isDemo())) return;
      var r = await pending(), ov = document.getElementById("kzReqGate");
      if (!r.notes.length && !r.svs.length) { if (ov) ov.remove(); if (timer) { clearInterval(timer); timer = null; } return; }
      if (!timer) timer = setInterval(check, 4000);
      if (r.svs.length) { if (ov) ov.remove(); if (!document.getElementById("kzSvReq")) KZ.customSurveys({ required: true }); return; }
      var n = r.notes[0], more = r.notes.length > 1 ? '<div class="muted" style="margin-top:8px">متبقٍ ' + (r.notes.length - 1) + ' بعد هذا</div>' : "";
      var html = '<div role="dialog" aria-modal="true" style="max-width:480px;width:100%;background:var(--surface,#fff);color:var(--text,#111);border:2px solid #D4AF37;border-radius:20px;padding:24px;line-height:1.9;text-align:center"><div style="font-size:2rem">📌</div><h2 style="margin:6px 0">' + esc(n.title) + '</h2>' + (n.body ? '<p style="white-space:pre-wrap;margin:0 0 14px">' + esc(n.body) + '</p>' : "") +
        '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">' + (n.action_url ? '<button class="btn btn-primary" type="button" data-rg="go">' + esc(n.action_label || "انتقل الآن") + ' ←</button>' : "") + (n.allow_done ? '<button class="btn btn-ghost" type="button" data-rg="done">✔ تم</button>' : "") + "</div>" + more +
        '<p class="muted" style="font-size:.85rem;margin:12px 0 0">هذه الخطوة مطلوبة لتتمكن من استخدام حسابك.</p></div>';
      if (!ov) { ov = document.createElement("div"); ov.id = "kzReqGate"; ov.style.cssText = "position:fixed;inset:0;z-index:99990;background:rgba(0,0,0,.88);display:flex;align-items:center;justify-content:center;padding:16px;overflow:auto"; document.body.appendChild(ov); }
      if (ov.getAttribute("data-n") !== String(n.id)) {
        ov.setAttribute("data-n", String(n.id)); ov.innerHTML = html;
        ov.querySelectorAll("[data-rg]").forEach(function (b) { b.onclick = async function () {
          if (b.getAttribute("data-rg") === "go") return go(n.action_url);
          b.disabled = true; try { await KZ.sb.rpc("notice_done", { p_id: n.id }); } catch (e) {} check();
        }; });
      }
    } catch (e) {}
  }
  KZ.requiredCheck = check;
  var orig = KZ.shell;
  KZ.shell = function () { var r = orig.apply(this, arguments); setTimeout(check, 900); return r; };
})();

/* ===== Arabic + English in one sentence: wrap each English piece in invisible direction isolates, so the order stays as written ===== */
(function () {
  var KZ = window.KZ = window.KZ || {};
  var AR = /[\u0600-\u06FF]/, LAT = /[A-Za-z]/;
  var RUN = /[(\[]*[A-Za-z][A-Za-z0-9'\u2019]*(?:[ \t]*[+\-\/,.:;?!()\[\]&=\u2026\u2192"]*[ \t]*[(\[]?[A-Za-z0-9][A-Za-z0-9'\u2019]*)*[)\]?!.]*/g;
  var SKIP = /^(SCRIPT|STYLE|TEXTAREA|INPUT|OPTION|SELECT|CANVAS|TITLE)$/;
  function count(t, c) { return t.split(c).length - 1; }
  function fix(run) {
    var head = "", tail = "", m;
    // a full stop or ! ? after one or two words belongs to the Arabic sentence, not to the English piece
    if (run.split(/\s+/).length < 3 && (m = /[.?!]+$/.exec(run))) { tail = m[0]; run = run.slice(0, -m[0].length); }
    [["(", ")"], ["[", "]"]].forEach(function (p) {
      while (run.charAt(run.length - 1) === p[1] && count(run, p[1]) > count(run, p[0])) { tail = p[1] + tail; run = run.slice(0, -1); }
      while (run.charAt(0) === p[0] && count(run, p[0]) > count(run, p[1])) { head += p[0]; run = run.slice(1); }
    });
    return head + "\u2066" + run + "\u2069" + tail;
  }
  KZ.isolate = function (t) { return AR.test(t) && LAT.test(t) && t.indexOf("\u2066") < 0 ? t.replace(RUN, fix) : t; };
  function doNode(n) { var p = n.parentNode; if (!p || SKIP.test(p.nodeName) || p.isContentEditable) return; var t = n.nodeValue, o = KZ.isolate(t); if (o !== t) n.nodeValue = o; }
  function walk(el) {
    if (el.nodeType === 3) return doNode(el);
    if (el.nodeType !== 1 || SKIP.test(el.nodeName) || (el.classList && el.classList.contains("lb-tl"))) return;
    for (var c = el.firstChild; c; c = c.nextSibling) walk(c);
  }
  KZ.bidiWatch = function (doc) {
    try {
      if (!doc || !doc.body || doc.__kzBidi || doc.documentElement.lang === "en") return; doc.__kzBidi = 1;
      walk(doc.body);
      new (doc.defaultView || window).MutationObserver(function (ms) {
        if (document.documentElement.lang === "en") return;
        ms.forEach(function (m) { if (m.type === "characterData") doNode(m.target); else [].forEach.call(m.addedNodes, walk); });
      }).observe(doc.body, { childList: true, subtree: true, characterData: true });
    } catch (e) {}
  };
  // the invisible marks must not travel with copied text
  document.addEventListener("copy", function (e) {
    var s = String(window.getSelection ? window.getSelection() : "");
    if (!e.defaultPrevented && e.clipboardData && /[\u2066\u2069]/.test(s)) { e.clipboardData.setData("text/plain", s.replace(/[\u2066\u2069]/g, "")); e.preventDefault(); }
  });
  function start() { KZ.bidiWatch(document); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
  // lesson, homework and class pages live in frames
  document.addEventListener("load", function (e) { var f = e.target; if (f && f.tagName === "IFRAME") try { KZ.bidiWatch(f.contentDocument); } catch (x) {} }, true);
})();

// a click outside the add-word box closes it
document.addEventListener("pointerdown", function (e) {
  var p = document.getElementById("kzAwP"), t = e.target;
  if (p && t && t.closest && !p.contains(t) && !t.closest("#kzAwFab,.kz-modal")) p.remove();
}, true);

// ----- speed reading (RSVP) v2: minimize to a ball, saved progress, pivot display, colouring, bottom controls in full screen -----
(function () {
  var KZ = window.KZ; if (!KZ) return;
  var SPEEDS = [60, 80, 100, 120, 140, 160, 180, 200, 220, 240, 260, 280, 300, 330, 360, 400, 440, 480, 520, 560, 600, 650, 700, 750, 800, 900, 1000];
  var SK = "kz-sr-st";
  var THEMES = { auto: { n: "مثل الموقع" }, light: { bg: "#ffffff", fg: "#111111", n: "أبيض" }, sepia: { bg: "#f4ecd8", fg: "#3b2f1e", n: "ورقي" }, dark: { bg: "#0b1020", fg: "#f5f5f5", n: "داكن" }, navy: { bg: "#0B1F44", fg: "#F8F4E9", n: "كحلي وذهبي" }, black: { bg: "#000000", fg: "#ffffff", n: "أسود" } };
  var FONTS = { serif: ["Georgia,Tajawal,serif", "خط بسيط بذيل (Serif)"], sans: ["Tajawal,Arial,sans-serif", "خط واضح (Sans)"], mono: ["Consolas,Menlo,monospace", "خط ثابت العرض"] };
  var HLS = [["orp", "الحرف المركزي"], ["vowels", "الحروف المتحركة a e i o u"], ["alt", "حرف بعد حرف"], ["first", "أول حرف"], ["ends", "أول حرف وآخر حرف"], ["word", "الكلمة كلها"], ["none", "بدون تلوين"]];
  function cfgGet() { var c = {}; try { c = JSON.parse(localStorage.getItem("kz-sr") || "{}"); } catch (e) {} return { edge: c.edge != null ? c.edge : 22, arf: c.arf || "auto", mute: !!c.mute, si: c.si != null ? c.si : 8, chunk: c.chunk || 1, back: c.back || 3, fs: c.fs || 64, ctx: c.ctx !== false, pause: c.pause !== false, hl: c.hl || "orp", hlc: c.hlc || "#d32f2f", hlbg: !!c.hlbg, theme: c.theme || "auto", ff: c.ff || "serif", guide: c.guide !== false, ramp: c.ramp !== false, outside: c.outside !== false, say: !!c.say, shadow: !!c.shadow, shR: c.shR || 1, shLoop: !!c.shLoop, shMode: c.shMode || "word", trw: !!c.trw, shA: c.shA != null ? c.shA : 2, shS: c.shS != null ? c.shS : 1, shB: c.shB != null ? c.shB : 1, shSplit: c.shSplit || "sent", shGap: c.shGap || 1, atr: c.atr || "word", hid: Array.isArray(c.hid) ? c.hid : [], sstop: !!c.sstop, zen: !!c.zen, lang: c.lang || "auto" }; }
  function cfgSet(c) { try { localStorage.setItem("kz-sr", JSON.stringify(c)); } catch (e) {} }
  function stGet() { try { return JSON.parse(localStorage.getItem(SK) || "null"); } catch (e) { return null; } }
  function stSet(t, pos) { try { if (t) localStorage.setItem(SK, JSON.stringify({ t: t.slice(0, 200000), pos: pos, ts: Date.now() })); } catch (e) {} }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function orp(w) { var n = w.replace(/^[^A-Za-z؀-ۿ0-9]+/, ""), lead = w.length - n.length, len = n.replace(/[^A-Za-z؀-ۿ0-9]+$/, "").length, i = len <= 1 ? 0 : len <= 5 ? 1 : len <= 9 ? 2 : 3; i += lead; if (i >= w.length) i = w.length - 1; return i; }
  function inFixed(el) { try { while (el && el !== document.body && el.nodeType === 1) { if (getComputedStyle(el).position === "fixed") return true; el = el.parentElement; } } catch (e) {} return false; }
  function detectAr(t) { var a = (t.match(/[\u0600-\u06FF]/g) || []).length, l = (t.match(/[A-Za-z]/g) || []).length; return a > l; }
  var MARKS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF]/;
  KZ.loadArFont = function () { if (document.getElementById("kzArFontS")) return; var sc = document.createElement("script"); sc.id = "kzArFontS"; sc.src = "arabic-font.js?v=1"; document.head.appendChild(sc); };
  function arFam(c, txt) { var q = c.arf === "quran" || (c.arf !== "plain" && MARKS.test(txt || "")); if (q) KZ.loadArFont(); return q ? "'KZ Quran','Amiri','Scheherazade New','Noto Naskh Arabic',serif" : "Tajawal,'Noto Naskh Arabic',Arial,sans-serif"; }
  var P = null, closeFn = null, miniFn = null;

  KZ.openSpeedReader = function (pre) {
    if (P && document.body.contains(P)) { if (pre && P._load) { P._load(pre); if (P.style.display === "none") P._restore(); return; } if (P.style.display === "none") { P._restore(); } else { miniFn(); } return; }
    var shTok = 0, segs = [], shStep = 0, shownIdx = 0, shV = 1, shCyc = 0, trc = {}, trp = {}, shTimes = {};
    var c = cfgGet(), isAr = false, words = [], pos = 0, timer = null, playing = false, mode = "setup", curText = "", full = false, rampN = 0, ticks = 0;
    var p = document.createElement("div"); p.id = "kzSrP"; p.setAttribute("role", "dialog"); p.setAttribute("aria-label", "القراءة السريعة"); p.dir = "rtl"; P = p;
    var W = Math.min(640, innerWidth - 16);
    function geo() { try { return JSON.parse(localStorage.getItem("kz-sr-geo") || "null"); } catch (e) { return null; } }
    function saveGeo() { if (full || p.style.display === "none") return; var r = p.getBoundingClientRect(); try { localStorage.setItem("kz-sr-geo", JSON.stringify({ l: Math.round(r.left), t: Math.round(r.top), w: Math.round(r.width), h: p.style.height ? Math.round(r.height) : 0 })); } catch (e) {} }
    function normalStyle() { p.style.cssText = "position:fixed;z-index:100002;left:" + Math.max(8, (innerWidth - W) / 2) + "px;top:64px;width:" + W + "px;max-height:calc(100vh - 80px);min-width:300px;display:flex;flex-direction:column;background:var(--surface,#fff);color:var(--text,#111);border:2px solid #D4AF37;border-radius:16px;box-shadow:0 14px 44px rgba(0,0,0,.45);overflow:hidden;resize:both"; var g = geo(); if (g && g.w >= 300) { p.style.width = Math.min(g.w, innerWidth - 8) + "px"; p.style.left = Math.max(0, Math.min(innerWidth - 120, g.l)) + "px"; p.style.top = Math.max(0, Math.min(innerHeight - 60, g.t)) + "px"; if (g.h >= 200) p.style.height = Math.min(g.h, innerHeight - 8) + "px"; } }
    normalStyle(); document.body.appendChild(p);
    function box() { return p.querySelector("#srBody"); }
    function q(s) { return box().querySelector(s); }
    function fab() { return document.getElementById("kzSrFab"); }
    function pct() { return words.length ? Math.round(Math.min(words.length, pos + c.chunk) / words.length * 100) : 0; }
    function save() { if (curText && words.length) stSet(curText, pos); }

    var zen = false, zenMadeFull = false, hintT = null;
    function hint(t) {
      var st = p.querySelector("#srStage"); if (!st) return;
      var h = st.querySelector("#srHint"); if (!h) { h = document.createElement("div"); h.id = "srHint"; h.dir = "rtl"; h.style.cssText = "position:absolute;left:0;right:0;bottom:24px;text-align:center;font-size:.95rem;opacity:.6;pointer-events:none"; st.appendChild(h); }
      h.textContent = t; clearTimeout(hintT); hintT = setTimeout(function () { h.remove(); }, 2200);
    }
    function zenOff() { zen = false; p.classList.remove("kzsr-zen"); var h = p.querySelector("#srHint"); if (h) h.remove(); }
    function setZen(v) {
      if (v === zen && (v || !zenMadeFull)) return;
      if (v) {
        if (!document.getElementById("kzSrZenCss")) {
          var css = document.createElement("style"); css.id = "kzSrZenCss";
          css.textContent = "#kzSrP.kzsr-zen{left:0!important;top:0!important;width:100vw!important;height:100vh!important;height:100dvh!important;max-width:none!important;max-height:none!important;border:0!important;border-radius:0!important;resize:none!important;zoom:1!important}" +
            "#kzSrP.kzsr-zen>*:not(#srBody),#kzSrP.kzsr-zen #srBody>*:not(#srStage),#kzSrP.kzsr-zen #srCtxA,#kzSrP.kzsr-zen #srCtxB{display:none!important}" +
            "#kzSrP.kzsr-zen #srBody{padding:0!important;zoom:1!important}#kzSrP.kzsr-zen #srStage{border-radius:0!important;min-height:0!important;height:100%!important;touch-action:manipulation;-webkit-touch-callout:none}";
          document.head.appendChild(css);
        }
        zen = true; if (!full) { setFull(true); zenMadeFull = true; } p.classList.add("kzsr-zen");
        hint("اضغط على الشاشة للإيقاف وإظهار الأزرار");
      } else { zenOff(); if (zenMadeFull && full) setFull(false); else syncFs(); zenMadeFull = false; }
    }
    function setFull(v) {
      if (!v) { zenMadeFull = false; if (zen) zenOff(); }
      if (v === full && !(v && !document.fullscreenElement)) { /* same state */ }
      full = v;
      try { if (v && !document.fullscreenElement) { var rf = p.requestFullscreen || p.webkitRequestFullscreen; if (rf) { var pr = rf.call(p); if (pr && pr.catch) pr.catch(function () {}); } } else if (!v && document.fullscreenElement === p) { document.exitFullscreen(); } } catch (e) {}
      if (full) { p.style.left = "0"; p.style.top = "0"; p.style.width = "100vw"; p.style.height = "100vh"; p.style.maxHeight = "100vh"; p.style.borderRadius = "0"; p.style.resize = "none"; }
      else { normalStyle(); }
      var b = p.querySelector("#srFs"); if (b) b.textContent = full ? "🗗" : "⛶";
      syncFs();
    }
    // full screen: while reading only the words are on screen; one tap pauses and shows the options, another tap continues
    function syncFs() {
      var hide = full && playing && mode === "read";
      var hd = p.querySelector("#srHd"); if (hd) hd.style.display = hide ? "none" : "flex";
      ["#srInfo", "#srBar", "#srMeta", "#srCtl"].forEach(function (s2) { var e = p.querySelector(s2); if (e) e.style.display = hide ? "none" : ""; });
      var st = p.querySelector("#srStage"); if (st) st.style.minHeight = hide ? "100vh" : "170px";
      // the other floating buttons (bell, board, timer...) sit on the screen edges: hide them while reading so edge taps reach the reader
      if (hide) { if (!p._hid) { p._hid = []; document.querySelectorAll('[id^="kz"]').forEach(function (e) { if (e === p || e.contains(p) || e.id === "kzSrFab") return; var cs = getComputedStyle(e); if (cs.position === "fixed" && cs.visibility !== "hidden") { p._hid.push([e, e.style.visibility]); e.style.visibility = "hidden"; } }); } }
      else if (p._hid) { p._hid.forEach(function (x) { x[0].style.visibility = x[1]; }); p._hid = null; }
    }
    p._sync = syncFs;
    document.addEventListener("fullscreenchange", function () { if (!document.body.contains(p)) return; if (full && !document.fullscreenElement) { full = false; zenMadeFull = false; zenOff(); normalStyle(); var b = p.querySelector("#srFs"); if (b) b.textContent = "⛶"; syncFs(); } });
    function chrome() {
      p.innerHTML = '<div id="srHd" style="display:flex;align-items:center;gap:6px;padding:8px 12px;background:#0B1F44;color:#F8F4E9;cursor:move;touch-action:none"><strong style="flex:1">⚡ القراءة السريعة</strong>' +
        '<button type="button" id="srMn" class="btn btn-ghost sm" style="color:#F8F4E9;border-color:#D4AF37" title="تصغير إلى كرة (يبقى تقدّمك)">➖</button>' +
        '<button type="button" id="srFs" class="btn btn-ghost sm" style="color:#F8F4E9;border-color:#D4AF37" title="ملء الشاشة">⛶</button>' +
        '<button type="button" id="srX" class="btn btn-ghost sm" style="color:#F8F4E9;border-color:#D4AF37" aria-label="إغلاق" title="إغلاق (يُحفظ تقدّمك)">✕</button></div><div id="srBody" style="padding:12px;overflow:auto;flex:1;min-height:0;display:flex;flex-direction:column"></div>';
      p.querySelector("#srX").onclick = close; p.querySelector("#srMn").onclick = minimize;
      p.querySelector("#srFs").onclick = function () { setFull(!full); };
      var hd = p.querySelector("#srHd"), dr = null;
      hd.addEventListener("pointerdown", function (e) { if (full || e.target.closest("button")) return; var r = p.getBoundingClientRect(); dr = { dx: e.clientX - r.left, dy: e.clientY - r.top }; try { hd.setPointerCapture(e.pointerId); } catch (x) {} });
      hd.addEventListener("pointermove", function (e) { if (!dr) return; p.style.left = Math.max(0, Math.min(innerWidth - 80, e.clientX - dr.dx)) + "px"; p.style.top = Math.max(0, Math.min(innerHeight - 40, e.clientY - dr.dy)) + "px"; });
      hd.addEventListener("pointerup", function () { dr = null; saveGeo(); });
      try { var ro = new ResizeObserver(function () { clearTimeout(p._gt); p._gt = setTimeout(saveGeo, 300); }); ro.observe(p); } catch (e) {}
      hd.addEventListener("dblclick", function (e) { if (!e.target.closest("button")) setFull(!full); });
    }
    function stop() { shTok++; playing = false; if (p._sync) p._sync(); if (timer) { clearTimeout(timer); timer = null; } try { speechSynthesis.cancel(); } catch (e) {} }
    function sayNow(t) { if (!c.say || !("speechSynthesis" in window) || !t) return; try { var u = new SpeechSynthesisUtterance(t); var ar = isAr; u.lang = ar ? "ar-SA" : "en-GB"; if (!ar && KZ.pickVoice) { var v = KZ.pickVoice(); if (v) u.voice = v; } u.rate = Math.max(0.8, Math.min(3, wpm() / 170)); speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {} }
    function badge(on) {
      var b = fab(); if (!b) return; var o = b.querySelector("#kzSrBd"); if (o) o.remove();
      if (on) { var s = document.createElement("span"); s.id = "kzSrBd"; s.textContent = words.length ? pct() + "%" : "•"; s.style.cssText = "position:absolute;bottom:-6px;right:-6px;background:#D4AF37;color:#0B1F44;border-radius:99px;font:700 10px/1 Tajawal,sans-serif;padding:3px 5px;border:1px solid #0B1F44"; b.appendChild(s); b.title = "القراءة السريعة - اضغط للرجوع لنصك"; }
    }
    function minimize() { var was = playing; setZen(false); stop(); save(); var pb = p.querySelector("#srPl"); if (pb && mode === "read" && was) pb.textContent = "▶ استمرار"; p.style.display = "none"; badge(true); }
    p._load = function (t) { if (full) setFull(false); setup(String(t).slice(0, 200000)); };
    p._restore = function () { p.style.display = "flex"; badge(false); if (mode === "read") { try { show(); } catch (e) {} } };
    miniFn = minimize;
    function close() { stop(); save(); badge(false); document.removeEventListener("keydown", key, true); document.removeEventListener("pointerdown", outside, true); p.remove(); P = null; }
    closeFn = close;
    function outside(e) {
      if (!c.outside || full || !document.body.contains(p) || p.style.display === "none") return;
      var t = e.target; if (!t || p.contains(t) || (t.closest && t.closest("#kzSrFab, [role=dialog], [id^=kz], .kz-modal, .look-box"))) return;
      minimize();
    }
    document.addEventListener("pointerdown", outside, true);

    function wpm() { return SPEEDS[c.si]; }
    function delay(chunkText) { var d = 60000 / wpm() * Math.max(1, chunkText.split(/\s+/).length); if (c.pause) { if (/[.!?؟…]["')\]]*$/.test(chunkText)) d *= 1.8; else if (/[,;:،؛]["')\]]*$/.test(chunkText)) d *= 1.35; } if (chunkText.length > 9) d *= 1 + Math.min(0.5, (chunkText.length - 9) * 0.04); if (c.ramp) d /= Math.min(1, 0.55 + 0.45 * (rampN / 14)); return d; }

    // ----- colouring -----
    function paint(w, from, to) {
      var arabic = isAr || /[\u0600-\u06FF]/.test(w), piv = orp(w), out = "";
      if (arabic) {
        var cl = [], k0, chx; for (k0 = 0; k0 < w.length; k0++) { chx = w.charAt(k0); if (MARKS.test(chx) && cl.length) cl[cl.length - 1] += chx; else cl.push(chx); }
        var base = cl.filter(function (z) { return !MARKS.test(z.charAt(0)); }).length, pc = Math.min(cl.length - 1, orp(w.replace(new RegExp(MARKS.source, "g"), "")));
        return cl.map(function (z, ci) {
          var on = c.hl === "orp" ? ci === pc : c.hl === "first" ? ci === 0 : c.hl === "ends" ? (ci === 0 || ci === cl.length - 1) : c.hl === "word";
          return on ? '<span style="' + (c.hlbg ? "background:" + c.hlc + ";color:#fff;border-radius:4px;padding:0 .05em" : "color:" + c.hlc) + '">' + esc(z) + "</span>" : esc(z);
        }).join("");
      }
      for (var k = from; k < to; k++) {
        var ch = w.charAt(k), on = false;
        if (c.hl === "orp") on = k === piv; else if (c.hl === "vowels") on = !arabic && /[aeiouAEIOU]/.test(ch); else if (c.hl === "alt") on = !arabic && k % 2 === 1 && /[A-Za-z]/.test(ch); else if (c.hl === "first") on = k === 0; else if (c.hl === "ends") on = k === 0 || k === w.length - 1; else if (c.hl === "word") on = true;
        out += on ? '<span style="' + (c.hlbg ? "background:" + c.hlc + ";color:#fff;border-radius:4px;padding:0 .05em" : "color:" + c.hlc) + '">' + esc(ch) + "</span>" : esc(ch);
      }
      return out;
    }
    function lookHtml() {
      return '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:8px;margin:6px 0">' +
        '<label>🎨 تلوين الأحرف<select data-lk="hl">' + HLS.map(function (h) { return '<option value="' + h[0] + '">' + h[1] + "</option>"; }).join("") + "</select></label>" +
        '<label>لون التلوين<input type="color" data-lk="hlc" style="width:100%;height:36px"></label>' +
        '<label style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-lk="hlbg"> تضليل الحرف بخلفية ملوّنة (بدل تلوين الحرف)</label>' +
        '<label>الخلفية والألوان<select data-lk="theme">' + Object.keys(THEMES).map(function (k) { return '<option value="' + k + '">' + THEMES[k].n + "</option>"; }).join("") + "</select></label>" +
        '<label>👆 عرض منطقتي الحافة للسرعة: <b data-edv></b>٪ من كل جانب (٠ = إيقاف)<input type="range" data-lk="edge" min="0" max="40" step="2" style="width:100%"><small class="muted">الوسط = إيقاف/استمرار. الحافة: في العربي أقصى اليمين يبطّئ وأقصى اليسار يسرّع، وفي الإنجليزي العكس.</small></label>' +
        '<label>خط العربية (للتشكيل والقرآن اختر «مصحف»)<select data-lk="arf"><option value="auto">تلقائي (مصحف إن وُجد تشكيل)</option><option value="quran">خط المصحف (أميري قرآن)</option><option value="plain">خط عادي (تجوال)</option></select></label>' +
        '<label>نوع الخط<select data-lk="ff">' + Object.keys(FONTS).map(function (k) { return '<option value="' + k + '">' + FONTS[k][1] + "</option>"; }).join("") + "</select></label>" +
        '<label style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-lk="guide"> أبقِ الحرف المركزي دائماً في الوسط مع خطوط إرشاد</label></div>';
    }
    function bindLook(root, cb) {
      root.querySelectorAll("[data-lk]").forEach(function (el) {
        var k = el.getAttribute("data-lk"); if (el.type === "checkbox") el.checked = !!c[k]; else el.value = c[k]; var ev = k === "edge" ? el.parentNode.querySelector("[data-edv]") : null; if (ev) ev.textContent = c.edge;
        el.addEventListener("input", function () { c[k] = el.type === "checkbox" ? el.checked : (k === "edge" ? +el.value : el.value); cfgSet(c); var ev2 = k === "edge" ? el.parentNode.querySelector("[data-edv]") : null; if (ev2) ev2.textContent = c.edge; if (cb) cb(); });
      });
    }

    function setup(text) {
      setZen(false); mode = "setup"; stop(); badge(false);
      var sv = stGet(), sel = ""; try { sel = String(window.getSelection() || "").trim(); } catch (e) {}
      var initial = text != null && text !== "" ? text : (sel.length > 20 ? sel : (sv && sv.t) || "");
      var can = sv && sv.t && sv.pos > 0 && sv.pos < sv.t.split(/\s+/).filter(Boolean).length - 1;
      box().innerHTML = '<label for="srTx" style="font-weight:700">الصق النص هنا (عربي أو إنجليزي):</label><textarea id="srTx" rows="6" style="width:100%;margin:6px 0;font-family:' + arFam(c, initial) + ';font-size:1.15rem;line-height:2" placeholder="الصق أو اكتب نصك هنا… Paste or type your text here..." dir="auto">' + esc(initial) + '</textarea>' +
        '<div class="btns" style="margin-bottom:6px"><button type="button" class="btn btn-ghost sm" id="srPaste">📋 لصق من الحافظة</button><button type="button" class="btn btn-ghost sm" id="srClr">🧹 مسح</button></div>' +
        (can ? '<div class="tile" style="margin:6px 0;padding:8px"><button type="button" class="btn btn-primary sm" id="srCont">▶ تابع من حيث توقفت (' + Math.round(sv.pos / Math.max(1, sv.t.split(/\s+/).filter(Boolean).length) * 100) + '٪)</button></div>' : "") +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px">' +
        '<label>لغة النص<select id="srLg"><option value="auto">تلقائي (يعرفها البرنامج)</option><option value="en">إنجليزي ← من اليسار لليمين</option><option value="ar">عربي ← من اليمين لليسار</option></select></label>' +
        '<label>السرعة: <b id="srWv">' + wpm() + '</b> كلمة/دقيقة<input id="srSp" type="range" min="0" max="' + (SPEEDS.length - 1) + '" step="1" value="' + c.si + '" style="width:100%"><small class="muted">تتدرّج بخطوات صغيرة، ابدأ ببطء ثم ارفع.</small></label>' +
        '<label>كلمات في كل لمحة<select id="srCh"><option value="1">كلمة واحدة</option><option value="2">كلمتان</option><option value="3">ثلاث كلمات</option></select></label>' +
        '<label>عند الرجوع: تعود كم كلمة؟<select id="srBk">' + [1, 2, 3, 5, 8, 10, 15, 20].map(function (n) { return '<option value="' + n + '">' + n + " " + (n === 1 ? "كلمة" : "كلمات") + "</option>"; }).join("") + "</select></label>" +
        '<label>حجم الخط: <b id="srFv">' + c.fs + '</b><input id="srFz" type="range" min="24" max="200" step="4" value="' + c.fs + '" style="width:100%"></label></div>' +
        lookHtml() +
        '<div style="margin:6px 0;display:grid;gap:4px"><label><input type="checkbox" id="srSay"' + (c.say ? " checked" : "") + '> 🔊 انطق الكلمات أثناء القراءة (يمشي صوت الجهاز مع الكلمات)</label><label><input type="checkbox" id="srPa"' + (c.pause ? " checked" : "") + '> توقف أطول عند النقطة والفاصلة</label><label><input type="checkbox" id="srRp"' + (c.ramp ? " checked" : "") + '> ابدأ ببطء ثم تسارع تدريجياً (تسخين العين)</label><label><input type="checkbox" id="srSs"' + (c.sstop ? " checked" : "") + '> توقف تلقائي عند نهاية كل جملة (لفهم أعمق)</label><label><input type="checkbox" id="srCx"' + (c.ctx ? " checked" : "") + '> أظهر الكلمات المحيطة باهتة</label><label><input type="checkbox" id="srOu"' + (c.outside ? " checked" : "") + '> الضغط خارج النافذة يصغّرها إلى كرة</label></div>' +
        '<div class="tile" style="margin:8px 0;padding:10px;border:2px solid #D4AF37"><label style="font-weight:800;font-size:1.05rem"><input type="checkbox" id="srShd"' + (c.shadow ? " checked" : "") + '> 🎧 تدريب النطق (الشادوينج)</label><div class="muted" style="font-size:.85rem;margin:2px 0 8px">كل جملة تظهر كلماتها واحدة بعد الأخرى: مرة مع الصوت، ثم مرة بدون صوت (تنطقها أنت)، ثم مع الصوت.</div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:end"><label>🔊 بصوت<input type="number" id="srShA" min="0" max="9" value="' + c.shA + '" style="width:64px;display:block"></label><span>←</span><label>🤫 بدون صوت<input type="number" id="srShS" min="0" max="9" value="' + c.shS + '" style="width:64px;display:block"></label><span>←</span><label>🔊 بصوت<input type="number" id="srShB" min="0" max="9" value="' + c.shB + '" style="width:64px;display:block"></label></div>' +
          '<label style="display:block;margin-top:8px">🔁 كرّر هذه الدورة على كل جملة <input type="number" id="srShR" min="1" max="9" value="' + c.shR + '" style="width:64px"> مرة</label>' +
          '<label style="display:block;margin-top:4px"><input type="checkbox" id="srShL"' + (c.shLoop ? " checked" : "") + '> أعد النص كله من أوله بعد ما ينتهي</label>' +
          '<div id="srShSum" class="muted" style="margin-top:6px;font-size:.85rem"></div>' +
          '<details style="margin-top:6px"><summary style="cursor:pointer">⚙ خيارات إضافية</summary><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;margin-top:6px"><label>أين تنتهي الجملة؟<select id="srShP"><option value="sent">عند النقطة والاستفهام والتعجب</option><option value="any">عند أي علامة ترقيم (حتى الفاصلة)</option></select></label><label>طريقة نطق الصوت<select id="srShM"><option value="word">كلمة كلمة (ما تسمعه هو ما تراه)</option><option value="sent">الجملة كاملة (أسلس صوتاً)</option></select></label><label>سرعة الكلمات بدون صوت<select id="srShG"><option value="0.5">أسرع بكثير من الصوت</option><option value="0.75">أسرع قليلاً من الصوت</option><option value="1">نفس سرعة الصوت</option><option value="1.3">أبطأ قليلاً من الصوت</option><option value="1.7">أبطأ بكثير من الصوت</option></select></label></div></details></div>' +
        '<label style="display:block;margin:6px 0"><input type="checkbox" id="srTrw"' + (c.trw ? " checked" : "") + '> 🌐 اعرض ترجمة صغيرة تحت كل كلمة</label>' +
        '<label style="display:block;margin:6px 0">🌐 عند إيقاف القراءة اعرض تلقائياً: <select id="srAtr"><option value="off">لا شيء (أنا أطلب الترجمة)</option><option value="word">ترجمة الكلمة التي وقفتُ عندها</option><option value="sent">ترجمة الجملة كاملة</option></select></label>' +
        '<label style="display:block;margin:6px 0;font-weight:800"><input type="checkbox" id="srZn"' + (c.zen ? " checked" : "") + '> 🖼 ملء الشاشة عند القراءة (تختفي الأزرار أثناء القراءة وتظهر عند الإيقاف)</label>' +
        '<div class="btns"><button type="button" class="btn btn-primary" id="srGo">▶ ابدأ القراءة السريعة</button></div><p class="muted" style="margin:8px 0 0;font-size:.88rem">أثناء القراءة: المسافة أو اللمس = إيقاف/استمرار · ← رجوع · → تقدّم · ↑ ↓ حجم الخط · [ ] السرعة · F ملء الشاشة · M تصغير · Esc إيقاف. عند التوقف اضغط أي كلمة لشرحها.</p>';
      q("#srShd").onchange = function () { c.shadow = this.checked; cfgSet(c); }; ["srShA:shA", "srShS:shS", "srShB:shB"].forEach(function (x) { var p2 = x.split(":"); q("#" + p2[0]).oninput = function () { c[p2[1]] = Math.max(0, Math.min(9, +this.value || 0)); cfgSet(c); }; }); q("#srShP").value = c.shSplit; q("#srShP").onchange = function () { c.shSplit = this.value; cfgSet(c); }; q("#srShM").value = c.shMode; q("#srShM").onchange = function () { c.shMode = this.value; cfgSet(c); }; q("#srShG").value = String(c.shGap); q("#srShG").onchange = function () { c.shGap = +this.value; cfgSet(c); }; q("#srAtr").value = c.atr; q("#srAtr").onchange = function () { c.atr = this.value; cfgSet(c); };
      q("#srShR").oninput = function () { c.shR = Math.max(1, Math.min(9, +this.value || 1)); cfgSet(c); sum(); }; q("#srShL").onchange = function () { c.shLoop = this.checked; cfgSet(c); sum(); }; q("#srTrw").onchange = function () { c.trw = this.checked; cfgSet(c); };
      function sum() { var el = q("#srShSum"); if (el) el.textContent = "مثال: كل جملة ← " + c.shA + " مرة بصوت، " + c.shS + " بدون صوت، " + c.shB + " بصوت" + (c.shR > 1 ? "، وتتكرر هذه الدورة " + c.shR + " مرات" : "") + (c.shLoop ? "، ثم يبدأ النص من جديد." : "."); }
      ["srShA", "srShS", "srShB"].forEach(function (id) { q("#" + id).addEventListener("input", sum); }); sum();
      q("#srSay").onchange = function () { c.say = this.checked; cfgSet(c); if (!c.say) { try { speechSynthesis.cancel(); } catch (e) {} } }; q("#srLg").value = c.lang; q("#srLg").onchange = function () { c.lang = this.value; cfgSet(c); }; q("#srCh").value = String(c.chunk); q("#srBk").value = String(c.back);
      q("#srSp").oninput = function () { c.si = +this.value; q("#srWv").textContent = wpm(); cfgSet(c); };
      q("#srFz").oninput = function () { c.fs = +this.value; q("#srFv").textContent = c.fs; cfgSet(c); };
      q("#srCh").onchange = function () { c.chunk = +this.value; cfgSet(c); }; q("#srBk").onchange = function () { c.back = +this.value; cfgSet(c); };
      q("#srPa").onchange = function () { c.pause = this.checked; cfgSet(c); }; q("#srCx").onchange = function () { c.ctx = this.checked; cfgSet(c); };
      q("#srRp").onchange = function () { c.ramp = this.checked; cfgSet(c); }; q("#srSs").onchange = function () { c.sstop = this.checked; cfgSet(c); }; q("#srOu").onchange = function () { c.outside = this.checked; cfgSet(c); };
      bindLook(box()); q("#srZn").onchange = function () { c.zen = this.checked; cfgSet(c); };
      q("#srClr").onclick = function () { q("#srTx").value = ""; q("#srTx").focus(); };
      q("#srPaste").onclick = async function () { try { var t = await navigator.clipboard.readText(); if (t) q("#srTx").value = t; else KZ.toast("الحافظة فارغة.", true); } catch (e) { KZ.toast("المتصفح منع القراءة من الحافظة. الصق بـ Ctrl+V داخل المربع.", true); } };
      function begin(from) { var t = q("#srTx").value.trim(); words = t.split(/\s+/).filter(Boolean); if (words.length < 2) { KZ.toast("الصق نصاً أطول أولاً.", true); return; } curText = t; segs = []; shStep = 0; shCyc = 0; isAr = c.lang === "ar" ? true : c.lang === "en" ? false : detectAr(t); pos = Math.max(0, Math.min(words.length - 1, from || 0)); read(); }
      q("#srGo").onclick = function () { begin(0); };
      if (can) q("#srCont").onclick = function () { q("#srTx").value = sv.t; begin(sv.pos); };
    }
    // ---- shadowing helpers ----
    function buildSegs() { var re = c.shSplit === "any" ? /[.!?؟…,;:،؛]["'”’)\]]*$/ : /[.!?؟…]["'”’)\]]*$/; segs = []; var st = 0; for (var i = 0; i < words.length; i++) { if (re.test(words[i]) || i - st >= 23 || i === words.length - 1) { segs.push([st, i + 1]); st = i + 1; } } }
    function segOf(i) { if (!segs.length) buildSegs(); for (var k = 0; k < segs.length; k++) if (i < segs[k][1]) return k; return segs.length - 1; }
    function shPlan() { var a = [], n; for (n = 0; n < c.shA; n++) a.push(1); for (n = 0; n < c.shS; n++) a.push(0); for (n = 0; n < c.shB; n++) a.push(1); return a.length ? a : [1]; }
    function speakSeg(text, done) { try { var u = new SpeechSynthesisUtterance(text); u.lang = isAr ? "ar-SA" : "en-GB"; if (!isAr && KZ.pickVoice) { var v = KZ.pickVoice(); if (v) u.voice = v; } u.rate = parseFloat(localStorage.getItem("kz_rate")) || 0.92; u.onend = done; u.onerror = done; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) { done(); } }
    function sentAt(i) { var re = /[.!?؟…]["'”’)\]]*$/, a = i, b = i; while (a > 0 && !re.test(words[a - 1])) a--; while (b < words.length - 1 && !re.test(words[b])) b++; return words.slice(a, b + 1).join(" "); }
    var BTNS = [["snd", "🔊 الصوت"], ["sent", "↶ جملة"], ["back", "⏪ رجوع"], ["fw", "تقدّم ⏩"], ["slow", "🐢 أبطأ"], ["fast", "🐇 أسرع"], ["fm", "A− تصغير الخط"], ["fp", "A+ تكبير الخط"], ["look", "🎨 المظهر"], ["edit", "✏️ النص"], ["trw", "🌐 ترجم الكلمة"], ["trl", "🌐 ترجمة صغيرة تحت الكلمة"], ["trs", "🌐 ترجم الجملة"], ["adw", "➕ أضف الكلمة"], ["ads", "➕ أضف الجملة"], ["sht", "🎧 الشادوينج"]];
    function chunkAt(i) { return words.slice(i, i + (c.shadow ? 1 : c.chunk)).join(" "); }
    function fmtT(sec) { sec = Math.max(0, Math.round(sec)); return Math.floor(sec / 60) + ":" + ("0" + (sec % 60)).slice(-2); }
    var read = function () {
      mode = "read";
      box().innerHTML = '<div id="srStage" style="flex:1;min-height:170px;position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;border-radius:14px;padding:14px;cursor:pointer;user-select:none;-webkit-user-select:none;overflow:hidden"><div id="srCtxA" dir="' + (isAr ? "rtl" : "ltr") + '" style="font-size:1rem;text-align:center;min-height:1.4em;opacity:.55"></div><div id="srW" dir="' + (isAr ? "rtl" : "ltr") + '" style="font-weight:800;line-height:1.2;text-align:center;width:100%;position:relative"></div><div id="srCtxB" dir="' + (isAr ? "rtl" : "ltr") + '" style="font-size:1rem;text-align:center;min-height:1.4em;opacity:.55"></div></div>' +
        '<div id="srInfo" style="margin-top:8px;max-height:34vh;overflow:auto"></div>' +
        '<div id="srBar" style="height:10px;border-radius:99px;background:var(--line,#ddd);margin:10px 0 4px;cursor:pointer;flex:none"><i id="srBi" style="display:block;height:100%;border-radius:99px;background:#D4AF37;width:0"></i></div>' +
        '<div id="srMeta" class="muted" style="font-size:.85rem;text-align:center;margin-bottom:6px;flex:none"></div>' +
        '<div id="srCtl" style="flex:none;display:grid;gap:6px;border-top:1px solid var(--line,#ddd);padding-top:8px">' +
        '<button type="button" class="btn btn-primary sm" id="srZen" style="justify-self:center"></button>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center;align-items:center"><button type="button" class="btn btn-ghost sm" id="srSent" title="ارجع لبداية الجملة">↶ جملة</button><button type="button" class="btn btn-ghost sm" id="srBack">⏪ رجوع <span id="srBn"></span></button><button type="button" class="btn btn-primary" id="srPl">⏸ إيقاف</button><button type="button" class="btn btn-ghost sm" id="srFw">تقدّم ⏩</button></div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center;align-items:center"><button type="button" class="btn btn-ghost sm" id="srSl">🐢 أبطأ</button><b id="srWv2"></b><button type="button" class="btn btn-ghost sm" id="srFa">🐇 أسرع</button> <span style="opacity:.4">|</span> <button type="button" class="btn btn-ghost sm" id="srFm" title="تصغير الخط">A−</button><b id="srFvv"></b><button type="button" class="btn btn-ghost sm" id="srFp" title="تكبير الخط">A+</button> <span style="opacity:.4">|</span> <button type="button" class="btn btn-ghost sm" id="srLk">🎨 المظهر</button><button type="button" class="btn btn-ghost sm" id="srEd">✏️ النص</button></div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center;align-items:center"><button type="button" class="btn btn-ghost sm" id="srSnd"></button><button type="button" class="btn btn-ghost sm" id="srTrW">🌐 ترجم الكلمة</button><button type="button" class="btn btn-ghost sm" id="srTrS">🌐 ترجم الجملة</button><button type="button" class="btn btn-ghost sm" id="srAdW">➕ كلمة</button><button type="button" class="btn btn-ghost sm" id="srAdS">➕ جملة</button><button type="button" class="btn btn-ghost sm" id="srShT"></button><button type="button" class="btn btn-ghost sm" id="srTrL"></button><button type="button" class="btn btn-ghost sm" id="srBt" title="اختر الأزرار التي تظهر لك">⚙ الأزرار</button></div>' +
        '<div id="srBtSet" style="display:none"></div><div id="srLook" style="display:none"></div></div>';
      q("#srBn").textContent = c.back + (c.back === 1 ? " كلمة" : " كلمات");
      function theme() { var t = THEMES[c.theme] || THEMES.auto, st = q("#srStage"); st.style.background = t.bg || "var(--bg,#f6f1e4)"; st.style.color = t.fg || "var(--text,#111)"; }
      function sizeIt() { q("#srW").style.fontSize = c.fs + "px"; q("#srW").style.fontFamily = isAr ? arFam(c, curText) : (FONTS[c.ff] ? FONTS[c.ff][0] : FONTS.serif[0]); if (isAr) { q("#srW").style.lineHeight = "1.7"; var ct = q("#srCtxA"), cb = q("#srCtxB"); if (ct) ct.style.fontFamily = arFam(c, curText); if (cb) cb.style.fontFamily = arFam(c, curText); } q("#srFvv").textContent = c.fs; }
      function show() {
        theme(); sizeIt();
        shownIdx = pos;
        var cur = chunkAt(pos), big = q("#srW"), ticks = (c.guide && c.chunk === 1 && !isAr) ? '<i style="position:absolute;left:50%;top:-.28em;width:2px;height:.22em;background:#D4AF37;transform:translateX(-50%)"></i><i style="position:absolute;left:50%;bottom:-.28em;width:2px;height:.22em;background:#D4AF37;transform:translateX(-50%)"></i>' : "";
        if (c.chunk === 1 && c.guide && !isAr) { var i = orp(cur); big.innerHTML = '<div style="display:grid;grid-template-columns:1fr auto 1fr;align-items:baseline;width:100%"><span style="text-align:right;white-space:pre">' + paint(cur, 0, i) + "</span><span>" + paint(cur, i, i + 1) + '</span><span style="text-align:left;white-space:pre">' + paint(cur, i + 1, cur.length) + "</span></div>" + ticks; }
        else big.innerHTML = cur.split(" ").map(function (w) { return paint(w, 0, w.length); }).join(" ");
        q("#srCtxA").textContent = c.ctx ? words.slice(Math.max(0, pos - 6), pos).join(" ") : ""; q("#srCtxB").textContent = c.ctx ? words.slice(pos + c.chunk, pos + c.chunk + 6).join(" ") : "";
        q("#srBi").style.width = pct() + "%"; q("#srWv2").textContent = wpm() + " ك/د";
        q("#srMeta").textContent = "الكلمة " + Math.min(words.length, pos + 1) + " من " + words.length + " · " + pct() + "٪ · المتبقي نحو " + fmtT((words.length - pos) / wpm() * 60);
        if (c.shadow) shLabels();
        trUnder(); syncFs();
      }
      function shLabels() {
        if (!segs.length) buildSegs(); var k = segOf(pos), P = shPlan();
        q("#srCtxA").textContent = playing ? (shV ? "🔊 اسمع وانطق معها" : "🤫 الآن انطقها أنت بدون صوت") : "⏸ متوقف";
        q("#srCtxB").textContent = "الجملة " + (k + 1) + " من " + segs.length + " · الجولة " + (shCyc + 1) + " من " + c.shR + " · المرحلة " + (Math.min(shStep, P.length - 1) + 1) + " من " + P.length;
        q("#srMeta").textContent = "🎧 شادوينج · " + c.shA + " بصوت ← " + c.shS + " بدون ← " + c.shB + " بصوت" + (c.shR > 1 ? " (×" + c.shR + ")" : "");
      }
      // small Arabic meaning under the shown word (English text only), fetched ahead so the reading never waits
      function trUnder() {
        var el = q("#srTrU"); if (!el) { q("#srW").insertAdjacentHTML("afterend", '<div id="srTrU" dir="rtl" style="font-size:1.1rem;opacity:.85;min-height:1.4em;text-align:center"></div>'); el = q("#srTrU"); }
        if (!c.trw || isAr) { el.textContent = ""; return; }
        var w = (words[pos] || "").replace(/^[^A-Za-z']+|[^A-Za-z']+$/g, "").toLowerCase(); el.textContent = w && trc[w] ? trc[w] : "";
        for (var i = pos; i < Math.min(words.length, pos + 8); i++) { var x = (words[i] || "").replace(/^[^A-Za-z']+|[^A-Za-z']+$/g, "").toLowerCase(); if (!x || x.length < 2 || trc[x] != null || trp[x]) continue; trp[x] = 1; (function (x) { KZ.wordLookup(x).then(function (r) { trc[x] = (r && r.ar ? String(r.ar).split(/[،,؛;\n]/)[0] : "") || ""; var e2 = q("#srTrU"), cw = (words[pos] || "").replace(/^[^A-Za-z']+|[^A-Za-z']+$/g, "").toLowerCase(); if (e2 && cw === x) e2.textContent = trc[x]; }, function () { trc[x] = ""; }); })(x); }
      }
      function shadowTick() {
        if (!playing) return; if (!segs.length) buildSegs(); var k = segOf(pos), P = shPlan();
        if (shStep >= P.length) { shStep = 0; shCyc++; if (shCyc >= c.shR) { shCyc = 0; k++; if (k >= segs.length) { if (c.shLoop) { k = 0; } else { stop(); setZen(false); pos = segs[segs.length - 1][0]; q("#srPl").textContent = "↻ أعد من البداية"; q("#srInfo").innerHTML = '<span class="muted">🎉 انتهى التدريب على النص كله.</span>'; save(); show(); return; } } pos = segs[k][0]; save(); } }
        var sg = segs[k], a = sg[0], n = sg[1] - sg[0]; pos = a; shV = c.mute ? 0 : P[shStep]; var tok = ++shTok, fired = false, fb, shown = -1, key = a;
        var fin = function () { if (fired || tok !== shTok || !playing) return; fired = true; clearTimeout(fb); shStep++; timer = setTimeout(shadowTick, 350); };
        var showAt = function (i) { if (tok !== shTok || !playing || i === shown) return; shown = i; pos = a + i; show(); };
        var rate = parseFloat(localStorage.getItem("kz_rate")) || 0.92;
        var mkU = function (text) { var u = new SpeechSynthesisUtterance(text); u.lang = isAr ? "ar-SA" : "en-GB"; if (!isAr && KZ.pickVoice) { var vv = KZ.pickVoice(); if (vv) u.voice = vv; } u.rate = rate; return u; };
        if (shV && c.shMode !== "sent") {
          // word by word: the word appears, THEN exactly that word is spoken, then the next one (what you see is always what you hear)
          var times = [], i = 0;
          (function sayWord() {
            if (tok !== shTok || !playing) return; if (i >= n) { shTimes[key] = times; fb = setTimeout(fin, 200); return; }
            showAt(i); var t0 = Date.now(), done = false, w = words[a + i], idx = i;
            var nx = function () { if (done || tok !== shTok) return; done = true; clearTimeout(fb); times[idx] = Date.now() - t0 + 60; i++; setTimeout(sayWord, 60); };
            var spoken = w.replace(/[^A-Za-z0-9'’\u0600-\u06FF-]+/g, " ").trim();
            if (!spoken) { setTimeout(function () { times[idx] = 250; done = true; i++; sayWord(); }, 250); return; }
            fb = setTimeout(nx, 2500);
            try { var u = mkU(spoken); u.onend = nx; u.onerror = nx; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) { nx(); }
          })();
        } else if (shV) {
          // whole sentence spoken at once; the shown word follows the voice (needs a voice that reports word boundaries)
          var text = words.slice(a, a + n).join(" "), offs = [], acc = 0, gotB = false, t1 = Date.now(), marks = []; words.slice(a, a + n).forEach(function (w) { offs.push(acc); acc += w.length + 1; });
          var est = Math.max(1200, n * 420 / (rate / 0.92)); fb = setTimeout(fin, est * 2 + 2500);
          setTimeout(function () { if (gotB || tok !== shTok) return; var j = 1; (function st() { if (gotB || tok !== shTok || !playing || j >= n) return; showAt(j++); setTimeout(st, est / n); })(); }, 800);
          try { var u2 = mkU(text);
            u2.onboundary = function (ev) { if (ev.name && ev.name !== "word") return; gotB = true; var j2 = 0; for (var m = 0; m < offs.length; m++) if (offs[m] <= ev.charIndex) j2 = m; marks[j2] = Date.now() - t1; showAt(j2); };
            u2.onend = function () { var tt = [], tot = Date.now() - t1; for (var z = 0; z < n; z++) tt.push(marks[z + 1] != null && marks[z] != null ? Math.max(120, marks[z + 1] - marks[z]) : tot / n); shTimes[key] = tt; fin(); }; u2.onerror = fin; speechSynthesis.cancel(); speechSynthesis.speak(u2); } catch (e) { fin(); }
        } else {
          // silent: the same words at the SAME speed as the voice (measured), times the speed choice
          var tm = shTimes[key], i2 = 0;
          (function st2() { if (tok !== shTok || !playing) return; if (i2 >= n) { fb = setTimeout(fin, 500); return; } showAt(i2); var base = tm && tm[i2] ? tm[i2] : delay(words[a + i2]); i2++; fb = setTimeout(st2, base * c.shGap); })();
        }
      }
      function ensurePaused() { if (playing) { stop(); q("#srPl").textContent = "▶ استمرار"; save(); explain(); } else if (!q("#srEx")) explain(); }
      async function showWord(w) {
        var ex = q("#srEx"); if (!ex) return; ex.innerHTML = '<span class="muted">جارٍ الشرح…</span>'; var r = {}; try { r = await KZ.wordLookup(w); } catch (x) {}
        ex.innerHTML = '<div class="tile" style="margin:0"><div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><b dir="ltr" style="font-size:1.3rem">' + esc(w) + '</b><button type="button" class="btn btn-ghost sm" data-sw>🔊</button></div>' + (r.ar ? '<div style="font-size:1.15rem;margin:4px 0"><b>' + esc(r.ar) + "</b></div>" : "") + (r.def ? '<div dir="ltr" style="text-align:left" class="muted">' + esc(r.def) + "</div>" : "") + (r.ex ? '<div dir="ltr" style="text-align:left;margin-top:4px">“' + esc(r.ex) + "”</div>" : "") + (r.exAr ? '<div class="muted">' + esc(r.exAr) + "</div>" : "") + '<div class="btns" style="margin-top:8px"><button type="button" class="btn btn-primary sm" data-aw>➕ أضفها لكلماتي</button></div></div>';
        ex.querySelector("[data-sw]").onclick = function () { try { KZ.speak(w); } catch (x) {} }; ex.querySelector("[data-aw]").onclick = function () { KZ.openAddWord({ en: w, ar: r.ar || "", ex: r.ex || "", exAr: r.exAr || "" }); };
      }
      async function showSent(sn) {
        var ex = q("#srEx"); if (!ex) return; ex.innerHTML = '<span class="muted">جارٍ الترجمة…</span>'; var ar = ""; try { ar = KZ._gt ? await KZ._gt(sn, isAr ? "ar" : "en", isAr ? "en" : "ar") : ""; } catch (x) {}
        ex.innerHTML = '<div class="tile" style="margin:0"><div dir="' + (isAr ? "rtl" : "ltr") + '" style="font-size:1.05rem"><b>' + esc(sn) + '</b> <button type="button" class="btn btn-ghost sm" data-sw>🔊</button></div><div dir="' + (isAr ? "ltr" : "rtl") + '" style="font-size:1.15rem;margin:6px 0">' + (ar ? esc(ar) : '<span class="muted">تعذرت الترجمة الآن.</span>') + '</div><div class="btns"><button type="button" class="btn btn-primary sm" data-aw>➕ أضف الجملة لكلماتي</button></div></div>';
        ex.querySelector("[data-sw]").onclick = function () { try { KZ.speak(sn); } catch (x) {} }; ex.querySelector("[data-aw]").onclick = function () { KZ.openAddWord({ en: sn, ar: ar || "" }); };
      }
      function curWord() { var w = words[c.shadow ? pos : shownIdx] || ""; return w.replace(/^[^A-Za-z']+|[^A-Za-z']+$/g, ""); }
      function curSent() { return sentAt(c.shadow ? pos : shownIdx); }
      function autoTr() { if (c.atr === "word" && !isAr && curWord() && !c.shadow) showWord(curWord()); else if (c.atr === "sent" || (c.atr === "word" && (isAr || c.shadow))) showSent(curSent()); }
      function applyHid() { box().querySelectorAll("[data-b]").forEach(function (b) { b.style.display = c.hid.indexOf(b.getAttribute("data-b")) >= 0 ? "none" : ""; }); }
      function shMove(dir) { var was = playing; if (was) stop(); if (!segs.length) buildSegs(); var k = Math.max(0, Math.min(segs.length - 1, segOf(pos) + dir)); pos = segs[k][0]; shStep = 0; show(); if (was) { playing = true; timer = setTimeout(shadowTick, 250); } else explain(); }
      function tick() { if (!playing) return; if (c.shadow) { shadowTick(); return; } show(); var cur = chunkAt(pos); sayNow(cur); var d = delay(cur); rampN++; ticks++; pos += c.chunk; if (ticks % 12 === 0) save(); if (pos >= words.length) { playing = false; setZen(false); syncFs(); pos = Math.max(0, words.length - c.chunk); q("#srPl").textContent = "↻ أعد من البداية"; q("#srInfo").innerHTML = '<span class="muted">🎉 انتهى النص. اضغط «أعد» أو عدّل النص.</span>'; save(); return; } if (c.sstop && /[.!?؟…]["')\]]*$/.test(cur)) { playing = false; q("#srPl").textContent = "▶ استمرار"; explain(); autoTr(); return; } timer = setTimeout(tick, d); }
      function play() { if (pos >= words.length - c.chunk && !playing && q("#srPl").textContent.indexOf("↻") >= 0) pos = 0; playing = true; if (c.zen) setZen(true); syncFs(); rampN = 0; q("#srInfo").innerHTML = ""; q("#srPl").textContent = "⏸ إيقاف"; if (timer) clearTimeout(timer); tick(); }
      function pause() { stop(); if (zen) { zenOff(); syncFs(); } q("#srPl").textContent = "▶ استمرار"; save(); explain(); autoTr(); }
      function toggle() { if (playing) pause(); else play(); }
      function seek(n) { if (c.shadow) { if (!segs.length) buildSegs(); var cur = segOf(pos), tg = n > pos ? Math.min(segs.length - 1, Math.max(segOf(n), cur + 1)) : segOf(n), was = playing; if (was) stop(); pos = segs[tg][0]; shStep = 0; show(); if (was) { playing = true; timer = setTimeout(shadowTick, 250); } else explain(); return; } pos = Math.max(0, Math.min(words.length - 1, n)); show(); if (!playing) explain(); }
      function back(k) { if (c.shadow) { shMove(-1); return; } var was = playing; if (was) { stop(); } pos = Math.max(0, pos - (c.chunk) - k); show(); if (was) { playing = true; rampN = 0; if (timer) clearTimeout(timer); timer = setTimeout(tick, 250); } else explain(); }
      function sentBack() { if (c.shadow) { var w0 = playing; if (w0) stop(); shStep = 0; show(); if (w0) { playing = true; timer = setTimeout(shadowTick, 250); } return; } var was = playing; if (was) stop(); var i = Math.max(0, pos - c.chunk - 1); while (i > 0 && !/[.!?؟…]["')\]]*$/.test(words[i - 1])) i--; pos = i; show(); if (was) { playing = true; rampN = 0; timer = setTimeout(tick, 250); } else explain(); }
      function explain() {
        var s0 = Math.max(0, pos - c.chunk - 18), s1 = Math.min(words.length, pos + 24), cur0 = Math.max(0, pos - c.chunk);
        q("#srInfo").innerHTML = '<div class="muted" style="font-size:.85rem;margin-bottom:4px">اضغط أي كلمة لشرحها وترجمتها وإضافتها لكلماتك:</div><div id="srTxt" dir="' + (isAr ? "rtl" : "ltr") + '" style="line-height:2.1;font-size:1.05rem;' + (isAr ? "font-family:" + arFam(c, curText) + ";font-size:1.35rem;line-height:2.4;" : "") + 'text-align:' + (isAr ? "right" : "left") + ';padding:8px;border:1px dashed var(--line,#ccc);border-radius:10px">' +
          words.slice(s0, s1).map(function (w, k) { var i = s0 + k; return '<span data-wi="' + i + '" style="cursor:pointer;padding:1px 3px;border-radius:5px;' + (i >= cur0 && i < cur0 + c.chunk ? "background:#D4AF37;color:#0B1F44;font-weight:800" : "") + '">' + esc(w) + "</span>"; }).join(" ") + '</div><div id="srEx" style="margin-top:8px"></div>';
        q("#srTxt").onclick = async function (e) {
          var t = e.target.closest("[data-wi]"); if (!t) return; var i = +t.getAttribute("data-wi"); pos = i; show();
          var w = words[i].replace(/^[^A-Za-z']+|[^A-Za-z']+$/g, ""); if (!w) { if (isAr) KZ.toast("شرح الكلمة بالضغط متاح للنصوص الإنجليزية.", false); return; }
          var ex = q("#srEx"); ex.innerHTML = '<span class="muted">جارٍ الشرح…</span>';
          var r = {}; try { r = await KZ.wordLookup(w); } catch (x) {}
          ex.innerHTML = '<div class="tile" style="margin:0"><div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><b dir="ltr" style="font-size:1.3rem">' + esc(w) + '</b><button type="button" class="btn btn-ghost sm" id="srSay">🔊</button></div>' +
            (r.ar ? '<div style="font-size:1.15rem;margin:4px 0"><b>' + esc(r.ar) + "</b></div>" : "") + (r.def ? '<div dir="ltr" style="text-align:left" class="muted">' + esc(r.def) + "</div>" : "") + (r.ex ? '<div dir="ltr" style="text-align:left;margin-top:4px">“' + esc(r.ex) + "”</div>" : "") + (r.exAr ? '<div class="muted">' + esc(r.exAr) + "</div>" : "") +
            '<div class="btns" style="margin-top:8px"><button type="button" class="btn btn-primary sm" id="srAdd">➕ أضفها لكلماتي</button></div></div>';
          q("#srSay").onclick = function () { try { KZ.speak(w); } catch (x) {} };
          q("#srAdd").onclick = function () { KZ.openAddWord({ en: w, ar: r.ar || "", ex: r.ex || "", exAr: r.exAr || "" }); };
        };
      }
      function fz(d) { c.fs = Math.max(24, Math.min(200, c.fs + d)); cfgSet(c); sizeIt(); }
      [["srSent", "sent"], ["srBack", "back"], ["srFw", "fw"], ["srSl", "slow"], ["srFa", "fast"], ["srFm", "fm"], ["srFp", "fp"], ["srLk", "look"], ["srEd", "edit"], ["srTrW", "trw"], ["srTrS", "trs"], ["srAdW", "adw"], ["srAdS", "ads"], ["srShT", "sht"], ["srTrL", "trl"]].forEach(function (x) { var el = q("#" + x[0]); if (el) el.setAttribute("data-b", x[1]); });
      function paintTrl() { q("#srTrL").textContent = c.trw ? "🌐 ترجمة تحت الكلمة: تعمل" : "🌐 ترجمة تحت الكلمة: متوقفة"; } paintTrl();
      function soundOn() { return c.shadow ? !c.mute : !!c.say; }
      function paintSnd() { q("#srSnd").textContent = soundOn() ? "🔊 الصوت: يعمل" : "🔇 الصوت: مكتوم"; } paintSnd();
      q("#srSnd").onclick = function (e) { e.stopPropagation(); if (c.shadow) c.mute = !c.mute; else { c.say = !c.say; if (!c.say) { try { speechSynthesis.cancel(); } catch (x) {} } } cfgSet(c); paintSnd(); };
      q("#srSnd").setAttribute("data-b", "snd");
      (function () { var rows = q("#srCtl").querySelectorAll(":scope > div"), labs = [["▶ التشغيل والتنقل", 0], ["⚙ السرعة والخط", 1], ["🔊 الصوت والترجمة والكلمات", 2]]; for (var z = labs.length - 1; z >= 0; z--) if (rows[labs[z][1]]) rows[labs[z][1]].insertAdjacentHTML("beforebegin", '<div style="font-weight:800;font-size:.85rem;opacity:.7;margin-top:4px;text-align:center">' + labs[z][0] + "</div>"); })();
      q("#srTrL").onclick = function () { c.trw = !c.trw; cfgSet(c); paintTrl(); show(); };
      function paintSht() { q("#srShT").textContent = c.shadow ? "🎧 شادوينج: يعمل" : "🎧 شادوينج: متوقف"; } paintSht();
      q("#srTrW").onclick = function () { ensurePaused(); if (curWord()) showWord(curWord()); else showSent(curSent()); };
      q("#srTrS").onclick = function () { ensurePaused(); showSent(curSent()); };
      q("#srAdW").onclick = function () { var w = curWord(); if (w) KZ.openAddWord({ en: w }); else KZ.toast("اختر كلمة إنجليزية أولاً.", true); };
      q("#srAdS").onclick = async function () { var sn = curSent(), ar = ""; try { ar = KZ._gt ? await KZ._gt(sn, isAr ? "ar" : "en", isAr ? "en" : "ar") : ""; } catch (x) {} KZ.openAddWord({ en: sn, ar: ar || "" }); };
      q("#srShT").onclick = function () { var was = playing; stop(); c.shadow = !c.shadow; cfgSet(c); segs = []; shStep = 0; if (c.shadow) { pos = segs.length ? pos : pos; buildSegs(); pos = segs[segOf(pos)][0]; } paintSht(); show(); if (was) play(); else explain(); };
      q("#srBt").onclick = function () { var b = q("#srBtSet"); if (b.style.display !== "none") { b.style.display = "none"; return; } b.style.display = "block"; b.innerHTML = '<div class="tile" style="margin:6px 0;padding:8px"><b style="font-size:.9rem">اختر الأزرار التي تظهر لك:</b><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:4px;margin-top:6px">' + BTNS.map(function (x) { return '<label style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-k="' + x[0] + '"' + (c.hid.indexOf(x[0]) < 0 ? " checked" : "") + "> " + x[1] + "</label>"; }).join("") + "</div></div>"; b.querySelectorAll("[data-k]").forEach(function (cb) { cb.onchange = function () { var k = cb.getAttribute("data-k"), i = c.hid.indexOf(k); if (cb.checked && i >= 0) c.hid.splice(i, 1); if (!cb.checked && i < 0) c.hid.push(k); cfgSet(c); applyHid(); }; }); };
      applyHid();
      q("#srPl").onclick = toggle;
      function paintZen() { var b = q("#srZen"); b.textContent = c.zen ? "✅ ملء الشاشة عند القراءة: مفعّل" : "⬜ ملء الشاشة عند القراءة: غير مفعّل"; b.className = "btn sm " + (c.zen ? "btn-primary" : "btn-ghost"); b.setAttribute("aria-pressed", c.zen ? "true" : "false"); } paintZen();
      q("#srZen").onclick = function () { c.zen = !c.zen; cfgSet(c); paintZen(); if (c.zen && playing) setZen(true); if (!c.zen) setZen(false); };
      (function () {
        var st = q("#srStage"), t = null, x = 0, y = 0;
        function off() { clearTimeout(t); t = null; }
        st.addEventListener("pointerdown", function (e) { st._held = false; if (!zen) return; x = e.clientX; y = e.clientY; off(); t = setTimeout(function () { st._held = true; if (playing) pause(); }, 600); });
        st.addEventListener("pointermove", function (e) { if (t && Math.abs(e.clientX - x) + Math.abs(e.clientY - y) > 14) off(); });
        ["pointerup", "pointercancel", "pointerleave"].forEach(function (n) { st.addEventListener(n, off); });
        st.addEventListener("contextmenu", function (e) { if (zen || st._held) e.preventDefault(); });
      })();
      q("#srStage").onclick = function (e) {
        if (this._held) { this._held = false; return; }
        var r = this.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width, ed = (c.edge || 0) / 100;
        if (ed > 0 && !e.target.closest("button,a,input,select")) {
          // the side where the text starts = slower, the side where it ends = faster (Arabic: right slows; English: left slows)
          var startSide = isAr ? fx > 1 - ed : fx < ed, endSide = isAr ? fx < ed : fx > 1 - ed;
          if (startSide || endSide) { var before = c.si; if (startSide) { if (c.si > 0) c.si--; } else if (c.si < SPEEDS.length - 1) c.si++; cfgSet(c); show(); var msg = (startSide ? "🐢 " : "🐇 ") + wpm() + " ك/د" + (before === c.si ? " (الحد)" : ""); if (zen) hint(msg); else KZ.toast(msg, false); return; }
        }
        toggle();
      };
      q("#srBack").onclick = function () { back(c.back); }; q("#srFw").onclick = function () { seek(pos + c.back); }; q("#srSent").onclick = sentBack;
      q("#srSl").onclick = function () { if (c.si > 0) { c.si--; cfgSet(c); show(); } }; q("#srFa").onclick = function () { if (c.si < SPEEDS.length - 1) { c.si++; cfgSet(c); show(); } };
      q("#srFm").onclick = function () { fz(-6); }; q("#srFp").onclick = function () { fz(6); };
      q("#srLk").onclick = function () { var l = q("#srLook"); if (l.style.display === "none") { l.innerHTML = lookHtml(); l.style.display = "block"; bindLook(l, show); } else l.style.display = "none"; };
      q("#srEd").onclick = function () { stop(); save(); setup(curText); };
      q("#srBar").onclick = function (e) { var r = this.getBoundingClientRect(), f = (document.dir === "rtl" || p.dir === "rtl") ? (r.right - e.clientX) / r.width : (e.clientX - r.left) / r.width; seek(Math.floor(f * words.length)); };
      p._ctl = { toggle: toggle, back: function () { back(c.back); }, fw: function () { seek(pos + c.back); }, faster: function () { q("#srFa").click(); }, slower: function () { q("#srSl").click(); }, fz: fz };
      show(); play();
    };
    function key(e) {
      if (!document.body.contains(p) || p.style.display === "none") return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName)) { if (e.key === "Escape") { e.stopPropagation(); } return; }
      if (e.key === "Escape") { if (zen) { setZen(false); } else if (full) { setFull(false); } else if (mode === "read" && playing) { var b = p.querySelector("#srPl"); if (b) b.click(); } else minimize(); e.stopPropagation(); return; }
      if (e.key === "f" || e.key === "F") { setFull(!full); e.preventDefault(); return; }
      if (e.key === "m" || e.key === "M") { minimize(); e.preventDefault(); return; }
      if (mode !== "read" || !p._ctl) return;
      // while the speed reader is reading, its keys belong to it only (the book/Quran page behind must not turn pages)
      if ([" ", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "+", "-", "=", "[", "]", "PageUp", "PageDown", "Home", "End"].indexOf(e.key) >= 0) { e.stopImmediatePropagation(); }
      if (e.key === " ") { e.preventDefault(); p._ctl.toggle(); } else if (e.key === (isAr ? "ArrowRight" : "ArrowLeft")) { e.preventDefault(); p._ctl.back(); } else if (e.key === (isAr ? "ArrowLeft" : "ArrowRight")) { e.preventDefault(); p._ctl.fw(); } else if (e.key === "ArrowUp" || e.key === "+" || e.key === "=") { e.preventDefault(); p._ctl.fz(6); } else if (e.key === "ArrowDown" || e.key === "-") { e.preventDefault(); p._ctl.fz(-6); } else if (e.key === "]") { p._ctl.faster(); } else if (e.key === "[") { p._ctl.slower(); }
    }
    document.addEventListener("keydown", key, true);
    chrome(); setup(typeof pre === "string" ? pre : "");
  };
  KZ.mountSpeedButton = function () {
    if (document.getElementById("kzSrFab") || !document.body) return;
    var b = document.createElement("button"); b.id = "kzSrFab"; b.type = "button"; b.setAttribute("aria-label", "القراءة السريعة (اسحب لتحريكه)"); b.title = "القراءة السريعة"; b.textContent = "⚡";
    b.style.cssText = "position:fixed;z-index:900;width:44px;height:44px;font-size:20px;line-height:1;border:2px solid #D4AF37;background:#0B1F44;color:#F8F4E9;border-radius:50%;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center;padding:0;opacity:.92";
    document.body.appendChild(b);
    KZ.dragFab(b, "kz-fab-sr", 60, function () { return Math.round(innerHeight * 0.42) + 208; });
    b.addEventListener("click", function () { KZ.openSpeedReader(); });
  };
  if (!/(login|reset|verify|check)\.html/.test(location.pathname)) setInterval(function () {
    try {
      if (!KZ.user || !KZ.profile || !document.body) return;
      if (KZ.profile.role === "student" && (KZ.profile.status === "stopped" || KZ.profile.status === "pending")) return;
      KZ.mountSpeedButton();
    } catch (e) {}
  }, 1500);
})();

// ----- 2-step login (TOTP) for the teacher: settings tile -----
KZ.mfaTile = async function (host) {
  var sb = KZ.sb, esc = KZ.esc;
  var box = document.createElement("div"); box.className = "tile"; box.style.cssText = "margin-bottom:18px;border:2px solid var(--gold,#D4AF37)"; host.insertBefore(box, host.firstChild);
  async function draw() {
    var fl = await sb.auth.mfa.listFactors(), ver = ((fl.data && fl.data.totp) || []).filter(function (f) { return f.status === "verified"; });
    if (ver.length) {
      box.innerHTML = '<h3 style="margin-top:0">🔐 الحماية بخطوتين: <span class="badge ok">مفعّلة</span></h3><p class="muted">كل دخول لحسابك يطلب رمزاً من تطبيق المصادقة في جوالك. حتى لو عرف أحدٌ كلمة مرورك لن يدخل بدونه.</p><div class="btns"><button class="btn danger sm" id="mfOff" type="button">إلغاء الحماية بخطوتين</button></div><div id="mfM"></div>';
      box.querySelector("#mfOff").onclick = async function () {
        var code = prompt("اكتب الرمز الحالي من تطبيق المصادقة لتأكيد الإلغاء:"); if (!code) return;
        var f = ver[0], ch = await sb.auth.mfa.challenge({ factorId: f.id }); if (ch.error) { box.querySelector("#mfM").textContent = "تعذر التحقق."; return; }
        var v = await sb.auth.mfa.verify({ factorId: f.id, challengeId: ch.data.id, code: code.trim() }); if (v.error) { box.querySelector("#mfM").textContent = "الرمز غير صحيح."; return; }
        var u = await sb.auth.mfa.unenroll({ factorId: f.id }); if (u.error) { box.querySelector("#mfM").textContent = "تعذر الإلغاء: " + u.error.message; return; }
        KZ.toast("أُلغيت الحماية بخطوتين."); draw();
      };
    } else {
      box.innerHTML = '<h3 style="margin-top:0">🔐 الحماية بخطوتين: <span class="badge">غير مفعّلة</span></h3><p class="muted">تُفعَّل بتطبيق مصادقة على جوالك (Google Authenticator أو Microsoft Authenticator أو غيرهما). تحتاجها مرة واحدة الآن، ثم يُطلب منك رمز من 6 أرقام عند كل دخول.</p><div class="btns"><button class="btn btn-primary" id="mfOn" type="button">تفعيل الحماية بخطوتين</button></div><div id="mfM"></div>';
      box.querySelector("#mfOn").onclick = async function () {
        for (var i = 0; i < (fl.data.all || []).length; i++) { if (fl.data.all[i].status !== "verified") { try { await sb.auth.mfa.unenroll({ factorId: fl.data.all[i].id }); } catch (e) {} } }
        var en = await sb.auth.mfa.enroll({ factorType: "totp", friendlyName: "KIMZA-" + Date.now().toString(36) });
        if (en.error) { box.querySelector("#mfM").textContent = "تعذر البدء: " + en.error.message; return; }
        var d = en.data;
        box.innerHTML = '<h3 style="margin-top:0">🔐 خطوة 1: امسح الرمز</h3><p>افتح تطبيق المصادقة في جوالك، اختر «إضافة حساب» ثم امسح هذا الرمز:</p><div style="background:#fff;display:inline-block;padding:10px;border-radius:12px"><img alt="QR" src="' + d.totp.qr_code + '" style="width:200px;height:200px"></div><p class="muted" style="margin-top:10px">إن لم تستطع المسح، اكتب هذا المفتاح يدوياً في التطبيق، <b>واحفظه في مكان آمن</b> (هو نسختك الاحتياطية):</p><p dir="ltr" style="font-family:monospace;font-size:1.05rem;word-break:break-all;user-select:all"><b>' + esc(d.totp.secret) + '</b></p><h3>خطوة 2: اكتب الرمز الذي يظهر في التطبيق</h3><div class="btns"><input id="mfC" inputmode="numeric" maxlength="6" autocomplete="one-time-code" dir="ltr" style="font-size:1.4rem;letter-spacing:6px;width:9em;text-align:center"><button class="btn btn-primary" id="mfGo" type="button">تأكيد وتفعيل</button></div><div id="mfM" style="margin-top:8px"></div>';
        box.querySelector("#mfGo").onclick = async function () {
          var code = box.querySelector("#mfC").value.replace(/\D/g, ""); if (code.length !== 6) { box.querySelector("#mfM").textContent = "اكتب 6 أرقام."; return; }
          var ch = await sb.auth.mfa.challenge({ factorId: d.id }); if (ch.error) { box.querySelector("#mfM").textContent = "تعذر التحقق."; return; }
          var v = await sb.auth.mfa.verify({ factorId: d.id, challengeId: ch.data.id, code: code }); if (v.error) { box.querySelector("#mfM").textContent = "الرمز غير صحيح، جرّب الرمز الجديد."; return; }
          KZ.toast("فُعّلت الحماية بخطوتين ✅"); draw();
        };
      };
    }
  }
  draw();
};

/* ===== teacher: "see the site as a student" (nothing is saved; reads follow that student) ===== */
(function () {
  var KZ = window.KZ; if (!KZ) return;
  if (/admin\.html/.test(location.pathname)) { try { sessionStorage.removeItem("kz-as"); } catch (e) {} }
  var q = new URLSearchParams(location.search), as = q.get("as"), lv = q.get("aslv");
  if (as || lv) { try { sessionStorage.setItem("kz-as", JSON.stringify({ as: as, lv: lv })); } catch (e) {} }
  var st = null; try { st = JSON.parse(sessionStorage.getItem("kz-as") || "null"); } catch (e) {}
  KZ.asExit = function () { try { sessionStorage.removeItem("kz-as"); } catch (e) {} location.href = "admin.html"; };
  if (!st) return;
  KZ._asSwap = async function (teacher) {
    var p2;
    if (st.as) { var r = await KZ.sb.from("profiles").select("*").eq("id", st.as).maybeSingle(); if (!r.data) return null; p2 = Object.assign({}, r.data); }
    else if (st.lv) p2 = Object.assign({}, teacher, { level: st.lv, completed_levels: [], vote_levels: [], full_name: "طالب " + st.lv + " (معاينة عامة)", username: "preview", status: "active", must_change_password: false, phone: null });
    else return null;
    p2.role = "student"; if (!st.as) p2.id = "00000000-0000-0000-0000-000000000000"; KZ._as = p2;
    document.addEventListener("DOMContentLoaded", bar); if (document.body) bar();
    function bar() {
      if (document.getElementById("kzAsBar")) return;
      var b = document.createElement("div"); b.id = "kzAsBar"; b.style.cssText = "position:fixed;inset-inline:0;top:0;z-index:100003;background:#0B1F44;color:#fff;padding:6px 12px;text-align:center;font-size:.9rem;border-bottom:3px solid #D4AF37";
      b.innerHTML = "👁 وضع المعاينة: أنت ترى الموقع كما يراه <strong>" + KZ.esc(p2.full_name || "") + "</strong> " + (p2.level ? "(" + KZ.esc(p2.level) + ")" : "") + " — لا يُحفظ شيء. <button type=\"button\" style=\"margin-inline-start:10px;background:#D4AF37;border:0;border-radius:8px;padding:3px 12px;font-weight:700;cursor:pointer\" onclick=\"KZ.asExit()\">⏹ خروج من المعاينة</button>";
      document.body.appendChild(b); document.body.style.paddingTop = "40px";
    }
    return p2;
  };
})();

/* ===== teacher global drag & drop (any page): audio / images / files -> lesson or site ===== */
(function () {
  var sb = (window.KZ && KZ.sb) || null;
  function S() { return window.KZ && (KZ.sb || KZ.supabase) || window.sb || null; }
  function isT() { try { return window.KZ && KZ.profile && KZ.profile.role === "teacher" && !(KZ.isDemo && KZ.isDemo()); } catch (e) { return false; } }
  var ov = null, depth = 0;
  function hasFiles(e) { var t = e.dataTransfer && e.dataTransfer.types; if (!t) return false; for (var i = 0; i < t.length; i++) if (t[i] === "Files") return true; return false; }
  function skip(e) { var t = e.target; return !!(t && t.closest && t.closest("#kzbOv,.lb-stage,input[type=file],[data-nodrop],#kzDropDlg,#kzFileHost,.kzb-wrap")); }
  function showOv() {
    if (ov) return; ov = document.createElement("div"); ov.id = "kzDropOv";
    ov.style.cssText = "position:fixed;inset:0;z-index:100000;background:rgba(11,31,68,.82);display:flex;align-items:center;justify-content:center;pointer-events:none;direction:rtl";
    ov.innerHTML = '<div style="border:4px dashed #D4AF37;border-radius:26px;padding:44px 64px;color:#F8F4E9;font:700 28px Tajawal,sans-serif;text-align:center">⬇️ أفلت الملفات هنا<div style="font-size:17px;font-weight:500;margin-top:10px;opacity:.85">صوت · صور · PDF · أي ملف: ثم تختار أين تذهب</div></div>';
    document.body.appendChild(ov);
  }
  function hideOv() { depth = 0; if (ov) { ov.remove(); ov = null; } }
  document.addEventListener("dragenter", function (e) { if (!hasFiles(e) || !isT() || skip(e)) return; depth++; showOv(); });
  document.addEventListener("dragover", function (e) { if (!hasFiles(e) || !isT() || skip(e)) return; e.preventDefault(); });
  document.addEventListener("dragleave", function (e) { if (!ov) return; depth--; if (depth <= 0) hideOv(); });
  document.addEventListener("drop", function (e) {
    if (!hasFiles(e) || !isT() || skip(e)) { hideOv(); return; }
    e.preventDefault(); hideOv();
    var fl = Array.prototype.slice.call(e.dataTransfer.files || []); if (fl.length) dialog(fl);
  });
  function kind(f) { var n = (f.name || "").toLowerCase(); if (/^audio\//.test(f.type) || /\.(mp3|m4a|wav|ogg|aac)$/.test(n)) return "audio"; if (/^image\//.test(f.type) || /\.(png|jpe?g|webp|gif)$/.test(n)) return "image"; if (/^video\//.test(f.type) || /\.(mp4|webm|mov)$/.test(n)) return "video"; return "file"; }
  function ext(f) { var m = /\.([a-z0-9]+)$/i.exec(f.name || ""); return m ? m[1].toLowerCase() : "bin"; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  async function dialog(files) {
    var db = S(); if (!db) { KZ.toast("غير جاهز.", true); return; }
    var old = document.getElementById("kzDropDlg"); if (old) old.remove();
    var ks = files.map(kind), anyA = ks.indexOf("audio") >= 0, anyI = ks.indexOf("image") >= 0;
    var allI = anyI && ks.every(function (k) { return k === "image"; });
    var tabNow = ""; try { var tb = /lesson\.html/.test(location.pathname) && document.querySelector('.tabs button[aria-selected="true"]'); tabNow = tb ? tb.getAttribute("data-t") : ""; } catch (e) {}
    var def = anyA && files.length === 1 ? "story_audio" : (allI ? "story_img" : "files");
    if (tabNow === "story") def = allI ? "story_img" : (anyA && files.length === 1 ? "story_audio" : "story_file");
    else if (tabNow === "conv") def = allI ? "conv_img" : (anyA && files.length === 1 ? "conv_audio" : "conv_file");
    else if (tabNow === "files") def = "files";
    var lr = await db.from("lessons").select("id,title,level,num").order("level").order("num");
    var ls = lr.data || [], levels = Array.from(new Set(ls.map(function (l) { return l.level; })));
    var cur = (/[?&]id=([^&]+)/.exec(location.search) || [])[1]; cur = cur ? decodeURIComponent(cur) : "";
    var curL = ls.filter(function (l) { return l.id === cur; })[0];
    var d = document.createElement("div"); d.id = "kzDropDlg";
    d.style.cssText = "position:fixed;inset:0;z-index:100001;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:14px;direction:rtl";
    d.innerHTML = '<div style="background:var(--surface,#fff);color:var(--text,#111);border-radius:16px;max-width:560px;width:100%;max-height:92vh;overflow:auto;padding:18px;font-family:inherit">' +
      '<h3 style="margin:0 0 8px">⬇️ ' + files.length + ' ملف: أين تريد وضعها؟</h3>' +
      '<div style="font-size:.85rem;opacity:.8;margin-bottom:10px;max-height:90px;overflow:auto">' + files.map(function (f, i) { return (ks[i] === "audio" ? "🔊 " : ks[i] === "image" ? "🖼 " : ks[i] === "video" ? "🎬 " : "📄 ") + esc(f.name) + " (" + Math.round(f.size / 1024) + " KB)"; }).join("<br>") + '</div>' +
      '<label style="display:block;margin:8px 0 4px">الوجهة</label><select id="kzDdDest" style="width:100%;padding:8px;border-radius:8px">' +
      '<option value="files">📁 مجلد الدرس (أي ملف: PDF أو صورة أو صوت)</option>' +
      '<option value="story_audio">📖🔊 صوت القصة (ملف واحد، يستبدل القديم)</option>' +
      '<option value="story_img">📖🖼 صور القصة (تُرتَّب بالاسم)</option>' +
      '<option value="story_file">📖📎 ملف داخل تبويب القصة (PDF أو غيره)</option>' +
      '<option value="conv_img">💬🖼 صورة المحادثة (تستبدل القديمة)</option>' +
      '<option value="conv_audio">💬🎧 تسجيل صوتي للمحادثة (حتى 5)</option>' +
      '<option value="conv_file">💬📎 ملف داخل تبويب المحادثة (PDF أو غيره)</option>' +
      '<option value="site">🌐 صورة أو فيديو للموقع (أحصل على رابط للتصميم)</option></select>' +
      '<div id="kzDdL"><label style="display:block;margin:8px 0 4px">المستوى</label><select id="kzDdLv" style="width:100%;padding:8px;border-radius:8px">' + levels.map(function (v) { return '<option' + (curL && curL.level === v ? " selected" : "") + ">" + esc(v) + "</option>"; }).join("") + '</select>' +
      '<label style="display:block;margin:8px 0 4px">الدرس</label><select id="kzDdLs" style="width:100%;padding:8px;border-radius:8px"></select>' +
      '<label id="kzDdDlw" style="display:flex;gap:6px;align-items:center;margin-top:8px"><input type="checkbox" id="kzDdDl"> يسمح للطلاب بتحميل الملف</label>' +
      '<label id="kzDdApw" style="display:flex;gap:6px;align-items:center;margin-top:8px"><input type="checkbox" id="kzDdAp" checked> أضفها بعد صور القصة الحالية (بدل استبدالها)</label></div>' +
      '<div id="kzDdRes" style="margin-top:10px;font-size:.9rem"></div>' +
      '<div style="display:flex;gap:8px;margin-top:12px;justify-content:flex-end"><button type="button" class="btn btn-ghost" id="kzDdX">إلغاء</button><button type="button" class="btn btn-primary" id="kzDdGo">رفع</button></div></div>';
    document.body.appendChild(d);
    var $ = function (id) { return d.querySelector("#" + id); };
    $("kzDdDest").value = def;
    function fillL() { var lv = $("kzDdLv").value; $("kzDdLs").innerHTML = ls.filter(function (l) { return l.level === lv; }).map(function (l) { return '<option value="' + esc(l.id) + '"' + (l.id === cur ? " selected" : "") + ">" + esc(l.id) + " · " + esc(l.title || "") + "</option>"; }).join(""); }
    function upd() { var v = $("kzDdDest").value; $("kzDdL").style.display = v === "site" ? "none" : ""; $("kzDdDlw").style.display = (v === "files" || v === "story_file" || v === "conv_file") ? "flex" : "none"; $("kzDdApw").style.display = v === "story_img" ? "flex" : "none"; }
    $("kzDdLv").onchange = fillL; $("kzDdDest").onchange = upd; fillL(); upd();
    $("kzDdX").onclick = function () { d.remove(); };
    $("kzDdGo").onclick = async function () {
      var dest = $("kzDdDest").value, lid = $("kzDdLs").value, res = $("kzDdRes"), go = $("kzDdGo"); go.disabled = true;
      var ok = 0, bad = 0, last = "", links = [];
      try {
        if (dest === "story_audio") {
          var af = files.filter(function (f, i) { return ks[i] === "audio"; })[0]; if (!af) throw new Error("لا يوجد ملف صوت بين الملفات.");
          res.textContent = "جارٍ رفع الصوت..."; var up = await db.storage.from("lesson-audio").upload(lid + ".mp3", af, { upsert: true, contentType: af.type || "audio/mpeg" });
          if (up.error) throw new Error(up.error.message); ok = 1;
        } else if (dest === "story_img") {
          var im = files.filter(function (f, i) { return ks[i] === "image"; }).sort(function (a, b) { return a.name.localeCompare(b.name, undefined, { numeric: true }); });
          if (!im.length) throw new Error("لا توجد صور بين الملفات.");
          var base = 0;
          if ($("kzDdAp").checked) { try { var lr2 = await db.storage.from("lesson-images").list("", { limit: 1000, search: lid + "-story-" }); (lr2.data || []).forEach(function (o) { var mm = new RegExp("^" + lid.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "-story-(\\d+)\\.").exec(o.name); if (mm) base = Math.max(base, Number(mm[1])); }); } catch (e) {} }
          for (var k = 0; k < im.length; k++) { res.textContent = "رفع صورة " + (k + 1) + " من " + im.length + "..."; try { var blob = await KZ.prepImage(im[k]); var u2 = await db.storage.from("lesson-images").upload(lid + "-story-" + (base + k + 1) + ".jpg", blob, { upsert: true, contentType: "image/jpeg" }); if (u2.error) { bad++; last = u2.error.message; } else ok++; } catch (e) { bad++; last = e.message; } }
        } else if (dest === "conv_img") {
          var ci = files.filter(function (f, i) { return ks[i] === "image"; })[0]; if (!ci) throw new Error("لا توجد صورة بين الملفات.");
          res.textContent = "جارٍ رفع صورة المحادثة..."; var cb = await KZ.prepImage(ci); var cu = await db.storage.from("lesson-images").upload(lid + "-conv-1.jpg", cb, { upsert: true, contentType: "image/jpeg" });
          if (cu.error) throw new Error(cu.error.message); ok = 1;
        } else if (dest === "conv_audio") {
          var ca = files.filter(function (f, i) { return ks[i] === "audio"; }); if (!ca.length) throw new Error("لا يوجد ملف صوت بين الملفات.");
          var PBU = window.KIMZA_SUPABASE.url + "/storage/v1/object/public/card-media/", have = [];
          var PRE = "conv-"; try { var cvr = await db.from("lesson_content").select("body").eq("lesson_id", lid).eq("kind", "conv").maybeSingle(); if (JSON.parse(cvr.data.body).v === 2) PRE = "conv2-"; } catch (e) {}
          for (var n1 = 1; n1 <= 5; n1++) { try { var hr = await fetch(PBU + PRE + lid + (n1 > 1 ? "-" + n1 : "") + ".mp3", { method: "HEAD", cache: "no-store" }); if (hr.ok) have.push(n1); } catch (e) {} }
          for (var q1 = 0; q1 < ca.length; q1++) { var fr1 = 1; while (have.indexOf(fr1) >= 0) fr1++; if (fr1 > 5) { bad++; last = "اكتمل الحد الأقصى (5 تسجيلات). احذف تسجيلاً من تبويب المحادثة أولاً."; break; } res.textContent = "رفع تسجيل " + (q1 + 1) + " من " + ca.length + "..."; var cq = await db.storage.from("card-media").upload(PRE + lid + (fr1 > 1 ? "-" + fr1 : "") + ".mp3", ca[q1], { upsert: true, contentType: ca[q1].type || "audio/mpeg" }); if (cq.error) { bad++; last = cq.error.message; } else { ok++; have.push(fr1); } }
        } else if (dest === "site") {
          for (var j = 0; j < files.length; j++) { res.textContent = "رفع " + (j + 1) + " من " + files.length + "..."; var f = files[j], blob2 = f, kd = ks[j]; try { if (kd === "image") { blob2 = await KZ.prepImage(f); } var nm = Date.now().toString(36) + Math.random().toString(36).slice(2, 6) + "." + (kd === "image" ? "jpg" : ext(f)); var u3 = await db.storage.from("site-images").upload(nm, blob2, { contentType: kd === "image" ? "image/jpeg" : (f.type || "application/octet-stream") }); if (u3.error) { bad++; last = u3.error.message; } else { ok++; links.push(db.storage.from("site-images").getPublicUrl(nm).data.publicUrl); } } catch (e) { bad++; last = e.message; } }
        } else {
          for (var m = 0; m < files.length; m++) { res.textContent = "رفع " + (m + 1) + " من " + files.length + "..."; var g = files[m]; try { var path = lid + "/" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7) + "." + ext(g); var u4 = await db.storage.from("lesson-files").upload(path, g, { contentType: g.type || "application/octet-stream" }); if (u4.error) { bad++; last = u4.error.message; continue; } var ins = await db.from("lesson_files").insert({ lesson_id: lid, title: (dest === "story_file" ? "📖 " : dest === "conv_file" ? "💬 " : "") + g.name.replace(/\.[^.]+$/, ""), path: path, mime: g.type || null, size: g.size, is_open: true, downloadable: !!$("kzDdDl").checked, sort: 900 }); if (ins.error) { bad++; last = ins.error.message; } else ok++; } catch (e) { bad++; last = e.message; } }
        }
      } catch (e) { bad++; last = e.message; }
      go.disabled = false;
      res.innerHTML = (ok ? "✅ تم رفع " + ok + (dest === "audio" ? " (صوت)" : "") + ". " : "") + (bad ? '<span style="color:#c0392b">تعذّر ' + bad + ": " + esc(last) + "</span>" : "") +
        (links.length ? '<div style="margin-top:8px;direction:ltr;text-align:left;word-break:break-all;font-size:.78rem">' + links.map(function (u) { return esc(u); }).join("<br>") + '</div><button type="button" class="btn btn-ghost sm" id="kzDdCp" style="margin-top:6px">📋 نسخ الروابط</button>' : "");
      var cp = d.querySelector("#kzDdCp"); if (cp) cp.onclick = function () { try { navigator.clipboard.writeText(links.join("\n")); KZ.toast("تم النسخ ✔"); } catch (e) {} };
      if (ok) { try { if (KZ.afterDrop) KZ.afterDrop(lid); } catch (e) {} }
      if (ok && !bad && !links.length) { KZ.toast("تم الرفع ✔"); setTimeout(function () { d.remove(); }, 900); }
    };
  }
  window.KZ = window.KZ || {}; KZ.dropDialog = dialog;
})();

/* package lock: show "upgrade to <package>" under every locked item */
(function () {
  var KZ = window.KZ; if (!KZ) return;
  var cache = {};
  function fill() {
    document.querySelectorAll("[data-upk]:not([data-upd])").forEach(function (el) {
      el.setAttribute("data-upd", "1");
      var k = el.getAttribute("data-upk");
      (cache[k] = cache[k] || Promise.resolve(KZ.sb.rpc("pkg_upgrade_names", { p_key: k })).then(function (r) { return r.error ? [] : (r.data || []); }, function () { return []; })).then(function (n) {
        if (n.length) el.textContent = "ترقَّ إلى باقة «" + n.join("» أو «") + "» لتحصل على دخول هذه الميزة. تواصل مع المعلم للترقية.";
      });
    });
  }
  try { new MutationObserver(function () { fill(); }).observe(document.documentElement, { childList: true, subtree: true }); } catch (e) {}
  fill();
})();

// ----- notebook: floating button (the code is downloaded only when first opened) -----
(function () {
  var KZ = window.KZ; if (!KZ || !KZ.sb) return;
  if (/(login|reset|verify|check)\.html/.test(location.pathname)) return;
  var loader = function () {
    var s0 = document.querySelector('script[src*="app.js"]'), src = s0 ? s0.getAttribute("src").replace("app.js", "notebook.js") : "notebook.js";
    KZ.loadScript(src).then(function () { if (KZ.openNotebook.real) KZ.openNotebook(); }).catch(function () { var t = document.querySelector('script[data-src="' + src + '"]'); if (t) t.remove(); KZ.toast && KZ.toast("تعذر فتح الدفتر، تأكد من الإنترنت"); });
  };
  KZ.openNotebook = loader;
  setInterval(function () {
    try {
      if (!KZ.user || !KZ.profile || !document.body || document.getElementById("kzNbFab")) return;
      if (KZ.profile.role === "student" && KZ.profile.status === "stopped") return;
      var b = document.createElement("button"); b.id = "kzNbFab"; b.type = "button"; b.title = "دفتري (اسحب الزر لتحريكه)"; b.setAttribute("aria-label", b.title); b.textContent = "📓";
      b.style.cssText = "position:fixed;z-index:900;width:44px;height:44px;font-size:20px;line-height:1;border:2px solid #D4AF37;background:#0B1F44;color:#F8F4E9;border-radius:50%;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center;padding:0";
      b.addEventListener("click", function () { KZ.openNotebook(); });
      document.body.appendChild(b);
      KZ.dragFab(b, "kz-fab-nb", 8, function () { return Math.round(innerHeight * 0.42) - 52; });
    } catch (e) {}
  }, 1200);
})();

// ----- teacher: review the words of earlier lessons in class (the code is downloaded only when first opened) -----
(function () {
  var KZ = window.KZ; if (!KZ) return;
  KZ.openRecap = function (opts) {
    if (!KZ.profile || KZ.profile.role !== "teacher") return;
    var s0 = document.querySelector('script[src*="app.js"]'), src = s0 ? s0.getAttribute("src").replace("app.js", "recap.js") : "recap.js";
    KZ.loadScript(src).then(function () { KZ.recap(opts); }).catch(function () { var t = document.querySelector('script[data-src="' + src + '"]'); if (t) t.remove(); KZ.toast("تعذر فتح المراجعة، تأكد من الاتصال.", true); });
  };
  function addBtn() {
    if (document.getElementById("kzRcBtn")) return true;
    if (!KZ.profile || KZ.profile.role !== "teacher") return false;
    var after = document.getElementById("kzFsBtn") || document.getElementById("tourBtn") || document.getElementById("lookBtn");
    if (!after) return false;
    var b = document.createElement("button"); b.id = "kzRcBtn"; b.type = "button"; b.className = "btn btn-ghost sm"; b.style.color = "var(--cream)";
    b.textContent = "🔁 مراجعة"; b.title = "مراجعة كلمات الدروس السابقة مع الطلاب";
    b.onclick = function () { KZ.openRecap(); };
    after.insertAdjacentElement("afterend", b); return true;
  }
  var tries = 0, iv = setInterval(function () { if (addBtn() || ++tries > 60) clearInterval(iv); }, 500);
})();
