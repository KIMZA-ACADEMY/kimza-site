/* KIMZA service worker: serves our own files from the cache instantly and refreshes them in the background
   (fast on slow networks in Yemen). Data and logins are never cached; only public pictures and audio are. */
var CACHE = "kimza-v10", MEDIA = "kimza-media-v1", FILES = "kimza-files-v1";
// public pictures/audio kept on the device to save Supabase bandwidth. Lesson pictures can be replaced by the teacher, so they are refreshed after a week.
var PUB = /^\/storage\/v1\/object\/public\/(card-media|quran-pages|lesson-images)\//;
var CHANGE = /^\/storage\/v1\/object\/(card-media|quran-pages|lesson-images)(\/.*)?$/;
var WEEK = 7 * 24 * 3600 * 1000;
self.addEventListener("install", function () { self.skipWaiting(); });
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE && k !== MEDIA && k !== FILES; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
// an upload or a delete from this device: drop the old copy
function forget(bucket, name) {
  var pre = "/storage/v1/object/public/" + bucket + (name || "/");
  return caches.open(MEDIA).then(function (c) { return c.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return new URL(k.url).pathname.indexOf(pre) === 0; }).map(function (k) { return c.delete(k); })); }); }).catch(function () {});
}
// <audio> asks for byte ranges (Safari insists): cut them out of the stored file
function slice(res, range) {
  var m = /^bytes=(\d*)-(\d*)$/.exec(range || "");
  if (!m || res.status !== 200) return res;
  return res.blob().then(function (bl) {
    var n = bl.size, s = m[1] === "" ? Math.max(0, n - Number(m[2])) : Number(m[1]), t = m[1] === "" || m[2] === "" ? n - 1 : Math.min(Number(m[2]), n - 1);
    if (s > t) return new Response(null, { status: 416, headers: { "content-range": "bytes */" + n } });
    return new Response(bl.slice(s, t + 1), { status: 206, headers: { "content-type": res.headers.get("content-type") || "", "content-range": "bytes " + s + "-" + t + "/" + n, "content-length": String(t - s + 1), "accept-ranges": "bytes" } });
  });
}
function media(r, u) {
  var key = u.origin + u.pathname, weekly = u.pathname.indexOf("/lesson-images/") > 0, range = r.headers.get("range");
  return caches.open(MEDIA).then(function (c) {
    return c.match(key).then(function (hit) {
      if (hit && (!weekly || Date.now() - Number(hit.headers.get("x-kz-at") || 0) < WEEK)) return hit;
      // a CORS request: the answer to a plain <img> request is "opaque" and cannot be stored
      return fetch(key, { mode: "cors", credentials: "omit", cache: weekly ? "no-cache" : "default" }).then(function (res) {
        if (res.status !== 200) return res;
        return res.blob().then(function (bl) {
          var out = new Response(bl, { status: 200, headers: { "content-type": res.headers.get("content-type") || "", "x-kz-at": String(Date.now()) } });
          c.put(key, out.clone()).catch(function () {});
          return out;
        });
      }).catch(function (err) { if (hit) return hit; throw err; });
    });
  }).then(function (res) { return range ? slice(res, range) : res; }).catch(function () { return fetch(r); });
}
self.addEventListener("fetch", function (e) {
  var r = e.request, u = new URL(r.url);
  if (/\.supabase\.co$/.test(u.hostname)) {
    var ch = r.method !== "GET" && r.method !== "HEAD" && r.method !== "OPTIONS" && CHANGE.exec(u.pathname);
    if (ch) e.respondWith(fetch(r).then(function (res) { return forget(ch[1], ch[2]).then(function () { return res; }); }));
    else if (r.method === "GET" && PUB.test(u.pathname)) e.respondWith(media(r, u));
    return;
  }
  if (r.method !== "GET" || u.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(function (c) {
    return fetch(r, { cache: "no-cache" }).then(function (res) { if (res && res.ok) c.put(r, res.clone()); return res; })
      .catch(function () { return c.match(r).then(function (hit) { return hit || c.match("login.html"); }); });
  }));
});

/* Web Push: the server sends only a short generic text (never message content) */
self.addEventListener("push", function (e) {
  var d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) {}
  e.waitUntil(self.registration.showNotification(d.title || "KIMZA Academy", { body: d.body || "", icon: "icon-192.png", badge: "icon-192.png", tag: d.tag || "kimza", data: { url: d.url || "dashboard.html" }, lang: "ar", dir: "rtl" }));
});
self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || "dashboard.html";
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (cs) {
    for (var i = 0; i < cs.length; i++) { if ("focus" in cs[i]) { cs[i].navigate(url); return cs[i].focus(); } }
    return self.clients.openWindow(url);
  }));
});
