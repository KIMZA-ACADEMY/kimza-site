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
    var a = document.createElement("a"); a.id = "ptShortcut"; a.href = "placement.html";
    a.innerHTML = (ar ? "ابدأ اختبار المستوى المجاني" : "Take the free placement test") + "<small>" + (ar ? "10 دقائق فقط" : "only 10 minutes") + "</small>";
    a.style.cssText = "position:fixed;z-index:800;bottom:18px;inset-inline-start:50%;transform:translateX(50%);display:flex;flex-direction:column;align-items:center;gap:2px;padding:12px 26px;border-radius:40px;background:#7a1530;color:#fff;border:2px solid #D4AF37;font:700 17px Tajawal,sans-serif;text-decoration:none;box-shadow:0 10px 30px rgba(0,0,0,.45);white-space:nowrap";
    if (document.documentElement.dir === "ltr") a.style.transform = "translateX(-50%)";
    a.querySelector("small").style.cssText = "font-size:12px;font-weight:500;color:#F8F4E9";
    document.body.appendChild(a);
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
          b.innerHTML = '<span>' + (ar ? "📢 الرابط الرسمي الجديد للأكاديمية:" : "📢 Our new official link:") + ' <strong dir="ltr">kimza-academy.netlify.app</strong></span><a href="' + OFFICIAL + '" style="background:#0B1F44;color:#fff;padding:5px 14px;border-radius:999px;text-decoration:none">' + (ar ? "افتح الرابط الجديد" : "Open it") + '</a><button type="button" aria-label="close" style="border:0;background:none;font-size:20px;cursor:pointer;color:#0B1F44;line-height:1">×</button>';
          b.querySelector("button").onclick = function () { b.remove(); document.body.style.paddingTop = ""; try { sessionStorage.setItem("kz-official-closed", "1"); } catch (e) {} };
          document.body.appendChild(b); document.body.style.paddingTop = "46px";
        }
        if (/Android/i.test(navigator.userAgent) && flags.apk_button !== false && (p === "index" || p === "login" || p === "") && !(window.matchMedia && matchMedia("(display-mode: standalone)").matches)) {
          var a = document.createElement("a"); a.href = APK; a.setAttribute("download", "KIMZA-Academy.apk");
          a.style.cssText = "position:fixed;bottom:98px;left:50%;transform:translateX(-50%);white-space:nowrap;z-index:9998;background:#0B1F44;color:#F8F4E9;border:2px solid #D4AF37;padding:9px 16px;border-radius:999px;text-decoration:none;font:700 14px/1.4 Tajawal,Tahoma,Arial,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.35)";
          a.textContent = ar ? "📱 تحميل تطبيق الأندرويد" : "📱 Download the Android app";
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
