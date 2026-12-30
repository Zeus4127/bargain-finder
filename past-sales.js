/* Bargain Finder: Lazy loader & UI controller for recorded past sales + alike-sales price line (honest-4).
   - Loads sales.js ONLY on demand (user picks a model/group, scrolls to Past Sales, or taps Load).
   - Preserves body, gearbox, kilometres, fuel, year, sale date and buyer's premium status from original records; never guesses missing fields.
   - Separates mixed bodies, wide year spans (>10y), old sales (>24m), projects, replicas/tributes, customs/hot rods and damaged cars.
   - Plots a price line ONLY when >= 5 alike sales remain; otherwise shows the plain list and 0 dots.
   - Strictly newest first. Never sorted by price. Zero valuations or ratings. */
(function (root) {
  "use strict";

  var PAGE_SIZE = 40;
  var CHECKED_DATE = "2026-12-30";
  var CUTOFF_12M = "2025-12-30";
  var CUTOFF_24M = "2025-01";
  var MAX_YEAR_SPAN = 10;

  var PAT_PROJECT = /\b(project|rolling shell|shell|unfinished|restoration|barn find|parts|roller)\b/i;
  var PAT_REPLICA = /\b(replica|tribute|evocation|clone|recreation|lookalike)\b/i;
  var PAT_CUSTOM = /\b(restomod|custom|hot\s*rod|street\s*rod|rat\s*rod|race\s*car|drag\s*car|track\s*car)\b/i;
  var PAT_DAMAGED = /\b(damag|wreck|salvage|write[\s-]?off|written[\s-]?off|flood|fire|burnt|hail|crash|non[\s-]?runner|not running|no engine|no motor)\b/i;

  var loadPromise = null;
  var allRows = [];
  var auditMeta = null;
  var modelsByName = {};
  var alikeGroupsById = {};
  var alikeGroupsList = [];
  var plainModelsList = [];

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function money(n) {
    return root.PriceLine ? root.PriceLine.money(n) : ("$" + Math.round(Number(n) || 0).toLocaleString("en-AU"));
  }

  function fmtDate(iso) {
    return root.PriceLine ? root.PriceLine.fmtDate(iso) : String(iso || "");
  }

  function fmtKm(km, odoUnit) {
    if (!km || !isFinite(km) || km <= 0) return "Not recorded";
    var base = Math.round(km).toLocaleString("en-AU") + " km";
    return odoUnit === 2 ? (base + " (from mi)") : base;
  }

  function bpLabel(bp) {
    return bp === "not_included" ? "Buyer's premium: not included (hammer)" : "Buyer's premium: not known";
  }

  function bpShortBadge(bp) {
    return bp === "not_included" ? "BP not included" : "BP not known";
  }

  function splitYearClusters(rows) {
    var byYear = rows.slice().sort(function (a, b) { return a.year - b.year; });
    var clusters = [];
    for (var i = 0; i < byYear.length; i++) {
      var r = byYear[i];
      if (!clusters.length) {
        clusters.push([r]);
      } else {
        var cur = clusters[clusters.length - 1];
        if (r.year - cur[0].year <= MAX_YEAR_SPAN) {
          cur.push(r);
        } else {
          clusters.push([r]);
        }
      }
    }
    return clusters;
  }

  function sortNewestFirst(list) {
    return list.slice().sort(function (a, b) {
      if (a.sortDate !== b.sortDate) return a.sortDate < b.sortDate ? 1 : -1;
      return a.origIndex - b.origIndex;
    });
  }

  function unpack(raw) {
    var M = raw.M || [], L = raw.L || [], S = raw.S || [], B = raw.B || [], G = raw.G || [], F = raw.F || [], R = raw.R || [];
    var bpMap = raw.bpBySource || {};
    var rows = [];
    modelsByName = {};
    alikeGroupsById = {};
    alikeGroupsList = [];
    plainModelsList = [];

    for (var i = 0; i < R.length; i++) {
      var t = R[i];
      var make = M[t[1]] || "";
      var model = t[2] || "";
      var item = [t[0], make, model].filter(Boolean).join(" ");
      var exactModel = (make && model) ? (make + " " + model) : "";
      var date = t[4] || "";
      var sortDate = date.length === 7 ? (date + "-00") : date;
      var place = L[t[5]] || "";
      var source = S[t[6]] || "";
      var body = B[t[8]] || "";
      var trans = G[t[9]] || "";
      var km = t[10] ? Number(t[10]) : null;
      var odoUnit = t[11] || 0;
      var fuel = F[t[12]] || "";
      var lot = t[13] || 0;
      var bp = bpMap[source] || "not_known";

      var textCheck = model + " " + body;
      var isProject = PAT_PROJECT.test(textCheck);
      var isReplica = PAT_REPLICA.test(textCheck);
      var isCustom = PAT_CUSTOM.test(textCheck) || body === "Hot rod" || body === "Race car";
      var isDamaged = PAT_DAMAGED.test(textCheck);
      var isOld = date < CUTOFF_24M;
      var isAging = !isOld && date < CUTOFF_12M;

      var flags = [];
      if (isProject) flags.push({ text: "Project / shell", warn: true });
      if (isDamaged) flags.push({ text: "Damaged / wreck", warn: true });
      if (isReplica) flags.push({ text: "Replica / tribute", warn: true });
      if (isCustom) flags.push({ text: "Custom / hot rod", warn: true });
      if (isOld) flags.push({ text: "Old sale (" + date.slice(0, 4) + ")", warn: true });
      else if (isAging) flags.push({ text: "Over 12 months old", warn: false });

      var rec = {
        year: t[0],
        make: make,
        model: model,
        item: item,
        exactModel: exactModel,
        price: t[3],
        date: date,
        sortDate: sortDate,
        dateYear: date.slice(0, 4),
        place: place,
        source: source,
        origIndex: t[7],
        body: body,
        trans: trans,
        km: km,
        odoUnit: odoUnit,
        fuel: fuel,
        lot: lot,
        bp: bp,
        isProject: isProject,
        isReplica: isReplica,
        isCustom: isCustom,
        isDamaged: isDamaged,
        isOld: isOld,
        isAging: isAging,
        repeatOdoPeers: [],
        alikeGroupId: "",
        flags: flags,
        searchBlob: (item + " " + body + " " + trans + " " + fuel + " " + place + " " + source + " " + date).toLowerCase()
      };
      rows.push(rec);
      if (exactModel) {
        if (!modelsByName[exactModel]) modelsByName[exactModel] = [];
        modelsByName[exactModel].push(rec);
      }
    }

    // Mark exact-odometer repeat pairs (kept because records show separate dates, lots & prices)
    var odoBuckets = {};
    rows.forEach(function (r) {
      if (!r.km || !r.exactModel) return;
      var k = r.year + "|" + r.exactModel + "|" + r.km;
      if (!odoBuckets[k]) odoBuckets[k] = [];
      odoBuckets[k].push(r);
    });
    Object.keys(odoBuckets).forEach(function (k) {
      var list = odoBuckets[k];
      if (list.length > 1) {
        list.forEach(function (r) {
          r.repeatOdoPeers = list.filter(function (o) { return o !== r; });
          r.flags.push({ text: "Same odo in " + list.length + " auctions", warn: true });
        });
      }
    });

    // Build strict alike groups (>= 5 alike sales):
    // same exactModel + same recorded body + <= 10y vehicle-year span + recent sale (<= 24m) + not project/replica/custom/damaged
    Object.keys(modelsByName).forEach(function (mName) {
      var mRows = modelsByName[mName];
      var byBody = {};
      mRows.forEach(function (r) {
        if (!r.body || r.isOld || r.isProject || r.isReplica || r.isCustom || r.isDamaged) return;
        if (!byBody[r.body]) byBody[r.body] = [];
        byBody[r.body].push(r);
      });
      var hasAnyPlottable = false;
      Object.keys(byBody).forEach(function (bodyName) {
        var clusters = splitYearClusters(byBody[bodyName]);
        clusters.forEach(function (cl) {
          if (cl.length >= 5) {
            hasAnyPlottable = true;
            var yrs = cl.map(function (r) { return r.year; });
            var yLo = Math.min.apply(null, yrs);
            var yHi = Math.max.apply(null, yrs);
            var yrSpanTxt = yLo === yHi ? String(yLo) : (yLo + "–" + yHi);
            var id = "G|" + mName + "|" + bodyName + "|" + yrSpanTxt;
            var label = mName + " · " + bodyName + " (" + yrSpanTxt + ")";
            var ordered = sortNewestFirst(cl);
            var bpSet = {};
            ordered.forEach(function (r) { bpSet[r.bp] = true; });
            var bpKeys = Object.keys(bpSet);
            var bpSummary = bpKeys.length === 1 ? bpLabel(bpKeys[0]) : "Buyer's premium: mixed / see each sale";
            var group = {
              id: id,
              model: mName,
              body: bodyName,
              yrSpanTxt: yrSpanTxt,
              label: label,
              sales: ordered,
              count: ordered.length,
              totalModelCount: mRows.length,
              bpSummary: bpSummary,
              plottable: true
            };
            alikeGroupsById[id] = group;
            alikeGroupsList.push(group);
            ordered.forEach(function (r) { r.alikeGroupId = id; });
          }
        });
      });

      var hasExtraRows = mRows.some(function (r) { return !r.alikeGroupId; });
      // Keep plain-list model entries for models without an alike group or with ungrouped mixed rows
      plainModelsList.push({
        id: "M|" + mName,
        model: mName,
        count: mRows.length,
        hasAlikeGroup: hasAnyPlottable,
        hasExtraRows: hasExtraRows
      });
    });

    alikeGroupsList.sort(function (a, b) {
      return (b.count - a.count) || a.label.localeCompare(b.label);
    });
    plainModelsList.sort(function (a, b) {
      return (b.count - a.count) || a.model.localeCompare(b.model);
    });

    auditMeta = raw.audit || null;
    allRows = rows;
    return rows;
  }

  function explainWhyNoLine(modelName, list) {
    if (!list.length) return "No recorded sales for this model.";
    var bodies = {};
    var blankBody = 0;
    var oldCount = 0;
    var specialCount = 0;
    var yrs = [];
    list.forEach(function (r) {
      yrs.push(r.year);
      if (r.body) bodies[r.body] = (bodies[r.body] || 0) + 1;
      else blankBody++;
      if (r.isOld) oldCount++;
      if (r.isProject || r.isReplica || r.isCustom || r.isDamaged) specialCount++;
    });
    var reasons = [];
    var bodyKeys = Object.keys(bodies);
    if (bodyKeys.length > 1 || (bodyKeys.length >= 1 && blankBody > 0)) {
      var parts = bodyKeys.map(function (b) { return bodies[b] + " " + b; });
      if (blankBody) parts.push(blankBody + " body not recorded");
      reasons.push("mixed bodies (" + parts.join(", ") + ")");
    } else if (bodyKeys.length === 0 && blankBody > 0) {
      reasons.push("body not recorded in source (" + blankBody + " sales)");
    }
    var ySpan = Math.max.apply(null, yrs) - Math.min.apply(null, yrs);
    if (ySpan > MAX_YEAR_SPAN) {
      reasons.push("wide vehicle-year span (" + Math.min.apply(null, yrs) + "–" + Math.max.apply(null, yrs) + ")");
    }
    if (oldCount > 0) {
      reasons.push(oldCount + (oldCount === 1 ? " old sale (>24 months)" : " old sales (>24 months)"));
    }
    if (specialCount > 0) {
      reasons.push(specialCount + " replica/tribute, custom or project " + (specialCount === 1 ? "car" : "cars"));
    }
    if (!reasons.length) {
      reasons.push("only " + list.length + (list.length === 1 ? " sale recorded" : " sales recorded"));
    }
    return "No single alike group has 5 recent recorded sales: " + reasons.join("; ") + ".";
  }

  function loadSales() {
    if (allRows.length) return Promise.resolve(allRows);
    if (root.BF_SALES_DATA && root.BF_SALES_DATA.R) {
      return Promise.resolve(unpack(root.BF_SALES_DATA));
    }
    if (loadPromise) return loadPromise;
    loadPromise = new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = "sales.js";
      s.async = true;
      s.onload = function () {
        if (root.BF_SALES_DATA && root.BF_SALES_DATA.R) {
          resolve(unpack(root.BF_SALES_DATA));
        } else {
          loadPromise = null;
          reject(new Error("Recorded sales data unavailable."));
        }
      };
      s.onerror = function () {
        loadPromise = null;
        reject(new Error("Could not load recorded sales right now."));
      };
      document.head.appendChild(s);
    });
    return loadPromise;
  }

  function parseYearFilter(str) {
    var s = String(str || "").trim();
    if (!s) return null;
    var range = s.match(/^(\d{4})\s*[-–]\s*(\d{4})$/);
    if (range) {
      var a = parseInt(range[1], 10), b = parseInt(range[2], 10);
      return { min: Math.min(a, b), max: Math.max(a, b) };
    }
    var exact = s.match(/^(\d{4})$/);
    if (exact) {
      var y = parseInt(exact[1], 10);
      return { min: y, max: y };
    }
    return { prefix: s };
  }

  function renderFlagsHtml(flags) {
    if (!flags || !flags.length) return "";
    return '<div class="pl-tags">' + flags.map(function (f) {
      return '<span class="pl-tag' + (f.warn ? ' warn' : '') + '">' + esc(f.text) + '</span>';
    }).join("") + '</div>';
  }

  function initHome() {
    var stage = document.querySelector(".stage");
    var plSelect = document.getElementById("plModel");
    var plQuick = document.getElementById("plQuick");
    var plCount = document.getElementById("plCount");
    var plStatus = document.getElementById("plStatus");
    var plMini = document.getElementById("plMini");
    var psSection = document.getElementById("past-sales");
    if (!stage || !plSelect || !psSection) return;

    var line = root.PriceLine.create(stage);
    var loaded = false;
    var shownLimit = PAGE_SIZE;
    var currentSel = "";
    var currentSales = [];
    var currentPlottable = false;
    var currentLabel = "";

    // Past Sales explorer controls
    var psLoadWrap = document.getElementById("psLoadWrap");
    var psLoadBtn = document.getElementById("psLoadBtn");
    var psBodyWrap = document.getElementById("psBodyWrap");
    var psAudit = document.getElementById("psAudit");
    var psQuery = document.getElementById("psQuery");
    var psMake = document.getElementById("psMake");
    var psModel = document.getElementById("psModel");
    var psBody = document.getElementById("psBody");
    var psYear = document.getElementById("psYear");
    var psDate = document.getElementById("psDate");
    var psClear = document.getElementById("psClear");
    var psMeta = document.getElementById("psMeta");
    var psTbody = document.getElementById("psTbody");
    var psCards = document.getElementById("psCards");
    var psMoreBtn = document.getElementById("psMoreBtn");
    var psMoreNote = document.getElementById("psMoreNote");

    function highlightQuick(selVal) {
      if (!plQuick) return;
      [].forEach.call(plQuick.querySelectorAll("button[data-sel]"), function (b) {
        b.setAttribute("aria-pressed", b.dataset.sel === selVal ? "true" : "false");
      });
    }

    function renderMiniList(activeIdx) {
      if (!plMini) return;
      if (!currentSales.length) {
        plMini.innerHTML = "";
        plMini.hidden = true;
        return;
      }
      plMini.hidden = false;
      plMini.innerHTML = currentSales.map(function (s, i) {
        var titleBits = [
          s.year,
          s.body || "Body not recorded",
          s.trans || "Gearbox not recorded"
        ].join(" · ");
        var metaBits = [
          "Km: " + fmtKm(s.km, s.odoUnit),
          fmtDate(s.date),
          s.place,
          s.source,
          bpShortBadge(s.bp)
        ].filter(Boolean).join(" · ");
        var cls = "pl-mrow" + (currentPlottable ? (i === activeIdx ? " on" : "") : " static");
        var attrs = currentPlottable
          ? ('type="button" data-dot-idx="' + i + '" aria-pressed="' + (i === activeIdx ? "true" : "false") + '"')
          : ('type="button" disabled aria-disabled="true"');
        return '<li><button ' + attrs + ' class="' + cls + '">' +
          '<span class="pl-mrow-top">' +
            '<span class="pl-mrow-title">' + esc(titleBits) + '</span>' +
            '<span class="pl-mrow-price">' + esc(money(s.price)) + '</span>' +
          '</span>' +
          '<span class="pl-mrow-sub">' + esc(metaBits) + '</span>' +
          renderFlagsHtml(s.flags) +
        '</button></li>';
      }).join("");
    }

    function showSelection(selVal) {
      currentSel = selVal || "";
      highlightQuick(currentSel);

      if (!currentSel) {
        currentSales = [];
        currentPlottable = false;
        currentLabel = "";
        plCount.textContent = "Pick a model group";
        plStatus.className = "pl-detail";
        plStatus.innerHTML = "Dots plot only when at least <b>5 alike sales</b> share the same model, recorded body, a 10-year vehicle span, and recent sale dates (last 24 months). No dot is pre-selected. Buyer's premium is always stated or marked <b>not known</b>.";
        renderMiniList(-1);
        line.setGroup({ label: "", sales: [], plottable: false });
        return;
      }

      if (currentSel.indexOf("G|") === 0 && alikeGroupsById[currentSel]) {
        var grp = alikeGroupsById[currentSel];
        currentSales = grp.sales;
        currentPlottable = true;
        currentLabel = grp.label;
        var extraCount = grp.totalModelCount - grp.count;
        var extraNote = extraCount > 0
          ? (" (" + extraCount + " unlike/other " + esc(grp.model) + " " + (extraCount === 1 ? "sale" : "sales") + " kept off this line.)")
          : "";
        plCount.textContent = grp.count + " alike sales";
        var summaryHtml = "<b>" + esc(grp.label) + ":</b> " + grp.count + " alike sales plotted newest-first below. All dots are equal — tap any dot or row to inspect its exact price, body, gearbox, km and date. <b>" + esc(grp.bpSummary) + ".</b>" + extraNote;
        plStatus.className = "pl-detail";
        plStatus.innerHTML = summaryHtml;
        renderMiniList(-1);
        line.setGroup({
          label: grp.label,
          sales: grp.sales,
          plottable: true,
          bpSummary: grp.bpSummary,
          onSelect: function (idx) {
            var s = grp.sales[idx];
            if (!s) return;
            var peerNote = s.repeatOdoPeers.length
              ? (" Same odometer also sold on " + fmtDate(s.repeatOdoPeers[0].date) + " for " + money(s.repeatOdoPeers[0].price) + " (separate auction lot).")
              : "";
            plStatus.className = "pl-detail";
            plStatus.innerHTML = "<b>Recorded sale: " + esc(s.year + " " + grp.model) + "</b> — sold for <b>" + esc(money(s.price)) + "</b> on " + esc(fmtDate(s.date)) +
              " &middot; Body: " + esc(s.body || "not recorded") +
              " &middot; Gearbox: " + esc(s.trans || "not recorded") +
              " &middot; Km: " + esc(fmtKm(s.km, s.odoUnit)) +
              " &middot; " + esc(s.place) + " &middot; " + esc(s.source) +
              (s.lot ? (" (Lot " + s.lot + ")") : "") +
              ". <b>" + esc(bpLabel(s.bp)) + ".</b>" + esc(peerNote);
            renderMiniList(idx);
          },
          onClear: function () {
            plStatus.className = "pl-detail";
            plStatus.innerHTML = summaryHtml;
            renderMiniList(-1);
          }
        });
        return;
      }

      // Plain-list model selection (M|Model Name) — too few alike sales to plot a line
      var mName = currentSel.indexOf("M|") === 0 ? currentSel.slice(2) : currentSel;
      var mList = modelsByName[mName] || [];
      currentSales = mList;
      currentPlottable = false;
      currentLabel = mName;
      var countTxt = mList.length === 1 ? "1 recorded sale" : (mList.length + " recorded sales");
      var why = explainWhyNoLine(mName, mList);
      plCount.textContent = countTxt + " (no line)";
      plStatus.className = "pl-few-box";
      plStatus.innerHTML = "<b>Too few alike sales to plot a line — plain list shown below.</b> " + esc(why) + " Each row below shows recorded body, gearbox, km, sale date and buyer's premium status without guessing missing details.";
      renderMiniList(-1);
      line.setGroup({
        label: mName,
        sales: mList,
        plottable: false,
        reason: why
      });
    }

    function populateControls() {
      var opts = '<option value="">Choose an alike model group or plain list…</option>';
      opts += '<optgroup label="Alike groups with 5+ recent sales (plotted on line — ' + alikeGroupsList.length + ')">';
      alikeGroupsList.forEach(function (g) {
        opts += '<option value="' + esc(g.id) + '">' + esc(g.label) + ' (' + g.count + ' alike sales)</option>';
      });
      opts += '</optgroup>';

      var mixedOrThin = plainModelsList.filter(function (m) { return !m.hasAlikeGroup || m.hasExtraRows; });
      opts += '<optgroup label="Mixed or fewer than 5 alike sales (plain list only, no line — ' + mixedOrThin.length + ')">';
      mixedOrThin.forEach(function (m) {
        opts += '<option value="' + esc(m.id) + '">' + esc(m.model) + ' (' + m.count + (m.count === 1 ? ' sale' : ' sales') + ' — plain list)</option>';
      });
      opts += '</optgroup>';

      plSelect.innerHTML = opts;
      if (currentSel) plSelect.value = currentSel;

      // Populate Make, Body, and Sale-date filters
      var makes = [], seenMk = {};
      var bodies = [], seenBd = {};
      var dateYears = {};
      allRows.forEach(function (r) {
        if (r.make && !seenMk[r.make]) { seenMk[r.make] = true; makes.push(r.make); }
        if (r.body && !seenBd[r.body]) { seenBd[r.body] = true; bodies.push(r.body); }
        if (r.dateYear) dateYears[r.dateYear] = true;
      });
      makes.sort(function (a, b) { return a.localeCompare(b); });
      bodies.sort(function (a, b) { return a.localeCompare(b); });

      psMake.innerHTML = '<option value="">All makes (' + makes.length + ')</option>' +
        makes.map(function (mk) { return '<option value="' + esc(mk) + '">' + esc(mk) + '</option>'; }).join("");

      if (psBody) {
        psBody.innerHTML = '<option value="">All bodies</option>' +
          bodies.map(function (bd) { return '<option value="' + esc(bd) + '">' + esc(bd) + '</option>'; }).join("") +
          '<option value="__blank__">Not recorded</option>';
      }

      var dYrs = Object.keys(dateYears).sort(function (a, b) { return b.localeCompare(a); });
      psDate.innerHTML = '<option value="">All sale dates</option>' +
        dYrs.map(function (y) { return '<option value="' + esc(y) + '">' + esc(y) + '</option>'; }).join("");

      if (auditMeta && psAudit) {
        psAudit.innerHTML = "<b>" + auditMeta.keptCount.toLocaleString("en-AU") + " recorded past sales shown</b> (checked from " +
          auditMeta.originalCount.toLocaleString("en-AU") + " original auction rows &middot; <b>" + auditMeta.excludedTotal + " left out:</b> " +
          auditMeta.excludedNotSale + " passed-in / top-bid lots that did not sell, " +
          auditMeta.excludedJustCarsForbidden + " Seven82 rows traced to Just Cars whose terms forbid republishing, " +
          auditMeta.excludedSourceUnverified + " unverified source [Grays]). " +
          "Sources kept: Burns &amp; Co (" + (auditMeta.keptBySource["Burns & Co"] || 0).toLocaleString("en-AU") + " &middot; buyer's premium not included), " +
          "Chicane Auctions (" + (auditMeta.keptBySource["Chicane Auctions"] || 0) + " &middot; buyer's premium not known), " +
          "Seven82 Motors (" + (auditMeta.keptBySource["Seven82 Motors"] || 0) + " &middot; buyer's premium not known), " +
          "Lloyds Auctions (" + (auditMeta.keptBySource["Lloyds Auctions"] || 0) + " &middot; buyer's premium not known). " +
          "Body, gearbox and km are shown from the original record only (never guessed). Condition/damage is not recorded unless stated in the lot name; " +
          auditMeta.repeatOdoPairCount + " exact-odometer pairs sold in separate auction nights/lots are kept and flagged.";
      }
    }

    function renderSalesTable() {
      var q = (psQuery.value || "").trim().toLowerCase();
      var mk = psMake.value || "";
      var mod = (psModel.value || "").trim().toLowerCase();
      var bd = psBody ? (psBody.value || "") : "";
      var yrF = parseYearFilter(psYear.value);
      var dtF = psDate.value || "";

      // Filter preserves strict newest-first order (never sorted by price)
      var filtered = allRows.filter(function (r) {
        if (mk && r.make !== mk) return false;
        if (mod && r.model.toLowerCase().indexOf(mod) < 0) return false;
        if (bd === "__blank__" && r.body !== "") return false;
        if (bd && bd !== "__blank__" && r.body !== bd) return false;
        if (dtF && r.date.indexOf(dtF) !== 0) return false;
        if (yrF) {
          if (yrF.prefix) {
            if (String(r.year).indexOf(yrF.prefix) !== 0) return false;
          } else if (r.year < yrF.min || r.year > yrF.max) {
            return false;
          }
        }
        if (q && r.searchBlob.indexOf(q) < 0) return false;
        return true;
      });

      var slice = filtered.slice(0, shownLimit);
      psMeta.textContent = "Showing " + slice.length.toLocaleString("en-AU") + " of " + filtered.length.toLocaleString("en-AU") + " matching sales";

      if (!slice.length) {
        psTbody.innerHTML = '<tr><td colspan="7" class="muted">No recorded past sales match those filters. Clear a filter to see all ' + allRows.length.toLocaleString("en-AU") + ' recorded sales.</td></tr>';
        psCards.innerHTML = '<div class="ps-card"><p class="muted">No recorded past sales match those filters.</p></div>';
      } else {
        psTbody.innerHTML = slice.map(function (r) {
          var selTarget = r.alikeGroupId || (r.exactModel ? ("M|" + r.exactModel) : "");
          var btnLabel = r.alikeGroupId ? "On line" : "Plain list";
          var plotBtn = selTarget
            ? '<button type="button" class="ps-plot-btn" data-sel="' + esc(selTarget) + '">' + btnLabel + '</button>'
            : "";
          var bodyTxt = r.body || "Not recorded";
          var transTxt = r.trans || "Not recorded";
          return '<tr>' +
            '<td><b>' + esc(r.item) + '</b>' + renderFlagsHtml(r.flags) + '</td>' +
            '<td>' + esc(bodyTxt) + '<span class="ps-spec-sub">' + esc(transTxt) + '</span></td>' +
            '<td class="ps-km">' + esc(fmtKm(r.km, r.odoUnit)) + '</td>' +
            '<td class="ps-pr">' + esc(money(r.price)) + '<small>' + esc(bpShortBadge(r.bp)) + '</small></td>' +
            '<td class="ps-dt">' + esc(fmtDate(r.date)) + '</td>' +
            '<td>' + esc(r.source) + '<span class="ps-spec-sub">' + esc(r.place) + (r.lot ? (' · Lot ' + r.lot) : '') + '</span></td>' +
            '<td>' + plotBtn + '</td>' +
          '</tr>';
        }).join("");

        psCards.innerHTML = slice.map(function (r) {
          var selTarget = r.alikeGroupId || (r.exactModel ? ("M|" + r.exactModel) : "");
          var btnLabel = r.alikeGroupId ? "Show alike group on price line" : "Open plain list above";
          var plotBtn = selTarget
            ? '<div class="ps-card-act"><button type="button" class="ps-plot-btn" data-sel="' + esc(selTarget) + '">' + btnLabel + '</button></div>'
            : "";
          return '<article class="ps-card">' +
            '<div class="ps-card-top"><b>' + esc(r.item) + '</b><span>' + esc(money(r.price)) + '</span></div>' +
            '<div class="ps-card-meta">' +
              '<span>Body: ' + esc(r.body || "not recorded") + '</span>' +
              '<span>Gearbox: ' + esc(r.trans || "not recorded") + '</span>' +
              '<span>Km: ' + esc(fmtKm(r.km, r.odoUnit)) + '</span>' +
            '</div>' +
            '<div class="ps-card-meta">' +
              '<span>' + esc(fmtDate(r.date)) + '</span>' +
              '<span>' + esc(r.place) + '</span>' +
              '<span>' + esc(r.source) + '</span>' +
              '<span>' + esc(bpShortBadge(r.bp)) + '</span>' +
            '</div>' +
            renderFlagsHtml(r.flags) +
            plotBtn +
          '</article>';
        }).join("");
      }

      var rem = filtered.length - slice.length;
      psMoreBtn.hidden = rem <= 0;
      if (rem > 0) {
        psMoreBtn.textContent = "Show " + Math.min(PAGE_SIZE, rem) + " more sales (" + rem.toLocaleString("en-AU") + " remaining)";
        psMoreNote.textContent = "";
      } else {
        psMoreNote.textContent = filtered.length ? "All matching recorded sales shown." : "";
      }
    }

    function ensureLoaded(afterFn) {
      if (loaded) {
        if (typeof afterFn === "function") afterFn();
        return;
      }
      if (psLoadBtn) {
        psLoadBtn.disabled = true;
        psLoadBtn.textContent = "Loading recorded sales…";
      }
      loadSales().then(function () {
        loaded = true;
        populateControls();
        if (psLoadWrap) psLoadWrap.hidden = true;
        if (psBodyWrap) psBodyWrap.hidden = false;
        renderSalesTable();
        if (typeof afterFn === "function") afterFn();
      }).catch(function (err) {
        if (psLoadBtn) {
          psLoadBtn.disabled = false;
          psLoadBtn.textContent = "Retry loading recorded past sales";
        }
        plStatus.className = "pl-few-box";
        plStatus.textContent = (err && err.message) || "Could not load recorded sales right now.";
      });
    }

    function pickSelection(selVal, scrollToTop) {
      ensureLoaded(function () {
        plSelect.value = selVal;
        showSelection(selVal);
        if (scrollToTop) {
          stage.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      });
    }

    plSelect.addEventListener("change", function () {
      var val = plSelect.value;
      if (!val) {
        showSelection("");
        return;
      }
      pickSelection(val, false);
    });

    if (plQuick) {
      plQuick.addEventListener("click", function (e) {
        var b = e.target.closest("button[data-sel]");
        if (!b) return;
        pickSelection(b.dataset.sel, false);
      });
    }

    if (plMini) {
      plMini.addEventListener("click", function (e) {
        var btn = e.target.closest("button[data-dot-idx]");
        if (!btn || !currentPlottable || !currentSales.length) return;
        line.selectIndex(Number(btn.dataset.dotIdx));
      });
    }

    if (psLoadBtn) {
      psLoadBtn.addEventListener("click", function () { ensureLoaded(); });
    }

    function onFilterChange() {
      shownLimit = PAGE_SIZE;
      if (!loaded) ensureLoaded(renderSalesTable);
      else renderSalesTable();
    }

    [psQuery, psModel, psYear].forEach(function (inp) {
      if (inp) inp.addEventListener("input", onFilterChange);
    });
    [psMake, psBody, psDate].forEach(function (sel) {
      if (sel) sel.addEventListener("change", onFilterChange);
    });

    if (psClear) {
      psClear.addEventListener("click", function () {
        psQuery.value = "";
        psMake.value = "";
        psModel.value = "";
        if (psBody) psBody.value = "";
        psYear.value = "";
        psDate.value = "";
        shownLimit = PAGE_SIZE;
        if (loaded) renderSalesTable();
      });
    }

    if (psMoreBtn) {
      psMoreBtn.addEventListener("click", function () {
        shownLimit += PAGE_SIZE;
        renderSalesTable();
      });
    }

    psSection.addEventListener("click", function (e) {
      var btn = e.target.closest("button[data-sel]");
      if (!btn) return;
      pickSelection(btn.dataset.sel, true);
    });

    // Lazy-load ONLY when the user scrolls toward the Past Sales section (0 bytes loaded at idle y=0)
    if ("IntersectionObserver" in root) {
      var armObserver = function () {
        var obs = new IntersectionObserver(function (entries) {
          entries.forEach(function (en) {
            if (en.isIntersecting) {
              obs.disconnect();
              ensureLoaded();
            }
          });
        }, { rootMargin: "120px 0px" });
        obs.observe(psSection);
      };
      window.addEventListener("scroll", armObserver, { once: true, passive: true });
    }

    if (location.hash === "#past-sales") {
      ensureLoaded();
    }

    root.__bfClosePriceLine = function () {
      return !!(line && typeof line.clearSelection === "function" && line.clearSelection());
    };

    // Initial render of the ute on the neutral price line (0 bytes of sales.js loaded yet)
    line.render();
  }

  root.BFPastSales = {
    loadSales: loadSales,
    initHome: initHome
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initHome);
  } else {
    initHome();
  }
})(typeof window !== "undefined" ? window : globalThis);
