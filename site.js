/* Bargain Finder: shared navigation, footer and basic helpers. */
(function () {
  "use strict";
  var root = document.documentElement;
  ["pal", "band", "lay", "photo", "depth", "font", "menu"].forEach(function (k) {
    root.removeAttribute("data-" + k);
  });
  try { localStorage.removeItem("bf9_look"); } catch (e) {}

  var PAGES = [
    ["index.html", "Home", '<path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'],
    ["index.html#past-sales", "Past sales", '<path d="M4 19h16M4 13h16M4 7h16"/>'],
    ["deals.html", "Saved lists", '<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M3 9h18M9 9v11"/>'],
    ["guides.html", "Checklists", '<path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9"/>'],
    ["caravan.html", "Caravans", '<path d="M3 16V8a2 2 0 0 1 2-2h11a4 4 0 0 1 4 4v6H3z"/><path d="M20 16h2"/><circle cx="9" cy="17" r="2"/>'],
    ["questions.html", "Questions", '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.7M12 17h.01"/>'],
    ["get-app.html", "Phone app", '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>']
  ];
  var here = (location.pathname.split("/").pop() || "index.html");

  function icon(p) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + "</svg>";
  }
  var brand = '<a class="brand" href="index.html"><span class="bt">Bargain <em>Finder</em></span></a>';

  function buildMenu() {
    var side = document.createElement("aside");
    side.className = "side";
    side.id = "side";
    side.innerHTML = brand +
      '<button type="button" class="side-x" aria-label="Close menu">Close &times;</button>' +
      '<nav aria-label="Pages">' +
      PAGES.map(function (p) {
        return '<a href="' + p[0] + '"' + (p[0] === here ? ' aria-current="page"' : "") + ">" + icon(p[2]) + p[1] + "</a>";
      }).join("") +
      '</nav><div class="foot"><a class="nav-cta" href="flip-pro.html">QLD &amp; NSW costs</a></div>';

    var top = document.createElement("header");
    top.className = "topbar";
    top.innerHTML = brand + '<button type="button" aria-controls="side" aria-expanded="false">Menu</button>';

    document.body.insertBefore(side, document.body.firstChild);
    document.body.insertBefore(top, document.body.firstChild);

    var mb = top.querySelector("button");
    mb.onclick = function (e) {
      e.stopPropagation();
      var o = side.classList.toggle("open");
      mb.setAttribute("aria-expanded", o);
    };
    side.querySelector(".side-x").onclick = function () {
      side.classList.remove("open");
      mb.setAttribute("aria-expanded", "false");
    };
    document.addEventListener("click", function (e) {
      if (side.classList.contains("open") && !side.contains(e.target)) {
        side.classList.remove("open");
        mb.setAttribute("aria-expanded", "false");
      }
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        if (side.classList.contains("open")) {
          side.classList.remove("open");
          mb.setAttribute("aria-expanded", "false");
        } else if (typeof window.__bfClosePriceLine === "function") {
          window.__bfClosePriceLine();
        }
      }
    });
  }

  function closeOpenOverlay() {
    var openDialog = document.querySelector("dialog[open]");
    if (openDialog) {
      try { openDialog.close(); } catch (e) { openDialog.removeAttribute("open"); }
      return true;
    }
    var modal = document.querySelector('[role="dialog"]:not([hidden]),[aria-modal="true"]:not([hidden])');
    if (modal) {
      var closeBtn = modal.querySelector('[data-close],[aria-label*="Close" i],button.close');
      if (closeBtn) closeBtn.click();
      else modal.hidden = true;
      return true;
    }
    var dp = document.querySelector(".dp.open");
    if (dp) {
      dp.classList.remove("open");
      return true;
    }
    var side = document.getElementById("side");
    if (side && side.classList.contains("open")) {
      side.classList.remove("open");
      var mb = document.querySelector(".topbar button[aria-controls='side']");
      if (mb) mb.setAttribute("aria-expanded", "false");
      return true;
    }
    if (typeof window.__bfClosePriceLine === "function" && window.__bfClosePriceLine()) {
      return true;
    }
    var pin = document.querySelector(".pl-pin:not([hidden])");
    if (pin) {
      pin.hidden = true;
      pin.textContent = "";
      [].forEach.call(document.querySelectorAll(".pl-dot.on,.pl-mrow.on"), function (b) {
        b.classList.remove("on");
        b.setAttribute("aria-pressed", "false");
      });
      return true;
    }
    var openDetails = document.querySelector("details[open]");
    if (openDetails) {
      openDetails.open = false;
      return true;
    }
    return false;
  }

  window.__appBack = closeOpenOverlay;

  var SHARED_DRAFT_KEY = "bf_shared_draft_v1";

  function parseSharedText(raw) {
    var text = String(raw == null ? "" : raw).replace(/\r\n?/g, "\n").trim();
    if (!text) return null;
    var url = "";
    var m = text.match(/https?:\/\/[^\s<>"']+/i);
    if (m) {
      url = m[0].replace(/[.,;:!?)\]]+$/, "");
      if (window.BFHonest && typeof window.BFHonest.safeUrl === "function") {
        url = window.BFHonest.safeUrl(url);
      }
      text = text.replace(m[0], " ").trim();
    }
    var lines = text.split("\n").map(function (l) {
      return l.replace(/\s+/g, " ").trim();
    }).filter(Boolean);
    var title = lines.length ? lines[0].slice(0, 120) : "";
    var notes = lines.length > 1 ? lines.slice(1).join(" · ").slice(0, 240) : "";
    if (!title && url) {
      try {
        var u = new URL(url);
        title = ("Shared listing (" + u.hostname.replace(/^www\./, "") + ")").slice(0, 120);
      } catch (e) {
        title = "Shared listing";
      }
    }
    if (!title && !url) return null;
    return { title: title, url: url, notes: notes };
  }

  window.__bfParseSharedText = parseSharedText;

  window.__sharedText = function (raw) {
    var draft = parseSharedText(raw);
    if (!draft) return false;
    if (typeof window.__bfFillSharedDraft === "function") {
      window.__bfFillSharedDraft(draft);
      return true;
    }
    try {
      sessionStorage.setItem(SHARED_DRAFT_KEY, JSON.stringify(draft));
    } catch (e) {}
    location.href = "deals.html#itemForm";
    return true;
  };

  function footer() {
    var m = document.querySelector("main");
    if (!m || m.querySelector(".foot-line")) return;
    var f = document.createElement("footer");
    f.className = "foot-line";
    f.innerHTML =
      '<div class="fl-top">' +
        '<div class="fl-big">Bargain <em>Finder</em></div>' +
        '<div class="fl-cta"><p>Classic &amp; collector auction archive, manual price comparison, plain buyer checklists, saved links, and official QLD &amp; NSW vehicle costs.</p><a class="btn sand" href="flip-pro.html">QLD &amp; NSW costs</a></div>' +
      '</div>' +
      '<div class="fl-row">' +
        '<a href="index.html">Home</a>' +
        '<a href="index.html#compare-prices">Compare prices</a>' +
        '<a href="index.html#past-sales">Classic archive</a>' +
        '<a href="deals.html">Saved lists</a>' +
        '<a href="flip-pro.html">QLD &amp; NSW costs</a>' +
        '<a href="guides.html">Checklists</a>' +
        '<a href="caravan.html">Caravans</a>' +
        '<a href="tools.html">Tools</a>' +
        '<a href="how.html">How it works</a>' +
        '<a href="questions.html">Questions</a>' +
        '<a href="privacy.html">Privacy</a>' +
        '<a href="credits.html">Photo credits</a>' +
        '<a href="get-app.html">Phone app</a>' +
        '<a href="app.html">Mobile web view</a>' +
        '<span class="fl-sp">QLD &amp; NSW &middot; Offline-ready</span>' +
      '</div>';
    m.appendChild(f);
  }

  window.BFS = {
    money: function (n) {
      var num = Number(n) || 0;
      return (num < 0 ? "-$" : "$") + Math.abs(Math.round(num)).toLocaleString("en-AU");
    },
    esc: function (s) {
      return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
      });
    },
    load: function () { return Promise.resolve(); },
    ENGINE: [],
    FLIP: []
  };

  function start() {
    buildMenu();
    footer();
    if (window.BFHonest && window.BFHonest.sanitizeLegacyStorage) {
      window.BFHonest.sanitizeLegacyStorage();
    }
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("sw.js", { updateViaCache: "none" })
        .then(function (r) { if (r && r.update) return r.update(); })
        .catch(function () {});
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
