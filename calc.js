(function () {
"use strict";
var $ = function (id) { return document.getElementById(id); };
var money = BFS.money, esc = BFS.esc, load = BFS.load, FLIP = BFS.FLIP;
/* PROFIT CALCULATOR: Flip Pro's own maths (flippro.js + undermarket.js) */
  var cat = "car", st = { Buy: 14500, Sell: 24000, Km: 60 }, TOP = { Buy: 500000, Sell: 500000, Km: 5000 }, LOW = { Buy: 100, Sell: 100, Km: 0 };
  var fmt = function (n) { return Math.round(n).toLocaleString("en-AU"); };
  function show(k, skipTyped) {   // keep the slider and the typed box in step
    $("c" + k).value = st[k];
    if (!skipTyped) $("n" + k).value = fmt(st[k]);
  }
  ["Buy", "Sell", "Km"].forEach(function (k) {
    $("c" + k).addEventListener("input", function () { st[k] = +this.value; show(k); calc(); });
    $("n" + k).addEventListener("input", function () {
      var n = parseInt(this.value.replace(/[^\d]/g, ""), 10);
      if (isNaN(n)) return;
      st[k] = Math.max(LOW[k], Math.min(TOP[k], n)); if (/^\s*[-\u2212]/.test(this.value)) st[k] = LOW[k];
      var c = document.getElementById("cLim"), slip = st[k] !== n || /^\s*[-\u2212]/.test(this.value), pre = k === "Km" ? "" : "$";
      if (!c && slip) { c = document.createElement("p"); c.id = "cLim"; c.setAttribute("role", "alert"); c.style.cssText = "margin:0;color:#A3271D;font-weight:600"; }
      if (c) { if (slip) { this.closest(".field").after(c); c.textContent = "That goes from " + pre + fmt(LOW[k]) + " to " + pre + fmt(TOP[k]) + (pre ? "" : " km") + ", so we've used " + pre + fmt(st[k]) + (pre ? "" : " km") + "."; } else c.remove(); }
      show(k, true); calc();
    });
    $("n" + k).addEventListener("blur", function () { show(k); });
    $("n" + k).addEventListener("focus", function () { var el = this; setTimeout(function () { try { el.select(); } catch (e) {} }, 0); });
    $("n" + k).addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); this.blur(); } });
  });
  $("cWork").addEventListener("input", calc); $("cEng").addEventListener("input", calc);
  [].forEach.call(document.querySelectorAll("[data-cat]"), function (b) { b.onclick = function () {
    cat = b.dataset.cat; $("engF").hidden = cat !== "car"; [].forEach.call(document.querySelectorAll("[data-cat]"), function (o) { o.setAttribute("aria-pressed", o === b); });
    var d = { car: [14500, 24000], caravan: [17000, 27000], trailer: [750, 1450], boat: [6500, 11000], bike: [3800, 6200] }[cat];
    st.Buy = d[0]; st.Sell = d[1]; show("Buy"); show("Sell"); calc(); }; });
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
    var big = $("cRoi"); big.textContent = (profit < 0 ? "−" : "") + money(Math.abs(Math.round(profit)));
    var star = under >= 0.3 && profit >= o.minProfit, tag = $("cTag"), ret = Math.round(roi * 100) + "% return";
    $("fpRes").className = "res " + (profit >= o.minProfit ? "good" : profit > 0 ? "thin" : "loss");
    tag.innerHTML = star ? "<b>Buy</b>" + ret + " · " + Math.round(under * 100) + "% under market" : profit < o.minProfit ? (profit > 0 ? "Only " + money(profit) + ": not worth the effort" : "You'd lose money on this one") : ret + " · " + Math.round(under * 100) + "% under market";
    var parts = [["You pay", buy, "b"], ["Costs and fees", costs, "c"], ["Profit", Math.max(0, profit), "p"]], tot = parts.reduce(function (a, q) { return a + q[1]; }, 0) || 1;
    $("cOf").textContent = profit < 0 ? "You'd spend " + money(buy + costs) + " to get " + money(sale) + " back" : "Where the " + money(sale) + " sale price goes";
    $("cSplit").innerHTML = parts.map(function (q) { return '<div class="' + q[2] + '" style="width:' + (q[1] / tot * 100).toFixed(1) + '%"></div>'; }).join("");
    $("cKey").innerHTML = parts.map(function (q) { return '<span><i class="' + q[2] + '"></i>' + q[0] + " <b>" + money(q[1]) + "</b></span>"; }).join("");
    var line = function (r, cls) { return '<tr class="' + (cls || "") + '"><th scope="row">' + esc(r[0]) + (r[2] ? "<small>" + esc(r[2]) + "</small>" : "") + "</th><td>" + r[1] + "</td></tr>"; };
    $("cTab").innerHTML = line(["Likely sale price", money(sale), "These sell for " + money(sell) + ", less " + o.haggle + "% for haggling"], "in") + line(["You pay", neg(buy), ""]) +
      rows.map(function (r) { return line([r[0], neg(r[1]), r[2]]); }).join("") +
      line(["Net profit", (profit < 0 ? "−" : "") + money(Math.abs(Math.round(profit))), ""], "t" + (profit < 0 ? " neg" : ""));
  }
  /* Came from "Reselling it?" on the front page: start with that ad's asking and fair price, not the sample */
  try { var ad = JSON.parse(sessionStorage.getItem("bf_resell") || "null"); sessionStorage.removeItem("bf_resell");
    if (ad && ad.buy > 0 && ad.sell > 0) {
      var tab = document.querySelector('[data-cat="' + String(ad.cat).replace(/[^a-z]/g, "") + '"]'); if (tab) tab.click();
      st.Buy = Math.max(LOW.Buy, Math.min(TOP.Buy, ad.buy)); st.Sell = Math.max(LOW.Sell, Math.min(TOP.Sell, ad.sell)); show("Buy"); show("Sell");
      var from = document.createElement("p"); from.className = "from-ad"; from.style.cssText = "margin:0 0 12px;font-weight:600"; from.textContent = "From the ad you just checked" + (ad.name ? ": " + ad.name : "") + ". You pay is the asking price, and the sale price is our fair price."; $("calcIn").insertBefore(from, $("calcIn").firstChild);
      if (cat === "car" && typeof ad.eng === "string") {   // the duty rate follows the ad's engine
        if (ad.eng) $("cEng").value = { "V8": "V8", "5 or 6 cylinders": "6 cylinder", "hybrid or electric": "hybrid" }[ad.eng] || "4 cylinder";
        else from.textContent += " The ad doesn't say what engine it has, so pick it below. It changes the duty."; }
    } } catch (e) {}
  calc();
})();
