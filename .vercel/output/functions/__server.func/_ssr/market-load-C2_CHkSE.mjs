import { t as latestStochCross } from "./signal-DO__Ug9v.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/market-load-C2_CHkSE.js
var DAY = 864e5;
async function getJson(url) {
	const res = await fetch(url, {
		headers: { accept: "application/json" },
		signal: AbortSignal.timeout(8e3)
	});
	if (!res.ok) throw new Error(`Feed answered ${res.status}`);
	return res.json();
}
function clean(candles) {
	const sorted = [...candles].sort((a, b) => a.t - b.t);
	const out = [];
	for (const candle of sorted) {
		if (![
			candle.o,
			candle.h,
			candle.l,
			candle.c,
			candle.t
		].every(Number.isFinite)) continue;
		if (!(candle.c > 0)) continue;
		if (out.length && out[out.length - 1].t === candle.t) out[out.length - 1] = candle;
		else out.push(candle);
	}
	if (out.length < 40) throw new Error("Not enough candles");
	return out;
}
function applyLastPrice(candles, price) {
	if (!(price > 0)) return candles;
	const next = candles.slice();
	const last = next[next.length - 1];
	next[next.length - 1] = {
		...last,
		c: price,
		h: Math.max(last.h, price),
		l: Math.min(last.l, price)
	};
	return next;
}
function changeFromCandles(candles, price, now) {
	const window = candles.filter((c) => c.t >= now - DAY);
	const sample = window.length ? window : candles.slice(-6);
	const ref = sample[0]?.o || price;
	const high24 = Math.max(price, ...sample.map((c) => c.h));
	const low24 = Math.min(price, ...sample.map((c) => c.l));
	return {
		changePct: ref ? (price - ref) / ref * 100 : 0,
		high24,
		low24
	};
}
function parseKlines(raw) {
	if (!Array.isArray(raw)) return [];
	const candles = [];
	for (const row of raw) {
		const k = row;
		const candle = {
			t: Number(k[0]),
			o: Number(k[1]),
			h: Number(k[2]),
			l: Number(k[3]),
			c: Number(k[4])
		};
		if (![
			candle.o,
			candle.h,
			candle.l,
			candle.c,
			candle.t
		].every(Number.isFinite) || !(candle.c > 0)) continue;
		candles.push(candle);
	}
	candles.sort((a, b) => a.t - b.t);
	const out = [];
	for (const candle of candles) if (out.length && out[out.length - 1].t === candle.t) out[out.length - 1] = candle;
	else out.push(candle);
	return out;
}
async function klines(interval, limit) {
	const urls = [`https://api.binance.us/api/v3/klines?symbol=BTCUSDT&interval=${interval}&limit=${limit}`, `https://api.mexc.com/api/v3/klines?symbol=BTCUSDT&interval=${interval}&limit=${limit}`];
	for (const url of urls) try {
		const candles = parseKlines(await getJson(url));
		if (candles.length >= 40) return candles;
	} catch {
		continue;
	}
	return [];
}
function closedBars(candles, barMs, now) {
	return candles.filter((candle) => candle.t + barMs <= now);
}
/** Build a higher timeframe from a smaller one. Drops any bucket that is still open or missing a bar. */
function aggregate(candles, sourceMs, bucketMs, now) {
	const need = bucketMs / sourceMs;
	const buckets = /* @__PURE__ */ new Map();
	for (const candle of closedBars(candles, sourceMs, now)) {
		const key = Math.floor(candle.t / bucketMs) * bucketMs;
		const hit = buckets.get(key);
		if (!hit) {
			buckets.set(key, {
				t: key,
				o: candle.o,
				h: candle.h,
				l: candle.l,
				c: candle.c,
				n: 1
			});
			continue;
		}
		hit.h = Math.max(hit.h, candle.h);
		hit.l = Math.min(hit.l, candle.l);
		hit.c = candle.c;
		hit.n += 1;
	}
	return [...buckets.values()].filter((bar) => bar.n === need && bar.t + bucketMs <= now).map(({ n: _n, ...bar }) => bar).sort((a, b) => a.t - b.t);
}
function frameFrom(label, candles) {
	const cross = latestStochCross(candles.map((candle) => candle.c));
	return {
		label,
		dir: cross?.dir ?? null,
		fresh: cross?.fresh ?? false,
		barsAgo: cross?.barsAgo ?? null,
		k: cross?.k ?? null,
		d: cross?.d ?? null
	};
}
var MIN = 6e4;
async function loadStochFrames(fourHour, now) {
	const [m15, h1, h2] = await Promise.all([
		klines("15m", 200),
		klines("1h", 210),
		klines("2h", 120)
	]);
	return [
		frameFrom("15m", closedBars(m15, 15 * MIN, now)),
		frameFrom("45m", aggregate(m15, 15 * MIN, 45 * MIN, now)),
		frameFrom("1h", closedBars(h1, 60 * MIN, now)),
		frameFrom("2h", closedBars(h2, 120 * MIN, now)),
		frameFrom("3h", aggregate(h1, 60 * MIN, 180 * MIN, now)),
		frameFrom("4h", closedBars(fourHour, 240 * MIN, now))
	];
}
function blankFrames() {
	return [
		"15m",
		"45m",
		"1h",
		"2h",
		"3h",
		"4h"
	].map((label) => ({
		label,
		dir: null,
		fresh: false,
		barsAgo: null,
		k: null,
		d: null
	}));
}
function binanceCandles(raw) {
	if (!Array.isArray(raw)) throw new Error("Unexpected candle payload");
	return clean(raw.map((row) => {
		const k = row;
		return {
			t: Number(k[0]),
			o: Number(k[1]),
			h: Number(k[2]),
			l: Number(k[3]),
			c: Number(k[4])
		};
	}));
}
async function fromBinanceUs(now) {
	const [klines, ticker] = await Promise.all([getJson("https://api.binance.us/api/v3/klines?symbol=BTCUSDT&interval=4h&limit=300"), getJson("https://api.binance.us/api/v3/ticker/24hr?symbol=BTCUSDT")]);
	const t = ticker;
	const price = Number(t.lastPrice);
	const candles = applyLastPrice(binanceCandles(klines), price);
	return {
		source: "Binance.US",
		symbol: "BTCUSDT",
		price,
		changePct: Number(t.priceChangePercent),
		high24: Number(t.highPrice),
		low24: Number(t.lowPrice),
		candles,
		fetchedAt: now
	};
}
async function fromMexc(now) {
	const [klines, ticker] = await Promise.all([getJson("https://api.mexc.com/api/v3/klines?symbol=BTCUSDT&interval=4h&limit=300"), getJson("https://api.mexc.com/api/v3/ticker/24hr?symbol=BTCUSDT")]);
	const t = ticker;
	const price = Number(t.lastPrice);
	return {
		source: "MEXC",
		symbol: "BTCUSDT",
		price,
		changePct: Number(t.priceChangePercent),
		high24: Number(t.highPrice),
		low24: Number(t.lowPrice),
		candles: applyLastPrice(binanceCandles(klines), price),
		fetchedAt: now
	};
}
async function fromOkx(now) {
	const [candleBody, tickerBody] = await Promise.all([getJson("https://www.okx.com/api/v5/market/candles?instId=BTC-USDT&bar=4H&limit=300"), getJson("https://www.okx.com/api/v5/market/ticker?instId=BTC-USDT")]);
	const rows = candleBody.data;
	const tick = tickerBody.data?.[0];
	if (!rows || !tick) throw new Error("OKX payload missing");
	const price = Number(tick.last);
	const candles = applyLastPrice(clean(rows.map((k) => ({
		t: Number(k[0]),
		o: Number(k[1]),
		h: Number(k[2]),
		l: Number(k[3]),
		c: Number(k[4])
	}))), price);
	const open24 = Number(tick.open24h);
	return {
		source: "OKX",
		symbol: "BTCUSDT",
		price,
		changePct: open24 ? (price - open24) / open24 * 100 : changeFromCandles(candles, price, now).changePct,
		high24: Number(tick.high24h) || changeFromCandles(candles, price, now).high24,
		low24: Number(tick.low24h) || changeFromCandles(candles, price, now).low24,
		candles,
		fetchedAt: now
	};
}
async function fromKraken(now) {
	const result = (await getJson("https://api.kraken.com/0/public/OHLC?pair=XBTUSDT&interval=240")).result;
	const series = result && Object.values(result).find((value) => Array.isArray(value));
	if (!Array.isArray(series)) throw new Error("Kraken payload missing");
	const candles = clean(series.map((row) => {
		const k = row;
		return {
			t: Number(k[0]) * 1e3,
			o: Number(k[1]),
			h: Number(k[2]),
			l: Number(k[3]),
			c: Number(k[4])
		};
	}));
	const price = candles[candles.length - 1].c;
	const day = changeFromCandles(candles, price, now);
	return {
		source: "Kraken",
		symbol: "BTCUSDT",
		price,
		changePct: day.changePct,
		high24: day.high24,
		low24: day.low24,
		candles,
		fetchedAt: now
	};
}
async function loadMarket() {
	const now = Date.now();
	const sources = [
		fromBinanceUs,
		fromMexc,
		fromOkx,
		fromKraken
	];
	for (const source of sources) try {
		const snap = await source(now);
		if (!(snap.price > 0) || !Number.isFinite(snap.changePct)) throw new Error("Bad price");
		let frames = blankFrames();
		try {
			frames = await loadStochFrames(snap.candles, now);
		} catch {
			frames = blankFrames();
		}
		return {
			...snap,
			frames
		};
	} catch {
		continue;
	}
	throw new Error("Bitcoin price feed is unreachable right now. Try refresh in a moment.");
}
//#endregion
export { loadMarket };
