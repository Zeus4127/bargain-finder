/* Number boxes: a minus price, a year of 0 or a 400 ft van is a typing slip. It's never used in a sum: the box says what to check, the old
   answer is put away until it's fixed, and it can't be saved. Blank is always fine. */
(function () {
  "use strict";
  var NEXT = new Date().getFullYear() + 1, BIG = 5000000;
  var YEAR = [1900, NEXT, "year"], VAN = [1950, NEXT, "year"], ASK = [0, BIG, "price", "$"], COST = [0, BIG, "amount", "$"], KM = [0, 2000000, "kilometres"], PCT = [0, 100, "percentage"];
  var RULE = { aYear: VAN, f_year: VAN, aLen: [8, 60, "length", "", " ft"], f_len: [8, 60, "length", "", " ft"], aSolar: [0, 5000, "solar", "", " W"], f_solar: [0, 5000, "solar", "", " W"],
    aAskP: ASK, f_ask: ASK, iPrice: ASK, mPrice: ASK, mAsked: ASK, price: ASK, iYear: YEAR, year: YEAR, iKm: KM, km: KM, umPerKm: [0, 20, "rate", "$"], umTowPerKm: [0, 20, "rate", "$"],
    umMinUnder: PCT, umNeeds: PCT, umDead: PCT, ebayPct: PCT, ebayPctOver4k: PCT, haggle: PCT, qldDutyPer100: [0, 20, "rate", "$"], meHourly: [0, 1000, "rate", "$"] };
  var HIDE = [[/^a(Year|Len|AskP|Solar)$/, "#aRes"], [/^f_/, "#r_verdict,.result .nums,#r_flags"], [/^i[A-Z]/, "#result"]];
  function name(e) { return e.id || e.getAttribute("data-k") || e.getAttribute("data-o") || ""; }
  function rule(e) { return RULE[name(e)] || COST; }
  function num(e) { return e && e.tagName === "INPUT" && e.type === "number"; }
  function odd(e) { if (e.validity && e.validity.badInput) return true; if (e.value === "") return false; var r = rule(e), v = +e.value; return !(v >= r[0] && v <= r[1]); }
  function say(e, bad) {
    var box = e.closest("label") || e, id = "lim_" + (name(e) || "x"), n = box.querySelector && box !== e ? box.querySelector(".lim") : null;
    if (!bad) { if (n) n.remove(); e.removeAttribute("aria-invalid"); return; }
    var r = rule(e), f = function (x) { return (r[3] || "") + (r[2] === "year" ? x : x.toLocaleString("en-AU")) + (r[4] || ""); };
    e.setAttribute("aria-invalid", "true");
    if (!n && box !== e) { n = document.createElement("span"); n.className = "lim"; n.id = id; n.setAttribute("role", "alert"); n.style.cssText = "display:block;margin-top:4px;color:#A3271D;font-size:1rem;font-weight:600;line-height:1.35;text-transform:none;letter-spacing:0"; box.appendChild(n); }
    var t = "Check the " + r[2] + ". It should be between " + f(r[0]) + " and " + f(r[1]) + "."; if (n && n.textContent !== t) n.textContent = t;
  }
  function put(e) {   // hide the answer while any of its boxes is wrong
    HIDE.forEach(function (h) { if (!h[0].test(e.id)) return; var bad = [].some.call(document.querySelectorAll("input[type=number]"), function (x) { return h[0].test(x.id) && (odd(x) || (/^f_(year|len)$/.test(x.id) && x.value === "")); });
      [].forEach.call(document.querySelectorAll(h[1]), function (o) { o.style.visibility = bad ? "hidden" : ""; }); });
  }
  function look(e) { var bad = odd(e); say(e, bad); put(e); return bad; }
  ["input", "change"].forEach(function (k) { window.addEventListener(k, function (ev) { var e = ev.target; if (num(e) && look(e)) ev.stopImmediatePropagation(); }, true); });
  window.addEventListener("click", function (ev) {
    var b = ev.target.closest && ev.target.closest("button"); if (!b || b.matches(".ghost,.chip,.linkbtn,[data-go],[data-act=skip]") || /^read/i.test(b.textContent.trim())) return;
    var area = b.closest("form,dialog,.card,.panel,section,#results") || document.body, first = null;
    if (b.id === "aSave") area = document.getElementById("aRes").parentElement;
    if (b.id === "saveBtn") area = b.closest("section");
    [].forEach.call(area.querySelectorAll("input[type=number]"), function (e) { if (e.offsetParent && odd(e)) { look(e); first = first || e; } });
    if (first) { ev.stopImmediatePropagation(); ev.preventDefault(); first.focus(); }
  }, true);
  document.addEventListener("click", function () { setTimeout(function () { [].forEach.call(document.querySelectorAll("input[type=number]"), function (e) { if (e.value !== "" || e.getAttribute("aria-invalid")) look(e); }); }, 60); });   // boxes filled in from an ad
})();
