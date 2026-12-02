import { Pause, Play, Radar, Search, X } from "lucide-react";
import { formatClock, formatCount } from "../lib/format";

const STATUS = {
  live: {
    label: "Live",
    title: "Connected — polling every 2 seconds",
    dot: "bg-live",
    pill: "border-live/30 bg-live/10 text-live",
    pulse: true,
  },
  paused: {
    label: "Paused",
    title: "Polling paused — snapshot is frozen",
    dot: "bg-warn",
    pill: "border-warn/30 bg-warn/10 text-warn",
    pulse: false,
  },
  offline: {
    label: "Offline",
    title: "Backend unreachable — retrying every 2 seconds",
    dot: "bg-danger",
    pill: "border-danger/30 bg-danger/10 text-danger",
    pulse: false,
  },
  connecting: {
    label: "Syncing",
    title: "Establishing connection to the NIDS API",
    dot: "bg-zinc-500",
    pill: "border-line bg-panel text-muted",
    pulse: true,
  },
};

function Metric({ label, value, title }) {
  return (
    <div
      className="hidden h-full flex-col justify-center border-r border-line px-3 lg:flex"
      title={title}
    >
      <span className="text-[8px] font-medium uppercase tracking-[0.16em] text-faint">
        {label}
      </span>
      <span className="mt-0.5 font-mono text-[11px] tabular-nums text-zinc-200">
        {value}
      </span>
    </div>
  );
}

export default function StatusBar({
  status,
  alertCount,
  packetsFlagged,
  sourceCount,
  lastSync,
  query,
  onQueryChange,
  paused,
  onTogglePause,
}) {
  const state = STATUS[status] ?? STATUS.connecting;

  return (
    <header className="sticky top-0 z-30 shrink-0 border-b border-line bg-bg">
      <div className="flex h-12 items-center">
        <div className="flex h-full shrink-0 items-center gap-2 border-r border-line px-2.5 sm:px-3">
          <div className="grid h-6 w-6 place-items-center rounded-[2px] border border-line bg-panel">
            <Radar size={13} className="text-danger" />
          </div>
          <div className="hidden leading-none sm:block">
            <div className="flex items-baseline gap-1.5">
              <span className="text-[11px] font-semibold tracking-[0.2em] text-zinc-100">
                NIDS
              </span>
              <span className="text-[8px] uppercase tracking-[0.16em] text-faint">
                console
              </span>
            </div>
            <div className="mt-1 font-mono text-[8px] tracking-wide text-faint">
              sensor · local
            </div>
          </div>
        </div>

        <div className="flex h-full items-center px-2 sm:px-3">
          <span
            className={`inline-flex h-6 items-center gap-1.5 rounded-[2px] border px-2 text-[9px] font-semibold uppercase tracking-[0.14em] ${state.pill}`}
            title={state.title}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${state.dot} ${
                state.pulse
                  ? "animate-[pulse-dot_1.8s_ease-in-out_infinite]"
                  : ""
              }`}
            />
            {state.label}
          </span>
        </div>

        <div className="hidden h-full items-stretch lg:flex">
          <Metric
            label="Alerts"
            value={formatCount(alertCount)}
            title="Alerts in the current snapshot"
          />
          <Metric
            label="Packets flagged"
            value={formatCount(packetsFlagged)}
            title="Sum of total_packets across all alerts"
          />
          <Metric
            label="Sources"
            value={formatCount(sourceCount)}
            title="Unique source IP addresses"
          />
          <Metric
            label="Last sync"
            value={lastSync ? formatClock(lastSync) : "—"}
            title="Time of the last successful poll"
          />
        </div>

        <div className="ml-auto flex min-w-0 items-center gap-2 pl-2 pr-2 sm:pr-3">
          <div className="relative w-24 min-w-0 sm:w-56">
            <Search
              size={11}
              className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-faint"
            />
            <input
              type="text"
              value={query}
              onChange={(event) => onQueryChange(event.target.value)}
              placeholder="Filter IP, port, protocol"
              aria-label="Filter alerts by IP, port, or protocol"
              spellCheck={false}
              className="h-7 w-full rounded-[2px] border border-line bg-panel pl-7 pr-6 font-mono text-[10px] text-zinc-200 placeholder:text-[#52525b] focus:border-[#52525b] focus:outline-none focus:ring-1 focus:ring-[#52525b]/40"
            />
            {query ? (
              <button
                type="button"
                onClick={() => onQueryChange("")}
                aria-label="Clear filter"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 p-0.5 text-faint transition-colors hover:text-zinc-200"
              >
                <X size={10} />
              </button>
            ) : null}
          </div>

          <button
            type="button"
            onClick={onTogglePause}
            aria-pressed={paused}
            title={paused ? "Resume polling every 2 seconds" : "Pause polling"}
            className={`inline-flex h-7 shrink-0 items-center gap-1.5 rounded-[2px] border px-2 text-[10px] font-medium transition-colors ${
              paused
                ? "border-warn/40 bg-warn/10 text-warn hover:bg-warn/15"
                : "border-line bg-panel text-zinc-300 hover:border-[#3f3f46] hover:bg-panel-raised"
            }`}
          >
            {paused ? <Play size={11} /> : <Pause size={11} />}
            <span className="hidden sm:inline">
              {paused ? "Resume" : "Pause"}
            </span>
          </button>
        </div>
      </div>

      <div className="flex h-7 items-center gap-4 border-t border-line px-3 font-mono text-[9px] tabular-nums lg:hidden">
        <span className="text-faint">
          ALERTS <span className="text-zinc-300">{formatCount(alertCount)}</span>
        </span>
        <span className="text-faint">
          PKTS{" "}
          <span className="text-zinc-300">{formatCount(packetsFlagged)}</span>
        </span>
        <span className="text-faint">
          SRC <span className="text-zinc-300">{formatCount(sourceCount)}</span>
        </span>
        <span className="ml-auto text-faint">
          {lastSync ? formatClock(lastSync) : "—"}
        </span>
      </div>
    </header>
  );
}
