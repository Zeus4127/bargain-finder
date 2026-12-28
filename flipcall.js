/* One short answer for reselling: good, maybe, skip or can't tell. Plain JavaScript, no page needed.
   Needs guide.js, sales.js, engine.js and adcheck.js loaded first (in that order).
   FlipCall.judge({ title, price, place, km, text }, settings) -> { answer, head, line, worth, offer, max, profit, km, kmGuessed, trip }
   Give it a place and trip.js, and the drive (fuel, your day, a tow) comes off the profit. Settings are listed in trip.js.
   FlipCall.readAlert(title, text) -> { kind: "one" | "many" | "none", items: [{ title, price, place }] }
   Values miss by about 15% on a typical car, so "good" has to survive the car selling for 10% less than we think. */
(function (root) {
  "use strict";
  var MIN_YEAR = 2005, KM_YEAR = 16500, KM_HIGH = 24000;
  function cash(n) { return (n < 0 ? "-$" : "$") + Math.abs(Math.round(n)).toLocaleString("en-AU"); }
  function tens(n) { return Math.round(n / 10) * 10; }
  function cant(line, x) { return { answer: "cant", head: "Can't tell", line: line, title: x && x.title }; }
  /* Things that never pay for a long drive. Bigger things in the same ad (a boat, a car) win over these words. */
  var SMALL = /\b(i?phones?|galaxy|pixel|ipads?|tablets?|tvs?|television|qled|oled|laptops?|macbook|notebook|monitor|gaming pc|computer|playstation|ps[45]|xbox|nintendo|3d printers?|bambu|creality|ender|prusa|anycubic|filament|headphones|airpods|speakers?)\b/i;
  var BIG = /\b(car|ute|van|truck|boat|tinn(y|ie)|jet ?ski|buggy|kart|quad|tractor|trailer|caravan|motorbike|dirt bike)\b/i;
  function smallFar(a, set) {
    var t = SMALL.test(a.title) && !BIG.test(a.title) && !(a.price > 2000) && a.place && root.Trip ? root.Trip.cost(a.place, set) : null;
    return t && (t.tooFar || t.km > Object.assign({}, root.Trip.SET, set || {}).nearKm) ? { answer: "skip", head: "Too far for this", line: "It's " + (t.road ? "about " + t.road + " km by road" : "a long way") + ". Something small won't pay for the drive.", title: a.title, trip: t } : null;
  }
  /* Jet skis, boats and ebikes have no price here. Their figures leaned on ads from sites whose terms forbid copying them, so they were
     taken out on 26 Dec 2026. They come back only with prices we're allowed to use. */
  var SKI = /\b(jet ?skis?|sea ?-?doo|wave ?runner|pwc|aquatrax)\b|\byamaha (vx|fx|gp ?\d|ex\b|svho|sho)|\bkawasaki (ultra|stx)/i;
  function ski(a) { return cant("There's no price for this jet ski yet. Open it and have a look.", a); }
  /* Makers of bikes, buggies, boats and jet skis: next to one of these a shared model name (GTI, Ranger, Defender, Tiger) isn't the car */
  var NOTCAR = /\b(sea ?-?doo|yamaha|kawasaki|polaris|can ?-?am|brp|cf ?moto|harley|ktm|ducati|triumph|husqvarna|aprilia|royal enfield|indian|arctic cat|john deere|kubota|quintrex|stacer|stessco|savage|bayliner|haines|sea ?ray|mercury|evinrude|johnson|boat|quad|atv|utv|buggy|motorbike|motorcycle|dirt ?bike|go ?-?kart|ride ?-?on|remote control|rc|toy|model car|diecast)\b/i;
  var PART = "engine|motor|gearbox|transmission|diff|turbo|bonnet|doors?|tailgate|bumper|headlights?|seats?|wheels|rims|mags|exhaust|ecu|dash|canopy|tray|tub|bull ?bar|shell|panels?|roof racks?|tow ?bar";
  var PARTS = new RegExp("\\b(parts|wrecking|wreckers?|dismantling|to suit|suits)\\b|^(?!.*\\b(with|new|rebuilt|reco|reconditioned|fresh|and|plus|includes?|has|good|strong|low|diesel|petrol|v6|v8|litre|\\d(\\.\\d)?l)\\b).*\\b(" + PART + ")\\W*$", "i");
  var EXTRAS = /\b(with|and|plus|incl(udes|uding|uded)?|new|good|near new)\b|\b(tyres?|wheels|canopy|tool ?box(es)?|bull ?bar|tow ?bar|roof racks?|snorkel|winch|tray|tub|awning|drawers|lift kit|spot ?lights?|light ?bar)\b/i;
  function says(title, c) {   // the ad itself names the maker
    return !!(c && c.cat === "car" && c.make && (title.toLowerCase().indexOf(c.make.toLowerCase()) >= 0 || !NOTCAR.test(title)));
  }
  function namedCar(t) { var c = root.BF.parse(t); return c.cat === "car" && c.model && t.toLowerCase().indexOf(String(c.make).toLowerCase()) >= 0; }
  function called(x) { return [x.year, String(x.model).toLowerCase().indexOf(String(x.make).toLowerCase()) === 0 ? "" : x.make, x.model].filter(Boolean).join(" "); }
  /* Motorbikes and side-by-sides have no price here. Their old figures leaned on ads from sites whose terms ban automated reading, so
     they were taken out on 26 Dec 2026. They come back only with prices we're allowed to use. */
  var MOTO = /\b(cbr? ?500 ?(r|ra|f|fa|x|xa)|crf ?450 ?(r|x|rx)?(?! ?l)|dr ?650\w*|mt ?-?0?7|yz ?250 ?f|crf ?250 ?r|sportster|xl ?(883|1200)\w*|iron 883|883 iron|forty[- ]?eight|wr ?450\w*|ktm\b.*\bexc|exc\b.*\bktm|ninja ?(300|400)|ex ?300)\b/i;
  function moto(a) {
    if (!MOTO.test(a.title) || namedCar(a.title.replace(new RegExp(MOTO.source, "gi"), " "))) return null;   // a ute sold with a bike is still a ute
    return cant("There's no price for this bike yet. Open it and have a look.", a);
  }
  function boat(a) {
    if (!/\b(quintrex|stacer)\b/i.test(a.title) || namedCar(a.title.replace(/\b(quintrex|stacer)\b/gi, " "))) return null;
    return cant("There's no price for this boat yet. Open it and have a look.", a);
  }
  var SXS = /\b(polaris\b.*\b(ranger|rzr|general)|rzr|can-?\s?am\b.*\b(defender|maverick)|(cf ?moto\b.*)?\b[uz] ?-?force|honda\b.*\bpioneer|kawasaki\b.*\bmule|yamaha\b.*\b(yxz|wolverine|viking|rhino))\b|\byxz ?1000/i;
  function sxs(a) {
    if (!SXS.test(a.title) || /\b(ford|toyota|nissan|isuzu|mazda|holden|mitsubishi|volkswagen|land ?rover|ram|hilux|land ?cruiser|navara|triton|d-?max)\b/i.test(a.title)) return null;   // a ute sold with one is still a ute
    return cant("There's no price for this buggy yet. Open it and have a look.", a);
  }
  var EBIKE = /\b(e ?-?bike|electric (mountain |cargo |road |push ?)?(bike|bicycle)|e-?mtb|turbo (levo|creo|vado)|xduro|e ?one-?sixty|domane\+|fuel exe|stereo hybrid|reaction hybrid)\b/i;
  function ebike(a) { return EBIKE.test(a.title) ? cant("There's no price for ebikes yet. Open it and have a look.", a) : null; }
  /* Classics can't be priced from an alert: the same car runs from $16,000 to $250,000 on condition and what it really is. What the
     numbers can say is where the bottom quarter starts, so an unusually cheap one is worth opening. No value, offer or profit is given.
     sold: the lower-quarter hammer price at 2025 and 2026 Burns & Co auctions (66 early Holdens, 25 HG to HZ, 21 VB to VL Commodores, only
     8 Mustangs), leaving out projects, GTs, SSs and tributes. Falcons: only 17 sales, too few, so they have no mark. */
  var CLASSIC = [
    { re: /\bmustang\b/i, from: 1965, to: 1968, sold: 32000, name: "1965 to 1968 Mustangs" },
    { re: /\b(f[xjec]|fb|ek|ej|eh|hd|hr|48-215)\b/i, not: /\b(ford|toyota|landcruiser|land cruiser|nissan|mazda|honda|yamaha|harley)\b/i, from: 1948, to: 1968, sold: 18400, name: "FX to HR Holdens" },
    { re: /\b(h[gqjxz]|kingswood|belmont|one ?tonner)\b/i, from: 1970, to: 1980, sold: 17200, name: "HG to HZ Holdens" },
    { re: /\bv[bchkl]\b/i, not: /\b(brock|hdt|walkinshaw|group a|ford|toyota|nissan|mazda|yamaha|honda)\b/i, need: /\b(holden|commodore|calais|berlina)\b/i, from: 1978, to: 1988, sold: 10000, name: "VB to VL Commodores" }
  ];
  function classic(a, set) {
    var t = a.title + " " + (a.text || ""), y = +(a.title.match(/\b(194[89]|19[5-7]\d|198[0-8])\b/) || [0])[0], ask = Math.round(+a.price || 0), trip,
      c = y && CLASSIC.filter(function (q) { return q.re.test(a.title) && !(q.not && q.not.test(a.title)) && !(q.need && !q.need.test(a.title)) && y >= q.from && y <= q.to; })[0];
    if (!c || ask < 1000 || ask >= (c.sold || c.ask * 0.7) || PARTS.test(a.title)) return null;
    if (/\b(parts?|wreck\w*|project|resto\w*|unfinished|shell|rolling|not running|no (motor|engine)|wanted|hire|swaps? only|damaged|rust\w*|model|diecast|toy|manual book|deposit)\b/i.test(t)) return null;
    trip = a.place && root.Trip ? root.Trip.cost(a.place, set) : null;
    if (trip && trip.tooFar) return { answer: "skip", head: "Too far", line: (trip.road ? "It's about " + trip.road + " km by road, further" : trip.town + " is further") + " than you said you'd go.", title: a.title, price: ask, trip: trip };
    return { answer: "maybe", head: "Cheap for a classic: have a look", line: "Asking " + cash(ask) + ". " + (c.sold ? "Three in four " + c.name + " sold at auction lately made " + cash(c.sold) + " or more" : "Three in four ads for " + c.name + " ask " + cash(c.ask) + " or more") + ". There's usually a reason, so check for rust and what's missing. It can't be valued from an alert.", title: a.title, price: ask, trip: trip };
  }
  function run(x, km) {   // the engine's own value and cost list at these kilometres
    var y = Object.assign({}, x, { km: km, flags: Object.assign({}, x.flags) }), v = root.BF.value(y, []), f = v && v.fair ? root.BF.flip(y, v) : null;
    return v && v.fair && f && f.resale ? { v: v, f: f, at: function (buy, cut) { return f.resale * (cut || 1) - buy - f.cost - (buy - f.buy) * 0.035; } } : null;
  }
  function judge(a, set) {
    var BF = root.BF, t, x, now = new Date().getFullYear(), age, ask = Math.round(+a.price || 0), km, r, hi, need, offer, max, profit, o;
    if (!a || !a.title) return cant("The alert didn't say what it is. Open it to see.", a);
    if (BF.held && (t = BF.held(a.x || BF.parse(a.text || [a.title, ask ? "$" + ask : ""].filter(Boolean).join("\n"))))) return { answer: "skip", head: "Skip", line: "The ad has a red flag.", title: a.title, price: ask, hold: t };   // never a price to pay on one of these
    var far = smallFar(a, set); if (far) return far;
    if (SKI.test(a.title) && !namedCar(a.title.replace(new RegExp(SKI.source, "gi"), " "))) return ski(a);   // a ute that tows one is still a ute
    var small = sxs(a) || ebike(a); if (small) return small;
    var bike = moto(a); if (bike) return bike;
    var tin = boat(a) || classic(a, set); if (tin) return tin;
    if (PARTS.test(a.title)) return cant("It looks like parts, not a whole car. Open it and have a look.", a);
    t = a.text || [a.title, ask ? "$" + ask : "", a.km ? a.km + " km" : ""].filter(Boolean).join("\n");
    x = a.x || BF.parse(t); ask = ask || x.price || 0;
    if (!a.x && x.cat !== "car" && ask >= 5000 && EXTRAS.test(a.title)) { x = BF.parse(t.replace(new RegExp(EXTRAS.source, "gi"), " ")); if (!says(a.title, x)) x = { cat: "other" }; }   // "Ranger XLT, new tyres, bullbar" is a ute, not a bullbar
    if (x.cat === "car" && NOTCAR.test(a.title) && !says(a.title, x)) x = { cat: "other" };   // a Polaris Ranger isn't a Ford
    if (x.cat !== "car" || !x.make || !x.model || !x.year) return cant(x.cat !== "car" && x.cat ? "Only cars, utes and 4x4s can be priced from an alert so far. Open it and have a look." : "The alert needs the year, make and model.", a);
    if (x.classic || x.year < MIN_YEAR) return cant("Too old to price from an alert. Condition decides it, so have a look.", a);
    age = Math.max(1, now - x.year); km = a.km || x.km || 0;
    var trip = a.place && root.Trip ? root.Trip.cost(a.place, set, x.flags && x.flags.noRego) : null, go = trip ? trip.cost : 0, lost = !!(a.place && root.Trip && !trip);
    r = run(x, km || KM_YEAR * age); hi = km ? r : run(x, KM_HIGH * age);
    if (!r || !hi) return cant("There isn't a price for this model yet.", a);
    need = Math.max(r.f.need || 0, 500) + (trip ? trip.extra : 0); offer = Math.max(0, Math.min(r.v.offer, r.v.offer - Math.round((go + (trip ? trip.extra : 0)) / 2 / 50) * 50)); max = Math.floor((r.f.resale - r.f.cost - go - need) / 50) * 50;
    var fake = !ask || ask < 300 || /^ADD THE PRICE/i.test(r.v.verdict || "");
    o = { title: called(x), price: ask, worth: r.f.resale, fair: r.v.fair, offer: offer, max: Math.max(0, max), km: km || KM_YEAR * age, kmGuessed: !km, need: need, trip: trip };
    function say(answer, head, line) { o.answer = answer; o.head = head; o.line = line + (trip && trip.road >= 15 && !trip.tooFar ? " It's about " + trip.road + " km by road, so " + cash(go) + " for fuel and your day is already taken off." : lost && answer !== "skip" ? " We don't know how far " + a.place + " is, so work out the drive." : "") + (o.kmGuessed && answer !== "skip" ? " Check the km: this assumes about " + (Math.round(o.km / 10000) * 10000).toLocaleString("en-AU") + "." : ""); return o; }
    if ((r.v.why || []).some(function (w) { return w[0] === "bad"; })) { o.offer = o.max = 0; return say("skip", "Skip", "The ad has a red flag."); }
    if (trip && trip.tooFar) { o.offer = 0; return say("skip", "Too far", (trip.road ? "It's about " + trip.road + " km by road, further" : trip.town + " is further") + " than you said you'd go."); }
    if (r.v.broken) { o.offer = o.max = 0; return say("skip", "Skip for now", "The ad says it's broken. Get a repair quote first. Fixed, it would sell for about " + cash(r.f.resale) + "."); }
    if (fake) { o.offer = 0; o.price = 0; o.noPrice = true; return max < 300 ? say("skip", "Skip", "There's no money in it after costs.") : say("maybe", "Buy at " + cash(max) + " or less", "It has no real price yet. At that price you'd clear about " + cash(tens(need)) + "."); }
    profit = o.profit = Math.round(r.at(ask) - go); o.profitAtOffer = Math.round(r.at(offer) - go);
    if (ask < r.v.fair * 0.55) return say("maybe", "Very cheap: find out why", "It's " + Math.round((1 - ask / r.v.fair) * 100) + "% under what we'd expect. There's usually a reason, so read the ad and see it in person.");
    /* Work utes that sell for far less than their ads ask. Rangers past 100,000 km (111 of them) made a bit over half our price at one Brisbane
       auction house in 2025 and 2026, fees included, and 2012 to 2020 BT-50s, the same truck underneath, did too. HiLuxes made about 90%.
       The ads don't show it, so a worn one never says "good". 12 ex-government Patrol utes made under half. */
    var twin = x.make === "Mazda" && x.model === "BT-50" && x.year <= 2020, ford = x.make === "Ford" && x.model === "Ranger", trol = x.make === "Nissan" && x.model === "Patrol" && /\b(ute|tray|cab ?chassis|dx)\b/i.test(a.title);
    if ((ford || twin || trol) && (o.km >= 100000 || (o.kmGuessed && age >= 5)) && max >= ask * 0.85 && max >= 300) return say("maybe", "Worn " + (trol ? "Patrol ute" : x.model) + ": check it hard", "Asking " + cash(ask) + (trol ? ", and we'd expect ads to ask about " + cash(r.v.fair) + ". But ex-fleet ones sold at auction for under half that" : ". Our price for these reads high: ex-fleet ones past 100,000 km sold at auction for about half of it") + ", so ask the km first and have the engine and gearbox checked.");
    if (!lost && r.at(ask, 0.9) - go >= need * 0.5 && profit >= need && hi.at(offer) - go >= 0) return say("good", "Good flip", "Asking " + cash(ask) + ", sells for about " + cash(r.f.resale) + ". Offer " + cash(offer) + ". Likely profit " + cash(tens(profit)) + " to " + cash(tens(o.profitAtOffer)) + " after costs.");
    if (max >= ask * 0.85 && max >= 300) return say("maybe", "Only at " + cash(Math.min(max, ask)) + " or less", "Asking " + cash(ask) + ", sells for about " + cash(r.f.resale) + ". That leaves about " + cash(tens(Math.max(need, r.at(Math.min(max, ask)) - go))) + " after costs.");
    return say("skip", "Skip", max < 300 ? "There's no money in it after costs." : "To make money you'd need it for " + cash(max) + ".");
  }
  /* The guide reads too high on these: our own auction sales of X-Trails, Tucsons, Rangers, Tritons, Navaras, Colorados and i30s came in well
     under it, and the other SUVs have nothing to check against. So an alert gives no worth or profit on one until its price is proven. */
  var HOLD = { Toyota: /prado|rav4|kluger|c-hr/i, Ford: /ranger|territory|focus|kuga|escape|ecosport/i, Mazda: /bt-?50|cx-|tribute/i, Mitsubishi: /outlander|asx|triton|pajero|challenger/i,
    Nissan: /x-?trail|qashqai|dualis|murano|pathfinder|juke|navara/i, Holden: /captiva|cruze|equinox|trax|colorado/i, Subaru: /forester|outback|xv|tribeca/i, Hyundai: /santa fe|tucson|ix35|i30/i,
    Kia: /sportage|sorento/i, Honda: /cr-?v|hr-?v/i, Isuzu: /d-?max/i, Volkswagen: /amarok|golf|tiguan/i, Jeep: /./, Suzuki: /grand vitara/i };
  function judged(a, set) {
    var o = judge(a, set), x = o && /^(good flip|very cheap|only at|buy at)/i.test(o.head || "") ? root.BF.parse(String(a.title || "")) : null, ask = Math.round(+a.price || 0);
    if (x && x.model && HOLD[x.make] && HOLD[x.make].test(x.model)) {   // no worth, offer or profit either, because they come from the same high price
      return { answer: "maybe", head: "No sure price: compare it first", line: (ask >= 300 ? "Asking " + cash(ask) + ". " : "") + "Our price for this model can read high, so see what similar ones ask before you drive.", title: a.title, price: ask, trip: o.trip };
    }
    return o;
  }
  /* What a phone alert says. The real wording hasn't been seen yet, so this takes the likely shapes and gives up on the rest. */
  function readAlert(title, text) {
    var all = [title, text].filter(Boolean).join("\n").replace(/\u00a0/g, " ").replace(/AU\$|A\$/g, "$"), items = [], lines, i, m;
    /* only Marketplace listing alerts. A chat message, comment, like or offer is never read any further */
    if (!/\b(marketplace|(new |just )?list(ing|ings|ed)|saved search|your search|search alert|new (results|matches))\b/i.test(all) || /\b(sent you|messaged you|message from|replied|commented|reacted|mentioned you|your listing|your item|your order|is (this|it) (still )?available|would you take|hey|mate)\b/i.test(all)) return { kind: "none", items: [] };
    /* Marketplace's own nudges, seen on a real notifications page: browse more, getting popular, buy-and-sell groups. Not a new listing */
    if (/\bbrowse more\b|\bgetting popular\b|\bmight sell soon\b|\byou were interested in\b|\bbuy[- ]and[- ]sell groups?\b/i.test(all)) return { kind: "none", items: [] };
    all = all.replace(/^\s*(facebook|marketplace( alert)?)\s*$/gim, "");
    lines = all.split(/\n| [·•|] /).map(function (s) { return s.trim(); }).filter(Boolean);
    var joined = lines.join(" \u00b7 "), many = /\b(\d+|several|more|lots of) (new )?(listings|items|results|matches)\b|\bnew (listings|results|matches)\b|\band \d+ (others|more)\b/i.test(joined);
    var PRICE = /\$\s?(\d{1,3}(?:,\d{3})+|\d+)/g, prices = joined.match(PRICE) || [];
    var place = (joined.match(/\b(?:in |near |from )?([A-Z][A-Za-z' ]+,? (?:QLD|NSW|VIC|SA|WA|TAS|NT|ACT|Queensland|New South Wales))\b/) || [])[1];
    if (place) place = place.replace(/^.*\b(in|near|from)\s+(?=[A-Z])/, "");   // "Corolla Ascent in Warwick, QLD" is Warwick
    var car = joined.match(/\b((?:19|20)\d\d)\s+([A-Z0-9][^$\n\u00b7:]{2,60})/);
    if (car && prices.length <= 2) {
      var name = (car[1] + " " + car[2]).replace(/\s+(for|in|near|is|was|just|listed|has|now|at|matches|-|–)\b.*$/i, "").replace(/[\s,.–-]+$/, "");
      m = prices[prices.length - 1 && /\b(now|down to|dropped to|to)\s*\$/i.test(joined) ? prices.length - 1 : 0];
      items.push({ title: name, price: m ? +m.replace(/[$,\s]/g, "") : 0, place: place ? place.trim() : "" });
      return { kind: many ? "many" : "one", items: items };
    }
    if (prices.length && !many) { m = joined.split(/\$/)[0].replace(/^.*?(listing|listed|match\w*|alert|search)\b[^:]*:?\s*/i, "").replace(/[\s·:,–-]+$/, ""); if (m.length > 3) return { kind: "one", items: [{ title: m, price: +prices[0].replace(/[$,\s]/g, ""), place: place || "" }] }; }
    /* a title and no price: still one item, so it can be a quiet "have a look" */
    var bare = !many && joined.match(/\b(?:new listing|just listed|listed)\b[^:]*:\s*([^\u00b7\n]{4,80})/i);
    if (bare) return { kind: "one", items: [{ title: bare[1].replace(/\s+(in|near)\s+[A-Z][A-Za-z' ]+,? (QLD|NSW|VIC|SA|WA|TAS|NT|ACT)\b.*$/, "").trim(), price: 0, place: place || "" }] };
    return { kind: many ? "many" : "none", items: [] };
  }
  root.FlipCall = { judge: judged, readAlert: readAlert, cash: cash };
  if (typeof module === "object" && module.exports) module.exports = root.FlipCall;
})(typeof window !== "undefined" ? window : this);
