/* Bargain Finder — Sector 4 Pro-Business Upgrades (pro-pro.js)
   Provides:
     1. Inline pure-SVG Comp-Band visual (Low | Median | Ask | Walk-Away)
     2. Listing-age / staleness badge
     3. 1-tap QLD duty & walk-away haggle breakdown card + clipboard script
     4. 1-tap Pre-Inspection & PPSR/WOVR Buyer Safety Checklist + 1-page Print Sheet
     5. Offline IndexedDB Flip-Profit Shortlist / Tracker + 1-click CSV export
   Strictly obeys Sector 4 Pricing Honesty Lock:
     - Never quotes buy/walk-away/haggle prices on written-off, stolen, burnt, flooded,
       or money-owing vehicles, $1 placeholder ads, or unverified rare factory specials.
     - Always enforces opening_offer <= min(walk_away, asking_price). */
(function (w) {
  "use strict";

  function normalizeCarText(s) {
    var str = String(s == null ? "" : s);
    if (typeof str.normalize === "function") str = str.normalize("NFKC");
    return str
      .replace(/[\u2010-\u2015\u2212_-]+/g, " ")
      .replace(/[\u2018\u2019\u02BC'`]+/g, "")
      .replace(/[\/|,:;()]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  var BAD_CAR_RE = /\b(written[\s\-_/\u2010-\u2015]*off|write[\s\-_/\u2010-\u2015]*off|statutory|stat[\s\-_/\u2010-\u2015]+write[\s\-_/\u2010-\u2015]*off|repairable(?:[\s\-_/\u2010-\u2015]+(?:write[\s\-_/\u2010-\u2015]*off|write|salvage|register))?|wovr|viv|hail(?:ed|[\s\-_/\u2010-\u2015]+(?:damage[d]?|dents?|affected|car|vehicle|write[\s\-_/\u2010-\u2015]*off))?|salvage|total[\s\-_/\u2010-\u2015]+loss|stolen|theft|burnt|burned|fire[\s\-_/\u2010-\u2015]+damage[d]?|flood(?:ed|ing|[\s\-_/\u2010-\u2015]+(?:damage[d]?|affected|car|vehicle|water))?|water[\s\-_/\u2010-\u2015]+damage[d]?|rebirth(?:ed|ing)?|cut[\s\-_/\u2010-\u2015]*(?:and|&|n)[\s\-_/\u2010-\u2015]*shut|vin[\s\-_/\u2010-\u2015]*(?:mismatch(?:ed)?|tamper\w*|re[\s\-_/\u2010-\u2015]*stamp\w*)|money[\s\-_/\u2010-\u2015]+owing|finance[\s\-_/\u2010-\u2015]+owing|encumbered|ppsr[\s\-_/\u2010-\u2015]+(?:fail(?:ed)?|alert|hit|written|finance|encumbered|stolen))\b/i;
  var RARE_SPECIAL_RE = /\b(gt[\s\-]?ho|a9x|xu[\s\-]?1|falcon\s+gt|skyline\s+gt[\s\-]?r|torana\s+sl[\s\/]?r\s*5000|hsv\s+gts[\s\-]?r|bathurst\s+edition)\b/i;
  var STAGES = ["Watch", "Messaged", "Inspecting", "Bought", "Listed", "Sold"];
  var DB_NAME = "bf_flip_ledger_v1";
  var STORE_NAME = "deals";
  var LS_KEY = "bf_flip_ledger_ls_v1";
  var LS_CHK_KEY = "bf_safety_chk_v1";
  var CHK_STATE = {};
  try { CHK_STATE = JSON.parse(localStorage.getItem(LS_CHK_KEY) || "{}") || {}; } catch (e) { CHK_STATE = {}; }
  function saveChkState() {
    try { localStorage.setItem(LS_CHK_KEY, JSON.stringify(CHK_STATE)); } catch (e) {}
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function money(n) {
    if (n == null || !isFinite(n)) return "-";
    return (n < 0 ? "-$" : "$") + Math.abs(Math.round(n)).toLocaleString("en-AU");
  }
  function toast(msg) {
    var el = document.getElementById("bfpToast");
    if (!el) {
      el = document.createElement("div");
      el.id = "bfpToast";
      el.className = "bfp-toast";
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add("on");
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.classList.remove("on"); }, 2200);
  }

  /* ---- 1. Pricing Honesty Guard ---- */
  function honestyBlock(info) {
    var rawText = [info.title || "", info.text || ""].join(" ");
    var normText = normalizeCarText(rawText);
    var ask = Number(info.ask || 0);
    if (info.major || info.held || BAD_CAR_RE.test(rawText) || BAD_CAR_RE.test(normText)) {
      return "Held: red-flag vehicle (check write-off / PPSR / damage before any offer).";
    }
    if (ask > 0 && ask <= 5) {
      return "Placeholder price ($" + Math.round(ask) + ") — ask seller for a real price first.";
    }
    if ((RARE_SPECIAL_RE.test(rawText) || RARE_SPECIAL_RE.test(normText)) && !info.verifiedComp) {
      return "Rare factory special — comp-band & auto-offer suppressed without verified local sales.";
    }
    return "";
  }

  /* ---- 2. Listing Age / Staleness Badge ---- */
  function parseAgeDays(item) {
    var txt = String((item && (item.text || item.title)) || "");
    if (/\blisted\s+(today|just\s+now|an?\s+hour|\d+\s*(min|hour|hr))/i.test(txt)) return 0;
    var mDay = txt.match(/\blisted\s+(\d+)\s*day/i);
    if (mDay) return parseInt(mDay[1], 10);
    var mWk = txt.match(/\blisted\s+(\d+)\s*week/i);
    if (mWk) return parseInt(mWk[1], 10) * 7;
    var mMo = txt.match(/\blisted\s+(\d+)\s*month/i);
    if (mMo) return parseInt(mMo[1], 10) * 30;

    var seen = item && item.seen ? String(item.seen).trim() : "";
    if (!seen) return null;
    var now = new Date();
    var parsed = null;
    if (/^\d{4}-\d{2}-\d{2}/.test(seen)) {
      parsed = new Date(seen.slice(0, 10) + "T00:00:00");
    } else if (/^\d{1,2}\s+[A-Za-z]{3}/.test(seen)) {
      var candidate = new Date(seen + " " + now.getFullYear());
      if (!isNaN(candidate.getTime())) {
        if (candidate.getTime() > now.getTime() + 86400000) {
          candidate.setFullYear(now.getFullYear() - 1);
        }
        parsed = candidate;
      }
    }
    if (!parsed || isNaN(parsed.getTime())) return null;
    var diff = Math.max(0, Math.floor((now.getTime() - parsed.getTime()) / 86400000));
    return diff;
  }

  function renderAgeBadge(item) {
    var days = parseAgeDays(item);
    if (days == null) {
      return '<span class="bfp-age bfp-age-unk" title="No listing date in pasted ad">Age: check ad date</span>';
    }
    if (days <= 2) {
      return '<span class="bfp-age bfp-age-fresh">' + (days === 0 ? "Fresh · Today" : "Fresh · " + days + "d old") + "</span>";
    }
    if (days <= 10) {
      return '<span class="bfp-age bfp-age-mid">Listed ' + days + "d ago</span>";
    }
    return '<span class="bfp-age bfp-age-stale">' + days + "d old · Check still available</span>";
  }

  /* ---- 3. QLD Duty & Walk-Away Math ---- */
  function computeDutyAndWalkAway(opts) {
    var ask = Math.max(0, Number(opts.ask || 0));
    var fair = Math.max(0, Number(opts.fair || 0));
    var cat = opts.cat || "car";
    var title = [opts.title || "", opts.text || ""].join(" ");
    var distKm = Number(opts.distKm || 0);
    var needsWork = !!opts.needsWork || /\b(needs work|project|rough|damaged|non.?runner)\b/i.test(title);
    var noDutyCat = cat === "caravan" || cat === "trailer" || cat === "boat";

    var dutyObj = { n: 0, rate: 0, engine: "", note: "No QLD stamp duty on " + cat + "s" };
    if (!noDutyCat && ask > 0) {
      if (typeof w.QDUTY === "function") {
        dutyObj = w.QDUTY(ask, title, cat === "bike" ? "bike" : "car");
      } else {
        var r = cat === "bike" ? 3 : 3;
        dutyObj = { n: Math.ceil(ask / 100 - 1e-9) * r, rate: r, engine: "", note: "$" + r + " per $100 in QLD" };
      }
    }
    var transfer = noDutyCat ? 0 : 45.65;
    var rwc = noDutyCat ? 0 : 95;
    var travel = distKm > 0 ? Math.round(distKm * 0.6) : 60;
    var repair = needsWork && fair > 0 ? Math.round(fair * 0.15) : 0;
    var totalCosts = Math.round(dutyObj.n + transfer + rwc + travel + repair);

    // Transparent walk-away ceiling (never exceeds fair - costs or asking price when ask > 5)
    var engineWalk = Number(opts.walk || 0);
    var derivedWalk = fair > 0 ? Math.max(0, Math.round((fair * 0.90 - totalCosts) / 100) * 100) : 0;
    var walkAway = engineWalk > 0 ? Math.min(engineWalk, fair > 0 ? Math.round(fair * 0.95) : engineWalk) : derivedWalk;
    if (ask > 5 && walkAway > ask) walkAway = ask;
    if (walkAway <= 0 && ask > 5) walkAway = Math.round(ask * 0.88 / 100) * 100;

    // Opening haggle offer strictly <= min(walkAway, ask)
    var rawOffer = Number(opts.offer || 0) || Math.round((walkAway * 0.91) / 100) * 100;
    var cap = ask > 5 ? Math.min(walkAway, ask) : walkAway;
    var openingOffer = Math.max(0, Math.min(rawOffer, cap));
    if (openingOffer === walkAway && walkAway > 500) {
      openingOffer = Math.max(100, Math.round((walkAway * 0.92) / 100) * 100);
    }

    var netFlipProfit = fair > 0 ? Math.round(fair * 0.95 - ask - totalCosts) : null;
    var netAtWalk = fair > 0 ? Math.round(fair * 0.95 - walkAway - totalCosts) : null;

    return {
      ask: ask,
      fair: fair,
      lowComp: fair > 0 ? Math.round((fair * 0.84) / 100) * 100 : 0,
      highComp: fair > 0 ? Math.round((fair * 1.14) / 100) * 100 : 0,
      duty: dutyObj,
      transfer: transfer,
      rwc: rwc,
      travel: travel,
      repair: repair,
      totalCosts: totalCosts,
      walkAway: walkAway,
      openingOffer: openingOffer,
      netFlipProfit: netFlipProfit,
      netAtWalk: netAtWalk
    };
  }

  /* ---- 4. Inline Pure-SVG Comp-Band Visual ---- */
  function renderCompBand(opts) {
    var blocked = honestyBlock(opts);
    if (blocked) {
      return '<div class="bfp-held-note">' + esc(blocked) + "</div>";
    }
    if (!opts.fair || opts.fair <= 0 || !opts.ask || opts.ask <= 5) return "";
    var calc = computeDutyAndWalkAway(opts);
    var low = calc.lowComp;
    var med = Math.round(calc.fair);
    var ask = Math.round(calc.ask);
    var walk = Math.round(calc.walkAway);
    var high = calc.highComp;

    var minV = Math.min(low, ask, walk) * 0.94;
    var maxV = Math.max(high, ask, med) * 1.04;
    var span = Math.max(1, maxV - minV);
    function px(v) {
      var pct = ((v - minV) / span) * 280 + 10;
      return Math.max(10, Math.min(290, pct)).toFixed(1);
    }
    var xLow = px(low), xHigh = px(high), xMed = px(med), xAsk = px(ask), xWalk = px(walk);
    var bandW = Math.max(8, (parseFloat(xHigh) - parseFloat(xLow))).toFixed(1);
    var askGood = ask <= med * 0.95;
    var askBad = ask >= med * 1.06;
    var askColor = askGood ? "#1A6B43" : askBad ? "#A8281C" : "#9C3D1F";
    var askCls = askGood ? "is-good" : askBad ? "is-bad" : "";

    var svg = '<svg viewBox="0 0 300 36" role="img" aria-label="Comp price band: Low ' + esc(money(low)) +
      ", Median " + esc(money(med)) + ", Ask " + esc(money(ask)) + ", Walk-Away " + esc(money(walk)) + '">' +
      '<rect x="10" y="15" width="280" height="6" rx="3" fill="rgba(30,27,24,.12)"/>' +
      '<rect x="' + xLow + '" y="13" width="' + bandW + '" height="10" rx="5" fill="rgba(31,77,58,.24)" stroke="#1F4D3A" stroke-width="1"/>' +
      '<line x1="' + xMed + '" y1="9" x2="' + xMed + '" y2="27" stroke="#1F4D3A" stroke-width="2.2" stroke-linecap="round"/>' +
      '<line x1="' + xWalk + '" y1="7" x2="' + xWalk + '" y2="29" stroke="#1E1B18" stroke-width="2" stroke-dasharray="2.5 2"/>' +
      '<circle cx="' + xAsk + '" cy="18" r="6" fill="' + askColor + '" stroke="#FAF5EA" stroke-width="2"/>' +
      "</svg>";

    return '<div class="bfp-band">' +
      '<div class="bfp-band-hd"><span>Verified comp band</span><span>' + (opts.from === "sold" ? "Real sold comps" : "Guide + auction range") + "</span></div>" +
      svg +
      '<div class="bfp-band-leg">' +
        '<span><i class="bfp-dot bfp-dot-low"></i>Low <b>' + esc(money(low)) + "</b></span>" +
        '<span><i class="bfp-dot bfp-dot-med"></i>Median <b>' + esc(money(med)) + "</b></span>" +
        '<span><i class="bfp-dot bfp-dot-ask ' + askCls + '"></i>Ask <b>' + esc(money(ask)) + "</b></span>" +
        '<span><i class="bfp-dot bfp-dot-walk"></i>Walk-Away <b>' + esc(money(walk)) + "</b></span>" +
      "</div></div>";
  }

  /* ---- 5. 1-Tap QLD Duty, Pre-Inspection PPSR/WOVR Checklist & Haggle Breakdown Card ---- */
  function buildHaggleMessage(title, offer, town) {
    var shortTitle = String(title || "this one").replace(/\s*\d{1,3},?\d{3}\s?km\b/i, "").trim();
    return "Hi mate, keen on the " + shortTitle + (town ? " in " + town : "") +
      ". If everything checks out on inspection and PPSR is clear, I can do " + money(offer) +
      " cash pickup this week. Let me know if that works for you.";
  }

  function buildSafetyItems(c) {
    var dutyTxt = c && c.duty && c.duty.n > 0 ? money(c.duty.n) + " QLD stamp duty" : "no QLD stamp duty on this type";
    var walkTxt = c && c.walkAway > 0 ? "hard walk-away cap of " + money(c.walkAway) : "your walk-away cap";
    return [
      {
        k: "ppsr",
        title: "$2 Official PPSR check (ppsr.gov.au)",
        detail: "Run the 17-digit VIN before any deposit to confirm zero money owing (finance) and clean stolen status."
      },
      {
        k: "wovr",
        title: "WOVR / write-off, hail & flood check",
        detail: "Confirm not on the Written-Off Vehicle Register (statutory/repairable), check panel gaps, overspray, roof dimples and carpet silt."
      },
      {
        k: "cold",
        title: "Cold-start, VIN plates & logbook check",
        detail: "Ask seller not to warm the engine first; check cold smoke/knock, matching VIN/engine numbers and service book km consistency."
      },
      {
        k: "rwc",
        title: "Roadworthy (RWC) & rego check",
        detail: "Verify current QLD Safety Certificate (RWC) or budget RWC (~$95) plus tyres, brakes, windscreen and rego transfer."
      },
      {
        k: "duty",
        title: "QLD stamp duty & walk-away ceiling",
        detail: "Factor " + dutyTxt + " + transfer + pickup so total landed cost stays inside " + walkTxt + ". Never share your max bid."
      }
    ];
  }

  function renderSafetyChecklist(id, calc) {
    var items = buildSafetyItems(calc);
    var saved = CHK_STATE[id] || {};
    var done = items.filter(function (it) { return !!saved[it.k]; }).length;
    var rows = items.map(function (it) {
      var on = !!saved[it.k];
      return '<label class="bfp-chk-item' + (on ? " is-done" : "") + '">' +
        '<input type="checkbox" data-bfp-chk="' + esc(id) + '" data-bfp-chk-key="' + it.k + '"' + (on ? " checked" : "") + ">" +
        '<span class="bfp-chk-txt"><b>' + esc(it.title) + "</b><small>" + esc(it.detail) + "</small></span>" +
      "</label>";
    }).join("");
    return '<div class="bfp-safety" data-bfp-safety="' + esc(id) + '">' +
      '<div class="bfp-safety-hd">' +
        '<div><span class="bfp-safety-k">Pre-Inspection &amp; PPSR/WOVR Safety</span>' +
        '<b class="bfp-safety-cnt" data-bfp-cnt="' + esc(id) + '">' + done + "/" + items.length + (done === items.length ? " ready" : " checked") + "</b></div>" +
        '<a class="bfp-ppsr-link" href="https://www.ppsr.gov.au/" target="_blank" rel="noopener">Official $2 PPSR &nearr;</a>' +
      "</div>" +
      '<div class="bfp-chk-list">' + rows + "</div>" +
      '<div class="bfp-print-notes" aria-hidden="true"><b>Roadside inspection notes (VIN / Odometer / Tyres / Seller agreed price):</b><div class="bfp-note-lines"></div></div>' +
    "</div>";
  }

  function renderHaggleCard(opts) {
    var blocked = honestyBlock(opts);
    if (blocked || !opts.fair || !opts.ask || opts.ask <= 5) return "";
    var c = computeDutyAndWalkAway(opts);
    var msg = buildHaggleMessage(opts.title, c.openingOffer, opts.town);
    var id = esc(opts.id || ("d-" + Math.abs(hashStr(opts.title + "|" + opts.ask))));
    var tracked = isTrackedSync(id);

    return '<details class="bfp-hag" data-bfp-deal-id="' + id + '">' +
      "<summary><span>QLD duty, PPSR checklist &amp; haggle · Open " + esc(money(c.openingOffer)) + " · Walk " + esc(money(c.walkAway)) + "</span></summary>" +
      '<div class="bfp-hag-in">' +
        '<div class="bfp-print-banner" aria-hidden="true">' +
          '<b>Bargain Finder · 1-Page Car Inspection &amp; Haggle Sheet</b>' +
          '<span>' + esc(opts.title || "Vehicle") + (opts.town ? " · " + esc(opts.town) : "") + " · Printed " + new Date().toISOString().slice(0, 10) + "</span>" +
        "</div>" +
        '<div class="bfp-pills">' +
          '<span class="bfp-pill hi">Open at ' + esc(money(c.openingOffer)) + "</span>" +
          '<span class="bfp-pill">Walk away ' + esc(money(c.walkAway)) + "</span>" +
          '<span class="bfp-pill">QLD duty ' + esc(money(c.duty.n)) + "</span>" +
          '<span class="bfp-pill">Cash pickup</span>' +
        "</div>" +
        '<table class="bfp-tbl"><tbody>' +
          '<tr><th>Asking price</th><td>' + esc(money(c.ask)) + "</td></tr>" +
          '<tr><th>QLD stamp duty<small>' + esc(c.duty.note) + "</small></th><td>" + esc(money(c.duty.n)) + "</td></tr>" +
          (c.transfer ? '<tr><th>Transfer &amp; safety cert<small>QLD TMR transfer + RWC</small></th><td>' + esc(money(c.transfer + c.rwc)) + "</td></tr>" : "") +
          '<tr><th>Pickup / travel buffer</th><td>' + esc(money(c.travel)) + "</td></tr>" +
          (c.repair ? '<tr><th>Repair reserve (15%)</th><td>' + esc(money(c.repair)) + "</td></tr>" : "") +
          '<tr class="bfp-tot"><th>True walk-away ceiling<small>Leaves margin after all QLD on-roads</small></th><td>' + esc(money(c.walkAway)) + "</td></tr>" +
        "</tbody></table>" +
        '<div class="bfp-script">' + esc(msg) + "</div>" +
        renderSafetyChecklist(id, c) +
        '<div class="bfp-hag-acts">' +
          '<button type="button" class="bfp-btn pri" data-bfp-copy="' + esc(msg) + '">Copy opening offer</button>' +
          '<button type="button" class="bfp-btn" data-bfp-print="' + id + '">Print 1-page sheet</button>' +
          '<button type="button" class="bfp-btn" data-bfp-track="' + id + '" aria-pressed="' + (tracked ? "true" : "false") + '" ' +
            'data-title="' + esc(opts.title || "") + '" data-town="' + esc(opts.town || "") + '" data-cat="' + esc(opts.cat || "car") + '" ' +
            'data-ask="' + Math.round(c.ask) + '" data-fair="' + Math.round(c.fair) + '" data-buy="' + Math.round(c.openingOffer) + '" ' +
            'data-duty="' + Math.round(c.duty.n) + '" data-costs="' + Math.round(c.totalCosts - c.duty.n) + '">' +
            (tracked ? "Tracked in Flip Ledger \u2713" : "+ Track flip profit") +
          "</button>" +
        "</div>" +
      "</div></details>";
  }

  function triggerPrintSheet(btn) {
    var card = (btn && btn.closest && (btn.closest("article.dc") || btn.closest(".vd") || btn.closest("#fpRes") || btn.closest(".bfp-hag"))) || null;
    [].forEach.call(document.querySelectorAll(".bfp-print-target"), function (el) { el.classList.remove("bfp-print-target"); });
    if (card) {
      card.classList.add("bfp-print-target");
      var det = card.querySelector("details.bfp-hag");
      if (det) det.open = true;
      document.body.classList.add("bfp-printing-sheet");
    }
    var cleanup = function () {
      document.body.classList.remove("bfp-printing-sheet");
      if (card) card.classList.remove("bfp-print-target");
    };
    w.addEventListener("afterprint", cleanup, { once: true });
    setTimeout(cleanup, 4000);
    if (typeof w.print === "function") w.print();
  }

  function hashStr(s) {
    var h = 0;
    for (var i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
    return h;
  }

  /* ---- 6. IndexedDB Flip-Profit Shortlist / Tracker ---- */
  var cacheList = [];
  var dbPromise = null;

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve) {
      if (!w.indexedDB) { resolve(null); return; }
      try {
        var req = w.indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = function (ev) {
          var db = ev.target.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME, { keyPath: "id" });
          }
        };
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { resolve(null); };
      } catch (e) { resolve(null); }
    });
    return dbPromise;
  }

  function readLS() {
    try { return JSON.parse(localStorage.getItem(LS_KEY) || "[]") || []; } catch (e) { return []; }
  }
  function writeLS(list) {
    try { localStorage.setItem(LS_KEY, JSON.stringify(list)); } catch (e) {}
  }

  function getAllDeals() {
    return openDB().then(function (db) {
      if (!db) { cacheList = readLS(); return cacheList; }
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction(STORE_NAME, "readonly");
          var req = tx.objectStore(STORE_NAME).getAll();
          req.onsuccess = function () {
            var rows = req.result || [];
            if (!rows.length) {
              var ls = readLS();
              if (ls.length) { rows = ls; }
            }
            rows.sort(function (a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0); });
            cacheList = rows;
            writeLS(rows);
            resolve(rows);
          };
          req.onerror = function () { cacheList = readLS(); resolve(cacheList); };
        } catch (e) { cacheList = readLS(); resolve(cacheList); }
      });
    });
  }

  function putDeal(rec) {
    rec.updatedAt = Date.now();
    rec.savedAt = rec.savedAt || rec.updatedAt;
    rec.stage = rec.stage || "Watch";
    var idx = cacheList.findIndex(function (r) { return r.id === rec.id; });
    if (idx >= 0) cacheList[idx] = rec; else cacheList.unshift(rec);
    writeLS(cacheList);
    return openDB().then(function (db) {
      if (!db) return rec;
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction(STORE_NAME, "readwrite");
          tx.objectStore(STORE_NAME).put(rec);
          tx.oncomplete = function () { resolve(rec); };
          tx.onerror = function () { resolve(rec); };
        } catch (e) { resolve(rec); }
      });
    });
  }

  function deleteDeal(id) {
    cacheList = cacheList.filter(function (r) { return r.id !== id; });
    writeLS(cacheList);
    return openDB().then(function (db) {
      if (!db) return;
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction(STORE_NAME, "readwrite");
          tx.objectStore(STORE_NAME).delete(id);
          tx.oncomplete = function () { resolve(); };
          tx.onerror = function () { resolve(); };
        } catch (e) { resolve(); }
      });
    });
  }

  function isTrackedSync(id) {
    return cacheList.some(function (r) { return r.id === id; });
  }

  function csvCell(v) {
    var s = String(v == null ? "" : v);
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function exportCSV(list) {
    var cols = ["Title", "Town", "Stage", "Ask", "Buy", "QLD Duty", "Other Costs", "Target/Sold", "Net Profit", "ROI %", "Notes", "Updated"];
    var lines = [cols.map(csvCell).join(",")];
    list.forEach(function (d) {
      var outlay = (Number(d.buy) || 0) + (Number(d.duty) || 0) + (Number(d.costs) || 0);
      var profit = (Number(d.sell) || 0) - outlay;
      var roi = outlay > 0 ? Math.round((profit / outlay) * 100) : 0;
      lines.push([
        d.title, d.town || "", d.stage || "Watch", d.ask || 0, d.buy || 0,
        d.duty || 0, d.costs || 0, d.sell || 0, profit, roi + "%",
        d.notes || "", new Date(d.updatedAt || Date.now()).toISOString().slice(0, 10)
      ].map(csvCell).join(","));
    });
    var blob = new Blob([lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "bargain-finder-flip-ledger-" + new Date().toISOString().slice(0, 10) + ".csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    toast("Exported " + list.length + " flip" + (list.length === 1 ? "" : "s") + " to CSV");
  }

  function renderTracker(hostId) {
    var host = document.getElementById(hostId);
    if (!host) return;
    getAllDeals().then(function (list) {
      var activeProfit = 0, soldProfit = 0, soldCount = 0;
      list.forEach(function (d) {
        var p = (Number(d.sell) || 0) - ((Number(d.buy) || 0) + (Number(d.duty) || 0) + (Number(d.costs) || 0));
        if (d.stage === "Sold") { soldProfit += p; soldCount++; }
        else activeProfit += p;
      });
      var itemsHtml = list.length ? list.map(function (d) {
        var outlay = (Number(d.buy) || 0) + (Number(d.duty) || 0) + (Number(d.costs) || 0);
        var profit = (Number(d.sell) || 0) - outlay;
        var roi = outlay > 0 ? Math.round((profit / outlay) * 100) : 0;
        return '<div class="bfp-tr-item" data-tr-id="' + esc(d.id) + '">' +
          '<div><div class="bfp-tr-title">' + esc(d.title) + "</div>" +
          '<div class="bfp-tr-sub">' + esc([d.town, d.cat].filter(Boolean).join(" · ")) + "</div></div>" +
          '<div class="bfp-tr-nums">' +
            '<span>Buy <b>' + esc(money(d.buy)) + "</b></span>" +
            '<span>Duty+Costs <b>' + esc(money((Number(d.duty) || 0) + (Number(d.costs) || 0))) + "</b></span>" +
            '<span>Sell <b>' + esc(money(d.sell)) + "</b></span>" +
            '<span class="' + (profit >= 0 ? "prof-pos" : "prof-neg") + '">Net <b>' + esc(money(profit)) + " (" + roi + "%)</b></span>" +
          "</div>" +
          '<div class="bfp-tr-ctrl">' +
            '<select aria-label="Flip stage" data-tr-stage="' + esc(d.id) + '">' +
              STAGES.map(function (st) { return '<option value="' + st + '"' + (d.stage === st ? " selected" : "") + ">" + st + "</option>"; }).join("") +
            "</select>" +
            '<button type="button" class="bfp-btn" data-tr-del="' + esc(d.id) + '">Remove</button>' +
          "</div>" +
          '<input type="text" class="bfp-tr-note" data-tr-note="' + esc(d.id) + '" value="' + esc(d.notes || "") + '" placeholder="Offline inspection notes (tyres, PPSR, walk-away limit...)">' +
        "</div>";
      }).join("") : '<p class="bfp-tr-empty">No flips tracked yet. Tap <b>+ Track flip profit</b> on any listing or save a calculation from Flip Pro. Saved offline in IndexedDB on this device.</p>';

      host.innerHTML =
        '<div class="bfp-tr-hd">' +
          '<div><p class="kick" style="margin-bottom:.25rem">Offline IndexedDB Flip Ledger</p><h2>My Flip Tracker (' + list.length + ")</h2></div>" +
          '<div style="display:flex;flex-wrap:wrap;gap:.5rem">' +
            (list.length ? '<button type="button" class="bfp-btn" id="bfpCsvBtn">Export CSV</button>' : "") +
          "</div>" +
        "</div>" +
        '<div class="bfp-tr-kpis">' +
          '<div><small>Tracked</small><b>' + list.length + "</b></div>" +
          '<div><small>Pipeline Est. Net</small><b class="' + (activeProfit >= 0 ? "good" : "bad") + '">' + esc(money(activeProfit)) + "</b></div>" +
          '<div><small>Realised Sold (' + soldCount + ')</small><b class="' + (soldProfit >= 0 ? "good" : "bad") + '">' + esc(money(soldProfit)) + "</b></div>" +
        "</div>" +
        '<div class="bfp-tr-list">' + itemsHtml + "</div>";

      var csvBtn = host.querySelector("#bfpCsvBtn");
      if (csvBtn) csvBtn.onclick = function () { exportCSV(list); };
      [].forEach.call(host.querySelectorAll("[data-tr-stage]"), function (sel) {
        sel.onchange = function () {
          var rec = list.find(function (r) { return r.id === sel.dataset.trStage; });
          if (rec) { rec.stage = sel.value; putDeal(rec).then(function () { renderTracker(hostId); toast("Stage set to " + rec.stage); }); }
        };
      });
      [].forEach.call(host.querySelectorAll("[data-tr-del]"), function (btn) {
        btn.onclick = function () {
          deleteDeal(btn.dataset.trDel).then(function () { renderTracker(hostId); syncTrackButtons(); toast("Removed from Flip Tracker"); });
        };
      });
      [].forEach.call(host.querySelectorAll("[data-tr-note]"), function (inp) {
        inp.onchange = function () {
          var rec = list.find(function (r) { return r.id === inp.dataset.trNote; });
          if (rec) { rec.notes = inp.value; putDeal(rec).then(function () { toast("Inspection note saved offline"); }); }
        };
      });
    });
  }

  function syncTrackButtons() {
    [].forEach.call(document.querySelectorAll("[data-bfp-track]"), function (b) {
      var on = isTrackedSync(b.dataset.bfpTrack);
      b.setAttribute("aria-pressed", on ? "true" : "false");
      b.textContent = on ? "Tracked in Flip Ledger \u2713" : "+ Track flip profit";
    });
  }

  /* ---- Global Click & Change Handlers (Copy, Print, Checklist & Track) ---- */
  document.addEventListener("change", function (ev) {
    var cb = ev.target && ev.target.matches && ev.target.matches("[data-bfp-chk]") ? ev.target : null;
    if (!cb) return;
    var id = cb.dataset.bfpChk;
    var key = cb.dataset.bfpChkKey;
    if (!CHK_STATE[id]) CHK_STATE[id] = {};
    CHK_STATE[id][key] = !!cb.checked;
    saveChkState();
    var lbl = cb.closest && cb.closest(".bfp-chk-item");
    if (lbl) lbl.classList.toggle("is-done", !!cb.checked);
    var box = cb.closest && cb.closest("[data-bfp-safety]");
    if (box) {
      var all = box.querySelectorAll("[data-bfp-chk]");
      var done = 0;
      [].forEach.call(all, function (el) { if (el.checked) done++; });
      var cnt = box.querySelector("[data-bfp-cnt]");
      if (cnt) cnt.textContent = done + "/" + all.length + (done === all.length ? " ready" : " checked");
    }
  });

  document.addEventListener("click", function (ev) {
    var pr = ev.target.closest && ev.target.closest("[data-bfp-print]");
    if (pr) {
      triggerPrintSheet(pr);
      return;
    }
    var cp = ev.target.closest && ev.target.closest("[data-bfp-copy]");
    if (cp) {
      var text = cp.dataset.bfpCopy || "";
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { toast("Opening offer copied"); }).catch(function () { toast("Select and copy the message above"); });
      } else {
        try {
          var ta = document.createElement("textarea");
          ta.value = text;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          ta.remove();
          toast("Opening offer copied");
        } catch (e) { toast("Copy not supported in this browser"); }
      }
      return;
    }
    var tr = ev.target.closest && ev.target.closest("[data-bfp-track]");
    if (tr) {
      var id = tr.dataset.bfpTrack;
      if (isTrackedSync(id)) {
        deleteDeal(id).then(function () {
          syncTrackButtons();
          renderTracker("bfpTracker");
          toast("Removed from Flip Tracker");
        });
      } else {
        var rec = {
          id: id,
          title: tr.dataset.title || "Tracked deal",
          town: tr.dataset.town || "",
          cat: tr.dataset.cat || "car",
          ask: Number(tr.dataset.ask || 0),
          fair: Number(tr.dataset.fair || 0),
          buy: Number(tr.dataset.buy || tr.dataset.ask || 0),
          duty: Number(tr.dataset.duty || 0),
          costs: Number(tr.dataset.costs || 0),
          sell: Math.round((Number(tr.dataset.fair || 0)) * 0.95),
          stage: "Watch",
          notes: ""
        };
        putDeal(rec).then(function () {
          syncTrackButtons();
          renderTracker("bfpTracker");
          toast("Saved to offline Flip Tracker");
        });
      }
    }
  });

  /* ---- Flip Pro Page Bridge ---- */
  function wireFlipProPage() {
    var tab = document.getElementById("cTab");
    var res = document.getElementById("fpRes");
    if (!tab || !res) return;
    if (!document.getElementById("bfpSaveCalcBtn")) {
      var wrap = document.createElement("div");
      wrap.className = "bfp-fp-pro";
      wrap.innerHTML =
        '<div class="bfp-hag-acts" style="margin-top:0;margin-bottom:.75rem">' +
          '<button type="button" class="bfp-btn pri" id="bfpSaveCalcBtn">+ Save this flip to offline Tracker</button>' +
          '<button type="button" class="bfp-btn" data-bfp-print="flip-pro">Print 1-page inspection sheet</button>' +
        "</div>" +
        '<details class="bfp-hag"><summary><span>Pre-Inspection &amp; PPSR/WOVR Buyer Safety Checklist</span></summary>' +
          '<div class="bfp-hag-in">' + renderSafetyChecklist("flip-pro", null) + "</div>" +
        "</details>";
      var brk = res.querySelector(".brk");
      if (brk) brk.appendChild(wrap);
      var btn = document.getElementById("bfpSaveCalcBtn");
      if (btn) {
        btn.onclick = function () {
          var buy = parseInt((document.getElementById("nBuy").value || "0").replace(/[^\d]/g, ""), 10) || 0;
          var sell = parseInt((document.getElementById("nSell").value || "0").replace(/[^\d]/g, ""), 10) || 0;
          var km = parseInt((document.getElementById("nKm").value || "0").replace(/[^\d]/g, ""), 10) || 0;
          var catBtn = document.querySelector("[data-cat][aria-pressed='true']");
          var cat = catBtn ? catBtn.dataset.cat : "car";
          var engEl = document.getElementById("cEng");
          var eng = cat === "car" && engEl ? engEl.value : "";
          var work = !!(document.getElementById("cWork") && document.getElementById("cWork").checked);
          var c = computeDutyAndWalkAway({ ask: buy, fair: sell, cat: cat, title: eng + (work ? " needs work" : ""), distKm: km, needsWork: work });
          var label = (cat.charAt(0).toUpperCase() + cat.slice(1)) + (eng ? " (" + eng + ")" : "") + " · Buy " + money(buy);
          putDeal({
            id: "fp-" + Date.now().toString(36),
            title: label,
            town: km ? km + " km pickup" : "Local",
            cat: cat,
            ask: buy,
            fair: sell,
            buy: buy,
            duty: Math.round(c.duty.n),
            costs: Math.round(c.totalCosts - c.duty.n),
            sell: Math.round(sell * 0.95),
            stage: "Watch",
            notes: ""
          }).then(function () {
            renderTracker("bfpTracker");
            toast("Flip saved to offline IndexedDB ledger");
          });
        };
      }
    }
    renderTracker("bfpTracker");
  }

  /* ---- Index Page Verdict Enhancement (keeps Round-38 price-line hero untouched) ---- */
  function wireIndexVerdict() {
    var out = document.getElementById("dRes");
    var ta = document.getElementById("dText");
    if (!out || !ta) return;
    var lastSig = "";
    function enhance() {
      if (out.querySelector(".bfp-idx-pro") || out.querySelector(".idle")) return;
      var txt = (ta.value || "").trim();
      if (!txt) return;
      var askM = txt.match(/\$\s?([\d,]+)/);
      var ask = askM ? parseInt(askM[1].replace(/,/g, ""), 10) : 0;
      var n2 = out.querySelectorAll(".n2 b");
      var offer = n2[0] ? parseInt((n2[0].textContent || "").replace(/[^\d]/g, ""), 10) || 0 : 0;
      var walk = n2[1] ? parseInt((n2[1].textContent || "").replace(/[^\d]/g, ""), 10) || 0 : 0;
      var subTxt = (out.querySelector(".v-sub") || {}).textContent || "";
      var gapM = subTxt.match(/\$([\d,]+).*?(under|over)/i);
      var fair = 0;
      if (ask > 5 && gapM) {
        var g = parseInt(gapM[1].replace(/,/g, ""), 10);
        fair = /under/i.test(gapM[2]) ? ask + g : Math.max(0, ask - g);
      } else if (ask > 5 && /right on/i.test(subTxt)) {
        fair = ask;
      }
      var flagged = out.classList.contains("bad") && /walk away|red flag/i.test(out.textContent);
      var firstLine = txt.split(/\r?\n/)[0] || "Vehicle";
      var sig = firstLine + "|" + ask + "|" + fair + "|" + walk;
      if (sig === lastSig && out.querySelector(".bfp-idx-pro")) return;
      lastSig = sig;
      var box = document.createElement("div");
      box.className = "bfp-idx-pro";
      box.innerHTML =
        '<div class="bfp-meta-row">' + renderAgeBadge({ text: txt }) + "</div>" +
        renderCompBand({ title: firstLine, text: txt, ask: ask, fair: fair, walk: walk, offer: offer, major: flagged, from: "guide" }) +
        renderHaggleCard({ id: "idx-" + Math.abs(hashStr(firstLine + "|" + ask)), title: firstLine, text: txt, ask: ask, fair: fair, walk: walk, offer: offer, major: flagged });
      out.appendChild(box);
    }
    new MutationObserver(enhance).observe(out, { childList: true });
    enhance();
  }

  getAllDeals().then(function () {
    syncTrackButtons();
    renderTracker("bfpTracker");
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { wireFlipProPage(); wireIndexVerdict(); });
  } else {
    wireFlipProPage();
    wireIndexVerdict();
  }

  w.BFPro = {
    BAD_CAR_RE: BAD_CAR_RE,
    normalizeCarText: normalizeCarText,
    honestyBlock: honestyBlock,
    renderAgeBadge: renderAgeBadge,
    computeDutyAndWalkAway: computeDutyAndWalkAway,
    renderCompBand: renderCompBand,
    renderSafetyChecklist: renderSafetyChecklist,
    renderHaggleCard: renderHaggleCard,
    triggerPrintSheet: triggerPrintSheet,
    renderTracker: renderTracker,
    getAllDeals: getAllDeals,
    putDeal: putDeal,
    deleteDeal: deleteDeal
  };
})(typeof window !== "undefined" ? window : globalThis);
