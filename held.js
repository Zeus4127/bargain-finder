/* A car with money owing, a write-off, a scam or a stolen record is "held" (BF.held in engine.js). No page may suggest a price to pay for one.
   This is the one place that takes that advice out: the saved-car box, the results, Flip Pro, the deals list and the caravan checker. */
(function () {
  "use strict";
  var B = window.BF, LINE = { "Don't": "Don't buy this one.", "Check the PPSR": "Don't offer anything until a PPSR check ($2 at ppsr.gov.au) comes back clear.", "Get it inspected": "Don't offer anything until it's been inspected for damage." };

  /* the checker app */
  if (B && B.held && typeof window.dropBox === "function") {
    var drop = window.dropBox, verdict = window.verdictBlock;
    window.dropBox = function (old, x, v) {   // the price history stays, the advice under it goes
      if (v && (v.hold || v.broken || B.held(old))) v = Object.assign({}, v, { fair: null });
      return drop.call(this, old, x, v); };
    window.verdictBlock = function (x, v) {
      var h = verdict.apply(this, arguments), hold = v && v.hold;
      return hold ? h.replace(/ A seller who has dropped once often takes an offer\./, "").replace('<div class="verdict', '<div data-hold="' + hold + '" class="verdict') : h; };
  }

  /* Flip Pro and the deals list */
  function of(x) { return x && B && B.held ? B.held(x.text ? x : { text: [x.title, x.price ? "$" + x.price : ""].join("\n"), flags: x.flags }) : ""; }
  if (window.FP && FP.deal && B && B.held) {
    var deal = FP.deal, most = FP.maxBuy;
    FP.deal = function (x) { var d = deal.apply(this, arguments), h = d && of(x); if (h) { d.star = false; d.major = d.major || 1; d.head = h === "Don't" ? "Don't buy it" : h + " first"; d.line = LINE[h]; } return d; };
    FP.maxBuy = function (x) { return of(x) ? 0 : most.apply(this, arguments); };
  }
  if (window.UM && UM.rank && B && B.held) {
    var rank = UM.rank, says = UM.headline;
    UM.rank = function (list) {
      var r = rank.apply(this, arguments), held = {}; if (!r || !r.top) return r;
      (list || []).forEach(function (x) { var h = of(x); if (h) held[x.id] = h; });
      r.top.concat(r.rest || []).forEach(function (q) { if (held[q.id]) { q.hold = held[q.id]; q.tier = "careful"; } });
      r.rest = (r.rest || []).concat(r.top.filter(function (q) { return q.hold; })); r.top = r.top.filter(function (q) { return !q.hold; });
      return r; };
    UM.headline = function (q) { return q && q.hold ? LINE[q.hold] : says.apply(this, arguments); };
  }

  /* the caravan checker: it reads its own ads, so the car checker's words are only fetched when an ad has one of these in it */
  if (!document.getElementById("aPaste")) return;
  var RISK = /stol+en|theft|financ|owing|owed|\bowe|loan|lender|encumb|writ+en|wrote|write|wovr|flood|water|submerg|roll|fire|burn|airbag|scam|gift ?card|overseas|deposit/i, wait = null, known = {};
  function load() {
    return wait = wait || ["duty.js", "guide.js", "sales.js", "engine.js"].reduce(function (p, f) { return p.then(function () { return new Promise(function (ok, no) { var s = document.createElement("script"); s.src = f; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }); }, Promise.resolve()).then(function () { B = window.BF; }).catch(function () { wait = null; });
  }
  function hold(text) {
    text = String(text || ""); if (!RISK.test(text)) return "";
    if (text in known) return known[text];
    if (!B || !B.held) { load().then(mark); return "?"; }   // not known yet: show no amounts until it is
    return known[text] = B.held(B.parse(text)); }
  function put(offer, walk, h, box) {
    if (!offer || !walk) return; var o = offer.parentNode, w = walk.parentNode, say = h === "?" ? "Checking the ad" : h, label = o.querySelector("span"), p = box && box.querySelector(".heldline");
    var top = box && box.querySelector(".verdict"), head = h === "Don't" ? "DON'T BUY" : h === "?" ? "CHECKING THE AD" : "CHECK FIRST"; if (h && top && top.textContent !== head) { top.textContent = head; top.className = "verdict bad"; }   // never "great deal"
    if (h) { if (label.textContent !== "Before you offer") label.textContent = "Before you offer"; if (offer.textContent !== say) offer.textContent = say; if (!w.hidden) { w.hidden = true; w.style.display = "none"; }
      if (box && LINE[h] && (p || box.textContent.indexOf(LINE[h]) < 0)) { if (!p) { p = document.createElement("p"); p.className = "heldline"; p.style.cssText = "font-weight:700;color:#A3271D"; o.style.gridColumn = "1/-1"; o.parentNode.parentNode.insertBefore(p, o.parentNode.nextSibling); } if (p.textContent !== LINE[h]) p.textContent = LINE[h]; } }
    else if (p) p.remove(); }
  function cells(box) { var c = {}; [].forEach.call(box.querySelectorAll(".num"), function (n) { var k = n.querySelector("span"), v = n.querySelector("b"); if (k && v) c[k.textContent.trim().toLowerCase()] = v; }); return c; }
  /* a saved van keeps no ad words, so the answer is saved with it, and every list and card that prices it says so */
  if (typeof window.evaluate === "function") { var price = window.evaluate;
    window.evaluate = function (v) { var r = price.apply(this, arguments), h = v && v.held; if (r && LINE[h]) { r.verdict = h === "Don't" ? "DON'T BUY" : "CHECK FIRST"; r.cls = "bad"; r.fits = false; r.flags = [["bad", LINE[h]]].concat(r.flags || []); } return r; }; }
  if (saved().some(function (r) { return r.held; })) setTimeout(function () { try { window.renderAll(); } catch (e) {} }, 0);   // the list was drawn before this file loaded
  function saved() { try { return rows; } catch (e) { return []; } }   // eslint-disable-line no-undef
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("button"), app = b && b.closest("#aCheck"), box = document.getElementById(app ? "aPaste" : "paste"), h; if (!b || !box || b.closest("[data-van]")) return;
    h = hold(box.value); if (!LINE[h]) return; var had = saved().map(function (r) { return r._id; }), done = false;
    [0, 150, 600].forEach(function (ms) { setTimeout(function () { if (done) return;
      saved().forEach(function (r) { if (had.indexOf(r._id) < 0) { r.held = h; done = true; } });
      if (done) { try { window.saveLocal(); window.renderAll(); } catch (x) {} } }, ms); });
  }, true);
  var opened = "";
  document.addEventListener("click", function (e) { var r = e.target.closest && e.target.closest("[data-van]"); if (r) opened = r.dataset.van; }, true);
  function row() {   // the saved van on screen
    var all = saved(), t = (document.getElementById("aVanTitle") || {}).textContent || "";
    var like = all.filter(function (r) { return t.trim() === (String(r.brand || "").replace(" (US import)", "") + " " + (r.model || "")).trim(); });
    return like.filter(function (r) { return r._id === opened; })[0] || like[0]; }
  function mark() {
    var $ = function (i) { return document.getElementById(i); }, c, r;
    if ($("aRes") && !$("aRes").hidden) { c = cells($("aRes")); put(c["opening offer"] || c["before you offer"], c["walk away above"], hold($("aPaste").value), $("aRes")); }
    if ($("r_offer") && $("paste")) { var h = hold($("paste").value), l = $("r_offer").parentNode.querySelector("span"); if (h) put($("r_offer"), $("r_walk"), h); else if (l.textContent === "Before you offer") { l.textContent = "Opening offer"; $("r_walk").parentNode.hidden = false; $("r_walk").parentNode.style.display = ""; } }
    if ($("aVanBody") && $("aVanBody").firstChild && (r = row())) { c = cells($("aVanBody")); put(c["opening offer"] || c["before you offer"], c["walk away above"], r.held || hold([r.text, r.notes].filter(Boolean).join("\n")), $("aVanBody").querySelector(".panel")); }
  }
  new MutationObserver(mark).observe(document.body, { childList: true, characterData: true, subtree: true });
  mark();
})();
