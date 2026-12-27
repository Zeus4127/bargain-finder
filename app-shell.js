/* The shared frame: see app-shell.css. On the checker it only opens the tab named in the address, so the bottom tabs
   on Flip Pro and Caravans land on the right screen. */
(function () {
  "use strict";
  var B = document.body, app = document.getElementById("app"), fp = B.classList.contains("fp"), van = app && app.querySelector(".tabs2");
  if (!fp && !van) {
    var open = function () {
      var t = document.querySelector('.tabs [data-go="' + ({ check: "home", history: "saved", prices: "prices", more: "more" })[location.hash.slice(1)] + '"]');
      if (t) { t.click(); history.replaceState(null, "", location.pathname + location.search); }
    };
    open(); addEventListener("hashchange", open);
    /* the questions show five at a time, with the rest one tap away */
    var faq = document.getElementById("faq"), q = faq ? faq.querySelectorAll("details") : [];
    if (q.length > 7) {
      [].forEach.call(q, function (d, i) { if (i > 4) d.classList.add("hidq"); });
      faq.classList.add("few");
      var all = document.createElement("button"); all.type = "button"; all.id = "faqAll"; all.className = "btn ghost"; all.textContent = "Show all " + q.length + " questions";
      all.onclick = function () { faq.classList.remove("few"); all.remove(); };
      faq.appendChild(all);
    }
    return;
  }
  if (B.classList.contains("cw")) return;   // Caravans in a browser has the website's own menu
  var ic = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' + d + "</svg>"; };
  var T = [["app.html#check", "Check", '<circle cx="11" cy="11" r="7"/><path d="M21 21l-5-5"/>'],
    ["app.html#history", "History", '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>'],
    ["app.html#prices", "Prices", '<path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>'],
    ["caravan.html", "Caravans", '<rect x="2" y="7" width="16" height="10" rx="2"/><path d="M18 14h4M6 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4z"/>'],
    ["app.html#more", "More", '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>']];
  var here = van ? 3 : 4, host = van ? app : B;
  var top = document.createElement("div"); top.className = "sh-top";
  top.innerHTML = '<a href="app.html#check" aria-label="Bargain Finder, back to the checker">Bargain <i>Finder</i></a><span>' + (van ? "Caravans" : "Flip Pro") + "</span>";
  var nav = document.createElement("nav"); nav.className = "sh-nav"; nav.setAttribute("aria-label", "Main sections");
  nav.innerHTML = T.map(function (t, i) { return '<a href="' + t[0] + '"' + (i === here ? ' aria-current="page"' : "") + ">" + ic(t[2]) + t[1] + "</a>"; }).join("");
  var sub = van || document.querySelector("nav.tabs");
  B.classList.add("sh"); sub.classList.add("sh-sub");
  host.insertBefore(sub, host.firstChild); host.insertBefore(top, sub); host.appendChild(nav);
  sub.addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) sub.scrollTo({ left: b.offsetLeft - (sub.clientWidth - b.offsetWidth) / 2, behavior: "smooth" }); });
  var fab = van && document.getElementById("aFab");
  if (fab) {
    var bar = document.createElement("div"); bar.className = "sh-bar";
    bar.innerHTML = "<div><b>Check a van</b><small>fair price in seconds</small></div>";
    fab.parentNode.insertBefore(bar, fab); bar.appendChild(fab);
  }
})();
