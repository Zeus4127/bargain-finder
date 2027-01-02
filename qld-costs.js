/* Thin compatibility wrapper for QLD_COSTS (delegates to au-costs.js when loaded).
   Official Queensland statutory rates read 2026-12-30; interstate rule read 2027-01-02. */
(function (root) {
  "use strict";
  if (root.QLD_COSTS) return;
  if (root.AU_COSTS) {
    root.QLD_COSTS = {
      DATE_READ_ISO: root.AU_COSTS.QLD_DATE_READ_ISO,
      DATE_READ_LABEL: root.AU_COSTS.QLD_DATE_READ_LABEL,
      MAX_AMOUNT: root.AU_COSTS.MAX_AMOUNT,
      SOURCES: root.AU_COSTS.QLD_SOURCES,
      ENGINES: root.AU_COSTS.ENGINES,
      REG_STATUSES: root.AU_COSTS.REG_STATUSES,
      KINDS: root.AU_COSTS.KINDS,
      getAgeStatus: function (now) { return root.AU_COSTS.getAgeStatus("QLD", now); },
      validateAmount: root.AU_COSTS.validateAmount,
      cleanAmount: root.AU_COSTS.cleanAmount,
      formatMoney: root.AU_COSTS.formatMoney,
      calcDuty: root.AU_COSTS.calcQldDuty,
      calculate: root.AU_COSTS.calculateQld
    };
  }
})(typeof window !== "undefined" ? window : globalThis);
