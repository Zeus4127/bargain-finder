/* Reads the words of an ad for trouble the price can't show: a car that is broken, two different prices, kilometres
   that look wrong, bits it needs to pass a roadworthy. It adds warnings and changes the advice. It never changes
   the fair price, the offer or the walk-away price the engine worked out. */
/* Some towns share a name with a caravan maker (Windsor, Kedron, Swan Creek), so a car listed there was read as a caravan.
   When that happens, read the ad again without the town and keep the answer only if a real car turns up. */
(function (root) {
  "use strict";
  var BF = root.BF, was = BF && BF.parse; if (!was || was.placefix) return;
  var TOWN = /(^|[\n\u00b7|,-]|\b(?:in|near|from|location:?)\s)[ \t]*(?:[A-Za-z'-]+ ){0,2}[A-Za-z'-]+,?[ \t]+(?:NSW|QLD|VIC|SA|WA|TAS|NT|ACT|Queensland|New South Wales)\b/gi;
  BF.parse = function (t) {
    var x = was.apply(this, arguments), s, y;
    if (x && x.cat === "caravan" && typeof t === "string" && (s = t.replace(TOWN, "$1")) !== t) {
      y = was.call(this, s);
      if (y && y.cat === "car" && y.make && y.model) { y.text = x.text; if (!y.loc && root.BF.placeOf) { var at = BF.placeOf(t); if (at && !at.guessed) y.loc = at.town; } return y; }
    }
    return x;
  };
  BF.parse.placefix = true;
})(typeof window !== "undefined" ? window : this);

(function (root) {
  "use strict";
  var DONE = /\b(replaced|rebuilt|re-?built|reconditioned|repaired|fixed|sorted|new|recent(ly)?|just had|has had|fitted|installed|done|upgraded)\b/i;
  var STILL = /\b(needs?|needing|require[sd]?|failed|failing|gone|went|stuffed|blown|seized|knock(s|ing)?|slip(s|ping)?|shot|cooked|faulty|dead|not|won'?t|doesn'?t|isn'?t|can'?t|never)\b/i;
  var BROKE = "(fail(s|ed|ing|ure)?|gone|going|went|stuffed|blown|blew|seized|slip(s|ping|ped)?|shot|cooked|faulty|fault|issues?|problems?|dead|died|buggered|rooted|knackered|stuck|needs? (a )?(replac|rebuil|re-build|repair|fix|work|attention|new|looking|recondition|recon)\\w*)";
  var BOX = "(gear ?box|transmission|trans|auto box)", ENG = "(engine|motor|head ?gasket|bottom end|big end|turbo|timing chain|cylinder head|cracked head)";
  var PUMP = "((injection|injector|fuel|high pressure|diesel) pump|injectors?|clutch|diff|transfer case)";
  function near(a, b, gap) { return new RegExp("\\b" + a + "\\b.{0," + gap + "}\\b" + b + "|\\b" + b + "\\b.{0," + gap + "}\\b" + a + "\\b", "i"); }
  /* [what it is, how to spot it, the sentence to show]; the first group stops a "bargain", the second only warns */
  var STOP = [
    ["gearbox", near(BOX, BROKE, 28), "The ad says the gearbox has a problem."],
    ["engine", near(ENG, BROKE, 28), "The ad says the engine has a problem."],
    ["engine", /\b(engine|motor)?\s*(knock(s|ing)|rod knock)\b|\bneeds? (a |another )?(new )?(engine|motor)\b/i, "The ad says the engine has a problem."],
    ["overheating", /\b(over ?-?heat(s|ed|ing)?|(get|gets|getting|got|run|runs|running) (a (bit|little) )?(too |very |really )?hot|(los|us|leak|drink)(es|ing) (coolant|water)|boil(s|ing|ed) over)\b/i, "The ad says it gets hot. That can be a hose or a whole engine."],
    ["not running", /\b(not (going|running|starting|driving|drivable|driveable)|(doesn'?t|does not|won'?t|will not|wont|doesnt) (start|run|go|drive|turn over|move)|non[- ]?(runner|running)|(it |car |ute |engine |motor |just )(stopped|quit) (going|running|working)|(stopped|quit) running|un-?driv(e)?able|do(e)?snt? (go|start|run|drive)|dos(e)?nt (go|start|run)|wo[n]t (go|start|run)|no (crank|start)|cranks? but|need(s)? (a )?(tow|trailer)|needs? (to be )?tow(ed|ing) away|tilt tray|broken? down)\b/i, "The ad says it doesn't run."],
    ["fuel system", near("((injection|injector|fuel|high pressure|diesel) pump|injectors?)", BROKE, 24), "The ad says the fuel system has failed."],
    ["driveline", near("(clutch|diffs?|transfer case)", "(fail(ed|ing)?|gone|going|slip(s|ping)?|shot|stuffed|needs? (a )?(replac|rebuil|new|doing)\\w*)", 20), "The ad says the clutch or driveline needs work."],
    ["gearbox", /\b(gear ?box|transmission|trans|auto|box|gears?)\b.{0,20}\b(whin(es|ing)|crunch(es|y|ing)|grind(s|ing)|jumps?|clunk(s|ing|y)?|flar(es|ing)|shudder(s|ing)?|noisy)\b|\b(jump|drop|pop)(s|ping|ing|ped)? (out|outa|outta) (of )?(gear|[1-6](st|nd|rd|th)|first|second|third|fourth|fifth|reverse)|\b(no|lost|won'?t (go in|select|engage)) (reverse|drive|gears?|[1-6](st|nd|rd|th) gear)\b/i, "The ad says the gearbox has a problem."],
    ["engine", /\b(turbo|engine|motor) (has )?(let go|gave up|carked it|spat)|\b(engine|motor) (won'?t|wont|doesn'?t) rev\b|\b(spun|run) a bearing\b|\b(blows?|blowing) (white|blue|black|heaps of|a (lot|bit) of) ?(white |blue |black )?smoke\b|\b(low|no) compression\b|\b(drop(ped|s)|down|missing|misfir\w+) (on )?(a|one|1) cylinder\b/i, "The ad says the engine has a problem."],
    ["overheating", /\btemp(erature)?( gauge| needle)? (climbs?|goes up|creeps?|rises?|shoots?)|\b(coolant|water) (goes missing|disappears|keeps (dropping|going))\b/i, "The ad says it gets hot. That can be a hose or a whole engine."],
    ["driveline", /\bneeds? (a )?(new )?(clutch|diff)\b/i, "The ad says the clutch or driveline needs work."],
    ["engine", /\b(burnt|bent|dropped) (a |an )?(valve|valves|piston)|\bvalves? (are |is )?(likely |probably )?bent|\btiming (belt|chain) (snapped|broke|let go|jumped)|\bon (3|three|5|five|7|seven) cylinders|\bcompression (test )?(came back |is |was )?(poor|bad|low|down)|\b(has|have|it'?s|is) let go$|\bhas (a )?(bad |slight |bottom end )?(knock|tick knock)\b|\b(runs?|running) (really |very )?rough\b|\bon borrowed time\b|\b(then|and) dies\b/i, "The ad says the engine has a problem."],
    ["gearbox", /\bno reverse\b|\breverse(?: gear)? (?:is |has )?(?:gone|stuffed|not work\w*|doesn'?t work|won'?t)\b|\bslips? (going |when |in|into|out)|\bstuck in (gear|[1-6]|first|second|third|limp)/i, "The ad says the gearbox has a problem."],
    ["driveline", /\bclutch (has had it|is stuffed|had it|to the floor)|\bpedal goes to the floor/i, "The ad says the clutch or driveline needs work."],
    ["not running", /\bw(o|i)n'?t (fire( up)?|crank|restart|idle|start)|\bwont (fire|restart|idle|crank)|\bwas (going|running) when (parked|last)/i, "The ad says it doesn't run."],
    ["not running", /\b(stopped driving|died (last|on|in|the|yesterday|while|when|at)|won'?t (stay running|rev)|can(?:'?t| ?not) be driven|(has|have|needs?|must|got) (to )?(be )?towed|tow away only|no longer (runs|drives|starts|goes))\b/i, "The ad says it doesn't run."],
    ["gearbox", /\bno (drive|gears)\b(?! ?(train|line|shaft|way|noise|issues?|problems?|crunch\w*|grind\w*|slip\w*|belt|by|in))/i, "The ad says the gearbox has a problem."],
    ["engine", /\b(engine|motor) (has|have|had) had it\b|\bwater in (the )?(oil|sump)|\bmilky oil|\bneeds? (a |new |another )*head ?gasket|\b(big|bottom) end (knock\w*|noise|gone)|\bmisfir(es?|ing)\b|\bthr(ew|own) a (con ?)?rod\b/i, "The ad says the engine has a problem."],
    ["overheating", /\b(drinks|drinking) (water|coolant)\b/i, "The ad says it gets hot. That can be a hose or a whole engine."],
    ["parts", /\bsuit (a )?(wreck(er|ers|ing)|parts)\b/i, "It's being sold for parts or as a project."],
    ["parts", /\b((good|sold|selling|suit|ideal|perfect|great|only) (for|as) (a )?(project or )?(spare )?parts|for (spare )?parts|wreck(in|ing)\b|parts (car|ute|only|vehicle)|(for|or) wreck(ing|er|ers)?|project or spare parts|as parts)\b/i, "It's being sold for parts or as a project."]
  ];
  var WARN = [
    ["light", /\b(check engine|engine|error|warning|abs|airbag|dpf|fault|dash)\s*(error )?(lights?|lites?|codes?)\b(?! ?bar)|\blights? (is |are |just |has |have )?(on|come|came|coming) (on |up )?(the |my )?dash|\blimp mode\b|\b(engine|warning|fault|epc|oil|dpf|abs|airbag|check engine) (light|message|warning)\b.{0,30}\b(on|comes? (on|up)|flicker\w*|flash\w*|dash|recently)\b|\b(dash|cluster)\b.{0,24}\b(fault|warning|error)\b|\b(throwing|showing|has) (a |an )?(fault |error )?(code|fault|error)\b/i, "A warning light or fault is mentioned. Have it scanned before you pay."],
    ["aircon", /\b(air ?-?con(ditioning|ditioner|dition)?|a\/?c|ac)\b.{0,24}\b(not|doesn'?t|does not|isn'?t|no longer|needs?|broken|faulty|dead|shot|warm|stopped|dosent|doesnt|died)\b|\bno (cold air|air ?-?con|a\/?c|ac)\b|\b(air ?-?con|a\/?c|ac) (compressor|pump|condenser)\b.{0,14}\b(shot|gone|seized|dead|stuffed|leak\w*)|\b(do(e)?snt?|dosent|not) blow(ing)? cold\b|\b(air ?-?con|air ?con\w*|climate control|a\/?c)\b.{0,40}\b(dont|don'?t|hot|warm air|gave up|given up|regas|re-gas)\b|\bblows (warm|hot)( air)?\b/i, "The aircon isn't working. Get a quote before you offer."],
    ["bits", /\b(needs?|requires?|will need|needing|wants?)\b[^.\n]{0,24}\b(tyres?|tires?|windscreen|wind ?shield|brakes?|brake pads|rotors?|ball joints?|bushes|struts?|shocks?|battery|exhaust|radiator|cv|steering rack)\b|\b(windscreen|wind ?shield|tyres?|brakes?|shocks?|struts?|battery)\b.{0,24}\b(cracked|crack|chipped|flat|bald|perished|stuffed|worn|shot|needs? (a )?(replac\w*|doing|new)|dead)\b|\b(cracked|bald|perished) (windscreen|tyres?)\b|\b(brakes?|discs?|rotors?|pads?|battery|tyres?|shocks?)\b.{0,30}\b(warped|down to the metal|won'?t hold|wont hold|nearly bald|had it|will need|need\w* replac\w*)/i, "It needs parts before it can pass a roadworthy. Take that off your offer."],
    ["leak", /\b(oil|coolant|water|diesel|fuel|power steering|sump|diff)\b.{0,14}\b(leak(s|ing)?|weep(s|ing)?|drip(s|ping)?)\b|\b(drips?|dripping|weeps?|weeping|pissing|pushing|dumping) (a (fair )?bit of )?(oil|coolant|water|diesel|fuel)|\b(rear main|rocker cover|seal|gasket)\b.{0,16}\bleak(s|ing)?\b|\b(there is|theres|there'?s|has|leaves) a (small |bit of a )?(drip|puddle|leak)\b|\bslow drip\b|\bleak(s|ing) (oil|coolant|water|diesel|fuel)\b/i, "The ad mentions a leak. Look underneath after a drive."]
  ];
  var NO = /\b(no|never|not|without|zero|nil|doesn'?t|does not|hasn'?t|has not|isn'?t|free of|nor)\b[^,;]{0,22}$/i;
  function clauses(t) { return String(t || "").split(/[.!?;\n•*]+|,(?!\d)| - | \+ |\bbut\b|\bhowever\b/i).map(function (s) { return s.trim(); }).filter(Boolean); }
  var AFTER = /\b(fixed|swapped( out)?|sorted|repaired|replaced|hasn'?t come back|perfect (ever )?since|cleared|turned out to be|all good now|no issues since)\b/i;
  function said(re, t, kind) {
    return clauses(t).filter(function (c, i, all) {
      c = c.replace(/\b(wiper|window|starter|trim|electric|outboard|fan|sunroof) motor/ig, "$1 unit"); var m = c.match(re); if (!m) return false;
      var pre = c.slice(0, m.index);
      if (/light/.test(kind) && AFTER.test(c + " " + (all[i + 1] || "") + " " + (all[i + 2] || ""))) return false;
      if (/recall|\bnever\b.*\b(overheat|limp)/i.test(c) || /aircon/.test(kind) && /\b(freezing|ice cold|icy|blows cold|works)\b/i.test(c) && !/\b(not|doesn'?t|dosent|doesnt)\b/i.test(c)) return false;
      if (NO.test(pre)) return false;                                   /* "no gearbox issues" */
      if (/\b(no|never|without|zero|nil|not had any|doesn'?t|does not)\b/i.test(m[0]) && !/not running|aircon/.test(kind) && !/\bno (reverse|crank|start|compression|drive|gears)\b|\b(no longer|not (going|running|working|changing|engag))/i.test(m[0])) return false;
      if (/light/.test(kind)) return true;
      if (DONE.test(c) && !/\bneeds?\b|\brequires?\b/i.test(c) && !(/\bfail(ed|ure)|\bhad had it\b|\b(?:has|have) had it\b|\bgone\b|\bblown?\b|\bseized\b|\bstuffed\b|\bnot (going|running)|\bwon'?t\b/i.test(c) && !/\b(replaced|rebuilt|repaired|fixed|sorted|reconditioned)\b/i.test(c))) return false;   /* "gearbox rebuilt", "new clutch" */
      return true;
    })[0];
  }
  /* Everyday words that sound like a fault but aren't: "won't last long", "you won't go wrong", "needs a tow ball", "no reverse camera".
     Each one is only skipped with the words that make it harmless, so "won't go" and "needs a tow" still count. */
  var WONT = "(?:won'?t|will not|doesn'?t|does not|dosen'?t|not going to|not gonna)";
  var FINE = [
    /\bnot (?:going to|gonna) (?!(?:start|run|go|drive|move|turn over|crank|fire|make it|pass)\b)[a-z]+\b/gi,
    /\bnot going (?:cheap|cheaply|anywhere|for (?:less|under|any less)|any (?:lower|cheaper)|lower|below|under|overseas|back|away|out)\b/gi,
    new RegExp("\\b" + WONT + " (?:go|move|drop|budge) (?:far )?(?:wrong|(?:any |much )?(?:lower|less|cheaper|further|farther)|below|beneath|under|down|unnoticed|unloved|to waste|cheap|for (?:less|under|any less|cheap)|through (?:any )?(?:oil|coolant|water|fuel|tyres)|out (?:much|often|a lot|in)|far (?:from|on)|on (?:the )?price|on (?:gumtree|carsales|marketplace)|past \\$|off[- ]?road|near)", "gi"),
    new RegExp("\\b" + WONT + " (?:run|drive|start|go|move) (?:out\\b|(?:too |very |really |at all )?(?:hot|rough|rich|lean)\\b|like (?:an?|its?|most|other)\\b|(?:it |her |him )?(?:much|often|enough|a lot|far|as (?:much|often)|every ?day|these days)\\b|(?:a|any) (?:better|nicer|cleaner|bidding|arguments?|fights?|war|tune)\\b|any (?:arguments?|better|fights?)\\b|(?:it|her|him|this) (?:and|without)\\b)", "gi"),
    /\bnot (?:driving|running|starting) (?:(?:it|her|him|this|them|the car|the ute) ?(?:as|any ?more|enough|much|often|these|to|every|now|around|because|since|so|anywhere)?\b|much\b|enough\b|far\b|often\b|as (?:much|often|far)\b|around\b|to work\b|(?:a|any) (?:tune|chip|war|bidding|fight|business)\b|(?:big|large|cheap|stock|standard|oversized?|aftermarket) [a-z]+|low on\b|late\b|costs?\b|boards?\b)/gi,
    /\b(?:i'?m|i am|we'?re|we are|he'?s|she'?s|they'?re|mum(?:'?s| is)?|dad(?:'?s| is)?|nan(?:'?s| is)?|pop(?:'?s| is)?|wife(?:'?s| is)?|husband(?:'?s| is)?|son(?:'?s| is)?|daughter(?:'?s| is)?|grand(?:pa|ma|father|mother|dad|mum)(?:'?s| is)?|father(?:'?s| is)?|mother(?:'?s| is)?|owner(?:'?s| is)?|partner(?:'?s| is)?) (?:is )?(?:no longer|not) (?:driving|going)\b/gi,
    /\bneeds? (?:a |an |the |new |better )*tow(?:ing)?[- ]?(?:ball|bar|hitch|vehicle|car|ute|wagon|pack|kit|mirrors?|rig|wiring|plug|tongue|package|capacity|rating|4wd)s?\b/gi,
    /\b(?:i|we|they|family|don'?t|do not|didn'?t|doesn'?t|never|no longer)(?: (?:now|just|really|only|also|all))* need(?:s|ed)? (?:a |the )?(?:new |bigger |box |car |boat |horse )*(?:trailer|tow)\b(?! truck)/gi,
    /\bneeds? (?:a |the )?(?:new |bigger |box |boat |horse )*trailer (?:for (?:the|our|my|a) |plug|wiring|instead|more)/gi,
    /\bno reverse (?:camera|cam|sensors?|parking|park|beep\w*|alarm|lights?|monitor|screen|assist|warning)\b/gi,
    /\breverse (?:camera|cam|sensors?|parking|beep\w*|alarm|lights?|monitor)\b/gi,
    /\b(?:heater|heating|heated seats?|seats?|seat warmers?|seat heaters?|cabin|interior|leather|dash|steering wheel|cook ?top|stove|oven|shower|water|bbq|coffee|demister|sun|summer|weather)\b[^.,;\n]{0,12}\b(?:gets?|getting|got|runs?) (?:(?:a (?:bit|little)|too|very|really|nice and|super|so) )*hot\b/gi,
    /\b(?:not|never|isn'?t|wasn'?t|hasn'?t|nothing)(?: been| ever)* (?:seized|blown|stuffed|cooked|faulty|dead|shot|broken|buggered|rooted|knackered|stuck|slipping|knocking|overheating|leaking)\b(?: down)?/gi,
    /\b(?:never|not|hasn'?t|has not|haven'?t|didn'?t|doesn'?t|does not|don'?t|won'?t|no)(?: once| ever| had| any| been| has| have)* (?:over ?-?heat(?:s|ed|ing)?|br(?:oke|oken|eak|eaks|eaking) ?-?downs?|been towed)\b/gi,
    /\b(?:never|doesn'?t|does not|didn'?t|hasn'?t) (?:ever |once )?(?:get|gets|got|gotten|run|ran) (?:too |very |really )?hot\b/gi,
    /\bnot (?:being )?(?:sold|selling|for sale) (?:for|as) (?:spare )?parts\b|\bnot for (?:parts|wreck\w+)\b|\bnot a (?:parts|wrecked?) (?:car|ute)\b/gi,
    /\b(?:has |have |it'?s |just |only )?(?:gone|done) (?:for |to |over |past |only |just |about |nearly |around |close to |a |an |another |well over )*(?:the distance\b|everywhere\b|well\b|strong\b|forever\b|\d[\d,.]* ?(?:k|kms?|thousand|klms?|kilomet\w+|years?)?\b)/gi,
    /\b(?:engine|motor|fault|warning|check engine|dash)(?: warning| fault)? (?:light|message)s? (?:has |have |had )?(?:never|not|isn'?t|aren'?t)\b[^.,;\n]{0,20}/gi,
    /\b(?:who|he|she|they|i|we|nan|nanna|pop|mum|dad|wife|husband|grand\w+|father|mother|owner|neighbou?r|aunt\w*|uncle|lady|man|gentleman)(?: (?:can|is|now|just|really))* (?:no longer|doesn'?t|does not|can'?t|cannot|not) (?:drives?|driving|goes|runs?)\b/gi,
    /\b(?:on|with|by|via|our|my) (?:a |the |our |my )?tilt tray\b/gi,
    /\bno (?:signs?|hint|history|trace) of (?:any )?over ?-?heating\b|\b(?:no|any) blown (?:globes?|bulbs?|fuses?|speakers?|lights?)\b|\bblown (?:globes?|bulbs?|fuses?|speakers?)\b/gi,
    /\bfault codes? (?:checked|scanned|cleared|none)\b|\bno (?:fault |error )?codes?\b/gi,
    /\b(?:i|we|he|she|they|wife|husband|mum|dad|nan|pop|owner|father|mother|son|daughter|partner)(?: (?:has|have|just|recently|only|since))* (?:stopped|quit) (?:driving|running)\b|\bno drive[- ]?(?:bys?|belts?|train|line|shafts?|way)\b/gi,
    /\b(?:no|nothing|not any) (?:is )?broken(?: (?:bits|parts|plastics?|trims?|clips|glass|bones|promises))?\b/gi,
    /\bfog ?lights?\b|\bdash(?:board)? lights? (?:all |both )?work\w*\b/gi
  ];
  function plainly(t) { t = String(t || "").replace(/[\u2018\u2019]/g, "'"); FINE.forEach(function (re) { t = t.replace(re, " fine "); }); return t; }
  function cash(s) { return +s.replace(/[$,\s]/g, ""); }
  function read(x) {
    var t = String((x && x.text) || "").replace(/[’‘]/g, "'"), out = [], got = {};
    var ad = t; if (root.BF && root.BF.calm) t = ad = root.BF.calm(t); t = plainly(t);   /* "engine faultless", "gearbox problems, now fixed" */
    if (!t || (x.cat && !/^(car|bike|boat|caravan|other|moto)$/.test(x.cat))) return out;
    var lines = t.split("\n"), body = ad.split("\n").slice(1).join("\n");
    if (x.cat === "car" || x.cat === "bike" || x.cat === "moto" || x.year) {
      STOP.forEach(function (r) { if (!got.stop && !got[r[0]] && said(r[1], t, r[0])) { got[r[0]] = got.stop = 1; out.push({ level: "stop", key: r[0], msg: r[2] }); } });
      WARN.forEach(function (r) { if (!got[r[0]] && said(r[1], t, r[0])) { got[r[0]] = 1; out.push({ level: "warn", key: r[0], msg: r[2] }); } });
    }
    var ask = x.price || x.ask || 0;
    if (x.year) {
      clauses(body).some(function (c) {
        var m = c.match(/\$\s?(\d{1,3}(,\d{3})+|\d{3,6}|\d{1,3}(\.\d)?\s?k)\b/i), w = c.match(/\b(asking|want(ing)?|full price is|price is|priced at|make it|selling (it )?for|firm at|will take|let (it|her) go for|looking for( around)?|around)\s*\$?\s?(\d{1,3}(,\d{3})+|\d{4,6}|\d{1,3}(\.\d)?\s?(k|grand))\b/i); if (w) m = [w[0], w[6]], m.index = w.index; if (!m) return false;
        var n = cash(m[1].replace(/\s?(k|grand)$/i, "")) * (/(k|grand)$/i.test(m[1]) ? 1000 : 1), pre = c.slice(0, m.index), all = c;
        if (n < 300 || Math.abs(n - ask) / ask < 0.04 || !w && ask > 100 && (n < ask * 0.4 || n > ask * 2.5) || w && n < 500) return false;
        if (/\b(from|was|spent|worth|paid|cost|valued?|new|receipts?|over|bill|quote|quoted|extra|bond|install\w*|deposit|week|won'?t take|wont take|offers? of|below|under|less than|lower than|shop wants|mechanic|wants|insured|retail|up to|rego)\b/i.test(pre) || /\b(worth|spent|of (work|parts|receipts|extras|mods)|per week|deposit|extra|for the (canopy|tyres|wheels))\b/i.test(all.slice(m.index))) return false;
        out.push({ level: "warn", key: "twoprices", msg: "The ad shows two prices, $" + ask.toLocaleString("en-AU") + " and $" + n.toLocaleString("en-AU") + ". Ask which one is right." }); return true;
      });
    }
    if (x.cat === "car" && x.year && x.km) {
      var age = new Date().getFullYear() - x.year, few = /\b(does have|has|got|done) (a |quite a )?(few|fair few|lot of|lots of|high) k('?s|ms?|ilomet)/i.test(t);
      var big = t.match(/\b(real )?(k(ms|'?s)?|done|has)\b.{0,24}\b(just under |over |nearly |about |around )(\d{3}) ?(thousand|thou|k)\b/i), ck = t.replace(/^[^\n]*\n/, "").match(/\b(\d{3})[x*]{3}\b/i) || t.match(/\b(\d{3}),?\d{3}\s?(k(m|ms|s|lm|lms)?)?\s*(on the clock|on it|showing)\b/i), said2 = big ? +big[5] * 1000 : ck ? +ck[1] * 1000 : 0;
      if (said2 && said2 > x.km * 1.3) { out.push({ level: "warn", key: "km", msg: "The ad says two different kilometres. Ask for a photo of the dash and the service book." }); return out; }
      if ((age >= 8 && x.km / age < 3500) || few && x.km / Math.max(age, 1) < 9000) out.push({ level: "warn", key: "km", msg: Math.round(x.km).toLocaleString("en-AU") + " km looks too low for a " + x.year + ". Ask for a photo of the dash and the service book." });
    }
    return out;
  }
  function install() {
    var BF = root.BF, FP = root.FP;
    if (BF && BF.value && !BF.value.adcheck) {
      var was = BF.value;
      BF.value = function (x) {
        var v = was.apply(this, arguments), f = v && x ? read(x) : [];
        if (!f.length) return v;
        var stop = f.filter(function (q) { return q.level === "stop"; })[0];
        v.why = f.map(function (q) { return ["warn", q.msg]; }).concat(v.why || []);
        v.trouble = f;
        if (stop && v.fair && !v.hold && !(v.why || []).some(function (w) { return w[0] === "bad"; }) && !/^ADD THE PRICE/i.test(v.verdict || "")) {
          v.verdict = "REPAIRS FIRST"; v.cls = "wr"; v.broken = stop.key;
          v.advice = stop.msg + " The fair price is for one that runs. Get a repair quote before you offer anything.";
        }
        return v;
      };
      BF.value.adcheck = true;
    }
    if (BF && BF.parse && !BF.parse.adcheck) {   /* the engine's own broken-car words trip on the same phrases: "never broken down", "motor has gone 170,000 km" */
      var ps = BF.parse;
      BF.parse = function (t) {
        var x = ps.apply(this, arguments), easy, y;
        if (x && x.flags && x.flags.broken && typeof t === "string" && (easy = plainly(t)) !== t.replace(/[\u2018\u2019]/g, "'")) {
          y = ps.apply(this, [easy].concat([].slice.call(arguments, 1)));
          if (y && y.flags && !y.flags.broken) x.flags.broken = false;
        }
        return x;
      };
      for (var pk in ps) BF.parse[pk] = ps[pk];
      BF.parse.adcheck = true;
    }
    if (BF && BF.flip && !BF.flip.adcheck) {
      var fl = BF.flip;
      BF.flip = function (x, v) {
        var f = fl.apply(this, arguments);
        if (f && v && v.broken) { f.verdict = "keep"; f.head = "Get a repair quote before you flip this one"; f.line = "The profit below is before the repair, so take the quote off it."; }
        if (f && f.kind) BF.lastFlip = { x: x, f: f, v: v };
        return f;
      };
      BF.flip.adcheck = true;
    }
    if (FP && FP.redFlags && !FP.redFlags.adcheck) {
      var rf = FP.redFlags;
      FP.redFlags = function (x) {
        var a = rf.apply(this, arguments) || [], f = x ? read(x) : [];
        return f.map(function (q) { return { level: "warn", key: "ad-" + q.key, msg: q.msg }; }).concat(a);
      };
      FP.redFlags.adcheck = true;
    }
  }
  root.AdCheck = { read: read, install: install };
  install();
})(typeof window !== "undefined" ? window : this);

/* Things the guide prices as something else, found by checking it against 916 real auction sales (25 Dec 2026). A 2017 GTSR came out as an
   ordinary Commodore ($20,900, sold for $105,750) and a $2,040 kids' quad as a $6,900 bargain. A wrong price is worse than none, so these ask for more. */
(function (root) {
  "use strict";
  var BF = root.BF; if (!BF || !BF.value || BF.value.guard) return;
  var RULE = [
    [/\b(isuzu (n[a-z]r|f[a-z]{2}|cx?[a-z]{1,2})\w*|isuzu\b.*\b(tipper|tilt ?tray|truck|pantech)|hino|fuso|canter|fighter)\b/i, "Trucks are priced on their body, load and hours, so I can't price one from the ad. Search for the same truck on a truck sales site."],
    [/\bf-?(250|350)\b|\bram (2500|3500)\b/i, "Big American utes sell for far more or less depending on the model and conversion, so I can't price one from the ad."],
    [/\b(gts-?r|w1|maloo|clubsport|walkinshaw|srt-?8?|trackhawk|tmr ?380)\b|\b(ve|vf|vz|vy) (gts|senator)\b|\b911\b.*\b(turbo|gt[23])\b/i, "This is a special version, and they sell for far more than the ordinary one. I can't price it from the ad, so compare it with sold ones.", 0, 1],
    [/\bland ?rover defender (90|110|130)?\b/i, "Old Defenders sell for far more than most cars their age, so I can't price one from the ad.", 2016],
    [/\b(outlaw|raptor|phoenix|ltz?|trx|kfx|scrambler|quadsport)\s?-?(50|70|90|110|125)r?\b/i, "Kids' quads aren't in the price guide, so I can't price one from the ad."],
    [/\bcrf ?(230|250) ?f\b/i, "That trail bike isn't in the price guide yet, so I can't price it from the ad."]
  ];
  var was = BF.value;
  BF.value = function (x) {
    var v = was.apply(this, arguments), t = x ? [x.title, String(x.text || "").split("\n")[0], x.make, x.model].join(" ") : "", q;
    if (!v || !v.fair) return v;
    if (x.moto && x.moto.kind === "quad" && !RULE[4][0].test(t)) { v.conf = "low"; v.confWhy = "working quads vary a lot"; (v.why = v.why || []).unshift(["warn", "Quads are hard to price. Real ones sold at auction this year for anywhere from a third of this kind of price to one and a half times it, so go by the hours and condition."]); }   // 17 running farm quads, 25 Dec 2026
    if ((v.sales && v.sales.n >= 3 && x.classic) || !(q = RULE.filter(function (r) { return r[0].test(t) && !(r[2] && x.year > r[2]) && !(r[3] && x.make === "HSV" && !/gts-?r|\bw1\b|walkinshaw/i.test(t)); })[0])) return v;
    v.fair = v.offer = v.walk = v.diff = v.conf = null; v.confWhy = ""; v.score = -99; v.verdict = "NEED MORE INFO"; v.cls = "ok"; v.guard = 1; delete v.broken;
    v.why = [["warn", q[1]]].concat((v.why || []).filter(function (w) { return w[0] !== "good" && !/new today|under the usual|over the usual/i.test(w[1]); }));
    v.advice = "I need a bit more detail before I can say if it's worth buying.";
    return v;
  };
  for (var k in was) BF.value[k] = was[k];
  BF.value.guard = true;
})(typeof window !== "undefined" ? window : this);
