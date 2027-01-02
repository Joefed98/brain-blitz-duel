/* Built by build-look.ts from the game's own signed drawing (src/lib/arcade/chargebankLook2.renderer.ts). Do not edit. */
(() => {
  var __defProp = Object.defineProperty;
  var __returnValue = (v) => v;
  function __exportSetter(name, newValue) {
    this[name] = __returnValue.bind(null, newValue);
  }
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, {
        get: all[name],
        enumerable: true,
        configurable: true,
        set: __exportSetter.bind(all, name)
      });
  };

  // ../../../src/lib/arcade/chargebankLook2.renderer.ts
  var exports_chargebankLook2_renderer = {};
  __export(exports_chargebankLook2_renderer, {
    CB2_WORLD: () => CB2_WORLD,
    CB_FINISH_LOSS_MS: () => CB_FINISH_LOSS_MS,
    CB_FINISH_WIN_MS: () => CB_FINISH_WIN_MS,
    cbLook2Layout: () => cbLook2Layout,
    cbLook2Zones: () => cbLook2Zones,
    chargebank2HoldMs: () => chargebank2HoldMs,
    chargebank2Scene: () => chargebank2Scene,
    chargebankOutcome: () => chargebankOutcome,
    dim: () => dim,
    drawChargebank2: () => drawChargebank2,
    frontParts: () => frontParts,
    lights: () => lights,
    lit: () => lit,
    litKept: () => litKept,
    lossFinish: () => lossFinish,
    paintBank: () => paintBank,
    paintBar: () => paintBar,
    paintBraid: () => paintBraid,
    paintCells: () => paintCells,
    paintCharge: () => paintCharge,
    paintChevrons: () => paintChevrons,
    paintConsole: () => paintConsole,
    paintDeadLamp: () => paintDeadLamp,
    paintFault: () => paintFault,
    paintFront: () => paintFront,
    paintLamps: () => paintLamps,
    paintRing: () => paintRing,
    poly: () => poly,
    rays: () => rays,
    ringLight: () => ringLight,
    runs: () => runs,
    sheet: () => sheet,
    strike: () => strike,
    winFinish: () => winFinish,
    words: () => words
  });

  // ../../../src/lib/arcade/joulzArt.renderer.ts
  var exports_joulzArt_renderer = {};
  __export(exports_joulzArt_renderer, {
    JZ_FONT: () => JZ_FONT,
    TAU: () => TAU,
    additive: () => additive,
    boltMark: () => boltMark,
    boltPath: () => boltPath,
    clamp: () => clamp,
    clamp01: () => clamp01,
    cutRect: () => cutRect,
    dash: () => dash,
    discharge: () => discharge,
    drawSprite: () => drawSprite,
    easeIn: () => easeIn,
    easeInOut: () => easeInOut,
    easeOut: () => easeOut,
    flare: () => flare,
    glow: () => glow,
    hash: () => hash,
    lerp: () => lerp,
    linear: () => linear,
    needles: () => needles,
    polygon: () => polygon,
    pulse: () => pulse,
    radial: () => radial,
    rgba: () => rgba,
    ringPath: () => ringPath,
    rrect: () => rrect,
    screenScale: () => screenScale,
    screenScaleY: () => screenScaleY,
    shards: () => shards,
    softLight: () => softLight,
    span: () => span,
    sprite: () => sprite,
    strokeLight: () => strokeLight,
    trace: () => trace
  });

  // ../../../src/lib/arcade/joulzKept.renderer.ts
  var exports_joulzKept_renderer = {};
  __export(exports_joulzKept_renderer, {
    boltsIn: () => boltsIn,
    keepIn: () => keepIn,
    lay: () => lay,
    newBolts: () => newBolts,
    stamp: () => stamp
  });

  // stub:@/lib/fx/lowEnd
  var arcadeCanvasRatio = () => globalThis.LOOK_RATIO ?? 2;
  var arcadeReducedEffects = () => Boolean(globalThis.LOOK_LOW);

  // stub:@/lib/roundEnd/moment
  var roundEndNow = () => null;
  var roundEndProgress = () => 0;

  // stub:@/lib/roundEnd/types
  var WIN_SCORE = 150;

  // stub:./art.renderer
  var reducedMotion = () => Boolean(globalThis.LOOK_STILL);

  // ../../../src/lib/arcade/engine.ts
  var TICKS_PER_SECOND = 60;
  var TICK_MS = 1000 / TICKS_PER_SECOND;
  function clampInt(value, low, high) {
    return value < low ? low : value > high ? high : value;
  }
  function rngStep(state) {
    return state + 1831565813 | 0;
  }
  function rngValue(state) {
    let t = state | 0;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return (t ^ t >>> 14) >>> 0;
  }
  function rngBelow(state, bound) {
    const next = rngStep(state);
    const value = bound <= 1 ? 0 : rngValue(next) % bound;
    return { state: next, value };
  }
  var ZERO = [0, 0];
  function inputRange(k, a = ZERO, b = ZERO, c = ZERO, d = ZERO) {
    return { k, a, b, c, d };
  }

  // ../../../src/lib/arcade/arcadeStandard.ts
  var STD_MAX = 200;
  function stdSpecPart(spec, key) {
    const p = spec.parts.find((q) => q.key === key);
    if (!p)
      throw new Error(`arcadeStandard: ${spec.field} has no part ${key}`);
    return p;
  }
  function stdLine(max, got, of) {
    if (of <= 0)
      return 0;
    const g = clampInt(Math.trunc(got), 0, of);
    return Math.floor(max * g / of);
  }
  function stdFinal(sum, acted) {
    if (!acted)
      return 0;
    return clampInt(sum, 1, STD_MAX);
  }
  function stdPart(spec, key, points, detail) {
    const s = stdSpecPart(spec, key);
    return { key, label: s.label, detail, points: clampInt(points, 0, s.max), max: s.max };
  }
  function stdSum(parts) {
    let total = 0;
    for (const p of parts)
      total += p.points;
    return total;
  }
  function stdScore(parts, acted) {
    return stdFinal(stdSum(parts), acted);
  }

  // ../../../src/lib/arcade/cards/cards.ts
  function hashInts(values, start = 2166136261) {
    let h = start >>> 0;
    for (const v of values) {
      h ^= v & 65535;
      h = Math.imul(h, 16777619) >>> 0;
      h ^= v >>> 16 & 65535;
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }

  // ../../../src/lib/arcade/chargebankLevels.ts
  var CB_LEVELS = {
    easy: {
      leak0: 8,
      leak1: 11,
      pip0: 60,
      pip1: 36,
      hold0: 26,
      hold1: 18,
      feintFrom: 24 * 60,
      feintPct0: 15,
      feintPct1: 25,
      calmFirst: [210, 270],
      calmSurge0: [210, 330],
      calmSurge1: [120, 210],
      calmFizzle0: [150, 270],
      calmFizzle1: [90, 180],
      multTicks: 600,
      bankFull: 28000,
      depositFull: 3700,
      pressureFull: 9
    },
    normal: {
      leak0: 12,
      leak1: 16,
      pip0: 51,
      pip1: 27,
      hold0: 20,
      hold1: 14,
      feintFrom: 16 * 60,
      feintPct0: 20,
      feintPct1: 40,
      calmFirst: [192, 270],
      calmSurge0: [192, 312],
      calmSurge1: [90, 168],
      calmFizzle0: [144, 264],
      calmFizzle1: [84, 156],
      multTicks: 600,
      bankFull: 27000,
      depositFull: 3700,
      pressureFull: 9
    },
    hard: {
      leak0: 14,
      leak1: 19,
      pip0: 44,
      pip1: 24,
      hold0: 17,
      hold1: 12,
      feintFrom: 12 * 60,
      feintPct0: 30,
      feintPct1: 45,
      calmFirst: [180, 240],
      calmSurge0: [168, 276],
      calmSurge1: [84, 150],
      calmFizzle0: [126, 228],
      calmFizzle1: [72, 138],
      multTicks: 600,
      bankFull: 25000,
      depositFull: 3700,
      pressureFull: 10
    },
    expert: {
      leak0: 16,
      leak1: 22,
      pip0: 38,
      pip1: 21,
      hold0: 14,
      hold1: 10,
      feintFrom: 8 * 60,
      feintPct0: 35,
      feintPct1: 50,
      calmFirst: [168, 222],
      calmSurge0: [150, 246],
      calmSurge1: [78, 138],
      calmFizzle0: [108, 198],
      calmFizzle1: [66, 126],
      multTicks: 600,
      bankFull: 24000,
      depositFull: 3700,
      pressureFull: 10
    }
  };
  var CB2_TUNE = {
    openEnd: 15 * 60,
    middleEnd: 45 * 60,
    multTicks: 10 * 60,
    gainOn: 600,
    gainNear: 300,
    pulseLead: 45,
    beatLeast: 20,
    openReal: 1,
    alikeMost: 2,
    longHold: 11 * 60
  };
  var CB2_LEVELS = {
    easy: {
      pulse0: 40,
      pulse1: 33,
      pulseVary: 0,
      onTicks: 7,
      nearTicks: 13,
      leak: 1,
      pip0: 66,
      pip1: 54,
      pipVary: 0,
      window0: 48,
      window1: 42,
      openWarnings: 2,
      middleWarnings: 5,
      lastWarnings: 3,
      middleReal: [2, 3],
      lastReal: [0, 1],
      calmLeast: 110,
      calmLeastLast: 70,
      linkPct: 0,
      temptAt: null,
      labelled: true,
      targetPct: 80
    },
    normal: {
      pulse0: 34,
      pulse1: 27,
      pulseVary: 6,
      onTicks: 5,
      nearTicks: 10,
      leak: 2,
      pip0: 54,
      pip1: 42,
      pipVary: 5,
      window0: 36,
      window1: 30,
      openWarnings: 2,
      middleWarnings: 6,
      lastWarnings: 4,
      middleReal: [2, 4],
      lastReal: [1, 2],
      calmLeast: 90,
      calmLeastLast: 50,
      linkPct: 0,
      temptAt: null,
      labelled: false,
      targetPct: 86
    },
    hard: {
      pulse0: 31,
      pulse1: 24,
      pulseVary: 14,
      onTicks: 4,
      nearTicks: 9,
      leak: 3,
      pip0: 48,
      pip1: 36,
      pipVary: 10,
      window0: 30,
      window1: 25,
      openWarnings: 2,
      middleWarnings: 7,
      lastWarnings: 5,
      middleReal: [3, 4],
      lastReal: [1, 3],
      calmLeast: 70,
      calmLeastLast: 36,
      linkPct: 15,
      temptAt: 4,
      labelled: false,
      targetPct: 88
    },
    expert: {
      pulse0: 29,
      pulse1: 22,
      pulseVary: 18,
      onTicks: 4,
      nearTicks: 8,
      leak: 3,
      pip0: 44,
      pip1: 32,
      pipVary: 16,
      window0: 26,
      window1: 21,
      openWarnings: 2,
      middleWarnings: 8,
      lastWarnings: 5,
      middleReal: [3, 5],
      lastReal: [1, 3],
      calmLeast: 60,
      calmLeastLast: 30,
      linkPct: 35,
      temptAt: 4,
      labelled: false,
      targetPct: 90
    }
  };
  var GAINS3 = { gainOn: 720, gainEarly: 280, gainLate: 440 };
  var CB3_LEVELS = {
    easy: { ...CB2_LEVELS.easy, pulse0: 48, pulse1: 40, pulseVary: 0, onTicks: 12, nearTicks: 18, temptAt: null, feel: { onEarly: 8, onLate: 12, nearEarly: 13, nearLate: 18, ...GAINS3 } },
    normal: { ...CB2_LEVELS.normal, pulse0: 42, pulse1: 32, pulseVary: 0, onTicks: 9, nearTicks: 14, temptAt: null, feel: { onEarly: 6, onLate: 9, nearEarly: 10, nearLate: 14, ...GAINS3 } },
    hard: { ...CB2_LEVELS.hard, pulse0: 37, pulse1: 28, pulseVary: 0, onTicks: 7, nearTicks: 12, temptAt: null, feel: { onEarly: 5, onLate: 7, nearEarly: 8, nearLate: 12, ...GAINS3 } },
    expert: { ...CB2_LEVELS.expert, pulse0: 33, pulse1: 24, pulseVary: 0, onTicks: 6, nearTicks: 10, temptAt: null, feel: { onEarly: 4, onLate: 6, nearEarly: 7, nearLate: 10, ...GAINS3 } }
  };

  // ../../../src/lib/arcade/chargebank.ts
  var BANK_REV = 1;
  var CB_RUN_TICKS = 60 * 60;
  var CB_INPUT_CHARGE = 1;
  var CB_INPUT_BANK = 2;
  var CB_CMAX = 1e4;
  var CB_TAP_HI = 500;
  var CB_TAP_LO = 100;
  var CB_TAP_GAP = 6;
  var CB_SEAL_TICKS = 30;
  var CB_SURGE_TICKS = 33;
  var CB_LIGHTS = 3;
  var CB_MULT_MIN = 100;
  var CB_MULT_MAX = 600;
  var CB_CLUTCH_NUM = 5;
  var CB_CLUTCH_DEN = 4;
  function cbNum(value) {
    const v = Math.trunc(value);
    const digits = String(Math.abs(v));
    let out = "";
    for (let i = 0;i < digits.length; i++) {
      if (i > 0 && (digits.length - i) % 3 === 0)
        out += ",";
      out += digits[i];
    }
    return v < 0 ? `-${out}` : out;
  }
  var CB_CORE_MAX = 130;
  var CB_CLUTCH_MAX = 40;
  var CB_CLUTCH_TYPICAL = 9;
  var CB_DEPOSIT_MAX = 15;
  var CB_PRESSURE_MAX = 15;
  var CHARGEBANK_STD_SPEC = {
    field: "bankRev",
    rev: BANK_REV,
    parts: [
      { key: "core", label: "Banked", max: CB_CORE_MAX, of: CB_LEVELS.normal.bankFull, item: "point", how: `bank ${cbNum(CB_LEVELS.normal.bankFull)} points for all of it` },
      { key: "clutch", label: "Clutch banks", max: CB_CLUTCH_MAX, of: CB_CLUTCH_TYPICAL, item: "clutch bank", how: "an equal share for each surge you bank after its third light, before it hits" },
      { key: "deposit", label: "Biggest deposit", max: CB_DEPOSIT_MAX, of: CB_LEVELS.normal.depositFull, item: "point", how: `one deposit of ${cbNum(CB_LEVELS.normal.depositFull)} for all of it` },
      { key: "pressure", label: "Banked under pressure", max: CB_PRESSURE_MAX, of: CB_LEVELS.normal.pressureFull, item: "deposit", how: `${CB_LEVELS.normal.pressureFull} deposits while a warning light is lit for all of it` }
    ]
  };
  function cbLerp(a, b, tick) {
    const t = clampInt(tick, 0, CB_RUN_TICKS);
    return a + Math.trunc((b - a) * t / CB_RUN_TICKS);
  }
  function drawRange(rng, lo, hi) {
    const r = rngBelow(rng, Math.max(1, hi - lo + 1));
    return { rng: r.state, value: lo + r.value };
  }
  function cbScheduleSeed(seed) {
    return hashInts([seed | 0, 27746]) | 0;
  }
  function cbSchedule(seed, lv) {
    let rng = cbScheduleSeed(seed);
    const out = [];
    let t = 0;
    let prev = "start";
    for (let guard = 0;guard < 200; guard++) {
      const span = prev === "start" ? lv.calmFirst : null;
      let lo;
      let hi;
      if (span) {
        lo = span[0];
        hi = span[1];
      } else {
        const a = prev === "surge" ? lv.calmSurge0 : lv.calmFizzle0;
        const b = prev === "surge" ? lv.calmSurge1 : lv.calmFizzle1;
        lo = cbLerp(a[0], b[0], t);
        hi = cbLerp(a[1], b[1], t);
      }
      let r = drawRange(rng, lo, hi);
      rng = r.rng;
      const l1 = t + r.value;
      if (l1 >= CB_RUN_TICKS)
        break;
      r = drawRange(rng, 90, 110);
      rng = r.rng;
      const pip = Math.max(8, Math.trunc(cbLerp(lv.pip0, lv.pip1, l1) * r.value / 100));
      let feint = false;
      if (l1 >= lv.feintFrom) {
        r = drawRange(rng, 0, 99);
        rng = r.rng;
        feint = r.value < cbLerp(lv.feintPct0, lv.feintPct1, l1);
      }
      let count = CB_LIGHTS;
      if (feint) {
        r = drawRange(rng, 1, 2);
        rng = r.rng;
        count = r.value;
      }
      const lights = [];
      for (let i = 0;i < count; i++)
        lights.push(l1 + i * pip);
      const last = lights[lights.length - 1];
      if (feint) {
        const end = last + pip;
        out.push({ start: t, lights, end, surge: false });
        t = end;
        prev = "fizzle";
      } else {
        const end = last + cbLerp(lv.hold0, lv.hold1, last);
        out.push({ start: t, lights, end, surge: true });
        t = end + CB_SURGE_TICKS;
        prev = "surge";
      }
    }
    return out;
  }
  function cbClutchChances(cycles) {
    let n = 0;
    for (const c of cycles)
      if (c.surge && c.lights[CB_LIGHTS - 1] <= CB_RUN_TICKS)
        n++;
    return n;
  }
  function cbLevelOf(level) {
    return level === "easy" || level === "hard" || level === "expert" ? level : "normal";
  }
  function cbInit(seed, level) {
    const name = cbLevelOf(level);
    const lv = CB_LEVELS[name];
    const cycles = cbSchedule(seed, lv);
    return {
      tick: 0,
      rev: BANK_REV,
      seed: seed | 0,
      lv,
      level: name,
      cycles,
      ci: 0,
      charge: 0,
      held: 0,
      lastTap: -CB_TAP_GAP,
      sealUntil: 0,
      banked: 0,
      deposits: 0,
      clutches: 0,
      pressured: 0,
      biggest: 0,
      wipes: 0,
      lostWiped: 0,
      lostEnd: 0,
      taps: 0,
      deadTaps: 0,
      surges: 0,
      chances: cbClutchChances(cycles),
      acted: 0,
      ended: 0,
      lastBankTick: -1000,
      lastBankValue: 0,
      lastBankClutch: 0,
      lastWipeTick: -1000,
      lastWipeValue: 0
    };
  }
  function cbMult(held, multTicks) {
    const h = clampInt(held, 0, multTicks);
    return CB_MULT_MIN + Math.floor((CB_MULT_MAX - CB_MULT_MIN) * h * h / (multTicks * multTicks));
  }
  function cbValue(charge, held, multTicks) {
    return Math.floor(charge * cbMult(held, multTicks) / 1000);
  }
  function cbTapGain(charge) {
    return CB_TAP_HI - Math.floor((CB_TAP_HI - CB_TAP_LO) * clampInt(charge, 0, CB_CMAX) / CB_CMAX);
  }
  function cbLeak(lv, tick) {
    return cbLerp(lv.leak0, lv.leak1, tick);
  }
  function cbCycleAt(cycles, ci, t) {
    let i = clampInt(ci, 0, cycles.length);
    while (i < cycles.length) {
      const c = cycles[i];
      const next = c.surge ? c.end + CB_SURGE_TICKS : c.end;
      if (t < next)
        break;
      i++;
    }
    return i;
  }
  function cbPhase(cycles, ci, t) {
    const c = cycles[ci] ?? null;
    let fizzledAgo = null;
    const prev = ci > 0 ? cycles[ci - 1] : undefined;
    if (prev && !prev.surge && t - prev.end < 45)
      fizzledAgo = t - prev.end;
    if (!c)
      return { lit: 0, surge: false, clutch: false, fizzledAgo, surgeAge: 0, cycle: null };
    if (c.surge && t >= c.end)
      return { lit: 0, surge: true, clutch: false, fizzledAgo: null, surgeAge: t - c.end, cycle: c };
    let lit = 0;
    for (const l of c.lights)
      if (l <= t)
        lit++;
    return { lit, surge: false, clutch: c.surge && lit >= CB_LIGHTS, fizzledAgo, surgeAge: 0, cycle: c };
  }
  function step(s0, ev) {
    if (s0.ended)
      return s0;
    const t = s0.tick + 1;
    const s = { ...s0, tick: t, ci: cbCycleAt(s0.cycles, s0.ci, t) };
    const phase = cbPhase(s.cycles, s.ci, t);
    if (ev && (ev.k === CB_INPUT_CHARGE || ev.k === CB_INPUT_BANK)) {
      s.acted = 1;
      if (ev.k === CB_INPUT_CHARGE) {
        if (phase.surge || t < s.sealUntil || t - s.lastTap < CB_TAP_GAP)
          s.deadTaps += 1;
        else {
          if (s.charge === 0)
            s.held = 0;
          s.charge = Math.min(CB_CMAX, s.charge + cbTapGain(s.charge));
          s.lastTap = t;
          s.taps += 1;
        }
      } else if (s.charge > 0 && !phase.surge) {
        let value = cbValue(s.charge, s.held, s.lv.multTicks);
        const clutch = phase.clutch;
        if (clutch) {
          value = Math.floor(value * CB_CLUTCH_NUM / CB_CLUTCH_DEN);
          s.clutches += 1;
        }
        s.banked += value;
        s.deposits += 1;
        if (phase.lit > 0)
          s.pressured += 1;
        if (value > s.biggest)
          s.biggest = value;
        s.lastBankTick = t;
        s.lastBankValue = value;
        s.lastBankClutch = clutch ? 1 : 0;
        s.charge = 0;
        s.held = 0;
        s.sealUntil = t + CB_SEAL_TICKS;
      }
    }
    if (s.charge > 0) {
      s.charge = Math.max(0, s.charge - cbLeak(s.lv, t));
      s.held = s.charge > 0 ? s.held + 1 : 0;
    }
    const c = s.cycles[s.ci];
    if (c && c.surge && t === c.end) {
      s.surges += 1;
      if (s.charge > 0) {
        const value = cbValue(s.charge, s.held, s.lv.multTicks);
        s.wipes += 1;
        s.lostWiped += value;
        s.lastWipeTick = t;
        s.lastWipeValue = value;
        s.charge = 0;
        s.held = 0;
      }
    }
    if (t >= CB_RUN_TICKS) {
      if (s.charge > 0) {
        s.lostEnd = cbValue(s.charge, s.held, s.lv.multTicks);
        s.charge = 0;
        s.held = 0;
      }
      s.ended = 1;
    }
    return s;
  }
  function cbBankFullOf(state) {
    return state.lv.bankFull;
  }
  function cbDepositFullOf(state) {
    return state.lv.depositFull;
  }
  function cbPressureFullOf(state) {
    return state.lv.pressureFull;
  }
  function chargebankStdParts(state) {
    const bankFull = cbBankFullOf(state);
    const depositFull = cbDepositFullOf(state);
    const n = cbNum;
    return [
      stdPart(CHARGEBANK_STD_SPEC, "core", stdLine(CB_CORE_MAX, state.banked, bankFull), `${n(state.banked)} banked`),
      stdPart(CHARGEBANK_STD_SPEC, "clutch", stdLine(CB_CLUTCH_MAX, state.clutches, state.chances), `${state.clutches} of ${state.chances} surges clutched`),
      stdPart(CHARGEBANK_STD_SPEC, "deposit", stdLine(CB_DEPOSIT_MAX, state.biggest, depositFull), `biggest ${n(state.biggest)}`),
      stdPart(CHARGEBANK_STD_SPEC, "pressure", stdLine(CB_PRESSURE_MAX, state.pressured, cbPressureFullOf(state)), `${state.pressured} deposit${state.pressured === 1 ? "" : "s"} under a lit light`)
    ];
  }
  function chargebankScore(state) {
    return stdScore(chargebankStdParts(state), Boolean(state.acted));
  }
  var CB_INPUT_RANGES = [inputRange(CB_INPUT_CHARGE), inputRange(CB_INPUT_BANK)];
  var games = new Map;
  function chargebankGameFor(level) {
    const name = cbLevelOf(level);
    let g = games.get(name);
    if (!g) {
      g = {
        key: "chargebank",
        runTicks: CB_RUN_TICKS,
        init: (seed) => cbInit(seed, name),
        step,
        isOver: (state) => state.ended !== 0,
        score: chargebankScore,
        draw: () => {},
        inputRanges: CB_INPUT_RANGES
      };
      games.set(name, g);
    }
    return g;
  }
  var chargebankGame = chargebankGameFor("normal");

  // ../../../src/lib/arcade/chargebank2.ts
  var BANK_REV_PULSE = 2;
  var BANK_REV_BEAT = 3;
  var CB2_TARGET_TYPICAL = 23000;
  var CHARGEBANK_STD_SPEC_V2 = {
    field: "bankRev",
    rev: BANK_REV_PULSE,
    parts: [
      { key: "core", label: "Energy secured", max: 200, of: CB2_TARGET_TYPICAL, item: "point", how: "all of it at the run’s own target, when the bar on the vault is full; nothing without a deposit" }
    ]
  };
  var CHARGEBANK_STD_SPEC_V3 = { ...CHARGEBANK_STD_SPEC_V2, rev: BANK_REV_BEAT };
  var deals = new Map;
  var CB2_PRESS_MISS = 0;
  var CB2_PRESS_ON = 2;
  function chargebank2StdParts(state) {
    return [stdPart(CHARGEBANK_STD_SPEC_V2, "core", stdLine(200, state.banked, state.target), `${cbNum(state.banked)} of ${cbNum(state.target)} secured`)];
  }
  function chargebank2Score(state) {
    const s = state;
    return stdScore(chargebank2StdParts(s), s.deposits > 0);
  }
  var games2 = new Map;

  // stub:./finishPlaque.renderer
  var finishPlaqueAge = () => 0;

  // ../../../src/lib/arcade/cache.renderer.ts
  function artCanvas(width, height) {
    if (typeof OffscreenCanvas !== "undefined")
      return new OffscreenCanvas(width, height);
    if (typeof document === "undefined")
      return null;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }
  function artContext(canvas) {
    return canvas.getContext("2d");
  }
  var deviceLayers = new WeakMap;

  // ../../../src/lib/arcade/joulzArt.renderer.ts
  var JZ_FONT = "Archivo, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
  var TAU = Math.PI * 2;
  var clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  var clamp01 = (v) => clamp(v, 0, 1);
  var lerp = (a, b, k) => a + (b - a) * k;
  var easeOut = (v) => 1 - (1 - clamp01(v)) ** 3;
  var easeIn = (v) => clamp01(v) ** 3;
  var easeInOut = (v) => {
    const k = clamp01(v);
    return k * k * (3 - 2 * k);
  };
  var span = (v, a, b) => clamp01((v - a) / (b - a));
  var pulse = (v, a, b, c, d) => Math.min(span(v, a, b), 1 - span(v, c, d));
  var rgba = (rgb, a) => `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${clamp01(a).toFixed(3)})`;
  function hash(a, b) {
    let h = Math.round(a) * 374761393 + Math.round(b) * 668265263 | 0;
    h = Math.imul(h ^ h >>> 13, 1274126177);
    return ((h ^ h >>> 16) >>> 0) / 4294967296;
  }
  function linear(c, x0, y0, x1, y1, stops) {
    if (typeof c.createLinearGradient !== "function")
      return stops[0][1];
    const g = c.createLinearGradient(x0, y0, x1, y1);
    for (const [at, col] of stops)
      g.addColorStop(at, col);
    return g;
  }
  function radial(c, x, y, r0, r1, stops, fx = x, fy = y) {
    if (typeof c.createRadialGradient !== "function")
      return stops[0][1];
    const g = c.createRadialGradient(fx, fy, r0, x, y, r1);
    for (const [at, col] of stops)
      g.addColorStop(at, col);
    return g;
  }
  function dash(c, d, offset = 0) {
    if (typeof c.setLineDash !== "function")
      return;
    c.setLineDash(d);
    c.lineDashOffset = offset;
  }
  function rrect(c, x, y, w, h, r) {
    const k = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + k, y);
    c.arcTo(x + w, y, x + w, y + h, k);
    c.arcTo(x + w, y + h, x, y + h, k);
    c.arcTo(x, y + h, x, y, k);
    c.arcTo(x, y, x + w, y, k);
    c.closePath();
  }
  function cutRect(c, x, y, w, h, k) {
    c.beginPath();
    c.moveTo(x + k, y);
    c.lineTo(x + w - k, y);
    c.lineTo(x + w, y + k);
    c.lineTo(x + w, y + h - k);
    c.lineTo(x + w - k, y + h);
    c.lineTo(x + k, y + h);
    c.lineTo(x, y + h - k);
    c.lineTo(x, y + k);
    c.closePath();
  }
  function polygon(c, pts) {
    c.beginPath();
    pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
    c.closePath();
  }
  function additive(c, on) {
    c.globalCompositeOperation = on ? "lighter" : "source-over";
  }
  function screenScale(ctx) {
    const m = typeof ctx.getTransform === "function" ? ctx.getTransform() : null;
    const ratio = typeof window === "undefined" ? 1 : arcadeCanvasRatio();
    const s = m ? Math.hypot(m.a, m.b) / ratio : 1;
    return Number.isFinite(s) && s > 0.2 ? s : 1;
  }
  function screenScaleY(ctx) {
    const m = typeof ctx.getTransform === "function" ? ctx.getTransform() : null;
    const ratio = typeof window === "undefined" ? 1 : arcadeCanvasRatio();
    const s = m ? Math.hypot(m.c, m.d) / ratio : 1;
    return Number.isFinite(s) && s > 0.2 ? s : 1;
  }
  var SPRITE_RATIO = 2;
  var SPRITES_MAX = 72;
  var sprites = new Map;
  function sprite(key, w, h, paint, ratio = SPRITE_RATIO) {
    const seen = sprites.get(key);
    if (seen !== undefined) {
      sprites.delete(key);
      sprites.set(key, seen);
      return seen;
    }
    const canvas = artCanvas(Math.max(1, Math.ceil(w * ratio)), Math.max(1, Math.ceil(h * ratio)));
    const c = canvas && artContext(canvas);
    if (canvas && c) {
      c.scale(ratio, ratio);
      paint(c);
    }
    const out = canvas && c ? canvas : null;
    if (sprites.size >= SPRITES_MAX)
      sprites.delete(sprites.keys().next().value);
    sprites.set(key, out);
    return out;
  }
  function drawSprite(c, key, x, y, w, h, paint, ratio = SPRITE_RATIO) {
    const s = sprite(key, w, h, paint, ratio);
    if (s && typeof c.drawImage === "function") {
      c.drawImage(s, x, y, w, h);
      return;
    }
    c.save();
    c.translate(x, y);
    paint(c);
    c.restore();
  }
  function glow(c, x, y, r, rgb, a) {
    if (a <= 0.004 || r <= 0)
      return;
    const was = c.globalAlpha;
    c.globalAlpha = was * clamp01(a);
    const key = `glow:${rgb.join(",")}`;
    const s = sprite(key, 64, 64, (g) => {
      g.fillStyle = radial(g, 32, 32, 0, 32, [[0, rgba(rgb, 1)], [0.25, rgba(rgb, 0.62)], [0.5, rgba(rgb, 0.26)], [0.75, rgba(rgb, 0.07)], [1, rgba(rgb, 0)]]);
      g.fillRect(0, 0, 64, 64);
    });
    if (s && typeof c.drawImage === "function")
      c.drawImage(s, x - r, y - r, r * 2, r * 2);
    c.globalAlpha = was;
  }
  function strokeLight(c, rgb, core, width, a = 1, reach = 5) {
    c.lineJoin = "round";
    c.lineCap = "round";
    c.strokeStyle = rgba(rgb, 0.13 * a);
    c.lineWidth = width + reach * 2;
    c.stroke();
    c.strokeStyle = rgba(rgb, 0.26 * a);
    c.lineWidth = width + reach;
    c.stroke();
    c.strokeStyle = rgba(rgb, 0.7 * a);
    c.lineWidth = width + reach * 0.35;
    c.stroke();
    const was = c.globalAlpha;
    c.globalAlpha = was * clamp01(a);
    c.strokeStyle = core;
    c.lineWidth = width;
    c.stroke();
    c.globalAlpha = was;
  }
  function softLight(c, rgb, core, width, reach, a = 1, steps = 7) {
    c.lineJoin = "round";
    c.lineCap = "round";
    for (let i = steps;i > 0; i--) {
      const k = i / steps;
      c.strokeStyle = rgba(rgb, a * (1.35 - k) / steps);
      c.lineWidth = width + reach * 2 * k * k;
      c.stroke();
    }
    c.strokeStyle = core;
    c.lineWidth = width;
    c.stroke();
  }
  function boltPath(x0, y0, x1, y1, reach, seed, min = 5) {
    const out = [[x0, y0]];
    const split = (ax, ay, bx, by, off, id, depth) => {
      const len = Math.hypot(bx - ax, by - ay);
      if (len <= min || depth > 9) {
        out.push([bx, by]);
        return;
      }
      const k = 0.5 + (hash(seed, id * 2 + 1) - 0.5) * 0.24;
      const d = (hash(seed, id * 2) * 2 - 1) * off;
      const mx = lerp(ax, bx, k) - (by - ay) / len * d;
      const my = lerp(ay, by, k) + (bx - ax) / len * d;
      split(ax, ay, mx, my, off * 0.56, id * 2 + 11, depth + 1);
      split(mx, my, bx, by, off * 0.56, id * 2 + 12, depth + 1);
    };
    split(x0, y0, x1, y1, reach, 1, 0);
    return out;
  }
  function trace(c, pts, from = 0, to = 1) {
    const n = pts.length - 1;
    const a = Math.floor(clamp01(from) * n);
    const b = Math.ceil(clamp01(to) * n);
    c.beginPath();
    for (let i = a;i <= b; i++) {
      const p = pts[i];
      if (i === a)
        c.moveTo(p[0], p[1]);
      else
        c.lineTo(p[0], p[1]);
    }
  }
  function ringPath(x, y, r, wander, seed, from = 0, to = TAU, step = 7) {
    const n = Math.max(8, Math.round((to - from) * r / step));
    const out = [];
    for (let i = 0;i <= n; i++) {
      const a = from + (to - from) * i / n;
      const at = to - from >= TAU - 0.001 && i === n ? 0 : i;
      const off = (hash(seed, at) * 2 - 1) * wander + (hash(seed + 7, Math.floor(at / 4)) * 2 - 1) * wander;
      out.push([x + Math.cos(a) * (r + off), y + Math.sin(a) * (r + off)]);
    }
    return out;
  }
  function flare(c, x, y, across, down, waist, core, a = 1) {
    if (a <= 0.004)
      return;
    const was = c.globalAlpha;
    c.globalAlpha = was * clamp01(a);
    c.fillStyle = core;
    c.beginPath();
    c.moveTo(x - across, y);
    const w = waist * 1.5;
    const n = waist * 0.2;
    c.bezierCurveTo(x - w, y - n, x - n, y - w, x, y - down);
    c.bezierCurveTo(x + n, y - w, x + w, y - n, x + across, y);
    c.bezierCurveTo(x + w, y + n, x + n, y + w, x, y + down);
    c.bezierCurveTo(x - n, y + w, x - w, y + n, x - across, y);
    c.fill();
    c.globalAlpha = was;
  }
  function shards(c, x, y, n, reach, k, seed, colours, size = 1, sink = 0) {
    if (k <= 0 || k >= 1)
      return;
    const was = c.globalAlpha;
    c.lineCap = "round";
    for (let i = 0;i < n; i++) {
      const a = hash(seed, i * 5) * TAU;
      const far = reach * (0.35 + 0.65 * hash(seed, i * 5 + 1));
      const speed = easeOut(k);
      const r = far * speed;
      const len = (6 + 20 * hash(seed, i * 5 + 2)) * (1 - k * 0.6) * size;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r + sink * k * k;
      c.globalAlpha = was * clamp01((1 - k) * 1.7) * (0.55 + 0.45 * hash(seed, i * 5 + 3));
      c.strokeStyle = colours[Math.floor(hash(seed, i * 5 + 4) * colours.length)];
      c.lineWidth = (0.8 + 1.6 * hash(seed, i * 5 + 6)) * size;
      c.beginPath();
      c.moveTo(px, py);
      c.lineTo(px + Math.cos(a) * len, py + Math.sin(a) * len + sink * k * 0.08);
      c.stroke();
    }
    c.globalAlpha = was;
  }
  function needles(c, x, y, n, reach, k, seed, colours, sink) {
    if (k <= 0 || k >= 1)
      return;
    const was = c.globalAlpha;
    c.lineCap = "butt";
    for (let i = 0;i < n; i++) {
      const h = (j) => hash(seed + 3, i * 7 + j);
      const ang = h(0) * TAU;
      const far = reach * (0.3 + 0.7 * h(1));
      const r = far * easeOut(k);
      const len = (12 + 58 * h(2) ** 1.6) * (1 - 0.72 * k);
      const px = x + Math.cos(ang) * (r + 8);
      const py = y + Math.sin(ang) * (r + 8) + sink * k * k;
      c.globalAlpha = was * clamp01((1 - k) * 2.2) * (0.62 + 0.38 * h(3));
      c.strokeStyle = colours[Math.floor(h(4) * colours.length)];
      c.lineWidth = 0.9 + 1.7 * h(5) ** 2;
      c.beginPath();
      c.moveTo(px, py);
      c.lineTo(px + Math.cos(ang) * len, py + Math.sin(ang) * len);
      c.stroke();
    }
    c.globalAlpha = was;
  }
  function boltMark(c, x, y, s) {
    const k = s / 20;
    c.beginPath();
    c.moveTo(x + 1.6 * k, y - 10 * k);
    c.lineTo(x - 6 * k, y + 1.6 * k);
    c.lineTo(x - 0.8 * k, y + 1.6 * k);
    c.lineTo(x - 1.8 * k, y + 10 * k);
    c.lineTo(x + 6 * k, y - 2.2 * k);
    c.lineTo(x + 0.9 * k, y - 2.2 * k);
    c.closePath();
  }
  function discharge(c, x, y, radius, age, rgb) {
    if (age < 0 || age >= 15)
      return;
    const p = age / 15;
    const reach = radius * easeOut(p);
    const light = (1 - p) ** 2;
    c.save();
    for (const side of [-1, 1]) {
      const tip = x + side * (radius * 0.4 + reach);
      const line = boltPath(x + side * radius * 0.32, y, tip, y - side * reach * 0.24, radius * 0.21, side * 23 + Math.floor(age / 3), 3);
      trace(c, line, p, 1);
      strokeLight(c, rgb, "white", 1.1, light, 3);
      glow(c, tip, y - side * reach * 0.24, radius * 0.52, rgb, light);
    }
    c.restore();
  }

  // ../../../src/lib/arcade/joulzKept.renderer.ts
  function lay(c, art, x, y, ratio, parts) {
    const m = typeof c.getTransform === "function" ? c.getTransform() : null;
    if (!m || m.b || m.c || Math.abs(m.a - ratio) > ratio * 0.01 || Math.abs(m.d - ratio) > ratio * 0.01) {
      c.drawImage(art, x, y, art.width / ratio, art.height / ratio);
      return;
    }
    c.save();
    c.setTransform(1, 0, 0, 1, Math.round(m.a * x + m.e), Math.round(m.d * y + m.f));
    if (!parts)
      c.drawImage(art, 0, 0);
    else
      for (const b of parts) {
        const x0 = Math.max(0, Math.floor(b.x * ratio));
        const y0 = Math.max(0, Math.floor(b.y * ratio));
        const w = Math.min(art.width, Math.ceil((b.x + b.w) * ratio)) - x0;
        const h = Math.min(art.height, Math.ceil((b.y + b.h) * ratio)) - y0;
        if (w > 0 && h > 0)
          c.drawImage(art, x0, y0, w, h, x0, y0, w, h);
      }
    c.restore();
  }
  var kept = new Map;
  var painted = false;
  function newBolts() {
    painted = false;
  }
  function boltsIn(c, box, slot, key, a, unit, paint) {
    const was = kept.get(slot);
    const full = `${Math.ceil(box.w * unit)}:${Math.ceil(box.h * unit)}:`;
    if (painted && a > 0.01 && was?.key.startsWith(full) && was.key !== full + key) {
      c.save();
      c.globalAlpha = clamp01(a);
      lay(c, was.canvas, box.x, box.y, unit);
      c.restore();
      return;
    }
    if (a > 0.01 && was?.key !== full + key)
      painted = true;
    keepIn(c, box, slot, key, a, unit, paint);
  }
  function keepIn(c, box, slot, key, a, unit, paint) {
    if (a <= 0.01)
      return;
    const w = Math.ceil(box.w * unit);
    const h = Math.ceil(box.h * unit);
    const full = `${w}:${h}:${key}`;
    const was = kept.get(slot);
    c.save();
    c.globalAlpha = clamp01(a);
    if (was?.key === full)
      lay(c, was.canvas, box.x, box.y, unit);
    else {
      const same = was?.canvas.width === w && was.canvas.height === h;
      const canvas = same ? was.canvas : artCanvas(w, h);
      const g = canvas && artContext(canvas);
      if (canvas && g && typeof c.drawImage === "function") {
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, w, h);
        g.setTransform(unit, 0, 0, unit, -box.x * unit, -box.y * unit);
        g.globalAlpha = 1;
        paint(g);
        kept.set(slot, { key: full, canvas });
        lay(c, canvas, box.x, box.y, unit);
      } else
        paint(c);
    }
    c.restore();
  }
  function stamp(c, key, x, y, w, h, paint, unit) {
    const art = sprite(key, w, h, paint, unit);
    if (art && typeof c.drawImage === "function")
      return lay(c, art, x, y, unit);
    c.save();
    c.translate(x, y);
    paint(c);
    c.restore();
  }

  // ../../../src/lib/arcade/chargebankLook2.renderer.ts
  var WORLD_W = 390;
  var WORLD_H = 720;
  var CB_FINISH_WIN_MS = 3600;
  var CB_FINISH_LOSS_MS = 3400;
  var CYAN = [30, 222, 248];
  var GOLD = [255, 206, 98];
  var PALE = [255, 232, 178];
  var RED = [255, 44, 82];
  function cbLook2Layout(h) {
    const k = clamp((h - 640) / (792 - 640), -0.6, 1.25);
    const at = (a, b) => lerp(a, b, k);
    const box = (y0, y1, x0, x1) => ({ x: x0, y: at(...y0), w: x1 - x0, h: at(...y1) - at(...y0) });
    const lampY = at(85.5, 121);
    const gap = at(31, 38);
    return {
      h,
      bezel: box([5, 6], [62, 87], 6, 384),
      screen: box([11, 13], [56.5, 81.5], 69.5, 320.5),
      knobY: at(34, 47),
      totalY: at(28, 39),
      totalSize: at(27, 34),
      bar: box([46, 64.5], [53, 72.5], 78, 312),
      strip: box([68, 97], [105, 146], 15, 375),
      lampX: [195 - gap, 195, 195 + gap],
      lampY,
      lampR: at(13, 15.4),
      dial: { x: 195, y: at(287, 370), r: at(138, 164.5) },
      modules: [at(214, 282), at(287, 370), at(361, 457)],
      charge: { x: at(92.5, 101), y: at(556, 692), r: at(74, 90) },
      bank: box([505, 636], [607, 749], at(254, 239), at(359, 357)),
      gain: { x: 195, y: at(487, 610) }
    };
  }
  function cbLook2Zones(width, height) {
    const h = height / Math.max(0.01, width / 390);
    const L = cbLook2Layout(h);
    const zone = (b) => ({ x: b.x / 390, y: b.y / h, w: b.w / 390, h: b.h / h });
    const top = L.strip.y + L.strip.h + 6;
    const c = L.charge;
    const x0 = Math.max(0, c.x - c.r - 4);
    return [
      { key: "charge", rect: zone({ x: 0, y: top, w: 390, h: c.y - c.r - 6 - top }), label: null },
      { key: "charge", rect: zone({ x: x0, y: c.y - c.r - 4, w: c.x + c.r + 4 - x0, h: Math.min(h, c.y + c.r + 4) - (c.y - c.r - 4) }), label: "Charge" },
      { key: "bank", rect: zone({ x: L.bank.x - 4, y: L.bank.y - 6, w: L.bank.w + 8, h: Math.min(h, L.bank.y + L.bank.h + 10) - (L.bank.y - 6) }), label: "Bank" }
    ];
  }
  var mix = (a, b, k) => [0, 1, 2].map((i) => Math.round(lerp(a[i], b[i], k)));
  function ringLight(c, x, y, r, rgb, core, width, reach, a = 1) {
    if (a <= 0.004 || r <= 1)
      return;
    const r0 = Math.max(0, r - reach);
    const r1 = r + reach;
    const near = clamp((width * 0.5 + 0.6) / (reach * 2), 0.02, 0.11);
    const g = c.createRadialGradient(x, y, r0, x, y, r1);
    for (const [at, k] of [[0, 0], [0.14, 0.08], [0.27, 0.28], [0.38, 0.62], [0.5 - near, 0.95], [0.5 + near, 0.95], [0.62, 0.62], [0.73, 0.28], [0.86, 0.08], [1, 0]])
      g.addColorStop(at, rgba(rgb, k * a));
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, y, r1, 0, TAU);
    c.arc(x, y, r0, 0, TAU, true);
    c.fill();
    const was = c.globalAlpha;
    c.globalAlpha = was * clamp01(a);
    c.strokeStyle = core;
    c.lineWidth = width;
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.stroke();
    c.globalAlpha = was;
  }
  function words(c, s, x, y, size, colour, weight = 900, max = 0) {
    let px = size;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = `${weight} ${px}px ${JZ_FONT}`;
    if (max > 0) {
      const w = c.measureText(s).width;
      if (w > max) {
        px = Math.max(12, px * max / w);
        c.font = `${weight} ${px}px ${JZ_FONT}`;
      }
    }
    c.fillStyle = colour;
    c.fillText(s, x, y);
  }
  function lit(c, s, x, y, size, rgb, core, a = 1, max = 0) {
    c.save();
    c.globalAlpha *= a;
    c.shadowColor = rgba(rgb, 0.95);
    c.shadowBlur = size * 0.5 * screenScale(c) * (typeof window === "undefined" ? 1 : arcadeCanvasRatio());
    words(c, s, x, y, size, core, 900, max);
    c.shadowBlur = 0;
    words(c, s, x, y, size, core, 900, max);
    c.restore();
  }
  function litKept(c, slot, s, x, y, size, rgb, core, a, max, unit) {
    const w = Math.min(390, max + size * 2.4);
    keepIn(c, { x: x - w / 2, y: y - size * 1.3, w, h: size * 2.6 }, slot, `${s}:${size.toFixed(1)}:${core}`, a, unit, (g) => lit(g, s, x, y, size, rgb, core, 1, max));
  }
  var poly = (c, pts) => {
    c.beginPath();
    pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
  };
  function cable(c, pts, w, edge, core) {
    c.lineJoin = "miter";
    c.lineCap = "butt";
    poly(c, pts);
    for (const [lw, col] of [[w + 5, "rgba(1,4,8,0.55)"], [w + 2.6, "#03070C"], [w, edge], [w - 1.7, "#060C14"], [w * 0.5, core], [w * 0.2, "rgba(150,196,214,0.16)"]]) {
      c.strokeStyle = col;
      c.lineWidth = lw;
      c.stroke();
    }
  }
  function screw(c, x, y, r) {
    c.fillStyle = "#04070C";
    c.beginPath();
    c.arc(x, y, r + 0.8, 0, TAU);
    c.fill();
    c.fillStyle = "#45566A";
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fill();
    c.strokeStyle = "#0A0F17";
    c.lineWidth = r * 0.4;
    c.beginPath();
    c.moveTo(x - r * 0.6, y + r * 0.6);
    c.lineTo(x + r * 0.6, y - r * 0.6);
    c.stroke();
  }
  function plate(c, b, r, top = "#34475A", mid = "#101B27", foot = "#121E2B") {
    c.fillStyle = "rgba(0,0,0,0.42)";
    rrect(c, b.x - 1.6, b.y + 1, b.w + 3.2, b.h + 4.4, r + 1.6);
    c.fill();
    c.fillStyle = "#04080D";
    rrect(c, b.x - 0.3, b.y + 1, b.w + 0.6, b.h + 2, r + 0.4);
    c.fill();
    c.fillStyle = linear(c, 0, b.y, 0, b.y + b.h, [[0, top], [0.2, "#23323F"], [0.5, mid], [1, foot]]);
    rrect(c, b.x, b.y, b.w, b.h, r);
    c.fill();
    c.fillStyle = linear(c, b.x, 0, b.x + b.w, 0, [[0, "rgba(120,146,166,0.2)"], [Math.min(0.2, 9 / b.w), "rgba(120,146,166,0)"], [1 - Math.min(0.2, 9 / b.w), "rgba(0,2,6,0)"], [1, "rgba(0,2,6,0.3)"]]);
    c.fill();
    c.strokeStyle = linear(c, 0, b.y, 0, b.y + b.h, [[0, "#8FA3B4"], [0.12, "#5B6F82"], [0.5, "#2C3B4A"], [0.92, "#2E3F50"], [1, "#536879"]]);
    c.lineWidth = 1.1;
    rrect(c, b.x + 0.55, b.y + 0.55, b.w - 1.1, b.h - 1.1, r - 0.5);
    c.stroke();
    c.strokeStyle = linear(c, 0, b.y, 0, b.y + b.h, [[0, "rgba(150,174,192,0.3)"], [0.3, "rgba(120,146,166,0.05)"], [1, "rgba(0,0,0,0.35)"]]);
    c.lineWidth = 1;
    rrect(c, b.x + 2.1, b.y + 2.1, b.w - 4.2, b.h - 4.2, Math.max(1, r - 2));
    c.stroke();
  }
  function windowIn(c, b, r) {
    c.fillStyle = linear(c, 0, b.y - 2.6, 0, b.y + b.h + 2.6, [[0, "#02050A"], [0.7, "#0A121B"], [1, "#2B3A49"]]);
    rrect(c, b.x - 2.6, b.y - 2.6, b.w + 5.2, b.h + 5.2, r + 2.4);
    c.fill();
    c.strokeStyle = linear(c, 0, b.y - 3, 0, b.y + b.h + 3, [[0, "rgba(80,100,124,0.1)"], [0.7, "rgba(96,116,140,0.35)"], [1, "rgba(120,144,166,0.6)"]]);
    c.lineWidth = 1;
    c.stroke();
    c.fillStyle = linear(c, 0, b.y, 0, b.y + b.h, [[0, "#010206"], [0.5, "#03060C"], [1, "#070C14"]]);
    rrect(c, b.x, b.y, b.w, b.h, r);
    c.fill();
    c.strokeStyle = linear(c, 0, b.y, 0, b.y + b.h, [[0, "rgba(0,0,0,0.9)"], [0.8, "rgba(52,70,88,0.3)"], [1, "rgba(92,114,136,0.6)"]]);
    c.stroke();
  }
  function runs(L) {
    const top = L.strip.y + L.strip.h + 3;
    const { x, y, r } = L.dial;
    const m0 = L.modules[0];
    const m2 = L.modules[2];
    const foot = L.bank.y + L.bank.h * 0.43;
    const mirror = (p) => p.map(([px, py]) => [390 - px, py]);
    const kink = m0 - 33;
    const outer = [[21, top], [21, kink], [50, kink + 30], [50, m2 - 10], [21, m2 + 20], [21, foot]];
    const inner = [[32, top], [32, kink], [61, kink + 30], [61, m2 - 4], [32, m2 + 26], [32, foot]];
    const rails = [outer, inner];
    const drop = top + 6;
    const knee = drop + (y - r - drop) * 0.42;
    const feeds = [102, 115, 128].map((fx) => {
      const tx = fx + 26;
      const ty = y - Math.sqrt(Math.max(0, r * r - (tx - x) ** 2)) + 4;
      return [[fx, drop], [fx, knee], [tx, ty]];
    });
    const by = y + r;
    const cx = L.charge;
    const bend = by + 12 * (r / 164);
    return {
      rails: [...rails, ...rails.map(mirror)],
      feeds: [...feeds, ...feeds.map(mirror)],
      toCharge: [[159, by - 6], [159, bend], [cx.x, cx.y - cx.r - 12], [cx.x, cx.y - cx.r + 3]],
      toBank: [[235, by - 6], [235, bend], [L.bank.x + L.bank.w / 2, L.bank.y - 16], [L.bank.x + L.bank.w / 2, L.bank.y + 2]]
    };
  }
  function paintField(c, x0, y0, w, h) {
    c.fillStyle = linear(c, 0, y0, 0, y0 + h, [[0, "#0A1420"], [0.25, "#070C16"], [0.55, "#05070E"], [0.78, "#070B15"], [1, "#0F1F30"]]);
    c.fillRect(x0, y0, w, h);
    c.fillStyle = "rgba(0,2,6,0.34)";
    for (let y = Math.floor(y0 / 2.75) * 2.75;y < y0 + h; y += 2.75)
      c.fillRect(x0, y, w, 1.1);
  }
  function paintTraces(c, L, foot) {
    const top = L.strip.y + L.strip.h;
    const etch = (pts, a = 1) => {
      c.lineJoin = "miter";
      c.lineCap = "butt";
      poly(c, pts);
      c.strokeStyle = `rgba(1,4,9,${(0.85 * a).toFixed(2)})`;
      c.lineWidth = 3.4;
      c.stroke();
      c.strokeStyle = `rgba(66,104,120,${(0.62 * a).toFixed(2)})`;
      c.lineWidth = 1.1;
      c.stroke();
    };
    const crown = L.dial.y - L.dial.r;
    const drop = crown - top;
    const low = L.dial.y + L.dial.r * 0.8;
    const c0 = L.charge.y - L.charge.r;
    const half = (right) => {
      for (let i = 0;i < 7; i++) {
        const x = 71 + i * 7;
        const bend = top + drop * (0.245 * (i - 1) - 0.08);
        const reach = bend - top;
        etch(i < 2 ? [[x, top - 2], [x, low + 40]] : i === 6 ? [[53, top - 2], [53, top + 9], [53 + (x - 53), top + 9 + x - 53], [x, low + 40]] : [[x - reach - 2, top - 2], [x, bend], [x, low + 40]]);
      }
      for (let i = 0;i < 7; i++) {
        const x = 71 + i * 7;
        const bend = c0 - 47 + (6 - i) * 13;
        if (i < 2)
          etch([[x, low], [x, c0 + 20]]);
        else {
          const run = right ? 50 - (6 - i) * 1.2 : 62;
          const end = [[x, low], [x, bend], [x - run, bend + run]];
          if (right)
            end.push([x - run, bend + run + 60]);
          etch(end);
        }
      }
      for (let i = 0;i < 6; i++) {
        const x = 10 + i * 7;
        const y = L.bank.y + L.bank.h * 0.43 + 3;
        etch(right && i < 4 ? [[x + 9, y], [x + 9, y + 4 + i * 2], [x, y + 13 + i * 2], [x, foot]] : [[x, y + 22], [x, foot]]);
        etch([[x, 0], [x, L.bezel.y + 6]]);
        etch([[27 + i * 7, L.bezel.y + L.bezel.h], [27 + i * 7, L.strip.y + 4]]);
      }
      c.strokeStyle = "rgba(104,152,166,0.9)";
      c.lineWidth = 1.1;
      for (const [x, y] of [[53, top + 9], [25, L.strip.y - 2.6]]) {
        c.fillStyle = "#060B12";
        c.beginPath();
        c.arc(x, y, 2, 0, TAU);
        c.fill();
        c.stroke();
      }
    };
    half(false);
    c.save();
    c.translate(390, 0);
    c.scale(-1, 1);
    half(true);
    c.restore();
  }
  function paintModule(c, x, y) {
    plate(c, { x: x - 11.4, y: y - 24, w: 22.8, h: 48 }, 4.5, "#33435A", "#131D2B", "#1C283A");
    screw(c, x, y - 16.4, 2.6);
    c.fillStyle = "#28394C";
    for (let i = 0;i < 4; i++) {
      rrect(c, x - 6.2, y - 6.2 + i * 6, 12.4, 3.2, 1.2);
      c.fill();
    }
  }
  function paintKnob(c, x, y) {
    const disc = (yy, r, fill) => {
      c.fillStyle = fill;
      c.beginPath();
      c.arc(x, yy, r, 0, TAU);
      c.fill();
    };
    disc(y + 5, 18.6, "rgba(0,0,0,0.4)");
    disc(y + 3.6, 17.6, "#03060A");
    disc(y, 17, linear(c, x - 8, y - 17, x + 8, y + 17, [[0, "#8FA9BA"], [0.25, "#3A4E5E"], [0.7, "#1E2D3A"], [1, "#86A6B8"]]));
    disc(y, 15.4, linear(c, 0, y - 15, 0, y + 15, [[0, "#101922"], [1, "#22303C"]]));
    disc(y, 12.4, "#05080D");
    for (let i = 0;i < 3; i++) {
      const a = -Math.PI / 2 + i * TAU / 3;
      for (const [r, w, col] of [[9.7, 3.6, "#B98B43"], [9.9, 2.2, "#EBC47C"], [10.9, 0.8, "#FFE6B0"]]) {
        c.strokeStyle = col;
        c.lineWidth = w;
        c.beginPath();
        c.arc(x, y, r, a - 0.8, a + 0.62);
        c.stroke();
      }
    }
    disc(y, 7.6, linear(c, 0, y - 7, 0, y + 7, [[0, "#1A2733"], [1, "#070B11"]]));
    disc(y, 6.4, "#070B11");
    screw(c, x, y, 1.9);
  }
  var SEGMENTS = 72;
  function cell(c, L, i) {
    const { x, y, r } = L.dial;
    const step = TAU / SEGMENTS;
    const a0 = -Math.PI / 2 + i * step + 0.006;
    const a1 = a0 + step - 0.018;
    const r0 = r * 0.876;
    const r1 = r * 0.936;
    c.moveTo(x + Math.cos(a0) * r0, y + Math.sin(a0) * r0);
    c.lineTo(x + Math.cos(a0) * r1, y + Math.sin(a0) * r1);
    c.lineTo(x + Math.cos(a1) * r1, y + Math.sin(a1) * r1);
    c.lineTo(x + Math.cos(a1) * r0, y + Math.sin(a1) * r0);
    c.closePath();
  }
  function paintDial(c, L) {
    const { x, y, r } = L.dial;
    const ring = (rr, w, col) => {
      c.strokeStyle = col;
      c.lineWidth = w;
      c.beginPath();
      c.arc(x, y, rr, 0, TAU);
      c.stroke();
    };
    c.fillStyle = "rgba(0,0,0,0.72)";
    c.beginPath();
    c.arc(x, y + 5, r + 1.5, 0, TAU);
    c.fill();
    c.fillStyle = linear(c, x, y - r, x, y + r, [[0, "#2C4252"], [0.3, "#142231"], [0.7, "#101B28"], [1, "#22344A"]]);
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fill();
    ring(r - 0.7, 1.4, linear(c, x - r, y - r, x + r, y + r, [[0, "#9DB4C2"], [0.35, "#56697A"], [0.7, "#3C4E60"], [1, "#8FA3B2"]]));
    ring(r - 4.6, 0.9, "#2F9FB4");
    ring(r - 7, 1, "rgba(3,6,10,0.8)");
    c.fillStyle = "#060B13";
    c.beginPath();
    c.arc(x, y, r * 0.948, 0, TAU);
    c.fill();
    c.beginPath();
    for (let i = 0;i < SEGMENTS; i++)
      cell(c, L, i);
    c.fillStyle = "#2A3A4B";
    c.fill();
    c.strokeStyle = "rgba(92,112,134,0.45)";
    c.lineWidth = 0.6;
    c.stroke();
    for (let i = 0;i < 144; i++) {
      const a = -Math.PI / 2 + i / 144 * TAU;
      const major = i % 12 === 0;
      if (!major && i % 2)
        continue;
      const r0 = r * (major ? 0.818 : 0.832);
      c.strokeStyle = major ? "rgba(150,178,192,0.85)" : "rgba(112,140,156,0.6)";
      c.lineWidth = major ? 1.5 : 0.9;
      c.beginPath();
      c.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0);
      c.lineTo(x + Math.cos(a) * r * 0.86, y + Math.sin(a) * r * 0.86);
      c.stroke();
    }
    c.fillStyle = radial(c, x, y, r * 0.66, r * 0.82, [[0, "#031A22"], [0.6, "#052C38"], [1, "#030F16"]]);
    c.beginPath();
    c.arc(x, y, r * 0.822, 0, TAU);
    c.fill();
    ring(r * 0.798, 3.2, "rgba(52,112,132,0.7)");
    c.fillStyle = radial(c, x, y, 0, r * 0.69, [[0, "#010103"], [0.62, "#020309"], [1, "#07101A"]]);
    c.beginPath();
    c.arc(x, y, r * 0.686, 0, TAU);
    c.fill();
    ring(r * 0.686, 0.9, "rgba(120,152,168,0.6)");
    for (let i = 0;i < 12; i++) {
      const a = i / 12 * TAU;
      screw(c, x + Math.cos(a) * r * 0.974, y + Math.sin(a) * r * 0.974, 1.9);
    }
  }
  function paintCoils(c, L) {
    const y0 = L.strip.y + L.strip.h + 7;
    const y1 = L.dial.y - L.dial.r + 14;
    plate(c, { x: 141, y: y0, w: 108, h: y1 - y0 + 8 }, 6, "#2A394C", "#0E1723", "#0E1723");
    c.fillStyle = "#04090F";
    rrect(c, 152, y0 + 4, 86, y1 - y0, 4);
    c.fill();
    for (const x of [168, 195, 222]) {
      c.fillStyle = "#03080D";
      rrect(c, x - 11, y0 - 6, 22, y1 - y0 + 14, 11);
      c.fill();
      rrect(c, x - 9, y0 - 3.8, 18, y1 - y0 + 12, 9);
      c.strokeStyle = linear(c, 0, y0 - 4, 0, y1, [[0, "#7C97A4"], [0.4, "#3E5C6B"], [1, "#4A6A78"]]);
      c.lineWidth = 1;
      c.stroke();
      c.fillStyle = linear(c, x - 7, 0, x + 7, 0, [[0, "#0B2836"], [0.3, "#17506A"], [0.5, "#1E6380"], [0.7, "#17506A"], [1, "#0A2430"]]);
      rrect(c, x - 6.8, y0 - 1.6, 13.6, y1 - y0 + 8, 6.6);
      c.fill();
    }
  }
  function paintControls(c, L) {
    const { x, y, r } = L.charge;
    const disc = (yy, rr, fill) => {
      c.fillStyle = fill;
      c.beginPath();
      c.arc(x, yy, rr, 0, TAU);
      c.fill();
    };
    disc(y + r * 0.09, r + 2, "rgba(0,0,0,0.42)");
    disc(y + r * 0.07, r + 0.4, linear(c, x - r, 0, x + r, 0, [[0, "#0B1A22"], [0.5, "#020508"], [1, "#0D1C25"]]));
    disc(y, r, linear(c, x - r * 0.6, y - r, x + r * 0.6, y + r, [[0, "#7F99A8"], [0.25, "#3C5464"], [0.7, "#1F3340"], [1, "#54707F"]]));
    disc(y, r - 2.2, radial(c, x, y - r * 0.12, r * 0.1, r * 1.06, [[0, "#1F4252"], [0.62, "#294859"], [0.88, "#33505F"], [1, "#253C4A"]]));
    c.strokeStyle = linear(c, x - r * 0.7, y - r * 0.7, x + r * 0.7, y + r * 0.7, [[0, "#C2D8E2"], [0.3, "#62798A"], [0.6, "#33495A"], [1, "#86A2B0"]]);
    c.lineWidth = 1.3;
    c.beginPath();
    c.arc(x, y, r - 0.7, 0, TAU);
    c.stroke();
    c.strokeStyle = "rgba(2,6,10,0.55)";
    c.lineWidth = 1.4;
    c.beginPath();
    c.arc(x, y, r - 2.6, 0, TAU);
    c.stroke();
    c.strokeStyle = "rgba(70,190,208,0.6)";
    c.lineWidth = 0.9;
    c.beginPath();
    c.arc(x, y, r * 0.938, 0, TAU);
    c.stroke();
    const b = L.bank;
    c.fillStyle = "rgba(0,0,0,0.4)";
    rrect(c, b.x - 2, b.y + 1, b.w + 4, b.h + 4, 15);
    c.fill();
    c.fillStyle = linear(c, 0, b.y + b.h - 22, 0, b.y + b.h + 2, [[0, "#2E3F4E"], [0.72, "#5E7787"], [0.8, "#0A1118"], [1, "#3B5060"]]);
    rrect(c, b.x, b.y + 3, b.w, b.h - 1, 14);
    c.fill();
    c.fillStyle = linear(c, 0, b.y, 0, b.y + b.h, [[0, "#9AAFC0"], [0.12, "#4C6070"], [0.6, "#2A3947"], [1, "#8AA2B2"]]);
    rrect(c, b.x, b.y, b.w, b.h - 4, 13.5);
    c.fill();
    c.fillStyle = "#060B12";
    rrect(c, b.x + 1.6, b.y + 1.6, b.w - 3.2, b.h - 7.2, 12.4);
    c.fill();
    c.fillStyle = linear(c, 0, b.y, 0, b.y + b.h, [[0, "#1D2937"], [0.5, "#101823"], [1, "#1B2634"]]);
    rrect(c, b.x + 5, b.y + 5, b.w - 10, b.h - 14, 10);
    c.fill();
  }
  function paintConsole(c, L, foot) {
    paintField(c, 0, 0, 390, foot);
    paintTraces(c, L, foot);
    const R = runs(L);
    R.rails.forEach((p, i) => cable(c, p, 7.4, i % 2 ? "#4A5B72" : "#2C7E92", i % 2 ? "#39495F" : "#15697E"));
    for (const p of R.feeds)
      cable(c, p, 5.6, "#3B536B", "#1D3E58");
    paintCoils(c, L);
    cable(c, R.toCharge, 12, "#4A5F75", "#1C3950");
    cable(c, R.toBank, 12, "#4A5F75", "#1C3950");
    paintDial(c, L);
    plate(c, L.bezel, 11);
    windowIn(c, L.screen, 8);
    c.fillStyle = "#010306";
    rrect(c, L.bar.x - 3, L.bar.y - 2.6, L.bar.w + 5, L.bar.h + 5.8, 2.6);
    c.fill();
    c.strokeStyle = linear(c, 0, L.bar.y - 3, 0, L.bar.y + L.bar.h + 4, [[0, "rgba(60,78,96,0.1)"], [1, "rgba(122,146,166,0.7)"]]);
    c.lineWidth = 0.9;
    c.stroke();
    c.fillStyle = "#17212C";
    for (let i = 0;i < 29; i++) {
      const w = L.bar.w / 29;
      c.fillRect(L.bar.x + i * w, L.bar.y, w - 1.3, L.bar.h);
    }
    paintKnob(c, 40, L.knobY);
    paintKnob(c, 350, L.knobY);
    plate(c, L.strip, 9, "#4C6072", "#22313F", "#182430");
    windowIn(c, { x: L.strip.x + 7, y: L.strip.y + 5.6, w: L.strip.w - 14, h: L.strip.h - 11.6 }, 5);
    for (const x of L.lampX)
      paintDeadLamp(c, L, x);
  }
  function paintDeadLamp(c, L, x) {
    c.fillStyle = linear(c, 0, L.lampY - L.lampR, 0, L.lampY + L.lampR, [[0, "#0D1620"], [1, "#1C2D3A"]]);
    c.beginPath();
    c.arc(x, L.lampY, L.lampR, 0, TAU);
    c.fill();
    c.strokeStyle = "#A9A8C2";
    c.lineWidth = 1.2;
    c.stroke();
    c.strokeStyle = "rgba(210,226,240,0.4)";
    c.lineWidth = 0.9;
    c.beginPath();
    c.arc(x, L.lampY, L.lampR - 3, Math.PI * 1.2, Math.PI * 1.75);
    c.stroke();
  }
  function paintFront(c, L) {
    for (const y of L.modules)
      for (const x of [20.4, 369.6])
        paintModule(c, x, y);
    paintControls(c, L);
  }
  function frontParts(L, foot) {
    const top = L.modules[0] - 40;
    const tall = L.modules.at(-1) + 40 - top;
    const low = Math.min(L.charge.y - L.charge.r, L.bank.y) - 24;
    return [{ x: 0, y: top, w: 44, h: tall }, { x: 346, y: top, w: 44, h: tall }, { x: 0, y: low, w: 390, h: foot - low }];
  }
  var GOLD_CORE = "#FFFBE6";
  function cutDial(g, L) {
    g.save();
    g.globalCompositeOperation = "destination-out";
    g.fillStyle = "#000";
    g.beginPath();
    g.arc(L.dial.x, L.dial.y, L.dial.r, 0, TAU);
    g.fill();
    g.restore();
  }
  function paintGoldBlaze(c, L) {
    const R = runs(L);
    c.save();
    for (let i = 8;i > 0; i--) {
      c.strokeStyle = `rgba(255,214,128,${(0.112 * (1.45 - i / 8)).toFixed(4)})`;
      c.lineWidth = 84 * (i / 8) ** 1.7;
      for (const p of [R.rails[0], R.rails[2]]) {
        poly(c, p.map(([x, y], n) => [x + (x < 195 ? 5.5 : -5.5), n ? y : y - 44]));
        c.stroke();
      }
    }
    for (const p of R.rails) {
      poly(c, p);
      softLight(c, [255, 212, 112], "#FFFDF0", 4, 6.5, 1.25, 7);
    }
    for (const p of R.feeds) {
      poly(c, p);
      softLight(c, [255, 206, 112], "#FFF9E2", 2.7, 4, 1.1, 5);
    }
    const lid = L.bezel.y + L.bezel.h + 1;
    c.globalCompositeOperation = "destination-out";
    c.fillStyle = "#000";
    c.fillRect(-20, -20, 440, lid + 20);
    c.fillRect(L.strip.x, lid, L.strip.w, L.strip.y + L.strip.h + 2 - lid);
    c.restore();
    cutDial(c, L);
    const foot = L.bank.y + L.bank.h * 0.43;
    for (const x of [26.5, 363.5])
      glow(c, x, foot, 40, [255, 214, 128], 0.7);
    for (const x of [40, 350]) {
      ringLight(c, x, L.knobY - 3, 14, [255, 206, 112], "#F6CF86", 1.8, 6, 0.8);
      glow(c, x, L.knobY, 32, [255, 226, 160], 0.85);
    }
    for (const x of [34, 356]) {
      c.save();
      c.translate(x, L.bezel.y + L.bezel.h - 14);
      c.scale(1, 0.26);
      glow(c, 0, 0, 56, [255, 216, 132], 0.95);
      c.restore();
    }
  }
  function lights(c, L, P, t, seed, foot, unit) {
    const R = runs(L);
    const y0 = L.strip.y + L.strip.h + 8;
    const y1 = L.dial.y - L.dial.r + 6;
    const feed = { x: 20, y: L.strip.y, w: 350, h: L.dial.y + 20 - L.strip.y };
    for (const [name, a, rgb, core, w, al, spread, mid] of [["cyan", P.cyan, CYAN, "#2FD8F2", 3.8, 0.8, 3, [10, 58, 76]], ["red", P.red, RED, "#FF4664", 3.4, 0.75, 3, [58, 12, 26]]]) {
      if (a <= 0.01)
        continue;
      c.globalAlpha = Math.min(1, a);
      stamp(c, `cb2-feed:${name}:${L.h.toFixed(1)}`, feed.x, feed.y, feed.w, feed.h, (g) => {
        g.translate(-feed.x, -feed.y);
        for (const i of [1, 4]) {
          poly(g, R.feeds[i]);
          strokeLight(g, rgb, core, w, al, spread);
          g.strokeStyle = rgba([...mid], 1);
          g.lineWidth = name === "cyan" ? 1.7 : 1.6;
          g.stroke();
        }
        cutDial(g, L);
      }, unit);
    }
    c.globalAlpha = 1;
    const beat = Math.floor(t * 9);
    const paintTubes = (c) => {
      for (const [j, x] of [168, 195, 222].entries()) {
        const rgb = P.gold > 0.5 ? GOLD : P.red > 0.5 ? RED : CYAN;
        const a = P.gold > 0.5 ? P.gold : P.red > 0.5 ? P.red * 0.25 : P.cyan;
        if (a <= 0.02)
          continue;
        const mid = (y0 + y1) / 2;
        const tall = y1 - y0;
        if (P.gold > 0.5) {
          for (const [w, al] of [[22, 0.1], [17, 0.18], [13.6, 0.5], [10, 0.75]]) {
            rrect(c, x - w / 2, y0 - w / 2 + 5, w, tall + w / 2, w / 2);
            c.fillStyle = `rgba(255,212,122,${(al * a).toFixed(3)})`;
            c.fill();
          }
          rrect(c, x - 4.6, y0, 9.2, tall + 4, 4.6);
          c.fillStyle = `rgba(255,253,240,${a.toFixed(3)})`;
          c.fill();
        } else {
          rrect(c, x - 6.8, y0 - 1.6, 13.6, tall + 8, 6.6);
          c.fillStyle = linear(c, 0, y0, 0, y1, [[0, rgba(rgb, 0.12 * a)], [0.6, rgba(rgb, 0.22 * a)], [1, rgba(rgb, 0.36 * a)]]);
          c.fill();
        }
        if (P.gold <= 0.5) {
          c.save();
          c.translate(x, mid);
          c.scale(0.42, 1);
          glow(c, 0, 0, tall * 0.62, rgb, 0.3 * a);
          c.restore();
        }
        trace(c, boltPath(x + 1.5, y0 + 5, x + 1, y1 + 3, 8, seed + j * 7 + beat, 7));
        strokeLight(c, rgb, P.gold > 0.5 ? "#FFFFFF" : P.red > 0.5 ? "#FF8CA2" : "#D8FDFF", P.gold > 0.5 ? 3.4 : 2.3, a, 5);
      }
      cutDial(c, L);
    };
    const turning = P.gold > 0 && P.gold < 1 || P.red > 0 && P.red < 1 || P.cyan < 1;
    keepIn(c, { x: 150, y: y0 - 14, w: 90, h: y1 - y0 + 26 }, "coils", `${seed}:${beat}:${turning ? `${P.gold.toFixed(2)}:${P.red.toFixed(2)}:${P.cyan.toFixed(2)}` : ""}`, 1, unit, paintTubes);
    if (P.gold > 0) {
      c.globalAlpha = P.gold;
      stamp(c, `cb2-gold:${L.h.toFixed(1)}`, -10, 0, 410, foot, (g) => {
        g.translate(10, 0);
        paintGoldBlaze(g, L);
      }, unit);
      c.globalAlpha = 1;
    }
  }
  function paintBraid(c, L, t, a, live, unit) {
    const y = L.screen.y + L.screen.h / 2 - 2;
    const f = Math.floor(t * 8);
    const ft = f / 8;
    const hot = live > 0.6;
    boltsIn(c, { x: 74, y: y - 14, w: 242, h: 28 }, "rope", `${f}:${hot}`, a, unit, (c) => {
      const tall = clamp(L.screen.h * 0.092, 4.4, 6.4);
      c.beginPath();
      for (const [at, k] of [[0, 1], [0.55, 0.92], [1.1, 0.78], [3.5, 0.86]]) {
        for (let x = 80;x <= 310; x += 3) {
          const yy = y + Math.sin((x - 80) * 0.128 + at + ft * 3) * tall * k * (0.8 + 0.2 * Math.sin((x - 80) * 0.047 + at * 2));
          if (x === 80)
            c.moveTo(x, yy);
          else
            c.lineTo(x, yy);
        }
      }
      strokeLight(c, [255, 196, 92], hot ? "#FFEDB8" : "#F6D88A", 1.15, 1, hot ? 2.6 : 1.5);
    });
    if (live > 0) {
      boltsIn(c, { x: 30, y: Math.min(y, L.knobY) - 34, w: 330, h: 68 + Math.abs(y - L.knobY) }, "arcs", `${f}`, live * a, unit, (c) => {
        for (const [x0, x1, id] of [[42, 86, 31], [348, 304, 37]]) {
          trace(c, boltPath(x0, L.knobY, x1, y, 11, id + f, 5));
          strokeLight(c, PALE, "#FFFFFF", 1.7, 0.95, 4);
        }
        trace(c, boltPath(80, y, 310, y, 13, 43 + f, 8));
        strokeLight(c, PALE, "#FFF9E6", 0.8, 0.5, 2.4);
        for (let j = 0;j < 4; j++) {
          const x0 = 84 + 222 * hash(j, 51 + (f >> 2));
          const up = hash(j, 53 + (f >> 2)) < 0.5 ? -1 : 1;
          trace(c, boltPath(x0, y, x0 + up * 16, y + up * 20, 8, 61 + j + f, 4));
          strokeLight(c, PALE, "#F2D79A", 0.7, 0.6, 1.4);
        }
      });
    }
  }
  function cellsArt(c, L, n, rgb, fill) {
    const { x, y, r } = L.dial;
    const from = -Math.PI / 2;
    const to = from + n / SEGMENTS * TAU;
    c.lineCap = "butt";
    for (let i = 8;i > 0; i--) {
      c.strokeStyle = rgba(rgb, 0.05);
      c.lineWidth = r * 0.06 + 20 * (i / 8) ** 1.6;
      c.beginPath();
      c.arc(x, y, r * 0.906, from - 0.004 * i, to + 0.004 * i);
      c.stroke();
    }
    c.fillStyle = fill;
    c.beginPath();
    for (let i = 0;i < n; i++)
      cell(c, L, i);
    c.fill();
  }
  function keep(c, L, slot, key, a, unit, paint) {
    const half = L.dial.r + 30;
    (slot === "ring-gold" ? boltsIn : keepIn)(c, { x: L.dial.x - half, y: L.dial.y - half, w: half * 2, h: half * 2 }, slot, key, a, unit, paint);
  }
  function paintCells(c, L, share, gold, a, unit) {
    const n = Math.round(clamp01(share) * SEGMENTS);
    if (n > 0)
      keep(c, L, gold ? "cells-gold" : "cells", `${n}`, a, unit, (g) => cellsArt(g, L, n, gold ? GOLD : CYAN, gold ? "#FFD98A" : "#22F2FF"));
  }
  function ringArt(c, L, heat, t, seed, rgb, core, low) {
    const { x, y, r } = L.dial;
    const gold = rgb === PALE;
    const f = seed + Math.floor(t * (heat > 0.02 ? 11 : 6)) * 13;
    const wild = heat ** 0.36;
    const wander = lerp(0.9, 7.2, wild) * (r / 164);
    const step = lerp(9, 7, wild);
    const at = r * 0.77;
    if (!gold)
      ringLight(c, x, y, at, rgb, rgba(rgb, 0.18), 5, r * 0.11, 0.42);
    for (let j = 0;j < 2; j++) {
      trace(c, ringPath(x, y, at + (j ? -2.4 : 1.6), wander, f + j * 71, 0, TAU, step));
      c.closePath();
      strokeLight(c, rgb, core, gold ? 1.7 : lerp(1.7, 1.6, wild), j ? 0.88 : 1, low ? 2.4 : gold ? 3 : 4);
    }
    if (heat > 0.05) {
      const spots = low ? 4 : 7;
      for (let j = 0;j < spots; j++) {
        const ang = (j + 0.7 * hash(seed + 5, j + Math.floor(t * 1.5) * 4)) / spots * TAU;
        glow(c, x + Math.cos(ang) * at, y + Math.sin(ang) * at, 15, rgb, 0.5 + 0.4 * wild);
        if (!gold)
          glow(c, x + Math.cos(ang) * at, y + Math.sin(ang) * at, 6, [200, 252, 255], 0.55);
      }
      const n = Math.round(heat * 6);
      for (let j = 0;j < n; j++) {
        const ang = hash(seed + 9, j * 3 + Math.floor(t * 5) * 11) * TAU;
        const out = ang + 0.26 * (hash(j, 5) - 0.5);
        trace(c, boltPath(x + Math.cos(ang) * at, y + Math.sin(ang) * at, x + Math.cos(out) * r * 0.945, y + Math.sin(out) * r * 0.945, 9, f + j, 5));
        strokeLight(c, rgb, "#FFFFFF", 1.7, 0.95, 5);
      }
    }
  }
  function sheet(c, key, foot, paint, ratio, parts) {
    const art = sprite(key, 390, foot, paint, ratio);
    if (art && typeof c.drawImage === "function")
      lay(c, art, 0, 0, ratio, parts);
    else
      paint(c);
  }
  function paintRing(c, L, heatNow, t, seed, rgb, core, a, low, unit) {
    const heat = Math.ceil(heatNow * 40) / 40;
    const beat = heat > 0.05 ? `${Math.floor(t * 11)}:${Math.floor(t * 5)}:${Math.floor(t * 1.5)}` : Math.floor(t * (heat > 0.02 ? 11 : 6));
    keep(c, L, rgb === PALE ? "ring-gold" : "ring", `${seed}:${heat}:${beat}:${low}`, a, unit, (g) => ringArt(g, L, heat, t, seed, rgb, core, low));
  }
  function paintLamps(c, L, n, rgb, core, a) {
    if (n <= 0 || a <= 0)
      return;
    c.save();
    c.globalAlpha = a;
    for (let i = 0;i < n; i++) {
      const x = L.lampX[i];
      glow(c, x, L.lampY, L.lampR * 3.1, rgb === GOLD ? [226, 184, 104] : rgb, rgb === GOLD ? 0.7 : 0.95);
      c.fillStyle = rgb === GOLD ? "#54492F" : "#4A0A18";
      c.beginPath();
      c.arc(x, L.lampY, L.lampR, 0, TAU);
      c.fill();
      c.fillStyle = radial(c, x, L.lampY, L.lampR * 0.2, L.lampR, rgb === GOLD ? [[0, "#FFFFFF"], [0.45, "#FFE6AC"], [1, "#D9A95C"]] : [[0, core], [0.36, rgba(rgb, 1)], [1, rgba(rgb, 0.94)]]);
      c.beginPath();
      c.arc(x, L.lampY, L.lampR - 3, 0, TAU);
      c.fill();
      glow(c, x, L.lampY, L.lampR * (rgb === GOLD ? 0.66 : 0.8), rgb === GOLD ? [255, 255, 255] : [255, 150, 170], 0.9);
      c.fillStyle = "#FFFFFF";
      c.beginPath();
      c.arc(x, L.lampY, L.lampR * (rgb === GOLD ? 0.42 : 0.38), 0, TAU);
      c.fill();
      if (rgb !== GOLD) {
        c.strokeStyle = "rgba(255,190,204,0.6)";
        c.lineWidth = 1.2;
        c.beginPath();
        c.arc(x, L.lampY, L.lampR - 4.2, Math.PI * 1.18, Math.PI * 1.82);
        c.stroke();
      }
      c.strokeStyle = rgb === GOLD ? "#FFFFFF" : "rgba(255,226,232,0.95)";
      c.lineWidth = 1.3;
      c.beginPath();
      c.arc(x, L.lampY, L.lampR, 0, TAU);
      c.stroke();
    }
    c.restore();
  }
  function paintChevrons(c, L, inward, a, t) {
    c.save();
    c.lineCap = "butt";
    c.lineJoin = "miter";
    const h = L.lampR * 0.6;
    for (const side of [-1, 1]) {
      for (let j = 0;j < 4; j++) {
        const x = 195 + side * (107 + j * 10.2);
        const dir = inward ? -side : side;
        const beat = 0.88 + 0.12 * Math.sin(t * 7 - j * 0.9);
        c.globalAlpha = a * beat;
        for (const [w, col] of [[10, "rgba(255,40,74,0.13)"], [6.4, "rgba(255,40,74,0.32)"], [3.2, "#FF5F78"]]) {
          c.strokeStyle = col;
          c.lineWidth = w;
          c.beginPath();
          c.moveTo(x - dir * h * 0.42, L.lampY - h);
          c.lineTo(x + dir * h * 0.42, L.lampY);
          c.lineTo(x - dir * h * 0.42, L.lampY + h);
          c.stroke();
        }
      }
    }
    c.restore();
  }
  function chargeLit(c, x, y, r, gold) {
    const h = c.createRadialGradient(x, y, r * 0.98, x, y, r * 1.42);
    const halo = mix([40, 190, 220], [255, 206, 120], gold);
    for (const [at, k] of [[0, 0.36], [0.2, 0.2], [0.5, 0.08], [1, 0]])
      h.addColorStop(at, rgba(halo, k * (1 - 0.35 * gold)));
    c.fillStyle = h;
    c.beginPath();
    c.arc(x, y, r * 1.42, 0, TAU);
    c.arc(x, y, r, 0, TAU, true);
    c.fill();
    const face = mix([50, 172, 206], [176, 166, 116], gold);
    const edge = mix([62, 118, 138], [104, 126, 126], gold);
    c.fillStyle = radial(c, x, y + r * 0.06, r * 0.06, r * 0.96, [[0, rgba(face, 0.88)], [0.34, rgba(face, 0.6)], [0.62, rgba(mix(face, edge, 0.6), 0.44)], [1, rgba(edge, 0.3)]]);
    c.beginPath();
    c.arc(x, y, r * 0.965, 0, TAU);
    c.fill();
  }
  function paintCharge(c, L, pad, ring, mark, unit) {
    const { x, y, r } = L.charge;
    const gold = pad.gold;
    const rgb = mix(CYAN, GOLD, gold);
    const lamp = lerp(0.24, 1, pad.lit);
    c.save();
    if (pad.press > 0) {
      c.translate(x, y);
      c.scale(1 - 0.025 * pad.press, 1 - 0.025 * pad.press);
      c.translate(-x, -y);
    }
    for (const [g2, a] of [[0, lamp * (1 - gold)], [1, lamp * gold]]) {
      if (a <= 0.01)
        continue;
      c.globalAlpha = a;
      const half = r * 1.43;
      stamp(c, `cb2-charge:${g2}:${r.toFixed(1)}`, x - half, y - half, half * 2, half * 2, (g) => {
        g.translate(half - x, half - y);
        chargeLit(g, x, y, r, g2);
      }, unit);
    }
    c.globalAlpha = 1;
    if (pad.lit < 0.35) {
      c.fillStyle = rgba([3, 6, 11], 0.52 * (1 - pad.lit / 0.35));
      c.beginPath();
      c.arc(x, y, r * 0.965, 0, TAU);
      c.fill();
    }
    if (mark.hit > 0)
      glow(c, x, y, r * 0.8, [255, 240, 190], 0.8 * mark.hit);
    if (mark.band) {
      const gold2 = mark.groove ?? 0;
      c.strokeStyle = rgba([255, 214, 110], (0.4 + 0.2 * mark.hit + 0.12 * gold2) * lerp(0.35, 1, pad.lit) * mark.lit);
      c.lineWidth = r * (mark.band.out - mark.band.in);
      c.beginPath();
      c.arc(x, y, r * (mark.band.out + mark.band.in) / 2, 0, TAU);
      c.stroke();
      if (gold2 > 0)
        glow(c, x, y, r * 0.62, [255, 214, 110], 0.4 * gold2);
    }
    const missed = mark.miss > 0;
    ringLight(c, x, y, r * 0.49, missed ? RED : mix([248, 224, 112], [255, 206, 98], gold), missed ? "#FF9AAA" : "#FFFDEB", 2.7 + 1.8 * mark.hit, 6.5 + 4 * mark.hit, lerp(0.42, 1, pad.lit) * mark.lit);
    const dim2 = pad.lit < 0.5;
    ringLight(c, x, y, r * ring, dim2 && gold > 0.5 ? PALE : rgb, dim2 ? gold > 0.5 ? "#FFF6DC" : rgba(rgb, 1) : gold > 0.5 ? "#FFFFFA" : "#F6FFFF", 3.7, 13, lerp(gold > 0.5 ? 0.75 : 0.7, 1, pad.lit));
    if (mark.follow != null)
      ringLight(c, x, y, r * mark.follow, rgb, "#F6FFFF", 2.4, 8, 0.45);
    if (pad.out > 0) {
      c.fillStyle = linear(c, 0, y - r, 0, y + r, [[0, "rgba(3,6,11,0)"], [0.3, rgba([3, 6, 11], 0.22 * pad.out)], [1, rgba([3, 6, 11], 0.68 * pad.out)]]);
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.fill();
    }
    const ink = pad.lit > 0.5 ? "#FFFFFF" : "rgba(255,255,255,0.56)";
    boltMark(c, x + 0.5, y - r * 0.07, r * 0.35);
    c.fillStyle = "rgba(4,28,38,0.4)";
    c.fill();
    boltMark(c, x, y - r * 0.09, r * 0.35);
    c.fillStyle = ink;
    c.fill();
    const size = clamp(r * 0.177, 13, 16);
    words(c, "Charge", x, y + r * 0.22 + 1, size, "rgba(4,28,38,0.45)", 700);
    words(c, "Charge", x, y + r * 0.22, size, ink, 700);
    c.restore();
  }
  function bankLit(c, b, gold) {
    const rgb = gold ? [255, 208, 110] : [176, 226, 255];
    const x = b.x + b.w / 2;
    const y = b.y + b.h / 2 - 2;
    const inset = (d, r) => rrect(c, b.x + d, b.y + d, b.w - d * 2, b.h - 4 - d * 2, r);
    c.save();
    c.beginPath();
    c.rect(b.x - 60, b.y - 60, b.w + 120, b.h + 120);
    rrectOn(c, b.x, b.y, b.w, b.h, 13.5);
    c.clip("evenodd");
    for (let i = 9;i > 0; i--) {
      const k = i / 9;
      inset(2, 12);
      c.strokeStyle = rgba(rgb, (gold ? 0.078 : 0.096) * (1.4 - k));
      c.lineWidth = 6 + 62 * k ** 1.7;
      c.stroke();
    }
    c.restore();
    inset(5, 10);
    c.fillStyle = radial(c, x, y, b.w * 0.06, b.w * 0.66, gold ? [[0, "#7F765A"], [0.5, "#625D4C"], [1, "#8D8158"]] : [[0, "#6B8492"], [0.55, "#546A79"], [1, "#748D9C"]]);
    c.fill();
    c.save();
    inset(5, 10);
    c.clip();
    for (let i = 8;i > 0; i--) {
      const k = i / 8;
      inset(7.2, 8);
      c.strokeStyle = rgba(gold ? [255, 222, 134] : [226, 246, 255], 0.22 * (1.45 - k));
      c.lineWidth = 6 + 17 * k ** 1.5;
      c.stroke();
    }
    inset(8.2, 7.4);
    c.strokeStyle = gold ? "rgba(255,232,150,0.95)" : "rgba(238,251,255,0.95)";
    c.lineWidth = 4;
    c.stroke();
    c.restore();
    inset(5.6, 9.6);
    c.strokeStyle = gold ? "rgba(120,88,34,0.75)" : "rgba(70,112,134,0.75)";
    c.lineWidth = 1;
    c.stroke();
    inset(3.6, 11.2);
    softLight(c, rgb, gold ? "#FFF3BC" : "#FFFFFF", 1.9, 3.4, 0.9, 5);
  }
  function rrectOn(c, x, y, w, h, r) {
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  function paintBank(c, L, pad, unit) {
    const b = L.bank;
    const x = b.x + b.w / 2;
    const y = b.y + b.h / 2 - 1;
    c.save();
    if (pad.press > 0) {
      c.translate(x, y);
      c.scale(1 - 0.03 * pad.press, 1 - 0.03 * pad.press);
      c.translate(-x, -y);
    }
    if (pad.lit < 0.98) {
      const line = pad.gold > 0.5 ? "228,180,98" : "196,212,224";
      rrect(c, b.x + 5, b.y + 5, b.w - 10, b.h - 14, 10);
      c.fillStyle = linear(c, 0, b.y, 0, b.y + b.h, [[0, pad.gold > 0.5 ? "#1A140A" : "#10151C"], [0.4, "#07090D"], [1, "#070A0F"]]);
      c.fill();
      for (const [d, r, a, w] of [[3.6, 11.2, 0.75, 1.5], [8, 8, 0.5, 1.1], [10.6, 6, 0.26, 1]]) {
        rrect(c, b.x + d, b.y + d, b.w - d * 2, b.h - 4 - d * 2, r);
        if (pad.gold > 0.5)
          softLight(c, [255, 176, 64], `rgba(${line},${a})`, w, 3.6, 0.42 * a, 4);
        else {
          c.strokeStyle = `rgba(${line},${a})`;
          c.lineWidth = w;
          c.stroke();
        }
      }
    }
    for (const [gold, a] of [[false, pad.lit * (1 - pad.gold)], [true, pad.lit * pad.gold]]) {
      if (a <= 0.01)
        continue;
      c.globalAlpha = a;
      stamp(c, `cb2-bank:${gold}:${b.w.toFixed(1)}:${b.h.toFixed(1)}`, b.x - 40, b.y - 40, b.w + 80, b.h + 80, (g) => {
        g.translate(40 - b.x, 40 - b.y);
        bankLit(g, b, gold);
      }, unit);
    }
    const s = b.w / 118;
    c.globalAlpha = lerp(0.5, 1, pad.lit);
    if (pad.lit > 0.02)
      glow(c, x, y - 6 * s, 30 * s, [150, 240, 250], 0.28 * pad.lit * (1 - 0.6 * pad.gold));
    c.fillStyle = "#A9F6FB";
    c.beginPath();
    c.moveTo(x, y - 27 * s);
    c.lineTo(x + 14 * s, y - 12 * s);
    c.lineTo(x + 5 * s, y - 12 * s);
    c.lineTo(x + 5 * s, y - 3.4 * s);
    c.lineTo(x - 5 * s, y - 3.4 * s);
    c.lineTo(x - 5 * s, y - 12 * s);
    c.lineTo(x - 14 * s, y - 12 * s);
    c.closePath();
    c.fill();
    rrect(c, x - 16 * s, y + 0.4 * s, 32 * s, 4.2 * s, 2);
    c.fill();
    const size = clamp(16 * s, 14, 17);
    words(c, "Bank", x, y + 22 * s, size, "rgba(8,18,26,0.5)", 700);
    words(c, "Bank", x, y + 21 * s, size, "#FFFFFF", 700);
    c.restore();
  }
  function chargebankOutcome(s) {
    if (chargebank2Score(s) >= WIN_SCORE)
      return "win";
    return s.wipes > 0 || s.lostEnd > 0 ? "surge" : "time";
  }
  function chargebank2HoldMs(s) {
    if (!s.ended)
      return 0;
    return chargebankOutcome(s) === "win" ? CB_FINISH_WIN_MS : CB_FINISH_LOSS_MS;
  }
  function progress(c, s, still) {
    const end = roundEndNow("chargebank");
    if (end)
      return end.phase === "finish" ? roundEndProgress(end, performance.now()) : 1;
    if (still)
      return 1;
    return clamp01(finishPlaqueAge(c, ((s.seed ^ s.banked) >>> 0) + 7) / chargebank2HoldMs(s));
  }
  function winFinish(c, L, p, t, low, unit) {
    const { x, y, r } = L.dial;
    const f = Math.floor(t * 8) * 17;
    const into = span(p, 0.02, 0.14);
    c.fillStyle = radial(c, x, y, 0, r * 0.686, [[0, rgba([10, 34, 44], 0.92 * into)], [0.7, rgba([8, 28, 38], 0.92 * into)], [1, rgba([7, 40, 52], 0.92 * into)]]);
    c.beginPath();
    c.arc(x, y, r * 0.68, 0, TAU);
    c.fill();
    const wind = lerp(0.95, 0.32, span(p, 0.7, 0.92)) * span(p, 0.03, 0.14);
    const tw = Math.floor(t * 8) / 8;
    const near = r * 0.76;
    boltsIn(c, { x: x - near, y: y - near, w: near * 2, h: near * 2 }, "threads", `${f}:${low}`, wind, unit, (c) => {
      for (let j = 0;j < (low ? 3 : 5); j++) {
        c.save();
        c.translate(x, y);
        c.rotate(j * 1.27 + tw * 0.25);
        c.scale(1, [0.96, 0.56, 0.34, 0.78, 0.46][j]);
        const loop = [];
        for (let i = 0;i < 52; i++) {
          const a = i / 52 * TAU;
          const rr = r * (0.6 + 0.07 * Math.sin(a * 2 + j * 2.1 + tw * 0.4) + 0.05 * Math.sin(a * 3 + j * 4.3)) + (hash(f + j * 9, i) - 0.5) * 9;
          loop.push([Math.cos(a) * rr, Math.sin(a) * rr]);
        }
        trace(c, loop);
        c.closePath();
        c.restore();
        strokeLight(c, [255, 214, 130], "#FFEBB8", 0.95, 1, low ? 1 : 2);
      }
    });
    const burst = pulse(p, 0.015, 0.05, 0.08, 0.17);
    if (burst > 0) {
      glow(c, x, y, r * 0.6, PALE, 0.8 * burst);
      rays(c, x, y, low ? 14 : 30, r * 0.02, r * lerp(0.2, 0.46, span(p, 0.015, 0.12)), 3, PALE, "#FFFBEA", burst);
    }
    if (p > 0.02 && p < 0.3)
      shards(c, x, y, low ? 14 : 30, r * 0.95, span(p, 0.03, 0.3), 5, ["#FFF4C8", "#FFD877", "#FFFFFF"], 0.9);
    const down = pulse(p, 0.05, 0.12, 0.28, 0.4) + 0.62 * pulse(p, 0.52, 0.6, 0.78, 0.88);
    const b = L.bank;
    if (down > 0) {
      boltsIn(c, { x: 20, y: y + r * 0.62, w: 350, h: L.bank.y + L.bank.h - y - r * 0.62 }, "down", `${Math.floor(t * 7)}:${low}`, down, unit, (c) => {
        for (const [x1, y1, sx, id] of [[L.charge.x, L.charge.y, x - r * 0.56, 1], [b.x + b.w / 2, b.y + b.h / 2, x + r * 0.56, 2]]) {
          trace(c, boltPath(sx, y + r * 0.7, x1, y1, 34, 40 + id + Math.floor(t * 7) * 3, 6));
          strokeLight(c, [255, 218, 140], "#FFFFFF", 2.9, 1, 8);
          if (!low) {
            trace(c, boltPath(sx + (x1 - sx) * 0.4, y + r * 0.9, x1 + (sx < x ? 34 : -30), y1 - 40, 22, 47 + id + Math.floor(t * 7) * 3, 7));
            strokeLight(c, PALE, "#FFF0C4", 0.9, 0.6, 2);
          }
        }
      });
    }
    const up = pulse(p, 0.22, 0.32, 0.78, 0.9);
    if (up > 0) {
      boltsIn(c, { x: 4, y: L.bezel.y, w: 382, h: y - r * 0.6 - L.bezel.y }, "up", `${Math.floor(t * 7)}:${low}`, up, unit, (c) => {
        for (const side of [-1, 1]) {
          const tx = 195 + side * 155;
          trace(c, boltPath(x + side * r * 0.34, y - r * 0.7, tx, L.knobY, 46, 60 + side + Math.floor(t * 7) * 5, 6));
          strokeLight(c, [255, 218, 140], "#FFFFFF", 3.3, 1, 9);
          if (!low) {
            trace(c, boltPath(x + side * r * 0.42, y - r * 0.68, tx - side * 6, L.knobY + 10, 60, 80 + side + Math.floor(t * 9) * 5, 8));
            strokeLight(c, PALE, "#FFF0C4", 0.9, 0.7, 2);
          }
        }
      });
    }
    const climb = span(p, 0.2, 0.63);
    if (climb > 0) {
      const top = Math.max(L.bezel.y + L.bezel.h - 8, lerp(L.charge.y - 30, L.knobY, easeInOut(climb)));
      for (const xx of [15.5, 374.5]) {
        c.fillStyle = linear(c, 0, top, 0, L.charge.y, [[0, "rgba(255,236,190,0.75)"], [0.8, "rgba(255,226,160,0.8)"], [1, "rgba(255,222,150,0.3)"]]);
        c.fillRect(xx - 0.8, top, 1.6, L.charge.y - top);
      }
    }
    if (climb > 0 && climb < 1) {
      const yy = lerp(L.charge.y - 30, L.knobY, easeInOut(climb));
      for (const xx of [16, 374]) {
        glow(c, xx, yy, 54, GOLD, 0.95);
        glow(c, xx, yy, 20, [255, 250, 232], 1);
        flare(c, xx, yy, 36, 12, 7, "#FFFDF0", 1);
        flare(c, xx, yy, 13, 46, 9, "#FFFDF0", 1);
      }
    }
    const star = pulse(p, 0.52, 0.61, 0.76, 0.88);
    if (star > 0) {
      const sy = L.knobY;
      glow(c, 195, sy, 86, GOLD, star);
      glow(c, 195, sy, 40, [255, 246, 220], star);
      rays(c, 195, sy, low ? 12 : 26, 24, 74, 9, PALE, "#FFF6D6", star * 0.9);
      glow(c, 195, sy, 26, [255, 255, 255], star);
      flare(c, 195, sy, 186, 9, 8, "#FFFFFF", star);
      flare(c, 195, sy, 21, 98, 20, "#FFFFFF", star);
      for (const xx of [16, 374]) {
        glow(c, xx, sy, 40, GOLD, star);
        flare(c, xx, sy, 24, 8, 6, "#FFFDF0", star);
        flare(c, xx, sy, 9, 50, 9, "#FFFDF0", star);
      }
      shards(c, 195, sy, low ? 14 : 40, 150, span(p, 0.54, 0.82), 21, ["#FFF6D0", "#FFD36B"], 0.9);
    }
    const inn = span(p, 0.06, 0.2);
    if (inn > 0) {
      const over = 1 + 0.42 * pulse(p, 0.14, 0.32, 0.36, 0.58);
      c.save();
      c.translate(x, y);
      c.rotate(lerp(0.42, 0, easeOut(span(p, 0.08, 0.36))));
      const size = r * 0.86 * easeOut(inn) * over;
      glow(c, 0, 0, size * 0.66, [255, 230, 170], 0.75);
      const full = r * 1.24;
      c.scale(size / full, size / full);
      drawSprite(c, `cb2-mark:${r.toFixed(1)}`, -full * 0.62, -full * 0.62, full * 1.24, full * 1.24, (g) => {
        g.translate(full * 0.62, full * 0.62);
        boltMark(g, 0, 0, full);
        softLight(g, [255, 232, 170], "#FFFBEA", 2.4, 15, 1.1, 10);
        g.fillStyle = "#FFFEF6";
        g.fill();
      });
      c.restore();
    }
  }
  function rays(c, x, y, n, r0, r1, seed, rgb, core, a) {
    if (a <= 0.01)
      return;
    c.beginPath();
    for (let i = 0;i < n; i++) {
      const ang = (i + 0.7 * hash(seed, i)) / n * TAU;
      const out = lerp(r0, r1, 0.35 + 0.65 * hash(seed + 3, i));
      const from = lerp(r0, out, 0.5 * hash(seed + 6, i));
      c.moveTo(x + Math.cos(ang) * from, y + Math.sin(ang) * from);
      c.lineTo(x + Math.cos(ang) * out, y + Math.sin(ang) * out);
    }
    strokeLight(c, rgb, core, 1.3, a, 2.4);
  }
  function paintFault(c, L) {
    const { x, y, r } = L.dial;
    const ring = (at, w, col) => {
      c.strokeStyle = col;
      c.lineWidth = w;
      c.beginPath();
      c.arc(x, y, at, 0, TAU);
      c.stroke();
    };
    c.fillStyle = radial(c, x, y, r * 0.66, r * 0.87, [[0, "rgba(20,6,14,0.95)"], [0.7, "rgba(26,8,18,0.92)"], [1, "rgba(16,8,14,0)"]]);
    c.beginPath();
    c.arc(x, y, r * 0.87, 0, TAU);
    c.arc(x, y, r * 0.66, 0, TAU, true);
    c.fill();
    ring(r * 0.806, 3, "rgba(70,96,116,0.85)");
    ring(r * 0.778, 1.8, "rgba(196,44,76,0.75)");
    ring(r * 0.972, 1.2, "rgba(226,58,86,0.8)");
    c.fillStyle = linear(c, 0, y - r * 0.68, 0, y + r * 0.68, [[0, "#071420"], [0.45, "#070A14"], [1, "#0B101A"]]);
    c.beginPath();
    c.arc(x, y, r * 0.684, 0, TAU);
    c.fill();
    ring(r * 0.686, 0.9, "rgba(120,152,168,0.6)");
    c.save();
    c.beginPath();
    c.arc(x, y, r * 0.95, 0, TAU);
    c.clip();
    for (const side of [-1, 1]) {
      glow(c, x + side * r * 0.62, y - r * 0.44, r * 0.52, [214, 20, 62], 0.85);
      glow(c, x + side * r * 0.62, y - r * 0.44, r * 0.2, [255, 50, 96], 0.8);
    }
    c.restore();
    dash(c, [r * 0.062, r * 0.026]);
    c.beginPath();
    c.arc(x, y, r * 0.9, 0, TAU);
    c.lineCap = "butt";
    for (const [w, col] of [[9, "rgba(255,50,84,0.14)"], [6, "rgba(255,50,84,0.24)"], [3.4, "#FF4260"]]) {
      c.strokeStyle = col;
      c.lineWidth = w;
      c.stroke();
    }
    dash(c, []);
  }
  function paintBar(c, L, n) {
    const w = L.bar.w / 29;
    const { x, y, h } = L.bar;
    for (let i = 9;i > 0; i--) {
      const d = 13 * (i / 9) ** 1.5;
      c.fillStyle = "rgba(255,186,60,0.045)";
      rrect(c, x - d, y - d, n * w - 1.3 + d * 2, h + d * 2, d + 1);
      c.fill();
    }
    c.fillStyle = linear(c, 0, y, 0, y + h, [[0, "#FFFCC4"], [0.5, "#FFF08A"], [1, "#F6DC6C"]]);
    for (let i = 0;i < n; i++)
      c.fillRect(x + i * w, y, w - 1.3, h);
  }
  function strikeDown(c, L, t, a, thick, low) {
    const { x, y, r } = L.dial;
    const f = Math.floor(t * 8) * 7;
    for (const side of [-1, 1]) {
      const x0 = side < 0 ? L.lampX[0] + 2 : L.lampX[2] - 2;
      const kx = x + side * r * 0.32;
      const ky = y - r * 0.72;
      const down = boltPath(x0, L.lampY + 1, kx, ky, 26, 11 + side + f, 4);
      const over = boltPath(kx, ky, x + side * r * 0.62, y - r * 0.44, 15, 17 + side + f, 4);
      trace(c, [...down, ...over.slice(1)]);
      strokeLight(c, [255, 40, 96], "#FFF4F7", thick * 1.2, a, 8);
      trace(c, [...boltPath(x0 - side * 2, L.lampY + 2, x + side * r * 0.58, y - r * 0.86, 30, 51 + side + f, 5), ...boltPath(x + side * r * 0.58, y - r * 0.86, x + side * r * 0.74, y - r * 0.12, 14, 57 + side + f, 5).slice(1)]);
      strokeLight(c, [255, 44, 110], "#FFB8D0", thick * 0.75, a * 0.9, 6);
      if (!low) {
        const mid = down[Math.floor(down.length * 0.45)];
        trace(c, boltPath(mid[0], mid[1], x + side * r * 0.08, y - r * 0.62, 18, 31 + side + f, 5));
        strokeLight(c, RED, "#FFC4D2", thick * 0.5, a * 0.85, 4);
        trace(c, boltPath(x + side * r * 0.86, y - r * 0.36, x + side * r * 0.74, y + r * 0.02, 12, 41 + side + f, 5));
        strokeLight(c, RED, "#FFD6E0", thick * 0.5, a * 0.85, 4);
      }
    }
  }
  function shoulders(c, L, t, a) {
    const { x, y, r } = L.dial;
    const f = Math.floor(t * 7) * 3;
    for (const [i, mid] of [-2.36, -0.78, 0.78, 2.36].entries()) {
      trace(c, ringPath(x, y, r * 1.05, 2.4, 70 + i + f, mid - 0.5, mid + 0.5, 3.6));
      strokeLight(c, RED, "#FF93A6", 2.6, a, 6);
    }
  }
  function strike(c, L, t, a, thick, low, unit) {
    const { x, y, r } = L.dial;
    const f = Math.floor(t * 8);
    const top = L.lampY - 12;
    boltsIn(c, { x: x - r * 1.05 - 18, y: top, w: r * 2.1 + 36, h: y + r * 1.05 + 14 - top }, "strike", `${f}:${thick}:${low}`, a, unit, (g) => {
      strikeDown(g, L, f / 8 + 0.01, 1, thick, low);
      shoulders(g, L, f / 8 + 0.01, 1);
    });
  }
  function lossFinish(c, L, cause, p, t, low, unit) {
    const { x, y, r } = L.dial;
    const on = span(p, 0.02, 0.1);
    const fade = lerp(1, 0.3, span(p, 0.56, 0.9));
    const flood = pulse(p, 0.02, 0.09, 0.34, 0.8);
    if (flood > 0.01) {
      c.save();
      c.globalAlpha = (cause === "surge" ? 1 : 0.65) * flood;
      stamp(c, `cb2-flood:${r.toFixed(1)}`, x - r, y - r, r * 2, r * 2, (g) => {
        g.translate(r - x, r - y);
        ringLight(g, x, y, r * 0.79, [232, 22, 66], "rgba(255,80,120,0.5)", 3, r * 0.19, 0.62);
      }, unit);
      c.restore();
    }
    const tangle = cause === "surge" ? pulse(p, 0.02, 0.09, 0.26, 0.46) : 0;
    if (tangle > 0) {
      const beat = Math.floor(t * 11);
      const far = r * 0.9;
      boltsIn(c, { x: x - far, y: y - far, w: far * 2, h: far * 2 }, "ring-fault", `${beat}:${low}`, tangle, unit, (g) => {
        for (let j = 0;j < (low ? 2 : 4); j++) {
          trace(g, ringPath(x, y, r * (0.7 + 0.045 * j), 5.4, 300 + j * 17 + beat, 0, TAU, 7));
          g.closePath();
          strokeLight(g, [255, 40, 96], j % 2 ? "#FF86A8" : "#FFC2D4", j % 2 ? 1.1 : 1.6, 0.9, 5);
        }
      });
    }
    strike(c, L, p > 0.86 ? 0 : t, on * fade, p < 0.62 ? 2.8 : 2, low, unit);
    const out = pulse(p, 0.2, 0.32, 0.62, 0.84);
    if (out > 0) {
      const b = L.bank;
      const lead = Math.ceil(span(p, 0.2, 0.36) * 8) / 8;
      const knee = Math.round(span(p, 0.5, 0.62) * 4) / 4;
      const beat = Math.floor(t * 7);
      boltsIn(c, { x: 14, y: y - r * 0.6, w: 362, h: b.y + b.h - y + r * 0.6 }, "out", `${beat}:${lead}:${knee}`, out, unit, (g) => {
        for (const [x1, y1, side] of [[L.charge.x + 18, L.charge.y - 14, -1], [b.x + b.w / 2, b.y + b.h * 0.36, 1]]) {
          trace(g, boltPath(x + side * r * 0.74, lerp(y - r * 0.4, y, knee), x1, y1, 44, 90 + side + beat * 3, 6), 0, lead);
          strokeLight(g, [255, 44, 104], "#FFE6EE", 3.1, 1, 9);
        }
      });
    }
    if (cause === "surge") {
      for (let j = 0;j < 4; j++) {
        const k = span(p, 0.1 + j * 0.07, 0.42 + j * 0.05);
        if (k <= 0 || k >= 1)
          continue;
        trace(c, ringPath(x, y, lerp(r * 0.7, r * 0.12, easeInOut(k)), 4, 120 + j + Math.floor(t * 9), 0, TAU, 8));
        c.closePath();
        strokeLight(c, [255, 40, 96], "#FF6E98", 1.4, Math.min(1, k * 5, (1 - k) * 3), 4);
      }
      const star = pulse(p, 0.14, 0.32, 0.62, 0.8);
      if (star > 0) {
        const hot = pulse(p, 0.32, 0.4, 0.5, 0.6);
        const core = rgba(mix([255, 52, 100], [255, 168, 240], hot), 1);
        glow(c, x, y, r * 0.62, [255, 40, 100], star * 0.8);
        const go = pulse(p, 0.42, 0.5, 0.52, 0.66);
        if (go > 0)
          rays(c, x, y, low ? 18 : 44, r * 0.12, r * lerp(0.4, 0.86, span(p, 0.42, 0.62)), 61, [255, 40, 90], "#FF7FA0", go);
        flare(c, x, y, r * 0.68, 5, 5, core, star);
        flare(c, x, y, r * 0.085, r * 0.62, 17, core, star);
        glow(c, x, y, 24, [255, 190, 235], star * (0.4 + 0.6 * hot));
        c.fillStyle = `rgba(255,255,255,${(star * (0.55 + 0.45 * hot)).toFixed(3)})`;
        c.beginPath();
        c.arc(x, y, 5.6, 0, TAU);
        c.fill();
      }
      shards(c, x, y, low ? 18 : 46, r * 1.25, span(p, 0.46, 0.72), 15, ["#FF4F78", "#FF86A2", "#FF2A5C"], 1.2);
    } else {
      const line = pulse(p, 0.18, 0.32, 0.6, 0.76);
      if (line > 0) {
        const f = Math.floor(t * 9);
        const knots = 7;
        const at = (i) => i === 0 || i === knots ? 0 : (hash(i, f) - 0.5) * 2 * r * 0.1;
        const pts = [];
        for (let i = 0;i < knots; i++) {
          const xa = lerp(x - r * 0.67, x + r * 0.67, i / knots);
          const xb = lerp(x - r * 0.67, x + r * 0.67, (i + 1) / knots);
          pts.push(...boltPath(xa, y + at(i), xb, y + at(i + 1), 6, 70 + i + f, 5).slice(i ? 1 : 0));
        }
        glow(c, x, y, r * 0.5, RED, 0.35 * line);
        trace(c, pts);
        strokeLight(c, [255, 44, 104], "#FFC6D8", 2.6, line, 9);
      }
      const go = pulse(p, 0.36, 0.42, 0.46, 0.58);
      if (go > 0)
        rays(c, x, y, low ? 14 : 34, r * 0.04, r * lerp(0.2, 0.56, span(p, 0.36, 0.56)), 25, [255, 40, 90], "#FF7898", go);
      shards(c, x, y, low ? 14 : 34, r * 0.95, span(p, 0.42, 0.72), 25, ["#FF4F78", "#FF86A2"], 1.2);
    }
    const fall = span(p, 0.46, 0.84);
    if (fall > 0 && fall < 1)
      shards(c, x, y + r * 0.4, low ? 12 : 30, r * 1.7, fall, 44, ["#FF4F6E", "#D9234A"], 0.8, 90);
    const rim = span(p, cause === "time" ? 0.02 : 0.06, cause === "time" ? 0.1 : 0.2);
    if (rim > 0) {
      const apart = cause === "time" ? r * 0.44 * (1 - easeInOut(span(p, 0.02, 0.4))) : 0;
      const open = cause === "time" ? 0.09 : lerp(0.3, 0.48, span(p, 0.5, 0.86));
      for (const s of [0, Math.PI]) {
        c.beginPath();
        c.arc(x, y + (s ? -apart : apart), r * (cause === "time" ? 0.765 : 0.755), s + open, s + Math.PI - open);
        if (cause === "time") {
          strokeLight(c, [255, 36, 92], "#FF6CA0", 5, rim, 13);
        } else
          strokeLight(c, RED, "#FF5C7C", 2.6, rim, 7);
      }
    }
  }
  var lastLive = new WeakMap;
  var spentAt = (s) => s.pi === s.spent;
  function inBand(s) {
    const p = s.pulses[s.pi];
    const f = s.lv2.feel;
    return Boolean(p && f && s.tick - p.hit >= -f.onEarly && s.tick - p.hit <= f.onLate);
  }
  function drawChargebank2(ctx, s) {
    const c = ctx;
    newBolts();
    const still = reducedMotion() || Boolean(roundEndNow("chargebank")?.still);
    const low = arcadeReducedEffects();
    const sx = screenScale(c);
    const sy = screenScaleY(c);
    const unit = sx;
    const foot = WORLD_H * sy / unit;
    const L = cbLook2Layout(foot);
    const ratio = typeof window === "undefined" ? 1 : arcadeCanvasRatio();
    const p = s.ended ? progress(c, s, still) : 0;
    const outcome = s.ended ? chargebankOutcome(s) : null;
    const len = outcome === "win" ? CB_FINISH_WIN_MS : CB_FINISH_LOSS_MS;
    const t = still ? 1.2 : (s.tick + p * len / (1000 / 60)) / 60;
    const phase = cbPhase(s.cycles, s.ci, Math.max(1, s.tick));
    const bankAge = s.tick - s.lastBankTick;
    const wipeAge = s.tick - s.lastWipeTick;
    const clutched = s.lastBankClutch === 1;
    const cycle = phase.cycle;
    if (!s.ended)
      lastLive.set(c, { charge: s.charge, held: s.held, lit: phase.surge ? 0 : phase.lit, inward: Boolean(cycle?.surge) });
    const memo = lastLive.get(c) ?? { charge: 0, held: 0, lit: 0, inward: true };
    c.save();
    c.scale(1, unit / sy);
    sheet(c, `cb2-console:${foot.toFixed(1)}`, foot, (g) => paintConsole(g, L, foot), unit * ratio);
    const deposit = !s.ended && bankAge >= 0 && bankAge < 54 ? bankAge < 6 ? bankAge / 6 : 1 - span(bankAge, 34, 54) : 0;
    const wipe = !s.ended && wipeAge >= 0 && wipeAge < 70 ? 1 - span(wipeAge, 34, 70) : 0;
    const into = s.ended ? span(p, 0.015, 0.1) : 0;
    const P = {
      cyan: (1 - deposit * (clutched ? 1 : 0.5)) * (1 - wipe) * (1 - into),
      gold: Math.max(deposit * (clutched ? 1 : 0.35), outcome === "win" ? into : 0),
      red: Math.max(wipe, outcome && outcome !== "win" ? into : 0)
    };
    const ended = s.ended !== 0;
    const charge = ended ? memo.charge : s.charge;
    const heldTicks = ended ? memo.held : s.held;
    const mult = charge > 0 ? cbMult(heldTicks, s.lv.multTicks) : 100;
    const heat = clamp01((mult - 100) / 500);
    lights(c, L, P, t, s.seed & 1023, foot, unit * ratio);
    const R = runs(L);
    const tapAge = s.tick - s.lastPressTick;
    const fed = !ended && s.lastGain > 0 && tapAge >= 0 && tapAge < 34 ? 1 - span(tapAge, 20, 34) : 0;
    const goldAll = outcome === "win" ? into : 0;
    if (fed > 0) {
      poly(c, R.toCharge);
      strokeLight(c, CYAN, "#F4FFFF", 5, fed, 10);
    }
    const paid = Math.max(deposit, goldAll);
    if (paid > 0) {
      poly(c, R.toBank);
      strokeLight(c, GOLD, GOLD_CORE, 5, paid, 10);
    }
    if (goldAll > 0 || deposit > 0 && clutched) {
      poly(c, R.toCharge);
      strokeLight(c, GOLD, GOLD_CORE, 5, Math.max(goldAll, clutched ? deposit : 0), 10);
    }
    if (outcome === "win")
      dim(c, L, foot, 0.55 * into, "under");
    sheet(c, `cb2-front:${foot.toFixed(1)}`, foot, (g) => paintFront(g, L), unit * ratio, frontParts(L, foot));
    const goldNow = clutched ? deposit : 0;
    const bars = ended ? outcome === "win" ? 4 : 0 : s.charge > 0 || goldNow > 0.3 ? 4 : 0;
    if (bars > 0) {
      c.fillStyle = P.gold > 0.5 ? "#FFF3A8" : "#22E6FA";
      for (const y of L.modules)
        for (const x of [20.4, 369.6]) {
          glow(c, x, y + 4.6, 16, P.gold > 0.5 ? GOLD : CYAN, 0.42);
          for (let i = 4 - bars;i < 4; i++) {
            rrect(c, x - 6.2, y - 6.2 + i * 6, 12.4, 3.2, 1.2);
            c.fill();
          }
        }
    }
    const { x: dx, y: dy, r: dr } = L.dial;
    if (P.red > 0) {
      const a = P.red * (ended ? lerp(1, 0.4, span(p, 0.5, 0.88)) : 1);
      c.save();
      c.globalAlpha = a;
      stamp(c, `cb2-fault:${dr.toFixed(1)}`, dx - dr, dy - dr, dr * 2, dr * 2, (g) => {
        g.translate(dr - dx, dr - dy);
        paintFault(g, L);
      }, unit * ratio);
      c.restore();
    }
    const share = charge / CB_CMAX;
    const px = unit * ratio;
    if (P.gold > 0) {
      paintCells(c, L, ended && outcome === "win" ? Math.max(share, into) : share, P.gold > 0.5, P.red > 0 ? 1 - P.red : 1, px);
      if (deposit > 0)
        paintCells(c, L, 1, true, deposit * (clutched ? 1 : 0.55), px);
    } else
      paintCells(c, L, share, false, 1 - P.red, px);
    const seed = s.seed & 1023;
    if (P.red < 1) {
      paintRing(c, L, heat, t, seed, CYAN, "#D8FDFF", (1 - P.red) * (1 - P.gold * (ended ? 1 : 0.9)), low, px);
      if (P.gold > 0)
        paintRing(c, L, ended ? 0.72 : 0.6, t, seed + 3, PALE, "#FFFFFF", P.gold * (1 - P.red), low, px);
    }
    if (!ended) {
      const showDeposit = bankAge >= 0 && bankAge < 48 && s.charge === 0;
      const numY = dy + (showDeposit ? 0 : 1);
      if (showDeposit) {
        const plain = clutched ? Math.ceil(s.lastBankValue * CB_CLUTCH_DEN / CB_CLUTCH_NUM) : s.lastBankValue;
        words(c, "Banked", dx, dy - dr * 0.29, 15, "#A9B8C6", 700);
        litKept(c, "banked", `+${cbNum(s.lastBankValue)}`, dx, numY, dr * 0.262, [255, 190, 84], "#EFC87E", 1, dr * 1.24, px);
        if (clutched && s.lastBankValue > plain)
          lit(c, "+25%", dx, dy + dr * 0.3, dr * 0.112, GOLD, "#F4CB7C");
      } else {
        const col = wipe > 0 ? RED : CYAN;
        litKept(c, wipe > 0 ? "value-red" : "value", cbNum(cbValue(s.charge, s.held, s.lv.multTicks)), dx, numY, dr * 0.286, col, "#FFFFFF", 1, dr * 1.22, px);
        litKept(c, "mult", `×${(mult / 100).toFixed(2)}`, dx, dy + dr * 0.3, dr * 0.115, col, wipe > 0 ? "#FF4A68" : "#35DDF4", 1, dr * 0.5, px);
      }
    }
    if (!ended) {
      const filled = Math.floor(clamp01(s.banked / s.target) * 29);
      c.save();
      rrect(c, L.screen.x, L.screen.y, L.screen.w, L.screen.h, 8);
      c.clip();
      c.translate(195, L.totalY + 6);
      c.scale(1.9, 1);
      glow(c, 0, 0, L.screen.h * 0.86, [206, 134, 36], 0.3 + 0.14 * deposit);
      c.restore();
      litKept(c, "total", cbNum(s.banked), 195, L.totalY, L.totalSize, GOLD, "#FFD98C", 1, L.screen.w - 24, px);
      if (filled > 0) {
        stamp(c, `cb2-bar:${filled}:${L.h.toFixed(1)}`, L.bar.x - 16, L.bar.y - 16, L.bar.w + 32, L.bar.h + 32, (g) => {
          g.translate(16 - L.bar.x, 16 - L.bar.y);
          paintBar(g, L, filled);
        }, px);
      }
    } else {
      c.fillStyle = "#040509";
      rrect(c, L.screen.x, L.screen.y, L.screen.w, L.screen.h, 8);
      c.fill();
      paintBraid(c, L, t, 1, outcome === "win" ? into : 0.45 * into * (1 - 0.4 * span(p, 0.5, 0.85)), px);
    }
    const third = cycle ? cycle.lights[CB_LIGHTS - 1] : 0;
    const clutchedHere = clutched && cycle !== null && cycle.surge && s.lastBankTick >= third;
    const litNow = ended ? memo.lit : phase.surge ? 0 : phase.lit;
    const warn = ended ? 1 - into : 1;
    if (litNow > 0 && warn > 0 && !clutchedHere) {
      c.save();
      c.globalAlpha = warn;
      rrect(c, L.strip.x + 7, L.strip.y + 5.6, L.strip.w - 14, L.strip.h - 11.6, 6);
      c.fillStyle = linear(c, L.strip.x, 0, L.strip.x + L.strip.w, 0, [[0, "rgba(96,8,26,0.1)"], [0.25, "rgba(110,8,30,0.26)"], [0.5, "rgba(130,10,34,0.42)"], [0.75, "rgba(110,8,30,0.26)"], [1, "rgba(96,8,26,0.1)"]]);
      c.fill();
      c.clip();
      for (let j = 0;j < litNow; j++) {
        c.save();
        c.translate(L.lampX[j], L.lampY);
        c.scale(1.7, 1);
        glow(c, 0, 0, L.lampR * 3, [220, 14, 52], 0.62);
        c.restore();
      }
      c.restore();
      for (let j = litNow;j < CB_LIGHTS; j++)
        paintDeadLamp(c, L, L.lampX[j]);
      paintLamps(c, L, litNow, RED, "#FF7F96", warn);
      paintChevrons(c, L, ended ? memo.inward : Boolean(cycle?.surge), warn, t);
      if (!ended && s.lv2.labelled && cycle)
        words(c, cycle.surge ? "REAL SURGE" : "FALSE ALARM", dx, dy - dr * 0.3, 15, "#FFB9C5", 800, dr * 1.05);
      if (!ended && litNow >= CB_LIGHTS && cycle) {
        const left = clamp01((cycle.end - s.tick) / Math.max(1, cycle.end - third));
        const by = L.strip.y + L.strip.h - 4.6;
        c.fillStyle = "#010204";
        rrect(c, 139, by - 3.4, 112, 6.8, 2);
        c.fill();
        for (let i = 0;i < 22; i++) {
          c.fillStyle = i < Math.ceil(left * 22) ? "#FFFFFF" : "#29333F";
          c.fillRect(142 + i * 4.85, by - 1.4, 3.5, 2.8);
        }
      }
    }
    const goldLamps = Math.max(goldAll, clutchedHere && !ended ? 1 : 0);
    if (goldLamps > 0)
      paintLamps(c, L, 3, GOLD, "#FFFDF0", goldLamps);
    const seal = !ended && s.tick < s.sealUntil ? clamp01((s.sealUntil - s.tick) / CB_SEAL_TICKS) : 0;
    const dead = phase.surge && !ended ? 1 - 0.4 * (phase.surgeAge / CB_SURGE_TICKS) : 0;
    const off = Math.max(seal > 0 ? 0.35 + 0.5 * seal : 0, dead);
    let i = s.pi;
    while (i < s.pulses.length && s.pulses[i].hit < s.tick)
      i++;
    const next = s.pulses[i];
    const last = i > 0 ? s.pulses[i - 1] : undefined;
    const feel = s.lv2.feel;
    const past = last && s.tick - last.hit <= s.lv2.nearTicks ? (s.tick - last.hit) / s.lv2.nearTicks : null;
    const closing = next && s.tick >= next.from ? clamp01((s.tick - next.from) / Math.max(1, next.hit - next.from)) : 0;
    let ring = past !== null && last && s.tick > last.hit && !(next && s.tick - next.from > s.lv2.nearTicks) ? lerp(0.49, 0.42, past) : lerp(0.9, 0.49, closing);
    const pressed = !ended && tapAge >= 0 && tapAge < 9 ? 1 - tapAge / 9 : 0;
    let band = null;
    let follow = null;
    if (feel && !ended && next) {
      const beat = Math.max(1, next.hit - next.from);
      const pace = 0.41 / beat;
      band = { out: 0.49 + pace * feel.onEarly, in: 0.49 - pace * feel.onLate };
      const late = last && s.tick > last.hit && s.tick - last.hit <= feel.nearLate && s.pulses.indexOf(last) !== s.spent ? s.tick - last.hit : null;
      const coming = lerp(0.9, 0.49, closing);
      if (late !== null) {
        ring = 0.49 - pace * late;
        follow = coming;
      } else
        ring = coming;
    }
    const onMark = feel ? !ended && !spentAt(s) && inBand(s) : Math.abs((next && next.hit - s.tick < (last ? s.tick - last.hit : 1e9) ? next.hit : last?.hit ?? -99) - s.tick) <= s.lv2.onTicks;
    const spentHere = s.pi === s.spent;
    paintCharge(c, L, { lit: ended ? 1 - into : Math.max(1 - off, goldNow), gold: Math.max(goldAll, clamp01(goldNow * 1.6)), press: pressed, out: into }, ended ? lerp(0.73, 0.81, into) : ring, {
      lit: ended ? 1 : spentHere && !onMark ? 0.6 : 1,
      hit: ended ? 0 : Math.max(pressed * (s.lastPress === CB2_PRESS_MISS ? 0 : 1), onMark && !spentHere ? 0.35 : 0),
      miss: !ended && s.lastPress === CB2_PRESS_MISS && tapAge >= 0 && tapAge < 16 ? 1 : 0,
      band,
      follow,
      groove: feel && !ended ? clamp01((s.streak - 2) / 4) : 0
    }, px);
    paintBank(c, L, { lit: ended ? 1 - into : Math.max(1 - off, goldNow), gold: Math.max(goldAll, clamp01(goldNow * 1.6)), press: !ended && bankAge >= 0 && bankAge < 9 ? 1 - bankAge / 9 : 0, out: into }, px);
    if (!still && !low && fed > 0)
      discharge(c, L.charge.x, L.charge.y, L.charge.r * 0.72, tapAge, goldNow ? GOLD : CYAN);
    if (!ended && wipe > 0)
      words(c, `−${cbNum(s.lastWipeValue)}`, L.gain.x, L.gain.y, 16, rgba([255, 62, 92], wipe), 700);
    else if (feel && !ended) {
      const live = tapAge >= 0 && tapAge < 34;
      const word = s.lastPress === CB2_PRESS_ON ? Math.abs(s.lastOff) <= 2 ? "PERFECT" : "ON BEAT" : s.lastOff < 0 ? "EARLY" : "LATE";
      const col = s.lastPress === CB2_PRESS_ON ? [255, 222, 120] : s.lastPress === CB2_PRESS_MISS ? [255, 110, 132] : [214, 232, 240];
      if (live)
        words(c, s.lastGain > 0 ? `${word} +${cbNum(s.lastGain)}` : word, L.gain.x, L.gain.y, 16, rgba(col, 1 - span(tapAge, 20, 34)), 800);
      else if (s.charge === 0 && !phase.surge && s.pi - Math.max(0, s.spent) >= 3 && s.tick >= s.sealUntil)
        words(c, "Tap in the gold band", L.gain.x, L.gain.y, 15, rgba([255, 222, 120], 0.95), 700);
    } else if (!ended && s.lastPress === CB2_PRESS_MISS && tapAge >= 0 && tapAge < 24)
      words(c, "MISS", L.gain.x, L.gain.y, 14, rgba([255, 110, 132], 1 - span(tapAge, 12, 24)), 700);
    else if (fed > 0)
      words(c, `+${cbNum(s.lastGain)}`, L.gain.x, L.gain.y, 16, rgba([46, 220, 244], fed), 700);
    if (wipe > 0) {
      strike(c, L, t, wipe, 2.4, low, px);
    }
    if (outcome === "win") {
      const top = L.charge.y - L.charge.r;
      c.fillStyle = linear(c, 0, top, 0, foot, [[0, "rgba(3,4,8,0)"], [0.3, `rgba(3,4,8,${(0.3 * into).toFixed(3)})`], [0.75, `rgba(3,4,8,${(0.5 * into).toFixed(3)})`], [1, `rgba(3,4,8,${(0.7 * into).toFixed(3)})`]]);
      c.fillRect(0, top, 390, foot - top);
      winFinish(c, L, p, t, low, px);
      const back = 0.3 * span(p, 0.84, 1);
      if (back > 0) {
        c.fillStyle = rgba([2, 3, 7], back);
        c.fillRect(0, 0, 390, foot);
      }
    } else if (outcome) {
      dim(c, L, foot, 0.12 * into + 0.6 * span(p, 0.54, 0.9), "all");
      lossFinish(c, L, outcome, p, t, low, px);
    }
    additive(c, false);
    c.restore();
  }
  function dim(c, L, foot, a, which) {
    if (a <= 0)
      return;
    if (which === "under") {
      c.fillStyle = linear(c, 0, L.gain.y - 10, 0, foot, [[0, "rgba(2,3,7,0)"], [0.4, `rgba(2,3,7,${(a * 0.8).toFixed(3)})`], [1, `rgba(2,3,7,${a.toFixed(3)})`]]);
      c.fillRect(0, L.gain.y - 10, 390, foot - L.gain.y + 10);
      return;
    }
    const y0 = L.strip.y - 8;
    c.fillStyle = linear(c, 0, y0, 0, y0 + 60, [[0, "rgba(1,2,5,0)"], [1, `rgba(1,2,5,${a.toFixed(3)})`]]);
    const y1 = L.charge.y - L.charge.r - 34;
    c.fillRect(0, y0, 390, y1 - y0);
    const rest = `rgba(1,2,5,${(a * 0.3).toFixed(3)})`;
    c.fillStyle = linear(c, 0, y1, 0, foot, [[0, `rgba(1,2,5,${a.toFixed(3)})`], [48 / (foot - y1), rest], [0.72, rest], [1, `rgba(1,2,5,${Math.min(0.86, a * 1.2).toFixed(3)})`]]);
    c.fillRect(0, y1, 390, foot - y1);
  }
  function chargebank2Scene(c, x0, y0, x1, y1, world, over = false) {
    paintField(c, x0, Math.min(0, y0), x1 - x0, world);
    if (y1 <= world)
      return;
    c.fillStyle = over ? "#050910" : "#0F1F30";
    c.fillRect(x0, world, x1 - x0, y1 - world);
    c.fillStyle = "rgba(0,2,6,0.34)";
    for (let y = Math.ceil(world / 2.75) * 2.75;y < y1; y += 2.75)
      c.fillRect(x0, y, x1 - x0, 1.1);
    for (const [w, col] of [[3.4, "rgba(1,4,9,0.85)"], [1.1, over ? "rgba(66,104,120,0.16)" : "rgba(66,104,120,0.62)"]]) {
      c.strokeStyle = col;
      c.lineWidth = w;
      c.beginPath();
      for (let i = 0;i < 6; i++) {
        for (const x of [10 + i * 7, 380 - i * 7]) {
          c.moveTo(x, world);
          c.lineTo(x, y1);
        }
      }
      c.stroke();
    }
  }
  var CB2_WORLD = { w: WORLD_W, h: WORLD_H };

  // look.entry.ts
  globalThis.LOOK = { ...exports_joulzArt_renderer, ...exports_joulzKept_renderer, ...exports_chargebankLook2_renderer };
})();
