/* Queensland vehicle registration duty, in one place for every page.
   Rates: https://www.qld.gov.au/transport/registration/fees/duty/rates (read 25 Dec 2026). Vehicles up to 4.5 tonnes, for each $100 or part
   of $100: hybrid or electric $2, 1 to 4 cylinders $3, 5 or 6 cylinders $3.50, 7 or more $4. Over $100,000 the rate is $2 higher, on the
   whole price. Caravans, trailers and boats pay no duty. */
(function (w) {
  "use strict";
  var EV = /\b(hybrid|h[ie]v|phev|electric|ev|tesla|prius|leaf|ioniq|polestar|byd|zoe|i3s?|taycan|e-?tron|mokka-e|outlander phev|e-?power)\b/i,
    MILD = /\b(mild hybrid|no hybrid|not hybrid|electric (windows?|start|brakes?|seats?|mirrors?|steering|winch|roof|sunroof))\b/gi,
    V8 = /\b(v-?8|v-?10|v-?12|8 ?cyl\w*|eight cylinder|xr8|hsv|clubsport|maloo|senator|gts-?r|boss|caprice|statesman|5\.0|5\.7|6\.0|6\.2|6\.4|6\.7|4\.9|ls[1-9]|ss-?v?|srt-?8|amg|raptor r|ram 1500|silverado|f-?[12]50|f-?truck|vdj\d*|lc200|land ?cruiser 200|200 series)\b/i,
    SIX = /\b(v-?6|[56] ?cyl\w*|six cylinder|five cylinder|straight six|inline six|sv6|xr6|barra|falcon|fairmont|fairlane|territory|commodore|calais|berlina|lumina|aurion|porsche|cayenne|kluger|prado|pajero|pathfinder|patrol|land ?cruiser|fj cruiser|murano|350z|370z|3\.[02-9]|4\.[02]|2\.7 ?v6)\b/i,
    // a size of 1.0 to 2.8 litres is a 4, whatever the model
    FOUR = /\b(4 ?cyl\w*|four cylinder|1\.\d|2\.[0-8])\b/i,
    BLOCK = /\b(253|302|308|350|351)\b/, OLD = /\b(holden|ford|chev\w*|monaro|torana|falcon|mustang|kingswood)\b/i,   // V8 sizes, only on the makes that had them (a Peugeot 308 is a 4)
    THREE = /\b(prado|d-?max|mu-?x|patrol|hilux|colorado|rodeo|navara)\b/i;
  function engine(text) {
    var t = String(text || "").replace(MILD, " ");
    if (EV.test(t)) return ["hybrid or electric", 2];
    if (V8.test(t) || (BLOCK.test(t) && OLD.test(t))) return ["V8", 4];
    if (/\bv-?6\b|\b[56] ?cyl/i.test(t)) return ["5 or 6 cylinders", 3.5];
    if (FOUR.test(t) || (THREE.test(t) && /\b3\.0\b/.test(t) && !/petrol/i.test(t))) return ["4 cylinders", 3];
    if (SIX.test(t) || (/\b(ranger|bt-?50|everest)\b/i.test(t) && /\b3\.2\b/.test(t))) return ["5 or 6 cylinders", 3.5];
    return ["", 3];
  }
  w.QDUTY = function (price, text, kind, per100) {
    price = +price > 0 ? +price : 0;
    var e = kind === "bike" ? ["motorbike", 3] : engine(text), rate = (per100 > 0 ? per100 : e[1]) + (price > 100000 ? 2 : 0);
    return { n: Math.ceil(price / 100 - 1e-9) * rate, rate: rate, engine: e[0],
      note: "$" + (rate % 1 ? rate.toFixed(2) : rate) + " per $100 in QLD, " + (kind === "bike" ? "for a motorbike" : !e[0] ? "if it's a 4 cylinder" : e[0] === "hybrid or electric" ? "for a hybrid or electric" : e[0] === "V8" ? "for a V8" : "for " + e[0]) };
  };
})(typeof window !== "undefined" ? window : globalThis);
