/* Thin compatibility wrapper delegating to QLD_COSTS (official QLD statutory rates only). */
(function (root) {
  "use strict";
  root.QDUTY = function (price, optsOrText) {
    if (!root.QLD_COSTS) return { valid: false, amount: null, rate: null, exempt: false };
    var opts = typeof optsOrText === "object" && optsOrText ? optsOrText : {};
    return root.QLD_COSTS.calcDuty({
      kind: opts.kind || "car",
      regStatus: opts.regStatus || "registered",
      engine: opts.engine || "cyl14",
      purchasePrice: price,
      dutiableOverride: opts.dutiableOverride || ""
    });
  };
})(typeof window !== "undefined" ? window : globalThis);
