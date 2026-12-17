//#region node_modules/.nitro/vite/services/ssr/assets/signal-BDVuAcz3.js
var FOUR_H_MS = 144e5;
/** Small-position BTC maintenance margin used only as a liquidation estimate. */
var MAINTENANCE_MARGIN = .004;
var STOCH_RSI_LENGTH = {
	rsi: 14,
	stoch: 14,
	k: 3,
	d: 3
};
function emaSeries(values, period) {
	const out = new Array(values.length).fill(null);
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
function rsiFromAverages(avgGain, avgLoss) {
	if (avgLoss === 0) return 100;
	return 100 - 100 / (1 + avgGain / avgLoss);
}
/** Wilder RSI, same smoothing TradingView uses. First value lands at index `period`. */
function rsiSeries(values, period = 14) {
	const out = new Array(values.length).fill(null);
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
function smaNullable(values, period) {
	const out = new Array(values.length).fill(null);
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
function stochRsiSeries(values, rsiLength = STOCH_RSI_LENGTH.rsi, stochLength = STOCH_RSI_LENGTH.stoch, kSmooth = STOCH_RSI_LENGTH.k, dSmooth = STOCH_RSI_LENGTH.d) {
	const rsi = rsiSeries(values, rsiLength);
	const k = smaNullable(rsi.map((value, index) => {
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
		return (value - low) / (high - low) * 100;
	}), kSmooth);
	return {
		k,
		d: smaNullable(k, dSmooth)
	};
}
/** Standard MACD: 12 EMA minus 26 EMA, 9 EMA signal, histogram = MACD − signal. */
function macdSeries(values, fast = 12, slow = 26, signalPeriod = 9) {
	const emaFast = emaSeries(values, fast);
	const emaSlow = emaSeries(values, slow);
	const macd = values.map((_, index) => {
		const fastValue = emaFast[index];
		const slowValue = emaSlow[index];
		if (fastValue == null || slowValue == null) return null;
		return fastValue - slowValue;
	});
	const signal = new Array(values.length).fill(null);
	const hist = new Array(values.length).fill(null);
	const first = macd.findIndex((value) => value != null);
	if (first >= 0) {
		const signalTail = emaSeries(macd.slice(first).map((value) => value), signalPeriod);
		for (let i = 0; i < signalTail.length; i++) {
			const signalValue = signalTail[i];
			signal[first + i] = signalValue;
			const macdValue = macd[first + i];
			if (signalValue != null && macdValue != null) hist[first + i] = macdValue - signalValue;
		}
	}
	return {
		macd,
		signal,
		hist
	};
}
function signedStep(now, then) {
	if (now > then) return "up";
	if (now < then) return "down";
	return "flat";
}
function voteScore(lean) {
	if (lean === "up") return 1;
	if (lean === "down") return -1;
	return 0;
}
/** Direction lean from the last 12 closed bars. Needs the 8/21, Stoch RSI, and MACD to already be calculated. */
function scanLastTwelve(input) {
	const last = input.closes.length - 1;
	const start = last - 11;
	if (start < 1) return null;
	const ema8 = input.ema8[last];
	const ema21 = input.ema21[last];
	const ema8Then = input.ema8[start];
	const kNow = input.k[last];
	const dNow = input.d[last];
	const kThen = input.k[start];
	const macdNow = input.macd[last];
	const signalNow = input.macdSignal[last];
	const histNow = input.hist[last];
	const histThen = input.hist[start];
	if (ema8 == null || ema21 == null || ema8Then == null || kNow == null || dNow == null || kThen == null || macdNow == null || signalNow == null || histNow == null || histThen == null) return null;
	const maPos = ema8 > ema21 ? "up" : "down";
	const maSlope = signedStep(ema8, ema8Then);
	const maLean = maPos === maSlope || maSlope === "flat" ? maPos : "flat";
	const maNote = maLean === "flat" ? `8 is ${maPos === "up" ? "above" : "below"} the 21, but the 8 is ${maSlope === "up" ? "rising" : "falling"}` : `8 is ${ema8 > ema21 ? "above" : "below"} the 21 and ${maSlope === "down" ? "falling" : "rising"}`;
	let stochCross = "flat";
	for (let i = start + 1; i <= last; i++) {
		const currK = input.k[i];
		const currD = input.d[i];
		const prevK = input.k[i - 1];
		const prevD = input.d[i - 1];
		if (currK == null || currD == null || prevK == null || prevD == null) continue;
		if (prevK <= prevD && currK > currD) stochCross = "up";
		else if (prevK >= prevD && currK < currD) stochCross = "down";
	}
	const kSlope = signedStep(kNow, kThen);
	const zone = stochZone(kNow);
	let stochLean = stochCross === "flat" ? kSlope : stochCross;
	if (zone === "overbought" && stochLean === "up") stochLean = "flat";
	if (zone === "oversold" && stochLean === "down") stochLean = "flat";
	const stochNote = stochLean === "flat" && zone === "overbought" ? `%K ${kNow.toFixed(0)} is overbought, so it does not vote up` : stochLean === "flat" && zone === "oversold" ? `%K ${kNow.toFixed(0)} is oversold, so it does not vote down` : stochCross !== "flat" ? `%K crossed ${stochCross} inside these 12 bars and is ${kNow.toFixed(0)}` : `%K ${kSlope === "down" ? "fell" : "rose"} to ${kNow.toFixed(0)} across these 12 bars`;
	let risingSteps = 0;
	let fallingSteps = 0;
	let macdCross = "flat";
	for (let i = start + 1; i <= last; i++) {
		const bar = input.hist[i];
		const prev = input.hist[i - 1];
		if (bar != null && prev != null) {
			if (bar > prev) risingSteps += 1;
			else if (bar < prev) fallingSteps += 1;
		}
		const macd = input.macd[i];
		const signal = input.macdSignal[i];
		const prevMacd = input.macd[i - 1];
		const prevSignal = input.macdSignal[i - 1];
		if (macd == null || signal == null || prevMacd == null || prevSignal == null) continue;
		if (prevMacd <= prevSignal && macd > signal) macdCross = "up";
		else if (prevMacd >= prevSignal && macd < signal) macdCross = "down";
	}
	const histSlope = risingSteps === fallingSteps ? signedStep(histNow, histThen) : risingSteps > fallingSteps ? "up" : "down";
	const histSign = histNow > 0 ? "up" : histNow < 0 ? "down" : "flat";
	const macdLean = macdCross !== "flat" ? macdCross : histSign === histSlope || histSlope === "flat" ? histSign : "flat";
	const macdNote = macdCross !== "flat" ? `MACD crossed ${macdCross} the signal. Histogram is ${histNow >= 0 ? "above" : "below"} zero` : `Histogram is ${histNow >= 0 ? "above" : "below"} zero and ${histSlope === "down" ? "fading" : "building"}`;
	const votes = [
		{
			tool: "8 / 21",
			lean: maLean,
			note: maNote
		},
		{
			tool: "Stoch RSI",
			lean: stochLean,
			note: stochNote
		},
		{
			tool: "MACD",
			lean: macdLean,
			note: macdNote
		}
	];
	const score = votes.reduce((sum, vote) => sum + voteScore(vote.lean), 0);
	const lean = score >= 2 ? "up" : score <= -2 ? "down" : "unclear";
	let higherCloses = 0;
	for (let i = start + 1; i <= last; i++) if (input.closes[i] > input.closes[i - 1]) higherCloses += 1;
	const changePct = (input.closes[last] - input.closes[start]) / input.closes[start] * 100;
	const against = votes.filter((vote) => vote.lean !== lean && lean !== "unclear").map((vote) => vote.tool);
	return {
		lean,
		votes,
		detail: lean === "unclear" ? "The 8/21, Stoch RSI, and MACD do not agree on the last 12 closed 4-hour candles, so there is no clear next move." : against.length ? `Two of the three point ${lean}. ${against.join(" and ")} does not. That is the lean for the next 4-hour push, not a guarantee.` : `The 8/21, Stoch RSI, and MACD all point ${lean} on the last 12 closed 4-hour candles. That is the lean for the next push, not a guarantee.`,
		higherCloses,
		changePct,
		macd: macdNow,
		macdSignal: signalNow,
		hist: histNow
	};
}
function latestStochCross(closes) {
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
		if (up || prevK >= prevD && currK < currD) return {
			dir: up ? "up" : "down",
			fresh: i === last,
			barsAgo,
			k: k[last],
			d: d[last]
		};
		barsAgo += 1;
	}
	return {
		dir: k[last] >= d[last] ? "up" : "down",
		fresh: false,
		barsAgo: null,
		k: k[last],
		d: d[last]
	};
}
function stochZone(k) {
	if (k >= 80) return "overbought";
	if (k <= 20) return "oversold";
	return "mid";
}
function decideCall(input) {
	const { bias, fresh, since, zone, kCrossUp, kCrossDown, k } = input;
	const kText = k == null ? "Stoch RSI is not ready" : `%K is ${k.toFixed(1)}`;
	const bull = bias === "Bullish";
	if (zone == null) {
		if (bull && fresh) return {
			rule: "buy",
			title: "Buy",
			detail: "The 8 EMA just closed above the 21. Stoch RSI does not have enough bars yet, so this buy is the average cross alone."
		};
		if (!bull && fresh) return {
			rule: "sell",
			title: "Sell",
			detail: "The 8 EMA just closed below the 21. Stoch RSI does not have enough bars yet, so this sell is the average cross alone."
		};
		return {
			rule: "hold",
			title: "Hold",
			detail: bull ? `The 8 EMA is above the 21, but that cross was ${since} candles ago. Stoch RSI is not ready, so there is no new buy.` : `The 8 EMA is below the 21, but that cross was ${since} candles ago. Stoch RSI is not ready, so there is no new sell.`
		};
	}
	const longTrigger = zone === "oversold" || kCrossUp || fresh;
	const shortTrigger = zone === "overbought" || kCrossDown || fresh;
	if (bull && zone !== "overbought" && longTrigger) return {
		rule: "buy",
		title: "Buy",
		detail: `Both agree. ${zone === "oversold" ? `${kText}, oversold, and the 8 EMA is above the 21.` : kCrossUp ? `${kText} and it just crossed above %D, with the 8 still above the 21.` : `The 8 EMA just closed above the 21 and ${kText}, under 80, so Stoch RSI is not blocking the cross.`} That is the buy. With leverage, 3× to 5× isolated is enough if you risk about 1% and the stop sits closer than liquidation.`
	};
	if (!bull && zone !== "oversold" && shortTrigger) return {
		rule: "sell",
		title: "Sell",
		detail: `Both agree. ${zone === "overbought" ? `${kText}, overbought, and the 8 EMA is below the 21.` : kCrossDown ? `${kText} and it just crossed below %D, with the 8 still below the 21.` : `The 8 EMA just closed below the 21 and ${kText}, over 20, so Stoch RSI is not blocking the cross.`} Close longs. A short is the leveraged trade, and only if liquidation sits beyond the stop.`
	};
	if (bull && zone === "overbought") return {
		rule: "hold",
		title: "Hold",
		detail: `The 8 EMA is above the 21, so the trend is up, but ${kText} — overbought. Hold. Do not buy more leverage until %K closes back under 80, and do not sell while the 8 stays above the 21.`
	};
	if (!bull && zone === "oversold") return {
		rule: "hold",
		title: "Hold",
		detail: `The 8 EMA is below the 21, so the trend is down, but ${kText} — oversold. Hold. Do not open a new short into that low, and do not buy until the 8 closes back above the 21.`
	};
	return {
		rule: "hold",
		title: "Hold",
		detail: bull ? `The 8 EMA is above the 21 and ${kText}, mid-range, with no fresh cross. Hold. A buy needs %K oversold, a %K cross up under 80, or a new 8/21 cross while %K is under 80.` : `The 8 EMA is below the 21 and ${kText}, mid-range, with no fresh cross. Hold. A sell needs %K overbought, a %K cross down above 20, or a new 8/21 cross while %K is above 20.`
	};
}
function averageTrueRange(candles, period = 14) {
	if (candles.length < 2) return 0;
	const trs = [];
	for (let i = 1; i < candles.length; i++) {
		const c = candles[i];
		const prev = candles[i - 1].c;
		trs.push(Math.max(c.h - c.l, Math.abs(c.h - prev), Math.abs(c.l - prev)));
	}
	const slice = trs.slice(-period);
	if (!slice.length) return 0;
	return slice.reduce((sum, n) => sum + n, 0) / slice.length;
}
function liquidationPrice(entry, leverage, side) {
	const imr = 1 / leverage;
	if (side === "long") return entry * (1 - imr + MAINTENANCE_MARGIN);
	return entry * (1 + imr - MAINTENANCE_MARGIN);
}
/** Highest leverage at which the stop is still closer than liquidation. */
function maxLeverageForStop(entry, stop, side) {
	if (!(entry > 0) || !(stop > 0)) return 0;
	const denom = side === "long" ? 1.004 - stop / entry : stop / entry - 1 + MAINTENANCE_MARGIN;
	if (denom <= 0) return Number.POSITIVE_INFINITY;
	return 1 / denom;
}
function suggestedStop(entry, atr, side) {
	const dist = Math.max(atr * 1.25, entry * .004);
	return side === "long" ? entry - dist : entry + dist;
}
function splitCandles(candles, now) {
	const ordered = [...candles].sort((a, b) => a.t - b.t);
	const closed = [];
	let forming = null;
	for (const candle of ordered) if (candle.t + 144e5 <= now) closed.push(candle);
	else forming = candle;
	return {
		closed,
		forming
	};
}
function barsSinceCross(fast, slow, last) {
	let bars = 0;
	for (let i = last; i > 0; i--) {
		const currF = fast[i];
		const currS = slow[i];
		const prevF = fast[i - 1];
		const prevS = slow[i - 1];
		if (currF == null || currS == null || prevF == null || prevS == null) break;
		if (currF > currS !== prevF > prevS) return bars;
		bars += 1;
	}
	return bars;
}
function readSignal(candles, now) {
	const { closed, forming } = splitCandles(candles, now);
	if (closed.length < 30) return null;
	const closedCloses = closed.map((c) => c.c);
	const e8 = emaSeries(closedCloses, 8);
	const e21 = emaSeries(closedCloses, 21);
	const last = closed.length - 1;
	const ema8 = e8[last];
	const ema21 = e21[last];
	if (ema8 == null || ema21 == null) return null;
	const bias = ema8 > ema21 ? "Bullish" : "Bearish";
	const since = barsSinceCross(e8, e21, last);
	const fresh = since <= 1;
	const crossAt = closed[Math.max(0, last - since)].t;
	const spreadPct = (ema8 - ema21) / closed[last].c * 100;
	let developingFlip = false;
	if (forming) {
		const liveCloses = [...closedCloses, forming.c];
		const live8 = emaSeries(liveCloses, 8).at(-1);
		const live21 = emaSeries(liveCloses, 21).at(-1);
		if (live8 != null && live21 != null) developingFlip = (live8 > live21 ? "Bullish" : "Bearish") !== bias;
	}
	const wait = developingFlip ? " The candle still open is pushing the averages the other way. This call is the last close, not that unfinished candle." : "";
	const stretched = !fresh && Math.abs(spreadPct) >= 1.5 ? " The averages are far apart, so a new position here is a late chase." : "";
	const series = forming ? [...closed, forming] : closed;
	const allCloses = series.map((c) => c.c);
	const chart8 = emaSeries(allCloses, 8);
	const chart21 = emaSeries(allCloses, 21);
	const closedStoch = stochRsiSeries(closedCloses);
	const liveStoch = stochRsiSeries(allCloses);
	const closedMacd = macdSeries(closedCloses);
	const liveMacd = macdSeries(allCloses);
	const stochK = closedStoch.k[last] ?? null;
	const stochD = closedStoch.d[last] ?? null;
	const prevK = last > 0 ? closedStoch.k[last - 1] : null;
	const prevD = last > 0 ? closedStoch.d[last - 1] : null;
	const zone = stochK == null ? null : stochZone(stochK);
	const call = decideCall({
		bias,
		fresh,
		since,
		zone,
		kCrossUp: stochK != null && stochD != null && prevK != null && prevD != null && prevK <= prevD && stochK > stochD,
		kCrossDown: stochK != null && stochD != null && prevK != null && prevD != null && prevK >= prevD && stochK < stochD,
		k: stochK
	});
	const scan = scanLastTwelve({
		closes: closedCloses,
		ema8: e8,
		ema21: e21,
		k: closedStoch.k,
		d: closedStoch.d,
		macd: closedMacd.macd,
		macdSignal: closedMacd.signal,
		hist: closedMacd.hist
	});
	const chart = series.slice(-90).map((candle, index, arr) => {
		const sourceIndex = series.length - arr.length + index;
		return {
			t: candle.t,
			close: candle.c,
			ema8: chart8[sourceIndex],
			ema21: chart21[sourceIndex],
			stochK: liveStoch.k[sourceIndex],
			stochD: liveStoch.d[sourceIndex],
			macd: liveMacd.macd[sourceIndex],
			macdSignal: liveMacd.signal[sourceIndex],
			macdHist: liveMacd.hist[sourceIndex]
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
		scan
	};
}
function roundTo(n, places) {
	const p = 10 ** places;
	return Math.round(n * p) / p;
}
function planTrade(input) {
	const { side, entry, stop, leverage, riskPct, equity, cash } = input;
	const blank = {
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
		error: null
	};
	if (!(entry > 0) || !(stop > 0) || !Number.isFinite(entry) || !Number.isFinite(stop)) return {
		...blank,
		error: "Enter a price and a stop."
	};
	if (side === "long" && stop >= entry) return {
		...blank,
		error: "A long stop has to sit below the entry."
	};
	if (side === "short" && stop <= entry) return {
		...blank,
		error: "A short stop has to sit above the entry."
	};
	if (!(leverage >= 1) || !(equity > 0)) return {
		...blank,
		error: "Equity has to be above zero."
	};
	if (!(cash > 0)) return {
		...blank,
		error: "No free margin. Close a position or add funds."
	};
	const distance = Math.abs(entry - stop);
	const riskUsd = equity * (riskPct / 100);
	let qty = riskUsd / distance;
	let cappedByMargin = false;
	const maxQty = cash * leverage / entry;
	if (qty > maxQty) {
		qty = maxQty;
		cappedByMargin = true;
	}
	qty = Math.floor(qty * 1e6) / 1e6;
	if (!(qty > 0)) return {
		...blank,
		error: "That size rounds to nothing. Raise risk or free up margin."
	};
	let notional = qty * entry;
	let margin = notional / leverage;
	if (margin > cash) {
		qty = Math.floor(cash * leverage / entry * 1e6) / 1e6;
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
		stopDistPct: distance / entry * 100,
		liqDistPct: Math.abs(liq - entry) / entry * 100,
		maxLeverage,
		stopInsideLiq,
		cappedByMargin,
		error: null
	};
}
//#endregion
export { suggestedStop as i, planTrade as n, readSignal as r, latestStochCross as t };
