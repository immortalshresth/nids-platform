import {
  Activity,
  ArrowDown,
  ArrowUp,
  ChevronsUpDown,
  SearchX,
} from "lucide-react";
import { getAlertKey } from "../lib/alerts";
import {
  formatBytes,
  formatClock,
  formatCount,
  formatDateTime,
  formatDurationMs,
  formatPort,
  protocolColor,
  protocolLabel,
} from "../lib/format";

const COLUMNS = [
  { key: "timestamp", label: "Time", align: "left" },
  { key: "src_ip", label: "Source", align: "left" },
  { key: "dst_ip", label: "Destination", align: "left" },
  { key: "dst_port", label: "Port", align: "right" },
  { key: "protocol", label: "Proto", align: "left" },
  { key: "flow_duration", label: "Duration", align: "right" },
  { key: "total_packets", label: "Packets", align: "right" },
  { key: "total_bytes", label: "Bytes", align: "right" },
];

function SortHeader({ column, sort, onSort }) {
  const active = sort.key === column.key;
  const Icon = active
    ? sort.dir === "asc"
      ? ArrowUp
      : ArrowDown
    : ChevronsUpDown;

  return (
    <button
      type="button"
      onClick={() => onSort(column.key)}
      className={`flex w-full items-center gap-1 uppercase tracking-[0.12em] transition-colors ${
        column.align === "right" ? "justify-end" : "justify-start"
      } ${active ? "text-zinc-300" : "text-faint hover:text-muted"}`}
    >
      <span>{column.label}</span>
      <Icon size={9} className={active ? "text-zinc-400" : "opacity-30"} />
    </button>
  );
}

function ProtocolBadge({ protocol }) {
  const color = protocolColor(protocol);

  return (
    <span
      className="inline-flex items-center rounded-[2px] border px-1.5 py-px text-[9px] font-medium uppercase tracking-[0.08em]"
      style={{
        color,
        borderColor: `${color}55`,
        backgroundColor: `${color}14`,
      }}
    >
      {protocolLabel(protocol)}
    </span>
  );
}

function AlertRow({ alert, selected, onSelect }) {
  const handleKeyDown = (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelect(alert);
    }
  };

  return (
    <tr
      tabIndex={0}
      aria-selected={selected}
      onClick={() => onSelect(alert)}
      onKeyDown={handleKeyDown}
      className={`cursor-pointer border-b border-[#1c1c1f] outline-none transition-colors hover:bg-panel-raised focus-visible:bg-panel-raised ${
        selected ? "bg-[#18181b]" : ""
      }`}
    >
      <td
        className="whitespace-nowrap px-2.5 py-1.5"
        style={selected ? { boxShadow: "inset 2px 0 0 #ef4444" } : undefined}
      >
        <div className="flex items-center gap-2">
          <span
            className="font-mono text-[10px] tabular-nums text-zinc-400"
            title={formatDateTime(alert.timestamp)}
          >
            {formatClock(alert.timestamp)}
          </span>
          <span className="font-mono text-[9px] tabular-nums text-[#52525b]">
            #{alert.id ?? "—"}
          </span>
        </div>
      </td>
      <td className="whitespace-nowrap px-2.5 py-1.5">
        <span className="font-mono text-[11px] text-zinc-200">
          {alert.src_ip || "—"}
        </span>
      </td>
      <td className="whitespace-nowrap px-2.5 py-1.5">
        <span className="font-mono text-[11px] text-muted">
          {alert.dst_ip || "—"}
        </span>
      </td>
      <td className="whitespace-nowrap px-2.5 py-1.5 text-right">
        <span className="font-mono text-[10px] tabular-nums text-zinc-300">
          {formatPort(alert.dst_port)}
        </span>
      </td>
      <td className="whitespace-nowrap px-2.5 py-1.5">
        <ProtocolBadge protocol={alert.protocol} />
      </td>
      <td className="whitespace-nowrap px-2.5 py-1.5 text-right">
        <span
          className="font-mono text-[10px] tabular-nums text-zinc-300"
          title={`${alert.flow_duration} ms`}
        >
          {formatDurationMs(alert.flow_duration)}
        </span>
      </td>
      <td className="whitespace-nowrap px-2.5 py-1.5 text-right">
        <span
          className="font-mono text-[10px] tabular-nums text-zinc-300"
          title={`${alert.total_packets} packets`}
        >
          {formatCount(alert.total_packets)}
        </span>
      </td>
      <td className="whitespace-nowrap px-2.5 py-1.5 text-right">
        <span
          className="font-mono text-[10px] tabular-nums text-zinc-300"
          title={`${alert.total_bytes} bytes`}
        >
          {formatBytes(alert.total_bytes)}
        </span>
      </td>
    </tr>
  );
}

function EmptyState({ query, onClearQuery, paused }) {
  return (
    <div className="flex h-44 flex-col items-center justify-center gap-2 px-4 text-center">
      {query ? (
        <>
          <SearchX size={16} className="text-faint" />
          <p className="text-[11px] text-muted">
            No alerts match{" "}
            <span className="font-mono text-zinc-300">&quot;{query}&quot;</span>
          </p>
          <button
            type="button"
            onClick={onClearQuery}
            className="mt-1 rounded-[2px] border border-line bg-panel px-2 py-1 text-[10px] text-zinc-300 transition-colors hover:border-[#3f3f46] hover:bg-panel-raised"
          >
            Clear filter
          </button>
        </>
      ) : (
        <>
          <Activity size={16} className="text-faint" />
          <p className="text-[11px] text-muted">No malicious flows captured yet.</p>
          <p className="text-[10px] text-faint">
            {paused
              ? "Polling is paused — resume to refresh the stream."
              : "The stream is live — new alerts appear automatically."}
          </p>
        </>
      )}
    </div>
  );
}

export default function AlertTable({
  alerts,
  totalCount,
  query,
  onClearQuery,
  sort,
  onSort,
  selectedKey,
  onSelect,
  stale,
  paused,
}) {
  const filtered = query.trim().length > 0;

  return (
    <section className="flex min-h-0 flex-col rounded-[2px] border border-line bg-panel lg:flex-1">
      <header className="flex h-9 shrink-0 items-center gap-2 border-b border-line px-3">
        <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-300">
          Alert stream
        </span>
        <span className="rounded-[2px] border border-line bg-bg px-1.5 py-px font-mono text-[9px] tabular-nums text-faint">
          {filtered ? `${alerts.length}/${totalCount}` : totalCount}
        </span>
        <div className="ml-auto flex items-center gap-3 text-[9px] uppercase tracking-[0.12em]">
          {stale ? (
            <span className="inline-flex items-center gap-1 text-warn">
              <span className="h-1 w-1 rounded-full bg-warn" />
              stale snapshot
            </span>
          ) : null}
          <span className="hidden text-faint sm:inline">
            click row to inspect
          </span>
        </div>
      </header>

      <div className="min-h-0 max-h-[65vh] overflow-auto lg:max-h-none lg:flex-1">
        <table className="w-full border-separate border-spacing-0 text-left">
          <thead>
            <tr>
              {COLUMNS.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className={`sticky top-0 z-10 h-8 border-b border-line bg-panel px-2.5 text-[9px] font-medium ${
                    column.align === "right" ? "text-right" : "text-left"
                  }`}
                >
                  <SortHeader column={column} sort={sort} onSort={onSort} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {alerts.map((alert, index) => {
              const key = getAlertKey(alert, index);
              return (
                <AlertRow
                  key={key}
                  alert={alert}
                  selected={selectedKey === key}
                  onSelect={onSelect}
                />
              );
            })}
            {alerts.length === 0 ? (
              <tr>
                <td colSpan={COLUMNS.length}>
                  <EmptyState
                    query={filtered ? query : ""}
                    onClearQuery={onClearQuery}
                    paused={paused}
                  />
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </section>
  );
}
