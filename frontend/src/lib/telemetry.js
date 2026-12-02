import { formatDateTime, protocolColor, protocolLabel, toMillis } from "./format";

const BUCKET_STEPS = [
  { ms: 1000, label: "1s" },
  { ms: 5000, label: "5s" },
  { ms: 10000, label: "10s" },
  { ms: 30000, label: "30s" },
  { ms: 60000, label: "1m" },
  { ms: 120000, label: "2m" },
  { ms: 300000, label: "5m" },
  { ms: 900000, label: "15m" },
  { ms: 1800000, label: "30m" },
  { ms: 3600000, label: "1h" },
  { ms: 10800000, label: "3h" },
  { ms: 21600000, label: "6h" },
  { ms: 43200000, label: "12h" },
  { ms: 86400000, label: "1d" },
];

const MAX_BUCKETS = 28;

function formatBucketLabel(timestamp, stepMs) {
  const date = new Date(timestamp);

  if (stepMs < 60000) {
    return date.toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });
  }

  if (stepMs < 86400000) {
    return date.toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
  }

  return date.toLocaleDateString("en-CA", {
    month: "2-digit",
    day: "2-digit",
  });
}

export function buildAlertSeries(alerts, maxBuckets = MAX_BUCKETS) {
  const timestamps = [];

  for (const alert of alerts) {
    const ms = toMillis(alert?.timestamp);
    if (Number.isFinite(ms)) timestamps.push(ms);
  }

  if (timestamps.length === 0) {
    return { data: [], stepLabel: null };
  }

  let min = timestamps[0];
  let max = timestamps[0];

  for (const ms of timestamps) {
    if (ms < min) min = ms;
    if (ms > max) max = ms;
  }

  let step = BUCKET_STEPS[BUCKET_STEPS.length - 1];

  for (const candidate of BUCKET_STEPS) {
    if ((max - min) / candidate.ms <= maxBuckets - 1) {
      step = candidate;
      break;
    }
  }

  let start = Math.floor(min / step.ms) * step.ms;
  let bucketCount = Math.floor((max - start) / step.ms) + 1;

  if (bucketCount > maxBuckets) {
    start += (bucketCount - maxBuckets) * step.ms;
    bucketCount = maxBuckets;
  }

  const data = Array.from({ length: bucketCount }, (_, index) => {
    const timestamp = start + index * step.ms;
    return {
      ts: timestamp,
      label: formatBucketLabel(timestamp, step.ms),
      fullLabel: formatDateTime(timestamp),
      count: 0,
    };
  });

  for (const ms of timestamps) {
    const index = Math.floor((ms - start) / step.ms);
    if (index >= 0 && index < data.length) data[index].count += 1;
  }

  return { data, stepLabel: step.label };
}

export function buildProtocolSeries(alerts, maxSlices = 5) {
  const counts = new Map();

  for (const alert of alerts) {
    const label = protocolLabel(alert?.protocol);
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }

  const sorted = [...counts.entries()].sort(
    (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
  );

  const series = sorted.slice(0, maxSlices).map(([name, count]) => ({
    name,
    count,
    fill: protocolColor(name),
  }));

  const overflow = sorted.slice(maxSlices);

  if (overflow.length > 0) {
    series.push({
      name: "OTHER",
      count: overflow.reduce((sum, entry) => sum + entry[1], 0),
      fill: "#71717a",
    });
  }

  return series;
}

export function calculateStats(alerts) {
  let packets = 0;
  let bytes = 0;
  const sources = new Set();
  const destinations = new Set();

  for (const alert of alerts) {
    const packetCount = Number(alert?.total_packets);
    if (Number.isFinite(packetCount)) packets += packetCount;

    const byteCount = Number(alert?.total_bytes);
    if (Number.isFinite(byteCount)) bytes += byteCount;

    if (alert?.src_ip) sources.add(alert.src_ip);
    if (alert?.dst_ip) destinations.add(alert.dst_ip);
  }

  return {
    packets,
    bytes,
    sources: sources.size,
    destinations: destinations.size,
  };
}
