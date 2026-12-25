/* KIMZA notebook: flip pages, write by hand (title and notes) or by keyboard. Private to each account.
   Tables: notebooks, notebook_pages (head = title strip, body = the page). Strokes are vectors: {c,w,h,p:[x,y,...]} */
(function () {
  var KZ = window.KZ; if (!KZ || KZ.openNotebook && KZ.openNotebook.real) return;
  var sb = KZ.sb, W = 1000, H = 1414, HEAD = 150, LINE = 58;
  var COLORS = ["#0B1F44", "#111111", "#c0392b", "#1e8449", "#1f5fbf", "#8e44ad", "#d35400", "#b8860b"];
  var root = null, st = null;

  function el(html) { var d = document.createElement("div"); d.innerHTML = html; return d.firstChild; }
  function q(s) { return root.querySelector(s); }
  function note(t) { var n = q("#nbState"); if (n) n.textContent = t; }

  function styles() {
    if (document.getElementById("nbCss")) return;
    var s = document.createElement("style"); s.id = "nbCss";
    s.textContent = "#kzNb{position:fixed;inset:0;z-index:100000;background:rgba(5,12,30,.72);display:flex;align-items:center;justify-content:center;direction:rtl;font-family:Tajawal,sans-serif}" +
      "#kzNb .nb-win{width:min(920px,100vw);height:96%;background:var(--surface,#fff);color:var(--text,#0B1F44);border:2px solid #D4AF37;border-radius:16px;display:flex;flex-direction:column;overflow:hidden}" +
      "#kzNb.nb-full .nb-win{width:100vw;height:100%;border-radius:0}" +
      "@media(max-width:700px),(max-height:700px){#kzNb .nb-win{width:100vw;height:100%;border-radius:0}}" +
      "#kzNb .nb-bar{flex:none;height:auto;margin:0;background:transparent;border-radius:0;overflow:visible;display:flex;gap:6px;align-items:center;padding:6px 8px;flex-wrap:wrap;border-bottom:1px solid var(--line,#ddd)}" +
      "#kzNb button,#kzNb select,#kzNb input[type=text]{font:inherit;border:1px solid var(--line,#ccc);background:var(--surface,#fff);color:inherit;border-radius:9px;min-height:36px;padding:2px 10px;cursor:pointer}" +
      "#kzNb button.on{background:#0B1F44;color:#F8F4E9;border-color:#D4AF37}" +
      "#kzNb .nb-dot{width:28px;height:28px;min-height:28px;padding:0;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1px #999}" +
      "#kzNb .nb-dot.on{box-shadow:0 0 0 3px #D4AF37}" +
      "#kzNb input[type=color]{width:34px;height:34px;border:0;background:none;padding:0}" +
      "#kzNb .nb-stage{flex:1;overflow:auto;padding:10px;background:#7d8597;text-align:center;touch-action:pan-x pan-y}" +
      "#kzNb .nb-hold{display:inline-block;position:relative;overflow:hidden;text-align:right;box-shadow:0 6px 24px rgba(0,0,0,.35);background:#fffdf6;direction:ltr}" +
      "#kzNb .nb-page{position:absolute;left:0;top:0;width:1000px;height:1414px;transform-origin:0 0;background-color:#fffdf6;background-image:repeating-linear-gradient(to bottom,transparent 0,transparent 57px,#c9d7ee 57px,#c9d7ee 58px);background-position:0 150px}" +
      "#kzNb .nb-page:before{content:'';position:absolute;left:0;right:0;top:0;height:150px;background:#fffdf6;border-bottom:4px double #D4AF37}" +
      "#kzNb .nb-page textarea,#kzNb .nb-page input.nb-ttl{position:absolute;border:0;background:transparent;outline:0;resize:none;overflow:hidden;font-family:Tajawal,'Segoe UI',sans-serif;border-radius:0;box-shadow:none;margin:0}" +
      "#kzNb .nb-page textarea{left:50px;top:154px;width:900px;height:1218px;font-size:34px;line-height:58px;padding:0}" +
      "#kzNb .nb-page input.nb-ttl{left:50px;top:40px;width:900px;height:74px;min-height:74px;font-size:48px;font-weight:800;text-align:center;padding:0;cursor:text}" +
      "#kzNb .nb-page canvas{position:absolute;left:0;top:0;width:1000px;height:1414px}" +
      "#kzNb .nb-hint{position:absolute;right:24px;top:8px;font-size:22px;color:#b39b55;direction:rtl}" +
      "#kzNb .nb-flip{animation:nbflip .28s ease-out}@keyframes nbflip{from{opacity:.2;filter:brightness(.85)}to{opacity:1;filter:none}}" +
      "#kzNb .nb-idx{position:absolute;inset:0;background:var(--surface,#fff);overflow:auto;padding:12px;z-index:5}" +
      "#kzNb .nb-idx .nb-row{display:flex;gap:10px;align-items:center;border:1px solid var(--line,#ccc);border-radius:12px;padding:6px 10px;margin-bottom:8px;cursor:pointer;background:var(--surface,#fff)}" +
      "#kzNb .nb-idx canvas{width:260px;max-width:55%;background:#fffdf6;border-radius:8px}";
    s.textContent += "#kzNb{max-height:none!important;height:auto!important}#kzNb .nb-win{zoom:1!important;max-height:100%!important}" +
      "#kzNb .nb-bar select{width:auto!important;flex:none}#kzNb .nb-bar button{width:auto;flex:none;margin:0;white-space:nowrap}#kzNb .nb-bar b,#kzNb .nb-bar input{flex:none}" +
      "#kzNb button.nb-dot{width:26px;min-width:0;height:26px;min-height:26px!important}#kzNb .nb-page{background-image:repeating-linear-gradient(to bottom,transparent 0,transparent 55px,#c9d7ee 55px,#c9d7ee 58px)}" +
      "@media(max-height:520px){#kzNb .nb-bar{flex-wrap:nowrap;overflow-x:auto}}" +
      "@media(max-width:700px),(max-height:520px){#kzNb .nb-bar{padding:4px 5px;gap:4px}#kzNb .nb-bar input[type=color]{width:28px!important;height:28px!important;min-height:28px!important;margin:0;flex:none}#kzNb .nb-bar button,#kzNb .nb-bar select{min-height:34px;padding:1px 8px;font-size:.85rem}#kzNb .nb-bar button.nb-dot{min-height:28px;padding:0}#kzNb .nb-bar:last-child{justify-content:safe center}#kzNb .nb-stage{padding:4px}}";
    s.textContent += "#kzNb .nb-foot{display:flex!important;flex-direction:column!important;align-items:center;gap:5px;border-top:1px solid var(--line,#ddd);border-bottom:0;overflow:visible!important}" +
      "#kzNb .nb-line{display:flex;gap:6px;align-items:center;justify-content:center;flex-wrap:wrap}#kzNb #nbNum{min-width:64px;text-align:center}" +
      "@media(max-height:520px){#kzNb .nb-foot{flex-direction:row!important;justify-content:center}}" +
      "#kzNb .nb-menu{display:flex;flex-direction:column;gap:6px;padding:8px;border-top:1px solid var(--line,#ddd)}#kzNb .nb-menu[hidden],#kzNb .nb-idx[hidden]{display:none}";
    s.textContent += "#kzNb #nbList{display:flex;flex-direction:column;align-items:center;gap:12px;width:max-content;min-width:100%}" +
      "#kzNb .nb-slot{position:relative;flex:none;background:#fffdf6;box-shadow:0 6px 24px rgba(0,0,0,.35)}#kzNb .nb-slot .nb-prev{position:absolute;inset:0;width:100%;height:100%;max-width:none}" +
      "#kzNb .nb-slot .nb-hold{position:absolute;left:0;top:0;box-shadow:none}#kzNb .nb-stage>.nb-hold{position:absolute;left:-9999px}" +
      "#kzNb .nb-stage.nb-pen .nb-slot,#kzNb .nb-stage.nb-pen .nb-slot canvas{touch-action:none}#kzNb .nb-stage{overflow-anchor:none}";
    s.textContent += "#kzNb .nb-doc{position:absolute;left:0;top:0;width:1000px;height:1414px;transform-origin:0 0;direction:ltr;background-color:#fffdf6;background-position:0 150px;font-family:Tajawal,'Segoe UI',sans-serif}" +
      "#kzNb .nb-doc:before{content:'';position:absolute;left:0;right:0;top:0;height:150px;background:#fffdf6;border-bottom:4px double #D4AF37}" +
      "#kzNb .nb-doc .nb-head{position:absolute;left:50px;top:40px;width:900px;height:74px;line-height:74px;font-size:48px;font-weight:800;text-align:center;overflow:hidden;white-space:nowrap}" +
      "#kzNb .nb-doc .nb-txt{position:absolute;left:50px;top:154px;width:900px;height:1218px;overflow:hidden;white-space:pre-wrap;overflow-wrap:break-word;unicode-bidi:plaintext;text-align:start}" +
      "#kzNb .nb-doc .nb-txt,#kzNb .nb-doc .nb-head{-webkit-user-select:text!important;user-select:text!important;-webkit-touch-callout:default!important}" +
      "#kzNb .nb-doc .nb-ink{position:absolute;left:0;top:0;width:1000px;height:1414px;max-width:none;pointer-events:none}" +
      "#kzNb .nb-stage.nb-view .nb-hold{visibility:hidden;pointer-events:none}#kzNb .nb-all .nb-txt{background:rgba(31,95,191,.16)}" +
      "#kzNb .nb-sel{flex-direction:row;flex-wrap:wrap;justify-content:center;align-items:center;padding:4px;font-size:.85rem}#kzNb .nb-sel button{min-height:32px;padding:0 8px}#kzNb [hidden]{display:none!important}";
    document.head.appendChild(s);
  }

  // ---------- drawing ----------
  function paint(ctx, list) {
    list.forEach(function (s) {
      var p = s.p; if (!p.length) return;
      ctx.save(); ctx.strokeStyle = s.c; ctx.lineWidth = s.w; ctx.lineCap = "round"; ctx.lineJoin = "round";
      if (s.h) { ctx.globalAlpha = .35; ctx.lineCap = "butt"; }
      ctx.beginPath(); ctx.moveTo(p[0], p[1]);
      if (p.length === 2) ctx.lineTo(p[0] + .1, p[1]);
      for (var i = 2; i < p.length - 2; i += 2) ctx.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2);
      if (p.length > 2) ctx.lineTo(p[p.length - 2], p[p.length - 1]);
      ctx.stroke(); ctx.restore();
    });
  }
  function redraw() {
    var cv = q("#nbCv"), ctx = cv.getContext("2d"), K = cv.width / W, pg = st.page;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.setTransform(K, 0, 0, K, 0, 0);
    paint(ctx, pg.head.s || []); paint(ctx, pg.body.s || []);
  }
  // ---------- the column of pages ----------
  function pageWidth() {
    var stage = q("#nbStage");
    return Math.max(240, Math.min(stage.clientWidth - (stage.clientWidth < 700 ? 8 : 20), st.full ? 1100 : 820)) * st.zoom;
  }
  // make the list of page boxes match st.pages (boxes are reused, so the open page is not disturbed)
  function sync() {
    var list = q("#nbList"), hold = q("#nbHold");
    var keep = st.pages.map(function (row) {
      if (!row._slot) {
        row._slot = el("<div class='nb-slot'><div class='nb-doc'><div class='nb-head' dir='auto'></div><div class='nb-txt' dir='auto'></div><canvas class='nb-ink' width='0' height='0'></canvas></div></div>");
        row._slot._row = row;
        st.seen.observe(row._slot);
      }
      return row._slot;
    });
    Array.prototype.slice.call(list.children).forEach(function (box) {
      if (keep.indexOf(box) < 0) { if (hold.parentNode === box) list.parentNode.appendChild(hold); st.seen.unobserve(box); list.removeChild(box); }
    });
    keep.forEach(function (box, i) { if (list.children[i] !== box) list.insertBefore(box, list.children[i] || null); });
    layout();
  }
  function layout() {
    if (!root || !st) return;
    var w = pageWidth(), h = H * w / W, list = q("#nbList");
    Array.prototype.forEach.call(list.children, function (box) { box.style.width = w + "px"; box.style.height = h + "px"; });
    list.style.paddingBottom = Math.max(0, q("#nbStage").clientHeight - h - 12) + "px";
    sizeHold();
    st.pages.forEach(preview);
  }
  function sizeHold() {
    if (!st.page) return;
    var w = pageWidth(), k = w / W;
    q("#nbHold").style.width = w + "px"; q("#nbHold").style.height = H * k + "px";
    q("#nbPage").style.transform = "scale(" + k + ")";
    var cv = q("#nbCv"), R = Math.min(2.2, Math.max(.6, k * (window.devicePixelRatio || 1)));
    cv.width = Math.round(W * R); cv.height = Math.round(H * R); redraw();
  }
  // how a page looks when it is not being written on: real (selectable) text with the handwriting over it
  function preview(row) {
    if (!row._slot) return;
    var doc = row._slot.firstChild, head = doc.children[0], txt = doc.children[1], cv = doc.children[2], k = pageWidth() / W;
    doc.style.transform = "scale(" + k + ")";
    if (!row.body) return;
    normal(row);
    var fsz = row.body.fs || 34, lh = lineOf(fsz);
    doc.style.backgroundImage = "repeating-linear-gradient(to bottom,transparent 0,transparent " + (lh - 3) + "px,#c9d7ee " + (lh - 3) + "px,#c9d7ee " + lh + "px)";
    head.textContent = row.head.t || ""; head.style.color = row.head.tc || "#0B1F44";
    txt.textContent = row.body.t || ""; txt.style.fontSize = fsz + "px"; txt.style.lineHeight = lh + "px"; txt.style.color = row.body.tc || "#0B1F44";
    var ink = (row.head.s || []).concat(row.body.s || []);
    if (!row._near || !ink.length) { cv.width = cv.height = 0; return; }
    var R = Math.min(1.3, k * Math.min(2, window.devicePixelRatio || 1)), ctx;
    cv.width = Math.round(W * R); cv.height = Math.round(H * R); ctx = cv.getContext("2d"); ctx.scale(R, R); paint(ctx, ink);
  }
  var wanted = [], wantTm = null;
  function onSeen(entries) {
    entries.forEach(function (en) {
      var row = en.target._row; row._near = en.isIntersecting;
      if (en.isIntersecting) { if (row.body) preview(row); else wanted.push(row); }
      else { var cv = en.target.querySelector(".nb-ink"); cv.width = cv.height = 0; }
    });
    clearTimeout(wantTm); wantTm = setTimeout(loadWanted, 80);
  }
  async function loadWanted() {
    if (!root) return;
    var batch = wanted.splice(0, 12).filter(function (p) { return !p.body; });
    if (!batch.length) { if (wanted.length) loadWanted(); return; }
    var r = await sb.from("notebook_pages").select("id,head,body").in("id", batch.map(function (p) { return p.id; }));
    if (!root) return;
    var by = {}; (r.data || []).forEach(function (x) { by[x.id] = x; });
    batch.forEach(function (p) { if (by[p.id] && !p.body) { p.head = by[p.id].head || {}; p.body = by[p.id].body || {}; preview(p); } });
    if (wanted.length) loadWanted();
  }
  // make page i the editable one (its data must be loaded)
  function show(i) {
    var row = st.pages[i], old = st.page;
    if (!row || !row.body) return false;
    var hold = q("#nbHold");
    st.i = i; q("#nbNum").textContent = (i + 1) + " / " + st.pages.length;
    if (row === old && hold.parentNode === row._slot) return true;
    var ta = q("#nbText"), ti = q("#nbTitle");
    if (document.activeElement === ta || document.activeElement === ti) document.activeElement.blur();
    st.page = normal(row); st.undo = row._undo || (row._undo = []);
    applySize(row.body.fs || st.fs); ta.value = row.body.t || ""; ta.style.color = row.body.tc || "#0B1F44";
    ti.value = row.head.t || ""; ti.style.color = row.head.tc || "#0B1F44";
    row._slot.appendChild(hold); sizeHold();
    if (old && old !== row && st.pages.indexOf(old) >= 0) preview(old);
    return true;
  }
  function scrollToPage(i, smooth) {
    var box = st.pages[i] && st.pages[i]._slot; if (!box) return;
    var stage = q("#nbStage");
    st.lock = Date.now() + (smooth ? 700 : 250);
    stage.scrollTo({ top: stage.scrollTop + box.getBoundingClientRect().top - stage.getBoundingClientRect().top - 4, behavior: smooth ? "smooth" : "auto" });
  }
  // after scrolling, the page that fills most of the screen becomes the open one
  function onScroll() {
    clearTimeout(st.scTm);
    st.scTm = setTimeout(async function () {
      if (!root || busy || st.drawing) return;
      if (Date.now() < st.lock) { onScroll(); return; }
      var view = q("#nbStage").getBoundingClientRect(), best = -1, most = 0, mine = 0;
      st.pages.forEach(function (row, i) {
        var r = row._slot.getBoundingClientRect(), v = Math.min(r.bottom, view.bottom) - Math.max(r.top, view.top);
        if (i === st.i) mine = v;
        if (v > most) { most = v; best = i; }
      });
      if (best < 0 || best === st.i || most <= mine + 2) return;
      if (st.mode === "type" && document.activeElement === q("#nbText") && mine > 60) return;
      var row = st.pages[best];
      if (!(await fetchPage(row)) || !root || st.pages[best] !== row) return;
      save(); show(best);
    }, 140);
  }
  function areaOf(y) { return y < HEAD ? "head" : "body"; }
  function bindPen() {
    var stage = q("#nbStage"), cur = null, erasing = false, sawPen = false, fingers = {}, panning = false, panY = 0;
    function cvs() { return q("#nbCv"); }
    function xy(e) { var r = cvs().getBoundingClientRect(); return [Math.round((e.clientX - r.left) / r.width * W), Math.round((e.clientY - r.top) / r.height * H)]; }
    function middle() { var k = Object.keys(fingers), t = 0; k.forEach(function (i) { t += fingers[i]; }); return t / k.length; }
    function erase(pt) {
      var hit = false;
      ["head", "body"].forEach(function (a) {
        var list = st.page[a].s || [];
        for (var i = list.length - 1; i >= 0; i--) {
          var p = list[i].p, r = 14 + list[i].w / 2;
          for (var j = 0; j < p.length; j += 2) {
            var x1 = p[j], y1 = p[j + 1], x2 = j + 2 < p.length ? p[j + 2] : x1, y2 = j + 2 < p.length ? p[j + 3] : y1;
            var dx = x2 - x1, dy = y2 - y1, L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((pt[0] - x1) * dx + (pt[1] - y1) * dy) / L)) : 0;
            if (Math.hypot(pt[0] - x1 - t * dx, pt[1] - y1 - t * dy) <= r) { st.undo.push({ type: "del", a: a, s: list[i], i: i }); list.splice(i, 1); hit = true; break; }
          }
        }
      });
      if (hit) { redraw(); dirty(); }
    }
    stage.addEventListener("pointerdown", function (e) {
      if (st.mode !== "pen") return;
      var box = e.target.closest(".nb-slot"); if (!box) return;
      if (e.pointerType === "pen") sawPen = true;
      if (e.pointerType === "touch") {
        fingers[e.pointerId] = e.clientY;
        // two fingers scroll; after a stylus was used, one finger scrolls too
        if (sawPen || Object.keys(fingers).length > 1) { e.preventDefault(); cur = null; erasing = false; panning = true; panY = middle(); redraw(); return; }
      }
      if (cur || erasing) return;
      var row = box._row; if (!row.body) return;
      if (row !== st.page) { save(); show(st.pages.indexOf(row)); }
      e.preventDefault(); try { cvs().setPointerCapture(e.pointerId); } catch (x) {}
      st.drawing = true;
      var pt = xy(e);
      if (st.tool === "erase") { erasing = e.pointerId; erase(pt); return; }
      var hl = st.tool === "hl";
      cur = { id: e.pointerId, a: areaOf(pt[1]), s: { c: st.color, w: hl ? st.size * 6 : st.size, p: pt.slice() } };
      if (hl) cur.s.h = 1;
    });
    stage.addEventListener("pointermove", function (e) {
      if (panning) {
        if (fingers[e.pointerId] == null) return;
        fingers[e.pointerId] = e.clientY; var y = middle(); stage.scrollTop -= y - panY; panY = y; return;
      }
      if (erasing === e.pointerId) { erase(xy(e)); return; }
      if (!cur || cur.id !== e.pointerId) return;
      var list = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; if (!list.length) list = [e];
      list.forEach(function (ev) {
        var pt = xy(ev), p = cur.s.p;
        if (Math.hypot(pt[0] - p[p.length - 2], pt[1] - p[p.length - 1]) >= 3) p.push(pt[0], pt[1]);
      });
      redraw(); paint(cvs().getContext("2d"), [cur.s]);
    });
    function end(e) {
      delete fingers[e.pointerId];
      if (panning) { if (!Object.keys(fingers).length) { panning = false; st.drawing = false; onScroll(); } return; }
      if (erasing === e.pointerId) { erasing = false; st.drawing = false; return; }
      if (!cur || cur.id !== e.pointerId) return;
      var a = cur.a; st.page[a].s = st.page[a].s || []; st.page[a].s.push(cur.s); st.undo.push({ type: "add", a: a, s: cur.s }); cur = null; st.drawing = false; redraw(); dirty();
    }
    stage.addEventListener("pointerup", end); stage.addEventListener("pointercancel", end);
    // tapping a page that is only showing opens it
    stage.addEventListener("click", function (e) {
      var box = e.target.closest(".nb-slot"); if (!box || st.mode !== "type" || box._row === st.page || !box._row.body) return;
      save(); show(st.pages.indexOf(box._row));
      if (st.mode === "type") q("#nbText").focus({ preventScroll: true });
    });
    stage.addEventListener("scroll", onScroll);
  }

  // ---------- saving ----------
  function dirty() { if (!st.page) return; st.page._d = true; note("…"); clearTimeout(st.tm); st.tm = setTimeout(save, 1500); }
  async function save() {
    if (!st) return true;
    clearTimeout(st.tm);
    var todo = st.pages.filter(function (p) { return p._d; }), ok = true;
    for (var i = 0; i < todo.length; i++) {
      var pg = todo[i];
      if (JSON.stringify(pg.body).length > 190000) { note("⚠️ الصفحة امتلأت، أكمل في صفحة جديدة"); ok = false; continue; }
      pg._d = false;
      if (pg.local) { note("لا يُحفظ في الحساب التجريبي"); continue; }
      var r = await sb.from("notebook_pages").update({ head: pg.head, body: pg.body, updated_at: new Date().toISOString() }).eq("id", pg.id);
      if (r.error) { pg._d = true; ok = false; note("⚠️ لم يُحفظ، تأكد من الإنترنت"); if (st) st.tm = setTimeout(save, 6000); }
      else note("✔ محفوظ");
    }
    return ok;
  }

  // ---------- pages and notebooks ----------
  function normal(p) { p.head = p.head || {}; p.body = p.body || {}; return p; }
  async function loadPage(i) {
    var row = st.pages[i];
    if (!row || !(await fetchPage(row))) { note("⚠️ تعذر فتح الصفحة"); return false; }
    sync(); show(i); scrollToPage(i); return true;
  }
  async function addPage(after, body, stay) {
    var rec = { notebook_id: st.nb.id }, at = after == null ? st.pages.length : after + 1, prev = st.pages[at - 1], next = st.pages[at];
    if (body) rec.body = body;
    if (prev && next) rec.pos = (Number(prev.pos) + Number(next.pos)) / 2;
    var r = await sb.from("notebook_pages").insert(rec).select("id,pos").single();
    var row;
    if (r && r.data) row = { id: r.data.id, pos: r.data.pos, head: {}, body: body || {} };
    else if (r && r.error && /page_limit/.test(r.error.message)) { alert("وصلت إلى الحد: 150 صفحة. احذف صفحات قديمة أولاً."); return false; }
    else if (KZ.isDemo && KZ.isDemo()) row = { id: "l" + Date.now() + Math.random(), head: {}, body: body || {}, local: true };
    else { note("⚠️ تعذر إنشاء صفحة"); return false; }
    st.pages.splice(at, 0, row); if (stay) { sync(); return true; } return loadPage(at);
  }
  var busy = false;
  function lineOf(fsz) { return Math.round(fsz * 1.7); }
  function applySize(fsz) {
    var ta = q("#nbText"), lh = lineOf(fsz);
    ta.style.fontSize = fsz + "px"; ta.style.lineHeight = lh + "px";
    q("#nbPage").style.backgroundImage = "repeating-linear-gradient(to bottom,transparent 0,transparent " + (lh - 3) + "px,#c9d7ee " + (lh - 3) + "px,#c9d7ee " + lh + "px)";
    var sel = q("#nbFont"); if (sel) sel.value = String(fsz);
  }
  // how much of the text fits on one page at the current size
  function fits(t) { var ta = q("#nbText"); ta.value = t; return ta.scrollHeight <= ta.clientHeight + 4; }
  function split(text) {
    var out = [];
    while (text && !fits(text)) {
      var lo = 1, hi = Math.min(text.length, 6000);
      while (lo < hi) { var mid = (lo + hi + 1) >> 1; if (fits(text.slice(0, mid))) lo = mid; else hi = mid - 1; }
      var head = text.slice(0, lo), cut = Math.max(head.lastIndexOf("\n"), head.lastIndexOf(" "));
      if (cut > lo / 2) lo = cut + 1;
      out.push(text.slice(0, lo)); text = text.slice(lo);
    }
    out.push(text); return out;
  }
  async function fetchPage(row) {
    if (row.body) return true;
    var r = await sb.from("notebook_pages").select("id,head,body").eq("id", row.id).single();
    if (r.error || !r.data) return false;
    row.head = r.data.head || {}; row.body = r.data.body || {}; return true;
  }
  // a "continuation" page holds only overflow text, so it can be refilled when the text or size changes
  function isMore(p) { return p.body.o && !(p.body.s || []).length && !(p.head.s || []).length && !(p.head.t || ""); }
  async function flow(text, fsz, caret) {
    if (busy) return; busy = true;
    var ta = q("#nbText");
    try {
      ta.readOnly = true; note("جارٍ توزيع النص…");
      var i = st.i, pg = st.page, more = [];
      for (var j = i + 1; st.pages[j]; j++) {
        if (!(await fetchPage(st.pages[j])) || !isMore(normal(st.pages[j]))) break;
        more.push(st.pages[j]); text += st.pages[j].body.t || "";
      }
      applySize(fsz);
      var parts = split(text), color = pg.body.tc;
      ta.value = parts[0]; pg.body.t = parts[0]; pg.body.fs = fsz; pg._d = true;
      await save();
      for (var k = 1; k < parts.length; k++) {
        var body = { t: parts[k], fs: fsz, o: 1 }; if (color) body.tc = color;
        var old = more[k - 1];
        if (old) { body = Object.assign({}, old.body, body); old.body = body; old._d = false; if (!old.local) await sb.from("notebook_pages").update({ body: body, updated_at: new Date().toISOString() }).eq("id", old.id); }
        else if (!(await addPage(i + k - 1, body, true))) { alert("لم يتسع الدفتر لكل النص. آخر جزء لم يُحفظ."); break; }
      }
      // pages that are no longer needed after making the text smaller
      for (var m = more.length - 1; m >= parts.length - 1; m--) {
        if (!more[m].local) await sb.from("notebook_pages").delete().eq("id", more[m].id);
        st.pages.splice(st.pages.indexOf(more[m]), 1);
      }
      sync();
      var last = Math.min(i + parts.length - 1, st.pages.length - 1);
      if (caret != null && parts.length > 1 && caret > parts[0].length) { await loadPage(last); ta.focus({ preventScroll: true }); ta.selectionStart = ta.selectionEnd = ta.value.length; }
      else await loadPage(i);
      note(parts.length > 1 ? "✔ النص موزّع على " + parts.length + " صفحات" : "✔ محفوظ");
    } finally { ta.readOnly = st && st.mode === "hand"; busy = false; }
  }
  async function flip(d) {
    if (busy) return; busy = true;
    try {
      await save();
      var j = st.i + d;
      if (j >= st.pages.length) { var p = st.page; if ((p.body.s || []).length || (p.body.t || "").trim() || (p.head.s || []).length || (p.head.t || "").trim()) await addPage(); else note("اكتب في هذه الصفحة أولاً"); }
      else if (j >= 0 && (await fetchPage(st.pages[j]))) { show(j); scrollToPage(j, true); }
    } finally { busy = false; }
  }
  async function openBook(nb) {
    st.nb = nb;
    var r = nb.local ? { data: [] } : await sb.from("notebook_pages").select("id,pos").eq("notebook_id", nb.id).order("pos").order("id");
    st.pages = (r.data || []).map(function (x) { return { id: x.id, pos: x.pos }; });
    st.page = null; wanted = []; sync();
    q("#nbBooks").value = String(nb.id);
    if (!st.pages.length) await addPage(); else await loadPage(st.pages.length - 1);
  }
  function fillBooks() {
    var s = q("#nbBooks"); s.innerHTML = "";
    st.books.forEach(function (b) { var o = document.createElement("option"); o.value = b.id; o.textContent = "📓 " + b.title; s.appendChild(o); });
    var o2 = document.createElement("option"); o2.value = "new"; o2.textContent = "➕ دفتر جديد"; s.appendChild(o2);
    if (st.nb) s.value = String(st.nb.id);
  }
  async function newBook(name) {
    var r = await sb.from("notebooks").insert({ title: name }).select("id,title").single();
    var nb;
    if (r && r.data) nb = r.data;
    else if (r && r.error && /notebook_limit/.test(r.error.message)) { alert("وصلت إلى الحد: 8 دفاتر."); return null; }
    else if (KZ.isDemo && KZ.isDemo()) nb = { id: "l" + Date.now(), title: name, local: true };
    else { alert("تعذر إنشاء الدفتر. تأكد من الإنترنت وحاول مرة أخرى."); return null; }
    st.books.push(nb); st.nb = nb; fillBooks(); return nb;
  }
  async function index() {
    var box = q("#nbIdx");
    if (!box.hidden) { box.hidden = true; return; }
    await save();
    var need = st.pages.filter(function (p) { return !p.head; });
    if (need.length) {
      var r = await sb.from("notebook_pages").select("id,head").in("id", need.map(function (p) { return p.id; }));
      var by = {}; (r.data || []).forEach(function (x) { by[x.id] = x.head; });
      need.forEach(function (p) { p.thumb = by[p.id] || {}; });
    }
    box.innerHTML = "<h3 style='margin:0 0 10px'>📑 الفهرس</h3>";
    st.pages.forEach(function (p, i) {
      var h = p.head || p.thumb || {};
      var row = el("<div class='nb-row'><b></b><canvas width='500' height='75'></canvas><span></span></div>");
      row.querySelector("b").textContent = i + 1; row.querySelector("span").textContent = h.t || "";
      var c = row.querySelector("canvas").getContext("2d"); c.scale(.5, .5); paint(c, h.s || []);
      row.onclick = async function () { box.hidden = true; await loadPage(i); };
      box.appendChild(row);
    });
    box.hidden = false;
  }
  function setMode(m) {
    if (m !== "hand") unselect();
    st.mode = m; if (m !== "hand") st.last = m;
    q("#nbStage").classList.toggle("nb-view", m === "hand");
    if (st.page) preview(st.page);
    q("#nbCv").style.pointerEvents = m === "pen" ? "auto" : "none";
    q("#nbStage").classList.toggle("nb-pen", m === "pen");
    root.querySelectorAll("[data-mode]").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-mode") === m); });
    q("#nbPenRow").style.display = m === "pen" ? "contents" : "none";
    q("#nbTypeRow").style.display = m === "type" ? "contents" : "none";
    var ta = q("#nbText"), ti = q("#nbTitle");
    ta.readOnly = ti.readOnly = m === "hand"; ta.style.pointerEvents = ti.style.pointerEvents = m === "type" ? "auto" : "none";
    if (m === "type") ta.focus({ preventScroll: true });
  }
  function setColor(c) {
    st.color = c;
    root.querySelectorAll(".nb-dot").forEach(function (d) { d.classList.toggle("on", d.getAttribute("data-c") === c); });
    if (st.mode === "type" && st.page) { st.page.body.tc = c; st.page.head.tc = c; q("#nbText").style.color = c; q("#nbTitle").style.color = c; dirty(); }
  }
  function render(pg, c) {
    c = c || document.createElement("canvas"); c.width = W; c.height = H; var x = c.getContext("2d");
    x.fillStyle = "#fffdf6"; x.fillRect(0, 0, W, H);
    x.strokeStyle = "#c9d7ee"; var fsz = pg.body.fs || 34, lh = lineOf(fsz); for (var y = HEAD + lh; y < H; y += lh) { x.beginPath(); x.moveTo(0, y - .5); x.lineTo(W, y - .5); x.stroke(); }
    x.strokeStyle = "#D4AF37"; x.lineWidth = 3; x.beginPath(); x.moveTo(0, HEAD - 2); x.lineTo(W, HEAD - 2); x.stroke();
    x.textBaseline = "middle"; x.direction = "rtl";
    x.fillStyle = pg.head.tc || "#0B1F44"; x.font = "800 48px Tajawal,sans-serif"; x.textAlign = "center"; x.fillText(pg.head.t || "", W / 2, 77, 900);
    x.fillStyle = pg.body.tc || "#0B1F44"; x.font = fsz + "px Tajawal,sans-serif";
    var row = 0;
    (pg.body.t || "").split("\n").forEach(function (line) {
      var first = line.match(/[A-Za-z\u0600-\u06FF]/), rtl = !!first && /[\u0600-\u06FF]/.test(first[0]); x.direction = rtl ? "rtl" : "ltr"; x.textAlign = rtl ? "right" : "left";
      var words = line.split(" "), cur = "";
      function put() { x.fillText(cur, rtl ? 950 : 50, 154 + row * lh + lh / 2, 900); row++; }
      words.forEach(function (wd) { var t = cur ? cur + " " + wd : wd; if (x.measureText(t).width > 900 && cur) { put(); cur = wd; } else cur = t; });
      put();
    });
    paint(x, pg.head.s || []); paint(x, pg.body.s || []);
    return c;
  }

  function saveFile(blob, name) {
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
  }
  function bytes(dataUrl) { var b = atob(dataUrl.split(",")[1]), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  // a small PDF writer: one A4 page per JPEG picture
  function makePdf(jpgs) {
    var parts = [], len = 0, off = [], n = jpgs.length;
    function add(x) { if (typeof x === "string") x = new TextEncoder().encode(x); parts.push(x); len += x.length; }
    function obj(id, head, data) { off[id] = len; add(id + " 0 obj\n" + head); if (data) { add("stream\n"); add(data); add("\nendstream"); } add("\nendobj\n"); }
    add("%PDF-1.4\n");
    var kids = []; for (var i = 0; i < n; i++) kids.push((3 + i * 3) + " 0 R");
    obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
    obj(2, "<< /Type /Pages /Count " + n + " /Kids [" + kids.join(" ") + "] >>");
    jpgs.forEach(function (j, i) {
      var p = 3 + i * 3, draw = "q 595 0 0 842 0 0 cm /I Do Q";
      obj(p, "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /I " + (p + 2) + " 0 R >> >> /Contents " + (p + 1) + " 0 R >>");
      obj(p + 1, "<< /Length " + draw.length + " >>\n", draw);
      obj(p + 2, "<< /Type /XObject /Subtype /Image /Width " + W + " /Height " + H + " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + j.length + " >>\n", j);
    });
    var xref = len, total = 3 + n * 3;
    add("xref\n0 " + total + "\n0000000000 65535 f \n");
    for (var k = 1; k < total; k++) add(("000000000" + off[k]).slice(-10) + " 00000 n \n");
    add("trailer\n<< /Size " + total + " /Root 1 0 R >>\nstartxref\n" + xref + "\n%%EOF");
    return new Blob(parts, { type: "application/pdf" });
  }
  function safeName() { return String(st.nb.title || "دفتري").replace(/[\\/:*?"<>|]/g, " ").trim() || "دفتري"; }
  async function exportAs(kind) {
    q("#nbMenu").hidden = true;
    try { await document.fonts.load("34px Tajawal"); } catch (e) {}
    if (kind === "png") { render(st.page).toBlob(function (b) { saveFile(b, safeName() + " - صفحة " + (st.i + 1) + ".png"); }, "image/png"); return; }
    if (kind === "pdf1") { saveFile(makePdf([bytes(render(st.page).toDataURL("image/jpeg", .9))]), safeName() + " - صفحة " + (st.i + 1) + ".pdf"); return; }
    note("جارٍ تجهيز الدفتر…");
    await save();
    var need = st.pages.filter(function (p) { return !p.body; });
    if (need.length) {
      var r = await sb.from("notebook_pages").select("id,head,body").in("id", need.map(function (p) { return p.id; }));
      if (r.error) { note("⚠️ تعذر التصدير، تأكد من الإنترنت"); return; }
      var by = {}; (r.data || []).forEach(function (x) { by[x.id] = x; });
      need.forEach(function (p) { if (by[p.id]) { p.head = by[p.id].head; p.body = by[p.id].body; } });
    }
    var cv = document.createElement("canvas"), jpgs = [];
    for (var i = 0; i < st.pages.length; i++) {
      if (!st.pages[i].body) continue;
      note("جارٍ تجهيز الصفحة " + (i + 1) + " من " + st.pages.length);
      jpgs.push(bytes(render(normal(st.pages[i]), cv).toDataURL("image/jpeg", .85)));
      await new Promise(function (ok) { setTimeout(ok, 0); });
    }
    saveFile(makePdf(jpgs), safeName() + ".pdf"); note("✔ تم تصدير الدفتر (" + jpgs.length + " صفحة)");
  }

  async function loadAll() {
    var need = st.pages.filter(function (p) { return !p.body; });
    if (need.length) {
      var r = await sb.from("notebook_pages").select("id,head,body").in("id", need.map(function (p) { return p.id; }));
      if (r.error) return false;
      var by = {}; (r.data || []).forEach(function (x) { by[x.id] = x; });
      need.forEach(function (p) { if (by[p.id]) { p.head = by[p.id].head || {}; p.body = by[p.id].body || {}; } });
    }
    st.pages.forEach(preview); return true;
  }
  // the whole text: continuation pages are joined exactly as they were pasted
  function allText() {
    var out = "";
    st.pages.forEach(function (p) { var t = p.body && p.body.t; if (!t) return; out += (out && !p.body.o ? "\n\n" : "") + t; });
    return out;
  }
  function selBar(on, msg) {
    var b = q("#nbSel"); b.hidden = !on;
    if (msg) q("#nbSelMsg").textContent = msg;
    q("#nbSelDel").hidden = !st.all;
  }
  function unselect() {
    if (!st.all) return;
    st.all = false; q("#nbList").classList.remove("nb-all"); window.getSelection().removeAllRanges(); selBar(false);
  }
  async function selectAll() {
    if (busy || st.all) return; busy = true;
    try {
      note("جارٍ التحديد…"); await save();
      if (!(await loadAll())) { note("⚠️ تعذر التحديد، تأكد من الإنترنت"); return; }
      if (document.activeElement && root.contains(document.activeElement)) document.activeElement.blur();
      setMode("hand");
      if (!allText()) { note("لا يوجد نص مكتوب بالكيبورد لتحديده"); return; }
      st.all = true; q("#nbList").classList.add("nb-all");
      var texts = root.querySelectorAll("#nbList .nb-txt"), range = document.createRange(), sel = window.getSelection();
      range.setStart(texts[0], 0); range.setEnd(texts[texts.length - 1], texts[texts.length - 1].childNodes.length);
      sel.removeAllRanges(); sel.addRange(range);
      var n = st.pages.filter(function (p) { return p.body && p.body.t; }).length;
      selBar(true, "حُدّد النص كله (" + (n === 1 ? "صفحة واحدة" : n === 2 ? "صفحتان" : n <= 10 ? n + " صفحات" : n + " صفحة") + ")"); note("");
    } finally { busy = false; }
  }
  async function copySel() {
    var t = st.all ? allText() : String(window.getSelection());
    if (!t) return;
    try { await navigator.clipboard.writeText(t); }
    catch (e) {
      var a = document.createElement("textarea"); a.value = t; a.style.cssText = "position:fixed;left:-9999px"; root.appendChild(a); a.select(); document.execCommand("copy"); a.remove();
    }
    note("✔ نُسخ النص");
  }
  async function clearText() {
    if (!confirm("مسح النص المكتوب بالكيبورد من كل الصفحات؟ الكتابة بخط اليد والعناوين تبقى.")) return;
    if (busy) return; busy = true;
    try {
      unselect();
      for (var i = st.pages.length - 1; i >= 0; i--) {
        var p = st.pages[i]; if (!p.body || !p.body.t) continue;
        if (i > 0 && isMore(p)) {
          if (!p.local) { var r = await sb.from("notebook_pages").delete().eq("id", p.id); if (r.error) { note("⚠️ تعذر المسح"); break; } }
          p._d = false; st.pages.splice(i, 1);
        } else { p.body.t = ""; p._d = true; }
      }
      st.page = null; sync(); await save(); await loadPage(0); note("✔ مُسح النص");
    } finally { busy = false; }
  }
  // a selection made with the finger or mouse
  function onSelection() {
    if (!root || !st) return;
    var ta = q("#nbText");
    if (st.mode === "type" && !busy && st.pages.length > 1 && document.activeElement === ta && ta.value && ta.selectionStart === 0 && ta.selectionEnd === ta.value.length) { selectAll(); return; }
    var sel = window.getSelection(), inside = sel && !sel.isCollapsed && q("#nbList").contains(sel.anchorNode);
    if (st.all) return;
    // the phone's own "select all" takes the whole screen: turn it into "all the pages"
    if (sel && !sel.isCollapsed && sel.containsNode(q("#nbList"), false)) { selectAll(); return; }
    selBar(!!inside, "نص محدد");
  }
  function onCopy(e) {
    if (!root || !st.all || !e.clipboardData) return;
    e.clipboardData.setData("text/plain", allText()); e.preventDefault(); e.stopPropagation(); note("✔ نُسخ النص");
  }

  async function close() {
    if (!root) return;
    await save();
    document.removeEventListener("keydown", keys, true); document.removeEventListener("selectionchange", onSelection); document.removeEventListener("copy", onCopy, true); removeEventListener("resize", onSize); removeEventListener("pagehide", save);
    st.seen.disconnect(); clearTimeout(st.scTm); clearTimeout(wantTm); wanted = []; root.remove(); root = null; st = null;
  }
  function onSize() { clearTimeout(onSize.t); onSize.t = setTimeout(function () { if (root && document.activeElement !== q("#nbText") && document.activeElement !== q("#nbTitle")) { layout(); scrollToPage(st.i); } }, 150); }
  function keys(e) {
    if (!root) return;
    var typing = e.target === q("#nbText") || e.target === q("#nbTitle") || e.target.tagName === "SELECT";
    if (e.key === "Escape") { e.stopImmediatePropagation(); if (st.all) unselect(); else close(); return; }
    if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === "a" || e.code === "KeyA") && e.target !== q("#nbTitle")) { e.preventDefault(); e.stopImmediatePropagation(); selectAll(); return; }
    if ((e.ctrlKey || e.metaKey) && (e.code === "KeyC") && !typing) { e.stopImmediatePropagation(); return; }
    if (typing) { e.stopPropagation(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); undo(); }
    else if (e.key === "ArrowLeft" || e.key === "PageDown") { e.preventDefault(); flip(1); }
    else if (e.key === "ArrowRight" || e.key === "PageUp") { e.preventDefault(); flip(-1); }
    e.stopImmediatePropagation();
  }
  function undo() {
    var u = st.undo.pop(); if (!u) return;
    var list = st.page[u.a].s = st.page[u.a].s || [];
    if (u.type === "add") { var i = list.indexOf(u.s); if (i >= 0) list.splice(i, 1); } else list.splice(u.i, 0, u.s);
    redraw(); dirty();
  }

  KZ.openNotebook = async function () {
    if (root || !KZ.user) return;
    styles();
    st = { books: [], pages: [], page: null, nb: null, i: 0, tool: "pen", color: COLORS[0], size: 3, zoom: 1, mode: "hand", undo: [], full: false, fs: 34, lock: 0, drawing: false, all: false };
    try { st.fs = +localStorage.getItem("kz-nb-fs") || 34; } catch (e) {}
    root = el('<div id="kzNb" role="dialog" aria-label="الدفتر"><div class="nb-win">' +
      '<div class="nb-bar"><select id="nbBooks" data-nosearch="1" aria-label="اختر الدفتر"></select><button type="button" id="nbRen" title="تغيير اسم الدفتر">✏️</button><button type="button" id="nbDelB" title="حذف الدفتر">🗑</button>' +
      '<span id="nbState" style="flex:1;font-size:.82rem;opacity:.8;text-align:center"></span>' +
      '<button type="button" id="nbFull" title="تكبير النافذة">⛶</button><button type="button" id="nbX" title="إغلاق">✕</button></div>' +
      '<div class="nb-bar"><button type="button" data-mode="pen">✍️ بخط اليد</button><button type="button" data-mode="type">⌨️ كتابة</button><button type="button" data-mode="hand">✋ تصفّح</button>' +
      '<span id="nbTypeRow" style="display:none"><select id="nbFont" data-nosearch="1" aria-label="حجم الخط"><option value="26">خط صغير</option><option value="34">خط وسط</option><option value="44">خط كبير</option><option value="58">خط كبير جداً</option></select></span>' +
      '<span id="nbPenRow" style="display:contents"><button type="button" data-tool="pen" class="on" title="قلم">🖊</button><button type="button" data-tool="hl" title="تظليل">🖍</button><button type="button" data-tool="erase" title="ممحاة">🧽</button>' +
      '<select id="nbSize" data-nosearch="1" aria-label="سمك القلم"><option value="2">رفيع</option><option value="3" selected>وسط</option><option value="6">عريض</option></select><button type="button" id="nbUndo" title="تراجع">↩</button></span>' +
      COLORS.map(function (c) { return '<button type="button" class="nb-dot" data-c="' + c + '" style="background:' + c + '" aria-label="لون"></button>'; }).join("") +
      '<input type="color" id="nbPick" value="#0B1F44" title="لون آخر"></div>' +
      '<div style="position:relative;flex:1;display:flex;flex-direction:column;min-height:0"><div class="nb-stage" id="nbStage"><div id="nbList"></div><div class="nb-hold" id="nbHold"><div class="nb-page" id="nbPage">' +
      '<span class="nb-hint">العنوان</span><input type="text" class="nb-ttl kz-copyok" id="nbTitle" maxlength="60" dir="auto"><textarea id="nbText" class="kz-copyok" dir="auto" spellcheck="false"></textarea><canvas id="nbCv"></canvas></div></div></div>' +
      '<div class="nb-idx" id="nbIdx" hidden></div></div>' +
      '<div class="nb-menu" id="nbMenu" hidden><button type="button" data-exp="png">🖼 هذه الصفحة صورة</button><button type="button" data-exp="pdf1">📄 هذه الصفحة PDF</button><button type="button" data-exp="all">📚 الدفتر كامل PDF</button></div>' +
      '<div class="nb-menu nb-sel" id="nbSel" hidden><span id="nbSelMsg"></span><button type="button" id="nbSelCopy">📋 نسخ</button><button type="button" id="nbSelDel">🗑 مسح النص</button><button type="button" id="nbSelX">✕ إلغاء</button></div>' +
      '<div class="nb-bar nb-foot"><div class="nb-line"><button type="button" id="nbPrev">→ السابقة</button><b id="nbNum" dir="ltr"></b><button type="button" id="nbNext">التالية ←</button></div>' +
      '<div class="nb-line"><button type="button" id="nbAll">☑️ تحديد الكل</button><button type="button" id="nbAdd">➕ صفحة جديدة</button><button type="button" id="nbExp">📤 تصدير</button><button type="button" id="nbIndex" title="الفهرس">📑</button><button type="button" id="nbZoom" title="تقريب">🔍</button><button type="button" id="nbDelP" title="حذف الصفحة">🗑</button></div></div></div></div>');
    document.body.appendChild(root);
    var fsEl = document.fullscreenElement; if (fsEl) fsEl.appendChild(root);
    root.addEventListener("click", function (e) {
      var m = e.target.closest("[data-mode]"), t = e.target.closest("[data-tool]"), c = e.target.closest(".nb-dot");
      if (m) setMode(m.getAttribute("data-mode"));
      if (t) { st.tool = t.getAttribute("data-tool"); root.querySelectorAll("[data-tool]").forEach(function (b) { b.classList.toggle("on", b === t); }); }
      if (c) setColor(c.getAttribute("data-c"));
    });
    q("#nbPick").onchange = function () { setColor(this.value); };
    q("#nbSize").onchange = function () { st.size = +this.value; };
    q("#nbUndo").onclick = undo;
    q("#nbX").onclick = close;
    q("#nbFull").onclick = function () { st.full = !st.full; root.classList.toggle("nb-full", st.full); layout(); scrollToPage(st.i); };
    q("#nbPrev").onclick = function () { flip(-1); };
    q("#nbNext").onclick = function () { flip(1); };
    q("#nbIndex").onclick = index;
    q("#nbZoom").onclick = function () { st.zoom = st.zoom === 1 ? 1.8 : 1; this.classList.toggle("on", st.zoom !== 1); layout(); scrollToPage(st.i); };
    q("#nbAll").onclick = selectAll;
    q("#nbSel").addEventListener("pointerdown", function (e) { e.preventDefault(); });
    q("#nbSelCopy").onclick = copySel;
    q("#nbSelDel").onclick = clearText;
    q("#nbSelX").onclick = function () { if (st.all) unselect(); else { window.getSelection().removeAllRanges(); selBar(false); } };
    q("#nbStage").addEventListener("click", function () { unselect(); });
    q("#nbExp").onclick = function () { q("#nbMenu").hidden = !q("#nbMenu").hidden; };
    q("#nbMenu").onclick = function (e) { var b = e.target.closest("[data-exp]"); if (b) exportAs(b.getAttribute("data-exp")); };
    q("#nbStage").addEventListener("pointerdown", function () { q("#nbMenu").hidden = true; });
    q("#nbAdd").onclick = async function () {
      if (busy) return; busy = true;
      try { await save(); q("#nbIdx").hidden = true; if (await addPage(null)) note("صفحة جديدة"); } finally { busy = false; }
    };
    q("#nbTitle").addEventListener("input", function () { st.page.head.t = this.value; dirty(); });
    q("#nbText").addEventListener("input", function (e) {
      var v = this.value.replace(/\r/g, "");
      if (v.length > 40000) { v = v.slice(0, 40000); alert("النص طويل جداً، لُصق أول 40 ألف حرف فقط."); this.value = v; }
      if (this.scrollHeight > this.clientHeight + 4) { flow(v, st.page.body.fs || st.fs, /paste|drop/i.test(e.inputType || "") ? null : this.selectionStart); return; }
      st.page.body.t = v; dirty();
    });
    q("#nbFont").onchange = async function () {
      st.fs = +this.value; try { localStorage.setItem("kz-nb-fs", st.fs); } catch (e) {}
      await save();
      var i = st.i; while (i > 0 && (await fetchPage(st.pages[i])) && isMore(normal(st.pages[i]))) i--;
      if (i !== st.i) await loadPage(i);
      flow(st.page.body.t || "", st.fs, null);
    };
    q("#nbDelP").onclick = async function () {
      if (!confirm("حذف هذه الصفحة نهائياً؟")) return;
      var row = st.pages[st.i]; clearTimeout(st.tm); st.page._d = false;
      if (!row.local) { var r = await sb.from("notebook_pages").delete().eq("id", row.id); if (r.error) { note("⚠️ تعذر الحذف"); return; } }
      st.pages.splice(st.i, 1); st.page = null; sync();
      if (!st.pages.length) await addPage(); else await loadPage(Math.min(st.i, st.pages.length - 1));
    };
    q("#nbRen").onclick = async function () {
      var n = prompt("اسم الدفتر:", st.nb.title); if (!n || !n.trim()) return;
      st.nb.title = n.trim().slice(0, 60);
      if (!st.nb.local) await sb.from("notebooks").update({ title: st.nb.title }).eq("id", st.nb.id);
      fillBooks();
    };
    q("#nbDelB").onclick = async function () {
      if (!confirm("حذف الدفتر «" + st.nb.title + "» بكل صفحاته نهائياً؟")) return;
      clearTimeout(st.tm); if (st.page) st.page._d = false;
      if (!st.nb.local) { var r = await sb.from("notebooks").delete().eq("id", st.nb.id); if (r.error) { note("⚠️ تعذر الحذف"); return; } }
      st.books = st.books.filter(function (b) { return b !== st.nb; }); st.nb = null; st.page = null;
      if (!st.books.length) await newBook("دفتري");
      fillBooks(); if (st.books.length) await openBook(st.books[0]);
    };
    q("#nbBooks").onchange = async function () {
      var v = this.value; await save();
      if (v === "new") {
        var n = prompt("اسم الدفتر الجديد:", "دفتر القواعد");
        var nb = n && n.trim() ? await newBook(n.trim().slice(0, 60)) : null;
        if (nb) await openBook(nb); else this.value = String(st.nb.id);
      } else await openBook(st.books.filter(function (b) { return String(b.id) === v; })[0]);
    };
    document.addEventListener("keydown", keys, true); document.addEventListener("selectionchange", onSelection); document.addEventListener("copy", onCopy, true); addEventListener("resize", onSize); addEventListener("pagehide", save);
    st.seen = new IntersectionObserver(onSeen, { root: q("#nbStage"), rootMargin: "900px 0px" });
    bindPen(); setMode("hand"); setColor(COLORS[0]); note("جارٍ الفتح…");
    var r = await sb.from("notebooks").select("id,title").order("id");
    if (!root) return;
    if (r.error) { note("⚠️ تعذر فتح الدفتر. تأكد من الإنترنت."); return; }
    st.books = r.data || [];
    if (!st.books.length && !(await newBook("دفتري"))) return;
    fillBooks(); await openBook(st.books[0]); note("للكتابة اختر ✍️ أو ⌨️");
  };
  KZ.openNotebook.real = true;
})();
