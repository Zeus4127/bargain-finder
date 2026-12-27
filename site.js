/* Bargain Finder 7: shared menu, Design options panel and engine loader. */
(function () {
  "use strict";
  var root = document.documentElement;
  var KEY = "bf9_look", SLOTS = "bf9_slots";
  var LOOK_KEYS = ["pal", "band", "lay", "photo", "depth", "font", "menu"];

  /* apply the saved look before anything paints */
  function applyLook(l) { LOOK_KEYS.forEach(function (k) { if (l && l[k]) root.setAttribute("data-" + k, l[k]); else root.removeAttribute("data-" + k); }); }
  function getLook() { var l = {}; LOOK_KEYS.forEach(function (k) { var v = root.getAttribute("data-" + k); if (v) l[k] = v; }); return l; }
  try { applyLook(JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) {}

  var PAGES = [
    ["index.html", "Check a price", '<path d="M4 4h16v12H8l-4 4z"/><path d="M8 9h8M8 12h5"/>'],
    ["guides.html", "Price guides", '<path d="M4 19V5M4 19h16"/><path d="M7 15l4-5 3 3 5-7"/>'],
    ["flip-pro.html", "Flip Pro", '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>'],
    ["deals.html", "Deals board", '<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M3 9h18M9 9v11"/>'],
    ["tools.html", "Profit tools", '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 6h8M8 11h2M14 11h2M8 16h2M14 16h2"/>'],
    ["caravan.html", "Caravans", '<path d="M3 16V8a2 2 0 0 1 2-2h11a4 4 0 0 1 4 4v6H3z"/><path d="M20 16h2"/><circle cx="9" cy="17" r="2"/><path d="M7 9h5v3H7z"/>'],
    ["how.html", "How we price it", '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'],
    ["questions.html", "Questions", '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.7M12 17h.01"/>'],
    ["get-app.html", "Get the app", '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>']
  ];
  var here = (location.pathname.split("/").pop() || "index.html");

  function icon(p) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + "</svg>"; }
  var brand = '<a class="brand" href="index.html"><span class="bt">Bargain <em>Finder</em></span></a>';

  function buildMenu() {
    var side = document.createElement("aside");
    side.className = "side"; side.id = "side";
    side.innerHTML = brand + '<button type="button" class="side-x" aria-label="Close menu">Close &times;</button><nav aria-label="Pages">' + PAGES.map(function (p) {
      return (p[0] === "tools.html" ? '<span class="xw"><button type="button" class="xb" aria-expanded="false">More</button><span class="xl">' : "") + '<a href="' + p[0] + '"' + (/^(tools|caravan)/.test(p[0]) ? ' class="xtra"' : "") + (p[0] === here ? ' aria-current="page"' : "") + ">" + icon(p[2]) + p[1] + "</a>" + (p[0] === "caravan.html" ? "</span></span>" : "");
    }).join("") + '</nav><div class="foot"><a class="nav-cta" href="index.html#top">Check a price</a><button class="design-btn" type="button" data-design>Design options</button><b>1,390</b><span class="ft">real car, ute and motorbike auction results built in</span></div>';
    var top = document.createElement("header");
    top.className = "topbar";
    top.innerHTML = brand + '<button type="button" aria-controls="side" aria-expanded="false">Menu</button>';
    document.body.insertBefore(side, document.body.firstChild);
    document.body.insertBefore(top, document.body.firstChild);
    var mb = top.querySelector("button");
    mb.onclick = function (e) { e.stopPropagation(); var o = side.classList.toggle("open"); mb.setAttribute("aria-expanded", o); };
    var xb = side.querySelector(".xb");   // small laptops: Profit tools and Caravans sit under More
    xb.onclick = function (e) { e.stopPropagation(); xb.setAttribute("aria-expanded", xb.parentNode.classList.toggle("on")); };
    document.addEventListener("click", function () { xb.parentNode.classList.remove("on"); xb.setAttribute("aria-expanded", "false"); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") { xb.parentNode.classList.remove("on"); xb.setAttribute("aria-expanded", "false"); } });
    side.querySelector(".side-x").onclick = function () { side.classList.remove("open"); mb.setAttribute("aria-expanded", "false"); };
    document.addEventListener("click", function (e) { if (side.classList.contains("open") && !side.contains(e.target)) { side.classList.remove("open"); mb.setAttribute("aria-expanded", "false"); } });
  }

  function buildPanel() {
    var opts = {
      pal: [["", "Red dirt", ["#9C3D1F", "#1F4D3A", "#C8922A"]], ["ochre", "Ochre", ["#A3541A", "#2F5233", "#D09A2C"]], ["clay", "Clay", ["#8E3B2C", "#1D5550", "#C4952F"]], ["iron", "Ironbark", ["#7C2D12", "#3A4A2A", "#C98B1F"]]],
      band: [["", "Gum green", ["#1F4D3A"]], ["dirt", "Red dirt", ["#9C3D1F"]], ["ink", "Charcoal", ["#1E1B18"]], ["brass", "Brass", ["#7A5512"]]],
      lay: [["", "Standard"], ["flip", "Flipped"], ["centre", "Centred"], ["square", "Square corners"], ["roomy", "Roomy"], ["compact", "Compact"]],
      photo: [["", "Surf"], ["dirt", "Red dirt track"], ["coast", "Caravan coast"], ["off", "No photos"]],
      depth: [["", "3D on"], ["off", "3D off"]],
      font: [["", "Serif"], ["black", "Sans"], ["mono", "Price board"]],
      menu: [["", "Menu right"], ["right", "Menu left"]]
    };
    var names = { pal: "Main colours", band: "Band and footer colour", lay: "Layout", photo: "Backdrop", depth: "Depth and motion", font: "Lettering", menu: "Menu side" };
    var dp = document.createElement("div");
    dp.className = "dp"; dp.setAttribute("role", "dialog"); dp.setAttribute("aria-label", "Design options");
    var h = '<h3>Design options <button type="button" aria-label="Close">×</button></h3>';
    Object.keys(opts).forEach(function (k) {
      h += '<div class="row"><span>' + names[k] + '</span><div class="opts">' + opts[k].map(function (o) {
        var sw = o[2] ? '<span class="sw">' + o[2].map(function (c) { return '<i style="background:' + c + '"></i>'; }).join("") + "</span>" : "";
        return '<button type="button" data-k="' + k + '" data-v="' + o[0] + '">' + sw + o[1] + "</button>";
      }).join("") + "</div></div>";
    });
    h += '<div class="row"><span>Saved looks (tap to load, hold to save over)</span><div class="opts slots">' + [1, 2, 3, 4, 5, 6].map(function (n) { return '<button type="button" data-slot="' + n + '">' + n + "</button>"; }).join("") + '</div></div><div class="row"><div class="opts big-row"><button type="button" data-save>Save this look</button><button type="button" data-reset>Back to standard</button></div></div>';
    dp.innerHTML = h;
    document.body.appendChild(dp);
    function mark() { var l = getLook(); [].forEach.call(dp.querySelectorAll("[data-k]"), function (b) { b.setAttribute("aria-pressed", (l[b.dataset.k] || "") === b.dataset.v); });
      var s = slots(); [].forEach.call(dp.querySelectorAll("[data-slot]"), function (b) { b.style.fontWeight = s[b.dataset.slot] ? "800" : "500"; b.title = s[b.dataset.slot] ? "Saved look" : "Empty"; }); }
    function save() { try { localStorage.setItem(KEY, JSON.stringify(getLook())); } catch (e) {} mark(); }
    function slots() { try { return JSON.parse(localStorage.getItem(SLOTS) || "{}"); } catch (e) { return {}; } }
    dp.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      if (b.dataset.k) { if (b.dataset.v) root.setAttribute("data-" + b.dataset.k, b.dataset.v); else root.removeAttribute("data-" + b.dataset.k); save(); backdrop(); }
      else if (b.dataset.slot) { var s = slots()[b.dataset.slot]; if (s) { applyLook(s); save(); backdrop(); } }
      else if (b.hasAttribute("data-save")) { var all = slots(); for (var n = 1; n <= 6; n++) if (!all[n]) break; if (n > 6) n = 6; all[n] = getLook(); try { localStorage.setItem(SLOTS, JSON.stringify(all)); } catch (er) {} mark(); }
      else if (b.hasAttribute("data-reset")) { applyLook({}); save(); backdrop(); }
      else dp.classList.remove("open");
    });
    var hold;
    dp.addEventListener("pointerdown", function (e) { var b = e.target.closest("[data-slot]"); if (!b) return; hold = setTimeout(function () { var all = slots(); all[b.dataset.slot] = getLook(); try { localStorage.setItem(SLOTS, JSON.stringify(all)); } catch (er) {} mark(); }, 650); });
    ["pointerup", "pointerleave"].forEach(function (t) { dp.addEventListener(t, function () { clearTimeout(hold); }); });
    document.addEventListener("click", function (e) { if (e.target.closest("[data-design]")) { dp.classList.toggle("open"); mark(); } });
    mark();
  }

  var BACK = { "": "ute-surf", dirt: "ute-desert", coast: "prado-jayco" };
  function backdrop() { var i = document.querySelector("img[data-backdrop]"); if (!i || i.dataset.locked) return; var n = BACK[root.getAttribute("data-photo") || ""]; if (n) i.src = "media/" + n + ".webp"; }
  function parallax() {
    var i = document.querySelector("[data-parallax]"); if (!i || matchMedia("(prefers-reduced-motion:reduce)").matches) return;
    var tick = false;
    addEventListener("scroll", function () { if (tick) return; tick = true; requestAnimationFrame(function () { tick = false; var y = root.getAttribute("data-depth") === "off" ? 0 : Math.min(window.pageYOffset, 900) * 0.18; i.style.translate = "0 " + y + "px"; }); }, { passive: true });
  }
  function reveal() {
    [].forEach.call(document.querySelectorAll("main > section, main > div, main > header, .sec, .um > div, .types figure, .steps > div, .tl > div, .qgrid > section"), function (e, n) { var r = e.getBoundingClientRect(); if (r.top > innerHeight * 0.9 && !e.closest(".rv")) e.classList.add("rv"); });
    var els = document.querySelectorAll(".rv");
    if (!("IntersectionObserver" in window)) { [].forEach.call(els, function (e) { e.classList.add("in"); }); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } }); }, { rootMargin: "0px 0px -8% 0px" });
    [].forEach.call(els, function (e) { io.observe(e); });
  }

  function footer() {
    var m = document.querySelector("main"); if (!m || m.querySelector(".foot-line")) return;
    var f = document.createElement("footer"); f.className = "foot-line";
    f.innerHTML = '<div class="fl-top"><div class="fl-big">Bargain <em>Finder</em></div><div class="fl-cta"><p>Got an ad open? Paste it and get the real price. Free, no account, nothing uploaded.</p><a class="btn sand" href="index.html#top">Check a price</a></div></div><div class="fl-row"><a href="how.html">How we price it</a><a href="questions.html">Questions</a><a href="privacy.html">Privacy</a><a href="privacy.html#contact">Contact</a><a href="credits.html">Photo credits</a><a href="tools.html">Profit tools</a><a href="caravan.html">Caravans</a><a href="flippro.html#rank">Under market finder</a><a href="get-app.html">Get the app</a><a href="app.html">Open the checker app</a><button type="button" class="foot-design" data-design>Design options</button><span class="fl-sp">Made in Queensland · 2026</span></div>';
    m.appendChild(f);
  }

  /* shared helpers for the pages */
  var loaded = {};
  window.BFS = {
    money: function (n) { return (n < 0 ? "-$" : "$") + Math.abs(Math.round(n)).toLocaleString("en-AU"); },
    esc: function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); },
    load: function (list) {
      return list.reduce(function (p, s) { return p.then(function () {
        if (loaded[s]) return loaded[s];
        loaded[s] = new Promise(function (ok, bad) { var e = document.createElement("script"); e.src = s; e.onload = ok; e.onerror = bad; document.head.appendChild(e); });
        return loaded[s];
      }); }, Promise.resolve());
    },
    ENGINE: ["duty.js", "guide.js", "sales.js", "engine.js", "adcheck.js"],
    FLIP: ["duty.js", "flippro.js", "undermarket.js", "flipcheck.js"]
  };

  function jump() {
    var box = document.getElementById("dText"); if (!box) return;
    document.addEventListener("click", function (e) { var a = e.target.closest('a[href="index.html#top"]'); if (!a) return; e.preventDefault();
      var s = document.getElementById("side"); if (s) s.classList.remove("open");
      window.scrollTo({ top: 0, behavior: "smooth" }); try { box.focus({ preventScroll: true }); box.select(); } catch (er) {} });
  }
  function start() { buildMenu(); buildPanel(); footer(); backdrop(); parallax(); reveal(); jump(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
