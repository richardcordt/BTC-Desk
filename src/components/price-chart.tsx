import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { dayLabel, px, utcStamp } from "@/lib/format";
import type { ChartPoint } from "@/lib/signal";

const tooltipStyle = {
  background: "var(--color-surface-2)",
  border: "1px solid var(--color-line)",
  borderRadius: 12,
  fontSize: 12,
};

export function PriceChart({ points }: { points: ChartPoint[] }) {
  const data = points.map((point) => ({ ...point, price: point.close }));
  return (
    <div className="h-64 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="var(--color-line)" vertical={false} />
          <XAxis
            dataKey="t"
            tickFormatter={dayLabel}
            minTickGap={40}
            tick={{ fill: "var(--color-muted)", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            domain={["auto", "auto"]}
            tickFormatter={(value: number) => `${Math.round(value / 1000)}k`}
            width={40}
            tick={{ fill: "var(--color-muted)", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={tooltipStyle}
            labelFormatter={(label) => utcStamp(Number(label))}
            formatter={(value, name) => {
              const n = typeof value === "number" ? value : Number(value);
              const label = name === "ema8" ? "8 EMA" : name === "ema21" ? "21 EMA" : "Price";
              return [px(n), label];
            }}
          />
          <Line type="monotone" dataKey="price" stroke="var(--color-fg)" dot={false} strokeWidth={1.6} isAnimationActive={false} />
          <Line
            type="monotone"
            dataKey="ema8"
            stroke="var(--color-accent)"
            dot={false}
            strokeWidth={2}
            connectNulls
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="ema21"
            stroke="var(--color-muted)"
            dot={false}
            strokeWidth={1.6}
            connectNulls
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function StochChart({ points }: { points: ChartPoint[] }) {
  return (
    <div className="h-36 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={points} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="var(--color-line)" vertical={false} />
          <XAxis dataKey="t" hide />
          <YAxis
            domain={[0, 100]}
            ticks={[0, 20, 50, 80, 100]}
            width={40}
            tick={{ fill: "var(--color-muted)", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <ReferenceLine y={80} stroke="var(--color-down)" strokeDasharray="4 4" />
          <ReferenceLine y={20} stroke="var(--color-up)" strokeDasharray="4 4" />
          <Tooltip
            contentStyle={tooltipStyle}
            labelFormatter={(label) => utcStamp(Number(label))}
            formatter={(value, name) => {
              const n = typeof value === "number" ? value : Number(value);
              const label = name === "stochK" ? "%K" : "%D";
              return [Number.isFinite(n) ? n.toFixed(1) : "—", label];
            }}
          />
          <Line
            type="monotone"
            dataKey="stochK"
            stroke="var(--color-accent)"
            dot={false}
            strokeWidth={2}
            connectNulls
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="stochD"
            stroke="var(--color-fg)"
            dot={false}
            strokeWidth={1.5}
            connectNulls
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function MacdChart({ points }: { points: ChartPoint[] }) {
  return (
    <div className="h-36 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={points} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="var(--color-line)" vertical={false} />
          <XAxis dataKey="t" hide />
          <YAxis
            width={44}
            tick={{ fill: "var(--color-muted)", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(value: number) => (Math.abs(value) >= 1000 ? `${(value / 1000).toFixed(1)}k` : `${Math.round(value)}`)}
          />
          <ReferenceLine y={0} stroke="var(--color-muted)" strokeDasharray="4 4" />
          <Tooltip
            contentStyle={tooltipStyle}
            labelFormatter={(label) => utcStamp(Number(label))}
            formatter={(value, name) => {
              const n = typeof value === "number" ? value : Number(value);
              const label = name === "macd" ? "MACD" : name === "macdSignal" ? "Signal" : "Histogram";
              return [Number.isFinite(n) ? n.toFixed(1) : "—", label];
            }}
          />
          <Bar dataKey="macdHist" isAnimationActive={false} barSize={4}>
            {points.map((point) => (
              <Cell key={point.t} fill={(point.macdHist ?? 0) >= 0 ? "var(--color-up)" : "var(--color-down)"} />
            ))}
          </Bar>
          <Line type="monotone" dataKey="macd" stroke="var(--color-accent)" dot={false} strokeWidth={2} connectNulls isAnimationActive={false} />
          <Line
            type="monotone"
            dataKey="macdSignal"
            stroke="var(--color-fg)"
            dot={false}
            strokeWidth={1.5}
            connectNulls
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}