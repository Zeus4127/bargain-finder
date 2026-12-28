(function () {
"use strict";
var $ = function (id) { return document.getElementById(id); };
var money = BFS.money, esc = BFS.esc, load = BFS.load, FLIP = BFS.FLIP;
/* PROFIT CALCULATOR: Flip Pro's own maths (flippro.js + undermarket.js) */
  var cat = "car", st = { Buy: 14500, Sell: 24000, Km: 60 }, TOP = { Buy: 500000, Sell: 500000, Km: 5000 }, LOW = { Buy: 100, Sell: 100, Km: 0 };
  var held = "", fromAd = false, need = { Buy: false, Sell: false };   // held: the ad has a red flag, never "Buy". need: this amount is still only an example
  var fmt = function (n) { return Math.round(n).toLocaleString("en-AU"); };
  function show(k, skipTyped) {   // keep the slider and the typed box in step
    $("c" + k).value = st[k];
    if (!skipTyped) $("n" + k).value = fmt(st[k]);
  }
  ["Buy", "Sell", "Km"].forEach(function (k) {
    $("c" + k).addEventListener("input", function () { st[k] = +this.value; mine(k); show(k); calc(); });
    $("n" + k).addEventListener("input", function () {
      var n = parseInt(this.value.replace(/[^\d]/g, ""), 10);
      if (isNaN(n)) return;
      st[k] = Math.max(LOW[k], Math.min(TOP[k], n)); if (/^\s*[-\u2212]/.test(this.value)) st[k] = LOW[k];
      var c = document.getElementById("cLim"), slip = st[k] !== n || /^\s*[-\u2212]/.test(this.value), pre = k === "Km" ? "" : "$";
      if (!c && slip) { c = document.createElement("p"); c.id = "cLim"; c.setAttribute("role", "alert"); c.style.cssText = "margin:0;color:#A3271D;font-weight:600"; }
      if (c) { if (slip) { this.closest(".field").after(c); c.textContent = "That goes from " + pre + fmt(LOW[k]) + " to " + pre + fmt(TOP[k]) + (pre ? "" : " km") + ", so we've used " + pre + fmt(st[k]) + (pre ? "" : " km") + "."; } else c.remove(); }
      mine(k); show(k, true); calc();
    });
    $("n" + k).addEventListener("blur", function () { show(k); });
    $("n" + k).addEventListener("focus", function () { var el = this; setTimeout(function () { try { el.select(); } catch (e) {} }, 0); });
    $("n" + k).addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); this.blur(); } });
  });
  $("cWork").addEventListener("input", calc); $("cEng").addEventListener("input", calc);
  [].forEach.call(document.querySelectorAll("[data-cat]"), function (b) { b.onclick = function () {
    cat = b.dataset.cat; $("engF").hidden = cat !== "car"; [].forEach.call(document.querySelectorAll("[data-cat]"), function (o) { o.setAttribute("aria-pressed", o === b); });
    var d = { car: [14500, 24000], caravan: [17000, 27000], trailer: [750, 1450], boat: [6500, 11000], bike: [3800, 6200] }[cat];
    st.Buy = d[0]; st.Sell = d[1]; if (fromAd) need = { Buy: true, Sell: true }; show("Buy"); show("Sell"); calc(); }; });
  function mine(k) { if (k !== "Km") need[k] = false; }   // the person put in their own amount
  var neg = function (n) { return Math.round(n) ? "−" + money(n) : money(0); };
  function calc() {
    var buy = st.Buy, sell = st.Sell, km = st.Km, work = $("cWork").checked;
    if (!window.FP || !window.UM) { load(FLIP).then(calc).catch(function () { $("cTag").textContent = "Couldn't start the calculator. Try reloading the page."; }); return; }
    var o = FP.DEFAULTS, x = { title: work ? "needs work" : "", text: "", engine: cat === "car" ? $("cEng").value : "", distKm: km, loc: "" };
    var est = UM.estimateCosts(x, cat, sell, {}), gov = FP.govtCosts(cat, buy, o, x), sale = sell * (1 - o.haggle / 100);
    var fees = FP.PLATFORMS.map(function (p) { return [FP.sellFee(p[0], cat, sale, o), p[1]]; }).filter(function (f) { return f[0] != null; }).sort(function (a, b) { return a[0] - b[0]; });
    var fee = fees.length ? fees[0][0] : 0, tow = !(cat === "car" || cat === "bike");
    // every cost, in the order the money goes out: [name, amount, note]
    var rows = [["Travel" + (tow ? " and towing" : ""), est.travel, km ? fmt(km) + " km to " + (tow ? "tow it home" : "pick it up") : "No distance set"]]
      .concat(est.parts ? [["Repairs set aside", est.parts, "15% of what these sell for, because it needs work"]] : [])
      .concat(gov.map(function (g) { return [g.name, g.n, g.note ? g.note : ""]; }))
      .concat(fees.length ? [["Selling fee", fee, "Cheapest place to list: " + fees[0][1]]] : []);
    var costs = rows.reduce(function (a, r) { return a + r[1]; }, 0), profit = sale - buy - costs, roi = profit / (buy + costs - (fees.length ? fee : 0)), under = 1 - buy / sell;   // return is on money laid out before the sale, as in the app
    var ex = need.Buy || need.Sell;   // no profit figure from an example amount
    var big = $("cRoi"); big.textContent = ex ? "Not yet" : (profit < 0 ? "−" : "") + money(Math.abs(Math.round(profit)));
    var star = !held && !ex && under >= 0.3 && profit >= o.minProfit, tag = $("cTag"), ret = Math.round(roi * 100) + "% return";
    $("fpRes").className = "res " + (held ? "loss" : ex ? "thin" : profit >= o.minProfit ? "good" : profit > 0 ? "thin" : "loss");
    tag.innerHTML = held ? "<b>" + (held === "Don't" ? "Don't buy it" : held + " first") + "</b>" + (held === "Don't" ? "" : ex ? "Example amounts only" : ret + (held === "Get a repair quote" ? " before repairs" : " if it checks out")) : ex ? "<b>Example only</b>Put in " + (need.Buy && need.Sell ? "both amounts" : need.Buy ? "what you'd pay" : "what it would sell for") : star ? "<b>Buy</b>" + ret + " · " + Math.round(under * 100) + "% under market" : profit < o.minProfit ? (profit > 0 ? "Only " + money(profit) + ": not worth the effort" : "You'd lose money on this one") : ret + " · " + Math.round(under * 100) + "% under market";
    var parts = [["You pay", buy, "b"], ["Costs and fees", costs, "c"], ["Profit", Math.max(0, profit), "p"]], tot = parts.reduce(function (a, q) { return a + q[1]; }, 0) || 1;
    $("cOf").textContent = ex ? "Put in your own amounts to see the profit" : profit < 0 ? "You'd spend " + money(buy + costs) + " to get " + money(sale) + " back" : "Where the " + money(sale) + " sale price goes";
    $("cSplit").innerHTML = ex ? "" : parts.map(function (q) { return '<div class="' + q[2] + '" style="width:' + (q[1] / tot * 100).toFixed(1) + '%"></div>'; }).join("");
    $("cKey").innerHTML = ex ? "" : parts.map(function (q) { return '<span><i class="' + q[2] + '"></i>' + q[0] + " <b>" + money(q[1]) + "</b></span>"; }).join("");
    var line = function (r, cls) { return '<tr class="' + (cls || "") + '"><th scope="row">' + esc(r[0]) + (r[2] ? "<small>" + esc(r[2]) + "</small>" : "") + "</th><td>" + r[1] + "</td></tr>"; };
    $("cTab").innerHTML = line(["Likely sale price", money(sale), "These sell for " + money(sell) + ", less " + o.haggle + "% for haggling"], "in") + line(["You pay", neg(buy), ""]) +
      rows.map(function (r) { return line([r[0], neg(r[1]), r[2]]); }).join("") +
      line(["Net profit", ex ? "Not yet" : (profit < 0 ? "−" : "") + money(Math.abs(Math.round(profit))), ""], "t" + (profit < 0 && !ex ? " neg" : ""));
  }
  /* Came from "Reselling it?" on the front page: start with that ad's asking and fair price, not the sample.
     A number the ad didn't give stays an example, and gets no verdict until it's changed. */
  try { var hash = /^#ad=(.+)/.exec(location.hash), ad = hash && JSON.parse(decodeURIComponent(hash[1]));
    if (ad) {
      if (["Don't", "Check the PPSR", "Get it inspected", "Get a repair quote"].indexOf(ad.hold) > -1) held = ad.hold;
      var tab = document.querySelector('[data-cat="' + String(ad.cat).replace(/[^a-z]/g, "") + '"]'); if (tab) tab.click();
      fromAd = true; need = { Buy: !(ad.buy > 0), Sell: !(ad.sell > 0) };
      if (!need.Buy) st.Buy = Math.max(LOW.Buy, Math.min(TOP.Buy, ad.buy));
      if (!need.Sell) st.Sell = Math.max(LOW.Sell, Math.min(TOP.Sell, ad.sell));
      show("Buy"); show("Sell");
      var from = document.createElement("p"); from.className = "from-ad"; from.style.cssText = "margin:0 0 12px;font-weight:600";
      from.textContent = "From the ad you just checked" + (ad.name ? ": " + String(ad.name).slice(0, 80) : "") + ". " +
        (need.Buy && need.Sell ? "We don't have a price for it, so both amounts below are only examples. Put in your own." :
         need.Sell ? "You pay is the asking price. We don't know what these sell for, so that amount is only an example. Put in your own." :
         need.Buy ? "The sale price is our fair price. The ad has no real asking price, so You pay is only an example. Put in your own." :
         "You pay is the asking price, and the sale price is our fair price.") +
        (held === "Don't" ? " That ad has a red flag: don't buy it." : held === "Get a repair quote" ? " It needs repairs. Get a quote before you offer anything." : held ? " That ad has a red flag. " + held + " before you offer anything." : "");
      $("calcIn").insertBefore(from, $("calcIn").firstChild);
      if (cat === "car" && typeof ad.eng === "string") {   // the duty rate follows the ad's engine
        if (ad.eng) $("cEng").value = { "V8": "V8", "5 or 6 cylinders": "6 cylinder", "hybrid or electric": "hybrid" }[ad.eng] || "4 cylinder";
        else from.textContent += " The ad doesn't say what engine it has, so pick it below. It changes the duty."; }
    } } catch (e) {}
  calc();
})();
