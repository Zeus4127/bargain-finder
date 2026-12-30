/* Bargain Finder: approved Round-38 'ute on a price line' renderer (honest-4).
   Draws ONLY alike recorded past sales (>= 5 alike sales) as equal neutral dots at exact price positions.
   - Zero horizontal dot shifting at any viewport width (exact X(price) coordinate; vertical lanes only).
   - Zero pre-selected or gold dot so no dot can look like a target.
   - With fewer than 5 alike sales: draws 0 dots and directs to the plain list below.
   - States buyer's premium status ('not included (hammer price)' or 'not known') directly on the line. */
(function (root) {
  "use strict";

  var UTE = { l: 0.284, r: 0.819, sky: "#6086b4", cap: "Illustration: Toyota HiLux (not the listed vehicle)" };
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  function money(n) {
    return "$" + Math.round(Number(n) || 0).toLocaleString("en-AU");
  }

  function shortMoney(n) {
    if (n >= 1000000) return "$" + (n / 1000000).toLocaleString("en-AU", { maximumFractionDigits: 2 }) + "M";
    if (n >= 1000) return "$" + (n / 1000).toLocaleString("en-AU", { maximumFractionDigits: 1 }) + "k";
    return "$" + Math.round(n).toLocaleString("en-AU");
  }

  function fmtDate(iso) {
    if (!iso) return "";
    var p = String(iso).split("-");
    var yr = p[0] || "";
    var mo = parseInt(p[1], 10);
    var mName = (mo >= 1 && mo <= 12) ? MONTHS[mo - 1] : "";
    if (p.length >= 3 && p[2] && p[2] !== "00") {
      return parseInt(p[2], 10) + " " + mName + " " + yr;
    }
    return mName ? (mName + " " + yr) : yr;
  }

  function fmtKm(km) {
    if (!km || !isFinite(km) || km <= 0) return "km not recorded";
    return Math.round(km).toLocaleString("en-AU") + " km";
  }

  function bpShort(bp) {
    return bp === "not_included" ? "buyer's premium not included" : "buyer's premium not known";
  }

  function stepSize(raw) {
    if (!raw || raw <= 0) return 10000;
    var p = Math.pow(10, Math.floor(Math.log10(raw)));
    var m = raw / p;
    return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p;
  }

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function createPriceLine(stageEl) {
    var st = stageEl || document.querySelector(".stage");
    var box = st && st.querySelector(".st-box");
    var img = st && st.querySelector(".st-img");
    var ln = st && st.querySelector(".ln");
    var state = {
      label: "",
      sales: [],
      plottable: false,
      reason: "",
      bpSummary: "",
      activeIdx: -1,
      onSelect: null,
      onClear: null
    };

    function isWide() { return window.innerWidth >= 1180; }
    function isPhone() { return window.innerWidth < 700; }

    function placeUte() {
      var W = box.clientWidth || 360;
      var H = box.clientHeight || 430;
      var lh = ln.offsetHeight || 152;
      var top = H - lh;
      var wide = isWide();
      var phone = isPhone();
      var w, x;
      if (wide) {
        w = Math.max(W, (top - 11) / 0.827 / 0.48333);
        x = Math.max(W - w, Math.min(0, W * 0.52 - ((UTE.l + UTE.r) / 2) * w));
      } else {
        w = (W - (phone ? 64 : 140)) / (UTE.r - UTE.l);
        w = Math.min(w, (phone ? 320 : 520) / 0.48333);
        if (phone) w = Math.max(w, W);
        else w = Math.max(w, W, (top - 11) / 0.827 / 0.48333);
        x = (W - (UTE.r - UTE.l) * w) / 2 - UTE.l * w;
        x = Math.min(0, Math.max(W - w, x));
      }
      var h = w * 0.48333;
      img.style.width = w + "px";
      img.style.height = h + "px";
      img.style.left = x + "px";
      img.style.top = (top - (phone ? 4 : 11) - 0.827 * h) + "px";
      var pad = phone ? 26 : 36;
      return { W: W, L: pad, R: Math.max(pad + 60, W - pad), phone: phone };
    }

    function drawTape(tape, g, minVal, maxVal, minPxOverride) {
      var span = Math.max(1000, maxVal - minVal);
      var k = (g.R - g.L) / span;
      var X = function (v) { return g.L + (v - minVal) * k; };
      var V = function (x) { return minVal + (x - g.L) / k; };
      var minPx = minPxOverride || (g.phone ? 54 : 84);
      var s = stepSize(minPx / k);
      var start = Math.ceil(Math.max(0, V(-20)) / s) * s;
      var html = "";
      for (var v = start; ; v += s) {
        var xx = X(v);
        if (xx > g.W + 20) break;
        if (xx >= 4 && xx <= g.W - 4) {
          html += '<u style="left:' + xx.toFixed(1) + 'px"></u>';
        }
        var half = X(v + s / 2);
        if (!g.phone && half > 6 && half < g.W - 6) {
          html += '<u class="h" style="left:' + half.toFixed(1) + 'px"></u>';
        }
        if (xx > 30 && xx < g.W - 30) {
          html += '<s style="left:' + xx.toFixed(1) + 'px">' + shortMoney(v) + '</s>';
        }
      }
      tape.innerHTML = html;
      return X;
    }

    function measureTape(tape, phone) {
      var baseH = phone ? 34 : 38;
      var baseMin = phone ? 54 : 84;
      tape.innerHTML = '<s style="position:static;display:inline-block;width:auto;margin:0;visibility:hidden;white-space:nowrap">$100k</s>';
      var probe = tape.firstChild;
      var pw = probe ? probe.offsetWidth : 0;
      var ph = probe ? probe.offsetHeight : 0;
      tape.innerHTML = "";
      var tapeH = Math.max(baseH, ph ? Math.ceil(ph + 14) : baseH);
      var minPx = Math.max(baseMin, pw ? Math.ceil(pw + 18) : baseMin);
      return { tapeH: tapeH, minPx: minPx };
    }

    function fitStageForText(g, sp2, tapeH, idleEl) {
      var baseLnH = g.phone ? 156 : 152;
      var needLnH = baseLnH;
      if (idleEl) {
        idleEl.style.top = (tapeH + 10) + "px";
        needLnH = Math.max(baseLnH, Math.ceil(tapeH + 10 + idleEl.scrollHeight + 16));
      } else if (tapeH > (g.phone ? 34 : 38)) {
        needLnH = baseLnH + (tapeH - (g.phone ? 34 : 38));
      }
      if (needLnH > baseLnH) {
        ln.style.height = needLnH + "px";
      }
      if (g.phone && needLnH > baseLnH && sp2) {
        sp2.style.bottom = (needLnH + 4) + "px";
      }
      if (!isWide()) {
        var baseBoxH = g.phone ? 440 : 480;
        var hd = st.querySelector(".hd");
        var hdH = hd ? hd.offsetHeight : 0;
        var sp2H = (g.phone && sp2) ? (sp2.offsetHeight || 22) : 0;
        var minUteBand = g.phone ? 150 : 185;
        var needBoxH = Math.max(baseBoxH, Math.ceil(hdH + 22 + minUteBand + sp2H + needLnH));
        if (needBoxH > baseBoxH) {
          box.style.height = needBoxH + "px";
        }
      }
      if (needLnH > baseLnH || box.style.height) {
        return placeUte();
      }
      return g;
    }

    function positionPin(pin, dotX, W) {
      var pw = pin.offsetWidth || 200;
      var left = Math.max(10, Math.min(W - pw - 10, dotX - pw / 2));
      pin.style.left = left + "px";
    }

    function render() {
      if (!st || !box || !img || !ln) return;
      st.style.setProperty("--sky", UTE.sky);
      box.style.height = "";
      ln.style.height = "";
      ln.innerHTML = "";
      [].forEach.call(box.querySelectorAll(".sp2,.pl-pin"), function (n) { n.remove(); });

      var g = placeUte();
      var road = el("div", "ln-road");
      var tape = el("div", "ln-tape");
      ln.appendChild(road);
      ln.appendChild(tape);
      var sp2 = el("div", "sp2", UTE.cap);
      box.appendChild(sp2);

      var tm = measureTape(tape, g.phone);
      if (tm.tapeH > (g.phone ? 34 : 38)) {
        tape.style.height = tm.tapeH + "px";
        road.style.top = tm.tapeH + "px";
      }

      var sales = state.sales || [];
      var label = state.label || "";

      if (!label) {
        var idle = el("div", "ln-empty");
        idle.innerHTML = "<b>Recorded past sales line:</b> pick an alike model group to plot its real recorded sales (zero guesses).";
        ln.appendChild(idle);
        g = fitStageForText(g, sp2, tm.tapeH, idle);
        drawTape(tape, g, 0, 120000, tm.minPx);
        ln.setAttribute("aria-label", "Price line waiting for a model group choice");
        return;
      }

      var countWord = sales.length === 1 ? "1 recorded sale" : (sales.length + " recorded sales");

      if (!state.plottable || sales.length < 5) {
        var lo0 = sales.length ? Math.max(0, Math.min.apply(null, sales.map(function (s) { return s.price; })) * 0.8) : 0;
        var hi0 = sales.length ? Math.max.apply(null, sales.map(function (s) { return s.price; })) * 1.2 : 100000;
        if (hi0 <= lo0) hi0 = lo0 + 20000;
        var fewCenter = el("div", "ln-empty");
        fewCenter.innerHTML = "<b>No price line plotted:</b> too few alike sales — plain list shown in the card.";
        ln.appendChild(fewCenter);
        var msgFew = el("div", "ln-msg");
        msgFew.appendChild(el("span", "", label + " — " + countWord));
        msgFew.appendChild(el("span", "ln-few", "Too few alike sales — plain list only"));
        ln.appendChild(msgFew);
        g = fitStageForText(g, sp2, tm.tapeH, fewCenter);
        drawTape(tape, g, lo0, hi0, tm.minPx);
        ln.setAttribute("aria-label", label + ": " + countWord + ". Too few alike sales to plot a line; plain list shown below.");
        return;
      }

      // >= 5 alike recorded sales: plot every sale at its EXACT X(price) coordinate (zero horizontal shift)
      var prices = sales.map(function (s) { return s.price; });
      var minP = Math.min.apply(null, prices);
      var maxP = Math.max.apply(null, prices);
      var padAmt = Math.max(2000, Math.round((maxP - minP) * 0.1));
      var domainLo = Math.max(0, minP - padAmt);
      var domainHi = maxP + padAmt;
      g = fitStageForText(g, sp2, tm.tapeH, null);
      var X = drawTape(tape, g, domainLo, domainHi, tm.minPx);

      var dotsWrap = el("div", "pl-dots");
      ln.appendChild(dotsWrap);

      // Pure vertical lane assignment (5 lanes) — NEVER shifts dx away from X(s.price)
      var indexed = sales.map(function (s, i) { return { s: s, i: i, x: X(s.price) }; });
      indexed.sort(function (a, b) { return a.x - b.x || a.i - b.i; });
      var laneY = [15, 33, 50, 67, 85];
      var laneLastX = [-999, -999, -999, -999, -999];
      var dotMeta = new Array(sales.length);

      indexed.forEach(function (item) {
        var chosen = 0;
        var bestGap = -1;
        for (var l = 0; l < laneLastX.length; l++) {
          var gap = item.x - laneLastX[l];
          if (gap >= 18) {
            chosen = l;
            break;
          }
          if (gap > bestGap) {
            bestGap = gap;
            chosen = l;
          }
        }
        laneLastX[chosen] = item.x;
        dotMeta[item.i] = { x: item.x, yPct: laneY[chosen] };
      });

      var pin = el("div", "pl-pin");
      pin.hidden = true;
      box.appendChild(pin);

      function updatePinAndSelection(idx, notify) {
        state.activeIdx = idx;
        var btns = dotsWrap.querySelectorAll(".pl-dot");
        [].forEach.call(btns, function (b) {
          var on = idx >= 0 && Number(b.dataset.idx) === idx;
          b.classList.toggle("on", on);
          b.setAttribute("aria-pressed", on ? "true" : "false");
        });
        if (idx >= 0 && sales[idx]) {
          var s = sales[idx];
          var specBits = [
            s.year,
            s.body || "body not recorded",
            s.trans || "gearbox not recorded",
            fmtKm(s.km)
          ].join(" · ");
          pin.hidden = false;
          pin.innerHTML = "<span>Recorded sale:</span> <b>" + money(s.price) + "</b> &middot; " +
            fmtDate(s.date) + " &middot; " + specBits + " &middot; " + bpShort(s.bp);
          positionPin(pin, dotMeta[idx].x, g.W);
        } else {
          pin.hidden = true;
          pin.textContent = "";
        }
        if (notify && typeof state.onSelect === "function") state.onSelect(idx);
      }

      sales.forEach(function (s, idx) {
        var dm = dotMeta[idx];
        var btn = el("button", "pl-dot");
        btn.type = "button";
        btn.dataset.idx = String(idx);
        btn.dataset.price = String(s.price);
        btn.dataset.trueX = dm.x.toFixed(2);
        btn.style.left = dm.x.toFixed(2) + "px";
        btn.style.top = dm.yPct + "%";
        var desc = s.year + " " + s.make + " " + s.model +
          " (" + (s.body || "body not recorded") + ", " +
          (s.trans || "gearbox not recorded") + ", " + fmtKm(s.km) + ")" +
          " sold for " + money(s.price) + " on " + fmtDate(s.date) +
          " (" + s.source + ", " + bpShort(s.bp) + ")";
        btn.setAttribute("aria-label", desc);
        btn.setAttribute("aria-pressed", "false");
        btn.title = "Recorded sale: " + money(s.price) + " · " + fmtDate(s.date) + " · " + (s.body || "body not recorded") + " · " + fmtKm(s.km);
        btn.addEventListener("click", function () { updatePinAndSelection(idx, true); });
        btn.addEventListener("focus", function () { updatePinAndSelection(idx, true); });
        dotsWrap.appendChild(btn);
      });

      var msg = el("div", "ln-msg");
      msg.appendChild(el("span", "", label + " — " + countWord));
      msg.appendChild(el("span", "ln-subnote", "All dots are equal past sales (tap any dot) · " + (state.bpSummary || "Buyer's premium: not known")));
      ln.appendChild(msg);

      if (state.activeIdx >= 0 && state.activeIdx < sales.length) {
        updatePinAndSelection(state.activeIdx, false);
      }
      ln.setAttribute("aria-label", "Price line for " + label + ": " + countWord + " plotted at exact recorded prices from " + money(minP) + " to " + money(maxP) + ".");
    }

    var resizeTimer;
    window.addEventListener("resize", function () {
      if (!st || !st.isConnected) return;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(render, 60);
    });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(render);
    }
    window.addEventListener("load", render);

    return {
      render: render,
      setGroup: function (opts) {
        opts = opts || {};
        state.label = opts.label || "";
        state.sales = Array.isArray(opts.sales) ? opts.sales : [];
        state.plottable = !!opts.plottable;
        state.reason = opts.reason || "";
        state.bpSummary = opts.bpSummary || "";
        state.activeIdx = -1; // Always start unselected so no dot looks like a target
        state.onSelect = opts.onSelect || null;
        state.onClear = opts.onClear || null;
        render();
      },
      selectIndex: function (idx) {
        if (!state.plottable || !state.sales || !state.sales.length) return;
        state.activeIdx = (idx >= 0 && idx < state.sales.length) ? idx : -1;
        render();
        if (typeof state.onSelect === "function") state.onSelect(state.activeIdx);
      },
      clearSelection: function () {
        var pin = box ? box.querySelector(".pl-pin") : null;
        var hadPin = !!(pin && !pin.hidden);
        var hadActive = state.activeIdx >= 0;
        if (!hadPin && !hadActive) return false;
        state.activeIdx = -1;
        if (pin) {
          pin.hidden = true;
          pin.textContent = "";
        }
        if (ln) {
          [].forEach.call(ln.querySelectorAll(".pl-dot.on"), function (b) {
            b.classList.remove("on");
            b.setAttribute("aria-pressed", "false");
            if (typeof b.blur === "function") b.blur();
          });
        }
        if (typeof state.onClear === "function") state.onClear();
        return true;
      }
    };
  }

  root.PriceLine = {
    create: createPriceLine,
    money: money,
    fmtDate: fmtDate,
    fmtKm: fmtKm,
    bpShort: bpShort
  };
})(typeof window !== "undefined" ? window : globalThis);
