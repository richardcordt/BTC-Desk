export type Candle = {
  t: number;
  o: number;
  h: number;
  l: number;
  c: number;
};

export type Side = "long" | "short";
export type Bias = "Bullish" | "Bearish";
export type RuleId = "buy" | "hold" | "sell";

export const FOUR_H_MS = 4 * 60 * 60 * 1000;
/** Small-position BTC maintenance margin used only as a liquidation estimate. */
export const MAINTENANCE_MARGIN = 0.004;

export type ChartPoint = {
  t: number;
  close: number;
  ema8: number | null;
  ema21: number | null;
  stochK: number | null;
  stochD: number | null;
};

export type StochZone = "overbought" | "oversold" | "mid";

export const STOCH_RSI_LENGTH = { rsi: 14, stoch: 14, k: 3, d: 3 } as const;
export const STOCH_OVERBOUGHT = 80;
export const STOCH_OVERSOLD = 20;

export type SignalRead = {
  bias: Bias;
  rule: RuleId;
  fresh: boolean;
  ema8: number;
  ema21: number;
  spreadPct: number;
  crossAt: number;
  barsSinceCross: number;
  developingFlip: boolean;
  atr: number;
  actionTitle: string;
  actionDetail: string;
  nextCloseAt: number;
  chart: ChartPoint[];
  price: number;
  stochK: number | null;
  stochD: number | null;
  stochZone: StochZone | null;
};

export type TradePlan = {
  qty: number;
  notional: number;
  margin: number;
  liq: number;
  riskUsd: number;
  lossAtStop: number;
  stopDistPct: number;
  liqDistPct: number;
  maxLeverage: number;
  stopInsideLiq: boolean;
  cappedByMargin: boolean;
  error: string | null;
};

export function emaSeries(values: number[], period: number): Array<number | null> {
  const out: Array<number | null> = new Array(values.length).fill(null);
  if (values.length < period || period < 1) return out;
  const k = 2 / (period + 1);
  let prev = 0;
  for (let i = 0; i < period; i++) prev += values[i];
  prev /= period;
  out[period - 1] = prev;
  for (let i = period; i < values.length; i++) {
    prev = values[i] * k + prev * (1 - k);
    out[i] = prev;
  }
  return out;
}

function rsiFromAverages(avgGain: number, avgLoss: number): number {
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - 100 / (1 + rs);
}

/** Wilder RSI, same smoothing TradingView uses. First value lands at index `period`. */
export function rsiSeries(values: number[], period = 14): Array<number | null> {
  const out: Array<number | null> = new Array(values.length).fill(null);
  if (values.length <= period || period < 1) return out;
  let avgGain = 0;
  let avgLoss = 0;
  for (let i = 1; i <= period; i++) {
    const diff = values[i] - values[i - 1];
    if (diff >= 0) avgGain += diff;
    else avgLoss -= diff;
  }
  avgGain /= period;
  avgLoss /= period;
  out[period] = rsiFromAverages(avgGain, avgLoss);
  for (let i = period + 1; i < values.length; i++) {
    const diff = values[i] - values[i - 1];
    const gain = diff > 0 ? diff : 0;
    const loss = diff < 0 ? -diff : 0;
    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
    out[i] = rsiFromAverages(avgGain, avgLoss);
  }
  return out;
}

function smaNullable(values: Array<number | null>, period: number): Array<number | null> {
  const out: Array<number | null> = new Array(values.length).fill(null);
  if (period < 1) return out;
  for (let i = period - 1; i < values.length; i++) {
    let sum = 0;
    let ok = true;
    for (let j = i - period + 1; j <= i; j++) {
      const value = values[j];
      if (value == null) {
        ok = false;
        break;
      }
      sum += value;
    }
    if (ok) out[i] = sum / period;
  }
  return out;
}

/** TradingView Stoch RSI: RSI, stochastic of that RSI, SMA %K, SMA %D. Scale is 0–100. */
export function stochRsiSeries(
  values: number[],
  rsiLength = STOCH_RSI_LENGTH.rsi,
  stochLength = STOCH_RSI_LENGTH.stoch,
  kSmooth = STOCH_RSI_LENGTH.k,
  dSmooth = STOCH_RSI_LENGTH.d,
): { k: Array<number | null>; d: Array<number | null> } {
  const rsi = rsiSeries(values, rsiLength);
  const raw: Array<number | null> = rsi.map((value, index) => {
    if (value == null) return null;
    const start = index - stochLength + 1;
    if (start < 0) return null;
    let low = Infinity;
    let high = -Infinity;
    for (let j = start; j <= index; j++) {
      const point = rsi[j];
      if (point == null) return null;
      low = Math.min(low, point);
      high = Math.max(high, point);
    }
    if (high === low) return 0;
    return ((value - low) / (high - low)) * 100;
  });
  const k = smaNullable(raw, kSmooth);
  const d = smaNullable(k, dSmooth);
  return { k, d };
}

export function latestStochCross(closes: number[]): {
  dir: "up" | "down";
  fresh: boolean;
  barsAgo: number | null;
  k: number;
  d: number;
} | null {
  if (closes.length < 40) return null;
  const { k, d } = stochRsiSeries(closes);
  let last = closes.length - 1;
  while (last > 0 && (k[last] == null || d[last] == null)) last -= 1;
  if (k[last] == null || d[last] == null) return null;
  let barsAgo = 0;
  for (let i = last; i > 0; i--) {
    const currK = k[i];
    const currD = d[i];
    const prevK = k[i - 1];
    const prevD = d[i - 1];
    if (currK == null || currD == null || prevK == null || prevD == null) break;
    const up = prevK <= prevD && currK > currD;
    const down = prevK >= prevD && currK < currD;
    if (up || down) {
      return { dir: up ? "up" : "down", fresh: i === last, barsAgo, k: k[last] as number, d: d[last] as number };
    }
    barsAgo += 1;
  }
  const above = (k[last] as number) >= (d[last] as number);
  return { dir: above ? "up" : "down", fresh: false, barsAgo: null, k: k[last] as number, d: d[last] as number };
}

export function stochZone(k: number): StochZone {
  if (k >= STOCH_OVERBOUGHT) return "overbought";
  if (k <= STOCH_OVERSOLD) return "oversold";
  return "mid";
}

function decideCall(input: {
  bias: Bias;
  fresh: boolean;
  since: number;
  zone: StochZone | null;
  kCrossUp: boolean;
  kCrossDown: boolean;
  k: number | null;
}): { rule: RuleId; title: string; detail: string } {
  const { bias, fresh, since, zone, kCrossUp, kCrossDown, k } = input;
  const kText = k == null ? "Stoch RSI is not ready" : `%K is ${k.toFixed(1)}`;
  const bull = bias === "Bullish";

  if (zone == null) {
    if (bull && fresh) {
      return {
        rule: "buy",
        title: "Buy",
        detail:
          "The 8 EMA just closed above the 21. Stoch RSI does not have enough bars yet, so this buy is the average cross alone.",
      };
    }
    if (!bull && fresh) {
      return {
        rule: "sell",
        title: "Sell",
        detail:
          "The 8 EMA just closed below the 21. Stoch RSI does not have enough bars yet, so this sell is the average cross alone.",
      };
    }
    return {
      rule: "hold",
      title: "Hold",
      detail: bull
        ? `The 8 EMA is above the 21, but that cross was ${since} candles ago. Stoch RSI is not ready, so there is no new buy.`
        : `The 8 EMA is below the 21, but that cross was ${since} candles ago. Stoch RSI is not ready, so there is no new sell.`,
    };
  }

  const longTrigger = zone === "oversold" || kCrossUp || fresh;
  const shortTrigger = zone === "overbought" || kCrossDown || fresh;

  if (bull && zone !== "overbought" && longTrigger) {
    const why =
      zone === "oversold"
        ? `${kText}, oversold, and the 8 EMA is above the 21.`
        : kCrossUp
          ? `${kText} and it just crossed above %D, with the 8 still above the 21.`
          : `The 8 EMA just closed above the 21 and ${kText}, under 80, so Stoch RSI is not blocking the cross.`;
    return {
      rule: "buy",
      title: "Buy",
      detail: `Both agree. ${why} That is the buy. With leverage, 3× to 5× isolated is enough if you risk about 1% and the stop sits closer than liquidation.`,
    };
  }

  if (!bull && zone !== "oversold" && shortTrigger) {
    const why =
      zone === "overbought"
        ? `${kText}, overbought, and the 8 EMA is below the 21.`
        : kCrossDown
          ? `${kText} and it just crossed below %D, with the 8 still below the 21.`
          : `The 8 EMA just closed below the 21 and ${kText}, over 20, so Stoch RSI is not blocking the cross.`;
    return {
      rule: "sell",
      title: "Sell",
      detail: `Both agree. ${why} Close longs. A short is the leveraged trade, and only if liquidation sits beyond the stop.`,
    };
  }

  if (bull && zone === "overbought") {
    return {
      rule: "hold",
      title: "Hold",
      detail: `The 8 EMA is above the 21, so the trend is up, but ${kText} — overbought. Hold. Do not buy more leverage until %K closes back under 80, and do not sell while the 8 stays above the 21.`,
    };
  }
  if (!bull && zone === "oversold") {
    return {
      rule: "hold",
      title: "Hold",
      detail: `The 8 EMA is below the 21, so the trend is down, but ${kText} — oversold. Hold. Do not open a new short into that low, and do not buy until the 8 closes back above the 21.`,
    };
  }
  return {
    rule: "hold",
    title: "Hold",
    detail: bull
      ? `The 8 EMA is above the 21 and ${kText}, mid-range, with no fresh cross. Hold. A buy needs %K oversold, a %K cross up under 80, or a new 8/21 cross while %K is under 80.`
      : `The 8 EMA is below the 21 and ${kText}, mid-range, with no fresh cross. Hold. A sell needs %K overbought, a %K cross down above 20, or a new 8/21 cross while %K is above 20.`,
  };
}

export function averageTrueRange(candles: Candle[], period = 14): number {
  if (candles.length < 2) return 0;
  const trs: number[] = [];
  for (let i = 1; i < candles.length; i++) {
    const c = candles[i];
    const prev = candles[i - 1].c;
    trs.push(Math.max(c.h - c.l, Math.abs(c.h - prev), Math.abs(c.l - prev)));
  }
  const slice = trs.slice(-period);
  if (!slice.length) return 0;
  return slice.reduce((sum, n) => sum + n, 0) / slice.length;
}

export function liquidationPrice(entry: number, leverage: number, side: Side): number {
  const imr = 1 / leverage;
  if (side === "long") return entry * (1 - imr + MAINTENANCE_MARGIN);
  return entry * (1 + imr - MAINTENANCE_MARGIN);
}

/** Highest leverage at which the stop is still closer than liquidation. */
export function maxLeverageForStop(entry: number, stop: number, side: Side): number {
  if (!(entry > 0) || !(stop > 0)) return 0;
  const denom =
    side === "long" ? 1 + MAINTENANCE_MARGIN - stop / entry : stop / entry - 1 + MAINTENANCE_MARGIN;
  if (denom <= 0) return Number.POSITIVE_INFINITY;
  return 1 / denom;
}

export function suggestedStop(entry: number, atr: number, side: Side): number {
  const dist = Math.max(atr * 1.25, entry * 0.004);
  return side === "long" ? entry - dist : entry + dist;
}

function splitCandles(candles: Candle[], now: number) {
  const ordered = [...candles].sort((a, b) => a.t - b.t);
  const closed: Candle[] = [];
  let forming: Candle | null = null;
  for (const candle of ordered) {
    if (candle.t + FOUR_H_MS <= now) closed.push(candle);
    else forming = candle;
  }
  return { closed, forming };
}

function barsSinceCross(fast: Array<number | null>, slow: Array<number | null>, last: number): number {
  let bars = 0;
  for (let i = last; i > 0; i--) {
    const currF = fast[i];
    const currS = slow[i];
    const prevF = fast[i - 1];
    const prevS = slow[i - 1];
    if (currF == null || currS == null || prevF == null || prevS == null) break;
    const crossed = currF > currS !== prevF > prevS;
    if (crossed) return bars;
    bars += 1;
  }
  return bars;
}

export function readSignal(candles: Candle[], now: number): SignalRead | null {
  const { closed, forming } = splitCandles(candles, now);
  if (closed.length < 30) return null;

  const closedCloses = closed.map((c) => c.c);
  const e8 = emaSeries(closedCloses, 8);
  const e21 = emaSeries(closedCloses, 21);
  const last = closed.length - 1;
  const ema8 = e8[last];
  const ema21 = e21[last];
  if (ema8 == null || ema21 == null) return null;

  const bias: Bias = ema8 > ema21 ? "Bullish" : "Bearish";
  const since = barsSinceCross(e8, e21, last);
  const fresh = since <= 1;
  const crossAt = closed[Math.max(0, last - since)].t;
  const spreadPct = ((ema8 - ema21) / closed[last].c) * 100;

  let developingFlip = false;
  if (forming) {
    const liveCloses = [...closedCloses, forming.c];
    const live8 = emaSeries(liveCloses, 8).at(-1);
    const live21 = emaSeries(liveCloses, 21).at(-1);
    if (live8 != null && live21 != null) {
      const liveBias: Bias = live8 > live21 ? "Bullish" : "Bearish";
      developingFlip = liveBias !== bias;
    }
  }

  const wait = developingFlip
    ? " The candle still open is pushing the averages the other way. This call is the last close, not that unfinished candle."
    : "";
  const stretched =
    !fresh && Math.abs(spreadPct) >= 1.5
      ? " The averages are far apart, so a new position here is a late chase."
      : "";

  const series = forming ? [...closed, forming] : closed;
  const allCloses = series.map((c) => c.c);
  const chart8 = emaSeries(allCloses, 8);
  const chart21 = emaSeries(allCloses, 21);
  const closedStoch = stochRsiSeries(closedCloses);
  const liveStoch = stochRsiSeries(allCloses);
  const stochK = closedStoch.k[last] ?? null;
  const stochD = closedStoch.d[last] ?? null;
  const prevK = last > 0 ? closedStoch.k[last - 1] : null;
  const prevD = last > 0 ? closedStoch.d[last - 1] : null;
  const zone = stochK == null ? null : stochZone(stochK);
  const kCrossUp = stochK != null && stochD != null && prevK != null && prevD != null && prevK <= prevD && stochK > stochD;
  const kCrossDown = stochK != null && stochD != null && prevK != null && prevD != null && prevK >= prevD && stochK < stochD;
  const call = decideCall({ bias, fresh, since, zone, kCrossUp, kCrossDown, k: stochK });
  const chart: ChartPoint[] = series.slice(-90).map((candle, index, arr) => {
    const sourceIndex = series.length - arr.length + index;
    return {
      t: candle.t,
      close: candle.c,
      ema8: chart8[sourceIndex],
      ema21: chart21[sourceIndex],
      stochK: liveStoch.k[sourceIndex],
      stochD: liveStoch.d[sourceIndex],
    };
  });

  const nextCloseAt = forming ? forming.t + FOUR_H_MS : closed[last].t + FOUR_H_MS * 2;

  return {
    bias,
    rule: call.rule,
    fresh,
    ema8,
    ema21,
    spreadPct,
    crossAt,
    barsSinceCross: since,
    developingFlip,
    atr: averageTrueRange(closed, 14),
    actionTitle: call.title,
    actionDetail: `${call.detail}${call.rule === "hold" ? "" : stretched}${wait}`,
    nextCloseAt,
    chart,
    price: (forming ?? closed[last]).c,
    stochK,
    stochD,
    stochZone: zone,
  };
}

function roundTo(n: number, places: number): number {
  const p = 10 ** places;
  return Math.round(n * p) / p;
}

export function planTrade(input: {
  side: Side;
  entry: number;
  stop: number;
  leverage: number;
  riskPct: number;
  equity: number;
  cash: number;
}): TradePlan {
  const { side, entry, stop, leverage, riskPct, equity, cash } = input;
  const blank: TradePlan = {
    qty: 0,
    notional: 0,
    margin: 0,
    liq: 0,
    riskUsd: 0,
    lossAtStop: 0,
    stopDistPct: 0,
    liqDistPct: 0,
    maxLeverage: 0,
    stopInsideLiq: false,
    cappedByMargin: false,
    error: null,
  };

  if (!(entry > 0) || !(stop > 0) || !Number.isFinite(entry) || !Number.isFinite(stop)) {
    return { ...blank, error: "Enter a price and a stop." };
  }
  if (side === "long" && stop >= entry) {
    return { ...blank, error: "A long stop has to sit below the entry." };
  }
  if (side === "short" && stop <= entry) {
    return { ...blank, error: "A short stop has to sit above the entry." };
  }
  if (!(leverage >= 1) || !(equity > 0)) {
    return { ...blank, error: "Equity has to be above zero." };
  }
  if (!(cash > 0)) {
    return { ...blank, error: "No free margin. Close a position or add funds." };
  }

  const distance = Math.abs(entry - stop);
  const riskUsd = equity * (riskPct / 100);
  let qty = riskUsd / distance;
  let cappedByMargin = false;
  const maxQty = (cash * leverage) / entry;
  if (qty > maxQty) {
    qty = maxQty;
    cappedByMargin = true;
  }
  qty = Math.floor(qty * 1e6) / 1e6;
  if (!(qty > 0)) {
    return { ...blank, error: "That size rounds to nothing. Raise risk or free up margin." };
  }

  let notional = qty * entry;
  let margin = notional / leverage;
  if (margin > cash) {
    qty = Math.floor(((cash * leverage) / entry) * 1e6) / 1e6;
    notional = qty * entry;
    margin = notional / leverage;
    cappedByMargin = true;
  }
  margin = roundTo(margin, 2);
  notional = roundTo(notional, 2);
  const liq = liquidationPrice(entry, leverage, side);
  const lossAtStop = roundTo(qty * distance, 2);
  const maxLeverage = maxLeverageForStop(entry, stop, side);
  const stopInsideLiq = side === "long" ? liq >= stop : liq <= stop;

  return {
    qty,
    notional,
    margin,
    liq,
    riskUsd: roundTo(riskUsd, 2),
    lossAtStop,
    stopDistPct: (distance / entry) * 100,
    liqDistPct: (Math.abs(liq - entry) / entry) * 100,
    maxLeverage,
    stopInsideLiq,
    cappedByMargin,
    error: null,
  };
}
