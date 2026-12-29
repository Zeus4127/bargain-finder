/* Official Queensland statutory vehicle costs (qld-costs.js).
   Read from official qld.gov.au pages on 2026-12-30.
   Covers ONLY item kinds and fees confirmed on official qld.gov.au pages.
   Refuses blank, negative, and invalid numbers with plain messages.
   Anything not settled on the official page shows no figure. */
(function (root) {
  "use strict";

  var DATE_READ_ISO = "2026-12-30";
  var DATE_READ_LABEL = "30 Dec 2026";
  var MAX_AMOUNT = 10000000; // $10,000,000 upper sanity bound

  var SOURCES = {
    dutyRates: {
      label: "QLD vehicle registration duty rates",
      url: "https://www.qld.gov.au/transport/registration/costs/duty/rates",
      dateRead: DATE_READ_LABEL
    },
    dutyAbout: {
      label: "QLD dutiable amount rule (higher of purchase price or open market amount)",
      url: "https://www.qld.gov.au/transport/registration/costs/duty/about",
      dateRead: DATE_READ_LABEL
    },
    dutyExempt: {
      label: "QLD vehicle registration duty exemptions",
      url: "https://www.qld.gov.au/transport/registration/costs/duty/rebates",
      dateRead: DATE_READ_LABEL
    },
    transferFee: {
      label: "QLD registration, transfer and standard plate fees",
      url: "https://www.qld.gov.au/transport/registration/costs/fees",
      dateRead: DATE_READ_LABEL
    },
    safetyCert: {
      label: "QLD safety certificate (AIS statutory inspection fees)",
      url: "https://www.qld.gov.au/transport/registration/roadworthy",
      dateRead: DATE_READ_LABEL
    },
    registerVehicle: {
      label: "Register an unregistered motor vehicle or motorcycle in QLD",
      url: "https://www.qld.gov.au/transport/registration/register/vehicle",
      dateRead: DATE_READ_LABEL
    },
    caravanRules: {
      label: "Register a trailer or towed caravan in QLD (and gas cert rules)",
      url: "https://www.qld.gov.au/transport/registration/register/caravan",
      dateRead: DATE_READ_LABEL
    },
    ebikeRules: {
      label: "QLD compliant pedal-assist e-bike rules (<= 250W)",
      url: "https://www.qld.gov.au/transport/safety/rules/wheeled-devices/electric-bicycle-rules",
      dateRead: DATE_READ_LABEL
    }
  };

  var ENGINES = {
    cyl14:     { key: "cyl14",     label: "1 to 4 cylinders / 2 rotors / steam", baseRate: 3.0, petrolOk: true },
    cyl56:     { key: "cyl56",     label: "5 or 6 cylinders / 3 rotors",         baseRate: 3.5, petrolOk: true },
    v8:        { key: "v8",        label: "7 or more cylinders (V8+)",           baseRate: 4.0, petrolOk: true },
    hybrid_ev: { key: "hybrid_ev", label: "Hybrid or electric",                  baseRate: 2.0, petrolOk: false }
  };

  var REG_STATUSES = {
    registered: {
      key: "registered",
      label: "Currently QLD road-registered (transferring rego)"
    },
    unregistered_road: {
      key: "unregistered_road",
      label: "Unregistered (will register for QLD roads)"
    },
    unregistered_offroad: {
      key: "unregistered_offroad",
      label: "Unregistered (off-road / private property only)"
    },
    not_sure: {
      key: "not_sure",
      label: "Not sure"
    }
  };

  var KINDS = {
    car: {
      key: "car",
      label: "Car, ute or 4WD (<= 4.5t GVM)",
      dutiable: true,
      engineMode: "all",
      hasEnginePicker: true,
      supportsRegStatus: true,
      transferFee: 33.65,
      plateFee: 36.25,
      safetyFee: 102.70,
      safetyNote: "Statutory AIS max fee for motor vehicles <= 4.5t GVM (mobile call-out or repairs extra).",
      unregNote: "New QLD registration, Traffic Improvement Fee and CTP insurance depend on term, cylinders, concession and insurer — check TMR and type your quote above.",
      sourceSafety: SOURCES.safetyCert,
      sourceTransfer: SOURCES.transferFee,
      sourceUnreg: SOURCES.registerVehicle
    },
    motorbike_petrol: {
      key: "motorbike_petrol",
      label: "Motorbike — petrol",
      dutiable: true,
      engineMode: "petrol",
      hasEnginePicker: true,
      supportsRegStatus: true,
      transferFee: 33.65,
      plateFee: 36.25,
      safetyFee: 66.00,
      safetyNote: "Statutory AIS max fee for motorcycles.",
      unregNote: "New QLD motorcycle registration, Traffic Improvement Fee and CTP depend on seat class, term and concession — check TMR and type your quote above.",
      sourceSafety: SOURCES.safetyCert,
      sourceTransfer: SOURCES.transferFee,
      sourceUnreg: SOURCES.registerVehicle
    },
    motorbike_ev: {
      key: "motorbike_ev",
      label: "Motorbike — electric",
      dutiable: true,
      engineMode: "fixed",
      hasEnginePicker: false,
      fixedEngine: "hybrid_ev",
      supportsRegStatus: true,
      transferFee: 33.65,
      plateFee: 36.25,
      safetyFee: 66.00,
      safetyNote: "Statutory AIS max fee for motorcycles.",
      unregNote: "New QLD motorcycle registration, Traffic Improvement Fee and CTP depend on seat class, term and concession — check TMR and type your quote above.",
      sourceSafety: SOURCES.safetyCert,
      sourceTransfer: SOURCES.transferFee,
      sourceUnreg: SOURCES.registerVehicle
    },
    trailer_light: {
      key: "trailer_light",
      label: "Trailer or towed caravan (<= 750 kg ATM)",
      dutiable: false,
      engineMode: "none",
      hasEnginePicker: false,
      supportsRegStatus: true,
      transferFee: 33.65,
      plateFee: 36.25,
      safetyFee: 0,
      safetyNote: "Not required in QLD for trailers or caravans <= 750 kg ATM.",
      exemptNote: "Caravans and trailers are exempt from QLD vehicle registration duty.",
      unregNote: "New QLD trailer registration fee varies by type, term and concession — check TMR and type your quote above.",
      sourceSafety: SOURCES.safetyCert,
      sourceTransfer: SOURCES.transferFee,
      sourceUnreg: SOURCES.caravanRules
    },
    trailer_heavy: {
      key: "trailer_heavy",
      label: "Trailer or towed caravan (> 750 kg to 4.5t ATM)",
      dutiable: false,
      engineMode: "none",
      hasEnginePicker: false,
      supportsRegStatus: true,
      transferFee: 33.65,
      plateFee: 36.25,
      safetyFee: 51.45,
      safetyNote: "Statutory AIS max fee for trailers/caravans > 750 kg to 4.5t ATM. Fixed caravan gas needs a separate private gas fitter certificate (not fixed; type your quote above).",
      exemptNote: "Caravans and trailers are exempt from QLD vehicle registration duty.",
      unregNote: "New QLD trailer registration fee varies by type, term and concession (and fixed caravan gas needs a separate gas fitter certificate) — check TMR and type your quote above.",
      sourceSafety: SOURCES.safetyCert,
      sourceTransfer: SOURCES.transferFee,
      sourceUnreg: SOURCES.caravanRules
    },
    ebike: {
      key: "ebike",
      label: "Compliant pedal-assist e-bike (<= 250W)",
      dutiable: false,
      engineMode: "none",
      hasEnginePicker: false,
      supportsRegStatus: false,
      transferFee: 0,
      plateFee: 0,
      safetyFee: 0,
      safetyNote: "No registration, duty or safety certificate required for compliant <= 250W pedal-assist e-bikes.",
      exemptNote: "Compliant pedal-assist e-bikes are not registered vehicles in QLD.",
      sourceSafety: SOURCES.ebikeRules,
      sourceTransfer: SOURCES.ebikeRules,
      sourceUnreg: SOURCES.ebikeRules
    },
    not_sure: {
      key: "not_sure",
      label: "Not sure / other (boat, heavy > 4.5t, quad/SSV, > 250W e-bike)",
      dutiable: false,
      engineMode: "none",
      hasEnginePicker: false,
      supportsRegStatus: false,
      unsettled: true,
      transferFee: null,
      plateFee: null,
      safetyFee: null,
      sourceSafety: SOURCES.safetyCert,
      sourceTransfer: SOURCES.transferFee,
      sourceUnreg: SOURCES.registerVehicle
    }
  };

  function roundCents(n) {
    return Math.round((Number(n) || 0) * 100) / 100;
  }

  function validateAmount(raw, opts) {
    opts = opts || {};
    var label = opts.label || "Amount";
    var required = !!opts.required;
    var field = opts.field || "";

    if (typeof raw === "number") {
      if (!isFinite(raw)) {
        return { ok: false, blank: false, value: null, field: field, error: label + " must be a plain dollar number." };
      }
      if (raw < 0) {
        return { ok: false, blank: false, value: null, field: field, error: label + " cannot be negative. Enter 0 or a positive dollar amount." };
      }
      if (raw > MAX_AMOUNT) {
        return { ok: false, blank: false, value: null, field: field, error: label + " looks too high (over $10,000,000). Check for extra zeros." };
      }
      return { ok: true, blank: false, value: roundCents(raw), field: field, error: "" };
    }

    var str = raw == null ? "" : String(raw).trim();
    if (str === "") {
      if (required) {
        return { ok: false, blank: true, value: null, field: field, error: "Enter a " + label.toLowerCase() + " (0 or more) to calculate costs." };
      }
      return { ok: true, blank: true, value: 0, field: field, error: "" };
    }

    if (/-/.test(str)) {
      return { ok: false, blank: false, value: null, field: field, error: label + " cannot be negative. Enter 0 or a positive dollar amount." };
    }

    var cleaned = str.replace(/^\$\s*/, "").replace(/,/g, "").trim();
    if (!/^\d+(?:\.\d+)?$/.test(cleaned)) {
      return { ok: false, blank: false, value: null, field: field, error: label + " must be a plain dollar number (digits and optional cents, like 18500)." };
    }
    if (/\.\d{3,}$/.test(cleaned)) {
      return { ok: false, blank: false, value: null, field: field, error: label + " can have at most 2 decimal places (cents)." };
    }

    var n = Number(cleaned);
    if (!isFinite(n) || n < 0) {
      return { ok: false, blank: false, value: null, field: field, error: label + " must be a plain dollar number." };
    }
    if (n > MAX_AMOUNT) {
      return { ok: false, blank: false, value: null, field: field, error: label + " looks too high (over $10,000,000). Check for extra zeros." };
    }

    return { ok: true, blank: false, value: roundCents(n), field: field, error: "" };
  }

  /* Strict numeric cleaner: returns null for invalid/negative/silly input, 0 for blank optional. */
  function cleanAmount(v) {
    var r = validateAmount(v, { required: false });
    return r.ok ? r.value : null;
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

  function resolveEngine(kind, engineKey) {
    if (kind.engineMode === "fixed") {
      return ENGINES[kind.fixedEngine];
    }
    if (kind.engineMode === "petrol") {
      if (ENGINES[engineKey] && ENGINES[engineKey].petrolOk) {
        return ENGINES[engineKey];
      }
      return ENGINES.cyl14;
    }
    if (kind.engineMode === "all") {
      return ENGINES[engineKey] ? ENGINES[engineKey] : ENGINES.cyl14;
    }
    return null;
  }

  function calcDuty(opts) {
    opts = opts || {};
    var kindKey = KINDS[opts.kind] ? opts.kind : "car";
    var kind = KINDS[kindKey];
    var regStatus = kind.supportsRegStatus
      ? (REG_STATUSES[opts.regStatus] ? opts.regStatus : "registered")
      : (kind.unsettled ? "not_sure" : "registered");

    if (kind.unsettled || regStatus === "not_sure") {
      return {
        valid: false,
        unsettled: true,
        amount: null,
        rate: null,
        dutiableAmount: null,
        exempt: false,
        surcharge: 0,
        usedHigherInput: false,
        higherRuleNote: false,
        engine: null,
        note: "Not settled — check official Queensland Government rules directly.",
        source: SOURCES.dutyRates
      };
    }

    var pCheck = validateAmount(opts.purchasePrice, { label: "Purchase price", required: true, field: "purchasePrice" });
    var dCheck = validateAmount(opts.dutiableOverride, { label: "Higher QLD dutiable amount", required: false, field: "dutiableOverride" });
    if (!pCheck.ok || !dCheck.ok) {
      return {
        valid: false,
        unsettled: false,
        amount: null,
        rate: null,
        dutiableAmount: null,
        exempt: false,
        surcharge: 0,
        usedHigherInput: false,
        higherRuleNote: false,
        engine: null,
        error: pCheck.error || dCheck.error,
        note: pCheck.error || dCheck.error,
        source: SOURCES.dutyRates
      };
    }

    if (regStatus === "unregistered_offroad") {
      return {
        valid: true,
        unsettled: false,
        amount: 0,
        rate: 0,
        dutiableAmount: 0,
        exempt: true,
        surcharge: 0,
        usedHigherInput: false,
        higherRuleNote: false,
        engine: null,
        note: "No QLD vehicle registration duty applies while unregistered and kept strictly off public roads (if registered later for roads or conditional rego, duty applies).",
        source: SOURCES.dutyAbout
      };
    }

    if (!kind.dutiable) {
      return {
        valid: true,
        unsettled: false,
        amount: 0,
        rate: 0,
        dutiableAmount: 0,
        exempt: true,
        surcharge: 0,
        usedHigherInput: false,
        higherRuleNote: false,
        engine: null,
        note: kind.exemptNote || "Exempt from QLD vehicle registration duty.",
        source: kindKey === "ebike" ? SOURCES.ebikeRules : SOURCES.dutyAbout
      };
    }

    var eng = resolveEngine(kind, opts.engine);
    var purchasePrice = pCheck.value;
    var higherDutiable = dCheck.value;
    var dutiableAmount = Math.max(purchasePrice, higherDutiable);
    var usedHigherInput = higherDutiable > purchasePrice;
    var surcharge = dutiableAmount > 100000 ? 2 : 0;
    var rate = roundCents(eng.baseRate + surcharge);
    var units = dutiableAmount > 0 ? Math.ceil(dutiableAmount / 100 - 1e-9) : 0;
    var amount = roundCents(units * rate);
    var rateStr = "$" + (rate % 1 ? rate.toFixed(2) : rate) + " per $100 (or part)";

    var noteParts = [rateStr + " — " + eng.label];
    if (surcharge) {
      noteParts.push("over-$100,000 rate applies to the full dutiable amount");
    }
    if (usedHigherInput) {
      noteParts.push("calculated on the higher amount you typed (" + formatMoney(dutiableAmount) + ")");
    } else if (purchasePrice > 0 && higherDutiable === 0) {
      noteParts.push("QLD charges duty on the higher of purchase price or open market amount — type the higher amount above if applicable");
    }

    return {
      valid: true,
      unsettled: false,
      amount: amount,
      rate: rate,
      baseRate: eng.baseRate,
      surcharge: surcharge,
      dutiableAmount: dutiableAmount,
      exempt: false,
      usedHigherInput: usedHigherInput,
      higherRuleNote: purchasePrice > 0 && higherDutiable === 0,
      engine: eng,
      note: noteParts.join(". ") + ".",
      source: usedHigherInput || (purchasePrice > 0 && higherDutiable === 0) ? SOURCES.dutyAbout : SOURCES.dutyRates
    };
  }

  function calculate(opts) {
    opts = opts || {};
    var kindKey = KINDS[opts.kind] ? opts.kind : "car";
    var kind = KINDS[kindKey];
    var regStatus = kind.supportsRegStatus
      ? (REG_STATUSES[opts.regStatus] ? opts.regStatus : "registered")
      : (kind.unsettled ? "not_sure" : "registered");

    if (kind.unsettled || regStatus === "not_sure") {
      var reason = kind.unsettled
        ? "Not sure / other selected — official QLD fees are not settled for boats, heavy vehicles over 4.5t GVM, trailers over 4.5t ATM, quads/SSVs, or non-compliant > 250W e-bikes. No total is shown."
        : "Registration status is 'Not sure' — transfer fees and new-registration fees differ in QLD. Confirm whether the item is QLD road-registered or unregistered, or check the official qld.gov.au pages below. No total is shown.";
      return {
        valid: false,
        status: "not_sure",
        reason: reason,
        errors: [],
        kind: kind,
        regStatus: regStatus,
        dateReadIso: DATE_READ_ISO,
        dateReadLabel: DATE_READ_LABEL,
        purchasePrice: null,
        dutiableOverride: null,
        duty: null,
        transferFee: null,
        plateFee: null,
        safetyFee: null,
        qldTotal: null,
        otherCosts: null,
        otherTotal: null,
        totalOutlay: null,
        hasUnsettledFees: true,
        unsettledItems: [
          {
            label: "Check official Queensland Government rules",
            detail: reason,
            links: [SOURCES.dutyRates, SOURCES.transferFee, SOURCES.registerVehicle, SOURCES.caravanRules, SOURCES.safetyCert]
          }
        ]
      };
    }

    var checks = [
      validateAmount(opts.purchasePrice, { label: "Purchase price", required: true, field: "purchasePrice" }),
      validateAmount(opts.dutiableOverride, { label: "Higher QLD dutiable amount", required: false, field: "dutiableOverride" }),
      validateAmount(opts.repairs, { label: "Repairs / parts", required: false, field: "repairs" }),
      validateAmount(opts.transport, { label: "Transport / fuel / towing", required: false, field: "transport" }),
      validateAmount(opts.inspection, { label: "Extra inspection / gas cert", required: false, field: "inspection" }),
      validateAmount(opts.regoCtp, { label: "Registration / CTP", required: false, field: "regoCtp" }),
      validateAmount(opts.fees, { label: "Auction / other fees", required: false, field: "fees" })
    ];

    var errors = checks.filter(function (c) { return !c.ok; }).map(function (c) {
      return { field: c.field, message: c.error };
    });

    if (errors.length) {
      return {
        valid: false,
        status: "invalid_input",
        reason: errors[0].message,
        errors: errors,
        kind: kind,
        regStatus: regStatus,
        dateReadIso: DATE_READ_ISO,
        dateReadLabel: DATE_READ_LABEL,
        purchasePrice: null,
        dutiableOverride: null,
        duty: null,
        transferFee: null,
        plateFee: null,
        safetyFee: null,
        qldTotal: null,
        otherCosts: null,
        otherTotal: null,
        totalOutlay: null,
        hasUnsettledFees: false,
        unsettledItems: []
      };
    }

    var purchasePrice = checks[0].value;
    var dutiableOverride = checks[1].value;
    var otherCosts = {
      repairs: checks[2].value,
      transport: checks[3].value,
      inspection: checks[4].value,
      regoCtp: checks[5].value,
      fees: checks[6].value
    };
    var otherTotal = roundCents(
      otherCosts.repairs +
      otherCosts.transport +
      otherCosts.inspection +
      otherCosts.regoCtp +
      otherCosts.fees
    );

    var dutyRes = calcDuty({
      kind: kindKey,
      regStatus: regStatus,
      engine: opts.engine,
      purchasePrice: purchasePrice,
      dutiableOverride: dutiableOverride
    });

    var transferFee = 0;
    var transferNote = "";
    var plateFee = 0;
    var plateNote = "";
    var safetyFee = 0;
    var safetyNote = kind.safetyNote;
    var unsettledItems = [];

    if (kindKey === "ebike") {
      transferFee = 0;
      transferNote = "No QLD registration transfer required";
      plateFee = 0;
      safetyFee = 0;
    } else if (regStatus === "registered") {
      transferFee = kind.transferFee;
      transferNote = "Statutory QLD registration transfer fee";
      plateFee = 0;
      plateNote = "Existing QLD plates transfer with the vehicle";
      safetyFee = kind.safetyFee;
    } else if (regStatus === "unregistered_road") {
      transferFee = 0;
      transferNote = "Not charged for unregistered vehicles (new QLD registration applies instead of a transfer)";
      plateFee = kind.plateFee;
      plateNote = "Statutory QLD standard number plate issue fee (applies when issuing standard new plates; existing personalised plates do not pay this fee)";
      safetyFee = kind.safetyFee;
      if (safetyFee > 0) {
        safetyNote = kind.safetyNote + " Required in QLD when re-registering an unregistered vehicle.";
      }
      if (otherCosts.regoCtp === 0) {
        unsettledItems.push({
          label: "New QLD registration, Traffic Improvement Fee & CTP",
          detail: kind.unregNote,
          links: [kind.sourceUnreg || SOURCES.registerVehicle, SOURCES.transferFee]
        });
      }
    } else if (regStatus === "unregistered_offroad") {
      transferFee = 0;
      transferNote = "Not charged for unregistered off-road items (not registering for QLD roads)";
      plateFee = 0;
      plateNote = "Not required off public roads";
      safetyFee = 0;
      safetyNote = "Not required while unregistered and off public roads (required if registered later for QLD roads).";
    }

    var qldTotal = roundCents(dutyRes.amount + transferFee + plateFee + safetyFee);
    var hasUnsettledFees = unsettledItems.length > 0;
    // Anything the official page does not settle shows NO complete total unless the user typed their own quote
    var totalOutlay = hasUnsettledFees ? null : roundCents(purchasePrice + qldTotal + otherTotal);

    return {
      valid: true,
      status: hasUnsettledFees ? "partial_unsettled" : "ok",
      reason: hasUnsettledFees
        ? "Confirmed QLD statutory fees are listed below, but new registration / CTP is not a single fixed figure on qld.gov.au. Type your TMR quote in Registration / CTP to calculate a total."
        : "",
      errors: [],
      kind: kind,
      regStatus: regStatus,
      dateReadIso: DATE_READ_ISO,
      dateReadLabel: DATE_READ_LABEL,
      purchasePrice: purchasePrice,
      dutiableOverride: dutiableOverride,
      duty: dutyRes,
      transferFee: transferFee,
      transferNote: transferNote,
      plateFee: plateFee,
      plateNote: plateNote,
      safetyFee: safetyFee,
      safetyNote: safetyNote,
      qldTotal: qldTotal,
      otherCosts: otherCosts,
      otherTotal: otherTotal,
      totalOutlay: totalOutlay,
      hasUnsettledFees: hasUnsettledFees,
      unsettledItems: unsettledItems
    };
  }

  root.QLD_COSTS = {
    DATE_READ_ISO: DATE_READ_ISO,
    DATE_READ_LABEL: DATE_READ_LABEL,
    MAX_AMOUNT: MAX_AMOUNT,
    SOURCES: SOURCES,
    ENGINES: ENGINES,
    REG_STATUSES: REG_STATUSES,
    KINDS: KINDS,
    validateAmount: validateAmount,
    cleanAmount: cleanAmount,
    formatMoney: formatMoney,
    calcDuty: calcDuty,
    calculate: calculate
  };
})(typeof window !== "undefined" ? window : globalThis);
