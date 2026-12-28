/* Bargain Finder: the price line. Draws a check to scale under a real photo.
   Photos: only shown when they are the same kind of thing as the ad, and always labelled with what they really are. */
(function () {
  "use strict";
  var S = {   // l, r: where the thing starts and ends across the picture. lt: light words on a dark sky
    ute:  { l: .284, r: .819, sky: "#6086b4", cap: "Toyota HiLux" },
    car:  { l: .300, r: .780, sky: "#2d6aa7", lt: 1, cap: "Toyota Corolla" },
    boat: { l: .350, r: .610, sky: "#a4afa9", lt: 1, cap: "aluminium tinnie" },
    van:  { l: .284, r: .850, sky: "#4f96b9", cap: "Prado towing a Jayco" },
    bike: { l: .330, r: .660, sky: "#d5d5d4", cap: "Honda CRF250L" },
    sxs:  { l: .385, r: .755, sky: "#dfe9ea", cap: "Polaris RZR" },
    ski:  { l: .330, r: .620, sky: "#5b828b", lt: 1, cap: "jet ski" },
    road: { l: .330, r: .800, sky: "#c5c9cc", cap: "" }
  };
  function pick(x) {   // a photo shows only when it is the same make and model as the ad. Anything else gets the empty road
    if (!x) return "road";
    var t = String(x.title || x.text || "").toLowerCase(), m = String(x.model || "").toLowerCase();
    if (x.cat === "car") return /hi-?lux/.test(m) ? "ute" : /corolla/.test(m) ? "car" : "road";
    if (/starcraft/.test(t) && /jayco/.test(t)) return "van";
    if (/\brzr\b/.test(t)) return "sxs";
    if (/crf ?250 ?l\b/.test(t)) return "bike";
    /* an unbranded tinnie for an ad that names no brand */
    if (x.sub === "boat" && /tinn(y|ie)|alumin/.test(t) && !/quintrex|stacer|stessco|savage|sea ?jay|bluefin|horizon|ally ?craft|brooker|clark|polycraft|telwater|anglapro|formosa|makocraft|trailcraft|yalta|stejcraft|hornet|dory/.test(t)) return "boat";
    return "road";
  }
  function capFor(d, sc) {   // name the photo, and say so when the ad is for an older shape
    var newer = d.year && ((d.scene === "ute" && d.year < 2015) || (d.scene === "car" && d.year < 2019)) ? "newer " : "";
    return (d.sample ? "Sample check: " : "Not the one in the ad. Photo: ") + newer + sc.cap;
  }
  function money(n) { return "$" + Math.round(n).toLocaleString("en-AU"); }
  function short(n) { return n >= 1000 ? "$" + (n / 1000).toLocaleString("en-AU", { maximumFractionDigits: 2 }) + "k" : "$" + n.toLocaleString("en-AU"); }
  function src(n) { return "media/line-" + (n === "ute" ? "ute2" : n) + ".webp"; }
  function make(flow) {   // one price line. flow: inside an app result, sized by its own box and never by the window
  var st, img, ln, cur = null, box;
  function card() { return flow ? st.dataset.card && document.querySelector(st.dataset.card) : st.querySelector(".paste"); }   // the thing the photo must clear
  function isWide() { return innerWidth >= (flow ? 960 : 1180) && !!card(); }
  function isPhone() { return innerWidth < 700; }
  function el(c, h) { var e = document.createElement("div"); e.className = c; if (h != null) e.innerHTML = h; return e; }

  function place(sc) {   // size the photo so its subject stands on the line and clears the paste card
    var W = box.clientWidth, H = box.clientHeight, lh = ln.offsetHeight, top = H - lh, wide = isWide(), phone = isPhone(), w, x, min = 0;
    if (wide && (!flow || st.id === "heroLine" || (st.parentNode && st.parentNode.id === "heroLine"))) {   // the joined card sits up in the sky, so the photo keeps its natural place
      w = Math.max(W, (top - 11) / .827 / .48333); x = Math.max(W - w, Math.min(0, W * .52 - (sc.l + sc.r) / 2 * w));
    } else if (wide) {
      var c = card().getBoundingClientRect(), s0 = st.getBoundingClientRect().left; min = c.right - s0 + 20;
      w = Math.max(W, min / sc.l, (top - 11) / .827 / .48333);
      x = Math.max(W - w, Math.min(0, min - sc.l * w));                       // as far left as the card allows
      if (sc.r * w <= W - 150) x = Math.min(0, Math.max(x, W - w)), x = (sc.l * w > min + 60 && w > W) ? x : 0;
    } else {
      w = (W - (phone ? 72 : 150)) / (sc.r - sc.l); w = Math.min(w, (phone ? 330 : 560) / .48333); if (phone) w = Math.max(w, W); if (!phone) w = Math.max(w, W, (top - 11) / .827 / .48333);
      x = (W - (sc.r - sc.l) * w) / 2 - sc.l * w; x = Math.min(0, Math.max(W - w, x));
    }
    var h = w * .48333;
    img.style.width = w + "px"; img.style.height = h + "px"; img.style.left = x + "px"; img.style.top = (top - (phone ? 4 : 11) - .827 * h) + "px";
    var L = x + sc.l * w, R = x + sc.r * w; if (R > W - 26) R = W - 26;
    return { W: W, L: L, R: R, phone: phone };
  }

  function fit() {   
    st.style.minHeight = "";   // the grid already grows with a long answer
  }

  function step(raw) { var p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p; }

  function draw(d) {
    cur = d; var sc = S[d.scene] || S.road, g;
    st.classList.toggle("lt", !!sc.lt); st.classList.toggle("bare", !!flow && sc === S.road); st.style.setProperty("--sky", sc.sky);
    ln.innerHTML = ""; [].forEach.call(box.querySelectorAll(".big,.sp2"), function (e) { e.remove(); });
    fit(); g = place(sc);
    ln.appendChild(el("ln-road")); var tape = el("ln-tape"); ln.appendChild(tape);
    box.appendChild(el("sp2", sc.cap ? capFor(d, sc) : ""));
    if (!d.ask && !d.fair) { ln.setAttribute("aria-label", "Price line, waiting for a price"); if (g.phone) ln.appendChild(el("mv", "Add the price to see where it sits")); else { var n = el("lb", "Add the price<b>Where does it sit?</b>"); n.style.left = Math.max(g.L, 24) + "px"; ln.appendChild(n); } return; }
    var no = !d.ask, ask = d.ask || d.fair, fair = d.fair || d.ask, gap = Math.abs(ask - fair), base = Math.max(gap, fair * (no ? .2 : .1)), lo = no ? fair - base / 2 : Math.min(ask, fair), k = (g.R - g.L) / base;   // no real asking price: just the fair price, mid line
    var X = function (v) { return g.L + (v - lo) * k; }, V = function (x) { return lo + (x - g.L) / k; };
    /* zones use the same rule as the verdict: under 95% is below, over 106% is above */
    var z = d.zones || [.95, 1.06], a = X(fair * z[0]), b = X(fair * z[1]), hs = "";
    if (b > g.W - 24) b = g.W;   // no sliver of a third colour at the edge
    if (d.flag) hs = '<i style="left:0;right:0;background:#A8281C"></i>';
    else if (d.fair) hs = '<i style="left:0;width:' + Math.max(0, a) + 'px;background:#1A7A4C"></i><i style="left:' + a + "px;width:" + (b - a) + 'px;background:#C8922A"></i><i style="left:' + b + 'px;right:0;background:#A8281C"></i>';
    var s = step((g.phone ? 38 : 84) / k), wide = function () { var n = 0, q = Math.ceil(Math.max(0, V(0)) / s) * s; for (; X(q) < g.W; q += s) n = Math.max(n, short(q).length); return n * 7.8 + 6; };
    while (g.phone && wide() > s * k) s = step(s * 1.01);   // "$15.4k" needs more room than "$15k"
    var v = Math.ceil(Math.max(0, V(-40)) / s) * s, xx, dark, half;
    for (; (xx = X(v)) < g.W + 40; v += s) {
      dark = !d.flag && xx > a && xx < b ? " d" : "";
      half = X(v + s / 2);
      hs += '<u class="' + dark + '" style="left:' + xx + 'px"></u>' + (g.phone ? "" : '<u class="h' + (!d.flag && half > a && half < b ? " d" : "") + '" style="left:' + half + 'px"></u>');
      var near = [ask, d.fair, !isWide() ? 0 : d.offer].some(function (q) { return q && Math.abs(X(q) - xx) < (g.phone ? 26 : 34); }), edge = Math.min(Math.abs(a - xx), Math.abs(b - xx)) < 26 && !d.flag;
      if (!near && !edge && xx > 26 && xx < g.W - 26) hs += '<s class="' + dark + '" style="left:' + xx + 'px">' + short(v) + "</s>";
    }
    tape.innerHTML = hs;
    /* posts and their prices */
    var P = no ? [] : [{ v: ask, t: "Asking" }]; if (d.fair) P.push({ v: d.fair, t: d.broke ? "If it ran" : "Fair price", f: 1 });
    P.sort(function (p, q) { return p.v - q.v; });
    P.forEach(function (p, i) {
      p.x = X(p.v); var o = el("post" + (p.f ? " f" : "") + (p.lo ? " lo" : "")); o.style.left = p.x + "px"; ln.appendChild(o);
      p.e = el("lb" + (p.f ? " f" : ""), p.t + "<b>" + money(p.v) + "</b>"); ln.appendChild(p.e); p.w = p.e.offsetWidth; p.s = p.x + 12;
      if (P.length > 1 && i === 0 && p.x - 12 - p.w > 14) p.s = p.x - 12 - p.w, p.e.classList.add("r");
      if (i === P.length - 1 && p.s + p.w > g.W - 14) p.s = p.x - 12 - p.w, p.e.classList.add("r");
    });
    var i, cap = g.phone ? 14 : 24;
    if (g.phone && P.length === 2 && P[1].x - P[0].x < 110) {   // close prices: keep both labels by their posts
      P[0].s = Math.max(14, Math.min((P[0].x + P[1].x) / 2 - P[0].w - cap / 2, g.W - 14 - P[0].w - cap - P[1].w)); P[1].s = P[0].s + P[0].w + cap; P[0].e.classList.add("r"); P[1].e.classList.remove("r"); }
    else if (g.phone && P.length === 2) { P[0].s = Math.max(14, Math.min(P[0].x - 20, g.W / 2 - P[0].w - 12)); P[0].e.classList.remove("r"); P[1].s = Math.max(g.W / 2 + 12, Math.min(P[1].x + 16 - P[1].w, g.W - 14 - P[1].w)); P[1].e.classList.add("r"); }
    else { for (i = 1; i < P.length; i++) P[i].s = Math.max(P[i].s, P[i - 1].s + P[i - 1].w + cap);
      for (i = P.length - 1; i >= 0; i--) P[i].s = Math.min(P[i].s, (i === P.length - 1 ? g.W - 14 : P[i + 1].s - cap) - P[i].w); }
    P.forEach(function (p) { p.e.style.left = p.s + "px"; });
    /* the gap, said once in big figures */
    var word = d.broke ? "Needs repairs" : gap && d.fair ? money(gap) + (ask < fair ? " under" : " over") : "", bigN = false;   // the gap reads better in the band under the photo than across it
    if (g.phone) { if (d.word) ln.appendChild(el("mv", d.word + (word && !d.flag && !d.broke ? ": " + word : "") + (d.offer && !d.flag && g.W >= 375 ? ". Offer " + money(d.offer) : ""))); }
    if (bigN) { var bg = el("big", word); box.appendChild(bg); var x0 = X(lo) + (g.phone ? 0 : 14), room = Math.max(X(lo + gap) - (g.phone ? 0 : 14) - x0, g.W * (g.phone ? .84 : .4));
      if (g.phone) x0 = (g.W - room) / 2;
      room = Math.min(room, g.W - 14 - x0); var fs = parseFloat(getComputedStyle(bg).fontSize), fw = bg.offsetWidth; if (fw > room) { bg.style.fontSize = Math.floor(fs * room / fw) + "px"; fw = bg.offsetWidth; }
      bg.style.left = (g.phone ? (g.W - fw) / 2 : x0) + "px"; }
    else if (word && !g.phone && !d.flag) {
      var A = P.filter(function (p) { return p.v === lo && !p.lo; })[0], B = P.filter(function (p) { return p.v !== lo && !p.lo; })[0];
      if (A && B) { var x1 = A.s + A.w + 26, x2 = (B.e.classList.contains("r") ? B.s : B.x) - 16, gp = el("gap" + (ask > fair ? " over" : ""), "<span>" + word + '</span><i class="ar"></i>'); ln.appendChild(gp);
        if (x2 - x1 < gp.querySelector("span").offsetWidth + 90) gp.remove(); else { gp.style.left = x1 + "px"; gp.style.width = (x2 - x1) + "px"; } }
    }
    /* keep the photo label clear of the posts */
    var tag = box.querySelector(".sp2"); if (tag && tag.offsetWidth && !g.phone) P.forEach(function (p) { if (p.lo) return; var tl = tag.offsetLeft; if (p.x > tl - 8 && p.x < tl + tag.offsetWidth + 8) tag.style.right = (g.W - p.x + 12) + "px"; });
    ln.setAttribute("aria-label", "Price line. " + (no ? "No asking price yet" : "Asking " + money(ask)) + (d.fair ? ", fair price " + money(d.fair) : "") + (d.offer && !d.flag ? ", offer about " + money(d.offer) : "") + ".");
  }
  function show(d, move) {
    var go = function () { draw(d); if (move) { st.classList.remove("go"); void st.offsetWidth; st.classList.add("go"); } };
    if (img.dataset.n === d.scene) return go();
    img.dataset.n = d.scene; img.classList.add("swap");
    var done = false, f = function () { if (done || img.dataset.n !== d.scene) return; done = true; img.alt = S[d.scene].cap ? "Side view of a " + S[d.scene].cap : "Country road through paddocks"; go(); img.classList.remove("swap"); };
    img.onload = f; img.onerror = f; img.srcset = "media/line-" + d.scene + "-1400.webp 1400w, " + src(d.scene) + " 2400w"; img.src = src(d.scene); setTimeout(f, 2500);
  }
  return { show: show, init: function (d, root) {
    st = root || document.querySelector(".stage"); box = st.querySelector(".st-box"); img = st.querySelector(".st-img"); ln = st.querySelector(".ln"); draw(d);
    var t; addEventListener("resize", function () { if (!st.isConnected) return; clearTimeout(t); t = setTimeout(function () { draw(cur); }, 60); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { draw(cur); });
    addEventListener("load", function () { draw(cur); });
  } };
  }
  var main = make(false);
  /* a line inside an app result: builds its own scene in the box it is given */
  function mount(host, d) {
    host.classList.add("stage", "flow");
    host.innerHTML = '<div class="st-box"><img class="st-img" data-n="' + d.scene + '" src="' + src(d.scene).replace(".webp", "-1400.webp") + '" alt="' + (S[d.scene].cap ? "Side view of a " + S[d.scene].cap : "Country road through paddocks") + '"><div class="ln" role="img"></div></div>';
    var m = make(true); m.init(d, host); return m;
  }
  window.PriceLine = { pick: pick, show: main.show, init: main.init, mount: mount };
})();
