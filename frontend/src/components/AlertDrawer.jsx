import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  Clock,
  Copy,
  Database,
  Gauge,
  Network,
  X,
} from "lucide-react";
import {
  formatBytes,
  formatCount,
  formatDateTime,
  formatDurationMs,
  formatPort,
  formatRelative,
  protocolColor,
  protocolLabel,
} from "../lib/format";

function formatRate(value) {
  if (!Number.isFinite(value)) return "—";
  if (value >= 1000) return formatCount(Math.round(value));
  if (value >= 10) return value.toFixed(1);
  return value.toFixed(2);
}

function CopyValue({ value, label }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const handleCopy = async () => {
    if (!value) return;

    try {
      await navigator.clipboard.writeText(String(value));
      setCopied(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1400);
    } catch {
      setCopied(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={`Copy ${label}`}
      title={`Copy ${label}`}
      className="grid h-4 w-4 place-items-center rounded-[2px] text-faint transition-colors hover:bg-panel-raised hover:text-zinc-200 focus:outline-none focus-visible:text-zinc-200"
    >
      {copied ? <Check size={9} className="text-live" /> : <Copy size={9} />}
    </button>
  );
}

export default function AlertDrawer({ alert, onClose }) {
  useEffect(() => {
    if (!alert) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [alert, onClose]);

  if (!alert) return null;

  const durationMs = Number(alert.flow_duration);
  const packets = Number(alert.total_packets);
  const bytes = Number(alert.total_bytes);
  const seconds =
    Number.isFinite(durationMs) && durationMs > 0 ? durationMs / 1000 : 0;
  const avgPacketBytes =
    Number.isFinite(bytes) && packets > 0 ? bytes / packets : Number.NaN;
  const throughput = seconds > 0 ? bytes / seconds : Number.NaN;
  const packetRate = seconds > 0 ? packets / seconds : Number.NaN;
  const protocol = protocolLabel(alert.protocol);
  const color = protocolColor(alert.protocol);

  const metrics = [
    {
      label: "Flow duration",
      value: formatDurationMs(durationMs),
      hint: `${alert.flow_duration} ms`,
    },
    {
      label: "Total packets",
      value: formatCount(packets),
      hint: `${alert.total_packets} packets`,
    },
    {
      label: "Total bytes",
      value: formatBytes(bytes),
      hint: `${alert.total_bytes} bytes`,
    },
    {
      label: "Avg packet size",
      value: formatBytes(avgPacketBytes),
      hint: "total_bytes / total_packets",
    },
    {
      label: "Throughput",
      value: Number.isFinite(throughput)
        ? `${formatBytes(throughput)}/s`
        : "—",
      hint: "bytes per second",
    },
    {
      label: "Packet rate",
      value: Number.isFinite(packetRate)
        ? `${formatRate(packetRate)} pps`
        : "—",
      hint: "packets per second",
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 animate-[fade-in_120ms_ease-out] bg-black/70"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="flow-inspection-title"
        className="relative flex h-full w-full max-w-[460px] animate-[drawer-in_160ms_ease-out] flex-col border-l border-line bg-panel shadow-[0_0_60px_rgba(0,0,0,0.6)]"
      >
        <header className="flex h-11 shrink-0 items-center gap-2 border-b border-line px-3">
          <Network size={12} className="text-danger" />
          <h2
            id="flow-inspection-title"
            className="text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-300"
          >
            Flow inspection
          </h2>
          <span className="font-mono text-[9px] tabular-nums text-faint">
            #{alert.id ?? "—"}
          </span>
          <span
            className="ml-auto inline-flex items-center rounded-[2px] border px-1.5 py-px text-[9px] font-medium uppercase tracking-[0.08em]"
            style={{
              color,
              borderColor: `${color}55`,
              backgroundColor: `${color}14`,
            }}
          >
            {protocol}
          </span>
          <button
            type="button"
            autoFocus
            onClick={onClose}
            aria-label="Close flow inspection"
            className="ml-1 grid h-6 w-6 place-items-center rounded-[2px] border border-transparent text-faint transition-colors hover:border-line hover:bg-panel-raised hover:text-zinc-200 focus:outline-none focus-visible:border-[#52525b]"
          >
            <X size={13} />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto">
          <section className="border-b border-line p-3">
            <div className="grid grid-cols-[minmax(0,1fr)_16px_minmax(0,1fr)] items-center gap-2">
              <div className="min-w-0 rounded-[2px] border border-line bg-bg p-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[8px] font-medium uppercase tracking-[0.16em] text-faint">
                    Source
                  </span>
                  <CopyValue value={alert.src_ip} label="source IP" />
                </div>
                <div
                  className="mt-1 break-all font-mono text-[12px] text-zinc-100"
                  title={alert.src_ip}
                >
                  {alert.src_ip || "—"}
                </div>
                <div className="mt-0.5 font-mono text-[9px] text-faint">
                  egress
                </div>
              </div>

              <ArrowRight size={12} className="mx-auto text-faint" />

              <div className="min-w-0 rounded-[2px] border border-line bg-bg p-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[8px] font-medium uppercase tracking-[0.16em] text-faint">
                    Destination
                  </span>
                  <CopyValue value={alert.dst_ip} label="destination IP" />
                </div>
                <div
                  className="mt-1 break-all font-mono text-[12px] text-zinc-100"
                  title={alert.dst_ip}
                >
                  {alert.dst_ip || "—"}
                </div>
                <div className="mt-0.5 font-mono text-[9px] text-faint">
                  port{" "}
                  <span className="text-zinc-300">
                    {formatPort(alert.dst_port)}
                  </span>
                </div>
              </div>
            </div>
          </section>

          <section className="border-b border-line p-3">
            <div className="mb-2 flex items-center gap-2">
              <Gauge size={11} className="text-faint" />
              <h3 className="text-[9px] font-semibold uppercase tracking-[0.16em] text-muted">
                Flow metrics
              </h3>
            </div>
            <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[2px] border border-line bg-line">
              {metrics.map((metric) => (
                <div
                  key={metric.label}
                  className="bg-panel p-2.5"
                  title={metric.hint}
                >
                  <div className="text-[8px] font-medium uppercase tracking-[0.14em] text-faint">
                    {metric.label}
                  </div>
                  <div className="mt-1 font-mono text-[12px] tabular-nums text-zinc-100">
                    {metric.value}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="border-b border-line p-3">
            <div className="mb-1.5 flex items-center gap-2">
              <Clock size={11} className="text-faint" />
              <h3 className="text-[9px] font-semibold uppercase tracking-[0.16em] text-muted">
                Event context
              </h3>
            </div>
            <dl className="divide-y divide-line-soft text-[10px]">
              <div className="flex items-center justify-between gap-3 py-1.5">
                <dt className="text-muted">Timestamp</dt>
                <dd className="font-mono text-zinc-300">
                  {formatDateTime(alert.timestamp)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-1.5">
                <dt className="text-muted">Observed</dt>
                <dd className="font-mono text-zinc-300">
                  {formatRelative(alert.timestamp)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-1.5">
                <dt className="text-muted">Protocol</dt>
                <dd className="font-mono text-zinc-300">{protocol}</dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-1.5">
                <dt className="text-muted">Destination port</dt>
                <dd className="font-mono text-zinc-300">
                  {formatPort(alert.dst_port)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-1.5">
                <dt className="text-muted">Alert ID</dt>
                <dd className="font-mono text-zinc-300">
                  #{alert.id ?? "—"}
                </dd>
              </div>
            </dl>
          </section>

          <section className="p-3">
            <div className="mb-2 flex items-center gap-2">
              <Database size={11} className="text-faint" />
              <h3 className="text-[9px] font-semibold uppercase tracking-[0.16em] text-muted">
                Raw event
              </h3>
              <span className="ml-auto font-mono text-[8px] text-faint">JSON</span>
            </div>
            <pre className="max-h-44 overflow-auto rounded-[2px] border border-line bg-bg p-2 font-mono text-[9px] leading-relaxed text-zinc-400">
              {JSON.stringify(alert, null, 2)}
            </pre>
          </section>
        </div>

        <footer className="flex h-9 shrink-0 items-center justify-between border-t border-line bg-bg px-3 text-[9px] uppercase tracking-[0.12em] text-faint">
          <span>ESC to close</span>
          <span className="font-mono normal-case tracking-normal">
            GET /api/alerts
          </span>
        </footer>
      </aside>
    </div>
  );
}
