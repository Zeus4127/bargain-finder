/* Draws the price line on a result and names the vehicle above the verdict. It only re-shows numbers and words
   the engine has already put on the page; it works nothing out about the value. */
(function () {
  "use strict";
  function money(el) { var m = el && el.textContent.replace(/[^0-9.]/g, ""); return m ? +m : 0; }
  function dress(p) {
    if (p.classList.contains("vp")) return;
    var kid = function (s) { return [].find.call(p.children, function (e) { return e.matches(s); }); };
    var v = kid(".verdict"), n = kid(".nums");
    if (!v) return;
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
    if (!ask || !fair || !walk) return;
    if (v.matches(".bad") && ask < fair) return; /* a red flag, not a price problem: a green line would mislead */
    var lo = Math.min(ask, fair) * .8, hi = Math.max(ask, walk) * 1.08, at = function (x) { return Math.max(4, Math.min(96, (x - lo) / (hi - lo) * 100)); };
    var d = document.createElement("div"); d.className = "pline"; d.setAttribute("aria-hidden", "true");
    d.style.setProperty("--a", at(ask) + "%"); d.style.setProperty("--f", at(fair) + "%"); d.style.setProperty("--w", at(walk) + "%");
    d.style.setProperty("--s", at(ask) < 20 ? "-13px" : at(ask) > 80 ? "calc(-100% + 13px)" : "-50%");
    d.innerHTML = '<span class="al">Asking</span><i class="tr"></i><i class="fm"></i><i class="am"></i>';
    n.appendChild(d);
  }
  function all() { [].forEach.call(document.querySelectorAll("#results .panel, #itemB .panel"), dress); }
  ["results", "itemB"].forEach(function (id) { var e = document.getElementById(id); if (e) new MutationObserver(all).observe(e, { childList: true, subtree: true }); });
  all();
})();
