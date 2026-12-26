// Speaking Lab: the simple two-person conversation. The teacher shares this screen in Zoom.
window.KZ_DUO = function (host) {
  "use strict";
  var sb = KZ.sb, esc = KZ.esc, D = window.KZ_DUO_DATA, LV = ["A1", "A2", "B1", "B2", "C1"];
  var BAND = { A1: "a", A2: "a", B1: "b", B2: "b", C1: "c" };
  var O = { level: "A2", topic: "me", secs: 45, follow: true, auto: true, a: "", b: "", own: "" };
  try { var sv = JSON.parse(localStorage.getItem("kz-duo") || "{}"); for (var k in sv) if (k in O && k !== "a" && k !== "b") O[k] = sv[k]; } catch (e) {}
  var students = [], R = null, timer = null, autoT = null, ac = null;

  if (!document.getElementById("kzDuoCss")) {
    var st = document.createElement("style"); st.id = "kzDuoCss";
    st.textContent = [
      ".du-how{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:0 0 12px}@media(max-width:700px){.du-how{grid-template-columns:1fr}}",
      ".du-how div{border:2px dashed #D4AF37;border-radius:14px;padding:10px;line-height:1.7}",
      ".du-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}",
      ".du-chip{border:2px solid var(--line,#ccc);background:transparent;color:inherit;border-radius:12px;padding:8px 14px;font:700 1rem inherit;cursor:pointer}",
      ".du-chip.on{background:#0B1F44;border-color:#D4AF37;color:#D4AF37}",
      ".du-topics{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:8px}",
      ".du-topics .du-chip{display:flex;flex-direction:column;align-items:center;gap:2px;padding:10px 6px}.du-topics b{font-size:1.7rem}",
      ".du-go{width:100%;font-size:1.3rem;padding:14px;margin-top:14px}",
      ".du-stage{position:relative;display:flex;flex-direction:column;gap:12px;background:radial-gradient(circle at 50% 0,#173672,#0B1F44 65%);color:#F8F4E9;border:2px solid #D4AF37;border-radius:18px;padding:14px;min-height:calc(100dvh - 220px);text-align:center}",
      ".du-stage.full{position:fixed;inset:0;z-index:100010;border-radius:0;border:0;overflow:auto;min-height:0}",
      ".du-players{display:grid;grid-template-columns:1fr auto 1fr;gap:10px;align-items:stretch}",
      ".du-p{border:2px solid #ffffff33;border-radius:16px;padding:8px;opacity:.6}.du-p b{display:block;font-size:clamp(1.1rem,3vw,2rem)}",
      ".du-p.go{opacity:1;background:#D4AF37;border-color:#fff;color:#0B1F44;transform:scale(1.03)}.du-p.ask{opacity:1;border-color:#D4AF37}",
      ".du-clock{align-self:center;width:clamp(76px,12vw,130px);aspect-ratio:1;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:clamp(1.6rem,4vw,2.8rem);direction:ltr}",
      ".du-say{font-size:clamp(1.05rem,2.2vw,1.5rem);font-weight:800;color:#FFE08A}",
      ".du-q{direction:ltr;unicode-bidi:isolate;font-size:clamp(1.5rem,4.4vw,3.2rem);font-weight:800;line-height:1.35;background:#fff;color:#0B1F44;border-radius:18px;padding:16px}",
      ".du-tr{opacity:.85;font-size:1.1rem}",
      ".du-tiles{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;direction:ltr}.du-tiles span{background:#ffffff1f;border-radius:10px;padding:4px 10px;font-weight:700}",
      ".du-keys{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:auto}.du-keys button{border:0;border-radius:12px;padding:10px 14px;font:800 1rem inherit;background:#22407c;color:#fff;cursor:pointer}.du-keys button.main{background:#D4AF37;color:#0B1F44;font-size:1.15rem}",
      ".du-over{position:absolute;inset:0;background:#040b1cf2;border-radius:16px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:16px;z-index:3}.du-over h2{color:#fff;font-size:clamp(1.8rem,6vw,3.6rem);margin:0}.du-over p{font-size:clamp(1.2rem,3.5vw,2.2rem);margin:0;color:#FFE08A;font-weight:800}"
    ].join("");
    document.head.appendChild(st);
  }

  function save() { try { localStorage.setItem("kz-duo", JSON.stringify(O)); } catch (e) {} }
  function beep(list) { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === "suspended") ac.resume(); list.forEach(function (f, i) { var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * 0.18; o.frequency.value = f; g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.17); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + 0.18); }); } catch (e) {} }
  function stop() { clearInterval(timer); clearTimeout(autoT); timer = autoT = null; }
  function short(n) { var p = String(n || "").trim().split(/\s+/); return /^\d+$/.test(p[0]) ? String(n) : p.slice(0, 2).join(" "); }
  function topicObj() {
    if (O.topic === "own") return { id: "own", ic: "✍️", ar: "أسئلتي", w: "", own: O.own.split("\n").map(function (x) { return x.trim(); }).filter(Boolean) };
    return D.topics.filter(function (t) { return t.id === O.topic; })[0] || D.topics[0];
  }
  function questions() { var t = topicObj(); return t.own || t[BAND[O.level]]; }

  // ---------- 1) setup: everything on one page ----------
  function setup() {
    stop(); R = null;
    var names = students.filter(function (p) { return p.level === O.level || (p.completed_levels || []).indexOf(O.level) >= 0; }).map(function (p) { return short(p.full_name); });
    host.innerHTML = '<h1 style="margin:0 0 8px">👥 محادثة بين اثنين</h1>' +
      '<div class="du-how"><div><b>١. جهّز</b><br>اختر المستوى والموضوع واكتب اسمي الطالبين، ثم «ابدأ».</div><div><b>٢. شارك شاشتك</b><br>في Zoom اضغط Share Screen، وشارك هذه الصفحة، واضغط «⛶ ملء الشاشة».</div><div><b>٣. اتركها تدير</b><br>الأول يسأل، والثاني يجيب قبل انتهاء الوقت، ثم يتبادلان.</div></div>' +
      '<div class="tile"><p><b>المستوى</b></p><div class="du-row">' + LV.map(function (l) { return '<button type="button" class="du-chip' + (l === O.level ? " on" : "") + '" data-lv="' + l + '">' + l + "</button>"; }).join("") + "</div>" +
      '<p style="margin-top:14px"><b>الموضوع</b> <button type="button" class="du-chip" id="duRand">🎲 اختر لي</button></p><div class="du-topics">' + D.topics.map(function (t) { return '<button type="button" class="du-chip' + (t.id === O.topic ? " on" : "") + '" data-tp="' + t.id + '"><b>' + t.ic + "</b>" + esc(t.ar) + "</button>"; }).join("") + '<button type="button" class="du-chip' + (O.topic === "own" ? " on" : "") + '" data-tp="own"><b>✍️</b>أسئلتي أنا</button></div>' +
      '<textarea id="duOwn" rows="4" dir="ltr" placeholder="اكتب كل سؤال في سطر" style="width:100%;margin-top:8px"' + (O.topic === "own" ? "" : " hidden") + ">" + esc(O.own) + "</textarea>" +
      '<p style="margin-top:14px"><b>الطالبان</b> <button type="button" class="du-chip" id="duPick">🎲 اثنان عشوائياً</button></p><div class="du-row"><input id="duA" list="duNames" placeholder="اسم الطالب الأول" value="' + esc(O.a) + '" style="flex:1;min-width:180px"><input id="duB" list="duNames" placeholder="اسم الطالب الثاني" value="' + esc(O.b) + '" style="flex:1;min-width:180px"><datalist id="duNames">' + names.map(function (n) { return '<option value="' + esc(n) + '">'; }).join("") + "</datalist></div>" +
      '<p style="margin-top:14px"><b>وقت الجواب</b></p><div class="du-row">' + [30, 45, 60, 90].map(function (s) { return '<button type="button" class="du-chip' + (s === O.secs ? " on" : "") + '" data-sec="' + s + '">' + s + " ثانية</button>"; }).join("") + "</div>" +
      '<label style="display:flex;gap:8px;align-items:center;margin-top:10px"><input type="checkbox" id="duF" style="width:auto;min-height:0"' + (O.follow ? " checked" : "") + '> بعد كل جواب: سؤال متابعة (مثل Why?)</label>' +
      '<label style="display:flex;gap:8px;align-items:center;margin-top:6px"><input type="checkbox" id="duAu" style="width:auto;min-height:0"' + (O.auto ? " checked" : "") + '> ينتقل وحده بعد انتهاء الوقت</label>' +
      '<button type="button" class="btn btn-primary du-go" id="duGo">▶ ابدأ المحادثة</button></div>';
    var $ = function (i) { return document.getElementById(i); };
    function keep() { O.a = $("duA").value.trim(); O.b = $("duB").value.trim(); O.own = $("duOwn").value; O.follow = $("duF").checked; O.auto = $("duAu").checked; save(); }
    function redraw() { var y = window.scrollY; setup(); window.scrollTo(0, y); }
    host.querySelectorAll("[data-lv]").forEach(function (b) { b.onclick = function () { keep(); O.level = b.getAttribute("data-lv"); redraw(); }; });
    host.querySelectorAll("[data-tp]").forEach(function (b) { b.onclick = function () { keep(); O.topic = b.getAttribute("data-tp"); redraw(); }; });
    host.querySelectorAll("[data-sec]").forEach(function (b) { b.onclick = function () { keep(); O.secs = Number(b.getAttribute("data-sec")); redraw(); }; });
    $("duRand").onclick = function () { keep(); var l = D.topics.filter(function (t) { return t.id !== O.topic; }); O.topic = l[Math.floor(Math.random() * l.length)].id; redraw(); };
    $("duPick").onclick = function () { if (names.length < 2) { KZ.toast("لا يوجد طالبان في هذا المستوى. اكتب الاسمين.", true); return; } var l = names.slice().sort(function () { return Math.random() - 0.5; }); $("duA").value = l[0]; $("duB").value = l[1]; keep(); };
    $("duGo").onclick = function () {
      keep();
      if (!questions().length) { KZ.toast("اكتب سؤالاً واحداً على الأقل.", true); return; }
      R = { q: 0, phase: "q", left: O.secs, paused: false, total: questions().length, a: O.a || "الطالب الأول", b: O.b || "الطالب الثاني" };
      beep([520, 660]); run();
    };
  }

  // ---------- 2) the conversation ----------
  function who() { var asker = R.q % 2 === 0 ? R.a : R.b; return { asker: asker, answerer: asker === R.a ? R.b : R.a }; }
  function length() { return R.phase === "q" ? O.secs : Math.max(20, Math.round(O.secs * 0.6)); }
  function clockDraw() {
    var c = document.getElementById("duClock"); if (!c) return;
    var p = Math.max(0, R.left / length()) * 100, col = R.left <= 10 ? "#ff5a5a" : "#D4AF37";
    c.style.background = "radial-gradient(#0B1F44 62%,transparent 63%),conic-gradient(" + col + " " + p + "%,#ffffff22 0)";
    c.textContent = R.left;
  }
  function tickStart() {
    clearInterval(timer);
    timer = setInterval(function () {
      if (!document.getElementById("duClock")) { stop(); return; }
      if (R.paused) return;
      R.left--; clockDraw();
      if (R.left > 0 && R.left <= 5) beep([880]);
      if (R.left <= 0) timeUp();
    }, 1000);
  }
  function run() {
    stop();
    var w = who(), t = topicObj(), band = BAND[O.level], raw = String(questions()[R.q]).split("|"), full = document.querySelector(".du-stage.full") ? " full" : "";
    var isF = R.phase === "f";
    var fu = D.follow[band].map(function (x) { return x.split("|")[0]; });
    var words = String(t.w || "").split("|").filter(Boolean).map(function (x) { var p = x.split("="); return "<span>" + esc(p[0]) + (band === "a" ? " · " + esc(p[1]) : "") + "</span>"; }).join("");
    host.innerHTML = '<div class="du-stage' + full + '"><div style="font-weight:800">' + t.ic + " " + esc(t.ar) + " · " + O.level + " · السؤال " + (R.q + 1) + " من " + R.total + "</div>" +
      '<div class="du-players"><div class="du-p ' + (w.answerer === R.a ? "go" : "ask") + '"><b>' + esc(R.a) + "</b>" + (w.answerer === R.a ? "🗣️ يجيب" : "❓ يسأل") + '</div><div class="du-clock" id="duClock"></div><div class="du-p ' + (w.answerer === R.b ? "go" : "ask") + '"><b>' + esc(R.b) + "</b>" + (w.answerer === R.b ? "🗣️ يجيب" : "❓ يسأل") + "</div></div>" +
      '<div class="du-say">' + (isF ? esc(w.asker) + "، اسأل " + esc(w.answerer) + " سؤال متابعة (اختر واحداً):" : esc(w.asker) + "، اقرأ السؤال لـ " + esc(w.answerer) + ":") + "</div>" +
      '<div class="du-q">' + (isF ? fu.map(esc).join("<br>") : esc(raw[0])) + "</div>" +
      (!isF && raw[1] ? '<div class="du-tr">' + esc(raw[1]) + "</div>" : "") +
      '<div><div class="du-say" style="font-size:1rem">' + esc(w.answerer) + "، ابدأ جوابك بواحدة من هذه:</div><div class=\"du-tiles\">" + D.starters[O.level].map(function (s) { return "<span>" + esc(s) + "</span>"; }).join("") + "</div></div>" +
      (words ? '<div class="du-tiles">' + words + "</div>" : "") +
      '<div class="du-keys"><button type="button" class="main" data-k="next">⏭ التالي</button><button type="button" data-k="pause">' + (R.paused ? "▶ استمر" : "⏸ إيقاف") + '</button><button type="button" data-k="more">+15 ثانية</button><button type="button" data-k="say">🔊 انطق السؤال</button><button type="button" data-k="full">⛶ ملء الشاشة</button><button type="button" data-k="exit">✖ خروج</button></div></div>';
    clockDraw(); tickStart();
    host.querySelector(".du-keys").onclick = function (e) {
      var b = e.target.closest("[data-k]"); if (!b) return; var k = b.getAttribute("data-k");
      if (k === "next") advance();
      else if (k === "pause") { R.paused = !R.paused; b.textContent = R.paused ? "▶ استمر" : "⏸ إيقاف"; }
      else if (k === "more") { R.left += 15; clockDraw(); }
      else if (k === "say") KZ.speak && KZ.speak(isF ? fu[0] : raw[0]);
      else if (k === "full") host.querySelector(".du-stage").classList.toggle("full");
      else if (k === "exit") setup();
    };
  }
  function nextState() {
    if (R.phase === "q" && O.follow) return { q: R.q, phase: "f" };
    if (R.q + 1 >= R.total) return null;
    return { q: R.q + 1, phase: "q" };
  }
  function timeUp() {
    stop();
    var w = who(), n = nextState(), stage = host.querySelector(".du-stage"); if (!stage) return;
    beep([660, 440, 330]);
    var msg = !n ? "انتهت الأسئلة 👏" : n.phase === "f" ? w.asker + "، دورك: اسأله سؤال متابعة" : "الآن دورك يا " + w.asker + " تجيب";
    var o = document.createElement("div"); o.className = "du-over";
    o.innerHTML = "<h2>⏰ انتهى وقتك يا " + esc(w.answerer) + "</h2><p>" + esc(msg) + '</p><div class="du-keys" style="margin:0"><button type="button" class="main">' + (n ? "▶ يلا" : "إنهاء") + '</button><button type="button">+15 ثانية له</button></div>';
    stage.appendChild(o);
    var bs = o.querySelectorAll("button");
    bs[0].onclick = advance;
    bs[1].onclick = function () { clearTimeout(autoT); o.remove(); R.left = 15; clockDraw(); tickStart(); };
    if (O.auto && n) autoT = setTimeout(function () { if (o.isConnected) advance(); }, 5000);
  }
  function advance() {
    stop();
    var n = nextState(), full = document.querySelector(".du-stage.full");
    if (!n) return end(!!full);
    R.q = n.q; R.phase = n.phase; R.paused = false; R.left = length();
    beep([520, 660]); run();
  }
  function end(full) {
    beep([523, 659, 784]);
    host.innerHTML = '<div class="du-stage' + (full ? " full" : "") + '" style="justify-content:center"><div style="font-size:4rem">🎉</div><h2 style="color:#fff;font-size:2.2rem;margin:0">أحسنتم يا ' + esc(R.a) + " و " + esc(R.b) + "!</h2><div>" + R.total + ' أسئلة كاملة</div><div class="du-keys" style="margin:0"><button type="button" class="main" data-k="pair">👥 طالبان آخران</button><button type="button" data-k="topic">📚 موضوع آخر</button></div></div>';
    host.querySelector(".du-keys").onclick = function (e) { var b = e.target.closest("[data-k]"); if (!b) return; if (b.getAttribute("data-k") === "pair") { O.a = O.b = ""; } setup(); };
  }

  setup();
  sb.from("profiles").select("full_name,level,completed_levels").eq("role", "student").eq("status", "active").order("full_name").limit(2000).then(function (r) { students = r.data || []; if (!R && host.querySelector("#duNames")) { var a = document.getElementById("duA").value, b = document.getElementById("duB").value; O.a = a; O.b = b; setup(); } });
  return { stop: stop };
};
