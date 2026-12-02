import { useCallback, useEffect, useMemo, useState } from "react";
import { Pause, WifiOff } from "lucide-react";
import StatusBar from "./components/StatusBar";
import TelemetryStrip from "./components/TelemetryStrip";
import AlertTable from "./components/AlertTable";
import AlertDrawer from "./components/AlertDrawer";
import DisconnectedState from "./components/DisconnectedState";
import { compareAlerts, getAlertKey } from "./lib/alerts";
import { formatClock } from "./lib/format";
import { calculateStats } from "./lib/telemetry";

const API_BASE = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000").replace(/\/$/, "");
const API_URL = `${API_BASE}/api/alerts`;
const POLL_INTERVAL_MS = 2000;

export default function App() {
  const [alerts, setAlerts] = useState([]);
  const [paused, setPaused] = useState(false);
  const [connection, setConnection] = useState("connecting");
  const [lastSync, setLastSync] = useState(null);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState({ key: "timestamp", dir: "desc" });
  const [selectedKey, setSelectedKey] = useState(null);

  useEffect(() => {
    if (paused) return undefined;

    let cancelled = false;
    let inFlight = false;
    const controller = new AbortController();

    const fetchAlerts = async () => {
      if (inFlight) return;
      inFlight = true;

      try {
        const response = await fetch(API_URL, {
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const data = await response.json();
        if (cancelled) return;

        setAlerts(Array.isArray(data?.alerts) ? data.alerts : []);
        setConnection("live");
        setLastSync(Date.now());
      } catch (error) {
        if (cancelled || error.name === "AbortError") return;
        setConnection("offline");
      } finally {
        inFlight = false;
      }
    };

    fetchAlerts();
    const interval = setInterval(fetchAlerts, POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      controller.abort();
      clearInterval(interval);
    };
  }, [paused]);

  const stats = useMemo(() => calculateStats(alerts), [alerts]);

  const visibleAlerts = useMemo(() => {
    const normalized = query.trim().toLowerCase();

    const filtered = normalized
      ? alerts.filter((alert) =>
          [alert.src_ip, alert.dst_ip, alert.dst_port, alert.protocol].some(
            (value) => String(value ?? "").toLowerCase().includes(normalized),
          ),
        )
      : alerts;

    return [...filtered].sort((a, b) => {
      const result = compareAlerts(a, b, sort.key);
      return sort.dir === "asc" ? result : -result;
    });
  }, [alerts, query, sort]);

  const selectedAlert = useMemo(() => {
    if (!selectedKey) return null;
    return (
      alerts.find(
        (alert, index) => getAlertKey(alert, index) === selectedKey,
      ) ?? null
    );
  }, [alerts, selectedKey]);

  const handleSort = useCallback((key) => {
    setSort((current) => {
      if (current.key === key) {
        return { key, dir: current.dir === "asc" ? "desc" : "asc" };
      }
      return { key, dir: key === "timestamp" ? "desc" : "asc" };
    });
  }, []);

  const handleTogglePause = useCallback(() => {
    setPaused((current) => !current);
  }, []);

  const handleSelect = useCallback((alert) => {
    setSelectedKey(getAlertKey(alert));
  }, []);

  const handleCloseDrawer = useCallback(() => {
    setSelectedKey(null);
  }, []);

  const status = paused ? "paused" : connection;
  const disconnected = connection === "offline" && alerts.length === 0;

  return (
    <div className="flex min-h-dvh flex-col bg-bg text-ink lg:h-dvh lg:overflow-hidden">
      <StatusBar
        status={status}
        alertCount={alerts.length}
        packetsFlagged={stats.packets}
        sourceCount={stats.sources}
        lastSync={lastSync}
        query={query}
        onQueryChange={setQuery}
        paused={paused}
        onTogglePause={handleTogglePause}
      />

      {paused ? (
        <div className="flex items-center gap-2 border-b border-warn/20 bg-warn/[0.05] px-3 py-1.5 text-[10px]">
          <Pause size={10} className="shrink-0 text-warn" />
          <span className="font-semibold uppercase tracking-[0.12em] text-warn">
            Polling paused
          </span>
          <span className="hidden text-muted sm:inline">
            Snapshot frozen{lastSync ? ` at ${formatClock(lastSync)}` : ""}.
            Resume to continue streaming.
          </span>
        </div>
      ) : connection === "offline" ? (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-danger/20 bg-danger/[0.05] px-3 py-1.5 text-[10px]">
          <WifiOff size={10} className="shrink-0 text-danger" />
          <span className="font-semibold uppercase tracking-[0.12em] text-danger">
            Backend unreachable
          </span>
          <span className="text-muted">
            {alerts.length > 0
              ? "Showing the last known snapshot."
              : "No telemetry available."}
          </span>
          <span className="ml-auto hidden font-mono text-[9px] text-faint md:inline">
            {API_URL}
          </span>
        </div>
      ) : null}

      <main className="flex flex-1 flex-col gap-3 p-2.5 sm:p-3 lg:min-h-0 lg:overflow-hidden">
        {disconnected ? (
          <DisconnectedState
            apiUrl={API_URL}
            lastSync={lastSync}
            paused={paused}
          />
        ) : (
          <>
            <TelemetryStrip
              alerts={alerts}
              stale={connection === "offline"}
            />
            <AlertTable
              alerts={visibleAlerts}
              totalCount={alerts.length}
              query={query}
              onClearQuery={() => setQuery("")}
              sort={sort}
              onSort={handleSort}
              selectedKey={selectedKey}
              onSelect={handleSelect}
              stale={connection === "offline"}
              paused={paused}
            />
          </>
        )}
      </main>

      <AlertDrawer alert={selectedAlert} onClose={handleCloseDrawer} />
    </div>
  );
}
