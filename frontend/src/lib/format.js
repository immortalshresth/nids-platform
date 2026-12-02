const NUMBER_FORMAT = new Intl.NumberFormat("en-US");

const PROTOCOL_COLORS = {
  TCP: "#60a5fa",
  UDP: "#34d399",
  ICMP: "#fbbf24",
  ICMPV6: "#fbbf24",
  ARP: "#c084fc",
  DNS: "#38bdf8",
  HTTP: "#fb923c",
  HTTPS: "#fb923c",
  TLS: "#fb923c",
};

export function toMillis(value) {
  if (value instanceof Date) return value.getTime();

  if (typeof value === "number") {
    if (!Number.isFinite(value)) return Number.NaN;
    return value < 1e11 ? value * 1000 : value;
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return Number.NaN;
    const numeric = Number(trimmed);
    if (Number.isFinite(numeric)) {
      return numeric < 1e11 ? numeric * 1000 : numeric;
    }
    return Date.parse(trimmed);
  }

  return Number.NaN;
}

export function formatClock(value) {
  const ms = toMillis(value);
  if (!Number.isFinite(ms)) return "—";
  return new Date(ms).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

export function formatDateTime(value) {
  const ms = toMillis(value);
  if (!Number.isFinite(ms)) return "—";
  const date = new Date(ms);
  const day = date.toLocaleDateString("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return `${day} ${formatClock(ms)}`;
}

export function formatRelative(value) {
  const ms = toMillis(value);
  if (!Number.isFinite(ms)) return "—";

  const diff = Date.now() - ms;
  if (diff < 5000) return "just now";

  const seconds = Math.floor(diff / 1000);
  if (seconds < 60) return `${seconds}s ago`;

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  return `${Math.floor(hours / 24)}d ago`;
}

export function formatDurationMs(value) {
  const ms = Number(value);
  if (!Number.isFinite(ms)) return "—";
  if (ms < 1) return `${Math.max(ms * 1000, 0).toFixed(0)} µs`;
  if (ms < 1000) return `${ms.toFixed(ms < 10 ? 2 : 0)} ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(ms < 10000 ? 2 : 1)} s`;

  const minutes = Math.floor(ms / 60000);
  const seconds = Math.round((ms % 60000) / 1000);
  return `${minutes}m ${String(seconds).padStart(2, "0")}s`;
}

export function formatBytes(value) {
  const bytes = Number(value);
  if (!Number.isFinite(bytes)) return "—";
  if (Math.abs(bytes) < 1024) return `${Math.round(bytes)} B`;

  const units = ["KB", "MB", "GB", "TB", "PB"];
  let scaled = bytes;
  let unit = -1;

  do {
    scaled /= 1024;
    unit += 1;
  } while (Math.abs(scaled) >= 1024 && unit < units.length - 1);

  const digits = Math.abs(scaled) >= 100 ? 0 : Math.abs(scaled) >= 10 ? 1 : 2;
  return `${scaled.toFixed(digits)} ${units[unit]}`;
}

export function formatCount(value) {
  const count = Number(value);
  if (!Number.isFinite(count)) return "—";
  return NUMBER_FORMAT.format(count);
}

export function formatPort(value) {
  const port = Number(value);
  if (!Number.isFinite(port)) return "—";
  return String(Math.trunc(port));
}

export function protocolLabel(protocol) {
  const label = String(protocol ?? "").trim().toUpperCase();
  return label || "UNKNOWN";
}

export function protocolColor(protocol) {
  return PROTOCOL_COLORS[protocolLabel(protocol)] ?? "#a1a1aa";
}
