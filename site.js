/* KIMZA Academy: theme, language and menu. Works with i18n.js (window.I18N). */
(function () {
  var root = document.documentElement;
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  // Theme: saved choice, otherwise the device setting
  function applyTheme(t) {
    root.setAttribute("data-theme", t);
    var b = document.getElementById("themeBtn");
    if (b) b.textContent = t === "dark" ? "☀" : "☾";
  }
  var theme = get("kimza-theme") || (window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  applyTheme(theme);

  // Language: saved choice, default Arabic
  function applyLang(l) {
    var dict = (window.I18N && window.I18N[l]) || {};
    root.setAttribute("lang", l);
    root.setAttribute("dir", l === "ar" ? "rtl" : "ltr");
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var v = dict[el.getAttribute("data-i18n")];
      if (v !== undefined) el.innerHTML = v;
    });
    document.querySelectorAll("[data-i18n-ph]").forEach(function (el) {
      var v = dict[el.getAttribute("data-i18n-ph")];
      if (v !== undefined) el.setAttribute("placeholder", v);
    });
    var tk = document.body.getAttribute("data-title");
    if (tk && dict[tk]) document.title = dict[tk];
    var b = document.getElementById("langBtn");
    if (b) b.textContent = l === "ar" ? "English" : "العربية";
    window.dispatchEvent(new CustomEvent("kimza-lang", { detail: l }));
  }
  var lang = get("kimza-lang") || "ar";

  document.addEventListener("DOMContentLoaded", function () {
    applyTheme(theme);
    if (lang !== "ar") applyLang(lang); else applyLang("ar");
    var tb = document.getElementById("themeBtn");
    if (tb) tb.addEventListener("click", function () {
      theme = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      set("kimza-theme", theme); applyTheme(theme);
    });
    var lb = document.getElementById("langBtn");
    if (lb) lb.addEventListener("click", function () {
      lang = root.getAttribute("lang") === "ar" ? "en" : "ar";
      set("kimza-lang", lang); applyLang(lang);
    });
    var mb = document.getElementById("menuBtn"), nl = document.getElementById("navLinks");
    if (mb && nl) mb.addEventListener("click", function () {
      var open = nl.classList.toggle("open");
      mb.setAttribute("aria-expanded", open ? "true" : "false");
    });
  });
  // Feature switches: the teacher can turn the placement test or the registration form off.
  window.KIMZA_FEATURES = {};
  (function () {
    var cfg = window.KIMZA_SUPABASE; if (!cfg || !window.fetch) return;
    var pages = { placement: "placement.html", register: "register.html", about: "about.html", courses: "courses.html" };
    window.KIMZA_FEATURES_READY = fetch(cfg.url + "/rest/v1/site_features?select=key,enabled", { headers: { apikey: cfg.publishableKey } })
      .then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; }).then(function (rows) {
        rows.forEach(function (f) { window.KIMZA_FEATURES[f.key] = f.enabled; });
        var here = (location.pathname.split("/").pop() || "index.html").replace(/\.html$/, "");
        function hsel(p) { var b = p.replace(/\.html$/, ""); return 'a[href="' + p + '"],a[href="/' + b + '"],a[href="' + b + '"],a[href$="/' + p + '"],a[href$="/' + b + '"]'; }
        function apply() {
          document.querySelectorAll("[data-show]").forEach(function (el) { if (window.KIMZA_FEATURES[el.getAttribute("data-show")] === true) el.style.display = "block"; });
          Object.keys(pages).forEach(function (k) {
            if (window.KIMZA_FEATURES[k] !== false) return;
            document.querySelectorAll(hsel(pages[k])).forEach(function (a) { a.style.display = "none"; });
            if (here === pages[k].replace(/\.html$/, "")) {
              var m = document.querySelector("main");
              if (m) m.innerHTML = '<section class="section"><div class="wrap" style="text-align:center;padding:80px 0"><h1>' + (window.KIMZA_LANG() === "ar" ? "هذه الصفحة متوقفة مؤقتاً" : "This page is temporarily unavailable") + '</h1><p><a class="btn btn-primary" href="index.html">' + (window.KIMZA_LANG() === "ar" ? "العودة للرئيسية" : "Back to home") + '</a></p></div></section>';
            }
          });
        }
        if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", apply); else apply();
      });
  })();
  // Courses and advertisements typed by the teacher (stored in the database)
  (function () {
    var cfg = window.KIMZA_SUPABASE; if (!cfg || !window.fetch) return;
    function get(path) { return fetch(cfg.url + "/rest/v1/" + path, { headers: { apikey: cfg.publishableKey } }).then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; }); }
    function esc(x) { return String(x == null ? "" : x).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
    function cta(o) {
      var t = o.cta_type, u = o.cta_url || "", href = "placement.html", lab = o.cta_label;
      if (t === "contact") { href = "contact.html"; }
      else if (t === "instagram") { href = (window.KIMZA_SITE && window.KIMZA_SITE.instagramUrl) || "https://www.instagram.com/kimza_academy/"; }
      else if (t === "whatsapp") { href = "https://wa.me/" + u.replace(/\D/g, ""); }
      else if (t === "link") { href = u || "#"; }
      if (!lab) lab = t === "placement" ? "ابدأ باختبار تحديد المستوى" : t === "whatsapp" ? "تواصل عبر واتساب" : t === "instagram" ? "تواصل عبر إنستغرام" : t === "contact" ? "تواصل معنا" : "المزيد";
      var ext = /^https?:/.test(href) ? ' target="_blank" rel="noopener"' : "";
      return '<a class="btn btn-primary" href="' + esc(href) + '"' + ext + ">" + esc(lab) + "</a>";
    }
    function line(k, v) { return v ? '<div class="crow"><span>' + k + "</span><strong>" + esc(v) + "</strong></div>" : ""; }
    document.addEventListener("DOMContentLoaded", function () {
      var bar = document.getElementById("adsBar");
      if (bar) get("ads?select=*&is_active=eq.true&order=sort.asc,id.desc").then(function (ads) {
        bar.innerHTML = ads.map(function (a) { return '<div class="adcard">' + (a.badge ? '<span class="adbadge">' + esc(a.badge) + "</span>" : "") + "<div><h3>" + esc(a.title) + "</h3>" + (a.body ? "<p>" + esc(a.body) + "</p>" : "") + "</div>" + cta(a) + "</div>"; }).join("");
      });
      var list = document.getElementById("coursesList");
      if (list) get("courses?select=*&is_published=eq.true&order=sort.asc,id.asc").then(function (cs) {
        var en = window.KIMZA_LANG() === "en";
        if (!cs.length) { list.innerHTML = '<p class="muted">' + (en ? "New courses will be announced soon." : "سنعلن عن الدورات الجديدة قريباً.") + "</p>"; return; }
        list.innerHTML = cs.map(function (c) {
          return '<article class="ccard"><div class="chead"><h2>' + esc(c.title) + "</h2>" + (c.level ? '<span class="adbadge en">' + esc(c.level) + "</span>" : "") + "</div>" +
            (c.summary ? '<p class="clead">' + esc(c.summary) + "</p>" : "") +
            (c.price ? '<div class="cprice"><strong>' + esc(c.price) + "</strong>" + (c.price_note ? "<span>" + esc(c.price_note) + "</span>" : "") + "</div>" : "") +
            (c.description ? '<p class="cdesc">' + esc(c.description).replace(/\n/g, "<br>") + "</p>" : "") +
            (c.goals ? '<div class="cgoals"><h4>' + (en ? "Goals" : "أهداف الدورة") + "</h4><p>" + esc(c.goals).replace(/\n/g, "<br>") + "</p></div>" : "") +
            '<div class="cmeta">' + line(en ? "Who it is for" : "لمن؟", c.audience) + line(en ? "Duration" : "المدة", c.duration) + line(en ? "Schedule" : "المواعيد", c.schedule) + "</div>" +
            '<div class="btns">' + cta(c) + "</div></article>";
        }).join("");
      });
    });
  })();
  // Site designer: blocks (panels, ads, pictures, texts) and edited texts, both stored in the database
  (function () {
    var cfg = window.KIMZA_SUPABASE; if (!cfg || !window.fetch) return;
    function get(path) { return fetch(cfg.url + "/rest/v1/" + path, { headers: { apikey: cfg.publishableKey } }).then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; }); }
    function esc(x) { return String(x == null ? "" : x).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
    var PRESET = { navy: "#0B1F44", burgundy: "#7A0F2D", gold: "#D4AF37", cream: "#F8F4E9", white: "#FFFFFF" };
    function isDark(hex) { var m = /^#?([0-9a-f]{6})$/i.exec(hex || ""); if (!m) return false; var n = parseInt(m[1], 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; return (0.299 * r + 0.587 * g + 0.114 * b) < 140; }
    function ctaHref(b) {
      var t = b.cta_type, u = b.cta_url || "";
      if (!t || t === "none") return null;
      if (t === "placement") return "placement.html"; if (t === "contact") return "contact.html";
      if (t === "instagram") return (window.KIMZA_SITE && window.KIMZA_SITE.instagramUrl) || "https://www.instagram.com/kimza_academy/";
      if (t === "whatsapp") return "https://wa.me/" + u.replace(/\D/g, "");
      return u || null;
    }
    function videoHtml(u) {
      u = String(u || "").trim(); if (!/^https:\/\//.test(u)) return "";
      var m = /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/.exec(u);
      if (m) return '<div class="blk-video yt' + (/shorts\//.test(u) ? " vert" : "") + '"><iframe src="https://www.youtube-nocookie.com/embed/' + m[1] + '?rel=0" title="video" loading="lazy" allow="accelerometer; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>';
      if (/\.(mp4|webm|mov)(\?|#|$)/i.test(u)) return '<div class="blk-video"><video controls playsinline preload="metadata" src="' + esc(u) + '"></video></div>';
      return "";
    }
    function renderBlock(b) {
      var st = b.style || {}, bg = st.bg === "custom" ? (st.bgc || "#0B1F44") : (PRESET[st.bg] || PRESET.navy);
      var dark = isDark(bg), rad = st.radius == null ? "14" : st.radius, size = st.size || "m", pos = (b.image_url || st.video) ? (st.imgPos || "side") : "none";
      var vh = videoHtml(st.video); if (vh && pos !== "side") pos = "top";
      var href = ctaHref(b), lab = b.cta_label || "المزيد";
      var ext = href && /^https?:/.test(href) ? ' target="_blank" rel="noopener"' : "";
      var btn = href ? '<a class="btn btn-primary" href="' + esc(href) + '"' + ext + ">" + esc(lab) + "</a>" : "";
      var el = document.createElement("section");
      el.className = "blk blk-" + b.kind + " blk-" + size + (st.width === "narrow" ? " blk-narrow" : "") + (dark ? " blk-dark" : " blk-light") + " blk-pos-" + pos + (st.align === "center" ? " blk-center" : "");
      el.style.setProperty("--blk-bg", bg); el.style.setProperty("--blk-r", rad + "px");
      if (pos === "bg") el.style.backgroundImage = "linear-gradient(rgba(0,0,0,.45),rgba(0,0,0,.45)),url('" + b.image_url.replace(/'/g, "%27") + "')";
      var img = vh || ((b.image_url && pos !== "bg" && pos !== "none") ? '<img class="blk-img" src="' + esc(b.image_url) + '" alt="" loading="lazy">' : "");
      var txt = "";
      if (b.kind === "image") txt = b.title ? '<p class="blk-cap">' + esc(b.title) + "</p>" : "";
      else txt = (st.badge ? '<span class="adbadge">' + esc(st.badge) + "</span>" : "") + (b.title ? "<h2>" + esc(b.title) + "</h2>" : "") + (b.body ? "<p>" + esc(b.body).replace(/\n/g, "<br>") + "</p>" : "") + btn;
      el.innerHTML = '<div class="wrap blk-in">' + (pos === "top" || pos === "side" ? img : "") + (txt ? '<div class="blk-txt">' + txt + "</div>" : "") + "</div>";
      return el;
    }
    function layoutBlocks() {
      var root = document.getElementById("blocks"); if (!root) return;
      var page = root.getAttribute("data-page") || "home", pr = Promise.resolve(page);
      if (page === "custom") {
        var slug = new URLSearchParams(location.search).get("p") || "";
        pr = get("site_pages?slug=eq." + encodeURIComponent(slug) + "&select=*").then(function (ps) {
          if (!ps.length) { root.innerHTML = '<div class="wrap" style="padding:80px 0;text-align:center"><h1>' + (window.KIMZA_LANG() === "en" ? "Page not found" : "الصفحة غير موجودة") + "</h1></div>"; return null; }
          var t = document.getElementById("pgTitle"); if (t) t.textContent = ps[0].title; document.title = ps[0].title + " · KIMZA Academy"; return slug;
        });
      }
      pr.then(function (pg) {
        if (!pg) return;
        get("site_blocks?page=eq." + encodeURIComponent(pg) + "&select=*&order=sort.asc,id.asc").then(function (rows) {
          if (!rows.length) return;
          var keep = {}; rows.forEach(function (b) { if (b.kind === "builtin") keep[b.bkey] = 1; });
          root.querySelectorAll("[data-block]").forEach(function (el) { if (!keep[el.getAttribute("data-block")]) el.style.display = "none"; });
          rows.forEach(function (b) {
            var el = b.kind === "builtin" ? root.querySelector('[data-block="' + b.bkey + '"]') : renderBlock(b);
            if (el) root.appendChild(el);
          });
          var foot = root.querySelector("[data-after]"); if (foot) root.appendChild(foot);
        });
      });
    }
    function applyTexts() {
      var T = window.KIMZA_TEXTS; if (!T) return; var lang = window.KIMZA_LANG ? window.KIMZA_LANG() : "ar";
      document.querySelectorAll("[data-i18n]").forEach(function (el) { var o = T[el.getAttribute("data-i18n")]; if (o && o[lang]) el.innerHTML = o[lang]; });
    }
    function navPages() {
      get("site_pages?enabled=eq.true&in_nav=eq.true&select=slug,title&order=sort.asc,slug.asc").then(function (ps) {
        var nav = document.getElementById("navLinks"); if (!nav || !ps.length) return;
        var login = nav.querySelector('a[href="login.html"],a[href="/login"],a[href="login"]');
        ps.forEach(function (p) { var a = document.createElement("a"); a.href = "page.html?p=" + p.slug; a.textContent = p.title; nav.insertBefore(a, login); });
      });
    }
    document.addEventListener("DOMContentLoaded", function () {
      layoutBlocks(); navPages();
      get("site_texts?select=*").then(function (rows) { var T = {}; rows.forEach(function (r) { T[r.key] = { ar: r.ar, en: r.en }; }); window.KIMZA_TEXTS = T; applyTexts(); });
      window.addEventListener("kimza-lang", applyTexts);
    });
  })();
  window.KIMZA_LANG = function () { return root.getAttribute("lang") || "ar"; };
  window.KIMZA_T = function (k) { var d = (window.I18N || {})[window.KIMZA_LANG()] || {}; return d[k] !== undefined ? d[k] : k; };
})();


/* polish v3: header shadow on scroll + gentle scroll reveal */
(function () {
  var hd = document.querySelector(".nav,.app-nav");
  function sc() { if (hd) hd.classList.toggle("scrolled", window.scrollY > 8); }
  window.addEventListener("scroll", sc, { passive: true }); sc();
  if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var targets = document.querySelectorAll(".sec .wrap > *, .sec-head, footer .wrap > *");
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

/* big shortcut to the placement test on every public page */
(function () {
  var p = location.pathname.split("/").pop() || "index.html";
  if (/^(placement|register|login|reset|verify|page)/.test(p) || document.body.classList.contains("app")) return;
  function mk() {
    if (document.getElementById("ptShortcut")) return;
    var ar = (window.KIMZA_LANG ? window.KIMZA_LANG() : "ar") !== "en";
    var box = document.createElement("div"); box.id = "ptShortcut";
    box.style.cssText = "position:fixed;z-index:800;bottom:12px;left:50%;transform:translateX(-50%);display:flex;flex-direction:row;gap:8px;align-items:center;justify-content:center;max-width:calc(100vw - 16px)";
    var base = "display:flex;flex-direction:column;align-items:center;gap:0;padding:7px 14px;border-radius:30px;border:2px solid #D4AF37;font:700 13px/1.25 Tajawal,sans-serif;text-decoration:none;box-shadow:0 6px 18px rgba(0,0,0,.4);white-space:nowrap;";
    var a = document.createElement("a"); a.href = "placement.html"; a.style.cssText = base + "background:#7a1530;color:#fff";
    a.innerHTML = (ar ? "ابدأ اختبار المستوى المجاني" : "Free placement test") + "<small style='font-size:10px;font-weight:500;color:#F8F4E9'>" + (ar ? "10 دقائق فقط" : "only 10 minutes") + "</small>";
    var d = document.createElement("a"); d.href = "login.html?demo=1"; d.style.cssText = base + "background:#0B1F44;color:#FFC93C";
    d.innerHTML = (ar ? "👀 الحساب التجريبي" : "👀 Demo account") + "<small style='font-size:10px;font-weight:500;color:#F8F4E9'>" + (ar ? "شاهد التجربة من الداخل" : "see it from inside") + "</small>";
    box.appendChild(a); box.appendChild(d);
    var st = document.createElement("style"); st.textContent = "@media(max-width:560px){#ptShortcut{gap:5px!important}#ptShortcut a{padding:6px 9px!important;font-size:11.5px!important}#ptShortcut small{display:none!important}}";
    document.head.appendChild(st);
    document.body.appendChild(box);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mk); else mk();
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

// Colour theme chosen by the teacher for the whole website (public pages): only the "all" rule applies here.
(function () {
  var cfg = window.KIMZA_SUPABASE; if (!cfg || !window.fetch) return;
  var map = { primary: "--navy", deep: "--deep", accent: "--gold", accent2: "--gold-soft", bg: "--bg", surface: "--surface", text: "--text", link: "--link", muted: "--muted", line: "--line" };
  function apply(v) {
    var s = ""; v = v || {};
    Object.keys(map).forEach(function (k) { if (v[k] && /^#[0-9a-fA-F]{3,8}$/.test(v[k])) s += map[k] + ":" + v[k] + ";"; });
    var st = document.getElementById("kzTheme"); if (!st) { st = document.createElement("style"); st.id = "kzTheme"; document.head.appendChild(st); }
    var dk = "";
    if (v.primary && /^#[0-9a-fA-F]{6}$/.test(v.primary)) {
      var mix = function (c1, c2, t) { function h(x) { x = x.replace("#", ""); return [parseInt(x.slice(0, 2), 16), parseInt(x.slice(2, 4), 16), parseInt(x.slice(4, 6), 16)]; } var A = h(c1), B = h(c2); return "#" + A.map(function (q, i) { return ("0" + Math.round(q + (B[i] - q) * t).toString(16)).slice(-2); }).join(""); };
      var ac = /^#[0-9a-fA-F]{6}$/.test(v.accent || "") ? v.accent : "#D4AF37";
      dk = ':root[data-theme="dark"]{--navy:' + v.primary + ";--deep:" + mix(v.primary, "#000000", .42) + ";--bg:" + mix(v.primary, "#000000", .42) + ";--surface:" + v.primary + ";--surface-2:" + mix(v.primary, "#ffffff", .1) + ";--line:" + mix(v.primary, "#ffffff", .2) + ";--gold:" + ac + ";--gold-soft:" + mix(ac, "#ffffff", .3) + ";--link:" + mix(ac, "#ffffff", .3) + "}";
    }
    st.textContent = (s ? ':root:not([data-theme="dark"]){' + s + "}" : "") + dk;
  }
  try { var c = localStorage.getItem("kz-theme-pub"); if (c) apply(JSON.parse(c)); } catch (e) {}
  fetch(cfg.url + "/rest/v1/theme_rules?scope=eq.all&select=themes(vars)", { headers: { apikey: cfg.publishableKey } })
    .then(function (r) { return r.ok ? r.json() : []; }).then(function (rows) {
      var v = rows[0] && rows[0].themes ? rows[0].themes.vars : null; apply(v);
      try { if (v) localStorage.setItem("kz-theme-pub", JSON.stringify(v)); else localStorage.removeItem("kz-theme-pub"); } catch (e) {}
    }).catch(function () {});
})();


/* Android app button: every address offers the app built for that same address (Android phones, home + login pages) */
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
      var ar = (document.documentElement.lang || "ar").indexOf("ar") === 0;
      var w = document.createElement("div");
      w.style.cssText = "position:fixed;bottom:70px;left:50%;transform:translateX(-50%);white-space:nowrap;z-index:9998;display:flex;align-items:center;background:#0B1F44;border:2px solid #D4AF37;border-radius:999px;box-shadow:0 4px 14px rgba(0,0,0,.35);font:700 14px/1.4 Tajawal,Tahoma,Arial,sans-serif";
      var a = document.createElement("a"); a.href = APK; a.setAttribute("download", APK);
      a.style.cssText = "color:#F8F4E9;text-decoration:none;padding:9px 6px 9px 16px";
      a.textContent = ar ? "📱 تحميل تطبيق الأندرويد" : "📱 Download the Android app";
      var x = document.createElement("button"); x.type = "button"; x.textContent = "✕"; x.setAttribute("aria-label", ar ? "إخفاء" : "Hide");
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

// ----- home page: "what our students say" (approved opinions only) -----
(function () {
  function go() {
    var grid = document.getElementById("voicesGrid"), cfg = window.KIMZA_SUPABASE; if (!grid || !cfg) return;
    fetch(cfg.url + "/rest/v1/rpc/public_testimonials", { method: "POST", headers: { apikey: cfg.publishableKey, "Content-Type": "application/json" }, body: "{}" })
      .then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; })
      .then(function (rows) {
        if (!rows || !rows.length) return;
        rows.forEach(function (x) {
          var c = document.createElement("figure"); c.className = "voice";
          var s = document.createElement("div"); s.className = "vstars"; s.setAttribute("aria-label", (x.rating || 5) + " / 5"); s.textContent = new Array((x.rating || 5) + 1).join("★");
          var q = document.createElement("blockquote"); q.textContent = x.body;
          var n = document.createElement("figcaption"); n.textContent = "— " + x.display_name;
          c.appendChild(s); c.appendChild(q); c.appendChild(n); grid.appendChild(c);
        });
        var sec = document.getElementById("voices"); if (sec) sec.classList.remove("voices-empty");
      });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
})();

/* ===== luxury layer (wow) ===== */
(function () {
  if (window.__kzWow) return; window.__kzWow = 1;
  var reduce = false; try { reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  var lite = false; try { lite = (navigator.connection && (navigator.connection.saveData || /2g/.test(navigator.connection.effectiveType || ""))) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2); } catch (e) {}
  var p = (location.pathname.split("/").pop() || "index.html");
  if (document.body && document.body.classList.contains("app")) return;
  function ready(fn) { if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn); else fn(); }
  ready(function () {
    // 1) scroll progress bar
    var bar = document.createElement("div"); bar.className = "kz-prog"; document.body.appendChild(bar);
    var nav = document.querySelector(".nav"), tk = false;
    function onScroll() { if (tk) return; tk = true; requestAnimationFrame(function () { tk = false; var h = document.documentElement, m = (h.scrollHeight - h.clientHeight) || 1; bar.style.transform = "scaleX(" + Math.min(1, (window.scrollY || h.scrollTop) / m) + ")"; if (nav) nav.classList.toggle("kz-glass", (window.scrollY || 0) > 20); }); }
    window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
    if (reduce) return;
    // 2) hero: aurora + gold dust
    var hero = document.querySelector(".hero2,.hero");
    if (hero) {
      var au = document.createElement("div"); au.className = "kz-aurora"; hero.insertBefore(au, hero.firstChild);
      if (!lite) {
        var cv = document.createElement("canvas"); cv.className = "kz-dust"; hero.insertBefore(cv, au.nextSibling);
        var cx = cv.getContext("2d"), W = 0, H = 0, ps = [], dpr = Math.min(1.5, window.devicePixelRatio || 1), run = true, N = window.innerWidth < 700 ? 22 : 44;
        function size() { var r = hero.getBoundingClientRect(); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0); }
        function mk() { return { x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.8 + .4, vx: (Math.random() - .5) * .18, vy: -(Math.random() * .35 + .08), a: Math.random() * .6 + .2, t: Math.random() * 6.28 }; }
        size(); for (var i = 0; i < N; i++) ps.push(mk());
        window.addEventListener("resize", function () { size(); }, { passive: true });
        try { new IntersectionObserver(function (es) { run = es[0].isIntersecting; if (run) frame(); }).observe(hero); } catch (e) {}
        document.addEventListener("visibilitychange", function () { run = !document.hidden; if (run) frame(); });
        var going = false;
        function frame() { if (going || !run) return; going = true; (function loop() { if (!run) { going = false; return; } cx.clearRect(0, 0, W, H); for (var i = 0; i < ps.length; i++) { var q = ps[i]; q.x += q.vx; q.y += q.vy; q.t += .02; if (q.y < -6) { q.y = H + 6; q.x = Math.random() * W; } if (q.x < -6) q.x = W + 6; if (q.x > W + 6) q.x = -6; var al = q.a * (.55 + .45 * Math.sin(q.t)); var g = cx.createRadialGradient(q.x, q.y, 0, q.x, q.y, q.r * 5); g.addColorStop(0, "rgba(255,226,140," + al + ")"); g.addColorStop(1, "rgba(212,175,55,0)"); cx.fillStyle = g; cx.beginPath(); cx.arc(q.x, q.y, q.r * 5, 0, 6.2832); cx.fill(); } requestAnimationFrame(loop); })(); }
        frame();
      }
      // subtle parallax on the hero artefacts
      var arts = hero.querySelectorAll(".hero-art,.device,.rings,[class*='ring']"); 
      if (arts.length) window.addEventListener("scroll", function () { var y = Math.min(300, window.scrollY || 0); for (var i = 0; i < arts.length; i++) arts[i].style.transform = "translate3d(0," + (y * (.06 + i * .01)) + "px,0)"; }, { passive: true });
    }
    // 3) feature belt under the hero (home only); placed after the page blocks finished re-ordering
    function placeBelt() {
      var h2 = document.querySelector(".hero2,.hero"); if (!h2 || !/^(index.html)?$/.test(p)) return;
      var old = document.querySelector(".kz-belt"); if (old) old.remove();
      var ar = (window.KIMZA_LANG ? window.KIMZA_LANG() : "ar") !== "en";
      var words = ar ? ["حصص مباشرة مع معلم", "A1 · A2 · B1 · B2 · C1", "قصص مسموعة", "مراجعة ذكية للكلمات", "مكتبة وأندية قراءة", "مجتمع طلاب", "شهادة إتمام لكل مستوى", "واجب يُصحَّح فوراً", "تطبيق للأندرويد"] : ["Live classes with a teacher", "A1 · A2 · B1 · B2 · C1", "Audio stories", "Smart word review", "Library & reading clubs", "Student community", "Certificate for every level", "Instantly graded homework", "Android app"];
      var belt = document.createElement("div"); belt.className = "kz-belt"; belt.setAttribute("aria-hidden", "true");
      var html = ""; for (var k = 0; k < 2; k++) html += "<span>" + words.join("</span><span>") + "</span>";
      belt.innerHTML = '<div class="kz-belt-t">' + html + "</div>"; h2.parentNode.insertBefore(belt, h2.nextSibling);
    }
    if (document.readyState === "complete") setTimeout(placeBelt, 700); else window.addEventListener("load", function () { setTimeout(placeBelt, 700); });
    // 4) spotlight on cards (desktop)
    if (window.matchMedia && window.matchMedia("(hover:hover) and (pointer:fine)").matches) {
      document.addEventListener("pointermove", function (e) { var c = e.target.closest && e.target.closest(".card"); if (c) { var r = c.getBoundingClientRect(); c.style.setProperty("--mx", (e.clientX - r.left) + "px"); c.style.setProperty("--my", (e.clientY - r.top) + "px"); } }, { passive: true });
      var gl = document.createElement("div"); gl.className = "kz-glow"; document.body.appendChild(gl);
      var gx = 0, gy = 0, gt = false; document.addEventListener("pointermove", function (e) { gx = e.clientX; gy = e.clientY; gl.style.opacity = 1; if (!gt) { gt = true; requestAnimationFrame(function () { gt = false; gl.style.transform = "translate3d(" + gx + "px," + gy + "px,0)"; }); } }, { passive: true });
      document.addEventListener("mouseleave", function () { gl.style.opacity = 0; });
    }
    // 5) staggered reveal for grids and section headings
    try {
      var io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("kz-in"); io.unobserve(en.target); } }); }, { threshold: .15, rootMargin: "0px 0px -6% 0px" });
      document.querySelectorAll(".sec").forEach(function (s, i) { if (i > 0) io.observe(s); });
      document.querySelectorAll(".sec .grid > *,.sec .cards > *,.sec .grid3 > *,.sec .grid2 > *").forEach(function (el, i) { if (el.classList.contains("faq")) return; el.classList.add("kz-rv-up"); el.style.transitionDelay = ((i % 6) * 90) + "ms"; io.observe(el); });
    } catch (e) {}
  });
})();
