/* Bargain Finder: Pre-Price Guard & Manual Comparable Price Helper (price-guard.js).
   1. The person answers six plain questions first (nothing is pre-answered). Any "yes" or "not sure"
      means "We can't price this one" and zero numbers. Any blank means no numbers yet.
   2. The ad wording is a second safety net. If the words clash with a "no" answer, no numbers show
      until the person checks the ad and confirms.
   3. $1 / under $500 asks and placeholder ads are always blocked.
   4. The seller's ask is compared strictly against comparable prices the person typed
      (never an invented or guessed fair price). */
(function (root) {
  "use strict";

  var MIN_VALID_PRICE = 500;
  var MAX_VALID_PRICE = 10000000;

  /* The questions a person must answer before any low / middle / high shows. */
  var QUESTIONS = [
    { key: "writtenOff", code: "written_off", ask: "Is it written off, or on the written-off register (WOVR)?" },
    { key: "stolen", code: "stolen", ask: "Is it stolen, or was it ever stolen and recovered?" },
    { key: "burntFlooded", code: "burnt_flooded", ask: "Has it been burnt, flooded or hail damaged?" },
    { key: "moneyOwing", code: "money_owing", ask: "Is there any money or finance owing on it?" },
    { key: "notRunning", code: "damaged_or_project", ask: "Is it damaged, not running, a project, a shell or for parts?" },
    { key: "rareSpecial", code: "rare_special", ask: "Is it a rare factory special or collector car (like a GT-HO, A9X, Skyline or Falcon GT)?" }
  ];

  var REASON = {
    written_off: "Written-off (WOVR) vehicles never get a price — check PPSR and repair/re-registration rules first.",
    stolen: "Stolen vehicles never get a price — walk away and verify the VIN on ppsr.gov.au.",
    burnt_flooded: "Burnt, flooded or hail-damaged vehicles never get a price.",
    money_owing: "Vehicles with money or finance owing never get a price — confirm a clear PPSR certificate first.",
    damaged_or_project: "Damaged, salvage, non-running, parts-only, or project-shell vehicles never get a price.",
    rare_special: "Rare factory specials (GT-HO, A9X, Skylines, Falcon GTs, Monaro GTS, Sandman, HDT/Brock, GTSR W1, XU-1, Cobras) vary wildly by provenance and never get an automatic price."
  };

  /* One plain spelling for every ad: lower case, no odd dashes, dots inside initials closed up
     (G.T.H.O. -> gtho), spaced-out letters joined (s t o l e n -> stolen). Sentence breaks stay as " | ". */
  function norm(text) {
    var s = String(text == null ? "" : text);
    if (s.normalize) s = s.normalize("NFKC");
    s = s.toLowerCase()
      .replace(/[\u00AD\u200B-\u200D\u2060\uFEFF]/g, "")
      .replace(/[\u2018\u2019\u02BC`]/g, "'")
      .replace(/\b(has|have|had|is|was|are|were|does|do|did)n'?t\b/g, "$1 not")
      .replace(/\b(won|can)'?t\b(?=\s+(?:start|run|drive))/g, "not")
      .replace(/\bw\s*\/\s*o(?:ff)?\b/g, " written off ")
      .replace(/\br\s*\/\s*t\b/g, " rt ")
      .replace(/[\u2010-\u2015\u2212\uFE58\uFE63\uFF0D_\/\\+*"'~-]/g, " ")
      .replace(/\b([a-z0-9])\.(?=[a-z0-9]\b)/g, "$1")
      .replace(/(\d)[.,](?=\d)/g, "$1")
      .replace(/\.(?=[a-z])/g, " ")
      .replace(/[.,;:!?()\[\]{}|\n\r\u2022\u2026&]+/g, " | ")
      .replace(/\s+/g, " ")
      .trim();
    // Join three or more single characters in a row.
    s = s.replace(/(?:^|(?<= ))(?:[a-z0-9] ){2,}[a-z0-9](?= |$)/g, function (m) { return m.replace(/ /g, ""); });
    return s;
  }

  var RARE_ALWAYS = new RegExp("\\b(?:" + [
    // Ford Australia
    "gt ?ho", "gtho", "phase (?:3|4|iii|iv)",
    "(?:falcon|fairmont|fpv)s?(?: [a-z0-9]+){0,2} gt ?(?:s|p|f|e)?",
    "(?:xr|xt|xw|xy|xa|xb|xc|ba|bf|fg) ?(?:falcon |fairmont |hardtop |sedan |coupe )*(?:351 )?gt ?(?:s|p|f|e)?",
    "gt ?[pf] (?:fpv|falcon)", "gt falcon", "fpv", "gt ?40", "351 gt", "gt 351",
    "xc (?:falcon )?(?:hardtop )?cobra", "falcon (?:[a-z0-9]+ )?cobra", "cobra (?:xc|falcon|jet)", "xr[68] sprint", "blue meanie",
    "lotus cortina", "cortina (?:lotus|gt ?500)", "escort (?:mk ?[12i]+ )?(?:twin cam|rs ?[12]\\d00)", "rs ?2000",
    // Holden, HDT, HSV
    "a ?9 ?x", "l34", "sl ?r ?5000", "torana (?:[a-z0-9]+ )?(?:ss|gtr)", "xu ?1",
    "monaros? (?:[a-z0-9]+ ){0,2}gts ?(?:327|350|308|253)?", "gts ?(?:327|350)", "(?:327|350) gts", "gts (?:monaro|bathurst|maloo|coupe)",
    "(?:hk|ht|hg|hq|hj|hx|hz) (?:holden )?(?:monaro )?(?:327 |350 |308 |253 )?gts",
    "(?:hk|ht|hg|hq|hj|hx) (?:le )?monaro", "monaro (?:hk|ht|hg|hq|hj|hx|le)", "le monaro", "(?:hk|ht|hg|hq|hj|hx|hz) ls monaro", "hq ss",
    "sand ?m[ae]ns?", "wb magnum",
    "hdt", "brocks?", "walkinshaw", "walky", "group ?3 (?:commodore|hdt|ss)", "(?:commodore|hdt|vk|ss) group ?(?:3|iii)",
    "(?:holden|commodore|hsv|hdt|vk|vl|vn|ss) (?:[a-z0-9]+ ){0,2}group ?a", "group ?a (?:commodore|ss|vk|vl|vn)",
    "gts ?r", "hsv (?:[a-z0-9]+ ){0,2}gts", "gts hsv", "vf (?:holden )?gts", "w1 (?:hsv|gts)", "(?:hsv|gts|maloo) w1", "w507", "sv ?5000",
    // Valiant Charger
    "(?:charger|valiant|chrysler|rt|r t)(?: [a-z0-9]+){0,2} e ?(?:37|38|48|49|55)", "e ?(?:37|38|49|55) (?:valiant |chrysler )?(?:charger|rt|r t)", "charger (?:[a-z0-9]+ )?(?:rt|r t|770 se)",
    // Japan
    "sky ?li?nes?", "gt ?r ?(?:3[2-5]|v ?spec|nismo)?", "bnr ?3[24]", "bcnr ?33", "r3[2-5] ?(?:gt ?[rst]+|nissan|v ?spec)", "nissan r3[2-5]", "gts ?t", "v ?spec",
    // United States and United Kingdom
    "shelby", "boss (?:302|429|351)", "cobra jet", "mustang (?:svt )?cobra", "roush", "mustang (?:[a-z0-9]+ )?mach ?1", "mach ?1 (?:ford )?mustang", "california special",
    "challenger (?:rt|r t)", "coronet (?:rt|r t)", "chevelle ss", "ss ?396", "road ?runner", "plymouth superbird",
    "aston martin db ?[456]", "db ?5"
  ].join("|") + ")\\b");

  /* Names that are only rare when the car is old (a 2016 Mustang GT is an ordinary car). */
  var RARE_IF_PRE_1980 = /\b(?:mustang (?:[a-z0-9]+ )?gt|gt mustang|camaro (?:[a-z0-9]+ )?(?:ss|z ?28)|holden monaro|bathurst)\b/;

  function yearIn(text) {
    var m = /\b(19[2-9]\d|20[0-4]\d)\b/.exec(text);
    return m ? Number(m[1]) : null;
  }

  /* Warning words. "skip" is checked against the words straight after a match (burnt orange, roller shutter). */
  var HAZARDS = [
    { code: "written_off", re: "(?:written|writen|writte?n?|write) ?offs?|written of|writeoffs?|w off|wovr|stat(?:utory)? write|repairable(?! \\w+ kit)|unrepairable|insurance write|(?:total|economic|insurance) loss",
      before: /\b(?:asset|tax|instant|depreciation) $/ },
    { code: "stolen", re: "stolen|stollen|theft" },
    { code: "burnt_flooded", re: "burnt ?out|burn(?:t|ed)|fire ?damag\\w*|caught fire|on fire|(?:in|by|from) (?:a |the )?(?:house |shed |engine |bush ?)?fire|engine fire|fire affected",
      after: /^ (?:orange|umber|red|copper|sienna|gold|bronze|amber)\b/ },
    { code: "burnt_flooded", re: "flood(?:ed|s|ing)?|water ?damag\\w*|under ?water|submerged|drowned|inundat\\w*|hail(?:ed|storm)?",
      after: /^ ?(?:lights?|lamps?|lighting)\b/ },
    { code: "money_owing", re: "owing|owed|owes?|under finance|financed|shows finance|finance to pay|repo|repossess\\w*|(?:has|have|with|still on|still has) finance|finance (?:on it|to be paid|remaining)|loan (?:still )?on it|loan (?:remaining|outstanding)|money outstanding|encumber\\w*|encumbrances?|ppsr (?:hit|alert|encumbrance)",
      after: /^ (?:available|approved|options?|can be arranged|welcome)\b/ },
    // "Payout figure available" means a loan is still on it, so "available" does not clear this one.
    { code: "money_owing", re: "pay ?out figure" },
    { code: "damaged_or_project", re: "non ?runn(?:er|ing)|not (?:currently )?(?:running|going|driv(?:ing|able|eable))|(?:does|do|did|will) not (?:run|start|drive|go)|not (?:start|run|drive)|no (?:engine|motor|gearbox|transmission)|needs (?:an? )?(?:new )?(?:engine|motor|gearbox|transmission)|(?:engine|motor|gearbox) (?:is )?(?:gone|stuffed|dead|cooked)|without (?:an? )?(?:engine|motor)|(?:engine|motor) (?:blown|seized|removed|missing|knock\\w*)|(?:blown|seized|dead|stuffed|cooked) (?:engine|motor|head gasket)|blown up",
      after: /^ (?:issues?|problems?|leaks?|noises?|lights?|troubles?|faults?|swaps?|mods?|modifications?|work)\b/, fixed: true },
    { code: "damaged_or_project", re: "wreck\\w*|salvage|crash(?:ed)?|smashed|accident|bent chassis|hit a roo|hit a kangaroo|damag\\w*" },
    { code: "damaged_or_project", re: "(?:for|as|sold for) parts|spares or repairs?|parts (?:only|car|vehicle)|project (?:car|ute|vehicle|van|bike)|(?:unfinished|restoration|resto|great|good|ideal|easy|perfect|ongoing) project|project(?= \\||$)|unfinished|barn find|needs (?:full |a )?resto\\w*|restoration (?:needed|required)|(?:rolling|body|bare|stripped) shell|roller|shell",
      after: /^ (?:harbou?r|cove|fuel|cards?|helix|servo|service|station|shutters?|drawers?|gr[ae]y|white|blue|pink|covers?|doors?|top|lids?|blinds?|bearings?|rockers?|for (?:the )?kids)\b/ }
  ].map(function (h) { h.rx = new RegExp("\\b(?:" + h.re + ")\\b", "g"); return h; });

  /* "no", "never", "not" and "nil" clear a warning only when nothing but these filler words sits between.
     "no rego, stolen", "not sure if stolen" and "no longer stolen" still stop the price. */
  var LISTED = "accidents?|damaged?|stolen|written off|write offs?|burnt|burned|flooded|floods?|fire|hail|crashed|wrecked|rust|owing|money|finance|theft";
  var FILL = "(?: (?:been|ever|an?|any|in|is|was|were|are|has|have|had|be|the|on|it|history|of|known|previous|past|recorded|reported|major|minor|structural|repairable|statutory|or|nor|body|panel|" +
    "(?:" + LISTED + ")(?= (?:or|nor)\\b)|(?:money|finance|accident|hail|flood|water|fire)(?= $)))*";
  var NEG_BEFORE = new RegExp("\\b(?:no|nothing|not|never|nil|non|without|zero|free of|free from|clear of)" + FILL + " $");
  var NEG_AFTER = /^(?: (?:owing|history|damage|damaged|damages|status|recorded|register))* (?:\| )?(?:nil|none|never|no)(?= \||$)/;
  var FREE_AFTER = /^ free\b/;

  function hazardCodes(n) {
    var found = [];
    HAZARDS.forEach(function (h) {
      var m;
      h.rx.lastIndex = 0;
      while ((m = h.rx.exec(n))) {
        var before = n.slice(0, m.index);
        var after = n.slice(m.index + m[0].length);
        if (h.after && h.after.test(after)) continue;
        if (h.before && h.before.test(before)) continue;
        if (!h.fixed) {
          var clause = before.slice(before.lastIndexOf("|") + 1);
          // "no money owing" and "no hail damage" are clear; "no finance stolen" is not.
          var pair = /\b(?:(money|finance)|(accident|hail|flood|water|fire)) $/.exec(clause);
          var split = pair && !(pair[1] ? /^ow/ : /^damag/).test(m[0]);
          if ((!split && NEG_BEFORE.test(clause)) || NEG_AFTER.test(after) || FREE_AFTER.test(after)) continue;
        }
        if (!found.some(function (f) { return f.code === h.code; })) found.push({ code: h.code, words: m[0].trim() });
      }
    });
    return found;
  }

  function rareMatch(n, year) {
    var m = RARE_ALWAYS.exec(n);
    if (m) return m[0].trim();
    var y = year || yearIn(n);
    if (y && y < 1980) {
      m = RARE_IF_PRE_1980.exec(n);
      if (m) return m[0].trim();
    }
    return "";
  }

  var PAT_PLACEHOLDER_AD = /(?:^\s*\$\s*1(?:\.00)?(?![\d,.])|\$\s*[01](?:\.00)?(?![\d,.])|\bcontact\s+(?:me\s+|us\s+|seller\s+)?for\s+(?:a\s+)?price\b|\bprice\s+on\s+application\b|\bpoa\b|\beoi\b|\bexpressions?\s+of\s+interest\b|\bmake\s+(?:me\s+)?an?\s+offer\b|\bdeposit\s+only\b|\bper\s+week\b|\bweekly\s+repayments?\b|\bswaps?\s+only\b|\bfor\s+swap\b)/i;

  function roundCents(n) {
    return Math.round((Number(n) || 0) * 100) / 100;
  }

  function parseDollar(raw) {
    if (raw == null) return { blank: true, ok: true, value: null };
    if (typeof raw === "number") {
      if (!isFinite(raw)) return { blank: false, ok: false, value: null, error: "Enter a plain dollar number." };
      if (raw < 0) return { blank: false, ok: false, value: null, error: "Amount cannot be negative." };
      if (raw > MAX_VALID_PRICE) return { blank: false, ok: false, value: null, error: "Amount looks too high (over $10,000,000)." };
      return { blank: false, ok: true, value: roundCents(raw) };
    }
    var s = String(raw).trim();
    if (!s) return { blank: true, ok: true, value: null };
    if (/-/.test(s)) return { blank: false, ok: false, value: null, error: "Amount cannot be negative." };
    var cleaned = s.replace(/^\$\s*/, "").replace(/,/g, "").trim();
    if (!/^\d+(?:\.\d{1,2})?$/.test(cleaned)) {
      return { blank: false, ok: false, value: null, error: "Enter a plain dollar number (like 18500)." };
    }
    var n = Number(cleaned);
    if (!isFinite(n) || n < 0) return { blank: false, ok: false, value: null, error: "Enter a plain dollar number." };
    if (n > MAX_VALID_PRICE) return { blank: false, ok: false, value: null, error: "Amount looks too high (over $10,000,000)." };
    return { blank: false, ok: true, value: roundCents(n) };
  }

  function formatMoney(n) {
    if (n == null || !isFinite(Number(n))) return "—";
    var num = roundCents(n);
    var abs = Math.abs(num);
    var sign = num < 0 ? "-$" : "$";
    if (Math.abs(abs - Math.round(abs)) > 0.004) {
      return sign + abs.toLocaleString("en-AU", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }
    return sign + Math.round(abs).toLocaleString("en-AU");
  }

  /* year is optional: it lets a 1968 Mustang GT count as rare while a 2016 one does not. */
  function isRareSpecial(text, year) {
    return !!rareMatch(norm(text), Number(year) || null);
  }

  function isHazardOrProject(text) {
    return hazardCodes(norm(text)).length > 0;
  }

  /* Second safety net: every warning found in the ad wording, with the words that set it off. */
  function findWarningWords(title, notes) {
    var n = norm(String(title || "") + " | " + String(notes || ""));
    var found = hazardCodes(n);
    var rare = rareMatch(n, null);
    if (rare) found.push({ code: "rare_special", words: rare });
    return found;
  }

  /* Never priced, whatever the answers are: $1, under $500 and placeholder ads. */
  function hardBlocks(opts) {
    var ask = parseDollar(opts.askPrice);
    var out = [];
    if (!ask.blank && ask.ok && ask.value !== null && ask.value < MIN_VALID_PRICE) {
      out.push(ask.value <= 1
        ? { code: "dollar_one_ad", msg: "$1 / $0 placeholder ads never get a price — confirm the real full asking price first." }
        : { code: "under_500_ad", msg: "Ads under $500 are usually placeholders, deposits, or parts-only listings — no price is calculated." });
    }
    var raw = String(opts.title || "") + " \n " + String(opts.notes || "") + " \n " + (ask.ok ? "" : String(opts.askPrice || ""));
    if (PAT_PLACEHOLDER_AD.test(raw)) {
      out.push({ code: "placeholder_ad", msg: "Placeholder, POA, deposit-only, or weekly-repayment ads never get a price." });
    }
    return out;
  }

  function blockedResult(items) {
    return {
      blocked: items.length > 0,
      title: items.length ? "We can't price this one" : "",
      codes: items.map(function (i) { return i.code; }),
      reasons: items.map(function (i) { return i.msg; })
    };
  }

  /* Wording check on its own (no answers): blocked when the ad is a placeholder or any warning word is found. */
  function checkVehicle(opts) {
    opts = opts || {};
    return blockedResult(hardBlocks(opts).concat(findWarningWords(opts.title, opts.notes).map(function (f) {
      return { code: f.code, msg: REASON[f.code] };
    })));
  }

  function noNumbers(status, title, reasons, codes) {
    return { status: status, title: title, reasons: reasons, codes: codes, errors: [], summary: null };
  }

  /* Runs before any sum. Returns null only when every gate is clear. */
  function gate(opts) {
    var answers = opts.answers || {};
    var stops = hardBlocks(opts);
    var blanks = [];
    QUESTIONS.forEach(function (q) {
      var a = answers[q.key];
      if (a === "no") return;
      if (a === "yes") stops.push({ code: q.code, msg: REASON[q.code] });
      else if (a === "not_sure") stops.push({ code: "not_sure_" + q.code, msg: "You're not sure: “" + q.ask + "” Find out first, then come back." });
      else blanks.push(q);
    });
    if (stops.length) {
      var b = blockedResult(stops);
      return noNumbers("blocked", b.title, b.reasons, b.codes);
    }
    if (blanks.length) {
      return noNumbers("need_answers",
        blanks.length === QUESTIONS.length ? "Answer the six questions first" : (blanks.length === 1 ? "1 question left to answer" : blanks.length + " questions left to answer"),
        blanks.map(function (q) { return q.ask; }), ["need_answers"]);
    }
    var words = findWarningWords(opts.title, opts.notes);
    if (words.length && opts.confirmedWords !== true) {
      var r = noNumbers("clash", "Check the ad again", words.map(function (w) {
        var q = QUESTIONS.filter(function (x) { return x.code === w.code; })[0];
        return "The ad says “" + w.words + "”, but you answered No to: " + q.ask;
      }), words.map(function (w) { return w.code; }));
      r.words = words;
      return r;
    }
    return null;
  }

  function medianOf(sortedNums) {
    var n = sortedNums.length;
    if (!n) return null;
    var mid = Math.floor(n / 2);
    if (n % 2 === 1) return sortedNums[mid];
    return roundCents((sortedNums[mid - 1] + sortedNums[mid]) / 2);
  }

  function compareManual(opts) {
    opts = opts || {};
    var stop = gate(opts);
    if (stop) return stop;

    var errors = [];
    var askP = parseDollar(opts.askPrice);
    if (!askP.ok) errors.push("Seller asking price: " + askP.error);

    var extraP = parseDollar(opts.extraCosts);
    if (!extraP.ok) errors.push("Your extra costs: " + extraP.error);

    var bufP = parseDollar(opts.buffer);
    if (!bufP.ok) errors.push("Your safety buffer: " + bufP.error);

    var rawComps = Array.isArray(opts.comps) ? opts.comps : [];
    var validComps = [];
    for (var i = 0; i < rawComps.length; i++) {
      var c = rawComps[i] || {};
      var p = parseDollar(c.price);
      var noteTxt = String(c.source || "") + " " + String(c.note || "");
      if (p.blank) continue;
      if (!p.ok) {
        errors.push("Comparable #" + (i + 1) + ": " + p.error);
        continue;
      }
      if (p.value < MIN_VALID_PRICE) {
        errors.push("Comparable #" + (i + 1) + " is under $500 — leave out $1 / placeholder or parts ads.");
        continue;
      }
      if (isRareSpecial(noteTxt)) {
        errors.push("Comparable #" + (i + 1) + " looks like a rare special — leave those out.");
        continue;
      }
      if (isHazardOrProject(noteTxt)) {
        errors.push("Comparable #" + (i + 1) + " looks damaged, written off, owing or a project — leave those out.");
        continue;
      }
      validComps.push({
        price: p.value,
        source: String(c.source || "").trim().slice(0, 80),
        date: String(c.date || "").trim().slice(0, 20)
      });
    }

    if (errors.length) {
      return {
        status: "invalid_input",
        title: "Check your typed numbers",
        reasons: errors,
        codes: ["invalid_input"],
        errors: errors,
        summary: null
      };
    }

    if (!validComps.length) {
      return {
        status: "need_comps",
        title: "Type 1 to 5 comparable prices you found yourself",
        reasons: ["No automated prices are invented here. Enter at least one real comparable price ($500 or more) that you checked yourself to compare."],
        codes: ["need_comps"],
        errors: [],
        summary: null
      };
    }

    var sorted = validComps.map(function (c) { return c.price; }).sort(function (a, b) { return a - b; });
    var low = sorted[0];
    var high = sorted[sorted.length - 1];
    var middle = medianOf(sorted);
    var ask = askP.blank ? null : askP.value;
    var extra = extraP.blank ? 0 : extraP.value;
    var buffer = bufP.blank ? 0 : bufP.value;
    var landed = ask !== null ? roundCents(ask + extra) : null;
    var diffAskVsMiddle = ask !== null ? roundCents(ask - middle) : null;
    var diffLandedVsMiddle = landed !== null ? roundCents(landed - middle) : null;
    var maxBeforeExtra = (extra > 0 || buffer > 0) ? Math.max(0, roundCents(middle - extra - buffer)) : null;

    return {
      status: "ok",
      title: "Comparison against your own typed prices",
      reasons: [],
      codes: [],
      errors: [],
      summary: {
        compCount: validComps.length,
        comps: validComps,
        low: low,
        middle: middle,
        high: high,
        ask: ask,
        extraCosts: extra,
        buffer: buffer,
        landed: landed,
        diffAskVsMiddle: diffAskVsMiddle,
        diffLandedVsMiddle: diffLandedVsMiddle,
        maxBeforeExtra: maxBeforeExtra
      }
    };
  }

  root.BFPriceGuard = {
    MIN_VALID_PRICE: MIN_VALID_PRICE,
    MAX_VALID_PRICE: MAX_VALID_PRICE,
    QUESTIONS: QUESTIONS,
    normaliseWording: norm,
    findWarningWords: findWarningWords,
    isRareSpecial: isRareSpecial,
    isHazardOrProject: isHazardOrProject,
    parseDollar: parseDollar,
    formatMoney: formatMoney,
    checkVehicle: checkVehicle,
    compareManual: compareManual
  };
})(typeof window !== "undefined" ? window : globalThis);
