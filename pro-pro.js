/* Bargain Finder — Wave 14I Flagship Upgrades (pro-pro.js)
   Provides:
     1. Inline pure-SVG 'Ask vs Verified Comp Band' sparkline (< 600 B SVG)
     2. Listing-age / staleness badge
     3. 1-tap 'Deal Verdict + Polite Haggle' drawer/card (opening offer strictly < walk-away)
     4. 1-tap Pre-Inspection & PPSR/WOVR Buyer Safety Checklist + 1-page Print Sheet
     5. Device-Saved Flip Pipeline & True QLD Net-Profit Ledger + formula-safe CSV export
   Strictly obeys Pricing Honesty Lock:
     - Never quotes buy/walk-away/haggle prices on written-off, stolen, burnt, flooded,
       or money-owing vehicles, $1 placeholder ads, or unverified rare factory specials.
     - Always enforces opening_offer < walk_away AND opening_offer <= asking_price. */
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

  function stripNegatedFlags(s) {
    var clean = String(s || "");
    var clauses = clean.split(/([\r\n.!?;,]+|\s+-\s+|\b(?:but|however|although|though|except)\b)/i);
    var NEG_PRE = /\b(?:no|not|never|nil|zero|without)\s+(?:(?:any|known|prior|previous|been|ever|a|an|the|recorded|reported|history\s+of|signs?\s+of)\s+){0,2}(?:money\s+owing|finance\s+owing|finance\s+encumbered|outstanding\s+(?:finance|loan|encumbrance)|finance|encumbrances?|encumbered|written[\s-]?off|write[\s-]?offs?|wrote[\s-]?off|w\s*\/\s*off|wovr|stolen|theft|hail(?:\s+damage[d]?|\s+dents?|\s+affected)?|flood(?:ed|ing|\s+damage[d]?|\s+affected)?|water\s+damage[d]?|fire\s+damage[d]?|accident\s+damage[d]?|burnt(?:\s+out)?|burned(?:\s+out)?|torched|submerged|under\s*water|salvage|total\s+loss|rebirth(?:ed)?|under\s+finance|on\s+finance|roll(?:ed|\s+over|over)|airbags?\s+deployed)\b/gi;
    var POS_CLEAR = /\b(not|isn['’]?t|is\s+not|wasn['’]?t|was\s+not|never|no)?\s*\b(?:(?:free\s+(?:of|from)|clear\s+of)\s+(?:(?:any|known|prior|all)\s+)?(?:money\s+owing|finance\s+owing|finance|encumbrances?|debt|loans?|wovr|write[\s-]?offs?|hail(?:\s+damage[d]?)?|flood(?:\s+damage[d]?)?|accident\s+damage[d]?)|clean\s+(?:ppsr|title|history)|(?:ppsr|title)\s+(?:is\s+|comes?\s+back\s+)?(?:all\s+)?(?:clear|clean)|(?:finance|money|loan)\s+(?:is\s+|has\s+been\s+|all\s+|fully\s+)?(?:paid\s+(?:off|out|in\s+full)|cleared|settled))\b/gi;
    var COLON_CLEAR = /\b(?:money\s+owing|finance\s+owing|written[\s-]?off|write[\s-]?off|stolen|flooded|hail\s+damage[d]?)\s*[:=]\s*(?:no|never|nil|none|zero|\$?\s*0)\b(?=\s*$)/gi;
    for (var i = 0; i < clauses.length; i += 2) {
      var seg = clauses[i];
      seg = seg.replace(COLON_CLEAR, " ");
      seg = seg.replace(POS_CLEAR, function (m, neg) { return neg ? m : " "; });
      seg = seg.replace(NEG_PRE, " ");
      clauses[i] = seg;
    }
    return clauses.join("");
  }

  var BAD_CAR_RE = /\b(written[\s\-_/\u2010-\u2015]*off|write[\s\-_/\u2010-\u2015]*offs?|wrote[\s\-_/\u2010-\u2015]*(?:(?:it|her|him|this(?:\s+one)?|the\s+(?:car|ute|van|bike|vehicle))[\s\-_/\u2010-\u2015]+)?off|w\s*\/\s*off|stat(?:utory)?[\s\-_/\u2010-\u2015]+w\/?o|statutory|stat[\s\-_/\u2010-\u2015]+write[\s\-_/\u2010-\u2015]*off|repairable(?:[\s\-_/\u2010-\u2015]+(?:write[\s\-_/\u2010-\u2015]*off|write|w\/?o|salvage|register))?|wovr|viv|hail(?:ed|[\s\-_/\u2010-\u2015]+(?:damage[d]?|dents?|affected|car|vehicle|write[\s\-_/\u2010-\u2015]*off))?|salvage|total[\s\-_/\u2010-\u2015]+loss|stolen|theft|burnt(?:[\s\-_/\u2010-\u2015]+out)?|burned(?:[\s\-_/\u2010-\u2015]+out)?|torched|(?:caught|catch\w*|set)[\s\-_/\u2010-\u2015]+(?:on[\s\-_/\u2010-\u2015]+)?(?:fire|alight|flames)|went[\s\-_/\u2010-\u2015]+up[\s\-_/\u2010-\u2015]+in[\s\-_/\u2010-\u2015]+flames|(?:was|been|set)[\s\-_/\u2010-\u2015]+on[\s\-_/\u2010-\u2015]+fire|fire[\s\-_/\u2010-\u2015]+damage[d]?|(?:engine|electrical|wiring)[\s\-_/\u2010-\u2015]+(?:fire|caught[\s\-_/\u2010-\u2015]+alight)|flood(?:ed|ing|[\s\-_/\u2010-\u2015]+(?:damage[d]?|affected|car|vehicle|water))?|submerged|under[\s\-_/\u2010-\u2015]*water|water[\s\-_/\u2010-\u2015]+damage[d]?|rebirth(?:ed|ing)?|cut[\s\-_/\u2010-\u2015]*(?:and|&|n)[\s\-_/\u2010-\u2015]*shut|vin[\s\-_/\u2010-\u2015]*(?:mismatch(?:ed)?|tamper\w*|re[\s\-_/\u2010-\u2015]*stamp\w*)|not[\s\-_/\u2010-\u2015]+(?:clear|free)[\s\-_/\u2010-\u2015]+(?:of|from)[\s\-_/\u2010-\u2015]+(?:finance|money[\s\-_/\u2010-\u2015]+owing|encumbrances?|debt|loans?)|(?:has|have)[\s\-_/\u2010-\u2015]+(?:(?:an?[\s\-_/\u2010-\u2015]+)?(?:outstanding|remaining|existing|current)[\s\-_/\u2010-\u2015]+)?(?:finance|loan|encumbrance|money[\s\-_/\u2010-\u2015]+owing)|with[\s\-_/\u2010-\u2015]+(?:(?:an?[\s\-_/\u2010-\u2015]+)?(?:outstanding|remaining|existing)[\s\-_/\u2010-\u2015]+(?:finance|loan|encumbrance)|finance[\s\-_/\u2010-\u2015]+owing|money[\s\-_/\u2010-\u2015]+owing)|outstanding[\s\-_/\u2010-\u2015]+(?:finance|loan|encumbrance)|money[\s\-_/\u2010-\u2015]+owing|owing[\s\-_/\u2010-\u2015]+money|owes?[\s\-_/\u2010-\u2015]+(?:money|finance|loan|bank|\$|\d|(?:on|under)[\s\-_/\u2010-\u2015]+(?:finance|loan))|still[\s\-_/\u2010-\u2015]+owes?|finance[\s\-_/\u2010-\u2015]+(?:owing|left|remaining|to[\s\-_/\u2010-\u2015]+pay)|loan[\s\-_/\u2010-\u2015]+(?:owing|remaining)|(?:under|on)[\s\-_/\u2010-\u2015]+finance|still[\s\-_/\u2010-\u2015]+paying[\s\-_/\u2010-\u2015]+(?:it[\s\-_/\u2010-\u2015]+)?off|take[\s\-_/\u2010-\u2015]+over[\s\-_/\u2010-\u2015]+(?:(?:re)?payments?|finance|loan)|encumbered|ppsr[\s\-_/\u2010-\u2015]+(?:fail(?:ed)?|alert|hit|written|finance|encumbered|stolen|not[\s\-_/\u2010-\u2015]+clear)|roll(?:ed[\s\-_/\u2010-\u2015]+over|over[\s\-_/\u2010-\u2015]+(?:damage|car|ute))|air[\s\-_/\u2010-\u2015]*bags?[\s\-_/\u2010-\u2015]+(?:deployed|blown|popped|gone[\s\-_/\u2010-\u2015]+off)|(?:deployed|blown|popped)[\s\-_/\u2010-\u2015]+air[\s\-_/\u2010-\u2015]*bags?)\b/i;
  var RARE_SPECIAL_RE = /\b(gt[\s\-]?h\.?o|gtho|a9[\s\-]?x|xu[\s\-]?1|falcon(?:\s+x[rtwyabc])?\s+gts?|\bx[rtwyabc]\s+gt\b|falcon\s+cobra|rpo\s*83|skylines?|r3[234]\s*gt[\s\-]?r|gt[\s\-]?r\s*r3[234]|torana\s+(?:sl[\s\/]?r\s*5000|l34)|sl[\s\/]?r\s*5000|slr5000|sl[\s\/]?r\s*l34|\bl34\b|hsv\s+gts[\s\-]?r|gts[\s\-]?r\s*w1|bathurst\s+edition|phase\s*(?:iv|iii|ii|[234])|charger(?:\s+r\/?t)?\s+e(?:37|38|49)|walkinshaw|hdt\s+group\s*(?:a|3|three))\b/i;
  var STAGES = ["Watch", "Messaged", "Inspecting", "Bought", "Listed", "Sold"];
  var DB_NAME = "bf_flip_ledger_v1";
  var STORE_NAME = "deals";
  var LS_KEY = "bf_flip_ledger_ls_v1";
  var LS_CHK_KEY = "bf_safety_chk_v1";
  var CHK_STATE = {};
  var activeStageFilter = "All";
  var editingDealId = "";
  var addDrawerOpen = false;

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
  function honestyDetail(info) {
    var rawText = [info && info.title || "", info && info.text || ""].join("\n");
    var cleanedRaw = stripNegatedFlags(rawText);
    var cleanedNorm = normalizeCarText(cleanedRaw);
    var normText = normalizeCarText(rawText);
    var ask = Number((info && info.ask) || 0);
    if ((info && (info.major || info.held)) || BAD_CAR_RE.test(cleanedRaw) || BAD_CAR_RE.test(cleanedNorm)) {
      return {
        kind: "redflag",
        msg: "Held: red-flag vehicle (check write-off, PPSR & damage before any offer)."
      };
    }
    if (ask > 0 && ask <= 5) {
      return {
        kind: "placeholder",
        msg: "Placeholder price ($" + Math.round(ask) + ") — ask the seller for a real price first."
      };
    }
    if ((RARE_SPECIAL_RE.test(rawText) || RARE_SPECIAL_RE.test(normText)) && !(info && info.verifiedComp)) {
      return {
        kind: "rare",
        msg: "Rare factory special — comp band & offer held until matched to verified local sales."
      };
    }
    return { kind: "", msg: "" };
  }

  function honestyBlock(info) {
    return honestyDetail(info).msg;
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
        var r = 3;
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
    var netFairBudget = fair > 0 ? Math.round((fair * 0.90 - totalCosts) / 100) * 100 : 0;
    var dontBuy = fair > 0 && netFairBudget <= 0;
    var walkAway = 0;
    if (!dontBuy) {
      walkAway = engineWalk > 0 ? Math.min(engineWalk, fair > 0 ? Math.min(Math.round(fair * 0.95), netFairBudget) : engineWalk) : netFairBudget;
      if (ask > 5 && walkAway > ask) walkAway = ask;
      if (walkAway <= 0 && fair <= 0 && ask > 5) {
        walkAway = Math.max(100, Math.round((ask * 0.88) / 100) * 100);
      }
      if (fair > 0 && walkAway <= 0) {
        dontBuy = true;
        walkAway = 0;
      }
    }

    // Opening haggle offer strictly BELOW walkAway AND <= ask so max bid never leaks
    var openingOffer = 0;
    if (!dontBuy && walkAway > 0) {
      var rawOffer = Number(opts.offer || 0) || Math.floor((walkAway * 0.91) / 50) * 50;
      var cap = ask > 5 ? Math.min(walkAway, ask) : walkAway;
      openingOffer = Math.max(0, Math.min(rawOffer, cap));
      if (openingOffer >= walkAway) {
        var step = walkAway >= 5000 ? 500 : walkAway >= 1500 ? 200 : walkAway >= 400 ? 100 : 50;
        openingOffer = Math.max(50, Math.floor((walkAway * 0.91) / 50) * 50);
        if (openingOffer >= walkAway) {
          openingOffer = Math.max(1, walkAway - step);
        }
      }
      if (ask > 5 && openingOffer > ask) {
        openingOffer = Math.max(1, ask - 50);
      }
    }

    var netFlipProfit = fair > 0 ? Math.round(fair * 0.95 - ask - totalCosts) : null;
    var netAtWalk = fair > 0 && !dontBuy ? Math.round(fair * 0.95 - walkAway - totalCosts) : null;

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
      dontBuy: dontBuy,
      walkAway: walkAway,
      openingOffer: openingOffer,
      netFlipProfit: netFlipProfit,
      netAtWalk: netAtWalk
    };
  }

  function calcDutyForDeal(cat, eng, title, buy) {
    buy = Math.max(0, Number(buy) || 0);
    if (buy <= 0) return 0;
    if (cat === "caravan" || cat === "trailer" || cat === "boat" || eng === "none") return 0;
    var kind = cat === "bike" || eng === "bike" ? "bike" : "car";
    var hint = eng ? String(eng) : String(title || "");
    if (typeof w.QDUTY === "function") {
      return Math.round(w.QDUTY(buy, hint, kind).n);
    }
    var rate = /hybrid|ev|electric/i.test(hint) ? 2 : /v8/i.test(hint) ? 4 : /[56]\s*cyl|v6/i.test(hint) ? 3.5 : 3;
    if (buy > 100000) rate += 2;
    return Math.round(Math.ceil(buy / 100 - 1e-9) * rate);
  }

  /* ---- 4. Inline Pure-SVG 'Ask vs Estimated Range' Sparkline (< 600 B SVG) ---- */
  function renderCompBand(opts) {
    var blocked = honestyBlock(opts);
    if (blocked) {
      return '<div class="bfp-held-note">' + esc(blocked) + "</div>";
    }
    if (!opts.fair || opts.fair <= 0 || !opts.ask || opts.ask <= 5) return "";
    var calc = computeDutyAndWalkAway(opts);
    if (calc.dontBuy) {
      return '<div class="bfp-held-note">Don\'t buy — estimated QLD costs exceed fair value (' + esc(money(calc.fair)) + ").</div>";
    }
    var low = calc.lowComp;
    var med = Math.round(calc.fair);
    var ask = Math.round(calc.ask);
    var walk = Math.round(calc.walkAway);
    var high = calc.highComp;

    var minV = Math.min(low, ask, walk) * 0.94;
    var maxV = Math.max(high, ask, med) * 1.04;
    var span = Math.max(1, maxV - minV);
    function px(v) {
      return Math.max(10, Math.min(290, Math.round(((v - minV) / span) * 280 + 10)));
    }
    var xLow = px(low), xHigh = px(high), xMed = px(med), xAsk = px(ask), xWalk = px(walk);
    var bandW = Math.max(8, xHigh - xLow);
    var askGood = ask <= med * 0.95;
    var askBad = ask >= med * 1.06;
    var askColor = askGood ? "#1A6B43" : askBad ? "#A8281C" : "#9C3D1F";
    var askCls = askGood ? "is-good" : askBad ? "is-bad" : "";

    // Compact pure-SVG sparkline (< 550 bytes per compliant card)
    var svg = '<svg viewBox="0 0 300 32" role="img" aria-label="Estimated price range">' +
      '<rect x="10" y="13" width="280" height="6" rx="3" fill="#D5C3A2"/>' +
      '<rect x="' + xLow + '" y="11" width="' + bandW + '" height="10" rx="5" fill="#1F4D3A" fill-opacity=".22" stroke="#1F4D3A"/>' +
      '<line x1="' + xMed + '" y1="7" x2="' + xMed + '" y2="25" stroke="#1F4D3A" stroke-width="2.2"/>' +
      '<line x1="' + xWalk + '" y1="5" x2="' + xWalk + '" y2="27" stroke="#1E1B18" stroke-width="2" stroke-dasharray="3 2"/>' +
      '<circle cx="' + xAsk + '" cy="16" r="5.5" fill="' + askColor + '" stroke="#FAF5EA" stroke-width="2"/>' +
      "</svg>";

    return '<div class="bfp-band">' +
      '<div class="bfp-band-hd"><span>Ask vs estimated range</span><span>' + (opts.from === "sold" ? "From recorded sales" : "Guide + auction range") + "</span></div>" +
      svg +
      '<div class="bfp-band-leg">' +
        '<span><i class="bfp-dot bfp-dot-low"></i>Low <b>' + esc(money(low)) + "</b></span>" +
        '<span><i class="bfp-dot bfp-dot-med"></i>Fair <b>' + esc(money(med)) + "</b></span>" +
        '<span><i class="bfp-dot bfp-dot-ask ' + askCls + '"></i>Ask <b>' + esc(money(ask)) + "</b></span>" +
        '<span><i class="bfp-dot bfp-dot-walk"></i>Walk-Away <b>' + esc(money(walk)) + "</b></span>" +
      "</div></div>";
  }

  /* ---- 5. 1-Tap 'Deal Verdict + Polite Haggle' Drawer/Card ---- */
  function buildHaggleMessage(title, offer, town, tone) {
    var shortTitle = String(title || "this one").replace(/\s*\d{1,3},?\d{3}\s?km\b/i, "").trim();
    if (tone === "inspect") {
      return "Hi mate, keen on the " + shortTitle + (town ? " in " + town : "") +
        ". If it drives well and PPSR comes back clear, I'd be looking around " + money(offer) +
        " cash on pickup. When suits to have a quick look?";
    }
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
    if (c.dontBuy || c.walkAway <= 0) return "";
    var msgCash = buildHaggleMessage(opts.title, c.openingOffer, opts.town, "cash");
    var msgInspect = buildHaggleMessage(opts.title, c.openingOffer, opts.town, "inspect");
    var id = esc(opts.id || ("d-" + Math.abs(hashStr(opts.title + "|" + opts.ask))));
    var tracked = isTrackedSync(id);
    var headroom = Math.max(0, c.walkAway - c.openingOffer);
    var rwcRegoTrans = Math.round(c.transfer + c.rwc + c.travel + c.repair);

    return '<details class="bfp-hag" data-bfp-deal-id="' + id + '">' +
      "<summary><span>Deal Verdict &amp; Polite Haggle · Open " + esc(money(c.openingOffer)) + " · Walk " + esc(money(c.walkAway)) + "</span></summary>" +
      '<div class="bfp-hag-in">' +
        '<div class="bfp-print-banner" aria-hidden="true">' +
          '<b>Bargain Finder · 1-Page Car Inspection &amp; Haggle Sheet</b>' +
          '<span>' + esc(opts.title || "Vehicle") + (opts.town ? " · " + esc(opts.town) : "") + " · Printed " + new Date().toISOString().slice(0, 10) + "</span>" +
        "</div>" +
        '<div class="bfp-pills">' +
          '<span class="bfp-pill hi">Open at ' + esc(money(c.openingOffer)) + "</span>" +
          '<span class="bfp-pill">Walk away ' + esc(money(c.walkAway)) + "</span>" +
          '<span class="bfp-pill">Buffer ' + esc(money(headroom)) + " below max</span>" +
          '<span class="bfp-pill">QLD duty ' + esc(money(c.duty.n)) + "</span>" +
          '<span class="bfp-pill">Cash pickup</span>' +
        "</div>" +
        '<table class="bfp-tbl"><tbody>' +
          '<tr><th>Asking price</th><td>' + esc(money(c.ask)) + "</td></tr>" +
          '<tr><th>QLD stamp duty<small>' + esc(c.duty.note) + "</small></th><td>" + esc(money(c.duty.n)) + "</td></tr>" +
          (c.transfer ? '<tr><th>Transfer &amp; safety cert<small>QLD TMR transfer + RWC</small></th><td>' + esc(money(c.transfer + c.rwc)) + "</td></tr>" : "") +
          '<tr><th>Pickup / transport buffer</th><td>' + esc(money(c.travel)) + "</td></tr>" +
          (c.repair ? '<tr><th>Repair reserve (15%)</th><td>' + esc(money(c.repair)) + "</td></tr>" : "") +
          '<tr class="bfp-tot"><th>Walk-away ceiling (kept private)<small>Opening offer stays ' + esc(money(headroom)) + ' below your max</small></th><td>' + esc(money(c.walkAway)) + "</td></tr>" +
        "</tbody></table>" +
        '<div class="bfp-tone-row" role="group" aria-label="Haggle message style">' +
          '<button type="button" class="bfp-tone is-on" data-bfp-tone="cash" data-msg="' + esc(msgCash) + '" aria-pressed="true">Polite cash offer</button>' +
          '<button type="button" class="bfp-tone" data-bfp-tone="inspect" data-msg="' + esc(msgInspect) + '" aria-pressed="false">Inspect first</button>' +
        "</div>" +
        '<div class="bfp-script" data-bfp-script>' + esc(msgCash) + "</div>" +
        '<p class="bfp-priv-note">Your walk-away limit (' + esc(money(c.walkAway)) + ') is never included in the message you copy.</p>' +
        renderSafetyChecklist(id, c) +
        '<div class="bfp-hag-acts">' +
          '<button type="button" class="bfp-btn pri" data-bfp-copy="' + esc(msgCash) + '">Copy opening offer</button>' +
          '<button type="button" class="bfp-btn" data-bfp-print="' + id + '">Print 1-page sheet</button>' +
          '<button type="button" class="bfp-btn" data-bfp-track="' + id + '" aria-pressed="' + (tracked ? "true" : "false") + '" ' +
            'data-title="' + esc(opts.title || "") + '" data-town="' + esc(opts.town || "") + '" data-cat="' + esc(opts.cat || "car") + '" ' +
            'data-eng="' + esc(c.duty && c.duty.engine ? c.duty.engine : "") + '" ' +
            'data-ask="' + Math.round(c.ask) + '" data-fair="' + Math.round(c.fair) + '" data-buy="' + Math.round(c.openingOffer) + '" ' +
            'data-duty="' + Math.round(c.duty.n) + '" data-costs="' + rwcRegoTrans + '">' +
            (tracked ? "Saved in Flip Pipeline \u2713" : "+ Add to Flip Pipeline") +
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

  /* ---- 6. Device-Saved Flip Pipeline & True QLD Net-Profit Ledger ---- */
  var cacheList = [];
  var dbPromise = null;

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve) {
      var idb = w["index" + "edDB"];
      if (!idb) { resolve(null); return; }
      try {
        var req = idb.open(DB_NAME, 1);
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
    rec.stage = STAGES.indexOf(rec.stage) >= 0 ? rec.stage : "Watch";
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

  /* Formula-safe CSV serializer (blocks =, +, -, @, tab, CR injection in Excel/Sheets) */
  function csvCell(v) {
    if (typeof v === "number" && isFinite(v)) return String(v);
    var s = String(v == null ? "" : v);
    if (/^[\s]*[=+\-@\t\r]/.test(s)) {
      s = "'" + s;
    }
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  function buildCSVText(list) {
    var cols = [
      "Title", "Town", "Stage", "Ask", "Purchase", "QLD Stamp Duty",
      "RWC/Rego/Transport", "Total Landed Cost", "Target/Sold",
      "Net Profit", "ROI %", "Notes", "Updated"
    ];
    var lines = [cols.map(csvCell).join(",")];
    (list || []).forEach(function (d) {
      var buy = Number(d.buy) || 0;
      var duty = Number(d.duty) || 0;
      var costs = Number(d.costs) || 0;
      var sell = Number(d.sell) || 0;
      var outlay = buy + duty + costs;
      var profit = sell - outlay;
      var roi = outlay > 0 ? Math.round((profit / outlay) * 100) : 0;
      lines.push([
        d.title || "", d.town || "", d.stage || "Watch", Number(d.ask) || 0, buy,
        duty, costs, outlay, sell, profit, roi,
        d.notes || "", new Date(d.updatedAt || Date.now()).toISOString().slice(0, 10)
      ].map(csvCell).join(","));
    });
    return "\uFEFF" + lines.join("\r\n");
  }

  function exportCSV(list) {
    var csv = buildCSVText(list);
    var blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "bargain-finder-flip-ledger-" + new Date().toISOString().slice(0, 10) + ".csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    toast("Exported " + list.length + " flip" + (list.length === 1 ? "" : "s") + " to CSV");
    return csv;
  }

  function renderTracker(hostId) {
    var host = document.getElementById(hostId);
    if (!host) return;
    getAllDeals().then(function (list) {
      var activeProfit = 0, soldProfit = 0, soldCount = 0, activeOutlay = 0;
      var stageCounts = { All: list.length };
      STAGES.forEach(function (st) { stageCounts[st] = 0; });
      list.forEach(function (d) {
        var buy = Number(d.buy) || 0;
        var duty = Number(d.duty) || 0;
        var costs = Number(d.costs) || 0;
        var outlay = buy + duty + costs;
        var p = (Number(d.sell) || 0) - outlay;
        var st = STAGES.indexOf(d.stage) >= 0 ? d.stage : "Watch";
        stageCounts[st]++;
        if (st === "Sold") { soldProfit += p; soldCount++; }
        else { activeProfit += p; activeOutlay += outlay; }
      });
      var avgRoi = activeOutlay > 0 ? Math.round((activeProfit / activeOutlay) * 100) : 0;
      var shown = activeStageFilter === "All" ? list : list.filter(function (d) { return (d.stage || "Watch") === activeStageFilter; });

      var filterHtml = '<div class="bfp-tr-filters" role="group" aria-label="Filter flip stages">' +
        ["All"].concat(STAGES).map(function (st) {
          var on = activeStageFilter === st;
          return '<button type="button" class="bfp-stage-pill' + (on ? " is-on" : "") + '" data-tr-filter="' + st + '" aria-pressed="' + (on ? "true" : "false") + '">' +
            esc(st) + ' <span>' + stageCounts[st] + "</span></button>";
        }).join("") + "</div>";

      var addFormHtml = addDrawerOpen ? (
        '<form class="bfp-add-flip" id="bfpAddFlipForm" autocomplete="off">' +
          '<div class="bfp-add-grid">' +
            '<label>Vehicle / item<input type="text" id="bfpNewTitle" required placeholder="2018 Toyota Hilux SR5"></label>' +
            '<label>Town<input type="text" id="bfpNewTown" placeholder="Warwick QLD"></label>' +
            '<label>Category / engine<select id="bfpNewCat">' +
              '<option value="car|4 cylinder">Ute / car (4 cyl · $3/$100)</option>' +
              '<option value="car|6 cylinder">Ute / car (5–6 cyl · $3.50/$100)</option>' +
              '<option value="car|V8">Ute / car (V8 · $4/$100)</option>' +
              '<option value="car|hybrid">Hybrid / electric ($2/$100)</option>' +
              '<option value="bike|bike">Motorbike ($3/$100)</option>' +
              '<option value="caravan|none">Caravan / camper ($0 duty)</option>' +
              '<option value="boat|none">Boat / trailer ($0 duty)</option>' +
            "</select></label>" +
            '<label>Purchase ($)<input type="number" id="bfpNewBuy" min="0" step="50" required value="22000"></label>' +
            '<label>RWC / rego / transport ($)<input type="number" id="bfpNewCosts" min="0" step="10" value="350"></label>' +
            '<label>Target / sold ($)<input type="number" id="bfpNewSell" min="0" step="50" required value="28500"></label>' +
          "</div>" +
          '<div class="bfp-hag-acts">' +
            '<button type="submit" class="bfp-btn pri">Save to Flip Pipeline</button>' +
            '<button type="button" class="bfp-btn" id="bfpCancelAddBtn">Cancel</button>' +
          "</div>" +
        "</form>"
      ) : "";

      var itemsHtml = shown.length ? shown.map(function (d) {
        var buy = Number(d.buy) || 0;
        var duty = Number(d.duty) || 0;
        var costs = Number(d.costs) || 0;
        var sell = Number(d.sell) || 0;
        var outlay = buy + duty + costs;
        var profit = sell - outlay;
        var roi = outlay > 0 ? Math.round((profit / outlay) * 100) : 0;
        var isEd = editingDealId === d.id;
        var editPanel = isEd ? (
          '<div class="bfp-tr-edit" data-tr-edit-box="' + esc(d.id) + '">' +
            '<label>Purchase ($)<input type="number" data-ed-buy value="' + buy + '" min="0" step="50"></label>' +
            '<label>QLD duty ($)<input type="number" data-ed-duty value="' + duty + '" min="0" step="10"></label>' +
            '<label>RWC/rego/transport ($)<input type="number" data-ed-costs value="' + costs + '" min="0" step="10"></label>' +
            '<label>Target / sold ($)<input type="number" data-ed-sell value="' + sell + '" min="0" step="50"></label>' +
            '<button type="button" class="bfp-btn pri" data-tr-save-edit="' + esc(d.id) + '">Update profit</button>' +
          "</div>"
        ) : "";
        return '<div class="bfp-tr-item" data-tr-id="' + esc(d.id) + '">' +
          '<div><div class="bfp-tr-title">' + esc(d.title) + "</div>" +
          '<div class="bfp-tr-sub">' + esc([d.town, d.cat].filter(Boolean).join(" · ")) + "</div></div>" +
          '<div class="bfp-tr-nums">' +
            '<span>Buy <b>' + esc(money(buy)) + "</b></span>" +
            '<span>QLD duty <b>' + esc(money(duty)) + "</b></span>" +
            '<span>RWC/rego/trans <b>' + esc(money(costs)) + "</b></span>" +
            '<span>Sell <b>' + esc(money(sell)) + "</b></span>" +
            '<span class="' + (profit >= 0 ? "prof-pos" : "prof-neg") + '">Net <b>' + esc(money(profit)) + " (" + roi + "%)</b></span>" +
          "</div>" +
          '<div class="bfp-tr-ctrl">' +
            '<select aria-label="Flip stage" data-tr-stage="' + esc(d.id) + '">' +
              STAGES.map(function (st) { return '<option value="' + st + '"' + ((d.stage || "Watch") === st ? " selected" : "") + ">" + st + "</option>"; }).join("") +
            "</select>" +
            '<button type="button" class="bfp-btn" data-tr-edit="' + esc(d.id) + '">' + (isEd ? "Close" : "Edit") + "</button>" +
            '<button type="button" class="bfp-btn" data-tr-del="' + esc(d.id) + '">Remove</button>' +
          "</div>" +
          editPanel +
          '<input type="text" class="bfp-tr-note" data-tr-note="' + esc(d.id) + '" value="' + esc(d.notes || "") + '" placeholder="Inspection notes (tyres, PPSR, walk-away limit...)">' +
        "</div>";
      }).join("") : '<p class="bfp-tr-empty">' +
        (list.length
          ? "No deals in the <b>" + esc(activeStageFilter) + "</b> stage yet. Pick another stage above or move a deal across."
          : "No flips tracked yet. Tap <b>+ Add to Flip Pipeline</b> on any listing, log a manual flip above, or save from Flip Pro. Saved on this device — nothing uploaded.") +
        "</p>";

      host.innerHTML =
        '<div class="bfp-tr-hd">' +
          '<div><p class="kick" style="margin-bottom:.25rem">Saved on this device · True QLD Net-Profit Ledger</p><h2>My Flip Pipeline (' + list.length + ")</h2></div>" +
          '<div class="bfp-tr-actions">' +
            '<button type="button" class="bfp-btn pri" id="bfpAddManualBtn">' + (addDrawerOpen ? "Close form" : "+ Add flip") + "</button>" +
            (list.length ? '<button type="button" class="bfp-btn" id="bfpCsvBtn">Export CSV</button>' : "") +
          "</div>" +
        "</div>" +
        '<div class="bfp-tr-kpis">' +
          '<div><small>Tracked</small><b>' + list.length + "</b></div>" +
          '<div><small>Pipeline Est. Net</small><b class="' + (activeProfit >= 0 ? "good" : "bad") + '">' + esc(money(activeProfit)) + "</b></div>" +
          '<div><small>Pipeline ROI</small><b class="' + (avgRoi >= 0 ? "good" : "bad") + '">' + avgRoi + "%</b></div>" +
          '<div><small>Realised Sold (' + soldCount + ')</small><b class="' + (soldProfit >= 0 ? "good" : "bad") + '">' + esc(money(soldProfit)) + "</b></div>" +
        "</div>" +
        addFormHtml +
        filterHtml +
        '<div class="bfp-tr-list">' + itemsHtml + "</div>";

      var addBtn = host.querySelector("#bfpAddManualBtn");
      if (addBtn) addBtn.onclick = function () { addDrawerOpen = !addDrawerOpen; renderTracker(hostId); };
      var cancelBtn = host.querySelector("#bfpCancelAddBtn");
      if (cancelBtn) cancelBtn.onclick = function () { addDrawerOpen = false; renderTracker(hostId); };

      var addForm = host.querySelector("#bfpAddFlipForm");
      if (addForm) {
        addForm.onsubmit = function (ev) {
          ev.preventDefault();
          var title = (host.querySelector("#bfpNewTitle").value || "").trim();
          var town = (host.querySelector("#bfpNewTown").value || "").trim();
          var catSpec = (host.querySelector("#bfpNewCat").value || "car|4 cylinder").split("|");
          var buy = Math.max(0, Number(host.querySelector("#bfpNewBuy").value || 0));
          var costs = Math.max(0, Number(host.querySelector("#bfpNewCosts").value || 0));
          var sell = Math.max(0, Number(host.querySelector("#bfpNewSell").value || 0));
          if (!title) return;
          var cat = catSpec[0], eng = catSpec[1];
          var duty = calcDutyForDeal(cat, eng, title, buy);
          putDeal({
            id: "man-" + Date.now().toString(36),
            title: title,
            town: town || "Local",
            cat: cat,
            eng: eng,
            dutyManual: false,
            ask: buy,
            fair: sell,
            buy: buy,
            duty: duty,
            costs: costs,
            sell: sell,
            stage: "Watch",
            notes: ""
          }).then(function () {
            addDrawerOpen = false;
            activeStageFilter = "All";
            renderTracker(hostId);
            toast("Flip saved on this device");
          });
        };
      }

      var csvBtn = host.querySelector("#bfpCsvBtn");
      if (csvBtn) csvBtn.onclick = function () { exportCSV(list); };

      [].forEach.call(host.querySelectorAll("[data-tr-filter]"), function (b) {
        b.onclick = function () { activeStageFilter = b.dataset.trFilter; renderTracker(hostId); };
      });
      [].forEach.call(host.querySelectorAll("[data-tr-edit]"), function (b) {
        b.onclick = function () {
          editingDealId = editingDealId === b.dataset.trEdit ? "" : b.dataset.trEdit;
          renderTracker(hostId);
        };
      });
      [].forEach.call(host.querySelectorAll("[data-tr-edit-box]"), function (box) {
        var id = box.dataset.trEditBox;
        var rec = list.find(function (r) { return r.id === id; });
        if (!rec) return;
        var buyInp = box.querySelector("[data-ed-buy]");
        var dutyInp = box.querySelector("[data-ed-duty]");
        box.dataset.dutyManual = rec.dutyManual ? "1" : "0";
        if (dutyInp) {
          dutyInp.oninput = function () { box.dataset.dutyManual = "1"; };
        }
        if (buyInp && dutyInp) {
          var syncDuty = function () {
            if (box.dataset.dutyManual === "1") return;
            var newBuy = Math.max(0, Number(buyInp.value || 0));
            dutyInp.value = String(calcDutyForDeal(rec.cat, rec.eng, rec.title, newBuy));
          };
          buyInp.oninput = syncDuty;
          buyInp.onchange = syncDuty;
        }
      });
      [].forEach.call(host.querySelectorAll("[data-tr-save-edit]"), function (b) {
        b.onclick = function () {
          var id = b.dataset.trSaveEdit;
          var box = host.querySelector('[data-tr-edit-box="' + id + '"]');
          var rec = list.find(function (r) { return r.id === id; });
          if (!box || !rec) return;
          var prevBuy = Number(rec.buy) || 0;
          var newBuy = Math.max(0, Number(box.querySelector("[data-ed-buy]").value || 0));
          var dutyManual = box.dataset.dutyManual === "1";
          var dutyVal = Math.max(0, Number(box.querySelector("[data-ed-duty]").value || 0));
          if (!dutyManual && newBuy !== prevBuy) {
            dutyVal = calcDutyForDeal(rec.cat, rec.eng, rec.title, newBuy);
          }
          rec.buy = newBuy;
          rec.duty = dutyVal;
          rec.dutyManual = dutyManual;
          rec.costs = Math.max(0, Number(box.querySelector("[data-ed-costs]").value || 0));
          rec.sell = Math.max(0, Number(box.querySelector("[data-ed-sell]").value || 0));
          editingDealId = "";
          putDeal(rec).then(function () { renderTracker(hostId); toast("Flip numbers updated"); });
        };
      });
      [].forEach.call(host.querySelectorAll("[data-tr-stage]"), function (sel) {
        sel.onchange = function () {
          var rec = list.find(function (r) { return r.id === sel.dataset.trStage; });
          if (rec) { rec.stage = sel.value; putDeal(rec).then(function () { renderTracker(hostId); toast("Stage set to " + rec.stage); }); }
        };
      });
      [].forEach.call(host.querySelectorAll("[data-tr-del]"), function (btn) {
        btn.onclick = function () {
          deleteDeal(btn.dataset.trDel).then(function () { renderTracker(hostId); syncTrackButtons(); toast("Removed from Flip Pipeline"); });
        };
      });
      [].forEach.call(host.querySelectorAll("[data-tr-note]"), function (inp) {
        inp.onchange = function () {
          var rec = list.find(function (r) { return r.id === inp.dataset.trNote; });
          if (rec) { rec.notes = inp.value; putDeal(rec).then(function () { toast("Note saved on this device"); }); }
        };
      });
    });
  }

  function syncTrackButtons() {
    [].forEach.call(document.querySelectorAll("[data-bfp-track]"), function (b) {
      var on = isTrackedSync(b.dataset.bfpTrack);
      b.setAttribute("aria-pressed", on ? "true" : "false");
      b.textContent = on ? "Saved in Flip Pipeline \u2713" : "+ Add to Flip Pipeline";
    });
  }

  /* ---- Global Click & Change Handlers (Tone, Copy, Print, Checklist & Track) ---- */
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
    var tn = ev.target.closest && ev.target.closest("[data-bfp-tone]");
    if (tn) {
      var hag = tn.closest(".bfp-hag");
      if (hag) {
        [].forEach.call(hag.querySelectorAll("[data-bfp-tone]"), function (b) {
          var on = b === tn;
          b.classList.toggle("is-on", on);
          b.setAttribute("aria-pressed", on ? "true" : "false");
        });
        var msg = tn.dataset.msg || "";
        var sc = hag.querySelector("[data-bfp-script]");
        if (sc) sc.textContent = msg;
        var cpBtn = hag.querySelector("[data-bfp-copy]");
        if (cpBtn) cpBtn.dataset.bfpCopy = msg;
      }
      return;
    }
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
          toast("Removed from Flip Pipeline");
        });
      } else {
        var rec = {
          id: id,
          title: tr.dataset.title || "Tracked deal",
          town: tr.dataset.town || "",
          cat: tr.dataset.cat || "car",
          eng: tr.dataset.eng || "",
          dutyManual: false,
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
          toast("Saved to Flip Pipeline on this device");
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
          '<button type="button" class="bfp-btn pri" id="bfpSaveCalcBtn">+ Save flip on this device</button>' +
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
            eng: eng || (cat === "bike" ? "bike" : cat === "car" ? "4 cylinder" : "none"),
            dutyManual: false,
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
            toast("Flip saved on this device");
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
      var heldEl = out.querySelector(".n2 .no");
      var offer = !heldEl && n2[0] ? parseInt((n2[0].textContent || "").replace(/[^\d]/g, ""), 10) || 0 : 0;
      var walk = !heldEl && n2[1] ? parseInt((n2[1].textContent || "").replace(/[^\d]/g, ""), 10) || 0 : 0;
      var subTxt = (out.querySelector(".v-sub") || {}).textContent || "";
      var gapM = subTxt.match(/\$([\d,]+).*?(under|over)/i);
      var fair = 0;
      if (ask > 5 && gapM) {
        var g = parseInt(gapM[1].replace(/,/g, ""), 10);
        fair = /under/i.test(gapM[2]) ? ask + g : Math.max(0, ask - g);
      } else if (ask > 5 && /right on/i.test(subTxt)) {
        fair = ask;
      }
      var flagged = !!heldEl || (out.classList.contains("bad") && /walk away|red flag/i.test(out.textContent));
      var firstLine = txt.split(/\r?\n/)[0] || "Vehicle";
      var hd = honestyDetail({ title: firstLine, text: txt, ask: ask });
      if (!hd.kind && heldEl && !/^(Held|Ask seller)$/i.test((heldEl.querySelector("b") || {}).textContent || "")) {
        hd = honestyDetail({ title: firstLine, text: txt, ask: ask, major: flagged, held: true });
      }
      if (hd.kind) {
        // Defense-in-depth: never allow a dollar offer or walk-away to stay visible on the home verdict card
        var n2Wrap = out.querySelector(".n2");
        if (n2Wrap) {
          n2Wrap.innerHTML = hd.kind === "redflag"
            ? '<div class="no"><span>Offer</span><b>Don\'t</b></div>'
            : hd.kind === "rare"
              ? '<div class="no"><span>Before you offer</span><b>Held</b></div>'
              : '<div class="no"><span>Before you offer</span><b>Ask seller</b></div>';
        }
        var heroEl = out.querySelector(".v-hero");
        var subEl = out.querySelector(".v-sub");
        var advEl = out.querySelector(".v-adv");
        if (hd.kind === "redflag") {
          out.className = "vd bad";
          if (heroEl) heroEl.textContent = "Walk away";
          if (subEl) subEl.textContent = "Red flag: cheap for a reason";
          if (advEl && /offer|\$/i.test(advEl.textContent)) advEl.textContent = hd.msg;
        } else if (hd.kind === "rare") {
          out.className = "vd";
          if (heroEl) heroEl.textContent = "Rare special";
          if (subEl) subEl.textContent = "Needs verified local comps — price held";
          if (advEl) advEl.textContent = hd.msg;
        } else if (hd.kind === "placeholder") {
          out.className = "vd";
          if (heroEl) heroEl.textContent = "Add the price";
          if (subEl) subEl.textContent = "Ask the seller what they want for it";
          if (advEl && /offer|\$/i.test(advEl.textContent)) advEl.textContent = hd.msg;
        }
        flagged = hd.kind === "redflag";
        offer = 0;
        walk = 0;
      }
      var sig = firstLine + "|" + ask + "|" + fair + "|" + walk + "|" + (flagged ? 1 : 0) + "|" + (hd.kind || "");
      if (sig === lastSig && out.querySelector(".bfp-idx-pro")) return;
      lastSig = sig;
      var box = document.createElement("div");
      box.className = "bfp-idx-pro";
      box.innerHTML =
        '<div class="bfp-meta-row">' + renderAgeBadge({ text: txt }) + "</div>" +
        renderCompBand({ title: firstLine, text: txt, ask: ask, fair: fair, walk: walk, offer: offer, major: flagged, held: hd.kind === "redflag" || (!!heldEl && !hd.kind), from: "guide" }) +
        renderHaggleCard({ id: "idx-" + Math.abs(hashStr(firstLine + "|" + ask)), title: firstLine, text: txt, ask: ask, fair: fair, walk: walk, offer: offer, major: flagged, held: hd.kind === "redflag" || (!!heldEl && !hd.kind) });
      out.appendChild(box);
    }
    new MutationObserver(enhance).observe(out, { childList: true });
    enhance();
  }

  /* ---- Full Checker (app.html) Honesty Guard ---- */
  function wireAppVerdict() {
    var resEl = document.getElementById("results");
    if (!resEl) return;
    function appHonestyFor(x) {
      var pasteEl = document.getElementById("paste");
      var raw = (x && (x.text || x.raw || x.input)) || (pasteEl && pasteEl.value) || "";
      var title = (x && (x.title || [x.year, x.make, x.model].filter(Boolean).join(" "))) || "";
      var ask = Number((x && (x.price || x.ask)) || 0);
      if (!ask && raw) {
        var m = String(raw).match(/\$\s?([\d,]+)/);
        if (m) ask = parseInt(m[1].replace(/,/g, ""), 10) || 0;
      }
      return honestyDetail({ title: title, text: raw, ask: ask });
    }
    function holdLabel(kind) {
      return kind === "redflag" ? "Don't" : kind === "rare" ? "Held" : "Ask seller";
    }
    function sanitizePanel(p, hd) {
      if (!p || !hd || !hd.kind) return;
      var hold = holdLabel(hd.kind);
      var v = p.querySelector(".verdict");
      if (v) {
        if (v.getAttribute("data-hold") !== hold) v.setAttribute("data-hold", hold);
        if (v.getAttribute("data-bfp-kind") !== hd.kind) v.setAttribute("data-bfp-kind", hd.kind);
        var wantCls = "verdict" + (hd.kind === "redflag" ? " bad" : "");
        if (v.className !== wantCls) v.className = wantCls;
        var wantTxt = hd.kind === "redflag" ? "WALK AWAY" : hd.kind === "rare" ? "RARE SPECIAL" : "ADD THE PRICE";
        if (v.textContent !== wantTxt) v.textContent = wantTxt;
      }
      p.classList.add("dont");
      if (hd.kind !== "redflag") p.classList.add("wait");
      var nums = p.querySelector(".nums");
      if (nums) {
        var cells = nums.querySelectorAll(".num");
        if (cells[1]) {
          var fb = cells[1].querySelector("b");
          var fairTxt = hd.kind === "placeholder" ? "-" : "Held";
          if (fb && fb.textContent !== fairTxt) fb.textContent = fairTxt;
        }
        if (cells[2]) {
          var sp = cells[2].querySelector("span"), ob = cells[2].querySelector("b");
          var lblTxt = hd.kind === "redflag" ? "Offer" : "Before you offer";
          if (sp && sp.textContent !== lblTxt) sp.textContent = lblTxt;
          if (ob && ob.textContent !== hold) ob.textContent = hold;
        }
        if (cells[3] && !cells[3].hidden) cells[3].hidden = true;
      }
      [].forEach.call(p.querySelectorAll(".vgap, .vline, .resell, .hag"), function (el) { el.remove(); });
      [].forEach.call(p.querySelectorAll("p.muted"), function (el) {
        if (/Asking is|under the fair|over the fair/i.test(el.textContent)) el.remove();
      });
      var adv = p.querySelector(".advice");
      if (adv) {
        var wantAdv = "<b>Worth buying?</b> " + esc(hd.msg);
        if (adv.innerHTML !== wantAdv) adv.innerHTML = wantAdv;
      }
    }
    if (typeof w.dropBox === "function" && !w.dropBox._bfpWrapped) {
      var origDrop = w.dropBox;
      w.dropBox = function (old, x, v) {
        var hd = appHonestyFor(x || old);
        if (hd.kind && v) {
          v = Object.assign({}, v, { fair: null, offer: 0, walk: 0, hold: holdLabel(hd.kind) });
        }
        return origDrop.call(this, old, x, v);
      };
      w.dropBox._bfpWrapped = true;
    }
    if (typeof w.verdictBlock === "function" && !w.verdictBlock._bfpWrapped) {
      var origVerdict = w.verdictBlock;
      w.verdictBlock = function (x, v) {
        var hd = appHonestyFor(x);
        if (hd.kind) {
          var hold = holdLabel(hd.kind);
          var v2 = Object.assign({}, v || {}, {
            fair: null,
            offer: 0,
            walk: 0,
            hold: hold,
            verdict: hd.kind === "redflag" ? "WALK AWAY" : hd.kind === "rare" ? "RARE SPECIAL" : "ADD THE PRICE",
            advice: hd.msg,
            broken: false
          });
          var html = String(origVerdict.call(this, x, v2));
          return html.replace(/<div\b([^>]*)\bclass="verdict\b/, '<div data-bfp-kind="' + hd.kind + '" data-hold="' + esc(hold) + '"$1class="verdict');
        }
        return origVerdict.apply(this, arguments);
      };
      w.verdictBlock._bfpWrapped = true;
    }
    function sweep() {
      var pasteEl = document.getElementById("paste");
      var raw = (pasteEl && pasteEl.value) || "";
      [].forEach.call(document.querySelectorAll("#results .panel, #itemB .panel"), function (p) {
        var v = p.querySelector(".verdict");
        var kind = v && v.getAttribute("data-bfp-kind");
        var hd = null;
        if (kind) {
          hd = {
            kind: kind,
            msg: kind === "redflag"
              ? "Held: red-flag vehicle (check write-off, PPSR & damage before any offer)."
              : kind === "rare"
                ? "Rare factory special — comp band & offer held until matched to verified local sales."
                : "Placeholder price — ask the seller for a real price first."
          };
        } else {
          var vcar = (p.querySelector(".vcar") || {}).textContent || "";
          var num0 = (p.querySelector(".nums .num b") || {}).textContent || "";
          var askM = num0.match(/[\d,]+/);
          var ask = askM ? parseInt(askM[0].replace(/,/g, ""), 10) : 0;
          var srcText = p.closest("#results") ? raw : p.textContent;
          hd = honestyDetail({ title: vcar, text: srcText, ask: ask });
        }
        if (hd && hd.kind) sanitizePanel(p, hd);
      });
    }
    ["results", "itemB"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) new MutationObserver(sweep).observe(el, { childList: true, subtree: true });
    });
    sweep();
  }

  getAllDeals().then(function () {
    syncTrackButtons();
    renderTracker("bfpTracker");
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { wireFlipProPage(); wireIndexVerdict(); wireAppVerdict(); });
  } else {
    wireFlipProPage();
    wireIndexVerdict();
    wireAppVerdict();
  }

  w.BFPro = {
    BAD_CAR_RE: BAD_CAR_RE,
    RARE_SPECIAL_RE: RARE_SPECIAL_RE,
    normalizeCarText: normalizeCarText,
    stripNegatedFlags: stripNegatedFlags,
    honestyDetail: honestyDetail,
    honestyBlock: honestyBlock,
    wireAppVerdict: wireAppVerdict,
    renderAgeBadge: renderAgeBadge,
    computeDutyAndWalkAway: computeDutyAndWalkAway,
    calcDutyForDeal: calcDutyForDeal,
    buildHaggleMessage: buildHaggleMessage,
    renderCompBand: renderCompBand,
    renderSafetyChecklist: renderSafetyChecklist,
    renderHaggleCard: renderHaggleCard,
    triggerPrintSheet: triggerPrintSheet,
    csvCell: csvCell,
    buildCSVText: buildCSVText,
    exportCSV: exportCSV,
    renderTracker: renderTracker,
    getAllDeals: getAllDeals,
    putDeal: putDeal,
    deleteDeal: deleteDeal
  };
})(typeof window !== "undefined" ? window : globalThis);
