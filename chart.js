(function () {
"use strict";
var $ = function (id) { return document.getElementById(id); };
var money = BFS.money, esc = BFS.esc, load = BFS.load, ENGINE = BFS.ENGINE, FLIP = BFS.FLIP;
var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
/* VALUE CHART: every point is the real engine valuing a typical ad for that year, on this device */
  var DEP_TYPES = [
    ["ute", "Utes and 4WDs", [["Toyota Hilux SR5", "Toyota Hilux SR5 dual cab 4x4 auto"], ["Ford Ranger XLT", "Ford Ranger XLT dual cab"], ["Isuzu D-Max LS-U", "Isuzu D-Max LS-U"], ["Mitsubishi Triton GLS", "Mitsubishi Triton GLS"], ["Mazda BT-50 XT", "Mazda BT-50 XT"], ["VW Amarok V6", "Volkswagen Amarok V6", 2017], ["Toyota Prado GXL", "Toyota Prado GXL"], ["LandCruiser 200 GXL", "Toyota Landcruiser 200 Series GXL", 2008, 2021], ["Nissan Patrol Ti", "Nissan Patrol Ti"]]],
    ["car", "Cars", [["Toyota Corolla Ascent", "Toyota Corolla Ascent"], ["Hyundai i30 Active", "Hyundai i30 Active"], ["Mazda CX-5 Maxx", "Mazda CX-5 Maxx", 2012], ["Toyota RAV4 GX", "Toyota RAV4 GX"], ["Tesla Model 3", "Tesla Model 3", 2019], ["Ford Mustang GT", "Ford Mustang GT", 2016], ["Ford Falcon XR6", "Ford Falcon XR6", 2002, 2016], ["Holden Commodore SS", "Holden Commodore SS", 2006, 2017]]],
    ["sxs", "Side-by-sides and quads", [["Polaris RZR XP 1000", "Polaris RZR XP 1000", 2014], ["Can-Am Maverick X3", "Can-Am Maverick X3", 2017], ["Polaris Sportsman 570", "Polaris Sportsman 570 quad", 2014], ["Can-Am Outlander 650", "Can-Am Outlander 650 quad"]]],
    ["bike", "Motorbikes", [["Honda CRF250L", "Honda CRF250L", 2013], ["Yamaha YZ250F", "Yamaha YZ250F"], ["KTM 300 EXC", "KTM 300 EXC"], ["Suzuki DR650", "Suzuki DR650"], ["Kawasaki Ninja 650", "Kawasaki Ninja 650", 2017], ["Harley Street Glide", "Harley-Davidson Street Glide"]]],
    ["water", "Jet skis and boats", [["Yamaha WaveRunner VX", "Yamaha WaveRunner VX jet ski"], ["Sea-Doo GTI 130", "Sea-Doo GTI 130 jet ski", 2011], ["Quintrex 420 tinnie", "Quintrex 420 tinnie boat 30hp"]]],
    ["tow", "Campers and trailers", [["Jayco Swan camper", "Jayco Swan camper trailer"], ["Box trailer 7x5 tandem", "Box trailer 7x5 tandem"]]]
  ];
  var DEP_COL = ["#9C3D1F", "#1F4D3A", "#1E1B18", "#B07A14", "#2A7F86"], NOW = new Date().getFullYear();
  var SHORT = { "LandCruiser 200 GXL": "LandCruiser 200", "Quintrex 420 tinnie": "Quintrex 420", "Sea-Doo GTI 130": "Sea-Doo GTI", "Box trailer 7x5 tandem": "Box trailer 7x5", "Jayco Swan camper": "Jayco Swan", "Polaris RZR XP 1000": "RZR XP 1000" };
  function short(n) {   // a short name for chips and line labels: drop the make when the name is long
    if (SHORT[n]) return SHORT[n];
    return n.length > 13 && /^(Toyota|Ford|Isuzu|Mitsubishi|Mazda|VW|Nissan|Hyundai|Tesla|Holden|Polaris|Can-Am|Kawasaki|Harley|Yamaha) /.test(n) ? n.replace(/^\S+ /, "") : n.length > 18 ? n.slice(0, 17) + "…" : n;
  }
  function mark(k, x, y, col, hollow) {   // a different shape for each line, so colour is never the only clue
    var f = ' fill="' + (hollow ? "#FAF5EA" : col) + '" stroke="' + col + '" stroke-width="2" stroke-linejoin="round"/>', r = 4.6;
    x = +x.toFixed(1); y = +y.toFixed(1);
    if (k === 1) return '<rect x="' + (x - 4) + '" y="' + (y - 4) + '" width="8" height="8"' + f;
    if (k === 2) return '<path d="M' + x + " " + (y - 5.4) + "L" + (x + 5.2) + " " + (y + 3.8) + "L" + (x - 5.2) + " " + (y + 3.8) + 'Z"' + f;
    if (k === 3) return '<path d="M' + x + " " + (y - 5.6) + "L" + (x + 5.6) + " " + y + "L" + x + " " + (y + 5.6) + "L" + (x - 5.6) + " " + y + 'Z"' + f;
    if (k === 4) return '<path d="M' + x + " " + (y + 5.4) + "L" + (x + 5.2) + " " + (y - 3.8) + "L" + (x - 5.2) + " " + (y - 3.8) + 'Z"' + f;
    return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '"' + f;
  }
  var dep = { type: 0, on: [0, 1, 2], own: [], from: NOW - 15, to: NOW - 2, view: "dollars", cache: {} };
  function depVal(text, yr, isCar) {   // the engine's fair price for a typical one from that year
    var key = text + "|" + yr; if (key in dep.cache) return dep.cache[key];
    var r = null;
    try { var x = BF.parse(yr + " " + text + "\n$1" + (isCar ? "\n" + Math.max(5000, (NOW - yr) * 15000) + " km" : "") + "\nListed today in Toowoomba, QLD"), v = BF.value(x, []);
      if (v && v.fair > 0) r = { v: v.fair, low: v.conf === "low" }; } catch (e) {}
    return (dep.cache[key] = r);
  }
  function depSeries() {
    var t = DEP_TYPES[dep.type], list = dep.on.map(function (i) { return t[2][i]; }).concat(dep.own), isCar = t[0] === "ute" || t[0] === "car";
    return list.slice(0, 5).map(function (m, k) {
      var pts = [];
      for (var y = dep.from; y <= dep.to; y++) { if ((m[2] && y < m[2]) || (m[3] && y > m[3])) continue; var p = depVal(m[1], y, isCar || m.own); if (p) pts.push({ y: y, v: p.v, low: p.low }); }
      return { name: m[0], col: DEP_COL[k], k: k, pts: pts };
    });
  }
  function depDraw() {
    // draw at the real on-screen width, so the labels stay readable on a phone instead of shrinking
    var S = depSeries(), svg = $("depSvg"), box = svg.parentNode, pad = parseFloat(getComputedStyle(box).paddingLeft) + parseFloat(getComputedStyle(box).paddingRight);
    var W = Math.round(Math.max(280, Math.min(1200, (box.clientWidth || 760) - pad))), ends = W >= 620, L = W < 520 ? 48 : 66, R = ends ? 158 : 14, T = 16, B = 48;
    // beside the model list the chart is as tall as that list; on a phone, where it sits on its own, the height is fixed
    var H = 290;
    if (innerWidth >= 700) { svg.setAttribute("viewBox", "0 0 " + W + " 10"); var bs = getComputedStyle(box); H = Math.round(Math.max(340, Math.min(640, box.clientHeight - parseFloat(bs.paddingTop) - parseFloat(bs.paddingBottom)))); }
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    var shown = S.filter(function (s) { return s.pts.length; });
    var newest = function (s) { return s.pts[s.pts.length - 1].v; };
    var val = function (s, p) { return dep.view === "pct" ? p.v / newest(s) * 100 : p.v; };
    var max = Math.max.apply(null, [1].concat([].concat.apply([], shown.map(function (s) { return s.pts.map(function (p) { return val(s, p); }); }))));
    var step = dep.view === "pct" ? 25 : [1000, 2000, 5000, 10000, 20000, 25000].filter(function (st) { return max / st <= 7; })[0] || 50000;
    var top = Math.ceil(max / step) * step, yrs = dep.to - dep.from || 1;
    var X = function (y) { return L + (y - dep.from) / yrs * (W - L - R); }, Y = function (v) { return T + (1 - v / top) * (H - T - B); };
    var lab = function (v) { return dep.view === "pct" ? Math.round(v) + "%" : v >= 1000 ? "$" + (v / 1000) + "k" : "$" + v; };
    var g = "";
    for (var v = 0; v <= top; v += step) g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="rgba(30,27,24,.13)"/><text x="' + (L - 10) + '" y="' + (Y(v) + 4) + '" text-anchor="end" class="ax">' + lab(v) + "</text>";
    var every = Math.max(1, Math.ceil(yrs * 50 / (W - L - R)));   // about one year label per 50px
    for (var y = dep.from; y <= dep.to; y++) if ((dep.to - y) % every === 0) g += '<text x="' + X(y) + '" y="' + (H - B + 20) + '" text-anchor="middle" class="ax">' + y + "</text>";
    g += '<text x="' + ((L + W - R) / 2) + '" y="' + (H - 6) + '" text-anchor="middle" class="ax">' + (W < 520 ? "Year made (cars ~15,000 km/yr)" : "Year it was made (cars at about 15,000 km a year)") + "</text>";
    shown.forEach(function (s) {
      g += '<polyline fill="none" stroke="' + s.col + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" points="' + s.pts.map(function (p) { return X(p.y).toFixed(1) + "," + Y(val(s, p)).toFixed(1); }).join(" ") + '"/>';
      s.pts.forEach(function (p) { g += mark(s.k, X(p.y), Y(val(s, p)), s.col, p.low); });
    });
    if (ends && shown.length) {   // name and newest value at the end of each line, spaced so they never overlap
      var gapY = 36, lx = W - R + 18, labs = shown.map(function (s) { var p = s.pts[s.pts.length - 1]; return { s: s, p: p, px: X(p.y), py: Y(val(s, p)), y: Y(val(s, p)) }; }).sort(function (a, b) { return a.y - b.y || a.s.k - b.s.k; });
      labs.forEach(function (l, i) { l.y = Math.max(l.y, T + 12, i ? labs[i - 1].y + gapY : 0); });
      var over = labs[labs.length - 1].y - (H - B - 14); if (over > 0) for (var i = labs.length - 1; i >= 0; i--) { labs[i].y = Math.min(labs[i].y, i === labs.length - 1 ? H - B - 14 : labs[i + 1].y - gapY); }
      labs.forEach(function (l) {
        g += '<path d="M' + (l.px + 8).toFixed(1) + " " + l.py.toFixed(1) + "L" + (lx - 4) + " " + (l.y - 4).toFixed(1) + '" stroke="' + l.s.col + '" stroke-width="1.5" opacity=".55" fill="none"/>' + mark(l.s.k, lx + 5, l.y - 4, l.s.col, false) +
          '<text x="' + (lx + 17) + '" y="' + l.y.toFixed(1) + '" class="el">' + esc(short(l.s.name)) + '</text><text x="' + (lx + 17) + '" y="' + (l.y + 16).toFixed(1) + '" class="ev">' + (dep.view === "pct" ? l.s.pts[0].y + ": " + Math.round(val(l.s, l.s.pts[0])) + "% kept" : l.p.y + ": " + money(l.p.v)) + "</text>";
      });
    }
    g += '<line id="depCur" x1="0" x2="0" y1="' + T + '" y2="' + (H - B) + '" stroke="#5A6262" stroke-dasharray="3 4" visibility="hidden"/>';
    svg.innerHTML = g;
    $("depLeg").innerHTML = S.map(function (s) { return '<span><i style="background:' + s.col + '"></i>' + esc(s.name) + (s.pts.length ? "" : " (can't value this one)") + "</span>"; }).join("");
    $("depKeep").innerHTML = shown.filter(function (s) { return s.pts.length > 1; }).map(function (s) {
      var a = s.pts[0], b = s.pts[s.pts.length - 1], k = Math.round(a.v / b.v * 100);
      return '<div><small class="n"><i class="mk s' + s.k + '" style="background:' + s.col + '"></i>' + esc(s.name) + "</small><b>" + k + '% kept</b><small class="d">A ' + b.y + " is worth " + money(b.v) + ". A " + a.y + " is worth " + money(a.v) + '.</small><div class="bar"><span style="width:' + Math.min(100, k) + "%;background:" + s.col + '"></span></div></div>';
    }).join("");
    $("depNote").textContent = "Worked out just now by the Bargain Finder engine, for a typical one in good order. Hollow marks and figures with a ~ are rough guesses.";
    depTable(shown, val);
    svg.onpointermove = function (e) {
      var r = svg.getBoundingClientRect(), px = (e.clientX - r.left) / r.width * W, yr = Math.round(dep.from + (px - L) / (W - L - R) * yrs);
      yr = Math.max(dep.from, Math.min(dep.to, yr));
      var rows = shown.map(function (s) { var p = s.pts.filter(function (q) { return q.y === yr; })[0]; return p ? '<div><i style="background:' + s.col + '"></i>' + esc(s.name) + ": " + (dep.view === "pct" ? Math.round(val(s, p)) + "%" : money(p.v)) + (p.low ? " (rough)" : "") + "</div>" : ""; }).join("");
      var tip = $("depTip"), cur = $("depCur");
      if (!rows) { tip.hidden = true; cur.setAttribute("visibility", "hidden"); return; }
      cur.setAttribute("x1", X(yr)); cur.setAttribute("x2", X(yr)); cur.setAttribute("visibility", "visible");
      tip.innerHTML = "<b>A " + yr + "</b>" + rows; tip.hidden = false;
      tip.style.left = Math.max(90, Math.min(r.width - 90, X(yr) / W * r.width)) + "px";
    };
    svg.onpointerleave = function () { $("depTip").hidden = true; var c = $("depCur"); if (c) c.setAttribute("visibility", "hidden"); };
  }
  function depTable(shown, val) {   // the same numbers as a table: a row per model, a column per year, as many years as fit
    var host = $("depRows"), card = $("depTab"); if (!host) return;
    var all = [], y, i; for (y = dep.from; y <= dep.to; y++) all.push(y);
    var cs = getComputedStyle(card), inner = card.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    var nameW = inner < 420 ? 118 : inner < 900 ? 176 : 216, colW = inner < 420 ? 68 : 82, fit = Math.max(2, Math.floor((inner - nameW) / colW)), N = all.length, blocks = [], per = fit;
    if (fit >= N) { blocks = [all]; per = N; }
    else if (!dep.all) { var pick = []; for (i = 0; i < fit; i++) pick.push(all[Math.round(i * (N - 1) / (fit - 1))]); blocks = [pick]; }
    else { per = Math.ceil(N / Math.ceil(N / fit)); for (i = 0; i < N; i += per) blocks.push(all.slice(i, i + per)); }
    host.innerHTML = blocks.map(function (yrs) {
      var pad = ""; for (i = yrs.length; i < per; i++) pad += "<td></td>";
      return '<table class="gt"><colgroup><col style="width:' + nameW + 'px"></colgroup><thead><tr><th scope="col">' + "Year made</th>" + yrs.map(function (yr) { return '<th scope="col">' + yr + "</th>"; }).join("") + pad.replace(/td/g, "th") + "</tr></thead><tbody>" +
        shown.map(function (s) {
          return '<tr><th scope="row"><span><i class="mk s' + s.k + '" style="background:' + s.col + '"></i>' + esc(inner < 900 ? short(s.name) : s.name) + "</span></th>" + yrs.map(function (yr) {
            var p = s.pts.filter(function (q) { return q.y === yr; })[0];
            if (!p) return '<td class="none" aria-label="Not made that year">·</td>';
            var t = dep.view === "pct" ? Math.round(val(s, p)) + "%" : money(p.v);
            return '<td class="' + (p.low ? "rough" : yr === dep.to ? "new" : "") + '">' + (p.low ? "~" : "") + t + "</td>";
          }).join("") + pad + "</tr>";
        }).join("") + "</tbody></table>";
    }).join("");
    $("depTabSub").textContent = dep.view === "pct" ? "What each year is worth, as a share of the newest one." : "What a typical one from each year is worth today.";
    var more = $("depAll"); more.hidden = fit >= N; more.textContent = dep.all ? "Show fewer years" : "Show all " + N + " years"; more.setAttribute("aria-expanded", !!dep.all);
    more.onclick = function () { dep.all = !dep.all; depDraw(); };
  }
  function depUI() {
    var t = DEP_TYPES[dep.type];
    $("depType").innerHTML = DEP_TYPES.map(function (d, i) { return '<button type="button" data-t="' + i + '" aria-pressed="' + (i === dep.type) + '">' + esc(d[1]) + "</button>"; }).join("");
    var k = 0;   // colour and shape follow the order the lines are drawn in: picked models first, then your own
    $("depPick").innerHTML = t[2].map(function (m, i) { var on = dep.on.indexOf(i) >= 0, c = on ? DEP_COL[k++] : ""; return '<button type="button" data-m="' + i + '" aria-pressed="' + on + '" title="' + esc(m[0]) + '"><i' + (on ? ' class="s' + (k - 1) + '" style="background:' + c + '"' : "") + "></i>" + esc(short(m[0])) + "</button>"; }).join("") +
      dep.own.map(function (m, j) { var kk = k++; return '<button type="button" data-own="' + j + '" aria-pressed="true" title="Remove ' + esc(m[0]) + '"><i class="s' + kk + '" style="background:' + DEP_COL[kk] + '"></i>' + esc(short(m[0])) + " ✕</button>"; }).join("");
    [].forEach.call($("depType").children, function (b) { b.onclick = function () { dep.type = +b.dataset.t; dep.on = [0, 1, 2].filter(function (i) { return DEP_TYPES[dep.type][2][i]; }); dep.own = []; depUI(); }; });
    [].forEach.call(document.querySelectorAll("[data-m]"), function (b) { b.onclick = function () {
      var i = +b.dataset.m, at = dep.on.indexOf(i);
      if (at >= 0) { if (dep.on.length + dep.own.length > 1) dep.on.splice(at, 1); } else if (dep.on.length + dep.own.length < 5) dep.on.push(i); else return;
      dep.on.sort(function (a, c) { return a - c; }); depUI(); }; });
    [].forEach.call(document.querySelectorAll("[data-own]"), function (b) { b.onclick = function () { dep.own.splice(+b.dataset.own, 1); depUI(); }; });
    depDraw();
  }
  function depStart() {
    var opts = ""; for (var y = NOW; y >= NOW - 30; y--) opts += "<option>" + y + "</option>";
    $("depFrom").innerHTML = opts; $("depTo").innerHTML = opts; $("depFrom").value = dep.from; $("depTo").value = dep.to;
    $("depFrom").onchange = $("depTo").onchange = function () { var a = +$("depFrom").value, b = +$("depTo").value; dep.from = Math.min(a, b); dep.to = Math.max(a, b); if (dep.from === dep.to) dep.from--; depDraw(); };
    [].forEach.call(document.querySelectorAll("[data-view]"), function (b) { b.onclick = function () { dep.view = b.dataset.view; [].forEach.call(document.querySelectorAll("[data-view]"), function (o) { o.setAttribute("aria-pressed", o === b); }); depDraw(); }; });
    var rz; addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(depDraw, 150); });
    $("depOwn").onsubmit = function (e) { e.preventDefault(); var t = $("depOwnT").value.trim(); if (!t) return;
      if (dep.on.length + dep.own.length >= 5) { if (dep.on.length) dep.on.pop(); else dep.own.shift(); }
      var m = [t.slice(0, 40), t]; m.own = true; dep.own.push(m); $("depOwnT").value = ""; depUI();
      var got = false; for (var y = dep.from; y <= dep.to && !got; y++) got = !!depVal(t, y, true);
      if ($("depMsg")) $("depMsg").textContent = got ? "" : "I can't value \u201c" + m[0] + "\u201d. Check the spelling, or try the make and model together, like Toyota Prado."; };
    depUI();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(depDraw);
  }
  var depOn = false;
  function depKick() {   // start once; if already started, redraw at the new width (e.g. after the phone fold opens)
    if (depOn) { depDraw(); return; } depOn = true; depSeen.disconnect();
    load(ENGINE).then(depStart).catch(function () { depOn = false; $("depNote").textContent = "Couldn't load the engine to draw this chart. Try reloading the page."; });
  }
  var depSeen = new ("IntersectionObserver" in window ? IntersectionObserver : function (cb) { this.observe = function () { cb([{ isIntersecting: true }]); }; this.disconnect = function () {}; })(function (es) {
    if (es[0].isIntersecting && $("depSvg").clientWidth) depKick();
  }, { rootMargin: "300px" });
  depSeen.observe($("depSvg"));
  $("depSvg").closest("section").addEventListener("unfold", depKick);

  

})();
