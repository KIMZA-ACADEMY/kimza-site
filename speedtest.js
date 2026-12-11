/* KIMZA: internet check for live classes (Zoom / Google Meet). Plain ES5 + XHR so it runs on old phones.
   Measures: latency, jitter, download, upload (Cloudflare speed endpoints, CORS-enabled; falls back to our own site for download). */
(function () {
  var AR = (window.KIMZA_LANG ? window.KIMZA_LANG() : "ar") !== "en";
  function $(id) { return document.getElementById(id); }
  var X = {
    ar: {
      start: "ابدأ الفحص", again: "أعد الفحص", running: "جارٍ الفحص... لا تغلق الصفحة",
      s_ping: "فحص زمن الاستجابة...", s_down: "فحص سرعة التنزيل...", s_up: "فحص سرعة الرفع...",
      ping: "زمن الاستجابة", jitter: "تذبذب الاتصال", down: "سرعة التنزيل", up: "سرعة الرفع", ms: "ملّي ثانية", mbps: "ميغابت/ث", na: "غير متاح",
      v_great: "ممتاز ✅ اتصالك يفتح مكالمة الفيديو (Zoom وGoogle Meet) بسهولة، حتى مع تشغيل كاميرتك والمايك.",
      v_good: "مناسب 👍 اتصالك يكفي لحضور الحصة براحة (الكاميرا مغلقة والمايك يعمل). أغلق التحميلات والتطبيقات الأخرى أثناء الحصة.",
      v_limited: "الحد الأدنى ⚠️ اتصالك يكفي بالكاد لفتح المكالمة. ستحضر، لكن قد يتقطّع الفيديو أحياناً، فأغلق الكاميرا وكل ما يستهلك الإنترنت.",
      v_bad: "أقل من الحد الأدنى ❌ اتصالك الحالي لا يكفي لفتح مكالمة فيديو. جرّب شبكة أخرى أو اقترب من الراوتر أو أعد الفحص في وقت الحصة.",
      note_up: "لم نتمكن من فحص الرفع (قد تكون الشبكة تمنع الخدمة)، والنتيجة مبنية على التنزيل وزمن الاستجابة.",
      note_fb: "تعذّر الوصول لخادم الفحص الخارجي، فاستخدمنا خادم أكاديميتنا (نتيجة تقريبية).",
      tips: "نصائح قبل الحصة", t1: "اجلس قريباً من الراوتر، وأغلق التحميلات والتطبيقات الثقيلة.", t2: "اجعل الجهاز موصولاً بالشاحن، وأغلق التبويبات الأخرى.",
      t3: "إن كان الإنترنت ضعيفاً: أوقف الكاميرا وأبقِ الصوت فقط، وهذا يكفي للتعلم.", t4: "أعد الفحص في وقت الحصة نفسه، فالسرعة تتغير حسب الازدحام.",
      need: "الحد الأدنى لفتح مكالمة فيديو (وكاميرتك مغلقة): تنزيل 0.5 ميغابت/ث، ورفع 0.1، وزمن استجابة أقل من 900 ملّي ثانية (أضعف اتصال يفتح مكالمة بأقل جودة). المريح: تنزيل 1.5 فأكثر ورفع 0.4 فأكثر.",
      data: "يستهلك الفحص نحو 10 إلى 30 ميغابايت من باقتك."
    },
    en: {
      start: "Start the test", again: "Test again", running: "Testing... keep this page open",
      s_ping: "Checking latency...", s_down: "Checking download speed...", s_up: "Checking upload speed...",
      ping: "Latency", jitter: "Jitter", down: "Download", up: "Upload", ms: "ms", mbps: "Mbps", na: "n/a",
      v_great: "Excellent ✅ Your connection opens a video call (Zoom, Google Meet) easily, even with your camera on.",
      v_good: "Suitable 👍 Your connection is enough to attend comfortably (camera off, mic on). Close other downloads and apps during class.",
      v_limited: "Bare minimum ⚠️ Your connection barely opens the call. You can attend but video may freeze; keep the camera off and close anything that uses data.",
      v_bad: "Below the minimum ❌ This connection is not enough to open a video call. Try another network, move closer to the router, or test again at class time.",
      note_up: "We could not test upload (your network may block the service); the result uses download and latency.",
      note_fb: "The external test server was unreachable, so we used our own server (approximate result).",
      tips: "Tips before class", t1: "Sit close to the router and close heavy downloads and apps.", t2: "Plug the device in and close other tabs.",
      t3: "If the connection is weak: turn the camera off and keep audio only, that is enough to learn.", t4: "Test again at class time; speed changes with congestion.",
      need: "Minimum to open a video call (camera off): 0.5 Mbps download, 0.1 upload, latency under 900 ms (the weakest line that opens a call at the lowest quality). Comfortable: 1.5+ download and 0.4+ upload.",
      data: "The test uses about 10 to 30 MB of your data."
    }
  };
  var L = AR ? X.ar : X.en;
  var CF = "https://speed.cloudflare.com/";
  var usedFallback = false;

  function now() { return (window.performance && performance.now) ? performance.now() : new Date().getTime(); }
  function median(a) { var b = a.slice().sort(function (x, y) { return x - y; }); return b[Math.floor(b.length / 2)]; }

  // latency: small requests, take the median; jitter = mean difference between neighbours
  function ping(url, n, done) {
    var t = [], i = 0, failed = 0;
    (function one() {
      if (i >= n) { if (t.length < 3) return done(null); var j = 0; for (var k = 1; k < t.length; k++) j += Math.abs(t[k] - t[k - 1]); return done({ ms: median(t), jitter: j / (t.length - 1) }); }
      var x = new XMLHttpRequest(), s = now(); i++;
      x.open("GET", url + (url.indexOf("?") > 0 ? "&" : "?") + "r=" + Math.random(), true);
      x.onload = function () { t.push(now() - s); one(); };
      x.onerror = function () { failed++; if (failed > 2) return done(null); one(); };
      x.timeout = 4000; x.ontimeout = x.onerror; x.send();
    })();
  }

  // download: parallel streams for a fixed time; bytes counted from progress events, first second ignored (ramp-up)
  function download(urls, secs, done, onTick) {
    var loaded = [], xs = [], t0 = now(), mark = null, finished = false, gotAny = false;
    function total() { var s = 0; for (var i = 0; i < loaded.length; i++) s += loaded[i]; return s; }
    function end() {
      if (finished) return; finished = true; clearInterval(tm);
      for (var i = 0; i < xs.length; i++) try { xs[i].abort(); } catch (e) {}
      if (!mark || !gotAny) return done(null);
      var el = (now() - mark.t) / 1000; if (el <= 0.5) return done(null);
      done((total() - mark.b) * 8 / el / 1e6);
    }
    for (var i = 0; i < urls.length; i++) (function (i) {
      loaded[i] = 0; var x = new XMLHttpRequest(); xs.push(x);
      x.open("GET", urls[i] + (urls[i].indexOf("?") > 0 ? "&" : "?") + "r=" + Math.random(), true);
      x.onprogress = function (e) { loaded[i] = e.loaded; gotAny = true; };
      x.onerror = function () { if (!gotAny) { gotAny = false; end(); } };
      x.send();
    })(i);
    var tm = setInterval(function () {
      var el = (now() - t0) / 1000;
      if (!mark && el >= 1.2 && gotAny) mark = { t: now(), b: total() };
      if (mark && onTick) onTick((total() - mark.b) * 8 / Math.max(0.3, (now() - mark.t) / 1000) / 1e6);
      if (el >= secs || total() > 60e6) end();
    }, 200);
  }

  // upload: parallel POST of blobs for a fixed time
  function upload(url, secs, done, onTick) {
    var big;
    try { big = new Blob([new Uint8Array(6e6)]); } catch (e) { return done(null); }
    var xs = [], sent = [0, 0], t0 = now(), mark = null, finished = false, gotAny = false;
    function total() { return sent[0] + sent[1]; }
    function end() {
      if (finished) return; finished = true; clearInterval(tm);
      for (var i = 0; i < xs.length; i++) try { xs[i].abort(); } catch (e) {}
      if (!mark || !gotAny) return done(null);
      var el = (now() - mark.t) / 1000; if (el <= 0.5) return done(null);
      done((total() - mark.b) * 8 / el / 1e6);
    }
    for (var i = 0; i < 2; i++) (function (i) {
      var x = new XMLHttpRequest(); xs.push(x);
      x.open("POST", url, true);
      x.upload.onprogress = function (e) { sent[i] = e.loaded; gotAny = true; };
      x.onerror = function () { if (!gotAny) end(); };
      try { x.send(big); } catch (e) { end(); }
    })(i);
    var tm = setInterval(function () {
      var el = (now() - t0) / 1000;
      if (!mark && el >= 1.2 && gotAny) mark = { t: now(), b: total() };
      if (mark && onTick) onTick((total() - mark.b) * 8 / Math.max(0.3, (now() - mark.t) / 1000) / 1e6);
      if (el >= secs) end();
    }, 200);
  }

  // Minimum to JOIN a Zoom / Meet class with the student's camera OFF: receive the teacher's video (~1 Mbps) and send audio only (~0.1 Mbps).
  function verdict(r) {
    var d = r.down, u = r.up, p = r.ping, j = r.jitter, lvl;
    if (d == null) return "bad";
    var upOk = u == null ? 0.5 : u; // upload unknown: assume enough for audio
    if (d >= 3 && upOk >= 1.2 && p < 500) lvl = 3;        // camera on is fine too
    else if (d >= 1.5 && upOk >= 0.4 && p < 700) lvl = 2; // comfortable class, camera off
    else if (d >= 0.5 && upOk >= 0.1 && p < 900) lvl = 1; // bare minimum: the weakest line that still opens a call at the lowest quality
    else lvl = 0;
    if (lvl > 1 && j > 300) lvl = 1;
    return ["bad", "limited", "good", "great"][lvl];
  }
  function fmt(v, d) { return v == null ? L.na : (Math.round(v * Math.pow(10, d)) / Math.pow(10, d)).toString(); }
  function tile(id, label, val, unit) { $(id).innerHTML = '<span class="st-l">' + label + '</span><b>' + val + '</b><span class="st-u">' + (val === L.na ? "" : unit) + "</span>"; }

  function run() {
    var btn = $("stGo"), res = $("stRes"), st = $("stStatus"), r = { ping: null, jitter: null, down: null, up: null };
    btn.disabled = true; btn.textContent = L.running; res.hidden = true; $("stV").hidden = true; $("stNote").textContent = "";
    ["stP", "stJ", "stD", "stU"].forEach(function (i) { $(i).innerHTML = ""; });
    res.hidden = false;
    st.textContent = L.s_ping;
    ping(CF + "__down?bytes=0", 8, function (p) {
      function afterPing(p2) {
        if (p2) { r.ping = p2.ms; r.jitter = p2.jitter; tile("stP", L.ping, fmt(r.ping, 0), L.ms); tile("stJ", L.jitter, fmt(r.jitter, 0), L.ms); }
        st.textContent = L.s_down;
        var cfUrls = [CF + "__down?bytes=25000000", CF + "__down?bytes=25000000", CF + "__down?bytes=25000000"];
        function gotDown(d) {
          if (d == null && !usedFallback) { // external server unreachable: use our own files
            usedFallback = true; $("stNote").textContent = L.note_fb;
            var sl = document.querySelector('script[src*="supabase-lib"]'), own = sl ? sl.src : "supabase-lib.js"; // ~110 KB, repeated downloads
            return download([own, own, own, own], 6, gotDown2, function (v) { tile("stD", L.down, fmt(v, 1), L.mbps); });
          }
          gotDown2(d);
        }
        function gotDown2(d) {
          r.down = d; tile("stD", L.down, fmt(d, 1), L.mbps);
          st.textContent = L.s_up;
          if (usedFallback) return finish();
          upload(CF + "__up", 5, function (u) {
            r.up = u; tile("stU", L.up, fmt(u, 1), L.mbps);
            if (u == null) $("stNote").textContent = L.note_up;
            finish();
          }, function (v) { tile("stU", L.up, fmt(v, 1), L.mbps); });
        }
        download(cfUrls, 6, gotDown, function (v) { tile("stD", L.down, fmt(v, 1), L.mbps); });
      }
      if (p) return afterPing(p);
      var cj = document.querySelector('script[src*="config.js"]'); ping(cj ? cj.src : "config.js", 8, afterPing); // own server as a fallback for latency
    });
    function finish() {
      var v = verdict(r), box = $("stV");
      box.className = "st-v st-" + v; box.textContent = L["v_" + v]; box.hidden = false;
      st.textContent = ""; btn.disabled = false; btn.textContent = L.again;
      var gate = $("stNext"); if (gate) gate.hidden = false;
    }
  }
  function init() {
    if (!$("stGo")) return;
    $("stGo").textContent = L.start; $("stGo").onclick = run;
    $("stNeed").textContent = L.need; $("stData").textContent = L.data;
    $("stTipsH").textContent = L.tips; $("stTips").innerHTML = "<li>" + L.t1 + "</li><li>" + L.t2 + "</li><li>" + L.t3 + "</li><li>" + L.t4 + "</li>";
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
