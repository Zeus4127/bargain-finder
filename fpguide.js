/* Flip Pro only knew sold prices the person had added, so most ads came back "Not enough data".
   Until there are sold prices, this shows the checker's own price guide answer, and says where it came from. */
(function () {
  "use strict";
  var box = document.getElementById("result"), G = function (id) { var e = document.getElementById(id); return e ? e.value.trim() : ""; };
  if (!box || !window.FlipCall || !window.BF) return;
  function num(s) { return +String(s).replace(/[^\d.]/g, "") || 0; }
  function esc(s) { return String(s).replace(/[&<>]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]; }); }
  function show() {
    if (box.querySelector(".resell") || !/^\s*Not enough data/i.test(box.textContent)) return;
    var t = G("iTitle"), y = G("iYear"), ad = G("paste"), r;
    if (!t) return;
    if (y && t.indexOf(y) < 0) t = y + " " + t;
    try { r = FlipCall.judge({ title: t, price: num(G("iPrice")), km: num(G("iKm")), text: [t, G("iPrice") ? "$" + num(G("iPrice")) : "", G("iKm") ? num(G("iKm")) + " km" : "", ad].filter(Boolean).join("\n") }); } catch (e) { return; }
    if (!r || r.answer === "cant") return;
    var d = document.createElement("div"), n = "";
    d.className = "resell " + (r.answer === "good" ? "" : r.answer === "maybe" ? "wr" : "no");
    if (r.worth) n = '<div class="fp-n"><div><i>Sells for about</i><strong>' + FlipCall.cash(r.worth) + '</strong></div>' + (r.max ? '<div><i>Pay no more than</i><strong>' + FlipCall.cash(r.max) + '</strong></div>' : "") + (r.offer ? '<div><i>Offer first</i><strong>' + FlipCall.cash(r.offer) + "</strong></div>" : "") + "</div>";
    d.innerHTML = "<span>From our price guide</span><b>" + esc(r.head) + "</b><p>" + esc(r.line) + "</p>" + n + (r.worth ? "<p>Typical costs are taken off. Your drive isn't, and neither are the costs you type in here.</p>" : "");
    var c = box.firstElementChild || box; c.insertBefore(d, c.firstChild); box.classList.add("guided");
  }
  new MutationObserver(function () { if (!box.querySelector(".resell")) { box.classList.remove("guided"); show(); } }).observe(box, { childList: true, subtree: true });
  show();
})();
