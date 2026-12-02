import { toMillis } from "./format";

export function getAlertKey(alert, index = 0) {
  if (alert?.id !== undefined && alert?.id !== null) {
    return String(alert.id);
  }

  return [
    alert?.timestamp ?? "",
    alert?.src_ip ?? "",
    alert?.dst_ip ?? "",
    alert?.dst_port ?? "",
    index,
  ].join("|");
}

export function getSortValue(alert, key) {
  switch (key) {
    case "timestamp":
      return toMillis(alert?.timestamp) || 0;
    case "dst_port":
      return Number(alert?.dst_port) || 0;
    case "flow_duration":
      return Number(alert?.flow_duration) || 0;
    case "total_packets":
      return Number(alert?.total_packets) || 0;
    case "total_bytes":
      return Number(alert?.total_bytes) || 0;
    default:
      return String(alert?.[key] ?? "").toLowerCase();
  }
}

export function compareAlerts(a, b, key) {
  const left = getSortValue(a, key);
  const right = getSortValue(b, key);

  if (typeof left === "number" && typeof right === "number") {
    return left - right;
  }

  return String(left).localeCompare(String(right), undefined, {
    numeric: true,
  });
}
