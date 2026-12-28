/* Puts the price line on a result and names the vehicle above the verdict. It only re-shows numbers and words
   the engine has already put on the page; it works nothing out about the value. */
(function () {
  "use strict";
  function money(el) { var m = el && el.textContent.replace(/[^0-9.]/g, ""); return m ? +m : 0; }
  function dress(p) {
    var kid = function (s) { return [].find.call(p.children, function (e) { return e.matches(s); }); };
    var v = kid(".verdict"), n = kid(".nums");
    if (!v || v.dressed) return;
    v.dressed = true;   /* on the verdict, not the panel: "Fix the details" and the type buttons redraw the answer inside the same panel */
    p.classList.remove("noname", "wait", "dont", "lined");
    p.classList.add("vp");
    if (!n) return;
    var gap = n.nextElementSibling;
    if (gap && gap.matches("p.muted") && /^Asking is/.test(gap.textContent)) gap.classList.add("vgap");
    var late = false;
    [].forEach.call(p.children, function (e) { if (e.matches(".flip")) late = true; if (late) e.classList.add("x7"); });
    var about = [].find.call(p.querySelectorAll("h3"), function (h) { return /^About this/.test(h.textContent); });
    var name = about && about.parentNode.querySelector("h3 ~ p b, h3 ~ b");
    if (name) { var c = document.createElement("div"); c.className = "vcar"; c.textContent = name.textContent; p.insertBefore(c, v); }
    else p.classList.add("noname");
    var b = n.querySelectorAll(".num b"), ask = money(b[0]), fair = money(b[1]), walk = money(b[3]);
    /* held (BF.held, put on the verdict by held.js): show what to check first, or "Don't", and no amounts whatever the asking price is */
    var hold = v.getAttribute("data-hold") || "";
    if (hold && b[3]) { if (hold !== "Don't") { b[2].previousElementSibling.textContent = "Before you offer"; p.classList.add("wait"); }
      b[2].textContent = hold; b[3].parentNode.hidden = true; p.classList.add("dont"); }
    if (hold) quiet(p);
    if (!fair || (!ask && !/^add the price/i.test(v.textContent.trim())) || (ask && !walk)) return;
    var flag = v.matches(".bad") && ask < fair;   /* a red flag, not a price problem: the whole line goes red */
    var title = name ? name.textContent : "", low = title.toLowerCase(), chip = p.querySelector(".chips [aria-pressed=true]");
    var y = +(title.match(/\b(19|20)\d\d\b/) || [0])[0];
    var x = { cat: chip && chip.dataset.cat === "car" ? "car" : "other", title: title, model: title, sub: /tinn/.test(low) ? "boat" : "" };
    var host = document.createElement("div"); host.className = "vline";
    var word = v.textContent.trim().toLowerCase(); word = word.charAt(0).toUpperCase() + word.slice(1);
    p.insertBefore(host, n); p.classList.add("lined");
    var no = word === "Add the price";   /* no price, or a stand-in like $1: show the fair price alone, not a gap or a walk-away made from it */
    if (no) { ask = 0; b[3].parentNode.hidden = true; if (gap && gap.classList.contains("vgap")) gap.hidden = true; }
    var broke = !hold && word === "Repairs first";   /* the ad says it is broken: no offer until there's a repair quote */
    if (broke) { quiet(p); b[3].parentNode.hidden = true; b[2].textContent = "Get a quote"; if (gap && gap.classList.contains("vgap")) gap.textContent = "The fair price is for one that runs."; }
    PriceLine.mount(host, { scene: PriceLine.pick(x), ask: ask, fair: fair, broke: broke, offer: broke ? 0 : money(b[2]), flag: flag, word: word, year: y });
    try { flipLine(p, fair); } catch (e) {}
  }
  /* the haggling card on those: keep the questions, faults and tips, leave out the amounts and the offer messages */
  function quiet(p) {
    var h = p.querySelector(".hag"); if (!h) return;
    [].forEach.call(h.querySelectorAll(".nums,[data-tpl=offer],[data-tpl=meet],[data-tpl=final]"), function (e) { e.remove(); });
    [].forEach.call(h.querySelectorAll("li"), function (l) { if (/meet in the middle/.test(l.textContent)) l.remove(); });
  }
  /* the short answer for someone reselling: good, only at a lower price, or skip. Same rule as the phone alerts (flipcall.js) */
  function flipLine(p, fair) {
    var L = window.BF && BF.lastFlip; if (!window.FlipCall || !L || !L.v || !L.x || p.querySelector(".resell") || Math.abs(L.v.fair - fair) > 1) return;
    var r = FlipCall.judge({ title: L.x.title, price: L.x.price || 0, km: L.x.km || 0, x: L.x }); if (r.answer === "cant") return;
    var odd = (L.v.trouble || []).filter(function (q) { return q.level === "warn"; })[0], d = document.createElement("div");
    d.className = "resell " + ({ good: "ok", maybe: "wr" }[r.answer] || "no"); d.innerHTML = "<span>To resell it</span><b></b><p></p>";
    d.children[1].textContent = r.head; d.children[2].textContent = r.line;
    if (odd && r.answer !== "skip") { var w = document.createElement("p"); w.className = "odd"; w.textContent = odd.msg; d.appendChild(w); }
    var n = p.querySelector(".advice") || p.querySelector(".nums"); n.parentNode.insertBefore(d, n.nextSibling);   // offer and walk-away first, reselling after
  }
  /* the price notes call everything with handlebars a bike: name side-by-sides and quads properly */
  function kind(p) { [].forEach.call(p.querySelectorAll("li"), function (l) { var m = /bikes like this sell/.test(l.textContent) && (/side-by-side/.test(l.textContent) ? "side-by-sides" : /\bquad\b/.test(l.textContent) ? "quads" : ""); if (m) l.innerHTML = l.innerHTML.replace("bikes like this sell", m + " like this sell"); }); }
  function all() { [].forEach.call(document.querySelectorAll("#results .panel, #itemB .panel"), function (p) { dress(p); kind(p); }); }
  ["results", "itemB"].forEach(function (id) { var e = document.getElementById(id); if (e) new MutationObserver(all).observe(e, { childList: true, subtree: true }); });
  all();
  var hero = document.getElementById("heroLine");
  if (hero) PriceLine.mount(hero, { scene: "ute", ask: 27500, fair: 35500, offer: 25600, word: "Bargain", sample: true });
})();

/* After a check the answer goes in above the paste box, so bring the top of the answer into view.
   Only after pressing Check it or picking screenshots, never while someone is fixing the details. */
(function () {
  var want = false, box = document.getElementById("results"), sheet = document.getElementById("check");
  if (!box || !sheet) return;
  function top() { sheet.scrollTop = 0; }
  document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("#readBtn")) want = true; }, true);
  document.addEventListener("change", function (e) { if (e.target.type === "file") want = true; }, true);
  new MutationObserver(function () {
    if (!want || !box.querySelector(".panel")) return;
    want = false;
    var a = document.activeElement; if (a && a.id === "paste") a.blur();
    top(); requestAnimationFrame(top); setTimeout(top, 60); setTimeout(top, 260);
  }).observe(box, { childList: true, subtree: true });
})();

/* Prices: what the auction list covers folds away so the prices themselves come first */
(function () {
  var n = document.getElementById("saleNote"); if (!n) return;
  var d = document.createElement("details"), s = document.createElement("summary"); d.className = "saleabout"; s.textContent = "1,390 real Australian auction results. What's in the list?";
  n.parentNode.insertBefore(d, n); d.appendChild(s); d.appendChild(n);
})();
