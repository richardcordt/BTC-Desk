import { i as __toESM } from "../_runtime.mjs";
import { i as suggestedStop, n as planTrade, r as readSignal } from "./signal-BDVuAcz3.mjs";
import { i as require_react, r as require_jsx_runtime, t as useQuery } from "../_libs/react+tanstack__react-query.mjs";
import { n as RefreshCw } from "../_libs/lucide-react.mjs";
import { n as Route, r as getMarket } from "./router-BLmrTXbR.mjs";
import { n as create, t as persist } from "../_libs/zustand.mjs";
import { a as Line, c as Bar, d as Tooltip, i as XAxis, l as Cell, n as LineChart, o as CartesianGrid, r as YAxis, s as ReferenceLine, t as ComposedChart, u as ResponsiveContainer } from "../_libs/recharts+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-BpaGkpof.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var STARTING_CASH = 1e4;
function round2(n) {
	return Math.round(n * 100) / 100;
}
function newId() {
	if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
	return `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
function unrealizedPnl(position, price) {
	const raw = position.side === "long" ? (price - position.entry) * position.qty : (position.entry - price) * position.qty;
	return Math.max(raw, -position.margin);
}
var useBook = create()(persist((set, get) => ({
	cash: STARTING_CASH,
	leverage: 5,
	riskPct: 1,
	positions: [],
	history: [],
	setLeverage: (leverage) => set({ leverage: Math.min(20, Math.max(1, Math.round(leverage))) }),
	setRiskPct: (riskPct) => set({ riskPct }),
	openPosition: (input) => {
		if (!(input.margin > 0) || input.margin > get().cash + .001) return false;
		const position = {
			...input,
			id: newId(),
			openedAt: Date.now()
		};
		set({
			cash: round2(get().cash - input.margin),
			positions: [position, ...get().positions]
		});
		return true;
	},
	closePosition: (id, exit) => {
		const position = get().positions.find((item) => item.id === id);
		if (!position || !(exit > 0)) return null;
		const liq = position.side === "long" ? position.entry * (1 - 1 / position.leverage + .004) : position.entry * (1 + 1 / position.leverage - .004);
		const liquidated = position.side === "long" ? exit <= liq : exit >= liq;
		let pnl = position.side === "long" ? (exit - position.entry) * position.qty : (position.entry - exit) * position.qty;
		if (liquidated || pnl < -position.margin) pnl = -position.margin;
		pnl = round2(pnl);
		const trade = {
			id: position.id,
			side: position.side,
			entry: position.entry,
			exit: liquidated ? liq : exit,
			qty: position.qty,
			leverage: position.leverage,
			margin: position.margin,
			pnl,
			liquidated,
			openedAt: position.openedAt,
			closedAt: Date.now()
		};
		set({
			cash: round2(get().cash + position.margin + pnl),
			positions: get().positions.filter((item) => item.id !== id),
			history: [trade, ...get().history].slice(0, 40)
		});
		return trade;
	},
	addCash: (amount) => {
		if (!(amount > 0) || !Number.isFinite(amount)) return;
		set({ cash: round2(get().cash + amount) });
	},
	withdraw: (amount) => {
		if (!(amount > 0) || !Number.isFinite(amount)) return;
		set({ cash: round2(Math.max(0, get().cash - amount)) });
	},
	reset: () => set({
		cash: STARTING_CASH,
		positions: [],
		history: []
	})
}), {
	name: "btc-desk-book-v1",
	skipHydration: true,
	partialize: (state) => ({
		cash: state.cash,
		leverage: state.leverage,
		riskPct: state.riskPct,
		positions: state.positions,
		history: state.history
	})
}));
var MONTHS = [
	"Jan",
	"Feb",
	"Mar",
	"Apr",
	"May",
	"Jun",
	"Jul",
	"Aug",
	"Sep",
	"Oct",
	"Nov",
	"Dec"
];
var usd = new Intl.NumberFormat("en-US", {
	style: "currency",
	currency: "USD",
	minimumFractionDigits: 2,
	maximumFractionDigits: 2
});
function money(n) {
	if (!Number.isFinite(n)) return "—";
	return usd.format(n);
}
function signedMoney(n) {
	if (!Number.isFinite(n)) return "—";
	if (n > 0) return `+${usd.format(n)}`;
	return usd.format(n);
}
function px(n) {
	return money(n);
}
function signedPct(n) {
	if (!Number.isFinite(n)) return "—";
	const body = `${Math.abs(n).toFixed(2)}%`;
	if (n > 0) return `+${body}`;
	if (n < 0) return `-${body}`;
	return body;
}
function btc(n) {
	if (!Number.isFinite(n)) return "—";
	return `${n.toLocaleString("en-US", { maximumFractionDigits: 6 })} BTC`;
}
function utcStamp(ms) {
	const d = new Date(ms);
	const hh = String(d.getUTCHours()).padStart(2, "0");
	const mm = String(d.getUTCMinutes()).padStart(2, "0");
	return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} · ${hh}:${mm} UTC`;
}
function dayLabel(ms) {
	const d = new Date(ms);
	return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}
function countdown(ms) {
	if (ms <= 0) return "closing now";
	const total = Math.floor(ms / 1e3);
	const h = Math.floor(total / 3600);
	const m = Math.floor(total % 3600 / 60);
	const s = total % 60;
	if (h > 0) return `${h}h ${String(m).padStart(2, "0")}m`;
	return `${m}m ${String(s).padStart(2, "0")}s`;
}
var tooltipStyle = {
	background: "var(--color-surface-2)",
	border: "1px solid var(--color-line)",
	borderRadius: 12,
	fontSize: 12
};
function PriceChart({ points }) {
	const data = points.map((point) => ({
		...point,
		price: point.close
	}));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "h-64 w-full min-w-0",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResponsiveContainer, {
			width: "100%",
			height: "100%",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(LineChart, {
				data,
				margin: {
					top: 8,
					right: 4,
					left: 0,
					bottom: 0
				},
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CartesianGrid, {
						stroke: "var(--color-line)",
						vertical: false
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(XAxis, {
						dataKey: "t",
						tickFormatter: dayLabel,
						minTickGap: 40,
						tick: {
							fill: "var(--color-muted)",
							fontSize: 11
						},
						axisLine: false,
						tickLine: false
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(YAxis, {
						domain: ["auto", "auto"],
						tickFormatter: (value) => `${Math.round(value / 1e3)}k`,
						width: 40,
						tick: {
							fill: "var(--color-muted)",
							fontSize: 11
						},
						axisLine: false,
						tickLine: false
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tooltip, {
						contentStyle: tooltipStyle,
						labelFormatter: (label) => utcStamp(Number(label)),
						formatter: (value, name) => {
							const n = typeof value === "number" ? value : Number(value);
							const label = name === "ema8" ? "8 EMA" : name === "ema21" ? "21 EMA" : "Price";
							return [px(n), label];
						}
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Line, {
						type: "monotone",
						dataKey: "price",
						stroke: "var(--color-fg)",
						dot: false,
						strokeWidth: 1.6,
						isAnimationActive: false
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Line, {
						type: "monotone",
						dataKey: "ema8",
						stroke: "var(--color-accent)",
						dot: false,
						strokeWidth: 2,
						connectNulls: true,
						isAnimationActive: false
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Line, {
						type: "monotone",
						dataKey: "ema21",
						stroke: "var(--color-muted)",
						dot: false,
						strokeWidth: 1.6,
						connectNulls: true,
						isAnimationActive: false
					})
				]
			})
		})
	});
}
function StochChart({ points }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "h-36 w-full min-w-0",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResponsiveContainer, {
			width: "100%",
			height: "100%",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(LineChart, {
				data: points,
				margin: {
					top: 8,
					right: 4,
					left: 0,
					bottom: 0
				},
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CartesianGrid, {
						stroke: "var(--color-line)",
						vertical: false
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(XAxis, {
						dataKey: "t",
						hide: true
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(YAxis, {
						domain: [0, 100],
						ticks: [
							0,
							20,
							50,
							80,
							100
						],
						width: 40,
						tick: {
							fill: "var(--color-muted)",
							fontSize: 11
						},
						axisLine: false,
						tickLine: false
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReferenceLine, {
						y: 80,
						stroke: "var(--color-down)",
						strokeDasharray: "4 4"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReferenceLine, {
						y: 20,
						stroke: "var(--color-up)",
						strokeDasharray: "4 4"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tooltip, {
						contentStyle: tooltipStyle,
						labelFormatter: (label) => utcStamp(Number(label)),
						formatter: (value, name) => {
							const n = typeof value === "number" ? value : Number(value);
							const label = name === "stochK" ? "%K" : "%D";
							return [Number.isFinite(n) ? n.toFixed(1) : "—", label];
						}
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Line, {
						type: "monotone",
						dataKey: "stochK",
						stroke: "var(--color-accent)",
						dot: false,
						strokeWidth: 2,
						connectNulls: true,
						isAnimationActive: false
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Line, {
						type: "monotone",
						dataKey: "stochD",
						stroke: "var(--color-fg)",
						dot: false,
						strokeWidth: 1.5,
						connectNulls: true,
						isAnimationActive: false
					})
				]
			})
		})
	});
}
function MacdChart({ points }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "h-36 w-full min-w-0",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResponsiveContainer, {
			width: "100%",
			height: "100%",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(ComposedChart, {
				data: points,
				margin: {
					top: 8,
					right: 4,
					left: 0,
					bottom: 0
				},
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CartesianGrid, {
						stroke: "var(--color-line)",
						vertical: false
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(XAxis, {
						dataKey: "t",
						hide: true
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(YAxis, {
						width: 44,
						tick: {
							fill: "var(--color-muted)",
							fontSize: 11
						},
						axisLine: false,
						tickLine: false,
						tickFormatter: (value) => Math.abs(value) >= 1e3 ? `${(value / 1e3).toFixed(1)}k` : `${Math.round(value)}`
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReferenceLine, {
						y: 0,
						stroke: "var(--color-muted)",
						strokeDasharray: "4 4"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tooltip, {
						contentStyle: tooltipStyle,
						labelFormatter: (label) => utcStamp(Number(label)),
						formatter: (value, name) => {
							const n = typeof value === "number" ? value : Number(value);
							const label = name === "macd" ? "MACD" : name === "macdSignal" ? "Signal" : "Histogram";
							return [Number.isFinite(n) ? n.toFixed(1) : "—", label];
						}
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bar, {
						dataKey: "macdHist",
						isAnimationActive: false,
						barSize: 4,
						children: points.map((point) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Cell, { fill: (point.macdHist ?? 0) >= 0 ? "var(--color-up)" : "var(--color-down)" }, point.t))
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Line, {
						type: "monotone",
						dataKey: "macd",
						stroke: "var(--color-accent)",
						dot: false,
						strokeWidth: 2,
						connectNulls: true,
						isAnimationActive: false
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Line, {
						type: "monotone",
						dataKey: "macdSignal",
						stroke: "var(--color-fg)",
						dot: false,
						strokeWidth: 1.5,
						connectNulls: true,
						isAnimationActive: false
					})
				]
			})
		})
	});
}
var RULES = [
	{
		id: "buy",
		label: "Buy",
		when: "8 above 21, and Stoch RSI under 80"
	},
	{
		id: "hold",
		label: "Hold",
		when: "Trend and Stoch RSI disagree"
	},
	{
		id: "sell",
		label: "Sell",
		when: "8 below 21, and Stoch RSI over 20"
	}
];
var panel = "rounded-2xl border border-line bg-surface p-4";
var field = "h-12 w-full rounded-xl border border-line bg-bg px-3 font-mono text-base text-fg outline-none focus-visible:border-accent";
function Desk({ market, stale, refreshing, onRefresh }) {
	const [entryText, setEntryText] = (0, import_react.useState)(null);
	const [stopText, setStopText] = (0, import_react.useState)(null);
	const [sideOverride, setSideOverride] = (0, import_react.useState)(null);
	const [note, setNote] = (0, import_react.useState)(null);
	const [closingId, setClosingId] = (0, import_react.useState)(null);
	const [exitText, setExitText] = (0, import_react.useState)("");
	const [fundsText, setFundsText] = (0, import_react.useState)("1000");
	const [fundsOpen, setFundsOpen] = (0, import_react.useState)(false);
	const [resetArmed, setResetArmed] = (0, import_react.useState)(false);
	const cash = useBook((s) => s.cash);
	const positions = useBook((s) => s.positions);
	const history = useBook((s) => s.history);
	const leverage = useBook((s) => s.leverage);
	const riskPct = useBook((s) => s.riskPct);
	const setLeverage = useBook((s) => s.setLeverage);
	const setRiskPct = useBook((s) => s.setRiskPct);
	const openPosition = useBook((s) => s.openPosition);
	const closePosition = useBook((s) => s.closePosition);
	const addCash = useBook((s) => s.addCash);
	const withdraw = useBook((s) => s.withdraw);
	const reset = useBook((s) => s.reset);
	(0, import_react.useEffect)(() => {
		useBook.persist.rehydrate();
	}, []);
	const signal = (0, import_react.useMemo)(() => readSignal(market.candles, market.fetchedAt), [market.candles, market.fetchedAt]);
	const side = sideOverride ?? (signal?.rule === "sell" ? "short" : "long");
	const callIsHold = signal?.rule === "hold" && sideOverride === null;
	const entry = entryText === null ? Number(market.price.toFixed(2)) : Number(entryText);
	const atr = signal?.atr ?? 0;
	const suggested = Number.isFinite(entry) && entry > 0 ? suggestedStop(entry, atr, side) : NaN;
	const stop = stopText === null ? Number(suggested.toFixed(2)) : Number(stopText);
	const marked = (0, import_react.useMemo)(() => {
		return positions.reduce((sum, position) => {
			const pnl = unrealizedPnl(position, market.price);
			return {
				upnl: sum.upnl + pnl,
				locked: sum.locked + position.margin
			};
		}, {
			upnl: 0,
			locked: 0
		});
	}, [positions, market.price]);
	const equity = cash + marked.locked + marked.upnl;
	const realized = history.reduce((sum, trade) => sum + trade.pnl, 0);
	const plan = planTrade({
		side,
		entry,
		stop,
		leverage,
		riskPct,
		equity: Math.max(equity, 0),
		cash
	});
	const safeLev = Number.isFinite(plan.maxLeverage) && plan.maxLeverage >= 1 ? Math.max(1, Math.floor(plan.maxLeverage)) : null;
	function chooseSide(next) {
		setSideOverride(next);
		setStopText(null);
	}
	function logTrade() {
		if (plan.error || !(plan.qty > 0)) return;
		if (!openPosition({
			side,
			entry,
			qty: plan.qty,
			leverage,
			margin: plan.margin,
			stop
		})) {
			setNote("Could not log that — free margin changed.");
			return;
		}
		setNote(`${side === "long" ? "Long" : "Short"} logged at ${px(entry)}.`);
		setEntryText(null);
		setStopText(null);
	}
	function confirmClose(position) {
		const exit = Number(exitText);
		const trade = closePosition(position.id, exit);
		if (!trade) {
			setNote("Enter the fill price to close.");
			return;
		}
		setClosingId(null);
		setNote(trade.liquidated ? `Closed as a liquidation. Loss capped at the margin, ${money(trade.pnl)}.` : `Closed ${trade.side} for ${signedMoney(trade.pnl)}.`);
	}
	const funds = Number(fundsText);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
		className: "mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-4 md:px-6 md:py-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "flex flex-col gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm font-semibold tracking-wide text-accent",
								children: "BTC Desk"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "rounded-full border border-line px-2 py-1 text-xs text-muted",
								children: "BTCUSDT"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "rounded-full border border-line px-2 py-1 text-xs text-muted",
								children: "4H"
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onRefresh,
						"aria-label": "Refresh price",
						className: "flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface text-fg",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, {
							className: "size-4",
							"aria-hidden": "true"
						})
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col gap-1",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "flex items-center gap-2 font-mono text-4xl font-medium tabular-nums text-fg",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `live-dot inline-block size-2 shrink-0 rounded-full ${stale ? "bg-down" : "bg-up"}` }), px(market.price)]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: `font-mono text-sm tabular-nums ${market.changePct >= 0 ? "text-up" : "text-down"}`,
							children: [signedPct(market.changePct), " today"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-sm text-muted",
							children: [
								"24h ",
								px(market.low24),
								" – ",
								px(market.high24)
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-muted",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UpdatedAgo, {
									fetchedAt: market.fetchedAt,
									refreshing
								}),
								" · ",
								market.source
							]
						})
					]
				})]
			}),
			signal ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SignalCard, {
				signal,
				fetchedAt: market.fetchedAt
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: panel,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-2xl font-semibold",
					children: "Waiting on candles"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-muted",
					children: "The price is in, but there are not enough 4-hour bars to read the averages yet."
				})]
			}),
			signal?.scan ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NextMove, { scan: signal.scan }) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StochCrosses, { frames: market.frames }),
			signal ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: panel,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mb-3 flex flex-col gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-sm font-semibold text-fg",
							children: "4-hour chart"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "flex flex-wrap items-center gap-3 text-xs text-muted",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Legend, {
									swatch: "bg-fg",
									label: "Price"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Legend, {
									swatch: "bg-accent",
									label: "8 EMA"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Legend, {
									swatch: "bg-muted",
									label: "21 EMA"
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PriceChart, { points: signal.chart }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-4 border-t border-line pt-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mb-2 flex flex-wrap items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-sm font-semibold text-fg",
								children: "Stoch RSI"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "flex flex-wrap items-center gap-3 text-xs text-muted",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Legend, {
										swatch: "bg-accent",
										label: "%K"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Legend, {
										swatch: "bg-fg",
										label: "%D"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Legend, {
										swatch: "bg-down",
										label: "80"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Legend, {
										swatch: "bg-up",
										label: "20"
									})
								]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StochChart, { points: signal.chart })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-4 border-t border-line pt-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mb-2 flex flex-wrap items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-sm font-semibold text-fg",
								children: "MACD"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "flex flex-wrap items-center gap-3 text-xs text-muted",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Legend, {
										swatch: "bg-accent",
										label: "MACD"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Legend, {
										swatch: "bg-fg",
										label: "Signal"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Legend, {
										swatch: "bg-up",
										label: "Hist +"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Legend, {
										swatch: "bg-down",
										label: "Hist −"
									})
								]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MacdChart, { points: signal.chart })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-xs text-muted",
						children: "The call uses closed candles only. The last point is the live candle. Dashed coral is overbought at 80. Dashed green is oversold at 20. Stoch RSI is 14, 14, 3, 3. MACD is 12, 26, 9."
					})
				]
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid gap-4 md:grid-cols-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: panel,
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-lg font-semibold",
							children: "Size the leverage"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-1 text-sm text-muted",
							children: "Risk is taken off equity. Margin comes out of free cash. Nothing is sent to an exchange."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-4 flex gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => chooseSide("long"),
								className: `h-12 flex-1 rounded-xl border font-semibold ${side === "long" ? "border-up bg-up text-bg" : "border-line bg-bg text-muted"}`,
								children: "Long"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => chooseSide("short"),
								className: `h-12 flex-1 rounded-xl border font-semibold ${side === "short" ? "border-down bg-down text-bg" : "border-line bg-bg text-muted"}`,
								children: "Short"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mb-2 flex items-center justify-between text-sm",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-muted",
										children: "Leverage"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-mono tabular-nums text-fg",
										children: [leverage, "×"]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "range",
									min: 1,
									max: 20,
									step: 1,
									value: leverage,
									"aria-label": "Leverage",
									onChange: (event) => setLeverage(Number(event.target.value)),
									className: "h-11 w-full accent-accent"
								}),
								leverage >= 10 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm text-down",
									children: "10× and above can liquidate on an ordinary 4-hour wick."
								}) : null
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mb-2 text-sm text-muted",
								children: "Risk per trade"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-3 gap-2",
								children: [
									.5,
									1,
									2
								].map((pct) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setRiskPct(pct),
									className: `h-11 rounded-xl border font-mono text-sm tabular-nums ${riskPct === pct ? "border-accent bg-accent text-accent-ink" : "border-line bg-bg text-fg"}`,
									children: [pct, "%"]
								}, pct))
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-4 grid grid-cols-2 gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "block text-sm text-muted",
								children: ["Entry", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: `${field} mt-1`,
									inputMode: "decimal",
									value: entryText ?? (Number.isFinite(market.price) ? market.price.toFixed(2) : ""),
									onChange: (event) => setEntryText(event.target.value)
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "block text-sm text-muted",
								children: ["Stop", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: `${field} mt-1`,
									inputMode: "decimal",
									value: stopText ?? (Number.isFinite(suggested) ? suggested.toFixed(2) : ""),
									onChange: (event) => setStopText(event.target.value)
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: "mt-2 text-sm font-medium text-accent",
							onClick: () => {
								setEntryText(null);
								setStopText(null);
							},
							children: "Use live price and a 1.25× ATR stop"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
							className: "mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-line pt-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
									label: "Size",
									value: plan.qty ? btc(plan.qty) : "—"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
									label: "Notional",
									value: plan.notional ? money(plan.notional) : "—"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
									label: "Margin locked",
									value: plan.margin ? money(plan.margin) : "—"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
									label: "Loss if stopped",
									value: plan.lossAtStop ? money(plan.lossAtStop) : "—"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
									label: "Stop distance",
									value: plan.stopDistPct ? signedPct(plan.stopDistPct).replace("+", "") : "—"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
									label: "Liquidation",
									value: plan.liq ? px(plan.liq) : "—"
								})
							]
						}),
						plan.error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-3 text-sm text-down",
							children: plan.error
						}) : null,
						!plan.error && plan.cappedByMargin ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-3 text-sm text-muted",
							children: "Size was cut so the margin fits the free cash. Risk is under the target."
						}) : null,
						!plan.error && plan.stopInsideLiq ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "mt-3 text-sm text-down",
							children: [
								"Liquidation at ",
								px(plan.liq),
								" is closer than the stop at ",
								px(stop),
								". This leverage would close the trade before the stop.",
								" ",
								safeLev && safeLev < leverage ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									className: "font-semibold text-accent",
									onClick: () => setLeverage(safeLev),
									children: [
										"Set leverage to ",
										safeLev,
										"×"
									]
								}) : "Widen the stop or drop the leverage."
							]
						}) : null,
						!plan.error && !plan.stopInsideLiq && plan.liq ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "mt-3 text-sm text-up",
							children: [
								"Stop hits first. Liquidation is ",
								plan.liqDistPct.toFixed(1),
								"% away, the stop ",
								plan.stopDistPct.toFixed(1),
								"%."
							]
						}) : null,
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							className: "mt-4 h-12 w-full rounded-xl bg-accent font-semibold text-accent-ink disabled:opacity-40",
							disabled: Boolean(plan.error) || callIsHold,
							onClick: logTrade,
							children: [callIsHold ? "Hold — no new trade" : side === "long" ? "Log long" : "Log short", !callIsHold && plan.stopInsideLiq && !plan.error ? " anyway" : ""]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-2 text-xs text-muted",
							children: "Liquidation assumes isolated margin and 0.4% maintenance. Your venue’s number will differ."
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: panel,
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex items-start justify-between gap-3",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-lg font-semibold",
								children: "Portfolio"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 text-sm text-muted",
								children: "Paper ledger on this device. Marked to the live price."
							})] })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
							className: "mt-4 grid grid-cols-2 gap-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
									label: "Equity",
									value: money(equity),
									large: true
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
									label: "Result",
									value: signedMoney(realized + marked.upnl),
									large: true,
									tone: realized + marked.upnl
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
									label: "Free cash",
									value: money(cash)
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
									label: "Open P&L",
									value: signedMoney(marked.upnl),
									tone: marked.upnl
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-5 flex flex-col gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-sm font-semibold text-fg",
								children: "Open"
							}), positions.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-muted",
								children: "Nothing open. A buy or a sell needs the 8/21 EMA and Stoch RSI to agree. Hold means do not open a new trade."
							}) : positions.map((position) => {
								const pnl = unrealizedPnl(position, market.price);
								const confirming = closingId === position.id;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
									className: "rounded-xl border border-line bg-bg p-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-start justify-between gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "font-semibold",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: position.side === "long" ? "text-up" : "text-down",
														children: position.side === "long" ? "Long" : "Short"
													}),
													" ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "font-mono text-sm tabular-nums text-muted",
														children: [position.leverage, "×"]
													})
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "mt-1 font-mono text-sm tabular-nums text-fg",
												children: [
													btc(position.qty),
													" @ ",
													px(position.entry)
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "mt-1 text-xs text-muted",
												children: [
													"Stop ",
													px(position.stop),
													" · margin ",
													money(position.margin),
													" · ",
													utcStamp(position.openedAt)
												]
											})
										] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: `font-mono text-sm tabular-nums ${pnl >= 0 ? "text-up" : "text-down"}`,
											children: signedMoney(pnl)
										})]
									}), confirming ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "mt-3 flex flex-col gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "text-sm text-muted",
											children: ["Exit price", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												className: `${field} mt-1`,
												inputMode: "decimal",
												value: exitText,
												onChange: (event) => setExitText(event.target.value)
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												className: "h-11 flex-1 rounded-xl bg-accent font-semibold text-accent-ink",
												onClick: () => confirmClose(position),
												children: "Confirm close"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												className: "h-11 rounded-xl border border-line px-3 text-fg",
												onClick: () => setClosingId(null),
												children: "Cancel"
											})]
										})]
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										className: "mt-3 h-11 w-full rounded-xl border border-line text-sm font-medium text-fg",
										onClick: () => {
											setClosingId(position.id);
											setExitText(market.price.toFixed(2));
										},
										children: "Close at market"
									})]
								}, position.id);
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-sm font-semibold text-fg",
								children: "Closed"
							}), history.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-2 text-sm text-muted",
								children: "Closed trades land here with realized P&L."
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
								className: "mt-2 flex max-h-80 flex-col gap-2 overflow-y-auto",
								children: history.map((trade) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
									className: "flex items-center justify-between gap-3 text-sm",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-muted",
										children: [
											trade.side === "long" ? "Long" : "Short",
											" ",
											trade.leverage,
											"×",
											trade.liquidated ? " · liquidated" : "",
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "mt-0.5 block font-mono text-xs tabular-nums",
												children: [
													px(trade.entry),
													" → ",
													px(trade.exit)
												]
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `font-mono tabular-nums ${trade.pnl >= 0 ? "text-up" : "text-down"}`,
										children: signedMoney(trade.pnl)
									})]
								}, `${trade.id}-${trade.closedAt}`))
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-5 border-t border-line pt-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "text-sm font-medium text-accent",
								onClick: () => {
									setFundsOpen((open) => !open);
									setResetArmed(false);
								},
								children: fundsOpen ? "Hide balance tools" : "Adjust balance"
							}), fundsOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-3 flex flex-col gap-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "text-sm text-muted",
										children: ["Amount in USDT", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											className: `${field} mt-1`,
											inputMode: "decimal",
											value: fundsText,
											onChange: (event) => setFundsText(event.target.value)
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											className: "h-11 flex-1 rounded-xl border border-line font-medium",
											onClick: () => {
												addCash(funds);
												setNote(`Added ${money(funds)} to free cash.`);
											},
											disabled: !(funds > 0),
											children: "Add"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											className: "h-11 flex-1 rounded-xl border border-line font-medium",
											onClick: () => {
												withdraw(Math.min(funds, cash));
												setNote("Withdrew from free cash.");
											},
											disabled: !(funds > 0) || cash <= 0,
											children: "Withdraw"
										})]
									}),
									resetArmed ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										className: "h-11 rounded-xl bg-down font-semibold text-bg",
										onClick: () => {
											reset();
											setResetArmed(false);
											setNote("Ledger reset to $10,000.");
										},
										children: "Confirm reset to $10,000"
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										className: "h-11 text-sm text-muted",
										onClick: () => setResetArmed(true),
										children: "Reset paper book"
									})
								]
							}) : null]
						})
					]
				})]
			}),
			note ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-fg",
				"aria-live": "polite",
				children: note
			}) : null,
			stale ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-down",
				children: "The last refresh failed. Figures above are the previous read."
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("footer", {
				className: "pb-6 text-xs text-muted",
				children: "Not financial advice. Buy, hold, and sell use the closed 4-hour candle: the 8/21 EMA for the trend, and Stoch RSI (14, 14, 3, 3) for whether that trend is a trade. The next-move lean also reads MACD (12, 26, 9) on the last 12 closes. This desk does not place orders. Leverage can wipe the margin. The ledger stays in this browser."
			})
		]
	});
}
function leanClass(lean) {
	if (lean === "up") return "text-up";
	if (lean === "down") return "text-down";
	return "text-accent";
}
function leanWord(lean) {
	if (lean === "up") return "Up";
	if (lean === "down") return "Down";
	return lean === "flat" ? "Flat" : "Unclear";
}
function NextMove({ scan }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: `${panel} border-l-4 ${scan.lean === "up" ? "border-l-up" : scan.lean === "down" ? "border-l-down" : "border-l-accent"}`,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs font-medium tracking-wide text-muted",
				children: "Next move · last 12 closed 4-hour candles"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: `mt-1 text-4xl font-semibold tracking-tight ${leanClass(scan.lean)}`,
				children: leanWord(scan.lean)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-sm text-muted",
				children: scan.detail
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-2 font-mono text-xs tabular-nums text-muted",
				children: [
					scan.higherCloses,
					" of the last 11 closes were higher · ",
					signedPct(scan.changePct),
					" across the 12 bars · MACD",
					" ",
					scan.macd.toFixed(0),
					" · signal ",
					scan.macdSignal.toFixed(0),
					" · hist ",
					scan.hist.toFixed(0)
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "mt-3 grid gap-2",
				children: scan.votes.map((vote) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
					className: "flex min-h-12 items-start justify-between gap-3 rounded-xl border border-line px-3 py-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-semibold text-fg",
							children: vote.tool
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-muted",
							children: vote.note
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: `shrink-0 text-sm font-semibold ${leanClass(vote.lean)}`,
						children: leanWord(vote.lean)
					})]
				}, vote.tool))
			})
		]
	});
}
function crossLabel(frame) {
	if (frame.dir == null) return "Not ready";
	const way = frame.dir === "up" ? "up" : "down";
	if (frame.fresh) return `Crossed ${way} · this bar`;
	if (frame.barsAgo == null) return frame.dir === "up" ? "Still above %D" : "Still below %D";
	return `Crossed ${way} · ${frame.barsAgo === 1 ? "1 bar ago" : `${frame.barsAgo} bars ago`}`;
}
function StochCrosses({ frames }) {
	const rows = frames.length ? frames : [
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
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: panel,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "text-sm font-semibold text-fg",
				children: "Stoch RSI crosses"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-xs text-muted",
				children: "%K through %D on the last closed bar. 45m is three 15m bars. 3h is three 1h bars. A cross counts only after that bar closes."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "mt-3 grid gap-2 md:grid-cols-2",
				children: rows.map((frame) => {
					const up = frame.dir === "up";
					const down = frame.dir === "down";
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: "flex min-h-12 items-center justify-between gap-3 rounded-xl border border-line px-3 py-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-mono text-sm text-fg",
							children: frame.label
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: `text-right text-sm font-semibold ${up ? "text-up" : down ? "text-down" : "text-muted"}`,
							children: crossLabel(frame)
						})]
					}, frame.label);
				})
			})
		]
	});
}
function SignalCard({ signal, fetchedAt }) {
	const buy = signal.rule === "buy";
	const sell = signal.rule === "sell";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: `${panel} border-l-4 ${buy ? "border-l-up" : sell ? "border-l-down" : "border-l-accent"}`,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs font-medium tracking-wide text-muted",
				children: "4-hour · 8/21 EMA + Stoch RSI"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: `mt-1 text-5xl font-semibold tracking-tight ${buy ? "text-up" : sell ? "text-down" : "text-accent"}`,
				children: buy ? "Buy" : sell ? "Sell" : "Hold"
			}),
			signal.scan ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-3 text-base text-fg",
				children: [
					"Next 4h, last 12 candles:",
					" ",
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: `font-semibold ${leanClass(signal.scan.lean)}`,
						children: leanWord(signal.scan.lean)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-muted",
						children: [
							" ",
							"· 8/21 ",
							leanWord(signal.scan.votes[0]?.lean ?? "flat"),
							" · Stoch ",
							leanWord(signal.scan.votes[1]?.lean ?? "flat"),
							" · MACD ",
							leanWord(signal.scan.votes[2]?.lean ?? "flat")
						]
					})
				]
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-2 text-base text-fg",
				children: [
					"The 8 EMA is ",
					signal.bias === "Bullish" ? "above" : "below",
					" the 21 EMA",
					signal.stochZone === "overbought" ? ", and Stoch RSI is overbought." : signal.stochZone === "oversold" ? ", and Stoch RSI is oversold." : signal.stochZone === "mid" ? ", and Stoch RSI is mid-range." : "."
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-sm text-muted",
				children: signal.actionDetail
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StochRead, { signal }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "mt-4 grid gap-2",
				children: RULES.map((rule) => {
					const active = rule.id === signal.rule;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: `flex min-h-11 items-center justify-between gap-3 rounded-xl border px-3 py-2 ${active ? "border-accent bg-surface-2" : "border-line"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: `text-sm font-semibold ${active ? "text-fg" : "text-muted"}`,
							children: rule.label
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-right text-xs text-muted",
							children: rule.when
						})]
					}, rule.id);
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
				className: "mt-4 grid grid-cols-2 gap-3 border-t border-line pt-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "8 EMA",
						value: px(signal.ema8)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "21 EMA",
						value: px(signal.ema21)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Gap",
						value: signedPct(signal.spreadPct),
						tone: signal.spreadPct
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Candles since cross",
						value: String(signal.barsSinceCross)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "col-span-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
							className: "text-xs text-muted",
							children: "Last cross"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
							className: "mt-1 font-mono text-sm tabular-nums text-fg",
							children: utcStamp(signal.crossAt)
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "col-span-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
							className: "text-xs text-muted",
							children: "This candle closes"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
							className: "mt-1 font-mono text-sm tabular-nums text-fg",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CandleClock, {
								nextCloseAt: signal.nextCloseAt,
								fetchedAt
							})
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-3 text-sm text-muted",
				children: "A buy or a sell counts only when the 4-hour candle closes. A wick mid-candle is not the signal."
			})
		]
	});
}
function zoneLabel(zone) {
	if (zone === "overbought") return "Overbought";
	if (zone === "oversold") return "Oversold";
	if (zone === "mid") return "Mid-range";
	return "Not ready";
}
function StochRead({ signal }) {
	const zoneClass = signal.stochZone === "overbought" ? "text-down" : signal.stochZone === "oversold" ? "text-up" : "text-fg";
	const k = signal.stochK == null ? "—" : signal.stochK.toFixed(1);
	const d = signal.stochD == null ? "—" : signal.stochD.toFixed(1);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mt-4 rounded-xl border border-line bg-bg px-3 py-3",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-xs font-medium tracking-wide text-muted",
			children: "Stoch RSI · 14 / 14 / 3 / 3"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
			className: "mt-1 font-mono text-sm tabular-nums text-fg",
			children: [
				"%K ",
				k,
				" · %D ",
				d,
				" · ",
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: zoneClass,
					children: zoneLabel(signal.stochZone)
				})
			]
		})]
	});
}
function Stat({ label, value, tone, large }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-w-0",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
			className: "text-xs text-muted",
			children: label
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
			className: `mt-1 font-mono tabular-nums ${large ? "text-xl" : "text-sm"} ${tone == null ? "text-fg" : tone >= 0 ? "text-up" : "text-down"}`,
			children: value
		})]
	});
}
function Legend({ swatch, label }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
		className: "inline-flex items-center gap-1",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `inline-block size-2 rounded-full ${swatch}` }), label]
	});
}
function CandleClock({ nextCloseAt, fetchedAt }) {
	const [now, setNow] = (0, import_react.useState)(fetchedAt);
	(0, import_react.useEffect)(() => {
		const tick = () => setNow(Date.now());
		tick();
		const id = window.setInterval(tick, 1e3);
		return () => window.clearInterval(id);
	}, []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_jsx_runtime.Fragment, { children: countdown(nextCloseAt - now) });
}
function UpdatedAgo({ fetchedAt, refreshing }) {
	const [now, setNow] = (0, import_react.useState)(fetchedAt);
	(0, import_react.useEffect)(() => {
		const tick = () => setNow(Date.now());
		tick();
		const id = window.setInterval(tick, 1e3);
		return () => window.clearInterval(id);
	}, []);
	if (refreshing) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_jsx_runtime.Fragment, { children: "Updating" });
	const age = Math.max(0, Math.round((now - fetchedAt) / 1e3));
	if (age < 5) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_jsx_runtime.Fragment, { children: "Live" });
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
		"Updated ",
		age,
		"s ago"
	] });
}
function Home() {
	const initial = Route.useLoaderData();
	const query = useQuery({
		queryKey: ["btc-market"],
		queryFn: () => getMarket(),
		initialData: initial,
		initialDataUpdatedAt: initial.fetchedAt,
		staleTime: 15e3,
		refetchInterval: 3e4
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Desk, {
		market: query.data,
		stale: query.isError,
		refreshing: query.isFetching && !query.isLoading,
		onRefresh: () => void query.refetch()
	});
}
//#endregion
export { Home as component };
