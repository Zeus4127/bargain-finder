/* Caravans as a web page. In a browser this puts the paste box, the answer and a plain explanation at the top and the
   site's own menu above them. Inside the Android app or an installed copy it does nothing, and the app screens stay as they are.
   It only presses the page's existing buttons: every price comes from the caravan checker already on the page. */
(function () {
  "use strict";
  var app = document.getElementById("app"), inApp = !/^https?:$/.test(location.protocol) || /androidplatform/.test(location.hostname) || navigator.standalone || matchMedia("(display-mode: standalone)").matches;
  if (!app || inApp) return;
  var $ = function (i) { return document.getElementById(i); }, B = document.body;
  B.classList.add("cw"); document.title = "Caravans: is it worth the money? | Bargain Finder";
  var SAMPLE = "2018 Jayco Starcraft 21ft caravan\n$36,500\nBrisbane, QLD\nEnsuite, aircon, full service history";
  var ZONES = [.9, 1.05];   // the caravan checker calls 10% under a deal and more than 5% over a bit high
  var PAGES = [["index.html", "Check a price"], ["guides.html", "Price guides"], ["flip-pro.html", "Flip Pro"], ["deals.html", "Deals board"], ["tools.html", "Profit tools"], ["caravan.html", "Caravans"], ["how.html", "How we price it"], ["questions.html", "Questions"], ["get-app.html", "Get the app"]];

  /* the site menu */
  var bar = document.createElement("header"); bar.className = "cw-bar";
  bar.innerHTML = '<a class="cw-brand" href="index.html">Bargain <em>Finder</em></a><button type="button" class="cw-menu" aria-expanded="false" aria-controls="cwNav">Menu</button><nav id="cwNav" aria-label="Pages">' +
    PAGES.map(function (p, i) { return '<a href="' + p[0] + '"' + (p[0] === "caravan.html" ? ' aria-current="page"' : "") + (i === 0 || i === 8 ? ' class="ph"' : "") + ">" + p[1] + "</a>"; }).join("") + '</nav><a class="cw-cta" href="index.html">Check a price</a>';
  B.insertBefore(bar, B.firstChild);
  var mb = bar.querySelector(".cw-menu"); mb.onclick = function () { var o = bar.classList.toggle("open"); mb.setAttribute("aria-expanded", o); mb.textContent = o ? "Close" : "Menu"; };

  /* first screen: what this is, the paste box, and a van on its price line */
  var top = document.createElement("div"); top.className = "cw-top";
  top.innerHTML = '<div class="cw-hw"><h1>Found a caravan? <em>See what it\'s worth.</em></h1><p>Paste the ad to get a fair price, what to offer and what to check before you pay.</p></div>' +
    '<div id="cwLine"></div>' +
    '<form class="cw-paste" id="cwForm"><label for="cwText">Paste the caravan ad here</label><textarea id="cwText" rows="4" placeholder="Brand, year, length in feet, price and where it is"></textarea>' +
    '<div class="cw-go"><button class="btn" type="submit">Check this van</button><button class="link" type="button" id="cwTry">Try a sample ad</button></div><p class="cw-free">Free. No account. Nothing you paste is uploaded.</p></form>';
  app.insertBefore(top, app.firstChild);
  var line = window.PriceLine && PriceLine.mount($("cwLine"), { scene: "van", ask: 36500, fair: 45600, offer: 0, word: "Great deal", sample: true, zones: ZONES });

  /* the answer opens in the page, straight under the paste box */
  var sheet = $("aCheck"), slot = document.createElement("div"); slot.className = "cw-answer"; slot.id = "cwAnswer"; app.insertBefore(slot, top.nextSibling); slot.appendChild(sheet);
  sheet.querySelector("h2").textContent = "Your answer";
  slot.insertBefore($("aReadMsg"), sheet); $("aReadMsg").setAttribute("role", "status");
  var steps = document.createElement("div"); steps.className = "cw-steps";
  steps.innerHTML = "<h2>How it works</h2><ol><li><b>Paste the ad</b>From Marketplace, Gumtree or Caravancamping Sales. It needs the year, length and price.</li><li><b>See the fair price</b>Worked out from the brand, model, age, length and condition, with an opening offer and a walk-away price.</li><li><b>Save it and compare</b>Keep the good ones, message the sellers, then take the inspection checklist with you.</li></ol>";
  app.insertBefore(steps, slot.nextSibling);

  /* the four parts of the page, named for what is in them */
  var tabs = app.querySelector(".tabs2"), names = { today: "Your van hunt", guide: "Buying guide", plan: "Budget and inspection", tracker: "Saved vans" };
  app.insertBefore(tabs, app.querySelector(":scope > .wrap")); tabs.setAttribute("aria-label", "Parts of this page");
  [].forEach.call(tabs.children, function (b) { [].forEach.call(b.childNodes, function (n) { if (n.nodeType === 3 && n.nodeValue.trim()) n.nodeValue = names[b.dataset.ago]; }); });

  function num(s) { return +String(s || "").replace(/[^0-9.]/g, "") || 0; }
  function check(text) {
    if (!text.trim()) { $("aReadMsg").textContent = "Paste an ad first. It needs the year, length and price."; sheet.hidden = true; $("cwText").focus(); return; }
    if (sheet.hidden) $("aFab").click();
    $("aPaste").value = text; $("aRead").click();
    var bad = /^Found: nothing/.test($("aReadMsg").textContent);
    if (bad) $("aReadMsg").textContent = "Couldn't read a caravan in that. Add the year, length and price, or type them in below.";
    show(text); slot.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function show(text) {
    if (!line) return; var r = $("aRes"); if (r.hidden) return;
    var n = r.querySelectorAll(".num b"), w = (r.querySelector(".verdict") || {}).textContent || "", ask = num($("aAskP").value), fair = num(n[0] && n[0].textContent), offer = num(n[2] && n[2].textContent);
    if (!fair || !ask) return;
    line.show({ scene: "van", ask: ask, fair: fair, offer: offer === ask ? 0 : offer, word: w.charAt(0) + w.slice(1).toLowerCase(), sample: text === SAMPLE, zones: ZONES }, true);
  }
  new MutationObserver(function () { show($("cwText").value); }).observe($("aRes"), { childList: true });   // typing in the details re-prices it
  $("cwForm").addEventListener("submit", function (e) { e.preventDefault(); check($("cwText").value); });
  $("cwTry").onclick = function () { $("cwText").value = SAMPLE; check(SAMPLE); };

  /* the tour is for the app: here it only opens when asked for */
  var tour = $("aTour"); if (!tour.hidden) $("aTourSkip").click();

  var f = document.createElement("footer"); f.className = "cw-foot";
  f.innerHTML = '<div><b>Bargain <em>Finder</em></b><p>Buying a car, ute, boat or bike instead?</p><a class="btn" href="index.html">Check a price</a></div><p class="cw-links"><a href="how.html">How we price it</a><a href="questions.html">Questions</a><a href="privacy.html">Privacy</a><a href="credits.html">Photo credits</a><a href="get-app.html">Get the app</a><a href="app.html">Open the checker app</a></p>';
  app.appendChild(f);
})();
