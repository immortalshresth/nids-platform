import { useMemo } from "react";
import { Activity, ChartNoAxesColumn } from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { buildAlertSeries, buildProtocolSeries } from "../lib/telemetry";

const TICK = {
  fill: "#71717a",
  fontSize: 9,
  fontFamily: "var(--font-mono)",
};

function TelemetryTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;

  const item = payload[0];
  const point = item.payload ?? {};
  const title = point.fullLabel ?? point.name ?? point.label ?? "";
  const color = item.color ?? point.fill ?? "#a1a1aa";

  return (
    <div className="rounded-[2px] border border-[#3f3f46] bg-[#16161a] px-2 py-1.5 shadow-xl">
      <div className="font-mono text-[9px] uppercase tracking-[0.08em] text-faint">
        {title}
      </div>
      <div className="mt-1 flex items-center gap-2">
        <span
          className="h-1.5 w-1.5 rounded-[1px]"
          style={{ backgroundColor: color }}
        />
        <span className="text-[10px] text-muted">{item.name ?? "count"}</span>
        <span className="ml-3 font-mono text-[10px] tabular-nums text-zinc-100">
          {item.value}
        </span>
      </div>
    </div>
  );
}

function ChartEmpty({ label }) {
  return (
    <div className="flex h-full items-center justify-center gap-2 text-[10px] text-faint">
      <span className="h-1 w-1 rounded-full bg-[#3f3f46]" />
      {label}
    </div>
  );
}

function Panel({ title, icon, meta, children }) {
  return (
    <section className="flex min-w-0 flex-col rounded-[2px] border border-line bg-panel">
      <header className="flex h-9 shrink-0 items-center gap-2 border-b border-line px-3">
        <span className="text-faint">{icon}</span>
        <h2 className="text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-300">
          {title}
        </h2>
        <span className="ml-auto font-mono text-[9px] tabular-nums text-faint">
          {meta}
        </span>
      </header>
      {children}
    </section>
  );
}

export default function TelemetryStrip({ alerts, stale }) {
  const series = useMemo(() => buildAlertSeries(alerts), [alerts]);
  const protocols = useMemo(() => buildProtocolSeries(alerts), [alerts]);

  return (
    <section className="grid shrink-0 gap-3 lg:grid-cols-[minmax(0,1fr)_320px]">
      <Panel
        title="Alert volume"
        icon={<Activity size={11} className="text-danger" />}
        meta={
          series.stepLabel
            ? `${series.stepLabel} buckets${stale ? " · stale" : ""}`
            : "no samples"
        }
      >
        <div className="h-[112px] w-full px-1 pb-1 pt-2">
          {series.data.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={series.data}
                margin={{ top: 4, right: 24, left: 0, bottom: 0 }}
              >
                <CartesianGrid
                  vertical={false}
                  stroke="#1f1f23"
                  strokeDasharray="2 4"
                />
                <XAxis
                  dataKey="label"
                  tick={TICK}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={32}
                  interval="preserveStartEnd"
                />
                <YAxis
                  width={24}
                  allowDecimals={false}
                  tick={TICK}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  content={<TelemetryTooltip />}
                  cursor={{ stroke: "#3f3f46", strokeWidth: 1 }}
                />
                <Area
                  type="monotone"
                  dataKey="count"
                  name="alerts"
                  stroke="#f87171"
                  strokeWidth={1.5}
                  fill="#ef4444"
                  fillOpacity={0.1}
                  dot={
                    series.data.length === 1
                      ? { r: 2, fill: "#f87171", strokeWidth: 0 }
                      : false
                  }
                  activeDot={{
                    r: 2.5,
                    fill: "#f87171",
                    stroke: "#0a0a0b",
                    strokeWidth: 1,
                  }}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <ChartEmpty label="Awaiting telemetry" />
          )}
        </div>
      </Panel>

      <Panel
        title="Protocol mix"
        icon={<ChartNoAxesColumn size={11} className="text-muted" />}
        meta={protocols.length > 0 ? `${alerts.length} events` : "no samples"}
      >
        <div className="h-[112px] w-full px-1 pb-1 pt-2">
          {protocols.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={protocols}
                layout="vertical"
                margin={{ top: 0, right: 30, left: 0, bottom: 0 }}
                barCategoryGap="24%"
              >
                <XAxis type="number" dataKey="count" hide domain={[0, "dataMax"]} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={50}
                  tick={TICK}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  content={<TelemetryTooltip />}
                  cursor={{ fill: "rgba(255,255,255,0.03)" }}
                />
                <Bar
                  dataKey="count"
                  name="alerts"
                  barSize={8}
                  radius={[0, 2, 2, 0]}
                  background={{ fill: "#18181b" }}
                  isAnimationActive={false}
                >
                  {protocols.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                  <LabelList
                    dataKey="count"
                    position="right"
                    fill="#71717a"
                    fontSize={9}
                    fontFamily="var(--font-mono)"
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <ChartEmpty label="No protocol data" />
          )}
        </div>
      </Panel>
    </section>
  );
}
