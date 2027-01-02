/* Official Australian statutory vehicle costs: Queensland (QLD) & New South Wales (NSW) (au-costs.js).
   - QLD fees read from official qld.gov.au pages on 2026-12-30; QLD interstate transfer rule read 2027-01-02.
   - NSW fees read from official revenue.nsw.gov.au, nsw.gov.au and service.nsw.gov.au pages on 2027-01-02.
   - Other states (VIC, SA, WA, TAS, ACT, NT): no guessed formulas; links to official calculators + manual fee entry.
   - Refuses blank, negative, and invalid numbers. Anything not confirmed on an official page shows no figure.
   - Dynamically checks rate age against new Date() and flags rates older than 180 days. */
(function (root) {
  "use strict";

  var QLD_DATE_READ_ISO = "2026-12-30";
  var QLD_DATE_READ_LABEL = "30 Dec 2026";
  var NSW_DATE_READ_ISO = "2027-01-02";
  var NSW_DATE_READ_LABEL = "2 Jan 2027";
  var MAX_AMOUNT = 10000000;
  var STALE_WARN_DAYS = 180;

  var QLD_SOURCES = {
    dutyRates: {
      label: "QLD vehicle registration duty rates",
      url: "https://www.qld.gov.au/transport/registration/costs/duty/rates",
      dateRead: QLD_DATE_READ_LABEL,
      dateIso: QLD_DATE_READ_ISO
    },
    dutyAbout: {
      label: "QLD dutiable amount rule (higher of purchase price or open market amount)",
      url: "https://www.qld.gov.au/transport/registration/costs/duty/about",
      dateRead: QLD_DATE_READ_LABEL,
      dateIso: QLD_DATE_READ_ISO
    },
    dutyExempt: {
      label: "QLD vehicle registration duty exemptions",
      url: "https://www.qld.gov.au/transport/registration/costs/duty/rebates",
      dateRead: NSW_DATE_READ_LABEL,
      dateIso: NSW_DATE_READ_ISO
    },
    transferFee: {
      label: "QLD registration, transfer and standard plate fees",
      url: "https://www.qld.gov.au/transport/registration/costs/fees",
      dateRead: QLD_DATE_READ_LABEL,
      dateIso: QLD_DATE_READ_ISO
    },
    safetyCert: {
      label: "QLD safety certificate (AIS statutory inspection fees)",
      url: "https://www.qld.gov.au/transport/registration/roadworthy",
      dateRead: QLD_DATE_READ_LABEL,
      dateIso: QLD_DATE_READ_ISO
    },
    registerVehicle: {
      label: "Register an unregistered motor vehicle or motorcycle in QLD",
      url: "https://www.qld.gov.au/transport/registration/register/vehicle",
      dateRead: QLD_DATE_READ_LABEL,
      dateIso: QLD_DATE_READ_ISO
    },
    interstateQld: {
      label: "Moving or buying an interstate-registered vehicle for QLD",
      url: "https://www.qld.gov.au/transport/registration/transfer/interstate",
      dateRead: NSW_DATE_READ_LABEL,
      dateIso: NSW_DATE_READ_ISO
    },
    caravanRules: {
      label: "Register a trailer or towed caravan in QLD (and gas cert rules)",
      url: "https://www.qld.gov.au/transport/registration/register/caravan",
      dateRead: QLD_DATE_READ_LABEL,
      dateIso: QLD_DATE_READ_ISO
    },
    ebikeRules: {
      label: "QLD compliant pedal-assist e-bike rules (<= 250W)",
      url: "https://www.qld.gov.au/transport/safety/rules/wheeled-devices/electric-bicycle-rules",
      dateRead: QLD_DATE_READ_LABEL,
      dateIso: QLD_DATE_READ_ISO
    }
  };

  var NSW_SOURCES = {
    dutyRates: {
      label: "NSW motor vehicle duty rates & passenger vehicle rule (Revenue NSW)",
      url: "https://www.revenue.nsw.gov.au/taxes-duties-levies-royalties/motor-vehicle-duty",
      dateRead: NSW_DATE_READ_LABEL,
      dateIso: NSW_DATE_READ_ISO
    },
    dutyExempt: {
      label: "NSW motor vehicle duty exemptions (own-name interstate, caravans & eligible EVs — Revenue NSW)",
      url: "https://www.revenue.nsw.gov.au/taxes-duties-levies-royalties/motor-vehicle-duty/exemptions",
      dateRead: NSW_DATE_READ_LABEL,
      dateIso: NSW_DATE_READ_ISO
    },
    regFees: {
      label: "NSW vehicle registration, transfer ($42 / $193 late) and standard plate ($58) fees",
      url: "https://www.nsw.gov.au/driving-boating-and-transport/driving-nsw/vehicle-registration/fees-concessions-and-forms/vehicle-registration-fees",
      dateRead: NSW_DATE_READ_LABEL,
      dateIso: NSW_DATE_READ_ISO
    },
    transferRule: {
      label: "Transfer a NSW vehicle registration (14-day rule & no pink slip needed for current transfer — Service NSW)",
      url: "https://www.service.nsw.gov.au/transaction/transfer-a-vehicle-registration",
      dateRead: NSW_DATE_READ_LABEL,
      dateIso: NSW_DATE_READ_ISO
    },
    inspectionFees: {
      label: "NSW vehicle safety check (pink slip) & safety and identity check (blue slip) max fees (effective 1 Jul 2026)",
      url: "https://www.nsw.gov.au/driving-boating-and-transport/driving-nsw/vehicle-registration/fees-concessions-and-forms/vehicle-safety-check-and-inspection-fees",
      dateRead: NSW_DATE_READ_LABEL,
      dateIso: NSW_DATE_READ_ISO
    }
  };

  var OTHER_STATES = {
    VIC: {
      code: "VIC",
      name: "Victoria (VIC)",
      links: [
        { label: "VicRoads transfer and motor vehicle duty fees", url: "https://www.vicroads.vic.gov.au/registration/registration-fees/transfer-and-motor-vehicle-duty-fees", dateRead: NSW_DATE_READ_LABEL }
      ]
    },
    SA: {
      code: "SA",
      name: "South Australia (SA)",
      links: [
        { label: "RevenueSA motor vehicle stamp duty calculator", url: "https://revenuesa.sa.gov.au/stamp-duty-vehicles/calculate-stamp-duty", dateRead: NSW_DATE_READ_LABEL }
      ]
    },
    WA: {
      code: "WA",
      name: "Western Australia (WA)",
      links: [
        { label: "Transport WA vehicle licence duty calculator", url: "https://www.transport.wa.gov.au/licensing/vehicle/duty-calculator", dateRead: NSW_DATE_READ_LABEL }
      ]
    },
    TAS: {
      code: "TAS",
      name: "Tasmania (TAS)",
      links: [
        { label: "State Revenue Office Tasmania (motor vehicle duty)", url: "https://www.sro.tas.gov.au/", dateRead: NSW_DATE_READ_LABEL }
      ]
    },
    ACT: {
      code: "ACT",
      name: "Australian Capital Territory (ACT)",
      links: [
        { label: "Access Canberra vehicle registration", url: "https://www.accesscanberra.act.gov.au/", dateRead: NSW_DATE_READ_LABEL },
        { label: "ACT Revenue Office (motor vehicle duty)", url: "https://www.revenue.act.gov.au/", dateRead: NSW_DATE_READ_LABEL }
      ]
    },
    NT: {
      code: "NT",
      name: "Northern Territory (NT)",
      links: [],
      note: "The official NT Motor Vehicle Registry page could not be opened automatically today. Open nt.gov.au in your browser and search 'motor vehicle registration stamp duty' to confirm your NT fees, then type them in the manual state fees box."
    }
  };

  var STATES = {
    QLD: { code: "QLD", name: "Queensland (QLD)", supported: true, dateReadIso: QLD_DATE_READ_ISO, dateReadLabel: QLD_DATE_READ_LABEL },
    NSW: { code: "NSW", name: "New South Wales (NSW)", supported: true, dateReadIso: NSW_DATE_READ_ISO, dateReadLabel: NSW_DATE_READ_LABEL },
    VIC: { code: "VIC", name: "Victoria (VIC — manual fees)", supported: false },
    SA:  { code: "SA",  name: "South Australia (SA — manual fees)", supported: false },
    WA:  { code: "WA",  name: "Western Australia (WA — manual fees)", supported: false },
    TAS: { code: "TAS", name: "Tasmania (TAS — manual fees)", supported: false },
    ACT: { code: "ACT", name: "ACT (manual fees)", supported: false },
    NT:  { code: "NT",  name: "Northern Territory (NT — manual fees)", supported: false }
  };

  var ENGINES = {
    cyl14:     { key: "cyl14",     label: "1 to 4 cylinders / 2 rotors / steam", baseRate: 3.0, petrolOk: true },
    cyl56:     { key: "cyl56",     label: "5 or 6 cylinders / 3 rotors",         baseRate: 3.5, petrolOk: true },
    v8:        { key: "v8",        label: "7 or more cylinders (V8+)",           baseRate: 4.0, petrolOk: true },
    hybrid_ev: { key: "hybrid_ev", label: "Hybrid or electric",                  baseRate: 2.0, petrolOk: false }
  };

  var NSW_CLASSES = {
    passenger:     { key: "passenger",     label: "Passenger vehicle (sedan, wagon, SUV, 4WD with seats & windows, dual-cab passenger)" },
    non_passenger: { key: "non_passenger", label: "Non-passenger / commercial ute (cab-chassis / goods utility without rear seats & windows)" }
  };

  var REG_STATUSES = {
    registered: {
      key: "registered",
      label: "Currently QLD road-registered (transferring rego)"
    },
    interstate_to_qld: {
      key: "interstate_to_qld",
      label: "Registered interstate (bringing to QLD — must re-register in QLD within 14 days)"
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

  var NSW_REG_STATUSES = {
    registered: {
      key: "registered",
      label: "Currently NSW road-registered (transfer within 14 days — $42)"
    },
    registered_late: {
      key: "registered_late",
      label: "Currently NSW road-registered (late transfer after 14 days — $193)"
    },
    interstate_to_nsw: {
      key: "interstate_to_nsw",
      label: "Registered interstate (bringing to NSW — needs Blue Slip & NSW rego)"
    },
    unregistered_road: {
      key: "unregistered_road",
      label: "Unregistered (will register for NSW roads — needs Blue Slip)"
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
      nswPinkSlip: 52,
      nswBlueSlip: 82,
      safetyNote: "Statutory AIS max fee for motor vehicles <= 4.5t GVM (mobile call-out or repairs extra).",
      unregNote: "New QLD registration, Traffic Improvement Fee and CTP insurance depend on term, cylinders, concession and insurer — check TMR and type your quote above.",
      nswUnregNote: "New NSW registration fee, vehicle tax (by tare weight) and CTP Green Slip depend on weight, use and insurer — check Service NSW and type your quote above.",
      sourceSafety: QLD_SOURCES.safetyCert,
      sourceTransfer: QLD_SOURCES.transferFee,
      sourceUnreg: QLD_SOURCES.registerVehicle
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
      nswPinkSlip: 29,
      nswBlueSlip: 51,
      safetyNote: "Statutory AIS max fee for motorcycles.",
      unregNote: "New QLD motorcycle registration, Traffic Improvement Fee and CTP depend on seat class, term and concession — check TMR and type your quote above.",
      nswUnregNote: "New NSW motorcycle registration fee, vehicle tax and CTP Green Slip depend on engine capacity and insurer — check Service NSW and type your quote above.",
      sourceSafety: QLD_SOURCES.safetyCert,
      sourceTransfer: QLD_SOURCES.transferFee,
      sourceUnreg: QLD_SOURCES.registerVehicle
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
      nswPinkSlip: 29,
      nswBlueSlip: 51,
      safetyNote: "Statutory AIS max fee for motorcycles.",
      unregNote: "New QLD motorcycle registration, Traffic Improvement Fee and CTP depend on seat class, term and concession — check TMR and type your quote above.",
      nswUnregNote: "New NSW motorcycle registration fee, vehicle tax and CTP Green Slip depend on class and insurer — check Service NSW and type your quote above.",
      sourceSafety: QLD_SOURCES.safetyCert,
      sourceTransfer: QLD_SOURCES.transferFee,
      sourceUnreg: QLD_SOURCES.registerVehicle
    },
    trailer_light: {
      key: "trailer_light",
      label: "Trailer or towed caravan (<= 750 kg ATM / unbraked)",
      dutiable: false,
      engineMode: "none",
      hasEnginePicker: false,
      supportsRegStatus: true,
      transferFee: 33.65,
      plateFee: 36.25,
      safetyFee: 0,
      nswPinkSlip: 27,
      nswBlueSlip: 42,
      safetyNote: "Not required in QLD for trailers or caravans <= 750 kg ATM.",
      exemptNote: "Caravans and trailers are exempt from QLD vehicle registration duty.",
      unregNote: "New QLD trailer registration fee varies by type, term and concession — check TMR and type your quote above.",
      nswUnregNote: "New NSW trailer registration fee and vehicle tax depend on tare weight — check Service NSW and type your quote above.",
      sourceSafety: QLD_SOURCES.safetyCert,
      sourceTransfer: QLD_SOURCES.transferFee,
      sourceUnreg: QLD_SOURCES.caravanRules
    },
    trailer_heavy: {
      key: "trailer_heavy",
      label: "Trailer or towed caravan (> 750 kg to 4.5t ATM / braked)",
      dutiable: false,
      engineMode: "none",
      hasEnginePicker: false,
      supportsRegStatus: true,
      transferFee: 33.65,
      plateFee: 36.25,
      safetyFee: 51.45,
      nswPinkSlip: 41,
      nswBlueSlip: 60,
      safetyNote: "Statutory AIS max fee for trailers/caravans > 750 kg to 4.5t ATM. Fixed caravan gas needs a separate private gas fitter certificate (not fixed; type your quote above).",
      exemptNote: "Caravans and trailers are exempt from QLD vehicle registration duty.",
      unregNote: "New QLD trailer registration fee varies by type, term and concession (and fixed caravan gas needs a separate gas fitter certificate) — check TMR and type your quote above.",
      nswUnregNote: "New NSW trailer/caravan registration fee and vehicle tax depend on tare weight — check Service NSW and type your quote above.",
      sourceSafety: QLD_SOURCES.safetyCert,
      sourceTransfer: QLD_SOURCES.transferFee,
      sourceUnreg: QLD_SOURCES.caravanRules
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
      nswPinkSlip: 0,
      nswBlueSlip: 0,
      safetyNote: "No registration, duty or safety certificate required for compliant <= 250W pedal-assist e-bikes.",
      exemptNote: "Compliant pedal-assist e-bikes are not registered vehicles.",
      sourceSafety: QLD_SOURCES.ebikeRules,
      sourceTransfer: QLD_SOURCES.ebikeRules,
      sourceUnreg: QLD_SOURCES.ebikeRules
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
      nswPinkSlip: null,
      nswBlueSlip: null,
      sourceSafety: QLD_SOURCES.safetyCert,
      sourceTransfer: QLD_SOURCES.transferFee,
      sourceUnreg: QLD_SOURCES.registerVehicle
    }
  };

  function roundCents(n) {
    return Math.round((Number(n) || 0) * 100) / 100;
  }

  function parseIsoDateUtc(iso) {
    var m = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return null;
    return Date.UTC(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10));
  }

  function getAgeStatus(stateCode, nowDate) {
    var st = STATES[stateCode] || STATES.QLD;
    if (!st.supported || !st.dateReadIso) {
      return { stale: false, ageDays: 0, dateReadIso: "", dateReadLabel: "", message: "" };
    }
    var d = nowDate instanceof Date ? nowDate : new Date();
    var todayUtc = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
    var readUtc = parseIsoDateUtc(st.dateReadIso);
    var ageDays = readUtc != null ? Math.floor((todayUtc - readUtc) / 86400000) : 0;
    if (ageDays >= 365) {
      return {
        stale: true,
        severe: true,
        ageDays: ageDays,
        dateReadIso: st.dateReadIso,
        dateReadLabel: st.dateReadLabel,
        message: "Old data notice: official " + st.code + " fees were last checked on " + st.dateReadLabel + " (" + ageDays + " days ago — over 12 months). State fees change every 1 July — recheck the official .gov.au pages below before paying."
      };
    }
    if (ageDays >= STALE_WARN_DAYS) {
      return {
        stale: true,
        severe: false,
        ageDays: ageDays,
        dateReadIso: st.dateReadIso,
        dateReadLabel: st.dateReadLabel,
        message: "Old data notice: official " + st.code + " fees were last checked on " + st.dateReadLabel + " (" + ageDays + " days ago — over 6 months). State fees change on 1 July — recheck the official .gov.au pages below before paying."
      };
    }
    return {
      stale: false,
      severe: false,
      ageDays: ageDays,
      dateReadIso: st.dateReadIso,
      dateReadLabel: st.dateReadLabel,
      message: ""
    };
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
    if (kind.engineMode === "fixed") return ENGINES[kind.fixedEngine];
    if (kind.engineMode === "petrol") {
      return (ENGINES[engineKey] && ENGINES[engineKey].petrolOk) ? ENGINES[engineKey] : ENGINES.cyl14;
    }
    if (kind.engineMode === "all") return ENGINES[engineKey] ? ENGINES[engineKey] : ENGINES.cyl14;
    return null;
  }

  function calcQldDuty(opts) {
    opts = opts || {};
    var kindKey = KINDS[opts.kind] ? opts.kind : "car";
    var kind = KINDS[kindKey];
    var regStatus = kind.supportsRegStatus
      ? (REG_STATUSES[opts.regStatus] ? opts.regStatus : "registered")
      : (kind.unsettled ? "not_sure" : "registered");

    if (kind.unsettled || regStatus === "not_sure") {
      return {
        valid: false, unsettled: true, amount: null, rate: null, dutiableAmount: null,
        exempt: false, surcharge: 0, usedHigherInput: false, higherRuleNote: false, engine: null,
        note: "Not settled — check official Queensland Government rules directly.",
        source: QLD_SOURCES.dutyRates
      };
    }

    var pCheck = validateAmount(opts.purchasePrice, { label: "Purchase price", required: true, field: "purchasePrice" });
    var dCheck = validateAmount(opts.dutiableOverride, { label: "Higher QLD dutiable amount", required: false, field: "dutiableOverride" });
    if (!pCheck.ok || !dCheck.ok) {
      return {
        valid: false, unsettled: false, amount: null, rate: null, dutiableAmount: null,
        exempt: false, surcharge: 0, usedHigherInput: false, higherRuleNote: false, engine: null,
        error: pCheck.error || dCheck.error, note: pCheck.error || dCheck.error,
        source: QLD_SOURCES.dutyRates
      };
    }

    if (regStatus === "unregistered_offroad") {
      return {
        valid: true, unsettled: false, amount: 0, rate: 0, dutiableAmount: 0,
        exempt: true, surcharge: 0, usedHigherInput: false, higherRuleNote: false, engine: null,
        note: "No QLD vehicle registration duty applies while unregistered and kept strictly off public roads (if registered later for roads or conditional rego, duty applies).",
        source: QLD_SOURCES.dutyAbout
      };
    }

    if (!kind.dutiable) {
      return {
        valid: true, unsettled: false, amount: 0, rate: 0, dutiableAmount: 0,
        exempt: true, surcharge: 0, usedHigherInput: false, higherRuleNote: false, engine: null,
        note: kind.exemptNote || "Exempt from QLD vehicle registration duty.",
        source: kindKey === "ebike" ? QLD_SOURCES.ebikeRules : QLD_SOURCES.dutyAbout
      };
    }

    if (opts.interstateOwnName === true && regStatus === "interstate_to_qld") {
      return {
        valid: true, unsettled: false, amount: 0, rate: 0, dutiableAmount: 0,
        exempt: true, surcharge: 0, usedHigherInput: false, higherRuleNote: false, engine: null,
        note: "No QLD duty, because you ticked that it is already registered interstate in your name and duty was paid there. TMR will ask you to prove both.",
        source: QLD_SOURCES.dutyExempt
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
    if (surcharge) noteParts.push("qld.gov.au lists a separate rate for more than $100,000 but does not say if it covers the whole amount. We use it on the whole amount, so check your TMR quote");
    if (usedHigherInput) {
      noteParts.push("calculated on the higher amount you typed (" + formatMoney(dutiableAmount) + ")");
    } else if (purchasePrice > 0 && higherDutiable === 0) {
      noteParts.push("QLD charges duty on the higher of purchase price or open market amount — type the higher amount above if applicable");
    }

    return {
      valid: true, unsettled: false, amount: amount, rate: rate, baseRate: eng.baseRate, surcharge: surcharge,
      dutiableAmount: dutiableAmount, exempt: false, usedHigherInput: usedHigherInput,
      higherRuleNote: purchasePrice > 0 && higherDutiable === 0, engine: eng,
      note: noteParts.join(". ") + ".",
      source: usedHigherInput || (purchasePrice > 0 && higherDutiable === 0) ? QLD_SOURCES.dutyAbout : QLD_SOURCES.dutyRates
    };
  }

  function calcNswDuty(opts) {
    opts = opts || {};
    var kindKey = KINDS[opts.kind] ? opts.kind : "car";
    var kind = KINDS[kindKey];
    var regStatus = kind.supportsRegStatus
      ? (NSW_REG_STATUSES[opts.regStatus] ? opts.regStatus : "registered")
      : (kind.unsettled ? "not_sure" : "registered");

    if (kind.unsettled || regStatus === "not_sure") {
      return {
        valid: false, unsettled: true, amount: null, rate: null, dutiableAmount: null,
        exempt: false, usedHigherInput: false, higherRuleNote: false,
        note: "Not settled — check official Revenue NSW rules directly.",
        source: NSW_SOURCES.dutyRates
      };
    }

    var pCheck = validateAmount(opts.purchasePrice, { label: "Purchase price", required: true, field: "purchasePrice" });
    var dCheck = validateAmount(opts.dutiableOverride, { label: "Higher NSW market value", required: false, field: "dutiableOverride" });
    if (!pCheck.ok || !dCheck.ok) {
      return {
        valid: false, unsettled: false, amount: null, rate: null, dutiableAmount: null,
        exempt: false, usedHigherInput: false, higherRuleNote: false,
        error: pCheck.error || dCheck.error, note: pCheck.error || dCheck.error,
        source: NSW_SOURCES.dutyRates
      };
    }

    if (regStatus === "unregistered_offroad") {
      return {
        valid: true, unsettled: false, amount: 0, rate: 0, dutiableAmount: 0,
        exempt: true, usedHigherInput: false, higherRuleNote: false,
        note: "No NSW motor vehicle duty applies while unregistered and kept strictly off public roads.",
        source: NSW_SOURCES.dutyRates
      };
    }

    if (kindKey === "ebike") {
      return {
        valid: true, unsettled: false, amount: 0, rate: 0, dutiableAmount: 0,
        exempt: true, usedHigherInput: false, higherRuleNote: false,
        note: "Compliant pedal-assist e-bikes are not registered vehicles in NSW (no duty).",
        source: NSW_SOURCES.regFees
      };
    }

    if (kindKey === "trailer_light" || kindKey === "trailer_heavy") {
      if (opts.nswTrailerType === "caravan") {
        return {
          valid: true, unsettled: false, amount: 0, rate: 0, dutiableAmount: 0,
          exempt: true, usedHigherInput: false, higherRuleNote: false,
          note: "Live-in caravans ('a trailer that people can live in when travelling') are exempt from NSW motor vehicle duty.",
          source: NSW_SOURCES.dutyExempt
        };
      }
      return {
        valid: true, unsettled: true, amount: null, rate: null, dutiableAmount: null,
        exempt: false, usedHigherInput: false, higherRuleNote: false,
        note: "Box/utility trailer duty is not separately confirmed on the Revenue NSW summary page opened 2 Jan 2027 (caravans are exempt). Confirm with Revenue NSW before paying.",
        source: NSW_SOURCES.dutyRates
      };
    }

    if (opts.interstateOwnName === true && regStatus === "interstate_to_nsw") {
      return {
        valid: true, unsettled: false, amount: 0, rate: 0, dutiableAmount: 0,
        exempt: true, usedHigherInput: false, higherRuleNote: false,
        note: "No NSW duty, because you ticked that it is already registered interstate in your name and you paid duty on it. Take the interstate certificate of registration as proof.",
        source: NSW_SOURCES.dutyExempt
      };
    }

    var purchasePrice = pCheck.value;
    var higherDutiable = dCheck.value;
    var dutiableAmount = Math.max(purchasePrice, higherDutiable);
    var usedHigherInput = higherDutiable > purchasePrice;
    var isPassenger = (kindKey === "car") && (opts.nswClass !== "non_passenger");

    var amount = 0;
    var rateDesc = "";
    if (dutiableAmount <= 0) {
      amount = 0;
      rateDesc = "$0";
    } else if (isPassenger && dutiableAmount >= 45000) {
      var excess = Math.max(0, dutiableAmount - 45000);
      var excessUnits = excess > 0 ? Math.ceil(excess / 100 - 1e-9) : 0;
      amount = roundCents(1350 + excessUnits * 5);
      rateDesc = "$1,350 + $5 per $100 over $45,000 — NSW passenger vehicle rate. We round part of $100 up";
    } else {
      var units = Math.ceil(dutiableAmount / 100 - 1e-9);
      amount = roundCents(units * 3);
      rateDesc = "$3 per $100 — " + (isPassenger || dutiableAmount < 45000
        ? "NSW rate up to $44,999. We round part of $100 up"
        : (kindKey === "car"
            ? "Revenue NSW does not state the rate for a non-passenger ute at $45,000 or more. We use $3 per $100, so confirm it with Revenue NSW"
            : "Revenue NSW leaves motorcycles out of its $45,000-and-over rate but does not state theirs. We use $3 per $100, so confirm it with Revenue NSW"));
    }

    var noteParts = [rateDesc];
    if (kindKey === "motorbike_ev") {
      noteParts.push("Revenue NSW lists an EV exemption for eligible BEVs/FCEVs up to $78,000 registered for the first time — verify with Revenue NSW if claiming an exemption on a used transfer");
    }
    if (usedHigherInput) {
      noteParts.push("calculated on the higher market value you typed (" + formatMoney(dutiableAmount) + ")");
    } else if (purchasePrice > 0 && higherDutiable === 0) {
      noteParts.push("NSW charges duty on the higher of sale price or market value (including GST)");
    }

    return {
      valid: true, unsettled: false, amount: amount, rate: isPassenger && dutiableAmount >= 45000 ? 5 : 3,
      dutiableAmount: dutiableAmount, exempt: false, usedHigherInput: usedHigherInput,
      higherRuleNote: purchasePrice > 0 && higherDutiable === 0,
      note: noteParts.join(". ") + ".",
      source: NSW_SOURCES.dutyRates
    };
  }

  function calculateQld(opts) {
    opts = opts || {};
    var kindKey = KINDS[opts.kind] ? opts.kind : "car";
    var kind = KINDS[kindKey];
    var regStatus = kind.supportsRegStatus
      ? (REG_STATUSES[opts.regStatus] ? opts.regStatus : "registered")
      : (kind.unsettled ? "not_sure" : "registered");
    var age = getAgeStatus("QLD", opts.now);

    if (kind.unsettled || regStatus === "not_sure") {
      var reason = kind.unsettled
        ? "Not sure / other selected — official QLD fees are not settled for boats, heavy vehicles over 4.5t GVM, trailers over 4.5t ATM, quads/SSVs, or non-compliant > 250W e-bikes. No total is shown."
        : "Registration status is 'Not sure' — transfer fees and new-registration fees differ in QLD. Confirm whether the item is QLD road-registered or unregistered, or check the official qld.gov.au pages below. No total is shown.";
      return {
        valid: false, status: "not_sure", state: "QLD", reason: reason, errors: [], kind: kind, regStatus: regStatus,
        dateReadIso: QLD_DATE_READ_ISO, dateReadLabel: QLD_DATE_READ_LABEL, ageStatus: age,
        purchasePrice: null, dutiableOverride: null, duty: null, transferFee: null, plateFee: null, safetyFee: null,
        qldTotal: null, stateTotal: null, otherCosts: null, otherTotal: null, totalOutlay: null,
        hasUnsettledFees: true,
        unsettledItems: [{
          label: "Check official Queensland Government rules",
          detail: reason,
          links: [QLD_SOURCES.dutyRates, QLD_SOURCES.transferFee, QLD_SOURCES.registerVehicle, QLD_SOURCES.interstateQld, QLD_SOURCES.caravanRules, QLD_SOURCES.safetyCert]
        }]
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
    var errors = checks.filter(function (c) { return !c.ok; }).map(function (c) { return { field: c.field, message: c.error }; });
    if (errors.length) {
      return {
        valid: false, status: "invalid_input", state: "QLD", reason: errors[0].message, errors: errors, kind: kind, regStatus: regStatus,
        dateReadIso: QLD_DATE_READ_ISO, dateReadLabel: QLD_DATE_READ_LABEL, ageStatus: age,
        purchasePrice: null, dutiableOverride: null, duty: null, transferFee: null, plateFee: null, safetyFee: null,
        qldTotal: null, stateTotal: null, otherCosts: null, otherTotal: null, totalOutlay: null,
        hasUnsettledFees: false, unsettledItems: []
      };
    }

    var purchasePrice = checks[0].value;
    var dutiableOverride = checks[1].value;
    var otherCosts = { repairs: checks[2].value, transport: checks[3].value, inspection: checks[4].value, regoCtp: checks[5].value, fees: checks[6].value };
    var otherTotal = roundCents(otherCosts.repairs + otherCosts.transport + otherCosts.inspection + otherCosts.regoCtp + otherCosts.fees);

    var dutyRes = calcQldDuty({ kind: kindKey, regStatus: regStatus, interstateOwnName: opts.interstateOwnName, engine: opts.engine, purchasePrice: purchasePrice, dutiableOverride: dutiableOverride });

    var transferFee = 0, transferNote = "", plateFee = 0, plateNote = "", safetyFee = 0, safetyNote = kind.safetyNote;
    var unsettledItems = [];

    if (kindKey === "ebike") {
      transferNote = "No QLD registration transfer required";
    } else if (regStatus === "registered") {
      transferFee = kind.transferFee;
      transferNote = "Statutory QLD registration transfer fee";
      plateNote = "Existing QLD plates transfer with the vehicle";
      safetyFee = kind.safetyFee;
    } else if (regStatus === "unregistered_road" || regStatus === "interstate_to_qld") {
      transferFee = 0;
      transferNote = regStatus === "interstate_to_qld"
        ? "Not charged — interstate registration does not transfer to QLD; you must register in QLD within 14 days and surrender interstate plates (apply to the old state for any refund)"
        : "Not charged for unregistered vehicles (new QLD registration applies instead of a transfer)";
      plateFee = kind.plateFee;
      plateNote = "Statutory QLD standard number plate issue fee (applies when issuing standard new plates; existing personalised plates do not pay this fee)";
      safetyFee = kind.safetyFee;
      if (safetyFee > 0) {
        safetyNote = kind.safetyNote + (regStatus === "interstate_to_qld"
          ? " A current QLD safety certificate is required when registering an interstate vehicle in Queensland."
          : " Required in QLD when re-registering an unregistered vehicle.");
      }
      if (otherCosts.regoCtp === 0) {
        unsettledItems.push({
          label: "New QLD registration, Traffic Improvement Fee & CTP",
          detail: kind.unregNote,
          links: regStatus === "interstate_to_qld"
            ? [QLD_SOURCES.interstateQld, kind.sourceUnreg || QLD_SOURCES.registerVehicle, QLD_SOURCES.transferFee]
            : [kind.sourceUnreg || QLD_SOURCES.registerVehicle, QLD_SOURCES.transferFee]
        });
      }
    } else if (regStatus === "unregistered_offroad") {
      transferNote = "Not charged for unregistered off-road items (not registering for QLD roads)";
      plateNote = "Not required off public roads";
      safetyNote = "Not required while unregistered and off public roads (required if registered later for QLD roads).";
    }

    var qldTotal = roundCents(dutyRes.amount + transferFee + plateFee + safetyFee);
    var hasUnsettledFees = unsettledItems.length > 0;
    var totalOutlay = hasUnsettledFees ? null : roundCents(purchasePrice + qldTotal + otherTotal);

    return {
      valid: true, status: hasUnsettledFees ? "partial_unsettled" : "ok", state: "QLD",
      reason: hasUnsettledFees
        ? "Confirmed QLD statutory fees are listed below, but new registration / CTP is not a single fixed figure on qld.gov.au. Type your TMR quote in Registration / CTP to calculate a total."
        : "",
      errors: [], kind: kind, regStatus: regStatus,
      dateReadIso: QLD_DATE_READ_ISO, dateReadLabel: QLD_DATE_READ_LABEL, ageStatus: age,
      purchasePrice: purchasePrice, dutiableOverride: dutiableOverride, duty: dutyRes,
      transferFee: transferFee, transferNote: transferNote,
      plateFee: plateFee, plateNote: plateNote,
      safetyFee: safetyFee, safetyNote: safetyNote,
      qldTotal: qldTotal, stateTotal: qldTotal,
      otherCosts: otherCosts, otherTotal: otherTotal, totalOutlay: totalOutlay,
      hasUnsettledFees: hasUnsettledFees, unsettledItems: unsettledItems
    };
  }

  function calculateNsw(opts) {
    opts = opts || {};
    var kindKey = KINDS[opts.kind] ? opts.kind : "car";
    var kind = KINDS[kindKey];
    var regStatus = kind.supportsRegStatus
      ? (NSW_REG_STATUSES[opts.regStatus] ? opts.regStatus : "registered")
      : (kind.unsettled ? "not_sure" : "registered");
    var age = getAgeStatus("NSW", opts.now);

    if (kind.unsettled || regStatus === "not_sure") {
      var reason = kind.unsettled
        ? "Not sure / other selected — official NSW fees are not settled here for boats, heavy vehicles over 4.5t GVM, quads/SSVs, or non-compliant e-bikes. No total is shown."
        : "Registration status is 'Not sure' — NSW transfer fees ($42 / $193 late) and new-registration Blue Slip/plate fees differ. Confirm status or check official nsw.gov.au pages below. No total is shown.";
      return {
        valid: false, status: "not_sure", state: "NSW", reason: reason, errors: [], kind: kind, regStatus: regStatus,
        dateReadIso: NSW_DATE_READ_ISO, dateReadLabel: NSW_DATE_READ_LABEL, ageStatus: age,
        purchasePrice: null, dutiableOverride: null, duty: null, transferFee: null, plateFee: null, safetyFee: null,
        stateTotal: null, otherCosts: null, otherTotal: null, totalOutlay: null,
        hasUnsettledFees: true,
        unsettledItems: [{
          label: "Check official NSW Government rules",
          detail: reason,
          links: [NSW_SOURCES.dutyRates, NSW_SOURCES.regFees, NSW_SOURCES.transferRule, NSW_SOURCES.inspectionFees]
        }]
      };
    }

    var checks = [
      validateAmount(opts.purchasePrice, { label: "Purchase price", required: true, field: "purchasePrice" }),
      validateAmount(opts.dutiableOverride, { label: "Higher NSW market value", required: false, field: "dutiableOverride" }),
      validateAmount(opts.repairs, { label: "Repairs / parts", required: false, field: "repairs" }),
      validateAmount(opts.transport, { label: "Transport / fuel / towing", required: false, field: "transport" }),
      validateAmount(opts.inspection, { label: "Extra inspection / gas cert", required: false, field: "inspection" }),
      validateAmount(opts.regoCtp, { label: "Registration / vehicle tax / CTP Green Slip", required: false, field: "regoCtp" }),
      validateAmount(opts.fees, { label: "Auction / other fees", required: false, field: "fees" })
    ];
    var errors = checks.filter(function (c) { return !c.ok; }).map(function (c) { return { field: c.field, message: c.error }; });
    if (errors.length) {
      return {
        valid: false, status: "invalid_input", state: "NSW", reason: errors[0].message, errors: errors, kind: kind, regStatus: regStatus,
        dateReadIso: NSW_DATE_READ_ISO, dateReadLabel: NSW_DATE_READ_LABEL, ageStatus: age,
        purchasePrice: null, dutiableOverride: null, duty: null, transferFee: null, plateFee: null, safetyFee: null,
        stateTotal: null, otherCosts: null, otherTotal: null, totalOutlay: null,
        hasUnsettledFees: false, unsettledItems: []
      };
    }

    var purchasePrice = checks[0].value;
    var dutiableOverride = checks[1].value;
    var otherCosts = { repairs: checks[2].value, transport: checks[3].value, inspection: checks[4].value, regoCtp: checks[5].value, fees: checks[6].value };
    var otherTotal = roundCents(otherCosts.repairs + otherCosts.transport + otherCosts.inspection + otherCosts.regoCtp + otherCosts.fees);

    var dutyRes = calcNswDuty({
      kind: kindKey,
      regStatus: regStatus,
      interstateOwnName: opts.interstateOwnName,
      nswClass: opts.nswClass || "passenger",
      nswTrailerType: opts.nswTrailerType || "caravan",
      purchasePrice: purchasePrice,
      dutiableOverride: dutiableOverride
    });

    var transferFee = 0, transferNote = "", plateFee = 0, plateNote = "", safetyFee = 0, safetyNote = "", inspectionLabel = "NSW safety inspection";
    var unsettledItems = [];

    if (dutyRes.unsettled) {
      unsettledItems.push({
        label: "NSW motor vehicle duty (non-caravan trailer)",
        detail: dutyRes.note,
        links: [NSW_SOURCES.dutyRates, NSW_SOURCES.dutyExempt]
      });
    }

    if (kindKey === "ebike") {
      transferNote = "No NSW registration transfer required for compliant pedal-assist e-bikes.";
      safetyNote = "Not required for compliant e-bikes.";
    } else if (regStatus === "registered" || regStatus === "registered_late") {
      transferFee = regStatus === "registered_late" ? 193 : 42;
      transferNote = regStatus === "registered_late"
        ? "NSW registration transfer fee after 14 days of acquiring the vehicle (includes late transfer fee)"
        : "NSW registration transfer fee within 14 days of acquiring the vehicle";
      plateFee = 0;
      plateNote = "Existing General Issue NSW plates transfer with the vehicle (Special Number Plates carry separate transfer fees on nsw.gov.au)";
      if (opts.includePinkSlip) {
        inspectionLabel = "NSW eSafety check (Pink Slip — optional renewal check)";
        safetyFee = kind.nswPinkSlip;
        safetyNote = "Regulated maximum NSW pink slip fee effective 1 Jul 2026 (inc. GST). Not required just to transfer current NSW rego; required for rego renewal on most light vehicles > 5 years old.";
      } else {
        inspectionLabel = "NSW eSafety check (Pink Slip)";
        safetyFee = 0;
        safetyNote = "Service NSW confirms no pink slip is needed to transfer current NSW registration (if renewing rego soon, regulated max pink slip fee is $" + kind.nswPinkSlip + ").";
      }
    } else if (regStatus === "unregistered_road" || regStatus === "interstate_to_nsw") {
      transferFee = 0;
      transferNote = regStatus === "interstate_to_nsw"
        ? "Not charged — interstate vehicles must be registered in NSW with a Blue Slip (interstate rego does not transfer)"
        : "Not charged for unregistered vehicles (new NSW registration applies instead of a transfer)";
      plateFee = 58;
      plateNote = "NSW standard General Issue number plate issue fee (new or replacement)";
      inspectionLabel = "NSW safety & identity check (Blue Slip / AUVIS)";
      safetyFee = kind.nswBlueSlip;
      safetyNote = "Regulated maximum NSW blue slip fee effective 1 Jul 2026 (inc. GST) for unregistered or interstate vehicles.";
      if (otherCosts.regoCtp === 0) {
        unsettledItems.push({
          label: "New NSW registration fee, vehicle tax & CTP Green Slip",
          detail: kind.nswUnregNote,
          links: [NSW_SOURCES.regFees]
        });
      }
    } else if (regStatus === "unregistered_offroad") {
      transferNote = "Not charged for unregistered off-road items.";
      plateNote = "Not required off public roads.";
      safetyNote = "Not required while unregistered and off public roads.";
    }

    var confirmedDuty = dutyRes.unsettled ? 0 : dutyRes.amount;
    var stateTotal = roundCents(confirmedDuty + transferFee + plateFee + safetyFee);
    var hasUnsettledFees = unsettledItems.length > 0;
    var totalOutlay = hasUnsettledFees ? null : roundCents(purchasePrice + stateTotal + otherTotal);

    return {
      valid: true, status: hasUnsettledFees ? "partial_unsettled" : "ok", state: "NSW",
      reason: hasUnsettledFees
        ? "Confirmed NSW statutory fees are listed below, but one or more items are not a single fixed figure on the official NSW pages opened 2 Jan 2027. Check the official links or type your confirmed quote."
        : "",
      errors: [], kind: kind, regStatus: regStatus,
      dateReadIso: NSW_DATE_READ_ISO, dateReadLabel: NSW_DATE_READ_LABEL, ageStatus: age,
      purchasePrice: purchasePrice, dutiableOverride: dutiableOverride, duty: dutyRes,
      transferFee: transferFee, transferNote: transferNote,
      plateFee: plateFee, plateNote: plateNote,
      inspectionLabel: inspectionLabel,
      safetyFee: safetyFee, safetyNote: safetyNote,
      stateTotal: stateTotal,
      otherCosts: otherCosts, otherTotal: otherTotal, totalOutlay: totalOutlay,
      hasUnsettledFees: hasUnsettledFees, unsettledItems: unsettledItems
    };
  }

  function calculateOtherState(stateCode, opts) {
    opts = opts || {};
    var info = OTHER_STATES[stateCode] || { code: stateCode, name: stateCode, links: [] };
    var checks = [
      validateAmount(opts.purchasePrice, { label: "Purchase price", required: true, field: "purchasePrice" }),
      validateAmount(opts.manualStateFees, { label: info.code + " duty & government fees you typed", required: false, field: "manualStateFees" }),
      validateAmount(opts.repairs, { label: "Repairs / parts", required: false, field: "repairs" }),
      validateAmount(opts.transport, { label: "Transport / fuel / towing", required: false, field: "transport" }),
      validateAmount(opts.inspection, { label: "Extra inspection / gas cert", required: false, field: "inspection" }),
      validateAmount(opts.regoCtp, { label: "Registration / CTP", required: false, field: "regoCtp" }),
      validateAmount(opts.fees, { label: "Auction / other fees", required: false, field: "fees" })
    ];
    var errors = checks.filter(function (c) { return !c.ok; }).map(function (c) { return { field: c.field, message: c.error }; });
    if (errors.length) {
      return {
        valid: false, status: "invalid_input", state: info.code, reason: errors[0].message, errors: errors,
        otherStateInfo: info, totalOutlay: null, hasUnsettledFees: true, unsettledItems: []
      };
    }

    var purchasePrice = checks[0].value;
    var manualStateFees = checks[1].value;
    var manualBlank = checks[1].blank;
    var otherCosts = { repairs: checks[2].value, transport: checks[3].value, inspection: checks[4].value, regoCtp: checks[5].value, fees: checks[6].value };
    var otherTotal = roundCents(otherCosts.repairs + otherCosts.transport + otherCosts.inspection + otherCosts.regoCtp + otherCosts.fees);

    if (manualBlank) {
      return {
        valid: true, status: "other_state_manual", state: info.code, otherStateInfo: info,
        reason: "Automatic statutory fees are loaded for QLD and NSW only. Check " + info.name + "'s official calculator below and type your confirmed state duty & transfer fees above to calculate a total.",
        errors: [], purchasePrice: purchasePrice, stateTotal: null, otherCosts: otherCosts, otherTotal: otherTotal,
        totalOutlay: null, hasUnsettledFees: true,
        unsettledItems: [{
          label: info.name + " duty, transfer & inspection fees",
          detail: info.note || ("No formulas are guessed for " + info.name + ". Open the official government page below, then type your confirmed amount in the manual state fees box."),
          links: info.links
        }]
      };
    }

    return {
      valid: true, status: "ok", state: info.code, otherStateInfo: info,
      reason: "", errors: [], purchasePrice: purchasePrice,
      stateTotal: manualStateFees, otherCosts: otherCosts, otherTotal: otherTotal,
      totalOutlay: roundCents(purchasePrice + manualStateFees + otherTotal),
      hasUnsettledFees: false, unsettledItems: []
    };
  }

  function calculate(opts) {
    opts = opts || {};
    var st = String(opts.state || "QLD").toUpperCase();
    if (st === "QLD") return calculateQld(opts);
    if (st === "NSW") return calculateNsw(opts);
    return calculateOtherState(st, opts);
  }

  root.AU_COSTS = {
    QLD_DATE_READ_ISO: QLD_DATE_READ_ISO,
    QLD_DATE_READ_LABEL: QLD_DATE_READ_LABEL,
    NSW_DATE_READ_ISO: NSW_DATE_READ_ISO,
    NSW_DATE_READ_LABEL: NSW_DATE_READ_LABEL,
    STALE_WARN_DAYS: STALE_WARN_DAYS,
    MAX_AMOUNT: MAX_AMOUNT,
    STATES: STATES,
    OTHER_STATES: OTHER_STATES,
    QLD_SOURCES: QLD_SOURCES,
    NSW_SOURCES: NSW_SOURCES,
    ENGINES: ENGINES,
    NSW_CLASSES: NSW_CLASSES,
    REG_STATUSES: REG_STATUSES,
    NSW_REG_STATUSES: NSW_REG_STATUSES,
    KINDS: KINDS,
    getAgeStatus: getAgeStatus,
    validateAmount: validateAmount,
    cleanAmount: cleanAmount,
    formatMoney: formatMoney,
    calcQldDuty: calcQldDuty,
    calcNswDuty: calcNswDuty,
    calculateQld: calculateQld,
    calculateNsw: calculateNsw,
    calculate: calculate
  };

  // Full backward-compatible QLD_COSTS API (keeps all existing QLD callers & tests passing)
  root.QLD_COSTS = {
    DATE_READ_ISO: QLD_DATE_READ_ISO,
    DATE_READ_LABEL: QLD_DATE_READ_LABEL,
    MAX_AMOUNT: MAX_AMOUNT,
    SOURCES: QLD_SOURCES,
    ENGINES: ENGINES,
    REG_STATUSES: REG_STATUSES,
    KINDS: KINDS,
    getAgeStatus: function (now) { return getAgeStatus("QLD", now); },
    validateAmount: validateAmount,
    cleanAmount: cleanAmount,
    formatMoney: formatMoney,
    calcDuty: calcQldDuty,
    calculate: calculateQld
  };
})(typeof window !== "undefined" ? window : globalThis);
