// Teacher only: review the words of earlier lessons in class (cards + ready oral questions).
// Loaded on demand by KZ.openRecap() in app.js. Nothing is saved to the database and no student progress changes.
(function () {
  var KZ = window.KZ; if (!KZ) return;
  var LEVELS = ["A1", "A2", "B1", "B2", "C1"];

  var TYPES = [
    ["sentence", "كوّن جملة"], ["question", "كوّن سؤالاً"], ["negative", "جملة منفية"], ["tense", "بصيغة أو زمن"],
    ["ar2en", "ترجم الكلمة للإنجليزية"], ["meaning", "ما معناها؟"], ["sen2ar", "ترجم الجملة للعربية"], ["sen2en", "ترجم الجملة للإنجليزية"],
    ["gap", "أكمل الفراغ"], ["mate", "اسأل زميلك"], ["explain", "اشرحها بالإنجليزية"]
  ];
  // [key, lowest level index, English name, Arabic name, formula]
  var FORMS = [
    ["ps", 0, "the present simple", "المضارع البسيط", "I / You / We + verb … · He / She + verb-s"],
    ["pc", 0, "the present continuous", "المضارع المستمر", "am / is / are + verb-ing"],
    ["can", 0, "can / can't", "الاستطاعة", "can / can't + verb"],
    ["past", 1, "the past simple", "الماضي البسيط", "verb-ed (or irregular) · did not + verb"],
    ["goi", 1, "going to", "المستقبل المخطط له", "am / is / are going to + verb"],
    ["will", 1, "will", "المستقبل", "will / won't + verb"],
    ["pp", 2, "the present perfect", "المضارع التام", "have / has + past participle"],
    ["paco", 2, "the past continuous", "الماضي المستمر", "was / were + verb-ing"],
    ["should", 2, "should", "النصيحة", "should / shouldn't + verb"],
    ["c1", 2, "the first conditional", "الشرط الأول", "If + present, … will + verb"],
    ["c2", 3, "the second conditional", "الشرط الثاني", "If + past, … would + verb"],
    ["pas", 3, "the passive", "المبني للمجهول", "be + past participle"],
    ["used", 3, "used to", "عادة في الماضي", "used to + verb"],
    ["rep", 3, "reported speech", "الكلام المنقول", "He said (that) + one tense back"],
    ["c3", 4, "the third conditional", "الشرط الثالث", "If + had + p.p., … would have + p.p."],
    ["wish", 4, "I wish …", "التمني", "I wish + past / had + p.p."]
  ];

  function get(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return KZ.esc(s == null ? "" : s); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function lessonName(n) { return n >= 100 ? "⚡" + (n - 100) : n === 0 ? "🔤" : String(n); }
  // the lessons that come before `num` in the same track (normal 1..32 or intensive 101..)
  function before(nums, num) { return nums.filter(function (n) { return num > 100 ? n > 100 && n < num : n > 0 && n < num; }); }

  function css() {
    if (document.getElementById("kzRcCss")) return;
    var s = document.createElement("style"); s.id = "kzRcCss";
    s.textContent = [
      "#kzRecap{position:fixed;inset:0;z-index:890;background:var(--bg,#F8F4E9);color:var(--text,#0B1F44);overflow:auto;-webkit-overflow-scrolling:touch}",
      "#kzRecap .rc-wrap{max-width:900px;margin:0 auto;padding:12px 14px 90px}",
      "#kzRecap .rc-top{display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:space-between;margin-bottom:10px}",
      "#kzRecap .rc-chips{display:flex;gap:6px;flex-wrap:wrap}",
      "#kzRecap .rc-chip{border:1.5px solid var(--line,#d8cfb4);background:var(--surface,#fff);color:inherit;border-radius:999px;padding:6px 13px;cursor:pointer;font:inherit;line-height:1.5}",
      "#kzRecap .rc-chip[aria-pressed=true]{background:#0B1F44;color:#F8F4E9;border-color:#D4AF37}",
      "#kzRecap .rc-card{background:var(--surface,#fff);border:2px solid #D4AF37;border-radius:20px;min-height:46vh;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:22px;gap:10px;overflow-wrap:anywhere}",
      "#kzRecap .rc-card img{max-width:min(100%,360px);max-height:30vh;border-radius:14px}",
      "#kzRecap .rc-en{font-family:var(--font-display,serif);font-weight:700;font-size:clamp(2.2rem,6vw,4rem);line-height:1.25}",
      "#kzRecap .rc-ar{font-weight:800;font-size:clamp(1.9rem,5vw,3.2rem);line-height:1.5}",
      "#kzRecap .rc-ex{font-size:clamp(1.15rem,2.6vw,1.6rem);line-height:1.7}",
      "#kzRecap .rc-q{font-size:clamp(1.6rem,4vw,2.6rem);font-weight:700;line-height:1.5}",
      "#kzRecap .rc-nav{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:12px}",
      "#kzRecap .rc-nav .btn{min-width:130px;font-size:1.05rem}",
      "#kzRecap[role=dialog]{max-height:none}",
      "#kzRecap .rc-muted{opacity:.7}",
      // keep the shared screen clean: only the class tools stay (roll call, random pick, timer, pen, whiteboard), and none on a phone
      "body.kz-recap-on #kzBell,body.kz-recap-on #kzTodo,body.kz-recap-on #kzNbFab,body.kz-recap-on #kzrFab,body.kz-recap-on #kzTrFab,body.kz-recap-on #kzAwFab,body.kz-recap-on #kzSrFab,body.kz-recap-on #kzInstall{display:none!important}",
      "@media (max-width:1150px){body.kz-recap-on #kzAttFab,body.kz-recap-on #kzRndFab,body.kz-recap-on #kzTimFab,body.kz-recap-on #kzPen,body.kz-recap-on #kzbFab,body.kz-recap-on #kzPtsFab{display:none!important}}"
    ].join("");
    document.head.appendChild(s);
  }

  KZ.recap = async function (opts) {
    opts = opts || {};
    if (!KZ.profile || KZ.profile.role !== "teacher") return;
    if (document.getElementById("kzRecap")) return;
    css();
    var sb = KZ.sb;
    var MB = window.KIMZA_SUPABASE.url + "/storage/v1/object/public/card-media/";
    var LAY = { front: ["image", "arabic"], back: ["image", "english", "arabic", "example_en", "example_ar", "audio"] };
    try { var lr = await sb.rpc("my_card_layout"); if (lr.data && lr.data.front) LAY = lr.data; } catch (e) {}

    var st = {
      level: opts.level || get("kz-rc-level", "A1"), cur: opts.num == null ? null : Number(opts.num),
      sel: {}, view: "setup", mode: get("kz-rc-mode", "cards"),
      street: get("kz-rc-street", true), enFirst: get("kz-rc-enfirst", false), sound: get("kz-rc-sound", true),
      types: get("kz-rc-types", ["sentence", "question", "tense", "ar2en", "sen2ar", "gap"]),
      forms: null, cards: {}, titles: {},
      deck: [], i: 0, shown: false, qs: [],
      older: get("kz-rc-older", true), tr: [], ti: 0, part: 0, hint: false
    };
    if (LEVELS.indexOf(st.level) < 0) st.level = "A1";

    var root = document.createElement("div"); root.id = "kzRecap"; root.setAttribute("role", "dialog"); root.setAttribute("aria-label", "مراجعة الدروس السابقة");
    root.innerHTML = '<div class="rc-wrap"></div>';
    document.body.appendChild(root); document.body.classList.add("kz-recap-on");
    var box = root.firstChild;
    var oldOverflow = document.body.style.overflow; document.body.style.overflow = "hidden";
    var audio = null;
    function hush() { if (audio) { try { audio.pause(); } catch (e) {} audio = null; } try { speechSynthesis.cancel(); } catch (e) {} }
    function play(file, text, then) {
      hush();
      if (!file) { KZ.speak(text, then); return; }
      var a = audio = new Audio(MB + file);
      if (then) a.addEventListener("ended", then);
      a.play().catch(function () { if (audio === a) KZ.speak(text, then); });
    }
    function close() { hush(); document.removeEventListener("keydown", onKey, true); document.body.style.overflow = oldOverflow; document.body.classList.remove("kz-recap-on"); root.remove(); }

    async function loadLevel() {
      var lv = st.level;
      if (st.cards[lv]) return;
      var all = [], from = 0;
      for (;;) {
        var r = await sb.from("flashcards").select("id,lesson_num,english,arabic,example_en,example_ar,image,audio,example_audio,kind").eq("level", lv).order("lesson_num").order("id").range(from, from + 999);
        if (r.error) throw r.error;
        all = all.concat(r.data || []); if ((r.data || []).length < 1000) break; from += 1000;
      }
      var t = await sb.from("lessons").select("num,title").eq("level", lv);
      var names = {}; (t.data || []).forEach(function (x) { names[x.num] = x.title || ""; });
      st.titles[lv] = names; st.cards[lv] = all;
    }
    function nums() { var seen = {}, out = []; (st.cards[st.level] || []).forEach(function (c) { if (!seen[c.lesson_num]) { seen[c.lesson_num] = 1; out.push(c.lesson_num); } }); return out.sort(function (a, b) { return a - b; }); }
    function selected() { var s = st.sel[st.level] || {}; return (st.cards[st.level] || []).filter(function (c) { return s[c.lesson_num] && (st.street || !c.kind || c.kind === "word"); }); }
    function pick(list) { var s = {}; list.forEach(function (n) { s[n] = 1; }); st.sel[st.level] = s; }
    function defaultPick() {
      if (st.sel[st.level]) return;
      var prev = st.cur != null && st.level === opts.level ? before(nums(), st.cur) : [];
      pick(prev.slice(-1));
    }
    function defaultForms() {
      var li = LEVELS.indexOf(st.level);
      var saved = get("kz-rc-forms-" + st.level, null);
      st.forms = saved || FORMS.filter(function (f) { return f[1] <= li; }).map(function (f) { return f[0]; });
    }

    async function go() {
      box.innerHTML = '<p class="rc-muted">جارٍ تحميل الكلمات...</p>';
      try { await loadLevel(); } catch (e) {
        box.innerHTML = '<p>تعذر تحميل الكلمات. تحقق من الاتصال.</p><p><button class="btn btn-primary" id="rcRetry" type="button">أعد المحاولة</button> <button class="btn btn-ghost" id="rcX" type="button">إغلاق</button></p>';
        box.querySelector("#rcRetry").onclick = go; box.querySelector("#rcX").onclick = close; return;
      }
      defaultPick(); defaultForms(); draw();
    }

    function head(extra) {
      return '<div class="rc-top"><strong style="font-size:1.15rem">🔁 مراجعة الدروس السابقة</strong><span class="rc-chips">' + (extra || "") +
        '<button type="button" class="rc-chip" id="rcFull" title="ملء الشاشة">⛶</button><button type="button" class="rc-chip" id="rcX">✕ إغلاق</button></span></div>';
    }
    function bindHead() {
      box.querySelector("#rcX").onclick = close;
      box.querySelector("#rcFull").onclick = function () {
        try { if (document.fullscreenElement) document.exitFullscreen(); else (root.requestFullscreen || root.webkitRequestFullscreen).call(root, { navigationUI: "hide" }); } catch (e) {}
      };
    }
    function chip(attr, val, label, on) { return '<button type="button" class="rc-chip" ' + attr + '="' + esc(val) + '" aria-pressed="' + (on ? "true" : "false") + '">' + label + "</button>"; }
    function onClick(sel, fn) { box.querySelectorAll(sel).forEach(function (b) { b.addEventListener("click", function () { fn(b); }); }); }

    function draw() { if (st.view === "setup") setup(); else if (st.mode === "tr") tr(); else if (st.mode === "cards") card(); else ask(); }

    function setup() {
      var ns = nums(), s = st.sel[st.level] || {}, count = selected().length, names = st.titles[st.level] || {};
      var per = {}; (st.cards[st.level] || []).forEach(function (c) { per[c.lesson_num] = (per[c.lesson_num] || 0) + 1; });
      var prev = st.cur != null && st.level === opts.level ? before(ns, st.cur) : [];
      function row(list, title) { return list.length ? '<p style="margin:10px 0 6px" class="rc-muted">' + title + '</p><div class="rc-chips">' + list.map(function (n) { return '<button type="button" class="rc-chip" data-n="' + n + '" aria-pressed="' + (s[n] ? "true" : "false") + '" title="' + esc(names[n] || "") + ' (' + per[n] + ' كلمة)">' + lessonName(n) + (st.cur === n && st.level === opts.level ? " (الحالي)" : "") + "</button>"; }).join("") + "</div>" : ""; }
      var h = head() +
        '<div class="rc-chips">' + LEVELS.map(function (l) { return chip("data-lv", l, l, l === st.level); }).join("") + "</div>" +
        (prev.length ? '<div class="rc-chips" style="margin-top:10px"><button type="button" class="rc-chip" data-q="1">الدرس السابق</button><button type="button" class="rc-chip" data-q="3">آخر 3 دروس</button><button type="button" class="rc-chip" data-q="all">كل ما سبق</button></div>' : "") +
        row(ns.filter(function (n) { return n <= 100; }), "الدروس (اضغط على ما تريد مراجعته):") +
        row(ns.filter(function (n) { return n > 100; }), "دروس المكثف ⚡:") +
        (ns.length ? '<div class="rc-chips" style="margin-top:8px"><button type="button" class="rc-chip" data-q="none">إلغاء التحديد</button>' + chip("data-street", "1", "🗣️ مع كلام الشارع", st.street) + "</div>" : '<p>لا توجد كلمات لهذا المستوى.</p>') +
        '<p style="margin:16px 0 6px"><strong>' + (count ? "المحدد: " + count + " كلمة" : "حدّد درساً واحداً على الأقل") + "</strong></p>" +
        '<div class="rc-nav" style="justify-content:flex-start"><button type="button" class="btn btn-primary" id="rcCards"' + (count ? "" : " disabled") + '>🃏 البطاقات</button><button type="button" class="btn btn-gold btn-primary" id="rcAsk"' + (count ? "" : " disabled") + ">🗣️ أسئلة شفهية</button>" + '<button type="button" class="btn btn-primary" id="rcTr"' + (trTop() ? "" : " disabled") + ">📝 ترجمة قطع</button></div>" +
        (count && !trTop() ? '<p class="rc-muted">قطع الترجمة لدروس المكثف ⚡ فقط.</p>' : "");
      box.innerHTML = h; bindHead();
      onClick("[data-lv]", function (b) { st.level = b.getAttribute("data-lv"); set("kz-rc-level", st.level); go(); });
      onClick("[data-n]", function (b) { var n = b.getAttribute("data-n"), m = st.sel[st.level] || (st.sel[st.level] = {}); if (m[n]) delete m[n]; else m[n] = 1; setup(); });
      onClick("[data-q]", function (b) { var q = b.getAttribute("data-q"); pick(q === "none" ? [] : q === "all" ? prev : prev.slice(-Number(q))); setup(); });
      onClick("[data-street]", function () { st.street = !st.street; set("kz-rc-street", st.street); setup(); });
      box.querySelector("#rcCards").onclick = function () { start("cards"); };
      box.querySelector("#rcAsk").onclick = function () { start("ask"); };
      box.querySelector("#rcTr").onclick = function () { startTr(); };
    }

    // ---- translation passages (Arabic paragraph -> the class says it in English) ----
    function picked() { var s = st.sel[st.level] || {}; return Object.keys(s).map(Number).filter(function (n) { return n > 100 && n <= 124; }).sort(function (a, b) { return a - b; }).map(function (n) { return n - 100; }); }
    function trTop() { var p = picked(); return p.length ? p[p.length - 1] : 0; }
    function loadTr() {
      if (window.KZ_TR) return Promise.resolve();
      var me = document.querySelector('script[src*="recap.js"]'), src = me ? me.getAttribute("src").replace("recap.js", "recap-tr.js") : "recap-tr.js";
      return KZ.loadScript(src).then(function () { if (!window.KZ_TR) throw new Error("no data"); }).catch(function (e) { var s = document.querySelector('script[data-src="' + src + '"]'); if (s) s.remove(); throw e; });
    }
    // the chosen lessons come first, then (optionally) everything before them; both shuffled
    function trDeck() {
      var sel = picked(), bank = window.KZ_TR.text[st.level] || {};
      function of(list) { var out = []; list.forEach(function (n) { (bank[n] || []).forEach(function (p) { out.push({ n: n, ar: p[0], en: p[1] }); }); }); return shuffle(out); }
      var rest = [];
      if (st.older) for (var i = 1; i < trTop(); i++) if (sel.indexOf(i) < 0) rest.push(i);
      return of(sel).concat(of(rest));
    }
    async function startTr() {
      hush(); box.innerHTML = '<p class="rc-muted">جارٍ تحميل القطع...</p>';
      try { await loadTr(); } catch (e) { KZ.toast("تعذر تحميل القطع، تأكد من الاتصال.", true); st.view = "setup"; draw(); return; }
      st.mode = "tr"; st.view = "play"; st.tr = trDeck(); st.ti = 0; st.part = 0; st.hint = false; root.scrollTop = 0; draw();
    }
    function sentences(s) { return s.match(/[^.!?؟]+[.!?؟]+["”]?\s*|[^.!?؟]+$/g) || [s]; }
    function trStep(d) {
      var n = st.ti + d; if (n < 0 || !st.tr.length) return;
      if (n >= st.tr.length) { st.tr = trDeck(); n = 0; KZ.toast("انتهت كل القطع، بدأنا جولة جديدة بترتيب آخر"); }
      hush(); st.ti = n; st.part = 0; st.hint = false; root.scrollTop = 0; tr();
    }
    function trShow(all) {
      var len = sentences(st.tr[st.ti].en).length;
      st.part = all ? (st.part >= len ? 0 : len) : (st.part >= len ? 0 : st.part + 1); tr();
    }
    function tr() {
      var p = st.tr[st.ti], g = window.KZ_TR.grammar[st.level] || {}, parts = sentences(p.en), done = st.part >= parts.length;
      var old = []; for (var i = 1; i < p.n; i++) if (g[i] && g[i] !== g[p.n] && old.indexOf(g[i]) < 0) old.push(g[i]);
      box.innerHTML = head('<button type="button" class="rc-chip" id="rcBack">← تغيير الدروس</button>' + chip("data-old", "1", "➕ قطع الدروس الأقدم", st.older)) +
        '<div class="rc-muted">' + (st.ti + 1) + " / " + st.tr.length + " · " + st.level + " · الدرس ⚡" + p.n + '</div><div class="rc-card" style="gap:16px"><div class="rc-muted" style="font-size:1.2rem">ترجم إلى الإنجليزية</div>' +
        '<div id="rcTrAr" dir="rtl" style="font-weight:800;font-size:clamp(1.5rem,3.6vw,2.4rem);line-height:2;max-width:30em">' + esc(p.ar) + "</div>" +
        (st.part ? '<hr style="width:60%;border:0;border-top:1px solid var(--line,#ddd)"><div id="rcTrEn" dir="ltr" style="font-size:clamp(1.35rem,3vw,2rem);line-height:1.8;max-width:34em">' + esc(parts.slice(0, st.part).join("")) + "</div>" : "") +
        (st.hint ? '<div class="rc-muted" id="rcTrHint" style="font-size:1.05rem"><div>قاعدة هذا الدرس: <bdi dir="ltr">' + esc(g[p.n] || "") + "</bdi></div>" + (old.length ? '<div>ومن قبله: <bdi dir="ltr">' + esc(old.join(" · ")) + "</bdi></div>" : "") + "</div>" : "") +
        '<div class="rc-chips"><button type="button" class="rc-chip" id="rcTrOne">' + (done ? "🙈 أخف الترجمة" : "👁 جملة جملة") + '</button><button type="button" class="rc-chip" id="rcTrHintB" aria-pressed="' + (st.hint ? "true" : "false") + '">💡 القواعد</button>' + (done ? '<button type="button" class="rc-chip" id="rcTrSay">🔊 اسمعها</button>' : "") + "</div></div>" +
        '<div class="rc-nav"><button type="button" class="btn btn-ghost" id="rcPrev"' + (st.ti ? "" : " disabled") + '>→ السابقة</button><button type="button" class="btn btn-ghost" id="rcFlip">' + (done ? "🙈 أخف" : "👁 الترجمة كاملة") + '</button><button type="button" class="btn btn-primary" id="rcNext">قطعة جديدة ←</button></div>';
      bindHead();
      box.querySelector("#rcBack").onclick = function () { hush(); st.view = "setup"; draw(); };
      box.querySelector("#rcPrev").onclick = function () { trStep(-1); };
      box.querySelector("#rcNext").onclick = function () { trStep(1); };
      box.querySelector("#rcFlip").onclick = function () { trShow(true); };
      box.querySelector("#rcTrOne").onclick = function () { trShow(false); };
      box.querySelector("#rcTrHintB").onclick = function () { st.hint = !st.hint; tr(); };
      var say = box.querySelector("#rcTrSay"); if (say) say.onclick = function () { hush(); KZ.speak(p.en); };
      onClick("[data-old]", function () { st.older = !st.older; set("kz-rc-older", st.older); st.tr = trDeck(); st.ti = 0; st.part = 0; tr(); });
    }

    function start(mode) {
      st.mode = mode; set("kz-rc-mode", mode); st.view = "play";
      st.deck = shuffle(selected()); st.i = 0; st.shown = false; st.qs = [];
      root.scrollTop = 0; draw();
    }
    function step(d) {
      var n = st.i + d; if (n < 0) return;
      if (n >= st.deck.length) { st.deck = shuffle(st.deck); st.qs = []; n = 0; KZ.toast("انتهت كل الكلمات، بدأنا جولة جديدة بترتيب آخر"); }
      hush(); st.i = n; st.shown = false; draw();
    }
    function reshuffle() { hush(); st.deck = shuffle(st.deck); st.qs = []; st.i = 0; st.shown = false; draw(); KZ.toast("تم الخلط 🔀"); }

    function playTools(other) {
      return '<button type="button" class="rc-chip" id="rcBack">← تغيير الدروس</button>' + other;
    }
    function bindPlay() {
      bindHead();
      box.querySelector("#rcBack").onclick = function () { hush(); st.view = "setup"; draw(); };
      box.querySelector("#rcPrev").onclick = function () { step(-1); };
      box.querySelector("#rcNext").onclick = function () { step(1); };
      box.querySelector("#rcMix").onclick = reshuffle;
      box.querySelector("#rcFlip").onclick = flip;
    }
    function nav(flipLabel) {
      return '<div class="rc-nav"><button type="button" class="btn btn-ghost" id="rcPrev"' + (st.i ? "" : " disabled") + '>→ السابق</button><button type="button" class="btn btn-ghost" id="rcFlip">' + flipLabel + '</button><button type="button" class="btn btn-primary" id="rcNext">التالي ←</button><button type="button" class="btn btn-ghost" id="rcMix">🔀 خلط</button></div>';
    }
    function counter(c) { return '<div class="rc-muted">' + (st.i + 1) + " / " + st.deck.length + " · " + st.level + " · الدرس " + lessonName(c.lesson_num) + "</div>"; }
    function flip() {
      st.shown = !st.shown; draw();
      var c = st.deck[st.i];
      if (st.mode !== "cards" || !st.sound) return;
      // same as the student's review page: the word, then the example, are heard when the answer appears
      if (st.shown && (LAY.back || []).indexOf("audio") >= 0) play(c.audio, c.english, function () { setTimeout(function () { if (st.shown && st.deck[st.i] === c && root.isConnected && c.example_en) play(c.example_audio, c.example_en); }, 400); });
      else hush();
    }

    var KB = { slang: "🗣️ عامية", idiom: "🎭 تعبير اصطلاحي", expr: "💬 تعبير شائع" };
    function badge(c) { return c.kind && KB[c.kind] ? '<span class="badge">' + KB[c.kind] + "</span>" : ""; }
    function pic(c) { return c.image ? '<img src="' + esc(MB + c.image) + '" alt="">' : ""; }
    var PART = {
      image: pic,
      arabic: function (c) { return '<div class="rc-ar">' + esc(c.arabic) + "</div>"; },
      english: function (c) { return '<div class="rc-en" dir="ltr">' + esc(c.english) + "</div>"; },
      example_en: function (c) { return c.example_en ? '<div class="rc-ex" dir="ltr">' + esc(c.example_en) + "</div>" : ""; },
      example_ar: function (c) { return c.example_ar ? '<div class="rc-ex rc-muted">' + esc(c.example_ar) + "</div>" : ""; }
    };
    function side(c, keys) { return keys.map(function (k) { return PART[k] ? PART[k](c) : ""; }).join(""); }

    function card() {
      var c = st.deck[st.i];
      var front = st.enFirst ? ["image", "english"] : LAY.front, back = LAY.back;
      box.innerHTML = head(playTools(chip("data-en", "1", "ابدأ بالإنجليزية", st.enFirst) + chip("data-snd", "1", "🔊 صوت تلقائي", st.sound) + '<button type="button" class="rc-chip" data-mode="ask">🗣️ الأسئلة</button>')) +
        counter(c) + '<div class="rc-card" id="rcFace">' + badge(c) + side(c, st.shown ? back : front) +
        (st.shown ? '<div class="rc-chips"><button type="button" class="rc-chip" id="rcSay">🔊 الكلمة</button>' + (c.example_en ? '<button type="button" class="rc-chip" id="rcSayEx">🔊 المثال</button>' : "") + "</div>" : '<div class="rc-muted">اضغط لقلب البطاقة</div>') + "</div>" + nav(st.shown ? "↩ اقلب" : "👁 اعرض الإجابة");
      bindPlay(); common();
      box.querySelector("#rcFace").addEventListener("click", function (e) { if (!e.target.closest("button")) flip(); });
      var a = box.querySelector("#rcSay"); if (a) a.onclick = function () { play(c.audio, c.english); };
      var b = box.querySelector("#rcSayEx"); if (b) b.onclick = function () { play(c.example_audio, c.example_en); };
      onClick("[data-en]", function () { st.enFirst = !st.enFirst; set("kz-rc-enfirst", st.enFirst); st.shown = false; card(); });
      onClick("[data-snd]", function () { st.sound = !st.sound; set("kz-rc-sound", st.sound); if (!st.sound) hush(); card(); });
    }
    function common() { onClick("[data-mode]", function (b) { hush(); st.mode = b.getAttribute("data-mode"); set("kz-rc-mode", st.mode); st.shown = false; st.qs = []; draw(); }); }

    // the example sentence with the word replaced by a blank; "" when the word is not found in it
    function gapOf(c) {
      var w = String(c.english || "").replace(/^(to|a|an|the)\s+/i, "").replace(/\s*\(.*?\)\s*/g, " ").trim();
      if (!w || !c.example_en) return "";
      var safe = w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      var rx = new RegExp("\\b" + safe + "(s|es|d|ed|ing)?\\b", "i");
      return rx.test(c.example_en) ? c.example_en.replace(rx, "______") : "";
    }
    // one question for one card: {key, ar (instruction), en (big text, html), help (html)}
    function make(c, key) {
      var W = '<bdi dir="ltr" style="color:var(--link,#8a6d12)">' + esc(c.english) + "</bdi>";
      var meaning = '<div class="rc-ar" style="font-size:1.7rem">' + esc(c.arabic) + "</div>", ex = PART.example_en(c) + PART.example_ar(c);
      function L(t) { return '<div dir="ltr">' + t + "</div>"; }
      if (key === "sentence") return { ar: "كوّن جملة بهذه الكلمة", en: L("Make a sentence with " + W + "."), help: meaning + ex };
      if (key === "question") return { ar: "كوّن سؤالاً بهذه الكلمة", en: L("Make a question with " + W + "."), help: meaning + L("Do you …? · Is it …? · Where / When / Why …?") + ex };
      if (key === "negative") return { ar: "كوّن جملة منفية", en: L("Make a negative sentence with " + W + "."), help: meaning + L("don't / doesn't / didn't / isn't / can't …") };
      if (key === "mate") return { ar: "اسأل زميلك سؤالاً بها، وزميلك يجيب", en: L("Ask a classmate a question with " + W + "."), help: meaning + ex };
      if (key === "explain") return { ar: "اشرح معناها بالإنجليزية بكلماتك", en: L("Explain " + W + " in simple English."), help: meaning + L("It is something that … · It means … · We use it when …") + ex };
      if (key === "meaning") return { ar: "ما معناها بالعربية؟", en: L("What does " + W + " mean?"), help: meaning + ex };
      if (key === "ar2en") return c.arabic ? { ar: "قلها بالإنجليزية", en: '<div class="rc-ar">' + esc(c.arabic) + "</div>", help: PART.english(c) + ex } : null;
      if (key === "sen2ar") return c.example_en && c.example_ar ? { ar: "ترجم الجملة إلى العربية", en: L(esc(c.example_en)), help: PART.example_ar(c) + meaning } : null;
      if (key === "sen2en") return c.example_en && c.example_ar ? { ar: "ترجم الجملة إلى الإنجليزية", en: "<div>" + esc(c.example_ar) + "</div>", help: PART.example_en(c) + PART.english(c) } : null;
      if (key === "gap") { var g = gapOf(c); return g ? { ar: "أكمل الفراغ", en: L(esc(g)), help: PART.english(c) + meaning } : null; }
      if (key === "tense") {
        var fs = FORMS.filter(function (f) { return st.forms.indexOf(f[0]) >= 0; });
        if (!fs.length) return null;
        var f = fs[Math.floor(Math.random() * fs.length)];
        return { ar: "استخدمها بصيغة: " + f[3], en: L("Use " + W + " in <u>" + esc(f[2]) + "</u>."), help: L(esc(f[4])) + meaning };
      }
      return null;
    }
    function questionFor(i) {
      if (st.qs[i]) return st.qs[i];
      var c = st.deck[i], last = i > 0 && st.qs[i - 1] ? st.qs[i - 1].key : "";
      var order = shuffle(st.types).sort(function (a, b) { return (a === last ? 1 : 0) - (b === last ? 1 : 0); });
      var q = null, key = "";
      for (var k = 0; k < order.length && !q; k++) { key = order[k]; q = make(c, key); }
      if (!q) { key = "sentence"; q = make(c, key); }
      q.key = key; st.qs[i] = q; return q;
    }

    function ask() {
      var c = st.deck[st.i], q = questionFor(st.i);
      var li = LEVELS.indexOf(st.level);
      box.innerHTML = head(playTools('<button type="button" class="rc-chip" data-mode="cards">🃏 البطاقات</button>')) +
        counter(c) + '<div class="rc-card">' + badge(c) + '<div class="rc-muted" style="font-size:1.25rem">' + esc(q.ar) + '</div><div class="rc-q">' + q.en + "</div>" +
        (st.shown ? '<hr style="width:60%;border:0;border-top:1px solid var(--line,#ddd)">' + q.help + pic(c) : "") +
        '<div class="rc-chips"><button type="button" class="rc-chip" id="rcSay">🔊 الكلمة</button><button type="button" class="rc-chip" id="rcOther">🎲 سؤال آخر لنفس الكلمة</button></div></div>' +
        nav(st.shown ? "🙈 أخف المساعدة" : "💡 المساعدة / الإجابة") +
        '<details id="rcOpt" style="margin-top:16px"' + (st.optOpen ? " open" : "") + '><summary style="cursor:pointer;font-weight:700">⚙️ أنواع الأسئلة والأزمنة</summary><p class="rc-muted" style="margin:8px 0 6px">أنواع الأسئلة:</p><div class="rc-chips">' +
        TYPES.map(function (t) { return chip("data-ty", t[0], t[1], st.types.indexOf(t[0]) >= 0); }).join("") +
        '</div><p class="rc-muted" style="margin:10px 0 6px">الأزمنة والصيغ (المحدد مبدئياً ما يناسب ' + st.level + "):</p><div class=\"rc-chips\">" +
        FORMS.map(function (f) { return chip("data-fm", f[0], f[3] + ' <bdi dir="ltr" class="rc-muted">' + esc(f[2].replace(/^the /, "")) + "</bdi>" + (f[1] > li ? " ↑" : ""), st.forms.indexOf(f[0]) >= 0); }).join("") + "</div></details>";
      bindPlay(); common();
      box.querySelector("#rcSay").onclick = function () { play(c.audio, c.english); };
      box.querySelector("#rcOther").onclick = function () { var old = q.key; st.qs[st.i] = null; var others = st.types.filter(function (t) { return t !== old; }), n = null, key = old; shuffle(others).some(function (t) { n = make(c, t); if (n) key = t; return !!n; }); if (!n) n = make(c, old) || make(c, "sentence"); n.key = key; st.qs[st.i] = n; st.shown = false; ask(); };
      box.querySelector("#rcOpt").addEventListener("toggle", function () { st.optOpen = this.open; });
      function toggle(list, v) { var i = list.indexOf(v); if (i >= 0) list.splice(i, 1); else list.push(v); }
      onClick("[data-ty]", function (b) { toggle(st.types, b.getAttribute("data-ty")); set("kz-rc-types", st.types); st.qs = []; ask(); });
      onClick("[data-fm]", function (b) { toggle(st.forms, b.getAttribute("data-fm")); set("kz-rc-forms-" + st.level, st.forms); st.qs = []; ask(); });
    }

    function onKey(e) {
      if (!root.isConnected) return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || "")) return;
      if (e.key === "Escape") { e.preventDefault(); close(); return; }
      if (st.view !== "play") return;
      if (st.mode === "tr") {
        if (e.key === "ArrowLeft" || e.key === "PageDown") { e.preventDefault(); e.stopPropagation(); trStep(1); }
        else if (e.key === "ArrowRight" || e.key === "PageUp") { e.preventDefault(); e.stopPropagation(); trStep(-1); }
        else if (e.key === " " || e.key === "Enter") { e.preventDefault(); e.stopPropagation(); trShow(false); }
        return;
      }
      if (e.key === "ArrowLeft" || e.key === "PageDown") { e.preventDefault(); e.stopPropagation(); step(1); }
      else if (e.key === "ArrowRight" || e.key === "PageUp") { e.preventDefault(); e.stopPropagation(); step(-1); }
      else if (e.key === " " || e.key === "Enter") { e.preventDefault(); e.stopPropagation(); flip(); }
    }
    document.addEventListener("keydown", onKey, true);
    go();
  };
})();
