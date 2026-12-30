/* Shared local storage sanitizer, places to search, saved lists & plain buyer checklists (honest-store.js).
   Preserves returning visitors' saved searches, saved listings, and other apps' storage while clearing ONLY
   Bargain Finder's own old look, deal, and summary settings so old cached/saved estimates never reappear. */
(function (root) {
  "use strict";

  var DATA_READ_DATE = "2026-12-30";
  var DATA_READ_LABEL = "30 Dec 2026";

  var LS_LISTINGS = "bf_saved_listings_v1";
  var LS_SEARCHES = "bf_saved_searches_v1";
  var LS_CHK_CORE = "bf_safety_chk_v1";
  var LS_CHK_VAN = "bf_caravan_chk_v1";

  /* Only Bargain Finder's own legacy look, deal, and summary keys (never touch sibling apps' keys). */
  var LEGACY_PURGE_KEYS = [
    "bf9_look",
    "bf9_slots",
    "bf_tab",
    "fp_sold",
    "fp_opts",
    "fp_um",
    "bf_web_paste",
    "cds_plan",
    "cds_summary",
    "cds_pc_seed",
    "cds_tab",
    "cda_tab",
    "cda_toured"
  ];

  /* Legacy array keys whose factual titles/links/dates/notes are migrated before removal. */
  var LEGACY_ARRAY_KEYS = [
    "fp_um_items",
    "bf_flip_ledger_ls_v1",
    "bf_items",
    "fp_flips",
    "cds_rows",
    "cds_vans",
    "cds_items",
    "bf_saved",
    "bf_history"
  ];

  /* Only links that opened cleanly (HTTP 200 without block/challenge) on 30 Dec 2026 carry a checkedDate. */
  var PLACES = [
    { name: "Facebook Marketplace", cat: "all", url: "https://www.facebook.com/marketplace/", note: "Browse and search manually in your browser or app.", checkedDate: "" },
    { name: "Gumtree Australia", cat: "all", url: "https://www.gumtree.com.au/", note: "Private and dealer classifieds across cars, trailers, tools and caravans.", checkedDate: "" },
    { name: "Carsales", cat: "car", url: "https://www.carsales.com.au/", note: "Australian cars, utes and 4WDs.", checkedDate: DATA_READ_LABEL },
    { name: "Bikesales", cat: "bike", url: "https://www.bikesales.com.au/", note: "Road bikes, dirt bikes, quads and scooters.", checkedDate: DATA_READ_LABEL },
    { name: "CaravanCampingSales", cat: "caravan", url: "https://www.caravancampingsales.com.au/", note: "Caravans, pop-tops and camper trailers.", checkedDate: DATA_READ_LABEL },
    { name: "Boatsales", cat: "boat", url: "https://www.boatsales.com.au/", note: "Tinnies, runabouts and jet skis.", checkedDate: DATA_READ_LABEL },
    { name: "eBay Australia", cat: "all", url: "https://www.ebay.com.au/", note: "Tools, parts, watches, machinery and vehicles.", checkedDate: "" },
    { name: "Pickles Auctions", cat: "auction", url: "https://www.pickles.com.au/", note: "Ex-fleet vehicles, machinery and salvage auctions (manual browsing only; check auction terms).", checkedDate: DATA_READ_LABEL },
    { name: "Grays", cat: "auction", url: "https://www.grays.com/", note: "Online vehicle, plant and general auctions (check buyer fees and GST).", checkedDate: DATA_READ_LABEL },
    { name: "Burns & Co Auctions", cat: "auction", url: "https://burnsandcoauctions.com.au/", note: "Classic and collectable vehicle auctions.", checkedDate: DATA_READ_LABEL },
    { name: "Chicane Auctions", cat: "auction", url: "https://chicaneauctions.com.au/", note: "Specialist and classic vehicle auctions.", checkedDate: DATA_READ_LABEL },
    { name: "GovAuctions", cat: "auction", url: "https://govauctions.app/", note: "Government and council fleet disposals.", checkedDate: DATA_READ_LABEL }
  ];

  var DEFAULT_SEARCHES = [
    { id: "s-cars", title: "Cars & utes in Queensland (Gumtree)", cat: "car", url: "https://www.gumtree.com.au/s-cars-vans-utes/qld/c18320l3008841", notes: "Check seller location, rego status and ad date.", checkedDate: "" },
    { id: "s-vans", title: "Caravans & campers in Queensland (CaravanCampingSales)", cat: "caravan", url: "https://www.caravancampingsales.com.au/items/queensland-state/", notes: "Check ATM plate weight, leak signs and gas certificate.", checkedDate: DATA_READ_LABEL },
    { id: "s-bikes", title: "Motorbikes in Queensland (Bikesales)", cat: "bike", url: "https://www.bikesales.com.au/bikes/queensland-state/", notes: "Confirm road-registered vs off-road only.", checkedDate: DATA_READ_LABEL },
    { id: "s-gov", title: "Government fleet auctions (GovAuctions)", cat: "auction", url: "https://govauctions.app/", notes: "Check buyer fees, GST and inspection times before bidding.", checkedDate: DATA_READ_LABEL }
  ];

  var CHECKLIST_CORE = [
    {
      id: "ppsr",
      title: "Finance owing check (official PPSR)",
      detail: "Read the 17-character VIN or chassis number directly off the compliance plate (not just the listing) and run an official search at ppsr.gov.au before paying anything. Confirm zero money owing, not stolen, and not recorded as a write-off.",
      linkLabel: "Open ppsr.gov.au",
      linkUrl: "https://www.ppsr.gov.au/",
      checkedDate: DATA_READ_LABEL
    },
    {
      id: "rwc",
      title: "Safety certificate (QLD RWC)",
      detail: "Confirm whether a current Queensland safety certificate is supplied before sale (required for most registered light vehicles, motorbikes, and trailers/caravans over 750 kg ATM). Check the issue date and inspect tyres, brakes, windscreen, lights and leaks yourself.",
      linkLabel: "QLD safety certificate rules",
      linkUrl: "https://www.qld.gov.au/transport/registration/roadworthy",
      checkedDate: DATA_READ_LABEL
    },
    {
      id: "reserve",
      title: "Auction reserve and live bids",
      detail: "Confirm whether the number on screen is a starting bid, current bid, or passed-in (reserve not met) lot rather than a completed sale. Read the auction house's buyer's premium and GST terms before bidding."
    },
    {
      id: "deposit",
      title: "Deposit-only and repayment prices",
      detail: "Check that the advertised price is the full purchase price, not a deposit, weekly finance repayment, or trade-in figure. Never send a holding deposit for anything you have not inspected in person."
    },
    {
      id: "wrecks",
      title: "Wrecks, write-offs and major damage",
      detail: "Check for statutory or repairable write-off listings, hail, flood or fire damage, chassis rust, deployed airbags, 'parts only' or 'as-is / not running' wording, and missing or tampered VIN plates."
    },
    {
      id: "seller",
      title: "Seller identity, paperwork and test drive",
      detail: "Match the seller's ID to the registration papers, check logbooks and odometer consistency, inspect in daylight, and start the engine from cold."
    }
  ];

  var CHECKLIST_CARAVAN = [
    {
      id: "cv-ppsr",
      title: "Finance owing check (PPSR on chassis/VIN)",
      detail: "Run the caravan VIN or chassis number through ppsr.gov.au to check for finance owing, stolen status or write-off history.",
      linkLabel: "Open ppsr.gov.au",
      linkUrl: "https://www.ppsr.gov.au/",
      checkedDate: DATA_READ_LABEL
    },
    {
      id: "cv-leaks",
      title: "Water leaks, roof seals and soft walls",
      detail: "Press firmly around roof hatches, corners, windows and inside overhead cupboards for soft timber, staining, musty smells or resealed silicone patches."
    },
    {
      id: "cv-chassis",
      title: "Chassis, drawbar, suspension and tyres",
      detail: "Inspect the A-frame, chassis rails, welds, springs/shocks, electric brakes, wheel bearings and tyre date codes underneath the van."
    },
    {
      id: "cv-weights",
      title: "ATM, Tare and tow-vehicle weight limits",
      detail: "Read the physical compliance plate for Tare and ATM weights. Confirm the trailer/caravan is over or under 750 kg ATM and within your tow vehicle's rated limit."
    },
    {
      id: "cv-certs",
      title: "QLD safety certificate and gas certificate",
      detail: "Towed caravans over 750 kg ATM need a QLD safety certificate when sold registered, plus a licensed gas fitter's gas safety certificate if fixed gas appliances are fitted.",
      linkLabel: "QLD caravan rules",
      linkUrl: "https://www.qld.gov.au/transport/registration/register/caravan",
      checkedDate: DATA_READ_LABEL
    },
    {
      id: "cv-ad",
      title: "Reserve, deposit-only and wreck checks",
      detail: "Confirm the ad shows the full price (not a deposit or weekly repayment), check whether hail/storm damage is recorded as a write-off, and never pay a deposit sight unseen."
    }
  ];

  var ALLOWED_STATUS = ["Watching", "Messaged", "Inspecting", "Passed", "Bought"];

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function todayIso() {
    var d = new Date();
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  }

  function safeUrl(u) {
    var s = String(u || "").trim();
    return /^https?:\/\/[^\s]+$/i.test(s) ? s : "";
  }

  function cleanPrice(v) {
    if (v == null || v === "") return null;
    var s = String(v).trim();
    if (/-/.test(s)) return null;
    var n = Number(s.replace(/[^0-9.]/g, ""));
    return isFinite(n) && n > 0 && n <= 5000000 ? Math.round(n) : null;
  }

  function formatAsking(n) {
    return n != null && isFinite(n) && n > 0 ? "$" + Math.round(n).toLocaleString("en-AU") : "";
  }

  function formatCheckedLabel(d) {
    return d ? "Checked " + d : "Open directly in your browser";
  }

  function stripHintWords(text) {
    return String(text || "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 240);
  }

  /* Sanitize any single listing record to factual user fields ONLY (zero old calculated fields). */
  function sanitizeListing(raw, idx, fallbackCat) {
    if (!raw || typeof raw !== "object") return null;
    var title = stripHintWords(
      raw.title ||
      raw.van ||
      [raw.year, raw.brand || raw.make, raw.model].filter(Boolean).join(" ") ||
      raw.name ||
      ""
    );
    if (!title) return null;
    var link = safeUrl(raw.link || raw.url || "");
    var town = stripHintWords(raw.town || raw.suburb || raw.loc || raw.location || "");
    var cat = String(raw.cat || fallbackCat || (raw.brand && raw.len ? "caravan" : "other")).toLowerCase();
    if (["car", "bike", "caravan", "trailer", "boat", "other"].indexOf(cat) < 0) cat = "other";
    var ask = cleanPrice(raw.ask != null ? raw.ask : raw.price);
    var seenDate = Array.isArray(raw.seen) && raw.seen.length && raw.seen[raw.seen.length - 1] && raw.seen[raw.seen.length - 1].d
      ? raw.seen[raw.seen.length - 1].d
      : (typeof raw.seen === "string" ? raw.seen : "");
    var dateRead = stripHintWords(
      raw.dateRead || raw.last || raw.first || seenDate || raw.date ||
      (raw.addedAt ? String(raw.addedAt).slice(0, 10) : "") || DATA_READ_LABEL
    );
    var statusRaw = String(raw.status || raw.stage || "Watching");
    var status = ALLOWED_STATUS.indexOf(statusRaw) >= 0 ? statusRaw : "Watching";
    var notes = stripHintWords(raw.notes || "");
    var id = String(raw.id || ("item-" + (idx || 0) + "-" + title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 24)));
    return {
      id: id,
      title: title,
      cat: cat,
      town: town,
      ask: ask,
      dateRead: dateRead,
      link: link,
      status: status,
      notes: notes
    };
  }

  function readJson(key, fallback) {
    try {
      var v = localStorage.getItem(key);
      return v == null ? fallback : JSON.parse(v);
    } catch (e) {
      return fallback;
    }
  }

  function writeJson(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
      return true;
    } catch (e) {
      return false;
    }
  }

  function mergeCleanListings(existing, incoming, fallbackCat) {
    var out = [];
    var seen = {};
    existing.forEach(function (item, i) {
      var clean = sanitizeListing(item, i);
      if (!clean) return;
      var sig = (clean.title.toLowerCase() + "|" + (clean.link || "") + "|" + (clean.town || "").toLowerCase());
      if (seen[sig]) return;
      seen[sig] = true;
      out.push(clean);
    });
    incoming.forEach(function (item, i) {
      var clean = sanitizeListing(item, existing.length + i, fallbackCat);
      if (!clean) return;
      var sig = (clean.title.toLowerCase() + "|" + (clean.link || "") + "|" + (clean.town || "").toLowerCase());
      if (seen[sig]) return;
      seen[sig] = true;
      out.push(clean);
    });
    return out;
  }

  function purgeLegacyIndexedDB(onMerged) {
    if (typeof indexedDB === "undefined") return;
    try {
      var req = indexedDB.open("bf_flip_ledger_v1");
      req.onsuccess = function () {
        var db = req.result;
        if (!db || !db.objectStoreNames || !db.objectStoreNames.contains("deals")) {
          if (db) db.close();
          return;
        }
        try {
          var tx = db.transaction("deals", "readwrite");
          var store = tx.objectStore("deals");
          var getAll = store.getAll();
          getAll.onsuccess = function () {
            var rows = Array.isArray(getAll.result) ? getAll.result : [];
            if (rows.length) {
              var current = readJson(LS_LISTINGS, []);
              var merged = mergeCleanListings(Array.isArray(current) ? current : [], rows);
              writeJson(LS_LISTINGS, merged);
              try { store.clear(); } catch (e2) {}
              if (typeof onMerged === "function") onMerged(merged);
            }
          };
          tx.oncomplete = function () { try { db.close(); } catch (e3) {} };
          tx.onerror = function () { try { db.close(); } catch (e4) {} };
        } catch (e1) {
          try { db.close(); } catch (e5) {}
        }
      };
      req.onerror = function () {};
    } catch (e) {}
  }

  /* Run once per page load to clear ONLY Bargain Finder's own old look/deal/summary settings
     while preserving returning visitors' saved searches, saved listings, and other apps' data. */
  function sanitizeLegacyStorage(onMerged) {
    try {
      var current = readJson(LS_LISTINGS, []);
      var collected = Array.isArray(current) ? current : [];
      var migrated = false;

      LEGACY_ARRAY_KEYS.forEach(function (k) {
        var raw = readJson(k, null);
        if (Array.isArray(raw) && raw.length) {
          var fbCat = (k === "cds_rows" || k === "cds_vans" || k === "cds_items") ? "caravan" : "";
          collected = mergeCleanListings(collected, raw, fbCat);
          migrated = true;
        }
        try { localStorage.removeItem(k); } catch (e) {}
      });

      LEGACY_PURGE_KEYS.forEach(function (k) {
        try { localStorage.removeItem(k); } catch (e) {}
      });

      var clean = mergeCleanListings([], collected);
      if (migrated || clean.length !== (Array.isArray(current) ? current.length : 0)) {
        writeJson(LS_LISTINGS, clean);
      } else if (Array.isArray(current) && current.length) {
        writeJson(LS_LISTINGS, clean);
      }

      purgeLegacyIndexedDB(onMerged);
      return clean;
    } catch (e) {
      return [];
    }
  }

  function getListings() {
    var raw = readJson(LS_LISTINGS, []);
    return mergeCleanListings([], Array.isArray(raw) ? raw : []);
  }

  function saveListings(list) {
    var clean = mergeCleanListings([], Array.isArray(list) ? list : []);
    writeJson(LS_LISTINGS, clean);
    return clean;
  }

  function addListing(entry) {
    var clean = sanitizeListing(entry, Date.now());
    if (!clean) return null;
    var list = getListings();
    list.unshift(clean);
    saveListings(list);
    return clean;
  }

  function updateListingStatus(id, status) {
    if (ALLOWED_STATUS.indexOf(status) < 0) return getListings();
    var list = getListings().map(function (it) {
      if (it.id === id) it.status = status;
      return it;
    });
    return saveListings(list);
  }

  function removeListing(id) {
    var list = getListings().filter(function (it) { return it.id !== id; });
    return saveListings(list);
  }

  function getSearches() {
    var saved = readJson(LS_SEARCHES, null);
    if (!Array.isArray(saved)) return DEFAULT_SEARCHES.slice();
    return saved.map(function (s, i) {
      var chk = stripHintWords((s && (s.checkedDate != null ? s.checkedDate : s.dateRead)) || "");
      return {
        id: String((s && s.id) || ("s-" + i)),
        title: stripHintWords(s && s.title),
        cat: String((s && s.cat) || "all"),
        url: safeUrl(s && s.url),
        notes: stripHintWords(s && s.notes),
        checkedDate: chk,
        dateRead: stripHintWords((s && s.dateRead) || chk)
      };
    }).filter(function (s) { return s.title && s.url; });
  }

  function saveSearches(list) {
    writeJson(LS_SEARCHES, list);
    return list;
  }

  function addSearch(entry) {
    var url = safeUrl(entry && entry.url);
    var title = stripHintWords(entry && entry.title);
    if (!title || !url) return null;
    var list = getSearches();
    var item = {
      id: "s-" + Date.now().toString(36),
      title: title,
      cat: String((entry && entry.cat) || "all"),
      url: url,
      notes: stripHintWords(entry && entry.notes),
      checkedDate: "",
      dateRead: todayIso()
    };
    list.unshift(item);
    saveSearches(list);
    return item;
  }

  function removeSearch(id) {
    var list = getSearches().filter(function (s) { return s.id !== id; });
    return saveSearches(list);
  }

  function getChecklistState(key) {
    var obj = readJson(key || LS_CHK_CORE, {});
    return obj && typeof obj === "object" ? obj : {};
  }

  function setChecklistTick(key, id, checked) {
    var st = getChecklistState(key);
    st[id] = !!checked;
    writeJson(key || LS_CHK_CORE, st);
    return st;
  }

  function resetChecklist(key) {
    writeJson(key || LS_CHK_CORE, {});
    return {};
  }

  function csvSafeCell(v) {
    var s = String(v == null ? "" : v).replace(/\r?\n/g, " ");
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  }

  function exportListingsCsv() {
    var rows = [["Title", "Category", "Town", "Seller asking", "Date read", "Status", "Listing URL", "Notes"]];
    getListings().forEach(function (it) {
      rows.push([
        it.title,
        it.cat,
        it.town,
        it.ask != null ? it.ask : "",
        it.dateRead,
        it.status,
        it.link,
        it.notes
      ]);
    });
    return rows.map(function (r) { return r.map(csvSafeCell).join(","); }).join("\r\n");
  }

  root.BFHonest = {
    DATA_READ_DATE: DATA_READ_DATE,
    DATA_READ_LABEL: DATA_READ_LABEL,
    LS_CHK_CORE: LS_CHK_CORE,
    LS_CHK_VAN: LS_CHK_VAN,
    LEGACY_PURGE_KEYS: LEGACY_PURGE_KEYS.slice(),
    ALLOWED_STATUS: ALLOWED_STATUS,
    PLACES: PLACES,
    DEFAULT_SEARCHES: DEFAULT_SEARCHES,
    CHECKLIST_CORE: CHECKLIST_CORE,
    CHECKLIST_CARAVAN: CHECKLIST_CARAVAN,
    esc: esc,
    todayIso: todayIso,
    safeUrl: safeUrl,
    formatAsking: formatAsking,
    formatCheckedLabel: formatCheckedLabel,
    sanitizeLegacyStorage: sanitizeLegacyStorage,
    getListings: getListings,
    saveListings: saveListings,
    addListing: addListing,
    updateListingStatus: updateListingStatus,
    removeListing: removeListing,
    getSearches: getSearches,
    addSearch: addSearch,
    removeSearch: removeSearch,
    getChecklistState: getChecklistState,
    setChecklistTick: setChecklistTick,
    resetChecklist: resetChecklist,
    exportListingsCsv: exportListingsCsv
  };

  // Run automatically on load so returning visitors never see stale saved figures or stuck look settings
  sanitizeLegacyStorage();
})(typeof window !== "undefined" ? window : globalThis);
